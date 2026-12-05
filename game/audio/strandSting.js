// BANK OR BURN — strand sting: a low falling dissonant sting that plays
// when the ship strands and the unbanked hold is lost.
(function () {
  'use strict';

  function play() {
    var engine = BOB.audio.engine;
    if (!engine) return;
    engine.tone(220, 0.5, 'sawtooth', 0.18, 0);
    engine.tone(207.65, 0.6, 'sawtooth', 0.16, 0.05);
    engine.tone(110, 0.9, 'triangle', 0.2, 0.1);
  }

  BOB.audio.strandSting = { play: play };
})(typeof window !== 'undefined' ? window : globalThis);
