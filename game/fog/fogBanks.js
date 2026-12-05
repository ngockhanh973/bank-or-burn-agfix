// BANK OR BURN — fog banks
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Three drifting fog banks (the middle depth layer). Each has a position,
// a radius and a slow drift velocity, all seeded from the run seed so a
// run is deterministic. Banks drift and wrap around the chart edges.
// State read: state.seed. State written: state.fogBanks [{x, y, r, vx, vy}].
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var BANK_COUNT = 3;

  function rngFor(seed) {
    var a = (Number(seed) || 1) >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var fogBanks = {
    BANK_COUNT: BANK_COUNT,

    init: function (state) {
      if (!state) return;
      if (Array.isArray(state.fogBanks) && state.fogBanks.length === BANK_COUNT) {
        return state;
      }
      var rand = rngFor(state.seed || 1);
      var banks = [];
      for (var i = 0; i < BANK_COUNT; i++) {
        banks.push({
          x: 200 + rand() * 2800,
          y: 120 + rand() * 1560,
          r: 120 + rand() * 100,
          vx: (rand() - 0.5) * 6,
          vy: (rand() - 0.5) * 4
        });
      }
      state.fogBanks = banks;
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      if (!Array.isArray(state.fogBanks)) fogBanks.init(state);
      var banks = state.fogBanks;
      for (var i = 0; i < banks.length; i++) {
        var b = banks[i];
        b.x += b.vx * (dt || 0);
        b.y += b.vy * (dt || 0);
        // Wrap around the chart with the radius as margin.
        if (b.x < -b.r) b.x = 3200 + b.r;
        if (b.x > 3200 + b.r) b.x = -b.r;
        if (b.y < -b.r) b.y = 1800 + b.r;
        if (b.y > 1800 + b.r) b.y = -b.r;
      }
    },

    banks: function (state) {
      return Array.isArray(state.fogBanks) ? state.fogBanks : [];
    },

    // Is a world point inside any bank (for the visibility check)?
    insideAny: function (state, x, y) {
      var banks = fogBanks.banks(state);
      for (var i = 0; i < banks.length; i++) {
        if (Math.hypot(banks[i].x - x, banks[i].y - y) < banks[i].r) return true;
      }
      return false;
    }
  };

  NS.fog = NS.fog || {};
  NS.fog.fogBanks = fogBanks;
})();
