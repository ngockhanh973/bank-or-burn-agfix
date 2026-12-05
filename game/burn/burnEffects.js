// BANK OR BURN — burn effects
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Jump flash / shockwave render info. This module owns no game rule: it
// only turns a jump into numbers the render layer can draw (flash alpha,
// expanding ring radius) and decays them over time.
// State read/written: state.jumpFlash {active, t, duration, fromX, fromY,
// toX, toY}, state.jumpRing {r, maxR, alpha}. Events listened: jump.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var FLASH_DURATION = 0.6; // seconds
  var RING_MAX_R = 180;     // px

  function bus() {
    // Canonical bus is BOB.core.events (Foundation events.js); fall back
    // to BOB.events so a module still works standalone in a test harness.
    return (NS.core && NS.core.events) || NS.events || null;
  }
  function on(name, fn) {
    var b = bus();
    if (b) b.on(name, fn);
  }

  var burnEffects = {
    FLASH_DURATION: FLASH_DURATION,

    init: function (state) {
      if (!state) return;
      if (!state.jumpFlash) state.jumpFlash = { active: false, t: 0, duration: FLASH_DURATION };
      if (!state.jumpRing) state.jumpRing = { r: 0, maxR: RING_MAX_R, alpha: 0 };
      on('jump', function (payload) {
        burnEffects.start(state, payload);
      });
      return state;
    },

    update: function (dt, state) {
      if (!state) return;
      var flash = state.jumpFlash;
      if (flash && flash.active) {
        flash.t = (flash.t || 0) + dt;
        if (flash.t >= (flash.duration || FLASH_DURATION)) {
          flash.active = false;
          flash.t = 0;
        }
      }
      var ring = state.jumpRing;
      if (ring && ring.alpha > 0) {
        var k = Math.min(1, (dt || 0) / FLASH_DURATION);
        ring.r = Math.min(ring.maxR || RING_MAX_R, (ring.r || 0) + (ring.maxR || RING_MAX_R) * k);
        ring.alpha = Math.max(0, 1 - (ring.r || 0) / (ring.maxR || RING_MAX_R));
      }
    },

    start: function (state, payload) {
      state.jumpFlash = {
        active: true,
        t: 0,
        duration: FLASH_DURATION,
        fromX: (payload && payload.fromX) || 0,
        fromY: (payload && payload.fromY) || 0,
        toX: (payload && payload.toX) || 0,
        toY: (payload && payload.toY) || 0
      };
      state.jumpRing = { r: 0, maxR: RING_MAX_R, alpha: 1 };
    },

    // 1 at jump start fading to 0, for the render flash overlay.
    flashAlpha: function (state) {
      var flash = state.jumpFlash;
      if (!flash || !flash.active) return 0;
      var d = flash.duration || FLASH_DURATION;
      return Math.max(0, 1 - (flash.t || 0) / d);
    },

    ringRadius: function (state) {
      return (state.jumpRing && state.jumpRing.r) || 0;
    }
  };

  NS.burn = NS.burn || {};
  NS.burn.burnEffects = burnEffects;
})();
