/* Germ Rocket (folder sneezerocket): screens, drawing and input. Rules and physics are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules;
  var GAME = 'sneezerocket', SAVE_KEY = GAME + '.v1';
  var W = 360, H = 640, DROP = 0;   // the view in stage units: at least 360 x 640; DROP: extra room above

  function load() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && typeof s.best === 'number') return R.upgradeSave(s); } catch (e) { /* fresh */ }
    return R.freshSave();
  }
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
  var save = load();
  var room = R.VENUES[Math.min(save.unlocked, R.VENUES.length) - 1].id;

  var $ = function (id) { return document.getElementById(id); };
  var screen = 'title';
  function show(name) {
    screen = name;
    ['title', 'play', 'end'].forEach(function (n) { $(n).classList.toggle('show', n === name); });
  }

  var cv = $('stage'), ctx = cv.getContext('2d'), scale = 1;
  function fit() {
    var dpr = Math.min(3, window.devicePixelRatio || 1);
    scale = Math.min(window.innerWidth / 360, window.innerHeight / 640);
    W = window.innerWidth / scale; H = window.innerHeight / scale; DROP = Math.max(0, H - 640) * 0.8;
    cv.style.width = window.innerWidth + 'px'; cv.style.height = window.innerHeight + 'px';
    dpr = Math.min(dpr, Math.sqrt(2.6e6 / (window.innerWidth * window.innerHeight)));
    cv.width = Math.round(window.innerWidth * dpr); cv.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  window.addEventListener('resize', fit);

  var run = null, holding = false, last = 0, pops = [], drops = [], seenHits = 0, seenGot = 0, doneAt = 0, camY = 0, drawn = 0;

  function start() {
    run = R.newRun(Math.floor(Math.random() * 1e9), room, save.ups);
    holding = false; pops = []; drops = []; seenHits = 0; seenGot = 0; doneAt = 0; camY = 0;
    show('play'); fit();
    last = performance.now();
    requestAnimationFrame(frame);
  }

  function frame(now) {
    if (screen !== 'play') return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (run.phase === 'hold' && holding) {
      R.hold(run, dt);
      if (run.phase === 'fly') { holding = false; achoo(true); }
    }
    R.tick(run, dt);
    while (seenHits < run.hits.length) {
      var h = run.hits[seenHits++], k = R.kindOf(run, h.effect);
      pops.push({ text: k.say + (k.bonus ? ' +' + k.bonus : ''), x: h.x, y: R.GROUND - k.h - 30, age: 0 });
      if (navigator.vibrate) navigator.vibrate(15);
    }
    if (seenGot < run.got) { seenGot = run.got; pops.push({ text: '+1 tissue', x: run.x, y: run.y - 40, age: 0 }); if (navigator.vibrate) navigator.vibrate([8, 20, 8]); }
    pops = pops.filter(function (p) { p.age += dt; return p.age < 1; });
    drops = drops.filter(function (d) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 600 * dt; return d.age < 0.8; });
    draw(now / 1000);
    if (run.phase === 'done') {
      if (!doneAt) doneAt = now;
      if (now - doneAt > 1000) return end();
    }
    requestAnimationFrame(frame);
  }

  function achoo(auto) {
    pops.push({ text: auto ? 'ACHOO!!! 😱' : 'ACHOO!', x: run.x + 30, y: run.y - 40, age: 0 });
    spray(run.x, run.y, 16);
    if (navigator.vibrate) navigator.vibrate(auto ? [30, 30, 60] : 40);
  }
  function spray(x, y, n) {
    for (var i = 0; i < n; i++) drops.push({ x: x, y: y, vx: -60 - Math.random() * 160, vy: (Math.random() - 0.5) * 200, age: 0, germ: Math.random() < 0.25 });
  }

  function down() {
    if (!run) return;
    if (run.phase === 'hold') holding = true;
    else if (run.phase === 'fly' && R.boost(run)) {
      pops.push({ text: 'choo!', x: run.x, y: run.y - 30, age: 0 });
      spray(run.x, run.y, 8);
      if (navigator.vibrate) navigator.vibrate(12);
    }
  }
  function up() {
    if (run && run.phase === 'hold' && holding) { holding = false; R.release(run); achoo(false); }
  }

  function end() {
    var res = R.finishRun(save, run);
    if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: R.score(run) });
    store();
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) Mailbox.finished();
    var v = R.venue(run.venue), m = R.metres(run);
    $('endTitle').textContent = run.auto ? 'Held it too long!' : m > 80 ? 'Bless you!!' : 'Bless you.';
    var shh = run.hits.filter(function (h) { return h.effect === 'shush'; }).length;
    $('endQuip').textContent = m + ' m across ' + v.name.toLowerCase() + (shh ? ', and ' + shh + ' ' + (shh > 1 ? 'people' : 'person') + ' told you off' : '') + '.';
    $('endScore').textContent = R.score(run).toLocaleString('en');
    $('endBest').textContent = res.best && save.plays > 1 ? '🎉 New best!' : 'best ' + save.best.toLocaleString('en');
    $('endCoins').textContent = '+' + res.coins + ' 🪙  (' + save.coins + ' 🪙)';
    var idx = R.VENUES.indexOf(v);
    $('endOpened').textContent = res.opened ? '🔓 ' + R.VENUES[idx + 1].icon + ' ' + R.VENUES[idx + 1].name + ' is open!' :
      idx + 1 < R.VENUES.length && save.unlocked === idx + 1 ? 'Reach ' + v.unlock + ' m to open ' + R.VENUES[idx + 1].name + '.' : '';
    if (res.opened) room = R.VENUES[idx + 1].id;
    show('end');
  }

  // ---------- drawing ----------
  var FONT = 'ui-rounded, "Arial Rounded MT Bold", system-ui';
  function label(t, x, y, size, color) { ctx.font = '900 ' + size + 'px ' + FONT; ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.3; ctx.strokeStyle = '#2b2350'; ctx.strokeText(t, x, y); ctx.fillStyle = color || '#fff'; ctx.fillText(t, x, y); }
  function flag(x, h, color) { ctx.fillStyle = '#fff'; ctx.fillRect(x - 2.5, R.GROUND - h, 5, h); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x + 2, R.GROUND - h); ctx.lineTo(x + 40, R.GROUND - h + 13); ctx.lineTo(x + 2, R.GROUND - h + 26); ctx.fill(); }
  // A phone shows 250 ahead of the sneezer. A wide screen shows him further in, and what stands in the room
  // fades in at the same distance, so nobody sees more of what is coming.
  function clear(x) { return FairPlay.fade(x - run.x, 270, 60); }
  function draw(time) {
    var camX = Math.max(Math.min(0, 180 - W / 2), run.x - Math.max(110, W / 2 - 70));
    var wantY = Math.min(0, run.y - 240);
    camY += (wantY - camY) * (1 - Math.pow(0.85, Math.min(3, (time - drawn) * 60))); drawn = time;
    ctx.save(); ctx.translate(0, DROP - camY);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    Art.wall(ctx, run.venue, camX * 0.5, W, camY - DROP, time);
    ctx.translate(-camX, 0);
    // floor with metre marks
    Art.floor(ctx, run.venue, camX, W, H + 400);
    var step = 10 * R.PX_PER_M;
    for (var m = Math.floor((camX - R.START.x) / step); m <= Math.ceil((camX + W - R.START.x) / step); m++) {
      if (m <= 0) continue;
      var mx = R.START.x + m * step;
      ctx.fillStyle = '#fff'; ctx.fillRect(mx - 2, R.GROUND, 4, 14); label(m * 10 + ' m', mx, R.GROUND + 28, 15);
    }
    var rb = save.rooms[run.venue];
    if (rb && rb.bestM) {
      var bx = R.START.x + rb.bestM * R.PX_PER_M;
      flag(bx, 100, '#e2453c'); label('best', bx + 14, R.GROUND - 112, 14, '#ffe27a');
    }
    var v = R.venue(run.venue), idx = R.VENUES.indexOf(v);
    if (idx + 1 < R.VENUES.length && save.unlocked === idx + 1) {
      var ux = R.START.x + v.unlock * R.PX_PER_M;
      flag(ux, 130, '#4cc26b'); label('next room', ux + 14, R.GROUND - 142, 14, '#c9f7c0');
    }
    Toons.draw(ctx, '🪑', R.START.x - 4, R.GROUND - 24, 54);
    run.objs.forEach(function (o) {
      var see = clear(o.x); if (o.x < camX - 60 || o.x > camX + W + 60 || !see) return;
      var k = R.kindOf(run, o.effect);
      ctx.globalAlpha = see; ctx.fillStyle = 'rgba(30,15,40,.25)'; ctx.beginPath(); ctx.ellipse(o.x, R.GROUND + 3, k.r, 5, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = o.used ? 0.6 : see;
      Toons.draw(ctx, k.icon, o.x, R.GROUND - k.h * 0.62 + 6, k.h * 1.25);
      ctx.globalAlpha = 1;
    });
    run.peppers.forEach(function (p) {
      if (p.taken || p.x < camX - 40 || p.x > camX + W + 40 || !clear(p.x)) return;
      ctx.globalAlpha = clear(p.x);
      ctx.fillStyle = 'rgba(255,240,170,.55)'; ctx.beginPath(); ctx.arc(p.x, p.y, 24 + Math.sin(time * 6 + p.x) * 3, 0, 7); ctx.fill();
      Toons.draw(ctx, '🌶️', p.x, p.y + Math.sin(time * 3 + p.x) * 4, 36);
      ctx.globalAlpha = 1;
    });
    drops.forEach(function (d) {
      if (d.germ) { ctx.globalAlpha = Math.max(0, 1 - d.age); Toons.draw(ctx, '🦠', d.x, d.y, 20); ctx.globalAlpha = 1; return; }
      ctx.fillStyle = 'rgba(120,200,255,' + Math.max(0, 1 - d.age) + ')'; ctx.beginPath(); ctx.arc(d.x, d.y, 4, 0, 7); ctx.fill();
    });
    // you
    if (run.phase === 'hold') {
      var shiver = run.p > 0.75 ? Math.sin(time * 50) * 1.6 : 0;
      Toons.person(ctx, 'sneezer', run.x + shiver, run.y + 30, 74, { rot: -run.p * 0.9, mood: run.p > 0.05 ? 'strain' : undefined, arms: run.p > 0.55 ? 'up' : undefined });
    } else Toons.person(ctx, 'sneezer', run.x, run.y + 30, 74, { rot: run.spin, mood: run.phase === 'done' ? 'dizzy' : 'sneeze', arms: 'up' });
    if (run.phase === 'done') Toons.draw(ctx, '💫', run.x, run.y - 44 + Math.sin(time * 6) * 3, 36);
    if (run.phase === 'hold') drawPressure(time);
    pops.forEach(function (q) {
      ctx.globalAlpha = Math.min(1, (1 - q.age) * 2); label(q.text, Math.max(camX + 90, q.x), q.y - q.age * 40, 28, '#ffe27a'); ctx.globalAlpha = 1;
    });
    ctx.restore();
    if (run.y - camY + DROP < -10) label('▲', 110, 76, 24);
    $('score').textContent = R.metres(run) + ' m' + (run.bonus ? ' +' + run.bonus : '');
    $('tissues').textContent = run.tissues ? (run.tissues > 5 ? '🧻×' + run.tissues : new Array(run.tissues + 1).join('🧻')) : '—';
  }

  function drawPressure(time) {
    var p = run.p, a = R.angleOf(p) * Math.PI / 180;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.moveTo(run.x, run.y); ctx.lineTo(run.x + Math.cos(a) * (60 + p * 80), run.y - Math.sin(a) * (60 + p * 80)); ctx.stroke();
    ctx.setLineDash([]);
    var words = p < 0.01 ? 'Hold to sneeze' : p < 0.35 ? 'ah…' : p < 0.6 ? 'ah… ah…' : p < 0.8 ? 'AH… AH…' : 'AH… AH… AAAH…';
    var wob = p > 0.8 ? Math.sin(time * 40) * 3 : 0;
    function bar(x, y, w, h, r, color) { ctx.fillStyle = color; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); ctx.fill(); }
    bar(88, 304, 212, 92, 24, 'rgba(43,35,80,.35)'); bar(88, 298, 212, 92, 24, '#fffdf4');
    ctx.font = '900 ' + Math.round(18 + p * 10) + 'px ' + FONT; ctx.fillStyle = '#2b2350';
    ctx.fillText(words, 194 + wob, 330);
    bar(108, 356, 172, 18, 9, '#e3dcec'); if (p > 0.01) bar(108, 356, Math.max(18, 172 * p), 18, 9, p > 0.85 ? '#e2453c' : p > 0.4 ? '#ffb52e' : '#5fc3f2');
  }

  cv.addEventListener('pointerdown', function (e) { e.preventDefault(); down(); });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---------- title: rooms and upgrades ----------
  var COVER = { library: '📚', wedding: '💐', cinema: '🍿', royal: '👑', exam: '🎒' };
  function title() {
    Art.room(room);
    $('titleBest').textContent = save.best ? '🏆 Best ' + save.best.toLocaleString('en') + ' (' + save.bestM + ' m)' : '';
    var box = $('rooms'); box.innerHTML = '';
    R.VENUES.forEach(function (v, i) {
      var b = document.createElement('button'), open = i < save.unlocked, rb = save.rooms[v.id];
      b.innerHTML = '<span></span><small></small>';
      if (open) b.querySelector('span').appendChild(Toons.el(COVER[v.id], 36)); else b.querySelector('span').textContent = '🔒';
      b.querySelector('small').textContent = open ? (rb && rb.bestM ? rb.bestM + ' m' : v.name.replace('The ', '')) : R.VENUES[i - 1].unlock + ' m ' + R.VENUES[i - 1].icon;
      b.disabled = !open;
      b.title = v.name;
      if (v.id === room) b.classList.add('on');
      b.addEventListener('click', function () { room = v.id; title(); });
      box.appendChild(b);
    });
    $('playBtn').textContent = '▶ ' + R.venue(room).name;
    $('coins').textContent = '🪙 ' + save.coins.toLocaleString('en');
    var shop = $('shop'); shop.innerHTML = '';
    R.UPGRADES.forEach(function (u) {
      var b = document.createElement('button'), lvl = save.ups[u.id] || 0, cost = R.nextCost(save, u.id);
      b.innerHTML = '<b></b><span></span><i></i>';
      b.querySelector('b').appendChild(Toons.el({ tissues: '🧻', lungs: '💨', sauce: '🌶️' }[u.id], 38));
      b.querySelector('span').textContent = u.name + ' ' + new Array(lvl + 1).join('●') + new Array(u.cost.length - lvl + 1).join('○');
      b.querySelector('i').textContent = cost ? cost + ' 🪙' : 'MAX';
      if (!cost) b.classList.add('max');
      b.disabled = !cost || save.coins < cost;
      b.addEventListener('click', function () { if (R.buy(save, u.id)) { store(); if (navigator.vibrate) navigator.vibrate(15); title(); } });
      shop.appendChild(b);
    });
    show('title');
  }
  $('playBtn').addEventListener('click', start);
  $('againBtn').addEventListener('click', start);
  $('homeBtn').addEventListener('click', title);
  $('backBtn').addEventListener('click', title);
  title();
  Toons.fill();
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return run && run.phase === 'fly' ? R.score(run) : run && run.phase === 'hold' ? 0 : null; };
})();
