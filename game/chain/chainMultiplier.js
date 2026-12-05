// BANK OR BURN — chain multiplier
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Find value = base x chain x fog tier. Chain 1..8, cap x8. Fog tier
// multipliers are exactly 1.0 / 1.25 / 1.5 / 1.75 / 2.0 for tiers 1..5.
// NOTE on bases: the audited Antigravity-fix bases are Glint 9 / Cache 18 /
// Relic 32 / Wonder 52 (ARCHITECTURE.md, fixed 05/12). They are the only
// bases that reconcile with the reference +189: Cache 18 x chain 6 x fog
// tier 4 (1.75) = 189 exactly. The old design-v2 bases are WRONG — never
// use them (they do not give +189). This module takes the base as an argument, so the +189 holds with
// the audited base 18.
// State read: state.chain, state.fogTier. State written: state.chainMult
// {chain, fog, combined}. Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  // Fog tier multipliers, index 0 = tier 1. Exact per design.
  var FOG_MULTIPLIERS = [1.0, 1.25, 1.5, 1.75, 2.0];

  // Audited tier bases (see header note). Kept here so every module that
  // needs a default base uses the same numbers.
  var TIER_BASES = { Glint: 9, Cache: 18, Relic: 32, Wonder: 52 };

  function clampTier(tier) {
    tier = Math.round(Number(tier) || 1);
    return tier < 1 ? 1 : (tier > 5 ? 5 : tier);
  }

  var chainMultiplier = {
    FOG_MULTIPLIERS: FOG_MULTIPLIERS,
    TIER_BASES: TIER_BASES,

    init: function (state) {
      if (!state) return;
      if (typeof state.chain !== 'number') state.chain = 1;
      if (typeof state.fogTier !== 'number') state.fogTier = 1;
      state.fogTier = clampTier(state.fogTier);
      chainMultiplier.update(0, state);
      return state;
    },

    // Recompute the combined multiplier every tick; render + forecast read it.
    update: function (dt, state) {
      if (!state) return;
      var chain = Math.round(state.chain || 1);
      chain = chain < 1 ? 1 : (chain > 8 ? 8 : chain);
      var tier = clampTier(state.fogTier);
      state.fogTier = tier;
      state.chainMult = {
        chain: chain,
        fog: FOG_MULTIPLIERS[tier - 1],
        tier: tier,
        combined: chain * FOG_MULTIPLIERS[tier - 1]
      };
    },

    fogMultiplier: function (tier) {
      return FOG_MULTIPLIERS[clampTier(tier) - 1];
    },

    chainOnly: function (state) {
      var c = Math.round(state.chain || 1);
      return c < 1 ? 1 : (c > 8 ? 8 : c);
    },

    // Combined multiplier (chain x fog) at the current state.
    current: function (state) {
      return chainMultiplier.chainOnly(state) * chainMultiplier.fogMultiplier(state.fogTier);
    },

    // The one formula of the game. base x chain x fog, rounded to whole charts.
    valueFor: function (base, chain, fogTier) {
      var c = Math.round(chain || 1);
      c = c < 1 ? 1 : (c > 8 ? 8 : c);
      return Math.round(Number(base || 0) * c * chainMultiplier.fogMultiplier(fogTier));
    },

    // Value of a find of this kind collected right now, at current chain/fog.
    valueNow: function (state, base) {
      return chainMultiplier.valueFor(base, state.chain, state.fogTier);
    },

    baseForKind: function (kind) {
      return TIER_BASES[kind] || 0;
    }
  };

  NS.chain = NS.chain || {};
  NS.chain.chainMultiplier = chainMultiplier;
})();
