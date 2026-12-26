/* Start: the problem, a before and after you can drag, then the counts and the research. */
(function () {
  'use strict';
  var CS = window.CS, A = CS.analysis, S = CS.scene, U = CS.ui;
  var ANCHOR = 'Simplify a picture too far and you can lose the thing you were looking for.';
  // One scene for each way a target gets lost.
  var EXAMPLES = [[13, 'Coin is deleted'], [18, 'Red pen blends in'], [15, 'Key flips shade']];
  var NOW = {
    original: 'Nothing removed yet. Drag the slider to simplify the right picture.',
    clearer: 'Less cluttered, and the target is still there to find.',
    abstain: 'Unsure: the target got harder to tell apart. A person should check.'
  };
  var LOST = {
    erased: 'Target lost: it was deleted along with the clutter. The dashed circle shows where it was.',
    color: 'Target lost: it now has the same shade and color as everything around it.',
    polarity: 'Counted as lost: it flipped from lighter than its background to darker. It is now the only shape of its shade, so this one is a judgement call.'
  };

  CS.pages.mission = function (view, app) {
    view.innerHTML =
      '<section class="start">' +
        '<p class="intro">Cerebral visual impairment (CVI) is a vision problem that starts in the brain. ' +
          'ClearScene is for people who declutter pictures for someone with CVI: it checks whether the thing to find survived. Not tested with people.</p>' +
        '<h1 class="anchor" tabindex="-1">' + ANCHOR + '</h1>' +
        '<p class="explain">We drew 9 scenes to test three ways it happens: the thing is deleted, blends in, or flips shade. All 9 lost it at the strongest setting; our rules flag none of the other 15, though in those the target now looks like other shapes. ' +
          'So 9 of 24 is how this set was designed, not a real-world rate.</p>' +
        '<div class="pair">' +
          '<figure><canvas id="was" width="640" height="400" role="img"></canvas><figcaption>Before</figcaption></figure>' +
          '<figure><canvas id="is" width="640" height="400" role="img"></canvas><figcaption id="is-name"></figcaption></figure>' +
        '</div>' +
        '<div class="morph"><label for="morph">Simplify the right picture</label>' +
          '<input type="range" id="morph" min="0" max="3" step="1" value="3"></div>' +
        '<p class="caption" id="caption" role="status"></p>' +
        '<div class="examples" role="group" aria-label="Example scene">' + EXAMPLES.map(function (e) {
          return '<button type="button" data-scene="' + e[0] + '">' + e[1] + '</button>';
        }).join('') + '</div>' +
        '<p class="actions"><a class="go" href="#/own">Check your own pictures</a><a id="open">Step through this scene</a></p>' +
      '</section>' +
      '<section class="sheet-paper">' +
        '<h2>Why this matters: research with people</h2>' +
        '<p>These findings come from published studies, not from ClearScene.</p>' +
        '<ul class="limits">' +
          '<li>In virtual-reality search tasks, people with CVI did worse than age-matched people without it, with a trend toward doing worse as the task got more demanding, including those with normal or near-normal sharpness of sight (Manley and others, 2022) ' + U.cite(10) + '.</li>' +
          '<li>When searching pictures of natural scenes, where people with CVI looked was driven mainly by how much things stood out (Walter and others, 2024) ' + U.cite(11) + '.</li>' +
          '<li>In children with CVI, computer clutter scores matched what observers called cluttered for some measures, but did not track visual fatigue (Van Hove and others, 2025) ' + U.cite(6) + '.</li>' +
        '</ul>' +
        '<p>So removing clutter is not enough on its own: the thing to find still has to stand out. That is the one thing ClearScene checks, on drawings.</p>' +
        '<h2>What the simulation found</h2>' +
        '<p>Everything below is computed on 24 computer-drawn scenes.</p>' +
        '<div class="scroll">' + U.levelTable('Average over 24 synthetic scenes. L1 to L3 are three strengths of simplifying; higher removes more. Proxy means a simple stand-in for a published measure.') + '</div>' +
        '<p class="note">' + A.QUALIFIER + ' ' + A.DESIGN + ' <a href="#/failures">See how each target was lost</a>.</p>' +
      '</section>';

    var $ = function (id) { return view.querySelector('#' + id); };
    var scene = 13;

    function render() {
      var level = +$('morph').value, o = A.outcome(scene, level), state = o.verdict.state;
      S.draw($('was'), scene, 0, { heavy: 1.8 });
      S.draw($('is'), scene, level, { heavy: 1.8 });
      $('was').setAttribute('aria-label', 'Before. ' + S.describe(scene, 0));
      $('is').setAttribute('aria-label', 'After. ' + S.describe(scene, level));
      $('is-name').textContent = 'After: ' + A.LEVELS[level];
      $('morph').setAttribute('aria-valuetext', A.LEVELS[level]);
      $('caption').textContent = U.sceneName(scene) + '. ' + (state === 'signal-lost' ? LOST[o.verdict.rule] : NOW[state]);
      $('caption').setAttribute('data-v', state);
      $('open').setAttribute('href', '#/lab?scene=' + (scene + 1) + '&level=' + level);
      [].forEach.call(view.querySelectorAll('[data-scene]'), function (b) {
        b.setAttribute('aria-pressed', String(+b.getAttribute('data-scene') === scene));
      });
    }

    $('morph').addEventListener('input', render);
    view.querySelector('.examples').addEventListener('click', function (e) {
      var b = e.target.closest('[data-scene]');
      if (!b) return;
      scene = +b.getAttribute('data-scene');
      render();
    });
    render();

    return {
      update: render,
      destroy: function () {},
      key: function (k) {
        if (k !== ' ') return false;
        $('morph').value = String((+$('morph').value + 1) % 4);
        render();
        return true;
      }
    };
  };
})();
