// BANK OR BURN — scan ping sound: a short rising two-tone blip that plays
// when the player fires the lantern scan (Space).
(function () {
  'use strict';

  function play() {
    var engine = BOB.audio.engine;
    if (!engine) return;
    engine.tone(660, 0.12, 'sine', 0.22, 0);
    engine.tone(990, 0.18, 'sine', 0.16, 0.08);
  }

  BOB.audio.pingSound = { play: play };
})(typeof window !== 'undefined' ? window : globalThis);
