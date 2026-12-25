# ClearScene — NeuroQuest floor entry

**Exact state (Dec 22, 2026 build):** static web app + deterministic
core + test suite, built locally. **Not submitted.** Deadline per pack:
Sat Dec 26, 2026, 2:00pm CT; recognition only, $0 cash. Submission,
video, and any filming of the paper+phone proxy remain Aaron's yes/no
decisions — none has happened.

## What it is

A clutter-metrics simulator. 24 synthetic labeled scenes (generated in
code, seed 20261226 — no photographs, no patient images, no external
dataset) are simplified at three levels (L1 mild, L2 moderate, L3
aggressive) and scored with edge density, feature-congestion-lite
(explicitly a proxy, not the Rosenholtz original), crowding load, and a
target-signal term. A three-state verdict — *clearer (metrics)* /
*abstain* / *signal lost* — refuses to call cases where clutter metrics
and target signal disagree.

Headline result, exact from `node scripts/run-experiment.js`
(also in `results.json`):

| Level | Edge density | FC-lite | Crowding | Clearer | Abstain | Signal lost |
|---|---|---|---|---|---|---|
| L1 | 0.03245 → 0.02247 (−30.8%) | 41.38 → 27.42 (−33.7%) | 11.25 → 7.32 (−34.9%) | 22/24 | 2/24 | 0/24 |
| L2 | 0.03245 → 0.01307 (−59.7%) | 41.38 → 18.26 (−55.9%) | 11.25 → 3.98 (−64.6%) | 20/24 | 4/24 | 0/24 |
| L3 | 0.03245 → 0.00625 (−80.7%) | 41.38 → 10.35 (−75.0%) | 11.25 → 1.51 (−86.6%) | 15/24 | 0/24 | 9/24 |

L3 wins every clutter metric and destroys the target in 9 of 24 scenes:
3 erased by the under-15px noise rule, 3 contrast-inverted by
asymmetric posterization, 3 color-identity-flattened by full hue
flattening. All 6 abstentions are scenes where clutter fell but target
signal fell 11–24%.

## Run it

- App: open `index.html` in a browser (no build step, no external CDN,
  no network). Or `python3 -m http.server` in this directory.
- Tests: `node --test` (14 tests).
- Numbers: `node scripts/run-experiment.js` rewrites `results.json`.

## Files

- `core.js` — deterministic scene generation, simplification transforms,
  metrics, verdict. Shared by browser and Node.
- `index.html` / `styles.css` / `app.js` — simulator UI, aggregate
  table recomputed live from `core.js`, failure/abstention galleries,
  formulas, honesty ledger, references, printable paper+phone proxy.
- `tests/clearscene.test.js` — metrics move, monotonicity, the three
  failure modes, abstention triggers, verdict unit cases, banned-claim
  scan of shipped copy, no-external-resources check.
- `writeup.md` — rubric-mapped submission writeup.
- `results.json` — exact aggregate output of the experiment script.

## Boundaries (firewall)

- Educational / research simulator only. No claim about any person's
  vision, no screening or assessment claim, no human data.
- Simulated search time is deliberately omitted: no fitted parameters
  exist for these synthetic scenes.
- Distinct artifact: a software simulator and metrics exercise. It
  contains no hardware design, budget, or bench plan for any other
  project, and makes no claim about any other project. (Related prior
  interest in cerebral visual impairment is the only lineage.)
- Paper+phone proxy is shipped ready-to-print/ready-to-film; it has
  **not** been filmed and no filmed result is claimed.

## AI disclosure

Built with AI assistance (Muse) under Aaron Qin's direction, from the
Dec 21, 2026 evidence pack. Scene generation, transforms, metrics, and
verdict are deterministic code; every number in the writeup is
reproducible with the commands above.
