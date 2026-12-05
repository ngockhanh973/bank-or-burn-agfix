'use strict';
/* BANK OR BURN — Long Dark.
   End-of-sol-6 sequence: the run ends, the unbanked hold is lost,
   emits 'longdark' then 'gameover' with {banked, rank}. The debrief is
   built from real totals before gameover fires. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function emit(state, name, payload) {
    if (BOB.events && BOB.events.emit) BOB.events.emit(name, payload);
    if (!state.eventLog) state.eventLog = [];
    state.eventLog.push({ name: name, payload: payload });
  }
  function arrive(state) {
    if (state.longDarkDone) return state.debrief || null;
    state.longDarkDone = true;
    var holdLost = (state.hold && state.hold.charts) || 0;
    if (state.hold) { state.hold.charts = 0; state.hold.count = 0; }
    state.chain = 1;
    state.mode = 'debrief';
    emit(state, 'longdark', { holdLost: holdLost, sol: 6 });
    var debrief = BOB.debriefBuilder ? BOB.debriefBuilder.build(state) : null;
    var rank = debrief ? debrief.rank : 'C';
    emit(state, 'gameover', { banked: debrief ? debrief.banked : (state.banked || 0), rank: rank, holdLost: holdLost });
    if (BOB.discoveryLog) BOB.discoveryLog.add(state, 'THE LONG DARK — run over. Hold lost: ' + holdLost + '.');
    return debrief;
  }
  function secondsLeft(state) {
    return Math.max(0, (state.longDarkSeconds || 0));
  }
  BOB.longDark = {
    arrive: arrive, secondsLeft: secondsLeft,
    init: function (state) { state.longDarkDone = false; return state; },
    update: function (dt, state) {
      if (state.mode === 'play' && (state.longDarkSeconds || 0) <= 0 && !state.longDarkDone) arrive(state);
      return state;
    }
  };
})();
