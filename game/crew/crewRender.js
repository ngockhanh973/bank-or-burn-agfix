// crewRender.js — the crew panel (render only, never writes state).
// Placement is the whole point of this file: the panel must never cover
// the thesis shot. In shot 1 the bottom strip between the discovery log
// (bottom left, ends ~x430) and the controls grid (bottom right, starts
// ~x755) is empty space, so the default rect sits there:
//   { x: 450, y: 640, w: 290, h: 64 } on the 1280x720 canvas.
// The scene composer may pass any other rect; draw() only draws inside
// the rect it is given. Three chips, one per member: name + trait, lit
// gold when the trait is active right now, dimmed teal when idle, with the
// live effect in small type (Ileen: extra oil/s; Bram: free warning left;
// Yuki: scan radius x1.5). No emoji — the live dot is a drawn circle.
// The panel is drawn only in play mode; debrief/stranded hide it.
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.crewRender = BOB.crewRender || {};

  var GOLD = '#f5b942';
  var CREAM = '#f2e8d5';
  var TEAL = '#0e3a3a';
  var DIM = 'rgba(242, 232, 213, 0.45)';
  var PANEL = 'rgba(10, 34, 34, 0.88)';

  // Default rect on the 1280x720 canvas (see header). Composer overrides.
  var DEFAULT_RECT = { x: 450, y: 640, w: 290, h: 64 };

  // Live effect text per member, computed from real state — never invented.
  function effectText(state, member) {
    if (member.id === 'ileen') {
      if (member.fearActive) return 'FEAR LIVE: +' + BOB.ileen.EXTRA_OIL_PER_SECOND + ' oil/s';
      if ((state.fogTier || 1) >= BOB.ileen.FEAR_TIER) return 'FOG T' + state.fogTier + ' — NEAR BEACON: CALM';
      return 'CALM — FEAR AT FOG T4+';
    }
    if (member.id === 'bram') {
      var left = BOB.bram.freeRemaining(state);
      return left > 0 ? 'FREE WARNING READY' : 'FREE WARNING USED';
    }
    // yuki
    if (member.active) return 'NIGHT SCAN x1.5 LIVE';
    return 'NIGHT SCAN x1.5 AT NIGHT';
  }

  function draw(ctx, state, rect) {
    if (!ctx || !state) return;
    if (state.mode && state.mode !== 'play' && state.mode !== 'thesis') return;
    if (!state.crew || !state.crew.length) return;
    var r = rect || DEFAULT_RECT;
    ctx.fillStyle = PANEL;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1;
    roundRect(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    ctx.stroke();
    var chipW = (r.w - 8) / 3;
    state.crew.forEach(function (member, i) {
      var cx = r.x + 4 + chipW * i;
      var live = !!member.active;
      // Live dot: gold when the trait is on, hollow dim when idle.
      ctx.beginPath();
      ctx.arc(cx + 8, r.y + 14, 4, 0, Math.PI * 2);
      if (live) { ctx.fillStyle = GOLD; ctx.fill(); }
      else { ctx.strokeStyle = DIM; ctx.stroke(); }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = live ? GOLD : CREAM;
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(member.name.toUpperCase(), cx + 17, r.y + 14);
      ctx.fillStyle = live ? CREAM : DIM;
      ctx.font = '10px sans-serif';
      ctx.fillText(member.trait.toUpperCase(), cx + 4, r.y + 30);
      ctx.fillStyle = live ? GOLD : DIM;
      ctx.font = '9px sans-serif';
      ctx.fillText(effectText(state, member), cx + 4, r.y + 46);
      if (i < 2) {
        ctx.strokeStyle = 'rgba(242, 232, 213, 0.18)';
        ctx.beginPath();
        ctx.moveTo(cx + chipW, r.y + 8);
        ctx.lineTo(cx + chipW, r.y + r.h - 8);
        ctx.stroke();
      }
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  BOB.crewRender.draw = draw;
  BOB.crewRender.DEFAULT_RECT = DEFAULT_RECT;
})();
