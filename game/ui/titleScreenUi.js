// titleScreenUi.js — the start screen (C1 title gate).
// Fresh code, written from ARCHITECTURE.md + the thesis shot.
// Geometry (1280x720): the thesis scene itself is the backdrop — the
// same render modules the live game uses (nebula, starfield, lantern
// star, ringed planet, worlds, fog banks, home beacon + the Pale
// Lantern through the camera, fog wall) — dimmed by a vertical scrim
// that is darkest at the top (title zone) and bottom (prompt zone) so
// the ship stays visible mid-frame as the hero. On top, exactly four
// things, readable in one glance:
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

  // The thesis backdrop, reusing the live render modules in the same
  // layer order as sceneComposer (far to near, UI last). Each module is
  // guarded so a missing render module degrades to a darker sky instead
  // of throwing. The camera is already centred on the ship by
  // resetRun, so the beacon + ship land mid-frame.
  function drawBackground(ctx, state) {
    var R = root.BOB.render || {};
    var E = root.BOB.entities || {};
    // Far (screen space: the sky never scrolls).
    if (R.nebulaBackdrop && R.nebulaBackdrop.draw) R.nebulaBackdrop.draw(ctx, state);
    if (R.starfieldRender && R.starfieldRender.draw) R.starfieldRender.draw(ctx, state);
    if (E.lanternStar && E.lanternStar.draw) E.lanternStar.draw(ctx, state);
    if (R.planetLimbRender && R.planetLimbRender.draw) R.planetLimbRender.draw(ctx, state);
    // Middle (screen space: fixed worlds, comets, dust, fog banks).
    if (R.worldRender && R.worldRender.draw) R.worldRender.draw(ctx, state);
    if (E.ambientComets && E.ambientComets.draw) E.ambientComets.draw(ctx, state);
    if (E.debrisDust && E.debrisDust.draw) E.debrisDust.draw(ctx, state);
    if (R.fogRender && R.fogRender.drawBanks) R.fogRender.drawBanks(ctx, state);
    // World (camera): home beacon, the Pale Lantern, lantern light.
    var cam = root.BOB.core && root.BOB.core.camera;
    if (cam && cam.apply) cam.apply(ctx);
    if (R.beaconRender && R.beaconRender.draw) R.beaconRender.draw(ctx, state);
    if (R.shipRender && R.shipRender.draw) R.shipRender.draw(ctx, state);
    if (E.lanternLight && E.lanternLight.draw) E.lanternLight.draw(ctx, state);
    if (cam && cam.restore) cam.restore(ctx);
    // Threat on top of the world, under the UI.
    if (R.fogRender && R.fogRender.drawWall) R.fogRender.drawWall(ctx, state);
  }

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!ctx) return;
    drawBackground(ctx, state);
    if (!th) return;

    var goal = th.num(state, ['winTarget'], 1000);
    var sols = th.num(state, ['solsTotal'], 6);

    // Scrim: darkest where the text sits (top + bottom), lightest
    // mid-frame so the ship and beacon stay visible as the hero.
    var g = ctx.createLinearGradient(0, 0, 0, th.H);
    g.addColorStop(0, 'rgba(4, 16, 18, 0.80)');
    g.addColorStop(0.30, 'rgba(4, 16, 18, 0.48)');
    g.addColorStop(0.55, 'rgba(4, 16, 18, 0.32)');
    g.addColorStop(0.78, 'rgba(4, 16, 18, 0.58)');
    g.addColorStop(1, 'rgba(4, 16, 18, 0.84)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, th.W, th.H);

    // Title.
    ctx.save();
    ctx.shadowColor = 'rgba(245, 185, 66, 0.55)';
    ctx.shadowBlur = 26;
    th.text(ctx, 'BANK OR BURN', CX, 148, th.headlineFont(84), th.C.gold, 'center', 'alphabetic');
    ctx.restore();

    // One-line mechanic.
    th.text(ctx, 'BURN CHARTS TO FLY · CHAIN FINDS TO MULTIPLY · BANK 1,000 OR LOSE IT ALL',
      CX, 208, th.font(20, 800), th.C.cream, 'center', 'alphabetic');

    // Gold rule under the mechanic line.
    ctx.save();
    ctx.strokeStyle = th.C.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CX - 200, 236);
    ctx.lineTo(CX + 200, 236);
    ctx.stroke();
    ctx.restore();

    // Goal: the win number, then the run clock that threatens it.
    th.text(ctx, 'BANK ' + th.fmt(goal) + ' CHARTS TO WIN', CX, 540,
      th.headlineFont(30), th.C.gold, 'center', 'alphabetic');
    th.text(ctx, sols + ' SOLS · THE LONG DARK ENDS THE RUN', CX, 568,
      th.font(14, 700), th.C.muted, 'center', 'alphabetic');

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

    // Content counts, the same fixed facts as the page footer.
    th.text(ctx, '24 SYSTEMS · 96 SITES · 6 BEACONS · 60 FEATS · 12 REFITS',
      CX, 700, th.font(12, 700), th.C.muted, 'center', 'alphabetic');
  }

  root.BOB.ui.titleScreenUi = { draw: draw };
})();
