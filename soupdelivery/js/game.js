/* Soup Delivery GP: screens and drawing. The rules are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules, K = window.RaceKit, S = window.Street, N = R.LEVELS.length;
  var $ = function (id) { return document.getElementById(id); };
  var save = K.saves('soupdelivery.v1', function (stars, best, n) { return stars * 250 + R.speedPoints(R.LEVELS[n - 1], best); });
  var st = K.stage($('stage')), screen = 'title', run = null, level = 1, last = 0, raf = 0, started = false, drops = [], cats = [], clock = 0, shake = 0, sloshed = 0;
  var steer = K.steer($('stage'), { max: 0.8, active: function () { return screen === 'play' && run && !run.over; } });

  // The road on screen is this much longer than in the rules, so the same drive looks faster.
  var FAST = 1.7;
  function look(n) { return S.LOOKS[Math.floor((n - 1) / 4) % S.LOOKS.length]; }   // four deliveries in each: sunset, rain, snow, spring, autumn gale, northern lights
  save.open = function (n) { return n === 1 || !!save.stars(n) || !!save.stars(n - 1) || (n > 2 && !!save.stars(n - 2)); };   // one hard road never stops you

  function thing(o, c, x, y, u) {
    if (o.kind === 'bump') {                 // a cable cover for the street party
      for (var i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#2f2740' : '#ffcf4a'; c.fillRect(x - u + i * u * 0.2, y - u * 0.1, u * 0.2 + 0.5, u * 0.12); }
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - u, y - u * 0.1, u * 2, u * 0.025);
      return;
    }
    if (o.kind === 'hole') {
      c.fillStyle = '#2a1f33'; c.beginPath(); c.ellipse(x, y, u * 0.32, u * 0.09, 0, 0, 7); c.fill();
      c.strokeStyle = '#d9c3b4'; c.lineWidth = Math.max(1, u * 0.025); c.stroke();
      [[-0.36, 0.02], [0.33, 0.05], [0.2, -0.08]].forEach(function (p) { c.fillStyle = '#c9a896'; K.box(c, x + p[0] * u, y + p[1] * u - u * 0.05, u * 0.11, u * 0.07, u * 0.02); c.fill(); });
      return;
    }
    function part(col, px, py, w, h, r) { c.fillStyle = col; K.box(c, px, py, w, h, r); c.fill(); }
    var hop = o.done && run.safe > 0 ? 16 : 0, wd = { barrel: 0.6, piano: 0.86, goose: 0.62, cart: 0.98, bike: 0.7, ducks: 0.62 }[o.kind];
    c.save(); c.translate(x, y); c.scale(u * wd / 100, u * wd / 100);     // below, things are 100 wide
    c.fillStyle = 'rgba(25,10,40,.32)'; c.beginPath(); c.ellipse(0, 0, 52, 9, 0, 0, 7); c.fill();
    c.translate(0, -hop);
    var t = run.t * 9 + o.phase;
    if (o.kind === 'barrel') {
      c.fillStyle = '#a8632f'; c.beginPath(); c.moveTo(-32, -98); c.quadraticCurveTo(-50, -48, -32, 0); c.lineTo(32, 0); c.quadraticCurveTo(50, -48, 32, -98); c.fill();
      c.strokeStyle = 'rgba(70,30,15,.45)'; c.lineWidth = 2.5; c.beginPath(); [-20, 0, 20].forEach(function (k) { c.moveTo(k, -96); c.quadraticCurveTo(k * 1.3, -48, k, 0); }); c.stroke();
      part('#4a4458', -39, -84, 78, 9, 3); part('#4a4458', -39, -24, 78, 9, 3);
      c.fillStyle = '#7ec8e8'; c.beginPath(); c.ellipse(0, -98, 32, 8, 0, 0, 7); c.fill(); c.strokeStyle = '#c98148'; c.lineWidth = 5; c.stroke();
    } else if (o.kind === 'piano') {
      [-38, 32].forEach(function (k) { part('#1c1826', k, -34, 7, 34, 2); });
      part('#2b2436', -50, -62, 100, 32, 7); part('#443a56', -50, -62, 100, 7, 3);
      part('#fff8ea', -43, -51, 86, 13, 2); c.fillStyle = '#1c1826';
      for (var k = 0; k < 12; k++) { c.fillRect(-43 + k * 7.2, -51, 1, 13); if (k % 7 !== 2 && k % 7 !== 6) c.fillRect(-38.5 + k * 7.2, -51, 4, 8); }
      c.fillStyle = '#2b2436'; c.beginPath(); c.moveTo(-44, -62); c.lineTo(-50, -122); c.quadraticCurveTo(10, -128, 46, -92); c.lineTo(46, -62); c.fill();
      c.strokeStyle = '#d9a03a'; c.lineWidth = 3; c.stroke();
    } else if (o.kind === 'goose') {
      var dir = Math.cos(run.t * 1.4 + o.phase) > 0 ? 1 : -1; c.scale(dir, 1);
      c.strokeStyle = '#f08a24'; c.lineWidth = 6; c.beginPath(); c.moveTo(-6, -26); c.lineTo(-6 + Math.sin(t) * 9, 0); c.moveTo(8, -26); c.lineTo(8 - Math.sin(t) * 9, 0); c.stroke();
      // a dark edge all round, or a white goose would vanish on the snow
      c.strokeStyle = '#4a3a62'; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.ellipse(-4, -42, 36, 24, -0.1, 0, 7); c.moveTo(-34, -48); c.lineTo(-54, -62); c.lineTo(-28, -30); c.stroke();
      c.lineWidth = 23; c.beginPath(); c.moveTo(22, -48); c.quadraticCurveTo(38, -76, 28, -100); c.stroke(); c.lineWidth = 9; c.beginPath(); c.arc(30, -104, 12, 0, 7); c.stroke();
      c.fillStyle = '#fffaf0'; c.beginPath(); c.ellipse(-4, -42, 36, 24, -0.1, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-34, -48); c.lineTo(-54, -62); c.lineTo(-28, -30); c.fill();
      c.strokeStyle = '#fffaf0'; c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.moveTo(22, -48); c.quadraticCurveTo(38, -76, 28, -100); c.stroke();
      c.beginPath(); c.arc(30, -104, 12, 0, 7); c.fill();
      c.strokeStyle = '#d8402f'; c.lineWidth = 9; c.beginPath(); c.moveTo(23, -78); c.lineTo(41, -76); c.stroke();
      c.fillStyle = '#f08a24'; c.beginPath(); c.moveTo(38, -110); c.lineTo(58, -101); c.lineTo(38, -97); c.fill();
      c.fillStyle = '#2b2436'; c.beginPath(); c.arc(34, -107, 2.6, 0, 7); c.fill();
      c.strokeStyle = '#cfc6d6'; c.lineWidth = 3; c.beginPath(); c.arc(-8, -46, 17, 0.3, 2.4); c.stroke();
    } else if (o.kind === 'bike') {          // a cyclist on the way home, straight at you
      var wob = Math.sin(run.t * 6 + o.phase) * 3; c.rotate(wob * 0.01);
      part('#2b2436', -5, -46, 10, 46, 5); part('#6a6480', -1.5, -44, 3, 42, 1);
      c.strokeStyle = '#d8402f'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -40); c.lineTo(0, -78); c.moveTo(-30, -84); c.quadraticCurveTo(0, -74, 30, -84); c.stroke();
      [-1, 1].forEach(function (k) { var up = Math.sin(run.t * 8 + (k > 0 ? 3.14 : 0)) * 7; c.strokeStyle = '#3f5f9f'; c.lineWidth = 13; c.beginPath(); c.moveTo(k * 10, -70); c.quadraticCurveTo(k * 26, -52 + up, k * 14, -28 + up); c.stroke(); part('#5a3a30', k * 14 - 8, -28 + up, 16, 9, 4); });
      part('#2f9f8a', -24, -122, 48, 56, 18); [-1, 1].forEach(function (k) { c.strokeStyle = '#2f9f8a'; c.lineWidth = 12; c.beginPath(); c.moveTo(k * 22, -112); c.quadraticCurveTo(k * 38, -98, k * 30, -86); c.stroke(); c.fillStyle = '#f6c9a4'; c.beginPath(); c.arc(k * 30, -84, 7, 0, 7); c.fill(); });
      c.fillStyle = '#f6c9a4'; c.beginPath(); c.arc(0, -138, 20, 0, 7); c.fill(); c.fillStyle = '#ffcf4a'; c.beginPath(); c.arc(0, -142, 21, 3.14, 6.29); c.fill(); part('#e0a020', -22, -145, 44, 6, 3);
      c.fillStyle = '#2b2436'; c.beginPath(); c.arc(-7, -135, 2.8, 0, 7); c.arc(7, -135, 2.8, 0, 7); c.fill(); c.fillStyle = '#7a2f3a'; c.beginPath(); c.arc(0, -128, 5, 0, 3.14); c.fill();
      S.glow(c, '#fff3b0', 0, -64, 40, 0.9); c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(0, -64, 8, 0, 7); c.fill();
    } else if (o.kind === 'ducks') {         // mother duck and three little ones in a row
      var way = Math.cos(run.t * 0.8 + o.phase) > 0 ? 1 : -1; c.scale(way, 1);
      [[0, 1, '#b08a5a', '#d9b888'], [-52, 0.52, '#e0b020', '#ffdf5a'], [-82, 0.52, '#e0b020', '#ffdf5a'], [-112, 0.52, '#e0b020', '#ffdf5a']].forEach(function (d, i) {
        c.save(); c.translate(d[0], -Math.abs(Math.sin(t + i)) * 4); c.scale(d[1], d[1]);
        c.strokeStyle = '#f08a24'; c.lineWidth = 6; c.beginPath(); c.moveTo(-5, -18); c.lineTo(-5 + Math.sin(t + i) * 7, 0); c.moveTo(7, -18); c.lineTo(7 - Math.sin(t + i) * 7, 0); c.stroke();
        c.fillStyle = '#4a3a62'; c.beginPath(); c.ellipse(-2, -30, 34, 22, 0, 0, 7); c.arc(24, -62, 19, 0, 7); c.fill();
        c.fillStyle = d[3]; c.beginPath(); c.ellipse(-2, -30, 30, 18, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-26, -36); c.lineTo(-44, -48); c.lineTo(-24, -22); c.fill();
        c.beginPath(); c.arc(24, -62, 15, 0, 7); c.fill(); c.fillRect(12, -56, 16, 20); c.fillStyle = d[2]; c.beginPath(); c.ellipse(-6, -32, 16, 9, 0.2, 0, 7); c.fill();
        c.fillStyle = '#f08a24'; c.beginPath(); c.moveTo(36, -68); c.lineTo(56, -60); c.lineTo(36, -54); c.fill(); c.fillStyle = '#2b2436'; c.beginPath(); c.arc(28, -66, 3, 0, 7); c.fill(); c.restore();
      });
    } else {                                 // the slow vegetable cart, from behind
      [-1, 1].forEach(function (k) { c.fillStyle = '#4a2f28'; c.beginPath(); c.ellipse(k * 47, -20, 6, 20, 0, 0, 7); c.fill(); });
      [[-26, '#f08a24'], [0, '#7cb84c'], [26, '#f08a24'], [-13, '#c9486a'], [13, '#f4e0c0']].forEach(function (v, k) { c.fillStyle = v[1]; c.beginPath(); c.arc(v[0], k < 3 ? -72 : -88, 16, 0, 7); c.fill(); c.strokeStyle = 'rgba(60,20,30,.25)'; c.lineWidth = 2; c.stroke(); });
      part('#3f8f7a', -46, -66, 92, 48, 6); part('#5fb39c', -46, -66, 92, 7, 3); part('rgba(20,40,50,.25)', -46, -32, 92, 3, 1);
      part('#fff3df', -28, -55, 56, 20, 4); c.fillStyle = '#c9402f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '13px Shrikhand, Georgia, serif'; c.fillText('Turnips', 0, -44);
      c.fillStyle = '#ff4a3a'; c.beginPath(); c.arc(-38, -24, 4, 0, 7); c.arc(38, -24, 4, 0, 7); c.fill();
    }
    c.restore();
  }
  // Who ordered: they wait on both sides of the finish.
  var GUESTS = [['🧔', '🧑'], ['🧒', '🧒'], ['👩‍🦳', '🧔'], ['👵', '🧒'], ['👩‍🏫', '🧒'], ['🧔', '👵'], ['🧙', '👩‍🦳'], ['👩‍🏫', '🧑'], ['🧑', '🧔'], ['🧔', '👩‍🦳'], ['🧑‍🎤', '🤵'], ['🤴', '🤵'],
    ['🧑', '👵'], ['🧒', '👩‍🦳'], ['🧔', '🧒'], ['🤵', '👩‍🏫'], ['🧒', '🧑'], ['🧔', '👩‍🏫'], ['🧙', '🧙'], ['👵', '🧔'], ['🧒', '🧒'], ['🧔', '👩‍🦳'], ['🧑', '🤵'], ['🧙', '🧒']];
  function guest(who) { return function (c, x, y, u) { K.icon(c, who, x, y - Math.abs(Math.sin(run.t * 5)) * u * 0.05, u * (who === '🧒' ? 0.8 : 1.05)); }; }
  function banner(c, x, y, u) {
    var w = u * 1.5, top = y - u * 2.15;
    c.fillStyle = '#5a3a30'; c.fillRect(x - w, top, u * 0.07, u * 2.15); c.fillRect(x + w - u * 0.07, top, u * 0.07, u * 2.15);
    c.fillStyle = '#d8402f'; c.beginPath(); c.moveTo(x - w, top); c.quadraticCurveTo(x, top + u * 0.16, x + w, top); c.lineTo(x + w, top + u * 0.46); c.quadraticCurveTo(x, top + u * 0.62, x - w, top + u * 0.46); c.fill();
    c.fillStyle = '#fff3df'; c.font = u * 0.36 + 'px Shrikhand, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Soup!', x, top + u * 0.32);
  }
  function sign(g) {                         // a lit arrow before the sharp bends
    return function (c, x, y, u) {
      c.fillStyle = '#2c2540'; c.fillRect(x - u * 0.03, y - u * 0.7, u * 0.06, u * 0.7);
      S.glow(c, g.hard ? '#ff5a45' : '#ffc247', x, y - u * 0.92, u * 0.7, 0.55);
      c.fillStyle = g.hard ? '#d8402f' : '#e9951f'; c.beginPath(); c.arc(x, y - u * 0.92, u * 0.3, 0, 7); c.fill(); c.strokeStyle = '#fff3df'; c.lineWidth = u * 0.04; c.stroke();
      c.lineWidth = u * 0.075; c.lineCap = c.lineJoin = 'round'; c.beginPath();
      (g.hard ? [-0.1, 0.09] : [0]).forEach(function (k) { c.moveTo(x + (k - 0.05) * u * g.dir, y - u * 1.05); c.lineTo(x + (k + 0.07) * u * g.dir, y - u * 0.92); c.lineTo(x + (k - 0.05) * u * g.dir, y - u * 0.79); });
      c.stroke();
    };
  }

  // A round sign where the ice begins, and a windsock where the gusts are.
  function iceSign(c, x, y, u) {
    c.fillStyle = '#2c2540'; c.fillRect(x - u * 0.03, y - u * 0.7, u * 0.06, u * 0.7);
    c.fillStyle = '#2f7fc0'; c.beginPath(); c.arc(x, y - u * 0.92, u * 0.3, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = u * 0.04; c.stroke(); c.lineWidth = u * 0.05; c.lineCap = 'round'; c.beginPath();
    for (var i = 0; i < 6; i++) { var a = i * 1.0472, X = Math.cos(a), Y = Math.sin(a); c.moveTo(x, y - u * 0.92); c.lineTo(x + X * u * 0.2, y - u * 0.92 + Y * u * 0.2); c.moveTo(x + Math.cos(a + 0.4) * u * 0.19, y - u * 0.92 + Math.sin(a + 0.4) * u * 0.19); c.lineTo(x + X * u * 0.12, y - u * 0.92 + Y * u * 0.12); }
    c.stroke();
  }
  function sock(way) {
    return function (c, x, y, u) {
      c.fillStyle = '#2c2540'; c.fillRect(x - u * 0.03, y - u * 1.6, u * 0.06, u * 1.6);
      var flap = Math.sin(run.t * 11 + y) * u * 0.05, k;
      for (k = 0; k < 4; k++) { var x0 = x + way * u * k * 0.2, x1 = x + way * u * (k + 1) * 0.2, a = u * (0.17 - k * 0.025), b = u * (0.145 - k * 0.025), y0 = y - u * 1.45 + flap * k / 3, y1 = y - u * 1.45 + flap * (k + 1) / 3; c.fillStyle = k % 2 ? '#fff3df' : '#e8502f'; c.beginPath(); c.moveTo(x0, y0 - a); c.lineTo(x1, y1 - b); c.lineTo(x1, y1 + b); c.lineTo(x0, y0 + a); c.fill(); }
    };
  }

  // The cats run beside and just behind the scooter. Each has its own place, and takes it slowly.
  var PLACES = [[-0.46, 2.85], [0.48, 2.8], [-0.78, 3.15], [0.8, 3.2], [-0.98, 2.75], [1.0, 2.72]];
  function chase(dt) {
    while (cats.length < R.cats(run)) {
      var i = cats.length, side = PLACES[i][0] < 0 ? -1 : 1;
      cats.push({ x: side * 1.7, z: 3.6, step: i }); K.sfx('meow');
    }
    cats.forEach(function (k, i) {
      var to = Math.max(-1.25, Math.min(1.25, run.x + PLACES[i][0])), g = Math.min(1, dt * (2.6 - i * 0.2));
      k.x += (to - k.x) * g; k.z += (PLACES[i][1] - k.z) * g; k.sit = run.v < 0.6; k.step += dt * (k.sit ? 3 : 5 + run.v * 1.1);
    });
  }

  function draw() {
    var c = st.ctx, lv = run.lv, end = (lv.length + 1) * FAST;
    var sprites = run.things.map(function (o) { return { s: o.s * FAST, x: o.kind === 'bump' ? 0 : o.x, draw: function (cc, x, y, u) { thing(o, cc, x, y, u); } }; });
    sprites.push({ s: end, x: 0, draw: banner });
    [-1.2, 1.2].forEach(function (x, k) { sprites.push({ s: end - 1, x: x, draw: guest(GUESTS[level - 1][k]) }); });
    lv.signs.forEach(function (g) { sprites.push({ s: g.s * FAST, x: -g.dir * 1.3, draw: sign(g) }); });
    (lv.ice || []).forEach(function (z) { [-1.12, 1.12].forEach(function (x) { sprites.push({ s: (z[0] - 2) * FAST, x: x, draw: iceSign }); }); });
    (lv.wind || []).forEach(function (z) { for (var s = z[0]; s < z[1]; s += 20) sprites.push({ s: s * FAST, x: z[2] > 0 ? -1.12 : 1.12, draw: sock(z[2] > 0 ? 1 : -1) }); });
    c.save();
    if (shake > 0 && !VBSettings.calm()) c.translate(0, Math.sin(run.t * 80) * shake * 10);
    S.draw(c, { w: st.w, h: st.h, s: run.s * FAST, t: clock, x: run.x, curve: function (i) { return R.curveAt(lv, i / FAST) / FAST; },
      height: function (i) { var k = i / FAST, b = Math.floor(k); return R.hillAt(lv, b) + (R.hillAt(lv, b + 1) - R.hillAt(lv, b)) * (k - b); },
      sprites: sprites, finish: Math.round(lv.length * FAST) - 2, speed: run.v / R.VMAX, look: look(level), turn: run.turn, gust: run.wind ? run.wind / 14 : 0, ice: lv.ice ? function (i) { return R.iceAt(lv, i / FAST); } : null,
      rider: function (cc, x, y, u) {
        y -= run.v > 1 ? Math.abs(Math.sin(run.s * 1.7)) * u * 0.014 : 0;
        var size = u * 0.6, side = R.SIDE_K * run.v * run.v * R.curveAt(lv, run.s);
        if (run.safe > 0 && Math.floor(run.t * 12) % 2) cc.globalAlpha = 0.6;
        S.scooter(cc, x, y, size, { lean: Math.max(-0.3, Math.min(0.3, side * 0.12 + run.vx * 0.05)), brake: run.braking && run.v > 0.2, soup: run.soup, side: run.side, front: run.front, color: lv.color, t: clock, steam: true });
        cc.globalAlpha = 1;
        run.potX = x; run.potY = y - size * 1.2; run.potW = size * 0.76;
      },
      near: function (cc, put) {
        cats.map(function (k, i) { return [k, i]; }).sort(function (a, b) { return b[0].z - a[0].z; }).forEach(function (p) { var g = put(p[0].x, p[0].z); S.cat(cc, g.x, g.y, g.u * 0.42, p[1], p[0].step, p[0].sit); });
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
    $('soupFill').style.height = pct + '%'; $('soupFill').style.background = run.lv.color;
    $('soup').classList.toggle('low', pct < R.NEED * 100);
    K.text($('soupPct'), pct + '%');
    $('soup').classList.toggle('spill', run.spilling > 0);
    var lit = Math.floor(run.s / run.lv.length * BULBS);
    if (lit !== bulbs) { bulbs = lit; Array.prototype.forEach.call($('route').querySelectorAll('i'), function (b, i) { b.className = i < lit ? 'on' : i === lit ? 'on here' : ''; }); }
  }

  // The way there is a string of lamps: one more lights up for every bit driven.
  var BULBS = 14, bulbs = -1;
  $('route').insertAdjacentHTML('afterbegin', new Array(BULBS + 1).join('<i></i>'));

  function toast(text, tip) { var t = $('toast'); t.textContent = text; if (tip) { var i = document.createElement('small'); i.textContent = tip; t.appendChild(i); } t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); }
  function show(name) {
    screen = name; if (name === 'title') document.body.classList.remove('driving');
    ['title', 'play'].forEach(function (n) { $(n).classList.toggle('show', n === name); });
    if (name === 'title') { K.grid($('levels'), save, N, start); Array.prototype.forEach.call($('levels').children, function (b, i) { b.style.setProperty('--soup', R.LEVELS[i].color); }); Chapters.show($('levels'), { per: 12, names: ['The old town', 'All seasons'], now: K.next(save, N) }); $('titleStars').textContent = save.total() ? '⭐ ' + save.total() + '/' + N * 3 + '   🏅 ' + save.points().toLocaleString('en') : ''; }
  }
  function start(n) {
    level = n; run = R.newRun(n); run.turn = 0; drops = []; cats = []; started = false; shake = 0;
    run.lv.signs = signs(run.lv);
    steer.reset(); steer.release();
    $('result').classList.remove('show'); document.body.classList.add('driving');
    show('play'); st.fit();
    toast(run.lv.soup + ' for ' + run.lv.who.replace(/^The /, 'the '), run.lv.tip);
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
    clock += dt;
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
    chase(dt);
    drops = drops.filter(function (d) { d.life -= dt; d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; return d.life > 0; });
    run.events.splice(0).forEach(function (e) {
      if (e.type === 'over') return over();
      if (e.type === 'crash') { toast({ piano: 'Plonk!', goose: 'Honk!', barrel: 'Clonk!', cart: 'My turnips!', bike: 'Ring ring!', ducks: 'Quack!' }[e.thing.kind]); K.sfx('crash'); shake = 1; if (navigator.vibrate) navigator.vibrate(80); }
      else { shake = 0.6; K.sfx('bad'); }
    });
    K.engine(run.over ? 0 : started ? 0.15 + 0.85 * run.v / R.VMAX : 0);
    draw(); hud();
  }

  var QUIPS = { 3: ['“Still hot! And there is so much of it!”', '“Not a drop on the cobbles. Are you a wizard?”'], 2: ['“Fast! But who drank a third of it?”', '“Hot soup! Wet scooter, though.”'],
    1: ['“Lovely. A bit cold, but lovely.”', '“I had time to lay the table. Twice.”'], 0: ['“This is a pot with a memory of soup.”', '“Is the rest on the road?”', '“One spoon would have been nice.”'] };
  function showCats(n) {
    var cv = $('resCats'), c = cv.getContext('2d'), w = 280, h = 62;
    cv.width = w * 2; cv.height = h * 2; c.scale(2, 2); cv.hidden = !n;
    for (var i = 0; i < n; i++) S.cat(c, w / 2 + (i - (n - 1) / 2) * 44, h - 6, 52, i, i * 2, true);
    $('resCatText').textContent = n ? n + (n === 1 ? ' cat' : ' cats') + ' followed the soup' : 'Not one cat noticed you';
  }
  function over() {
    var n = run.stars, mine = run, top = n > 0 && save.win(level, n, Math.round(run.t * 10) / 10, R.points(run));
    steer.release();
    $('resTitle').textContent = n === 3 ? 'Perfect delivery!' : n ? 'Delivered!' : 'Not enough soup!';
    $('resStars').innerHTML = [1, 2, 3].map(function (k) { return k <= n ? '⭐' : '<i>⭐</i>'; }).join('');
    $('resQuip').textContent = QUIPS[n][Math.floor(Math.random() * QUIPS[n].length)];
    $('resInfo').textContent = '⏱️ ' + run.t.toFixed(1) + ' / ' + run.lv.par.toFixed(1) + ' s   🍲 ' + R.percent(run) + '%' + (n ? '' : ' (you need ' + R.NEED * 100 + '%)') + (n ? '   🏅 ' + R.points(run) + ' points' : '') + (top ? '   🎉 New best!' : '');
    showCats(R.cats(run));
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
  $('soupMin').style.bottom = R.NEED * 100 + '%';
  show('title');
  Toons.fill(document);
  K.living(function (c, w, h, view, t) {
    var bend = function (i) { return 0.011 * Math.sin(i * 0.045); }, s = t * 13, slosh = -bend(s) * 26 + Math.sin(t * 5) * 0.05, x = Math.sin(t * 0.6) * 0.2;
    S.draw(c, { w: w, h: h, view: view / 0.93, s: s, t: t, x: x, curve: bend, height: function () { return 0; }, sprites: [], speed: 0.4, look: S.LOOKS[0], turn: Math.sin(t * 0.3) * 0.4,
      rider: function (cc, px, py, u) { S.scooter(cc, px, py - Math.abs(Math.sin(t * 15)) * u * 0.012, u * 0.74, { lean: -slosh * 0.16, soup: 0.86, side: slosh, front: 0, color: '#e2492f', t: t, steam: true }); },
      near: function (cc, put) { [[-0.62, 3.1], [0.66, 3.25], [0.95, 2.95]].forEach(function (p, i) { var g = put(x + p[0] + Math.sin(t * 1.3 + i * 2) * 0.05, p[1] + Math.sin(t + i) * 0.08); S.cat(cc, g.x, g.y, g.u * 0.46, i, t * 14 + i, false); }); } });
  });

  // For tests: the run, and moving the clock by hand.
  window.__game = { run: function () { return run; }, start: start, advance: advance, steer: steer, pause: function () { cancelAnimationFrame(raf); } };
})();
