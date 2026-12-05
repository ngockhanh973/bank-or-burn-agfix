// BANK OR BURN — fog timeline
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// The fog front advances 1 tier per sol toward the home beacon, and the
// front distance closes 1.0 AU per sol from 6.0 AU (solClock.js rule).
// This module is READ-ONLY derivation: solClock owns state.fogTier and
// state.fogFrontAU and is the only writer of them. This module only
// answers "where will the front be on sol N" and keeps a forecast readout
// in state.fogForecast for the HUD / forecast panel. It never writes
// fogTier or fogFrontAU, so it can never fight the clock.
// State read: state.sol, state.fogTier, state.fogFrontAU.
// State written: state.fogForecast {sol, tier, au, closing, solsToHome}.
// Events listened: sol (refresh the readout on a sol change).
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var START_AU = 6.0;   // front distance at the start of sol 1
  var AU_PER_SOL = 1.0; // closing speed, per solClock.js

  function bus() {
    return (NS.core && NS.core.events) || NS.events || null;
  }
  function on(name, fn) {
    var b = bus();
    if (b) b.on(name, fn);
  }

  var fogTimeline = {
    START_AU: START_AU,
    AU_PER_SOL: AU_PER_SOL,

    init: function (state) {
      if (!state) return;
      on('sol', function () {
        fogTimeline.refresh(state);
      });
      fogTimeline.refresh(state);
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      fogTimeline.refresh(state);
    },

    // Front distance on a given sol (discrete steps, one per sol).
    auAtSol: function (sol) {
      sol = Math.round(sol || 1);
      if (sol < 1) sol = 1;
      return Math.max(0, Math.round((START_AU - (sol - 1) * AU_PER_SOL) * 10) / 10);
    },

    // Fog tier on a given sol: 1 tier per sol, capped at 5.
    tierAtSol: function (sol) {
      sol = Math.round(sol || 1);
      if (sol < 1) sol = 1;
      return sol > 5 ? 5 : sol;
    },

    // Sols until the front reaches the home beacon (au 0).
    solsToHome: function (state) {
      var au = (state && typeof state.fogFrontAU === 'number') ? state.fogFrontAU : START_AU;
      return Math.max(0, Math.ceil(au / AU_PER_SOL));
    },

    // Refresh the forecast readout from the canonical clock fields.
    refresh: function (state) {
      if (!state) return;
      var sol = Math.round(state.sol || 1);
      var au = (typeof state.fogFrontAU === 'number') ? state.fogFrontAU : fogTimeline.auAtSol(sol);
      state.fogForecast = {
        sol: sol,
        tier: Math.round(state.fogTier || fogTimeline.tierAtSol(sol)),
        au: Math.round(au * 10) / 10,
        closing: au > 0 && sol < 6,
        solsToHome: fogTimeline.solsToHome(state),
        nextSolAu: fogTimeline.auAtSol(sol + 1),
        nextSolTier: fogTimeline.tierAtSol(sol + 1)
      };
      return state.fogForecast;
    },

    forecast: function (state) {
      return (state && state.fogForecast) || null;
    }
  };

  NS.fog = NS.fog || {};
  NS.fog.fogTimeline = fogTimeline;
})();
