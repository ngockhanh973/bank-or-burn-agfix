// BANK OR BURN — thrust physics
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// W thrusts (1 oil per second, reduced by Engine refits +15/+30/+50%),
// S brakes (0 oil), A/D turn. Oil 0 means drift only — no thrust at all.
// Crew hook: state.crewOilExtra (oil/s added by the crew module, e.g.
// Ileen's fear cost in deep fog) is added to the thrust cost; it defaults
// to 0 and this module never sets it.
// Input arrives as state.input {thrust, brake, turn} (owned by core
// input) or the plain flags state.thrusting / state.braking.
// State read/written: state.ship {x, y, heading, vx, vy}, state.oil,
// state.refits, state.thrusting. Events emitted: thrust {oilSpent}
// every thrusting frame, with the oil spent that frame (loop.js).
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var THRUST_COST_PER_S = 1;   // oil per second of thrust
  var THRUST_ACCEL = 140;      // px/s^2 along the heading (Foundation constants)
  var TURN_RATE = 2.6;         // rad/s
  var MAX_SPEED = 220;         // px/s
  var BRAKE_RATE = 0.90;       // velocity kept per frame while braking
  var DRAG = 0.995;            // velocity kept per frame (Foundation constants)
  var ENGINE_EFFICIENCY = { 'engine-t1': 0.15, 'engine-t2': 0.30, 'engine-t3': 0.50 };

  function bus() {
    // Canonical bus is BOB.core.events (Foundation events.js); fall back
    // to BOB.events so a module still works standalone in a test harness.
    return (NS.core && NS.core.events) || NS.events || null;
  }
  function emit(name, payload) {
    var b = bus();
    if (b) b.emit(name, payload);
  }

  var thrustPhysics = {
    THRUST_COST_PER_S: THRUST_COST_PER_S,

    init: function (state) {
      if (!state) return;
      if (!state.ship) state.ship = { x: 640, y: 360, heading: 0, vx: 0, vy: 0 };
      if (typeof state.oil !== 'number') state.oil = 100;
      return state;
    },

    update: function (dt, state) {
      if (!state || !state.ship) return;
      if (!dt || dt <= 0) return;
      var input = state.input || {};
      var wantThrust = !!(input.thrust || state.thrusting);
      var wantBrake = !!(input.brake || state.braking);
      var turn = input.turn || 0;

      // Turn first (turning is free).
      if (turn) {
        state.ship.heading = (state.ship.heading || 0) + turn * TURN_RATE * dt;
      }

      var thrusting = false;
      if (wantThrust && state.oil > 0 && !state.dockedAt) {
        // Engine refits cut the oil cost; crew extra cost adds to it.
        var eff = 0;
        var refits = state.refits || [];
        for (var i = 0; i < refits.length; i++) {
          var e = ENGINE_EFFICIENCY[refits[i]] || 0;
          if (e > eff) eff = e;
        }
        var crewExtra = (typeof state.crewOilExtra === 'number') ? state.crewOilExtra : 0;
        var costPerS = THRUST_COST_PER_S * (1 - eff) + crewExtra;
        var spent = Math.min(state.oil, costPerS * dt);
        state.oil = Math.max(0, state.oil - spent);
        emit('thrust', { oilSpent: spent });
        if (spent > 0) {
          thrusting = true;
          // Engine refits raise thrust as well as cutting oil cost.
          var acc = THRUST_ACCEL * (1 + eff);
          var h = state.ship.heading || 0;
          state.ship.vx = (state.ship.vx || 0) + Math.cos(h) * acc * dt;
          state.ship.vy = (state.ship.vy || 0) + Math.sin(h) * acc * dt;
        }
      }

      if (wantBrake) {
        var brakeK = Math.pow(BRAKE_RATE, dt * 60);
        state.ship.vx = (state.ship.vx || 0) * brakeK;
        state.ship.vy = (state.ship.vy || 0) * brakeK;
      }

      // Gentle drag, then clamp speed and integrate position.
      var dragK = Math.pow(DRAG, dt * 60);
      state.ship.vx = (state.ship.vx || 0) * dragK;
      state.ship.vy = (state.ship.vy || 0) * dragK;
      var speed = Math.hypot(state.ship.vx, state.ship.vy);
      if (speed > MAX_SPEED) {
        state.ship.vx *= MAX_SPEED / speed;
        state.ship.vy *= MAX_SPEED / speed;
      }
      state.ship.x = (state.ship.x || 0) + state.ship.vx * dt;
      state.ship.y = (state.ship.y || 0) + state.ship.vy * dt;
      // World is 3200x1800 (Foundation camera); never leave it.
      state.ship.x = Math.max(40, Math.min(3160, state.ship.x));
      state.ship.y = Math.max(40, Math.min(1760, state.ship.y));
      state.thrusting = thrusting;
    },

    // Oil cost of one second of thrust right now (with refits + crew).
    costPerSecond: function (state) {
      var eff = 0;
      var refits = (state && state.refits) || [];
      for (var i = 0; i < refits.length; i++) {
        var e = ENGINE_EFFICIENCY[refits[i]] || 0;
        if (e > eff) eff = e;
      }
      var crewExtra = (state && typeof state.crewOilExtra === 'number') ? state.crewOilExtra : 0;
      return THRUST_COST_PER_S * (1 - eff) + crewExtra;
    },

    speed: function (state) {
      if (!state.ship) return 0;
      return Math.hypot(state.ship.vx || 0, state.ship.vy || 0);
    },

    isThrusting: function (state) {
      return !!state.thrusting;
    }
  };

  NS.oil = NS.oil || {};
  NS.oil.thrustPhysics = thrustPhysics;
})();
