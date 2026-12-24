/* Hands Full: screens, taps, everything that floats, and the octopus's moods. Rules in rules.js, pictures in things.js and draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw, T = window.Things, LEVELS = window.LEVELS;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), P = {}, g = null, round = null, held = false, dirty = true, zone = 0;
  var secs = 0, view = [], order = [], state = [], pops = [], puffs = [], words = [], bubbles = [], happy = 0, shock = 0, look = [0, 0], ended = 0, idle = 0, born = 0, bestStreak = 0, wake = 0;

  K.sounds({
    pick: [['sine', 380, 620, 0.09, 0.2], ['sine', 900, 1300, 0.05, 0.06, 0.03]], no: [['triangle', 190, 150, 0.1, 0.18]], match: [['triangle', 523, 523, 0.09, 0.2], ['triangle', 659, 659, 0.09, 0.2, 0.07], ['triangle', 784, 784, 0.2, 0.2, 0.14], ['sine', 1568, 2093, 0.25, 0.07, 0.16]],
    drop: [['sine', 620, 160, 0.4, 0.22], ['triangle', 300, 120, 0.4, 0.14, 0.08]], clam: [['triangle', 240, 190, 0.05, 0.1]], awake: [['sine', 440, 880, 0.3, 0.16]],
    win: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]], lose: [['triangle', 330, 311, 0.25, 0.18], ['triangle', 262, 196, 0.6, 0.18, 0.24]]
  });

  function pictures(n, draw) { var cv = document.createElement('canvas'); cv.width = n * 144; cv.height = 156; cv.style.width = Math.min(290, n * 74) + 'px'; var c = cv.getContext('2d'); c.scale(2, 2); draw(c); return cv; }
  function putAt(c, p, i, s) { D.put(c, p, 36 + i * 72, 40, s); }
  var TWISTS = {
    2: function () { return { pic: pictures(4, function (c) { [0, 0, 0].forEach(function (k, i) { putAt(c, D.thing(5, 60), i); }); c.fillStyle = '#ff5a7f'; c.font = '900 34px system-ui'; c.textAlign = 'center'; c.fillText('♥', 252, 52); }), text: 'Seven arms, one thing in each. Three alike set them free. All arms full costs a heart.' }; },
    5: function () { return { pic: pictures(2, function (c) { putAt(c, D.clamBack(66), 0); D.put(c, D.thing(2, 40), 36, 34); putAt(c, D.clam(66, true), 0); putAt(c, D.clam(66, false), 1); }), text: 'Clams open and shut every time you take something.' }; },
    9: function () { return { pic: pictures(1, function (c) { putAt(c, D.crab(68), 0); }), text: 'A crab sits where it likes. It moves on when you take something else.' }; },
    13: function () { return { pic: pictures(2, function (c) { rope(c, 36, 40, 108, 40, 1); putAt(c, D.thing(1, 58), 0); putAt(c, D.thing(3, 58), 1); knot(c, 72, 48); }), text: 'Tied together: take one and you get both.' }; },
    17: function () { return { pic: '😴', text: 'One arm is asleep. Three matches wake it up.' }; },
    25: function () { return { pic: pictures(3, function (c) { putAt(c, D.thing(0, 60, 'dark'), 0); putAt(c, D.thing(5, 60, 'dark'), 1); putAt(c, D.thing(7, 60, 'dark'), 2); }), text: 'It is dark down here. You only see what lies on top.' }; }
  };
  var kit = window.LevelKit.create({
    levels: 30, extra: 6, gate: 63, word: 'Dive', zones: ['The reef', 'The kelp forest', 'The shipwreck', 'Under the ice', 'The deep'], dailyLabel: 'Catch of the day', hud: '<span id="hearts"></span>',
    twist: function (n) { return TWISTS[n] && TWISTS[n](); },
    badges: [
      { id: 'first', icon: '🐚', name: 'Your first clean sea floor', test: function (r) { return r.won; } },
      { id: 'streak', icon: '⚡', name: 'Four matches in quick succession', test: function (r) { return r.streak >= 4; } },
      { id: 'streak8', icon: '🌪️', name: 'Eight matches in quick succession', test: function (r) { return r.streak >= 8; } },
      { id: 'clean', icon: '💖', name: 'Ten dives with every heart left', test: function (r, k) { return k.perfect() >= 10; } },
      { id: 'close', icon: '😅', name: 'Won on the last heart', test: function (r) { return r.won && r.hearts === 1; } },
      { id: 'deep', icon: '🔦', name: 'Down to the deep', test: function (r, k) { return k.starsOf(25) > 0; } },
      { id: 'all', icon: '🔱', name: 'Every dive done', test: function (r, k) { return k.won() >= 30; } },
      { id: 'daily', icon: '📅', name: 'Five catches of the day', test: function (r, k) { return k.save.dailies >= 5; } }
    ],
    home: function () { g = null; dirty = true; puffs = []; words = []; zone = Math.min(4, Math.floor((Math.min(30, kit ? kit.next() : 1) - 1) / 6)); },
    start: function (r, wait) {
      round = r; held = wait;
      g = R.create({ n: r.n, extra: r.extra ? r.n - 30 : 0, daily: !!r.daily, seed: r.daily ? r.seed : LEVELS[r.n - 1] });
      zone = r.daily ? r.seed % 5 : r.extra ? 4 : Math.floor((r.n - 1) / 6);
      g.things.forEach(function (q) { q.x0 = q.x; q.y0 = q.y; });
      secs = 0; pops = []; puffs = []; words = []; happy = shock = ended = idle = born = wake = 0; bestStreak = 0; dirty = true; place();
      view = g.things.map(function (q) { return { x: fx(q), y: -80 - Math.random() * 60, s: 1, r: q.rot + (Math.random() - 0.5) * 2, wait: 0.1 + q.z * (0.5 / g.things.length), shake: 0 }; });
      sort(); hud();
    }
  });
  function hud() { K.text($('hearts'), '❤️❤️❤️'.slice(0, 2 * g.hearts) + '🤍🤍🤍'.slice(0, 2 * (3 - g.hearts))); kit.info((round.daily ? '📅 ' + g.points + ' · ' : '') + g.left + ' left'); }

  // ---------- where everything goes ----------
  function place() {
    var w = st.w, h = st.h, W = Math.min(w, 620), low = Math.max(178, Math.min(270, h * 0.3)), top = 58;
    var b0 = { l: 0, r: R.W, t: 0, b: R.H };       // the pile fills the room there is, whatever its shape
    if (g) { var half = g.size * 0.52, xs = g.things.map(function (q) { return q.x0; }), ys = g.things.map(function (q) { return q.y0; }); b0 = { l: Math.min.apply(null, xs) - half, r: Math.max.apply(null, xs) + half, t: Math.min.apply(null, ys) - half, b: Math.max.apply(null, ys) + half }; }
    var room = h - top - low; P.f = Math.min((W - 8) / (b0.r - b0.l), (room - 4) / (b0.b - b0.t), g ? 104 / g.size : 1.5);
    P.fx = w / 2 - (b0.l + b0.r) / 2 * P.f; P.fy = top + room / 2 - (b0.t + b0.b) / 2 * P.f;
    P.k = Math.min(1.15, low / 235); P.ox = w / 2; P.oy = h - 78 * P.k; P.gap = Math.min((W - 10) / 7, 66); P.hy = h - low + P.gap * 0.42; P.hold = P.gap * 0.92; P.floor = h - low * 0.42;
    if ($('title').classList.contains('show')) {
      var a = $('title').querySelector('h1').getBoundingClientRect().bottom, b = $('playBtn').getBoundingClientRect().top;
      P.tk = Math.min(1.7, Math.max(0.7, (b - a) / 310)); P.tx = w / 2; P.ty = b - 84 * P.tk; P.tgap = Math.min((w - 30) / 7, 70 * P.tk); P.thy = Math.max(a + P.tgap * 0.75, P.ty - 210 * P.tk); P.tfloor = b - 60 * P.tk;
    }
  }
  function fx(q) { return P.fx + q.x * P.f; }
  function fy(q) { return P.fy + q.y * P.f; }
  function handAt(i, title) { var q = i - 3, gap = title ? P.tgap : P.gap; return { x: (title ? P.tx : P.ox) + q * gap, y: (title ? P.thy : P.hy) + q * q * gap * 0.055 }; }
  st.onfit = function () { dirty = true; K.dropPics(); };

  // What lies where, worked out only when something changed: the drawing order and why each thing can or cannot be taken.
  function sort() { order = g.things.filter(function (q) { return !q.gone; }).sort(function (a, b) { return a.z - b.z; }).map(function (q) { return q.id; }); state = g.things.map(function (q) { return R.why(g, q); }); }

  // ---------- taps ----------
  $('stage').addEventListener('pointerdown', function (e) {
    if (!g || held || g.over || kit.busy() || born < 0.35) return;
    var size = g.size * P.f, best = null, d = size * 0.56, top = null;
    g.things.forEach(function (q) {
      if (q.gone) return;
      var r = Math.hypot(fx(q) - e.clientX, fy(q) - e.clientY);
      if (!state[q.id] && r < d) { d = r; best = q; }
      if (r < size * 0.5 && (!top || q.z > top.z)) top = q;
    });
    look = [e.clientX, e.clientY];
    if (!best) { if (top) { view[top.id].shake = 0.3; K.sfx('no'); K.buzz(12); } return; }
    take(best);
  });
  function take(q) {
    var clams = g.things.some(function (r) { return r.clam && !r.gone; }), ev = R.pick(g, q.id); if (!ev) return;
    idle = 0; kit.extra.taps = Math.min(99, (kit.extra.taps || 0) + 1); K.sfx('pick', 0.92 + g.tray.length * 0.04); K.buzz(8);
    if (clams) K.sfx('clam');
    ev.forEach(function (o) {
      if (o.e === 'match') { pops.push({ ids: o.ids, t: -0.2, streak: o.streak }); bestStreak = Math.max(bestStreak, o.streak); }
      if (o.e === 'awake') { wake = 1.2; }
      if (o.e === 'drop') { shock = 1.3; o.ids.forEach(function (id, i) { view[id].wait = 0.35 + i * 0.07; }); setTimeout(function () { if (g) { K.sfx('drop'); kit.toast('Hands full!'); hud(); K.buzz([40, 40, 40]); } }, 300); }
      if (o.e === 'lost') { shock = 9; ended = 1.9; setTimeout(function () { K.sfx('lose'); hud(); }, 250); kit.toast('Hands full!'); }
      if (o.e === 'won') { ended = 1.5; }
    });
    sort(); if (!ev.some(function (o) { return o.e === 'drop' || o.e === 'lost'; })) hud();
  }
  function finish() {
    var won = g.won, h = g.hearts;
    kit.finish({ won: won, stars: h, hearts: h, secs: secs, points: g.points, streak: bestStreak, title: won ? h === 3 ? 'Spotless!' : 'All clear!' : 'Hands full!',
      quip: won ? round.daily ? g.points + ' points with ' + h + (h === 1 ? ' heart' : ' hearts') + ' left.' : h === 3 ? 'Not a thing dropped.' : 'One star for every heart you keep.' : g.left + ' things still down there. Take what you have two of, or what frees the most.' });
  }

  // ---------- drawing ----------
  function rope(c, x0, y0, x1, y1, k) { var mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + 14 * k; c.lineCap = 'round'; [['#7a5526', 7], ['#f0d08c', 4]].forEach(function (s) { c.strokeStyle = s[0]; c.lineWidth = s[1] * k; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); }); }
  function knot(c, x, y) { K.disc(c, x, y, 7, '#7a5526'); K.disc(c, x, y, 5, '#f0d08c'); T.P(c, 'M' + x + ' ' + y + ' l-9 10 M' + x + ' ' + y + ' l9 10', null, '#7a5526', 4); }
  function drawBubbles(c, dt, time, n) {
    while (bubbles.length < n) bubbles.push({ x: Math.random() * st.w, y: Math.random() * st.h, s: 8 + Math.random() * 18, v: 18 + Math.random() * 30, p: Math.random() * 6 });
    bubbles.forEach(function (b) { b.y -= b.v * dt; if (b.y < -20) { b.y = st.h + 20; b.x = Math.random() * st.w; } D.put(c, D.bubble(24), b.x + Math.sin(time + b.p) * 8, b.y, b.s / 24); });
  }
  var JUGGLE = [1, 9, 5, 7, 11, 2, 15];
  function drawTitle(c, dt, time) {
    if (dirty) { place(); st.still(function (b) { D.sea(b, st.w, st.h, zone, P.tfloor); heap(b); }); dirty = false; }
    st.paint(); drawBubbles(c, dt, time, 14);
    var hands = []; for (var i = 0; i < 7; i++) { var h = handAt(i, true); h.y += Math.sin(time * 2.2 + i * 1.3) * 7; hands.push(h); }
    D.octopus(c, { x: P.tx, y: P.ty, k: P.tk, hands: hands, mood: time % 7 > 5.6 ? 'happy' : 'calm', time: time, look: [P.tx + Math.sin(time * 0.7) * 160, P.thy] });
    hands.forEach(function (h, i) { D.put(c, D.thing(JUGGLE[i], P.tgap * 1.02), h.x, h.y - P.tgap * 0.12, 1, Math.sin(time * 1.7 + i) * 0.13); });
  }
  function heap(c) {      // treasure to the left and right on a wide title
    var s = 58 * Math.min(1.2, P.tk), wide = st.w > 700; if (!wide) return;
    [[-1, 3], [-1, 0], [1, 13], [1, 16], [-1, 10], [1, 6], [-1, 8], [1, 19], [-1, 17], [1, 18], [-1, 4], [1, 12]].forEach(function (q, i) { var row = Math.floor(i / 2), x = P.tx + q[0] * (260 + (row % 3) * s * 0.8), y = P.tfloor + s * 0.75 + (row % 3 === 1 ? s * 0.42 : 0) - Math.floor(row / 3) * s * 0.6; D.put(c, D.shadow(s * 1.2), x, y + s * 0.3); D.put(c, D.thing(q[1], s), x, y, 1, (i * 0.7) % 0.8 - 0.4); });
  }
  function drawThing(c, q, v, size, dim) {
    var dark = g.plan.dark, sh = v.shake > 0 ? Math.sin(v.shake * 45) * 5 : 0, x = v.x + sh, y = v.y;
    D.put(c, D.shadow(size * 1.15), x + 2, y + size * 0.1, 1);
    if (q.clam) {
      if (!q.open) { D.put(c, D.clam(size, false, dim), x, y, 1, v.r * 0.4); return; }
      D.put(c, D.clamBack(size, dim), x, y, 1); D.put(c, D.thing(q.kind, size * 0.66, dim ? dark ? 'dark' : 'dim' : ''), x, y - size * 0.1, 1); D.put(c, D.clam(size, true, dim), x, y, 1); return;
    }
    D.put(c, D.thing(q.kind, size * 0.94, dim ? dark ? 'dark' : 'dim' : ''), x, y, v.s, v.r);
  }
  function move(v, x, y, r, s, dt, fast) { if (v.wait > 0) { v.wait -= dt; return; } var m = Math.min(1, dt * (fast || 11)); v.x += (x - v.x) * m; v.y += (y - v.y) * m; v.r += (r - v.r) * m; v.s += (s - v.s) * m; if (v.shake > 0) v.shake -= dt; }
  function frame(c, dt, time) {
    if (dirty) { place(); st.still(function (b) { D.sea(b, st.w, st.h, zone, P.floor); }); dirty = false; }
    if (!held) born += dt;
    if (!held && !g.over && !kit.busy()) secs += dt;
    st.paint(); drawBubbles(c, dt, time, 8);
    var size = g.size * P.f, n = g.tray.length, full = R.room(g), i, q, v, h;
    // the pile
    if (!held) order.forEach(function (id) {
      q = g.things[id]; v = view[id]; move(v, fx(q), fy(q), q.rot, 1, dt, 9);
      drawThing(c, q, v, size, state[id] === 'covered');
      if (q.tie >= 0) { var o = g.things[q.tie], u = view[q.tie]; if (o.z < q.z) { rope(c, v.x, v.y + size * 0.12, u.x, u.y + size * 0.12, P.f); knot(c, (v.x + u.x) / 2, (v.y + u.y) / 2 + size * 0.12 + 7 * P.f); } }
      if (g.crabs.indexOf(id) >= 0) D.put(c, D.crab(size * 0.82), v.x + Math.sin(time * 5) * 1.5, v.y - size * 0.04 + Math.abs(Math.sin(time * 5)) * -2, 1);
    });
    // the octopus and what it holds
    if (happy > 0) happy -= dt; if (shock > 0) shock -= dt; if (wake > 0) wake -= dt;
    var hands = []; for (i = 0; i < 7; i++) { h = handAt(i); h.y += Math.sin(time * 2.2 + i * 1.3) * 3; if (i === 6 && g.asleep) { h.sleep = true; h.y += P.gap * 0.75; } hands.push(h); }
    D.octopus(c, { x: P.ox, y: P.oy, k: P.k, hands: hands, time: time, look: look, mood: shock > 0 ? 'panic' : happy > 0 || (g.over && g.won) ? 'happy' : n >= full - 1 ? 'panic' : n >= full - 2 ? 'worried' : 'calm' });
    if (g.asleep) { c.globalAlpha = 0.6 + Math.sin(time * 3) * 0.4; D.put(c, D.word('z', 20, '#fff'), hands[6].x + 10, hands[6].y - 22 - (time * 12) % 14); c.globalAlpha = 1; D.put(c, D.word(String(g.asleep), 20, '#ffe28a'), hands[6].x - 6, hands[6].y + 4); }
    if (n >= full - 1 && !g.over) for (i = n; i < full; i++) { c.strokeStyle = 'rgba(255,90,90,' + (0.5 + Math.sin(time * 9) * 0.4) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(hands[i].x, hands[i].y - 4, P.gap * 0.44, 0, 7); c.stroke(); }
    g.tray.forEach(function (q, k) { v = view[q.id]; h = hands[k]; if (shock > 5) { v.y += dt * 260; v.r += dt * (k % 2 ? 3 : -3); } else move(v, h.x, h.y - P.gap * 0.1, Math.sin(time * 1.7 + k) * 0.08, P.hold / (size * 0.94), dt, 13); D.put(c, D.thing(q.kind, size * 0.94), v.x, v.y, v.s, v.r); });
    // three alike: up over the head, together, gone
    for (i = pops.length - 1; i >= 0; i--) {
      var p = pops[i]; p.t += dt; var mx = P.ox, my = P.hy - P.gap * 0.95, gone = p.t > 0.34;
      p.ids.forEach(function (id, k) { v = view[id]; v.wait = 0; var near = p.t > 0.16 ? 0.12 : 1; move(v, mx + (k - 1) * P.gap * near, my, 0, P.hold * 1.12 / (size * 0.94), dt, 17); if (!gone) D.put(c, D.thing(g.things[id].kind, size * 0.94), v.x, v.y, v.s, v.r); });
      if (gone) {
        K.burst(puffs, mx, my, 16 + p.streak * 3, ['#fff', '#ffe28a', '#9ff0ff', '#ffb3d1'], 190 + p.streak * 15, 5, 40); K.sfx('match', Math.pow(1.06, Math.min(9, p.streak - 1))); K.buzz(20); happy = 0.9; if (round.daily) hud();
        if (p.streak > 1) words.push({ t: '×' + p.streak, x: mx, y: my - 10, a: 0 });
        if (wake > 0 && wake < 1.2) K.sfx('awake');
        pops.splice(i, 1); if (g.over && g.won && !pops.length) { K.sfx('win'); K.burst(puffs, P.ox, P.oy - 90, 40, ['#fff', '#ffe28a', '#9ff0ff', '#ffb3d1'], 340, 7, 90); }
      }
    }
    K.puffs(c, puffs, dt);
    for (i = words.length - 1; i >= 0; i--) { var w = words[i]; w.a += dt; if (w.a > 0.9) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, (0.9 - w.a) * 3); D.put(c, D.word(w.t, 34, '#ffe28a'), w.x, w.y - w.a * 40, 0.7 + 0.3 * Math.min(1, w.a * 9)); c.globalAlpha = 1; }
    if (!held && !kit.busy()) help(c, dt, time);
    if (ended > 0) { ended -= dt; if (ended <= 0) { finish(); ended = -1; } }
  }
  // The hand that shows a new player what to do.
  function help(c, dt, time) {
    if (round.n !== 1 || (kit.extra.taps || 0) > 8 || g.over || born < 1) return;
    idle += dt; if (idle < 0.7) return;
    var list = R.free(g), count = {}, best = null, score = 0; list.concat(g.tray).forEach(function (q) { count[q.kind] = (count[q.kind] || 0) + 1; });
    list.forEach(function (q) { var s = count[q.kind] + (g.tray.some(function (r) { return r.kind === q.kind; }) ? 10 : 0); if (s > score) { score = s; best = q; } });
    var t = (time * 0.8) % 1; if (best) K.hand(c, fx(best) + 4, fy(best) + 6, 84, t > 0.35 && t < 0.65 ? 1 : 0);
  }
  var loop = K.loop(function (dt, time) { if (g) frame(st.ctx, dt, time); else drawTitle(st.ctx, dt, time); }, st);
  st.fit(); kit.home(); loop.start();
  window.__game = { state: function () { return g; }, at: function (id) { return [fx(g.things[id]), fy(g.things[id])]; }, kit: kit };
})();
