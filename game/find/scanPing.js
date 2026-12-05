'use strict';
/* BANK OR BURN — scan ping (Space).
   Fires a lantern ping: lights the nearest glints, publishes the bearing
   to the nearest one, then cools down for 3 seconds. Emits 'scan'. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var COOLDOWN = 3;
  function emit(state, name, payload) {
    if (BOB.events && BOB.events.emit) BOB.events.emit(name, payload);
    if (!state.eventLog) state.eventLog = [];
    state.eventLog.push({ name: name, payload: payload });
  }
  function fire(state) {
    var scan = state.scan || (state.scan = { cooldown: 0 });
    if (scan.cooldown > 0) return { ok: false, why: 'scan cooling down ' + scan.cooldown.toFixed(1) + 's' };
    scan.cooldown = COOLDOWN;
    state.scanActive = true;
    state.scanAge = 0;
    var cue = BOB.glintBeaconCue ? BOB.glintBeaconCue.updateCue(state) : null;
    emit(state, 'scan', { bearingDeg: cue ? cue.bearingDeg : null, distance: cue ? cue.distance : null });
    return { ok: true, cue: cue };
  }
  BOB.scanPing = {
    fire: fire, cooldown: COOLDOWN,
    init: function (state) {
      state.scan = { cooldown: 0 };
      state.scanActive = false; state.scanAge = 0;
      return state;
    },
    update: function (dt, state) {
      var scan = state.scan || (state.scan = { cooldown: 0 });
      if (scan.cooldown > 0) scan.cooldown = Math.max(0, scan.cooldown - dt);
      if (state.scanActive) {
        state.scanAge = (state.scanAge || 0) + dt;
        if (state.scanAge > 2.5) state.scanActive = false;
      }
      return state;
    }
  };
})();
