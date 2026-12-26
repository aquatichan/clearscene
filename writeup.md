# ClearScene: when simplification deletes the target

Simplify a picture too far and you can lose the thing you were looking for.

ClearScene is a small simulator that draws 24 synthetic scenes, simplifies each at three strengths and checks whether the thing to find survived. We built 9 of the scenes to test three ways it can be lost: deleted, blending in, or flipping shade. All 9 lost it at the strongest setting and our three rules flag none of the other 15. So 9 of 24 describes this designed set and is not a real-world rate. No person was measured and no claim is made about any person's vision.

## Background

Cerebral visual impairment (CVI) is a vision problem that starts in the brain, and one setting where clutter is studied. People with CVI showed impaired visual search in virtual-reality tasks, with a trend of worsening as demand rose [10], and their search of natural scenes was driven mainly by image salience [11]. In a toy-box search task the CVI group did worse at both the smallest and the largest spacing tested [7]. An eye-tracking study found search more impaired in the CVI group than in ADHD, dyslexia and neurotypical groups, especially in crowded or unstructured displays [8]. A systematic review reports a crowding effect in children with CVI about three times that of adults with normal vision [9]. These studies motivate the question; they do not validate these scenes.

Two ideas from vision science are why clutter and the target are measured separately. Feature Congestion and Edge Density measure how cluttered a display is and relate to search performance [1][2]. Crowding means an object that can be identified alone can become unrecognizable among close flankers, with critical spacing of roughly half its eccentricity [3][4][5]. A lower clutter score therefore does not show that the target is still usable.

In 72 children with CVI, some algorithmic clutter metrics correlated with observed clutter (rs −0.30 to 0.51) and none with visual fatigue, and the authors conclude that algorithms alone may not fully capture environmental clutter [6]. So ClearScene reports its measures and says "unsure" instead of claiming benefit.

## Method

**Scenes.** 24 synthetic scenes generated in code (seed 20261226): 12 standard, 3 small-pale-target, 3 mid-tone (posterize risk), 3 color-coded-target and 3 dense-crowding. No photographs, patient images or external dataset. The last kinds were designed to expose specific failure mechanisms.

**Levels.** L1: background texture −55%, drop 35% of distractors (smallest size × contrast first), pull hues 30% toward the scene mean, halve orientation. L2: texture −90%, drop 65%, hues 60%, orientation quartered, target +15% size. L3: texture removed, drop 85%, hues fully flattened, orientation near zero, lightness posterized to thirds (objects round down, ground rounds up), and a target under 15px is deleted. The size rule applies to the target only.

**Metrics** on the object list, not on pixels:

- Edge density = (Σ 4 × size × complexity + texture edges) / scene area, in the edge-density lineage [1].
- Congestion-lite (proxy) = 100 × √(var(lightness) + var(hue/360) + var(orientation/180)). The published Feature Congestion measure uses local covariance of color, contrast and orientation on image pixels [1][2].
- Crowding load (proxy) = Σ over distractors of 1/(1 + distance/60). Spacing-sensitive and Bouma-motivated [3][4][5]; not a fitted model and not eccentricity-based.
- Target signal (proxy) = |target lightness − ground lightness| + hue distance to the nearest distractor / 360; zero if the target is gone.

**Verdict, in order.** Signal lost if the target is erased, its contrast is inverted or zeroed, its hue identity is flattened, or its signal falls more than 50%. Clearer only if edge density and congestion-lite both fall at least 5% and target signal falls at most 10%. Otherwise abstain. Simulated search time is omitted because no parameters were fitted for these scenes.

## Findings

72 evaluations (`node scripts/run-experiment.js`, `results.json`):

| Level | Edge density (mean) | FC-lite (mean) | Crowding (mean) | Clearer | Abstain | Signal lost |
|---|---|---|---|---|---|---|
| L1 | 0.03245 → 0.02247 (−30.8%) | 41.38 → 27.42 (−33.7%) | 11.25 → 7.32 (−34.9%) | 22/24 | 2/24 | 0/24 |
| L2 | 0.03245 → 0.01307 (−59.7%) | 41.38 → 18.26 (−55.9%) | 11.25 → 3.98 (−64.6%) | 20/24 | 4/24 | 0/24 |
| L3 | 0.03245 → 0.00625 (−80.7%) | 41.38 → 10.35 (−75.0%) | 11.25 → 1.51 (−86.6%) | 15/24 | 0/24 | 9/24 |

1. **The best clutter scores come with the losses.** L3 has the largest reductions on every measure and is the only level that loses targets.
2. **Three mechanisms, three scenes each:** small pale targets erased; mid-tone targets contrast-inverted; color-coded targets flattened in hue. Color variability matters for clutter and is captured by Feature Congestion but not by edge density [1].
3. **Abstention.** All 6 abstentions (2 at L1, 4 at L2) are clutter falling while target signal fell 11–24%.
4. **The score itself catches 3 of the 9.** In the inverted and flattened scenes the target-signal score holds or rises (0.083 to 0.333 on the grey key). Two rules mark them lost. Without the contrast rule the count would be 6.
5. **Guidance by scene kind.** By these measures, standard and dense scenes are clearer through L3 (see the first limitation below). Small-pale scenes pass L2. Mid-tone scenes pass L1. Color-coded scenes pass no level and go to a person. This is evidence about these scene kinds, 3 scenes for each risk kind.

## Rubric map

- **Scientific accuracy (30%)**: each source supports one stated claim; proxies are labeled beside their formulas; disagreements between score and rule are shown.
- **Innovation (25%)**: the interaction is the method; abstention, failure autopsies and a recorded review are part of the product.
- **Impact (20%)**: a counted result with its baseline, and a guideline card a designer can take away. No individual benefit is claimed.
- **Execution (15%)**: one core shared by eight pages and 40 tests; offline; reproducible.
- **Presentation (10%)**: deep-linked pages and a two-minute tour.

## Limitations

"Not flagged" is not the same as easy to find. At L3 hues are flattened to one, and in all 15 unflagged scenes at least two other shapes end up the same shade and color as the target. The blends-in rule fires only where color alone separated the target beforehand. Tools that compute clutter on real images already exist, such as the visual-clutter Python package (https://github.com/kargaranamir/visual-clutter).

Synthetic object-model scenes are not photographs and not perception. The metrics are proxies, with arithmetic rather than circular hue handling and uncalibrated lightness. Crowding load is zero once a target is erased; over the 21 L3 scenes that keep a target the crowding reduction is 84.7%. This is a software simulator with no hardware.

## AI disclosure

The voiceover in the submitted video was generated with ElevenLabs. The first build of the core and tests was made with Muse under Aaron Qin's direction. Claude rebuilt the interface, added tests and revised this text. A GPT-generated image was used only as art direction. All numbers are reproducible from the shipped code.

## References

The same numbered list appears on the How it works page.

1. Rosenholtz, R., Li, Y., & Nakano, L. (2007). Measuring visual clutter. Journal of Vision, 7(2), 17, 1–22. https://doi.org/10.1167/7.2.17 (PMID 18217832)
2. Rosenholtz, R., Li, Y., Mansfield, J., & Jin, Z. (2005). Feature congestion: A measure of display clutter. Proc. ACM CHI 2005, 761–770. https://doi.org/10.1145/1054972.1055078
3. Bouma, H. (1970). Interaction effects in parafoveal letter recognition. Nature, 226, 177–178. https://doi.org/10.1038/226177a0
4. Pelli, D. G., & Tillman, K. A. (2008). The uncrowded window of object recognition. Nature Neuroscience, 11, 1129–1135. https://doi.org/10.1038/nn.2187
5. Levi, D. M. (2008). Crowding, an essential bottleneck for object recognition: A mini-review. Vision Research, 48(5), 635–654. https://doi.org/10.1016/j.visres.2007.12.009
6. Van Hove, C., Damiano, C., & Ben Itzhak, N. (2025). The relation between clutter and visual fatigue in children with cerebral visual impairment. Ophthalmic & Physiological Optics, 45(2), 514–541. https://doi.org/10.1111/opo.13447 (PMID 39918271)
7. Zhang, X., Manley, C. E., Micheletti, S., Tesic, I., Bennett, C. R., Fazzi, E. M., & Merabet, L. B. (2022). Assessing visuospatial processing in cerebral visual impairment using a novel and naturalistic static visual search task. Research in Developmental Disabilities, 131, 104364. https://doi.org/10.1016/j.ridd.2022.104364 (PMID 36334401)
8. Hokken, M. J., Stein, N., Pereira, R. R., Rours, I. G. I. J. G., Frens, M. A., van der Steen, J., Pel, J. J. M., & Kooiker, M. J. G. (2024). Eyes on CVI: Eye movements unveil distinct visual search patterns in cerebral visual impairment compared to ADHD, dyslexia, and neurotypical children. Research in Developmental Disabilities, 151, 104767. https://doi.org/10.1016/j.ridd.2024.104767 (PMID 38861794)
9. Huurneman, B., Boonstra, F. N., Cox, R. F. A., Cillessen, A. H. N., & van Rens, G. (2012). A systematic review on ‘foveal crowding’ in visually impaired children and perceptual learning as a method to reduce crowding. BMC Ophthalmology, 12, 27. https://doi.org/10.1186/1471-2415-12-27 (PMID 22824242)
10. Manley, C. E., Bennett, C. R., & Merabet, L. B. (2022). Assessing higher-order visual processing in cerebral visual impairment using naturalistic virtual-reality-based visual search tasks. Children, 9(8), 1114. https://doi.org/10.3390/children9081114
11. Walter, K., Manley, C. E., Bex, P. J., & Merabet, L. B. (2024). Visual search patterns during exploration of naturalistic scenes are driven by saliency cues in individuals with cerebral visual impairment. Scientific Reports, 14, 3074. A correction was published the same year. https://doi.org/10.1038/s41598-024-53642-8
