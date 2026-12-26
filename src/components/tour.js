/*
 * The two-minute judge tour. It only navigates: it never records a review.
 */
(function () {
  'use strict';
  var CS = window.CS;

  var STEPS = [
    { secs: 20, page: 'mission', params: {},
      text: 'Simplify a picture too far and you can lose the thing you were looking for. Nine drawn scenes were built to test three ways that happens.' },
    { secs: 35, page: 'lab', params: { scene: 13, level: 0 },
      text: 'Scene 14, a small coin on a rug. Each step lifts the objects it removes onto its own plane. At L3 the coin is one of them.',
      acts: [[6, { scene: 13, level: 1 }], [14, { scene: 13, level: 2 }], [22, { scene: 13, level: 3 }]] },
    { secs: 30, page: 'gallery', params: { level: 3, filter: 'all' },
      text: 'All 24 at L3: 15 less cluttered, 0 unsure, 9 target lost. L1 is 22, 2, 0 and L2 is 20, 4, 0.',
      acts: [[14, { level: 3, filter: 'signal-lost' }]] },
    { secs: 25, page: 'tradeoff', params: {},
      text: 'Read across a row: average clutter falls at every step, and targets are flagged lost only at the last, in the nine scenes built to fail.' },
    { secs: 10, page: 'export', params: {},
      text: 'The take-away: a checklist for your own picture, and the limits.' }
  ];

  function create(app) {
    var bar = document.getElementById('tour');
    var text = document.getElementById('tour-text');
    var pause = document.getElementById('tour-pause');
    var index = -1, elapsed = 0, paused = false, timer = 0;

    function show(i) {
      index = i;
      elapsed = 0;
      var step = STEPS[i];
      text.textContent = 'Step ' + (i + 1) + ' of ' + STEPS.length + '. ' + step.text;
      document.getElementById('tour-back').disabled = i === 0;
      document.getElementById('tour-next').textContent = i === STEPS.length - 1 ? 'Finish' : 'Next';
      app.go(step.page, step.params);
    }

    function tick() {
      if (paused) return;
      var step = STEPS[index];
      var before = elapsed;
      elapsed += 0.25;
      (step.acts || []).forEach(function (act) {
        if (before < act[0] && elapsed >= act[0]) app.go(step.page, act[1]);
      });
      if (elapsed >= step.secs) next();
    }

    function setPaused(value) {
      paused = value;
      pause.textContent = paused ? 'Play' : 'Pause';
    }
    function start() {
      bar.hidden = false;
      document.body.classList.add('touring');
      setPaused(false);
      clearInterval(timer);
      timer = setInterval(tick, 250);
      show(0);
      pause.focus();
    }
    function end() {
      if (index < 0) return;
      clearInterval(timer);
      index = -1;
      bar.hidden = true;
      document.body.classList.remove('touring');
      document.getElementById('tour-start').focus();
    }
    function next() {
      if (index === STEPS.length - 1) { setPaused(true); end(); } else show(index + 1);
    }

    document.getElementById('tour-start').addEventListener('click', start);
    document.getElementById('tour-end').addEventListener('click', end);
    document.getElementById('tour-next').addEventListener('click', next);
    document.getElementById('tour-back').addEventListener('click', function () { if (index > 0) show(index - 1); });
    pause.addEventListener('click', function () { setPaused(!paused); });

    return { start: start, end: end, active: function () { return index >= 0; }, pause: function () { setPaused(true); } };
  }

  CS.tour = { create: create, STEPS: STEPS };
})();
