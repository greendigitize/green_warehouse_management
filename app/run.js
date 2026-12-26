// Green Warehouse Management supervisor: keeps the server running (auto restart) and writes logs to data\logs
'use strict';
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const DATA = process.env.GREEN_DATA || path.join(__dirname, '..', 'data');
const LOGS = path.join(DATA, 'logs');
fs.mkdirSync(LOGS, { recursive: true });
const logFile = path.join(LOGS, 'server.log');
function rotate() { try { if (fs.statSync(logFile).size > 5 * 1048576) fs.renameSync(logFile, logFile + '.1'); } catch (e) {} }
let fast = 0;
function start() {
  rotate();
  const out = fs.openSync(logFile, 'a');
  const t0 = Date.now();
  const child = spawn(process.execPath, ['--no-warnings', path.join(__dirname, 'server.js')], { cwd: __dirname, stdio: ['ignore', out, out], env: Object.assign({}, process.env, { GREEN_DATA: DATA }), windowsHide: true });
  child.on('exit', code => {
    fs.appendFileSync(logFile, `\n[${new Date().toISOString()}] server exited with code ${code}, restarting...\n`);
    fast = Date.now() - t0 < 10000 ? fast + 1 : 0;
    setTimeout(start, Math.min(60000, 2000 * (fast + 1)));
  });
}
start();
