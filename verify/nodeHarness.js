// nodeHarness.js — run the whole game in Node with a fake DOM/canvas and
// verify the 4 shot states render without errors and with the right numbers.
// No browser needed. The fake 2D context absorbs every draw call (Proxy)
// but returns sensible values where code reads them back (measureText,
// gradients, canvas size), so wiring/field-name/reference errors surface
// as real exceptions instead of silent no-ops.
// Usage: node verify/nodeHarness.js [--frames N] [--shot thesis|decision|stranded|debrief|all]
// Exit 0 only if every shot boots, ticks, draws, and matches its reference numbers.
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const GAME = path.join(ROOT, 'game');
const FRAMES = parseInt((process.argv.find((a) => a.startsWith('--frames=')) || '--frames=10').split('=')[1], 10);
const SHOT_ARG = (process.argv.find((a) => a.startsWith('--shot=')) || '--shot=all').split('=')[1];
const SHOTS = SHOT_ARG === 'all' ? ['thesis', 'decision', 'stranded', 'debrief'] : [SHOT_ARG];

// ---- fake 2D context: absorbs all calls, sane read-backs ----
function fakeGradient() { return { addColorStop() {} }; }
function fakeContext(canvas) {
  return new Proxy({}, {
    get(t, prop) {
      if (prop === 'canvas') return canvas;
      if (prop === 'measureText') return () => ({ width: 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 });
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => fakeGradient();
      if (prop === 'createPattern') return () => ({});
      if (prop === 'getImageData') return () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 });
      if (prop === 'getLineDash') return () => [];
      if (typeof prop === 'string') return (...args) => undefined;
      return undefined;
    },
    set(t, prop, v) { t[prop] = v; return true; }
  });
}

function fakeCanvas(w, h) {
  const c = {
    width: w || 1280, height: h || 720,
    style: {}, dataset: {},
    _listeners: {},
    getContext: (kind) => (kind === '2d' ? fakeContext(c) : null),
    addEventListener(ev, fn) { (c._listeners[ev] = c._listeners[ev] || []).push(fn); },
    removeEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: c.width, height: c.height }),
    toDataURL: () => 'data:image/png;base64,'
  };
  return c;
}

// ---- fake DOM ----
const mainCanvas = fakeCanvas(1280, 720);
const fakeButton = () => ({ addEventListener() {}, removeEventListener() {}, style: {}, disabled: false });
const listeners = {};
const documentStub = {
  readyState: 'complete',
  getElementById: (id) => (id === 'game' ? mainCanvas : fakeButton()),
  createElement: (tag) => (tag === 'canvas' ? fakeCanvas(256, 256) : { style: {}, getContext: () => null, addEventListener() {} }),
  addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
  removeEventListener: () => {},
  querySelector: () => null,
  body: { appendChild() {}, style: {} }
};

// ---- fake audio ----
class FakeAudioNode { connect() {} disconnect() {} start() {} stop() {} }
class FakeAudioContext {
  constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
  createOscillator() { const o = new FakeAudioNode(); o.frequency = { value: 440, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }; o.type = 'sine'; return o; }
  createGain() { const g = new FakeAudioNode(); g.gain = { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }; return g; }
  resume() { return Promise.resolve(); }
}

// ---- rAF: capture the callback, drive frames manually ----
let rafCallback = null;
let rafId = 0;
function requestAnimationFrame(fn) { rafCallback = fn; return ++rafId; }
function cancelAnimationFrame() { rafCallback = null; }

// ---- script load order (same as game/index.html) ----
const ORDER = [
  'core/namespace.js', 'core/constants.js', 'core/seededRandom.js', 'core/math2d.js',
  'core/events.js', 'core/input.js', 'core/camera.js', 'core/solClock.js',
  'core/saveRun.js', 'core/gameState.js',
  'audio/audioEngine.js', 'audio/pingSound.js', 'audio/bankChime.js', 'audio/strandSting.js',
  'chain/chainState.js', 'chain/chainMultiplier.js', 'chain/chainTrail.js', 'chain/chainBreak.js',
  'chain/chainForecast.js', 'chain/chainHold.js', 'chain/chainMilestones.js', 'chain/chainAnalytics.js',
  'burn/jumpCost.js', 'burn/routeGraph.js', 'burn/routePlanner.js', 'burn/burnExecutor.js',
  'burn/burnLedger.js', 'burn/burnEffects.js', 'burn/coursePlotter.js',
  'oil/oilTank.js', 'oil/thrustPhysics.js', 'oil/oilShop.js', 'oil/driftMonitor.js',
  'oil/oilTelemetry.js', 'oil/oilParticles.js',
  'fog/fogTiers.js', 'fog/fogTimeline.js', 'fog/fogFront.js', 'fog/fogSwallow.js', 'fog/fogWall.js', 'fog/fogBanks.js',
  'fog/fogDrift.js', 'fog/fogVisibility.js', 'fog/fogHazards.js', 'fog/fogShaderCanvas.js', 'fog/fogPressure.js',
  'beacon/beaconData.js', 'beacon/beaconState.js', 'beacon/docking.js', 'beacon/banking.js',
  'beacon/bankInterest.js', 'beacon/beaconDoom.js', 'beacon/beaconRouteHint.js', 'beacon/beaconServices.js', 'beacon/beaconLights.js',
  'refit/refitCatalog.js', 'refit/refitEffects.js', 'refit/refitHistory.js', 'refit/refitRecommendations.js',
  'refit/refitShop.js', 'refit/refitState.js', 'refit/refitSummary.js', 'refit/refitVisuals.js',
  'find/findKinds.js', 'find/systemsCatalog.js', 'find/sitesCatalog.js', 'find/discoveryLog.js',
  'find/findCollector.js', 'find/findPopups.js', 'find/glintBeaconCue.js', 'find/scanPing.js',
  'find/siteMetrics.js', 'find/siteSpawner.js', 'find/siteState.js', 'find/worldDatasheets.js',
  'feat/featsCatalog.js', 'feat/featCategories.js', 'feat/featProgress.js', 'feat/featRewards.js',
  'feat/featToast.js', 'feat/featTracker.js',
  'storm/debriefBuilder.js', 'storm/longDark.js', 'storm/rankCalculator.js', 'storm/solArc.js',
  'storm/stormClockUi.js', 'storm/stormEvents.js',
  'diagnostic/counters.js', 'diagnostic/decisionDilemma.js', 'diagnostic/forecastEngine.js', 'diagnostic/liveAdvice.js',
  'diagnostic/postmortem.js', 'diagnostic/riskMeter.js', 'diagnostic/storyCallouts.js',
  'diagnostic/telemetryRecorder.js', 'diagnostic/whyStranded.js',
  'rival/rivalNames.js', 'rival/rivalState.js', 'rival/rivalAi.js', 'rival/rivalBoard.js',
  'crew/crew.js', 'crew/ileen.js', 'crew/bram.js', 'crew/yuki.js', 'crew/crewRender.js', 'crew/crewLines.js',
  'timeskip/timeSkip.js', 'timeskip/skipUi.js', 'timeskip/skipEffects.js',
  'render/canvasManager.js', 'render/nebulaBackdrop.js', 'render/starfieldRender.js',
  'render/planetLimbRender.js', 'render/worldRender.js', 'render/fogRender.js',
  'render/beaconRender.js', 'render/glintRender.js', 'render/scanPingRender.js',
  'render/thrustPlumeRender.js', 'render/shipRender.js', 'render/chainRender.js',
  'render/lightPoolsRender.js', 'render/sceneComposer.js',
  'entities/shipEntity.js', 'entities/beaconEntity.js', 'entities/glintEntity.js',
  'entities/gasGiantLimb.js', 'entities/lanternLight.js', 'entities/lanternStar.js',
  'entities/ambientComets.js', 'entities/debrisDust.js', 'entities/worldArchetypes.js',
  'entities/worldTextureCache.js',
  'ui/uiTheme.js', 'ui/oneRuleBanner.js', 'ui/topBar.js', 'ui/decisionBanner.js',
  'ui/decisionModalUi.js', 'ui/discoveryLogUi.js', 'ui/firstMoveHint.js', 'ui/forecastPanelUi.js',
  'ui/pauseUi.js', 'ui/refitShopUi.js', 'ui/routeCardsUi.js', 'ui/starChartUi.js',
  'ui/strandedUi.js', 'ui/debriefUi.js', 'ui/controlsGridUi.js', 'ui/tooltipUi.js',
  'ui/titleScreenUi.js', 'ui/discoveryBannerUi.js', 'ui/thesisHeroUi.js',
  'core/loop.js', 'core/boot.js'
];

// ---- reference numbers per shot (from ARCHITECTURE.md) ----
// Bank interest (mechanic #5): thesis/decision/stranded banked 775
// (746 finds + 29 interest), debrief banked 1,299 (1,234 finds + 65
// interest). Rivals earn no interest, routes and +189 are find values.
const EXPECT = {
  thesis: { mode: 'thesis', chain: 6, holdCharts: 387, holdCount: 3, banked: 775, interestAccrued: 29, oil: 66, sol: 4, feats: 29, sites: 21, refits: 2, credits: 576, nextFind: 189 },
  decision: { mode: 'decision', chain: 6, holdCharts: 387, banked: 775, interestAccrued: 29, oil: 66, sol: 4 },
  stranded: { mode: 'stranded', chain: 7, oil: 0, banked: 775, interestAccrued: 29 },
  debrief: { mode: 'debrief', banked: 1299, interestAccrued: 65 }
};

function check(name, got, want) {
  const ok = got === want;
  console.log('  ' + (ok ? 'PASS' : 'FAIL') + ' ' + name + ': got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want));
  return ok;
}

async function main() {
  // Sandbox: window === globalThis, document/canvas/rAF/audio stubbed.
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    URLSearchParams, Math, JSON, Object, Array, Number, String, Boolean,
    Error, TypeError, ReferenceError, RangeError,
    Map, Set, WeakMap, Promise, Proxy, Reflect, Symbol, Date,
    requestAnimationFrame, cancelAnimationFrame,
    performance: { now: () => Date.now() },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    AudioContext: FakeAudioContext, webkitAudioContext: FakeAudioContext,
    navigator: { userAgent: 'node-harness' },
    addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
    removeEventListener: () => {},
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.document = documentStub;
  // location.search drives the shot; set per shot below.
  sandbox.location = { search: '?shot=thesis&seed=1', href: 'http://localhost/game/index.html' };
  sandbox.window.location = sandbox.location;
  vm.createContext(sandbox);

  // Load every module in index.html order.
  let loadErrors = [];
  for (const rel of ORDER) {
    const file = path.join(GAME, rel);
    if (!fs.existsSync(file)) { loadErrors.push(rel + ' MISSING'); continue; }
    try {
      vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: rel });
    } catch (e) {
      loadErrors.push(rel + ': ' + e.message);
    }
  }
  console.log('loaded ' + ORDER.length + ' modules, load errors: ' + loadErrors.length);
  loadErrors.slice(0, 10).forEach((e) => console.log('  LOAD FAIL: ' + e));
  if (loadErrors.length > 0) { console.log('HARNESS: FAIL (load)'); process.exit(1); }

  const BOB = sandbox.BOB;
  if (!BOB || !BOB.state) { console.log('HARNESS: FAIL — BOB.state missing after boot'); process.exit(1); }
  console.log('boot ok: mode=' + BOB.state.mode + ' seed=' + BOB.state.seed);

  // One shared frame clock: the loop's fixed-step accumulator is driven by
  // timestamp differences, so the clock must never jump backwards (a jump
  // starves update() and eats key presses for dozens of frames).
  let frameTs = 16;

  let failures = 0;
  for (const shot of SHOTS) {
    console.log('--- shot: ' + shot + ' ---');
    try {
      BOB.core.gameState.setupShot(shot, 1);
    } catch (e) {
      console.log('  FAIL setupShot: ' + e.message);
      failures += 1;
      continue;
    }
    const s = BOB.state;
    const exp = EXPECT[shot];
    // Drive N frames through the real rAF callback (tick + draw).
    let tickErrors = 0;
    for (let f = 0; f < FRAMES; f++) {
      frameTs += 16;
      try {
        if (rafCallback) { const cb = rafCallback; rafCallback = null; cb(frameTs); }
        else if (BOB.core.loop && BOB.core.loop.tick) BOB.core.loop.tick(frameTs);
      } catch (e) {
        tickErrors += 1;
        if (tickErrors <= 3) console.log('  TICK FAIL frame ' + f + ': ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | '));
      }
    }
    if (tickErrors > 0) { console.log('  FAIL ticks: ' + tickErrors + ' errors in ' + FRAMES + ' frames'); failures += 1; }
    else console.log('  PASS ticks: ' + FRAMES + ' frames, 0 errors');

    // Numbers.
    if (exp.mode && !check('mode', s.mode, exp.mode)) failures += 1;
    if (exp.chain !== undefined && !check('chain', s.chain, exp.chain)) failures += 1;
    if (exp.holdCharts !== undefined && !check('hold.charts', s.hold && s.hold.charts, exp.holdCharts)) failures += 1;
    if (exp.holdCount !== undefined && !check('hold.count', s.hold && s.hold.count, exp.holdCount)) failures += 1;
    if (exp.banked !== undefined && !check('banked', s.banked, exp.banked)) failures += 1;
    if (exp.interestAccrued !== undefined && !check('interestAccrued', (s.totals && s.totals.interestAccrued) || 0, exp.interestAccrued)) failures += 1;
    if (exp.oil !== undefined && !check('oil', s.oil, exp.oil)) failures += 1;
    if (exp.sol !== undefined && !check('sol', s.sol, exp.sol)) failures += 1;
    if (exp.feats !== undefined) {
      const feats = (s.featsDone !== undefined ? s.featsDone : (s.featIds ? s.featIds.length : undefined));
      if (!check('featsDone', feats, exp.feats)) failures += 1;
    }
    if (exp.sites !== undefined && !check('sitesVisited', s.sitesVisited, exp.sites)) failures += 1;
    if (exp.refits !== undefined) {
      const refs = Array.isArray(s.refits) ? s.refits.length : s.refits;
      if (!check('refits', refs, exp.refits)) failures += 1;
    }
    if (exp.credits !== undefined && !check('credits', s.credits, exp.credits)) failures += 1;
    if (exp.nextFind !== undefined) {
      const nf = s.nextFindValue !== undefined ? s.nextFindValue : (s.nextFind && s.nextFind.value);
      if (!check('nextFind (+189)', nf, exp.nextFind)) failures += 1;
    }
    if (shot === 'debrief' && s.totals && s.totals.timeline) {
      // Banked = finds banked + interest earned, per sol.
      const total = s.totals.timeline.reduce((a, e) => a + (e.delta || 0) + (e.interest || 0), 0);
      const finds = s.totals.timeline.reduce((a, e) => a + (e.delta || 0), 0);
      const interest = s.totals.timeline.reduce((a, e) => a + (e.interest || 0), 0);
      if (!check('timeline sums to banked 1299 (finds 1234 + interest 65)', total, 1299)) failures += 1;
      else if (finds !== 1234 || interest !== 65) { console.log('  FAIL timeline split: finds ' + finds + ' (want 1234), interest ' + interest + ' (want 65)'); failures += 1; }
      else console.log('  timeline: ' + s.totals.timeline.map((e) => 'S' + e.sol + ':' + (e.delta || 0) + '+' + (e.interest || 0) + 'int' + (e.lost ? '/-' + e.lost : '')).join(' '));
    }
    // Which renderer drew? sceneComposer (real) vs loop fallback.
    const usedComposer = !!(BOB.render && BOB.render.sceneComposer && BOB.render.sceneComposer.draw);
    console.log('  sceneComposer present: ' + usedComposer + ' | ui modules: ' + (BOB.ui ? Object.keys(BOB.ui).length : 0));
  }

  // ---- live play test: full loop with simulated input ----
  console.log('--- live play ---');
  let playFail = 0;
  let playTs = frameTs;
  function drive(n) {
    let errs = 0;
    for (let f = 0; f < n; f++) {
      playTs += 16;
      try {
        if (rafCallback) { const cb = rafCallback; rafCallback = null; cb(playTs); }
        else if (BOB.core.loop && BOB.core.loop.tick) BOB.core.loop.tick(playTs);
      } catch (e) {
        errs += 1;
        if (errs <= 3) console.log('  PLAY TICK FAIL: ' + (e.stack || e.message).split('\n').slice(0, 2).join(' | '));
      }
    }
    return errs;
  }
  function keyDown(k) { (listeners.keydown || []).forEach((fn) => fn({ key: k, preventDefault() {} })); }
  function keyUp(k) { (listeners.keyup || []).forEach((fn) => fn({ key: k, preventDefault() {} })); }
  function tap(k) { keyDown(k); drive(2); keyUp(k); drive(2); }
  // Drive frames with an exact multiple of the 1/60s step as the frame
  // time, so a frame runs a known EVEN number of steps (2 or 4): the
  // old input latch toggled a mode once per step, so an even-step frame
  // cancelled a single keypress and the toggle never landed.
  function driveDt(n, ms) {
    let errs = 0;
    for (let f = 0; f < n; f++) {
      playTs += ms;
      try {
        if (rafCallback) { const cb = rafCallback; rafCallback = null; cb(playTs); }
        else if (BOB.core.loop && BOB.core.loop.tick) BOB.core.loop.tick(playTs);
      } catch (e) {
        errs += 1;
        if (errs <= 3) console.log('  PLAY TICK FAIL: ' + (e.stack || e.message).split('\n').slice(0, 2).join(' | '));
      }
    }
    return errs;
  }
  function tapDt(k, ms) { keyDown(k); driveDt(1, ms); keyUp(k); driveDt(1, 16); }
  function mouseDown(x, y) { (mainCanvas._listeners.mousedown || []).forEach((fn) => fn({ clientX: x, clientY: y, preventDefault() {} })); }
  try {
    BOB.core.gameState.resetRun(1);
    let s = BOB.state;
    if (s.mode !== 'play') { console.log('  FAIL play mode: ' + s.mode); playFail += 1; }
    else console.log('  PASS resetRun: mode play, sol ' + s.sol + ', oil ' + s.oil + ', banked ' + s.banked);
    // Thrust W for 60 frames.
    const x0 = s.ship.x, y0 = s.ship.y, oil0 = s.oil;
    keyDown('w');
    const e1 = drive(60);
    keyUp('w');
    if (e1 > 0) { console.log('  FAIL thrust errors: ' + e1); playFail += 1; }
    const moved = Math.hypot(s.ship.x - x0, s.ship.y - y0);
    if (moved < 10) { console.log('  FAIL ship did not move (moved ' + moved.toFixed(1) + ')'); playFail += 1; }
    else console.log('  PASS thrust: moved ' + moved.toFixed(1) + 'px, oil ' + oil0 + ' -> ' + s.oil.toFixed(1));
    if (!(s.oil < oil0)) { console.log('  FAIL oil did not decrease'); playFail += 1; }
    // Scan (Space).
    tap(' ');
    if (!s.scanPing) { console.log('  FAIL scan ping missing'); playFail += 1; }
    else console.log('  PASS scan: ping maxR=' + s.scanPing.maxR);
    drive(30);
    // Collect: teleport onto the first glint.
    const gl = (s.glints || [])[0];
    if (!gl) { console.log('  FAIL no glints to collect'); playFail += 1; }
    else {
      const chainBefore = s.chain, holdBefore = s.hold.charts;
      s.ship.x = gl.x; s.ship.y = gl.y; s.ship.vx = 0; s.ship.vy = 0;
      const e2 = drive(5);
      if (e2 > 0) { console.log('  FAIL collect errors: ' + e2); playFail += 1; }
      if (s.chain <= chainBefore) { console.log('  FAIL chain did not rise (' + chainBefore + ' -> ' + s.chain + ')'); playFail += 1; }
      else console.log('  PASS collect: chain ' + chainBefore + ' -> ' + s.chain + ', hold ' + holdBefore + ' -> ' + s.hold.charts + ' (+' + (s.hold.charts - holdBefore) + ')');
    }
    // Dock + bank: teleport to the first lit beacon.
    const b = (s.beacons || []).find((bb) => bb.lit) || (s.beacons || [])[0];
    if (!b) { console.log('  FAIL no beacons'); playFail += 1; }
    else {
      s.ship.x = b.x; s.ship.y = b.y; s.ship.vx = 0; s.ship.vy = 0;
      drive(3);
      const bankedBefore = s.banked, holdBefore = s.hold.charts;
      tap('f');
      if (s.banked <= bankedBefore) { console.log('  FAIL bank did not rise (' + bankedBefore + ' -> ' + s.banked + ', dockedAt=' + (s.dockedAt && s.dockedAt.name) + ')'); playFail += 1; }
      else console.log('  PASS dock+bank: banked ' + bankedBefore + ' -> ' + s.banked + ' (banked ' + holdBefore + '), chain -> ' + s.chain);
    }
    // Strand: oil 0 + hold at risk, away from every beacon, drift ~5s.
    s.hold.charts = 200; s.hold.count = 2; s.oil = 0; s.ship.vx = 0; s.ship.vy = 0;
    s.ship.x = 200; s.ship.y = 200;
    s.mode = 'play';
    drive(3);
    if (s.dockedAt) { s.ship.x = 200; s.ship.y = 1600; drive(3); }
    const e3 = drive(300);
    if (e3 > 0) { console.log('  FAIL strand errors: ' + e3); playFail += 1; }
    if (s.hold.charts !== 0 || s.mode !== 'stranded') { console.log('  FAIL strand did not clear hold (hold ' + s.hold.charts + ', mode ' + s.mode + ')'); playFail += 1; }
    else console.log('  PASS strand: hold lost, chain -> ' + s.chain + ', mode stranded');
    // Long Dark: back to play, sol 6 almost over.
    s.mode = 'play'; s.oil = 50; s.sol = 6; s.solSecondsLeft = 0.05;
    const e4 = drive(30);
    if (e4 > 0) { console.log('  FAIL longdark errors: ' + e4); playFail += 1; }
    if (s.mode !== 'debrief') { console.log('  FAIL Long Dark did not end run (mode ' + s.mode + ', sol ' + s.sol + ')'); playFail += 1; }
    else console.log('  PASS Long Dark: mode debrief, banked ' + s.banked + ', rank ' + (s.summary && s.summary.rank));
    failures += playFail;
  } catch (e) {
    console.log('  FAIL play test threw: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | '));
    failures += 1;
  }

  // ---- live fixes (bugs 1-6): the ship must be visible, one press must
  // act exactly once, the decision screen must be a real screen, the
  // scan must reveal finds, and click-to-course must fly + dock + bank.
  console.log('--- live fixes (bugs 1-6) ---');
  let fixFail = 0;
  try {
    // (a) bug 1: the ship is drawn through the camera in live play and
    // its screen position lands inside the canvas.
    BOB.core.gameState.resetRun(1);
    let s = BOB.state;
    let camApply = 0, shipDraw = 0;
    const origApply = BOB.core.camera.apply;
    BOB.core.camera.apply = function (ctx) { camApply += 1; return origApply.call(BOB.core.camera, ctx); };
    const origShipDraw = BOB.render.shipRender.draw;
    BOB.render.shipRender.draw = function (ctx, st) { shipDraw += 1; return origShipDraw.call(BOB.render.shipRender, ctx, st); };
    const eA = drive(60);
    const sp = BOB.core.camera.toScreen(s.ship.x, s.ship.y);
    BOB.core.camera.apply = origApply;
    BOB.render.shipRender.draw = origShipDraw;
    if (eA > 0) { console.log('  FAIL (a) ship-visible errors: ' + eA); fixFail += 1; }
    if (camApply === 0) { console.log('  FAIL (a) camera.apply never called in live play (ship off-canvas)'); fixFail += 1; }
    if (shipDraw === 0) { console.log('  FAIL (a) shipRender.draw never called in live play'); fixFail += 1; }
    if (sp.x < 0 || sp.x > 1280 || sp.y < 0 || sp.y > 720) { console.log('  FAIL (a) ship screen pos off-canvas: (' + sp.x.toFixed(0) + ',' + sp.y.toFixed(0) + ')'); fixFail += 1; }
    else if (camApply > 0 && shipDraw > 0) console.log('  PASS (a) ship visible: camera.apply x' + camApply + ', shipRender.draw x' + shipDraw + ', screen (' + sp.x.toFixed(0) + ',' + sp.y.toFixed(0) + ')');

    // (b) bug 3: M and P each toggle exactly once per press, even when
    // a frame runs 2 steps (33.3ms) or 4 steps (66.7ms).
    BOB.core.gameState.resetRun(1);
    s = BOB.state;
    tapDt('m', 1000 / 30); // 2 steps
    if (s.mode !== 'decision') { console.log('  FAIL (b) M @2 steps did not open decision (mode ' + s.mode + ')'); fixFail += 1; }
    tapDt('m', 1000 / 30);
    if (s.mode !== 'play') { console.log('  FAIL (b) M @2 steps did not return to play (mode ' + s.mode + ')'); fixFail += 1; }
    tapDt('p', 2000 / 30); // 4 steps
    if (s.mode !== 'paused') { console.log('  FAIL (b) P @4 steps did not pause (mode ' + s.mode + ')'); fixFail += 1; }
    tapDt('p', 2000 / 30);
    if (s.mode !== 'play') { console.log('  FAIL (b) P @4 steps did not un-pause (mode ' + s.mode + ')'); fixFail += 1; }
    else console.log('  PASS (b) M/P toggle exactly once per press @2 and @4 steps/frame');

    // (c) bug 2: setupDecision sets mode='decision' and the decision
    // screen draws the star chart + routes + refit (not the thesis HUD).
    const uiCount = {};
    const uiOrig = {};
    for (const n of ['starChartUi', 'routeCardsUi', 'refitShopUi', 'forecastPanelUi', 'topBar', 'decisionBanner']) {
      const mod = BOB.ui && BOB.ui[n];
      if (mod && mod.draw) {
        uiOrig[n] = mod.draw;
        mod.draw = (function (name, fn) { return function (ctx, st) { uiCount[name] = (uiCount[name] || 0) + 1; return fn.call(mod, ctx, st); }; })(n, mod.draw);
      }
    }
    BOB.core.gameState.setupShot('decision', 1);
    s = BOB.state;
    if (s.mode !== 'decision') { console.log('  FAIL (c) setupDecision did not set mode=decision (mode ' + s.mode + ')'); fixFail += 1; }
    const eC = drive(10);
    for (const n of Object.keys(uiOrig)) BOB.ui[n].draw = uiOrig[n];
    if (eC > 0) { console.log('  FAIL (c) decision draw errors: ' + eC); fixFail += 1; }
    const decDraws = ['starChartUi', 'routeCardsUi', 'refitShopUi', 'forecastPanelUi'].filter((n) => (uiCount[n] || 0) > 0);
    if (decDraws.length < 4) { console.log('  FAIL (c) decision screen missing panels: drew ' + JSON.stringify(uiCount)); fixFail += 1; }
    if ((uiCount.topBar || 0) > 0 || (uiCount.decisionBanner || 0) > 0) { console.log('  FAIL (c) decision screen still draws the thesis HUD: ' + JSON.stringify(uiCount)); fixFail += 1; }
    else if (decDraws.length === 4) console.log('  PASS (c) decision screen draws starChart+routes+refit+forecast, no thesis HUD');

    // (d) bug 4: Space sets a real ping (age/maxAge) and reveals the
    // finds inside the scan radius as lit green diamonds.
    BOB.core.gameState.resetRun(1);
    s = BOB.state;
    drive(5);
    const gl0 = (s.glints || [])[0];
    if (!gl0) { console.log('  FAIL (d) no glints'); fixFail += 1; }
    else {
      s.ship.x = gl0.x; s.ship.y = gl0.y; s.ship.vx = 0; s.ship.vy = 0;
      drive(2);
      tap(' ');
      if (!s.scanPing) { console.log('  FAIL (d) scan ping missing'); fixFail += 1; }
      else {
        if (typeof s.scanPing.age !== 'number' || typeof s.scanPing.maxAge !== 'number') { console.log('  FAIL (d) scanPing lacks age/maxAge: ' + JSON.stringify(s.scanPing)); fixFail += 1; }
        const lit = (s.glints || []).filter((g) => g.lit).length;
        if (lit < 1) { console.log('  FAIL (d) scan revealed 0 glints'); fixFail += 1; }
        else console.log('  PASS (d) scan: ping age/maxAge set, ' + lit + ' glint(s) lit, bearing ' + (s.scanPing.bearing == null ? 'none' : s.scanPing.bearing.toFixed(2)));
      }
    }

    // (e)+(f) bugs 5+6: collect 1 glint, click a distant lit beacon,
    // autopilot flies there, F banks the hold and resets the chain.
    BOB.core.gameState.resetRun(1);
    s = BOB.state;
    drive(5);
    const g1 = (s.glints || [])[0];
    if (!g1) { console.log('  FAIL (e) no glints to collect'); fixFail += 1; }
    else {
      s.ship.x = g1.x; s.ship.y = g1.y; s.ship.vx = 0; s.ship.vy = 0;
      drive(5);
      if (s.chain < 2) { console.log('  FAIL (e) collect did not raise chain (chain ' + s.chain + ')'); fixFail += 1; }
      else {
        const litB = (s.beacons || []).filter((bb) => bb.lit);
        const target = litB.length ? litB[litB.length - 1] : (s.beacons || [])[0];
        if (!target) { console.log('  FAIL (e) no beacons'); fixFail += 1; }
        else {
          // Park the ship 600px west of the beacon (on-screen, far).
          s.ship.x = Math.max(60, target.x - 600); s.ship.y = target.y;
          s.ship.vx = 0; s.ship.vy = 0;
          drive(40); // let the camera settle on the ship
          const scr = BOB.core.camera.toScreen(target.x, target.y);
          mouseDown(scr.x, scr.y);
          const eClick = drive(2);
          if (eClick > 0) { console.log('  FAIL (f) click errors: ' + eClick); fixFail += 1; }
          if (!s.course) { console.log('  FAIL (f) click did not set a course'); fixFail += 1; }
          else {
            const courseErr = Math.hypot(s.course.x - target.x, s.course.y - target.y);
            if (courseErr > 5) { console.log('  FAIL (f) click->world off by ' + courseErr.toFixed(1) + 'px'); fixFail += 1; }
            else console.log('  PASS (f) click->world: course set within ' + courseErr.toFixed(1) + 'px of the beacon');
            // Fly until the autopilot arrives (course clears) or 15s.
            let arrived = false;
            for (let f = 0; f < 900 && !arrived; f++) {
              drive(1);
              if (!s.course) arrived = true;
            }
            const dNow = Math.hypot(s.ship.x - target.x, s.ship.y - target.y);
            if (!arrived) { console.log('  FAIL (e) autopilot never arrived (dist ' + dNow.toFixed(0) + 'px after 15s)'); fixFail += 1; }
            else if (dNow > 140) { console.log('  FAIL (e) autopilot arrived but ship is ' + dNow.toFixed(0) + 'px from the beacon (>140 dock range)'); fixFail += 1; }
            else {
              console.log('  PASS (e) autopilot arrived: ship ' + dNow.toFixed(0) + 'px from the beacon');
              drive(3); // let dockedAt update
              const bankedBefore = s.banked, chainBefore = s.chain;
              tap('f');
              if (s.banked <= bankedBefore) { console.log('  FAIL (e) F did not bank (' + bankedBefore + ' -> ' + s.banked + ', dockedAt=' + (s.dockedAt && s.dockedAt.name) + ')'); fixFail += 1; }
              else if (s.chain !== 1) { console.log('  FAIL (e) bank did not reset chain (chain ' + chainBefore + ' -> ' + s.chain + ')'); fixFail += 1; }
              else console.log('  PASS (e) dock+bank via autopilot: banked ' + bankedBefore + ' -> ' + s.banked + ', chain -> 1');
            }
          }
        }
      }
    }
    failures += fixFail;
  } catch (e) {
    console.log('  FAIL live-fixes threw: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | '));
    failures += 1;
  }

  // ---- title screen (C1): fresh boot lands on title, W/Enter/click
  // cast off, playTime frozen on title, ?shot= bypasses title, R/New
  // Voyage (resetRun) goes straight back to play. ----
  console.log('--- title screen (C1) ---');
  let titleFail = 0;
  try {
    // Fresh boot with no ?shot=: mode title, title screen drawn.
    sandbox.location.search = '?seed=1';
    sandbox.window.location = sandbox.location;
    BOB.core.boot.init();
    let s = BOB.state;
    if (s.mode !== 'title') { console.log('  FAIL boot without ?shot= did not land on title (mode ' + s.mode + ')'); titleFail += 1; }
    else console.log('  PASS boot without ?shot=: mode title');
    // Title draws the title screen module and freezes playTime.
    const origTitleDraw = BOB.ui.titleScreenUi && BOB.ui.titleScreenUi.draw;
    if (!origTitleDraw) { console.log('  FAIL titleScreenUi.draw missing'); titleFail += 1; }
    else {
      let titleDraws = 0;
      BOB.ui.titleScreenUi.draw = function (ctx, st) { titleDraws += 1; return origTitleDraw.call(BOB.ui.titleScreenUi, ctx, st); };
      const eT = drive(10);
      BOB.ui.titleScreenUi.draw = origTitleDraw;
      if (eT > 0) { console.log('  FAIL title draw errors: ' + eT); titleFail += 1; }
      if (titleDraws === 0) { console.log('  FAIL title screen never drew in 10 frames'); titleFail += 1; }
      else console.log('  PASS title draws: titleScreenUi.draw x' + titleDraws + ' in 10 frames');
      if (s.playTime !== 0) { console.log('  FAIL playTime advanced on title (' + s.playTime + ')'); titleFail += 1; }
      else console.log('  PASS playTime frozen on title (0)');
    }
    // W casts off; playTime starts advancing.
    tap('w');
    if (s.mode !== 'play') { console.log('  FAIL W did not cast off (mode ' + s.mode + ')'); titleFail += 1; }
    else {
      drive(30);
      if (s.playTime <= 0) { console.log('  FAIL playTime did not advance after cast-off'); titleFail += 1; }
      else console.log('  PASS W casts off: mode play, playTime ' + s.playTime.toFixed(2) + 's');
    }
    // Enter casts off.
    BOB.core.boot.init(); // back to title (location still has no ?shot=)
    s = BOB.state;
    if (s.mode !== 'title') { console.log('  FAIL re-boot did not return to title (mode ' + s.mode + ')'); titleFail += 1; }
    else {
      tap('Enter');
      if (s.mode !== 'play') { console.log('  FAIL Enter did not cast off (mode ' + s.mode + ')'); titleFail += 1; }
      else console.log('  PASS Enter casts off');
    }
    // Click casts off (and is consumed: it must not also plot a course).
    BOB.core.boot.init();
    s = BOB.state;
    mouseDown(640, 360);
    drive(3);
    if (s.mode !== 'play') { console.log('  FAIL click did not cast off (mode ' + s.mode + ')'); titleFail += 1; }
    else if (s.course) { console.log('  FAIL cast-off click also plotted a course'); titleFail += 1; }
    else console.log('  PASS click casts off, course not set');
    // R / resetRun goes straight to play, never back to title.
    BOB.core.gameState.resetRun(1);
    s = BOB.state;
    if (s.mode !== 'play') { console.log('  FAIL resetRun did not go straight to play (mode ' + s.mode + ')'); titleFail += 1; }
    else console.log('  PASS resetRun (R / New Voyage): straight to play');
    // ?shot=thesis bypasses the title.
    sandbox.location.search = '?shot=thesis&seed=1';
    sandbox.window.location = sandbox.location;
    BOB.core.boot.init();
    s = BOB.state;
    if (s.mode !== 'thesis') { console.log('  FAIL ?shot=thesis did not bypass title (mode ' + s.mode + ')'); titleFail += 1; }
    else console.log('  PASS ?shot=thesis bypasses title (mode thesis)');
    failures += titleFail;
  } catch (e) {
    console.log('  FAIL title test threw: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | '));
    failures += 1;
  }

  if (failures > 0) { console.log('HARNESS: FAIL (' + failures + ' failures)'); process.exit(1); }
  console.log('HARNESS: ALL PASS');
  process.exit(0);
}

main().catch((e) => { console.error('HARNESS ERROR: ' + (e.stack || e.message)); process.exit(2); });
