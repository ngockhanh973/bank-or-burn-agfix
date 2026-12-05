// BANK OR BURN — beacon route hint
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// The nearest lit beacon and how far away it is — the "fly home and bank"
// hint. Distance is given in px and in AU (1 AU = 160 px), with the
// bearing from the ship, so the HUD and the forecast can both use it.
// Only lit beacons count: a doomed beacon is never the way home.
// State read: state.ship, state.beacons.
// State written: state.beaconHint {name, distancePx, distanceAu, angle}.
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var PX_PER_AU = 160;

  var beaconRouteHint = {
    PX_PER_AU: PX_PER_AU,

    init: function (state) {
      if (!state) return;
      beaconRouteHint.update(0, state);
      return state;
    },

    update: function (dt, state) {
      if (!state || !state.ship) return;
      var hint = beaconRouteHint.nearestLit(state);
      state.beaconHint = hint;
    },

    nearestLit: function (state) {
      if (!Array.isArray(state.beacons) || !state.ship) return null;
      var best = null;
      var bestD = Infinity;
      for (var i = 0; i < state.beacons.length; i++) {
        var b = state.beacons[i];
        if (!b.lit || b.doomed) continue;
        var d = Math.hypot((b.x || 0) - state.ship.x, (b.y || 0) - state.ship.y);
        if (d < bestD) { bestD = d; best = b; }
      }
      if (!best) return null;
      return {
        name: best.name,
        distancePx: Math.round(bestD),
        distanceAu: Math.round((bestD / PX_PER_AU) * 10) / 10,
        angle: Math.atan2((best.y || 0) - state.ship.y, (best.x || 0) - state.ship.x)
      };
    },

    hint: function (state) {
      return (state && state.beaconHint) || null;
    }
  };

  NS.beacon = NS.beacon || {};
  NS.beacon.beaconRouteHint = beaconRouteHint;
})();
