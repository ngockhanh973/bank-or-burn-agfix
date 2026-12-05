// BANK OR BURN — audio engine: one AudioContext, master volume, start/stop.
// All sounds are short oscillator tones written here; no audio files.
(function () {
  'use strict';

  var ctx = null;
  var master = null;
  var volume = 0.5;
  var started = false;

  function init() {
    // Created lazily on first user gesture (browser autoplay policy).
    started = false;
  }

  function ensure() {
    if (ctx) return ctx;
    var AC = (typeof window !== 'undefined') &&
      (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
    return ctx;
  }

  function start() {
    var c = ensure();
    if (!c) return false;
    if (c.state === 'suspended') c.resume();
    started = true;
    return true;
  }

  function stop() {
    if (ctx && ctx.state === 'running') ctx.suspend();
    started = false;
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, v));
    if (master) master.gain.value = volume;
  }

  // Play one oscillator tone: freq in Hz, dur in seconds, type, gain.
  function tone(freq, dur, type, gain, when) {
    var c = ensure();
    if (!c || !started) return;
    var t0 = c.currentTime + (when || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function isStarted() {
    return started;
  }

  BOB.audio.engine = {
    init: init,
    start: start,
    stop: stop,
    setVolume: setVolume,
    tone: tone,
    isStarted: isStarted,
    getContext: ensure
  };
})(typeof window !== 'undefined' ? window : globalThis);
