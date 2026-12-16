/*
 * Squeaky Peek: drawing, touch input and screens.
 * All game rules live in rules.js (global SP); this file only draws and reacts.
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var M = 0.07, MB = 0.17;                         // facade margin around the glass (glass units)
  var LW = SP.GW + 2 * M, LH = SP.GH + M + MB;     // canvas size in glass units
  var LABEL = { hat: 'hat', hair: 'hair', glasses: 'eyes', mouth: 'mouth', shirt: 'shirt', pet: 'windowsill', wall: 'wall' };

  var canvas = $('glass'), ctx = canvas.getContext('2d');
  var S = null, mode = 'title';        // title | wipe | result | shop
  var u = 200, dpr = 1;                // pixels per glass unit, device pixel ratio
  var clock = 0, introT = 0, revealT = 0, waveT = 0;
  var drops = [], tip = null, toastT = 0;
  var ptr = { down: false, x: 0, y: 0, lastT: 0, speed: 0, dryWarned: false };
  var grimeDirty = true;
  var best = 0;
  try { best = +localStorage.getItem('sp.best') || 0; } catch (e) { /* ignore */ }

  // ------------------------------------------------------------ offscreen layers

  var small = document.createElement('canvas');      // one pixel per grime cell
  small.width = SP.COLS; small.height = SP.ROWS;
  var sctx = small.getContext('2d');
  var smallImg = sctx.createImageData(SP.COLS, SP.ROWS);
  var grimeC = document.createElement('canvas'), gctx = grimeC.getContext('2d');
  var texC = document.createElement('canvas'), tctx = texC.getContext('2d');
  var noise = [];
  for (var i = 0; i < SP.COLS * SP.ROWS; i++) noise.push(Math.random());

  function buildTexture() {
    var w = texC.width, h = texC.height;
    tctx.clearRect(0, 0, w, h);
    // swirly smudges like an old wipe and rain specks
    for (var i = 0; i < 70; i++) {
      tctx.strokeStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(90,90,80,.10)';
      tctx.lineWidth = 2 + Math.random() * 10 * dpr;
      var x = Math.random() * w, y = Math.random() * h, r = (20 + Math.random() * 80) * dpr, a = Math.random() * 6;
      tctx.beginPath(); tctx.arc(x, y, r, a, a + 1 + Math.random() * 2); tctx.stroke();
    }
    for (var j = 0; j < 260; j++) {
      tctx.fillStyle = Math.random() < 0.6 ? 'rgba(80,70,60,.25)' : 'rgba(255,255,255,.45)';
      tctx.beginPath(); tctx.arc(Math.random() * w, Math.random() * h, (0.6 + Math.random() * 2.4) * dpr, 0, 7); tctx.fill();
    }
  }

  function renderGrime() {
    var g = S.win.grime, d = smallImg.data, night = S.st.def.night;
    for (var i = 0; i < g.length; i++) {
      var n = (noise[i] - 0.5) * 14, k = i * 4;
      if (g[i] === 0) { d[k + 3] = 0; continue; }
      if (g[i] >= 2) { d[k] = 132 + n; d[k + 1] = 100 + n; d[k + 2] = 70 + n; }
      else if (night) { d[k] = 104 + n; d[k + 1] = 112 + n; d[k + 2] = 146 + n; }
      else { d[k] = 222 + n; d[k + 1] = 230 + n; d[k + 2] = 234 + n; }
      d[k + 3] = 255;
    }
    sctx.putImageData(smallImg, 0, 0);
    gctx.clearRect(0, 0, grimeC.width, grimeC.height);
    gctx.imageSmoothingEnabled = true;
    gctx.drawImage(small, 0, 0, grimeC.width, grimeC.height);
    gctx.globalCompositeOperation = 'source-atop';
    gctx.drawImage(texC, 0, 0);
    gctx.globalCompositeOperation = 'source-over';
    grimeDirty = false;
  }

  // ------------------------------------------------------------ layout

  function fit() {
    if (mode === 'title' || mode === 'shop') return;
    var wrap = $('glassWrap'), aw = wrap.clientWidth, ah = wrap.clientHeight;
    u = Math.max(80, Math.min(aw / LW, ah / LH));
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.style.width = Math.round(LW * u) + 'px';
    canvas.style.height = Math.round(LH * u) + 'px';
    canvas.width = Math.round(LW * u * dpr);
    canvas.height = Math.round(LH * u * dpr);
    grimeC.width = texC.width = Math.round(SP.GW * u * dpr);
    grimeC.height = texC.height = Math.round(SP.GH * u * dpr);
    $('waveBar').style.width = Math.round(LW * u * 0.62) + 'px';
    $('result').style.top = Math.round((M + SP.GH) * u) + 'px';
    buildTexture();
    grimeDirty = true;
    drawCards();
  }
  window.addEventListener('resize', fit);

  // ------------------------------------------------------------ drawing

  function drawFacade(night) {
    var W = LW * u, H = LH * u;
    ctx.fillStyle = night ? '#3b3155' : '#c8735a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = night ? 'rgba(0,0,0,.18)' : 'rgba(120,50,30,.22)';
    var bh = 0.06 * u, bw = 0.16 * u;
    for (var row = 0, y = 0; y < H; row++, y += bh) {
      for (var x = (row % 2) * bw / 2 - bw; x < W; x += bw) ctx.fillRect(x + 1, y + bh - 2, bw - 2, 2), ctx.fillRect(x, y, 2, bh);
    }
  }

  function drawFrame(night) {
    var x = M * u, y = M * u, w = SP.GW * u, h = SP.GH * u, f = 0.035 * u;
    ctx.fillStyle = night ? '#d8d4e8' : '#fbf7ef';
    ctx.fillRect(x - f, y - f, w + 2 * f, f);
    ctx.fillRect(x - f, y + h, w + 2 * f, f);
    ctx.fillRect(x - f, y, f, h);
    ctx.fillRect(x + w, y, f, h);
    // outside sill and flower box
    ctx.fillStyle = night ? '#a9a3c2' : '#e8e0d0';
    ctx.fillRect(x - 2 * f, y + h + f, w + 4 * f, f * 0.9);
    var by = y + h + 1.9 * f, bhh = (MB - 0.1) * u;
    ctx.fillStyle = night ? '#5a4a3a' : '#8c5a35';
    ctx.fillRect(x + 0.06 * u, by, w - 0.12 * u, bhh);
    var cols = ['#ff6f91', '#ffc75f', '#f9f871', '#ff9671', '#d65db1'];
    for (var i = 0; i < 9; i++) {
      var fx = x + 0.1 * u + i * (w - 0.2 * u) / 8, fy = by - 0.015 * u;
      ctx.fillStyle = '#4caf50';
      ctx.beginPath(); ctx.arc(fx, fy + 0.01 * u, 0.025 * u, 0, 7); ctx.fill();
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.arc(fx, fy - 0.01 * u, 0.018 * u, 0, 7); ctx.fill();
    }
  }

  function drawSqueegee() {
    if (!ptr.down || !S.win.swiping) return;
    var x = ptr.x, y = ptr.y, r = SP.bladeRadius(S) * u;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ptr.angle || 0);
    ctx.fillStyle = '#2b2b2b'; ctx.fillRect(-r, -4, 2 * r, 8);
    ctx.fillStyle = '#f2c14e'; ctx.fillRect(-r * 0.9, -12, r * 1.8, 9);
    ctx.fillStyle = '#e4572e'; ctx.fillRect(-5, -12 - r * 0.9, 10, r * 0.9);
    ctx.restore();
  }

  function draw() {
    if (!S || !S.win) return;
    var w = S.win, night = S.st.def.night;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFacade(night);
    var gx = M * u, gy = M * u;
    // the room behind the glass
    ctx.save();
    ctx.translate(gx, gy);
    SPDraw.drawRoom(ctx, w.cards[w.answer].look, u, { t: clock, night: night, wave: waveT });
    // grime
    if (grimeDirty) renderGrime();
    var fade = mode === 'result' ? Math.max(0, 1 - revealT / 0.7) : 1;
    if (fade > 0) {
      ctx.globalAlpha = fade;
      ctx.drawImage(grimeC, 0, 0, SP.GW * u, SP.GH * u);
      ctx.globalAlpha = 1;
    }
    // glass sheen
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    ctx.beginPath(); ctx.moveTo(0.1 * u, 0); ctx.lineTo(0.35 * u, 0); ctx.lineTo(0, 0.45 * u); ctx.lineTo(0, 0.2 * u); ctx.fill();
    // nosy neighbour tip
    if (tip && tip.t > 0) {
      var rg = SP.REGIONS[tip.key], p = 0.5 + 0.5 * Math.sin(clock * 8);
      ctx.strokeStyle = 'rgba(255,200,40,' + (0.5 + 0.5 * p) + ')';
      ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.strokeRect(rg[0] * u, rg[1] * u, (rg[2] - rg[0]) * u, (rg[3] - rg[1]) * u);
      ctx.setLineDash([]);
    }
    // drips
    drops.forEach(function (d) {
      ctx.fillStyle = 'rgba(200,235,255,' + Math.min(1, d.life) * 0.8 + ')';
      ctx.beginPath(); ctx.ellipse(d.x * u, d.y * u, 2.2, 3.4, 0, 0, 7); ctx.fill();
    });
    ctx.restore();
    drawFrame(night);
    drawSqueegee();
  }

  function drawCards() {
    if (!S || !S.win) return;
    S.win.cards.forEach(function (c, i) {
      var cv = $('card' + i);
      if (!cv) return;
      var cw = cv.clientWidth || 100;
      var k = Math.min(3, window.devicePixelRatio || 1);
      cv.width = Math.round(cw * k); cv.height = Math.round(cw * SP.GH * k);
      var g = cv.getContext('2d');
      g.setTransform(k, 0, 0, k, 0, 0);
      SPDraw.drawRoom(g, c.look, cw, { t: 0.6, night: false });
    });
  }

  function buildCards() {
    var box = $('cards');
    box.innerHTML = '';
    S.win.cards.forEach(function (c, i) {
      var el = document.createElement('div');
      el.className = 'card';
      el.innerHTML = '<canvas id="card' + i + '"></canvas><div class="nm"></div>';
      el.querySelector('.nm').textContent = c.name;
      el.addEventListener('click', function () { onGuess(i); });
      box.appendChild(el);
    });
    requestAnimationFrame(drawCards);
  }

  // ------------------------------------------------------------ HUD

  function hud() {
    var w = S.win, def = S.st.def;
    $('hStreet').textContent = def.name;
    $('hWin').textContent = 'Window ' + (S.st.index + 1) + ' of ' + def.windows;
    $('hScore').textContent = S.score.toLocaleString('en');
    $('hCoins').textContent = S.coins;
    var left = SP.timeLeft(S);
    $('waveFill').style.width = (100 * left / w.wave) + '%';
    $('waveText').textContent = w.done ? '' : 'Waves hello in ' + Math.ceil(left) + ' s';
    var sp = $('sponges');
    if (sp.children.length !== w.strokes) {
      sp.innerHTML = '';
      for (var i = 0; i < w.strokes; i++) {
        var d = document.createElement('div');
        d.className = 'sponge';
        d.innerHTML = '<div class="soap"></div>';
        sp.appendChild(d);
      }
    }
    for (var j = 0; j < w.strokes; j++) {
      var el = sp.children[j], soap = el.firstChild;
      var active = w.swiping && j === w.used - 1;
      el.classList.toggle('used', j < w.used && !active);
      soap.style.width = active ? (100 * w.swipeLeft / SP.swipeLength(S)) + '%' : '0%';
      soap.style.opacity = active ? 1 : 0;
    }
    var ear = $('earBtn');
    ear.classList.toggle('hidden', !SP.level(S, 'gossip'));
    ear.disabled = w.gossipUsed || !!w.done;
  }

  function toast(msg, secs) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    toastT = secs || 2;
  }

  // ------------------------------------------------------------ input

  function toGlass(e) {
    var r = canvas.getBoundingClientRect();
    var px = e.clientX - r.left, py = e.clientY - r.top;
    return { px: px, py: py, x: px / u - M, y: py / u - M };
  }

  canvas.addEventListener('pointerdown', function (e) {
    SPAudio.unlock();
    if (mode !== 'wipe' || S.win.done) return;
    e.preventDefault();
    var p = toGlass(e);
    if (!SP.beginSwipe(S)) {
      $('sponges').classList.remove('shake'); void $('sponges').offsetWidth; $('sponges').classList.add('shake');
      toast('Out of swipes! Tap who lives here.');
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    ptr.down = true; ptr.x = p.px; ptr.y = p.py; ptr.gx = p.x; ptr.gy = p.y;
    ptr.lastT = performance.now(); ptr.speed = 0; ptr.dryWarned = false; ptr.angle = 0;
    // a tap clears a little spot too
    if (SP.wipe(S, p.x, p.y, p.x + 0.001, p.y)) grimeDirty = true;
    SPAudio.squeakStart();
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!ptr.down) return;
    e.preventDefault();
    var p = toGlass(e), now = performance.now();
    var dx = p.x - ptr.gx, dy = p.y - ptr.gy, dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.004) return;
    var had = S.win.swipeLeft;
    var cleared = SP.wipe(S, ptr.gx, ptr.gy, p.x, p.y);
    if (cleared) {
      grimeDirty = true;
      if (Math.random() < 0.5) drops.push({ x: p.x + (Math.random() - 0.5) * SP.bladeRadius(S), y: p.y, vy: 0, life: 1.4 });
    }
    var dt = Math.max(1, now - ptr.lastT) / 1000;
    ptr.speed = ptr.speed * 0.6 + (dist / dt) * 0.4;
    ptr.angle = Math.atan2(dy, dx) + Math.PI / 2;
    ptr.lastT = now; ptr.x = p.px; ptr.y = p.py; ptr.gx = p.x; ptr.gy = p.y;
    SPAudio.squeakSpeed(S.win.swipeLeft > 0 ? ptr.speed : 0);
    if (had > 0 && S.win.swipeLeft <= 0 && !ptr.dryWarned) {
      ptr.dryWarned = true;
      SPAudio.squeakStop(); SPAudio.dry();
      toast('Squeegee ran dry. Lift and swipe again.', 1.6);
    }
  });

  function up() {
    if (!ptr.down) return;
    ptr.down = false;
    SP.endSwipe(S);
    SPAudio.squeakStop();
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  $('earBtn').addEventListener('click', function () {
    var key = SP.gossip(S);
    if (!key) return;
    tip = { key: key, t: 3 };
    SPAudio.pop();
    toast('Psst… look at the ' + LABEL[key] + '!', 2.5);
  });

  $('muteBtn').addEventListener('click', function () {
    $('muteBtn').textContent = SPAudio.toggle() ? '×' : '♪';
  });

  // ------------------------------------------------------------ flow

  function onGuess(i) {
    if (mode !== 'wipe' || S.win.done) return;
    up();
    showResult(SP.guess(S, i));
  }

  function showResult(r) {
    mode = 'result'; revealT = 0;
    var w = S.win, real = w.cards[w.answer];
    var cards = $('cards').children;
    for (var i = 0; i < 3; i++) {
      cards[i].classList.toggle('right', i === w.answer);
      cards[i].classList.toggle('wrong', i === r.guess && r.result === 'wrong');
      cards[i].classList.toggle('off', i !== w.answer && i !== r.guess);
    }
    var t = $('resText');
    if (r.result === 'right') {
      SPAudio.right();
      t.innerHTML = '<b class="big"></b>+' + r.points + ' points · +' + r.coins + ' coins' +
        (r.spare ? ' · ' + r.spare + ' spare swipe' + (r.spare > 1 ? 's' : '') : '');
      t.querySelector('b').textContent = 'Yes, it\'s ' + real.name + '!';
    } else if (r.result === 'wrong') {
      SPAudio.wrong();
      t.innerHTML = '<b class="big"></b><span></span>';
      t.querySelector('b').textContent = 'Oops! It\'s ' + real.name + '.';
      t.querySelector('span').textContent = w.cards[r.guess].name + ' lives next door.';
    } else {
      t.innerHTML = '<b class="big"></b><span></span>';
      t.querySelector('b').textContent = real.name + ' got bored and waved!';
      t.querySelector('span').textContent = 'No points this time. Peek a bit quicker next window.';
    }
    setTimeout(function () { SPAudio.hello(); }, 350);
    $('result').classList.remove('hidden');
    $('nextBtn').textContent = S.st.index + 1 < S.st.def.windows ? 'Next window' : 'Finish the street';
    hud();
  }

  $('nextBtn').addEventListener('click', function () {
    SPAudio.pop();
    if (SP.nextWindow(S) === 'window') beginWindow();
    else finishStreet();
  });

  function beginWindow() {
    mode = 'wipe';
    introT = 0; revealT = 0; waveT = 0; tip = null; drops = [];
    $('result').classList.add('hidden');
    $('toast').classList.add('hidden');
    $('sponges').innerHTML = '';
    grimeDirty = true;
    buildCards();
    hud();
    requestAnimationFrame(fit);
  }

  function beginStreet() {
    SP.startStreet(S);
    document.body.classList.toggle('night', !!S.st.def.night);
    show('play');
    mode = 'wipe';
    beginWindow();
    toast(S.st.def.name + (S.st.def.night ? ' (night shift)' : ''), 1.8);
  }

  function finishStreet() {
    var out = SP.endStreet(S);
    best = Math.max(best, S.score);
    try {
      localStorage.setItem('sp.best', best);
      localStorage.setItem('sp.run', JSON.stringify({ seed: S.seed, street: S.street, coins: S.coins, score: S.score, up: S.up, stars: S.stars }));
    } catch (e) { /* ignore */ }
    mode = 'shop';
    document.body.classList.remove('night');
    show('shop');
    var right = out.results.filter(function (r) { return r.result === 'right'; }).length;
    var pts = out.results.reduce(function (a, r) { return a + r.points; }, 0);
    $('shopTitle').textContent = out.def.name + (out.stars ? ' sparkles!' : ' is done');
    $('stars').innerHTML = [1, 2, 3].map(function (n) { return '<span class="' + (n <= out.stars ? '' : 'dim') + '">★</span>'; }).join('');
    var hint = out.stars < 2 ? 'Get every window right for 2 stars.' : out.stars < 3 ? 'Average 3 swipes or fewer for 3 stars.' : 'Spotless!';
    $('summary').innerHTML = '';
    $('summary').textContent = right + ' of ' + out.def.windows + ' right · ' + pts.toLocaleString('en') + ' points' +
      (out.bonus ? ' · +' + out.bonus + ' bonus coins' : '') + '. ' + hint;
    if (S.street === SP.STREETS.length) {
      $('summary').textContent += ' You cleaned the whole town! Endless Avenue is next.';
    }
    $('streetBtn').textContent = 'On to ' + SP.streetDef(S.street).name;
    renderShop();
  }

  function renderShop() {
    $('sCoins').textContent = S.coins;
    var box = $('shopItems');
    box.innerHTML = '';
    Object.keys(SP.UPGRADES).forEach(function (id) {
      var def = SP.UPGRADES[id], lv = SP.level(S, id), cost = SP.upgradeCost(S, id);
      var el = document.createElement('div');
      el.className = 'item';
      el.innerHTML = '<div class="txt"><b></b> <span class="lv"></span><br><span class="d"></span></div><button></button>';
      el.querySelector('b').textContent = def.name;
      el.querySelector('.lv').textContent = def.costs.length > 1 ? 'level ' + lv + '/' + def.costs.length : (lv ? 'owned' : '');
      el.querySelector('.d').textContent = def.desc;
      var b = el.querySelector('button');
      b.textContent = cost === null ? 'Max' : '● ' + cost;
      b.disabled = !SP.canBuy(S, id);
      b.addEventListener('click', function () {
        if (SP.buy(S, id)) { SPAudio.coin(); renderShop(); }
      });
      box.appendChild(el);
    });
  }

  $('streetBtn').addEventListener('click', function () { SPAudio.unlock(); beginStreet(); });

  function show(id) {
    ['title', 'play', 'shop'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
  }

  // ------------------------------------------------------------ title

  function savedRun() {
    try { return JSON.parse(localStorage.getItem('sp.run') || 'null'); } catch (e) { return null; }
  }

  function titleScreen() {
    mode = 'title';
    show('title');
    var saved = savedRun();
    $('contBtn').classList.toggle('hidden', !saved);
    if (saved) $('contStreet').textContent = SP.streetDef(saved.street).name;
    $('bestLine').textContent = best ? 'Best score: ' + best.toLocaleString('en') : 'Eight streets to clean. Then it never ends.';
    // title art: a half-wiped window
    var c = $('titleArt'), k = Math.min(3, window.devicePixelRatio || 1), w = 230;
    c.width = w * k; c.height = Math.round(w * SP.GH * k);
    var g = c.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0);
    var look = SP.makeResident(SP.rng(12));
    look.hat = 'tophat'; look.glasses = 'round'; look.pet = 'cat'; look.mouth = 'mustache';
    SPDraw.drawRoom(g, look, w, { t: 1 });
    var fog = document.createElement('canvas');
    fog.width = c.width; fog.height = c.height;
    var f = fog.getContext('2d');
    f.fillStyle = '#dde6ea'; f.fillRect(0, 0, fog.width, fog.height);
    f.globalCompositeOperation = 'destination-out';
    f.lineCap = 'round'; f.lineWidth = 46 * k;
    f.beginPath(); f.moveTo(30 * k, 135 * k); f.bezierCurveTo(90 * k, 80 * k, 150 * k, 150 * k, 205 * k, 75 * k); f.stroke();
    f.beginPath(); f.moveTo(25 * k, 270 * k); f.lineTo(95 * k, 268 * k); f.stroke();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(fog, 0, 0);
  }

  $('startBtn').addEventListener('click', function () {
    SPAudio.unlock();
    try { localStorage.removeItem('sp.run'); } catch (e) { /* ignore */ }
    S = SP.newRun((Math.random() * 1e9) >>> 0);
    beginStreet();
  });
  $('contBtn').addEventListener('click', function () {
    SPAudio.unlock();
    var sv = savedRun();
    S = SP.newRun(sv.seed);
    S.street = sv.street; S.coins = sv.coins; S.score = sv.score; S.up = sv.up || {}; S.stars = sv.stars || [];
    beginStreet();
  });

  // ------------------------------------------------------------ loop

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    if (S && S.win && (mode === 'wipe' || mode === 'result')) {
      introT += dt;
      if (mode === 'wipe' && introT > 0.8) {
        if (SP.tick(S, dt)) { up(); showResult(S.win.done); }
      }
      if (mode === 'result') { revealT += dt; waveT = Math.min(1, Math.max(0, (revealT - 0.3) / 0.4)); }
      drops.forEach(function (d) { d.vy += dt * 0.5; d.y += d.vy * dt; d.life -= dt; });
      drops = drops.filter(function (d) { return d.life > 0 && d.y < SP.GH; });
      if (tip) tip.t -= dt;
      if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.add('hidden'); }
      draw();
      if (mode === 'wipe') hud();
    }
    requestAnimationFrame(frame);
  }

  titleScreen();
  requestAnimationFrame(frame);

  // for automated screenshots / debugging
  window.SPGame = { state: function () { return S; }, mode: function () { return mode; } };
})();
