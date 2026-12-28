/* Cat Tower: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), g = R.newGame(6), mode = 'title', u = 48, cam = 0, floor = 0, time = 0, acc = 0, shake = 0, flash = 0, fx = EndlessKit.fx(), jumpers = [], leaves = [], hint = false, auto = R.rng(11), n = 0, hearts = [], old = 1;
  var SAY = { cuddle: '💞 A cuddler steadies the tower', stretch: '↔️ This one stretches out', push: '😾 This one shoves', big: '⚖️ Big and heavy', kitten: '🐾 A kitten: double points', zoom: '⚡ A fast one!' };
  K.sounds({
    drop: [['sine', 700, 340, 0.22, 0.1]], land: [['sine', 200, 110, 0.12, 0.24]], purr: [['triangle', 523, 784, 0.13, 0.2], ['sawtooth', 58, 62, 0.4, 0.09]], cuddle: [['sawtooth', 52, 60, 0.7, 0.1], ['sine', 660, 880, 0.2, 0.1]], stretch: [['sine', 280, 640, 0.35, 0.12]], push: [['square', 200, 120, 0.12, 0.1]],
    fall: [['triangle', 900, 300, 0.4, 0.14], ['sawtooth', 620, 260, 0.45, 0.06, 0.05]], meow: [['triangle', 620, 940, 0.12, 0.14], ['triangle', 940, 520, 0.24, 0.14, 0.12]], save: [['triangle', 523, 523, 0.09, 0.2], ['triangle', 659, 659, 0.09, 0.2, 0.09], ['triangle', 784, 784, 0.09, 0.2, 0.18], ['triangle', 1047, 1047, 0.32, 0.22, 0.27]],
    ready: [['triangle', 784, 1047, 0.12, 0.14]], wind: [['sawtooth', 160, 420, 0.7, 0.03], ['sawtooth', 420, 160, 0.7, 0.03, 0.6]], creak: [['square', 90, 70, 0.08, 0.06]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="tower" aria-label="Tower number"></span><span id="left" aria-label="Bowls of milk left"></span>', dailyLabel: 'Cats of the day',
    badges: [
      { id: 'save1', icon: '🏠', name: 'Save a tower', test: function () { return g.saved > 0; } },
      { id: 'purr5', icon: '💛', name: 'Five in a row in the middle', test: function () { return g.most >= 5; } },
      { id: 'high12', icon: '☁️', name: 'Build 12 cats high', test: function () { return g.high >= 12; } },
      { id: 'tower5', icon: '🧗', name: 'Reach the fifth tower', test: function () { return g.tower >= 5; } },
      { id: 'high18', icon: '🪐', name: 'Build 18 cats high', test: function () { return g.high >= 18; } },
      { id: 'k25', icon: '👑', name: 'Score 25,000', test: function (r) { return r.score >= 25000; } }
    ],
    start: function (round) { g = R.newGame(round.seed); mode = 'play'; clear(); hint = kit.once('drop'); },
    home: function () { mode = 'title'; g = R.newGame(6); clear(); }
  });
  $('play').insertAdjacentHTML('beforeend', '<button id="save"></button>');
  function clear() { fx.clear(); jumpers = []; hearts = []; leaves = []; shake = flash = cam = acc = 0; }
  st.onfit = function () { u = Math.min(st.w / 7.4, st.h / 13.5, 62); floor = st.h - (mode === 'title' ? 236 : 150); K.dropPics(); warm(); if (kit) bowls(true); };
  function warm() { var list = []; Object.keys(R.MOODS).forEach(function (k) { D.COATS.forEach(function (o, i) { list.push(function () { ['ok', 'zz', 'eek', 'joy'].forEach(function (f) { D.cat(k, i, f, u); }); }); }); }); EndlessKit.warm(list); }

  // ---------- tap to drop, the button keeps the points ----------
  $('stage').addEventListener('pointerdown', function (e) { if (mode !== 'play' || e.button > 0) return; tap(); });
  function tap() { if (R.drop(g)) { K.sfx('drop'); if (hint && g.dropped > 2) { hint = false; kit.once('drop', true); } } }
  function keep() { if (mode === 'play' && R.save(g)) kit.once('save', true); }
  $('save').addEventListener('click', keep);
  window.addEventListener('keydown', function (e) { if (mode !== 'play' || e.repeat) return; if (e.key === ' ') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); tap(); } else if (e.key === 's' || e.key === 'Enter') { e.preventDefault(); keep(); } });

  function X(x) { return st.w / 2 + x * u; } function Y(y) { return floor - (y - cam) * u; }
  function at(c) { return c.x + R.bend(g, c.y); }
  function events() {
    g.events.splice(0).forEach(function (e) {
      var quiet = mode === 'title', s = quiet ? function () { /* the title is silent */ } : K.sfx, x = X((e.x || 0) + R.bend(g, e.y || 0)), y = Y(e.y || 0), i;
      if (e.type === 'land') {
        fx.burst(x, y, 7, ['#fff', '#ffe9c9'], 120, 4, 160); if (!quiet) fx.word('+' + e.points.toLocaleString('en'), x, y - u * 1.4, e.purr);
        if (e.purr) { s('purr', 0.85 + Math.min(e.streak, 16) * 0.055); fx.ring(x, y - u * 0.4, u * 1.2, '#ffe27a'); fx.burst(x, y - u * 0.4, 12, ['#ffe27a', '#ff9ec4', '#fff'], 220, 4, 0); if (!quiet && e.streak > 1) kit.toast('Purr ×' + e.streak); } else s('land', e.kind === 'big' ? 0.7 : e.kind === 'kitten' ? 1.5 : 1);
        if (e.kind === 'big') shake = 0.5; if (!quiet) K.buzz(e.purr ? 18 : 8);
      }
      if (e.type === 'cuddle') { s('cuddle'); for (i = 0; i < 4; i++) hearts.push({ x: x + (i - 1.5) * u * 0.4, y: y - u * 0.6, t: -i * 0.12 }); }
      if (e.type === 'stretch' || e.type === 'push') s(e.type);
      if (e.type === 'wind') { s('wind'); for (i = 0; i < 16; i++) leaves.push({ x: e.dir > 0 ? -20 - i * 34 : st.w + 20 + i * 34, y: Math.random() * st.h, v: e.dir * (320 + Math.random() * 260), a: Math.random() * 6, c: i % 3 }); }
      if (e.type === 'fall') {
        s('fall'); setTimeout(function () { s('meow', 0.9 + Math.random() * 0.4); }, 160); shake = 0.7; if (!quiet) K.buzz(70);
        e.cats.forEach(function (o, k) { jumpers.push({ kind: o.kind, look: o.look, x: X(o.x), y: Y(o.y), vx: (e.side * (90 + k * 26) + (Math.random() - 0.5) * 60), vy: -190 - Math.random() * 130 - k * 14, a: 0, va: e.side * (3 + Math.random() * 4), dir: e.side, t: 0, down: false }); });
      }
      if (e.type === 'save') {
        s('save'); flash = 0.9; old = g.tower - 1; if (!quiet) { kit.toast('Saved +' + e.points.toLocaleString('en')); K.buzz(30); }
        e.cats.forEach(function (o, k) { jumpers.push({ kind: o.kind, look: o.look, x: X(o.x), y: Y(o.y), vx: (k % 2 ? 1 : -1) * (120 + Math.random() * 130), vy: -260 - Math.random() * 120, a: 0, va: 0, dir: k % 2 ? 1 : -1, t: -0.35 - (e.n - k) * 0.03, down: false, glad: true }); fx.burst(X(o.x), Y(o.y + 0.5), 5, ['#ffe27a', '#fff', '#ff9ec4', '#8fe3ff'], 240, 4, 200); });
      }
      if (e.type === 'milk' && !quiet) kit.toast('🥛 A bowl of milk!');
      if (e.type === 'tower' && !quiet) kit.toast('Tower ' + e.n);
      if (e.type === 'over' && mode === 'play') over(e.half);
    });
  }
  function over(half) {
    mode = 'over'; K.sfx('over'); bowls(); $('save').className = '';
    var c = document.createElement('canvas'), q = c.getContext('2d'), i; c.width = 520; c.height = 240; c.style.width = '260px'; q.scale(2, 2); D.sky(q, 260, 120, Math.min(26, g.high)); if (g.high > 14) for (i = 0; i < 40; i++) K.disc(q, A.rnd(i) * 260, A.rnd(i + 60) * 90, 0.7 + A.rnd(i + 3), '#fff'); A.put(q, D.cloud(70, 0), 44, 104, 1); A.put(q, D.cloud(80, 1), 222, 108, 1); K.oval(q, 130, 126, 120, 20, '#7cc674');
    D.put(q, 'sleepy', 0, 'zz', 72, 114, 34, 1, 1, 0, 1); D.put(q, 'big', 1, 'zz', 134, 116, 34, 1, 1, 0, 1); D.put(q, 'kitten', 2, 'joy', 134, 72, 34, 1, 1, 0, -1); D.put(q, 'cuddle', 4, 'zz', 200, 114, 34, 1, 1, 0, -1);
    kit.finish({ score: g.score, title: 'Cats on the loose!', quip: (g.saved === 1 ? '1 tower' : g.saved + ' towers') + ' saved · highest ' + g.high + ' cats' + (half ? ' · half of the last tower: +' + half.toLocaleString('en') : ''), pic: c, wait: 1300 });
    var g0 = document.querySelector('#card .gy-card'); if (g0) g0.remove(); $('resQuip').after(Granny.card(Granny.say('cats', 'over'), Granny.look('start')));
  }
  function bowls(force) {
    var box = $('left'); if (box.n === g.left && !force) return; box.n = g.left; box.textContent = ''; box.setAttribute('aria-label', g.left + ' bowls of milk left');
    var c = document.createElement('canvas'), p = D.milk(44, g.left ? 1 : 0); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); box.appendChild(c); box.appendChild(document.createTextNode(g.left));
  }
  var could = false, creak = 0;
  function button() {
    var b = $('save'), can = R.canSave(g) || (could && g.cats.length >= R.goal(g)), left = R.goal(g) - g.cats.length;
    if (can && !could) K.sfx('ready'); could = can; b.hidden = !g.cats.length || !!g.pause;
    K.text(b, can ? '🏠 Save ' + R.pot(g).toLocaleString('en') : '🔒 ' + left + (left === 1 ? ' cat' : ' cats')); b.setAttribute('aria-disabled', can ? 'false' : 'true');
    var k = can ? g.load > 0.78 ? 'ready shaky' : 'ready' : ''; if (b.className !== k) b.className = k;
  }

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.4); flash = Math.max(0, flash - dt * 1.8);
    if (mode !== 'over') {
      acc += dt; while (acc >= R.STEP) { if (mode === 'title' && n++ % 4 === 0) R.bot(g, 0.95, auto, 9); R.step(g, R.STEP); acc -= R.STEP; if (mode === 'title' && g.over) { g = R.newGame(n); clear(); } }
      events();
    }
    if (mode === 'play') { kit.score(g.score); K.text($('tower'), '🏠 ' + g.tower); bowls(); button(); told(); if (g.load > 0.8 && time - creak > 0.5) { creak = time; K.sfx('creak', 0.8 + Math.random() * 0.4); } }
    var low = mode === 'title' ? st.h - 236 : st.h - 150; floor += (low - floor) * Math.min(1, dt * 6);
    var room = (floor - 70) / u - R.HANG - 2.1, was = cam, to = Math.max(0, R.height(g) - Math.max(1.5, room)); cam += (to - cam) * Math.min(1, dt * 3.2); fx.shift(0, (cam - was) * u); jumpers.forEach(function (j) { j.y += (cam - was) * u; });
    draw(dt);
  }
  // Every mood is explained the first time it is held up.
  function told() { var k = g.held && g.held.kind; if (k && SAY[k] && g.cats.length && !g.falling && kit.once('told-' + k)) { kit.once('told-' + k, true); kit.toast(SAY[k]); } }
  function draw(dt) {
    var c = st.ctx, i, o, x, y, k, face;
    c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); D.sky(c, st.w, st.h, cam + 1.5);
    if (cam > 7) { k = Math.min(1, (cam - 7) / 8); for (i = 0; i < 70; i++) { c.globalAlpha = k * (0.35 + 0.65 * Math.abs(Math.sin(time * 0.9 + i))); y = ((A.rnd(i + 50) * st.h * 1.2 + cam * u * 0.12) % (st.h * 1.2)); K.disc(c, A.rnd(i) * st.w, y, 0.8 + A.rnd(i + 9) * 1.4, '#fff'); } c.globalAlpha = 1; A.put(c, D.planet(Math.min(130, st.w * 0.3)), st.w * 0.8, (cam - 17) * u * 0.3, 1, Math.sin(time * 0.2) * 0.1); }
    else { K.disc(c, st.w * 0.2, st.h * 0.2 + cam * u * 0.3, 62, 'rgba(255,250,220,.25)'); K.disc(c, st.w * 0.2, st.h * 0.2 + cam * u * 0.3, 40, '#fff6d2'); }
    var th = Math.min(330, st.h * 0.4), gy = floor + 1.85 * u; y = gy - th + cam * u * 0.62 - 40; if (y < st.h) c.drawImage(D.town(st.w, th), 0, y, st.w, th);
    for (i = 0; i < 9; i++) { x = ((A.rnd(i) * 1.5 * st.w + time * (5 + i)) % (st.w + 260)) - 130; y = st.h * 0.32 - (i * 2.6 - cam * 0.8) * u; if (y > -90 && y < st.h + 90) A.put(c, D.cloud(76 + i * 7, i % 2), x, y, 1); }
    for (i = 0; i < 3; i++) { x = ((A.rnd(i + 5) * st.w + time * 42 * (1 + i * 0.3)) % (st.w + 160)) - 80; y = st.h * 0.3 - (3 + i * 3 - cam * 0.9) * u; if (y > 0 && y < st.h) A.put(c, D.bird(44, Math.floor(time * 5 + i) % 2), x, y + Math.sin(time * 2 + i) * 6, 1); }
    if (shake > 0 && !K.calm) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 6 * st.dpr, Math.cos(time * 63) * shake * 5 * st.dpr);
    y = gy + cam * u - 128; if (y < st.h) { c.drawImage(D.garden(st.w + 20, 230), -10, y, st.w + 20, 230); if (y + 226 < st.h) { c.fillStyle = '#5fb06a'; c.fillRect(-10, y + 226, st.w + 20, st.h); } }
    var no = g.pause > 0.9 ? old : g.tower, half = Math.max(0.95, 1.6 - 0.13 * (no - 1)), p = D.stand(no, half, u); if (Y(0) < st.h + u) c.drawImage(p, X(0) - u * 2.5, Y(0) - u * 0.2, u * 5, u * 2.4);
    if (mode !== 'title') knitter(c); // on the title she would sit behind the buttons
    // the tower
    for (i = 0; i < g.cats.length; i++) {
      o = g.cats[i]; x = X(at(o)); y = Y(o.y); if (y < -u * 2 || y > st.h + u * 2.5) continue;
      var sq = o.squash > 0 ? Math.sin(o.squash * 3.14) * 0.16 : 0, breath = Math.sin(time * 2 + i * 1.3) * 0.012, wide = 1 + sq + (o.kind === 'stretch' ? Math.abs(o.mx) * 0.75 : 0), tilt = g.lean * 1.4;
      face = g.load > 0.72 && i >= g.weak - 1 && g.weak >= 0 ? 'eek' : o.t < 0.9 ? 'joy' : o.kind === 'push' && o.t < 2 ? 'ok' : 'zz';
      if (g.load > 0.72 && i === g.weak && !K.calm) x += Math.sin(time * 45) * (g.load - 0.72) * 9;
      D.put(c, o.kind, o.look, face, x + (o.kind === 'stretch' ? o.mx * u * 0.75 : 0), y, u, wide, 1 - sq + breath, tilt, o.kind === 'stretch' || o.kind === 'push' ? o.dir : o.look % 2 ? -1 : 1);
    }
    if (mode !== 'over') crane(c, dt);
    if (g.falling) { o = g.falling; D.put(c, o.kind, o.look, 'eek', X(o.x), Y(o.y), u, 0.94, 1.08, 0, o.kind === 'stretch' || o.kind === 'push' ? o.dir : o.look % 2 ? -1 : 1); }
    for (i = jumpers.length - 1; i >= 0; i--) {
      o = jumpers[i]; o.t += dt; if (o.t < 0) { D.put(c, o.kind, o.look, 'joy', o.x, o.y, u, 1, 1, 0, o.dir); continue; }
      if (!o.down) { o.vy += 980 * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.a += o.va * dt; k = Y(0) + u * 1.95 + (i % 4) * 9; if (o.vy > 0 && o.y > k) { o.y = k; o.down = true; o.a = 0; fx.burst(o.x, o.y, 5, ['#fff', '#a5dc82'], 90, 3, 200); } } else { o.x += o.dir * 330 * dt; o.y -= Math.abs(Math.sin(o.t * 13)) * 2 - 1.2; }      // cats always land on their feet, and run
      if (o.x < -u * 3 || o.x > st.w + u * 3 || o.y > st.h + u * 4) { jumpers.splice(i, 1); continue; } D.put(c, o.kind, o.look, o.glad ? 'joy' : o.down ? 'ok' : 'eek', o.x, o.y, u, 1, 1, o.down ? Math.sin(o.t * 13) * 0.12 : o.a * (o.vy > 60 ? 0.3 : 1), o.dir);
    }
    for (i = hearts.length - 1; i >= 0; i--) { o = hearts[i]; o.t += dt; if (o.t < 0) continue; if (o.t > 1.1) { hearts.splice(i, 1); continue; } c.globalAlpha = 1 - o.t / 1.1; A.put(c, heart(), o.x + Math.sin(o.t * 6 + i) * 7, o.y - o.t * 62, 0.7 + o.t * 0.5); } c.globalAlpha = 1;
    for (i = leaves.length - 1; i >= 0; i--) { o = leaves[i]; o.x += o.v * dt; o.a += dt * 6; if (o.v > 0 ? o.x > st.w + 30 : o.x < -30) { leaves.splice(i, 1); continue; } K.oval(c, o.x, o.y + Math.sin(o.a) * 14, 10, 4.5, ['#a5dc82', '#ffcf4a', '#ff9e6b'][o.c], o.a); }
    fx.draw(c, dt); if (mode === 'play') helper(c);
    if (mode === 'title') { k = c.createLinearGradient(0, st.h - 270, 0, st.h); k.addColorStop(0, 'rgba(60,30,90,0)'); k.addColorStop(1, 'rgba(60,30,90,.45)'); c.fillStyle = k; c.fillRect(0, st.h - 270, st.w, 270); }
    if (flash > 0 && !K.calm) { c.fillStyle = 'rgba(255,255,255,' + flash * 0.7 + ')'; c.fillRect(-20, -20, st.w + 40, st.h + 40); }
  }
  function heart() { return A.unit('heart', 60, 60, 60, function (c) { A.P(c, 'M0 20 C-34 -4 -18 -28 0 -10 C18 -28 34 -4 0 20Z', '#ff5a7e', '#fff', 4); }); }
  // The balloon with the cat that is next to fall, and the one after it in the basket.
  function crane(c) {
    var x = X(R.crane(g)), top = Y(R.height(g) + R.HANG), lean = Math.cos(g.phase) * 0.1, k = u * 1.25; if (g.pause) return;
    var size = u * 1.5; A.put(c, D.balloon(size), x, top - size * 1.52, 1, lean * 0.5); if (g.next) { c.save(); c.translate(x, top - size * 0.86); c.scale(0.5, 0.5); D.put(c, g.next.kind, g.next.look, 'ok', 0, 0, u, 1, 1, 0, g.next.look % 2 ? -1 : 1); c.restore(); A.put(c, basket(size), x, top - size * 0.72, 1, lean * 0.5); }
    if (g.held) {
      var h = R.MOODS[g.held.kind].h, pop = Math.min(1, (g.t - g.ready + 0.25) * 5); pop = Math.max(0.2, pop);
      A.put(c, D.claw(k), x, top - k * 0.26, 1, lean); D.put(c, g.held.kind, g.held.look, 'ok', x, top + h * u, u, pop, pop, lean, g.held.kind === 'stretch' || g.held.kind === 'push' ? g.held.dir : g.held.look % 2 ? -1 : 1);
      if (mode === 'play') { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.lineCap = 'round'; c.setLineDash([2, 11]); c.beginPath(); c.moveTo(x, top + (h + 0.3) * u); c.lineTo(x, Y(R.height(g)) - 4); c.stroke(); c.setLineDash([]); }
    }
  }
  // Grandma from Grandma's Quilt knits in the garden and looks for her own cat (shared/granny.js).
  var gran = Granny.picture(Granny.chair(), Granny.CHAIR.w, Granny.CHAIR.h);
  function knitter(c) {
    var h = u * 2.5, w = h * Granny.CHAIR.w / Granny.CHAIR.h, x = Math.max(w * 0.52 + 4, X(0) - u * 2.9), y = Y(0) + u * 1.75; if (!gran.complete || y - h > st.h) return;
    c.save(); c.translate(x, y); if (!K.calm) c.rotate(Math.sin(time * 1.9) * 0.05); c.drawImage(gran, -w / 2, -h, w, h); c.restore();
  }
  function basket(size) { return A.unit('basket', 80, 50, size, function (c) { A.P(c, 'M-22 -6 H22 L17 18 Q0 24 -17 18Z', '#c98d52'); A.P(c, 'M-20 2 H20 M-18 10 H18 M-10 -5 V20 M0 -5 V21 M10 -5 V20', null, '#9a6534', 2.2); A.R(c, -25, -10, 50, 8, 4, '#e6b06e'); }); }
  // A hand taps when the cat is over the middle, and later at the button that saves the points.
  function helper(c) {
    if (could && kit.once('save') && !g.falling) { var t = time % 1.4; K.hand(c, st.w / 2 + 40, st.h - 46, 78, t < 0.8 ? K.ease(t, 0.3, 0.5) : 1 - K.ease(t, 0.8, 1), 0.95); return; }
    if (!hint || g.falling || g.pause) return;
    var near = Math.abs(R.crane(g) - (g.cats.length ? at(g.cats[g.cats.length - 1]) : 0)); K.hand(c, X(1.7), Y(R.height(g) + 1.6), 92, near < 0.45 ? 1 : 0);
  }
  st.fit(); floor = st.h - 236; kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, tap: tap, bot: function () { R.bot(g, 0.9, auto, 14); } };
})();
