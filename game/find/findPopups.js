'use strict';
/* BANK OR BURN — find popups.
   Floating value text for the renderer: each popup carries world x/y,
   text ("+189"), age and lifetime. Data only — render draws them. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function ensure(state) {
    if (!state.popups) state.popups = [];
    return state.popups;
  }
  function spawn(state, x, y, text) {
    var list = ensure(state);
    list.push({ x: x, y: y, text: text, age: 0, life: 1.6 });
    if (list.length > 24) list.splice(0, list.length - 24);
    return list;
  }
  BOB.findPopups = {
    spawn: spawn, ensure: ensure,
    init: function (state) { ensure(state); return state; },
    update: function (dt, state) {
      var list = ensure(state);
      for (var i = list.length - 1; i >= 0; i--) {
        list[i].age += dt;
        list[i].y -= dt * 24;
        if (list[i].age >= list[i].life) list.splice(i, 1);
      }
      return state;
    }
  };
})();
