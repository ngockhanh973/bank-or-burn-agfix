// BANK OR BURN — fog visibility
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// How far the ship can see, by fog tier: 420 / 340 / 260 / 190 / 130 px.
// That range is the scan radius: glints beyond it stay dark until the
// ship closes in or scans. Crew hook: state.scanBonus (px, set by the
// crew module — Yuki, Night Owl, at night sols) is added on top.
// State read: state.fogTier, state.scanBonus.
// State written: state.visibility {range, tier}. Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  // Visibility range in px, index 0 = tier 1.
  var VISIBILITY_PX = [420, 340, 260, 190, 130];

  function clampTier(tier) {
    tier = Math.round(Number(tier) || 1);
    return tier < 1 ? 1 : (tier > 5 ? 5 : tier);
  }

  var fogVisibility = {
    VISIBILITY_PX: VISIBILITY_PX,

    init: function (state) {
      if (!state) return;
      fogVisibility.update(0, state);
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      var tier = clampTier(state.fogTier);
      var bonus = (typeof state.scanBonus === 'number') ? state.scanBonus : 0;
      state.visibility = {
        range: VISIBILITY_PX[tier - 1] + bonus,
        tier: tier,
        scanBonus: bonus
      };
    },

    range: function (state) {
      var tier = clampTier(state.fogTier);
      var bonus = (state && typeof state.scanBonus === 'number') ? state.scanBonus : 0;
      return VISIBILITY_PX[tier - 1] + bonus;
    },

    // Can the ship see a point at this distance right now?
    canSee: function (state, distancePx) {
      return distancePx <= fogVisibility.range(state);
    }
  };

  NS.fog = NS.fog || {};
  NS.fog.fogVisibility = fogVisibility;
})();
