// BANK OR BURN — fog hazards
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// What each fog tier does to the ship, as a list the HUD / diagnostic can
// show. Tier 5 is the worst: severe drift, sensor static and hull strain
// — the price of the x2.0 find multiplier.
// State read: state.fogTier. State written: state.fogHazards {tier, active}.
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var HAZARDS = {
    1: [],
    2: [
      { id: 'low-visibility', label: 'VISIBILITY DOWN', severity: 1 }
    ],
    3: [
      { id: 'low-visibility', label: 'VISIBILITY DOWN', severity: 1 },
      { id: 'fog-drift', label: 'FOG DRIFT PULLS THE SHIP', severity: 2 }
    ],
    4: [
      { id: 'low-visibility', label: 'VISIBILITY DOWN', severity: 2 },
      { id: 'fog-drift', label: 'FOG DRIFT PULLS THE SHIP', severity: 2 },
      { id: 'sensor-static', label: 'SENSOR STATIC — SCAN SHORT', severity: 2 }
    ],
    5: [
      { id: 'low-visibility', label: 'VISIBILITY DOWN', severity: 3 },
      { id: 'fog-drift-severe', label: 'SEVERE DRIFT — HULL STRAIN', severity: 3 },
      { id: 'sensor-static', label: 'SENSOR STATIC — SCAN SHORT', severity: 3 },
      { id: 'hull-strain', label: 'HULL STRAIN IN THE LONG DARK', severity: 3 }
    ]
  };

  function clampTier(tier) {
    tier = Math.round(Number(tier) || 1);
    return tier < 1 ? 1 : (tier > 5 ? 5 : tier);
  }

  var fogHazards = {
    init: function (state) {
      if (!state) return;
      fogHazards.update(0, state);
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      var tier = clampTier(state.fogTier);
      state.fogHazards = {
        tier: tier,
        active: HAZARDS[tier].slice()
      };
    },

    hazardsFor: function (tier) {
      return HAZARDS[clampTier(tier)].slice();
    },

    active: function (state) {
      return (state.fogHazards && state.fogHazards.active) || [];
    },

    hasHazard: function (state, id) {
      var active = fogHazards.active(state);
      for (var i = 0; i < active.length; i++) {
        if (active[i].id === id) return true;
      }
      return false;
    },

    // Worst severity active right now (0 = none, 3 = tier-5 danger).
    maxSeverity: function (state) {
      var active = fogHazards.active(state);
      var max = 0;
      for (var i = 0; i < active.length; i++) {
        if (active[i].severity > max) max = active[i].severity;
      }
      return max;
    }
  };

  NS.fog = NS.fog || {};
  NS.fog.fogHazards = fogHazards;
})();
