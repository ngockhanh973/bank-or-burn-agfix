'use strict';
/* BANK OR BURN — find kinds.
   18 kinds in 4 value tiers. Tier bases (audited Antigravity-fix):
   Glint 9, Cache 18, Relic 32, Wonder 52 (before chain x fog).
   Individual kinds vary a little around the tier base. The reference
   cache is the Brine Cache at the tier base 18: at chain x6 in fog
   tier 4 (x1.75) it is worth 18 x 6 x 1.75 = 189 — the +189 of the
   reference shot. Never +252 (that came from the old design-v2 bases
   10/25/60/120, which are wrong for this repo). */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var KINDS = [
    { id: 'glint-mote', name: 'Mote Glint', tier: 'glint', base: 7 },
    { id: 'glint-shard', name: 'Shard Glint', tier: 'glint', base: 9 },
    { id: 'glint-flare', name: 'Flare Glint', tier: 'glint', base: 9 },
    { id: 'glint-ember', name: 'Ember Glint', tier: 'glint', base: 10 },
    { id: 'glint-lantern', name: 'Lantern Glint', tier: 'glint', base: 12 },
    { id: 'cache-supply', name: 'Supply Cache', tier: 'cache', base: 15 },
    { id: 'cache-chart', name: 'Chart Cache', tier: 'cache', base: 18 },
    { id: 'cache-brine', name: 'Brine Cache', tier: 'cache', base: 18 },
    { id: 'cache-runner', name: 'Runner Cache', tier: 'cache', base: 20 },
    { id: 'cache-vault', name: 'Vault Cache', tier: 'cache', base: 22 },
    { id: 'relic-bell', name: 'Bell Relic', tier: 'relic', base: 29 },
    { id: 'relic-compass', name: 'Compass Relic', tier: 'relic', base: 32 },
    { id: 'relic-plate', name: 'Plate Relic', tier: 'relic', base: 32 },
    { id: 'relic-lens', name: 'Lens Relic', tier: 'relic', base: 34 },
    { id: 'relic-crown', name: 'Crown Relic', tier: 'relic', base: 37 },
    { id: 'wonder-eye', name: 'Patient Eye', tier: 'wonder', base: 47 },
    { id: 'wonder-star', name: 'Hollow Star', tier: 'wonder', base: 52 },
    { id: 'wonder-crown', name: 'Crown Wonder', tier: 'wonder', base: 58 }
  ];
  var TIER_BASE = { glint: 9, cache: 18, relic: 32, wonder: 52 };
  function byId(id) {
    for (var i = 0; i < KINDS.length; i++) if (KINDS[i].id === id) return KINDS[i];
    return null;
  }
  function byTier(tier) { return KINDS.filter(function (k) { return k.tier === tier; }); }
  BOB.findKinds = {
    list: KINDS, byId: byId, byTier: byTier, tierBase: TIER_BASE,
    count: KINDS.length,
    init: function (state) { state.findKindsReady = true; return state; },
    update: function (dt, state) { return state; }
  };
})();
