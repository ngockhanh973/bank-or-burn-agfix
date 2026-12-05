'use strict';
/* BANK OR BURN — forecast engine.
   Fog forecast per sol: which tier reaches which beacon, when, and the
   rival gap. Lines are built from live state, never hard-coded totals. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function forecast(state) {
    var sol = state.sol || 1;
    var tier = state.fogTier || 1;
    var lines = [];
    var nextTier = Math.min(5, tier + 1);
    lines.push('FOG FRONT: TIER ' + nextTier + ' REACHES MERROW IN ' + Math.max(1, 6 - sol) + ' SOL — BANK BEFORE IT, OR ROUTE AROUND (+2 CHARTS BURN)');
    var beacons = state.beacons || [];
    var lit = beacons.filter(function (b) { return b.lit && !b.doomed; });
    var nearest = lit[0] || null;
    if (nearest) lines.push('NEAREST LIT BEACON: ' + nearest.name + ' — dock (F) to bank.');
    var rivals = state.rivals || [];
    if (rivals.length) {
      var leader = rivals.slice().sort(function (a, b) { return b.banked - a.banked; })[0];
      var gap = (state.banked || 0) - leader.banked;
      lines.push(gap >= 0
        ? 'You lead ' + leader.name + ' by ' + gap + ' — bank it before they catch up.'
        : leader.name + ' leads you by ' + (-gap) + ' — push the chain.');
      state.rivalLead = rivals.every(function (r) { return (state.banked || 0) >= r.banked; });
    }
    var perSol = [];
    for (var s = sol + 1; s <= 6; s++) {
      perSol.push({ sol: s, fogTier: Math.min(5, tier + (s - sol)), beaconLost: s === 5 });
    }
    return { lines: lines, perSol: perSol, fogTierNow: tier, nextTier: nextTier };
  }
  BOB.forecastEngine = {
    forecast: forecast,
    init: function (state) { state.forecast = forecast(state); return state; },
    update: function (dt, state) { state.forecast = forecast(state); return state; }
  };
})();
