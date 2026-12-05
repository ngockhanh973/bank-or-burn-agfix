// BANK OR BURN — entities/glintEntity.js
// Glint in the world: position, kind, value, collected flag.
// Kinds and base values (ARCH, audited): Glint 9, Cache 18, Relic 32,
// Wonder 52 — before chain x fog. Value shown is always
// base x chain x fog tier, computed live from state.
// Cache 18 x chain 6 x fog 1.75 = +189 (never +252).
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var E = (ROOT.entities = ROOT.entities || {});

  var BASE = { glint: 9, cache: 18, relic: 32, wonder: 52 };
  var FOG_MULT = [0, 1.0, 1.25, 1.5, 1.75, 2.0];

  var glintEntity = {
    init: function (state) {
      // Reference thesis state: two caches visible, each +189
      // (the reference next-find value, kept verbatim).
      state.glints = [
        { x: 700, y: 330, kind: 'cache', value: 189, lit: true, collected: false },
        { x: 880, y: 250, kind: 'cache', value: 189, lit: true, collected: false },
        { x: 420, y: 520, kind: 'glint', value: 68, lit: false, collected: false },
        { x: 1080, y: 150, kind: 'relic', value: 240, lit: false, collected: false }
      ];
      return state.glints;
    },

    valueFor: function (state, kind) {
      var chain = (state && state.chain) || 1;
      var tier = (state && state.fogTier) || 1;
      return Math.round((BASE[kind] || 9) * chain * (FOG_MULT[tier] || 1));
    },

    // Called by the collector on contact: returns the value, marks
    // collected, and emits the find event.
    collect: function (state, g) {
      if (g.collected) return 0;
      g.collected = true;
      var v = this.valueFor(state, g.kind);
      if (ROOT.events && ROOT.events.emit) {
        ROOT.events.emit('find', {
          kind: g.kind, base: BASE[g.kind] || 9,
          chain: state.chain, fog: state.fogTier, value: v
        });
      }
      return v;
    },

    update: function (dt, state) {
      var ship = state.ship;
      if (!ship) return;
      (state.glints || []).forEach(function (g) {
        if (g.collected) return;
        var d = Math.hypot(g.x - ship.x, g.y - ship.y);
        g.lit = d < 420; // scan radius lights nearby glints
        if (d < 34) glintEntity.collect(state, g);
      });
    },

    draw: function (ctx, state) {
      if (ROOT.render && ROOT.render.glintRender) ROOT.render.glintRender.draw(ctx, state);
    }
  };

  E.glintEntity = glintEntity;
})();
