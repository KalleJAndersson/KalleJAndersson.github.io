/* After Hours: the golden machine. Shows the night (night.js) on its screen: a card with the clock, then a tiny game
 * (micro.js for the rules, paint.js for the picture), a little faster all the time. Everything on the machine's screen is
 * drawn on 360 x 520 and scaled to fit. */
(function () {
  'use strict';
  var K = window.PlayKit, A = window.Art, M = window.Micro, N = window.Night, Q = window.Paint, G = window.Packs, Music = window.Music, W = M.W, H = M.H;
  var $ = function (id) { return document.getElementById(id); }, st = K.stage($('stage')), INK = '#120a2c', PEEK = window.AfterHours.peek;
  var P = A.P, R = A.R, D = A.D, O = A.O, sin = Math.sin, FONT = A.FONT;
  function calm() { return K.calm || !!(window.VBSettings && window.VBSettings.calm && window.VBSettings.calm()); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function pop(t) { t = clamp(t, 0, 1); return 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); }      // a little too far, then back

  K.sounds({
    swish: [['sine', 320, 700, 0.11, 0.13]], thud: [['triangle', 190, 70, 0.13, 0.3]], flip: [['triangle', 300, 760, 0.1, 0.18]], switch: [['square', 420, 640, 0.05, 0.07]], hop: [['triangle', 330, 600, 0.09, 0.17]],
    crack: [['square', 1500, 500, 0.05, 0.08], ['triangle', 500, 200, 0.07, 0.15]], putt: [['triangle', 700, 260, 0.07, 0.24]], tick: [['triangle', 880, 940, 0.04, 0.13]], no: [['square', 190, 130, 0.16, 0.09]], car: [['sawtooth', 110, 260, 0.45, 0.07]],
    merge: [['sine', 440, 880, 0.12, 0.17], ['triangle', 880, 1320, 0.14, 0.12, 0.07]], bonk: [['triangle', 260, 90, 0.12, 0.28]], fall: [['sine', 700, 170, 0.3, 0.12]], chirp: [['sine', 1100, 1750, 0.08, 0.14]], suck: [['sawtooth', 240, 900, 0.3, 0.08]],
    gulp: [['sine', 420, 160, 0.09, 0.22]], chomp: [['square', 230, 80, 0.12, 0.14]], sweep: [['sawtooth', 1900, 900, 0.05, 0.028]], kick: [['triangle', 330, 90, 0.11, 0.32]], growl: [['sawtooth', 110, 60, 0.45, 0.17]], dig: [['triangle', 340, 170, 0.08, 0.2]],
    note: [['triangle', 440, 440, 0.3, 0.26], ['sine', 880, 880, 0.24, 0.1]], water: [['sine', 500, 1200, 0.3, 0.1]], alarm: [['square', 780, 780, 0.06, 0.07], ['square', 980, 980, 0.07, 0.07, 0.08]], whistle: [['square', 1900, 2300, 0.32, 0.07]],
    clang: [['square', 620, 420, 0.1, 0.09], ['triangle', 1240, 800, 0.17, 0.12]], pop: [['sine', 520, 1200, 0.07, 0.16]], roar: [['sawtooth', 170, 70, 0.4, 0.13]], burn: [['sawtooth', 700, 90, 0.35, 0.12]],
    win: [['triangle', 523, 523, 0.09, 0.2], ['triangle', 784, 784, 0.09, 0.2, 0.08], ['triangle', 1047, 1047, 0.2, 0.2, 0.16]], nice: [['triangle', 659, 659, 0.08, 0.18], ['triangle', 988, 988, 0.08, 0.18, 0.07], ['sine', 1319, 1568, 0.26, 0.18, 0.14]],
    lose: [['sawtooth', 300, 220, 0.16, 0.11], ['sawtooth', 220, 110, 0.36, 0.11, 0.15]], bell: [['sine', 392, 392, 1.1, 0.24], ['sine', 987, 987, 0.7, 0.08]], faster: [['square', 392, 392, 0.07, 0.08], ['square', 523, 523, 0.07, 0.08, 0.09], ['square', 659, 659, 0.07, 0.08, 0.18], ['square', 784, 1047, 0.2, 0.08, 0.27]],
    life: [['sine', 523, 1047, 0.2, 0.16], ['sine', 784, 1568, 0.25, 0.14, 0.14]], fuse: [['square', 1200, 1200, 0.025, 0.05]], morning: [['triangle', 523, 523, 0.18, 0.18], ['triangle', 659, 659, 0.18, 0.18, 0.16], ['triangle', 784, 784, 0.18, 0.18, 0.32], ['triangle', 1047, 1047, 0.6, 0.2, 0.48]]
  });

  // ---------- the machine around the screen ----------
  var box = { x: 0, y: 0, k: 1, mh: 40, ph: 40 }, probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)'; document.body.appendChild(probe);
  function layout() {
    var pad = window.getComputedStyle(probe), top = 58 + (parseFloat(pad.paddingTop) || 0), low = parseFloat(pad.paddingBottom) || 0, h = st.h - top - low;
    box.mh = clamp(h * 0.07, 32, 62); box.ph = h < 560 ? 24 : clamp(h * 0.12, 40, 130);
    box.k = Math.min((st.w - 26) / W, (h - box.mh - box.ph) / H, 1.75); box.x = (st.w - W * box.k) / 2; box.y = top + box.mh + Math.max(0, h - box.mh - box.ph - H * box.k) * 0.4;
  }
  function machine(c, x, y, w, h, hue, lit) {       // one of the others, asleep in the dark
    R(c, x, y, w, h, 12, '#0a0620'); R(c, x + 4, y + 4, w - 8, h, 10, '#170d38'); R(c, x + 9, y + 12, w - 18, h * 0.1, 5, lit ? 'hsl(' + hue + ',80%,62%)' : '#251650'); R(c, x + 12, y + h * 0.18, w - 24, h * 0.3, 6, lit ? 'hsl(' + hue + ',70%,40%)' : '#0d0726');
    R(c, x + 6, y + h * 0.53, w - 12, h * 0.07, 4, '#2c1a5c'); D(c, x + w * 0.35, y + h * 0.53, 4, '#ff5a7e'); D(c, x + w * 0.6, y + h * 0.55, 3, '#4ad0ff');
  }
  function scene(c) {
    var w = st.w, h = st.h, i, x, k = box.k, bx = box.x, by = box.y, bw = W * k, bh = H * k, floor = Math.min(h - 40, by + bh * 0.8);
    c.fillStyle = A.lin(c, 0, h, '#0b0620', '#1d0d44', '#0d0628'); c.fillRect(0, 0, w, h);
    for (i = 0; i < Math.ceil(w / 104) + 1; i++) { x = i * 104 - 30; machine(c, x, floor - 250 - (i % 3) * 14, 88, 262 + (i % 3) * 14, i * 67 + 190, i % 4 === 1); if (i % 4 === 1) Q.halo(c, x + 44, floor - 180, 260, '150,90,255'); }
    c.fillStyle = A.lin(c, floor, h, '#1a0c3e', '#0a051e'); c.fillRect(0, floor, w, h - floor); c.globalAlpha = 0.22; for (i = -12; i < 13; i++) P(c, 'M' + (w / 2 + i * 60) + ' ' + floor + ' L' + (w / 2 + i * 190) + ' ' + (h + 40), null, '#ff3fa4', 2); for (i = 0; i < 6; i++) P(c, 'M0 ' + (floor + i * i * 9 + 3) + ' H' + w, null, '#ff3fa4', 2); c.globalAlpha = 1;
    c.globalAlpha = 0.5; Q.halo(c, w / 2, by + bh / 2, Math.max(bw, bh) * 1.7, '255,190,70'); c.globalAlpha = 1;
    // the golden cabinet
    var t = by - box.mh, b = by + bh + box.ph, s = 13; R(c, bx - s, t - 5, bw + s * 2, b - t + 60, 20, '#5a3606'); R(c, bx - s + 2, t - 3, bw + s * 2 - 4, b - t + 60, 18, A.lin(c, t, b, '#ffe9a0', '#f2b632', '#c07f14', '#e8ab34')); R(c, bx - s + 6, t + 1, 4, b - t, 2, 'rgba(255,255,255,.55)');
    R(c, bx, t + 3, bw, box.mh - 9, 10, '#3a1058'); R(c, bx - 4, by - 4, bw + 8, bh + 8, 16, '#2a1604'); R(c, bx, by, bw, bh, 12, '#05030f');
    if (box.ph > 34) { var py = by + bh + 8, ph = box.ph - 10; R(c, bx, py, bw, ph + 60, 12, A.lin(c, py, py + ph, '#4a1a72', '#2a0e48')); }
  }
  // what moves on it: the bulbs, the clock, the lives and the buttons
  function trim(c, time) {
    var k = box.k, bw = W * k, t = box.y - box.mh + 3, mh = box.mh - 9, i, n = Math.floor(bw / 22), chase = Math.floor(time * (night ? 3 * now.pace : 2));
    for (i = 0; i <= n; i++) { var on = (i + chase) % 3 === 0; D(c, box.x + 6 + i * (bw - 12) / n, t + mh + 3, 2.6, on ? '#fff6c0' : '#a8711a'); }
    if (night) {
      txt(c, now.clock, box.x + 14, t + mh / 2 + 1, mh * 0.72, '#7dffb0', '', 'left', '"Courier New", ui-monospace, monospace');
      for (i = 0; i < N.LIVES; i++) { c.globalAlpha = i < night.lives ? 1 : 0.18; Q.animal(c, '🐭', box.x + bw - 20 - (N.LIVES - 1 - i) * mh * 0.98, t + mh / 2, mh * 0.94); } c.globalAlpha = 1;
      if (night.times > 1) txt(c, '×' + night.times, box.x + bw * 0.52, t + mh / 2 + 1, mh * 0.6, '#ffcf4a');
    } else for (i = 0; i < 9; i++) D(c, box.x + bw * (i + 1) / 10, t + mh / 2, 5, (i + chase) % 3 ? '#7a2f8f' : '#ff8ad0');
    if (box.ph > 34 && night) {
      var y = box.y + H * k + 8 + (box.ph - 10) * 0.5, u = Math.min(1.25, (box.ph - 10) / 62), jx = clamp((ptr.x - 180) / 180, -1, 1) * (ptr.down ? 1 : 0), x = box.x + bw * 0.22;
      O(c, x, y + 8 * u, 24 * u, 9 * u, '#160828'); P(c, 'M' + x + ' ' + (y + 7 * u) + ' L' + (x + jx * 13 * u) + ' ' + (y - 14 * u), null, '#cfc9e2', 7 * u); D(c, x + jx * 13 * u, y - 17 * u, 12 * u, '#ff3f6e'); D(c, x + jx * 13 * u - 4 * u, y - 21 * u, 3.5 * u, '#ffb0c4');
      ['#4ad0ff', '#ffcf4a', '#7dffb0'].forEach(function (col, j) { var d = ptr.down && j === lamp, bx = box.x + bw * (0.56 + j * 0.15); O(c, bx, y + 6 * u, 15 * u, 11 * u, '#160828'); O(c, bx, y + (d ? 4 : 0) * u, 15 * u, 11 * u, col); O(c, bx - 3 * u, y - 3 * u + (d ? 4 : 0) * u, 6 * u, 3 * u, 'rgba(255,255,255,.6)'); });
    }
  }
  function txt(c, t, x, y, size, color, rim, align, font) {
    c.font = '900 ' + size + 'px ' + (font || FONT); c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (rim) { c.strokeStyle = rim; c.lineWidth = size * 0.26; c.strokeText(t, x, y); } c.fillStyle = color || '#fff'; c.fillText(t, x, y);
  }
  // as big as fits the width; two lines when that is bigger
  function order(c, t, x, y, size, most, color) {
    c.font = '900 100px ' + FONT; var words = t.split(' '), lines = [t], w = c.measureText(t).width, i;
    if (size > 40 && most / w * 100 < size * 0.8 && words.length > 1) { var best = 1e9; for (i = 1; i < words.length; i++) { var a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(c.measureText(a).width, c.measureText(b).width); if (m < best) { best = m; lines = [a, b]; } } w = best; }
    size = Math.min(size, most / w * 100); lines.forEach(function (l, j) { txt(c, l, x, y + (j - (lines.length - 1) / 2) * size * 1.05, size, color || '#fff', INK); });
  }

  // ---------- the finger ----------
  var ptr = { x: 180, y: 400, down: false, over: false }, edges = [], pid = null, lamp = 0, finger = M.finger(), keys = {};
  function place(e) {
    var x = (e.clientX - box.x) / box.k, y = (e.clientY - box.y) / box.k, m;
    if (phase === 'play') { if (now.twist === 'flip') { x = W - x; y = H - y; } else if (now.twist === 'small') { m = drift(); x = (x - m.x) / m.k; y = (y - m.y) / m.k; } }
    ptr.x = clamp(x, -40, 400); ptr.y = clamp(y, -20, 560);
  }
  $('stage').addEventListener('pointerdown', function (e) { if (e.button > 0) return; if (asleep) { asleep = false; return; } if (!night) return; pid = e.pointerId; place(e); lamp = (lamp + 1) % 3; ptr.down = true; edges.push([ptr.x, ptr.y, true]); });
  window.addEventListener('pointermove', function (e) { if (pid === null ? e.pointerType !== 'mouse' : e.pointerId !== pid) return; ptr.over = e.pointerType === 'mouse'; place(e); });
  function lift(e) { if (e.pointerId !== pid) return; pid = null; if (e.type === 'pointerup') place(e); ptr.down = false; edges.push([ptr.x, ptr.y, false]); }
  window.addEventListener('pointerup', lift); window.addEventListener('pointercancel', lift);
  // On a computer: space presses, the arrows swipe, lean or move.
  var ARROW = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D' };
  window.addEventListener('keydown', function (e) {
    if (!night || e.repeat || !(e.key === ' ' || ARROW[e.key])) return; e.preventDefault(); if (asleep) { asleep = false; return; } keys[e.key] = true;
    if (e.key === ' ') { ptr.down = true; lamp = (lamp + 1) % 3; edges.push([ptr.x, ptr.y, true]); } else keys.swipe = ARROW[e.key];
  });
  window.addEventListener('keyup', function (e) { if (!keys[e.key]) return; keys[e.key] = false; if (e.key === ' ') { ptr.down = false; edges.push([ptr.x, ptr.y, false]); } });
  function feed(dt) {
    var how = s.m.how, dx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), dy = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0), e, p, turn = now.twist === 'flip' ? -1 : 1, drag = how === 'drag' || how === 'rub' || how === 'draw';
    if (edges.length) { e = edges.shift(); return finger.feed(e[0], e[1], e[2], ptr.over); }
    if (how === 'sides' && dx) return finger.feed(180 + dx * turn * 90, 400, true, false);
    if (drag && (dx || dy)) { ptr.x = clamp(ptr.x + dx * turn * 620 * dt, 0, W); ptr.y = clamp(ptr.y + dy * turn * 620 * dt, 0, H); return finger.feed(ptr.x, ptr.y, true, false); }
    p = finger.feed(ptr.x, ptr.y, ptr.down, ptr.over);
    if (keys.swipe && how === 'swipe') { var q = keys.swipe; p.swipe = turn < 0 ? { L: 'R', R: 'L', U: 'D', D: 'U' }[q] : q; p.flick = { x: dx * turn * 90, y: q === 'U' ? -90 : q === 'D' ? 90 : -40 }; } keys.swipe = null;
    if (p.swipe && (s.id === 'conga' || s.id === 'crumbs')) finger.again();      // the finger may stay down through all the turns
    return p;
  }

  // ---------- the night ----------
  var kit = null, night = null, now = null, s = null, phase = 'title', t = 0, deck = [], card = null, res = null, bl = 0.5, warmed = false, asleep = false, booked = false, ticks = 0, demo = null, shook = 0;
  var fx = EndlessKit.fx();
  function beat() { bl = 60 / (124 * Math.min(now.pace, 2.3)); return 60 / bl; }
  function deal() {
    now = night.next(); s = M.make(now.id, now.L, now.seed); warmed = false; deck = [];
    if (now.n === 1) deck.push({ kind: 'midnight', beats: 4 }); else if (now.n === N.MORNING + 1) deck.push({ kind: 'morning', beats: 8, sound: 'morning' });
    if (now.boss) deck.push({ kind: 'boss', beats: 5, sound: 'bell' }); else if (now.faster) deck.push({ kind: 'faster', beats: 4, sound: 'faster' });
    deck.push({ kind: 'next', beats: now.n === 1 ? 5 : 4 }); turn();
  }
  function turn() { card = deck.shift(); phase = 'card'; t = 0; beat(); if (card.sound) K.sfx(card.sound); Music.play('card', 60 / bl, (Math.floor(now.n / 10) * 2) % 7); }
  function begin() { phase = 'play'; t = 0; ticks = 0; res = null; finger.reset(); edges.length = 0; if (ptr.down) finger.feed(ptr.x, ptr.y, true, ptr.over); Music.play(now.boss ? 'boss' : 'play', 60 / bl); fx.clear(); }
  function result() {
    res = night.done(s.done === 'win', s.nice); res.win = s.done === 'win'; res.nice = s.nice; res.t = 0; K.sfx(res.win ? s.nice ? 'nice' : 'win' : 'lose'); if (res.life > 0) K.sfx('life'); K.buzz(res.win ? 15 : 70); if (!res.win) shook = 1;
    if (res.win) fx.burst(180, 260, 26, ['#ffcf4a', '#ff5ab0', '#7dffb0', '#4ad0ff'], 420, 6);
  }
  function over() { phase = 'over'; t = 0; Music.stop(); K.sfx('whistle'); }
  function end() {
    booked = true; var pic = document.createElement('canvas'); pic.width = 520; pic.height = 250; var c = pic.getContext('2d'); c.scale(2, 2); A.R(c, 0, 0, 260, 125, 14, '#1d0d44'); c.save(); c.beginPath(); c.rect(0, 0, 260, 125); c.clip(); Q.halo(c, 130, 70, 230, '255,190,70');
    Q.fit(c, G.crumbs.guard(0, 0, 100, ''), 92, 62, 116); Q.fit(c, G.crumbs.mouse(0, 80, 'eek'), 166, 78, 78, 0.1); txt(c, now.clock, 214, 28, 24, '#7dffb0', '', 'center', '"Courier New", ui-monospace, monospace'); c.restore();
    var own = kit.own; own.nights = (own.nights || 0) + 1; own.met = own.met || {}; Object.keys(night.met).forEach(function (id) { own.met[id] = 1; });
    kit.finish({ score: night.score, title: 'Caught at ' + now.clock, quip: night.won + (night.won === 1 ? ' game' : ' games') + (night.nice ? ' · ' + night.nice + ' perfect' : ''), pic: pic, night: night, casual: PEEK, wait: 100 });
  }

  // ---------- each moment on the screen ----------
  function drift() { var a = calm() ? 0 : t * 1.1, k = 0.62; return { k: k, x: (W - W * k) / 2 + sin(a) * 62, y: 62 + (H - 62 - H * k) / 2 + Math.cos(a * 0.8) * 56 }; }
  function tiny(c, state) { c.save(); Q.games[state.id](c, state); c.restore(); }
  var mask = document.createElement('canvas'); mask.width = W / 2; mask.height = H / 2;
  function dark(c) {
    var q = mask.getContext('2d'), a = sin(t * 1.3) * 0.75, g; q.globalCompositeOperation = 'source-over'; q.setTransform(0.5, 0, 0, 0.5, 0, 0); q.clearRect(0, 0, W, H); q.fillStyle = 'rgba(6,3,20,.95)'; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'destination-out';
    g = q.createRadialGradient(ptr.x, ptr.y, 30, ptr.x, ptr.y, 105); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, W, H);
    q.save(); q.translate(180, -40); q.rotate(a); g = q.createLinearGradient(-110, 0, 110, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, '#000'); g.addColorStop(0.7, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.beginPath(); q.moveTo(-16, 0); q.lineTo(16, 0); q.lineTo(120, 640); q.lineTo(-120, 640); q.fill(); q.restore();
    if (s.done) { q.globalAlpha = ease((s.t - s.at) * 5); q.fillStyle = '#000'; q.fillRect(0, 0, W, H); q.globalAlpha = 1; } c.drawImage(mask, 0, 0, W, H);
  }
  function cat(c) {        // it only wants to sleep on the warm glass
    var up = ease(0.5 - 0.62 * Math.cos(t * 1.5)) * (s.done ? Math.max(0, 1 - (s.t - s.at) * 4) : 1), x = 180 + sin(t * 0.8 + now.seed % 6) * 105; if (up < 0.02) return;
    var y = H + 90 - up * 205; O(c, x, y + 130, 105, 110, '#3a3448'); G.knock.arm(c, 2, x - 60, y + 150, x - 66, y + 62 + sin(t * 5) * 6, 21, 0); G.knock.arm(c, 2, x + 60, y + 150, x + 66, y + 62, 21, 0); G.knock.cat(c, 2, x, y + 30, 196, 'ok', [clamp((ptr.x - x) / 150, -1, 1), clamp((ptr.y - y) / 200, -1, 1)]);
  }
  function fuse(c, left, time) {
    var y = 508, x = 14 + (W - 28) * left, hot = left < 0.32; R(c, 0, 497, W, 23, 0, 'rgba(18,10,44,.82)'); P(c, 'M14 ' + y + ' H' + x, null, '#3a2410', 9); P(c, 'M14 ' + y + ' H' + x, null, hot ? '#ff5a6e' : '#ffcf4a', 5);
    var f = 1 + 0.25 * sin(time * 40); D(c, x, y, 11 * f, 'rgba(255,140,50,.45)'); D(c, x, y, 7 * f, '#ff8a2a'); D(c, x, y, 3.5, '#fff6c0'); D(c, 12, y, 9, INK); D(c, 12, y, 6.5, '#5b5374');
  }
  function play(c, time) {
    c.save(); if (shook > 0 && !calm()) c.translate(sin(time * 90) * shook * 7, sin(time * 71) * shook * 5);
    if (now.twist === 'flip') { c.translate(W, H); c.rotate(Math.PI); } else if (now.twist === 'small') { var m = drift(); c.fillStyle = '#1d0d44'; c.fillRect(-20, -20, W + 40, H + 40); rays(c, time, 0.5); c.translate(m.x, m.y); c.scale(m.k, m.k); K.box(c, -6, -6, W + 12, H + 12, 16); c.fillStyle = '#ffcf4a'; c.fill(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); }
    tiny(c, s); if (now.twist === 'dark') dark(c); c.restore(); if (now.twist === 'cat') cat(c);
    if (!res) order(c, s.verb, 180, 35, 34 + 14 * Math.max(0, 1 - t * 4), 336); if (!res) fuse(c, clamp(1 - s.t / s.T, 0, 1), time);
    if (t < 0.22) { var r = ease(t / 0.22) * 330; c.fillStyle = '#ff3fa4'; c.beginPath(); c.rect(0, 0, W, H); c.moveTo(180 + r, 260); c.arc(180, 260, r, 0, 6.2832, true); c.fill('evenodd'); }
    if (res) {
      var q = pop(res.t * 5); c.save(); c.globalAlpha = Math.max(0, 0.85 - res.t); c.strokeStyle = res.win ? '#7dffb0' : '#ff3f5e'; c.lineWidth = 26; c.strokeRect(0, 0, W, H); c.globalAlpha = 1;
      if (res.win) { order(c, res.nice ? 'Perfect!' : 'Yes!', 180, 38, 46 * q, 330, '#ffe27a'); txt(c, '+' + res.points, 180, 80, 24 * q, '#fff', INK); } else order(c, s.late ? 'Too late!' : 'Oh no!', 180, 38, 46 * q, 330, '#ff8a9a'); c.restore();
    }
  }
  function rays(c, time, a) { var hue = (300 + (now ? now.n * 11 : 0)) % 360; c.save(); c.translate(180, 270); c.rotate(calm() ? 0 : time * 0.12); c.fillStyle = 'hsla(' + hue + ',75%,62%,' + 0.2 * (a || 1) + ')'; for (var i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 460, i * 0.5236, i * 0.5236 + 0.26); c.fill(); } c.restore(); }
  function mice(c, y, size, b) {
    var lost = res && res.life < 0 && card.first, i, x, hop, k = clamp(t / bl / 2, 0, 1);
    for (i = 0; i < N.LIVES; i++) {
      x = 180 + (i - 1) * 88; hop = Math.abs(sin((b + i * 0.12) * 3.1416)) * 13; c.fillStyle = 'rgba(8,4,24,.45)'; c.beginPath(); c.ellipse(x, y + size * 0.46, size * 0.36, size * 0.09, 0, 0, 7); c.fill();
      if (i < night.lives) { var born = res && res.life > 0 && card.first && i === night.lives - 1 ? pop(k * 1.6) : 1; Q.fit(c, G.crumbs.mouse(Math.floor(b * 2) % 2, 80, ''), x, y - hop, size * born, sin(b * 3.1416 + i) * 0.07, i === 2); }
      else if (lost && i === night.lives && k < 1) { Q.fit(c, G.crumbs.mouse(0, 80, 'eek'), x, y - k * k * 420, size, sin(t * 26) * 0.2); P(c, 'M' + x + ' 0 V' + (y - k * k * 420 - size * 0.66), null, '#8a94b8', 5); Q.fit(c, G.tower.claw(80), x, y - k * k * 420 - size * 0.5, 74); }
    }
  }
  function cards(c, time) {
    var b = t / bl, left = card.beats - b, kind = card.kind, hue = (262 + now.n * 11) % 360, beatHop = 1 + 0.05 * Math.max(0, 1 - (b % 1) * 3);
    c.fillStyle = kind === 'boss' ? '#4a0a24' : kind === 'morning' ? '#ff9a5a' : 'hsl(' + hue + ',58%,22%)'; c.fillRect(0, 0, W, H); rays(c, time);
    if (kind === 'midnight') { txt(c, '00:00', 180, 150, 84 * pop(b), '#7dffb0', INK, 'center', '"Courier New", ui-monospace, monospace'); mice(c, 330, 104, b); return; }
    if (kind === 'faster') { for (var i = 0; i < 9; i++) { var x = ((i * 97 + time * 900) % 560) - 100; R(c, x, 60 + i * 48, 90, 6, 3, 'rgba(255,255,255,.35)'); } c.save(); c.translate(180, 170); c.rotate(-0.09); order(c, 'Faster!', 0, 0, 84 * pop(b * 1.3) * beatHop, 326, '#ffe27a'); c.restore(); mice(c, 370, 108, b * 2); return; }
    if (kind === 'morning') { D(c, 180, 330 - 120 * ease(b / 4), 74, '#ffe27a'); c.fillStyle = '#7a2f5a'; c.fillRect(0, 330, W, 190); order(c, 'You made it to the morning!', 180, 110, 46 * pop(b), 320); order(c, 'But the games want more...', 180, 480, b > 4 ? 26 : 0.1, 320, '#ffe27a'); mice(c, 400, 100, b); return; }
    if (kind === 'boss') { var ring = 1 + 0.1 * Math.max(0, 1 - (b % 1) * 2); txt(c, now.clock, 180, 92, 56 * ring, '#ffe27a', INK, 'center', '"Courier New", ui-monospace, monospace'); order(c, 'Boss!', 180, 250, 118 * pop(b) * beatHop, 330, '#ff5a6e'); order(c, s.m.game, 180, 356, 40 * pop((b - 1.4) * 1.2) + 0.1, 320); return; }
    txt(c, String(now.n), 180, 76, 62 * beatHop, '#fff', INK); mice(c, 190, 100, b);
    if (b > 1.6 || now.n === 1) {
      var q = pop((b - (now.n === 1 ? 0 : 1.6)) * 2), hw = s.m.how; order(c, s.verb, 180, 318, 60 * q, 332, '#ffe27a'); hand(c, hw, 180, 408, time); if (now.twist && q > 0.5) twist(c, 312, 64, time);
    }
    if (left < 0.35) { c.fillStyle = '#ff3fa4'; c.beginPath(); c.arc(180, 260, (1 - left / 0.35) * 340, 0, 7); c.fill(); }
  }
  // what the hand is going to do
  function hand(c, how, x, y, time) {
    var a = time * 5, dx = 0, dy = 0, press = 1, z = 74, sw = (time * 1.5) % 1;
    if (how === 'tap') press = sin(a * 1.7) > 0 ? 1 : 0; else if (how === 'hold') { press = 1; c.globalAlpha = 0.5; A.ring(c, x, y, 20 + ((time * 40) % 26), '#fff', 4); c.globalAlpha = 1; } else if (how === 'sides') dx = sin(a) > 0 ? 70 : -70; else if (how === 'pull') dy = 34 * K.ease(sw, 0, 0.7); else if (how === 'rub') dx = sin(a * 2.4) * 62; else if (how === 'swipe') { dx = 60 - 120 * K.ease(sw, 0.1, 0.6); press = sw > 0.05 && sw < 0.65 ? 1 : 0; } else { dx = sin(a * 0.9) * 58; dy = Math.cos(a * 0.9) * 12; }
    if (how === 'rub' || how === 'swipe' || how === 'drag' || how === 'draw') { c.globalAlpha = 0.35; P(c, 'M' + (x - 62) + ' ' + y + ' H' + (x + 62), null, '#fff', 8); c.globalAlpha = 1; }
    if (how === 'sides') { c.globalAlpha = 0.4; P(c, 'M' + (x - 84) + ' ' + (y - 12) + ' l-14 12 l14 12 M' + (x + 84) + ' ' + (y - 12) + ' l14 12 l-14 12', null, '#fff', 7); c.globalAlpha = 1; } K.hand(c, x + dx, y + dy, z, press);
  }
  function twist(c, x, y, time) {
    D(c, x, y, 34, INK); D(c, x, y, 30, '#ff3fa4');
    if (now.twist === 'flip') { c.save(); c.translate(x, y); c.rotate(calm() ? Math.PI : ease((time * 0.8) % 1) * Math.PI); R(c, -11, -17, 22, 34, 4, '#fff'); R(c, -8, -13, 16, 19, 2, INK); D(c, 0, 12, 2.5, INK); c.restore(); }
    else if (now.twist === 'dark') { P(c, 'M' + (x - 15) + ' ' + y + ' l30 -15 v30Z', '#fff6a0'); R(c, x - 22, y - 5, 12, 10, 3, '#fff'); } else if (now.twist === 'small') R(c, x - 7 + sin(time * 4) * 8, y - 10, 14, 20, 3, '#fff'); else G.knock.cat(c, 2, x, y, 48, 'ok', [0, 0]);
  }
  // The title: the machine plays by itself while it waits.
  function attract(c, dt, time) {
    if (!demo || demo.s.done && demo.s.t - demo.s.at > 0.9) { var l = ['sloth', 'ice', 'pinball', 'nest', 'fish', 'moose', 'dust', 'bang', 'fossil', 'drawbridge'], id = l[Math.floor(Math.random() * l.length)]; if (demo && demo.s.id === id) id = 'sloth'; demo = { s: M.make(id, 1, Math.floor(Math.random() * 1e6)), f: M.finger(), x: 180, y: 400, hold: 0 }; }
    var d = demo, w = d.s.done ? null : d.s.m.bot(d.s), down = false, max = 900 * dt; if (w) { var l2 = Math.hypot(w.x - d.x, w.y - d.y) || 1, q = Math.min(1, max / l2); d.x += (w.x - d.x) * q; d.y += (w.y - d.y) * q; down = w.down; if (d.s.m.how === 'tap' && down) { d.hold += dt; if (d.hold > 0.16) down = false; if (d.hold > 0.32) d.hold = 0; } }
    M.step(d.s, dt, d.f.feed(d.x, d.y, down)); d.s.ev.length = 0; tiny(c, d.s); c.fillStyle = 'rgba(11,6,32,.38)'; c.fillRect(0, 0, W, H);
  }
  function lights(c, time) {      // the end: the guard's lamp finds you
    var k = ease(t / 0.5); c.fillStyle = '#120a2c'; c.fillRect(0, 0, W, H); Q.arcadeDark(c); c.globalAlpha = 0.5; P(c, 'M250 170 L-20 380 V520 H300Z', '#fff3a0'); c.globalAlpha = 1; Q.fit(c, G.crumbs.guard(0, Math.floor(time * 6) % 2, 100, ''), 330 - 70 * k, 240, 210); Q.fit(c, G.crumbs.mouse(0, 80, 'eek'), 120 + sin(time * 40) * 2, 430, 130); order(c, 'Caught!', 180, 92, 84 * pop(t * 2.4), 330, '#ff8a9a');
  }

  K.loop(function (dt, time) {
    var c = st.ctx; st.paint(); if (asleep) dt = 0; t += dt; shook = Math.max(0, shook - dt * 3);
    c.save(); c.translate(box.x, box.y); c.scale(box.k, box.k); K.box(c, 0, 0, W, H, 12 / box.k); c.clip();
    if (ready) {
      if (phase === 'title') attract(c, dt, time);
      else if (phase === 'card') {
        if (!warmed && t > 0.06) { warmed = true; var q = mask.getContext('2d'); q.setTransform(0.5, 0, 0, 0.5, 0, 0); q.save(); tiny(q, s); q.restore(); }      // makes its pictures before it starts
        cards(c, time); if (t >= card.beats * bl) { if (deck.length) turn(); else begin(); }
      } else if (phase === 'play') {
        if (dt) { M.step(s, dt * now.pace, feed(dt)); s.ev.forEach(function (e) { K.sfx(e[0], e[1]); }); s.ev.length = 0; }
        var left = (s.T - s.t) / now.pace; if (!s.done && left < 1.5 && Math.floor(left * 4) !== ticks) { ticks = Math.floor(left * 4); K.sfx('fuse', 1 + (1.5 - left) * 0.3); }
        if (s.done && !res) result(); play(c, time); fx.draw(c, dt); if (res) { res.t += dt; if (res.t > bl * (now.boss ? 4 : 2.4)) { if (res.over) over(); else { deal(); card.first = true; } } }
      } else { lights(c, time); if (t > 1.7 && !booked) end(); }
    }
    if (asleep) { c.fillStyle = 'rgba(11,6,32,.7)'; c.fillRect(0, 0, W, H); D(c, 180, 260, 58, '#ffcf4a'); P(c, 'M162 230 L212 260 L162 290Z', INK, INK, 6); }
    c.restore(); if (night) kit.score(night.score); trim(c, time);
  }, st).start();
  // Leaving in the middle of a game: it waits for a tap.
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (night && (phase === 'play' || phase === 'card')) asleep = true; Music.stop(); } });
  var wasAsleep = false; window.setInterval(function () { if (wasAsleep && !asleep && night && phase !== 'over') Music.play(phase === 'card' ? 'card' : now.boss ? 'boss' : 'play', 60 / bl); wasAsleep = asleep; }, 80);

  // ---------- the frame ----------
  st.onfit = function () { layout(); st.still(scene); }; st.fit();
  var ready = false; Q.ready(function () { ready = true; });
  kit = EndlessKit.create({
    badges: [
      { id: 'h1', icon: '🕐', name: 'Reach one o’clock', test: function (r) { return r.night.n > 10; } },
      { id: 'boss3', icon: '👊', name: 'Beat 3 bosses in one night', test: function (r) { return r.night.bosses >= 3; } },
      { id: 'row15', icon: '🔥', name: 'Win 15 games in a row', test: function (r) { return r.night.bestRow >= 15; } },
      { id: 'nice12', icon: '✨', name: '12 perfect games in one night', test: function (r) { return r.night.nice >= 12; } },
      { id: 'all', icon: '🕹️', name: 'Meet every game and every boss', test: function () { return M.LIST.concat(M.BOSSES).every(function (m) { return kit.own.met && kit.own.met[m.id]; }); } },
      { id: 'dawn', icon: '🌅', name: 'Last until the morning', test: function (r) { return r.night.n > N.MORNING; } }
    ],
    start: function (round) { if (PEEK) round.casual = true; Music.wake(); booked = asleep = false; night = N.create(round.seed, { fresh: !kit.own.nights }); fx.clear(); deal(); },
    home: function () { night = null; asleep = false; phase = 'title'; demo = null; Music.stop(); }
  });
  $('title').insertAdjacentHTML('afterbegin', '<a id="roomBtn" href="../cabin.html#hall" aria-label="Back to my cabin">🚪</a>');
  kit.home();
  window.AfterHours.test = function (n) { return { night: night, now: now, s: s, phase: phase, box: box, card: card, skip: n && night ? (function () { while (night.n < n - 1) { night.next(); night.done(true, false); } deal(); })() : 0 }; };
})();
