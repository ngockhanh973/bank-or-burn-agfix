// BANK OR BURN — render/worldRender.js
// The five world archetypes, each drawn as a distinct body — never a
// plain dot. Worlds come from state.worlds (built by worldArchetypes)
// or fall back to a small seeded set. Textures are fetched from
// worldTextureCache so a world is painted once, not every frame.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  var worldRender = {
    draw: function (ctx, state) {
      var worlds = (state && state.worlds) || this._fallback(state);
      var cache = render.worldTextureCache;
      worlds.forEach(function (w) {
        if (!w || w.x == null) return;
        var tex = cache ? cache.get(w.type, w.r, w.seed || 1) : null;
        ctx.save();
        if (tex) {
          ctx.drawImage(tex, w.x - w.r, w.y - w.r, w.r * 2, w.r * 2);
        } else {
          // No cache yet (boot order): paint a simple shaded disc.
          var g = ctx.createRadialGradient(w.x - w.r * 0.3, w.y - w.r * 0.3, w.r * 0.1, w.x, w.y, w.r);
          g.addColorStop(0, '#c8d2b6');
          g.addColorStop(1, '#5a6a55');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.fill();
        }
        // Ring for ringed giants, drawn over the cached disc.
        if (w.type === 'ringed') {
          ctx.translate(w.x, w.y);
          ctx.rotate(-15 * Math.PI / 180);
          ctx.strokeStyle = 'rgba(245,185,66,0.7)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(0, 0, w.r * 1.6, w.r * 0.38, 0, 0, Math.PI); ctx.stroke();
          ctx.strokeStyle = 'rgba(245,185,66,0.35)';
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.ellipse(0, 0, w.r * 1.8, w.r * 0.45, 0, Math.PI, Math.PI * 2); ctx.stroke();
        }
        // Name label under small worlds.
        // Title mode (fix 05/12): the title screen reuses this module
        // for the world art only — world names would clutter the title
        // frame, so they are skipped in title mode.
        if (w.name && w.r < 70 && (!state || state.mode !== 'title')) {
          ctx.rotate(0);
          ctx.font = 'bold 11px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(242,232,213,0.8)';
          ctx.fillText(w.name.toUpperCase(), 0, w.r + 16);
        }
        ctx.restore();
      });
    },

    _fallback: function (state) {
      var seed = (state && state.seed) || 1;
      return [
        { type: 'lava', x: 210, y: 540, r: 46, name: 'Emberfall', seed: seed + 1 },
        { type: 'ocean', x: 950, y: 560, r: 52, name: 'Tideglass', seed: seed + 2 },
        { type: 'ice', x: 1180, y: 470, r: 40, name: 'Merrow', seed: seed + 3 },
        { type: 'dead', x: 350, y: 130, r: 36, name: 'Hollow Moon', seed: seed + 4 }
      ];
    }
  };

  render.worldRender = worldRender;
})();
