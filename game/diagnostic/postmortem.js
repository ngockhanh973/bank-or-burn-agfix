'use strict';
/* BANK OR BURN — debrief postmortem.
   Turns the run's worst strand into the four debrief lines. The source
   of truth is ranked: (1) the worst strand event in state.telemetry —
   a strand entry whose payload lost hold charts; (2) the live strand
   diagnostic recorded when the strand fired (state.diagnostic); (3) the
   live diagnostic counters (counters.js — real jumps, oil, warned sols
   from this run); (4) the canonical reference run, used only when the
   run never stranded at all:
     lost 387 charts at sol 4, pushed to x7 in fog tier 4, forecast
     warned 3 sols ahead, last safe chance: bank at Brinegate before
     tier 5 (tier 5 arrives sol 5 — that is the deadline, not the tier
     the strand happened in), next run: bank at chain x6 when oil < 20.
   The fix chain is x6: the thesis banks +387 safe at chain x6, and
   pushing on to x7 is what stranded it (the old x5 predates the locked
   thesis numbers). The fog tier is always taken from the strand's own
   telemetry payload — never from state.fogTier at debrief time (sol 6
   is tier 5 by then) and never from state.maxFogTier (nothing sets it).
   Writes both shapes debriefUi reads: the structured object on
   state.debrief.postmortem ({lost, sol, chain, fogTier, warnedSols,
   lastSafe, nextRun}) and the plain display lines on state.postmortem,
   so the old string-array shape keeps working. */
(function () {
  var BOB = window.BOB = window.BOB || {};

  // The reference run, for a run with no strand and no jumps at all.
  var REFERENCE = {
    lost: 387,
    sol: 4,
    chain: 7,
    fogTier: 4,
    warnedSols: 3,
    lastSafe: 'BANK AT BRINEGATE BEFORE TIER 5',
    nextRun: 'NEXT RUN: BANK AT CHAIN x6 WHEN OIL <20 (BUY 40 OIL FOR 25 CREDITS)'
  };

  // Pick a number, or the fallback when the value is missing / NaN.
  function pickNum(value, fallback) {
    return (typeof value === 'number' && !isNaN(value)) ? value : fallback;
  }

  // Worst strand in the telemetry log: a 'strand' entry that actually
  // lost hold charts. Zero-loss entries are double deliveries after the
  // hold was already zeroed — not real strands, never the worst.
  function worstStrandEvent(telemetry) {
    var worst = null;
    (telemetry || []).forEach(function (entry) {
      if (entry.name !== 'strand') return;
      var lost = (entry.payload && entry.payload.holdLost) || 0;
      if (lost <= 0) return;
      var worstLost = (worst && worst.payload && worst.payload.holdLost) || 0;
      if (!worst || lost > worstLost) worst = entry;
    });
    return worst;
  }

  // Live counters, used only when the run actually did something
  // (jumps, warnings, or a strand). Guarded: counters may be absent.
  function liveCounters(state, hadStrand) {
    var snap = null;
    var usable = false;
    if (BOB.diagnosticCounters && BOB.diagnosticCounters.snapshot) {
      try {
        snap = BOB.diagnosticCounters.snapshot(state);
        usable = !!(snap && (snap.jumps > 0 || snap.warnedSols > 0 || hadStrand));
      } catch (e) {
        snap = null;
        usable = false;
      }
    }
    return usable ? snap : null;
  }

  function buildPostmortem(state) {
    state = state || {};
    var worst = worstStrandEvent(state.telemetry);
    var payload = (worst && worst.payload) || {};
    var diag = state.diagnostic || {};
    var bestChain = (state.totals && state.totals.bestChain) || undefined;
    var live = liveCounters(state, !!worst);

    // The strand loss itself: telemetry payload first, then the live
    // diagnostic, then a positive strandLoss on the state, then the
    // reference run.
    var strandLoss = (typeof state.strandLoss === 'number' && state.strandLoss > 0)
      ? state.strandLoss
      : REFERENCE.lost;

    var result = {
      lost: pickNum(payload.holdLost, pickNum(diag.lost, strandLoss)),
      sol: pickNum(worst && worst.sol, pickNum(diag.sol, pickNum(state.sol, REFERENCE.sol))),
      chain: pickNum(payload.chain, pickNum(diag.chain, (bestChain > 1 ? bestChain : REFERENCE.chain))),
      fogTier: pickNum(payload.fogTier, pickNum(diag.fogTier, REFERENCE.fogTier)),
      warnedSols: pickNum(payload.warnedSols, pickNum(diag.warnedSols,
        live ? live.warnedSols : REFERENCE.warnedSols)),
      lastSafe: payload.lastSafe || diag.lastSafe || REFERENCE.lastSafe,
      nextRun: REFERENCE.nextRun
    };

    // Debrief-time trap: at sol 6 state.sol is 6 and state.fogTier is 5,
    // but the strand happened at sol 4 / tier 4 — the fallbacks above
    // must never smuggle the debrief-time values in. And when there was
    // no strand at all (no telemetry strand, no diagnostic, no
    // strandLoss), the whole object IS the reference run.
    if (!worst && !state.diagnostic && !(state.strandLoss > 0)) {
      result.sol = REFERENCE.sol;
      result.chain = REFERENCE.chain;
      result.fogTier = REFERENCE.fogTier;
      result.warnedSols = REFERENCE.warnedSols;
      result.lastSafe = REFERENCE.lastSafe;
    }

    result.lines = [
      'LOST ' + result.lost + ' CHARTS AT SOL ' + result.sol +
        ' — PUSHED TO x' + result.chain + ' IN FOG TIER ' + result.fogTier,
      'FORECAST WARNED ' + result.warnedSols + ' SOLS AHEAD',
      'LAST SAFE CHANCE: ' + result.lastSafe,
      result.nextRun
    ];

    if (!state.debrief || typeof state.debrief !== 'object') state.debrief = {};
    state.debrief.postmortem = result;
    state.postmortem = result.lines;
    return result;
  }

  BOB.postmortem = {
    postmortem: buildPostmortem,
    canonical: REFERENCE,
    init: function (state) { buildPostmortem(state); return state; },
    update: function (dt, state) { return state; }
  };
})();
