/* Market Scales: drawing and input. Rules in rules.js, levels in levels.js. */
(function () {
  'use strict';
  var R = window.Rules, $ = function (id) { return document.getElementById(id); };
  var PIC = { apple: '🍎', lemon: '🍋', melon: '🍉', banana: '🍌', grapes: '🍇', berry: '🍓', pine: '🍍', pear: '🍐' };
  var A = window.Art;
  var ARM = 58, TIP = 8, PAN_MAX = 6;

  // One fruit or iron weight, standing on (x, y), s wide.
  function thing(id, x, y, s, attrs) {
    return '<g transform="translate(' + (x - s / 2) + ' ' + (y - s) + ') scale(' + s / 100 + ')" ' + (attrs || '') + '><rect width="100" height="100" fill="transparent"/>' + A.thing(id, R.IRON[id]) + '</g>';
  }
  function pile(items, y, live) {
    return items.map(function (id, i) {
      var row = Math.floor(i / 3), n = Math.min(3, items.length - row * 3);
      return thing(id, ((i % 3) - (n - 1) / 2) * 21, y - 2 - row * 21, 21, live ? 'class="tap" data-i="' + i + '"' : '');
    }).join('');
  }
  function lower(t, side) { return side * t * ARM * Math.sin(TIP * Math.PI / 180); }
  function balance(l, r, t, tall, lock) {
    var y0 = 12, y = tall ? 74 : 50, h = y + 22;
    function pan(side, items, cls) {
      return '<g class="pan ' + cls + '" style="transform:translateY(' + lower(t, side) + 'px)"><g transform="translate(' + (100 + side * ARM) + ' 0)">' +
        '<path d="M0 ' + y0 + 'L-32 ' + y + 'M0 ' + y0 + 'L32 ' + y + '" stroke="#c98a24" stroke-width="1.5" stroke-dasharray="2.4 1"/>' +
        '<path d="M-36 ' + y + 'H36Q30 ' + (y + 9) + ' 0 ' + (y + 9) + 'T-36 ' + y + 'Z" fill="url(#mBrassD)"/><ellipse cx="0" cy="' + y + '" rx="36" ry="2.2" fill="#ffe9a6"/><g class="items">' + pile(items, y, cls === 'right' && lock) + '</g></g></g>';
    }
    return '<svg viewBox="0 0 200 ' + h + '"><path d="M97 ' + y0 + 'h6l2 ' + (h - y0 - 9) + 'q14 1 18 9h-46q4-8 18-9Z" fill="url(#mBrass)"/><path d="M98.4 ' + (y0 + 8) + 'V' + (h - 12) + '" stroke="#fff6cf" stroke-width="1.2" opacity=".8"/>' +
      '<g class="beam" style="transform-origin:100px ' + y0 + 'px;transform:rotate(' + t * TIP + 'deg)"><rect x="' + (100 - ARM - 3) + '" y="' + (y0 - 2.5) + '" width="' + (ARM * 2 + 6) + '" height="5" rx="2.5" fill="url(#mBrass)"/></g>' +
      '<circle cx="100" cy="' + y0 + '" r="7" fill="url(#mBrass)"/><circle cx="100" cy="' + y0 + '" r="2.6" fill="#e2493b"/>' + pan(-1, l, 'left') + pan(1, r, 'right') +
      (lock ? '<text class="lock" x="100" y="' + (h - 24) + '" text-anchor="middle" font-size="15">🔒</text>' : '') + '</svg>';
  }

  $('hero').innerHTML = A.hero(balance(['melon'], ['apple', 'apple', 'apple'], 0, false));
  var PICS = { scale: balance([], [], 0, false), fruit: '<svg viewBox="0 0 100 100">' + A.thing('apple') + '</svg>', ok: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#3fae5a"/><path d="M28 52L44 68L74 34" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg>' };
  [].forEach.call(document.querySelectorAll('[data-art]'), function (e) { e.innerHTML = PICS[e.getAttribute('data-art')]; });
  var shell = window.Shell({ levels: LEVELS.length, extra: EXTRA_LEVELS.length, expertStars: 63, expertRule: '6 extra stalls. Weigh only once', start: start });
  var HELP = {
    0: 'Fill the empty side so it weighs the same',
    2: 'Use both weighings above',
    7: 'Iron weights weigh what they say, in kilos',
    15: 'The heavy side hangs low. Fruit weighs whole kilos'
  };
  var level, pan, misses, busy, index, bet = window.Smart && Smart.bet($('bet'));

  function start(i) {
    index = i; level = LEVELS.concat(EXTRA_LEVELS)[i]; pan = []; misses = 0; busy = false;
    $('clues').innerHTML = level.clues.map(function (c) { return '<div class="clue">' + balance(c.l, c.r, c.t, false) + '</div>'; }).join('');
    $('scale').innerHTML = balance(level.left, [], 0, true, true);
    $('stock').innerHTML = '';
    Object.keys(level.stock).forEach(function (id) {
      var b = document.createElement('button');
      b.setAttribute('data-id', id);
      b.setAttribute('aria-label', 'Add ' + (R.IRON[id] ? R.IRON[id] + ' kilo weight' : id));
      b.innerHTML = '<svg viewBox="-13 -25 26 26" class="fruit">' + thing(id, 0, 0, 24) + '</svg><b></b>';
      b.addEventListener('click', function () { add(id); });
      $('stock').appendChild(b);
    });
    A.scene.redraw();
    if (bet) bet.start();
    say(shell.expert() ? 'Expert: you may weigh only once' : HELP[i] || 'Make both sides weigh the same');
    draw();
  }
  function say(t) { $('ask').textContent = t; }
  function left(id) { return level.stock[id] - pan.filter(function (p) { return p === id; }).length; }

  function draw() {
    $('scale').querySelector('.right .items').innerHTML = pile(pan, 74, true);
    [].forEach.call($('stock').children, function (b) {
      var n = left(b.getAttribute('data-id'));
      b.lastChild.textContent = n;
      b.disabled = busy || !n || pan.length >= PAN_MAX;
    });
    $('weighBtn').disabled = busy || !pan.length;
    $('tries').textContent = shell.expert() ? misses ? '' : '❤️' : '⭐'.repeat(R.stars(misses));
  }
  function tip(t, locked) {
    var s = $('scale');
    s.querySelector('.beam').style.transform = 'rotate(' + t * TIP + 'deg)';
    s.querySelector('.left').style.transform = 'translateY(' + lower(t, -1) + 'px)';
    s.querySelector('.right').style.transform = 'translateY(' + lower(t, 1) + 'px)';
    s.querySelector('.lock').textContent = locked ? '🔒' : '';
  }
  function add(id) {
    if (busy || !left(id) || pan.length >= PAN_MAX) return;
    pan.push(id); tip(0, true); draw();
    if (pan.length === PAN_MAX) say('The pan is full. Tap something in it to take it off');
  }
  $('scale').addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.tap');
    if (!t || busy) return;
    pan.splice(+t.getAttribute('data-i'), 1); tip(0, true); draw();
  });

  function words(items) {
    return items.map(function (id) { return PIC[id] || R.IRON[id] + ' kg'; }).join(' + ');
  }
  $('weighBtn').addEventListener('click', function () {
    if (busy || !pan.length) return;
    var t = R.tilt(level.left, pan, level.w), here = level;
    busy = true;
    tip(t, false);
    if (t) misses++;
    draw();
    var sure = bet && bet.settle(!t);
    say((t ? (t > 0 ? 'Your side is too heavy' : 'Your side is too light') : 'Perfect balance!') + (sure && sure.pay ? '  💡 ' + (sure.pay > 0 ? '+' : '−') + Math.abs(sure.pay) : ''));
    if (navigator.vibrate) navigator.vibrate(t ? [20, 60, 20] : 30);
    setTimeout(function () {
      if (here !== level || !$('play').classList.contains('show')) return;
      if (!t) return shell.win(R.stars(misses), words(level.left) + ' = ' + words(pan), { you: pan.length, best: R.fewest(level), unit: 'pieces', one: 'piece' });
      if (shell.expert()) return shell.fail('Experts weigh only once. Work it out from the scales above.');
      if (misses >= R.TRIES) return shell.fail('Three weighings used up. Look at the scales above and try again.');
      busy = false; draw();
    }, 1000);
  });
})();
