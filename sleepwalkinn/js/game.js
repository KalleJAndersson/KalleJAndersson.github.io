/* Sleepwalk Inn: screens, the tray, dragging and drawing. Rules in rules.js, hotels in levels.js, looks in draw.js, the frame in shared/levelkit.js. */
(function () {
  'use strict';
  var R = window.Rules, V = window.Levels, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var PACE = 0.62, FAST = 3;      // seconds for one room; how much quicker the hurry button makes it
  var st = K.stage($('stage')), fx = EndlessFx(), time = 0, dirty = true, zone = 0, mode = 'title', round = null, L = V.LEVELS[4], b = null, held = false;
  var props = {}, n = null, clock = 0, going = false, fast = false, ended = 0, moved = 0, tries = 0, keep = null, memo = null, squash = {}, spin = {}, drag = null, picked = '', hover = null, marks = [], zz = 0, demoAt = 0, hint = 0;
  var NAMES = { L: 'Ladder', M: 'Mattress', P: 'Ironing board', T: 'Folding screen', U: 'Umbrella', R: 'Rug' };
  K.sounds({
    pick: [['triangle', 520, 700, 0.06, 0.12]], put: [['triangle', 300, 180, 0.09, 0.22], ['sine', 700, 900, 0.06, 0.07, 0.03]], back: [['triangle', 420, 260, 0.08, 0.12]], no: [['square', 180, 140, 0.1, 0.06]],
    go: [['sine', 392, 392, 0.35, 0.12], ['sine', 330, 330, 0.35, 0.12, 0.22], ['sine', 262, 262, 0.7, 0.13, 0.44]], step: [['sine', 150, 100, 0.05, 0.05]],
    soft: [['sine', 220, 520, 0.2, 0.18], ['sine', 330, 700, 0.18, 0.08, 0.08]], bump: [['triangle', 150, 55, 0.2, 0.36], ['square', 300, 130, 0.12, 0.06, 0.03]], stir: [['sine', 520, 780, 0.12, 0.12], ['sine', 780, 620, 0.2, 0.1, 0.12]], woke: [['square', 330, 220, 0.16, 0.08], ['square', 262, 150, 0.36, 0.09, 0.15]],
    squeak: [['sawtooth', 640, 1180, 0.12, 0.05], ['sawtooth', 1180, 700, 0.14, 0.05, 0.11]], door: [['sine', 260, 420, 0.3, 0.08]], turn: [['sine', 300, 240, 0.08, 0.05]], screen: [['triangle', 420, 300, 0.09, 0.1]], umbrella: [['sine', 500, 1100, 0.18, 0.12]], climb: [['triangle', 330, 392, 0.07, 0.08], ['triangle', 392, 494, 0.07, 0.08, 0.14]], lift: [['sine', 988, 988, 0.28, 0.09]], fall: [['sine', 700, 260, 0.35, 0.09]],
    sleep: [['triangle', 523, 523, 0.16, 0.16], ['triangle', 659, 659, 0.16, 0.16, 0.12], ['triangle', 784, 784, 0.4, 0.16, 0.24]],
    win: [['sine', 523, 523, 0.3, 0.16], ['sine', 659, 659, 0.3, 0.16, 0.18], ['sine', 784, 784, 0.3, 0.16, 0.36], ['sine', 1047, 1047, 0.8, 0.17, 0.54]], lose: [['triangle', 330, 311, 0.25, 0.16], ['triangle', 262, 196, 0.6, 0.16, 0.24]]
  });
  function EndlessFx() { var puffs = [], words = []; return { clear: function () { puffs.length = words.length = 0; }, burst: function (x, y, k, col, p, s, f) { K.burst(puffs, x, y, k, col, p, s, f); }, word: function (t, x, y, c) { if (words.length < 10) words.push({ t: t, x: x, y: y, a: 0, c: c || '#fff' }); },
    draw: function (c, dt) { K.puffs(c, puffs, dt); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; for (var i = words.length - 1; i >= 0; i--) { var w = words[i]; w.a += dt; if (w.a > 1.1) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, (1.1 - w.a) * 3); c.font = '900 20px ' + A.FONT; c.lineWidth = 5; c.strokeStyle = 'rgba(30,16,50,.85)'; var x = Math.max(40, Math.min(st.w - 40, w.x)); c.strokeText(w.t, x, w.y - w.a * 26); c.fillStyle = w.c; c.fillText(w.t, x, w.y - w.a * 26); } c.globalAlpha = 1; } }; }

  // ---------- new things, one at a time ----------
  function pic(w, h, f) { var cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = w * 2; cv.height = h * 2; cv.style.width = w + 'px'; c.scale(2, 2); f(c); return cv; }
  function show(kind, i, pose) { return function () { return pic(190, 104, function (c) { A.R(c, 0, 0, 190, 104, 14, '#8a2f40'); A.R(c, 0, 90, 190, 14, 0, '#e8b070'); A.put(c, D.guest(i, pose || 0, 66), 58, 57, 1); A.put(c, D.prop(kind, 66), 132, 57, 1); }); }; }
  var NEW = {
    2: [show('L', 1), 'A ladder leads up to the floor above. Up there they keep walking the same way.'],
    7: [show('P', 2), 'An ironing board covers a hole in the floor.'],
    10: [show('T', 3), 'A folding screen gently turns a sleepwalker around.'],
    13: [show('U', 4), 'One umbrella, one guest. It carries the first one who takes it across the next hole.'],
    19: [show('R', 0), 'Squeaky boards wake people! Put a rug on them.'],
    21: [function () { return pic(190, 104, function (c) { A.R(c, 0, 0, 190, 104, 14, '#2a6a9c'); A.R(c, 0, 90, 190, 14, 0, '#ffd27a'); A.put(c, D.guest(2, 0, 66), 54, 57, 1); A.put(c, D.cab(66, 0), 134, 57, 1); }); }, 'The lift takes everybody who walks in, up or down.'],
    25: [function () { return pic(190, 104, function (c) { A.R(c, 0, 0, 190, 104, 14, '#3c4a8c'); A.R(c, 0, 90, 190, 14, 0, '#f0b48a'); A.put(c, D.guest(1, 0, 66), 54, 57, 1); A.put(c, D.door(66, 1), 132, 57, 1); }); }, 'The revolving door: the first guest gets through, the second is sent back, the third gets through...']
  };

  document.body.insertAdjacentHTML('beforeend', '');
  var kit = window.LevelKit.create({
    levels: 30, extra: 6, gate: 63, word: 'Night', zones: D.WINGS.map(function (w) { return w.name; }), dailyLabel: 'Hotel of the day', hud: '<span id="home2"></span>',
    twist: function (k) { return NEW[k] && { pic: NEW[k][0](), text: NEW[k][1] }; },
    badges: [
      { id: 'first', icon: '🛏️', name: 'The first guest in bed', test: function (r) { return r.won; } },
      { id: 'calm', icon: '😴', name: 'Three guests home and nobody stirred', test: function (r) { return r.stars === 3 && r.all >= 3; } },
      { id: 'once', icon: '🎯', name: 'Three guests home at the first try', test: function (r) { return r.stars === 3 && r.all >= 3 && r.tries === 1; } },
      { id: 'live', icon: '🏃', name: 'Move a prop while they walk, and still all calm', test: function (r) { return r.stars === 3 && r.moved > 0; } },
      { id: 'float', icon: '☂️', name: 'Float across a hole', test: function (r) { return r.floats > 0; } },
      { id: 'wings', icon: '🔑', name: 'Keys to all five wings', test: function (r, k) { return k.starsOf(25) > 0; } },
      { id: 'all', icon: '🛎️', name: 'Night porter of the year', test: function (r, k) { return k.won() >= 30; } },
      { id: 'daily', icon: '📅', name: 'Five hotels of the day', test: function (r, k) { return k.save.dailies >= 5; } }
    ],
    home: function () { mode = 'title'; round = null; $('tray').hidden = true; demo(); },
    start: function (r, wait) { if (r.n === 1 && !r.daily && !kit.total() && window.ShowMe) film(function () { open(r, wait); }); else open(r, wait); }
  });
  // The tray under the hotel: real buttons, so that keys and controllers find them
  $('play').insertAdjacentHTML('beforeend', '<div id="tray" hidden><div id="kinds"></div><button id="undoBtn" aria-label="Everybody back to the start">↻</button><button id="goBtn"></button></div>');

  function open(r, wait) {
    var same = memo && round && memo.r === (r.daily || r.n); round = r; held = wait; mode = 'play';
    zone = r.daily ? r.seed % 5 : r.extra ? (r.n - 1) % 5 : Math.floor((r.n - 1) / 6); L = r.daily ? V.DAYS[r.seed % V.DAYS.length] : V.LEVELS[r.n - 1];
    props = same ? memo.props : {}; clock = same ? memo.clock : 0; tries = same ? memo.tries : 0; moved = 0; memo = null; hint = r.n === 1 && !r.daily ? 6 : 0;
    fx.clear(); $('tray').hidden = false; reset(); layout(); tray(); if (!wait) K.sfx('pick');
  }
  function reset() { n = R.night(L, props); going = false; fast = false; ended = 0; squash = {}; spin = {}; marks = []; drag = null; picked = ''; n.floats = 0; hud(); }
  function left() { var a = L.props.split(''); for (var k in props) { var i = a.indexOf(props[k]); if (i >= 0) a.splice(i, 1); } return a; }
  function hud() { if (!round) return; var r = R.result(n), box = $('home2'); box.textContent = '🛏 ' + r.home + '/' + r.all; kit.info(round.daily ? '📅' : 'Night ' + round.name); }
  function tray() {
    if (mode === 'title') return;
    var a = left(), box = $('kinds'), kinds = L.props.split('').filter(function (k, i, l) { return l.indexOf(k) === i; }); box.textContent = '';
    kinds.forEach(function (k) {
      var c = a.filter(function (x) { return x === k; }).length, btn = document.createElement('button'); btn.className = 'kind' + (picked === k ? ' on' : ''); btn.disabled = !c; btn.setAttribute('aria-label', NAMES[k] + ', ' + c + ' left'); btn.setAttribute('data-kind', k);
      btn.appendChild(D.icon(k, 50)); var s = document.createElement('i'); s.textContent = c; btn.appendChild(s); box.appendChild(btn);
    });
    var g = $('goBtn'); g.textContent = going ? fast ? '⏩ On' : '⏩' : '🌙 Go'; g.setAttribute('aria-label', going ? 'Hurry' : 'Go, let them walk'); g.classList.toggle('on', going && fast); $('undoBtn').disabled = !going;
  }

  // ---------- where things are ----------
  function layout() {
    var title = mode === 'title', top = title ? st.h * 0.27 : 62 + safe('top'), low = title ? st.h * 0.66 : st.h - 98 - safe('bottom'), w = st.w - 34, h = low - top, roof = title ? 40 : Math.min(46, h * 0.1);
    var cw = Math.min(w / L.w, 132, (h - roof - 10) / L.h / 1.02), ch = Math.min(cw * 1.3, (h - roof - 10) / L.h);
    b = { cw: cw, ch: ch, x: (st.w - cw * L.w) / 2, top: top, y: 0 }; b.y = title ? low - ch * L.h - 8 : top + roof + (h - roof - 10 - ch * L.h) * 0.6; b.top = Math.max(top - 14, b.y - 70); K.dropPics(); dirty = true;
  }
  function safe(side) { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-' + side)) || 0; }
  function X(x) { return b.x + (x + 0.5) * b.cw; }
  function Y(y) { return b.y + (L.h - y - 0.5) * b.ch; }
  function size() { return Math.min(b.cw, b.ch / 1.24); }
  // The middle of a picture whose carpet line (y = 50 of 100) must stand on the floor of row y
  function stand(y) { return b.y + (L.h - y) * b.ch - Math.max(5, 9 * b.ch / 124) - 50 * size() / 100; }
  function room(px, py) { var x = Math.floor((px - b.x) / b.cw), y = L.h - 1 - Math.floor((py - b.y) / b.ch); return x < 0 || y < 0 || x >= L.w || y >= L.h ? null : [x, y]; }
  // The nearest room where the prop may stand, so that a thumb need not be exact
  function aim(kind, px, py) {
    var best = null, far = b.cw * 1.05; for (var y = 0; y < L.h; y++) for (var x = 0; x < L.w; x++) { if (!can(kind, x, y)) continue; var d = Math.hypot(X(x) - px, Y(y) - py + (kind === 'P' || kind === 'R' ? -b.ch * 0.2 : 0)); if (d < far) { far = d; best = [x, y]; } }
    return best;
  }
  function busy(x, y) { return n.guests.some(function (g) { return g.st !== 'gone' && g.st !== 'sleep' && going && (g.fx === x && g.fy === y || g.x === x && g.y === y && (g.st === 'fall' || R.where(g, n.t).k > 0.6)); }); }
  function can(kind, x, y) { return R.legal(L, props, kind, x, y) && !L.guests.some(function (g) { return g[0] === x && g[1] === y; }); }

  // ---------- hands: drag a prop, or tap it and then tap a room ----------
  function live() { return mode === 'play' && !held && !ended && !(kit.busy && kit.busy()) && !(window.ShowMe && ShowMe.on); }
  function put(kind, at) { props[at[0] + ',' + at[1]] = kind; delete n.taken[at[0] + ',' + at[1]]; if (going) moved++; K.sfx('put'); K.buzz(12); fx.burst(X(at[0]), stand(at[1]) + size() * 0.5, 8, ['#fff', '#ffe28a'], 110, 4, 80); hint = 0; }
  function lift(at) { var k = at[0] + ',' + at[1], kind = props[k]; if (!kind || busy(at[0], at[1])) { if (kind) { K.sfx('no'); fx.word('In use', X(at[0]), Y(at[1])); } return ''; } delete props[k]; return kind; }
  $('kinds').addEventListener('pointerdown', function (e) {
    var t = e.target.closest('.kind'); if (!t || t.disabled || !live()) return; var k = t.getAttribute('data-kind');
    drag = { id: e.pointerId, kind: k, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, far: false, was: picked }; K.sfx('pick'); if (e.target.releasePointerCapture) try { e.target.releasePointerCapture(e.pointerId); } catch (x) { /* fine */ }
  });
  // Enter, Space or a controller on a button: no pointer went down on the hotel, so just pick it
  $('kinds').addEventListener('click', function (e) { var t = e.target.closest('.kind'); if (!t || t.disabled || !live() || e.detail) return; picked = picked === t.getAttribute('data-kind') ? '' : t.getAttribute('data-kind'); tray(); });
  $('stage').addEventListener('pointerdown', function (e) {
    if (!live() || drag || e.button > 0) return; var at = room(e.clientX, e.clientY);
    if (picked) { var to = aim(picked, e.clientX, e.clientY); if (to) { put(picked, to); if (left().indexOf(picked) < 0) picked = ''; tray(); } else { K.sfx('no'); picked = ''; tray(); } return; }
    if (!at || !props[at[0] + ',' + at[1]]) return;
    var kind = lift(at); if (!kind) return; drag = { id: e.pointerId, kind: kind, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, far: false, from: at }; K.sfx('pick'); tray();
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) { hover = picked && e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null; return; }
    if (drag.id !== e.pointerId) return; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 9) drag.far = true;
  });
  function drop(e) {
    if (!drag || drag.id !== e.pointerId) return; var d = drag, p = tip(d); drag = null;
    if (d.far && live()) { var to = aim(d.kind, p.x, p.y); if (to) put(d.kind, to); else K.sfx('back'); picked = ''; }
    else if (d.from) K.sfx('back');                                          // a tap on a prop takes it back
    else picked = d.was === d.kind ? '' : d.kind;
    if (d.from && going) moved++; tray();
  }
  window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', function (e) { if (drag && drag.id === e.pointerId) { if (drag.from) props[drag.from.join(',')] = drag.kind; drag = null; tray(); } });
  // Above the thumb on a touch screen, so that it can be seen
  function tip(d) { return { x: d.x, y: d.y - (window.EndlessKitMouse ? 0 : Math.min(46, Math.max(0, Math.hypot(d.x - d.sx, d.y - d.sy) - 9) * 0.6)) }; }
  window.EndlessKitMouse = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  $('goBtn').addEventListener('click', function () { if (!live()) return; if (!going) { going = true; tries++; hint = 0; picked = ''; K.sfx('go'); } else { fast = !fast; K.sfx('pick'); } tray(); });
  $('undoBtn').addEventListener('click', function () { if (!live()) return; K.sfx('back'); reset(); tray(); });
  window.addEventListener('keydown', function (e) {
    if (!live() || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; var k = +e.key, list = document.querySelectorAll('#kinds .kind');
    if (k >= 1 && k <= list.length) { if (!list[k - 1].disabled) { var q = list[k - 1].getAttribute('data-kind'); picked = picked === q ? '' : q; K.sfx('pick'); tray(); } }
    else if (e.key === ' ' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); $('goBtn').click(); } else if (e.key === 'r' || e.key === 'R') $('undoBtn').click();
  });

  // ---------- what happened ----------
  function events() {
    var quiet = mode === 'title'; n.ev.splice(0).forEach(function (e) {
      var x = X(e.x), y = stand(e.y), s = size(), k = e.x + ',' + e.y; function sfx(t, p) { if (!quiet) K.sfx(t, p); }
      if (e.e === 'soft') { squash[k] = 1; sfx('soft'); fx.burst(x, y + s * 0.4, 9, ['#fff', '#b4d8ff'], 130, 4, 60); }
      if (e.e === 'bump') { sfx('bump'); K.buzz(quiet ? 0 : 40); fx.burst(x, y + s * 0.45, 12, ['#e8d4b0', '#fff'], 160, 5, 120); }
      if (e.e === 'stir') { sfx('stir'); marks.push({ x: e.x, y: e.y }); if (!quiet) fx.word('Mmh?', x, y - s * 0.7, '#ffe28a'); }
      if (e.e === 'woke') { sfx('woke'); marks.push({ x: e.x, y: e.y }); if (!quiet) { K.buzz([30, 40, 60]); fx.word(n.guests[e.i].why === 'morning' ? 'Good morning!' : 'Awake!', x, y - s * 0.7, '#ff9a8a'); } hud(); }
      if (e.e === 'squeak') { sfx('squeak'); squash[k] = 1; }
      if (e.e === 'door') { spin[k] = 1; sfx('door'); }
      if (e.e === 'float') { n.floats++; sfx('umbrella', 1.2); }
      if (['turn', 'screen', 'umbrella', 'climb', 'lift', 'fall'].indexOf(e.e) >= 0) sfx(e.e);
      if (e.e === 'sleep') { sfx('sleep', 1 + e.i * 0.06); if (!quiet) { K.buzz(20); fx.burst(x, y, 18, [D.WHO[e.i].c, '#fff', D.WHO[e.i].l], 190, 5, 120); } hud(); }
    });
  }
  function finish() {
    var r = R.result(n), won = r.stars > 0, lost = r.all - r.home; if (r.stars < 3) memo = { r: round.daily || round.n, props: props, clock: clock, tries: tries };
    var why = n.guests.filter(function (g) { return g.why; }).map(function (g) { return g.why; })[0], best = n.guests.filter(function (g) { return g.st === 'sleep'; })[0] || n.guests[0];
    kit.finish({ won: won, stars: r.stars, secs: clock, points: R.points(n, clock), all: r.all, tries: tries, moved: moved, floats: n.floats,
      title: r.stars === 3 ? 'Sleep tight!' : won ? lost ? 'Not everyone...' : 'All in bed!' : 'Wide awake!',
      quip: r.stars === 3 ? 'Nobody noticed a thing.' : (lost ? r.home + ' of ' + r.all + ' got to bed. ' : r.stirred + (r.stirred === 1 ? ' guest' : ' guests') + ' stirred. ') + (why === 'fall' ? 'A mattress makes a fall soft.' : why === 'squeak' ? 'A rug quiets squeaky boards.' : why === 'morning' ? 'The night was over.' : ''),
      pic: pic(200, 96, function (c) { var W = D.WINGS[zone]; A.R(c, 0, 0, 200, 96, 14, W.wall[0]); A.R(c, 0, 84, 200, 12, 0, W.top); if (won) { A.put(c, D.bed(best.i, 1, 88), 104, 46, 1); } else A.put(c, D.guest(best.i, 3, 62), 100, 54, 1); }) });
    tray();
  }

  // ---------- every frame ----------
  function demo() { L = V.LEVELS[4]; zone = Math.min(4, kit ? Math.floor((Math.min(30, kit.next()) - 1) / 6) : 0); L = V.LEVELS[[4, 10, 14, 20, 24][zone]]; props = {}; for (var k in L.answer) props[k] = L.answer[k]; n = R.night(L, props); n.floats = 0; squash = {}; spin = {}; marks = []; fx.clear(); demoAt = 0; layout(); }
  function frame(dt, now) {
    time = now; var on = mode === 'title' || mode === 'film' || going && !held;
    if (mode === 'play' && !held && !ended && !kit.busy()) clock += dt;
    if (on && !ended) { R.advance(n, n.t + dt / PACE * (fast ? FAST : 1)); events(); if (n.over && mode === 'play') { ended = 1.5; var s = R.result(n).stars; if (s) { K.sfx('win'); if (s === 3) for (var i = 0; i < 4; i++) fx.burst(b.x + b.cw * L.w * (i + 0.5) / 4, b.y + b.ch, 14, ['#ffe28a', '#fff', '#b4d8ff', '#ffb3a6'], 260, 6, 90); } else K.sfx('lose'); } }
    if (mode === 'title' && n.over) { demoAt += dt; if (demoAt > 2.5) { n = R.night(L, props); n.floats = 0; demoAt = 0; } }
    if (ended > 0) { ended -= dt; if (ended <= 0) { ended = -1; finish(); } }
    for (var k in squash) if ((squash[k] -= dt * 2.6) <= 0) delete squash[k]; for (k in spin) if ((spin[k] -= dt * 1.6) <= 0) delete spin[k];
    draw(dt);
  }
  st.onfit = function () { layout(); };
  function draw(dt) {
    var c = st.ctx, s = size(), x, y, k, i, q, kind; if (dirty) { st.still(function (d) { D.outside(d, st.w, st.h, zone, Math.min(st.h - 40, b.y + b.ch * L.h + 8)); D.hotel(d, L, zone, b); }); dirty = false; } st.paint();
    // the night goes by: light comes back towards the morning
    var dawn = Math.max(0, n.t / R.NIGHT - 0.6) / 0.4; if (dawn > 0 && mode === 'play') { c.globalAlpha = dawn * 0.35; c.fillStyle = '#ffd9a0'; c.fillRect(0, 0, st.w, st.h); c.globalAlpha = 1; }
    var starts = {}; L.guests.forEach(function (g) { var p = g[0] + ',' + g[1]; if (!starts[p]) { starts[p] = 1; A.put(c, D.hall(s, 1), X(g[0]) - g[2] * b.cw * 0.12, stand(g[1]), 1); } });
    L.lifts.forEach(function (l) { var in_ = null; n.guests.forEach(function (g) { if (g.st === 'lift' && g.x === l[0]) in_ = g; }); var at = in_ ? R.where(in_, n.t).y : l[1]; if (l.at === undefined) l.at = at; l.at += (at - l.at) * (in_ ? 1 : Math.min(1, dt * 5)); [l[1], l[2]].forEach(function (f) { c.globalAlpha = 0.35; A.R(c, X(l[0]) - s * 0.3, stand(f) + s * 0.44, s * 0.6, s * 0.05, 2, '#ffd27a'); c.globalAlpha = 1; }); A.put(c, D.cab(s, in_ ? 0 : 1), X(l[0]), stand(l.at) - s * 0.01, 1); if (in_) { c.save(); c.globalAlpha = 0.9; A.put(c, D.guest(in_.i, 0, s), X(l[0]), stand(l.at) - s * 0.05, 0.82); c.restore(); A.put(c, D.cab(s, 0), X(l[0]), stand(l.at) - s * 0.01, 1); } });
    for (y = 0; y < L.h; y++) for (x = 0; x < L.w; x++) if (R.at(L, x, y) === 'r') { k = x + ',' + y; A.put(c, D.door(s, spin[k] ? Math.floor(spin[k] * 12) % 4 : (n.doors[k] || 0) % 2 ? 2 : 0), X(x), stand(y), 1); }
    L.beds.forEach(function (q, i) { var home = n.guests[i].st === 'sleep'; A.put(c, D.bed(i, home ? 1 : 0, s), X(q[0]), stand(q[1]), 1); if (home) zeds(c, X(q[0]) - s * 0.2, stand(q[1]) - s * 0.15, s, i); });
    for (k in props) { q = k.split(','); kind = props[k]; thing(c, kind, +q[0], +q[1], s, k); }
    // where the prop in hand may go
    var hand = drag && drag.far ? drag.kind : picked, spot = null; if (hand && mode === 'play') { var tipAt = drag ? tip(drag) : hover; if (tipAt) spot = aim(hand, tipAt.x, tipAt.y); for (y = 0; y < L.h; y++) for (x = 0; x < L.w; x++) if (can(hand, x, y)) { var on = spot && spot[0] === x && spot[1] === y; c.globalAlpha = on ? 1 : 0.5 + 0.2 * Math.sin(time * 5); c.strokeStyle = on ? '#fff' : '#ffe28a'; c.lineWidth = on ? 4.5 : 3; K.box(c, X(x) - b.cw * 0.42, b.y + (L.h - 1 - y) * b.ch + b.ch * 0.12, b.cw * 0.84, b.ch * 0.72, 8); c.stroke(); if (on) { c.globalAlpha = 0.6; thing(c, hand, x, y, s, ''); } } c.globalAlpha = 1; }
    marks.forEach(function (m) { c.globalAlpha = 0.75; A.put(c, A.word('!', s * 0.3, '#ff6a5a', '#fff'), X(m.x) + b.cw * 0.36, Y(m.y) - b.ch * 0.32, 1); c.globalAlpha = 1; });
    n.guests.forEach(function (g) { guest(c, g, s, dt); });
    fx.draw(c, dt);
    if (drag && drag.far) { var t = tip(drag); A.put(c, D.prop(drag.kind, s * 1.05), t.x, t.y - (drag.kind === 'P' || drag.kind === 'R' || drag.kind === 'M' ? s * 0.45 : 0), 1); }
    if (mode === 'title') { q = c.createLinearGradient(0, 0, 0, st.h); q.addColorStop(0, 'rgba(24,10,40,.55)'); q.addColorStop(0.26, 'rgba(24,10,40,0)'); q.addColorStop(0.68, 'rgba(24,10,40,0)'); q.addColorStop(1, 'rgba(24,10,40,.6)'); c.fillStyle = q; c.fillRect(0, 0, st.w, st.h); }
    if (mode === 'play' && going && !ended && n.t > R.NIGHT * 0.45) moon(c);
  }
  function moon(c) { var w = Math.min(st.w - 40, 420), x = (st.w - w) / 2, y = 57 + safe('top'), k = n.t / R.NIGHT; A.R(c, x, y, w, 6, 3, 'rgba(20,10,40,.5)'); A.R(c, x, y, Math.max(6, w * k), 6, 3, k > 0.8 ? '#ff9a5a' : '#ffe28a'); A.D(c, x + w * k, y + 3, 7, k > 0.8 ? '#ffb04a' : '#fff6d0'); }
  function thing(c, kind, x, y, s, k) {
    var sq = squash[k] ? 1 - 0.35 * Math.sin(squash[k] * 6) * squash[k] : 1, px = X(x), py = stand(y);
    if (kind === 'L') { var up = b.ch / (s * 1.24), p = D.prop('L', s), w = p.width / 2, h = p.height / 2; c.drawImage(p, px - w / 2, py + s * 0.52 - h * up * (132 / 160), w, h * up); return; }
    if (kind === 'M' && sq !== 1) { var m = D.prop('M', s); c.save(); c.translate(px, py + s * 0.51); c.scale(1 + (1 - sq) * 0.3, sq); c.drawImage(m, -m.width / 4, -m.height / 4 - s * 0.51, m.width / 2, m.height / 2); c.restore(); return; }
    A.put(c, D.prop(kind, s, kind === 'U' && n.taken[k]), px, py, 1);
  }
  function guest(c, g, s, dt) {
    if (g.st === 'sleep' || g.st === 'lift') return;
    var w = R.where(g, n.t), x = X(w.x), y = stand(w.y), pose = Math.floor(n.t * 3.2 + g.i) % 2, rot = 0, i = g.i, a = 1, dir = g.dir;
    if (g.st === 'wait') { var line = 0; n.guests.forEach(function (q) { if (q.i < i && q.st === 'wait' && q.fx === g.fx && q.fy === g.fy) line++; }); x -= dir * (0.1 + line * 0.3) * b.cw * 0.7; pose = g.stir ? 4 : 0; y += Math.sin(time * 2 + i) * s * 0.012; if (line > 1) a = 0.75; zeds(c, x + s * 0.1, y - s * 0.72, s * 0.8, i); }
    if (g.st === 'walk') { if (g.stir && pose) pose = 4; y -= Math.abs(Math.sin(n.t * 3.2 * 1.571 + g.i)) * s * 0.04; if (g.float) { y -= s * 0.2 + Math.sin(w.k * 3.14) * s * 0.12; pose = 0; } var under = props[Math.round(w.x) + ',' + g.y]; if (under === 'M') y -= s * 0.2 * Math.sin(Math.min(1, 1 - Math.abs(w.x - Math.round(w.x)) * 2) * 1.57); if (under === 'P') y -= s * 0.03; }
    if (g.st === 'turn') { c.save(); dir = w.k < 0.5 ? -g.dir : g.dir; c.translate(x, y); c.scale(dir * Math.max(0.15, Math.abs(1 - w.k * 2)), 1); A.put(c, D.guest(i, g.stir ? 4 : 0, s), 0, 0, 1); c.restore(); umb(c, g, x, y, s, dir); return; }
    if (g.st === 'fall') { var e = w.k * w.k; y = stand(g.fy + (g.y - g.fy) * e); pose = 2; rot = Math.sin(w.k * 9) * 0.12; }
    if (g.st === 'climb') { y = stand(w.y) - Math.abs(Math.sin(w.k * 15)) * s * 0.04; pose = 2; rot = Math.sin(w.k * 15) * 0.06; }
    if (g.st === 'gone') { a = Math.max(0, 1 - Math.max(0, n.t - g.t0 - 3) / 2); pose = 3; if (a <= 0) return; if (n.t - g.t0 < 0.6) y -= Math.abs(Math.sin((n.t - g.t0) * 5.2)) * s * 0.18; A.put(c, A.word('!', s * 0.34, '#ff6a5a', '#fff'), x + s * 0.34, y - s * 0.6, a); }
    c.globalAlpha = a; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(dir, 1); A.put(c, D.guest(i, pose, s), 0, 0, 1); c.restore(); c.globalAlpha = 1;
    if (g.st !== 'gone') umb(c, g, x, y, s, dir); if (g.st === 'walk' && !g.stir && !g.umb) zeds(c, x - dir * s * 0.1, y - s * 0.75, s * 0.7, i);
  }
  function umb(c, g, x, y, s, dir) { if (!g.umb) return; if (g.float) A.put(c, D.umbrella(s), x + dir * s * 0.24, y - s * 0.52, 1.05); else { c.save(); c.translate(x + dir * s * 0.36, y - s * 0.2); c.scale(0.55, 0.55); A.put(c, D.umbrella(s), 0, 0, 1); c.restore(); } }
  function zeds(c, x, y, s, i) { for (var j = 0; j < 2; j++) { var t = (time * 0.42 + j * 0.5 + i * 0.23) % 1; c.globalAlpha = Math.sin(t * 3.14) * 0.9; A.put(c, A.word('z', s * 0.24, '#fff', D.INK), x + Math.sin(t * 5 + i) * s * 0.07 + t * s * 0.12, y - t * s * 0.32, 0.6 + t * 0.5); } c.globalAlpha = 1; }

  // ---------- moving pictures before the first night: a fall without and with a mattress ----------
  function film(then) {
    function stop() { $('tray').classList.remove('film'); then(); }
    window.ShowMe.first({ key: 'sleepwalkinn.intro', secs: 11, skipAt: { right: 12, top: 62 }, then: stop, script: function* (h) {
      L = { w: 5, h: 3, rows: ['##.##', '#####', '#####'], walls: [], lifts: [], beds: [[4, 1]], guests: [[0, 2, 1, 0]], props: 'M' };
      zone = 0; mode = 'film'; props = {}; round = { n: 1, name: '1' }; held = false; $('tray').hidden = false; $('tray').classList.add('film'); going = true; n = R.night(L, props); n.floats = 0; fx.clear(); marks = []; layout(); tray(); hud();
      var t = 0; yield function (dt) { t += dt; return n.guests[0].stir > 0 || t > 5; }; t = 0; h.mark(false, { x: X(2), y: Y(1) - b.ch * 0.1 }); yield 1.1;
      n = R.night(L, props); n.floats = 0; marks = []; going = false; mode = 'pause'; var from = document.querySelector('#kinds .kind'), p = from.getBoundingClientRect(), s0 = { x: p.left + p.width / 2, y: p.top + p.height / 2 }, s1 = { x: X(2), y: Y(1) };
      yield h.go(s0, 0.5); h.press(true); drag = { kind: 'M', x: s0.x, y: s0.y, sx: s0.x, sy: s0.y, far: true }; t = 0;
      yield function (dt) { t += dt; var k = ShowMe.soft(t / 0.9); drag.x = s0.x + (s1.x - s0.x) * k; drag.y = s0.y + (s1.y - s0.y) * k; h.at({ x: drag.x, y: drag.y }); return t > 0.9; };
      h.press(false); drag = null; props['2,1'] = 'M'; K.sfx('put'); yield 0.2; yield h.go($('goBtn'), 0.4); yield h.tap(function () { mode = 'film'; going = true; }); h.hide(); t = 0;
      yield function (dt) { t += dt; return n.over || t > 7; }; h.mark(true, { x: X(4), y: Y(1) - b.ch * 0.1 }); yield 1.1; drag = null;
    } });
  }

  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { kit: kit, stage: st, state: function () { return { L: L, n: n, props: props, b: b, going: going, mode: mode, clock: clock, ended: ended }; }, solve: function () { for (var k in props) delete props[k]; for (k in L.answer) props[k] = L.answer[k]; tray(); }, X: function (x) { return X(x); }, Y: function (y) { return Y(y); } };
})();
