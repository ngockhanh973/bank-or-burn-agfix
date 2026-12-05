// BANK OR BURN — entities/beaconEntity.js
// Beacon in the world: position, lit/doomed state. The six beacons
// (ARCH): Saltsplre, Velvetfall, Brinegate, Driftspire, Tidedeep,
// Sablelight. Brinegate is the reference beacon at (830, 400).
// update() advances doom as the fog front passes a beacon.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var E = (ROOT.entities = ROOT.entities || {});

  var DEFAULTS = [
    { name: 'Saltsplre', x: 180, y: 240 },
    { name: 'Velvetfall', x: 420, y: 120 },
    { name: 'Brinegate', x: 830, y: 400 },
    { name: 'Driftspire', x: 1080, y: 560 },
    { name: 'Tidedeep', x: 640, y: 620 },
    { name: 'Sablelight', x: 240, y: 560 }
  ];

  var beaconEntity = {
    init: function (state) {
      state.beacons = DEFAULTS.map(function (d) {
        return { name: d.name, x: d.x, y: d.y, lit: true, doomed: false };
      });
      return state.beacons;
    },

    // A beacon is swallowed when the fog front (fraction of the frame
    // from the left) passes its x. Doomed beacons cannot be docked at.
    update: function (dt, state) {
      var front = state.fogFront || 0;
      var wallX = front * 1280;
      (state.beacons || []).forEach(function (b) {
        if (!b.doomed && b.x < wallX - 20) {
          b.doomed = true; b.lit = false;
          if (ROOT.events && ROOT.events.emit) {
            ROOT.events.emit('beaconDoom', { name: b.name });
          }
        }
      });
    },

    nearestLit: function (state, x, y) {
      var best = null, bd = Infinity;
      (state.beacons || []).forEach(function (b) {
        if (!b.lit || b.doomed) return;
        var d = Math.hypot(b.x - x, b.y - y);
        if (d < bd) { bd = d; best = b; }
      });
      return best ? { beacon: best, dist: bd } : null;
    },

    draw: function (ctx, state) {
      if (ROOT.render && ROOT.render.beaconRender) ROOT.render.beaconRender.draw(ctx, state);
    }
  };

  E.beaconEntity = beaconEntity;
})();
