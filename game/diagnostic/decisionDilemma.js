'use strict';
/* BANK OR BURN — decision dilemma.
   The bank-now vs push-on numbers, from live state. Reference shot 1:
   bank now +387 safe, push on +189, strand -387. +189 is kept exact:
   the next find is a Brine Cache (base 18) at the CURRENT chain (x6)
   in fog tier 4 (x1.75): 18 x 6 x 1.75 = 189. Never +252. The find
   is priced at the chain it is collected at, before it raises the
   chain — so the preview uses the current chain, not chain + 1.
   Bank interest (mechanic #5) is the third number in the dilemma:
   banking the hold ALSO starts it earning +2%/sol on the whole
   banked balance — at banked 775 that is +16 next sol. Pushing on
   earns nothing until the find is banked, and risks the hold. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function dilemma(state) {
    var hold = (state.hold && state.hold.charts) || 0;
    var banked = (typeof state.banked === 'number') ? state.banked : 0;
    // Interest the banked balance earns next sol (Math.round, same as
    // bankInterest.interestFor when it is loaded; computed here so the
    // dilemma never depends on load order).
    var interestRate = 0.02;
    if (BOB.core && BOB.core.constants && typeof BOB.core.constants.INTEREST_RATE === 'number') {
      interestRate = BOB.core.constants.INTEREST_RATE;
    }
    var interestPerSol = Math.round(banked * interestRate);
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
      banked: banked, interestPerSol: interestPerSol, interestRate: interestRate,
      interestAccrued: (state.totals && state.totals.interestAccrued) || 0,
      bankLine: 'BANK NOW +' + hold + ' SAFE · +' + interestPerSol + '/SOL INTEREST',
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
