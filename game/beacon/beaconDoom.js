// BANK OR BURN — beacon doom
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// A beacon swallowed by fog can no longer be docked at. Rule (same rule
// as storm/stormEvents.js, so the two converge on the same beacon): on
// sol 5 the outermost lit beacon — farthest from the home beacon
// Brinegate (1600, 900) — is doomed. That is Sablelight, matching the
// decision-shot forecast ("Sablelight swallowed in 2 sols (Sol 6)") and
// the sol-5 arc beat ("outer beacon lost"). Doom is permanent and this
// module only ever sets it; it never clears it. If the ship is docked
// at the beacon when it is doomed, it is cast off.
// There is no 'doom' event in ARCHITECTURE.md, so the doom is recorded
// in the discovery log only.
// State read/written: state.beacons [{name, lit, doomed, x, y}],
// state.sol, state.dockedAt, state.log. Events: none.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var DOOM_SOL = 5;
  var HOME_X = 1600;
  var HOME_Y = 900;

  function log(state, text) {
    if (!Array.isArray(state.log)) state.log = [];
    state.log.unshift('S' + (state.sol || 1) + ' ' + text);
    if (state.log.length > 5) state.log.length = 5;
  }

  var beaconDoom = {
    DOOM_SOL: DOOM_SOL,

    init: function (state) {
      if (!state) return;
      return state;
    },

    update: function (dt, state) {
      if (!state || !Array.isArray(state.beacons)) return;
      if ((state.sol || 1) < DOOM_SOL) return;
      beaconDoom.doomOutermost(state);
    },

    // Doom the outermost lit beacon. Idempotent: a second call finds
    // nothing lit left to doom at that rank and does nothing.
    doomOutermost: function (state) {
      if (!state || !Array.isArray(state.beacons)) return null;
      var best = null;
      var bestD = -1;
      for (var i = 0; i < state.beacons.length; i++) {
        var b = state.beacons[i];
        if (!b.lit || b.doomed) continue;
        if (b.name === 'Brinegate') continue; // home is never doomed
        var d = Math.hypot((b.x || 0) - HOME_X, (b.y || 0) - HOME_Y);
        if (d > bestD) { bestD = d; best = b; }
      }
      if (!best) return null;
      best.doomed = true;
      best.lit = false;
      if (state.dockedAt && state.dockedAt.name === best.name) {
        state.dockedAt = null;
      }
      log(state, best.name + ' swallowed by the fog — no longer dockable');
      return best;
    },

    // Doom one beacon by name (used by tests / the storm arc).
    doom: function (state, name) {
      if (!state || !Array.isArray(state.beacons)) return null;
      for (var i = 0; i < state.beacons.length; i++) {
        var b = state.beacons[i];
        if (b.name === name && !b.doomed) {
          b.doomed = true;
          b.lit = false;
          if (state.dockedAt && state.dockedAt.name === name) state.dockedAt = null;
          log(state, name + ' swallowed by the fog — no longer dockable');
          return b;
        }
      }
      return null;
    },

    doomedBeacons: function (state) {
      var out = [];
      if (!Array.isArray(state.beacons)) return out;
      for (var i = 0; i < state.beacons.length; i++) {
        if (state.beacons[i].doomed) out.push(state.beacons[i]);
      }
      return out;
    }
  };

  NS.beacon = NS.beacon || {};
  NS.beacon.beaconDoom = beaconDoom;
})();
