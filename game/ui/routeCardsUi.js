// routeCardsUi.js — the three route cards, middle column of shot 2.
// Fresh code, written from ARCHITECTURE.md + the reference shot 2.
// Measured from shot 2 (1280x720): panel x 575-890 (315 wide),
// y 65-655 (590 tall). Header 15px bold gold y ~92:
// "PICK 1 OF 3 ROUTES (BURN CHARTS)". Three cards, each ~170 tall:
//   Card A y 102-272, B y 282-452, C y 462-632 (approx, gap 10).
//   Title 16px bold (A teal, B gold, C coral): "ROUTE A — NEAR LANE",
//   right-aligned 11px "RISK · ◆ BEACON".
//   Target 15px bold cream: "-> Driftspire (4 sites)".
//   Costs 14px: "Burn 1 chart · 9 oil · 0.3 sol".
//   Fog/next 14px gold: "Fog T5 (x2.00) · Next find ~+216 (Cache)".
//   Note 11px muted italic: "Spends 1 lowest chart(s) from hold to warp."
//   Button 36px tall: "BURN 1 & JUMP TO DRIFTSPIRE" 14px bold.
// Route data comes from state.routes (array of 3: {key, name, target,
// sites, burn, oil, sols, fogTier, fogMult, nextFind, kind}). Defaults are
// the exact shot-2 routes. nextFind is computed from kind x chain x fog
// (Cache 18 / Relic 32 / Wonder 52, chain 6, fog T5 x2.00): 216 / 384 /
// 624. The old frozen 231/300/360 did not match the formula, so the
// defaults now carry the kind and the formula value.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var X = 575, Y = 65, W = 315, H = 590;
  var DEFAULT_ROUTES = [
    { key: 'A', name: 'NEAR LANE', target: 'Driftspire', sites: 4, burn: 1, oil: 9, sols: 0.3, fogTier: 5, fogMult: 2.00, nextFind: 216, kind: 'Cache' },
    { key: 'B', name: 'MID DRIFT', target: 'Tidedeep', sites: 4, burn: 2, oil: 6, sols: 0.4, fogTier: 5, fogMult: 2.00, nextFind: 384, kind: 'Relic' },
    { key: 'C', name: 'FAR BURN', target: 'Sablelight Verge', sites: 4, burn: 3, oil: 4, sols: 0.2, fogTier: 5, fogMult: 2.00, nextFind: 624, kind: 'Wonder' }
  ];
  var TITLE_COLORS = ['#7FD4C1', '#F5B942', '#E4572E'];
  var BTN = [
    { fill: '#0F2E2E', stroke: '#7FD4C1', label: '#7FD4C1' },
    { fill: '#F5B942', stroke: '#F5B942', label: '#12211F' },
    { fill: '#E4572E', stroke: '#E4572E', label: '#FFFFFF' }
  ];

  function routeCard(ctx, th, x, y, w, h, r, i) {
    // Live state routes use {id, label, fogTier} (no key/name/fogMult);
    // staged defaults use {key, name, fogMult}. Normalise both shapes.
    // LAYOUT (cosmetic fix 05/12): the title and the "RISK · ◆ BEACON"
    // label shared one line and overlapped in the wide fallback font
    // (title 207px + label 104px > 263px inner width), so the risk
    // label now has its OWN line under the title and every row below
    // shifts down; the card is 177 tall (was 168) to keep the same
    // 7px clear of the button. No word or number changed.
    var key = r.key || r.id || 'ABC'[i] || '?';
    var name = r.name || r.label || '';
    var fogMult = (typeof r.fogMult === 'number') ? r.fogMult : th.FOG[th.clamp(r.fogTier || 1, 1, 5)].mult;
    // A taken route (rival claimed its target; routePlanner flagged it)
    // is offered flagged, never as a runnable route: the warning the
    // planner already computed replaces the "Spends..." note, and the
    // button is a disabled grey "SITE TAKEN" ("SITE LOST" when the fog
    // swallowed the target — Fix 3-4), not a jump command.
    // Display-only — the flag/select refusal lives in routePlanner.
    var taken = !!(r.taken || r.blocked);
    th.panel(ctx, x, y, w, h, {
      fill: th.C.panelDark, stroke: 'rgba(245, 185, 66, 0.4)', strokeWidth: 1.2, radius: 10, shadow: false
    });
    th.text(ctx, 'ROUTE ' + key + ' — ' + name, x + 14, y + 22,
      th.font(16, 800), TITLE_COLORS[i % 3], 'left', 'alphabetic');
    th.text(ctx, 'RISK · ◆ BEACON', x + 14, y + 40, th.font(11, 700), th.C.coralSoft, 'left', 'alphabetic');
    th.text(ctx, '-> ' + r.target + ' (' + r.sites + ' sites)', x + 14, y + 62,
      th.font(15, 800), th.C.cream, 'left', 'alphabetic');
    th.text(ctx, 'Burn ' + r.burn + ' chart' + (r.burn === 1 ? '' : 's') + ' · ' + r.oil + ' oil · ' + r.sols + ' sol',
      x + 14, y + 84, th.font(14, 600), th.C.cream, 'left', 'alphabetic');
    th.text(ctx, 'Fog T' + r.fogTier + ' (x' + Number(fogMult).toFixed(2) + ') · Next find ~+' + th.fmt(r.nextFind) + (r.kind ? ' (' + r.kind + ')' : ''),
      x + 14, y + 106, th.font(13, 700), th.C.gold, 'left', 'alphabetic');
    if (taken) {
      th.text(ctx, r.warning || 'SITE TAKEN — REROUTE',
        x + 14, y + 124, th.font(11, 800), th.C.coral, 'left', 'alphabetic');
    } else {
      th.text(ctx, 'Spends ' + r.burn + ' lowest chart(s) from hold to warp.',
        x + 14, y + 124, 'italic 10px "Trebuchet MS", Verdana, sans-serif', th.C.muted, 'left', 'alphabetic');
    }
    var b = BTN[i % 3];
    // Button is 10px wider and the label 12px (was 14px): the longest
    // label ("BURN 3 & JUMP TO SABLELIGHT VERGE", 285px at 13px) did
    // not fit the 263px button in the wide fallback font.
    if (taken) {
      th.button(ctx, x + 10, y + h - 46, w - 20, 34,
        (r.fogLost || r.takenBy === 'FOG') ? 'SITE LOST' : 'SITE TAKEN', null,
        { fill: 'rgba(120, 130, 125, 0.22)', stroke: 'rgba(160, 165, 160, 0.45)', labelSize: 12, labelColor: '#9AA5A0' });
    } else {
      th.button(ctx, x + 10, y + h - 46, w - 20, 34,
        'BURN ' + r.burn + ' & JUMP TO ' + String(r.target).toUpperCase(), null,
        { fill: b.fill, stroke: b.stroke, labelSize: 12, labelColor: b.label });
    }
  }

  function draw(ctx, state, rect) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    rect = rect || { x: X, y: Y, w: W, h: H };
    var routes = th.arr(state, ['routes'], null) || DEFAULT_ROUTES;
    th.panel(ctx, rect.x, rect.y, rect.w, rect.h, {
      fill: 'rgba(6, 28, 27, 0.55)', stroke: 'rgba(245, 185, 66, 0.5)', strokeWidth: 1.5, radius: 12
    });
    // Header 14px (was 15px): 311px in the wide fallback font, 10px
    // past the panel edge; 14px is 290px and fits with 11px to spare.
    th.text(ctx, 'PICK 1 OF 3 ROUTES (BURN CHARTS)', rect.x + 14, rect.y + 26,
      th.font(14, 800), th.C.gold, 'left', 'alphabetic');
    var cardH = 177, gap = 8, y = rect.y + 38, i;
    for (i = 0; i < 3 && i < routes.length; i++) {
      routeCard(ctx, th, rect.x + 12, y, rect.w - 24, cardH, routes[i], i);
      y += cardH + gap;
    }
  }

  root.BOB.ui.routeCardsUi = { draw: draw, X: X, Y: Y, W: W, H: H, DEFAULT_ROUTES: DEFAULT_ROUTES };
})();
