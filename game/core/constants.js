// BANK OR BURN — every fixed number from the approved design.
// Nothing here is invented: caps, costs, multipliers, prices and counts all
// come from ARCHITECTURE.md / DESIGN v2. HUD code and the verify script
// read these constants instead of hard-coding numbers.
(function () {
  'use strict';

  var C = {
    // Canvas.
    WIDTH: 1280,
    HEIGHT: 720,

    // Run shape.
    SOLS_PER_RUN: 6,
    SOL_SECONDS: 120,
    WIN_BANKED: 1000,

    // Chain.
    CHAIN_MIN: 1,
    CHAIN_MAX: 8,
    HOLD_MAX: 10,

    // Burn to jump (charts taken from the unbanked hold).
    BURN_NEAR: 1,
    BURN_MID: 2,
    BURN_FAR: 3,

    // Oil.
    OIL_MAX: 100,
    OIL_THRUST_PER_SECOND: 1,
    OIL_BUY_BANKED: 25,
    OIL_BUY_AMOUNT: 40,

    // Bank interest (mechanic #5, track B): banked charts earn +2%
    // every sol, compounded — credited once per sol entered, on the
    // closing banked balance, rounded to whole charts (see
    // beacon/bankInterest.js). Rivals earn none; hold earns none.
    INTEREST_RATE: 0.02,

    // Fog tiers: multiplier per tier, index 0 is tier 1.
    FOG_MULTIPLIERS: [1.0, 1.25, 1.5, 1.75, 2.0],
    FOG_TIERS: 5,
    FOG_ADVANCE_PER_SOL: 1,
    FOG_FRONT_START_AU: 6.0,

    // Beacons.
    BEACON_NAMES: ['Saltsplre', 'Velvetfall', 'Brinegate', 'Driftspire', 'Tidedeep', 'Sablelight'],
    BEACON_COUNT: 6,

    // Refits: 4 lines x 3 tiers. Prices by tier.
    REFIT_PRICES: [60, 150, 300],
    REFIT_LINES: ['Engine', 'Tank', 'Scanner', 'Hull'],
    REFIT_COUNT: 12,
    REFIT_ENGINE_BONUS: [0.15, 0.30, 0.50],
    REFIT_TANK_BONUS: [20, 40, 60],
    REFIT_SCANNER_BONUS: [0.25, 0.50, 1.0],
    REFIT_HULL_BONUS: [0.20, 0.40, 0.60],

    // Finds: 4 value tiers, 18 kinds, 96 sites, 24 systems.
    // Base values are the AUDITED numbers (Antigravity-fix audit):
    // Glint 9, Cache 18, Relic 32, Wonder 52. The design-v2 numbers
    // (10/25/60/120) are WRONG: they give +252, not +189.
    // +189 = Cache 18 x chain 6 x fog 1.75, exactly.
    FIND_BASE: { Glint: 9, Cache: 18, Relic: 32, Wonder: 52 },
    FIND_KINDS: 18,
    FIND_SITES: 96,
    FIND_SYSTEMS: 24,

    // Feats: 60 named feats, 25 banked charts each on first completion.
    FEAT_COUNT: 60,
    FEAT_REWARD: 25,

    // Ship.
    SHIP_NAME: 'LV "PALE LANTERN"',
    SHIP_RADIUS: 26,
    THRUST_ACCEL: 140,
    TURN_RATE: 2.6,
    BRAKE_RATE: 0.90,
    DRAG: 0.995,

    // Scan.
    SCAN_RADIUS_BASE: 320,
    SCAN_COOLDOWN_SECONDS: 2,

    // Economy (sim-verified, DESIGN v2 section 5f).
    NET_PER_LOOP: 240,
    LOOPS_TO_WIN: 4.2,
    STRAND_COST: 300,

    // Crew traits.
    CREW_ILEEN_OIL_PENALTY: 1,
    CREW_ILEEN_FOG_TIER: 4,

    // Rival board.
    RIVAL_NAMES: ['Vexa Marlowe', 'Corin Ash', 'Juno Reyes'],

    // Palette (poster palette, one per design).
    COLOR_GOLD: '#F5B942',
    COLOR_TEAL: '#0E3A3A',
    COLOR_CREAM: '#F2E8D5',
    COLOR_CORAL: '#E4572E',
    COLOR_INK: '#0B1E24',
    COLOR_PANEL: '#12292E',
    COLOR_GREEN: '#7ED957'
  };

  BOB.core.constants = C;
})(typeof window !== 'undefined' ? window : globalThis);
