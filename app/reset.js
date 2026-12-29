// Green password reset for Node.js 16+. No packages needed. Holds only the PUBLIC key.
'use strict';
const crypto = require('crypto'), os = require('os'), fs = require('fs'), { execFileSync } = require('child_process');
const PUB = 'BK/kkjqn5dR4s/+vZgBeyFfm69MGlJiak4Cyt3YXqion702GBAAlKRRne89rKOul+LQhkkXWoaDxDtuj2lkkbS4=';
const DAYS = 7;
const sha = s => crypto.createHash('sha256').update(s).digest();
const check6 = s => sha(s).toString('hex').slice(0, 6);
function b32(buf) {
  let bits = '', out = '';
  for (const b of buf) bits += b.toString(2).padStart(8, '0');
  for (let i = 0; i + 5 <= bits.length; i += 5) out += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}
const group4 = s => s.match(/.{1,4}/g).join('-');

function machineGuid() {
  try {
    if (process.platform === 'win32') {
      const t = execFileSync(process.env.SystemRoot + '\\System32\\reg.exe', ['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid', '/reg:64'], { encoding: 'utf8', windowsHide: true });
      return /MachineGuid\s+REG_SZ\s+(\S+)/.exec(t)[1];
    }
    if (process.platform === 'darwin') return /"IOPlatformUUID" = "([^"]+)"/.exec(execFileSync('/usr/sbin/ioreg', ['-rd1', '-c', 'IOPlatformExpertDevice'], { encoding: 'utf8' }))[1];
    return fs.readFileSync('/etc/machine-id', 'utf8');
  } catch { return ''; }
}
function machineId() {
  const g = machineGuid().trim().toLowerCase() || 'host:' + os.hostname().toLowerCase();
  return group4(b32(sha('GreenDigitize|' + g).subarray(0, 10)));
}
// Make once at first start and save it in the database.
const newLicenceId = appCode => appCode + '-' + group4(b32(crypto.randomBytes(10)).slice(0, 12));

// f: {app, name, ver, lic, email, mobile, regemail, regmobile}
// Save {body, at} in the database (keep the last 5). Show code to the user.
function makeRequest(f) {
  const at = new Date().toISOString();
  const body = Buffer.from(JSON.stringify({ app: f.app, name: f.name, ver: f.ver || '', mid: machineId(), lic: f.lic, email: f.email, mobile: f.mobile, regemail: f.regemail || '', regmobile: f.regmobile || '', nonce: crypto.randomBytes(12).toString('hex'), at })).toString('base64url');
  return { body, at, code: 'GREQ1.' + body + '.' + check6(body) };
}

// pending: saved [{body, at}]. Returns the matching body, or throws an Error with a message for the user.
// After the new password is saved, delete that body from the database so the key works only once.
function checkKey(key, pending, app) {
  const p = String(key).replace(/\s+/g, '').split('.');
  if (p.length !== 3 || p[0] !== 'GKEY1' || check6(p[1]) !== p[2]) throw new Error('The key is not complete. Copy all of it and paste again');
  const sig = Buffer.from(p[1], 'base64url'), raw = Buffer.from(PUB, 'base64');
  const pub = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') } });
  for (const r of pending) {
    if (!(Date.now() - new Date(r.at) < DAYS * 864e5)) continue;
    const q = JSON.parse(Buffer.from(r.body, 'base64url'));
    if (q.app === app && q.mid === machineId() && crypto.verify('sha256', Buffer.from('GREEN-RESET-1|' + r.body), { key: pub, dsaEncoding: 'ieee-p1363' }, sig)) return r.body;
  }
  throw new Error('This key is not for this computer, or it was already used, or it is older than 7 days. Make a new request');
}
module.exports = { machineId, newLicenceId, makeRequest, checkKey };
