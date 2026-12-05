'use strict';
/* BANK OR BURN — systems catalog.
   24 systems on the star chart, each with a fog tier (1-5) and a chart
   position. Fog deepens outward: home systems are tier 1-2, the rim is
   tier 4-5. Positions are fixed, deterministic, seed-independent. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var NAMES = [
    'Merrow', 'Brinegate', 'Saltsplre', 'Velvetfall', 'Driftspire',
    'Tidedeep', 'Sablelight', 'Hollow Star', 'Emberfall', 'Tideglass',
    'Golden Drift', 'Coral Reach', 'Lantern Wake', 'Pale Shoal',
    'Stormglass', 'Quiet Anchorage', 'The Long Buoy', 'Cinder Span',
    'Saltmarket', 'Fogbell', 'Widow Light', 'The Patient Eye',
    'Kestrel Shelf', 'Last Lamp'
  ];
  var SYSTEMS = NAMES.map(function (name, i) {
    var ring = Math.floor(i / 6); // 0 home .. 3 rim
    var angle = (i % 6) / 6 * Math.PI * 2 + ring * 0.5;
    var radius = 180 + ring * 160;
    return {
      id: 'sys-' + (i + 1), index: i + 1, name: name,
      fogTier: Math.min(5, 1 + ring + (i % 3 === 0 ? 1 : 0)),
      x: Math.round(640 + Math.cos(angle) * radius),
      y: Math.round(360 + Math.sin(angle) * radius * 0.7),
      ring: ring
    };
  });
  function byId(id) {
    for (var i = 0; i < SYSTEMS.length; i++) if (SYSTEMS[i].id === id) return SYSTEMS[i];
    return null;
  }
  function byName(name) {
    for (var i = 0; i < SYSTEMS.length; i++) if (SYSTEMS[i].name === name) return SYSTEMS[i];
    return null;
  }
  function byFogTier(tier) { return SYSTEMS.filter(function (s) { return s.fogTier === tier; }); }
  BOB.systemsCatalog = {
    list: SYSTEMS, byId: byId, byName: byName, byFogTier: byFogTier, count: SYSTEMS.length,
    init: function (state) { state.systems = SYSTEMS; return state; },
    update: function (dt, state) { return state; }
  };
})();
