// pauseUi.js — the pause screen (P/R).
// Fresh code, written from ARCHITECTURE.md.
// Full-screen dim; centred panel x 320-960 (640 wide), y 140-580.
//   Header 30px bold gold, centred: 'PAUSED — LV "PALE LANTERN"'
//   Run summary: 8 rows, two columns, 16px cream/gold, all numbers
//   read from state (sol, banked/goal, hold, chain, oil, feats, sites,
//   credits). Long Dark countdown shown so the player can feel the
//   clock even while paused.
//   Buttons: "[P] RESUME" gold fill, "[R] NEW VOYAGE" teal outline.
//   Footer hint 13px muted: "P — RESUME · R — NEW RUN · M — STAR CHART".
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var X = 320, Y = 140, W = 640, H = 440;

  function row(ctx, th, x, y, label, value, w) {
    th.text(ctx, label, x, y, th.font(13, 700), th.C.muted, 'left', 'alphabetic');
    th.text(ctx, value, x + w, y, th.font(17, 800), th.C.cream, 'right', 'alphabetic');
  }

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    var R = th.THESIS_REF;
    var ship = th.str(state, ['shipName'], R.shipName);
    var sol = th.num(state, ['sol', 'currentSol'], R.sol);
    var solsTotal = th.num(state, ['solsTotal'], R.solsTotal);
    var banked = th.num(state, ['banked'], R.banked);
    var goal = th.num(state, ['bankedGoal'], R.bankedGoal);
    var holdCharts = th.num(state, ['hold.charts', 'holdCharts'], R.holdCharts);
    var holdCount = th.num(state, ['hold.count', 'holdCount'], R.holdCount);
    var holdMax = th.num(state, ['hold.max', 'holdMax'], R.holdMax);
    var chain = th.num(state, ['chain', 'chainLevel'], R.chain);
    var oil = th.num(state, ['oil'], R.oil);
    var oilMax = th.num(state, ['oilMax'], R.oilMax);
    var feats = th.num(state, ['feats', 'featsDone'], R.feats);
    var featsTotal = th.num(state, ['featsTotal'], R.featsTotal);
    var sites = th.num(state, ['sites', 'sitesVisited'], R.sites);
    var sitesTotal = th.num(state, ['sitesTotal'], R.sitesTotal);
    var credits = th.num(state, ['credits'], R.credits);
    var darkSec = th.num(state, ['longDarkSec', 'longDarkSeconds'], R.longDarkSec);

    ctx.save();
    ctx.fillStyle = 'rgba(4, 18, 17, 0.78)';
    ctx.fillRect(0, 0, th.W, th.H);
    ctx.restore();

    th.panel(ctx, X, Y, W, H, {
      fill: th.C.panelDarker, stroke: th.C.gold, strokeWidth: 2, radius: 14
    });
    th.text(ctx, 'PAUSED — ' + ship, X + W / 2, Y + 52, th.headlineFont(30), th.C.gold, 'center', 'alphabetic');
    th.text(ctx, 'LONG DARK IN ' + th.fmtTime(darkSec) + ' · THE FOG WAITS FOR NO ONE',
      X + W / 2, Y + 80, th.font(14, 700), th.C.coralSoft, 'center', 'alphabetic');

    var lx = X + 60, rx = X + W / 2 + 20, colW = 230, y0 = Y + 130, step = 34;
    row(ctx, th, lx, y0, 'SOL', sol + '/' + solsTotal, colW);
    row(ctx, th, lx, y0 + step, 'BANKED', th.fmt(banked) + '/' + th.fmt(goal), colW);
    row(ctx, th, lx, y0 + 2 * step, 'HOLD AT RISK', th.fmt(holdCharts) + ' (' + holdCount + '/' + holdMax + ')', colW);
    row(ctx, th, lx, y0 + 3 * step, 'CHAIN', 'x' + chain, colW);
    row(ctx, th, rx, y0, 'OIL', Math.round(oil) + '/' + oilMax, colW);
    row(ctx, th, rx, y0 + step, 'FEATS', feats + '/' + featsTotal, colW);
    row(ctx, th, rx, y0 + 2 * step, 'SITES', sites + '/' + sitesTotal, colW);
    row(ctx, th, rx, y0 + 3 * step, 'CREDITS', th.fmt(credits), colW);

    th.button(ctx, X + 60, Y + H - 96, 250, 48, '[P] RESUME', null,
      { fill: th.C.gold, stroke: th.C.gold, labelSize: 18, labelColor: th.C.ink });
    th.button(ctx, X + W - 310, Y + H - 96, 250, 48, '[R] NEW VOYAGE', null,
      { fill: th.C.tealPanel, stroke: th.C.tealBright, labelSize: 18, labelColor: th.C.cream });
    th.text(ctx, 'P — RESUME · R — NEW RUN · M — STAR CHART',
      X + W / 2, Y + H - 22, th.font(13, 700), th.C.muted, 'center', 'alphabetic');
  }

  root.BOB.ui.pauseUi = { draw: draw, X: X, Y: Y, W: W, H: H };
})();
