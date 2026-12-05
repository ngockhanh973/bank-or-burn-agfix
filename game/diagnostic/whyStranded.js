'use strict';
/* BANK OR BURN — why stranded.
   The stranded diagnostic (shot 3): what broke, at what load, forecast
   warned how many sols ahead, last safe chance, the fix. Built from the
   REAL strand, never from a hard-coded fallback:
     1. an explicit snapshot passed by the strand path (loop.doStrand /
        chainBreak.apply capture chain, hold, sol, oil, fogTier BEFORE
        the loss zeroes them) or by the shot setup;
     2. the last 'strand' telemetry entry (telemetryRecorder records the
        same snapshot when the strand fires);
     3. the live diagnostic counters (counters.js counts real jumps /
        oil at jump / warned sols from gameplay) — whenever the run
        has real data: a strand happened, or jumps were made;
     4. live state fields (strandLoss, totals.bestChain, fogTier);
     5. the canonical reference run — ONLY when nothing real exists:
        lost 387 at sol 4, pushed x7 in fog tier 4, warned 3 sols,
        last safe chance bank at Brinegate before tier 5 (tier 5 arrives
        sol 5 — the deadline, not the current tier), fix: bank at chain
        x6 when oil < 20.
   The fix chain is x6: the thesis banks +387 safe at chain x6, and
   pushing to x7 is what stranded the run. (The old x5 advice predates
   the locked thesis numbers.)
   Result is written to BOTH state.whyStranded and state.diagnostic —
   strandedUi reads diagnostic.* — as one structured object carrying its
   own display lines, so the UI never hard-codes a number.
   The staged stranded shot passes an explicit snapshot (jumps 5 /
   oil 12 / warned 3), which always wins over the counters — so the
   shot keeps the reference numbers while live runs show their own. */
(function () {
  var BOB = window.BOB = window.BOB || {};

  var CANONICAL = {
    chain: 7, lost: 387, holdCount: 3, holdMax: 10, sol: 4, oil: 0,
    fogTier: 4, jumps: 5, oilAtJump: 12, warnedSols: 3,
    lastSafe: 'BANK AT BRINEGATE BEFORE TIER 5',
    fixChain: 6, fixOil: 20
  };

  function num(v, fallback) {
    return (typeof v === 'number' && !isNaN(v)) ? v : fallback;
  }

  // Build the diagnostic object from the best available source.
  // snap (optional) is the pre-loss snapshot {chain, lost, holdCount,
  // sol, oil, fogTier, jumps, oilAtJump, warnedSols, lastSafe,
  // fixChain, fixOil}.
  function build(state, snap) {
    state = state || {};
    snap = snap || {};
    var strand = null;
    if (BOB.telemetryRecorder && BOB.telemetryRecorder.lastStrand) {
      try { strand = BOB.telemetryRecorder.lastStrand(state); } catch (e) { strand = null; }
    }
    // A double delivery after doStrand already ran can leave a 0-loss
    // strand entry (hold already zeroed); it is not a real strand, so
    // prefer the last entry that actually lost charts.
    if (strand && !((strand.payload || {}).holdLost > 0) && Array.isArray(state.telemetry)) {
      for (var i = state.telemetry.length - 1; i >= 0; i -= 1) {
        var e = state.telemetry[i];
        if (e.name === 'strand' && (e.payload || {}).holdLost > 0) { strand = e; break; }
      }
      if (!((strand.payload || {}).holdLost > 0)) strand = null;
    }
    var p = (strand && strand.payload) || {};
    var teleSol = strand ? strand.sol : undefined;
    var best = (state.totals && state.totals.bestChain) || undefined;
    var holdMax = (state.hold && state.hold.max) || CANONICAL.holdMax;
    // Live diagnostic counters (counters.js). Use them whenever the run
    // has real data — a strand happened (explicit snapshot, telemetry,
    // or strandLoss), or jumps were made — and keep the canonical
    // reference ONLY for a run with no jump and no strand (a fresh run,
    // or a staged shot without an explicit snapshot). A real strand
    // with zero jumps is real data too: jumps 0 / oilAtJump 0 is the
    // truth for that run, not a reason to fall back to 5 / 12.
    var live = null;
    var useLive = false;
    if (BOB.diagnosticCounters && BOB.diagnosticCounters.snapshot) {
      try {
        live = BOB.diagnosticCounters.snapshot(state);
        var realStrand = (num(snap.lost, 0) > 0) ||
          (((strand && strand.payload && strand.payload.holdLost) || 0) > 0) ||
          ((state.strandLoss || 0) > 0);
        useLive = !!(live && (live.jumps > 0 || live.warnedSols > 0 || realStrand));
      } catch (e) { live = null; useLive = false; }
    }

    var d = {
      // strandLoss 0 means "no strand recorded" (banking zeroes it), and
      // bestChain 1 means "never chained" — neither is a real strand, so
      // both fall through to the canonical reference instead of 0 / x1.
      chain: num(snap.chain, num(p.chain, (best > 1 ? best : CANONICAL.chain))),
      lost: num(snap.lost, num(p.holdLost,
        ((typeof state.strandLoss === 'number' && state.strandLoss > 0) ? state.strandLoss : CANONICAL.lost))),
      holdCount: num(snap.holdCount, num(p.holdCount, CANONICAL.holdCount)),
      holdMax: holdMax,
      sol: num(snap.sol, num(teleSol, num(state.sol, CANONICAL.sol))),
      oil: num(snap.oil, num(p.oil, CANONICAL.oil)),
      fogTier: num(snap.fogTier, num(p.fogTier, num(state.fogTier, CANONICAL.fogTier))),
      jumps: num(snap.jumps, num(p.jumps, useLive ? live.jumps : CANONICAL.jumps)),
      oilAtJump: num(snap.oilAtJump, num(p.oilAtJump, useLive ? live.oilAtJump : CANONICAL.oilAtJump)),
      warnedSols: num(snap.warnedSols, num(p.warnedSols, useLive ? live.warnedSols : CANONICAL.warnedSols)),
      lastSafe: snap.lastSafe || p.lastSafe || CANONICAL.lastSafe,
      fixChain: num(snap.fixChain, CANONICAL.fixChain),
      fixOil: num(snap.fixOil, CANONICAL.fixOil)
    };
    d.lines = [
      'WHAT BROKE: STRANDED AT CHAIN x' + d.chain + ' — ' + d.lost + ' CHARTS LOST, OIL ' + d.oil,
      'LOAD: HOLD ' + d.lost + ' CHARTS AT RISK, FOG TIER ' + d.fogTier + ', SOL ' + d.sol + ' OF 6',
      'FORECAST WARNED ' + d.warnedSols + ' SOLS AHEAD',
      'LAST SAFE CHANCE: ' + d.lastSafe,
      'FIX: BANK AT CHAIN x' + d.fixChain + ' WHEN OIL < ' + d.fixOil
    ];
    // strandedUi reads state.diagnostic.*; keep state.whyStranded the
    // same object so there is exactly one diagnostic, not two copies.
    state.whyStranded = d;
    state.diagnostic = d;
    return d;
  }

  function lines(state, snap) {
    return build(state, snap).lines;
  }

  BOB.whyStranded = {
    lines: lines,
    build: build,
    canonical: CANONICAL,
    init: function (state) { build(state); return state; },
    update: function (dt, state) { return state; }
  };
})();
