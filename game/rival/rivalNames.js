// rivalNames.js — names + flavor for the three rival chart-runners.
// Fresh lines, written from ARCHITECTURE.md + the reference shots only.
// Rivals are chart-runners like the player: they fly the same fog, bank the
// same charts, and strand the same way. Their names must never collide with
// the crew (Ileen Voss is crew, so no rival is a Voss).
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.rivalNames = BOB.rivalNames || {};

  // skill: relative earning power vs the player's expected net/loop (~240).
  // 1.00 = an average runner, above = faster, below = slower. The numbers
  // are tuning, not banked totals: totals always come from rivalAi sim.
  //
  // TUNE — expected banked at sol 4 must land on the thesis shot values
  // (Vexa 512 / Corin 388 / Juno 291, player banked 775, gap 263).
  // Rivals earn no bank interest (mechanic #5 is the Brinegate
  // account only), so this tuning is unchanged by it.
  // One sol of sim pays E[net] = (277 x fogTier - 30) x 0.6 x skill, kept
  // with probability 0.92 (8% strand wipes the sol). A live run reaches
  // sol 4 after 3 advances (sols 2/3/4, fog tiers 2/3/4), so
  //   E[banked at sol 4] = 0.92 x (189.75 + 231.30 + 272.85) x skill
  //                      = 638.4 x skill.
  // Hence skill = target / 638.4: Vexa 512 -> 0.80, Corin 388 -> 0.61,
  // Juno 291 -> 0.46 (expected 511 / 389 / 294, within a few charts of
  // the shot; the live game varies around those means by seed/strand).
  // The shot itself stays hard-set in gameState.setupThesis — the sim is
  // tuned to reproduce it, not to read it.
  var RIVALS = [
    {
      id: 'vexa',
      name: 'Vexa Marlowe',
      callsign: 'THE LONG GAME',
      flavor: 'Banks at chain x4, every time. Never strands, never leads by much.',
      skill: 0.80,
      color: '#E4572E',
      ship: 'K-7 "QUIET LEDGER"'
    },
    {
      id: 'corin',
      name: 'Corin Ash',
      callsign: 'KINDLING',
      flavor: 'Burns charts like kindling to chase fog tier 5. Wins big or strands.',
      skill: 0.61,
      color: '#7ED957',
      ship: 'K-3 "SHORT FUSE"'
    },
    {
      id: 'juno',
      name: 'Juno Reyes',
      callsign: 'SECOND LIGHT',
      flavor: 'Never banks twice at the same beacon. The fog has never caught her.',
      skill: 0.46,
      color: '#7FB3D5',
      ship: 'K-9 "WAYWARD LAMP"'
    }
  ];

  function all() {
    // Return copies so no caller can mutate the master table.
    return RIVALS.map(function (r) {
      return {
        id: r.id,
        name: r.name,
        callsign: r.callsign,
        flavor: r.flavor,
        skill: r.skill,
        color: r.color,
        ship: r.ship
      };
    });
  }

  function byId(id) {
    for (var i = 0; i < RIVALS.length; i++) {
      if (RIVALS[i].id === id) return all()[i];
    }
    return null;
  }

  function byName(name) {
    for (var i = 0; i < RIVALS.length; i++) {
      if (RIVALS[i].name === name) return all()[i];
    }
    return null;
  }

  // One-line flavor for the debrief board, e.g. "Vexa Marlowe — THE LONG GAME".
  function tagline(rival) {
    return rival.name + ' — ' + rival.callsign;
  }

  BOB.rivalNames.all = all;
  BOB.rivalNames.byId = byId;
  BOB.rivalNames.byName = byName;
  BOB.rivalNames.tagline = tagline;
  BOB.rivalNames.COUNT = RIVALS.length;
})();
