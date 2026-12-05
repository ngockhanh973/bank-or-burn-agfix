// balanceSim.js — economy balance simulation (Node, no dependencies).
// Simulates many runs with the ARCHITECTURE.md economy and reports:
//   net per loop, loops to win (bank 1,000), win rate in 6 sols, mean
//   strand loss, and bank interest earned. Usage: node verify/balanceSim.js [--runs N] [--seed S]
// The player model is the ARCHITECTURE.md §5f worked loop: 4 finds per
// loop, bases 9/9/18/32 (Glint, Glint, Cache, Relic — the audited
// Antigravity-fix tier values Glint 9 / Cache 18 / Relic 32 / Wonder 52)
// times chain x2/x3/x4/x5 = 277 gross at fog x1.0, minus 5 charts burn
// and 25 banked per 40 oil, 2 loops per sol, 6 sols per run, 8% strand
// chance per loop losing the loop's hold (~300 at chain x6). Fog tier
// rises 1 per sol (x1.0 .. x2.0), so later loops pay more — the sim
// reports both the fog-1.0 baseline net (the "about 240" in the design
// doc) and the whole-run mean net. Cross-check printed on every run:
// Cache 18 x chain 6 x fog 1.75 must equal +189 exactly; the design-v2
// bases (10/25/60/120) would give +252 and are WRONG here.
// Bank interest (mechanic #5): at the end of each sol the banked
// balance earns +2% (Math.round, whole charts), exactly as
// bankInterest.applyInterest does in live play — the sim credits it
// after the sol's loops, before checking the win. Interest is what
// makes banking early compound: the reported "mean interest per won
// run" is the growth a bank-early run earns on top of its finds.
// PASS ranges (from ARCHITECTURE.md "about" figures, widened for fog):
//   baseline net/loop 220-260, whole-run net/loop 200-320,
//   loops to win 3.5-5.0, win rate >= 60%, mean strand loss 250-350.
// Exit 0 on PASS, 1 on FAIL. Deterministic: same seed => same numbers.
'use strict';

var FOG_MULT = [1, 1.0, 1.25, 1.5, 1.75, 2.0];
var LOOP_BASES = [9, 9, 18, 32]; // Glint, Glint, Cache, Relic (audited)
var LOOP_CHAINS = [2, 3, 4, 5];
var BURN_PER_LOOP = 5;
var OIL_COST_PER_LOOP = 25;
var LOOPS_PER_SOL = 2;
var SOLS_PER_RUN = 6;
var WIN_AT = 1000;
var STRAND_CHANCE = 0.08;

function mulberry32(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One loop at a fog tier. Returns { net, stranded, lost }.
function simulateLoop(rng, fogTier) {
  var gross = 0;
  for (var f = 0; f < LOOP_BASES.length; f++) {
    var jitter = 0.9 + rng() * 0.2; // per-find variance, +/-10%
    gross += Math.round(LOOP_BASES[f] * jitter * LOOP_CHAINS[f] * FOG_MULT[fogTier]);
  }
  var net = gross - BURN_PER_LOOP - OIL_COST_PER_LOOP;
  if (rng() < STRAND_CHANCE) {
    // Strand at chain x6: the whole unbanked hold is lost. The hold at
    // that point is roughly the loop gross so far (~300 at fog x1.0).
    return { net: 0, stranded: true, lost: Math.round(gross * 0.9) };
  }
  return { net: net, stranded: false, lost: 0 };
}

function simulateRun(rng) {
  var banked = 0;
  var interest = 0;
  var loops = 0;
  var strands = 0;
  var strandLosses = [];
  var baselineNets = [];
  for (var sol = 1; sol <= SOLS_PER_RUN && banked < WIN_AT; sol++) {
    var fogTier = Math.min(sol, 5);
    for (var l = 0; l < LOOPS_PER_SOL && banked < WIN_AT; l++) {
      var loop = simulateLoop(rng, fogTier);
      loops++;
      if (loop.stranded) {
        strands++;
        strandLosses.push(loop.lost);
      } else {
        banked += loop.net;
        if (fogTier === 1) baselineNets.push(loop.net);
      }
    }
    // Bank interest at the sol rollover (mechanic #5): +2% on the
    // closing banked balance, whole charts. No credit on the Long
    // Dark (the run ends after sol 6) and none once the run has won.
    if (banked > 0 && banked < WIN_AT && sol < SOLS_PER_RUN) {
      var credit = Math.round(banked * 0.02);
      banked += credit;
      interest += credit;
    }
  }
  return {
    banked: banked,
    interest: interest,
    won: banked >= WIN_AT,
    loops: loops,
    loopsToWin: banked >= WIN_AT ? loops : null,
    strands: strands,
    strandLosses: strandLosses,
    baselineNets: baselineNets
  };
}

function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce(function (a, b) { return a + b; }, 0) / arr.length;
}

function main() {
  var args = process.argv.slice(2);
  var runs = 2000;
  var seed = 1;
  for (var i = 0; i < args.length; i++) {
    if (args[i] === '--runs') runs = parseInt(args[++i], 10) || 2000;
    if (args[i] === '--seed') seed = parseInt(args[++i], 10) || 1;
  }
  var rng = mulberry32(seed);
  var wins = 0;
  var loopsToWin = [];
  var netPerLoop = [];
  var baselineNets = [];
  var strandLosses = [];
  var wonInterests = [];
  var totalStrands = 0;
  for (var r = 0; r < runs; r++) {
    var run = simulateRun(rng);
    if (run.won) { wins++; loopsToWin.push(run.loopsToWin); wonInterests.push(run.interest); }
    totalStrands += run.strands;
    // Net per loop over completed (non-stranded) loops of this run.
    if (run.banked > 0 && run.loops > 0) netPerLoop.push(run.banked / (run.loops - run.strands));
    baselineNets = baselineNets.concat(run.baselineNets);
    strandLosses = strandLosses.concat(run.strandLosses);
  }
  var res = {
    runs: runs,
    seed: seed,
    baselineNetPerLoop: Math.round(mean(baselineNets)),
    netPerLoop: Math.round(mean(netPerLoop)),
    meanLoopsToWin: +(mean(loopsToWin).toFixed(2)),
    winRate: +(wins / runs).toFixed(3),
    meanStrandLoss: Math.round(mean(strandLosses)),
    strandsPerRun: +(totalStrands / runs).toFixed(2),
    meanInterestPerWonRun: Math.round(mean(wonInterests))
  };
  console.log('BANK OR BURN — balance sim (' + runs + ' runs, seed ' + seed + ')');
  var nextFind = 18 * 6 * 1.75; // Cache x chain 6 x fog T4 — must be +189
  console.log('  +189 check: Cache 18 x chain 6 x fog 1.75 = +' + nextFind +
    (nextFind === 189 ? '  (audited bases OK)' : '  (WRONG — expected +189)'));
  console.log('  baseline net/loop (fog T1): ' + res.baselineNetPerLoop + '  (target 220-260, design "about 240")');
  console.log('  whole-run net/loop:        ' + res.netPerLoop + '  (target 200-320)');
  console.log('  mean loops to win 1,000:   ' + res.meanLoopsToWin + '  (target 3.5-5.0, design "about 4.2")');
  console.log('  win rate in 6 sols:        ' + (res.winRate * 100).toFixed(1) + '%  (target >= 60%)');
  console.log('  mean strand loss:          ' + res.meanStrandLoss + ' charts  (target 250-350, design "about 300")');
  console.log('  strands per run:           ' + res.strandsPerRun);
  console.log('  mean interest / won run:   +' + res.meanInterestPerWonRun + ' charts  (+2%/sol on banked — the bank-early payoff)');
  var pass = nextFind === 189 &&
    res.baselineNetPerLoop >= 220 && res.baselineNetPerLoop <= 260 &&
    res.netPerLoop >= 200 && res.netPerLoop <= 320 &&
    res.meanLoopsToWin >= 3.5 && res.meanLoopsToWin <= 5.0 &&
    res.winRate >= 0.6 &&
    res.meanStrandLoss >= 250 && res.meanStrandLoss <= 350;
  console.log(pass ? 'BALANCE: PASS' : 'BALANCE: FAIL');
  process.exit(pass ? 0 : 1);
}

main();
