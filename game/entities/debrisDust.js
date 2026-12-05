// BANK OR BURN — entities/debrisDust.js
// Ambient cosmic dust: ~120 tiny slow motes drifting in the near
// layer, giving the ship's motion something to read against. Pure
// ambience — no collision, no gameplay effect.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var E = (ROOT.entities = ROOT.entities || {});

  function mulberry(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var debrisDust = {
    init: function (state) {
      var rnd = mulberry((state.seed || 1) * 211 + 3);
      state.dust = [];
      for (var i = 0; i < 120; i++) {
        state.dust.push({
          x: rnd() * 1280, y: rnd() * 720,
          vx: (rnd() - 0.5) * 8, vy: (rnd() - 0.5) * 6,
          r: 0.6 + rnd() * 1.6, a: 0.15 + rnd() * 0.35,
          warm: rnd() > 0.7
        });
      }
      return state.dust;
    },

    update: function (dt, state) {
      (state.dust || []).forEach(function (d) {
        d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.x < 0) d.x += 1280;
        if (d.x > 1280) d.x -= 1280;
        if (d.y < 0) d.y += 720;
        if (d.y > 720) d.y -= 720;
      });
    },

    draw: function (ctx, state) {
      ctx.save();
      (state.dust || []).forEach(function (d) {
        ctx.globalAlpha = d.a;
        ctx.fillStyle = d.warm ? '#e8c890' : '#b8d0d0';
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    }
  };

  E.debrisDust = debrisDust;
})();
