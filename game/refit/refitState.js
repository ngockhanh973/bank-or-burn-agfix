'use strict';
/* BANK OR BURN — refit state.
   The installed set. Reference counts: 2/12 in shot 1, 5/12 in the debrief.
   Stored as a plain array of ids so the state stays JSON-safe. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function ensure(state) {
    if (!state.refitsInstalled) state.refitsInstalled = [];
    state.refits = state.refitsInstalled;
    return state.refitsInstalled;
  }
  function has(state, id) { return ensure(state).indexOf(id) >= 0; }
  function count(state) { return ensure(state).length; }
  function countByLine(state, line) {
    return ensure(state).filter(function (id) { return id.indexOf(line + '-t') === 0; }).length;
  }
  function tierOf(state, line) { return countByLine(state, line); }
  function install(state, id) {
    var list = ensure(state);
    if (list.indexOf(id) < 0) list.push(id);
    return list;
  }
  function reset(state) { state.refitsInstalled = []; state.refits = state.refitsInstalled; return state; }
  BOB.refitState = {
    ensure: ensure, has: has, count: count, countByLine: countByLine,
    tierOf: tierOf, install: install, reset: reset,
    label: function (state) { return count(state) + '/12'; },
    init: function (state) { ensure(state); return state; },
    update: function (dt, state) { return state; }
  };
})();
