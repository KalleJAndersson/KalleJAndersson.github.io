/* Nod Off: screens, drawing and input. Rules are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules;
  var GAME = 'nodoff', SAVE_KEY = GAME + '.v1';
  var W = 360, H = 640;

  function load() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && typeof s.best === 'number') return s; } catch (e) { /* fresh */ }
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

  var cv = $('stage'), ctx = cv.getContext('2d'), scale = 1;
  function fit() {
    var dpr = Math.min(3, window.devicePixelRatio || 1);
    scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  window.addEventListener('resize', fit);

  var run = null, last = 0, pops = [], jerk = 0, shake = 0, lastBumps = 0, glare = 0, enter = 0, endAt = 0;

  function start() {
    run = R.newRun(Math.floor(Math.random() * 1e9));
    pops = []; jerk = 0; shake = 0; lastBumps = 0; glare = 0; enter = 0; endAt = 0;
    show('play'); fit();
    last = performance.now();
    requestAnimationFrame(frame);
  }

  function frame(now) {
    if (screen !== 'play') return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!run.over) R.tick(run, dt);
    if (run.bumps !== lastBumps) { lastBumps = run.bumps; shake = 0.35; if (navigator.vibrate) navigator.vibrate(30); }
    jerk = Math.max(0, jerk - dt * 3); shake = Math.max(0, shake - dt); glare = Math.max(0, glare - dt); enter = Math.max(0, enter - dt);
    pops = pops.filter(function (p) { p.age += dt; return p.age < 1; });
    draw(now / 1000);
    if (run.over) {
      if (!endAt) { endAt = now; if (navigator.vibrate) navigator.vibrate([40, 40, 80]); }
      if (now - endAt > 1300) return end();
    }
    requestAnimationFrame(frame);
  }

  function tap() {
    if (!run || run.over) return;
    var res = R.tap(run);
    if (!res) return;
    if (res.kind === 'twitch') {
      glare = 1; pops.push({ text: '😒 twitch ' + run.strikes + '/' + R.STRIKES, x: 250, y: 250, age: 0, color: '#ff8a7a' });
    } else {
      jerk = 1;
      pops.push({ text: (res.kind === 'close' ? 'SO CLOSE! ' : '') + '+' + res.pts, x: 120, y: 260, age: 0, color: res.kind === 'close' ? '#ffcf4a' : '#fff' });
      if (navigator.vibrate) navigator.vibrate(res.kind === 'close' ? [10, 20, 10] : 10);
    }
    if (res.newStop) { enter = 1.2; pops.push({ text: '🚏 Stop ' + run.stop + '!', x: W / 2, y: 150, age: 0, color: '#8fd3ff' }); }
    if (run.over) glare = 2;
  }

  function end() {
    var isBest = R.finishRun(save, run);
    store();
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) Mailbox.finished();
    var who = R.STRANGERS[run.stranger];
    if (run.reason === 'landed') {
      $('endTitle').textContent = 'Awkward.';
      $('endQuip').textContent = pickOne(['You drooled on ' + who.name + '.', 'You used ' + who.name + ' as a pillow.', who.face + ' ' + who.name + ' will remember this.']);
    } else {
      $('endTitle').textContent = 'They moved seats.';
      $('endQuip').textContent = who.face + ' ' + who.name + ' found all that twitching a bit much.';
    }
    $('endScore').textContent = run.score.toLocaleString('en');
    $('endBest').textContent = (isBest && save.plays > 1 ? '🎉 New best! ' : 'best ' + save.best.toLocaleString('en') + ' · ') + '🚏 stop ' + run.stop;
    show('end');
  }
  function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------- drawing ----------
  function draw(time) {
    var sx = shake > 0 ? (Math.random() - 0.5) * 10 * shake : 0, sy = shake > 0 ? (Math.random() - 0.5) * 14 * shake : 0;
    ctx.save(); ctx.translate(sx, sy);
    // bus wall and window with the town rushing past
    ctx.fillStyle = '#d9d2bd'; ctx.fillRect(-10, -10, W + 20, H + 20);
    ctx.fillStyle = '#7fb6e8'; ctx.fillRect(20, 110, W - 40, 190);
    var speed = 140;
    ctx.fillStyle = '#5c8c4a'; ctx.fillRect(20, 250, W - 40, 50);
    ctx.font = '42px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ['🏠', '🌳', '🏪', '🌲', '🏢', '🌳', '⛪', '🏠'].forEach(function (e, i) {
      var x = ((i * 110 - time * speed) % 880 + 880) % 880 - 60;
      if (x > -30 && x < W + 30) ctx.fillText(e, x, 228 + (i % 2) * 8);
    });
    ctx.fillStyle = '#d9d2bd'; ctx.fillRect(0, 100, 20, 210); ctx.fillRect(W - 20, 100, 20, 210);
    ctx.strokeStyle = '#888'; ctx.lineWidth = 8; ctx.strokeRect(20, 110, W - 40, 190);
    ctx.fillStyle = '#c33'; ctx.fillRect(0, 90, W, 8); // stop-request strip
    // seats
    ctx.fillStyle = '#2f5d9e'; round(30, 330, 140, 200, 18); ctx.fill(); round(190, 330, 140, 200, 18); ctx.fill();
    ctx.fillStyle = '#284f86'; ctx.fillRect(20, 500, W - 40, 60);
    // the stranger (slides in at a new stop)
    var who = R.STRANGERS[run.stranger];
    var slide = enter > 0 ? Math.max(0, enter - 0.4) * 300 : 0;
    ctx.fillStyle = '#6a6a7a'; round(212 + slide, 400, 96, 120, 30); ctx.fill();
    ctx.font = '70px system-ui';
    ctx.fillText(who.face, 260 + slide, 362 - (glare > 0 ? 4 : 0));
    if (glare > 0) { ctx.font = '26px system-ui'; ctx.fillText('😒', 300 + slide, 312); }
    // you: head swings on the neck toward their shoulder
    var p = run.p, ang = p * 1.2 - jerk * 0.3;
    ctx.fillStyle = '#e0884f'; round(52, 400, 96, 120, 30); ctx.fill();
    ctx.save(); ctx.translate(100, 410); ctx.rotate(ang);
    ctx.fillStyle = '#f2c79a'; ctx.fillRect(-9, -40, 18, 40);
    ctx.font = '70px system-ui';
    ctx.fillText(run.over && run.reason === 'landed' ? '🤤' : jerk > 0.5 ? '😳' : p > 0.6 ? '😪' : '😴', 0, -64);
    ctx.restore();
    // Zzz rising
    if (!run.over && jerk === 0) {
      ctx.font = 'bold 18px system-ui'; ctx.fillStyle = 'rgba(40,40,80,.6)';
      for (var i = 0; i < 3; i++) { var k = (time * 0.7 + i / 3) % 1; ctx.fillText('z', 70 - k * 30 + Math.sin(k * 6) * 6, 330 - k * 80); }
    }
    // how close: a little meter
    ctx.fillStyle = 'rgba(0,0,0,.18)'; round(40, 580, W - 80, 14, 7); ctx.fill();
    ctx.fillStyle = p >= R.CLOSE ? '#e8453c' : p >= R.TWITCH ? '#ffcf4a' : '#8fd3ff';
    round(40, 580, Math.max(14, (W - 80) * p), 14, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(40 + (W - 80) * R.TWITCH, 576, 2, 22); ctx.fillRect(40 + (W - 80) * R.CLOSE, 576, 2, 22);
    if (R.bumpWarning(run)) {
      ctx.font = 'bold 26px system-ui'; ctx.fillStyle = '#e8453c';
      ctx.fillText('⚠️ BUMP!', W / 2, 140 + Math.sin(time * 20) * 3);
    }
    if (run.t < 3 && run.score === 0) {
      ctx.font = 'bold 16px system-ui'; ctx.fillStyle = '#2b2622';
      ctx.fillText('Tap just before your head lands!', W / 2, 615);
    }
    pops.forEach(function (q) {
      ctx.globalAlpha = 1 - q.age; ctx.font = 'bold 24px system-ui'; ctx.lineWidth = 5; ctx.strokeStyle = '#2b2622'; ctx.fillStyle = q.color;
      ctx.strokeText(q.text, q.x, q.y - q.age * 40); ctx.fillText(q.text, q.x, q.y - q.age * 40); ctx.globalAlpha = 1;
    });
    ctx.restore();
    $('score').textContent = run.score.toLocaleString('en');
    $('combo').textContent = run.combo > 1 ? '🔥×' + run.combo : '';
    $('stop').textContent = '🚏 ' + run.stop;
  }

  function round(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  cv.addEventListener('pointerdown', function (e) { e.preventDefault(); tap(); });
  $('play').addEventListener('pointerdown', function (e) { if (e.target === $('play')) { e.preventDefault(); tap(); } });

  function title() {
    $('titleBest').textContent = save.best ? '🏆 Best ' + save.best.toLocaleString('en') + ' · 🚏 stop ' + save.bestStop : '';
    show('title');
  }
  $('playBtn').addEventListener('click', start);
  $('againBtn').addEventListener('click', start);
  $('homeBtn').addEventListener('click', title);
  title();
})();
