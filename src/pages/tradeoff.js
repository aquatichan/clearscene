/* Chart: one row per scene, one column per strength, so nothing can overlap. */
(function () {
  'use strict';
  var CS = window.CS, A = CS.analysis, U = CS.ui;
  var LOST = { erased: 'Deleted', color: 'Blends in', polarity: 'Flipped' };
  var SYMBOL = { clearer: '\u2713', abstain: '?', 'signal-lost': '\u00d7' };

  function word(o) {
    return o.verdict.state === 'clearer' ? 'Not flagged' : o.verdict.state === 'abstain' ? 'Unsure' : LOST[o.verdict.rule];
  }

  CS.pages.tradeoff = function (view) {
    var lost = [1, 2, 3].map(function (l) { return A.countsAt(l).lost; });
    view.innerHTML =
      '<section class="sheet-paper">' +
        '<h1 tabindex="-1">Average clutter falls at every step. Targets are flagged lost only at the last.</h1>' +
        '<p class="note">One row per synthetic scene. Read across, and select a cell to open it.</p>' +
        '<p class="key"><span class="cell clearer">\u2713 Not flagged</span><span class="cell abstain">? Unsure, a person should check</span><span class="cell signal-lost">\u00d7 Lost</span></p>' +
        '<table class="grid-chart">' +
          '<caption class="sr">Under each strength: how far outlines fell on average (edge density), and how many targets were lost.</caption>' +
          '<thead><tr><th scope="col">Scene</th>' + [1, 2, 3].map(function (l) {
            return '<th scope="col">' + A.LEVELS[l] + '<small>\u2212' + A.meansAt(l)[0].cut + '% outlines</small><small>' + lost[l - 1] + ' lost</small></th>';
          }).join('') + '</tr></thead>' +
          A.kindReport().map(function (k) {
            return '<tbody><tr class="group"><th colspan="4" scope="colgroup">' + k.name +
              (k.levels[2].lost ? ', built to fail at the strongest setting' : '') + '</th></tr>' +
              k.scenes.map(function (i) {
                return '<tr><th scope="row">' + U.esc(U.sceneName(i)) + '</th>' + [1, 2, 3].map(function (l) {
                  var o = A.outcome(i, l), state = o.verdict.state;
                  return '<td><a class="cell ' + state + '" href="#/lab?scene=' + (i + 1) + '&level=' + l + '" aria-label="' +
                    U.esc(A.scenes[i].label + ', ' + A.LEVELS[l] + ': ' + word(o)) + '"><span aria-hidden="true">' + SYMBOL[state] + '</span> <span' + (state === 'clearer' ? ' class="sr"' : '') + '>' + word(o) + '</span></a></td>';
                }).join('') + '</tr>';
              }).join('') + '</tbody>';
          }).join('') +
        '</table>' +
        '<p class="note">' + A.QUALIFIER + ' Not flagged does not mean easy to find.</p>' +
        U.more('How much of this is by design', '<p>' + A.DESIGN + '</p>') +
      '</section>';

    return { update: function () {}, destroy: function () {} };
  };
})();
