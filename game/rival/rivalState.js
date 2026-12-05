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
        loops: 0
      };
    });
    state.rivalLeader = null;
    return state.rivals;
  }

  // Standings including the player, sorted best-first by banked total.
  // Player entry uses the same shape so the board can render one list.
  function standings(state) {
    var rows = (state.rivals || []).map(function (r) {
      return { id: r.id, name: r.name, color: r.color, banked: r.banked, isPlayer: false };
    });
    rows.push({
      id: 'player',
      name: 'YOU — LV "PALE LANTERN"',
      color: '#f5b942',
      banked: state.banked || 0,
      isPlayer: true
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
  function addBanked(state, rivalId, amount, chain) {
    var list = state.rivals || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === rivalId) {
        list[i].banked += amount;
        list[i].bankedThisSol += amount;
        list[i].loops += 1;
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
        emit('rival', { name: list[i].name, total: list[i].banked, stranded: true, lost: lost });
        return list[i];
      }
    }
    return null;
  }

  // Called at the start of each new sol: per-sol counters reset, totals stay.
  function newSol(state) {
    (state.rivals || []).forEach(function (r) { r.bankedThisSol = 0; });
  }

  function emit(name, payload) {
    if (BOB.events && BOB.events.emit) BOB.events.emit(name, payload);
  }

  BOB.rivalState.init = init;
  BOB.rivalState.standings = standings;
  BOB.rivalState.leader = leader;
  BOB.rivalState.playerGap = playerGap;
  BOB.rivalState.addBanked = addBanked;
  BOB.rivalState.recordStrand = recordStrand;
  BOB.rivalState.newSol = newSol;
})();
