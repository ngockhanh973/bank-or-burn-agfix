// BANK OR BURN — render/beaconRender.js
// Beacon Brinegate: a lit tower with a glowing lamp, near (830, 400)
// in the reference. Labelled with its name and the dock instruction
// "DOCK [F] TO BANK +387 SAFE" — the +387 is the real hold value from
// state.hold.charts. A doomed beacon is drawn dark, lamp out, with a
// "LOST TO FOG" tag instead.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  var beaconRender = {
    draw: function (ctx, state) {
      var beacons = (state && state.beacons) || [];
      beacons.forEach(function (b) {
        beaconRender._drawOne(ctx, state, b);
      });
    },

    _drawOne: function (ctx, state, b) {
      var t = (state && state.time) || 0;
      var lit = b.lit && !b.doomed;
      var x = b.x, y = b.y;

      // Label gating (cosmetic fix 05/12): the name plate and the
      // DOCK line are world-space text, so in live play the camera can
      // park a beacon at the top edge of the screen and its DOCK line
      // lands on the top-bar FEATS block ("FEATS 0/60 · SITES 1/96"
      // vs "DOCK [F] TO BANK +0 SAFE"). The labels are drawn ONLY
      // when their screen rect clears every HUD band: the name plate
      // (sy-112..sy-86) must sit below the decision banner (ends y=156)
      // and above the bottom HUD (starts y=590); the DOCK line
      // (glyphs sy+71..sy+84) the same. The tower itself is always
      // drawn. Staged shots carry screen-space coords (no camera), so
      // their pixels never change: the thesis beacon (900,420) is
      // inside the band and keeps both labels.
      var sx = x, sy = y;
      var cam = ROOT.core && ROOT.core.camera;
      if (state && !state.shot && cam && cam.toScreen) {
        var sp = cam.toScreen(x, y);
        sx = sp.x; sy = sp.y;
      }
      var showName = sy >= 272 && sy <= 672 && sx >= 90 && sx <= 1190;
      var showDock = sy >= 89 && sy <= 502 && sx >= 120 && sx <= 1160;
      // Title mode (fix 05/12): the title screen reuses this module
      // for its backdrop art — tower + lamp only. The name plate and
      // DOCK line would collide with the title's mechanic line and
      // goal text, so both are suppressed in title mode. Play, thesis,
      // stranded and debrief are unaffected (mode !== 'title').
      if (state && state.mode === 'title') {
        showName = false;
        showDock = false;
      }

      ctx.save();
      // Ground glow pool under the tower.
      if (lit) {
        var pool = ctx.createRadialGradient(x, y + 58, 0, x, y + 58, 90);
        pool.addColorStop(0, 'rgba(245,185,66,0.30)');
        pool.addColorStop(1, 'rgba(245,185,66,0)');
        ctx.fillStyle = pool;
        ctx.beginPath(); ctx.arc(x, y + 58, 90, 0, Math.PI * 2); ctx.fill();
      }

      // Tower: stepped stone-metal body, wider at the base.
      ctx.fillStyle = lit ? '#4a5a58' : '#2a3434';
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 58);
      ctx.lineTo(x - 16, y - 42);
      ctx.lineTo(x - 10, y - 58);
      ctx.lineTo(x + 10, y - 58);
      ctx.lineTo(x + 16, y - 42);
      ctx.lineTo(x + 26, y + 58);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = lit ? '#f5b942' : '#555';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Panel seams + a small window band.
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 1;
      [y - 20, y + 4, y + 28].forEach(function (yy) {
        ctx.beginPath(); ctx.moveTo(x - 18, yy); ctx.lineTo(x + 18, yy); ctx.stroke();
      });
      if (lit) {
        ctx.fillStyle = '#ffe9a8';
        for (var i = -1; i <= 1; i++) ctx.fillRect(x + i * 9 - 2, y - 12, 4, 7);
      }
      // Lamp housing + lamp.
      ctx.fillStyle = '#2e3d3a';
      ctx.fillRect(x - 14, y - 74, 28, 16);
      if (lit) {
        var flick = 0.9 + 0.1 * Math.sin(t * 2.4 + x);
        var lamp = ctx.createRadialGradient(x, y - 66, 0, x, y - 66, 46);
        lamp.addColorStop(0, 'rgba(255,233,168,' + (0.95 * flick) + ')');
        lamp.addColorStop(0.35, 'rgba(245,185,66,' + (0.5 * flick) + ')');
        lamp.addColorStop(1, 'rgba(245,185,66,0)');
        ctx.fillStyle = lamp;
        ctx.beginPath(); ctx.arc(x, y - 66, 46, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath(); ctx.arc(x, y - 66, 7, 0, Math.PI * 2); ctx.fill();
        // Rotating beam sweep.
        ctx.save();
        ctx.translate(x, y - 66);
        ctx.rotate(Math.sin(t * 0.5) * 0.5);
        var beam = ctx.createLinearGradient(0, 0, 90, 0);
        beam.addColorStop(0, 'rgba(255,233,168,0.28)');
        beam.addColorStop(1, 'rgba(255,233,168,0)');
        ctx.fillStyle = beam;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(90, -12); ctx.lineTo(90, 12); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = '#1a2222';
        ctx.beginPath(); ctx.arc(x, y - 66, 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Label plate above the tower (gated: see showName above).
      ctx.save();
      ctx.textAlign = 'center';
      if (showName) {
        ctx.font = 'bold 16px Georgia, serif';
        var name = (b.name || 'BRINEGATE').toUpperCase();
        var nw = ctx.measureText(name).width;
        ctx.fillStyle = 'rgba(10,22,26,0.75)';
        ctx.fillRect(x - nw / 2 - 10, y - 112, nw + 20, 26);
        ctx.fillStyle = lit ? '#f2e8d5' : '#8a8a7a';
        ctx.fillText(name, x, y - 93);
      }
      // Dock prompt under the tower (gated: see showDock above).
      // The same slot shows "LOST TO FOG" for a doomed beacon.
      if (showDock) {
        ctx.font = 'bold 13px Georgia, serif';
        if (lit) {
          var hold = (state && state.hold && state.hold.charts) || 0;
          var line = 'DOCK [F] TO BANK +' + hold + ' SAFE';
          ctx.fillStyle = '#f5b942';
          ctx.fillText(line, x, y + 84);
        } else {
          ctx.fillStyle = '#e4572e';
          ctx.fillText('LOST TO FOG', x, y + 84);
        }
      }
      ctx.restore();
    }
  };

  render.beaconRender = beaconRender;
})();
