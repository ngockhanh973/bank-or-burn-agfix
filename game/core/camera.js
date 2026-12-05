// BANK OR BURN — camera: view offset + zoom, following the ship, clamped
// inside the world. The world is larger than the screen; the camera keeps
// the ship in view and never shows outside the world bounds.
(function () {
  'use strict';

  var WORLD_W = 3200;
  var WORLD_H = 1800;

  var cam = { x: 0, y: 0, zoom: 1 };

  function init(state) {
    cam.x = 0;
    cam.y = 0;
    cam.zoom = 1;
    if (state) update(0, state);
  }

  function update(dt, state) {
    if (!state || !state.ship) return;
    // Center on the ship, clamped so the view never leaves the world.
    var tx = state.ship.x - 1280 / 2;
    var ty = state.ship.y - 720 / 2;
    var maxX = Math.max(0, WORLD_W - 1280 / cam.zoom);
    var maxY = Math.max(0, WORLD_H - 720 / cam.zoom);
    tx = BOB.core.math2d.clamp(tx, 0, maxX);
    ty = BOB.core.math2d.clamp(ty, 0, maxY);
    // Ease toward the target so the camera glides instead of snapping.
    var k = dt > 0 ? Math.min(1, dt * 4) : 1;
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }

  function apply(ctx) {
    ctx.save();
    ctx.translate(-cam.x * cam.zoom, -cam.y * cam.zoom);
    ctx.scale(cam.zoom, cam.zoom);
  }

  function restore(ctx) {
    ctx.restore();
  }

  function toWorld(sx, sy) {
    return { x: sx / cam.zoom + cam.x, y: sy / cam.zoom + cam.y };
  }

  function toScreen(wx, wy) {
    return { x: (wx - cam.x) * cam.zoom, y: (wy - cam.y) * cam.zoom };
  }

  BOB.core.camera = {
    init: init,
    update: update,
    apply: apply,
    restore: restore,
    toWorld: toWorld,
    toScreen: toScreen,
    cam: cam,
    worldWidth: WORLD_W,
    worldHeight: WORLD_H
  };
})(typeof window !== 'undefined' ? window : globalThis);
