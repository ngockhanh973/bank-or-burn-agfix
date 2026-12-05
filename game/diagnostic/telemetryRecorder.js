'use strict';
/* BANK OR BURN — telemetry recorder.
   Records every named event with sol + timestamp into state.telemetry,
   the raw material for postmortem and why-stranded. Capped at 200. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function ensure(state) {
    if (!state.telemetry) state.telemetry = [];
    return state.telemetry;
  }
  function record(state, name, payload) {
    var list = ensure(state);
    var p = payload || {};
    // Strand payloads carry the live diagnostic counters, so the
    // debrief postmortem rebuilds from real counts, not the canonical
    // reference. Both strand writers (loop.doStrand, chainBreak.apply)
    // go through here, so neither file needs to change. Explicit keys
    // win; counters only fill the gaps. Copy first so the caller's
    // emit payload is never mutated for other bus listeners.
    if (name === 'strand' && BOB.diagnosticCounters && BOB.diagnosticCounters.snapshot) {
      try {
        var c = BOB.diagnosticCounters.snapshot(state);
        var copy = {};
        for (var key in p) {
          if (Object.prototype.hasOwnProperty.call(p, key)) copy[key] = p[key];
        }
        p = copy;
        if (typeof p.jumps !== 'number') p.jumps = c.jumps;
        if (typeof p.oilAtJump !== 'number') p.oilAtJump = c.oilAtJump;
        if (typeof p.warnedSols !== 'number') p.warnedSols = c.warnedSols;
      } catch (e) { /* diagnostic only */ }
    }
    list.push({ name: name, sol: state.sol || 1, at: Date.now(), payload: p });
    if (list.length > 200) list.splice(0, list.length - 200);
    return list;
  }
  function ofType(state, name) {
    return ensure(state).filter(function (e) { return e.name === name; });
  }
  function lastStrand(state) {
    var strands = ofType(state, 'strand');
    return strands.length ? strands[strands.length - 1] : null;
  }
  BOB.telemetryRecorder = {
    record: record, ofType: ofType, lastStrand: lastStrand, ensure: ensure,
    init: function (state) {
      ensure(state);
      // NOTE: the bus is BOB.core.events (events.js) — BOB.events was
      // never defined, so the old init registered listeners on nothing
      // and state.telemetry stayed empty forever. Use bus() like the
      // other modules. (Live strands ALSO record directly from
      // loop.doStrand / chainBreak.apply, so telemetry is real even
      // when init was never called for this state object.)
      var b = bus();
      if (b && b.on) {
        ['find', 'bank', 'strand', 'jump', 'dock', 'refit', 'feat', 'sol', 'longdark', 'gameover', 'scan', 'rival', 'crew', 'skip'].forEach(function (ev) {
          b.on(ev, function (p) { record(state, ev, p || {}); });
        });
      }
      return state;
    },
    update: function (dt, state) { return state; }
  };
})();
