// fogSwallowPlaytest.js — prove Fix 3-4 (fog swallows named sites) in a
// REAL run, not a staged state. Boots the whole game in Node (same
// fake-DOM harness as nodeHarness.js), plays a fresh run sol by sol
// through the real loop (real solClock rollovers), and checks:
//   - the fog front sweeps the chart (fogFrontX 0.17 / 0.33 / 0.50 /
//     0.67 / 0.83 at sols 2..6) and every chart system left of it is
//     swallowed, except home (Brinegate) and sites a rival took first;
//   - each swallow logs exactly one named line into the discovery log:
//     'FOG SWALLOWED <NAME> — SITE LOST';
//   - the star chart draws 'LOST TO FOG' (muted), never 'TAKEN BY …',
//     for fog-swallowed sites, and the site is dimmed;
//   - a route to a fog-swallowed target is flagged by the real
//     markTakenRoutes: taken/blocked, nextFind 0, label 'SITE LOST',
//     warning 'SWALLOWED BY FOG — REROUTE', and select() refuses it;
//   - unflagged routes keep the audited 216 / 384 / 624;
//   - the discovery-log panel renders the swallow line as text, not
//     '[object Object]';
//   - staged shots: decision stages ONE fog site (Velvetfall, sol 4)
//     alongside Vexa's Driftspire take — chart shows BOTH labels,
//     route A stays 'SITE TAKEN', B/C keep 384/624, B stays the pick;
//     thesis: no takenSites; debrief: 1299 (1234 finds + 65 interest).
// Usage: node verify/fogSwallowPlaytest.js — exit 0 only if every check passes.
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
  if (loadErrors.length > 0) { console.log('FOG SWALLOW PLAYTEST: FAIL (load)'); process.exit(1); }
  const BOB = sandbox.BOB;
  if (!BOB || !BOB.state || !BOB.fog || !BOB.fog.fogSwallow) {
    console.log('FOG SWALLOW PLAYTEST: FAIL — BOB.fog.fogSwallow missing after boot');
    process.exit(1);
  }
  console.log('boot ok: fogSwallow loaded');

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
  // Real sol advance through the loop: the clock runs out, solClock
  // rolls the sol over, rivals bank, the fog swallows.
  function advanceSol(s) {
    const from = s.sol;
    s.solSecondsLeft = 0.01;
    for (let f = 0; f < 60 && s.sol === from; f++) drive(1);
    return s.sol;
  }
  // Capture every text string a UI draw emits for this state — via
  // th.text AND th.button (button labels go through the theme's
  // internal text, not th.text, so a text-only intercept misses them).
  function captureDraw(modName, s) {
    const th = BOB.ui.theme;
    const origText = th.text;
    const origButton = th.button;
    const seen = [];
    th.text = function (ctx, str) { seen.push(String(str)); return origText.apply(th, arguments); };
    th.button = function (ctx, x, y, w, h, label) { seen.push(String(label)); return origButton.apply(th, arguments); };
    try { BOB.ui[modName].draw(fakeContext(mainCanvas), s); } catch (e) {
      console.log('  ' + modName + '.draw threw: ' + (e.stack || e.message).split('\n').slice(0, 2).join(' | '));
      failures += 1;
    }
    th.text = origText;
    th.button = origButton;
    return seen;
  }
  function canon(name) {
    return (BOB.rivalState && BOB.rivalState.canonName)
      ? BOB.rivalState.canonName(name)
      : String(name).replace(/ (Verge|Haven)$/, '');
  }

  // ================= Live run: sols 1 -> 6 =================
  console.log('--- live run: fresh seed 1, sols 1 -> 6 ---');
  BOB.core.gameState.resetRun(1);
  let s = BOB.state;
  const chart = BOB.ui.starChartUi.DEFAULT_SYSTEMS;
  const FROZEN_NEXT = { A: 216, B: 384, C: 624 }; // audited, must not move
  check('sol 1 fogFrontAU', s.fogFrontAU, 6.0);
  check('sol 1 no taken sites yet', JSON.stringify(s.takenSites || {}), '{}');

  const EXPECT_FX = { 2: 0.17, 3: 0.33, 4: 0.5, 5: 0.67, 6: 0.83 };
  for (let sol = 2; sol <= 6; sol++) {
    const before = JSON.stringify(s.takenSites || {});
    const got = advanceSol(s);
    if (got !== sol) { console.log('  FAIL did not reach sol ' + sol + ' (at ' + got + ')'); failures += 1; break; }
    const fx = s.fogFrontX;
    console.log('  sol ' + sol + ': AU ' + s.fogFrontAU.toFixed(1) + ', frontX ' + (fx == null ? '?' : fx.toFixed(2)) +
      ', takenSites now ' + Object.keys(s.takenSites || {}).length);
    check('sol ' + sol + ' frontX', Math.round((fx || 0) * 100) / 100, EXPECT_FX[sol]);
    // Expectation, computed from the rule (not hard-coded names): every
    // chart system left of the front, except home and except sites a
    // rival claimed first (rival claims land before the swallow in the
    // same sol transition, and first claim wins).
    const rivalTaken = {};
    Object.keys(s.takenSites || {}).forEach((k) => { if (!s.takenSites[k].fog) rivalTaken[k] = true; });
    const expectFog = chart
      .filter((sys) => sys.x < fx && canon(sys.name) !== 'Brinegate' && !rivalTaken[canon(sys.name)])
      .map((sys) => canon(sys.name));
    const gotFog = Object.keys(s.takenSites || {}).filter((k) => s.takenSites[k].fog);
    const missing = expectFog.filter((k) => gotFog.indexOf(k) < 0);
    const extra = gotFog.filter((k) => expectFog.indexOf(k) < 0);
    check('sol ' + sol + ' fog-swallowed set matches front rule', JSON.stringify(gotFog.sort()), JSON.stringify(expectFog.sort()));
    if (missing.length) console.log('    missing: ' + JSON.stringify(missing));
    if (extra.length) console.log('    extra: ' + JSON.stringify(extra));
    // Home is never swallowed, and no rival entry ever gains a fog flag.
    check('sol ' + sol + ' Brinegate never swallowed', !!(s.takenSites && s.takenSites.Brinegate), false);
    const fogOverRival = Object.keys(s.takenSites || {}).some((k) => s.takenSites[k].fog && rivalTaken[k]);
    check('sol ' + sol + ' fog never overwrites a rival claim', fogOverRival, false);
    // The log carries one named line per swallow this sol.
    const lines = BOB.discoveryLog.lines(s).filter((t) => typeof t === 'string' && t.indexOf('FOG SWALLOWED') === 0);
    const newFog = gotFog.filter((k) => JSON.parse(before).hasOwnProperty(k) === false);
    const newLines = lines.filter((t) => {
      const m = /^FOG SWALLOWED (.+) — SITE LOST$/.exec(t);
      // Log lines carry the full display name ('SALTSPLRE HAVEN'),
      // canon keys strip the suffix ('Saltsplre') — compare display
      // names, upper-cased.
      if (!m) return false;
      const display = newFog.map((k) => {
        const sys = chart.find((s2) => canon(s2.name) === k);
        return sys ? sys.name.toUpperCase() : k.toUpperCase();
      });
      return display.indexOf(m[1]) >= 0;
    });
    console.log('  sol ' + sol + ' new swallows: ' + JSON.stringify(newFog) + ' | log: ' + JSON.stringify(newLines));
    check('sol ' + sol + ' one log line per new swallow', newLines.length, newFog.length);
    // Routes: a fog-swallowed target is flagged by the real flagger;
    // a rival-taken target keeps 'SITE TAKEN'; a free target keeps
    // its audited nextFind.
    s.routes.forEach((r) => {
      const entry = (s.takenSites || {})[canon(r.target)];
      if (entry && entry.fog) {
        check('route ' + r.id + ' fog-flagged taken', !!r.taken, true);
        check('route ' + r.id + ' fog-flagged blocked', !!r.blocked, true);
        check('route ' + r.id + ' fog nextFind 0', r.nextFind, 0);
        check('route ' + r.id + ' fog label SITE LOST', r.label, 'SITE LOST');
        check('route ' + r.id + ' fog warning', r.warning, 'SWALLOWED BY FOG — REROUTE');
        check('route ' + r.id + ' select() refuses', BOB.burn.routePlanner.select(s, r.id), null);
      } else if (entry) {
        check('route ' + r.id + ' rival label SITE TAKEN', r.label, 'SITE TAKEN');
        check('route ' + r.id + ' rival nextFind 0', r.nextFind, 0);
        check('route ' + r.id + ' rival select() refuses', BOB.burn.routePlanner.select(s, r.id), null);
      } else {
        check('route ' + r.id + ' free nextFind ' + FROZEN_NEXT[r.id], r.nextFind, FROZEN_NEXT[r.id]);
        check('route ' + r.id + ' free not blocked', !!(r.blocked || r.taken), false);
      }
    });
    // Core numbers never move under a swallow.
    check('sol ' + sol + ' fogFrontAU = 6-(sol-1)', s.fogFrontAU, 6.0 - (sol - 1) * 1.0);
  }
  const fogTotal = Object.keys(s.takenSites || {}).filter((k) => s.takenSites[k].fog).length;
  const rivalTotal = Object.keys(s.takenSites || {}).filter((k) => !s.takenSites[k].fog).length;
  console.log('  end of sol 6: fog-swallowed ' + fogTotal + ', rival-taken ' + rivalTotal +
    ', routes ' + s.routes.map((r) => r.id + ':' + (r.taken ? (r.fogLost ? 'LOST' : 'TAKEN') : 'free')).join(' '));
  check('at least one route lost to fog (not just rivals)', s.routes.some((r) => r.fogLost), true);
  check('all three routes flagged by sol 6 (A sol 4, B sol 5, C sol 6 — or rival first)',
    s.routes.every((r) => !!r.taken), true);

  // Idempotency: a second applySol for the same sol swallows nothing
  // and logs nothing.
  const logBefore = BOB.discoveryLog.lines(s).length;
  const again = BOB.fog.fogSwallow.applySol(s);
  check('re-apply same sol swallows nothing', JSON.stringify(again), '[]');
  check('re-apply same sol logs nothing', BOB.discoveryLog.lines(s).length, logBefore);

  // Chart + cards draw the fog cause distinctly; the log panel renders
  // the swallow line as text.
  const chartText = captureDraw('starChartUi', s);
  check('chart draws LOST TO FOG', chartText.some((t) => t.indexOf('LOST TO FOG') >= 0), true);
  check('chart never labels a fog site TAKEN BY', chartText.filter((t) => t.indexOf('TAKEN BY') === 0).length,
    Object.keys(s.takenSites || {}).filter((k) => !s.takenSites[k].fog).length);
  const cardText = captureDraw('routeCardsUi', s);
  check('cards draw SWALLOWED BY FOG warning', cardText.some((t) => t.indexOf('SWALLOWED BY FOG') >= 0), true);
  check('cards draw SITE LOST button', cardText.some((t) => t === 'SITE LOST'), true);
  const logText = captureDraw('discoveryLogUi', s);
  check('log panel renders a FOG SWALLOWED line as text',
    logText.some((t) => t.indexOf('FOG SWALLOWED') >= 0), true);
  check('log panel never draws [object Object]', logText.some((t) => t.indexOf('[object Object]') >= 0), false);

  // Rival interaction still works: the leader banked and claimed.
  const leader = s.rivalLeader;
  check('rival leader exists after 6 sols', !!leader, true);
  console.log('  rival leader: ' + (leader ? leader.name + ' banked ' + leader.banked : 'none') +
    ' | player banked ' + s.banked + ' (untouched by swallow)');
  check('diagnostic counters module intact', !!BOB.diagnosticCounters, true);

  // ================= Staged shots: decision stages ONE fog site =================
  // (05/12 shot-2 staging: Velvetfall fog-swallowed alongside Vexa's
  // Driftspire take — chart must show BOTH labels, routes untouched.)
  console.log('--- staged shots: decision stages Velvetfall fog-swallow ---');
  BOB.core.gameState.setupShot('decision', 1);
  s = BOB.state;
  check('decision takenSites Vexa/Driftspire + fog/Velvetfall', JSON.stringify(s.takenSites),
    JSON.stringify({ Driftspire: { by: 'vexa', byName: 'Vexa Marlowe', sol: 4 },
      Velvetfall: { by: 'fog', byName: 'FOG', sol: 4, fog: true } }));
  check('decision route A label still SITE TAKEN', s.routes[0].label, 'SITE TAKEN');
  check('decision route A nextFind still 0', s.routes[0].nextFind, 0);
  check('decision route B nextFind still 384', s.routes[1].nextFind, 384);
  check('decision route C nextFind still 624', s.routes[2].nextFind, 624);
  check('decision route B still the active pick', s.selectedRoute, 1);
  check('decision log has FOG SWALLOWED VELVETFALL line',
    s.log.some((t) => t.indexOf('FOG SWALLOWED VELVETFALL — SITE LOST') >= 0), true);
  check('decision banked still 775 (746 finds + 29 interest)', s.banked, 775);
  const decChart = captureDraw('starChartUi', s);
  check('decision chart still TAKEN BY VEXA', decChart.some((t) => t === 'TAKEN BY VEXA'), true);
  check('decision chart now LOST TO FOG (Velvetfall)', decChart.some((t) => t.indexOf('LOST TO FOG') >= 0), true);
  check('decision chart exactly one LOST TO FOG label',
    decChart.filter((t) => t.indexOf('LOST TO FOG') >= 0).length, 1);
  BOB.core.gameState.setupShot('thesis', 1);
  s = BOB.state;
  check('thesis has no takenSites', JSON.stringify(s.takenSites || {}), '{}');
  check('thesis banked still 775 (746 finds + 29 interest)', s.banked, 775);
  check('thesis fogFrontAU still 3.0', s.fogFrontAU, 3.0);
  check('thesis nextFind still +189', s.nextFindValue, 189);
  BOB.core.gameState.setupShot('debrief', 1);
  s = BOB.state;
  check('debrief banked still 1299 (1234 finds + 65 interest)', s.banked, 1299);
  check('debrief timeline sums to 1299 (finds + interest)',
    (s.totals.timeline || []).reduce((a, e) => a + (e.delta || 0) + (e.interest || 0), 0), 1299);

  if (failures > 0) { console.log('FOG SWALLOW PLAYTEST: FAIL (' + failures + ' failures)'); process.exit(1); }
  console.log('FOG SWALLOW PLAYTEST: ALL PASS');
  process.exit(0);
}

main().catch((e) => { console.error('FOG SWALLOW PLAYTEST ERROR: ' + (e.stack || e.message)); process.exit(2); });
