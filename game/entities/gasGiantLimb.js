// BANK OR BURN — entities/gasGiantLimb.js
// The planet body itself (state only + draw delegation). Brinegate:
// centre (1120, 220), radius 165, sage bands, gold rings tilted -15°.
// The actual painting lives in render.planetLimbRender; this entity
// owns the numbers so the shot setup and the renderer agree.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var E = (ROOT.entities = ROOT.entities || {});

  var gasGiantLimb = {
    init: function (state) {
      state.planet = { x: 1120, y: 220, r: 165, name: 'Brinegate', ringTilt: -15 };
      return state.planet;
    },

    update: function (dt, state) {
      // The giant is effectively fixed in the sky; only a slow
      // band shimmer phase advances, used by the renderer if needed.
      if (state.planet) state.planet.phase = ((state.planet.phase || 0) + dt * 0.05) % (Math.PI * 2);
    },

    draw: function (ctx, state) {
      if (ROOT.render && ROOT.render.planetLimbRender) ROOT.render.planetLimbRender.draw(ctx, state);
    }
  };

  E.gasGiantLimb = gasGiantLimb;
})();
