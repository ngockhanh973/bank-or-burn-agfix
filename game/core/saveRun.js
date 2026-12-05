// BANK OR BURN — run summary recorder. After a run ends, the debrief reads
// the summary built here: banked total, sols, sites, best chain, refits,
// feats, oil bought, charts burned, and the per-sol banked timeline.
// The timeline must add up to the banked total (checked by verify).
(function () {
  'use strict';

  // Build a summary from live state. Pure read: it never mutates state.
  function summarize(state) {
    var timeline = (state.totals && state.totals.timeline) ? state.totals.timeline.slice() : [];
    // Banked = finds banked + interest earned: each entry carries its
    // delta (finds) and its interest (bank interest, mechanic #5).
    var sum = 0, interestSum = 0;
    for (var i = 0; i < timeline.length; i += 1) {
      sum += (timeline[i].delta || 0) + (timeline[i].interest || 0);
      interestSum += (timeline[i].interest || 0);
    }
    var rank = 'B';
    if (state.banked >= BOB.core.constants.WIN_BANKED) rank = 'S';
    else if (state.banked >= 600) rank = 'A';
    var summary = {
      banked: state.banked,
      rank: rank,
      rankName: rank === 'S' ? 'Chartmaster' : (rank === 'A' ? 'Star Chartist' : 'Drifter'),
      sols: state.sol,
      solsTotal: BOB.core.constants.SOLS_PER_RUN,
      sites: state.sitesVisited,
      sitesTotal: BOB.core.constants.FIND_SITES,
      bestChain: state.totals ? state.totals.bestChain : state.chain,
      refits: state.refits ? state.refits.length : 0,
      refitsTotal: BOB.core.constants.REFIT_COUNT,
      feats: state.featsDone,
      featsTotal: BOB.core.constants.FEAT_COUNT,
      oilBought: state.totals ? state.totals.oilBought : 0,
      burned: state.totals ? state.totals.burned : 0,
      timeline: timeline,
      timelineSum: sum,
      timelineAddsUp: sum === state.banked,
      interestAccrued: (state.totals && typeof state.totals.interestAccrued === 'number')
        ? state.totals.interestAccrued : interestSum,
      lost: state.totals ? state.totals.lost : 0,
      seed: state.seed,
      isNewBest: state.banked > (state.previousBest || 0)
    };
    return summary;
  }

  // Record one sol's banked delta into the timeline. Positive for a bank.
  // A strand loses UNBANKED hold charts, so its banked delta is 0 and the
  // loss is recorded separately in entry.lost — the banked total never
  // drops on a strand (sol 4: delta 0, lost 387, total stays 775 — the
  // +15 interest credited at that rollover still raises it). The
  // timeline's banked deltas PLUS interest must always add up to the
  // banked total.
  function recordSol(state, sol, label, delta, lost) {
    if (!state.totals) state.totals = freshTotals();
    var entry = null;
    for (var i = 0; i < state.totals.timeline.length; i += 1) {
      if (state.totals.timeline[i].sol === sol) entry = state.totals.timeline[i];
    }
    if (!entry) {
      entry = { sol: sol, label: label, delta: 0, lost: 0, total: 0 };
      state.totals.timeline.push(entry);
    }
    entry.delta += delta;
    if (lost) entry.lost = (entry.lost || 0) + lost;
    entry.label = label;
    // Recompute running totals in sol order. A total is finds banked
    // PLUS interest credited that sol (mechanic #5): bankInterest
    // writes entry.interest at the rollover, and a later bank in the
    // same sol must keep the total exact.
    state.totals.timeline.sort(function (a, b) { return a.sol - b.sol; });
    var running = 0;
    for (var j = 0; j < state.totals.timeline.length; j += 1) {
      running += (state.totals.timeline[j].delta || 0) + (state.totals.timeline[j].interest || 0);
      state.totals.timeline[j].total = running;
    }
  }

  function freshTotals() {
    return {
      bestChain: 1,
      oilBought: 0,
      burned: 0,
      lost: 0,
      interestAccrued: 0,
      timeline: []
    };
  }

  // The reference debrief totals (ARCHITECTURE.md): the exact numbers the
  // debrief shot shows. Used only by the debrief shot setup.
  // Bank interest (mechanic #5): at each sol rollover the banked
  // balance earns +2% (Math.round, whole charts), credited into the
  // sol being entered. Finds banked per sol are UNCHANGED (225 / 237 /
  // 284 / 0 / 216 / 272 = 1,234); interest per sol is 0 / 5 / 9 / 15 /
  // 16 / 20 = 65; banked total is 1,299. The WIN crosses 1,000 at
  // sol 5 (total 1,007), not sol 6. Sol 4 still strands and loses 387
  // UNBANKED charts — the banked balance (775, interest included)
  // survives the strand, which is the point of banking early.
  function referenceDebriefTotals() {
    return {
      bestChain: 7,
      oilBought: 118,
      burned: 15,
      lost: 387,
      interestAccrued: 65,
      timeline: [
        { sol: 1, label: 'first bank', delta: 225, interest: 0, lost: 0, total: 225 },
        { sol: 2, label: 'banked', delta: 237, interest: 5, lost: 0, total: 467 },
        { sol: 3, label: 'banked', delta: 284, interest: 9, lost: 0, total: 760 },
        // Sol 4: stranded, lost 387 UNBANKED charts — banked delta 0,
        // interest +15 still credits at the rollover into sol 4, total
        // 775. Banked deltas sum: 225+237+284+0+216+272 = 1,234 finds;
        // interest sums: 0+5+9+15+16+20 = 65; total 1,299.
        { sol: 4, label: 'stranded', delta: 0, interest: 15, lost: 387, total: 775 },
        { sol: 5, label: 'banked (WIN)', delta: 216, interest: 16, lost: 0, total: 1007 },
        { sol: 6, label: 'banked', delta: 272, interest: 20, lost: 0, total: 1299 }
      ]
    };
  }

  BOB.core.saveRun = {
    summarize: summarize,
    recordSol: recordSol,
    freshTotals: freshTotals,
    referenceDebriefTotals: referenceDebriefTotals
  };
})(typeof window !== 'undefined' ? window : globalThis);
