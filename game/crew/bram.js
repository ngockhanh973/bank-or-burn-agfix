// bram.js — Bram Okonkwo, "Light Sleeper".
// Rule (ARCHITECTURE.md): he wakes on any strand warning, so the first
// strand warning each sol is free — no oil lost to the drift alarm. The
// drift alarm is the oil the ship spends when a strand warning fires: the
// oil module calls bram.onStrandWarning(state, alarmOilCost) and charges
// only what this function returns. First warning of the sol: returns 0 and
// logs "BRAM WAS ALREADY AWAKE". Later warnings the same sol: returns the
// full alarm cost (default 2 oil). Per-sol counters reset in crew.update
// on sol change and here in onSolChange. Emits 'crew' on the free save.
// A strand warning is the moment oil hits 0 while drifting, or the fog
// drift monitor raises a warning — whoever raises it must go through this
// function, otherwise the trait cannot do its job.
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.bram = BOB.bram || {};

  var DEFAULT_ALARM_OIL = 2; // oil the drift alarm costs without Bram

  function init(state) {
    var b = BOB.crew ? BOB.crew.member(state, 'bram') : null;
    if (b) { b.warningsThisSol = 0; b.freeWarningsUsed = 0; }
  }

  function onSolChange(state) {
    var b = BOB.crew ? BOB.crew.member(state, 'bram') : null;
    if (b) {
      b.warningsThisSol = 0;
      b.freeWarningsUsed = 0;
      b.active = false;
    }
  }

  // The one entry point for a strand warning. Returns the oil to charge
  // (0 for the first warning of the sol, alarmOilCost afterwards) and
  // updates state + log + event. Callers must use the return value.
  function onStrandWarning(state, alarmOilCost) {
    var cost = typeof alarmOilCost === 'number' ? alarmOilCost : DEFAULT_ALARM_OIL;
    var b = BOB.crew ? BOB.crew.member(state, 'bram') : null;
    if (!b) return cost;
    b.warningsThisSol += 1;
    if (b.freeWarningsUsed === 0) {
      b.freeWarningsUsed = 1;
      b.active = true;
      BOB.crew.log(state, 'BRAM: "I was already awake. No alarm oil spent." (first strand warning free)');
      BOB.crew.emit('crew', { member: 'Bram Okonkwo', trait: 'Light Sleeper', free: true });
      return 0;
    }
    BOB.crew.log(state, 'BRAM: "Again? The alarm drinks oil." (-' + cost + ' oil, warning ' + b.warningsThisSol + ' this sol)');
    BOB.crew.emit('crew', { member: 'Bram Okonkwo', trait: 'Light Sleeper', free: false, cost: cost });
    return cost;
  }

  // update(dt, state): Bram's active flag is momentary — it lights up when
  // he saves a warning and fades once the warning is handled. Nothing to
  // drain per tick; the work happens in onStrandWarning.
  function update(dt, state) {
    void dt;
    void state;
  }

  // How many free warnings remain this sol (0 or 1) — for the crew panel.
  function freeRemaining(state) {
    var b = BOB.crew ? BOB.crew.member(state, 'bram') : null;
    if (!b) return 0;
    return b.freeWarningsUsed === 0 ? 1 : 0;
  }

  BOB.bram.init = init;
  BOB.bram.update = update;
  BOB.bram.onSolChange = onSolChange;
  BOB.bram.onStrandWarning = onStrandWarning;
  BOB.bram.freeRemaining = freeRemaining;
  BOB.bram.DEFAULT_ALARM_OIL = DEFAULT_ALARM_OIL;
})();
