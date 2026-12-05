// BANK OR BURN — render/scanPingRender.js
// The lantern scan ping: an expanding gold ring from the ship when
// the player scans (Space). Fades as it grows; a second fainter ring
// trails it. Read-only: state.scanPing {x, y, age, maxAge, maxR}.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  var scanPingRender = {
    draw: function (ctx, state) {
      var ping = state && state.scanPing;
      if (!ping || ping.age == null || ping.maxAge == null) return;
      var p = ping.age / ping.maxAge;
      if (p >= 1) return;
      var cx = ping.x != null ? ping.x : (state.ship && state.ship.x) || 520;
      var cy = ping.y != null ? ping.y : (state.ship && state.ship.y) || 420;
      var maxR = ping.maxR || 320;

      ctx.save();
      // Main ring.
      var r1 = maxR * (0.15 + 0.85 * p);
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = '#f5b942';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(cx, cy, r1, 0, Math.PI * 2); ctx.stroke();
      // Trailing ring, half a beat behind.
      var p2 = Math.max(0, p - 0.18);
      var r2 = maxR * (0.15 + 0.85 * p2);
      ctx.globalAlpha = (1 - p2) * 0.35;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, r2, 0, Math.PI * 2); ctx.stroke();
      // Bearing tick toward the nearest lit glint, if the ping found one.
      if (ping.bearing != null) {
        ctx.globalAlpha = (1 - p) * 0.95;
        var bx = cx + Math.cos(ping.bearing) * r1;
        var by = cy + Math.sin(ping.bearing) * r1;
        ctx.fillStyle = '#7dff9e';
        ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
  };

  render.scanPingRender = scanPingRender;
})();
