'use strict';
/* BANK OR BURN — refit effects.
   Turns installed refits into live multipliers on thrust, tank, scan, drift.
   Engine +15/30/50% thrust, Tank +20/40/60 oil, Scanner +25/50/100% radius,
   Hull -20/40/60% fog drift. Reads only state.refitsInstalled. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function installedEffects(state) {
    var installed = (state && state.refitsInstalled) || [];
    var cat = BOB.refitCatalog;
    var out = { thrustMul: 1, oilBonus: 0, scanMul: 1, driftMul: 1 };
    installed.forEach(function (id) {
      var refit = cat ? cat.byId(id) : null;
      if (!refit) return;
      if (refit.line === 'engine') out.thrustMul += refit.effect / 100;
      if (refit.line === 'tank') out.oilBonus += refit.effect;
      if (refit.line === 'scanner') out.scanMul += refit.effect / 100;
      if (refit.line === 'hull') out.driftMul += refit.effect / 100;
    });
    out.oilMax = 100 + out.oilBonus;
    if (out.driftMul < 0.1) out.driftMul = 0.1;
    return out;
  }
  function applyToShip(state) {
    var fx = installedEffects(state);
    state.refitEffects = fx;
    state.oilMax = fx.oilMax;
    if (state.oil > fx.oilMax) state.oil = fx.oilMax;
    return fx;
  }
  BOB.refitEffects = {
    installedEffects: installedEffects, applyToShip: applyToShip,
    thrustMul: function (state) { return installedEffects(state).thrustMul; },
    oilMax: function (state) { return installedEffects(state).oilMax; },
    scanMul: function (state) { return installedEffects(state).scanMul; },
    driftMul: function (state) { return installedEffects(state).driftMul; },
    init: function (state) { applyToShip(state); return state; },
    update: function (dt, state) { applyToShip(state); return state; }
  };
})();
