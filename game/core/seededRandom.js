// BANK OR BURN — seeded random number generator.
// mulberry32, written from the algorithm's definition. The same seed always
// produces the same sequence, so the same seed always produces the same run
// and the same screenshots.
(function () {
  'use strict';

  // Create a generator bound to one seed. Returns an object with next()
  // (a float in [0, 1)) and pick(list) (one element of the list).
  function create(seed) {
    var a = (seed >>> 0) || 1;
    function next() {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function range(min, max) {
      return min + next() * (max - min);
    }
    function int(min, max) {
      return Math.floor(range(min, max + 1));
    }
    function pick(list) {
      if (!list || list.length === 0) return undefined;
      return list[Math.floor(next() * list.length)];
    }
    function shuffle(list) {
      var out = list.slice();
      for (var i = out.length - 1; i > 0; i -= 1) {
        var j = Math.floor(next() * (i + 1));
        var tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    }
    return { seed: seed >>> 0, next: next, range: range, int: int, pick: pick, shuffle: shuffle };
  }

  // The run-wide generator, seeded by boot from the ?seed= query (default 1).
  var current = create(1);

  function reseed(seed) {
    current = create(seed);
    return current;
  }

  BOB.core.random = {
    create: create,
    reseed: reseed,
    next: function () { return current.next(); },
    range: function (min, max) { return current.range(min, max); },
    int: function (min, max) { return current.int(min, max); },
    pick: function (list) { return current.pick(list); },
    shuffle: function (list) { return current.shuffle(list); },
    current: function () { return current; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
