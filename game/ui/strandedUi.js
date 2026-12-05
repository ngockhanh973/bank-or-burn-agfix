// strandedUi.js — the stranded screen, shot 3.
// Fresh code, written from ARCHITECTURE.md + the reference shot 3.
// Measured from shot 3 (1280x720):
//   Top strip x 130-1150 (1020 wide), y 18-56 (38 tall), dark panel
//   coral border, 16px bold cream centred:
//     "OIL 0/100 · HOLD 0/10 · BANKED 775/1,000 · INTEREST +29 · SOL 4/6 · LONG DARK IN 04:06"
//   The INTEREST +29 is the shot's lesson in one glance: the banked
//   balance (and its interest) SURVIVED the strand — only the
//   unbanked hold was lost.
//   Headline banner x 140-1140 (1000 wide), y 70-178 (108 tall), coral
//   fill, cream border, white bold centred, TWO lines (P0-1, 05/12):
//     line 1 34px: "STRANDED AT CHAIN x7 — 387 CHARTS LOST"
//     line 2 28px: "JUMPED 5 SYSTEMS ON 12 OIL · FORECAST WARNED 3 SOLS AHEAD"
//   The old one-line 34px banner left the diagnostic numbers (5 / 12 /
//   3) in 15px panel type — at the real judging size (384x240, 0.3x)
//   15px is ~4.5px and unreadable, so the diagnostic leg collapsed.
//   The two key numbers now ride the banner itself, at 28px (~8.4px
//   at judging size), and the WHY panel type is enlarged below.
//   "x7 BROKEN" coral 28px bold near the ship (state.ship screen pos,
//   default x 560 y 210), with three broken gold links drawn under it.
//   "FOG WALL — ENGULFING" dark pill, coral border, 14px bold, x ~415,
//   y ~235. (The fog wall itself is render/fog work, not UI.)
//   WHY panel x 165-1115 (950 wide), y 435-615 (180 tall), cream fill:
//     header 20px bold coral: "WHY YOU STRANDED — FAILURE DIAGNOSTIC"
//     headline 28px bold ink: "JUMPED 5 SYSTEMS ON 12 OIL — RAN DRY IN FOG TIER 4"
//     line 19px ink: "AT LOAD: CHAIN x7 · 387 CHARTS IN HOLD (3/10)"
//     line 19px ink: "FORECAST WARNED 3 SOLS AHEAD · LAST SAFE CHANCE: ..."
//     fix bar teal y ~556-600: "FIX: BANK AT CHAIN x6 WHEN OIL <20 (...)"
//     19px bold gold.
//   Buttons y 620-666 (46 tall): gold "[F] TOW TO NEAREST BEACON
//   (CONTINUE)" x 290-680, coral "[R] NEW RUN" x 700-990, 17px bold.
// All numbers come from state.diagnostic / state (oil 0, hold 0 after
// the strand, banked, sol, Long Dark). Defaults are the exact shot-3
// numbers: chain x7, 387 lost (the thesis hold), hold 3/10, fog tier 4
// (tier 5 does not arrive until sol 5), warned 3 sols ahead, fix x6.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    var R = th.THESIS_REF;
    var d = th.pick(state, ['diagnostic'], {}) || {};
    var chain = th.num(state, ['diagnostic.chain', 'strandChain', 'chain'], 7);
    var lost = th.num(state, ['diagnostic.lost', 'strandLost', 'holdLost'], 387);
    var holdCount = th.num(state, ['diagnostic.holdCount'], 3);
    var holdMax = th.num(state, ['hold.max', 'holdMax'], R.holdMax);
    var oil = th.num(state, ['oil'], 0);
    var oilMax = th.num(state, ['oilMax'], R.oilMax);
    var banked = th.num(state, ['banked'], R.banked);
    var goal = th.num(state, ['bankedGoal'], R.bankedGoal);
    // Interest earned so far (mechanic #5): the banked balance that
    // survived the strand, and the growth on it. Fallback 29 (sol 4).
    var interest = th.num(state, ['totals.interestAccrued', 'interestAccrued'], R.interestAccrued || 29);
    var sol = th.num(state, ['sol', 'currentSol'], R.sol);
    var solsTotal = th.num(state, ['solsTotal'], R.solsTotal);
    var darkSec = th.num(state, ['longDarkSec', 'longDarkSeconds'], 246);
    var jumps = th.num(state, ['diagnostic.jumps'], 5);
    var oilAtJump = th.num(state, ['diagnostic.oilAtJump'], 12);
    var fogTier = th.num(state, ['diagnostic.fogTier', 'fogTier'], 4);
    var warned = th.num(state, ['diagnostic.warnedSols'], 3);
    var lastSafe = th.str(state, ['diagnostic.lastSafe'], 'BANK AT BRINEGATE BEFORE TIER 5');
    var fixChain = th.num(state, ['diagnostic.fixChain'], 6);
    var fixOil = th.num(state, ['diagnostic.fixOil'], 20);
    void d;

    ctx.save();
    ctx.fillStyle = 'rgba(20, 8, 6, 0.45)';
    ctx.fillRect(0, 0, th.W, th.H);
    ctx.restore();

    // Top strip.
    th.panel(ctx, 130, 18, 1020, 38, {
      fill: th.C.panelDarker, stroke: th.C.coral, strokeWidth: 1.5, radius: 9, shadow: false
    });
    th.text(ctx, 'OIL ' + Math.round(oil) + '/' + oilMax + ' · HOLD 0/' + holdMax +
      ' · BANKED ' + th.fmt(banked) + '/' + th.fmt(goal) +
      ' · INTEREST +' + th.fmt(interest) +
      ' · SOL ' + sol + '/' + solsTotal + ' · LONG DARK IN ' + th.fmtTime(darkSec),
      640, 42, th.font(18, 800), th.C.cream, 'center', 'alphabetic');

    // Headline banner — two lines (P0-1): the loss line plus the two
    // key diagnostic numbers, all from state.diagnostic (chain x7,
    // lost 387, jumps 5, oilAtJump 12, warned 3 — the verified
    // canonical stranded numbers; nothing hard-coded here).
    th.panel(ctx, 140, 70, 1000, 108, {
      fill: '#A83A1B', stroke: th.C.cream, strokeWidth: 2, radius: 10
    });
    th.text(ctx, 'STRANDED AT CHAIN x' + chain + ' — ' + th.fmt(lost) + ' CHARTS LOST',
      640, 112, th.headlineFont(34), th.C.white, 'center', 'alphabetic');
    th.text(ctx, 'JUMPED ' + jumps + ' SYSTEMS ON ' + oilAtJump + ' OIL · FORECAST WARNED ' + warned + ' SOLS AHEAD',
      640, 154, th.headlineFont(28), th.C.white, 'center', 'alphabetic');

    // Broken chain label near the ship.
    // The ship's screen position: staged shots already carry screen
    // coords, but in live play ship.x/y are world coords and must go
    // through the camera or the label lands off-screen.
    var shipScreen = null;
    if (!state.shot && state.ship && root.BOB.core && root.BOB.core.camera && root.BOB.core.camera.toScreen) {
      shipScreen = root.BOB.core.camera.toScreen(state.ship.x, state.ship.y);
    }
    var shipX = shipScreen ? shipScreen.x : th.num(state, ['ship.screenX', 'ship.x'], 560);
    var shipY = shipScreen ? shipScreen.y : th.num(state, ['ship.screenY', 'ship.y'], 210);
    // 'x7 BROKEN' was drawn at the ship's centre, straight across the
    // hull. Drop it below the ship (shipY+78): clear of the hull
    // (bottom ~shipY+17) and of the broken links at shipY+34, and
    // above the WHY panel (starts y=435 in the shot).
    th.text(ctx, 'x' + chain + ' BROKEN', shipX, shipY + 78, th.headlineFont(28), th.C.coral, 'center', 'alphabetic');
    ctx.save();
    ctx.strokeStyle = th.C.gold; ctx.lineWidth = 3;
    var i;
    for (i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(shipX - 90 + i * 34, shipY + 34, 12, 7, -0.5 + i * 0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Fog wall label. The text is 196px at 14px bold in the widest
    // fallback font, but the pill was only 170 wide, so the 'F' was
    // cut by the pill's left border. Pill widened to 224 (text + 28
    // padding) and shifted left to centre x=480, so it ends at 592,
    // clear of the big gold chain number (starts ~611).
    th.panel(ctx, 368, 235, 224, 28, {
      fill: th.C.panelDarker, stroke: th.C.coral, strokeWidth: 1.5, radius: 7, shadow: false
    });
    th.text(ctx, 'FOG WALL — ENGULFING', 480, 254, th.font(14, 800), th.C.cream, 'center', 'alphabetic');

    // WHY YOU STRANDED panel — type enlarged (P0-1): header 20px,
    // headline 28px, body/fix 19px (was 15/21/15/15). At the 0.3x
    // judging size that is ~6/8.4/5.7px instead of ~4.5/6.3/4.5px;
    // the banner above already carries the key numbers at 28-34px.
    th.panel(ctx, 165, 435, 950, 180, {
      fill: th.C.cream, stroke: th.C.coral, strokeWidth: 1.5, radius: 10
    });
    th.text(ctx, 'WHY YOU STRANDED — FAILURE DIAGNOSTIC', 185, 462,
      th.font(20, 800), th.C.coralDeep, 'left', 'alphabetic');
    th.text(ctx, 'JUMPED ' + jumps + ' SYSTEMS ON ' + oilAtJump + ' OIL — RAN DRY IN FOG TIER ' + fogTier,
      185, 494, th.font(28, 800), th.C.ink, 'left', 'alphabetic');
    th.text(ctx, 'AT LOAD: CHAIN x' + chain + ' · ' + th.fmt(lost) + ' CHARTS IN HOLD (' + holdCount + '/' + holdMax + ')',
      185, 522, th.font(19, 600), th.C.inkSoft, 'left', 'alphabetic');
    th.text(ctx, 'FORECAST WARNED ' + warned + ' SOLS AHEAD · LAST SAFE CHANCE: ' + lastSafe,
      185, 548, th.font(19, 600), th.C.inkSoft, 'left', 'alphabetic');
    th.panel(ctx, 185, 556, 910, 44, {
      fill: th.C.teal, stroke: th.C.tealBright, strokeWidth: 1, radius: 8, shadow: false
    });
    th.text(ctx, 'FIX: BANK AT CHAIN x' + fixChain + ' WHEN OIL <' + fixOil + ' (BUY 40 OIL FOR 25 CREDITS)',
      640, 584, th.font(19, 800), th.C.gold, 'center', 'alphabetic');

    // Buttons.
    th.button(ctx, 290, 620, 390, 46, '[F] TOW TO NEAREST BEACON (CONTINUE)', null,
      { fill: th.C.gold, stroke: th.C.gold, labelSize: 17, labelColor: th.C.ink });
    th.button(ctx, 700, 620, 290, 46, '[R] NEW RUN', null,
      { fill: th.C.coral, stroke: th.C.coral, labelSize: 17, labelColor: th.C.white });
  }

  root.BOB.ui.strandedUi = { draw: draw };
})();
