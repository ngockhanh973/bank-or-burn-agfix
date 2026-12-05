// BANK OR BURN — fog shader canvas (overlay parameters)
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Render info for the fog overlay: opacity and tint grow with the tier,
// the coral wall edge sits at the front's world x, and a warm lantern
// pool around the ship stays clear. This module computes the parameters;
// the render layer draws them. No canvas is created here.
// State read: state.fogTier, state.fogFront {worldX}, state.ship.
// State written: state.fogOverlay {tier, opacity, tint, coralEdgeX,
// lanternX, lanternY, clearRadius}. Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var TINT = '#0E3A3A';      // deep teal fog
  var CORAL = '#E4572E';     // coral threat edge
  var BASE_OPACITY = 0.12;   // overlay opacity at tier 1
  var OPACITY_PER_TIER = 0.06;

  var fogShaderCanvas = {
    init: function (state) {
      if (!state) return;
      fogShaderCanvas.update(0, state);
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      var tier = Math.round(state.fogTier || 1);
      tier = tier < 1 ? 1 : (tier > 5 ? 5 : tier);
      var ship = state.ship || { x: 640, y: 360 };
      state.fogOverlay = {
        tier: tier,
        opacity: Math.round((BASE_OPACITY + OPACITY_PER_TIER * tier) * 100) / 100,
        tint: TINT,
        coral: CORAL,
        coralEdgeX: (typeof state.fogWallX === 'number') ? state.fogWallX : 0,
        lanternX: ship.x || 0,
        lanternY: ship.y || 0,
        // The ship's lantern glow clears the fog around it; the clear
        // radius shrinks as the fog thickens.
        clearRadius: 260 - tier * 20
      };
    },

    overlay: function (state) {
      return state.fogOverlay || null;
    },

    opacity: function (state) {
      return (state.fogOverlay && state.fogOverlay.opacity) || 0;
    }
  };

  NS.fog = NS.fog || {};
  NS.fog.fogShaderCanvas = fogShaderCanvas;
})();
