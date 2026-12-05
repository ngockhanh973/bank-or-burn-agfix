'use strict';
/* BANK OR BURN — storm clock UI.
   Countdown to the Long Dark for the HUD. Shot 1 shows 04:54.
   Long Dark = (6 - sol) sols + seconds left in this sol, 1 sol = 120s. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function totalSeconds(state) {
    var sol = state.sol || 1;
    var left = state.solSecondsLeft;
    if (left === undefined || left === null) left = 120;
    return Math.max(0, (6 - sol) * 120 + left);
  }
  function format(state) {
    var s = Math.ceil(totalSeconds(state));
    var m = Math.floor(s / 60), sec = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function label(state) { return 'LONG DARK IN ' + format(state); }
  BOB.stormClockUi = {
    totalSeconds: totalSeconds, format: format, label: label,
    init: function (state) { state.longDarkSeconds = totalSeconds(state); return state; },
    update: function (dt, state) {
      state.longDarkSeconds = totalSeconds(state);
      state.longDarkLabel = label(state);
      return state;
    }
  };
})();
