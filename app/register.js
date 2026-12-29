// Registration with Green Digitize.
// When the company is saved (name, e-mail, mobile, country), this copy is registered with Green Digitize:
// a Google Apps Script web app writes the row to Green Digitize's Google Sheet and sends Green Digitize an e-mail.
// The web app address is read from registration.json in the public GitHub repo, so it can be set or changed without a new build.
// Nothing is sent while the company is still "My Company", in demo mode, or when nothing changed since the last send.
// If the PC is offline the registration waits and is tried again later.
const os = require('os');
const crypto = require('crypto');
const C = require('./core');
const PKG = require('./package.json');
const CC = [['+966', 'Saudi Arabia'], ['+971', 'United Arab Emirates'], ['+974', 'Qatar'], ['+973', 'Bahrain'], ['+968', 'Oman'], ['+965', 'Kuwait'],
  ['+962', 'Jordan'], ['+961', 'Lebanon'], ['+964', 'Iraq'], ['+967', 'Yemen'], ['+880', 'Bangladesh'], ['+977', 'Nepal'], ['+994', 'Azerbaijan'],
  ['+92', 'Pakistan'], ['+91', 'India'], ['+93', 'Afghanistan'], ['+94', 'Sri Lanka'], ['+98', 'Iran'], ['+90', 'Turkey'], ['+20', 'Egypt'],
  ['+27', 'South Africa'], ['+212', 'Morocco'], ['+213', 'Algeria'], ['+216', 'Tunisia'], ['+218', 'Libya'], ['+249', 'Sudan'], ['+234', 'Nigeria'],
  ['+254', 'Kenya'], ['+44', 'United Kingdom'], ['+49', 'Germany'], ['+33', 'France'], ['+39', 'Italy'], ['+34', 'Spain'], ['+31', 'Netherlands'],
  ['+60', 'Malaysia'], ['+62', 'Indonesia'], ['+63', 'Philippines'], ['+65', 'Singapore'], ['+86', 'China'], ['+81', 'Japan'], ['+82', 'South Korea'],
  ['+61', 'Australia'], ['+64', 'New Zealand'], ['+55', 'Brazil'], ['+52', 'Mexico'], ['+7', 'Russia'], ['+1', 'USA / Canada']]
  .sort((a, b) => b[0].length - a[0].length);
const TZ = { 'Asia/Riyadh': 'Saudi Arabia', 'Asia/Karachi': 'Pakistan', 'Asia/Dubai': 'United Arab Emirates', 'Asia/Qatar': 'Qatar', 'Asia/Bahrain': 'Bahrain',
  'Asia/Muscat': 'Oman', 'Asia/Kuwait': 'Kuwait', 'Asia/Kolkata': 'India', 'Asia/Calcutta': 'India', 'Asia/Dhaka': 'Bangladesh', 'Africa/Cairo': 'Egypt',
  'Europe/London': 'United Kingdom', 'Asia/Amman': 'Jordan', 'Asia/Baghdad': 'Iraq', 'Europe/Istanbul': 'Turkey', 'Asia/Kabul': 'Afghanistan' };
const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };
function country(phone) {
  let p = String(phone || '').replace(/[\s()-]/g, '');
  if (p.startsWith('00')) p = '+' + p.slice(2);
  if (p.startsWith('+')) { const m = CC.find(([c]) => p.startsWith(c)); if (m) return m[1]; }
  return TZ[tz()] || '';
}
let URL_CACHE = { t: 0, url: '' };
async function webAppUrl() {
  if (process.env.GREEN_REG_URL) return process.env.GREEN_REG_URL;
  if (URL_CACHE.url && Date.now() - URL_CACHE.t < 6 * 3600e3) return URL_CACHE.url;
  const r = await fetch(`https://raw.githubusercontent.com/${PKG.repository}/HEAD/registration.json`, { headers: { 'User-Agent': 'GreenWarehouse' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('registration.json ' + r.status);
  const j = await r.json(), url = String(j.url || '').trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) throw new Error('registration not set up yet');
  URL_CACHE = { t: Date.now(), url }; return url;
}
function payload(reason, extra) {
  const co = C.getSingle('company'), own = C.getSingle('reset_owner', {});
  const mobile = own.mobile || co.phone || '', mail = own.email || co.email || '';
  return {
    app: 'Green Warehouse Management', app_code: 'GWM', version: PKG.version, licence_id: extra.licence_id, machine_id: extra.machine_id,
    company: co.company_name || '', email: mail, mobile, address: co.address || '', currency: co.currency || '', country: co.country || country(mobile) || country(co.phone),
    timezone: tz(), os: `${os.type()} ${os.release()} (${process.arch})`, reason
  };
}
const hash = p => crypto.createHash('sha256').update(JSON.stringify([p.company, p.email, p.mobile, p.address, p.currency, p.country, p.version])).digest('hex');
let busy = false;
// reason: 'Company saved', 'Start' ...; extra: { licence_id, machine_id, demo }
async function send(reason, extra) {
  const co = C.getSingle('company');
  if (busy || extra.demo || !co.company_name || co.company_name === 'My Company') return { skipped: 1 };
  const p = payload(reason, extra), h = hash(p), st = C.getSingle('registration', {});
  if (st.hash === h && st.sent_at) return { already: 1 };
  if (!p.email && !p.mobile) return { skipped: 1 };
  busy = true;
  try {
    const url = await webAppUrl();
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p), redirect: 'follow', signal: AbortSignal.timeout(20000) });
    const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) { }
    if (!r.ok || !j.ok) throw new Error(j.error || ('HTTP ' + r.status));
    C.setSingle('registration', { hash: h, sent_at: new Date().toISOString(), error: '' });
    return { sent: 1 };
  } catch (e) {
    C.setSingle('registration', Object.assign({}, st, { error: String(e.message || e).slice(0, 200), tried_at: new Date().toISOString() }));
    return { error: e.message };
  } finally { busy = false; }
}
const EXTRA = ['Oman', 'Syria', 'Palestine', 'Somalia', 'Ethiopia', 'Ghana', 'Tanzania', 'Uganda', 'Thailand', 'Vietnam', 'Myanmar', 'Maldives',
  'Uzbekistan', 'Kazakhstan', 'Ireland', 'Belgium', 'Sweden', 'Norway', 'Denmark', 'Poland', 'Greece', 'Portugal', 'Switzerland', 'Austria', 'Argentina', 'Chile', 'Colombia', 'Peru'];
// [name, dial code] for the Country box; USA / Canada split
const LIST = [...new Map(CC.flatMap(([c, n]) => n === 'USA / Canada' ? [['United States', c], ['Canada', c]] : [[n, c]]).concat(EXTRA.map(n => [n, ''])).map(x => [x[0], x])).values()]
  .sort((x, y) => x[0].localeCompare(y[0]));
const guess = phone => { const c = country(phone); return c === 'USA / Canada' ? 'United States' : c; };
module.exports = { send, country, LIST, guess };
