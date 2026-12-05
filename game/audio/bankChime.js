// BANK OR BURN — bank chime: a warm three-note major arpeggio that plays
// when the hold is banked at a beacon (F). playBankQuiet is the soft
// single-note tick used when a find is collected.
(function () {
  'use strict';

  function play() {
    var engine = BOB.audio.engine;
    if (!engine) return;
    engine.tone(523.25, 0.14, 'triangle', 0.22, 0);
    engine.tone(659.25, 0.14, 'triangle', 0.22, 0.09);
    engine.tone(783.99, 0.28, 'triangle', 0.24, 0.18);
  }

  function playBankQuiet() {
    var engine = BOB.audio.engine;
    if (!engine) return;
    engine.tone(880, 0.08, 'sine', 0.10, 0);
  }

  BOB.audio.bankChime = { play: play, playBankQuiet: playBankQuiet };
})(typeof window !== 'undefined' ? window : globalThis);
