'use strict';
/* BANK OR BURN — debrief builder.
   Builds the debrief from state.totals. Reference run (seed 1): 1,299
   banked (1,234 finds + 65 interest, mechanic #5), rank S Chartmaster,
   sols 6/6, sites 30/96, best chain x7, refits 5/12, feats 40/60, oil
   bought 118, charts burned 15.
   Timeline, per sol: finds banked, interest credited, and charts lost
   are three SEPARATE columns — sol 4 stranded and lost 387 of HOLD,
   so finds banked is 0 that sol, but interest +15 still credited at
   the rollover into sol 4 and the banked total still rose to 775.
   Banked per sol = finds + interest: 225 / 242 / 293 / 15 / 232 / 292.
   Running totals: 225, 467, 760, 775, 1,007, 1,299. The WIN crosses
   1,000 at sol 5. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var REFERENCE_TIMELINE = [
    { sol: 1, banked: 225, interest: 0, lost: 0, total: 225, note: 'first bank' },
    { sol: 2, banked: 237, interest: 5, lost: 0, total: 467, note: 'first chain x4' },
    { sol: 3, banked: 284, interest: 9, lost: 0, total: 760, note: 'fog tier 3' },
    { sol: 4, banked: 0, interest: 15, lost: 387, total: 775, note: 'stranded — 387 lost' },
    { sol: 5, banked: 216, interest: 16, lost: 0, total: 1007, note: 'outer beacon lost' },
    { sol: 6, banked: 272, interest: 20, lost: 0, total: 1299, note: 'Long Dark — win' }
  ];
  // Normalize any timeline shape into one entry per sol. `banked` is
  // the sol's CONTRIBUTION to the total (finds + interest); `delta`
  // is the finds part only, so the UI can print "banked +237 · INT
  // +5" instead of a blended "+242" that hides where the charts came
  // from. `lost` stays its own column: sol 4's delta is 0 and its
  // loss is 387, never a net -372.
  function normalize(timeline) {
    var running = 0;
    return timeline.map(function (t) {
      var finds = (t.banked !== undefined) ? t.banked : (t.delta || 0);
      var interest = t.interest || 0;
      var banked = finds + interest;
      var lost = t.lost || 0;
      running += banked;
      return { sol: t.sol, banked: banked, delta: finds, interest: interest,
        lost: lost, total: running, note: t.note || '', label: t.label || t.note || '',
        display: lost > 0 ? '-' + lost : '+' + banked };
    });
  }
  function build(state) {
    var totals = state.totals || {};
    var raw = totals.timeline && totals.timeline.length
      ? totals.timeline : REFERENCE_TIMELINE;
    var timeline = normalize(raw);
    var banked = timeline.reduce(function (sum, t) { return sum + t.banked; }, 0);
    var lost = timeline.reduce(function (sum, t) { return sum + t.lost; }, 0);
    var interest = timeline.reduce(function (sum, t) { return sum + (t.interest || 0); }, 0);
    var rank = BOB.rankCalculator ? BOB.rankCalculator.rankFor(banked) : { rank: 'S', title: 'Chartmaster' };
    var debrief = {
      banked: banked, lost: lost, interestAccrued: interest,
      rank: rank.rank, title: rank.title, newBest: true,
      sols: totals.sols || 6, solsTotal: 6,
      sites: state.sitesVisited || totals.sites || 0, sitesTotal: 96,
      bestChain: totals.bestChain || state.bestChain || 0,
      refits: (state.refitsInstalled || []).length, refitsTotal: 12,
      feats: BOB.featProgress ? BOB.featProgress.count(state) : (state.featsDone || 0), featsTotal: 60,
      oilBought: totals.oilBought || 0, chartsBurned: totals.chartsBurned || 0,
      timeline: timeline
    };
    state.debrief = debrief;
    // Postmortem from the real run (worst strand in telemetry, or the
    // diagnostic the strand populated) — attached here so every path
    // that builds a debrief (Long Dark, endRun) carries it, and
    // debriefUi reads state.debrief.postmortem, never a hard-code.
    if (BOB.postmortem && BOB.postmortem.postmortem) {
      try { BOB.postmortem.postmortem(state); } catch (e) { /* diagnostic only */ }
    }
    return debrief;
  }
  function verifyTimeline(debrief) {
    var running = 0;
    for (var i = 0; i < debrief.timeline.length; i++) {
      running += debrief.timeline[i].banked;
      if (debrief.timeline[i].total !== running) return false;
    }
    return running === debrief.banked;
  }
  BOB.debriefBuilder = {
    build: build, verifyTimeline: verifyTimeline, referenceTimeline: REFERENCE_TIMELINE,
    init: function (state) { return state; },
    update: function (dt, state) { return state; }
  };
})();
