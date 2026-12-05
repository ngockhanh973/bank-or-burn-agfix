// uiTheme.js — shared look for every BANK OR BURN UI module.
// Fresh code, written from ARCHITECTURE.md + the 4 reference shots.
// Palette: lantern gold / deep teal fog / cream panel / coral threat.
// Canvas is 1280x720. Every helper here only READS state; nothing here
// writes state. Numbers shown by UI modules come from state; the REF
// objects below are the ARCHITECTURE reference states, used ONLY as a
// fallback when a state field is still undefined (seed-1 shot setup).
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var C = {
    gold: '#F5B942', goldDeep: '#D99A26', goldPale: '#F8D47C',
    goldDim: '#C9A24B', teal: '#0E3A3A', tealDeep: '#082626',
    tealPanel: '#0F2E2E', tealLine: '#1E5A52', tealBright: '#7FD4C1',
    cream: '#F2E8D5', creamDim: '#D8CDB2', ink: '#12211F',
    inkSoft: '#2A3F3A', coral: '#E4572E', coralDeep: '#A83A1B',
    coralSoft: '#F08055', green: '#8FE388', greenDeep: '#4CAF6D',
    muted: '#9FB8A8', mutedDark: '#6E8578', white: '#FFFFFF',
    panelDark: 'rgba(8, 38, 36, 0.92)', panelDarker: 'rgba(6, 28, 27, 0.94)',
    shadow: 'rgba(0, 0, 0, 0.45)'
  };

  // Fog tier colours, as in the shot-2 star-chart legend.
  var FOG = {
    1: { color: '#7FD4C1', mult: 1.00, label: 'T1' },
    2: { color: '#4FB3A0', mult: 1.25, label: 'T2' },
    3: { color: '#E8A33D', mult: 1.50, label: 'T3' },
    4: { color: '#E4572E', mult: 1.75, label: 'T4' },
    5: { color: '#C22E2E', mult: 2.00, label: 'T5' }
  };

  // Find base values — AUDITED Antigravity-fix numbers (ARCHITECTURE.md,
  // corrected 05/12). NOT the design-v2 numbers: Glint 10 / Cache 25 /
  // Relic 60 / Wonder 120 are WRONG (they give +252). Proof: Cache 18
  // x chain 6 x fog 1.75 = 189 exactly, the +189 in every shot.
  var FIND_BASE = { Glint: 9, Cache: 18, Relic: 32, Wonder: 52 };
  function findValue(kind, chain, fogMult) {
    var base = FIND_BASE[kind];
    if (base === undefined) return 0;
    return Math.round(base * (chain || 1) * (fogMult || 1));
  }

  // ARCHITECTURE reference state for the thesis shot (shot 1, seed 1).
  // Banked 775 = 746 finds banked + 29 interest (mechanic #5: +5 /
  // +9 / +15 at the rollovers into sols 2 / 3 / 4).
  var THESIS_REF = {
    chain: 6, holdCount: 3, holdMax: 10, holdCharts: 387,
    banked: 775, bankedGoal: 1000, interestAccrued: 29, oil: 66, oilMax: 100,
    sol: 4, solsTotal: 6, longDarkSec: 294,
    feats: 29, featsTotal: 60, sites: 21, sitesTotal: 96,
    refits: 2, refitsTotal: 12, credits: 576, nextFind: 189,
    fogFrontAU: 2.1, fogTier: 4, fogMult: 1.75,
    beaconName: 'Brinegate', shipName: 'LV "PALE LANTERN"'
  };

  // ARCHITECTURE reference totals for the debrief shot (shot 4, seed 1).
  // Banked 1,299 = 1,234 finds + 65 interest (mechanic #5). The WIN
  // crosses 1,000 at sol 5 (total 1,007), so win: true sits on sol 5.
  var DEBRIEF_REF = {
    banked: 1299, rank: 'S', rankName: 'CHARTMASTER', newBest: true,
    interestAccrued: 65,
    sols: 6, solsTotal: 6, sites: 30, sitesTotal: 96, bestChain: 7,
    refits: 5, refitsTotal: 12, feats: 40, featsTotal: 60,
    oilBought: 118, chartsBurned: 15,
    timeline: [
      { sol: 1, label: 'first bank', delta: 225, interest: 0, total: 225 },
      { sol: 2, label: 'banked', delta: 237, interest: 5, total: 467 },
      { sol: 3, label: 'banked', delta: 284, interest: 9, total: 760 },
      { sol: 4, label: 'stranded', delta: 0, interest: 15, lost: 387, total: 775 },
      { sol: 5, label: 'banked', delta: 216, interest: 16, total: 1007, win: true },
      { sol: 6, label: 'banked', delta: 272, interest: 20, total: 1299 }
    ]
  };

  function font(size, weight) {
    return (weight || 700) + ' ' + size + 'px "Trebuchet MS", "Segoe UI", Verdana, sans-serif';
  }
  function headlineFont(size) {
    return '800 ' + size + 'px "Trebuchet MS", "Segoe UI", Verdana, sans-serif';
  }

  // ---- safe state reads (state is the only source of live numbers) ----
  function walk(state, path) {
    if (state == null || !path) return undefined;
    var cur = state, parts = String(path).split('.'), i;
    for (i = 0; i < parts.length; i++) {
      if (cur == null || typeof cur !== 'object') return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }
  function pick(state, paths, fallback) {
    var list = Array.isArray(paths) ? paths : [paths], i, v;
    for (i = 0; i < list.length; i++) {
      v = walk(state, list[i]);
      if (v !== undefined && v !== null) return v;
    }
    return fallback;
  }
  function num(state, paths, fallback) {
    var v = pick(state, paths, undefined), n;
    if (v === undefined || v === null) return fallback;
    if (typeof v === 'object') {
      if (typeof v.value === 'number') return v.value;
      if (typeof v.level === 'number') return v.level;
      if (typeof v.charts === 'number') return v.charts;
      if (typeof v.count === 'number') return v.count;
      if (typeof v.total === 'number') return v.total;
      return fallback;
    }
    n = Number(v);
    return isNaN(n) ? fallback : n;
  }
  function str(state, paths, fallback) {
    var v = pick(state, paths, undefined);
    if (v === undefined || v === null) return fallback;
    return String(v);
  }
  function arr(state, paths, fallback) {
    var v = pick(state, paths, undefined);
    if (Array.isArray(v)) return v;
    return fallback;
  }
  function fmt(n) {
    var v = Math.round(Number(n) || 0);
    return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function fmtSigned(n) {
    var v = Math.round(Number(n) || 0);
    return (v >= 0 ? '+' : '-') + fmt(Math.abs(v));
  }
  function fmtTime(sec) {
    var s = Math.max(0, Math.round(Number(sec) || 0));
    var m = Math.floor(s / 60), r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  // ---- drawing helpers ----
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function panel(ctx, x, y, w, h, opts) {
    opts = opts || {};
    ctx.save();
    if (opts.shadow !== false) {
      ctx.shadowColor = C.shadow; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
    }
    rr(ctx, x, y, w, h, opts.radius == null ? 10 : opts.radius);
    ctx.fillStyle = opts.fill || C.panelDark;
    ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    if (opts.stroke) {
      ctx.lineWidth = opts.strokeWidth || 1.5;
      ctx.strokeStyle = opts.stroke;
      ctx.stroke();
    }
    ctx.restore();
  }
  function text(ctx, s, x, y, f, color, align, baseline) {
    ctx.save();
    ctx.font = f;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = baseline || 'alphabetic';
    ctx.fillText(String(s), x, y);
    ctx.restore();
  }
  function smallCaps(ctx, s, x, y, size, color, align) {
    text(ctx, String(s).toUpperCase(), x, y, font(size || 11, 700), color, align || 'left', 'alphabetic');
  }
  function button(ctx, x, y, w, h, label, sub, opts) {
    opts = opts || {};
    panel(ctx, x, y, w, h, {
      fill: opts.fill || C.tealPanel, stroke: opts.stroke || C.gold,
      strokeWidth: opts.strokeWidth || 1.5, radius: opts.radius == null ? 9 : opts.radius
    });
    var cy = sub ? y + h / 2 - 7 : y + h / 2 + 1;
    text(ctx, label, x + w / 2, cy, font(opts.labelSize || 16, 800),
      opts.labelColor || C.cream, 'center', 'middle');
    if (sub) {
      text(ctx, sub, x + w / 2, y + h / 2 + 15, font(opts.subSize || 11, 600),
        opts.subColor || C.muted, 'center', 'middle');
    }
    return { x: x, y: y, w: w, h: h };
  }
  // Small filled diamond (cache glint / beacon marker), vector only.
  function diamond(ctx, x, y, r, fill, stroke) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r); ctx.lineTo(x - r, y);
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = 1.5; ctx.strokeStyle = stroke; ctx.stroke(); }
    ctx.restore();
  }
  // Vector flame icon (burn), no emoji.
  function flame(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s / 16, s / 16);
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-7, 2, -5, -6, 0, -9);
    ctx.bezierCurveTo(1, -5, 3, -4, 3, -1);
    ctx.bezierCurveTo(6, 1, 5, 6, 0, 8);
    ctx.closePath();
    ctx.fillStyle = color || C.coral; ctx.fill();
    ctx.restore();
  }
  // Vector chain-link icon (chain), no emoji.
  function chainLink(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s / 16, s / 16);
    ctx.strokeStyle = color || C.gold; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(-3, 0, 5, 3.4, -0.6, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(3, 0, 5, 3.4, -0.6, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // Vector beacon / lamp icon (bank), no emoji.
  function beaconGlyph(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s / 16, s / 16);
    ctx.fillStyle = color || C.gold;
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.lineTo(4, -2); ctx.lineTo(-4, -2); ctx.closePath(); ctx.fill();
    ctx.fillRect(-1.4, -2, 2.8, 8);
    ctx.fillRect(-5, 6, 10, 2);
    ctx.restore();
  }
  // Vector check tick (installed refit).
  function checkTick(ctx, x, y, s, color) {
    ctx.save();
    ctx.strokeStyle = color || C.green; ctx.lineWidth = Math.max(2, s / 6);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - s / 2, y); ctx.lineTo(x - s / 8, y + s / 2.4); ctx.lineTo(x + s / 2, y - s / 2);
    ctx.stroke(); ctx.restore();
  }
  function wrapLines(ctx, s, maxW, f) {
    ctx.save(); ctx.font = f;
    var words = String(s).split(' '), lines = [], cur = '', i, w;
    for (i = 0; i < words.length; i++) {
      w = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(w).width > maxW && cur) { lines.push(cur); cur = words[i]; }
      else cur = w;
    }
    if (cur) lines.push(cur);
    ctx.restore();
    return lines;
  }

  root.BOB.ui.theme = {
    C: C, FOG: FOG, FIND_BASE: FIND_BASE, findValue: findValue,
    THESIS_REF: THESIS_REF, DEBRIEF_REF: DEBRIEF_REF,
    W: 1280, H: 720,
    font: font, headlineFont: headlineFont,
    pick: pick, num: num, str: str, arr: arr,
    fmt: fmt, fmtSigned: fmtSigned, fmtTime: fmtTime, clamp: clamp,
    rr: rr, panel: panel, text: text, smallCaps: smallCaps, button: button,
    diamond: diamond, flame: flame, chainLink: chainLink,
    beaconGlyph: beaconGlyph, checkTick: checkTick, wrapLines: wrapLines
  };
})();
