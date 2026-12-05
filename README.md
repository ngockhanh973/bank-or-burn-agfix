# BANK OR BURN

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ngockhanh973/bank-or-burn-agfix/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ngockhanh973/bank-or-burn-agfix/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Entered in [make.fun's best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

**Burn charts to fly, chain finds x8, bank 1,000 or lose it all.**
24 systems · 96 sites · 60 feats · 12 refits · 6 beacons · 6 sols.

You are the last chart-runner of the Fog-Shoal Nebula. The Long Dark is
swallowing the beacons, one fog tier per sol. Bank 1,000 charts before the
end of sol 6 to become Chartmaster — or lose everything unbanked to the fog.

## How to play

| Key | Action |
|-----|--------|
| W | Thrust (1 oil / second) |
| A / D | Turn |
| S | Brake |
| Space | Scan — lantern ping lights nearby glints |
| F | Dock at a beacon / bank the hold |
| M | Star chart + route planner + refit shop |
| 1 – 3 | Jump a route (burns 1 / 2 / 3 charts from the hold) |
| T | Time-skip to dawn (docked only; burns the rest of the sol) |
| O | Buy +40 oil for 25 credits (in the chart view) |
| P | Pause · R — new voyage |

One loop (~50 s): scan, thrust into a glint, chain up, decide — push for
one more find or fly back and bank. Jumping far burns charts out of your
unbanked hold. Stranding (oil 0, drifting) loses the whole hold.

## The numbers (all real from the code, see `game/core/constants.js`)

- Chain x1 → x8 (cap x8). Find value = base × chain × fog tier.
- Burn to jump: 1 chart near / 2 mid / 3 far.
- Oil: max 100, thrust 1/s. 25 credits buys 40 oil at a beacon.
- Fog tiers: x1.0 / x1.25 / x1.5 / x1.75 / x2.0. Fog advances 1 tier/sol.
- Find bases: Glint 9, Cache 18, Relic 32, Wonder 52 (audited numbers —
  +189 = Cache 18 × chain 6 × fog 1.75, exactly).
- Refits: 12 (4 lines × 3 tiers), prices 60 / 150 / 300.
- Feats: 60, each first completion pays 25 banked charts.
- Win: bank 1,000 charts. 6 sols × 2 minutes. Net per loop ≈ 240 banked;
  win in ≈ 4.2 loops. Stranding at chain x6 costs ≈ 300 charts.
- Next find in the thesis shot: **+189** — kept +189 everywhere it appears.

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080/
```

Or open `game/index.html` directly in a browser. Pure Canvas 2D, no
libraries, no build step. Deterministic from the seed.

## Capture the 4 shots

```sh
node serve.ts
# then in a headless browser at 1280x720:
#   http://localhost:8080/?shot=thesis&seed=1   -> screenshots/1-thesis.jpg
#   http://localhost:8080/?shot=decision&seed=1 -> screenshots/2-decision.jpg
#   http://localhost:8080/?shot=stranded&seed=1 -> screenshots/3-stranded.jpg
#   http://localhost:8080/?shot=debrief&seed=1  -> screenshots/4-debrief.jpg
```

Each screenshot must be ≤ 256 KiB. Shot states are exact (see
`ARCHITECTURE.md`): thesis chain x6 / hold +387 / banked 775 (746 finds +
29 interest) / oil 66 / sol 4 / Long Dark 04:54 / feats 29/60 / sites 21/96 /
refits 2/12 / credits 576; debrief 1,299 banked (1,234 finds + 65 interest),
timeline 225 / 467 / 760 / 775 / 1,007 / 1,299.

## Verify the numbers

```sh
node verify/numberSync.js
```

Checks every HUD number (chain, hold, banked, oil, sol, feats, sites,
refits, credits, +189, debrief timeline) against the code and prints
PASS/FAIL per number. The debrief timeline must add up to the banked total.

## Build the dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Copies `game/` + the 4 screenshots into the output dir and writes
`dossier.json` (via `vendor/makefun-game.ts`).

## Layout

- `game/core/` — namespace, constants, seeded RNG, 2D math, events,
  input, camera, sol clock, save-run, game state, main loop, boot.
- `game/audio/` — audio engine + ping / bank chime / strand sting.
- `verify/` — number-sync checker (more verify modules to come).
- `vendor/makefun-game.ts` — dossier helper (kit plumbing, not game code).
- `ARCHITECTURE.md` — the single design contract for every module.

---

<sub>Entered on [make.fun](https://make.fun/?ref=jbr1tj4f&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
