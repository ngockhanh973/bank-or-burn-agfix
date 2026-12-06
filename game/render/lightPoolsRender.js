// BANK OR BURN — render/lightPoolsRender.js
// Warm light pools: radial-gradient pools of lantern gold around the
// ship and each lit beacon. They are what makes the scene readable —
// light, not UI, tells the eye where the safe places are.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  var lightPoolsRender = {
    draw: function (ctx, state) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Pool around the ship (the travelling lantern).
      // P6 (verdict L13): the staged shots (thesis/stranded) run the
      // ship pool hotter (0.20 -> 0.27) so the hero ship carries a
      // warm pool of light at 384x240; live play keeps the old pool.
      var ship = (state && state.ship) || { x: 520, y: 420 };
      var t = (state && state.time) || 0;
      var flick = 0.92 + 0.08 * Math.sin(t * 2.2);
      var stagedPool = !!(state && (state.mode === 'thesis' || state.mode === 'stranded'));
      var shipPool = ctx.createRadialGradient(ship.x, ship.y, 0, ship.x, ship.y, 190 * flick);
      shipPool.addColorStop(0, stagedPool ? 'rgba(245,185,66,0.27)' : 'rgba(245,185,66,0.20)');
      shipPool.addColorStop(0.5, 'rgba(245,185,66,0.08)');
      shipPool.addColorStop(1, 'rgba(245,185,66,0)');
      ctx.fillStyle = shipPool;
      ctx.beginPath(); ctx.arc(ship.x, ship.y, 190 * flick, 0, Math.PI * 2); ctx.fill();

      // Pool around each lit beacon (the safe harbours).
      var beacons = (state && state.beacons) || [];
      beacons.forEach(function (b) {
        if (!b.lit || b.doomed) return;
        var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 150);
        g.addColorStop(0, 'rgba(255,220,130,0.16)');
        g.addColorStop(0.6, 'rgba(245,185,66,0.06)');
        g.addColorStop(1, 'rgba(245,185,66,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(b.x, b.y, 150, 0, Math.PI * 2); ctx.fill();
      });

      // Small pool under the nearest lit glint so the target reads.
      var glints = (state && state.glints) || [];
      glints.forEach(function (g) {
        if (g.collected || !g.lit) return;
        var gg = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, 70);
        gg.addColorStop(0, 'rgba(125,255,158,0.14)');
        gg.addColorStop(1, 'rgba(125,255,158,0)');
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.arc(g.x, g.y, 70, 0, Math.PI * 2); ctx.fill();
      });

      ctx.restore();
    }
  };

  render.lightPoolsRender = lightPoolsRender;
})();
