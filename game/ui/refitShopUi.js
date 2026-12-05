// refitShopUi.js — the refit shop panel, right column of shot 2.
// Fresh code, written from ARCHITECTURE.md + the reference shot 2.
// Measured from shot 2 (1280x720): panel x 905-1265 (360 wide),
// y 65-445 (380 tall).
//   Header 16px bold gold, y ~92: "REFIT BAY (2/12) · CREDITS 576"
//   Oil button y 108-152: "BUY +40 OIL (25 CREDITS) · NOW 66/100"
//   4 COMPACT ROWS (fix 2+6, 05/12 — was 12 tier cards, 3 per line,
//   the single biggest wall of text on the decision screen, I2): one
//   row per line, each naming the best tier still buyable + its price
//   + the installed status, e.g. "ENGINE: T2 TWIN — 150 CR" with
//   "T1 INSTALLED" at the right. Effect text was cut — price and
//   status are the whole buy decision, and the effect lives in the
//   refit catalog for the shop itself.
//   Footer buttons y ~349-433: "BANK NOW (+387 SAFE)" gold fill,
//   "PUSH ON (CHAIN x7)" teal outline.
// Catalog defaults are the shot-2 names/effects; state.refits (array
// of {line, tier, name, effect, price, installed, locked}) overrides
// them, and state.credits / state.oil drive the header and oil button.
// Prices are the ARCHITECTURE prices: 60 / 150 / 300.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var X = 905, Y = 65, W = 360, H = 380;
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

  // One compact row per line (fix 2+6): the best tier still buyable
  // (first unowned, unlocked tier; if the next tier is locked, show it
  // as LOCKED) + its price, with the installed tier at the right.
  // Rows start y+104, 34 tall, step 40: the last ends y+258, 26px
  // clear of the footer at y+284 (rect.h - 96).
  function refitRow(ctx, th, x, y, w, line, tiers) {
    var installedTier = 0, ti;
    for (ti = 0; ti < tiers.length; ti++) if (tiers[ti].installed) installedTier = tiers[ti].tier;
    var next = null;
    for (ti = 0; ti < tiers.length; ti++) {
      if (!tiers[ti].installed && !tiers[ti].locked) { next = tiers[ti]; break; }
    }
    if (!next) {
      for (ti = 0; ti < tiers.length; ti++) {
        if (!tiers[ti].installed) { next = tiers[ti]; break; }
      }
    }
    th.panel(ctx, x, y, w, 34, {
      fill: th.C.tealPanel, stroke: 'rgba(245, 185, 66, 0.25)',
      strokeWidth: 1, radius: 7, shadow: false
    });
    var main = line + ': ' + (next ? next.name.toUpperCase() + ' — ' + next.price + ' CR' : 'ALL INSTALLED');
    th.text(ctx, main, x + 10, y + 22, th.font(13, 800), th.C.cream, 'left', 'alphabetic');
    var status = installedTier ? 'T' + installedTier + ' INSTALLED'
      : (next && next.locked ? 'LOCKED' : '');
    if (status) {
      th.text(ctx, status, x + w - 10, y + 22, th.font(12, 800),
        installedTier ? th.C.green : th.C.muted, 'right', 'alphabetic');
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

    // 4 compact rows (fix 2+6, 05/12 — was 12 tier cards): rows start
    // y+104, 34 tall, step 40; the last ends y+258, 26px clear of the
    // footer buttons at rect.h - 96.
    var y = rect.y + 104, li;
    for (li = 0; li < LINES.length; li++) {
      refitRow(ctx, th, x, y, w, LINES[li], refits.slice(li * 3, li * 3 + 3));
      y += 40;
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
