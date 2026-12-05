// BANK OR BURN — burn ledger
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Records every jump burn for the debrief. The debrief reference total
// is 15 charts burned over the run.
// State read/written: state.burnLedger [{sol, from, to, band, cost}],
// state.totals.burned. Events listened: jump.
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

  var burnLedger = {
    init: function (state) {
      if (!state) return;
      if (!Array.isArray(state.burnLedger)) state.burnLedger = [];
      if (!state.totals || typeof state.totals !== 'object') state.totals = {};
      if (typeof state.totals.burned !== 'number') state.totals.burned = 0;
      on('jump', function (payload) {
        burnLedger.record(state, payload);
      });
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      // Re-sum from the ledger so the total can never drift from the log.
      if (Array.isArray(state.burnLedger)) {
        var sum = 0;
        for (var i = 0; i < state.burnLedger.length; i++) {
          sum += state.burnLedger[i].cost || 0;
        }
        if (!state.totals) state.totals = {};
        state.totals.burned = sum;
      }
    },

    record: function (state, payload) {
      if (!state) return;
      if (!Array.isArray(state.burnLedger)) state.burnLedger = [];
      var cost = (payload && (payload.burned || payload.chartsBurned)) || 0;
      state.burnLedger.push({
        sol: state.sol || 1,
        from: (payload && payload.from) || '',
        to: (payload && payload.to) || '',
        band: (payload && payload.band) || '',
        cost: cost
      });
      if (!state.totals) state.totals = {};
      state.totals.burned = (state.totals.burned || 0) + cost;
    },

    totalBurned: function (state) {
      return (state.totals && state.totals.burned) || 0;
    },

    entries: function (state) {
      return Array.isArray(state.burnLedger) ? state.burnLedger : [];
    }
  };

  NS.burn = NS.burn || {};
  NS.burn.burnLedger = burnLedger;
})();
