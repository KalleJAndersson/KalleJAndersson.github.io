/* Gnome Advantage: screens, kicking and what moves. Rules in rules.js, looks in draw.js, the frame in shared/levelkit.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw, LEVELS = window.LEVELS;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), v = null, dirty = true, land = 0;
  var g = null, round = null, held = false, stage = null, s = null, clock = 0, secs = 0, left = 0, swipe = null, after = 0, ended = 0, idle = 0, home = 0, enter = 0, spin = 0, kicks = 0;
  var puffs = [], trail = [], words = [], fly = null, ring = 0, net = null, lastPath = null;

  K.sounds({
    kick: [['triangle', 190, 70, 0.12, 0.4], ['square', 420, 160, 0.04, 0.06]], goal: [['triangle', 523, 523, 0.1, 0.2], ['triangle', 659, 659, 0.1, 0.2, 0.09], ['triangle', 784, 784, 0.25, 0.2, 0.18]], bell: [['sine', 1568, 1560, 0.5, 0.18], ['sine', 2350, 2340, 0.4, 0.1, 0.02], ['sine', 1568, 1560, 0.4, 0.12, 0.2]],
    gnome: [['triangle', 330, 120, 0.12, 0.26], ['sine', 700, 980, 0.12, 0.12, 0.1]], woof: [['sawtooth', 260, 130, 0.1, 0.12], ['sawtooth', 300, 140, 0.12, 0.12, 0.16]], yap: [['sawtooth', 620, 420, 0.08, 0.08], ['sawtooth', 680, 430, 0.08, 0.08, 0.13]], post: [['square', 980, 940, 0.2, 0.08], ['triangle', 490, 480, 0.3, 0.2]],
    wide: [['sine', 520, 240, 0.35, 0.12]], heart: [['sine', 784, 1175, 0.2, 0.16, 0.3]], win: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]], lose: [['triangle', 330, 311, 0.25, 0.18], ['triangle', 262, 196, 0.6, 0.18, 0.24]]
  });
  function picture(w, h, draw) { var cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; cv.style.width = w + 'px'; var c = cv.getContext('2d'); c.scale(2, 2); draw(c); return cv; }
  function arrow(c, x, y) { c.fillStyle = '#e8443c'; c.font = '900 30px system-ui'; c.textAlign = 'center'; c.fillText('↔', x, y); }
  var TWISTS = {
    2: function () { return { pic: picture(170, 104, function (c) { D.stand(c, D.dog('sit'), 85, 100, 0.55); D.bell(c, 24, 50, 74, 0.2); D.bell(c, 146, 50, 74, -0.2); }), text: 'Ring the cowbell in the goal and you win back a heart.' }; },
    4: function () { return { pic: picture(170, 104, function (c) { D.stand(c, D.dog('run1'), 60, 100, 0.55); D.ball(c, 146, 60, 14, 1); c.setLineDash([3, 6]); c.strokeStyle = '#2f9e6e'; c.lineWidth = 4; c.beginPath(); c.moveTo(120, 100); c.quadraticCurveTo(96, 30, 136, 56); c.stroke(); }), text: 'The dog runs the way the ball starts out. Bend it to fool him! He also remembers where you shot last.' }; },
    7: function () { return { pic: picture(80, 130, function (c) { D.stand(c, D.gnome('t', 2, 0), 40, 128, 0.52); }), text: 'Tall hats! Going round is easier than going over.' }; },
    13: function () { return { pic: picture(90, 110, function (c) { D.stand(c, D.gnome('j', 0, 3), 45, 96, 0.56); c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(45, 106, 22, 4, 0, 0, 7); c.fill(); }), text: 'These ones jump. A low ball goes right under them.' }; },
    19: function () { return { pic: picture(150, 110, function (c) { D.stand(c, D.gnome('s', 1, 0), 50, 84, 0.55); D.stand(c, D.gnome('s', 3, 0), 98, 84, 0.55); arrow(c, 75, 108); }), text: 'Now the wall is marching. Wait for a gap.' }; },
    25: function () { return { pic: picture(130, 100, function (c) { D.stand(c, D.dog('sit', true), 65, 98, 0.52); }), text: 'The puppy wants to help too. She only reaches the low ones.' }; }
  };
  var kit = window.LevelKit.create({
    levels: 30, extra: 6, gate: 63, word: 'Match', zones: ['The front lawn', 'Tall hats', 'Spring in their step', 'The autumn march', 'Puppy by moonlight'], dailyLabel: 'Match of the day', hud: '<span id="hearts"></span>',
    twist: function (n) { return TWISTS[n] && TWISTS[n](); },
    badges: [
      { id: 'first', icon: '⚽', name: 'The first match', test: function (r) { return r.won; } },
      { id: 'bend', icon: '🍌', name: 'Three curled goals in one match', test: function (r) { return r.bent >= 3; } },
      { id: 'bells', icon: '🔔', name: 'Rang the bell three times in one match', test: function (r) { return r.bells >= 3; } },
      { id: 'five', icon: '🔥', name: 'Five goals in a row', test: function (r) { return r.row >= 5; } },
      { id: 'perfect', icon: '💖', name: 'Ten matches with three stars', test: function (r, k) { return k.perfect() >= 10; } },
      { id: 'night', icon: '🌙', name: 'Playing by moonlight', test: function (r, k) { return k.starsOf(25) > 0; } },
      { id: 'all', icon: '🏆', name: 'Champion of the garden', test: function (r, k) { return k.won() >= 30; } },
      { id: 'daily', icon: '📅', name: 'Five matches of the day', test: function (r, k) { return k.save.dailies >= 5; } }
    ],
    home: function () { g = null; round = null; land = Math.min(4, Math.floor((Math.min(30, kit ? kit.next() : 1) - 1) / 6)); puffs = []; trail = []; words = []; fly = null; lastPath = swipe = null; stage = { b: 0, v: 2.4, g: [['s', -1.72, 9, 0], ['t', -0.86, 9, 0], ['j', 0, 9, 0], ['s', 0.86, 9, 0], ['t', 1.72, 9, 0]], c: [2.8, 2] }; s = null; after = 0; home = 0; clock = 0; fit(); },
    start: function (r, wait) {
      round = r; held = wait; land = r.daily ? r.seed % 5 : r.extra ? r.n % 5 : Math.floor((r.n - 1) / 6);
      g = R.create(r.daily ? R.daily(LEVELS, r.seed) : LEVELS[r.n - 1]);
      puffs = []; words = []; secs = ended = 0; home = 0; kicks = 0; next(); enter = 0; fit(); hud();
    }
  });
  function hud() { K.text($('hearts'), '❤️❤️❤️'.slice(0, 2 * g.hearts) + '🤍🤍🤍'.slice(0, 2 * (3 - g.hearts))); kit.info((round.daily ? '📅 ' + g.points + ' · ' : '') + '⚽ ' + Math.min(g.at, g.stages.length) + ' / ' + g.stages.length); }
  function next() { stage = R.stage(g); s = null; clock = 0; again(); enter = K.calm ? 0 : 0.5; }
  function again() { s = null; swipe = lastPath = null; after = 0; trail = []; fly = null; net = null; ring = 0; idle = 0; }
  function fit() { v = D.view(st.w, st.h); if (!g && $('playBtn')) { var b = $('playBtn').getBoundingClientRect().top; if (b > 200) v = Object.assign(D.view(st.w, b * 1.12), { h: st.h }); } dirty = true; }
  st.onfit = function () { K.dropPics(); fit(); };

  // ---------- kicking: draw the way from the ball to the goal ----------
  var cv = $('stage'), pid = null;
  function start() { return D.spot(v, stage.b, R.BALL, 0); }
  cv.addEventListener('pointerdown', function (e) {
    if (!g || held || g.over || kit.busy() || s || enter > 0 || pid !== null || e.clientY < v.goalY + 10) return;
    pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) { /* already gone */ }
    var b = start(); swipe = { pts: [b.x, b.y], ox: b.x - e.clientX, oy: b.y - e.clientY, kick: null };
  });
  cv.addEventListener('pointermove', function (e) {
    if (e.pointerId !== pid || !swipe) return;
    var p = swipe.pts, n = p.length, b = start(), up = Math.min(1, Math.max(0, (b.y - e.clientY - swipe.oy) / (b.y - v.goalY)));
    // the line starts in the ball and meets the finger on the way up
    var x = e.clientX + swipe.ox * (1 - up), y = e.clientY + swipe.oy * (1 - up);
    if (Math.hypot(x - p[n - 2], y - p[n - 1]) > 3) { p.push(x, y); swipe.kick = read(p); }
  });
  // From a drawn line to a kick: its end is the aim, its belly is the bend.
  function read(p) {
    var n = p.length, x0 = p[0], y0 = p[1], x1 = p[n - 2], y1 = p[n - 1], dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), far = 0, i;
    if (y0 - y1 < (y0 - v.goalY) * 0.22) return null;
    for (i = 2; i < n - 2; i += 2) { var k = (p[i + 1] - y0) / dy, off = p[i] - (x0 + dx * Math.max(0, Math.min(1, k))); if (Math.abs(off) > Math.abs(far)) far = off; }
    if (Math.abs(far) < len * 0.025) far = 0;
    if (y1 > v.goalY - v.goalS * 0.15) { var e = (y0 - v.goalY) / (y0 - y1); x1 = x0 + dx * e; y1 = v.goalY - v.goalS * 0.3; }      // a short line rolls on along the grass
    var a = D.aimAt(v, x1, y1);
    return { x: R.clamp(a.x, -6, 6), y: R.clamp(a.y, 0.25, 4), bend: R.clamp(far / D.spot(v, 0, 0, R.DEEP / 2).s * 1.15, -R.BEND, R.BEND) };
  }
  function up(e) {
    if (e.pointerId !== pid) return;
    pid = null; var q = swipe; swipe = null;
    if (!q || !q.kick || e.type !== 'pointerup' || !g || s) { idle = 0; return; }
    shoot(q.kick); lastPath = { pts: q.pts, a: 1 };
  }
  function shoot(k) { s = R.start(stage, k, g ? g.home : 0); home = s.dog; trail = []; kicks++; K.sfx('kick'); K.buzz(15); var b = start(); K.burst(puffs, b.x, b.y + b.s * 0.2, 8, [D.LANDS[land].grass[1], '#fff'], 160, 4, 400); }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  // ---------- what happened ----------
  function word(t, x, y, color, size) { words.push({ t: t, x: x, y: y, a: 0, color: color || '#fff', size: size || 34 }); }
  function over() {
    var p = D.spot(v, s.p.x, s.p.y, s.p.z), d = s.done, r;
    if (!g) { after = 1.6; if (d === 'goal') net = { x: p.x, y: p.y, t: 0 }; else fly = { x: p.x, y: p.y, vx: 90, vy: -300, r: R.BALL * p.s * 1.25, t: 0 }; return; }
    r = R.count(g, s);
    if (d === 'goal') {
      net = { x: p.x, y: p.y, t: 0 }; K.burst(puffs, p.x, p.y, s.bell ? 34 : 22, ['#ffcf4a', '#ff4f5e', '#5fcdf3', '#fff', '#a98be8'], 260, 5, 380);
      if (s.bell) { ring = 1.2; K.sfx('bell'); word(r.back ? 'Ding! ❤️' : 'Ding!', p.x, p.y - 40, '#ffe28a', 40); if (r.back) K.sfx('heart'); }
      else word(s.top ? 'Top corner!' : Math.abs(s.k.bend) > 1.2 ? 'What a curl!' : g.row > 2 ? g.row + ' in a row!' : 'Goal!', v.cx, v.goalY - v.goalS * 3.4, '#fff', 40);
      K.sfx('goal', 1 + Math.min(5, g.row) * 0.05); K.buzz([15, 30, 40]);
    } else {
      fly = { x: p.x, y: p.y, vx: (s.k.x > 0 ? 1 : -1) * (d === 'wide' ? 30 : 60 + Math.random() * 90), vy: d === 'wide' ? -60 : -260, r: R.BALL * p.s * 1.25, t: 0, far: d === 'wide' };
      K.sfx(d === 'gnome' ? 'gnome' : d === 'dog' ? 'woof' : d === 'pup' ? 'yap' : d === 'post' ? 'post' : 'wide'); K.buzz(d === 'wide' ? 20 : 45);
      K.burst(puffs, p.x, p.y, d === 'wide' ? 0 : 9, ['#fff', '#ffe28a'], 170, 4, 200);
      word(d === 'gnome' ? 'Bonk!' : d === 'dog' ? 'Good boy!' : d === 'pup' ? 'Good girl!' : d === 'post' ? 'Off the post!' : s.p.y > R.BAR ? 'Over!' : 'Wide!', d === 'gnome' ? p.x : v.cx, d === 'gnome' ? p.y - 60 : v.goalY - v.goalS * 3.4, '#ffd9c9', 34);
    }
    hud(); after = 1.15; if (g.over) { after = 0; ended = g.won ? 1.6 : 1.3; K.sfx(g.won ? 'win' : 'lose'); }
  }
  function finish() {
    var h = g.hearts;
    kit.finish({ won: g.won, stars: h, secs: secs, points: g.points, row: g.bestRow, bells: g.bells, bent: g.bent,
      pic: picture(170, 96, function (c) { var q = g.won ? 3 : 0; D.stand(c, D.gnome('s', 0, q), 34, 94, 0.5); D.stand(c, D.gnome('s', 1, q), 136, 94, 0.5); D.stand(c, D.dog(g.won ? 'sad' : 'glad'), 85, 95, 0.46); }),
      title: g.won ? h === 3 ? 'Even the gnomes cheer!' : 'You win!' : 'The dog wins this one',
      quip: g.won ? (round.daily ? g.points + ' points. ' : '') + (h === 3 ? g.stages.length + ' goals. The dog wants a rematch.' : 'Each miss costs a heart. The cowbell wins it back.') : g.at + ' of ' + g.stages.length + ' goals. He waits where you shot last, so try the other side.' });
  }

  // ---------- every frame ----------
  function frame(dt, time) {
    var run = !held && !(g && kit.busy() && !g.over);
    if (run && !ended) {
      if (g && !g.over) secs += dt;
      left += dt;
      while (left >= R.STEP) { left -= R.STEP; clock += R.STEP; if (s && !s.done) { R.step(stage, s, clock); if (s.done) over(); } }
      if (s && !s.done) { home = s.dog; spin += dt * 13; var p = D.spot(v, s.p.x, s.p.y, s.p.z); trail.push(p.x, p.y, R.BALL * p.s); if (trail.length > 66) trail.splice(0, 3); } else if (trail.length) trail.splice(0, 3);
    }
    if (!s && g) home += (g.home - home) * Math.min(1, dt * 5);
    if (after > 0) { after -= dt; if (after <= 0) { if (!g || s.done !== 'goal') again(); else next(); } }
    if (ended > 0) { ended -= dt; if (ended <= 0) { ended = 0; finish(); } }
    if (!g) play(dt);
    if (enter > 0) enter = Math.max(0, enter - dt); if (ring > 0) ring -= dt; idle += dt;
    draw(dt, time);
  }
  var DEMO = [{ x: 2.8, y: 2, bend: 2.7 }, { x: -2.9, y: 0.6, bend: -2.8 }, { x: 0.3, y: 1, bend: 0.4 }], turn = 0;
  function play() { if (!s && idle > 1.3) { shoot(DEMO[turn++ % DEMO.length]); idle = 0; } }

  function shadow(c, p, w) { K.oval(c, p.x, p.y, w * p.s, w * p.s * 0.26, 'rgba(20,50,30,.24)'); }
  function drawKeeper(c, time) {
    var y = 0, pose = 'sit', x = home, flip = 1, rot = 0, p, d = s && s.done, close = s && !d && s.u > 0.8;
    if (stage.p) { var q = R.pupAt(stage, clock), a = D.spot(v, q, 0, R.DOG_Z + 0.2); shadow(c, a, 0.55); D.stand(c, D.dog(d === 'pup' ? 'glad' : Math.sin(clock * 12) > 0 ? 'run0' : 'run1', true), a.x, a.y - (d === 'pup' ? Math.abs(Math.sin(time * 9)) * 8 : 0), a.s / 100 * 0.72); }
    if (s && !d) { var to = s.k.x - x; pose = Math.sin(s.u * 40) > 0 ? 'run0' : 'run1'; if (close) { pose = 'leap'; flip = to < 0 ? -1 : 1; y = Math.max(0, Math.min(1.1, s.k.y - 0.8)) * (s.u - 0.8) * 5; rot = -Math.min(0.5, y * 0.5) * flip; } }
    else if (d === 'dog') { pose = 'glad'; y = Math.abs(Math.sin(time * 8)) * 0.3; } else if (d === 'goal') pose = 'sad'; else if (d) pose = 'glad';
    p = D.spot(v, x, 0, R.DOG_Z); shadow(c, p, 0.8); var lift = Math.sin(time * 5) * 0.015;
    D.stand(c, D.dog(pose), p.x, p.y - y * p.s, p.s / 100 * (1 + (pose === 'sit' ? lift : 0)), rot, flip);
  }
  function drawGnomes(c, time) {
    var list = stage.g.map(function (q, i) { return { q: q, i: i }; }).sort(function (a, b) { return b.q[2] - a.q[2]; }), slide = enter > 0 ? K.ease(enter / 0.5, 0, 1) : 0;
    list.forEach(function (o) {
      var q = o.q, a = R.gnomeAt(stage, q, clock), p = D.spot(v, a.x + slide * (o.i % 2 ? 9 : -9), 0, a.z), hit = s && s.done === 'gnome' && s.who === o.i, mood = hit ? 2 : s && s.done === 'goal' ? 3 : s && !s.done ? 1 : 0, sway = stage.m || slide ? Math.sin(clock * 9 + time * 6 * (slide ? 1 : 0) + o.i) * 0.06 : 0, y = a.y + (mood === 3 ? Math.abs(Math.sin(time * 9 + o.i)) * 0.2 : 0);
      shadow(c, p, (q[0] === 'w' ? 0.75 : 0.4) * (1 - y * 0.35)); D.stand(c, D.gnome(q[0], o.i + (stage.g.length || 0), mood), p.x, p.y - y * p.s + 2, p.s / 100, sway + (hit ? Math.sin(time * 30) * 0.12 : 0));
    });
  }
  function drawBall(c, time) {
    var p, r;
    if (fly) return;
    if (net) return;
    var q = s ? s.p : { x: stage.b, y: R.BALL, z: 0 }; p = D.spot(v, q.x, q.y, q.z); r = R.BALL * p.s * 1.25; var f = D.spot(v, q.x, 0, q.z); K.oval(c, f.x, f.y, r * (1.1 - Math.min(0.5, q.y * 0.12)), r * 0.34, 'rgba(20,50,30,.28)');
    if (!s && g && !swipe && !kit.busy()) { c.globalAlpha = 0.45 + 0.35 * Math.sin(time * 5); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, r * (1.4 + 0.1 * Math.sin(time * 5)), 0, 7); c.stroke(); c.globalAlpha = 1; }
    D.ball(c, p.x, p.y, r, spin);
  }
  function drawTrail(c) { for (var i = 0; i < trail.length; i += 3) { c.globalAlpha = i / trail.length * 0.55; K.disc(c, trail[i], trail[i + 1], trail[i + 2] * (0.3 + 0.6 * i / trail.length), '#fff'); } c.globalAlpha = 1; }
  function chalk(c, p, a) { if (p.length < 6) return; c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); c.globalAlpha = 1; }
  function draw(dt, time) {
    var c = st.ctx, i, p, z = s && !s.done ? s.p.z : s ? s.p.z : 0;
    if (dirty) { st.still(function (d) { D.backdrop(d, v, land); }); dirty = false; }
    st.paint();
    if (stage.c && g) { p = D.spot(v, stage.c[0], stage.c[1], R.DEEP); var glow = 0.35 + 0.2 * Math.sin(time * 4); c.globalAlpha = glow; K.disc(c, p.x, p.y, p.s * 0.62, '#ffe28a'); c.globalAlpha = 1; D.bell(c, p.x, p.y, p.s * 1.5, ring > 0 ? Math.sin(time * 34) * 0.5 * ring : Math.sin(time * 2) * 0.07, D.spot(v, 0, R.BAR, R.DEEP).y); }
    if (net) { net.t += dt; var r0 = R.BALL * v.goalS * 1.2, fall = Math.min(v.goalY - 6, net.y + net.t * net.t * 420); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.5; if (net.t < 0.5) for (i = 1; i < 4; i++) { c.globalAlpha = 1 - net.t * 2; c.beginPath(); c.arc(net.x, net.y, r0 + i * 9 + net.t * 40, 0, 7); c.stroke(); } c.globalAlpha = 1; D.ball(c, net.x, fall, r0, spin); }
    var wallZ = Math.min.apply(null, stage.g.map(function (q) { return q[2]; }).concat(99)), past = s && z > wallZ + 0.1 && !fly;
    drawKeeper(c, time);
    if (past) { drawTrail(c); drawBall(c, time); }
    drawGnomes(c, time);
    if (swipe) { chalk(c, swipe.pts, 0.35); if (swipe.kick) preview(c, swipe.kick); }
    if (lastPath) { lastPath.a -= dt * 2; if (lastPath.a <= 0) lastPath = null; else chalk(c, lastPath.pts, lastPath.a * 0.35); }
    if (!past) { drawTrail(c); drawBall(c, time); }
    if (fly) { fly.t += dt; fly.vy += (fly.far ? 120 : 900) * dt; fly.x += fly.vx * dt; fly.y += fly.vy * dt; fly.r *= fly.far ? 1 - dt * 0.8 : 1 + dt * 0.4; if (fly.y < st.h + 60 && !(fly.far && fly.t > 0.7)) D.ball(c, fly.x, fly.y, fly.r, fly.t * 9); }
    K.puffs(c, puffs, dt); drawWords(c, dt);
    if (g && !held && !kit.busy()) help(c);
  }
  // The dots show the way as far as the wall.
  function preview(c, k) { for (var i = 1; i <= 13; i++) { var q = R.at(stage, k, i * 0.042), p = D.spot(v, q.x, q.y, q.z); c.globalAlpha = 1 - i * 0.055; K.disc(c, p.x, p.y, p.s * 0.075, '#fff'); } c.globalAlpha = 1; }
  function drawWords(c, dt) {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (var i = words.length - 1; i >= 0; i--) { var w = words[i]; w.a += dt; if (w.a > 1.2) { words.splice(i, 1); continue; } var k = Math.min(1, w.a * 7); c.font = '900 ' + Math.round(w.size * (0.6 + 0.4 * k)) + 'px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; var half = c.measureText(w.t).width / 2 + 8, x = Math.max(half, Math.min(st.w - half, w.x)), y = Math.max(84, w.y - w.a * 22); c.globalAlpha = Math.min(1, (1.2 - w.a) * 3); c.lineWidth = 8; c.lineJoin = 'round'; c.strokeStyle = 'rgba(30,40,40,.85)'; c.strokeText(w.t, x, y); c.fillStyle = w.color; c.fillText(w.t, x, y); }
    c.globalAlpha = 1;
  }
  // The hand draws a way to the goal: straight first, round the wall when there is one.
  function help(c) {
    if (round.n > 2 || round.daily || g.over || swipe || s || enter > 0 || idle < (kicks ? 3.5 : 0.7)) return;
    var t = idle % 2.6, k = K.ease(t, 0.45, 1.5), b = start(), side = stage.c[0] > 0 ? 1 : -1, e = D.spot(v, side * 2.5, 1.2, R.DEEP), belly = stage.g.length ? side * v.W * 0.26 : 0, pts = [], i;
    for (i = 0; i <= 20; i++) { var u = i / 20 * k; pts.push(b.x + (e.x - b.x) * u + belly * 4 * u * (1 - u) * 0.6, b.y + (e.y - b.y) * u); }
    var a = Math.min(1, t * 4, (2.6 - t) * 2.5); chalk(c, pts, 0.7 * a); K.hand(c, pts[40], pts[41], 74, t > 0.25 && t < 1.8 ? 1 : 0, a);
  }

  st.fit(); kit.home();
  window.addEventListener('load', function () { setTimeout(fit, 60); });
  K.loop(frame, st).start();
  window.__game = { state: function () { return { g: g, s: s, stage: stage, clock: clock, view: v, secs: secs, home: home }; }, kit: kit, stage: st, shoot: shoot, spot: function (x, y, z) { return D.spot(v, x, y, z); } };
})();
