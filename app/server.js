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
    res.status(typeof e.code === 'number' ? e.code : 500).json(e.kind ? { error: e.message, kind: e.kind } : { error: e.message });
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
    meta[k] = hid.size || m.fields.some(f => f.hide) ? Object.assign({}, m, { fields: m.fields.filter(f => !hid.has(f.f) && !f.hide), list: m.list.filter(f => !hid.has(f)) }) : m;
  }
  // link targets must be known to the UI even if not readable
  const st = C.setupState();
  return { user: u, meta, modules: C.modules(), reports: Reports.listReports(u), company: C.getSingle('company'), version: VERSION, lan: u.network ? lanUrls() : [],
    setup_needed: !st.done && !!u.is_admin, demo_mode: Demo.status().loaded, ui: C.getSingle('ui:' + u.username, {}) };
}));
// appearance per user (top bar colour, theme, selected menu colour)
app.put('/api/ui', wrap(req => {
  const b = req.body || {}, hex = v => /^#[0-9a-fA-F]{6}$/.test(v || '') ? v : '';
  const p = { topbar: hex(b.topbar), theme: ['light', 'dark', 'auto'].includes(b.theme) ? b.theme : 'light', accent: hex(b.accent) || '#00B050' };
  C.setSingle('ui:' + req.user.username, p); return p;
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
  if (b.email && !GMAIL_RE.test(String(b.email).trim())) throw new C.UserError('Company e-mail must be a Gmail address');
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

/* ---------- password recovery
   normal: login page › "Forgot password?" › code sent to the company email + this PC's Recovery Key
   Green Digitize support: hidden window with the Installation Key (made from the Machine ID) ---------- */
const KEYFILE = path.join(C.DATA, 'recovery-key.txt');
const keyText = k => `GREEN WAREHOUSE MANAGEMENT - RECOVERY KEY\r\n\r\n${k}\r\n\r\nKeep this key safe. If a password is forgotten: on the login page click "Forgot password?",\r\nsend the code to the company email, then enter that code and this key.\r\n`;
function newRecoveryKey() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const b = crypto.randomBytes(20);
  const k = Array.from(b, x => A[x % A.length]).join('').match(/.{5}/g).join('-');
  fs.writeFileSync(KEYFILE, keyText(k));
  return k;
}
function recoveryKey() {
  try { const t = fs.readFileSync(KEYFILE, 'utf8'), m = t.match(/[A-Z0-9]{5}(-[A-Z0-9]{5}){3}/); if (m) { if (/Shift\+Ctrl/.test(t)) fs.writeFileSync(KEYFILE, keyText(m[0])); return m[0]; } } catch (e) {}
  return newRecoveryKey();
}
recoveryKey();
// e-mail for the reset code: sent by the Green Digitize mail service (Google Apps Script relay), nothing to set up.
// The relay address is in mail-relay.txt next to server.js (or GREEN_MAIL_RELAY). The company e-mail must be a Gmail address.
const RELAY = (() => { try { return (process.env.GREEN_MAIL_RELAY || fs.readFileSync(path.join(__dirname, 'mail-relay.txt'), 'utf8')).trim().split(/\s+/)[0] || ''; } catch (e) { return ''; } })();
const RELAY_SECRET = 'GW-MAIL-RELAY-2026';
const GMAIL_RE = /^[a-z0-9._%+-]+@gmail\.com$/i;
const coEmail = () => String((C.getSingle('company', {}) || {}).email || '').trim();
const maskMail = e => e.replace(/^(.)(.*)(.@.*)$/, (m, a, b, c) => a + '*'.repeat(Math.min(6, b.length)) + c);
async function sendMail(to, kind, code) {
  if (!/^https:\/\/script\.google\.com\//.test(RELAY) && !(process.env.GREEN_MAIL_RELAY_DEV && /^http:\/\/127\.0\.0\.1:/.test(RELAY))) throw new C.UserError('The mail service is not available in this version. Please contact Green Digitize.');
  if (!GMAIL_RE.test(to)) throw new C.UserError('The company e-mail must be a Gmail address (…@gmail.com): Settings › Company');
  let r;
  try {
    r = await fetch(RELAY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secret: RELAY_SECRET, type: kind, to, code: code || '', company: (C.getSingle('company', {}) || {}).company_name || '' }), redirect: 'follow', signal: AbortSignal.timeout(25000) });
  } catch (x) { throw new C.UserError('No internet on the server computer (the code is sent by e-mail)'); }
  let d = {}; try { d = JSON.parse(await r.text()); } catch (x) {}
  if (!d.ok) throw new C.UserError(d.error || 'The mail service did not answer. Try again in a minute.');
}
const ECODE = { hash: null, exp: 0, sent: [], tries: 0 };
app.get('/api/recover/email', (req, res) => { const e = coEmail(); res.json({ ready: !!(RELAY && GMAIL_RE.test(e)), gmail: GMAIL_RE.test(e), service: !!RELAY, to: e ? maskMail(e) : '' }); });
app.post('/api/recover/email', async (req, res) => {
  try {
    const e = coEmail(); if (!e) return res.status(400).json({ error: 'No company e-mail is saved. Contact Green Digitize.' });
    const now = Date.now(); ECODE.sent = ECODE.sent.filter(t => now - t < 3600e3);
    if (ECODE.sent.length && now - ECODE.sent[ECODE.sent.length - 1] < 60e3) return res.status(429).json({ error: 'Wait one minute before sending again' });
    if (ECODE.sent.length >= 5) return res.status(429).json({ error: 'Too many codes this hour. Try again later.' });
    const code = String(crypto.randomInt(100000, 1000000));
    await sendMail(e, 'reset', code);
    Object.assign(ECODE, { hash: crypto.createHash('sha256').update(code).digest('hex'), exp: now + 15 * 60e3, tries: 0 }); ECODE.sent.push(now);
    C.audit({ username: 'login-page' }, 'Password reset code e-mailed', 'User', '');
    res.json({ ok: 1, to: maskMail(e) });
  } catch (x) { res.status(x.status || 400).json({ error: x.message }); }
});
// Machine ID + Installation Key: the key is an Ed25519 signature of the machine id made with Green Digitize's
// private key (kept only by Green Digitize, never in this source). Only the public key is here, so the source being open does not help anyone.
const GW_PUB = crypto.createPublicKey('-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA+nBaCWmusKO+0huVXYdukxPm0HOhe3MDt9QNgVI8wGA=\n-----END PUBLIC KEY-----\n');
function machineId() {
  const f = path.join(C.DATA, 'installation-id'); let iid;
  try { iid = fs.readFileSync(f, 'utf8').trim(); } catch (e) {}
  if (!iid) { iid = crypto.randomBytes(16).toString('hex'); fs.writeFileSync(f, iid); }
  const h = crypto.createHash('sha256').update(iid + '|' + require('os').hostname().toUpperCase()).digest();
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return 'GW-' + Array.from(h.subarray(0, 16), x => A[x % 32]).join('').match(/.{4}/g).join('-');
}
function installKeyOk(key) {
  try { const sig = Buffer.from(String(key || '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/'), 'base64'); return sig.length === 64 && crypto.verify(null, Buffer.from('GW1|' + machineId()), GW_PUB, sig); } catch (e) { return false; }
}
app.get('/api/recover/machine', (req, res) => res.json({ machine_id: machineId() }));
// owner's window: the code typed with Shift+Ctrl+Alt is checked here against a salted hash (the code itself is not in the source)
const OPEN_SALT = '5dc520dbb73f2442aa7e2a98191346f3', OPEN_HASH = '37eb705c51705b8bc65f6b0ab7d0f2c612e089ae46e4758f5a5ce06f2d0fdb6a';
const OTRY = {}, OTOK = {};
app.post('/api/recover/open', (req, res) => {
  const ip = req.ip, t = OTRY[ip] || { n: 0, t: 0 };
  if (t.n >= 8 && Date.now() - t.t < 15 * 60e3) return res.json({ ok: 0 });
  const seq = String((req.body || {}).seq || '').replace(/\D/g, '').slice(0, 12);
  const h = crypto.scryptSync('GWOPEN|' + seq, OPEN_SALT, 32, { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  if (!crypto.timingSafeEqual(h, Buffer.from(OPEN_HASH, 'hex'))) { OTRY[ip] = { n: t.n + 1, t: Date.now() }; return res.json({ ok: 0 }); }
  delete OTRY[ip];
  const tok = crypto.randomBytes(16).toString('hex'); OTOK[tok] = Date.now() + 15 * 60e3;
  res.json({ ok: 1, open: tok, key_file: KEYFILE });
});
const RTRY = {}, RTOK = {};
app.post('/api/recover/verify', (req, res) => {
  const ip = req.ip; const t = RTRY[ip] || { n: 0, t: 0 };
  if (t.n >= 5 && Date.now() - t.t < 15 * 60e3) return res.status(429).json({ error: 'Too many wrong keys. Try again after 15 minutes.' });
  const raw = String((req.body || {}).key || '').trim();
  const given = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const real = recoveryKey().replace(/-/g, '');
  const keyOk = given.length === real.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(real));
  let ok;
  if ((req.body || {}).mode === 'email') {
    // forgot password: the e-mailed code AND the recovery key are both needed
    const code = String((req.body || {}).code || '').replace(/\D/g, '');
    const codeOk = ECODE.hash && Date.now() < ECODE.exp && ECODE.tries < 5 && crypto.createHash('sha256').update(code).digest('hex') === ECODE.hash;
    if (!codeOk) ECODE.tries++;
    ok = codeOk && keyOk;
    if (ok) ECODE.hash = null;
    if (!ok) { RTRY[ip] = { n: t.n + 1, t: Date.now() }; return res.status(401).json({ error: `${!codeOk ? 'Wrong or expired e-mail code' : 'Wrong recovery key'} (${Math.max(0, 4 - t.n)} tries left)` }); }
  } else {
    const ot = String((req.body || {}).open || '');
    if (!OTOK[ot] || OTOK[ot] < Date.now()) return res.status(401).json({ error: 'Window expired. Open it again.' });
    ok = keyOk || installKeyOk(raw); // owner's window: this PC's Recovery Key (an Installation Key also still works)
    if (!ok) { RTRY[ip] = { n: t.n + 1, t: Date.now() }; return res.status(401).json({ error: `Wrong key (${Math.max(0, 4 - t.n)} tries left)` }); }
  }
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
app.get('/api/settings/recovery', wrap(req => { adminOnly(req.user); return { key: recoveryKey(), file: KEYFILE, machine_id: machineId() }; }));
/* ---------- module workspace: 6-month line graph + top 5 ---------- */
app.get('/api/modstats/:mod', wrap(req => {
  const u = req.user, T = C.tbl, db = C.db, can = dt => C.doctypeOn(dt) && u.perms[dt] && u.perms[dt].read;
  const months = []; { const d = new Date(); for (let i = 5; i >= 0; i--) { let y = d.getFullYear(), mo = d.getMonth() - i; while (mo < 0) { mo += 12; y--; } months.push(`${y}-${String(mo + 1).padStart(2, '0')}`); } }
  const since = months[0] + '-01';
  const ser = (sql, ...a) => { const o = {}; for (const r of db.prepare(sql).all(...a, since)) o[r.m] = Math.round((r.v || 0) * 100) / 100; return months.map(m => o[m] || 0); };
  const sle = (cond, neg) => ser(`SELECT substr(posting_date,1,7) m, ${neg ? '-' : ''}SUM(base_qty) v FROM sle WHERE ${cond} AND posting_date>=? GROUP BY m`);
  const prices = !!C.modules().prices, cur = (C.getSingle('company').currency || '');
  const out = { months, series: [], top: [], top_title: '', unit: 'base unit' };
  const mod = req.params.mod;
  if (mod === 'Inventory' && can('Item')) {
    out.series = [{ l: 'Stock In', c: '#00B050', data: sle("base_qty>0 AND voucher_type NOT IN ('Stock Transfer','Scrap Entry')") }, { l: 'Stock Out', c: '#2787df', data: sle("base_qty<0 AND voucher_type NOT IN ('Stock Transfer','Scrap Entry')", 1) }];
    out.top_title = prices ? 'Top 5 items by stock value' : 'Top 5 items by quantity';
    out.top = db.prepare(`SELECT s.item k, i.item_name n, SUM(s.base_qty) q, SUM(s.base_qty*s.rate) v, i.stock_uom u FROM sle s JOIN ${T('Item')} i ON i.name=s.item GROUP BY s.item HAVING q>0.0001 ORDER BY ${prices ? 'v' : 'q'} DESC LIMIT 5`).all()
      .map(r => ({ item: 1, k: r.k, n: r.n, v: prices ? r.v : r.q, u: prices ? cur : r.u, h: '#/form/Item/' + encodeURIComponent(r.k) }));
  } else if (mod === 'Purchase' && can('Purchase Receipt')) {
    out.series = [{ l: 'Received', c: '#2787df', data: sle("voucher_type='Purchase Receipt'") }];
    out.top_title = 'Top 5 vendors (last 6 months)';
    out.top = db.prepare(`SELECT p.vendor k, COUNT(DISTINCT p.name) c, SUM(s.base_qty) q FROM ${T('Purchase Receipt')} p JOIN sle s ON s.voucher_type='Purchase Receipt' AND s.voucher_no=p.name WHERE p.docstatus=1 AND p.posting_date>=? GROUP BY p.vendor ORDER BY q DESC LIMIT 5`).all(since)
      .map(r => ({ k: r.k, n: r.c + ' receipts', v: r.q, u: 'base', h: '#/list/Purchase%20Receipt?vendor=' + encodeURIComponent(r.k) }));
  } else if (mod === 'Manufacturing' && can('Production Order')) {
    out.series = [{ l: 'Produced', c: '#00B050', data: ser(`SELECT substr(posting_date,1,7) m, SUM(total_output) v FROM ${T('Production Order')} WHERE docstatus=1 AND posting_date>=? GROUP BY m`) },
      { l: 'Scrap', c: '#d7353d', data: ser(`SELECT substr(posting_date,1,7) m, SUM(scrap_qty) v FROM ${T('Production Order')} WHERE docstatus=1 AND posting_date>=? GROUP BY m`) }];
    out.top_title = 'Top 5 products made (6 months)';
    out.top = db.prepare(`SELECT s.item k, i.item_name n, SUM(s.base_qty) q, i.stock_uom u FROM sle s JOIN ${T('Item')} i ON i.name=s.item WHERE s.voucher_type='Production Order' AND s.base_qty>0 AND i.item_type<>'Scrap / Recycle' AND s.posting_date>=? GROUP BY s.item ORDER BY q DESC LIMIT 5`).all(since)
      .map(r => ({ item: 1, k: r.k, n: r.n, v: r.q, u: r.u, h: '#/form/Item/' + encodeURIComponent(r.k) }));
  } else if (mod === 'Sales' && can('Delivery Order')) {
    out.series = [{ l: 'Delivered', c: '#6366f1', data: sle("voucher_type='Delivery Order'", 1) }];
    out.top_title = 'Top 5 customers (6 months)';
    out.top = db.prepare(`SELECT d.customer k, COUNT(DISTINCT d.name) c, -SUM(s.base_qty) q FROM ${T('Delivery Order')} d JOIN sle s ON s.voucher_type='Delivery Order' AND s.voucher_no=d.name WHERE d.docstatus=1 AND d.posting_date>=? GROUP BY d.customer ORDER BY q DESC LIMIT 5`).all(since)
      .map(r => ({ k: r.k, n: r.c + ' deliveries', v: r.q, u: 'base', h: '#/list/Delivery%20Order?customer=' + encodeURIComponent(r.k) }));
  } else if (mod === 'Fleet' && can('Fleet Expense')) {
    out.unit = cur;
    out.series = [{ l: 'Expenses', c: '#ef8412', data: ser(`SELECT substr(posting_date,1,7) m, SUM(amount) v FROM ${T('Fleet Expense')} WHERE docstatus=1 AND posting_date>=? GROUP BY m`) }];
    if (C.doctypeOn('Payroll')) out.series.push({ l: 'Payroll', c: '#0ea5e9', data: ser(`SELECT substr(posting_date,1,7) m, SUM(total_gross - total_deductions) v FROM ${T('Payroll')} WHERE docstatus=1 AND posting_date>=? GROUP BY m`) });
    if (C.doctypeOn('Driver Salary')) out.series.push({ l: 'Salaries', c: '#6366f1', data: ser(`SELECT substr(posting_date,1,7) m, SUM(net_pay) v FROM ${T('Driver Salary')} WHERE docstatus=1 AND posting_date>=? GROUP BY m`) });
    if (C.doctypeOn('Transport Payment')) out.series.push({ l: 'Vendor transport', c: '#16a9a5', data: ser(`SELECT substr(posting_date,1,7) m, SUM(amount) v FROM ${T('Transport Payment')} WHERE docstatus=1 AND posting_date>=? GROUP BY m`) });
    out.top_title = 'Top 5 vehicles by expense (6 months)';
    out.top = db.prepare(`SELECT fleet k, COUNT(*) c, SUM(amount) v FROM ${T('Fleet Expense')} WHERE docstatus=1 AND posting_date>=? GROUP BY fleet ORDER BY v DESC LIMIT 5`).all(since)
      .map(r => ({ k: r.k, n: r.c + ' bills', v: r.v, u: cur, h: '#/list/Fleet%20Expense?fleet=' + encodeURIComponent(r.k) }));
  }
  return out;
}));

/* ---------- recycle bin: deleted records can be restored; permanent removal needs the installation key ---------- */
app.get('/api/recycle', wrap(req => { adminOnly(req.user); return C.recycleList(); }));
app.get('/api/recycle/:id', wrap(req => { adminOnly(req.user); const r = C.db.prepare('SELECT * FROM recycle WHERE id=?').get(+req.params.id); if (!r) throw new C.UserError('Not found', 404); return Object.assign(r, { data: JSON.parse(r.data) }); }));
app.post('/api/recycle/:id/restore', wrap(req => C.recycleRestore(req.user, +req.params.id)));
app.post('/api/recycle/:id/purge', wrap(req => {
  adminOnly(req.user);
  if (!installKeyOk((req.body || {}).key)) throw new C.UserError('Installation key is not valid for this machine (' + machineId() + ')', 403);
  return C.recyclePurge(req.user, +req.params.id);
}));
app.get('/api/settings/mail', wrap(req => { adminOnly(req.user); const e = coEmail(); return { company_email: e, gmail: GMAIL_RE.test(e), service: !!RELAY }; }));
app.post('/api/settings/mail/test', wrap(async req => { adminOnly(req.user); const e = coEmail(); if (!e) throw new C.UserError('Save the company Gmail first (Settings › Company)'); await sendMail(e, 'test'); C.audit(req.user, 'Test e-mail sent', 'Settings', e); return { ok: 1, to: e }; }));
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
app.get('/api/doc/:dt', wrap(req => C.list(req.user, req.params.dt, { search: req.query.search, limit: req.query.limit, offset: req.query.offset, filters: req.query.filters ? JSON.parse(req.query.filters) : null, sort: req.query.sort })));
app.get('/api/doc/:dt/:name', wrap(req => {
  C.can(req.user, req.params.dt, 'read');
  const d = C.getDoc(req.params.dt, req.params.name); C.checkOwn(req.user, req.params.dt, d); return d;
}));
app.post('/api/doc/:dt', wrap(req => C.save(req.user, req.params.dt, req.body)));
app.put('/api/doc/:dt/:name', wrap(req => C.save(req.user, req.params.dt, req.body, req.params.name)));
app.post('/api/doc/:dt/:name/submit', wrap(req => C.submit(req.user, req.params.dt, req.params.name)));
app.post('/api/doc/:dt/:name/cancel', wrap(req => C.cancel(req.user, req.params.dt, req.params.name)));
app.post('/api/doc/:dt/:name/amend', wrap(req => C.amend(req.user, req.params.dt, req.params.name)));
app.post('/api/doc/:dt/:name/edit', wrap(req => {
  const p = req.user.perms[req.params.dt] || {}, why = (req.body || {}).reason;
  // authorised (may cancel) → opens the same document; anyone else → request goes to an authorised user
  if (req.user.is_admin || p.cancel) return C.editSubmitted(req.user, req.params.dt, req.params.name, why);
  if (!(p.write || p.submit || p.create)) throw new C.UserError('Not permitted', 403);
  return C.requestEdit(req.user, req.params.dt, req.params.name, why);
}));
app.get('/api/edit-requests', wrap(req => C.editRequests(req.user)));
app.post('/api/edit-requests/:id/:act', wrap(req => C.decideEdit(req.user, +req.params.id, req.params.act === 'approve', (req.body || {}).note)));
app.get('/api/next-code', wrap(req => ({ code: C.nextItemCode(req.query.type) })));
app.delete('/api/doc/:dt/:name', wrap(req => C.remove(req.user, req.params.dt, req.params.name)));
app.get('/api/link/:dt', wrap(req => C.linkSearch(req.params.dt, req.query.q, req.query.item, req.query.profile)));
app.get('/api/value/:dt/:name', wrap(req => {
  const m = C.META[req.params.dt]; if (!m || m.child) throw new C.UserError('bad', 400);
  const d = C.getDoc(req.params.dt, req.params.name);
  if (req.params.dt === 'User') return { name: d.name };
  return d;
}));
app.get('/api/stock', wrap(req => {
  const base = C.value('Item', req.query.item, 'stock_uom'), uom = req.query.uom || base;
  const tot = C.db.prepare('SELECT COALESCE(SUM(base_qty),0) b FROM sle WHERE item=? AND warehouse=?').get(req.query.item, req.query.warehouse).b;
  return { qty: C.balance(req.query.item, req.query.warehouse, uom), total_base: Math.round(tot * 1000) / 1000, base_uom: base, packages: !!C.value('Item', req.query.item, 'track_packages') };
}));
app.post('/api/delivery/:name/status', wrap(req => C.setDeliveryStatus(req.user, req.params.name, (req.body || {}).status, (req.body || {}).receiver)));
app.get('/api/dashboard', wrap(req => {
  const u = req.user, db = C.db, T = C.tbl, out = {};
  const can = dt => u.perms[dt] && u.perms[dt].read && !u.perms[dt].own;
  const v = (sql, ...a) => db.prepare(sql).get(...a).v || 0;
  const d = new Date(); const m0 = C.today().slice(0, 7) + '-01';
  const p = new Date(d.getFullYear(), d.getMonth() - 1, 1); const pm0 = `${p.getFullYear()}-${String(p.getMonth() + 1).padStart(2, '0')}-01`;
  const pEnd = new Date(Date.UTC(d.getFullYear(), d.getMonth(), 0)).toISOString().slice(0, 10);
  const M = C.modules(); const prices = !!M.prices;
  out.mods = M; out.prices = prices;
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
    out.stock = { fg: C.r2(g('Finished Good').q || 0), rm: C.r2(g('Raw Material').q || 0), scrap: C.r2((g('Recycle').q || 0) + (g('Scrap').q || 0) + (g('Scrap / Recycle').q || 0)),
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
  // series follow the modules that are on (each one independent)
  if (M.purchase) add('rec', 'Received', '#2787df', can('Purchase Receipt') && sleSer("voucher_type='Purchase Receipt'", ''));
  if (M.manufacturing) add('prod', 'Produced', '#00B050', ser(can('Production Order'), `SELECT substr(posting_date,1,7) m, SUM(total_output) v FROM ${T('Production Order')} WHERE docstatus=1 AND posting_date>=? GROUP BY m`));
  if (M.delivery) add('del', 'Delivered', '#6366f1', can('Delivery Order') && sleSer("voucher_type='Delivery Order'", '-'));
  if (!series.length) {
    add('in', 'Stock In', '#00B050', sleSer("base_qty>0 AND voucher_type<>'Stock Transfer'", ''));
    add('out', 'Stock Out', '#6366f1', sleSer("base_qty<0 AND voucher_type<>'Stock Transfer'", '-'));
  }
  const se = M.fleet ? ser(can('Fleet Expense'), `SELECT substr(posting_date,1,7) m, SUM(amount) v FROM ${T('Fleet Expense')} WHERE docstatus=1 AND posting_date>=? GROUP BY m`) : null;
  out.chart = { months, title: series.map(x => x.l).join(series.length > 2 ? ' · ' : ' vs '), series, expense: se && months.map(m => se[m] || 0) };
  // things waiting for someone (trip came back but its rent / expense was not verified, installments due …)
  const alerts = [];
  if (M.fleet && can('Delivery Order') && can('Fleet Income')) {
    const n = v(`SELECT COUNT(DISTINCT delivery_order) v FROM ${T('Fleet Income')} WHERE docstatus=0 AND delivery_order IN (SELECT name FROM ${T('Delivery Order')} WHERE docstatus=1 AND delivery_status IN ('Dispatched','Delivered'))`);
    if (n) alerts.push({ k: 'warn', t: `${n} delivery trip${n > 1 ? 's are' : ' is'} out / back but the rent is not verified yet`, h: '#/list/Fleet%20Income' });
  }
  if (M.fleet && can('Fleet Expense')) { const n = v(`SELECT COUNT(*) v FROM ${T('Fleet Expense')} WHERE docstatus=0`); if (n) alerts.push({ k: 'info', t: `${n} fleet expense${n > 1 ? 's wait' : ' waits'} for approval`, h: '#/list/Fleet%20Expense' }); }
  if (M.delivery && can('Delivery Order')) { const n = v(`SELECT COUNT(*) v FROM ${T('Delivery Order')} WHERE docstatus=1 AND COALESCE(delivery_status,'Pending')='Pending' AND posting_date<?`, C.today()); if (n) alerts.push({ k: 'info', t: `${n} issued deliver${n > 1 ? 'ies are' : 'y is'} not dispatched from the store yet`, h: '#/list/Delivery%20Order' }); }
  if (M.fleet && can('Vehicle Asset')) {
    let due = 0; const soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    for (const a of db.prepare(`SELECT * FROM ${T('Vehicle Asset')} WHERE docstatus=1 AND COALESCE(financed_amount,0)>0`).all()) due += C.loanSchedule(a).filter(x => !x.paid && x.due <= soon).length;
    if (due) alerts.push({ k: 'warn', t: `${due} vehicle installment${due > 1 ? 's are' : ' is'} due (next 7 days or late)`, h: '#/list/Vehicle%20Asset' });
  }
  if (M.fleet && can('Payroll')) {
    if (u.is_admin || (u.perms.Payroll || {}).create) C.autoPayroll();
    const dr = db.prepare(`SELECT name, salary_month FROM ${T('Payroll')} WHERE docstatus=0 ORDER BY salary_month`).all();
    for (const x of dr) alerts.push({ k: 'warn', t: `Payroll of ${x.salary_month} is ready as draft (${x.name}) — check allowances / deductions and submit`, h: '#/form/Payroll/' + encodeURIComponent(x.name) });
    const o = db.prepare(`SELECT COALESCE(SUM(total_net),0) n FROM ${T('Payroll')} WHERE docstatus=1`).get().n, pd = db.prepare(`SELECT COALESCE(SUM(allocated_total),0) v FROM ${T('Payment')} WHERE docstatus=1 AND payment_type='Pay Driver Salary'`).get().v;
    if (o - pd > 0.5) alerts.push({ k: 'info', t: `Driver salaries payable: ${C.r2(o - pd).toLocaleString('en-US')} — pay with Payments › Pay Driver Salary`, h: '#/list/Payroll' });
  }
  out.alerts = alerts;
  if (M.fleet && can('Fleet Income')) {
    const o = C.openSql('Fleet Income');
    const due = C.r2(db.prepare(`SELECT COALESCE(SUM(${o.sql}),0) v FROM ${T('Fleet Income')} v WHERE v.docstatus=1`).get(...o.args).v), tot = C.r2(v(`SELECT COALESCE(SUM(amount),0) v FROM ${T('Fleet Income')} WHERE docstatus=1`));
    out.rent = { received: C.r2(tot - due), pending: due,
      draft: C.r2(v(`SELECT COALESCE(SUM(amount),0) v FROM ${T('Fleet Income')} WHERE docstatus=0`)) };
    out.top_due = db.prepare(`SELECT customer c, SUM(x) v, SUM(CASE WHEN x>0.004 THEN 1 ELSE 0 END) n FROM (SELECT v.customer, ${o.sql} x FROM ${T('Fleet Income')} v WHERE v.docstatus=1 AND v.customer IS NOT NULL) GROUP BY customer HAVING v>0.004 ORDER BY v DESC LIMIT 5`).all(...o.args).map(x => ({ c: x.c, v: C.r2(x.v), n: x.n }));
  }
  if (M.delivery && can('Delivery Order')) out.last_do = db.prepare(`SELECT name, posting_date, customer, fleet, delivery_status ds, docstatus FROM ${T('Delivery Order')} WHERE docstatus<2 ORDER BY posting_date DESC, modified DESC LIMIT 5`).all().map(x => Object.assign({}, x));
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
app.put('/api/settings/company', wrap(req => { adminOnly(req.user); if ((req.body || {}).email && !GMAIL_RE.test(String(req.body.email).trim())) throw new C.UserError('Company e-mail must be a Gmail address (…@gmail.com); password reset codes are sent to it'); const v = Object.assign(C.getSingle('company'), req.body); C.setSingle('company', v); return v; }));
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
app.get('/api/history/:dt/:name', wrap(req => {
  const p = req.user.perms[req.params.dt] || {};
  if (!(req.user.is_admin || p.cancel)) return [];
  return C.db.prepare('SELECT ts, user, action FROM audit WHERE doctype=? AND docname=? ORDER BY id DESC LIMIT 200').all(req.params.dt, req.params.name);
}));
app.get('/api/open-entries', wrap(req => {
  if (!req.user.is_admin && !(req.user.perms.Payment || {}).read) throw new C.UserError('Not permitted', 403);
  if (req.query.kind === 'Payroll') return { entries: C.openEntries('Payroll', req.query.party, req.query.skip), advance: 0 };
  const k = req.query.kind === 'Vendor' ? 'Vendor' : req.query.kind === 'Driver' ? 'Driver' : 'Customer';
  return { entries: C.openEntries(k, req.query.party, req.query.skip), advance: k === 'Driver' ? C.driverAdvance(req.query.party, req.query.skip) : C.advanceBalance(k, req.query.party, req.query.skip) };
}));
app.get('/api/item-names', wrap(req => { const out = {}; for (const c of String(req.query.codes || '').split('\n').filter(Boolean).slice(0, 300)) { const n = C.value('Item', c, 'item_name'); if (n) out[c] = n; } return out; }));
app.get('/api/driver-advance', wrap(req => ({ advance: C.driverAdvance(req.query.driver, '', req.query.skip), salary: +C.value('Driver', req.query.driver, 'monthly_salary') || 0, fleet: C.value('Driver', req.query.driver, 'default_fleet') || '' })));
app.get('/api/payroll-drivers', wrap(req => {
  const T = C.tbl;
  return C.db.prepare(`SELECT name driver, COALESCE(default_fleet, (SELECT f.name FROM ${T('Fleet')} f WHERE f.default_driver=${T('Driver')}.name LIMIT 1)) fleet, monthly_salary basic FROM ${T('Driver')} WHERE COALESCE(status,'Active')='Active' AND COALESCE(monthly_salary,0)>0 ORDER BY name`).all().map(x => Object.assign({}, x, { advance: C.driverAdvance(x.driver, '', req.query.skip) }));
}));
app.get('/api/party/:dt/:name', wrap(req => { if (!req.user.is_admin && !(req.user.perms[req.params.dt] || {}).read) throw new C.UserError('Not permitted', 403); return C.partySummary(req.params.dt, req.params.name); }));
app.get('/api/asset/:name', wrap(req => { if (!req.user.is_admin && !(req.user.perms['Vehicle Asset'] || {}).read) throw new C.UserError('Not permitted', 403); return C.assetInfo(req.params.name, req.query.as_of); }));
app.get('/api/audit', wrap(req => { adminOnly(req.user); return C.db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 300').all(); }));

/* ---------- static UI ---------- */
app.use(require('compression')());
// cache key = version + content hash of the UI files, so a new build is never served from an old browser cache
const ASSET_V = VERSION + '-' + require('crypto').createHash('md5').update(['app.js', 'style.css'].map(f => { try { return fs.readFileSync(path.join(__dirname, 'public', f)); } catch (e) { return ''; } }).join('')).digest('hex').slice(0, 8);
const INDEX = () => fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8').replace(/\?v=[\w.-]+/g, '?v=' + ASSET_V);
app.get(['/', '/index.html', '/green', '/green/*'], (req, res) => res.set('Cache-Control', 'no-cache').type('html').send(INDEX()));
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
