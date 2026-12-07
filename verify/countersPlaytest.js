// countersPlaytest.js — prove the diagnostic counters are LIVE.
// Boots the whole game in Node (same fake-DOM harness as nodeHarness.js),
// plays two REAL strand runs through the actual loop (real key input,
// real sol advances, real drift strand), and checks the diagnostic lines
// change with the run instead of staying at the canonical 5 / 12 / 3.
//   Run A: 1 jump, strand at sol 2, low chain  -> jumps 1, warned 1.
//   Run B: 3 jumps, strand at sol 5, high chain -> jumps 3, warned 4.
// Plus controls: burnExecutor direct (no double count), staged shots
// still show the canonical 5 / 12 / 3, fresh run falls back to canonical.
// Usage: node verify/countersPlaytest.js — exit 0 only if every check passes.
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const GAME = path.join(ROOT, 'game');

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
  'ui/titleScreenUi.js', 'ui/thesisHeroUi.js',
  'core/loop.js', 'core/boot.js'
];

let failures = 0;
function check(name, got, want) {
  const ok = got === want;
  console.log('  ' + (ok ? 'PASS' : 'FAIL') + ' ' + name + ': got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want));
  if (!ok) failures += 1;
  return ok;
}

async function main() {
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
  sandbox.location = { search: '?seed=1', href: 'http://localhost/game/index.html' };
  sandbox.window.location = sandbox.location;
  vm.createContext(sandbox);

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
  if (loadErrors.length > 0) { console.log('COUNTERS PLAYTEST: FAIL (load)'); process.exit(1); }
  const BOB = sandbox.BOB;
  if (!BOB || !BOB.state || !BOB.diagnosticCounters) {
    console.log('COUNTERS PLAYTEST: FAIL — BOB.state / BOB.diagnosticCounters missing');
    process.exit(1);
  }
  console.log('boot ok: mode=' + BOB.state.mode + ' counters loaded: ' + !!BOB.diagnosticCounters);

  let playTs = 16;
  function drive(n) {
    let errs = 0;
    for (let f = 0; f < n; f++) {
      playTs += 16;
      try {
        if (rafCallback) { const cb = rafCallback; rafCallback = null; cb(playTs); }
        else if (BOB.core.loop && BOB.core.loop.tick) BOB.core.loop.tick(playTs);
      } catch (e) {
        errs += 1;
        if (errs <= 3) console.log('  TICK FAIL: ' + (e.stack || e.message).split('\n').slice(0, 2).join(' | '));
      }
    }
    return errs;
  }
  function driveDt(n, ms) {
    let errs = 0;
    for (let f = 0; f < n; f++) {
      playTs += ms;
      try {
        if (rafCallback) { const cb = rafCallback; rafCallback = null; cb(playTs); }
        else if (BOB.core.loop && BOB.core.loop.tick) BOB.core.loop.tick(playTs);
      } catch (e) { errs += 1; }
    }
    return errs;
  }
  function keyDown(k) { (listeners.keydown || []).forEach((fn) => fn({ key: k, preventDefault() {} })); }
  function keyUp(k) { (listeners.keyup || []).forEach((fn) => fn({ key: k, preventDefault() {} })); }
  function tap(k) { keyDown(k); drive(2); keyUp(k); drive(2); }
  function tapDt(k, ms) { keyDown(k); driveDt(1, ms); keyUp(k); driveDt(1, 16); }

  // Collect n glints by teleporting onto them (same trick as nodeHarness).
  function collectN(s, n) {
    let got = 0;
    for (let attempt = 0; attempt < 30 && got < n; attempt++) {
      const g = (s.glints || []).find((gl) => !gl.found);
      if (!g) { tap(' '); drive(5); continue; }
      s.ship.x = g.x; s.ship.y = g.y; s.ship.vx = 0; s.ship.vy = 0;
      drive(5);
      if (g.found) got += 1;
    }
    return got;
  }
  // Open the decision screen (M) and jump route 1/2/3. Returns the oil
  // the run had BEFORE the jump (read live, so the expectation does not
  // depend on route oil values).
  function jumpRoute(s, key) {
    const before = BOB.diagnosticCounters.snapshot(s).jumps;
    const oilBefore = s.oil;
    for (let t = 0; t < 3 && s.mode !== 'decision'; t++) tapDt('m', 1000 / 30);
    if (s.mode !== 'decision') return { ok: false, oilBefore, reason: 'no-decision-screen' };
    tap(key);
    drive(2);
    const after = BOB.diagnosticCounters.snapshot(s).jumps;
    if (after !== before + 1) return { ok: false, oilBefore, reason: 'jump-not-counted' };
    return { ok: true, oilBefore };
  }
  function advanceSol(s) {
    const from = s.sol;
    s.solSecondsLeft = 0.01;
    for (let f = 0; f < 30 && s.sol === from; f++) drive(1);
    return s.sol;
  }
  function strandNow(s, holdCharts, holdCount) {
    s.hold.charts = holdCharts; s.hold.count = holdCount;
    s.oil = 0; s.ship.vx = 0; s.ship.vy = 0;
    s.ship.x = 200; s.ship.y = 200;
    s.mode = 'play';
    drive(3);
    if (s.dockedAt) { s.ship.x = 200; s.ship.y = 1600; drive(3); }
    drive(300);
    return s.mode === 'stranded';
  }
  function lastStrandPayload(s) {
    const list = (s.telemetry || []).filter((e) => e.name === 'strand');
    return list.length ? list[list.length - 1].payload : null;
  }
  function endRunToDebrief(s) {
    s.mode = 'play'; s.oil = 50; s.sol = 6; s.solSecondsLeft = 0.05;
    drive(30);
    return s.mode === 'debrief';
  }
  // Capture every text string strandedUi draws for this state, so the
  // visible "JUMPED X SYSTEMS ON Y OIL" headline itself is asserted —
  // not just the diagnostic object behind it.
  function captureStrandedText(s) {
    const th = BOB.ui.theme;
    const origText = th.text;
    const seen = [];
    th.text = function (ctx, str) { seen.push(String(str)); return origText.apply(th, arguments); };
    try { BOB.ui.strandedUi.draw(fakeContext(mainCanvas), s); } catch (e) {
      console.log('  strandedUi.draw threw: ' + (e.stack || e.message).split('\n').slice(0, 2).join(' | '));
      failures += 1;
    }
    th.text = origText;
    return seen;
  }

  // ================= Run A: 1 jump, strand sol 2, low chain =================
  console.log('--- run A: 1 jump, strand sol 2 ---');
  BOB.core.gameState.resetRun(1);
  let s = BOB.state;
  console.log('  start: sol ' + s.sol + ', oil ' + s.oil + ', chain ' + s.chain);
  const collectedA = collectN(s, 2);
  console.log('  collected ' + collectedA + ' glints: chain ' + s.chain + ', hold ' + s.hold.charts);
  const jA = jumpRoute(s, '1');
  if (!jA.ok) { console.log('  FAIL run A jump: ' + jA.reason); failures += 1; }
  else console.log('  jumped route A: oil before ' + jA.oilBefore + ' -> ' + s.oil + ', counters ' + JSON.stringify(BOB.diagnosticCounters.snapshot(s)));
  const solA = advanceSol(s);
  console.log('  advanced to sol ' + solA + ', warnedSols now ' + BOB.diagnosticCounters.snapshot(s).warnedSols);
  if (!strandNow(s, 150, 2)) { console.log('  FAIL run A did not strand (mode ' + s.mode + ')'); failures += 1; }
  else {
    const d = s.diagnostic || {};
    console.log('  STRANDED: ' + JSON.stringify({ chain: d.chain, lost: d.lost, sol: d.sol, fogTier: d.fogTier, jumps: d.jumps, oilAtJump: d.oilAtJump, warnedSols: d.warnedSols }));
    console.log('  LINES: ' + JSON.stringify(d.lines));
    check('run A diagnostic.jumps', d.jumps, 1);
    check('run A diagnostic.oilAtJump (= oil before the jump)', d.oilAtJump, jA.oilBefore);
    check('run A diagnostic.warnedSols (= sol 2 - 1)', d.warnedSols, 1);
    check('run A line WHAT BROKE (live chain/lost)', (d.lines || [])[0] || '', 'WHAT BROKE: STRANDED AT CHAIN x' + d.chain + ' — ' + d.lost + ' CHARTS LOST, OIL 0');
    const drawnA = captureStrandedText(s);
    check('run A drawn JUMPED headline', drawnA.indexOf('JUMPED 1 SYSTEMS ON 100 OIL — RAN DRY IN FOG TIER 2') !== -1, true);
    // P33 (verdict L43): the drawn WHY line drops "CHANCE" ("LAST SAFE:"
    // so the line fits at 20px) — the diagnostic data (warnedSols,
    // lastSafe) is unchanged; only the rendered copy shortened.
    check('run A drawn FORECAST headline', drawnA.indexOf('FORECAST WARNED 1 SOLS AHEAD · LAST SAFE: BANK AT BRINEGATE BEFORE TIER 5') !== -1, true);
    const p = lastStrandPayload(s);
    console.log('  telemetry strand payload: ' + JSON.stringify(p));
    check('run A telemetry jumps', p && p.jumps, 1);
    check('run A telemetry oilAtJump', p && p.oilAtJump, jA.oilBefore);
    check('run A telemetry warnedSols', p && p.warnedSols, 1);
    if (!endRunToDebrief(s)) { console.log('  FAIL run A Long Dark did not reach debrief (mode ' + s.mode + ')'); failures += 1; }
    else {
      const pm = (s.debrief && s.debrief.postmortem) || {};
      console.log('  postmortem: ' + JSON.stringify(pm.lines));
      check('run A postmortem.warnedSols', pm.warnedSols, 1);
    }
  }

  // ================= Run B: 3 jumps, strand sol 5, high chain =================
  console.log('--- run B: 3 jumps, strand sol 5 ---');
  BOB.core.gameState.resetRun(2);
  s = BOB.state;
  console.log('  start: sol ' + s.sol + ', oil ' + s.oil + ', chain ' + s.chain);
  const collectedB = collectN(s, 4);
  console.log('  collected ' + collectedB + ' glints: chain ' + s.chain + ', hold ' + s.hold.charts);
  const jB1 = jumpRoute(s, '1');
  const jB2 = jumpRoute(s, '2');
  const jB3 = jumpRoute(s, '3');
  [jB1, jB2, jB3].forEach((j, i) => {
    if (!j.ok) { console.log('  FAIL run B jump ' + (i + 1) + ': ' + j.reason); failures += 1; }
  });
  console.log('  jumped 3 routes: oil before each ' + [jB1.oilBefore, jB2.oilBefore, jB3.oilBefore].join('/') +
    ', oil now ' + s.oil + ', counters ' + JSON.stringify(BOB.diagnosticCounters.snapshot(s)));
  let solB = s.sol;
  for (let i = 0; i < 4; i++) solB = advanceSol(s);
  console.log('  advanced to sol ' + solB + ', warnedSols now ' + BOB.diagnosticCounters.snapshot(s).warnedSols);
  if (!strandNow(s, 420, 3)) { console.log('  FAIL run B did not strand (mode ' + s.mode + ')'); failures += 1; }
  else {
    const d = s.diagnostic || {};
    console.log('  STRANDED: ' + JSON.stringify({ chain: d.chain, lost: d.lost, sol: d.sol, fogTier: d.fogTier, jumps: d.jumps, oilAtJump: d.oilAtJump, warnedSols: d.warnedSols }));
    console.log('  LINES: ' + JSON.stringify(d.lines));
    check('run B diagnostic.jumps', d.jumps, 3);
    check('run B diagnostic.oilAtJump (= oil before 3rd jump)', d.oilAtJump, jB3.oilBefore);
    check('run B diagnostic.warnedSols (= sol 5 - 1)', d.warnedSols, 4);
    const drawnB = captureStrandedText(s);
    check('run B drawn JUMPED headline', drawnB.indexOf('JUMPED 3 SYSTEMS ON 85 OIL — RAN DRY IN FOG TIER 5') !== -1, true);
    // P33 (verdict L43): same "CHANCE" drop as run A — rendered copy
    // only; warnedSols / lastSafe in the diagnostic data are unchanged.
    check('run B drawn FORECAST headline', drawnB.indexOf('FORECAST WARNED 4 SOLS AHEAD · LAST SAFE: BANK AT BRINEGATE BEFORE TIER 5') !== -1, true);
    const p = lastStrandPayload(s);
    console.log('  telemetry strand payload: ' + JSON.stringify(p));
    check('run B telemetry jumps', p && p.jumps, 3);
    check('run B telemetry oilAtJump', p && p.oilAtJump, jB3.oilBefore);
    check('run B telemetry warnedSols', p && p.warnedSols, 4);
    if (!endRunToDebrief(s)) { console.log('  FAIL run B Long Dark did not reach debrief (mode ' + s.mode + ')'); failures += 1; }
    else {
      const pm = (s.debrief && s.debrief.postmortem) || {};
      console.log('  postmortem: ' + JSON.stringify(pm.lines));
      check('run B postmortem.warnedSols', pm.warnedSols, 4);
    }
  }

  // ================= Control: burnExecutor direct, no double count =================
  console.log('--- control: burnExecutor.execute direct ---');
  BOB.core.gameState.resetRun(3);
  s = BOB.state;
  s.hold.charts = 5; s.hold.count = 1; s.oil = 50;
  const r1 = BOB.burn.burnExecutor.execute(s, { target: { id: 'Test', x: 100, y: 100 }, burn: 1 });
  check('burnExecutor execute ok', r1.ok, true);
  check('burnExecutor jumps counted once', BOB.diagnosticCounters.snapshot(s).jumps, 1);
  check('burnExecutor oilAtJump = pre-jump oil', BOB.diagnosticCounters.snapshot(s).oilAtJump, 50);
  drive(5); // let any bus listener settle — must NOT double count
  check('burnExecutor still 1 jump after frames', BOB.diagnosticCounters.snapshot(s).jumps, 1);
  const r2 = BOB.burn.burnExecutor.execute(s, { target: { id: 'Test2', x: 200, y: 200 }, burn: 1 });
  check('burnExecutor 2nd execute ok', r2.ok, true);
  check('burnExecutor jumps = 2', BOB.diagnosticCounters.snapshot(s).jumps, 2);

  // ================= Control: fresh run falls back to canonical =================
  console.log('--- control: fresh run fallback ---');
  BOB.core.gameState.resetRun(4);
  s = BOB.state;
  const fresh = BOB.diagnosticCounters.snapshot(s);
  check('fresh counters zero', JSON.stringify(fresh), JSON.stringify({ jumps: 0, oilAtJump: 0, warnedSols: 0, interestAccrued: 0, lastInterest: 0 }));
  const fd = BOB.whyStranded.build(s);
  check('fresh whyStranded jumps fallback', fd.jumps, 5);
  check('fresh whyStranded oilAtJump fallback', fd.oilAtJump, 12);
  check('fresh whyStranded warnedSols fallback', fd.warnedSols, 3);
  check('fresh whyStranded interest fallback is 0 (nothing banked yet)', fd.interestAccrued, 0);

  // ================= Interest counter: a rollover credit lands in counters =================
  console.log('--- interest counter ---');
  BOB.core.gameState.resetRun(5);
  s = BOB.state;
  s.banked = 500;
  s.sol = 2; // as if solClock just stepped into sol 2: the rollover credit lands here
  const credited = BOB.beacon.bankInterest.applyInterest(s);
  check('interest on 500 at 2% is +10', credited, 10);
  check('banked grew to 510', s.banked, 510);
  check('counters recorded the +10 credit', BOB.diagnosticCounters.snapshot(s).interestAccrued, 10);
  check('counters lastInterest is 10', BOB.diagnosticCounters.snapshot(s).lastInterest, 10);
  check('second applyInterest same sol is a no-op', BOB.beacon.bankInterest.applyInterest(s), 0);
  check('banked still 510 after the no-op', s.banked, 510);
  check('totals.interestAccrued is 10', s.totals.interestAccrued, 10);

  // ================= Control: staged shots keep canonical =================
  console.log('--- control: staged shots ---');
  BOB.core.gameState.setupShot('stranded', 1);
  s = BOB.state;
  check('stranded shot jumps', (s.diagnostic || {}).jumps, 5);
  check('stranded shot oilAtJump', (s.diagnostic || {}).oilAtJump, 12);
  check('stranded shot warnedSols', (s.diagnostic || {}).warnedSols, 3);
  check('stranded shot interestAccrued', (s.diagnostic || {}).interestAccrued, 29);
  check('stranded shot banked survived', (s.diagnostic || {}).banked, 775);
  check('stranded shot diagnostic names the surviving banked balance',
    (s.diagnostic.lines || []).some((t) => t.indexOf('BANKED SURVIVED: 775 BANKED (+29 INTEREST)') >= 0), true);
  BOB.core.gameState.setupShot('debrief', 1);
  s = BOB.state;
  const pmShot = (s.debrief && s.debrief.postmortem) || {};
  check('debrief shot postmortem warnedSols', pmShot.warnedSols, 3);
  check('debrief shot postmortem sol', pmShot.sol, 4);
  check('debrief shot interestAccrued', s.totals.interestAccrued, 65);

  if (failures > 0) { console.log('COUNTERS PLAYTEST: FAIL (' + failures + ' failures)'); process.exit(1); }
  console.log('COUNTERS PLAYTEST: ALL PASS');
  process.exit(0);
}

main().catch((e) => { console.error('COUNTERS PLAYTEST ERROR: ' + (e.stack || e.message)); process.exit(2); });
