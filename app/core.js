// Green Warehouse Management - database + document engine
'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const { META, TX, DOCTYPES } = require('./meta');

const DATA = process.env.GREEN_DATA || path.join(__dirname, '..', 'data');
for (const d of ['', 'files', 'templates', 'backups']) fs.mkdirSync(path.join(DATA, d), { recursive: true });
const DB_PATH = path.join(DATA, 'green.db');

let db;
const NUM = new Set(['int', 'float', 'currency', 'check']);
const tbl = d => '"tab_' + d.replace(/[^A-Za-z0-9]/g, '_') + '"';
const q = s => '"' + s + '"';
const today = () => new Date().toISOString().slice(0, 10);
const now = () => new Date().toISOString().replace('T', ' ').slice(0, 19);
class UserError extends Error { constructor(m, code) { super(m); this.code = code || 400; } }

function colsOf(name) { return META[name].fields.filter(f => f.t !== 'table' && f.t !== 'password'); }

function open() {
  db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=OFF; PRAGMA busy_timeout=5000;');
  migrate();
  return db;
}
function close() { try { db && db.close(); } catch (e) {} db = null; }

// Auto-migrate: new doctypes/fields from an upgrade are added, data is kept.
function migrate() {
  db.exec(`CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, username TEXT, expires TEXT);
  CREATE TABLE IF NOT EXISTS series(prefix TEXT PRIMARY KEY, current INTEGER);
  CREATE TABLE IF NOT EXISTS singles(key TEXT PRIMARY KEY, value TEXT);
  CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, user TEXT, action TEXT, doctype TEXT, docname TEXT);
  CREATE TABLE IF NOT EXISTS edit_req(id INTEGER PRIMARY KEY AUTOINCREMENT, doctype TEXT, name TEXT, reason TEXT, requested_by TEXT, requested_at TEXT, status TEXT, decided_by TEXT, decided_at TEXT, note TEXT);
  CREATE TABLE IF NOT EXISTS recycle(id INTEGER PRIMARY KEY AUTOINCREMENT, doctype TEXT, name TEXT, data TEXT, deleted_by TEXT, deleted_at TEXT);
  CREATE TABLE IF NOT EXISTS sle(id INTEGER PRIMARY KEY AUTOINCREMENT, posting_date TEXT, voucher_type TEXT, voucher_no TEXT,
    item TEXT, warehouse TEXT, uom TEXT, qty REAL, factor REAL, base_qty REAL, rate REAL, created TEXT);
  CREATE INDEX IF NOT EXISTS sle_iw ON sle(item, warehouse);
  CREATE INDEX IF NOT EXISTS sle_v ON sle(voucher_type, voucher_no);`);
  for (const name of Object.keys(META)) {
    const m = META[name];
    const t = tbl(name);
    const base = m.child
      ? 'id INTEGER PRIMARY KEY AUTOINCREMENT, parent TEXT, parenttype TEXT, parentfield TEXT, idx INTEGER'
      : 'id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, docstatus INTEGER DEFAULT 0, owner TEXT, created TEXT, modified TEXT';
    db.exec(`CREATE TABLE IF NOT EXISTS ${t} (${base})`);
    const have = new Set(db.prepare(`PRAGMA table_info(${t})`).all().map(r => r.name));
    const extra = name === 'User' ? [{ f: 'password_hash', t: 'data' }] : [];
    for (const f of colsOf(name).concat(extra)) {
      if (!have.has(f.f)) db.exec(`ALTER TABLE ${t} ADD COLUMN ${q(f.f)} ${NUM.has(f.t) ? 'REAL' : 'TEXT'}`);
    }
    if (m.child) db.exec(`CREATE INDEX IF NOT EXISTS ${q('ix_' + name.replace(/\W/g, '_'))} ON ${t}(parent)`);
  }
  seed();
}

/* ---------------- passwords / sessions ---------------- */
function hashPw(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(String(pw), salt, 64).toString('hex');
}
function checkPw(pw, h) {
  if (!h) return false;
  const [salt, k] = h.split(':');
  const a = crypto.scryptSync(String(pw), salt, 64);
  const b = Buffer.from(k, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* ---------------- singles ---------------- */
function getSingle(key, def) {
  const r = db.prepare('SELECT value FROM singles WHERE key=?').get(key);
  return r ? Object.assign({}, def || {}, JSON.parse(r.value)) : Object.assign({}, def || {});
}
function setSingle(key, val) {
  db.prepare('INSERT INTO singles(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, JSON.stringify(val));
}

/* ---------------- low level get ---------------- */
function getDoc(doctype, name) {
  const m = META[doctype];
  if (!m) throw new UserError('Unknown document type ' + doctype, 404);
  const row = db.prepare(`SELECT * FROM ${tbl(doctype)} WHERE name=?`).get(name);
  if (!row) throw new UserError(doctype + ' ' + name + ' not found', 404);
  const doc = Object.assign({}, row);
  delete doc.password_hash;
  for (const f of m.fields.filter(f => f.t === 'table')) {
    doc[f.f] = db.prepare(`SELECT * FROM ${tbl(f.o)} WHERE parent=? AND parenttype=? AND parentfield=? ORDER BY idx`)
      .all(name, doctype, f.f).map(r => Object.assign({}, r));
  }
  doc.doctype = doctype;
  doc.status = statusOf(doctype, doc);
  return doc;
}
function exists(doctype, name) {
  return !!db.prepare(`SELECT 1 FROM ${tbl(doctype)} WHERE name=?`).get(name);
}
function value(doctype, name, field) {
  const r = db.prepare(`SELECT ${q(field)} v FROM ${tbl(doctype)} WHERE name=?`).get(name);
  return r ? r.v : null;
}
function statusOf(doctype, d) {
  const m = META[doctype];
  if (!m.submittable) return d.disabled ? 'Disabled' : 'Active';
  if (d.docstatus == 2) return 'Cancelled';
  if (d.docstatus == 1) { try { if (d.name && db.prepare("SELECT 1 FROM edit_req WHERE doctype=? AND name=? AND status='Pending'").get(doctype, d.name)) return 'Edit Requested'; } catch (e) {} return m.approve ? 'Approved' : 'Submitted'; }
  return m.approve ? 'Pending Approval' : 'Draft';
}

/* ---------------- modules on / off ---------------- */
const MODULES = {
  inventory: ['Item', 'Item Group', 'UoM', 'Unit Profile', 'Warehouse', 'Stock Transfer', 'Stock Adjustment', 'Scrap Entry'],
  purchase: ['Purchase Receipt', 'Vendor'],
  manufacturing: ['BOM', 'Production Order'],
  delivery: ['Delivery Order'],
  fleet: ['Fleet', 'Driver', 'Partner', 'Expense Type', 'Fleet Expense', 'Driver Reimbursement', 'Fleet Income', 'Partner Transaction', 'Hired Vehicle', 'Driver Salary', 'Transport Payment', 'Vehicle Asset', 'Loan Installment', 'Payment', 'Payroll'],
};
const MOD_DEF = { inventory: 1, purchase: 1, manufacturing: 1, delivery: 1, fleet: 1, prices: 1 };
// Inventory is the base. Receiving, Delivery and Fleet work independently; Manufacturing needs only Inventory.
function normModules(m) {
  m = Object.assign({}, m);
  for (const k of Object.keys(MOD_DEF)) m[k] = m[k] ? 1 : 0;
  m.inventory = 1;
  return m;
}
function modules() { return normModules(getSingle('modules', MOD_DEF)); }
function doctypeOn(dt) {
  const m = modules();
  if (dt === 'Customer') return !!(m.delivery || m.fleet);
  for (const [k, list] of Object.entries(MODULES)) if (list.includes(dt)) return !!m[k];
  return true;
}
// fields hidden (and not required) because a module is off
// prices / values of stock (store keeper mode when off). Fleet money is never hidden.
const PRICE_HIDE = { Item: ['standard_rate'], 'Purchase Receipt': ['total'], 'Purchase Item': ['rate', 'amount'], 'Delivery Order': ['total'], 'Delivery Item': ['rate', 'amount'],
  'Adjust Item': ['rate'], 'Production Order': ['unit_cost'] };
function hiddenFields(dt) {
  const m = modules(); const h = new Set();
  if ((dt === 'Delivery Order' || dt === 'Purchase Receipt') && !m.fleet) ['vendor_transport_paid', 'transport_type', 'fleet', 'driver', 'freight_charges', 'trip_charge', 'hired_vehicle', 'hire_driver', 'hire_rent', 'start_odometer', 'end_odometer'].forEach(x => h.add(x));
  if (!m.prices && PRICE_HIDE[dt]) PRICE_HIDE[dt].forEach(x => h.add(x));
  return h;
}

/* ---------------- permissions ---------------- */
function userInfo(username) {
  const u = db.prepare(`SELECT * FROM ${tbl('User')} WHERE name=?`).get(username);
  if (!u || !u.enabled) return null;
  const roles = db.prepare(`SELECT role FROM ${tbl('User Role')} WHERE parent=?`).all(username).map(r => r.role);
  const whs = db.prepare(`SELECT warehouse FROM ${tbl('User Warehouse')} WHERE parent=?`).all(username).map(r => r.warehouse);
  const drivers = db.prepare(`SELECT name FROM ${tbl('Driver')} WHERE user=?`).all(username).map(r => r.name);
  const perms = {};
  let allReports = !!u.is_admin, network = !!u.is_admin;
  for (const d of DOCTYPES) {
    perms[d] = u.is_admin ? { read: 1, create: 1, write: 1, submit: 1, cancel: 1, delete: 1, own: 0 } : { read: 0, create: 0, write: 0, submit: 0, cancel: 0, delete: 0, own: 1 };
  }
  if (!u.is_admin) {
    const seenOwnFalse = {};
    for (const r of roles) {
      const role = db.prepare(`SELECT all_reports, network_access FROM ${tbl('Role')} WHERE name=?`).get(r);
      if (role && role.all_reports) allReports = true;
      if (role && role.network_access) network = true;
      for (const p of db.prepare(`SELECT * FROM ${tbl('Role Permission')} WHERE parent=?`).all(r)) {
        const P = perms[p.doctype]; if (!P) continue;
        for (const k of ['read', 'create', 'write', 'submit', 'cancel', 'delete']) if (p['p_' + k]) P[k] = 1;
        if (!p.own_only && p.p_read) seenOwnFalse[p.doctype] = 1;
      }
    }
    for (const d of DOCTYPES) if (seenOwnFalse[d]) perms[d].own = 0;
    for (const d of DOCTYPES) if (!perms[d].read) perms[d].own = 0;
  }
  for (const d of DOCTYPES) if (!doctypeOn(d)) perms[d] = { read: 0, create: 0, write: 0, submit: 0, cancel: 0, delete: 0, own: 0 };
  return { username, full_name: u.full_name, is_admin: !!u.is_admin, roles, warehouses: whs, drivers, perms, allReports, network };
}
function can(user, doctype, ptype) {
  const p = user.perms[doctype];
  if (!p || !p[ptype]) throw new UserError(`Not permitted: ${ptype} ${doctype}`, 403);
}
function ownFilter(user, doctype) {
  const p = user.perms[doctype];
  if (!p || !p.own) return { sql: '', args: [] };
  const hasDriver = META[doctype].fields.some(f => f.f === 'driver');
  if (hasDriver && user.drivers.length)
    return { sql: ` AND (owner=? OR driver IN (${user.drivers.map(() => '?').join(',')}))`, args: [user.username, ...user.drivers] };
  return { sql: ' AND owner=?', args: [user.username] };
}
function checkOwn(user, doctype, doc) {
  const p = user.perms[doctype];
  if (!p || !p.own) return;
  if (doc.owner === user.username) return;
  if (doc.driver && user.drivers.includes(doc.driver)) return;
  throw new UserError('Not permitted: this record belongs to another user', 403);
}

/* ---------------- list ---------------- */
function list(user, doctype, opts) {
  can(user, doctype, 'read');
  const m = META[doctype];
  const cols = ['name', 'docstatus', 'owner', 'modified'].concat(colsOf(doctype).filter(f => f.t !== 'image' && f.t !== 'text').map(f => f.f));
  let where = 'WHERE 1=1';
  const args = [];
  if (opts.search) {
    const s = '%' + opts.search + '%';
    const sf = ['name'].concat(colsOf(doctype).filter(f => ['data', 'link', 'select'].includes(f.t)).map(f => f.f));
    where += ' AND (' + sf.map(f => q(f) + ' LIKE ?').join(' OR ') + ')';
    sf.forEach(() => args.push(s));
  }
  if (opts.filters) for (const [k, v] of Object.entries(opts.filters)) {
    if (v === '' || v == null) continue;
    if (k === 'status') { const map = { Draft: 0, 'Pending Approval': 0, Submitted: 1, Approved: 1, Cancelled: 2 }; if (v in map) { where += ' AND docstatus=?'; args.push(map[v]); } continue; }
    if (k === 'from_date') { where += ' AND posting_date>=?'; args.push(v); continue; }
    if (k === 'to_date') { where += ' AND posting_date<=?'; args.push(v); continue; }
    const ok = f => f === 'name' || f === 'modified' || m.fields.some(x => x.f === f && x.t !== 'table');
    if (k[0] === '~' && ok(k.slice(1))) { where += ` AND CAST(${q(k.slice(1))} AS TEXT) LIKE ?`; args.push('%' + v + '%'); continue; }
    if ((k[0] === '>' || k[0] === '<') && ok(k.slice(1))) { const fl = (m.fields.find(x => x.f === k.slice(1)) || {}).t; const num = ['int', 'float', 'currency'].includes(fl);
      where += ` AND ${q(k.slice(1))} ${k[0]}= ?`; args.push(num ? +v : (k.slice(1) === 'modified' && k[0] === '<' ? v + ' 99' : v)); continue; }
    if (k[0] === '=' && ok(k.slice(1))) { where += ` AND ${q(k.slice(1))}=?`; args.push(v); continue; }
    if (m.fields.some(f => f.f === k)) { where += ` AND ${q(k)}=?`; args.push(v); }
  }
  const of = ownFilter(user, doctype);
  where += of.sql; args.push(...of.args);
  const total = db.prepare(`SELECT COUNT(*) c FROM ${tbl(doctype)} ${where}`).get(...args).c;
  let order = m.submittable ? 'posting_date DESC, id DESC' : 'name COLLATE NOCASE';
  if (opts.sort) { const [sf, dir] = String(opts.sort).split(':'); if (sf === 'name' || sf === 'modified' || m.fields.some(f => f.f === sf && f.t !== 'table')) order = `${q(sf)} ${dir === 'desc' ? 'DESC' : 'ASC'}, id DESC`; }
  let extra = '', eargs = [];
  if (doctype === 'Customer' || doctype === 'Vendor') {
    const dt = doctype === 'Customer' ? 'Fleet Income' : 'Transport Payment', pf = doctype === 'Customer' ? 'customer' : 'vendor', o = openSql(dt);
    const T = tbl(doctype);
    extra = `, (SELECT COALESCE(SUM(v.amount),0) FROM ${tbl(dt)} v WHERE v.docstatus=1 AND v.${pf}=${T}.name) bal_total, (SELECT COALESCE(SUM(${o.sql}),0) FROM ${tbl(dt)} v WHERE v.docstatus=1 AND v.${pf}=${T}.name) bal_due`;
    eargs = o.args;
    if (opts.sort && /^bal_(total|due|paid)/.test(opts.sort)) { const [sf, dir] = String(opts.sort).split(':'); order = `${sf === 'bal_paid' ? '(bal_total-bal_due)' : sf} ${dir === 'desc' ? 'DESC' : 'ASC'}, name`; }
  }
  if (doctype === 'Payment') {
    const T = tbl('Payment');
    extra = `, COALESCE(${T}.customer, ${T}.vendor) pay_party, ${T}.customer __c, ${T}.vendor __v, ${T}.partner __p, ${T}.driver __d, ${T}.payroll __r`;
  }
  if (doctype === 'Item') {
    const T = tbl('Item');
    extra = `, (SELECT COALESCE(SUM(s.base_qty),0) FROM sle s WHERE s.item=${T}.name) cur_stock, ${T}.stock_uom __uom`;
    if (opts.sort && /^cur_stock/.test(opts.sort)) order = `cur_stock ${/desc/.test(opts.sort) ? 'DESC' : 'ASC'}, name`;
  }
  if (doctype === 'Stock Adjustment') {
    const T = tbl('Stock Adjustment'), A = tbl('Adjust Item');
    const side = (cmp, neg) => `COALESCE((SELECT SUM(${neg}s.base_qty) FROM sle s WHERE s.voucher_type='Stock Adjustment' AND s.voucher_no=${T}.name AND s.base_qty ${cmp} 0), (SELECT SUM(${neg}a.qty) FROM ${A} a WHERE a.parent=${T}.name AND a.parenttype='Stock Adjustment' AND a.qty ${cmp} 0), 0)`;
    extra = `, ${side('>', '')} adj_in, ${side('<', '-')} adj_out, (SELECT MIN(i.stock_uom) || CASE WHEN COUNT(DISTINCT i.stock_uom)>1 THEN '…' ELSE '' END FROM ${A} a JOIN ${tbl('Item')} i ON i.name=a.item WHERE a.parent=${T}.name AND a.parenttype='Stock Adjustment') __uom`;
  }
  if (doctype === 'Driver') {
    const T = tbl('Driver'), yr = now().slice(0, 4);
    const tot = `(SELECT COALESCE(SUM(l.net_pay),0) FROM ${tbl('Payroll Line')} l JOIN ${tbl('Payroll')} p ON p.name=l.parent AND l.parenttype='Payroll' WHERE p.docstatus=1 AND l.driver=${T}.name AND substr(p.salary_month,1,4)='${yr}')`;
    const old = `(SELECT COALESCE(SUM(net_pay),0) FROM ${tbl('Driver Salary')} WHERE docstatus=1 AND driver=${T}.name AND substr(salary_month,1,4)='${yr}')`;
    const paid = `(SELECT COALESCE(SUM(a.allocated),0) FROM ${tbl('Payment Allocation')} a JOIN ${tbl('Payment')} y ON y.name=a.parent AND a.parenttype='Payment' JOIN ${tbl('Payroll')} p ON p.name=a.voucher_no WHERE y.docstatus=1 AND y.payment_type='Pay Driver Salary' AND COALESCE(NULLIF(a.party,''), y.driver)=${T}.name AND substr(p.salary_month,1,4)='${yr}')`;
    extra = `, ${tot} + ${old} bal_total, ${tot} - ${paid} bal_due`;
    if (opts.sort && /^bal_(total|due|paid)/.test(opts.sort)) { const [sf, dir] = String(opts.sort).split(':'); order = `${sf === 'bal_paid' ? '(bal_total-bal_due)' : sf} ${dir === 'desc' ? 'DESC' : 'ASC'}, name`; }
  }
  const rows = db.prepare(`SELECT ${cols.map(q).join(',')}${extra} FROM ${tbl(doctype)} ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
    .all(...eargs, ...args, Math.min(+opts.limit || 50, 1000), +opts.offset || 0).map(r => Object.assign({}, r, { status: statusOf(doctype, r) }, 'bal_total' in r ? { bal_total: r2(r.bal_total), bal_due: r2(r.bal_due), bal_paid: r2(r.bal_total - r.bal_due) } : {}));
  if (doctype === 'Payment') for (const r of rows) {
    r.pay_details = r.__p ? `Shareholder : ${r.__p}` : r.__d ? `Driver : ${r.__d}` : r.__r ? (() => {
      const paid = db.prepare(`SELECT DISTINCT party FROM ${tbl('Payment Allocation')} WHERE parent=? AND parenttype='Payment' AND COALESCE(party,'')<>'' ORDER BY idx`).all(r.name).map(x => x.party);
      const all = db.prepare(`SELECT COUNT(*) c FROM ${tbl('Payroll Line')} WHERE parent=? AND parenttype='Payroll'`).get(r.__r).c;
      return `Payroll : ${paid.length && paid.length < all ? paid.join(', ') : 'All Drivers'} (${r.__r})`;
    })() : (r.__c || r.__v) ? (() => {
      const v = db.prepare(`SELECT voucher_no FROM ${tbl('Payment Allocation')} WHERE parent=? AND parenttype='Payment' ORDER BY idx`).all(r.name).map(x => x.voucher_no);
      return `${r.__c ? 'Rent' : 'Transport'} : ${v.length ? v.slice(0, 3).join(', ') + (v.length > 3 ? ` +${v.length - 3}` : '') : 'advance'}`;
    })() : '';
  }
  return { total, rows };
}
const CODE_DEF = { 'Raw Material': 'RM-', 'Finished Good': 'FG-', 'Packing Material': 'PM-', Recycle: 'RC-', Scrap: 'SC-', Other: 'OT-' };
const addMonths = (d, n) => { const [y, m, dd] = d.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1 + n, 1)); const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(Math.min(dd, last)).padStart(2, '0')}`; };
const monthEnd = d => { const [y, m] = d.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };
const dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
function loanSchedule(a, skip) {
  const n = +a.installments || 0, fin = +a.financed_amount || 0; if (!(n > 0 && fin > 0 && a.first_due_date)) return [];
  const paid = {}; for (const p of db.prepare(`SELECT name, installment_no, posting_date FROM ${tbl('Loan Installment')} WHERE vehicle_asset=? AND docstatus=1`).all(a.name)) if (p.name !== skip) paid[p.installment_no] = p.name + ' · ' + p.posting_date;
  const pr = r2(fin / n), pf = r2((+a.profit_amount || 0) / n), out = [];
  for (let i = 1; i <= n; i++) {
    const last = i === n, principal = last ? r2(fin - pr * (n - 1)) : pr, profit = last ? r2((+a.profit_amount || 0) - pf * (n - 1)) : pf;
    out.push({ no: i, due: addMonths(a.first_due_date, i - 1), principal, profit, amount: r2(principal + profit), paid: paid[i] || null });
  }
  return out;
}
// straight-line depreciation up to a date: monthly (each month end) or day by day
function depreciationTo(a, asOf) {
  const td = now().slice(0, 10); if (!asOf || asOf > td) asOf = td; // never ahead of today
  const base = (+a.cost || 0) - (+a.salvage_value || 0), L = +a.useful_life_months || 0;
  if (!(base > 0 && L > 0) || !a.purchase_date || asOf < a.purchase_date) return 0;
  const endLife = addMonths(a.purchase_date, L);
  if (/^Daily/.test(a.depreciation_method || '')) { const tot = dayDiff(a.purchase_date, endLife); return r2(Math.min(base, base * Math.max(0, dayDiff(a.purchase_date, asOf) + 1) / tot)); }
  let k = 0, me = monthEnd(a.purchase_date); while (me <= asOf && k < L) { k++; me = monthEnd(addMonths(me.slice(0, 8) + '01', 1)); }
  return r2(base * k / L);
}
function depRaw(a, asOf) {
  const base = (+a.cost || 0) - (+a.salvage_value || 0), L = +a.useful_life_months || 0;
  if (!(base > 0 && L > 0) || !a.purchase_date || asOf < a.purchase_date) return 0;
  const endLife = addMonths(a.purchase_date, L);
  if (/^Daily/.test(a.depreciation_method || '')) { const tot = dayDiff(a.purchase_date, endLife); return r2(Math.min(base, base * Math.max(0, dayDiff(a.purchase_date, asOf) + 1) / tot)); }
  let k = 0, me = monthEnd(a.purchase_date); while (me <= asOf && k < L) { k++; me = monthEnd(addMonths(me.slice(0, 8) + '01', 1)); }
  return r2(base * k / L);
}
function assetSchedule(a) {
  const L = +a.useful_life_months || 0, out = []; if (!L || !a.purchase_date) return out;
  let prev = 0, me = monthEnd(a.purchase_date);
  for (let i = 0; i < L + 1 && out.length < L; i++) { const acc = depRaw(a, me); if (acc > prev || /^Daily/.test(a.depreciation_method || '')) out.push({ date: me, depreciation: r2(acc - prev), accumulated: acc, book_value: r2((+a.cost || 0) - acc) }); prev = acc; me = monthEnd(addMonths(me.slice(0, 8) + '01', 1)); }
  return out;
}
function assetInfo(name, asOf) {
  const a = getDoc('Vehicle Asset', name); const d = asOf || now().slice(0, 10);
  const acc = a.docstatus == 1 ? depreciationTo(a, d) : 0, sch = loanSchedule(a);
  const paidP = sch.filter(s => s.paid).reduce((s, x) => s + x.principal, 0);
  return { as_of: d, accumulated: acc, book_value: r2((+a.cost || 0) - acc), depreciation: assetSchedule(a), loan: sch, loan_balance: r2((+a.financed_amount || 0) - paidP), next_due: sch.find(s => !s.paid) || null };
}
// ---- payments: what is still open on a fleet income (customer) or transport payment (vendor) ----
const ALLOC = () => `(SELECT COALESCE(SUM(a.allocated),0) FROM ${tbl('Payment Allocation')} a JOIN ${tbl('Payment')} p ON p.name=a.parent AND a.parenttype='Payment' WHERE p.docstatus=1 AND a.voucher_no=X.name AND p.name<>?)`;
function openSql(doctype, skip) {
  const al = ALLOC().replace('X.', 'v.');
  // receivable / payable when it was left pending, or when a payment already cleared part of it
  return { sql: `CASE WHEN v.payment_status LIKE 'Pending%' OR v.paid_via='Payment' OR ${al}>0 THEN v.amount - ${al} ELSE 0 END`, args: [skip || '', skip || ''] };
}
function openEntries(kind, party, skip) {
  if (kind === 'Driver') return payrollOpen(party, skip);
  if (kind === 'Payroll') return payrollLinesOpen(party, skip);
  const dt = kind === 'Customer' ? 'Fleet Income' : 'Transport Payment', pf = kind === 'Customer' ? 'customer' : 'vendor';
  const o = openSql(dt, skip);
  return db.prepare(`SELECT '${dt}' voucher_type, v.name voucher_no, v.posting_date voucher_date, v.amount, ${o.sql} outstanding FROM ${tbl(dt)} v WHERE v.docstatus=1 AND v.${pf}=? ORDER BY v.posting_date, v.name`).all(...o.args, party)
    .map(r => Object.assign({}, r, { outstanding: r2(r.outstanding) })).filter(r => r.outstanding > 0.004);
}
function advanceBalance(kind, party, skip) {
  const t = kind === 'Customer' ? 'Receive from Customer' : 'Pay to Vendor', pf = kind === 'Customer' ? 'customer' : 'vendor';
  return r2(db.prepare(`SELECT COALESCE(SUM(COALESCE(advance,0) - COALESCE(advance_used,0)),0) v FROM ${tbl('Payment')} WHERE docstatus=1 AND payment_type=? AND ${pf}=? AND name<>?`).get(t, party, skip || '').v);
}
// after a payment is submitted / cancelled the cleared entries show Received / Paid, or Pending again
function advanceGuard(d) {
  if (/Driver/.test(d.payment_type || '') && d.driver) { if (driverAdvance(d.driver, d.name) < -0.004) throw new UserError(`The advance of ${d.name} is already recovered in a payroll. Edit that payroll first.`); return; }
  if (!(+d.advance > 0) || !/^(Receive|Pay)/.test(d.payment_type || '')) return;
  const kind = d.payment_type === 'Pay to Vendor' ? 'Vendor' : 'Customer', party = kind === 'Vendor' ? d.vendor : d.customer;
  if (advanceBalance(kind, party, d.name) < -0.004) throw new UserError(`The advance of ${d.name} is already used by a later payment. Cancel that payment first.`);
}
function syncPaid(d) {
  for (const a of d.allocations || []) {
    const dt = a.voucher_type; if (!['Fleet Income', 'Transport Payment'].includes(dt) || !exists(dt, a.voucher_no)) continue;
    const v = getDoc(dt, a.voucher_no), o = openSql(dt);
    const open = db.prepare(`SELECT ${o.sql} x FROM ${tbl(dt)} v WHERE v.name=?`).get(...o.args, a.voucher_no).x;
    const st = open > 0.004 ? (dt === 'Fleet Income' ? 'Pending (customer to pay)' : 'Pending (to pay)') : (dt === 'Fleet Income' ? 'Received' : 'Paid');
    if (v.payment_status !== st || v.paid_via !== 'Payment') db.prepare(`UPDATE ${tbl(dt)} SET payment_status=?, paid_via='Payment', modified=? WHERE name=?`).run(st, now(), a.voucher_no);
  }
}
// driver advance still to recover = advances given (and salary paid in excess) − recovered in payrolls
function driverAdvance(driver, skipPay, skipPayroll) {
  const g = (sql, ...a) => +db.prepare(sql).get(...a).v || 0;
  const given = g(`SELECT COALESCE(SUM(CASE WHEN payment_type='Driver Advance' THEN amount ELSE COALESCE(advance,0) END),0) v FROM ${tbl('Payment')} WHERE docstatus=1 AND driver=? AND payment_type IN ('Driver Advance','Pay Driver Salary') AND name<>?`, driver, skipPay || '');
  const rec = g(`SELECT COALESCE(SUM(l.advance_recovery),0) v FROM ${tbl('Payroll Line')} l JOIN ${tbl('Payroll')} p ON p.name=l.parent AND l.parenttype='Payroll' WHERE p.docstatus=1 AND l.driver=? AND p.name<>?`, driver, skipPayroll || '');
  return r2(given - rec);
}
function payrollOpen(driver, skip) {
  return db.prepare(`SELECT 'Payroll' voucher_type, p.name voucher_no, p.posting_date voucher_date, p.salary_month, l.net_pay amount,
      l.net_pay - (SELECT COALESCE(SUM(a.allocated),0) FROM ${tbl('Payment Allocation')} a JOIN ${tbl('Payment')} y ON y.name=a.parent AND a.parenttype='Payment' WHERE y.docstatus=1 AND COALESCE(NULLIF(a.party,''), y.driver)=l.driver AND a.voucher_no=p.name AND y.name<>?) outstanding
    FROM ${tbl('Payroll Line')} l JOIN ${tbl('Payroll')} p ON p.name=l.parent AND l.parenttype='Payroll' WHERE p.docstatus=1 AND l.driver=? ORDER BY p.posting_date, p.name`).all(skip || '', driver)
    .map(r => Object.assign({}, r, { outstanding: r2(r.outstanding) })).filter(r => r.outstanding > 0.004);
}
// unpaid salary of every driver on one payroll sheet (what a Pay Driver Salary payment clears)
function payrollLinesOpen(payroll, skip) {
  return db.prepare(`SELECT 'Payroll' voucher_type, p.name voucher_no, p.posting_date voucher_date, l.driver party, l.net_pay amount,
      l.net_pay - (SELECT COALESCE(SUM(a.allocated),0) FROM ${tbl('Payment Allocation')} a JOIN ${tbl('Payment')} y ON y.name=a.parent AND a.parenttype='Payment' WHERE y.docstatus=1 AND COALESCE(NULLIF(a.party,''), y.driver)=l.driver AND a.voucher_no=p.name AND y.name<>?) outstanding
    FROM ${tbl('Payroll Line')} l JOIN ${tbl('Payroll')} p ON p.name=l.parent AND l.parenttype='Payroll' WHERE p.docstatus=1 AND p.name=? ORDER BY l.idx`).all(skip || '', payroll)
    .map(r => Object.assign({}, r, { outstanding: r2(r.outstanding) })).filter(r => r.outstanding > 0.004);
}
const lastDay = ym => monthEnd(ym + '-01');
function partyBalances(kind, party) {
  const dt = kind === 'Customer' ? 'Fleet Income' : 'Transport Payment', pf = kind === 'Customer' ? 'customer' : 'vendor';
  const o = openSql(dt);
  const r = db.prepare(`SELECT COALESCE(SUM(v.amount),0) t, COALESCE(SUM(${o.sql}),0) d FROM ${tbl(dt)} v WHERE v.docstatus=1 AND v.${pf}=?`).get(...o.args, party);
  return { total: r2(r.t), due: r2(r.d), paid: r2(r.t - r.d), advance: advanceBalance(kind, party) };
}
// month end: last month's payroll is prepared as a draft (all active drivers with a salary) so nobody forgets it
function autoPayroll() {
  if (!doctypeOn('Payroll') || demoActive()) return null;
  const d = new Date(); const pm = new Date(d.getFullYear(), d.getMonth() - 1, 1); const ym = `${pm.getFullYear()}-${String(pm.getMonth() + 1).padStart(2, '0')}`;
  if (db.prepare(`SELECT 1 FROM ${tbl('Payroll')} WHERE salary_month=? AND docstatus<2`).get(ym) || db.prepare(`SELECT 1 FROM ${tbl('Driver Salary')} WHERE salary_month=? AND docstatus=1`).get(ym)) return ym;
  const drivers = db.prepare(`SELECT name FROM ${tbl('Driver')} WHERE COALESCE(status,'Active')='Active' AND COALESCE(monthly_salary,0)>0 ORDER BY name`).all();
  if (!drivers.length) return null;
  const sys = { username: 'system', is_admin: 1, warehouses: [], drivers: [], perms: new Proxy({}, { get: () => ({ read: 1, create: 1, write: 1, submit: 1 }) }) };
  try { save(sys, 'Payroll', { salary_month: ym, posting_date: lastDay(ym), lines: drivers.map(x => ({ driver: x.name })), remarks: 'Prepared automatically at month end — check and submit' }); } catch (e) { console.error('auto payroll', e.message); }
  return ym;
}
// customer / vendor: what is still to be received / paid (rent of deliveries, vendor transport)
function partySummary(doctype, name) {
  const g = (sql, ...a) => db.prepare(sql).get(...a);
  if (doctype === 'Customer') {
    const b = partyBalances('Customer', name), fi = { t: b.total, p: b.due };
    const dr = g(`SELECT COALESCE(SUM(amount),0) v, COUNT(*) n FROM ${tbl('Fleet Income')} WHERE docstatus=0 AND customer=?`, name);
    const dv = g(`SELECT COUNT(*) n, MAX(posting_date) last, COALESCE(SUM(total),0) goods FROM ${tbl('Delivery Order')} WHERE docstatus=1 AND customer=?`, name);
    const pend = openEntries('Customer', name).map(r => { const v = getDoc('Fleet Income', r.voucher_no); return { doctype: 'Fleet Income', name: r.voucher_no, posting_date: r.voucher_date, description: v.description, amount: r.outstanding }; });
    return { kind: 'Customer', cards: [['Total Rent', fi.t, 'cur'], ['Received', r2(fi.t - fi.p), 'cur'], ['Due Balance', fi.p, 'due'], ['Advance', b.advance, 'cur'], ['Not verified yet', dr.v, 'draft'], ['Deliveries', dv.n, 'int'], ['Last Delivery', dv.last || '—', 'date']], pending: pend };
  }
  if (doctype === 'Vendor') {
    const b = partyBalances('Vendor', name), tp = { t: b.total, p: b.due };
    const pr = g(`SELECT COUNT(*) n, MAX(posting_date) last FROM ${tbl('Purchase Receipt')} WHERE docstatus=1 AND vendor=?`, name);
    const pend = openEntries('Vendor', name).map(r => { const v = getDoc('Transport Payment', r.voucher_no); return { doctype: 'Transport Payment', name: r.voucher_no, posting_date: r.voucher_date, description: v.remarks, amount: r.outstanding }; });
    return { kind: 'Vendor', cards: [['Transport Total', tp.t, 'cur'], ['Paid', r2(tp.t - tp.p), 'cur'], ['To Pay', tp.p, 'due'], ['Advance', b.advance, 'cur'], ['Goods Receipts', pr.n, 'int'], ['Last Receipt', pr.last || '—', 'date']], pending: pend };
  }
  if (doctype === 'Driver') {
    const open = payrollOpen(name), adv = driverAdvance(name);
    const last = db.prepare(`SELECT MAX(p.salary_month) m FROM ${tbl('Payroll Line')} l JOIN ${tbl('Payroll')} p ON p.name=l.parent AND l.parenttype='Payroll' WHERE p.docstatus=1 AND l.driver=?`).get(name).m;
    const paid = +db.prepare(`SELECT COALESCE(SUM(a.allocated),0) v FROM ${tbl('Payment Allocation')} a JOIN ${tbl('Payment')} y ON y.name=a.parent AND a.parenttype='Payment' WHERE y.docstatus=1 AND y.payment_type='Pay Driver Salary' AND COALESCE(NULLIF(a.party,''), y.driver)=?`).get(name).v || 0;
    return { kind: 'Driver', cards: [['Salary Payable', r2(open.reduce((s, x) => s + x.outstanding, 0)), 'due'], ['Advance to Recover', adv, 'cur'], ['Salary Paid (all)', r2(paid), 'cur'], ['Last Payroll', last || '—', 'int']],
      pending: open.map(x => ({ doctype: 'Payroll', name: x.voucher_no, posting_date: x.voucher_date, description: 'Salary ' + x.salary_month, amount: x.outstanding })) };
  }
  if (doctype === 'Partner') {
    const g = (sql, ...a) => +db.prepare(sql).get(...a).v || 0;
    const trip = g(`SELECT COALESCE(SUM(l.line_total),0) v FROM ${tbl('Fleet Expense Line')} l JOIN ${tbl('Fleet Expense')} e ON e.name=l.parent AND l.parenttype='Fleet Expense' WHERE e.docstatus=1 AND l.partner=?`, name);
    const paidExp = g(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Fleet Expense')} WHERE docstatus=1 AND paid_by='Partner' AND partner=?`, name);
    const capIn = g(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Partner Transaction')} WHERE docstatus=1 AND partner=? AND transaction_type='Capital Investment'`, name) + g(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Payment')} WHERE docstatus=1 AND partner=? AND payment_type='Shareholder Capital In'`, name);
    const wd = g(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Partner Transaction')} WHERE docstatus=1 AND partner=? AND transaction_type='Withdrawal'`, name) + g(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Payment')} WHERE docstatus=1 AND partner=? AND payment_type='Shareholder Withdrawal'`, name);
    return { kind: 'Partner', cards: [['Trip Shares Credited', r2(trip), 'cur'], ['Capital Put In', r2(capIn), 'cur'], ['Expenses Paid by Him', r2(paidExp), 'cur'], ['Withdrawn', r2(wd), 'cur'], ['Balance (can withdraw)', r2(trip + capIn + paidExp - wd), 'due']], pending: [] };
  }
  return null;
}
function nextItemCode(type) {
  const P = getSingle('code_prefix', {})[type || 'Other'] || { p: CODE_DEF[type] || 'OT-', w: 4 };
  const esc = P.p.replace(/[\[\]*?]/g, c => '[' + c + ']');
  let n = 0;
  for (const r of db.prepare(`SELECT name FROM ${tbl('Item')} WHERE name GLOB ?`).all(esc + '[0-9]*')) { const x = parseInt(r.name.slice(P.p.length), 10); if (x > n) n = x; }
  let code; do { n++; code = P.p + String(n).padStart(P.w, '0'); } while (exists('Item', code));
  return code;
}
function linkSearch(doctype, txt, item, profile) {
  // units: only those that belong to a Unit Profile (old loose units are not offered any more)
  if (doctype === 'UoM' && !item) {
    const t = '%' + String(txt || '') + '%';
    const rows = profile
      ? db.prepare(`SELECT uom name, factor FROM ${tbl('Unit Profile Row')} WHERE parent=? AND uom LIKE ? UNION SELECT base_uom, 1 FROM ${tbl('Unit Profile')} WHERE name=? AND base_uom LIKE ? ORDER BY factor`).all(profile, t, profile, t)
      : db.prepare(`SELECT DISTINCT uom name FROM (SELECT base_uom uom FROM ${tbl('Unit Profile')} UNION SELECT uom FROM ${tbl('Unit Profile Row')}) WHERE uom LIKE ? ORDER BY uom COLLATE NOCASE LIMIT 60`).all(t);
    return rows.map(r => ({ name: r.name, title: r.factor && r.factor !== 1 ? `= ${r.factor}` : '' }));
  }
  if (doctype === 'UoM' && item && exists('Item', item)) {
    const base = value('Item', item, 'stock_uom'), t = String(txt || '').toLowerCase();
    return itemUnits(item).filter(u => !t || u.uom.toLowerCase().includes(t) || String(u.factor).includes(t))
      .map(u => ({ name: u.uom, title: u.factor === 1 && u.uom === base ? 'base unit' : `= ${+u.factor.toFixed(6)} ${base}` }));
  }
  const m = META[doctype];
  if (!m || m.child) throw new UserError('bad link', 400);
  const title = m.title;
  const extra = title ? `, ${q(title)} AS title` : '';
  const dis = m.fields.some(f => f.f === 'disabled') ? ' AND COALESCE(disabled,0)=0' : '';
  const sub = m.submittable ? ' AND docstatus=1' : '';
  const s = '%' + (txt || '') + '%';
  if (doctype === 'Payroll') return db.prepare(`SELECT name, salary_month FROM ${tbl('Payroll')} WHERE docstatus=1 AND (name LIKE ? OR salary_month LIKE ?) ORDER BY salary_month DESC LIMIT 30`).all(s, s)
    .map(r => ({ name: r.name, due: r2(payrollLinesOpen(r.name).reduce((t, x) => t + x.outstanding, 0)), m: r.salary_month }))
    .sort((x, y) => (y.due > 0) - (x.due > 0)).map(r => ({ name: r.name, title: `${r.m} · ${r.due > 0 ? 'unpaid ' + r.due.toLocaleString('en-US') : 'paid'}` }));
  if (doctype === 'Item') return db.prepare(`SELECT i.name, i.item_name AS title, i.stock_uom uom, (SELECT ROUND(COALESCE(SUM(base_qty),0),3) FROM sle WHERE item=i.name) stock FROM ${tbl('Item')} i WHERE (i.name LIKE ? OR i.item_name LIKE ?) AND COALESCE(i.disabled,0)=0 ORDER BY stock>0 DESC, i.name LIMIT 30`).all(s, s).map(r => Object.assign({}, r));
  return db.prepare(`SELECT name${extra} FROM ${tbl(doctype)} WHERE (name LIKE ?${title ? ` OR ${q(title)} LIKE ?` : ''})${dis}${sub} ORDER BY name LIMIT 20`)
    .all(...(title ? [s, s] : [s])).map(r => Object.assign({}, r));
}

/* ---------------- naming ---------------- */
function nextName(prefix) {
  const y = new Date().getFullYear().toString().slice(2);
  const p = prefix + y + '-';
  db.prepare('INSERT INTO series(prefix,current) VALUES(?,0) ON CONFLICT(prefix) DO NOTHING').run(p);
  db.prepare('UPDATE series SET current=current+1 WHERE prefix=?').run(p);
  const c = db.prepare('SELECT current FROM series WHERE prefix=?').get(p).current;
  return p + String(c).padStart(5, '0');
}

/* ---------------- uom helpers ---------------- */
// all units of an item: base unit + its Unit Profile + item-only extra units (item rows win on the same name)
function itemUnits(item) {
  const it = db.prepare(`SELECT stock_uom, unit_profile FROM ${tbl('Item')} WHERE name=?`).get(item);
  if (!it) return [];
  const map = new Map([[it.stock_uom, 1]]);
  if (it.unit_profile) for (const r of db.prepare(`SELECT uom, factor FROM ${tbl('Unit Profile Row')} WHERE parent=? ORDER BY idx`).all(it.unit_profile)) if (r.uom && r.factor > 0) map.set(r.uom, r.factor);
  for (const r of db.prepare(`SELECT uom, factor FROM ${tbl('Item UoM')} WHERE parent=? ORDER BY idx`).all(item)) if (r.uom && r.factor > 0) map.set(r.uom, r.factor);
  return [...map].map(([uom, factor]) => ({ uom, factor }));
}
function uomFactor(item, uom) {
  const it = db.prepare(`SELECT stock_uom FROM ${tbl('Item')} WHERE name=?`).get(item);
  if (!it) throw new UserError('Item not found: ' + item);
  if (!uom || uom === it.stock_uom) return 1;
  const r = itemUnits(item).find(x => x.uom === uom);
  if (!r) throw new UserError(`Unit "${uom}" is not defined for item ${item}. Give the item a Unit Profile that has it, or add it in Item › Extra Units.`);
  return r.factor;
}

/* ---------------- validation / compute ---------------- */
const r2 = v => Math.round((+v || 0) * 100) / 100;
function vatRegistered() { return !!+getSingle('company', {}).vat_registered; }
function vatRate() { const r = +getSingle('company', {}).vat_rate; return r > 0 ? r : 15; }
function ensureExpenseType(n) {
  n = String(n || '').trim(); if (!n || exists('Expense Type', n)) return n;
  db.prepare(`INSERT INTO ${tbl('Expense Type')}(name,docstatus,owner,created,modified,expense_type,category) VALUES(?,0,'system',?,?,?,?)`).run(n, now(), now(), n, /diesel|petrol|fuel/i.test(n) ? 'Fuel' : /oil|grease/i.test(n) ? 'Oil & Lubricants' : /filter/i.test(n) ? 'Filters' : /tyre|tire|puncture/i.test(n) ? 'Tyres' : /trip/i.test(n) ? 'Trip' : 'Other');
  return n;
}
function prepare(user, doctype, doc, isNew) {
  const m = META[doctype];
  const hid = hiddenFields(doctype);
  if (doctype === 'Fleet Expense') {
    // one bill, many lines; a new expense item name becomes its own account head
    if (!(doc.lines || []).some(r => r && r.expense_type) && doc.expense_type && +doc.amount > 0) doc.lines = [{ expense_type: doc.expense_type, description: doc.description, qty: 1, rate: +doc.amount, vat_rate: 0 }];
    let net = 0, vat = 0;
    doc.lines = (doc.lines || []).filter(r => r && (r.expense_type || +r.rate));
    for (const r of doc.lines) {
      r.expense_type = ensureExpenseType(r.expense_type);
      if (!r.expense_type) throw new UserError('Write the Expense Item on every line (e.g. Diesel, Oil Change, Puncture)');
      if (r.qty === '' || r.qty == null) r.qty = 1;
      r.vat_rate = 0; // the paid amount is the expense (VAT included, not claimed)
      r.amount = r2((+r.qty || 0) * (+r.rate || 0)); r.vat_amount = r2(r.amount * (+r.vat_rate || 0) / 100); r.line_total = r2(r.amount + r.vat_amount);
      net += r.amount; vat += r.vat_amount;
    }
    doc.net_amount = r2(net); doc.vat_total = r2(vat); doc.amount = r2(net + vat);
    doc.partner_share = r2(doc.lines.filter(r => r.partner).reduce((s, r) => s + (+r.line_total || 0), 0));
    doc.expense_type = doc.lines.length ? doc.lines.slice().sort((a, b) => b.line_total - a.line_total)[0].expense_type : null;
    if (doc.paid_by !== 'Company') doc.payment_mode = null; else if (!doc.payment_mode) doc.payment_mode = 'Cash';
  }
  if (doctype === 'Payment') {
    const t = doc.payment_type || 'Receive from Customer', amt = r2(+doc.amount || 0);
    if (amt < 0) throw new UserError('Amount cannot be negative');
    const party = t === 'Receive from Customer' ? 'customer' : t === 'Pay to Vendor' ? 'vendor' : t === 'Pay Driver Salary' ? 'payroll' : /Driver/.test(t) ? 'driver' : 'partner';
    for (const k of ['customer', 'vendor', 'partner', 'driver', 'payroll']) if (k !== party) doc[k] = null;
    if (party !== 'partner') doc.fleet = null;
    if (!doc[party]) throw new UserError(`Select the ${{ partner: 'Shareholder', customer: 'Customer', vendor: 'Vendor', driver: 'Driver', payroll: 'Payroll' }[party]}`);
    if (t === 'Pay Driver Salary') {
      // one payment clears the salary of the drivers on the chosen payroll (all of them, or the lines kept)
      const open = Object.fromEntries(payrollLinesOpen(doc.payroll, doc.name).map(r => [r.party, r]));
      if (!Object.keys(open).length && !(doc.allocations || []).length) throw new UserError(`${doc.payroll} has no unpaid salary (not submitted, or already paid)`);
      doc.allocations = (doc.allocations || []).filter(a => a && a.party && +a.allocated > 0).map(a => {
        const o = open[a.party]; if (!o) throw new UserError(`${doc.payroll}: nothing unpaid for ${a.party}`);
        if (+a.allocated > o.outstanding + 0.004) throw new UserError(`${a.party}: only ${o.outstanding} is unpaid`);
        return { voucher_type: 'Payroll', voucher_no: o.voucher_no, voucher_date: o.voucher_date, party: o.party, outstanding: o.outstanding, allocated: r2(+a.allocated) };
      });
      const al = r2(doc.allocations.reduce((s, a) => s + a.allocated, 0));
      if (!(al > 0)) throw new UserError('Nothing to pay: keep at least one driver line');
      if (!(amt > 0)) doc.amount = al;
      else if (Math.abs(amt - al) > 0.004) throw new UserError(`Amount ${amt} must be the same as the salary paid ${al} (change the driver lines for a part payment)`);
      doc.allocated_total = al; doc.advance_used = 0; doc.advance = 0;
    } else if (t === 'Driver Advance') {
      doc.allocations = []; doc.allocated_total = 0; doc.advance = 0; doc.advance_used = 0;
      if (!(amt > 0)) throw new UserError('Enter the amount');
    } else if (party === 'partner') {
      doc.allocations = []; doc.allocated_total = 0; doc.advance = 0; doc.advance_used = 0;
      if (!(amt > 0)) throw new UserError('Enter the amount');
    } else {
      const kind = party === 'customer' ? 'Customer' : 'Vendor';
      const open = Object.fromEntries(openEntries(kind, doc[party], doc.name).map(r => [r.voucher_no, r]));
      doc.allocations = (doc.allocations || []).filter(a => a && a.voucher_no && +a.allocated > 0).map(a => {
        const o = open[a.voucher_no]; if (!o) throw new UserError(`${a.voucher_no} has nothing open for ${doc[party]}`);
        if (+a.allocated > o.outstanding + 0.004) throw new UserError(`${a.voucher_no}: only ${o.outstanding} is open`);
        return { voucher_type: o.voucher_type, voucher_no: o.voucher_no, voucher_date: o.voucher_date, outstanding: o.outstanding, allocated: r2(+a.allocated) };
      });
      const al = r2(doc.allocations.reduce((s, a) => s + a.allocated, 0));
      doc.allocated_total = al; doc.advance_used = r2(Math.max(0, al - amt)); doc.advance = r2(Math.max(0, amt - al));
      if (doc.advance_used > 0.004) { const av = advanceBalance(kind, doc[party], doc.name); if (doc.advance_used > av + 0.004) throw new UserError(`Cleared ${al} is more than the amount ${amt}${av ? ' + advance ' + av : ''}`); }
      if (!(amt > 0) && !(al > 0)) throw new UserError('Enter the amount');
    }
  }
  if (doctype === 'Payroll') {
    if (!/^\d{4}-\d{2}$/.test(doc.salary_month || '')) throw new UserError('Salary Month must be like 2026-12');
    if (isNew && (!doc.posting_date || doc.posting_date === now().slice(0, 10))) doc.posting_date = lastDay(doc.salary_month);
    const seen = new Set(); let g = 0, dd = 0, ad = 0, nt = 0;
    doc.lines = (doc.lines || []).filter(r => r && r.driver);
    if (!doc.lines.length) throw new UserError('Add at least one driver');
    for (const r of doc.lines) {
      if (seen.has(r.driver)) throw new UserError(`${r.driver} is twice in the list`); seen.add(r.driver);
      const dv = exists('Driver', r.driver) ? getDoc('Driver', r.driver) : {};
      if (!r.fleet) r.fleet = dv.default_fleet || (db.prepare(`SELECT name FROM ${tbl('Fleet')} WHERE default_driver=? LIMIT 1`).get(r.driver) || {}).name || null;
      if (r.basic === '' || r.basic == null) r.basic = +dv.monthly_salary || 0;
      const gross = (+r.basic || 0) + (+r.allowances || 0) + (+r.commission || 0) + (+r.overtime || 0);
      const openAdv = driverAdvance(r.driver, '', doc.name);
      if (r.advance_recovery === '' || r.advance_recovery == null) r.advance_recovery = r2(Math.max(0, Math.min(openAdv, gross - (+r.deductions || 0))));
      if (+r.advance_recovery > openAdv + 0.004) throw new UserError(`${r.driver}: open advance is only ${openAdv}`);
      r.net_pay = r2(gross - (+r.deductions || 0) - (+r.advance_recovery || 0));
      if (r.net_pay < -0.004) throw new UserError(`${r.driver}: deductions are more than the earnings`);
      const dup = db.prepare(`SELECT p.name FROM ${tbl('Payroll Line')} l JOIN ${tbl('Payroll')} p ON p.name=l.parent AND l.parenttype='Payroll' WHERE p.docstatus=1 AND p.salary_month=? AND l.driver=? AND p.name<>?`).get(doc.salary_month, r.driver, doc.name || '')
        || db.prepare(`SELECT name FROM ${tbl('Driver Salary')} WHERE docstatus=1 AND salary_month=? AND driver=?`).get(doc.salary_month, r.driver);
      if (dup) throw new UserError(`Salary of ${doc.salary_month} for ${r.driver} is already in ${dup.name}`);
      g += gross; dd += +r.deductions || 0; ad += +r.advance_recovery || 0; nt += r.net_pay;
    }
    doc.total_gross = r2(g); doc.total_deductions = r2(dd); doc.total_advance = r2(ad); doc.total_net = r2(nt);
  }
  if (doctype === 'Vehicle Asset') {
    const cost = +doc.cost || 0; if (!(cost > 0)) throw new UserError('Enter the Vehicle Cost');
    if (doc.down_payment === '' || doc.down_payment == null) doc.down_payment = +doc.installments > 0 ? 0 : cost;
    if (+doc.down_payment > cost) throw new UserError('Paid Now cannot be more than the cost');
    if (+doc.salvage_value >= cost) throw new UserError('Value at the End must be less than the cost');
    if (!(+doc.useful_life_months > 0)) throw new UserError('Enter the Useful Life in months');
    doc.financed_amount = r2(cost - (+doc.down_payment || 0));
    if (doc.financed_amount > 0) {
      if (!(+doc.installments > 0)) throw new UserError('Enter the Number of Installments for the financed part');
      if (!doc.first_due_date) throw new UserError('Enter the First Installment Date');
      doc.monthly_installment = r2((doc.financed_amount + (+doc.profit_amount || 0)) / doc.installments);
    } else { doc.monthly_installment = null; doc.installments = null; doc.first_due_date = null; doc.profit_amount = null; doc.lender = null; }
    if (doc.paid_from !== 'Partner Capital') doc.partner = null; else if (!doc.partner) throw new UserError('Select the Partner');
  }
  if (doctype === 'Loan Installment' && doc.vehicle_asset) {
    const a = exists('Vehicle Asset', doc.vehicle_asset) ? getDoc('Vehicle Asset', doc.vehicle_asset) : null;
    if (a && a.docstatus != 1) throw new UserError('Submit the Vehicle Asset first');
    if (a) {
      const sch = loanSchedule(a, doc.name);
      if (!sch.length) throw new UserError('This vehicle has no bank finance');
      const no = +doc.installment_no || (sch.find(s => !s.paid) || {}).no;
      const s = sch.find(x => x.no === no); if (!s) throw new UserError('All installments are paid');
      if (s.paid) throw new UserError(`Installment ${no} is already paid (${s.paid})`);
      doc.installment_no = no; doc.due_date = s.due;
      if (doc.principal === '' || doc.principal == null) doc.principal = s.principal;
      if (doc.profit === '' || doc.profit == null) doc.profit = s.profit;
      doc.amount = r2((+doc.principal || 0) + (+doc.profit || 0));
    }
  }
  if ((doctype === 'Purchase Receipt' || doctype === 'Delivery Order') && !hid.has('transport_type')) {
    // keep only the fields of the chosen transport (values left over from switching the option are dropped)
    const t = doc.transport_type || (doctype === 'Delivery Order' ? 'Own Fleet' : 'Vendor Delivered');
    const own = ['fleet', 'driver', doctype === 'Delivery Order' ? 'freight_charges' : 'trip_charge', 'start_odometer', 'end_odometer'].concat(doctype === 'Delivery Order' ? ['trip_expense', 'other_kind', 'other_desc', 'other_amount'] : []), hire = ['hired_vehicle', 'hire_driver', 'hire_rent'];
    for (const k of (t === 'Own Fleet' ? hire : t === 'Hired Vehicle' ? own : own.concat(hire))) doc[k] = null;
    if (t !== 'Vendor Delivered') doc.vendor_transport_paid = null;
    if (doctype === 'Purchase Receipt' && !(+doc.vendor_transport_paid > 0)) { doc.vendor_transport_paid = null; doc.vendor_vehicle_type = null; doc.vendor_transport_mode = null; }
    if (doctype === 'Delivery Order' && !(+doc.other_amount > 0)) { doc.other_amount = null; doc.other_kind = null; doc.other_desc = null; }
    if (doctype === 'Delivery Order' && +doc.other_amount > 0 && !doc.other_kind) throw new UserError('Choose whether the Other Amount is Income or Expense');
  }
  if (doctype === 'Delivery Order' && isNew) doc.delivery_status = 'Pending';
  // recipe name: product name (+ 2, 3 … when the product has more recipes)
  if (doctype === 'BOM' && !String(doc.bom_name || '').trim() && doc.item && exists('Item', doc.item)) {
    const base = value('Item', doc.item, 'item_name') || doc.item; let n = base, i = 2;
    while (exists('BOM', n)) n = `${base} - ${i++}`;
    doc.bom_name = n;
  }
  if (doctype === 'BOM' && !String(doc.bom_name || '').trim()) throw new UserError('Select the Finished Product');
  for (const f of m.fields) {
    if (hid.has(f.f)) { if (isNew) doc[f.f] = null; continue; }
    if (f.t === 'table') {
      doc[f.f] = (doc[f.f] || []).filter(r => r && Object.values(r).some(v => v !== '' && v != null));
      for (const r of doc[f.f]) {
        const cm = META[f.o];
        if (r.item && cm.fields.some(x => x.f === 'uom') && !r.uom) r.uom = value('Item', r.item, 'stock_uom');
        if (cm.fields.some(x => x.f === 'warehouse') && !r.warehouse && doc.default_warehouse) r.warehouse = doc.default_warehouse;
        if ('rate' in r || cm.fields.some(x => x.f === 'amount')) r.amount = r2((+r.qty || 0) * (+r.rate || 0));
        for (const cf of cm.fields) {
          if (cf.req && (r[cf.f] === '' || r[cf.f] == null)) throw new UserError(`${lb(f.l)}: row ${doc[f.f].indexOf(r) + 1} - "${lb(cf.l)}" is required`);
          if (cf.t === 'link' && r[cf.f] && !exists(cf.o, r[cf.f])) throw new UserError(`${cf.l}: "${r[cf.f]}" not found`);
        }
        if (cm.fields.some(x => x.f === 'qty') && r.item && doctype !== 'BOM' && doctype !== 'Stock Adjustment' && !(+r.qty > 0)) throw new UserError(`${f.l}: row ${doc[f.f].indexOf(r) + 1} qty must be greater than 0`);
        if (r.item && r.uom && cm.fields.some(x => x.f === 'uom')) uomFactor(r.item, r.uom);
      }
    } else {
      if (isNew && (doc[f.f] === undefined || doc[f.f] === '') && f.d !== undefined) doc[f.f] = f.d === '@today' ? today() : f.d;
      if (f.req && (doc[f.f] === '' || doc[f.f] == null)) throw new UserError(`"${lb(f.l)}" is required`);
      if (f.t === 'link' && doc[f.f] && !exists(f.o, doc[f.f])) throw new UserError(`${f.l}: "${doc[f.f]}" not found`);
      if (NUM.has(f.t) && doc[f.f] !== undefined && doc[f.f] !== null && doc[f.f] !== '') doc[f.f] = f.t === 'check' ? (doc[f.f] ? 1 : 0) : +doc[f.f];
    }
  }
  // warehouse restriction
  if (user.warehouses.length) {
    for (const f of m.fields.filter(f => f.t === 'table')) for (const r of doc[f.f] || [])
      for (const k of ['warehouse', 's_warehouse', 't_warehouse']) if (r[k] && !user.warehouses.includes(r[k]))
        throw new UserError(`You are not allowed to use warehouse "${r[k]}"`, 403);
  }
  // doctype specific
  if (doc.items && ['Purchase Receipt', 'Delivery Order'].includes(doctype)) doc.total = r2(doc.items.reduce((s, r) => s + (+r.amount || 0), 0));
  // Manufacture by adjustment: raw material out (−) must equal finished goods in (+), in base units
  if (doctype === 'Stock Adjustment' && /^Manufacture/.test(doc.purpose || '')) {
    let out = 0, inn = 0; const bu = new Set();
    for (const r of doc.items || []) { const b = (+r.qty || 0) * uomFactor(r.item, r.uom || value('Item', r.item, 'stock_uom')); bu.add(value('Item', r.item, 'stock_uom')); if (b < 0) out -= b; else inn += b; }
    if (!(out > 0) || !(inn > 0)) throw new UserError('Manufacture: put raw material with − qty (out) and finished goods with + qty (in)');
    if (Math.abs(out - inn) > 0.001) throw new UserError(`Manufacture: raw material out ${r2(out)} and finished goods in ${r2(inn)} must be equal (base unit${bu.size === 1 ? ' ' + [...bu][0] : 's'})`);
  }
  if (doctype === 'Stock Transfer') for (const r of doc.items || []) if (r.s_warehouse === r.t_warehouse) throw new UserError('From and To warehouse cannot be same');
  if (doctype === 'Production Order') {
    doc.total_input = r2((doc.raw_items || []).reduce((s, r) => s + r.qty * uomFactor(r.item, r.uom), 0));
    doc.total_output = r2((doc.finished_items || []).reduce((s, r) => s + r.qty * uomFactor(r.item, r.uom), 0));
    const st = doc.scrap_type || 'None';
    doc.scrap_qty = st === 'Percentage' ? r2(doc.total_input * (+doc.scrap_value || 0) / 100) : st === 'Fixed Qty' ? r2(+doc.scrap_value || 0) : 0;
    if (doc.scrap_qty > 0 && (!doc.scrap_item || !doc.scrap_warehouse)) throw new UserError('Select Scrap Item and Recycle Warehouse');
    if (doc.scrap_qty > doc.total_input) throw new UserError('Scrap cannot be more than total input');
    // planned output (finished unit) reduced by the scrap share of the raw input; without a plan: input - scrap (same unit)
    const plan = +doc.batch_qty || 0;
    doc.expected_output = plan > 0 ? r2(plan * (1 - (doc.total_input ? doc.scrap_qty / doc.total_input : 0))) : r2(doc.total_input - doc.scrap_qty);
    doc.process_loss = (doc.finished_items || []).length ? r2(doc.expected_output - doc.total_output) : null;
  }
  if (doctype === 'BOM') {
    if (doc.scrap_type && doc.scrap_type !== 'None' && (!doc.scrap_item || !doc.scrap_warehouse)) throw new UserError('Select Scrap Item and Recycle Warehouse for scrap');
    if (doc.scrap_type === 'Percentage' && !(+doc.scrap_value >= 0 && +doc.scrap_value < 100)) throw new UserError('Scrap % must be between 0 and 100');
  }
  if (doctype === 'Fleet') {
    const tot = (doc.partners || []).reduce((s, r) => s + (+r.share_percent || 0), 0);
    if ((doc.partners || []).length && Math.abs(tot - 100) > 0.01) throw new UserError(`Partner equity total is ${tot}%. It must be 100%.`);
  }
  if (doctype === 'Unit Profile') {
    const seen = new Set();
    doc.base_uom = String(doc.base_uom || '').trim(); if (!doc.base_uom) throw new UserError('Write the Base Unit (e.g. kg, Meter, Liter, Nos)');
    if (!exists('UoM', doc.base_uom)) db.prepare(`INSERT INTO ${tbl('UoM')}(name,docstatus,owner,created,modified,uom_name) VALUES(?,0,?,?,?,?)`).run(doc.base_uom, user.username, now(), now(), doc.base_uom);
    // the base unit is always 1: it is never listed again in the table
    doc.units = (doc.units || []).filter(r => String(r.uom || '').trim() && String(r.uom).trim().toLowerCase() !== doc.base_uom.toLowerCase());
    for (const r of doc.units) {
      r.uom = String(r.uom).trim();
      if (!(+r.factor > 0)) throw new UserError(`"${r.uom}": enter how many ${doc.base_uom} it holds`);
      if (seen.has(r.uom.toLowerCase())) throw new UserError(`"${r.uom}" is twice in the list`);
      seen.add(r.uom.toLowerCase());
      if (!exists('UoM', r.uom)) db.prepare(`INSERT INTO ${tbl('UoM')}(name,docstatus,owner,created,modified,uom_name) VALUES(?,0,?,?,?,?)`).run(r.uom, user.username, now(), now(), r.uom);
    }
  }
  if (doctype === 'Item' && isNew) {
    const code = String(doc.item_code || '').trim();
    if (!code) doc.item_code = nextItemCode(doc.item_type);
    else { // a code typed by the user sets the pattern for this item type (e.g. YRN-0005 → YRN-0006 next)
      const mm = code.match(/^(.*?)(\d+)$/);
      if (mm) { const P = getSingle('code_prefix', {}); P[doc.item_type || 'Other'] = { p: mm[1], w: mm[2].length }; setSingle('code_prefix', P); }
    }
  }
  if (doctype === 'Item' && isNew && !doc.unit_profile && !doc.__no_profile) throw new UserError('Choose a Unit Profile (Weight, Length, Volume, Count…) — it gives the base unit and all package units');
  if (doctype === 'Purchase Receipt' && doc.reference_no) {
    doc.reference_no = String(doc.reference_no).trim();
    const dup = db.prepare(`SELECT name FROM ${tbl('Purchase Receipt')} WHERE reference_no=? COLLATE NOCASE AND name<>? AND docstatus<2`).get(doc.reference_no, doc.name || '');
    if (dup && !doc.__allow_dup_ref) { const e = new UserError(`Reference No "${doc.reference_no}" is already used in ${dup.name}. Save anyway?`, 409); e.kind = 'DUP_REF'; throw e; }
  }
  if (doctype === 'Scrap Entry') {
    if (String(doc.action || '').startsWith('Move')) {
      if (!doc.scrap_warehouse) throw new UserError('Select the Scrap Warehouse');
      if (!['Scrap', 'Recycle'].includes(value('Warehouse', doc.scrap_warehouse, 'warehouse_type'))) throw new UserError(`"${doc.scrap_warehouse}" is not a Scrap warehouse (Warehouses › Type = Scrap)`);
      if ((doc.items || []).some(r => r.warehouse === doc.scrap_warehouse)) throw new UserError('From Warehouse and Scrap Warehouse are the same');
    } else doc.scrap_warehouse = null;
  }
  if (doctype === 'Item' && doc.unit_profile) {
    const b = value('Unit Profile', doc.unit_profile, 'base_uom');
    if (b) {
      const old = doc.name ? value('Item', doc.name, 'stock_uom') : null;
      if (old && old !== b && db.prepare('SELECT 1 FROM sle WHERE item=? LIMIT 1').get(doc.name)) throw new UserError(`This item already has stock in ${old}; the profile "${doc.unit_profile}" uses ${b} as base unit`);
      doc.stock_uom = b;
    }
  }
  if ((doctype === 'Purchase Receipt' || doctype === 'Delivery Order') && modules().fleet) {
    const t = doc.transport_type || (doctype === 'Delivery Order' ? 'Own Fleet' : 'Vendor Delivered');
    doc.transport_type = t;
    const blank = v => v === '' || v == null;
    const chargeF = doctype === 'Delivery Order' ? 'freight_charges' : 'trip_charge';
    if (t === 'Own Fleet') {
      if (!doc.fleet) throw new UserError('Select the Own Fleet / Vehicle');
      if (!doc.driver) doc.driver = value('Fleet', doc.fleet, 'default_driver');
      if (!doc.driver) throw new UserError('Select the Driver');
      if (blank(doc[chargeF])) throw new UserError(doctype === 'Delivery Order' ? 'Enter the Rent Commitment for this round (0 if free)' : 'Enter Trip Charge for this round (0 if none)');
      doc.hired_vehicle = null; doc.hire_driver = null; doc.hire_rent = null;
    } else if (t === 'Hired Vehicle') {
      if (!doc.hired_vehicle) throw new UserError('Select the Hired Vehicle (add it once in Fleet › Hired Vehicles)');
      if (blank(doc.hire_rent)) throw new UserError('Enter Rent Paid for this round');
      doc.fleet = null; doc.driver = null; doc[chargeF] = null; doc.start_odometer = null; doc.end_odometer = null;
    } else {
      doc.fleet = null; doc.driver = null; doc[chargeF] = null; doc.hired_vehicle = null; doc.hire_driver = null; doc.hire_rent = null; doc.start_odometer = null; doc.end_odometer = null;
    }
  }
  if (doctype === 'Driver Salary') {
    if (!/^\d{4}-\d{2}$/.test(doc.salary_month || '')) throw new UserError('Salary Month must be like 2026-12');
    if (!doc.fleet) doc.fleet = value('Driver', doc.driver, 'default_fleet') || null;
    doc.net_pay = r2((+doc.basic || 0) + (+doc.allowance || 0) - (+doc.deduction || 0));
    const dup = db.prepare(`SELECT name FROM ${tbl('Driver Salary')} WHERE driver=? AND salary_month=? AND docstatus=1 AND name<>?`).get(doc.driver, doc.salary_month, doc.name || '');
    if (dup) throw new UserError(`Salary of ${doc.salary_month} already paid to ${doc.driver} (${dup.name})`);
  }
  if (doctype === 'Fleet Expense') {
    if (doc.paid_by === 'Driver (reimburse)' && !doc.driver) throw new UserError('Select the Driver who paid (for reimbursement)');
    if (doc.paid_by === 'Partner' && !doc.partner) throw new UserError('Select the Partner who paid');
    if (!doc.driver && doc.fleet) doc.driver = value('Fleet', doc.fleet, 'default_driver') || doc.driver;
    if (!(+doc.amount > 0)) throw new UserError('Amount must be greater than 0');
  }
  if (doctype === 'Partner Transaction') {
    const share = db.prepare(`SELECT share_percent FROM ${tbl('Fleet Partner')} WHERE parent=? AND partner=?`).get(doc.fleet, doc.partner);
    if (!share) throw new UserError(`${doc.partner} is not a partner in ${doc.fleet}. Add them in Fleet > Partnership.`);
    if (doc.transaction_type === 'Withdrawal' && doc.basis === 'Percentage of Profit Share') {
      if (!doc.from_date || !doc.to_date) throw new UserError('Select Profit Period From / To for percentage withdrawal');
      const p = fleetProfit(doc.fleet, doc.from_date, doc.to_date);
      doc.amount = r2(p.net * share.share_percent / 100 * (+doc.percentage || 0) / 100);
      if (!(doc.amount > 0)) throw new UserError(`Fleet net profit for this period is ${p.net}; nothing to withdraw.`);
    }
  }
  if (doctype === 'User') {
    if (doc.new_password) { if (String(doc.new_password).length < 4) throw new UserError('Password too short (min 4)'); doc.password_hash = hashPw(doc.new_password); }
    else if (isNew) throw new UserError('Set a password for the new user');
    if (!/^[A-Za-z0-9_.@-]+$/.test(doc.username || '')) throw new UserError('Username: only letters, numbers, . _ - @');
  }
  return doc;
}

function fleetProfit(fleet, from, to) {
  const a = [fleet, from || '0000-01-01', to || '9999-12-31'];
  const freight = db.prepare(`SELECT COALESCE(SUM(freight_charges),0) v FROM ${tbl('Delivery Order')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ? AND name NOT IN (SELECT delivery_order FROM ${tbl('Fleet Income')} WHERE delivery_order IS NOT NULL AND docstatus<2)`).get(...a).v;
  const other = db.prepare(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Fleet Income')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ? AND (delivery_order IS NULL OR delivery_order='')`).get(...a).v;
  const delInc = db.prepare(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Fleet Income')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ? AND delivery_order IS NOT NULL AND delivery_order<>''`).get(...a).v;
  const inward = db.prepare(`SELECT COALESCE(SUM(trip_charge),0) v FROM ${tbl('Purchase Receipt')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ?`).get(...a).v;
  const vatReg = vatRegistered();
  let exp = db.prepare(`SELECT COALESCE(SUM(${vatReg ? 'COALESCE(net_amount, amount)' : 'amount'}),0) v FROM ${tbl('Fleet Expense')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ?`).get(...a).v;
  const prevDay = d => d <= '0001-01-02' ? '0000-01-01' : new Date(Date.parse(d) - 864e5).toISOString().slice(0, 10);
  let dep = 0; for (const x of db.prepare(`SELECT * FROM ${tbl('Vehicle Asset')} WHERE docstatus=1 AND fleet=?`).all(a[0])) dep += depreciationTo(x, a[2]) - depreciationTo(x, prevDay(a[1]));
  const fin = db.prepare(`SELECT COALESCE(SUM(i.profit),0) v FROM ${tbl('Loan Installment')} i JOIN ${tbl('Vehicle Asset')} v ON v.name=i.vehicle_asset WHERE i.docstatus=1 AND v.fleet=? AND i.posting_date BETWEEN ? AND ?`).get(...a).v;
  exp += dep + fin;
  const sal = db.prepare(`SELECT COALESCE(SUM(net_pay),0) v FROM ${tbl('Driver Salary')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ?`).get(...a).v
    + db.prepare(`SELECT COALESCE(SUM(COALESCE(l.basic,0)+COALESCE(l.allowances,0)+COALESCE(l.commission,0)+COALESCE(l.overtime,0)-COALESCE(l.deductions,0)),0) v FROM ${tbl('Payroll Line')} l JOIN ${tbl('Payroll')} p ON p.name=l.parent AND l.parenttype='Payroll' WHERE p.docstatus=1 AND l.fleet=? AND p.posting_date BETWEEN ? AND ?`).get(...a).v;
  const fr = freight + delInc + inward;
  return { income: r2(fr + other), freight: r2(fr), delivery: r2(freight + delInc), receiving: r2(inward), other: r2(other), expense: r2(exp + sal), salaries: r2(sal), running: r2(exp), depreciation: r2(dep), finance: r2(fin), net: r2(fr + other - exp - sal) };
}

/* ---------------- write ---------------- */
function writeRow(doctype, row, cols) {
  const keys = cols.filter(c => c in row);
  db.prepare(`INSERT INTO ${tbl(doctype)} (${keys.map(q).join(',')}) VALUES (${keys.map(() => '?').join(',')})`)
    .run(...keys.map(k => row[k] === undefined ? null : (typeof row[k] === 'object' && row[k] !== null ? JSON.stringify(row[k]) : row[k])));
}
const lb = l => String(l || '').replace(/\s*\(.*$/, '');
let TXD = 0; // nested calls (e.g. a receipt that makes a transport payment) run as savepoints
function tx(fn) {
  if (TXD > 0) {
    const sp = 'sp' + TXD; db.exec('SAVEPOINT ' + sp); TXD++;
    try { const r = fn(); db.exec('RELEASE ' + sp); return r; } catch (e) { db.exec('ROLLBACK TO ' + sp); db.exec('RELEASE ' + sp); throw e; } finally { TXD--; }
  }
  db.exec('BEGIN IMMEDIATE'); TXD = 1;
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } finally { TXD = 0; }
}
function audit(user, action, doctype, name) {
  db.prepare('INSERT INTO audit(ts,user,action,doctype,docname) VALUES(?,?,?,?,?)').run(now(), user.username, action, doctype, name);
}

let DEMO_WRITE = false;
function demoActive() { try { return db.prepare('SELECT COUNT(*) c FROM demo_docs').get().c > 0; } catch (e) { return false; } }
function demoGuard() {
  if (DEMO_WRITE) return;
  let n = 0; try { n = db.prepare('SELECT COUNT(*) c FROM demo_docs').get().c; } catch (e) {}
  if (n) throw new UserError('Demo mode is read-only. Explore freely; to start real work remove the demo in Settings › Demo Data.', 423);
}
// what changed between the saved document and the new values, e.g. "Rent Commitment: 800 → 850; Items row 1 Qty: 500 → 480"
function diffDoc(doctype, a, b) {
  const m = META[doctype], out = [];
  const v = x => x === null || x === undefined || x === '' ? '' : (typeof x === 'number' ? String(r2(x)) : String(x));
  const same = (x, y) => v(x) === v(y) || (!isNaN(+v(x)) && !isNaN(+v(y)) && v(x) !== '' && v(y) !== '' && +x === +y);
  for (const f of m.fields) {
    if (['password', 'image'].includes(f.t) || !(f.f in b)) continue;
    if (f.t === 'table') {
      const A = a[f.f] || [], B = b[f.f] || [], cf = META[f.o].fields.filter(x => !['image', 'password'].includes(x.t));
      if (A.length !== B.length) out.push(`${lb(f.l)}: ${A.length} → ${B.length} rows`);
      for (let i = 0; i < Math.min(A.length, B.length); i++) for (const x of cf) if (x.f in B[i] && !same(A[i][x.f], B[i][x.f])) out.push(`${lb(f.l)} row ${i + 1} ${lb(x.l)}: ${v(A[i][x.f]) || '—'} → ${v(B[i][x.f]) || '—'}`);
    } else if (!same(a[f.f], b[f.f])) out.push(`${lb(f.l)}: ${v(a[f.f]) || '—'} → ${v(b[f.f]) || '—'}`);
  }
  return out.slice(0, 40).join('; ');
}
function save(user, doctype, doc, existingName) {
  if (user.username !== 'system') demoGuard();
  const m = META[doctype];
  if (!m || m.child) throw new UserError('Unknown document type', 404);
  return tx(() => {
    let old = null;
    if (existingName) {
      can(user, doctype, 'write');
      old = getDoc(doctype, existingName);
      checkOwn(user, doctype, old);
      if (old.docstatus != 0) throw new UserError('Submitted documents are locked. Use ✎ Edit (with a reason) to open them.');
    } else can(user, doctype, 'create');
    doc = prepare(user, doctype, Object.assign({}, doc), !old);
    let name = old ? old.name : (m.key ? String(doc[m.key]).trim() : (doc.__amend_of ? amendName(doctype, doc.__amend_of) : nextName(m.series)));
    if (old && m.key && String(doc[m.key]).trim() !== old.name) { name = String(doc[m.key]).trim(); renameInner(doctype, old.name, name); }
    if (!old && exists(doctype, name)) throw new UserError(`${doctype} "${name}" already exists`);
    const cols = colsOf(doctype).map(f => f.f).concat(doctype === 'User' ? ['password_hash'] : []);
    if (old) {
      const keys = cols.filter(c => c in doc && !(c === 'password_hash' && !doc.password_hash));
      if (keys.length) db.prepare(`UPDATE ${tbl(doctype)} SET ${keys.map(k => q(k) + '=?').join(',')}, modified=? WHERE name=?`)
        .run(...keys.map(k => doc[k] === undefined ? null : doc[k]), now(), name);
    } else {
      writeRow(doctype, Object.assign({}, doc, { name, docstatus: 0, owner: user.username, created: now(), modified: now() }), ['name', 'docstatus', 'owner', 'created', 'modified'].concat(cols));
    }
    for (const f of m.fields.filter(f => f.t === 'table')) {
      db.prepare(`DELETE FROM ${tbl(f.o)} WHERE parent=? AND parenttype=? AND parentfield=?`).run(name, doctype, f.f);
      (doc[f.f] || []).forEach((r, i) => writeRow(f.o, Object.assign({}, r, { parent: name, parenttype: doctype, parentfield: f.f, idx: i + 1 }),
        ['parent', 'parenttype', 'parentfield', 'idx'].concat(colsOf(f.o).map(x => x.f))));
    }
    if (old) { const ch = diffDoc(doctype, old, doc); if (ch) audit(user, 'Changed: ' + ch, doctype, name); }
    // password set by admin: that user's open logins are closed (current login of the editor is kept)
    if (doctype === 'User' && old && doc.new_password) db.prepare('DELETE FROM sessions WHERE username=? AND token<>?').run(name, user.token || '');
    audit(user, old ? 'Update' : 'Create', doctype, name);
    return getDoc(doctype, name);
  });
}

/* ---------------- rename (updates every link) ---------------- */
function renameInner(doctype, oldName, newName) {
  if (!newName) throw new UserError('Name cannot be empty');
  if (exists(doctype, newName)) throw new UserError(`${doctype} "${newName}" already exists`);
  if (doctype === 'User' && oldName === 'admin') throw new UserError('The admin username cannot be changed');
  db.prepare(`UPDATE ${tbl(doctype)} SET name=? WHERE name=?`).run(newName, oldName);
  for (const f of META[doctype].fields.filter(f => f.t === 'table')) db.prepare(`UPDATE ${tbl(f.o)} SET parent=? WHERE parent=? AND parenttype=?`).run(newName, oldName, doctype);
  for (const [dn, m] of Object.entries(META)) for (const f of m.fields) if (f.t === 'link' && f.o === doctype)
    db.prepare(`UPDATE ${tbl(dn)} SET ${q(f.f)}=? WHERE ${q(f.f)}=?`).run(newName, oldName);
  if (doctype === 'Item') db.prepare('UPDATE sle SET item=? WHERE item=?').run(newName, oldName);
  if (doctype === 'Warehouse') db.prepare('UPDATE sle SET warehouse=? WHERE warehouse=?').run(newName, oldName);
  if (doctype === 'UoM') { db.prepare('UPDATE sle SET uom=? WHERE uom=?').run(newName, oldName); db.prepare(`UPDATE ${tbl('Unit Profile Row')} SET uom=? WHERE uom=?`).run(newName, oldName); }
  if (doctype === 'User') { db.prepare('UPDATE sessions SET username=? WHERE username=?').run(newName, oldName); for (const d of DOCTYPES) db.prepare(`UPDATE ${tbl(d)} SET owner=? WHERE owner=?`).run(newName, oldName); }
  if (doctype === 'Role') db.prepare(`UPDATE ${tbl('User Role')} SET role=? WHERE role=?`).run(newName, oldName);
  try { db.prepare('UPDATE demo_docs SET name=? WHERE doctype=? AND name=?').run(newName, doctype, oldName); } catch (e) {}
}

/* ---------------- stock ---------------- */
function balance(item, wh, uom) {
  const tp = value('Item', item, 'track_packages');
  if (tp) return db.prepare('SELECT COALESCE(SUM(qty),0) b FROM sle WHERE item=? AND warehouse=? AND uom=?').get(item, wh, uom).b;
  return db.prepare('SELECT COALESCE(SUM(base_qty),0) b FROM sle WHERE item=? AND warehouse=?').get(item, wh).b / uomFactor(item, uom);
}
// moving-average valuation (per item, all warehouses)
function avgRate(item) {
  const r = db.prepare('SELECT SUM(base_qty) q, SUM(base_qty*rate) v FROM sle WHERE item=?').get(item);
  if (r && r.q > 1e-9 && r.v != null) return r.v / r.q;
  return +value('Item', item, 'standard_rate') || 0;
}
function stockMoves(doctype, d) {
  const mv = [];
  // brate = rate per base unit; null = use moving average
  const add = (r, wh, sign, brate) => mv.push({ item: r.item, warehouse: wh, uom: r.uom || value('Item', r.item, 'stock_uom'), qty: sign * r.qty, brate });
  const own = r => (+r.rate || 0) / uomFactor(r.item, r.uom);
  if (doctype === 'Purchase Receipt') d.items.forEach(r => add(r, r.warehouse, 1, own(r)));
  if (doctype === 'Stock Transfer') d.items.forEach(r => { add(r, r.s_warehouse, -1, null); add(r, r.t_warehouse, 1, null); });
  if (doctype === 'Delivery Order') d.items.forEach(r => add(r, r.warehouse, -1, null));
  if (doctype === 'Stock Adjustment' && /^Manufacture/.test(d.purpose || '')) {
    // finished goods take the value of the raw material used (unless a rate is typed)
    let val = 0, inB = 0;
    for (const r of d.items) { const b = +r.qty * uomFactor(r.item, r.uom || value('Item', r.item, 'stock_uom')); if (b < 0) val += -b * avgRate(r.item); else inB += b; }
    d.items.forEach(r => add(r, r.warehouse, 1, +r.qty > 0 ? (+r.rate ? own(r) : (inB ? val / inB : null)) : null));
  } else if (doctype === 'Stock Adjustment') d.items.forEach(r => add(r, r.warehouse, 1, +r.qty > 0 && +r.rate ? own(r) : null));
  if (doctype === 'Scrap Entry') d.items.forEach(r => { add(r, r.warehouse, -1, null); if (d.scrap_warehouse) add(r, d.scrap_warehouse, 1, null); });
  if (doctype === 'Production Order') {
    let inVal = 0;
    for (const r of d.raw_items) { const br = avgRate(r.item); inVal += r.qty * uomFactor(r.item, r.uom) * br; add(r, r.s_warehouse, -1, br); }
    let scrapVal = 0;
    if (+d.scrap_qty > 0) { const br = avgRate(d.scrap_item); scrapVal = d.scrap_qty * br; mv.push({ item: d.scrap_item, warehouse: d.scrap_warehouse, uom: value('Item', d.scrap_item, 'stock_uom'), qty: +d.scrap_qty, brate: br }); }
    const outBase = d.finished_items.reduce((s, r) => s + r.qty * uomFactor(r.item, r.uom), 0) || 1;
    const fr = Math.max(0, inVal - scrapVal) / outBase;
    d.finished_items.forEach(r => add(r, r.t_warehouse, 1, fr));
    d.__unit_cost = r2(fr);
  }
  return mv;
}
// item tracked by package, taken out in its base unit: open whole packages (e.g. 13Kg bags) and keep the rest loose
function breakPackages(mv) {
  const out = [];
  const used = {};
  for (const x of mv) {
    out.push(x);
    if (!(x.qty < 0) || !value('Item', x.item, 'track_packages')) continue;
    const base = value('Item', x.item, 'stock_uom'); if (x.uom !== base) continue;
    const k = x.item + '|' + x.warehouse;
    used[k] = (used[k] || 0) + x.qty;
    let short = -used[k] - balance(x.item, x.warehouse, base);
    if (short <= 1e-9) continue;
    const packs = itemUnits(x.item).filter(u => u.uom !== base && u.factor > 0).sort((a, b) => a.factor - b.factor);
    for (const p of packs) {
      if (short <= 1e-9) break;
      const have = balance(x.item, x.warehouse, p.uom); if (have <= 1e-9) continue;
      const n = Math.min(Math.floor(have + 1e-9), Math.ceil(short / p.factor - 1e-9)); if (n <= 0) continue;
      out.splice(out.length - 1, 0, { item: x.item, warehouse: x.warehouse, uom: p.uom, qty: -n, brate: null }, { item: x.item, warehouse: x.warehouse, uom: base, qty: n * p.factor, brate: null });
      used[k] += n * p.factor; short -= n * p.factor;
    }
  }
  return out;
}
function postStock(doctype, d) {
  const mv = breakPackages(stockMoves(doctype, d));
  const need = {};
  for (const x of mv) { const k = [x.item, x.warehouse, x.uom].join('|'); need[k] = (need[k] || 0) + x.qty; }
  for (const k of Object.keys(need)) if (need[k] >= 0) delete need[k];
  for (const [k, q2] of Object.entries(need)) {
    const [item, wh, uom] = k.split('|');
    const bal = balance(item, wh, uom);
    if (bal + q2 < -1e-9) throw new UserError(`Not enough stock: ${item} in ${wh}. Available ${Math.round(bal * 1000) / 1000} ${uom}, required ${-q2} ${uom}.`);
  }
  const ins = db.prepare('INSERT INTO sle(posting_date,voucher_type,voucher_no,item,warehouse,uom,qty,factor,base_qty,rate,created) VALUES(?,?,?,?,?,?,?,?,?,?,?)');
  const avg = {};
  for (const x of mv) if (x.brate == null) avg[x.item] = avg[x.item] != null ? avg[x.item] : avgRate(x.item);
  for (const x of mv) { const f = uomFactor(x.item, x.uom); ins.run(d.posting_date, doctype, d.name, x.item, x.warehouse, x.uom, x.qty, f, x.qty * f, x.brate == null ? avg[x.item] : x.brate, now()); }
  if (doctype === 'Production Order') db.prepare(`UPDATE ${tbl('Production Order')} SET unit_cost=? WHERE name=?`).run(d.__unit_cost || 0, d.name);
}

function submit(user, doctype, name) {
  demoGuard();
  return tx(() => {
    can(user, doctype, 'submit');
    const d = getDoc(doctype, name);
    checkOwn(user, doctype, d);
    if (d.docstatus != 0) throw new UserError('Already submitted or cancelled');
    if (doctype === 'Production Order' && (!d.raw_items.length || !d.finished_items.length)) throw new UserError('Add raw materials and finished output');
    if (d.items && !d.items.length && ['Purchase Receipt', 'Stock Transfer', 'Delivery Order', 'Stock Adjustment', 'Scrap Entry'].includes(doctype)) throw new UserError('Add at least one item');
    if (user.warehouses.length) prepare(user, doctype, Object.assign({}, d), false);
    postStock(doctype, d);
    db.prepare(`UPDATE ${tbl(doctype)} SET docstatus=1, modified=? WHERE name=?`).run(now(), name);
    audit(user, META[doctype].approve ? 'Approve' : 'Submit', doctype, name);
    if (doctype === 'Purchase Receipt' && +d.vendor_transport_paid > 0 && doctypeOn('Transport Payment')
        && !db.prepare(`SELECT 1 FROM ${tbl('Transport Payment')} WHERE goods_receipt=? AND docstatus<2`).get(name)) {
      const was = DEMO_WRITE; DEMO_WRITE = true;
      const sys = Object.assign({}, user, { perms: new Proxy({}, { get: () => ({ read: 1, create: 1, write: 1, submit: 1 }) }) });
      try {
        const tp = save(sys, 'Transport Payment', { posting_date: d.posting_date, goods_receipt: name, vendor: d.vendor, amount: +d.vendor_transport_paid, payment_mode: d.vendor_transport_mode || 'Cash', vehicle_type: d.vendor_vehicle_type || 'Truck', remarks: `Transportation of ${name} (ref ${d.reference_no || '-'})` });
        submit(sys, 'Transport Payment', tp.name);
      } finally { DEMO_WRITE = was; }
    }
    if (doctype === 'Delivery Order' && d.transport_type === 'Own Fleet' && d.fleet && doctypeOn('Fleet Income')) tripDrafts(user, d);
    if (doctype === 'Payment') syncPaid(d);
    return getDoc(doctype, name);
  });
}
// own-fleet delivery: the rent commitment becomes a Fleet Income draft and the round-trip cost a Fleet Expense draft.
// After the trip an authorised user checks / changes the amounts and submits them; only then the accounts move.
function tripDrafts(user, d) {
  const was = DEMO_WRITE; DEMO_WRITE = true;
  const sys = Object.assign({}, user, { perms: new Proxy({}, { get: () => ({ read: 1, create: 1, write: 1, submit: 1 }) }) });
  try {
    const oth = +d.other_amount || 0, inc = /^Income/.test(d.other_kind || '');
    const income = (+d.freight_charges || 0) + (inc ? oth : 0), expense = (+d.trip_expense || 0) + (!inc ? oth : 0);
    const route = [d.destination, d.other_desc && oth ? `${d.other_desc} ${oth}` : ''].filter(Boolean).join(' · ');
    if (income > 0 && !db.prepare(`SELECT 1 FROM ${tbl('Fleet Income')} WHERE delivery_order=? AND docstatus<2`).get(d.name))
      save(sys, 'Fleet Income', { posting_date: d.posting_date, fleet: d.fleet, driver: d.driver, customer: d.customer, description: `Rent ${d.name}${route ? ' · ' + route : ''}`, amount: income, payment_status: 'Pending (customer to pay)', payment_mode: 'Cash', delivery_order: d.name });
    const shares = db.prepare(`SELECT partner, basis, value FROM ${tbl('Fleet Trip Share')} WHERE parent=? AND parenttype='Fleet' ORDER BY idx`).all(d.fleet)
      .map(s => ({ partner: s.partner, amt: r2(/^%/.test(s.basis || '') ? (+d.freight_charges || 0) * (+s.value || 0) / 100 : +s.value || 0), basis: s.basis, value: s.value })).filter(s => s.amt > 0);
    if ((expense > 0 || shares.length) && doctypeOn('Fleet Expense') && !db.prepare(`SELECT 1 FROM ${tbl('Fleet Expense')} WHERE delivery_order=? AND docstatus<2`).get(d.name)) {
      if (!exists('Expense Type', 'Round Trip')) db.prepare(`INSERT INTO ${tbl('Expense Type')}(name,docstatus,owner,created,modified,expense_type,category) VALUES('Round Trip',0,'system',?,?,'Round Trip','Trip')`).run(now(), now());
      const lines = []; // order: shareholder trip shares, then the driver round trip, then other expenses
      for (const s of shares) lines.push({ expense_type: ensureExpenseType('Shareholder Trip Share'), description: /^%/.test(s.basis || '') ? `${s.value}% of rent ${+d.freight_charges || 0}` : 'fixed per round trip', qty: 1, rate: s.amt, vat_rate: 0, partner: s.partner });
      if (+d.trip_expense > 0) lines.push({ expense_type: 'Round Trip', description: d.destination || '', qty: 1, rate: +d.trip_expense, vat_rate: 0 });
      if (!inc && oth > 0) lines.push({ expense_type: ensureExpenseType(d.other_desc || 'Trip Other'), description: '', qty: 1, rate: oth, vat_rate: 0 });
      save(sys, 'Fleet Expense', { posting_date: d.posting_date, fleet: d.fleet, driver: d.driver, description: `Round trip ${d.name}${route ? ' · ' + route : ''}`, lines, odometer: d.end_odometer || d.start_odometer || null, paid_by: 'Company', payment_mode: 'Cash', delivery_order: d.name });
    }
  } finally { DEMO_WRITE = was; }
}
// store keeper / authorised user moves a submitted delivery forward: Pending → Dispatched → Delivered
function setDeliveryStatus(user, name, status, receiver) {
  demoGuard();
  const p = user.perms['Delivery Order'] || {};
  if (!(user.is_admin || p.submit || p.write)) throw new UserError('Not permitted', 403);
  const d = getDoc('Delivery Order', name); checkOwn(user, 'Delivery Order', d);
  if (d.docstatus != 1) throw new UserError('Submit (issue) the Delivery Order first');
  if (!['Dispatched', 'Delivered'].includes(status)) throw new UserError('Unknown status');
  if (status === 'Delivered' && !String(receiver || d.receiver_name || '').trim()) throw new UserError('Write who received the goods');
  db.prepare(`UPDATE ${tbl('Delivery Order')} SET delivery_status=?, receiver_name=COALESCE(?, receiver_name), modified=? WHERE name=?`).run(status, receiver ? String(receiver).trim() : null, now(), name);
  audit(user, `Delivery status: ${status}${receiver ? ' (received by ' + receiver + ')' : ''}`, 'Delivery Order', name);
  return getDoc('Delivery Order', name);
}
function cancel(user, doctype, name) {
  demoGuard();
  return tx(() => {
    can(user, doctype, 'cancel');
    const d = getDoc(doctype, name);
    checkOwn(user, doctype, d);
    if (d.docstatus != 1) throw new UserError('Only submitted documents can be cancelled');
    if (doctype === 'Purchase Receipt') cascadeTP(name);
    if (doctype === 'Delivery Order') cascadeTrip(name);
    // reverse stock; check the reversal does not make stock negative
    const rows = db.prepare('SELECT * FROM sle WHERE voucher_type=? AND voucher_no=?').all(doctype, name);
    for (const r of rows) if (r.qty > 0) {
      const bal = balance(r.item, r.warehouse, r.uom);
      if (bal - r.qty < -1e-9) throw new UserError(`Cannot cancel: stock of ${r.item} in ${r.warehouse} already used by later transactions.`);
    }
    db.prepare('DELETE FROM sle WHERE voucher_type=? AND voucher_no=?').run(doctype, name);
    db.prepare(`UPDATE ${tbl(doctype)} SET docstatus=2, modified=? WHERE name=?`).run(now(), name);
    if (doctype === 'Payment') { advanceGuard(d); syncPaid(d); }
    if ((doctype === 'Fleet Income' || doctype === 'Transport Payment' || doctype === 'Payroll') && db.prepare(`SELECT 1 FROM ${tbl('Payment Allocation')} a JOIN ${tbl('Payment')} p ON p.name=a.parent WHERE p.docstatus=1 AND a.voucher_no=?`).get(name)) throw new UserError('A payment already cleared this entry. Cancel that payment first.');
    audit(user, 'Cancel', doctype, name);
    return getDoc(doctype, name);
  });
}
function amendName(doctype, of) {
  const m = String(of).match(/^(.*-\d{5})(-\d+)?$/); const base = m ? m[1] : String(of);
  for (let k = 1; k < 100; k++) if (!exists(doctype, `${base}-${k}`)) return `${base}-${k}`;
  return nextName(META[doctype].series);
}
function amend(user, doctype, name) {
  const d = getDoc(doctype, name);
  if (d.docstatus != 2) throw new UserError('Only cancelled documents can be amended');
  const copy = JSON.parse(JSON.stringify(d));
  for (const k of ['name', 'id', 'docstatus', 'owner', 'created', 'modified', 'status']) delete copy[k];
  copy.remarks = ((copy.remarks || '').replace(/\n?Amended from \S+/g, '') + `\nAmended from ${name}`).trim();
  copy.__amend_of = name;
  return save(user, doctype, copy);
}
// "Edit" on a submitted document: stock is reversed and the SAME document opens again as draft (no new number, no amend).
// Only users who may cancel this document type can do it; every step is in the audit log.
function editSubmitted(user, doctype, name, reason) {
  demoGuard();
  return tx(() => {
    can(user, doctype, 'cancel');
    const d = getDoc(doctype, name);
    checkOwn(user, doctype, d);
    if (d.docstatus == 2) throw new UserError('Cancelled documents cannot be edited. Use Copy to make a new one.');
    if (d.docstatus != 1) return d;
    reason = String(reason || '').trim(); if (!reason) throw new UserError('Write the reason for the edit');
    if (doctype === 'Purchase Receipt') cascadeTP(name);
    if (doctype === 'Delivery Order') cascadeTrip(name);
    const rows = db.prepare('SELECT * FROM sle WHERE voucher_type=? AND voucher_no=?').all(doctype, name);
    for (const r of rows) if (r.qty > 0) { const bal = balance(r.item, r.warehouse, r.uom); if (bal - r.qty < -1e-9) throw new UserError(`Cannot edit: stock of ${r.item} in ${r.warehouse} already used by later transactions.`); }
    db.prepare('DELETE FROM sle WHERE voucher_type=? AND voucher_no=?').run(doctype, name);
    db.prepare(`UPDATE ${tbl(doctype)} SET docstatus=0, modified=? WHERE name=?`).run(now(), name);
    if (doctype === 'Payment') { advanceGuard(d); syncPaid(d); }
    if ((doctype === 'Fleet Income' || doctype === 'Transport Payment' || doctype === 'Payroll') && db.prepare(`SELECT 1 FROM ${tbl('Payment Allocation')} a JOIN ${tbl('Payment')} p ON p.name=a.parent WHERE p.docstatus=1 AND a.voucher_no=?`).get(name)) throw new UserError('A payment already cleared this entry. Edit or cancel that payment first.');
    db.prepare("UPDATE edit_req SET status='Approved', decided_by=?, decided_at=? WHERE doctype=? AND name=? AND status='Pending'").run(user.username, now(), doctype, name);
    audit(user, 'Reopened for edit — reason: ' + reason, doctype, name);
    return getDoc(doctype, name);
  });
}
// a user who may not edit a submitted document asks an authorised user (who may cancel it)
function requestEdit(user, doctype, name, reason) {
  demoGuard();
  const d = getDoc(doctype, name); checkOwn(user, doctype, d);
  if (d.docstatus != 1) throw new UserError('Only submitted documents need an edit request');
  reason = String(reason || '').trim(); if (!reason) throw new UserError('Write the reason for the edit');
  if (db.prepare("SELECT 1 FROM edit_req WHERE doctype=? AND name=? AND status='Pending'").get(doctype, name)) throw new UserError('An edit request for this document is already waiting');
  db.prepare("INSERT INTO edit_req(doctype,name,reason,requested_by,requested_at,status) VALUES(?,?,?,?,?,'Pending')").run(doctype, name, reason, user.username, now());
  audit(user, 'Edit requested — reason: ' + reason, doctype, name);
  return { requested: 1, status: 'Edit Requested' };
}
function editRequests(user) {
  return db.prepare("SELECT * FROM edit_req WHERE status='Pending' ORDER BY id DESC").all().filter(r => META[r.doctype] && (user.is_admin || (user.perms[r.doctype] && user.perms[r.doctype].cancel)));
}
function decideEdit(user, id, ok, note) {
  const r = db.prepare('SELECT * FROM edit_req WHERE id=?').get(id); if (!r || r.status !== 'Pending') throw new UserError('Request not found or already decided', 404);
  can(user, r.doctype, 'cancel');
  if (ok) return editSubmitted(user, r.doctype, r.name, `${r.reason} (requested by ${r.requested_by}${note ? '; ' + note : ''})`);
  db.prepare("UPDATE edit_req SET status='Rejected', decided_by=?, decided_at=?, note=? WHERE id=?").run(user.username, now(), note || '', id);
  audit(user, 'Edit request rejected' + (note ? ' — ' + note : ''), r.doctype, r.name);
  return getDoc(r.doctype, r.name);
}
// goods receipt edited / cancelled → its automatic transportation expense is cancelled too (a new one is made on the next submit)
function cascadeTP(gr) {
  for (const x of db.prepare(`SELECT name, docstatus FROM ${tbl('Transport Payment')} WHERE goods_receipt=? AND docstatus<2`).all(gr)) {
    db.prepare(`UPDATE ${tbl('Transport Payment')} SET docstatus=2, modified=? WHERE name=?`).run(now(), x.name);
    audit({ username: 'system' }, 'Cancelled with its Goods Receipt ' + gr, 'Transport Payment', x.name);
  }
}
// delivery edited / cancelled: its trip drafts go too; already verified (submitted) ones must be handled first
function cascadeTrip(dn) {
  for (const dt of ['Fleet Income', 'Fleet Expense']) {
    const rows = db.prepare(`SELECT name, docstatus FROM ${tbl(dt)} WHERE delivery_order=? AND docstatus<2`).all(dn);
    const sub = rows.find(x => x.docstatus == 1);
    if (sub) throw new UserError(`${dt} ${sub.name} of this delivery is already verified. Edit or cancel it first.`);
    for (const x of rows) { db.prepare(`UPDATE ${tbl(dt)} SET docstatus=2, modified=? WHERE name=?`).run(now(), x.name); audit({ username: 'system' }, 'Cancelled with its Delivery Order ' + dn, dt, x.name); }
  }
}

// Delete = move to the Recycle Bin (admin only). Nothing is lost: it can be restored. Permanent removal needs the installation key.
function remove(user, doctype, name) {
  demoGuard();
  return tx(() => {
    if (!user.is_admin) throw new UserError('Only the admin can delete. Cancel the document instead.', 403);
    const d = getDoc(doctype, name);
    if (d.docstatus == 1) throw new UserError('Cancel the document before deleting');
    if (doctype === 'User' && name === 'admin') throw new UserError('The admin user cannot be deleted');
    if (!META[doctype].submittable) {
      for (const [dn, m] of Object.entries(META)) for (const f of m.fields) if (f.t === 'link' && f.o === doctype) {
        const r = db.prepare(`SELECT ${m.child ? 'parent' : 'name'} n FROM ${tbl(dn)} WHERE ${q(f.f)}=? LIMIT 1`).get(name);
        if (r) throw new UserError(`Cannot delete: used in ${dn} ${r.n}`);
      }
    }
    db.prepare('INSERT INTO recycle(doctype,name,data,deleted_by,deleted_at) VALUES(?,?,?,?,?)').run(doctype, name, JSON.stringify(d), user.username, now());
    for (const f of META[doctype].fields.filter(f => f.t === 'table')) db.prepare(`DELETE FROM ${tbl(f.o)} WHERE parent=? AND parenttype=?`).run(name, doctype);
    db.prepare(`DELETE FROM ${tbl(doctype)} WHERE name=?`).run(name);
    audit(user, 'Delete (to Recycle Bin)', doctype, name);
    return { ok: 1 };
  });
}
function recycleList() { return db.prepare('SELECT id, doctype, name, deleted_by, deleted_at FROM recycle ORDER BY id DESC').all(); }
function recycleRestore(user, id) {
  return tx(() => {
    if (!user.is_admin) throw new UserError('Only the admin can restore', 403);
    const r = db.prepare('SELECT * FROM recycle WHERE id=?').get(id); if (!r) throw new UserError('Not found', 404);
    if (exists(r.doctype, r.name)) throw new UserError(`${r.doctype} "${r.name}" exists again — rename that one first`);
    const d = JSON.parse(r.data), m = META[r.doctype];
    writeRow(r.doctype, d, ['name', 'docstatus', 'owner', 'created', 'modified'].concat(colsOf(r.doctype).map(f => f.f)).concat(r.doctype === 'User' ? ['password_hash'] : []));
    for (const f of m.fields.filter(f => f.t === 'table')) (d[f.f] || []).forEach((row, i) => writeRow(f.o, Object.assign({}, row, { parent: d.name, parenttype: r.doctype, parentfield: f.f, idx: i + 1 }), ['parent', 'parenttype', 'parentfield', 'idx'].concat(colsOf(f.o).map(x => x.f))));
    db.prepare('DELETE FROM recycle WHERE id=?').run(id);
    audit(user, 'Restored from Recycle Bin', r.doctype, r.name);
    return { ok: 1, doctype: r.doctype, name: r.name };
  });
}
function recyclePurge(user, id) {
  const r = db.prepare('SELECT doctype, name FROM recycle WHERE id=?').get(id); if (!r) throw new UserError('Not found', 404);
  db.prepare('DELETE FROM recycle WHERE id=?').run(id);
  audit(user, 'Permanently removed from Recycle Bin (installation key)', r.doctype, r.name);
  return { ok: 1 };
}

/* ---------------- seed ---------------- */
// default unit profiles (1 base unit = factor); 1 US gallon = 3.785 Liter
const PROFILES = [['Weight', 'kg', 'Weight / Mass (base kg)', [...Array.from({ length: 19 }, (x, i) => [`${i + 2}Kg`, i + 2]), ['25Kg', 25], ['50Kg', 50], ['Ton', 1000], ['Pallet 1.375T', 1375], ['Pallet 1.5T', 1500]]],
  ['Length', 'Meter', 'Length (base Meter)', [['Roll 50m', 50], ['Roll 100m', 100], ['Bale 500m', 500]]],
  ['Volume', 'Liter', 'Volume (base Liter; 1 Gallon = 3.785 Liter)', [['Gallon', 3.785], ['5Gallon', 18.925], ['10Gallon', 37.85], ['15Gallon', 56.775], ['20Gallon', 75.7], ['Can 5L', 5], ['Can 20L', 20], ['Drum 200L', 200]]],
  ['Count', 'Nos', 'Pieces (base Nos)', [['Dozen', 12], ['Carton 24', 24]]]];
// v2.6.7: add the new default units to an existing Weight / Volume profile (nothing is removed or changed)
function topUpProfiles() {
  if (getSingle('profiles_topup', { v: 0 }).v >= 2) return;
  for (const [n, b, d, rows] of PROFILES) {
    const p = db.prepare(`SELECT name, base_uom FROM ${tbl('Unit Profile')} WHERE name=?`).get(n);
    if (!p || String(p.base_uom).toLowerCase() !== b.toLowerCase()) continue;
    const have = db.prepare(`SELECT uom, factor FROM ${tbl('Unit Profile Row')} WHERE parent=?`).all(n);
    let idx = db.prepare(`SELECT COALESCE(MAX(idx),0) m FROM ${tbl('Unit Profile Row')} WHERE parent=?`).get(n).m;
    for (const [uom, factor] of rows) {
      if (have.some(h => String(h.uom).toLowerCase() === uom.toLowerCase() || Math.abs(+h.factor - factor) < 1e-9)) continue;
      if (!exists('UoM', uom)) db.prepare(`INSERT INTO ${tbl('UoM')}(name,docstatus,owner,created,modified,uom_name) VALUES(?,0,'system',?,?,?)`).run(uom, now(), now(), uom);
      db.prepare(`INSERT INTO ${tbl('Unit Profile Row')}(parent,parenttype,parentfield,idx,uom,factor) VALUES(?,'Unit Profile','units',?,?,?)`).run(n, ++idx, uom, factor);
    }
    // keep the list in size order
    db.prepare(`SELECT id FROM ${tbl('Unit Profile Row')} WHERE parent=? ORDER BY factor, idx`).all(n).forEach((r, i) => db.prepare(`UPDATE ${tbl('Unit Profile Row')} SET idx=? WHERE id=?`).run(i + 1, r.id));
  }
  setSingle('profiles_topup', { v: 2 });
}
function seedProfiles() {
  try { topUpProfiles(); } catch (e) { console.error('profiles top-up', e.message); }
  if (getSingle('profiles_seeded', { v: 0 }).v) return;
  const sys = { username: 'system', is_admin: 1, warehouses: [], drivers: [], perms: new Proxy({}, { get: () => ({ read: 1, create: 1, write: 1, submit: 1, cancel: 1, delete: 1 }) }) };
  const P = PROFILES;
  const was = DEMO_WRITE; DEMO_WRITE = true;
  try {
    for (const [n, b, d, rows] of P) {
      if (exists('Unit Profile', n)) continue;
      if (!exists('UoM', b)) db.prepare(`INSERT INTO ${tbl('UoM')}(name,docstatus,owner,created,modified,uom_name) VALUES(?,0,'system',?,?,?)`).run(b, now(), now(), b);
      try { save(sys, 'Unit Profile', { profile_name: n, base_uom: b, description: d, units: rows.slice().sort((a, b) => a[1] - b[1]).map(([uom, factor]) => ({ uom, factor })) }); } catch (e) { console.error('profile', n, e.message); }
    }
  } finally { DEMO_WRITE = was; }
  setSingle('profiles_seeded', { v: 1 });
}
function ensureBase() {
  // Store Keeper (1.7.1): stock work without cancel / delete; give warehouses on the User to limit him
  if (!exists('Role', 'Store Keeper')) {
    db.prepare(`INSERT INTO ${tbl('Role')}(name,docstatus,owner,created,modified,role_name,all_reports,network_access) VALUES('Store Keeper',0,'system',?,?,'Store Keeper',0,0)`).run(now(), now());
    const rows = [['Item', 1, 0, 0, 0], ['Item Group', 1, 0, 0, 0], ['UoM', 1, 0, 0, 0], ['Warehouse', 1, 0, 0, 0], ['Vendor', 1, 0, 0, 0], ['Customer', 1, 0, 0, 0],
      ['Stock Transfer', 1, 1, 1, 1], ['Stock Adjustment', 1, 1, 1, 0], ['Purchase Receipt', 1, 1, 1, 1], ['Delivery Order', 1, 1, 1, 1]];
    rows.forEach(([d, r, cr, w, s], i) => db.prepare(`INSERT INTO ${tbl('Role Permission')}(parent,parenttype,parentfield,idx,doctype,p_read,p_create,p_write,p_submit,p_cancel,p_delete,own_only) VALUES('Store Keeper','Role','permissions',?,?,?,?,?,?,0,0,0)`).run(i + 1, d, r, cr, w, s));
  }
  // upgrade from <=1.6: old documents get their transport type
  db.prepare(`UPDATE ${tbl('Delivery Order')} SET transport_type=CASE WHEN fleet IS NOT NULL AND fleet<>'' THEN 'Own Fleet' ELSE 'Customer Pickup' END WHERE transport_type IS NULL`).run();
  db.prepare(`UPDATE ${tbl('Purchase Receipt')} SET transport_type='Vendor Delivered' WHERE transport_type IS NULL`).run();
  // 2.3: fleet expenses become bills with lines; old single-amount expenses get one line each
  for (const e of db.prepare(`SELECT * FROM ${tbl('Fleet Expense')} WHERE name NOT IN (SELECT parent FROM ${tbl('Fleet Expense Line')} WHERE parenttype='Fleet Expense')`).all()) {
    if (!e.expense_type) continue;
    const q0 = +e.qty > 0 ? +e.qty : 1;
    db.prepare(`INSERT INTO ${tbl('Fleet Expense Line')}(parent,parenttype,parentfield,idx,expense_type,description,qty,rate,amount,vat_rate,vat_amount,line_total) VALUES(?,'Fleet Expense','lines',1,?,?,?,?,?,0,0,?)`)
      .run(e.name, e.expense_type, e.description || null, q0, r2((+e.amount || 0) / q0), +e.amount || 0, +e.amount || 0);
    db.prepare(`UPDATE ${tbl('Fleet Expense')} SET net_amount=amount, vat_total=0, payment_mode=CASE WHEN paid_by='Company' THEN 'Cash' ELSE NULL END WHERE name=?`).run(e.name);
  }
  // 2.2: delivery status Pending → Dispatched → Delivered; older fleet income was already received
  db.prepare(`UPDATE ${tbl('Delivery Order')} SET delivery_status='Dispatched' WHERE delivery_status='On the Way'`).run();
  // v2.5.4: fleet expenses carry no VAT any more: what was paid (VAT included) is the expense
  if (db.prepare(`SELECT 1 FROM ${tbl('Fleet Expense Line')} WHERE COALESCE(vat_amount,0)<>0 LIMIT 1`).get()) {
    db.prepare(`UPDATE ${tbl('Fleet Expense Line')} SET amount=line_total, rate=CASE WHEN COALESCE(qty,0)<>0 THEN ROUND(line_total*1.0/qty,4) ELSE line_total END, vat_rate=0, vat_amount=0 WHERE COALESCE(vat_amount,0)<>0`).run();
  }
  db.prepare(`UPDATE ${tbl('Fleet Expense')} SET net_amount=amount, vat_total=0 WHERE COALESCE(vat_total,0)<>0`).run();
  // v2.5.2: Scrap and Recycle are separate warehouse / item types
  if (db.prepare(`SELECT 1 FROM ${tbl('Warehouse')} WHERE warehouse_type='Scrap / Recycle' LIMIT 1`).get()) {
    db.prepare(`UPDATE ${tbl('Warehouse')} SET warehouse_type=CASE WHEN lower(name) LIKE '%scrap%' AND lower(name) NOT LIKE '%recycl%' THEN 'Scrap' ELSE 'Recycle' END WHERE warehouse_type='Scrap / Recycle'`).run();
    if (!db.prepare(`SELECT 1 FROM ${tbl('Warehouse')} WHERE warehouse_type='Scrap'`).get() && !exists('Warehouse', 'Scrap')) db.prepare(`INSERT INTO ${tbl('Warehouse')} (name, warehouse_name, warehouse_type, owner, created, modified) VALUES ('Scrap','Scrap','Scrap','system',?,?)`).run(now(), now());
  }
  db.prepare(`UPDATE ${tbl('Item')} SET item_type='Recycle' WHERE item_type='Scrap / Recycle'`).run();
  db.prepare(`UPDATE ${tbl('Scrap Entry')} SET action='Move to Scrap Warehouse' WHERE action LIKE 'Move to Scrap%' AND action<>'Move to Scrap Warehouse'`).run();
  try { const cp = getSingle('code_prefix', null); if (cp && cp['Scrap / Recycle']) { cp.Recycle = cp.Recycle || cp['Scrap / Recycle']; delete cp['Scrap / Recycle']; setSingle('code_prefix', cp); } } catch (e) {}
  // v2.5.1: salary payment lines carry the driver
  db.prepare(`UPDATE ${tbl('Payment Allocation')} SET party=(SELECT y.driver FROM ${tbl('Payment')} y WHERE y.name=parent) WHERE voucher_type='Payroll' AND COALESCE(party,'')=''`).run();
  db.prepare(`UPDATE ${tbl('Payment')} SET payroll=(SELECT a.voucher_no FROM ${tbl('Payment Allocation')} a WHERE a.parent=${tbl('Payment')}.name LIMIT 1) WHERE payment_type='Pay Driver Salary' AND COALESCE(payroll,'')=''`).run();
  db.prepare(`UPDATE ${tbl('Fleet Income')} SET payment_status='Received' WHERE payment_status IS NULL`).run();
  db.prepare(`UPDATE ${tbl('Transport Payment')} SET payment_status='Paid' WHERE payment_status IS NULL`).run();
  // new doctypes (1.7): roles that handle Fleet Expenses get Driver Salary + Hired Vehicle (drivers: read own only)
  const RP = tbl('Role Permission');
  for (const nd of ['Driver Salary', 'Hired Vehicle', 'Vehicle Asset', 'Loan Installment', 'Payment', 'Payroll']) {
    for (const p of db.prepare(`SELECT * FROM ${RP} WHERE parenttype='Role' AND doctype='Fleet Expense'`).all()) {
      if (db.prepare(`SELECT 1 FROM ${RP} WHERE parent=? AND parenttype='Role' AND doctype=?`).get(p.parent, nd)) continue;
      const idx = db.prepare(`SELECT COALESCE(MAX(idx),0)+1 i FROM ${RP} WHERE parent=? AND parenttype='Role'`).get(p.parent).i;
      const ro = p.own_only ? 1 : 0;
      if (ro && nd !== 'Driver Salary') continue;
      db.prepare(`INSERT INTO ${RP}(parent,parenttype,parentfield,idx,doctype,p_read,p_create,p_write,p_submit,p_cancel,p_delete,own_only) VALUES(?,'Role','permissions',?,?,?,?,?,?,?,?,?)`)
        .run(p.parent, idx, nd, p.p_read, ro ? 0 : p.p_create, ro ? 0 : p.p_write, ro ? 0 : p.p_submit, ro ? 0 : p.p_cancel, ro ? 0 : p.p_delete, p.own_only);
    }
  }
  // Manager role: everything except users/roles, all reports, network settings
  if (!exists('Role', 'Manager')) {
    db.prepare(`INSERT INTO ${tbl('Role')}(name,docstatus,owner,created,modified,role_name,all_reports,network_access) VALUES('Manager',0,'system',?,?,'Manager',1,1)`).run(now(), now());
    let i = 0;
    for (const d of DOCTYPES) if (d !== 'User' && d !== 'Role')
      db.prepare(`INSERT INTO ${tbl('Role Permission')}(parent,parenttype,parentfield,idx,doctype,p_read,p_create,p_write,p_submit,p_cancel,p_delete,own_only) VALUES('Manager','Role','permissions',?,?,1,1,1,1,1,1,0)`).run(++i, d);
  }
}
// first-run setup: an install that already has data (upgrade / Windows re-install) never sees the wizard
function setupState() {
  const s = getSingle('setup', { done: 0 });
  if (!s.done && !s.after_demo) {
    const has = db.prepare(`SELECT (SELECT COUNT(*) FROM ${tbl('Item')}) + (SELECT COUNT(*) FROM ${tbl('Warehouse')}) + (SELECT COUNT(*) FROM sle) c`).get().c + TX.reduce((s, dt) => s + db.prepare(`SELECT COUNT(*) c FROM ${tbl(dt)}`).get().c, 0);
    if (has > 0 || (getSingle('company').company_name || 'My Company') !== 'My Company') { s.done = 1; s.auto = 1; setSingle('setup', s); }
  }
  return s;
}
function seed() {
  db.exec('CREATE TABLE IF NOT EXISTS demo_docs(seq INTEGER PRIMARY KEY AUTOINCREMENT, doctype TEXT, name TEXT)');
  if (db.prepare(`SELECT COUNT(*) c FROM ${tbl('User')}`).get().c) { ensureBase(); return seedProfiles(); }
  const sys = { username: 'system', is_admin: 1, warehouses: [], drivers: [], perms: new Proxy({}, { get: () => ({ read: 1, create: 1, write: 1, submit: 1, cancel: 1, delete: 1 }) }) };
  const mk = (dt, d) => { try { save(sys, dt, d); } catch (e) { console.error('seed', dt, e.message); } };
  for (const u of ['kg', 'Meter', 'Nos', 'Liter', 'Roll', 'Bag', 'Carton', 'Drum', 'Pallet']) mk('UoM', { uom_name: u });
  for (const g of ['Raw Material', 'Finished Goods', 'Packing Material']) mk('Item Group', { group_name: g });
  const et = [['Fuel', 'Fuel'], ['Engine Oil', 'Oil & Lubricants'], ['Gear Oil', 'Oil & Lubricants'], ['Grease', 'Oil & Lubricants'], ['Oil Filter', 'Filters', 10000], ['Air Filter', 'Filters'], ['Fuel Filter', 'Filters'],
    ['Tyres', 'Tyres'], ['Tyre Repair / Puncture', 'Tyres'], ['Meter / Odometer Repair', 'Maintenance'], ['Battery', 'Maintenance'], ['Workshop / Repair', 'Maintenance'], ['Brake Service', 'Maintenance'],
    ['Washing', 'Maintenance'], ['Toll / Parking', 'Trip'], ['Driver Food / Allowance', 'Trip'], ['Registration / Istimara', 'Documents'], ['Insurance', 'Documents'], ['Fahas / Inspection', 'Documents'], ['Other', 'Other']];
  for (const [e, c, k] of et) mk('Expense Type', { expense_type: e, category: c, service_interval_km: k || null });
  const allDt = DOCTYPES;
  const P = (dts, o) => dts.map(d => Object.assign({ doctype: d, p_read: 1, p_create: 1, p_write: 1, p_submit: 1, p_cancel: 1, p_delete: 0 }, o || {}));
  const RO = dts => dts.map(d => ({ doctype: d, p_read: 1 }));
  const inv = ['Item', 'Item Group', 'UoM', 'Warehouse', 'Stock Transfer', 'Stock Adjustment', 'Purchase Receipt', 'Vendor'];
  mk('Role', { role_name: 'Store Manager', all_reports: 0, permissions: P(inv).concat(RO(['BOM', 'Production Order', 'Delivery Order', 'Customer'])) });
  mk('Role', { role_name: 'Production Manager', permissions: P(['BOM', 'Production Order', 'Stock Transfer']).concat(RO(['Item', 'Warehouse', 'UoM'])) });
  mk('Role', { role_name: 'Dispatch / Sales', permissions: P(['Delivery Order', 'Customer']).concat(RO(['Item', 'Warehouse', 'Fleet', 'Driver', 'UoM'])) });
  mk('Role', { role_name: 'Fleet Manager', all_reports: 0, permissions: P(['Fleet', 'Driver', 'Partner', 'Expense Type', 'Fleet Expense', 'Driver Reimbursement', 'Fleet Income', 'Partner Transaction']).concat(RO(['Delivery Order', 'Customer'])) });
  mk('Role', { role_name: 'Accountant', all_reports: 1, permissions: RO(allDt.filter(d => d !== 'User' && d !== 'Role')).concat(P(['Driver Reimbursement', 'Partner Transaction', 'Fleet Income'])) });
  mk('Role', { role_name: 'Driver', permissions: [{ doctype: 'Fleet Expense', p_read: 1, p_create: 1, p_write: 1, own_only: 1 }, { doctype: 'Delivery Order', p_read: 1, own_only: 1 }, { doctype: 'Driver Reimbursement', p_read: 1, own_only: 1 }] });
  mk('Role', { role_name: 'Viewer (Read Only)', all_reports: 1, permissions: RO(allDt.filter(d => d !== 'User' && d !== 'Role')) });
  mk('User', { username: 'admin', full_name: 'Administrator', new_password: 'admin', is_admin: 1, enabled: 1 });
  setSingle('company', { company_name: 'My Company', currency: 'SAR', address: '', phone: '', email: '', tax_id: '' });
  ensureBase();
  seedProfiles();
}

module.exports = {
  open, close, get db() { return db; }, DATA, DB_PATH, META, TX, DOCTYPES, tbl, q, today, now, UserError,
  hashPw, checkPw, getSingle, setSingle, getDoc, exists, value, userInfo, can, ownFilter, checkOwn, list, linkSearch,
  save, submit, cancel, amend, editSubmitted, requestEdit, setDeliveryStatus, partySummary, assetInfo, openEntries, driverAdvance, autoPayroll, advanceBalance, partyBalances, openSql, loanSchedule, depreciationTo, vatRegistered, editRequests, decideEdit, nextItemCode, remove, recycleList, recycleRestore, recyclePurge, uomFactor, itemUnits, fleetProfit, avgRate, modules, normModules, doctypeOn, hiddenFields, setupState, setDemoWrite: v => { DEMO_WRITE = v; }, MODULES, MOD_DEF, nextName, balance, statusOf, audit, r2,
};
