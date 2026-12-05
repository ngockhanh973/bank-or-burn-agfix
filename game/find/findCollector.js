'use strict';
/* BANK OR BURN — find collector.
   Collects a find on contact: value = kind base x the CURRENT chain
   level x fog multiplier, then chain +1 (cap x8). The find is priced
   at the chain it is collected at, before this find raises the chain:
   a Cache (base 18) at chain x6 in fog tier 4 (x1.75) is worth
   18 x 6 x 1.75 = 189 — the reference +189. First find of a run is
   at chain x1, so it is naturally x1 with no special case.
   Fog multipliers: T1 1.0, T2 1.25, T3 1.5, T4 1.75, T5 2.0.
   Emits 'find' with {kind, base, chain, fog, value}. Tier bases are
   the audited ones: Glint 9, Cache 18, Relic 32, Wonder 52. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  var FOG_MUL = [1, 1, 1.25, 1.5, 1.75, 2.0];
  function fogMul(tier) { return FOG_MUL[Math.max(1, Math.min(5, tier || 1))]; }
  function emit(state, name, payload) {
    if (BOB.events && BOB.events.emit) BOB.events.emit(name, payload);
    if (!state.eventLog) state.eventLog = [];
    state.eventLog.push({ name: name, payload: payload });
  }
  function valueFor(kindBase, chain, fogTier) {
    return Math.round(kindBase * chain * fogMul(fogTier));
  }
  function collect(state, site) {
    if (!site || site.found) return null;
    var kinds = BOB.findKinds;
    var kind = kinds ? kinds.byId(site.kindId) : null;
    var base = kind ? kind.base : (site.base || 9);
    // Price the find at the CURRENT chain, then raise the chain.
    var chain = state.chain || 1;
    var value = valueFor(base, chain, state.fogTier || 1);
    var newChain = Math.min(8, chain + 1);
    state.chain = newChain;
    if ((state.totals || {}).bestChain !== undefined) {
      state.totals.bestChain = Math.max(state.totals.bestChain, newChain);
    }
    if (!state.hold) state.hold = { charts: 0, count: 0, max: 10 };
    state.hold.charts += value;
    state.hold.count = Math.min(10, state.hold.count + 1);
    site.found = true;
    if (!state.siteIds) state.siteIds = {};
    state.siteIds[site.id] = true;
    state.sitesVisited = Object.keys(state.siteIds).length;
    if (BOB.discoveryLog) BOB.discoveryLog.add(state,
      (site.systemName || '') + ' ' + (kind ? kind.name : 'find') +
      ' +' + value + ' at chain x' + chain);
    if (BOB.findPopups) BOB.findPopups.spawn(state, site.x, site.y, '+' + value);
    // P2 (verdict L8): the discovery moment. The banner module reads
    // this and shows one huge "FOUND THE ..." headline with the real
    // value and the formula that priced it. The kind name comes from
    // the catalog entry, the tier from its tier field (lowercase here;
    // the banner capitalises it for the FIND_BASE lookup). Expires 4 s
    // after the collect, against playTime; the staged thesis shot sets
    // its own discovery with no expiry, so this never clears it.
    var fogTierNow = state.fogTier || 1;
    state.discovery = {
      name: kind ? kind.name : 'find',
      kind: kind ? kind.tier : 'cache',
      base: base, value: value, chain: chain,
      fogMult: fogMul(fogTierNow),
      until: (state.playTime || 0) + 4
    };
    emit(state, 'find', { kind: site.kindId, base: base, chain: chain,
      fog: state.fogTier || 1, value: value, siteId: site.id });
    return { value: value, chain: newChain, pricedAt: chain, kind: site.kindId };
  }
  function nextFindPreview(state, site) {
    var kinds = BOB.findKinds;
    var kind = site && kinds ? kinds.byId(site.kindId) : null;
    var base = kind ? kind.base : 18;
    // Priced at the CURRENT chain (the chain this find would be
    // collected at), before it raises the chain.
    return valueFor(base, state.chain || 1, state.fogTier || 1);
  }
  BOB.findCollector = {
    collect: collect, valueFor: valueFor, nextFindPreview: nextFindPreview, fogMul: fogMul,
    init: function (state) {
      if (!state.hold) state.hold = { charts: 0, count: 0, max: 10 };
      if (state.chain === undefined) state.chain = 1;
      return state;
    },
    update: function (dt, state) { return state; }
  };
})();
