/* Grandma's Quilt: drawing and input. The rules are in rules.js, the level frame in shell.js. */
(function () {
  'use strict';
  var R = window.Rules, $ = function (id) { return document.getElementById(id); };
  var G = window.Grandma, q = null, now = -1, taps = false, tried = {}, clock = 0, idle = 0;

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

  // ---------- Grandma ----------
  // She says something and pulls a face; if nothing happens for a while she fusses.
  function speak(kind, level) {
    $('granFace').innerHTML = G.face(G.look(kind));
    var line = G.say(kind, level);
    $('granSays').textContent = line;
    $('granSays').classList.toggle('long', line.length > 48);
    $('gran').classList.remove('talk'); void $('gran').offsetWidth; $('gran').classList.add('talk');
    clearTimeout(idle);
    var mine = q;
    idle = setTimeout(function () {
      if (taps && q === mine && $('play').classList.contains('show')) speak('idle');
    }, 14000);
  }
  // A treat (or a slipper, if she is mean) flies from Grandma to the spot where it went wrong.
  function treat(to) {
    var a = $('granFace').getBoundingClientRect(), b = to.getBoundingClientRect(), t = document.createElement('div');
    t.className = 'treat';
    var all = G.her().treats;
    t.textContent = all[Math.floor(Math.random() * all.length)];
    t.style.left = a.left + a.width / 2 + 'px'; t.style.top = a.top + a.height / 2 + 'px';
    t.style.setProperty('--x', b.left + b.width / 2 - a.left - a.width / 2 + 'px');
    t.style.setProperty('--y', b.top + b.height / 2 - a.top - a.height / 2 + 'px');
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1300);
  }

  // ---------- a level ----------
  function blank() { clearInterval(clock); clearTimeout(idle); $('gran').className = 'away'; q = null; now = -1; taps = false; tried = {}; $('quilt').innerHTML = ''; $('tray').innerHTML = ''; $('frame').className = ''; }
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
    $('gran').className = '';
    speak('start', n);
    if (q.moth >= 0) {
      Shell.ask('🐛 One patch is wrong. Tap it!');
      $('tray').innerHTML = '<div class="moth">🔍</div>';
    } else { choose(q.holes[0]); }
    if (Shell.expert()) countdown(n, q.moth >= 0 ? Math.max(25, q.cells.length) : 15 + 5 * q.holes.length);
  }
  // Expert quilts: the quilt has to be whole before the time is up.
  function countdown(n, secs) {
    var mine = q;
    function tick() {
      if (q !== mine || !taps || !$('play').classList.contains('show')) return clearInterval(clock);
      $('lvl').textContent = '🎓 Quilt ' + Shell.name(n) + ' · ' + secs + ' s';
      if (secs-- <= 0) { clearInterval(clock); finish(false, true); }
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
      oops(c, 'wrong');
      return;
    }
    c.className = 'sewn';
    c.innerHTML = patch(q.cells[h]);
    c.setAttribute('aria-label', label(q.cells[h]));
    if (q.done) return finish(true);
    speak('right');
    choose(q.holes.filter(function (x) { return q.filled.indexOf(x) < 0; })[0]);
  }
  function tapCell(i) {
    if (!taps) return;
    if (q.moth < 0) { if (q.holes.indexOf(i) >= 0 && q.filled.indexOf(i) < 0) choose(i); return; }
    var c = cell(i);
    if (c.classList.contains('checked')) return;
    if (R.spot(q, i)) { mend(i); finish(true); return; }
    c.classList.add('checked', 'shake');
    oops(c, 'wrongMoth');
  }
  function oops(c, kind) {
    treat(c);
    if (Shell.miss()) return finish(false);
    speak(kind);
  }
  function mend(i) {
    var c = cell(i);
    c.classList.add('eaten');
    setTimeout(function () { if (q && cell(i) === c) { c.className = 'sewn'; c.innerHTML = patch(q.real); } }, 700);
  }
  async function finish(won, late) {
    taps = false;
    speak(won ? 'right' : 'wrong');
    Shell.ask('');
    $('tray').innerHTML = '';
    if (!won) {
      if (q.moth >= 0) mend(q.moth);
      else q.holes.forEach(function (h) { if (q.filled.indexOf(h) < 0) { cell(h).className = 'sewn late'; cell(h).innerHTML = patch(q.cells[h]); } });
    }
    await Shell.wait(won ? (q.moth >= 0 ? 1300 : 450) : 2200);
    if (won) {
      $('frame').className = 'done'; await Shell.wait(900);
      var how = Shell.misses() ? 'winMessy' : 'win';
      $('resGran').innerHTML = G.face(G.look(how));
      Shell.win(G.say(how), q.moth >= 0 ? 1 : q.holes.length, G.title(how));
    } else {
      $('resGran').innerHTML = G.face(G.look('lose'));
      Shell.lose(G.say(late ? 'late' : 'lose'), G.title('lose'));
    }
  }

  // ---------- title ----------
  // A small quilt: a row of patches, and under it the five grandmas to choose from.
  var art = '';
  for (var c = 0; c < 5; c++) art += '<div>' + patch({ bg: c, ink: c % 4, shape: [0, 4, 2, 1, 7][c], rot: 0, count: 1 }) + '</div>';
  $('titleArt').innerHTML = art;
  G.tempers.forEach(function (t, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.style.background = BG[[1, 2, 0, 4, 3][i]];
    b.innerHTML = G.face(G.looks[i].pick);
    b.setAttribute('aria-label', 'Grandma: ' + t.name);
    b.addEventListener('click', function () { G.temper(i + 1); hello(); });
    $('titleArt').appendChild(b);
  });
  function hello() {
    var n = G.temper();
    [].forEach.call($('titleArt').querySelectorAll('button'), function (b, i) {
      b.classList.toggle('on', i === n - 1);
      b.setAttribute('aria-pressed', i === n - 1);
    });
    $('titleGran').innerHTML = G.face(G.looks[n - 1].pick);
    $('titleSays').textContent = G.fill(G.her().hello);
    $('temper').textContent = '👆 Your grandma: ' + G.her().name;
  }

  // She explains what is new herself: [nicely, not so nicely].
  var TWISTS = {
    1: { say: ['My poor old eyes, {you}. I can’t see which patch goes where. Will you help me?', 'My eyes are bad, {you}. Yours have no excuse. Put the right patch in the hole.'], go: ['🧵 Of course, Grandma', '🧵 Sorry, Grandma'] },
    5: { pic: '🐛', say: ['A moth! Every patch is there, but one is wrong. Tap it for me, will you?', 'A moth! One patch is wrong, {you}. Tap it. The wrong one. Not all of them.'] },
    7: { pic: '↪️', say: ['These patches turn round and round. Which way next? I get dizzy.', 'These patches turn, {you}. Like my stomach when you sew. Which way next?'] },
    8: { pic: '🪞', say: ['This quilt is a mirror, {you}. Left and right are the same.', 'It’s a mirror, {you}. Left is the same as right. Those are directions.'] },
    9: { pic: '➕', say: ['First plus second makes third. Count the shapes along the row for me.', 'First plus second makes third. It’s called maths, {you}. Use your fingers.'] },
    25: { pic: '🖼️', say: ['This one goes in frames, {you}. Start at the edge and walk to the middle.', 'Frames, {you}. Edge, next one in, middle. Even you can’t get lost in there.'] },
    26: { pic: '🐍', say: ['Follow the snake: along one row, then back along the next. Or up and down!', 'It’s a snake, {you}. Along one row and back along the next. It’s smarter than you.'] },
    27: { pic: '➖', say: ['First take away second leaves third. Like me with biscuits.', 'First take away second makes third. Like your marks, {you}: always less.'] },
    29: { pic: '✳️', say: ['I folded this one in four, {you}. Left is right, and top is bottom.', 'Folded in four, {you}. All four corners match. Unlike your socks.'] },
    37: { pic: '🗝️', say: ['My secret chest, {you}! Only the very best helpers get to see these quilts.', 'My secret chest. Sixty stars, {you}? I counted twice. Don’t touch anything.'] }
  };
  function twist(n) {
    var t = TWISTS[n], mean = G.temper() > 3 ? 1 : 0;
    return t ? { html: '<div class="granFace">' + G.face(G.look('start')) + '</div>' + (t.pic ? '<span>' + t.pic + '</span>' : ''), text: G.fill(t.say[mean]), go: t.go ? t.go[mean] : '🧵 Yes, Grandma' } : null;
  }
  Shell.init({ levels: R.LEVELS.length, extra: R.EXTRA.length, expertStars: 60, levelName: 'Quilt', expertLabel: '🎓 Expert quilts', expertRule: '6 extra quilts. One heart, and the clock is ticking', start: start, blank: blank, home: hello, twist: twist });
  window.__game = { quilt: function () { return q; }, now: function () { return now; }, ready: function () { return taps; } };
})();
