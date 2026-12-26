/* Router and top bar. Each page mounts into #view and reads the shared store. */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  try { init(); } catch (err) {
    $('fail').hidden = false;
    if (window.console) console.error(err);
  }

  function init() {
    var CS = window.CS, route = CS.route;
    var storage;
    try { storage = window.localStorage; } catch (err) { storage = null; }
    var store = CS.storeLib.create(storage);
    var view = $('view');
    var current = null;
    var first = true;
    var retry = 0;

    var app = {
      store: store,
      go: function (page, params) {
        var hash = route.build(page, params);
        if (location.hash === hash) render(); else location.hash = hash;
      },
      // Keeps the address bar a true deep link without adding history entries.
      sync: function (page, params) {
        clearTimeout(retry);
        try {
          history.replaceState(null, '', route.build(page, params));
        } catch (err) {
          // WebKit caps how often this may be called; try again once it allows.
          retry = setTimeout(function () { app.sync(page, params); }, 5000);
        }
      }
    };

    function nav() {
      $('nav').innerHTML = route.PAGES.map(function (p) {
        var here = current && current.id === p.id;
        return '<li><a href="#/' + p.id + '"' + (here ? ' aria-current="page"' : '') +
          '>' + p.name + '</a></li>';
      }).join('');
    }

    function render() {
      clearTimeout(retry);
      var r = route.parse(location.hash);
      var patch = {};
      if ('scene' in r.params) patch.scene = r.params.scene;
      if ('level' in r.params) patch[r.page === 'gallery' ? 'galleryLevel' : 'level'] = r.params.level;
      if ('filter' in r.params) patch.filter = r.params.filter;
      store.set(patch);

      if (current && current.id === r.page) {
        current.instance.update(r.params);
        return;
      }
      if (current) current.instance.destroy();
      view.innerHTML = '';
      view.removeAttribute('data-state');
      view.className = 'page-' + r.page;
      var name = route.PAGES.filter(function (p) { return p.id === r.page; })[0].name;
      document.title = name + ' | ClearScene (synthetic)';
      current = { id: r.page, instance: CS.pages[r.page](view, app, r.params) };
      store.visit(r.page);
      nav();
      if (!first) {
        window.scrollTo(0, 0);
        var heading = view.querySelector('h1');
        // Leave focus alone while the tour controls are in use.
        if (heading && !tour.active()) heading.focus({ preventScroll: true });
      }
      first = false;
    }

    var tour = CS.tour.create(app);

    var resetTimer = 0, resetButton = $('reset');
    function disarm() { clearTimeout(resetTimer); resetButton.textContent = 'Reset'; resetButton.removeAttribute('data-armed'); }
    resetButton.addEventListener('click', function () {
      if (!resetButton.hasAttribute('data-armed')) {
        resetButton.setAttribute('data-armed', '');
        resetButton.textContent = 'Clear reviews?';
        resetTimer = setTimeout(disarm, 4000);
        return;
      }
      disarm();
      tour.end();
      store.reset();
      CS.clearOwn();
      if (current) current.instance.destroy();
      current = null;
      app.go('mission');
      render();
    });

    $('skip').addEventListener('click', function () { view.focus(); });

    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      var el = e.target;
      if (e.key === 'Escape' && tour.active()) { tour.end(); return; }
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && el.type !== 'checkbox') return;
      if (/^[1-8]$/.test(e.key)) {
        e.preventDefault();
        app.go(route.PAGES[+e.key - 1].id);
        return;
      }
      // Space and arrows stay native on controls; on the page itself they drive the hero.
      if (/^(A|BUTTON|INPUT|SELECT|SUMMARY)$/.test(el.tagName)) return;
      if (current && current.instance.key && current.instance.key(e.key)) e.preventDefault();
    });

    window.addEventListener('hashchange', render);
    window.addEventListener('beforeprint', function () {
      [].forEach.call(view.querySelectorAll('details'), function (d) { d.open = true; });
    });
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { if (current) current.instance.update({}); }, 120);
    });
    render();
    if (document.fonts) document.fonts.ready.then(function () { if (current) current.instance.update({}); });
  }
})();
