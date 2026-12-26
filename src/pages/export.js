/* Guideline card: the artifact a reader takes away. */
(function () {
  'use strict';
  var CS = window.CS, A = CS.analysis, U = CS.ui;

  function download(name, type, text) {
    var url = URL.createObjectURL(new Blob([text], { type: type }));
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  CS.pages.export = function (view, app) {
    var store = app.store;

    function reviewsHtml(list) {
      if (!list.length) {
        return '<p class="empty">You have not reviewed any scene yet. The tables above cover all 24. <a href="#/lab">Try a scene and record one</a>.</p>';
      }
      return '<div class="scroll"><table class="left"><thead><tr><th>Scene</th><th>Level</th><th>Verdict</th><th>Decision</th><th>Target signal</th><th class="noprint">Remove</th></tr></thead><tbody>' +
        list.map(function (r) {
          return '<tr><th scope="row"><a href="#/lab?scene=' + r.scene + '&level=' + r.level + '">' + r.scene + '. ' + U.esc(r.label) + '</a></th>' +
            '<td>L' + r.level + '</td><td>' + A.STATE_WORDS[r.verdict] + '</td><td><b>' + r.decision + '</b></td>' +
            '<td>' + r.targetSignalBefore + ' to ' + r.targetSignalAfter + '</td>' +
            '<td class="noprint"><button type="button" data-remove="' + (r.scene - 1) + ':' + r.level + '" aria-label="Remove review of scene ' + r.scene + ' at L' + r.level + '">Remove</button></td></tr>';
        }).join('') + '</tbody></table></div>';
    }

    function render() {
      var art = A.artifact(store.get().decisions);
      view.innerHTML =
        '<section class="sheet-paper">' +
          '<div class="actions noprint"><button type="button" class="go" id="print">Print or save as PDF</button>' +
          '<button type="button" class="quiet" id="json">Download JSON</button><button type="button" class="quiet" id="csv">Download CSV</button></div>' +
          '<article class="guideline">' +
          '<h1 tabindex="-1">Checklist: did your picture keep what matters?</h1>' +
          '<p>Use this on a picture or worksheet you have simplified. It is a check on the picture, not advice about a person.</p>' +
          '<ul class="checklist">' + A.CHECKLIST.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul>' +
          '<p class="note">' + art.qualifier + '</p>' +
          '<h2>Limits</h2><ul class="limits">' + art.limits.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>' +
          '<h2>Your reviews</h2>' + reviewsHtml(art.reviews) +
          U.more('Strongest setting with no target flag, scene by scene', '<p>From the 24 drawn scenes. \u201cNone\u201d means even light simplifying left it unsure.</p>' +
          '<ul class="passes">' + A.scenes.map(function (_, i) {
            var p = A.passLevel(i);
            return '<li><a href="#/lab?scene=' + (i + 1) + '&level=' + (p || 1) + '">' + U.esc(U.sceneName(i)) + '</a> <b>' + (p ? A.LEVELS[p] : 'None') + '</b></li>';
          }).join('') + '</ul>' +
          '<p>' + art.scope + '</p>') +
          U.more('The level each scene kind passes',
          '<div class="scroll"><table class="left kinds"><caption>Each cell counts scenes of that kind at strength L1, L2 or L3. A kind passes a level only if every scene is less cluttered and unflagged.</caption>' +
          '<thead><tr><th>Scene kind</th><th>Scenes</th><th>L1</th><th>L2</th><th>L3</th><th>Guidance</th></tr></thead><tbody>' +
          art.kinds.map(function (k) {
            return '<tr><th scope="row">' + k.name + '</th><td data-label="Scenes">' + k.scenes + '</td>' + k.byLevel.map(function (c, l) {
              return '<td data-label="L' + (l + 1) + '"' + (c.lost ? ' class="bad"' : '') + '>' + [[c.clearer, 'not flagged'], [c.abstain, 'unsure'], [c.lost, 'lost']].filter(function (x) { return x[0]; })
                .map(function (x) { return x[0] + ' ' + x[1]; }).join(', ') + '</td>';
            }).join('') + '<td class="guide">' + k.guidance + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<p><b>' + art.qualifier + '</b></p>') +
          U.more('Averages across all 24', '<div class="scroll">' + U.levelTable('Mean change from L0, and verdict counts.') + '</div>') +
          '<p>' + art.footer + ' ' + U.cite(6) + '</p>' +
          '<p class="note">Checksum ' + art.checksum + ' (detects an accidental edit; it is not a signature). Reviewed by: ______________</p>' +
          '</article>' +
        '</section>';
    }

    view.addEventListener('click', onClick);
    function onClick(e) {
      var b = e.target.closest('button');
      if (!b) return;
      var decisions = store.get().decisions;
      if (b.id === 'print') window.print();
      if (b.id === 'json') download('clearscene-guideline.json', 'application/json', JSON.stringify(A.artifact(decisions), null, 2) + '\n');
      if (b.id === 'csv') download('clearscene-evaluations.csv', 'text/csv', A.toCSV(decisions));
      if (b.hasAttribute('data-remove')) {
        var p = b.getAttribute('data-remove').split(':');
        store.unrecord(+p[0], +p[1]);
        render();
        view.querySelector('h1').focus();
      }
    }

    render();
    return { update: render, destroy: function () { view.removeEventListener('click', onClick); } };
  };
})();
