'use strict';
/* BANK OR BURN — risk meter.
   Risk readout from chain x hold x fog tier. Levels: LOW / RISING /
   HIGH / CRITICAL. The number shown is the strand loss (the hold). */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function risk(state) {
    var chain = state.chain || 1;
    var hold = (state.hold && state.hold.charts) || 0;
    var fog = state.fogTier || 1;
    var score = chain * (1 + hold / 100) * fog;
    var level = 'LOW';
    if (score >= 40) level = 'CRITICAL';
    else if (score >= 24) level = 'HIGH';
    else if (score >= 12) level = 'RISING';
    return {
      score: Math.round(score * 10) / 10, level: level,
      chain: chain, hold: hold, fogTier: fog, strandLoss: hold,
      line: 'RISK ' + level + ' — CHAIN x' + chain + ' · HOLD ' + hold + ' · FOG TIER ' + fog + ' · STRAND -' + hold
    };
  }
  BOB.riskMeter = {
    risk: risk,
    init: function (state) { state.risk = risk(state); return state; },
    update: function (dt, state) { state.risk = risk(state); return state; }
  };
})();
