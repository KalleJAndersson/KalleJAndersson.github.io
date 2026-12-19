/* Yeet the Teeth: screens, drawing and input. Rules and physics are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules;
  var GAME = 'yeetteeth', SAVE_KEY = GAME + '.v1';
  var W = R.W, H = R.H, N = R.LEVELS.length;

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

  var cv = $('stage'), ctx = cv.getContext('2d'), scale = 1;
  function fit() {
    var dpr = Math.min(3, window.devicePixelRatio || 1);
    scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  window.addEventListener('resize', fit);

  // ---------- a level ----------
  var lv = null, n = 1, phase = 'angle', clock = 0, tau = 0, angle = 45, power = 0, shot = null, ghost = null,
    throws = 0, last = 0, acc = 0, missAt = 0, shout = null;
  var MISS = ['Clonk.', 'So close!', 'Nope.', 'Whoops!', 'Not even close.', 'Ouch.'];

  function startLevel(k) {
    n = k; lv = R.LEVELS[k - 1];
    phase = 'angle'; clock = 0; tau = 0; shot = null; ghost = null; throws = 0; shout = null;
    $('ask').textContent = lv.t + ' → ' + lv.into;
    $('lvl').textContent = k + '/' + N;
    $('result').classList.remove('show');
    show('play'); fit();
    last = performance.now();
    requestAnimationFrame(frame);
  }

  function frame(now) {
    if (screen !== 'play' || phase === 'done') return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    clock += dt;
    if (phase === 'angle') { tau += dt; angle = R.aimAngle(tau); }
    else if (phase === 'power') { tau += dt; power = R.aimPower(tau); }
    else if (phase === 'fly') {
      acc += dt;
      while (acc >= R.DT && !shot.result) {
        R.step(lv, shot); acc -= R.DT;
        if (shot.path.length < 600 && Math.round(shot.t / R.DT) % 4 === 0) shot.path.push([shot.x, shot.y]);
      }
      if (shot.result === 'hit') return win();
      if (shot.result === 'miss') { phase = 'missed'; missAt = clock; shout = { text: MISS[throws % MISS.length], x: shot.x, y: shot.y, at: clock }; }
    } else if (phase === 'missed' && clock - missAt > 0.7) {
      ghost = shot.path; shot = null; phase = 'angle'; tau = 0;
    }
    draw();
    requestAnimationFrame(frame);
  }

  function tap() {
    if (phase === 'angle') { phase = 'power'; tau = 0; if (navigator.vibrate) navigator.vibrate(8); }
    else if (phase === 'power') {
      throws++;
      shot = R.makeShot(lv, angle, power, clock);
      phase = 'fly'; acc = 0;
      shout = { text: 'YEET!', x: R.LAUNCH.x + 30, y: R.LAUNCH.y - 50, at: clock };
      if (navigator.vibrate) navigator.vibrate(15);
    }
  }

  function win() {
    phase = 'done';
    R.finishLevel(save, n, throws);
    store();
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) Mailbox.finished();
    if (navigator.vibrate) navigator.vibrate([20, 40, 30]);
    shout = { text: 'PLOP! 🎉', x: shot.x, y: lv.tgt.y - 40, at: clock };
    draw();
    var st = R.stars(throws);
    $('resTitle').textContent = new Array(st + 1).join('⭐') + new Array(4 - st).join('☆');
    $('resQuip').textContent = (throws === 1 ? 'First try! ' : throws + ' throws. ') + lv.t + ' is home in ' + lv.into + '.';
    $('nextBtn').style.display = n < N ? '' : 'none';
    $('retryBtn').textContent = '↻ Replay';
    $('result').classList.add('show');
    if (n === N) setTimeout(function () { $('endStars').textContent = R.starTotal(save) + ' / ' + N * 3; show('end'); }, 1200);
  }

  // ---------- drawing ----------
  function draw() {
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#f6e7c8'); sky.addColorStop(1, '#e8c99a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // wallpaper stripes
    ctx.fillStyle = 'rgba(160,110,60,.08)';
    for (var x = 0; x < W; x += 40) ctx.fillRect(x, 0, 20, R.FLOOR);
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(0, R.FLOOR, W, H - R.FLOOR);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

    if (lv.wind) drawWind();
    (lv.pads || []).forEach(function (p) {
      ctx.fillStyle = '#333'; ctx.fillRect(p.x + 4, p.y, 4, R.FLOOR - p.y); ctx.fillRect(p.x + p.w - 8, p.y, 4, R.FLOOR - p.y);
      var squish = shot && shot.boing && shot.t - shot.boing < 0.15 ? 5 : 0;
      ctx.fillStyle = '#e8453c'; ctx.fillRect(p.x, p.y - 4 + squish, p.w, 6);
    });
    (lv.walls || []).forEach(function (b) {
      ctx.fillStyle = '#6b4a2b'; ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(b.x, b.y, b.w, 3);
    });
    drawTarget();
    if (ghost) {
      ctx.fillStyle = 'rgba(80,50,20,.25)';
      ghost.forEach(function (p, i) { if (i % 2 === 0) { ctx.beginPath(); ctx.arc(p[0], p[1], 2.5, 0, 7); ctx.fill(); } });
    }
    // thrower
    ctx.font = '44px system-ui';
    ctx.fillText(phase === 'fly' || phase === 'missed' ? '🙌' : '🧍', 26, R.LAUNCH.y + 24);
    if (phase === 'angle' || phase === 'power') drawAim();
    var th = shot || { x: R.LAUNCH.x, y: R.LAUNCH.y, spin: 0 };
    ctx.save(); ctx.translate(th.x, th.y); ctx.rotate(th.spin); ctx.font = '26px system-ui'; ctx.fillText(lv.t, 0, 1); ctx.restore();
    if (th.y < 0) { ctx.font = '16px system-ui'; ctx.fillText('⬆️' + lv.t, th.x, 14); }
    if (shout && clock - shout.at < 0.9) {
      ctx.font = 'bold 26px system-ui'; ctx.lineWidth = 5; ctx.strokeStyle = '#2b2622'; ctx.fillStyle = '#ffcf4a';
      var y = shout.y - (clock - shout.at) * 30;
      ctx.strokeText(shout.text, Math.max(60, Math.min(W - 60, shout.x)), y); ctx.fillText(shout.text, Math.max(60, Math.min(W - 60, shout.x)), y);
    }
    ctx.font = 'bold 15px system-ui'; ctx.fillStyle = 'rgba(60,35,15,.7)';
    ctx.fillText(phase === 'angle' ? '👆 Tap to set the angle' : phase === 'power' ? '👆 Tap to YEET' : 'Throws: ' + throws, W / 2, 78);
  }

  function drawTarget() {
    var g = lv.tgt, x = R.targetX(lv, clock);
    ctx.fillStyle = 'rgba(47,111,176,.18)'; ctx.fillRect(x - g.w / 2, g.y, g.w, g.h);
    ctx.font = Math.min(40, g.h + 8, g.w) + 'px system-ui';
    ctx.fillText(lv.icon, x, g.y + g.h / 2 + 2);
    ctx.fillStyle = '#2f6fb0';
    ctx.fillRect(x - g.w / 2 - 6, g.y, 6, g.h); ctx.fillRect(x + g.w / 2, g.y, 6, g.h); ctx.fillRect(x - g.w / 2 - 6, g.y + g.h, g.w + 12, 6);
    ctx.fillStyle = '#ffcf4a'; ctx.fillRect(x - g.w / 2 - 8, g.y - 3, 10, 5); ctx.fillRect(x + g.w / 2 - 2, g.y - 3, 10, 5);
    if (g.amp) { ctx.font = '14px system-ui'; ctx.fillStyle = '#2f6fb0'; ctx.fillText('↔', x, g.y + g.h + 16); }
  }

  function drawWind() {
    var dir = lv.wind > 0 ? 1 : -1, strength = Math.min(1, Math.abs(lv.wind) / 300);
    ctx.font = '30px system-ui';
    ctx.save(); ctx.translate(dir > 0 ? 20 : W - 20, 130); if (dir < 0) ctx.scale(-1, 1); ctx.fillText('🌬️', 0, 0); ctx.restore();
    ctx.strokeStyle = 'rgba(80,120,160,' + (0.25 + strength * 0.35) + ')'; ctx.lineWidth = 2;
    for (var i = 0; i < 7; i++) {
      var y = 110 + i * 62, x = ((clock * 120 * strength * dir + i * 97) % (W + 60) + W + 60) % (W + 60) - 30;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26 * dir, y); ctx.lineTo(x + 20 * dir, y - 4); ctx.stroke();
    }
  }

  function drawAim() {
    var a = angle * Math.PI / 180, len = phase === 'power' ? 40 + power * 70 : 70;
    var ex = R.LAUNCH.x + Math.cos(a) * len, ey = R.LAUNCH.y - Math.sin(a) * len;
    ctx.strokeStyle = phase === 'power' ? 'hsl(' + (120 - power * 120) + ',80%,45%)' : '#2b2622';
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(R.LAUNCH.x, R.LAUNCH.y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.beginPath(); ctx.arc(ex, ey, 6, 0, 7); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
    if (phase === 'power') {
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(12, 300, 16, 180);
      ctx.fillStyle = 'hsl(' + (120 - power * 120) + ',80%,45%)'; ctx.fillRect(12, 480 - power * 180, 16, power * 180);
    }
  }

  cv.addEventListener('pointerdown', function (e) { e.preventDefault(); tap(); });

  // ---------- title and level grid ----------
  function levelsGrid() {
    var box = $('levels'); box.innerHTML = '';
    for (var k = 1; k <= N; k++) {
      var b = document.createElement('button');
      b.textContent = k <= save.unlocked ? k : '🔒';
      b.disabled = k > save.unlocked;
      if (save.stars[k]) b.setAttribute('data-stars', new Array(save.stars[k] + 1).join('⭐'));
      if (k === save.unlocked && !save.done) b.classList.add('next');
      (function (l) { b.addEventListener('click', function () { startLevel(l); }); })(k);
      box.appendChild(b);
    }
    $('titleStars').textContent = '⭐ ' + R.starTotal(save) + ' / ' + N * 3;
    $('playBtn').textContent = save.unlocked > 1 ? '▶ Level ' + save.unlocked : '▶ Play';
  }
  function home() { phase = 'done'; levelsGrid(); show('title'); }

  $('playBtn').addEventListener('click', function () { startLevel(save.unlocked); });
  $('nextBtn').addEventListener('click', function () { startLevel(Math.min(N, n + 1)); });
  $('retryBtn').addEventListener('click', function () { startLevel(n); });
  $('backBtn').addEventListener('click', home);
  $('homeBtn').addEventListener('click', home);
  levelsGrid();
})();
