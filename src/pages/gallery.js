/* Gallery: all 24 scenes at one level, as a contact sheet. */
(function () {
  'use strict';
  var CS = window.CS, A = CS.analysis, S = CS.scene, U = CS.ui;
  var FILTERS = [['all', 'All'], ['clearer', 'Less cluttered'], ['abstain', 'Unsure'], ['signal-lost', 'Target lost']];

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  CS.pages.gallery = function (view, app) {
    var store = app.store;
    view.innerHTML =
      '<section class="dark">' +
        '<h1 tabindex="-1">All 24 scenes. Choose how hard to simplify.</h1>' +
        '<p class="note">The circle marks what you are looking for. A dashed circle means it was deleted. Unsure means the clutter fell but the target also got harder to tell apart. Pick a scene to open it.</p>' +
        '<div class="levels" role="group" aria-label="Simplification level">' + [1, 2, 3].map(function (l) {
          var c = A.countsAt(l);
          return '<button type="button" data-level="' + l + '"><b>' + A.LEVELS[l] + '</b><span>' + c.clearer + ' less cluttered</span><span>' +
            c.abstain + ' unsure</span><span>' + c.lost + ' target lost</span></button>';
        }).join('') + '</div>' +
        '<div class="filters" role="group" aria-label="Filter by verdict" id="filters"></div>' +
        '<p class="note" id="count" role="status"></p>' +
        '<ul class="contact" id="contact"></ul>' +
        '<div class="empty" id="empty" hidden></div>' +
        '<p class="note">' + A.QUALIFIER + ' Synthetic scenes, proxy metrics.</p>' +
      '</section>';

    var $ = function (id) { return view.querySelector('#' + id); };

    function render() {
      var s = store.get(), level = s.galleryLevel, filter = s.filter;
      var c = A.countsAt(level);
      var totals = { all: 24, clearer: c.clearer, abstain: c.abstain, 'signal-lost': c.lost };
      [].forEach.call(view.querySelectorAll('[data-level]'), function (b) {
        b.setAttribute('aria-pressed', String(+b.getAttribute('data-level') === level));
      });
      $('filters').innerHTML = FILTERS.map(function (f) {
        return '<button type="button" data-filter="' + f[0] + '" aria-pressed="' + (f[0] === filter) + '">' + f[1] + ' ' + totals[f[0]] + '</button>';
      }).join('');

      var list = A.scenes.map(function (_, i) { return i; }).filter(function (i) {
        return filter === 'all' || A.outcome(i, level).verdict.state === filter;
      });
      $('count').textContent = 'Showing ' + plural(list.length, 'scene', 'scenes') + ' at ' + A.LEVELS[level] + '.';
      $('contact').innerHTML = list.map(function (i) {
        var state = A.outcome(i, level).verdict.state;
        var reviewed = !!s.decisions[i + ':' + level];
        return '<li data-v="' + state + '"><a href="#/lab?scene=' + (i + 1) + '&level=' + level + '">' +
          '<canvas width="320" height="200" data-scene="' + i + '" aria-hidden="true"></canvas>' +
          '<span class="frame-name"><b>' + (i + 1) + '</b> ' + U.esc(A.scenes[i].label) + '</span>' +
          '<span class="frame-state">' + A.STATE_WORDS[state] + (reviewed ? ', reviewed' : '') + '</span></a></li>';
      }).join('');
      [].forEach.call($('contact').querySelectorAll('canvas'), function (canvas) {
        S.draw(canvas, +canvas.getAttribute('data-scene'), level, { heavy: 1.6 });
      });

      var empty = $('empty');
      empty.hidden = list.length > 0;
      if (!list.length) {
        var other = [2, 1, 3].filter(function (l) { return l !== level && A.countsAt(l)[filter === 'signal-lost' ? 'lost' : filter] > 0; })[0];
        empty.innerHTML = '<p>No scene is marked ' + A.STATE_WORDS[filter].toLowerCase() + ' at ' + A.LEVELS[level] + '.</p>' +
          '<button type="button" class="go" data-jump="' + other + '">Show ' + A.LEVELS[other] + '</button>';
      }
    }

    function set(patch) {
      store.set(patch);
      render();
      app.sync('gallery', { level: store.get().galleryLevel, filter: store.get().filter });
    }

    view.addEventListener('click', onClick);
    function onClick(e) {
      var b = e.target.closest('button');
      if (!b) return;
      var back = null;
      if (b.hasAttribute('data-level')) set({ galleryLevel: +b.getAttribute('data-level') });
      if (b.hasAttribute('data-filter')) { set({ filter: b.getAttribute('data-filter') }); back = '[data-filter="' + store.get().filter + '"]'; }
      if (b.hasAttribute('data-jump')) { set({ galleryLevel: +b.getAttribute('data-jump') }); back = '[data-level="' + store.get().galleryLevel + '"]'; }
      // The filter row is rebuilt, so put focus back where it was.
      if (back) view.querySelector(back).focus();
    }

    render();
    return {
      update: render,
      destroy: function () { view.removeEventListener('click', onClick); },
      key: function (k) {
        var level = store.get().galleryLevel;
        if (k === 'ArrowRight') { set({ galleryLevel: Math.min(3, level + 1) }); return true; }
        if (k === 'ArrowLeft') { set({ galleryLevel: Math.max(1, level - 1) }); return true; }
        return false;
      }
    };
  };
})();
