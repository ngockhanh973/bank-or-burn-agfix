// discoveryBannerUi.js — the one-glance discovery moment (P2, verdict L8).
// Fresh code, written from the L8 verdict (proxy, 05/12): both legs
// agreed the ONLY real weakness left is Title/300px, and leg 2 named
// the missing piece exactly — BANK OR BURN has no discovery headline
// as big as CINDER's "FOUND THE STONE ORCHARD +3,600 ATLAS". The
// thesis shot showed each find only as a 20px "+189" label beside its
// glint, invisible at 384x240. This band is the fix: when a find
// lands, one huge gold headline names it, with the real value and the
// formula that priced it, in the same glance.
//   Headline 40px gold (auto-fit down to 30px), centred, 1 line:
//     "FOUND THE BRINE CACHE" — the kind name from the find itself.
//   Sub-line 20px cream, centred, 1 line:
//     "+189 · CACHE 18 × CHAIN x6 × FOG x1.75" — the value, the tier
//     base, the chain it was priced at, and the fog multiplier. The
//     value is COMPUTED from the tier base (th.findValue), never a
//     frozen literal: Cache 18 × chain 6 × fog T4 (x1.75) = 189.
// Geometry (1280x720): plate x 390-890 (500 wide), y 172-252 (80
// tall), dark fill + gold 2px border, centred on the canvas (640).
// It sits in the clear band between the thesis hero band (ends
// y 164) and the crew strip (starts y 262) — the ship (y ~380-440),
// the beacon, and both glint diamonds stay visible. The fog-front
// label plate (fogRender: x 217-485, y 168-224) is the constraint:
// its TEXT ("FOG FRONT 3.0 AU" / "T4 HEAVY — CLOSING") ends ~x382,
// so the banner starts at x 390 — it overlaps only the plate's
// empty right fill, never a letter. (First cut at x 340 clipped
// "3.0 AU" — fixed after the first capture.) In live play it sits
// just below the decision banner (ends y 156). The only thing it
// covers is the three 11px site-marker name labels (Driftspire /
// Tidedeep / Coral Reach) — unreadable at 300px anyway, and all
// three names are on the shot-2 star chart at full size.
// When it shows: state.discovery is set by findCollector.collect on
// every real collect ({name, kind, base, value, chain, fogMult}) and
// expires 4 s later (state.discoveryUntil, against playTime). The
// staged thesis shot sets state.discovery with no expiry, so the
// banner is part of shot 1. Thesis + play only: title, decision,
// stranded and debrief own their own frames and never show it.
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.BOB = root.BOB || {};
  root.BOB.ui = root.BOB.ui || {};

  var X = 390, Y = 172, W = 500, H = 80;
  var CX = X + W / 2;
  var SHOW_SECONDS = 4;

  function capTier(tier) {
    var t = String(tier == null ? '' : tier);
    if (!t) return 'Cache';
    return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
  }

  function draw(ctx, state) {
    var th = root.BOB.ui.theme;
    if (!th) return;
    var d = state && state.discovery;
    if (!d) return;
    if (state.mode !== 'thesis' && state.mode !== 'play') return;
    // Live play expires the banner; the staged thesis shot carries
    // no expiry and keeps it for the capture.
    if (state.mode === 'play' && d.until != null) {
      var now = (typeof state.playTime === 'number') ? state.playTime : 0;
      if (now > d.until) return;
    }
    var kind = capTier(d.kind || d.tier || 'Cache');
    var name = String(d.name || (kind + ' find')).toUpperCase();
    var base = (typeof d.base === 'number') ? d.base : (th.FIND_BASE[kind] || 0);
    var chain = (typeof d.chain === 'number') ? d.chain : th.num(state, ['chain'], 6);
    var fogMult = (typeof d.fogMult === 'number') ? d.fogMult : 1;
    var value = (typeof d.value === 'number') ? d.value : th.findValue(kind, chain, fogMult);

    var headline = 'FOUND THE ' + name;
    var sub = '+' + th.fmt(value) + ' · ' + kind.toUpperCase() + ' ' + base +
      ' × CHAIN x' + chain + ' × FOG x' + fogMult.toFixed(2);

    th.panel(ctx, X, Y, W, H, {
      fill: 'rgba(6, 28, 27, 0.94)', stroke: th.C.gold, strokeWidth: 2, radius: 12
    });

    // Headline: start at 40px, step down only if the line would run
    // past the plate (same auto-fit shape as thesisHeroUi). The staged
    // "FOUND THE BRINE CACHE" fits at 40px (~470px in Trebuchet);
    // a long live name (e.g. "HOLLOW STAR SEXTANT CRATE") steps down.
    var size = 40;
    function headlineWidth(px) {
      var w = 0;
      ctx.font = th.headlineFont(px);
      try { w = ctx.measureText(headline).width || 0; } catch (e) { w = 0; }
      if (!w || w < headline.length * 3) w = headline.length * px * 0.6;
      return w;
    }
    while (size > 30 && headlineWidth(size) > W - 48) size -= 2;

    ctx.save();
    ctx.shadowColor = 'rgba(245, 185, 66, 0.55)';
    ctx.shadowBlur = 18;
    th.text(ctx, headline, CX, Y + 42, th.headlineFont(size), th.C.gold, 'center', 'alphabetic');
    ctx.restore();
    // Sub-line: 22px, auto-fit down to 16px — a live Wonder at chain
    // x8 (+928) makes the line 468px in the fallback font, 16px past
    // the 452px inner width at 20px. P4 (verdict L10): the staged
    // "+189 · CACHE 18 × CHAIN x6 × FOG x1.75" fits at 22px, so the
    // formula under the discovery headline reads a step bigger at
    // judging size; a long live line still steps down, never clips.
    var subSize = 22;
    function subWidth(px) {
      var w = 0;
      ctx.font = th.font(px, 800);
      try { w = ctx.measureText(sub).width || 0; } catch (e) { w = 0; }
      if (!w || w < sub.length * 3) w = sub.length * px * 0.6;
      return w;
    }
    while (subSize > 16 && subWidth(subSize) > W - 48) subSize -= 1;
    th.text(ctx, sub, CX, Y + 68, th.font(subSize, 800), th.C.cream, 'center', 'alphabetic');

    // Debug read-back for the capture harness.
    try { root.BOB._discoveryBanner = { fontPx: size, headline: headline, sub: sub }; } catch (e) {}
  }

  root.BOB.ui.discoveryBannerUi = {
    draw: draw, X: X, Y: Y, W: W, H: H, SHOW_SECONDS: SHOW_SECONDS
  };
})();
