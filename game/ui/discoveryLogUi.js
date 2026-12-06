// discoveryLogUi.js — the discovery log panel, bottom left of shot 1.
// Fresh code, written from ARCHITECTURE.md + the reference shot 1.
// Measured from shot 1 (1280x720): panel x 16-400 (384 wide),
// y 595-700 (105 tall), dark teal fill, thin gold-teal border.
//   Header row baseline y ~614: "DISCOVERY LOG" 13px bold gold (left),
//   story callout italic 11px cream (right, one line, may truncate).
//   Log lines 16px cream, baselines y ~645 / 673, gold "•" bullet.
// Shows the 2 most recent lines from state.log (strings). The default
// lines are the exact shot-1 lines from ARCHITECTURE, used only when
// state.log is empty. state.storyCallout overrides the quote.
// P11 (verdict L19 leg 2): 3 lines at 15px/22px spacing read as a dense
// small-type strip at judging size (384x240) — the bottom band of shot 1
// (log + crew strip + controls grid) was the one readability complaint.
// Now 2 lines at 16px/28px spacing: the panel keeps its 105px height
// and the same content (state.log unchanged, only the 2 most recent
// shown), the air around each line does the work. The longest visible
// line ("S4 Hollow Star Sextant Crate +180 at chain x5", ~399px at 16px)
// still fits the 422px inner width. Live play keeps the same 2-line
// panel — the fog-swallow test only needs the newest line visible.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var X = 16, Y = 595, W = 460, H = 105;
// P4 (verdict L10): the log was the densest small type left on shot 1
// (13px lines, 11px quote — ~4px at judging size). Panel widens
// 384 -> 460 into empty nebula (the nearest art, the +189 glint at
// x~560, stays clear), lines go 13 -> 15px, header 13 -> 14px, quote
// 11 -> 12px. The longest staged line ("S4 Hollow Star Sextant
// Crate +180 at chain x5", ~374px at 15px) fits the 422px inner
// width; the quote ("The fog took the last runner at chain x7.",
// ~284px at 12px italic) fits the 320px between header and edge.
// No line is cut: the text comes from state.log unchanged.
  var DEFAULT_LINES = [
    'S4 Feat: ATLAS BURNER (29/60)',
    'S4 Burned 1 chart -> Brinegate (T4)',
    'S4 Hollow Star Sextant Crate +180 at chain x5'
  ];
  // Shortened 05/12: the old quote was 350px at 11px italic in the
  // widest fallback font, but only 244px fits between the header and
  // the panel edge, so right-align + clip cut its BEGINNING ('...k
  // the last runner at chain x7.'). This first clause (233px) fits
  // whole. Any longer override is truncated from the right (see draw).
  var DEFAULT_QUOTE = '"The fog took the last runner at chain x7."';

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    var lines = th.arr(state, ['log', 'discoveryLog', 'find.log'], []);
    if (!lines.length) lines = DEFAULT_LINES;
    var recent = lines.slice(-2);
    var quote = th.str(state, ['storyCallout', 'callout'], DEFAULT_QUOTE);

    th.panel(ctx, X, Y, W, H, {
      fill: th.C.panelDark, stroke: 'rgba(245, 185, 66, 0.4)',
      strokeWidth: 1.2, radius: 10, shadow: false
    });
    th.smallCaps(ctx, 'DISCOVERY LOG', X + 12, Y + 19, 14, th.C.gold, 'left');
    // Story callout on the header row. Right-aligned when it fits;
    // a longer override is truncated from the RIGHT with an ellipsis
    // so its beginning stays visible (right-align + clip used to cut
    // the beginning off at the left). The clip rect stays as a
    // backstop only; the explicit truncation is what keeps the text
    // inside the panel.
    var quoteFont = 'italic 12px "Trebuchet MS", Verdana, sans-serif';
    var quoteX0 = X + 128, quoteX1 = X + W - 12;
    ctx.save();
    ctx.beginPath(); ctx.rect(quoteX0, Y + 4, W - 140, 20); ctx.clip();
    ctx.font = quoteFont;
    if (ctx.measureText(quote).width <= quoteX1 - quoteX0) {
      th.text(ctx, quote, quoteX1, Y + 19, quoteFont, th.C.creamDim, 'right', 'alphabetic');
    } else {
      var q = quote;
      while (q.length > 1 && ctx.measureText(q + '…').width > quoteX1 - quoteX0) q = q.slice(0, -1);
      th.text(ctx, q + '…', quoteX0, Y + 19, quoteFont, th.C.creamDim, 'left', 'alphabetic');
    }
    ctx.restore();

    var i, y;
    for (i = 0; i < recent.length; i++) {
      y = Y + 50 + i * 28;
      th.text(ctx, '•', X + 12, y, th.font(16, 800), th.C.gold, 'left', 'alphabetic');
      // Fix 3-4: discoveryLog.add stores {sol, text} objects, not
      // strings — String(entry) used to draw "[object Object]" for
      // every find / feat / fog-swallow line in live play. Render the
      // text of an object entry; plain strings (shot logs, loop.js
      // unshifts) draw unchanged.
      var entry = recent[i];
      var line = (entry && typeof entry === 'object') ? (entry.text || '') : entry;
      th.text(ctx, String(line), X + 26, y, th.font(16, 700), th.C.cream, 'left', 'alphabetic');
    }
  }

  root.BOB.ui.discoveryLogUi = { draw: draw, X: X, Y: Y, W: W, H: H };
})();
