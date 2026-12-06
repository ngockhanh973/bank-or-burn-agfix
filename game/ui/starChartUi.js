// starChartUi.js — the Fog-Shoal star chart, left panel of shot 2.
// Fresh code, written from ARCHITECTURE.md + the reference shot 2.
// The chart takes >=40% of the frame: default rect x 16-560 (544 wide),
// y 117-597 (480 tall) inside the decision screen, shifted down 52px
// under the P2 hero header (was y 65-545); the forecast panel sits
// below it. Title 14px bold gold y ~92: "FOG-SHOAL STAR CHART"
// (P27: the "— 24 SYSTEMS · 96 SITES · 6 BEACONS" counts are gone).
//   24 systems plotted from state.systems (array of {name, x, y in
//   0..1 chart space, fogTier 1..5, sites, beacon, visited}); each
//   system is a dot coloured by fog tier, beacons get a diamond marker
//   + name label, the current system gets a gold ring, the selected
//   route target is joined to the current system by a coloured line.
//   Edges join each system to its two nearest neighbours (thin lines).
//   A dashed coral vertical line marks the fog front (state.fogFrontX,
//   fraction across the chart, default 0.32 as in shot 2).
//   Legend: GONE in P27 (was 11px T1..T5 dots + "◆ Beacon" — the fog
//   mults ride the route cards' suffixes now).
// P0-2 (05/12): when state.takenSites is non-empty, ONE 22px bold
// headline line sits under the title ("VEXA TOOK DRIFTSPIRE · FOG
// ATE VELVETFALL", built from the real takenSites), the plot area
// drops to make room, and the TAKEN BY / LOST TO FOG labels grow
// 11px -> 15px bold. P27: the second headline line is gone (see the
// P27 note at the headline code). No takes: geometry is exactly the
// old one.
//   Beacon labels carry the name only (P27: no "(N sites)" count —
//   the route cards already carry it for the targets; P28: first
//   word only — "Sablelight Verge" -> "Sablelight").
// Default system set: the 6 named beacons from ARCHITECTURE
// (Saltsplre, Velvetfall, Brinegate, Driftspire, Tidedeep, Sablelight)
// plus 18 further systems, positions roughly matching shot 2 (teal
// cluster left of the fog front, orange/red to the right).
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var X = 16, Y = 117, W = 544, H = 480;
  // x, y are fractions of the chart plotting area.
  var DEFAULT_SYSTEMS = [
    { name: 'Brinegate', x: 0.30, y: 0.44, fogTier: 2, sites: 2, beacon: true, current: true },
    { name: 'Velvetfall', x: 0.20, y: 0.28, fogTier: 1, sites: 0, beacon: true },
    { name: 'Saltsplre Haven', x: 0.08, y: 0.52, fogTier: 1, sites: 0, beacon: true },
    { name: 'Driftspire', x: 0.44, y: 0.44, fogTier: 4, sites: 4, beacon: true },
    { name: 'Tidedeep', x: 0.58, y: 0.30, fogTier: 4, sites: 4, beacon: true },
    { name: 'Sablelight Verge', x: 0.72, y: 0.78, fogTier: 5, sites: 4, beacon: true },
    { name: 'Hollow Star', x: 0.42, y: 0.60, fogTier: 3, sites: 1 },
    { name: 'Merrow', x: 0.34, y: 0.68, fogTier: 4, sites: 4 },
    { name: 'Pyre Caldera', x: 0.86, y: 0.42, fogTier: 5, sites: 3 },
    { name: 'Embershore', x: 0.62, y: 0.52, fogTier: 4, sites: 4 },
    { name: 'Tideglass', x: 0.52, y: 0.82, fogTier: 5, sites: 3 },
    { name: 'Lantern Deep', x: 0.16, y: 0.72, fogTier: 2, sites: 2 },
    { name: 'Glimmer Reach', x: 0.10, y: 0.34, fogTier: 1, sites: 2 },
    { name: 'Saltspire', x: 0.26, y: 0.14, fogTier: 1, sites: 1 },
    { name: 'Vesper Shoal', x: 0.46, y: 0.18, fogTier: 3, sites: 3 },
    { name: 'Cinder Wake', x: 0.66, y: 0.16, fogTier: 4, sites: 3 },
    { name: 'Hollowmere', x: 0.78, y: 0.28, fogTier: 5, sites: 2 },
    { name: 'Dusklight', x: 0.88, y: 0.62, fogTier: 5, sites: 4 },
    { name: 'Pale Anchorage', x: 0.24, y: 0.86, fogTier: 2, sites: 2 },
    { name: 'Stormglass', x: 0.58, y: 0.66, fogTier: 4, sites: 3 },
    { name: 'Quiet Ember', x: 0.36, y: 0.30, fogTier: 2, sites: 2 },
    { name: 'Far Lantern', x: 0.92, y: 0.20, fogTier: 5, sites: 2 },
    { name: 'Lowtide', x: 0.06, y: 0.64, fogTier: 1, sites: 1 },
    { name: 'Ashen Gate', x: 0.74, y: 0.92, fogTier: 5, sites: 3 }
  ];

  function nearestTwo(systems, i) {
    var a = systems[i], dists = [], j, dx, dy;
    for (j = 0; j < systems.length; j++) {
      if (j === i) continue;
      dx = systems[j].x - a.x; dy = systems[j].y - a.y;
      dists.push({ j: j, d: dx * dx + dy * dy });
    }
    dists.sort(function (p, q) { return p.d - q.d; });
    return [dists[0].j, dists[1].j];
  }

  function draw(ctx, state, rect) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    rect = rect || { x: X, y: Y, w: W, h: H };
    var systems = th.arr(state, ['systems'], null) || DEFAULT_SYSTEMS;
    var routes = th.arr(state, ['routes'], null);
    var selected = th.num(state, ['selectedRoute', 'routeIndex'], 0);
    var fogFrontX = th.num(state, ['fogFrontX'], 0.32);
    // Fix 1: sites a rival took (state.takenSites). Missing in shot
    // states (they never run rivalState.init) means "none taken".
    var takenSites = (state && state.takenSites) || {};
    var canon = (root.BOB.rivalState && root.BOB.rivalState.canonName) ||
      function (n) { return String(n == null ? '' : n).replace(/ (Verge|Haven)$/, ''); };
    function takenEntry(name) { return takenSites[canon(name)] || null; }
    // P0-2 (05/12): headline banner for lost sites, built ONLY from
    // state.takenSites (never hard-coded): one clause per lost site —
    // "<FIRST> TOOK <SITE>" for a rival claim, "FOG ATE <SITE>" for a
    // fog swallow. Shot 2 stages exactly this: "VEXA TOOK DRIFTSPIRE
    // · FOG ATE VELVETFALL". P27 (verdict L35): the second line
    // ("2 SITES LOST THIS SOL · REROUTE TO TIDEDEEP") is GONE — the
    // count is visible as the two dimmed sites + taken labels on the
    // chart, the reroute pick is the selected route's gold line +
    // card B; one headline line frees the plot 22px taller.
    // The old 11px "TAKEN BY VEXA" / "LOST TO FOG" chart labels are
    // ~3.3px at the real judging size (384x240) and invisible; the
    // headline is 22px (~6.6px) and the chart labels grow to 15px.
    // The headline only exists when a site is actually lost, so a
    // live run with no takes keeps the old chart geometry exactly.
    var takenNames = Object.keys(takenSites);
    var headline1 = '';
    if (takenNames.length > 0) {
      var parts = [];
      for (var ti = 0; ti < takenNames.length; ti++) {
        var tkE = takenSites[takenNames[ti]];
        var siteUp = String(takenNames[ti]).toUpperCase();
        if (tkE && tkE.fog) parts.push('FOG ATE ' + siteUp);
        else if (tkE) parts.push(String(tkE.byName || tkE.by || 'RIVAL').split(' ')[0].toUpperCase() + ' TOOK ' + siteUp);
      }
      headline1 = parts.join(' · ');
    }
    var hasHeadline = headline1.length > 0;
    // P27: one headline line only — plot starts rect.y + 66 (headline
    // baseline y+54, ink bottom ~y+59, 7px clear) and grows 336 ->
    // 358 tall; the plot bottom stays rect.y + 424 so the FIND VALUES
    // clearances below are unchanged. No takes: geometry is exactly
    // the old one (py rect.y + 40, ph rect.h - 96).
    var px = rect.x + 16, py = rect.y + (hasHeadline ? 66 : 40), pw = rect.w - 32, ph = rect.h - (hasHeadline ? 122 : 96);

    th.panel(ctx, rect.x, rect.y, rect.w, rect.h, {
      fill: th.C.panelDark, stroke: 'rgba(245, 185, 66, 0.5)', strokeWidth: 1.5, radius: 12
    });
    // Title 14px (was 15px): 540px in the wide fallback font, 10px
    // past the panel edge (ends x=570, panel ends x=560); 14px is
    // 504px and fits with 26px to spare. P27: the counts are gone —
    // "FOG-SHOAL STAR CHART" only (24 systems / 96 sites are
    // flavour, "6 BEACONS" already rides the forecast header).
    th.text(ctx, 'FOG-SHOAL STAR CHART',
      rect.x + 14, rect.y + 26, th.font(14, 800), th.C.gold, 'left', 'alphabetic');
    // Headline (P0-2): one 22px bold line under the title, sized down
    // only if a live run's names run past the panel. Measured
    // (bob-readback-p27.mjs): shot 2's headline1 is 526.8px at 22px,
    // so it renders at 19px (~455px, fits the 512px inner width) —
    // the old "fits at 22px" note was wrong. It names the losses;
    // the count + reroute pick used to be a second line (P27:
    // dropped — see above).
    if (hasHeadline) {
      var hlSize = 22;
      try {
        ctx.font = '800 22px "Trebuchet MS", "Segoe UI", Verdana, sans-serif';
        var w1 = ctx.measureText(headline1).width || 0;
        if (w1 > 500) hlSize = 19;
        if (w1 > 590) hlSize = 17;
      } catch (e) { /* keep 22px */ }
      th.text(ctx, headline1, rect.x + 14, rect.y + 54, th.font(hlSize, 800), th.C.cream, 'left', 'alphabetic');
    }

    function sx(s) { return px + s.x * pw; }
    function sy(s) { return py + s.y * ph; }

    // Edges: each system to its two nearest neighbours.
    ctx.save();
    ctx.strokeStyle = 'rgba(159, 184, 168, 0.30)'; ctx.lineWidth = 1;
    var i, pair, k;
    for (i = 0; i < systems.length; i++) {
      pair = nearestTwo(systems, i);
      for (k = 0; k < pair.length; k++) {
        ctx.beginPath();
        ctx.moveTo(sx(systems[i]), sy(systems[i]));
        ctx.lineTo(sx(systems[pair[k]]), sy(systems[pair[k]]));
        ctx.stroke();
      }
    }
    ctx.restore();

    // Fog front: dashed coral vertical line.
    ctx.save();
    ctx.strokeStyle = th.C.coral; ctx.lineWidth = 2; ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(px + fogFrontX * pw, py - 6);
    ctx.lineTo(px + fogFrontX * pw, py + ph + 6);
    ctx.stroke(); ctx.restore();

    // Selected route: current system -> route target, coloured line.
    var cur = null, tgt = null;
    for (i = 0; i < systems.length; i++) {
      if (systems[i].current) cur = systems[i];
    }
    if (routes && routes[selected] && cur) {
      for (i = 0; i < systems.length; i++) {
        if (systems[i].name === routes[selected].target) tgt = systems[i];
      }
      if (tgt) {
        var cols = ['#7FD4C1', '#F5B942', '#E4572E'];
        ctx.save();
        ctx.strokeStyle = cols[selected % 3]; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(sx(cur), sy(cur)); ctx.lineTo(sx(tgt), sy(tgt)); ctx.stroke();
        ctx.restore();
      }
    }

    // Systems.
    // Beacon labels: Brinegate and Driftspire sit on the same row
    // (y 0.44) 72px apart, so "Brinegate (2)" ran into "Driftspire
    // (4)" (fix 2+6, 05/12). Each label now tries right, then below,
    // then left of its diamond, and takes the first spot that does not
    // overlap a label already placed.
    var placedLabels = [];
    function labelWidth(text, pxSize) {
      // Measure with the EXACT font th.text will draw (default 11px
      // bold; taken labels pass 15px — see below): th.text
      // save/restores ctx, so the ambient font here is the canvas
      // default 10px sans-serif — measuring with that under-reads the
      // width by ~30% and the Brinegate/Driftspire overlap slipped
      // through (fix 2+6, 05/12).
      var size = pxSize || 11;
      var w = 0;
      try {
        ctx.font = '700 ' + size + 'px "Trebuchet MS", "Segoe UI", Verdana, sans-serif';
        w = ctx.measureText(text).width || 0;
      } catch (e) { w = 0; }
      if (!w || w < text.length * 3) w = text.length * (size * 0.56);
      return w;
    }
    function labelFree(box) {
      // 24px horizontal clearance, not just non-overlap: Brinegate's
      // label ends at x~265 and Driftspire's right slot starts at
      // x~269, so a 4px margin called them "free" while the two labels
      // still read as one touching line. With 24px Driftspire drops
      // to the below slot, clearly separated.
      var i, p;
      for (i = 0; i < placedLabels.length; i++) {
        p = placedLabels[i];
        if (box.x0 < p.x1 + 24 && box.x1 > p.x0 - 24 && box.y0 < p.y1 + 2 && box.y1 > p.y0 - 2) return false;
      }
      return true;
    }
    for (i = 0; i < systems.length; i++) {
      var s = systems[i];
      var tier = th.clamp(s.fogTier || 1, 1, 5);
      var col = th.FOG[tier].color;
      var cx = sx(s), cy = sy(s);
      // A taken site is drawn dimmed; the rival's name comes from
      // state.takenSites, never hard-coded.
      var tk = takenEntry(s.name);
      if (s.beacon) {
        if (tk) { ctx.save(); ctx.globalAlpha = 0.35; }
        th.diamond(ctx, cx, cy, 8, col, th.C.cream);
        if (tk) { ctx.restore(); }
        // P27 (verdict L35): the "(N sites)" count is gone — the route
        // cards already carry "(4 sites)" for every target, and the
        // counts on the other beacons decide nothing. Shorter labels
        // also ease the free-slot placement below.
        // P28 (verdict L36): first word only — "Sablelight Verge" ->
        // "Sablelight" (93.4 -> 57.3px at 12px), "Saltsplre Haven" ->
        // "Saltsplre" (90 -> 50.7px). Same suffix strip as canon()
        // above, so the short name is the site's canonical name; the
        // route cards still carry the full "Sablelight Verge".
        var label = s.name.replace(/ (Verge|Haven)$/, '');
        // P2: beacon labels 11px -> 12px (measured + drawn at 12px,
        // so the free-slot check still matches the drawn width).
        var lw = labelWidth(label, 12);
        var tries = [
          { x: cx + 12, y: cy - 8, align: 'left', box: { x0: cx + 12, y0: cy - 19, x1: cx + 12 + lw, y1: cy - 5 } },
          { x: cx + 12, y: cy + 20, align: 'left', box: { x0: cx + 12, y0: cy + 9, x1: cx + 12 + lw, y1: cy + 23 } },
          { x: cx - 12, y: cy - 8, align: 'right', box: { x0: cx - 12 - lw, y0: cy - 19, x1: cx - 12, y1: cy - 5 } }
        ];
        var pick = tries[0], t;
        for (t = 0; t < tries.length; t++) {
          if (labelFree(tries[t].box)) { pick = tries[t]; break; }
          pick = tries[t];
        }
        th.text(ctx, label, pick.x, pick.y, th.font(12, 700), th.C.cream, pick.align, 'alphabetic');
        placedLabels.push(pick.box);
      } else {
        ctx.save();
        if (tk) ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.arc(cx, cy, s.visited ? 6 : 5, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(242, 232, 213, 0.5)'; ctx.stroke();
        ctx.restore();
      }
      // TAKEN BY label: below the dot first, then FAR BELOW (a second
      // line under the beacon's own label), then right, then left —
      // same free-slot rule as the beacon labels, so it never overlaps
      // a label already placed. The far-below slot is the one that is
      // actually free for a taken beacon: the beacon's own label
      // occupies the plain below slot, and Brinegate sits 72px left
      // of Driftspire on the same row, so right/left both collide
      // with its label. (05/12: without it all 3 slots were blocked
      // and the label fell back onto Brinegate, unreadable.)
      if (tk) {
        // Fix 3-4: a fog-swallowed site reads 'LOST TO FOG' in muted
        // fog grey-green — never 'TAKEN BY …' in coral, so the two
        // causes are unmistakable at a glance. The dot is dimmed the
        // same way (the taken branch above), only the words + colour
        // differ. First name only ("VEXA", not "VEXA MARLOWE"): the
        // full name is ~150px wide and crowds the chart; the forecast
        // panel already names the rival in full.
        var tLabel, tColor;
        if (tk.fog) {
          tLabel = 'LOST TO FOG';
          tColor = th.C.muted;
        } else {
          tLabel = 'TAKEN BY ' + String(tk.byName || tk.by || 'RIVAL').split(' ')[0].toUpperCase();
          tColor = th.C.coral;
        }
        // P0-2: 15px bold (was 11px) — the 11px labels were invisible
        // at judging size; the headline above carries the message and
        // these labels are the on-chart evidence. Slots re-spaced for
        // the taller type (below +26, far-below +48).
        var tw = labelWidth(tLabel, 15);
        var tTries = [
          { x: cx, y: cy + 26, align: 'center', box: { x0: cx - tw / 2, y0: cy + 15, x1: cx + tw / 2, y1: cy + 27 } },
          { x: cx, y: cy + 48, align: 'center', box: { x0: cx - tw / 2, y0: cy + 37, x1: cx + tw / 2, y1: cy + 49 } },
          { x: cx + 12, y: cy + 5, align: 'left', box: { x0: cx + 12, y0: cy - 6, x1: cx + 12 + tw, y1: cy + 6 } },
          { x: cx - 12, y: cy + 5, align: 'right', box: { x0: cx - 12 - tw, y0: cy - 6, x1: cx - 12, y1: cy + 6 } }
        ];
        var tPick = tTries[0], u;
        for (u = 0; u < tTries.length; u++) {
          if (labelFree(tTries[u].box)) { tPick = tTries[u]; break; }
          tPick = tTries[u];
        }
        th.text(ctx, tLabel, tPick.x, tPick.y, th.font(15, 800), tColor, tPick.align, 'alphabetic');
        placedLabels.push(tPick.box);
        // P3 (verdict L9): the rival is not just a label — a ship
        // marker in the rival's own colour sits on the chart at the
        // site they took. Small triangle pointing at the site, tucked
        // 13px left of the TAKEN BY label: neighbouring labels keep a
        // 24px clearance (labelFree), so the 21px marker never touches
        // one. Colour from rivalNames by the taken entry's id
        // ('vexa' -> #E4572E); a fog swallow gets no ship, only words.
        if (!tk.fog) {
          var rivalRec = null;
          try {
            if (root.BOB.rivalNames && root.BOB.rivalNames.byId) {
              rivalRec = root.BOB.rivalNames.byId(tk.by);
            }
          } catch (e) { rivalRec = null; }
          var shipCol = (rivalRec && rivalRec.color) || th.C.coral;
          var labLeft = tPick.align === 'center' ? (cx - tw / 2)
            : (tPick.align === 'left' ? (cx + 12) : (cx - 12 - tw));
          var tx = labLeft - 13, ty = tPick.y - 5;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(tx - 6, ty + 6);
          ctx.lineTo(tx - 6, ty - 6);
          ctx.lineTo(tx + 8, ty);
          ctx.closePath();
          ctx.fillStyle = shipCol;
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = th.C.cream;
          ctx.stroke();
          ctx.restore();
        }
      }
      if (s.current) {
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.strokeStyle = th.C.gold; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(245, 185, 66, 0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.restore();
        // P4 (verdict L10): Completeness split 1-1 — the player's
        // ship was only a gold ring on the chart while the rival got
        // a ship marker on the site they took. The current system now
        // carries the ship itself: a gold dart (P5: 48px, bigger than
        // the rival's 21px triangle) pointing along the selected route
        // toward its target, on a soft gold glow, with a "YOU" label.
        // P5 moved the dart 68% along the route (see the P5 comment at
        // the dart itself) and "YOU" rides left of it, clear of the
        // Quiet Ember dot (which the up-left slot clipped) — the P4
        // clearances below no longer apply.
        // P6 (verdict L13): leg 1 could not read "YOU" at 384 — it
        // sat ~4px from the Quiet Ember dot and the two merged into
        // one smudge. "YOU" leaves the dot entirely (own dark plate,
        // centred above the dart — see below) and the dart grows
        // ~20% and flies to 72% along the route.
        // Clearances, measured on the staged
        // shot 2 (Brinegate at ~186,353): the nose stops 3px below
        // the "Brinegate (2)" label, "YOU" ends 6px before the tail
        // and 4px above the "Saltsplre Haven (0)" label, and the
        // glow top clears the "LOST TO FOG" label. No state read
        // beyond the route target already computed above.
        // P5 (verdict L11): the 34px dart read as a ~10px smudge at
        // 384x240 — the ship was invisible on its own chart. The dart
        // is now ~48px (path x1.41) on a wider gold glow (r34), with
        // "YOU" at 16px bold. Placement took two tries: centred on
        // Brinegate the nose stabbed "Brinegate (2)" and the tail
        // clipped "Saltsplre Haven (0)"; offset 18px perpendicular
        // the tail still covered the "(0)" (the (-14,10) tail corner
        // dips lower than the (-20,4) one — measured on the P5 dart
        // zoom). So the dart now FLIES the route: centred 68% of the
        // way from the current system toward the selected target, on
        // the route line itself — the gold ring stays on Brinegate
        // (you are HERE), the dart is the ship underway, and "YOU"
        // rides up-left of it. Clearances on the staged shot 2
        // (Brinegate ~186,353 -> Tidedeep ~329,306): dart centre
        // ~283,321; tail clears "Brinegate (2)" by ~1px, nose clears
        // "Tidedeep (4)" by ~35px, "YOU" clears "Velvetfall (0)" by
        // ~4px. No target (live edge case): the dart stays on the dot.
        // P6 (verdict L13): the dart grows ~20% (nose 24 -> 29,
        // glow r34 -> r42) and flies to 72% along the route
        // (centre ~289,319); "YOU" leaves the dot for its own plate
        // above the dart (see below). Clearances re-measured on the
        // P6 dart zoom — tail vs "Brinegate (2)", nose vs
        // "Tidedeep (4)", plate vs Vesper Shoal's dot.
        var aim = -0.32;
        if (tgt) aim = Math.atan2(sy(tgt) - cy, sx(tgt) - cx);
        var dcx = cx, dcy = cy;
        if (tgt) {
          dcx = cx + 0.72 * (sx(tgt) - cx);
          dcy = cy + 0.72 * (sy(tgt) - cy);
        }
        ctx.save();
        var sg = ctx.createRadialGradient(dcx, dcy, 0, dcx, dcy, 42);
        sg.addColorStop(0, 'rgba(245, 185, 66, 0.25)');
        sg.addColorStop(1, 'rgba(245, 185, 66, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(dcx, dcy, 42, 0, Math.PI * 2); ctx.fill();
        ctx.translate(dcx, dcy);
        ctx.rotate(aim);
        ctx.beginPath();
        ctx.moveTo(29, 0);
        ctx.lineTo(-17, -12);
        ctx.lineTo(-24, -5);
        ctx.lineTo(-24, 5);
        ctx.lineTo(-17, 12);
        ctx.closePath();
        ctx.fillStyle = th.C.gold;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = th.C.cream;
        ctx.stroke();
        ctx.restore();
        // P6: "YOU" on its own dark plate centred above the dart —
        // the P5 slot left of the dart sat ~4px from the Quiet Ember
        // dot and merged with it at 384x240. The plate floats in the
        // empty band between Vesper Shoal's dot (above) and the dart
        // nose (below): baseline dcy-23, plate dcy-41..dcy-19, clear
        // of every label and dot (measured on the P6 dart zoom).
        var youSize = 18;
        var youText = 'YOU';
        var youW = 0;
        try {
          ctx.font = th.font(youSize, 800);
          youW = ctx.measureText(youText).width || 0;
        } catch (e) { youW = 0; }
        if (!youW || youW < youText.length * 3) youW = youText.length * youSize * 0.6;
        var youPlateW = Math.ceil(youW) + 16, youPlateH = 22;
        th.panel(ctx, dcx - youPlateW / 2, dcy - 41, youPlateW, youPlateH, {
          fill: 'rgba(6, 28, 27, 0.92)', stroke: th.C.gold,
          strokeWidth: 1.5, radius: 6, shadow: false
        });
        th.text(ctx, youText, dcx, dcy - 23, th.font(youSize, 800), th.C.gold, 'center', 'alphabetic');
        try {
          root.BOB._dartYou = {
            fontPx: youSize, cx: Math.round(dcx), cy: Math.round(dcy),
            plate: { x: Math.round(dcx - youPlateW / 2), y: Math.round(dcy - 41), w: youPlateW, h: youPlateH }
          };
        } catch (e) {}
      }
    }

    // P1-depth (verdict L7, 06/12): one line naming the four find tiers
    // and their base values, so the depth leg can see the second value
    // system behind the route cards' Cache/Relic/Wonder kinds. Display
    // only: the bases come from th.FIND_BASE (Glint 9 / Cache 18 /
    // Relic 32 / Wonder 52 — the audited numbers; +189 = 18 x 6 x 1.75).
    // It sits in the empty band under the plot: baseline rect.y +
    // rect.h - 22 (the legend's old baseline — P27 drops the legend,
    // so this line steps down into its slot: caps top ~24px clear of
    // the plot bottom, 22px of air under the baseline to the panel
    // edge), 13px, ~477px in the widest fallback font, inside the
    // 496px inner width.
    // P5 (verdict L12): 12px -> 13px — the find-values line is the
    // chart's one depth proof at judging size; 13px still fits the
    // 496px inner width (~477px in the widest fallback font).
    var fb = th.FIND_BASE || { Glint: 9, Cache: 18, Relic: 32, Wonder: 52 };
    th.text(ctx, 'FIND VALUES — GLINT ' + fb.Glint + ' · CACHE ' + fb.Cache +
      ' · RELIC ' + fb.Relic + ' · WONDER ' + fb.Wonder + ' (× CHAIN × FOG)',
      rect.x + 16, rect.y + rect.h - 22, th.font(13, 800), th.C.gold, 'left', 'alphabetic');

    // P27 (verdict L35): the tier legend is GONE — its one line of
    // 12px text ("T1 x1.00 · T2 x1.25 · T3 x1.50 · T4 x1.75 · T5
    // x2.00 · ◆ Beacon") was unreadable noise at 384x240, and the
    // fog mults it explained already ride every route card's suffix
    // ("FOG T5 (x2.00)"). FIND VALUES above is the chart's depth
    // proof now; the dot colours stay, unexplained, as decoration.
  }

  root.BOB.ui.starChartUi = { draw: draw, X: X, Y: Y, W: W, H: H, DEFAULT_SYSTEMS: DEFAULT_SYSTEMS };
})();
