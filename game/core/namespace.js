// BANK OR BURN — root namespace.
// One global object holds everything. Every module attaches itself under a
// short name on BOB. Modules never reach into another module's internals;
// they talk through the shared state object (BOB.state) and named events
// (BOB.core.events). Pure helpers live on BOB.core.* and are called by name.
(function (global) {
  'use strict';

  var BOB = global.BOB || {};

  // Shared run state. Created by BOB.core.gameState.newState; replaced on
  // every new run or shot setup. The only shared mutable data in the game.
  BOB.state = null;

  // Module registry: core, audio, chain, burn, oil, fog, beacon, refit,
  // find, feat, storm, diagnostic, entities, render, ui, rival, crew,
  // timeskip, verify. Each module is an object with init/update/draw
  // methods as described in ARCHITECTURE.md.
  BOB.core = BOB.core || {};
  BOB.audio = BOB.audio || {};
  BOB.chain = BOB.chain || {};
  BOB.burn = BOB.burn || {};
  BOB.oil = BOB.oil || {};
  BOB.fog = BOB.fog || {};
  BOB.beacon = BOB.beacon || {};
  BOB.refit = BOB.refit || {};
  BOB.find = BOB.find || {};
  BOB.feat = BOB.feat || {};
  BOB.storm = BOB.storm || {};
  BOB.diagnostic = BOB.diagnostic || {};
  BOB.entities = BOB.entities || {};
  BOB.render = BOB.render || {};
  BOB.ui = BOB.ui || {};
  BOB.rival = BOB.rival || {};
  BOB.crew = BOB.crew || {};
  BOB.timeskip = BOB.timeskip || {};
  BOB.verify = BOB.verify || {};

  // Canvas and context, set by boot once the page is ready.
  BOB.canvas = null;
  BOB.ctx = null;

  // Monotonic frame counter and wall-clock time of the current frame.
  BOB.frame = 0;
  BOB.nowMs = 0;

  global.BOB = BOB;
})(typeof window !== 'undefined' ? window : globalThis);
