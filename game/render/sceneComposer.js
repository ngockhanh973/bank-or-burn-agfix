// BANK OR BURN — render/sceneComposer.js
// Draws the whole scene in layer order, far to near, UI on top.
// Render modules only READ state here; nothing in this file writes it.
// Order (ARCHITECTURE.md): nebula -> starfield -> planet -> worlds ->
// fog banks -> beacon -> glint -> ship (plume, chain, lantern) ->
// fog wall -> scan ping -> light pools -> UI (ui modules' draw).
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  // The decision screen (shot 2 / M key): star chart + routes + refit
  // on a dark field, exactly the reference shot-2 layout. The numbers
  // come from live state (routes, refits, credits, oil, hold, chain).
  // NOTE: this replaces the old decisionModalUi (a 3-card BANK/PUSH/
  // JUMP modal with no star chart or routes, whose 1/2/3 keys did not
  // match the loop's decision branches). It is never drawn.
  function drawDecisionScreen(ctx, state) {
    var U = (ROOT.ui = ROOT.ui || {});
    var th = U.theme;
    ctx.save();
    ctx.fillStyle = '#0B1E24';
    ctx.fillRect(0, 0, 1280, 720);
    if (!th) { ctx.restore(); return; }
    var fmt = th.fmt, num = th.num;
    var chain = num(state, ['chain'], 6);
    var holdCharts = num(state, ['hold.charts'], 387);
    var banked = num(state, ['banked'], 746);
    var credits = num(state, ['credits'], 576);
    var oil = num(state, ['oil'], 66);
    var oilMax = num(state, ['oilMax'], 100);
    var darkSec = num(state, ['longDarkSeconds'], 294);
    // Header (same line as the fallback's decision screen).
    th.panel(ctx, 20, 14, 1240, 44, { fill: th.C.panelDarker, stroke: th.C.gold, strokeWidth: 1.5, radius: 9, shadow: false });
    th.text(ctx, 'STAR CHART & ROUTE PLANNER — BRINEGATE', 40, 37, th.font(18, 800), th.C.gold, 'left', 'alphabetic');
    // Stats strip: 13px, centred at x=825 (NOT the panel centre 640).
    // At 15px centred at 640 the strip (628px in the widest fallback
    // font) ran under the title (ends x~507) and into the FLY pill;
    // 13px at 825 leaves >=17px clear of both even for the longest
    // live values (chain x8, hold +9,999, credits 9,999).
    th.text(ctx, 'CHAIN x' + chain + ' · WORTH ' + th.fmtSigned(holdCharts) + ' · BANKED ' + fmt(banked) + '/1,000 · CR ' + fmt(credits) + ' · OIL ' + Math.round(oil) + '/' + oilMax + ' · ' + th.fmtTime(darkSec),
      825, 37, th.font(13, 700), th.C.cream, 'center', 'alphabetic');
    th.panel(ctx, 1140, 22, 100, 28, { fill: 'rgba(245,185,66,0.15)', stroke: th.C.gold, strokeWidth: 1, radius: 7, shadow: false });
    th.text(ctx, 'FLY [M]', 1190, 37, th.font(13, 800), th.C.gold, 'center', 'alphabetic');
    // Left: star chart + forecast. Middle: routes. Right: refit shop.
    if (U.starChartUi && U.starChartUi.draw) U.starChartUi.draw(ctx, state);
    if (U.forecastPanelUi && U.forecastPanelUi.draw) U.forecastPanelUi.draw(ctx, state);
    if (U.routeCardsUi && U.routeCardsUi.draw) U.routeCardsUi.draw(ctx, state);
    if (U.refitShopUi && U.refitShopUi.draw) U.refitShopUi.draw(ctx, state);
    ctx.restore();
  }

  // Floating "+value" popups on collect (world space, inside the camera).
  function drawPopups(ctx, state) {
    var popups = (state && state.popups) || [];
    if (!popups.length) return;
    ctx.save();
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    for (var i = 0; i < popups.length; i++) {
      var p = popups[i];
      var a = (p.max != null)
        ? Math.max(0, (p.life || 0) / p.max)
        : Math.max(0, 1 - (p.age || 0) / (p.life || 1.6));
      var rise = (1 - a) * 30;
      ctx.globalAlpha = a;
      ctx.fillStyle = '#F5B942';
      ctx.fillText(p.text, p.x, p.y - 30 - rise);
    }
    ctx.restore();
  }

  // Click-to-course line: dashed gold from the ship to the plotted
  // target + a diamond marker, so the autopilot course is visible.
  function drawCourse(ctx, state) {
    var course = state && state.course;
    var ship = state && state.ship;
    if (!course || !ship) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(245,185,66,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(course.x, course.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(course.x, course.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#F5B942';
    ctx.fillRect(-8, -8, 16, 16);
    ctx.strokeStyle = '#F2E8D5';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
  }

  var sceneComposer = {
    draw: function (ctx, state) {
      if (!ctx || !state) return;
      var R = render;
      var U = (ROOT.ui = ROOT.ui || {});

      // The decision screen is a full screen of its own (star chart +
      // routes + refit), not the world with a modal on top.
      if (state.mode === 'decision') {
        drawDecisionScreen(ctx, state);
        return;
      }

      // Live play (not a staged shot) flies in a 3200x1800 world: the
      // camera centres the ship, so world layers must be drawn through
      // the camera transform or the ship (spawn 1600,900) sits off the
      // 1280x720 canvas and is never seen. Staged shots (state.shot)
      // already carry screen-space coordinates and are drawn raw, so
      // their pixels never change.
      var live = !state.shot;
      var camOn = false;
      function applyCam() {
        if (live && BOB.core.camera && BOB.core.camera.apply) {
          BOB.core.camera.apply(ctx);
          camOn = true;
        }
      }
      function restoreCam() {
        if (camOn) { BOB.core.camera.restore(ctx); camOn = false; }
      }

      // Far (screen space: the sky never scrolls).
      if (R.nebulaBackdrop) R.nebulaBackdrop.draw(ctx, state);
      if (R.starfieldRender) R.starfieldRender.draw(ctx, state);
      if (ROOT.entities && ROOT.entities.lanternStar) {
        ROOT.entities.lanternStar.draw(ctx, state);
      }
      if (R.planetLimbRender) R.planetLimbRender.draw(ctx, state);

      // Middle (screen space: fixed worlds, fog banks, comets, dust).
      if (R.worldRender) R.worldRender.draw(ctx, state);
      if (ROOT.entities) {
        if (ROOT.entities.ambientComets) ROOT.entities.ambientComets.draw(ctx, state);
        if (ROOT.entities.debrisDust) ROOT.entities.debrisDust.draw(ctx, state);
      }
      if (R.fogRender) R.fogRender.drawBanks(ctx, state);

      // World (camera in live play): beacon, glint, plume, ship, chain,
      // lantern, scan ping, light pools, popups, course line.
      applyCam();
      if (R.beaconRender) R.beaconRender.draw(ctx, state);
      if (R.glintRender) R.glintRender.draw(ctx, state);
      if (R.thrustPlumeRender) R.thrustPlumeRender.draw(ctx, state);
      if (R.shipRender) R.shipRender.draw(ctx, state);
      if (R.chainRender) R.chainRender.draw(ctx, state);
      if (ROOT.entities && ROOT.entities.lanternLight) {
        ROOT.entities.lanternLight.draw(ctx, state);
      }
      if (R.scanPingRender) R.scanPingRender.draw(ctx, state);
      if (R.lightPoolsRender) R.lightPoolsRender.draw(ctx, state);
      drawPopups(ctx, state);
      drawCourse(ctx, state);
      restoreCam();

      // Threat on top of the world, under the UI (screen space).
      if (R.fogRender) R.fogRender.drawWall(ctx, state);

      // UI last. Thesis / play / paused get the full HUD; stranded and
      // debrief get only their overlay (their own top strip replaces
      // the thesis top bar, matching the reference shots).
      if (state.mode === 'thesis' || state.mode === 'play' || state.mode === 'paused') {
        if (U.topBar && U.topBar.draw) U.topBar.draw(ctx, state);
        if (U.oneRuleBanner && U.oneRuleBanner.draw) U.oneRuleBanner.draw(ctx, state);
        if (U.decisionBanner && U.decisionBanner.draw) U.decisionBanner.draw(ctx, state);
        if (U.discoveryLogUi && U.discoveryLogUi.draw) U.discoveryLogUi.draw(ctx, state);
        if (U.controlsGridUi && U.controlsGridUi.draw) U.controlsGridUi.draw(ctx, state);
        if (U.firstMoveHint && U.firstMoveHint.draw) U.firstMoveHint.draw(ctx, state);
      }
      if (state.mode === 'stranded' && U.strandedUi && U.strandedUi.draw) U.strandedUi.draw(ctx, state);
      if (state.mode === 'debrief' && U.debriefUi && U.debriefUi.draw) U.debriefUi.draw(ctx, state);
      if (state.mode === 'paused' && U.pauseUi && U.pauseUi.draw) U.pauseUi.draw(ctx, state);
    }
  };

  render.sceneComposer = sceneComposer;
})();
