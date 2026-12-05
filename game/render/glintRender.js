// BANK OR BURN — render/glintRender.js
// Glints: green diamonds with their value beside them. The value is
// always the real next-find value from state (base x chain x fog),
// and +189 is the reference value — never +252. Collected glints are
// skipped; scanned glints glow brighter.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  var KIND_COLOUR = {
    glint: '#7dff9e', cache: '#4ade80', relic: '#a7f3d0', wonder: '#f5b942'
  };

  var glintRender = {
    draw: function (ctx, state) {
      var glints = (state && state.glints) || [];
      var t = (state && state.time) || 0;
      glints.forEach(function (g) {
        if (g.collected) return;
        var col = KIND_COLOUR[g.kind] || '#7dff9e';
        var pulse = 1 + 0.12 * Math.sin(t * 3 + (g.x || 0) * 0.01);
        var r = (g.kind === 'wonder' ? 16 : g.kind === 'relic' ? 13 : 10) * pulse;
        var lit = g.lit ? 1 : 0.55;

        ctx.save();
        // Glow halo.
        var glow = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, r * 3.2);
        var rgb = glintRender._hex(col);
        glow.addColorStop(0, 'rgba(' + rgb + ',' + (0.55 * lit) + ')');
        glow.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(g.x, g.y, r * 3.2, 0, Math.PI * 2); ctx.fill();

        // Diamond body.
        ctx.translate(g.x, g.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = col;
        ctx.globalAlpha = lit;
        ctx.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
        ctx.restore();

        // Value label beside the diamond, real from state.
        ctx.save();
        ctx.font = 'bold 20px Georgia, serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(10,25,20,0.7)';
        var label = '+' + (g.value != null ? g.value : 189);
        var w = ctx.measureText(label).width;
        ctx.fillRect(g.x + r + 8, g.y - 13, w + 10, 26);
        ctx.fillStyle = '#7dff9e';
        ctx.fillText(label, g.x + r + 13, g.y + 1);
        ctx.restore();
      });
    },

    _hex: function (hex) {
      var n = parseInt(hex.slice(1), 16);
      return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
    }
  };

  render.glintRender = glintRender;
})();
