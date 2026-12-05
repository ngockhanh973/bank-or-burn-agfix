// BANK OR BURN — entities/ambientComets.js
// Background comets drifting slowly across the sky: a bright head,
// a fading tail, no gameplay effect. Seeded so the same seed shows
// the same comets; they wrap around the frame edges.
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

  var ambientComets = {
    init: function (state) {
      var rnd = mulberry((state.seed || 1) * 101 + 5);
      state.comets = [];
      for (var i = 0; i < 5; i++) {
        var ang = 2.4 + rnd() * 0.7; // mostly down-left drift
        var sp = 14 + rnd() * 22;
        state.comets.push({
          x: rnd() * 1280, y: rnd() * 720,
          vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
          len: 60 + rnd() * 90, size: 2 + rnd() * 2
        });
      }
      return state.comets;
    },

    update: function (dt, state) {
      (state.comets || []).forEach(function (c) {
        c.x += c.vx * dt; c.y += c.vy * dt;
        if (c.x < -160) c.x = 1440;
        if (c.y > 880) { c.y = -160; c.x = Math.random() * 1280; }
        if (c.x > 1440) c.x = -160;
      });
    },

    draw: function (ctx, state) {
      (state.comets || []).forEach(function (c) {
        var m = Math.hypot(c.vx, c.vy) || 1;
        var dx = c.vx / m, dy = c.vy / m;
        ctx.save();
        var tail = ctx.createLinearGradient(c.x, c.y, c.x - dx * c.len, c.y - dy * c.len);
        tail.addColorStop(0, 'rgba(220,235,240,0.8)');
        tail.addColorStop(1, 'rgba(220,235,240,0)');
        ctx.strokeStyle = tail;
        ctx.lineWidth = c.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x - dx * c.len, c.y - dy * c.len);
        ctx.stroke();
        ctx.fillStyle = '#f2f6f2';
        ctx.beginPath(); ctx.arc(c.x, c.y, c.size, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
    }
  };

  E.ambientComets = ambientComets;
})();
