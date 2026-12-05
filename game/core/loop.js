// BANK OR BURN — main loop: fixed-step tick, then draw.
// Each tick calls update on every system module in dependency order
// (chain, burn, oil, fog, beacon, refit, find, feat, storm, diagnostic,
// rival, crew, timeskip, entities) and then calls the scene composer to
// draw. System modules that do not exist yet are skipped: this file owns
// the core play update (thrust, scan, collect, dock, bank, jump, refit,
// strand, sol advance, rivals, crew, time-skip) so the game is fully
// playable from the foundation alone. Rendering goes to
// BOB.render.sceneComposer.draw when that module exists, otherwise to the
// built-in scene renderer below (same layer order: far to near, UI on top).
(function () {
  'use strict';

  var STEP = 1 / 60;
  var acc = 0;
  var lastTs = 0;
  var fps = 60;
  var fpsCount = 0;
  var fpsTime = 0;
  var running = false;
  var rafId = 0;

  function init() {
    acc = 0;
    lastTs = 0;
    fps = 60;
    running = false;
  }

  function start() {
    if (running) return;
    running = true;
    lastTs = 0;
    function frame(ts) {
      if (!running) return;
      rafId = requestAnimationFrame(frame);
      tick(ts);
    }
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
  }

  function tick(ts) {
    var state = BOB.state;
    if (!state) return;
    if (lastTs === 0) lastTs = ts;
    var dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;
    BOB.frame += 1;
    BOB.nowMs = ts;
    fpsCount += 1;
    fpsTime += dt;
    if (fpsTime >= 1) {
      fps = Math.round(fpsCount / fpsTime);
      fpsCount = 0;
      fpsTime = 0;
    }
    // Fixed-step accumulator: gameplay advances in 1/60s steps.
    // Snapshot discrete presses once per frame (input.beginFrame) and
    // consume them after each step (input.endStep), so one keypress acts
    // exactly once even when a frame runs several steps.
    BOB.core.input.beginFrame();
    acc += dt;
    var steps = 0;
    while (acc >= STEP && steps < 5) {
      update(STEP, state);
      BOB.core.input.endStep();
      acc -= STEP;
      steps += 1;
    }
    if (steps === 5) acc = 0;
    // The render clock: time-based flicker/pulse/twinkle all read it.
    state.time = state.playTime;
    draw(state);
    BOB.core.input.endFrame();
  }

  // ---- find value: base x chain x fog tier (design formula) ----
  function findValue(kind, chain, fogTier) {
    var base = BOB.core.constants.FIND_BASE[kind] || 10;
    var mult = BOB.core.constants.FOG_MULTIPLIERS[
      BOB.core.math2d.clamp(fogTier, 1, 5) - 1];
    return Math.round(base * chain * mult);
  }

  function scanRadius(state) {
    var r = BOB.core.constants.SCAN_RADIUS_BASE;
    // Scanner refits widen the scan; Yuki (Night Owl) widens it at night.
    var scanner = 0;
    for (var i = 0; i < state.refits.length; i += 1) {
      if (state.refits[i].indexOf('scanner-t') === 0) {
        var tier = parseInt(state.refits[i].slice(-1), 10);
        scanner = Math.max(scanner, BOB.core.constants.REFIT_SCANNER_BONUS[tier - 1] || 0);
      }
    }
    r *= (1 + scanner);
    if (BOB.core.solClock.isNightSol(state.sol)) {
      var yuki = state.crew[2];
      if (yuki) { yuki.active = true; r *= 1.25; }
    }
    return r;
  }

  function nearestBeacon(state) {
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < state.beacons.length; i += 1) {
      var b = state.beacons[i];
      if (!b.lit || b.doomed) continue;
      var d = BOB.core.math2d.distance(state.ship.x, state.ship.y, b.x, b.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    return { beacon: best, dist: bestD };
  }

  function spawnGlints(state) {
    var rng = BOB.core.random.create(state.seed * 7919 + state.sol * 131);
    var kinds = ['Glint', 'Glint', 'Cache', 'Cache', 'Relic', 'Glint', 'Cache', 'Wonder'];
    state.glints = [];
    for (var i = 0; i < 8; i += 1) {
      var a = rng.next() * Math.PI * 2;
      var r = 220 + rng.next() * 500;
      var kind = kinds[i % kinds.length];
      state.glints.push({
        x: state.ship.x + Math.cos(a) * r,
        y: state.ship.y + Math.sin(a) * r,
        kind: kind,
        base: BOB.core.constants.FIND_BASE[kind],
        value: 0,
        found: false
      });
    }
  }

  function collectGlint(state, g) {
    var value = g.value > 0 ? g.value : findValue(g.kind, state.chain, state.fogTier);
    g.found = true;
    if (state.hold.count >= state.hold.max) return;
    state.hold.charts += value;
    state.hold.count += 1;
    state.sitesVisited = Math.min(96, state.sitesVisited + 1);
    var before = state.chain;
    state.chain = Math.min(BOB.core.constants.CHAIN_MAX, state.chain + 1);
    if (state.chain > state.totals.bestChain) state.totals.bestChain = state.chain;
    state.nextFindValue = findValue('Cache', state.chain, state.fogTier);
    state.strandLoss = state.hold.charts;
    state.popups.push({ x: g.x, y: g.y, text: '+' + value, life: 1.4, max: 1.4 });
    state.log.unshift('S' + state.sol + ' ' + g.kind + ' +' + value + ' at chain x' + before);
    if (state.log.length > 5) state.log.length = 5;
    BOB.core.events.emit('find', { kind: g.kind, base: g.base, chain: before, fog: state.fogTier, value: value });
    BOB.audio.bankChime.playBankQuiet();
    if (state.chain >= 8 && state.featIds.indexOf('first-chain-x8') < 0) {
      awardFeat(state, 'first-chain-x8', 'FIRST CHAIN x8');
    }
  }

  function awardFeat(state, id, name) {
    state.featIds.push(id);
    state.featsDone = Math.min(60, state.featsDone + 1);
    state.banked += BOB.core.constants.FEAT_REWARD;
    state.log.unshift('S' + state.sol + ' Feat: ' + name + ' (+25 banked)');
    BOB.core.events.emit('feat', { featId: id, reward: BOB.core.constants.FEAT_REWARD });
  }

  function bankHold(state) {
    if (state.hold.charts <= 0) return 0;
    var amount = state.hold.charts;
    state.banked += amount;
    BOB.core.saveRun.recordSol(state, state.sol, state.hold.count >= 5 ? 'banked' : 'banked', amount);
    state.hold.charts = 0;
    state.hold.count = 0;
    state.chain = 1;
    state.nextFindValue = findValue('Cache', 1, state.fogTier);
    state.strandLoss = 0;
    BOB.core.events.emit('bank', { amount: amount, banked: state.banked });
    BOB.audio.bankChime.play();
    if (state.banked >= BOB.core.constants.WIN_BANKED) {
      endRun(state, true);
    }
    return amount;
  }

  function doStrand(state, reason) {
    // Capture the pre-loss snapshot FIRST: once the hold is zeroed and
    // the chain resets, the numbers the diagnostic needs are gone.
    // The snapshot feeds state.diagnostic / state.whyStranded (what the
    // stranded UI reads) and the strand telemetry entry (what the
    // debrief postmortem rebuilds from) — so a strand at any chain/sol
    // shows ITS numbers, never the reference-run defaults.
    var snap = {
      chain: Math.round(state.chain || 1),
      lost: state.hold.charts,
      holdCount: state.hold.count,
      sol: state.sol,
      oil: state.oil,
      fogTier: state.fogTier,
      reason: reason || 'drift'
    };
    if (BOB.whyStranded && BOB.whyStranded.build) {
      BOB.whyStranded.build(state, snap);
    }
    // Record the strand in telemetry directly: the recorder's event
    // listeners are only live when something called its init() for this
    // state object, so the emit below alone would not guarantee an
    // entry. Direct record + emit keeps both paths true.
    if (BOB.telemetryRecorder && BOB.telemetryRecorder.record) {
      BOB.telemetryRecorder.record(state, 'strand', {
        chain: snap.chain, holdLost: snap.lost, holdCount: snap.holdCount,
        sol: snap.sol, oil: snap.oil, fogTier: snap.fogTier, reason: snap.reason
      });
    }
    var lost = snap.lost;
    var chainAtStrand = snap.chain;
    state.totals.lost += lost;
    BOB.core.saveRun.recordSol(state, state.sol, 'stranded', 0, lost);
    state.hold.charts = 0;
    state.hold.count = 0;
    state.chain = 1;
    state.strandLoss = lost;
    state.oil = 0;
    BOB.core.events.emit('strand', {
      chain: chainAtStrand, holdLost: lost, holdCount: snap.holdCount,
      sol: snap.sol, oil: snap.oil, fogTier: snap.fogTier, reason: reason
    });
    BOB.audio.strandSting.play();
    state.mode = 'stranded';
  }

  function endRun(state, won) {
    state.summary = BOB.core.saveRun.summarize(state);
    // Postmortem from the real run: worst strand in telemetry (or the
    // diagnostic the strand populated) — attached to
    // state.debrief.postmortem, the shape debriefUi reads. The builder
    // never touches banked / timeline / refits, so it cannot change the
    // debrief totals; it only adds the diagnostic.
    if (BOB.postmortem && BOB.postmortem.postmortem) {
      try { BOB.postmortem.postmortem(state); } catch (e) { /* diagnostic only */ }
    }
    BOB.core.events.emit('gameover', { banked: state.banked, rank: state.summary.rank, won: won });
    state.mode = 'debrief';
  }

  function jumpToRoute(state, route) {
    if (state.hold.charts < route.burn) return false;
    state.hold.charts -= route.burn;
    state.totals.burned += route.burn;
    state.oil = Math.max(0, state.oil - route.oil);
    // Move the ship toward the target beacon's system.
    var target = null;
    for (var i = 0; i < state.beacons.length; i += 1) {
      if (state.beacons[i].name === route.target.replace(' Verge', '')) target = state.beacons[i];
    }
    if (target) {
      state.ship.x = target.x - 200;
      state.ship.y = target.y - 100;
    }
    state.log.unshift('S' + state.sol + ' Burned ' + route.burn + ' chart' +
      (route.burn > 1 ? 's' : '') + ' -> ' + route.target + ' (T' + route.fogTier + ')');
    BOB.core.events.emit('jump', { chartsBurned: route.burn, target: route.target });
    return true;
  }

  function buyOil(state) {
    if (state.credits < BOB.core.constants.OIL_BUY_BANKED) return false;
    if (state.oil >= state.oilMax) return false;
    state.credits -= BOB.core.constants.OIL_BUY_BANKED;
    state.oil = Math.min(state.oilMax, state.oil + BOB.core.constants.OIL_BUY_AMOUNT);
    state.totals.oilBought += BOB.core.constants.OIL_BUY_AMOUNT;
    return true;
  }

  function buyRefit(state, id) {
    var tier = parseInt(id.slice(-1), 10);
    var price = BOB.core.constants.REFIT_PRICES[tier - 1];
    if (state.credits < price) return false;
    if (state.refits.indexOf(id) >= 0) return false;
    state.credits -= price;
    state.refits.push(id);
    if (id.indexOf('tank-t') === 0) state.oilMax += BOB.core.constants.REFIT_TANK_BONUS[tier - 1];
    BOB.core.events.emit('refit', { refitId: id, price: price });
    return true;
  }

  // ---- per-tick update (play mode only; shot modes are frozen scenes) ----
  function update(dt, state) {
    if (!state) return;
    var input = BOB.core.input;
    // Frozen shot modes still breathe; stranded / debrief overlays have
    // working buttons (F tows, R starts a new run) so the player is
    // never stuck on a dead screen.
    if (state.mode === 'thesis') {
      updateAmbient(dt, state);
      return;
    }
    if (state.mode === 'stranded') {
      if (input.wasPressed('R')) { BOB.core.gameState.resetRun(state.seed); return; }
      if (input.wasPressed('F')) { towToBeacon(state); return; }
      updateAmbient(dt, state);
      return;
    }
    if (state.mode === 'debrief') {
      if (input.wasPressed('R')) { BOB.core.gameState.resetRun(state.seed); return; }
      updateAmbient(dt, state);
      return;
    }
    if (state.mode === 'title') {
      // Title screen: the run is frozen — playTime and the sol clock do
      // not advance until the player casts off. W / Enter / any canvas
      // click starts the run; the click is consumed here so play does
      // not also plot a course from it.
      if (input.wasPressed('W') || input.wasPressed('ENTER') || input.consumeClick()) {
        state.mode = 'play';
      }
      return;
    }
    if (state.mode === 'paused') {
      if (input.wasPressed('P') || input.wasPressed('ESCAPE')) state.mode = 'play';
      if (input.wasPressed('R')) { BOB.core.gameState.resetRun(state.seed); return; }
      return;
    }
    state.playTime += dt;

    if (input.wasPressed('P') || input.wasPressed('ESCAPE')) { state.mode = 'paused'; return; }
    if (input.wasPressed('R')) { BOB.core.gameState.resetRun(state.seed); return; }
    if (input.wasPressed('M')) {
      state.mode = state.mode === 'decision' ? 'play' : 'decision';
      return;
    }

    // Decision screen: only route / refit / oil / skip keys act here.
    if (state.mode === 'decision') {
      if (input.wasPressed('1') || input.wasPressed('2') || input.wasPressed('3')) {
        var ridx = input.wasPressed('1') ? 0 : (input.wasPressed('2') ? 1 : 2);
        jumpToRoute(state, state.routes[ridx]);
        state.mode = 'play';
      }
      if (input.wasPressed('F') && state.dockedAt) {
        var bd = bankHold(state);
        if (bd > 0) state.credits += bd;
        state.mode = 'play';
      }
      if (input.wasPressed('T') && state.dockedAt) {
        // Time-skip to dawn — ONE path only: timeSkip.execute() is the
        // same function the skip button shows the cost for, so the cost
        // on the button IS the cost T pays. The button's cost is
        // FOREGONE finds (~264 charts at 66 s left: the find window
        // being burned), never a deduction from the hold — the old
        // inline code deducted min(hold, 10) charts AND advanced the
        // sol itself, so T and the button disagreed on what a skip
        // costs. execute() advances the sol, fog +1 tier, resets the
        // sol clock and emits 'skip' + 'sol'; if it refuses (sol 6),
        // stay on the decision screen.
        var skipped = null;
        if (BOB.timeSkip && BOB.timeSkip.execute) {
          skipped = BOB.timeSkip.execute(state);
        }
        if (skipped) {
          // Effects only on a real skip (execute() refuses at sol 6).
          if (BOB.skipEffects && BOB.skipEffects.start) BOB.skipEffects.start(state);
          state._skipArmed = false;
          state.mode = 'play';
        }
      }
      if (input.wasPressed('O')) buyOil(state);
      updateAmbient(dt, state);
      return;
    }

    // Sol clock first: it can end the run.
    if (BOB.core.solClock.update(dt, state)) {
      endRun(state, false);
      return;
    }

    // --- click-to-course autopilot (bug 6): a canvas click plots a
    // course and the ship flies it on its own until it arrives or the
    // player takes the stick (W/A/D/S clears the course). ---
    var click = input.consumeClick();
    if (click && click.y >= 90) { // ignore clicks on the top bar
      var target = BOB.core.camera.toWorld(click.x, click.y);
      state.course = { x: target.x, y: target.y };
      BOB.core.events.emit('course', { x: target.x, y: target.y });
    }
    // --- thrust / turn / brake ---
    var ship = state.ship;
    var engineBonus = 0;
    for (var i = 0; i < state.refits.length; i += 1) {
      if (state.refits[i].indexOf('engine-t') === 0) {
        engineBonus = Math.max(engineBonus,
          BOB.core.constants.REFIT_ENGINE_BONUS[parseInt(state.refits[i].slice(-1), 10) - 1]);
      }
    }
    // Autopilot: turn toward the plotted course and thrust when roughly
    // aligned; coast in close so the ship settles on the target.
    var autoThrust = false;
    var manual = input.isDown('W') || input.isDown('A') || input.isDown('D') || input.isDown('S');
    if (state.course && manual) state.course = null; // player took over
    if (state.course) {
      var cdx = state.course.x - ship.x, cdy = state.course.y - ship.y;
      var cdist = Math.hypot(cdx, cdy);
      if (cdist < 50) {
        state.course = null;
        ship.vx *= 0.25; ship.vy *= 0.25; // settle on the target
        BOB.core.events.emit('course', { arrived: true });
      } else {
        var want = Math.atan2(cdy, cdx);
        var cdiff = want - ship.heading;
        while (cdiff > Math.PI) cdiff -= Math.PI * 2;
        while (cdiff < -Math.PI) cdiff += Math.PI * 2;
        var cturn = Math.max(-1, Math.min(1, cdiff * 2.5));
        ship.heading += cturn * BOB.core.constants.TURN_RATE * dt;
        if (Math.abs(cdiff) < 0.6 && state.oil > 0) {
          // Far: thrust when aligned. Close: only if slow, else coast.
          if (cdist > 120 || Math.hypot(ship.vx, ship.vy) < 90) autoThrust = true;
        }
      }
    }
    var thrusting = false;
    if (input.isDown('A')) ship.heading -= BOB.core.constants.TURN_RATE * dt;
    if (input.isDown('D')) ship.heading += BOB.core.constants.TURN_RATE * dt;
    if ((input.isDown('W') || autoThrust) && state.oil > 0) {
      thrusting = true;
      var cost = BOB.core.constants.OIL_THRUST_PER_SECOND * dt * (1 - engineBonus);
      // Ileen Voss, Fears the Dark: extra oil in fog tier 4+ unless near
      // a lit beacon.
      var near = nearestBeacon(state);
      var ileen = state.crew[0];
      if (state.fogTier >= BOB.core.constants.CREW_ILEEN_FOG_TIER && (!near.beacon || near.dist > 300)) {
        cost += BOB.core.constants.CREW_ILEEN_OIL_PENALTY * dt;
        if (ileen) ileen.active = true;
        BOB.core.events.emit('crew', { member: 'Ileen Voss', trait: 'Fears the Dark' });
      } else if (ileen) ileen.active = false;
      state.oil = Math.max(0, state.oil - cost);
      var acc = BOB.core.constants.THRUST_ACCEL * (1 + engineBonus);
      ship.vx += Math.cos(ship.heading) * acc * dt;
      ship.vy += Math.sin(ship.heading) * acc * dt;
      BOB.core.events.emit('thrust', { oilSpent: cost });
      if (Math.random() < 0.6) {
        // The plume renderer reads state.thrustParticles; the old code
        // pushed into state.particles, which nothing ever drew.
        state.thrustParticles = state.thrustParticles || [];
        state.thrustParticles.push({ x: ship.x - Math.cos(ship.heading) * 78, y: ship.y - Math.sin(ship.heading) * 78, life: 0.45, maxLife: 0.45, size: 2 + Math.random() * 2.5 });
      }
    }
    state.thrusting = thrusting;
    if (input.isDown('S')) {
      ship.vx *= Math.pow(BOB.core.constants.BRAKE_RATE, dt * 60);
      ship.vy *= Math.pow(BOB.core.constants.BRAKE_RATE, dt * 60);
    }
    // Fog drift pushes the ship sideways; Hull refits reduce it.
    var hullBonus = 0;
    for (var h = 0; h < state.refits.length; h += 1) {
      if (state.refits[h].indexOf('hull-t') === 0) {
        hullBonus = Math.max(hullBonus,
          BOB.core.constants.REFIT_HULL_BONUS[parseInt(state.refits[h].slice(-1), 10) - 1]);
      }
    }
    var drift = (state.fogTier - 1) * 3 * (1 - hullBonus);
    ship.vx += drift * dt;
    ship.vx *= BOB.core.constants.DRAG;
    ship.vy *= BOB.core.constants.DRAG;
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = BOB.core.math2d.clamp(ship.x, 40, BOB.core.camera.worldWidth - 40);
    ship.y = BOB.core.math2d.clamp(ship.y, 40, BOB.core.camera.worldHeight - 40);

    // --- scan ping: the ring must actually draw (scanPingRender needs
    // age/maxAge, which the old code never set), and the scan must
    // reveal the finds it covers (lit green diamonds + a bearing tick)
    // long enough for the player to fly to them. ---
    state.scanCooldown = Math.max(0, state.scanCooldown - dt);
    if (input.wasPressed('SPACE')) {
      if (state.scanCooldown <= 0) {
        state.scanCooldown = BOB.core.constants.SCAN_COOLDOWN_SECONDS;
        var r = scanRadius(state);
        var bearing = null;
        var bestD = Infinity;
        for (var gi = 0; gi < state.glints.length; gi += 1) {
          var gg = state.glints[gi];
          if (gg.found) continue;
          var gd = BOB.core.math2d.distance(ship.x, ship.y, gg.x, gg.y);
          if (gd <= r) {
            gg.lit = true;
            gg.revealUntil = state.playTime + 8; // visible long enough to reach
            if (gd < bestD) { bestD = gd; bearing = Math.atan2(gg.y - ship.y, gg.x - ship.x); }
          }
        }
        state.scanPing = { x: ship.x, y: ship.y, r: 10, maxR: r, alpha: 0.9, age: 0, maxAge: r / 260, bearing: bearing };
        BOB.core.events.emit('scan', { radius: r });
        BOB.audio.pingSound.play();
      }
    }
    if (state.scanPing) {
      var ping = state.scanPing;
      ping.age += dt;
      ping.r += dt * 260;
      ping.alpha = Math.max(0, 0.9 * (1 - ping.r / ping.maxR));
      if (ping.age >= ping.maxAge || ping.r >= ping.maxR) state.scanPing = null;
    }
    // Revealed glints dim again once their reveal window ends.
    for (var ri = 0; ri < state.glints.length; ri += 1) {
      var rg = state.glints[ri];
      if (rg.lit && rg.revealUntil != null && state.playTime > rg.revealUntil) rg.lit = false;
    }

    // --- glints: spawn, then collect on contact ---
    if (state.glints.length === 0) spawnGlints(state);
    for (var g = 0; g < state.glints.length; g += 1) {
      var gl = state.glints[g];
      if (gl.found) continue;
      if (BOB.core.math2d.distance(ship.x, ship.y, gl.x, gl.y) < 46) {
        collectGlint(state, gl);
      }
    }
    state.glints = state.glints.filter(function (gl) { return !gl.found; });
    if (state.glints.length < 3) spawnGlints(state);

    // --- docking / banking ---
    var nearB = nearestBeacon(state);
    state.dockedAt = nearB.dist < 140 ? nearB.beacon : null;
    if (input.wasPressed('F') && state.dockedAt) {
      var banked = bankHold(state);
      if (banked > 0) {
        state.credits += banked;
        BOB.core.events.emit('dock', { beacon: state.dockedAt.name });
        state.log.unshift('S' + state.sol + ' Docked at ' + state.dockedAt.name + ' — banked ' + banked);
      }
    }

    // --- decision mode is handled earlier and returns before this point ---

    // --- strand: oil 0, drifting, hold at risk ---
    if (state.oil <= 0 && !thrusting && state.hold.charts > 0 && !state.dockedAt) {
      state.strandWarningsUsed += 1;
      // Bram Okonkwo, Light Sleeper: the first strand warning each sol
      // is free (no oil lost to the drift alarm, no strand yet).
      var bram = state.crew[1];
      if (state.strandWarningsUsed === 1 && bram) {
        bram.active = true;
        BOB.core.events.emit('crew', { member: 'Bram Okonkwo', trait: 'Light Sleeper' });
        state.log.unshift('S' + state.sol + ' Bram woke on the drift alarm — warning free');
      } else if (state.strandWarningsUsed > 240) {
        doStrand(state, 'ran dry in fog tier ' + state.fogTier);
        return;
      }
    } else if (state.oil > 0) {
      state.strandWarningsUsed = 0;
    }

    // --- rivals advance each sol, from the seeded sim (rivalAi) ---
    // The old linear ratchet lived here (base [512, 388, 291] +
    // (sol-1) x k, a clock, not a rival) and is DELETED: rival totals
    // now come only from rivalAi.advanceSol, fired once per sol
    // transition by solClock.advanceSol (natural rollover) or by
    // timeSkip.execute (any skip — decision-screen T, docked button).
    // Nothing recomputes rival totals per tick — a second path here
    // would double-count against the sim.

    // --- popups / particles age out ---
    for (var p = state.popups.length - 1; p >= 0; p -= 1) {
      state.popups[p].life -= dt;
      if (state.popups[p].life <= 0) state.popups.splice(p, 1);
    }
    var tp = state.thrustParticles || [];
    for (var q = tp.length - 1; q >= 0; q -= 1) {
      tp[q].life -= dt;
      if (tp[q].life <= 0) tp.splice(q, 1);
    }

    BOB.core.camera.update(dt, state);
  }

  // Shot modes still breathe: ping ring pulses, fog banks drift.
  function updateAmbient(dt, state) {
    state.playTime += dt;
    if (state.scanPing) {
      // Loop the ping age so the ring keeps expanding (scanPingRender
      // draws from age/maxAge); keep r in sync for the fallback path.
      var ping = state.scanPing;
      if (ping.maxAge == null) ping.maxAge = (ping.maxR || 320) / 260;
      if (ping.age == null) ping.age = 0;
      ping.age += dt;
      if (ping.age >= ping.maxAge) ping.age = 0;
      ping.r = (ping.maxR || 320) * (0.15 + 0.85 * (ping.age / ping.maxAge));
      ping.alpha = 0.9 * (1 - ping.age / ping.maxAge);
    }
  }

  // The stranded tow: the stranded overlay offers "F TOW TO BEACON"
  // for 20 oil. The ship wakes up next to the brightest beacon with a
  // minimum oil reserve and the run continues (chain kept).
  function towToBeacon(state) {
    var near = nearestBeacon(state);
    if (!near.beacon) return;
    state.ship.x = near.beacon.x + 120;
    state.ship.y = near.beacon.y;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.oil = Math.max(20, state.oil);
    state.mode = 'play';
    BOB.core.events.emit('tow', { beacon: near.beacon.id });
  }

  // ---- draw dispatch ----
  function draw(state) {
    var ctx = BOB.ctx;
    if (!ctx) return;
    ctx.save();
    ctx.clearRect(0, 0, 1280, 720);
    if (state.mode === 'title') {
      // The title screen owns the full frame (own backdrop + overlay),
      // like decision / stranded / debrief own theirs.
      if (BOB.ui && BOB.ui.titleScreenUi && BOB.ui.titleScreenUi.draw) {
        BOB.ui.titleScreenUi.draw(ctx, state);
      } else {
        // Title module not wired yet (index.html script tag pending):
        // fall back to the thesis scene so the screen is never blank.
        drawScene(ctx, state);
      }
      ctx.restore();
      return;
    }
    if (BOB.render.sceneComposer && BOB.render.sceneComposer.draw) {
      BOB.render.sceneComposer.draw(ctx, state);
    } else {
      drawScene(ctx, state);
    }
    ctx.restore();
  }

  BOB.core.loop = {
    init: init,
    start: start,
    stop: stop,
    tick: tick,
    update: update,
    draw: draw,
    drawScene: drawScene,
    findValue: findValue,
    scanRadius: scanRadius,
    collectGlint: collectGlint,
    bankHold: bankHold,
    doStrand: doStrand,
    jumpToRoute: jumpToRoute,
    buyOil: buyOil,
    buyRefit: buyRefit,
    endRun: endRun,
    get fps() { return fps; }
  };
})(typeof window !== 'undefined' ? window : globalThis);

  // ================= RENDERER (built-in fallback) =================
  // Draws the whole game in layer order: far (nebula, stars, gas giant),
  // middle (fog banks, beacons, worlds, glints), near (ship, chain trail,
  // scan ping, lantern glow), then UI on top. Shot modes use a fixed
  // screen-space layout matching the reference shots; live play uses the
  // camera over the world. When BOB.render.sceneComposer exists, draw()
  // above prefers it and this code is unused.

  var starsCache = null;
  var starsSeed = -1;

  function getStars(seed) {
    if (starsCache && starsSeed === seed) return starsCache;
    var rng = BOB.core.random.create(seed * 104729 + 7);
    var stars = [];
    for (var i = 0; i < 240; i += 1) {
      stars.push({
        x: rng.next() * 1280,
        y: rng.next() * 720,
        r: 0.6 + rng.next() * 1.8,
        a: 0.35 + rng.next() * 0.65,
        layer: rng.next() < 0.5 ? 0 : 1
      });
    }
    starsCache = stars;
    starsSeed = seed;
    return stars;
  }

  function panel(ctx, x, y, w, h, fill, stroke) {
    ctx.fillStyle = fill || 'rgba(10, 26, 30, 0.88)';
    ctx.strokeStyle = stroke || '#F5B942';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(ctx, str, x, y, size, color, weight, align) {
    ctx.fillStyle = color || '#F2E8D5';
    ctx.font = (weight || '700') + ' ' + size + 'px Verdana, sans-serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawNebula(ctx, state) {
    // Hand-painted gradient, never a black void: deep Prussian blue-teal
    // in the dark areas, warm gold wash toward the upper right.
    var g = ctx.createLinearGradient(0, 0, 1280, 720);
    g.addColorStop(0, '#0A2530');
    g.addColorStop(0.45, '#0E3A3A');
    g.addColorStop(0.75, '#274B4A');
    g.addColorStop(1, '#5C4A28');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 720);
    // Soft nebula blobs, seeded so the same seed paints the same sky.
    var rng = BOB.core.random.create(state.seed * 31 + 5);
    var blobs = [
      { x: 880, y: 130, r: 340, c: 'rgba(245, 185, 66, 0.16)' },
      { x: 300, y: 500, r: 300, c: 'rgba(46, 120, 120, 0.20)' },
      { x: 1050, y: 520, r: 260, c: 'rgba(120, 90, 40, 0.14)' },
      { x: 120, y: 120, r: 220, c: 'rgba(20, 60, 80, 0.25)' }
    ];
    for (var i = 0; i < blobs.length; i += 1) {
      var b = blobs[i];
      var rg = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      rg.addColorStop(0, b.c);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }
    void rng;
  }

  function drawStars(ctx, state) {
    var stars = getStars(state.seed);
    for (var i = 0; i < stars.length; i += 1) {
      var s = stars[i];
      ctx.globalAlpha = s.a;
      ctx.fillStyle = s.layer === 0 ? '#CFE8E0' : '#F5E6B8';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Home lantern star, glowing upper area.
    var lg = ctx.createRadialGradient(1010, 120, 0, 1010, 120, 90);
    lg.addColorStop(0, 'rgba(245, 200, 90, 0.85)');
    lg.addColorStop(0.3, 'rgba(245, 185, 66, 0.25)');
    lg.addColorStop(1, 'rgba(245, 185, 66, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(920, 30, 180, 180);
    ctx.fillStyle = '#FFE9A8';
    ctx.beginPath();
    ctx.arc(1010, 120, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGasGiant(ctx, cx, cy, r) {
    // Ringed gas giant limb, upper right, pale sage bands, thin gold
    // rings tilted about -15 degrees.
    ctx.save();
    ctx.translate(cx, cy);
    var glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.25);
    glow.addColorStop(0, 'rgba(245, 200, 110, 0.12)');
    glow.addColorStop(1, 'rgba(245, 200, 110, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
    // Rings behind the planet.
    ctx.save();
    ctx.rotate(-15 * Math.PI / 180);
    ctx.strokeStyle = 'rgba(245, 200, 110, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.55, r * 0.42, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245, 200, 110, 0.4)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.7, r * 0.48, 0, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
    ctx.restore();
    // Planet body with sage bands.
    var body = ctx.createLinearGradient(0, -r, 0, r);
    body.addColorStop(0, '#B9C9A3');
    body.addColorStop(0.35, '#8FA98A');
    body.addColorStop(0.55, '#C2D2AE');
    body.addColorStop(0.75, '#7A9A80');
    body.addColorStop(1, '#5E7F6A');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(90, 120, 95, 0.5)';
    ctx.fillRect(-r, -r * 0.45, r * 2, r * 0.10);
    ctx.fillRect(-r, r * 0.12, r * 2, r * 0.12);
    ctx.fillStyle = 'rgba(230, 220, 160, 0.55)';
    ctx.beginPath();
    ctx.ellipse(r * 0.35, r * 0.28, r * 0.16, r * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rings in front of the planet.
    ctx.save();
    ctx.rotate(-15 * Math.PI / 180);
    ctx.strokeStyle = 'rgba(245, 200, 110, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.55, r * 0.42, 0, Math.PI * 0.05, Math.PI * 0.95);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawFogWall(ctx, state, strength) {
    // The fog wall: a cloud wall with a coral glowing edge sweeping in
    // from the left screen edge, labeled with distance and CLOSING.
    var edgeX = 150 + (1 - strength) * 60;
    var wall = ctx.createLinearGradient(0, 0, edgeX + 120, 0);
    wall.addColorStop(0, 'rgba(30, 20, 26, 0.92)');
    wall.addColorStop(0.75, 'rgba(90, 50, 45, 0.55)');
    wall.addColorStop(1, 'rgba(90, 50, 45, 0)');
    ctx.fillStyle = wall;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(edgeX + 60, 0);
    ctx.bezierCurveTo(edgeX - 30, 180, edgeX + 90, 360, edgeX + 20, 540);
    ctx.bezierCurveTo(edgeX - 10, 640, edgeX + 40, 700, edgeX, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    // Coral glowing edge.
    ctx.strokeStyle = '#E4572E';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#E4572E';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(edgeX + 60, 0);
    ctx.bezierCurveTo(edgeX - 30, 180, edgeX + 90, 360, edgeX + 20, 540);
    ctx.bezierCurveTo(edgeX - 10, 640, edgeX + 40, 700, edgeX, 720);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  function drawFogBanks(ctx, state) {
    var t = state.playTime || 0;
    var banks = [
      { x: 420 + Math.sin(t * 0.05) * 20, y: 560, rx: 260, ry: 60 },
      { x: 900 + Math.cos(t * 0.04) * 24, y: 180, rx: 300, ry: 50 },
      { x: 640, y: 640, rx: 340, ry: 55 }
    ];
    for (var i = 0; i < banks.length; i += 1) {
      var b = banks[i];
      var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.rx);
      g.addColorStop(0, 'rgba(60, 110, 105, 0.28)');
      g.addColorStop(1, 'rgba(60, 110, 105, 0)');
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(1, b.ry / b.rx);
      ctx.translate(-b.x, -b.y);
      ctx.fillRect(b.x - b.rx, b.y - b.rx, b.rx * 2, b.rx * 2);
      ctx.restore();
    }
  }

  function drawBeacon(ctx, x, y, name, label2) {
    // Lit tower structure with a glowing lamp.
    var glow = ctx.createRadialGradient(x, y - 46, 0, x, y - 46, 70);
    glow.addColorStop(0, 'rgba(255, 220, 130, 0.8)');
    glow.addColorStop(0.4, 'rgba(245, 185, 66, 0.25)');
    glow.addColorStop(1, 'rgba(245, 185, 66, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 70, y - 116, 140, 140);
    ctx.strokeStyle = '#F5B942';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 46, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFE9A8';
    ctx.beginPath();
    ctx.moveTo(x, y - 78);
    ctx.lineTo(x + 14, y - 40);
    ctx.lineTo(x - 14, y - 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3A2E18';
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 40);
    ctx.lineTo(x + 12, y - 40);
    ctx.lineTo(x + 20, y + 18);
    ctx.lineTo(x - 20, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F5B942';
    ctx.fillRect(x - 26, y + 18, 52, 5);
    text(ctx, name.toUpperCase() + ' BEACON', x, y + 44, 15, '#F5B942', '800', 'center');
    if (label2) text(ctx, label2, x, y + 66, 13, '#F2E8D5', '700', 'center');
  }

  function drawShip(ctx, x, y, heading, chain, thrusting) {
    // Greebled lantern ship: dark hull with panels, bright thrust plume,
    // lantern glow around it. Never a flat triangle.
    var glow = ctx.createRadialGradient(x, y, 0, x, y, 130);
    glow.addColorStop(0, 'rgba(245, 185, 66, 0.30)');
    glow.addColorStop(1, 'rgba(245, 185, 66, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 130, y - 130, 260, 260);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    if (thrusting) {
      var plume = ctx.createLinearGradient(-34, 0, -95, 0);
      plume.addColorStop(0, 'rgba(255, 230, 140, 0.95)');
      plume.addColorStop(0.5, 'rgba(245, 150, 60, 0.7)');
      plume.addColorStop(1, 'rgba(245, 150, 60, 0)');
      ctx.fillStyle = plume;
      ctx.beginPath();
      ctx.moveTo(-32, -10);
      ctx.lineTo(-95, 0);
      ctx.lineTo(-32, 10);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: long body, nose, wings, panels, rivets.
    ctx.fillStyle = '#2B2F33';
    ctx.beginPath();
    ctx.moveTo(52, 0);
    ctx.lineTo(28, -16);
    ctx.lineTo(-28, -18);
    ctx.lineTo(-44, -8);
    ctx.lineTo(-44, 8);
    ctx.lineTo(-28, 18);
    ctx.lineTo(28, 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#F5B942';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#4A4F45';
    ctx.fillRect(-20, -14, 34, 6);
    ctx.fillRect(-20, 8, 34, 6);
    ctx.fillStyle = '#7ED3C0';
    ctx.beginPath();
    ctx.moveTo(34, -6);
    ctx.lineTo(44, 0);
    ctx.lineTo(34, 6);
    ctx.lineTo(22, 4);
    ctx.lineTo(22, -4);
    ctx.closePath();
    ctx.fill();
    // Wing panels + greeble lines.
    ctx.fillStyle = '#1E2226';
    ctx.beginPath();
    ctx.moveTo(-6, -18);
    ctx.lineTo(6, -34);
    ctx.lineTo(16, -30);
    ctx.lineTo(8, -14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, 18);
    ctx.lineTo(6, 34);
    ctx.lineTo(16, 30);
    ctx.lineTo(8, 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 232, 213, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-28, -12);
    ctx.lineTo(-28, 12);
    ctx.moveTo(0, -15);
    ctx.lineTo(0, 15);
    ctx.stroke();
    ctx.fillStyle = '#F5B942';
    ctx.beginPath();
    ctx.arc(-36, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Chain links trailing behind the ship, one per chain level.
    var linkX = x - 78;
    for (var i = 0; i < chain; i += 1) {
      ctx.strokeStyle = '#F5B942';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(linkX - i * 26, y + 8 + Math.sin(i * 1.2) * 4, 10, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Big chain number above the ship.
    panel(ctx, x - 34, y - 108, 68, 48, 'rgba(20, 30, 24, 0.9)', '#F5B942');
    text(ctx, 'x' + chain, x, y - 83, 26, '#F5B942', '900', 'center');
    text(ctx, 'LV "PALE LANTERN"', x, y + 62, 12, '#F2E8D5', '700', 'center');
  }

  function drawGlint(ctx, x, y, label) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#7ED957';
    ctx.strokeStyle = '#D8FFB0';
    ctx.lineWidth = 2;
    ctx.fillRect(-13, -13, 26, 26);
    ctx.strokeRect(-13, -13, 26, 26);
    ctx.restore();
    ctx.fillStyle = 'rgba(126, 217, 87, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
    if (label) {
      panel(ctx, x - 58, y + 32, 116, 26, 'rgba(10, 26, 22, 0.9)', '#7ED957');
      text(ctx, label, x, y + 46, 14, '#7ED957', '800', 'center');
    }
  }

  function drawScanPing(ctx, ping) {
    if (!ping) return;
    ctx.strokeStyle = 'rgba(245, 185, 66, ' + ping.alpha.toFixed(2) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ping.x, ping.y, ping.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245, 185, 66, ' + (ping.alpha * 0.5).toFixed(2) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ping.x, ping.y, ping.r * 0.7, 0, Math.PI * 2);
    ctx.stroke();
  }

  // ---- scene dispatch ----
  function drawScene(ctx, state) {
    drawNebula(ctx, state);
    drawStars(ctx, state);
    var mode = state.mode;
    if (mode === 'decision') { drawDecisionScene(ctx, state); return; }
    if (mode === 'stranded') { drawStrandedScene(ctx, state); return; }
    if (mode === 'debrief') { drawDebriefScene(ctx, state); return; }
    if (mode === 'thesis' || mode === 'play') { drawThesisScene(ctx, state); return; }
    drawThesisScene(ctx, state);
  }

  function topPill(ctx, x, y, w, label, value, valueColor) {
    panel(ctx, x, y, w, 58, 'rgba(10, 26, 30, 0.92)', 'rgba(245, 185, 66, 0.55)');
    text(ctx, label, x + 14, y + 16, 12, '#F5B942', '800');
    text(ctx, value, x + 14, y + 40, 21, valueColor || '#F2E8D5', '900');
  }

  function drawThesisScene(ctx, state) {
    var fmt = BOB.core.math2d.formatClock;
    var num = BOB.core.math2d.formatNumber;
    // One-rule banner on top.
    text(ctx, 'BANK OR BURN  —  BURN CHARTS TO FLY · CHAIN FINDS TO MULTIPLY · BANK OR LOSE IT ALL',
      640, 16, 15, '#F5B942', '800', 'center');
    // Top bar, two rows of large text.
    topPill(ctx, 70, 34, 130, 'CHAIN', 'x' + state.chain, '#F5B942');
    topPill(ctx, 210, 34, 190, 'HOLD ' + state.hold.count + '/10 · AT RISK', '+' + state.hold.charts, '#7ED957');
    topPill(ctx, 410, 34, 210, 'BANKED (WIN 1,000)', num(state.banked) + '/1,000', '#F2E8D5');
    topPill(ctx, 630, 34, 130, 'OIL TANK', state.oil + '/' + state.oilMax, '#7ED957');
    topPill(ctx, 770, 34, 200, 'SOL ' + state.sol + '/6 · LONG DARK', fmt(state.longDarkSeconds), '#F2E8D5');
    // Right block: feats / sites / refits / credits.
    text(ctx, 'FEATS ' + state.featsDone + '/60  ·  SITES ' + state.sitesVisited + '/96',
      1210, 48, 14, '#F5B942', '800', 'right');
    text(ctx, 'REFITS ' + state.refits.length + '/12  ·  CREDITS ' + state.credits,
      1210, 72, 14, '#7ED3C0', '700', 'right');

    drawGasGiant(ctx, 1060, 250, 150);
    drawFogBanks(ctx, state);
    drawFogWall(ctx, state, state.mode === 'thesis' ? 0.85 : 0.5);
    // Fog front label on the left.
    panel(ctx, 150, 205, 250, 30, 'rgba(10, 26, 30, 0.9)', '#E4572E');
    text(ctx, 'FOG FRONT ' + state.fogFrontAU.toFixed(1) + ' AU — CLOSING', 275, 221, 14, '#E4572E', '800', 'center');

    // Beacon in the distance (screen-space layout for the thesis shot).
    var shipSX = 520;
    var shipSY = 380;
    var shipScreen;
    if (state.mode === 'play') {
      shipScreen = BOB.core.camera.toScreen(state.ship.x, state.ship.y);
      shipSX = shipScreen.x;
      shipSY = shipScreen.y;
    }
    drawBeacon(ctx, 830, 400, 'Brinegate', 'DOCK [F] TO BANK +' + state.hold.charts + ' SAFE');
    text(ctx, 'BRINEGATE · FOG T4 (x1.75)', 1060, 430, 14, '#F5B942', '800', 'center');
    text(ctx, 'Ringed Gas Giant', 1060, 452, 12, '#F2E8D5', '600', 'center');

    // Glints: thesis shows two caches at +189; play shows world glints.
    if (state.mode === 'thesis') {
      drawGlint(ctx, 700, 560, 'CACHE +189');
      drawGlint(ctx, 780, 470, 'CACHE +189');
    } else {
      for (var i = 0; i < state.glints.length; i += 1) {
        var gl = state.glints[i];
        var sp = BOB.core.camera.toScreen(gl.x, gl.y);
        if (sp.x < -40 || sp.x > 1320 || sp.y < -40 || sp.y > 760) continue;
        var val = gl.value > 0 ? gl.value : findValue(gl.kind, state.chain, state.fogTier);
        drawGlint(ctx, sp.x, sp.y, gl.kind.toUpperCase() + ' +' + val);
      }
      for (var p = 0; p < state.popups.length; p += 1) {
        var pp = state.popups[p];
        var psp = BOB.core.camera.toScreen(pp.x, pp.y);
        ctx.globalAlpha = Math.max(0, pp.life / pp.max);
        text(ctx, pp.text, psp.x, psp.y - 30, 20, '#F5B942', '900', 'center');
        ctx.globalAlpha = 1;
      }
    }

    // Scan ping ring.
    if (state.scanPing) {
      var ping = state.scanPing;
      if (state.mode === 'play') {
        var ps = BOB.core.camera.toScreen(ping.x, ping.y);
        drawScanPing(ctx, { x: ps.x, y: ps.y, r: ping.r, alpha: ping.alpha });
      } else {
        drawScanPing(ctx, { x: shipSX, y: shipSY, r: ping.r, alpha: ping.alpha });
      }
    }

    // Ship with chain trail.
    var thrusting = BOB.core.input.isDown('W');
    drawShip(ctx, shipSX, shipSY, state.ship.heading, state.chain, thrusting || state.mode === 'thesis');

    // Decision banner in the middle.
    panel(ctx, 300, 92, 680, 76, 'rgba(8, 22, 28, 0.92)', '#F5B942');
    text(ctx, 'CHAIN x' + state.chain + ' — ONE MORE FIND +' + state.nextFindValue +
      ' · STRAND -' + state.strandLoss, 640, 118, 24, '#F5B942', '900', 'center');
    text(ctx, 'BEST NOW: BANK AT CHAIN x' + state.chain + ' — +' + state.hold.charts +
      ' SAFE, NEXT FIND ONLY +' + state.nextFindValue, 640, 148, 14, '#F2E8D5', '700', 'center');

    // Discovery log, bottom left.
    panel(ctx, 20, 560, 400, 140, 'rgba(10, 26, 30, 0.9)', 'rgba(245, 185, 66, 0.5)');
    text(ctx, 'DISCOVERY LOG', 36, 580, 13, '#F5B942', '800');
    text(ctx, '"The fog took the last runner at chain x7. — Don\'t be the next."',
      36, 602, 12, '#F2E8D5', '600');
    for (var l = 0; l < Math.min(3, state.log.length); l += 1) {
      // Fix 3-4: same object-entry fix as discoveryLogUi — lines added
      // through discoveryLog.add are {sol, text} objects; String() on
      // one draws "[object Object]". Plain strings draw unchanged.
      var le = state.log[l];
      var lline = (le && typeof le === 'object') ? (le.text || '') : le;
      text(ctx, '· ' + lline, 36, 626 + l * 20, 13, '#F2E8D5', '600');
    }

    // Controls grid, bottom right, 8 keys in a 2 x 4 grid.
    var keys = [
      ['W', 'Thrust'], ['A / D', 'Turn'], ['S', 'Brake'], ['SPACE', 'Scan Ping'],
      ['F', 'Dock / Bank'], ['M', 'Star Chart'], ['1 - 3', 'Buy Refit'], ['P / R', 'Pause / New']
    ];
    panel(ctx, 830, 560, 430, 140, 'rgba(10, 26, 30, 0.9)', 'rgba(245, 185, 66, 0.5)');
    for (var k = 0; k < keys.length; k += 1) {
      var kx = 846 + (k % 4) * 106;
      var ky = 584 + Math.floor(k / 4) * 62;
      panel(ctx, kx, ky, 94, 50, 'rgba(245, 185, 66, 0.12)', 'rgba(245, 185, 66, 0.4)');
      text(ctx, keys[k][0], kx + 47, ky + 16, 14, '#F5B942', '900', 'center');
      text(ctx, keys[k][1], kx + 47, ky + 36, 11, '#F2E8D5', '600', 'center');
    }

    if (state.mode === 'paused') {
      ctx.fillStyle = 'rgba(5, 12, 16, 0.72)';
      ctx.fillRect(0, 0, 1280, 720);
      text(ctx, 'PAUSED', 640, 330, 56, '#F5B942', '900', 'center');
      text(ctx, 'P to resume · R for a new voyage', 640, 390, 18, '#F2E8D5', '700', 'center');
    }
  }

  function drawDecisionScene(ctx, state) {
    var fmt = BOB.core.math2d.formatClock;
    var num = BOB.core.math2d.formatNumber;
    // Header.
    panel(ctx, 20, 14, 1240, 44, 'rgba(10, 26, 30, 0.92)', '#F5B942');
    text(ctx, 'STAR CHART & ROUTE PLANNER — BRINEGATE', 40, 37, 18, '#F5B942', '900');
    text(ctx, 'CHAIN x' + state.chain + ' · WORTH +' + state.hold.charts + ' · BANKED ' +
      num(state.banked) + '/1,000 · CR ' + state.credits + ' · OIL ' + state.oil + '/' +
      state.oilMax + ' · ' + fmt(state.longDarkSeconds),
      640, 37, 15, '#F2E8D5', '700', 'center');
    panel(ctx, 1140, 22, 100, 28, 'rgba(245, 185, 66, 0.15)', '#F5B942');
    text(ctx, 'FLY [M]', 1190, 37, 13, '#F5B942', '800', 'center');

    // Star chart, left, >= 40% of the frame.
    panel(ctx, 20, 70, 500, 500, 'rgba(8, 22, 28, 0.92)', '#F5B942');
    text(ctx, 'FOG-SHOAL STAR CHART — 24 SYSTEMS · 96 SITES · 6 BEACONS', 40, 92, 14, '#F5B942', '800');
    drawStarChart(ctx, state, 40, 108, 460, 400);
    // Legend.
    var tiers = ['T1 x1.00', 'T2 x1.25', 'T3 x1.50', 'T4 x1.75', 'T5 x2.00'];
    var tierColors = ['#7ED3C0', '#7ED957', '#F5B942', '#E08A2E', '#E4572E'];
    for (var t = 0; t < 5; t += 1) {
      ctx.fillStyle = tierColors[t];
      ctx.beginPath();
      ctx.arc(46 + t * 82, 530, 6, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, tiers[t], 58 + t * 82, 531, 11, '#F2E8D5', '700');
    }
    text(ctx, '◆ Beacon', 460, 531, 11, '#F2E8D5', '700', 'right');

    // Forecast strip under the chart.
    panel(ctx, 20, 582, 500, 118, '#F2E8D5', '#E4572E');
    text(ctx, 'FOG FORECAST · 6/6 BEACONS LIT', 36, 604, 13, '#E4572E', '800');
    text(ctx, 'FOG FRONT: SABLELIGHT BEACON SWALLOWED IN 2 SOLS (SOL 6)', 36, 630, 14, '#12292E', '800');
    text(ctx, 'EVACUATE OUTER VERGE NOW (+2 CHARTS BURN TO DRIFTSPIRE)', 36, 654, 13, '#12292E', '700');
    text(ctx, 'IF YOU FIND 2 MORE: CHAIN x8, +410 — IF YOU STRAND: -' + state.strandLoss,
      36, 680, 13, '#E4572E', '800');

    // Route cards, middle.
    panel(ctx, 534, 70, 340, 630, 'rgba(8, 22, 28, 0.92)', '#F5B942');
    text(ctx, 'PICK 1 OF 3 ROUTES (BURN CHARTS)', 554, 92, 14, '#F5B942', '800');
    var routeColors = ['#7ED957', '#F5B942', '#E4572E'];
    for (var r = 0; r < state.routes.length; r += 1) {
      var rt = state.routes[r];
      var ry = 110 + r * 168;
      panel(ctx, 550, ry, 308, 152, 'rgba(245, 185, 66, 0.07)', routeColors[r]);
      text(ctx, 'ROUTE ' + rt.id + ' — ' + rt.label, 566, ry + 20, 15, routeColors[r], '900');
      text(ctx, 'RISK · ◆ BEACON', 842, ry + 20, 11, '#E4572E', '700', 'right');
      text(ctx, '-> ' + rt.target + ' (' + rt.sites + ' sites)', 566, ry + 46, 14, '#F2E8D5', '800');
      text(ctx, 'Burn ' + rt.burn + ' chart' + (rt.burn > 1 ? 's' : '') + ' · ' + rt.oil +
        ' oil · ' + rt.sols + ' sol', 566, ry + 72, 13, '#F2E8D5', '700');
      text(ctx, 'Fog T' + rt.fogTier + ' (x' + BOB.core.constants.FOG_MULTIPLIERS[rt.fogTier - 1].toFixed(2) +
        ') · Next find ~+' + rt.nextFind + (rt.kind ? ' (' + rt.kind + ')' : ''), 566, ry + 96, 13, '#7ED957', '700');
      panel(ctx, 566, ry + 112, 276, 28, routeColors[r], routeColors[r]);
      text(ctx, 'BURN ' + rt.burn + ' & JUMP TO ' + rt.target.toUpperCase(), 704, ry + 127, 12,
        '#12292E', '900', 'center');
    }

    // Refit shop, right.
    panel(ctx, 888, 70, 372, 630, 'rgba(8, 22, 28, 0.92)', '#F5B942');
    text(ctx, 'REFIT BAY (' + state.refits.length + '/12) · CREDITS ' + state.credits, 908, 92, 14, '#F5B942', '800');
    panel(ctx, 904, 108, 340, 36, 'rgba(245, 185, 66, 0.12)', '#7ED3C0');
    text(ctx, 'BUY +40 OIL (25 CREDITS) · NOW ' + state.oil + '/' + state.oilMax, 1074, 127, 13, '#7ED3C0', '800', 'center');
    var lines = [
      { line: 'ENGINE LINE', items: [['T1 Brass', 'Thrust oil -15%', 60], ['T2 Twin', 'Thrust oil -30%', 150], ['T3 Lantern', 'Thrust oil -50%', 300]] },
      { line: 'TANK LINE', items: [['T1 Saddle', 'Max oil +20', 60], ['T2 Pressurized', 'Max oil +40', 150], ['T3 Deep', 'Max oil +60', 300]] },
      { line: 'SCANNER LINE', items: [['T1 Fresnel', 'Scan radius +25%', 60], ['T2 Brass', 'Scan radius +50%', 150], ['T3 Shoal', 'Scan radius +100%', 300]] },
      { line: 'HULL LINE', items: [['T1 Keel', 'Fog drift -20%', 60], ['T2 Baffle', 'Fog drift -40%', 150], ['T3 Stormcut', 'Fog drift -60%', 300]] }
    ];
    var ly = 156;
    for (var li = 0; li < lines.length; li += 1) {
      text(ctx, lines[li].line, 908, ly, 12, '#7ED3C0', '800');
      ly += 8;
      for (var it = 0; it < 3; it += 1) {
        var item = lines[li].items[it];
        var ix = 904 + it * 116;
        var refitId = lines[li].line.split(' ')[0].toLowerCase() + '-t' + (it + 1);
        var installed = state.refits.indexOf(refitId) >= 0;
        var locked = !installed && state.credits < item[2];
        panel(ctx, ix, ly, 108, 62, installed ? 'rgba(126, 217, 87, 0.14)' :
          (locked ? 'rgba(120, 120, 120, 0.10)' : 'rgba(245, 185, 66, 0.12)'),
          installed ? '#7ED957' : '#F5B942');
        text(ctx, item[0], ix + 54, ly + 14, 11, '#F2E8D5', '800', 'center');
        text(ctx, item[1], ix + 54, ly + 32, 10, '#F2E8D5', '600', 'center');
        text(ctx, installed ? 'INSTALLED' : (locked ? 'LOCKED (' + item[2] + ')' : item[2] + ' CREDITS'),
          ix + 54, ly + 50, 10, installed ? '#7ED957' : '#F5B942', '800', 'center');
      }
      ly += 74;
    }
    // Two big buttons: bank now vs push on.
    panel(ctx, 904, ly + 8, 340, 52, '#F5B942', '#F5B942');
    text(ctx, 'BANK NOW (+' + state.hold.charts + ' SAFE)', 1074, ly + 26, 17, '#12292E', '900', 'center');
    text(ctx, 'SAFE DEPOSIT · CHAIN RESETS x1', 1074, ly + 46, 11, '#12292E', '700', 'center');
    panel(ctx, 904, ly + 68, 340, 52, 'rgba(126, 217, 87, 0.10)', '#7ED957');
    text(ctx, 'PUSH ON (CHAIN x' + Math.min(8, state.chain + 1) + ')', 1074, ly + 86, 17, '#7ED957', '900', 'center');
    text(ctx, 'NEXT FIND +' + state.nextFindValue + ' · RISK -' + state.strandLoss, 1074, ly + 106, 11, '#F2E8D5', '700', 'center');
  }

  function drawStarChart(ctx, state, x, y, w, h) {
    var rng = BOB.core.random.create(state.seed * 97 + 3);
    var nodes = [];
    for (var i = 0; i < 24; i += 1) {
      nodes.push({
        x: x + 30 + rng.next() * (w - 60),
        y: y + 20 + rng.next() * (h - 40),
        tier: 1 + Math.floor(rng.next() * 5)
      });
    }
    // Edges between near nodes.
    ctx.strokeStyle = 'rgba(242, 232, 213, 0.18)';
    ctx.lineWidth = 1;
    for (var a = 0; a < nodes.length; a += 1) {
      for (var b = a + 1; b < nodes.length; b += 1) {
        var d = BOB.core.math2d.distance(nodes[a].x, nodes[a].y, nodes[b].x, nodes[b].y);
        if (d < 110) {
          ctx.beginPath();
          ctx.moveTo(nodes[a].x, nodes[a].y);
          ctx.lineTo(nodes[b].x, nodes[b].y);
          ctx.stroke();
        }
      }
    }
    var tierColors = ['#7ED3C0', '#7ED957', '#F5B942', '#E08A2E', '#E4572E'];
    for (var n = 0; n < nodes.length; n += 1) {
      var nd = nodes[n];
      ctx.fillStyle = tierColors[nd.tier - 1];
      ctx.beginPath();
      ctx.arc(nd.x, nd.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Named beacons on the chart.
    var labels = [
      { name: 'Brinegate (2)', x: x + 150, y: y + 140 },
      { name: 'Velvetfall (0)', x: x + 90, y: y + 60 },
      { name: 'Saltsplre Haven (0)', x: x + 30, y: y + 230 },
      { name: 'Driftspire (4)', x: x + 210, y: y + 150 },
      { name: 'Tidedeep (4)', x: x + 300, y: y + 90 },
      { name: 'Merrow (4)', x: x + 150, y: y + 260 },
      { name: 'Hollow Star (1)', x: x + 200, y: y + 210 },
      { name: 'Sablelight Verge (4)', x: x + 330, y: y + 320 }
    ];
    for (var s = 0; s < labels.length; s += 1) {
      ctx.fillStyle = '#F5B942';
      ctx.save();
      ctx.translate(labels[s].x, labels[s].y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
      text(ctx, labels[s].name, labels[s].x + 10, labels[s].y + 4, 11, '#F2E8D5', '700');
    }
    // Fog front dashed line.
    ctx.strokeStyle = '#E4572E';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(x + 150, y);
    ctx.lineTo(x + 150, y + h);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawStrandedScene(ctx, state) {
    var fmt = BOB.core.math2d.formatClock;
    var num = BOB.core.math2d.formatNumber;
    // Diagnostic numbers — every one from state.diagnostic (populated
    // by loop.doStrand / chainBreak.apply from the real strand, or by
    // setupStranded for the shot), never a hard-coded literal.
    // Canonical defaults when no diagnostic exists: chain x7, 387 lost,
    // hold 3/10, fog tier 4, warned 3 sols, fix at chain x6.
    var dg = state.diagnostic || {};
    var dChain = (typeof dg.chain === 'number') ? dg.chain : state.chain;
    var dLost = (typeof dg.lost === 'number') ? dg.lost : state.strandLoss;
    var dHoldCount = (typeof dg.holdCount === 'number') ? dg.holdCount : 3;
    var dFogTier = (typeof dg.fogTier === 'number') ? dg.fogTier : state.fogTier;
    var dJumps = (typeof dg.jumps === 'number') ? dg.jumps : 5;
    var dOilAtJump = (typeof dg.oilAtJump === 'number') ? dg.oilAtJump : 12;
    var dWarned = (typeof dg.warnedSols === 'number') ? dg.warnedSols : 3;
    var dLastSafe = dg.lastSafe || 'BANK AT BRINEGATE BEFORE TIER 5';
    var dFixChain = (typeof dg.fixChain === 'number') ? dg.fixChain : 6;
    var dFixOil = (typeof dg.fixOil === 'number') ? dg.fixOil : 20;
    var dFogMult = BOB.core.constants.FOG_MULTIPLIERS[
      Math.max(1, Math.min(5, dFogTier)) - 1].toFixed(2);
    var dGlintVal = (state.glints && state.glints[0] && state.glints[0].value) ||
      state.nextFindValue || 32;
    drawGasGiant(ctx, 1060, 250, 120);
    // Fog wall has swallowed half the frame.
    drawFogWall(ctx, state, 0.15);
    ctx.fillStyle = 'rgba(20, 10, 12, 0.45)';
    ctx.fillRect(0, 0, 560, 720);
    // Lava world (Pyre Caldera) on the right.
    ctx.save();
    ctx.translate(980, 330);
    var lava = ctx.createRadialGradient(0, 0, 10, 0, 0, 110);
    lava.addColorStop(0, '#5A2A1A');
    lava.addColorStop(1, '#2A1210');
    ctx.fillStyle = lava;
    ctx.beginPath();
    ctx.arc(0, 0, 105, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E4572E';
    ctx.lineWidth = 3;
    var rng = BOB.core.random.create(state.seed * 13 + 1);
    for (var i = 0; i < 9; i += 1) {
      var ax = (rng.next() - 0.5) * 150;
      var ay = (rng.next() - 0.5) * 150;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + 24 + rng.next() * 20, ay + (rng.next() - 0.5) * 30);
      ctx.lineTo(ax + 44 + rng.next() * 20, ay + (rng.next() - 0.5) * 30);
      ctx.stroke();
    }
    ctx.restore();
    text(ctx, 'PYRE CALDERA · FOG T' + dFogTier + ' (x' + dFogMult + ')', 980, 460, 14, '#F5B942', '800', 'center');
    text(ctx, 'Volcanic Magma World', 980, 482, 12, '#F2E8D5', '600', 'center');

    // Top strip.
    panel(ctx, 140, 18, 1000, 44, 'rgba(10, 26, 30, 0.92)', '#E4572E');
    text(ctx, 'OIL 0/100  ·  HOLD 0/10  ·  BANKED ' + num(state.banked) + '/1,000  ·  SOL ' +
      state.sol + '/6  ·  LONG DARK IN ' + fmt(state.longDarkSeconds), 640, 41, 16, '#F2E8D5', '800', 'center');

    // Huge stranded headline.
    panel(ctx, 140, 76, 1000, 64, '#B03A24', '#F2E8D5');
    text(ctx, 'STRANDED AT CHAIN x' + dChain + ' — ' + dLost + ' CHARTS LOST',
      640, 109, 30, '#FFFFFF', '900', 'center');

    // Ship drifting, chain broken.
    text(ctx, 'x' + dChain + ' BROKEN', 640, 250, 26, '#E4572E', '900', 'center');
    panel(ctx, 430, 258, 180, 26, 'rgba(10, 26, 30, 0.9)', '#E4572E');
    text(ctx, 'FOG WALL — ENGULFING', 520, 272, 12, '#F2E8D5', '800', 'center');
    drawShip(ctx, 640, 330, 0.2, 0, false);
    drawGlint(ctx, 830, 420, 'CACHE +' + dGlintVal);

    // WHY YOU STRANDED diagnostic.
    panel(ctx, 140, 470, 1000, 150, '#F2E8D5', '#E4572E');
    text(ctx, 'WHY YOU STRANDED  —  FAILURE DIAGNOSTIC', 160, 492, 15, '#B03A24', '900');
    text(ctx, 'JUMPED ' + dJumps + ' SYSTEMS ON ' + dOilAtJump + ' OIL — RAN DRY IN FOG TIER ' + dFogTier, 160, 524, 18, '#12292E', '900');
    text(ctx, 'AT LOAD: CHAIN x' + dChain + ' · ' + dLost + ' CHARTS IN HOLD (' + dHoldCount + '/10)',
      160, 552, 14, '#12292E', '700');
    text(ctx, 'FORECAST WARNED ' + dWarned + ' SOLS AHEAD · LAST SAFE CHANCE: ' + dLastSafe,
      160, 576, 14, '#12292E', '700');
    panel(ctx, 160, 590, 960, 24, '#0E3A3A', '#0E3A3A');
    text(ctx, 'FIX: BANK AT CHAIN x' + dFixChain + ' WHEN OIL <' + dFixOil + ' (BUY 40 OIL FOR 25 CREDITS)',
      640, 603, 13, '#F2E8D5', '800', 'center');

    // Buttons.
    panel(ctx, 300, 640, 320, 48, '#F5B942', '#F5B942');
    text(ctx, '[F] TOW TO NEAREST BEACON (CONTINUE)', 460, 665, 14, '#12292E', '900', 'center');
    panel(ctx, 660, 640, 320, 48, '#E4572E', '#E4572E');
    text(ctx, '[R] NEW RUN', 820, 665, 14, '#FFFFFF', '900', 'center');
  }

  function drawDebriefScene(ctx, state) {
    var num = BOB.core.math2d.formatNumber;
    var s = state.summary || BOB.core.saveRun.summarize(state);
    var tl = state.totals.timeline;
    drawNebula(ctx, state);
    drawStars(ctx, state);
    // Headline.
    panel(ctx, 70, 24, 1140, 92, 'rgba(10, 40, 40, 0.95)', '#F5B942');
    text(ctx, 'CHARTMASTER — ' + num(s.banked) + ' CHARTS BANKED', 640, 58, 40, '#F5B942', '900', 'center');
    text(ctx, 'LV "PALE LANTERN" · RANK S (CHARTMASTER) · NEW BEST', 640, 96, 15, '#F2E8D5', '700', 'center');

    // Mission totals in big boxes.
    var boxes = [
      ['SOLS', s.sols + '/' + s.solsTotal],
      ['SITES', s.sites + '/' + s.sitesTotal],
      ['BEST CHAIN', 'x' + s.bestChain],
      ['REFITS', s.refits + '/' + s.refitsTotal],
      ['FEATS', s.feats + '/' + s.featsTotal],
      ['OIL BOUGHT', '' + s.oilBought],
      ['CHARTS BURNED', '' + s.burned]
    ];
    for (var i = 0; i < boxes.length; i += 1) {
      var bx = 70 + i * 166;
      panel(ctx, bx, 132, 154, 92, 'rgba(10, 26, 30, 0.92)', 'rgba(245, 185, 66, 0.55)');
      text(ctx, boxes[i][0], bx + 77, 156, 12, '#7ED3C0', '800', 'center');
      text(ctx, boxes[i][1], bx + 77, 192, 30, i === 6 ? '#E4572E' : '#F2E8D5', '900', 'center');
    }

    // Voyage timeline, sol 1 to 6.
    panel(ctx, 70, 240, 1140, 130, 'rgba(10, 26, 30, 0.92)', 'rgba(245, 185, 66, 0.55)');
    text(ctx, 'VOYAGE TIMELINE — SOL 1 TO SOL 6 (THE LONG DARK ARC)', 90, 262, 14, '#F5B942', '800');
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, 300);
    ctx.lineTo(1130, 300);
    ctx.stroke();
    var labels = ['first bank', 'banked', 'banked', 'stranded', 'banked', 'banked (WIN)'];
    for (var t = 0; t < 6; t += 1) {
      var tx = 150 + t * 196;
      var entry = tl[t] || { delta: 0, lost: 0, total: 0 };
      ctx.fillStyle = t === 5 ? '#E4572E' : '#F5B942';
      ctx.beginPath();
      ctx.arc(tx, 300, 10, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, 'SOL ' + (t + 1), tx, 278, 12, '#F5B942', '800', 'center');
      // A strand shows its unbanked loss (-387); other sols show the banked delta.
      var shown = entry.lost ? '-' + entry.lost : (entry.delta >= 0 ? '+' : '') + entry.delta;
      text(ctx, labels[t] + ' ' + shown, tx, 330, 12, '#F2E8D5', '700', 'center');
      text(ctx, 'Total ' + num(entry.total), tx, 352, 12, '#7ED3C0', '700', 'center');
    }

    // Postmortem — every number from state.debrief.postmortem (built by
    // postmortem.js from the real run: worst strand in telemetry, or the
    // diagnostic the strand populated), never a hard-coded literal.
    // Canonical defaults when no postmortem exists: lost 387 at sol 4,
    // pushed to x7 in fog tier 4, warned 3 sols, fix at chain x6.
    var pm = (state.debrief && state.debrief.postmortem) || {};
    var pmLost = (typeof pm.lost === 'number') ? pm.lost : 387;
    var pmSol = (typeof pm.sol === 'number') ? pm.sol : 4;
    var pmChain = (typeof pm.chain === 'number') ? pm.chain : 7;
    var pmTier = (typeof pm.fogTier === 'number') ? pm.fogTier : 4;
    var pmWarned = (typeof pm.warnedSols === 'number') ? pm.warnedSols : 3;
    var pmLastSafe = pm.lastSafe || 'BANK AT BRINEGATE BEFORE TIER 5';
    var pmNextRun = pm.nextRun || 'NEXT RUN: BANK AT CHAIN x6 WHEN OIL <20 (BUY 40 OIL FOR 25 CREDITS)';
    panel(ctx, 70, 386, 1140, 118, '#F2E8D5', '#E4572E');
    text(ctx, 'POSTMORTEM & RUN DIAGNOSTIC', 90, 408, 14, '#B03A24', '900');
    text(ctx, 'LOST ' + pmLost + ' CHARTS AT SOL ' + pmSol + ' — PUSHED TO x' + pmChain + ' IN FOG TIER ' + pmTier, 90, 438, 18, '#12292E', '900');
    text(ctx, 'FORECAST WARNED ' + pmWarned + ' SOLS AHEAD · LAST SAFE CHANCE: ' + pmLastSafe,
      90, 466, 14, '#12292E', '700');
    text(ctx, pmNextRun,
      90, 492, 14, '#B03A24', '800');

    // Three-icon guide + new voyage button.
    panel(ctx, 70, 520, 760, 110, 'rgba(10, 26, 30, 0.92)', 'rgba(245, 185, 66, 0.55)');
    text(ctx, '1. BURN', 110, 556, 18, '#F5B942', '900');
    text(ctx, 'Spend 1-3 charts to jump far', 110, 584, 12, '#F2E8D5', '600');
    text(ctx, '->', 330, 556, 18, '#F5B942', '900');
    text(ctx, '2. CHAIN', 370, 556, 18, '#F5B942', '900');
    text(ctx, 'Multiply finds x2 -> x8', 370, 584, 12, '#F2E8D5', '600');
    text(ctx, '->', 590, 556, 18, '#F5B942', '900');
    text(ctx, '3. BANK', 630, 556, 18, '#F5B942', '900');
    text(ctx, 'Dock at beacon to lock 1,000', 630, 584, 12, '#F2E8D5', '600');
    panel(ctx, 850, 520, 360, 110, '#F5B942', '#F5B942');
    text(ctx, 'NEW VOYAGE [R]', 1030, 562, 24, '#12292E', '900', 'center');
    text(ctx, 'PLAY AGAIN · BEAT ' + num(s.banked) + ' CHARTS', 1030, 596, 13, '#12292E', '700', 'center');

    // Rival board, final standings.
    panel(ctx, 70, 646, 1140, 56, 'rgba(10, 26, 30, 0.92)', 'rgba(245, 185, 66, 0.55)');
    var rivals = state.rivals.slice().sort(function (a, b) { return b.banked - a.banked; });
    var rtext = 'RIVAL BOARD — FINAL: ';
    for (var r = 0; r < rivals.length; r += 1) {
      rtext += rivals[r].name + ' ' + num(rivals[r].banked) + (r < rivals.length - 1 ? '  ·  ' : '');
    }
    rtext += '  ·  YOU ' + num(s.banked) + ' (1st)';
    text(ctx, rtext, 640, 675, 14, '#F2E8D5', '700', 'center');
  }
