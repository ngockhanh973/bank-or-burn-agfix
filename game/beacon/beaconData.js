// BANK OR BURN — beacon data
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// The six beacons: Saltsplre, Velvetfall, Brinegate, Driftspire, Tidedeep,
// Sablelight. Positions and shape are the Foundation ones
// (gameState.makeBeacons): world 3200x1800, Brinegate is the home beacon
// at (1600, 900). A beacon is {name, lit, doomed, x, y, fogTier} — no id;
// the name is the key. init keeps beacons already in state and only
// creates them when they are missing.
// State read/written: state.beacons [{name, lit, doomed, x, y, fogTier}].
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  // Foundation world spots (gameState.makeBeacons). ARCHITECTURE's
  // "Brinegate near x830 y400" is screen space in the thesis shot, not
  // world space; the world spot is (1600, 900).
  var BEACON_SPOTS = [
    { name: 'Saltsplre', x: 420, y: 900, fogTier: 1 },
    { name: 'Velvetfall', x: 900, y: 420, fogTier: 2 },
    { name: 'Brinegate', x: 1600, y: 900, fogTier: 3 },
    { name: 'Driftspire', x: 2100, y: 520, fogTier: 4 },
    { name: 'Tidedeep', x: 2500, y: 1150, fogTier: 5 },
    { name: 'Sablelight', x: 2900, y: 700, fogTier: 1 }
  ];
  var HOME_NAME = 'Brinegate';

  var beaconData = {
    BEACON_SPOTS: BEACON_SPOTS,
    HOME_NAME: HOME_NAME,

    init: function (state) {
      if (!state) return;
      if (!Array.isArray(state.beacons) || state.beacons.length !== 6) {
        state.beacons = BEACON_SPOTS.map(function (s) {
          return { name: s.name, lit: true, doomed: false, x: s.x, y: s.y, fogTier: s.fogTier };
        });
      }
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      if (!Array.isArray(state.beacons)) beaconData.init(state);
    },

    beacons: function (state) {
      return Array.isArray(state.beacons) ? state.beacons : [];
    },

    beaconByName: function (state, name) {
      var list = beaconData.beacons(state);
      for (var i = 0; i < list.length; i++) {
        if (list[i].name === name) return list[i];
      }
      return null;
    },

    home: function (state) {
      return beaconData.beaconByName(state, HOME_NAME);
    },

    // Nearest beacon to a world point, with distance.
    nearestBeacon: function (state, x, y) {
      var list = beaconData.beacons(state);
      var best = null;
      var bestD = Infinity;
      for (var i = 0; i < list.length; i++) {
        var d = Math.hypot((list[i].x || 0) - x, (list[i].y || 0) - y);
        if (d < bestD) { bestD = d; best = list[i]; }
      }
      return { beacon: best, dist: bestD };
    }
  };

  NS.beacon = NS.beacon || {};
  NS.beacon.beaconData = beaconData;
})();
