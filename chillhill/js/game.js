/* Chill Hill: screens, touch and drawing. The rules are in rules.js (no DOM), the pictures in art.js. */
(function () {
  'use strict';
  var K = window.ActionKit, R = window.Rules, A = window.Art, T = Math.PI * 2;
  var $ = function (id) { return document.getElementById(id); };
  var save = K.best('chillhill.v1'), st = K.stage($('stage')), fx = K.fx(), show = K.screens(['title', 'play', 'end']);
  var screen = 'title', run, clock = 0, shake = 0, o = { left: 0, top: 0, tile: 40 }, hill = null, flakes = [], pick = 'thrower', hover = null, hold = null, sky = 0, tint = 0, botT = 0, poured = 0, chosen = null, chosenT = 0;
  K.sounds({
    throw: [['noise', 900, 400, 0.07, 0.1]], splat: [['noise', 1800, 600, 0.09, 0.14]], boom: [['noise', 700, 150, 0.22, 0.3], ['sine', 130, 60, 0.18, 0.25]],
    build: [['noise', 600, 300, 0.14, 0.25], ['triangle', 440, 660, 0.12, 0.18]], pour: [['noise', 2400, 1600, 0.06, 0.1]], no: [['square', 200, 160, 0.12, 0.08]],
    cool: [['noise', 3800, 1200, 0.3, 0.13], ['triangle', 880, 1320, 0.1, 0.1, 0.03]], melted: [['sine', 500, 130, 0.4, 0.22]], hurt: [['sawtooth', 220, 80, 0.35, 0.22], ['noise', 500, 200, 0.3, 0.25]],
    wave: [['triangle', 392, 392, 0.12, 0.2], ['triangle', 523, 523, 0.2, 0.2, 0.13]], boss: [['sawtooth', 110, 90, 0.5, 0.22], ['sawtooth', 82, 70, 0.7, 0.22, 0.4]],
    clear: [['triangle', 523, 523, 0.1, 0.2], ['triangle', 659, 659, 0.1, 0.2, 0.1], ['triangle', 784, 784, 0.22, 0.2, 0.2]], end: [['triangle', 523, 523, 0.15, 0.2], ['triangle', 392, 392, 0.15, 0.2, 0.16], ['triangle', 330, 330, 0.35, 0.2, 0.32]]
  });

  // ---------- the layout: shop under the hill on a phone, beside it on a wide screen ----------
  function fit() {
    var wide = st.w > st.h * 1.05, top = wide ? 92 : 78, low = wide ? 12 : 116;
    document.body.classList.toggle('wide', wide);
    o.tile = Math.min((st.w - (wide ? 380 : 0)) / R.COLS, (st.h - top - low) / R.ROWS);
    o.left = Math.round((st.w - o.tile * R.COLS) / 2); o.top = Math.round(top + Math.max(0, st.h - top - low - o.tile * R.ROWS) / 2);
    hill = A.hill(st.w, st.h, o, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2.6e6 / (st.w * st.h))));
    document.body.style.setProperty('--side', (o.left + o.tile * R.COLS + 14) + 'px');
    document.body.style.setProperty('--row', (st.h - o.top - o.tile * R.ROWS + 8) + 'px'); document.body.style.setProperty('--left', (o.left + 8) + 'px'); document.body.style.setProperty('--edge', (o.left + 8) + 'px');
  }
  function X(x) { return o.left + x * o.tile; }
  function Y(y) { return o.top + y * o.tile; }

  function begin(demo) {
    run = R.newRun(); fx.clear(); shake = tint = 0; hold = hover = chosen = null; choose('thrower');
    if (demo) { run.snow = 400; for (var i = 0; i < 9; i++) R.bot(run); R.start(run); for (i = 0; i < 30 * 34; i++) { if (i % 15 === 0) R.bot(run); R.step(run, 1 / 30); run.events.length = 0; } run.lives = 10; }
  }
  function take() {
    var quiet = screen === 'title';
    run.events.splice(0).forEach(function (e) {
      if (e.type === 'splat') { fx.burst(X(e.x), Y(e.y), e.big ? 14 : 5, ['#fff', '#cfe4fb'], e.big ? 170 : 80, e.big ? 7 : 4); if (!quiet) K.sfx(e.big ? 'boom' : 'splat'); return; }
      if (e.type === 'cooled') { var x = X(e.foe.x), y = Y(e.foe.y); fx.burst(x, y, 10, ['#fff', '#9fd8ff', '#e9f5ff'], 120, 7); if (!quiet) { fx.say('+' + e.snow + '❄', x, y - 12, 19, '#bfe6ff'); K.sfx('cool'); } return; }
      if (e.type === 'melted') fx.burst(X(e.man.x + 0.5), Y(e.man.y + 0.6), 8, ['#a9d4f2', '#fff'], 70, 5);
      if (quiet) return;
      if (e.type === 'throw') K.sfx('throw');
      else if (e.type === 'feed') { K.sfx('pour'); fx.burst(X(e.to.x + 0.5), Y(e.to.y + 0.3), 5, ['#fff', '#cfe4fb'], 60, 4); }
      else if (e.type === 'gift') fx.say('+' + e.snow + '❄', X(e.man.x + 0.5), Y(e.man.y), 20, '#bfe6ff');
      else if (e.type === 'build') { K.sfx('build'); fx.burst(X(e.man.x + 0.5), Y(e.man.y + 0.8), 10, ['#fff', '#cfe4fb'], 110, 6); }
      else if (e.type === 'sold') { K.sfx('cool'); fx.burst(X(e.man.x + 0.5), Y(e.man.y + 0.6), 14, ['#fff', '#cfe4fb'], 130, 7); fx.say('+' + e.snow + '❄', X(e.man.x + 0.5), Y(e.man.y + 0.2), 24, '#bfe6ff'); }
      else if (e.type === 'melted') K.sfx('melted');
      else if (e.type === 'hurt') { K.sfx('hurt'); shake = 1; fx.say('−' + e.hurt + ' 🧊', X(5.5), Y(1.2), 28, '#ff9d8f'); if (navigator.vibrate) navigator.vibrate(80); }
      else if (e.type === 'wave') { K.sfx(e.boss ? 'boss' : 'wave'); toast(e.boss ? 'A dragon!' : e.sky === 'sun' ? 'Wave ' + e.wave + '\n☀️ Sun: snowmen melt' : e.sky === 'storm' ? 'Wave ' + e.wave + '\n🌨️ Snowstorm: more snow!' : 'Wave ' + e.wave); }
      else if (e.type === 'cleared') { K.sfx('clear'); fx.say('+' + e.snow + '❄', X(4), Y(5), 30, '#fff'); preview(); }
      else if (e.type === 'over') over();
    });
  }
  function toast(t) { var e = $('toast'); e.textContent = t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); }

  // ---------- touch ----------
  // Tap a free place: build. Tap or hold a snowman: pack more snow on it. Drag it: move it.
  // The sell button shows while a snowman is touched and a moment after: tap it, or drop the snowman on it.
  function square(e) { var x = Math.floor((e.clientX - o.left) / o.tile), y = Math.floor((e.clientY - o.top) / o.tile); return { x: x, y: y, on: x >= 0 && y >= 0 && x < R.COLS && y < R.ROWS }; }
  function choose(kind) { pick = kind; Array.prototype.forEach.call(document.querySelectorAll('.card'), function (b) { b.classList.toggle('on', b.getAttribute('data-kind') === kind); }); }
  function put(q) {
    if (!q.on) return;
    if (run.snow < R.MEN[pick].cost) { K.sfx('no'); $('snow').classList.remove('nope'); void $('snow').offsetWidth; $('snow').classList.add('nope'); return; }
    if (!R.build(run, pick, q.x, q.y)) K.sfx('no');
  }
  var stage = $('stage');
  stage.addEventListener('pointerdown', function (e) {
    if (screen !== 'play' || hold) return;
    e.preventDefault(); var q = square(e), m = q.on && R.manAt(run, q.x, q.y);
    try { stage.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ }
    if (m) { hold = { id: e.pointerId, man: m, move: false }; chosen = m; chosenT = 4; run.pour = m; pack(m, R.TAP); }
    else { hold = { id: e.pointerId, build: true }; hover = q; }
  });
  function pack(m, n) { var got = R.pour(run, m, n); if (got) { K.sfx('pour'); fx.burst(X(m.x + 0.5), Y(m.y + 0.2), 4, ['#fff', '#cfe4fb'], 60, 4); } else if (run.snow < 1) K.sfx('no'); }
  stage.addEventListener('pointermove', function (e) {
    if (screen !== 'play') return; var q = square(e);
    if (!hold) { hover = e.pointerType === 'mouse' ? q : null; return; }
    if (e.pointerId !== hold.id) return; hover = q;
    if (hold.man && (q.x !== hold.man.x || q.y !== hold.man.y)) { hold.move = true; run.pour = null; }
    $('sell').classList.toggle('over', !!hold.move && onSell(e)); if (hold.move && onSell(e)) hover = null;
  });
  function onSell(e) { var r = $('sell').getBoundingClientRect(); return e.clientX > r.left - 6 && e.clientX < r.right + 6 && e.clientY > r.top - 6 && e.clientY < r.bottom + 6; }
  function sell() { if (chosen) { R.sell(run, chosen); chosen = null; take(); } }
  $('sell').addEventListener('click', sell);
  function up(e) {
    if (!hold || e.pointerId !== hold.id) return;
    var q = square(e), h = hold; hold = null; if (run) run.pour = null; $('sell').classList.remove('over');
    if (e.pointerType !== 'mouse') hover = null;
    if (screen !== 'play' || e.type === 'pointercancel') return;
    if (h.move && onSell(e)) sell();
    else if (h.build || h.card) put(q); else if (h.move && !(q.x === h.man.x && q.y === h.man.y) && !R.move(run, h.man, q.x, q.y)) K.sfx('no');
  }
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  var WHAT = { thrower: 'throws fast', bucket: 'hits many', breezy: 'slows them', triplet: 'throws 3', longshot: 'throws far', wally: 'blocks road', cloudia: 'gives snow', scoop: 'fills friends' };
  // A card can be tapped, or dragged straight out on the hill.
  Object.keys(R.MEN).forEach(function (kind) {
    var b = document.createElement('button'), k = R.MEN[kind]; b.className = 'card'; b.setAttribute('data-kind', kind);
    b.innerHTML = '<canvas width="112" height="112"></canvas><b></b><i></i><small></small>';
    b.querySelector('b').innerHTML = k.name.replace('Big ', '<span>Big </span>'); b.querySelector('i').textContent = '❄ ' + k.cost;
    b.querySelector('small').textContent = WHAT[kind];
    var c = b.querySelector('canvas').getContext('2d'); man(c, { kind: kind, body: k.cost * 1.4, throwing: 0, aim: 1 }, 56, 73, 60);
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); choose(kind); hold = { id: e.pointerId, card: true }; try { b.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ } });
    b.addEventListener('pointermove', function (e) { if (hold && hold.card && e.pointerId === hold.id) hover = square(e); });
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('click', function () { choose(kind); });
    $('shop').appendChild(b);
  });
  $('next').addEventListener('click', function () { if (R.start(run)) take(); });
  function preview() {
    var seen = [], c = $('nextPic').getContext('2d'); run.next.forEach(function (q) { if (seen.indexOf(q[0]) < 0) seen.push(q[0]); });
    c.clearRect(0, 0, 240, 64); seen.slice(0, 5).forEach(function (k, i) { K.put(c, A.hot(k, 0), 32 + i * 46, 34, k === 'dragon' ? 44 : 52); });
    $('nextPic').style.width = Math.min(5, seen.length) * 23 + 9 + 'px'; $('nextPic').style.objectPosition = 'left';
  }

  // ---------- one frame ----------
  function step(dt) {
    clock += dt;
    if (screen === 'end') return;
    if (screen === 'title') { if ((botT -= dt) < 0) { botT = 0.4; R.bot(run); run.snow = Math.max(run.snow, 120); run.lives = 10; } if (run.wave > 7) begin(true); }
    FairPlay.even(dt, function (p) { R.step(run, p); }); take();
    if (run.pour && (poured -= dt) < 0) { poured = 0.12; if (run.snow > 1 && run.pour.body < R.MEN[run.pour.kind].max) pack(run.pour, 0.01); }
    if (chosen && !(hold && hold.man) && (chosenT -= dt) < 0) chosen = null;
    shake = Math.max(0, shake - dt * 2.5);
    tint += ((run.sky === 'sun' ? 1 : run.sky === 'storm' ? -1 : 0) - tint) * Math.min(1, dt * 1.5);
    var want = run.sky === 'storm' ? 90 : run.sky === 'sun' ? 8 : 34, f, i, k = 0, wind = run.sky === 'storm' ? 130 : 12;
    if (flakes.length < want) flakes.push({ x: Math.random() * st.w, y: -8, r: 1.5 + Math.random() * 2.6, v: 34 + Math.random() * 44, a: Math.random() * 6 });
    for (i = 0; i < flakes.length; i++) { f = flakes[i]; f.y += f.v * dt * (wind > 50 ? 3.2 : 1); f.x += (wind + Math.sin(clock + f.a) * 16) * dt; if (f.x > st.w + 8) f.x -= st.w + 16; if (f.y < st.h + 8) flakes[k++] = f; else if (flakes.length <= want) { f.y = -8; flakes[k++] = f; } }
    flakes.length = k;
  }
  function man(c, m, x, y, t) {
    var k = R.MEN[m.kind], full = Math.min(1.35, m.body / k.cost), foot = y + t * 0.4;
    if (m.body <= 0) { K.put(c, A.puddle(m.kind), x, y, t); return; }
    var s = t * (0.42 + 0.62 * Math.sqrt(full)) * (A.BULKY[m.kind] ? 1.06 : 1), hd = t * (0.72 + 0.26 * full), th = m.throwing > 0 ? m.throwing / 0.22 : 0, worry = m.body < k.cost * 0.35 || m.melting;
    var a = th * 0.28 * (m.aim || 1), wob = m.melting ? Math.sin(clock * 30) * 0.02 : Math.sin(clock * 2 + x) * 0.012;
    K.put(c, A.shadow(), x, foot + t * 0.03, s * 1.12);
    var top = foot - s * (A.BULKY[m.kind] ? 0.87 : 0.76) - hd * 0.12;
    K.put(c, A.body(m.kind), x, foot - s * 0.55, s, a * 0.4 + wob);
    K.put(c, A.head(m.kind, worry ? 'worry' : 'calm'), x + a * t * 0.2, top + th * t * 0.03, hd, a + wob);
  }
  function foe(c, f, t) {
    var x = X(f.x), h = R.HOT[f.kind], size = t * (A.BIG[f.kind] || 0.95), go = f.stop ? 0 : 1, bob = Math.abs(Math.sin(clock * (5 + h.sp * 5) + f.id)) * t * 0.09 * go, y = Y(f.y) - size * 0.12 - (f.hop > 0 ? t * 0.4 : 0);
    K.put(c, A.shadow(), x, Y(f.y) + size * 0.3, size * 0.95);
    var frame = Math.floor(clock * 8 + f.id) % 2, tilt = Math.sin(clock * (5 + h.sp * 5) + f.id) * 0.09 * go, cool = 1 - f.hp / f.full, left = f.kind === 'dryer' && f.dx < 0;
    K.put(c, A.hot(f.kind, frame), x, y - bob, size * (f.hit > 0 ? 1.1 : 1), tilt, left);
    if (cool > 0.05) { c.globalAlpha = Math.min(0.9, cool); K.put(c, A.iced(f.kind), x, y - bob, size * (f.hit > 0 ? 1.1 : 1), tilt, left); c.globalAlpha = 1; }
    if (h.pay > 8 && cool > 0) { var w = size * 0.6; c.fillStyle = 'rgba(30,40,80,.5)'; c.fillRect(x - w / 2, y - size * 0.68, w, 5); c.fillStyle = '#ff7a4a'; c.fillRect(x - w / 2, y - size * 0.68, w * Math.max(0, f.hp / f.full), 5); }
  }
  function ring(c, x, y, r, col) { if (!r) return; c.fillStyle = col || 'rgba(70,140,230,.14)'; c.strokeStyle = 'rgba(70,140,230,.6)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); c.stroke(); }
  function draw(dt) {
    var c = st.ctx, t = o.tile, i, m, all = [];
    st.home(); c.drawImage(hill, 0, 0, st.w, st.h);
    if (shake > 0 && !K.calm) c.translate(Math.sin(clock * 71) * shake * 7, Math.cos(clock * 83) * shake * 7);
    if (screen === 'play') {
      if (hold && hold.man && !hold.move) ring(c, X(hold.man.x + 0.5), Y(hold.man.y + 0.5), R.reach(hold.man) * t);
      var free = hover && hover.on && R.canBuild(run, hover.x, hover.y), mv = hold && hold.move ? hold.man : null;
      if (hover && hover.on && (mv || !R.manAt(run, hover.x, hover.y))) {
        c.fillStyle = free ? 'rgba(80,170,255,.35)' : 'rgba(230,70,60,.35)'; K.box(c, X(hover.x) + 2, Y(hover.y) + 2, t - 4, t - 4, 9); c.fill();
        if (free) { ring(c, X(hover.x + 0.5), Y(hover.y + 0.5), (mv ? R.reach(mv) : R.MEN[pick].range) * t); c.globalAlpha = 0.6; man(c, mv ? { kind: mv.kind, body: mv.body, aim: 1 } : { kind: pick, body: R.MEN[pick].cost, aim: 1 }, X(hover.x + 0.5), Y(hover.y + 0.5), t); c.globalAlpha = 1; }
      }
    }
    for (i = 0; i < run.men.length; i++) { m = run.men[i]; all.push({ y: m.y + 0.9, m: m }); if (m.kind === 'breezy' && m.body > 0 && m.busy) { c.globalAlpha = 0.5 + 0.2 * Math.sin(clock * 6); ring(c, X(m.x + 0.5), Y(m.y + 0.5), R.reach(m) * t * (0.94 + 0.05 * Math.sin(clock * 5)), 'rgba(127,224,232,.3)'); c.globalAlpha = 1; } }
    for (i = 0; i < run.foes.length; i++) all.push({ y: run.foes[i].y + 0.3, f: run.foes[i] });
    all.sort(function (a, b) { return a.y - b.y; });
    var hurt = shake > 0.3 ? Math.sin(clock * 60) * 0.03 : 0;
    K.put(c, A.igloo(), X(5.5), Y(0.12), t * 1.02, hurt);
    [[4.05, 0.55, 0], [6.9, 0.5, 1], [7.5, 0.85, 2]].forEach(function (p) { K.put(c, A.penguin(shake > 0 || run.foes.some(near) ? 1 : 0), X(p[0]), Y(p[1]) - Math.abs(Math.sin(clock * 4 + p[2])) * t * (shake > 0 ? 0.2 : 0.05), t * 0.72); });
    for (i = 0; i < all.length; i++) {
      if (all[i].f) { foe(c, all[i].f, t); continue; }
      m = all[i].m; if (mv === m) c.globalAlpha = 0.4;
      man(c, m, X(m.x + 0.5), Y(m.y + 0.5), t);
      if (screen === 'play') { var k = R.MEN[m.kind], w = t * 0.6, left = m.body / k.max; c.fillStyle = 'rgba(40,60,110,.35)'; c.fillRect(X(m.x + 0.5) - w / 2, Y(m.y + 0.97), w, 4); c.fillStyle = left < 0.2 ? '#ff5a4a' : '#4aa3ff'; c.fillRect(X(m.x + 0.5) - w / 2, Y(m.y + 0.97), w * left, 4); if (m.body < k.cost * 0.25 && Math.floor(clock * 3) % 2) K.label(c, '❄', X(m.x + 0.82), Y(m.y + 0.2), t * 0.4, '#bfe6ff'); }
      c.globalAlpha = 1;
    }
    for (i = 0; i < run.balls.length; i++) { var b = run.balls[i], u = Math.min(1, b.t / b.len); K.put(c, A.ball(), X(b.x), Y(b.y) - Math.sin(u * Math.PI) * t * (b.big ? 0.9 : 0.35) - t * 0.15, t * (b.big ? 1.15 : 0.55)); }
    fx.draw(c, dt); st.home();
    if (tint > 0.03) { c.fillStyle = 'rgba(255,190,70,' + 0.2 * tint + ')'; c.fillRect(0, 0, st.w, st.h); } else if (tint < -0.03) { c.fillStyle = 'rgba(60,90,160,' + -0.26 * tint + ')'; c.fillRect(0, 0, st.w, st.h); }
    for (i = 0; i < flakes.length; i++) K.put(c, A.flake(), flakes[i].x, flakes[i].y, flakes[i].r);
    if (screen === 'play') hud();
    else if (screen === 'title') poster(c);
  }
  // big ones along the bottom of the title: the middle one throws itself smaller and is filled up again
  function poster(c) {
    var s = Math.min(st.w / 3.1, st.h * 0.22, 210), y = st.h - s * 0.55, k = (clock * 0.32) % 1, less = 1.25 - Math.min(1, k * 1.25) * 1.05, th = k < 0.8 ? 1 - (clock * 1.6) % 1 : 0;
    man(c, { kind: 'breezy', body: 33, aim: 1, throwing: 0 }, st.w / 2 - s, y, s); man(c, { kind: 'bucket', body: 40, aim: 1, throwing: 0 }, st.w / 2 + s, y, s);
    man(c, { kind: 'thrower', body: 20 * Math.max(0.2, less), aim: 1, throwing: Math.max(0, th - 0.75) * 0.88 }, st.w / 2, y, s);
    if (k < 0.8) { var u = 1 - th; K.put(c, A.ball(), st.w / 2 + s * 0.35 + u * st.w * 0.6, y - s * 0.2 - Math.sin(u * 2.6) * s * 0.5, s * 0.42); }
  }
  function near(f) { return f.s > R.WAY.length - 3; }
  var cards = null;
  function hud() {
    K.text($('lives'), '🧊 ' + run.lives); K.text($('snow'), '❄ ' + Math.floor(run.snow)); K.text($('wave'), 'Wave ' + Math.max(1, run.wave)); K.text($('score'), run.score.toLocaleString('en'));
    cards = cards || document.querySelectorAll('.card');
    for (var i = 0; i < cards.length; i++) { var poor = run.snow < R.MEN[cards[i].getAttribute('data-kind')].cost; if (cards[i].pkPoor !== poor) { cards[i].pkPoor = poor; cards[i].classList.toggle('poor', poor); } }
    var calm = !run.queue.length && !run.foes.length && !run.over, b = $('next'); if (b.pkOn !== calm) { b.pkOn = calm; b.classList.toggle('show', calm); }
    b = $('sell'); if (b.pkOn !== !!chosen) { b.pkOn = !!chosen; b.classList.toggle('show', b.pkOn); }
    if (chosen) K.text(b, 'Sell +' + R.worth(chosen) + '❄');
    if (calm) K.text($('nextText'), run.wave ? 'Now! +' + Math.floor(run.calm) + '❄' : 'Start');
  }

  // ---------- screens ----------
  function start() { K.audio(); begin(false); screen = 'play'; show('play'); preview(); toast('Tap beside the road\nto build snowmen'); }
  function over() {
    screen = 'end'; K.sfx('end'); var better = save.add(run.score);
    $('endTitle').textContent = 'The igloo is a pool!'; $('endSize').textContent = 'You held out until wave ' + run.wave + ' and cooled down ' + run.cooled + ' hot things.';
    $('endScore').textContent = run.score.toLocaleString('en'); $('endBest').textContent = better ? '🎉 New best!' : 'Best ' + save.get().toLocaleString('en'); $('endCompare').textContent = '';
    setTimeout(function () { show('end'); if (window.Leaderboard) { Leaderboard.poll(); Leaderboard.compare($('endCompare'), 'best'); } if (window.Mailbox) Mailbox.finished(); }, 900);
  }
  function home() { screen = 'title'; begin(true); show('title'); titleBest(); }
  function titleBest() { $('titleBest').textContent = save.get() ? '🏅 Best ' + save.get().toLocaleString('en') : ''; }
  $('playBtn').addEventListener('click', start); $('againBtn').addEventListener('click', start); $('homeBtn').addEventListener('click', home);
  K.mute($('muteBtn'));
  document.addEventListener('visibilitychange', function () { if (document.hidden) loop.stop(); else loop.start(); });
  st.onfit = fit;
  var loop = K.loop(st, step, draw);
  st.fit(); begin(true); titleBest();
  function pic(id, fn) { var cv = $(id), c = cv.getContext('2d'); c.scale(2, 2); c.fillStyle = '#cfe4fb'; K.box(c, 0, 0, 84, 62, 12); c.fill(); fn(c); }
  pic('pic1', function (c) { man(c, { kind: 'thrower', body: 26, throwing: 0.2, aim: 1 }, 22, 36, 44); K.put(c, A.ball(), 47, 22, 24); K.put(c, A.hot('candle', 0), 67, 34, 40); });
  pic('pic2', function (c) { man(c, { kind: 'thrower', body: 26, aim: 1 }, 17, 36, 40); man(c, { kind: 'thrower', body: 8, aim: 1 }, 44, 36, 40); man(c, { kind: 'thrower', body: 0, aim: 1 }, 69, 34, 38); });
  pic('pic3', function (c) { man(c, { kind: 'bucket', body: 42, aim: 1 }, 42, 38, 34); [[24, 14], [42, 8], [60, 14], [33, 22], [52, 21]].forEach(function (p) { K.put(c, A.flake(), p[0], p[1], 3); }); });
  var todo = []; Object.keys(R.HOT).forEach(function (k) { todo.push(function () { A.hot(k, 0); A.hot(k, 1); }, function () { A.iced(k); }); });
  Object.keys(R.MEN).forEach(function (k) { todo.push(function () { A.body(k); A.puddle(k); }, function () { A.head(k, 'worry'); A.head(k, 'calm'); }); });
  (function warm() { if (todo.length) { todo.pop()(); setTimeout(warm, 25); } })();
  loop.start();
  window.__game = { run: function () { return run; }, start: start, screen: function () { return screen; }, layout: o, stage: st, bot: function () { R.bot(run); } };
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return screen === 'play' ? run.score : null; };
})();
