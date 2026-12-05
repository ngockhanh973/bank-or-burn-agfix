// forecastPanelUi.js — the fog forecast panel.
// Fresh code, written from ARCHITECTURE.md + the reference shot 2.
// In shot 2 it is the cream panel at the bottom of the left column:
// x 28-548 (520 wide), y 572-652 (80 tall) inside the star-chart panel.
// Cream fill #F2E8D5, dark ink text, coral header. Geometry here is the
// default rect; draw(ctx, state, rect) accepts an override rect so the
// scene composer can dock it elsewhere (e.g. under the beacon panel).
//   Header 14px bold coral: "FOG FORECAST · 6/6 BEACONS LIT"
//   Line 1  14px bold ink:  "FOG FRONT: SABLELIGHT BEACON SWALLOWED IN 1 SOL (SOL 5)"
//     (16px before the 05/12 cosmetic fix — it ran 66px past its panel
//     into the route-C button in the wide fallback font; 14px clears it.)
//   Line 2  13px ink:      "EVACUATE OUTER VERGE NOW (+2 CHARTS BURN TO DRIFTSPIRE)"
//   Line 3  13px bold gold-dark: "IF YOU FIND 2 MORE: CHAIN x8, +410 — IF YOU STRAND: -387"
//   Rival line (only when state.rivals exists): "YOU LEAD <name> BY <n> —
//     BANK IT BEFORE THEY CATCH UP"
// Every number comes from state.forecast / state.rivals; fallbacks are
// the exact shot-2 lines.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var DEF = { x: 28, y: 572, w: 520, h: 96 };

  function draw(ctx, state, rect) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    rect = rect || DEF;
    var R = th.THESIS_REF;
    var f = th.pick(state, ['forecast'], {}) || {};
    var lit = th.num(state, ['forecast.beaconsLit', 'beaconsLit'], 6);
    var beaconsTotal = th.num(state, ['forecast.beaconsTotal', 'beaconsTotal'], 6);
    var frontBeacon = th.str(state, ['forecast.frontBeacon'], 'SABLELIGHT');
    var solsUntil = th.num(state, ['forecast.solsUntilSwallow'], 1);
    var swallowSol = th.num(state, ['forecast.swallowSol'], 5);
    var evacCost = th.num(state, ['forecast.evacBurn'], 2);
    var evacTarget = th.str(state, ['forecast.evacTarget'], 'DRIFTSPIRE');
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
        rivalLine = 'YOU LEAD ' + String(lead.name || 'RIVAL').toUpperCase() +
          ' BY ' + th.fmt(Math.abs(gap)) + ' — BANK IT BEFORE THEY CATCH UP';
      }
    }

    var h = rivalLine ? rect.h + 20 : rect.h;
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
    th.text(ctx, 'EVACUATE OUTER VERGE NOW (+' + evacCost + ' CHARTS BURN TO ' + evacTarget + ')',
      x, y + 68, th.font(13, 600), th.C.inkSoft, 'left', 'alphabetic');
    th.text(ctx, 'IF YOU FIND 2 MORE: CHAIN x' + chainIfTwo + ', ' + th.fmtSigned(gainIfTwo) +
      ' — IF YOU STRAND: -' + th.fmt(strandLoss),
      x, y + 90, th.font(13, 800), '#8A6D1B', 'left', 'alphabetic');
    if (rivalLine) {
      th.text(ctx, rivalLine, x, y + 112, th.font(13, 800), th.C.coralDeep, 'left', 'alphabetic');
    }
    void f;
  }

  root.BOB.ui.forecastPanelUi = { draw: draw, DEF: DEF };
})();
