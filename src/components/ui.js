/* Small shared markup helpers. */
(function () {
  'use strict';
  var CS = window.CS;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function cite(n) {
    return '<a class="cite" href="#/method?ref=' + n + '" aria-label="Reference ' + n + '">[' + n + ']</a>';
  }
  function pct(before, after) {
    if (!before) return '0.0%';
    var p = (after - before) / before * 100;
    return (p > 0.05 ? '+' : p < -0.05 ? '\u2212' : '') + Math.abs(p).toFixed(1) + '%';
  }
  function words(reason) { return reason.replace(/>=/g, '\u2265 ').replace(/<=/g, '\u2264 ').replace(/\(>50%\)/, '(over 50%)'); }
  function sceneName(i) { return (i + 1) + '. ' + CS.analysis.scenes[i].label; }

  /* Levels as columns, measures and verdict counts as rows. */
  function levelTable(caption) {
    var A = CS.analysis;
    var means = [1, 2, 3].map(function (l) { return A.meansAt(l); });
    var counts = [1, 2, 3].map(function (l) { return A.countsAt(l); });
    function row(name, cells) {
      return '<tr><th scope="row">' + name + '</th>' + cells.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>';
    }
    return '<table class="levels-table"><caption>' + caption + ' Percentages are how far each measure fell from the original.</caption><thead><tr><th>Measure</th><th>L1</th><th>L2</th><th>L3</th></tr></thead><tbody>' +
      means[0].map(function (m, k) {
        return row(m.name + '<small>' + m.hint + '</small>', means.map(function (x) { return '\u2212' + x[k].cut + '%'; }));
      }).join('') +
      [['clearer', 'Less cluttered, not flagged (scenes of 24)'], ['abstain', 'Unsure, a person should check (abstain)'], ['lost', 'Target lost (scenes of 24)']].map(function (v) {
        return row(v[1], counts.map(function (c) { return c[v[0]]; }));
      }).join('') + '</tbody></table>';
  }

  // Secondary text, one click away.
  function more(summary, html) { return '<details class="more"><summary>' + summary + '</summary>' + html + '</details>'; }

  CS.ui = { more: more, levelTable: levelTable, esc: esc, cite: cite, pct: pct, words: words, sceneName: sceneName };
  CS.pages = {};
})();
