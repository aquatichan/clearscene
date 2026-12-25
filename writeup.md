# ClearScene: when simplification deletes the target

*A clutter-metrics simulator with counted failure cases and an
abstention state. Synthetic scenes only; no human data; no claim about
any person's vision.*

## Background and motivation

Visual search is harder in crowded, unstructured displays for people
with cerebral visual impairment (CVI), even when acuity is normal
[3]. Naturalistic search tasks show sensitivity to set size, spacing,
and clutter in CVI [4], and dorsal-stream dysfunction can constrict
the effective attentional field as scene complexity rises [5].
Crowding — flankers impairing target identification — is reported at
roughly three times the magnitude in CVI compared with normal-vision
adults [6].

That literature motivates scene simplification. But it also contains
the warning this project is built around: algorithmic clutter metrics
correlate with observed clutter yet not with visual fatigue in
children with CVI (rs up to 0.51 for clutter; no correlation with
fatigue), so a metric going down is not, by itself, evidence that
anything got better for a person [2]. ClearScene therefore asks a
narrower, measurable question:

**On a labeled synthetic scene set, how much do clutter/crowding
indices fall under simplification — and in how many scenes does
simplification destroy the target signal while the clutter score
improves?**

## Methodology

**Scenes.** 24 synthetic labeled scenes generated deterministically in
code (seed 20261226): 12 standard cluttered scenes, 3 small-pale-target,
3 posterize-risk (mid-tone target on mid-tone background), 3
color-coded-target (distractors share the target's luminance, so hue is
the only distinguishing signal), 3 dense-crowding. Provenance is the
parameter table in `core.js`; there are no photographs, no patient
images, and no external dataset.

**Simplification levels.** L1 (mild): drop 35% of distractors (lowest
salience first), background texture −55%, hues pulled 30% toward the
scene mean. L2 (moderate): drop 65%, texture −90%, hues pulled 60%,
target enlarged 15%. L3 (aggressive): drop 85%, texture removed, hues
fully flattened, luminance posterized asymmetrically (objects floor to
a band, background ceils — a naive-thresholding pattern), and objects
under 15px deleted as noise, target included.

**Metrics** (computed on the object model, formulas in the app):
edge density = (Σ perimeter-proxy × complexity + texture edges) /
area, in the clutter-metric lineage of Rosenholtz, Li & Nakano [1];
feature-congestion-lite = 100 × √(var(luminance) + var(hue/360) +
var(orientation/180)) — explicitly a lite proxy for the Rosenholtz
original, which uses local covariance of color, contrast, and
orientation [1][7]; crowding load = Σ 1/(1 + distance/60) over
distractors, spacing-sensitive but not a fitted model; target signal =
|target luminance − background luminance| + hue distance to nearest
distractor / 360, zero if the target is erased.

**Three-state verdict.** *Clearer (metrics)*: both clutter metrics
fall ≥5% and target signal falls ≤10%. *Signal lost*: target erased,
contrast inverted or zeroed, color identity flattened, or target
signal falls >50%. *Abstain*: anything else — the model declines to
call it. Simulated search time is deliberately omitted: no fitted
parameters exist for these scenes, and an invented reaction-time
number would be the kind of unmeasured claim this project argues
against.

## Findings (exact, reproducible)

24 scenes × 3 levels = 72 evaluations (`node scripts/run-experiment.js`,
`results.json`):

| Level | Edge density (mean) | FC-lite (mean) | Crowding (mean) | Clearer | Abstain | Signal lost |
|---|---|---|---|---|---|---|
| L1 | 0.03245 → 0.02247 (−30.8%) | 41.38 → 27.42 (−33.7%) | 11.25 → 7.32 (−34.9%) | 22/24 | 2/24 | 0/24 |
| L2 | 0.03245 → 0.01307 (−59.7%) | 41.38 → 18.26 (−55.9%) | 11.25 → 3.98 (−64.6%) | 20/24 | 4/24 | 0/24 |
| L3 | 0.03245 → 0.00625 (−80.7%) | 41.38 → 10.35 (−75.0%) | 11.25 → 1.51 (−86.6%) | 15/24 | 0/24 | 9/24 |

Three findings:

1. **Aggressive simplification is a metrics trap.** L3 produces the
   largest clutter reductions on every index (−80.7% edge density,
   −75.0% FC-lite, −86.6% crowding) and simultaneously destroys the
   target in 9 of 24 scenes (37.5%). A clutter-only dashboard ranks
   L3 best; the verdict ranks it worst.
2. **Failure has three distinct mechanisms**, each 3 of 24 at L3:
   small pale targets erased by the under-15px noise rule;
   mid-tone targets contrast-inverted by asymmetric posterization
   (target–background contrast changes sign); color-coded targets
   whose hue identity is flattened away (hue signal ≥0.197 before,
   ≤0.02 after, in all three color-coded scenes).
3. **Abstention concentrates exactly where theory predicts.**
   All 6 abstentions are scenes where clutter fell but target signal
   fell 11–24%: the three color-coded scenes at L2 (signal −20%,
   −24%, −21%), two of them already at L1 (−11% each), and one
   posterize-risk scene at L2 (−19%). Moderate simplification is
   where "clearer" and "signal-eroding" overlap, and the honest
   output there is *abstain*, not a forced label.

A printable paper+phone proxy ships with the app (print the
before/after pair, photograph at fixed distance) as a physical sanity
check on contrast/spacing survival. It is ready to film; it has not
been filmed, and no filmed result is claimed.

## Rubric map

- **Scientific Accuracy (30%)** — claims are limited to what the model
  measures; the metrics-≠-fatigue limit from Van Hove et al. [2] is
  stated in the app and here; lite/proxy metrics are labeled as such;
  no human-performance number is reported or simulated.
- **Innovation and Creativity (25%)** — the contribution is not another
  simplification filter but a verdict grammar for simplification:
  clearer / abstain / signal-lost, with failure mechanisms counted
  (9/72) rather than hidden.
- **Potential Impact (20%)** — educational/research: a reproducible
  demonstration that clutter scores can improve while the needed
  signal disappears, usable by students and designers reasoning about
  accessible scene design. No individual benefit is claimed.
- **Execution and Quality (15%)** — deterministic core shared by app
  and tests; 14 automated tests (`node --test`) covering metric
  movement, monotonicity, all three failure modes, abstention
  triggers, and a banned-claim scan of the shipped copy; aggregate
  table in the app recomputed live from the same core.
- **Presentation (10%)** — before/after scenes, per-scene metric
  table, clickable failure/abstention galleries, formulas, honesty
  ledger, and references in one static page with no build step.

## Limitations

Synthetic object-model scenes are not photographs and not visual
perception; metric formulas are proxies (FC-lite especially, incl. arithmetic rather than circular hue handling); scene
kinds were designed to expose known failure mechanisms, so the 9/24
L3 loss rate describes this labeled set, not any real-world frequency;
nothing here speaks to any individual's vision, and the entry makes
no screening or assessment claim. It is a distinct software
simulator/metrics artifact with no hardware design or claim about any
other project.

## AI disclosure

Built with AI assistance (Muse) under Aaron Qin's direction from a
Dec 21, 2026 evidence pack. All numbers are reproducible from the
shipped code.

## References

1. Rosenholtz, R., Li, Y., & Nakano, L. (2007). Measuring visual
   clutter. *Journal of Vision*, 7(2), 17. doi:10.1167/7.2.17.
2. Van Hove et al. (2025). Clutter and visual fatigue in children with
   cerebral visual impairment. PubMed 39918271. (Algorithmic clutter
   metrics correlate with observed clutter, rs up to 0.51, but not
   with visual fatigue.)
3. Visual search in cerebral visual impairment in crowded /
   unstructured displays (CVI n=22 vs ADHD/dyslexia/neurotypical).
   ScienceDirect S0891422224000994.
4. Naturalistic visual-search task in CVI (n=38 vs controls n=53; set
   size 1–36; spacing manipulations). doi:10.1016/j.ridd.2022.104364.
   *Bibliographic details flagged for re-verification before print
   citation, per evidence pack.*
5. Dorsal-stream dysfunction / simultanagnosia and scene complexity.
   *Frontiers in Human Neuroscience* (2024).
   doi:10.3389/fnhum.2024.1496811.
6. Foveal crowding systematic review (CVI crowding magnitude ~3×
   normal-vision adults). PubMed Health PMH0052729.
7. Clutter-metric reviews: PMC13399066; PMC5778470.
