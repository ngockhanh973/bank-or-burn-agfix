'use strict';
/* BANK OR BURN — live advice.
   One line, "BEST NOW: ...", with real numbers: bank when the hold is
   big or oil is low, push when the next find beats the risk. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function advice(state) {
    var d = BOB.decisionDilemma ? BOB.decisionDilemma.dilemma(state) : { bankNow: 0, pushOn: 0, strandLoss: 0 };
    var oil = state.oil || 0;
    var chain = state.chain || 1;
    var fog = state.fogTier || 1;
    var hold = d.bankNow;
    if (oil < 20 && hold > 0) {
      return 'BEST NOW: BANK AT CHAIN x' + chain + ' — +' + hold + ' SAFE, OIL ' + Math.round(oil) + ' WON’T REACH THE NEXT GLINT';
    }
    if (fog >= 4 && hold >= 300) {
      return 'BEST NOW: BANK AT CHAIN x' + chain + ' — +' + hold + ' SAFE, NEXT FIND ONLY +' + d.pushOn + ' IN FOG TIER ' + fog;
    }
    if (chain >= 7) {
      return 'BEST NOW: BANK AT CHAIN x' + chain + ' — +' + hold + ' SAFE, NEXT FIND ONLY +' + d.pushOn;
    }
    if (hold === 0) {
      return 'BEST NOW: SCAN (SPACE) — FIND THE FIRST GLINT, CHAIN x2';
    }
    return 'BEST NOW: PUSH ON — NEXT FIND +' + d.pushOn + ' AT CHAIN x' + Math.min(8, chain + 1) + ', STRAND -' + d.strandLoss;
  }
  BOB.liveAdvice = {
    advice: advice,
    init: function (state) { state.advice = advice(state); return state; },
    update: function (dt, state) { state.advice = advice(state); return state; }
  };
})();
