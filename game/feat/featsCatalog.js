'use strict';
/* BANK OR BURN — feats catalog.
   60 named feats, each first completion pays 25 banked charts.
   Conditions are data: {type, target} checked by featTracker on events.
   Types: chain, bank, find, site, system, sol, fog, refit, oil, burn,
   strand, feat (meta), rival, crew, skip. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function F(id, name, type, target, desc) {
    return { id: id, name: name, type: type, target: target, reward: 25, desc: desc || name };
  }
  var FEATS = [
    F('first-find', 'FIRST LIGHT', 'find', 1, 'Collect your first find.'),
    F('find-10', 'TEN CHARTS DEEP', 'find', 10, 'Collect 10 finds in one run.'),
    F('find-25', 'TWENTY-FIVE DEEP', 'find', 25, 'Collect 25 finds in one run.'),
    F('find-40', 'FORTY DEEP', 'find', 40, 'Collect 40 finds in one run.'),
    F('chain-2', 'FIRST CHAIN x2', 'chain', 2, 'Reach chain x2.'),
    F('chain-3', 'CHAIN x3', 'chain', 3, 'Reach chain x3.'),
    F('chain-4', 'FIRST CHAIN x4', 'chain', 4, 'Reach chain x4.'),
    F('chain-5', 'CHAIN x5', 'chain', 5, 'Reach chain x5.'),
    F('chain-6', 'CHAIN x6', 'chain', 6, 'Reach chain x6.'),
    F('chain-7', 'CHAIN x7', 'chain', 7, 'Reach chain x7.'),
    F('chain-8', 'FIRST CHAIN x8', 'chain', 8, 'Reach chain x8.'),
    F('bank-100', 'FIRST BANK', 'bank', 100, 'Bank 100 charts in one dock.'),
    F('bank-250', 'QUARTER VAULT', 'bank', 250, 'Bank 250 charts in one dock.'),
    F('bank-500', 'BANK 500 IN ONE DOCK', 'bank', 500, 'Bank 500 charts in one dock.'),
    F('bank-1000', 'CHARTMASTER', 'bankTotal', 1000, 'Bank 1,000 charts in one run.'),
    F('bank-500-total', 'HALF MASTER', 'bankTotal', 500, 'Bank 500 charts in one run.'),
    F('bank-no-strand', 'CLEAN HANDS', 'noStrand', 1, 'Finish a run without stranding.'),
    F('site-10', 'TEN SITES', 'site', 10, 'Visit 10 sites.'),
    F('site-21', 'TWENTY-ONE SITES', 'site', 21, 'Visit 21 sites.'),
    F('site-30', 'THIRTY SITES', 'site', 30, 'Visit 30 sites.'),
    F('site-50', 'FIFTY SITES', 'site', 50, 'Visit 50 sites.'),
    F('system-6', 'SIX SYSTEMS', 'system', 6, 'Find in 6 different systems.'),
    F('system-12', 'TWELVE SYSTEMS', 'system', 12, 'Find in 12 different systems.'),
    F('system-24', 'ALL TWENTY-FOUR', 'system', 24, 'Find in all 24 systems.'),
    F('sol-3', 'THIRD SOL', 'sol', 3, 'Reach sol 3.'),
    F('sol-6', 'THE LONG DARK', 'sol', 6, 'Reach sol 6.'),
    F('fog-3', 'FOG TIER 3', 'fog', 3, 'Find in fog tier 3.'),
    F('fog-4', 'FOG TIER 4', 'fog', 4, 'Find in fog tier 4.'),
    F('fog-5', 'SURVIVE FOG TIER 5', 'fog', 5, 'Find in fog tier 5.'),
    F('fog-5-bank', 'TIER 5 BANK', 'fogBank', 5, 'Bank after a tier 5 find.'),
    F('refit-1', 'FIRST REFIT', 'refit', 1, 'Buy your first refit.'),
    F('refit-2', 'TWO REFITS', 'refit', 2, 'Install 2 refits.'),
    F('refit-5', 'FIVE REFITS', 'refit', 5, 'Install 5 refits.'),
    F('refit-12', 'FULLY REFIT', 'refit', 12, 'Install all 12 refits.'),
    F('refit-engine-3', 'ENGINE MK 3', 'refitLine', 3, 'Max the Engine line.'),
    F('refit-tank-3', 'TANK MK 3', 'refitLineTank', 3, 'Max the Tank line.'),
    F('refit-scanner-3', 'SCANNER MK 3', 'refitLineScanner', 3, 'Max the Scanner line.'),
    F('refit-hull-3', 'HULL MK 3', 'refitLineHull', 3, 'Max the Hull line.'),
    F('oil-buy-40', 'FIRST FUEL', 'oil', 40, 'Buy 40 oil at a beacon.'),
    F('oil-buy-118', 'OIL 118', 'oil', 118, 'Buy 118 oil in one run.'),
    F('oil-low-20', 'RUNNING ON FUMES', 'oilLow', 20, 'Find with oil below 20.'),
    F('oil-zero-survive', 'DRIFT AND LIVE', 'oilZero', 1, 'Survive a drift at oil 0 and bank.'),
    F('burn-1', 'FIRST BURN', 'burn', 1, 'Burn a chart to jump.'),
    F('burn-15', 'BURN 15', 'burn', 15, 'Burn 15 charts in one run.'),
    F('burn-far', 'FAR BURN', 'burnFar', 1, 'Make a far jump (3 charts).'),
    F('strand-1', 'FIRST STRAND', 'strand', 1, 'Strand once — and learn.'),
    F('strand-369', 'THE 369 LESSON', 'strandLoss', 369, 'Lose 369 or more in one strand.'),
    F('recover-strand', 'BACK FROM THE DARK', 'recover', 1, 'Bank 200+ after a strand.'),
    F('glint-10', 'GLINT HUNTER', 'kindGlint', 10, 'Collect 10 Glints.'),
    F('cache-10', 'CACHE HUNTER', 'kindCache', 10, 'Collect 10 Caches.'),
    F('relic-5', 'RELIC HUNTER', 'kindRelic', 5, 'Collect 5 Relics.'),
    F('wonder-1', 'FIRST WONDER', 'kindWonder', 1, 'Collect a Wonder.'),
    F('wonder-3', 'THREE WONDERS', 'kindWonder', 3, 'Collect 3 Wonders.'),
    F('feat-10', 'TEN FEATS', 'feat', 10, 'Complete 10 feats.'),
    F('feat-29', 'TWENTY-NINE FEATS', 'feat', 29, 'Complete 29 feats.'),
    F('feat-40', 'FORTY FEATS', 'feat', 40, 'Complete 40 feats.'),
    F('feat-60', 'ALL SIXTY', 'feat', 60, 'Complete all 60 feats.'),
    F('rival-lead', 'AHEAD OF THE PACK', 'rival', 1, 'Lead every rival at a sol end.'),
    F('crew-ileen', 'FEARS THE DARK', 'crew', 1, 'Trigger Ileen’s trait in fog tier 4+.'),
    F('skip-1', 'DAWN SKIPPER', 'skip', 1, 'Skip to dawn once.')
  ];
  function byId(id) {
    for (var i = 0; i < FEATS.length; i++) if (FEATS[i].id === id) return FEATS[i];
    return null;
  }
  BOB.featsCatalog = {
    list: FEATS, byId: byId, count: FEATS.length,
    init: function (state) { state.featsCatalogReady = true; return state; },
    update: function (dt, state) { return state; }
  };
})();
