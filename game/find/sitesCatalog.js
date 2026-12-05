'use strict';
/* BANK OR BURN — sites catalog.
   96 sites across the 24 systems (4 per system). Each site has a system,
   a world position and a find kind. Generated deterministically from the
   run seed by a small LCG, so the same seed always yields the same 96. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function lcg(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function buildSites(seed) {
    var systems = BOB.systemsCatalog ? BOB.systemsCatalog.list : [];
    var kinds = BOB.findKinds ? BOB.findKinds.list : [];
    var rnd = lcg(seed || 1);
    var sites = [];
    for (var sys = 0; sys < 24; sys++) {
      var system = systems[sys] || { id: 'sys-' + (sys + 1), name: 'System ' + (sys + 1), x: 640, y: 360 };
      for (var k = 0; k < 4; k++) {
        var kind = kinds[Math.floor(rnd() * kinds.length)] || { id: 'glint-shard', name: 'Shard Glint', tier: 'glint', base: 9 };
        sites.push({
          id: 'site-' + (sites.length + 1),
          systemId: system.id, systemName: system.name,
          x: Math.round(system.x + (rnd() - 0.5) * 220),
          y: Math.round(system.y + (rnd() - 0.5) * 160),
          kindId: kind.id, kindName: kind.name, tier: kind.tier, base: kind.base,
          found: false
        });
      }
    }
    return sites;
  }
  BOB.sitesCatalog = {
    buildSites: buildSites,
    count: 96,
    init: function (state) {
      if (!state.sites) state.sites = buildSites(state.seed || 1);
      return state;
    },
    update: function (dt, state) { return state; }
  };
})();
