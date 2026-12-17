// Green Warehouse Management - automatic backups: Local folder + 2nd folder/USB + Google Drive + MEGA (keeps last N copies each)
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const AdmZip = require('adm-zip');
const C = require('./core');

const DEF = { interval_hours: 6, keep: 3, local_dir: '', second_dir: '', gdrive_enabled: 0, gdrive_client_id: '', gdrive_client_secret: '', gdrive_refresh_token: '', gdrive_folder_id: '', mega_enabled: 0, mega_email: '', mega_password: '', last_backup: '' };
const FOLDER = 'Green Warehouse Backups';
let running = false;

const settings = () => C.getSingle('backup', DEF);
const localDir = s => s.local_dir || path.join(C.DATA, 'backups');
function log(msg, ok) {
  const l = C.getSingle('backup_log', { items: [] });
  l.items.unshift({ ts: C.now(), ok: ok ? 1 : 0, msg });
  l.items = l.items.slice(0, 40);
  C.setSingle('backup_log', l);
  console.log('[backup]', msg);
}
function pruneDir(dir, keep) {
  const files = fs.readdirSync(dir).filter(f => /^Green(ERP|WMS)-backup-.*\.zip$/.test(f)).sort().reverse();
  for (const f of files.slice(keep)) try { fs.unlinkSync(path.join(dir, f)); } catch (e) {}
}

async function createZip() {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const name = `GreenWMS-backup-${stamp}.zip`;
  const tmpDb = path.join(os.tmpdir(), `green-${Date.now()}.db`);
  C.db.exec(`VACUUM INTO '${tmpDb.replace(/'/g, "''")}'`);
  const zip = new AdmZip();
  zip.addLocalFile(tmpDb, '', 'green.db');
  for (const d of ['files', 'templates']) { const p = path.join(C.DATA, d); if (fs.existsSync(p)) zip.addLocalFolder(p, d); }
  zip.addFile('backup-info.json', Buffer.from(JSON.stringify({ app: 'Green Warehouse Management', created: C.now(), host: os.hostname() }, null, 1)));
  const buf = zip.toBuffer();
  fs.unlinkSync(tmpDb);
  return { name, buf };
}

/* ---------- Google Drive (OAuth2, drive.file scope) ---------- */
async function gToken(s) {
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: s.gdrive_client_id, client_secret: s.gdrive_client_secret, refresh_token: s.gdrive_refresh_token, grant_type: 'refresh_token' }) });
  const j = await r.json(); if (!j.access_token) throw new Error('Google token error: ' + JSON.stringify(j)); return j.access_token;
}
async function gFolder(tok, s) {
  if (s.gdrive_folder_id) {
    const r = await fetch(`https://www.googleapis.com/drive/v3/files/${s.gdrive_folder_id}?fields=id,trashed`, { headers: { Authorization: 'Bearer ' + tok } });
    if (r.ok) { const j = await r.json(); if (!j.trashed) return j.id; }
  }
  const cr = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' }) });
  const j = await cr.json(); if (!j.id) throw new Error('Drive folder error: ' + JSON.stringify(j));
  const cur = settings(); cur.gdrive_folder_id = j.id; C.setSingle('backup', cur);
  return j.id;
}
async function gUpload(s, name, buf) {
  const tok = await gToken(s);
  const folder = await gFolder(tok, s);
  const boundary = 'green' + Date.now();
  const meta = JSON.stringify({ name, parents: [folder] });
  const body = Buffer.concat([Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: application/zip\r\n\r\n`), buf, Buffer.from(`\r\n--${boundary}--`)]);
  const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'multipart/related; boundary=' + boundary }, body });
  const j = await r.json(); if (!j.id) throw new Error('Drive upload error: ' + JSON.stringify(j));
  const q = encodeURIComponent(`'${folder}' in parents and trashed=false and name contains 'GreenWMS-backup-'`);
  const l = await (await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime desc&fields=files(id,name)&pageSize=100`, { headers: { Authorization: 'Bearer ' + tok } })).json();
  for (const f of (l.files || []).slice(s.keep || 3)) await fetch(`https://www.googleapis.com/drive/v3/files/${f.id}`, { method: 'DELETE', headers: { Authorization: 'Bearer ' + tok } });
}
function gAuthUrl(s, redirect) {
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: s.gdrive_client_id, redirect_uri: redirect, response_type: 'code',
    scope: 'https://www.googleapis.com/auth/drive.file', access_type: 'offline', prompt: 'consent' });
}
async function gCallback(code, redirect) {
  const s = settings();
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: s.gdrive_client_id, client_secret: s.gdrive_client_secret, redirect_uri: redirect, grant_type: 'authorization_code' }) });
  const j = await r.json();
  if (!j.refresh_token) throw new Error('Google did not return a refresh token: ' + JSON.stringify(j));
  s.gdrive_refresh_token = j.refresh_token; s.gdrive_enabled = 1; s.gdrive_folder_id = '';
  C.setSingle('backup', s);
}

/* ---------- MEGA ---------- */
async function megaUpload(s, name, buf) {
  const { Storage } = require('megajs');
  const storage = await new Storage({ email: s.mega_email, password: s.mega_password, autologin: true }).ready;
  try {
    let folder = storage.root.children && storage.root.children.find(f => f.directory && f.name === FOLDER);
    if (!folder) folder = await storage.mkdir(FOLDER);
    await folder.upload({ name, size: buf.length, allowUploadBuffering: true }, buf).complete;
    const old = (folder.children || []).filter(f => !f.directory && /^Green(ERP|WMS)-backup-/.test(f.name)).sort((a, b) => b.name.localeCompare(a.name)).slice(s.keep || 3);
    for (const f of old) await f.delete(true);
  } finally { try { storage.close(); } catch (e) {} }
}

async function run(manual) {
  if (running) throw new C.UserError('A backup is already running');
  running = true;
  const s = settings(); const keep = Math.max(1, +s.keep || 3); const out = [];
  try {
    const { name, buf } = await createZip();
    const ld = localDir(s); fs.mkdirSync(ld, { recursive: true });
    fs.writeFileSync(path.join(ld, name), buf); pruneDir(ld, keep); out.push('Local OK');
    if (s.second_dir) {
      try { fs.mkdirSync(s.second_dir, { recursive: true }); fs.writeFileSync(path.join(s.second_dir, name), buf); pruneDir(s.second_dir, keep); out.push('2nd folder OK'); }
      catch (e) { out.push('2nd folder FAILED: ' + e.message); }
    }
    if (+s.gdrive_enabled && s.gdrive_refresh_token) {
      try { await gUpload(s, name, buf); out.push('Google Drive OK'); } catch (e) { out.push('Google Drive FAILED: ' + e.message); }
    }
    if (+s.mega_enabled && s.mega_email) {
      try { await megaUpload(s, name, buf); out.push('MEGA OK'); } catch (e) { out.push('MEGA FAILED: ' + e.message); }
    }
    const cur = settings(); cur.last_backup = C.now(); C.setSingle('backup', cur);
    const msg = `${manual ? 'Manual' : 'Auto'} backup ${name} (${(buf.length / 1048576).toFixed(2)} MB): ` + out.join(' | ');
    log(msg, !out.some(x => x.includes('FAILED')));
    return { name, msg };
  } catch (e) { log('Backup FAILED: ' + e.message, false); throw e; }
  finally { running = false; }
}

function listLocal() {
  const d = localDir(settings()); if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter(f => /^Green(ERP|WMS)-backup-.*\.zip$/.test(f)).sort().reverse().map(f => ({ name: f, size: fs.statSync(path.join(d, f)).size }));
}
function localFile(name) {
  const p = path.join(localDir(settings()), path.basename(name));
  if (!/^Green(ERP|WMS)-backup-.*\.zip$/.test(path.basename(name)) || !fs.existsSync(p)) throw new C.UserError('Backup file not found', 404);
  return p;
}
function restore(buf) {
  const zip = new AdmZip(buf);
  const dbEntry = zip.getEntry('green.db');
  if (!dbEntry) throw new C.UserError('Not a Green Warehouse Management backup file');
  // safety copy first
  const safety = path.join(C.DATA, 'backups', `before-restore-${Date.now()}.db`);
  C.db.exec(`VACUUM INTO '${safety.replace(/'/g, "''")}'`);
  C.close();
  for (const ext of ['', '-wal', '-shm']) try { fs.unlinkSync(C.DB_PATH + ext); } catch (e) {}
  fs.writeFileSync(C.DB_PATH, dbEntry.getData());
  for (const e of zip.getEntries()) {
    if (e.isDirectory || !/^(files|templates)\//.test(e.entryName) || e.entryName.includes('..')) continue;
    const p = path.join(C.DATA, e.entryName); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, e.getData());
  }
  C.open();
  log('Restored from backup (safety copy: ' + path.basename(safety) + ')', true);
}

function start() {
  const tick = () => {
    const s = settings(); const h = +s.interval_hours || 0; if (!h) return;
    const last = s.last_backup ? new Date(s.last_backup.replace(' ', 'T') + 'Z').getTime() : 0;
    if (Date.now() - last >= h * 3600e3) run(false).catch(() => {});
  };
  setTimeout(tick, 60e3);
  setInterval(tick, 10 * 60e3);
}
module.exports = { DEF, settings, run, listLocal, localFile, restore, start, gAuthUrl, gCallback };
