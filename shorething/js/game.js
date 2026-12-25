/* Shore Thing: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), dict = R.dictionary(window.WORDS), g = null, mode = 'title', time = 0, L = {}, fx = EndlessKit.fx(), word = [], spr = {}, gone = [], flying = [], busy = 0, surge = 0, wetSand = 0, day = 0, mix = 0, shake = 0, crab = { x: 0, to: 0, joy: 0, fear: 0 }, demo = null, fell = 0;
  var COLORS = ['#fff', '#bff3f5', '#7fdbe6'];
  K.sounds({
    pick: [['triangle', 520, 640, 0.07, 0.16]], back: [['triangle', 420, 300, 0.08, 0.12]], no: [['square', 170, 120, 0.12, 0.07]],
    word: [['triangle', 523, 523, 0.09, 0.2], ['triangle', 659, 659, 0.09, 0.2, 0.08], ['triangle', 784, 784, 0.22, 0.2, 0.16]], long: [['triangle', 1047, 1047, 0.12, 0.18, 0.26], ['triangle', 1319, 1319, 0.35, 0.18, 0.36]],
    wave: [['sawtooth', 90, 220, 0.5, 0.03], ['sawtooth', 240, 70, 0.8, 0.035, 0.45], ['sine', 120, 60, 0.9, 0.12, 0.1]], lost: [['triangle', 440, 200, 0.4, 0.2], ['sine', 160, 60, 0.5, 0.25, 0.1]], tower: [['sine', 330, 660, 0.25, 0.16, 0.3], ['triangle', 880, 990, 0.25, 0.14, 0.5]],
    crab: [['square', 900, 700, 0.05, 0.06], ['square', 900, 700, 0.05, 0.06, 0.1]], over: [['triangle', 392, 196, 0.5, 0.2], ['triangle', 294, 98, 0.8, 0.2, 0.35]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="count" aria-label="Words so far"></span>', dailyLabel: 'Beach of the day',
    badges: [
      { id: 'seven', icon: '🏰', name: 'Spell a word with 7 letters', test: function () { return g.longest.length >= 7; } },
      { id: 'wet3', icon: '💧', name: 'Save 3 blue letters in one word', test: function () { return g.most >= 3; } },
      { id: 'pearl5', icon: '🦪', name: 'Use 5 pearls in a round', test: function () { return g.pearls >= 5; } },
      { id: 'dusk', icon: '🌇', name: 'Spell 24 words in a round', test: function () { return g.n >= 24; } },
      { id: 'nine', icon: '🐋', name: 'Spell a word with 9 letters', test: function () { return g.longest.length >= 9; } },
      { id: 'k50', icon: '👑', name: 'Score 50,000', test: function (r) { return r.score >= 50000; } }
    ],
    start: function (round) { mode = 'play'; g = R.newGame(round.seed, dict); reset(); demo = kit.once('spell') ? easy() : null; tools(); },
    home: function () { mode = 'title'; g = R.newGame(3, dict); reset(); }
  });
  $('play').insertAdjacentHTML('beforeend', '<div id="tools"><button id="crabBtn" aria-label="The crab finds a word"></button><button id="send"></button><button id="digBtn"></button></div>');

  // ---------- where things are ----------
  st.onfit = function () {
    var w = st.w, h = st.h, small = h < 700, foot = small ? 118 : 148, cw = Math.min(w, 520);
    L.s = Math.floor(Math.min((cw - 22) / 5, (h - foot) * 0.44 / 4, 88)); L.cx = w / 2; L.cw = cw;
    L.gy = h - foot; L.top = L.gy - 4 * L.s; L.wy = L.top - L.s * 0.62; L.hz = Math.max(64, Math.min(h * 0.17, L.wy - L.s - 150)); L.sea = L.gy + 16;
    L.cy = L.wy - L.s * 0.6; L.castle = Math.min(cw * 0.29, (L.cy - L.hz + 14) / 1.7);
    K.dropPics();
    var list = [0, 1, 2, 3].map(function (n) { return function () { D.scene(st.w, st.h, L.hz, n); }; }); EndlessKit.warm(list);
  };
  function home(t) { var a = R.where(g, t); return { x: L.cx + (a.x - 2) * L.s, y: L.gy - (a.y + 0.5) * L.s, s: 1 }; }
  function inWord(i) { var n = word.length, s = Math.min(L.s * 0.86, (L.cw - 16) / Math.max(n, 5)); return { x: L.cx + (i - (n - 1) / 2) * s, y: L.wy, s: s / L.s }; }
  function reset() {
    word = []; spr = {}; gone = []; flying = []; busy = surge = wetSand = shake = fell = 0; day = mix = 0; fx.clear(); crab.x = crab.to = 0.7; crab.joy = crab.fear = 0;
    R.tiles(g).forEach(function (t, i) { var p = home(t); spr[t.id] = { x: p.x, y: p.y, s: 0, wait: i * 0.025 }; });
  }

  // ---------- spelling ----------
  function toggle(t) {
    if (mode !== 'play' || busy > 0) return;
    var i = word.indexOf(t);
    if (i >= 0) { word.splice(i, 1); K.sfx('back'); } else if (word.length < 10 && R.text(word.concat(t)).length <= 10) { word.push(t); K.sfx('pick', 0.9 + word.length * 0.07); K.buzz(6); } else return;
    if (demo && demo[word.length - 1] !== t) demo = word.length ? demo : easy();
    tools();
  }
  function clear() { if (!word.length) return; word = []; K.sfx('back'); tools(); }
  function send(byCrab) {
    if (mode !== 'play' || busy > 0) return;
    var from = word.map(function (t) { return { t: t, p: spr[t.id] }; }), e = R.play(g, word, byCrab === true);
    if (!e) { if (word.length) { K.sfx('no'); shake = 0.35; } return; }
    kit.once('spell', true); demo = null; word = []; after(e, from);
  }
  function dig() { if (mode !== 'play' || busy > 0) return; if (word.length) { clear(); return; } var e = R.dig(g); if (e) after(e, []); }
  function after(e, from) {
    var n = from.length, big = e.word && e.word.length >= 6; busy = 1.25; K.sfx(e.word ? 'word' : 'crab', 1 + Math.min(n, 9) * 0.03); if (big) K.sfx('long');
    from.forEach(function (o, i) { flying.push({ ch: o.t.ch, look: look(o.t), pearl: o.t.pearl, hue: o.t.id % 4, x: o.p.x, y: o.p.y, s: o.p.s, t: -i * 0.045, x0: o.p.x, y0: o.p.y }); delete spr[o.t.id]; });
    if (!e.word) e.used.forEach(function (t) { var p = spr[t.id]; if (p) fx.burst(p.x, p.y, 3, ['#f2d495', '#fbe9bd'], 90, 4, 260); delete spr[t.id]; });
    if (e.points) fx.word('+' + e.points.toLocaleString('en'), L.cx, L.wy - L.s * 0.7, true);
    e.gone.forEach(function (t) { var p = spr[t.id]; if (p) gone.push({ ch: t.ch, x: p.x, y: p.y, t: 0, a: 0 }); delete spr[t.id]; });
    e.fresh.forEach(function (t, i) { var p = home(t); spr[t.id] = { x: p.x, y: p.y, s: 0, wait: 0.55 + i * 0.05 }; });
    surge = 1; K.sfx('wave'); crab.joy = e.word ? 1.6 : 0; crab.to = 0.25 + Math.random() * 0.6 * (Math.random() < 0.5 ? -1 : 1);
    var stage = g.n < 9 ? 0 : g.n < 18 ? 1 : g.n < 28 ? 2 : 3; if (stage !== day && mix === 0) { mix = 0.001; day = stage; }
    if (e.tower) { kit.toast('🏰 Tower rebuilt!'); K.sfx('tower'); fx.burst(L.cx, L.cy - L.castle * 0.5, 22, ['#ffcf4a', '#ff6f61', '#5fb8f0', '#fff'], 260, 5, 260); }
    else if (e.gone.length) setTimeout(lose, 480);
    else if (big) kit.toast(e.word.length + ' letters!');
    else if (g.n === 1 && kit.once('blue')) { kit.once('blue', true); setTimeout(function () { if (mode === 'play') kit.toast('💧 Use blue letters before the sea does'); }, 900); }
    else if (e.fresh.some(function (t) { return t.pearl; }) && kit.once('pearl')) { kit.once('pearl', true); kit.toast('🦪 A pearl doubles the word'); }
    tools(); if (g.over) over();
  }
  function lose() { K.sfx('lost'); K.buzz(80); fell = 0.6; crab.fear = 1.6; crab.joy = 0; fx.burst(L.cx + (Math.random() - 0.5) * L.castle * 2, L.cy - L.castle * 0.3, 20, ['#ffe6b0', '#f2c680', '#d39a54'], 190, 6, 380); }
  function over() {
    mode = 'over'; setTimeout(function () { K.sfx('over'); }, 700);
    var best = g.best, c = document.createElement('canvas'), q = c.getContext('2d'), n = best ? best.word.replace('qu', 'q').length : 0, s = Math.min(52, 264 / Math.max(n, 1)), i, letters = best ? best.word.replace('qu', 'q') : '';
    c.width = 560; c.height = 210; c.style.width = '280px'; q.scale(2, 2); q.fillStyle = '#f7dfa9'; q.fillRect(0, 0, 280, 105); q.fillStyle = '#5fd0d6'; q.fillRect(0, 88, 280, 20); for (i = 0; i < 10; i++) A.O(q, i * 32, 88, 19, 5, '#fff'); A.O(q, 140, 100, 160, 9, '#5fd0d6');
    for (i = 0; i < n; i++) A.put(q, D.tile(letters[i], 'dry', false, i % 4, 60), 140 + (i - (n - 1) / 2) * s, 48 + (i % 2 ? 3 : -3), s / 64, (A.rnd(i) - 0.5) * 0.14);
    kit.finish({ score: g.score, title: 'High tide!', quip: g.n + (g.n === 1 ? ' word' : ' words') + (best ? ' · best: ' + best.word + ', ' + best.points.toLocaleString('en') : ''), pic: c, wait: 2300 });
  }
  function tools() {
    var p = word.length ? R.points(g, word) : 0, b = $('send');
    K.text(b, p ? '🌊 ' + R.text(word) + '  +' + p.toLocaleString('en') : word.length ? R.text(word) : 'Pick letters'); b.className = p ? 'ready' : ''; b.setAttribute('aria-disabled', p ? 'false' : 'true');
    K.text($('crabBtn'), '🦀 ' + g.crabs); $('crabBtn').disabled = !g.crabs; K.text($('digBtn'), word.length ? '✕' : '🔄'); $('digBtn').setAttribute('aria-label', word.length ? 'Put the letters back' : 'New letters, but the wave comes'); K.text($('count'), '📖 ' + g.n);
  }
  // The crab puts a good word up; it is worth half, and the player still decides.
  function help() {
    if (mode !== 'play' || busy > 0 || !g.crabs) return;
    var l = R.find(g, 7, 1); if (!l) { dig(); return; }
    g.crabs--; word = l; K.sfx('crab'); crab.joy = 1; busy = 0.6; tools(); setTimeout(function () { if (mode === 'play' && word === l) { busy = 0; send(true); } }, 1000); busy = 1.1;
  }
  // A short word with the blue letter in it, for the hand that shows a new player what to do.
  function easy() { var all = R.tiles(g), blue = all.filter(function (t) { return t.wet; })[0], hit = null; dict.common.some(function (w) { if (w.length !== 4) return false; var l = R.pick(all, w); if (l && (l.indexOf(blue) >= 0)) { hit = l; return true; } return false; }); return hit; }

  $('send').addEventListener('click', send); $('digBtn').addEventListener('click', dig); $('crabBtn').addEventListener('click', help);
  $('stage').addEventListener('pointerdown', function (e) {
    if (mode !== 'play' || e.button > 0) return;
    var hit = null, near = 1e9; R.tiles(g).forEach(function (t) { var i = word.indexOf(t), p = i >= 0 ? inWord(i) : home(t), dx = Math.abs(e.clientX - p.x), dy = Math.abs(e.clientY - p.y), r = p.s * L.s * 0.5; if (dx <= r + 2 && dy <= r + (i >= 0 ? 8 : 2) && dx + dy < near) { near = dx + dy; hit = t; } });
    if (hit) toggle(hit);
  });
  window.addEventListener('keydown', function (e) {
    if (mode !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.toLowerCase();
    if (k === 'enter' || k === ' ') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); if (!e.repeat) send(); } else if (k === 'backspace') { e.preventDefault(); if (word.length) toggle(word[word.length - 1]); } else if (k === 'escape') clear();
    else if (/^[a-z]$/.test(k)) { if (k === 'u' && word.length && word[word.length - 1].ch === 'q') return; var l = R.pick(R.tiles(g).filter(function (t) { return word.indexOf(t) < 0; }), k); if (l) toggle(l[0]); }
  });

  // ---------- every frame ----------
  function look(t) { return t.wet || 'dry'; }
  function go(p, to, dt) { var k = 1 - Math.pow(0.00002, dt); p.x += (to.x - p.x) * k; p.y += (to.y - p.y) * k; p.s += (to.s - p.s) * k; }
  function frame(dt) {
    time += dt; busy = Math.max(0, busy - dt); surge = Math.max(0, surge - dt / 1.5); wetSand = Math.max(surgeAt(), wetSand - dt * 0.25); shake = Math.max(0, shake - dt); fell = Math.max(0, fell - dt); if (mix) { mix += dt * 0.5; if (mix >= 1) mix = 0; }
    crab.joy = Math.max(0, crab.joy - dt); crab.fear = Math.max(0, crab.fear - dt); if (mode === 'play') kit.score(g.score);
    draw(dt);
  }
  function surgeAt() { var t = 1 - surge; return surge <= 0 ? 0 : t < 0.35 ? K.ease(t, 0, 0.35) : 1 - K.ease(t, 0.35, 1); }      // up fast, slowly back
  function water(c, y, amp, speed, color, foam) {
    var x, w = st.w, a = time * speed; c.beginPath(); c.moveTo(0, st.h + 9); for (x = 0; x <= w + 24; x += 24) c.lineTo(x, y + Math.sin(x * 0.016 + a) * amp + Math.sin(x * 0.041 - a * 1.3) * amp * 0.45); c.lineTo(w + 24, st.h + 9); c.closePath(); c.fillStyle = color; c.fill();
    if (foam) { c.beginPath(); for (x = 0; x <= w + 24; x += 24) c.lineTo(x, y + Math.sin(x * 0.016 + a) * amp + Math.sin(x * 0.041 - a * 1.3) * amp * 0.45); c.strokeStyle = foam; c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.stroke(); }
  }
  function sea(c, up) {
    var night = day === 3, deep = night ? '#1d4a86' : day === 2 ? '#4b6fae' : '#1c93b4', i, y = L.sea - up;
    water(c, y - 6, 7, 1.1, night ? 'rgba(90,140,200,.5)' : 'rgba(140,232,232,.55)', 'rgba(255,255,255,.55)');
    water(c, y + 16, 6, 0.8, night ? 'rgba(45,95,165,.72)' : day === 2 ? 'rgba(110,130,200,.7)' : 'rgba(58,190,208,.72)'); water(c, y + 46, 7, 0.6, deep);
    c.globalAlpha = 0.22; for (i = 0; i < 4; i++) { var x = ((A.rnd(i) * 900 + time * (22 + i * 9)) % (st.w + 160)) - 80; A.put(c, D.fish(46 + i * 6, '#0b4a66'), x, L.sea + 62 + (i * 37) % Math.max(20, st.h - L.sea - 60), 1); } c.globalAlpha = 1;
    for (i = 0; i < 12; i++) { c.globalAlpha = 0.25 + 0.25 * Math.sin(time * 1.6 + i * 2); c.fillStyle = '#fff'; c.fillRect(A.rnd(i) * st.w, y + 56 + A.rnd(i + 30) * 90, 16 + A.rnd(i + 8) * 26, 2.4); } c.globalAlpha = 1;
  }
  function back(c, n) { var p = D.scene(st.w, st.h, L.hz, n); c.drawImage(p, 0, 0, st.w, st.h); }
  function draw(dt) {
    var c = st.ctx, i, o, p, k, up = surgeAt() * (R.tide(g.n).rows > 1 ? 1.7 : 1.08) * L.s;
    c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); back(c, mix ? Math.max(0, day - 1) : day); if (mix) { c.globalAlpha = mix; back(c, day); c.globalAlpha = 1; }
    for (i = 0; i < 3; i++) { var gx = ((A.rnd(i + 5) * st.w + time * (26 + i * 9)) % (st.w + 140)) - 70; A.put(c, D.gull(40 - i * 7, Math.floor(time * 3 + i) % 4 === 0 ? 1 : 0), gx, L.hz * (0.42 + i * 0.17) + Math.sin(time + i) * 7, 1); }
    if (mode === 'title') { title(c, dt); fx.draw(c, dt); return; }
    // castle and crab
    var cs = L.castle * 0.62, sx = fell > 0 && !K.calm ? Math.sin(time * 60) * fell * 7 : 0; if (L.castle > 24) { A.put(c, D.castle(g.towers, L.castle), L.cx + sx, L.cy - L.castle * 0.88, 1); crabby(c, dt, cs); }
    // the damp band the last wave left, and the row the next one reaches
    if (wetSand > 0.02) { c.globalAlpha = Math.min(1, wetSand) * 0.5; water(c, L.sea - (R.tide(g.n).rows > 1 ? 1.7 : 1.08) * L.s, 6, 0, '#b98b52'); c.globalAlpha = 1; }
    sea(c, up);
    // the slot where the word is spelled
    k = Math.min(L.cw - 6, Math.max(5.1 * L.s, word.length * inWord(0).s * L.s + 12)); K.box(c, L.cx - k / 2, L.wy - L.s * 0.5, k, L.s, 20); c.fillStyle = 'rgba(120,70,25,.20)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2.5; c.stroke();
    var all = R.tiles(g), late = [], hs = L.s * 0.97, shook = shake > 0 ? Math.sin(time * 55) * shake * 18 : 0;
    all.forEach(function (t) {
      p = spr[t.id]; if (!p) return; var w = word.indexOf(t); if (p.wait > 0) { p.wait -= dt; return; }
      if (w >= 0) { var h = home(t); A.put(c, D.hole(hs), h.x, h.y, 1); go(p, inWord(w), dt); late.push([t, p, w]); } else { go(p, home(t), dt); put(c, t, p, 0); }
    });
    late.forEach(function (l) { l[1].x += shook * dt * 8; put(c, l[0], l[1], 1); });
    // letters on their way to the castle, and letters the sea took
    for (i = flying.length - 1; i >= 0; i--) { o = flying[i]; o.t += dt * 1.9; if (o.t >= 1) { fx.burst(L.cx, L.cy - L.castle * 0.4, 4, ['#ffcf4a', '#fff'], 150, 4, 100); flying.splice(i, 1); continue; } k = Math.max(0, o.t); k = k * k; A.put(c, D.tile(o.ch, o.look, o.pearl, o.hue, L.s * 0.94), o.x0 + (L.cx - o.x0) * k, o.y0 + (L.cy - L.castle * 0.4 - o.y0) * k - Math.sin(k * 3.14) * 34, o.s * (1 - k * 0.7), k * 3); }
    for (i = gone.length - 1; i >= 0; i--) { o = gone[i]; o.t += dt; if (o.t > 2.4) { gone.splice(i, 1); continue; } k = K.ease(o.t, 0.45, 2.2); c.globalAlpha = 1 - K.ease(o.t, 1.6, 2.4); A.put(c, D.tile(o.ch, 1, false, 0, L.s * 0.94), o.x + Math.sin(o.t * 4) * 8, o.y + k * (st.h - o.y), 1 - k * 0.25, Math.sin(o.t * 3) * 0.3 * k); c.globalAlpha = 1; }
    fx.draw(c, dt); guide(c);
  }
  function put(c, t, p, up) {
    var bob = t.wet ? Math.sin(time * 2.4 + t.id) * 2 : 0, last = t.wet === 1 ? 1 + Math.sin(time * 9) * 0.035 : 1; if (t.wet === 1 && !K.calm) A.put(c, D.glow(L.s * 1.9, '40,140,255', 0.8), p.x, p.y, 0.8 + Math.sin(time * 9) * 0.12);
    A.put(c, D.tile(t.ch, look(t), t.pearl, t.id % 4, L.s * 0.94), p.x, p.y + bob, p.s * last, up ? 0 : (A.rnd(t.id) - 0.5) * 0.09);
  }
  function crabby(c, dt, size) { var was = crab.x; crab.x += (crab.to - crab.x) * Math.min(1, dt * 2.4); var go = Math.abs(crab.to - was) > 0.03, y = L.cy - (crab.joy > 0 ? Math.abs(Math.sin(time * 9)) * 12 : 0), x = L.cx + crab.x * L.cw * 0.42; A.put(c, D.crab(Math.max(40, size * 0.8), crab.fear > 0 ? 2 : crab.joy > 0 ? 1 : 0, go ? Math.floor(time * 12) % 2 : 0), x, y - size * 0.18, 1); }
  function guide(c) {
    if (mode !== 'play' || busy > 0) return;
    if (!demo) return;
    var i = 0; while (i < word.length && word[i] === demo[i]) i++; if (word.length > i) return;
    var t = time % 1.2, press = t < 0.7 ? K.ease(t, 0.3, 0.45) : 1 - K.ease(t, 0.7, 0.85), b = $('send').getBoundingClientRect(), p = i < demo.length ? home(demo[i]) : { x: b.left + b.width * 0.6, y: b.top + 22 }; K.hand(c, p.x + 8, p.y + 6, 84, press, 0.95);
  }
  // The name of the game lies on the beach in letters, and the waves reach for the last row.
  function title(c, dt) {
    var small = st.h < 700, s = Math.min(L.cw / 5.5, small ? 62 : 84), y = L.hz + s * (small ? 0.75 : 0.95), up = (0.5 + 0.5 * Math.sin(time * 0.8)) * 34;
    var low = st.h - (small ? 215 : 262), size = Math.max(40, Math.min(L.cw * 0.3, (low - y - s * 1.7) * 0.62)); L.seaWas = L.sea; L.sea = low + 50; sea(c, up); L.sea = L.seaWas;
    'SHORE'.split('').forEach(function (h, i) { one(h, L.cx + (i - 2) * s, y, i); }); 'THING'.split('').forEach(function (h, i) { one(h, L.cx + (i - 2) * s, y + s * 1.02, i + 5); });
    function one(ch, x, yy, i) { var wet = [0, 0, 3, 0, 0, 2, 0, 0, 0, 3][i], on = K.ease(time - i * 0.07, 0, 0.35); A.put(c, D.tile(ch.toLowerCase(), wet || 'dry', i === 6, i % 4, s * 0.96), x, yy + Math.sin(time * 2 + i * 0.7) * 3 - (1 - on) * 40, on, (A.rnd(i + 3) - 0.5) * 0.16); }
    A.put(c, D.castle(5, size), L.cx, low - size * 0.62, 1); A.put(c, D.crab(size * 0.42, Math.sin(time * 0.9) > 0.3 ? 1 : 0, Math.floor(time * 6) % 2), L.cx + Math.sin(time * 0.5) * L.cw * 0.3, low + 2 - Math.abs(Math.sin(time * 5)) * 5, 1);
  }
  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, layout: L, home: home, dict: dict, spell: function (l) { word = l; tools(); send(); }, set: function (l) { word = l; tools(); }, busy: function () { return busy; } };
})();
