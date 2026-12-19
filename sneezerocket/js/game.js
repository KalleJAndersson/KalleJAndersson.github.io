/* Sneeze Rocket: screens, drawing and input. Rules and physics are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules;
  var GAME = 'sneezerocket', SAVE_KEY = GAME + '.v1';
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

  var run = null, holding = false, last = 0, pops = [], drops = [], seenHits = 0, doneAt = 0, camY = 0;

  function start() {
    run = R.newRun(Math.floor(Math.random() * 1e9));
    holding = false; pops = []; drops = []; seenHits = 0; doneAt = 0; camY = 0;
    show('play'); fit();
    last = performance.now();
    requestAnimationFrame(frame);
  }

  function frame(now) {
    if (screen !== 'play') return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (run.phase === 'hold' && holding) {
      R.hold(run, dt);
      if (run.phase === 'fly') { holding = false; achoo(true); }
    }
    R.tick(run, dt);
    while (seenHits < run.hits.length) {
      var h = run.hits[seenHits++], k = R.KINDS[h.kind];
      pops.push({ text: k.say + (k.bonus ? ' +' + k.bonus : ''), x: h.x, y: R.GROUND - k.h - 30, age: 0 });
      if (navigator.vibrate) navigator.vibrate(15);
    }
    pops = pops.filter(function (p) { p.age += dt; return p.age < 1; });
    drops = drops.filter(function (d) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 600 * dt; return d.age < 0.8; });
    draw(now / 1000);
    if (run.phase === 'done') {
      if (!doneAt) doneAt = now;
      if (now - doneAt > 1000) return end();
    }
    requestAnimationFrame(frame);
  }

  function achoo(auto) {
    pops.push({ text: auto ? 'ACHOO!!! 😱' : 'ACHOO!', x: run.x + 30, y: run.y - 40, age: 0 });
    spray(run.x, run.y, 14);
    if (navigator.vibrate) navigator.vibrate(auto ? [30, 30, 60] : 40);
  }
  function spray(x, y, n) {
    for (var i = 0; i < n; i++) drops.push({ x: x, y: y, vx: -60 - Math.random() * 160, vy: (Math.random() - 0.5) * 200, age: 0 });
  }

  function down() {
    if (!run) return;
    if (run.phase === 'hold') holding = true;
    else if (run.phase === 'fly' && R.boost(run)) {
      pops.push({ text: 'choo!', x: run.x, y: run.y - 30, age: 0 });
      spray(run.x, run.y, 6);
      if (navigator.vibrate) navigator.vibrate(12);
    }
  }
  function up() {
    if (run && run.phase === 'hold' && holding) { holding = false; R.release(run); achoo(false); }
  }

  function end() {
    var isBest = R.finishRun(save, run);
    store();
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) Mailbox.finished();
    var m = R.metres(run);
    $('endTitle').textContent = run.auto ? 'Held it too long!' : m > 60 ? 'Bless you!!' : 'Bless you.';
    var libs = run.hits.filter(function (h) { return h.kind === 'librarian'; }).length;
    $('endQuip').textContent = m + ' m across the library' + (libs ? ', ' + libs + ' librarian' + (libs > 1 ? 's' : '') + ' shushed you' : '') + '.';
    $('endScore').textContent = R.score(run).toLocaleString('en');
    $('endBest').textContent = isBest && save.plays > 1 ? '🎉 New best!' : 'best ' + save.best.toLocaleString('en');
    show('end');
  }

  // ---------- drawing ----------
  function draw(time) {
    var camX = Math.max(0, run.x - 110);
    var wantY = Math.min(0, run.y - 240);
    camY += (wantY - camY) * 0.15;
    ctx.fillStyle = '#e9dcc0'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(0, -camY);
    // bookshelves (slower, further back)
    var px = camX * 0.5;
    for (var i = Math.floor(px / 120) - 1; i < Math.floor(px / 120) + 5; i++) {
      var sx = i * 120 - px;
      ctx.fillStyle = '#7a4f2e'; ctx.fillRect(sx + 6, 190, 100, R.GROUND - 190);
      for (var s = 0; s < 5; s++) {
        var sy = 200 + s * 70;
        ctx.fillStyle = '#5a3820'; ctx.fillRect(sx + 6, sy + 56, 100, 6);
        for (var b = 0; b < 9; b++) {
          ctx.fillStyle = ['#b23a3a', '#3a6db2', '#3a9a5a', '#d6a33a', '#7a4ab2'][Math.abs(i * 7 + s * 3 + b) % 5];
          ctx.fillRect(sx + 10 + b * 10.5, sy + 14 + ((b * 7 + s) % 3) * 4, 8, 42 - ((b * 7 + s) % 3) * 4);
        }
      }
    }
    ctx.translate(-camX, 0);
    // floor with metre marks
    ctx.fillStyle = '#9b6b43'; ctx.fillRect(camX, R.GROUND, W, H + 400);
    ctx.fillStyle = '#7d5232'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var step = 10 * R.PX_PER_M;
    for (var m = Math.floor((camX - R.START.x) / step); m <= Math.ceil((camX + W - R.START.x) / step); m++) {
      if (m <= 0) continue;
      var mx = R.START.x + m * step;
      ctx.fillRect(mx - 1, R.GROUND, 2, 14); ctx.fillText(m * 10 + ' m', mx, R.GROUND + 26);
    }
    if (save.bestM) {
      var bx = R.START.x + save.bestM * R.PX_PER_M;
      ctx.fillStyle = '#e8453c'; ctx.fillRect(bx - 2, R.GROUND - 90, 4, 90); ctx.fillText('🏆 best', bx, R.GROUND - 100);
    }
    // the chair you started on
    ctx.font = '50px system-ui'; ctx.fillText('🪑', R.START.x - 4, R.GROUND - 28);
    run.objs.forEach(function (o) {
      if (o.x < camX - 60 || o.x > camX + W + 60) return;
      var k = R.KINDS[o.kind];
      ctx.font = Math.round(k.h * 1.1) + 'px system-ui';
      ctx.globalAlpha = o.used ? 0.6 : 1;
      ctx.fillText(k.icon, o.x, R.GROUND - k.h / 2);
      ctx.globalAlpha = 1;
    });
    drops.forEach(function (d) { ctx.fillStyle = 'rgba(120,200,255,' + (1 - d.age) + ')'; ctx.beginPath(); ctx.arc(d.x, d.y, 3, 0, 7); ctx.fill(); });
    // you
    ctx.save(); ctx.translate(run.x, run.y);
    if (run.phase === 'hold') {
      ctx.rotate(-run.p * 1.1);
      ctx.font = '40px system-ui'; ctx.fillText(run.p > 0.75 ? '😫' : run.p > 0.05 ? '😤' : '🤧', 0, 0);
    } else {
      ctx.rotate(run.spin); ctx.font = '40px system-ui'; ctx.fillText(run.phase === 'done' ? '😵' : '🤧', 0, 0);
    }
    ctx.restore();
    if (run.phase === 'hold') drawPressure(time);
    pops.forEach(function (q) {
      ctx.globalAlpha = 1 - q.age; ctx.font = 'bold 24px system-ui'; ctx.lineWidth = 5; ctx.strokeStyle = '#2b2622'; ctx.fillStyle = '#ffcf4a';
      ctx.strokeText(q.text, q.x, q.y - q.age * 40); ctx.fillText(q.text, q.x, q.y - q.age * 40); ctx.globalAlpha = 1;
    });
    ctx.restore();
    if (run.y - camY < -10) { ctx.font = '20px system-ui'; ctx.fillText('⬆️', 110, 70); }
    $('score').textContent = R.metres(run) + ' m' + (run.bonus ? ' +' + run.bonus : '');
    $('combo').textContent = '';
    $('tissues').textContent = run.tissues ? new Array(run.tissues + 1).join('🧻') : '—';
  }

  function drawPressure(time) {
    var p = run.p, a = R.angleOf(p) * Math.PI / 180;
    // the direction you'll fly
    ctx.strokeStyle = 'rgba(43,38,34,.45)'; ctx.lineWidth = 4; ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.moveTo(run.x, run.y); ctx.lineTo(run.x + Math.cos(a) * (60 + p * 80), run.y - Math.sin(a) * (60 + p * 80)); ctx.stroke();
    ctx.setLineDash([]);
    var words = p < 0.01 ? 'Hold to sneeze 👇' : p < 0.35 ? 'ah…' : p < 0.6 ? 'ah… ah…' : p < 0.8 ? 'AH… AH…' : 'AH… AH… AAAH…';
    var wob = p > 0.8 ? Math.sin(time * 40) * 3 : 0;
    ctx.fillStyle = 'rgba(255,248,234,.92)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(90, 300, 200, 86, 16) : ctx.rect(90, 300, 200, 86); ctx.fill();
    ctx.font = 'bold ' + Math.round(18 + p * 10) + 'px system-ui'; ctx.fillStyle = '#2b2622';
    ctx.fillText(words, 190 + wob, 330);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(110, 360, 160, 14);
    ctx.fillStyle = p > 0.85 ? '#e8453c' : p > 0.4 ? '#ffcf4a' : '#8fd3ff'; ctx.fillRect(110, 360, 160 * p, 14);
  }

  cv.addEventListener('pointerdown', function (e) { e.preventDefault(); down(); });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  function title() {
    $('titleBest').textContent = save.best ? '🏆 Best ' + save.best.toLocaleString('en') + ' (' + save.bestM + ' m)' : '';
    show('title');
  }
  $('playBtn').addEventListener('click', start);
  $('againBtn').addEventListener('click', start);
  $('homeBtn').addEventListener('click', title);
  title();
})();
