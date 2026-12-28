/* The Odd Machine: drawing and input. Rules in rules.js. */
(function () {
  'use strict';
  var R = window.Rules, $ = function (id) { return document.getElementById(id); };
  var A = window.Art, MACHINE = A.machine;

  // One thing, row or number as an SVG picture in a 100 x 70 box.
  function pic(it) {
    var s = '';
    if (it.k === 'num') {
      s = '<text x="50" y="50" text-anchor="middle" font-size="44" font-weight="800" fill="#33254d">' + it.v + '</text>';
    } else if (it.k === 'row') {
      it.a.forEach(function (c, i) { s += A.ball(c, 14 + i * 24, 35, 11); });
    } else {
      var top = Math.ceil(it.n / 2), rows = it.n > 3 ? [top, it.n - top] : [it.n];
      rows.forEach(function (n, r) {
        for (var i = 0; i < n; i++) s += shape(it, 50 + (i - (n - 1) / 2) * 32, rows.length > 1 ? 18 + r * 34 : 35);
      });
    }
    return '<svg class="item" viewBox="0 0 100 70">' + s + '</svg>';
  }
  function shape(it, x, y) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (it.b ? 1.08 : .66) + ')">' + A.thing(it) + '</g>';
  }

  $('hero').innerHTML = MACHINE;
  var PICS = { watch: pic({ k: 'thing', s: 0, c: 0, n: 1, b: 1 }), think: pic({ k: 'thing', s: 1, c: 1, n: 2, b: 0 }), guess: pic({ k: 'thing', s: 2, c: 2, n: 3, b: 0 }) };
  [].forEach.call(document.querySelectorAll('[data-art]'), function (e) { e.innerHTML = PICS[e.getAttribute('data-art')]; });
  var shell = window.Shell({ levels: R.LEVELS.length, extra: R.EXTRA.length, expertStars: 63, expertRule: '6 extra machines. Five right in a row, no mistakes', start: start });
  var run, at = 0, busy, bet = window.Smart && Smart.bet($('bet'));

  function start(i) {
    at = i;
    run = R.newFeed(i, Math.floor(Math.random() * 1e9));
    if (bet) bet.start();
    draw();
    A.scene.redraw();
  }
  function draw(fresh) {
    busy = false;
    var shown = R.tape(run), first = run.all.length - shown.length;
    $('tape').innerHTML = shown.map(function (e, k) {
      return '<div class="entry' + (fresh && k === shown.length - 1 ? ' new' : '') + '"><i>' + (first + k + 1) + '</i>' + pic(e.x) + '<span class="arr">▸</span>' + pic(e.y) + '</div>';
    }).join('');
    $('machine').className = 'machine';
    $('bet').style.display = run.feeding ? 'none' : '';
    if (run.feeding) return hungry();
    if (run.right === run.need - 1 && at > 2 && !run.back) R.askBack(run);
    $('machine').classList.toggle('back', !!run.back);
    $('machine').innerHTML = MACHINE + '<div class="in">' + (run.back ? '?' : pic(run.q.x)) + '</div><div class="out">' + (run.back ? pic(run.q.y) : '?') + '</div>';
    $('ask').textContent = run.back ? '↩ Backwards! What went in?' : run.level.order && !run.right ? 'What comes out? The order matters' : 'What comes out? ' + (run.right + 1) + ' of ' + run.need;
    $('tries').textContent = tries();
    $('options').innerHTML = ''; $('options').classList.remove('menu');
    run.options.forEach(function (o, i) {
      var b = document.createElement('button');
      b.innerHTML = pic(o);
      b.setAttribute('aria-label', 'Answer ' + (i + 1));
      b.addEventListener('click', function () { pick(i); });
      $('options').appendChild(b);
    });
    A.scene.redraw();   // the tape may have pushed the machine down
  }
  // Before the questions: the player chooses what to try the machine on.
  var NOISES = ['Yum!', 'Munch!', 'Gulp!', 'Burp!', 'Slurp!', 'Mmm!'];
  function hungry() {
    $('machine').innerHTML = MACHINE + '<div class="in empty"></div><div class="out"></div>';
    $('ask').textContent = 'Feed it! What do you want to try? ' + '●'.repeat(run.left);
    $('tries').textContent = tries();
    $('options').innerHTML = ''; $('options').classList.add('menu');
    run.menu.forEach(function (o, i) {
      var b = document.createElement('button');
      b.innerHTML = pic(o); b.setAttribute('aria-label', 'Feed it number ' + (i + 1));
      b.addEventListener('click', function () { eat(i); });
      $('options').appendChild(b);
    });
    A.scene.redraw();
  }
  function eat(i) {
    if (busy || !run.feeding) return;
    busy = true;
    var here = run, box = $('options').children, e = R.feed(run, i);
    [].forEach.call(box, function (b, k) { b.disabled = true; if (k !== i) b.classList.add('gone'); });
    box[i].classList.add('eaten');
    $('machine').querySelector('.in').classList.remove('empty'); $('machine').querySelector('.in').innerHTML = pic(e.x);
    void $('machine').offsetWidth; $('machine').classList.add('run');
    if (navigator.vibrate) navigator.vibrate(12);
    setTimeout(function () {
      if (run !== here || !$('play').classList.contains('show')) return;
      var out = $('machine').querySelector('.out'), says = document.createElement('div');
      out.innerHTML = pic(e.y); out.classList.add('pop');
      says.className = 'says'; says.textContent = NOISES[run.bites % NOISES.length]; $('machine').appendChild(says);
      setTimeout(function () { if (run === here && $('play').classList.contains('show')) draw(true); }, 1000);
    }, 750);
  }
  function tries() { return shell.expert() ? run.misses ? '' : '❤️' : '⭐'.repeat(R.stars(run)); }
  function pick(i) {
    if (busy || run.over || run.feeding) return;
    busy = true;
    var here = run, back = run.back, truth = R.truth(run), ok = R.answer(run, i), box = $('options').children;
    $('machine').classList.add('run');
    later(850, function () {
      var out = $('machine').querySelector(back ? '.in' : '.out');
      out.innerHTML = pic(truth);
      out.classList.add('pop');
      box[i].classList.add(ok ? 'right' : 'wrong');
      run.options.forEach(function (o, k) { if (R.same(o, truth)) box[k].classList.add('right'); });
      var sure = bet && bet.settle(ok);
      $('ask').textContent = (ok ? 'Yes!' : back ? 'Oh! It ate this one' : 'Oh! It made this instead') + (sure && sure.pay ? '  💡 ' + (sure.pay > 0 ? '+' : '−') + Math.abs(sure.pay) : '');
      $('tries').textContent = tries();
      if (navigator.vibrate) navigator.vibrate(ok ? 15 : [20, 60, 20]);
      later(ok ? 900 : 1700, function () {
        if (!run.over) { if (R.ask(run)) return draw(true); return again(); }
        if (run.right >= run.need) shell.win(R.stars(run), run.level.tell, { you: run.right + run.misses, best: run.need, unit: 'guesses' });
        else shell.fail('The machine still has its secret. Try it with new things.');
      });
    });
    // No fair question left: new examples, same score.
    function again() {
      var old = run;
      run = R.newRun(at, Date.now());
      run.right = old.right; run.misses = old.misses;
      draw();
    }
    // Skip what is left if the player went home or started another level.
    function later(ms, fn) { setTimeout(function () { if (run === here && $('play').classList.contains('show')) fn(); }, ms); }
  }
})();
