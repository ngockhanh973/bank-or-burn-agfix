// captureShots.js — capture the 4 reference shots from the running game
// over Chrome DevTools Protocol, and report console errors.
// No dependencies: launches system Chrome headless, talks CDP over a raw
// WebSocket (Node 24 has a global WebSocket).
// Usage:
//   node verify/captureShots.js [--base http://localhost:8123] [--out screenshots]
// Chrome binary: /opt/meta-chromium/chrome (override with CHROME_BIN).
// For each shot (thesis, decision, stranded, debrief, seed=1) it navigates,
// waits for the canvas to settle, captures a 1280x720 PNG, and saves it.
// Exit 0 only if all 4 shots were captured and console errors are 0.
'use strict';

const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME = process.env.CHROME_BIN || '/opt/meta-chromium/chrome';
const CDP_PORT = 9334;
const SHOTS = ['thesis', 'decision', 'stranded', 'debrief'];
const WAIT_MS = 3500;

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}

async function startChrome() {
  const child = spawn(CHROME, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--remote-debugging-port=' + CDP_PORT,
    '--window-size=1280,720',
    '--user-data-dir=/tmp/bob-capture-profile',
    'about:blank'
  ], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) {
    await wait(500);
    try {
      const v = await getJson('http://127.0.0.1:' + CDP_PORT + '/json/version');
      if (v && v.webSocketDebuggerUrl) return { child, wsUrl: v.webSocketDebuggerUrl };
    } catch (e) { /* not up yet */ }
  }
  child.kill();
  throw new Error('Chrome did not open a CDP port in 20s');
}

// Minimal CDP client: one socket, id-keyed calls, event log.
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 0;
    const waiting = new Map();
    const client = {
      errors: [],
      call(method, params) {
        const id = ++nextId;
        return new Promise((res, rej) => {
          waiting.set(id, { res, rej });
          ws.send(JSON.stringify({ id, method, params: params || {} }));
        });
      },
      async run(js) {
        const r = await this.call('Runtime.evaluate', { expression: js, returnByValue: true, awaitPromise: true });
        if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails).exception);
        return r.result ? r.result.value : undefined;
      }
    };
    ws.onopen = () => resolve(client);
    ws.onerror = (e) => reject(new Error('websocket error: ' + e.message));
    ws.onmessage = (msg) => {
      const d = JSON.parse(msg.data);
      if (d.id !== undefined && waiting.has(d.id)) {
        const w = waiting.get(d.id);
        waiting.delete(d.id);
        if (d.error) w.rej(new Error(JSON.stringify(d.error)));
        else w.res(d.result);
      } else if (d.method === 'Runtime.exceptionThrown') {
        client.errors.push('EXCEPTION: ' + JSON.stringify(d.params.exceptionDetails));
      } else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') {
        client.errors.push('CONSOLE.ERROR: ' + d.params.args.map((a) => a.value || a.description || '').join(' '));
      }
    };
  });
}

async function main() {
  const argv = process.argv.slice(2);
  let base = 'http://localhost:8123';
  let outDir = 'screenshots';
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--base') base = argv[++i];
    if (argv[i] === '--out') outDir = argv[++i];
  }
  fs.mkdirSync(outDir, { recursive: true });

  const { child, wsUrl } = await startChrome();
  let failures = [];
  try {
    const cdp = await connect(wsUrl);
    await cdp.call('Page.enable');
    await cdp.call('Runtime.enable');
    await cdp.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

    for (const shot of SHOTS) {
      const url = base + '/index.html?shot=' + shot + '&seed=1';
      await cdp.call('Page.navigate', { url });
      await wait(WAIT_MS);
      // Confirm the game booted and the canvas painted.
      const booted = await cdp.run('!!(window.BOB && window.BOB.state && document.querySelector("canvas"))');
      const shotMode = await cdp.run('window.BOB && window.BOB.state && window.BOB.state.mode');
      const pic = await cdp.call('Page.captureScreenshot', { format: 'png' });
      const file = path.join(outDir, 'shot-' + shot + '.png');
      fs.writeFileSync(file, Buffer.from(pic.data, 'base64'));
      const size = fs.statSync(file).size;
      console.log(shot + ': ' + file + ' (' + size + ' bytes), booted=' + booted + ', mode=' + shotMode);
      if (!booted || size < 5000) failures.push(shot + ' (booted=' + booted + ', size=' + size + ')');
    }

    console.log('console errors: ' + cdp.errors.length);
    cdp.errors.slice(0, 10).forEach((e) => console.log('  ' + e));
    if (cdp.errors.length > 0) failures.push(cdp.errors.length + ' console errors');
  } finally {
    child.kill();
  }

  if (failures.length > 0) {
    console.log('CAPTURE: FAIL — ' + failures.join('; '));
    process.exit(1);
  }
  console.log('CAPTURE: ALL 4 SHOTS OK, 0 console errors');
  process.exit(0);
}

main().catch((e) => { console.error('CAPTURE ERROR: ' + e.message); process.exit(2); });
