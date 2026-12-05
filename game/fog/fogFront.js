// BANK OR BURN — fog front
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// The front's position and its HUD label. The wall sweeps in from the
// left, so its world x sits left of the ship by the front distance
// (1 AU = 160 px on the chart). The label reads "FOG FRONT 2.1 AU —
// CLOSING" in the reference state (fogFrontAU 2.1, sol 4).
// Reads the canonical state.fogFrontAU (owned by solClock); writes only
// render info: state.fogFrontLabel (string) and state.fogWallX (world x).
// State read: state.ship, state.fogFrontAU, state.sol.
// State written: state.fogFrontLabel, state.fogWallX. Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var PX_PER_AU = 160;

  var fogFront = {
    PX_PER_AU: PX_PER_AU,

    init: function (state) {
      if (!state) return;
      fogFront.update(0, state);
      return state;
    },

    update: function (dt, state) {
      if (!state || !state.ship) return;
      var au = (typeof state.fogFrontAU === 'number') ? state.fogFrontAU : 6.0;
      state.fogWallX = Math.round((state.ship.x || 0) - au * PX_PER_AU);
      var closing = au > 0 && (state.sol || 1) < 6;
      state.fogFrontLabel = 'FOG FRONT ' + au.toFixed(1) + ' AU — ' +
        (closing ? 'CLOSING' : 'HERE');
    },

    distanceAu: function (state) {
      return (state && typeof state.fogFrontAU === 'number') ? state.fogFrontAU : 0;
    },

    worldX: function (state) {
      return (state && typeof state.fogWallX === 'number') ? state.fogWallX : 0;
    },

    label: function (state) {
      return (state && state.fogFrontLabel) || '';
    }
  };

  NS.fog = NS.fog || {};
  NS.fog.fogFront = fogFront;
})();
