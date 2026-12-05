// decisionBanner.js — the dilemma banner in the middle of shot 1.
// (Mechanic #5, track B: the advice line now prices the interest.)
// Dark panel x 225-1055 (830 wide), y 92-156 (64 tall), gold 2px
// border, radius 12. Live play only — the thesis shot replaces this
// banner with the hero band (thesisHeroUi), so this module draws in
// play / paused, never in thesis mode.
//   Headline 25px bold cream, centred, baseline y ~120:
//     "CHAIN x6 — ONE MORE FIND +189 · STRAND -387"
//   Sub-line 14px bold gold, centred, baseline y ~144:
//     "BEST NOW: BANK AT CHAIN x6 — +387 SAFE + 16/SOL INTEREST"
// The +189 is NEVER changed (task rule): it is state.nextFind with
// the ARCHITECTURE thesis fallback 189, never a different constant.
// The sub-line is the bank-vs-push advice WITH the interest priced
// in: banking the hold also starts the whole banked balance earning
// +2%/sol (at banked 775 that is +16 next sol), so "bank now" is
// growth as well as safety. state.diagnostic.bestNow (live advice)
// wins when present; otherwise the fallback below is built from
// state: chain, hold charts at risk, banked.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var X = 225, Y = 92, W = 830, H = 64;

  // Interest the banked balance earns next sol, whole charts. Same
  // rounding as bankInterest.interestFor; computed here so the banner
  // never depends on that module's load order.
  function nextSolInterest(banked) {
    var b = (typeof banked === 'number' && !isNaN(banked)) ? banked : 0;
    if (b <= 0) return 0;
    var r = 0.02;
    try {
      var c = root.BOB && root.BOB.core && root.BOB.core.constants;
      if (c && typeof c.INTEREST_RATE === 'number') r = c.INTEREST_RATE;
    } catch (e) { /* keep 0.02 */ }
    return Math.round(b * r);
  }

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    var R = th.THESIS_REF;
    var chain = th.num(state, ['chain', 'chainLevel', 'chain.level'], R.chain);
    var holdCharts = th.num(state, ['hold.charts', 'holdCharts', 'hold.value'], R.holdCharts);
    var nextFind = th.num(state, ['nextFind', 'chain.nextFind', 'forecast.nextFind'], R.nextFind);
    var banked = th.num(state, ['banked'], R.banked);
    var perSol = nextSolInterest(banked);
    // Live advice line: state.diagnostic.bestNow wins when present.
    var bestNow = th.str(state, ['diagnostic.bestNow', 'advice', 'bestNow'], null);
    if (!bestNow) {
      bestNow = 'BEST NOW: BANK AT CHAIN x' + chain + ' — ' +
        th.fmtSigned(holdCharts) + ' SAFE + ' + perSol + '/SOL INTEREST';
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
