// cosmeticCheck.js — geometric proof for the cosmetic fixes.
// Loads the whole game in Node (same sandbox as nodeHarness.js) but
// with a RECORDING 2D context: every fillText / fillRect is logged in
// SCREEN space (the camera translate/scale is tracked through the
// save/restore stack), together with its font / fillStyle / textAlign.
// The output JSON is checked by a second step (PIL + DejaVu metrics,
// the widest fallback font) for: no two texts on the same row overlap,
// no text runs off the canvas, button labels fit their buttons, the
// debrief backdrop is a full-canvas opaque fill drawn before any
// debrief text, and beacon labels are hidden exactly when their
// screen rect would hit the HUD band.
// Usage: node verify/cosmeticCheck.js [--out /tmp/cosmetic-calls.json]
// Exit 0 only if every scenario renders without errors.
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const GAME = path.join(ROOT, 'game');
const OUT = (process.argv.find((a) => a.startsWith('--out=')) || '--out=/tmp/cosmetic-calls.json').split('=')[1];

// ---- recording 2D context (tracks the transform stack) ----
function matIdentity() { return [1, 0, 0, 1, 0, 0]; }
function matMul(m, n) {
  return [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]
  ];
}
function matPoint(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }

class RecCtx {
  constructor(canvas, calls) {
    this.canvas = canvas;
    this.calls = calls;
    this._m = matIdentity();
    this._stack = [];
    this._path = [];
    this._clip = null;
    this.fillStyle = '#000';
    this.strokeStyle = '#000';
    this.lineWidth = 1;
    this.font = '10px sans-serif';
    this.textAlign = 'left';
    this.textBaseline = 'alphabetic';
    this.globalAlpha = 1;
    this.shadowColor = 'transparent';
    this.shadowBlur = 0;
    this.shadowOffsetX = 0;
    this.shadowOffsetY = 0;
    this.lineCap = 'butt';
    this.lineJoin = 'miter';
    this.lineDashOffset = 0;
  }
  save() { this._stack.push({ m: this._m.slice(), clip: this._clip ? this._clip.slice() : null }); }
  restore() {
    if (this._stack.length) {
      const s = this._stack.pop();
      this._m = s.m;
      this._clip = s.clip;
    }
  }
  translate(x, y) { this._m = matMul(this._m, [1, 0, 0, 1, x, y]); }
  scale(x, y) { this._m = matMul(this._m, [x, 0, 0, y, 0, 0]); }
  rotate(a) { const c = Math.cos(a), s = Math.sin(a); this._m = matMul(this._m, [c, s, -s, c, 0, 0]); }
  setTransform(a, b, c, d, e, f) { this._m = [a, b, c, d, e, f]; }
  _pt(x, y) { return matPoint(this._m, x, y); }
  _pushPt(x, y) { const p = this._pt(x, y); this._path.push(p); }
  _pathBox() {
    if (!this._path.length) return null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of this._path) {
      x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]);
      x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
    }
    return [x0, y0, x1, y1];
  }
  fillText(text, x, y) {
    const p = this._pt(x, y);
    this.calls.push({
      kind: 'text', text: String(text), x: p[0], y: p[1],
      font: this.font, fill: this.fillStyle, align: this.textAlign,
      baseline: this.textBaseline, alpha: this.globalAlpha,
      clip: this._clip ? this._clip.slice() : null
    });
  }
  // Outlined text occupies the same box as filled text.
  strokeText(text, x, y) {
    const p = this._pt(x, y);
    this.calls.push({
      kind: 'text', text: String(text), x: p[0], y: p[1],
      font: this.font, fill: this.strokeStyle, align: this.textAlign,
      baseline: this.textBaseline, alpha: this.globalAlpha, stroke: true,
      clip: this._clip ? this._clip.slice() : null
    });
  }
  fillRect(x, y, w, h) {
    const p1 = this._pt(x, y), p2 = this._pt(x + w, y + h);
    this.calls.push({
      kind: 'rect', x: Math.min(p1[0], p2[0]), y: Math.min(p1[1], p2[1]),
      w: Math.abs(p2[0] - p1[0]), h: Math.abs(p2[1] - p1[1]),
      fill: this.fillStyle, alpha: this.globalAlpha,
      clip: this._clip ? this._clip.slice() : null
    });
  }
  // Path building: record screen-space points so fill()/clip() can
  // report the panel's bounding box (panels are paths, not fillRects).
  beginPath() { this._path = []; }
  moveTo(x, y) { this._pushPt(x, y); }
  lineTo(x, y) { this._pushPt(x, y); }
  arc(x, y, r) {
    this._pushPt(x - r, y - r); this._pushPt(x + r, y + r);
  }
  arcTo(x1, y1, x2, y2) { this._pushPt(x1, y1); this._pushPt(x2, y2); }
  ellipse(x, y, rx, ry) { this._pushPt(x - rx, y - ry); this._pushPt(x + rx, y + ry); }
  bezierCurveTo(x1, y1, x2, y2, x, y) { this._pushPt(x1, y1); this._pushPt(x2, y2); this._pushPt(x, y); }
  quadraticCurveTo(x1, y1, x, y) { this._pushPt(x1, y1); this._pushPt(x, y); }
  rect(x, y, w, h) {
    this._pushPt(x, y); this._pushPt(x + w, y); this._pushPt(x, y + h); this._pushPt(x + w, y + h);
  }
  closePath() {}
  fill() {
    const b = this._pathBox();
    if (b) {
      this.calls.push({
        kind: 'fill', x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1],
        fill: this.fillStyle, alpha: this.globalAlpha,
        clip: this._clip ? this._clip.slice() : null
      });
    }
    this._path = [];
  }
  stroke() { this._path = []; }
  clip() {
    const b = this._pathBox();
    if (b) {
      if (this._clip) {
        this._clip = [
          Math.max(this._clip[0], b[0]), Math.max(this._clip[1], b[1]),
          Math.min(this._clip[2], b[2]), Math.min(this._clip[3], b[3])
        ];
      } else {
        this._clip = b;
      }
    }
    this._path = [];
  }
  transform(a, b, c, d, e, f) { this._m = matMul(this._m, [a, b, c, d, e, f]); }
  resetTransform() { this._m = matIdentity(); }
  getTransform() { return { a: this._m[0], b: this._m[1], c: this._m[2], d: this._m[3], e: this._m[4], f: this._m[5] }; }
  clearRect() {} strokeRect() {} drawImage() {}
  setLineDash() {} getLineDash() { return []; }
  measureText() { return { width: 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }; }
  createLinearGradient() { return { addColorStop() {} }; }
  createRadialGradient() { return { addColorStop() {} }; }
  createPattern() { return {}; }
  getImageData() { return { data: new Uint8ClampedArray(4), width: 1, height: 1 }; }
}

function fakeCanvas(w, h, calls) {
  const c = {
    width: w || 1280, height: h || 720,
    style: {}, dataset: {}, _listeners: {},
    getContext: (kind) => (kind === '2d' ? new RecCtx(c, calls) : null),
    addEventListener(ev, fn) { (c._listeners[ev] = c._listeners[ev] || []).push(fn); },
    removeEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: c.width, height: c.height }),
    toDataURL: () => 'data:image/png;base64,'
  };
  return c;
}

// ---- fake DOM / audio / rAF (same shape as nodeHarness.js) ----
const calls = [];
const mainCanvas = fakeCanvas(1280, 720, calls);
const fakeButton = () => ({ addEventListener() {}, removeEventListener() {}, style: {}, disabled: false });
const listeners = {};
const documentStub = {
  readyState: 'complete',
  getElementById: (id) => (id === 'game' ? mainCanvas : fakeButton()),
  createElement: (tag) => (tag === 'canvas' ? fakeCanvas(256, 256, calls) : { style: {}, getContext: () => null, addEventListener() {} }),
  addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
  removeEventListener: () => {},
  querySelector: () => null,
  body: { appendChild() {}, style: {} }
};
class FakeAudioNode { connect() {} disconnect() {} start() {} stop() {} }
class FakeAudioContext {
  constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
  createOscillator() { const o = new FakeAudioNode(); o.frequency = { value: 440, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }; o.type = 'sine'; return o; }
  createGain() { const g = new FakeAudioNode(); g.gain = { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }; return g; }
  resume() { return Promise.resolve(); }
}
let rafCallback = null;
let rafId = 0;
function requestAnimationFrame(fn) { rafCallback = fn; return ++rafId; }
function cancelAnimationFrame() { rafCallback = null; }

function main() {
  const html = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8');
  const ORDER = [];
  const re = /<script\s+src="([^"]+)"/g;
  let m;
  while ((m = re.exec(html)) !== null) ORDER.push(m[1]);

  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    URLSearchParams, Math, JSON, Object, Array, Number, String, Boolean,
    Error, TypeError, ReferenceError, RangeError,
    Map, Set, WeakMap, Promise, Proxy, Reflect, Symbol, Date,
    requestAnimationFrame, cancelAnimationFrame,
    performance: { now: () => Date.now() },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    AudioContext: FakeAudioContext, webkitAudioContext: FakeAudioContext,
    navigator: { userAgent: 'node-cosmetic-check' },
    addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
    removeEventListener: () => {},
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.document = documentStub;
  sandbox.location = { search: '?shot=thesis&seed=1', href: 'http://localhost/game/index.html' };
  sandbox.window.location = sandbox.location;
  vm.createContext(sandbox);

  let loadErrors = [];
  for (const rel of ORDER) {
    // Strip any ?v= cache-buster (index.html versions local scripts on
    // every deploy so browsers/CDN fetch fresh JS); the file on disk
    // has no query string.
    const file = path.join(GAME, rel.split('?')[0].split('#')[0]);
    if (!fs.existsSync(file)) { loadErrors.push(rel + ' MISSING'); continue; }
    try {
      vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: rel });
    } catch (e) {
      loadErrors.push(rel + ': ' + e.message);
    }
  }
  console.log('loaded ' + ORDER.length + ' modules, load errors: ' + loadErrors.length);
  loadErrors.slice(0, 10).forEach((e) => console.log('  LOAD FAIL: ' + e));
  if (loadErrors.length > 0) { console.log('COSMETIC: FAIL (load)'); process.exit(1); }

  const BOB = sandbox.BOB;
  if (!BOB || !BOB.state) { console.log('COSMETIC: FAIL — BOB.state missing after boot'); process.exit(1); }

  const scenarios = {};
  let frameTs = 16;
  function drive(n) {
    for (let f = 0; f < n; f++) {
      frameTs += 16;
      if (rafCallback) { const cb = rafCallback; rafCallback = null; cb(frameTs); }
      else if (BOB.core.loop && BOB.core.loop.tick) BOB.core.loop.tick(frameTs);
    }
  }
  function snap(name) {
    scenarios[name] = calls.splice(0, calls.length);
  }
  function keyDown(k) { (listeners.keydown || []).forEach((fn) => fn({ key: k, preventDefault() {} })); }
  function keyUp(k) { (listeners.keyup || []).forEach((fn) => fn({ key: k, preventDefault() {} })); }
  function tap(k) { keyDown(k); drive(2); keyUp(k); drive(2); }

  let failures = 0;
  // 1. The four staged shots (exactly one drawn frame each, so a
  // second frame's world pass can never be mistaken for a leak past
  // the debrief backdrop).
  for (const shot of ['thesis', 'decision', 'stranded', 'debrief']) {
    try {
      BOB.core.gameState.setupShot(shot, 1);
      drive(1);
      snap(shot);
      console.log('  shot ' + shot + ': ' + scenarios[shot].length + ' draw calls recorded');
    } catch (e) {
      console.log('  FAIL ' + shot + ': ' + e.message);
      failures += 1;
    }
  }

  // 2. Live play, ship parked next to the home beacon (Brinegate at
  // world 1600,900): its name plate + DOCK line must be drawn.
  try {
    BOB.core.gameState.resetRun(1);
    const s = BOB.state;
    s.ship.x = 1600; s.ship.y = 900; s.ship.vx = 0; s.ship.vy = 0;
    drive(4);
    snap('live_at_beacon');
    console.log('  live_at_beacon: ' + scenarios.live_at_beacon.length + ' draw calls recorded');
  } catch (e) {
    console.log('  FAIL live_at_beacon: ' + e.message);
    failures += 1;
  }

  // 3. Live play, camera parked so a beacon sits at screen (1100,-20)
  // (the exact bug-2 collision: its DOCK line used to land on the
  // FEATS block). Teleport the ship so the camera puts Driftspire
  // (world 2100,520) there: cam = ship - (640,360) => ship (1740,880)
  // gives Driftspire at screen (2100-1100, 520-520) = (1000,0);
  // ship (1760,900) gives cam (1120,540), Driftspire at (980,-20).
  // Use ship (1760,900): Driftspire screen (980,-20), DOCK line would
  // have been at y=64, inside the top bar.
  try {
    BOB.core.gameState.resetRun(1);
    const s = BOB.state;
    s.ship.x = 1760; s.ship.y = 900; s.ship.vx = 0; s.ship.vy = 0;
    drive(6);
    snap('live_beacon_top_edge');
    console.log('  live_beacon_top_edge: ' + scenarios.live_beacon_top_edge.length + ' draw calls recorded');
  } catch (e) {
    console.log('  FAIL live_beacon_top_edge: ' + e.message);
    failures += 1;
  }

  // 4. Live play, press M to open the decision screen (same layout as
  // the staged decision shot, but from live state).
  try {
    BOB.core.gameState.resetRun(1);
    tap('m');
    drive(2);
    snap('live_decision');
    console.log('  live_decision: ' + scenarios.live_decision.length + ' draw calls recorded');
  } catch (e) {
    console.log('  FAIL live_decision: ' + e.message);
    failures += 1;
  }

  fs.writeFileSync(OUT, JSON.stringify({ scenarios }, null, 1));
  console.log('wrote ' + OUT);
  if (failures > 0) { console.log('COSMETIC: FAIL'); process.exit(1); }
  console.log('COSMETIC: ALL SCENARIOS RENDERED');
}

main();
