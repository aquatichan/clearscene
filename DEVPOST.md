# ClearScene: After You Tidy the Picture, Can the Child Still Find It?

**Research prototype.** Synthetic scenes, stand-in measures, not tested with people. It is not medical advice and measures no one's vision.

**Try it:** https://clearscene.vercel.app (no install, no account)

**Simplify a picture too far and you can lose the thing you were looking for.**

## Inspiration

Cerebral visual impairment (CVI) is a vision problem that starts in the brain. In virtual-reality tasks, people with CVI showed impaired visual search, including people with normal or near-normal acuity, with a trend of getting worse as the task got harder [10]. When looking at natural scenes, their eyes were driven mainly by what stood out [11]. In a toy-box search task, the CVI group did worse at both the smallest and the largest spacing tested [7]. Another study found search more impaired in children with CVI than in children with ADHD, dyslexia or typical development, especially in crowded or unstructured displays [8]. A systematic review reports a crowding effect in children with CVI about three times that of adults with normal vision [9].

So it is natural to tidy a picture: remove the background, drop objects, flatten colors. But a clutter score is not the whole answer. In 72 children with CVI, some computer clutter scores matched what observers called cluttered, and none tracked visual fatigue [6].

We pictured a teacher or parent simplifying a worksheet or a photo of a toy shelf for one child. "Is it less busy?" is easy to answer by looking. The question that matters is **"Can the thing this child needs still be found?"**

## What it does

ClearScene draws 24 everyday-style scenes, each with one circled target, and simplifies each at three strengths: Light, Medium and Strong. Here is what you can click.

- **Start.** Drag a slider and watch a coin disappear along with the clutter. Two more buttons show a red pen blending in and a grey key flipping from lighter than its background to darker.
- **Check yours.** Load your own original and simplified pictures, circle what must be found, then compare them side by side, close up and without color. A seven-step checklist follows. Pictures stay in your browser tab. They get no score, because our measures have not been tested on photographs.
- **Try a scene.** Peel one scene level by level and see exactly which objects each step removed. For the coin at Strong, outlines fall 84.1% and the target score goes from 0.131 to zero (open "Numbers and notes" to see them).
- **All scenes** and **Chart.** All 24 at once, or every scene at every strength on one grid.
- **What gets lost**, **How it works** and **Checklist.** The nine losses before and after, every formula and source, and a printable card.

A **2-minute tour** button walks the main path.

## How we built it

Plain JavaScript, canvas and CSS, with no build step and no server. Scenes are generated in code with a fixed seed (20261226), so everyone gets the same pictures. We used no patient images and no outside dataset. Automated tests share one core file with the app.

We compute four measures on the list of objects, not on pixels:

- **Edge density:** how much outline and texture there is [1].
- **Feature congestion, lite:** how varied shade, color and angle are. It is a simple stand-in for the published measure [1][2].
- **Crowding load:** how many objects sit close to the target, motivated by research on crowding [3][4][5].
- **Target signal:** how far the target is from its background in shade and from its nearest neighbor in color.

A target is flagged **lost** if it is deleted, if it was told apart by color and that color is gone, if its contrast flips or vanishes, or if its signal falls by more than half. A scene is **less cluttered** only if both clutter scores fall at least 5% while the signal falls at most 10%. Anything in between is **unsure**, and a person should look.

## Evaluation

**Main question:** of the 9 scenes built so their target gets lost at Strong, how many does each way of judging catch?

The baseline is to trust clutter scores alone, calling a picture better when edge density and congestion both fall at least 5%.

| Way of judging (Strong setting) | Lost targets caught, of 9 | Other scenes flagged, of 15 |
|---|---|---|
| Clutter scores alone | 0 | 0 |
| Plus: flag if target signal falls over half | 3 | 0 |
| ClearScene's full rules | 9 | 0 |

Read this carefully. **We wrote both the scenes and the rules**, so 9 of 9 is true by design and is not an accuracy figure. What the table shows is narrower: a picture can score as much cleaner on both clutter measures while its target is deleted, blended in or flipped. That happened in all 9. 9 of 24 is not a real-world rate.

| Strength | Edge density | Congestion | Crowding | Less cluttered | Unsure | Lost |
|---|---|---|---|---|---|---|
| Light | −30.8% | −33.7% | −34.9% | 22 | 2 | 0 |
| Medium | −59.7% | −55.9% | −64.6% | 20 | 4 | 0 |
| Strong | −80.7% | −75.0% | −86.6% | 15 | 0 | 9 |

In plain words: the setting with the best clutter scores is the only one that lost targets.

## Where it fails

- **"Not flagged" does not mean easy to find.** At Strong, in all 15 unflagged scenes at least two other shapes end up the same shade and color as the target. Our rules never test whether it can be picked out from them.
- **The flipped cases are debatable.** Each flipped target becomes the only shape of its shade, so it may be easier to find. Without that rule the count is 6.
- **The target signal can point the wrong way.** It rises in the 3 blend-in cases, where the target now matches every other object. A separate rule has to catch them.
- **"Clutter falls" is an average.** In a few scenes the congestion score rises at some step.
- **Drawings are not photographs,** and every object is a rounded square. "Coin" and "key" are labels.
- **Nobody has tried it.** No teacher, parent or person with CVI has used the checklist.

## Who benefits, and who could be harmed

**Who could benefit:** teachers of students with visual impairment, therapists and families who adapt materials, and through them the person using those materials. We have not measured any benefit.

**Who could be harmed:** a child whose materials are changed because a tool said so. A "not flagged" result could be read as "safe", and it is not. This is why pictures you load get no score, why "unsure" is an answer, and why the checklist ends by asking the person or their vision professional.

## Challenges and what we learned

Our target score went **up** in three scenes where the target had become identical in shade and color to everything around it, because the background had turned white. A single number was not enough.

A skeptical review before submission also showed that our wording claimed too much. We had said the other 15 scenes "kept" their target. They were only not flagged, and we changed the app, the text and the video to say so.

We learned that "the clutter went down" and "you can still find it" are separate checks.

## What's next

- Compare the target with the other objects, not only with the background.
- Run the published Feature Congestion measure on real photographs.
- Build scenes someone else designs, so the rules can fail.
- Try the checklist with teachers of students with visual impairment.

## Attribution

The video shows Figures 1 and 2 of Manley, Bennett and Merabet (2022), https://doi.org/10.3390/children9081114, used under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Figure 2 is cropped to the toybox success rate and reaction time.

All scenes are drawn by our code. Fonts are Bricolage Grotesque and IBM Plex Mono (SIL Open Font License). There are no third-party code libraries. The before and after slider idea comes from tools such as JuxtaposeJS, rebuilt here with a standard range input. The Feature Congestion idea is from Rosenholtz and colleagues; an existing Python package, visual-clutter, computes it on real images (https://github.com/kargaranamir/visual-clutter).

## AI tools

The first build of the core and its tests was made with Muse. Claude rebuilt the interface, added tests, reviewed the claims and drafted this text. A GPT-generated image was used only as art direction and is not included. The voiceover in the video was generated with ElevenLabs. I directed the work. Scene generation, measures and verdicts are deterministic code.

## References

1. Rosenholtz, R., Li, Y., & Nakano, L. (2007). Measuring visual clutter. Journal of Vision, 7(2), 17, 1–22. https://doi.org/10.1167/7.2.17
2. Rosenholtz, R., Li, Y., Mansfield, J., & Jin, Z. (2005). Feature congestion: A measure of display clutter. Proc. ACM CHI 2005, 761–770. https://doi.org/10.1145/1054972.1055078
3. Bouma, H. (1970). Interaction effects in parafoveal letter recognition. Nature, 226, 177–178. https://doi.org/10.1038/226177a0
4. Pelli, D. G., & Tillman, K. A. (2008). The uncrowded window of object recognition. Nature Neuroscience, 11, 1129–1135. https://doi.org/10.1038/nn.2187
5. Levi, D. M. (2008). Crowding, an essential bottleneck for object recognition: A mini-review. Vision Research, 48(5), 635–654. https://doi.org/10.1016/j.visres.2007.12.009
6. Van Hove, C., Damiano, C., & Ben Itzhak, N. (2025). The relation between clutter and visual fatigue in children with cerebral visual impairment. Ophthalmic & Physiological Optics, 45(2), 514–541. https://doi.org/10.1111/opo.13447
7. Zhang, X., Manley, C. E., Micheletti, S., Tesic, I., Bennett, C. R., Fazzi, E. M., & Merabet, L. B. (2022). Assessing visuospatial processing in cerebral visual impairment using a novel and naturalistic static visual search task. Research in Developmental Disabilities, 131, 104364. https://doi.org/10.1016/j.ridd.2022.104364
8. Hokken, M. J., Stein, N., Pereira, R. R., Rours, I. G. I. J. G., Frens, M. A., van der Steen, J., Pel, J. J. M., & Kooiker, M. J. G. (2024). Eyes on CVI: Eye movements unveil distinct visual search patterns in cerebral visual impairment compared to ADHD, dyslexia, and neurotypical children. Research in Developmental Disabilities, 151, 104767. https://doi.org/10.1016/j.ridd.2024.104767
9. Huurneman, B., Boonstra, F. N., Cox, R. F. A., Cillessen, A. H. N., & van Rens, G. (2012). A systematic review on ‘foveal crowding’ in visually impaired children and perceptual learning as a method to reduce crowding. BMC Ophthalmology, 12, 27. https://doi.org/10.1186/1471-2415-12-27
10. Manley, C. E., Bennett, C. R., & Merabet, L. B. (2022). Assessing higher-order visual processing in cerebral visual impairment using naturalistic virtual-reality-based visual search tasks. Children, 9(8), 1114. https://doi.org/10.3390/children9081114
11. Walter, K., Manley, C. E., Bex, P. J., & Merabet, L. B. (2024). Visual search patterns during exploration of naturalistic scenes are driven by saliency cues in individuals with cerebral visual impairment. Scientific Reports, 14, 3074. A correction was published the same year. https://doi.org/10.1038/s41598-024-53642-8
