'use strict';
/* BANK OR BURN — feat tracker.
   Checks feats on every event (find / bank / strand / sol / refit / burn
   / oil / skip / rival / crew). Keeps run counters in state.featStats so
   conditions are evaluated from real play, not from the HUD. */
(function () {
  var BOB = window.BOB = window.BOB || {};
  function stats(state) {
    if (!state.featStats) state.featStats = {
      finds: 0, chain8Runs: 0, bankedTotal: 0, strands: 0, strandLossMax: 0,
      burned: 0, farBurns: 0, oilBought: 0, systemsSeen: {}, kinds: {},
      strandedOnce: false, bankedAfterStrand: 0, oilZeroBanked: false
    };
    return state.featStats;
  }
  function check(state) {
    var cat = BOB.featsCatalog;
    if (!cat) return [];
    var s = stats(state);
    var done = [];
    function tryFeat(id, ok) {
      if (!ok) return;
      if (BOB.featProgress && BOB.featProgress.done(state, id)) return;
      var res = BOB.featRewards ? BOB.featRewards.award(state, id) : null;
      if (res && res.ok) done.push(id);
    }
    var chain = state.chain || 1;
    var systemsSeen = Object.keys(s.systemsSeen).length;
    tryFeat('first-find', s.finds >= 1);
    tryFeat('find-10', s.finds >= 10);
    tryFeat('find-25', s.finds >= 25);
    tryFeat('find-40', s.finds >= 40);
    tryFeat('chain-2', chain >= 2); tryFeat('chain-3', chain >= 3);
    tryFeat('chain-4', chain >= 4); tryFeat('chain-5', chain >= 5);
    tryFeat('chain-6', chain >= 6); tryFeat('chain-7', chain >= 7);
    tryFeat('chain-8', chain >= 8);
    tryFeat('bank-100', (state.lastBank || 0) >= 100);
    tryFeat('bank-250', (state.lastBank || 0) >= 250);
    tryFeat('bank-500', (state.lastBank || 0) >= 500);
    tryFeat('bank-1000', s.bankedTotal >= 1000);
    tryFeat('bank-500-total', s.bankedTotal >= 500);
    tryFeat('bank-no-strand', state.mode === 'debrief' && s.strands === 0 && s.bankedTotal > 0);
    tryFeat('site-10', (state.sitesVisited || 0) >= 10);
    tryFeat('site-21', (state.sitesVisited || 0) >= 21);
    tryFeat('site-30', (state.sitesVisited || 0) >= 30);
    tryFeat('site-50', (state.sitesVisited || 0) >= 50);
    tryFeat('system-6', systemsSeen >= 6);
    tryFeat('system-12', systemsSeen >= 12);
    tryFeat('system-24', systemsSeen >= 24);
    tryFeat('sol-3', (state.sol || 1) >= 3);
    tryFeat('sol-6', (state.sol || 1) >= 6);
    tryFeat('fog-3', (state.fogTier || 1) >= 3);
    tryFeat('fog-4', (state.fogTier || 1) >= 4);
    tryFeat('fog-5', (state.fogTier || 1) >= 5);
    tryFeat('fog-5-bank', state.lastBankFog === 5);
    tryFeat('refit-1', (state.refitsInstalled || []).length >= 1);
    tryFeat('refit-2', (state.refitsInstalled || []).length >= 2);
    tryFeat('refit-5', (state.refitsInstalled || []).length >= 5);
    tryFeat('refit-12', (state.refitsInstalled || []).length >= 12);
    tryFeat('refit-engine-3', (BOB.refitState ? BOB.refitState.tierOf(state, 'engine') : 0) >= 3);
    tryFeat('refit-tank-3', (BOB.refitState ? BOB.refitState.tierOf(state, 'tank') : 0) >= 3);
    tryFeat('refit-scanner-3', (BOB.refitState ? BOB.refitState.tierOf(state, 'scanner') : 0) >= 3);
    tryFeat('refit-hull-3', (BOB.refitState ? BOB.refitState.tierOf(state, 'hull') : 0) >= 3);
    tryFeat('oil-buy-40', s.oilBought >= 40);
    tryFeat('oil-buy-118', s.oilBought >= 118);
    tryFeat('oil-low-20', state.oilLowFind === true);
    tryFeat('oil-zero-survive', s.oilZeroBanked === true);
    tryFeat('burn-1', s.burned >= 1);
    tryFeat('burn-15', s.burned >= 15);
    tryFeat('burn-far', s.farBurns >= 1);
    tryFeat('strand-1', s.strands >= 1);
    tryFeat('strand-369', s.strandLossMax >= 369);
    tryFeat('recover-strand', s.bankedAfterStrand >= 200);
    tryFeat('glint-10', (s.kinds.glint || 0) >= 10);
    tryFeat('cache-10', (s.kinds.cache || 0) >= 10);
    tryFeat('relic-5', (s.kinds.relic || 0) >= 5);
    tryFeat('wonder-1', (s.kinds.wonder || 0) >= 1);
    tryFeat('wonder-3', (s.kinds.wonder || 0) >= 3);
    var n = BOB.featProgress ? BOB.featProgress.count(state) : 0;
    tryFeat('feat-10', n >= 10); tryFeat('feat-29', n >= 29);
    tryFeat('feat-40', n >= 40); tryFeat('feat-60', n >= 60);
    tryFeat('rival-lead', state.rivalLead === true);
    tryFeat('crew-ileen', state.ileenTriggered === true);
    tryFeat('skip-1', (state.skips || 0) >= 1);
    return done;
  }
  function onEvent(state, name, payload) {
    var s = stats(state);
    payload = payload || {};
    if (name === 'find') {
      s.finds += 1;
      if (payload.chain === 8) s.chain8Runs += 1;
      if (payload.siteId) {
        var site = (state.sites || []).filter(function (x) { return x.id === payload.siteId; })[0];
        if (site) { s.systemsSeen[site.systemId] = true; s.kinds[site.tier] = (s.kinds[site.tier] || 0) + 1; }
      }
      if ((state.oil || 0) < 20) state.oilLowFind = true;
    }
    if (name === 'bank') {
      s.bankedTotal += payload.amount || 0;
      state.lastBank = payload.amount || 0;
      state.lastBankFog = state.fogTier || 1;
      if (s.strandedOnce) s.bankedAfterStrand += payload.amount || 0;
      if ((state.oil || 0) === 0) s.oilZeroBanked = true;
    }
    if (name === 'strand') {
      s.strands += 1; s.strandedOnce = true;
      s.strandLossMax = Math.max(s.strandLossMax, payload.holdLost || 0);
    }
    if (name === 'jump') {
      s.burned += payload.burned || 0;
      if ((payload.burned || 0) >= 3) s.farBurns += 1;
    }
    if (name === 'skip') { state.skips = (state.skips || 0) + 1; }
    return check(state);
  }
  BOB.featTracker = {
    check: check, onEvent: onEvent, stats: stats,
    init: function (state) {
      stats(state);
      if (BOB.events && BOB.events.on) {
        ['find', 'bank', 'strand', 'jump', 'refit', 'sol', 'skip', 'rival', 'crew'].forEach(function (ev) {
          BOB.events.on(ev, function (p) { onEvent(state, ev, p || {}); });
        });
      }
      return state;
    },
    update: function (dt, state) { return state; }
  };
})();
