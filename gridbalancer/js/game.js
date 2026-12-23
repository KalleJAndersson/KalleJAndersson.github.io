/* Gridkeeper: screens, drawing and input. Rules live in rules.js. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var LEVELS = GK.LEVELS;

  /* ---------- save ---------- */
  var SAVE_KEY = 'gridkeeper.v1';
  var save = { stars: {}, placements: {} };
  try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.stars) save = s; } catch (e) {}
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
  function unlocked(i) { return i === 0 || (save.stars[LEVELS[i - 1].id] || 0) > 0; }

  /* ---------- stage scaling ---------- */
  // Desktop: a 960x600 stage scaled to fit. Phone held upright: a 460 px wide stage as tall as
  // the screen, with everything in one scrolling column (see style.css).
  var PHONE_W = 460;
  function fit() {
    if (window.PHONE) PHONE.update();
    var st = $('stage'), w = window.innerWidth, h = window.innerHeight, k;
    if (document.documentElement.classList.contains('portrait')) {
      k = w / PHONE_W;
      st.style.width = PHONE_W + 'px'; st.style.height = Math.round(h / k) + 'px';
    } else {
      k = Math.min(w / 960, h / 600);
      st.style.width = ''; st.style.height = '';
    }
    st.style.transform = 'translate(-50%, -50%) scale(' + k + ')';
  }
  window.addEventListener('resize', fit); fit();

  /* ---------- state ---------- */
  var st = { li: 0, level: null, pl: null, sim: null, tool: 'solar', hoverCell: null, hoverHour: -1,
    running: false, runT: 0, runStart: 0, lastHour: -1, done: false };

  var TOOLS = [
    { id: 'solar', key: '1' }, { id: 'wind', key: '2' }, { id: 'battery', key: '3' }, { id: 'remove', key: '4' }
  ];

  /* ---------- title / level select ---------- */
  function starStr(n) { var s = ''; for (var i = 0; i < 3; i++) s += i < n ? '★' : '<i>★</i>'; return s; }
  function showTitle() {
    stopRun();
    $('title').classList.remove('hidden'); $('game').classList.add('hidden');
    var box = $('levels'); box.innerHTML = '';
    LEVELS.forEach(function (lv, i) {
      var b = document.createElement('button'), open = unlocked(i);
      b.className = 'lvcard' + (open ? '' : ' locked');
      b.innerHTML = '<small>Level ' + (i + 1) + '</small><b>' + lv.name + '</b><span class="st">' + starStr(save.stars[lv.id] || 0) + '</span>';
      if (open) b.onclick = function () { SFX.unlock(); startLevel(i); };
      box.appendChild(b);
    });
  }
  $('playBtn').onclick = function () {
    SFX.unlock();
    var i = 0; while (i < LEVELS.length - 1 && unlocked(i + 1) && save.stars[LEVELS[i].id]) i++;
    startLevel(i);
  };

  /* ---------- level ---------- */
  function startLevel(i) {
    st.li = i; st.level = LEVELS[i];
    var lv = st.level;
    st.pl = GK.newPlacement(lv);
    var saved = save.placements[lv.id];
    if (saved) for (var k in saved) { var p = k.split(','); GK.place(lv, st.pl, +p[0], +p[1], saved[k]); }
    st.tool = lv.allowed[0];
    st.running = false; st.done = false; st.hoverCell = null;
    $('title').classList.add('hidden'); $('game').classList.remove('hidden'); $('result').classList.add('hidden');
    $('lvNum').textContent = 'Level ' + (i + 1) + ' of ' + LEVELS.length;
    $('lvName').textContent = lv.name;
    $('targets').innerHTML = '<span>★ stable</span><span><b>★★</b> ≤ ' + lv.par[0] + '</span><span><b>★★★</b> ≤ ' + lv.par[1] + '</span>';
    $('introName').textContent = lv.name; $('introText').textContent = lv.intro; $('introTip').textContent = lv.tip;
    $('intro').classList.remove('hidden');
    buildTools(); layoutMap(); update();
  }
  $('introGo').onclick = function () { $('intro').classList.add('hidden'); };

  function buildTools() {
    var box = $('tools'); box.innerHTML = '';
    TOOLS.forEach(function (t) {
      var b = document.createElement('button');
      var allowed = t.id === 'remove' || st.level.allowed.indexOf(t.id) >= 0;
      b.title = 'Key ' + t.key; b.className = 'tool' + (allowed ? '' : ' locked'); b.dataset.tool = t.id;
      var c = document.createElement('canvas'); c.width = 30; c.height = 30;
      var g = c.getContext('2d');
      if (t.id === 'remove') { g.strokeStyle = '#ff8a7a'; g.lineWidth = 3; g.beginPath(); g.moveTo(8, 8); g.lineTo(22, 22); g.moveTo(22, 8); g.lineTo(8, 22); g.stroke(); }
      else drawPiece(g, t.id, 0, 0, 30, 0.6, 0.5);
      b.appendChild(c);
      var sp = document.createElement('span'), info;
      var names = { solar: 'Solar', wind: 'Wind', battery: 'Battery', remove: 'Remove' };
      if (t.id === 'solar') info = 'cost ' + GK.PIECES.solar.cost + ' · ' + GK.PIECES.solar.mw + ' MW';
      else if (t.id === 'wind') info = 'cost ' + GK.PIECES.wind.cost + ' · ' + GK.PIECES.wind.mw + ' MW';
      else if (t.id === 'battery') info = 'cost ' + GK.PIECES.battery.cost + ' · ' + GK.PIECES.battery.mwh + ' MWh';
      else info = 'full refund';
      sp.innerHTML = '<b>' + names[t.id] + '</b><small>' + info + '</small>';
      b.appendChild(sp);
      var k = document.createElement('kbd'); k.textContent = t.key; b.appendChild(k);
      b.onclick = function () { selectTool(t.id); };
      box.appendChild(b);
    });
    selectTool(st.tool);
  }
  function selectTool(id) {
    if (id !== 'remove' && st.level.allowed.indexOf(id) < 0) return;
    st.tool = id;
    Array.prototype.forEach.call($('tools').children, function (b) { b.classList.toggle('sel', b.dataset.tool === id); });
  }

  function update() {
    var lv = st.level;
    st.sim = GK.simulate(lv, st.pl);
    var cost = st.sim.cost;
    $('spent').textContent = cost + ' / ' + lv.budget;
    var f = $('bfill'); f.style.width = Math.min(100, cost / lv.budget * 100) + '%';
    f.style.background = cost <= lv.par[1] ? '#5fd38a' : cost <= lv.par[0] ? '#f2c94c' : '#ff9f43';
    var r = st.sim, v;
    if (r.stable) {
      var s = GK.stars(lv, r);
      v = '<b class="ok">Forecast: stable all ' + (lv.demand.length === 24 ? 'day' : lv.demand.length + ' hours') + '.</b> ' + starStr(s).replace(/<i>★<\/i>/g, '☆');
      if (s < 3) v += '<br><span class="muted">Cheaper wins more stars: ★★★ needs ≤ ' + lv.par[1] + '.</span>';
    } else {
      var bits = [];
      if (r.blackouts) bits.push('<b class="bad">' + r.blackouts + ' blackout hour' + (r.blackouts > 1 ? 's' : '') + '</b>');
      if (r.overloads) bits.push('<b class="warn">' + r.overloads + ' overload hour' + (r.overloads > 1 ? 's' : '') + '</b>');
      v = 'Forecast: ' + bits.join(' and ') + '.<br><span class="muted">' + (r.blackouts ? 'Short by ' + r.unmet.toFixed(1) + ' MWh in total.' : 'Too much power for the line.') + '</span>';
    }
    $('verdict').innerHTML = v;
    save.placements[lv.id] = {};
    for (var k in st.pl) if (!GK.isFixed(lv, k)) save.placements[lv.id][k] = st.pl[k];
    persist();
    updateHover();
  }

  /* ---------- map ---------- */
  var map = $('map'), mg = map.getContext('2d');
  var ML = { ts: 80, ox: 0, oy: 0, w: 5, h: 5 };
  function layoutMap() {
    var lv = st.level;
    ML.w = lv.map[0].length; ML.h = lv.map.length;
    ML.ts = Math.floor(Math.min(440 / ML.w, 440 / ML.h));
    ML.ox = Math.floor((440 - ML.ts * ML.w) / 2); ML.oy = Math.floor((440 - ML.ts * ML.h) / 2);
  }
  function cellAt(e) {
    var r = map.getBoundingClientRect(), k = r.width / map.width;
    var x = Math.floor(((e.clientX - r.left) / k - ML.ox) / ML.ts), y = Math.floor(((e.clientY - r.top) / k - ML.oy) / ML.ts);
    return x >= 0 && y >= 0 && x < ML.w && y < ML.h ? { x: x, y: y } : null;
  }
  function hash(x, y, n) { var v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); }

  var TCOL = { '.': '#5f9e4f', '^': '#4c7d40', 'c': '#d9c48f', '~': '#2f6fa3', 'C': '#6b7684', 'T': '#2f5f33', '#': '#7d7d78' };
  function drawTile(g, ch, x, y, px, py, s, lit, t) {
    g.fillStyle = TCOL[ch] || '#333'; g.fillRect(px, py, s, s);
    var i;
    if (ch === '.') {
      g.fillStyle = 'rgba(255,255,255,.07)';
      for (i = 0; i < 6; i++) g.fillRect(px + hash(x, y, i) * s, py + hash(x, y, i + 9) * s, 3, 2);
    } else if (ch === '^') {
      g.fillStyle = '#5e9150';
      g.beginPath(); g.moveTo(px + s * .1, py + s * .85); g.quadraticCurveTo(px + s * .35, py + s * .2, px + s * .6, py + s * .85); g.fill();
      g.fillStyle = '#6aa05b';
      g.beginPath(); g.moveTo(px + s * .4, py + s * .9); g.quadraticCurveTo(px + s * .7, py + s * .3, px + s * .95, py + s * .9); g.fill();
    } else if (ch === 'c') {
      g.fillStyle = '#c9b27a'; for (i = 0; i < 5; i++) g.fillRect(px + hash(x, y, i) * s, py + hash(x, y, i + 3) * s, 3, 3);
    } else if (ch === '~') {
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1.5;
      for (i = 0; i < 3; i++) {
        var wy = py + s * (.25 + i * .25), off = Math.sin(t * 1.5 + x + i) * 4;
        g.beginPath(); g.moveTo(px + s * .15 + off, wy); g.quadraticCurveTo(px + s * .3 + off, wy - 4, px + s * .45 + off, wy); g.quadraticCurveTo(px + s * .6 + off, wy + 4, px + s * .75 + off, wy); g.stroke();
      }
    } else if (ch === 'C') {
      for (i = 0; i < 4; i++) {
        var bw = s * .2, bh = s * (.3 + hash(x, y, i) * .45), bx = px + s * (.06 + i * .23), by = py + s * .92 - bh;
        g.fillStyle = ['#8a95a3', '#9aa5b2', '#7b8694', '#a7b0bb'][i]; g.fillRect(bx, by, bw, bh);
        for (var wy2 = by + 4; wy2 < py + s * .88; wy2 += 7) for (var wx = bx + 3; wx < bx + bw - 3; wx += 6) {
          var on = lit > 0 && hash(wx, wy2, x + y) < .4 + lit * .55;
          g.fillStyle = on ? 'rgba(255,220,120,' + (0.35 + lit * 0.6) + ')' : 'rgba(30,40,55,.55)';
          g.fillRect(wx, wy2, 3, 3);
        }
      }
    } else if (ch === 'T') {
      for (i = 0; i < 4; i++) {
        var tx = px + s * (.2 + (i % 2) * .45 + hash(x, y, i) * .1), ty = py + s * (.25 + Math.floor(i / 2) * .4);
        g.fillStyle = '#5a3d23'; g.fillRect(tx - 2, ty + s * .14, 4, s * .12);
        g.fillStyle = i % 2 ? '#3f7a40' : '#356b37';
        g.beginPath(); g.moveTo(tx, ty - s * .12); g.lineTo(tx + s * .13, ty + s * .16); g.lineTo(tx - s * .13, ty + s * .16); g.fill();
      }
    } else if (ch === '#') {
      g.fillStyle = '#9a9a93';
      for (i = 0; i < 3; i++) { g.beginPath(); g.arc(px + s * (.25 + i * .25), py + s * (.4 + hash(x, y, i) * .3), s * (.12 + hash(x, y, i + 5) * .06), 0, 7); g.fill(); }
    }
  }

  // pieces drawn at (px,py) in a square of size s. spin: rotor angle, glow: 0..1 power/charge
  function drawPiece(g, type, px, py, s, spin, glow) {
    var cx = px + s / 2;
    if (type === 'solar') {
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(px + s * .14, py + s * .3, s * .76, s * .52);
      g.fillStyle = '#1f3d6b'; g.fillRect(px + s * .1, py + s * .24, s * .76, s * .52);
      g.strokeStyle = '#7fa6d8'; g.lineWidth = Math.max(1, s / 40);
      for (var i = 1; i < 4; i++) { g.beginPath(); g.moveTo(px + s * (.1 + i * .19), py + s * .24); g.lineTo(px + s * (.1 + i * .19), py + s * .76); g.stroke(); }
      g.beginPath(); g.moveTo(px + s * .1, py + s * .5); g.lineTo(px + s * .86, py + s * .5); g.stroke();
      if (glow > 0) { g.fillStyle = 'rgba(255,230,140,' + glow * .45 + ')'; g.fillRect(px + s * .1, py + s * .24, s * .76, s * .52); }
    } else if (type === 'wind') {
      var hy = py + s * .3;
      g.strokeStyle = '#e9eef3'; g.lineWidth = Math.max(2, s * .06);
      g.beginPath(); g.moveTo(cx, hy); g.lineTo(cx, py + s * .92); g.stroke();
      g.fillStyle = '#e9eef3';
      for (var b = 0; b < 3; b++) {
        var a = spin + b * Math.PI * 2 / 3;
        g.save(); g.translate(cx, hy); g.rotate(a);
        g.beginPath(); g.moveTo(-s * .03, 0); g.quadraticCurveTo(0, -s * .3, s * .02, -s * .34); g.lineTo(s * .04, 0); g.fill();
        g.restore();
      }
      g.fillStyle = '#c8d0d8'; g.beginPath(); g.arc(cx, hy, s * .045, 0, 7); g.fill();
    } else if (type === 'battery') {
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(px + s * .24, py + s * .28, s * .56, s * .6);
      g.fillStyle = '#d7dde4'; g.fillRect(px + s * .2, py + s * .22, s * .56, s * .6);
      g.fillStyle = '#8a96a3'; g.fillRect(px + s * .36, py + s * .16, s * .24, s * .07);
      var lvH = s * .52 * Math.max(0, Math.min(1, glow));
      g.fillStyle = '#2b3542'; g.fillRect(px + s * .25, py + s * .26, s * .46, s * .52);
      g.fillStyle = '#5fd38a'; g.fillRect(px + s * .25, py + s * .78 - lvH, s * .46, lvH);
      g.fillStyle = '#fff'; g.beginPath();
      g.moveTo(px + s * .52, py + s * .32); g.lineTo(px + s * .4, py + s * .54); g.lineTo(px + s * .49, py + s * .54);
      g.lineTo(px + s * .45, py + s * .72); g.lineTo(px + s * .58, py + s * .48); g.lineTo(px + s * .49, py + s * .48); g.closePath(); g.fill();
    }
  }

  var spin = 0, lastT = 0;
  function currentHour() {
    if (st.running || st.done) return Math.min(st.level.demand.length - 1, Math.floor(st.runT));
    return st.hoverHour >= 0 ? st.hoverHour : -1;
  }
  function drawMap(t) {
    var lv = st.level, g = mg, s = ML.ts, h = currentHour();
    var hr = h >= 0 ? st.sim.hours[h] : null;
    var sun = h >= 0 ? lv.sun[h] : 0.8, wind = h >= 0 ? GK.windOutput(lv.wind[h]) : avg(lv.wind.map(GK.windOutput));
    var storm = h >= 0 && lv.wind[h] > GK.STORM;
    var dark = h >= 0 ? Math.max(0, 0.55 - sun * 0.9) : 0;
    var lit = hr ? (hr.status === 'blackout' ? 0 : 1) : 1;
    g.clearRect(0, 0, 440, 440);
    for (var y = 0; y < ML.h; y++) for (var x = 0; x < ML.w; x++)
      drawTile(g, lv.map[y][x], x, y, ML.ox + x * s, ML.oy + y * s, s, h >= 0 ? (dark > 0.1 ? lit : lit * 0.3) : 0.3, t);
    // grid lines
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1;
    for (var i = 0; i <= ML.w; i++) { g.beginPath(); g.moveTo(ML.ox + i * s + .5, ML.oy); g.lineTo(ML.ox + i * s + .5, ML.oy + ML.h * s); g.stroke(); }
    for (i = 0; i <= ML.h; i++) { g.beginPath(); g.moveTo(ML.ox, ML.oy + i * s + .5); g.lineTo(ML.ox + ML.w * s, ML.oy + i * s + .5); g.stroke(); }
    // pieces
    var charge = hr && hr.store ? hr.stored / hr.store : (lv.startCharge || 0);
    for (var k in st.pl) {
      var p = k.split(','), px = +p[0], py = +p[1], type = st.pl[k];
      var glow = type === 'solar' ? sun * (h >= 0 ? 1 : 0.4) : type === 'battery' ? charge : 0;
      drawPiece(g, type, ML.ox + px * s, ML.oy + py * s, s, type === 'wind' ? spin + px * 1.3 + py * 0.7 : 0, glow);
      if (type === 'wind') {
        var wf = GK.wakeFactor(st.pl, px, py);
        if (wf < 1) badge(g, ML.ox + px * s + s - 4, ML.oy + py * s + 4, '-' + Math.round((1 - wf) * 100) + '%', '#d9534f');
      }
      if (GK.isFixed(lv, k)) badge(g, ML.ox + px * s + 4, ML.oy + py * s + 4, 'old', '#55657a', true);
    }
    // night / blackout / overload tint
    if (dark > 0) { g.fillStyle = 'rgba(8,14,40,' + dark + ')'; g.fillRect(0, 0, 440, 440); }
    if (hr && hr.status === 'blackout') {
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 440, 440);
      g.fillStyle = 'rgba(255,80,60,' + (0.15 + 0.1 * Math.sin(t * 20)) + ')'; g.fillRect(0, 0, 440, 440);
    } else if (hr && hr.status === 'overload') {
      g.strokeStyle = 'rgba(255,170,60,.9)'; g.lineWidth = 2;
      for (i = 0; i < 6; i++) {
        var sx = Math.random() * 440, sy = Math.random() * 440;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 8, sy + 6); g.lineTo(sx + 2, sy + 10); g.lineTo(sx + 12, sy + 18); g.stroke();
      }
      g.fillStyle = 'rgba(255,170,60,.12)'; g.fillRect(0, 0, 440, 440);
    }
    if (storm) {
      g.strokeStyle = 'rgba(200,215,255,.35)'; g.lineWidth = 1;
      for (i = 0; i < 40; i++) { var rx = (hash(i, 1, 2) * 520 + t * 400) % 520 - 60, ry = (hash(i, 3, 4) * 480 + t * 700) % 480 - 20; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 6, ry + 14); g.stroke(); }
    }
    // hover
    if (st.hoverCell && !st.running) {
      var c = st.hoverCell, ok = st.tool === 'remove' ? !!st.pl[GK.key(c.x, c.y)] && !GK.isFixed(lv, GK.key(c.x, c.y)) : GK.canPlace(lv, c.x, c.y, st.tool);
      g.strokeStyle = ok ? 'rgba(255,255,255,.9)' : 'rgba(255,110,90,.9)'; g.lineWidth = 3;
      g.strokeRect(ML.ox + c.x * s + 2, ML.oy + c.y * s + 2, s - 4, s - 4);
      if (ok && st.tool !== 'remove' && !st.pl[GK.key(c.x, c.y)]) { g.globalAlpha = 0.45; drawPiece(g, st.tool, ML.ox + c.x * s, ML.oy + c.y * s, s, spin, 0); g.globalAlpha = 1; }
    }
    // clock
    if (h >= 0) {
      g.fillStyle = 'rgba(8,14,22,.7)'; g.fillRect(8, 8, 118, 28);
      g.fillStyle = '#fff'; g.font = 'bold 15px Segoe UI, sans-serif'; g.textBaseline = 'middle';
      var day = Math.floor(h / 24);
      g.fillText((lv.demand.length > 24 ? 'Day ' + (day + 1) + '  ' : '') + pad(h % 24) + ':00', 16, 22);
    }
    spin += (wind * 6) * (t - lastT || 0); lastT = t;
  }
  function badge(g, x, y, text, col, left) {
    g.font = 'bold 10px Segoe UI, sans-serif'; g.textBaseline = 'middle';
    var w = g.measureText(text).width + 8, bx = left ? x : x - w;
    g.fillStyle = col; g.fillRect(bx, y, w, 15); g.fillStyle = '#fff'; g.fillText(text, bx + 4, y + 8);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function avg(a) { var s = 0; a.forEach(function (v) { s += v; }); return s / a.length; }

  map.addEventListener('mousemove', function (e) { st.hoverCell = cellAt(e); updateHover(); });
  map.addEventListener('mouseleave', function () { st.hoverCell = null; updateHover(); });
  map.addEventListener('contextmenu', function (e) { e.preventDefault(); var c = cellAt(e); if (c) act(c, 'remove'); });
  map.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    SFX.unlock();
    var c = cellAt(e); if (!c) return;
    var cur = st.pl[GK.key(c.x, c.y)];
    act(c, cur && cur === st.tool ? 'remove' : st.tool);
  });
  function act(c, tool) {
    if (st.running) return;
    if (st.done) { st.done = false; }
    var lv = st.level;
    if (tool === 'remove') {
      if (GK.remove(lv, st.pl, c.x, c.y)) { SFX.remove(); update(); } else SFX.deny();
      return;
    }
    var r = GK.place(lv, st.pl, c.x, c.y, tool);
    if (r.ok) { SFX.place(tool); update(); } else { SFX.deny(); flash(r.reason); }
  }
  var flashMsg = '', flashUntil = 0;
  function flash(msg) { flashMsg = msg; flashUntil = performance.now() + 1800; updateHover(); setTimeout(updateHover, 1850); }

  function updateHover() {
    var el = $('hover'), lv = st.level;
    if (!lv) return;
    if (performance.now() < flashUntil) { el.innerHTML = '<span class="bad">' + flashMsg + '</span>'; return; }
    if (st.hoverHour >= 0 && st.sim) {
      var hr = st.sim.hours[st.hoverHour];
      el.innerHTML = '<b>' + (lv.demand.length > 24 ? 'Day ' + (Math.floor(st.hoverHour / 24) + 1) + ', ' : '') + pad(st.hoverHour % 24) + ':00</b> &middot; sun ' + Math.round(lv.sun[st.hoverHour] * 100) + '% &middot; wind ' +
        (hr.storm ? '<span class="bad">storm, turbines off</span>' : Math.round(lv.wind[st.hoverHour] * 100) + '%') +
        '<br>Demand <b>' + hr.demand.toFixed(1) + ' MW</b>, supply <b>' + hr.supply.toFixed(1) + ' MW</b>' +
        (hr.flow > 0.01 ? ', charging ' + hr.flow.toFixed(1) : hr.flow < -0.01 ? ', battery gives ' + (-hr.flow).toFixed(1) : '') +
        '<br>Battery ' + hr.stored.toFixed(1) + ' / ' + hr.store + ' MWh &middot; ' +
        (hr.status === 'blackout' ? '<span class="bad">blackout, short ' + hr.short.toFixed(1) + ' MW</span>' : hr.status === 'overload' ? '<span class="bad">line overloaded by ' + hr.over.toFixed(1) + ' MW</span>' : '<span class="good">stable</span>');
      return;
    }
    var c = st.hoverCell;
    if (!c) { el.innerHTML = '<span class="muted">' + lv.tip + '</span>'; return; }
    var t = GK.terrainAt(lv, c.x, c.y), k = GK.key(c.x, c.y), cur = st.pl[k];
    var parts = [];
    if (lv.allowed.indexOf('solar') >= 0) parts.push(t.solar ? 'solar ×' + t.solar : '<span class="bad">no solar</span>');
    if (lv.allowed.indexOf('wind') >= 0) parts.push(t.wind ? 'wind ×' + t.wind : '<span class="bad">no wind</span>');
    if (lv.allowed.indexOf('battery') >= 0) parts.push(t.battery ? 'battery ok' : '<span class="bad">no battery</span>');
    var s = '<b>' + t.name + '</b> &middot; ' + parts.join(' &middot; ') + (t.extra ? ' &middot; +' + t.extra + ' build cost' : '');
    if (cur === 'solar') s += '<br>Solar farm: up to <b>' + (GK.PIECES.solar.mw * t.solar).toFixed(1) + ' MW</b> at full sun';
    if (cur === 'wind') {
      var wf = GK.wakeFactor(st.pl, c.x, c.y);
      s += '<br>Turbine: up to <b>' + (GK.PIECES.wind.mw * t.wind * wf).toFixed(1) + ' MW</b>' + (wf < 1 ? ' <span class="bad">(wake loss ' + Math.round((1 - wf) * 100) + '%)</span>' : ' <span class="good">(no wake loss)</span>');
    }
    if (cur === 'battery') s += '<br>Battery: stores ' + GK.PIECES.battery.mwh + ' MWh, moves ' + GK.PIECES.battery.rate + ' MW per hour';
    if (cur && GK.isFixed(lv, k)) s += '<br><span class="muted">Already built, can\'t be removed.</span>';
    el.innerHTML = s;
  }

  /* ---------- forecast chart ---------- */
  var chart = $('chart'), cg = chart.getContext('2d');
  var CL = { l: 30, r: 8, top: 38, plotB: 240, batT: 252, batB: 280 };
  function chartX(h, n) { return CL.l + (chart.width - CL.l - CL.r) * h / n; }
  function drawChart(t) {
    var lv = st.level, sim = st.sim, n = lv.demand.length, g = cg, W = chart.width;
    var bw = (W - CL.l - CL.r) / n;
    var maxV = 4;
    sim.hours.forEach(function (h) { maxV = Math.max(maxV, h.supply, h.demand + (h.flow < 0 ? 0 : 0)); });
    var capOn = lv.exportCap < 50;
    if (capOn) sim.hours.forEach(function (h) { maxV = Math.max(maxV, Math.min(h.supply, h.demand + Math.max(0, h.flow) + lv.exportCap + 2)); });
    maxV = Math.ceil(maxV * 1.1);
    var plotH = CL.plotB - CL.top;
    var Y = function (v) { return CL.plotB - Math.min(v, maxV) / maxV * plotH; };
    g.clearRect(0, 0, W, chart.height);
    var shown = st.running ? Math.floor(st.runT) + 1 : n;

    // weather strip
    for (var h = 0; h < n; h++) {
      var x = chartX(h, n), cx = x + bw / 2, sun = lv.sun[h], w = lv.wind[h];
      g.fillStyle = sun > 0 ? 'rgba(80,130,200,' + (0.12 + sun * 0.25) + ')' : 'rgba(10,15,35,.6)';
      g.fillRect(x, 2, bw - 1, 32);
      if (sun > 0.02) { g.fillStyle = '#f2c94c'; g.beginPath(); g.arc(cx, 11, 1.5 + sun * Math.min(5, bw * .3), 0, 7); g.fill(); }
      else { g.fillStyle = '#c9d6ff'; g.beginPath(); g.arc(cx, 11, Math.min(3, bw * .2), 0, 7); g.fill(); g.fillStyle = 'rgba(10,15,35,1)'; g.beginPath(); g.arc(cx + 1.5, 10, Math.min(3, bw * .2), 0, 7); g.fill(); }
      if (w > GK.STORM) {
        g.fillStyle = '#c38cff'; g.beginPath(); g.moveTo(cx + 1, 19); g.lineTo(cx - 3, 26); g.lineTo(cx, 26); g.lineTo(cx - 2, 32); g.lineTo(cx + 3, 24); g.lineTo(cx, 24); g.closePath(); g.fill();
      } else {
        var wh = Math.max(1, w * 12);
        g.fillStyle = '#7cc8f0'; g.fillRect(cx - Math.min(3, bw * .25), 33 - wh, Math.min(6, bw * .5), wh);
      }
    }
    g.fillStyle = '#8ea2b8'; g.font = '9px Segoe UI, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'right';
    g.fillText('sun', CL.l - 3, 11); g.fillText('wind', CL.l - 3, 27);

    // axis
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1;
    var step = maxV > 16 ? 4 : 2;
    for (var v = 0; v <= maxV; v += step) {
      g.beginPath(); g.moveTo(CL.l, Y(v) + .5); g.lineTo(W - CL.r, Y(v) + .5); g.stroke();
      g.fillStyle = '#6f8196'; g.fillText(v, CL.l - 4, Y(v));
    }
    g.save(); g.translate(8, (CL.top + CL.plotB) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('MW', 0, 0); g.restore();

    // bars
    for (h = 0; h < n; h++) {
      var hr = sim.hours[h]; x = chartX(h, n) + 1; var bwi = bw - 2;
      g.globalAlpha = h < shown ? 1 : 0.18;
      var y0 = 0;
      [[hr.base, '#6f8196'], [hr.solar, '#f2c94c'], [hr.wind, '#7cc8f0']].forEach(function (seg) {
        if (seg[0] <= 0) return;
        g.fillStyle = seg[1]; g.fillRect(x, Y(y0 + seg[0]), bwi, Y(y0) - Y(y0 + seg[0])); y0 += seg[0];
      });
      if (hr.flow > 0.01) { // charging: top of the bar goes into the battery
        g.fillStyle = 'rgba(95,211,138,.75)'; g.fillRect(x, Y(y0), bwi, Y(y0 - hr.flow) - Y(y0));
      } else if (hr.flow < -0.01) { // discharging: battery stacked on top
        g.fillStyle = '#5fd38a'; g.fillRect(x, Y(y0 - hr.flow), bwi, Y(y0) - Y(y0 - hr.flow)); y0 -= hr.flow;
      }
      if (hr.status === 'blackout') {
        g.fillStyle = 'rgba(255,90,70,.35)'; g.fillRect(x, Y(hr.demand), bwi, Y(y0) - Y(hr.demand));
        g.fillStyle = '#ff5a46'; g.fillRect(x, CL.plotB + 2, bwi, 4);
      }
      if (hr.status === 'overload') {
        var lim = hr.demand + hr.flow + lv.exportCap;
        g.fillStyle = 'rgba(255,159,67,.8)'; g.fillRect(x, Y(hr.supply), bwi, Y(lim) - Y(hr.supply));
        g.fillStyle = '#ff9f43'; g.fillRect(x, CL.plotB + 2, bwi, 4);
      }
      g.globalAlpha = 1;
    }
    // demand line and line limit
    g.lineWidth = 2;
    if (capOn) {
      g.strokeStyle = '#ff9f43'; g.setLineDash([4, 3]); g.beginPath();
      for (h = 0; h < n; h++) { var lim2 = sim.hours[h].demand + Math.max(0, sim.hours[h].flow) + lv.exportCap; stepTo(g, h, n, Y(lim2)); }
      g.stroke(); g.setLineDash([]);
    }
    g.strokeStyle = '#ffffff'; g.beginPath();
    for (h = 0; h < n; h++) stepTo(g, h, n, Y(sim.hours[h].demand));
    g.stroke();

    // battery strip
    g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(CL.l, CL.batT, W - CL.l - CL.r, CL.batB - CL.batT);
    g.fillStyle = '#8ea2b8'; g.textAlign = 'right'; g.fillText('batt', CL.l - 3, (CL.batT + CL.batB) / 2);
    if (sim.cap.store > 0) {
      g.fillStyle = 'rgba(95,211,138,.55)';
      for (h = 0; h < n; h++) {
        var f = sim.hours[h].stored / sim.cap.store, bh = (CL.batB - CL.batT) * f;
        g.globalAlpha = h < shown ? 1 : 0.2;
        g.fillRect(chartX(h, n) + 1, CL.batB - bh, bw - 2, bh);
      }
      g.globalAlpha = 1;
    } else { g.fillStyle = '#56687d'; g.textAlign = 'left'; g.fillText('no batteries', CL.l + 6, (CL.batT + CL.batB) / 2); }
    // hour labels
    g.fillStyle = '#6f8196'; g.textAlign = 'center';
    for (h = 0; h < n; h += (n > 24 ? 6 : 3)) g.fillText(pad(h % 24), chartX(h, n) + bw / 2, 292);
    if (n > 24) { g.strokeStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(chartX(24, n), 2); g.lineTo(chartX(24, n), CL.batB); g.stroke(); }

    // playhead / hover
    var ph = st.running ? st.runT : st.hoverHour >= 0 ? st.hoverHour + 0.5 : -1;
    if (ph >= 0) {
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(chartX(ph, n), 2); g.lineTo(chartX(ph, n), CL.batB); g.stroke();
    }
  }
  function stepTo(g, h, n, y) { if (h === 0) g.moveTo(chartX(0, n), y); else g.lineTo(chartX(h, n), y); g.lineTo(chartX(h + 1, n), y); }

  chart.addEventListener('mousemove', function (e) {
    if (st.running) return;
    var r = chart.getBoundingClientRect(), k = r.width / chart.width, x = (e.clientX - r.left) / k;
    var n = st.level.demand.length, h = Math.floor((x - CL.l) / (chart.width - CL.l - CL.r) * n);
    st.hoverHour = h >= 0 && h < n ? h : -1; updateHover();
  });
  chart.addEventListener('mouseleave', function () { st.hoverHour = -1; updateHover(); });

  /* ---------- running the day ---------- */
  function runDay() {
    if (st.running) return;
    SFX.unlock();
    st.running = true; st.done = false; st.runT = 0; st.lastHour = -1; st.runStart = performance.now(); st.hoverHour = -1;
    $('runBtn').disabled = true;
    SFX.startHum();
  }
  function stopRun() { st.running = false; $('runBtn').disabled = false; SFX.stopHum(); }
  function tickRun(now) {
    var n = st.level.demand.length, dur = 7000;
    st.runT = Math.min(n - 0.001, (now - st.runStart) / dur * n);
    var h = Math.floor(st.runT);
    if (h !== st.lastHour) { st.lastHour = h; SFX.hour(st.sim.hours[h].status); }
    if (now - st.runStart >= dur + 300) { stopRun(); st.done = true; showResult(); }
  }
  function showResult() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var lv = st.level, r = st.sim, s = GK.stars(lv, r);
    var best = save.stars[lv.id] || 0;
    if (s > best) { save.stars[lv.id] = s; persist(); }
    $('resStars').innerHTML = starStr(s);
    if (s > 0) {
      $('resTitle').textContent = s === 3 ? 'Perfect grid!' : 'The lights stayed on!';
      $('resText').textContent = 'Stable for every hour at a cost of ' + r.cost + '. ' +
        (s < 3 ? 'Can you do it for ' + lv.par[s === 2 ? 1 : 0] + ' or less?' : 'Not a watt wasted.');
      SFX.win(s);
    } else {
      $('resTitle').textContent = 'The grid failed';
      var bits = [];
      if (r.blackouts) bits.push(r.blackouts + ' hour' + (r.blackouts > 1 ? 's' : '') + ' of blackout');
      if (r.overloads) bits.push(r.overloads + ' hour' + (r.overloads > 1 ? 's' : '') + ' of overload');
      $('resText').textContent = 'The town had ' + bits.join(' and ') + '. Check the red and orange marks under the forecast.';
      SFX.lose();
    }
    var last = st.li === LEVELS.length - 1;
    $('resNext').classList.toggle('hidden', s === 0);
    $('resNext').textContent = last ? 'All levels' : 'Next level';
    $('result').classList.remove('hidden');
  }
  $('resRetry').onclick = function () { $('result').classList.add('hidden'); st.done = false; };
  $('resNext').onclick = function () { if (st.li < LEVELS.length - 1) startLevel(st.li + 1); else showTitle(); };
  $('runBtn').onclick = runDay;
  $('menuBtn').onclick = showTitle;
  $('resetBtn').onclick = function () { if (st.running) return; st.pl = GK.newPlacement(st.level); st.done = false; SFX.remove(); update(); };
  function syncMute() { $('muteBtn').classList.toggle('off', SFX.isMuted()); }
  $('muteBtn').onclick = function () { SFX.toggle(); syncMute(); }; syncMute();

  document.addEventListener('keydown', function (e) {
    if (e.key === 'm' || e.key === 'M') { SFX.toggle(); syncMute(); return; }
    if ($('game').classList.contains('hidden')) return;
    if (!$('intro').classList.contains('hidden')) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('introGo').click(); } return; }
    if (!$('result').classList.contains('hidden')) { if (e.key === 'Enter') $('resNext').classList.contains('hidden') ? $('resRetry').click() : $('resNext').click(); return; }
    if (e.key === '1') selectTool('solar');
    else if (e.key === '2') selectTool('wind');
    else if (e.key === '3') selectTool('battery');
    else if (e.key === '4' || e.key === 'x') selectTool('remove');
    else if (e.key === ' ') { e.preventDefault(); runDay(); }
    else if (e.key === 'r' || e.key === 'R') $('resetBtn').click();
    else if (e.key === 'Escape') showTitle();
  });

  /* ---------- loop ---------- */
  function frame(now) {
    if (!$('game').classList.contains('hidden') && st.level) {
      if (st.running) tickRun(now);
      drawMap(now / 1000);
      drawChart(now / 1000);
    }
    requestAnimationFrame(frame);
  }
  showTitle();
  requestAnimationFrame(frame);

  // for automated tests
  window.__gk = { st: st, startLevel: startLevel, runDay: runDay, update: update };
})();
