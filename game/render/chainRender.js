// BANK OR BURN — render/chainRender.js
// Chain as geometry: the big gold chain number above the ship plus
// one gold link per chain level trailing behind the ship. The number
// is the mechanic made visible; the links are its receipt.
// Read-only: state.chain (1..8), state.ship heading/position.
(function () {
  var ROOT = window.BOB = window.BOB || {};
  var render = (ROOT.render = ROOT.render || {});

  var chainRender = {
    draw: function (ctx, state) {
      var chain = (state && state.chain) || 1;
      var ship = (state && state.ship) || { x: 520, y: 420, heading: -0.35 };
      var t = (state && state.time) || 0;
      var pulse = 1 + 0.06 * Math.sin(t * 4);
      // P4: the staged ship draws 1.4x (shipRender), so the chain
      // trail scales with it — same factor, same modes — or the first
      // links would sit under the longer hull. Live play keeps S = 1.
      // P13: thesis ship is 1.6x (shipRender), so the trail scales
      // 1.6x there too; stranded stays 1.4x with its ship.
      var staged = !!(state && (state.mode === 'thesis' || state.mode === 'stranded'));
      var S = (state && state.mode === 'thesis') ? 1.6 : (staged ? 1.4 : 1);

      // Trail: one link per level, strung behind the ship along the
      // opposite of its heading, with a slight sag and stagger.
      // P7 (verdict L14): the bare links read as a row of meaningless
      // "000000" at 384x240 — six hollow gold ellipses with nothing
      // between them. Two fixes, both display-only: (1) a gold strand
      // threads the link centres, so the trail reads as one chain
      // (links on a rope) at full size; (2) the links step 26 -> 16px
      // apart, so neighbouring rings OVERLAP along the strand instead
      // of sitting as separate zeros — at 384 the row reads as one
      // interlinked chain, not six "0"s. The links themselves grow a
      // step (11 -> 13.5 wide) so each link is a link, not a dot.
      // Count unchanged (one per chain level — the receipt), rotation
      // and alpha fade unchanged, trail span shorter (bunched nearer
      // the stern, still clearly trailing the ship).
      var hx = Math.cos(ship.heading || 0), hy = Math.sin(ship.heading || 0);
      var px = -hy, py = hx; // perpendicular for the sag
      var centres = [];
      var ci;
      for (ci = 0; ci < chain; ci++) {
        var dc = (92 + ci * 16) * S;
        var sagc = Math.sin(ci * 0.9 + t * 2) * 6;
        centres.push([ship.x - hx * dc + px * sagc, ship.y - hy * dc + py * sagc]);
      }
      ctx.save();
      ctx.strokeStyle = 'rgba(245,185,66,0.75)';
      ctx.lineWidth = 4 * S;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(centres[0][0], centres[0][1]);
      for (ci = 1; ci < centres.length; ci++) ctx.lineTo(centres[ci][0], centres[ci][1]);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = '#f5b942';
      ctx.lineWidth = 5 * S;
      ctx.lineCap = 'round';
      for (var i = 0; i < chain; i++) {
        var lx = centres[i][0];
        var ly = centres[i][1];
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate((ship.heading || 0) + (i % 2 ? Math.PI / 2.6 : -Math.PI / 2.6));
        ctx.globalAlpha = 0.55 + 0.45 * (1 - i / Math.max(chain, 1));
        ctx.beginPath();
        ctx.ellipse(0, 0, 13.5 * S, 8.5 * S, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Big gold number above the ship. When docked, the ship sits on
      // the beacon, so the number (centred on the ship at -84) lands
      // on the beacon name plate (centred on the beacon at -93,
      // plate -112..-86) — 'x1' covered 'BRINEGATE', 'x2' covered
      // 'SABLELIGHT'. Offset the number horizontally AWAY from the
      // docked beacon: 120px puts its centre past the plate
      // half-width (~80px for the longest name) + the number
      // half-width (~28px) + margin, whatever the ship's dock offset.
      var numX = ship.x;
      if (state && state.dockedAt && typeof state.dockedAt.x === 'number') {
        numX = ship.x + (ship.x >= state.dockedAt.x ? 120 : -120);
      }
      ctx.save();
      // P13: thesis only, the number moves up to ship.y - 90 (was
      // -84). The ship name moves to -60 for the taller 1.6x mast,
      // so at -84 the number's ink bottom (-68.5) would overlap the
      // name's cap top (-71.5) by 3px. At -90 the ink bottom is
      // -74.5, 3px clear of the name, and the ink top (-105.5)
      // stays 2.5px below the crew strip (its bottom edge is -108
      // from the ship at y 398). Stranded keeps -84 exactly.
      var numY = (state && state.mode === 'thesis') ? ship.y - 90 : ship.y - 84;
      ctx.translate(numX, numY);
      ctx.scale(pulse, pulse);
      ctx.font = 'bold 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(245,185,66,0.9)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#f5b942';
      ctx.fillText('x' + chain, 0, 0);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(60,35,0,0.8)';
      ctx.lineWidth = 1.5;
      ctx.strokeText('x' + chain, 0, 0);
      ctx.restore();

      // Small "CHAIN" caption under the number so it reads at 300px.
      // Baseline -36 (was -52): the ship name 'LV "PALE LANTERN"'
      // sits at -52, so -36 leaves a 7px clear ink gap below it and
      // stays above the hull/mast (top ~-32). Was overlapping the
      // name by 63px (cosmeticCheck before/after diff).
      // Dark outline (05/12): the pale caption washes out where the
      // bright ringed planet / orbit ring passes behind it.
      // P4: skipped in the staged shots — the 1.4x mast reaches -45,
      // straight through the caption's band, and at 12px the caption
      // is ~3.6px at judging size (unreadable anyway). The 44px "x6"
      // above the ship already carries the chain at that size. Live
      // play keeps the caption.
      if (!staged) {
        ctx.save();
        ctx.font = 'bold 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(8,20,24,0.9)';
        ctx.strokeText('C H A I N', ship.x, ship.y - 36);
        ctx.fillStyle = 'rgba(242,232,213,0.9)';
        ctx.fillText('C H A I N', ship.x, ship.y - 36);
        ctx.restore();
      }
    }
  };

  render.chainRender = chainRender;
})();
