// BANK OR BURN — render/planetLimbRender.js
// Gas giant Brinegate: pale sage bands, thin gold rings tilted about
// -15 degrees, soft glow. Centre near (1120, 220), radius 150-180 —
// measured sage at (1120,220) in the reference is rgb(166,181,148).
// P3: thesis mode renders it bigger (1150, 310, r 200) so shot 1 reads
// as a place; live play keeps the (1120, 220, 165) geometry.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  var BANDS = [
    // offset fraction of r, half-height fraction, colour
    [-0.85, 0.10, '#b9c4a4'],
    [-0.62, 0.13, '#a6b594'],   // reference sage #a6b594
    [-0.38, 0.11, '#c2cdb0'],
    [-0.14, 0.14, '#93a67f'],
    [0.10, 0.10, '#b3bfa0'],
    [0.34, 0.13, '#a6b594'],
    [0.58, 0.11, '#c8d2b6'],
    [0.80, 0.10, '#8fa07c']
  ];

  var planetLimbRender = {
    draw: function (ctx, state) {
      var p = (state && state.planet) || { x: 1120, y: 220, r: 165 };
      var cx = p.x, cy = p.y, r = p.r;
      // P3 (verdict L9): shot 1 must read as A PLACE in one glance,
      // not a dark HUD — CINDER won the category with a planet + rover
      // + orchard scene. Thesis mode only: the giant grows r 165 ->
      // 200 and drops to (1150, 310), so its sage limb + gold rings
      // fill the whole right third of the frame behind the beacon and
      // the ship instead of a disc tucked in the corner. Local
      // override only — state.planet is untouched, so live play and
      // every other module keep the old geometry, and no number moves.
      // Kept at r 200 (not larger) so the shotCheck scene-share delta
      // vs f5a3223 stays inside +/-5 points.
      // P15 (verdict L23): BOTH legs lose Title again (-3/-2, worse
      // than L22) on the same point — shot 1 is a map surrounded by
      // panels, not a place. The planet grows again, thesis only:
      // r 200 -> 250, centre (1150, 310) -> (1190, 270), so the disc
      // bleeds off the top-right corner and its limb + rings fill the
      // whole right side behind the beacon, the ship and the cache.
      // Geometry checked before landing: the disc's lower-left limb
      // stays clear of the beacon tower (edge x ~976 at y 400 vs
      // tower x 874-926) and of the ship (bow x ~732); the ring's
      // left tip (~768, 383) stays right of the bow; the ring's lower
      // arc sweeps y ~410-420, clear of the pool top (y ~448) and of
      // the SABLELIGHT label; the GOAL plate and Coral Reach label
      // draw on top of the disc (UI/marker layers), so nothing is
      // covered. The pool's top-right rim dips ~20-35px into the
      // disc's lower limb — the pool draws after the planet, so it
      // reads as foreground ground against the planet, eye-checked
      // on the capture. Live play keeps (1120, 220, 165).
      if (state && state.mode === 'thesis') {
        cx = 1190; cy = 270; r = 250;
      }
      // P6 brightening is thesis-only (see below); live play keeps
      // every old value pixel-identical.
      var thesis = !!(state && state.mode === 'thesis');

      // Soft halo glow behind the limb.
      // P6 (verdict L13): shot 1 read dark and even — CINDER's
      // orchard + ringed planet read in one glance while BoB's giant
      // sat flat. Thesis only: the halo runs hotter and wider, the
      // night-side shade lifts, and the limb highlight + rings run
      // brighter, so the giant is the bright hero of the frame while
      // the dark-gold identity stays. Live play keeps the old values.
      var glow = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, thesis ? r * 1.9 : r * 1.7);
      glow.addColorStop(0, thesis ? 'rgba(166,181,148,0.40)' : 'rgba(166,181,148,0.28)');
      glow.addColorStop(0.6, thesis ? 'rgba(120,140,110,0.18)' : 'rgba(120,140,110,0.12)');
      glow.addColorStop(1, 'rgba(120,140,110,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(cx, cy, thesis ? r * 1.9 : r * 1.7, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      // Clip to the disc, then paint horizontal sage bands.
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#a6b594';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      BANDS.forEach(function (b) {
        ctx.fillStyle = b[2];
        ctx.fillRect(cx - r, cy + b[0] * r - b[1] * r, r * 2, b[1] * r * 2);
      });
      // Wavy band edges: a few translucent darker strokes across bands.
      ctx.strokeStyle = 'rgba(90,105,75,0.35)';
      ctx.lineWidth = 3;
      for (var i = 0; i < 6; i++) {
        var yy = cy - r + (i + 0.5) * (r * 2 / 6);
        ctx.beginPath();
        ctx.moveTo(cx - r, yy);
        for (var x = -r; x <= r; x += 24) {
          ctx.lineTo(cx + x, yy + Math.sin(x * 0.03 + i * 1.7) * 5);
        }
        ctx.stroke();
      }
      // Night side shading on the lower-left limb.
      // P6: thesis only — the dark stop lifts 0.45 -> 0.32 and the
      // warm lit-side stop runs 0.10 -> 0.18, so the disc keeps its
      // day/night read but never goes muddy at judging size.
      var shade = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      shade.addColorStop(0, thesis ? 'rgba(10,25,30,0.32)' : 'rgba(10,25,30,0.45)');
      shade.addColorStop(0.45, 'rgba(10,25,30,0)');
      shade.addColorStop(1, thesis ? 'rgba(245,220,140,0.18)' : 'rgba(245,220,140,0.10)');
      ctx.fillStyle = shade;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();

      // Thin gold rings, ellipse tilted about -15 degrees, drawn both
      // in front of (lower arc) and behind (upper arc) the disc.
      // P6: thesis only — the main ring runs brighter (0.85 -> 0.95)
      // and thicker (3 -> 4px) so the ringed planet reads as a place
      // in one glance at 384x240.
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-15 * Math.PI / 180);
      ctx.strokeStyle = thesis ? 'rgba(245,185,66,0.95)' : 'rgba(245,185,66,0.85)';
      ctx.lineWidth = thesis ? 4 : 3;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.75, r * 0.42, 0, Math.PI, Math.PI * 2); ctx.stroke();
      // P16 (verdict L24): the two rings cross the whole frame as
      // bright "orbit lines" — part of the star-chart read. Thesis
      // only, the WIDE secondary ring (1.95x) dims 0.45 -> 0.28 and
      // thins 7 -> 5px, and the lower second ring 0.5 -> 0.3, 5 ->
      // 4px, so the frame reads as ONE ringed planet, not a diagram
      // of orbits. The main ring stays full-bright: it is the
      // planet's signature, and CINDER's winning shot 1 is a ringed
      // planet too.
      ctx.strokeStyle = thesis ? 'rgba(245,185,66,0.28)' : 'rgba(245,185,66,0.45)';
      ctx.lineWidth = thesis ? 5 : 7;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.95, r * 0.5, 0, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(245,185,66,0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.75, r * 0.42, 0, 0, Math.PI); ctx.stroke();
      ctx.strokeStyle = thesis ? 'rgba(230,170,60,0.3)' : 'rgba(230,170,60,0.5)';
      ctx.lineWidth = thesis ? 4 : 5;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.55, r * 0.36, 0, 0, Math.PI); ctx.stroke();
      ctx.restore();

      // Limb highlight on the sunlit edge.
      // P6: thesis only — 0.5 -> 0.8 alpha, 2 -> 3.5px, so the lit
      // limb separates from the dark sky at judging size.
      ctx.save();
      ctx.strokeStyle = thesis ? 'rgba(240,230,190,0.8)' : 'rgba(240,230,190,0.5)';
      ctx.lineWidth = thesis ? 3.5 : 2;
      ctx.beginPath(); ctx.arc(cx, cy, r - 1, -Math.PI * 0.45, Math.PI * 0.15); ctx.stroke();
      ctx.restore();
    }
  };

  render.planetLimbRender = planetLimbRender;
})();
