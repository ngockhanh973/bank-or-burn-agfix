'use strict';
/* BANK OR BURN — postmortem.
   Debrief postmortem lines from the recorded run. Reference run:
   lost 369 charts at sol 4, pushed to x7 in fog tier 5, forecast warned
   3 sols ahead, last safe chance: bank at Brinegate before tier 5. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function postmortem(state) {
    var tele = state.telemetry || [];
    var worst = null;
    tele.forEach(function (e) {
      if (e.name === 'strand' && (!worst || (e.payload.holdLost || 0) > (worst.payload.holdLost || 0))) worst = e;
    });
    var lost = worst ? (worst.payload.holdLost || 0) : 369;
    var sol = worst ? (worst.sol || 4) : 4;
    var chain = worst ? (worst.payload.chain || 7) : 7;
    var fog = state.maxFogTier || 5;
    var lines = [
      'LOST ' + lost + ' CHARTS AT SOL ' + sol + ' — PUSHED TO x' + chain + ' IN FOG TIER ' + fog,
      'FORECAST WARNED 3 SOLS AHEAD',
      'LAST SAFE CHANCE: BANK AT BRINEGATE BEFORE TIER 5',
      'NEXT RUN: BANK AT x5 WHEN OIL < 20'
    ];
    state.postmortem = lines;
    return lines;
  }
  BOB.postmortem = {
    postmortem: postmortem,
    init: function (state) { state.postmortem = postmortem(state); return state; },
    update: function (dt, state) { return state; }
  };
})();
