(function () {
  'use strict';
  var core = window.ClearSceneCore;
  var scenes = core.generateScenes();
  var state = { sceneIdx: 15, level: 3, reveal: true }; // Grey key at L3: signal lost — the headline case first

  var picker = document.getElementById('scene-picker');
  scenes.forEach(function (s, i) {
    var opt = document.createElement('option');
    opt.value = i;
    opt.textContent = (i + 1) + '. ' + s.label + ' (' + s.kind + ')';
    picker.appendChild(opt);
  });
  picker.value = state.sceneIdx;
  picker.addEventListener('change', function () {
    state.sceneIdx = Number(picker.value); render();
  });

  document.querySelectorAll('.levels button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.level = Number(btn.dataset.level);
      document.querySelectorAll('.levels button').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      render();
    });
  });
  document.getElementById('reveal').addEventListener('change', function (e) {
    state.reveal = e.target.checked; render();
  });

  function draw(canvas, scene) {
    var ctx = canvas.getContext('2d');
    var bg = Math.round(scene.bgLum * 255);
    ctx.fillStyle = 'rgb(' + bg + ',' + bg + ',' + bg + ')';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Background texture: deterministic speckle, count tracks textureEdges.
    var dots = Math.round(scene.textureEdges / 6);
    ctx.fillStyle = 'rgba(60,60,60,0.35)';
    var seed = 1234567;
    for (var i = 0; i < dots; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      var x = seed % canvas.width;
      seed = (seed * 1103515245 + 12345) % 2147483648;
      var y = seed % canvas.height;
      ctx.fillRect(x, y, 3, 3);
    }
    scene.objects.forEach(function (o) {
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.orientation * Math.PI / 180);
      ctx.fillStyle = 'hsl(' + Math.round(((o.hue % 360) + 360) % 360) +
        ',55%,' + Math.round(o.lum * 100) + '%)';
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      var s = o.size;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-s / 2, -s / 2, s, s * 0.78, 5);
      else ctx.rect(-s / 2, -s / 2, s, s * 0.78); // older Safari fallback
      ctx.fill(); ctx.stroke();
      ctx.restore();
      if (o.isTarget && state.reveal) {
        ctx.save();
        ctx.strokeStyle = '#a4262c'; ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.size * 0.85 + 8, 0, Math.PI * 2);
        ctx.stroke(); ctx.restore();
      }
    });
  }

  function fmt(v, digits) { return v.toFixed(digits); }
  function pctChange(before, after) {
    if (!before) return '—';
    var p = (after - before) / before * 100;
    return (p > 0 ? '+' : '') + p.toFixed(1) + '%';
  }

  var LABELS = {
    'clearer': 'CLEARER (metrics) — ',
    'abstain': 'ABSTAIN — ',
    'signal-lost': 'SIGNAL LOST — '
  };

  function render() {
    var scene = scenes[state.sceneIdx];
    var afterScene = core.simplify(scene, state.level);
    var before = core.computeMetrics(scene);
    var after = core.computeMetrics(afterScene);
    var v = core.verdict(before, after, afterScene.events);

    document.getElementById('scene-meta').textContent =
      'Synthetic scene, generated in code (seed 20261226). Kind: ' +
      scene.kind + '. Objects: ' + before.objectCount + ' → ' +
      after.objectCount + '. Target: ' +
      (after.targetPresent ? 'present' : 'ERASED') + '.';
    document.getElementById('after-cap').textContent =
      'After — L' + state.level + ' simplification';
    draw(document.getElementById('before'), scene);
    draw(document.getElementById('after'), afterScene);

    var box = document.getElementById('verdict');
    box.className = 'verdict ' + v.state;
    box.textContent = LABELS[v.state] + v.reason;

    var rows = [
      ['Edge density', before.edgeDensity, after.edgeDensity, 5],
      ['Feature-congestion-lite', before.featureCongestionLite, after.featureCongestionLite, 2],
      ['Crowding load', before.crowdingLoad, after.crowdingLoad, 2],
      ['Target signal', before.targetSignal, after.targetSignal, 3],
      ['Object count', before.objectCount, after.objectCount, 0]
    ];
    document.querySelector('#metrics tbody').innerHTML = rows.map(function (r) {
      return '<tr><td>' + r[0] + '</td><td>' + fmt(r[1], r[3]) +
        '</td><td>' + fmt(r[2], r[3]) + '</td><td>' +
        pctChange(r[1], r[2]) + '</td></tr>';
    }).join('');
  }

  // Aggregate table + failure/abstention lists, recomputed live.
  var exp = core.runExperiment();
  document.querySelector('#aggregate tbody').innerHTML = exp.byLevel.map(function (a) {
    return '<tr><td>L' + a.level + '</td>' +
      '<td>' + a.meanEdgeDensityBefore.toFixed(5) + ' → ' + a.meanEdgeDensityAfter.toFixed(5) + '</td>' +
      '<td>' + a.meanFcBefore.toFixed(2) + ' → ' + a.meanFcAfter.toFixed(2) + '</td>' +
      '<td>' + a.meanCrowdingBefore.toFixed(2) + ' → ' + a.meanCrowdingAfter.toFixed(2) + '</td>' +
      '<td>' + a.clearer + '/24</td><td>' + a.abstain + '/24</td><td>' + a.signalLost + '/24</td></tr>';
  }).join('');

  // Verdict chart: stacked counts per level, from the same live experiment.
  document.getElementById('verdict-chart').innerHTML = exp.byLevel.map(function (a) {
    function seg(cls, n, label) {
      return n ? '<span class="' + cls + '" style="width:' + (n / 24 * 100) +
        '%" title="' + label + ': ' + n + '/24">' + n + '</span>' : '';
    }
    return '<div class="chart-row"><span class="lab">L' + a.level + '</span>' +
      '<div class="bar" role="img" aria-label="L' + a.level + ': ' + a.clearer +
      ' clearer, ' + a.abstain + ' abstain, ' + a.signalLost + ' signal lost, of 24">' +
      seg('c', a.clearer, 'Clearer') + seg('a', a.abstain, 'Abstain') +
      seg('l', a.signalLost, 'Signal lost') + '</div></div>';
  }).join('') + '<p class="note">Green clearer (metrics) · amber abstain · ' +
    'red signal lost. L3 has the best clutter numbers and 9 red scenes.</p>';

  function jump(sceneId, level) {
    state.sceneIdx = scenes.findIndex(function (s) { return s.id === sceneId; });
    state.level = level;
    picker.value = state.sceneIdx;
    document.querySelectorAll('.levels button').forEach(function (b) {
      b.classList.toggle('active', Number(b.dataset.level) === level);
    });
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function fillList(id, rows) {
    var ul = document.getElementById(id);
    rows.forEach(function (r) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.textContent = r.label + ' — L' + r.level + ': ' + r.verdict.reason;
      btn.addEventListener('click', function () { jump(r.sceneId, r.level); });
      li.appendChild(btn);
      ul.appendChild(li);
    });
  }
  fillList('failures', exp.failures);
  fillList('abstentions', exp.abstentions);

  render();
})();
