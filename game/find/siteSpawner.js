'use strict';
/* BANK OR BURN — site spawner.
   Places finds in the world from the catalog, seeded: same seed, same
   96 sites. Also answers "which sites are near the ship" for the live
   game loop so the collector only checks nearby sites. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function spawnAll(state) {
    var sites = BOB.sitesCatalog ? BOB.sitesCatalog.buildSites(state.seed || 1) : [];
    state.sites = sites;
    if (!state.siteIds) state.siteIds = {};
    state.sitesVisited = Object.keys(state.siteIds).length;
    return sites;
  }
  function nearShip(state, radius) {
    var ship = state.ship || { x: 640, y: 360 };
    var r = radius || 40;
    return (state.sites || []).filter(function (site) {
      if (site.found) return false;
      var dx = site.x - ship.x, dy = site.y - ship.y;
      return dx * dx + dy * dy <= r * r;
    });
  }
  BOB.siteSpawner = {
    spawnAll: spawnAll, nearShip: nearShip,
    init: function (state) { spawnAll(state); return state; },
    update: function (dt, state) {
      var touching = nearShip(state, 36);
      if (touching.length && BOB.findCollector) {
        touching.forEach(function (site) { BOB.findCollector.collect(state, site); });
      }
      return state;
    }
  };
})();
