/* Method: how a verdict is made, what it cannot show, and the sources. */
(function () {
  'use strict';
  var CS = window.CS, A = CS.analysis, U = CS.ui;

  function refItem(r) {
    return '<li id="ref-' + r.n + '" value="' + r.n + '" tabindex="-1">' + U.esc(r.cite) +
      ' <a href="https://doi.org/' + r.doi + '" rel="noreferrer">doi:' + r.doi + '</a><span>Used for: ' + U.esc(r.supports) + '</span></li>';
  }

  CS.pages.method = function (view, app, params) {
    var kinds = A.kindReport().map(function (k) { return k.n + ' ' + k.name.toLowerCase(); }).join(', ');
    view.innerHTML =
      '<section class="sheet-paper">' +
        '<h1 tabindex="-1">How a verdict is made.</h1>' +
        '<ol class="pipeline"><li>24 templates, seed 20261226</li><li>simplify to L1, L2 or L3</li><li>four proxy metrics</li><li>one verdict rule</li><li>your review</li><li>checklist</li></ol>' +

        '<h2>Verdict rule, checked in this order</h2>' +
        '<ol class="rules">' +
        '<li>Target erased: <b>signal lost</b>.</li>' +
        '<li>Target contrast inverted, or zeroed: <b>signal lost</b>.</li>' +
        '<li>Hue separation was at least 0.10 and is now at most 0.02: <b>signal lost</b>.</li>' +
        '<li>Target signal fell more than 50%: <b>signal lost</b>.</li>' +
        '<li>Edge density and congestion-lite both fell at least 5%, and target signal fell at most 10%: <b>clearer</b>.</li>' +
        '<li>Anything else: <b>abstain</b>.</li></ol>' +
        '<p>Abstain is the point: the model does not call a case where the clutter metrics and the target signal disagree. All ' + A.abstentions().length + ' abstentions are clutter falling while target signal fell 11 to 24%. ' +
        'In this set the zeroed-contrast and over-50% rules fire in no scene.</p>' +

        '<h2>Limits</h2>' +
        '<ul class="limits">' +
        '<li>' + A.DESIGN + '</li>' +
        '<li>' + A.FAIRNESS + '</li>' +
        '<li>Synthetic scenes are not perception. No person is measured, and nothing here shows any benefit to anyone.</li>' +
        '<li>' + A.QUALIFIER + '</li>' +
        '<li>In ' + A.scoreRoseCount() + ' of the 9 lost scenes the target-signal score rises. Rules mark them lost; the score would not. Without the inverted-contrast rule the lost count would be 6.</li>' +
        '<li>Erased targets score zero crowding. Over the 21 scenes that keep a target, the L3 crowding reduction is ' + A.crowdingCutWithTargetPct() + '%, not the headline mean.</li>' +
        '<li>There is no search-time model: no parameters were fitted for these scenes.</li></ul>' +
        '<p>Reproduce: <code>node scripts/run-experiment.js</code> writes results.json, and <code>node --test</code> checks it.</p>' +

        U.more('The 24 synthetic scenes',
        '<p>Every scene is generated in code from a template and a seeded generator (mulberry32, seed 20261226 plus 7919 per scene). No photographs, no patients, no external dataset. ' +
        'Each has one target among 26 to 62 distractors. The kinds: ' + kinds + '. The small-pale, mid-tone and color-coded kinds were designed to expose failure mechanisms. ' +
        'In dense scenes 14 distractors start near the target; in color-coded scenes distractors share the target\u2019s lightness.</p>') +
        U.more('What each strength changes',
        '<div class="scroll"><table class="left"><thead><tr><th>Step</th><th>L1</th><th>L2</th><th>L3</th></tr></thead><tbody>' +
        '<tr><th scope="row">Background texture removed</th><td>55%</td><td>90%</td><td>all</td></tr>' +
        '<tr><th scope="row">Distractors dropped, smallest size \u00d7 contrast first</th><td>35%</td><td>65%</td><td>85%</td></tr>' +
        '<tr><th scope="row">Hues pulled toward the scene mean</th><td>30%</td><td>60%</td><td>100%</td></tr>' +
        '<tr><th scope="row">Orientation divided by</th><td>2</td><td>4</td><td>1000</td></tr>' +
        '<tr><th scope="row">Target size</th><td>same</td><td>+15%</td><td>+15%</td></tr>' +
        '<tr><th scope="row">Lightness posterized to thirds</th><td>no</td><td>no</td><td>objects down, ground up</td></tr>' +
        '<tr><th scope="row">Target under 15px deleted (target only)</th><td>no</td><td>no</td><td>yes</td></tr>' +
        '</tbody></table></div>') +
        U.more('The four measures and their formulas',
        '<h3>Edge density</h3><pre>(\u03a3 4 \u00d7 size \u00d7 complexity + textureEdges) / (640 \u00d7 400)</pre>' +
        '<p>A measure in the edge-density lineage ' + U.cite(1) + ', computed on the object list and not on pixels.</p>' +
        '<h3>Congestion-lite (proxy)</h3><pre>100 \u00d7 \u221a( var(lightness) + var(hue / 360) + var(orientation / 180) )</pre>' +
        '<p>A proxy, not the published Feature Congestion measure. It keeps the idea of the variety of features present in closed form; the original uses local covariance of color, contrast and orientation on image pixels ' + U.cite(1) + '. ' +
        'The intuition: a display is more cluttered the harder it is to add a new item that would reliably draw attention ' + U.cite(2) + '.</p>' +
        '<h3>Crowding load (proxy)</h3><pre>\u03a3 over distractors of 1 / (1 + distance / 60);   0 if the target is gone</pre>' +
        '<p>A spacing-sensitive proxy, Bouma-motivated ' + U.cite(3) + U.cite(4) + U.cite(5) + '. It is not a fitted crowding model and it is not eccentricity-based.</p>' +
        '<h3>Target signal (proxy)</h3><pre>|targetLightness \u2212 groundLightness| + hueDistance(target, nearest distractor) / 360;   0 if the target is gone</pre>' +
        '<p>With no distractor left, the hue distance counts as 180 degrees.</p>') +
        U.more('Sources (' + CS.refs.list.length + ')', '<ol class="refs">' + CS.refs.list.map(refItem).join('') + '</ol>') +
      '</section>';

    function focusRef(n) {
      var li = view.querySelector('#ref-' + n);
      if (!li) return;
      li.closest('details').open = true;
      li.scrollIntoView({ block: 'center' });
      li.focus({ preventScroll: true });
    }
    // The router scrolls to the top after mounting, so jump afterwards.
    var timer = params.ref ? setTimeout(function () { focusRef(params.ref); }, 0) : 0;

    return {
      update: function (next) { if (next.ref) focusRef(next.ref); },
      destroy: function () { clearTimeout(timer); }
    };
  };
})();
