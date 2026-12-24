/* Stepping Stones: drawing and input. Rules in rules.js, levels in levels.js. */
(function () {
  'use strict';
  var R = window.Rules, $ = function (id) { return document.getElementById(id); };
  var BANK = 64;               // height of each bank in px
  var A = window.Art;
  var g, path, backs, size, stones, frog, far, done;

  $('hero').innerHTML = A.hero();
  var PICS = { hop: A.frog('happy'), add: A.stone('plus', 1), goal: '<span class="sign">12</span>' };
  [].forEach.call(document.querySelectorAll('[data-art]'), function (e) { e.innerHTML = PICS[e.getAttribute('data-art')]; });
  var shell = window.Shell({ levels: LEVELS.length, extra: EXTRA_LEVELS.length, expertStars: 63, expertRule: '6 extra rivers. No going back', start: start });

  var HELP = {
    0: 'Hop across so the stones add up to the sign',
    2: 'Stones sink when you leave them',
    15: 'Red stones take away',
    20: 'Purple stones double what you have',
    25: 'Eat the fly before you go ashore'
  };
  var idle = '', level = 0;

  function start(i) {
    level = i;
    g = R.parse(LEVELS.concat(EXTRA_LEVELS)[i]);
    path = []; backs = 0; done = false;
    idle = shell.expert() ? 'Reach exactly ' + g.target + '. No going back!' : HELP[i] || 'Reach exactly ' + g.target;
    build();
    draw();
    $('ask').textContent = idle;
  }

  function build() {
    var river = $('river');
    var wide = Math.min(innerWidth, 480) - 28, high = innerHeight - 180;
    size = Math.floor(Math.min(wide / g.w, (high - BANK * 2) / g.h, 104));
    river.style.width = wide + 'px';
    river.style.height = size * g.h + BANK * 2 + 'px';
    river.innerHTML = '';
    far = el('button', 'bank far', river);
    far.style.height = BANK + 'px';
    far.innerHTML = '<span class="goal">' + g.target + '</span>';
    far.addEventListener('click', land);
    var near = el('div', 'bank near', river);
    near.style.height = BANK + 'px';
    stones = g.cells.map(function (c, i) {
      if (!c) return null;
      var b = el('button', 'stone' + (c.times ? ' times' : c.v < 0 ? ' minus' : ''), river);
      var p = spot(i), d = size * .74;
      b.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (p.x - d / 2) + 'px;top:' + (p.y - d / 2) + 'px;font-size:' + size * .32 + 'px';
      b.innerHTML = A.stone(c.times ? 'times' : c.v < 0 ? 'minus' : 'plus', i) + '<em>' + (c.times || c.v < 0 ? '' : '+') + c.label + '</em>';
      b.style.setProperty('--n', i % 5);
      if (c.fly) el('span', 'fly', b).innerHTML = A.fly;
      b.addEventListener('click', function () { tap(i); });
      return b;
    });
    frog = el('div', 'frog', river);
    frog.style.width = size + 'px';
    frog.innerHTML = '<b></b><span></span>';
    frog.lastChild.style.cssText = 'width:' + size * .56 + 'px;height:' + size * .56 + 'px';
    A.scene.redraw();
  }
  function el(tag, cls, parent) { var e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; }
  function spot(i) {
    var left = (parseFloat($('river').style.width) - size * g.w) / 2;
    return { x: left + (i % g.w + .5) * size, y: BANK + (Math.floor(i / g.w) + .5) * size };
  }

  function draw(landed) {
    var at = path[path.length - 1], can = done ? [] : R.moves(g, path), sum = R.total(g, path);
    var p = landed ? { x: spot(at).x, y: BANK * .55 } : path.length ? spot(at) : { x: parseFloat($('river').style.width) / 2, y: BANK * 1.5 + size * g.h };
    frog.style.left = p.x - size / 2 + 'px';
    // On a stone the frog sits low so that the number above stays readable.
    frog.style.top = p.y - size * .12 + 'px';
    frog.firstChild.textContent = sum;
    var mood = landed ? 'happy' : 'sit';
    if (frog.mood !== mood) { frog.mood = mood; frog.lastChild.innerHTML = A.frog(mood); }
    frog.classList.remove('hop'); void frog.offsetWidth; frog.classList.add('hop');
    stones.forEach(function (b, i) {
      if (!b) return;
      var k = path.indexOf(i);
      b.classList.toggle('sunk', k >= 0 && i !== at);
      b.classList.toggle('can', can.indexOf(i) >= 0);
      var fly = b.querySelector('.fly');
      if (fly) fly.style.display = k >= 0 ? 'none' : '';
    });
    far.classList.toggle('open', !done && R.canLand(g, path));
    $('undoBtn').disabled = $('resetBtn').disabled = done || !path.length;
    $('tries').textContent = shell.expert() ? done ? '' : '❤️' : '⭐'.repeat(R.stars(backs));
  }

  function say(t) { $('ask').textContent = t; }
  function shake(e) { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }

  function tap(i) {
    if (done) return;
    if (path.length > 1 && path[path.length - 2] === i && !shell.expert()) return back();
    if (R.moves(g, path).indexOf(i) < 0) return;
    path.push(i);
    splash(i);
    if (navigator.vibrate) navigator.vibrate(10);
    draw();
    if (R.canLand(g, path)) say('Exactly ' + g.target + '! Tap the far bank');
    else if (!R.moves(g, path).length && (shell.expert() || !R.atTop(g, path))) { say('Stuck!' + (shell.expert() ? '' : ' Go back')); if (shell.expert()) sink(); }
    else say(idle);
  }
  // Rings and drops on the water where the frog comes down.
  function splash(i) {
    var p = spot(i), s = el('i', 'splash', $('river'));
    s.style.cssText = 'left:' + p.x + 'px;top:' + p.y + 'px;width:' + size + 'px;height:' + size * .8 + 'px';
    setTimeout(function () { s.remove(); }, 900);
  }
  function land() {
    if (done) return;
    if (!R.atTop(g, path)) { say('Get to the top row first'); return shake(far); }
    if (!R.canLand(g, path)) {
      var d = g.target - R.total(g, path);
      say(d > 0 ? d + ' too little' : d < 0 ? -d + ' too much' : 'Eat the fly first!');
      return shake(far);
    }
    done = true;
    draw(true);
    var used = path.map(function (i) { return g.cells[i]; });
    var sum = used.reduce(function (s, c, k) {
      return c.times ? (k > 1 ? '(' + s + ')' : s || '0') + ' ' + c.label : k ? s + (c.v < 0 ? ' − ' + -c.v : ' + ' + c.v) : c.label;
    }, '');
    setTimeout(function () { if (done) shell.win(R.stars(backs), sum + ' = ' + g.target, { you: path.length + 1, best: R.shortest(g, path.length) + 1, unit: 'hops' }); }, 700);
  }
  // Expert mode: one way only, so a dead end or a step back loses the river.
  function sink() {
    var here = g;
    done = true; draw();
    setTimeout(function () { if (g === here && $('play').classList.contains('show')) shell.fail('Experts never go back. Plan the whole way first.'); }, 900);
  }
  function back() {
    if (shell.expert()) return sink();
    path.pop(); backs++; draw(); say(idle); }

  $('undoBtn').addEventListener('click', function () { if (!done && path.length) back(); });
  $('resetBtn').addEventListener('click', function () { if (!done && path.length) { if (shell.expert()) return sink(); path = []; backs++; draw(); say(idle); } });
  addEventListener('resize', function () { if (g && $('play').classList.contains('show')) { build(); draw(done); } });
})();
