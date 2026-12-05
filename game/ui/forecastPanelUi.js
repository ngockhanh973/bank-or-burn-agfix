// forecastPanelUi.js — the fog forecast panel (mechanic #5, track B).
// A cream panel on the decision screen (shot 2), bottom of the left
// column: x 28-548 (520 wide), y 556-640 (84 tall) by default; the
// scene composer may dock it elsewhere through draw(ctx, state, rect).
// Cream fill, coral header, dark ink text. Exactly TWO lines under
// the header (fix 2+6, 05/12 — the decision shot was drowning in
// text, and the evac cost already shows on the route cards):
//   Header 14px bold coral: "FOG FORECAST · 6/6 BEACONS LIT"
//   Line 1  14px bold ink:  "FOG FRONT: SABLELIGHT BEACON SWALLOWED IN 2 SOLS (SOL 6)"
//   Line 2  13px bold gold-dark: the rival gap when rivals exist —
//     ahead: "YOU LEAD VEXA MARLOWE BY 263 — BANK IT BEFORE THEY CATCH UP"
//     behind: "VEXA MARLOWE LEADS YOU BY 130 — BANK NOW: +2%/SOL"
//     tied: "YOU ARE TIED WITH VEXA MARLOWE — NEXT BANK TAKES THE LEAD"
//   The behind-case carries the bank-interest reason to bank NOW:
//   the banked balance earns +2% every sol, so banking is not just
//   safety — it is growth. With no rival data, line 2 falls back to
//   the chain-if-two-more line ("IF YOU FIND 2 MORE: CHAIN x8, +410
//   — IF YOU STRAND: -387").
// Every number comes from state.forecast / state.rivals / state.banked;
// fallbacks are the exact shot-2 lines (gap 130, banked 775).
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var DEF = { x: 28, y: 556, w: 520, h: 84 };

  // The rival gap line, or null when there is no rival to compare
  // against. gap > 0 means the player leads; gap < 0 means the named
  // rival leads. The gap is read from state.rivalGap when present,
  // else computed as player banked minus the first rival's banked.
  function rivalGapLine(state, th, R) {
    var rivals = th.arr(state, ['rivals'], []);
    if (!rivals.length) return null;
    var lead = rivals[0];
    var gap = th.num(state, ['rivalGap'], null);
    if (gap === null && typeof lead.banked === 'number') {
      gap = th.num(state, ['banked'], R.banked) - lead.banked;
    }
    if (gap === null || gap === undefined) return null;
    var who = String(lead.name || 'RIVAL').toUpperCase();
    if (gap > 0) {
      return 'YOU LEAD ' + who + ' BY ' + th.fmt(gap) +
        ' — BANK IT BEFORE THEY CATCH UP';
    }
    if (gap < 0) {
      // Behind: bank now — the banked balance earns +2%/sol, so the
      // bank is growth as well as safety. (Shot 2: Vexa leads by 130.)
      return who + ' LEADS YOU BY ' + th.fmt(-gap) + ' — BANK NOW: +2%/SOL';
    }
    return 'YOU ARE TIED WITH ' + who + ' — NEXT BANK TAKES THE LEAD';
  }

  function draw(ctx, state, rect) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    rect = rect || DEF;
    var R = th.THESIS_REF;
    var lit = th.num(state, ['forecast.beaconsLit', 'beaconsLit'], 6);
    var beaconsTotal = th.num(state, ['forecast.beaconsTotal', 'beaconsTotal'], 6);
    var frontBeacon = th.str(state, ['forecast.frontBeacon'], 'SABLELIGHT');
    var solsUntil = th.num(state, ['forecast.solsUntilSwallow'], 2);
    var swallowSol = th.num(state, ['forecast.swallowSol'], 6);
    var chainIfTwo = th.num(state, ['forecast.chainIfTwoMore'], 8);
    var gainIfTwo = th.num(state, ['forecast.gainIfTwoMore'], 410);
    var strandLoss = th.num(state, ['hold.charts', 'holdCharts'], R.holdCharts);

    var gapLine = rivalGapLine(state, th, R);
    var line2 = gapLine ||
      ('IF YOU FIND 2 MORE: CHAIN x' + chainIfTwo + ', ' + th.fmtSigned(gainIfTwo) +
       ' — IF YOU STRAND: -' + th.fmt(strandLoss));

    th.panel(ctx, rect.x, rect.y, rect.w, rect.h, {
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
    th.text(ctx, line2, x, y + 68, th.font(13, 800),
      gapLine ? th.C.coralDeep : '#8A6D1B', 'left', 'alphabetic');
  }

  root.BOB.ui.forecastPanelUi = { draw: draw, DEF: DEF };
})();
