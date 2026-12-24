/* Soup Delivery GP: screens and drawing. The rules are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules, K = window.RaceKit, N = R.LEVELS.length;
  var $ = function (id) { return document.getElementById(id); };
  var save = K.saves('soupdelivery.v1', function (stars, best, n) { return stars * 250 + R.speedPoints(R.LEVELS[n - 1], best); });
  var st = K.stage($('stage')), screen = 'title', run = null, level = 1, last = 0, raf = 0, started = false, drops = [], shake = 0, sloshed = 0;
  var steer = K.steer($('stage'), { max: 0.8, active: function () { return screen === 'play' && run && !run.over; } });

  // The road on screen is this much longer than in the rules, so the same drive looks faster.
  var FAST = 1.7;
  var LOOKS = [
    { sky: ['#7ec8f2', '#fdf0cf'], hills: '#9cc49a', grass: ['#86c65f', '#7dbb58'], road: ['#6a6d78', '#656872'], kerb: ['#f5efe2', '#e07a3f'], line: '#e9e5d8' },
    { peak: ['#b98aa0', '#d4a3a8', '#fff0d8'], sky: ['#f59e7a', '#ffe0a8'], hills: '#b98a86', grass: ['#c2a852', '#b89e4b'], road: ['#6b6266', '#655c61'], kerb: ['#fff3dc', '#b5452f'], line: '#f0e2c4' },
    { stars: true, peak: ['#2c3263', '#3a4078', '#949ccb'], woods: 'rgba(10,15,40,.5)', sun: '#f1eed8', cloud: 'rgba(190,190,230,.25)', sky: ['#18204a', '#4a3f78'], hills: '#2d325c', grass: ['#33604e', '#2e5847'], road: ['#424557', '#3d4051'], kerb: ['#cfcadb', '#a0603b'], line: '#b9b5c9' }
  ];
  function tree(i, side) {
    var k = ((i * 11 + (side > 0 ? 5 : 0)) % 37 + 37) % 37;
    if (k > 4) return k % 3 === 0 && k < 32 ? { icon: k % 2 ? 'bush' : 'flowers', size: k % 2 ? 0.6 : 0.42, x: 1.45 + k * 0.06 } : null;
    return { icon: ['🌳', '🏡', '🌾', '🌲', '🌻'][k], size: [2.2, 1.9, 0.9, 2.2, 0.8][k], x: 1.75 + k * 0.4 };
  }

  // The pot, bottom centre at (x, y). The front is cut open so the soup is in sight.
  function pot(c, x, y, w, soup, side, front, color) {
    var h = w * 0.72, hw = w / 2;
    c.save(); c.translate(x, y);
    c.fillStyle = '#8d97a5';
    [-1, 1].forEach(function (k) { K.box(c, k * hw * 1.13 - w * 0.07, -h * 0.72, w * 0.14, h * 0.26, w * 0.04); c.fill(); });
    c.fillStyle = '#c4ccd6'; K.box(c, -hw, -h, w, h, w * 0.1); c.fill();
    c.save(); K.box(c, -hw * 0.88, -h * 0.97, w * 0.88, h * 0.88, w * 0.07); c.clip();
    c.fillStyle = '#39404c'; c.fillRect(-hw, -h, w, h);
    var top = -h * (0.09 + 0.8 * soup), k = Math.max(-1, Math.min(1, side)) * hw * 0.62, wave = Math.max(-0.5, Math.min(0.5, front)) * h * 0.4;
    c.fillStyle = color; c.beginPath();
    c.moveTo(-hw, 0); c.lineTo(-hw, top + k); c.quadraticCurveTo(0, top - wave, hw, top - k); c.lineTo(hw, 0); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = w * 0.035; c.beginPath();
    c.moveTo(-hw, top + k); c.quadraticCurveTo(0, top - wave, hw, top - k); c.stroke();
    c.restore();
    c.fillStyle = '#e6ebf1'; K.box(c, -hw * 1.06, -h * 1.05, w * 1.06, h * 0.1, h * 0.05); c.fill();
    c.restore();
  }

  function thing(o, c, x, y, u) {
    if (o.kind === 'bump') {
      for (var i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#2b2622' : '#ffcf4a'; c.fillRect(x - u + i * u * 0.2, y - u * 0.09, u * 0.2 + 0.5, u * 0.11); }
    } else if (o.kind === 'hole') {
      c.fillStyle = '#2a2730'; c.beginPath(); c.ellipse(x, y, u * 0.3, u * 0.08, 0, 0, 7); c.fill();
      c.strokeStyle = '#8b8a92'; c.lineWidth = Math.max(1, u * 0.02); c.stroke();
    } else {
      var big = u * { hay: 0.62, cow: 0.85, hen: 0.5, tractor: 1 }[o.kind];
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y, big * 0.45, big * 0.09, 0, 0, 7); c.fill();
      K.icon(c, o.k.icon, x, y - big * 0.02 - (o.done && run.safe > 0 ? big * 0.2 : 0), big);
    }
  }
  function house(c, x, y, u) {
    K.icon(c, '🏠', x, y, u * 2.1); K.icon(c, '👵', x - u * 0.9, y, u * 0.5);
  }

  function draw() {
    var c = st.ctx, lv = run.lv;
    var sprites = run.things.map(function (o) { return { s: o.s * FAST, x: o.kind === 'bump' ? 0 : o.x, draw: function (cc, x, y, u) { thing(o, cc, x, y, u); } }; });
    [-1, 1].forEach(function (k) { sprites.push({ s: (lv.length + 2) * FAST, x: k * 2.2, draw: house }); });
    // a sign with an arrow before the sharp bends
    lv.signs.forEach(function (g) { sprites.push({ s: g.s * FAST, x: -g.dir * 1.45, draw: function (cc, x, y, u) {
      cc.fillStyle = '#6b5a48'; cc.fillRect(x - u * 0.03, y - u * 0.6, u * 0.06, u * 0.6);
      cc.fillStyle = g.hard ? '#d9402f' : '#f2a93b'; K.box(cc, x - u * 0.32, y - u * 1.05, u * 0.64, u * 0.5, u * 0.07); cc.fill();
      cc.fillStyle = '#fff'; cc.font = '900 ' + u * 0.42 + 'px system-ui'; cc.textAlign = 'center'; cc.textBaseline = 'middle';
      cc.fillText(g.dir > 0 ? (g.hard ? '»' : '›') : (g.hard ? '«' : '‹'), x, y - u * 0.82);
    } }); });
    c.save();
    if (shake > 0) c.translate(0, Math.sin(run.t * 80) * shake * 10);
    K.road(c, { w: st.w, h: st.h, s: run.s * FAST, x: run.x, curve: function (i) { return R.curveAt(lv, i / FAST) / FAST; },
      height: function (i) { var k = i / FAST, b = Math.floor(k); return R.hillAt(lv, b) + (R.hillAt(lv, b + 1) - R.hillAt(lv, b)) * (k - b); },
      length: lv.length * FAST, sprites: sprites, tree: tree, finish: Math.round(lv.length * FAST) - 2, speed: run.v / R.VMAX, colors: LOOKS[Math.floor((level - 1) / 2) % 3], turn: run.turn,
      car: function (cc, x, y, u) {
        y -= run.v > 1 ? Math.abs(Math.sin(run.s * 1.7)) * u * 0.012 : 0;
        var wd = u * 0.5, side = R.SIDE_K * run.v * run.v * R.curveAt(lv, run.s);
        if (run.safe > 0 && Math.floor(run.t * 12) % 2) cc.globalAlpha = 0.6;
        K.car(cc, x, y, wd, { color: '#3f7fbf', lean: -side * 0.05 + run.vx * 0.03, brake: run.braking && run.v > 0.2, roof: function (r2, w) {
          pot(r2, 0, -w * 0.83, w * 0.8, run.soup, run.side, run.front, lv.color);
        } });
        cc.globalAlpha = 1;
        run.potX = x; run.potY = y - wd * 1.4; run.potW = wd * 0.8;
      } });
    c.fillStyle = lv.color;
    drops.forEach(function (d) { c.globalAlpha = Math.min(1, d.life * 2.5); c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill(); });
    c.restore(); c.globalAlpha = 1;
  }
  function hud() {
    var pct = R.percent(run);
    K.text($('time'), run.t.toFixed(1) + ' / ' + run.lv.par.toFixed(1));
    $('time').style.color = run.t > run.lv.par ? '#ffb3a8' : '';
    K.text($('speed'), Math.round(run.v * 9) + ' km/h');
    $('soupFill').style.width = pct + '%'; $('soupFill').style.background = pct < R.NEED * 100 ? '#c33b30' : run.lv.color;
    K.text($('soupPct'), '🍲 ' + pct + '%');
    $('soupFill').parentNode.classList.toggle('spill', run.spilling > 0);
    $('routeDot').style.left = Math.min(1, run.s / run.lv.length) * 94 + '%';
  }

  function toast(text) { var t = $('toast'); t.textContent = text; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); }
  function show(name) {
    screen = name; if (name === 'title') document.body.classList.remove('driving');
    ['title', 'play'].forEach(function (n) { $(n).classList.toggle('show', n === name); });
    if (name === 'title') { K.grid($('levels'), save, N, start); $('titleStars').textContent = save.total() ? '⭐ ' + save.total() + '/' + N * 3 + '   🏅 ' + save.points().toLocaleString('en') : ''; }
  }
  function start(n) {
    level = n; run = R.newRun(n); run.turn = 0; drops = []; started = false; shake = 0;
    run.lv.signs = signs(run.lv);
    steer.reset(); steer.release();
    $('result').classList.remove('show'); document.body.classList.add('driving');
    show('play'); st.fit();
    toast(run.lv.soup + ' for ' + run.lv.who);
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function signs(lv) {
    var out = [], at = 0;
    lv.road.forEach(function (p) { if (Math.abs(p.c) > 0.005) out.push({ s: Math.max(8, at - 3), dir: p.c > 0 ? 1 : -1, hard: Math.abs(p.c) > 0.009 }); at += p.n; });
    return out;
  }
  function frame(now) {
    if (screen !== 'play' || !run || run.over) return;
    st.tick((now - last) / 1000);
    advance(Math.min(0.05, (now - last) / 1000)); last = now;
    if (!run.over) raf = requestAnimationFrame(frame);
  }
  function advance(dt) {
    steer.tick(dt);
    if (!started && steer.down) { started = true; K.sfx('go'); }
    if (started) for (var left = dt; left > 0 && !run.over; left -= 1 / 120) R.step(run, Math.min(left, 1 / 120), steer.down, steer.x);
    run.turn += R.curveAt(run.lv, run.s) * run.v * dt * 0.6;
    shake = Math.max(0, shake - dt * 3); sloshed = Math.max(0, sloshed - dt);
    if (run.spilling > 0) {
      if (!sloshed) { K.sfx('slosh'); sloshed = 0.3; }
      for (var i = 0; i < 2; i++) drops.push({ x: run.potX + (Math.random() - 0.5) * run.potW * 0.4 + Math.sign(run.side) * run.potW * 0.5, y: run.potY,
        vx: run.side * 260 + (Math.random() - 0.5) * 120, vy: -120 - Math.random() * 160, r: 3 + Math.random() * 5, life: 0.8 });
    }
    drops = drops.filter(function (d) { d.life -= dt; d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; return d.life > 0; });
    run.events.splice(0).forEach(function (e) {
      if (e.type === 'over') return over();
      if (e.type === 'crash') { toast({ cow: 'Moo!', hen: 'Cluck!', hay: 'Clonk!', tractor: 'Beep beep!' }[e.thing.kind]); K.sfx('crash'); shake = 1; if (navigator.vibrate) navigator.vibrate(80); }
      else { shake = 0.6; K.sfx('bad'); }
    });
    K.engine(run.over ? 0 : started ? 0.15 + 0.85 * run.v / R.VMAX : 0);
    draw(); hud();
  }

  var QUIPS = { 3: ['“Still hot! And there is so much of it!”', '“Not a drop on the roof. Are you a wizard?”'], 2: ['“Fast! But who drank a third of it?”', '“Hot soup! Wet car, though.”'],
    1: ['“Lovely. A bit cold, but lovely.”', '“I had time to lay the table. Twice.”'], 0: ['“This is a pot with a memory of soup.”', '“Is the rest on the road?”', '“One spoon would have been nice.”'] };
  function over() {
    var n = run.stars, mine = run, top = n > 0 && save.win(level, n, Math.round(run.t * 10) / 10, R.points(run));
    steer.release();
    $('resTitle').textContent = n === 3 ? 'Perfect delivery!' : n ? 'Delivered!' : 'Not enough soup!';
    $('resStars').innerHTML = [1, 2, 3].map(function (k) { return k <= n ? '⭐' : '<i>⭐</i>'; }).join('');
    $('resQuip').textContent = QUIPS[n][Math.floor(Math.random() * QUIPS[n].length)];
    $('resInfo').textContent = '⏱️ ' + run.t.toFixed(1) + ' / ' + run.lv.par.toFixed(1) + ' s   🍲 ' + R.percent(run) + '%' + (n ? '' : ' (you need ' + R.NEED * 100 + '%)') + (n ? '   🏅 ' + R.points(run) + ' points' : '') + (top ? '   🎉 New best!' : '');
    $('nextBtn').hidden = !n || level === N;
    K.sfx(n ? 'lap' : 'bad');
    setTimeout(function () { if (run !== mine || screen !== 'play') return; $('result').classList.add('show'); document.body.classList.remove('driving'); if (window.Leaderboard) { Leaderboard.poll(); Leaderboard.compare($('resCompare'), 'best'); } if (window.Mailbox) Mailbox.finished(); }, 500);
  }

  $('playBtn').addEventListener('click', function () { start(K.next(save, N)); });
  $('nextBtn').addEventListener('click', function () { start(level + 1); });
  $('retryBtn').addEventListener('click', function () { start(level); });
  $('backBtn').addEventListener('click', function () { run = null; K.engine(0); show('title'); });
  document.addEventListener('visibilitychange', function () { last = performance.now(); });
  K.muteButton($('muteBtn'));
  $('soupMin').style.left = R.NEED * 100 + '%';
  show('title');
  Toons.fill(document);
  K.living(function (c, w, h, view, t) {
    var bend = function (i) { return 0.014 * Math.sin(i * 0.045); }, s = t * 15, now = bend(s), slosh = -now * 26 + Math.sin(t * 5) * 0.05;
    K.road(c, { w: w, h: h, view: view / 0.95, s: s, x: Math.sin(t * 0.6) * 0.2, curve: bend, height: function () { return 0; }, length: 1e6, sprites: [], tree: tree, speed: 0.4, colors: LOOKS[0], turn: Math.sin(t * 0.3) * 0.4,
      car: function (cc, x, y, u) { K.car(cc, x, y - Math.abs(Math.sin(t * 15)) * u * 0.012, u * 0.6, { color: '#3f7fbf', lean: slosh * 0.12, roof: function (d, wd) {
        pot(d, 0, -wd * 0.83, wd * 0.92, 0.84, slosh, 0, '#e2492f');
        for (var i = 0; i < 3; i++) { var k = (t * 0.6 + i / 3) % 1; d.fillStyle = 'rgba(255,255,255,' + (0.55 * (1 - k)).toFixed(2) + ')'; d.beginPath(); d.arc((i - 1) * wd * 0.2 + Math.sin(k * 6 + i) * 5, -wd * (1.6 + k * 0.5), wd * (0.05 + k * 0.1), 0, 7); d.fill(); }
      } }); } });
  });

  // For tests: the run, and moving the clock by hand.
  window.__game = { run: function () { return run; }, start: start, advance: advance, steer: steer, pause: function () { cancelAnimationFrame(raf); } };
})();
