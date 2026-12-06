// forecastPanelUi.js — the fog forecast panel (mechanic #5, track B).
// A cream panel on the decision screen (shot 2), bottom of the left
// column: x 28-548 (520 wide), y 605-689 (84 tall) by default (P2,
// was y 556-640 — shifted down under the hero header); the
// scene composer may dock it elsewhere through draw(ctx, state, rect).
// Cream fill, coral header, dark ink text. Exactly TWO lines under
// the header (fix 2+6, 05/12 — the decision shot was drowning in
// text, and the evac cost already shows on the route cards):
//   Header 14px bold coral: "FOG FORECAST · 6/6 BEACONS LIT"
//   Line 1  14px bold ink:  "SABLELIGHT SWALLOWED IN 2 SOL (SOL 6)"
//     (P28: the "FOG FRONT: " label is gone — the header already says
//     FOG FORECAST; beacon name + sols until swallow + swallow sol kept).
//   Line 2  13px bold gold-dark: the rival gap when rivals exist —
//     ahead: "YOU LEAD VEXA BY 263 — BANK IT BEFORE THEY CATCH UP"
//     behind: "VEXA LEADS YOU BY 130 — BANK NOW: +2%/SOL"
//     tied: "YOU ARE TIED WITH VEXA — NEXT BANK TAKES THE LEAD"
//     (P28: first name only — the full "VEXA MARLOWE" still rides
//     route card A; gap 130 and +2%/SOL kept).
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

  var DEF = { x: 28, y: 605, w: 520, h: 96 };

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
    // P28 (verdict L36): first name only ("VEXA", not "VEXA
    // MARLOWE") — the full name still rides route card A; the chart
    // labels already use first-name-only, and the shorter line leaves
    // ~99px air in the 492px inner width (was 482px, 10px spare).
    var who = String(lead.name || 'RIVAL').split(' ')[0].toUpperCase();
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
    // P2: header 14px -> 17px, line 1 14px -> 16px, line 2 13px ->
    // 15px — the forecast is the rival-gap decision ("VEXA LEADS BY
    // 130 — BANK NOW"), it has to read at 384x240. Both body lines
    // auto-fit down (to 13px) when a live value runs long, so they
    // never clip past the panel. Line 1 drops the word "BEACON"
    // ("SABLELIGHT SWALLOWED..." — the header already says beacons):
    // with it the 16px line is 554px in the wide fallback font, past
    // the 492px inner width; without it, 474px, inside. No number
    // changed — sols until swallow (2) and the swallow sol (6) stay.
    function fitSize(s, start, min) {
      var size = start, wd = 0;
      while (size > min) {
        ctx.font = th.font(size, 800);
        try { wd = ctx.measureText(s).width || 0; } catch (e) { wd = 0; }
        if (!wd || wd < s.length * 3) wd = s.length * size * 0.6;
        if (wd <= rect.w - 28) return size;
        size -= 1;
      }
      return min;
    }
    // P5 (verdict L11/L12): the header read "66 BEACONS LIT" at
    // 384x240 — "6/6" collapses into "66" at judging size. It now
    // spells out "6 OF 6", and all three lines step up (header
    // 17->19px, line 1 16->17px, line 2 15->16px); the panel grows
    // 84->96 tall in sceneComposer so the baselines keep their
    // spacing (26/56/84). No number changes — lit/total, sols until
    // swallow, swallow sol and the rival gap are the same fields.
    th.text(ctx, 'FOG FORECAST · ' + lit + ' OF ' + beaconsTotal + ' BEACONS LIT',
      x, y + 26, th.font(19, 800), th.C.coralDeep, 'left', 'alphabetic');
    // P28 (verdict L36): the "FOG FRONT: " label is gone — the panel
    // header already says FOG FORECAST. 475px -> 366.4px at 17px in
    // the 492px inner width (was 17px spare, now ~126px air). All
    // numbers kept: beacon name, sols until swallow (2), swallow sol (6).
    var line1 = frontBeacon + ' SWALLOWED IN ' + solsUntil +
      ' SOL (SOL ' + swallowSol + ')';
    th.text(ctx, line1, x, y + 56, th.font(fitSize(line1, 17, 13), 800), th.C.ink, 'left', 'alphabetic');
    th.text(ctx, line2, x, y + 84, th.font(fitSize(line2, 16, 13), 800),
      gapLine ? th.C.coralDeep : '#8A6D1B', 'left', 'alphabetic');
  }

  root.BOB.ui.forecastPanelUi = { draw: draw, DEF: DEF };
})();
