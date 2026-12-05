// decisionModalUi.js — pick-one-of-three modal (BANK NOW / PUSH ON / BURN JUMP).
// Fresh code, written from ARCHITECTURE.md + the reference shot 2.
// Shot 2 shows the same dilemma as two big buttons under the refit bay;
// this module is the centred modal version used during live play when
// the player opens the decision (M / after a find). Geometry (1280x720):
//   dim full screen; modal x 210-1070 (860 wide), y 100-610 (510 tall).
//   Header 28px bold gold, centred, y ~150.
//   Advice line 15px cream, centred, y ~182.
//   Three cards y 210-470 (260 tall, 260 wide, gap 20): x 230 / 510 / 790.
//   Footer keys line 14px muted, centred, y ~560.
// Every number is read from state: hold charts (bank amount), chain + 1
// and next find (+189, never changed), strand loss (= hold), and the
// three route burn costs from state.routes. Keys 1/2/3 select a card.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var MX = 210, MY = 100, MW = 860, MH = 510;

  function routeBurn(state, idx, fallback) {
    var routes = th_arr(state);
    if (routes && routes[idx] != null) {
      var b = routes[idx].burn;
      if (typeof b === 'number') return b;
    }
    return fallback;
  }
  function th_arr(state) {
    var th = root.BOB.ui.theme;
    return th.arr(state, ['routes'], null);
  }

  function card(ctx, th, x, y, w, h, o) {
    th.panel(ctx, x, y, w, h, {
      fill: o.fill, stroke: o.stroke, strokeWidth: o.strokeWidth || 2, radius: 12
    });
    th.text(ctx, o.kicker, x + w / 2, y + 34, th.font(13, 800), o.kickerColor, 'center', 'alphabetic');
    th.text(ctx, o.title, x + w / 2, y + 72, th.headlineFont(26), o.titleColor, 'center', 'alphabetic');
    th.text(ctx, o.big, x + w / 2, y + 118, th.headlineFont(34), o.bigColor, 'center', 'alphabetic');
    var i, lines = o.lines;
    for (i = 0; i < lines.length; i++) {
      th.text(ctx, lines[i], x + w / 2, y + 156 + i * 24, th.font(14, 600), th.C.cream, 'center', 'alphabetic');
    }
    th.button(ctx, x + 20, y + h - 52, w - 40, 36, o.key + ' — ' + o.action,
      null, { fill: o.btnFill, stroke: o.btnStroke, labelSize: 14, labelColor: o.btnLabel });
  }

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    var R = th.THESIS_REF;
    var chain = th.num(state, ['chain', 'chainLevel', 'chain.level'], R.chain);
    var holdCharts = th.num(state, ['hold.charts', 'holdCharts', 'hold.value'], R.holdCharts);
    var holdCount = th.num(state, ['hold.count', 'holdCount'], R.holdCount);
    var nextFind = th.num(state, ['nextFind', 'chain.nextFind'], R.nextFind);
    var beacon = th.str(state, ['beaconName', 'nearestBeacon.name', 'currentBeacon'], R.beaconName);
    var burnNear = routeBurn(state, 0, 1);
    var burnMid = routeBurn(state, 1, 2);
    var burnFar = routeBurn(state, 2, 3);
    var pushChain = Math.min(8, chain + 1);
    var advice = th.str(state, ['diagnostic.bestNow', 'advice'], null) ||
      ('BEST NOW: BANK AT CHAIN x' + chain + ' — ' + th.fmtSigned(holdCharts) +
       ' SAFE, NEXT FIND ONLY ' + th.fmtSigned(nextFind));

    ctx.save();
    ctx.fillStyle = 'rgba(4, 18, 17, 0.72)';
    ctx.fillRect(0, 0, th.W, th.H);
    ctx.restore();

    th.panel(ctx, MX, MY, MW, MH, {
      fill: th.C.panelDarker, stroke: th.C.gold, strokeWidth: 2, radius: 14
    });
    th.text(ctx, 'PICK ONE — BANK, PUSH, OR BURN', MX + MW / 2, MY + 50,
      th.headlineFont(28), th.C.gold, 'center', 'alphabetic');
    th.text(ctx, advice, MX + MW / 2, MY + 82, th.font(15, 600), th.C.cream, 'center', 'alphabetic');

    var cy = MY + 110, cw = 260, ch = 330, gap = 20, x0 = MX + 20;
    card(ctx, th, x0, cy, cw, ch, {
      kicker: 'SAFE · CHAIN RESETS x1', kickerColor: th.C.goldDeep,
      title: 'BANK NOW', titleColor: th.C.gold, big: th.fmtSigned(holdCharts), bigColor: th.C.gold,
      lines: ['Dock at ' + beacon + ' beacon', holdCount + ' finds become banked', 'Fog cannot take banked charts'],
      key: '[1]', action: 'BANK', fill: 'rgba(245, 185, 66, 0.16)', stroke: th.C.gold,
      btnFill: th.C.gold, btnStroke: th.C.gold, btnLabel: th.C.ink
    });
    card(ctx, th, x0 + (cw + gap), cy, cw, ch, {
      kicker: 'RISK · CHAIN x' + pushChain, kickerColor: th.C.tealBright,
      title: 'PUSH ON', titleColor: th.C.cream, big: th.fmtSigned(nextFind), bigColor: th.C.green,
      lines: ['Next find ' + th.fmtSigned(nextFind) + ' at chain x' + pushChain,
        'Strand loses ' + th.fmt(holdCharts) + ' charts', 'Fog tier rises every sol'],
      key: '[2]', action: 'PUSH', fill: th.C.tealPanel, stroke: th.C.tealBright,
      btnFill: th.C.tealPanel, btnStroke: th.C.tealBright, btnLabel: th.C.cream
    });
    card(ctx, th, x0 + 2 * (cw + gap), cy, cw, ch, {
      kicker: 'BURN ' + burnNear + '/' + burnMid + '/' + burnFar + ' CHARTS TO JUMP',
      kickerColor: th.C.coralSoft,
      title: 'BURN JUMP', titleColor: th.C.coralSoft, big: '-' + burnNear + '–' + burnFar, bigColor: th.C.coral,
      lines: ['Near ' + burnNear + ' · Mid ' + burnMid + ' · Far ' + burnFar + ' charts',
        'Burn comes from the unbanked hold', 'Far systems pay more per find'],
      key: '[3]', action: 'JUMP', fill: 'rgba(228, 87, 46, 0.12)', stroke: th.C.coral,
      btnFill: 'rgba(228, 87, 46, 0.25)', btnStroke: th.C.coral, btnLabel: th.C.cream
    });

    th.text(ctx, '[1] BANK   ·   [2] PUSH ON   ·   [3] BURN JUMP   ·   [ESC] KEEP FLYING',
      MX + MW / 2, MY + MH - 28, th.font(14, 700), th.C.muted, 'center', 'alphabetic');
  }

  root.BOB.ui.decisionModalUi = { draw: draw, X: MX, Y: MY, W: MW, H: MH };
})();
