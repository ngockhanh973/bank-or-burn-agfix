'use strict';
/* BANK OR BURN — refit catalog.
   The 12 refits: 4 lines x 3 tiers. Prices 60 / 150 / 300 banked charts.
   Written fresh from ARCHITECTURE.md. No code copied from any earlier build. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var PRICES = [60, 150, 300];
  var LINES = {
    engine: { line: 'engine', label: 'Engine', unit: 'thrust',
      effects: [15, 30, 50], desc: 'Thrust efficiency' },
    tank: { line: 'tank', label: 'Tank', unit: 'oil',
      effects: [20, 40, 60], desc: 'Oil capacity' },
    scanner: { line: 'scanner', label: 'Scanner', unit: 'find radius',
      effects: [25, 50, 100], desc: 'Find radius' },
    hull: { line: 'hull', label: 'Hull', unit: 'fog drift',
      effects: [-20, -40, -60], desc: 'Fog drift' }
  };
  function buildCatalog() {
    var list = [];
    Object.keys(LINES).forEach(function (key) {
      var def = LINES[key];
      for (var tier = 1; tier <= 3; tier++) {
        var effect = def.effects[tier - 1];
        var sign = effect >= 0 ? '+' : '';
        list.push({
          id: def.line + '-t' + tier,
          line: def.line, label: def.label, tier: tier,
          price: PRICES[tier - 1], effect: effect, unit: def.unit,
          name: def.label + ' Mk ' + tier,
          desc: def.desc + ' ' + sign + effect + '%'
        });
      }
    });
    return list;
  }
  var catalog = buildCatalog();
  function byId(id) {
    for (var i = 0; i < catalog.length; i++) if (catalog[i].id === id) return catalog[i];
    return null;
  }
  function byLine(line) {
    return catalog.filter(function (r) { return r.line === line; });
  }
  function nextTier(line, installed) {
    var owned = installed.filter(function (id) { return id.indexOf(line + '-t') === 0; }).length;
    if (owned >= 3) return null;
    return byId(line + '-t' + (owned + 1));
  }
  function affordable(state) {
    var banked = (state && state.banked) || 0;
    var installed = (state && state.refitsInstalled) || [];
    return catalog.filter(function (r) {
      return installed.indexOf(r.id) < 0 && r.price <= banked;
    });
  }
  BOB.refitCatalog = {
    list: catalog, byId: byId, byLine: byLine, nextTier: nextTier,
    affordable: affordable, prices: PRICES.slice(),
    init: function (state) {
      state.refitCatalogReady = true;
      if (!state.refitsInstalled) state.refitsInstalled = [];
      if (!state.refits) state.refits = state.refitsInstalled;
      return state;
    },
    update: function (dt, state) { return state; }
  };
})();
