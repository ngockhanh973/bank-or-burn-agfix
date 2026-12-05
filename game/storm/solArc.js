'use strict';
/* BANK OR BURN — sol arc.
   Per-sol arc: sol1 first bank, sol2 first chain x4, sol3 fog tier 3,
   sol4 first chain x8, sol5 outer beacon lost, sol6 Long Dark.
   Each arc step records whether it happened, for the debrief timeline. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var ARC = {
    1: { name: 'First bank', desc: 'Learn to bank.' },
    2: { name: 'First chain x4', desc: 'Learn the chain.' },
    3: { name: 'Fog tier 3', desc: 'Learn the forecast.' },
    4: { name: 'First chain x8', desc: 'The high climb.' },
    5: { name: 'Outer beacon lost', desc: 'The way home narrows.' },
    6: { name: 'Long Dark', desc: 'Final bank-or-lose.' }
  };
  function stepFor(state) {
    var sol = state.sol || 1;
    var arc = ARC[sol] || ARC[1];
    var done = false;
    if (sol === 1) done = (state.totals && state.totals.bankedTotal > 0) || (state.banked || 0) > 0;
    if (sol === 2) done = (state.chain || 1) >= 4 || (state.totals && state.totals.bestChain >= 4);
    if (sol === 3) done = (state.fogTier || 1) >= 3;
    if (sol === 4) done = (state.totals && state.totals.bestChain >= 8);
    if (sol === 5) done = (state.beacons || []).some(function (b) { return b.doomed; });
    if (sol === 6) done = !!state.longDarkDone;
    return { sol: sol, name: arc.name, desc: arc.desc, done: done };
  }
  function allSteps(state) {
    return [1, 2, 3, 4, 5, 6].map(function (sol) {
      var saved = state.sol; state.sol = sol;
      var step = stepFor(state); state.sol = saved;
      return step;
    });
  }
  BOB.solArc = {
    stepFor: stepFor, allSteps: allSteps, arc: ARC,
    init: function (state) { state.solArcStep = stepFor(state); return state; },
    update: function (dt, state) { state.solArcStep = stepFor(state); return state; }
  };
})();
