'use strict';
/* BANK OR BURN — diagnostic counters (mechanic #5, track B).
   Live counters for the stranded diagnostic (shot 3) and the debrief
   postmortem, counted from real gameplay, never hard-coded:
     jumps / oilAtJump — how many systems the run jumped, and how much
       oil it had at the (last) jump;
     warnedSols — how many sols ahead the forecast had warned about
       the fog front;
     interestAccrued / lastInterest / interestSols — bank interest
       (mechanic #5): every +2%/sol credit bankInterest applies at a
       sol rollover is recorded here too, per sol, so the diagnostic
       can say how much of the banked balance is growth, not finds.
   The old canonical reference values (5 systems / 12 oil / 3 sols)
   survive only as the fallback in whyStranded / postmortem for a run
   that never jumped or stranded.

   warnedSols — DEFINITION: the number of sols between the first sol
   the forecast warned about the fog front and the sol the run
   stranded. The fog forecast is visible from sol 1 of every run
   (forecastEngine's first line already warns the next tier reaches
   Merrow, and tier 5 — the deadline — arrives sol 5), so the first
   warning sol is 1 and warnedSols = solAtStrand - 1. A strand at
   sol 4 warns 3 sols ahead (the canonical reference run); a strand
   at sol 2 warns 1; a strand at sol 6 warns 5. The counter is
   refreshed once per sol (solClock.advanceSol calls
   recordForecastWarning); snapshot() also re-derives it from the
   current sol, so a time-skip — which steps state.sol without
   advanceSol — can never leave it stale.

   Wiring (one job per file; this module never calls another module):
     - jumps / oilAtJump: burnExecutor.execute calls recordJump(state,
       oilBeforeJump) on a successful jump, and this module also
       listens for the 'jump' event on the bus for the live
       decision-screen path (loop.jumpToRoute), which never goes
       through burnExecutor. The bus listener ignores 'jump' events
       that carry `to` / `burned` — those are burnExecutor's, already
       counted in execute() — so a jump is counted exactly once. The
       loop path emits AFTER the route oil is spent, so the listener
       adds the route's oil back (state.routes lookup by target) to
       recover the oil the run had BEFORE the jump.
     - warnedSols: solClock.advanceSol calls recordForecastWarning
       once per sol, after the fog tier steps up.
     - interestAccrued: bankInterest.applyInterest calls
       recordInterest(state, amount) on every rollover credit.
   State: state.diagnosticCounters {jumps, oilAtJump, warnedSols,
   jumpsBySol, firstWarnSol, interestAccrued, lastInterest,
   interestSols}, created lazily by ensure(). */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var FIRST_WARN_SOL = 1;

  function asNum(v, fallback) {
    return (typeof v === 'number' && !isNaN(v)) ? v : fallback;
  }

  function bus() {
    // Canonical bus is BOB.core.events (Foundation events.js); fall back
    // to BOB.events so a module still works standalone in a test harness.
    return (BOB.core && BOB.core.events) || BOB.events || null;
  }

  // Lazily create state.diagnosticCounters; also (re)attach the 'jump'
  // bus listener, so the live loop path is counted even if this file
  // loaded before the bus existed.
  function ensure(state) {
    state = state || {};
    var c = state.diagnosticCounters;
    if (!c || typeof c !== 'object') {
      c = {
        jumps: 0, oilAtJump: 0, warnedSols: 0, jumpsBySol: {},
        firstWarnSol: FIRST_WARN_SOL,
        interestAccrued: 0, lastInterest: 0, interestSols: {}
      };
      state.diagnosticCounters = c;
    }
    if (typeof c.jumps !== 'number') c.jumps = 0;
    if (typeof c.oilAtJump !== 'number') c.oilAtJump = 0;
    if (typeof c.warnedSols !== 'number') c.warnedSols = 0;
    if (!c.jumpsBySol || typeof c.jumpsBySol !== 'object') c.jumpsBySol = {};
    if (typeof c.firstWarnSol !== 'number') c.firstWarnSol = FIRST_WARN_SOL;
    if (typeof c.interestAccrued !== 'number') c.interestAccrued = 0;
    if (typeof c.lastInterest !== 'number') c.lastInterest = 0;
    if (!c.interestSols || typeof c.interestSols !== 'object') c.interestSols = {};
    attachJumpListener();
    return c;
  }

  // Record one successful jump. oilBeforeJump is the oil the run had
  // BEFORE this jump's burn / thrust spend — the caller captures
  // state.oil before mutating anything.
  function recordJump(state, oilBeforeJump) {
    var c = ensure(state);
    c.jumps += 1;
    c.oilAtJump = asNum(oilBeforeJump, (state && state.oil) || 0);
    var sol = (state && state.sol) || 1;
    c.jumpsBySol[sol] = (c.jumpsBySol[sol] || 0) + 1;
    return c;
  }

  // Record one bank-interest credit (mechanic #5). Called by
  // bankInterest.applyInterest at each sol rollover, with the whole
  // charts credited that sol. Per-sol amounts land in interestSols
  // keyed by sol, so the diagnostic can name the sol a credit came
  // from; interestAccrued is the run total.
  function recordInterest(state, amount) {
    var c = ensure(state);
    var a = asNum(amount, 0);
    if (a > 0) {
      c.interestAccrued += a;
      c.lastInterest = a;
      var sol = (state && state.sol) || 1;
      c.interestSols[sol] = (c.interestSols[sol] || 0) + a;
    }
    return c;
  }

  // Is a fog warning showing right now? Read from state.forecast as
  // already computed — never recompute the forecast here.
  function forecastIsWarning(state) {
    var f = state && state.forecast;
    if (!f) return true; // fallback forecast lines warn from run start
    if (Array.isArray(f.perSol)) {
      // forecastEngine shape: warn if any future sol brings a higher tier.
      for (var i = 0; i < f.perSol.length; i += 1) {
        if ((f.perSol[i].fogTier || 0) > (state.fogTier || 1)) return true;
      }
      return f.perSol.length > 0;
    }
    if (Array.isArray(f.lines)) {
      for (var j = 0; j < f.lines.length; j += 1) {
        if (String(f.lines[j]).indexOf('FOG FRONT') !== -1) return true;
      }
      return false;
    }
    // chainForecast shape (nextFind / strandLoss / advice): no per-sol
    // fog timeline, but the fog front still advances 1 tier per sol
    // toward the sol-5 deadline — the warning is the schedule itself.
    return (state.sol || 1) < 6;
  }

  // Called once per sol (solClock.advanceSol): refresh warnedSols from
  // the current sol. Returns the new warnedSols.
  function recordForecastWarning(state) {
    var c = ensure(state);
    if (!forecastIsWarning(state)) return c.warnedSols;
    var sol = (state && state.sol) || 1;
    c.warnedSols = Math.max(0, sol - c.firstWarnSol);
    return c.warnedSols;
  }

  // {jumps, oilAtJump, warnedSols, interestAccrued, lastInterest} for
  // whyStranded / postmortem. warnedSols is re-derived from the
  // current sol: a time-skip steps state.sol without advanceSol, so
  // the stored value can lag by the skipped sols. The stored value
  // never goes backwards.
  function snapshot(state) {
    var c = ensure(state);
    var live = Math.max(0, ((state && state.sol) || 1) - c.firstWarnSol);
    if (live > c.warnedSols) c.warnedSols = live;
    return {
      jumps: c.jumps, oilAtJump: c.oilAtJump, warnedSols: c.warnedSols,
      interestAccrued: c.interestAccrued, lastInterest: c.lastInterest
    };
  }

  // True once the run has any real counter data (a jump, a sol of
  // forecast warning, or an interest credit) — the condition for
  // preferring live numbers over the canonical reference.
  function hasData(state) {
    var c = ensure(state);
    return c.jumps > 0 || c.warnedSols > 0 || c.interestAccrued > 0;
  }

  // 'jump' bus listener for the live loop.jumpToRoute path. burnExecutor
  // jumps are skipped here — execute() already counted them, and its
  // emit always carries `to` / `burned`, while the loop path emits
  // {chartsBurned, target} with neither key. (burnExecutor's `from`
  // can be null when there is no graph yet, so `from` alone is NOT a
  // safe distinguisher.)
  function onJump(payload) {
    if (!payload) return;
    if (('to' in payload) || ('burned' in payload)) return;
    var state = BOB.state;
    if (!state) return;
    var oilBefore = (typeof state.oil === 'number') ? state.oil : 0;
    // loop.jumpToRoute emits AFTER the route oil is spent; add it back
    // so oilAtJump is the oil the run had BEFORE the jump.
    var target = payload.target;
    if (typeof target === 'string' && Array.isArray(state.routes)) {
      for (var i = 0; i < state.routes.length; i++) {
        if (state.routes[i].target === target) {
          oilBefore += (state.routes[i].oil || 0);
          break;
        }
      }
    }
    try { recordJump(state, oilBefore); } catch (e) { /* diagnostic only */ }
  }

  function attachJumpListener() {
    if (BOB._diagnosticCountersJumpAttached) return;
    var b = bus();
    if (!b || !b.on) return;
    b.on('jump', onJump);
    BOB._diagnosticCountersJumpAttached = true;
  }

  BOB.diagnosticCounters = {
    ensure: ensure,
    recordJump: recordJump,
    recordInterest: recordInterest,
    recordForecastWarning: recordForecastWarning,
    snapshot: snapshot,
    hasData: hasData
  };
  // Attach at load: the bus exists by the time diagnostic scripts load
  // (core/events.js loads first); ensure() re-tries if it did not.
  try { attachJumpListener(); } catch (e) { /* ensure() retries */ }
})();
