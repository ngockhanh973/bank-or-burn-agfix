// BANK OR BURN — chain hold
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// The hold is the unbanked charts at risk: up to 10 finds, value summed
// from base x chain x fog at the moment each find is collected. Banking
// moves the whole hold into banked (score) and spendable credits, then
// resets the chain to x1 and clears the hold.
// NOTE: banked is the cumulative score (the debrief timeline adds up to
// it), credits are the spendable balance (banked minus what oil/refits
// have cost). Purchases deduct credits, never banked. This transfer adds
// to banked only; the beacon banking caller adds the same amount to
// credits, mirroring the loop's F-handler (bankHold then credits += banked).
// State read/written: state.chain, state.hold, state.banked,
// state.credits, state.log, state.totals.timeline.
// Events emitted: find {kind, base, chain, fog, value}, bank {amount}.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  var FOG_MULTIPLIERS = [1.0, 1.25, 1.5, 1.75, 2.0];
  var CHAIN_MAX = 8;

  function bus() {
    // Canonical bus is BOB.core.events (Foundation events.js); fall back
    // to BOB.events so a module still works standalone in a test harness.
    return (NS.core && NS.core.events) || NS.events || null;
  }
  function emit(name, payload) {
    var b = bus();
    if (b) b.emit(name, payload);
  }
  function fogMult(tier) {
    tier = Math.round(Number(tier) || 1);
    if (tier < 1) tier = 1;
    if (tier > 5) tier = 5;
    return FOG_MULTIPLIERS[tier - 1];
  }
  function log(state, text) {
    // Discovery-log lines are plain strings, newest first, cap 5
    // (Foundation loop.js convention).
    if (!Array.isArray(state.log)) state.log = [];
    state.log.unshift('S' + (state.sol || 1) + ' ' + text);
    if (state.log.length > 5) state.log.length = 5;
  }


  // Mirror of BOB.core.saveRun.recordSol: per-sol timeline entry with a
  // running total. Kept local so this module never calls another module.
  function recordSol(state, sol, label, delta, lost) {
    if (!state.totals || typeof state.totals !== 'object') state.totals = {};
    if (!Array.isArray(state.totals.timeline)) state.totals.timeline = [];
    var entry = null;
    for (var i = 0; i < state.totals.timeline.length; i++) {
      if (state.totals.timeline[i].sol === sol) entry = state.totals.timeline[i];
    }
    if (!entry) {
      entry = { sol: sol, label: label, delta: 0, lost: 0, total: 0 };
      state.totals.timeline.push(entry);
    }
    entry.delta += delta;
    if (lost) entry.lost = (entry.lost || 0) + lost;
    entry.label = label;
    state.totals.timeline.sort(function (a, b) { return a.sol - b.sol; });
    var running = 0;
    for (var j = 0; j < state.totals.timeline.length; j++) {
      running += state.totals.timeline[j].delta;
      state.totals.timeline[j].total = running;
    }
  }

  var chainHold = {
    init: function (state) {
      if (!state) return;
      if (!state.hold || typeof state.hold !== 'object') {
        state.hold = { charts: 0, count: 0, max: 10 };
      }
      if (typeof state.banked !== 'number') state.banked = 0;
      if (typeof state.credits !== 'number') state.credits = 0;
      if (typeof state.chain !== 'number') state.chain = 1;
      return state;
    },

    update: function (dt, state) {
      if (!state || !state.hold) return;
      if (state.hold.count > state.hold.max) state.hold.count = state.hold.max;
      if (state.hold.charts < 0) state.hold.charts = 0;
    },

    // Collect a find into the hold. find = {kind, base, value?}.
    // value, when omitted, is base x current chain x fog tier. The chain
    // rises by 1 after the find (capped x8). Returns {ok, value, reason}.
    addFind: function (state, find) {
      if (!state || !find) return { ok: false, value: 0, reason: 'no-find' };
      if (!state.hold) state.hold = { charts: 0, count: 0, max: 10 };
      if (state.hold.count >= (state.hold.max || 10)) {
        return { ok: false, value: 0, reason: 'hold-full' };
      }
      var chain = Math.round(state.chain || 1);
      var tier = Math.round(state.fogTier || 1);
      var base = (typeof find.base === 'number') ? find.base : 0;
      var value = (typeof find.value === 'number')
        ? Math.round(find.value)
        : Math.round(base * chain * fogMult(tier));
      state.hold.charts += value;
      state.hold.count += 1;
      state.strandLoss = state.hold.charts;
      state.chain = chain + 1 > CHAIN_MAX ? CHAIN_MAX : chain + 1;
      log(state, (find.kind || 'FIND') + ' +' + value + ' AT CHAIN x' + chain);
      emit('find', { kind: find.kind || '', base: base, chain: chain, fog: tier, value: value });
      return { ok: true, value: value, reason: '' };
    },

    // Bank the whole hold. This is the transfer primitive; the beacon
    // banking module validates docked+lit, then runs this same transfer
    // shape and adds the amount to credits (no cross-module calls per
    // ARCHITECTURE, so the transfer is written in both places).
    bankHold: function (state) {
      if (!state || !state.hold) return 0;
      var amount = Math.round(state.hold.charts || 0);
      if (amount <= 0) {
        state.hold.charts = 0;
        state.hold.count = 0;
        state.chain = 1;
        state.strandLoss = 0;
        return 0;
      }
      state.banked = (state.banked || 0) + amount;
      state.hold.charts = 0;
      state.hold.count = 0;
      state.chain = 1;
      state.strandLoss = 0;
      recordSol(state, state.sol || 1, 'banked', amount, 0);
      state.nextFindValue = Math.round(18 * fogMult(state.fogTier));
      log(state, 'BANKED +' + amount + ' — TOTAL ' + state.banked);
      emit('bank', { amount: amount, banked: state.banked });
      return amount;
    },

    // Empty the hold without banking (used by strand via chainBreak).
    clearHold: function (state) {
      if (!state || !state.hold) return 0;
      var lost = Math.round(state.hold.charts || 0);
      state.hold.charts = 0;
      state.hold.count = 0;
      return lost;
    }
  };

  NS.chain = NS.chain || {};
  NS.chain.chainHold = chainHold;
})();
