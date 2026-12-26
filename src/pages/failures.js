/* Failures: the nine losses, by mechanism, with a before/after divider. */
(function () {
  'use strict';
  var CS = window.CS, A = CS.analysis, S = CS.scene, U = CS.ui;

  CS.pages.failures = function (view, app) {
    var store = app.store;
    var groups = A.lostGroups();
    var lost = groups.reduce(function (all, g) { return all.concat(g.scenes); }, []);
    var chosen = lost.indexOf(store.get().scene) >= 0 ? store.get().scene : lost[0];

    view.innerHTML =
      '<section class="sheet-paper">' +
        '<h1 tabindex="-1">Nine lost targets, three causes.</h1>' +
        '<p class="note">All nine happen at the strongest setting (L3). Drag the red line to compare. ' + A.QUALIFIER + ' The scene kinds were designed to expose these three causes.</p>' +
        '<h2>How a target counts as lost</h2>' +
        '<p>ClearScene has a \u201cstands out\u201d score: how different the target\u2019s shade is from the background, plus how different its color is from the closest other object. ' +
        'In ' + A.scoreRoseCount() + ' of the 9 that score went up, because the background turned lighter or the shades were pushed apart. The score cannot see everything, so three rules decide:</p>' +
        '<ul class="limits">' +
        '<li><b>Deleted (3).</b> The target is gone. The score drops to zero.</li>' +
        '<li><b>Blends in (3).</b> Every other object now has the same shade and color as the target. The score still rose, because the background turned white. The score is a poor measure here.</li>' +
        '<li><b>Flipped (3).</b> The target went from lighter than its background to darker. ' + A.FAIRNESS + '</li>' +
        '</ul>' +
        '<h2>How much of this is by design</h2>' +
        '<p>' + A.DESIGN + ' The 24 are 12 everyday scenes, 3 with a small pale target, 3 with a mid-tone target, 3 told apart by color and 3 crowded ones. ' +
        'So the count shows that these three failures can happen while clutter scores improve. It does not show how often they happen.</p>' +
        '<h2>Compare one</h2>' +
        '<div class="autopsy">' +
          '<div>' +
            '<div class="compare" id="compare">' +
              '<canvas id="before" width="1280" height="800" role="img"></canvas>' +
              '<canvas id="after" width="1280" height="800" role="img"></canvas>' +
              '<span class="divider" aria-hidden="true"></span></div>' +
            '<div class="sides" aria-hidden="true"><span>Before: original</span><span>After: strong (L3)</span></div>' +
            '<input type="range" id="reveal" min="0" max="100" value="50" aria-label="Divider between before and after">' +
            '<label class="check"><input type="checkbox" id="ring" checked> Outline the target</label>' +
          '</div>' +
          '<div class="facts" aria-live="polite"><h2 id="name"></h2><div id="lines"></div></div>' +
        '</div>' +
        groups.map(function (g) {
          return '<section class="mechanism"><h2>' + g.name + ', ' + g.scenes.length + ' of 9</h2><p>' + g.what +
            (g.rule === 'color' ? ' Color variability matters for clutter and is captured by Feature Congestion, not by edge density ' + U.cite(1) + '.' : '') +
            '</p><div class="three">' + g.scenes.map(function (i) {
              return '<button type="button" data-scene="' + i + '"><canvas width="320" height="200" data-thumb="' + i + '" aria-hidden="true"></canvas>' +
                '<span>' + U.esc(U.sceneName(i)) + '</span></button>';
            }).join('') + '</div></section>';
        }).join('') +
      '</section>';

    var $ = function (id) { return view.querySelector('#' + id); };
    var compare = $('compare');

    function divide(value) {
      var v = Math.max(0, Math.min(100, value));
      compare.style.setProperty('--at', v + '%');
      $('reveal').value = String(v);
      $('reveal').setAttribute('aria-valuetext', Math.round(v) + '% before, ' + Math.round(100 - v) + '% after');
    }

    function render() {
      var ring = $('ring').checked;
      S.draw($('before'), chosen, 0, { ring: ring });
      S.draw($('after'), chosen, 3, { ring: ring });
      $('before').setAttribute('aria-label', S.describe(chosen, 0));
      $('after').setAttribute('aria-label', S.describe(chosen, 3));
      var facts = A.autopsy(chosen);
      $('name').textContent = U.sceneName(chosen);
      $('lines').innerHTML = facts.lines.map(function (l) { return '<p>' + U.esc(l) + '</p>'; }).join('') +
        '<p><b>Rule: </b>' + U.esc(U.words(facts.reason)) + '</p>' +
        '<p><a href="#/lab?scene=' + (chosen + 1) + '&level=3">Open this scene</a></p>';
      [].forEach.call(view.querySelectorAll('[data-scene]'), function (b) {
        b.setAttribute('aria-pressed', String(+b.getAttribute('data-scene') === chosen));
      });
      [].forEach.call(view.querySelectorAll('[data-thumb]'), function (c) {
        S.draw(c, +c.getAttribute('data-thumb'), 3, { heavy: 1.6 });
      });
    }

    function choose(i) {
      chosen = i;
      store.set({ scene: i });
      render();
      app.sync('failures', { scene: i });
    }

    view.addEventListener('click', onClick);
    function onClick(e) {
      var b = e.target.closest('button[data-scene]');
      if (!b) return;
      choose(+b.getAttribute('data-scene'));
      var box = compare.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight) compare.scrollIntoView({ block: 'center' });
    }
    $('reveal').addEventListener('input', function () { divide(+this.value); });
    $('ring').addEventListener('change', render);
    var dragging = false;
    function fromPointer(e) {
      var box = compare.getBoundingClientRect();
      divide((e.clientX - box.left) / box.width * 100);
    }
    compare.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      dragging = true;
      if (compare.setPointerCapture) { try { compare.setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ } }
      fromPointer(e);
    });
    compare.addEventListener('pointermove', function (e) { if (dragging) fromPointer(e); });
    compare.addEventListener('pointerup', function () { dragging = false; });
    compare.addEventListener('pointercancel', function () { dragging = false; });

    divide(50);
    render();
    return {
      update: function (params) {
        if ('scene' in params && lost.indexOf(params.scene) >= 0) chosen = params.scene;
        render();
      },
      destroy: function () { view.removeEventListener('click', onClick); },
      key: function (k) {
        var at = lost.indexOf(chosen);
        if (k === 'ArrowRight') { choose(lost[(at + 1) % lost.length]); return true; }
        if (k === 'ArrowLeft') { choose(lost[(at + lost.length - 1) % lost.length]); return true; }
        if (k === ' ') { divide(+$('reveal').value > 50 ? 0 : 100); return true; }
        return false;
      }
    };
  };
})();
