'use strict';
/* BANK OR BURN — site metrics.
   Visit stats for HUD + debrief: visited 21/96 in shot 1, 30/96 in the
   debrief. Also per-tier and per-system breakdowns. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function stats(state) {
    var sites = state.sites || [];
    var found = sites.filter(function (s) { return s.found; }).length;
    var byTier = { glint: 0, cache: 0, relic: 0, wonder: 0 };
    var totalByTier = { glint: 0, cache: 0, relic: 0, wonder: 0 };
    sites.forEach(function (s) {
      totalByTier[s.tier] = (totalByTier[s.tier] || 0) + 1;
      if (s.found) byTier[s.tier] = (byTier[s.tier] || 0) + 1;
    });
    var systemsSeen = {};
    sites.forEach(function (s) { if (s.found) systemsSeen[s.systemId] = true; });
    return {
      visited: found, total: 96, label: found + '/96',
      byTier: byTier, totalByTier: totalByTier,
      systemsVisited: Object.keys(systemsSeen).length, systemsTotal: 24
    };
  }
  BOB.siteMetrics = {
    stats: stats,
    init: function (state) { state.siteStats = stats(state); return state; },
    update: function (dt, state) { state.siteStats = stats(state); return state; }
  };
})();
