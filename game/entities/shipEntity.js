// BANK OR BURN — entities/shipEntity.js
// The ship entity: position, heading, velocity, thrust, drift.
// init(state) places the ship for the reference thesis state;
// update(dt, state) integrates thrust/drift and spends oil;
// draw delegates to render.shipRender (plus plume via the composer).
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var E = (ROOT.entities = ROOT.entities || {});

  var THRUST_ACCEL = 260;   // px/s^2 at full thrust
  var TURN_RATE = 2.6;       // rad/s
  var DRAG = 0.35;           // per second, gentle space drag
  var OIL_PER_SEC = 1;       // ARCH: thrust costs 1 oil per second
  var MAX_SPEED = 320;

  var shipEntity = {
    init: function (state) {
      state.ship = state.ship || {};
      state.ship.x = 520; state.ship.y = 420;
      state.ship.heading = -0.35;
      state.ship.vx = 40; state.ship.vy = -18;
      state.oil = (state.oil != null) ? state.oil : 66;
      state.thrusting = false;
      state.thrustParticles = state.thrustParticles || [];
      return state.ship;
    },

    update: function (dt, state) {
      var ship = state.ship;
      if (!ship) return;
      var input = state.input || {};
      var refits = state.refits || {};
      // Engine refit: thrust efficiency +15/+30/+50% by tier.
      var eff = 1 + [0, 0.15, 0.30, 0.50][refits.engine || 0];

      var thrusting = !!input.thrust && state.oil > 0 && state.mode === 'play';
      state.thrusting = thrusting;
      if (input.turn) ship.heading += input.turn * TURN_RATE * dt;
      if (thrusting) {
        ship.vx += Math.cos(ship.heading) * THRUST_ACCEL * eff * dt;
        ship.vy += Math.sin(ship.heading) * THRUST_ACCEL * eff * dt;
        state.oil = Math.max(0, state.oil - OIL_PER_SEC * dt);
        this._spawnPlume(state, dt);
        if (ROOT.events && ROOT.events.emit) {
          ROOT.events.emit('thrust', { oilSpent: OIL_PER_SEC * dt });
        }
      }
      if (input.brake) {
        ship.vx *= Math.max(0, 1 - 2.2 * dt);
        ship.vy *= Math.max(0, 1 - 2.2 * dt);
      }
      // Fog drift pushes the ship toward the fog wall (left).
      var tier = state.fogTier || 1;
      var hull = refits.hull || 0;
      var drift = (tier - 1) * 6 * (1 - hull * 0.2);
      ship.vx -= drift * dt;

      ship.vx *= Math.max(0, 1 - DRAG * dt);
      ship.vy *= Math.max(0, 1 - DRAG * dt);
      var sp = Math.hypot(ship.vx, ship.vy);
      if (sp > MAX_SPEED) { ship.vx *= MAX_SPEED / sp; ship.vy *= MAX_SPEED / sp; }
      ship.x += ship.vx * dt;
      ship.y += ship.vy * dt;
      // Soft world bounds with a bounce.
      if (ship.x < 30) { ship.x = 30; ship.vx = Math.abs(ship.vx) * 0.5; }
      if (ship.x > 1250) { ship.x = 1250; ship.vx = -Math.abs(ship.vx) * 0.5; }
      if (ship.y < 30) { ship.y = 30; ship.vy = Math.abs(ship.vy) * 0.5; }
      if (ship.y > 690) { ship.y = 690; ship.vy = -Math.abs(ship.vy) * 0.5; }

      // Age plume particles.
      var parts = state.thrustParticles || [];
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.life -= dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.life <= 0) parts.splice(i, 1);
      }
      // Oil 0 + drifting = strand check is owned by the fog/drift
      // logic; here we only flag the condition for it.
      state.stranded = (state.oil <= 0 && sp < 12 && state.hold && state.hold.charts > 0);
    },

    _spawnPlume: function (state, dt) {
      var ship = state.ship;
      var hx = Math.cos(ship.heading), hy = Math.sin(ship.heading);
      var n = Math.random() < dt * 60 ? 2 : 1;
      for (var i = 0; i < n; i++) {
        state.thrustParticles.push({
          x: ship.x - hx * 82 + (Math.random() - 0.5) * 10,
          y: ship.y - hy * 82 + (Math.random() - 0.5) * 10,
          vx: -hx * 60 + (Math.random() - 0.5) * 30,
          vy: -hy * 60 + (Math.random() - 0.5) * 30,
          life: 0.45, maxLife: 0.45, size: 2 + Math.random() * 2.5
        });
      }
    },

    draw: function (ctx, state) {
      if (ROOT.render && ROOT.render.shipRender) ROOT.render.shipRender.draw(ctx, state);
    }
  };

  E.shipEntity = shipEntity;
})();
