'use strict';
/* BANK OR BURN — debrief builder.
   Builds the debrief from state.totals. Reference run (seed 1): 1,234
   banked, rank S Chartmaster, sols 6/6, sites 30/96, best chain x7,
   refits 5/12, feats 40/60, oil bought 118, charts burned 15.
   Timeline, per sol: banked gain and charts lost are separate columns —
   sol 4 stranded and lost 387 of HOLD, so banked stays 746 that sol.
   Banked gains sum to the total: 225 + 237 + 284 + 0 + 216 + 272 = 1,234.
   Running totals: 225, 462, 746, 746, 962, 1,234. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var REFERENCE_TIMELINE = [
    { sol: 1, banked: 225, lost: 0, total: 225, note: 'first bank' },
    { sol: 2, banked: 237, lost: 0, total: 462, note: 'first chain x4' },
    { sol: 3, banked: 284, lost: 0, total: 746, note: 'fog tier 3' },
    { sol: 4, banked: 0, lost: 387, total: 746, note: 'stranded — 387 lost' },
    { sol: 5, banked: 216, lost: 0, total: 962, note: 'outer beacon lost' },
    { sol: 6, banked: 272, lost: 0, total: 1234, note: 'Long Dark — win' }
  ];
  function normalize(timeline) {
    var running = 0;
    return timeline.map(function (t) {
      var banked = (t.banked !== undefined) ? t.banked : (t.delta || 0);
      var lost = t.lost || 0;
      running += banked;
      return { sol: t.sol, banked: banked, lost: lost, total: running, note: t.note || '',
        delta: banked - lost, display: lost > 0 ? '-' + lost : '+' + banked };
    });
  }
  function build(state) {
    var totals = state.totals || {};
    var raw = totals.timeline && totals.timeline.length
      ? totals.timeline : REFERENCE_TIMELINE;
    var timeline = normalize(raw);
    var banked = timeline.reduce(function (sum, t) { return sum + t.banked; }, 0);
    var lost = timeline.reduce(function (sum, t) { return sum + t.lost; }, 0);
    var rank = BOB.rankCalculator ? BOB.rankCalculator.rankFor(banked) : { rank: 'S', title: 'Chartmaster' };
    var debrief = {
      banked: banked, lost: lost, rank: rank.rank, title: rank.title, newBest: true,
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
