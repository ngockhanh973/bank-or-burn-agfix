// BANK OR BURN — render/nebulaBackdrop.js
// Hand-painted nebula: Prussian blue-teal darks with a warm gold wash
// toward the upper right (the home lantern star side). No image, no
// black void. Built from many large soft radial gradients plus a few
// slow cloud streaks, all seeded so the same seed paints the same sky.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  // Seeded 0..1 so the nebula is deterministic per run seed.
  function mulberry(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Warm wash measured from the reference: upper-right corner glows
  // amber-cream (183,175,152 at 100,80 in shot 1 is the lantern side;
  // the gold wash sits high-right), deep teal (20,32,44) upper-left.
  var BLOBS = [
    // x, y, radius, colour (rgba), — dark Prussian / teal base masses
    [180, 130, 420, 'rgba(14,42,52,0.95)'],
    [520, 90, 380, 'rgba(18,58,58,0.85)'],
    [900, 160, 430, 'rgba(24,52,56,0.80)'],
    [1180, 120, 360, 'rgba(58,52,34,0.75)'],   // warm gold wash, upper right
    [1080, 60, 260, 'rgba(150,120,58,0.55)'],  // lantern-side glow core
    [300, 560, 460, 'rgba(12,38,48,0.90)'],
    [760, 620, 480, 'rgba(20,56,54,0.80)'],
    [1180, 580, 380, 'rgba(46,44,30,0.70)'],
    [80, 420, 320, 'rgba(10,30,42,0.90)'],
    [640, 360, 520, 'rgba(16,46,50,0.55)'],    // mid veil, keeps centre readable
    // faint rose wisps so the teal never reads flat
    [420, 240, 260, 'rgba(120,70,60,0.16)'],
    [980, 420, 300, 'rgba(140,90,55,0.14)']
  ];

  var nebulaBackdrop = {
    _cache: null,
    _seed: -1,

    draw: function (ctx, state) {
      var seed = (state && state.seed) || 1;
      if (this._cache && this._seed === seed) {
        ctx.drawImage(this._cache, 0, 0);
        return;
      }
      var c = document.createElement('canvas');
      c.width = 1280; c.height = 720;
      var g = c.getContext('2d');
      // Base vertical gradient: deep Prussian top-left to teal bottom.
      var base = g.createLinearGradient(0, 0, 1280, 720);
      base.addColorStop(0, '#0d2733');
      base.addColorStop(0.45, '#0e3238');
      base.addColorStop(0.8, '#0f3a3a');
      base.addColorStop(1, '#0b2a30');
      g.fillStyle = base;
      g.fillRect(0, 0, 1280, 720);

      var rnd = mulberry(seed * 7919 + 13);
      BLOBS.forEach(function (b) {
        var grad = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]);
        grad.addColorStop(0, b[3]);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grad;
        g.fillRect(b[0] - b[2], b[1] - b[2], b[2] * 2, b[2] * 2);
      });

      // Slow cloud streaks: long thin translucent ellipses, seeded.
      g.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 26; i++) {
        var x = rnd() * 1280, y = rnd() * 720;
        var rx = 90 + rnd() * 220, ry = 10 + rnd() * 26;
        var warm = rnd() > 0.62;
        var col = warm ? 'rgba(210,160,80,0.05)' : 'rgba(90,160,160,0.05)';
        g.save();
        g.translate(x, y);
        g.rotate((rnd() - 0.5) * 0.7);
        g.fillStyle = col;
        g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }
      g.globalCompositeOperation = 'source-over';
      this._cache = c; this._seed = seed;
      ctx.drawImage(c, 0, 0);
    }
  };

  render.nebulaBackdrop = nebulaBackdrop;
})();
