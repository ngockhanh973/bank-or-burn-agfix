// BANK OR BURN — beacon services
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// What a docked beacon offers: refuel (25 credits buys 40 oil) and
// refits (60 / 150 / 300 by tier). This module only quotes and requests:
// refuel sets state.buyOilRequested (oilShop consumes it), a refit sets
// state.refitRequested {id} (the refit shop consumes it). It never moves
// credits or oil itself, so it cannot disagree with the shop modules.
// Refit ids use the Foundation form '<line>-t<tier>' (engine-t1, ...).
// State read: state.dockedAt, state.credits, state.oil, state.oilMax,
// state.fogFrontAU, state.sol, state.beacons.
// State written: state.buyOilRequested, state.refitRequested,
// state.beaconServices {refuel, refitsAvailable, forecast}.
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var OIL_PRICE = 25;
  var OIL_AMOUNT = 40;
  var REFIT_PRICES = [60, 150, 300];

  var beaconServices = {
    OIL_PRICE: OIL_PRICE,
    OIL_AMOUNT: OIL_AMOUNT,
    REFIT_PRICES: REFIT_PRICES,

    init: function (state) {
      if (!state) return;
      beaconServices.update(0, state);
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      var docked = !!(state.dockedAt && typeof state.dockedAt === 'object');
      var capacity = (typeof state.oilMax === 'number') ? state.oilMax : 100;
      var room = Math.max(0, capacity - ((typeof state.oil === 'number') ? state.oil : 0));
      state.beaconServices = {
        docked: docked,
        beacon: docked ? state.dockedAt.name : null,
        refuel: {
          price: OIL_PRICE,
          oil: Math.min(OIL_AMOUNT, room),
          affordable: (state.credits || 0) >= OIL_PRICE && room > 0
        },
        refitsAvailable: docked,
        forecast: {
          fogFrontAU: (typeof state.fogFrontAU === 'number') ? state.fogFrontAU : 6.0,
          sol: state.sol || 1,
          doomSol: 5
        }
      };
    },

    // Quote the refuel; request it (oilShop does the sale).
    refuel: function (state) {
      var quote = {
        price: OIL_PRICE,
        oil: OIL_AMOUNT,
        affordable: (state.credits || 0) >= OIL_PRICE
      };
      if (state.dockedAt) state.buyOilRequested = true;
      return quote;
    },

    // Price of a refit by id ('engine-t1' -> 60, '-t2' -> 150, '-t3' -> 300).
    refitPrice: function (refitId) {
      var tier = parseInt((refitId || '').slice(-1), 10);
      if (tier < 1 || tier > 3) return 0;
      return REFIT_PRICES[tier - 1];
    },

    // Request a refit purchase (the refit shop consumes the request).
    requestRefit: function (state, refitId) {
      if (!state.dockedAt) return { ok: false, reason: 'not-docked' };
      var price = beaconServices.refitPrice(refitId);
      if (!price) return { ok: false, reason: 'unknown-refit' };
      if ((state.credits || 0) < price) return { ok: false, reason: 'insufficient-credits' };
      if ((state.refits || []).indexOf(refitId) >= 0) return { ok: false, reason: 'already-installed' };
      state.refitRequested = { id: refitId, price: price };
      return { ok: true, id: refitId, price: price };
    },

    services: function (state) {
      return (state && state.beaconServices) || null;
    }
  };

  NS.beacon = NS.beacon || {};
  NS.beacon.beaconServices = beaconServices;
})();
