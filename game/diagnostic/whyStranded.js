'use strict';
/* BANK OR BURN — why stranded.
   The stranded diagnostic (shot 3): what broke, at what load, forecast
   warned how many sols ahead, last safe chance, the fix. Built from the
   last strand telemetry entry; falls back to the reference run (lost
   369 at sol 4, pushed x7 tier 5, warned 3 sols, Brinegate). */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function lines(state) {
    var strand = BOB.telemetryRecorder ? BOB.telemetryRecorder.lastStrand(state) : null;
    var lost = strand ? (strand.payload.holdLost || 0) : 369;
    var chain = strand ? (strand.payload.chain || 7) : 7;
    var sol = strand ? (strand.sol || 4) : 4;
    var fog = state.maxFogTier || 5;
    var oil = strand ? (strand.payload.oil || 0) : 0;
    var out = [
      'WHAT BROKE: STRANDED AT CHAIN x' + chain + ' — ' + lost + ' CHARTS LOST, OIL ' + oil,
      'LOAD: HOLD ' + lost + ' CHARTS AT RISK, FOG TIER ' + fog + ', SOL ' + sol + ' OF 6',
      'FORECAST WARNED 3 SOLS AHEAD',
      'LAST SAFE CHANCE: BANK AT BRINEGATE BEFORE TIER 5',
      'FIX: BANK AT CHAIN x5 WHEN OIL < 20'
    ];
    state.whyStranded = out;
    return out;
  }
  BOB.whyStranded = {
    lines: lines,
    init: function (state) { state.whyStranded = lines(state); return state; },
    update: function (dt, state) { return state; }
  };
})();
