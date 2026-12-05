// BANK OR BURN — oil particles (thrust plume puffs)
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Thrust particle render info: while thrusting, gold puffs spawn behind
// the ship, drift backwards and fade over ~0.5 s. Render reads
// state.oilParticles; this module only spawns, ages and culls them.
// State read: state.ship, state.thrusting, state.oil.
// State written: state.oilParticles [{x, y, vx, vy, life, maxLife, size}].
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var SPAWN_PER_S = 60;  // particles per second of thrust
  var MAX_PARTICLES = 120;
  var LIFE_S = 0.5;

  var oilParticles = {
    init: function (state) {
      if (!state) return;
      if (!Array.isArray(state.oilParticles)) state.oilParticles = [];
      if (typeof state._particleAccum !== 'number') state._particleAccum = 0;
      return state;
    },

    update: function (dt, state) {
      if (!state || !state.ship) return;
      if (!Array.isArray(state.oilParticles)) state.oilParticles = [];
      var parts = state.oilParticles;

      // Spawn while thrusting.
      if (state.thrusting && (state.oil || 0) > 0) {
        state._particleAccum = (state._particleAccum || 0) + SPAWN_PER_S * (dt || 0);
        var heading = state.ship.heading || 0;
        var bx = Math.cos(heading);
        var by = Math.sin(heading);
        while (state._particleAccum >= 1 && parts.length < MAX_PARTICLES) {
          state._particleAccum -= 1;
          var spread = (Math.random() - 0.5) * 10;
          parts.push({
            x: state.ship.x - bx * 14 + -by * spread,
            y: state.ship.y - by * 14 + bx * spread,
            vx: -bx * 60 + (Math.random() - 0.5) * 20 - (state.ship.vx || 0) * 0.2,
            vy: -by * 60 + (Math.random() - 0.5) * 20 - (state.ship.vy || 0) * 0.2,
            life: LIFE_S,
            maxLife: LIFE_S,
            size: 2 + Math.random() * 3
          });
        }
        if (state._particleAccum > 1) state._particleAccum = 1;
      } else {
        state._particleAccum = 0;
      }

      // Age and cull.
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.life -= (dt || 0);
        p.x += p.vx * (dt || 0);
        p.y += p.vy * (dt || 0);
        if (p.life <= 0) parts.splice(i, 1);
      }
    },

    particles: function (state) {
      return Array.isArray(state.oilParticles) ? state.oilParticles : [];
    },

    count: function (state) {
      return oilParticles.particles(state).length;
    }
  };

  NS.oil = NS.oil || {};
  NS.oil.oilParticles = oilParticles;
})();
