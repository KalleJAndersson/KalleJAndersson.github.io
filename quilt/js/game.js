/* Grandma's Quilt: drawing and input. The rules are in rules.js, the level frame in shell.js. */
(function () {
  'use strict';
  var R = window.Rules, $ = function (id) { return document.getElementById(id); };
  var q = null, now = -1, taps = false, tried = {}, clock = 0;

  // ---------- patches ----------
  // Light fabrics behind dark motifs, so they differ in brightness as well as hue.
  var BG = ['#fdf0d5', '#f7b9c4', '#a9d6c3', '#ffd166', '#b3cdf0'];
  var BGNAME = ['cream', 'pink', 'mint', 'yellow', 'sky'];
  var INK = ['#b3263e', '#25406e', '#2f6b3c', '#6d3580'];
  var INKNAME = ['red', 'navy', 'green', 'plum'];
  var NAME = ['flower', 'star', 'heart', 'diamond', 'triangle', 'leaf', 'moon', 'fish'];
  function petals() {
    var s = '';
    for (var i = 0; i < 6; i++) s += '<circle cx="50" cy="29" r="13" transform="rotate(' + i * 60 + ' 50 50)"/>';
    return s + '<circle cx="50" cy="50" r="10" fill="#fff6dc"/>';
  }
  var SHAPE = [
    petals(),
    '<path d="M50 14l10.6 24.4 26.5 2.4-20 17.5 6 26L50 70.6 26.9 84.3l6-26-20-17.5 26.5-2.4z"/>',
    '<path d="M50 84C8 56 14 22 34 22c9 0 14 6 16 12 2-6 7-12 16-12 20 0 26 34-16 62z"/>',
    '<path d="M50 12l34 38-34 38-34-38z"/><path d="M50 34l14 16-14 16-14-16z" fill="#fff6dc"/>',
    '<path d="M14 86V14L86 86z"/>',
    '<path d="M50 10c30 24 30 46 3 62v18h-6V72C20 56 20 34 50 10z"/><path d="M50 30v40M50 46l12-9M50 46l-12-9M50 60l13-9M50 60l-13-9" stroke="#fff6dc" stroke-width="3" fill="none"/>',
    '<path d="M64 14a37 37 0 1 0 0 72 40 40 0 0 1 0-72z"/>',
    '<path d="M12 50c16-26 40-26 56-6l20-18v48L68 56c-16 20-40 20-56-6z"/><circle cx="31" cy="45" r="4.5" fill="#fff6dc"/>'
  ];
  // Where one to five motifs sit: [x, y, scale]
  var LAY = [null, [[50, 50, 0.86]], [[29, 29, 0.46], [71, 71, 0.46]], [[50, 27, 0.42], [27, 71, 0.42], [73, 71, 0.42]],
    [[28, 28, 0.42], [72, 28, 0.42], [28, 72, 0.42], [72, 72, 0.42]], [[26, 26, 0.37], [74, 26, 0.37], [50, 50, 0.37], [26, 74, 0.37], [74, 74, 0.37]]];
  function patch(p) {
    var motifs = LAY[p.count].map(function (m) {
      return '<g transform="translate(' + m[0] + ' ' + m[1] + ') scale(' + m[2] + ') rotate(' + p.rot * 90 + ') translate(-50 -50)">' + SHAPE[p.shape] + '</g>';
    }).join('');
    return '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="' + BG[p.bg] + '"/>' +
      '<rect width="100" height="100" fill="url(#weave)"/><g fill="' + INK[p.ink] + '">' + motifs + '</g>' +
      '<rect x="5" y="5" width="90" height="90" rx="3" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="6 4.5" opacity=".85"/></svg>';
  }
  function label(p) {
    return p.count + ' ' + INKNAME[p.ink] + ' ' + NAME[p.shape] + ' on ' + BGNAME[p.bg] + (p.rot ? ', turned ' + p.rot * 90 + ' degrees' : '');
  }
  document.body.insertAdjacentHTML('afterbegin', '<svg width="0" height="0" style="position:absolute"><pattern id="weave" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0h3v3H0zM3 3h3v3H3z" fill="#fff" opacity=".13"/></pattern></svg>');

  // ---------- a level ----------
  function blank() { clearInterval(clock); q = null; now = -1; taps = false; tried = {}; $('quilt').innerHTML = ''; $('tray').innerHTML = ''; $('frame').className = ''; }
  function cell(i) { return $('quilt').children[i]; }

  function start(n) {
    blank();
    q = R.newQuilt(n, Math.floor(Math.random() * 1e9));
    var el = $('quilt');
    el.style.setProperty('--c', q.c); el.style.setProperty('--r', q.r);
    q.cells.forEach(function (p, i) {
      var b = document.createElement('button');
      b.style.animationDelay = i * 25 + 'ms';
      if (q.holes.indexOf(i) >= 0) { b.className = 'hole'; b.setAttribute('aria-label', 'missing patch'); }
      else { b.innerHTML = patch(p); b.setAttribute('aria-label', label(p)); }
      b.addEventListener('click', function () { tapCell(i); });
      el.appendChild(b);
    });
    taps = true;
    if (q.moth >= 0) {
      Shell.ask('🐛 One patch is wrong. Tap it!');
      $('tray').innerHTML = '<div class="moth">🔍</div>';
    } else { choose(q.holes[0]); }
    if (Shell.expert()) countdown(n, q.moth >= 0 ? 25 : 15 + 5 * q.holes.length);
  }
  // Expert mode: the quilt has to be whole before the time is up.
  function countdown(n, secs) {
    var mine = q;
    function tick() {
      if (q !== mine || !taps || !$('play').classList.contains('show')) return clearInterval(clock);
      $('lvl').textContent = '🎓 Quilt ' + n + ' · ' + secs + ' s';
      if (secs-- <= 0) { clearInterval(clock); finish(false); }
    }
    tick();
    clock = setInterval(tick, 1000);
  }
  function left() { return q.holes.length - q.filled.length; }

  // Which hole are we mending? The tray shows that hole's patches.
  function choose(h) {
    now = h;
    Shell.ask(left() > 1 ? '🧵 ' + left() + ' patches missing' : '🧵 Which patch fits?');
    q.holes.forEach(function (x) { cell(x).classList.toggle('now', x === h); });
    var tray = $('tray');
    tray.innerHTML = '';
    tray.style.setProperty('--cols', q.options[h].length === 4 ? 4 : 3);
    q.options[h].forEach(function (p, i) {
      var b = document.createElement('button');
      b.innerHTML = patch(p);
      b.setAttribute('aria-label', label(p));
      if ((tried[h] || []).indexOf(i) >= 0) b.classList.add('no');
      b.addEventListener('click', function () { sew(b, i); });
      tray.appendChild(b);
    });
  }
  function sew(b, i) {
    if (!taps || b.classList.contains('no')) return;
    var h = now, c = cell(h);
    if (!R.sew(q, h, i)) {
      b.classList.add('no');
      (tried[h] = tried[h] || []).push(i);
      c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
      if (Shell.miss()) finish(false);
      return;
    }
    c.className = 'sewn';
    c.innerHTML = patch(q.cells[h]);
    c.setAttribute('aria-label', label(q.cells[h]));
    if (q.done) return finish(true);
    choose(q.holes.filter(function (x) { return q.filled.indexOf(x) < 0; })[0]);
  }
  function tapCell(i) {
    if (!taps) return;
    if (q.moth < 0) { if (q.holes.indexOf(i) >= 0 && q.filled.indexOf(i) < 0) choose(i); return; }
    var c = cell(i);
    if (c.classList.contains('checked')) return;
    if (R.spot(q, i)) { mend(i); finish(true); return; }
    c.classList.add('checked', 'shake');
    if (Shell.miss()) finish(false);
  }
  function mend(i) {
    var c = cell(i);
    c.classList.add('eaten');
    setTimeout(function () { if (q && cell(i) === c) { c.className = 'sewn'; c.innerHTML = patch(q.real); } }, 700);
  }
  async function finish(won) {
    taps = false;
    $('tray').innerHTML = '';
    if (!won) {
      if (q.moth >= 0) mend(q.moth);
      else q.holes.forEach(function (h) { if (q.filled.indexOf(h) < 0) { cell(h).className = 'sewn late'; cell(h).innerHTML = patch(q.cells[h]); } });
    }
    await Shell.wait(won ? (q.moth >= 0 ? 1300 : 450) : 2200);
    if (won) { $('frame').className = 'done'; await Shell.wait(900); Shell.win('Warm and whole again.', q.moth >= 0 ? 1 : q.holes.length); }
    else Shell.lose('A few loose threads. Try another quilt?');
  }

  // ---------- title ----------
  var art = '';
  for (var r = 0; r < 3; r++) for (var c = 0; c < 5; c++)
    art += r === 1 && c === 3 ? '<div class="hole now"></div>' : '<div>' + patch({ bg: (r + c) % 5, ink: (r + c) % 4, shape: [0, 4, 2, 1, 7][(c + 2 * r) % 5], rot: 0, count: 1 }) + '</div>';
  $('titleArt').innerHTML = art;

  var TWISTS = {
    5: { pic: '🐛', text: 'A moth! Every patch is there, but one is wrong. Tap it.' },
    7: { pic: '↪️', text: 'The patches turn. Which way next?' },
    8: { pic: '🪞', text: 'This quilt is a mirror.' },
    9: { pic: '➕', text: 'Count the shapes along each row.' }
  };
  Shell.init({ levels: R.LEVELS.length, levelName: 'Quilt', expertRule: 'One heart, and the clock is ticking', start: start, blank: blank, twist: function (n) { return TWISTS[n] || null; } });
  window.__game = { quilt: function () { return q; }, now: function () { return now; }, ready: function () { return taps; } };
})();
