// BANK OR BURN — render/sceneComposer.js
// Draws the whole scene in layer order, far to near, UI on top.
// Render modules only READ state here; nothing in this file writes it.
// Order (ARCHITECTURE.md): nebula -> starfield -> planet -> worlds ->
// fog banks -> beacon -> glint -> ship (plume, chain, lantern) ->
// fog wall -> scan ping -> light pools -> UI (ui modules' draw).
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  var sceneComposer = {
    draw: function (ctx, state) {
      if (!ctx || !state) return;
      var R = render;
      var U = (ROOT.ui = ROOT.ui || {});

      // Far.
      if (R.nebulaBackdrop) R.nebulaBackdrop.draw(ctx, state);
      if (R.starfieldRender) R.starfieldRender.draw(ctx, state);
      if (ROOT.entities && ROOT.entities.lanternStar) {
        ROOT.entities.lanternStar.draw(ctx, state);
      }
      if (R.planetLimbRender) R.planetLimbRender.draw(ctx, state);

      // Middle.
      if (R.worldRender) R.worldRender.draw(ctx, state);
      if (ROOT.entities) {
        if (ROOT.entities.ambientComets) ROOT.entities.ambientComets.draw(ctx, state);
        if (ROOT.entities.debrisDust) ROOT.entities.debrisDust.draw(ctx, state);
      }
      if (R.fogRender) R.fogRender.drawBanks(ctx, state);
      if (R.beaconRender) R.beaconRender.draw(ctx, state);
      if (R.glintRender) R.glintRender.draw(ctx, state);

      // Near: ship + plume + chain + lantern glow.
      if (R.thrustPlumeRender) R.thrustPlumeRender.draw(ctx, state);
      if (R.shipRender) R.shipRender.draw(ctx, state);
      if (R.chainRender) R.chainRender.draw(ctx, state);
      if (ROOT.entities && ROOT.entities.lanternLight) {
        ROOT.entities.lanternLight.draw(ctx, state);
      }

      // Threat on top of the world, under the UI.
      if (R.fogRender) R.fogRender.drawWall(ctx, state);
      if (R.scanPingRender) R.scanPingRender.draw(ctx, state);
      if (R.lightPoolsRender) R.lightPoolsRender.draw(ctx, state);

      // UI last (other agents' modules; called only if present).
      if (U.topBar && U.topBar.draw) U.topBar.draw(ctx, state);
      if (U.oneRuleBanner && U.oneRuleBanner.draw) U.oneRuleBanner.draw(ctx, state);
      if (U.decisionBanner && U.decisionBanner.draw) U.decisionBanner.draw(ctx, state);
      if (U.discoveryLog && U.discoveryLog.draw) U.discoveryLog.draw(ctx, state);
      if (U.controlsGrid && U.controlsGrid.draw) U.controlsGrid.draw(ctx, state);
      if (U.firstMoveHint && U.firstMoveHint.draw) U.firstMoveHint.draw(ctx, state);
      if (state.mode === 'stranded' && U.stranded && U.stranded.draw) U.stranded.draw(ctx, state);
      if (state.mode === 'debrief' && U.debrief && U.debrief.draw) U.debrief.draw(ctx, state);
      if (state.mode === 'decision' && U.decisionModal && U.decisionModal.draw) {
        U.decisionModal.draw(ctx, state);
      }
    }
  };

  render.sceneComposer = sceneComposer;
})();
