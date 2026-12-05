// BANK OR BURN — chain trail
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// The chain is geometry: one gold link trailing behind the ship per chain
// level (chain x6 = 6 links). Render reads state.chainTrail; this module
// only maintains the link positions from the ship's recent path.
// State read: state.ship {x, y, heading}, state.chain.
// State written: state.chainTrail [{x, y, link, age}].
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var LINK_SPACING = 16; // px between links along the trail
  var MAX_POINTS = 32;   // remembered ship positions
  var MIN_MOVE = 4;      // px the ship must move to record a new point

  var chainTrail = {
    LINK_SPACING: LINK_SPACING,

    init: function (state) {
      if (!state) return;
      if (!Array.isArray(state.chainTrail)) state.chainTrail = [];
      if (!Array.isArray(state._trailPoints)) state._trailPoints = [];
      return state;
    },

    update: function (dt, state) {
      if (!state || !state.ship) return;
      if (!Array.isArray(state._trailPoints)) state._trailPoints = [];
      var pts = state._trailPoints;
      var sx = state.ship.x || 0;
      var sy = state.ship.y || 0;

      // Record the ship position when it has moved enough.
      var last = pts[pts.length - 1];
      if (!last || Math.hypot(sx - last.x, sy - last.y) >= MIN_MOVE) {
        pts.push({ x: sx, y: sy });
        if (pts.length > MAX_POINTS) pts.shift();
      }

      // One link per chain level, spaced back along the recorded path.
      var chain = Math.round(state.chain || 1);
      chain = chain < 1 ? 1 : (chain > 8 ? 8 : chain);
      var links = [];
      var step = LINK_SPACING;
      // Walk backwards through the recorded points, dropping a link every
      // LINK_SPACING px of travelled path.
      var dist = 0;
      var placed = 0;
      for (var i = pts.length - 1; i > 0 && placed < chain; i--) {
        var a = pts[i];
        var b = pts[i - 1];
        var seg = Math.hypot(a.x - b.x, a.y - b.y);
        dist += seg;
        while (dist >= step && placed < chain) {
          dist -= step;
          var t = seg > 0 ? (seg - dist) / seg : 0;
          links.push({
            x: a.x + (b.x - a.x) * t,
            y: a.y + (b.y - a.y) * t,
            link: placed + 1,
            age: placed
          });
          placed++;
        }
      }
      // At the very start of a run (ship barely moved) fall back to links
      // laid out straight behind the ship along its heading.
      if (links.length < chain) {
        var heading = state.ship.heading || 0;
        var bx = Math.cos(heading);
        var by = Math.sin(heading);
        for (var k = links.length; k < chain; k++) {
          links.push({
            x: sx - bx * step * (k + 1),
            y: sy - by * step * (k + 1),
            link: k + 1,
            age: k
          });
        }
      }
      state.chainTrail = links;
    },

    // Link positions for render, without recomputing.
    links: function (state) {
      return Array.isArray(state.chainTrail) ? state.chainTrail : [];
    },

    linkCount: function (state) {
      return chainTrail.links(state).length;
    }
  };

  NS.chain = NS.chain || {};
  NS.chain.chainTrail = chainTrail;
})();
