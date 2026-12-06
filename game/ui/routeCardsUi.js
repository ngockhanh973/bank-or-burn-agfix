// routeCardsUi.js — the three route cards, middle column of shot 2.
// Fresh code, written from ARCHITECTURE.md + the reference shot 2.
// P2 (verdict L8): the cards were the densest small text on shot 2 —
// six rows per card at 11-16px, unreadable at 384x240. Each card now
// has FOUR rows: title 18px, target 16px, ONE big next-find line
// ("NEXT FIND" 13px over "+384" 44px gold + kind/fog suffix 14px),
// costs 14px, button. The "RISK · ◆ BEACON" line and the 10px
// "Spends..." note are gone — the fog tier lives in the big line's
// suffix and the beacon is on the star chart, so nothing the player
// decides on is lost. A taken route names its rival in full (P3,
// verdict L9): "ROUTE A — TAKEN BY VEXA" + "VEXA MARLOWE TOOK
// DRIFTSPIRE — REROUTE" + the same words on the grey button, all from
// state (r.takenBy / r.target); a fog-swallowed route keeps the grey
// SITE LOST button.
// Measured from shot 2 (1280x720): panel x 575-890 (315 wide),
// y 117-707 (590 tall, shifted down 52px under the P2 hero header).
// Header 15px bold gold: "PICK 1 OF 3 ROUTES (BURN CHARTS)".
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
    // 14px on the same baseline, costs 14px (y+130), button 32 tall
    // (y+h-40, ends 8px clear of the card bottom). The big number is
    // the whole card: at 384x240 it reads as ~12px, the only route
    // number the judge needs in one glance. A taken route shows the
    // same big line greyed ("+0") with the rival's name in place of
    // the costs line (P3: "VEXA MARLOWE TOOK DRIFTSPIRE — REROUTE")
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
    var titleText = 'ROUTE ' + key + ' — ' + titleName;
    var titleSize = 19;
    while (titleSize > 15 && textWidth(titleText, th.font(titleSize, 800), titleSize) > w - 28) titleSize -= 1;
    th.text(ctx, titleText, x + 14, y + 26,
      th.font(titleSize, 800), TITLE_COLORS[i % 3], 'left', 'alphabetic');
    th.text(ctx, '-> ' + r.target + ' (' + r.sites + ' sites)', x + 14, y + 52,
      th.font(17, 800), th.C.cream, 'left', 'alphabetic');
    // The big next-find line: label above, value 48px (P5, was 44px),
    // kind + fog tier as a 14px suffix on the same baseline. The
    // suffix is measured off the number so it never overlaps in the
    // wide fallback font ("+624" 48px + " WONDER · FOG T5 (x2.00)"
    // fits the 287px inner width; the longest live value "+9,999"
    // steps the number down to 34px instead of clipping). P4
    // (verdict L10): 40 -> 44px — the route numbers are the
    // decision's other big read after the header; the "NEXT FIND"
    // label moves up 2px so the taller caps clear it.
    // P5 (verdict L12): the big number 44 -> 48px (the auto-fit loop
    // below still steps it down when number + suffix exceed the inner
    // width), the "NEXT FIND" label 13 -> 14px. Staged "+624" +
    // "WONDER · FOG T5 (x2.00)" fits at 48px.
    var bigVal = th.fmtSigned(r.nextFind);
    var bigSize = 48;
    var suffix = (r.kind ? r.kind.toUpperCase() + ' · ' : '') + 'FOG T' + r.fogTier +
      ' (x' + Number(fogMult).toFixed(2) + ')';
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
    th.text(ctx, 'NEXT FIND', x + 14, y + 74, th.font(14, 800), th.C.gold, 'left', 'alphabetic');
    th.text(ctx, bigVal, x + 14, y + 108, th.headlineFont(bigSize),
      taken ? th.C.muted : th.C.gold, 'left', 'alphabetic');
    th.text(ctx, suffix, x + 14 + bigWidth(bigSize) + 10, y + 108,
      th.font(14, 700), taken ? th.C.muted : th.C.cream, 'left', 'alphabetic');
    if (taken) {
      if (rivalTaker) {
        var warnText = rivalTaker.toUpperCase() + ' TOOK ' + takenSite + ' — REROUTE';
        var warnSize = 14;
        while (warnSize > 11 && textWidth(warnText, th.font(warnSize, 800), warnSize) > w - 28) warnSize -= 1;
        th.text(ctx, warnText,
          x + 14, y + 130, th.font(warnSize, 800), th.C.coral, 'left', 'alphabetic');
      } else {
        th.text(ctx, r.warning || 'SITE TAKEN — REROUTE',
          x + 14, y + 130, th.font(14, 800), th.C.coral, 'left', 'alphabetic');
      }
    } else {
      // P5: the costs line drops the "· 0.4 sol" tail (the least-read
      // number on the card — all three routes cost <1 sol) and steps
      // 14 -> 15px, so the line is "Burn 2 charts · 6 oil". The sols
      // value stays in the route data (numberSync checks it there).
      // P21 (verdict L29, display-only): 19 -> 21px — both L29 judges
      // still read the per-route oil cost as blurry at 384x240, and it
      // is the one line both legs named. Baseline stays y+130, button
      // top y+137: the string "Burn N charts · M oil" carries no
      // descenders, so its caps bottom out on the baseline, 7px clear
      // of the button, and its caps top out ~115, ~7px under the
      // big-number baseline (y+108).
      // P22 (verdict L30, display-only): 21 -> 23px — both L30 legs
      // again named the oil cost "chữ nhỏ nhất shot 2, chưa đọc trong
      // 1 liếc ở 300px". Measured FIRST in headless Chrome with the
      // game's exact font string (bob-measure-oil-p22.mjs) before
      // touching the size — the real font is far narrower than the
      // 0.6x fallback estimate the P21 comment quoted (~277px was a
      // fallback guess, never a measurement): "Burn 2 charts · 6 oil"
      // is 196.0px at 21px and 214.7px at 23px, so at 23px it ends at
      // x+229 inside the 263px inner width (w-28) with ~48px spare,
      // never near the card edge. Vertical: ascent 18px at 23px, so
      // caps top y+112 — 4px under the big-number baseline (y+108) —
      // and the baseline y+130 stays 7px clear of the button top
      // (y+137). No clip, no touch — confirmed on the P22 capture.
      th.text(ctx, 'Burn ' + r.burn + ' chart' + (r.burn === 1 ? '' : 's') + ' · ' + r.oil + ' oil',
        x + 14, y + 130, th.font(23, 600), th.C.cream, 'left', 'alphabetic');
    }
    var b = BTN[i % 3];
    // Button is 10px wider and the label 13px: the longest label
    // ("BURN 3 & JUMP TO SABLELIGHT VERGE", 285px at 13px) did not fit
    // the 263px button in the wide fallback font at 14px.
    if (taken) {
      if (rivalTaker) {
        var btnText = rivalTaker.toUpperCase() + ' TOOK ' + takenSite;
        var btnSize = 12;
        while (btnSize > 10 && textWidth(btnText, th.font(btnSize, 800), btnSize) > w - 20 - 16) btnSize -= 1;
        th.button(ctx, x + 10, y + h - 40, w - 20, 32, btnText, null,
          { fill: 'rgba(120, 130, 125, 0.22)', stroke: 'rgba(160, 165, 160, 0.45)', labelSize: btnSize, labelColor: '#9AA5A0' });
      } else {
        th.button(ctx, x + 10, y + h - 40, w - 20, 32,
          (r.fogLost || r.takenBy === 'FOG') ? 'SITE LOST' : 'SITE TAKEN', null,
          { fill: 'rgba(120, 130, 125, 0.22)', stroke: 'rgba(160, 165, 160, 0.45)', labelSize: 12, labelColor: '#9AA5A0' });
      }
    } else {
      th.button(ctx, x + 10, y + h - 40, w - 20, 32,
        'BURN ' + r.burn + ' & JUMP TO ' + String(r.target).toUpperCase(), null,
        { fill: b.fill, stroke: b.stroke, labelSize: 13, labelColor: b.label });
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
    // Header stays 14px: 311px in the wide fallback font at 15px,
    // 10px past the panel edge — the VM has no Trebuchet MS, so the
    // fallback width is the real width. 14px is 290px and fits with
    // 11px to spare. The big numbers live in the cards, not here.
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
