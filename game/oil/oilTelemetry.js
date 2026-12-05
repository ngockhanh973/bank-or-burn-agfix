// BANK OR BURN — oil telemetry
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Oil statistics for the debrief. The debrief reference is 118 oil bought
// over the run. Bought oil is counted by oilShop in
// state.totals.oilBought; this module counts what was spent (thrust
// events) and how long the ship thrust, and exposes one summary.
// State read/written: state.oilStats {spent, thrustSeconds, bought},
// state.totals.oilBought. Events listened: thrust {oilSpent}.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  function bus() {
    // Canonical bus is BOB.core.events (Foundation events.js); fall back
    // to BOB.events so a module still works standalone in a test harness.
    return (NS.core && NS.core.events) || NS.events || null;
  }
  function on(name, fn) {
    var b = bus();
    if (b) b.on(name, fn);
  }

  var oilTelemetry = {
    init: function (state) {
      if (!state) return;
      if (!state.oilStats || typeof state.oilStats !== 'object') {
        state.oilStats = { spent: 0, thrustSeconds: 0, bought: 0 };
      }
      if (!state.totals || typeof state.totals !== 'object') state.totals = {};
      if (typeof state.totals.oilBought !== 'number') state.totals.oilBought = 0;
      on('thrust', function (payload) {
        oilTelemetry.recordThrust(state, payload);
      });
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      if (!state.oilStats) state.oilStats = { spent: 0, thrustSeconds: 0, bought: 0 };
      // Mirror the shop's bought total into the stats object so the
      // debrief reads one place.
      if (state.totals && typeof state.totals.oilBought === 'number') {
        state.oilStats.bought = state.totals.oilBought;
      }
      if (state.thrusting) {
        state.oilStats.thrustSeconds += (dt || 0);
      }
    },

    recordThrust: function (state, payload) {
      if (!state.oilStats) oilTelemetry.init(state);
      var spent = (payload && payload.oilSpent) || 0;
      state.oilStats.spent += spent;
    },

    oilBought: function (state) {
      return (state.totals && state.totals.oilBought) || 0;
    },

    summary: function (state) {
      var s = state.oilStats || { spent: 0, thrustSeconds: 0, bought: 0 };
      return {
        bought: s.bought || 0,
        spent: Math.round(s.spent || 0),
        thrustSeconds: Math.round(s.thrustSeconds || 0),
        net: Math.round((s.bought || 0) - (s.spent || 0))
      };
    }
  };

  NS.oil = NS.oil || {};
  NS.oil.oilTelemetry = oilTelemetry;
})();
