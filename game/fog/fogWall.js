// BANK OR BURN — fog wall
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// The fog wall is geometry, not a gauge: a cloud wall with a coral glowing
// edge sweeping in from the left. This module computes the wall shape — a
// vertical band at the front's world x, with a wobbling edge — as render
// info. The wobble is a deterministic function of elapsed time, so the
// same seed + time always draws the same wall.
// State read: state.fogFront {worldX}, state.fogTier, state.elapsed.
// State written: state.fogWall {x, thickness, edgeCoral, segments [{x, y}]}.
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var EDGE_COLOR = '#E4572E'; // coral threat edge
  var SEGMENT_STEP = 60;      // px between edge samples

  var fogWall = {
    EDGE_COLOR: EDGE_COLOR,

    init: function (state) {
      if (!state) return;
      if (!state.fogWall) {
        state.fogWall = { x: 0, thickness: 60, edgeCoral: true, segments: [] };
      }
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      var frontX = (typeof state.fogWallX === 'number') ? state.fogWallX : ((state.ship ? state.ship.x : 0) - ((state.fogFrontAU || 6) * 160));
      var tier = Math.round(state.fogTier || 1);
      tier = tier < 1 ? 1 : (tier > 5 ? 5 : tier);
      var elapsed = (typeof state.playTime === 'number') ? state.playTime : 0;
      // The wall thickens with the tier: 58 px at tier 1, 130 px at tier 5.
      var thickness = 40 + tier * 18;
      var segments = [];
      for (var y = 0; y <= 720; y += SEGMENT_STEP) {
        // Deterministic wobble: two slow sines, no per-frame randomness.
        var wobble = Math.sin(y * 0.011 + elapsed * 0.35) * 14 +
          Math.sin(y * 0.004 - elapsed * 0.18) * 22;
        segments.push({ x: Math.round(frontX + wobble), y: y });
      }
      state.fogWall = {
        x: Math.round(frontX),
        thickness: thickness,
        edgeCoral: true,
        edgeColor: EDGE_COLOR,
        tier: tier,
        segments: segments
      };
    },

    // Is a world point already inside the wall?
    contains: function (state, x) {
      if (!state.fogWall) return false;
      return x <= state.fogWall.x;
    },

    edgeColor: function () {
      return EDGE_COLOR;
    }
  };

  NS.fog = NS.fog || {};
  NS.fog.fogWall = fogWall;
})();
