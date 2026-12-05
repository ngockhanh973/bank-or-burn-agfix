'use strict';
/* BANK OR BURN — discovery log.
   The log lines at bottom left. Every find, bank, strand and feat adds
   one real line with a real number. Capped at 40 lines, newest last. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function ensure(state) {
    if (!state.log) state.log = [];
    return state.log;
  }
  function add(state, text) {
    var log = ensure(state);
    log.push({ sol: state.sol || 1, text: text });
    if (log.length > 40) log.splice(0, log.length - 40);
    return log;
  }
  function last(state, n) {
    var log = ensure(state);
    return log.slice(-(n || 3));
  }
  // Fix 3-4: state.log mixes {sol, text} objects (discoveryLog.add)
  // with plain strings (loop.js unshifts, staged shot logs) — map an
  // object to its text so callers never see undefined / '[object
  // Object]'. Strings pass through unchanged.
  function lines(state) { return ensure(state).map(function (e) { return (e && typeof e === 'object') ? (e.text || '') : e; }); }
  BOB.discoveryLog = {
    add: add, last: last, lines: lines, ensure: ensure,
    init: function (state) { ensure(state); return state; },
    update: function (dt, state) { return state; }
  };
})();
