// BANK OR BURN — entities/worldTextureCache.js
// Caches each world's painted texture on a small offscreen canvas so
// the renderer draws an image per frame instead of re-painting bands,
// cracks, waves, crystals and craters 60 times a second. Keyed by
// type + radius + seed. Textures are painted once, deterministically.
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

  var worldTextureCache = {
    _map: {},

    get: function (type, r, seed) {
      var key = type + '|' + r + '|' + seed;
      if (!this._map[key]) this._map[key] = this._paint(type, r, seed || 1);
      return this._map[key];
    },

    clear: function () { this._map = {}; },

    _paint: function (type, r, seed) {
      var size = Math.ceil(r * 2 + 8);
      var c = document.createElement('canvas');
      c.width = size; c.height = size;
      var g = c.getContext('2d');
      var cx = size / 2, cy = size / 2;
      var rnd = mulberry(seed * 911 + type.length * 37);
      var arch = E.worldArchetypes ? E.worldArchetypes.get(type) : null;
      var base = (arch && arch.base) || ['#8a8578', '#6e6a5e'];

      g.save();
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
      // Base disc with a light-from-upper-left shade.
      var grad = g.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
      grad.addColorStop(0, base[base.length - 1] || base[0]);
      grad.addColorStop(0.55, base[0]);
      grad.addColorStop(1, base[1] || base[0]);
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);

      if (type === 'ringed') {
        for (var b = 0; b < 8; b++) {
          g.fillStyle = base[b % base.length];
          g.globalAlpha = 0.85;
          g.fillRect(0, cy - r + b * (r * 2 / 8), size, r * 2 / 8);
        }
        g.globalAlpha = 1;
      } else if (type === 'lava') {
        g.strokeStyle = '#ff7a2e';
        g.shadowColor = '#ff5a1a'; g.shadowBlur = 8;
        for (var i = 0; i < 9; i++) {
          g.lineWidth = 1.5 + rnd() * 2;
          g.beginPath();
          var x0 = cx + (rnd() - 0.5) * r * 1.6, y0 = cy + (rnd() - 0.5) * r * 1.6;
          g.moveTo(x0, y0);
          g.lineTo(x0 + (rnd() - 0.5) * 40, y0 + (rnd() - 0.5) * 40);
          g.lineTo(x0 + (rnd() - 0.5) * 70, y0 + (rnd() - 0.5) * 70);
          g.stroke();
        }
        g.shadowBlur = 0;
      } else if (type === 'ocean') {
        g.strokeStyle = 'rgba(200,235,235,0.55)';
        for (var w = 0; w < 7; w++) {
          g.lineWidth = 1.5;
          var wy = cy - r + (w + 0.5) * (r * 2 / 7);
          g.beginPath();
          g.moveTo(cx - r, wy);
          for (var x = -r; x <= r; x += 14) {
            g.lineTo(cx + x, wy + Math.sin(x * 0.09 + w * 1.3) * 4);
          }
          g.stroke();
        }
      } else if (type === 'ice') {
        g.fillStyle = 'rgba(255,255,255,0.9)';
        for (var k = 0; k < 8; k++) {
          var ix = cx + (rnd() - 0.5) * r * 1.4, iy = cy + (rnd() - 0.5) * r * 1.4;
          var s = 4 + rnd() * 9;
          g.beginPath();
          g.moveTo(ix, iy - s); g.lineTo(ix + s * 0.6, iy); g.lineTo(ix, iy + s); g.lineTo(ix - s * 0.6, iy);
          g.closePath(); g.fill();
        }
        g.strokeStyle = 'rgba(120,160,180,0.5)';
        for (var v = 0; v < 5; v++) {
          g.beginPath();
          g.moveTo(cx + (rnd() - 0.5) * r, cy + (rnd() - 0.5) * r);
          g.lineTo(cx + (rnd() - 0.5) * r, cy + (rnd() - 0.5) * r);
          g.stroke();
        }
      } else { // dead moon: countable craters
        for (var cr = 0; cr < 11; cr++) {
          var px = cx + (rnd() - 0.5) * r * 1.5, py = cy + (rnd() - 0.5) * r * 1.5;
          var pr = 2 + rnd() * 6;
          g.fillStyle = 'rgba(40,36,28,0.55)';
          g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
          g.strokeStyle = 'rgba(220,210,190,0.35)';
          g.lineWidth = 1;
          g.beginPath(); g.arc(px, py, pr, Math.PI * 0.9, Math.PI * 1.7); g.stroke();
        }
      }
      // Terminator shade: dark on the lower-right limb.
      var shade = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      shade.addColorStop(0.55, 'rgba(0,0,0,0)');
      shade.addColorStop(1, 'rgba(5,15,20,0.45)');
      g.fillStyle = shade;
      g.fillRect(0, 0, size, size);
      g.restore();
      return c;
    }
  };

  E.worldTextureCache = worldTextureCache;
  // The renderer looks for it under render.* too.
  var R = (ROOT.render = ROOT.render || {});
  R.worldTextureCache = worldTextureCache;
})();
