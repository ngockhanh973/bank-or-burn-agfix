// BANK OR BURN — entities/lanternStar.js
// The home lantern star: a bright warm star far away (upper right,
// near the gold wash at ~1080, 60), the light the whole run is
// sailing toward and away from. Drawn with glow + cross flare.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var E = (ROOT.entities = ROOT.entities || {});

  var lanternStar = {
    init: function (state) {
      state.lanternStar = { x: 1080, y: 62, r: 10 };
      return state.lanternStar;
    },

    update: function (dt, state) {
      if (state.lanternStar) {
        state.lanternStar.tw = ((state.lanternStar.tw || 0) + dt) % (Math.PI * 2);
      }
    },

    draw: function (ctx, state) {
      var s = (state && state.lanternStar) || { x: 1080, y: 62, r: 10 };
      var t = (state && state.time) || 0;
      var pulse = 0.9 + 0.1 * Math.sin(t * 1.8);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 120 * pulse);
      g.addColorStop(0, 'rgba(255,235,180,0.85)');
      g.addColorStop(0.25, 'rgba(245,185,66,0.35)');
      g.addColorStop(1, 'rgba(245,185,66,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, s.y, 120 * pulse, 0, Math.PI * 2); ctx.fill();
      // Core + cross flare.
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.6 * pulse;
      ctx.fillRect(s.x - 34, s.y - 1.2, 68, 2.4);
      ctx.fillRect(s.x - 1.2, s.y - 34, 2.4, 68);
      ctx.restore();
    }
  };

  E.lanternStar = lanternStar;
})();
