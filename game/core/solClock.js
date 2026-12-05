// BANK OR BURN — sol clock. One sol is 120 seconds of real time; a run is
// 6 sols. The fog front advances 1 tier per sol toward the home beacon.
// The Long Dark ends the run at the end of sol 6.
(function () {
  'use strict';

  function init(state) {
    if (!state) return;
    state.sol = 1;
    state.solSecondsLeft = BOB.core.constants.SOL_SECONDS;
    state.longDarkSeconds = BOB.core.constants.SOLS_PER_RUN * BOB.core.constants.SOL_SECONDS;
  }

  // Advance the clock by dt seconds. Emits 'sol' on a sol change and
  // 'longdark' when the run ends. Returns true when the run has ended.
  function update(dt, state) {
    if (!state || state.mode === 'debrief' || state.mode === 'stranded') return false;
    if (state.mode === 'paused') return false;
    state.solSecondsLeft -= dt;
    state.longDarkSeconds = Math.max(0, state.longDarkSeconds - dt);
    if (state.solSecondsLeft > 0) return false;
    return advanceSol(state);
  }

  function advanceSol(state) {
    state.sol += 1;
    if (state.sol > BOB.core.constants.SOLS_PER_RUN) {
      state.sol = BOB.core.constants.SOLS_PER_RUN;
      state.solSecondsLeft = 0;
      state.longDarkSeconds = 0;
      BOB.core.events.emit('longdark', { sol: state.sol, banked: state.banked });
      return true;
    }
    state.solSecondsLeft = BOB.core.constants.SOL_SECONDS;
    // The fog front advances 1 tier per sol.
    state.fogTier = Math.min(BOB.core.constants.FOG_TIERS, state.fogTier + 1);
    state.fogFrontAU = Math.max(0, state.fogFrontAU - 1.0);
    // Rivals bank each sol; crew night-sols flip; strand warnings reset.
    state.strandWarningsUsed = 0;
    BOB.core.events.emit('sol', { sol: state.sol, fogTier: state.fogTier, fogFrontAU: state.fogFrontAU });
    return false;
  }

  function isNightSol(sol) {
    // Night sols are the even sols: the fog is thicker and Yuki's scan
    // radius is larger (crew trait, Night Owl).
    return sol % 2 === 0;
  }

  function solsLeft(state) {
    return Math.max(0, BOB.core.constants.SOLS_PER_RUN - state.sol);
  }

  BOB.core.solClock = {
    init: init,
    update: update,
    advanceSol: advanceSol,
    isNightSol: isNightSol,
    solsLeft: solsLeft
  };
})(typeof window !== 'undefined' ? window : globalThis);
