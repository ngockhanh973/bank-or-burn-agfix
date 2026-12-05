// BANK OR BURN — banking at a beacon
// Fresh code written in this session from ARCHITECTURE.md + DESIGN v2.
// Banking moves the whole unbanked hold into banked (cumulative score)
// and adds the same amount to spendable credits — mirroring the loop's
// F-handler (bankHold then credits += banked). The chain resets to x1,
// the hold clears, the per-sol timeline records the bank, and the bank
// event fires. Banking only happens docked at a lit beacon; it is
// requested through state.bankRequested (set by docking.dock) and
// consumed here, so no logic module ever calls another one directly.
// State read/written: state.dockedAt, state.hold {charts, count, max},
// state.chain, state.banked, state.credits, state.totals.timeline,
// state.nextFindValue, state.strandLoss, state.bankRequested, state.log.
// Events emitted: bank {amount, banked}.
(function () {
  'use strict';
  var NS = window.BOB = window.BOB || {};

  function bus() {
    return (NS.core && NS.core.events) || NS.events || null;
  }
  function emit(name, payload) {
    var b = bus();
    if (b) b.emit(name, payload);
  }
  function log(state, text) {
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
    // Running total is finds banked PLUS interest credited that sol
    // (mechanic #5, bankInterest writes entry.interest at rollover).
    var running = 0;
    for (var j = 0; j < state.totals.timeline.length; j++) {
      running += (state.totals.timeline[j].delta || 0) + (state.totals.timeline[j].interest || 0);
      state.totals.timeline[j].total = running;
    }
  }
  function fogMult(tier) {
    var m = [1.0, 1.25, 1.5, 1.75, 2.0];
    tier = Math.round(Number(tier) || 1);
    if (tier < 1) tier = 1;
    if (tier > 5) tier = 5;
    return m[tier - 1];
  }

  var banking = {
    init: function (state) {
      if (!state) return;
      if (!state.hold) state.hold = { charts: 0, count: 0, max: 10 };
      if (typeof state.banked !== 'number') state.banked = 0;
      if (typeof state.credits !== 'number') state.credits = 0;
      return state;
    },

    update: function (dt, state) {
      if (!state || !state.bankRequested) return;
      state.bankRequested = false;
      banking.bankAtBeacon(state);
    },

    // Bank the hold at the docked beacon. Returns the amount banked.
    bankAtBeacon: function (state) {
      if (!state) return 0;
      var beacon = state.dockedAt && typeof state.dockedAt === 'object' ? state.dockedAt : null;
      if (!beacon) return 0;
      if (!beacon.lit || beacon.doomed) return 0;
      if (!state.hold) return 0;
      var amount = Math.round(state.hold.charts || 0);
      if (amount <= 0) {
        state.hold.charts = 0;
        state.hold.count = 0;
        state.chain = 1;
        state.strandLoss = 0;
        return 0;
      }
      state.banked = (state.banked || 0) + amount;
      state.credits = (state.credits || 0) + amount;
      state.hold.charts = 0;
      state.hold.count = 0;
      state.chain = 1;
      state.strandLoss = 0;
      recordSol(state, state.sol || 1, 'banked', amount, 0);
      state.nextFindValue = Math.round(18 * fogMult(state.fogTier));
      log(state, 'Docked at ' + beacon.name + ' — banked ' + amount);
      emit('bank', { amount: amount, banked: state.banked });
      return amount;
    },

    // Direct entry point (UI "BANK NOW" button); same transfer.
    bankNow: function (state) {
      return banking.bankAtBeacon(state);
    }
  };

  NS.beacon = NS.beacon || {};
  NS.beacon.banking = banking;
})();
