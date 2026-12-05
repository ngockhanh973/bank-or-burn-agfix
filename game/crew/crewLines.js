// crewLines.js — the log lines spoken when a crew trait triggers.
// One function per trigger, each returning the exact line that goes into
// state.log. The trait modules (ileen/bram/yuki) call these so the wording
// lives in exactly one place: change a line here and every trigger that
// uses it changes with it. Lines are written as the crew member speaking
// (first person, one sentence) plus the mechanical effect in parentheses,
// so a player reading the discovery log learns both the story and the rule.
// No emoji. Numbers in the lines come from the trait constants, never
// typed twice: pass the value in, do not hard-code it here.
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.crewLines = BOB.crewLines || {};

  function ileenFearStarts(extraOilPerSecond, fogTier) {
    return 'ILEEN: "The dark is too thick — I can hear it." (+' +
      extraOilPerSecond + ' oil/s in fog T' + fogTier + '+)';
  }

  function ileenFearEnds() {
    return 'ILEEN: "Lamp light. We are safe for now." (fear eased)';
  }

  function ileenFearCostTick(extraOilTotal) {
    return 'ILEEN: fear has cost ' + Math.round(extraOilTotal) + ' oil so far this run.';
  }

  function bramFreeWarning() {
    return 'BRAM: "I was already awake. No alarm oil spent." (first strand warning free)';
  }

  function bramPaidWarning(cost, countThisSol) {
    return 'BRAM: "Again? The alarm drinks oil." (-' + cost +
      ' oil, warning ' + countThisSol + ' this sol)';
  }

  function yukiNightScan(multiplier, sol) {
    return 'YUKI: "Night is when I see best." (scan radius x' +
      multiplier + ' on sol ' + sol + ')';
  }

  function yukiDayScan() {
    return 'YUKI: "Daylight dulls my eyes. Night will be sharper."';
  }

  // Generic entry point: lineFor(trigger, data) so callers that only know
  // a trigger name can still get the right line.
  function lineFor(trigger, data) {
    data = data || {};
    switch (trigger) {
      case 'ileen-fear-start': return ileenFearStarts(data.extraOilPerSecond || 1, data.fogTier || 4);
      case 'ileen-fear-end': return ileenFearEnds();
      case 'ileen-fear-cost': return ileenFearCostTick(data.extraOilTotal || 0);
      case 'bram-free': return bramFreeWarning();
      case 'bram-paid': return bramPaidWarning(data.cost || 2, data.countThisSol || 2);
      case 'yuki-night': return yukiNightScan(data.multiplier || 1.5, data.sol || 1);
      case 'yuki-day': return yukiDayScan();
      default: return '';
    }
  }

  BOB.crewLines.ileenFearStarts = ileenFearStarts;
  BOB.crewLines.ileenFearEnds = ileenFearEnds;
  BOB.crewLines.ileenFearCostTick = ileenFearCostTick;
  BOB.crewLines.bramFreeWarning = bramFreeWarning;
  BOB.crewLines.bramPaidWarning = bramPaidWarning;
  BOB.crewLines.yukiNightScan = yukiNightScan;
  BOB.crewLines.yukiDayScan = yukiDayScan;
  BOB.crewLines.lineFor = lineFor;
})();
