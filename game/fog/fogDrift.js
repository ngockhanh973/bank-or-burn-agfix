// BANK OR BURN — fog drift
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// The fog pushes the ship away from the wall (toward +x, home): deeper
// fog, harder push (loop.js: (tier - 1) * 3). Hull refits cut the drift
// by 20/40/60% (highest tier wins).
// Docked ships are not drifted. The force is applied to ship velocity
// here, so thrust has to fight it — that is the tier-5 risk in numbers.
// State read: state.fogTier, state.refits, state.dockedAt.
// State written: state.ship.vx, state.fogDrift {accel, tier}.
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var DRIFT_PER_TIER = 3; // px/s^2 of push per fog tier above tier 1 (loop.js)
  var HULL_REDUCTION = { 'hull-t1': 0.20, 'hull-t2': 0.40, 'hull-t3': 0.60 };

  var fogDrift = {
    DRIFT_PER_TIER: DRIFT_PER_TIER,

    init: function (state) {
      if (!state) return;
      if (!state.fogDrift) state.fogDrift = { accel: 0, tier: 1 };
      return state;
    },

    update: function (dt, state) {
      if (!state || !state.ship) return;
      var tier = Math.round(state.fogTier || 1);
      tier = tier < 1 ? 1 : (tier > 5 ? 5 : tier);
      var accel = fogDrift.driftAccel(state);
      state.fogDrift = { accel: accel, tier: tier };
      if (state.dockedAt || state.stranded) return;
      if (!dt || dt <= 0) return;
      // Push toward the fog wall (-x).
      state.ship.vx = (state.ship.vx || 0) + accel * dt;
    },

    // Drift acceleration right now, after the Hull refit reduction.
    driftAccel: function (state) {
      var tier = Math.round((state && state.fogTier) || 1);
      tier = tier < 1 ? 1 : (tier > 5 ? 5 : tier);
      var reduction = 0;
      var refits = (state && state.refits) || [];
      for (var i = 0; i < refits.length; i++) {
        var r = HULL_REDUCTION[refits[i]] || 0;
        if (r > reduction) reduction = r;
      }
      return (tier - 1) * DRIFT_PER_TIER * (1 - reduction);
    },

    driftForce: function (state) {
      return fogDrift.driftAccel(state);
    }
  };

  NS.fog = NS.fog || {};
  NS.fog.fogDrift = fogDrift;
})();
