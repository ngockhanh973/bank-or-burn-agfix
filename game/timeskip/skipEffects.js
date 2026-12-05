// skipEffects.js — the transition that plays when a time skip happens.
// A skip is a fast-forward, not a teleport: for ~0.9s the scene fades
// through the lantern gold, stars streak past (the night passing), and a
// "DAWN — SOL n" line lands. The effect is purely visual: it reads
// state._skipFx (progress 0..1, set by start()) and state.sol for the
// dawn line, and writes nothing to the game state except its own progress
// fields. The game state itself changes in timeSkip.execute(), which the
// UI calls right after start(); the effect only covers the cut.
// draw() is called by the scene composer after the world, before the HUD,
// so the fade sits over the scene but under the top bar.
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.skipEffects = BOB.skipEffects || {};

  var DURATION = 0.9; // seconds

  function start(state) {
    state._skipFx = { t: 0, active: true, fromSol: state.sol || 1 };
    return state._skipFx;
  }

  function isActive(state) {
    return !!(state._skipFx && state._skipFx.active);
  }

  // update(dt, state): advance the transition clock. Called by the main
  // loop like every other system module.
  function update(dt, state) {
    if (!state._skipFx || !state._skipFx.active) return;
    state._skipFx.t += dt;
    if (state._skipFx.t >= DURATION) {
      state._skipFx.t = DURATION;
      state._skipFx.active = false;
    }
  }

  function progress(state) {
    if (!state._skipFx) return 0;
    return Math.min(1, state._skipFx.t / DURATION);
  }

  // draw(ctx, state): gold fade (in then out) + streaking stars + dawn line.
  // Canvas is 1280x720. Uses only ctx primitives — no images, no emoji.
  function draw(ctx, state) {
    if (!isActive(state) && progress(state) === 0) return;
    var p = progress(state);
    var W = 1280;
    var H = 720;
    // Fade: rises to 0.85 gold at mid-transition, falls back to clear.
    var alpha = p < 0.5 ? (p / 0.5) * 0.85 : (1 - (p - 0.5) / 0.5) * 0.85;
    ctx.fillStyle = 'rgba(245, 185, 66, ' + alpha.toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
    // Star streaks: 40 horizontal streaks whose length grows with p.
    ctx.strokeStyle = 'rgba(242, 232, 213, 0.8)';
    ctx.lineWidth = 1.5;
    for (var i = 0; i < 40; i++) {
      var y = (i * 37 + 11) % H;
      var x = (i * 173 + 53) % W;
      var len = 20 + p * 120;
      ctx.beginPath();
      ctx.moveTo(x - len, y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    // Dawn line, visible in the second half of the transition.
    if (p > 0.5) {
      var a = Math.min(1, (p - 0.5) * 4);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(20, 20, 26, ' + a.toFixed(3) + ')';
      ctx.font = 'bold 44px sans-serif';
      ctx.fillText('DAWN — SOL ' + (state.sol || 1) + ' OF 6', W / 2, H / 2 - 10);
      ctx.font = '16px sans-serif';
      ctx.fillText('THE FOG ADVANCED ONE TIER WHILE YOU SLEPT', W / 2, H / 2 + 34);
    }
  }

  function init(state) {
    state._skipFx = null;
  }

  BOB.skipEffects.init = init;
  BOB.skipEffects.update = update;
  BOB.skipEffects.draw = draw;
  BOB.skipEffects.start = start;
  BOB.skipEffects.isActive = isActive;
  BOB.skipEffects.progress = progress;
  BOB.skipEffects.DURATION = DURATION;
})();
