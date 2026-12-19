/* Who Flops First: screens, drawing and input. Rules are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules;
  var GAME = 'whoflops', SAVE_KEY = GAME + '.v1';
  var W = 360, H = 640, START_Y = 556;

  function load() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.unlocked) return s; } catch (e) { /* fresh */ }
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
  var level = null, phase = 'pick', picked = -1, t = 0, firstTry = true, last = 0, quips = [], flopped = [];
  var SHOUTS = ['WAAH!', 'OOF', 'NOPE', 'YIKES', 'BONK', 'WHEE—', 'MY HIP!', 'AAAA'];
  function laneX(i) { return 45 + i * 90; }

  function startLevel(n) {
    level = R.makeLevel(n);
    phase = 'pick'; picked = -1; t = 0;
    flopped = level.lanes.map(function () { return -1; });
    quips = level.lanes.map(function (l, i) { return SHOUTS[(n * 3 + i * 5) % SHOUTS.length]; });
    $('ask').textContent = level.mode === 'first' ? 'Who flops FIRST?' : 'Who flops LAST?';
    $('lvl').textContent = n + '/' + R.LEVELS;
    $('result').classList.remove('show');
    show('play');
    fit();
    draw();
  }

  function pick(i) {
    if (phase !== 'pick') return;
    picked = i; phase = 'run'; t = 0; last = performance.now();
    if (navigator.vibrate) navigator.vibrate(10);
    requestAnimationFrame(frame);
  }

  var maxT = 0;
  function frame(now) {
    if (phase !== 'run' || screen !== 'play') return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    // Once the answer is known, hurry the rest along so everyone gets their flop.
    var decided = level.mode === 'first' ? flopped[level.answer] >= 0 : false;
    t += dt * (decided ? 2.5 : 1.4);
    level.lanes.forEach(function (l, i) {
      if (flopped[i] < 0 && t >= level.times[i]) {
        flopped[i] = t;
        if (navigator.vibrate) navigator.vibrate(i === picked ? [20, 30, 20] : 8);
      }
    });
    maxT = Math.max.apply(null, level.times);
    draw();
    if (t > maxT + 1.1) return finish();
    requestAnimationFrame(frame);
  }

  function finish() {
    phase = 'done';
    var right = R.guess(level, picked);
    R.finishLevel(save, level, right, firstTry);
    store();
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) Mailbox.finished();
    var who = level.lanes[level.answer].who;
    $('resTitle').textContent = right ? (firstTry ? '⭐ Called it!' : '✅ Called it!') : '❌ Nope!';
    $('resQuip').textContent = right
      ? pickOne(['Flawless flop forecasting.', 'You saw that banana coming.', 'A true student of disaster.', 'Nobody was hurt. Much.'])
      : 'It was ' + who + '. ' + hint();
    $('nextBtn').style.display = right ? '' : 'none';
    $('retryBtn').textContent = right ? '↻ Replay' : '↻ Try again';
    $('result').classList.add('show');
    firstTry = right;
    if (right && level.n === R.LEVELS) setTimeout(function () { $('endStars').textContent = R.starCount(save); show('end'); }, 900);
  }
  function hint() {
    var rc = R.recipe(level.n), tips = ['Count the ▲ speed marks.', 'Distance AND speed!'];
    if (rc.slow) tips.push('🍯 glue halves their speed.');
    if (rc.fast) tips.push('❄️ ice doubles their speed.');
    if (rc.wait) tips.push('Mind the ⏰ late starters.');
    return pickOne(tips);
  }
  function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------- drawing ----------
  function draw() {
    var th = level.theme;
    ctx.fillStyle = th.ground; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    level.lanes.forEach(function (l, i) {
      var x = laneX(i), top = START_Y - l.hazardAt;
      ctx.fillStyle = th.lane;
      round(x - 36, top - 28, 72, START_Y - top + 52, 14); ctx.fill();
      l.zones.forEach(function (z) {
        var y1 = START_Y - Math.min(z.to, l.hazardAt), y2 = START_Y - z.from;
        ctx.fillStyle = z.kind === 'slow' ? 'rgba(150,90,20,.75)' : 'rgba(220,250,255,.9)';
        round(x - 32, y1, 64, y2 - y1, 8); ctx.fill();
        ctx.font = '18px system-ui';
        for (var y = y1 + 14; y < y2 - 6; y += 30) ctx.fillText(z.kind === 'slow' ? '🍯' : '❄️', x + (y % 60 < 30 ? -12 : 12), y);
      });
      ctx.font = '38px system-ui';
      ctx.fillText(th.hazard, x, top);
      if (phase === 'pick' || i === picked) {
        if (i === picked) { ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 4; round(x - 36, top - 28, 72, START_Y - top + 52, 14); ctx.stroke(); }
      }
      // speed marks at the start line
      ctx.font = 'bold 16px system-ui'; ctx.fillStyle = '#2b2622';
      ctx.fillText(new Array(l.speed + 1).join('▲'), x, START_Y + 36);
      drawPerson(l, i);
    });
    // legend
    var rc = R.recipe(level.n);
    var leg = ['▲ = speed'];
    if (rc.slow) leg.push('🍯 slow');
    if (rc.fast) leg.push('❄️ fast');
    if (rc.wait) leg.push('⏰ late start');
    ctx.font = '14px system-ui'; ctx.fillStyle = 'rgba(0,0,0,.6)';
    ctx.fillText(leg.join('   '), W / 2, H - 16);
    if (phase === 'pick') {
      ctx.font = 'bold 15px system-ui'; ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillText('Tap the one you think ' + (level.mode === 'first' ? 'goes down first' : 'lasts longest'), W / 2, 74);
    }
  }

  function drawPerson(l, i) {
    var x = laneX(i), pos = R.posAt(l, Math.min(t, level.times[i]));
    var y = START_Y - pos, rot = 0, hop = 0;
    var ft = flopped[i];
    if (ft >= 0) {
      var k = Math.min(1, (t - ft) / 0.7);
      hop = Math.sin(Math.PI * k) * 55; rot = k * Math.PI * 2.5;
      if (k >= 1) rot = Math.PI / 2;
    } else if (phase === 'run' && t > l.wait) {
      hop = Math.abs(Math.sin(t * (6 + l.speed * 2))) * 4; // trot
    }
    ctx.save();
    ctx.translate(x, y - 8 - hop);
    ctx.rotate(rot);
    ctx.font = '34px system-ui';
    ctx.fillText(l.who, 0, 0);
    ctx.restore();
    if (ft >= 0) {
      ctx.font = '18px system-ui';
      ctx.fillText('💫', x + 14, y - 34 - hop);
      if (t - ft < 1.2) {
        ctx.font = 'bold 15px system-ui'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b2622'; ctx.lineWidth = 3;
        ctx.strokeText(quips[i], x, y - 56); ctx.fillText(quips[i], x, y - 56);
      }
    }
    if (l.wait && t < l.wait) {
      ctx.font = 'bold 16px system-ui'; ctx.fillStyle = '#2b2622';
      ctx.fillText('⏰' + Math.ceil(l.wait - (phase === 'run' ? t : 0)), x, y - 40);
      ctx.font = '14px system-ui'; ctx.fillText('💤', x + 16, y - 22);
    }
    if (phase === 'done' && i === level.answer) {
      ctx.font = '22px system-ui'; ctx.fillText(level.mode === 'first' ? '🥇' : '🏁', x - 22, y - 30);
    }
  }

  function round(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // ---------- input: tap anywhere in a lane ----------
  cv.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (phase !== 'pick') return;
    var r = cv.getBoundingClientRect();
    var x = (e.clientX - r.left) / scale;
    var i = Math.max(0, Math.min(R.LANES - 1, Math.floor(x / 90)));
    pick(i);
  });

  // ---------- title and level grid ----------
  function levelsGrid() {
    var box = $('levels'); box.innerHTML = '';
    for (var n = 1; n <= R.LEVELS; n++) {
      var b = document.createElement('button');
      b.textContent = n <= save.unlocked ? n : '🔒';
      b.disabled = n > save.unlocked;
      if (save.stars[n]) b.classList.add('star');
      if (n === save.unlocked && !save.done) b.classList.add('next');
      (function (lv) { b.addEventListener('click', function () { firstTry = true; startLevel(lv); }); })(n);
      box.appendChild(b);
    }
    $('titleStars').textContent = '⭐ ' + R.starCount(save) + ' / ' + R.LEVELS;
    $('playBtn').textContent = save.unlocked > 1 ? '▶ Level ' + save.unlocked : '▶ Play';
  }
  function home() { levelsGrid(); show('title'); }

  $('playBtn').addEventListener('click', function () { firstTry = true; startLevel(save.unlocked); });
  $('nextBtn').addEventListener('click', function () { firstTry = true; startLevel(Math.min(R.LEVELS, level.n + 1)); });
  $('retryBtn').addEventListener('click', function () { startLevel(level.n); });
  $('backBtn').addEventListener('click', home);
  $('homeBtn').addEventListener('click', home);
  levelsGrid();
})();
