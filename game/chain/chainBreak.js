// BANK OR BURN — chain break (strand)
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Stranding loses the whole unbanked hold and resets the chain to x1.
// This module is the single place that applies that loss. It is driven
// by the 'strand' event (emitted by oil/driftMonitor) and, as a fallback,
// by the state.stranded flag the monitor sets alongside the event, so the
// loss still applies exactly once even if the event bus is not loaded yet.
// State read/written: state.chain, state.hold, state.stranded,
// state.strandApplied, state.totals.lost, state.log.
// Events emitted: none (applies the loss). Events listened: strand.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  function bus() {
    // Canonical bus is BOB.core.events (Foundation events.js); fall back
    // to BOB.events so a module still works standalone in a test harness.
    return (NS.core && NS.core.events) || NS.events || null;
  }
  function emit(name, payload) {
    var b = bus();
    if (b) b.emit(name, payload);
  }
  function on(name, fn) {
    var b = bus();
    if (b) b.on(name, fn);
  }
  function log(state, text) {
    // Discovery-log lines are plain strings, newest first, cap 5
    // (Foundation loop.js convention).
    if (!Array.isArray(state.log)) state.log = [];
    state.log.unshift('S' + (state.sol || 1) + ' ' + text);
    if (state.log.length > 5) state.log.length = 5;
  }


  // Mirror of BOB.core.saveRun.recordSol: per-sol timeline entry with a
  // running total. Kept local so this module never calls another module.
  function recordSol(state, sol, label, delta, lost) {
    if (!state.totals || typeof state.totals !== 'object') state.totals = {};
    if (!Array.isArray(state.totals.timeline)) state.totals.timeline = [];
    var entry = null;
    for (var i = 0; i < state.totals.timeline.length; i++) {
      if (state.totals.timeline[i].sol === sol) entry = state.totals.timeline[i];
    }
    if (!entry) {
      entry = { sol: sol, label: label, delta: 0, lost: 0, total: 0 };
      state.totals.timeline.push(entry);
    }
    entry.delta += delta;
    if (lost) entry.lost = (entry.lost || 0) + lost;
    entry.label = label;
    state.totals.timeline.sort(function (a, b) { return a.sol - b.sol; });
    var running = 0;
    for (var j = 0; j < state.totals.timeline.length; j++) {
      running += state.totals.timeline[j].delta;
      state.totals.timeline[j].total = running;
    }
  }

  var chainBreak = {
    init: function (state) {
      if (!state) return;
      if (typeof state.stranded !== 'boolean') state.stranded = false;
      if (typeof state.strandApplied !== 'boolean') state.strandApplied = false;
      if (!state.totals || typeof state.totals !== 'object') state.totals = {};
      if (typeof state.totals.lost !== 'number') state.totals.lost = 0;
      // The strand event carries the loss; apply it through the same guard
      // as the flag fallback so a double delivery can never double-charge.
      on('strand', function (payload) {
        chainBreak.apply(state, (payload && payload.reason) || 'drift');
      });
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      if (!state.stranded) {
        // Stranding is over (new run, rescued, re-docked): re-arm.
        state.strandApplied = false;
        return;
      }
      if (!state.strandApplied) chainBreak.apply(state, 'drift');
    },

    // Apply the strand loss once. Returns the charts lost (0 if nothing
    // was at risk). Safe to call twice: the second call is a no-op.
    // The diagnostic is populated here too — this is the strand path
    // the drift monitor drives (loop.doStrand is the other one) — from
    // the SAME pre-loss snapshot, so whichever path fires, the stranded
    // UI shows the real numbers. Guard: a double delivery after
    // doStrand already ran finds the hold at 0; it must NOT overwrite
    // the real diagnostic with a 0-loss snapshot.
    apply: function (state, reason) {
      if (!state) return 0;
      if (state.strandApplied) return 0;
      state.strandApplied = true;
      state.stranded = true;
      var lost = (state.hold && typeof state.hold.charts === 'number') ? state.hold.charts : 0;
      var chainAtLoss = Math.round(state.chain || 1);
      if (lost > 0 || !state.diagnostic) {
        var snap = {
          chain: chainAtLoss, lost: lost,
          holdCount: (state.hold && state.hold.count) || 0,
          sol: state.sol, oil: state.oil, fogTier: state.fogTier,
          reason: reason || 'drift'
        };
        if (typeof BOB !== 'undefined' && BOB.whyStranded && BOB.whyStranded.build) {
          try { BOB.whyStranded.build(state, snap); } catch (e) { /* diagnostic only */ }
        }
        if (lost > 0 && typeof BOB !== 'undefined' && BOB.telemetryRecorder && BOB.telemetryRecorder.record) {
          try {
            BOB.telemetryRecorder.record(state, 'strand', {
              chain: snap.chain, holdLost: lost, holdCount: snap.holdCount,
              sol: snap.sol, oil: snap.oil, fogTier: snap.fogTier, reason: snap.reason
            });
          } catch (e) { /* telemetry only */ }
        }
      }
      if (!state.totals || typeof state.totals !== 'object') state.totals = {};
      if (typeof state.totals.lost !== 'number') state.totals.lost = 0;
      state.totals.lost += lost;
      recordSol(state, state.sol || 1, 'stranded', 0, lost);
      state.strandLoss = lost;
      state.mode = 'stranded';
      if (state.hold) {
        state.hold.charts = 0;
        state.hold.count = 0;
      }
      state.chain = 1;
      log(state, 'STRANDED AT CHAIN x' + chainAtLoss + ' — ' + lost + ' CHARTS LOST' +
        (reason ? ' (' + reason + ')' : ''));
      return lost;
    },

    // Convenience used by tests / the Long Dark path: mark stranded and apply.
    breakNow: function (state, reason) {
      if (!state) return 0;
      state.stranded = true;
      emit('strand', {
        chain: Math.round(state.chain || 1),
        holdLost: (state.hold && state.hold.charts) || 0,
        holdCount: (state.hold && state.hold.count) || 0,
        sol: state.sol || 1,
        oil: state.oil || 0,
        fogTier: state.fogTier || 1,
        reason: reason || 'drift'
      });
      return chainBreak.apply(state, reason || 'drift');
    },

    wasStranded: function (state) {
      return !!state.stranded;
    },

    totalLost: function (state) {
      return (state.totals && state.totals.lost) || 0;
    },

    // Back-compat alias for the old name.
    totalStrandLoss: function (state) {
      return chainBreak.totalLost(state);
    }
  };

  NS.chain = NS.chain || {};
  NS.chain.chainBreak = chainBreak;
})();
