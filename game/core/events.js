// BANK OR BURN — named event bus. The only way logic modules talk to each
// other besides the shared state object. Event names are exact, from
// ARCHITECTURE.md: find, bank, strand, jump, dock, refit, feat, sol,
// longdark, gameover, scan, thrust, rival, crew, skip.
(function () {
  'use strict';

  var listeners = {};

  function on(name, fn) {
    if (!listeners[name]) listeners[name] = [];
    listeners[name].push(fn);
  }

  function off(name, fn) {
    var list = listeners[name];
    if (!list) return;
    var idx = list.indexOf(fn);
    if (idx >= 0) list.splice(idx, 1);
  }

  function emit(name, payload) {
    var list = listeners[name];
    if (!list) return;
    var data = payload || {};
    data.event = name;
    // Copy the list so a listener that unsubscribes mid-emit is safe.
    var copy = list.slice();
    for (var i = 0; i < copy.length; i += 1) {
      try {
        copy[i](data);
      } catch (err) {
        if (typeof console !== 'undefined' && console.error) {
          console.error('BOB event listener failed: ' + name, err);
        }
      }
    }
  }

  function clear() {
    listeners = {};
  }

  BOB.core.events = { on: on, off: off, emit: emit, clear: clear };
})(typeof window !== 'undefined' ? window : globalThis);
