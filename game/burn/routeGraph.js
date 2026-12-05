// BANK OR BURN — route graph
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// The 24 systems of the Fog-Shoal Nebula, with edges and jump bands.
// Positions are deterministic from the run seed (mulberry32). Layout is
// three rings around home (1600, 900): 8 near (fog tier 1-2), 8 mid
// (tier 2-3), 8 far (tier 4-5). The six beacon systems sit exactly on the
// beacon positions from beaconData when beacons are already in state.
// Merrow (named in the forecast) is a mid-ring system.
// State read: state.seed, state.beacons. State written: state.graph
// {systems [{id, name, x, y, fogTier, ring}], edges [{a, b, band, cost}]}.
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var SYSTEM_NAMES = [
    'Saltsplre', 'Velvetfall', 'Brinegate', 'Driftspire', 'Tidedeep', 'Sablelight',
    'Merrow', 'Tideglass', 'Hollow Star', 'Emberfall', 'Golden Drift', 'Pale Lantern',
    'Corinith', 'Malith', 'Kestrel-9', 'Duskline', 'Saltspire', 'Vellum Deep',
    'The Patient Eye', 'Bell Cracked', 'Spire Light', 'Fervent Mirror', 'Clear Axis', 'Honest Filament'
  ];
  var BEACON_SYSTEMS = ['Saltsplre', 'Velvetfall', 'Brinegate', 'Driftspire', 'Tidedeep', 'Sablelight'];
  // Foundation beacon world spots (gameState.makeBeacons) + their fog tiers.
  var BEACON_SPOTS = {
    Saltsplre: { x: 420, y: 900 }, Velvetfall: { x: 900, y: 420 },
    Brinegate: { x: 1600, y: 900 }, Driftspire: { x: 2100, y: 520 },
    Tidedeep: { x: 2500, y: 1150 }, Sablelight: { x: 2900, y: 700 }
  };
  var BEACON_FOG_TIER = { Saltsplre: 1, Velvetfall: 2, Brinegate: 3, Driftspire: 4, Tidedeep: 5, Sablelight: 1 };
  var CENTER_X = 1600;
  var CENTER_Y = 900;

  // Deterministic RNG from the run seed (mulberry32).
  function rngFor(seed) {
    var a = (Number(seed) || 1) >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function bandForDistance(d) {
    if (d < 300) return 'near';
    if (d < 700) return 'mid';
    return 'far';
  }

  var routeGraph = {
    SYSTEM_COUNT: 24,

    init: function (state) {
      if (!state) return;
      if (state.graph && Array.isArray(state.graph.systems) && state.graph.systems.length === 24) {
        return state;
      }
      var rand = rngFor(state.seed || 1);
      var beaconPos = {};
      if (Array.isArray(state.beacons)) {
        for (var b = 0; b < state.beacons.length; b++) {
          beaconPos[state.beacons[b].name] = { x: state.beacons[b].x, y: state.beacons[b].y };
        }
      }
      // Fallback when beacons are not in state yet: Foundation world spots.
      for (var bn in BEACON_SPOTS) {
        if (!beaconPos[bn]) beaconPos[bn] = BEACON_SPOTS[bn];
      }
      var systems = [];
      for (var i = 0; i < 24; i++) {
        var name = SYSTEM_NAMES[i];
        var ring = i < 8 ? 'near' : (i < 16 ? 'mid' : 'far');
        var rMin = ring === 'near' ? 300 : (ring === 'mid' ? 600 : 1000);
        var rMax = ring === 'near' ? 550 : (ring === 'mid' ? 950 : 1400);
        var angle = (i / 24) * Math.PI * 2 + rand() * 0.5;
        var r = rMin + rand() * (rMax - rMin);
        var x = CENTER_X + Math.cos(angle) * r;
        var y = CENTER_Y + Math.sin(angle) * r * 0.75;
        x = Math.max(60, Math.min(3140, x));
        y = Math.max(60, Math.min(1740, y));
        if (beaconPos[name]) {
          x = beaconPos[name].x;
          y = beaconPos[name].y;
        }
        var fogTier = ring === 'near' ? (rand() < 0.5 ? 1 : 2)
          : (ring === 'mid' ? (rand() < 0.5 ? 2 : 3) : (rand() < 0.5 ? 4 : 5));
        if (BEACON_FOG_TIER[name]) fogTier = BEACON_FOG_TIER[name];
        systems.push({ id: name, name: name, x: Math.round(x), y: Math.round(y), fogTier: fogTier, ring: ring });
      }
      // Edges: each system links to its two nearest neighbours.
      var edges = [];
      var seen = {};
      for (var s = 0; s < systems.length; s++) {
        var dists = [];
        for (var t = 0; t < systems.length; t++) {
          if (t === s) continue;
          dists.push({
            j: t,
            d: Math.hypot(systems[t].x - systems[s].x, systems[t].y - systems[s].y)
          });
        }
        dists.sort(function (p, q) { return p.d - q.d; });
        for (var k = 0; k < 2; k++) {
          var a = systems[s].id;
          var c = systems[dists[k].j].id;
          var key = a < c ? a + '|' + c : c + '|' + a;
          if (seen[key]) continue;
          seen[key] = true;
          var band = bandForDistance(dists[k].d);
          edges.push({ a: a, b: c, band: band, cost: band === 'near' ? 1 : (band === 'mid' ? 2 : 3) });
        }
      }
      state.graph = { systems: systems, edges: edges };
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      if (!state.graph) routeGraph.init(state);
    },

    systemById: function (state, id) {
      if (!state.graph) return null;
      for (var i = 0; i < state.graph.systems.length; i++) {
        if (state.graph.systems[i].id === id) return state.graph.systems[i];
      }
      return null;
    },

    nearestSystem: function (state, x, y) {
      if (!state.graph) return null;
      var best = null;
      var bestD = Infinity;
      for (var i = 0; i < state.graph.systems.length; i++) {
        var s = state.graph.systems[i];
        var d = Math.hypot(s.x - x, s.y - y);
        if (d < bestD) { bestD = d; best = s; }
      }
      return best;
    },

    edgeBetween: function (state, a, b) {
      if (!state.graph) return null;
      for (var i = 0; i < state.graph.edges.length; i++) {
        var e = state.graph.edges[i];
        if ((e.a === a && e.b === b) || (e.a === b && e.b === a)) return e;
      }
      return null;
    },

    isBeaconSystem: function (name) {
      return BEACON_SYSTEMS.indexOf(name) >= 0;
    }
  };

  NS.burn = NS.burn || {};
  NS.burn.routeGraph = routeGraph;
})();
