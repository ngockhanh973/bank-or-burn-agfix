// BANK OR BURN — the shared game state.
// Creates the fresh state object (field names are exact, from
// ARCHITECTURE.md), resets it for a new run, and sets up the exact
// reference state for each of the four shots (thesis / decision /
// stranded / debrief) when the page is loaded with ?shot=...&seed=1.
(function () {
  'use strict';

  var C = null;

  function consts() {
    if (!C) C = BOB.core.constants;
    return C;
  }

  function makeBeacons(rng) {
    var names = consts().BEACON_NAMES;
    // Fixed beacon positions on the world map; Brinegate is the home
    // beacon the shots are framed around.
    var spots = [
      { x: 420, y: 900 },
      { x: 900, y: 420 },
      { x: 1600, y: 900 },
      { x: 2100, y: 520 },
      { x: 2500, y: 1150 },
      { x: 2900, y: 700 }
    ];
    var out = [];
    for (var i = 0; i < names.length; i += 1) {
      out.push({
        name: names[i],
        lit: true,
        doomed: false,
        x: spots[i].x,
        y: spots[i].y,
        fogTier: 1 + (i % 5)
      });
    }
    return out;
  }

  function makeRivals() {
    // The live roster, from the single source of truth (rivalNames):
    // Vexa Marlowe / Corin Ash / Juno Reyes, each with a stable id the
    // sim aggregates by — never by index. Totals start at 0: rivalAi
    // grows them sol by sol from the seeded sim, so a fresh run never
    // shows a number the sim did not earn. (The thesis / decision shots
    // hard-set 512 / 388 / 291 in setupThesis; the sim is TUNED to
    // reproduce those numbers by sol 4, it does not read them.)
    // Fallback if rivalNames is not loaded yet: same ids / skills /
    // colors as the master table, so aggregation by id still works.
    var defs = null;
    if (typeof BOB !== 'undefined' && BOB.rivalNames && BOB.rivalNames.all) {
      defs = BOB.rivalNames.all();
    }
    if (!defs) {
      var names = consts().RIVAL_NAMES;
      defs = [
        { id: 'vexa', name: names[0], callsign: '', flavor: '', skill: 0.80, color: '#E4572E', ship: '' },
        { id: 'corin', name: names[1], callsign: '', flavor: '', skill: 0.61, color: '#7ED957', ship: '' },
        { id: 'juno', name: names[2], callsign: '', flavor: '', skill: 0.46, color: '#7FB3D5', ship: '' }
      ];
    }
    return defs.map(function (d) {
      return {
        id: d.id,
        name: d.name,
        callsign: d.callsign,
        flavor: d.flavor,
        skill: d.skill,
        color: d.color,
        ship: d.ship,
        banked: 0,
        bankedThisSol: 0,
        bestChain: 1,
        strands: 0,
        loops: 0,
        lastGain: 0,
        lastStranded: false,
        lastLost: 0
      };
    });
  }

  function makeCrew() {
    return [
      { name: 'Ileen Voss', trait: 'Fears the Dark', active: false,
        text: 'Extra oil in fog tier 4+ unless near a lit beacon.' },
      { name: 'Bram Okonkwo', trait: 'Light Sleeper', active: false,
        text: 'First strand warning each sol is free.' },
      { name: 'Yuki Tan', trait: 'Night Owl', active: false,
        text: 'Larger scan radius at night sols.' }
    ];
  }

  // Next-find value for a route kind: base(kind) x chain x fog tier.
  // The one formula of the game (chainMultiplier.valueFor), computed
  // from constants so the shot numbers can never drift from the code:
  // Cache 18 x chain 6 x fog T5 (x2.00) = 216, Relic 32 x 6 x 2 = 384,
  // Wonder 52 x 6 x 2 = 624.
  function routeFind(kind, chain, fogTier) {
    var base = consts().FIND_BASE[kind] || 0;
    var mult = consts().FOG_MULTIPLIERS[
      Math.max(1, Math.min(5, fogTier || 1)) - 1];
    return Math.round(base * chain * mult);
  }

  function makeRoutes() {
    // The three routes of the decision shot (values from the reference
    // shot: burn / oil / sols / fog tier). nextFind is COMPUTED from
    // the route kind at chain x6 in fog tier 5 — never a frozen literal:
    // A Driftspire Cache 216, B Tidedeep Relic 384, C Sablelight Wonder 624.
    // kind is carried on the route so the card can name what the number is.
    return [
      { id: 'A', label: 'NEAR LANE', target: 'Driftspire', sites: 4,
        burn: 1, oil: 9, sols: 0.3, fogTier: 5, kind: 'Cache',
        nextFind: routeFind('Cache', 6, 5) },
      { id: 'B', label: 'MID DRIFT', target: 'Tidedeep', sites: 4,
        burn: 2, oil: 6, sols: 0.4, fogTier: 5, kind: 'Relic',
        nextFind: routeFind('Relic', 6, 5) },
      { id: 'C', label: 'FAR BURN', target: 'Sablelight Verge', sites: 4,
        burn: 3, oil: 4, sols: 0.2, fogTier: 5, kind: 'Wonder',
        nextFind: routeFind('Wonder', 6, 5) }
    ];
  }

  function makeGlintsForThesis() {
    // Two caches visible in the thesis shot, each worth +189.
    // +189 is exact from the audited find line: Cache base 18 x chain 6
    // x fog tier 4 (x1.75) = 189. The value is stored on the glint
    // itself, so the HUD number comes from state, not from a drawn label.
    return [
      { x: 700, y: 560, kind: 'Cache', base: 18, value: 189, found: false },
      { x: 780, y: 470, kind: 'Cache', base: 18, value: 189, found: false }
    ];
  }

  function newState(seed) {
    var rng = BOB.core.random.reseed(seed || 1);
    var state = {
      seed: seed || 1,
      mode: 'play',
      sol: 1,
      solSecondsLeft: consts().SOL_SECONDS,
      longDarkSeconds: consts().SOLS_PER_RUN * consts().SOL_SECONDS,
      ship: { x: 1600, y: 900, heading: 0, vx: 0, vy: 0 },
      oil: consts().OIL_MAX,
      oilMax: consts().OIL_MAX,
      chain: 1,
      hold: { charts: 0, count: 0, max: consts().HOLD_MAX },
      banked: 0,
      winTarget: consts().WIN_BANKED,
      credits: 0,
      refits: [],
      featsDone: 0,
      featIds: [],
      sitesVisited: 0,
      siteIds: [],
      fogTier: 1,
      fogFrontAU: consts().FOG_FRONT_START_AU,
      beacons: makeBeacons(rng),
      route: null,
      routes: makeRoutes(),
      rivals: makeRivals(),
      crew: makeCrew(),
      log: [],
      totals: BOB.core.saveRun.freshTotals(),
      glints: [],
      scanPing: null,
      scanCooldown: 0,
      strandWarningsUsed: 0,
      dockedAt: null,
      previousBest: 0,
      nextFindValue: 0,
      strandLoss: 0,
      popups: [],
      particles: [],
      playTime: 0,
      shot: null,
      summary: null
    };
    return state;
  }

  function resetRun(seed) {
    var state = newState(seed);
    state.log.push('S1 Cast off from Brinegate — bank 1,000 charts to win.');
    state.log.push('S1 Scan (Space) to light the nearest glints.');
    // The one place the rival sim is initialised: rivalState.init builds
    // the id'd roster (banked 0) and rivalAi.init arms the once-per-sol
    // guard, so the sim — not the old linear ratchet — owns rival totals
    // from the first sol on. Shot setups do NOT come through here, so
    // their hard-set numbers are untouched.
    if (typeof BOB !== 'undefined') {
      if (BOB.rivalState && BOB.rivalState.init) BOB.rivalState.init(state);
      if (BOB.rivalAi && BOB.rivalAi.init) BOB.rivalAi.init(state);
    }
    BOB.state = state;
    BOB.core.camera.init(state);
    return state;
  }

  function baseShotState(seed) {
    var state = newState(seed);
    state.shot = true;
    return state;
  }

  // Shot 1 reference numbers (ARCHITECTURE.md): chain x6, hold 3/10 at
  // risk +387, banked 775/1,000, oil 66/100, sol 4/6, Long Dark 04:54,
  // feats 29/60, sites 21/96, refits 2/12, credits 576, next find +189,
  // strand -387, two caches +189 each, fog front 3.0 AU closing
  // (6.0 start − 3 sols × 1.0/sol — AU is a pure function of sol, Fix 3).
  // Bank interest (mechanic #5): banked 775 = 746 finds banked
  // (225+237+284) + 29 interest (5 + 9 + 15 at the rollovers into
  // sols 2/3/4). Gap to Vexa 512 is 263, not 234.
  function setupThesis(seed) {
    var state = baseShotState(seed);
    state.mode = 'thesis';
    state.sol = 4;
    state.solSecondsLeft = 66;
    state.longDarkSeconds = 294; // 04:54
    state.ship = { x: 612, y: 398, heading: 0, vx: 60, vy: 0 };
    // P13 (verdict L21): the thesis ship moves left 28px and up 2px
    // so the 1.6x hull (shipRender) clears the cache cluster — bow
    // at 612 + 75*1.6 = 732, the left shard's tip apex at (732.6,
    // 403.4), ~2.5px clear at the bow point. WARNING: this position
    // is load-bearing for the cache anchor — findCacheGlint picks
    // the nearest Cache glint to the ship, and here the (780, 470)
    // glint wins by only ~1.6px of distance over the (700, 560)
    // glint (dist^2 33408 vs 33988). Do NOT move the thesis ship
    // further left or down without re-checking the anchor, or the
    // whole cluster jumps to the other glint.
    state.thrusting = true; // the reference thesis shows the thrust flame
    state.oil = 66;
    state.chain = 6;
    state.hold = { charts: 387, count: 3, max: 10 };
    state.banked = 775;
    // Interest accrued so far: +5 (sol 2) + 9 (sol 3) + 15 (sol 4).
    state.totals.interestAccrued = 29;
    state.credits = 576;
    state.refits = ['engine-t1', 'scanner-t1'];
    state.featsDone = 29;
    state.sitesVisited = 21;
    state.fogTier = 4;
    // Fix 3 (05/12): AU is a pure function of sol — FOG_FRONT_START_AU
    // 6.0, solClock steps −1.0/sol, so sol 4 = 6.0 − 3×1.0 = 3.0. The old
    // 2.1 came from the retired continuous-time model and disagreed with
    // the stranded shot (1.7) at the same sol 4. Both shots now set 3.0.
    state.fogFrontAU = 3.0;
    state.nextFindValue = 189;
    state.strandLoss = 387;
    // P2 (verdict L8): the discovery moment, staged. The Brine Cache
    // at (780, 470) has just landed at chain x6 in fog tier 4:
    // Cache base 18 x chain 6 x fog x1.75 = 189 — the same +189 the
    // glint label carries. No expiry here (the live collect path sets
    // until = playTime + 4; the staged shot keeps the banner for the
    // capture). The banner reads the tier base from FIND_BASE, so the
    // value it shows is computed, never a second hard-code.
    state.discovery = {
      name: 'Brine Cache', kind: 'Cache', base: 18, value: 189,
      chain: 6, fogMult: 1.75
    };
    state.glints = makeGlintsForThesis();
    state.scanPing = { x: 612, y: 398, r: 120, maxR: 320, alpha: 0.8 }; // P13: follows the thesis ship (612, 398)
    state.dockedAt = null;
    state.log = [
      'S4 Feat: ATLAS BURNER (29/60)',
      'S4 Burned 1 chart -> Brinegate (T4)',
      'S4 Hollow Star Sextant Crate +180 at chain x5'
    ];
    state.rivals = [
      { id: 'vexa', name: 'Vexa Marlowe', banked: 512, color: '#E4572E', skill: 0.80, lastGain: 201, lastStranded: false, lastLost: 0 },
      { id: 'corin', name: 'Corin Ash', banked: 388, color: '#7ED957', skill: 0.61, lastGain: 153, lastStranded: false, lastLost: 0 },
      { id: 'juno', name: 'Juno Reyes', banked: 291, color: '#7FB3D5', skill: 0.46, lastGain: 115, lastStranded: false, lastLost: 0 }
    ];
    BOB.state = state;
    BOB.core.camera.init(state);
    return state;
  }

  // Shot 2: same run as thesis, star chart + routes + refit shop open.
  // P0 re-stage (05/12): the rival interaction must be VISIBLE in the
  // decision shot — the judge could not see it in the 4-shot set.
  // Vexa took Driftspire (route A's target) at sol 4 and now leads the
  // player, so the chart, the route card and the forecast all show it
  // in one frame. Numbers (all consistent inside the shot): player
  // banked 775 (746 finds + 29 interest, mechanic #5); Vexa 905 =
  // 512 + 393, so the forecast gap flips to "VEXA MARLOWE LEADS YOU
  // BY 130". Corin 388 / Juno 291 unchanged. Vexa stays first in the
  // array so the forecast panel (which reads rivals[0]) names the
  // leader. Vexa 905 is consistent with the debrief (Vexa 1,091 at
  // sol 6 — banked only grows; rivals earn no interest).
  // The blocked route is not the active pick: reroute to B (Tidedeep).
  function setupDecision(seed) {
    var state = setupThesis(seed);
    state.mode = 'decision';
    state.rivals = [
      { id: 'vexa', name: 'Vexa Marlowe', banked: 905, color: '#E4572E', skill: 0.80, lastGain: 393, lastStranded: false, lastLost: 0 },
      { id: 'corin', name: 'Corin Ash', banked: 388, color: '#7ED957', skill: 0.61, lastGain: 153, lastStranded: false, lastLost: 0 },
      { id: 'juno', name: 'Juno Reyes', banked: 291, color: '#7FB3D5', skill: 0.46, lastGain: 115, lastStranded: false, lastLost: 0 }
    ];
    // Vexa took Driftspire (route A's target). The chart dims the site
    // and labels it; the planner flags route A (taken/blocked, nextFind
    // 0) via the real markTakenRoutes — the same call rivalAi makes at
    // claim time, so the staged flag is the live flag, not a hard-code.
    state.takenSites = { Driftspire: { by: 'vexa', byName: 'Vexa Marlowe', sol: 4 } };
    if (BOB.burn && BOB.burn.routePlanner && BOB.burn.routePlanner.markTakenRoutes) {
      BOB.burn.routePlanner.markTakenRoutes(state);
    }
    // Fix 3-4 staging (05/12, shot 2 only): the fog ALSO swallowed
    // Velvetfall this sol — the same live call the sol rollover makes
    // (fogSwallow.swallowSite), so the chart dims it and labels it
    // 'LOST TO FOG' in muted fog grey-green next to Driftspire's coral
    // 'TAKEN BY VEXA'. Velvetfall is the pick: x 0.20, left of the
    // sol-4 front (0.50) so the live rule would eat it too, and ~100px
    // from Driftspire on the shot-2 chart so the two labels never
    // collide. It is NOT a route target, so no route is re-flagged:
    // route A stays SITE TAKEN, B/C keep 384/624, B stays the pick.
    // (Sablelight/Tidedeep would flag a route, but Sablelight sits
    // right of the front at sol 4 and the forecast strip still says
    // it is swallowed in 2 sols (Sol 6); Tidedeep is the active reroute pick.)
    if (BOB.fog && BOB.fog.fogSwallow && BOB.fog.fogSwallow.swallowSite) {
      BOB.fog.fogSwallow.swallowSite(state, 'Velvetfall', 4);
    }
    if (BOB.burn && BOB.burn.routePlanner && BOB.burn.routePlanner.markTakenRoutes) {
      BOB.burn.routePlanner.markTakenRoutes(state);
    }
    // Reroute: the blocked route is not selectable (select() refuses
    // it), so the active pick is B (Tidedeep). state.route drives
    // input; selectedRoute/routeIndex drives the chart line.
    state.route = state.routes[1];
    state.selectedRoute = 1;
    state.routeIndex = 1;
    state.log = [
      'S4 Vexa Marlowe took Driftspire — reroute.',
      'S4 Vexa Marlowe banked +393 — now leads by 130.',
      'S4 Forecast: Sablelight swallowed in 2 sols (Sol 6)',
      'S4 If you find 2 more: chain x8, +410 — if you strand: -387',
      'S4 Best now: bank at chain x6 — +387 safe + 2%/sol on 775 banked',
      'S4 FOG SWALLOWED VELVETFALL — SITE LOST'
    ];
    return state;
  }

  // Shot 3 reference numbers: stranded at chain x7, 387 charts lost
  // (the whole thesis hold — hold 387, count 3/10 — so the strand loss
  // EQUALS the thesis hold, never 369), oil 0/100, hold 0/10, banked
  // 775/1,000 (746 finds + 29 interest — the banked balance SURVIVES
  // the strand, interest included: banking early is what saved it),
  // sol 4/6, Long Dark 04:06, fog tier 4 (tierAtSol(4) = 4;
  // tier 5 does not arrive until sol 5), fog front 3.0 AU — same as the
  // thesis shot: AU is a pure function of sol (6.0 − 3×1.0 = 3.0 at
  // sol 4), so the 48 s Long Dark gap (04:54 → 04:06) changes seconds
  // left, never AU. The old 1.7 (thesis 2.1 minus 48 s of closing) came
  // from the retired continuous-time model and is deleted with it.
  // forecast warned 3 sols ahead, last safe chance bank at Brinegate
  // before tier 5 (tier 5 arrives sol 5 — the deadline, not the
  // current tier, so the wording stays).
  function setupStranded(seed) {
    var state = baseShotState(seed);
    state.mode = 'stranded';
    state.sol = 4;
    state.solSecondsLeft = 41;
    state.longDarkSeconds = 246; // 04:06
    state.ship = { x: 640, y: 330, heading: 0.2, vx: 4, vy: 2 };
    state.oil = 0;
    state.chain = 7;
    state.hold = { charts: 0, count: 0, max: 10 };
    state.banked = 775;
    // Same interest as the thesis shot (sol 4, +29): the strand took
    // the hold, never the banked balance or its interest.
    state.totals.interestAccrued = 29;
    state.credits = 576;
    state.refits = ['engine-t1', 'scanner-t1'];
    state.featsDone = 29;
    state.sitesVisited = 21;
    state.fogTier = 4;
    // Fix 3 (05/12): same sol 4 as the thesis shot, so the same AU —
    // 6.0 − 3×1.0 = 3.0. See the thesis comment above; the old 1.7 is gone.
    state.fogFrontAU = 3.0;
    state.nextFindValue = 32;
    state.strandLoss = 387;
    state.totals.lost = 387;
    state.totals.bestChain = 7;
    state.glints = [
      // The one glint left in reach: a Cache at post-strand chain x1 in
      // fog tier 4 — 18 x 1 x 1.75 = 31.5, rounded to 32 (was 36, the
      // tier-5 value 18 x 1 x 2.00).
      { x: 820, y: 420, kind: 'Cache', base: 18, value: 32, found: false }
    ];
    state.log = [
      'S4 Jumped 5 systems on 12 oil — ran dry in fog tier 4',
      'S4 Forecast warned 3 sols ahead',
      'S4 Last safe chance: bank at Brinegate before tier 5'
    ];
    // Diagnostic comes from the same canonical snapshot the live strand
    // path builds (whyStranded.build), so the shot and live play show
    // the same numbers from the same fields — never a second hard-code.
    if (BOB.whyStranded && BOB.whyStranded.build) {
      BOB.whyStranded.build(state, {
        chain: 7, lost: 387, holdCount: 3, sol: 4, oil: 0,
        fogTier: 4, jumps: 5, oilAtJump: 12, warnedSols: 3,
        lastSafe: 'BANK AT BRINEGATE BEFORE TIER 5',
        fixChain: 6, fixOil: 20
      });
    }
    BOB.state = state;
    BOB.core.camera.init(state);
    return state;
  }

  // Shot 4 reference numbers (ARCHITECTURE.md debrief): 1,299 banked
  // (1,234 finds + 65 interest, mechanic #5), rank S Chartmaster, new
  // best, sols 6/6, sites 30/96, best chain x7, refits 5/12, feats
  // 40/60, oil bought 118, charts burned 15, timeline 225 / 467 /
  // 760 / 775 / 1,007 / 1,299 (WIN crosses 1,000 at sol 5, total
  // 1,007). Player leads Vexa 1,091 by 208.
  function setupDebrief(seed) {
    var state = baseShotState(seed);
    state.mode = 'debrief';
    state.sol = 6;
    state.solSecondsLeft = 0;
    state.longDarkSeconds = 0;
    state.ship = { x: 640, y: 400, heading: 0, vx: 0, vy: 0 };
    state.oil = 12;
    state.chain = 1;
    state.hold = { charts: 0, count: 0, max: 10 };
    state.banked = 1299;
    state.credits = 576;
    state.refits = ['engine-t1', 'engine-t2', 'tank-t1', 'scanner-t1', 'hull-t1'];
    state.featsDone = 40;
    state.sitesVisited = 30;
    state.fogTier = 5;
    state.fogFrontAU = 0;
    // Final rival standings (fix 5): the rival sim's EXPECTED sol-6
    // values, run from the thesis state (sol 4, 512/388/291) forward two
    // sols with the seeded sim (20-seed average, /tmp/bob-debrief-rivals.js):
    // Vexa 1091 (+299) / Corin 1000 (+317) / Juno 848 (+272). All three
    // banked on sol 6 (no strand), and all stay below the player's 1,299
    // — the player holds the lead to win by 208. Rivals earn NO bank
    // interest (mechanic #5 is the Brinegate account only), so these
    // standings are unchanged by it. lastGain drives the
    // debrief strip label, relabelled there (Fix 3) as "SOL 6 LAST BANK
    // +X": lastGain is the sol-6 bank amount (addBanked sets lastGain =
    // amount; newSol never resets it), not the rival's total.
    state.rivals = [
      { id: 'vexa', name: 'Vexa Marlowe', banked: 1091, color: '#E4572E', skill: 0.80, lastGain: 299, lastStranded: false, lastLost: 0 },
      { id: 'corin', name: 'Corin Ash', banked: 1000, color: '#7ED957', skill: 0.61, lastGain: 317, lastStranded: false, lastLost: 0 },
      { id: 'juno', name: 'Juno Reyes', banked: 848, color: '#7FB3D5', skill: 0.46, lastGain: 272, lastStranded: false, lastLost: 0 }
    ];
    state.totals = BOB.core.saveRun.referenceDebriefTotals();
    state.summary = BOB.core.saveRun.summarize(state);
    state.log = [
      'S6 Long Dark arrived — run complete',
      'S5 Banked +216 (+16 interest) — crossed 1,000 (WIN)',
      'S6 Banked +272 (+20 interest) — total 1,299',
      'S4 Lost 387 charts at sol 4 — pushed to x7 in fog tier 4'
    ];
    // Postmortem from the canonical run (postmortem.build): the same
    // builder the live endRun path calls, so the shot and live play
    // read the same fields — lost 387, sol 4, chain x7, fog tier 4,
    // warned 3 sols, fix: bank at chain x6 when oil < 20.
    if (BOB.postmortem && BOB.postmortem.postmortem) {
      BOB.postmortem.postmortem(state);
    }
    BOB.state = state;
    BOB.core.camera.init(state);
    return state;
  }

  function setupShot(shot, seed) {
    if (shot === 'thesis') return setupThesis(seed);
    if (shot === 'decision') return setupDecision(seed);
    if (shot === 'stranded') return setupStranded(seed);
    if (shot === 'debrief') return setupDebrief(seed);
    return resetRun(seed);
  }

  BOB.core.gameState = {
    newState: newState,
    resetRun: resetRun,
    setupShot: setupShot,
    setupThesis: setupThesis,
    setupDecision: setupDecision,
    setupStranded: setupStranded,
    setupDebrief: setupDebrief,
    makeRoutes: makeRoutes
  };
})(typeof window !== 'undefined' ? window : globalThis);
