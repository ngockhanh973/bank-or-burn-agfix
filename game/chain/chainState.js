// BANK OR BURN — chain state
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Holds the chain level (1..8) and the unbanked hold. Every other chain
// module reads these fields; none of them owns them but this one.
// State read/written: state.chain, state.hold {charts, count, max},
// state.banked, state.credits. Events: none emitted here.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var CHAIN_MIN = 1;
  var CHAIN_MAX = 8;
  var HOLD_MAX = 10;

  function clamp(n, lo, hi) {
    n = Number(n);
    if (isNaN(n)) return lo;
    return n < lo ? lo : (n > hi ? hi : n);
  }

  var chainState = {
    CHAIN_MIN: CHAIN_MIN,
    CHAIN_MAX: CHAIN_MAX,
    HOLD_MAX: HOLD_MAX,

    // Boot: create the chain slice if missing, never clobber existing values.
    init: function (state) {
      if (!state) return;
      if (typeof state.chain !== 'number') state.chain = CHAIN_MIN;
      if (!state.hold || typeof state.hold !== 'object') {
        state.hold = { charts: 0, count: 0, max: HOLD_MAX };
      }
      if (typeof state.hold.charts !== 'number') state.hold.charts = 0;
      if (typeof state.hold.count !== 'number') state.hold.count = 0;
      if (typeof state.hold.max !== 'number') state.hold.max = HOLD_MAX;
      if (typeof state.banked !== 'number') state.banked = 0;
      if (typeof state.credits !== 'number') state.credits = 0;
      state.chain = clamp(Math.round(state.chain), CHAIN_MIN, CHAIN_MAX);
      state.hold.charts = Math.max(0, Math.round(state.hold.charts));
      state.hold.count = clamp(Math.round(state.hold.count), 0, state.hold.max);
      return state;
    },

    // Per-tick: keep the chain and hold inside their legal ranges.
    update: function (dt, state) {
      if (!state) return;
      if (typeof state.chain !== 'number') state.chain = CHAIN_MIN;
      state.chain = clamp(Math.round(state.chain), CHAIN_MIN, CHAIN_MAX);
      if (!state.hold) state.hold = { charts: 0, count: 0, max: HOLD_MAX };
      state.hold.charts = Math.max(0, Math.round(state.hold.charts));
      state.hold.count = clamp(Math.round(state.hold.count), 0, state.hold.max);
      if (typeof state.banked !== 'number') state.banked = 0;
      if (typeof state.credits !== 'number') state.credits = 0;
    },

    getChain: function (state) {
      return clamp(Math.round(state.chain || CHAIN_MIN), CHAIN_MIN, CHAIN_MAX);
    },

    // Set the chain level, clamped to 1..8. Returns the stored level.
    setChain: function (state, level) {
      state.chain = clamp(Math.round(level), CHAIN_MIN, CHAIN_MAX);
      return state.chain;
    },

    // One more find collected: chain rises by 1, capped at x8.
    stepUp: function (state) {
      state.chain = clamp(chainState.getChain(state) + 1, CHAIN_MIN, CHAIN_MAX);
      return state.chain;
    },

    // Dock, bank or strand: chain falls back to x1.
    resetChain: function (state) {
      state.chain = CHAIN_MIN;
      return state.chain;
    },

    isMaxed: function (state) {
      return chainState.getChain(state) >= CHAIN_MAX;
    },

    holdIsFull: function (state) {
      if (!state.hold) return false;
      return state.hold.count >= (state.hold.max || HOLD_MAX);
    },

    holdCharts: function (state) {
      return (state.hold && typeof state.hold.charts === 'number') ? state.hold.charts : 0;
    }
  };

  NS.chain = NS.chain || {};
  NS.chain.chainState = chainState;
})();
