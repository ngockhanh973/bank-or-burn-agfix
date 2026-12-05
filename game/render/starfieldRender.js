// BANK OR BURN — render/starfieldRender.js
// Two parallax star layers, 200+ stars total, seeded, with a gentle
// twinkle. Read-only: draws from state.camera / state.time only.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  function mulberry(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildLayer(seed, count, depth) {
    var rnd = mulberry(seed);
    var stars = [];
    for (var i = 0; i < count; i++) {
      var warm = rnd();
      stars.push({
        x: rnd() * 1280, y: rnd() * 720,
        r: 0.5 + rnd() * (depth === 0 ? 1.1 : 1.9),
        // far layer dimmer, near layer brighter; some warm, some cool
        a: (depth === 0 ? 0.25 + rnd() * 0.45 : 0.45 + rnd() * 0.5),
        tw: rnd() * Math.PI * 2,
        sp: 0.4 + rnd() * 1.2,
        col: warm > 0.82 ? '245,205,140' : (warm > 0.45 ? '235,240,245' : '180,215,225')
      });
    }
    return stars;
  }

  var starfieldRender = {
    _far: null, _near: null, _seed: -1,

    _ensure: function (seed) {
      if (this._far && this._seed === seed) return;
      this._far = buildLayer(seed * 31 + 7, 150, 0);
      this._near = buildLayer(seed * 57 + 11, 90, 1);
      this._seed = seed;
    },

    draw: function (ctx, state) {
      var seed = (state && state.seed) || 1;
      this._ensure(seed);
      var t = (state && state.time) || 0;
      var cam = (state && state.camera) || { x: 0, y: 0 };
      this._drawLayer(ctx, this._far, cam, 0.25, t);
      this._drawLayer(ctx, this._near, cam, 0.55, t);
    },

    _drawLayer: function (ctx, stars, cam, parallax, t) {
      ctx.save();
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var twinkle = 0.75 + 0.25 * Math.sin(t * s.sp + s.tw);
        var x = (((s.x - cam.x * parallax) % 1280) + 1280) % 1280;
        var y = (((s.y - cam.y * parallax) % 720) + 720) % 720;
        ctx.globalAlpha = Math.min(1, s.a * twinkle);
        ctx.fillStyle = 'rgb(' + s.col + ')';
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
        // a few bright stars get a tiny cross sparkle
        if (s.r > 1.9) {
          ctx.globalAlpha = s.a * twinkle * 0.5;
          ctx.fillRect(x - s.r * 3, y - 0.5, s.r * 6, 1);
          ctx.fillRect(x - 0.5, y - s.r * 3, 1, s.r * 6);
        }
      }
      ctx.restore();
    }
  };

  render.starfieldRender = starfieldRender;
})();
