/*
 * Check yours: the reader's own original and simplified picture, side by side.
 * Pictures are read in this tab only. Nothing is sent or saved, and no score is
 * given: the measures used elsewhere need a list of drawn objects, not pixels.
 */
(function () {
  'use strict';
  var CS = window.CS, A = CS.analysis, U = CS.ui;
  var MAX_BYTES = 15 * 1024 * 1024, MAX_PIXELS = 40e6, TYPES = /^image\/(png|jpeg|webp|gif)$/;
  // Kept while the tab is open so moving between pages does not lose the pictures.
  var kept = { a: null, b: null, spot: null, size: 8, grey: false, ticks: {} };

  /* Two drawings made here in code, so a demo needs no personal photo. */
  function sample(simple) {
    var c = document.createElement('canvas');
    c.width = 800; c.height = 500;
    var x = c.getContext('2d');
    x.fillStyle = simple ? '#ffffff' : '#c9b79c';
    x.fillRect(0, 0, 800, 500);
    function box(px, py, w, h, color, turn) {
      x.save(); x.translate(px, py); x.rotate(turn || 0);
      x.fillStyle = color; x.fillRect(-w / 2, -h / 2, w, h);
      x.restore();
    }
    // Pens. One is red; simplifying turns every pen the same grey.
    var pens = [['#2457a6', 150, 150, 0.3], ['#1f7a4d', 260, 330, -0.5], ['#c22a1d', 470, 230, 0.15],
      ['#222222', 610, 370, -0.2], ['#6a3d9a', 660, 140, 0.6]];
    pens.forEach(function (p) { box(p[1], p[2], 170, 22, simple ? '#5c5c5c' : p[0], p[3]); });
    if (!simple) {
      [[90, 380, '#e0a100'], [380, 90, '#0f8b8d'], [540, 90, '#d9668b'], [380, 430, '#7a5230'], [730, 280, '#4f772d'],
        [120, 260, '#b56576'], [520, 440, '#355070'], [300, 200, '#e07a5f']].forEach(function (o) { box(o[0], o[1], 54, 44, o[2], 0.4); });
    }
    return c;
  }

  CS.clearOwn = function () { kept = { a: null, b: null, spot: null, size: 8, grey: false, ticks: {} }; };

  CS.pages.own = function (view) {
    view.innerHTML =
      '<section class="sheet-paper own">' +
        '<h1 tabindex="-1">Check your own pictures.</h1>' +
        '<p>Load a picture and your simplified version of it.</p>' +
        '<p class="privacy"><b>Your pictures stay in this browser tab. Nothing is uploaded or saved.</b> Reloading or closing the tab clears them.</p>' +
        '<div class="load">' +
          '<label>Original picture<input type="file" id="file-a" accept="image/png,image/jpeg,image/webp,image/gif"></label>' +
          '<label>Simplified version<input type="file" id="file-b" accept="image/png,image/jpeg,image/webp,image/gif"></label>' +
          '<button type="button" class="go" id="sample">Try a sample pair</button>' +
        '</div>' +
        '<p id="problem" class="problem" role="alert"></p>' +
        '<p id="waiting" class="note" hidden></p>' +
        '<div id="work" hidden>' +
          '<p>Select the thing to find on the original. With the keyboard, focus the picture and use the arrow keys.</p>' +
          '<p id="shape" class="problem" hidden>These two pictures are different shapes, so the circle may not land on the same thing.</p>' +
          '<div class="pair wide">' +
            '<figure><canvas id="own-a" tabindex="0" role="img" aria-label="Original picture. Arrow keys move the mark."></canvas><figcaption>Original</figcaption></figure>' +
            '<figure><canvas id="own-b" role="img" aria-label="Simplified picture with the same spot marked"></canvas><figcaption>Simplified</figcaption></figure>' +
          '</div>' +
          '<div class="morph"><label for="spot-size">Circle size</label><input type="range" id="spot-size" min="3" max="25">' +
            '<label class="check"><input type="checkbox" id="grey"> Show without color</label>' +
            '<button type="button" class="quiet" id="clear">Remove pictures</button></div>' +
          '<h2>Close up, at the marked spot</h2>' +
          '<div class="pair close"><figure><canvas id="zoom-a" width="320" height="320" role="img" aria-label="Close-up of the original"></canvas><figcaption>Original</figcaption></figure>' +
            '<figure><canvas id="zoom-b" width="320" height="320" role="img" aria-label="Close-up of the simplified version"></canvas><figcaption>Simplified</figcaption></figure></div>' +
          U.more('About this comparison', '<p class="note">The same position is used in both, so the two pictures should be the same shape. There is no score here: ClearScene\u2019s measures only work on its own drawings, and have not been tested on photographs.</p>') +
          '<h2>Checklist</h2>' +
          '<ul class="ticks">' + A.CHECKLIST.map(function (c, i) {
            return '<li><label><input type="checkbox" data-tick="' + i + '"' + (kept.ticks[i] ? ' checked' : '') + '> ' + c + '</label></li>';
          }).join('') + '</ul>' +
          '<p class="note">A check on your pictures, not advice about a person. No score: not tested on photographs.</p>' +
        '</div>' +
      '</section>';

    var $ = function (id) { return view.querySelector('#' + id); };
    var alive = true;

    function paint(canvas, image) {
      var scale = Math.min(1, 1000 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      var x = canvas.getContext('2d');
      x.filter = kept.grey ? 'grayscale(1)' : 'none';
      x.fillStyle = '#fff';
      x.fillRect(0, 0, canvas.width, canvas.height);
      x.drawImage(image, 0, 0, canvas.width, canvas.height);
      x.filter = 'none';
      if (!kept.spot) return;
      var r = Math.min(canvas.width, canvas.height) * kept.size / 100;
      x.beginPath();
      x.arc(kept.spot.x * canvas.width, kept.spot.y * canvas.height, r, 0, Math.PI * 2);
      x.lineWidth = Math.max(6, canvas.width / 90); x.strokeStyle = '#fff'; x.stroke();
      x.lineWidth = Math.max(3, canvas.width / 180); x.strokeStyle = '#181a21'; x.stroke();
    }

    function zoom(canvas, image) {
      var x = canvas.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 320, 320);
      if (!kept.spot) {
        x.fillStyle = '#4b4e59';
        x.font = '20px sans-serif';
        x.textAlign = 'center';
        x.fillText('Mark a spot first', 160, 165);
        return;
      }
      var side = Math.min(image.width, image.height) * kept.size / 100 * 3;
      x.filter = kept.grey ? 'grayscale(1)' : 'none';
      x.drawImage(image, kept.spot.x * image.width - side / 2, kept.spot.y * image.height - side / 2, side, side, 0, 0, 320, 320);
      x.filter = 'none';
    }

    function render() {
      var ready = !!(kept.a && kept.b);
      $('work').hidden = !ready;
      $('waiting').hidden = ready;
      $('waiting').hidden = !(kept.a || kept.b) || ready;
      $('waiting').textContent = kept.a ? 'Original loaded. Now add the simplified version.'
        : kept.b ? 'Simplified version loaded. Now add the original.' : 'Add both pictures, or try the sample.';
      if (!ready) return;
      $('shape').hidden = Math.abs(kept.a.width / kept.a.height - kept.b.width / kept.b.height) < 0.03;
      paint($('own-a'), kept.a);
      paint($('own-b'), kept.b);
      zoom($('zoom-a'), kept.a);
      zoom($('zoom-b'), kept.b);
      $('spot-size').value = String(kept.size);
      $('grey').checked = kept.grey;
    }

    function problem(text) { $('problem').textContent = text; }

    function load(slot, file) {
      var which = slot === 'a' ? 'original' : 'simplified version';
      problem('');
      if (!file) return;
      if (!TYPES.test(file.type)) return problem('That file for the ' + which + ' is not a picture this page can read. Use a PNG, JPEG, WebP or GIF.');
      if (file.size > MAX_BYTES) return problem('The ' + which + ' is over 15 MB. Save a smaller copy and try again.');
      var url = URL.createObjectURL(file), image = new Image();
      image.onload = function () {
        URL.revokeObjectURL(url);
        if (!alive) return;
        if (image.width * image.height > MAX_PIXELS) return problem('The ' + which + ' has more than 40 million pixels. Save a smaller copy and try again.');
        kept[slot] = image;
        kept.spot = null;
        render();
      };
      image.onerror = function () {
        URL.revokeObjectURL(url);
        if (alive) problem('The ' + which + ' could not be opened. The file may be damaged.');
      };
      image.src = url;
    }

    $('file-a').addEventListener('change', function () { load('a', this.files[0]); });
    $('file-b').addEventListener('change', function () { load('b', this.files[0]); });
    $('sample').addEventListener('click', function () {
      problem('');
      $('file-a').value = $('file-b').value = '';
      kept.a = sample(false);
      kept.b = sample(true);
      kept.spot = { x: 470 / 800, y: 230 / 500 };
      kept.size = 12;
      render();
    });
    $('clear').addEventListener('click', function () {
      kept.a = kept.b = kept.spot = null;
      $('file-a').value = $('file-b').value = '';
      render();
      $('sample').focus();
    });
    $('own-a').addEventListener('click', function (e) {
      var box = this.getBoundingClientRect();
      kept.spot = { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
      render();
    });
    $('own-a').addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault();
      var s = kept.spot || { x: 0.5, y: 0.5 };
      kept.spot = { x: Math.max(0, Math.min(1, s.x + d[0] * 0.02)), y: Math.max(0, Math.min(1, s.y + d[1] * 0.02)) };
      render();
    });
    $('spot-size').addEventListener('input', function () { kept.size = +this.value; render(); });
    $('grey').addEventListener('change', function () { kept.grey = this.checked; render(); });
    view.querySelector('.ticks').addEventListener('change', function (e) { kept.ticks[e.target.getAttribute('data-tick')] = e.target.checked; });
    render();

    return { update: render, destroy: function () { alive = false; } };
  };
})();
