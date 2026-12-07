// refitShopUi.js — the refit shop panel, right column of shot 2.
// Fresh code, written from ARCHITECTURE.md + the reference shot 2.
// Measured from shot 2 (1280x720): panel x 905-1265 (360 wide),
// y 117-497 (380 tall, shifted down 52px under the P2 hero header).
//   Header 18px bold gold: "REFIT BAY (2/12) · CREDITS 576"
//   Oil button: "BUY +40 OIL (25 CREDITS) · NOW 66/100"
//   4 COMPACT ROWS (fix 2+6, 05/12 — was 12 tier cards, 3 per line,
//   the single biggest wall of text on the decision screen, I2): one
//   row per line, each naming the best tier still buyable + its price,
//   e.g. "ENGINE: T2 TWIN — 150 CR" (P28: the "T1 INSTALLED" status
//   at the right is gone — the next tier implies the installed one,
//   and the header "(2/12)" counts installed refits; only LOCKED
//   still names itself). Effect text was cut — price and status are
//   the whole buy decision, and the effect lives in the refit
//   catalog for the shop itself. P2: rows 13px -> 14px (15px makes
//   the longest row, "SCANNER: T2 BRASS — 150 CR", touch the right
//   status in the wide fallback font — the VM has no Trebuchet, so
//   the fallback width is the real width), 36 tall, step 44.
//   P32: rows 14 -> 15px (the P2 touch concern died with the P28
//   status removal — the longest row is 231.7px at 15px in the
//   328px inner width), 38 tall, step 46.
//   P33: rows 15 -> 16px (longest row 247.2px at 16px in the real
//   font, 81px spare in the 328px inner width; even with a LOCKED
//   status on the right, ~55px, the gap is still ~6px — staged
//   rows show no LOCKED). Row height and step stay 38/46: the
//   16px caps are 12px tall, baseline y+24 puts ink y+12..y+24,
//   centred in the row; the last row still ends y+278, 6px clear
//   of the footer. The oil button steps 15 -> 16px with the rows
//   (262.8px in the 328px button).
//   Footer buttons: "BANK NOW (+387 SAFE)" gold fill, "PUSH ON
//   (CHAIN x7)" teal outline — P2 labels 17px -> 20px, subs 13px,
//   so the two decision numbers read at 384x240.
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
  // P32: rows start y+102, 38 tall, step 46: the last ends y+278, 6px
  // clear of the footer at y+284 (rect.h - 96). Main 15px (P2's
  // 14px cap died with the P28 status removal — see the header
  // comment), status 12px.
  // P32 (verdict L42, display-only): rows step 14 -> 15px (the longest
  // staged row, "SCANNER: T2 BRASS — 150 CR", measures 231.7px at 15px
  // in the real font — 96px spare in the 328px inner width, and even
  // with a right-side LOCKED status (~55px) it still fits) and the row
  // grows 36 -> 38 tall so the bigger glyphs keep their air (text
  // baseline y+23 -> y+24: 13px above the caps, 14px below the row
  // bottom — still centred). P2's reason for stopping at 14px (the
  // row would touch the right status) no longer applies: P28 removed
  // the "Tn INSTALLED" status, so only LOCKED ever renders at the
  // right and the staged rows show none.
  // P33 (verdict L43, display-only): rows step 15 -> 16px (longest
  // staged row 247.2px at 16px in the real font — 81px spare in the
  // 328px inner width; with a LOCKED status the gap is ~6px, still
  // no touch). Geometry unchanged: 38 tall, step 46, baseline y+24
  // (16px caps are 12px tall, ink y+12..y+24, centred in the row).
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
    th.panel(ctx, x, y, w, 38, {
      fill: th.C.tealPanel, stroke: 'rgba(245, 185, 66, 0.25)',
      strokeWidth: 1, radius: 7, shadow: false
    });
    var main = line + ': ' + (next ? next.name.toUpperCase() + ' — ' + next.price + ' CR' : 'ALL INSTALLED');
    th.text(ctx, main, x + 10, y + 24, th.font(16, 800), th.C.cream, 'left', 'alphabetic');
    // P28 (verdict L36): the "Tn INSTALLED" status is GONE — the next
    // buyable tier implies the installed one (T2 next => T1 installed;
    // T1 next => nothing installed), and the header "(2/12)" already
    // counts installed refits. Only a LOCKED next tier still names
    // itself (unreachable with the default catalog — every T1 is
    // unlocked — but a live state could lock one). The staged shot
    // drops 2 x 12px strings ("T1 INSTALLED") from the rows band.
    var status = (next && next.locked && !installedTier) ? 'LOCKED' : '';
    if (status) {
      th.text(ctx, status, x + w - 10, y + 24, th.font(12, 800),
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
    // P33 (verdict L43): the hold COUNT rides the BANK NOW sub below,
    // so the decision shows the hold as a fraction, not just its value
    // (+387). Same state fields as the shot-1 HOLD pill and the shot-3
    // top strip (hold.count / hold.max, staged 3/10).
    var holdCount = th.num(state, ['hold.count', 'holdCount'], R.holdCount);
    var holdMax = th.num(state, ['hold.max', 'holdMax'], R.holdMax);
    var chain = th.num(state, ['chain', 'chainLevel'], R.chain);
    var nextFind = th.num(state, ['nextFind'], R.nextFind);

    th.panel(ctx, rect.x, rect.y, rect.w, rect.h, {
      fill: th.C.panelDark, stroke: 'rgba(245, 185, 66, 0.5)', strokeWidth: 1.5, radius: 12
    });
    var x = rect.x + 16, w = rect.w - 32;
    // P2: header 16px -> 18px ("REFIT BAY (2/12) · CREDITS 576" is
    // 324px in the wide fallback font, inside the 328px inner width).
    // The oil button stays 14px: its 37-char label is 333px at 15px,
    // 5px past the button edge in the fallback font.
    th.text(ctx, 'REFIT BAY (' + installedCount + '/12) · CREDITS ' + th.fmt(credits),
      x, rect.y + 28, th.font(18, 800), th.C.gold, 'left', 'alphabetic');

    // P28 (verdict L36): "(25 CREDITS)" -> "· 25 CR" — same "CR" as
    // the rows below; 270.4 -> 228.4px at 14px in the 328px button.
    // +40, 25 and 66/100 all kept.
    // P32 (verdict L42): the oil button label steps 14 -> 15px
    // ("BUY +40 OIL · 25 CR · NOW 66/100" is 246.3px at 15px in the
    // real font, 82px spare in the 328px button). 16px (262.8px) also
    // fits, but 15px matches the rows below — one step, not two.
    // P33 (verdict L43): the oil button steps 15 -> 16px with the
    // rows (262.8px in the 328px button, 65px spare).
    th.button(ctx, x, rect.y + 44, w, 44, 'BUY +40 OIL · 25 CR · NOW ' + Math.round(oil) + '/' + oilMax,
      null, { fill: th.C.tealPanel, stroke: th.C.tealBright, labelSize: 16, labelColor: th.C.cream });

    // 4 compact rows (fix 2+6, 05/12 — was 12 tier cards): P32 steps
    // rows y+104 -> y+102, 36 -> 38 tall, step 44 -> 46; the last ends
    // y+278, 6px clear of the footer buttons at rect.h - 96 (was 12px
    // clear at 36/44 — the 2px-taller rows buy their air from that
    // gap, not from the footer). Main 14 -> 15px (see refitRow).
    var y = rect.y + 102, li;
    for (li = 0; li < LINES.length; li++) {
      refitRow(ctx, th, x, y, w, LINES[li], refits.slice(li * 3, li * 3 + 3));
      y += 46;
    }

    // Decision footer, exactly as shot 2 places it under the shop.
    // P2: labels 17px -> 20px, subs 11px -> 13px — the two decision
    // numbers (+387 safe, +189 next find) read at 384x240.
    var fy = rect.y + rect.h - 96;
    // P28 (verdict L36): the BANK NOW sub drops "SAFE DEPOSIT · " —
    // the label already says "(+387 SAFE)". "CHAIN RESETS x1" is the
    // whole consequence; 219.6 -> 113.4px at 13px.
    // P33 (verdict L43): the sub gains the hold COUNT — "3/10 IN HOLD ·
    // CHAIN RESETS x1" (208.8px at 13px in the 328px button, 119px
    // spare). Shot 2 showed the hold only as its value (+387, in the
    // hero headline and this button's label); the fraction is the part
    // leg 1 said never read as a cost. Same state fields as the
    // shot-1 HOLD pill (hold.count / hold.max), no number changed.
    th.button(ctx, x, fy, w, 42, 'BANK NOW (' + th.fmtSigned(holdCharts) + ' SAFE)',
      holdCount + '/' + holdMax + ' IN HOLD · CHAIN RESETS x1',
      { fill: th.C.gold, stroke: th.C.gold, labelSize: 20, labelColor: th.C.ink, subSize: 13, subColor: th.C.inkSoft });
    th.button(ctx, x, fy + 50, w, 42, 'PUSH ON (CHAIN x' + Math.min(8, chain + 1) + ')',
      'NEXT FIND ' + th.fmtSigned(nextFind) + ' · RISK -' + th.fmt(holdCharts),
      { fill: th.C.tealPanel, stroke: th.C.tealBright, labelSize: 20, labelColor: th.C.cream, subSize: 13 });
  }

  root.BOB.ui.refitShopUi = { draw: draw, X: X, Y: Y, W: W, H: H, DEFAULT_REFITS: DEFAULT_REFITS };
})();
