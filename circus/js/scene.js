/*
 * Bread & Circuses: the Circus Maximus, seen from above.
 * Sand track around the spina, seven bronze dolphins counting the laps,
 * four chariots running counter-clockwise, as in Rome.
 */
(function (root) {
  'use strict';

  var W = 760, H = 420;
  var CX = W / 2, CY = 224;
  var A = 220;                 // half length of the straights
  var LANE0 = 70, LANE_GAP = 17;
  var R_IN = 56, R_OUT = 136;  // sand from R_IN to R_OUT around the spina

  var canvas, ctx, bg, F;
  var race = null;             // { order, start, dur, wobble[], patron }
  var waiting = true;
  var petals = [];
  var dust = [];
  var lastNow = 0;

  function laneR(i) { return LANE0 + LANE_GAP * i; }

  // Point and heading on lane radius r at lap fraction f (0..1).
  function pathAt(f, r) {
    var straight = 2 * A, arc = Math.PI * r, L = 2 * straight + 2 * arc;
    var d = (((f % 1) + 1) % 1 * L + A + 40) % L; // lap starts and ends at the chalk line
    var th;
    if (d < straight) return { x: CX - A + d, y: CY + r, h: 0 };
    d -= straight;
    if (d < arc) { th = Math.PI / 2 - d / r; return { x: CX + A + r * Math.cos(th), y: CY + r * Math.sin(th), h: th - Math.PI / 2 }; }
    d -= arc;
    if (d < straight) return { x: CX + A - d, y: CY - r, h: Math.PI };
    d -= straight;
    th = -Math.PI / 2 - d / r;
    return { x: CX - A + r * Math.cos(th), y: CY + r * Math.sin(th), h: th - Math.PI / 2 };
  }

  function stadium(c, r) {
    c.beginPath();
    c.moveTo(CX - A, CY + r);
    c.lineTo(CX + A, CY + r);
    c.arc(CX + A, CY, r, Math.PI / 2, -Math.PI / 2, true);
    c.lineTo(CX - A, CY - r);
    c.arc(CX - A, CY, r, -Math.PI / 2, Math.PI / 2, true);
    c.closePath();
  }

  function seeded(seed) {
    var s = seed | 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawBackground(patron) {
    bg = document.createElement('canvas');
    bg.width = W; bg.height = H;
    var c = bg.getContext('2d');
    // Stone stands.
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#b99a77'); g.addColorStop(1, '#9c7d5d');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // Tiers.
    for (var t = 0; t < 5; t++) {
      stadium(c, R_OUT + 14 + t * 16);
      c.strokeStyle = t % 2 ? 'rgba(80,55,35,0.25)' : 'rgba(255,240,215,0.18)';
      c.lineWidth = 2; c.stroke();
    }
    // Crowd: little heads in faction colours, mostly cloaks of wool and linen.
    var rnd = seeded(1234);
    var cloth = ['#e9dcc3', '#c9a27a', '#8a6a4f', '#d7c09a', '#a8805c'];
    for (var i = 0; i < 1400; i++) {
      var f = rnd(), r = R_OUT + 16 + rnd() * 74;
      var p = pathAt(f, r);
      if (p.x < 8 || p.x > W - 8 || p.y < 8 || p.y > H - 8) continue;
      var col = rnd() < 0.22 ? F[Math.floor(rnd() * 4)].color : cloth[Math.floor(rnd() * cloth.length)];
      if (rnd() < 0.06) col = F[patron].color;
      c.fillStyle = col;
      c.beginPath(); c.arc(p.x + (rnd() - 0.5) * 6, p.y + (rnd() - 0.5) * 6, 2.6, 0, Math.PI * 2); c.fill();
    }
    // Imperial box on the top straight.
    c.fillStyle = '#7a2f22'; c.fillRect(CX - 34, CY - R_OUT - 34, 68, 22);
    c.fillStyle = '#e8c35a'; c.fillRect(CX - 30, CY - R_OUT - 30, 60, 3);
    c.fillStyle = '#f4ead3'; c.font = 'bold 10px Georgia'; c.textAlign = 'center';
    c.fillText('PVLVINAR', CX, CY - R_OUT - 16);
    // Starting gates (carceres) at the left end.
    c.fillStyle = '#e7dcc6';
    for (var k = 0; k < 6; k++) c.fillRect(CX - A - R_OUT - 22, CY - 60 + k * 21, 14, 17);
    // Sand.
    stadium(c, R_OUT);
    var sg = c.createRadialGradient(CX, CY, 40, CX, CY, 360);
    sg.addColorStop(0, '#ecd29d'); sg.addColorStop(1, '#d9b778');
    c.fillStyle = sg; c.fill();
    c.strokeStyle = '#f6ecd7'; c.lineWidth = 3; c.stroke();
    // Rake marks.
    c.strokeStyle = 'rgba(150,110,60,0.13)'; c.lineWidth = 1;
    for (var lane = 0; lane < 4; lane++) { stadium(c, laneR(lane) + 7); c.stroke(); }
    // The spina: a long island with statues, the obelisk and the lap counters.
    c.fillStyle = '#8a9a83';
    roundRect(c, CX - A - 8, CY - 13, 2 * A + 16, 26, 10); c.fill();
    c.fillStyle = '#6f8f9e';
    roundRect(c, CX - A + 6, CY - 7, 2 * A - 12, 14, 6); c.fill(); // water channel
    c.fillStyle = 'rgba(255,255,255,0.35)';
    for (var w = 0; w < 18; w++) c.fillRect(CX - A + 16 + w * 24, CY - 2 + (w % 2) * 3, 9, 1.5);
    // Turning posts (metae): three cones at each end.
    [-1, 1].forEach(function (side) {
      var mx = CX + side * (A + 4);
      c.fillStyle = '#d6a84a';
      for (var m = -1; m <= 1; m++) {
        c.beginPath(); c.arc(mx, CY + m * 7, 5, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = '#8c6a26'; c.lineWidth = 1; c.stroke();
    });
    // Obelisk (from Egypt, as in the real Circus).
    c.fillStyle = '#c9b58f';
    c.beginPath(); c.moveTo(CX - 6, CY + 10); c.lineTo(CX + 6, CY + 10); c.lineTo(CX + 4, CY - 22); c.lineTo(CX, CY - 28); c.lineTo(CX - 4, CY - 22); c.closePath(); c.fill();
    c.strokeStyle = '#8f7a56'; c.stroke();
    // Finish line: chalk across the bottom straight.
    c.strokeStyle = '#fffaf0'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(CX + 40, CY + R_IN + 4); c.lineTo(CX + 40, CY + R_OUT - 2); c.stroke();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }

  // Bronze dolphins: one tips over for each finished lap.
  function drawDolphins(laps) {
    for (var i = 0; i < 7; i++) {
      var x = CX + 40 + i * 20, y = CY;
      var down = i < laps;
      ctx.save();
      ctx.translate(x, y);
      if (down) ctx.rotate(Math.PI / 2.4);
      ctx.fillStyle = down ? '#7a5a2a' : '#c9963d';
      ctx.beginPath(); ctx.ellipse(0, -5, 3, 6, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(1, -11); ctx.lineTo(5, -13); ctx.lineTo(2, -9); ctx.fill();
      ctx.restore();
    }
    // Wooden eggs on the other side count too, for symmetry.
    for (i = 0; i < 7; i++) {
      ctx.fillStyle = i < laps ? '#6b4f31' : '#e9dcc0';
      ctx.beginPath(); ctx.ellipse(CX - 40 - i * 20, CY, 3.2, 4.4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawChariot(p, col, dark, mine, t) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.h);
    ctx.scale(1.35, 1.35);
    // Four horses abreast (a quadriga), with legs that blur when running.
    var gallop = Math.sin(t * 0.03) * 1.2;
    for (var k = 0; k < 4; k++) {
      var hy = -6 + k * 4;
      ctx.fillStyle = k % 2 ? '#6b4a33' : '#80583b';
      ctx.beginPath(); ctx.ellipse(12 + (k % 2 ? gallop : -gallop), hy, 6.5, 1.9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(18.5 + (k % 2 ? gallop : -gallop), hy, 2.3, 1.4, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Reins.
    ctx.strokeStyle = 'rgba(60,40,25,0.7)'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(10, -5); ctx.moveTo(1, 0); ctx.lineTo(10, 5); ctx.stroke();
    // Car and driver in the faction colour.
    ctx.fillStyle = dark;
    roundRect(ctx, -6, -5, 8, 10, 2.5); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(-1, 0, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
    if (mine) {
      ctx.strokeStyle = 'rgba(255,240,170,0.95)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 18, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // Lap progress (0..LAPS) for the chariot that finishes in place `rank`.
  function progressOf(i, rank, tMs) {
    var dur = race.dur;
    var T = dur * (0.86 + 0.045 * rank);
    var u = tMs / T;
    var laps = race.laps;
    if (u >= 1) return laps + Math.min(0.12, (tMs - T) / dur * 0.6);
    // Ease in at the start, swing places mid-race, exact finish order at the end.
    var ease = u < 0.08 ? (u * u) / 0.16 : u - 0.04;
    ease = ease / 0.96;
    return laps * ease + race.wobble[i] * Math.sin(Math.PI * u) * (1 - u * 0.3);
  }

  function frame(now) {
    var dt = Math.min(64, now - (lastNow || now));
    lastNow = now;
    ctx.drawImage(bg, 0, 0);
    var leadLaps = 0;
    var pos = [];
    for (var i = 0; i < 4; i++) {
      var u;
      if (race) {
        var rank = race.order.indexOf(i);
        var t = Math.max(0, now - race.start);
        u = progressOf(i, rank, t);
        leadLaps = Math.max(leadLaps, Math.min(race.laps, Math.floor(u)));
      } else {
        u = -0.015 * i;  // lined up at the gates
      }
      var p = pathAt(u, laneR(i));
      pos.push({ i: i, p: p, u: u });
      if (race && u > 0 && u < race.laps + 0.05 && Math.random() < 0.5) {
        dust.push({ x: p.x - Math.cos(p.h) * 8, y: p.y - Math.sin(p.h) * 8, a: 0.5, r: 2 + Math.random() * 3 });
      }
    }
    // Dust.
    for (i = dust.length - 1; i >= 0; i--) {
      var d = dust[i];
      d.a -= dt / 900; d.r += dt / 80;
      if (d.a <= 0) { dust.splice(i, 1); continue; }
      ctx.fillStyle = 'rgba(214,186,140,' + d.a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
    drawDolphins(race ? leadLaps : 0);
    pos.sort(function (a, b) { return a.p.y - b.p.y; });
    pos.forEach(function (q) {
      drawChariot(q.p, F[q.i].color, F[q.i].dark, race ? q.i === race.patron : q.i === waitingPatron, now);
    });
    // Rose petals for the winner.
    for (i = petals.length - 1; i >= 0; i--) {
      var pt = petals[i];
      pt.x += pt.vx * dt / 16; pt.y += pt.vy * dt / 16; pt.vy += 0.02 * dt / 16; pt.r += pt.vr;
      if (pt.y > H + 10) { petals.splice(i, 1); continue; }
      ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.r);
      ctx.fillStyle = pt.c; ctx.beginPath(); ctx.ellipse(0, 0, 4, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    root.requestAnimationFrame(frame);
  }

  var waitingPatron = 2;

  root.Scene = {
    init: function (el, factions, patron) {
      canvas = el; ctx = canvas.getContext('2d'); F = factions; waitingPatron = patron;
      drawBackground(patron);
      root.requestAnimationFrame(frame);
    },
    setPatron: function (patron) { waitingPatron = patron; drawBackground(patron); },
    // Start the race animation now. remainingMs lets a reload join a race already running.
    startRace: function (order, patron, seed, durMs, elapsedMs) {
      var rnd = seeded(seed || 1);
      var wob = [0, 0, 0, 0].map(function () { return (rnd() - 0.5) * 0.7; });
      race = { order: order, patron: patron, start: performance.now() - (elapsedMs || 0), dur: durMs, wobble: wob, laps: 7 };
    },
    endRace: function () { race = null; dust.length = 0; },
    cheer: function (factionIndex) {
      var cols = [F[factionIndex].color, '#e05a6a', '#f2b8c6', '#f6e07a'];
      for (var i = 0; i < 70; i++) {
        petals.push({ x: Math.random() * W, y: -10 - Math.random() * 120, vx: (Math.random() - 0.5) * 1.2,
          vy: 0.8 + Math.random() * 1.4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2, c: cols[i % cols.length] });
      }
    },
    pathAt: pathAt
  };
})(this);
