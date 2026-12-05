'use strict';
/* BANK OR BURN — refit history.
   Records every refit purchase with sol + price, so the debrief can say
   when each refit was bought. Listens to the 'refit' event. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function ensure(state) {
    if (!state.refitHistory) state.refitHistory = [];
    return state.refitHistory;
  }
  function record(state, payload) {
    var hist = ensure(state);
    hist.push({
      id: payload.id, price: payload.price,
      sol: state.sol || 1, bankedAfter: state.banked || 0,
      at: (state.sol || 1) + ':' + Math.max(0, Math.round(state.solSecondsLeft || 0)) + 's'
    });
    return hist;
  }
  function countByLine(state, line) {
    return ensure(state).filter(function (h) { return h.id.indexOf(line + '-t') === 0; }).length;
  }
  function totalSpent(state) {
    return ensure(state).reduce(function (sum, h) { return sum + (h.price || 0); }, 0);
  }
  BOB.refitHistory = {
    record: record, countByLine: countByLine, totalSpent: totalSpent, ensure: ensure,
    init: function (state) {
      ensure(state);
      if (BOB.events && BOB.events.on) BOB.events.on('refit', function (p) { record(state, p || {}); });
      return state;
    },
    update: function (dt, state) { return state; }
  };
})();
