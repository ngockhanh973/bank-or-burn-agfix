// BANK OR BURN — beacon state
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Lit / dark / doomed per beacon. A beacon is lit exactly when it is not
// doomed; doom is permanent and is set by beaconDoom (never cleared
// here). This module only derives and reports the state.
// State read/written: state.beacons [{name, lit, doomed}].
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var beaconState = {
    init: function (state) {
      if (!state) return;
      if (!Array.isArray(state.beacons)) state.beacons = [];
      beaconState.update(0, state);
      return state;
    },

    update: function (dt, state) {
      if (!state || !Array.isArray(state.beacons)) return;
      // Lit follows doomed; never un-doom a beacon here.
      for (var i = 0; i < state.beacons.length; i++) {
        var b = state.beacons[i];
        if (b.doomed) b.lit = false;
        else if (typeof b.lit !== 'boolean') b.lit = true;
      }
    },

    isLit: function (state, name) {
      if (!Array.isArray(state.beacons)) return false;
      for (var i = 0; i < state.beacons.length; i++) {
        if (state.beacons[i].name === name) {
          return !!state.beacons[i].lit && !state.beacons[i].doomed;
        }
      }
      return false;
    },

    isDoomed: function (state, name) {
      if (!Array.isArray(state.beacons)) return false;
      for (var i = 0; i < state.beacons.length; i++) {
        if (state.beacons[i].name === name) return !!state.beacons[i].doomed;
      }
      return false;
    },

    litBeacons: function (state) {
      var out = [];
      if (!Array.isArray(state.beacons)) return out;
      for (var i = 0; i < state.beacons.length; i++) {
        if (state.beacons[i].lit && !state.beacons[i].doomed) out.push(state.beacons[i]);
      }
      return out;
    },

    doomedBeacons: function (state) {
      var out = [];
      if (!Array.isArray(state.beacons)) return out;
      for (var i = 0; i < state.beacons.length; i++) {
        if (state.beacons[i].doomed) out.push(state.beacons[i]);
      }
      return out;
    },

    countLit: function (state) {
      return beaconState.litBeacons(state).length;
    }
  };

  NS.beacon = NS.beacon || {};
  NS.beacon.beaconState = beaconState;
})();
