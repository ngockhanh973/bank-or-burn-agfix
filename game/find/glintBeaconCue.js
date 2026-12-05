'use strict';
/* BANK OR BURN — glint beacon cue.
   After a scan, the nearest unfound glint is highlighted and a bearing
   (angle + distance from the ship) is published for the HUD arrow. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function nearestGlint(state) {
    var sites = state.sites || [];
    var ship = state.ship || { x: 640, y: 360 };
    var scanR = (state.scanRadius || 320) * ((BOB.refitEffects ? BOB.refitEffects.scanMul(state) : 1));
    var best = null, bestD = Infinity;
    sites.forEach(function (site) {
      if (site.found) return;
      var dx = site.x - ship.x, dy = site.y - ship.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestD) { bestD = d; best = site; }
    });
    if (!best) return null;
    var dx = best.x - ship.x, dy = best.y - ship.y;
    return {
      siteId: best.id, kindName: best.kindName, tier: best.tier,
      distance: Math.round(bestD),
      bearingDeg: Math.round(Math.atan2(dy, dx) * 180 / Math.PI),
      inScanRange: bestD <= scanR
    };
  }
  function updateCue(state) {
    var cue = nearestGlint(state);
    state.glintCue = cue;
    return cue;
  }
  BOB.glintBeaconCue = {
    nearestGlint: nearestGlint, updateCue: updateCue,
    init: function (state) { state.glintCue = null; return state; },
    update: function (dt, state) {
      if (state.scanActive) updateCue(state);
      return state;
    }
  };
})();
