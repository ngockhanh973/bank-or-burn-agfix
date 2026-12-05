// skipUi.js — the skip button + its cost display (render + input only).
// The button exists only while docked (state.docked) and only when a skip
// is legal (sol < 6). It shows the cost BEFORE confirming, in the forecast
// panel's own language: charts foregone + sols + fog advance. Two-step
// confirm: first click arms ("CONFIRM SKIP?"), second click within the
// same docked stay executes. Clicking elsewhere or undocking disarms.
// Placement: the scene composer passes a rect inside the forecast/docked
// panel (shot 2 area); the default rect sits at the bottom of the docked
// forecast panel on the 1280x720 canvas and never overlaps the route
// cards. draw() never writes state except the arm flag, which is UI state
// (state._skipArmed) — the game itself only changes in timeSkip.execute.
// Keyboard: T arms/executes the same way, so the button is reachable
// without a mouse. No emoji.
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.skipUi = BOB.skipUi || {};

  var GOLD = '#f5b942';
  var CREAM = '#f2e8d5';
  var CORAL = '#e4572e';
  var PANEL = 'rgba(10, 34, 34, 0.92)';

  var DEFAULT_RECT = { x: 470, y: 600, w: 340, h: 78 };

  function rectOf(rect) {
    return rect || DEFAULT_RECT;
  }

  // Cost line, built from timeSkip.cost(state) — the same numbers the
  // forecast shows, so the button and the forecast can never disagree.
  function costLine(state) {
    var c = BOB.timeSkip.cost(state);
    return 'SKIP TO DAWN — SOL ' + c.toSol + '  ·  BURN ' + c.secondsBurned + 's OF FINDS (~' +
      c.charts + ' CHARTS)  ·  FOG +1 TIER';
  }

  function draw(ctx, state, rect) {
    if (!ctx || !state) return;
    if (!state.docked) { state._skipArmed = false; return; }
    var gate = BOB.timeSkip.canSkip(state);
    var r = rectOf(rect);
    ctx.fillStyle = PANEL;
    ctx.strokeStyle = gate.ok ? GOLD : CORAL;
    ctx.lineWidth = 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (!gate.ok) {
      ctx.fillStyle = CORAL;
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(gate.reason, r.x + r.w / 2, r.y + r.h / 2);
      return;
    }
    var armed = !!state._skipArmed;
    ctx.fillStyle = armed ? CORAL : GOLD;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(armed ? 'CONFIRM SKIP TO DAWN? [T]' : 'SKIP TO DAWN [T]', r.x + r.w / 2, r.y + 22);
    ctx.fillStyle = CREAM;
    ctx.font = '11px sans-serif';
    ctx.fillText(costLine(state), r.x + r.w / 2, r.y + 46);
    ctx.fillStyle = 'rgba(242, 232, 213, 0.6)';
    ctx.font = '10px sans-serif';
    ctx.fillText(armed ? 'CLICK AGAIN TO CONFIRM — FINDS LEFT THIS SOL ARE LOST' : 'BURNS THE REST OF THIS SOL — FOG ADVANCES 1 TIER', r.x + r.w / 2, r.y + 64);
  }

  function hitTest(state, rect, x, y) {
    if (!state.docked) return false;
    var r = rectOf(rect);
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  // Click handler: first click arms, second click executes. Returns the
  // cost object on execute, 'armed' on first click, null otherwise.
  function click(state, rect, x, y) {
    if (!hitTest(state, rect, x, y)) { state._skipArmed = false; return null; }
    if (!BOB.timeSkip.canSkip(state).ok) return null;
    if (!state._skipArmed) {
      state._skipArmed = true;
      return 'armed';
    }
    state._skipArmed = false;
    if (BOB.skipEffects) BOB.skipEffects.start(state);
    return BOB.timeSkip.execute(state);
  }

  // Key handler for 'T' / 't'. Same two-step flow as clicking.
  function handleKey(state, key) {
    if (key !== 't' && key !== 'T') return null;
    if (!state.docked) return null;
    if (!BOB.timeSkip.canSkip(state).ok) return null;
    if (!state._skipArmed) {
      state._skipArmed = true;
      return 'armed';
    }
    state._skipArmed = false;
    if (BOB.skipEffects) BOB.skipEffects.start(state);
    return BOB.timeSkip.execute(state);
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

  BOB.skipUi.draw = draw;
  BOB.skipUi.click = click;
  BOB.skipUi.handleKey = handleKey;
  BOB.skipUi.hitTest = hitTest;
  BOB.skipUi.costLine = costLine;
  BOB.skipUi.DEFAULT_RECT = DEFAULT_RECT;
})();
