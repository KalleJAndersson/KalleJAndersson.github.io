/* The Odd Machine: drawing and input. Rules in rules.js. */
(function () {
  'use strict';
  var R = window.Rules, $ = function (id) { return document.getElementById(id); };
  var COL = ['#e8483f', '#2f7de0', '#f5b81c'], DARK = ['#a82a24', '#1b539e', '#b9820a'];

  // One thing, row or number as an SVG picture in a 100 x 70 box.
  function pic(it) {
    var s = '';
    if (it.k === 'num') {
      s = '<text x="50" y="50" text-anchor="middle" font-size="44" font-weight="800" fill="#33254d">' + it.v + '</text>';
    } else if (it.k === 'row') {
      it.a.forEach(function (c, i) { s += '<circle cx="' + (14 + i * 24) + '" cy="35" r="10.5" fill="' + COL[c] + '" stroke="' + DARK[c] + '" stroke-width="2"/>'; });
    } else {
      var top = Math.ceil(it.n / 2), rows = it.n > 3 ? [top, it.n - top] : [it.n];
      rows.forEach(function (n, r) {
        for (var i = 0; i < n; i++) s += shape(it, 50 + (i - (n - 1) / 2) * 32, rows.length > 1 ? 18 + r * 34 : 35);
      });
    }
    return '<svg class="item" viewBox="0 0 100 70">' + s + '</svg>';
  }
  function shape(it, x, y) {
    var a = 'fill="' + COL[it.c] + '" stroke="' + DARK[it.c] + '" stroke-width="2" stroke-linejoin="round"';
    var body = ['<circle r="14" ' + a + '/>', '<rect x="-13" y="-13" width="26" height="26" rx="4" ' + a + '/>', '<path d="M0 -15L15 12H-15Z" ' + a + '/>'][it.s];
    var eye = it.s === 2 ? 3 : -2;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (it.b ? 1.08 : .66) + ')">' + body +
      '<g fill="#fff"><circle cx="-4.5" cy="' + eye + '" r="3.2"/><circle cx="4.5" cy="' + eye + '" r="3.2"/></g>' +
      '<g fill="#221833"><circle cx="-4" cy="' + eye + '" r="1.6"/><circle cx="5" cy="' + eye + '" r="1.6"/></g></g>';
  }
  function gear(x, y, r, dur) {
    var t = '';
    for (var i = 0; i < 8; i++) t += '<rect x="-3" y="' + (-r - 4) + '" width="6" height="8" transform="rotate(' + i * 45 + ')"/>';
    return '<g transform="translate(' + x + ' ' + y + ')" fill="#e6a93a"><g><animateTransform attributeName="transform" type="rotate" from="0" to="' + (dur < 0 ? -360 : 360) + '" dur="' + Math.abs(dur) + 's" repeatCount="indefinite"/>' +
      t + '<circle r="' + r + '"/><circle r="' + r * .4 + '" fill="#8d5a1c"/></g></g>';
  }
  var MACHINE = '<svg class="body" viewBox="0 -6 220 176"><path d="M150 28V8q0-6 8-6h6v26z" fill="#8d5a1c"/><circle cx="170" cy="8" r="6" fill="#fff" opacity=".6"/><circle cx="182" cy="3" r="4" fill="#fff" opacity=".4"/>' +
    '<rect x="40" y="26" width="140" height="124" rx="24" fill="#2fa39a"/><rect x="40" y="26" width="140" height="30" rx="15" fill="#54c9bd"/>' +
    '<rect x="16" y="68" width="34" height="56" rx="8" fill="#e6a93a"/><rect x="170" y="68" width="34" height="56" rx="8" fill="#e6a93a"/>' +
    '<circle cx="88" cy="76" r="17" fill="#fff"/><circle cx="132" cy="76" r="17" fill="#fff"/><circle cx="91" cy="78" r="7" fill="#221833"/><circle cx="129" cy="74" r="7" fill="#221833"/>' +
    '<path d="M84 108q26 20 52 0" fill="none" stroke="#17635d" stroke-width="6" stroke-linecap="round"/>' + gear(66, 134, 11, 6) + gear(154, 134, 11, -6) +
    '<rect x="58" y="150" width="20" height="16" rx="4" fill="#8d5a1c"/><rect x="142" y="150" width="20" height="16" rx="4" fill="#8d5a1c"/></svg>';

  $('hero').innerHTML = MACHINE;
  var shell = window.Shell({ levels: R.LEVELS.length, extra: R.EXTRA.length, expertStars: 63, expertRule: '6 extra machines. Five right in a row, no mistakes', start: start });
  var run, at = 0, busy, bet = window.Smart && Smart.bet($('bet'));

  function start(i) {
    at = i;
    run = R.newRun(i, Math.floor(Math.random() * 1e9));
    if (bet) bet.start();
    draw();
  }
  function draw(fresh) {
    busy = false;
    var shown = R.tape(run), first = run.all.length - shown.length;
    $('tape').innerHTML = shown.map(function (e, k) {
      return '<div class="entry' + (fresh && k === shown.length - 1 ? ' new' : '') + '"><i>' + (first + k + 1) + '</i>' + pic(e.x) + '<span class="arr">▸</span>' + pic(e.y) + '</div>';
    }).join('');
    $('machine').className = 'machine';
    $('machine').innerHTML = MACHINE + '<div class="in">' + pic(run.q.x) + '</div><div class="out">?</div>';
    $('ask').textContent = run.level.order && !run.right ? 'What comes out? The order matters' : 'What comes out? ' + (run.right + 1) + ' of ' + run.need;
    $('tries').textContent = tries();
    $('options').innerHTML = '';
    run.options.forEach(function (o, i) {
      var b = document.createElement('button');
      b.innerHTML = pic(o);
      b.setAttribute('aria-label', 'Answer ' + (i + 1));
      b.addEventListener('click', function () { pick(i); });
      $('options').appendChild(b);
    });
  }
  function tries() { return shell.expert() ? run.misses ? '' : '❤️' : '⭐'.repeat(R.stars(run)); }
  function pick(i) {
    if (busy || run.over) return;
    busy = true;
    var here = run, truth = run.q.y, ok = R.answer(run, i), box = $('options').children;
    $('machine').classList.add('run');
    later(850, function () {
      var out = $('machine').querySelector('.out');
      out.innerHTML = pic(truth);
      out.classList.add('pop');
      box[i].classList.add(ok ? 'right' : 'wrong');
      run.options.forEach(function (o, k) { if (R.same(o, truth)) box[k].classList.add('right'); });
      var sure = bet && bet.settle(ok);
      $('ask').textContent = (ok ? 'Yes!' : 'Oh! It made this instead') + (sure && sure.pay ? '  💡 ' + (sure.pay > 0 ? '+' : '−') + Math.abs(sure.pay) : '');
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
