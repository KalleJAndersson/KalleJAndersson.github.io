/* Twist & Purl: screens, taps and what moves (its badges give Hall of Fame points: SECRET in shared/tools/badgebook.js, add new ones last). Rules in rules.js, pictures in draw.js, Grandma's words in lines.js.
 * js/gate.js loads this only for players who have met Grandma in their cabin. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw, A = window.Art, G = window.Grandma, Y = window.Granny, L = window.KnitLines, LEVELS = window.LEVELS;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), b = null, x = {}, run = null, m = null, round = null, held = false, dirty = true, fresh = true, layer = document.createElement('canvas');
  var secs = 0, idle = 0, helped = false, turn = null, ended = 0, puffs = [], hot = null, glow = null, zone = 0, last = {};

  K.sounds({
    on: [['triangle', 420, 560, 0.09, 0.2], ['sine', 1100, 1500, 0.06, 0.05, 0.03]], off: [['triangle', 520, 360, 0.1, 0.16]], no: [['triangle', 190, 150, 0.1, 0.18]],
    pom: [['sine', 660, 990, 0.12, 0.16]], help: [['sine', 520, 780, 0.14, 0.14], ['sine', 780, 1040, 0.18, 0.12, 0.12]],
    win: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]]
  });
  function say(kind) {
    var all = L[G.temper() - 1][kind], left = all.filter(function (l) { return l !== last[kind]; });
    last[kind] = left[Math.floor(Math.random() * left.length)];
    return G.fill(last[kind]);
  }

  // A small board on the cards that explain something new.
  function sample(q, cross) {
    var s = { n: q.n, rows: q.rows, top: q.top, goal: [], buttons: q.buttons || [], dyes: q.dyes || [], holes: q.holes || [], pins: q.pins || [] }, cv = document.createElement('canvas'), c = cv.getContext('2d'), w = 200, h = 150;
    s.goal = s.top; var y = R.run(s, cross || {}), z = D.measure(s, w, 14, h); s.goal = y.color[s.rows];
    cv.width = w * 2; cv.height = h * 2; cv.style.width = w + 'px'; c.scale(2, 2); D.panel(c, z, q.zone); D.wool(c, s, cross || {}, y, z);
    s.goal.forEach(function (i, k) { D.pom(c, z.x + k * z.gx, z.end + z.pom * 0.9, z.pom, i, true, 0); });
    return cv;
  }
  var TWISTS = {
    2: function () { return { pic: sample({ zone: 0, n: 3, rows: 2, top: [0, 1, 2] }, { '0,0': true }), text: 'Tap between two strands to cross them. The fewest crossings give three stars.' }; },
    7: function () { return { pic: sample({ zone: 1, n: 3, rows: 2, top: [1, 0, 2], buttons: [[0, 0, 0]] }, { '0,0': true }), text: 'The wool under a button must have the button’s colour.' }; },
    13: function () { return { pic: sample({ zone: 2, n: 2, rows: 2, top: [3, 5], holes: [[0, 0]] }, { '1,0': true }), text: 'Moths! Nothing can cross at a hole.' }; },
    19: function () { return { pic: sample({ zone: 3, n: 2, rows: 2, top: [0, 1], pins: [[0, 0]] }), text: 'Grandma has pinned these two. They stay crossed.' }; },
    25: function () { return { pic: sample({ zone: 4, n: 2, rows: 2, top: [2, 1], dyes: [[0, 0, 0]] }), text: 'Dye! The wool changes colour here.' }; }
  };
  var kit = window.LevelKit.create({
    levels: 36, extra: 6, gate: 76, word: 'Pattern', zones: ['🧣 Scarves', '🧤 Mittens', '👒 Hats', '🧦 Socks', '🧥 Jumpers', '🛏️ Blankets'],
    hud: '<span id="used"></span><button id="undoBtn" aria-label="Unpick it all">↺</button>',
    twist: function (n) { return TWISTS[n] && TWISTS[n](); },
    badges: [
      { id: 'first', icon: '🧶', name: 'Your first pattern', test: function (r) { return r.won; } },
      { id: 'neat', icon: '🪡', name: 'Ten patterns with three stars', test: function (r, k) { return k.perfect() >= 10; } },
      { id: 'quick', icon: '⚡', name: 'Three stars in under ten seconds, from pattern 7 on', test: function (r) { return (r.round.n > 6) && r.stars === 3 && r.secs < 10; } },
      { id: 'awful', icon: '😤', name: 'Three stars with Grandma at her very worst', test: function (r) { return r.stars === 3 && G.temper() === 5; } },
      { id: 'moth', icon: '🦋', name: 'All the hats, moths and all', test: function (r, k) { return zoneDone(k, 13); } },
      { id: 'dye', icon: '🎨', name: 'All the jumpers', test: function (r, k) { return zoneDone(k, 25); } },
      { id: 'all', icon: '👵', name: 'Every pattern in Grandma’s book', test: function (r, k) { return k.won() >= 36; } },
      { id: 'gold', icon: '👑', name: 'Three stars on all 36 patterns', test: function (r, k) { return k.perfect() >= 36; } }
    ],
    home: function () { b = null; dirty = true; puffs = []; zone = Math.min(5, Math.floor((Math.min(36, kit ? kit.next() : 1) - 1) / 6)); },
    start: function (r, wait) {
      round = r; held = wait; b = LEVELS[r.n - 1]; x = {}; zone = r.extra ? (r.n - 37) % 6 : Math.floor((r.n - 1) / 6);
      secs = idle = ended = 0; helped = false; turn = hot = glow = null; puffs = []; run = R.run(b, x); dirty = fresh = true;
      talk(say('start')); hud();
    }
  });
  function zoneDone(k, from) { for (var n = from; n < from + 6; n++) if (!k.starsOf(n)) return false; return true; }
  function hud() { K.text($('used'), '✕ ' + R.count(x) + ' / ' + b.par); $('used').setAttribute('aria-label', R.count(x) + ' crossings. Three stars: ' + b.par); kit.info(round.name); }

  // ---------- Grandma, below the board: a tap asks her for help ----------
  $('play').insertAdjacentHTML('beforeend', '<div id="gran"><button id="granBtn" aria-label="Ask Grandma for help"><span id="granFace"></span><i>?</i></button><div id="granSays" role="status"><span></span><button id="yesBtn" hidden>🪡 Show me</button></div></div>');
  function talk(line, ask, mood) { K.text($('granSays').firstChild, line); $('yesBtn').hidden = !ask; $('granFace').innerHTML = G.face(mood || G.look(ask ? 'idle' : 'start')); }
  $('granBtn').addEventListener('click', function () { if (playable()) { if (helped) help(); else talk(say('offer'), true); } });
  $('yesBtn').addEventListener('click', function () { if (playable()) help(); });
  function help() {
    var h = R.hint(b, x); if (!h) return;
    helped = true; K.sfx('help'); glow = { r: h.r, g: h.g, t: 0 }; cross(h.r, h.g); if (!ended) talk(say('helped'), false, G.look('right'));
  }
  $('undoBtn').addEventListener('click', function () { if (playable() && R.count(x)) { x = {}; changed(); K.sfx('off'); } });
  $('homeBtn').insertAdjacentHTML('afterend', '<a class="link" href="../cabin.html">🏡 My cabin</a>');
  document.querySelector('#title .under').insertAdjacentHTML('beforeend', '<a class="pill" id="cabinBtn" href="../cabin.html" aria-label="My cabin">🏡</a>');

  document.querySelector('#title .under').insertAdjacentHTML('afterend', '<p id="why"><b>🧶 Help Grandma and win badges.</b> The rounds give no points.</p>');

  // ---------- taps ----------
  function playable() { return b && !held && !ended && !kit.busy(); }
  function spotAt(e) {
    var g = Math.floor((e.clientX - m.x) / m.gx), r = Math.floor((e.clientY - m.y) / m.gy);
    if (e.clientX < m.x && e.clientX > m.x - m.gx * 0.5) g = 0; if (g === b.n - 1 && e.clientX < m.x + m.gx * (b.n - 0.5)) g = b.n - 2;
    return r >= 0 && r < b.rows && g >= 0 && g < b.n - 1 ? { r: r, g: g } : null;
  }
  $('stage').addEventListener('pointerdown', function (e) { if (!playable() || !m) return; var s = spotAt(e); if (s) cross(s.r, s.g); });
  $('stage').addEventListener('pointermove', function (e) { hot = e.pointerType === 'mouse' && playable() && m ? spotAt(e) : null; });
  function cross(r, g) {
    var did = R.tap(b, x, r, g); idle = 0;
    if (!did) { K.sfx('no'); K.buzz(12); return; }
    K.sfx(did, 0.9 + r * 0.05); K.buzz(8); turn = { r: r, g: g, on: did === 'on', t: K.calm ? 1 : 0 }; changed();
  }
  function changed() {
    var was = run.ends.filter(Boolean).length; run = R.run(b, x); fresh = true; hud();
    if (run.done) { ended = 1.5; talk('…', false, G.look('right')); setTimeout(function () { K.sfx('win'); }, 180); } else if (run.ends.filter(Boolean).length > was) K.sfx('pom');
  }
  function finish() {
    var used = R.count(x), s = R.stars(b.par, used, helped), box = document.createElement('div'); box.id = 'made';
    box.appendChild(D.garment(b, x, run, zone)); box.appendChild(Y.card(say(['one', 'two', 'three'][s - 1]), G.look(s === 3 ? 'win' : s === 2 ? 'right' : 'lose')));
    kit.finish({ won: true, stars: s, secs: secs, title: s === 3 ? 'Knitted!' : s === 2 ? 'Nearly neat!' : 'Finished!', pic: box, quip: '✕ ' + used + ' · ★★★ ' + b.par + (helped ? ' · Grandma helped' : '') });
  }

  // ---------- drawing ----------
  st.onfit = function () { dirty = fresh = true; K.dropPics(); };
  var chair = null, chairMood = 0;
  function drawTitle(c, dt, time) {
    var a = $('title').querySelector('h1').getBoundingClientRect().bottom, z = $('playBtn').getBoundingClientRect().top, k = Math.min(1.5, (z - a - 18) / 300), floor = z - 12;
    if (dirty) { st.still(function (q) { D.room(q, st.w, st.h, zone); q.fillStyle = 'rgba(40,12,22,.35)'; q.fillRect(0, floor - 26 * k, st.w, st.h); K.oval(q, st.w / 2, floor - 4 * k, 210 * k, 26 * k, '#e8b7a0'); K.oval(q, st.w / 2, floor - 5 * k, 180 * k, 20 * k, '#c4566a'); K.oval(q, st.w / 2, floor - 6 * k, 140 * k, 14 * k, '#f4e6cc'); }); dirty = false; }
    st.paint();
    if (!chair || chairMood !== G.temper()) { chairMood = G.temper(); chair = Y.picture(Y.chair(G.look('start')), Y.CHAIR.w, Y.CHAIR.h); }
    var w = Y.CHAIR.w * k, h = Y.CHAIR.h * k, side = Math.min(st.w / 2 - 50 * k, 165 * k);
    c.save(); c.translate(st.w / 2 - 28 * k, floor); c.rotate(K.calm ? 0 : Math.sin(time * 1.5) * 0.035); if (chair.complete) c.drawImage(chair, -w / 2, -h, w, h); c.restore();
    D.basket(c, st.w / 2 + side, floor + 6 * k, 0.86 * k);
  }
  function frame(c, dt, time) {
    if (dirty) { m = D.measure(b, st.w, 62, $('gran').getBoundingClientRect().top - 4); st.still(function (q) { D.room(q, st.w, st.h, zone); D.panel(q, m, zone); }); dirty = false; }
    if (!held && !ended && !kit.busy()) { secs += dt; idle += dt; }
    if (turn) { fresh = true; if (turn.t >= 1) turn = null; }
    if (fresh) {
      var W = Math.round(st.w * st.dpr), H = Math.round(st.h * st.dpr), q = layer.getContext('2d'); if (layer.width !== W || layer.height !== H) { layer.width = W; layer.height = H; }
      q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W, H); q.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      D.wool(q, b, x, run, m, turn && { r: turn.r, g: turn.g, on: turn.on, t: K.ease(turn.t, 0, 1) }); fresh = !!turn;
      if (turn) turn.t = Math.min(1, turn.t + dt / 0.17);
    }
    st.paint(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(layer, 0, 0, st.cv.width, st.cv.height); c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    var r, g, i;
    if (!ended) for (r = 0; r < b.rows; r++) for (g = 0; g < b.n - 1; g++) if (!R.why(b, r, g) && !x[R.key(r, g)]) D.spot(c, m.x + (g + 0.5) * m.gx, m.y + (r + 0.5) * m.gy, Math.min(9, m.w * 0.42), hot && hot.r === r && hot.g === g);
    for (i = 0; i < b.n; i++) D.pom(c, m.x + i * m.gx, m.end + m.pom * 0.95, m.pom, b.goal[i], run.ends[i], K.calm ? 0 : time);
    if (glow) { glow.t += dt; if (glow.t > 1.2) glow = null; else { c.globalAlpha = 1 - glow.t / 1.2; A.ring(c, m.x + (glow.g + 0.5) * m.gx, m.y + (glow.r + 0.5) * m.gy, m.gx * (0.4 + glow.t * 0.4), '#ffd23f', 6); c.globalAlpha = 1; } }
    if (round.n === 1 && !held && !ended && idle > 0.8) { var h = R.hint(b, x), t = (time * 0.8) % 1; if (h) K.hand(c, m.x + (h.g + 0.5) * m.gx, m.y + (h.r + 0.5) * m.gy, 84, t > 0.35 && t < 0.65 ? 1 : 0); }
    if (ended > 0) {
      var before = ended; ended -= dt;
      for (i = 0; i < b.n; i++) { var when = 1.3 - i * 0.09; if (before > when && ended <= when) K.burst(puffs, m.x + i * m.gx, m.end + m.pom, 9, [D.COLORS[b.goal[i]][0], D.COLORS[b.goal[i]][2], '#fff'], 210, 5, 120); }
      if (ended <= 0) { ended = -1; finish(); }
    }
    K.puffs(c, puffs, dt);
  }
  var loop = K.loop(function (dt, time) { if (b) frame(st.ctx, dt, time); else if ($('title').classList.contains('show')) drawTitle(st.ctx, dt, time); }, st);
  st.fit(); kit.home(); loop.start();
  window.__game = { kit: kit, state: function () { return { b: b, x: x, m: m, run: run }; }, at: function (r, g) { return [m.x + (g + 0.5) * m.gx, m.y + (r + 0.5) * m.gy]; } };
})();
