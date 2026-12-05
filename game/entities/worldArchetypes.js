// BANK OR BURN — entities/worldArchetypes.js
// The five world types, each with its own drawing parameters so no
// two worlds look alike: ringed giant, lava, ocean, ice, dead moon.
// Each entry carries its palette, feature counts and a one-line
// datasheet (flavour + one real number) for the discovery log.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var E = (ROOT.entities = ROOT.entities || {});

  var ARCHETYPES = {
    ringed: {
      type: 'ringed',
      base: ['#a6b594', '#c2cdb0', '#93a67f', '#b3bfa0'],
      ring: true, ringTilt: -15,
      features: { bands: 8, storms: 1 },
      datasheet: 'A storm that has watched the same spot for nine hundred years.',
      stat: 'wind 412 km/h'
    },
    lava: {
      type: 'lava',
      base: ['#3a1a12', '#5a2418', '#2a120c'],
      crackColour: '#ff7a2e', crackCount: 9, glow: 0.9,
      features: { cracks: 9, vents: 4 },
      datasheet: 'Crust 61% molten — the ground itself is on fire.',
      stat: 'crust 61% molten'
    },
    ocean: {
      type: 'ocean',
      base: ['#123a4a', '#1a5a6a', '#0e2e3e'],
      waveColour: 'rgba(200,235,235,0.55)', waveCount: 7,
      features: { waves: 7, currents: 3 },
      datasheet: 'Tideglass seas, calm on top and hungry underneath.',
      stat: 'tide 14 m'
    },
    ice: {
      type: 'ice',
      base: ['#cfe0e8', '#a8c4d4', '#e8f2f6'],
      crystalColour: '#ffffff', crystalCount: 8,
      features: { crystals: 8, crevasses: 5 },
      datasheet: 'Merrow ice — clear enough to see the dead cities below.',
      stat: 'ice 2.1 km thick'
    },
    dead: {
      type: 'dead',
      base: ['#8a8578', '#6e6a5e', '#a39d8c'],
      craterColour: 'rgba(40,36,28,0.55)', craterCount: 11,
      features: { craters: 11 },
      datasheet: 'The Hollow Moon — 41 craters, no atmosphere, no mercy.',
      stat: '41 craters'
    }
  };

  var worldArchetypes = {
    all: ARCHETYPES,

    get: function (type) {
      return ARCHETYPES[type] || ARCHETYPES.dead;
    },

    // Build the 4 mid-field worlds for the thesis shot plus the giant
    // (the giant itself lives in state.planet / gasGiantLimb).
    defaultWorlds: function (seed) {
      seed = seed || 1;
      return [
        { type: 'lava', x: 210, y: 540, r: 46, name: 'Emberfall', seed: seed + 1 },
        { type: 'ocean', x: 950, y: 560, r: 52, name: 'Tideglass', seed: seed + 2 },
        { type: 'ice', x: 1180, y: 470, r: 40, name: 'Merrow', seed: seed + 3 },
        { type: 'dead', x: 350, y: 130, r: 36, name: 'Hollow Moon', seed: seed + 4 },
        { type: 'ringed', x: 700, y: 110, r: 30, name: 'Golden Drift', seed: seed + 5 }
      ];
    },

    init: function (state) {
      state.worlds = this.defaultWorlds(state.seed || 1);
      return state.worlds;
    },

    update: function (dt, state) {
      // Worlds are static bodies; nothing moves per frame. Kept for
      // the fixed update(dt, state) convention.
      return state.worlds;
    }
  };

  E.worldArchetypes = worldArchetypes;
})();
