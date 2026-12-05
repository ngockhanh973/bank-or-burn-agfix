'use strict';
/* BANK OR BURN — refit visuals.
   Vector icon specs for each refit line (no emoji, no images): a shape,
   a stroke colour and a tier mark the renderer draws. Data only — the
   render module draws from these specs. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var SPECS = {
    engine: { shape: 'flame', color: '#F5B942', detail: 'three chevrons, plume tail' },
    tank: { shape: 'droplet', color: '#4FB3A9', detail: 'rounded tank, fill level by tier' },
    scanner: { shape: 'rings', color: '#7FD4C1', detail: 'concentric arcs, dot at centre' },
    hull: { shape: 'shield', color: '#E4572E', detail: 'hex plate, rivet dots by tier' }
  };
  function specFor(id) {
    var cat = BOB.refitCatalog;
    var refit = cat ? cat.byId(id) : null;
    if (!refit) return null;
    var base = SPECS[refit.line] || SPECS.engine;
    return { id: id, line: refit.line, tier: refit.tier, shape: base.shape,
      color: base.color, detail: base.detail, pips: refit.tier, maxPips: 3 };
  }
  function iconForLine(line, tier) {
    var base = SPECS[line] || SPECS.engine;
    return { line: line, tier: tier || 1, shape: base.shape, color: base.color,
      detail: base.detail, pips: tier || 1, maxPips: 3 };
  }
  BOB.refitVisuals = {
    specFor: specFor, iconForLine: iconForLine, specs: SPECS,
    init: function (state) { return state; },
    update: function (dt, state) { return state; }
  };
})();
