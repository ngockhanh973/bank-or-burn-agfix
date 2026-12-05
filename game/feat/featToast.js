'use strict';
/* BANK OR BURN — feat toast.
   Popup info for the UI when a feat completes: name + "+25 BANKED".
   Data only — the UI module draws the toast. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function ensure(state) {
    if (!state.featToasts) state.featToasts = [];
    return state.featToasts;
  }
  function show(state, feat) {
    var list = ensure(state);
    list.push({ id: feat.id, name: feat.name, text: 'FEAT ' + feat.name + '  +25 BANKED', age: 0, life: 3 });
    if (list.length > 4) list.splice(0, list.length - 4);
    return list;
  }
  BOB.featToast = {
    show: show, ensure: ensure,
    init: function (state) { ensure(state); return state; },
    update: function (dt, state) {
      var list = ensure(state);
      for (var i = list.length - 1; i >= 0; i--) {
        list[i].age += dt;
        if (list[i].age >= list[i].life) list.splice(i, 1);
      }
      return state;
    }
  };
})();
