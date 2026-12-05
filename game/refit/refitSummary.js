'use strict';
/* BANK OR BURN — refit summary.
   One-line + per-line summary of installed refits for the HUD and debrief:
   "REFITS 5/12 — Engine Mk2, Tank Mk1, Scanner Mk1, Hull Mk1". */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function summarize(state) {
    var installed = state.refitsInstalled || [];
    var cat = BOB.refitCatalog;
    var names = installed.map(function (id) {
      var r = cat ? cat.byId(id) : null;
      return r ? r.name : id;
    });
    var fx = BOB.refitEffects ? BOB.refitEffects.installedEffects(state) : null;
    return {
      count: installed.length, total: 12, label: installed.length + '/12',
      names: names, line: names.join(', ') || 'No refits installed.',
      effects: fx ? {
        thrust: '+' + Math.round((fx.thrustMul - 1) * 100) + '% thrust',
        oil: '+' + fx.oilBonus + ' oil max',
        scan: '+' + Math.round((fx.scanMul - 1) * 100) + '% scan radius',
        drift: Math.round((fx.driftMul - 1) * 100) + '% fog drift'
      } : null
    };
  }
  BOB.refitSummary = {
    summarize: summarize,
    init: function (state) { state.refitSummary = summarize(state); return state; },
    update: function (dt, state) { state.refitSummary = summarize(state); return state; }
  };
})();
