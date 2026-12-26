/* Grandma's Quilt: drawing and input. The rules are in rules.js, the level frame in shell.js. */
(function () {
  'use strict';
  var R = window.Rules, $ = function (id) { return document.getElementById(id); };
  var G = window.Grandma, q = null, now = -1, taps = false, tried = {}, clock = 0, idle = 0, began = 0;

  // ---------- patches ----------
  // Light fabrics behind dark motifs, so they differ in brightness as well as hue.
  var BG = ['#fdf0d5', '#f7b9c4', '#a9d6c3', '#ffd166', '#b3cdf0', '#d3bdf0'];
  // Every fabric has a print of its own, so they can be told apart without the colour too.
  var PRINT = ['dots', 'gingham', 'stripes', 'weave', 'waves', 'cross'];
  var BGNAME = ['cream', 'pink', 'mint', 'yellow', 'sky', 'lilac'];
  var INK = ['#b3263e', '#25406e', '#2f6b3c', '#6d3580'];
  var INKNAME = ['red', 'navy', 'green', 'plum'];
  var NAME = ['flower', 'star', 'heart', 'diamond', 'triangle', 'leaf', 'moon', 'fish', 'button', 'cat', 'butterfly', 'teacup', 'house', 'mushroom', 'key', 'bird'];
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
    '<path d="M12 50c16-26 40-26 56-6l20-18v48L68 56c-16 20-40 20-56-6z"/><circle cx="31" cy="45" r="4.5" fill="#fff6dc"/>',
    '<circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="28" fill="none" stroke="#fff6dc" stroke-width="3"/><g fill="#fff6dc"><circle cx="41" cy="41" r="5"/><circle cx="59" cy="41" r="5"/><circle cx="41" cy="59" r="5"/><circle cx="59" cy="59" r="5"/></g>',
    '<path d="M16 12l22 15h24l22-15v42c0 20-15 33-34 33S16 74 16 54z"/><g fill="#fff6dc"><circle cx="36" cy="50" r="6"/><circle cx="64" cy="50" r="6"/><path d="M43 63h14l-7 9z"/></g>',
    '<path d="M47 44C38 14 10 12 10 32c0 14 12 22 24 22-12 2-18 12-12 22 8 12 22 4 25-14zM53 44c9-30 37-32 37-12 0 14-12 22-24 22 12 2 18 12 12 22-8 12-22 4-25-14z"/><path d="M47 30h6v48h-6z"/><g fill="#fff6dc"><circle cx="26" cy="34" r="6"/><circle cx="74" cy="34" r="6"/></g>',
    '<path d="M14 36h58v6c18-4 24 24-3 28-5 9-12 14-26 14-20 0-29-14-29-30zM72 50v11c11-2 9-13 0-11z" fill-rule="evenodd"/><path d="M32 28c-6-7 6-9 0-18M50 28c-6-7 6-9 0-18" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
    '<path d="M50 10L90 46H80v42H20V46H10z"/><path d="M42 60h16v28H42z" fill="#fff6dc"/>',
    '<path d="M10 52C10 0 90 0 90 52z"/><path d="M38 56h24l5 32H33z"/><g fill="#fff6dc"><circle cx="34" cy="36" r="7"/><circle cx="57" cy="26" r="6"/><circle cx="70" cy="42" r="5"/></g>',
    '<path d="M50 8a23 23 0 0 1 7 45v7h15v11H57v6h11v11H43V53A23 23 0 0 1 50 8z"/><circle cx="50" cy="30" r="9" fill="#fff6dc"/>',
    '<path d="M8 40l14-9c3-15 28-19 34 1l5 12 31-10c0 28-15 46-40 46-22 0-31-16-30-35z"/><path d="M42 50c8 14 20 12 28 4-4 16-22 20-28-4z" fill="#fff6dc"/><circle cx="34" cy="33" r="4" fill="#fff6dc"/>'
  ];
  // Where one to five motifs sit: [x, y, scale]
  var LAY = [null, [[50, 50, 0.86]], [[29, 29, 0.46], [71, 71, 0.46]], [[50, 27, 0.42], [27, 71, 0.42], [73, 71, 0.42]],
    [[28, 28, 0.42], [72, 28, 0.42], [28, 72, 0.42], [72, 72, 0.42]], [[26, 26, 0.37], [74, 26, 0.37], [50, 50, 0.37], [26, 74, 0.37], [74, 74, 0.37]]];
  function patch(p) {
    var motifs = LAY[p.count].map(function (m) {
      return '<g transform="translate(' + m[0] + ' ' + m[1] + ') scale(' + m[2] + ') rotate(' + p.rot * 90 + ') translate(-50 -50)">' + SHAPE[p.shape] + '</g>';
    }).join('');
    return '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="' + BG[p.bg] + '"/>' +
      '<rect width="100" height="100" fill="url(#' + PRINT[p.bg] + ')"/><g fill="' + INK[p.ink] + '" color="' + INK[p.ink] + '">' + motifs + '</g>' +
      '<rect x="5" y="5" width="90" height="90" rx="3" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="6 4.5" opacity=".85"/></svg>';
  }
  function label(p) {
    return p.count + ' ' + INKNAME[p.ink] + ' ' + NAME[p.shape] + ' on ' + BGNAME[p.bg] + (p.rot ? ', turned ' + p.rot * 90 + ' degrees' : '');
  }
  function print(id, size, art) { return '<pattern id="' + id + '" width="' + size + '" height="' + size + '" patternUnits="userSpaceOnUse">' + art + '</pattern>'; }
  document.body.insertAdjacentHTML('afterbegin', '<svg width="0" height="0" style="position:absolute">' +
    print('weave', 6, '<path d="M0 0h3v3H0zM3 3h3v3H3z" fill="#fff" opacity=".2"/>') +
    print('dots', 14, '<g fill="#d99a6c" opacity=".38"><circle cx="3.5" cy="3.5" r="2"/><circle cx="10.5" cy="10.5" r="2"/></g>') +
    print('gingham', 20, '<path d="M0 0h10v20H0zM0 0h20v10H0z" fill="#fff" opacity=".26"/>') +
    print('stripes', 12, '<path d="M0 0h5v12H0z" fill="#fff" opacity=".3"/>') +
    print('waves', 16, '<path d="M0 5q4-5 8 0t8 0M0 13q4-5 8 0t8 0" fill="none" stroke="#fff" stroke-width="2" opacity=".5"/>') +
    print('cross', 16, '<path d="M4 1v6M1 4h6M12 9v6M9 12h6" stroke="#fff" stroke-width="1.8" opacity=".6"/>') + '</svg>');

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
    began = Date.now();   // the time runs on if the page is hidden, or a screenshot would stop it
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
    var secs = (Date.now() - began) / 1000;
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
      Shell.win(G.say(how), q.moth >= 0 ? 1 : q.holes.length, G.title(how), secs);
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
    37: { pic: '🧱', say: ['Big squares, {you}! Two by two, four patches that are all alike.', 'Two by two, {you}. Four patches alike. It’s how we build walls. And you.'] },
    39: { pic: '🙃', say: ['Turn this quilt upside down, {you}, and it looks just the same!', 'Upside down it’s the same, {you}. So you may stand on your head. Again.'] },
    41: { pic: '☝️', say: ['Every picture once in each row, and once in each column. No twins, {you}!', 'Once in each row, once in each column, {you}. Once. That’s one.'] },
    43: { pic: '🪜', say: ['One more each step along the row, or one less. Like my stairs, {you}.', 'One more each step, {you}, or one less. Babies call it counting.'] },
    45: { pic: '⛰️', say: ['Mountains, {you}! Follow the zigzag up and down.', 'Zigzag, {you}. Up, down, up, down. Like my blood pressure.'] },
    49: { pic: '🐌', say: ['Round and round to the middle, {you}, like a snail shell.', 'A snail shell, {you}. Start in the corner, end in the middle. It’s your animal.'] },
    51: { pic: '📐', say: ['Fold it corner to corner, {you}, like my headscarf. Both halves match.', 'Folded corner to corner, {you}. Both halves match. Nobody else’s do, with you.'] },
    61: { pic: '🔲', say: ['Four patches make a square, {you}. Then the very same square again, and again.', 'Four in a square, {you}. Then the same four again. Even a parrot could do it.'] },
    65: { pic: '👣', say: ['Every other row takes one step to the side, {you}. Like bricks in a wall!', 'Every other row moves one step, {you}. One. Like bricks. Like your brain.'] },
    69: { pic: '💠', say: ['A diamond, {you}! Count your steps from the middle and out.', 'Count the steps from the middle, {you}. Slowly. I have until Christmas.'] },
    73: { pic: '✚', say: ['A big plus sign in the middle, {you}, and it grows into the corners.', 'A plus sign, {you}. It grows into the corners. You’ve seen one, on your sums. Rarely.'] },
    X1: { pic: '🗝️', say: ['My secret chest, {you}! Only the very best helpers get to see these quilts.', 'My secret chest. That many stars, {you}? I counted twice. Don’t touch anything.'] }
  };
  function twist(n) {
    var t = TWISTS[Shell.name(n)], mean = G.temper() > 3 ? 1 : 0;
    return t ? { html: '<div class="granFace">' + G.face(G.look('start')) + '</div>' + (t.pic ? '<span>' + t.pic + '</span>' : ''), text: G.fill(t.say[mean]), go: t.go ? t.go[mean] : '🧵 Yes, Grandma' } : null;
  }
  Shell.init({ levels: R.LEVELS.length, extra: R.EXTRA.length, expertStars: 181, levelName: 'Quilt', expertLabel: '🎓 Expert quilts', expertRule: '6 extra quilts. One heart, and the clock is ticking', start: start, blank: blank, home: hello, twist: twist });
  window.__game = { quilt: function () { return q; }, now: function () { return now; }, ready: function () { return taps; } };
})();
