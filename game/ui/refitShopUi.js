// refitShopUi.js — the refit shop panel, right column of shot 2.
// Fresh code, written from ARCHITECTURE.md + the reference shot 2.
// Measured from shot 2 (1280x720): panel x 905-1265 (360 wide),
// y 65-655 (590 tall).
//   Header 16px bold gold, y ~92: "REFIT BAY (2/12) · CREDITS 576"
//   Oil button y 108-152: "BUY +40 OIL (25 CREDITS) · NOW 66/100"
//   4 lines, each: line label 13px gold + 3 tier cards in a row
//   (card ~110 wide, ~72 tall): name 13px bold, effect 11px,
//   footer: INSTALLED (teal + tick) / "60 CREDITS" (gold) /
//   "LOCKED (150)" / "LOCKED (300)" (muted).
//   Footer buttons y 568-648 (as in shot 2): "BANK NOW (+387 SAFE)"
//   gold fill, "PUSH ON (CHAIN x7)" teal outline.
// Catalog defaults are the shot-2 names/effects; state.refits (array
// of {line, tier, name, effect, price, installed, locked}) overrides
// them, and state.credits / state.oil drive the header and oil button.
// Prices are the ARCHITECTURE prices: 60 / 150 / 300.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var X = 905, Y = 65, W = 360, H = 590;
  var DEFAULT_REFITS = [
    { line: 'ENGINE', tier: 1, name: 'T1 Brass', effect: 'Thrust oil -15%', price: 60, installed: true },
    { line: 'ENGINE', tier: 2, name: 'T2 Twin', effect: 'Thrust oil -30%', price: 150, installed: false },
    { line: 'ENGINE', tier: 3, name: 'T3 Lantern', effect: 'Thrust oil -50%', price: 300, installed: false, locked: true },
    { line: 'TANK', tier: 1, name: 'T1 Saddle', effect: 'Max oil +20', price: 60, installed: false },
    { line: 'TANK', tier: 2, name: 'T2 Pressurized', effect: 'Max oil +40', price: 150, installed: false, locked: true },
    { line: 'TANK', tier: 3, name: 'T3 Deep', effect: 'Max oil +60', price: 300, installed: false, locked: true },
    { line: 'SCANNER', tier: 1, name: 'T1 Fresnel', effect: 'Scan +25%', price: 60, installed: true },
    { line: 'SCANNER', tier: 2, name: 'T2 Brass', effect: 'Scan +50%', price: 150, installed: false },
    { line: 'SCANNER', tier: 3, name: 'T3 Shoal', effect: 'Scan +100%', price: 300, installed: false, locked: true },
    { line: 'HULL', tier: 1, name: 'T1 Keel', effect: 'Fog drift -20%', price: 60, installed: false },
    { line: 'HULL', tier: 2, name: 'T2 Baffle', effect: 'Fog drift -40%', price: 150, installed: false, locked: true },
    { line: 'HULL', tier: 3, name: 'T3 Stormcast', effect: 'Fog drift -60%', price: 300, installed: false, locked: true }
  ];
  var LINES = ['ENGINE', 'TANK', 'SCANNER', 'HULL'];

  function tierCard(ctx, th, x, y, w, h, r) {
    var installed = !!r.installed;
    var stroke = installed ? th.C.tealBright : (r.locked ? 'rgba(159, 184, 168, 0.35)' : th.C.gold);
    th.panel(ctx, x, y, w, h, {
      fill: installed ? 'rgba(127, 212, 193, 0.14)' : th.C.tealPanel,
      stroke: stroke, strokeWidth: installed ? 2 : 1.2, radius: 8, shadow: false
    });
    // Name 12px (was 13px): "T2 Pressurized" is 108px at 13px in the
    // wide fallback font, 4px past the 104px card; 12px is 100px.
    th.text(ctx, r.name, x + w / 2, y + 20, th.font(12, 800), th.C.cream, 'center', 'alphabetic');
    th.text(ctx, r.effect, x + w / 2, y + 38, th.font(11, 600), th.C.muted, 'center', 'alphabetic');
    if (installed) {
      th.checkTick(ctx, x + w / 2 - 34, y + h - 16, 12, th.C.green);
      th.text(ctx, 'INSTALLED', x + w / 2 + 8, y + h - 11, th.font(11, 800), th.C.green, 'center', 'alphabetic');
    } else if (r.locked) {
      th.text(ctx, 'LOCKED (' + r.price + ')', x + w / 2, y + h - 11, th.font(11, 700), th.C.muted, 'center', 'alphabetic');
    } else {
      th.text(ctx, r.price + ' CREDITS', x + w / 2, y + h - 11, th.font(11, 800), th.C.gold, 'center', 'alphabetic');
    }
  }

  function draw(ctx, state, rect) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    rect = rect || { x: X, y: Y, w: W, h: H };
    var R = th.THESIS_REF;
    // Live state refits are id strings ('engine-t1', 'scanner-t2');
    // the shop cards need catalog objects. Normalise: string ids (or
    // none yet) build the shop from the reference catalog with owned
    // ids installed; a missing refits field keeps the catalog as-is.
    var raw = th.arr(state, ['refits'], null);
    var refits;
    if (raw && raw.length && typeof raw[0] === 'object') {
      refits = raw;
    } else if (raw) {
      var owned = {};
      var oi;
      for (oi = 0; oi < raw.length; oi++) owned[raw[oi]] = true;
      refits = DEFAULT_REFITS.map(function (d) {
        var copy = {}, k;
        for (k in d) copy[k] = d[k];
        copy.installed = !!owned[d.line.toLowerCase() + '-t' + d.tier];
        return copy;
      });
    } else {
      refits = DEFAULT_REFITS;
    }
    var installedCount = 0, i;
    for (i = 0; i < refits.length; i++) if (refits[i].installed) installedCount++;
    var credits = th.num(state, ['credits'], R.credits);
    var oil = th.num(state, ['oil'], R.oil);
    var oilMax = th.num(state, ['oilMax'], R.oilMax);
    var holdCharts = th.num(state, ['hold.charts', 'holdCharts'], R.holdCharts);
    var chain = th.num(state, ['chain', 'chainLevel'], R.chain);
    var nextFind = th.num(state, ['nextFind'], R.nextFind);

    th.panel(ctx, rect.x, rect.y, rect.w, rect.h, {
      fill: th.C.panelDark, stroke: 'rgba(245, 185, 66, 0.5)', strokeWidth: 1.5, radius: 12
    });
    var x = rect.x + 16, w = rect.w - 32;
    th.text(ctx, 'REFIT BAY (' + installedCount + '/12) · CREDITS ' + th.fmt(credits),
      x, rect.y + 28, th.font(16, 800), th.C.gold, 'left', 'alphabetic');

    th.button(ctx, x, rect.y + 44, w, 44, 'BUY +40 OIL (25 CREDITS) · NOW ' + Math.round(oil) + '/' + oilMax,
      null, { fill: th.C.tealPanel, stroke: th.C.tealBright, labelSize: 14, labelColor: th.C.cream });

    // Cards 64 tall (was 72), step 94 (was 106): the HULL row ran
    // 511-583 while the BANK NOW footer button starts at 559, so the
    // button covered the HULL cards' footer text. Now the last row
    // ends at 539, 20px clear of the footer.
    var y = rect.y + 108, li, ti, cardW = (w - 16) / 3, cardH = 64;
    for (li = 0; li < LINES.length; li++) {
      th.smallCaps(ctx, LINES[li] + ' LINE', x, y + 13, 13, th.C.gold, 'left');
      for (ti = 0; ti < 3; ti++) {
        var idx = li * 3 + ti;
        if (refits[idx]) {
          tierCard(ctx, th, x + ti * (cardW + 8), y + 20, cardW, cardH, refits[idx]);
        }
      }
      y += 20 + cardH + 10;
    }

    // Decision footer, exactly as shot 2 places it under the shop.
    var fy = rect.y + rect.h - 96;
    th.button(ctx, x, fy, w, 42, 'BANK NOW (' + th.fmtSigned(holdCharts) + ' SAFE)',
      'SAFE DEPOSIT · CHAIN RESETS x1',
      { fill: th.C.gold, stroke: th.C.gold, labelSize: 17, labelColor: th.C.ink, subColor: th.C.inkSoft });
    th.button(ctx, x, fy + 50, w, 42, 'PUSH ON (CHAIN x' + Math.min(8, chain + 1) + ')',
      'NEXT FIND ' + th.fmtSigned(nextFind) + ' · RISK -' + th.fmt(holdCharts),
      { fill: th.C.tealPanel, stroke: th.C.tealBright, labelSize: 17, labelColor: th.C.cream });
  }

  root.BOB.ui.refitShopUi = { draw: draw, X: X, Y: Y, W: W, H: H, DEFAULT_REFITS: DEFAULT_REFITS };
})();
