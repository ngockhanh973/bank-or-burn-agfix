// BANK OR BURN — fog pressure
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// The closing-pressure number for the HUD: 0 when the front is 6.0 AU
// out, 100 when it arrives. In the reference state (front 2.1 AU) the
// pressure reads 65 and the label is CLOSING.
// pressure = round((1 - au / 6.0) * 100), clamped 0..100.
// State read: state.fogFront {au, closing}, state.fogTier.
// State written: state.fogPressure {value, label, au, tier}. Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var START_AU = 6.0;

  var fogPressure = {
    init: function (state) {
      if (!state) return;
      fogPressure.update(0, state);
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      var au = (typeof state.fogFrontAU === 'number') ? state.fogFrontAU : START_AU;
      var value = Math.round((1 - au / START_AU) * 100);
      if (value < 0) value = 0;
      if (value > 100) value = 100;
      var closing = au > 0 && (state.sol || 1) < 6;
      state.fogPressure = {
        value: value,
        label: closing ? 'CLOSING' : 'AT THE WALL',
        au: au,
        tier: Math.round(state.fogTier || 1)
      };
    },

    value: function (state) {
      return (state.fogPressure && state.fogPressure.value) || 0;
    },

    label: function (state) {
      return (state.fogPressure && state.fogPressure.label) || '';
    }
  };

  NS.fog = NS.fog || {};
  NS.fog.fogPressure = fogPressure;
})();
