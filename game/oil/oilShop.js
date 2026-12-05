// BANK OR BURN — oil shop
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// At a lit beacon, 25 banked buys 40 oil. The price is paid from
// spendable credits (banked is the cumulative score — the debrief
// timeline adds up to it — so purchases never reduce banked). The shop is
// requested through state.buyOilRequested (set by the UI / beacon
// services) and consumed here.
// State read/written: state.oil, state.oilMax, state.credits,
// state.dockedAt, state.beacons, state.totals.oilBought,
// state.buyOilRequested, state.log.
// Events: none (no buy event in ARCHITECTURE; the purchase is recorded
// in totals + the discovery log).
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var OIL_PRICE = 25; // credits
  var OIL_AMOUNT = 40; // oil per purchase

  function log(state, text) {
    // Discovery-log lines are plain strings, newest first, cap 5
    // (Foundation loop.js convention).
    if (!Array.isArray(state.log)) state.log = [];
    state.log.unshift('S' + (state.sol || 1) + ' ' + text);
    if (state.log.length > 5) state.log.length = 5;
  }

  var oilShop = {
    OIL_PRICE: OIL_PRICE,
    OIL_AMOUNT: OIL_AMOUNT,

    init: function (state) {
      if (!state) return;
      if (!state.totals || typeof state.totals !== 'object') state.totals = {};
      if (typeof state.totals.oilBought !== 'number') state.totals.oilBought = 0;
      return state;
    },

    update: function (dt, state) {
      if (!state || !state.buyOilRequested) return;
      state.buyOilRequested = false;
      oilShop.buyOil(state);
    },

    // Price and amount for the shop display.
    quote: function (state) {
      var capacity = (typeof state.oilMax === 'number') ? state.oilMax : 100;
      var room = Math.max(0, capacity - ((typeof state.oil === 'number') ? state.oil : 0));
      return {
        price: OIL_PRICE,
        oil: Math.min(OIL_AMOUNT, room),
        room: room,
        affordable: (state.credits || 0) >= OIL_PRICE,
        docked: !!state.dockedAt
      };
    },

    // Buy 40 oil for 25 credits at the docked beacon.
    // Returns {ok, oil, reason}.
    buyOil: function (state) {
      if (!state) return { ok: false, oil: 0, reason: 'no-state' };
      if (!state.dockedAt) return { ok: false, oil: 0, reason: 'not-docked' };
      // dockedAt is the beacon object itself (Foundation gameState).
      var beacon = null;
      if (state.dockedAt && typeof state.dockedAt === 'object') {
        beacon = state.dockedAt;
      } else if (typeof state.dockedAt === 'string' && Array.isArray(state.beacons)) {
        for (var i = 0; i < state.beacons.length; i++) {
          if (state.beacons[i].name === state.dockedAt) beacon = state.beacons[i];
        }
      }
      if (beacon && (beacon.doomed || !beacon.lit)) {
        return { ok: false, oil: 0, reason: 'beacon-dark' };
      }
      var capacity = (typeof state.oilMax === 'number') ? state.oilMax : 100;
      var room = Math.max(0, capacity - (state.oil || 0));
      if ((state.oil || 0) >= capacity) return { ok: false, oil: 0, reason: 'tank-full' };
      if ((state.credits || 0) < OIL_PRICE) {
        return { ok: false, oil: 0, reason: 'insufficient-credits' };
      }
      var granted = Math.min(OIL_AMOUNT, room);
      state.credits -= OIL_PRICE;
      state.oil = (state.oil || 0) + granted;
      if (!state.totals) state.totals = {};
      // Count the oil actually granted (debrief reference: 118, not a multiple of 40).
      state.totals.oilBought = (state.totals.oilBought || 0) + granted;
      log(state, 'BOUGHT +' + granted + ' OIL FOR ' + OIL_PRICE + ' — TOTAL BOUGHT ' + state.totals.oilBought);
      return { ok: true, oil: granted, reason: '' };
    },

    // Queue a purchase for the next tick (what UI / services call).
    request: function (state) {
      state.buyOilRequested = true;
      return true;
    }
  };

  NS.oil = NS.oil || {};
  NS.oil.oilShop = oilShop;
})();
