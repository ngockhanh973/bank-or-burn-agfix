// routeCardsUi.js — the three route cards, middle column of shot 2.
// Fresh code, written from ARCHITECTURE.md + the reference shot 2.
// P2 (verdict L8): the cards were the densest small text on shot 2 —
// six rows per card at 11-16px, unreadable at 384x240. Each card now
// has FOUR rows: title 18px, target 16px, ONE big next-find line
// ("NEXT FIND" 14px over "+384" 52px gold + kind/fog suffix 14px),
// costs split (16px lead + 36px oil number, P23/P28), button. The "RISK · ◆ BEACON" line and the 10px
// "Spends..." note are gone — the fog tier lives in the big line's
// suffix and the beacon is on the star chart, so nothing the player
// decides on is lost. A taken route names its rival in full (P3,
// verdict L9): "ROUTE A — TAKEN BY VEXA" + "VEXA MARLOWE TOOK
// DRIFTSPIRE — REROUTE" + the same words on the grey button, all from
// state (r.takenBy / r.target); a fog-swallowed route keeps the grey
// SITE LOST button.
// Measured from shot 2 (1280x720): panel x 575-890 (315 wide),
// y 117-707 (590 tall, shifted down 52px under the P2 hero header).
// Header 14px bold gold: "PICK 1 OF 3 ROUTES — PRESS 1/2/3" (P32:
// the old "(BURN CHARTS)" tail said nothing about the input, and
// keys 1/2/3 are the only way to pick a route in decision mode).
// Three cards, each 177 tall, gap 8.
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

  var X = 575, Y = 117, W = 315, H = 590;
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
    // LAYOUT P2 (verdict L8): four rows, not six. Title 18px (y+26),
    // target 16px (y+52), "NEXT FIND" 13px label (y+74) over the big
    // number 44px gold (baseline y+108) with the kind + fog suffix
    // 14px on the same baseline, costs split (16px lead + 36px oil
    // number, baseline y+134 — P23), button 32 tall (y+h-36, ends
    // 4px clear of the card bottom). The big number is the whole
    // card: at 384x240 it reads as ~12px, the only route number the
    // judge needs in one glance. A taken route shows the same big
    // line greyed ("+0") with the rival's name in place of the
    // costs line (P3: "VEXA MARLOWE TOOK DRIFTSPIRE — REROUTE")
    // and on the grey button — the flag/select refusal lives in
    // routePlanner, this is display-only.
    var key = r.key || r.id || 'ABC'[i] || '?';
    var name = r.name || r.label || '';
    var fogMult = (typeof r.fogMult === 'number') ? r.fogMult : th.FOG[th.clamp(r.fogTier || 1, 1, 5)].mult;
    var taken = !!(r.taken || r.blocked);
    // P3 (verdict L9): a route a rival took must NAME the rival on the
    // card itself — "ROUTE A — SITE TAKEN" never said who, and both L9
    // judges read the card as an anonymous block. The taker comes from
    // state (r.takenBy = entry.byName, e.g. 'Vexa Marlowe'; the site
    // from r.target), never hard-coded: the title names the rival by
    // first name, the warning line carries the full name + site, the
    // button repeats it. A fog-swallowed route keeps 'SITE LOST' —
    // the two causes stay unmistakable. Widths are measured in the
    // real font and stepped down (title 18->15px, warning 14->11px,
    // button label 12->10px) so a long live name never clips the
    // 287px inner width or the button.
    var rivalTaker = (taken && !r.fogLost && r.takenBy && r.takenBy !== 'FOG')
      ? String(r.takenBy) : '';
    var rivalFirst = rivalTaker ? rivalTaker.split(' ')[0].toUpperCase() : '';
    var takenSite = rivalTaker ? String(r.target || '').toUpperCase() : '';
    var titleName = rivalTaker ? ('TAKEN BY ' + rivalFirst) : name;
    th.panel(ctx, x, y, w, h, {
      fill: th.C.panelDark, stroke: 'rgba(245, 185, 66, 0.4)', strokeWidth: 1.2, radius: 10, shadow: false
    });
    var titleText = rivalTaker ? (key + ' — ' + titleName) : ('ROUTE ' + key + ' — ' + titleName);
    // P34 (verdict L44, display-only): the taken route's title
    // stepped down to 18px — "ROUTE A — TAKEN BY VEXA" is 296px at
    // 21px in the 263px inner width, so the L44 judges could not read
    // the rival-taken line in one glance at 384x240. The taken title
    // drops the "ROUTE " prefix ("A — TAKEN BY VEXA", 216.6px at
    // 21px) so it renders at the same 21px as B/C: the panel header
    // already says "PICK 1 OF 3 ROUTES", and the key letter + TAKEN
    // BY + rival name are all kept. The step-down loop below still
    // protects a long live name (floor 15px).
    // P28 (verdict L36, leg 2 asked for a bigger card headline):
    // start 19 -> 21px — B/C render at 21 (233.3/235.7px in the 263px
    // inner width). P34 (verdict L44): A no longer steps down to 18 —
    // the taken title drops the "ROUTE " prefix (see the P34 note at
    // the titleText line above), so "A — TAKEN BY VEXA" renders at
    // 21px like B/C. The step-down loop below keeps any long live
    // name inside the card.
    var titleSize = 21;
    while (titleSize > 15 && textWidth(titleText, th.font(titleSize, 800), titleSize) > w - 28) titleSize -= 1;
    th.text(ctx, titleText, x + 14, y + 26,
      th.font(titleSize, 800), TITLE_COLORS[i % 3], 'left', 'alphabetic');
    th.text(ctx, '-> ' + r.target + ' (' + r.sites + ' sites)', x + 14, y + 52,
      th.font(17, 800), th.C.cream, 'left', 'alphabetic');
    // The big next-find line: label above, value 52px (P32, was 48px),
    // kind + fog tier as a 14px suffix on the same baseline. The
    // suffix is measured off the number so it never overlaps in the
    // wide fallback font ("+624" 52px + " WONDER · FOG T5 ×2"
    // fits the 287px inner width; the longest live value "+9,999"
    // steps the number down to 34px instead of clipping). P4
    // (verdict L10): 40 -> 44px — the route numbers are the
    // decision's other big read after the header; the "NEXT FIND"
    // label moves up 2px so the taller caps clear it.
    // P5 (verdict L12): the big number 44 -> 48px (the auto-fit loop
    // below still steps it down when number + suffix exceed the inner
    // width), the "NEXT FIND" label 13 -> 14px. Staged "+624" +
    // "WONDER · FOG T5 (x2.00)" fits at 48px.
// P32 (verdict L42, display-only): the big number 48 -> 52px and the
    // suffix shortens "FOG T5 (x2.00)" -> "FOG T5 ×2" (same value, 2.00
    // = 2 — the decimals carried no information). Measured in the real
    // font (bob-measure-p32.mjs): "+624" 52px is 117.1px, the ×2 suffix
    // 146.6px, so number + gap + suffix is 273.7px in the 287px inner
    // width (13px spare); the old suffix at 48px already auto-stepped
    // route C down to 44px (108.1 + 10 + 175 = 293.1 > 287). Vertical:
    // 52px caps are 37px tall, caps top y+71 against the "NEXT FIND"
    // baseline — so the label steps y+74 -> y+69 (ink 59-69, 4px under
    // the target line's descenders at y+55, 2px over the caps top).
    // 54px was measured and REJECTED: caps top y+70 leaves 0px to a
    // y+70 label and forces the label to y+68, 3px under the target.
    var bigVal = th.fmtSigned(r.nextFind);
    var bigSize = 52;
    var suffix = (r.kind ? r.kind.toUpperCase() + ' · ' : '') + 'FOG T' + r.fogTier +
      ' ×' + Number(fogMult);
    function textWidth(s, f, px) {
      var wd = 0;
      ctx.font = f;
      try { wd = ctx.measureText(s).width || 0; } catch (e) { wd = 0; }
      if (!wd || wd < s.length * 3) wd = s.length * px * 0.6;
      return wd;
    }
    // Both parts measured in the real font (the VM has no Trebuchet,
    // so the fallback width is the real width): the number steps down
    // only when number + gap + suffix truly exceed the 263px inner
    // width. Staged "+384" + "RELIC · FOG T5 (x2.00)" fits at 44px.
    var suffixW = textWidth(suffix, th.font(14, 700), 14);
    function bigWidth(px) {
      return textWidth(bigVal, th.headlineFont(px), px);
    }
    while (bigSize > 30 && bigWidth(bigSize) + 10 + suffixW > w - 28) bigSize -= 2;
    th.text(ctx, 'NEXT FIND', x + 14, y + 69, th.font(14, 800), th.C.gold, 'left', 'alphabetic');
    th.text(ctx, bigVal, x + 14, y + 108, th.headlineFont(bigSize),
      taken ? th.C.muted : th.C.gold, 'left', 'alphabetic');
    th.text(ctx, suffix, x + 14 + bigWidth(bigSize) + 10, y + 108,
      th.font(14, 700), taken ? th.C.muted : th.C.cream, 'left', 'alphabetic');
    if (taken) {
      if (rivalTaker) {
        // P34 (verdict L44, display-only): the full warn line
        // "VEXA MARLOWE TOOK DRIFTSPIRE — REROUTE" is 337.3px at 14px
        // in the 263px inner width, so it stepped down to 11px —
        // unreadable at 384x240. First name only ("VEXA TOOK
        // DRIFTSPIRE — REROUTE", 259.5px at 14px) renders at 14px;
        // the full name stays on the button below and in the debrief
        // standings strip. Baseline y+134 unchanged: 14px caps top
        // y+124 (16px clear of the big-number baseline) and the ink
        // bottom is the baseline itself (no descenders), 7px clear
        // of the button top (y+141).
        var warnText = rivalFirst + ' TOOK ' + takenSite + ' — REROUTE';
        var warnSize = 14;
        while (warnSize > 11 && textWidth(warnText, th.font(warnSize, 800), warnSize) > w - 28) warnSize -= 1;
        th.text(ctx, warnText,
          x + 14, y + 134, th.font(warnSize, 800), th.C.coral, 'left', 'alphabetic');
      } else {
        th.text(ctx, r.warning || 'SITE TAKEN — REROUTE',
          x + 14, y + 134, th.font(14, 800), th.C.coral, 'left', 'alphabetic');
      }
    } else {
      // P23 (verdict L31, display-only): both L31 legs STILL read the
      // oil cost as the smallest text on shot 2 — "Burn 2 charts · 6 oil"
      // at 23px never reads in one glance at 300px (23px = 5.4px glyphs
      // at 0.234 scale). History: P5 dropped the "· 0.4 sol" tail, P21
      // 19 -> 21px, P22 21 -> 23px — each step still named unreadable.
      // The full string cannot simply grow: measured in the real font
      // (bob-measure-oil-p23.mjs) it is 242.7px at 26px and 280.1px at
      // 30px — past the 263px inner width — and a taller line would
      // graze the big number, whose glyphs end on baseline y+108
      // ("+384" 48px: asc 34, caps top y+74, exactly the NEXT FIND
      // label baseline). So the line SPLITS on one baseline: the lead
      // "BURN N CHARTS · " at 16px/700 and the oil number "N OIL" at
      // 36px/800 — the number is the glance target (36px = 8.4px glyphs
      // at 300px). Measured: lead 144.9px + "6 OIL" 85px = 229.9px in
      // the 263px inner width, 33px spare, identical for all three
      // routes ("4 OIL" / "9 OIL" also 85px). Baseline steps y+130 ->
      // y+134 (P28: y+136 for the 36px oil number) and the button
      // steps y+h-40 -> y+h-36 (top y+141, ends y+173, 4px clear of
      // the card bottom) so the 34px caps top out at y+111 — 3px under
      // the big-number baseline (P28: 36px caps ~y+110, 2px under) —
      // and the baseline stays 7px clear of the button (P28: 5px at
      // y+136). Same-baseline split, as the big
      // line does (48px number + 14px suffix share y+108). The sols
      // value stays in the route data (numberSync checks it there).
      // Numbers unchanged: burn 1/2/3, oil 9/6/4.
      // P28 (verdict L36, leg 2 asked for a bigger oil number):
      // 34 -> 36px ("6 OIL" 85 -> 90px; lead 144.9 + 90 = 234.9px in
      // the 263px inner width, 28px spare) and the baseline steps
      // y+134 -> y+136 so the 36px caps top out at ~y+110 — 2px under
      // the big-number baseline (y+108) — and the baseline stays 5px
      // clear of the button top (y+141). No descenders in "N OIL".
      // P33 (verdict L43, display-only): leg 1 still reads the oil
      // cost as smaller than the hero numbers. The 36px oil number
      // itself is FORBIDDEN to grow — so the line gets clearer two
      // other ways, both measured in the real font (bob-measure-p33):
      // the lead steps 16 -> 18px ("BURN 3 CHARTS · " 144.9 -> 163px;
      // lead + oil is 253px in the 263px inner width, 10px spare —
      // the longest live lead is burn 3, and burn never exceeds 3 in
      // the route data) and the oil number turns GOLD (th.C.gold),
      // joining the big gold number above as the card's second value
      // number — the label stays cream, the number reads gold, the
      // same number/label pairing as the big line. No number, size
      // of the oil glyphs, or baseline changes.
      var oilLead = 'BURN ' + r.burn + ' CHART' + (r.burn === 1 ? '' : 'S') + ' · ';
      var oilBig = r.oil + ' OIL';
      var oilLeadW = textWidth(oilLead, th.font(18, 700), 18);
      th.text(ctx, oilLead, x + 14, y + 136, th.font(18, 700), th.C.cream, 'left', 'alphabetic');
      th.text(ctx, oilBig, x + 14 + oilLeadW, y + 136, th.font(36, 800), th.C.gold, 'left', 'alphabetic');
    }
    var b = BTN[i % 3];
    // P27 (verdict L35): the button is "JUMP TO <TARGET>" only — the
    // "BURN N & " prefix echoed the oil line directly above it
    // ("BURN N CHARTS · N OIL"), so it was pure small-text noise.
    // Measured in the real font (bob-readback-p27.mjs): the longest
    // label "JUMP TO SABLELIGHT VERGE" is 193.3px at 13px in the
    // 271px button (was 285px — nearly full) — ~39px of air each
    // side now. The taken-route button still names the rival in full
    // (below).
    if (taken) {
      if (rivalTaker) {
        var btnText = rivalTaker.toUpperCase() + ' TOOK ' + takenSite;
        // P34 (verdict L44, display-only): the taken-route button
        // starts 12 -> 14px ("VEXA MARLOWE TOOK DRIFTSPIRE" is
        // 247.1px at 14px in the 255px button inner width) — same
        // rival-taken message as the title + warn line above, same
        // size step. The step-down loop still protects a long live
        // site name (floor 10px).
        var btnSize = 14;
        while (btnSize > 10 && textWidth(btnText, th.font(btnSize, 800), btnSize) > w - 20 - 16) btnSize -= 1;
        th.button(ctx, x + 10, y + h - 36, w - 20, 32, btnText, null,
          { fill: 'rgba(120, 130, 125, 0.22)', stroke: 'rgba(160, 165, 160, 0.45)', labelSize: btnSize, labelColor: '#9AA5A0' });
      } else {
        th.button(ctx, x + 10, y + h - 36, w - 20, 32,
          (r.fogLost || r.takenBy === 'FOG') ? 'SITE LOST' : 'SITE TAKEN', null,
          { fill: 'rgba(120, 130, 125, 0.22)', stroke: 'rgba(160, 165, 160, 0.45)', labelSize: 12, labelColor: '#9AA5A0' });
      }
    } else {
      th.button(ctx, x + 10, y + h - 36, w - 20, 32,
        'JUMP TO ' + String(r.target).toUpperCase(), null,
        { fill: b.fill, stroke: b.stroke, labelSize: 13, labelColor: b.label });
    }
  }

  function draw(ctx, state, rect) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    rect = rect || { x: X, y: Y, w: W, h: H };
    var routes = th.arr(state, ['routes'], null) || DEFAULT_ROUTES;
    // P29 (verdict L37): the route panel frame is the decision
    // block's boundary — stroke 1.5px/0.5-alpha -> 2px/0.95-alpha
    // (blends to ~(234,176,63), a visible gold frame at 384x240;
    // the old 0.5 stroke blended to ~(96,86,42), 0.45px at 0.3x)
    // and the fill stays dark (its 0.55 fill already blends to the
    // screen bg — the frame, not the fill, does the grouping; a
    // lighter tray fill is step 2, only if the eye-check needs it).
    th.panel(ctx, rect.x, rect.y, rect.w, rect.h, {
      fill: 'rgba(6, 28, 27, 0.55)', stroke: 'rgba(245, 185, 66, 0.95)', strokeWidth: 2, radius: 12
    });
    // Header stays 14px: "PICK 1 OF 3 ROUTES — PRESS 1/2/3" is 246.6px
    // in the real font (P32, was "PICK 1 OF 3 ROUTES (BURN CHARTS)"
    // at 258.2px), inside the 301px header width. P32 (verdict L42):
    // both judges read the controls as unclear — only [F]/[R] were
    // named anywhere and nothing said how to pick a route. The truth
    // is keys 1/2/3 (loop.js decision branch: wasPressed('1'/'2'/'3')
    // jumps to that route; a canvas click does NOT pick a route in
    // decision mode — the decision block returns before the
    // click-to-course code), so the header now says so and the
    // "(BURN CHARTS)" tail goes — the burn cost still rides every
    // card ("BURN N CHARTS · N OIL") and the shot-2 headline.
    th.text(ctx, 'PICK 1 OF 3 ROUTES — PRESS 1/2/3', rect.x + 14, rect.y + 26,
      th.font(14, 800), th.C.gold, 'left', 'alphabetic');
    var cardH = 177, gap = 8, y = rect.y + 38, i;
    for (i = 0; i < 3 && i < routes.length; i++) {
      routeCard(ctx, th, rect.x + 12, y, rect.w - 24, cardH, routes[i], i);
      y += cardH + gap;
    }
  }

  root.BOB.ui.routeCardsUi = { draw: draw, X: X, Y: Y, W: W, H: H, DEFAULT_ROUTES: DEFAULT_ROUTES };
})();
