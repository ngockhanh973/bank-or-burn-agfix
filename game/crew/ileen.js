// ileen.js — Ileen Voss, "Fears the Dark".
// Rule (ARCHITECTURE.md): in fog tier 4 and above, her fear costs the run
// extra oil — unless the ship is near a lit beacon, where the lamp calms
// her and the cost stops. The effect is real: oil modules read
// ileen.extraOilPerSecond(state) and subtract it from the tank every tick,
// so a long tier-4 crossing with no beacon in reach genuinely drains oil
// and can strand a run that would otherwise make it. Numbers: +1.0 oil/s
// on top of the 1 oil/s thrust cost (thrust in deep fog costs double while
// she is afraid). Near a lit beacon means distance to the nearest lit
// beacon <= 260 world units (state.nearestLitBeaconDist, maintained by the
// beacon module; if it is absent we fall back to state.nearLitBeacon).
// Emits 'crew' when fear starts and when it ends; writes a log line each
// time so the trigger is visible in the discovery log.
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.ileen = BOB.ileen || {};

  var FEAR_TIER = 4; // fog tier 4 and above
  var EXTRA_OIL_PER_SECOND = 1.0;
  var BEACON_CALM_DIST = 260; // world units to a lit beacon

  function init(state) {
    var m = BOB.crew ? BOB.crew.member(state, 'ileen') : null;
    if (m) { m.fearActive = false; m.extraOilSpent = 0; }
  }

  function isNearLitBeacon(state) {
    if (typeof state.nearLitBeacon === 'boolean') return state.nearLitBeacon;
    if (typeof state.nearestLitBeaconDist === 'number') {
      return state.nearestLitBeaconDist <= BEACON_CALM_DIST;
    }
    // No beacon data yet (e.g. before the beacon module runs): not calm.
    return false;
  }

  function isAfraid(state) {
    if ((state.fogTier || 1) < FEAR_TIER) return false;
    return !isNearLitBeacon(state);
  }

  // Extra oil burn this tick, in oil per second. Oil modules call this.
  function extraOilPerSecond(state) {
    return isAfraid(state) ? EXTRA_OIL_PER_SECOND : 0;
  }

  // update(dt, state): drain the extra oil for real and flip the active
  // flag + log lines on transitions. Only runs while the ship is flying
  // (mode 'play'); docked, the lamp is lit and she is calm by definition.
  function update(dt, state) {
    var m = BOB.crew ? BOB.crew.member(state, 'ileen') : null;
    if (!m) return;
    var afraid = state.mode === 'play' ? isAfraid(state) : false;
    if (afraid && !m.fearActive) {
      m.fearActive = true;
      m.active = true;
      BOB.crew.log(state, 'ILEEN: "The dark is too thick — I can hear it." (+1 oil/s in fog T4+)');
      BOB.crew.emit('crew', { member: 'Ileen Voss', trait: 'Fears the Dark', on: true });
    } else if (!afraid && m.fearActive) {
      m.fearActive = false;
      m.active = false;
      BOB.crew.log(state, 'ILEEN: "Lamp light. We are safe for now." (fear eased)');
      BOB.crew.emit('crew', { member: 'Ileen Voss', trait: 'Fears the Dark', on: false });
    }
    if (afraid && typeof state.oil === 'number' && dt > 0) {
      var drain = EXTRA_OIL_PER_SECOND * dt;
      state.oil = Math.max(0, state.oil - drain);
      m.extraOilSpent += drain;
    }
  }

  BOB.ileen.init = init;
  BOB.ileen.update = update;
  BOB.ileen.isAfraid = isAfraid;
  BOB.ileen.isNearLitBeacon = isNearLitBeacon;
  BOB.ileen.extraOilPerSecond = extraOilPerSecond;
  BOB.ileen.FEAR_TIER = FEAR_TIER;
  BOB.ileen.EXTRA_OIL_PER_SECOND = EXTRA_OIL_PER_SECOND;
  BOB.ileen.BEACON_CALM_DIST = BEACON_CALM_DIST;
})();
