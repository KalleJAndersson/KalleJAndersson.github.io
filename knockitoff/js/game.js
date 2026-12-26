/* Knock It Off! Screens, paws under the fingers, and drawing. Rules in rules.js, looks in draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw, N = R.LEVELS.length;
  var $ = function (id) { return document.getElementById(id); };
  var save = K.levels('knockitoff.v1'), st = K.stage($('stage'));
  save.open = function (n) { return n === 1 || !!save.stars(n) || !!save.stars(n - 1) || (n > 2 && !!save.stars(n - 2)); };   // one hard cat never stops you
  // mode: title (two cats play by themselves) | match | duo; you: which cat you are
  var mode = 'title', level = 1, L = R.LEVELS[0], g = R.newGame(L), minds = [], cats = [5, 0], u = 30, ox = 0, oy = 0, dirty = true;
  var time = 0, acc = 0, puffs = [], drops = [], floor = [], shake = 0, slow = 0, mood = [0, 0], glad = [0, 0], count = 0, ended = 0, away = [0, 0], blink = 0;
  var hops = {}, spin = 0;        // jellies that wobble, how far the turntable has turned
  var help = 0, idle = 0, show = 0;
  try { help = +localStorage.getItem('knockitoff.help') || 0; } catch (e) { /* new player */ }

  K.sounds({
    tap: [['sine', 260, 150, 0.09, 0.3], ['triangle', 900, 500, 0.03, 0.1]], soft: [['sine', 180, 110, 0.08, 0.2]], bump: [['triangle', 420, 240, 0.06, 0.16]], boing: [['sine', 170, 460, 0.18, 0.35], ['sine', 240, 620, 0.14, 0.15, 0.05]], pop: [['square', 900, 120, 0.07, 0.12], ['triangle', 500, 90, 0.1, 0.3]], post: [['triangle', 1300, 1000, 0.12, 0.12]],
    smash: [['square', 1900, 300, 0.12, 0.07], ['triangle', 2600, 900, 0.2, 0.1, 0.04], ['triangle', 1700, 500, 0.3, 0.09, 0.09]], thud: [['sine', 150, 50, 0.25, 0.4]], splash: [['sine', 700, 120, 0.3, 0.25]],
    crack: [['square', 1500, 250, 0.1, 0.07], ['triangle', 2200, 700, 0.18, 0.1, 0.03]], meow: [['triangle', 520, 880, 0.14, 0.2], ['triangle', 880, 470, 0.3, 0.2, 0.13]], hiss: [['sawtooth', 1500, 1900, 0.25, 0.05], ['triangle', 900, 1500, 0.12, 0.2]],
    big: [['triangle', 392, 784, 0.2, 0.2], ['triangle', 587, 1175, 0.25, 0.16, 0.12]], serve: [['sine', 440, 520, 0.06, 0.12]], tick: [['triangle', 620, 620, 0.1, 0.2]], go: [['triangle', 930, 930, 0.25, 0.22]],
    win: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]], lose: [['triangle', 392, 370, 0.2, 0.18], ['triangle', 311, 260, 0.45, 0.18, 0.2]]
  });

  st.onfit = function () {
    var room = Math.max(84, Math.min(150, st.h * 0.15));       // for a cat at each end
    u = Math.min(st.w / (R.W + 0.9), (st.h - room * 2) / R.H); ox = (st.w - R.W * u) / 2; oy = (st.h - R.H * u) / 2; dirty = true; K.dropPics(); warm();
  };
  function X(x) { return ox + x * u; }
  function Y(y) { return oy + y * u; }
  // Draw every picture of this match once now, so none is made in the middle of play.
  function warm() {
    var c = document.createElement('canvas').getContext('2d');
    cats.forEach(function (n) { ['ok', 'glee', 'shock', 'cross'].forEach(function (m) { D.cat(c, n, 0, 0, headSize(), m, [0, 0]); }); D.arm(c, n, 0, 0, 0, 0, u, 0); });
    Object.keys(R.KINDS).forEach(function (k) { D.thing(c, k, 0, 0, R.KINDS[k].r * u, 0); });
    D.cuke(c, 0, 0, u, 0); D.tuna(c, 0, 0, u * 0.7, 0); for (var i = 0; i <= R.GOAL; i++) D.number(c, i, 0, 0, u);
  }
  function headSize() { return Math.min(u * 6.2, Math.max(oy, 84) * 1.75); }

  function begin(m, n) {
    mode = m; level = n; L = m === 'duo' ? R.DUO : R.LEVELS[n - 1]; g = R.newGame(L); cats = m === 'duo' ? [5, 1] : [L.cat === 5 ? 0 : 5, L.cat];
    minds = m === 'duo' ? [] : [R.mind(1, L)]; reset(); warm(); count = 2.4; g.wait = 0;
    if (m === 'match') { K.toast($('toast'), L.name); if (L.tip) { var i = document.createElement('small'); i.textContent = L.tip; $('toast').appendChild(i); $('toast').ktText = null; } }
    $('card').classList.remove('show'); K.show('play'); document.body.classList.remove('done');
  }
  function reset() { puffs = []; drops = []; floor = []; mood = [0, 0]; glad = [0, 0]; shake = slow = ended = acc = idle = show = 0; dirty = true; fingers = {}; keys = {}; }
  function home() {
    mode = 'title'; K.show('title'); $('card').classList.remove('show'); demo(); warm();
    K.grid($('levels'), save, N, function (n) { begin('match', n); });
    Chapters.show($('levels'), { per: 10, names: ['House cats', 'Out and about'], now: save.next(N) });
    K.text($('titleBest'), save.points() ? '★ ' + save.total() + '/' + N * 3 + '   🏅 ' + save.points().toLocaleString('en') : '');
  }
  function demo() { L = R.LEVELS[2]; g = R.newGame({ table: 0, things: ['mug', 'yarn', 'fish', 'plant'] }); g.wait = 0; cats = [5, 1]; minds = [R.mind(0, R.LEVELS[4]), R.mind(1, R.LEVELS[4])]; reset(); count = 0; }

  function finish() {
    var duo = mode === 'duo', won = g.winner === 0, stars = R.stars(g), pts = R.points(level, g);
    $('cardScore').innerHTML = '<b>' + g.score[0] + '</b><i>–</i><b>' + g.score[1] + '</b>';
    if (duo) { card(won ? 'Orange wins!' : 'Blue wins!', 0, '', '↻ Play again', function () { begin('duo', 1); }, '☰ Menu', home); K.sfx('win'); }
    else if (won) {
      var best = save.win(level, stars, pts, g.score[1]);
      card(level === N ? 'Top cat!' : 'You win!', stars, pts + ' points' + (best ? '' : ' · best ' + save.data.pts[level]), level < N ? '▶ Next cat' : '☰ Cats', level < N ? function () { begin('match', level + 1); } : home, '↻ Again', function () { begin('match', level); });
      K.sfx('win'); if (window.Leaderboard) Leaderboard.poll();
    } else { card(L.name + ' wins', 0, '', '↻ Try again', function () { begin('match', level); }, '☰ Cats', home); K.sfx('lose'); }
    if (window.Mailbox) Mailbox.finished();
  }
  function card(title, stars, text, main, onMain, side, onSide) {
    $('cardTitle').textContent = title; $('cardStars').innerHTML = stars ? K.stars(stars) : ''; $('cardText').textContent = text;
    $('mainBtn').textContent = main; $('mainBtn').onclick = onMain; $('sideBtn').textContent = side; $('sideBtn').onclick = onSide;
    $('card').classList.add('show'); document.body.classList.add('done');
  }

  // ---------- fingers: the paw goes where the finger is; with two players each has a half ----------
  var cv = $('stage'), fingers = {}, keys = {};
  function put(side, e) {
    var p = g.paws[side], lift = e.pointerType === 'mouse' ? 0 : 0.55;       // a little ahead of the finger, so it can be seen
    p.tx = (e.clientX - ox) / u; p.ty = (e.clientY - oy) / u + (side ? lift : -lift);
    if (side === 0 && !help && mode === 'match' && g.t > 1) { help = 1; try { localStorage.setItem('knockitoff.help', '1'); } catch (x) { /* private mode */ } }
    idle = show = 0;
  }
  function sideOf(e) { return mode === 'duo' && e.clientY < st.h / 2 ? 1 : 0; }
  cv.addEventListener('pointerdown', function (e) {
    if (mode === 'title') return;
    var s = sideOf(e); fingers[e.pointerId] = s; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ }
    put(s, e);
  });
  cv.addEventListener('pointermove', function (e) {
    if (mode === 'title') return;
    if (e.pointerId in fingers) put(fingers[e.pointerId], e); else if (e.pointerType === 'mouse') put(0, e);
  });
  ['pointerup', 'pointercancel'].forEach(function (t) { cv.addEventListener(t, function (e) { delete fingers[e.pointerId]; }); });
  // Two at one computer: the mouse for one, W A S D or the arrows for the other.
  var KEYS = { w: [0, -1], a: [-1, 0], s: [0, 1], d: [1, 0], ArrowUp: [0, -1], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowRight: [1, 0] };
  window.addEventListener('keydown', function (e) { var k = KEYS[e.key] ? e.key : e.key.toLowerCase(); if (KEYS[k] && mode !== 'title') { keys[k] = 1; e.preventDefault(); } });
  window.addEventListener('keyup', function (e) { delete keys[e.key]; delete keys[e.key.toLowerCase()]; });
  function steer(dt) {
    var side = mode === 'duo' ? 1 : 0, p = g.paws[side], any = 0, dx = 0, dy = 0;
    for (var k in keys) { any = 1; dx += KEYS[k][0]; dy += KEYS[k][1]; }
    if (!any) return;
    p.tx = Math.max(0.6, Math.min(R.W - 0.6, p.tx + dx * 17 * dt)); p.ty = side ? Math.max(0.3, Math.min(R.H / 2, p.ty + dy * 17 * dt)) : Math.min(R.H - 0.3, Math.max(R.H / 2, p.ty + dy * 17 * dt));
  }

  // ---------- every frame ----------
  function events() {
    var quiet = mode === 'title';
    g.events.splice(0).forEach(function (e) {
      var x = X(e.x), y = Y(e.y);
      if (e.type === 'hit') {
        if (!quiet) { K.sfx(e.hard > 0.25 ? 'tap' : 'soft', { mug: 1.2, yarn: 0.7, jar: 1, cookie: 1.5, fish: 0.9, plant: 0.6, balloon: 0.8, ice: 1.8, cake: 0.5, mouse: 1.4 }[e.kind], 0.25 + e.hard * 0.75); if (e.hard > 0.5 && e.side === 0) K.buzz(12); }
        if (e.hard > 0.3) K.burst(puffs, x, y, 3 + e.hard * 7, ['#fff', '#ffe9a8'], u * 7 * e.hard, u * 0.13, 0);
        if (e.hard > 0.6) shake = Math.max(shake, e.hard * 0.45);
      }
      if (e.type === 'bump' && !quiet) K.sfx('bump', 1, e.hard);
      if (e.type === 'post') { if (e.jelly) hops[e.x] = 1; if (!quiet) K.sfx(e.jelly ? 'boing' : 'post', 1, 0.3 + e.hard); }
      if (e.type === 'crack') { if (!quiet) K.sfx('crack'); K.burst(puffs, x, y, 18, ['#d8f3f7', '#fff', '#a9d6de'], u * 9, u * 0.14, 0); shake = 0.5; }
      if (e.type === 'big') { if (!quiet) K.sfx('big'); glad[e.side] = 1.2; K.burst(puffs, x, y, 16, ['#ffd94f', '#fff', '#f0a08c'], u * 7, u * 0.16, 0); }
      if (e.type === 'scared') { if (!quiet) { K.sfx('hiss'); K.buzz(50); } mood[e.side] = 1.4; K.burst(puffs, x, y, 12, ['#fff', '#4fa84c'], u * 6, u * 0.13, 0); }
      if (e.type === 'serve' && !quiet) K.sfx('serve');
      if (e.type === 'fall') {
        var v = Math.max(3, Math.abs(e.vy)), s = e.by ? 1 : -1;
        drops.push({ kind: e.kind, x: x, y: y, vx: e.vx * u * 0.5, vy: s * Math.min(12, v) * u * 0.55, t: 0, a: 0, by: e.by });
        glad[e.by] = 1.5; mood[1 - e.by] = 1.1; slow = e.kind === 'cookie' ? 0 : 0.16;
        if (quiet && g.score[e.by] > 5) g.score = [0, 0];
      }
      if (e.type === 'over') { ended = 1.5; slow = 0.8; K.buzz(120); }
    });
  }
  function crash(d) {
    var wet = d.kind === 'fish', x = Math.max(16, Math.min(st.w - 16, d.x)), y = d.by ? Math.min(st.h - 14, d.y) : Math.max(14, d.y);
    if (mode !== 'title') { K.sfx(wet ? 'splash' : d.kind === 'balloon' ? 'pop' : d.kind === 'cake' ? 'thud' : d.kind === 'yarn' || d.kind === 'cookie' ? 'thud' : 'smash'); K.sfx('meow', d.by ? 0.85 : 1.15, 0.5); K.buzz(35); }
    K.burst(puffs, x, y, 22, { mug: ['#49b3d4', '#e9fbff', '#7a4a30'], yarn: ['#ff9cbf', '#e4558a'], jar: ['#d8f3f7', '#dc9a55'], cookie: ['#dc9a55', '#5a3318'], fish: ['#8fd8f5', '#fff'], plant: ['#d9704a', '#57b85f', '#5b3b2a'], balloon: ['#a566ea', '#d9b8ff'], ice: ['#c4ecfa', '#fff', '#6fb9dc'], cake: ['#ffb3cc', '#fff', '#e2405a'], mouse: ['#a3aec4', '#ffcf4a', '#6a7388'] }[d.kind], u * 9, u * 0.17, u * 10);
    shake = 1; if (d.kind !== 'balloon') floor.push({ kind: d.kind, x: x, y: y, a: d.a }); if (floor.length > 16) floor.shift();
  }
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 3.2); slow = Math.max(0, slow - dt);
    for (var i = 0; i < 2; i++) { mood[i] = Math.max(0, mood[i] - dt); glad[i] = Math.max(0, glad[i] - dt); }
    if (count > 0 && mode !== 'title') { var was = Math.ceil(count / 0.8); count -= dt; var now = Math.ceil(count / 0.8); if (now !== was || was === 3 && count + dt >= 2.4) K.sfx(now > 0 ? 'tick' : 'go'); }
    steer(dt);
    acc += dt * (slow > 0 ? 0.3 : 1);
    var n = 0;
    while (acc >= R.STEP) {
      acc -= R.STEP;
      if (count > 0) { movePaws(); continue; }
      if (n++ % 4 === 0) for (i = 0; i < minds.length; i++) R.think(g, minds[i], 4 * R.STEP);
      R.step(g, R.STEP);
    }
    events();
    if (ended > 0) { ended -= dt; if (ended <= 0 && mode !== 'title') finish(); else if (ended <= 0) demo(); }
    draw(dt);
  }
  // paws may move during the countdown, nothing else does
  function movePaws() { var a = g.things, w = g.wait, t = g.t, q = g.quiet; g.things = []; g.wait = 9; R.step(g, R.STEP); g.things = a; g.wait = w; g.t = t; g.quiet = q; g.events.length = 0; }

  function draw(dt) {
    var c = st.ctx, i, o, k;
    if (dirty) { st.still(function (b) { D.room(b, st.w, st.h, L.table && mode !== 'title' ? L.table : 0, ox, oy, u, g.gap, g.level.posts, g.level.susan); }); dirty = false; }
    st.paint();
    if (shake > 0 && !K.calm) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 6 * st.dpr, Math.cos(time * 63) * shake * 6 * st.dpr);
    for (i = 0; i < floor.length; i++) { o = floor[i]; D.thing(c, o.kind, o.x, o.y, R.KINDS[o.kind].r * u * 0.62, o.a, 0.62); }
    if (L.susan && mode !== 'title') { spin += dt * L.susan[3] * (count > 0 ? 0.3 : 1); D.susan(c, X(L.susan[0]), Y(L.susan[1]), L.susan[2] * u, spin); }
    if (L.posts && mode !== 'title') L.posts.forEach(function (p) { if (p[2] !== 'jelly') return; hops[p[0]] = Math.max(0, (hops[p[0]] || 0) - dt * 2.6); D.jelly(c, X(p[0]), Y(p[1]), u * 0.84, hops[p[0]], time); });
    if (g.wind) breeze(c);
    if (mode !== 'title') { D.number(c, g.score[0], X(5), Y(11.6), u); D.number(c, g.score[1], X(5), Y(3.4), u, mode === 'duo'); }
    if (g.tuna) D.tuna(c, X(g.tuna.x), Y(g.tuna.y), u * 0.7, time);
    for (i = 0; i < g.things.length; i++) {
      o = g.things[i]; k = o.kind === 'fish' || o.kind === 'mouse' ? Math.atan2(o.vy, o.vx) : o.a;
      if (o.stay > 4) { c.strokeStyle = 'rgba(255,80,60,' + (0.5 + 0.4 * Math.sin(time * 12)) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(X(o.x), Y(o.y), (o.r + 0.2) * u, 0, 6.283); c.stroke(); }
      if (o.fresh > 0) { c.globalAlpha = 1 - o.fresh / 0.35; D.thing(c, o.kind, X(o.x), Y(o.y), o.r * u, k, 1 + o.fresh * 2); c.globalAlpha = 1; } else D.thing(c, o.kind, X(o.x), Y(o.y), o.r * u, k);
    }
    if (g.cuke) D.cuke(c, X(g.cuke.x), Y(g.cuke.y), u, g.cuke.a);
    for (i = 1; i >= 0; i--) { o = g.paws[i]; D.arm(c, cats[i], X(5 + (o.x - 5) * 0.45), i ? Y(-1.1) : Y(R.H + 1.1), X(o.x), Y(o.y), o.r * u * (o.hit > 0 ? 1.06 : 1), i); }
    heads(c);
    for (i = drops.length - 1; i >= 0; i--) {
      o = drops[i]; o.t += dt * 2.4; o.x += o.vx * dt; o.y += o.vy * dt * (1 - o.t * 0.5); o.a += dt * 7;
      if (o.t >= 1) { drops.splice(i, 1); crash(o); continue; }
      k = 1 + Math.sin(o.t * 3.14) * 0.35 - o.t * 0.38; D.thing(c, o.kind, o.x, o.y, R.KINDS[o.kind].r * u, o.a, k);
    }
    K.puffs(c, puffs, dt);
    if (count > 0 && mode !== 'title') { k = Math.ceil(count / 0.8); var f = count / 0.8 - Math.floor(count / 0.8); c.globalAlpha = Math.min(1, f * 2.5); c.save(); c.translate(st.w / 2, st.h / 2); c.scale(1.1 + (1 - f) * 0.5, 1.1 + (1 - f) * 0.5); big(c, k); c.restore(); c.globalAlpha = 1; }
    helper(c, dt);
  }
  // Streaks over the table show which way the wind blows, and how hard.
  function breeze(c) {
    var f = g.wind / g.level.fan, way = f > 0 ? 1 : -1; c.strokeStyle = 'rgba(255,255,255,' + (0.75 * Math.abs(f)).toFixed(2) + ')'; c.lineWidth = Math.max(2, u * 0.08); c.lineCap = 'round'; c.beginPath();
    for (var i = 0; i < 11; i++) { var k = ((i * 0.37 + time * way * (0.5 + i % 3 * 0.12)) % 1 + 1) % 1, x = X(k * (R.W - 1.6) + 0.8), y = Y(0.8 + i * 1.33 + Math.sin(i * 5) * 0.3); c.moveTo(x - way * u * 0.9, y); c.quadraticCurveTo(x - way * u * 0.3, y - u * 0.22, x, y); c.lineTo(x + way * u * 0.25, y - u * 0.05); }
    c.stroke();
  }
  function big(c, n) { var p = K.pic('count' + n, 140, 140, function (d) { K.disc(d, 70, 70, 62, 'rgba(30,20,50,.55)'); d.font = '900 92px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillStyle = '#ffcf4a'; d.fillText(n, 70, 76); }); c.drawImage(p, -70, -70, 140, 140); }
  function heads(c) {
    var s = headSize(), near = g.things[0], look = near ? [X(near.x), Y(near.y)] : [X(5), Y(7.5)], i;
    for (i = 1; i < g.things.length; i++) if (Math.abs(g.things[i].vy) > Math.abs(near.vy)) { near = g.things[i]; look = [X(near.x), Y(near.y)]; }
    for (i = 0; i < 2; i++) {
      var p = g.paws[i], m = mood[i] > 0 ? 'shock' : glad[i] > 0 ? 'glee' : g.score[1 - i] >= 5 ? 'cross' : 'ok', bob = glad[i] > 0 ? Math.abs(Math.sin(time * 13)) * u * 0.35 : Math.sin(time * 2 + i) * u * 0.05;
      var x = X(5 + (p.x - 5) * 0.22), y = i ? Y(-0.2) - s * 0.24 - bob : Y(R.H + 0.2) + s * 0.4 - bob;
      var hat = i && /pirate|chef|crown|glasses|bow/.test(D.CATS[cats[1]].wear) ? 0.43 : 0.32;      // room for what it has on its head
      if (i && y < s * hat) y = s * hat;
      if (!i && y > st.h - s * 0.28) y = st.h - s * 0.28;
      D.cat(c, cats[i], x, mode === 'duo' && i ? Math.min(y, Y(-0.2) - s * 0.36) : y, s, m, look, mode === 'duo' && i === 1);
    }
  }
  // The helper: a hand pushes the paw forward until the player has moved it. It comes back when nothing happens for a while.
  function helper(c, dt) {
    if (mode !== 'match' || ended || g.over) return;
    idle += dt; if (help && idle < 9) return;
    show = (show + dt) % 2.6; var p = g.paws[0], a = K.ease(show, 0.5, 0.9), k = K.ease(show, 0.9, 1.25), o = g.things.filter(function (q) { return q.y > R.H / 2; })[0], x = o ? o.x : 5;
    p.tx = x; p.ty = 13.4 - 4.6 * k * (1 - K.ease(show, 1.7, 2.3)); p.quick = 26;
    K.hand(c, X(p.x), Y(p.y) + u * 0.6, 92, a, K.ease(show, 0, 0.3) * (1 - K.ease(show, 2.3, 2.6)));
    if (show < dt * 2) p.quick = 60;
  }

  $('playBtn').addEventListener('click', function () { begin('match', save.next(N)); });
  $('duoBtn').addEventListener('click', function () { begin('duo', 1); });
  $('backBtn').addEventListener('click', home);
  K.muteButton($('muteBtn'));
  demo(); st.fit(); home();
  K.loop(frame, st).start();
  window.__game = { play: function (n) { begin('match', n); }, stage: st, state: function () { return { mode: mode, g: g, level: level }; } };
})();
