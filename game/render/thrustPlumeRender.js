// BANK OR BURN — render/thrustPlumeRender.js
// Gold-orange thrust plume behind the ship while thrusting, with
// particles. The plume is part of the ship's silhouette: when the
// ship moves, the eye must see fire. Particles live in state.thrust
// (array of {x,y,vx,vy,life,maxLife,size}) and are updated by the
// oil/thrust logic; this module only draws them.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  var thrustPlumeRender = {
    draw: function (ctx, state) {
      var ship = (state && state.ship) || { x: 520, y: 420, heading: -0.35 };
      var t = (state && state.time) || 0;
      if (!state || !state.thrusting) {
        this._drawParticles(ctx, state);
        return;
      }
      var hx = Math.cos(ship.heading || 0), hy = Math.sin(ship.heading || 0);
      // P4: the staged ship draws 1.4x (shipRender), so the stern sits
      // 1.4x further back — a plume starting at the old 78px would
      // begin inside the longer hull and read as a shorter flame.
      // Same factor, same modes; live play keeps 78/95 exactly.
      // P13: thesis ship is 1.6x, so the plume scales 1.6x there;
      // stranded keeps 1.4x.
      var staged = !!(state && (state.mode === 'thesis' || state.mode === 'stranded'));
      var S = (state && state.mode === 'thesis') ? 1.6 : (staged ? 1.4 : 1);
      var sx = ship.x - hx * 78 * S, sy = ship.y - hy * 78 * S; // stern
      var flick = 0.85 + 0.3 * Math.sin(t * 31) * Math.sin(t * 17);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Core flame: layered triangles fanning back from the stern.
      var len = 95 * S * flick;
      var grad = ctx.createLinearGradient(sx, sy, sx - hx * len, sy - hy * len);
      grad.addColorStop(0, 'rgba(255,240,180,0.95)');
      grad.addColorStop(0.35, 'rgba(245,185,66,0.75)');
      grad.addColorStop(0.75, 'rgba(228,87,46,0.35)');
      grad.addColorStop(1, 'rgba(228,87,46,0)');
      ctx.fillStyle = grad;
      var px = -hy, py = hx;
      ctx.beginPath();
      ctx.moveTo(sx + px * 9 * S, sy + py * 9 * S);
      ctx.lineTo(sx - hx * len, sy - hy * len);
      ctx.lineTo(sx - px * 9 * S, sy - py * 9 * S);
      ctx.closePath(); ctx.fill();
      // Hot inner core, shorter and brighter.
      ctx.fillStyle = 'rgba(255,246,200,0.9)';
      ctx.beginPath();
      ctx.moveTo(sx + px * 4 * S, sy + py * 4 * S);
      ctx.lineTo(sx - hx * len * 0.5, sy - hy * len * 0.5);
      ctx.lineTo(sx - px * 4 * S, sy - py * 4 * S);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      this._drawParticles(ctx, state);
    },

    _drawParticles: function (ctx, state) {
      var parts = (state && state.thrustParticles) || [];
      if (!parts.length) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      parts.forEach(function (p) {
        var a = Math.max(0, p.life / (p.maxLife || 1));
        ctx.globalAlpha = a * 0.7;
        ctx.fillStyle = a > 0.5 ? '#ffd97a' : '#e4572e';
        ctx.beginPath();
        ctx.arc(p.x, p.y, (p.size || 3) * a + 0.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }
  };

  render.thrustPlumeRender = thrustPlumeRender;
})();
