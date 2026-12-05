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
    list.push({ name: name, sol: state.sol || 1, at: Date.now(), payload: payload || {} });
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
