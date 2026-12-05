// BANK OR BURN — fog tiers
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Five fog tiers. Find multipliers are exactly 1.0 / 1.25 / 1.5 / 1.75 /
// 2.0. Deeper fog pays more, drifts harder and hides more — the same tier
// number drives value (chainMultiplier), drift (fogDrift), visibility
// (fogVisibility) and hazards (fogHazards).
// State read/written: state.fogTier (1..5). Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var TIERS = [
    { tier: 1, mult: 1.0, label: 'THIN FOG', color: '#2E6B6B' },
    { tier: 2, mult: 1.25, label: 'DRIFTING FOG', color: '#1F5454' },
    { tier: 3, mult: 1.5, label: 'THICK FOG', color: '#174545' },
    { tier: 4, mult: 1.75, label: 'HEAVY FOG', color: '#0E3A3A' },
    { tier: 5, mult: 2.0, label: 'THE LONG DARK', color: '#0A2E2E' }
  ];

  function clampTier(tier) {
    tier = Math.round(Number(tier) || 1);
    return tier < 1 ? 1 : (tier > 5 ? 5 : tier);
  }

  var fogTiers = {
    TIERS: TIERS,

    init: function (state) {
      if (!state) return;
      if (typeof state.fogTier !== 'number') state.fogTier = 1;
      state.fogTier = clampTier(state.fogTier);
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      if (typeof state.fogTier !== 'number') state.fogTier = 1;
      state.fogTier = clampTier(state.fogTier);
    },

    tier: function (state) {
      return clampTier(state.fogTier);
    },

    multiplier: function (tier) {
      return TIERS[clampTier(tier) - 1].mult;
    },

    label: function (tier) {
      return TIERS[clampTier(tier) - 1].label;
    },

    color: function (tier) {
      return TIERS[clampTier(tier) - 1].color;
    },

    // The tier the ship sits in for a given sol: 1 tier per sol.
    tierForSol: function (sol) {
      return clampTier(sol);
    },

    describe: function (tier) {
      return TIERS[clampTier(tier) - 1];
    }
  };

  NS.fog = NS.fog || {};
  NS.fog.fogTiers = fogTiers;
})();
