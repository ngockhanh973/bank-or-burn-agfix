// BANK OR BURN — fog swallows named sites (Fix 3-4).
// Fresh code written in this session from ARCHITECTURE.md + the taken-site
// pattern (rivalState.claimSite / routePlanner.markTakenRoutes).
//
// The fog front sweeps the star chart left to right as its AU distance
// closes: frontX = (6.0 - fogFrontAU) / 6.0, so sol 2 = 0.17, sol 3 =
// 0.33, sol 4 = 0.50, sol 5 = 0.67, sol 6 = 0.83. A chart system whose x
// sits left of the front has been passed by the fog and is SWALLOWED:
//   - the site is recorded in state.takenSites with {by: 'fog',
//     byName: 'FOG', sol, fog: true} — the SAME map rivals claim into,
//     so first claim wins both ways: a rival-held site is never
//     re-swallowed, and a swallowed site can never be claimed by a
//     rival afterwards (pickClaimSite already excludes taken sites);
//   - the discovery log carries one line per site, with its name:
//     'FOG SWALLOWED DRIFTSPIRE — SITE LOST';
//   - the star chart dims the site (the taken branch already dims any
//     takenSites entry) and labels it 'LOST TO FOG', never 'TAKEN BY …';
//   - routes to a swallowed site are flagged by the REAL route flagger
//     (routePlanner.markTakenRoutes, the call rivalAi makes at claim
//     time): taken/blocked, nextFind 0, select() refuses.
// Home (Brinegate) is never swallowed — same rule as rival claims.
// Frozen shot states (state.shot) never swallow: their takenSites and
// log lines are staged reference, and the decision shot's 'Vexa took
// Driftspire' must stay exactly as staged.
//
// Route deaths on the linear front, for a live run: A Driftspire (x
// 0.44) at sol 4, B Tidedeep (0.58) at sol 5, C Sablelight (0.72) at
// sol 6. The staged forecast line ('Sablelight swallowed in 1 sol
// (Sol 5)') is frozen shot text; the live rule eats Sablelight one sol
// later, at sol 6. Nothing else changes: no AU, tier, banked, chain or
// route number is written here — fogFrontAU stays the solClock value
// (sol 4 = 3.0 AU), and unflagged routes keep 216 / 384 / 624.
//
// Choke points (mirror rivalAi.advanceSol, which lives in the same two
// places): solClock.advanceSol (natural rollover) and
// timeSkip.execute (docked skip). stormEvents.applySol also calls this
// for the same sol — the once-per-sol guard (_fogSwallowSol) makes a
// second call for the same sol a no-op, so no path can double-swallow
// or double-log. stormEvents itself is unwired in the live loop today,
// so the solClock/timeSkip calls are the ones that actually fire.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var START_AU = 6.0; // fogFrontAU at sol 1 (constants.FOG_FRONT_START_AU)
  var HOME_KEY = 'Brinegate'; // home beacon: never swallowed, never claimed

  function clamp01(v) {
    if (v < 0) return 0;
    if (v > 1) return 1;
    return v;
  }

  // Canonical site key, shared with rivalState: 'Sablelight Verge' on
  // the chart is graph id 'Sablelight' (canonName strips the suffix).
  function canonName(name) {
    if (NS.rivalState && NS.rivalState.canonName) return NS.rivalState.canonName(name);
    return String(name == null ? '' : name).replace(/ (Verge|Haven)$/, '');
  }

  // Chart fraction the fog front has reached: 0 at 6.0 AU (sol 1), 1
  // when the front arrives (0 AU). AU is the canonical solClock value;
  // a missing fogFrontAU is derived from sol (6.0 - (sol-1) * 1.0),
  // the same derivation fogRender uses for the wall label.
  function frontX(state) {
    var au;
    if (state && typeof state.fogFrontAU === 'number') au = state.fogFrontAU;
    else if (NS.fog && NS.fog.fogTimeline && NS.fog.fogTimeline.auAtSol) au = NS.fog.fogTimeline.auAtSol((state && state.sol) || 1);
    else au = Math.max(0, START_AU - (((state && state.sol) || 1) - 1) * 1.0);
    return clamp01((START_AU - au) / START_AU);
  }

  // The systems the star chart actually shows: state.systems when a
  // run has them, else the chart's own DEFAULT_SYSTEMS (the same
  // fallback starChartUi.draw uses, so a swallow can only ever land on
  // a dot the player can see).
  function chartSystems(state) {
    if (state && Array.isArray(state.systems) && state.systems.length) return state.systems;
    if (NS.ui && NS.ui.starChartUi && Array.isArray(NS.ui.starChartUi.DEFAULT_SYSTEMS)) return NS.ui.starChartUi.DEFAULT_SYSTEMS;
    return [];
  }

  // Record one site as fog-swallowed. First claim wins: a site a rival
  // already took, or the fog already ate, is a no-op returning null.
  // Returns the takenSites entry, or null.
  function swallowSite(state, siteName, sol) {
    if (!state || !siteName) return null;
    if (!state.takenSites) state.takenSites = {};
    var key = canonName(siteName);
    if (!key || key === HOME_KEY) return null;
    if (state.takenSites[key]) return null;
    var entry = { by: 'fog', byName: 'FOG', sol: sol || state.sol || 1, fog: true };
    state.takenSites[key] = entry;
    return entry;
  }

  // Is this site fog-swallowed (not rival-taken)? Any reader that needs
  // the cause — chart label, route card — checks entry.fog.
  function isFogSwallowed(state, siteName) {
    if (!state || !state.takenSites || !siteName) return null;
    var entry = state.takenSites[canonName(siteName)] || null;
    return (entry && entry.fog) ? entry : null;
  }

  // Swallow every chart system the front has passed, for the sol being
  // entered. Returns the display names swallowed this sol (usually
  // 0-5). Logs one named line per site into the discovery log and flags
  // the live routes through the real markTakenRoutes. No core number
  // is written: banked, chain, AU, tier and route values are untouched.
  function applySol(state) {
    if (!state || state.shot) return [];
    var sol = state.sol || 1;
    if (state._fogSwallowSol === sol) return [];
    state._fogSwallowSol = sol;
    var fx = frontX(state);
    // The chart line follows the same front the swallows are judged
    // against, so a dimmed site always sits left of the dashed line.
    state.fogFrontX = fx;
    var systems = chartSystems(state);
    var swallowed = [];
    var i;
    for (i = 0; i < systems.length; i++) {
      var s = systems[i];
      if (!s || typeof s.x !== 'number') continue;
      if (s.x >= fx) continue;
      var entry = swallowSite(state, s.name, sol);
      if (entry) swallowed.push(s.name);
    }
    if (!swallowed.length) return swallowed;
    for (i = 0; i < swallowed.length; i++) {
      if (NS.discoveryLog && NS.discoveryLog.add) {
        NS.discoveryLog.add(state, 'FOG SWALLOWED ' + String(swallowed[i]).toUpperCase() + ' — SITE LOST');
      }
    }
    // Flag the live routes through the real flagger — the same call
    // rivalAi makes at claim time, so a swallowed route is flagged
    // exactly like a taken one (taken/blocked, nextFind 0).
    if (NS.burn && NS.burn.routePlanner && NS.burn.routePlanner.markTakenRoutes) {
      NS.burn.routePlanner.markTakenRoutes(state);
    }
    return swallowed;
  }

  NS.fog = NS.fog || {};
  NS.fog.fogSwallow = {
    applySol: applySol,
    swallowSite: swallowSite,
    isFogSwallowed: isFogSwallowed,
    frontX: frontX,
    chartSystems: chartSystems,
    START_AU: START_AU,
    HOME_KEY: HOME_KEY
  };
})();
