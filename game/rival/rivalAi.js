// rivalAi.js — how the three rivals advance each sol.
// The sim is the same economy the player lives in (ARCHITECTURE.md §5f):
// one loop is 4 finds, bases 9/9/18/32 (Glint, Glint, Cache, Relic —
// the audited Antigravity-fix tier values 9/18/32/52) times chain
// x2/x3/x4/x5 = 277 gross at fog x1.0, minus 1-3 charts burn per jump
// and 25 banked per 40 oil. Net per loop is ~247 at fog tier 1 (the
// design "about 240") and rises with the fog tier. Cross-check: a Cache
// at chain x6 in fog tier 4 pays 18 x 6 x 1.75 = +189 exactly — the
// +189 on the thesis shot. The design-v2 bases (10/25/60/120) would
// give +252 and are WRONG for this repo; they are not used anywhere.
// A rival completes about 0.6 productive loops per sol: like the player
// in the canonical debrief timeline (~240 banked per sol, 1,299 over 6
// sols — 1,234 finds + 65 interest), the rest of a rival's sol goes to
// travel, scouting and refits. Rivals earn no interest themselves.
// That pace factor is what keeps rival totals on the same scale as the
// player's 1,000-chart win — without it a rival doing 2 full loops per
// sol would bank ~4,000 and the race would be meaningless. Each rival
// has a skill multiplier (rivalNames) and an 8% strand chance per sol
// that wipes that sol's unbanked hold (~300 charts, same as the player).
// The RNG is seeded from run seed + sol (mulberry32), so the same seed
// always produces the same rival totals. Nothing here hard-codes a
// banked total: totals are the sum of simulated sols, so the debrief
// board and the forecast gap line always show numbers the sim earned.
// Skill tuning lives in rivalNames.js: skills 0.80 / 0.61 / 0.46 make the
// EXPECTED banked at sol 4 land on the thesis shot (512 / 388 / 291).
// update() runs once per tick and fires exactly once when the sol number
// on state changes; advanceSol() is the testable core.
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.rivalAi = BOB.rivalAi || {};

  // ARCHITECTURE.md economy constants (same numbers the player uses).
  // Audited tier bases (ARCHITECTURE.md): Glint 9, Cache 18, Relic 32,
  // Wonder 52. A typical loop is Glint, Glint, Cache, Relic.
  var LOOP_BASES = [9, 9, 18, 32]; // find bases across one loop
  var LOOP_CHAINS = [2, 3, 4, 5]; // chain multipliers across one loop
  var FOG_MULT = [1, 1.0, 1.25, 1.5, 1.75, 2.0]; // index by fog tier 1..5
  var LOOPS_PER_SOL = 1; // one simulated loop per rival per sol
  var PACE = 0.6; // productive share of a sol (travel/scout/refit eats rest)
  var BURN_PER_LOOP = 5; // 1+2+2 charts across the jumps of one loop
  var OIL_COST_PER_LOOP = 25; // 25 banked buys 40 oil, ~one loop of thrust
  var STRAND_CHANCE = 0.08;
  var STRAND_HOLD = 300; // charts lost when a rival strands at chain x6

  // Small deterministic RNG (mulberry32). Seeded from run seed + sol so
  // the same seed always produces the same rival totals on every machine.
  function rngFor(seed, sol) {
    var s = (seed >>> 0) * 2654435761 + sol * 40503 + 97;
    s = s >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The live bus is BOB.core.events (events.js); BOB.events was never
  // defined (see telemetryRecorder's note). Try the core bus first.
  function emit(name, payload) {
    var bus = (BOB.core && BOB.core.events) || BOB.events;
    if (bus && bus.emit) bus.emit(name, payload);
  }

  // One simulated loop for one rival. Returns { net, stranded, chain }.
  // chain is the best chain reached this loop (2..6), used for bestChain.
  // Per-find jitter (+/-10% on each base) is the only randomness in the
  // gross; the 277 figure is the ARCHITECTURE.md worked loop with the
  // audited bases (9x2 + 9x3 + 18x4 + 32x5).
  function simulateLoop(rng, skill, fogTier) {
    var gross = 0;
    var chain = 1;
    for (var f = 0; f < LOOP_BASES.length; f++) {
      var jitter = 0.9 + rng() * 0.2;
      gross += Math.round(LOOP_BASES[f] * jitter * LOOP_CHAINS[f] * FOG_MULT[fogTier]);
      chain = LOOP_CHAINS[f] + 1;
      if (chain > 8) chain = 8;
    }
    var net = Math.round((gross - BURN_PER_LOOP - OIL_COST_PER_LOOP) * PACE * skill);
    if (net < 0) net = 0;
    var stranded = rng() < STRAND_CHANCE;
    if (stranded) {
      // Strand wipes the unbanked hold: this sol banks nothing and the
      // rival loses roughly one loop of progress, same as the player.
      return { net: 0, stranded: true, lost: STRAND_HOLD, chain: chain };
    }
    return { net: net, stranded: false, lost: 0, chain: chain };
  }

  // Systems a rival can take (Fix 1): names the sim knows (the graph
  // when it is built, else the systems catalog) that the star chart can
  // actually show (state.systems when set, else the chart's default
  // 24). Names are compared canonicalised ('Sablelight Verge' ==
  // 'Sablelight'), so a claim always lands on a dot the player can see.
  // Home (Brinegate) is never taken — it is the run's starting beacon —
  // and taken sites are excluded. Returns a canonical site name, or
  // null when nothing is claimable.
  function pickClaimSite(state, leader) {
    var src = null;
    if (state.graph && Array.isArray(state.graph.systems) && state.graph.systems.length) src = state.graph.systems;
    else if (BOB.systemsCatalog && Array.isArray(BOB.systemsCatalog.list)) src = BOB.systemsCatalog.list;
    else if (Array.isArray(state.systems)) src = state.systems;
    if (!src) return null;
    var chart = null;
    if (Array.isArray(state.systems) && state.systems.length) chart = state.systems;
    else if (BOB.ui && BOB.ui.starChartUi && Array.isArray(BOB.ui.starChartUi.DEFAULT_SYSTEMS)) chart = BOB.ui.starChartUi.DEFAULT_SYSTEMS;
    var canon = (BOB.rivalState && BOB.rivalState.canonName) ||
      function (n) { return String(n == null ? '' : n).replace(/ (Verge|Haven)$/, ''); };
    var taken = state.takenSites || {};
    var chartKeys = {};
    var c, i;
    if (chart) {
      for (c = 0; c < chart.length; c++) chartKeys[canon(chart[c].name)] = true;
    }
    var pool = [];
    for (i = 0; i < src.length; i++) {
      var key = canon(src[i].name);
      if (!key || key === 'Brinegate') continue;
      if (taken[key]) continue;
      if (chart && !chartKeys[key]) continue;
      if (pool.indexOf(key) < 0) pool.push(key);
    }
    if (!pool.length) return null;
    // Own RNG stream — seed + sol + leader index — so the claim never
    // disturbs the banking stream the totals are tuned on.
    var li = 0;
    var list = state.rivals || [];
    for (var r = 0; r < list.length; r++) {
      if (list[r].id === leader.id) li = r;
    }
    var rng = rngFor(state.seed || 1, (state.sol || 1) * 1000 + 13 + li * 7);
    return pool[Math.floor(rng() * pool.length)];
  }

  // Advance every rival through one sol. Fog tier for the sol comes from
  // state.fogTier (1..5); if state has none yet, tier = min(sol, 5).
  // Called once per sol transition, from exactly one choke point per
  // path: solClock.advanceSol (normal rollover + the decision-screen
  // T skip, which goes through the same function) or timeSkip.execute
  // (the docked skip button, which advances the sol itself). The
  // _rivalSimSol guard makes a second call for the same sol a no-op, so
  // no path can ever double-advance the sim. state.sol here is already
  // the NEW sol, and state.fogTier the NEW tier — the RNG seed and the
  // fog multiplier both read the sol being entered, never the old one.
  // Fix 1: after the banking, the leader also claims one site
  // (pickClaimSite) and a gap-sign flip to a rival lead is logged.
  function advanceSol(state) {
    if (!state.rivals || !state.rivals.length) return [];
    var sol = state.sol || 1;
    if (state._rivalSimSol === sol) return [];
    state._rivalSimSol = sol;
    // Gap before this sol's banking, for the overtake flip (Fix 1b): a
    // rival bank that moves the gap from >= 0 to < 0 gets its own line.
    var gapBefore = BOB.rivalState.playerGap ? BOB.rivalState.playerGap(state).gap : null;
    var fogTier = state.fogTier || Math.min(state.sol || 1, 5);
    if (fogTier < 1) fogTier = 1;
    if (fogTier > 5) fogTier = 5;
    var rng = rngFor(state.seed || 1, state.sol || 1);
    var report = [];
    state.rivals.forEach(function (rival) {
      var solNet = 0;
      var stranded = false;
      var lost = 0;
      var bestChain = rival.bestChain || 1;
      for (var l = 0; l < LOOPS_PER_SOL; l++) {
        var loop = simulateLoop(rng, rival.skill || 1, fogTier);
        if (loop.stranded) {
          stranded = true;
          lost += loop.lost;
          BOB.rivalState.recordStrand(state, rival.id, loop.lost);
        } else {
          solNet += loop.net;
        }
        if (loop.chain > bestChain) bestChain = loop.chain;
      }
      if (solNet > 0) BOB.rivalState.addBanked(state, rival.id, solNet, bestChain);
      report.push({ id: rival.id, name: rival.name, gained: solNet, stranded: stranded, lost: lost, total: rival.banked });
    });
    // Leader-first order + state.rivalGap / state.rivalLeader, so the
    // board and the forecast gap always read the sim's true leader.
    if (BOB.rivalState.refreshDerived) BOB.rivalState.refreshDerived(state);
    // (b) OVERTAKE: a rival bank that flips the gap from the player
    // leading (or tied) to a rival leading gets its own log line — the
    // forecast panel already reads the gap live, but the flip itself is
    // the moment the player must notice.
    if (gapBefore !== null && gapBefore !== undefined && BOB.rivalState.playerGap) {
      var gapAfter = BOB.rivalState.playerGap(state).gap;
      if (gapBefore >= 0 && gapAfter < 0 && state.rivalLeader) {
        var lead = state.rivalLeader;
        if (Array.isArray(state.log)) {
          state.log.push('S' + sol + ' ' + String(lead.name).toUpperCase() + ' BANKED +' +
            (lead.lastGain || 0) + ' — NOW LEADS BY ' + (-gapAfter) + '.');
        }
        emit('rival', { name: lead.name, total: lead.banked, gained: lead.lastGain || 0, overtook: true, leadsBy: -gapAfter });
      }
    }
    // (a) RIVAL TAKES A SITE: the leader after this sol's banking
    // claims one unclaimed chart-visible system. Only a leader who
    // actually banked this sol takes ground — a stranded leader takes
    // nothing. The claim lands in state.takenSites (rivalState), the
    // star chart dims the site, the route planner flags any route to
    // it, and the log carries the line. The pick is a seeded draw on
    // its own RNG stream, so the banked-totals stream is untouched.
    var leader = state.rivalLeader;
    if (leader && (leader.lastGain || 0) > 0 && BOB.rivalState.claimSite) {
      var site = pickClaimSite(state, leader);
      if (site) {
        var entry = BOB.rivalState.claimSite(state, leader.id, site, sol);
        if (entry) {
          if (Array.isArray(state.log)) {
            state.log.push('S' + sol + ' ' + String(leader.name).toUpperCase() + ' TOOK ' +
              site.toUpperCase() + ' — REROUTE.');
          }
          // The live routes are the frozen trio (makeRoutes) — the
          // planner's update() is not wired into the loop — so flag
          // them here at claim time; buildRoutes flags its own output
          // the same way for any caller that does run the planner.
          if (BOB.burn && BOB.burn.routePlanner && BOB.burn.routePlanner.markTakenRoutes) {
            BOB.burn.routePlanner.markTakenRoutes(state);
          }
        }
      }
    }
    return report;
  }

  function init(state) {
    state._rivalLastSol = state.sol || 1;
    // The sim is current through the sol the run starts on: no advance
    // is owed for sol 1, the first advance happens on the 1 -> 2 change.
    state._rivalSimSol = state.sol || 1;
  }

  // Main-loop hook: update(dt, state). Fires once per sol change.
  // Not wired into the main loop today (solClock.advanceSol is the hook);
  // kept as a safe fallback for any caller that does poll it: it only
  // resets per-sol counters when an advance is actually due, so a second
  // call after solClock already advanced is a no-op, never a wipe.
  function update(dt, state) {
    if (!state.rivals) return;
    var sol = state.sol || 1;
    if (state._rivalLastSol === undefined) state._rivalLastSol = sol;
    if (sol !== state._rivalLastSol && state._rivalSimSol !== sol) {
      state._rivalLastSol = sol;
      BOB.rivalState.newSol(state);
      advanceSol(state);
    } else {
      state._rivalLastSol = sol;
    }
  }

  // Expected net per sol for a rival of the given skill at the given fog
  // tier (no randomness, no strand): the same formula simulateLoop uses,
  // for the forecast line and for balanceSim to cross-check against.
  function expectedNetPerLoop(skill, fogTier) {
    var gross = 0;
    for (var f = 0; f < LOOP_BASES.length; f++) gross += LOOP_BASES[f] * LOOP_CHAINS[f];
    gross *= FOG_MULT[fogTier];
    return Math.round((gross - BURN_PER_LOOP - OIL_COST_PER_LOOP) * PACE * skill);
  }

  BOB.rivalAi.init = init;
  BOB.rivalAi.update = update;
  BOB.rivalAi.advanceSol = advanceSol;
  BOB.rivalAi.simulateLoop = simulateLoop;
  BOB.rivalAi.expectedNetPerLoop = expectedNetPerLoop;
  BOB.rivalAi.LOOPS_PER_SOL = LOOPS_PER_SOL;
  BOB.rivalAi.PACE = PACE;
  BOB.rivalAi.STRAND_CHANCE = STRAND_CHANCE;
})();
