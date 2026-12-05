// BANK OR BURN — drift monitor
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Oil 0 means drift only. Drifting with an unbanked hold is the strand:
// warn at once (free, Bram), warn again at 2 s, and at 4 s of continuous
// drift the ship strands — state.stranded is set and the 'strand' event
// fires (chainBreak applies the loss). Docking or refuelling resets the
// drift clock. Matches loop.js: strand when strandWarningsUsed > 240.
// The warning count per sol is kept in state.drift.warningsThisSol for
// the crew module (Bram, Light Sleeper: the first strand warning each sol
// is free — this module never charges oil for a warning).
// State read/written: state.oil, state.dockedAt, state.stranded,
// state.drift {time, warningsThisSol, lastWarningSol}.
// Events emitted: strand {chain, holdLost, reason}.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var WARN_SECOND_S = 2; // second drift warning (first fires at once, free)
  var STRAND_S = 4;      // drift this long with oil 0 -> strand (loop.js: ~240 ticks)

  function bus() {
    // Canonical bus is BOB.core.events (Foundation events.js); fall back
    // to BOB.events so a module still works standalone in a test harness.
    return (NS.core && NS.core.events) || NS.events || null;
  }
  function emit(name, payload) {
    var b = bus();
    if (b) b.emit(name, payload);
  }
  function log(state, text) {
    // Discovery-log lines are plain strings, newest first, cap 5
    // (Foundation loop.js convention).
    if (!Array.isArray(state.log)) state.log = [];
    state.log.unshift('S' + (state.sol || 1) + ' ' + text);
    if (state.log.length > 5) state.log.length = 5;
  }

  var driftMonitor = {
    STRAND_S: STRAND_S,

    init: function (state) {
      if (!state) return;
      if (!state.drift || typeof state.drift !== 'object') {
        state.drift = { time: 0, warningsThisSol: 0, lastWarningSol: 0 };
      }
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      if (!state.drift) state.drift = { time: 0, warningsThisSol: 0, lastWarningSol: 0 };
      var sol = state.sol || 1;
      if (state.drift.lastWarningSol !== sol) {
        state.drift.warningsThisSol = 0;
        state.drift.lastWarningSol = sol;
      }
      // Safe again: oil back, docked, or already stranded.
      if ((state.oil || 0) > 0 || state.dockedAt || state.stranded) {
        state.drift.time = 0;
        return;
      }
      // Oil 0, undocked, adrift with a hold at risk.
      var holdValue = (state.hold && state.hold.charts) || 0;
      if (holdValue <= 0) {
        state.drift.time = 0;
        return;
      }
      state.drift.time += (dt || 0);
      var t = state.drift.time;
      if (state.drift.warningsThisSol === 0) {
        // First warning fires at once and is free (Bram, Light Sleeper).
        state.drift.warningsThisSol = 1;
        log(state, 'DRIFT WARNING — OIL 0, HOLD ' + holdValue + ' AT RISK');
      } else if (t >= WARN_SECOND_S && state.drift.warningsThisSol === 1) {
        state.drift.warningsThisSol = 2;
        log(state, 'DRIFT WARNING — STRAND IN ' + Math.ceil(STRAND_S - t) + 's UNLESS YOU DOCK');
      }
      if (t >= STRAND_S) {
        state.drift.time = 0;
        state.stranded = true;
        emit('strand', {
          chain: Math.round(state.chain || 1),
          holdLost: holdValue,
          reason: 'drift'
        });
      }
    },

    isDrifting: function (state) {
      return (state.oil || 0) <= 0 && !state.dockedAt && !state.stranded;
    },

    driftTime: function (state) {
      return (state.drift && state.drift.time) || 0;
    },

    secondsToStrand: function (state) {
      if (!driftMonitor.isDrifting(state)) return null;
      return Math.max(0, STRAND_S - driftMonitor.driftTime(state));
    }
  };

  NS.oil = NS.oil || {};
  NS.oil.driftMonitor = driftMonitor;
})();
