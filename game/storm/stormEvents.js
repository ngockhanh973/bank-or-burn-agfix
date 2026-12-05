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
    state.fogFront = 2.1 - (newSol - 1) * 0.35; // AU, closing toward home
    events.push('Fog advances to tier ' + tier + '. Front ' + state.fogFront.toFixed(1) + ' AU — closing.');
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
