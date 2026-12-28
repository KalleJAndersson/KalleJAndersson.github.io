/* Fish in a Fish: screens and drawing. The rules are in rules.js (no DOM), the pictures in art.js. */
(function () {
  'use strict';
  var K = window.ActionKit, R = window.Rules, A = window.Art, T = Math.PI * 2;
  var $ = function (id) { return document.getElementById(id); };
  var save = K.best('fishinafish.v1'), st = K.stage($('stage')), fx = K.fx(), show = K.screens(['title', 'play', 'end']);
  var screen = 'title', run, zoom = 15, clock = 0, shake = 0, freeze = 0, mouth = 0, meal = null, mealT = 0, fade = 0, oldZone = 0, warned = 0, wobble = 0, bubbles = [], tilt = 0;
  var stick = K.stick($('stage'), function () { return screen === 'play' && !run.belly; });
  K.sounds({
    gulp: [['sine', 380, 160, 0.1, 0.28], ['sine', 180, 420, 0.08, 0.2, 0.09]],
    chain: [['sine', 380, 140, 0.1, 0.28], ['triangle', 523, 523, 0.1, 0.18, 0.08], ['triangle', 784, 784, 0.16, 0.18, 0.17]],
    wow: [['sine', 300, 90, 0.16, 0.3], ['triangle', 523, 523, 0.1, 0.2, 0.1], ['triangle', 659, 659, 0.1, 0.2, 0.19], ['triangle', 784, 784, 0.1, 0.2, 0.28], ['triangle', 1046, 1046, 0.35, 0.22, 0.37]],
    swallowed: [['sine', 300, 50, 0.5, 0.45], ['noise', 700, 120, 0.4, 0.2]], tickle: [['sine', 500, 800, 0.07, 0.2]],
    burp: [['sawtooth', 130, 70, 0.4, 0.22], ['square', 90, 55, 0.35, 0.1]], tick: [['square', 880, 880, 0.04, 0.06]],
    end: [['triangle', 523, 523, 0.15, 0.2], ['triangle', 392, 392, 0.15, 0.2, 0.16], ['triangle', 330, 330, 0.35, 0.2, 0.32]]
  });
  var waters = [], strips = {};
  function water(n) { return waters[n] || (waters[n] = A.water(n, st.w, st.h)); }
  function strip(n, near) { var k = n + '-' + near; return strips[k] || (strips[k] = A.strip(n, near, Math.max(700, Math.ceil(st.w * 0.7)))); }
  function perR() { return Math.max(27, Math.min(48, Math.min(st.w / 12.5, st.h / 15))); }
  function view() { var p = perR(); return { w: st.w / 2 / p, h: st.h / 2 / p }; }

  function begin(demo) {
    run = R.newRun({ view: view() }); zoom = perR() / run.r; meal = null; shake = freeze = fade = tilt = 0; warned = 0; oldZone = 0; fx.clear();
    if (demo) for (var i = 0; i < 60 * 5; i++) { var b = R.bot(run); R.step(run, 1 / 60, b[0], b[1]); if (run.belly) R.tap(run); run.events.length = 0; }
  }
  function X(x) { return st.w / 2 + (x - run.x) * zoom; }
  function Y(y) { return middle() + (y - run.y) * zoom; }
  function middle() { return screen === 'title' ? st.h * 0.84 : st.h / 2; }

  function take() {
    var quiet = screen === 'title';
    run.events.splice(0).forEach(function (e) {
      if (e.type === 'eat') { mouth = 0.2; meal = e.fish; mealT = 2.2; }
      if (e.type === 'meal' && e.fish.depth > 1 && e.fish.r <= run.r * R.CAN) fx.burst(X(e.x), Y(e.y), 5, ['#ffd646', '#fff'], 90, 4);
      if (quiet) return;
      if (e.type === 'eat') {
        var x = X(e.x), y = Y(e.y), d = e.depth;
        K.sfx(d >= 2 ? 'wow' : d ? 'chain' : 'gulp', 1);
        fx.burst(x, y, 5 + d * 9, d ? ['#ffd646', '#ff783c', '#fff'] : ['#fff', '#c9f1ff'], 140 + d * 70, 4 + d);
        fx.say('+' + e.points, x, y - 14, 19 + Math.min(4, d) * 6, ['#fff', '#ffd646', '#ff9a5c', '#ff7ac0'][Math.min(3, d)]);
        if (d >= 2) { toast(R.words(d) + '!\n×' + R.MULT[d] + ' and +3 seconds'); freeze = 0.12; shake = 0.5; if (navigator.vibrate) navigator.vibrate(40); }
      } else if (e.type === 'zone') { oldZone = e.zone - 1; fade = 1; toast(R.ZONES[e.zone].name); }
      else if (e.type === 'swallowed') { K.sfx('swallowed'); shake = 1; if (navigator.vibrate) navigator.vibrate(120); stick.reset(); $('tap').classList.toggle('show', !!run.belly); }
      else if (e.type === 'tickle') { wobble = 1; K.sfx('tickle', 0.8 + e.taps * 0.08); }
      else if (e.type === 'burp') { K.sfx('burp'); $('tap').classList.remove('show'); fx.burst(st.w / 2, st.h / 2, 24, ['#fff', '#c9f1ff'], 330, 8); toast('BURP!' + (e.points ? '\nand its lunch: +' + e.points : '')); }
      else if (e.type === 'over') over();
    });
  }
  function toast(t) { var e = $('toast'); e.textContent = t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); }

  // ---------- one frame ----------
  function step(dt) {
    clock += dt; wobble = Math.max(0, wobble - dt * 5);
    if (freeze > 0) { freeze -= dt; return; }
    if (screen === 'play') FairPlay.even(dt, function (p) { R.step(run, p, stick.x, stick.y); });
    else if (screen === 'title') { var b = R.bot(run, true); R.step(run, dt, b[0] * 0.5, b[1] * 0.35); run.hearts = 3; run.time = 100; if (run.belly) R.tap(run); if (run.zone > 0) begin(true); }
    else return;
    take();
    zoom += (perR() / run.r - zoom) * Math.min(1, dt * 2.6);
    tilt += (Math.max(-0.6, Math.min(0.6, run.vy / (7 * run.r))) - tilt) * Math.min(1, dt * 8);
    mouth = Math.max(0, mouth - dt); mealT = Math.max(0, mealT - dt); shake = Math.max(0, shake - dt * 2.5); fade = Math.max(0, fade - dt * 0.9);
    if (bubbles.length < 16 && Math.random() < dt * 5) bubbles.push({ x: Math.random() * st.w, y: st.h + 10, r: 2 + Math.random() * 6, v: 30 + Math.random() * 45 });
    var k = 0; for (var i = 0; i < bubbles.length; i++) { var o = bubbles[i]; o.y -= o.v * dt + run.vy * zoom * dt * 0.4; o.x -= run.vx * zoom * dt * 0.4; if (o.x < -20) o.x += st.w + 40; if (o.x > st.w + 20) o.x -= st.w + 40; if (o.y > -12 && o.y < st.h + 60) bubbles[k++] = o; } bubbles.length = k;
    if (screen === 'play' && run.time < 10 && Math.ceil(run.time) !== warned) { warned = Math.ceil(run.time); K.sfx('tick'); }
  }
  // One fish, and whatever is in its belly, and in the belly of that...
  function fish(c, f, x, y, s, mood, wag, inside, angle) {
    var far = s < 7;
    c.save(); c.translate(x, y); if (f.dir < 0) c.scale(-1, 1); if (angle) c.rotate(angle);
    var t = far ? 0 : Math.sin(clock * wag + (f.pace || 1) * 40) * 0.3;
    c.save(); c.translate(-0.55 * s, 0); c.scale(1 - Math.abs(t) * 0.7, 1); c.rotate(t * 0.5); K.put(c, A.tail(f.kind), -0.36 * s, 0, s); c.restore();
    K.put(c, A.body(f.kind, mood), 0, 0, s);
    if (inside && s > 6) {
      var bx = -0.08 * s, by = 0.08 * s, br = 1.12;
      K.put(c, A.belly(), bx, by, s * br);
      var g = inside, d = f.dir; c.restore();
      // the small one looks around in there
      fish(c, { kind: g.kind, dir: Math.sin(clock * 0.9 + s) > 0 ? 1 : -1, pace: g.pace }, x + bx * (d < 0 ? -1 : 1), y + by + Math.sin(clock * 5 + s) * s * 0.02, s * 0.4, 'calm', 16, g.inside, 0);
      return;
    }
    c.restore();
  }
  function scenery(n, alpha) {
    var c = st.ctx; c.globalAlpha = alpha; c.drawImage(water(n), 0, 0, st.w, st.h);
    for (var near = 0; near < 2; near++) {
      var cv = strip(n, near), h = st.h * (near ? 0.2 : 0.29), w = cv.width * h / 230 * 1.15, off = -(scroll * (near ? 0.55 : 0.28)) % w, dip = Math.max(-0.35, Math.min(0.35, -drop * (near ? 0.0005 : 0.0003))) * h; if (off > 0) off -= w;
      for (var x = off; x < st.w; x += w) c.drawImage(cv, x, st.h - h + Math.max(0, dip + h * 0.12), w + 0.5, h);
    }
    c.globalAlpha = 1;
  }
  var scroll = 0, drop = 0;
  function draw(dt) {
    var c = st.ctx, i, f, x, y, s, F = run.fish, on = [];
    if (freeze <= 0 && !run.belly) { scroll += run.vx * zoom * dt; drop += run.vy * zoom * dt; }
    st.home(); scenery(run.zone, 1); if (fade > 0) scenery(oldZone, fade);
    for (i = 0; i < bubbles.length; i++) K.put(c, A.bubble(), bubbles[i].x, bubbles[i].y, bubbles[i].r);
    if (run.belly) { tummy(c); fx.draw(c, dt); st.home(); hud(); return; }
    if (shake > 0 && !K.calm) c.translate(Math.sin(clock * 71) * shake * 9, Math.cos(clock * 83) * shake * 9);
    for (i = 0; i < F.length; i++) { f = F[i]; x = X(f.x); y = Y(f.y); s = f.r * zoom; if (x > -s * 1.6 && x < st.w + s * 1.6 && y > -s * 1.3 && y < st.h + s * 1.3) on.push(f); }
    on.sort(function (a, b) { return b.r - a.r; });
    var mine = false;
    for (i = 0; i <= on.length; i++) {
      f = on[i];
      if (!mine && (!f || f.r < run.r)) { mine = true; me(c); }
      if (!f) break;
      x = X(f.x); y = Y(f.y); s = f.r * zoom;
      var food = f.r <= run.r * R.CAN, mad = f.r > run.r * 1.12 && !f.sick;
      if (food && f.depth) K.put(c, A.glow(f.depth), x, y, s * (1 + 0.06 * Math.sin(clock * 6)));
      fish(c, f, x, y, s, mad ? 'mad' : 'calm', f.chase ? 20 : 10, f.inside, Math.max(-0.4, Math.min(0.4, f.vy / (6 * run.r))));
      if (food && f.depth) K.label(c, '×' + R.MULT[f.depth], x, y - s * 0.85 - 9, 17 + f.depth * 3, ['#fff', '#ffd646', '#ff9a5c', '#ff7ac0'][Math.min(3, f.depth)]);
      if (mad && f.chase) K.label(c, '!', x, y - s * 0.75 - 14, 30, '#ff6a5c');
    }
    fx.draw(c, freeze > 0 ? 0 : dt);
    st.home();
    if (screen === 'play') { stick.draw(c); hud(); }
  }
  function me(c) {
    if (run.over && run.eatenBy) return;
    var s = run.r * zoom, close = mouth > 0;
    if (!close) for (var i = 0; i < run.fish.length; i++) { var f = run.fish[i]; if (f.r <= run.r * R.CAN && Math.abs(f.x - run.x) < run.r * 1.9 && Math.abs(f.y - run.y) < run.r * 1.4) { close = true; break; } }
    if (run.safe > 0 && screen === 'play' && Math.floor(clock * 12) % 2) c.globalAlpha = 0.55;
    fish(c, { kind: 'me', dir: run.dir, pace: 1 }, st.w / 2, middle(), s * (mouth > 0 ? 1.08 : 1), close ? 'open' : 'calm', 9 + Math.hypot(run.vx, run.vy) / run.r * 1.6, mealT > 0 ? meal : null, tilt);
    c.globalAlpha = 1;
  }
  // Inside the belly of a bigger fish.
  function tummy(c) {
    var w = st.w, h = st.h, cx = w / 2, cy = h / 2, R0 = Math.min(w, h) * 0.46, j = wobble * 14, b = run.belly;
    c.fillStyle = 'rgba(70,12,40,.86)'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c9446e'; blob(c, cx, cy, R0 * 1.1 + j, 0.05); c.fillStyle = '#ea7391'; blob(c, cx, cy, R0 + j * 0.6, 0.06); c.fillStyle = '#f795ab'; blob(c, cx, cy + R0 * 0.08, R0 * 0.8, 0.05);
    c.fillStyle = '#b9e06a'; c.beginPath(); for (var i = 0; i <= 24; i++) { var x = cx - R0 * 0.78 + i / 24 * R0 * 1.56; c.lineTo(x, cy + R0 * 0.42 + Math.sin(i * 0.9 + clock * 4) * 5); } c.arc(cx, cy + R0 * 0.06, R0 * 0.86, 0.43, Math.PI - 0.43); c.fill();
    if (b.fish.inside) fish(c, { kind: b.fish.inside.kind, dir: -1, pace: 1 }, cx + R0 * 0.38, cy + R0 * 0.26 + Math.sin(clock * 3) * 5, R0 * 0.24, 'calm', 8, b.fish.inside.inside, 0);
    fish(c, { kind: 'me', dir: 1, pace: 1 }, cx - R0 * 0.18 + Math.sin(clock * 40) * wobble * 8, cy + Math.sin(clock * 4) * 6 - j, R0 * 0.36, wobble > 0.2 ? 'open' : 'calm', 14, null, -wobble * 0.3);
    K.label(c, 'Tickle it! Tap tap tap!', cx, cy - R0 * 1.24, Math.min(30, w / 14), '#fff');
    var bw = R0 * 1.4; c.fillStyle = 'rgba(0,0,0,.4)'; K.box(c, cx - bw / 2, cy + R0 * 1.18, bw, 20, 10); c.fill();
    c.fillStyle = '#ffd646'; K.box(c, cx - bw / 2 + 3, cy + R0 * 1.18 + 3, Math.max(14, (bw - 6) * b.taps / b.need), 14, 7); c.fill();
  }
  function blob(c, x, y, r, k) { c.beginPath(); for (var i = 0; i <= 90; i++) { var a = i / 90 * T, q = r * (1 + k * Math.sin(a * 5 + clock * 2)); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
  function hud() {
    K.text($('hearts'), '❤️❤️❤️'.slice(0, run.hearts * 2) || '💔'); K.text($('size'), '📏 ' + R.size(run.r));
    K.text($('score'), run.score.toLocaleString('en')); K.text($('time'), Math.ceil(run.time) + ' s'); $('time').classList.toggle('hot', run.time < 10);
  }

  // ---------- screens ----------
  function start() { K.audio(); stick.reset(); begin(false); $('tap').classList.remove('show'); screen = 'play'; show('play'); toast('Eat smaller fish!\nFull ones are worth more'); }
  function over() {
    screen = 'end'; K.sfx('end'); $('tap').classList.remove('show');
    var better = save.add(run.score);
    $('endTitle').textContent = run.eatenBy ? 'Now you are the fish in the fish!' : 'What a dinner!';
    $('endSize').textContent = (run.deepest ? 'Best bite: ' + R.words(run.deepest).toLowerCase() + '. ' : '') + 'You ate ' + run.eaten + ' fish and grew to ' + R.size(run.r) + '.';
    $('endScore').textContent = run.score.toLocaleString('en');
    $('endBest').textContent = better ? '🎉 New best!' : 'Best ' + save.get().toLocaleString('en');
    $('endCompare').textContent = '';
    setTimeout(function () {
      show('end');
      if (window.Leaderboard) { Leaderboard.poll(); Leaderboard.compare($('endCompare'), 'best'); }
      if (window.Mailbox) Mailbox.finished();
    }, 700);
  }
  function home() { screen = 'title'; begin(true); show('title'); titleBest(); }
  function titleBest() { $('titleBest').textContent = save.get() ? '🏅 Best ' + save.get().toLocaleString('en') : ''; }
  $('playBtn').addEventListener('click', start); $('againBtn').addEventListener('click', start); $('homeBtn').addEventListener('click', home);
  $('tap').addEventListener('pointerdown', function (e) { e.preventDefault(); if (screen === 'play') { R.tap(run); take(); } });
  window.addEventListener('keydown', function (e) { if (screen === 'play' && run.belly && (e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); R.tap(run); take(); } });
  K.mute($('muteBtn'));
  document.addEventListener('visibilitychange', function () { if (document.hidden) loop.stop(); else loop.start(); });

  st.onfit = function () { waters = []; if (run) run.view = view(); };
  var loop = K.loop(st, step, draw);
  st.fit(); begin(true); titleBest();
  function pic(id, fn) { var cv = $(id), c = cv.getContext('2d'); c.scale(2, 2); c.fillStyle = '#7fd0ea'; K.box(c, 0, 0, 84, 62, 12); c.fill(); fn(c); }
  var G = { kind: 'minnow', pace: 1 }, H = { kind: 'gold', pace: 1, inside: G };
  pic('pic1', function (c) { fish(c, { kind: 'me', dir: 1 }, 27, 33, 21, 'open', 0, null, 0); fish(c, { kind: 'minnow', dir: 1 }, 67, 31, 11, 'calm', 0, null, 0); });
  pic('pic2', function (c) { K.put(c, A.glow(2), 42, 34, 24); fish(c, { kind: 'stripe', dir: 1 }, 42, 34, 31, 'calm', 0, H, 0); });
  pic('pic3', function (c) { fish(c, { kind: 'shark', dir: 1 }, 32, 32, 31, 'mad', 0, null, 0); fish(c, { kind: 'me', dir: 1 }, 74, 32, 8, 'calm', 0, null, 0); });
  // Paint everything before the first round, a little at a time, so nothing stops for it later.
  var todo = []; R.KINDS.concat('me').forEach(function (k) { ['calm', 'mad', 'open'].forEach(function (m) { todo.push(function () { A.body(k, m); }); }); todo.push(function () { A.tail(k); }); });
  [1, 2, 3].forEach(function (n) { todo.push(function () { water(n); }, function () { strip(n, 0); }, function () { strip(n, 1); }); });
  (function warm() { for (var i = 0; i < 3 && todo.length; i++) todo.pop()(); if (todo.length) setTimeout(warm, 30); })();
  loop.start();
  window.__game = { run: function () { return run; }, start: start, screen: function () { return screen; }, stick: stick, bot: function () { if (run.belly) { R.tap(run); take(); } return R.bot(run); }, stage: st };
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return screen === 'play' ? run.score : null; };
})();
