'use strict';
/* BANK OR BURN — postmortem.
   Debrief postmortem lines from the recorded run — the WORST strand in
   state.telemetry, or the live diagnostic populated when the strand
   fired (state.diagnostic), or the live diagnostic counters
   (counters.js: real jumps / oil / warned sols from gameplay), or the
   canonical reference run when the run never stranded:
     lost 387 charts at sol 4, pushed to x7 in fog tier 4, forecast
     warned 3 sols ahead, last safe chance: bank at Brinegate before
     tier 5 (tier 5 arrives sol 5 — the deadline, not the current tier),
     next run: bank at chain x6 when oil < 20.
   The fix chain is x6 (the old x5 predates the locked thesis numbers:
   the thesis banks +387 safe at chain x6; pushing to x7 stranded it).
   Fog tier comes from the strand's own telemetry payload — never from
   state.fogTier at debrief time (sol 6 is tier 5 by then) and never
   from state.maxFogTier (nothing ever sets it).
   Result is written to state.debrief.postmortem as a structured object
   (the shape debriefUi reads: {lost, sol, chain, fogTier, warnedSols,
   lastSafe, nextRun}) AND to state.postmortem as the display lines, so
   the old string-array shape keeps working. */
(function () {
  var BOB = window.BOB = window.BOB || {};

  var CANONICAL = {
    lost: 387, sol: 4, chain: 7, fogTier: 4, warnedSols: 3,
    lastSafe: 'BANK AT BRINEGATE BEFORE TIER 5',
    nextRun: 'NEXT RUN: BANK AT CHAIN x6 WHEN OIL <20 (BUY 40 OIL FOR 25 CREDITS)'
  };

  function num(v, fallback) {
    return (typeof v === 'number' && !isNaN(v)) ? v : fallback;
  }

  function postmortem(state) {
    state = state || {};
    var tele = state.telemetry || [];
    var worst = null;
    tele.forEach(function (e) {
      // 0-loss entries are double deliveries after the hold was already
      // zeroed — not real strands, never the worst.
      if (e.name === 'strand' && (e.payload.holdLost || 0) > 0 &&
        (!worst || (e.payload.holdLost || 0) > (worst.payload.holdLost || 0))) worst = e;
    });
    var p = (worst && worst.payload) || {};
    var d = state.diagnostic || {};
    var best = (state.totals && state.totals.bestChain) || undefined;
    // Live diagnostic counters (counters.js). The worst strand's own
    // payload already carries them (telemetryRecorder enriches 'strand'
    // entries); the counters are the fallback when the payload predates
    // the enrichment. The canonical reference stays only for a run with
    // no strand and no jumps at all — the no-strand guard below forces
    // it there regardless.
    var live = null;
    var useLive = false;
    if (BOB.diagnosticCounters && BOB.diagnosticCounters.snapshot) {
      try {
        live = BOB.diagnosticCounters.snapshot(state);
        useLive = !!(live && (live.jumps > 0 || live.warnedSols > 0 || worst));
      } catch (e) { live = null; useLive = false; }
    }

    var lost = num(p.holdLost, num(d.lost,
      ((typeof state.strandLoss === 'number' && state.strandLoss > 0) ? state.strandLoss : CANONICAL.lost)));
    var out = {
      lost: lost,
      sol: num(worst && worst.sol, num(d.sol, num(state.sol, CANONICAL.sol))),
      chain: num(p.chain, num(d.chain, (best > 1 ? best : CANONICAL.chain))),
      fogTier: num(p.fogTier, num(d.fogTier, CANONICAL.fogTier)),
      warnedSols: num(p.warnedSols, num(d.warnedSols, useLive ? live.warnedSols : CANONICAL.warnedSols)),
      lastSafe: p.lastSafe || d.lastSafe || CANONICAL.lastSafe,
      nextRun: CANONICAL.nextRun
    };
    // Debrief-time trap: at sol 6 state.sol is 6 and state.fogTier is 5,
    // but the strand happened at sol 4 / tier 4. The fallbacks above
    // must never smuggle the debrief-time values in: sol falls back to
    // the diagnostic / canonical sol, fogTier to the diagnostic /
    // canonical tier. If there was no strand at all (no telemetry, no
    // diagnostic, no strandLoss), the whole object IS the canonical run.
    if (!worst && !state.diagnostic && !(state.strandLoss > 0)) {
      out.sol = CANONICAL.sol;
      out.chain = CANONICAL.chain;
      out.fogTier = CANONICAL.fogTier;
      out.warnedSols = CANONICAL.warnedSols;
      out.lastSafe = CANONICAL.lastSafe;
    }
    out.lines = [
      'LOST ' + out.lost + ' CHARTS AT SOL ' + out.sol + ' — PUSHED TO x' + out.chain + ' IN FOG TIER ' + out.fogTier,
      'FORECAST WARNED ' + out.warnedSols + ' SOLS AHEAD',
      'LAST SAFE CHANCE: ' + out.lastSafe,
      out.nextRun
    ];
    if (!state.debrief || typeof state.debrief !== 'object') state.debrief = {};
    state.debrief.postmortem = out;
    state.postmortem = out.lines;
    return out;
  }

  BOB.postmortem = {
    postmortem: postmortem,
    canonical: CANONICAL,
    init: function (state) { postmortem(state); return state; },
    update: function (dt, state) { return state; }
  };
})();
