// topBar.js — the two-row top bar of shot 1.
// Fresh code, written from ARCHITECTURE.md + the reference shot 1.
// Measured from shot 1 (1280x720):
//   Row 1 is the one-rule banner (oneRuleBanner.js, y ~4-18).
//   Row 2 is this pill row, y 30-78 (48px tall):
//     CHAIN pill   x 70-182   label 11px / value 23px bold
//     HOLD pill    x 190-368  "HOLD 3/10 · AT RISK" / "+387"
//     BANKED pill  x 376-626  "BANKED +2%/SOL (WIN 1,000)" / "775/1,000"
//     OIL pill     x 636-806  "OIL TANK" / "66/100"
//     SOL pill     x 816-1016 "SOL 4/6 · LONG DARK" / "04:54"
//       (narrowed 266 -> 200, 05/12: its label is 132px at 11px bold
//       in the widest fallback font, so 200 still fits it; the freed
//       66px gives the feats block room to fit without running off
//       the canvas.)
//     FEATS block  right-aligned to x=1268, two lines:
//       "FEATS 29/60 · SITES 21/96" 15px bold gold, then
//       "REFITS 2/12 · CREDITS 576" 13px teal, over a dark backing
//       plate (x 1024-1278) so the text stays readable over the
//       bright planet / a beacon tower parked at the top edge.
// NOTE on the brief's "2 rows": the reference shot shows ONE pill row
// with the feats/refits block as its second line at the right end; the
// two visual rows of the whole top bar are the rule banner + this pill
// row. I matched the shot, not a second pill row (which would push the
// decision banner down and break shot 1).
// Every number is read from state (fallbacks = ARCHITECTURE thesis ref).
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var Y = 30, H = 48;

  function pill(ctx, th, x, w, label, value, valueColor, stroke) {
    th.panel(ctx, x, Y, w, H, {
      fill: th.C.panelDark, stroke: stroke || 'rgba(245, 185, 66, 0.55)',
      strokeWidth: 1.5, radius: 9, shadow: false
    });
    th.smallCaps(ctx, label, x + 14, Y + 18, 11, th.C.goldPale, 'left');
    th.text(ctx, value, x + 14, Y + 41, th.font(23, 800), valueColor || th.C.cream, 'left', 'alphabetic');
  }

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    var R = th.THESIS_REF;
    var chain = th.num(state, ['chain', 'chainLevel', 'chain.level'], R.chain);
    var holdCount = th.num(state, ['hold.count', 'holdCount'], R.holdCount);
    var holdMax = th.num(state, ['hold.max', 'holdMax'], R.holdMax);
    var holdCharts = th.num(state, ['hold.charts', 'holdCharts', 'hold.value'], R.holdCharts);
    var banked = th.num(state, ['banked'], R.banked);
    var goal = th.num(state, ['bankedGoal', 'goal'], R.bankedGoal);
    var oil = th.num(state, ['oil', 'oil.level'], R.oil);
    var oilMax = th.num(state, ['oilMax', 'oil.max'], R.oilMax);
    var sol = th.num(state, ['sol', 'currentSol'], R.sol);
    var solsTotal = th.num(state, ['solsTotal', 'totalSols'], R.solsTotal);
    var darkSec = th.num(state, ['longDarkSec', 'longDarkSeconds', 'darkSec'], R.longDarkSec);
    var feats = th.num(state, ['feats', 'featsDone', 'feats.done'], R.feats);
    var featsTotal = th.num(state, ['featsTotal', 'feats.total'], R.featsTotal);
    var sites = th.num(state, ['sites', 'sitesVisited', 'sites.visited'], R.sites);
    var sitesTotal = th.num(state, ['sitesTotal', 'sites.total'], R.sitesTotal);
    // refits is an ARRAY of id strings in live state (state.refits);
    // th.num() on an array returns the THESIS_REF fallback (2), so a
    // fresh run (refits []) wrongly showed 2/12 while the Refit Bay
    // (which reads the array) correctly showed 0/12. Count the array.
    var refitsRaw = th.pick(state, ['refits', 'refitsInstalled'], undefined);
    var refits = Array.isArray(refitsRaw) ? refitsRaw.length
      : th.num(state, ['refitsInstalled', 'refits.installed'], R.refits);
    var refitsTotal = th.num(state, ['refitsTotal', 'refits.total'], R.refitsTotal);
    var credits = th.num(state, ['credits'], R.credits);

    pill(ctx, th, 70, 112, 'CHAIN', 'x' + chain, th.C.gold, th.C.gold);
    pill(ctx, th, 190, 178, 'HOLD ' + holdCount + '/' + holdMax + ' · AT RISK',
      th.fmtSigned(holdCharts), th.C.green, 'rgba(127, 212, 193, 0.6)');
    pill(ctx, th, 376, 250, 'BANKED +2%/SOL (WIN ' + th.fmt(goal) + ')',
      th.fmt(banked) + '/' + th.fmt(goal), th.C.cream, 'rgba(245, 185, 66, 0.55)');
    pill(ctx, th, 636, 170, 'OIL TANK',
      Math.round(oil) + '/' + oilMax, th.C.tealBright, 'rgba(127, 212, 193, 0.6)');
    // SOL pill narrowed 266 -> 200 (see header): its label is 132px
    // at 11px bold in the widest fallback font, so 200 still fits it.
    pill(ctx, th, 816, 200, 'SOL ' + sol + '/' + solsTotal + ' · LONG DARK',
      th.fmtTime(darkSec), th.C.cream, 'rgba(245, 185, 66, 0.55)');

    // Right-hand feats block: right-aligned to x=1268 so 2-digit SITES
    // never runs off the canvas (was left-aligned at 1098: the FEATS
    // line is 221px at 15px bold in the widest fallback font, so it
    // ran to 1319 and 'SITES 21/96' lost its final '6'). At 15px the
    // line spans 1047-1268, clear of the SOL pill (ends 1016). A dark
    // backing plate keeps the gold/teal text readable over the bright
    // planet and any beacon tower parked at the top edge behind it.
    var featsLine = 'FEATS ' + feats + '/' + featsTotal + ' · SITES ' + sites + '/' + sitesTotal;
    var refitsLine = 'REFITS ' + refits + '/' + refitsTotal + ' · CREDITS ' + th.fmt(credits);
    th.panel(ctx, 1024, Y + 2, 254, 46, {
      fill: 'rgba(6, 28, 27, 0.85)', stroke: 'rgba(245, 185, 66, 0.25)',
      strokeWidth: 1, radius: 8, shadow: false
    });
    th.text(ctx, featsLine, 1268, Y + 18, th.font(15, 800), th.C.gold, 'right', 'alphabetic');
    th.text(ctx, refitsLine, 1268, Y + 40, th.font(13, 700), th.C.tealBright, 'right', 'alphabetic');
  }

  root.BOB.ui.topBar = { draw: draw, Y: Y, H: H };
})();
