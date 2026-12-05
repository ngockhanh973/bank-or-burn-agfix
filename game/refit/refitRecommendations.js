'use strict';
/* BANK OR BURN — refit recommendations.
   Suggests the next refit from live state: low oil -> Tank, deep fog ->
   Hull, far finds unseen -> Scanner, slow thrust -> Engine. Pure advice,
   never buys anything. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function recommend(state) {
    var installed = state.refitsInstalled || [];
    var cat = BOB.refitCatalog;
    if (!cat) return null;
    var scores = { engine: 0, tank: 0, scanner: 0, hull: 0 };
    var oil = state.oil || 0, oilMax = state.oilMax || 100;
    if (oil < 0.25 * oilMax) scores.tank += 3;
    if (oil < 0.5 * oilMax) scores.tank += 1;
    if ((state.fogTier || 1) >= 4) scores.hull += 3;
    if ((state.fogTier || 1) >= 3) scores.hull += 1;
    if (state.chain >= 5) scores.scanner += 2;
    if ((state.sitesVisited || 0) < 10) scores.scanner += 1;
    if ((state.hold && state.hold.count >= 5)) scores.engine += 2;
    scores.engine += 1; // thrust always helps a chain run
    var best = null, bestScore = -1;
    Object.keys(scores).forEach(function (line) {
      var next = cat.nextTier(line, installed);
      if (!next) return;
      if (scores[line] > bestScore) { bestScore = scores[line]; best = next; }
    });
    if (!best) return { id: null, reason: 'All 12 refits installed.' };
    var reasons = { engine: 'Faster thrust shortens every chain run.',
      tank: 'Oil is low — a bigger tank buys more finds per loop.',
      scanner: 'Wider scan finds the next glint sooner.',
      hull: 'Fog is deep — hull cuts the drift that strands runners.' };
    return { id: best.id, name: best.name, price: best.price, reason: reasons[best.line] || '' };
  }
  function topThree(state) {
    var installed = state.refitsInstalled || [];
    var cat = BOB.refitCatalog;
    if (!cat) return [];
    var first = recommend(state);
    var rest = ['engine', 'tank', 'scanner', 'hull']
      .map(function (line) { return cat.nextTier(line, installed); })
      .filter(function (r) { return r && (!first || r.id !== first.id); });
    var out = first && first.id ? [first] : [];
    rest.forEach(function (r) { out.push({ id: r.id, name: r.name, price: r.price, reason: '' }); });
    return out.slice(0, 3);
  }
  BOB.refitRecommendations = {
    recommend: recommend, topThree: topThree,
    init: function (state) { state.refitRecommendation = recommend(state); return state; },
    update: function (dt, state) { state.refitRecommendation = recommend(state); return state; }
  };
})();
