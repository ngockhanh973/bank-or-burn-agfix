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
    // Bank interest (mechanic #5): the banked balance earns +2% on
    // entering the new sol, on the closing balance of the sol just
    // ended. One credit per sol — the _interestSol guard inside
    // applyInterest makes a second call for this sol a no-op, so the
    // time-skip path (which steps the sol itself) can never double-pay.
    if (typeof BOB !== 'undefined' && BOB.beacon && BOB.beacon.bankInterest &&
        BOB.beacon.bankInterest.applyInterest) {
      try { BOB.beacon.bankInterest.applyInterest(state); } catch (e) { /* interest only */ }
    }
    // Diagnostic counter (Fix: live warned sols): the forecast warned
    // about the fog front from sol 1 — refresh the count for this sol.
    // A time-skip steps state.sol without this function; snapshot()
    // re-derives from the current sol, so a skip can never stale it.
    if (typeof BOB !== 'undefined' && BOB.diagnosticCounters && BOB.diagnosticCounters.recordForecastWarning) {
      try { BOB.diagnosticCounters.recordForecastWarning(state); } catch (e) { /* diagnostic only */ }
    }
    // Rivals bank each sol (fix 5): the seeded sim advances once for
    // this sol — AFTER the fog tier stepped up, so the sim reads the new
    // tier, and BEFORE anything else reads state.rivals. The terminal
    // branch above returns before this point, so no rival banks on the
    // Long Dark. Any sol step through this function (natural rollover,
    // and the decision-screen T skip while it routes here) advances the
    // rivals here; the docked skip button advances them in
    // timeSkip.execute instead. rivalAi's once-per-sol guard makes a
    // double call from either path a no-op.
    if (typeof BOB !== 'undefined' && BOB.rivalState && BOB.rivalAi &&
        state.rivals && state.rivals.length) {
      BOB.rivalState.newSol(state);
      BOB.rivalAi.advanceSol(state);
    }
    // Fog swallows named sites (Fix 3-4): the front has just stepped
    // one AU closer, so every chart system it has now passed is lost —
    // logged by name, dimmed on the chart, its routes flagged. Same
    // choke point as the rival advance, so it fires exactly once per
    // sol in live play (the module's _fogSwallowSol guard makes a
    // second call for the same sol a no-op); shot states never swallow.
    if (typeof BOB !== 'undefined' && BOB.fog && BOB.fog.fogSwallow &&
        BOB.fog.fogSwallow.applySol) {
      BOB.fog.fogSwallow.applySol(state);
    }
    // Crew night-sols flip; strand warnings reset.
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
