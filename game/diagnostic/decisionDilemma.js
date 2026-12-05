'use strict';
/* BANK OR BURN — decision dilemma.
   The bank-now vs push-on numbers, from live state. Reference shot 1:
   bank now +387 safe, push on +189, strand -387. +189 is kept exact:
   the next find is a Brine Cache (base 18) at the CURRENT chain (x6)
   in fog tier 4 (x1.75): 18 x 6 x 1.75 = 189. Never +252. The find
   is priced at the chain it is collected at, before it raises the
   chain — so the preview uses the current chain, not chain + 1. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function dilemma(state) {
    var hold = (state.hold && state.hold.charts) || 0;
    var next = null;
    if (BOB.findCollector && state.sites) {
      var cue = BOB.glintBeaconCue ? BOB.glintBeaconCue.nearestGlint(state) : null;
      var site = cue ? (state.sites.filter(function (s) { return s.id === cue.siteId; })[0]) : null;
      if (site) next = BOB.findCollector.nextFindPreview(state, site);
    }
    if (next === null || next === undefined) {
      // Fallback: a Cache (base 18) at the CURRENT chain, current fog tier.
      // At chain x6, fog tier 4 (x1.75): 18 x 6 x 1.75 = 189.
      var fogMul = [1, 1, 1.25, 1.5, 1.75, 2.0][Math.max(1, Math.min(5, state.fogTier || 1))];
      next = Math.round(18 * (state.chain || 1) * fogMul);
    }
    return {
      bankNow: hold, pushOn: next, strandLoss: hold,
      bankLine: 'BANK NOW +' + hold + ' SAFE',
      pushLine: 'PUSH ON +' + next,
      strandLine: 'STRAND -' + hold,
      headline: 'CHAIN x' + (state.chain || 1) + ' — ONE MORE FIND +' + next + ' · STRAND -' + hold
    };
  }
  BOB.decisionDilemma = {
    dilemma: dilemma,
    init: function (state) { state.dilemma = dilemma(state); return state; },
    update: function (dt, state) { state.dilemma = dilemma(state); return state; }
  };
})();
