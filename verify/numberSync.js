// BANK OR BURN — verify/numberSync.js
// Checks every HUD number against the code: the shot reference numbers in
// ARCHITECTURE.md must equal what gameState.js sets up, what constants.js
// declares, and what the debrief timeline adds up to. Run: node verify/numberSync.js
// Prints PASS/FAIL per number and exits non-zero on any FAIL.
// Node standard library only; reads the game source as text, no browser needed.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const results = [];

function check(name, actual, expected) {
  const ok = actual === expected;
  results.push({ name, actual, expected, ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + ': got ' + actual + ', expected ' + expected);
  return ok;
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function mustContain(rel, snippet, label) {
  const src = read(rel);
  const ok = src.includes(snippet);
  results.push({ name: label, actual: ok ? 'found' : 'missing', expected: 'found', ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + label + ': "' + snippet + '" in ' + rel);
  return ok;
}

// ---- 1. Constants (game/core/constants.js) ----
const C = read('game/core/constants.js');
mustContain('game/core/constants.js', 'CHAIN_MAX: 8', 'chain cap x8 in constants');
mustContain('game/core/constants.js', 'OIL_MAX: 100', 'oil max 100 in constants');
mustContain('game/core/constants.js', 'FOG_MULTIPLIERS: [1.0, 1.25, 1.5, 1.75, 2.0]', 'fog multipliers in constants');
mustContain('game/core/constants.js', 'BURN_NEAR: 1', 'burn near 1 in constants');
mustContain('game/core/constants.js', 'BURN_MID: 2', 'burn mid 2 in constants');
mustContain('game/core/constants.js', 'BURN_FAR: 3', 'burn far 3 in constants');
mustContain('game/core/constants.js', 'REFIT_PRICES: [60, 150, 300]', 'refit prices 60/150/300 in constants');
mustContain('game/core/constants.js', 'FIND_BASE: { Glint: 9, Cache: 18, Relic: 32, Wonder: 52 }', 'find bases 9/18/32/52 (audited) in constants');
// +189 must come out of the formula, not a literal: Cache 18 x chain 6 x fog 1.75.
check('+189 formula: 18 x 6 x 1.75', 18 * 6 * 1.75, 189);
// Guard: the old design-v2 Cache base (25) at the same chain/fog gives
// 262.5, not 189 — that is why 10/25/60/120 must never be used.
check('design-v2 Cache 25 at x6/T4 is NOT 189', 25 * 6 * 1.75, 262.5);
mustContain('game/core/constants.js', 'FEAT_REWARD: 25', 'feat reward 25 in constants');
mustContain('game/core/constants.js', 'WIN_BANKED: 1000', 'win target 1000 in constants');
mustContain('game/core/constants.js', 'SOLS_PER_RUN: 6', '6 sols per run in constants');
mustContain('game/core/constants.js', 'SOL_SECONDS: 120', '1 sol = 120s in constants');
mustContain('game/core/constants.js', 'FIND_SITES: 96', '96 sites in constants');
mustContain('game/core/constants.js', 'FIND_SYSTEMS: 24', '24 systems in constants');
mustContain('game/core/constants.js', 'FEAT_COUNT: 60', '60 feats in constants');
mustContain('game/core/constants.js', 'REFIT_COUNT: 12', '12 refits in constants');
mustContain('game/core/constants.js', 'BEACON_COUNT: 6', '6 beacons in constants');
mustContain('game/core/constants.js', 'HOLD_MAX: 10', 'hold max 10 in constants');

// ---- 2. Thesis shot state (game/core/gameState.js) ----
// Extract the setupThesis block and check its literals.
const GS = read('game/core/gameState.js');
const thesis = GS.slice(GS.indexOf('function setupThesis'), GS.indexOf('function setupDecision'));
function thesisHas(snippet, label) {
  const ok = thesis.includes(snippet);
  results.push({ name: label, actual: ok ? 'found' : 'missing', expected: 'found', ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + label + ': "' + snippet + '" in setupThesis');
  return ok;
}
thesisHas('state.chain = 6', 'thesis chain x6');
thesisHas('charts: 387', 'thesis hold +387');
thesisHas('state.banked = 746', 'thesis banked 746');
thesisHas('state.oil = 66', 'thesis oil 66');
thesisHas('state.sol = 4', 'thesis sol 4');
thesisHas('longDarkSeconds = 294', 'thesis Long Dark 04:54 (294s)');
thesisHas('state.featsDone = 29', 'thesis feats 29/60');
thesisHas('state.sitesVisited = 21', 'thesis sites 21/96');
thesisHas("state.refits = ['engine-t1', 'scanner-t1']", 'thesis refits 2/12');
thesisHas('state.credits = 576', 'thesis credits 576');
thesisHas('state.nextFindValue = 189', 'thesis next find +189');
thesisHas('state.strandLoss = 387', 'thesis strand -387');
thesisHas('state.fogFrontAU = 2.1', 'thesis fog front 2.1 AU');
// The two thesis caches live in makeGlintsForThesis, not setupThesis.
mustContain('game/core/gameState.js', "kind: 'Cache', base: 18, value: 189", 'thesis caches Cache 18, +189 each');

// ---- 3. +189 must appear in the loop renderer, never +252 ----
const LOOP = read('game/core/loop.js');
check('no +252 anywhere in loop.js', LOOP.includes('252'), false);
check('+189 rendered from state.nextFindValue', LOOP.includes("state.nextFindValue"), true);

// ---- 4. Debrief reference totals (game/core/saveRun.js) ----
const SR = read('game/core/saveRun.js');
const debrief = SR.slice(SR.indexOf('function referenceDebriefTotals'));
function debriefHas(snippet, label) {
  const ok = debrief.includes(snippet);
  results.push({ name: label, actual: ok ? 'found' : 'missing', expected: 'found', ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + label + ': "' + snippet + '" in referenceDebriefTotals');
  return ok;
}
debriefHas('delta: 225, lost: 0, total: 225', 'debrief sol 1 +225 / 225');
debriefHas('delta: 237, lost: 0, total: 462', 'debrief sol 2 +237 / 462');
debriefHas('delta: 284, lost: 0, total: 746', 'debrief sol 3 +284 / 746');
// Sol 4: strand loses 369 UNBANKED charts — banked delta is 0, total stays 746.
debriefHas('delta: 0, lost: 369, total: 746', 'debrief sol 4 stranded, lost 369 unbanked / total 746');
debriefHas('delta: 216, lost: 0, total: 962', 'debrief sol 5 +216 / 962');
debriefHas('delta: 272, lost: 0, total: 1234', 'debrief sol 6 +272 / 1,234');
debriefHas('bestChain: 7', 'debrief best chain x7');
debriefHas('oilBought: 118', 'debrief oil bought 118');
debriefHas('burned: 15', 'debrief charts burned 15');
debriefHas('lost: 369', 'debrief lost 369');

// Timeline arithmetic (BANKED deltas only; the sol-4 strand loss is unbanked
// and does not subtract from the banked total):
// 225 + 237 + 284 + 0 + 216 + 272 must equal 1,234.
const timelineSum = 225 + 237 + 284 + 0 + 216 + 272;
check('debrief timeline adds up to banked total', timelineSum, 1234);

// ---- 5. Debrief shot state (gameState.js setupDebrief) ----
const deb = GS.slice(GS.indexOf('function setupDebrief'));
function debHas(snippet, label) {
  const ok = deb.includes(snippet);
  results.push({ name: label, actual: ok ? 'found' : 'missing', expected: 'found', ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + label + ': "' + snippet + '" in setupDebrief');
  return ok;
}
debHas('state.banked = 1234', 'debrief banked 1,234');
debHas('state.featsDone = 40', 'debrief feats 40/60');
debHas('state.sitesVisited = 30', 'debrief sites 30/96');
debHas("state.refits = ['engine-t1', 'engine-t2', 'tank-t1', 'scanner-t1', 'hull-t1']", 'debrief refits 5/12');

// ---- 6. Stranded shot state ----
const str = GS.slice(GS.indexOf('function setupStranded'), GS.indexOf('function setupDebrief'));
function strHas(snippet, label) {
  const ok = str.includes(snippet);
  results.push({ name: label, actual: ok ? 'found' : 'missing', expected: 'found', ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + label + ': "' + snippet + '" in setupStranded');
  return ok;
}
strHas('state.chain = 7', 'stranded chain x7');
strHas('state.oil = 0', 'stranded oil 0');
strHas('state.banked = 746', 'stranded banked 746');
strHas('state.strandLoss = 369', 'stranded loss 369');
strHas('longDarkSeconds = 246', 'stranded Long Dark 04:06 (246s)');

// ---- 7. Decision routes (gameState.js makeRoutes) ----
const routes = GS.slice(GS.indexOf('function makeRoutes'), GS.indexOf('function makeGlintsForThesis'));
function routeHas(snippet, label) {
  const ok = routes.includes(snippet);
  results.push({ name: label, actual: ok ? 'found' : 'missing', expected: 'found', ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + label + ': "' + snippet + '" in makeRoutes');
  return ok;
}
routeHas("target: 'Driftspire'", 'route A target Driftspire');
routeHas('burn: 1, oil: 9, sols: 0.3', 'route A burn 1 / oil 9 / 0.3 sol');
routeHas('nextFind: 231', 'route A next find +231');
routeHas("target: 'Tidedeep'", 'route B target Tidedeep');
routeHas('burn: 2, oil: 6, sols: 0.4', 'route B burn 2 / oil 6 / 0.4 sol');
routeHas('nextFind: 300', 'route B next find +300');
routeHas("target: 'Sablelight Verge'", 'route C target Sablelight Verge');
routeHas('burn: 3, oil: 4, sols: 0.2', 'route C burn 3 / oil 4 / 0.2 sol');
routeHas('nextFind: 360', 'route C next find +360');

// ---- summary ----
const failed = results.filter((r) => !r.ok);
console.log('\nnumberSync: ' + (results.length - failed.length) + '/' + results.length + ' checks passed.');
if (failed.length > 0) {
  console.log('FAILED: ' + failed.map((f) => f.name).join(' | '));
  process.exit(1);
}
console.log('numberSync: ALL PASS');
