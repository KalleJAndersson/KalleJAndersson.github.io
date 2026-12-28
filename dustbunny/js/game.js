/* Dust Bunny: screens and drawing. The rules are in rules.js (no DOM), the pictures in art.js. */
(function () {
  'use strict';
  var K = window.ActionKit, R = window.Rules, A = window.Art, T = Math.PI * 2;
  var $ = function (id) { return document.getElementById(id); };
  var save = K.best('dustbunny.v1'), st = K.stage($('stage')), fx = K.fx(), show = K.screens(['title', 'play', 'end']);
  var screen = 'title', run, zoom = 20, stuck = [], shake = 0, mouth = 0, freeze = 0, fade = 0, oldFloor = 0, lean = 0, clock = 0, warned = 0;
  var stick = K.stick($('stage'), function () { return screen === 'play'; });
  K.sounds({
    pop: [['sine', 420, 900, 0.09, 0.16]], big: [['sine', 240, 620, 0.14, 0.24], ['triangle', 480, 980, 0.1, 0.1, 0.03]],
    aim: [['square', 620, 620, 0.07, 0.07], ['square', 620, 620, 0.07, 0.07, 0.14]], suck: [['noise', 500, 2600, 0.5, 0.35], ['sawtooth', 200, 70, 0.4, 0.12]],
    flee: [['square', 700, 1300, 0.1, 0.07], ['square', 700, 1300, 0.1, 0.07, 0.13], ['triangle', 523, 523, 0.15, 0.2, 0.05], ['triangle', 784, 784, 0.25, 0.2, 0.2]],
    gulp: [['sine', 180, 60, 0.3, 0.4], ['triangle', 523, 523, 0.12, 0.2, 0.15], ['triangle', 659, 659, 0.12, 0.2, 0.27], ['triangle', 784, 784, 0.12, 0.2, 0.39], ['triangle', 1046, 1046, 0.35, 0.22, 0.51]],
    tick: [['square', 880, 880, 0.04, 0.06]], end: [['triangle', 523, 523, 0.15, 0.2], ['triangle', 392, 392, 0.15, 0.2, 0.16], ['triangle', 330, 330, 0.35, 0.2, 0.32]]
  });
  var FLOORS = [], VARIANT = { car: ['car', 'car2', 'car3'], house: ['house', 'house2'] };
  function floor(n) { return FLOORS[n] || (FLOORS[n] = A.floor(n)); }
  function perR() { return Math.max(24, Math.min(46, Math.min(st.w / 13, st.h / 17))); }       // dots per own radius
  function view() { var p = perR(); return { w: st.w / 2 / p, h: st.h / 2 / p }; }

  function middle() { return screen === 'title' ? st.h * 0.86 : st.h / 2; }     // the title leaves room for the words above the bunny

  function begin(demo) {
    run = R.newRun({ view: view() }); zoom = perR() / run.r; stuck = []; shake = freeze = fade = 0; warned = 0; oldFloor = 0; fx.clear();
    if (demo) for (var i = 0; i < 60 * 14 && !run.over; i++) { var b = R.bot(run); R.step(run, 1 / 60, b[0], b[1]); take(true); }
  }
  // Things that were eaten sit on the ball as points on a globe that rolls with it.
  function stickOn(kind, r, dx, dy) {
    stuck.push({ kind: kind, r: r, x: dx, y: dy, z: 0.15, a: Math.random() * T });
    if (stuck.length > 34) stuck.shift();
  }
  function roll(dt) {
    var v = Math.hypot(run.vx, run.vy); if (v < 1e-6) return;
    var ax = -run.vy / v, ay = run.vx / v, a = v / run.r * dt * 0.8, s = Math.sin(a), k = Math.cos(a), i, p;
    for (i = 0; i < stuck.length; i++) {      // turn each point around the axle that lies across the way we go
      p = stuck[i]; var d = (p.x * ax + p.y * ay) * (1 - k), x = p.x * k + ay * p.z * s + ax * d, y = p.y * k - ax * p.z * s + ay * d, z = p.z * k + (ax * p.y - ay * p.x) * s;
      p.x = x; p.y = y; p.z = z;
    }
  }
  function take(quiet) {
    run.events.splice(0).forEach(function (e) {
      if (e.type === 'eat') {
        stickOn(e.kind, e.r, e.dx, e.dy); mouth = 0.22;
        if (quiet) return;
        K.sfx(e.k > 0.6 ? 'big' : 'pop', 0.8 + Math.min(1.2, run.combo * 0.06));
        var X = st.w / 2 + (e.x - run.x) * zoom, Y = st.h / 2 + (e.y - run.y) * zoom;
        fx.burst(X, Y, e.k > 0.6 ? 9 : 4, ['#d9d2ec', '#a79fc4', '#fff'], 130, e.k > 0.6 ? 7 : 4);
        if (e.k > 0.5 || run.combo % 5 === 0) fx.say('+' + e.points, X, Y - 16, e.k > 0.6 ? 25 : 19, run.combo >= 5 ? '#ffd34d' : '#fff');
        return;
      }
      if (e.type === 'swallow') { stuck.push({ kind: 'H' + e.kind, r: e.r * 0.8, x: 0.5, y: -0.4, z: 0.75, a: 0 }); oldFloor = run.stage - (e.last ? 0 : 1); fade = e.last ? 0 : 1; }
      if (quiet) return;
      if (e.type === 'aim') K.sfx('aim');
      else if (e.type === 'hunter') toast({ robot: 'Watch out!\nThe vacuum is on!', cat: 'The cat wants to play!', mower: 'The lawnmower is coming!', sweeper: 'Here comes the street sweeper!', ufo: 'A giant space vacuum!' }[e.kind]);
      else if (e.type === 'flee') { toast('You are bigger!\nEat it!'); K.sfx('flee'); }
      else if (e.type === 'sucked') {
        K.sfx('suck'); shake = 1; if (navigator.vibrate) navigator.vibrate(90);
        for (var i = 0; i < 9 && stuck.length; i++) stuck.splice(Math.floor(Math.random() * stuck.length), 1);
        fx.burst(st.w / 2, st.h / 2, 26, ['#d9d2ec', '#a79fc4', '#7c739f'], 330, 9);
        fx.say('−20%', st.w / 2, st.h / 2 - 50, 30, '#ff8a7a');
      } else if (e.type === 'swallow') {
        K.sfx('gulp'); shake = 0.8; freeze = 0.22; if (navigator.vibrate) navigator.vibrate([40, 40, 90]);
        fx.burst(st.w / 2, st.h / 2, 44, ['#ffd34d', '#ff6f91', '#6ee0c4', '#fff'], 420, 9);
        toast('You ate the ' + e.name + '!' + (e.last ? '' : '\n+25 seconds'));
      } else if (e.type === 'over') over();
    });
  }
  function toast(t) { var e = $('toast'); e.textContent = t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); }

  // ---------- one frame ----------
  function step(dt) {
    clock += dt;
    if (freeze > 0) { freeze -= dt; return; }
    if (screen === 'play') FairPlay.even(dt, function (p) { R.step(run, p, stick.x, stick.y); });
    else if (screen === 'title') { var b = R.bot(run, 1.4); R.step(run, dt, b[0] * 0.55, b[1] * 0.55); if (run.over || run.stage > 0) begin(true); run.time = 60; }
    else return;
    roll(dt); take(screen === 'title');
    zoom += (perR() / run.r - zoom) * Math.min(1, dt * 2.6);
    mouth = Math.max(0, mouth - dt); shake = Math.max(0, shake - dt * 2.5); fade = Math.max(0, fade - dt * 1.3);
    lean += (Math.max(-1, Math.min(1, run.vx / (6 * run.r))) - lean) * Math.min(1, dt * 8);
    if (screen === 'play' && run.time < 10 && Math.ceil(run.time) !== warned) { warned = Math.ceil(run.time); K.sfx('tick'); }
  }
  function tiles(n, alpha) {
    var c = st.ctx, from = n ? R.STAGES[n - 1].size : R.START_R, size = from * 24 * zoom, cv = floor(n);
    if (size < 60) return;
    var x0 = st.w / 2 - run.x * zoom, y0 = middle() - run.y * zoom;
    x0 = ((x0 % size) + size) % size - size; y0 = ((y0 % size) + size) % size - size;
    c.globalAlpha = alpha;
    for (var x = x0; x < st.w; x += size) for (var y = y0; y < st.h; y += size) c.drawImage(cv, x, y, size + 0.6, size + 0.6);
    c.globalAlpha = 1;
  }
  function draw(dt) {
    var c = st.ctx, cx = st.w / 2, cy = middle(), i, o, x, y, s;
    st.home();
    tiles(run.stage, 1); if (fade > 0) tiles(oldFloor, fade);
    if (shake > 0 && !K.calm) c.translate(Math.sin(clock * 71) * shake * 9, Math.cos(clock * 83) * shake * 9);
    var list = run.items, on = [];
    for (i = 0; i < list.length; i++) {
      o = list[i]; x = cx + (o.x - run.x) * zoom; y = cy + (o.y - run.y) * zoom; s = o.r * zoom;
      if (x < -s * 1.3 || x > st.w + s * 1.3 || y < -s * 1.3 || y > st.h + s * 1.3 || s < 1.5) continue;
      if (!o.look) {
        var v = VARIANT[o.kind], name = v ? v[Math.floor(Math.random() * v.length)] : o.kind;
        o.look = A.item(name); o.under = A.under(name); o.turn = A.upright[o.kind] ? 0 : o.a;
      }
      if (s > 5) K.put(c, o.under, x + s * 0.13, y + s * 0.17, s, o.sp ? o.a : o.turn);
      on.push(o);
    }
    on.sort(function (a, b) { return a.r - b.r; });          // big things stand over small ones
    for (i = 0; i < on.length; i++) {
      o = on[i]; s = o.r * zoom * (0.4 + 0.6 * o.born);
      K.put(c, o.look, cx + (o.x - run.x) * zoom, cy + (o.y - run.y) * zoom, s, o.sp ? o.a : o.turn);
    }
    var h = run.hunter, hx = cx + (h.x - run.x) * zoom, hy = cy + (h.y - run.y) * zoom, hs = h.r * zoom;
    var seen = hx > -hs && hx < st.w + hs && hy > -hs && hy < st.h + hs;
    if (seen && h.mode !== 'wait') cleaner(c, h, hx, hy, hs);
    bunny(c, cx, cy);
    if (!seen && h.mode !== 'wait' && screen === 'play') pointer(c, h, hx, hy);
    fx.draw(c, freeze > 0 ? 0 : dt);
    st.home();
    if (screen === 'play') { stick.draw(c); hud(); }
  }
  function cleaner(c, h, x, y, s) {
    if (h.mode === 'aim') {                 // where it is about to rush
      c.fillStyle = 'rgba(232,41,28,' + (0.25 + 0.2 * Math.sin(clock * 30)) + ')'; c.save(); c.translate(x, y); c.rotate(Math.atan2(h.dy, h.dx));
      c.beginPath(); c.moveTo(0, -s * 0.8); c.lineTo(s + run.r * zoom * 9, -s * 0.8); c.lineTo(s + run.r * zoom * 11, 0); c.lineTo(s + run.r * zoom * 9, s * 0.8); c.lineTo(0, s * 0.8); c.fill(); c.restore();
      x += Math.sin(clock * 90) * 2;
    }
    K.put(c, A.shadow(), x + s * 0.12, y + s * 0.22, s * 1.05);
    K.put(c, A.hunter(h.kind), x, y, s, h.kind === 'ufo' ? clock * 0.8 : h.a);
    var fxx = h.kind === 'ufo' || h.kind === 'robot' ? 0 : Math.cos(h.a) * s * 0.42, fy = h.kind === 'ufo' || h.kind === 'robot' ? 0 : Math.sin(h.a) * s * 0.42;
    K.put(c, A.look(h.flee ? 'flee' : h.mode === 'aim' || h.mode === 'rush' ? 'aim' : 'come'), x + fxx, y + fy, s * (h.kind === 'robot' || h.kind === 'ufo' ? 1.1 : 0.75), h.flee ? Math.sin(clock * 24) * 0.12 : 0);
    if (h.mode === 'rest') K.label(c, '💤', x, y - s * 0.9, 24, '#fff');
  }
  function bunny(c, x, y) {
    var s = run.r * zoom, i, p, back = [], front = [], bob = Math.sin(clock * 9) * 0.03 * Math.min(1, Math.hypot(run.vx, run.vy) / run.r);
    if (run.safe > 0 && Math.floor(clock * 14) % 2) c.globalAlpha = 0.55;
    K.put(c, A.shadow(), x + s * 0.1, y + s * 0.25, s * 1.12);
    for (i = stuck.length - 1; i >= 0; i--) { p = stuck[i]; if (p.r < run.r * 0.09) { stuck.splice(i, 1); continue; } (p.z < 0.1 ? back : front).push(p); }
    back.sort(byZ); front.sort(byZ);
    K.put(c, A.ears(), x - lean * s * 0.12, y + bob * s, s, -lean * 0.25);
    back.forEach(function (q) { bit(c, q, x, y, s); });
    K.put(c, A.fluff(), x, y, s, run.x / run.r * 0.25);
    front.forEach(function (q) { bit(c, q, x, y, s); });
    K.put(c, A.face(run.safe > 1.4 ? 'ouch' : mouth > 0 ? 'eat' : 'smile'), x + stick.x * s * 0.16 + (screen === 'title' ? lean * s * 0.2 : 0), y + stick.y * s * 0.16 + bob * s, s * 0.98);
    c.globalAlpha = 1;
  }
  function byZ(a, b) { return a.z - b.z; }
  function bit(c, p, x, y, s) {
    if (p.z < -0.75) return;
    var k = Math.min(0.55, p.r / run.r) * s, sp = p.kind[0] === 'H' ? A.hunter(p.kind.slice(1)) : A.item(p.kind);
    K.put(c, sp, x + p.x * s * 1.0, y + p.y * s * 1.0, k, p.a);
  }
  function pointer(c, h, hx, hy) {          // at the edge: where the cleaner is
    var a = Math.atan2(hy - st.h / 2, hx - st.w / 2), m = 34, k = Math.min((st.w / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (st.h / 2 - m - 40) / Math.abs(Math.sin(a) || 1e-6));
    var x = st.w / 2 + Math.cos(a) * k, y = st.h / 2 + Math.sin(a) * k, pulse = 1 + Math.sin(clock * 7) * 0.08;
    c.fillStyle = h.flee ? '#37b46d' : '#d3392c'; c.beginPath(); c.arc(x, y, 24 * pulse, 0, T); c.fill();
    c.beginPath(); c.moveTo(x + Math.cos(a) * 36, y + Math.sin(a) * 36); c.lineTo(x + Math.cos(a + 0.5) * 24, y + Math.sin(a + 0.5) * 24); c.lineTo(x + Math.cos(a - 0.5) * 24, y + Math.sin(a - 0.5) * 24); c.fill();
    K.put(c, A.hunter(h.kind), x, y, 17, 0);
  }
  function hud() {
    K.text($('size'), '📏 ' + R.size(run.r));
    K.text($('score'), run.score.toLocaleString('en') + (R.mult(run) > 1 ? '  ×' + R.mult(run) : ''));
    K.text($('time'), Math.ceil(run.time) + ' s'); $('time').classList.toggle('hot', run.time < 10);
    var goal = R.STAGES[run.stage], from = run.stage ? R.STAGES[run.stage - 1].size : R.START_R, k = Math.max(0, Math.min(1, Math.log(run.r * R.BITE / from) / Math.log(goal.size / from)));
    var w = Math.round(k * 100); if ($('grow').pkW !== w) { $('grow').pkW = w; $('grow').style.transform = 'scaleX(' + w / 100 + ')'; }
    if ($('goal').pkKind !== goal.hunter) { $('goal').pkKind = goal.hunter; icon($('goal'), A.hunter(goal.hunter), 0.36); K.text($('place'), goal.name); }
  }
  function icon(cv, sprite, k) { var c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); K.put(c, sprite, cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * k); }

  // ---------- screens ----------
  function start() {
    K.audio(); stick.reset(); begin(false); screen = 'play'; show('play');
    toast('Eat the small stuff!');
  }
  function over() {
    screen = 'end'; K.sfx('end');
    var better = save.add(run.score);
    $('endTitle').textContent = run.won ? 'You ate everything!' : 'Time to clean up!';
    $('endSize').textContent = 'You grew to ' + R.size(run.biggest) + ' wide and ate ' + run.eaten + ' things.';
    $('endScore').textContent = run.score.toLocaleString('en');
    $('endBest').textContent = better ? '🎉 New best!' : 'Best ' + save.get().toLocaleString('en');
    $('endCompare').textContent = '';
    setTimeout(function () {
      show('end');
      if (window.Leaderboard) { Leaderboard.poll(); Leaderboard.compare($('endCompare'), 'best'); }
      if (window.Mailbox) Mailbox.finished();
    }, run.won ? 1500 : 500);
  }
  function home() { screen = 'title'; begin(true); show('title'); titleBest(); }
  function titleBest() { $('titleBest').textContent = save.get() ? '🏅 Best ' + save.get().toLocaleString('en') : ''; }
  $('playBtn').addEventListener('click', start);
  $('againBtn').addEventListener('click', start);
  $('homeBtn').addEventListener('click', home);
  K.mute($('muteBtn'));
  document.addEventListener('visibilitychange', function () { if (document.hidden) loop.stop(); else loop.start(); });

  st.onfit = function () { if (run) run.view = view(); };
  var loop = K.loop(st, step, draw);
  st.fit(); begin(true); titleBest();
  // the three title pictures
  function pic(id, fn) { var cv = $(id), c = cv.getContext('2d'); c.scale(2, 2); fn(c); }
  pic('pic1', function (c) { K.put(c, A.item('coin'), 16, 42, 11); K.put(c, A.item('sock'), 68, 38, 15, 0.4); mini(c, 40, 36, 15); });
  pic('pic2', function (c) { mini(c, 18, 44, 8); K.put(c, A.hunter('robot'), 56, 30, 25); K.put(c, A.look('come'), 56, 30, 26); });
  pic('pic3', function (c) { K.put(c, A.hunter('robot'), 66, 44, 13); K.put(c, A.look('flee'), 66, 44, 15); mini(c, 30, 36, 24, 'eat'); });
  function mini(c, x, y, s, mood) { K.put(c, A.ears(), x, y, s); K.put(c, A.fluff(), x, y, s); K.put(c, A.face(mood || 'smile'), x, y, s); }
  // Paint every picture before the first round, a few at a time, so nothing stops for it later.
  var todo = A.kinds.slice();
  (function warm() { for (var i = 0; i < 4 && todo.length; i++) A.under(todo.pop()); if (todo.length) setTimeout(warm, 30); else [1, 2, 3, 4].forEach(function (n) { setTimeout(function () { floor(n); A.hunter(R.STAGES[n].hunter); }, n * 60); }); })();
  loop.start();
  window.__game = { run: function () { return run; }, start: start, screen: function () { return screen; }, stick: stick, bot: function () { return R.bot(run); }, stage: st };
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return screen === 'play' ? run.score : null; };
})();
