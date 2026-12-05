// BANK OR BURN — chain analytics
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Per-run chain statistics for the debrief: best chain, finds collected,
// banks, strands, and the best chain reached on each sol. The debrief
// reference is best chain x7 over 6 sols.
// State read/written: state.chain, state.chainStats {best, finds, banks,
// strands, bestSol, perSol}, state.totals.bestChain.
// Events listened: find, bank, strand.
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

  var chainAnalytics = {
    init: function (state) {
      if (!state) return;
      if (!state.chainStats || typeof state.chainStats !== 'object') {
        state.chainStats = { best: 1, finds: 0, banks: 0, strands: 0, bestSol: 1, perSol: {} };
      }
      if (!state.totals || typeof state.totals !== 'object') state.totals = {};
      if (typeof state.totals.bestChain !== 'number') state.totals.bestChain = 1;
      on('find', function (payload) {
        chainAnalytics.recordFind(state, payload);
      });
      on('bank', function () {
        chainAnalytics.recordBank(state);
      });
      on('strand', function () {
        chainAnalytics.recordStrand(state);
      });
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      if (!state.chainStats) return;
      // Keep the debrief total in sync even if events were missed.
      var chain = Math.round(state.chain || 1);
      if (chain > state.chainStats.best) {
        state.chainStats.best = chain;
        state.chainStats.bestSol = state.sol || 1;
      }
      if (!state.totals) state.totals = {};
      state.totals.bestChain = state.chainStats.best;
    },

    // A find was collected at `chain` (the chain before it rose).
    recordFind: function (state, payload) {
      if (!state.chainStats) chainAnalytics.init(state);
      state.chainStats.finds += 1;
      var chain = (payload && payload.chain) ? Math.round(payload.chain) : Math.round(state.chain || 1);
      if (chain > state.chainStats.best) {
        state.chainStats.best = chain;
        state.chainStats.bestSol = state.sol || 1;
      }
      var sol = state.sol || 1;
      var cur = state.chainStats.perSol[sol] || 1;
      if (chain > cur) state.chainStats.perSol[sol] = chain;
      if (!state.totals) state.totals = {};
      state.totals.bestChain = state.chainStats.best;
    },

    recordBank: function (state) {
      if (!state.chainStats) chainAnalytics.init(state);
      state.chainStats.banks += 1;
    },

    recordStrand: function (state) {
      if (!state.chainStats) chainAnalytics.init(state);
      state.chainStats.strands += 1;
    },

    bestChain: function (state) {
      return (state.chainStats && state.chainStats.best) || 1;
    },

    summary: function (state) {
      var s = state.chainStats || { best: 1, finds: 0, banks: 0, strands: 0 };
      return {
        best: s.best,
        bestSol: s.bestSol || 1,
        finds: s.finds,
        banks: s.banks,
        strands: s.strands,
        perSol: s.perSol || {}
      };
    }
  };

  NS.chain = NS.chain || {};
  NS.chain.chainAnalytics = chainAnalytics;
})();
