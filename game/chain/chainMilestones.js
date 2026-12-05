// BANK OR BURN — chain milestones
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// First chain x4 and first chain x8 are feats: each first completion pays
// 25 banked charts (paid by the feat module on the feat event). This
// module only detects the first crossing and fires the event once per run.
// State read/written: state.chain, state.chainMilestones {x4, x8}.
// Events emitted: feat {id, reward}. Events listened: find (re-check).
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var FEAT_REWARD = 25;

  function bus() {
    // Canonical bus is BOB.core.events (Foundation events.js); fall back
    // to BOB.events so a module still works standalone in a test harness.
    return (NS.core && NS.core.events) || NS.events || null;
  }
  function emit(name, payload) {
    var b = bus();
    if (b) b.emit(name, payload);
  }
  function on(name, fn) {
    var b = bus();
    if (b) b.on(name, fn);
  }

  var chainMilestones = {
    FEAT_REWARD: FEAT_REWARD,

    init: function (state) {
      if (!state) return;
      if (!state.chainMilestones || typeof state.chainMilestones !== 'object') {
        state.chainMilestones = { x4: false, x8: false };
      }
      on('find', function () {
        chainMilestones.check(state);
      });
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      chainMilestones.check(state);
    },

    // Check both thresholds. Fires at most once each per run.
    check: function (state) {
      if (!state) return;
      if (!state.chainMilestones) state.chainMilestones = { x4: false, x8: false };
      var chain = Math.round(state.chain || 1);
      if (chain >= 4 && !state.chainMilestones.x4) {
        state.chainMilestones.x4 = true;
        emit('feat', { featId: 'first-chain-x4', reward: FEAT_REWARD });
      }
      if (chain >= 8 && !state.chainMilestones.x8) {
        state.chainMilestones.x8 = true;
        emit('feat', { featId: 'first-chain-x8', reward: FEAT_REWARD });
      }
    },

    reachedX4: function (state) {
      return !!(state.chainMilestones && state.chainMilestones.x4);
    },

    reachedX8: function (state) {
      return !!(state.chainMilestones && state.chainMilestones.x8);
    }
  };

  NS.chain = NS.chain || {};
  NS.chain.chainMilestones = chainMilestones;
})();
