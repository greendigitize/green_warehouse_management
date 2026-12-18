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
  if (d.docstatus == 1) return m.approve ? 'Approved' : 'Submitted';
  return m.approve ? 'Pending Approval' : 'Draft';
}

/* ---------------- modules on / off ---------------- */
const MODULES = {
  inventory: ['Item', 'Item Group', 'UoM', 'Warehouse', 'Stock Transfer', 'Stock Adjustment'],
  purchase: ['Purchase Receipt', 'Vendor'],
  manufacturing: ['BOM', 'Production Order'],
  delivery: ['Delivery Order'],
  fleet: ['Fleet', 'Driver', 'Partner', 'Expense Type', 'Fleet Expense', 'Driver Reimbursement', 'Fleet Income', 'Partner Transaction', 'Hired Vehicle', 'Driver Salary'],
};
const MOD_DEF = { inventory: 1, purchase: 1, manufacturing: 1, delivery: 1, fleet: 1, prices: 1 };
// levels: 1) Inventory  2) + Receiving, Delivery and Fleet (always together)  3) + Manufacturing (uses everything)
function normModules(m) {
  m = Object.assign({}, m);
  for (const k of Object.keys(MOD_DEF)) m[k] = m[k] ? 1 : 0;
  if (m.manufacturing) { m.purchase = m.delivery = m.fleet = 1; }
  if (m.purchase || m.delivery || m.fleet) { m.purchase = m.delivery = m.fleet = 1; }
  if (m.purchase) m.inventory = 1;
  if (!m.inventory) m.purchase = m.delivery = m.fleet = m.manufacturing = 0;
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
  if ((dt === 'Delivery Order' || dt === 'Purchase Receipt') && !m.fleet) ['transport_type', 'fleet', 'driver', 'freight_charges', 'trip_charge', 'hired_vehicle', 'hire_driver', 'hire_rent', 'start_odometer', 'end_odometer'].forEach(x => h.add(x));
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
    if (m.fields.some(f => f.f === k)) { where += ` AND ${q(k)}=?`; args.push(v); }
  }
  const of = ownFilter(user, doctype);
  where += of.sql; args.push(...of.args);
  const total = db.prepare(`SELECT COUNT(*) c FROM ${tbl(doctype)} ${where}`).get(...args).c;
  const order = m.submittable ? 'posting_date DESC, id DESC' : 'name COLLATE NOCASE';
  const rows = db.prepare(`SELECT ${cols.map(q).join(',')} FROM ${tbl(doctype)} ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
    .all(...args, Math.min(+opts.limit || 50, 1000), +opts.offset || 0).map(r => Object.assign({}, r, { status: statusOf(doctype, r) }));
  return { total, rows };
}
function linkSearch(doctype, txt) {
  const m = META[doctype];
  if (!m || m.child) throw new UserError('bad link', 400);
  const title = m.title;
  const extra = title ? `, ${q(title)} AS title` : '';
  const dis = m.fields.some(f => f.f === 'disabled') ? ' AND COALESCE(disabled,0)=0' : '';
  const sub = m.submittable ? ' AND docstatus=1' : '';
  const s = '%' + (txt || '') + '%';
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
function uomFactor(item, uom) {
  const it = db.prepare(`SELECT stock_uom FROM ${tbl('Item')} WHERE name=?`).get(item);
  if (!it) throw new UserError('Item not found: ' + item);
  if (!uom || uom === it.stock_uom) return 1;
  const r = db.prepare(`SELECT factor FROM ${tbl('Item UoM')} WHERE parent=? AND uom=?`).get(item, uom);
  if (!r || !r.factor) throw new UserError(`Unit "${uom}" is not defined for item ${item}. Add it in Item > Multi Units.`);
  return r.factor;
}

/* ---------------- validation / compute ---------------- */
const r2 = v => Math.round((+v || 0) * 100) / 100;
function prepare(user, doctype, doc, isNew) {
  const m = META[doctype];
  const hid = hiddenFields(doctype);
  if ((doctype === 'Purchase Receipt' || doctype === 'Delivery Order') && !hid.has('transport_type')) {
    // keep only the fields of the chosen transport (values left over from switching the option are dropped)
    const t = doc.transport_type || (doctype === 'Delivery Order' ? 'Own Fleet' : 'Vendor Delivered');
    const own = ['fleet', 'driver', doctype === 'Delivery Order' ? 'freight_charges' : 'trip_charge', 'start_odometer', 'end_odometer'], hire = ['hired_vehicle', 'hire_driver', 'hire_rent'];
    for (const k of (t === 'Own Fleet' ? hire : t === 'Hired Vehicle' ? own : own.concat(hire))) doc[k] = null;
  }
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
          if (cf.req && (r[cf.f] === '' || r[cf.f] == null)) throw new UserError(`${f.l}: row ${doc[f.f].indexOf(r) + 1} - "${cf.l}" is required`);
          if (cf.t === 'link' && r[cf.f] && !exists(cf.o, r[cf.f])) throw new UserError(`${cf.l}: "${r[cf.f]}" not found`);
        }
        if (cm.fields.some(x => x.f === 'qty') && r.item && doctype !== 'BOM' && doctype !== 'Stock Adjustment' && !(+r.qty > 0)) throw new UserError(`${f.l}: row ${doc[f.f].indexOf(r) + 1} qty must be greater than 0`);
        if (r.item && r.uom && cm.fields.some(x => x.f === 'uom')) uomFactor(r.item, r.uom);
      }
    } else {
      if (isNew && (doc[f.f] === undefined || doc[f.f] === '') && f.d !== undefined) doc[f.f] = f.d === '@today' ? today() : f.d;
      if (f.req && (doc[f.f] === '' || doc[f.f] == null)) throw new UserError(`"${f.l}" is required`);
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
  if (doctype === 'Stock Transfer') for (const r of doc.items || []) if (r.s_warehouse === r.t_warehouse) throw new UserError('From and To warehouse cannot be same');
  if (doctype === 'Production Order') {
    doc.total_input = r2((doc.raw_items || []).reduce((s, r) => s + r.qty * uomFactor(r.item, r.uom), 0));
    doc.total_output = r2((doc.finished_items || []).reduce((s, r) => s + r.qty * uomFactor(r.item, r.uom), 0));
    const st = doc.scrap_type || 'None';
    doc.scrap_qty = st === 'Percentage' ? r2(doc.total_input * (+doc.scrap_value || 0) / 100) : st === 'Fixed Qty' ? r2(+doc.scrap_value || 0) : 0;
    if (doc.scrap_qty > 0 && (!doc.scrap_item || !doc.scrap_warehouse)) throw new UserError('Select Scrap Item and Scrap / Recycle Warehouse');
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
  if ((doctype === 'Purchase Receipt' || doctype === 'Delivery Order') && modules().fleet) {
    const t = doc.transport_type || (doctype === 'Delivery Order' ? 'Own Fleet' : 'Vendor Delivered');
    doc.transport_type = t;
    const blank = v => v === '' || v == null;
    const chargeF = doctype === 'Delivery Order' ? 'freight_charges' : 'trip_charge';
    if (t === 'Own Fleet') {
      if (!doc.fleet) throw new UserError('Select the Own Fleet / Vehicle');
      if (!doc.driver) doc.driver = value('Fleet', doc.fleet, 'default_driver');
      if (!doc.driver) throw new UserError('Select the Driver');
      if (blank(doc[chargeF])) throw new UserError(doctype === 'Delivery Order' ? 'Enter Freight / Rent Received for this round (0 if free)' : 'Enter Trip Charge for this round (0 if none)');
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
  const freight = db.prepare(`SELECT COALESCE(SUM(freight_charges),0) v FROM ${tbl('Delivery Order')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ?`).get(...a).v;
  const other = db.prepare(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Fleet Income')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ?`).get(...a).v;
  const inward = db.prepare(`SELECT COALESCE(SUM(trip_charge),0) v FROM ${tbl('Purchase Receipt')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ?`).get(...a).v;
  const exp = db.prepare(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Fleet Expense')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ?`).get(...a).v;
  const sal = db.prepare(`SELECT COALESCE(SUM(net_pay),0) v FROM ${tbl('Driver Salary')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ?`).get(...a).v;
  const fr = freight + inward;
  return { income: r2(fr + other), freight: r2(fr), delivery: r2(freight), receiving: r2(inward), other: r2(other), expense: r2(exp + sal), salaries: r2(sal), running: r2(exp), net: r2(fr + other - exp - sal) };
}

/* ---------------- write ---------------- */
function writeRow(doctype, row, cols) {
  const keys = cols.filter(c => c in row);
  db.prepare(`INSERT INTO ${tbl(doctype)} (${keys.map(q).join(',')}) VALUES (${keys.map(() => '?').join(',')})`)
    .run(...keys.map(k => row[k] === undefined ? null : (typeof row[k] === 'object' && row[k] !== null ? JSON.stringify(row[k]) : row[k])));
}
function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}
function audit(user, action, doctype, name) {
  db.prepare('INSERT INTO audit(ts,user,action,doctype,docname) VALUES(?,?,?,?,?)').run(now(), user.username, action, doctype, name);
}

let DEMO_WRITE = false;
function demoGuard() {
  if (DEMO_WRITE) return;
  let n = 0; try { n = db.prepare('SELECT COUNT(*) c FROM demo_docs').get().c; } catch (e) {}
  if (n) throw new UserError('Demo mode is read-only. Explore freely; to start real work remove the demo in Settings › Demo Data.', 423);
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
      if (old.docstatus != 0) throw new UserError('Submitted / cancelled documents cannot be edited. Cancel and amend instead.');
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
  if (doctype === 'UoM') db.prepare('UPDATE sle SET uom=? WHERE uom=?').run(newName, oldName);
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
  if (doctype === 'Stock Adjustment') d.items.forEach(r => add(r, r.warehouse, 1, +r.qty > 0 && +r.rate ? own(r) : null));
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
function postStock(doctype, d) {
  const mv = stockMoves(doctype, d);
  const need = {};
  for (const x of mv) if (x.qty < 0) { const k = [x.item, x.warehouse, x.uom].join('|'); need[k] = (need[k] || 0) + x.qty; }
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
    if (d.items && !d.items.length && ['Purchase Receipt', 'Stock Transfer', 'Delivery Order', 'Stock Adjustment'].includes(doctype)) throw new UserError('Add at least one item');
    if (user.warehouses.length) prepare(user, doctype, Object.assign({}, d), false);
    postStock(doctype, d);
    db.prepare(`UPDATE ${tbl(doctype)} SET docstatus=1, modified=? WHERE name=?`).run(now(), name);
    audit(user, META[doctype].approve ? 'Approve' : 'Submit', doctype, name);
    return getDoc(doctype, name);
  });
}
function cancel(user, doctype, name) {
  demoGuard();
  return tx(() => {
    can(user, doctype, 'cancel');
    const d = getDoc(doctype, name);
    checkOwn(user, doctype, d);
    if (d.docstatus != 1) throw new UserError('Only submitted documents can be cancelled');
    // reverse stock; check the reversal does not make stock negative
    const rows = db.prepare('SELECT * FROM sle WHERE voucher_type=? AND voucher_no=?').all(doctype, name);
    for (const r of rows) if (r.qty > 0) {
      const bal = balance(r.item, r.warehouse, r.uom);
      if (bal - r.qty < -1e-9) throw new UserError(`Cannot cancel: stock of ${r.item} in ${r.warehouse} already used by later transactions.`);
    }
    db.prepare('DELETE FROM sle WHERE voucher_type=? AND voucher_no=?').run(doctype, name);
    db.prepare(`UPDATE ${tbl(doctype)} SET docstatus=2, modified=? WHERE name=?`).run(now(), name);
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
// "Edit" on a submitted document = cancel + amend in one step (stock is reversed, a new draft opens)
function editSubmitted(user, doctype, name) {
  const d = getDoc(doctype, name);
  if (d.docstatus == 1) cancel(user, doctype, name);
  return amend(user, doctype, name);
}
function remove(user, doctype, name) {
  demoGuard();
  return tx(() => {
    can(user, doctype, 'delete');
    const d = getDoc(doctype, name);
    checkOwn(user, doctype, d);
    if (d.docstatus == 1) throw new UserError('Cancel the document before deleting');
    if (doctype === 'User' && name === 'admin') throw new UserError('The admin user cannot be deleted');
    // link check for masters
    if (!META[doctype].submittable) {
      for (const [dn, m] of Object.entries(META)) for (const f of m.fields) if (f.t === 'link' && f.o === doctype) {
        const r = db.prepare(`SELECT ${m.child ? 'parent' : 'name'} n FROM ${tbl(dn)} WHERE ${q(f.f)}=? LIMIT 1`).get(name);
        if (r) throw new UserError(`Cannot delete: used in ${dn} ${r.n}`);
      }
    }
    for (const f of META[doctype].fields.filter(f => f.t === 'table')) db.prepare(`DELETE FROM ${tbl(f.o)} WHERE parent=? AND parenttype=?`).run(name, doctype);
    db.prepare(`DELETE FROM ${tbl(doctype)} WHERE name=?`).run(name);
    audit(user, 'Delete', doctype, name);
    return { ok: 1 };
  });
}

/* ---------------- seed ---------------- */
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
  // new doctypes (1.7): roles that handle Fleet Expenses get Driver Salary + Hired Vehicle (drivers: read own only)
  const RP = tbl('Role Permission');
  for (const nd of ['Driver Salary', 'Hired Vehicle']) {
    for (const p of db.prepare(`SELECT * FROM ${RP} WHERE parenttype='Role' AND doctype='Fleet Expense'`).all()) {
      if (db.prepare(`SELECT 1 FROM ${RP} WHERE parent=? AND parenttype='Role' AND doctype=?`).get(p.parent, nd)) continue;
      const idx = db.prepare(`SELECT COALESCE(MAX(idx),0)+1 i FROM ${RP} WHERE parent=? AND parenttype='Role'`).get(p.parent).i;
      const ro = p.own_only ? 1 : 0;
      if (ro && nd === 'Hired Vehicle') continue;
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
  if (db.prepare(`SELECT COUNT(*) c FROM ${tbl('User')}`).get().c) return ensureBase();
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
}

module.exports = {
  open, close, get db() { return db; }, DATA, DB_PATH, META, TX, DOCTYPES, tbl, q, today, now, UserError,
  hashPw, checkPw, getSingle, setSingle, getDoc, exists, value, userInfo, can, ownFilter, checkOwn, list, linkSearch,
  save, submit, cancel, amend, editSubmitted, remove, uomFactor, fleetProfit, avgRate, modules, normModules, doctypeOn, hiddenFields, setupState, setDemoWrite: v => { DEMO_WRITE = v; }, MODULES, MOD_DEF, nextName, balance, statusOf, audit, r2,
};
