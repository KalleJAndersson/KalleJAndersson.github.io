/* Two Scoops, Please! : drawing, input and screens. Rules live in rules.js. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('view'), g = canvas.getContext('2d');
  var W = 540, H = 760, scale = 1, dpr = 1;
  var R = 50;                          // scoop radius in canvas units
  var SAVE = 'scoops.run', BEST = 'scoops.best';

  var run = null, day = null;
  var mode = 'title';                  // title | play | shop
  var pause = 0;                       // seconds of no input between guests
  var autoServe = -1;                  // countdown to handing over a full cone
  var parts = [];                      // falling scoops, puddles, floating text
  var leaving = null;                  // the cone and guest that just left
  var bubble = null;                   // guest's reaction
  var lastT = 0;

  // ------------------------------------------------------------ layout

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    var cw = canvas.clientWidth, ch = canvas.clientHeight;
    scale = cw / W;
    H = Math.max(560, ch / scale);
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(H * scale * dpr);
  }
  window.addEventListener('resize', resize);

  function rimY() { return H - 158; }
  function scoopY(i) { return rimY() - R * 0.5 - i * R * 1.42; }
  function stackX(x) { return W / 2 + x * R; }
  function scooperY() {
    var n = day ? day.cone.stack.length : 0;
    return Math.max(270, scoopY(n) - R * 1.6);
  }

  // ------------------------------------------------------------ storage

  function save() { try { localStorage.setItem(SAVE, JSON.stringify(run)); } catch (e) { /* ignore */ } }
  function load() {
    try {
      var r = JSON.parse(localStorage.getItem(SAVE));
      if (r && r.upgrades && r.day >= 1) return r;
    } catch (e) { /* ignore */ }
    return null;
  }
  function best() { try { return +localStorage.getItem(BEST) || 0; } catch (e) { return 0; } }
  function weekStars(r) { return r.stars.slice(0, SC.TUNING.weekDays).reduce(function (a, b) { return a + b; }, 0); }

  // ------------------------------------------------------------ screens

  function show(id) {
    ['title', 'shop'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
    var playing = id === null;
    $('topbar').classList.toggle('hidden', !playing && !run);
    $('controls').classList.toggle('hidden', !playing);
  }

  function titleScreen() {
    mode = 'title';
    var saved = load();
    $('startBtn').textContent = saved ? 'Open day ' + saved.day : 'Open the stand';
    $('newRunBtn').classList.toggle('hidden', !saved);
    var b = best();
    $('bestLine').textContent = b ? 'Best summer week: ' + b + ' of ' + SC.TUNING.weekDays * 3 + ' stars' : '';
    show('title');
    $('topbar').classList.add('hidden');
  }

  function startDay() {
    day = SC.newDay(run);
    mode = 'play';
    parts = []; leaving = null; bubble = null; autoServe = -1;
    pause = 0.8;
    buildTubs();
    show(null);
    SFX.bell();
  }

  function buildTubs() {
    var box = $('tubs');
    box.innerHTML = '';
    SC.flavorsForDay(run.day).forEach(function (id, i) {
      var f = SC.FLAVOR[id];
      var b = document.createElement('button');
      b.className = 'tub' + (id === 'chocolate' ? ' darktub' : '');
      b.dataset.flavor = id;
      b.style.setProperty('--fl', f.color);
      b.style.setProperty('--fd', f.dark);
      b.innerHTML = '<span class="blob" style="background:' + f.color + '"></span>' + f.name + '<span class="key">' + (i + 1) + '</span>';
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); tapTub(id); });
      box.appendChild(b);
    });
  }

  function closeDay() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var res = SC.endDay(run, day);
    mode = 'shop';
    if (!dailyKey && run.stars.length === SC.TUNING.weekDays) {
      var ws = weekStars(run);
      try { if (ws > best()) localStorage.setItem(BEST, ws); } catch (e) { /* ignore */ }
    }
    if (!dailyKey) save();
    $('shopTitle').textContent = 'Closing time on day ' + day.day + '!';
    var st = '';
    for (var i = 0; i < 3; i++) st += '<span class="' + (i < res.stars ? 'pop' : 'dim') + '" style="animation-delay:' + (0.75 + i * 0.25) + 's">⭐</span>';
    $('starsRow').innerHTML = st;
    var faces = { delighted: '😍', happy: '😊', meh: '😐', grumpy: '😠' };
    var log = day.log.map(function (l) { return '<span title="' + l.name + '">' + (l.left ? '🚶' : faces[l.mood]) + '</span>'; }).join('');
    $('payout').innerHTML = '<div class="log">' + log + '</div>' +
      'You earned <b>' + day.earned + '</b> coins (goal ' + day.target + ').' +
      (day.perfect ? ' ' + day.perfect + ' perfect cone' + (day.perfect > 1 ? 's' : '') + '!' : '') +
      (res.bonus ? '<br>Star bonus: <b>+' + res.bonus + '</b>' : '') +
      (day.left ? '<br>' + day.left + ' guest' + (day.left > 1 ? 's' : '') + ' got tired of waiting.' : '');
    $('weekBanner').classList.toggle('hidden', !res.weekDone || !!dailyKey);
    $('shopItems').classList.toggle('hidden', !!dailyKey);
    $('sCoins').parentNode.parentNode.classList.toggle('hidden', !!dailyKey);
    if (dailyKey) {
      $('shopTitle').textContent = 'Daily orders done!';
      DailyRun.finish('scoops', dailyKey, day.earned, $('payout'));
    }
    var nf = SC.FLAVORS.filter(function (f) { return f.day === run.day; })[0];
    $('nextBtn').textContent = 'Open day ' + run.day + (nf ? ' (new: ' + nf.name + '!)' : '');
    if (dailyKey) $('nextBtn').textContent = 'Back to the beach';
    renderShop();
    show('shop');
    $('controls').classList.add('hidden');
    SFX.drum();
    for (var k = 0; k < res.stars; k++) setTimeout(SFX.sparkle, 800 + k * 250);
  }

  function renderShop() {
    $('sCoins').textContent = run.coins;
    $('hCoins').textContent = run.coins;
    var box = $('shopItems');
    box.innerHTML = '';
    SC.UPGRADES.forEach(function (u) {
      var lvl = run.upgrades[u.id], cost = SC.upgradeCost(run, u.id);
      var el = document.createElement('div');
      el.className = 'up';
      el.innerHTML = '<div class="t"><b>' + u.name + '</b><span class="d">' + u.desc + '</span>' +
        '<div class="lv">' + '●'.repeat(lvl) + '○'.repeat(u.cost.length - lvl) + '</div></div>';
      var b = document.createElement('button');
      b.textContent = cost === null ? 'Max' : '🪙 ' + cost;
      b.disabled = cost === null || run.coins < cost;
      b.addEventListener('click', function () {
        if (SC.buy(run, u.id)) { SFX.coin(); save(); renderShop(); }
      });
      el.appendChild(b);
      box.appendChild(el);
    });
  }

  // ------------------------------------------------------------ actions

  function canAct() { return mode === 'play' && pause <= 0 && !SC.dayOver(day); }

  function tapTub(id) {
    SFX.unlock();
    if (!canAct()) return;
    var c = SC.current(day);
    if (day.cone.stack.length >= c.order.length) return;
    var res = SC.drop(run, day, id);
    if (!res.ok) return;
    SFX.note(SC.FLAVORS.map(function (f) { return f.id; }).indexOf(id));
    SFX.scoop();
    var st = day.cone.stack;
    if (res.fell) {
      harvestFallen();
      SFX.splat();
    } else {
      st[st.length - 1].anim = 1;
      setTimeout(function () { SFX.plop(st.length); sprinkleBurst(stackX(st[st.length - 1].x || 0), scoopY(st.length - 1)); }, 120);
    }
  }

  function doServe() {
    if (!canAct() || !day.cone.stack.length) return;
    var c = SC.current(day);
    var stack = day.cone.stack.slice();
    var gr = SC.serve(run, day);
    if (!gr) return;
    leaving = { stack: stack, t: 0, look: c.look, mood: gr.mood };
    var say = { delighted: ['Perfect!', 'Wow!', 'Dreamy!'], happy: ['Yum!', 'Thanks!', 'Lovely!'], meh: ['Hmm...', 'Close enough.'], grumpy: ["That's not mine!", 'Huh?'] }[gr.mood];
    bubble = { text: say[Math.floor(Math.random() * say.length)], t: 1.4, mood: gr.mood };
    floatText('+' + gr.pay, W / 2, scooperY(), '#c07a00');
    if (gr.perfect) { floatText('Perfect cone!', W / 2, scooperY() - 40, '#e0587f'); confetti(W / 2, scooperY()); setTimeout(SFX.sparkle, 350); }
    if (gr.mood === 'delighted') SFX.cheer(); else if (gr.mood === 'happy') SFX.yay(); else SFX.hmm();
    if (gr.pay) setTimeout(SFX.coin, 250);
    pause = 0.9;
    autoServe = -1;
  }

  function doBin() {
    if (!canAct() || !day.cone.stack.length) return;
    SC.bin(run, day);
    harvestFallen();
    SFX.splat();
    autoServe = -1;
  }

  // every button answers with a little pop
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button'); if (b && !b.classList.contains('tub')) SFX.pop(); });
  $('serveBtn').addEventListener('click', doServe);
  $('binBtn').addEventListener('click', doBin);
  // Daily orders: one seeded day-3 shift with no upgrades, the same for everyone.
  var dailyKey = null;
  function startDaily(seed, key) {
    SFX.unlock();
    dailyKey = key;
    run = SC.newRun(seed);
    run.day = 3;
    startDay();
  }
  $('startBtn').addEventListener('click', function () {
    SFX.unlock();
    dailyKey = null;
    run = load() || SC.newRun((Date.now() % 1e9) | 0);
    startDay();
  });
  $('newRunBtn').addEventListener('click', function () {
    try { localStorage.removeItem(SAVE); } catch (e) { /* ignore */ }
    titleScreen();
  });
  $('nextBtn').addEventListener('click', function () {
    if (!dailyKey) return startDay();
    dailyKey = null; run = null;
    titleScreen();
  });
  DailyRun.mount({ game: 'scoops', title: 'Two Scoops, Please!', url: 'kallejandersson.github.io/scoops/',
    after: $('newRunBtn'), btnClass: 'big', label: 'Daily orders', onPlay: startDaily });
  $('muteBtn').addEventListener('click', function () { $('muteBtn').classList.toggle('off', SFX.toggle()); });
  $('muteBtn').classList.toggle('off', SFX.isMuted());

  document.addEventListener('keydown', function (e) {
    if (mode !== 'play') return;
    var n = parseInt(e.key, 10);
    var fl = run ? SC.flavorsForDay(run.day) : [];
    if (n >= 1 && n <= fl.length) tapTub(fl[n - 1]);
    else if (e.key === ' ') { e.preventDefault(); doServe(); }
    else if (e.key === 'b' || e.key === 'B') doBin();
    else if (e.key === 'm' || e.key === 'M') $('muteBtn').click();
  });

  // tapping the cone area also drops the next flavour of the order: handy one-thumb play
  canvas.addEventListener('pointerdown', function (e) {
    if (!canAct()) return;
    var rect = canvas.getBoundingClientRect();
    var y = (e.clientY - rect.top) / scale;
    if (y < 230) return;
    var c = SC.current(day), n = day.cone.stack.length;
    if (n < c.order.length) tapTub(c.order[n]);
  });

  // ------------------------------------------------------------ particles

  function harvestFallen() {
    var fallen = day.cone.fallen;
    var base = day.cone.stack.length;
    fallen.forEach(function (s, k) {
      var i = base + k;
      parts.push({
        kind: 'scoop', flavor: s.flavor, melt: s.melt,
        x: stackX(s.x), y: scoopY(i),
        vx: (s.dir || (Math.random() - 0.5)) * (60 + Math.random() * 60), vy: -60 - Math.random() * 40, rot: 0,
        life: 3
      });
    });
    day.cone.fallen = [];
  }

  var RAINBOW = ['#ff4f8b', '#ffb000', '#3ccf6e', '#2f9bff', '#a66bff', '#ff7a2f'];
  function sprinkleBurst(x, y) {
    for (var i = 0; i < 8; i++) {
      var a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 80;
      parts.push({ kind: 'confetti', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.6, c: RAINBOW[i % 6], rot: a });
    }
  }
  function confetti(x, y) {
    for (var i = 0; i < 40; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 160 + Math.random() * 220;
      parts.push({ kind: 'confetti', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.4, c: RAINBOW[i % 6], rot: a });
    }
  }

  function floatText(text, x, y, color) {
    parts.push({ kind: 'text', text: text, x: x, y: y, color: color, life: 1.3 });
  }

  function updateParts(dt) {
    var ground = H - 18;
    parts.forEach(function (p) {
      p.life -= dt;
      if (p.kind === 'scoop') {
        p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vx * dt * 0.02;
        if (p.y > ground) { p.kind = 'puddle'; p.y = ground; p.life = 2.5; SFX.splat(); }
      } else if (p.kind === 'text') {
        p.y -= 40 * dt;
      } else if (p.kind === 'confetti') {
        p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 8;
      }
    });
    parts = parts.filter(function (p) { return p.life > 0; });
  }

  // ------------------------------------------------------------ drawing

  function scoopPath(x, y, r, melt) {
    // a scoop: a round top with a wavy, slightly flattened bottom edge
    var flat = 1 - 0.18 * melt;
    g.beginPath();
    g.moveTo(x - r, y);
    g.bezierCurveTo(x - r, y - r * 1.25 * flat, x + r, y - r * 1.25 * flat, x + r, y);
    var waves = 5;
    for (var i = 0; i < waves; i++) {
      var x0 = x + r - (2 * r) * (i / waves), x1 = x + r - (2 * r) * ((i + 1) / waves);
      g.quadraticCurveTo((x0 + x1) / 2, y + r * (0.42 + 0.25 * melt), x1, y + r * 0.12);
    }
    g.closePath();
  }

  function drawScoop(fid, x, y, r, melt, rot) {
    var f = SC.FLAVOR[fid];
    g.save();
    g.translate(x, y);
    if (rot) g.rotate(rot);
    scoopPath(0, 0, r, melt || 0);
    g.fillStyle = f.color; g.fill();
    g.lineWidth = Math.max(1.5, r * 0.07); g.strokeStyle = f.dark; g.stroke();
    // shine
    g.fillStyle = 'rgba(255,255,255,.45)';
    g.beginPath(); g.ellipse(-r * 0.38, -r * 0.5, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2); g.fill();
    // speckles for chocolate chips / berries
    if (fid === 'chocolate' || fid === 'blueberry' || fid === 'mint') {
      g.fillStyle = fid === 'mint' ? '#5b3a2a' : f.dark;
      [[-0.3, -0.1], [0.25, -0.35], [0.4, 0.05], [-0.05, -0.55], [0.05, 0.1]].forEach(function (p) {
        g.fillRect(p[0] * r, p[1] * r, r * 0.09, r * 0.07);
      });
    }
    // a little face, so every scoop is a character (worried when it melts)
    var m = melt || 0;
    g.fillStyle = '#3b2430';
    g.beginPath(); g.arc(-r * 0.28, -r * 0.18, r * 0.09, 0, Math.PI * 2); g.arc(r * 0.28, -r * 0.18, r * 0.09, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(-r * 0.25, -r * 0.21, r * 0.035, 0, Math.PI * 2); g.arc(r * 0.31, -r * 0.21, r * 0.035, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3b2430'; g.lineWidth = Math.max(1.5, r * 0.06); g.lineCap = 'round';
    g.beginPath();
    if (m > 0.6) g.arc(0, r * 0.12, r * 0.13, Math.PI * 1.15, Math.PI * 1.85);
    else g.arc(0, -r * 0.05, r * 0.15, Math.PI * 0.15, Math.PI * 0.85);
    g.stroke();
    g.fillStyle = 'rgba(255,90,120,.35)';
    g.beginPath(); g.arc(-r * 0.48, 0, r * 0.1, 0, Math.PI * 2); g.arc(r * 0.48, 0, r * 0.1, 0, Math.PI * 2); g.fill();
    // drips as it melts
    if (melt > 0.25) {
      g.fillStyle = f.color;
      var n = melt > 0.6 ? 3 : 2;
      for (var i = 0; i < n; i++) {
        var dx = (-0.5 + i * 0.5) * r, len = r * (0.15 + 0.55 * (melt - 0.25)) * (1 + 0.3 * Math.sin(i * 7));
        g.beginPath(); g.ellipse(dx, r * 0.35 + len / 2, r * 0.09, len / 2, 0, 0, Math.PI * 2); g.fill();
      }
    }
    g.restore();
  }

  function drawCone(x, y, s, waffle) {
    s = s || 1;
    var w = R * 1.0 * s * (1 + 0.08 * (waffle || 0)), h = R * 2.4 * s;
    g.save();
    g.beginPath();
    g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x, y + h); g.closePath();
    g.fillStyle = '#e9b36a'; g.fill();
    g.save(); g.clip();
    g.strokeStyle = '#c98a3e'; g.lineWidth = 2 * s;
    for (var i = -6; i <= 6; i++) {
      g.beginPath(); g.moveTo(x + i * 14 * s, y); g.lineTo(x + i * 14 * s + h * 0.6, y + h); g.stroke();
      g.beginPath(); g.moveTo(x + i * 14 * s, y); g.lineTo(x + i * 14 * s - h * 0.6, y + h); g.stroke();
    }
    g.restore();
    g.fillStyle = '#d99b50';
    g.fillRect(x - w - 3 * s, y - 4 * s, (w + 3 * s) * 2, 9 * s);
    g.restore();
  }

  var LOOKS = [
    { skin: '#ffd9b8', hair: '#4a2f22', hat: 'cap', hatC: '#5fb3e8' },
    { skin: '#8d5a3b', hair: '#1f1410', hat: 'bun', hatC: '#ff7aa2' },
    { skin: '#f6c7a0', hair: '#e7a34a', hat: 'sun', hatC: '#fff3a6' },
    { skin: '#c68b5e', hair: '#2b1a12', hat: 'none', hatC: '' },
    { skin: '#ffe2c9', hair: '#b0603a', hat: 'bow', hatC: '#7fd1b0' },
    { skin: '#a8714f', hair: '#6b6b6b', hat: 'cap', hatC: '#ffb347' }
  ];

  function drawGuest(x, y, look, mood, s) {
    var L = LOOKS[look % LOOKS.length];
    s = s || 1;
    g.save(); g.translate(x, y); g.scale(s, s);
    // shirt
    g.fillStyle = ['#ff9ab8', '#7fc8f8', '#ffd166', '#9be7b0', '#c3a6ff', '#ffb38a'][look % 6];
    g.beginPath(); g.ellipse(0, 95, 62, 50, 0, Math.PI, 0); g.fill();
    // hair back
    g.fillStyle = L.hair;
    g.beginPath(); g.arc(0, 0, 50, 0, Math.PI * 2); g.fill();
    // face
    g.fillStyle = L.skin;
    g.beginPath(); g.arc(0, 8, 44, 0, Math.PI * 2); g.fill();
    g.fillStyle = L.hair;
    g.beginPath(); g.ellipse(0, -28, 44, 18, 0, Math.PI, 0); g.fill();
    // eyes
    g.fillStyle = '#3a2a30';
    var eyeY = 4;
    if (mood === 'delighted') {
      g.strokeStyle = '#3a2a30'; g.lineWidth = 3;
      [-15, 15].forEach(function (ex) { g.beginPath(); g.arc(ex, eyeY + 3, 6, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); });
    } else {
      [-15, 15].forEach(function (ex) { g.beginPath(); g.arc(ex, eyeY, 4.5, 0, Math.PI * 2); g.fill(); });
    }
    // cheeks
    g.fillStyle = 'rgba(255,120,150,.35)';
    g.beginPath(); g.arc(-26, 20, 7, 0, Math.PI * 2); g.arc(26, 20, 7, 0, Math.PI * 2); g.fill();
    // mouth
    g.strokeStyle = '#3a2a30'; g.lineWidth = 3; g.beginPath();
    if (mood === 'delighted' || mood === 'happy') g.arc(0, 22, 12, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (mood === 'meh' || mood === 'waiting') { g.moveTo(-9, 30); g.lineTo(9, 30); }
    else g.arc(0, 38, 11, 1.2 * Math.PI, 1.8 * Math.PI);
    g.stroke();
    // headwear
    g.fillStyle = L.hatC;
    if (L.hat === 'cap') { g.beginPath(); g.ellipse(0, -30, 46, 22, 0, Math.PI, 0); g.fill(); g.fillRect(-4, -32, 62, 8); }
    else if (L.hat === 'bun') { g.fillStyle = L.hair; g.beginPath(); g.arc(0, -52, 16, 0, Math.PI * 2); g.fill(); g.fillStyle = L.hatC; g.fillRect(-10, -42, 20, 6); }
    else if (L.hat === 'sun') { g.beginPath(); g.ellipse(0, -30, 70, 14, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(0, -36, 38, 24, 0, Math.PI, 0); g.fill(); g.fillStyle = '#ff7aa2'; g.fillRect(-38, -38, 76, 6); }
    else if (L.hat === 'bow') { g.beginPath(); g.moveTo(20, -40); g.lineTo(44, -54); g.lineTo(44, -26); g.closePath(); g.moveTo(20, -40); g.lineTo(-4, -54); g.lineTo(-4, -26); g.closePath(); g.fill(); }
    g.restore();
  }

  function roundRect(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  function drawBackdrop() {
    // sea and sand stripes behind the stand
    var sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#bfe9ff'); sky.addColorStop(0.42, '#e8f7ff'); sky.addColorStop(0.43, '#8fd3e8'); sky.addColorStop(0.5, '#bde8f2');
    sky.addColorStop(0.51, '#fff1cf'); sky.addColorStop(1, '#ffe2a8');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // sun
    g.fillStyle = 'rgba(255,200,40,.95)';
    g.beginPath(); g.arc(470, 70, 34, 0, Math.PI * 2); g.fill();
    // a smiling sun
    g.strokeStyle = '#c77800'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.arc(470, 72, 14, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
    g.fillStyle = '#c77800'; g.beginPath(); g.arc(461, 63, 3, 0, Math.PI * 2); g.arc(479, 63, 3, 0, Math.PI * 2); g.fill();
    // awning
    var aw = 0;
    for (var x = 0; x < W; x += 54) {
      g.fillStyle = (aw % 2) ? '#fff' : ['#ff5c93', '#ffb000', '#3ccf6e', '#2f9bff', '#a66bff'][(aw >> 1) % 5]; aw++;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 54, 0); g.lineTo(x + 54, 22); g.arc(x + 27, 22, 27, 0, Math.PI); g.closePath(); g.fill();
    }
    // counter
    g.fillStyle = '#ffffff';
    g.fillRect(0, H - 40, W, 40);
    g.fillStyle = '#ff9ab8';
    g.fillRect(0, H - 40, W, 8);
  }

  function drawTicket(c) {
    var x = 200, y = 58, w = 320, h = 160;
    g.fillStyle = '#fff';
    roundRect(x, y, w, h, 18); g.fill();
    g.strokeStyle = '#f5c2d2'; g.lineWidth = 3; g.stroke();
    // tail toward the guest
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(x + 2, y + 70); g.lineTo(x - 22, y + 86); g.lineTo(x + 2, y + 96); g.fill();
    // mini cone with the order
    var cx = x + 62, base = y + h - 46, r = 17;
    var st = day.cone.stack;
    drawCone(cx, base, 0.42);
    c.order.forEach(function (f, i) {
      var sy = base - r * 0.5 - i * r * 1.38;
      drawScoop(f, cx, sy, r, 0);
      if (i < st.length) {
        g.font = 'bold 18px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
        g.fillStyle = st[i].flavor === f ? '#2fa36b' : '#d9364f';
        g.fillText(st[i].flavor === f ? '✓' : '✗', cx + r + 6, sy - 4);
      } else if (i === st.length) {
        g.strokeStyle = '#ff7aa2'; g.lineWidth = 2;
        g.beginPath(); g.arc(cx, sy - r * 0.2, r + 4 + Math.sin(performance.now() / 150) * 1.5, 0, Math.PI * 2); g.stroke();
      }
    });
    // words
    g.fillStyle = '#5a3b4a'; g.textAlign = 'left'; g.textBaseline = 'top';
    g.font = 'bold 22px "Trebuchet MS", sans-serif';
    g.fillText(c.name + ' would like:', x + 118, y + 14);
    g.font = '19px "Trebuchet MS", sans-serif';
    var lines = c.order.slice().reverse().map(function (f) { return SC.FLAVOR[f].name; });
    lines.forEach(function (t, i) { g.fillText((lines.length > 1 && i === lines.length - 1 ? 'and ' : '') + t, x + 118, y + 46 + i * 21); });
  }

  function drawPatience() {
    var f = Math.max(0, day.waitLeft / day.waitMax);
    var x = 34, y = 222, w = 140, h = 12;
    g.fillStyle = 'rgba(255,255,255,.8)'; roundRect(x, y, w, h, 6); g.fill();
    g.fillStyle = f > 0.5 ? '#7fd1b0' : f > 0.25 ? '#ffc861' : '#ff7a8a';
    roundRect(x, y, Math.max(h, w * f), h, 6); g.fill();
  }

  function draw() {
    g.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    drawBackdrop();
    if (!day || mode === 'title') { drawTitleArt(); return; }

    var c = SC.current(day);
    var handing = leaving && leaving.t < 0.55;
    if (c && !handing) drawScooper(c);
    // guest
    if (c && pause < 0.45) {
      var f = day.waitLeft / day.waitMax;
      var slide = Math.max(0, pause) / 0.45;
      drawGuest(104 - slide * 200, 130, c.look, f > 0.5 ? 'happy' : f > 0.25 ? 'waiting' : 'grumpy');
      if (!slide) { drawTicket(c); drawPatience(); }
    }
    if (leaving) {
      var lt = Math.min(1, leaving.t);
      drawGuest(104 - Math.max(0, lt - 0.5) * 2 * 240, 130, leaving.look, leaving.mood);
      if (lt < 0.55) {
        // the handed-over cone flies to the guest
        var k = lt / 0.55, cx = W / 2 + (130 - W / 2) * k, cy = rimY() + (210 - rimY()) * k, s = 1 - 0.55 * k;
        drawCone(cx, cy, s, run.upgrades.waffle);
        leaving.stack.forEach(function (sc, i) {
          drawScoop(sc.flavor, cx + sc.x * R * s, cy - (R * 0.5 + i * R * 1.42) * s, R * s, sc.melt);
        });
      }
    }
    if (bubble) {
      var bx = 30, by = 250;
      g.fillStyle = '#fff'; roundRect(bx, by, 190, 44, 14); g.fill();
      g.fillStyle = bubble.mood === 'grumpy' ? '#d9364f' : '#5a3b4a';
      g.font = 'bold 20px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(bubble.text, bx + 95, by + 22);
    }

    // puddles under everything else
    parts.forEach(function (p) {
      if (p.kind !== 'puddle') return;
      var fl = SC.FLAVOR[p.flavor];
      g.globalAlpha = Math.min(1, p.life);
      g.fillStyle = fl.color;
      g.beginPath(); g.ellipse(p.x, p.y, R * 1.1, R * 0.28, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
    });

    if (c && !handing) {
      drawCone(W / 2, rimY(), 1, run.upgrades.waffle);
      var st = day.cone.stack;
      st.forEach(function (sc, i) {
        var a = sc.anim || 0;
        var y = scoopY(i) - a * a * R * 1.6;
        drawScoop(sc.flavor, stackX(sc.x), y, R, sc.melt);
      });
      if (run.day === 1 && day.idx === 0 && st.length === 0 && pause <= 0) {
        g.fillStyle = '#5a3b4a'; g.font = 'bold 17px "Trebuchet MS", sans-serif'; g.textAlign = 'center';
        g.fillText('Tap ' + SC.FLAVOR[c.order[0]].name + ' when the scooper', W / 2, 300);
        g.fillText('is over the cone', W / 2, 322);
      }
    }

    parts.forEach(function (p) {
      if (p.kind === 'scoop') drawScoop(p.flavor, p.x, p.y, R, p.melt, p.rot);
      else if (p.kind === 'confetti') {
        g.save(); g.globalAlpha = Math.min(1, p.life * 2); g.translate(p.x, p.y); g.rotate(p.rot);
        g.fillStyle = p.c; g.fillRect(-5, -2, 10, 4); g.restore();
      } else if (p.kind === 'text') {
        g.globalAlpha = Math.min(1, p.life * 1.5);
        g.fillStyle = p.color; g.font = 'bold 28px "Trebuchet MS", sans-serif'; g.textAlign = 'center';
        g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeText(p.text, p.x, p.y); g.fillText(p.text, p.x, p.y);
        g.globalAlpha = 1;
      }
    });
  }

  function drawScooper(c) {
    var sx = stackX(SC.scooperX(run, day)), sy = scooperY();
    var st = day.cone.stack;
    var topX = st.length ? st[st.length - 1].x : 0;
    var off = Math.abs(SC.scooperX(run, day) - topX);
    var lim = st.length ? SC.TUNING.slip : SC.coneHalf(run);
    // guide line: green when a drop here would sit nicely
    var good = off < lim * 0.35, ok = off < lim * 0.8;
    g.setLineDash([6, 8]);
    g.strokeStyle = good ? 'rgba(47,163,107,.8)' : ok ? 'rgba(240,170,60,.6)' : 'rgba(217,54,79,.35)';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(sx, sy + 26); g.lineTo(sx, (st.length ? scoopY(st.length - 1) : rimY()) - R * 0.5); g.stroke();
    g.setLineDash([]);
    // pendulum arm from the awning
    var px = W / 2, py = 30;
    g.strokeStyle = '#9aa7b3'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(px, py); g.lineTo(sx, sy - 18); g.stroke();
    g.fillStyle = '#7d8a96'; g.beginPath(); g.arc(px, py, 8, 0, Math.PI * 2); g.fill();
    // scoop head
    g.fillStyle = '#c9d3dc';
    g.beginPath(); g.arc(sx, sy - 6, 26, 0, Math.PI); g.closePath(); g.fill();
    g.strokeStyle = '#8796a3'; g.lineWidth = 3; g.stroke();
    // next flavor ghost in the scoop
    var n = st.length;
    if (n < c.order.length) {
      g.globalAlpha = 0.35;
      drawScoop(c.order[n], sx, sy - 6, 18, 0);
      g.globalAlpha = 1;
    }
  }

  function drawTitleArt() {
    drawCone(W / 2, rimY(), 1, 0);
    ['vanilla', 'strawberry', 'chocolate', 'mint'].forEach(function (f, i) {
      drawScoop(f, W / 2 + Math.sin(i * 2 + performance.now() / 900) * 6, scoopY(i), R, 0);
    });
  }

  // ------------------------------------------------------------ loop

  function hud() {
    if (!day) return;
    $('hDay').textContent = run.day;
    $('hGuest').textContent = Math.min(day.idx + 1, day.queue.length) + '/' + day.queue.length;
    $('hCoins').textContent = run.coins;
    var f = Math.min(1, day.earned / day.target);
    $('goalFill').style.width = (f * 100).toFixed(1) + '%';
    $('goalText').textContent = day.earned + ' / ' + day.target + ' ' + '★'.repeat(SC.starsFor(day));
    var c = SC.current(day);
    var next = c && day.cone.stack.length < c.order.length ? c.order[day.cone.stack.length] : null;
    var tubs = $('tubs').children;
    for (var i = 0; i < tubs.length; i++) {
      tubs[i].classList.toggle('next', tubs[i].dataset.flavor === next);
    }
    $('serveBtn').disabled = !day.cone.stack.length;
    $('binBtn').disabled = !day.cone.stack.length;
  }

  function frame(t) {
    var dt = Math.min(0.05, (t - lastT) / 1000 || 0);
    lastT = t;
    if (mode === 'play') {
      if (pause > 0) pause -= dt;
      if (leaving) { leaving.t += dt; if (leaving.t > 1.1) leaving = null; }
      if (bubble) { bubble.t -= dt; if (bubble.t <= 0) bubble = null; }
      if (pause <= 0 && !SC.dayOver(day)) {
        var ev = SC.step(run, day, dt);
        if (ev.fell) { harvestFallen(); SFX.splat(); autoServe = -1; }
        if (ev.left) {
          SFX.huff();
          bubble = { text: 'Too slow...', t: 1.4, mood: 'grumpy' };
          leaving = { stack: [], t: 0.55, look: day.queue[day.idx - 1].look, mood: 'grumpy' };
          pause = 0.9;
        }
        day.cone.stack.forEach(function (s) { if (s.anim) s.anim = Math.max(0, s.anim - dt * 7); });
        var c = SC.current(day);
        if (c && day.cone.stack.length >= c.order.length && day.cone.stack.every(function (s) { return !s.anim; })) {
          if (autoServe < 0) autoServe = 0.45;
          autoServe -= dt;
          if (autoServe <= 0) doServe();
        } else autoServe = -1;
      }
      updateParts(dt);
      hud();
      if (SC.dayOver(day) && !leaving && parts.length === 0) closeDay();
      else if (SC.dayOver(day) && !leaving) parts = parts.filter(function (p) { return p.kind !== 'puddle'; });
    }
    draw();
    requestAnimationFrame(frame);
  }

  resize();
  titleScreen();
  requestAnimationFrame(frame);

  // for screenshots and quick checks
  window.__scoops = { get run() { return run; }, get day() { return day; }, serve: doServe, tap: tapTub };
})();
