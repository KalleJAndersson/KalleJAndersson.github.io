/* Who Flops First: screens, drawing and input. Rules are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules;
  var GAME = 'whoflops', SAVE_KEY = GAME + '.v1';
  var W = 360, H = 640, START_Y = 556; // the start line moves up in the rig levels, where the things lie under it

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

  // ---------- rig the race ----------
  var THING = { slow: '🍯', fast: '❄️', nap: '🪑' };
  var placed = [], held = 0, misses = 0;      // the lane of each thing (-1 = still on the shelf), the one to place next
  function setRig() { level.lanes = R.rigged(level.base, level.things, placed); race = R.newRace(level); }
  function nextFree() { var k = placed.indexOf(-1); held = k < 0 ? -1 : k; }
  function shelfX(k) { return 40 + k * 62; }
  function rigTap(x, y) {
    if (y > START_Y + 46) {
      if (x > 232) { if (placed.indexOf(-1) < 0) pick(level.target); return; }
      var k = Math.round((x - 40) / 62);
      if (k < 0 || k >= placed.length) return;
      placed[k] = -1; held = k;               // a thing in a lane comes back to the shelf
    } else {
      var i = Math.max(0, Math.min(R.LANES - 1, Math.floor(x / 90))), there = placed.indexOf(i);
      if (there >= 0) { placed[there] = -1; if (held < 0) held = there; else { placed[held] = i; held = there; } }
      else if (held >= 0) { placed[held] = i; nextFree(); }
      else { placed[placed.length - 1] = i; } // everything is out: the last thing moves here
    }
    if (navigator.vibrate) navigator.vibrate(10);
    setRig(); draw();
  }
  function drawRig() {
    if (phase !== 'rig') return;
    level.base.forEach(function (l, i) {
      if (placed.indexOf(i) >= 0) return;
      ctx.setLineDash([6, 5]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(43,35,80,.55)';
      round(laneX(i) - 27, START_Y - l.spot - R.SPOT, 54, R.SPOT, 12); ctx.stroke(); ctx.setLineDash([]);
    });
    level.things.forEach(function (kind, k) {
      var x = shelfX(k), y = 602, on = held === k;
      ctx.fillStyle = 'rgba(30,20,60,.3)'; round(x - 27, y - 24, 54, 54, 14); ctx.fill();
      ctx.fillStyle = placed[k] >= 0 ? 'rgba(255,250,240,.45)' : on ? '#ffcf4a' : '#fffaf0'; round(x - 27, y - 27, 54, 54, 14); ctx.fill();
      if (placed[k] < 0) Toons.draw(ctx, THING[kind], x, y, on ? 42 : 36); else label('↩', x, y, 22);
    });
    var ready = placed.indexOf(-1) < 0;
    ctx.fillStyle = ready ? '#1f7a3f' : 'rgba(30,20,60,.3)'; round(238, 578, 112, 54, 27); ctx.fill();
    ctx.fillStyle = ready ? '#37b562' : 'rgba(255,250,240,.35)'; round(238, 574, 112, 54, 27); ctx.fill();
    label('GO!', 294, 602, 24);
  }

  function startLevel(n, again) {
    level = R.makeLevel(n);
    START_Y = level.rig ? 514 : 556;
    race = R.newRace(level);
    if (!again) { LevelTime.start(n); misses = 0; } else LevelTime.go();
    phase = level.rig ? 'rig' : 'pick'; picked = -1; shoveFx = [];
    if (level.rig) { if (!again) placed = level.things.map(function () { return -1; }); nextFree(); setRig(); race.shoves = 0; }
    quips = level.lanes.map(function (l, i) { return SHOUTS[(n * 3 + i * 5) % SHOUTS.length]; });
    if (level.rig) { $('ask').textContent = 'must flop ' + (level.mode === 'first' ? 'FIRST' : 'LAST'); $('ask').insertBefore(Toons.el(level.lanes[level.target].who, 30), $('ask').firstChild); }
    else $('ask').textContent = level.mode === 'first' ? 'Who flops FIRST?' : 'Who flops LAST?';
    $('lvl').textContent = level.rig ? (n - R.LEVELS) + '/' + R.RIGS : n + '/' + R.LEVELS;
    $('result').classList.remove('show');
    Art.theme(level.theme.id);
    show('play');
    fit();
    draw();
  }

  function pick(i) {
    race.shoves = level.rig ? 0 : R.SHOVES;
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
    var used = level.rig ? misses : race.used;
    var st = R.starsFor(right, used);
    var time = LevelTime.finish(st, save.stars[level.n]);
    R.finishLevel(save, level, right, used);
    if (!right) misses++; else level.won = true;
    store();
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) Mailbox.finished();
    var who = level.lanes[R.outcome(race)].who;
    $('resTitle').textContent = right ? new Array(st + 1).join('⭐') + new Array(4 - st).join('☆') + (level.rig ? ' Rigged it!' : ' Called it!') : '❌ Nope!';
    $('resQuip').textContent = level.rig
      ? (right ? pickOne(['A perfect crime.', 'Nobody will ever know.', 'They never saw the honey coming.', 'Pure, natural bad luck. Sure.'])
        : 'This one went ' + (level.mode === 'first' ? 'first' : 'last') + ' instead. ' + pickOne(['Honey costs a slow runner the most time.', 'A chair costs everyone ' + R.NAP + ' s, fast or slow.', 'Ice helps slow runners the most.', 'Move something and try again.']))
      : right
      ? (race.used ? 'With ' + race.used + ' little shove' + (race.used > 1 ? 's' : '') + '. Nobody saw. Probably.' :
        pickOne(['Flawless flop forecasting.', 'You saw that banana coming.', 'A true student of disaster.', 'No shoves needed!']))
      : 'It was this one. ' + hint();
    if (time) $('resQuip').appendChild(document.createElement('div')).textContent = time;
    if (!right) $('resQuip').appendChild(Toons.el(who, 64));
    $('nextBtn').style.display = right ? '' : 'none';
    $('retryBtn').textContent = right ? '↻ Replay' : '↻ Try again';
    $('result').classList.add('show');
    if (right && (level.n === R.LEVELS || level.n === R.TOTAL)) setTimeout(function () { $('endTitle').textContent = level.rig ? '🏆 All ' + R.RIGS + ' races rigged!' : '🏆 All ' + R.LEVELS + ' flops called!'; $('endStars').textContent = R.starCount(save); show('end'); }, 900);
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
      if (i === picked || (level.rig && i === level.target)) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; round(x - 37, top - 29, 74, tall + 2, 17); ctx.stroke(); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 4; ctx.stroke(); }
      // the start line, and the speed marks under it
      for (var q = 0; q < 14; q++) { ctx.fillStyle = (q + (q > 6 ? 1 : 0)) % 2 ? '#fff' : INK; ctx.fillRect(x - 31.5 + q % 7 * 9, START_Y + 6 + (q > 6 ? 4.5 : 0), 9, 4.5); }
      for (var v = 0; v < l.speed; v++) { var ax = x + (v - (l.speed - 1) / 2) * 15; ctx.fillStyle = '#e2453c'; ctx.beginPath(); ctx.moveTo(ax - 7, START_Y + 41); ctx.lineTo(ax, START_Y + 28); ctx.lineTo(ax + 7, START_Y + 41); ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.fill(); }
    });
    level.lanes.forEach(drawPerson);
    if (level.rig) {
      drawRig();
      if (phase === 'rig') {
        label(held >= 0 ? 'Tap a lane to put the ' + { slow: 'honey', fast: 'ice', nap: 'chair' }[level.things[held]] + ' there' : 'Ready? Tap GO!', W / 2, 76, 15, '#ffe27a');
        label('honey: half speed   ice: double   chair: ' + R.NAP + ' s nap', W / 2, START_Y + 51, 11.5);
      }
      return;
    }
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
    if (phase !== 'pick' && phase !== 'run' && phase !== 'rig') return;
    var r = cv.getBoundingClientRect();
    var x = (e.clientX - r.left) / scale;
    if (phase === 'rig') return rigTap(x, (e.clientY - r.top) / scale);
    if (level.rig) return;                   // no shoves here, the plan has to do it
    var i = Math.max(0, Math.min(R.LANES - 1, Math.floor(x / 90)));
    if (phase === 'pick') pick(i); else shoveAt(i);
  });

  // ---------- title and level grid ----------
  function levelsGrid() {
    var open = R.rigOpen(save);
    if (!save.rig) save.rig = R.LEVELS + 1;
    grid($('levels'), 1, R.LEVELS, save.unlocked, !save.done);
    grid($('rigs'), R.LEVELS + 1, R.TOTAL, open ? save.rig : 0, open && !save.stars[R.TOTAL]);
    $('titleStars').textContent = '⭐ ' + R.starCount(save) + ' / ' + R.TOTAL * 3;
    $('playBtn').textContent = save.unlocked > 1 ? '▶ Level ' + save.unlocked : '▶ Play';
    $('rigBtn').disabled = !open;
    $('rigSub').textContent = open ? 'You choose who flops' : 'Opens after level ' + (R.RIG_OPENS - 1);
  }
  function grid(box, first, end, unlocked, mark) {
    box.innerHTML = '';
    for (var n = first; n <= end; n++) {
      var b = document.createElement('button');
      b.textContent = n <= unlocked ? n - first + 1 : '🔒';
      b.disabled = n > unlocked;
      if (save.stars[n]) b.setAttribute('data-stars', new Array(save.stars[n] + 1).join('⭐'));
      if (n === unlocked && mark) b.classList.add('next');
      (function (lv) { b.addEventListener('click', function () { startLevel(lv); }); })(n);
      box.appendChild(b);
    }
  }
  function home() { levelsGrid(); show('title'); }

  $('playBtn').addEventListener('click', function () { startLevel(save.unlocked); });
  $('nextBtn').addEventListener('click', function () { startLevel(Math.min(level.rig ? R.TOTAL : R.LEVELS, level.n + 1)); });
  $('rigBtn').addEventListener('click', function () { startLevel(save.rig); });
  $('retryBtn').addEventListener('click', function () { startLevel(level.n, level.rig && !level.won); });
  $('backBtn').addEventListener('click', home);
  $('homeBtn').addEventListener('click', home);
  levelsGrid();
  Toons.fill();
})();
