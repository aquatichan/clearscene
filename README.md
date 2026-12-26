# ClearScene

Simplify a picture too far and you can lose the thing you were looking for.

9 of 24 describes this designed set of synthetic scenes and is not a real-world rate. Proxy metrics, simulated transforms, no person measured. Educational and research use only.

![Start page](screenshots/01-mission-1440.png)

## Run it

- **Live:** https://clearscene.vercel.app
- **App:** open `index.html` in a browser. No build step, no server, no network, no keys.
- **Tests:** `node --test` (40 tests).
- **Numbers:** `node scripts/run-experiment.js` rewrites `results.json`.
- **Static hosting:** upload the folder as it is.

| Page | Link | What you do there |
|---|---|---|
| 1 Start | `#/mission` | Drag a before and after |
| 2 Check yours | `#/own` | Compare your own pictures; nothing leaves the tab |
| 3 Try a scene | `#/lab?scene=14&level=3` | Peel a scene, record a decision |
| 4 All scenes | `#/gallery?level=3&filter=signal-lost` | See all 24 at one level |
| 5 Chart | `#/tradeoff?level=3` | Every scene at every strength |
| 6 What gets lost | `#/failures` | Nine losses, before and after |
| 7 How it works | `#/method` | Formulas, rule, limits, sources |
| 8 Checklist | `#/export` | Check your own picture; print or download |

Keys: 1 to 8 change page; arrows and space drive the page's main object; `[` and `]` change scene in the lab. **2-minute tour** walks the two-minute path. Your scene, level and reviews are kept in the browser until you press Reset.

## Results

| Level | Edge density | FC-lite | Crowding | Less cluttered | Unsure | Target lost |
|---|---|---|---|---|---|---|
| L1 | 0.03245 → 0.02247 (−30.8%) | 41.38 → 27.42 (−33.7%) | 11.25 → 7.32 (−34.9%) | 22/24 | 2/24 | 0/24 |
| L2 | 0.03245 → 0.01307 (−59.7%) | 41.38 → 18.26 (−55.9%) | 11.25 → 3.98 (−64.6%) | 20/24 | 4/24 | 0/24 |
| L3 | 0.03245 → 0.00625 (−80.7%) | 41.38 → 10.35 (−75.0%) | 11.25 → 1.51 (−86.6%) | 15/24 | 0/24 | 9/24 |

## Architecture

```mermaid
flowchart LR
  T["24 templates, seeded"] --> C["src/lib/core.js<br>simplify, metrics, verdict"]
  C --> A["src/lib/analysis.js<br>counts, guidance, artifact"]
  C --> E["scripts/run-experiment.js<br>results.json"]
  A --> P["src/pages (8)"]
  R["src/lib/route.js"] --> M["src/main.js"]
  M --> P
  S["src/store.js<br>scene, level, reviews"] <--> P
  P --> G["Guideline card<br>print, JSON, CSV"]
```

| Path | What it is |
|---|---|
| `src/lib/core.js` | Scenes, transforms, peel layers, metrics, verdict rule. Unchanged by the interface. |
| `src/lib/analysis.js` | Everything derived from the core. |
| `src/pages/`, `src/components/` | One file per page; canvas renderer, tour, helpers. |
| `src/styles/` | Tokens, layout, page styles. |
| `tests/clearscene.test.js` | Numbers, mechanisms, routes, saved state, export, citations, banned claims. |

Plain scripts rather than ES modules, so the page also opens straight from disk.

## Limits

- **Not flagged is not the same as easy to find.** At strong, in all 15 unflagged scenes at least two other shapes end up the same shade and color as the target.
- **The set is built to fail in known ways.** 9 of 24 is not a real-world rate.
- **The score misses 6 of the 9.** In those scenes the target-signal score holds or rises, and two rules (contrast inverted, hue identity flattened) mark them lost. Without the contrast rule the count would be 6.
- **Erasure flatters crowding.** Over the 21 scenes that keep a target, the L3 crowding reduction is 84.7%, not 86.6%.
- **The size rule applies to the target only.** It does not remove small distractors.
- **Proxies.** FC-lite is not the Rosenholtz measure; crowding load is not a fitted model. Lightness is a model value, hue is averaged arithmetically.
- **No search time, no human data, no benefit claim.**

Sources and the one claim each supports are on the Method page and in [writeup.md](writeup.md).

## AI disclosure

First build of the core and its tests: Muse. Interface, restructure, added tests and text: Claude. A GPT-generated image was used only as art direction and is not shipped. The voiceover in the submitted video was generated with ElevenLabs. Directed by Aaron Qin. Scenes, metrics and verdicts are deterministic code.

Fonts: Bricolage Grotesque and IBM Plex Mono, SIL Open Font License.
