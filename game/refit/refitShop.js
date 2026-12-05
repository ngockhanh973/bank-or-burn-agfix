'use strict';
/* BANK OR BURN — refit shop.
   Buys a refit while docked: banked -= price, id joins installed, emits
   'refit' with {id, price}. Refuses when not docked, already owned, not
   the next tier in its line, or banked is short. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function emit(state, name, payload) {
    if (BOB.events && BOB.events.emit) BOB.events.emit(name, payload);
    if (!state.eventLog) state.eventLog = [];
    state.eventLog.push({ name: name, payload: payload });
  }
  function buy(state, id) {
    var cat = BOB.refitCatalog;
    if (!cat) return { ok: false, why: 'catalog missing' };
    var refit = cat.byId(id);
    if (!refit) return { ok: false, why: 'unknown refit ' + id };
    if (!state.docked) return { ok: false, why: 'must be docked at a beacon to buy refits' };
    var installed = state.refitsInstalled || (state.refitsInstalled = []);
    if (installed.indexOf(id) >= 0) return { ok: false, why: 'already installed' };
    var expected = cat.nextTier(refit.line, installed);
    if (!expected || expected.id !== id) {
      return { ok: false, why: 'buy ' + (expected ? expected.id : 'nothing') + ' first in the ' + refit.line + ' line' };
    }
    if ((state.banked || 0) < refit.price) {
      return { ok: false, why: 'need ' + refit.price + ' banked, have ' + (state.banked || 0) };
    }
    state.banked -= refit.price;
    installed.push(id);
    state.refits = installed;
    if (BOB.refitEffects) BOB.refitEffects.applyToShip(state);
    if (BOB.refitHistory) BOB.refitHistory.record(state, { id: id, price: refit.price });
    emit(state, 'refit', { id: id, price: refit.price, line: refit.line, tier: refit.tier });
    return { ok: true, id: id, price: refit.price, bankedLeft: state.banked };
  }
  function shopList(state) {
    var cat = BOB.refitCatalog;
    if (!cat) return [];
    var installed = state.refitsInstalled || [];
    return cat.list.map(function (r) {
      var owned = installed.indexOf(r.id) >= 0;
      var next = cat.nextTier(r.line, installed);
      return { id: r.id, name: r.name, line: r.line, tier: r.tier, price: r.price,
        desc: r.desc, owned: owned, buyable: !!next && next.id === r.id && (state.banked || 0) >= r.price && !!state.docked };
    });
  }
  BOB.refitShop = {
    buy: buy, shopList: shopList,
    init: function (state) { if (!state.refitsInstalled) state.refitsInstalled = []; return state; },
    update: function (dt, state) { return state; }
  };
})();
