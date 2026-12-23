/*
 * Pop Post: drawing, input and screens. Rules live in rules.js (global PP),
 * sounds and the clock in audio.js (global PPAudio).
 */
(function () {
  'use strict';
  var A = window.PPAudio;
  var $ = function (id) { return document.getElementById(id); };

  var stage = $('stage'), canvas = $('view'), g = canvas.getContext('2d');
  var W = 0, H = 0, dpr = 1;
  var L = {}; // layout

  // ------------------------------------------------------------ save

  var run = load() || PP.newRun((Math.random() * 1e9) >>> 0);
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem('pp.run'));
      if (s && s.day >= 1) { var r = PP.newRun(s.seed); Object.assign(r, s); r.shift = null; return r; }
    } catch (e) { /* ignore */ }
    return null;
  }
  function save() {
    if (dailyKey) return;   // the daily run is never saved over the real one
    try {
      var c = Object.assign({}, run); delete c.shift;
      localStorage.setItem('pp.run', JSON.stringify(c));
    } catch (e) { /* ignore */ }
  }

  // ------------------------------------------------------------ layout

  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var beltY = H * 0.82;
    var top = 132;
    var cell = Math.min((W * 0.84) / 3, (beltY - top - 26) / 4.3);
    var pad = cell * 0.14;
    L = {
      beltY: beltY, cell: cell, pad: pad,
      bw: cell * 3 + pad * 2, bh: cell * 4 + pad * 2,
      r: cell * 0.4
    };
  }
  window.addEventListener('resize', resize);
  resize();

  // ------------------------------------------------------------ play state

  var play = null;       // the parcel on the belt right now
  var fx = [];           // floating text, sparkles
  var beltOffset = 0;
  var idleT0 = A.now();

  function startShift() {
    PP.startShift(run);
    showScreen(null);
    $('hud').classList.remove('hidden');
    startParcel(0.5);
  }

  function startParcel(delay) {
    var sh = run.shift;
    var p = sh.parcels[sh.index];
    play = {
      parcel: p,
      t0: A.now() + (delay || 0.3),
      spb: 60 / sh.bpm,
      win: PP.windows(run.perks),
      end: PP.chartEnd(p.notes),
      sched: 0,
      phase: 'run',
      outAt: 0,
      result: null,
      shake: 0
    };
    $('hint').classList.toggle('hidden', !(run.totalScore === 0 && run.day === 1 && sh.index < 2));
    updateHud();
  }

  /** Song time in seconds since beat 0 of this parcel, as the player hears it. */
  function songTime() { return A.now() - A.latency() - play.t0; }

  function scheduleAudio() {
    var ahead = A.now() + 0.15;
    var last = play.end + 1;
    while (play.sched <= last * 2 && play.t0 + play.sched * play.spb / 2 < ahead) {
      var half = play.sched, at = play.t0 + half * play.spb / 2;
      if (at > A.now() - 0.02) {
        if (half % 2 === 0) {
          var b = half / 2;
          A.bump(at, b % 4 === 0);
          if (b < PP.COUNT_IN) A.tick(at, b === 0);
          if (b % 4 === 0 && b < play.end) A.pad(at, b / 4, play.spb * 4);
        } else if (half / 2 > 1) {
          A.shaker(at);
        }
      }
      play.sched++;
    }
  }

  function tick() {
    if (!play || paused) return;
    var t = songTime();
    if (play.phase === 'run') {
      scheduleAudio();
      var p = play.parcel;
      for (var i = 0; i < p.notes.length; i++) {
        var n = p.notes[i];
        if (n.grade) continue;
        var late = (t - n.beat * play.spb) * 1000;
        if (late > play.win.good) {
          var broke = PP.miss(p, i, run.perks);
          A.crack(broke);
          play.shake = 1;
          var c = cellCenter(n.cell);
          addText(c.x, c.y, broke ? 'Smash!' : 'Miss', '#c0392b');
          updateHud();
        }
      }
      if (t >= play.end * play.spb) {
        play.result = PP.finishParcel(run);
        play.phase = 'out';
        play.outAt = A.now();
        A.stamp(play.result.intact);
        updateHud();
      }
    } else if (play.phase === 'out') {
      if (A.now() - play.outAt > 1.8) {
        if (run.shift.done) { play = null; endShift(); }
        else startParcel(0.2);
      }
    }
  }

  // ------------------------------------------------------------ geometry

  function boxPos() {
    var cx = W / 2, y = L.beltY - L.bh;
    if (!play) return { x: cx - L.bw / 2, y: y };
    var t = songTime(), spb = play.spb;
    var x = cx;
    var inDur = 2 * spb;
    if (t < inDur) {
      var k = Math.max(0, t / inDur);
      k = 1 - Math.pow(1 - k, 3);
      x = W + L.bw / 2 + 10 + (cx - W - L.bw / 2 - 10) * k;
    }
    if (play.phase === 'out') {
      var o = A.now() - play.outAt - 0.7;
      if (o > 0) { var e = Math.min(1, o / 0.9); x = cx - (cx + L.bw) * e * e; }
    }
    // A small hop on every bump.
    var hop = 0;
    if (t >= 0 && (play.phase === 'run')) {
      var f = (t / spb) % 1;
      hop = -Math.max(0, 1 - f * 5) * L.cell * 0.06;
    }
    var shake = play.shake > 0 ? Math.sin(A.now() * 80) * play.shake * 6 : 0;
    return { x: x - L.bw / 2 + shake, y: y + hop };
  }

  function cellCenter(c, bp) {
    bp = bp || boxPos();
    var xy = PP.cellXY(c);
    return { x: bp.x + L.pad + (xy.x + 0.5) * L.cell, y: bp.y + L.pad + (xy.y + 0.5) * L.cell };
  }

  // ------------------------------------------------------------ input

  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (!play || play.phase !== 'run' || paused) return;
    var rect = canvas.getBoundingClientRect();
    var px = e.clientX - rect.left, py = e.clientY - rect.top;
    var bp = boxPos();
    // Nearest bubble within reach of the finger.
    var best = -1, bd = Infinity;
    for (var c = 0; c < PP.CELLS; c++) {
      var cc = cellCenter(c, bp);
      var d = Math.hypot(px - cc.x, py - cc.y);
      if (d < bd) { bd = d; best = c; }
    }
    if (best < 0 || bd > L.cell * 0.62) return;
    tapCell(best);
  });

  function tapCell(cell) {
    var p = play.parcel, t = songTime();
    var idx = -1;
    for (var i = 0; i < p.notes.length; i++) if (p.notes[i].cell === cell) { idx = i; break; }
    var c = cellCenter(cell);
    if (idx < 0 || p.notes[idx].grade) { A.squish(); squishAt(cell); return; }
    var n = p.notes[idx];
    var dt = (t - n.beat * play.spb) * 1000;
    var grade = PP.judge(dt, play.win);
    if (!grade) {
      A.squish(); squishAt(cell);
      if (dt < 0 && -dt < 2 * play.spb * 1000) addText(c.x, c.y - L.r, 'Too early', '#8a5a35', 0.6);
      return;
    }
    var pts = PP.hit(p, idx, grade, run.perks);
    A.pop(cell, grade, n.golden);
    burst(c.x, c.y, n.golden ? '#ffcf3f' : grade === 'perfect' ? '#ff8fbf' : '#9fd2ff');
    addText(c.x, c.y - L.r * 0.4, (grade === 'perfect' ? 'Perfect' : 'Good') + ' +' + pts, grade === 'perfect' ? '#d4487f' : '#3d7fb8');
    updateHud();
  }

  var squishes = {};
  function squishAt(cell) { squishes[cell] = A.now(); }

  // ------------------------------------------------------------ effects

  function addText(x, y, s, col, life) { fx.push({ kind: 'text', x: x, y: y, s: s, col: col, t: A.now(), life: life || 0.9 }); }
  function burst(x, y, col) {
    for (var i = 0; i < 10; i++) {
      var a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 120;
      fx.push({ kind: 'dot', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, col: col, t: A.now(), life: 0.5 });
    }
    fx.push({ kind: 'ring', x: x, y: y, col: col, t: A.now(), life: 0.35 });
  }

  // ------------------------------------------------------------ drawing

  function drawRoom(now) {
    var grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#f8e7cf'); grd.addColorStop(1, '#efd2ac');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // Wallpaper stripes.
    g.fillStyle = 'rgba(217, 139, 69, .06)';
    for (var x = 0; x < W; x += 36) g.fillRect(x, 0, 18, L.beltY);
    // Pigeonhole shelf in the back.
    var sy = 118, sh = Math.max(0, L.beltY - L.bh - sy - 30);
    if (sh > 30) {
      g.fillStyle = 'rgba(150, 95, 50, .12)';
      g.fillRect(12, sy, W - 24, sh);
    }
    // Floor.
    g.fillStyle = '#c79a6b'; g.fillRect(0, L.beltY + 34, W, H - L.beltY);
    g.fillStyle = 'rgba(0,0,0,.06)';
    for (var fx2 = 0; fx2 < W; fx2 += 60) g.fillRect(fx2, L.beltY + 34, 2, H);
  }

  function drawBelt(now) {
    var y = L.beltY;
    g.fillStyle = '#5b4a3f'; g.fillRect(0, y, W, 26);
    g.fillStyle = '#3e322b'; g.fillRect(0, y + 26, W, 10);
    // The belt jumps forward a little on each bump.
    var step = 0;
    if (play && play.phase === 'run') {
      var t = songTime() / play.spb;
      if (t > 0) step = Math.floor(t) * 14 + Math.min(1, (t % 1) * 5) * 14;
    } else step = (now - idleT0) * 30;
    beltOffset = step;
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3;
    for (var x = -(beltOffset % 28); x < W; x += 28) {
      g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + 8, y + 22); g.stroke();
    }
    g.fillStyle = '#2c241f';
    for (var rx = 18; rx < W; rx += 46) { g.beginPath(); g.arc(rx, y + 31, 6, 0, Math.PI * 2); g.fill(); }
    // Legs.
    g.fillStyle = '#8f7766';
    g.fillRect(24, y + 36, 10, H); g.fillRect(W - 34, y + 36, 10, H);
  }

  function drawBox(now) {
    var bp = boxPos();
    var x = bp.x, y = bp.y, w = L.bw, h = L.bh;
    // Shadow.
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.fillRect(x + 6, L.beltY - 4, w - 6, 6);
    // Cardboard.
    roundRect(x, y, w, h, 8);
    g.fillStyle = '#cf9e66'; g.fill();
    g.lineWidth = 3; g.strokeStyle = '#a87644'; g.stroke();
    // Inside of the box.
    g.fillStyle = '#b58350';
    g.fillRect(x + L.pad * 0.5, y + L.pad * 0.5, w - L.pad, h - L.pad);

    var p = play ? play.parcel : null;
    // The fragile thing inside, under the wrap.
    if (p) drawItem(x + w / 2, y + h / 2, p);

    // Bubble wrap sheet.
    g.fillStyle = 'rgba(225, 243, 255, .42)';
    g.fillRect(x + L.pad * 0.6, y + L.pad * 0.6, w - L.pad * 1.2, h - L.pad * 1.2);

    var t = play ? songTime() : 0;
    for (var c = 0; c < PP.CELLS; c++) {
      var cc = cellCenter(c, bp);
      var note = null;
      if (p) for (var i = 0; i < p.notes.length; i++) if (p.notes[i].cell === c) note = p.notes[i];
      drawBubble(cc.x, cc.y, note, t, now, c);
    }
    // Packing tape and a FRAGILE sticker on the side.
    g.fillStyle = 'rgba(214, 178, 110, .55)';
    g.fillRect(x + w / 2 - 12, y - 2, 24, L.pad * 0.6 + 2);
    g.fillRect(x + w / 2 - 12, y + h - L.pad * 0.6, 24, L.pad * 0.6 + 2);

    // Delivery stamp.
    if (play && play.phase === 'out' && play.result) {
      var age = now - play.outAt;
      var s = Math.min(1, age / 0.15);
      var sc = 1.6 - 0.6 * s;
      g.save();
      g.translate(x + w / 2, y + h / 2);
      g.rotate(-0.18);
      g.scale(sc, sc);
      g.globalAlpha = s;
      var ok = play.result.intact;
      var txt = ok ? 'DELIVERED' : 'OOPS';
      g.font = 'bold ' + Math.round(L.cell * 0.36) + 'px Trebuchet MS, sans-serif';
      var tw = g.measureText(txt).width + 30;
      g.lineWidth = 5; g.strokeStyle = ok ? '#2e8b57' : '#c0392b';
      roundRect(-tw / 2, -L.cell * 0.45, tw, L.cell * 0.9, 10); g.stroke();
      g.fillStyle = ok ? '#2e8b57' : '#c0392b';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(txt, 0, -L.cell * 0.1);
      g.font = 'bold ' + Math.round(L.cell * 0.24) + 'px Trebuchet MS, sans-serif';
      g.fillText(starText(play.result.stars), 0, L.cell * 0.24);
      g.restore();
    }
  }

  function drawItem(cx, cy, p) {
    var size = L.cell * 1.7;
    g.save();
    g.globalAlpha = p.broken ? 0.55 : 0.9;
    g.font = Math.round(size) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(p.item.icon, cx, cy);
    g.restore();
    // Cracks for each lost heart.
    var lost = (PP.BASE_HEARTS + (run.perks.doubleWrap ? 1 : 0)) - p.hearts;
    g.strokeStyle = 'rgba(60, 30, 20, .85)'; g.lineWidth = 2.5; g.lineCap = 'round';
    var r = PP.rng(p.item.id.length * 97 + 3);
    for (var k = 0; k < lost; k++) {
      g.beginPath();
      var x = cx + (r() - 0.5) * size * 0.5, y = cy + (r() - 0.5) * size * 0.5;
      g.moveTo(x, y);
      for (var s = 0; s < 4; s++) { x += (r() - 0.5) * size * 0.35; y += (r() - 0.3) * size * 0.2; g.lineTo(x, y); }
      g.stroke();
    }
  }

  function drawBubble(x, y, note, t, now, cell) {
    var r = L.r;
    var sq = squishes[cell] && now - squishes[cell] < 0.15 ? 0.88 : 1;
    if (note && note.grade && note.grade !== 'miss') {
      // Popped: a flat, crinkled circle.
      g.fillStyle = 'rgba(205, 230, 248, .5)';
      g.beginPath(); g.arc(x, y, r * 0.85, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(150, 190, 220, .7)'; g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x - r * 0.5, y - r * 0.1); g.lineTo(x - r * 0.1, y + r * 0.2); g.lineTo(x + r * 0.2, y - r * 0.2); g.lineTo(x + r * 0.5, y + r * 0.1);
      g.stroke();
      return;
    }
    var glow = 0, lead = play ? 2 * play.spb : 1;
    if (note && !note.grade && play) {
      var dtn = note.beat * play.spb - t;
      if (dtn < lead) glow = Math.min(1, 1 - dtn / lead);
      if (dtn < 0) glow = 1;
    }
    var missed = note && note.grade === 'miss';
    var rr = r * sq * (1 + glow * 0.08);
    var grad = g.createRadialGradient(x - rr * 0.3, y - rr * 0.35, rr * 0.1, x, y, rr);
    if (missed) {
      grad.addColorStop(0, 'rgba(255,255,255,.7)'); grad.addColorStop(1, 'rgba(170, 160, 160, .55)');
    } else if (glow > 0) {
      var hot = note.golden ? [255, 207, 63] : [255, 143, 191];
      grad.addColorStop(0, '#fff');
      grad.addColorStop(0.35, 'rgba(' + hot.join(',') + ',' + (0.35 + glow * 0.5) + ')');
      grad.addColorStop(1, 'rgba(' + hot.join(',') + ',' + (0.5 + glow * 0.5) + ')');
    } else if (note && note.golden) {
      grad.addColorStop(0, '#fff'); grad.addColorStop(1, 'rgba(240, 200, 90, .65)');
    } else {
      grad.addColorStop(0, 'rgba(255,255,255,.75)'); grad.addColorStop(0.4, 'rgba(215, 238, 255, .35)'); grad.addColorStop(1, 'rgba(150, 200, 235, .55)');
    }
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill();
    g.strokeStyle = missed ? 'rgba(120,100,100,.5)' : 'rgba(120, 170, 210, .6)'; g.lineWidth = 1.5; g.stroke();
    // Shine.
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.beginPath(); g.ellipse(x - rr * 0.32, y - rr * 0.38, rr * 0.22, rr * 0.13, -0.6, 0, Math.PI * 2); g.fill();
    if (missed) {
      g.strokeStyle = 'rgba(160, 60, 50, .6)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x - r * 0.3, y - r * 0.3); g.lineTo(x + r * 0.3, y + r * 0.3);
      g.moveTo(x + r * 0.3, y - r * 0.3); g.lineTo(x - r * 0.3, y + r * 0.3); g.stroke();
    }
    // Approach ring: closes onto the bubble right on the bump.
    if (glow > 0 && note && !note.grade) {
      var dt2 = note.beat * play.spb - t;
      var k = Math.max(0, dt2 / lead);
      var ringR = r * (1 + k * 1.4);
      g.strokeStyle = note.golden ? 'rgba(220, 160, 20,' + (0.4 + glow * 0.6) + ')' : 'rgba(212, 72, 127,' + (0.4 + glow * 0.6) + ')';
      g.lineWidth = 3 + glow * 2;
      g.beginPath(); g.arc(x, y, ringR, 0, Math.PI * 2); g.stroke();
    }
  }

  function drawFx(now) {
    fx = fx.filter(function (f) { return now - f.t < f.life; });
    fx.forEach(function (f) {
      var a = (now - f.t) / f.life;
      g.globalAlpha = 1 - a;
      if (f.kind === 'text') {
        g.font = 'bold 18px Trebuchet MS, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 4; g.strokeStyle = '#fff';
        var yy = f.y - a * 40;
        g.strokeText(f.s, f.x, yy); g.fillStyle = f.col; g.fillText(f.s, f.x, yy);
      } else if (f.kind === 'dot') {
        var tt = now - f.t;
        g.fillStyle = f.col;
        g.beginPath(); g.arc(f.x + f.vx * tt, f.y + f.vy * tt + 200 * tt * tt, 3.5, 0, Math.PI * 2); g.fill();
      } else if (f.kind === 'ring') {
        g.strokeStyle = f.col; g.lineWidth = 3;
        g.beginPath(); g.arc(f.x, f.y, L.r * (1 + a * 0.8), 0, Math.PI * 2); g.stroke();
      }
      g.globalAlpha = 1;
    });
  }

  function roundRect(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  function starText(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }

  function frame() {
    var now = A.now();
    tick();
    if (play && play.shake > 0) play.shake = Math.max(0, play.shake - 0.06);
    drawRoom(now);
    drawBelt(now);
    if (play || !$('title').classList.contains('hidden')) drawBox(now);
    drawFx(now);
    if (play && play.phase === 'run') updateCombo();
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------ HUD

  function updateHud() {
    if (!run.shift) return;
    var sh = run.shift;
    $('hDay').textContent = sh.day;
    $('hParcel').textContent = Math.min(sh.index + 1, sh.parcels.length) + '/' + sh.parcels.length;
    var live = play && play.phase === 'run' ? play.parcel.score : 0;
    $('hScore').textContent = (sh.score + live).toLocaleString('en');
    var p = play ? play.parcel : null;
    if (p) {
      $('lItem').innerHTML = '<b>FRAGILE</b> ' + p.item.name;
      var max = PP.BASE_HEARTS + (run.perks.doubleWrap ? 1 : 0);
      var s = '';
      for (var i = 0; i < max; i++) s += i < p.hearts ? '❤️' : '🩶';
      $('lHearts').textContent = p.broken ? '💥' : s;
    }
  }

  var lastCombo = -1;
  function updateCombo() {
    var c = play.parcel.combo;
    if (c === lastCombo) return;
    lastCombo = c;
    var m = PP.comboMult(c, run.perks);
    $('combo').textContent = c >= 3 ? c + ' in a row' + (m > 1 ? '  ×' + m : '') : '';
  }

  // ------------------------------------------------------------ screens

  function showScreen(id) {
    ['title', 'summary', 'paused'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
  }

  function refreshTitle() {
    $('startBtn').textContent = 'Start day ' + run.day + (run.day > PP.LAST_STORY_DAY ? ' (endless)' : '');
    $('resetBtn').classList.toggle('hidden', run.day === 1 && run.stamps === 0);
    $('bestLine').textContent = run.best ? 'Best day score: ' + run.best.toLocaleString('en') + (run.bestDay > 1 ? '  ·  Reached day ' + run.bestDay : '') : '';
  }

  var lastSum = null;
  function endShift() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var day = run.shift.day;
    lastSum = PP.endShift(run);
    save();
    $('hud').classList.add('hidden');
    var won = !dailyKey && lastSum.passed && day === PP.LAST_STORY_DAY;
    $('sumTitle').textContent = won ? 'You ran the whole week!' : lastSum.passed ? 'Day ' + day + ' cleared!' : 'Busy day!';
    $('sumParcels').innerHTML = lastSum.results.map(function (r, i) {
      return '<div class="pc' + (r.intact ? '' : ' broken') + '">' + (r.intact ? r.item.icon : '💥') + '<div class="st">' + starText(r.stars) + '</div></div>';
    }).join('');
    var line = lastSum.intact + ' of 5 arrived in one piece. Score ' + lastSum.score.toLocaleString('en') + '. +' + lastSum.stamps + ' stamps' + (lastSum.bonus ? ' (incl. ' + lastSum.bonus + ' day bonus)' : '') + '.';
    if (!lastSum.passed) line += ' You need 3 whole parcels to clear the day, so let’s run it again. Your stamps are kept.';
    if (won) line += ' From here on every day is endless mode, a little busier each time.';
    $('sumLine').textContent = line;
    $('nextBtn').textContent = lastSum.passed ? 'Start day ' + run.day : 'Try day ' + run.day + ' again';
    $('tabs').classList.toggle('hidden', !!dailyKey);
    $('dailyBox').innerHTML = '';
    if (dailyKey) {
      $('sumTitle').textContent = 'Daily route done!';
      $('sumLine').textContent = lastSum.intact + ' of 5 arrived in one piece. Score ' + lastSum.score.toLocaleString('en') + '.';
      DailyRun.finish('poppost', dailyKey, lastSum.score, $('dailyBox'));
      $('nextBtn').textContent = 'Back to the post office';
    }
    setTab(dailyKey ? 'none' : 'shop');
    renderShop();
    buildSheet();
    showScreen('summary');
    if (lastSum.passed) A.fanfare();
  }

  function renderShop() {
    $('sStamps').textContent = run.stamps;
    $('shopItems').innerHTML = '';
    PP.PERKS.forEach(function (pk) {
      var owned = !!run.perks[pk.id];
      var div = document.createElement('div');
      div.className = 'perk' + (owned ? ' owned' : '');
      div.innerHTML = '<div class="t"><b>' + pk.name + '</b>' + pk.desc + '</div>';
      var b = document.createElement('button');
      b.textContent = owned ? 'Owned' : pk.cost + ' stamps';
      b.disabled = owned || !PP.canBuy(run, pk.id);
      b.addEventListener('click', function () {
        if (PP.buy(run, pk.id)) { A.coin(); save(); renderShop(); }
      });
      div.appendChild(b);
      $('shopItems').appendChild(div);
    });
  }

  var sheetBonusGiven = false;
  function buildSheet() {
    sheetBonusGiven = false;
    var s = $('sheet');
    s.innerHTML = '';
    for (var i = 0; i < 36; i++) {
      var b = document.createElement('button');
      b.className = 'bub';
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        A.unlock();
        if (this.classList.contains('popped')) { A.squish(); return; }
        this.classList.add('popped');
        A.freePop();
        if (navigator.vibrate) navigator.vibrate(8);
        if (!s.querySelector('.bub:not(.popped)')) {
          if (!sheetBonusGiven) { sheetBonusGiven = true; run.stamps++; save(); A.coin(); renderShop(); }
          setTimeout(buildSheet2, 600);
        }
      });
      s.appendChild(b);
    }
  }
  function buildSheet2() {
    // A fresh sheet, but the bonus is once per break.
    var given = sheetBonusGiven;
    buildSheet();
    sheetBonusGiven = given;
  }

  function setTab(name) {
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('on', t.dataset.tab === name); });
    $('shopPane').classList.toggle('hidden', name !== 'shop');
    $('breakPane').classList.toggle('hidden', name !== 'break');
  }
  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () { setTab(t.dataset.tab); });
  });

  // ------------------------------------------------------------ pause

  var paused = false;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && play && play.phase === 'run') {
      paused = true;
      $('hud').classList.add('hidden');
      showScreen('paused');
    }
  });
  $('resumeBtn').addEventListener('click', function () {
    A.unlock();
    // Start this parcel over from the top with a fresh sheet.
    var sh = run.shift, p = sh.parcels[sh.index];
    sh.parcels[sh.index] = PP.newParcel(p.item, p.notes.map(function (n) { return { beat: n.beat, cell: n.cell, golden: n.golden }; }), run.perks);
    paused = false;
    showScreen(null);
    $('hud').classList.remove('hidden');
    startParcel(0.5);
  });

  // ------------------------------------------------------------ buttons

  $('startBtn').addEventListener('click', function () { A.unlock(); startShift(); });
  $('nextBtn').addEventListener('click', function () {
    A.unlock();
    if (!dailyKey) return startShift();
    run = mainRun; dailyKey = null; mainRun = null;
    refreshTitle(); showScreen('title');
  });
  // Daily route: one seeded day-3 shift with no perks, the same for everyone.
  var dailyKey = null, mainRun = null;
  DailyRun.mount({ game: 'poppost', title: 'Pop Post', url: 'kallejandersson.github.io/poppost/',
    after: $('resetBtn'), btnClass: 'big', label: 'Daily route', onPlay: function (seed, key) {
      A.unlock();
      mainRun = run; dailyKey = key;
      run = PP.newRun(seed); run.day = 3;
      startShift();
    } });
  $('resetBtn').addEventListener('click', function () {
    var best = run.best, bestDay = run.bestDay;
    run = PP.newRun((Math.random() * 1e9) >>> 0);
    run.best = best; run.bestDay = bestDay;
    save(); refreshTitle();
  });
  function syncMute() { $('muteBtn').innerHTML = A.isMuted() ? '&#128263;' : '&#9834;'; }
  $('muteBtn').addEventListener('click', function () { A.toggleMute(); syncMute(); });
  syncMute();

  refreshTitle();
  requestAnimationFrame(frame);

  // Hook for automated tests and screenshots.
  window.__pp = { run: function () { return run; }, play: function () { return play; }, tapCell: function (c) { tapCell(c); } };
})();
