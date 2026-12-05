// oneRuleBanner.js — the one-line rule banner on top of shot 1.
// Fresh code, written from ARCHITECTURE.md + the reference shot 1.
// Measured from shot 1 (1280x720): gold 13px bold, centred, text top
// edge y ~4, baseline y ~14, full width. Reads nothing from state
// except an optional override line (state.oneRule); the wording is the
// fixed game rule, not a number.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var RULE = 'BANK OR BURN — BURN CHARTS TO FLY · CHAIN FINDS TO MULTIPLY · BANK OR LOSE IT ALL';

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    // Full-screen overlays (stranded / debrief / pause) hide the rule.
    var mode = th.str(state, ['mode'], 'play');
    if (mode === 'stranded' || mode === 'debrief' || mode === 'paused') return;
    var line = th.str(state, ['oneRule'], RULE);
    ctx.save();
    try { ctx.letterSpacing = '1px'; } catch (e) { /* older canvas: ignore */ }
    th.text(ctx, line, th.W / 2, 14, th.font(13, 800), th.C.gold, 'center', 'top');
    ctx.restore();
  }

  root.BOB.ui.oneRuleBanner = { draw: draw, RULE: RULE };
})();
