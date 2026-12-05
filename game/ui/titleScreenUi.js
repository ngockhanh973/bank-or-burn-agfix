// titleScreenUi.js — the start screen (C1 title gate).
// The thesis scene itself is the backdrop: the same render modules the
// live game uses (nebula, starfield, lantern star, ringed planet,
// worlds, fog banks, home beacon + the Pale Lantern through the camera,
// fog wall), dimmed by a vertical scrim that is darkest at the top
// (title zone) and bottom (prompt zone) so the ship stays visible
// mid-frame as the hero. On top, exactly four things, readable in one
// glance, all laid out from one table so the geometry lives in one
// place:
//   Title 84px gold, centred, y ~148: 'BANK OR BURN'
//   Mechanic line 20px cream, y ~208: 'BURN CHARTS TO FLY · CHAIN
//     FINDS TO MULTIPLY · BANK 1,000 OR LOSE IT ALL'
//   Goal 30px gold, y ~540: 'BANK 1,000 CHARTS TO WIN' (goal read
//     from state.winTarget) + '6 SOLS · THE LONG DARK ENDS THE RUN'
//   Pulsing gold button y 596-672: '[W] CAST OFF' / 'PRESS W / ENTER
//     / CLICK TO PLAY'
// Footer 12px muted, y ~700: content counts (24 systems · 96 sites ·
// 6 beacons · 60 feats · 12 refits), the same fixed facts as the page
// footer. Every number that can change (win goal, sols) comes from
// state; nothing here writes state. The loop owns the transition:
// W / Enter / click flips mode to 'play'.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var CX = 640;

  function nowMs() {
    if (typeof performance !== 'undefined' && performance && performance.now) {
      return performance.now();
    }
    return Date.now();
  }

  // Backdrop layers, far to near, in the same order sceneComposer
  // draws them (sky first, UI last). Each entry names a render module
  // and the method to call on it; a missing module degrades to a
  // darker sky instead of throwing. The camera pass wraps the world
  // layers (home beacon, ship, lantern light) so the beacon + ship
  // land mid-frame — resetRun already centred the camera on the ship.
  var SKY_LAYERS = [
    ['nebulaBackdrop', 'draw', 'render'],
    ['starfieldRender', 'draw', 'render'],
    ['lanternStar', 'draw', 'entities'],
    ['planetLimbRender', 'draw', 'render'],
    ['worldRender', 'draw', 'render'],
    ['ambientComets', 'draw', 'entities'],
    ['debrisDust', 'draw', 'entities'],
    ['fogRender', 'drawBanks', 'render']
  ];

  function callLayer(ctx, state, entry) {
    var bucket = entry[2] === 'render' ? (root.BOB.render || {}) : (root.BOB.entities || {});
    var mod = bucket[entry[0]];
    if (mod && typeof mod[entry[1]] === 'function') mod[entry[1]](ctx, state);
  }

  function drawBackground(ctx, state) {
    SKY_LAYERS.forEach(function (entry) { callLayer(ctx, state, entry); });
    var cam = root.BOB.core && root.BOB.core.camera;
    if (cam && cam.apply) cam.apply(ctx);
    callLayer(ctx, state, ['beaconRender', 'draw', 'render']);
    callLayer(ctx, state, ['shipRender', 'draw', 'render']);
    callLayer(ctx, state, ['lanternLight', 'draw', 'entities']);
    if (cam && cam.restore) cam.restore(ctx);
    // Threat on top of the world, under the UI.
    callLayer(ctx, state, ['fogRender', 'drawWall', 'render']);
  }

  // Scrim stops: darkest where the text sits (top + bottom), lightest
  // mid-frame so the ship and beacon stay visible as the hero.
  var SCRIM_STOPS = [
    [0.00, 'rgba(4, 16, 18, 0.80)'],
    [0.30, 'rgba(4, 16, 18, 0.48)'],
    [0.55, 'rgba(4, 16, 18, 0.32)'],
    [0.78, 'rgba(4, 16, 18, 0.58)'],
    [1.00, 'rgba(4, 16, 18, 0.84)']
  ];

  function drawScrim(ctx, th) {
    var g = ctx.createLinearGradient(0, 0, 0, th.H);
    SCRIM_STOPS.forEach(function (stop) { g.addColorStop(stop[0], stop[1]); });
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, th.W, th.H);
  }

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!ctx) return;
    drawBackground(ctx, state);
    if (!th) return;

    var goal = th.num(state, ['winTarget'], 1000);
    var sols = th.num(state, ['solsTotal'], 6);
    drawScrim(ctx, th);

    // All centred text rows, top to bottom. The title glows (shadow),
    // the rest are flat — the glow is applied only to the title row.
    var rows = [
      { text: 'BANK OR BURN', y: 148, font: th.headlineFont(84), color: th.C.gold, glow: true },
      { text: 'BURN CHARTS TO FLY · CHAIN FINDS TO MULTIPLY · BANK 1,000 OR LOSE IT ALL',
        y: 208, font: th.font(20, 800), color: th.C.cream },
      { text: 'BANK ' + th.fmt(goal) + ' CHARTS TO WIN', y: 540,
        font: th.headlineFont(30), color: th.C.gold },
      { text: sols + ' SOLS · THE LONG DARK ENDS THE RUN', y: 568,
        font: th.font(14, 700), color: th.C.muted },
      { text: '24 SYSTEMS · 96 SITES · 6 BEACONS · 60 FEATS · 12 REFITS', y: 700,
        font: th.font(12, 700), color: th.C.muted }
    ];
    rows.forEach(function (row) {
      if (row.glow) {
        ctx.save();
        ctx.shadowColor = 'rgba(245, 185, 66, 0.55)';
        ctx.shadowBlur = 26;
        th.text(ctx, row.text, CX, row.y, row.font, row.color, 'center', 'alphabetic');
        ctx.restore();
      } else {
        th.text(ctx, row.text, CX, row.y, row.font, row.color, 'center', 'alphabetic');
      }
    });

    // Gold rule under the mechanic line.
    ctx.save();
    ctx.strokeStyle = th.C.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CX - 200, 236);
    ctx.lineTo(CX + 200, 236);
    ctx.stroke();
    ctx.restore();

    // Cast-off button, gold fill, pulsing outer ring.
    var bx = CX - 300, by = 596, bw = 600, bh = 76;
    var pulse = 0.5 + 0.5 * Math.sin(nowMs() / 350);
    th.panel(ctx, bx, by, bw, bh, {
      fill: th.C.gold, stroke: th.C.goldPale, strokeWidth: 2, radius: 10
    });
    ctx.save();
    ctx.globalAlpha = 0.30 + 0.45 * pulse;
    ctx.strokeStyle = th.C.gold;
    ctx.lineWidth = 3;
    th.rr(ctx, bx - 6, by - 6, bw + 12, bh + 12, 14);
    ctx.stroke();
    ctx.restore();
    th.text(ctx, '[W] CAST OFF', CX, by + 32, th.font(24, 900), th.C.ink, 'center', 'alphabetic');
    th.text(ctx, 'PRESS W / ENTER / CLICK TO PLAY', CX, by + 58,
      th.font(13, 700), th.C.inkSoft, 'center', 'alphabetic');
  }

  root.BOB.ui.titleScreenUi = { draw: draw };
})();
