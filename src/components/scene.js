/*
 * Canvas rendering of the synthetic scenes, and the peel stage: the front
 * canvas is the scene at the current level, each plane behind it holds
 * exactly what one level removed (core.peel).
 */
(function () {
  'use strict';
  var CS = window.CS, core = window.ClearSceneCore, A = CS.analysis;
  var narrow = window.matchMedia('(max-width: 760px)');
  var peels = {};

  function peel(i) { return peels[i] || (peels[i] = core.peel(A.scenes[i])); }
  function targetOf(list) { return list.filter(function (o) { return o.isTarget; })[0]; }

  function ringAt(ctx, o, color, heavy, dashed) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.size * 0.85 + 12 * heavy, 0, Math.PI * 2);
    ctx.lineWidth = 9 * heavy; ctx.strokeStyle = '#fff'; ctx.stroke();
    if (dashed) ctx.setLineDash([10 * heavy, 7 * heavy]);
    ctx.lineWidth = 5 * heavy; ctx.strokeStyle = color; ctx.stroke();
    ctx.restore();
  }

  function paint(canvas, scene, objects, opts) {
    var ctx = canvas.getContext('2d');
    var w = 640, h = 400;
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (opts.pane) {
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
    } else {
      var bg = Math.round(scene.bgLum * 255);
      ctx.fillStyle = 'rgb(' + bg + ',' + bg + ',' + bg + ')';
      ctx.fillRect(0, 0, w, h);
      // Speckle count tracks the modelled background texture.
      var dots = Math.round(scene.textureEdges / 6);
      ctx.fillStyle = 'rgba(60,60,60,0.35)';
      var seed = 1234567;
      for (var i = 0; i < dots; i++) {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        var x = seed % w;
        seed = (seed * 1103515245 + 12345) % 2147483648;
        ctx.fillRect(x, seed % h, 3, 3);
      }
    }
    if (opts.tag) {
      ctx.fillStyle = '#fff';
      ctx.font = '600 56px Bricolage, sans-serif';
      ctx.fillText(opts.tag, 20, 64);
    }
    // The target is drawn last at every level so draw order never hides it.
    objects.slice().sort(function (a, b) { return a.isTarget - b.isTarget; }).forEach(function (o) {
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.orientation * Math.PI / 180);
      ctx.fillStyle = 'hsl(' + Math.round(((o.hue % 360) + 360) % 360) + ',55%,' + Math.round(o.lum * 100) + '%)';
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      var s = o.size;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-s / 2, -s / 2, s, s * 0.78, 4);
      else ctx.rect(-s / 2, -s / 2, s, s * 0.78);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    var target = targetOf(objects);
    if (target && opts.ring) ringAt(ctx, target, opts.ring, opts.heavy || 1, false);
    if (!target && opts.ghost) ringAt(ctx, opts.ghost, '#b4281a', opts.heavy || 1, true);
  }

  /* One scene at one level. A removed target leaves a dashed mark where it was. */
  function draw(canvas, i, level, opts) {
    opts = opts || {};
    var o = A.outcome(i, level);
    var ring = opts.ring !== false;
    paint(canvas, o.scene, o.scene.objects, {
      ring: ring ? (o.verdict.state === 'signal-lost' ? '#b4281a' : '#181a21') : null,
      ghost: ring ? targetOf(A.scenes[i].objects) : null,
      heavy: opts.heavy
    });
  }

  function describe(i, level) {
    var o = A.outcome(i, level);
    return 'Synthetic scene ' + (i + 1) + ', ' + A.scenes[i].label + ', ' + A.LEVELS[level] + '. ' +
      o.after.objectCount + ' objects. Target ' + (o.after.targetPresent ? 'present.' : 'removed.');
  }

  function levelFor(t) { return t <= 0.02 ? 0 : Math.ceil(t - 0.02); }
  function lerp(a, b, p) { return a + (b - a) * p; }

  function stage(host) {
    host.innerHTML = [3, 2, 1].map(function (k) {
      return '<canvas class="pane" data-k="' + k + '" width="640" height="400" aria-hidden="true"></canvas>';
    }).join('') + '<canvas class="front" width="1280" height="800" role="img"></canvas>';
    var front = host.querySelector('.front');
    var panes = [1, 2, 3].map(function (k) { return host.querySelector('[data-k="' + k + '"]'); });
    var painted = '';

    function place(t) {
      var small = narrow.matches;
      var home = small ? 17 : 20;
      var frontLeft = lerp(home, small ? 0 : 1, Math.min(t, 1));
      var width = small ? 66 : 60;
      var spots = small ? [66, 75, 84] : [63, 72, 81];
      front.style.left = frontLeft + '%';
      front.style.width = width + '%';
      panes.forEach(function (pane, k) {
        var p = Math.max(0, Math.min(1, t - k));
        pane.style.visibility = p > 0.01 ? 'visible' : 'hidden';
        pane.style.width = width + '%';
        pane.style.left = lerp(frontLeft, spots[k], p) + '%';
        pane.style.transform = 'translateY(-50%) rotateY(' + (p * 52) + 'deg) scale(' + lerp(1, 0.82, p) + ')';
      });
    }

    function render(i, t, ring, force) {
      var level = levelFor(t);
      var key = i + ':' + level + ':' + ring;
      if (force || key !== painted) {
        painted = key;
        draw(front, i, level, { ring: ring });
        front.setAttribute('aria-label', describe(i, level));
        var holds = false;
        peel(i).forEach(function (layer, k) {
          var has = !!targetOf(layer);
          if (k === 2) holds = has;
          paint(panes[k], A.scenes[i], layer, { pane: true, tag: 'L' + (k + 1), ring: has && ring ? '#b4281a' : null, heavy: 2 });
        });
        panes[2].classList.toggle('holds-target', holds);
      }
      place(t);
      return level;
    }

    return { render: render };
  }

  /* Glides a level value from a to b, calling step on every frame. */
  function glide(from, to, ms, step, done) {
    var frame = 0, start = performance.now();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || from === to) {
      step(to); if (done) done();
      return function () {};
    }
    function tick(now) {
      var p = Math.max(0, Math.min(1, (now - start) / ms));
      var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      step(from + (to - from) * e);
      if (p < 1) frame = requestAnimationFrame(tick);
      else if (done) done();
    }
    frame = requestAnimationFrame(tick);
    return function () { cancelAnimationFrame(frame); };
  }

  CS.scene = { stage: stage, draw: draw, describe: describe, levelFor: levelFor, glide: glide, peel: peel };
})();
