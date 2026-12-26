/*
 * ClearScene deterministic core.
 * Synthetic labeled scenes only. No human data. No clinical claim.
 * Shared by the browser app (window.ClearSceneCore) and Node tests.
 */
(function (global) {
  'use strict';

  var W = 640, H = 400;

  // Deterministic PRNG (mulberry32) so every run reproduces exactly.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function mean(xs) { return xs.length ? xs.reduce(function (s, x) { return s + x; }, 0) / xs.length : 0; }
  function variance(xs) {
    if (!xs.length) return 0;
    var m = mean(xs);
    return mean(xs.map(function (x) { return (x - m) * (x - m); }));
  }
  function hueDist(a, b) {
    var d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  /*
   * 24 hand-templated synthetic scenes. Provenance: generated in code
   * from the parameters below (seed 20261226); no photographs, no
   * patient images, no external dataset.
   * kind: 'standard' | 'small-pale-target' | 'posterize-risk' |
   *       'color-coded-target' | 'dense-crowding'
   * The last four kinds exist so failure / abstention cases are real
   * outcomes of the transform rules, not staged labels.
   */
  var TEMPLATES = [
    // label, kind, distractors, targetSize, targetLum, bgLum, targetHue, texture
    ['Classroom shelf',        'standard',           34, 26, 0.18, 0.82, 210, 900],
    ['Toy box top-down',       'standard',           42, 24, 0.22, 0.78,   8, 1100],
    ['Kitchen counter',        'standard',           30, 28, 0.16, 0.85, 130, 800],
    ['Bookcase row',           'standard',           48, 22, 0.25, 0.75, 265, 1300],
    ['Desk with papers',       'standard',           28, 30, 0.20, 0.80,  45, 700],
    ['Playground fence',       'standard',           38, 25, 0.15, 0.84, 190, 1000],
    ['Market stall',           'standard',           52, 23, 0.28, 0.72, 330, 1400],
    ['Bathroom tiles',         'standard',           26, 27, 0.19, 0.81, 175, 650],
    ['Garden bed',             'standard',           44, 24, 0.21, 0.79,  95, 1200],
    ['Wardrobe rail',          'standard',           36, 26, 0.17, 0.83, 300, 950],
    ['Art-supply tray',        'standard',           40, 25, 0.24, 0.76,  20, 1050],
    ['Shoe rack',              'standard',           32, 29, 0.18, 0.82, 230, 850],
    ['Pale button on cloth',   'small-pale-target',  30, 11, 0.62, 0.74, 200, 900],
    ['Small coin on rug',      'small-pale-target',  36, 10, 0.58, 0.70,  50, 1150],
    ['Tiny sticker, busy wall','small-pale-target',  46, 12, 0.66, 0.76, 320, 1250],
    ['Grey key on grey mat',   'posterize-risk',     30, 24, 0.54, 0.46, 210, 800],
    ['Mid-tone mug, mid table','posterize-risk',     34, 26, 0.56, 0.44,  15, 900],
    ['Slate tile among slate', 'posterize-risk',     40, 23, 0.53, 0.47, 240, 1000],
    ['Red pen among pens',     'color-coded-target', 38, 25, 0.45, 0.80,   0, 900],
    ['Green leaf among leaves','color-coded-target', 44, 24, 0.47, 0.78, 120, 1100],
    ['Blue block among blocks','color-coded-target', 36, 26, 0.44, 0.81, 220, 850],
    ['Crowded noticeboard',    'dense-crowding',     58, 24, 0.20, 0.80, 280, 1500],
    ['Packed pegboard',        'dense-crowding',     62, 22, 0.23, 0.77, 160, 1600],
    ['Full cutlery drawer',    'dense-crowding',     54, 25, 0.19, 0.81,  60, 1450]
  ];

  function generateScenes() {
    return TEMPLATES.map(function (t, i) {
      var rnd = mulberry32(20261226 + i * 7919);
      var label = t[0], kind = t[1], n = t[2], tSize = t[3],
          tLum = t[4], bgLum = t[5], tHue = t[6], texture = t[7];
      var target = {
        id: 'target', isTarget: true,
        x: 140 + rnd() * 360, y: 90 + rnd() * 220,
        size: tSize, lum: tLum, hue: tHue,
        orientation: Math.floor(rnd() * 4) * 45, complexity: 1.4
      };
      var objects = [target];
      for (var k = 0; k < n; k++) {
        var near = kind === 'dense-crowding' && k < 14;
        var colorCoded = kind === 'color-coded-target';
        objects.push({
          id: 'd' + k, isTarget: false,
          x: near ? clamp(target.x + (rnd() - 0.5) * 150, 24, W - 24) : 24 + rnd() * (W - 48),
          y: near ? clamp(target.y + (rnd() - 0.5) * 110, 24, H - 24) : 24 + rnd() * (H - 48),
          size: 14 + rnd() * 22,
          // Color-coded scenes: distractors share the target's luminance,
          // so hue is the only distinguishing signal.
          lum: colorCoded ? tLum + (rnd() - 0.5) * 0.04 : clamp(bgLum - 0.15 - rnd() * 0.45, 0.08, 0.92),
          hue: colorCoded ? (tHue + 70 + rnd() * 220) % 360 : Math.floor(rnd() * 360),
          orientation: Math.floor(rnd() * 4) * 45,
          complexity: 1 + rnd() * 1.6
        });
      }
      return {
        id: 'scene-' + (i + 1), label: label, kind: kind,
        width: W, height: H, bgLum: bgLum, textureEdges: texture,
        objects: objects, level: 0, events: []
      };
    });
  }

  function cloneScene(s) {
    return {
      id: s.id, label: s.label, kind: s.kind, width: s.width, height: s.height,
      bgLum: s.bgLum, textureEdges: s.textureEdges, level: s.level,
      events: s.events.slice(),
      objects: s.objects.map(function (o) { return Object.assign({}, o); })
    };
  }

  /*
   * Simplification levels (deterministic transforms on the object list):
   *  L1 mild:       background texture -55%, drop 35% of distractors
   *                 (lowest salience = smallest x contrast first).
   *  L2 moderate:   texture -90%, drop 65% of distractors, flatten hues
   *                 60% toward the scene mean hue, target size +15%.
   *  L3 aggressive: texture removed, drop 85% of distractors, hues fully
   *                 flattened, luminance posterized to 4 bands, and any
   *                 object smaller than 15px is removed as "noise" --
   *                 including the target, if the target is that small.
   * Posterization floors object luminance to a 1/3 band
   * (floor(lum*3)/3) but ceils the background (ceil(bgLum*3)/3) —
   * asymmetric bands, as in naive thresholding pipelines — which can
   * flip the sign of target contrast when target and background sit
   * in adjacent mid bands.
   */
  function simplify(scene, level) {
    if (level !== 0 && level !== 1 && level !== 2 && level !== 3) {
      throw new RangeError('level must be 0, 1, 2 or 3, got ' + level);
    }
    var s = cloneScene(scene);
    s.level = level;
    s.events = [];
    if (level === 0) return s;

    var target = s.objects.filter(function (o) { return o.isTarget; })[0];
    var distractors = s.objects.filter(function (o) { return !o.isTarget; });
    var dropFrac = [0, 0.35, 0.65, 0.85][level];
    var salience = function (o) { return o.size * Math.abs(o.lum - s.bgLum); };
    distractors.sort(function (a, b) { return salience(a) - salience(b); });
    var keep = distractors.slice(Math.floor(distractors.length * dropFrac));
    s.textureEdges = Math.round(s.textureEdges * [1, 0.45, 0.10, 0][level]);

    var meanHue = mean(s.objects.map(function (o) { return o.hue; }));
    var pull = [0, 0.3, 0.6, 1.0][level];
    var flatten = function (o) {
      o.hue = o.hue + hueSignedDelta(o.hue, meanHue) * pull;
      o.orientation = o.orientation / [1, 2, 4, 1000][level];
    };
    keep.forEach(flatten);
    if (target) {
      flatten(target);
      if (level >= 2) target.size = Math.round(target.size * 1.15);
    }

    if (level === 3) {
      var beforeSign = target ? Math.sign(target.lum - s.bgLum) : 0;
      keep.forEach(function (o) { o.lum = Math.floor(o.lum * 3) / 3; });
      if (target) target.lum = Math.floor(target.lum * 3) / 3;
      s.bgLum = clamp(Math.ceil(s.bgLum * 3) / 3, 0, 1);
      if (target && Math.sign(target.lum - s.bgLum) !== beforeSign && target.lum !== s.bgLum) {
        s.events.push('contrast-inverted');
      }
      if (target && target.lum === s.bgLum) s.events.push('contrast-zeroed');
    }

    var kept = keep.slice();
    if (target) {
      if (level === 3 && target.size < 15) {
        s.events.push('target-erased');
      } else {
        kept.push(target);
      }
    }
    s.objects = kept;
    return s;
  }

  /*
   * The objects each level removes, as they looked one level earlier:
   * peel(scene)[0] leaves at L1, [1] at L2, [2] at L3. Removal is nested
   * (one salience order), so these plus the L3 survivors are the original.
   */
  function peel(scene) {
    var states = [0, 1, 2, 3].map(function (level) { return simplify(scene, level); });
    return [1, 2, 3].map(function (level) {
      var kept = new Set(states[level].objects.map(function (o) { return o.id; }));
      return states[level - 1].objects.filter(function (o) { return !kept.has(o.id); });
    });
  }

  function hueSignedDelta(from, to) {
    var d = ((to - from) % 360 + 540) % 360 - 180;
    return d;
  }

  /*
   * Metrics (all computed on the synthetic object model, not pixels):
   *
   * 1. Edge density = (sum over objects of perimeter x complexity
   *    + background texture edges) / scene area.
   *    Perimeter proxy = 4 x size. Edge-density clutter lineage:
   *    Rosenholtz, Li & Nakano (2007) and later clutter-metric reviews.
   *
   * 2. Feature-congestion-LITE (explicitly a proxy, not the Rosenholtz
   *    original): sqrt( var(luminance) + var(hue/360) + var(orientation/180) )
   *    over all objects, scaled x100. The original uses local covariance
   *    of color, contrast and orientation; this lite version keeps the
   *    "variety of features present" idea in closed form.
   *
   * 3. Crowding load: sum over distractors of 1 / (1 + dist/60), i.e.
   *    nearby distractors weigh most (spacing-sensitive, Bouma-style
   *    critical-spacing motivation; proxy, not a fitted model).
   *
   * 4. Target signal (discriminability proxy):
   *    |targetLum - bgLum| + hueDistance(target, nearest distractor)/360.
   *    Zero if the target was erased. This is the "needed signal" term
   *    that simplification can destroy while clutter scores improve.
   */
  function computeMetrics(scene) {
    var area = scene.width * scene.height;
    var edgeSum = scene.textureEdges + scene.objects.reduce(function (sum, o) {
      return sum + 4 * o.size * o.complexity;
    }, 0);
    var edgeDensity = edgeSum / area;

    var fcLite = 100 * Math.sqrt(
      variance(scene.objects.map(function (o) { return o.lum; })) +
      variance(scene.objects.map(function (o) { return o.hue / 360; })) +
      variance(scene.objects.map(function (o) { return o.orientation / 180; }))
    );

    var target = scene.objects.filter(function (o) { return o.isTarget; })[0] || null;
    var crowding = 0, nearestHue = 180;
    if (target) {
      scene.objects.forEach(function (o) {
        if (o.isTarget) return;
        var d = Math.hypot(o.x - target.x, o.y - target.y);
        crowding += 1 / (1 + d / 60);
        nearestHue = Math.min(nearestHue, hueDist(o.hue, target.hue));
      });
    }
    var targetSignal = target
      ? Math.abs(target.lum - scene.bgLum) + nearestHue / 360
      : 0;

    return {
      objectCount: scene.objects.length,
      edgeDensity: edgeDensity,
      featureCongestionLite: fcLite,
      crowdingLoad: crowding,
      targetSignal: targetSignal,
      hueSignal: target ? nearestHue / 360 : 0,
      lumSignal: target ? Math.abs(target.lum - scene.bgLum) : 0,
      targetPresent: !!target,
      targetContrast: target ? target.lum - scene.bgLum : 0
    };
  }

  /*
   * Three-state verdict. Wording is about metrics on synthetic scenes,
   * never about a person.
   *  SIGNAL LOST: target erased, contrast inverted/zeroed, or target
   *               signal fell by more than 50%.
   *  CLEARER (metrics): edge density AND feature-congestion-lite both
   *               fell >=5% and target signal fell <=10%.
   *  ABSTAIN:     anything else -- metrics disagree, gains are marginal,
   *               or signal loss is moderate (10-50%). The model
   *               refuses to call it.
   */
  function verdict(before, after, events) {
    events = events || [];
    if (!after.targetPresent || events.indexOf('target-erased') >= 0) {
      return { state: 'signal-lost', rule: 'erased', reason: 'Target erased by simplification.' };
    }
    if (events.indexOf('contrast-inverted') >= 0) {
      return { state: 'signal-lost', rule: 'polarity', reason: 'Target contrast inverted by posterization.' };
    }
    if (events.indexOf('contrast-zeroed') >= 0) {
      return { state: 'signal-lost', rule: 'zeroed', reason: 'Target contrast zeroed by posterization.' };
    }
    if (before.hueSignal >= 0.10 && after.hueSignal <= 0.02) {
      return { state: 'signal-lost', rule: 'color', reason: 'Color identity flattened: hue separated the target from every distractor and is now gone.' };
    }
    var signalDrop = before.targetSignal > 0
      ? (before.targetSignal - after.targetSignal) / before.targetSignal : 0;
    if (signalDrop > 0.5) {
      return { state: 'signal-lost', rule: 'signal-drop', reason: 'Target signal fell ' + Math.round(signalDrop * 100) + '% (>50%).' };
    }
    var edgeGain = before.edgeDensity > 0
      ? (before.edgeDensity - after.edgeDensity) / before.edgeDensity : 0;
    var fcGain = before.featureCongestionLite > 0
      ? (before.featureCongestionLite - after.featureCongestionLite) / before.featureCongestionLite : 0;
    if (edgeGain >= 0.05 && fcGain >= 0.05 && signalDrop <= 0.10) {
      return { state: 'clearer', rule: 'clearer', reason: 'Both clutter metrics fell >=5% and target signal was preserved (drop <=10%).' };
    }
    var why = [];
    if (edgeGain < 0.05) why.push('edge-density gain ' + (edgeGain * 100).toFixed(1) + '% is marginal');
    if (fcGain < 0.05) why.push('feature-congestion-lite gain ' + (fcGain * 100).toFixed(1) + '% is marginal or negative');
    if (signalDrop > 0.10) why.push('target signal fell ' + Math.round(signalDrop * 100) + '%');
    return { state: 'abstain', rule: 'abstain', reason: 'Metrics disagree or gains are marginal: ' + why.join('; ') + '.' };
  }

  function runExperiment() {
    var scenes = generateScenes();
    var rows = [];
    scenes.forEach(function (scene) {
      var before = computeMetrics(scene);
      [1, 2, 3].forEach(function (level) {
        var afterScene = simplify(scene, level);
        var after = computeMetrics(afterScene);
        var v = verdict(before, after, afterScene.events);
        rows.push({
          sceneId: scene.id, label: scene.label, kind: scene.kind, level: level,
          before: before, after: after, events: afterScene.events, verdict: v
        });
      });
    });
    function agg(level, key) {
      var rs = rows.filter(function (r) { return r.level === level; });
      return {
        level: level,
        meanEdgeDensityBefore: mean(rs.map(function (r) { return r.before.edgeDensity; })),
        meanEdgeDensityAfter: mean(rs.map(function (r) { return r.after.edgeDensity; })),
        meanFcBefore: mean(rs.map(function (r) { return r.before.featureCongestionLite; })),
        meanFcAfter: mean(rs.map(function (r) { return r.after.featureCongestionLite; })),
        meanCrowdingBefore: mean(rs.map(function (r) { return r.before.crowdingLoad; })),
        meanCrowdingAfter: mean(rs.map(function (r) { return r.after.crowdingLoad; })),
        clearer: rs.filter(function (r) { return r.verdict.state === 'clearer'; }).length,
        abstain: rs.filter(function (r) { return r.verdict.state === 'abstain'; }).length,
        signalLost: rs.filter(function (r) { return r.verdict.state === 'signal-lost'; }).length
      };
    }
    return {
      sceneCount: scenes.length,
      rows: rows,
      byLevel: [agg(1), agg(2), agg(3)],
      failures: rows.filter(function (r) { return r.verdict.state === 'signal-lost'; }),
      abstentions: rows.filter(function (r) { return r.verdict.state === 'abstain'; })
    };
  }

  var api = {
    WIDTH: W, HEIGHT: H,
    generateScenes: generateScenes,
    simplify: simplify,
    peel: peel,
    computeMetrics: computeMetrics,
    verdict: verdict,
    runExperiment: runExperiment
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.ClearSceneCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
