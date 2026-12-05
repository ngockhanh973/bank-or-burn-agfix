'use strict';
/* BANK OR BURN — rank calculator.
   Rank from banked: S Chartmaster >= 1000, A >= 750, B >= 500, C below.
   1,234 banked is S Chartmaster. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function rankFor(banked) {
    var b = banked || 0;
    if (b >= 1000) return { rank: 'S', title: 'Chartmaster', next: null, toNext: 0 };
    if (b >= 750) return { rank: 'A', title: 'Master Runner', next: 'S', toNext: 1000 - b };
    if (b >= 500) return { rank: 'B', title: 'Runner', next: 'A', toNext: 750 - b };
    return { rank: 'C', title: 'Drifter', next: 'B', toNext: 500 - b };
  }
  BOB.rankCalculator = {
    rankFor: rankFor,
    init: function (state) { return state; },
    update: function (dt, state) { state.rank = rankFor(state.banked || 0); return state; }
  };
})();
