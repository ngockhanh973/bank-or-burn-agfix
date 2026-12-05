// decisionBanner.js — the dilemma banner in the middle of shot 1.
// Fresh code, written from ARCHITECTURE.md + the reference shot 1.
// Measured from shot 1 (1280x720): dark panel x 225-1055 (830 wide),
// y 92-156 (64 tall), gold 2px border, radius 12.
//   Headline 25px bold cream, centred, baseline y ~120:
//     "CHAIN x6 — ONE MORE FIND +189 · STRAND -387"
//   Sub-line 14px bold gold, centred, baseline y ~144:
//     "BEST NOW: BANK AT CHAIN x6 — +387 SAFE, NEXT FIND ONLY +189"
// The +189 is NEVER changed (task rule): it is state.nextFind with the
// ARCHITECTURE thesis fallback 189, never a different constant.
// All other numbers come from state: chain, hold charts at risk.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var X = 225, Y = 92, W = 830, H = 64;

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    var R = th.THESIS_REF;
    var chain = th.num(state, ['chain', 'chainLevel', 'chain.level'], R.chain);
    var holdCharts = th.num(state, ['hold.charts', 'holdCharts', 'hold.value'], R.holdCharts);
    var nextFind = th.num(state, ['nextFind', 'chain.nextFind', 'forecast.nextFind'], R.nextFind);
    // Live advice line: state.diagnostic.bestNow wins when present.
    var bestNow = th.str(state, ['diagnostic.bestNow', 'advice', 'bestNow'], null);
    if (!bestNow) {
      bestNow = 'BEST NOW: BANK AT CHAIN x' + chain + ' — ' +
        th.fmtSigned(holdCharts) + ' SAFE, NEXT FIND ONLY ' + th.fmtSigned(nextFind);
    }

    th.panel(ctx, X, Y, W, H, {
      fill: 'rgba(7, 30, 29, 0.94)', stroke: th.C.gold, strokeWidth: 2, radius: 12
    });
    var headline = 'CHAIN x' + chain + ' — ONE MORE FIND ' + th.fmtSigned(nextFind) +
      ' · STRAND -' + th.fmt(holdCharts);
    th.text(ctx, headline, X + W / 2, Y + 30, th.headlineFont(25), th.C.cream, 'center', 'alphabetic');
    th.text(ctx, bestNow, X + W / 2, Y + 53, th.font(14, 700), th.C.gold, 'center', 'alphabetic');
  }

  root.BOB.ui.decisionBanner = { draw: draw, X: X, Y: Y, W: W, H: H };
})();
