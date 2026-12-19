/* Germ Rocket (folder sneezerocket): screens, drawing and input. Rules and physics are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules;
  var GAME = 'sneezerocket', SAVE_KEY = GAME + '.v1';
  var W = 360, H = 640;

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
    scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  window.addEventListener('resize', fit);

  var run = null, holding = false, last = 0, pops = [], drops = [], seenHits = 0, seenGot = 0, doneAt = 0, camY = 0;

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
    if (seenGot < run.got) { seenGot = run.got; pops.push({ text: '🌶️ +1 🧻', x: run.x, y: run.y - 40, age: 0 }); if (navigator.vibrate) navigator.vibrate([8, 20, 8]); }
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
  var LOOKS = {
    library: { wall: '#e9dcc0', floor: '#9b6b43', mark: '#7d5232' },
    wedding: { wall: '#fbf3ea', floor: '#d98aa0', mark: '#b86a80' },
    cinema: { wall: '#2a1f33', floor: '#7a1f2b', mark: '#5a1520' },
    royal: { wall: '#8c2430', floor: '#e8e0cc', mark: '#b9ad90' },
    exam: { wall: '#e8e4d3', floor: '#b08458', mark: '#8d6640' }
  };

  function draw(time) {
    var look = LOOKS[run.venue];
    var camX = Math.max(0, run.x - 110);
    var wantY = Math.min(0, run.y - 240);
    camY += (wantY - camY) * 0.15;
    ctx.fillStyle = look.wall; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(0, -camY);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    backdrop(run.venue, camX * 0.5, time);
    ctx.translate(-camX, 0);
    // floor with metre marks
    ctx.fillStyle = look.floor; ctx.fillRect(camX, R.GROUND, W, H + 400);
    ctx.fillStyle = look.mark; ctx.font = 'bold 13px system-ui';
    var step = 10 * R.PX_PER_M;
    for (var m = Math.floor((camX - R.START.x) / step); m <= Math.ceil((camX + W - R.START.x) / step); m++) {
      if (m <= 0) continue;
      var mx = R.START.x + m * step;
      ctx.fillRect(mx - 1, R.GROUND, 2, 14); ctx.fillText(m * 10 + ' m', mx, R.GROUND + 26);
    }
    var rb = save.rooms[run.venue];
    if (rb && rb.bestM) {
      var bx = R.START.x + rb.bestM * R.PX_PER_M;
      ctx.fillStyle = '#e8453c'; ctx.fillRect(bx - 2, R.GROUND - 90, 4, 90); ctx.fillText('🏆 best', bx, R.GROUND - 100);
    }
    var v = R.venue(run.venue), idx = R.VENUES.indexOf(v);
    if (idx + 1 < R.VENUES.length && save.unlocked === idx + 1) {
      var ux = R.START.x + v.unlock * R.PX_PER_M;
      ctx.fillStyle = '#4cc26b'; ctx.fillRect(ux - 2, R.GROUND - 120, 4, 120); ctx.fillText('🔓 ' + R.VENUES[idx + 1].icon, ux, R.GROUND - 130);
    }
    ctx.fillStyle = '#000';
    ctx.font = '50px system-ui'; ctx.fillText('🪑', R.START.x - 4, R.GROUND - 28);
    run.objs.forEach(function (o) {
      if (o.x < camX - 60 || o.x > camX + W + 60) return;
      var k = R.kindOf(run, o.effect);
      ctx.font = Math.round(k.h * 1.1) + 'px system-ui';
      ctx.globalAlpha = o.used ? 0.6 : 1;
      ctx.fillText(k.icon, o.x, R.GROUND - k.h / 2);
      ctx.globalAlpha = 1;
    });
    run.peppers.forEach(function (p) {
      if (p.taken || p.x < camX - 40 || p.x > camX + W + 40) return;
      ctx.fillStyle = 'rgba(255,90,60,.25)'; ctx.beginPath(); ctx.arc(p.x, p.y, 20 + Math.sin(time * 6 + p.x) * 3, 0, 7); ctx.fill();
      ctx.fillStyle = '#000'; ctx.font = '28px system-ui'; ctx.fillText('🌶️', p.x, p.y + Math.sin(time * 3 + p.x) * 4);
    });
    drops.forEach(function (d) {
      if (d.germ) { ctx.globalAlpha = Math.max(0, 1 - d.age); ctx.fillStyle = '#000'; ctx.font = '14px system-ui'; ctx.fillText('🦠', d.x, d.y); ctx.globalAlpha = 1; return; }
      ctx.fillStyle = 'rgba(120,200,255,' + Math.max(0, 1 - d.age) + ')'; ctx.beginPath(); ctx.arc(d.x, d.y, 3, 0, 7); ctx.fill();
    });
    // you
    ctx.fillStyle = '#000';
    ctx.save(); ctx.translate(run.x, run.y);
    if (run.phase === 'hold') {
      ctx.rotate(-run.p * 1.1);
      ctx.font = '40px system-ui'; ctx.fillText(run.p > 0.75 ? '😫' : run.p > 0.05 ? '😤' : '🤧', 0, 0);
    } else {
      ctx.rotate(run.spin); ctx.font = '40px system-ui'; ctx.fillText(run.phase === 'done' ? '😵' : '🤧', 0, 0);
    }
    ctx.restore();
    if (run.phase === 'hold') drawPressure(time);
    pops.forEach(function (q) {
      ctx.globalAlpha = 1 - q.age; ctx.font = 'bold 24px system-ui'; ctx.lineWidth = 5; ctx.strokeStyle = '#2b2622'; ctx.fillStyle = '#ffcf4a';
      ctx.strokeText(q.text, q.x, q.y - q.age * 40); ctx.fillText(q.text, q.x, q.y - q.age * 40); ctx.globalAlpha = 1;
    });
    ctx.restore();
    if (run.y - camY < -10) { ctx.fillStyle = '#000'; ctx.font = '20px system-ui'; ctx.fillText('⬆️', 110, 70); }
    $('score').textContent = R.metres(run) + ' m' + (run.bonus ? ' +' + run.bonus : '');
    $('tissues').textContent = run.tissues ? (run.tissues > 5 ? '🧻×' + run.tissues : new Array(run.tissues + 1).join('🧻')) : '—';
  }

  // Each room's far wall, scrolling at half speed (px = camera x / 2).
  function backdrop(id, px, time) {
    var G = R.GROUND, i, sx, first = Math.floor(px / 120) - 1;
    if (id === 'library') {
      for (i = first; i < first + 6; i++) {
        sx = i * 120 - px;
        ctx.fillStyle = '#7a4f2e'; ctx.fillRect(sx + 6, 190, 100, G - 190);
        for (var s = 0; s < 5; s++) {
          var sy = 200 + s * 70;
          ctx.fillStyle = '#5a3820'; ctx.fillRect(sx + 6, sy + 56, 100, 6);
          for (var b = 0; b < 9; b++) {
            ctx.fillStyle = ['#b23a3a', '#3a6db2', '#3a9a5a', '#d6a33a', '#7a4ab2'][Math.abs(i * 7 + s * 3 + b) % 5];
            ctx.fillRect(sx + 10 + b * 10.5, sy + 14 + ((b * 7 + s) % 3) * 4, 8, 42 - ((b * 7 + s) % 3) * 4);
          }
        }
      }
    } else if (id === 'wedding') {
      for (i = first; i < first + 6; i++) {
        sx = i * 120 - px;
        ctx.fillStyle = '#c9b48a'; arch(sx + 28, 170, 64, 200); ctx.fill();
        var cols = ['#e86a8a', '#6ab0e8', '#f2d35a', '#7ad07a'];
        for (var q = 0; q < 4; q++) { ctx.fillStyle = cols[(q + Math.abs(i)) % 4]; arch(sx + 34 + (q % 2) * 27, 180 + Math.floor(q / 2) * 90, 25, 82); ctx.fill(); }
        ctx.fillStyle = '#8a5a34'; ctx.fillRect(sx + 4, G - 64, 108, 12); ctx.fillRect(sx + 8, G - 52, 8, 52); ctx.fillRect(sx + 100, G - 52, 8, 52);
        ctx.strokeStyle = '#7ab86a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx, 140); ctx.quadraticCurveTo(sx + 60, 175, sx + 120, 140); ctx.stroke();
        ctx.fillStyle = '#000'; ctx.font = '16px system-ui'; ctx.fillText('🌸', sx + 60, 158);
      }
    } else if (id === 'cinema') {
      var sc = 20 - px * 0.2;
      var glow = 0.7 + Math.sin(time * 5) * 0.15;
      ctx.fillStyle = 'rgba(200,220,255,' + glow + ')'; ctx.fillRect(sc, 150, 900, 220);
      ctx.fillStyle = '#000'; ctx.font = '80px system-ui'; ctx.fillText('🦖', sc + 200 + Math.sin(time) * 30, 270); ctx.fillText('🏃', sc + 420 + Math.sin(time * 1.3) * 20, 290);
      for (var row = 0; row < 2; row++) {
        for (i = Math.floor(px / 60) - 1; i < Math.floor(px / 60) + 8; i++) {
          sx = i * 60 - px + row * 30;
          ctx.fillStyle = row ? '#4a1420' : '#3a0f18';
          ctx.beginPath(); ctx.arc(sx + 24, G - 70 + row * 36, 22, Math.PI, 0); ctx.fill(); ctx.fillRect(sx + 2, G - 70 + row * 36, 44, 30);
        }
      }
    } else if (id === 'royal') {
      for (i = first; i < first + 6; i++) {
        sx = i * 120 - px;
        ctx.fillStyle = 'rgba(255,215,120,.18)'; ctx.fillRect(sx, 0, 6, G);
        ctx.fillStyle = '#d4a640'; ctx.fillRect(sx + 26, 210, 68, 86); ctx.fillStyle = '#3b2a1e'; ctx.fillRect(sx + 32, 216, 56, 74);
        ctx.fillStyle = '#000'; ctx.font = '38px system-ui'; ctx.fillText(['👸', '🤴', '🧔', '👵'][Math.abs(i) % 4], sx + 60, 254);
        ctx.strokeStyle = '#d4a640'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + 60, 0); ctx.lineTo(sx + 60, 110); ctx.stroke();
        ctx.fillStyle = '#d4a640'; ctx.beginPath(); ctx.ellipse(sx + 60, 118, 34, 8, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff3b0'; for (var c = -2; c <= 2; c++) { ctx.beginPath(); ctx.arc(sx + 60 + c * 14, 104, 3, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#f4efe2'; ctx.fillRect(sx, G - 58, 120, 14); ctx.fillStyle = '#6a3a20'; ctx.fillRect(sx + 10, G - 44, 8, 44); ctx.fillRect(sx + 100, G - 44, 8, 44);
      }
    } else if (id === 'exam') {
      var bxx = 30 - px * 0.4;
      ctx.fillStyle = '#2f5a3a'; ctx.fillRect(bxx, 150, 700, 150); ctx.strokeStyle = '#8a6a40'; ctx.lineWidth = 8; ctx.strokeRect(bxx, 150, 700, 150);
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '22px system-ui'; ctx.textAlign = 'left';
      ctx.fillText('x² + 2x − 8 = 0', bxx + 30, 200); ctx.fillText('NO TALKING. NO SNEEZING.', bxx + 300, 250); ctx.textAlign = 'center';
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bxx + 640, 110, 22, 0, 7); ctx.fill(); ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bxx + 640, 110); ctx.lineTo(bxx + 640 + Math.cos(time) * 14, 110 + Math.sin(time) * 14); ctx.stroke();
      for (i = Math.floor(px / 70) - 1; i < Math.floor(px / 70) + 7; i++) {
        sx = i * 70 - px;
        ctx.fillStyle = '#c49a6c'; ctx.fillRect(sx + 6, G - 60, 56, 8); ctx.fillStyle = '#7a5a3a'; ctx.fillRect(sx + 10, G - 52, 5, 52); ctx.fillRect(sx + 52, G - 52, 5, 52);
        ctx.fillStyle = '#fff'; ctx.fillRect(sx + 20, G - 66, 18, 6);
      }
    }
  }
  function arch(x, y, w, h) {
    ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath();
  }

  function drawPressure(time) {
    var p = run.p, a = R.angleOf(p) * Math.PI / 180;
    ctx.strokeStyle = 'rgba(43,38,34,.45)'; ctx.lineWidth = 4; ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.moveTo(run.x, run.y); ctx.lineTo(run.x + Math.cos(a) * (60 + p * 80), run.y - Math.sin(a) * (60 + p * 80)); ctx.stroke();
    ctx.setLineDash([]);
    var words = p < 0.01 ? 'Hold to sneeze 👇' : p < 0.35 ? 'ah…' : p < 0.6 ? 'ah… ah…' : p < 0.8 ? 'AH… AH…' : 'AH… AH… AAAH…';
    var wob = p > 0.8 ? Math.sin(time * 40) * 3 : 0;
    ctx.fillStyle = 'rgba(255,248,234,.92)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(90, 300, 200, 86, 16); else ctx.rect(90, 300, 200, 86); ctx.fill();
    ctx.font = 'bold ' + Math.round(18 + p * 10) + 'px system-ui'; ctx.fillStyle = '#2b2622';
    ctx.fillText(words, 190 + wob, 330);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(110, 360, 160, 14);
    ctx.fillStyle = p > 0.85 ? '#e8453c' : p > 0.4 ? '#ffcf4a' : '#8fd3ff'; ctx.fillRect(110, 360, 160 * p, 14);
  }

  cv.addEventListener('pointerdown', function (e) { e.preventDefault(); down(); });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---------- title: rooms and upgrades ----------
  function title() {
    $('titleBest').textContent = save.best ? '🏆 Best ' + save.best.toLocaleString('en') + ' (' + save.bestM + ' m)' : '';
    var box = $('rooms'); box.innerHTML = '';
    R.VENUES.forEach(function (v, i) {
      var b = document.createElement('button'), open = i < save.unlocked, rb = save.rooms[v.id];
      b.innerHTML = '<span></span><small></small>';
      b.querySelector('span').textContent = open ? v.icon : '🔒';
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
      b.querySelector('b').textContent = u.icon;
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
})();
