'use strict';
/* BANK OR BURN — feat rewards.
   First completion of a feat pays +25 banked charts and emits 'feat'
   with {id, reward: 25}. Repeat completions pay nothing. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var REWARD = 25;
  function emit(state, name, payload) {
    if (BOB.events && BOB.events.emit) BOB.events.emit(name, payload);
    if (!state.eventLog) state.eventLog = [];
    state.eventLog.push({ name: name, payload: payload });
  }
  function award(state, featId) {
    if (!featId) return { ok: false, why: 'no feat id' };
    if (BOB.featProgress && BOB.featProgress.done(state, featId)) {
      return { ok: false, why: 'already completed' };
    }
    var feat = BOB.featsCatalog ? BOB.featsCatalog.byId(featId) : null;
    if (!feat) return { ok: false, why: 'unknown feat ' + featId };
    BOB.featProgress.mark(state, featId);
    state.banked = (state.banked || 0) + REWARD;
    if (BOB.featToast) BOB.featToast.show(state, feat);
    if (BOB.discoveryLog) BOB.discoveryLog.add(state, 'FEAT ' + feat.name + ' +25 banked');
    emit(state, 'feat', { id: featId, reward: REWARD, name: feat.name });
    return { ok: true, id: featId, reward: REWARD, banked: state.banked };
  }
  BOB.featRewards = {
    award: award, reward: REWARD,
    init: function (state) { return state; },
    update: function (dt, state) { return state; }
  };
})();
