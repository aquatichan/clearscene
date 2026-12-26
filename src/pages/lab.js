/* Scene Lab: peel one scene, read the verdict, record what you would do. */
(function () {
  'use strict';
  var CS = window.CS, A = CS.analysis, S = CS.scene, U = CS.ui;
  var WORDS = { original: 'Nothing removed yet', clearer: 'Less cluttered, target not flagged', abstain: 'Unsure: a person should check', 'signal-lost': 'Target lost' };
  var ACTION = {
    clearer: ['Record: use L', ''],
    abstain: ['Record: hold L', ' for a person'],
    'signal-lost': ['Record: reject L', '']
  };

  CS.pages.lab = function (view, app) {
    var store = app.store;
    var groups = A.kindReport().map(function (k) {
      return '<optgroup label="' + k.name + '">' + k.scenes.map(function (i) {
        return '<option value="' + i + '">' + U.esc(U.sceneName(i)) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');

    view.innerHTML =
      '<section class="poster lab" data-state="original">' +
        '<div class="head"><h1 tabindex="-1">Remove clutter. Watch the circled target.</h1>' +
          '<div class="picker"><button type="button" id="prev" aria-label="Previous scene">\u2190</button>' +
          '<select id="scene" aria-label="Synthetic scene">' + groups + '</select>' +
          '<button type="button" id="next" aria-label="Next scene">\u2192</button></div></div>' +
        '<div class="stage drag-stage" id="hero"></div>' +
        '<p class="legend" id="legend"></p>' +
        '<div class="drag">' +
          '<input type="range" id="level" min="0" max="3" step="0.01" value="0" aria-label="Simplification level">' +
          '<div class="detents">' + [0, 1, 2, 3].map(function (l) {
            return '<button type="button" data-level="' + l + '">' + A.LEVELS[l].split(' ')[0] +
              '<span class="long">' + A.LEVELS[l].slice(A.LEVELS[l].split(' ')[0].length) + '</span></button>';
          }).join('') + '</div></div>' +
        '<div class="verdict"><div class="say"><p class="word" id="word" role="status"></p><p id="reason"></p></div>' +
          '<div class="decide"><button type="button" class="go" id="record"></button><p id="recorded"></p></div></div>' +
        '<div class="under"><label><input type="checkbox" id="ring" checked> Outline the target</label></div>' +
        U.more('Numbers and notes',
          '<p id="override"></p><p id="passes"></p>' +
          '<div class="scroll"><table class="metrics">' +
          '<thead><tr><th>Measure</th><th>Original</th><th id="now-head">Now</th><th>Change</th></tr></thead><tbody id="metrics"></tbody></table></div>' +
          '<p class="note">All four are computed from this scene\u2019s computer-drawn objects, not from a person. L1 to L3 are three strengths of simplifying. Crowding load is a spacing-sensitive proxy, Bouma-motivated, not fitted ' + U.cite(3) + U.cite(4) + '.</p>' +
          '<p class="note keys">Keys: arrows change level, space goes to the next one, [ and ] change scene, 1 to 8 change page.</p>') +
      '</section>';

    var $ = function (id) { return view.querySelector('#' + id); };
    var poster = view.querySelector('.poster');
    var hero = $('hero');
    var stage = S.stage(hero);
    var range = $('level');
    var t = store.get().level, aim = t, stop = function () {}, shown = -1;

    function paintStage(force) {
      return stage.render(store.get().scene, t, $('ring').checked, force);
    }

    function paintText() {
      var i = store.get().scene, level = store.get().level;
      var o = A.outcome(i, level);
      shown = level;
      poster.setAttribute('data-state', o.verdict.state);
      view.setAttribute('data-state', o.verdict.state);
      $('scene').value = String(i);
      $('word').textContent = WORDS[o.verdict.state];
      $('reason').textContent = !level ? 'Drag right to start removing clutter.' : o.verdict.state === 'clearer'
        ? 'Both clutter measures fell at least 5%, and the target stands out nearly as much or more (down 10% at most).'
        : U.words(o.verdict.reason);
      var facts = o.verdict.state === 'signal-lost' ? A.autopsy(i).lines : [];
      $('override').textContent = facts.length ? facts[facts.length - 1] : '';
      var layers = S.peel(i);
      var legend = '<span><b>' + o.after.objectCount + '</b> ' + (o.after.objectCount === 1 ? 'object' : 'objects') + '</span>';
      for (var k = 0; k < level; k++) {
        legend += '<span>L' + (k + 1) + ' removed <b>' + layers[k].length + '</b>' +
          (layers[k].some(function (x) { return x.isTarget; }) ? ', <b>target included</b>' : '') + '</span>';
      }
      $('legend').innerHTML = legend;
      var pass = A.passLevel(i);
      $('passes').textContent = pass ? 'Strongest setting that keeps this target: ' + A.LEVELS[pass] + '.' : 'No setting passes for this scene. Check it by eye.';
      $('now-head').textContent = A.LEVELS[level];
      $('metrics').innerHTML = [
        ['edgeDensity', 5], ['featureCongestionLite', 2], ['crowdingLoad', 2], ['targetSignal', 3]
      ].map(function (x) {
        var m = [A.MEASURES[x[0]].name + '<small>' + A.MEASURES[x[0]].hint + '</small>', x[0], x[1]];
        var before = o.before[m[1]], after = o.after[m[1]];
        // Crowding is measured around the target; with none there is nothing to score.
        var none = m[1] === 'crowdingLoad' && !o.after.targetPresent;
        return '<tr><th scope="row">' + m[0] + '</th><td>' + before.toFixed(m[2]) + '</td><td>' +
          (none ? 'no target' : after.toFixed(m[2])) + '</td><td>' + (none ? 'n/a' : U.pct(before, after)) + '</td></tr>';
      }).join('');
      paintDecision();
      [].forEach.call(view.querySelectorAll('[data-level]'), function (b) {
        b.setAttribute('aria-pressed', String(+b.getAttribute('data-level') === level));
      });
      range.setAttribute('aria-valuetext', A.LEVELS[level]);
    }

    function paintDecision() {
      var s = store.get(), i = s.scene, level = s.level;
      var button = $('record'), note = $('recorded');
      if (!level) {
        button.textContent = 'Peel a level to decide';
        button.disabled = true;
        note.textContent = '';
        return;
      }
      var state = A.outcome(i, level).verdict.state;
      var done = !!s.decisions[i + ':' + level];
      button.disabled = false;
      button.textContent = done ? 'Remove this review' : ACTION[state][0] + level + ACTION[state][1];
      var count = Object.keys(s.decisions).length;
      note.innerHTML = (done ? 'Recorded. ' : '') + (count
        ? '<a href="#/export">' + count + (count === 1 ? ' review' : ' reviews') + ' on your checklist page</a>'
        : 'Your reviews go onto your checklist page.') + (store.saved() ? '' : ' This browser is not saving them.');
    }

    function commitLevel() {
      var level = S.levelFor(t);
      if (level !== store.get().level) store.set({ level: level });
      if (level !== shown) {
        paintText();
        app.sync('lab', { scene: store.get().scene, level: level });
      }
    }

    function setT(value) {
      t = value;
      range.value = String(value);
      paintStage();
      commitLevel();
    }

    // aim is where the hero is heading, so quick repeated presses add up.
    function goLevel(level) {
      stop();
      aim = level;
      stop = S.glide(t, level, 350 + 150 * Math.abs(level - t), setT);
    }

    function goScene(i) {
      stop();
      t = aim = store.get().level;
      range.value = String(t);
      store.set({ scene: (i + 24) % 24 });
      paintStage();
      paintText();
      app.sync('lab', { scene: store.get().scene, level: store.get().level });
    }

    range.addEventListener('input', function () { var v = +range.value; stop(); aim = S.levelFor(v); setT(v); });
    function settle() { goLevel(Math.round(t)); }
    range.addEventListener('change', settle);
    range.addEventListener('keydown', function (e) {
      var step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 1, PageDown: -1 }[e.key];
      var next = e.key === 'Home' ? 0 : e.key === 'End' ? 3 : step ? Math.max(0, Math.min(3, aim + step)) : null;
      if (next === null) return;
      e.preventDefault();
      stop(); aim = next; setT(next);
    });
    view.querySelector('.detents').addEventListener('click', function (e) {
      var b = e.target.closest('[data-level]');
      if (b) goLevel(+b.getAttribute('data-level'));
    });

    var dragging = false;
    function fromPointer(e) {
      var box = hero.getBoundingClientRect();
      var v = Math.max(0, Math.min(3, (e.clientX - box.left) / box.width * 3.6 - 0.3));
      aim = S.levelFor(v);
      setT(v);
    }
    hero.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      dragging = true; stop();
      if (hero.setPointerCapture) { try { hero.setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ } }
      fromPointer(e);
    });
    hero.addEventListener('pointermove', function (e) { if (dragging) fromPointer(e); });
    function release() { if (dragging) { dragging = false; settle(); } }
    hero.addEventListener('pointerup', release);
    hero.addEventListener('pointercancel', release);

    $('scene').addEventListener('change', function () { goScene(+this.value); });
    $('prev').addEventListener('click', function () { goScene(store.get().scene - 1); });
    $('next').addEventListener('click', function () { goScene(store.get().scene + 1); });
    $('ring').addEventListener('change', function () { paintStage(true); });
    $('record').addEventListener('click', function () {
      var s = store.get();
      if (!s.level) return;
      if (s.decisions[s.scene + ':' + s.level]) store.unrecord(s.scene, s.level);
      else store.record(s.scene, s.level);
      paintDecision();
    });

    paintStage();
    paintText();

    return {
      update: function (params) {
        stop();
        if ('level' in params) {
          // Arriving by link or tour: show the glide to the requested level.
          var to = aim = store.get().level;
          if (S.levelFor(t) !== to) { shown = -1; paintText(); stop = S.glide(t, to, 800, function (v) { t = v; range.value = String(v); paintStage(); }); return; }
        }
        t = aim = store.get().level;
        range.value = String(t);
        paintStage(true);
        paintText();
      },
      destroy: function () { stop(); },
      key: function (k) {
        if (k === 'ArrowRight') { goLevel(Math.min(3, aim + 1)); return true; }
        if (k === 'ArrowLeft') { goLevel(Math.max(0, aim - 1)); return true; }
        if (k === ' ') { goLevel((aim + 1) % 4); return true; }
        if (k === '[') { goScene(store.get().scene - 1); return true; }
        if (k === ']') { goScene(store.get().scene + 1); return true; }
        return false;
      }
    };
  };
})();
