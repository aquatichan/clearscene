/*
 * Everything the pages show that is derived from the core: counts, per-kind
 * guidance, failure autopsies and the exported artifact. It changes no
 * metric and no verdict.
 */
(function (global) {
  'use strict';

  var core = global.ClearSceneCore || require('./core.js');

  var LEVELS = ['Original', 'Light (L1)', 'Medium (L2)', 'Strong (L3)'];
  var STATE_WORDS = { original: 'Not scored', clearer: 'Less cluttered', abstain: 'Unsure', 'signal-lost': 'Target lost' };
  // Plain name first, technical name second, then range and direction.
  var MEASURES = {
    edgeDensity: { name: 'Outlines in the picture (edge density)', hint: '0 and up. Lower is less cluttered.' },
    featureCongestionLite: { name: 'Mix of shades, colors and angles (congestion-lite, proxy)', hint: '0 and up. Lower is less cluttered.' },
    crowdingLoad: { name: 'Objects crowding the target (crowding load, proxy)', hint: '0 and up. Lower is less crowded.' },
    targetSignal: { name: 'How much the target stands out (target signal, proxy)', hint: '0 to 1.5. Higher stands out more.' }
  };
  var DECISIONS = { clearer: 'use', abstain: 'hold', 'signal-lost': 'reject' };
  var KINDS = [
    { id: 'standard', name: 'Standard' },
    { id: 'small-pale-target', name: 'Small, pale target' },
    { id: 'posterize-risk', name: 'Mid-tone target' },
    { id: 'color-coded-target', name: 'Color-coded target' },
    { id: 'dense-crowding', name: 'Dense crowding' }
  ];
  var MECHANISMS = [
    { rule: 'erased', name: 'Erased', what: 'At the strongest setting, anything smaller than 15 pixels is deleted as noise, including a small, pale target.' },
    { rule: 'polarity', name: 'Contrast inverted', what: 'Reducing the picture to a few shades flips a mid-tone target from lighter than its background to darker, or the reverse.' },
    { rule: 'color', name: 'Hue flattened', what: 'Color-coded targets lose the only thing that set them apart when every hue is flattened.' }
  ];
  var QUALIFIER = '9 of 24 describes this designed set of synthetic scenes and is not a real-world rate.';
  var DESIGN = 'All 9 lost targets are in the 9 scenes built to trigger these failures (3 of each kind); the rules flag none of the other 15.';
  var FAIRNESS = 'Three of the 9, the flipped ones, are a judgement call: each is now the only shape of its shade, so it may even be easier to find. Without that rule the count would be 6.';
  var CHECKLIST = [
    'Before editing, name the thing to be found.',
    'Keep the original so you can compare.',
    'Simplify one small step at a time.',
    'Is it still there? Small things can be deleted as if they were noise.',
    'Can you still tell it apart from the things around it, without color and with color?',
    'Is it still lighter, or darker, than its background, the same way as before?',
    'If you are unsure, go back a step and ask the person or their vision professional.'
  ];
  var FOOTER = 'In 72 children with CVI, some algorithmic clutter metrics correlated with observed clutter and none with ' +
    'visual fatigue, and the authors conclude that algorithms alone may not fully capture environmental clutter ' +
    '(Van Hove, Damiano and Ben Itzhak, 2025, doi:10.1111/opo.13447). ' +
    'This card reports metrics and abstains. It claims no benefit to any person.';
  var LIMITS = [
    'Synthetic scenes drawn by code. Nothing measures a person.',
    'Not flagged does not mean easy to find. In all 15 scenes the rules do not flag, at least two other shapes end up the same shade and color as the target at strong.',
    'Congestion-lite and crowding load are proxies, not the published models.',
    DESIGN,
    FAIRNESS,
    'The target-signal score rises in 6 of the 9 lost scenes; two rules mark those lost.',
    'No search-time model, because no parameters were fitted for these scenes.'
  ];

  var scenes = core.generateScenes();
  var experiment = core.runExperiment();
  var cache = {};

  function outcome(i, level) {
    var key = i + ':' + level;
    if (!cache[key]) {
      var scene = core.simplify(scenes[i], level);
      var before = core.computeMetrics(scenes[i]);
      var after = core.computeMetrics(scene);
      cache[key] = {
        scene: scene, before: before, after: after,
        verdict: level === 0
          ? { state: 'original', rule: 'original', reason: 'Nothing removed yet.' }
          : core.verdict(before, after, scene.events)
      };
    }
    return cache[key];
  }

  function indices() { return scenes.map(function (_, i) { return i; }); }
  function drop(before, after) { return before ? (before - after) / before : 0; }
  function cutPct(before, after) { return (drop(before, after) * 100).toFixed(1); }

  function countIn(list, level) {
    var c = { clearer: 0, abstain: 0, lost: 0 };
    list.forEach(function (i) {
      var state = outcome(i, level).verdict.state;
      c[state === 'signal-lost' ? 'lost' : state]++;
    });
    return c;
  }
  function countsAt(level) { return countIn(indices(), level); }

  function meansAt(level) {
    var a = experiment.byLevel[level - 1];
    return [
      { key: 'edgeDensity', before: a.meanEdgeDensityBefore, after: a.meanEdgeDensityAfter, digits: 5 },
      { key: 'featureCongestionLite', before: a.meanFcBefore, after: a.meanFcAfter, digits: 2 },
      { key: 'crowdingLoad', before: a.meanCrowdingBefore, after: a.meanCrowdingAfter, digits: 2 }
    ].map(function (m) { m.name = MEASURES[m.key].name; m.hint = MEASURES[m.key].hint; m.cut = cutPct(m.before, m.after); return m; });
  }

  function abstentions() {
    var out = [];
    [1, 2, 3].forEach(function (level) {
      indices().forEach(function (i) {
        var o = outcome(i, level);
        if (o.verdict.state === 'abstain') {
          out.push({ scene: i, level: level, drop: drop(o.before.targetSignal, o.after.targetSignal) });
        }
      });
    });
    return out;
  }

  function guidance(k) {
    var n = k.n;
    if (k.pass === 3) return 'L3 passes. All ' + n + ' stay less cluttered and none is flagged.';
    var lost = k.levels[2].lost;
    var tail = lost ? ' At L3, ' + lost + ' of ' + n + ' lose the target.' : '';
    if (k.pass === 0) {
      return 'No level passes. Have a person review before simplifying.' + tail;
    }
    var next = k.levels[k.pass];
    var review = next.abstain ? ' At L' + (k.pass + 1) + ', ' + next.abstain + ' of ' + n + ' need review.' : '';
    return 'Stop at L' + k.pass + '.' + review + tail;
  }

  function kindReport() {
    return KINDS.map(function (kind) {
      var list = indices().filter(function (i) { return scenes[i].kind === kind.id; });
      var levels = [1, 2, 3].map(function (level) { return countIn(list, level); });
      var pass = 0;
      levels.forEach(function (c, k) { if (c.clearer === list.length) pass = k + 1; });
      var k = { id: kind.id, name: kind.name, n: list.length, scenes: list, levels: levels, pass: pass };
      k.guidance = guidance(k);
      return k;
    });
  }

  // Highest strength reached with every step up to it keeping the target; 0 if none.
  function passLevel(i) {
    var level = 0;
    while (level < 3 && outcome(i, level + 1).verdict.state === 'clearer') level++;
    return level;
  }

  function lostGroups() {
    return MECHANISMS.map(function (m) {
      return {
        rule: m.rule, name: m.name, what: m.what,
        scenes: indices().filter(function (i) { return outcome(i, 3).verdict.rule === m.rule; })
      };
    });
  }

  function rose(i) {
    var o = outcome(i, 3);
    return o.verdict.state === 'signal-lost' && o.after.targetSignal > o.before.targetSignal;
  }
  function scoreRoseCount() { return indices().filter(rose).length; }

  function crowdingCutWithTargetPct() {
    var before = 0, after = 0;
    indices().forEach(function (i) {
      var o = outcome(i, 3);
      if (!o.after.targetPresent) return;
      before += o.before.crowdingLoad;
      after += o.after.crowdingLoad;
    });
    return cutPct(before, after);
  }

  function targetOf(scene) { return scene.objects.filter(function (o) { return o.isTarget; })[0]; }
  function signed(x) { return (x > 0 ? '+' : x < 0 ? '\u2212' : '') + Math.abs(x).toFixed(2); }

  function autopsy(i) {
    var o = outcome(i, 3);
    var scores = o.before.targetSignal.toFixed(3) + ' to ' + o.after.targetSignal.toFixed(3);
    var lines = [];
    if (o.verdict.rule === 'erased') {
      lines.push('The target started at ' + targetOf(scenes[i]).size + 'px. Even enlarged at L2 it is ' +
        targetOf(outcome(i, 2).scene).size + 'px, under the 15px limit, so L3 deletes it.');
      lines.push('Target-signal score ' + scores + '. There is nothing left to score.');
    } else if (o.verdict.rule === 'polarity') {
      var was = o.before.targetContrast > 0 ? 'lighter' : 'darker';
      var now = o.after.targetContrast > 0 ? 'lighter' : 'darker';
      lines.push('The target was ' + was + ' than its ground (' + signed(o.before.targetContrast) +
        '). After posterization it is ' + now + ' (' + signed(o.after.targetContrast) + ').');
    } else if (o.verdict.rule === 'color') {
      lines.push('The nearest distractor hue was ' + Math.round(o.before.hueSignal * 360) +
        '\u00b0 away. At L3 it is ' + Math.round(o.after.hueSignal * 360) + '\u00b0, at the same lightness.');
    }
    if (rose(i)) lines.push('The target-signal score rose, ' + scores + '. The rule marks it lost; the score would not have.');
    return { rule: o.verdict.rule, reason: o.verdict.reason, lines: lines };
  }

  function review(i, level) {
    var o = outcome(i, level);
    return {
      scene: i + 1, label: scenes[i].label, kind: scenes[i].kind, level: level,
      verdict: o.verdict.state, decision: DECISIONS[o.verdict.state],
      edgeDensityCutPct: cutPct(o.before.edgeDensity, o.after.edgeDensity),
      targetSignalBefore: o.before.targetSignal.toFixed(3),
      targetSignalAfter: o.after.targetSignal.toFixed(3),
      reason: o.verdict.reason
    };
  }

  function reviews(decisions) {
    return Object.keys(decisions || {}).map(function (key) {
      var m = /^(\d+):([123])$/.exec(key);
      return m && scenes[+m[1]] ? [+m[1], +m[2]] : null;
    }).filter(Boolean).sort(function (a, b) {
      return a[0] - b[0] || a[1] - b[1];
    }).map(function (p) { return review(p[0], p[1]); });
  }

  // FNV-1a. Detects an accidental edit; it is not a signature.
  function checksum(text) {
    var h = 0x811c9dc5;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ('0000000' + h.toString(16)).slice(-8);
  }

  function artifact(decisions) {
    var body = {
      title: 'ClearScene checklist',
      scope: '24 synthetic scenes generated in code (seed 20261226), deterministic simulated transforms, proxy metrics. No person is measured.',
      qualifier: QUALIFIER,
      levels: [1, 2, 3].map(function (level) {
        var means = meansAt(level), c = countsAt(level);
        return {
          level: level, edgeDensityCutPct: means[0].cut, congestionLiteCutPct: means[1].cut,
          crowdingLoadCutPct: means[2].cut, clearer: c.clearer, abstain: c.abstain, signalLost: c.lost
        };
      }),
      kinds: kindReport().map(function (k) {
        return { kind: k.id, name: k.name, scenes: k.n, passesThroughLevel: k.pass, byLevel: k.levels, guidance: k.guidance };
      }),
      reviews: reviews(decisions),
      limits: LIMITS,
      footer: FOOTER
    };
    body.checksum = checksum(JSON.stringify(body));
    return body;
  }

  function csvCell(v) {
    var s = String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function toCSV(decisions) {
    var head = ['scene', 'label', 'kind', 'level', 'verdict', 'decision', 'edge_density_cut_pct',
      'target_signal_before', 'target_signal_after', 'reason', 'reviewed'];
    var rows = [head];
    indices().forEach(function (i) {
      [1, 2, 3].forEach(function (level) {
        var r = review(i, level);
        rows.push([r.scene, r.label, r.kind, r.level, r.verdict, r.decision, r.edgeDensityCutPct,
          r.targetSignalBefore, r.targetSignalAfter, r.reason,
          decisions && decisions[i + ':' + level] ? 'yes' : 'no']);
      });
    });
    return rows.map(function (row) { return row.map(csvCell).join(','); }).join('\n') + '\n';
  }

  var api = {
    LEVELS: LEVELS, MEASURES: MEASURES, STATE_WORDS: STATE_WORDS, QUALIFIER: QUALIFIER, FOOTER: FOOTER, LIMITS: LIMITS,
    scenes: scenes, outcome: outcome, countsAt: countsAt, meansAt: meansAt, abstentions: abstentions,
    kindReport: kindReport, lostGroups: lostGroups, scoreRoseCount: scoreRoseCount,
    crowdingCutWithTargetPct: crowdingCutWithTargetPct, autopsy: autopsy, review: review,
    reviews: reviews, artifact: artifact, toCSV: toCSV, checksum: checksum, cutPct: cutPct,
    DESIGN: DESIGN, FAIRNESS: FAIRNESS, CHECKLIST: CHECKLIST, passLevel: passLevel
  };
  (global.CS = global.CS || {}).analysis = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
