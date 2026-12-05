'use strict';
/* BANK OR BURN — storm events.
   Per-sol events, applied when a sol changes: fog advances 1 tier
   toward home, the outermost lit beacon is doomed on sol 5, rivals move.
   Listens to the 'sol' event and also runs from update() on sol change. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function applySol(state, newSol) {
    var events = [];
    var tier = Math.min(5, newSol);
    state.fogTier = tier;
    // AU for the log text: the same number the fog wall label shows
    // (state.fogFrontAU, maintained by solClock: FOG_FRONT_START_AU 6.0
    // minus 1.0/sol, so sol 4 = 3.0). The old formula here
    // (2.1 - (sol-1)*0.35) was a different scale and made the storm log
    // disagree with the wall label at the same sol. Do NOT write the AU
    // into state.fogFront — that field is a 0..1 fraction for the wall X
    // position (fogRender), not an AU.
    var startAU = 6.0;
    try {
      if (BOB.core && BOB.core.constants && typeof BOB.core.constants.FOG_FRONT_START_AU === 'number')
        startAU = BOB.core.constants.FOG_FRONT_START_AU;
    } catch (e) {}
    var au = (typeof state.fogFrontAU === 'number')
      ? state.fogFrontAU
      : Math.max(0, startAU - (newSol - 1) * 1.0);
    events.push('Fog advances to tier ' + tier + '. Front ' + au.toFixed(1) + ' AU — closing.');
    // Fix 3-4: the front has passed chart systems — the fog swallows
    // them by name (discovery log + takenSites + route flags, via
    // fogSwallow). Guarded once-per-sol, so this is a no-op when the
    // live choke points (solClock / timeSkip) already swallowed this
    // sol; this module is unwired in the live loop today, so the call
    // is the semantic home, not the live trigger.
    if (BOB.fog && BOB.fog.fogSwallow && BOB.fog.fogSwallow.applySol) {
      BOB.fog.fogSwallow.applySol(state);
    }
    if (newSol === 5 && state.beacons) {
      var outer = null;
      state.beacons.forEach(function (b) { if (b.lit && !b.doomed) outer = b; });
      if (outer) {
        outer.doomed = true; outer.lit = false;
        events.push('Outer beacon ' + outer.name + ' swallowed by fog — lost.');
        if (BOB.discoveryLog) BOB.discoveryLog.add(state, 'BEACON LOST: ' + outer.name + ' swallowed by fog.');
      }
    }
    if (newSol === 6) events.push('The Long Dark arrives at the end of this sol.');
    state.stormEvents = events;
    events.forEach(function (e) { if (BOB.discoveryLog) BOB.discoveryLog.add(state, e); });
    return events;
  }
  BOB.stormEvents = {
    applySol: applySol,
    init: function (state) {
      if (BOB.events && BOB.events.on) BOB.events.on('sol', function (p) { applySol(state, (p && p.sol) || state.sol || 1); });
      return state;
    },
    update: function (dt, state) {
      if (state.sol !== state._stormSolApplied) {
        state._stormSolApplied = state.sol;
        applySol(state, state.sol || 1);
      }
      return state;
    }
  };
})();
