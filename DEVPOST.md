# ClearScene: did the cleaner picture keep what matters?

Simplify a picture too far and you can lose the thing you were looking for.

We drew 9 scenes to test three ways it happens: the thing is deleted, blends in, or flips shade. All 9 lost it at the strongest setting, and our three rules flag none of the other 15. Not flagged does not mean easy to find: in all 15, at least two other shapes end up the same shade and color as the target. So 9 of 24 describes this designed set of synthetic scenes and is not a real-world rate.

**Try it:** https://clearscene.vercel.app

## What it is

Cerebral visual impairment (CVI) is a vision problem that starts in the brain. People who prepare pictures for someone with CVI often remove clutter. ClearScene is a small browser simulator that asks whether the thing to find survived that. It draws 24 scenes, simplifies each at three strengths, and marks each result as kept, unsure or lost. It ends with a checklist a teacher or parent can apply to their own picture. You can also load your own original and simplified pictures, mark what needs to be found, compare them side by side, close up and without color, and go through the checklist. The pictures stay in the browser tab. No score is given for them, because the measures have not been tested on photographs. It has not been tested with people.

## Scientific accuracy

Published findings, kept separate from our simulated results:

- People with CVI showed impaired visual search in virtual-reality tasks, with a trend of worsening as demand rose, including those with normal or near-normal acuity (Manley, Bennett and Merabet, 2022, https://doi.org/10.3390/children9081114).
- Their search of natural scenes was driven mainly by image salience (Walter and others, 2024, https://doi.org/10.1038/s41598-024-53642-8).
- In 72 children with CVI, some algorithmic clutter metrics correlated with observed clutter and none with visual fatigue (Van Hove, Damiano and Ben Itzhak, 2025, https://doi.org/10.1111/opo.13447).

In the simulation:

| Strength | Edge density | FC-lite | Crowding load | Less cluttered | Unsure | Target lost |
|---|---|---|---|---|---|---|
| L1 | −30.8% | −33.7% | −34.9% | 22/24 | 2/24 | 0/24 |
| L2 | −59.7% | −55.9% | −64.6% | 20/24 | 4/24 | 0/24 |
| L3 | −80.7% | −75.0% | −86.6% | 15/24 | 0/24 | 9/24 |

The nine losses:

- **Deleted (3).** A small, pale target falls under a 15px noise rule.
- **Blends in (3).** Every object ends up the same shade and color as the target.
- **Flipped (3).** A mid-tone target goes from lighter than its background to darker. This is a judgement call: each is then the only shape of its shade, so it may even be easier to find. Without the rule the count is 6.

In 6 of the 9 our own "stands out" score goes up, so two explicit rules mark them lost. The measures are proxies, computed on an object list and not on pixels. No person was measured and no benefit is claimed. Over the 21 scenes that keep a target, the L3 crowding reduction is 84.7%.

## Innovation

Most clutter measures ask how busy a picture is. ClearScene asks a second question at the same time: can you still find the thing? Tools that score clutter on real images already exist, such as the visual-clutter Python package (https://github.com/kargaranamir/visual-clutter); ClearScene is about checking the target, not about a better score. It shows each removed layer, and it says "unsure" when the two answers disagree.

## Impact

The intended users are teachers, therapists and families who adapt materials. It lets them compare their own pictures at the spot that matters and go through a seven-step checklist. The comparison is by eye, and nobody has tried it yet, which is the main gap.

## Execution

Plain JavaScript, canvas and CSS. No build step, no network. Scenes come from a parameter table with seed 20261226. The app and 40 automated tests share one core file. Every control was reached by keyboard in an automated Tab pass, and pages were checked at 1440, 375 and 320px.

## Presentation

Start with a draggable before and after, then your own pictures. Then one scene step by step, all 24 at once, the 24-by-3 chart, the three causes and the checklist. The click path is in `DEMO.md`.

## What is next

Test measures on real photographs, replace FC-lite with the published Feature Congestion measure [1], add a measure of whether the target differs from the other objects, and test the checklist with teachers of students with visual impairment.

## AI disclosure

The first build of the core and its tests was made with Muse. Claude rebuilt the interface, added tests and drafted this text. A GPT-generated image was used only as art direction and is not included. I directed the work. Scene generation, measures and verdicts are deterministic code.

## References

- Rosenholtz, R., Li, Y., & Nakano, L. (2007). Measuring visual clutter. Journal of Vision, 7(2), 17, 1–22. https://doi.org/10.1167/7.2.17
- Van Hove, C., Damiano, C., & Ben Itzhak, N. (2025). The relation between clutter and visual fatigue in children with cerebral visual impairment. Ophthalmic & Physiological Optics, 45(2), 514–541. https://doi.org/10.1111/opo.13447
- Manley, C. E., Bennett, C. R., & Merabet, L. B. (2022). Assessing higher-order visual processing in cerebral visual impairment using naturalistic virtual-reality-based visual search tasks. Children, 9(8), 1114. https://doi.org/10.3390/children9081114
- Walter, K., Manley, C. E., Bex, P. J., & Merabet, L. B. (2024). Visual search patterns during exploration of naturalistic scenes are driven by saliency cues in individuals with cerebral visual impairment. Scientific Reports, 14, 3074. A correction was published the same year. https://doi.org/10.1038/s41598-024-53642-8

The full numbered list is in `writeup.md` and on the How it works page.

Typefaces: Bricolage Grotesque and IBM Plex Mono, SIL Open Font License.
