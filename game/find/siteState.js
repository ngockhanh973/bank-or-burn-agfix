'use strict';
/* BANK OR BURN — site state.
   Which of the 96 sites are found. Kept as a plain id map so the state
   stays JSON-safe; sitesVisited is the derived count. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function ensure(state) {
    if (!state.siteIds) state.siteIds = {};
    return state.siteIds;
  }
  function markFound(state, siteId) {
    ensure(state)[siteId] = true;
    state.sitesVisited = Object.keys(state.siteIds).length;
    return state.sitesVisited;
  }
  function isFound(state, siteId) { return !!ensure(state)[siteId]; }
  function count(state) { return Object.keys(ensure(state)).length; }
  function reset(state) { state.siteIds = {}; state.sitesVisited = 0; return state; }
  BOB.siteState = {
    markFound: markFound, isFound: isFound, count: count, reset: reset, ensure: ensure,
    label: function (state) { return count(state) + '/96'; },
    init: function (state) { ensure(state); state.sitesVisited = count(state); return state; },
    update: function (dt, state) { return state; }
  };
})();
