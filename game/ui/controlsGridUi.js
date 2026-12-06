// controlsGridUi.js — the 8-key controls grid, bottom right of shot 1.
// Fresh code, written from ARCHITECTURE.md + the reference shot 1.
// Measured from shot 1 (1280x720): panel x 745-1265 (520 wide),
// y 590-700 (110 tall), dark teal fill. 4 columns x 2 rows, cell
// ~122 wide x 48 tall, gap 8, first cell at x 753, y 598.
//   Key 16px bold gold, centred in the top half of the cell;
//   label 12px cream, centred in the bottom half. (P4: was 15/11px.)
//   Row 1: W Thrust · A/D Turn · S Brake · SPACE Scan Ping
//   Row 2: F Dock / Bank · M Star Chart · 1-3 Buy Refit · P/R Pause / New
// The key list is the fixed control scheme (DESIGN v2 §5c); the only
// state read is state.pressedKey, which highlights the key currently
// held down (gold fill) so the grid doubles as a live input readout.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var X = 745, Y = 590, W = 520, H = 110;
  var KEYS = [
    { key: 'W', label: 'Thrust' },
    { key: 'A / D', label: 'Turn' },
    { key: 'S', label: 'Brake' },
    { key: 'SPACE', label: 'Scan Ping' },
    { key: 'F', label: 'Dock / Bank' },
    { key: 'M', label: 'Star Chart' },
    { key: '1 - 3', label: 'Buy Refit' },
    { key: 'P / R', label: 'Pause / New' }
  ];

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    var pressed = th.str(state, ['pressedKey', 'input.pressedKey'], '');
    th.panel(ctx, X, Y, W, H, {
      fill: th.C.panelDark, stroke: 'rgba(245, 185, 66, 0.35)', strokeWidth: 1.2, radius: 10, shadow: false
    });
    var cellW = 122, cellH = 48, gap = 8, x0 = X + 8, y0 = Y + 8, i;
    for (i = 0; i < KEYS.length; i++) {
      var col = i % 4, row = Math.floor(i / 4);
      var cx = x0 + col * (cellW + gap), cy = y0 + row * (cellH + gap);
      var k = KEYS[i];
      var isDown = pressed && (pressed === k.key || k.key.split(' / ').indexOf(pressed) >= 0 ||
        (pressed === ' ' && k.key === 'SPACE'));
      th.panel(ctx, cx, cy, cellW, cellH, {
        fill: isDown ? 'rgba(245, 185, 66, 0.28)' : 'rgba(15, 46, 46, 0.9)',
        stroke: isDown ? th.C.gold : 'rgba(245, 185, 66, 0.35)',
        strokeWidth: isDown ? 2 : 1, radius: 7, shadow: false
      });
      // P4 (verdict L10): the grid was the last 11px type on shot 1.
      // Keys 15 -> 16px, labels 11 -> 12px — the widest label
      // ("Pause / New", ~62px at 12px) still fits the 122px cell.
      th.text(ctx, k.key, cx + cellW / 2, cy + 21, th.font(16, 800), th.C.gold, 'center', 'alphabetic');
      th.text(ctx, k.label, cx + cellW / 2, cy + 39, th.font(12, 600), th.C.cream, 'center', 'alphabetic');
    }
  }

  root.BOB.ui.controlsGridUi = { draw: draw, X: X, Y: Y, W: W, H: H, KEYS: KEYS };
})();
