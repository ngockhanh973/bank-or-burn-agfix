// BANK OR BURN — jump cost
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Burn to jump: 1 chart near, 2 mid, 3 far, taken from the unbanked hold.
// Bands are by distance: near < 300 px, mid < 700 px, far >= 700 px on
// the 1280x720 chart. A jump is only possible when the hold covers it.
// State read: state.hold, state.route {burn}. State written:
// state.jumpCost {band, cost}. Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var BAND_COSTS = { near: 1, mid: 2, far: 3 };
  var NEAR_MAX_PX = 300;
  var MID_MAX_PX = 700;

  var jumpCost = {
    BAND_COSTS: BAND_COSTS,
    NEAR_MAX_PX: NEAR_MAX_PX,
    MID_MAX_PX: MID_MAX_PX,

    init: function (state) {
      if (!state) return;
      if (!state.hold || typeof state.hold !== 'object') {
        state.hold = { value: 0, count: 0, max: 10 };
      }
      state.jumpCost = { band: 'near', cost: 1 };
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      // Keep the displayed cost in sync with the currently plotted route.
      if (state.route && state.route.burn) {
        state.jumpCost = {
          band: state.route.band || jumpCost.bandForCost(state.route.burn),
          cost: state.route.burn
        };
      }
    },

    // Distance band between two points on the chart.
    bandForDistance: function (distancePx) {
      if (distancePx < NEAR_MAX_PX) return 'near';
      if (distancePx < MID_MAX_PX) return 'mid';
      return 'far';
    },

    // Band between two systems/points given as {x, y}.
    bandBetween: function (a, b) {
      if (!a || !b) return 'near';
      var d = Math.hypot((b.x || 0) - (a.x || 0), (b.y || 0) - (a.y || 0));
      return jumpCost.bandForDistance(d);
    },

    costForBand: function (band) {
      return BAND_COSTS[band] || 1;
    },

    costForDistance: function (distancePx) {
      return BAND_COSTS[jumpCost.bandForDistance(distancePx)];
    },

    bandForCost: function (cost) {
      if (cost <= 1) return 'near';
      if (cost <= 2) return 'mid';
      return 'far';
    },

    // Can the unbanked hold pay this jump? Burn comes out of hold value.
    canAfford: function (state, band) {
      var cost = jumpCost.costForBand(band);
      var hold = (state.hold && state.hold.charts) || 0;
      return hold >= cost;
    },

    // Check a jump and say why it fails, if it does.
    check: function (state, band) {
      var cost = jumpCost.costForBand(band);
      var hold = (state.hold && state.hold.charts) || 0;
      if (hold < cost) {
        return { ok: false, cost: cost, reason: 'insufficient-hold', hold: hold };
      }
      return { ok: true, cost: cost, reason: '', hold: hold };
    }
  };

  NS.burn = NS.burn || {};
  NS.burn.jumpCost = jumpCost;
})();
