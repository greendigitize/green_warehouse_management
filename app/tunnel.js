// Green Warehouse Management - World Wide access through a Cloudflare Tunnel (like ngrok)
// Uses cloudflared.exe placed by the admin in  data\bin\cloudflared.exe  (official download from Cloudflare).
'use strict';
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const C = require('./core');

const DEF = { enabled: 0, mode: 'quick', token: '', hostname: '' };
const BIN_DIR = path.join(C.DATA, 'bin');
const EXE = process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared';
const DIRS = [path.join(__dirname, '..', 'bin'), BIN_DIR, path.join(__dirname, '..')];
const BIN = path.join(BIN_DIR, EXE); // where the admin should put it
// find cloudflared in <install>\bin, data\bin or the install folder; also accepts names like
// "cloudflared.exe.exe" (Windows hidden extensions) or "cloudflared-windows-amd64.exe"
function findBin() {
  for (const d of DIRS) {
    let files = []; try { files = fs.readdirSync(d); } catch (e) { continue; }
    const exact = files.find(f => f.toLowerCase() === EXE);
    const any = exact || files.find(f => /^cloudflared.*(\.exe)?$/i.test(f) && !/\.(zip|msi|txt|log)$/i.test(f));
    if (any) { const p = path.join(d, any); try { if (fs.statSync(p).size > 1e6) return p; } catch (e) {} }
  }
  return null;
}
let proc = null, url = '', log = [], port = 8090, stopping = false, retry = null;

const settings = () => C.getSingle('remote', DEF);
function addLog(line) { for (const l of String(line).split(/\r?\n/)) if (l.trim()) { log.push(l.trim().slice(0, 300)); if (log.length > 60) log.shift(); } }
function status() {
  const s = settings();
  const found = findBin();
  // file was copied after "Enable" was saved: start now
  if (+s.enabled && !proc && found && !stopping && !retry) { try { start(); } catch (e) { addLog(e.message); } }
  return { enabled: +s.enabled, mode: s.mode, hostname: s.hostname, has_token: !!s.token, running: !!proc, url: s.mode === 'token' ? (s.hostname ? 'https://' + s.hostname.replace(/^https?:\/\//, '') : '') : url,
    binary: !!found, found_at: found, bin_path: BIN, log: log.slice(-25) };
}
function start() {
  const s = settings();
  if (proc) return status();
  const bin = findBin();
  if (!bin) throw new C.UserError(`cloudflared.exe not found. Put it here: ${BIN}`);
  clearTimeout(retry); retry = null;
  if (s.mode === 'token' && !s.token) throw new C.UserError('Paste the Cloudflare tunnel token first');
  stopping = false; url = ''; log = [];
  const args = s.mode === 'token' ? ['tunnel', '--no-autoupdate', 'run', '--token', s.token] : ['tunnel', '--no-autoupdate', '--url', `http://localhost:${port}`];
  addLog('Starting ' + bin);
  proc = spawn(bin, args, { windowsHide: true, cwd: path.dirname(bin) });
  const onData = d => { const t = String(d); addLog(t); const m = t.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i); if (m) url = m[0]; };
  const me = proc;
  me.stdout.on('data', onData); me.stderr.on('data', onData);
  me.on('error', e => addLog('ERROR ' + e.message));
  me.on('exit', code => {
    if (proc !== me) return; // an older, already replaced process
    addLog(`tunnel stopped (code ${code})`); proc = null; url = '';
    if (!stopping && +settings().enabled) retry = setTimeout(() => { retry = null; try { start(); } catch (e) { addLog(e.message); } }, 15000);
  });
  return status();
}
function stop() { stopping = true; clearTimeout(retry); retry = null; if (proc) { try { proc.kill(); } catch (e) {} } proc = null; url = ''; return status(); }
function save(body) {
  const s = settings();
  for (const k of ['enabled', 'mode', 'hostname']) if (k in body) s[k] = body[k];
  if (body.token && body.token !== '********') s.token = String(body.token).trim();
  s.enabled = s.enabled ? 1 : 0; if (!['quick', 'token'].includes(s.mode)) s.mode = 'quick';
  C.setSingle('remote', s);
  stop(); stopping = false;
  if (s.enabled) { try { start(); } catch (e) { addLog(e.message); } }
  return status();
}
function init(p) { port = p; fs.mkdirSync(BIN_DIR, { recursive: true }); if (+settings().enabled) setTimeout(() => { try { start(); } catch (e) { addLog(e.message); } }, 3000); }
process.on('exit', () => { if (proc) try { proc.kill(); } catch (e) {} });
module.exports = { init, status, start, stop, save, BIN };
