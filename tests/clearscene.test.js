'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const core = require('../core.js');

const root = path.join(__dirname, '..');
const exp = core.runExperiment();

test('at least 20 labeled synthetic scenes, each with exactly one target', () => {
  const scenes = core.generateScenes();
  assert.ok(scenes.length >= 20, `got ${scenes.length}`);
  for (const s of scenes) {
    assert.ok(s.label.length > 0);
    assert.equal(s.objects.filter(o => o.isTarget).length, 1, s.label);
  }
});

test('deterministic: two runs produce identical aggregates', () => {
  assert.deepEqual(core.runExperiment().byLevel, exp.byLevel);
});

test('metrics move: mean edge density, FC-lite and crowding fall at every level', () => {
  for (const a of exp.byLevel) {
    assert.ok(a.meanEdgeDensityAfter < a.meanEdgeDensityBefore, `L${a.level} edge`);
    assert.ok(a.meanFcAfter < a.meanFcBefore, `L${a.level} fc-lite`);
    assert.ok(a.meanCrowdingAfter < a.meanCrowdingBefore, `L${a.level} crowding`);
  }
});

test('metrics move monotonically with level (means)', () => {
  const [l1, l2, l3] = exp.byLevel;
  assert.ok(l1.meanEdgeDensityAfter > l2.meanEdgeDensityAfter);
  assert.ok(l2.meanEdgeDensityAfter > l3.meanEdgeDensityAfter);
  assert.ok(l1.meanFcAfter > l2.meanFcAfter);
  assert.ok(l2.meanFcAfter > l3.meanFcAfter);
  assert.ok(l1.meanCrowdingAfter > l2.meanCrowdingAfter);
  assert.ok(l2.meanCrowdingAfter > l3.meanCrowdingAfter);
});

test('failure case: small pale targets are erased at L3 by the size rule', () => {
  const erased = exp.failures.filter(f => f.events.includes('target-erased'));
  assert.equal(erased.length, 3);
  for (const f of erased) {
    assert.equal(f.level, 3);
    assert.equal(f.after.targetPresent, false);
    assert.equal(f.after.targetSignal, 0);
    assert.equal(f.verdict.state, 'signal-lost');
  }
});

test('failure case: posterization inverts mid-tone target contrast at L3', () => {
  const inverted = exp.failures.filter(f => f.events.includes('contrast-inverted'));
  assert.equal(inverted.length, 3);
  for (const f of inverted) {
    assert.ok(Math.sign(f.before.targetContrast) !== Math.sign(f.after.targetContrast),
      `${f.label}: ${f.before.targetContrast} -> ${f.after.targetContrast}`);
    assert.equal(f.verdict.state, 'signal-lost');
  }
});

test('failure case: hue flattening destroys color-coded target identity at L3', () => {
  const color = exp.failures.filter(f => /Color identity/.test(f.verdict.reason));
  assert.equal(color.length, 3);
  for (const f of color) {
    assert.ok(f.before.hueSignal >= 0.10);
    assert.ok(f.after.hueSignal <= 0.02);
  }
});

test('no signal loss at L1 or L2; all 9 losses are at L3', () => {
  assert.equal(exp.byLevel[0].signalLost, 0);
  assert.equal(exp.byLevel[1].signalLost, 0);
  assert.equal(exp.byLevel[2].signalLost, 9);
});

test('abstention triggers when metrics disagree (signal falls while clutter falls)', () => {
  assert.ok(exp.abstentions.length >= 1);
  for (const a of exp.abstentions) {
    assert.equal(a.verdict.state, 'abstain');
    assert.ok(a.after.edgeDensity < a.before.edgeDensity, a.label);
  }
  // The color-coded scenes are the designed disagreement: clutter down,
  // target signal down double digits at L2.
  const colorL2 = exp.abstentions.filter(a => a.kind === 'color-coded-target' && a.level === 2);
  assert.equal(colorL2.length, 3);
});

test('verdict unit: marginal gains abstain, erased target loses, clean gain clears', () => {
  const base = { edgeDensity: 0.03, featureCongestionLite: 40, crowdingLoad: 10,
    targetSignal: 0.8, hueSignal: 0.01, lumSignal: 0.6, targetPresent: true };
  const clean = { ...base, edgeDensity: 0.015, featureCongestionLite: 20, targetSignal: 0.78 };
  assert.equal(core.verdict(base, clean, []).state, 'clearer');
  const marginal = { ...base, edgeDensity: 0.029, featureCongestionLite: 39 };
  assert.equal(core.verdict(base, marginal, []).state, 'abstain');
  const gone = { ...clean, targetPresent: false, targetSignal: 0 };
  assert.equal(core.verdict(base, gone, ['target-erased']).state, 'signal-lost');
  const disagree = { ...clean, targetSignal: 0.6 }; // clutter down, signal -25%
  assert.equal(core.verdict(base, disagree, []).state, 'abstain');
});

test('verdict counts sum to 24 per level and 72 evaluations total', () => {
  assert.equal(exp.rows.length, 72);
  for (const a of exp.byLevel) assert.equal(a.clearer + a.abstain + a.signalLost, 24);
});

test('no clinical or human-benefit claims in shipped copy', () => {
  const banned = [
    /diagnos(es|ing|tic tool for)/i,
    /treat(s|ment|ing)\b/i,
    /improv\w+ (vision|visual search|search time|outcomes)/i,
    /helps? (patients|children|people with)/i,
    /clinical(ly)? (proven|validated|effective)/i,
    /validates? sable/i,
    /search time (improved|reduced|fell)/i,
    /reaction time (improved|reduced|fell)/i
  ];
  for (const file of ['index.html', 'app.js', 'core.js', 'README.md', 'writeup.md']) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    for (const re of banned) {
      assert.ok(!re.test(text), `${file} matches banned claim ${re}`);
    }
  }
});

test('print stylesheet isolates the before/after pair, not the first section', () => {
  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.ok(css.includes('main>section:not(:nth-of-type(2))'),
    'paper+phone proxy print must keep the Try-a-scene section (2nd)');
  assert.ok(!css.includes('section:not(:first-of-type)'));
});

test('no external resources in the web app (no CDN, no build step)', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(!/https?:\/\//.test(html.replace(/doi\.org/g, '')), 'external URL in index.html');
  assert.ok(!/src="http/.test(html) && !/href="http/.test(html));
});
