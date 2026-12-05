// BANK OR BURN — entities/lanternLight.js
// The ship's lantern glow: a warm radial gradient that travels with
// the ship, plus a tighter hot core at the bow lamp. This is the
// moving light pool (G4) — the ship is a light in the fog.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var E = (ROOT.entities = ROOT.entities || {});

  var lanternLight = {
    init: function (state) {
      state.lantern = { radius: 190, intensity: 1 };
      return state.lantern;
    },

    update: function (dt, state) {
      // Lantern dims slightly in the deepest fog, brightens near a
      // lit beacon — the light itself tells you where safety is.
      var tier = state.fogTier || 1;
      var near = E.beaconEntity && E.beaconEntity.nearestLit(state, state.ship.x, state.ship.y);
      var boost = (near && near.dist < 200) ? 0.25 : 0;
      state.lantern.intensity = Math.max(0.55, 1 - (tier - 1) * 0.08 + boost);
    },

    draw: function (ctx, state) {
      var ship = (state && state.ship) || { x: 520, y: 420, heading: -0.35 };
      var t = (state && state.time) || 0;
      var inten = (state.lantern && state.lantern.intensity) || 1;
      var flick = (0.94 + 0.06 * Math.sin(t * 2.2)) * inten;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var g = ctx.createRadialGradient(ship.x, ship.y, 0, ship.x, ship.y, 170);
      g.addColorStop(0, 'rgba(255,225,150,' + (0.30 * flick) + ')');
      g.addColorStop(0.5, 'rgba(245,185,66,' + (0.10 * flick) + ')');
      g.addColorStop(1, 'rgba(245,185,66,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(ship.x, ship.y, 170, 0, Math.PI * 2); ctx.fill();
      // Hot core at the bow lamp.
      var bx = ship.x + Math.cos(ship.heading || 0) * 62;
      var by = ship.y + Math.sin(ship.heading || 0) * 62;
      var core = ctx.createRadialGradient(bx, by, 0, bx, by, 34);
      core.addColorStop(0, 'rgba(255,243,196,0.85)');
      core.addColorStop(1, 'rgba(245,185,66,0)');
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.arc(bx, by, 34, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  };

  E.lanternLight = lanternLight;
})();
