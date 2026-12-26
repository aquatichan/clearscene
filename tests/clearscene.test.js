'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const core = require('../src/lib/core.js');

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

const scenes = core.generateScenes();
const lost = exp.failures;

test('simplify rejects a level outside 0..3 instead of returning NaN', () => {
  for (const bad of [-1, 4, 7, 1.5, NaN, undefined, '3']) {
    assert.throws(() => core.simplify(scenes[0], bad), RangeError, String(bad));
  }
});

test('peel layers plus L3 survivors are exactly the original objects', () => {
  for (const s of scenes) {
    const layers = core.peel(s);
    assert.equal(layers.length, 3);
    const ids = layers.flat().concat(core.simplify(s, 3).objects).map(o => o.id);
    assert.equal(ids.length, s.objects.length, s.label);
    assert.deepEqual(new Set(ids), new Set(s.objects.map(o => o.id)), s.label);
  }
});

test('the target leaves on a peel layer only when it is erased, and only at L3', () => {
  for (const s of scenes) {
    const [p1, p2, p3] = core.peel(s);
    assert.ok(!p1.concat(p2).some(o => o.isTarget), s.label);
    assert.equal(p3.some(o => o.isTarget),
      core.simplify(s, 3).events.includes('target-erased'), s.label);
  }
});

test('each verdict names the rule that produced it: 3 erased, 3 polarity, 3 color', () => {
  const count = rule => lost.filter(r => r.verdict.rule === rule).length;
  assert.deepEqual([count('erased'), count('polarity'), count('color')], [3, 3, 3]);
  assert.ok(exp.rows.every(r => typeof r.verdict.rule === 'string'));
});

test('stated limit: the signal score RISES in 6 of the 9 lost scenes', () => {
  const rose = lost.filter(r => r.after.targetSignal > r.before.targetSignal);
  assert.equal(rose.length, 6);
  assert.ok(rose.every(r => r.verdict.rule === 'polarity' || r.verdict.rule === 'color'));
});

test('color-identity loss is real: distractors match target hue and lightness at L3', () => {
  for (const s of scenes.filter(x => x.kind === 'color-coded-target')) {
    const after = core.simplify(s, 3);
    const t = after.objects.find(o => o.isTarget);
    for (const d of after.objects) {
      const dh = Math.abs(d.hue - t.hue) % 360;
      assert.ok(Math.min(dh, 360 - dh) < 1e-6, s.label);
      assert.equal(d.lum, t.lum, s.label);
    }
  }
});

test('verdict survives zero-clutter input without NaN', () => {
  const zero = { edgeDensity: 0, featureCongestionLite: 0, crowdingLoad: 0,
    targetSignal: 0, hueSignal: 0, lumSignal: 0, targetPresent: true };
  const v = core.verdict(zero, zero, []);
  assert.equal(v.state, 'abstain');
  assert.ok(!v.reason.includes('NaN'));
});

test('results.json matches a fresh run (no stale numbers)', () => {
  const saved = JSON.parse(fs.readFileSync(path.join(root, 'results.json'), 'utf8'));
  for (const a of exp.byLevel) {
    const s = saved.byLevel[a.level - 1];
    assert.deepEqual([s.clearer, s.abstain, s.signalLost], [a.clearer, a.abstain, a.signalLost]);
    assert.equal(s.meanEdgeDensityAfter, Number(a.meanEdgeDensityAfter.toFixed(5)));
    assert.equal(s.meanFeatureCongestionLiteAfter, Number(a.meanFcAfter.toFixed(2)));
    assert.equal(s.meanCrowdingLoadAfter, Number(a.meanCrowdingAfter.toFixed(2)));
  }
});

const analysis = require('../src/lib/analysis.js');
const route = require('../src/lib/route.js');
const storeLib = require('../src/store.js');

const read = f => fs.readFileSync(path.join(root, f), 'utf8');
function walk(dir) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
const APP = ['index.html', ...walk('src')];
const DOCS = ['README.md', 'writeup.md', 'DEVPOST.md', 'DEMO.md'];
const ANCHOR = 'Simplify a picture too far and you can lose the thing you were looking for.';
const BANK_DOIS = ['10.1167/7.2.17', '10.1145/1054972.1055078', '10.1038/226177a0', '10.1038/nn.2187',
  '10.1016/j.visres.2007.12.009', '10.1111/opo.13447', '10.1016/j.ridd.2022.104364',
  '10.1016/j.ridd.2024.104767', '10.1186/1471-2415-12-27', '10.3389/fnhum.2024.1496811',
  '10.3390/children9081114', '10.1038/s41598-024-53642-8'];

/* ---------- derived evidence ---------- */

test('level counts: 22/2/0, 20/4/0, 15/0/9', () => {
  assert.deepEqual([1, 2, 3].map(l => analysis.countsAt(l)), [
    { clearer: 22, abstain: 2, lost: 0 },
    { clearer: 20, abstain: 4, lost: 0 },
    { clearer: 15, abstain: 0, lost: 9 }]);
});

test('all 6 abstentions are a target-signal fall of 11 to 24 percent', () => {
  const drops = analysis.abstentions().map(a => Math.round(a.drop * 100));
  assert.equal(drops.length, 6);
  assert.equal(Math.min(...drops), 11);
  assert.equal(Math.max(...drops), 24);
});

test('guideline: the level each scene kind passes comes from the counts', () => {
  const pass = Object.fromEntries(analysis.kindReport().map(k => [k.id, [k.n, k.pass]]));
  assert.deepEqual(pass, {
    'standard': [12, 3], 'small-pale-target': [3, 2], 'posterize-risk': [3, 1],
    'color-coded-target': [3, 0], 'dense-crowding': [3, 3] });
  for (const k of analysis.kindReport().filter(x => ['small-pale-target', 'posterize-risk', 'color-coded-target'].includes(x.id))) {
    assert.equal(k.levels[2].lost, 3, k.id);
  }
});

test('the nine losses group into three mechanisms of three', () => {
  assert.deepEqual(analysis.lostGroups().map(g => [g.rule, g.scenes.length]),
    [['erased', 3], ['polarity', 3], ['color', 3]]);
  assert.equal(analysis.scoreRoseCount(), 6);
  assert.equal(analysis.crowdingCutWithTargetPct(), '84.7');
});

test('a review can only record what the rule says: lost is never "use"', () => {
  for (let i = 0; i < 24; i++) {
    for (const level of [1, 2, 3]) {
      const r = analysis.review(i, level);
      const state = analysis.outcome(i, level).verdict.state;
      assert.equal(r.decision, { clearer: 'use', abstain: 'hold', 'signal-lost': 'reject' }[state]);
    }
  }
});

test('the exported artifact is reproducible, carries its limits and reflects reviews', () => {
  const a = analysis.artifact({ '13:3': true, '0:2': true });
  const b = analysis.artifact({ '0:2': true, '13:3': true });
  assert.deepEqual(a, b, 'key order must not matter');
  assert.deepEqual(a.reviews.map(r => [r.scene, r.level, r.decision]), [[1, 2, 'use'], [14, 3, 'reject']]);
  assert.match(a.qualifier, /not a real-world rate/);
  assert.ok(JSON.stringify(a).includes('10.1111/opo.13447'));
  assert.equal(a.kinds.length, 5);
  assert.match(a.checksum, /^[0-9a-f]{8}$/);
  assert.notEqual(a.checksum, analysis.artifact({}).checksum);
});

test('CSV export has all 72 evaluations, quotes labels and marks reviews', () => {
  const csv = analysis.toCSV({ '14:3': true });
  const lines = csv.trim().split('\n');
  assert.equal(lines.length, 73);
  assert.match(lines[0], /^scene,label,kind,level,verdict,/);
  assert.ok(csv.includes('"Tiny sticker, busy wall"'));
  assert.equal(lines.filter(l => l.endsWith(',yes')).length, 1);
});

/* ---------- routes and shared state ---------- */

test('deep links parse; junk falls back instead of breaking', () => {
  assert.deepEqual(route.parse('#/lab?scene=14&level=3'), { page: 'lab', params: { scene: 13, level: 3 } });
  assert.deepEqual(route.parse('#/gallery?level=2&filter=abstain'), { page: 'gallery', params: { level: 2, filter: 'abstain' } });
  for (const h of ['', '#', '#/', '#/nope', '#lab', '#/__proto__', '#/constructor']) {
    assert.equal(route.parse(h).page, 'mission', h);
  }
  assert.deepEqual(route.parse('#/lab?scene=25&level=9&x=1').params, {});
  assert.deepEqual(route.parse('#/lab?scene=0&level=-1&filter=%').params, {});
  assert.equal(route.build('lab', { scene: 13, level: 3 }), '#/lab?scene=14&level=3');
  assert.equal(route.PAGES.length, 8);
});

function memory(initial) {
  const data = Object.assign({}, initial);
  return { data, getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); },
    removeItem: k => { delete data[k]; } };
}

test('store: state persists to the next session and resets', () => {
  const m = memory();
  const a = storeLib.create(m);
  a.set({ scene: 4, level: 2 });
  a.record(13, 3);
  const b = storeLib.create(m);
  assert.equal(b.get().scene, 4);
  assert.equal(b.get().level, 2);
  assert.deepEqual(b.get().decisions, { '13:3': true });
  b.unrecord(13, 3);
  assert.deepEqual(storeLib.create(m).get().decisions, {});
  b.reset();
  assert.equal(storeLib.create(m).get().scene, 13);
});

test('store: corrupted or hostile saved state is discarded field by field', () => {
  for (const raw of ['{', 'null', '[]', '"x"',
    JSON.stringify({ scene: 99, level: '2', galleryLevel: 0, filter: 'zzz', decisions: { '99:9': true, '1:0': true, 'a': 1 }, visited: 5 })]) {
    const s = storeLib.create(memory({ 'clearscene.v1': raw })).get();
    assert.equal(s.scene, 13, raw);
    assert.equal(s.level, 0, raw);
    assert.equal(s.galleryLevel, 3, raw);
    assert.equal(s.filter, 'all', raw);
    assert.deepEqual(s.decisions, {}, raw);
  }
});

test('store: a browser that blocks storage still works for the session', () => {
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
  const s = storeLib.create(broken);
  s.record(0, 1);
  assert.deepEqual(s.get().decisions, { '0:1': true });
  assert.equal(s.saved(), false);
  s.record(0, 0);
  assert.deepEqual(s.get().decisions, { '0:1': true }, 'L0 is not a decision');
});

/* ---------- shipped files ---------- */

test('no clinical or human-benefit claims in shipped copy', () => {
  const banned = [
    /diagnos(es|ing|tic tool for)/i,
    /treat(s|ment|ing)\b/i,
    /improv\w+ (vision|visual search|search time|outcomes)/i,
    /helps? (patients|children|people with)/i,
    /clinical(ly)? (proven|validated|effective)/i,
    /search time (improved|reduced|fell)/i,
    /reaction time (improved|reduced|fell)/i
  ];
  for (const file of [...APP, ...DOCS]) {
    const text = read(file);
    for (const re of banned) assert.ok(!re.test(text), `${file} matches banned claim ${re}`);
  }
});

test('offline: no external resource, no network call, no build step', () => {
  const html = read('index.html');
  assert.ok(!/(src|href)="https?:/.test(html));
  assert.ok(!/type="module"/.test(html), 'modules do not load from file://');
  for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    assert.ok(fs.existsSync(path.join(root, m[1])), `missing ${m[1]}`);
  }
  for (const f of walk('src')) {
    const text = read(f);
    assert.ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|@import|url\(\s*["']?https?:/.test(text), f);
    if (f.endsWith('.js')) assert.ok(html.includes(`src="${f}"`), `${f} is not loaded`);
  }
});

test('the headline sentence is the same everywhere', () => {
  for (const f of ['src/pages/mission.js', 'README.md', 'DEVPOST.md', 'DEMO.md']) {
    assert.ok(read(f).includes(ANCHOR), f);
  }
});

test('the set qualifier travels with 9 of 24 in every document and page', () => {
  for (const f of [...DOCS, ...walk('src/pages')]) {
    const text = read(f);
    if (/9 of (the )?24/.test(text)) assert.match(text, /not a real-world rate|QUALIFIER/, f);
  }
});

test('references come only from the verified bank', () => {
  for (const f of [...APP, ...DOCS]) {
    const text = read(f);
    assert.ok(!/PMC13399066|PMC5778470|PMH0052729|to re-verify|Semizer|10\.1167\/jov/i.test(text), f);
    for (const m of text.matchAll(/10\.\d{4,9}\/[A-Za-z0-9._\-]+[A-Za-z0-9]/g)) {
      assert.ok(BANK_DOIS.includes(m[0]), `${f} cites ${m[0]}`);
    }
  }
  for (const doi of BANK_DOIS.slice(0, 9)) {
    assert.ok(read('src/lib/refs.js').includes(doi), doi);
    assert.ok(read('writeup.md').includes(doi), doi);
  }
});

test('documents quote the computed L3 reductions', () => {
  const l3 = exp.byLevel[2];
  const red = (b, a) => ((b - a) / b * 100).toFixed(1);
  const figures = [
    red(l3.meanEdgeDensityBefore, l3.meanEdgeDensityAfter),
    red(l3.meanFcBefore, l3.meanFcAfter),
    red(l3.meanCrowdingBefore, l3.meanCrowdingAfter)
  ];
  assert.deepEqual(figures, ['80.7', '75.0', '86.6']);
  for (const file of ['README.md', 'writeup.md', 'DEVPOST.md']) {
    for (const f of figures) assert.ok(read(file).includes(f), `${file} missing ${f}`);
  }
});

test('banned decoration stays out of the UI', () => {
  const ui = APP.map(read).join('\n');
  for (const re of [/gradient\s*\(/i, /backdrop-filter/i, /box-shadow/i, /text-shadow/i,
    /text-transform:\s*uppercase/i, /\u00b7|\u2022|&middot;|&bull;/, /\p{Extended_Pictographic}/u,
    /<footer/i, /lorem|coming soon/i]) {
    assert.ok(!re.test(ui), `UI matches ${re}`);
  }
});

test('stated limit: every unflagged scene has look-alikes of the target at L3', () => {
  let n = 0;
  core.generateScenes().forEach(scene => {
    const after = core.simplify(scene, 3);
    if (core.verdict(core.computeMetrics(scene), core.computeMetrics(after), after.events).state === 'signal-lost') return;
    const t = after.objects.find(o => o.isTarget);
    const twins = after.objects.filter(o => !o.isTarget && o.lum === t.lum && Math.abs(o.hue - t.hue) % 360 < 1);
    assert.ok(twins.length >= 2, scene.id);
    n++;
  });
  assert.equal(n, 15);
});

test('the honesty label is in the permanent top bar', () => {
  const bar = read('index.html').split('<header')[1].split('</header>')[0];
  for (const word of ['Synthetic', 'proxy', 'simulated', 'no person measured']) {
    assert.ok(bar.includes(word), word);
  }
});

test('stated limit: without the polarity rule the lost count would be 6', () => {
  const still = lost.filter(r => core.verdict(r.before, r.after, []).state === 'signal-lost');
  assert.equal(still.length, 6);
});

