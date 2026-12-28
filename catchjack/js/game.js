/* Catch Jack! screens, drawing, input, sound. Rules live in rules.js. */
(function () {
  'use strict';
  var R = window.Rules, A = window.ART;
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(location.pathname) || [])[1] || 'catchjack';
  var SAVE_KEY = GAME + '.v1';
  var $ = function (id) { return document.getElementById(id); };

  // ---------- words: the whole game is in Swedish ----------
  var WORDS = { go: 'Kör!', caught: 'Du fångade Jack!', home: 'Jack kom först!', next: '▶ Nästa tur', again: '↻ Igen', tryAgain: '↻ Försök igen',
    taunts: ['Du tar mig aldrig!', 'För långsam, Leah!', 'Haha!', 'Hej då!', 'Jag är snabbast!', 'Kom igen då!'], close: ['Oj oj!', 'Neeej!', 'Inte schysst!', 'Hjälp!'],
    hear: ['Va?!', 'Hallå!', 'Vad?'], lose: 'Först hem! 😜', win: 'Okej, du vann!', far: 'm', allCandy: 'Alla sorters godis!', share: 'Ge mig också!',
    bump: { rock: 'Aj!', hole: 'Duns!', squirrel: 'Akta ekorren!', rabbit: 'Akta haren!' } };
  function T(k) { return WORDS[k]; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------- save ----------
  function load() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.stars) return s; } catch (e) { /* fresh */ }
    return R.freshSave();
  }
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
  var save = load();

  // ---------- themes ----------
  var THEMES = {
    spruce: { sky: ['#5fb2ec', '#cdebff'], haze: [214, 236, 226], grass: ['#6ea33a', '#669a35'], verge: '#93bf45', road: ['#958d82', '#8c8479'], track: '#7c7469', mid: '#9c9a78',
      far: ['#5f8f64', '#3f6e45'], farKind: 'spruce', mix: [['spruce', 7], ['spruceS', 3], ['birchG', 1], ['mossrock', 1.5], ['fern', 3]], dens: 2.2, near: 1.2 },
    autumn: { sky: ['#4aa5ea', '#d7efff'], haze: [234, 232, 214], grass: ['#a2a24a', '#999943'], verge: '#b9b25a', road: ['#8a827a', '#827a72'], track: '#736b63', mid: '#9a9468',
      far: ['#c99a4a', '#8a7a42'], farKind: 'leafy', mix: [['birchY', 5], ['orange', 3], ['yellowTree', 2], ['bare', 1.5], ['spruce', 1], ['bushY', 2], ['bushR', 1]], dens: 1.9, near: 1.4 },
    clearing: { sky: ['#2f8fe6', '#bfe3ff'], haze: [226, 228, 210], grass: ['#c8b25c', '#bea852'], verge: '#9fbf4a', road: ['#7fb04a', '#78a845'], track: '#9a9058', mid: '#86b84c',
      far: ['#c89a3e', '#4d6e3f'], farKind: 'leafy', mix: [['boulder', 4], ['tuft', 6], ['bushY', 1.5], ['birchY', 0.6], ['spruceS', 0.6]], dens: 1.3, near: 1.0, lone: true },
    sunray: { sky: ['#9fd0ef', '#f3fbff'], haze: [236, 244, 214], grass: ['#8cc23a', '#84b936'], verge: '#b5d84a', road: ['#9a9286', '#918a7e'], track: '#837b70', mid: '#a5a07a',
      far: ['#6c9a5a', '#3f6b40'], farKind: 'spruce', mix: [['spruce', 8], ['mossrock', 2.5], ['fern', 3], ['bushR', 0.8], ['orange', 0.6]], dens: 2.4, near: 1.0, rays: true },
    lake: { sky: ['#4aa5ea', '#d9f0ff'], haze: [220, 236, 240], grass: ['#7cae44', '#74a43f'], verge: '#9cc24a', road: ['#958d82', '#8c8479'], track: '#7c7469', mid: '#9c9a78',
      far: ['#4f7f57', '#2f5a3a'], farKind: 'spruce', mix: [['birchG', 3], ['birchY', 2], ['spruce', 2], ['reeds', 4], ['mossrock', 1]], dens: 1.4, near: 1.0, lake: true },
    mushroom: { sky: ['#7fbfe0', '#e3f2f5'], haze: [214, 228, 214], grass: ['#5f9238', '#588a33'], verge: '#86b545', road: ['#8a8176', '#82796e'], track: '#736a60', mid: '#948f70',
      far: ['#4d7a4f', '#2d5232'], farKind: 'spruce', mix: [['spruce', 7], ['mushroom', 5], ['mossrock', 2], ['fern', 3], ['orange', 0.6]], dens: 2.4, near: 0.6 },
    sunset: { sky: ['#f08a5d', '#ffd59a'], haze: [250, 205, 160], grass: ['#8a9a3c', '#829236'], verge: '#a6aa4a', road: ['#a08a7a', '#977f70'], track: '#8a7364', mid: '#a6967a',
      far: ['#a85a4a', '#5a3a3a'], farKind: 'spruce', mix: [['spruce', 4], ['birchY', 2], ['pine', 0.4], ['bushR', 2], ['tuft', 3]], dens: 1.6, near: 1.0, rays: true },
    frost: { sky: ['#9cc8e8', '#eef6fb'], haze: [236, 242, 246], grass: ['#e9f0f3', '#dde7ec'], verge: '#c7d6dc', road: ['#9c9a98', '#94928f'], track: '#86837f', mid: '#d6dfe3',
      far: ['#8aa3a8', '#4f6a6a'], farKind: 'spruce', mix: [['spruceSnow', 7], ['snowrock', 2], ['bare', 1.5], ['birchG', 0.5]], dens: 2.2, near: 1.0, snow: true },
    home: { sky: ['#4aa5ea', '#e2f3ff'], haze: [230, 234, 222], grass: ['#7aab44', '#72a23f'], verge: '#9cc24a', road: ['#9b958c', '#938d84'], track: '#857f76', mid: '#a7a58a',
      far: ['#d2a14a', '#557a48'], farKind: 'leafy', mix: [['orange', 3], ['birchY', 3], ['spruce', 2], ['bushG', 2], ['post', 3], ['yellowTree', 1.5], ['bushR', 1]], dens: 1.8, near: 1.0, home: true }
  };

  // ---------- canvas ----------
  var cv = $('cv'), g = cv.getContext('2d'), W = 0, H = 0, DPR = 1;
  var VIEW = 620;  // on a wide screen the forest goes on to the sides, the road keeps this scale
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    var w = window.innerWidth, h = window.innerHeight;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
    W = w; H = h;
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- world dressing (looks only, never changes the rules) ----------
  var world = null;
  function dress(run) {
    var L = R.LEVELS[run.level], th = THEMES[L.theme], rand = R.rng(run.level * 131 + 9);
    var segs = run.track.segs, scen = [], items = [];
    var total = 0; th.mix.forEach(function (m) { total += m[1]; });
    function pickType() { var x = rand() * total; for (var i = 0; i < th.mix.length; i++) { x -= th.mix[i][1]; if (x <= 0) return th.mix[i][0]; } return th.mix[0][0]; }
    for (var i = 0; i < segs.length; i++) {
      scen[i] = []; items[i] = [];
      [-1, 1].forEach(function (side) {
        var n = Math.floor(th.dens * 0.5 + rand() * th.dens);
        for (var k = 0; k < n; k++) {
          var type = pickType(), d = R.ROAD + th.near + Math.pow(rand(), 1.6) * 22;
          if (th.lake && side < 0) { if (type !== 'reeds') continue; d = R.ROAD + 1 + rand() * 3; }
          if (type === 'post') d = R.ROAD + 1.2;
          if (type === 'fern' || type === 'tuft') d = R.ROAD + 0.6 + rand() * 6;
          scen[i].push({ s: A.scenery(type, Math.floor(rand() * 4)), x: side * d, dz: rand() * R.SEG });
        }
      });
      if (th.lone && i % 140 === 70) scen[i].push({ s: A.scenery('pine', 0), x: (i % 280 ? 1 : -1) * 26, dz: 0 });
    }
    run.track.items.forEach(function (it) { var si = Math.floor(it.z / R.SEG); if (items[si]) items[si].push(it); });
    var fin = Math.floor(run.track.len / R.SEG);
    items[fin].push({ finish: true, z: run.track.len, x: 0 });
    if (th.home) {
      scen[fin + 8].push({ s: A.scenery('house', 0), x: 11, dz: 0 });
      scen[fin + 6].push({ s: A.scenery('flag', 0), x: 6.5, dz: 0 });
      scen[fin + 14].push({ s: A.scenery('house', 0), x: -14, dz: 0 });
    }
    world = { th: th, scen: scen, items: items, sky: 0, clouds: [0, 1, 2, 3, 4].map(function (c) { return { x: rand() * 1.4, y: 0.05 + rand() * 0.2, s: 0.6 + rand() * 0.6, c: c }; }) };
  }

  // ---------- drawing ----------
  var DRAW = 150, CAMBACK = 3;
  var segScreen = [];
  function mix(c, h, f) { return 'rgb(' + Math.round(c[0] + (h[0] - c[0]) * f) + ',' + Math.round(c[1] + (h[1] - c[1]) * f) + ',' + Math.round(c[2] + (h[2] - c[2]) * f) + ')'; }
  var rgbCache = {};
  function rgb(hex) { return rgbCache[hex] || (rgbCache[hex] = [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)]); }
  function quad(x1, y1, w1, x2, y2, w2, col) {
    g.fillStyle = col; g.beginPath();
    g.moveTo(x1 - w1, y1); g.lineTo(x2 - w2, y2); g.lineTo(x2 + w2, y2); g.lineTo(x1 + w1, y1); g.closePath(); g.fill();
  }
  function segY(segs, z) {
    var i = Math.max(0, Math.floor(z / R.SEG)), f = z / R.SEG - i;
    var a = segs[Math.min(i, segs.length - 1)].y, b = segs[Math.min(i + 1, segs.length - 1)].y;
    return a + (b - a) * f;
  }

  function drawSprite(sp, sx, sy, scale, clip, alpha, rot) {
    var w = sp.w * scale, h = sp.h * scale;
    if (w < 0.6 || sy - h > clip) return;
    var srcH = sp.img.height, cut = 0;
    if (sy > clip) { cut = (sy - clip) / h; if (cut >= 1) return; }
    g.globalAlpha = alpha;
    if (rot) {
      g.save(); g.translate(sx, sy); g.rotate(rot);
      g.drawImage(sp.img, -w / 2, -h, w, h);
      g.restore();
    } else g.drawImage(sp.img, 0, 0, sp.img.width, srcH * (1 - cut), sx - w / 2, sy - h, w, h * (1 - cut));
    g.globalAlpha = 1;
  }

  var fx = { pops: [], bubble: null, shake: 0, sparks: [] };

  function render(run, dt) {
    var th = world.th, segs = run.track.segs;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    var boosting = run.boost > 0;
    var F = Math.min(W, VIEW) * (boosting ? 0.88 : 0.95);
    var horizon = H * 0.36;
    var camZ = run.z - CAMBACK;
    var groundLeah = segY(segs, run.z);
    var CH = (H * 0.86 - horizon) / (F / CAMBACK);
    var camY = groundLeah + CH;
    var camX = run.x * 0.55;

    // sky
    var sk = g.createLinearGradient(0, 0, 0, horizon);
    sk.addColorStop(0, th.sky[0]); sk.addColorStop(1, th.sky[1]);
    g.fillStyle = sk; g.fillRect(0, 0, W, horizon + 2);
    var base = Math.floor(camZ / R.SEG);
    world.sky += (segs[Math.max(0, base)] ? segs[Math.max(0, base)].curve : 0) * run.speed * dt * 0.9;
    // sun
    var sunX = W * 0.18 - world.sky * 60 % (W * 2);
    var sg = g.createRadialGradient(W * 0.15, horizon * 0.2, 4, W * 0.15, horizon * 0.2, W * 0.5);
    sg.addColorStop(0, 'rgba(255,255,240,.95)'); sg.addColorStop(0.12, 'rgba(255,250,220,.6)'); sg.addColorStop(1, 'rgba(255,250,220,0)');
    g.fillStyle = sg; g.fillRect(0, 0, W, horizon);
    void sunX;
    world.clouds.forEach(function (c) {
      var img = A.cloud(c.c), cw = 150 * c.s;
      var x = ((c.x * W * 1.6 - world.sky * 120 * (0.5 + c.s * 0.3) - run.t * 3 * c.s) % (W * 1.6) + W * 1.6) % (W * 1.6) - cw;
      g.drawImage(img, x, horizon * c.y, cw, cw * 110 / 260);
    });
    // far tree line
    var tl = A.treeline(run.level, th.far, th.farKind), tlh = Math.min(H * 0.12, 110), tlw = tlh * 1024 / 160;
    var tx = ((-world.sky * 240) % tlw + tlw) % tlw - tlw;
    for (var x0 = tx; x0 < W; x0 += tlw) g.drawImage(tl, x0, horizon - tlh * 0.9, tlw, tlh);
    g.fillStyle = th.far[1]; g.fillRect(0, horizon + tlh * 0.08, W, 2);

    // road, near to far
    var haze = th.haze;
    var maxy = H, x = 0, dx = 0;
    var first = segs[Math.max(0, base)];
    var frac = (camZ / R.SEG) - base;
    dx = -(first ? first.curve : 0) * frac;
    segScreen.length = 0;
    for (var n = 0; n < DRAW; n++) {
      var i = base + n;
      if (i < 0 || i + 1 >= segs.length) { segScreen.push(null); continue; }
      var zN = i * R.SEG - camZ, zF = zN + R.SEG;
      var xN = x, xF = x + dx;
      dx += segs[i].curve; x = xF;
      if (zF <= 0.3) { segScreen.push(null); continue; }
      var zn = Math.max(0.3, zN);
      var sN = F / zn, sF = F / zF;
      var yN = horizon + (camY - segs[i].y) * sN, yF = horizon + (camY - segs[i + 1].y) * sF;
      var cxN = W / 2 + (xN - camX) * sN, cxF = W / 2 + (xF - camX) * sF;
      segScreen.push({ i: i, s: sN, x: cxN, y: yN, clip: maxy, sF: sF, xF: cxF, yF: yF, worldX: xN });
      if (yF >= maxy) continue;
      var yb = Math.min(yN, maxy);
      var f = Math.pow(n / DRAW, 1.6), stripe = Math.floor(i / 3) % 2;
      g.fillStyle = mix(rgb(th.grass[stripe]), haze, f); g.fillRect(0, yF, W, yb - yF + 1);
      if (th.lake) {
        quad(cxN - (R.ROAD + 36) * sN, yb, 31 * sN, cxF - (R.ROAD + 36) * sF, yF, 31 * sF, mix(stripe ? [74, 140, 196] : [80, 148, 204], haze, f));
        quad(cxN - (R.ROAD + 4.6) * sN, yb, 0.6 * sN, cxF - (R.ROAD + 4.6) * sF, yF, 0.6 * sF, mix([196, 180, 120], haze, f));
      }
      quad(cxN, yb, (R.ROAD + 0.7) * sN, cxF, yF, (R.ROAD + 0.7) * sF, mix(rgb(th.verge), haze, f));
      quad(cxN, yb, R.ROAD * sN, cxF, yF, R.ROAD * sF, mix(rgb(th.road[stripe]), haze, f));
      var tc = mix(rgb(th.track), haze, f);
      quad(cxN - 1.15 * sN, yb, 0.4 * sN, cxF - 1.15 * sF, yF, 0.4 * sF, tc);
      quad(cxN + 1.15 * sN, yb, 0.4 * sN, cxF + 1.15 * sF, yF, 0.4 * sF, tc);
      quad(cxN, yb, 0.28 * sN, cxF, yF, 0.28 * sF, mix(rgb(th.mid), haze, f));
      if (i % 7 === 0) { // little stones and leaves
        g.fillStyle = mix([200, 196, 186], haze, f);
        g.fillRect(cxN - 2.1 * sN, yb - 0.05 * sN, 0.12 * sN, 0.05 * sN);
        g.fillStyle = mix([230, 170, 60], haze, f);
        g.fillRect(cxN + 1.9 * sN, yb - 0.06 * sN, 0.14 * sN, 0.06 * sN);
      }
      maxy = yF;
    }

    // sprites, far to near
    var leahDrawn = false, t = run.t;
    var jackN = Math.floor(run.jz / R.SEG) - base, leahN = Math.floor(run.z / R.SEG) - base;
    for (n = DRAW - 1; n >= 0; n--) {
      var ss = segScreen[n];
      if (!ss) continue;
      var alpha = n > DRAW * 0.75 ? 1 - (n - DRAW * 0.75) / (DRAW * 0.25) : 1;
      var sc = world.scen[ss.i];
      for (var k = 0; k < sc.length; k++) {
        var o = sc[k], zz = ss.i * R.SEG + o.dz - camZ;
        if (zz < 0.5) continue;
        var s = F / zz, gy = horizon + (camY - segs[ss.i].y) * s;
        drawSprite(o.s, W / 2 + (ss.worldX + o.x - camX) * s, gy, s, ss.clip, alpha);
      }
      var its = world.items[ss.i];
      for (k = 0; k < its.length; k++) {
        var it = its[k];
        if (it.hit && it.type === 'candy') continue;
        var zi = it.z - camZ;
        if (zi < 0.5 || (!it.finish && it.z < run.z - 0.3)) continue; // passed: out of the way
        var si = F / zi, gyi = horizon + (camY - segY(segs, it.z)) * si;
        var ix = it.finish ? 0 : R.itemX(it, run.z);
        var sxi = W / 2 + (ss.worldX + ix - camX) * si;
        if (it.kind === 'squirrel' || it.kind === 'rabbit') {
          var spA = A.bump(it.kind, Math.floor(t * (it.kind === 'rabbit' ? 5 : 10)) % 2);
          if (it.dir < 0) { g.save(); g.translate(sxi, 0); g.scale(-1, 1); drawSprite(spA, 0, gyi, si * 1.7, ss.clip, alpha); g.restore(); }
          else drawSprite(spA, sxi, gyi, si * 1.7, ss.clip, alpha);
          continue;
        }
        if (it.finish) drawSprite(A.finish(R.ROAD), sxi, gyi, si, ss.clip, alpha);
        else if (it.type === 'candy') drawSprite(A.candy(it.kind), sxi, gyi - (0.35 + Math.sin(t * 5 + it.z) * 0.1) * si, si * 1.25, ss.clip + 999, alpha);
        else drawSprite(A.bump(it.kind), sxi, gyi, si, ss.clip, alpha);
      }
      if (n === jackN) drawJack(run, F, horizon, camZ, camY, camX, ss);
      if (n === leahN) { drawLeah(run, F, horizon, camZ, camY, camX); leahDrawn = true; }
    }
    if (!leahDrawn) drawLeah(run, F, horizon, camZ, camY, camX);
    if (jackN >= DRAW) drawJackMarker(W / 2, horizon - 10, true, run);

    if (th.rays) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (var rI = 0; rI < 4; rI++) {
        var rx = W * (0.1 + rI * 0.22) - world.sky * 40;
        var lg = g.createLinearGradient(rx, 0, rx + W * 0.3, H);
        lg.addColorStop(0, 'rgba(255,250,210,.09)'); lg.addColorStop(1, 'rgba(255,250,210,0)');
        g.fillStyle = lg; g.beginPath(); g.moveTo(rx, 0); g.lineTo(rx + 40, 0); g.lineTo(rx + W * 0.45, H); g.lineTo(rx + W * 0.25, H); g.fill();
      }
      g.restore();
    }
    if (th.snow) { // light snowfall
      g.fillStyle = 'rgba(255,255,255,.85)';
      for (var fI = 0; fI < 50; fI++) {
        var fxp = ((fI * 97.3 + Math.sin(t + fI) * 20 - world.sky * 80) % W + W) % W, fyp = ((fI * 53.1 + t * (30 + fI % 5 * 12)) % H);
        g.beginPath(); g.arc(fxp, fyp, 1.5 + fI % 3, 0, 6.3); g.fill();
      }
    }
    // speed lines while boosted
    if (boosting) {
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2;
      for (var q = 0; q < 14; q++) {
        var a = (q * 2.4 + t * 7) % 6.28, r0 = W * (0.45 + ((q * 37 + Math.floor(t * 20)) % 10) / 30);
        g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r0, horizon + 40 + Math.sin(a) * r0);
        g.lineTo(W / 2 + Math.cos(a) * (r0 + 50), horizon + 40 + Math.sin(a) * (r0 + 50)); g.stroke();
      }
    }
    drawFx(dt);
  }

  var leahScreen = { x: 0, y: 0, s: 1 }, jackScreen = null;
  function drawLeah(run, F, horizon, camZ, camY, camX) {
    var zz = run.z - camZ, s = F / zz;
    var gy = horizon + (camY - segY(run.track.segs, run.z)) * s;
    var sx = W / 2 + (run.x - camX) * s;
    var frames = 6, fr = Math.floor((run.z / 1.6) % frames);
    var lean = (run.targetX - run.x) * 0.06 + (run.slow > 0 ? Math.sin(run.t * 30) * 0.08 : 0);
    if (run.boost > 0) { // candy sparkles
      fx.sparks.push({ x: sx + (Math.random() - 0.5) * 30, y: gy - 10, vy: 40 + Math.random() * 60, vx: (Math.random() - 0.5) * 60, life: 0.6, c: pick(['#ff5fa2', '#ffd84a', '#7cd86b', '#6ec6ff']) });
    }
    drawSprite(A.rider('leah', fr, frames), sx, gy, s, 1e9, 1, lean);
    leahScreen = { x: sx, y: gy, s: s };
  }
  function jackX(run) { return Math.sin(run.t * 0.45) * 1.3; }
  function drawJack(run, F, horizon, camZ, camY, camX, ss) {
    var zz = run.jz - camZ;
    if (zz < 0.5) return;
    var s = F / zz, gy = horizon + (camY - segY(run.track.segs, run.jz)) * s;
    var sx = W / 2 + (ss.worldX + jackX(run) - camX) * s;
    var frames = 6, fr = Math.floor((run.jz / 2) % frames);
    var rot = run.wobble > 0 ? Math.sin(run.t * 18) * 0.15 : Math.sin(run.t * 0.45 + 1.5) * 0.04;
    drawSprite(A.rider('jack', fr, frames), sx, gy, s, ss.clip, 1, rot);
    jackScreen = { x: sx, y: gy - 1.95 * s, s: s };
    if (1.9 * s < 46) drawJackMarker(sx, gy - 1.9 * s - 8, false, run);
  }
  function drawJackMarker(x, y, far, run) {
    var b = Math.sin(run.t * 5) * 3;
    g.fillStyle = '#1fae4b'; g.beginPath(); g.moveTo(x - 7, y - 12 + b); g.lineTo(x + 7, y - 12 + b); g.lineTo(x, y - 2 + b); g.fill();
    g.beginPath(); g.arc(x, y - 24 + b, 13, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    g.beginPath(); g.arc(x, y - 26 + b, 10, Math.PI, 0); g.fillStyle = '#5d7550'; g.fill();
    g.fillStyle = '#1b1b1b'; g.font = '800 12px system-ui,sans-serif'; g.textAlign = 'center';
    g.fillText('Jack', x, y - 41 + b);
    if (far) jackScreen = { x: x, y: y - 40, s: 0 };
  }

  function bubbleText(txt, x, y, col) {
    g.font = '800 17px system-ui,sans-serif'; g.textAlign = 'center';
    var w = g.measureText(txt).width + 22;
    x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
    y = Math.max(70, y);
    g.fillStyle = col || '#fff'; g.strokeStyle = '#2b2622'; g.lineWidth = 2.5;
    g.beginPath(); g.roundRect(x - w / 2, y - 36, w, 30, 14); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - 6, y - 7); g.lineTo(x, y + 4); g.lineTo(x + 6, y - 7); g.fill();
    g.fillStyle = '#2b2622'; g.fillText(txt, x, y - 15);
  }
  function drawFx(dt) {
    fx.sparks = fx.sparks.filter(function (p) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life <= 0) return false;
      g.globalAlpha = Math.min(1, p.life * 2); g.fillStyle = p.c; g.fillRect(p.x - 3, p.y - 3, 6, 6); g.globalAlpha = 1;
      return true;
    });
    fx.pops = fx.pops.filter(function (p) {
      p.life -= dt; p.y -= 60 * dt;
      if (p.life <= 0) return false;
      g.globalAlpha = Math.min(1, p.life * 2.5);
      g.font = '900 22px system-ui,sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#2b2622';
      g.strokeText(p.text, p.x, p.y); g.fillStyle = p.col; g.fillText(p.text, p.x, p.y);
      g.globalAlpha = 1;
      return true;
    });
    if (fx.bubble && jackScreen) {
      fx.bubble.life -= dt;
      if (fx.bubble.life <= 0) fx.bubble = null;
      else bubbleText(fx.bubble.text, jackScreen.x, jackScreen.y - 4, '#fff');
    }
  }

  // ---------- sound (tiny synth, no files) ----------
  var ac = null, muted = localStorage.getItem('catchjack.mute') === '1';
  function audio() {
    if (muted) return null;
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, start, dur, type, vol, slide) {
    var a = audio(); if (!a) return;
    var o = a.createOscillator(), v = a.createGain(), t0 = a.currentTime + start;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    v.gain.setValueAtTime(0.0001, t0); v.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.01);
    v.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(v); v.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  var SND = {
    candy: function () { tone(880, 0, 0.12, 'triangle', 0.18); tone(1320, 0.07, 0.16, 'triangle', 0.18); },
    bump: function () { tone(160, 0, 0.25, 'sawtooth', 0.12, 70); },
    bell: function () { [0, 0.22].forEach(function (s) { tone(2093, s, 0.5, 'sine', 0.2); tone(3140, s, 0.35, 'sine', 0.08); }); },
    go: function () { tone(660, 0, 0.3, 'square', 0.08); },
    tick: function () { tone(440, 0, 0.15, 'square', 0.06); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.12, 0.3, 'triangle', 0.18); }); },
    lose: function () { [392, 330, 262].forEach(function (f, i) { tone(f, i * 0.18, 0.3, 'triangle', 0.15); }); }
  };
  function buzz(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* no */ } }

  // ---------- game flow ----------
  var run = null, mode = 'title', last = 0, countdown = 0, endTimer = 0, tauntIn = 4, demoRand = Math.random;
  function show(id) {
    ['title', 'hud', 'end', 'pause'].forEach(function (n) { $(n).classList.toggle('show', n === id || (id === 'play' && n === 'hud')); });
  }

  function startDemo() {
    run = R.newRun(0);
    dress(run);
    mode = 'title';
    show('title');
  }
  function start(li) {
    run = R.newRun(li);
    dress(run);
    mode = 'count'; countdown = 3.2; endTimer = 0; tauntIn = 3; fx.pops = []; fx.sparks = []; fx.bubble = null;
    $('lvlName').textContent = (li + 1) + '. ' + R.LEVELS[li].name;
    show('play');
    audio();
  }

  function demoSteer() { // the title screen rides by itself
    var items = run.track.items;
    for (var i = run.next; i < items.length && items[i].z < run.z + 20; i++) {
      if (items[i].type === 'candy' && items[i].z > run.z + 3) { R.steer(run, items[i].x); return; }
    }
    void demoRand;
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (mode === 'title') {
      demoSteer();
      FairPlay.even(dt, function (p) { R.tick(run, p); });
      if (run.over || run.z > run.track.len - 40) { run = R.newRun(0); dress(run); }
    } else if (mode === 'count') {
      var before = Math.ceil(countdown);
      countdown -= dt;
      if (Math.ceil(countdown) !== before && countdown > 0.2) SND.tick();
      $('count').textContent = countdown > 0.2 ? String(Math.ceil(countdown - 0.2)) : T('go');
      $('count').classList.add('show');
      if (countdown <= 0) { mode = 'ride'; $('count').classList.remove('show'); SND.go(); }
    } else if (mode === 'ride') {
      FairPlay.even(dt, function (p) { R.tick(run, p); });
      handleEvents();
      taunts(dt);
      hud();
      if (run.over) { mode = 'ending'; endTimer = 1.6; fx.bubble = { text: run.won ? T('win') : T('lose'), life: 2 }; (run.won ? SND.win : SND.lose)(); }
    } else if (mode === 'ending') {
      // ride on a little so the catch is visible
      run.z += (run.won ? run.jspeed : 0) * dt; run.jz += run.jspeed * dt * (run.won ? 1 : 0.2);
      run.t += dt;
      endTimer -= dt;
      if (endTimer <= 0) { mode = 'end'; showEnd(); }
    }
    if (mode !== 'paused') render(run, mode === 'count' ? 0 : dt);
    requestAnimationFrame(frame);
  }

  function handleEvents() {
    run.events.forEach(function (e) {
      if (e.type === 'candy') {
        SND.candy(); buzz(15);
        fx.pops.push({ text: '+' + R.CANDY_NAME[e.kind] + '!', x: leahScreen.x, y: leahScreen.y - leahScreen.s * 1.7, life: 1.1, col: pick(['#ffd84a', '#ff8fc4', '#9bf08a', '#8fd8ff']) });
        for (var i = 0; i < 12; i++) fx.sparks.push({ x: leahScreen.x, y: leahScreen.y - leahScreen.s, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.9) * 300, life: 0.7, c: pick(['#ff5fa2', '#ffd84a', '#7cd86b', '#6ec6ff']) });
        if (Math.random() < 0.15) fx.bubble = { text: T('share'), life: 1.4 };
      } else if (e.type === 'bump') {
        SND.bump(); buzz(40);
        fx.pops.push({ text: T('bump')[e.kind] || 'Aj!', x: leahScreen.x, y: leahScreen.y - leahScreen.s * 1.6, life: 0.9, col: '#cfe8ff' });
      } else if (e.type === 'bell') {
        SND.bell(); buzz(20);
        if (e.heard) fx.bubble = { text: pick(T('hear')), life: 1.3 };
      }
    });
    run.events.length = 0;
  }
  function taunts(dt) {
    tauntIn -= dt;
    if (tauntIn > 0 || fx.bubble) return;
    var gap = R.gap(run);
    fx.bubble = { text: pick(gap < 10 ? T('close') : T('taunts')), life: 1.8 };
    tauntIn = gap < 10 ? 3 : 6 + Math.random() * 4;
  }

  function hud() {
    var len = run.track.len;
    $('pLeah').style.left = Math.min(100, run.z / len * 100) + '%';
    $('pJack').style.left = Math.min(100, run.jz / len * 100) + '%';
    $('candyN').textContent = run.candies;
    $('gapN').textContent = Math.round(R.gap(run)) + ' ' + T('far');
    var cd = run.bellCd / R.BELL_CD;
    $('bell').style.setProperty('--cd', (cd * 360) + 'deg');
    $('bell').classList.toggle('ready', cd === 0);
    $('hud').classList.toggle('boost', run.boost > 0);
  }

  function showEnd() {
    var out = R.finishRun(save, run);
    store();
    if (window.Mailbox) Mailbox.finished();
    $('endTitle').textContent = run.won ? T('caught') : T('home');
    $('endStars').innerHTML = run.won ? [1, 2, 3].map(function (i) { return '<span class="' + (i <= run.stars ? 'on' : '') + '" style="animation-delay:' + (i * 0.25) + 's">★</span>'; }).join('') : '<span class="miss">🏁 ' + Math.round(R.gap(run)) + ' m</span>';
    $('endBag').innerHTML = R.CANDY.map(function (k) {
      return '<div class="bagItem' + (run.bag[k] ? '' : ' none') + '"><canvas data-k="' + k + '"></canvas><b>' + (run.bag[k] || 0) + '</b><small>' + R.CANDY_NAME[k] + '</small></div>';
    }).join('');
    Array.prototype.forEach.call($('endBag').querySelectorAll('canvas'), function (c) { paintIcon(c, A.candy(c.getAttribute('data-k')), 60); });
    var all = R.CANDY.every(function (k) { return run.bag[k]; });
    $('endNote').textContent = all ? '🍬 ' + T('allCandy') : '';
    var hasNext = run.won && run.level + 1 < R.LEVELS.length;
    $('nextBtn').style.display = hasNext ? '' : 'none';
    $('againBtn').textContent = run.won ? T('again') : T('tryAgain');
    $('againBtn').className = run.won ? 'big alt' : 'big';
    void out;
    levels();
    show('end');
  }
  function paintIcon(c, sp, px) {
    c.width = px * 2; c.height = px * 2 * sp.h / sp.w; c.style.width = px + 'px';
    c.getContext('2d').drawImage(sp.img, 0, 0, c.width, c.height);
  }

  // ---------- title ----------
  var LCOL = ['#3f8a46', '#e0a22a', '#c9a04a', '#7fb83a', '#3a8fd0', '#b8452e', '#e07a3a', '#7fa6b8', '#b88a2a', '#c0392b',
    // rides 11-20 (harder): deeper colours
    '#22603a', '#a8661a', '#8a6a2a', '#4f8a22', '#1f5f9a', '#8a2a1e', '#b04a1e', '#4f7488', '#7a5a1a', '#8e1f1f'];
  function levels() {
    $('levels').innerHTML = R.LEVELS.map(function (L, i) {
      var open = R.unlocked(save, i), st = save.stars[i] || 0;
      return '<button class="lvl' + (open ? '' : ' locked') + '" data-l="' + i + '" style="--c:' + LCOL[i] + '"' + (open ? '' : ' disabled') + '>' +
        '<b>' + (open ? i + 1 : '🔒') + '</b><i>' + (open ? '★★★'.slice(0, st) + '<em>' + '★★★'.slice(st) + '</em>' : '') + '</i></button>';
    }).join('');
  }
  function nextLevel() {
    for (var i = 0; i < R.LEVELS.length; i++) if (!save.stars[i]) return R.unlocked(save, i) ? i : Math.max(0, i - 1);
    return R.LEVELS.length - 1;
  }
  function words() {
    $('nextBtn').textContent = T('next');
    $('muteBtn').textContent = muted ? '🔇' : '🔊';
  }
  function titlePics() {
    paintIcon($('picLeah'), A.rider('leah', 1, 6), 70);
    paintIcon($('picJack'), A.rider('jack', 4, 6), 80);
    var kinds = R.CANDY;
    $('candyRow').innerHTML = kinds.map(function (k) { return '<canvas data-k="' + k + '"></canvas>'; }).join('');
    Array.prototype.forEach.call($('candyRow').querySelectorAll('canvas'), function (c) { paintIcon(c, A.candy(c.getAttribute('data-k')), 44); });
  }

  // ---------- input ----------
  var pressed = false;
  function steerTo(clientX) {
    var r = cv.getBoundingClientRect();
    var f = (clientX - r.left - r.width / 2) / Math.min(r.width, VIEW) * 2;
    R.steer(run, f * R.EDGE * 1.3);
  }
  cv.addEventListener('pointerdown', function (e) { if (mode !== 'ride' && mode !== 'count') return; pressed = true; steerTo(e.clientX); e.preventDefault(); });
  window.addEventListener('pointermove', function (e) { if (pressed && (mode === 'ride' || mode === 'count')) steerTo(e.clientX); });
  window.addEventListener('pointerup', function () { pressed = false; });
  window.addEventListener('pointercancel', function () { pressed = false; });
  window.addEventListener('keydown', function (e) {
    if (mode !== 'ride' && mode !== 'count') return;
    if (e.key === 'ArrowLeft' || e.key === 'a') R.steer(run, Math.max(-R.EDGE, (Math.round(run.targetX / 1.7) - 1) * 1.7));
    else if (e.key === 'ArrowRight' || e.key === 'd') R.steer(run, Math.min(R.EDGE, (Math.round(run.targetX / 1.7) + 1) * 1.7));
    else if (e.key === ' ' || e.key === 'ArrowUp') { R.bell(run); handleEvents(); }
    else return;
    e.preventDefault();
  });
  $('bell').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (mode === 'ride') { R.bell(run); handleEvents(); } });

  $('playBtn').addEventListener('click', function () { start(nextLevel()); });
  $('levels').addEventListener('click', function (e) { var b = e.target.closest('.lvl'); if (b && !b.disabled) start(+b.getAttribute('data-l')); });
  $('nextBtn').addEventListener('click', function () { start(run.level + 1); });
  $('againBtn').addEventListener('click', function () { start(run.level); });
  $('homeBtn').addEventListener('click', function () { levels(); startDemo(); });
  $('pauseBtn').addEventListener('click', function () { if (mode === 'ride' || mode === 'count') { mode = 'paused'; show('pause'); } });
  $('resumeBtn').addEventListener('click', function () { mode = 'ride'; show('play'); });
  $('quitBtn').addEventListener('click', function () { levels(); startDemo(); });
  $('muteBtn').addEventListener('click', function () { muted = !muted; localStorage.setItem('catchjack.mute', muted ? '1' : '0'); words(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && mode === 'ride') { mode = 'paused'; show('pause'); } });

  words(); levels(); titlePics(); startDemo();
  requestAnimationFrame(function (t) { last = t; frame(t); });

  window.__game = { state: function () { return { mode: mode, run: run }; }, start: start };
})();
