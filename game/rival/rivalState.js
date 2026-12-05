// rivalState.js — the three rivals and their banked totals, held on state.
// State shape (ARCHITECTURE.md, verbatim field name): state.rivals is an
// array of three entries, each { id, name, banked }. Extra per-rival fields
// (bankedThisSol, bestChain, strands, color, callsign) are bookkeeping the
// board and the AI need; the banked total is the only score that matters.
// Totals are NEVER hard-coded here: init() zeroes them and rivalAi grows
// them sol by sol from the seeded sim. A fresh run with seed 1 therefore
// always produces the same standings, and a screenshot never shows a
// number that the sim did not earn.
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.rivalState = BOB.rivalState || {};

  function init(state) {
    var defs = BOB.rivalNames.all();
    state.rivals = defs.map(function (d) {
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
        // Last-sol status, for the board: what this rival did on the sol
        // that just ended. Set by addBanked/recordStrand, NOT reset by
        // newSol — the board shows it all through the following sol.
        lastGain: 0,
        lastStranded: false,
        lastLost: 0
      };
    });
    state.rivalLeader = null;
    // Sites rivals have taken (Fix 1): {siteKey: {by, byName, sol}}.
    // The leader claims one chart-visible system per sol (rivalAi); the
    // star chart dims it and the route planner flags routes to it.
    // Keyed by canonical name — 'Sablelight Verge' on the chart is
    // graph id 'Sablelight' (see canonName). Fresh runs start empty;
    // shot states never run rivalState.init, so every reader must treat
    // a missing takenSites as {}.
    state.takenSites = {};
    refreshDerived(state);
    return state.rivals;
  }

  // Standings including the player, sorted best-first by banked total.
  // Player entry uses the same shape so the board can render one list.
  function standings(state) {
    var rows = (state.rivals || []).map(function (r) {
      return { id: r.id, name: r.name, color: r.color, banked: r.banked, isPlayer: false, status: statusLine(r), stranded: !!r.lastStranded };
    });
    rows.push({
      id: 'player',
      name: 'YOU — LV "PALE LANTERN"',
      color: '#f5b942',
      banked: state.banked || 0,
      isPlayer: true,
      status: null,
      stranded: false
    });
    rows.sort(function (a, b) { return b.banked - a.banked; });
    rows.forEach(function (row, i) { row.rank = i + 1; });
    return rows;
  }

  // The leading rival (not the player). Null until anyone has banked.
  function leader(state) {
    var best = null;
    (state.rivals || []).forEach(function (r) {
      if (!best || r.banked > best.banked) best = r;
    });
    return best && best.banked > 0 ? best : null;
  }

  // Signed gap: positive means the player leads the best rival by that much.
  function playerGap(state) {
    var lead = leader(state);
    if (!lead) return { rival: null, gap: state.banked || 0 };
    return { rival: lead, gap: (state.banked || 0) - lead.banked };
  }

  // Add banked charts to one rival (called only by rivalAi). Emits 'rival'
  // so the log / board can react without calling rivalAi directly.
  // Matched by stable id, never by index: a roster entry without an id
  // used to match the first rival (undefined === undefined) and pile all
  // three rivals' gains onto Vexa on a time-skip. Entries always carry
  // an id now (rivalNames / makeRivals); an unknown id is a no-op.
  function addBanked(state, rivalId, amount, chain) {
    var list = state.rivals || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === rivalId) {
        list[i].banked += amount;
        list[i].bankedThisSol += amount;
        list[i].loops += 1;
        list[i].lastGain = amount;
        list[i].lastStranded = false;
        list[i].lastLost = 0;
        if (chain && chain > list[i].bestChain) list[i].bestChain = chain;
        emit('rival', { name: list[i].name, total: list[i].banked, gained: amount });
        return list[i];
      }
    }
    return null;
  }

  function recordStrand(state, rivalId, lost) {
    var list = state.rivals || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === rivalId) {
        list[i].strands += 1;
        list[i].bankedThisSol = 0;
        list[i].lastGain = 0;
        list[i].lastStranded = true;
        list[i].lastLost = lost;
        emit('rival', { name: list[i].name, total: list[i].banked, stranded: true, lost: lost });
        return list[i];
      }
    }
    return null;
  }

  // Canonical site key: the star chart names a system 'Sablelight
  // Verge' / 'Saltsplre Haven' while the graph id (and the burn
  // executor, which strips ' Verge' the same way) uses 'Sablelight' /
  // 'Saltsplre'. Strip the suffix so one key matches the chart, the
  // graph and the frozen routes.
  function canonName(name) {
    return String(name == null ? '' : name).replace(/ (Verge|Haven)$/, '');
  }

  // Record that a rival has taken a site. First claim wins; a second
  // claim on the same site (or an unknown rival id) is a no-op returning
  // null. Emits 'rival' with tookSite so the log/board can react.
  // Returns the entry {by, byName, sol}, or null.
  function claimSite(state, rivalId, siteName, sol) {
    if (!state || !siteName) return null;
    if (!state.takenSites) state.takenSites = {};
    var key = canonName(siteName);
    if (!key || state.takenSites[key]) return null;
    var rival = null;
    var list = state.rivals || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === rivalId) { rival = list[i]; break; }
    }
    if (!rival) return null;
    var entry = { by: rival.id, byName: rival.name, sol: sol || state.sol || 1 };
    state.takenSites[key] = entry;
    emit('rival', { name: rival.name, total: rival.banked, tookSite: key, sol: entry.sol });
    return entry;
  }

  // The taken entry for a site (any name form), or null when free.
  function isSiteTaken(state, siteName) {
    if (!state || !state.takenSites || !siteName) return null;
    return state.takenSites[canonName(siteName)] || null;
  }

  // Called at the start of each new sol: per-sol counters reset, totals stay.
  // lastGain / lastStranded / lastLost are deliberately NOT reset here:
  // they describe the sol that just ended, and the board shows them
  // through the whole following sol until the next advance overwrites them.
  function newSol(state) {
    (state.rivals || []).forEach(function (r) { r.bankedThisSol = 0; });
  }

  // One-line status for the board, from the sol that just ended:
  // "BANKED +148", "STRANDED — LOST 300", or "NO BANK YET" before sol 2.
  function statusLine(rival) {
    if (!rival) return 'NO BANK YET';
    if (rival.lastStranded) return 'STRANDED — LOST ' + (rival.lastLost || 0);
    if (rival.lastGain > 0) return 'BANKED +' + rival.lastGain;
    return 'NO BANK YET';
  }

  // Derived standings, refreshed after every sim advance (and at init):
  // rivals stay sorted leader-first (banked desc, skill desc, id asc —
  // the skill tie-break keeps the canonical Vexa/Corin/Juno order while
  // all totals are still 0), and state.rivalLeader is the true leader.
  // NOTE: state.rivalGap is deliberately NOT cached here. The forecast
  // panel prefers a cached rivalGap when one exists, and a cached value
  // goes stale the moment the player banks between sol advances — the
  // panel would then show yesterday's gap. With no cached value the
  // panel falls back to banked - rivals[0].banked, computed live from
  // the sim's true leader (rivals[0] after this sort). The board's
  // gapLine likewise computes playerGap(state) live. Any caller that
  // needs the gap must read it live, never from a stored copy.
  function refreshDerived(state) {
    var list = state.rivals || [];
    list.sort(function (a, b) {
      if (b.banked !== a.banked) return b.banked - a.banked;
      if ((b.skill || 0) !== (a.skill || 0)) return (b.skill || 0) - (a.skill || 0);
      if (a.id < b.id) return -1;
      if (a.id > b.id) return 1;
      return 0;
    });
    state.rivalLeader = leader(state);
  }

  function emit(name, payload) {
    // The live bus is BOB.core.events (events.js) — BOB.events was never
    // defined, so emitting on it alone reaches nobody (telemetryRecorder
    // records 'rival' on the core bus; see its note). Fall back to
    // BOB.events so a future alias still works.
    var bus = (BOB.core && BOB.core.events) || BOB.events;
    if (bus && bus.emit) bus.emit(name, payload);
  }

  BOB.rivalState.init = init;
  BOB.rivalState.canonName = canonName;
  BOB.rivalState.claimSite = claimSite;
  BOB.rivalState.isSiteTaken = isSiteTaken;
  BOB.rivalState.standings = standings;
  BOB.rivalState.leader = leader;
  BOB.rivalState.playerGap = playerGap;
  BOB.rivalState.addBanked = addBanked;
  BOB.rivalState.recordStrand = recordStrand;
  BOB.rivalState.newSol = newSol;
  BOB.rivalState.statusLine = statusLine;
  BOB.rivalState.refreshDerived = refreshDerived;
})();
