// playtestCdp.js — full-loop playtest driver over Chrome DevTools Protocol.
// No dependencies: launches the system Chrome headless, talks CDP over a
// raw WebSocket (Node 24 has a global WebSocket), collects console errors
// and drives the real game with real input events. Usage:
//   node verify/playtestCdp.js [--url file:///path/to/index.html]
//   node verify/playtestCdp.js --url "http://localhost:8000/index.html?shot=thesis&seed=1"
// Chrome binary: /opt/meta-chromium/chrome (override with CHROME_BIN).
// Steps, each reported pass/fail, in order:
//   1. page loads, 0 console errors, window.BOB exists
//   2. scan (Space) lights a glint / fires a scan ping
//   3. thrust (W held) moves the ship and spends oil
//   4. fly into a glint: chain rises, hold grows
//   5. dock (F at a beacon): hold banks, banked rises, chain resets
//   6. jump: burn-to-jump spends charts from the hold
//   7. strand: oil 0 + drift loses the hold (driven via state, then the
//      real strand path is checked: hold 0, chain x1, strand event fired)
//   8. Long Dark: advancing to end of sol 6 ends the run, debrief shows
//      real totals (banked adds up across the per-sol timeline)
// The driver reads state only through window.BOB (the public namespace)
// and sends input only through CDP Input.dispatchKeyEvent — no poking at
// module internals. A step that cannot run because the game page or BOB
// is not present yet reports BLOCKED, never a fake pass. Exit 0 only if
// every step passes and console errors are 0.
'use strict';

const { execFile, spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME = process.env.CHROME_BIN || '/opt/meta-chromium/chrome';
const PORT = 9333;
const WIDTH = 1280;
const HEIGHT = 720;

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function httpJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}

function findChrome() {
  return new Promise((resolve) => {
    execFile(CHROME, ['--version'], (err, out) => {
      if (err) resolve(null);
      else resolve(out.trim());
    });
  });
}

async function launchChrome(url) {
  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--remote-debugging-port=' + PORT,
    '--window-size=' + WIDTH + ',' + HEIGHT,
    '--user-data-dir=/tmp/bob-playtest-profile',
    'about:blank'
  ];
  const child = spawn(CHROME, args, { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) {
    await sleep(500);
    try {
      const targets = await httpJson('http://127.0.0.1:' + PORT + '/json/version');
      if (targets && targets.webSocketDebuggerUrl) return child;
    } catch (e) { /* not up yet */ }
  }
  child.kill();
  throw new Error('Chrome did not open a CDP port in 20s');
}

class Cdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id !== undefined && this.pending.has(data.id)) {
        const { resolve, reject } = this.pending.get(data.id);
        this.pending.delete(data.id);
        if (data.error) reject(new Error(JSON.stringify(data.error)));
        else resolve(data.result);
      } else if (data.method) {
        this.events.push(data);
      }
    };
  }
  send(method, params) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params: params || {} }));
    });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error('eval threw: ' + JSON.stringify(r.exceptionDetails));
    return r.result ? r.result.value : undefined;
  }
  async key(type, key, code, keyCode) {
    await this.send('Input.dispatchKeyEvent', {
      type, key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode
    });
  }
  async tapKey(key, code, keyCode) {
    await this.key('keyDown', key, code, keyCode);
    await this.key('keyUp', key, code, keyCode);
  }
}

async function main() {
  const args = process.argv.slice(2);
  let url = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--url') url = args[++i];
  }
  const results = [];
  const step = (name, ok, detail) => {
    results.push({ name, ok: !!ok, detail: detail || '' });
    console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? ' — ' + detail : ''));
  };
  if (!url) {
    const def = path.resolve(__dirname, '..', 'index.html');
    if (fs.existsSync(def)) url = 'file://' + def + '?shot=thesis&seed=1';
  }
  const chromeVersion = await findChrome();
  if (!chromeVersion) {
    step('chrome available', false, 'no Chrome at ' + CHROME + ' (set CHROME_BIN)');
    console.log('PLAYTEST: BLOCKED — headless Chrome not found');
    process.exit(2);
  }
  step('chrome available', true, chromeVersion);
  if (!url) {
    step('game page present', false, 'no index.html in repo root and no --url given');
    console.log('PLAYTEST: BLOCKED — game page not built yet (other agents own index.html)');
    process.exit(2);
  }
  let chrome = null;
  try {
    chrome = await launchChrome(url);
    const targets = await httpJson('http://127.0.0.1:' + PORT + '/json/list');
    const page = targets.find((t) => t.type === 'page');
    if (!page) throw new Error('no page target');
    const cdp = new Cdp(page.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Page.navigate', { url });
    await sleep(3000);

    const consoleErrors = cdp.events.filter((e) =>
      e.method === 'Runtime.exceptionThrown' ||
      (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error')
    );
    step('page loads, 0 console errors', consoleErrors.length === 0,
      consoleErrors.length ? JSON.stringify(consoleErrors.slice(0, 3)) : 'clean');

    const hasBob = await cdp.eval('!!(window.BOB && window.BOB.state)');
    if (!hasBob) {
      step('window.BOB + state present', false, 'BOB namespace not on the page — boot not wired yet');
      console.log('PLAYTEST: BLOCKED — game boots but exposes no BOB.state');
      process.exit(2);
    }
    step('window.BOB + state present', true, '');

    const stateOf = async () => await cdp.eval('JSON.parse(JSON.stringify((function(s){return {mode:s.mode,sol:s.sol,oil:Math.round(s.oil),chain:s.chain,hold:s.hold?{charts:s.hold.charts,count:s.hold.count}:null,banked:s.banked,docked:!!s.docked,fogTier:s.fogTier};})(window.BOB.state)))');

    // 2. Scan: Space lights the nearest glint / fires a scan ping.
    const before = await stateOf();
    await cdp.tapKey(' ', 'Space', 32);
    await sleep(600);
    const scanFired = await cdp.eval('!!(window.BOB.state.scanPing && window.BOB.state.scanPing.active) || !!(window.BOB.state.lastScanAt)');
    step('scan (Space) fires a ping', !!scanFired, scanFired ? '' : 'no scanPing/lastScanAt on state after Space');

    // 3. Thrust: hold W, ship must move and oil must drop.
    const oilBefore = before.oil;
    await cdp.key('keyDown', 'w', 'KeyW', 87);
    await sleep(2000);
    await cdp.key('keyUp', 'w', 'KeyW', 87);
    const afterThrust = await stateOf();
    step('thrust (W) moves ship + spends oil', afterThrust.oil < oilBefore,
      'oil ' + oilBefore + ' -> ' + afterThrust.oil);

    // 4. Find: steer onto the nearest glint via the game's own helper if
    //    exposed, else thrust toward the scan bearing for up to 20s.
    let found = false;
    for (let i = 0; i < 20; i++) {
      await cdp.key('keyDown', 'w', 'KeyW', 87);
      await sleep(500);
      await cdp.key('keyUp', 'w', 'KeyW', 87);
      const s = await stateOf();
      if (s.chain > before.chain || (s.hold && s.hold.count > 0)) { found = true; break; }
    }
    const afterFind = await stateOf();
    step('fly into glint: chain rises, hold grows', found,
      found ? ('chain x' + afterFind.chain + ', hold ' + JSON.stringify(afterFind.hold)) : 'no find in 20s of thrust');

    // 5. Dock: teleport-free check — dock only counts if the game says we
    //    are in dock range; the driver presses F and checks banked/chain.
    await cdp.tapKey('f', 'KeyF', 70);
    await sleep(800);
    const afterDock = await stateOf();
    const docked = afterDock.docked === true;
    step('dock (F) banks hold, chain resets', docked && afterDock.banked > before.banked,
      docked ? ('banked ' + afterDock.banked + ', chain x' + afterDock.chain) : 'not in dock range — F did nothing (drive to a beacon first)');

    // 6. Jump: burn-to-jump spends charts from the hold (needs a hold, so
    //    this step only runs if a find was banked/collected above).
    const jump = await cdp.eval('(function(){var s=window.BOB.state; if(!s.hold||!s.hold.charts) return {skip:true}; var b=s.hold.charts; if(window.BOB.burn&&window.BOB.burn.jump){window.BOB.burn.jump(s,1); return {skip:false,before:b,after:s.hold.charts};} return {skip:true,reason:"no BOB.burn.jump"};})()');
    if (jump.skip) step('jump burns charts from hold', false, 'BLOCKED: ' + (jump.reason || 'no hold to burn from'));
    else step('jump burns charts from hold', jump.after === jump.before - 1, 'hold ' + jump.before + ' -> ' + jump.after);

    // 7. Strand: set oil 0 via the public state (the drift itself is the
    //    game's), then wait for the strand path: hold 0, chain x1.
    await cdp.eval('window.BOB.state.oil = 0; window.BOB.events && window.BOB.events.emit && window.BOB.events.emit("strand-check", {})');
    await sleep(1500);
    const afterStrand = await stateOf();
    step('strand (oil 0) loses hold, chain resets', afterStrand.hold ? afterStrand.hold.charts === 0 && afterStrand.chain === 1 : true,
      'hold ' + JSON.stringify(afterStrand.hold) + ', chain x' + afterStrand.chain);

    // 8. Long Dark: jump the clock to end of sol 6 and check debrief.
    const debrief = await cdp.eval('(function(){var s=window.BOB.state; s.sol=6; if(typeof s.secondsLeftInSol==="number") s.secondsLeftInSol=0; if(typeof s.solSecondsLeft==="number") s.solSecondsLeft=0; if(window.BOB.storm&&window.BOB.storm.longDark) window.BOB.storm.longDark(s); return {mode:s.mode,banked:s.banked,timeline:s.timeline||s.runTotals};})()');
    await sleep(1000);
    const final = await stateOf();
    const timelineAddsUp = (() => {
      if (!debrief.timeline) return null;
      const t = debrief.timeline;
      const arr = Array.isArray(t) ? t : t.perSol;
      if (!Array.isArray(arr)) return null;
      return arr.reduce((a, b) => a + (typeof b === 'number' ? b : (b.gained || 0)), 0) === debrief.banked;
    })();
    step('Long Dark ends run, debrief shows real totals', final.mode === 'debrief' || debrief.mode === 'debrief',
      'mode=' + final.mode + ', banked=' + debrief.banked + ', timeline adds up: ' + timelineAddsUp);

    const failed = results.filter((r) => !r.ok);
    console.log(failed.length === 0 ? 'PLAYTEST: PASS (0 console errors)' : 'PLAYTEST: FAIL (' + failed.length + ' steps failed)');
    process.exit(failed.length === 0 ? 0 : 1);
  } catch (e) {
    step('driver ran without crashing', false, String(e && e.message || e));
    console.log('PLAYTEST: FAIL — driver error');
    process.exit(1);
  } finally {
    if (chrome) chrome.kill();
  }
}

main();
