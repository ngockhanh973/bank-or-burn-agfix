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
  var RIVALS = [
    {
      id: 'sable',
      name: 'Sable Quinn',
      callsign: 'THE PATIENT EYE',
      flavor: 'Banks at chain x4, every time. Never strands, never leads by much.',
      skill: 0.92,
      color: '#7fd4c1',
      ship: 'K-7 "QUIET LEDGER"'
    },
    {
      id: 'joren',
      name: 'Joren Hale',
      callsign: 'KINDLING',
      flavor: 'Burns charts like kindling to chase fog tier 5. Wins big or strands.',
      skill: 1.08,
      color: '#f5b942',
      ship: 'K-3 "SHORT FUSE"'
    },
    {
      id: 'tess',
      name: 'Tess Marrow',
      callsign: 'SECOND LIGHT',
      flavor: 'Never banks twice at the same beacon. The fog has never caught her.',
      skill: 1.0,
      color: '#e4572e',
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

  // One-line flavor for the debrief board, e.g. "Sable Quinn — THE PATIENT EYE".
  function tagline(rival) {
    return rival.name + ' — ' + rival.callsign;
  }

  BOB.rivalNames.all = all;
  BOB.rivalNames.byId = byId;
  BOB.rivalNames.byName = byName;
  BOB.rivalNames.tagline = tagline;
  BOB.rivalNames.COUNT = RIVALS.length;
})();
