// timeSkip.js — skip to dawn: fast-forward to the next sol while docked.
// Rule (ARCHITECTURE.md): when docked, the player may skip to dawn at a
// cost — skipping burns the remaining find window of the current sol and
// advances the fog front. The cost is computed from real state, never a
// flat fee:
//   sols skipped: always 1 (to the next sol; sol 6 cannot be skipped).
//   charts: the expected net of the find window being burned, i.e. the
//     fraction of the sol left (secondsLeftInSol / 120) times the expected
//     net per sol (~2 loops x ~240 net = ~480). A skip with 60s left on
//     the clock therefore costs ~240 charts of foregone finds. This is a
//     foregone-opportunity cost shown before confirming; it is NOT taken
//     out of banked charts (you cannot pay for time with banked charts —
//     you pay by giving up the finds you would have made).
//   fog: the front advances 1 tier, exactly as a normal sol change does.
// On execute: sol +1, sol clock reset to 120s, fog tier +1 (cap 5),
// fog front closes 0.7 AU, rivals advance a sol too (they fly while you
// sleep), crew per-sol counters reset, and 'skip' + 'sol' events fire.
// Guard: skip is only legal while docked (state.docked) and sol < 6.
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.timeSkip = BOB.timeSkip || {};

  var SOL_SECONDS = 120; // ARCHITECTURE.md: 1 sol = 2 minutes real
  var NET_PER_SOL = 480; // ~2 loops/sol x ~240 net/loop
  var FOG_FRONT_STEP_AU = 0.7; // how far the front closes on a skip

  function canSkip(state) {
    // Docked is state.dockedAt in the main loop (a beacon object); the
    // boolean state.docked is only set by execute() itself. Accept
    // either, or the button could never arm in live play (fix 2+6).
    if (!state.docked && !state.dockedAt) return { ok: false, reason: 'NOT DOCKED — SKIP ONLY AT A BEACON' };
    if ((state.sol || 1) >= 6) return { ok: false, reason: 'SOL 6 — THE LONG DARK IS HERE, NO DAWN LEFT' };
    return { ok: true, reason: '' };
  }

  // The cost, computed from the live clock. Pure function — skipUi shows
  // exactly this before the player confirms.
  function cost(state) {
    var left = typeof state.secondsLeftInSol === 'number'
      ? state.secondsLeftInSol
      : (typeof state.solSecondsLeft === 'number' ? state.solSecondsLeft : SOL_SECONDS);
    if (left < 0) left = 0;
    if (left > SOL_SECONDS) left = SOL_SECONDS;
    var charts = Math.round((left / SOL_SECONDS) * NET_PER_SOL);
    return {
      sols: 1,
      charts: charts, // foregone finds, not a banked deduction
      secondsBurned: Math.round(left),
      fogAdvance: 1, // tiers
      fogFrontAu: FOG_FRONT_STEP_AU,
      fromSol: state.sol || 1,
      toSol: (state.sol || 1) + 1
    };
  }

  // Execute the skip. Returns the cost object, or null if illegal.
  function execute(state) {
    var gate = canSkip(state);
    if (!gate.ok) return null;
    var c = cost(state);
    var fromSol = state.sol || 1;
    state.sol = fromSol + 1;
    // Bank interest (mechanic #5): a skip is a sol change like any
    // other, so the banked balance earns its +2% on entering the new
    // sol. The _interestSol guard makes this a no-op if solClock
    // already credited this sol.
    if (BOB.beacon && BOB.beacon.bankInterest && BOB.beacon.bankInterest.applyInterest) {
      try { BOB.beacon.bankInterest.applyInterest(state); } catch (e) { /* interest only */ }
    }
    if (typeof state.secondsLeftInSol === 'number') state.secondsLeftInSol = SOL_SECONDS;
    if (typeof state.solSecondsLeft === 'number') state.solSecondsLeft = SOL_SECONDS;
    // Fog advances exactly as a normal sol change: +1 tier, front closes.
    state.fogTier = Math.min(5, (state.fogTier || 1) + 1);
    // The canonical front distance is state.fogFrontAU (solClock closes
    // it 1.0 AU per sol; fogTimeline.auAtSol). execute() used to close
    // only the legacy fogFront / fogFrontAu fields and never fogFrontAU,
    // so a skip left the HUD front distance unmoved while a natural sol
    // change moved it — a skip must behave exactly like a sol change.
    if (typeof state.fogFrontAU === 'number') state.fogFrontAU = Math.max(0, state.fogFrontAU - 1.0);
    if (typeof state.fogFront === 'number') state.fogFront = Math.max(0, state.fogFront - FOG_FRONT_STEP_AU);
    if (typeof state.fogFrontAu === 'number') state.fogFrontAu = Math.max(0, state.fogFrontAu - FOG_FRONT_STEP_AU);
    // New sol: strand warnings reset, exactly as solClock.advanceSol does.
    state.strandWarningsUsed = 0;
    // The find window of the old sol is gone: any unbanked hold stays (it
    // is already banked — you are docked), but the clock is spent.
    state.docked = true; // still docked at the same beacon at dawn
    state.lastSkip = {
      fromSol: fromSol,
      toSol: state.sol,
      chartsForegone: c.charts,
      secondsBurned: c.secondsBurned,
      fogAdvance: 1
    };
    // Rivals fly while you sleep; crew per-sol counters reset.
    // Aggregation is by stable rival id (rivalState.addBanked matches
    // rival.id): every roster entry carries 'vexa' / 'corin' / 'juno'
    // since fix 5, so the three gains can no longer pile onto the first
    // rival the way id-less entries did (undefined === undefined).
    // rivalAi's once-per-sol guard also makes this a no-op if the same
    // sol was already advanced through solClock.
    if (BOB.rivalState) BOB.rivalState.newSol(state);
    if (BOB.rivalAi) BOB.rivalAi.advanceSol(state);
    // A skip is a sol change like any other: the fog front steps one AU
    // closer, so the same swallow runs here (guarded once-per-sol, so a
    // skip into a sol solClock already advanced is a no-op).
    if (BOB.fog && BOB.fog.fogSwallow && BOB.fog.fogSwallow.applySol) {
      BOB.fog.fogSwallow.applySol(state);
    }
    if (BOB.crew) {
      (state.crew || []).forEach(function (m) {
        m.warningsThisSol = 0;
        m.freeWarningsUsed = 0;
      });
    }
    if (BOB.crew) BOB.crew.log(state, 'SKIPPED TO DAWN — SOL ' + state.sol + '. Burned ' + c.secondsBurned + 's of finds (~' + c.charts + ' charts), fog +1 tier.');
    emit('skip', { sols: 1, cost: c, fromSol: fromSol, toSol: state.sol });
    emit('sol', { sol: state.sol });
    return c;
  }

  function init(state) {
    state.lastSkip = null;
  }

  // Main-loop hook: nothing per tick; the skip is an action, not a drain.
  // Present so the main loop can call every system module uniformly.
  function update(dt, state) {
    void dt;
    void state;
  }

  function emit(name, payload) {
    if (BOB.events && BOB.events.emit) BOB.events.emit(name, payload);
  }

  BOB.timeSkip.init = init;
  BOB.timeSkip.update = update;
  BOB.timeSkip.canSkip = canSkip;
  BOB.timeSkip.cost = cost;
  BOB.timeSkip.execute = execute;
  BOB.timeSkip.SOL_SECONDS = SOL_SECONDS;
  BOB.timeSkip.NET_PER_SOL = NET_PER_SOL;
})();
