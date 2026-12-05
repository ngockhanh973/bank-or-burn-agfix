'use strict';
/* BANK OR BURN — world datasheets.
   One line of flavor + one real number per world (24 systems). The
   number is the system's fog tier or its site count — never invented
   flavor numbers. Render reads these for the star chart. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var FLAVOR = {
    Merrow: 'Home water. The lamps here never go out first.',
    Brinegate: 'A ringed giant guards the gate. Salt in the wind.',
    Saltsplre: 'White spires, dead quiet. Charts here are clean.',
    Velvetfall: 'Fog pours off the cliffs like slow water.',
    Driftspire: 'A tower with no owner, still lit.',
    Tidedeep: 'The tide never left. It just learned to wait.',
    Sablelight: 'The last lamp on the rim. Mind the dark past it.',
    'Hollow Star': 'A dead star, +85 charts at chain x7 to the first runner.',
    Emberfall: 'Crust 61% molten. Do not linger on the dark side.',
    Tideglass: 'Seas like glass, storms like hammers.',
    'Golden Drift': 'Gold dust in the upper air. Worth the burn.',
    'Coral Reach': 'Reefs of coral stone, 41 craters on the near face.',
    'Lantern Wake': 'Every runner leaves a little light behind.',
    'Pale Shoal': 'Shallow fog. Good hunting for a first chain.',
    Stormglass: 'Lightning in a bottle, and the bottle is the sky.',
    'Quiet Anchorage': 'No signal, no trouble. Bank here in peace.',
    'The Long Buoy': 'It has marked this lane for nine hundred years.',
    'Cinder Span': 'Ash bridges between dead rocks.',
    Saltmarket: 'Traders once. Now only their caches remain.',
    Fogbell: 'A bell that rings when the fog moves. It rings often.',
    'Widow Light': 'One lamp, one keeper, long gone.',
    'The Patient Eye': 'A storm that has watched the same spot for nine hundred years.',
    'Kestrel Shelf': 'Flat stone, fast wind, fat caches.',
    'Last Lamp': 'Past this, there is only the Long Dark.'
  };
  function datasheet(system) {
    return {
      systemId: system.id, name: system.name,
      flavor: FLAVOR[system.name] || 'Uncharted water. Bring a lamp.',
      number: 'Fog tier ' + system.fogTier + ' · 4 sites',
      fogTier: system.fogTier, sites: 4
    };
  }
  function all() {
    var systems = BOB.systemsCatalog ? BOB.systemsCatalog.list : [];
    return systems.map(datasheet);
  }
  BOB.worldDatasheets = {
    datasheet: datasheet, all: all,
    init: function (state) { state.datasheets = all(); return state; },
    update: function (dt, state) { return state; }
  };
})();
