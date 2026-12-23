/* Draw the Line: screens, the map and the finger. The rules are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules, K = window.RaceKit, N = R.LEVELS.length;
  var $ = function (id) { return document.getElementById(id); };
  var save = K.saves('drawtheline.v1', function (stars, best, n) { return R.points(n, best); });
  var st = K.stage($('stage')), screen = 'title', phase = '', level = 1, lv = null, raw = [], race = null, clock = 0, wait = 0,
    last = 0, raf = 0, down = false, finger = null, map = null, bare = null, view = { x: 0, y: 0, k: 1 }, marks = [], bits = [], frameDt = 0, got = 0, counted = -1, hinted = 0;
  var LOOKS = [
    { grass: '#79bf5d', dark: '#6cb152', road: '#5d6270', kerb: '#f5efe2', trees: ['🌳', '🌲', '🌻'] },
    { grass: '#e3c583', dark: '#d8b872', road: '#6d6470', kerb: '#fff6e0', trees: ['🌵', '🌴', '🌵'] },
    { grass: '#dfeaf2', dark: '#cfdde8', road: '#59657a', kerb: '#e07a6a', trees: ['🌲', '⛄', '🌲'] }
  ];
  function look() { return LOOKS[Math.floor((level - 1) / 5) % 3]; }
  function seeded(n) { var v = Math.sin(n * 127.1 + level * 311.7) * 43758.5453; return v - Math.floor(v); }

  // ---------- the map: drawn once per level and size ----------
  function layer(paint) {
    var cv = document.createElement('canvas'), dpr = st.dpr, c = cv.getContext('2d');
    cv.width = Math.round(st.w * dpr); cv.height = Math.round(st.h * dpr);
    c.setTransform(dpr * view.k, 0, 0, dpr * view.k, dpr * view.x, dpr * view.y);
    paint(c); return cv;
  }
  function trace(c, pts) { c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); }
  function build() {
    if (!lv) return;
    var top = 62;
    view.k = Math.min(st.w / R.W, (st.h - top - 6) / R.H);
    view.x = (st.w - R.W * view.k) / 2; view.y = top + (st.h - top - 6 - R.H * view.k) / 2;
    var L = look(), x0 = -view.x / view.k, x1 = x0 + st.w / view.k, y0 = -view.y / view.k, y1 = y0 + st.h / view.k;
    function grass(c) {
      c.fillStyle = L.grass; c.fillRect(x0, y0, x1 - x0, y1 - y0);
      c.fillStyle = L.dark;
      for (var y = Math.floor(y0 / 60) * 60; y < y1; y += 60) c.fillRect(x0, y, x1 - x0, 30);
    }
    bare = layer(function (c) { grass(c); ends(c); });
    map = layer(function (c) {
      grass(c);
      c.lineCap = 'round'; c.lineJoin = 'round';
      trace(c, lv.road); c.lineWidth = lv.w + 9; c.strokeStyle = 'rgba(0,0,0,.18)'; c.stroke();
      c.lineWidth = lv.w + 5; c.strokeStyle = L.kerb; c.stroke();
      c.lineWidth = lv.w; c.strokeStyle = L.road; c.stroke();
      c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.35)'; c.setLineDash([9, 12]); c.stroke(); c.setLineDash([]);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000';
      for (var i = 0; i < 70; i++) {
        var x = x0 + seeded(i) * (x1 - x0), y = seeded(i + 200) * R.H, near = lv.road.some(function (p) { return R.dist(x, y, p[0], p[1]) < lv.w / 2 + 20; });
        if (!near) { c.font = 20 + seeded(i + 90) * 10 + 'px system-ui'; c.fillText(L.trees[i % 3], x, y); }
      }
      ends(c);
    });
  }
  function ends(c) {
    var e = lv.p[lv.p.length - 1];
    for (var i = 0; i < 6; i++) for (var j = 0; j < 6; j++) {
      var x = -21 + i * 7, y = -21 + j * 7;
      if ((x + 3.5) * (x + 3.5) + (y + 3.5) * (y + 3.5) > 460) continue;
      c.fillStyle = (i + j) % 2 ? '#fff' : '#222'; c.fillRect(e[0] + x, e[1] + y, 7, 7);
    }
    c.font = '26px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText('🏁', e[0], e[1] - 6);
  }

  // The car from above, nose along dir.
  function car(c, x, y, dir) {
    c.save(); c.translate(x, y); c.rotate(dir); c.scale(1.5, 1.5);
    c.fillStyle = 'rgba(0,0,0,.3)'; K.box(c, -11, -6, 24, 15, 4); c.fill();
    c.fillStyle = '#1c1c22'; [[-9, -9], [5, -9], [-9, 5.5], [5, 5.5]].forEach(function (w) { c.fillRect(w[0], w[1], 6, 3.5); });
    c.fillStyle = '#e4402f'; K.box(c, -12, -7, 25, 14, 5); c.fill();
    c.fillStyle = '#fff'; c.fillRect(-12, -1.6, 25, 3.2);
    c.fillStyle = '#22303f'; K.box(c, -5, -5, 10, 10, 3); c.fill();
    if (phase === 'race' && down) { c.fillStyle = '#ffdf5a'; c.fillRect(-14, -6, 3, 4); c.fillRect(-14, 2, 3, 4); }
    c.restore();
  }

  function draw() {
    var c = st.ctx, fog = 0;
    if (lv.hide && phase === 'draw') fog = Math.max(0, Math.min(1, (clock - lv.hide) / 0.5));
    c.drawImage(map, 0, 0, st.w, st.h);
    if (fog) { c.globalAlpha = fog; c.drawImage(bare, 0, 0, st.w, st.h); c.globalAlpha = 1; }
    c.save(); c.translate(view.x, view.y); c.scale(view.k, view.k);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = 'round'; c.lineJoin = 'round';
    c.globalAlpha = 1 - fog;
    if (counted !== raw.length) { counted = raw.length; got = R.passed(lv, raw.length > 1 ? R.resample(raw, R.STEP) : raw); }
    var t = race ? race.t : clock;
    lv.flags.forEach(function (f, i) {
      c.fillStyle = i < got ? '#ffcf4a' : 'rgba(255,255,255,.28)'; c.strokeStyle = '#fff'; c.lineWidth = 2;
      c.beginPath(); c.arc(f[0], f[1], 9, 0, 7); c.fill(); c.stroke();
      c.font = '900 11px system-ui'; c.fillStyle = i < got ? '#2b2622' : '#fff'; c.fillText(i < got ? '✓' : i + 1, f[0], f[1] + 0.5);
    });
    lv.things.forEach(function (o, k) {
      var p = R.place(o, t), used = race && race.done[k];
      c.fillStyle = '#000';
      if (o[0] === 'oil') { c.fillStyle = '#1d1a2b'; c.beginPath(); c.ellipse(p[0], p[1], 24, 19, 0.4, 0, 7); c.fill(); c.fillStyle = '#6a5aa8'; c.beginPath(); c.ellipse(p[0] - 6, p[1] - 5, 9, 5, 0.4, 0, 7); c.fill(); }
      else if (o[0] === 'boost') { c.globalAlpha *= used ? 0.4 : 1; c.fillStyle = '#2f8fe0'; K.box(c, p[0] - 17, p[1] - 17, 34, 34, 8); c.fill(); c.font = '24px system-ui'; c.fillStyle = '#000'; c.fillText('⚡', p[0], p[1] + 1); c.globalAlpha = 1 - fog; }
      else { c.globalAlpha *= used ? 0.35 : 1; c.font = (o[0] === 'rock' ? 30 : 28) + 'px system-ui'; c.fillText(o[0] === 'rock' ? '🪨' : '🐑', p[0], p[1]); c.globalAlpha = 1 - fog; }
    });
    c.globalAlpha = 1;
    // the line: while racing, red where the car is going too fast for it
    if (race) {
      var pts = race.line.pts, from = Math.floor(race.d / R.STEP);
      c.lineWidth = 5;
      for (var pass = 0; pass < 2; pass++) {
        c.beginPath();
        for (var i = from; i < pts.length - 1; i++) {
          if ((phase === 'race' && R.strain(race, i) > 1) !== (pass === 1)) continue;
          c.moveTo(pts[i][0], pts[i][1]); c.lineTo(pts[i + 1][0], pts[i + 1][1]);
        }
        c.strokeStyle = pass ? '#ff3b2f' : '#fff27a'; c.lineWidth = pass ? 7 : 5; c.stroke();
      }
      c.strokeStyle = 'rgba(20,20,28,.55)'; c.lineWidth = 2.5;
      c.beginPath(); marks.forEach(function (m) { c.moveTo(m[0], m[1]); c.lineTo(m[2], m[3]); }); c.stroke();
    } else if (raw.length > 1) { trace(c, raw); c.strokeStyle = '#fff27a'; c.lineWidth = 5; c.stroke(); }
    var s = lv.p[0], s2 = lv.road[4], dir = Math.atan2(s2[1] - s[1], s2[0] - s[0]);
    if (!race) {
      if (!raw.length) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(s[0], s[1], 22 + 5 * Math.sin(clock * 6), 0, 7); c.stroke(); }
      else if (!down) { var q = raw[raw.length - 1]; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(q[0], q[1], 12 + 4 * Math.sin(clock * 6), 0, 7); c.stroke(); }
      car(c, s[0], s[1], dir);
    } else {
      car(c, race.x, race.y, phase === 'go' ? dir : race.dir + (race.spin > 0 ? race.spin * 11 : Math.min(0.5, race.slip * 1.3)));
      if (race.spin > 0) { c.font = '24px system-ui'; c.fillStyle = '#000'; c.fillText('💫', race.x, race.y - 24); }
    }
    if (race && phase === 'race' && race.slip > 0.05) K.burst(bits, race.x, race.y, 1, '#f1eee6', 30, 3);
    K.puffs(c, bits, frameDt);
    c.restore();
    // time left to draw
    if (phase === 'draw') {
      var part = Math.max(0, 1 - clock / lv.time);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, st.w, 6);
      c.fillStyle = part < 0.3 ? '#ff5a4a' : '#ffcf4a'; c.fillRect(0, 0, st.w * part, 6);
    }
    K.text($('time'), phase === 'draw' ? '✏️ ' + Math.max(0, Math.ceil(lv.time - clock)) : '⏱️ ' + (race ? race.t : 0).toFixed(1));
  }

  // ---------- the finger ----------
  function spot(e) { return [(e.clientX - view.x) / view.k, (e.clientY - view.y) / view.k]; }
  function add(p) {
    p = [Math.max(6, Math.min(R.W - 6, p[0])), Math.max(6, Math.min(R.H - 6, p[1]))];
    var q = raw[raw.length - 1];
    if (q && R.dist(p[0], p[1], q[0], q[1]) < 3) return;
    raw.push(p);
    if (R.reaches(lv, raw)) return ready();
    var e = lv.p[lv.p.length - 1];
    if (R.dist(p[0], p[1], e[0], e[1]) < R.HOME && !hinted) { hinted = 1; toast('Pass every number!'); K.sfx('bad'); }
  }
  $('stage').addEventListener('pointerdown', function (e) {
    if (finger !== null || screen !== 'play') return;
    e.preventDefault();
    if (phase === 'draw') {
      var p = spot(e), q = raw[raw.length - 1], s = lv.p[0];
      if (q && R.dist(p[0], p[1], q[0], q[1]) < R.START) { /* go on from where the line stopped */ }
      else if (R.dist(p[0], p[1], s[0], s[1]) < R.START) { raw = [s.slice()]; hinted = 0; }
      else { toast(q ? 'Go on from the circle' : 'Start at the car'); return; }
    }
    finger = e.pointerId; down = true;
    try { $('stage').setPointerCapture(finger); } catch (x) { /* already gone */ }
  });
  $('stage').addEventListener('pointermove', function (e) {
    if (e.pointerId !== finger || phase !== 'draw') return;
    var all = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    (all.length ? all : [e]).forEach(function (m) { if (phase === 'draw') add(spot(m)); });
  });
  function up(e) { if (e.pointerId === finger) { finger = null; down = false; } }
  $('stage').addEventListener('pointerup', up); $('stage').addEventListener('pointercancel', up);
  function key(on) { return function (e) { if (screen === 'play' && phase !== 'draw' && (e.key === ' ' || e.key === 'ArrowDown')) { if (phase !== 'end') e.preventDefault(); down = on; } }; }
  window.addEventListener('keydown', key(true)); window.addEventListener('keyup', key(false));

  // ---------- a level ----------
  function toast(text) { var t = $('toast'); t.textContent = text; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); }
  function show(name) {
    screen = name; if (name === 'title') document.body.classList.remove('driving');
    ['title', 'play'].forEach(function (n) { $(n).classList.toggle('show', n === name); });
    if (name === 'title') { K.grid($('levels'), save, N, start); $('titleStars').textContent = save.total() ? '⭐ ' + save.total() + '/' + N * 3 + '   🏅 ' + save.points().toLocaleString('en') : ''; }
  }
  function start(n) {
    level = n; lv = R.LEVELS[n - 1]; raw = []; race = null; clock = 0; hinted = 0; counted = -1; bits = []; phase = 'draw'; down = false; finger = null;
    open(); toast(lv.hide ? 'Remember the road!' : 'Draw!');
  }
  function open() {
    $('lvl').textContent = level + '/' + N;
    $('result').classList.remove('show'); document.body.classList.add('driving');
    show('play'); st.fit();
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  // The line is done (or the time is up): off it goes.
  function ready() {
    race = R.newRace(level, raw); marks = []; phase = 'go'; wait = 0.45; down = false; finger = null;
    toast('Hold to brake'); K.sfx('go');
  }
  function frame(now) {
    if (screen !== 'play' || phase === 'end') return;
    st.tick((now - last) / 1000);
    advance(Math.min(0.05, (now - last) / 1000)); last = now;
    if (phase !== 'end') raf = requestAnimationFrame(frame);
  }
  function advance(dt) {
    frameDt = dt;
    if (phase === 'draw') {
      clock += dt;
      if (clock >= lv.time) { if (raw.length > 8) ready(); else over(); }
    } else if (phase === 'go') { if ((wait -= dt) <= 0) phase = 'race'; }
    else if (phase === 'race') {
      for (var left = dt; left > 0 && !race.over; left -= 1 / 120) {
        var ox = race.x, oy = race.y;
        R.step(race, Math.min(left, 1 / 120), down);
        if (race.slip > 0.02 || (down && race.v > 60)) marks.push([ox, oy, race.x, race.y]);
      }
      race.events.splice(0).forEach(function (e) {
        if (e.type === 'spin' || e.type === 'crash') K.burst(bits, race.x, race.y, 18, '#f1eee6', 90, 4);
        if (e.type === 'spin') { toast('Too fast!'); K.sfx('skid'); }
        else if (e.type === 'crash') { toast(e.kind === 'sheep' ? 'Baa!' : 'Bonk!'); K.sfx('crash'); }
        else if (e.type === 'boost') K.sfx('good');
        else if (e.type === 'oil') K.sfx('bad');
        else if (e.type === 'over') over();
        if ((e.type === 'spin' || e.type === 'crash') && navigator.vibrate) navigator.vibrate(60);
      });
    }
    K.engine(phase === 'race' && !race.over && race.spin <= 0 ? 0.1 + 0.9 * race.v / R.VMAX : 0);
    draw();
  }
  function over() {
    phase = 'end';
    var mine = race, n = race ? R.stars(race) : 0, top = n > 0 && save.win(level, n, Math.round(race.t * 100) / 100, R.points(level, race.t));
    $('resTitle').textContent = n === 3 ? 'What a line!' : n ? 'Finished!' : race ? 'You ran out of line!' : 'Time’s up!';
    $('resStars').innerHTML = [1, 2, 3].map(function (k) { return k <= n ? '⭐' : '<i>⭐</i>'; }).join('');
    $('resQuip').textContent = !n ? (race ? 'Draw past every number, all the way to the flag.' : 'Put your finger on the car and draw.') :
      n === 3 ? '' : race.spins ? 'Brake where the line turns red.' : 'A shorter line with softer bends is faster.';
    $('resInfo').textContent = n ? '⏱️ ' + race.t.toFixed(1) + ' s   ⭐⭐⭐ ' + lv.gold.toFixed(1) + ' s   🏅 ' + R.points(level, race.t) + ' points' + (top ? '   🎉 New best!' : '') : '';
    $('nextBtn').hidden = !n || level === N; $('sameBtn').hidden = !n || n === 3;
    K.sfx(n ? 'lap' : 'bad');
    setTimeout(function () { if (race !== mine || phase !== 'end' || screen !== 'play') return; $('result').classList.add('show'); document.body.classList.remove('driving'); if (window.Leaderboard) { Leaderboard.poll(); Leaderboard.compare($('resCompare'), 'best'); } if (window.Mailbox) Mailbox.finished(); }, 500);
  }

  st.onfit = function () { build(); if (lv && screen === 'play') draw(); };
  $('playBtn').addEventListener('click', function () { start(K.next(save, N)); });
  $('nextBtn').addEventListener('click', function () { start(level + 1); });
  $('retryBtn').addEventListener('click', function () { start(level); });
  $('sameBtn').addEventListener('click', function () { ready(); open(); });
  $('backBtn').addEventListener('click', function () { phase = ''; K.engine(0); show('title'); });
  document.addEventListener('visibilitychange', function () { last = performance.now(); });
  K.muteButton($('muteBtn'));
  show('title');

  // For tests: the state, and moving the clock by hand.
  window.__game = { start: start, advance: advance, view: view, race: function () { return race; }, phase: function () { return phase; }, pause: function () { cancelAnimationFrame(raf); } };
})();
