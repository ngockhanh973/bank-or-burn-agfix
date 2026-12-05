// BANK OR BURN — oil tank
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Oil 0..capacity. Base capacity 100; each Tank refit tier adds +20 /
// +40 / +60 (highest installed tier wins). A new run starts with a full
// tank. This module owns the level and the capacity; spending and buying
// live in thrustPhysics / oilShop.
// Refit ids follow the shared convention engine-t1..3, tank-t1..3,
// scanner-t1..3, hull-t1..3 (see refit catalog).
// State read/written: state.oil, state.oilMax, state.refits [].
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var BASE_CAPACITY = 100;
  var TANK_BONUS = { 'tank-t1': 20, 'tank-t2': 40, 'tank-t3': 60 };

  var oilTank = {
    BASE_CAPACITY: BASE_CAPACITY,
    TANK_BONUS: TANK_BONUS,

    init: function (state) {
      if (!state) return;
      if (!Array.isArray(state.refits)) state.refits = [];
      state.oilMax = oilTank.capacity(state);
      if (typeof state.oil !== 'number') state.oil = state.oilMax;
      state.oil = Math.max(0, Math.min(state.oil, state.oilMax));
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      state.oilMax = oilTank.capacity(state);
      if (typeof state.oil !== 'number') state.oil = state.oilMax;
      if (state.oil > state.oilMax) state.oil = state.oilMax;
      if (state.oil < 0) state.oil = 0;
    },

    // Capacity from installed Tank refits (highest tier wins).
    capacity: function (state) {
      var bonus = 0;
      var refits = (state && state.refits) || [];
      for (var i = 0; i < refits.length; i++) {
        var b = TANK_BONUS[refits[i]] || 0;
        if (b > bonus) bonus = b;
      }
      return BASE_CAPACITY + bonus;
    },

    level: function (state) {
      return (state && typeof state.oil === 'number') ? state.oil : 0;
    },

    room: function (state) {
      return Math.max(0, oilTank.capacity(state) - oilTank.level(state));
    },

    isEmpty: function (state) {
      return oilTank.level(state) <= 0;
    },

    isFull: function (state) {
      return oilTank.level(state) >= oilTank.capacity(state);
    },

    // Add oil, capped at capacity. Returns the amount actually added.
    add: function (state, amount) {
      var room = oilTank.room(state);
      var added = Math.min(Math.max(0, amount || 0), room);
      state.oil = oilTank.level(state) + added;
      return added;
    },

    // Spend oil, floored at 0. Returns the amount actually spent.
    spend: function (state, amount) {
      var have = oilTank.level(state);
      var spent = Math.min(Math.max(0, amount || 0), have);
      state.oil = have - spent;
      return spent;
    }
  };

  NS.oil = NS.oil || {};
  NS.oil.oilTank = oilTank;
})();
