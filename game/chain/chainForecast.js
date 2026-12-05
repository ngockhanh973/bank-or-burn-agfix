// BANK OR BURN — chain forecast
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// The decision numbers: what the next find pays, what a strand costs,
// what banking now saves, what pushing two more finds pays.
// Reference state must come out exact: chain x6, fog tier 4, next find a
// Cache (audited base 18) -> 18 x 6 x 1.75 = +189. Strand loss is the
// whole hold at risk: -387 in the reference state. +189 is kept
// everywhere; the chain-x7 / tier-5 miscalculation is never produced.
// State read: state.chain, state.fogTier, state.hold, state.nextFind
// {kind, base}. State written: state.forecast {...}, state.nextFindValue. Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var FOG_MULTIPLIERS = [1.0, 1.25, 1.5, 1.75, 2.0];
  var DEFAULT_NEXT_FIND = { kind: 'Cache', base: 18 };

  function fogMult(tier) {
    tier = Math.round(Number(tier) || 1);
    if (tier < 1) tier = 1;
    if (tier > 5) tier = 5;
    return FOG_MULTIPLIERS[tier - 1];
  }

  var chainForecast = {
    FOG_MULTIPLIERS: FOG_MULTIPLIERS,

    init: function (state) {
      if (!state) return;
      if (!state.nextFind || typeof state.nextFind !== 'object') {
        state.nextFind = { kind: DEFAULT_NEXT_FIND.kind, base: DEFAULT_NEXT_FIND.base };
      }
      if (typeof state.nextFind.base !== 'number') state.nextFind.base = DEFAULT_NEXT_FIND.base;
      if (!state.nextFind.kind) state.nextFind.kind = DEFAULT_NEXT_FIND.kind;
      chainForecast.update(0, state);
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      var chain = Math.round(state.chain || 1);
      chain = chain < 1 ? 1 : (chain > 8 ? 8 : chain);
      var tier = Math.round(state.fogTier || 1);
      tier = tier < 1 ? 1 : (tier > 5 ? 5 : tier);
      var mult = fogMult(tier);
      var next = state.nextFind || DEFAULT_NEXT_FIND;
      var base = (typeof next.base === 'number') ? next.base : DEFAULT_NEXT_FIND.base;
      var kind = next.kind || DEFAULT_NEXT_FIND.kind;

      // Next find pays base x CURRENT chain x fog (chain rises after).
      var nextFind = Math.round(base * chain * mult);
      state.nextFindValue = nextFind;
      // Pushing on: the find after that pays at chain+1, then chain+2,
      // each capped at x8.
      var chainAfterOne = chain + 1 > 8 ? 8 : chain + 1;
      var chainAfterTwo = chain + 2 > 8 ? 8 : chain + 2;
      var secondFind = Math.round(base * chainAfterOne * mult);
      var thirdFind = Math.round(base * chainAfterTwo * mult);

      var holdValue = (state.hold && typeof state.hold.charts === 'number') ? state.hold.charts : 0;

      state.forecast = {
        nextKind: kind,
        nextFind: nextFind,          // +189 in the reference state
        nextChain: chainAfterOne,    // chain after collecting the next find
        strandLoss: holdValue,       // -387 in the reference state
        bankNow: holdValue,          // what banking right now saves
        pushOneMore: secondFind,     // value of the find after the next one
        pushTwoTotal: nextFind + secondFind,
        pushTwoChain: chainAfterTwo, // chain after two more finds
        thirdFind: thirdFind,
        // One-line advice with numbers, for the decision banner.
        advice: 'BANK AT CHAIN x' + chain + ' — +' + holdValue + ' SAFE, NEXT FIND ONLY +' + nextFind
      };
    },

    nextFindValue: function (state) {
      return (state.forecast && state.forecast.nextFind) || 0;
    },

    strandLoss: function (state) {
      return (state.forecast && state.forecast.strandLoss) || 0;
    }
  };

  NS.chain = NS.chain || {};
  NS.chain.chainForecast = chainForecast;
})();
