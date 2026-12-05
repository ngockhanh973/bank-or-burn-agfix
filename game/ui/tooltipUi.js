// tooltipUi.js — hover tooltip for worlds / systems / beacons.
// Fresh code, written from ARCHITECTURE.md.
// Draws nothing unless state.tooltip is set by the input module:
//   state.tooltip = { x, y, name, kind, fogTier, fogMult, nextFind,
//                     sites, beacon, visited }
// Geometry: box ~230 wide, auto height by line count, anchored at the
// cursor +14/+14 and flipped inside the 1280x720 canvas when it would
// overflow the right or bottom edge. Small caret triangle points at
// the cursor. Title 14px bold gold (world name), lines 12px cream:
// fog tier with its multiplier (coloured dot), next find value
// (+189, read from state — never hard-coded), sites count, beacon
// status. Vector diamond marker for beacons, plain dot otherwise.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    var tip = th.pick(state, ['tooltip', 'hover'], null);
    if (!tip || typeof tip !== 'object') return;
    var name = th.str(state, ['tooltip.name', 'hover.name'], null);
    if (!name) return;
    var tx = th.num(state, ['tooltip.x', 'hover.x'], 640);
    var ty = th.num(state, ['tooltip.y', 'hover.y'], 360);
    var fogTier = th.num(state, ['tooltip.fogTier', 'hover.fogTier'], null);
    var fogMult = th.num(state, ['tooltip.fogMult', 'hover.fogMult'],
      fogTier ? th.FOG[th.clamp(fogTier, 1, 5)].mult : null);
    var nextFind = th.num(state, ['tooltip.nextFind', 'hover.nextFind', 'nextFind'],
      th.THESIS_REF.nextFind);
    var sites = th.num(state, ['tooltip.sites', 'hover.sites'], null);
    var isBeacon = th.pick(state, ['tooltip.beacon', 'hover.beacon'], false) === true;
    var visited = th.pick(state, ['tooltip.visited', 'hover.visited'], false) === true;
    var kind = th.str(state, ['tooltip.kind', 'hover.kind'], isBeacon ? 'Beacon' : 'System');

    var lines = [];
    if (fogTier) {
      lines.push({ text: 'FOG TIER ' + fogTier + (fogMult ? ' (x' + Number(fogMult).toFixed(2) + ')' : ''), color: th.FOG[th.clamp(fogTier, 1, 5)].color });
    }
    lines.push({ text: 'NEXT FIND ' + th.fmtSigned(nextFind), color: th.C.green });
    if (sites !== null && sites !== undefined) {
      lines.push({ text: sites + ' SITES' + (visited ? ' · VISITED' : ''), color: th.C.cream });
    }
    lines.push({ text: isBeacon ? 'BEACON — DOCK [F] TO BANK' : kind.toUpperCase(), color: th.C.muted });

    var w = 240, h = 34 + lines.length * 20;
    var bx = tx + 16, by = ty + 16;
    if (bx + w > th.W - 8) bx = tx - w - 16;
    if (by + h > th.H - 8) by = ty - h - 16;
    if (bx < 8) bx = 8;
    if (by < 8) by = 8;

    th.panel(ctx, bx, by, w, h, {
      fill: th.C.panelDarker, stroke: th.C.gold, strokeWidth: 1.5, radius: 9
    });
    // Caret pointing back at the cursor.
    ctx.save();
    ctx.fillStyle = th.C.gold;
    ctx.beginPath();
    var ax = th.clamp(tx, bx + 14, bx + w - 14), ay = th.clamp(ty, by + 14, by + h - 14);
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + (bx > tx ? 10 : -10), ay - 6);
    ctx.lineTo(ax + (bx > tx ? 10 : -10), ay + 6);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    if (isBeacon) th.diamond(ctx, bx + 18, by + 20, 7, th.C.gold, th.C.cream);
    else {
      ctx.save();
      ctx.beginPath(); ctx.arc(bx + 18, by + 20, 6, 0, Math.PI * 2);
      ctx.fillStyle = fogTier ? th.FOG[th.clamp(fogTier, 1, 5)].color : th.C.gold;
      ctx.fill(); ctx.restore();
    }
    th.text(ctx, name.toUpperCase(), bx + 32, by + 25, th.font(14, 800), th.C.gold, 'left', 'alphabetic');
    var i;
    for (i = 0; i < lines.length; i++) {
      th.text(ctx, lines[i].text, bx + 14, by + 50 + i * 20, th.font(12, 700), lines[i].color, 'left', 'alphabetic');
    }
  }

  root.BOB.ui.tooltipUi = { draw: draw };
})();
