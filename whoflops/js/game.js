/* Who Flops First: screens, drawing and input. Rules are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules;
  var GAME = 'whoflops', SAVE_KEY = GAME + '.v1';
  var W = 360, H = 640, START_Y = 556;

  function load() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.unlocked) return R.grow(s); } catch (e) { /* fresh */ }
    return R.freshSave();
  }
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
  var save = load();

  var $ = function (id) { return document.getElementById(id); };
  var screen = 'title';
  function show(name) {
    screen = name;
    ['title', 'play', 'end'].forEach(function (n) { $(n).classList.toggle('show', n === name); });
  }

  // ---------- canvas that fits the screen ----------
  var cv = $('stage'), ctx = cv.getContext('2d'), scale = 1;
  function fit() {
    var dpr = Math.min(3, window.devicePixelRatio || 1);
    scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    if (level) draw();
  }
  window.addEventListener('resize', fit);

  // ---------- a level ----------
  var level = null, race = null, phase = 'pick', picked = -1, last = 0, quips = [], shoveFx = [];
  var SHOUTS = ['WAAH!', 'OOF', 'NOPE', 'YIKES', 'BONK', 'WHEE—', 'MY HIP!', 'AAAA'];
  function laneX(i) { return 45 + i * 90; }
  function t() { return race ? race.t : 0; }

  function startLevel(n) {
    level = R.makeLevel(n);
    race = R.newRace(level);
    LevelTime.start(n);
    phase = 'pick'; picked = -1; shoveFx = [];
    quips = level.lanes.map(function (l, i) { return SHOUTS[(n * 3 + i * 5) % SHOUTS.length]; });
    $('ask').textContent = level.mode === 'first' ? 'Who flops FIRST?' : 'Who flops LAST?';
    $('lvl').textContent = n + '/' + R.LEVELS;
    $('result').classList.remove('show');
    Art.theme(level.theme.id);
    show('play');
    fit();
    draw();
  }

  function pick(i) {
    picked = i; phase = 'run'; last = performance.now();
    if (navigator.vibrate) navigator.vibrate(10);
    requestAnimationFrame(frame);
  }

  function frame(now) {
    if (phase !== 'run' || screen !== 'play') return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    // Once the answer is known, hurry the rest along so everyone gets their flop.
    var decided = R.outcome(race) >= 0;
    var before = race.flops.length;
    R.tick(race, dt * (decided ? 3 : 1.5));
    for (var k = before; k < race.flops.length; k++) {
      if (navigator.vibrate) navigator.vibrate(race.flops[k] === picked ? [20, 30, 20] : 8);
    }
    shoveFx = shoveFx.filter(function (f) { f.age += dt; return f.age < 0.6; });
    draw();
    if (R.over(race)) {
      var lastFlop = race.runners[race.flops[R.LANES - 1]].flopT;
      if (race.t > lastFlop + 1.1) return finish();
    }
    requestAnimationFrame(frame);
  }

  function shoveAt(i) {
    if (R.shove(race, i)) {
      shoveFx.push({ i: i, age: 0 });
      if (navigator.vibrate) navigator.vibrate(15);
    }
  }

  function finish() {
    phase = 'done';
    var right = R.outcome(race) === picked;
    var st = R.starsFor(right, race.used);
    var time = LevelTime.finish(st, save.stars[level.n]);
    R.finishLevel(save, level, right, race.used);
    store();
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) Mailbox.finished();
    var who = level.lanes[R.outcome(race)].who;
    $('resTitle').textContent = right ? new Array(st + 1).join('⭐') + new Array(4 - st).join('☆') + ' Called it!' : '❌ Nope!';
    $('resQuip').textContent = right
      ? (race.used ? 'With ' + race.used + ' little shove' + (race.used > 1 ? 's' : '') + '. Nobody saw. Probably.' :
        pickOne(['Flawless flop forecasting.', 'You saw that banana coming.', 'A true student of disaster.', 'No shoves needed!']))
      : 'It was this one. ' + hint();
    if (time) $('resQuip').appendChild(document.createElement('div')).textContent = time;
    if (!right) $('resQuip').appendChild(Toons.el(who, 64));
    $('nextBtn').style.display = right ? '' : 'none';
    $('retryBtn').textContent = right ? '↻ Replay' : '↻ Try again';
    $('result').classList.add('show');
    if (right && level.n === R.LEVELS) setTimeout(function () { $('endStars').textContent = R.starCount(save); show('end'); }, 900);
  }
  function hint() {
    var rc = R.recipe(level.n), tips = ['Count the ▲ speed marks.', 'Distance AND speed!', 'Tap a runner to shove them'];
    if (rc.slow) tips.push('Honey halves their speed.');
    if (rc.fast) tips.push('Ice doubles their speed.');
    if (rc.nap) tips.push('A nap on a chair costs them ' + R.NAP + ' s.');
    if (rc.wait) tips.push('Mind the late starters.');
    return pickOne(tips);
  }
  function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------- drawing ----------
  // The ground is painted on the page behind (js/art.js); this canvas holds the lanes, the people and the things.
  var INK = '#2b2350';
  function label(t, x, y, size, color) {
    ctx.font = '900 ' + size + 'px ui-rounded, "Arial Rounded MT Bold", system-ui'; ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.3;
    ctx.strokeStyle = INK; ctx.strokeText(t, x, y); ctx.fillStyle = color || '#fff'; ctx.fillText(t, x, y);
  }
  function draw() {
    var L = Art.look();
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    level.lanes.forEach(function (l, i) {
      var x = laneX(i), top = START_Y - l.hazardAt, tall = START_Y - top + 52;
      ctx.fillStyle = 'rgba(30,20,60,.2)'; round(x - 38, top - 26, 78, tall + 6, 18); ctx.fill();
      ctx.fillStyle = L.edge; round(x - 38, top - 30, 76, tall + 4, 18); ctx.fill();
      ctx.fillStyle = L.lane; round(x - 34, top - 26, 68, tall - 4, 14); ctx.fill();
      ctx.fillStyle = L.dot;
      for (var d = 0; d < l.hazardAt; d += 26) { ctx.beginPath(); ctx.ellipse(x + (d * 7 + i * 13) % 50 - 25, START_Y - d, 5, 2.6, 0, 0, 7); ctx.fill(); }
      l.zones.forEach(function (z) {
        var y1 = START_Y - Math.min(z.to, l.hazardAt), y2 = START_Y - z.from, slow = z.kind === 'slow', y;
        ctx.fillStyle = slow ? '#d98a1a' : '#8fd6f5'; round(x - 33, y1, 66, y2 - y1, 12); ctx.fill();
        ctx.fillStyle = slow ? '#f7b733' : '#dff6ff'; round(x - 30, y1 + 2, 60, y2 - y1 - 7, 10); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        for (y = y1 + 12; y < y2 - 8; y += 22) { ctx.beginPath(); ctx.ellipse(x + (y % 44 < 22 ? -17 : 14), y, slow ? 7 : 11, slow ? 3.4 : 2, slow ? 0 : -0.5, 0, 7); ctx.fill(); }
        Toons.draw(ctx, slow ? '🍯' : '❄️', x, (y1 + y2) / 2, Math.min(30, y2 - y1 - 4));
      });
      l.naps.forEach(function (at) { Toons.draw(ctx, '🪑', x, START_Y - at - 10, 40); label('z', x + 22, START_Y - at - 24, 15, '#bfe6ff'); });
      Toons.draw(ctx, level.theme.hazard, x, top - 2, 48);
      if (i === picked) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; round(x - 37, top - 29, 74, tall + 2, 17); ctx.stroke(); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 4; ctx.stroke(); }
      // the start line, and the speed marks under it
      for (var q = 0; q < 14; q++) { ctx.fillStyle = (q + (q > 6 ? 1 : 0)) % 2 ? '#fff' : INK; ctx.fillRect(x - 31.5 + q % 7 * 9, START_Y + 6 + (q > 6 ? 4.5 : 0), 9, 4.5); }
      for (var v = 0; v < l.speed; v++) { var ax = x + (v - (l.speed - 1) / 2) * 15; ctx.fillStyle = '#e2453c'; ctx.beginPath(); ctx.moveTo(ax - 7, START_Y + 41); ctx.lineTo(ax, START_Y + 28); ctx.lineTo(ax + 7, START_Y + 41); ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.fill(); }
    });
    level.lanes.forEach(drawPerson);
    // legend
    var rc = R.recipe(level.n);
    var leg = ['▲ speed'];
    if (rc.slow) leg.push('honey: slow');
    if (rc.fast) leg.push('ice: fast');
    if (rc.nap) leg.push('chair: nap');
    if (rc.wait) leg.push('zz: late');
    label(leg.join('   '), W / 2, H - 14, leg.length > 4 ? 12 : 14);
    if (phase === 'pick') label('Tap the one you think ' + (level.mode === 'first' ? 'goes down first' : 'lasts longest'), W / 2, 76, 15, '#ffe27a');
    else if (phase === 'run') {
      label(race.shoves ? 'Tap a runner to shove them' : 'No shoves left!', W / 2 - race.shoves * 13, 76, 15, '#ffe27a');
      for (var k = 0; k < race.shoves; k++) Toons.draw(ctx, '💨', W / 2 + 108 + k * 26 - race.shoves * 9, 76, 26);
    }
    shoveFx.forEach(function (f) {
      var r = race.runners[f.i], y = START_Y - r.pos;
      ctx.globalAlpha = 1 - f.age / 0.6; ctx.save(); ctx.translate(laneX(f.i), y + 30 + f.age * 40); ctx.rotate(-1.57); Toons.draw(ctx, '💨', 0, 0, 40); ctx.restore(); ctx.globalAlpha = 1;
    });
  }

  function drawPerson(l, i) {
    var r = race.runners[i], now = t(), size = 62;
    var x = laneX(i), y = START_Y - r.pos + 10, ft = r.flopT;
    ctx.fillStyle = 'rgba(30,20,60,.22)'; ctx.beginPath(); ctx.ellipse(x, y - 1, 17, 5, 0, 0, 7); ctx.fill();
    if (ft >= 0) {
      var k = Math.min(1, (now - ft) / 0.7), hop = Math.sin(Math.PI * k) * 55;
      Toons.person(ctx, l.who, x, y - hop, size, { rot: k >= 1 ? Math.PI / 2 : k * Math.PI * 2.5, mood: k < 1 ? 'shock' : 'dizzy', arms: 'up' });
      if (k >= 1) Toons.draw(ctx, '💫', x + 20, y - 34 + Math.sin(now * 7) * 2, 28);
      if (now - ft < 1.2) label(quips[i], x, y - 78, 16, '#ffe27a');
    } else {
      var late = l.wait && now < l.wait && !r.started, nap = now < r.napUntil, moving = phase === 'run' && !late && !nap;
      Toons.person(ctx, l.who, x, y, size, { run: moving ? now * (1.2 + l.speed * 0.5) : undefined, mood: nap || late ? 'sleep' : undefined });
      if (nap) label('zzz', x + 22, y - 62, 15, '#bfe6ff');
      if (late) { label('zz', x + 24, y - 60, 13, '#bfe6ff'); label(String(Math.ceil(l.wait - now)), x - 24, y - 56, 18, '#ffb0a5'); }
    }
    if (phase === 'done' && i === R.outcome(race)) Toons.draw(ctx, level.mode === 'first' ? '⭐' : '🏁', x - 22, y - 46, 30);
  }

  function round(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // ---------- input: tap anywhere in a lane ----------
  cv.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (phase !== 'pick' && phase !== 'run') return;
    var r = cv.getBoundingClientRect();
    var x = (e.clientX - r.left) / scale;
    var i = Math.max(0, Math.min(R.LANES - 1, Math.floor(x / 90)));
    if (phase === 'pick') pick(i); else shoveAt(i);
  });

  // ---------- title and level grid ----------
  function levelsGrid() {
    var box = $('levels'); box.innerHTML = '';
    for (var n = 1; n <= R.LEVELS; n++) {
      var b = document.createElement('button');
      b.textContent = n <= save.unlocked ? n : '🔒';
      b.disabled = n > save.unlocked;
      if (save.stars[n]) b.setAttribute('data-stars', new Array(save.stars[n] + 1).join('⭐'));
      if (n === save.unlocked && !save.done) b.classList.add('next');
      (function (lv) { b.addEventListener('click', function () { startLevel(lv); }); })(n);
      box.appendChild(b);
    }
    $('titleStars').textContent = '⭐ ' + R.starCount(save) + ' / ' + R.LEVELS * 3;
    $('playBtn').textContent = save.unlocked > 1 ? '▶ Level ' + save.unlocked : '▶ Play';
  }
  function home() { levelsGrid(); show('title'); }

  $('playBtn').addEventListener('click', function () { startLevel(save.unlocked); });
  $('nextBtn').addEventListener('click', function () { startLevel(Math.min(R.LEVELS, level.n + 1)); });
  $('retryBtn').addEventListener('click', function () { startLevel(level.n); });
  $('backBtn').addEventListener('click', home);
  $('homeBtn').addEventListener('click', home);
  levelsGrid();
  Toons.fill();
})();
