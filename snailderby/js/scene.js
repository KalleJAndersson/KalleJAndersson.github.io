/*
 * The canvas track: five mossy lanes, the weather, the crowd of beetles and
 * the snails themselves. Draws from the rules state, never changes it.
 */
(function (root) {
  'use strict';

  var W = 720, H = 400;
  var LANE_TOP = 104, LANE_H = 56;
  var START_X = 78, FINISH_X = 648;

  // Sky and grass per meet, from bright morning to the moonlit derby.
  var LOOKS = [
    { sky: ['#bfe3f5', '#e9f6e4'], hill: '#9fcf86', grass: '#8fc46f', soil: '#c9a77a' },
    { sky: ['#b5ddf2', '#f1f3dc'], hill: '#93c47a', grass: '#86bd66', soil: '#c49f70' },
    { sky: ['#a9d5ee', '#f4efd2'], hill: '#87bb6d', grass: '#7fb560', soil: '#bf986a' },
    { sky: ['#f6d7a6', '#fbeed4'], hill: '#93b866', grass: '#86b25d', soil: '#c79c6a' },
    { sky: ['#c2e2f0', '#fff6cf'], hill: '#a3c96a', grass: '#93be5f', soil: '#caa16e' },
    { sky: ['#9fcde8', '#dff0e6'], hill: '#78b27e', grass: '#6fab6c', soil: '#b99568' },
    { sky: ['#3b2f5c', '#e39a5d'], hill: '#5e6e48', grass: '#5d7a45', soil: '#8a6a4a', night: true },
    { sky: ['#0d1633', '#2b3a6b'], hill: '#24384a', grass: '#2f4d3b', soil: '#5a4a3e', night: true }
  ];

  var canvas, ctx, flowers = [], drops = [], flies = [];

  function init(el) {
    canvas = el;
    ctx = canvas.getContext('2d');
    var r = mulberry(42);
    for (var i = 0; i < 40; i++) flowers.push({ x: r() * W, y: LANE_TOP - 10 + r() * 8, c: r(), s: 0.6 + r() * 0.6 });
    for (i = 0; i < 70; i++) drops.push({ x: r() * W, y: r() * H, v: 260 + r() * 160 });
    for (i = 0; i < 18; i++) flies.push({ x: r() * W, y: 20 + r() * 360, p: r() * 6.28 });
  }

  function mulberry(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // Where a runner is along the track, 0 = start line, 1 = finish line.
  function progress(race, i) {
    if (race.phase === 'paddock' || !race.order) return 0;
    var rank = race.order.indexOf(i);
    var elapsed = race.phase === 'racing' ? race.dur - race.t : race.dur + 10;
    var finishAt = race.dur * (0.8 + 0.045 * rank);
    var u = Math.min(1, elapsed / finishAt);
    var wob = race.wobble ? race.wobble[i] : 0;
    var p = u + 0.04 * Math.sin(Math.PI * u) * Math.sin(wob + u * 9);
    // the losers stop a little short of the line once the winner is in
    if (race.phase === 'done') p = Math.min(1, 1 - rank * 0.018);
    return Math.max(0, Math.min(1, p));
  }

  function laneY(i) { return LANE_TOP + i * LANE_H + LANE_H / 2; }

  function drawSnail(x, y, hue, pattern, time, moving, own) {
    var bob = Math.sin(time * (moving ? 9 : 3) + hue) * (moving ? 1.6 : 0.8);
    ctx.save();
    ctx.translate(x, y + 8);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.ellipse(-6, 10, 32, 5, 0, 0, Math.PI * 2); ctx.fill();
    // body
    var stretch = moving ? 1 + 0.08 * Math.sin(time * 9 + hue) : 1;
    ctx.fillStyle = '#e8d3a6';
    ctx.strokeStyle = '#b89a66';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-34 * stretch, 9);
    ctx.quadraticCurveTo(-10, 12, 14, 9);
    ctx.quadraticCurveTo(24, 6, 22, -6 + bob);
    ctx.quadraticCurveTo(18, -14 + bob, 10, -6);
    ctx.lineTo(-30 * stretch, 3);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // eye stalks
    ctx.strokeStyle = '#c9ad78'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(17, -10 + bob); ctx.lineTo(23, -24 + bob); ctx.moveTo(14, -9 + bob); ctx.lineTo(15, -23 + bob); ctx.stroke();
    ctx.fillStyle = '#3a2b1d';
    ctx.beginPath(); ctx.arc(23, -25 + bob, 2.6, 0, 7); ctx.arc(15, -24 + bob, 2.6, 0, 7); ctx.fill();
    // smile
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(19, -5 + bob, 3, 0.2, 2.2); ctx.stroke();
    // shell
    var sx = -10, sy = -8, r = 17;
    var g = ctx.createRadialGradient(sx - 5, sy - 6, 2, sx, sy, r);
    g.addColorStop(0, 'hsl(' + hue + ',70%,78%)');
    g.addColorStop(1, 'hsl(' + hue + ',55%,45%)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'hsl(' + hue + ',45%,30%)'; ctx.lineWidth = 2;
    ctx.stroke();
    // spiral
    ctx.beginPath();
    for (var a = 0; a < 4.2 * Math.PI; a += 0.2) {
      var rr = r * 0.85 * (1 - a / (4.6 * Math.PI));
      var px = sx + Math.cos(a) * rr, py = sy + Math.sin(a) * rr;
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    if (pattern === 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      [[-6, -2], [4, -2], [-4, 6], [6, 7]].forEach(function (d) { ctx.beginPath(); ctx.arc(sx + d[0], sy + d[1], 2.2, 0, 7); ctx.fill(); });
    } else if (pattern === 2) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx, sy, r - 3, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
    }
    if (own) {
      // a tiny rosette ribbon: this one is yours
      ctx.fillStyle = '#e04f5f';
      ctx.beginPath(); ctx.arc(sx + 10, sy - 13, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd86b';
      ctx.beginPath(); ctx.arc(sx + 10, sy - 13, 2.2, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  function drawBackground(look, race, time) {
    var g = ctx.createLinearGradient(0, 0, 0, LANE_TOP);
    g.addColorStop(0, look.sky[0]); g.addColorStop(1, look.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, LANE_TOP);
    // sun or moon
    if (look.night) {
      ctx.fillStyle = '#fff6d0';
      ctx.shadowColor = '#fff2b0'; ctx.shadowBlur = 25;
      ctx.beginPath(); ctx.arc(600, 34, 18, 0, 7); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (var i = 0; i < 30; i++) ctx.fillRect((i * 97) % W, (i * 37) % 70, 1.5, 1.5);
    } else if (race.track !== 'wet') {
      ctx.fillStyle = race.track === 'dry' ? '#ffe27a' : '#fff1b8';
      ctx.beginPath(); ctx.arc(610, 34, 20, 0, 7); ctx.fill();
    }
    // clouds
    if (race.track !== 'dry' || look.night) {
      ctx.fillStyle = race.track === 'wet' ? 'rgba(140,150,165,0.85)' : 'rgba(255,255,255,0.85)';
      [[120, 30], [330, 22], [520, 40]].forEach(function (c, k) {
        var cx = (c[0] + time * (6 + k * 2)) % (W + 120) - 60;
        ctx.beginPath(); ctx.arc(cx, c[1], 16, 0, 7); ctx.arc(cx + 18, c[1] - 6, 20, 0, 7); ctx.arc(cx + 38, c[1], 15, 0, 7); ctx.fill();
      });
    }
    // hills
    ctx.fillStyle = look.hill;
    ctx.beginPath(); ctx.moveTo(0, LANE_TOP);
    for (var x = 0; x <= W; x += 20) ctx.lineTo(x, 66 + Math.sin(x / 90) * 10 + Math.sin(x / 37) * 4);
    ctx.lineTo(W, LANE_TOP); ctx.fill();
    // the crowd of beetles and ladybirds on the bank
    for (i = 0; i < 22; i++) {
      var bx = 30 + i * 31, by = 88 + (i % 3) * 3;
      var jump = race.phase === 'racing' ? Math.abs(Math.sin(time * 6 + i)) * 4 : 0;
      ctx.fillStyle = ['#d9453f', '#3d5a80', '#2f6b3f', '#7a4ea0', '#e0a032'][i % 5];
      ctx.beginPath(); ctx.arc(bx, by - jump, 6, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(bx, by - 5 - jump, 3, 0, 7); ctx.fill();
    }
    // flowers on the bank
    flowers.forEach(function (f) {
      ctx.fillStyle = f.c < 0.33 ? '#fff' : f.c < 0.66 ? '#ffd1e0' : '#ffe27a';
      ctx.beginPath(); ctx.arc(f.x, f.y + 6, 3 * f.s, 0, 7); ctx.fill();
    });
    // grass and lanes
    ctx.fillStyle = look.grass;
    ctx.fillRect(0, LANE_TOP, W, H - LANE_TOP);
    for (i = 0; i < 5; i++) {
      var y = LANE_TOP + i * LANE_H;
      ctx.fillStyle = look.soil;
      ctx.globalAlpha = i % 2 ? 0.75 : 0.9;
      ctx.fillRect(0, y + 6, W, LANE_H - 10);
      ctx.globalAlpha = 1;
      if (race.track === 'wet') {
        ctx.fillStyle = 'rgba(120,170,210,0.35)';
        ctx.beginPath(); ctx.ellipse(200 + (i * 137) % 400, y + 30, 40, 6, 0, 0, 7); ctx.fill();
      } else if (race.track === 'damp') {
        ctx.fillStyle = 'rgba(90,70,50,0.15)';
        ctx.beginPath(); ctx.ellipse(160 + (i * 211) % 420, y + 32, 30, 5, 0, 0, 7); ctx.fill();
      }
      // lane pebble with the number
      ctx.fillStyle = '#efe6d2';
      ctx.beginPath(); ctx.ellipse(20, y + LANE_H / 2, 13, 11, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#5b4a33'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), 20, y + LANE_H / 2 + 1);
    }
    // start and finish
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(START_X + 30, LANE_TOP + 4, 3, H - LANE_TOP - 8);
    for (var fy = LANE_TOP + 4; fy < H - 4; fy += 10) {
      ctx.fillStyle = ((fy - LANE_TOP) / 10) % 2 < 1 ? '#fff' : '#3c3c3c';
      ctx.fillRect(FINISH_X + 30, fy, 6, 10);
      ctx.fillStyle = ((fy - LANE_TOP) / 10) % 2 < 1 ? '#3c3c3c' : '#fff';
      ctx.fillRect(FINISH_X + 36, fy, 6, 10);
    }
    // daisy at each end of the finish
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(FINISH_X + 36, LANE_TOP - 2, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffcf3f';
    ctx.beginPath(); ctx.arc(FINISH_X + 36, LANE_TOP - 2, 3, 0, 7); ctx.fill();
  }

  function drawWeather(look, race, time) {
    if (race.track === 'wet') {
      ctx.strokeStyle = look.night ? 'rgba(200,210,255,0.35)' : 'rgba(80,110,160,0.35)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      drops.forEach(function (d) {
        var y = (d.y + time * d.v) % H, x = (d.x + time * 30) % W;
        ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 9);
      });
      ctx.stroke();
    }
    if (look.night) {
      flies.forEach(function (f, k) {
        var x = (f.x + Math.sin(time * 0.6 + f.p) * 30 + W) % W, y = f.y + Math.cos(time * 0.8 + f.p) * 12;
        var a = 0.4 + 0.6 * Math.max(0, Math.sin(time * 2 + k));
        ctx.fillStyle = 'rgba(255,240,140,' + a + ')';
        ctx.shadowColor = '#fff3a0'; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
      });
      ctx.shadowBlur = 0;
    }
  }

  function draw(state, time) {
    if (!ctx) return;
    var race = state.race;
    var look = LOOKS[race.tier] || LOOKS[0];
    ctx.clearRect(0, 0, W, H);
    drawBackground(look, race, time);
    var span = FINISH_X - START_X;
    race.runners.forEach(function (r, i) {
      var p = progress(race, i);
      var x = START_X + p * span, y = laneY(i);
      // slime trail
      if (p > 0) {
        var g = ctx.createLinearGradient(START_X, 0, x, 0);
        g.addColorStop(0, 'rgba(255,255,255,0.05)');
        g.addColorStop(1, 'rgba(255,255,255,0.55)');
        ctx.fillStyle = g;
        ctx.fillRect(START_X - 30, y + 14, x - START_X + 4, 4);
      }
      var moving = race.phase === 'racing' && p < 1;
      drawSnail(x, y, r.hue, r.pattern, time, moving, r.own);
      if (state.bet && state.bet.runner === i) {
        ctx.fillStyle = '#fff8e1'; ctx.strokeStyle = '#d6a520'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x - 44, y - 6, 10, 0, 7); ctx.fill(); ctx.stroke();
        ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🌱', x - 44, y - 5);
      }
    });
    if (race.phase === 'done' && race.order) {
      var w = race.order[0];
      var wy = laneY(w);
      ctx.fillStyle = '#ffd34d'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(FINISH_X - 70, wy - 20, 12, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7a5a00'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('1', FINISH_X - 70, wy - 19);
    }
    drawWeather(look, race, time);
  }

  root.SnailScene = { init: init, draw: draw, progress: progress, LOOKS: LOOKS };
})(this);
