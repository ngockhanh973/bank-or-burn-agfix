// BANK OR BURN — beacon lights
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Lamp glow render info: one warm light pool per beacon. Lit beacons
// glow bright with a slow pulse; doomed beacons are dark (a faint ember
// only). Render reads state.beaconGlow; this module only computes it.
// The pulse is a deterministic function of playTime, so the same run
// time always draws the same glow.
// State read: state.beacons, state.playTime.
// State written: state.beaconGlow [{name, x, y, radius, intensity}].
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var LIT_RADIUS = 90;
  var LIT_INTENSITY = 1.0;
  var DOOMED_INTENSITY = 0.12;

  var beaconLights = {
    init: function (state) {
      if (!state) return;
      beaconLights.update(0, state);
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      var t = (typeof state.playTime === 'number') ? state.playTime : 0;
      var glow = [];
      if (Array.isArray(state.beacons)) {
        for (var i = 0; i < state.beacons.length; i++) {
          var b = state.beacons[i];
          var lit = !!b.lit && !b.doomed;
          // Slow pulse, phased per beacon so they do not blink in unison.
          var pulse = lit ? 1 + 0.08 * Math.sin(t * 1.4 + i * 1.7) : 1;
          glow.push({
            name: b.name,
            x: b.x || 0,
            y: b.y || 0,
            radius: Math.round(LIT_RADIUS * pulse),
            intensity: lit ? LIT_INTENSITY : DOOMED_INTENSITY
          });
        }
      }
      state.beaconGlow = glow;
    },

    glow: function (state) {
      return Array.isArray(state.beaconGlow) ? state.beaconGlow : [];
    }
  };

  NS.beacon = NS.beacon || {};
  NS.beacon.beaconLights = beaconLights;
})();
