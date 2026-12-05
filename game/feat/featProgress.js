'use strict';
/* BANK OR BURN — feat progress.
   Count of feats done / 60, from state.featIds. Reference counts:
   29/60 in shot 1, 40/60 in the debrief. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function ensure(state) {
    if (!state.featIds) state.featIds = {};
    return state.featIds;
  }
  function count(state) { return Object.keys(ensure(state)).length; }
  function done(state, id) { return !!ensure(state)[id]; }
  function mark(state, id) {
    ensure(state)[id] = true;
    state.featsDone = count(state);
    return state.featsDone;
  }
  BOB.featProgress = {
    count: count, done: done, mark: mark, ensure: ensure, total: 60,
    label: function (state) { return count(state) + '/60'; },
    init: function (state) { ensure(state); state.featsDone = count(state); return state; },
    update: function (dt, state) { state.featsDone = count(state); return state; }
  };
})();
