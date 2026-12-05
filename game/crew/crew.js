// crew.js — the three crew members and their traits (state + wiring).
// State shape (ARCHITECTURE.md, verbatim field name): state.crew is an
// array of three members, each { id, name, trait, active }. "active" means
// the trait is switched on right now (its condition holds this tick), not
// that the member exists. The per-trait rules live in ileen.js / bram.js /
// yuki.js; this file only owns the roster, the init, and the per-tick
// update(dt, state) the main loop calls. It never calls another logic
// module: trait modules read state and write their own member's flags.
// Communication outward is the 'crew' event (member name + trait) and the
// discovery log lines in state.log.
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.crew = BOB.crew || {};

  var ROSTER = [
    { id: 'ileen', name: 'Ileen Voss', trait: 'Fears the Dark', short: 'ILEEN — FEARS THE DARK' },
    { id: 'bram', name: 'Bram Okonkwo', trait: 'Light Sleeper', short: 'BRAM — LIGHT SLEEPER' },
    { id: 'yuki', name: 'Yuki Tan', trait: 'Night Owl', short: 'YUKI — NIGHT OWL' }
  ];

  function init(state) {
    state.crew = ROSTER.map(function (m) {
      return {
        id: m.id,
        name: m.name,
        trait: m.trait,
        short: m.short,
        active: false,
        // Per-trait bookkeeping, owned by the trait module that uses it.
        fearActive: false, // ileen: currently afraid (fog >= 4, no lit beacon)
        extraOilSpent: 0, // ileen: total extra oil her fear has cost
        freeWarningsUsed: 0, // bram: free strand warnings used this sol
        warningsThisSol: 0, // bram: strand warnings seen this sol
        nightScans: 0 // yuki: night scans with the enlarged radius
      };
    });
    state._crewSol = state.sol || 1;
    if (BOB.ileen && BOB.ileen.init) BOB.ileen.init(state);
    if (BOB.bram && BOB.bram.init) BOB.bram.init(state);
    if (BOB.yuki && BOB.yuki.init) BOB.yuki.init(state);
    return state.crew;
  }

  function member(state, id) {
    var list = state.crew || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  // Per-tick hook from the main loop. Resets per-sol counters on sol change,
  // then lets each trait module recompute its own active flag from state.
  function update(dt, state) {
    if (!state.crew) return;
    var sol = state.sol || 1;
    if (state._crewSol !== sol) {
      state._crewSol = sol;
      state.crew.forEach(function (m) {
        m.warningsThisSol = 0;
        m.freeWarningsUsed = 0;
      });
      if (BOB.bram && BOB.bram.onSolChange) BOB.bram.onSolChange(state);
      if (BOB.yuki && BOB.yuki.onSolChange) BOB.yuki.onSolChange(state);
    }
    if (BOB.ileen && BOB.ileen.update) BOB.ileen.update(dt, state);
    if (BOB.bram && BOB.bram.update) BOB.bram.update(dt, state);
    if (BOB.yuki && BOB.yuki.update) BOB.yuki.update(dt, state);
  }

  // One-line summary for the crew panel header, e.g. "CREW 3 — 2 TRAITS LIVE".
  function summary(state) {
    var live = 0;
    (state.crew || []).forEach(function (m) { if (m.active) live += 1; });
    return 'CREW ' + (state.crew || []).length + ' — ' + live + ' TRAIT' + (live === 1 ? '' : 'S') + ' LIVE';
  }

  function log(state, line) {
    if (!state.log) state.log = [];
    state.log.push(line);
    if (state.log.length > 40) state.log.shift();
  }

  function emit(name, payload) {
    if (BOB.events && BOB.events.emit) BOB.events.emit(name, payload);
  }

  BOB.crew.init = init;
  BOB.crew.update = update;
  BOB.crew.member = member;
  BOB.crew.summary = summary;
  BOB.crew.log = log;
  BOB.crew.emit = emit;
  BOB.crew.ROSTER = ROSTER.map(function (m) { return m.id; });
})();
