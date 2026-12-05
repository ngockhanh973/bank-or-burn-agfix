// BANK OR BURN — docking
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Dock (F) at a lit beacon within 140 px, cast off to leave. dockedAt is
// the beacon object itself (or null) — the Foundation convention; there
// is no boolean state.docked. Docking requests a bank (banking consumes
// state.bankRequested) and fires the dock event, mirroring the loop's
// F-handler: bank the hold, credits += banked, log the dock.
// Dock range 140 px matches loop.js (nearest beacon within 140).
// State read/written: state.ship, state.beacons, state.dockedAt,
// state.bankRequested, state.log. Events emitted: dock {beacon}.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var DOCK_RANGE = 140; // px, matches loop.js

  function bus() {
    return (NS.core && NS.core.events) || NS.events || null;
  }
  function emit(name, payload) {
    var b = bus();
    if (b) b.emit(name, payload);
  }
  function log(state, text) {
    if (!Array.isArray(state.log)) state.log = [];
    state.log.unshift('S' + (state.sol || 1) + ' ' + text);
    if (state.log.length > 5) state.log.length = 5;
  }

  var docking = {
    DOCK_RANGE: DOCK_RANGE,

    init: function (state) {
      if (!state) return;
      if (typeof state.dockedAt === 'undefined') state.dockedAt = null;
      return state;
    },

    // Per tick: track the nearest lit beacon within range as dockedAt
    // (same rule as loop.js), and consume dock requests from the UI.
    update: function (dt, state) {
      if (!state || !state.ship) return;
      if (state.dockRequested) {
        state.dockRequested = false;
        docking.dock(state);
        return;
      }
      var near = docking.nearestInRange(state);
      // Only auto-track when not already docked at a beacon that is now
      // doomed (doom forces a cast off, handled below).
      if (state.dockedAt && state.dockedAt.doomed) {
        docking.castOff(state, 'beacon lost to the fog');
        return;
      }
      state.dockedAt = near ? near.beacon : null;
    },

    nearestInRange: function (state) {
      if (!Array.isArray(state.beacons) || !state.ship) return null;
      var best = null;
      var bestD = Infinity;
      for (var i = 0; i < state.beacons.length; i++) {
        var b = state.beacons[i];
        if (!b.lit || b.doomed) continue;
        var d = Math.hypot((b.x || 0) - state.ship.x, (b.y || 0) - state.ship.y);
        if (d < bestD) { bestD = d; best = b; }
      }
      if (!best || bestD > DOCK_RANGE) return null;
      return { beacon: best, dist: bestD };
    },

    canDock: function (state, beacon) {
      if (!beacon || !beacon.lit || beacon.doomed) return false;
      if (!state.ship || state.stranded) return false;
      var d = Math.hypot((beacon.x || 0) - state.ship.x, (beacon.y || 0) - state.ship.y);
      return d <= DOCK_RANGE;
    },

    // Dock at the beacon in range (or the named one) and request a bank.
    dock: function (state, beacon) {
      if (!state) return { ok: false, reason: 'no-state' };
      var target = beacon || (state.dockedAt && typeof state.dockedAt === 'object' ? state.dockedAt : null);
      if (!target) {
        var near = docking.nearestInRange(state);
        target = near ? near.beacon : null;
      }
      if (!target) return { ok: false, reason: 'no-beacon-in-range' };
      if (!docking.canDock(state, target)) {
        return { ok: false, reason: target.doomed ? 'beacon-doomed' : 'beacon-dark' };
      }
      state.dockedAt = target;
      state.bankRequested = true;
      emit('dock', { beacon: target.name });
      log(state, 'Docked at ' + target.name);
      return { ok: true, beacon: target.name, reason: '' };
    },

    // Cast off: leave the beacon, no longer docked.
    castOff: function (state, reason) {
      if (!state) return;
      var name = state.dockedAt && state.dockedAt.name;
      state.dockedAt = null;
      if (name) log(state, 'Cast off from ' + name + (reason ? ' — ' + reason : ''));
    },

    // Queue a dock for the next tick (what the F key / UI calls).
    request: function (state) {
      state.dockRequested = true;
      return true;
    },

    isDocked: function (state) {
      return !!(state && state.dockedAt);
    }
  };

  NS.beacon = NS.beacon || {};
  NS.beacon.docking = docking;
})();
