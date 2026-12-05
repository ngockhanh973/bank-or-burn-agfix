// discoveryLogUi.js — the discovery log panel, bottom left of shot 1.
// Fresh code, written from ARCHITECTURE.md + the reference shot 1.
// Measured from shot 1 (1280x720): panel x 16-400 (384 wide),
// y 595-700 (105 tall), dark teal fill, thin gold-teal border.
//   Header row baseline y ~614: "DISCOVERY LOG" 13px bold gold (left),
//   story callout italic 11px cream (right, one line, may truncate).
//   Log lines 13px cream, baselines y ~638 / 660 / 682, gold "•" bullet.
// Shows the 3 most recent lines from state.log (strings). The default
// lines are the exact shot-1 lines from ARCHITECTURE, used only when
// state.log is empty. state.storyCallout overrides the quote.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var X = 16, Y = 595, W = 384, H = 105;
  var DEFAULT_LINES = [
    'S4 Feat: ATLAS BURNER (29/60)',
    'S4 Burned 1 chart -> Brinegate (T4)',
    'S4 Hollow Star Sextant Crate +180 at chain x5'
  ];
  var DEFAULT_QUOTE = '"The fog took the last runner at chain x7. — Don\'t be the next."';

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    var lines = th.arr(state, ['log', 'discoveryLog', 'find.log'], []);
    if (!lines.length) lines = DEFAULT_LINES;
    var recent = lines.slice(-3);
    var quote = th.str(state, ['storyCallout', 'callout'], DEFAULT_QUOTE);

    th.panel(ctx, X, Y, W, H, {
      fill: th.C.panelDark, stroke: 'rgba(245, 185, 66, 0.4)',
      strokeWidth: 1.2, radius: 10, shadow: false
    });
    th.smallCaps(ctx, 'DISCOVERY LOG', X + 12, Y + 19, 13, th.C.gold, 'left');
    // Story callout, right-aligned, clipped to the panel width.
    ctx.save();
    ctx.beginPath(); ctx.rect(X + 128, Y + 4, W - 140, 20); ctx.clip();
    th.text(ctx, quote, X + W - 12, Y + 19, 'italic 11px "Trebuchet MS", Verdana, sans-serif',
      th.C.creamDim, 'right', 'alphabetic');
    ctx.restore();

    var i, y;
    for (i = 0; i < recent.length; i++) {
      y = Y + 43 + i * 22;
      th.text(ctx, '•', X + 12, y, th.font(13, 800), th.C.gold, 'left', 'alphabetic');
      th.text(ctx, String(recent[i]), X + 26, y, th.font(13, 600), th.C.cream, 'left', 'alphabetic');
    }
  }

  root.BOB.ui.discoveryLogUi = { draw: draw, X: X, Y: Y, W: W, H: H };
})();
