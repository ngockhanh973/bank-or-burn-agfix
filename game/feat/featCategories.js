'use strict';
/* BANK OR BURN — feat categories.
   Groups the 60 feats so the debrief / feats panel can show progress
   per group: chain, bank, survive, explore, refit, economy, story. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var CATEGORIES = {
    chain: { label: 'Chain', ids: ['first-find', 'chain-2', 'chain-3', 'chain-4', 'chain-5', 'chain-6', 'chain-7', 'chain-8'] },
    bank: { label: 'Bank', ids: ['bank-100', 'bank-250', 'bank-500', 'bank-1000', 'bank-500-total', 'bank-no-strand'] },
    explore: { label: 'Explore', ids: ['find-10', 'find-25', 'find-40', 'site-10', 'site-21', 'site-30', 'site-50', 'system-6', 'system-12', 'system-24', 'glint-10', 'cache-10', 'relic-5', 'wonder-1', 'wonder-3'] },
    survive: { label: 'Survive', ids: ['sol-3', 'sol-6', 'fog-3', 'fog-4', 'fog-5', 'fog-5-bank', 'oil-low-20', 'oil-zero-survive', 'strand-1', 'strand-369', 'recover-strand'] },
    refit: { label: 'Refit', ids: ['refit-1', 'refit-2', 'refit-5', 'refit-12', 'refit-engine-3', 'refit-tank-3', 'refit-scanner-3', 'refit-hull-3'] },
    economy: { label: 'Economy', ids: ['oil-buy-40', 'oil-buy-118', 'burn-1', 'burn-15', 'burn-far'] },
    story: { label: 'Story', ids: ['feat-10', 'feat-29', 'feat-40', 'feat-60', 'rival-lead', 'crew-ileen', 'skip-1'] }
  };
  function categoryOf(featId) {
    var keys = Object.keys(CATEGORIES);
    for (var i = 0; i < keys.length; i++) {
      if (CATEGORIES[keys[i]].ids.indexOf(featId) >= 0) return keys[i];
    }
    return 'story';
  }
  function progress(state, category) {
    var cat = CATEGORIES[category];
    if (!cat) return null;
    var done = state.featIds || {};
    var n = cat.ids.filter(function (id) { return !!done[id]; }).length;
    return { category: category, label: cat.label, done: n, total: cat.ids.length };
  }
  function allProgress(state) {
    return Object.keys(CATEGORIES).map(function (key) { return progress(state, key); });
  }
  BOB.featCategories = {
    categories: CATEGORIES, categoryOf: categoryOf, progress: progress, allProgress: allProgress,
    init: function (state) { return state; },
    update: function (dt, state) { return state; }
  };
})();
