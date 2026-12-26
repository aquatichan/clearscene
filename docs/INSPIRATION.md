# Inspiration, written before the multi-page build

What was actually looked at: the peel-plane panel of the art-direction image,
and web search on 2026-12-25 for before/after sliders, connected scatterplots,
layered 3D scroll pieces and model cards. Mobbin needs a paid plan and the
Awwwards search returned no usable descriptions, so neither is claimed as a
source.

## 1. Peel planes (art-direction image, bottom-left)

Glass simplification layers lifted off one scene. Here each plane is the exact
set of objects one level removes (`core.peel`), so the depth of the stack is the
level. The planes are flat outlined sheets; glass effects, the car and the tree
are left out because no repo data drives them.
Used on: Mission, Scene Lab.

## 2. Before/after slider (Knight Lab JuxtaposeJS)

<https://github.com/nuknightlab/juxtapose>
Two frames registered on top of each other with one divider. Here the frames are
the same seeded scene at L0 and L3, so the only differences on screen are the
ones the transform made. Rebuilt with a native range input, so it works with a
keyboard and offline.
Used on: Failures.

## 3. Connected scatterplot (Hannah Fairfield, New York Times, 2010 and 2012)

<https://idl.uw.edu/mosaic/examples/driving-shifts.html>
A path through two measures, with the third variable (there: year) running along
it. Here the running variable is the simplification level: clutter removed on x,
target-signal score on y, one path per scene. Readers find this chart hard, so
it gets written annotations, two labelled threshold lines and a plain list of
which scenes are marked and why.
Used on: Tradeoff.

## 4. Photographic contact sheet

Every frame from the roll at the same size, edge to edge, numbered, with marks
on the ones that matter. Here: all 24 scenes at one level, a verdict edge on each
frame and a mark on frames the reader has reviewed. It reads as evidence, where
a card grid reads as a product list.
Used on: Gallery.

## 5. Model card as a take-away document

<https://arxiv.org/abs/1810.03993>
A short record that states what something is good for, where it fails and how it
was tested, on the same page. Here: the level each scene kind passes, the counts
behind it, the reader's own reviews and the limits, printable as one artifact.
Used on: Guideline card.

## Palette and type

One ground colour that always means the verdict: slate (original), green
(clearer), amber (abstain), red (signal lost); elsewhere ink and a cool paper tinted from the slate.
Bricolage Grotesque for words, IBM Plex Mono for numbers, both bundled.
The mark is three offset planes with the target on the last one.
