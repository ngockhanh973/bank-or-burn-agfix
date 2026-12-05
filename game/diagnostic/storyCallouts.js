'use strict';
/* BANK OR BURN — story callouts.
   One-line story quotes, one per shot/moment. Fixed lines from the
   design; the active one is picked from live state (stranded, high
   chain, fog deep, otherwise the opener). */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var LINES = {
    opener: 'The fog took the last runner at chain x7. — Don’t be the next.',
    chainHigh: 'The chain sings at x7. The fog is listening.',
    fogDeep: 'Tier 5. The lamps are going out one by one.',
    stranded: 'The lantern gutters. The charts are gone.',
    banked: 'Banked. The fog can have the rest.',
    longDark: 'The Long Dark is here. What you banked is yours.'
  };
  function pick(state) {
    if (state.mode === 'debrief') return LINES.longDark;
    if (state.stranded) return LINES.stranded;
    if ((state.fogTier || 1) >= 5) return LINES.fogDeep;
    if ((state.chain || 1) >= 7) return LINES.chainHigh;
    if ((state.banked || 0) >= 1000) return LINES.banked;
    return LINES.opener;
  }
  BOB.storyCallouts = {
    pick: pick, lines: LINES,
    init: function (state) { state.storyCallout = pick(state); return state; },
    update: function (dt, state) { state.storyCallout = pick(state); return state; }
  };
})();
