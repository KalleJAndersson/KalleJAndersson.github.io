/* Two Scoops, Please! : drawing, input and screens. Rules live in rules.js. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('view'), g = canvas.getContext('2d');
  var W = 540, H = 760, scale = 1, dpr = 1;
  var R = 50;                          // scoop radius in canvas units
  var TOP = 262;                       // the scooper stays below this line, clear of the guest and the order
  var low = 0;                         // how far the cone is held down, so that a tall one still shows its top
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
    var cw = canvas.clientWidth - 2 * edge(), ch = canvas.clientHeight;
    if (cw <= 0 || ch <= 0) return;
    scale = Math.min(cw / 540, ch / 560);        // never less than 560 high: on a short screen it gets wider instead
    W = cw / scale; H = ch / scale;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    hold(1);
  }
  // the canvas also changes size when the top row and the tubs come and go
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas); else window.addEventListener('resize', resize);

  function edge() { return parseFloat(getComputedStyle(canvas).paddingLeft) || 0; }

  // A tall cone would grow up behind the order. So the scoops of a tall order are a little smaller, and the cone
  // goes down behind the counter as it fills: there is always room for the top scoop and the scooper above it.
  function hold(ease) {
    var c = day && SC.current(day);
    if (!c) return;
    var most = c.order.length - 1, n = Math.min(day.cone.stack.length, most);
    var r = Math.max(40, Math.min(50, (H - 158 - TOP) / (2.1 + 1.42 * most)));
    R += (r - R) * ease;
    low += (Math.max(0, TOP - (H - 158 - r * (2.1 + 1.42 * n))) - low) * ease;
  }
  function rimY() { return H - 158 + low; }
  function scoopY(i) { return rimY() - R * 0.5 - i * R * 1.42; }
  function stackX(x) { return W / 2 + x * R; }
  function scooperY() {
    var n = day ? day.cone.stack.length : 0;
    return Math.max(TOP, scoopY(n) - R * 1.6);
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
      b.innerHTML = '<span class="blob"></span>' + f.name + '<span class="key">' + (i + 1) + '</span>';
      var pic = document.createElement('canvas'), pc = pic.getContext('2d'); pic.width = 138; pic.height = 96;
      Art.scoop(pc, f, 69, 66, 52, 0, 0); b.firstChild.appendChild(pic);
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
      if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: ws });
      try { if (ws > best()) localStorage.setItem(BEST, ws); } catch (e) { /* ignore */ }
    }
    if (!dailyKey) save();
    $('shopTitle').textContent = 'Closing time on day ' + day.day + '!';
    var st = '';
    for (var i = 0; i < 3; i++) st += '<span class="' + (i < res.stars ? 'pop' : 'dim') + '" style="animation-delay:' + (0.75 + i * 0.25) + 's">⭐</span>';
    $('starsRow').innerHTML = st;
    var log = day.log.map(function (l, i) { return '<span title="' + l.name + '" data-guest="' + i + '"></span>'; }).join('');
    $('payout').innerHTML = '<div class="log">' + log + '</div>' +
      'You earned <b>' + day.earned + '</b> coins (goal ' + day.target + ').' +
      (day.perfect ? ' ' + day.perfect + ' perfect cone' + (day.perfect > 1 ? 's' : '') + '!' : '') +
      (res.bonus ? '<br>Star bonus: <b>+' + res.bonus + '</b>' : '') +
      (day.left ? '<br>' + day.left + ' guest' + (day.left > 1 ? 's' : '') + ' got tired of waiting.' : '');
    [].forEach.call($('payout').querySelectorAll('[data-guest]'), function (e) {
      var l = day.log[+e.dataset.guest], cv = document.createElement('canvas'); cv.width = 96; cv.height = 96; cv.style.width = cv.style.height = '46px';
      Art.guest(cv.getContext('2d'), 48, 50, day.queue[+e.dataset.guest].look, l.left ? 'grumpy' : l.mood, 0.62); e.appendChild(cv);
    });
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
    leaving = { stack: stack, t: 0, look: c.look, mood: gr.mood, y: rimY(), r: R };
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
    film(function () {
      dailyKey = key;
      run = SC.newRun(seed);
      run.day = 3;
      startDay();
    });
  }

  // ------------------------------------------------------------ moving pictures before the first round

  var still = false;                   // the film stops the stand for a moment while the finger comes down
  function film(then) {
    ShowMe.first({ key: 'scoops.intro', secs: 10, skipAt: { right: 14, top: 78 }, then: function () { still = false; then(); }, script: function* (h) {
      run = SC.newRun(3); startDay();
      day.queue = [{ name: 'Ada', look: 1, order: ['strawberry', 'vanilla'], patience: 40 }];
      day.waitLeft = day.waitMax = 40; day.cone.phase = -2.2; day.target = 9;
      function at(x, y) { return function () { var r = canvas.getBoundingClientRect(); return { x: r.left + edge() + x() * scale, y: r.top + y() * scale }; }; }
      function tub(id) { return document.querySelector('[data-flavor="' + id + '"]'); }
      function over(test) { return function () { if (test(SC.scooperX(run, day))) still = true; return still; }; }
      function drop(id) { return h.tap(function () { still = false; tapTub(id); }); }
      var cone = at(function () { return W / 2; }, function () { return rimY() - 20; });
      yield 1;
      h.ring(at(function () { return 262; }, function () { return 160; }), 1.3, 22 * scale);       // the bottom scoop of the order
      yield 0.6;
      yield h.go(tub('strawberry'), 0.6);
      yield over(function (x) { return x > 1.1; });
      yield drop('strawberry');                                                                  // too early
      yield 0.25; h.mark(false, cone); yield 1;
      yield over(function (x) { return Math.abs(x) < 0.07; });
      yield 0.25; yield drop('strawberry');
      yield 0.2; h.mark(true, at(function () { return W / 2 + 96; }, function () { return scoopY(0); })); yield 0.15;
      yield h.go(tub('vanilla'), 0.5);
      yield over(function (x) { return Math.abs(x) < 0.07; });
      yield 0.25; yield drop('vanilla');
      h.hide(); h.mark(true, at(function () { return W / 2 + 96; }, function () { return scoopY(1); }));
      yield 2;
    } });
  }
  $('startBtn').addEventListener('click', function () {
    SFX.unlock();
    film(function () {
      dailyKey = null;
      run = load() || SC.newRun((Date.now() % 1e9) | 0);
      startDay();
    });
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

  function drawScoop(fid, x, y, r, melt, rot) {
    var f = SC.FLAVOR[fid];
    Art.scoop(g, f, x, y, r, rot, melt || 0);
    g.save();
    g.translate(x, y);
    if (rot) g.rotate(rot);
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
    Art.cone(g, x, y, R * s * (1 + 0.08 * (waffle || 0)), R * 2.4 * s);
  }

  function drawGuest(x, y, look, mood, s) { g.save(); g.beginPath(); g.rect(-300, 0, 900, 222); g.clip(); Art.guest(g, x, y, look, mood, s || 1); g.restore(); }

  function roundRect(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  function drawBackdrop() {       // the beach itself is behind the page (art.js)
    g.clearRect(0, 0, W, H);
    if (mode !== 'title') Art.stand(g, W, H);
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
    var cx = x + 62, base = y + h - 46, r = Math.min(17, 100 / (1.5 + 1.38 * (c.order.length - 1)));   // a tall order fits in the card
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
    g.font = '900 22px ui-rounded, "Nunito", "Trebuchet MS", sans-serif';
    g.fillText(c.name + ' would like:', x + 118, y + 14);
    g.font = '700 20px ui-rounded, "Nunito", "Trebuchet MS", sans-serif';
    var lines = c.order.slice().reverse().map(function (f) { return SC.FLAVOR[f].name; });
    lines.forEach(function (t, i) { g.fillText((lines.length > 1 && i === lines.length - 1 ? 'and ' : '') + t, x + 118, y + 46 + i * 21); });
  }

  // The ledge the guest leans on.
  function drawLedge() {
    g.fillStyle = 'rgba(80,30,20,.22)'; roundRect(18, 222, 176, 26, 10); g.fill();
    g.fillStyle = '#c9763f'; roundRect(16, 214, 180, 27, 10); g.fill();
    g.fillStyle = '#ffd9ae'; roundRect(16, 212, 180, 21, 10); g.fill();
  }
  function drawPatience() {
    var f = Math.max(0, day.waitLeft / day.waitMax);
    var x = 36, y = 217, w = 140, h = 12;
    g.fillStyle = 'rgba(120,60,40,.35)'; roundRect(x, y, w, h, 6); g.fill();
    g.fillStyle = f > 0.5 ? '#7fd1b0' : f > 0.25 ? '#ffc861' : '#ff7a8a';
    roundRect(x, y, Math.max(h, w * f), h, 6); g.fill();
  }

  function draw() {
    g.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    drawBackdrop();
    if (!day || mode === 'title') return;

    var c = SC.current(day);
    var handing = leaving && leaving.t < 0.55;
    if (c && !handing) drawScooper(c);
    // guest
    if (c && pause < 0.45) {
      var f = day.waitLeft / day.waitMax;
      var slide = Math.max(0, pause) / 0.45;
      drawGuest(104 - slide * 200, 130, c.look, f > 0.5 ? 'happy' : f > 0.25 ? 'waiting' : 'grumpy');
      drawLedge();
      if (!slide) { drawTicket(c); drawPatience(); }
    }
    if (leaving) {
      var lt = Math.min(1, leaving.t);
      drawGuest(104 - Math.max(0, lt - 0.5) * 2 * 240, 130, leaving.look, leaving.mood);
      if (!c || pause >= 0.45) drawLedge();
      if (lt < 0.55) {
        // the handed-over cone flies to the guest
        var k = lt / 0.55, cx = W / 2 + (130 - W / 2) * k, cy = leaving.y + (210 - leaving.y) * k, r = leaving.r * (1 - 0.55 * k);
        drawCone(cx, cy, r / R, run.upgrades.waffle);
        leaving.stack.forEach(function (sc, i) {
          drawScoop(sc.flavor, cx + sc.x * r, cy - (0.5 + i * 1.42) * r, r, sc.melt);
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
      if (low > 1) Art.counter(g, W, H, Math.min(1, low / 12));
      if (run.day === 1 && day.idx === 0 && st.length === 0 && pause <= 0 && !ShowMe.on) {
        g.fillStyle = 'rgba(255,253,244,.92)'; roundRect(W / 2 - 176, H - 86, 352, 58, 22); g.fill();
        g.fillStyle = '#5a3b4a'; g.font = 'bold 17px "Trebuchet MS", sans-serif'; g.textAlign = 'center';
        g.fillText('Tap ' + SC.FLAVOR[c.order[0]].name + ' when the scooper', W / 2, H - 64);
        g.fillText('is over the cone', W / 2, H - 42);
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
    g.lineCap = 'round';
    [['#5f6f86', 11], ['#a9b8cc', 7], ['#eef4fb', 2.4]].forEach(function (k) { g.strokeStyle = k[0]; g.lineWidth = k[1]; g.beginPath(); g.moveTo(px, py); g.lineTo(sx, sy - 18); g.stroke(); });
    [['#5f6f86', 13], ['#ffd23f', 9], ['#fff3b8', 4]].forEach(function (k) { g.fillStyle = k[0]; g.beginPath(); g.arc(px, py + 14, k[1], 0, 7); g.fill(); });
    // scoop head
    [['#5f6f86', 31], ['#c9d6e6', 27.5]].forEach(function (k) { g.fillStyle = k[0]; g.beginPath(); g.arc(sx, sy - 6, k[1], 0, Math.PI); g.closePath(); g.fill(); });
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(sx, sy - 6, 20, 2.1, 2.8); g.stroke();
    roundRect(sx - 34, sy - 12, 68, 8, 4); g.fillStyle = '#7d8ea8'; g.fill();
    // next flavor ghost in the scoop
    var n = st.length;
    if (n < c.order.length) {
      g.globalAlpha = 0.75;
      drawScoop(c.order[n], sx, sy - 6, 18, 0);
      g.globalAlpha = 1;
    }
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
    if (mode === 'play' && !still) {
      if (!leaving || leaving.t > 0.55) hold(Math.min(1, dt * 7));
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
      if (ShowMe.on) { /* the film ends by itself */ }
      else if (SC.dayOver(day) && !leaving && parts.length === 0) closeDay();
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
