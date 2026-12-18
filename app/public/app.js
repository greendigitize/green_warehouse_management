/* Green Warehouse Management web client  -  Green Digitize */
'use strict';
let ME = null;
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = encodeURIComponent;
const APP = () => $('#app');

/* ---------------- icons ---------------- */
const P = {
  box: '<path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>',
  cart: '<circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2 3h3l2.6 12.2a2 2 0 002 1.6h8.2a2 2 0 002-1.5L21.5 8H6"/>',
  factory: '<path d="M2 21V10l6 4V10l6 4V6l3-3h3v18z"/><path d="M6 17h2M11 17h2M16 17h2"/>',
  deliver: '<path d="M3 6h11v10H3z"/><path d="M14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  truck: '<path d="M1 5h13v11H1z"/><path d="M14 8h5l4 4v4h-9"/><circle cx="5.5" cy="18" r="2.2"/><circle cx="18.5" cy="18" r="2.2"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15v3M11 10v8M15 12v6M19 6v12"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  oil: '<path d="M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M17 14.5c3 0 5 1.6 5 4.5"/>',
  money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 10v4M18 10v4"/>',
  swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  tag: '<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  wh: '<path d="M2 21V8l10-5 10 5v13"/><path d="M6 21v-8h12v8M6 17h12"/>',
  recipe: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
  shield: '<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/>',
  cloud: '<path d="M7 18a5 5 0 01-.6-10A6 6 0 0118 9a4.5 4.5 0 01-.5 9z"/><path d="M12 11v6M9.5 13.5L12 11l2.5 2.5"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  net: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
const ic = (n, c) => `<svg viewBox="0 0 24 24" fill="none" stroke="${c || '#fff'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[n] || P.doc}</svg>`;

const MODS = [
  { k: 'Inventory', l: 'Inventory', c: '#1e8a57', i: 'box', dts: ['Item', 'Warehouse', 'Stock Transfer', 'Stock Adjustment', 'UoM', 'Item Group'] },
  { k: 'Purchase', l: 'Receiving', c: '#2874a6', i: 'cart', dts: ['Purchase Receipt', 'Vendor'] },
  { k: 'Manufacturing', l: 'Manufacturing', c: '#7d3c98', i: 'factory', dts: ['Production Order', 'BOM', 'Stock Transfer'] },
  { k: 'Sales', l: 'Delivery', c: '#d35400', i: 'deliver', dts: ['Delivery Order', 'Customer'] },
  { k: 'Fleet', l: 'Fleet', c: '#b03a2e', i: 'truck', dts: ['Fleet Expense', 'Fleet', 'Driver', 'Driver Salary', 'Driver Reimbursement', 'Hired Vehicle', 'Fleet Income', 'Partner Transaction', 'Partner', 'Expense Type', 'Customer'] },
  { k: 'Reports', l: 'Reports', c: '#117a8b', i: 'chart' },
  { k: 'Settings', l: 'Settings', c: '#566573', i: 'gear' },
];
const DTI = { Item: ['tag', '#1e8a57'], Warehouse: ['wh', '#239b56'], 'Stock Transfer': ['swap', '#16a085'], 'Stock Adjustment': ['list', '#52be80'], UoM: ['box', '#7dcea0'], 'Item Group': ['list', '#58d68d'],
  'Purchase Receipt': ['cart', '#2874a6'], Vendor: ['users', '#5dade2'], 'Production Order': ['factory', '#7d3c98'], BOM: ['recipe', '#a569bd'], 'Delivery Order': ['deliver', '#d35400'], Customer: ['users', '#eb984e'],
  'Fleet Expense': ['oil', '#b03a2e'], Fleet: ['truck', '#cb4335'], Driver: ['user', '#e74c3c'], 'Driver Reimbursement': ['money', '#a04000'], 'Fleet Income': ['money', '#1e8449'], 'Partner Transaction': ['money', '#6e2c00'],
  Partner: ['users', '#935116'], 'Expense Type': ['list', '#cd6155'], User: ['user', '#566573'], Role: ['shield', '#2c3e50'] };
const CATI = { Summary: 'chart', Item: 'tag', Warehouse: 'wh', Production: 'factory', Driver: 'user', Fleet: 'truck' };

/* ---------------- api ---------------- */
async function api(method, url, body) {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
  if (r.status === 401 && !url.includes('/api/login') && !url.includes('/api/recover')) { ME = null; renderLogin(); throw new Error('Please login'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('Error ' + r.status));
  return j;
}
function toast(msg, cls) { $('#toast').innerHTML = ''; const d = document.createElement('div'); d.className = cls || ''; d.textContent = msg; $('#toast').appendChild(d); setTimeout(() => d.remove(), cls === 'err' ? 6000 : 2800); }
const err = e => toast(e.message || String(e), 'err');
const go = h => { location.hash = h; };

/* ---------------- format ---------------- */
const cur = () => (ME && ME.company.currency) || '';
function fmt(v, t) {
  if (v === null || v === undefined || v === '') return '';
  if (t === 'currency') return (+v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (t === 'float') return (+v).toLocaleString('en-US', { maximumFractionDigits: 3 });
  if (t === 'int') return (+v).toLocaleString('en-US');
  if (t === 'check') return +v ? '✔' : '';
  if (t === 'date' && /^\d{4}-\d\d-\d\d$/.test(v)) { const [y, m, d] = v.split('-'); return `${d}-${m}-${y}`; }
  return String(v);
}
const meta = dt => ME.meta[dt];
const dn = dt => (ME.meta[dt] && ME.meta[dt].dname) || dt; // display name (e.g. Purchase Receipt -> Goods Receipt)
const perm = (dt, p) => ME.user.perms[dt] && ME.user.perms[dt][p] && !(ME.demo_mode && p !== 'read'); // demo is read-only
const fieldOf = (dt, f) => (meta(dt).fields.find(x => x.f === f) || { t: 'data', l: f === 'name' ? 'ID' : f === 'status' ? 'Status' : f });
const short = l => String(l || '').replace(/\s*\(.*\)/, '');
const sub = l => (String(l || '').match(/\((.*)\)/) || [, ''])[1];
const titleH = l => `${esc(short(l))}${sub(l) ? `<small class="h-sub">${esc(sub(l))}</small>` : ''}`;
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60e3).toISOString().slice(0, 10);

// module levels: Receiving / Delivery / Fleet move together; Manufacturing needs all of them; Inventory is the base
function modCascade(g, k, on) {
  const grp = ['purchase', 'delivery', 'fleet'];
  g('inventory').checked = true;
  if (k === 'manufacturing' && on) grp.forEach(x => g(x).checked = true);
  if (grp.includes(k)) { grp.forEach(x => g(x).checked = on); if (!on) g('manufacturing').checked = false; }
}
/* ---------------- shell: topbar + left sidebar (ERPNext style) + workpage ---------------- */
const SETTINGS_LINKS = () => (ME.user.is_admin ? [['company', 'Company'], ['modules', 'Modules On / Off'], ['users', 'Users & Roles'], ['templates', 'Print Templates (Excel)'], ['backup', 'Backup'], ['demo', 'Demo Data'], ['security', 'Security & Recovery Key'], ['reset', 'Reset Data'], ['audit', 'Audit Log']] : []).concat(ME.user.network ? [['network', 'Network: LAN + World Wide']] : []).concat(ME.user.is_admin ? [['updates', 'Updates']] : []).concat([['password', 'My Password']]);
let OPEN = null, CUR = null; // expanded head, active route key
function sideLinks(m) {
  if (m.k === 'Settings') return SETTINGS_LINKS().map(([k, l]) => ({ h: '#/settings/' + k, l, key: 'settings/' + k }));
  if (m.k === 'Reports') return ME.reports.map(r => ({ h: '#/report/' + r.name, l: r.label.replace(/\s*\(.*\)/, ''), key: 'report/' + r.name }));
  const out = m.dts.filter(d => meta(d) && perm(d, 'read') && !(m.k === 'Fleet' && d === 'Customer' && ME.modules.delivery)).map(d => ({ h: '#/list/' + enc(d), l: (meta(d).label || d).replace(/\s*\(.*\)/, ''), key: 'list/' + d }));
  return out;
}
function ensureShell() {
  if ($('#side')) return;
  const u = ME.user;
  APP().innerHTML = `<header class="top"><button class="hb" id="hb" aria-label="Menu">☰</button>
   <a class="brand" href="#/"><img src="/icon.svg" alt=""><span>Green Warehouse</span></a>
   <div class="aw"><input id="aw" placeholder="Search or type a command  (Ctrl + K)" autocomplete="off"><div class="dd" id="awd"></div></div>
   <div class="me" id="me"><div class="av">${esc((u.full_name || u.username)[0].toUpperCase())}</div><span class="nm">${esc(u.full_name)}</span>
   <div class="menu" id="menu"><a href="#/settings/password">Change Password</a>${u.network ? '<a href="#/settings/network">LAN / World Wide</a>' : ''}<a href="#" id="logout">Logout</a></div></div></header>
   <div class="body"><aside id="side"></aside><div class="scrim" id="scrim"></div><main id="page"></main></div>`;
  $('#me').onclick = e => { e.stopPropagation(); $('#menu').classList.toggle('open'); };
  document.addEventListener('click', () => { const m = $('#menu'); if (m) m.classList.remove('open'); });
  $('#logout').onclick = async e => { e.preventDefault(); await api('POST', '/api/logout'); ME = null; renderLogin(); };
  $('#hb').onclick = () => document.body.classList.toggle('side-open');
  $('#scrim').onclick = () => document.body.classList.remove('side-open');
  $('#side').onclick = e => {
    const h = e.target.closest('[data-head]');
    if (h) { e.preventDefault(); const k = h.dataset.head; if (OPEN === k) { OPEN = null; drawSide(); return; } OPEN = k; drawSide(); if (modOfKey(CUR) !== k) go('#/m/' + k); return; }
    if (e.target.closest('a')) document.body.classList.remove('side-open');
  };
  bindAwesome();
}
function modOfKey(key) {
  if (!key) return null;
  if (key === 'home') return null;
  if (key.startsWith('m/')) return key.slice(2);
  if (key.startsWith('settings/')) return 'Settings';
  const mods = MODS.filter(modVisible);
  const prefer = mods.find(m => m.k === OPEN && sideLinks(m).some(l => l.key === key));
  if (prefer) return prefer.k;
  const hit = mods.find(m => m.k !== 'Reports' && sideLinks(m).some(l => l.key === key));
  return hit ? hit.k : key.startsWith('report/') ? 'Reports' : null;
}
function drawSide() {
  const side = $('#side');
  if (!side.dataset.built) {
    side.innerHTML = `<a class="head" data-key="home" href="#/">${ic('home', 'currentColor')}<span>Home</span></a>` +
      MODS.filter(modVisible).map(m => `<div class="grp" data-grp="${m.k}"><a class="head" href="#/m/${m.k}" data-head="${m.k}">${ic(m.i, 'currentColor')}<span>${m.l}</span><i class="chev"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg></i></a>
       <div class="kw"><div class="kids">${sideLinks(m).map((l, i) => l.sep ? `<div class="ksep" style="--i:${i}">${l.sep}</div>` : `<a href="${l.h}" data-key="${esc(l.key)}" style="--i:${i}">${esc(l.l)}</a>`).join('')}</div></div></div>`).join('') +
      `<div class="side-foot">v${esc(ME.version)} · Green Digitize</div>`;
    side.dataset.built = 1;
  }
  const act = modOfKey(CUR);
  $$('.grp', side).forEach(g => g.classList.toggle('open', g.dataset.grp === OPEN));
  $$('.head', side).forEach(h => h.classList.toggle('on', h.dataset.key === 'home' ? CUR === 'home' : h.dataset.head === act));
  $$('.kids a', side).forEach(a => a.classList.toggle('on', a.dataset.key === CUR));
}
function hashKey() {
  const p = location.hash.replace(/^#\/?/, '').split('?')[0].split('/').map(decodeURIComponent);
  if (!p[0]) return 'home';
  if (p[0] === 'list' || p[0] === 'form') return 'list/' + p[1];
  return p[0] + '/' + (p[1] || '');
}
let LAST_VIEW = null;
function shell(crumbs, body, key) {
  ensureShell();
  CUR = key || hashKey();
  const mk = modOfKey(CUR); if (mk) OPEN = mk;
  drawSide();
  const sameView = location.hash === LAST_VIEW; const sy = window.scrollY;
  LAST_VIEW = location.hash;
  $('#page').innerHTML = `<div id="pg">${crumbs.length > 1 ? `<nav class="crumb">${crumbs.map(c => c[1] ? `<a href="${c[1]}">${esc(c[0])}</a>` : `<span>${esc(c[0])}</span>`).join('<i>/</i>')}</nav>` : ''}${body}</div>`;
  if (sameView) window.scrollTo(0, sy); else window.scrollTo(0, 0);
}
function bindAwesome() {
  const inp = $('#aw'), dd = $('#awd');
  const items = () => {
    const out = [];
    for (const [dt, m] of Object.entries(ME.meta)) if (!m.child && perm(dt, 'read')) {
      out.push({ l: (m.label || dt).replace(/\s*\(.*\)/, ''), s: 'List', h: '#/list/' + enc(dt) });
      if (perm(dt, 'create')) out.push({ l: 'New ' + dn(dt), s: 'Create', h: '#/form/' + enc(dt) + '/new' });
    }
    for (const r of ME.reports) out.push({ l: r.label.replace(/\s*\(.*\)/, ''), s: 'Report', h: '#/report/' + r.name });
    for (const [k, l] of SETTINGS_LINKS()) out.push({ l, s: 'Settings', h: '#/settings/' + k });
    return out;
  };
  let sel = 0, res = [];
  const draw = () => {
    const q = inp.value.trim().toLowerCase();
    res = q ? items().filter(x => x.l.toLowerCase().includes(q)).slice(0, 10) : [];
    if (q && /^[a-z]{2}-\d\d-\d+$/i.test(q)) for (const [dt, m] of Object.entries(ME.meta)) if (m.series && q.toUpperCase().startsWith(m.series) && perm(dt, 'read')) res.unshift({ l: 'Open ' + q.toUpperCase(), s: dt, h: `#/form/${enc(dt)}/${enc(q.toUpperCase())}` });
    sel = 0;
    dd.innerHTML = res.map((x, i) => `<div class="${i === sel ? 'on' : ''}" data-h="${x.h}">${esc(x.l)}<small>${esc(x.s)}</small></div>`).join('');
    dd.style.display = res.length ? 'block' : 'none';
  };
  inp.oninput = draw;
  inp.onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + res.length) % (res.length || 1); $$('div', dd).forEach((d, i) => d.classList.toggle('on', i === sel)); }
    if (e.key === 'Enter' && res[sel]) { go(res[sel].h); inp.value = ''; dd.style.display = 'none'; inp.blur(); }
    if (e.key === 'Escape') { inp.value = ''; dd.style.display = 'none'; inp.blur(); }
  };
  dd.onmousedown = e => { const d = e.target.closest('[data-h]'); if (d) { e.preventDefault(); go(d.dataset.h); inp.value = ''; dd.style.display = 'none'; inp.blur(); } };
  inp.onblur = () => setTimeout(() => dd.style.display = 'none', 150);
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); inp.focus(); } });
}
const MARQ = `<div class="marq"><div><span>ألا بذكر الله تطمئن القلوب</span>|<span>سبحان الله وبحمده سبحان الله العظيم</span>|<span>يا أيها الذين آمنوا صلوا عليه وسلموا تسليما</span>|<span>اللهم صل على محمد وعلى آل محمد</span></div></div>`;
const CREDIT = () => `<div class="credit"><span>greendigitize@gmail.com by HAFIZ SAQIB · v${esc(ME.version)}</span><span>Made with 💝 from Pakistan</span></div>`;

/* ---------------- login ---------------- */
function renderLogin() {
  APP().innerHTML = `<div class="login"><form class="lcard" id="lf"><img src="/icon.svg" width="44"><h1>Green Warehouse Management</h1><p>Inventory · Manufacturing · Fleet</p>
  <div class="fld"><label>Username</label><input class="inp" name="username" autocomplete="username" autofocus></div>
  <div class="fld"><label>Password</label><input class="inp" type="password" name="password" autocomplete="current-password"></div>
  <button class="btn p" style="width:100%;justify-content:center;padding:10px">Login</button></form></div>`;
  bindRecovery();
  $('#lf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    try { await api('POST', '/api/login', { username: f.get('username'), password: f.get('password') }); await boot(); } catch (x) { err(x); }
  };
}

/* ---------------- password recovery (login page: hold Shift+Ctrl+Alt and type 8187) ---------------- */
let RECBUF = '', RECT = 0, RECBOUND = false;
function bindRecovery() {
  if (RECBOUND) return; RECBOUND = true;
  document.addEventListener('keydown', e => {
    if (ME || !$('#lf')) return;
    if (!(e.ctrlKey && e.altKey && e.shiftKey)) { RECBUF = ''; return; }
    const d = (e.code || '').replace(/^(Digit|Numpad)/, '');
    if (!/^\d$/.test(d)) return;
    e.preventDefault();
    if (Date.now() - RECT > 3000) RECBUF = '';
    RECT = Date.now(); RECBUF = (RECBUF + d).slice(-4);
    if (RECBUF === '8187') { RECBUF = ''; openRecovery(); }
  });
}
function openRecovery() {
  if ($('#recm')) return;
  const m = document.createElement('div'); m.className = 'modal'; m.id = 'recm';
  m.innerHTML = `<form class="lcard" id="recf" style="max-width:400px" autocomplete="off"><h1 style="font-size:19px;margin-top:0">🔐 Password Recovery</h1>
    <p>Enter the Recovery Key. The admin finds it in Settings › Security, or on the server PC in <code>data\\recovery-key.txt</code>.</p>
    <div id="rs1"><div class="fld"><label>Recovery Key</label><input class="inp" id="rkey" placeholder="XXXXX-XXXXX-XXXXX-XXXXX" style="font-family:monospace;letter-spacing:1px"></div>
    <div style="display:flex;gap:8px"><button class="btn p" style="flex:1;justify-content:center">Verify Key</button><button type="button" class="btn" id="rcx">Cancel</button></div></div>
    <div id="rs2" style="display:none"><div class="fld"><label>User</label><select class="inp" id="ruser"></select></div>
    <div class="fld"><label>New Password</label><input class="inp" type="password" id="rnew" autocomplete="new-password"></div>
    <div class="fld"><label>Confirm Password</label><input class="inp" type="password" id="rcon" autocomplete="new-password"></div>
    <div style="display:flex;gap:8px"><button class="btn p" style="flex:1;justify-content:center">Reset Password</button><button type="button" class="btn" id="rcx2">Cancel</button></div></div></form>`;
  document.body.appendChild(m);
  let tok = null;
  const close = () => m.remove();
  $('#rcx').onclick = close; $('#rcx2').onclick = close;
  m.onclick = e => { if (e.target === m) close(); };
  $('#rkey').focus();
  $('#recf').onsubmit = async e => {
    e.preventDefault();
    try {
      if (!tok) {
        const r = await api('POST', '/api/recover/verify', { key: $('#rkey').value });
        tok = r.token; $('#ruser').innerHTML = r.users.map(u => `<option value="${esc(u.name)}">${esc(u.name)} · ${esc(u.full_name || '')}${u.is_admin ? ' (admin)' : ''}</option>`).join('');
        $('#rs1').style.display = 'none'; $('#rs2').style.display = ''; $('#rnew').focus(); toast('Key accepted', 'ok');
      } else {
        await api('POST', '/api/recover/reset', { token: tok, username: $('#ruser').value, new_password: $('#rnew').value, confirm: $('#rcon').value });
        toast('Password reset. Login with the new password.', 'ok'); close();
        const u = $('#lf [name=username]'); if (u) { u.value = $('#ruser') ? '' : ''; }
      }
    } catch (x) { err(x); }
  };
}

/* ---------------- home (KPI cards) ---------------- */
const MODKEY = { Purchase: 'purchase', Manufacturing: 'manufacturing', Sales: 'delivery', Fleet: 'fleet' };
function modVisible(m) {
  if (m.k === 'Reports') return ME.reports.length > 0;
  if (m.k === 'Settings') return true;
  if (MODKEY[m.k] && ME.modules && !+ME.modules[MODKEY[m.k]]) return false; // module level off → head hidden
  return m.dts.some(d => meta(d) && perm(d, 'read'));
}
const KIC = { prod: 'factory', del: 'deliver', exp: 'oil', stock: 'box' };
function kpiCard(k) {
  const pct = Math.max(0, Math.min(100, Math.abs(k.ring || 0)));
  const off = (113 * (1 - pct / 100)).toFixed(1);
  return `<a class="kpi" href="${k.h}"><div class="kt"><div class="kic">${ic(k.i, '#1f2937')}</div>
   <div class="ring"><svg viewBox="0 0 48 48"><circle r="18" cx="24" cy="24" stroke="#e5e7eb" stroke-width="3" fill="none"/><circle r="18" cx="24" cy="24" stroke="${k.c}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-dasharray="113" stroke-dashoffset="${off}" transform="rotate(-90 24 24)"/></svg><span>${esc(k.rl)}</span></div></div>
   <div class="kl">${esc(k.l)}</div><div class="kv"><b>${esc(k.v)}</b>${k.u ? `<em>${esc(k.u)}</em>` : ''}</div>
   <div class="kf"><span>${esc(k.f)}</span><b>${esc(k.fv)}</b></div><div class="notch" style="color:${k.c};background:${k.c}"></div></a>`;
}
function chartSvg(c, width, height) {
  const ser = c.series || [];
  if (!ser.length) return '';
  // drawn at the real pixel width so text never stretches
  const W = Math.max(300, Math.round(width || 640)), H = Math.max(190, Math.round(height || 220)), L = 46, B = 26, n = c.months.length;
  const mx = Math.max(1, ...ser.flatMap(x => x.data)); const nice = Math.pow(10, Math.floor(Math.log10(mx))); const top = Math.ceil(mx / nice) * nice;
  const gw = (W - L - 8) / n, bw = Math.min(22, (gw - 14) / ser.length);
  let g = '';
  for (let i = 0; i <= 4; i++) { const y = 8 + (H - B - 8) * i / 4; g += `<line x1="${L}" x2="${W - 4}" y1="${y}" y2="${y}" stroke="#f1f2f4"/><text x="${L - 8}" y="${y + 4}" text-anchor="end">${fmt(top * (1 - i / 4), 'float')}</text>`; }
  c.months.forEach((m, i) => {
    const x0 = L + gw * i + (gw - bw * ser.length - 4 * (ser.length - 1)) / 2;
    ser.forEach((s2, j) => { const v = s2.data[i]; const h = (H - B - 8) * v / top; g += `<rect x="${x0 + j * (bw + 4)}" y="${H - B - h}" width="${bw}" height="${Math.max(h, 0)}" rx="3" fill="${s2.c}"><title>${s2.l} ${m}: ${fmt(v, 'float')}</title></rect>`; });
    g += `<text x="${L + gw * i + gw / 2}" y="${H - 6}" text-anchor="middle">${new Date(m + '-01').toLocaleString('en', { month: 'short' })}</text>`;
  });
  const exp = c.expense ? c.expense.reduce((a, b) => a + b, 0) : null;
  return `<div class="panel chartp"><div class="panel-h"><div><b>${esc(c.title)}</b><small>Last 6 months · base unit</small></div><div class="legend">${ser.map(x => `<span><i style="background:${x.c}"></i>${x.l}</span>`).join('')}</div></div>
    <div class="chart-wrap${c.expense ? '' : ' solo'}"><div class="bx"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="bars">${g}</svg></div>
    ${c.expense ? `<div class="mini"><small>Fleet expenses · 6 months</small><b>${fmt(exp, 'currency')} <em>${esc(cur())}</em></b>${spark(c.expense)}<div class="mm">${c.months.map((m, i) => `<span>${new Date(m + '-01').toLocaleString('en', { month: 'short' })}<b>${fmt(c.expense[i], 'int')}</b></span>`).join('')}</div></div>` : ''}</div></div>`;
}
function spark(a) {
  const mx = Math.max(1, ...a), W = 220, H = 46;
  const pts = a.map((v, i) => `${(W * i / (a.length - 1)).toFixed(1)},${(H - 4 - (H - 8) * v / mx).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="spark"><polyline points="${pts}" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><polyline points="0,${H} ${pts} ${W},${H}" fill="rgba(245,158,11,.08)" stroke="none"/></svg>`;
}
// stock by warehouse (replaces the trial balance card; the trial balance stays in Reports)
function whPanel(rows, prices, st) {
  const TC = { 'Raw Material': '#3b82f6', Production: '#f59e0b', 'Finished Goods': '#10b981', 'Scrap / Recycle': '#ef4444' };
  const val = r => prices ? r.val : r.q;
  const top = rows.slice(0, 7), mx = Math.max(1, ...top.map(r => Math.abs(val(r))));
  return `<a class="panel tbpanel" href="#/report/warehouse_summary"><div class="panel-h"><div><b>Stock by Warehouse</b><small>${prices ? 'Stock value' : 'Quantity in base unit'} · today</small></div><span class="lnk" style="font-size:12.5px">Open ›</span></div>
   <div class="tbrows">${top.length ? top.map(r => `<div class="tbr"><span title="${esc(r.t)}">${esc(r.w)}</span><div class="tbb"><i style="width:${(Math.abs(val(r)) / mx * 100).toFixed(1)}%;background:${TC[r.t] || '#6366f1'}"></i></div><b>${fmt(val(r), prices ? 'currency' : 'float')}</b></div>`).join('') : '<div class="empty">No stock yet — it appears here after the first receipt or opening stock.</div>'}</div>
   <div class="tbk"><div><small>${prices ? 'Stock value' : 'Total quantity'}</small><b>${prices ? fmt(st.value, 'currency') : fmt(st.fg + st.rm + st.scrap, 'float')}</b></div><div><small>Re-order alerts</small><b class="${st.reorder ? 'neg' : ''}">${fmt(st.reorder, 'int')}</b></div><div><small>Warehouses</small><b>${st.warehouses}</b></div></div></a>`;
}
async function renderHome() {
  const u = ME.user;
  const quick = [['Purchase Receipt', 'cart'], ['Production Order', 'factory'], ['Delivery Order', 'deliver'], ['Fleet Expense', 'oil']].filter(([d]) => meta(d) && perm(d, 'create'));
  shell([['Home']], `${MARQ}<div class="ph"><div><h1>Assalam o Alaikum, ${esc(u.full_name)}</h1><p>${esc(ME.company.company_name)} · ${fmt(today(), 'date')}</p></div>
   <div class="acts">${quick.map(([d, i]) => `<a class="btn sm" href="#/form/${enc(d)}/new">${ic(i, 'currentColor')}${esc(dn(d))}</a>`).join('')}</div></div>
   <div id="demo-note"></div><div class="hgrid"><div id="chart"></div><div id="tbp"></div></div>
   <div class="kpis" id="kpis">${'<div class="kpi sk"></div>'.repeat(4)}</div>
   <div class="panel" id="recent"><div class="panel-h"><div><b>Recent Activity</b><small>Latest documents</small></div></div><div class="empty">Loading…</div></div>${CREDIT()}`, 'home');
  try {
    const d = await api('GET', '/api/dashboard');
    if (ME.user.is_admin) api('GET', '/api/update-check').then(u => { if (u.update) $('#demo-note').insertAdjacentHTML('afterbegin', `<div class="notice" style="border-left-color:#16a34a"><span>⬆ <b>New version ${esc(u.latest)}</b> is available (you have ${esc(u.current)}). Download, run setup on the same folder – data stays.</span><a class="btn sm p" href="${esc(u.url)}" target="_blank">Download update</a></div>`); }).catch(() => {});
    if (d.demo) $('#demo-note').innerHTML = d.demo.loaded
      ? `<div class="notice"><span>🧪 <b>Demo mode (read-only)</b> — company "${esc(d.demo.info.company || '')}". Explore every screen and report. To start real work remove the demo; setup then opens for your own company.</span><a class="btn sm" href="#/settings/demo">Remove demo</a></div>`
      : (!d.demo.total_transactions ? `<div class="notice"><span>👋 <b>New company.</b> Want to explore with sample data first? Choose the company and load demo data — remove it later from Settings.</span><a class="btn sm p" href="#/settings/demo">Load demo data</a></div>` : '');
    // two passes: lay the panel out, measure the free box, then draw the bars at exactly that pixel size (no stretched text)
    const drawChart = () => { const el = $('#chart'); if (!el || !d.chart) return; el.innerHTML = chartSvg(d.chart, 300, 190); const wr = $('#chart .chart-wrap'); if (!wr) return; const mi = $('#chart .mini'); const side = mi && mi.getBoundingClientRect().top < wr.getBoundingClientRect().top + 40 ? mi.getBoundingClientRect().width : 0; el.innerHTML = chartSvg(d.chart, wr.getBoundingClientRect().width - side - 16, Math.min(300, wr.getBoundingClientRect().height - 16)); };
    clearTimeout(window.__rc); window.onresize = () => { clearTimeout(window.__rc); window.__rc = setTimeout(drawChart, 150); };
    if (d.by_wh && d.stock) $('#tbp').innerHTML = whPanel(d.by_wh, d.prices, d.stock); else $('#tbp').remove();
    if (!d.chart || !d.chart.series.length) $('#chart').remove(); else drawChart(); // after the side panel is in place
    const chg = (a, b) => b ? Math.round((a - b) / b * 100) : (a ? 100 : 0);
    const sgn = n => (n > 0 ? '+' : '') + n + '%';
    const K = [], st = d.stock;
    const card = {
      prod: () => d.production && { i: 'factory', c: '#10b981', l: 'Production this month', v: fmt(d.production.cur, 'float'), u: 'base', ring: chg(d.production.cur, d.production.prev), rl: sgn(chg(d.production.cur, d.production.prev)), f: 'Scrap to recycle', fv: fmt(d.production.scrap, 'float'), h: '#/report/production' },
      rec: () => d.receipts && { i: 'cart', c: '#3b82f6', l: 'Goods received this month', v: fmt(d.receipts.cur, 'int'), u: 'receipts', ring: chg(d.receipts.cur, d.receipts.prev), rl: sgn(chg(d.receipts.cur, d.receipts.prev)), f: 'Quantity received (base)', fv: fmt(d.receipts.qty, 'float'), h: '#/list/Purchase%20Receipt' },
      del: () => d.deliveries && { i: 'deliver', c: '#06b6d4', l: 'Deliveries this month', v: fmt(d.deliveries.cur, 'int'), u: 'trips', ring: chg(d.deliveries.cur, d.deliveries.prev), rl: sgn(chg(d.deliveries.cur, d.deliveries.prev)), f: 'Not delivered yet', fv: d.deliveries.pending, h: '#/list/Delivery%20Order' },
      exp: () => d.fleet_exp && { i: 'oil', c: '#f59e0b', l: 'Fleet expenses this month', v: fmt(d.fleet_exp.cur, 'currency'), u: cur(), ring: chg(d.fleet_exp.cur, d.fleet_exp.prev), rl: sgn(chg(d.fleet_exp.cur, d.fleet_exp.prev)), f: 'Waiting approval', fv: d.fleet_exp.pending, h: '#/report/fleet_expenses' },
      fg: () => st && (() => { const tot = st.fg + st.rm; const sh = tot ? Math.round(st.fg / tot * 100) : 0; return { i: 'box', c: '#6366f1', l: 'Finished goods stock', v: fmt(st.fg, 'float'), u: 'base', ring: sh, rl: sh + '%', f: 'Raw material stock', fv: fmt(st.rm, 'float'), h: '#/report/stock_balance' }; })(),
      stock: () => st && (d.prices
        ? { i: 'money', c: '#6366f1', l: 'Stock value', v: fmt(st.value, 'currency'), u: cur(), ring: st.total_items ? Math.round(st.in_stock / st.total_items * 100) : 0, rl: (st.total_items ? Math.round(st.in_stock / st.total_items * 100) : 0) + '%', f: 'Items in stock', fv: `${st.in_stock} / ${st.total_items}`, h: '#/report/stock_balance' }
        : { i: 'box', c: '#6366f1', l: 'Items in stock', v: fmt(st.in_stock, 'int'), u: 'of ' + st.total_items, ring: st.total_items ? Math.round(st.in_stock / st.total_items * 100) : 0, rl: (st.total_items ? Math.round(st.in_stock / st.total_items * 100) : 0) + '%', f: 'Total quantity (base)', fv: fmt(st.fg + st.rm + st.scrap, 'float'), h: '#/report/stock_balance' }),
      items: () => st && { i: 'box', c: '#10b981', l: 'Items in stock', v: fmt(st.in_stock, 'int'), u: 'of ' + st.total_items, ring: st.total_items ? Math.round(st.in_stock / st.total_items * 100) : 0, rl: (st.total_items ? Math.round(st.in_stock / st.total_items * 100) : 0) + '%', f: 'Total quantity (base)', fv: fmt(st.fg + st.rm + st.scrap, 'float'), h: '#/report/stock_balance' },
      reorder: () => st && { i: 'box', c: '#ef4444', l: 'Re-order alerts', v: fmt(st.reorder, 'int'), u: 'items', ring: st.in_stock ? Math.round(st.reorder / st.in_stock * 100) : 0, rl: (st.in_stock ? Math.round(st.reorder / st.in_stock * 100) : 0) + '%', f: 'Below re-order level', fv: st.reorder, h: '#/report/reorder' },
      tr: () => d.transfers && { i: 'box', c: '#f59e0b', l: 'Stock transfers this month', v: fmt(d.transfers.cur, 'int'), u: 'transfers', ring: chg(d.transfers.cur, d.transfers.prev), rl: sgn(chg(d.transfers.cur, d.transfers.prev)), f: 'Stock adjustments', fv: d.transfers.adjust, h: '#/list/Stock%20Transfer' },
    };
    // cards follow the module level: 1 Inventory · 2 Receiving + Delivery + Fleet · 3 Manufacturing
    const plan = { 1: d.prices ? ['stock', 'fg', 'reorder', 'tr'] : ['items', 'fg', 'reorder', 'tr'], 2: ['rec', 'del', 'exp', 'stock'], 3: ['prod', 'del', 'exp', 'fg'] }[d.level] || [];
    for (const k of plan) { const x = card[k](); if (x) K.push(x); }
    $('#kpis').innerHTML = K.map(kpiCard).join('');
    if (!K.length) $('#kpis').remove();
    const r = d.recent || [];
    $('#recent').innerHTML = `<div class="panel-h"><div><b>Recent Activity</b><small>Latest documents you can see</small></div></div>` + (r.length ? `<div class="tscroll flat"><table class="tbl resp"><thead><tr><th>Document</th><th>Type</th><th>Party / Fleet</th><th>Date</th><th>Status</th><th class="n">Value</th></tr></thead><tbody>
      ${r.map(x => `<tr class="click" data-h="#/form/${enc(x.doctype)}/${enc(x.name)}"><td data-l="Document" class="lnk">${esc(x.name)}</td><td data-l="Type">${esc(dn(x.doctype))}</td><td data-l="Party">${esc(x.party || '')}</td><td data-l="Date">${fmt(x.posting_date, 'date')}</td><td data-l="Status"><span class="badge ${esc(x.status)}">${esc(x.status)}</span></td><td data-l="Value" class="n">${x.value ? fmt(x.value, 'currency') : '—'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No activity yet.</div>');
    $$('#recent tr.click').forEach(tr => tr.onclick = () => go(tr.dataset.h));
  } catch (e) { const k = $('#kpis'); if (k) k.remove(); }
}
function shade(hex) { return hex; }

/* ---------------- module workspace ---------------- */
async function renderModule(k) {
  if (k === 'Reports') return renderReports();
  if (k === 'Settings') return go('#/settings/' + SETTINGS_LINKS()[0][0]);
  const m = MODS.find(x => x.k === k); if (!m) return go('#/');
  const dts = m.dts.filter(d => meta(d) && perm(d, 'read') && !(m.k === 'Fleet' && d === 'Customer' && ME.modules.delivery));
  const tx = dts.filter(d => meta(d).submittable), ms = dts.filter(d => !meta(d).submittable);
  const card = d => `<a class="sc" href="#/list/${enc(d)}"><span class="sci">${ic((DTI[d] || ['doc'])[0], '#374151')}</span><span class="sct"><b>${esc((meta(d).label || d).replace(/\s*\(.*\)/, ''))}</b><small data-c="${esc(d)}">&nbsp;</small></span>${perm(d, 'create') ? `<span class="scn" data-new="${esc(d)}" title="New">+</span>` : ''}</a>`;
  shell([['Home', '#/'], [m.l]], `<div class="ph"><div><h1>${m.l}</h1><p>Workspace</p></div></div>
   ${tx.length ? `<h2 class="sec">Transactions</h2><div class="scs">${tx.map(card).join('')}</div>` : ''}
   ${ms.length ? `<h2 class="sec">Masters &amp; Setup</h2><div class="scs">${ms.map(card).join('')}</div>` : ''}
`, 'm/' + k);
  $$('#pg [data-new]').forEach(b => b.onclick = e => { e.preventDefault(); go(`#/form/${enc(b.dataset.new)}/new`); });
  try {
    const c = await api('GET', '/api/counts?dts=' + enc(JSON.stringify(dts)));
    for (const [d, n] of Object.entries(c)) { const el = $(`#pg [data-c="${CSS.escape(d)}"]`); if (el) el.textContent = `${n.total} records${n.draft ? ` · ${n.draft} ${meta(d).approve ? 'pending' : 'draft'}` : ''}`; }
  } catch (e) {}
}

/* ---------------- list ---------------- */
async function renderList(dt, qs) {
  const m = meta(dt); if (!m) return go('#/');
  const st = { search: qs.get('search') || '', status: qs.get('status') || '', from_date: qs.get('from_date') || '', to_date: qs.get('to_date') || '', offset: +qs.get('offset') || 0 };
  const extra = {}; for (const [k, v] of qs) if (!(k in st)) extra[k] = v;
  const mod = MODS.find(x => x.k === m.module || (x.dts || []).includes(dt)) || MODS[0];
  const sts = m.submittable ? (m.approve ? ['Pending Approval', 'Approved', 'Cancelled'] : ['Draft', 'Submitted', 'Cancelled']) : [];
  shell([['Home', '#/'], [mod.l, '#/m/' + mod.k], [short(m.label || dt)]], `<div class="bar"><h1>${titleH(m.label || dt)}</h1>
   <input class="inp search" id="q" placeholder="Search…" value="${esc(st.search)}">
   ${sts.length ? `<select class="inp" id="st" style="width:auto"><option value="">All status</option>${sts.map(s => `<option ${s === st.status ? 'selected' : ''}>${s}</option>`).join('')}</select>` : ''}
   ${m.submittable ? `<input class="inp" type="date" id="fd" style="width:auto" value="${st.from_date}" title="From"><input class="inp" type="date" id="td" style="width:auto" value="${st.to_date}" title="To">` : ''}
   ${perm(dt, 'create') ? `<button class="btn p" id="new">+ New</button>` : ''}</div>
   ${Object.keys(extra).length ? `<div class="note">Filtered: ${Object.entries(extra).map(([k, v]) => `${esc(fieldOf(dt, k).l)} = <b>${esc(v)}</b>`).join(', ')} · <a href="#/list/${enc(dt)}">clear</a></div>` : ''}
   <div id="lst"><div class="empty">Loading…</div></div>`);
  const nav = () => { const p = new URLSearchParams(Object.assign({}, extra)); for (const [k, v] of Object.entries(st)) if (v) p.set(k, v); go(`#/list/${enc(dt)}?${p}`); };
  let t; $('#q').oninput = e => { clearTimeout(t); t = setTimeout(() => { st.search = e.target.value; st.offset = 0; nav(); }, 400); };
  if ($('#st')) $('#st').onchange = e => { st.status = e.target.value; st.offset = 0; nav(); };
  if ($('#fd')) { $('#fd').onchange = e => { st.from_date = e.target.value; nav(); }; $('#td').onchange = e => { st.to_date = e.target.value; nav(); }; }
  if ($('#new')) $('#new').onclick = () => go(`#/form/${enc(dt)}/new${Object.keys(extra).length ? '?' + new URLSearchParams(extra) : ''}`);
  const filters = Object.assign({}, extra, { status: st.status, from_date: st.from_date, to_date: st.to_date });
  try {
    const r = await api('GET', `/api/doc/${enc(dt)}?search=${enc(st.search)}&offset=${st.offset}&limit=50&filters=${enc(JSON.stringify(filters))}`);
    const cols = m.list.length ? m.list : ['name'];
    if (!r.rows.length) { $('#lst').innerHTML = `<div class="card empty">No records yet. ${perm(dt, 'create') ? `<a href="#/form/${enc(dt)}/new">Create the first one</a>` : ''}</div>`; return; }
    $('#lst').innerHTML = `<div class="tscroll"><table class="tbl resp"><thead><tr>${cols.map(c => { const f = fieldOf(dt, c); return `<th class="${['currency', 'float', 'int'].includes(f.t) ? 'n' : ''}">${esc(f.l.replace(/\s*\(.*\)/, ''))}</th>`; }).join('')}</tr></thead><tbody>
     ${r.rows.map(row => `<tr class="click" data-n="${esc(row.name)}">${cols.map(c => { const f = fieldOf(dt, c); const v = c === 'status' ? `<span class="badge ${esc(row.status)}">${esc(row.status)}</span>` : esc(fmt(row[c], f.t)); return `<td data-l="${esc(f.l.replace(/\s*\(.*\)/, ''))}" class="${['currency', 'float', 'int'].includes(f.t) ? 'n' : ''}">${v}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
     <div class="pager">${st.offset + 1}–${st.offset + r.rows.length} of ${r.total} ${st.offset ? '<button class="btn sm" id="pv">‹ Prev</button>' : ''}${st.offset + 50 < r.total ? '<button class="btn sm" id="nx">Next ›</button>' : ''}</div>`;
    $$('#lst tr.click').forEach(tr => tr.onclick = () => go(`#/form/${enc(dt)}/${enc(tr.dataset.n)}`));
    if ($('#pv')) $('#pv').onclick = () => { st.offset -= 50; nav(); };
    if ($('#nx')) $('#nx').onclick = () => { st.offset += 50; nav(); };
  } catch (e) { $('#lst').innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
}

/* ---------------- form ---------------- */
function TRANSPORT(charge) {
  const own = d => d.transport_type === 'Own Fleet', hire = d => d.transport_type === 'Hired Vehicle';
  return { fleet: own, driver: own, [charge]: own, start_odometer: own, end_odometer: own, hired_vehicle: hire, hire_driver: hire, hire_rent: hire };
}
const DEP = {
  'Partner Transaction': { basis: d => d.transaction_type === 'Withdrawal', percentage: d => d.transaction_type === 'Withdrawal' && d.basis === 'Percentage of Profit Share', from_date: d => d.transaction_type === 'Withdrawal' && d.basis === 'Percentage of Profit Share', to_date: d => d.transaction_type === 'Withdrawal' && d.basis === 'Percentage of Profit Share' },
  'Fleet Expense': { partner: d => d.paid_by === 'Partner' },
  'User': { warehouses: d => !+d.is_admin },
  'Purchase Receipt': TRANSPORT('trip_charge'),
  'Delivery Order': TRANSPORT('freight_charges'),
};
const RERENDER = new Set(['transaction_type', 'basis', 'paid_by', 'is_admin', 'transport_type']);
let F = null; // current form state

async function renderForm(dt, name, qs) {
  const m = meta(dt); if (!m) return go('#/');
  let doc;
  if (name === 'new') {
    doc = { docstatus: 0, __new: 1 };
    for (const f of m.fields) { if (f.t === 'table') doc[f.f] = []; else if (f.d !== undefined) doc[f.f] = f.d === '@today' ? today() : f.d; }
    for (const [k, v] of qs) doc[k] = v;
    for (const f of m.fields.filter(f => f.t === 'table')) if (!doc[f.f].length && dt !== 'Role' && dt !== 'User') doc[f.f].push({});
    if (dt === 'Fleet Expense' && ME.user.drivers.length === 1 && !doc.driver) { doc.driver = ME.user.drivers[0]; doc.paid_by = 'Driver (reimburse)'; }
  } else {
    try { doc = await api('GET', `/api/doc/${enc(dt)}/${enc(name)}`); } catch (e) { err(e); return go('#/list/' + enc(dt)); }
  }
  F = { dt, m, doc };
  drawForm();
}
function editable() { const { dt, doc } = F; return doc.docstatus == 0 && (doc.__new ? perm(dt, 'create') : perm(dt, 'write')); }
function drawForm() {
  const { dt, m, doc } = F;
  const mod = MODS.find(x => x.k === m.module || (x.dts || []).includes(dt)) || MODS[0];
  const ed = editable();
  const title = doc.__new ? `New ${dn(dt)}` : (doc.name + (m.title && doc[m.title] ? ' · ' + doc[m.title] : ''));
  const btns = [];
  if (ed && m.submittable && perm(dt, 'submit')) btns.push(`<button class="btn" data-a="save">Save Draft</button><button class="btn p" data-a="savesubmit">${m.approve ? '✔ Save & Approve' : '✔ Save & Submit'}</button>`);
  else if (ed) btns.push(`<button class="btn p" data-a="save">💾 Save</button>`);
  if (!doc.__new) btns.push(`<button class="btn" data-a="close">✕ Close</button>`);
  if (!doc.__new && m.submittable && doc.docstatus == 0 && perm(dt, 'submit') && !ed) btns.push(`<button class="btn p" data-a="submit">${m.approve ? '✔ Approve' : '✔ Submit'}</button>`);
  if (!doc.__new && doc.docstatus == 1 && perm(dt, 'cancel') && perm(dt, 'create')) btns.push(`<button class="btn p" data-a="edit">✎ Edit</button>`);
  if (!doc.__new && doc.docstatus == 1 && perm(dt, 'cancel')) btns.push(`<button class="btn d" data-a="cancel">✖ Cancel</button>`);
  if (!doc.__new && doc.docstatus == 2 && perm(dt, 'create')) btns.push(`<button class="btn w" data-a="amend">↻ Amend</button>`);
  if (!doc.__new && m.print) btns.push(`<button class="btn" data-a="print">🖨 Print / PDF</button>`);
  if (!doc.__new && doc.docstatus != 1 && perm(dt, 'delete')) btns.push(`<button class="btn d" data-a="delete">🗑</button>`);
  if (!doc.__new && perm(dt, 'create')) btns.push(`<button class="btn" data-a="dup" title="Duplicate">⧉ Copy</button>`);
  const dep = DEP[dt] || {};
  const flds = m.fields.filter(f => !dep[f.f] || dep[f.f](doc));
  const body = flds.map(f => fieldHtml(f, doc, ed && !(f.f === m.key && !doc.__new && dt === 'User' && doc.name === 'admin'))).join('');
  shell([['Home', '#/'], [mod.l, '#/m/' + mod.k], [short(m.label || dt), '#/list/' + enc(dt)], [doc.__new ? 'New' : doc.name]],
    `<div class="bar"><h1>${esc(title)} ${m.submittable || !doc.__new ? `<span class="badge ${esc(doc.status || 'Draft')}">${esc(doc.__new ? (m.approve ? 'Pending Approval' : m.submittable ? 'Draft' : 'New') : doc.status)}</span>` : ''}</h1>${btns.join('')}</div>
    ${hint()}<div class="card"><div class="grid">${body}</div>
    ${!doc.__new ? `<div class="meta">Created by ${esc(doc.owner)} · ${esc(doc.created)} · Last modified ${esc(doc.modified)}</div>` : ''}</div>`);
  bindForm();
}
function hint() {
  const { dt, doc } = F;
  const h = {
    'Production Order': 'Select a Recipe (BOM) + Planned Output → raw materials and the scrap rule are filled. <b>Save</b> calculates Scrap Qty (% of raw input or fixed) and Expected Finished (planned output minus the scrap share). On Submit the scrap goes to the Scrap / Recycle warehouse. From there it is used again in a BOM, sold with a Delivery Order, or sent back to a raw store with a Stock Transfer (Recycle back to Raw Store).',
    BOM: 'Batch Output = finished quantity of one batch (e.g. 1000 Meter). Raw rows = what one batch consumes. Scrap: <b>Percentage</b> of the raw input (e.g. 12%) or <b>Fixed Qty</b>; it goes to the Scrap / Recycle warehouse and the finished output is reduced by the same share. Add the scrap item as a raw row to reuse recycled scrap.',
    'Purchase Receipt': 'Transport: <b>Vendor Delivered</b> (no cost), <b>Own Fleet</b> (vehicle + driver + trip charge for this round, goes to that fleet\'s income), or <b>Hired Vehicle</b> (outside vehicle + rent paid for this round, goes to Hired Transport Rent).',
    'Delivery Order': 'Transport: <b>Own Fleet</b> (vehicle + driver + freight / rent received for this round), <b>Hired Vehicle</b> (outside vehicle + rent paid) or <b>Customer Pickup</b>. Scrap can also be sold from the Scrap / Recycle warehouse.',
    'Driver Salary': 'One voucher per driver per month. Net Paid = Basic + Allowances − Deductions. The salary is charged to the selected fleet (Fleet Profit & Loss, partner shares).',
    'Fleet Expense': 'Driver or staff enters the bill with photo → manager clicks <b>Approve</b>. If "Paid By = Driver", the amount becomes payable to the driver (Driver Reimbursement).',
    'Partner Transaction': 'Withdrawal can be a fixed amount, or a percentage of the partner\'s profit share for a period (Fleet income − Fleet expenses) × Equity % × %.',
    Item: 'Base Unit = smallest stock unit (kg for yarn, Meter for fabric). Add packages below with how many base units each holds: Bag 50kg = 50, Roll 100m = 100, Bale 500m = 500. Tick "Track stock by package" for finished goods.',
    Fleet: 'Add partners with equity %. The total must be 100%. Expenses, freight income and withdrawals are calculated per partner in Reports › Partner Equity.',
    Role: 'Tick what this role can do per document. "Only Own Records" = user sees only records he created (or of his Driver).',
  }[dt];
  return h && doc.docstatus == 0 ? `<div class="note">${h}</div>` : '';
}
function fieldHtml(f, doc, ed, child) {
  const v = doc[f.f];
  const lbl = child ? '' : `<label>${esc(short(f.l))}${f.req ? ' <i>*</i>' : ''}${sub(f.l) ? `<small>${esc(sub(f.l))}</small>` : ''}</label>`;
  const ro = !ed || f.ro;
  const a = `data-f="${f.f}"`;
  let w;
  switch (f.t) {
    case 'table': return `<div class="fld full">${lbl}${tableHtml(f, doc[f.f] || [], ed)}</div>`;
    case 'text': w = `<textarea class="inp" rows="2" ${a} ${ro ? 'readonly' : ''}>${esc(v)}</textarea>`; break;
    case 'check': return `<div class="fld chk"><input type="checkbox" ${a} ${+v ? 'checked' : ''} ${ro ? 'disabled' : ''}><span>${esc(f.l)}</span></div>`;
    case 'select': w = `<select class="inp" ${a} ${ro ? 'disabled' : ''}>${(f.req ? '' : '<option></option>') + f.opts.split('\n').filter(Boolean).map(o => `<option ${o == v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`; break;
    case 'link': w = `<div class="link${ro ? '' : ' has-caret'}"><input class="inp" ${a} data-link="${esc(f.o)}" value="${esc(v)}" ${ro ? 'readonly' : ''} autocomplete="off" placeholder="${ro ? '' : 'Select…'}"><div class="dd"></div>${ro ? '' : '<span class="caret" data-caret="1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></span>'}</div>`; if (ro && v && meta(f.o) && !child) w = `<div class="link"><input class="inp" readonly value="${esc(v)}" ${a} style="cursor:pointer;color:var(--g2)" data-open="${esc(f.o)}"></div>`; break;
    case 'image': {
      const isPdf = /\.pdf$/i.test(v || '');
      w = `<div class="img">${v ? (isPdf ? `<a href="${esc(v)}" target="_blank">📄 View PDF</a>` : `<img src="${esc(v)}" data-zoom="${esc(v)}">`) : '<span style="color:var(--mu)">No file</span>'}
        ${!ro ? `<label class="btn sm">📷 Upload / Camera<input type="file" accept="image/*,application/pdf" ${a} data-up="1" hidden></label>${v ? `<button class="btn sm d" data-clear="${f.f}">Remove</button>` : ''}` : ''}</div>`; break;
    }
    case 'password': w = `<input class="inp" type="password" ${a} autocomplete="new-password" placeholder="${doc.__new ? '' : 'leave empty to keep current'}" ${ro ? 'readonly' : ''}>`; break;
    case 'date': w = `<input class="inp" type="date" ${a} value="${esc(v)}" ${ro ? 'readonly' : ''}>`; break;
    case 'int': case 'float': case 'currency': w = `<input class="inp" type="number" step="any" inputmode="decimal" ${a} value="${v == null ? '' : esc(v)}" ${ro ? 'readonly' : ''}>`; break;
    default: w = `<input class="inp" ${a} value="${esc(v)}" ${ro ? 'readonly' : ''}>`;
  }
  return child ? w : `<div class="fld ${f.t === 'text' ? 'full' : ''}">${lbl}${w}</div>`;
}
function stockCol(cm) { return cm.fields.find(x => x.f === 's_warehouse') ? 's_warehouse' : (cm.fields.find(x => x.f === 'warehouse') && F.dt !== 'Purchase Receipt' && F.dt !== 'Stock Adjustment' ? 'warehouse' : null); }
function tableHtml(f, rows, ed) {
  const cm = meta(f.o); const sc = stockCol(cm);
  const ths = cm.fields.map(c => `<th class="${['currency', 'float', 'int'].includes(c.t) ? 'n' : ''}" title="${esc(c.l)}">${esc(short(c.l))}${c.req ? ' <i style="color:var(--red)">*</i>' : ''}</th>`).join('');
  const trs = rows.map((r, i) => `<tr data-t="${f.f}" data-i="${i}"><td class="rn">${i + 1}</td>${cm.fields.map(c => `<td style="min-width:${c.t === 'link' ? 150 : c.t === 'check' ? 50 : 100}px">${fieldHtml(c, r, ed, true)}${sc && c.f === 'qty' ? `<span class="avl" data-avl="${i}"></span>` : ''}</td>`).join('')}${ed ? `<td class="x"><button class="btn sm d" data-del="${i}" title="Remove row">✕</button></td>` : ''}</tr>`).join('');
  return `<div class="child tscroll"><table class="tbl"><thead><tr><th class="rn">#</th>${ths}${ed ? '<th></th>' : ''}</tr></thead><tbody>${trs || `<tr><td colspan="99" class="empty" style="padding:14px">No rows</td></tr>`}</tbody></table></div>
   ${ed ? `<button class="btn sm" style="margin-top:8px" data-add="${f.f}">+ Add Row</button>` : ''}`;
}
function target(el) {
  const tr = el.closest('tr[data-t]');
  if (tr) return { obj: F.doc[tr.dataset.t][+tr.dataset.i], table: tr.dataset.t, idx: +tr.dataset.i, cm: meta(F.m.fields.find(x => x.f === tr.dataset.t).o) };
  return { obj: F.doc, cm: F.m };
}
function bindForm() {
  const page = $('#pg');
  page.addEventListener('input', e => {
    const el = e.target; if (!el.dataset.f || el.dataset.up) return;
    const { obj, cm } = target(el); const f = cm.fields.find(x => x.f === el.dataset.f);
    obj[el.dataset.f] = f && f.t === 'check' ? (el.checked ? 1 : 0) : el.value;
    if (el.dataset.link) linkSearch(el);
  });
  page.addEventListener('change', async e => {
    const el = e.target; if (!el.dataset.f) return;
    const t = target(el);
    if (el.dataset.up) return upload(el, t.obj);
    if (el.type === 'checkbox') t.obj[el.dataset.f] = el.checked ? 1 : 0;
    if (!el.dataset.link) await trigger(el.dataset.f, t);
  });
  page.addEventListener('click', async e => {
    const el = e.target.closest('[data-a],[data-add],[data-del],[data-zoom],[data-clear],[data-open]'); if (!el) return;
    if (el.dataset.open) return go(`#/form/${enc(el.dataset.open)}/${enc(el.value)}`);
    if (el.dataset.zoom) return zoom(el.dataset.zoom);
    if (el.dataset.clear) { F.doc[el.dataset.clear] = ''; return drawForm(); }
    if (el.dataset.add) { F.doc[el.dataset.add].push(defaultsRow(el.dataset.add)); return drawForm(); }
    if (el.dataset.del) { const tr = el.closest('tr'); F.doc[tr.dataset.t].splice(+tr.dataset.i, 1); return drawForm(); }
    action(el.dataset.a);
  });
  page.addEventListener('keydown', e => {
    if (e.target.dataset.link) {
      const dd = e.target.nextElementSibling; const items = $$('div', dd); let i = items.findIndex(x => x.classList.contains('on'));
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items.forEach(x => x.classList.remove('on')); i = e.key === 'ArrowDown' ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1); if (items[i]) items[i].classList.add('on'); }
      if (e.key === 'Enter' && i >= 0) { e.preventDefault(); items[i].dispatchEvent(new MouseEvent('mousedown')); }
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); if (editable()) action('save'); }
  });
  refreshAvail();
}
function defaultsRow(tf) {
  const r = {}; const d = F.doc;
  const cm = meta(F.m.fields.find(x => x.f === tf).o);
  if (d.default_warehouse && cm.fields.some(x => x.f === 'warehouse')) r.warehouse = d.default_warehouse;
  return r;
}
let lsT; const LCACHE = new Map();
function linkSearch(el, full) {
  clearTimeout(lsT);
  const qv = full ? '' : el.value;
  lsT = setTimeout(async () => {
    const dd = el.nextElementSibling;
    try {
      const ck = el.dataset.link + '|' + qv; let rows = LCACHE.get(ck);
      if (!rows || Date.now() - rows.t > 30000) { rows = { t: Date.now(), r: await api('GET', `/api/link/${enc(el.dataset.link)}?q=${enc(qv)}`) }; LCACHE.set(ck, rows); }
      rows = rows.r;
      dd.innerHTML = rows.map(r => `<div data-v="${esc(r.name)}" class="${r.name === el.value ? 'on' : ''}"><span>${esc(r.name)}${r.title && r.title !== r.name ? ` <small>${esc(r.title)}</small>` : ''}</span>${r.stock !== undefined ? `<small class="${r.stock > 0 ? 'stk' : ''}">${fmt(r.stock, 'float')} ${esc(r.uom || '')}</small>` : ''}</div>`).join('') +
        (meta(el.dataset.link) && perm(el.dataset.link, 'create') ? `<div data-new="1" style="color:var(--g2)">+ Create new ${esc(el.dataset.link)}</div>` : '') || '<div style="color:var(--mu)">No match</div>';
      const rc = el.getBoundingClientRect();
      Object.assign(dd.style, { display: 'block', position: 'fixed', left: rc.left + 'px', top: (rc.bottom + 2) + 'px', width: Math.max(rc.width, 280) + 'px', right: 'auto' });
      if (rc.bottom + 270 > innerHeight && rc.top > 270) { dd.style.top = 'auto'; dd.style.bottom = (innerHeight - rc.top + 2) + 'px'; } else dd.style.bottom = 'auto';
      $$('div', dd).forEach(d => d.onmousedown = async ev => {
        ev.preventDefault();
        if (d.dataset.new) { window.open(`#/form/${enc(el.dataset.link)}/new`, '_blank'); return; }
        const t = target(el); t.obj[el.dataset.f] = d.dataset.v; el.value = d.dataset.v; dd.style.display = 'none';
        await trigger(el.dataset.f, t);
      });
    } catch (e) {}
  }, 120);
}
async function trigger(f, t) {
  const d = F.doc, dt = F.dt;
  if (dt === '__report') { if (F.onLink) F.onLink(); return; }
  try {
    if (t.table) {
      const r = t.obj;
      if (f === 'item' && r.item) {
        const it = await api('GET', `/api/value/Item/${enc(r.item)}`);
        if (t.cm.fields.some(x => x.f === 'uom')) r.uom = it.stock_uom;
        if (t.cm.fields.some(x => x.f === 'rate') && !r.rate && it.standard_rate) r.rate = it.standard_rate;
        if (dt === 'Production Order' && t.table === 'finished_items' && !r.uom && it.uoms && it.uoms[0]) r.uom = it.uoms[0].uom;
        return drawForm();
      }
      if (['qty', 'rate'].includes(f) && t.cm.fields.some(x => x.f === 'amount')) { r.amount = Math.round((+r.qty || 0) * (+r.rate || 0) * 100) / 100; const el = $(`tr[data-t="${t.table}"][data-i="${t.idx}"] [data-f="amount"]`); if (el) el.value = r.amount; }
      if (['qty', 'uom', 'item', 'warehouse', 's_warehouse'].includes(f)) refreshAvail();
      if (['uom', 'warehouse', 's_warehouse', 't_warehouse'].includes(f)) return;
      return;
    }
    if (f === 'fleet' && d.fleet && ('driver' in d || F.m.fields.some(x => x.f === 'driver')) && !d.driver) {
      const fl = await api('GET', `/api/value/Fleet/${enc(d.fleet)}`); if (fl.default_driver) { d.driver = fl.default_driver; return drawForm(); }
    }
    if (f === 'driver' && d.driver && F.m.fields.some(x => x.f === 'fleet') && !d.fleet) {
      const dr = await api('GET', `/api/value/Driver/${enc(d.driver)}`); if (dr.default_fleet) { d.fleet = dr.default_fleet; return drawForm(); }
    }
    if (dt === 'Driver Salary' && f === 'driver' && d.driver) {
      const dr = await api('GET', `/api/value/Driver/${enc(d.driver)}`); if (dr.monthly_salary && !+d.basic) d.basic = dr.monthly_salary; if (dr.default_fleet && !d.fleet) d.fleet = dr.default_fleet; return drawForm();
    }
    if (f === 'default_warehouse' && d.default_warehouse) { for (const r of d.items || []) if (!r.warehouse) r.warehouse = d.default_warehouse; return drawForm(); }
    if (dt === 'Production Order' && (f === 'bom' || f === 'batch_qty') && d.bom) {
      const b = await api('GET', `/api/value/BOM/${enc(d.bom)}`);
      if (!+d.batch_qty) d.batch_qty = b.qty;
      const k = (+d.batch_qty || b.qty) / (b.qty || 1);
      const old = {}; for (const r of d.raw_items || []) old[r.item] = r.s_warehouse;
      d.raw_items = b.items.map(r => ({ item: r.item, qty: Math.round(r.qty * k * 1000) / 1000, uom: r.uom, s_warehouse: old[r.item] || '' }));
      if (!(d.finished_items || []).some(r => r.item)) d.finished_items = [{ item: b.item, qty: '', uom: '' }];
      for (const k of ['scrap_type', 'scrap_item', 'scrap_warehouse']) d[k] = b[k];
      d.scrap_value = b.scrap_type === 'Fixed Qty' ? Math.round((+b.scrap_value || 0) * k * 1000) / 1000 : b.scrap_value;
      return drawForm();
    }
    if (RERENDER.has(f)) drawForm();
  } catch (e) { err(e); }
}
let avT;
function refreshAvail() {
  clearTimeout(avT);
  avT = setTimeout(() => {
    for (const tf of F.m.fields.filter(x => x.t === 'table')) {
      const cm = meta(tf.o); const sc = stockCol(cm); if (!sc || F.doc.docstatus != 0) continue;
      (F.doc[tf.f] || []).forEach(async (r, i) => {
        const el = $(`tr[data-t="${tf.f}"][data-i="${i}"] [data-avl]`); if (!el) return;
        if (!r.item || !r[sc]) { el.textContent = ''; return; }
        try { const s = await api('GET', `/api/stock?item=${enc(r.item)}&warehouse=${enc(r[sc])}&uom=${enc(r.uom || '')}`); el.textContent = `Available: ${fmt(s.qty, 'float')} ${r.uom || ''}`; el.classList.toggle('low', s.qty < +r.qty); } catch (e) {}
      });
    }
  }, 250);
}
async function upload(el, obj) {
  const file = el.files[0]; if (!file) return;
  try {
    let data;
    if (file.type.startsWith('image/') && file.size > 400e3) data = await shrink(file);
    else data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
    const r = await api('POST', '/api/upload', { name: file.type.startsWith('image/') && data.startsWith('data:image/jpeg') ? 'photo.jpg' : file.name, data });
    obj[el.dataset.f] = r.url; toast('Uploaded', 'ok'); drawForm();
  } catch (e) { err(e); }
}
function shrink(file) {
  return new Promise((ok, no) => {
    const img = new Image(); img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height)); const c = document.createElement('canvas');
      c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.82));
    }; img.onerror = no; img.src = URL.createObjectURL(file);
  });
}
function zoom(src) { const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = `<div class="card"><img src="${esc(src)}"></div>`; d.onclick = () => d.remove(); document.body.appendChild(d); }
const HIST = [];
window.addEventListener('hashchange', () => { const h = location.hash || '#/'; if (HIST[HIST.length - 1] !== h) HIST.push(h); if (HIST.length > 50) HIST.shift(); });
// where to go after save: the page the user came from (skipping this same form), else the list of this document
const backTo = dt => {
  const here = location.hash.split('?')[0];
  const isSelf = h => h.split('?')[0] === here || h.startsWith(`#/form/${enc(dt)}/`) || h.startsWith(`#/form/${dt}/`);
  for (let i = HIST.length - 1; i >= 0; i--) if (!isSelf(HIST[i])) return HIST[i];
  return (dt === 'User' || dt === 'Role') ? '#/settings/users' : '#/list/' + enc(dt);
};
function goBack(dt) { const t = backTo(dt); const i = HIST.lastIndexOf(t); if (i >= 0) HIST.splice(i); if (location.hash === t) route(); else go(t); }
let BUSY = false;
async function action(a) {
  if (BUSY) return;
  BUSY = true; $$('#pg .bar .btn').forEach(b => b.disabled = true);
  try { await doAction(a); } finally { BUSY = false; $$('#pg .bar .btn').forEach(b => b.disabled = false); }
}
async function doAction(a) {
  const { dt, doc } = F;
  try {
    if (a === 'save') {
      const body = JSON.parse(JSON.stringify(doc)); delete body.__new;
      const r = doc.__new ? await api('POST', `/api/doc/${enc(dt)}`, body) : await api('PUT', `/api/doc/${enc(dt)}/${enc(doc.name)}`, body);
      toast(`${r.name} saved`, 'ok');
      return goBack(dt);
    }
    if (a === 'savesubmit') {
      const body = JSON.parse(JSON.stringify(doc)); delete body.__new;
      const r = doc.__new ? await api('POST', `/api/doc/${enc(dt)}`, body) : await api('PUT', `/api/doc/${enc(dt)}/${enc(doc.name)}`, body);
      F.doc = r; if (doc.__new) history.replaceState(null, '', `#/form/${enc(dt)}/${enc(r.name)}`);
      if (!confirm(`${F.m.approve ? 'Approve' : 'Submit'} ${r.name}? After this it cannot be edited (only cancelled).`)) { toast(`${r.name} saved as draft`, 'ok'); return drawForm(); }
      try { await api('POST', `/api/doc/${enc(dt)}/${enc(r.name)}/submit`); } catch (e) { err(e); return drawForm(); }
      toast(`${r.name} ${F.m.approve ? 'approved' : 'submitted'}`, 'ok'); return goBack(dt);
    }
    if (a === 'submit') {
      if (editable()) { const body = JSON.parse(JSON.stringify(doc)); await api('PUT', `/api/doc/${enc(dt)}/${enc(doc.name)}`, body); }
      if (!confirm(`${F.m.approve ? 'Approve' : 'Submit'} ${doc.name}? After this it cannot be edited (only cancelled).`)) return;
      await api('POST', `/api/doc/${enc(dt)}/${enc(doc.name)}/submit`); toast(`${doc.name} ${F.m.approve ? 'approved' : 'submitted'}`, 'ok'); return goBack(dt);
    }
    if (a === 'cancel') { if (!confirm(`Cancel ${doc.name}? Stock / amounts will be reversed.`)) return; F.doc = await api('POST', `/api/doc/${enc(dt)}/${enc(doc.name)}/cancel`); toast('Cancelled'); return drawForm(); }
    if (a === 'amend') { const r = await api('POST', `/api/doc/${enc(dt)}/${enc(doc.name)}/amend`); toast('New draft created: ' + r.name, 'ok'); return go(`#/form/${enc(dt)}/${enc(r.name)}`); }
    if (a === 'delete') { if (!confirm(`Delete ${doc.name}?`)) return; await api('DELETE', `/api/doc/${enc(dt)}/${enc(doc.name)}`); toast(`${doc.name} deleted`); return goBack(dt); }
    if (a === 'close') return goBack(dt);
    if (a === 'edit') {
      if (!confirm(`Edit ${doc.name}?\n\nThe submitted document will be cancelled (stock / amounts reversed) and a copy opens as a new draft (${doc.name}-1). Change it and Save & Submit again.`)) return;
      const r = await api('POST', `/api/doc/${enc(dt)}/${enc(doc.name)}/edit`);
      toast(`${doc.name} cancelled · edit ${r.name} now`, 'ok');
      history.replaceState(null, '', `#/form/${enc(dt)}/${enc(r.name)}`); return renderForm(dt, r.name, new URLSearchParams());
    }
    if (a === 'print') return window.open(`/print/${enc(dt)}/${enc(doc.name)}`, '_blank');
    if (a === 'dup') {
      const c = JSON.parse(JSON.stringify(doc));
      for (const k of ['name', 'id', 'docstatus', 'owner', 'created', 'modified', 'status', 'new_password']) delete c[k];
      if (F.m.key) c[F.m.key] = c[F.m.key] + ' (copy)';
      if ('posting_date' in c) c.posting_date = today();
      for (const f of F.m.fields.filter(f => f.t === 'table')) c[f.f] = (c[f.f] || []).map(r => { const o = {}; for (const cf of meta(f.o).fields) o[cf.f] = r[cf.f]; return o; });
      c.docstatus = 0; c.__new = 1; F.doc = c; history.replaceState(null, '', `#/form/${enc(dt)}/new`); drawForm();
    }
  } catch (e) { err(e); }
}

/* ---------------- reports ---------------- */
function renderReports() {
  const cats = ['Summary', 'Item', 'Warehouse', 'Production', 'Driver', 'Fleet'];
  shell([['Home', '#/'], ['Reports']], `<div class="ph"><div><h1>Reports</h1><p>Item · Warehouse · Production · Driver · Fleet</p></div></div>
   ${cats.map(c => { const rs = ME.reports.filter(r => r.category === c); return rs.length ? `<h2 class="sec">${c}</h2><div class="scs">${rs.map(r => `<a class="sc" href="#/report/${r.name}"><span class="sci">${ic(CATI[c] || 'chart', '#374151')}</span><span class="sct"><b>${esc(r.label.replace(/\s*\(.*\)/, ''))}</b><small>${esc((r.label.match(/\((.*)\)/) || [, c])[1])}</small></span></a>`).join('')}</div>` : ''; }).join('')}`, 'm/Reports');
}
async function renderReport(name, qs) {
  const R = ME.reports.find(r => r.name === name); if (!R) return go('#/m/Reports');
  const f = {}; for (const x of R.filters) f[x.f] = qs.get(x.f) || x.d || '';
  shell([['Home', '#/'], ['Reports', '#/m/Reports'], [short(R.label)]], `<div class="bar"><h1>${titleH(R.label)}</h1><button class="btn" id="xl">⬇ Excel</button><button class="btn" onclick="print()">🖨 Print / PDF</button></div>
   <div class="card noprint" style="margin-bottom:12px"><div class="filters">${R.filters.map(x => `<div class="fld"><label>${esc(x.l)}</label>${fieldHtml(Object.assign({}, x, { req: 0 }), f, true, true)}</div>`).join('')}</div>
   <button class="btn p" id="run">▶ Run Report</button></div><div id="out"><div class="empty">Loading…</div></div>`);
  F = { dt: '__report', m: { fields: R.filters }, doc: f };
  const page = $('#pg');
  page.addEventListener('input', e => { const el = e.target; if (!el.dataset.f) return; f[el.dataset.f] = el.value; if (el.dataset.link) linkSearch(el); });
  page.addEventListener('change', e => { const el = e.target; if (el.dataset.f && !el.dataset.link) { f[el.dataset.f] = el.value; run(); } });
  $('#run').onclick = run;
  $('#xl').onclick = () => { location.href = `/api/report/${name}?format=xlsx&filters=${enc(JSON.stringify(f))}`; };
  F.onLink = run;
  async function run() {
    const p = new URLSearchParams(); for (const [k, v] of Object.entries(f)) if (v) p.set(k, v); history.replaceState(null, '', `#/report/${name}?${p}`);
    try {
      const o = await api('GET', `/api/report/${name}?filters=${enc(JSON.stringify(f))}`);
      const filt = Object.entries(f).filter(([, v]) => v).map(([k, v]) => `${esc((R.filters.find(x => x.f === k) || {}).l || k)}: <b>${esc(v)}</b>`).join(' · ');
      if (!o.rows.length) { $('#out').innerHTML = `<div class="card empty">No data for these filters.</div>`; return; }
      const num = c => ['currency', 'float', 'int'].includes(c.t);
      let chart = '';
      if (o.chart) { const mx = Math.max(...o.rows.map(r => +r[o.chart.value] || 0)) || 1; chart = `<div class="card chart">${o.rows.slice(0, 15).map(r => `<div class="r"><span>${esc(r[o.chart.label])}</span><div class="b" style="width:${(+r[o.chart.value] || 0) / mx * 100}%"></div><b style="text-align:right">${fmt(r[o.chart.value], 'currency')}</b></div>`).join('')}</div>`; }
      $('#out').innerHTML = `<div style="margin:0 0 8px;color:var(--mu);font-size:12.5px"><b style="color:var(--tx)">${esc(ME.company.company_name)}</b> · ${esc(o.label)} ${filt ? '· ' + filt : ''}</div>${chart}
       <div class="tscroll"><table class="tbl resp"><thead><tr>${o.columns.map(c => `<th class="${num(c) ? 'n' : ''}">${esc(c.l)}</th>`).join('')}</tr></thead><tbody>
       ${o.rows.map(r => `<tr class="${r.__cls ? 'rw-' + r.__cls : ''}">${o.columns.map(c => { let v = c.f === 'voucher_type' ? esc(dn(r[c.f])) : esc(fmt(r[c.f], c.t));
         if (c.link && r[c.f]) { const ldt = c.link === 'voucher_type' ? r.voucher_type : c.link; if (ldt && meta(ldt)) v = `<a href="#/form/${enc(ldt)}/${enc(r[c.f])}">${v}</a>`; }
         if (c.t === 'image') v = r[c.f] ? `<a href="#" data-zoom="${esc(r[c.f])}">📎 view</a>` : '';
         if (c.f === 'status') v = `<span class="badge ${esc(r[c.f])}">${v}</span>`;
         return `<td data-l="${esc(c.l)}" class="${num(c) ? 'n' : ''}">${v}</td>`; }).join('')}</tr>`).join('')}</tbody>
       ${o.totals ? `<tfoot><tr>${o.columns.map((c, i) => `<td class="${num(c) ? 'n' : ''}" data-l="${esc(c.l)}">${i === 0 ? 'Total' : c.f in o.totals ? fmt(o.totals[c.f], c.t) : ''}</td>`).join('')}</tr></tfoot>` : ''}</table></div>
       <div class="meta">${o.rows.length} rows · printed ${new Date().toLocaleString()}</div>`;
      $$('#out [data-zoom]').forEach(a => a.onclick = e => { e.preventDefault(); zoom(a.dataset.zoom); });
    } catch (e) { $('#out').innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
  }
  run();
}

/* ---------------- settings ---------------- */
async function renderSettings(sec) {
  const adm = ME.user.is_admin;
  const tabs = SETTINGS_LINKS();
  if (!tabs.some(t => t[0] === sec)) sec = tabs[0][0];
  shell([['Home', '#/'], ['Settings'], [tabs.find(t => t[0] === sec)[1]]], `<div class="ph"><div><h1>${esc(tabs.find(t => t[0] === sec)[1])}</h1><p>Settings</p></div></div><div id="sp"></div>`, 'settings/' + sec);
  const sp = $('#sp');
  try {
    if (sec === 'company') {
      const c = await api('GET', '/api/settings/company');
      const fs = [['company_name', 'Company Name'], ['address', 'Address'], ['phone', 'Phone'], ['email', 'Email'], ['tax_id', 'VAT / Tax No'], ['currency', 'Currency (e.g. SAR, PKR)']];
      sp.innerHTML = `<div class="card"><div class="grid">${fs.map(([k, l]) => `<div class="fld"><label>${l}</label><input class="inp" data-k="${k}" value="${esc(c[k])}"></div>`).join('')}
        <div class="fld"><label>Logo (used in print templates as {{company.logo}})</label><div class="img">${c.logo ? `<img src="${esc(c.logo)}">` : ''}<label class="btn sm">Upload Logo<input type="file" accept="image/*" id="logo" hidden></label></div></div></div>
        <p><button class="btn p" id="sv">💾 Save</button></p></div>`;
      $('#logo').onchange = async e => { const f = e.target.files[0]; const data = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); }); const r = await api('POST', '/api/upload', { name: f.name, data }); c.logo = r.url; await api('PUT', '/api/settings/company', c); renderSettings('company'); };
      $('#sv').onclick = async () => { for (const el of $$('[data-k]', sp)) c[el.dataset.k] = el.value; try { ME.company = await api('PUT', '/api/settings/company', c); toast('Company settings saved', 'ok'); renderSettings('company'); } catch (e) { err(e); } };
    }
    if (sec === 'users') {
      // drivers only when Fleet is on — users and roles never depend on it
      const fleetOn = !!(meta('Driver') && +ME.modules.fleet);
      const [us, rs, ds] = await Promise.all([api('GET', '/api/doc/User?limit=200'), api('GET', '/api/doc/Role?limit=200'), fleetOn ? api('GET', '/api/doc/Driver?limit=200').catch(() => ({ rows: [] })) : Promise.resolve(null)]);
      const box = (title, subt, dt, rows, cols) => `<div class="panel" style="margin-bottom:16px"><div class="panel-h"><div><b>${title}</b><small>${subt}</small></div><a class="btn p sm" href="#/form/${dt}/new">+ New ${dt}</a></div>
        ${rows.length ? `<div class="tscroll flat"><table class="tbl resp"><thead><tr>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="click" data-h="#/form/${dt}/${enc(r.name)}">${cols.map(c => `<td data-l="${c[1]}">${c[2] ? c[2](r) : esc(r[c[0]] == null ? '' : r[c[0]])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="empty">None yet</div>'}</div>`;
      sp.innerHTML = `<div class="note"><b>How security works:</b> 1) Create a <b>Role</b> and tick what it may do per document (Read / Create / Edit / Submit-Approve / Cancel / Delete, "Only Own Records"). 2) Create a <b>User</b>, set a password and give Roles; optionally restrict to warehouses (e.g. a store keeper only for Raw Store 1). Ready roles: <b>Store Keeper</b>, Store Manager, Viewer…${fleetOn ? ' 3) For a driver login: give the user role <b>Driver</b> and set him as "Login User" on the Driver.' : ''}</div>
        ${box('Users', 'Who can login', 'User', us.rows, [['username', 'Username', r => `<span class="lnk">${esc(r.name)}</span>`], ['full_name', 'Full Name'], ['enabled', 'Status', r => `<span class="badge ${+r.enabled ? 'Active' : 'Disabled'}">${+r.enabled ? 'Enabled' : 'Disabled'}</span>`]])}
        ${box('Roles & Permissions', 'What each role can do', 'Role', rs.rows, [['role_name', 'Role', r => `<span class="lnk">${esc(r.name)}</span>`], ['all_reports', 'All Reports', r => +r.all_reports ? 'Yes' : '—']])}
        ${ds && box('Drivers', 'Link a driver to his login user', 'Driver', ds.rows, [['driver_name', 'Driver', r => `<span class="lnk">${esc(r.name)}</span>`], ['phone', 'Phone'], ['default_fleet', 'Fleet'], ['status', 'Status', r => `<span class="badge ${esc(r.status)}">${esc(r.status || '')}</span>`]]) || ''}`;
      $$('#sp tr.click').forEach(tr => tr.onclick = () => go(tr.dataset.h));
    }
    if (sec === 'modules') {
      const md = await api('GET', '/api/modules');
      const L = [['inventory', 'Level 1 · Inventory', 'Items, warehouses, units / packages, transfers, opening stock and stock reports. Alone it keeps only inventory records.', 'box'],
        ['purchase', 'Level 2 · Receiving', 'Goods receipts from vendors: which material was placed in which warehouse, how it came (vendor / own fleet / hired vehicle).', 'cart'],
        ['delivery', 'Level 2 · Delivery', 'Delivery orders to customers with own fleet, hired vehicle or customer pickup.', 'deliver'],
        ['fleet', 'Level 2 · Fleet', 'Own vehicles, hired vehicles, drivers & salaries, expenses, partners. Receiving, Delivery and Fleet always work together.', 'truck'],
        ['manufacturing', 'Level 3 · Manufacturing', 'BOM with scrap / recycle and production orders — start to end. Turns on everything above.', 'factory'],
        ['prices', 'Prices & Stock Value (optional)', 'Rate / amount / stock value of goods. Off = store keeper mode, quantities only. Fleet rent per round, salaries and expenses always stay.', 'money']];
      sp.innerHTML = `<div class="note">Choose the level this company works at. A module that is off is hidden everywhere (menu, home, search, reports, permissions). Its old data is <b>not deleted</b> – turn it on again and everything is back.</div>
        <div class="panel" style="max-width:820px">${L.map(([k, t, d, i]) => `<label class="mrow"><span class="sci">${ic(i, '#374151')}</span><span class="sct"><b>${t}</b><small>${d}</small></span><span class="sw"><input type="checkbox" data-m="${k}" ${+md[k] ? 'checked' : ''} ${k === 'inventory' ? 'disabled' : ''}><i></i></span></label>`).join('')}</div>
        <p><button class="btn p" id="msv">💾 Save Modules</button></p>`;
      const sync = e => modCascade(k => $(`[data-m=${k}]`, sp), e.target.dataset.m, e.target.checked);
      $$('[data-m]', sp).forEach(c => c.onchange = sync);
      $('#msv').onclick = async () => { const o = {}; $$('[data-m]', sp).forEach(c => o[c.dataset.m] = c.checked ? 1 : 0); try { await api('PUT', '/api/modules', o); toast('Modules saved', 'ok'); setTimeout(() => { location.hash = '#/'; location.reload(); }, 700); } catch (e) { err(e); } };
    }
    if (sec === 'demo') {
      const st = await api('GET', '/api/demo');
      sp.innerHTML = `<div class="card" style="max-width:760px">${st.loaded ? `<p><span class="badge Pending">Demo data loaded</span> &nbsp;${st.demo_records} demo records · company "${esc(st.info.company || '')}" · loaded ${esc(st.info.loaded_on || '')} (UTC)</p>
        <p style="color:var(--mu)">Remove deletes only the demo records (items, warehouses' demo stock, fleets, drivers, partners, transactions) and restores your company settings. Your own records stay.</p>
        <button class="btn d" id="dm-rm">Remove Demo Data</button>` : `<p>Load a complete example: raw materials, recipes with 12% scrap → Recycle, production in 1kg / 5kg / 20kg / Drum packages, deliveries by Fleet1 / Fleet2, fuel / oil / tyre expenses with driver reimbursement and partner withdrawals.</p>
        <div class="fld" style="max-width:420px"><label>Add demo data to company</label><input class="inp" id="dm-co" value="${esc(ME.company.company_name)}"><small style="color:var(--mu)">Company name is restored when you remove the demo.</small></div>
        <p style="margin-top:14px"><button class="btn p" id="dm-ld">Load Demo Data</button></p>${st.total_transactions ? `<div class="note" style="margin-top:12px">You already have ${st.total_transactions} transactions. Demo will be added beside them (and can be removed again).</div>` : ''}`}</div>`;
      if ($('#dm-ld')) $('#dm-ld').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Loading…'; try { await api('POST', '/api/demo/load', { company_name: $('#dm-co').value.trim() }); ME = await api('GET', '/api/me'); toast('Demo data loaded into ' + ME.company.company_name, 'ok'); go('#/'); } catch (x) { err(x); renderSettings('demo'); } };
      if ($('#dm-rm')) $('#dm-rm').onclick = async () => { if (!confirm('Remove all demo data? Your own records stay.')) return; try { await api('POST', '/api/demo/remove'); ME = await api('GET', '/api/me'); toast('Demo data removed. Company is clean again.', 'ok'); renderSettings('demo'); } catch (x) { err(x); } };
    }
    if (sec === 'templates') {
      const ts = await api('GET', '/api/templates');
      sp.innerHTML = `<div class="note">Every printable document uses an <b>Excel (.xlsx) template</b>. Download it, design it in Excel (logo picture, colours, fonts, borders, merged cells, column widths) and upload it again.
       Use placeholders like <code>{{customer}}</code>, <code>{{company.company_name}}</code>, <code>{{company.logo}}</code>. A row with <code>{{items.item}}</code> repeats for every line item. The 2nd sheet "Help - Fields" lists all placeholders. Print → "Save as PDF" gives the PDF.</div>
       <div class="tscroll"><table class="tbl"><thead><tr><th>Document</th><th>Template</th><th></th></tr></thead><tbody>${ts.map(t => `<tr><td><b>${esc(t.doctype)}</b></td><td>${t.custom ? '<span class="badge Active">Your own template</span>' : '<span class="badge">Built-in modern template</span>'}</td>
        <td style="text-align:right"><a class="btn sm" href="/api/templates/${enc(t.doctype)}/download">⬇ Download .xlsx</a> <label class="btn sm">⬆ Upload<input type="file" accept=".xlsx" data-up="${esc(t.doctype)}" hidden></label> <button class="btn sm d" data-reset="${esc(t.doctype)}">Reset</button></td></tr>`).join('')}</tbody></table></div>`;
      $$('[data-up]', sp).forEach(el => el.onchange = async () => { const f = el.files[0]; const data = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); }); try { await api('POST', `/api/templates/${enc(el.dataset.up)}`, { data }); toast('Template uploaded', 'ok'); renderSettings('templates'); } catch (e) { err(e); } });
      $$('[data-reset]', sp).forEach(el => el.onclick = async () => { if (!confirm('Reset to default template?')) return; await api('POST', `/api/templates/${enc(el.dataset.reset)}/reset`); toast('Reset', 'ok'); renderSettings('templates'); });
    }
    if (sec === 'backup') {
      const s = await api('GET', '/api/settings/backup');
      const inp = (k, l, t, ph) => `<div class="fld"><label>${l}</label><input class="inp" data-k="${k}" type="${t || 'text'}" value="${esc(s[k])}" placeholder="${esc(ph || '')}"></div>`;
      const chk = (k, l) => `<div class="fld chk"><input type="checkbox" data-k="${k}" ${+s[k] ? 'checked' : ''}><span>${l}</span></div>`;
      sp.innerHTML = `<div class="card"><div class="bar"><h1 style="font-size:16px">${ic('cloud', '#117a8b')} Automatic Backup</h1><button class="btn p" id="now">☁ Backup Now</button></div>
        <div class="grid">${inp('interval_hours', 'Auto backup every (hours, 0 = off)', 'number')}${inp('keep', 'Keep last copies (each place)', 'number')}
        ${inp('local_dir', 'Local backup folder', 'text', s.default_local_dir)}${inp('second_dir', 'Second folder (USB / other drive, e.g. E:\\GreenBackup)', 'text', 'optional')}</div>
        <h2 class="sec">Google Drive</h2><div class="note">One-time: Google Cloud Console → create OAuth Client (type <b>Desktop app</b> or Web with redirect <code>http://localhost:${location.port || 80}/api/backup/gdrive/callback</code>), enable "Google Drive API", paste ID + Secret here, Save, then click <b>Connect</b> <u>from the server PC</u> (http://localhost). Backups go to folder "GreenERP Backups".</div>
        <div class="grid">${inp('gdrive_client_id', 'Google Client ID')}${inp('gdrive_client_secret', 'Google Client Secret', 'password')}${chk('gdrive_enabled', 'Upload to Google Drive')}
        <div class="fld"><label>Status</label>${s.gdrive_refresh_token ? '<span class="badge Active">Connected</span> <button class="btn sm d" id="gdis">Disconnect</button>' : '<button class="btn sm" id="gcon">🔗 Connect Google Drive</button>'}</div></div>
        <h2 class="sec">MEGA</h2><div class="grid">${inp('mega_email', 'MEGA Email')}${inp('mega_password', 'MEGA Password', 'password')}${chk('mega_enabled', 'Upload to MEGA')}</div>
        <p><button class="btn p" id="sv">💾 Save Backup Settings</button> <span style="color:var(--mu)">Last backup: ${esc(s.last_backup || 'never')} (UTC)</span></p></div>
        <div class="card" style="margin-top:14px"><h2 class="sec" style="margin-top:0">Local backup files</h2>${s.files.length ? `<table class="tbl">${s.files.map(f => `<tr><td>${esc(f.name)}</td><td class="n">${(f.size / 1048576).toFixed(2)} MB</td><td style="text-align:right"><a class="btn sm" href="/api/backup/download/${enc(f.name)}">⬇</a> <button class="btn sm w" data-rs="${esc(f.name)}">Restore</button></td></tr>`).join('')}</table>` : '<p style="color:var(--mu)">No backups yet.</p>'}
        <p><label class="btn">⬆ Restore from a backup .zip file<input type="file" accept=".zip" id="rsf" hidden></label></p></div>
        <div class="card log" style="margin-top:14px"><h2 class="sec" style="margin-top:0">Backup log</h2>${s.log.map(l => `<div class="${l.ok ? '' : 'bad'}">${esc(l.ts)} — ${esc(l.msg)}</div>`).join('') || '—'}</div>`;
      const collect = () => { const o = {}; for (const el of $$('[data-k]', sp)) o[el.dataset.k] = el.type === 'checkbox' ? (el.checked ? 1 : 0) : el.value; return o; };
      $('#sv').onclick = async () => { try { await api('PUT', '/api/settings/backup', collect()); toast('Backup settings saved', 'ok'); renderSettings('backup'); } catch (e) { err(e); } };
      $('#now').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Working…'; try { const r = await api('POST', '/api/backup/run'); toast(r.msg, r.msg.includes('FAILED') ? 'err' : 'ok'); } catch (x) { err(x); } renderSettings('backup'); };
      if ($('#gcon')) $('#gcon').onclick = async () => { try { await api('PUT', '/api/settings/backup', collect()); const r = await api('GET', '/api/backup/gdrive/connect'); if (location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') toast('Open Green Warehouse Management on the server PC as http://localhost to connect Google Drive', 'err'); else location.href = r.url; } catch (e) { err(e); } };
      if ($('#gdis')) $('#gdis').onclick = async () => { await api('PUT', '/api/settings/backup', { gdrive_disconnect: 1 }); renderSettings('backup'); };
      $$('[data-rs]', sp).forEach(b => b.onclick = async () => { if (!confirm(`Restore ${b.dataset.rs}? Current data will be replaced (a safety copy is kept).`)) return; try { await api('POST', '/api/backup/restore', { file: b.dataset.rs }); toast('Restored', 'ok'); boot(); } catch (e) { err(e); } });
      $('#rsf').onchange = async e => { const f = e.target.files[0]; if (!confirm(`Restore from ${f.name}? Current data will be replaced.`)) return; const data = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); }); try { await api('POST', '/api/backup/restore', { data }); toast('Restored', 'ok'); boot(); } catch (x) { err(x); } };
    }
    if (sec === 'audit') {
      const a = await api('GET', '/api/audit');
      sp.innerHTML = `<div class="tscroll"><table class="tbl resp"><thead><tr><th>Time (UTC)</th><th>User</th><th>Action</th><th>Document</th></tr></thead><tbody>${a.map(r => `<tr><td data-l="Time">${esc(r.ts)}</td><td data-l="User">${esc(r.user)}</td><td data-l="Action">${esc(r.action)}</td><td data-l="Doc">${meta(r.doctype) && r.action !== 'Delete' ? `<a href="#/form/${enc(r.doctype)}/${enc(r.docname)}">${esc(r.doctype)} ${esc(r.docname)}</a>` : esc(r.doctype + ' ' + r.docname)}</td></tr>`).join('')}</tbody></table></div>`;
    }
    if (sec === 'network') {
      const st = await api('GET', '/api/remote');
      sp.innerHTML = `<div class="panel" style="margin-bottom:16px"><div class="panel-h"><div><b>1 · Local Network (LAN / Wi-Fi)</b><small>Office PCs, tablets and mobiles on the same network</small></div><span class="badge Active">Always on</span></div>
        <div style="padding:14px 18px">${ME.lan.map(u => `<p style="font-size:17px;margin:4px 0"><b><a class="lnk" href="${esc(u)}">${esc(u)}</a></b> <button class="btn sm" data-copy="${esc(u)}">Copy</button></p>`).join('') || '<p>No network card found.</p>'}
        <p style="color:var(--mu);font-size:13px">📱 Mobile: open the address in Chrome → menu → <b>Add to Home screen</b>.</p></div></div>
        ${st ? `<div class="panel" id="ww"><div class="panel-h"><div><b>2 · World Wide (Internet)</b><small>Open from anywhere – like ngrok – secure https link through Cloudflare Tunnel, no router settings</small></div>
          <span class="badge ${st.running ? 'Active' : 'Disabled'}">${st.running ? 'Online' : 'Off'}</span></div><div style="padding:14px 18px">
          ${!st.binary ? `<div class="note"><b>One-time setup:</b> download <b>cloudflared-windows-amd64.exe</b> from Cloudflare (developers.cloudflare.com › Cloudflare Tunnel › Downloads) and put it in <code>${esc(st.bin_path.replace(/[\\/]data[\\/]bin[\\/].*$/, ''))}\\bin</code> or <code>${esc(st.bin_path.replace(/[\\/][^\\/]+$/, ''))}</code> (any name starting with "cloudflared" works). Then click Refresh.</div>` : `<p style="color:var(--mu);font-size:12.5px;margin:0 0 8px">Tunnel program: <code>${esc(st.found_at)}</code></p>`}
          ${st.running && st.url ? `<div class="wwurl"><small>Your world wide address</small><a class="lnk" href="${esc(st.url)}" target="_blank">${esc(st.url)}</a><button class="btn sm" data-copy="${esc(st.url)}">Copy</button></div>` : st.running ? '<p>Connecting… refresh in a few seconds.</p>' : ''}
          <div class="grid" style="margin-top:10px"><div class="fld chk" style="padding-top:0"><input type="checkbox" id="ww-en" ${st.enabled ? 'checked' : ''}><span>Enable World Wide access (auto-start with server)</span></div><div></div>
          <div class="fld"><label>Tunnel type</label><select class="inp" id="ww-mode"><option value="quick" ${st.mode === 'quick' ? 'selected' : ''}>Quick (free, no account – new link on every restart)</option><option value="token" ${st.mode === 'token' ? 'selected' : ''}>Fixed address (Cloudflare account token + your domain)</option></select></div>
          <div class="fld ww-tok"><label>Tunnel token<small>Cloudflare Zero Trust › Networks › Tunnels › your tunnel › Install connector</small></label><input class="inp" id="ww-token" type="password" value="${st.has_token ? '********' : ''}" placeholder="eyJh…"></div>
          <div class="fld ww-tok"><label>Public hostname<small>e.g. erp.mycompany.com (set in the tunnel's Public Hostname → http://localhost:${esc(location.port || '8090')})</small></label><input class="inp" id="ww-host" value="${esc(st.hostname || '')}"></div></div>
          <p style="margin-top:12px"><button class="btn p" id="ww-save">💾 Save &amp; Apply</button> <button class="btn" id="ww-ref">↻ Refresh</button></p>
          <div class="note" style="margin-top:8px">🔒 Anyone with the link sees the login page: give every user a strong password. Turn it off when not needed.</div>
          ${st.log.length ? `<details><summary style="cursor:pointer;color:var(--mu);font-size:12.5px">Tunnel log</summary><pre class="wwlog">${esc(st.log.join('\n'))}</pre></details>` : ''}</div></div>` : ''}`;
      $$('[data-copy]', sp).forEach(b => b.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(b.dataset.copy); toast('Copied: ' + b.dataset.copy, 'ok'); });
      if (st) {
        const tog = () => $$('.ww-tok', sp).forEach(x => x.style.display = $('#ww-mode').value === 'token' ? '' : 'none'); tog(); $('#ww-mode').onchange = tog;
        $('#ww-ref').onclick = () => renderSettings('network');
        $('#ww-save').onclick = async e => { e.target.disabled = true; try { await api('PUT', '/api/remote', { enabled: $('#ww-en').checked ? 1 : 0, mode: $('#ww-mode').value, token: $('#ww-token').value, hostname: $('#ww-host').value.trim() }); toast('World Wide settings saved', 'ok'); setTimeout(() => renderSettings('network'), 4000); } catch (x) { err(x); e.target.disabled = false; } };
      }
    }
    if (sec === 'updates') {
      sp.innerHTML = '<div class="card empty">Checking GitHub…</div>';
      const u = await api('GET', '/api/update-check?force=1');
      sp.innerHTML = `<div class="card" style="max-width:760px"><p>Installed version: <b>${esc(u.current)}</b></p>
        ${u.error ? `<p style="color:var(--mu)">Could not check (${esc(u.error)}). Internet needed.</p>` : u.update ? `<p><span class="badge Active">New version ${esc(u.latest)} available</span></p><p><a class="btn p" href="${esc(u.url)}" target="_blank">⬇ Download GreenWarehouse-Setup-${esc(u.latest)}.exe</a></p><p style="color:var(--mu)">Run the setup on the same folder (D:\\GreenWarehouse). All data stays.</p>${u.notes ? `<pre class="wwlog" style="background:#f9fafb;color:var(--tx2)">${esc(u.notes)}</pre>` : ''}` : `<p><span class="badge Active">You have the latest version</span></p>`}
        <p><a class="lnk" href="${esc(u.page || '#')}" target="_blank">All releases on GitHub ›</a></p></div>`;
    }
    if (sec === 'password') {
      sp.innerHTML = `<div class="card" style="max-width:520px"><div class="fld"><label>Old password</label><input class="inp" type="password" id="op"></div>
        <div class="fld" style="margin-top:10px"><label>New password</label><input class="inp" type="password" id="np"></div>
        <div class="fld" style="margin-top:10px"><label>Confirm new password</label><input class="inp" type="password" id="np2"></div>
        <div class="fld" style="margin-top:14px"><label>After changing</label>
          <label class="radio"><input type="radio" name="lo" value="others" checked> Logout my other devices (stay logged in here)</label>
          <label class="radio"><input type="radio" name="lo" value="me"> Logout me everywhere (login again with new password)</label>
          ${ME.user.is_admin ? '<label class="radio"><input type="radio" name="lo" value="all"> Logout ALL users (admin only)</label>' : ''}</div>
        <p><button class="btn p" id="cp">Change Password</button></p></div>`;
      $('#cp').onclick = async () => {
        if ($('#np').value !== $('#np2').value) return err(new Error('New password and Confirm do not match'));
        const lo = ($('input[name=lo]:checked', sp) || {}).value || 'others';
        try { const r = await api('POST', '/api/change-password', { old_password: $('#op').value, new_password: $('#np').value, logout: lo }); toast('Password changed', 'ok');
          if (r.logged_out) { ME = null; setTimeout(() => location.reload(), 900); } else { $('#op').value = $('#np').value = $('#np2').value = ''; } } catch (e) { err(e); }
      };
    }
    if (sec === 'security') {
      const k = await api('GET', '/api/settings/recovery');
      sp.innerHTML = `<div class="card" style="max-width:760px"><h2 class="sec" style="margin-top:0">Recovery Key</h2>
        <p>If a password is forgotten (also admin): on the <b>login page</b> hold <b>Shift + Ctrl + Alt</b> and type <b>8187</b>. A window asks for this key, then New and Confirm password.</p>
        <div class="wwurl" style="background:#f9fafb;border-color:var(--bd)"><small style="color:var(--mu)">Your recovery key</small><code id="rk" style="font-size:18px;letter-spacing:1px;background:none;border:0">•••••-•••••-•••••-•••••</code>
          <button class="btn sm" id="rks">Show</button><button class="btn sm" id="rkc">Copy</button><a class="btn sm" href="/api/settings/recovery/download">⬇ Save as .txt</a></div>
        <p style="color:var(--mu);font-size:13px">Saved on the server drive: <code>${esc(k.file)}</code>. Write it on paper or keep the .txt on a USB. Anyone with this key can reset passwords.</p>
        <p><button class="btn d" id="rkn">Generate new key</button> <span style="color:var(--mu);font-size:12.5px">(old key stops working)</span></p></div>`;
      let key = k.key;
      $('#rks').onclick = () => { const s = $('#rk').textContent.startsWith('•'); $('#rk').textContent = s ? key : '•••••-•••••-•••••-•••••'; $('#rks').textContent = s ? 'Hide' : 'Show'; };
      $('#rkc').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(key); toast('Recovery key copied', 'ok'); };
      $('#rkn').onclick = async () => { if (!confirm('Generate a new recovery key? The old key will stop working.')) return; const r = await api('POST', '/api/settings/recovery/new'); key = r.key; $('#rk').textContent = key; $('#rks').textContent = 'Hide'; toast('New recovery key created – save it now', 'ok'); };
    }
    if (sec === 'reset') {
      sp.innerHTML = `<div class="card" style="max-width:760px"><div class="note" style="border-left-color:var(--red)">A <b>backup is made automatically</b> before reset (Settings › Backup can restore it).</div>
        <label class="radio"><input type="radio" name="rm" value="transactions" checked> <b>Transactions only</b> – delete Goods Receipts, Transfers, Production, Deliveries, Fleet expenses, reimbursements, partner transactions and all stock. Items, warehouses, vendors, customers, fleets, drivers, users and settings stay.</label>
        <label class="radio"><input type="radio" name="rm" value="all"> <b>Everything</b> – brand new company: all data, users and roles are deleted. Only <b>admin</b> stays (same password). Company profile, backup and network settings are kept.</label>
        <div class="fld" style="margin-top:14px;max-width:420px"><label>Type the company name to confirm: <b>${esc(ME.company.company_name)}</b></label><input class="inp" id="rcf" autocomplete="off"></div>
        <p><button class="btn d" id="rgo">Reset Data</button></p></div>`;
      $('#rgo').onclick = async e => {
        const mode = $('input[name=rm]:checked', sp).value;
        if (!confirm(mode === 'all' ? 'Delete EVERYTHING and start a new company?' : 'Delete all transactions and stock?')) return;
        e.target.disabled = true; e.target.textContent = 'Backing up and resetting…';
        try { const r = await api('POST', '/api/reset-data', { mode, confirm: $('#rcf').value }); toast('Reset done. Backup: ' + r.backup, 'ok'); setTimeout(() => { location.hash = '#/'; location.reload(); }, 1200); }
        catch (x) { err(x); e.target.disabled = false; e.target.textContent = 'Reset Data'; }
      };
    }
  } catch (e) { sp.innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
}

/* ---------------- router ---------------- */
async function route() {
  if (!ME) return;
  const h = location.hash.replace(/^#\/?/, '');
  const [path, query] = h.split('?'); const qs = new URLSearchParams(query || '');
  const p = path.split('/').map(decodeURIComponent);

  if (!p[0]) return renderHome();
  if (p[0] === 'm') return renderModule(p[1]);
  if (p[0] === 'list') return renderList(p[1], qs);
  if (p[0] === 'form') return renderForm(p[1], p[2] || 'new', qs);
  if (p[0] === 'report') return renderReport(p[1], qs);
  if (p[0] === 'settings') return renderSettings(p[1]);
  renderHome();
}
/* ---------------- first-run setup wizard (fresh install only) ---------------- */
function renderSetup(step, st) {
  st = st || { demo: null, company_name: ME.company.company_name === 'My Company' ? '' : ME.company.company_name, currency: ME.company.currency || 'PKR', address: ME.company.address || '', phone: ME.company.phone || '', modules: { inventory: 1, purchase: 1, delivery: 1, fleet: 1, manufacturing: 1, prices: 1 },
    warehouses: [['Raw Store 1', 'Raw Material'], ['Production 1', 'Production'], ['Finished Store 1', 'Finished Goods'], ['Scrap / Recycle', 'Scrap / Recycle']] };
  step = step || 1;
  const steps = ['Start', 'Company', 'Modules', 'Warehouses'];
  const head = `<div class="wz-steps">${steps.map((s, i) => `<span class="${i + 1 === step ? 'on' : i + 1 < step ? 'done' : ''}">${i + 1}. ${s}</span>`).join('')}</div>`;
  let body = '';
  if (step === 1) body = `<h2>Welcome to Green Warehouse Management</h2><p class="muted">One company, one setup. How would you like to start?</p>
    <label class="wz-opt"><input type="radio" name="wz" value="fresh" ${st.demo === false ? 'checked' : ''}><span><b>Set up my company</b><small>Empty system. Enter your company, choose modules and warehouses. Nothing else is added.</small></span></label>
    <label class="wz-opt"><input type="radio" name="wz" value="demo" ${st.demo ? 'checked' : ''}><span><b>Explore with demo data</b><small>"Green Digitize" fabric factory: 2 raw stores, Production 1, 3 finished stores, Scrap / Recycle, BOMs with 12% / 15% scrap, own & hired transport, driver salaries. Demo is read-only; remove it later in Settings › Demo Data and this setup opens again for your real company.</small></span></label>`;
  if (step === 2) body = `<h2>Your company</h2><div class="grid">
    <div class="fld"><label>Company Name *</label><input class="inp" id="wz-cn" value="${esc(st.company_name)}" autofocus></div>
    <div class="fld"><label>Currency</label><input class="inp" id="wz-cur" value="${esc(st.currency)}" placeholder="PKR, SAR, USD"></div>
    <div class="fld"><label>Phone</label><input class="inp" id="wz-ph" value="${esc(st.phone)}"></div>
    <div class="fld"><label>Address</label><input class="inp" id="wz-ad" value="${esc(st.address)}"></div></div>`;
  if (step === 3) body = `<h2>What does this company do?</h2><p class="muted">You can change this any time in Settings › Modules.</p><div class="panel">${[['inventory', 'Inventory', 'Base: items, warehouses, stock'], ['purchase', 'Receiving', 'Goods receipts from vendors'], ['delivery', 'Delivery', 'Delivery orders to customers'], ['fleet', 'Fleet', 'Own & hired vehicles, drivers, salaries, expenses'], ['manufacturing', 'Manufacturing', 'BOM, scrap / recycle, production'], ['prices', 'Prices & Stock Value', 'Optional: values of goods']].map(([k, t, d]) =>
    `<label class="mrow"><span class="sct"><b>${t}</b><small>${d}</small></span><span class="sw"><input type="checkbox" data-m="${k}" ${+st.modules[k] ? 'checked' : ''} ${k === 'inventory' ? 'disabled' : ''}><i></i></span></label>`).join('')}</div>`;
  if (step === 4) body = `<h2>Warehouses</h2><p class="muted">Rename, add or remove. More can be added later in Inventory › Warehouses.</p>
    <table class="tbl"><thead><tr><th>Warehouse</th><th>Type</th><th></th></tr></thead><tbody>${st.warehouses.map((w, i) => `<tr><td><input class="inp" data-wn="${i}" value="${esc(w[0])}"></td><td><select class="inp" data-wt="${i}">${['Raw Material', 'Production', 'Finished Goods', 'Scrap / Recycle', 'Transit', 'Other'].map(o => `<option ${o === w[1] ? 'selected' : ''}>${o}</option>`).join('')}</select></td><td><button class="btn sm d" data-wd="${i}">✕</button></td></tr>`).join('')}</tbody></table>
    <p><button class="btn sm" id="wz-add">+ Add Warehouse</button></p>`;
  APP().innerHTML = `<div class="wz"><div class="wz-card"><div class="wz-logo">${ic('box', '#16a34a')}<b>Green Warehouse Management</b></div>${head}<div class="wz-body">${body}</div>
    <div class="wz-foot">${step > 1 ? '<button class="btn" id="wz-back">← Back</button>' : '<span></span>'}<button class="btn p" id="wz-next">${step === 4 || (step === 1 && st.demo) ? 'Finish ✔' : 'Next →'}</button></div></div></div>`;
  const keep = () => {
    if (step === 2) { st.company_name = $('#wz-cn').value.trim(); st.currency = $('#wz-cur').value.trim() || 'PKR'; st.phone = $('#wz-ph').value; st.address = $('#wz-ad').value; }
    if (step === 3) $$('[data-m]').forEach(c => st.modules[c.dataset.m] = c.checked ? 1 : 0);
    if (step === 4) st.warehouses = st.warehouses.map((w, i) => [$(`[data-wn="${i}"]`).value, $(`[data-wt="${i}"]`).value]);
  };
  $$('[name=wz]').forEach(r => r.onchange = () => { st.demo = r.value === 'demo'; renderSetup(1, st); });
  if (step === 3) $$('[data-m]').forEach(c => c.onchange = e => modCascade(k => $(`[data-m=${k}]`), e.target.dataset.m, e.target.checked));
  if (step === 4) { $('#wz-add').onclick = () => { keep(); st.warehouses.push(['', 'Finished Goods']); renderSetup(4, st); }; $$('[data-wd]').forEach(b => b.onclick = () => { keep(); st.warehouses.splice(+b.dataset.wd, 1); renderSetup(4, st); }); }
  if ($('#wz-back')) $('#wz-back').onclick = () => { keep(); renderSetup(step - 1, st); };
  $('#wz-next').onclick = async e => {
    keep();
    if (step === 1 && st.demo === null) return toast('Choose one option', 'err');
    if (step === 2 && !st.company_name) return toast('Enter your company name', 'err');
    if ((step === 1 && st.demo) || step === 4) {
      e.target.disabled = true; e.target.textContent = st.demo ? 'Loading demo…' : 'Saving…';
      try {
        await api('POST', '/api/setup', st.demo ? { demo: 1 } : { company_name: st.company_name, currency: st.currency, phone: st.phone, address: st.address, modules: st.modules, warehouses: st.warehouses.filter(w => w[0].trim()).map(w => ({ name: w[0].trim(), type: w[1] })) });
        location.hash = '#/'; ME = null; return boot();
      } catch (x) { e.target.disabled = false; e.target.textContent = 'Finish ✔'; return err(x); }
    }
    renderSetup(step + 1, st);
  };
}
async function boot() {
  if (!HIST.length) HIST.push(location.hash || '#/');
  try { ME = await api('GET', '/api/me'); if (ME.setup_needed) return renderSetup(); route(); } catch (e) { if (!ME) renderLogin(); }
}
window.addEventListener('hashchange', route);
/* link dropdowns: open on every click / focus, close on outside click, Esc or page scroll (not when scrolling the list itself) */
const closeDD = except => $$('.link .dd').forEach(d => { if (d !== except) d.style.display = 'none'; });
document.addEventListener('focusin', e => { const el = e.target; if (el.dataset && el.dataset.link && !el.readOnly) { closeDD(el.nextElementSibling); linkSearch(el, true); } });
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('[data-caret]');
  const el = c ? c.parentElement.querySelector('input') : e.target;
  if (el.dataset && el.dataset.link && !el.readOnly) {
    const dd = el.nextElementSibling;
    if (c && dd.style.display === 'block') { dd.style.display = 'none'; return; }
    closeDD(dd); if (c) el.focus(); linkSearch(el, true);
  }
});
document.addEventListener('mousedown', e => { if (!e.target.closest('.link')) closeDD(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDD(); if (e.key === 'Tab') closeDD(); });
window.addEventListener('scroll', e => { if (e.target && e.target.closest && e.target.closest('.dd')) return; closeDD(); }, true);
window.addEventListener('hashchange', () => closeDD());
boot();
