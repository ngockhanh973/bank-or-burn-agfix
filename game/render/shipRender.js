// BANK OR BURN — render/shipRender.js
// LV "PALE LANTERN": a greebled lantern ship, never a flat triangle.
// Dark hull with panel seams, rivets, glowing windows, antenna mast,
// a warm lantern lamp at the bow and the gold chain number above it.
// Drawn pointing along state.ship.heading; size ~15-20% of the frame
// (hull ~150px long at 1280x720). Read-only.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  var shipRender = {
    draw: function (ctx, state) {
      var ship = (state && state.ship) || { x: 520, y: 420, heading: -0.35 };
      var t = (state && state.time) || 0;
      var thrusting = !!(state && state.thrusting);
      var L = 150; // hull length px (~12% of width; glow+plume reach ~20%)

      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.rotate(ship.heading || 0);

      // --- thrust plume is drawn by thrustPlumeRender; hull here ---
      // Main hull: long tapered body, dark gunmetal with gold trim.
      var hull = ctx.createLinearGradient(0, -16, 0, 16);
      hull.addColorStop(0, '#3d4a4e');
      hull.addColorStop(0.45, '#232e33');
      hull.addColorStop(1, '#141d21');
      ctx.fillStyle = hull;
      ctx.beginPath();
      ctx.moveTo(L * 0.5, 0);            // bow tip
      ctx.lineTo(L * 0.28, -13);
      ctx.lineTo(-L * 0.28, -17);
      ctx.lineTo(-L * 0.5, -11);
      ctx.lineTo(-L * 0.5, 11);
      ctx.lineTo(-L * 0.28, 17);
      ctx.lineTo(L * 0.28, 13);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f5b942';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Greeble: deck panels, vents, crates along the spine.
      ctx.fillStyle = '#2e3d42';
      var panels = [[-58, -9, 26, 7], [-24, -11, 30, 8], [12, -8, 24, 6],
                    [-52, 4, 22, 7], [-20, 5, 28, 8], [16, 3, 20, 6]];
      panels.forEach(function (p) {
        ctx.fillRect(p[0], p[1], p[2], p[3]);
        ctx.strokeStyle = 'rgba(0,0,0,0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(p[0], p[1], p[2], p[3]);
      });
      // Rivet dots.
      ctx.fillStyle = 'rgba(200,210,205,0.5)';
      for (var i = 0; i < 10; i++) {
        ctx.beginPath();
        ctx.arc(-62 + i * 13, -14 + (i % 2) * 28, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Engine block at the stern.
      ctx.fillStyle = '#1a2428';
      ctx.fillRect(-L * 0.5 - 6, -12, 10, 24);
      ctx.fillStyle = thrusting ? '#ffb347' : '#5a3a1a';
      ctx.fillRect(-L * 0.5 - 9, -8, 4, 16);

      // Bridge dome + glowing windows (warm cream, lit).
      ctx.fillStyle = '#46565c';
      ctx.beginPath(); ctx.arc(L * 0.18, 0, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      var flick = 0.85 + 0.15 * Math.sin(t * 3.1);
      ctx.globalAlpha = flick;
      for (var w = 0; w < 4; w++) {
        ctx.fillRect(L * 0.05 + w * 7, -3, 4, 6);
      }
      ctx.globalAlpha = 1;
      // Lantern lamp at the bow: the ship's namesake light.
      var lamp = ctx.createRadialGradient(L * 0.42, 0, 0, L * 0.42, 0, 16);
      lamp.addColorStop(0, 'rgba(255,233,168,0.95)');
      lamp.addColorStop(0.4, 'rgba(245,185,66,0.55)');
      lamp.addColorStop(1, 'rgba(245,185,66,0)');
      ctx.fillStyle = lamp;
      ctx.beginPath(); ctx.arc(L * 0.42, 0, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(L * 0.42, 0, 4, 0, Math.PI * 2); ctx.fill();

      // Antenna mast + blinking tip.
      ctx.strokeStyle = '#8a9a9e';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-L * 0.1, -14); ctx.lineTo(-L * 0.16, -30); ctx.stroke();
      ctx.fillStyle = (Math.floor(t * 1.5) % 2 === 0) ? '#ff5a3c' : '#7a2a1a';
      ctx.beginPath(); ctx.arc(-L * 0.16, -32, 3, 0, Math.PI * 2); ctx.fill();
      // Dorsal fin.
      ctx.fillStyle = '#2b383d';
      ctx.beginPath();
      ctx.moveTo(-L * 0.05, -13); ctx.lineTo(L * 0.08, -13);
      ctx.lineTo(L * 0.02, -26); ctx.closePath(); ctx.fill();

      ctx.restore();

      // Ship name, small caps above the hull (not rotated). Dark
      // outline so the pale text stays readable where the bright
      // ringed planet / orbit ring passes behind it.
      // Title mode (fix 05/12): the title screen reuses this module
      // for the ship art only — the name would sit under the title's
      // gold rule / mechanic line, so it is skipped in title mode.
      if (!state || state.mode !== 'title') {
        ctx.save();
        ctx.font = 'bold 13px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(8,20,24,0.9)';
        ctx.strokeText('LV "PALE LANTERN"', ship.x, ship.y - 52);
        ctx.fillStyle = 'rgba(242,232,213,0.85)';
        ctx.fillText('LV "PALE LANTERN"', ship.x, ship.y - 52);
        ctx.restore();
      }
    }
  };

  render.shipRender = shipRender;
})();
