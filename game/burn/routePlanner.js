// BANK OR BURN — route planner
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Three real routes to the target, each with a cost badge: burn (charts),
// oil, sols, fog tier, next find value. All numbers are computed from the
// graph distance, the current chain and the fog tier — never hard-coded.
// Calibration (thrust ~60 px/s, 1 oil/s): a 700 px leg costs ~12 oil and
// ~0.3 sol on the near lane, matching the reference route card.
// Find bases are the AUDITED ones (Glint 9 / Cache 18 / Relic 32 /
// Wonder 52); each route hunts a DIFFERENT kind, so its next find is
// base(kind) x chain x fog — never one shared Cache base:
//   A Driftspire Cache 18, B Tidedeep Relic 32, C Sablelight Wonder 52.
// At the decision shot (chain x6, fog T5 x2.00) that gives exactly
// 216 / 384 / 624, the numbers the route cards show.
// State read: state.ship, state.chain, state.fogTier, state.graph,
// state.routeTarget, state.takenSites. State written: state.routes [A, B, C], state.route.
// Never rebuilds in shot modes: the decision shot uses the frozen
// reference routes from gameState.makeRoutes().
// A route whose target a rival has taken — or the fog has swallowed
// (state.takenSites, Fix 1 / Fix 3-4) — is flagged taken/blocked with
// label 'SITE TAKEN' ('SITE LOST' for fog) and nextFind 0 — offered
// flagged, never as a normal route; select() refuses it.
// Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var PX_PER_OIL = 60;    // thrust speed px/s at 1 oil/s
  var PX_PER_SOL = 2400;  // px covered per sol at cruise
  var FOG_MULTIPLIERS = [1.0, 1.25, 1.5, 1.75, 2.0];
  var KIND_BASES = { Cache: 18, Relic: 32, Wonder: 52 }; // audited bases
  var ROUTE_KINDS = { A: 'Cache', B: 'Relic', C: 'Wonder' };

  function fogMult(tier) {
    tier = Math.round(Number(tier) || 1);
    if (tier < 1) tier = 1;
    if (tier > 5) tier = 5;
    return FOG_MULTIPLIERS[tier - 1];
  }
  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  // Canonical site key, shared with rivalState: the frozen routes name
  // the target 'Sablelight Verge' while the taken key is 'Sablelight'.
  function canonName(name) {
    if (NS.rivalState && NS.rivalState.canonName) return NS.rivalState.canonName(name);
    return String(name == null ? '' : name).replace(/ (Verge|Haven)$/, '');
  }

  function takenEntry(state, targetId) {
    var taken = (state && state.takenSites) || {};
    if (!targetId) return null;
    return taken[canonName(targetId)] || null;
  }

  // Flag every route whose target a rival has taken (or the fog has
  // swallowed). The card renders label + nextFind with no edit
  // (routeCardsUi): the title becomes 'ROUTE A — SITE TAKEN' and the
  // find reads ~+0, because the rival stripped the site — or
  // 'ROUTE A — SITE LOST' when the fog swallowed it (entry.fog). The
  // original lane name is kept in `lane`, the full warning in
  // `warning` ('SITE TAKEN — REROUTE' / 'SWALLOWED BY FOG — REROUTE'),
  // and select() refuses a flagged route — it is offered flagged, never
  // as a normal route. Untaken targets pass through untouched, so the
  // audited 216/384/624 numbers never change.
  function flagTakenRoutes(state, routes) {
    if (!Array.isArray(routes)) return routes;
    for (var i = 0; i < routes.length; i++) {
      var r = routes[i];
      if (!r || r.taken) continue;
      var entry = takenEntry(state, r.target);
      if (!entry) continue;
      if (!r.lane) r.lane = r.label || r.name || '';
      r.taken = true;
      r.blocked = true;
      r.takenBy = entry.byName || entry.by;
      r.takenSol = entry.sol;
      // Fix 3-4: a fog-swallowed target is flagged EXACTLY like a
      // rival-taken one (taken/blocked, nextFind 0, select() refuses) —
      // only the words differ, so the card never confuses the two
      // causes: 'SITE LOST' / 'SWALLOWED BY FOG — REROUTE' vs
      // 'SITE TAKEN' / 'SITE TAKEN — REROUTE'.
      if (entry.fog) {
        r.fogLost = true;
        r.label = 'SITE LOST';
        r.warning = 'SWALLOWED BY FOG — REROUTE';
      } else {
        r.label = 'SITE TAKEN';
        r.warning = 'SITE TAKEN — REROUTE';
      }
      r.nextFind = 0;
    }
    return routes;
  }

  var routePlanner = {
    init: function (state) {
      if (!state) return;
      if (!Array.isArray(state.routes)) state.routes = [];
      return state;
    },

    update: function (dt, state) {
      if (!state || !state.routeTarget || state.mode !== 'play') return;
      // Rebuild only when the target or the ship moved enough to matter.
      var target = routePlanner.targetSystem(state);
      if (!target) return;
      var key = target.id + ':' + Math.round((state.ship && state.ship.x) || 0) +
        ':' + Math.round((state.ship && state.ship.y) || 0) + ':' + (state.chain || 1);
      if (state._routesKey === key) return;
      state._routesKey = key;
      state.routes = routePlanner.buildRoutes(state, target);
      if (!state.route) state.route = state.routes[0];
    },

    targetSystem: function (state) {
      if (!state.graph || !Array.isArray(state.graph.systems)) return null;
      var id = state.routeTarget;
      if (typeof id === 'object' && id !== null) return id;
      for (var i = 0; i < state.graph.systems.length; i++) {
        if (state.graph.systems[i].id === id) return state.graph.systems[i];
      }
      return null;
    },

    // The three routes to the target. A = near lane (low burn, most oil),
    // B = mid drift (less oil, slower), C = far burn (fast, deep fog, best find).
    buildRoutes: function (state, target) {
      var sx = (state.ship && state.ship.x) || 0;
      var sy = (state.ship && state.ship.y) || 0;
      var dist = Math.hypot((target.x || 0) - sx, (target.y || 0) - sy);
      var chain = Math.round(state.chain || 1);
      chain = chain < 1 ? 1 : (chain > 8 ? 8 : chain);
      var baseTier = Math.round(target.fogTier || state.fogTier || 1);

      function nextFindAt(kind, tier) {
        return Math.round((KIND_BASES[kind] || 18) * chain * fogMult(tier));
      }
      function route(id, label, burn, oilMul, solMul, fogTier) {
        var tier = fogTier < 1 ? 1 : (fogTier > 5 ? 5 : fogTier);
        var kind = ROUTE_KINDS[id] || 'Cache';
        return {
          id: id,
          label: label,
          target: target.id,
          burn: burn,
          oil: Math.max(1, Math.ceil((dist / PX_PER_OIL) * oilMul)),
          sols: round1((dist / PX_PER_SOL) * solMul),
          fogTier: tier,
          kind: kind,
          nextFind: nextFindAt(kind, tier),
          distancePx: Math.round(dist)
        };
      }

      return flagTakenRoutes(state, [
        route('A', 'NEAR LANE', 1, 1.0, 1.0, baseTier),
        route('B', 'MID DRIFT', 2, 0.65, 2.0, Math.min(5, baseTier + 1)),
        route('C', 'FAR BURN', 3, 0.4, 0.66, Math.min(5, baseTier + 2))
      ]);
    },

    // Flag the taken routes already on state (the live frozen trio):
    // called by rivalAi at claim time, because the planner's update()
    // is not wired into the loop. Returns state.routes.
    markTakenRoutes: function (state) {
      if (!state || !Array.isArray(state.routes)) return state ? state.routes : null;
      return flagTakenRoutes(state, state.routes);
    },

    // Pick one of the three routes as the active route. A taken route
    // is not selectable: the player must reroute to a free system.
    select: function (state, routeId) {
      if (!Array.isArray(state.routes)) return null;
      for (var i = 0; i < state.routes.length; i++) {
        if (state.routes[i].id === routeId) {
          if (state.routes[i].blocked || state.routes[i].taken) return null;
          state.route = state.routes[i];
          return state.route;
        }
      }
      return null;
    },

    cheapestBurn: function (state) {
      if (!Array.isArray(state.routes) || !state.routes.length) return null;
      var best = state.routes[0];
      for (var i = 1; i < state.routes.length; i++) {
        if (state.routes[i].burn < best.burn) best = state.routes[i];
      }
      return best;
    }
  };

  NS.burn = NS.burn || {};
  NS.burn.routePlanner = routePlanner;
})();
