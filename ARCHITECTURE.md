# ARCHITECTURE — BANK OR BURN (agfix)

This file is the single design contract for every module in this repo. Read it
before writing any module. All code is fresh, written in a recorded session,
from this contract + the approved design doc + the reference screenshots.
Nothing is copied from any earlier implementation.

## What the game is

BANK OR BURN — burn charts to fly, chain finds to multiply, bank or lose it
all. Pure Canvas 2D, no libraries, no build step. Open the game page in a
browser and it runs. Canvas is 1280 by 720. The game is deterministic from a
seed: the same seed always produces the same run.

One run lasts 6 sols. One sol is 2 minutes of real time. The Long Dark ends
the run at the end of sol 6. Win by banking 1,000 charts (CHARTMASTER).

## The core loop (one loop, about 50 seconds)

Scan (Space) lights the nearest glints and shows a bearing. Thrust (W) to a
glint costs oil, 1 oil per second of thrust. Flying into a glint collects a
find: its value is base times chain times fog tier, and chain goes up by 1.
After each find the player decides: push for one more find (chain rises,
value rises, risk rises) or fly back to a beacon and bank (chain resets to
times 1, the hold becomes banked, safe). Jumping to a far system burns charts
out of the unbanked hold: 1 chart for near, 2 for mid, 3 for far. Docking at
a beacon (F) banks everything, buys oil (25 banked buys 40 oil), buys refits
(60, 150, 300 banked), and shows the forecast. Stranding (oil 0, drifting)
loses the whole unbanked hold.

## Numbers that must be exact (from the approved design)

- Chain multiplier: times 1 up to times 8, cap times 8. Find value equals base
  times chain times fog tier. Chain plus 1 per find, reset to times 1 on
  dock, bank, or strand.
- Burn to jump: 1 chart near, 2 mid, 3 far, taken from the unbanked hold.
- Oil: max 100, thrust costs 1 per second, brake costs 0. Oil 0 means drift
  only, no thrust. 25 banked buys 40 oil at a beacon.
- Fog tiers: 5 tiers. Find multipliers times 1.0, 1.25, 1.5, 1.75, 2.0.
  The fog front advances 1 tier per sol toward the home beacon.
- Beacons: 6, named Saltsplre, Velvetfall, Brinegate, Driftspire, Tidedeep,
  Sablelight. Docking banks, refuels, refits, and shows the forecast. A
  beacon swallowed by fog can no longer be docked at.
- Refits: 12, in 4 lines times 3 tiers. Engine (thrust efficiency plus 15,
  30, 50 percent), Tank (oil plus 20, 40, 60), Scanner (find radius plus 25,
  50, 100 percent), Hull (fog drift minus 20, 40, 60 percent). Prices 60,
  150, 300 banked charts.
- Finds: 18 kinds in 4 value tiers. Base values: Glint 9, Cache 18, Relic
  32, Wonder 52 (audited Antigravity-fix numbers — these produce +189 =
  Cache 18 times chain 6 times fog 1.75 exactly. The design-v2 numbers
  Glint 10 / Cache 25 / Relic 60 / Wonder 120 produce +252 and are WRONG
  for this repo; do NOT use them anywhere).
- Feats: 60 named feats, each first completion pays 25 banked charts.
  Examples: first chain times 8, bank 500 in one dock, survive fog tier 5.
- Storm clock: 6 sols per run, 1 sol equals 2 minutes real. Fog front
  advances 1 tier per sol. End of sol 6 is the Long Dark: run ends, score
  equals banked, unbanked hold is lost.
- Economy check (sim): net per loop about 240 banked. Win at 1,000 takes
  about 4.3 loops in 6 sols (balanceSim, interest included). Stranding at
  chain times 6 loses about 300
  charts, roughly 1.2 loops of progress.
- Bank interest (mechanic #5, track B): banked charts earn +2% every sol,
  compounded — at each sol rollover the banked balance grows by
  Math.round(banked x 0.02), whole charts only. Rules, decided and locked:
  interest credits once per sol entered, on the closing banked balance
  (charts banked during a sol start earning at the NEXT rollover); hold
  (unbanked) charts earn nothing; a strand never touches banked charts
  or their interest; rivals earn NO interest (the Brinegate beacon bank
  pays the player's account only — their totals are unchanged: Vexa 512 /
  Corin 388 / Juno 291 at sol 4, 1,091 / 1,000 / 848 at sol 6); route
  next-find values (216 / 384 / 624) and the +189 find are FIND values
  and never include interest. Canonical run: finds 1,234 + interest 65 =
  1,299 banked; thesis banked 775 (746 + 29); gap to Vexa 263 at sol 4,
  130 in the decision shot (Vexa 905); WIN crosses 1,000 at sol 5
  (1,007); player leads Vexa by 208 at the debrief. The mechanic is
  visible in every shot: hero band sub-line "INTEREST +29" (shot 1),
  forecast "BANK NOW: +2%/SOL" (shot 2), stranded strip "INTEREST +29"
  (shot 3), debrief header "INTEREST +65 (2%/SOL)" + per-sol interest
  in the timeline (shot 4). Implementation: beacon/bankInterest.js
  (applyInterest, once-per-sol guard _interestSol), called from
  solClock.advanceSol and timeSkip.execute; interest per sol is recorded
  in the timeline entry and in totals.interestAccrued, and counters.js
  tracks it as a diagnostic counter.
- Shot 1 reference numbers (the exact state the thesis shot shows): chain
  times 6, hold 3 of 10 at risk plus 387, banked 775 of 1,000 (746 finds
  banked + 29 interest at +2%/sol), oil 66 of 100,
  sol 4 of 6, Long Dark in 04:54, feats 29 of 60, sites 21 of 96, refits 2
  of 12, credits 576. Next find plus 189, strand minus 387. Two caches
  visible, each plus 189. Fog front 3.0 AU, closing.
- Debrief reference numbers (the exact totals the debrief shot shows):
  1,299 charts banked (1,234 finds + 65 interest), rank S Chartmaster,
  new best. Sols 6 of 6, sites 30 of 96, best chain times 7, refits 5 of 12,
  feats 40 of 60, oil bought 118, charts burned 15. Voyage timeline sol 1
  first bank plus 225 (total 225), sol 2 banked plus 237 plus 5 interest
  (total 467), sol 3 banked plus 284 plus 9 interest (total 760),
  sol 4 stranded minus 387 unbanked plus 15 interest (total 775),
  sol 5 banked plus 216 plus 16 interest (total 1,007 — the WIN, crossing
  1,000), sol 6 banked plus 272 plus 20 interest (total 1,299).
  Postmortem: lost 387 charts at sol 4, pushed to times 7 in fog tier 4,
  forecast warned 3 sols ahead,
  last safe chance bank at Brinegate before tier 5.
- Keep plus 189 everywhere it appears (banner, caches, push-on line). Do
  NOT use plus 252 anywhere.

## How the code is organized

One global namespace object holds everything. Every module attaches its
functions to that namespace under its own short name. No module reaches
into another module's internals; modules talk through the namespace
functions and the shared game state object. No build step. The game page
loads the scripts in dependency order with plain script tags.

Module folders (one job per file, short files, real work in each):
- core: namespace, constants, seeded random, 2D math, events, input,
  camera, sol clock, save run, game state, main loop, boot.
- audio: engine, ping sound, bank chime, strand sting.
- chain: state, multiplier, trail, break, forecast, hold, milestones,
  analytics.
- burn: jump cost, route planner, executor, ledger, effects, route graph,
  course plotter.
- oil: tank, thrust physics, shop, drift monitor, telemetry, particles.
- fog: tiers, timeline, front, wall, banks, drift, visibility, hazards,
  shader canvas, pressure.
- beacon: data, state, docking, banking, doom, route hint, services,
  lights.
- refit: catalog, effects, history, recommendations, shop, state, summary,
  visuals.
- find: kinds, sites, systems, discovery log, collector, popups, glint
  cue, scan ping, metrics, spawner, state, datasheets.
- feat: catalog, categories, progress, rewards, toast, tracker.
- storm: debrief builder, long dark, rank calculator, sol arc, storm clock
  UI, storm events.
- diagnostic: decision dilemma, forecast engine, live advice, postmortem,
  risk meter, story callouts, telemetry recorder, why stranded.
- entities: ship, beacon entity, glint entity, gas giant limb, lantern
  light, lantern star, ambient comets, debris dust, world archetypes,
  world texture cache.
- render: canvas manager, nebula backdrop, starfield, planet limb, ship,
  fog, chain, glint, scan ping, beacon, light pools, thrust plume, world,
  scene composer.
- ui: top bar, decision banner, decision modal, discovery log, first move
  hint, forecast panel, one rule banner, pause, refit shop, route cards,
  star chart, stranded, debrief, controls grid, tooltip, theme.
- rival (NEW): rival board, rival state, rival AI, rival names.
- crew (NEW): crew, Ileen, Bram, Yuki, crew render, crew lines.
- timeskip (NEW): time skip, skip UI, skip effects.
- verify: balance sim, number sync, playtest driver, shot check.

## Shared game state (what every module reads and writes)

One plain state object holds the run: current sol (1 to 6) and seconds left
in the sol; ship position, heading, velocity, and oil (0 to 100); chain
level (1 to 8) and hold contents (charts at risk, count, max 10); banked
charts (win at 1,000); credits; refits installed (which of the 12);
feats completed (count of 60) and sites visited (count of 96); fog tier
at the ship and fog front position; beacons (which are lit, which are
doomed); current route and jump costs; rival standings; crew traits
active; the discovery log lines; the run seed. Nothing else is global.
The state object is the only shared mutable data.

## Rendering — the look (measured from the reference shots)

- Palette: lantern gold, deep teal fog, cream panel, coral threat. Nebula
  is a hand-painted gradient, never a black void: deep Prussian blue-teal
  in the dark areas, warm gold wash toward the upper right. Mean
  brightness of shot 1 is high, deep shadow is a small share.
- Depth in three layers: far (nebula gradient, two parallax star layers
  with 200 plus stars, one ringed gas giant limb taking about a quarter
  of the frame upper right, one home lantern star glowing); middle (three
  drifting fog banks, beacons as lit structures, worlds drawn as distinct
  bodies — ringed giant, lava world with glowing cracks, ocean world with
  wave streaks, ice orb with crystals, dead moon with countable craters —
  never plain dots); near (ship 15 to 20 percent of the frame, gold
  thrust plume, chain-link trail behind the ship, scan ping ring
  expanding, lantern glow radial gradient around the ship).
- Threat as geometry: the fog wall is a visible cloud wall with a coral
  glowing edge, sweeping in from the left screen edge, labeled with its
  distance and the word closing.
- Chain as geometry: the chain number in big gold on the ship, plus one
  gold link per chain level trailing behind the ship.
- The ship is a detailed greebled lantern ship, dark hull with panels and
  a bright thrust plume — never a flat toy shape, never a plain triangle.
- The gas giant (Brinegate) sits upper right, center near x 1120 y 220,
  radius about 150 to 180, pale sage green bands, thin gold rings drawn
  as ellipses tilted about minus 15 degrees, with a soft glow.
- The beacon (Brinegate) is a lit tower structure with a glowing lamp,
  near x 830 y 400, labeled with its name and the dock instruction.
- HUD: top bar in two rows of large text; decision banner in the middle
  with the dilemma in huge type; discovery log bottom left; controls grid
  bottom right with 8 keys in a 2 by 4 grid; fog front label on the left;
  cache diamonds in green with their values.
- Text: big headline type for the dilemma and for stranded and
  chartmaster; small caps for labels; numbers in large bold type. No
  emoji anywhere — icons are drawn vectors only.
- The four shots (each 1280 by 720, from the running game, every HUD
  number real from the code):
  - Shot 1 thesis: live gameplay, ship thrusting through teal fog,
    chain times 6 glowing, fog wall closing in, beacon lit in the
    distance, green glint ahead, ringed gas giant upper right, top bar
    two rows, decision banner in the middle, discovery log, first-move
    hint if it is the start of a run, one-line one-rule banner on top.
  - Shot 2 decision: star chart taking at least 40 percent of the frame
    (24 systems with fog tier colors, 3 routes to the next beacon, each
    route with a real cost badge: burn, oil, sols, fog tier, next find),
    forecast panel, refit shop with 12 refits and prices, two big
    buttons (bank now safe versus push on chain times 7), chain forecast.
  - Shot 3 fail: fog wall coral has swallowed half the frame, ship
    drifting with oil 0, chain times 7 broken, huge red stranded headline,
    why-you-stranded diagnostic (what broke, at what load, forecast
    warned how many sols ahead, last safe chance, fix line).
  - Shot 4 debrief: huge Chartmaster headline with 1,299 banked, mission
    totals in big boxes, voyage timeline sol 1 to 6 with a tick and a
    number per sol, postmortem, three-icon guide burn chain bank, rival
    board final, new voyage button.

## The shot system

The game page accepts a shot query: thesis, decision, stranded, debrief,
plus a seed. With a seed of 1 the game must set up the exact reference
state for that shot (the numbers listed above) and render it
deterministically, so re-capturing a shot always produces the same image.
The capture driver loads each shot URL in a headless browser at 1280 by
720 and saves the canvas pixels.

## The new systems (write these fresh, they must run for real)

- RIVAL: three rival chart-runners with names and banked totals who
  advance each sol. The rival board shows final standings in the
  debrief and a live gap line in the forecast (for example, you lead a
  named rival by a number — bank it before they catch up). Rival totals
  come from the sim, never hard-coded for the screenshot.
- CREW: three crew members, each with one named trait that changes play
  for real. Ileen Voss, Fears the Dark: in fog tier 4 and above her
  fear costs the run extra oil unless the ship is near a lit beacon.
  Bram Okonkwo, Light Sleeper: he wakes on any strand warning, so the
  first strand warning each sol is free (no oil lost to the drift
  alarm). Yuki Tan, Night Owl: at night sols her scan radius is larger.
  Traits show in the crew panel and in the discovery log lines.
- TIME-SKIP: when docked, the player may skip to dawn (fast-forward to
  the next sol) at a cost: skipping burns the remaining find window of
  the current sol and advances the fog front, shown in the forecast
  before confirming. The skip button shows its cost in charts and sols.

## Verification (must all pass before reporting done)

- The four re-captured shots look identical to the reference shots
  (side by side, by eye; any visible difference is listed and fixed).
- Full loop actually playable with real inputs: scan, thrust into a
  glint, chain rises, dock banks, burn-to-jump spends charts, strand
  loses the hold, Long Dark ends the run, debrief shows real totals.
  Zero console errors.
- Economy: run the balance sim; net per loop about 240, win in about
  4.2 loops, strand cost about 300. Debrief timeline must add up to the
  banked total.
- Numbers: every number in every screenshot is real from the code and
  matches across shots (same run, same totals). The plus 189 stays plus
  189 everywhere.
- Determinism: the same seed produces byte-identical screenshots on two
  runs.
- Authorship: pre-submit with sessions, then makefun check on the exact
  commit, both gates green (authored at least 30 percent, unwritten at
  most 40 percent).

## Integration convention (the only way modules connect)

Modules connect in exactly three ways, and no other way:

1. Shared state. Every module reads and writes the shared state object
   described above. The field names in that section are exact — use them
   verbatim, do not rename them, do not invent new top-level fields
   without noting them in your report. A render module only reads state;
   it never writes it. A logic module reads and writes state.
2. Named events. The event names in the section above are exact — use
   them verbatim. Emit an event when the thing happens; listen to an
   event when you must react to it. No direct calls between logic
   modules.
3. Fixed method names. Every system module provides an update method
   that the main loop calls once per tick with the frame time and the
   state, and an init method the boot calls once at startup. Every
   render and UI module provides a draw method that the scene composer
   calls once per frame with the canvas context and the state, in layer
   order (far to near, then UI on top). Pure helpers (random, math) are
   plain functions on the namespace, called directly by name.

That is the whole integration surface. If you need something that is not
in the state, not an event, and not a fixed method name, do not invent a
private cross-module call — put it in the state or make it an event, and
note it in your report.

## Rules for writing code here

- Write every line fresh in a recorded session, from this contract and
  the design doc and the reference screenshots. Never copy, paste, or
  re-type lines from any earlier implementation. Never clone, download,
  or import code into this repo. New lines and new systems are what
  counts.
- Do not change the visuals of the four shots. Do not change the plus
  189. Do not invent numbers; every number comes from the design or
  from the sim.
- Keep files short and one-job-per-file. Name files for the system they
  implement. No monoliths, no empty stubs.

## Interfaces — how modules talk (prose contract, no code here)

There is one root namespace object on the window. Every module attaches
itself under a short name on that root. Modules never reach into another
module's internals. They talk in exactly two ways: by reading and writing
the shared state object, and by emitting and listening to named events.
Pure helpers (random, math) are called directly by name through the
namespace.

The shared state object holds, in plain fields: the run seed; the current
mode (one of play, thesis, decision, stranded, debrief, paused); the
current sol from 1 to 6 and the seconds left in the sol; the Long Dark
countdown in seconds; the ship (position x and y, heading angle,
velocity x and y); oil from 0 to 100; chain level from 1 to 8; the hold
(charts at risk as a number, item count, max 10); banked charts (win at
1,000); credits; the installed refits (a set of refit ids); feats done
(count of 60, plus the set of feat ids); sites visited (count of 96,
plus the set of site ids); the fog tier at the ship (1 to 5) and the fog
front position; the six beacons (each with name, lit or dark, doomed or
not, position x and y); the current route (list of systems, burn cost,
oil cost, sols, fog tier, next find value); the rivals (three entries,
each with name and banked total); the crew (three members, each with a
trait name and whether it is active); the discovery log (list of lines);
and the run totals for the debrief (sols, sites, best chain, refits,
feats, oil bought, charts burned, per-sol banked timeline).

Named events, emitted with a small payload and listened to by whoever
needs them: find (a find was collected, with kind, base, chain, fog,
value); bank (hold banked, with amount); strand (ship stranded, with
chain and hold lost); jump (a jump happened, with charts burned);
dock (docked at a beacon, with beacon name); refit (a refit bought, with
refit id and price); feat (a feat completed, with feat id and reward);
sol (sol changed, with new sol number); longdark (the Long Dark arrived);
gameover (run ended, with banked total and rank); scan (a scan ping
fired); thrust (thrusting, with oil spent); rival (a rival banked, with
rival name and total); crew (a crew trait triggered, with member name);
skip (a time skip happened, with sols skipped and cost).

Module responsibilities, by name on the namespace:
- core namespace: the root object itself. core constants: all fixed
  numbers from the design (caps, costs, multipliers, prices). core
  random: a seeded generator with a next-number function and a
  pick-from-list function. core math: 2D helpers (distance, angle,
  clamp, lerp). core events: emit and listen. core input: keyboard and
  mouse state. core camera: view offset and zoom. core clock: sol
  timing and the Long Dark countdown. core state: creates the fresh
  state object and resets it for a new run. core loop: the per-frame
  tick (update systems, then render) and the fixed-step accumulator.
  core boot: wires everything, reads the shot query, starts the loop.
  core save: records a run summary for the debrief.
- audio engine: start and stop of the audio context, master volume.
  ping, bank chime, strand sting: one short sound each.
- chain state: holds the chain level and the hold. chain multiplier:
  the current multiplier from level and fog. chain trail: the link
  positions behind the ship. chain break: what happens on strand
  (hold lost, chain reset). chain forecast: the next-find value and
  the strand loss. chain hold: add a find, bank the hold, clear it.
  chain milestones: chain times 4 and times 8 firsts. chain
  analytics: per-run chain stats for the debrief.
- burn jump cost: cost in charts for near, mid, far. burn route
  planner: the three routes to a target with burn, oil, sols, fog,
  next find. burn executor: performs a jump (spends charts, moves
  ship). burn ledger: records every burn for the debrief total. burn
  effects: the visual flash on jump. burn route graph: the system
  graph with edges and costs. burn course plotter: click-to-plot.
- oil tank: oil level and capacity. oil thrust: thrust cost per second
  and the thrust force. oil shop: buy 40 oil for 25 banked. oil drift:
  drift when oil is 0. oil telemetry: oil stats for the debrief. oil
  particles: the thrust particle puffs.
- fog tiers: the five tiers and their multipliers. fog timeline: the
  front advance per sol. fog front: the front position and its label.
  fog wall: the wall geometry and its coral edge. fog banks: the three
  drifting banks. fog drift: the drift force on the ship. fog
  visibility: how far the ship can see. fog hazards: tier hazards.
  fog shader: the fog overlay canvas. fog pressure: the closing
  pressure number for the HUD.
- beacon data: the six beacons with names and positions. beacon state:
  lit, dark, doomed. beacon docking: dock and cast off. beacon
  banking: bank the hold at a beacon. beacon doom: a beacon swallowed
  by fog. beacon route hint: the nearest lit beacon and its distance.
  beacon services: refuel and refit at a beacon. beacon lights: the
  lamp glow.
- refit catalog: the 12 refits with line, tier, effect, price. refit
  effects: what each installed refit does. refit history: what was
  bought and when. refit recommendations: the suggested next refit.
  refit shop: buy a refit. refit state: installed set. refit summary:
  installed count for the HUD. refit visuals: the refit icons.
- find kinds: the 18 kinds with tier and base value. find sites: the 96
  sites with system, position, kind. find systems: the 24 systems with
  name and fog tier. find discovery log: the log lines. find collector:
  collect a find on contact. find popups: the floating value text.
  find glint cue: the glint highlight and bearing. find scan ping: the
  expanding ping ring. find metrics: find stats. find spawner: places
  finds. find state: which sites are found. find datasheets: one-line
  flavor and a number per world.
- feat catalog: the 60 feats with name and reward. feat categories: the
  feat groups. feat progress: count of 60. feat rewards: pay 25 banked
  on first completion. feat toast: the feat popup. feat tracker: check
  feats on events.
- storm debrief builder: the debrief numbers and timeline. storm long
  dark: the end-of-run sequence. storm rank calculator: rank S, A, B
  from banked. storm sol arc: the per-sol arc (first bank, first chain
  times 4, fog tier 3, first chain times 8, outer beacon lost, Long
  Dark). storm clock UI: the countdown display. storm events: the
  per-sol events.
- diagnostic decision dilemma: the bank-now versus push-on numbers.
  diagnostic forecast engine: the fog forecast lines. diagnostic live
  advice: the one-line best-now advice with numbers. diagnostic
  postmortem: the debrief postmortem lines. diagnostic risk meter: the
  risk readout. diagnostic story callouts: the one-line story quotes.
  diagnostic telemetry recorder: records events for the postmortem.
  diagnostic why stranded: the stranded diagnostic lines.
- entities ship: the ship entity (position, heading, thrust, drift).
  entities beacon entity: the beacon in the world. entities glint
  entity: the glint in the world. entities gas giant limb: the planet
  body. entities lantern light: the ship lantern glow. entities lantern
  star: the home lantern star. entities ambient comets: drifting
  comets. entities debris dust: ambient dust. entities world
  archetypes: the world types (ringed giant, lava, ocean, ice, dead
  moon). entities world texture cache: cached world textures.
- render canvas manager: the canvas, context, resize, clear. render
  nebula backdrop: the painted nebula gradient. render starfield: the
  two parallax star layers. render planet limb: the gas giant and its
  rings. render ship: the greebled ship drawing. render fog: fog banks
  and wall drawing. render chain: the chain links and number. render
  glint: glint diamonds. render scan ping: the ping ring. render beacon:
  the beacon tower and lamp. render light pools: the warm light pools.
  render thrust plume: the plume. render world: the world bodies.
  render scene composer: draws the scene in layer order.
- ui top bar: the two-row top bar with pills. ui decision banner: the
  middle dilemma banner. ui decision modal: the pick-one-of-three
  modal. ui discovery log: the log panel. ui first move hint: the huge
  first-move hint. ui forecast panel: the forecast panel. ui one rule
  banner: the one-line rule banner on top. ui pause: the pause screen.
  ui refit shop: the refit shop panel. ui route cards: the three route
  cards. ui star chart: the star chart panel. ui stranded: the
  stranded screen. ui debrief: the debrief screen. ui controls grid:
  the 8-key grid. ui tooltip: the hover tooltip. ui theme: the shared
  colors, fonts, and panel drawing helpers.
- rival board: the rival standings panel. rival state: the three rivals
  and their banked totals. rival AI: how rivals advance each sol.
  rival names: the rival names and flavors.
- crew: the three crew members and their traits. crew Ileen: Fears the
  Dark (extra oil cost in fog tier 4 and above unless near a lit
  beacon). crew Bram: Light Sleeper (first strand warning each sol is
  free). crew Yuki: Night Owl (larger scan radius at night sols). crew
  render: the crew panel. crew lines: the crew log lines.
- timeskip: the skip-to-dawn action (cost in charts and sols, advances
  the fog front). timeskip UI: the skip button and its cost display.
  timeskip effects: the skip transition.
- verify balance sim: simulates many runs and reports net per loop,
  win rate, strand cost. verify number sync: checks every HUD number
  against the code. verify playtest driver: drives the game through
  the full loop in a headless browser and reports console errors.
  verify shot check: measures the shots (brightness, scene share,
  hero share, flat color share) and compares against the reference.
