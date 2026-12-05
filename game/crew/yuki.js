// yuki.js — Yuki Tan, "Night Owl".
// Rule (ARCHITECTURE.md): at night sols her scan radius is larger. Night
// is defined in one place, here: a sol is a night sol when its number is
// even (sol 2, 4, 6), or when the sol is in its second half (under 60s
// left — the lantern dims as the Long Dark nears). Scan code calls
// yuki.scanRadius(state, baseRadius) instead of using the base radius
// directly: at night it returns base * 1.5, so the ping lights glints
// half again as far away and finds that would be out of reach become
// reachable. Day sols return the base radius unchanged. The multiplier
// stacks with Scanner refits because refits change the base radius before
// this function sees it — Yuki multiplies whatever radius she is given.
// Emits 'crew' once per night sol when the enlarged scan first applies,
// and logs the line so the trigger is visible.
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.yuki = BOB.yuki || {};

  var NIGHT_MULTIPLIER = 1.5;
  var NIGHT_SECONDS_LEFT = 60; // second half of a sol counts as night

  function init(state) {
    var m = BOB.crew ? BOB.crew.member(state, 'yuki') : null;
    if (m) { m.nightScans = 0; }
    state._yukiNightLoggedSol = 0;
  }

  function onSolChange(state) {
    state._yukiNightLoggedSol = 0;
  }

  // Is this a night sol right now? Even sol numbers, or the dark half of
  // any sol (under 60 seconds left on the sol clock).
  function isNight(state) {
    var sol = state.sol || 1;
    if (sol % 2 === 0) return true;
    if (typeof state.secondsLeftInSol === 'number') {
      return state.secondsLeftInSol <= NIGHT_SECONDS_LEFT;
    }
    if (typeof state.solSecondsLeft === 'number') {
      return state.solSecondsLeft <= NIGHT_SECONDS_LEFT;
    }
    return false;
  }

  // The scan radius to actually use. Pure function of state + base radius.
  function scanRadius(state, baseRadius) {
    var base = typeof baseRadius === 'number' ? baseRadius : 0;
    if (!isNight(state)) return base;
    return Math.round(base * NIGHT_MULTIPLIER);
  }

  // update(dt, state): flip the active flag with the night, and log + emit
  // once when a night scan first becomes available in a sol.
  function update(dt, state) {
    void dt;
    var m = BOB.crew ? BOB.crew.member(state, 'yuki') : null;
    if (!m) return;
    var night = isNight(state);
    m.active = night;
    if (night && state._yukiNightLoggedSol !== (state.sol || 1)) {
      state._yukiNightLoggedSol = state.sol || 1;
      m.nightScans += 1;
      BOB.crew.log(state, 'YUKI: "Night is when I see best." (scan radius x1.5 this sol)');
      BOB.crew.emit('crew', { member: 'Yuki Tan', trait: 'Night Owl', on: true });
    }
    if (!night && state._yukiNightLoggedSol === (state.sol || 1) && (state.sol || 1) % 2 !== 0) {
      // Day sol that dipped into its dark half and came back: nothing to do,
      // the flag above already reflects the current state.
    }
  }

  BOB.yuki.init = init;
  BOB.yuki.update = update;
  BOB.yuki.onSolChange = onSolChange;
  BOB.yuki.isNight = isNight;
  BOB.yuki.scanRadius = scanRadius;
  BOB.yuki.NIGHT_MULTIPLIER = NIGHT_MULTIPLIER;
})();
