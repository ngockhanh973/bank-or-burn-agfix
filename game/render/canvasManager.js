// BANK OR BURN — render/canvasManager.js
// Owns the single 1280x720 canvas, its 2d context, resize and clear.
// Every other render module receives the context from here; none of
// them creates a canvas of its own (worldTextureCache is the one
// exception, and it only makes small offscreen tiles).
(function () {
  var ROOT = (window.BOB = window.BOB || {});
  var render = (ROOT.render = ROOT.render || {});

  var W = 1280, H = 720;

  var canvasManager = {
    width: W,
    height: H,
    canvas: null,
    ctx: null,

    // Called once by boot. `canvas` may be an existing <canvas> element
    // or an id string. If nothing is passed we create one and append it
    // to document.body so the game still runs from a bare page.
    init: function (canvas) {
      var el = canvas || null;
      if (typeof el === 'string') el = document.getElementById(el);
      if (!el) {
        el = document.createElement('canvas');
        el.id = 'bob-canvas';
        document.body.appendChild(el);
      }
      this.canvas = el;
      this.resize(W, H);
      this.ctx = el.getContext('2d');
      return this.ctx;
    },

    // The game is fixed at 1280x720 (the shot size). Resize keeps the
    // backing store exactly that size and scales the element with CSS
    // so the picture never stretches on a wider/narrower window.
    resize: function (w, h) {
      w = w || W; h = h || H;
      this.width = w; this.height = h;
      if (this.canvas) {
        this.canvas.width = w;
        this.canvas.height = h;
        var scale = Math.min(window.innerWidth / w, window.innerHeight / h);
        if (scale > 0 && scale < 10) {
          this.canvas.style.width = Math.floor(w * scale) + 'px';
          this.canvas.style.height = Math.floor(h * scale) + 'px';
        }
      }
      return this;
    },

    // Fill the whole frame with the deep base colour before the nebula
    // paints over it. The nebula must never leave a black void.
    clear: function (ctx) {
      ctx = ctx || this.ctx;
      if (!ctx) return;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#0a1e26';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    },

    // Convenience: hand the composer a ready context.
    beginFrame: function () {
      this.clear(this.ctx);
      return this.ctx;
    }
  };

  render.canvasManager = canvasManager;
  ROOT.W = W; ROOT.H = H;
})();
