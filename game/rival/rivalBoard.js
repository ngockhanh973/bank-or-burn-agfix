// rivalBoard.js — the rival standings panel (render only, never writes).
// Two modes, both drawn in a caller-supplied rect so the panel can never
// overlap the 4-shot layouts on its own:
//   'debrief'  — full standings table (rank, name, banked) for shot 4. The
//                scene composer places it in the strip the debrief layout
//                reserves under the voyage timeline; it draws nothing if
//                the rect is missing.
//   'forecast' — one live gap line for the forecast panel (shot 2):
//                "YOU LEAD VEXA MARLOWE BY 234 — BANK IT BEFORE SHE CATCHES UP"
//                or the mirror line when a rival leads. Same numbers as the
//                board: both read state.rivals + state.banked, never a copy.
// Colors come from the ARCHITECTURE.md palette: lantern gold #F5B942,
// cream panel #F2E8D5, deep teal #0E3A3A, coral threat #E4572E. No emoji.
(function () {
  var BOB = (window.BOB = window.BOB || {});
  BOB.rivalBoard = BOB.rivalBoard || {};

  var GOLD = '#f5b942';
  var CREAM = '#f2e8d5';
  var TEAL = '#0e3a3a';
  var CORAL = '#e4572e';
  var PANEL = 'rgba(10, 34, 34, 0.92)';

  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = PANEL;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, h, 8);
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

  // The live gap line. Pure function of state: returns the exact string the
  // forecast panel shows, so forecast code and the board can never disagree.
  function gapLine(state) {
    var gap = BOB.rivalState.playerGap(state);
    if (!gap.rival) return 'NO RIVAL HAS BANKED YET — SET THE PACE.';
    var n = Math.abs(gap.gap);
    if (gap.gap > 0) {
      return 'YOU LEAD ' + gap.rival.name.toUpperCase() + ' BY ' + n +
        ' — BANK IT BEFORE THEY CATCH UP.';
    }
    if (gap.gap < 0) {
      return gap.rival.name.toUpperCase() + ' LEADS YOU BY ' + n +
        ' — PUSH ONE MORE LOOP OR BANK NOW.';
    }
    return 'YOU ARE TIED WITH ' + gap.rival.name.toUpperCase() + ' — NEXT BANK TAKES THE LEAD.';
  }

  function drawDebrief(ctx, state, rect) {
    var rows = BOB.rivalState.standings(state);
    panel(ctx, rect.x, rect.y, rect.w, rect.h);
    var pad = 16;
    var x = rect.x + pad;
    var y = rect.y + 24;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('RIVAL STANDINGS — CHART-RUNNERS, FINAL', x, y);
    var rowH = (rect.h - 44) / rows.length;
    // Two-line rows when the rect has room (rowH >= 30): line 1 is rank /
    // name / banked, line 2 is what the rival did on the sol that just
    // ended ("BANKED +148" / "STRANDED — LOST 300", from the sim, via
    // rivalState.standings). In a short rect the status appends to the
    // name line instead, so it never collides with the banked column.
    var twoLine = rowH >= 30;
    rows.forEach(function (row, i) {
      var ry = rect.y + 44 + rowH * i + rowH / 2;
      var nameY = twoLine ? ry - 7 : ry;
      var bankedY = nameY;
      ctx.font = 'bold 15px sans-serif';
      ctx.fillStyle = row.isPlayer ? GOLD : CREAM;
      ctx.fillText('#' + row.rank, x, nameY);
      ctx.fillText(row.name, x + 44, nameY);
      ctx.textAlign = 'right';
      ctx.fillStyle = row.isPlayer ? GOLD : row.color;
      ctx.fillText(row.banked.toLocaleString('en-US') + ' CHARTS', rect.x + rect.w - pad, bankedY);
      ctx.textAlign = 'left';
      if (row.status && !row.isPlayer) {
        ctx.font = 'bold 11px sans-serif';
        ctx.fillStyle = row.stranded ? CORAL : '#9fc6b8';
        if (twoLine) {
          ctx.fillText(row.status, x + 44, ry + 12);
        } else if (ctx.measureText) {
          // Single-line fallback: append only if it fits before the
          // right-aligned banked total.
          var nameW = ctx.measureText(row.name).width;
          var statusW = ctx.measureText('  ' + row.status).width;
          var bankedW = ctx.measureText(row.banked.toLocaleString('en-US') + ' CHARTS').width;
          if (x + 44 + nameW + statusW < rect.x + rect.w - pad - bankedW - 12) {
            ctx.fillText(row.status, x + 44 + nameW, nameY);
          }
        }
      }
      if (row.isPlayer) {
        ctx.fillStyle = GOLD;
        ctx.fillRect(x, ry + rowH / 2 - 4, rect.w - pad * 2, 1);
      }
    });
  }

  function drawForecast(ctx, state, rect) {
    var line = gapLine(state);
    var leading = (BOB.rivalState.playerGap(state).gap || 0) < 0;
    panel(ctx, rect.x, rect.y, rect.w, rect.h);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = leading ? CORAL : GOLD;
    ctx.font = 'bold 13px sans-serif';
    wrapText(ctx, line, rect.x + 14, rect.y + rect.h / 2, rect.w - 28, 17);
  }

  function wrapText(ctx, text, x, y, maxW, lineH) {
    var words = text.split(' ');
    var lines = [''];
    words.forEach(function (w) {
      var test = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && lines[lines.length - 1]) {
        lines.push(w);
      } else {
        lines[lines.length - 1] = test;
      }
    });
    var startY = y - ((lines.length - 1) * lineH) / 2;
    lines.forEach(function (ln, i) { ctx.fillText(ln, x, startY + i * lineH); });
  }

  // draw(ctx, state, rect, mode). mode 'debrief' | 'forecast'. Render only.
  function draw(ctx, state, rect, mode) {
    if (!ctx || !state || !rect) return;
    if (!state.rivals || !state.rivals.length) return;
    if (mode === 'forecast') drawForecast(ctx, state, rect);
    else drawDebrief(ctx, state, rect);
  }

  BOB.rivalBoard.draw = draw;
  BOB.rivalBoard.gapLine = gapLine;
  // Last-sol status for one rival ("BANKED +148" / "STRANDED — LOST 300").
  BOB.rivalBoard.statusLine = function (rival) {
    return BOB.rivalState ? BOB.rivalState.statusLine(rival) : 'NO BANK YET';
  };
})();
