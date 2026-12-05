// BANK OR BURN — burn executor
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Performs a jump: burns 1/2/3 charts out of the unbanked hold, moves the
// ship to the target system, and fires the jump event (the ledger listens
// to it). A jump is requested through state.jumpRequested {routeId} —
// set by the UI / course plotter — and consumed here, so no logic module
// ever calls another one directly.
// State read/written: state.ship, state.hold, state.route, state.routes,
// state.jumpRequested, state.jumpFlash, state.dockedAt, state.log.
// Events emitted: jump {from, to, band, burned}.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var BAND_COSTS = { near: 1, mid: 2, far: 3 };

  function bus() {
    // Canonical bus is BOB.core.events (Foundation events.js); fall back
    // to BOB.events so a module still works standalone in a test harness.
    return (NS.core && NS.core.events) || NS.events || null;
  }
  function emit(name, payload) {
    var b = bus();
    if (b) b.emit(name, payload);
  }
  function log(state, text) {
    // Discovery-log lines are plain strings, newest first, cap 5
    // (Foundation loop.js convention).
    if (!Array.isArray(state.log)) state.log = [];
    state.log.unshift('S' + (state.sol || 1) + ' ' + text);
    if (state.log.length > 5) state.log.length = 5;
  }

  var burnExecutor = {
    init: function (state) {
      if (!state) return;
      if (!state.ship) state.ship = { x: 640, y: 360, heading: 0, vx: 0, vy: 0 };
      return state;
    },

    update: function (dt, state) {
      if (!state || !state.jumpRequested) return;
      var req = state.jumpRequested;
      state.jumpRequested = null;
      burnExecutor.execute(state, req);
    },

    // Execute a jump. req = {routeId} or {target, band, burn}.
    // Returns {ok, burned, reason}.
    execute: function (state, req) {
      if (!state || !req) return { ok: false, burned: 0, reason: 'no-request' };
      if (state.dockedAt) {
        return { ok: false, burned: 0, reason: 'docked-cast-off-first' };
      }
      var route = null;
      if (req.routeId && Array.isArray(state.routes)) {
        for (var i = 0; i < state.routes.length; i++) {
          if (state.routes[i].id === req.routeId) route = state.routes[i];
        }
      }
      if (!route && state.route) route = state.route;
      var target = null;
      if (route && route.target && state.graph && Array.isArray(state.graph.systems)) {
        // Reference routes name the target 'Sablelight Verge'; the system
        // id is 'Sablelight' (loop.js strips ' Verge' the same way).
        var targetId = (route.target || '').replace(' Verge', '');
        for (var j = 0; j < state.graph.systems.length; j++) {
          if (state.graph.systems[j].id === targetId) target = state.graph.systems[j];
        }
      }
      if (!target && req.target) target = req.target;
      if (!target) return { ok: false, burned: 0, reason: 'no-target' };

      var burn = (route && route.burn) || req.burn ||
        BAND_COSTS[req.band] || 1;
      var hold = (state.hold && state.hold.charts) || 0;
      if (hold < burn) {
        return { ok: false, burned: 0, reason: 'insufficient-hold', hold: hold, burn: burn };
      }

      var from = burnExecutor.currentSystem(state);
      // Diagnostic counter (Fix: live jumps/oil): capture the oil the
      // run has BEFORE this jump's burn / thrust spend — recordJump
      // below is called with this value, never the post-spend oil.
      var oilBeforeJump = (typeof state.oil === 'number') ? state.oil : 0;
      state.hold.charts = hold - burn;
      // A jump also spends the route's oil (loop.js jumpToRoute).
      if (route && route.oil) state.oil = Math.max(0, (state.oil || 0) - route.oil);
      var fromX = state.ship.x;
      var fromY = state.ship.y;
      // Arrive offset from the target, as the loop does (target - 200, -100).
      state.ship.x = (target.x || 0) - 200;
      state.ship.y = (target.y || 0) - 100;
      state.ship.vx = 0;
      state.ship.vy = 0;
      state.routeTarget = target.id;
      state.jumpFlash = { active: true, t: 0, duration: 0.6, fromX: fromX, fromY: fromY, toX: state.ship.x, toY: state.ship.y };
      log(state, 'JUMP BURN ' + burn + ' — ' + (from || '?') + ' TO ' + target.id);
      // Diagnostic counter (Fix: live jumps/oil): this jump succeeded —
      // count it once, with the pre-jump oil captured above. The bus
      // listener in counters.js ignores this emit (it carries `to` /
      // `burned`), so the jump is never double-counted.
      if (NS.diagnosticCounters && NS.diagnosticCounters.recordJump) {
        try { NS.diagnosticCounters.recordJump(state, oilBeforeJump); } catch (e) { /* diagnostic only */ }
      }
      emit('jump', { from: from, to: target.id, band: req.band || '', burned: burn, chartsBurned: burn });
      return { ok: true, burned: burn, reason: '' };
    },

    // Nearest system to the ship, by id (or null when no graph yet).
    currentSystem: function (state) {
      if (!state.graph || !Array.isArray(state.graph.systems) || !state.ship) return null;
      var best = null;
      var bestD = Infinity;
      for (var i = 0; i < state.graph.systems.length; i++) {
        var s = state.graph.systems[i];
        var d = Math.hypot((s.x || 0) - state.ship.x, (s.y || 0) - state.ship.y);
        if (d < bestD) { bestD = d; best = s; }
      }
      return best ? best.id : null;
    },

    // Queue a jump for the next tick (what UI / plotter call).
    request: function (state, req) {
      state.jumpRequested = req || {};
      return state.jumpRequested;
    }
  };

  NS.burn = NS.burn || {};
  NS.burn.burnExecutor = burnExecutor;
})();
