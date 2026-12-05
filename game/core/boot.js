// BANK OR BURN — boot: wires everything, reads the shot query, starts the loop.
// Order: canvas -> state (from ?shot= & ?seed=) -> module init -> input -> loop.
(function () {
  'use strict';

  function readQuery() {
    var q = { shot: null, seed: 1 };
    if (typeof window === 'undefined' || !window.location) return q;
    var params = new URLSearchParams(window.location.search);
    var shot = params.get('shot');
    if (shot === 'thesis' || shot === 'decision' || shot === 'stranded' || shot === 'debrief') {
      q.shot = shot;
    }
    var seed = parseInt(params.get('seed') || '1', 10);
    if (!isNaN(seed) && seed > 0) q.seed = seed;
    return q;
  }

  function init() {
    var canvas = document.getElementById('game');
    if (!canvas) {
      console.error('BOB: no #game canvas found');
      return;
    }
    BOB.canvas = canvas;
    BOB.ctx = canvas.getContext('2d');

    var q = readQuery();

    // Fresh state: shot setup when ?shot= is given, otherwise a new run.
    // A fresh load boots to the title screen (C1); shot loads bypass it.
    if (q.shot) {
      BOB.core.gameState.setupShot(q.shot, q.seed);
    } else {
      BOB.core.gameState.resetRun(q.seed);
      BOB.state.mode = 'title';
    }

    // Init every core module that exists.
    if (BOB.core.camera.init) BOB.core.camera.init(BOB.state);
    if (BOB.core.loop.init) BOB.core.loop.init();
    if (BOB.core.input.init) BOB.core.input.init();
    if (BOB.audio.engine.init) BOB.audio.engine.init();

    // Buttons: New Voyage / Pause.
    var newBtn = document.getElementById('btn-new');
    if (newBtn) {
      newBtn.addEventListener('click', function () {
        BOB.core.gameState.resetRun(BOB.state ? BOB.state.seed : 1);
      });
    }
    var pauseBtn = document.getElementById('btn-pause');
    if (pauseBtn) {
      pauseBtn.addEventListener('click', function () {
        if (!BOB.state) return;
        // Pause only toggles during play; on the title screen (or a shot
        // screen) it must not flip the mode out from under the player.
        if (BOB.state.mode !== 'play' && BOB.state.mode !== 'paused') return;
        BOB.state.mode = BOB.state.mode === 'paused' ? 'play' : 'paused';
      });
    }
    // First user gesture unlocks audio (browsers block AudioContext before it).
    document.addEventListener('pointerdown', function unlock() {
      if (BOB.audio.engine.start) BOB.audio.engine.start();
      document.removeEventListener('pointerdown', unlock);
    });

    // Log the run shape for debugging; numbers come from state, not literals.
    if (typeof console !== 'undefined' && console.log) {
      console.log('BOB ready: mode=' + BOB.state.mode + ' seed=' + BOB.state.seed +
        ' sol=' + BOB.state.sol + ' banked=' + BOB.state.banked);
    }

    BOB.core.loop.start();
  }

  // Expose the query reader so the capture driver and tests can reuse it.
  BOB.core.boot = { init: init, readQuery: readQuery };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
