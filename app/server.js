// Green Warehouse Management - Manufacturing + Inventory + Fleet  |  Green Digitize
'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const os = require('os');
const express = require('express');
const C = require('./core');
const Reports = require('./reports');
const Print = require('./print');
const Backup = require('./backup');
const Demo = require('./demo');
const Tunnel = require('./tunnel');
const ExcelJS = require('exceljs');
const VERSION = require('./package.json').version;

C.open();
const cfgPath = path.join(C.DATA, 'config.json');
const cfg = Object.assign({ port: 8090 }, fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, 'utf8')) : {});
if (!fs.existsSync(cfgPath)) fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
const PORT = +process.env.GREEN_PORT || cfg.port;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '250mb' }));
app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); res.set('X-Frame-Options', 'SAMEORIGIN'); next(); });

/* ---------- session ---------- */
function cookies(req) { const o = {}; (req.headers.cookie || '').split(';').forEach(c => { const i = c.indexOf('='); if (i > 0) o[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim()); }); return o; }
function auth(req) {
  const t = cookies(req).gsid; if (!t) return null;
  const s = C.db.prepare('SELECT * FROM sessions WHERE token=?').get(t);
  if (!s || s.expires < C.now()) return null;
  const u = C.userInfo(s.username);
  if (u) u.token = t;
  return u;
}
const wrap = fn => async (req, res) => {
  try {
    req.user = auth(req);
    if (!req.user) return res.status(401).json({ error: 'Please login' });
    const out = await fn(req, res);
    if (out !== undefined && !res.headersSent) res.json(out);
  } catch (e) {
    if (!e.code || e.code >= 500 || typeof e.code !== 'number') console.error(e);
    res.status(typeof e.code === 'number' ? e.code : 500).json({ error: e.message });
  }
};
const adminOnly = u => { if (!u.is_admin) throw new C.UserError('Only System Administrator can do this', 403); };

const fails = {};
app.post('/api/login', (req, res) => {
  const ip = req.ip; const f = fails[ip] || { n: 0, t: 0 };
  if (f.n >= 8 && Date.now() - f.t < 5 * 60e3) return res.status(429).json({ error: 'Too many attempts. Wait 5 minutes.' });
  const { username, password } = req.body || {};
  const u = C.db.prepare(`SELECT name, password_hash, enabled FROM ${C.tbl('User')} WHERE name=?`).get(String(username || '').trim());
  if (!u || !u.enabled || !C.checkPw(password || '', u.password_hash)) { fails[ip] = { n: f.n + 1, t: Date.now() }; return res.status(401).json({ error: 'Invalid username or password' }); }
  delete fails[ip];
  const token = crypto.randomBytes(32).toString('hex');
  const exp = new Date(Date.now() + 30 * 864e5).toISOString().replace('T', ' ').slice(0, 19);
  C.db.prepare('INSERT INTO sessions(token,username,expires) VALUES(?,?,?)').run(token, u.name, exp);
  C.db.prepare('DELETE FROM sessions WHERE expires<?').run(C.now());
  res.set('Set-Cookie', `gsid=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${30 * 86400}`);
  res.json({ ok: 1 });
});
app.post('/api/logout', (req, res) => { const t = cookies(req).gsid; if (t) C.db.prepare('DELETE FROM sessions WHERE token=?').run(t); res.set('Set-Cookie', 'gsid=; Path=/; Max-Age=0'); res.json({ ok: 1 }); });

app.get('/api/me', wrap(req => {
  const u = req.user;
  const meta = {};
  for (const [k, m] of Object.entries(C.META)) if (m.child || (u.perms[k] && u.perms[k].read)) {
    const hid = C.hiddenFields(k);
    meta[k] = hid.size ? Object.assign({}, m, { fields: m.fields.filter(f => !hid.has(f.f)), list: m.list.filter(f => !hid.has(f)) }) : m;
  }
  // link targets must be known to the UI even if not readable
  const st = C.setupState();
  return { user: u, meta, modules: C.modules(), reports: Reports.listReports(u), company: C.getSingle('company'), version: VERSION, lan: u.network ? lanUrls() : [],
    setup_needed: !st.done && !!u.is_admin, demo_mode: Demo.status().loaded };
}));
// first-run setup (fresh install only). Upgrades / reinstalls with data never reach here.
app.post('/api/setup', wrap(req => {
  adminOnly(req.user);
  if (C.setupState().done) throw new C.UserError('Setup is already complete');
  const b = req.body || {};
  if (b.demo) { const r = Demo.load({}); C.setSingle('setup', { done: 1, demo: 1 }); return r; }
  const name = String(b.company_name || '').trim();
  if (!name) throw new C.UserError('Enter your company name');
  const co = C.getSingle('company');
  C.setSingle('company', Object.assign({}, co, { company_name: name, currency: String(b.currency || co.currency || 'PKR').trim().toUpperCase(), address: b.address || '', phone: b.phone || '', email: b.email || '', tax_id: b.tax_id || '' }));
  const m = C.normModules(b.modules || {}); m.inventory = 1; C.setSingle('modules', C.normModules(m));
  const sys = { username: 'system', is_admin: 1, warehouses: [], drivers: [], perms: new Proxy({}, { get: () => ({ read: 1, create: 1, write: 1, submit: 1, cancel: 1, delete: 1 }) }) };
  for (const w of (b.warehouses || [])) {
    const wn = String(w.name || '').trim(); if (!wn || C.exists('Warehouse', wn)) continue;
    C.save(sys, 'Warehouse', { warehouse_name: wn, warehouse_type: w.type || 'Raw Material' });
  }
  C.setSingle('setup', { done: 1 });
  return { ok: 1 };
}));

app.post('/api/change-password', wrap(req => {
  const { old_password, new_password, logout } = req.body;
  const h = C.value('User', req.user.username, 'password_hash');
  if (!C.checkPw(old_password || '', h)) throw new C.UserError('Old password is wrong');
  if (!new_password || new_password.length < 4) throw new C.UserError('New password too short (min 4)');
  C.db.prepare(`UPDATE ${C.tbl('User')} SET password_hash=? WHERE name=?`).run(C.hashPw(new_password), req.user.username);
  const mode = logout || 'others';
  if (mode === 'all') { if (!req.user.is_admin) throw new C.UserError('Only admin can logout all users', 403); C.db.prepare('DELETE FROM sessions').run(); }
  else if (mode === 'me') C.db.prepare('DELETE FROM sessions WHERE username=?').run(req.user.username);
  else C.db.prepare('DELETE FROM sessions WHERE username=? AND token<>?').run(req.user.username, req.user.token);
  C.audit(req.user, 'Password changed (' + mode + ')', 'User', req.user.username);
  return { ok: 1, logged_out: mode !== 'others' };
}));

/* ---------- password recovery: Shift+Ctrl+Alt+8187 on login + Recovery Key (stored on the server drive) ---------- */
const KEYFILE = path.join(C.DATA, 'recovery-key.txt');
function newRecoveryKey() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const b = crypto.randomBytes(20);
  const k = Array.from(b, x => A[x % A.length]).join('').match(/.{5}/g).join('-');
  fs.writeFileSync(KEYFILE, `GREEN WAREHOUSE MANAGEMENT - RECOVERY KEY\r\n\r\n${k}\r\n\r\nKeep this key safe. On the login page press Shift+Ctrl+Alt and type 8187 to reset a password with it.\r\n`);
  return k;
}
function recoveryKey() {
  try { const m = fs.readFileSync(KEYFILE, 'utf8').match(/[A-Z0-9]{5}(-[A-Z0-9]{5}){3}/); if (m) return m[0]; } catch (e) {}
  return newRecoveryKey();
}
recoveryKey();
const RTRY = {}, RTOK = {};
app.post('/api/recover/verify', (req, res) => {
  const ip = req.ip; const t = RTRY[ip] || { n: 0, t: 0 };
  if (t.n >= 5 && Date.now() - t.t < 15 * 60e3) return res.status(429).json({ error: 'Too many wrong keys. Try again after 15 minutes.' });
  const given = String((req.body || {}).key || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const real = recoveryKey().replace(/-/g, '');
  const ok = given.length === real.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(real));
  if (!ok) { RTRY[ip] = { n: t.n + 1, t: Date.now() }; return res.status(401).json({ error: `Wrong recovery key (${Math.max(0, 4 - t.n)} tries left)` }); }
  delete RTRY[ip];
  const tok = crypto.randomBytes(24).toString('hex'); RTOK[tok] = Date.now() + 10 * 60e3;
  const users = C.db.prepare(`SELECT name, full_name, is_admin FROM ${C.tbl('User')} ORDER BY is_admin DESC, name`).all().map(r => ({ name: r.name, full_name: r.full_name, is_admin: r.is_admin }));
  res.json({ token: tok, users });
});
app.post('/api/recover/reset', (req, res) => {
  const { token, username, new_password, confirm } = req.body || {};
  if (!token || !RTOK[token] || RTOK[token] < Date.now()) return res.status(401).json({ error: 'Recovery session expired. Enter the key again.' });
  if (!new_password || String(new_password).length < 4) return res.status(400).json({ error: 'New password too short (min 4)' });
  if (new_password !== confirm) return res.status(400).json({ error: 'New password and Confirm do not match' });
  const u = String(username || 'admin');
  if (!C.exists('User', u)) return res.status(404).json({ error: 'User not found' });
  C.db.prepare(`UPDATE ${C.tbl('User')} SET password_hash=?, enabled=1 WHERE name=?`).run(C.hashPw(new_password), u);
  C.db.prepare('DELETE FROM sessions WHERE username=?').run(u);
  delete RTOK[token];
  C.audit({ username: 'recovery-key' }, 'Password reset with recovery key', 'User', u);
  res.json({ ok: 1 });
});
app.get('/api/settings/recovery', wrap(req => { adminOnly(req.user); return { key: recoveryKey(), file: KEYFILE }; }));
app.post('/api/settings/recovery/new', wrap(req => { adminOnly(req.user); const k = newRecoveryKey(); C.audit(req.user, 'New recovery key', 'Settings', 'recovery'); return { key: k, file: KEYFILE }; }));
app.get('/api/settings/recovery/download', wrap((req, res) => { adminOnly(req.user); recoveryKey(); res.download(KEYFILE, 'GreenWarehouse-recovery-key.txt'); }));

/* ---------- reset data (admin, automatic backup first) ---------- */
app.post('/api/reset-data', wrap(async req => {
  adminOnly(req.user);
  const { mode, confirm } = req.body || {};
  const co = C.getSingle('company').company_name || '';
  if (String(confirm || '').trim().toLowerCase() !== co.trim().toLowerCase()) throw new C.UserError(`Type the company name "${co}" exactly to confirm`);
  const bk = await Backup.run(true);
  const db = C.db;
  if (mode === 'transactions') {
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const dt of C.TX) { for (const f of C.META[dt].fields.filter(f => f.t === 'table')) db.prepare(`DELETE FROM ${C.tbl(f.o)} WHERE parenttype=?`).run(dt); db.prepare(`DELETE FROM ${C.tbl(dt)}`).run(); }
      db.exec('DELETE FROM sle; DELETE FROM series; DELETE FROM demo_docs;');
      db.prepare("DELETE FROM singles WHERE key='demo_info'").run();
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  } else if (mode === 'all') {
    const keep = {}; for (const k of ['company', 'backup', 'remote', 'tpl_custom']) { const r = db.prepare('SELECT value FROM singles WHERE key=?').get(k); if (r) keep[k] = r.value; }
    const admin = db.prepare(`SELECT password_hash FROM ${C.tbl('User')} WHERE name='admin'`).get();
    const tabs = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(r => r.name);
    db.exec('BEGIN IMMEDIATE');
    try { for (const t of tabs) if (t !== 'audit') db.exec(`DROP TABLE "${t}"`); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
    C.close(); C.open(); // recreates tables + default roles, warehouses, units, admin
    for (const [k, v] of Object.entries(keep)) C.db.prepare('INSERT INTO singles(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k, v);
    if (admin) C.db.prepare(`UPDATE ${C.tbl('User')} SET password_hash=? WHERE name='admin'`).run(admin.password_hash);
  } else throw new C.UserError('Choose what to reset');
  C.audit(req.user, 'Reset data: ' + mode + ' (backup ' + bk.name + ')', 'Settings', 'reset');
  return { ok: 1, backup: bk.name };
}));

/* ---------- documents ---------- */
app.get('/api/doc/:dt', wrap(req => C.list(req.user, req.params.dt, { search: req.query.search, limit: req.query.limit, offset: req.query.offset, filters: req.query.filters ? JSON.parse(req.query.filters) : null })));
app.get('/api/doc/:dt/:name', wrap(req => {
  C.can(req.user, req.params.dt, 'read');
  const d = C.getDoc(req.params.dt, req.params.name); C.checkOwn(req.user, req.params.dt, d); return d;
}));
app.post('/api/doc/:dt', wrap(req => C.save(req.user, req.params.dt, req.body)));
app.put('/api/doc/:dt/:name', wrap(req => C.save(req.user, req.params.dt, req.body, req.params.name)));
app.post('/api/doc/:dt/:name/submit', wrap(req => C.submit(req.user, req.params.dt, req.params.name)));
app.post('/api/doc/:dt/:name/cancel', wrap(req => C.cancel(req.user, req.params.dt, req.params.name)));
app.post('/api/doc/:dt/:name/amend', wrap(req => C.amend(req.user, req.params.dt, req.params.name)));
app.post('/api/doc/:dt/:name/edit', wrap(req => C.editSubmitted(req.user, req.params.dt, req.params.name)));
app.delete('/api/doc/:dt/:name', wrap(req => C.remove(req.user, req.params.dt, req.params.name)));
app.get('/api/link/:dt', wrap(req => C.linkSearch(req.params.dt, req.query.q)));
app.get('/api/value/:dt/:name', wrap(req => {
  const m = C.META[req.params.dt]; if (!m || m.child) throw new C.UserError('bad', 400);
  const d = C.getDoc(req.params.dt, req.params.name);
  if (req.params.dt === 'User') return { name: d.name };
  return d;
}));
app.get('/api/stock', wrap(req => ({ qty: C.balance(req.query.item, req.query.warehouse, req.query.uom || C.value('Item', req.query.item, 'stock_uom')) })));
app.get('/api/dashboard', wrap(req => {
  const u = req.user, db = C.db, T = C.tbl, out = {};
  const can = dt => u.perms[dt] && u.perms[dt].read && !u.perms[dt].own;
  const v = (sql, ...a) => db.prepare(sql).get(...a).v || 0;
  const d = new Date(); const m0 = C.today().slice(0, 7) + '-01';
  const p = new Date(d.getFullYear(), d.getMonth() - 1, 1); const pm0 = `${p.getFullYear()}-${String(p.getMonth() + 1).padStart(2, '0')}-01`;
  const pEnd = new Date(Date.UTC(d.getFullYear(), d.getMonth(), 0)).toISOString().slice(0, 10);
  const M = C.modules(); const prices = !!M.prices;
  out.level = M.manufacturing ? 3 : (M.purchase ? 2 : 1); out.prices = prices;
  const mon = (sql, ...a) => ({ cur: v(sql + ' AND posting_date>=?', ...a, m0), prev: v(sql + ' AND posting_date BETWEEN ? AND ?', ...a, pm0, pEnd) });
  if (can('Production Order')) out.production = Object.assign(mon(`SELECT COALESCE(SUM(total_output),0) v FROM ${T('Production Order')} WHERE docstatus=1`),
    { count: v(`SELECT COUNT(*) v FROM ${T('Production Order')} WHERE docstatus=1 AND posting_date>=?`, m0), scrap: v(`SELECT COALESCE(SUM(scrap_qty),0) v FROM ${T('Production Order')} WHERE docstatus=1 AND posting_date>=?`, m0) });
  if (can('Purchase Receipt')) out.receipts = Object.assign(mon(`SELECT COUNT(*) v FROM ${T('Purchase Receipt')} WHERE docstatus=1`),
    { qty: v(`SELECT COALESCE(SUM(base_qty),0) v FROM sle WHERE voucher_type='Purchase Receipt' AND posting_date>=?`, m0) });
  if (can('Delivery Order')) out.deliveries = Object.assign(mon(`SELECT COUNT(*) v FROM ${T('Delivery Order')} WHERE docstatus=1`),
    { pending: v(`SELECT COUNT(*) v FROM ${T('Delivery Order')} WHERE docstatus=1 AND delivery_status!='Delivered'`),
      hired: v(`SELECT COUNT(*) v FROM ${T('Delivery Order')} WHERE docstatus=1 AND transport_type='Hired Vehicle' AND posting_date>=?`, m0) });
  if (can('Fleet Expense')) out.fleet_exp = Object.assign(mon(`SELECT COALESCE(SUM(amount),0) v FROM ${T('Fleet Expense')} WHERE docstatus=1`),
    { pending: v(`SELECT COUNT(*) v FROM ${T('Fleet Expense')} WHERE docstatus=0`) });
  if (can('Stock Transfer')) out.transfers = Object.assign(mon(`SELECT COUNT(*) v FROM ${T('Stock Transfer')} WHERE docstatus=1`),
    { adjust: v(`SELECT COUNT(*) v FROM ${T('Stock Adjustment')} WHERE docstatus=1 AND posting_date>=?`, m0) });
  if (can('Item')) {
    const wf = u.is_admin || !(u.warehouses || []).length ? '' : ` AND s.warehouse IN (${u.warehouses.map(() => '?').join(',')})`, wa = wf ? u.warehouses : [];
    const r = db.prepare(`SELECT i.item_type t, COALESCE(SUM(s.base_qty),0) q, COALESCE(SUM(s.base_qty*s.rate),0) val FROM sle s JOIN ${T('Item')} i ON i.name=s.item WHERE 1=1${wf} GROUP BY i.item_type`).all(...wa);
    const g = t => r.find(x => x.t === t) || {};
    const items = db.prepare(`SELECT s.item, SUM(s.base_qty) q, MAX(i.reorder_level) rl FROM sle s JOIN ${T('Item')} i ON i.name=s.item WHERE 1=1${wf} GROUP BY s.item`).all(...wa);
    out.stock = { fg: C.r2(g('Finished Good').q || 0), rm: C.r2(g('Raw Material').q || 0), scrap: C.r2(g('Scrap / Recycle').q || 0),
      value: prices ? C.r2(r.reduce((x, y) => x + y.val, 0)) : null, in_stock: items.filter(x => x.q > 0.0001).length,
      total_items: v(`SELECT COUNT(*) v FROM ${T('Item')}`), warehouses: v(`SELECT COUNT(*) v FROM ${T('Warehouse')} WHERE COALESCE(disabled,0)=0`), reorder: items.filter(x => x.rl > 0 && x.q < x.rl).length };
    // stock by warehouse (side panel; replaces the trial balance card — that stays in Reports)
    out.by_wh = db.prepare(`SELECT s.warehouse w, w.warehouse_type t, SUM(s.base_qty) q, SUM(s.base_qty*s.rate) val FROM sle s LEFT JOIN ${T('Warehouse')} w ON w.name=s.warehouse WHERE 1=1${wf} GROUP BY s.warehouse HAVING ABS(q)>0.0001 ORDER BY ${prices ? 'val' : 'q'} DESC`).all(...wa)
      .map(x => ({ w: x.w, t: x.t || '', q: C.r2(x.q), val: prices ? C.r2(x.val) : null }));
  }
  const src = [['Delivery Order', 'customer', 'total'], ['Production Order', 'bom', 'NULL'], ['Purchase Receipt', 'vendor', 'total'], ['Fleet Expense', 'fleet', 'amount'], ['Stock Transfer', 'purpose', 'NULL'], ['Partner Transaction', 'partner', 'amount']];
  const parts = [];
  for (const [dt, party, val] of src) if (u.perms[dt] && u.perms[dt].read) {
    const of = C.ownFilter(u, dt);
    parts.push(...db.prepare(`SELECT '${dt}' doctype, name, ${party} party, posting_date, docstatus, ${val} value, modified FROM ${T(dt)} WHERE 1=1 ${of.sql} ORDER BY modified DESC LIMIT 8`).all(...of.args));
  }
  const months = []; for (let i = 5; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); months.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`); }
  const ser = (ok, sql) => ok ? Object.fromEntries(db.prepare(sql).all(months[0] + '-01').map(r => [r.m, C.r2(r.v)])) : null;
  const sleSer = (cond, sign) => ser(can('Item'), `SELECT substr(posting_date,1,7) m, ${sign}SUM(base_qty) v FROM sle WHERE ${cond} AND posting_date>=? GROUP BY m`);
  const series = [];
  const add = (k, l, c, data) => { if (data) series.push({ k, l, c, data: months.map(m => data[m] || 0) }); };
  if (out.level === 1) {
    add('in', 'Stock In', '#10b981', sleSer("base_qty>0 AND voucher_type<>'Stock Transfer'", ''));
    add('out', 'Stock Out', '#111827', sleSer("base_qty<0 AND voucher_type<>'Stock Transfer'", '-'));
  } else {
    add('rec', 'Received', '#3b82f6', can('Purchase Receipt') && sleSer("voucher_type='Purchase Receipt'", ''));
    if (out.level === 3) add('prod', 'Produced', '#10b981', ser(can('Production Order'), `SELECT substr(posting_date,1,7) m, SUM(total_output) v FROM ${T('Production Order')} WHERE docstatus=1 AND posting_date>=? GROUP BY m`));
    add('del', 'Delivered', '#111827', can('Delivery Order') && sleSer("voucher_type='Delivery Order'", '-'));
  }
  const se = M.fleet ? ser(can('Fleet Expense'), `SELECT substr(posting_date,1,7) m, SUM(amount) v FROM ${T('Fleet Expense')} WHERE docstatus=1 AND posting_date>=? GROUP BY m`) : null;
  out.chart = { months, title: ['', 'Stock In vs Stock Out', 'Received vs Delivered', 'Received · Produced · Delivered'][out.level], series, expense: se && months.map(m => se[m] || 0) };
  if (u.is_admin) out.demo = Demo.status();
  out.recent = parts.sort((a, b) => String(b.modified).localeCompare(String(a.modified))).slice(0, 8).map(r => Object.assign({}, r, { status: C.statusOf(r.doctype, r) }));
  return out;
}));
app.get('/api/counts', wrap(req => {
  const out = {};
  for (const dt of JSON.parse(req.query.dts || '[]')) {
    if (!C.META[dt] || C.META[dt].child || !(req.user.perms[dt] && req.user.perms[dt].read)) continue;
    const of = C.ownFilter(req.user, dt);
    const r = C.db.prepare(`SELECT COUNT(*) t, SUM(CASE WHEN docstatus=0 THEN 1 ELSE 0 END) d FROM ${C.tbl(dt)} WHERE 1=1 ${of.sql}`).get(...of.args);
    out[dt] = { total: r.t, draft: C.META[dt].submittable ? (r.d || 0) : 0 };
  }
  return out;
}));

/* ---------- files ---------- */
const FDIR = path.join(C.DATA, 'files');
app.post('/api/upload', wrap(req => {
  const { name, data } = req.body || {};
  const m = /^data:([\w/+.-]+);base64,(.*)$/s.exec(data || '');
  if (!m) throw new C.UserError('Invalid file');
  const ext = (path.extname(name || '').toLowerCase().replace('.', '') || m[1].split('/')[1] || 'bin').replace('jpeg', 'jpg');
  if (!['png', 'jpg', 'gif', 'webp', 'pdf'].includes(ext)) throw new C.UserError('Only images (jpg/png) or PDF allowed');
  const buf = Buffer.from(m[2], 'base64'); if (buf.length > 15 * 1048576) throw new C.UserError('File too large (max 15 MB)');
  const fn = `${C.today()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(FDIR, fn), buf);
  return { url: '/files/' + fn };
}));
app.get('/files/:f', (req, res) => {
  if (!auth(req)) return res.status(401).send('Login required');
  const p = path.join(FDIR, path.basename(req.params.f));
  if (!fs.existsSync(p)) return res.status(404).send('Not found');
  res.sendFile(p);
});

/* ---------- reports ---------- */
app.get('/api/report/:name', wrap(async (req, res) => {
  const f = req.query.filters ? JSON.parse(req.query.filters) : {};
  const out = Reports.run(req.user, req.params.name, f);
  if (req.query.format !== 'xlsx') return out;
  const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet('Report');
  const co = C.getSingle('company');
  ws.addRow([co.company_name]).font = { bold: true, size: 14, color: { argb: 'FF1E7B4F' } };
  ws.addRow([out.label]).font = { bold: true, size: 12 };
  ws.addRow([Object.entries(f).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('   ')]);
  ws.addRow([]);
  const cols = out.columns.filter(c => c.t !== 'image');
  const hr = ws.addRow(cols.map(c => c.l)); hr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  hr.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E7B4F' } }; });
  for (const r of out.rows) ws.addRow(cols.map(c => r[c.f] == null ? '' : r[c.f]));
  if (out.totals) { const tr = ws.addRow(cols.map((c, i) => i === 0 ? 'Total' : (c.f in out.totals ? out.totals[c.f] : ''))); tr.font = { bold: true }; }
  cols.forEach((c, i) => { ws.getColumn(i + 1).width = Math.max(10, Math.min(45, c.l.length + 4)); if (c.t === 'currency') ws.getColumn(i + 1).numFmt = '#,##0.00'; });
  res.set('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.set('Content-Disposition', `attachment; filename="${req.params.name}-${C.today()}.xlsx"`);
  res.send(Buffer.from(await wb.xlsx.writeBuffer()));
}));

/* ---------- print (Excel templates) ---------- */
app.get('/print/:dt/:name', async (req, res) => {
  try {
    const u = auth(req); if (!u) return res.redirect('/');
    C.can(u, req.params.dt, 'read');
    const d = C.getDoc(req.params.dt, req.params.name); C.checkOwn(u, req.params.dt, d);
    res.type('html').send(await Print.render(req.params.dt, d, u));
  } catch (e) { res.status(e.code && typeof e.code === 'number' ? e.code : 500).send('Error: ' + e.message); }
});
app.get('/api/templates', wrap(req => {
  adminOnly(req.user);
  const cl = Print.customList(); return Object.entries(C.META).filter(([, m]) => m.print).map(([k]) => ({ doctype: k, custom: cl.includes(k) }));
}));
app.get('/api/templates/:dt/download', wrap(async (req, res) => {
  adminOnly(req.user);
  const p = await Print.ensure(req.params.dt);
  res.download(p, req.params.dt.replace(/ /g, '-') + '-template.xlsx');
}));
app.post('/api/templates/:dt', wrap(async req => {
  adminOnly(req.user);
  const m = /base64,(.*)$/s.exec(req.body.data || ''); if (!m) throw new C.UserError('Upload an .xlsx file');
  const buf = Buffer.from(m[1], 'base64');
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf).catch(() => { throw new C.UserError('Not a valid .xlsx file'); });
  fs.writeFileSync(Print.tplPath(req.params.dt), buf);
  Print.markCustom(req.params.dt, true);
  return { ok: 1 };
}));
app.post('/api/templates/:dt/reset', wrap(async req => { adminOnly(req.user); await Print.reset(req.params.dt); return { ok: 1 }; }));

/* ---------- settings ---------- */
app.get('/api/settings/company', wrap(() => C.getSingle('company')));
app.put('/api/settings/company', wrap(req => { adminOnly(req.user); const v = Object.assign(C.getSingle('company'), req.body); C.setSingle('company', v); return v; }));
app.get('/api/settings/backup', wrap(req => {
  adminOnly(req.user);
  const s = Backup.settings();
  return Object.assign({}, s, { mega_password: s.mega_password ? '********' : '', gdrive_client_secret: s.gdrive_client_secret ? '********' : '', gdrive_refresh_token: s.gdrive_refresh_token ? 'connected' : '',
    default_local_dir: path.join(C.DATA, 'backups'), log: C.getSingle('backup_log', { items: [] }).items, files: Backup.listLocal() });
}));
app.put('/api/settings/backup', wrap(req => {
  adminOnly(req.user);
  const s = Backup.settings();
  for (const k of Object.keys(Backup.DEF)) if (k in req.body && !['last_backup', 'gdrive_refresh_token', 'gdrive_folder_id'].includes(k)) {
    if ((k === 'mega_password' || k === 'gdrive_client_secret') && req.body[k] === '********') continue;
    s[k] = req.body[k];
  }
  if (req.body.gdrive_disconnect) { s.gdrive_refresh_token = ''; s.gdrive_enabled = 0; s.gdrive_folder_id = ''; }
  C.setSingle('backup', s); return { ok: 1 };
}));
app.post('/api/backup/run', wrap(async req => { adminOnly(req.user); return Backup.run(true); }));
app.get('/api/backup/download/:f', wrap((req, res) => { adminOnly(req.user); res.download(Backup.localFile(req.params.f)); }));
app.post('/api/backup/restore', wrap(req => {
  adminOnly(req.user);
  let buf;
  if (req.body.file) buf = fs.readFileSync(Backup.localFile(req.body.file));
  else { const m = /base64,(.*)$/s.exec(req.body.data || ''); if (!m) throw new C.UserError('Choose a backup .zip'); buf = Buffer.from(m[1], 'base64'); }
  Backup.restore(buf); return { ok: 1 };
}));
const gRedirect = () => `http://localhost:${PORT}/api/backup/gdrive/callback`;
app.get('/api/backup/gdrive/connect', wrap(req => {
  adminOnly(req.user);
  const s = Backup.settings(); if (!s.gdrive_client_id || !s.gdrive_client_secret) throw new C.UserError('Save Google Client ID and Client Secret first');
  return { url: Backup.gAuthUrl(s, gRedirect()), redirect: gRedirect() };
}));
app.get('/api/backup/gdrive/callback', async (req, res) => {
  try { await Backup.gCallback(req.query.code, gRedirect()); res.send('<h2 style="font-family:sans-serif;color:#1e7b4f">✅ Google Drive connected. You can close this tab.</h2><script>setTimeout(()=>location.href="/#/settings/backup",1500)</script>'); }
  catch (e) { res.status(400).send('Google Drive connect failed: ' + e.message); }
});
const netOnly = u => { if (!u.network) throw new C.UserError('Only admin or Manager can see network settings', 403); };
app.get('/api/remote', wrap(req => { netOnly(req.user); return Tunnel.status(); }));
app.put('/api/remote', wrap(req => { adminOnly(req.user); return Tunnel.save(req.body || {}); }));
let UPD = { t: 0, data: null };
app.get('/api/update-check', wrap(async req => {
  adminOnly(req.user);
  if (UPD.data && Date.now() - UPD.t < 6 * 3600e3 && !req.query.force) return UPD.data;
  const repo = require('./package.json').repository;
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers: { 'User-Agent': 'GreenWarehouse', Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const j = await r.json();
    const latest = String(j.tag_name || '').replace(/^v/, '');
    const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
    const asset = (j.assets || []).find(a => /\.exe$/i.test(a.name));
    UPD = { t: Date.now(), data: { current: VERSION, latest, update: !!latest && cmp(latest, VERSION) > 0, url: asset ? asset.browser_download_url : j.html_url, page: j.html_url, notes: (j.body || '').slice(0, 1500) } };
  } catch (e) { UPD = { t: Date.now(), data: { current: VERSION, latest: null, update: false, error: e.message } }; }
  return UPD.data;
}));
app.get('/api/modules', wrap(req => C.modules()));
app.put('/api/modules', wrap(req => {
  adminOnly(req.user);
  const m = C.normModules(req.body || {});
  if (!m.inventory) throw new C.UserError('Inventory is the base module and must stay on');
  C.setSingle('modules', m); return C.modules();
}));
app.get('/api/demo', wrap(req => { adminOnly(req.user); return Demo.status(); }));
app.post('/api/demo/load', wrap(req => { adminOnly(req.user); return Demo.load(req.body || {}); }));
app.post('/api/demo/remove', wrap(req => { adminOnly(req.user); return Demo.remove(); }));
app.get('/api/audit', wrap(req => { adminOnly(req.user); return C.db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 300').all(); }));

/* ---------- static UI ---------- */
app.use(require('compression')());
// cache key = version + content hash of the UI files, so a new build is never served from an old browser cache
const ASSET_V = VERSION + '-' + require('crypto').createHash('md5').update(['app.js', 'style.css'].map(f => { try { return fs.readFileSync(path.join(__dirname, 'public', f)); } catch (e) { return ''; } }).join('')).digest('hex').slice(0, 8);
const INDEX = () => fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8').replace(/\?v=[\w.-]+/g, '?v=' + ASSET_V);
app.get(['/', '/index.html'], (req, res) => res.set('Cache-Control', 'no-cache').type('html').send(INDEX()));
app.use(express.static(path.join(__dirname, 'public'), { index: 'index.html', setHeaders: (res, p) => res.set('Cache-Control', p.endsWith('.html') ? 'no-cache' : 'public, max-age=86400') }));
app.get('/health', (req, res) => res.json({ ok: 1, version: VERSION }));

process.on('uncaughtException', e => console.error('uncaught', e));
process.on('unhandledRejection', e => console.error('unhandled', e));
function lanUrls() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push(`http://${a.address}:${PORT}`);
  return out;
}
app.listen(PORT, '0.0.0.0', () => {
  try { fs.writeFileSync(path.join(C.DATA, 'open.url'), `[InternetShortcut]\r\nURL=http://localhost:${PORT}/\r\n`); } catch (e) {}
  console.log(`Green Warehouse Management ${VERSION} running: http://localhost:${PORT}  (LAN: ${lanUrls().join(', ')})  data: ${C.DATA}`);
  Backup.start();
  Tunnel.init(PORT);
});
