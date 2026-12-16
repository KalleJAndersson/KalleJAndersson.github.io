/*
 * Squeaky Peek: drawing a resident and their room.
 * drawRoom(ctx, look, u, opts) draws the scene behind the glass with the glass's
 * top-left corner at the current origin, 1 glass unit = u pixels (see rules.js).
 * The same function draws the big window and the three small guess cards.
 */
(function (root) {
  'use strict';

  var WALLS = [
    ['#f6e3c8', '#eed3ad'], ['#d8ecdf', '#c3e0cc'], ['#e3e0f5', '#d2cdef'],
    ['#fbe0e2', '#f5cbcf'], ['#dcebf6', '#c6def0']
  ];
  var SKIN = ['#f3c9a8', '#d9a17a', '#a8704a', '#f7d7c0', '#7d5236'];

  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    function c(v) { return Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); }
    return 'rgb(' + c(r) + ',' + c(g) + ',' + c(b) + ')';
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
  function ell(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); }

  // ---------------------------------------------------------------- room bits

  function wallpaper(g, look) {
    var c = WALLS[look.room % WALLS.length];
    g.fillStyle = c[0]; g.fillRect(0, 0, 1, 4 / 3);
    g.fillStyle = c[1];
    if (look.room % 2 === 0) {
      for (var x = 0.04; x < 1; x += 0.12) g.fillRect(x, 0, 0.04, 4 / 3);
    } else {
      for (var y = 0.06; y < 4 / 3; y += 0.12) {
        for (var x2 = (Math.round(y / 0.12) % 2) * 0.06 + 0.03; x2 < 1; x2 += 0.12) { circle(g, x2, y, 0.016); g.fill(); }
      }
    }
    // inside sill
    g.fillStyle = '#c99a6b'; g.fillRect(0, 1.24, 1, 0.1);
    g.fillStyle = '#b5845a'; g.fillRect(0, 1.24, 1, 0.015);
  }

  function wallItem(g, kind) {
    var x = 0.82, y = 0.22;
    g.lineWidth = 0.012;
    if (kind === 'frame') {
      g.fillStyle = '#8a5a2b'; g.fillRect(x - 0.1, y - 0.08, 0.2, 0.16);
      g.fillStyle = '#bfe3f5'; g.fillRect(x - 0.08, y - 0.06, 0.16, 0.12);
      g.fillStyle = '#5c9e5a';
      g.beginPath(); g.moveTo(x - 0.08, y + 0.06); g.lineTo(x - 0.02, y - 0.03); g.lineTo(x + 0.02, y + 0.02);
      g.lineTo(x + 0.05, y - 0.01); g.lineTo(x + 0.08, y + 0.06); g.fill();
      g.fillStyle = '#ffd34d'; circle(g, x + 0.05, y - 0.035, 0.014); g.fill();
    } else if (kind === 'clock') {
      g.fillStyle = '#fff'; g.strokeStyle = '#444'; circle(g, x, y, 0.085); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 0.06); g.moveTo(x, y); g.lineTo(x + 0.045, y + 0.02); g.stroke();
      for (var i = 0; i < 12; i++) {
        var a = i * Math.PI / 6;
        g.fillStyle = '#444'; circle(g, x + Math.cos(a) * 0.068, y + Math.sin(a) * 0.068, 0.006); g.fill();
      }
    } else if (kind === 'pennant') {
      g.fillStyle = '#e4572e';
      g.beginPath(); g.moveTo(x - 0.1, y - 0.07); g.lineTo(x + 0.1, y - 0.02); g.lineTo(x - 0.1, y + 0.05); g.fill();
      g.fillStyle = '#fff'; g.fillRect(x - 0.1, y - 0.075, 0.012, 0.13);
      g.fillStyle = '#ffe08a'; circle(g, x - 0.04, y - 0.01, 0.018); g.fill();
    } else if (kind === 'mirror') {
      g.fillStyle = '#d4af37'; ell(g, x, y, 0.075, 0.1); g.fill();
      g.fillStyle = '#cfe8f2'; ell(g, x, y, 0.06, 0.085); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 0.01;
      g.beginPath(); g.moveTo(x - 0.03, y - 0.03); g.lineTo(x - 0.005, y - 0.06); g.stroke();
    }
  }

  function pet(g, kind, t) {
    var x = 0.17, base = 1.245;
    var bob = Math.sin(t * 2) * 0.004;
    if (kind === 'cat') {
      g.fillStyle = '#f0a04b';
      ell(g, x, base - 0.07, 0.085, 0.075); g.fill();
      circle(g, x + 0.01, base - 0.17 + bob, 0.06); g.fill();
      g.beginPath(); g.moveTo(x - 0.04, base - 0.2 + bob); g.lineTo(x - 0.03, base - 0.27 + bob); g.lineTo(x, base - 0.22 + bob); g.fill();
      g.beginPath(); g.moveTo(x + 0.06, base - 0.2 + bob); g.lineTo(x + 0.05, base - 0.27 + bob); g.lineTo(x + 0.02, base - 0.22 + bob); g.fill();
      g.strokeStyle = '#f0a04b'; g.lineWidth = 0.022; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x + 0.07, base - 0.03); g.quadraticCurveTo(x + 0.13, base - 0.06, x + 0.11, base - 0.14); g.stroke();
      g.fillStyle = '#222'; circle(g, x - 0.012, base - 0.175 + bob, 0.009); g.fill(); circle(g, x + 0.032, base - 0.175 + bob, 0.009); g.fill();
      g.fillStyle = '#e07a8a'; circle(g, x + 0.01, base - 0.155 + bob, 0.007); g.fill();
    } else if (kind === 'dog') {
      g.fillStyle = '#9c6b3f';
      ell(g, x, base - 0.07, 0.09, 0.075); g.fill();
      circle(g, x, base - 0.17 + bob, 0.065); g.fill();
      g.fillStyle = '#6e4626';
      ell(g, x - 0.06, base - 0.16 + bob, 0.022, 0.05, 0.3); g.fill();
      ell(g, x + 0.06, base - 0.16 + bob, 0.022, 0.05, -0.3); g.fill();
      g.fillStyle = '#e8d2b5'; ell(g, x, base - 0.145 + bob, 0.035, 0.025); g.fill();
      g.fillStyle = '#222'; circle(g, x, base - 0.155 + bob, 0.011); g.fill();
      circle(g, x - 0.025, base - 0.185 + bob, 0.009); g.fill(); circle(g, x + 0.025, base - 0.185 + bob, 0.009); g.fill();
    } else if (kind === 'fish') {
      g.fillStyle = 'rgba(170,215,240,.75)'; circle(g, x, base - 0.1, 0.1); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 0.008; circle(g, x, base - 0.1, 0.1); g.stroke();
      g.fillStyle = '#f07c1e';
      var fx = x + Math.sin(t * 1.3) * 0.03;
      ell(g, fx, base - 0.1, 0.035, 0.022); g.fill();
      g.beginPath(); g.moveTo(fx + 0.03, base - 0.1); g.lineTo(fx + 0.06, base - 0.125); g.lineTo(fx + 0.06, base - 0.075); g.fill();
      g.fillStyle = '#222'; circle(g, fx - 0.018, base - 0.105, 0.005); g.fill();
    } else if (kind === 'plant') {
      g.fillStyle = '#c4622d'; g.beginPath(); g.moveTo(x - 0.06, base - 0.09); g.lineTo(x + 0.06, base - 0.09);
      g.lineTo(x + 0.045, base); g.lineTo(x - 0.045, base); g.fill();
      g.fillStyle = '#3f9a4f';
      [-0.9, -0.4, 0, 0.45, 0.9].forEach(function (a, i) {
        ell(g, x + Math.sin(a) * 0.06, base - 0.16 - Math.cos(a) * 0.05 + (i % 2) * 0.02, 0.025, 0.07, a); g.fill();
      });
    } else if (kind === 'parrot') {
      g.fillStyle = '#8a5a2b'; g.fillRect(x - 0.09, base - 0.06, 0.18, 0.014); g.fillRect(x - 0.006, base - 0.06, 0.012, 0.06);
      g.fillStyle = '#3bb54a'; ell(g, x, base - 0.13 + bob, 0.045, 0.07); g.fill();
      circle(g, x + 0.01, base - 0.21 + bob, 0.038); g.fill();
      g.fillStyle = '#e94b3c'; ell(g, x - 0.01, base - 0.09 + bob, 0.03, 0.04, 0.3); g.fill();
      g.fillStyle = '#ffcc33'; g.beginPath(); g.moveTo(x + 0.04, base - 0.215 + bob); g.lineTo(x + 0.07, base - 0.2 + bob); g.lineTo(x + 0.04, base - 0.19 + bob); g.fill();
      g.fillStyle = '#222'; circle(g, x + 0.02, base - 0.22 + bob, 0.007); g.fill();
    }
  }

  // ---------------------------------------------------------------- the resident

  function person(g, look, t, wave) {
    var hx = 0.5, hy = 0.52, hr = 0.13;
    var skin = SKIN[look.skin % SKIN.length];
    var hair = look.hair, shirt = look.shirt;
    var breathe = Math.sin(t * 1.6) * 0.004;

    // body
    g.fillStyle = shirt;
    g.beginPath();
    g.moveTo(0.24, 1.34); g.lineTo(0.26, 0.86);
    g.quadraticCurveTo(0.28, 0.75 + breathe, 0.42, 0.73 + breathe);
    g.lineTo(0.58, 0.73 + breathe);
    g.quadraticCurveTo(0.72, 0.75 + breathe, 0.74, 0.86);
    g.lineTo(0.76, 1.34); g.closePath(); g.fill();
    g.fillStyle = shade(shirt, -0.18);
    g.beginPath(); g.moveTo(0.44, 0.73 + breathe); g.lineTo(0.5, 0.82 + breathe); g.lineTo(0.56, 0.73 + breathe); g.fill();
    // pocket and buttons, same for everyone
    g.fillStyle = shade(shirt, 0.25);
    for (var b = 0; b < 3; b++) { circle(g, 0.5, 0.88 + b * 0.08, 0.011); g.fill(); }
    // neck
    g.fillStyle = shade(skin, -0.1); g.fillRect(0.45, 0.62, 0.1, 0.12);

    // waving arm
    if (wave > 0) {
      var a = Math.sin(t * 9) * 0.35 * wave;
      g.save();
      g.translate(0.7, 0.86);
      g.rotate(-0.5 + a);
      g.fillStyle = shirt; rr(g, -0.04, -0.3 * wave, 0.08, 0.3 * wave, 0.04); g.fill();
      g.fillStyle = skin; circle(g, 0, -0.3 * wave - 0.03, 0.05); g.fill();
      g.restore();
    }

    // hair back (long-ish behind the head)
    g.fillStyle = hair;
    ell(g, hx, hy - 0.01, hr * 1.12, hr * 1.08); g.fill();
    // face
    g.fillStyle = skin; circle(g, hx, hy + 0.01, hr); g.fill();
    // ears
    circle(g, hx - hr, hy + 0.02, 0.025); g.fill(); circle(g, hx + hr, hy + 0.02, 0.025); g.fill();
    // fringe
    g.fillStyle = hair;
    g.beginPath(); g.ellipse(hx, hy - 0.06, hr * 1.02, hr * 0.6, 0, Math.PI, 0); g.fill();
    // side locks so hair colour shows even under a hat
    ell(g, hx - hr * 0.95, hy + 0.0, 0.03, 0.06); g.fill();
    ell(g, hx + hr * 0.95, hy + 0.0, 0.03, 0.06); g.fill();
    // cheeks
    g.fillStyle = 'rgba(240,110,110,.25)'; circle(g, hx - 0.07, hy + 0.06, 0.022); g.fill(); circle(g, hx + 0.07, hy + 0.06, 0.022); g.fill();
    // eyes (blink now and then)
    var blink = (t % 4.3) < 0.12;
    g.fillStyle = '#2a1d18';
    if (blink) { g.fillRect(hx - 0.06, hy + 0.02, 0.03, 0.006); g.fillRect(hx + 0.03, hy + 0.02, 0.03, 0.006); }
    else { circle(g, hx - 0.045, hy + 0.02, 0.012); g.fill(); circle(g, hx + 0.045, hy + 0.02, 0.012); g.fill(); }

    mouth(g, look.mouth, hx, hy, hair, wave);
    glasses(g, look.glasses, hx, hy);
    hat(g, look.hat, hx, hy, hr);
  }

  function mouth(g, kind, hx, hy, hair, wave) {
    var my = hy + 0.095;
    g.lineCap = 'round';
    if (kind === 'beard') {
      g.fillStyle = hair;
      g.beginPath(); g.moveTo(hx - 0.12, hy + 0.04);
      g.quadraticCurveTo(hx - 0.1, hy + 0.2, hx, hy + 0.2);
      g.quadraticCurveTo(hx + 0.1, hy + 0.2, hx + 0.12, hy + 0.04);
      g.quadraticCurveTo(hx, hy + 0.12, hx - 0.12, hy + 0.04); g.fill();
      g.strokeStyle = '#7a3b3b'; g.lineWidth = 0.01;
      g.beginPath(); g.arc(hx, my - 0.01, 0.025, 0.2, Math.PI - 0.2); g.stroke();
    } else if (kind === 'mustache') {
      g.strokeStyle = '#7a3b3b'; g.lineWidth = 0.01;
      g.beginPath(); g.arc(hx, my - 0.005, 0.03, 0.2, Math.PI - 0.2); g.stroke();
      g.fillStyle = hair;
      g.beginPath(); g.ellipse(hx - 0.032, my - 0.012, 0.038, 0.016, 0.25, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(hx + 0.032, my - 0.012, 0.038, 0.016, -0.25, 0, Math.PI * 2); g.fill();
    } else if (kind === 'grin') {
      g.fillStyle = '#7a2b2b';
      g.beginPath(); g.moveTo(hx - 0.045, my - 0.01); g.quadraticCurveTo(hx, my + 0.06, hx + 0.045, my - 0.01); g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.fillRect(hx - 0.035, my - 0.01, 0.07, 0.012);
    } else {
      g.strokeStyle = '#7a3b3b'; g.lineWidth = 0.011;
      g.beginPath(); g.arc(hx, my - 0.015, wave > 0 ? 0.035 : 0.028, 0.25, Math.PI - 0.25); g.stroke();
    }
  }

  function glasses(g, kind, hx, hy) {
    if (kind === 'none') return;
    var ey = hy + 0.02;
    g.lineWidth = 0.009;
    g.strokeStyle = '#222';
    if (kind === 'round') {
      circle(g, hx - 0.045, ey, 0.03); g.stroke(); circle(g, hx + 0.045, ey, 0.03); g.stroke();
    } else if (kind === 'square') {
      g.strokeStyle = '#2d5bd6';
      g.strokeRect(hx - 0.08, ey - 0.025, 0.065, 0.05); g.strokeRect(hx + 0.015, ey - 0.025, 0.065, 0.05);
    } else if (kind === 'shades') {
      g.fillStyle = '#1b1b2a';
      rr(g, hx - 0.085, ey - 0.025, 0.07, 0.045, 0.015); g.fill();
      rr(g, hx + 0.015, ey - 0.025, 0.07, 0.045, 0.015); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(hx - 0.07, ey - 0.015, 0.02, 0.008);
    }
    g.beginPath(); g.moveTo(hx - 0.015, ey); g.lineTo(hx + 0.015, ey); g.stroke();
  }

  function hat(g, kind, hx, hy, hr) {
    var top = hy - hr;
    if (kind === 'beanie') {
      g.fillStyle = '#d94a4a';
      g.beginPath(); g.ellipse(hx, top + 0.06, hr * 1.05, hr * 0.75, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#b53636'; rr(g, hx - hr * 1.08, top + 0.03, hr * 2.16, 0.045, 0.02); g.fill();
      g.fillStyle = '#fff'; circle(g, hx, top - 0.045, 0.03); g.fill();
    } else if (kind === 'tophat') {
      g.fillStyle = '#26232e';
      g.fillRect(hx - 0.085, top - 0.11, 0.17, 0.15);
      rr(g, hx - 0.15, top + 0.02, 0.3, 0.03, 0.015); g.fill();
      g.fillStyle = '#b8323a'; g.fillRect(hx - 0.085, top - 0.005, 0.17, 0.025);
    } else if (kind === 'cap') {
      g.fillStyle = '#2e86ab';
      g.beginPath(); g.ellipse(hx, top + 0.05, hr * 1.02, hr * 0.62, 0, Math.PI, 0); g.fill();
      ell(g, hx + 0.1, top + 0.05, 0.1, 0.022, 0.05); g.fill();
      g.fillStyle = '#fff'; circle(g, hx, top - 0.025, 0.012); g.fill();
    } else if (kind === 'flowers') {
      var cols = ['#ff7eb6', '#ffd23f', '#ffffff', '#ff7eb6', '#9b5de5', '#ffd23f', '#ffffff'];
      for (var i = 0; i < 7; i++) {
        var a = Math.PI + (i + 0.5) * Math.PI / 7;
        var fx = hx + Math.cos(a) * hr * 1.02, fy = hy - 0.02 + Math.sin(a) * hr * 0.85;
        g.fillStyle = '#4caf50'; circle(g, fx, fy + 0.012, 0.012); g.fill();
        g.fillStyle = cols[i]; circle(g, fx, fy, 0.022); g.fill();
        g.fillStyle = '#f5a623'; circle(g, fx, fy, 0.008); g.fill();
      }
    } else if (kind === 'bow') {
      var bx = hx + 0.07, by = top + 0.01;
      g.fillStyle = '#f15bb5';
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - 0.07, by - 0.05); g.lineTo(bx - 0.07, by + 0.05); g.fill();
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + 0.07, by - 0.05); g.lineTo(bx + 0.07, by + 0.05); g.fill();
      g.fillStyle = '#c23d8e'; circle(g, bx, by, 0.02); g.fill();
    }
  }

  // ---------------------------------------------------------------- whole scene

  function drawRoom(g, look, u, opts) {
    opts = opts || {};
    var t = opts.t || 0;
    g.save();
    g.scale(u, u);
    g.beginPath(); g.rect(0, 0, 1, 4 / 3); g.clip();
    wallpaper(g, look);
    wallItem(g, look.wall);
    // a lamp glow so night rooms feel lit from inside
    var glow = g.createRadialGradient(0.5, 0.5, 0.05, 0.5, 0.6, 0.8);
    glow.addColorStop(0, opts.night ? 'rgba(255,214,140,.25)' : 'rgba(255,255,255,.18)');
    glow.addColorStop(1, opts.night ? 'rgba(60,30,10,.25)' : 'rgba(255,255,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 1, 4 / 3);
    person(g, look, t, opts.wave || 0);
    pet(g, look.pet, t);
    g.restore();
  }

  root.SPDraw = { drawRoom: drawRoom, rr: rr, circle: circle };
})(this);
