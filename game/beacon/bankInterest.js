// BANK OR BURN — bank interest (mechanic #5, track B).
// Banked charts earn +2% every sol, compounded: at each sol rollover
// the banked balance grows by Math.round(banked x 0.02), and the new
// balance earns again next sol. Banked after N sols at rest is
// banked x (1.02)^N (rounded per sol, whole charts only — the bank
// never pays a fraction of a chart).
//
// The rule, stated once so every number in the game agrees with it:
//   - Interest is credited ONCE per sol entered, at the rollover, on
//     the banked balance at that moment (the closing balance of the
//     sol just ended). Charts banked DURING a sol start earning at the
//     NEXT rollover, never the same sol.
//   - Hold (unbanked) charts earn NOTHING: only banked charts grow.
//     That is the bank-early vs hold-for-finds decision: bank now and
//     the balance compounds safely, or keep the hold unbanked for a
//     bigger find and risk losing it all to a strand.
//   - A strand never touches banked charts, so it never touches the
//     interest either: banked (and its growth) survives; only the
//     unbanked hold is lost.
//   - Rivals earn NO interest. Interest is paid by the Brinegate
//     beacon bank on the PLAYER's account only; rivals bank at
//     scattered outposts that pay none. Their totals (512 / 388 /
//     291 at sol 4, 1,091 / 1,000 / 848 at sol 6) are unchanged.
//   - Route next-find values (216 / 384 / 624) and the +189 find are
//     FIND values, not banked values: interest applies only after a
//     find is banked, so routes and finds never include interest.
//
// Canonical run (seed 1), finds banked per sol 225 / 237 / 284 /
// 0 / 216 / 272 = 1,234, interest per sol 0 / 5 / 9 / 15 / 16 / 20
// = 65, banked total 1,299. Thesis (sol 4): banked 775 = 746 finds
// + 29 interest. The WIN crosses 1,000 at sol 5 (1,007), not sol 6.
//
// One choke point: solClock.advanceSol and timeSkip.execute both call
// applyInterest after stepping the sol; the _interestSol guard makes
// a second call for the same sol a no-op, so no path can double-pay.
// Shot setups never call it — they hard-set banked + interestAccrued
// from the table above.
(function () {
  'use strict';
  var NS = (typeof window !== 'undefined' ? window : globalThis);
  NS.BOB = NS.BOB || {};
  NS.BOB.beacon = NS.BOB.beacon || {};

  function rate() {
    var c = (NS.BOB.core && NS.BOB.core.constants) || {};
    var r = (typeof c.INTEREST_RATE === 'number') ? c.INTEREST_RATE : 0.02;
    return r;
  }

  // Whole charts of interest on a banked balance. Math.round, the
  // same rounding the find formula uses (routeFind): 225 x 0.02 =
  // 4.5 rounds to 5, 775 x 0.02 = 15.5 rounds to 16.
  function interestFor(banked) {
    var b = (typeof banked === 'number' && !isNaN(banked)) ? banked : 0;
    if (b <= 0) return 0;
    return Math.round(b * rate());
  }

  // Total interest earned so far this run (0 when nothing banked yet).
  function accrued(state) {
    if (!state || !state.totals) return 0;
    var v = state.totals.interestAccrued;
    return (typeof v === 'number' && !isNaN(v)) ? v : 0;
  }

  // Banked charts that came from finds (banked minus interest): the
  // "746" inside the thesis "775". Never negative.
  function findsBanked(state) {
    var banked = (state && typeof state.banked === 'number') ? state.banked : 0;
    var f = banked - accrued(state);
    return f < 0 ? 0 : f;
  }

  function ensureTotals(state) {
    if (!state.totals || typeof state.totals !== 'object') state.totals = {};
    if (!Array.isArray(state.totals.timeline)) state.totals.timeline = [];
    if (typeof state.totals.interestAccrued !== 'number') state.totals.interestAccrued = 0;
    return state.totals;
  }

  // Mirror of saveRun.recordSol's running-total recompute, with
  // interest included: a timeline entry's running total is the sum
  // of (delta + interest) over sols, so a bank after interest was
  // credited keeps the totals exact.
  function recomputeTotals(timeline) {
    var running = 0;
    timeline.sort(function (a, b) { return a.sol - b.sol; });
    for (var i = 0; i < timeline.length; i += 1) {
      running += (timeline[i].delta || 0) + (timeline[i].interest || 0);
      timeline[i].total = running;
    }
    return running;
  }

  function emit(name, payload) {
    var bus = (NS.BOB.core && NS.BOB.core.events) || NS.BOB.events || null;
    if (bus && bus.emit) {
      try { bus.emit(name, payload); } catch (e) { /* diagnostic only */ }
    }
  }

  function logLine(state, text) {
    if (!Array.isArray(state.log)) state.log = [];
    state.log.unshift('S' + (state.sol || 1) + ' ' + text);
    if (state.log.length > 5) state.log.length = 5;
  }

  // Credit this sol's interest. Call once per sol entered, after
  // state.sol has stepped up. Returns the interest credited (0 when
  // nothing was banked, or when this sol already paid). The credit
  // lands in the timeline entry of the sol being entered, so the
  // debrief shows it per sol ("banked +237 · int +5").
  function applyInterest(state) {
    if (!state || typeof state.banked !== 'number') return 0;
    var sol = state.sol || 1;
    if (state._interestSol === sol) return 0;
    state._interestSol = sol;
    var amount = interestFor(state.banked);
    if (amount <= 0) return 0;
    state.banked += amount;
    var totals = ensureTotals(state);
    totals.interestAccrued += amount;
    var entry = null;
    for (var i = 0; i < totals.timeline.length; i += 1) {
      if (totals.timeline[i].sol === sol) entry = totals.timeline[i];
    }
    if (!entry) {
      entry = { sol: sol, label: 'banked', delta: 0, interest: 0, lost: 0, total: 0 };
      totals.timeline.push(entry);
    }
    entry.interest = (entry.interest || 0) + amount;
    recomputeTotals(totals.timeline);
    logLine(state, 'Brinegate interest +' + amount + ' (2%/sol) — banked ' + state.banked);
    emit('interest', { amount: amount, banked: state.banked, rate: rate(), sol: sol });
    // The diagnostic counter (counters.js) tracks the same credit, so
    // the stranded diagnostic and the debrief can read it from live
    // play without re-deriving it. Guarded: the counter module loads
    // after this file in some orders, and interest must never throw.
    try {
      if (NS.BOB.diagnosticCounters && NS.BOB.diagnosticCounters.recordInterest) {
        NS.BOB.diagnosticCounters.recordInterest(state, amount);
      }
    } catch (e) { /* diagnostic only */ }
    return amount;
  }

  NS.BOB.beacon.bankInterest = {
    rate: rate,
    interestFor: interestFor,
    accrued: accrued,
    findsBanked: findsBanked,
    applyInterest: applyInterest
  };
})();
