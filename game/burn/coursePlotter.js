// BANK OR BURN — course plotter
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Click-to-plot on the star chart: a click near a system sets it as the
// route target (the route planner then builds the three routes). Clicking
// a beacon system targets that beacon. Arriving within 40 px clears the
// plot. The plotter never moves the ship and never burns charts — the
// executor does that, on a jump request.
// State read: state.graph, state.ship. State written: state.routeTarget,
// state.plot {systemId, x, y}. Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var CLICK_RADIUS = 70;   // px: how close a click must be to a system
  var ARRIVE_RADIUS = 40;  // px: arrival clears the plot

  var coursePlotter = {
    CLICK_RADIUS: CLICK_RADIUS,

    init: function (state) {
      if (!state) return;
      if (typeof state.routeTarget === 'undefined') state.routeTarget = null;
      if (!state.plot) state.plot = null;
      return state;
    },

    update: function (dt, state) {
      if (!state || !state.plot || !state.ship) return;
      var d = Math.hypot((state.plot.x || 0) - state.ship.x, (state.plot.y || 0) - state.ship.y);
      if (d <= ARRIVE_RADIUS) {
        coursePlotter.clearPlot(state);
      }
    },

    // Plot a course to the system nearest the click (x, y in chart px).
    // Returns the plotted system, or null when nothing is in range.
    plot: function (state, x, y) {
      if (!state || !state.graph || !Array.isArray(state.graph.systems)) return null;
      var best = null;
      var bestD = Infinity;
      for (var i = 0; i < state.graph.systems.length; i++) {
        var s = state.graph.systems[i];
        var d = Math.hypot((s.x || 0) - x, (s.y || 0) - y);
        if (d < bestD) { bestD = d; best = s; }
      }
      if (!best || bestD > CLICK_RADIUS) return null;
      state.routeTarget = best.id;
      state.plot = { systemId: best.id, x: best.x, y: best.y };
      state._routesKey = null; // force the planner to rebuild
      return best;
    },

    plotTo: function (state, systemId) {
      if (!state || !state.graph) return null;
      for (var i = 0; i < state.graph.systems.length; i++) {
        var s = state.graph.systems[i];
        if (s.id === systemId) {
          state.routeTarget = s.id;
          state.plot = { systemId: s.id, x: s.x, y: s.y };
          state._routesKey = null;
          return s;
        }
      }
      return null;
    },

    clearPlot: function (state) {
      if (!state) return;
      state.plot = null;
      state.routeTarget = null;
      state._routesKey = null;
    },

    hasPlot: function (state) {
      return !!(state && state.plot);
    }
  };

  NS.burn = NS.burn || {};
  NS.burn.coursePlotter = coursePlotter;
})();
