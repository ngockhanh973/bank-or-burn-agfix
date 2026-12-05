// forecastPanelUi.js — the fog forecast panel.
// Fresh code, written from ARCHITECTURE.md + the reference shot 2.
// In shot 2 it is the cream panel at the bottom of the left column:
// x 28-548 (520 wide), y 556-640 (84 tall) inside the star-chart panel.
// Cream fill #F2E8D5, dark ink text, coral header. Geometry here is the
// default rect; draw(ctx, state, rect) accepts an override rect so the
// scene composer can dock it elsewhere (e.g. under the beacon panel).
//   Header 14px bold coral: "FOG FORECAST · 6/6 BEACONS LIT"
//   Line 1  14px bold ink:  "FOG FRONT: SABLELIGHT BEACON SWALLOWED IN 2 SOLS (SOL 6)"
//   Line 2  13px bold gold-dark: the rival gap when rivals exist —
//     "YOU LEAD VEXA MARLOWE BY 234 — BANK IT BEFORE THEY CATCH UP" —
//     otherwise the chain-if-two-more line (the old line 3).
// TWO LINES ONLY (fix 2+6, 05/12): the evac line and the find-2-more
// line were cut — the decision shot was drowning in text (I2) and the
// evac cost already shows on the route cards. Every number comes from
// state.forecast / state.rivals; fallbacks are the exact shot-2 lines.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var DEF = { x: 28, y: 556, w: 520, h: 84 };

  function draw(ctx, state, rect) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    rect = rect || DEF;
    var R = th.THESIS_REF;
    var f = th.pick(state, ['forecast'], {}) || {};
    var lit = th.num(state, ['forecast.beaconsLit', 'beaconsLit'], 6);
    var beaconsTotal = th.num(state, ['forecast.beaconsTotal', 'beaconsTotal'], 6);
    var frontBeacon = th.str(state, ['forecast.frontBeacon'], 'SABLELIGHT');
    var solsUntil = th.num(state, ['forecast.solsUntilSwallow'], 2);
    var swallowSol = th.num(state, ['forecast.swallowSol'], 6);
    var chainIfTwo = th.num(state, ['forecast.chainIfTwoMore'], 8);
    var gainIfTwo = th.num(state, ['forecast.gainIfTwoMore'], 410);
    var strandLoss = th.num(state, ['hold.charts', 'holdCharts'], R.holdCharts);
    var rivals = th.arr(state, ['rivals'], []);
    var rivalLine = null;
    if (rivals.length) {
      var lead = rivals[0];
      var gap = th.num(state, ['rivalGap'], null);
      if (gap === null && typeof lead.banked === 'number') {
        gap = th.num(state, ['banked'], R.banked) - lead.banked;
      }
      if (gap !== null && gap !== undefined) {
        // Fix 1 (b): the line follows the sign — the old text always
        // said YOU LEAD even when a rival bank had put them ahead.
        var who = String(lead.name || 'RIVAL').toUpperCase();
        if (gap > 0) {
          rivalLine = 'YOU LEAD ' + who + ' BY ' + th.fmt(gap) +
            ' — BANK IT BEFORE THEY CATCH UP';
        } else if (gap < 0) {
          rivalLine = who + ' LEADS YOU BY ' + th.fmt(-gap) +
            ' — BANK NOW OR PUSH ONE MORE LOOP';
        } else {
          rivalLine = 'YOU ARE TIED WITH ' + who + ' — NEXT BANK TAKES THE LEAD';
        }
      }
    }

    var h = rect.h;
    th.panel(ctx, rect.x, rect.y, rect.w, h, {
      fill: th.C.cream, stroke: th.C.coral, strokeWidth: 1.5, radius: 10, shadow: false
    });
    var x = rect.x + 14, y = rect.y;
    th.text(ctx, 'FOG FORECAST · ' + lit + '/' + beaconsTotal + ' BEACONS LIT',
      x, y + 22, th.font(14, 800), th.C.coralDeep, 'left', 'alphabetic');
    // Line 1 at 14px (was 16px): the 16px line is 614px in the wide
    // fallback font, 66px past its 520px panel and into the route-C
    // button (which the taller route cards now put on this row, y 615-629).
    // At 14px it is 537px in the fallback (ends x 579, 18px clear of the
    // button at x 597) and ~467px in Trebuchet (ends x 509, inside the
    // panel). No word or number changed.
    th.text(ctx, 'FOG FRONT: ' + frontBeacon + ' BEACON SWALLOWED IN ' + solsUntil +
      ' SOL (SOL ' + swallowSol + ')',
      x, y + 46, th.font(14, 800), th.C.ink, 'left', 'alphabetic');
    // Line 2: the rival gap (the decision that matters: bank now before
    // the rival catches up). With no rival data, the chain-if-two-more
    // line stands in so the panel still carries exactly two lines.
    var line2 = rivalLine ||
      ('IF YOU FIND 2 MORE: CHAIN x' + chainIfTwo + ', ' + th.fmtSigned(gainIfTwo) +
       ' — IF YOU STRAND: -' + th.fmt(strandLoss));
    th.text(ctx, line2, x, y + 68, th.font(13, 800),
      rivalLine ? th.C.coralDeep : '#8A6D1B', 'left', 'alphabetic');
    void f;
  }

  root.BOB.ui.forecastPanelUi = { draw: draw, DEF: DEF };
})();
