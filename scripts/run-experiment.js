'use strict';
const fs = require('fs');
const path = require('path');
const core = require('../src/lib/core.js');

const r = core.runExperiment();
const pct = (b, a) => Number(((b - a) / b * 100).toFixed(1));
const summary = {
  sceneCount: r.sceneCount,
  evaluations: r.rows.length,
  seed: 20261226,
  byLevel: r.byLevel.map(a => ({
    level: a.level,
    meanEdgeDensityBefore: Number(a.meanEdgeDensityBefore.toFixed(5)),
    meanEdgeDensityAfter: Number(a.meanEdgeDensityAfter.toFixed(5)),
    edgeDensityReductionPct: pct(a.meanEdgeDensityBefore, a.meanEdgeDensityAfter),
    meanFeatureCongestionLiteBefore: Number(a.meanFcBefore.toFixed(2)),
    meanFeatureCongestionLiteAfter: Number(a.meanFcAfter.toFixed(2)),
    featureCongestionLiteReductionPct: pct(a.meanFcBefore, a.meanFcAfter),
    meanCrowdingLoadBefore: Number(a.meanCrowdingBefore.toFixed(2)),
    meanCrowdingLoadAfter: Number(a.meanCrowdingAfter.toFixed(2)),
    crowdingLoadReductionPct: pct(a.meanCrowdingBefore, a.meanCrowdingAfter),
    clearer: a.clearer, abstain: a.abstain, signalLost: a.signalLost
  })),
  failures: r.failures.map(f => ({
    scene: f.label, kind: f.kind, level: f.level,
    events: f.events, reason: f.verdict.reason
  })),
  abstentions: r.abstentions.map(f => ({
    scene: f.label, kind: f.kind, level: f.level, reason: f.verdict.reason
  }))
};
const out = path.join(__dirname, '..', 'results.json');
fs.writeFileSync(out, JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
console.log('Wrote', out);
