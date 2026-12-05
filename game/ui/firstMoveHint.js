// firstMoveHint.js — the huge first-move hint for the start of a run.
// Fresh code, written from ARCHITECTURE.md + DESIGN v2 §5i.
// Onboarding must finish in 5 seconds: one huge line, no text wall.
// Geometry (1280x720): centred dark pill with gold border,
// x 290-990 (700 wide), y 512-566 (54 tall).
//   Main line 24px bold cream, centred, baseline y ~540:
//     "SCAN [SPACE] — THEN THRUST [W] TO THE GREEN GLINT"
//   Sub-line 13px gold, centred, baseline y ~560:
//     "FLY INTO THE GREEN DIAMOND — FIRST FIND CHAINS x2"
// Plus a gold chevron drawn above the next glint when state.nextGlint
// carries {x, y} in screen space.
// Shown ONLY at the true start of a run (sol 1, chain x1, 0 sites) or
// when state.showFirstMoveHint is true. The thesis shot (sol 4, 21
// sites) correctly shows no hint.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var X = 290, Y = 512, W = 700, H = 54;

  function shouldShow(state, th) {
    if (th.pick(state, ['showFirstMoveHint'], undefined) === true) return true;
    if (th.pick(state, ['showFirstMoveHint'], undefined) === false) return false;
    var sol = th.num(state, ['sol', 'currentSol'], 1);
    var chain = th.num(state, ['chain', 'chainLevel'], 1);
    var sites = th.num(state, ['sites', 'sitesVisited'], 0);
    return sol === 1 && chain <= 1 && sites === 0;
  }

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    if (!shouldShow(state, th)) return;

    th.panel(ctx, X, Y, W, H, {
      fill: 'rgba(7, 30, 29, 0.94)', stroke: th.C.gold, strokeWidth: 2, radius: 12
    });
    th.text(ctx, 'SCAN [SPACE] — THEN THRUST [W] TO THE GREEN GLINT',
      X + W / 2, Y + 27, th.headlineFont(24), th.C.cream, 'center', 'alphabetic');
    th.text(ctx, 'FLY INTO THE GREEN DIAMOND — FIRST FIND CHAINS x2',
      X + W / 2, Y + 46, th.font(13, 700), th.C.gold, 'center', 'alphabetic');

    // Gold chevron pointing down at the next glint, when its screen
    // position is known from state.
    var gx = th.num(state, ['nextGlint.x', 'glint.x'], NaN);
    var gy = th.num(state, ['nextGlint.y', 'glint.y'], NaN);
    if (!isNaN(gx) && !isNaN(gy)) {
      ctx.save();
      ctx.fillStyle = th.C.gold;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 34);
      ctx.lineTo(gx - 12, gy - 52);
      ctx.lineTo(gx + 12, gy - 52);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  root.BOB.ui.firstMoveHint = { draw: draw, X: X, Y: Y, W: W, H: H };
})();
