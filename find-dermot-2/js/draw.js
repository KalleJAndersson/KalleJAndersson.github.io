/* Find Dermot 2: everything is drawn in code, no image files. */
(function (root) {
  'use strict';
  var R = root.StarRules;
  var TAU = Math.PI * 2;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function shade(hex, amt) {
    if (hex.charAt(0) !== '#') return hex;
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function star(ctx, x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.fill();
  }

  // ---------- people ----------
  // Feet at (0,0), about 46 units tall. t = time in seconds (for small wiggles).
  function drawPerson(ctx, p, t) {
    t = t || 0;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.flip) ctx.scale(-1, 1);

    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 3, 0, 0, TAU); ctx.fill();

    if (p.item === 'balloon') {
      ctx.strokeStyle = '#555'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(8, -17); ctx.lineTo(11, -50); ctx.stroke();
      ctx.fillStyle = p.itemColor;
      ctx.beginPath(); ctx.ellipse(11, -55, 5, 6, 0, 0, TAU); ctx.fill();
    }
    if (p.item === 'trolley') drawTrolley(ctx);
    if (p.item === 'poodle') drawPoodle(ctx, t);

    // cape hangs behind everything
    if (p.extra === 'cape') {
      ctx.fillStyle = p.extraColor;
      ctx.beginPath(); ctx.moveTo(-7, -29); ctx.lineTo(7, -29); ctx.lineTo(11, -4); ctx.lineTo(-11, -4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe9a0';
      star(ctx, -7, -10, 1.4); star(ctx, 8, -14, 1.2); star(ctx, 3, -7, 1);
    }
    // hair that sits behind the head
    if (p.hairStyle === 'big') { ctx.fillStyle = p.hair; circle(ctx, 0, -38, 10.5); }
    if (p.hairStyle === 'long') { ctx.fillStyle = p.hair; ctx.fillRect(-7.5, -40, 15, 14); }

    // legs + shoes
    ctx.fillStyle = p.topStyle === 'jumpsuit' ? p.top : p.pants;
    ctx.fillRect(-5, -15, 4, 14);
    ctx.fillRect(1, -15, 4, 14);
    ctx.fillStyle = '#2a2220';
    ctx.fillRect(-6, -2, 5, 2.5);
    ctx.fillRect(1, -2, 5, 2.5);

    // arms
    ctx.fillStyle = p.topStyle === 'singlet' ? p.skin : p.top;
    rr(ctx, -10, -28, 4, 13, 2); ctx.fill();
    rr(ctx, 6, -28, 4, 13, 2); ctx.fill();
    ctx.fillStyle = p.skin;
    circle(ctx, -8, -14.5, 2); circle(ctx, 8, -14.5, 2);

    drawTop(ctx, p);
    drawExtra(ctx, p);
    drawItem(ctx, p, t);

    // neck + head
    ctx.fillStyle = p.skin;
    ctx.fillRect(-2, -32, 4, 4);
    circle(ctx, 0, -36, 6.5);

    drawHair(ctx, p);
    drawFace(ctx, p);
    drawHat(ctx, p);
    if (p.item === 'mic') {
      ctx.fillStyle = '#222'; ctx.fillRect(7, -31, 1.6, 9);
      ctx.fillStyle = '#9aa0a8'; circle(ctx, 7.8, -32, 2.2);
    }
    ctx.restore();
  }

  function drawTop(ctx, p) {
    var s = p.topStyle, c = p.top;
    if (s === 'coat' || s === 'labcoat') {
      ctx.fillStyle = c;
      rr(ctx, -7.5, -29, 15, s === 'labcoat' ? 23 : 21, 3); ctx.fill();
      if (s === 'labcoat') {
        ctx.fillStyle = p.top2 || '#7fa3c7'; ctx.fillRect(-1.5, -29, 3, 12);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(0, -6); ctx.stroke();
        ctx.fillStyle = '#6c8fb3'; ctx.fillRect(3, -20, 3, 2.5);
      } else {
        ctx.fillStyle = shade(c, -40);
        ctx.fillRect(-0.5, -29, 1, 21);
        circle(ctx, 2, -24, 0.8); circle(ctx, 2, -19, 0.8); circle(ctx, 2, -14, 0.8);
      }
      return;
    }
    ctx.fillStyle = c;
    rr(ctx, -7, -29, 14, 16, 3); ctx.fill();
    if (s === 'cardigan') {
      ctx.fillStyle = p.top2 || '#fbfbf5'; ctx.fillRect(-2, -29, 4, 16);
      ctx.fillStyle = shade(c, -60);
      ctx.fillRect(2.6, -25, 1, 1); ctx.fillRect(2.6, -21, 1, 1); ctx.fillRect(2.6, -17, 1, 1);
    } else if (s === 'twotone') {
      ctx.fillStyle = p.top2; ctx.fillRect(-7, -21, 14, 4);
    } else if (s === 'jacket') {
      ctx.fillStyle = shade(c, -45);
      ctx.beginPath(); ctx.moveTo(-3, -29); ctx.lineTo(0, -22); ctx.lineTo(3, -29); ctx.fill();
      ctx.fillRect(-0.4, -22, 0.8, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-6, -27, 2, 8);
    } else if (s === 'sequin') {
      ctx.fillStyle = '#ffffff';
      for (var i = 0; i < 9; i++) ctx.fillRect(-6 + (i * 5) % 12, -28 + Math.floor(i / 3) * 5 + (i % 2), 1, 1);
      ctx.fillStyle = '#ffe9a0'; ctx.fillRect(-3, -19, 1, 1); ctx.fillRect(4, -25, 1, 1);
    } else if (s === 'chef') {
      ctx.fillStyle = '#bbb';
      circle(ctx, -2.5, -25, 0.8); circle(ctx, 2.5, -25, 0.8); circle(ctx, -2.5, -20, 0.8); circle(ctx, 2.5, -20, 0.8);
    } else if (s === 'jumpsuit') {
      ctx.fillStyle = '#fff'; ctx.fillRect(-7, -24, 14, 1.6);
      ctx.fillStyle = '#ffd400'; ctx.fillRect(-4, -28, 3, 2);
    } else if (s === 'singlet') {
      ctx.fillStyle = p.skin;
      ctx.beginPath(); ctx.moveTo(-7, -29); ctx.lineTo(-3, -29); ctx.lineTo(-7, -23); ctx.fill();
      ctx.beginPath(); ctx.moveTo(7, -29); ctx.lineTo(3, -29); ctx.lineTo(7, -23); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -29, 2.6, 0, Math.PI); ctx.fill();
    } else if (s === 'tux') {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(-3, -29); ctx.lineTo(0, -20); ctx.lineTo(3, -29); ctx.fill();
      ctx.fillStyle = '#c0392b'; ctx.fillRect(-1, -28.5, 2, 1.4);
    }
  }

  function drawExtra(ctx, p) {
    var e = p.extra, c = p.extraColor;
    if (!e || e === 'none' || e === 'cape') {
      if (e === 'cape') { ctx.fillStyle = c; ctx.fillRect(-7, -30, 14, 2); }
      return;
    }
    if (e === 'scarf') {
      ctx.fillStyle = c; ctx.fillRect(-5, -30, 10, 3); ctx.fillRect(2, -28, 3, 8);
    } else if (e === 'checker') {
      for (var i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#111' : '#fff'; ctx.fillRect(-5 + i * 2, -30, 2, 3); }
      for (var j = 0; j < 4; j++) { ctx.fillStyle = j % 2 ? '#fff' : '#111'; ctx.fillRect(2, -27 + j * 2, 3, 2); }
    } else if (e === 'dogtags') {
      ctx.strokeStyle = '#f2c12e'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(-3, -29); ctx.lineTo(0, -23); ctx.lineTo(3, -29); ctx.stroke();
      ctx.fillStyle = '#f2c12e'; ctx.fillRect(-1, -23.5, 2, 3);
    } else if (e === 'boa') {
      ctx.fillStyle = c;
      for (var b = -7; b <= 7; b += 2.3) circle(ctx, b, -29 + Math.abs(b) * 0.1, 1.9);
      circle(ctx, -6, -25, 1.8); circle(ctx, 6, -24, 1.8); circle(ctx, 6.5, -21, 1.6);
    } else if (e === 'neckerchief') {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(-4, -30); ctx.lineTo(4, -30); ctx.lineTo(0, -24); ctx.fill();
    } else if (e === 'pearls') {
      ctx.fillStyle = '#fffdf5';
      for (var q = 0; q < 7; q++) { var a = Math.PI * (0.15 + q * 0.7 / 6); circle(ctx, Math.cos(a) * 4, -29 + Math.sin(a) * 3.6, 0.9); }
    } else if (e === 'bowtie') {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(0, -29); ctx.lineTo(-3.5, -31); ctx.lineTo(-3.5, -27); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -29); ctx.lineTo(3.5, -31); ctx.lineTo(3.5, -27); ctx.closePath(); ctx.fill();
    } else if (e === 'belt') {
      ctx.fillStyle = '#f2c12e'; ctx.fillRect(-7.5, -17, 15, 3.4);
      ctx.fillStyle = '#ffe680'; rr(ctx, -3, -18.2, 6, 5.6, 1.4); ctx.fill();
      ctx.fillStyle = '#c0392b'; circle(ctx, 0, -15.4, 1.1);
    }
  }

  function drawItem(ctx, p, t) {
    var it = p.item;
    if (it === 'mug') {
      ctx.fillStyle = p.dermot ? '#b23a2e' : p.itemColor;
      ctx.fillRect(8.5, -19, 4, 4.5);
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(12.8, -16.8, 1.4, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    } else if (it === 'bag') {
      ctx.fillStyle = p.itemColor; rr(ctx, -13, -16, 6, 7, 1.5); ctx.fill();
    } else if (it === 'icecream') {
      ctx.fillStyle = '#d9a35b';
      ctx.beginPath(); ctx.moveTo(7, -16); ctx.lineTo(10, -16); ctx.lineTo(8.5, -11); ctx.fill();
      ctx.fillStyle = '#f7b6c9'; circle(ctx, 8.5, -17, 2);
    } else if (it === 'phone') {
      ctx.fillStyle = '#222'; ctx.fillRect(7, -19, 3, 5);
    } else if (it === 'fishbucket') {
      ctx.fillStyle = '#9aa3ad';
      ctx.beginPath(); ctx.moveTo(7, -17); ctx.lineTo(15, -17); ctx.lineTo(14, -9); ctx.lineTo(8, -9); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#555'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(11, -17, 4, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#7fb3d5';
      ctx.beginPath(); ctx.moveTo(10, -17); ctx.lineTo(9, -21.5 + Math.sin(t * 8) * 0.8); ctx.lineTo(12, -21 - Math.sin(t * 8) * 0.8); ctx.closePath(); ctx.fill();
    } else if (it === 'spoon') {
      ctx.strokeStyle = '#b07a3e'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(8, -15); ctx.lineTo(12, -34); ctx.stroke();
      ctx.fillStyle = '#b07a3e'; ctx.beginPath(); ctx.ellipse(12.6, -37, 2.6, 3.6, 0.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffe3f0'; circle(ctx, 12.6, -38, 1.6);
    } else if (it === 'gizmo') {
      ctx.fillStyle = '#9aa0a8'; ctx.fillRect(7, -20, 7, 3);
      ctx.fillStyle = '#5a6068'; ctx.fillRect(8, -17, 2, 3);
      ctx.fillStyle = 'rgba(120,255,160,' + (0.5 + 0.4 * Math.sin(t * 6)) + ')'; circle(ctx, 15.5, -18.5, 2);
    } else if (it === 'tray') {
      ctx.fillStyle = '#c0703a'; ctx.save(); ctx.translate(-11, -20); ctx.rotate(-0.25); rr(ctx, -2, -7, 4, 14, 1); ctx.fill(); ctx.restore();
    } else if (it === 'wand') {
      ctx.strokeStyle = '#111'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(8, -16); ctx.lineTo(15, -27); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(14, -25.5); ctx.lineTo(15, -27); ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,150,' + (0.6 + 0.4 * Math.sin(t * 5)) + ')'; star(ctx, 16, -29, 2.2);
    }
  }

  function drawTrolley(ctx) {
    ctx.strokeStyle = '#8a9099'; ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(200,210,220,0.55)';
    ctx.beginPath(); ctx.moveTo(10, -20); ctx.lineTo(32, -20); ctx.lineTo(30, -8); ctx.lineTo(13, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (var i = 14; i < 31; i += 4) { ctx.beginPath(); ctx.moveTo(i, -20); ctx.lineTo(i - 0.4, -8); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(10, -20); ctx.lineTo(8, -23); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -8); ctx.lineTo(14, -2); ctx.moveTo(29, -8); ctx.lineTo(29, -2); ctx.stroke();
    ctx.fillStyle = '#333'; circle(ctx, 14, -1.5, 1.6); circle(ctx, 29, -1.5, 1.6);
    // tins piled in it
    ctx.fillStyle = '#e67e22'; ctx.fillRect(16, -24, 4, 5); ctx.fillStyle = '#27ae60'; ctx.fillRect(21, -23, 4, 4); ctx.fillStyle = '#c0392b'; ctx.fillRect(26, -24, 3, 5);
    // speed lines
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(-22, -18); ctx.moveTo(-13, -12); ctx.lineTo(-24, -12); ctx.moveTo(-14, -6); ctx.lineTo(-20, -6); ctx.stroke();
  }
  function drawPoodle(ctx, t) {
    var bob = Math.abs(Math.sin(t * 7)) * 1.2;
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(8, -14); ctx.quadraticCurveTo(14, -6, 18, -9 - bob); ctx.stroke();
    ctx.fillStyle = '#fdfdfd'; ctx.strokeStyle = '#d8d8e0';
    circle(ctx, 22, -6 - bob, 4); circle(ctx, 18, -9 - bob, 3); circle(ctx, 26, -8 - bob, 2);
    ctx.fillRect(19, -4, 1.4, 4); ctx.fillRect(24, -4, 1.4, 4);
    ctx.fillStyle = '#222'; circle(ctx, 17, -9.5 - bob, 0.6);
    // the bone
    ctx.fillStyle = '#f3ead2';
    ctx.fillRect(12, -8.5 - bob, 6, 1.6); circle(ctx, 12, -8.8 - bob, 1.1); circle(ctx, 12, -7.2 - bob, 1.1);
  }

  function drawHair(ctx, p) {
    var h = p.hair, s = p.hairStyle, hat = p.hat && p.hat !== 'none';
    ctx.fillStyle = h;
    if (s === 'bald') { ctx.fillRect(-6.6, -37, 1.6, 3); ctx.fillRect(5, -37, 1.6, 3); return; }
    if (s === 'mohawk') {
      if (hat) return;
      ctx.beginPath(); ctx.moveTo(-1.8, -41); ctx.lineTo(-1.2, -50); ctx.lineTo(1.2, -51); ctx.lineTo(1.8, -41); ctx.fill();
      ctx.fillStyle = shade(h, 30); ctx.fillRect(-0.6, -50, 1.2, 8);
      return;
    }
    // shared cap of hair
    ctx.beginPath(); ctx.arc(0, -37.5, 6.8, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    ctx.fillRect(-6.8, -38, 2, 5);
    if (hat) return;
    if (s === 'bun') circle(ctx, -4, -44, 2.8);
    else if (s === 'curly') { for (var c = -5; c <= 5; c += 2.5) circle(ctx, c, -42.5, 2.3); }
    else if (s === 'quiff') {
      ctx.beginPath(); ctx.moveTo(-6, -40); ctx.quadraticCurveTo(-4, -50, 6, -48.5); ctx.quadraticCurveTo(9, -46, 5, -42); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-2, -47, 5, 0.8);
    } else if (s === 'big') { circle(ctx, -5, -43, 4); circle(ctx, 0, -45, 4.4); circle(ctx, 5, -43, 4); }
    else if (s === 'wild') {
      for (var i = 0; i < 7; i++) {
        var a = Math.PI * (1.05 + i * 0.15), x0 = Math.cos(a) * 5, y0 = -38 + Math.sin(a) * 5;
        ctx.beginPath(); ctx.moveTo(x0 - 1.8, y0); ctx.lineTo(Math.cos(a) * 11, -38 + Math.sin(a) * 11); ctx.lineTo(x0 + 1.8, y0); ctx.fill();
      }
    }
  }

  function drawFace(ctx, p) {
    if (p.facial === 'beard') {
      ctx.fillStyle = p.facialColor;
      ctx.beginPath(); ctx.moveTo(-6.3, -36); ctx.quadraticCurveTo(-6, -27.5, 0, -27);
      ctx.quadraticCurveTo(6, -27.5, 6.3, -36); ctx.quadraticCurveTo(0, -32, -6.3, -36); ctx.fill();
    }
    var g = p.glasses;
    ctx.fillStyle = '#222';
    if (g === 'shades') { ctx.fillRect(-5, -38.5, 10, 2.6); }
    else if (g === 'star') { ctx.fillStyle = '#ff4fa3'; star(ctx, -2.4, -37.2, 2.6); star(ctx, 2.6, -37.2, 2.6); ctx.fillRect(-0.4, -37.8, 0.8, 0.8); }
    else if (g === 'goggles') {
      ctx.fillStyle = '#333'; ctx.fillRect(-6.8, -38.8, 13.6, 1.4);
      ctx.fillStyle = '#7fd0ff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.ellipse(-2.4, -37.4, 2.3, 1.9, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(2.6, -37.4, 2.3, 1.9, 0, 0, TAU); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillRect(-2.8, -37.6, 1.2, 1.4);
      ctx.fillRect(1.8, -37.6, 1.2, 1.4);
      if (g === 'round') {
        ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(-2.2, -37, 2.1, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(2.4, -37, 2.1, 0, TAU); ctx.stroke();
      } else if (g === 'cateye') {
        ctx.strokeStyle = '#d63a2f'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(-5.4, -39.2); ctx.lineTo(-4, -38.2); ctx.arc(-2.2, -37, 1.9, Math.PI, Math.PI * 2.99); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(5.6, -39.2); ctx.lineTo(4.2, -38.2); ctx.arc(2.4, -37, 1.9, 0, Math.PI * 1.99, true); ctx.stroke();
      }
    }
    if (p.facial === 'moustache') {
      ctx.fillStyle = p.facialColor;
      ctx.beginPath(); ctx.ellipse(-1.8, -33.6, 2.2, 1, 0.2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(1.8, -33.6, 2.2, 1, -0.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = p.facialColor; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(-4.3, -34.6, 1, 0.5, Math.PI * 1.6); ctx.stroke();
      ctx.beginPath(); ctx.arc(4.3, -34.6, 1, Math.PI * 1.4, Math.PI * 2.5, true); ctx.stroke();
    } else if (p.facial !== 'beard') {
      ctx.strokeStyle = 'rgba(80,30,20,0.7)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(0.3, -33.5, 1.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
  }

  function drawHat(ctx, p) {
    var hc = p.hatColor, h = p.hat;
    if (h === 'bucket') {
      ctx.fillStyle = hc;
      ctx.beginPath(); ctx.moveTo(-5.5, -46); ctx.lineTo(5.5, -46); ctx.lineTo(7, -40.5); ctx.lineTo(-7, -40.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(hc, -25); ctx.beginPath(); ctx.ellipse(0, -40.3, 10.5, 2.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.dermot ? '#f08a24' : shade(hc, 40); ctx.fillRect(-6.2, -42.5, 12.4, 1.4);
    } else if (h === 'cap' || h === 'backcap') {
      ctx.fillStyle = hc;
      ctx.beginPath(); ctx.arc(0, -39.5, 6.8, Math.PI, 0); ctx.fill();
      if (h === 'cap') ctx.fillRect(3, -40.5, 7, 1.8);
      else { ctx.fillRect(-10, -40.5, 7, 1.8); ctx.fillStyle = shade(hc, 50); ctx.fillRect(-1, -45.8, 2, 1.2); }
    } else if (h === 'beanie') {
      ctx.fillStyle = hc; ctx.beginPath(); ctx.arc(0, -39.5, 7, Math.PI, 0); ctx.fill();
      ctx.fillStyle = shade(hc, -30); ctx.fillRect(-7, -41, 14, 2.6);
      ctx.fillStyle = shade(hc, 60); circle(ctx, 0, -47, 2.2);
    } else if (h === 'sunhat') {
      ctx.fillStyle = '#e9d39a';
      ctx.beginPath(); ctx.ellipse(0, -40.5, 12.5, 2.6, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -41, 5.5, Math.PI, 0); ctx.fill();
      ctx.fillStyle = hc; ctx.fillRect(-5.5, -42.5, 11, 1.5);
    } else if (h === 'headband') {
      ctx.fillStyle = hc; ctx.fillRect(-6.8, -41.5, 13.6, 2);
    } else if (h === 'chef') {
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 0.6;
      ctx.fillRect(-5, -48, 10, 7); ctx.strokeRect(-5, -48, 10, 7);
      circle(ctx, -3.5, -50, 3.4); circle(ctx, 0, -52, 3.8); circle(ctx, 3.5, -50, 3.4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-4.6, -49, 9.2, 4);
    } else if (h === 'tophat') {
      ctx.fillStyle = hc; ctx.fillRect(-5, -55, 10, 13);
      ctx.fillStyle = shade(hc, -25); ctx.beginPath(); ctx.ellipse(0, -41.6, 9.5, 2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8d070'; ctx.fillRect(-5, -45.5, 10, 1.6);
    } else if (h === 'feather') {
      ctx.fillStyle = hc;
      ctx.beginPath(); ctx.ellipse(0, -41, 11.5, 2.6, -0.08, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -41.5, 5.4, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#ff6fb5'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(3, -45); ctx.quadraticCurveTo(10, -52, 6, -60); ctx.stroke();
      ctx.strokeStyle = '#ffd1e8'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(4, -46); ctx.quadraticCurveTo(9.5, -52, 6, -59); ctx.stroke();
      ctx.lineCap = 'butt';
    }
  }

  // ---------- mischief ----------
  function drawCritter(ctx, c, t) {
    var x = c.x, y = c.y, ph = c.ph || 0;
    ctx.save();
    switch (c.type) {
      case 'penguin': {
        var w = Math.sin(t * 6 + ph) * 0.18;
        ctx.translate(x, y); ctx.rotate(w);
        ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f08a24'; ctx.fillRect(-4, -1.5, 3, 1.5); ctx.fillRect(1, -1.5, 3, 1.5);
        ctx.fillStyle = '#1f2430'; ctx.beginPath(); ctx.ellipse(0, -9, 5.5, 8, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0.5, -8, 3.4, 6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#1f2430'; circle(ctx, 0, -17, 4);
        ctx.fillStyle = '#fff'; circle(ctx, 1.4, -17.6, 1.2);
        ctx.fillStyle = '#222'; circle(ctx, 1.6, -17.6, 0.6);
        ctx.fillStyle = '#f08a24'; ctx.beginPath(); ctx.moveTo(3, -17); ctx.lineTo(6, -16); ctx.lineTo(3, -15.5); ctx.fill();
        break;
      }
      case 'note': {
        var fy = y - 34 + Math.sin(t * 2.5 + ph) * 5;
        ctx.fillStyle = ['#ff4fa3', '#9b4dca', '#3b6fd6'][Math.floor(ph * 10) % 3];
        ctx.beginPath(); ctx.ellipse(x, fy, 2.6, 2, -0.4, 0, TAU); ctx.fill();
        ctx.fillRect(x + 1.8, fy - 10, 1, 10);
        ctx.beginPath(); ctx.moveTo(x + 2.8, fy - 10); ctx.quadraticCurveTo(x + 7, fy - 7, x + 5, fy - 3); ctx.lineTo(x + 2.8, fy - 6); ctx.fill();
        break;
      }
      case 'cake': {
        ctx.fillStyle = '#8b6a4a'; ctx.fillRect(x - 1, y - 9, 2, 9); ctx.fillRect(x - 6, y - 1, 12, 1.5);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y - 9, 9, 2.2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = ['#f7b6c9', '#7a4b2c', '#fff3c4'][Math.floor(ph * 10) % 3];
        ctx.fillRect(x - 7, y - 17, 14, 8);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 7, y - 18, 14, 2);
        ctx.fillStyle = '#d63a2f'; circle(ctx, x - 2, y - 19.5, 1.4);
        // the bite
        ctx.globalCompositeOperation = 'destination-out';
        circle(ctx, x + 7, y - 15, 3.4);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#e9d39a'; ctx.fillRect(x + 8.5, y - 5, 1, 1); ctx.fillRect(x + 10, y - 3, 1, 1);
        break;
      }
      case 'tin': {
        ctx.translate(x, y - 3); ctx.rotate(t * 2 + ph);
        ctx.fillStyle = ['#e67e22', '#27ae60', '#c0392b'][Math.floor(ph * 10) % 3];
        ctx.fillRect(-3, -4, 6, 8);
        ctx.fillStyle = '#ddd'; ctx.fillRect(-3, -4, 6, 1.2); ctx.fillRect(-3, 2.8, 6, 1.2);
        break;
      }
      case 'cone': {
        var cy = y - 40 + Math.sin(t * 1.8 + ph) * 6, cx = x + Math.sin(t * 0.9 + ph) * 3;
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(x, y, 4, 1.4, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#d9a35b'; ctx.beginPath(); ctx.moveTo(cx - 3, cy); ctx.lineTo(cx + 3, cy); ctx.lineTo(cx, cy + 8); ctx.fill();
        ctx.fillStyle = ['#f7b6c9', '#fff3c4', '#9ad7a5', '#7a4b2c'][Math.floor(ph * 10) % 4]; circle(ctx, cx, cy - 1.5, 3.4);
        break;
      }
      case 'rabbit': {
        var hop = Math.max(0, Math.sin(t * 5 + ph)) * 5;
        ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(x, y, 5, 1.6, 0, 0, TAU); ctx.fill();
        ctx.translate(x, y - hop);
        ctx.fillStyle = '#fafafa'; ctx.strokeStyle = '#ddd'; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.ellipse(0, -4, 5, 4, 0, 0, TAU); ctx.fill(); ctx.stroke();
        circle(ctx, 4, -8, 3);
        ctx.beginPath(); ctx.ellipse(3.4, -13, 1, 3.4, -0.15, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(5.2, -13, 1, 3.4, 0.2, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ffb3c6'; ctx.fillRect(3.2, -14.5, 0.6, 2.5);
        ctx.fillStyle = '#222'; circle(ctx, 5, -8.4, 0.6);
        ctx.fillStyle = '#fff'; circle(ctx, -5, -4, 1.6);
        break;
      }
    }
    ctx.restore();
  }
  // Flat mischief that lies on the ground (drawn under everyone).
  function drawFlatCritter(ctx, c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate((c.ang || 0) + Math.PI / 2);
    if (c.type === 'paw') {
      ctx.fillStyle = 'rgba(90,60,40,0.55)';
      [[-3, 0], [3, 5]].forEach(function (o) {
        ctx.beginPath(); ctx.ellipse(o[0], o[1], 1.8, 1.4, 0, 0, TAU); ctx.fill();
        circle(ctx, o[0] - 1.6, o[1] - 2, 0.6); circle(ctx, o[0], o[1] - 2.5, 0.6); circle(ctx, o[0] + 1.6, o[1] - 2, 0.6);
      });
    } else if (c.type === 'track') {
      ctx.strokeStyle = 'rgba(120,150,190,0.55)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-5, -14); ctx.lineTo(-5, 14); ctx.moveTo(5, -14); ctx.lineTo(5, 14); ctx.stroke();
    }
    ctx.restore();
  }
  function isFlat(c) { return c.type === 'paw' || c.type === 'track'; }

  // ---------- props ----------
  function drawProp(ctx, pr, t) {
    var s = R.PROP_SIZES[pr.type], x = pr.x, y = pr.y, w = s.w, h = s.h;
    var rng = R.makeRng(pr.seed);
    var bright = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6', '#e67e22', '#1abc9c'];
    var c1 = bright[Math.floor(rng() * bright.length)], c2 = bright[Math.floor(rng() * bright.length)];
    var i;
    ctx.save();
    switch (pr.type) {
      case 'pen':
        ctx.fillStyle = '#8fd0e8'; rr(ctx, x - w / 2 + 10, y - h + 10, w - 20, h - 20, 18); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5;
        for (i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - 50 + i * 30, y - h / 2, 8, 0.2, 1.4); ctx.stroke(); }
        ctx.strokeStyle = '#7a5a33'; ctx.lineWidth = 3; ctx.strokeRect(x - w / 2, y - h, w, h);
        ctx.fillStyle = '#f2e6c8'; ctx.fillRect(x - 30, y - h - 2, 60, 8);
        ctx.fillStyle = '#7a5a33'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(rng() < 0.5 ? 'PENGUINS' : 'SEALS', x, y - h + 4.5);
        break;
      case 'tree':
        ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 5, y - 50, 10, 50);
        ctx.fillStyle = '#3f9a4b'; circle(ctx, x, y - 80, 32); ctx.fillStyle = '#4fb15b'; circle(ctx, x - 14, y - 90, 18); circle(ctx, x + 16, y - 72, 16);
        break;
      case 'kiosk':
        ctx.fillStyle = '#f2e6c8'; ctx.fillRect(x - w / 2, y - 60, w, 60);
        ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - w / 2 + 12, y - 50, w - 24, 22);
        for (i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? c1 : '#fff'; ctx.fillRect(x - w / 2 - 4 + i * (w + 8) / 6, y - h, (w + 8) / 6, 26); }
        ctx.fillStyle = '#3a2a1a'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(rng() < 0.5 ? 'SNACKS' : 'GIFTS', x, y - 10);
        break;
      case 'sign':
        ctx.fillStyle = '#7a5a33'; ctx.fillRect(x - 2, y - 60, 4, 60);
        ctx.fillStyle = '#f2e6c8'; rr(ctx, x - 17, y - 60, 34, 20, 3); ctx.fill();
        ctx.fillStyle = '#3a2a1a'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(['LIONS →', '← GIRAFFES', 'PENGUINS ↑', 'CAFÉ →'][Math.floor(rng() * 4)], x, y - 47);
        break;
      case 'shelf':
        ctx.fillStyle = '#6d4426'; ctx.fillRect(x - w / 2, y - h, w, h);
        for (var sh = 0; sh < 4; sh++) {
          var yy = y - h + 6 + sh * 26;
          for (var bx = x - w / 2 + 5; bx < x + w / 2 - 6; bx += 5 + rng() * 3) {
            ctx.fillStyle = bright[Math.floor(rng() * bright.length)];
            var bh = 14 + rng() * 6; ctx.fillRect(bx, yy + 20 - bh, 4, bh);
          }
          ctx.fillStyle = '#4e2f19'; ctx.fillRect(x - w / 2, yy + 20, w, 3);
        }
        break;
      case 'table':
        ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x - w / 2, y - 26, w, 8);
        ctx.fillRect(x - w / 2 + 4, y - 18, 4, 18); ctx.fillRect(x + w / 2 - 8, y - 18, 4, 18);
        ctx.fillStyle = '#3e8e41'; ctx.fillRect(x - 20, y - 40, 6, 14);
        ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.moveTo(x - 26, y - 40); ctx.lineTo(x - 8, y - 40); ctx.lineTo(x - 13, y - 34); ctx.lineTo(x - 21, y - 34); ctx.fill();
        ctx.fillStyle = c1; ctx.fillRect(x + 8, y - 30, 18, 4); ctx.fillStyle = c2; ctx.fillRect(x + 10, y - 34, 14, 4);
        break;
      case 'plant':
        ctx.fillStyle = '#b5651d'; ctx.fillRect(x - 8, y - 14, 16, 14);
        ctx.fillStyle = '#3f9a4b';
        for (i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(x - 8 + i * 4, y - 30, 3, 14, (i - 2) * 0.35, 0, TAU); ctx.fill(); }
        break;
      case 'rug':
        ctx.fillStyle = '#a33b2a'; rr(ctx, x - w / 2, y - h, w, h, 6); ctx.fill();
        ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 2; rr(ctx, x - w / 2 + 8, y - h + 8, w - 16, h - 16, 4); ctx.stroke();
        break;
      case 'tent':
        ctx.fillStyle = '#fff'; ctx.fillRect(x - w / 2 + 6, y - 70, w - 12, 70);
        for (i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 ? c1 : '#fff';
          ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - w / 2 + i * w / 8, y - 66); ctx.lineTo(x - w / 2 + (i + 1) * w / 8, y - 66); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 25, y - 50, 50, 50);
        ctx.fillStyle = '#d4a056'; ctx.fillRect(x - w / 2 + 10, y - 26, w - 20, 8);
        break;
      case 'caketable':
        ctx.fillStyle = '#fff'; ctx.fillRect(x - w / 2, y - 30, w, 30);
        ctx.fillStyle = 'rgba(214,58,47,0.5)'; for (i = 0; i < 11; i++) ctx.fillRect(x - w / 2 + i * 10, y - 30, 5, 30);
        for (i = 0; i < 3; i++) {
          var kx = x - 34 + i * 34;
          ctx.fillStyle = ['#f7b6c9', '#7a4b2c', '#fff3c4', '#b2e0c6'][Math.floor(rng() * 4)]; ctx.fillRect(kx - 10, y - 44, 20, 13);
          ctx.fillStyle = '#fff'; ctx.fillRect(kx - 10, y - 46, 20, 3);
          ctx.fillStyle = '#d63a2f'; circle(ctx, kx, y - 48, 2);
        }
        break;
      case 'haybale':
        ctx.fillStyle = '#e3c26b'; rr(ctx, x - 25, y - 30, 50, 30, 5); ctx.fill();
        ctx.strokeStyle = '#c9a54b'; ctx.lineWidth = 1; for (i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - 22, y - 25 + i * 7); ctx.lineTo(x + 22, y - 25 + i * 7); ctx.stroke(); }
        break;
      case 'dino':
        ctx.strokeStyle = '#a8916a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.fillStyle = '#7a6a5a'; ctx.fillRect(x - w / 2, y - 12, w, 12);
        ctx.beginPath(); ctx.moveTo(x - 110, y - 90); ctx.quadraticCurveTo(x - 30, y - 120, x + 40, y - 100); ctx.quadraticCurveTo(x + 80, y - 130, x + 95, y - 150); ctx.stroke();
        for (i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(x - 50 + i * 12, y - 110 + Math.abs(i - 3) * 2); ctx.lineTo(x - 52 + i * 12, y - 80); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(x - 30, y - 100); ctx.lineTo(x - 40, y - 12); ctx.moveTo(x + 30, y - 100); ctx.lineTo(x + 34, y - 12); ctx.stroke();
        ctx.fillStyle = '#a8916a'; ctx.beginPath(); ctx.ellipse(x + 100, y - 152, 18, 10, -0.3, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 70, y - 11, 40, 9); ctx.fillStyle = '#5a1f2a'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('1 TOE MISSING', x - 50, y - 4.5);
        ctx.fillStyle = '#7a6a5a'; circle(ctx, x + 104, y - 156, 2.5);
        ctx.lineCap = 'butt';
        break;
      case 'statue':
        ctx.fillStyle = '#9aa3ad'; ctx.fillRect(x - 18, y - 30, 36, 30);
        ctx.fillStyle = '#d5d9de'; circle(ctx, x, y - 82, 7); ctx.fillRect(x - 7, y - 75, 14, 30); ctx.fillRect(x - 5, y - 45, 4, 15); ctx.fillRect(x + 1, y - 45, 4, 15);
        ctx.fillRect(x + 7, y - 86, 3, 14);
        break;
      case 'frame':
        ctx.fillStyle = '#5a4a3a'; ctx.fillRect(x - 3, y - 30, 6, 30);
        ctx.fillStyle = '#c9a54b'; ctx.fillRect(x - w / 2, y - h, w, 56);
        ctx.fillStyle = ['#5fa3d6', '#e7b87a', '#6fae6f'][Math.floor(rng() * 3)]; ctx.fillRect(x - w / 2 + 5, y - h + 5, w - 10, 46);
        ctx.fillStyle = '#f2e6c8'; circle(ctx, x, y - h + 24, 9);
        break;
      case 'rope':
        ctx.fillStyle = '#c9a54b'; ctx.fillRect(x - w / 2, y - 26, 4, 26); ctx.fillRect(x + w / 2 - 4, y - 26, 4, 26);
        ctx.strokeStyle = '#a3262a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x - w / 2 + 2, y - 22); ctx.quadraticCurveTo(x, y - 8, x + w / 2 - 2, y - 22); ctx.stroke();
        break;
      case 'aisle':
        ctx.fillStyle = '#d6dbe0'; ctx.fillRect(x - w / 2, y - h, w, h);
        for (var row = 0; row < 3; row++) {
          ctx.fillStyle = '#9aa3ad'; ctx.fillRect(x - w / 2, y - h + 26 + row * 28, w, 3);
          for (var px = x - w / 2 + 4; px < x + w / 2 - 8; px += 9) {
            ctx.fillStyle = bright[Math.floor(rng() * bright.length)];
            ctx.fillRect(px, y - h + 8 + row * 28, 7, 18);
          }
        }
        ctx.fillStyle = '#2e9e57'; ctx.fillRect(x - 18, y - h - 14, 36, 14);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('AISLE ' + (1 + Math.floor(rng() * 12)), x, y - h - 4);
        break;
      case 'freezer':
        ctx.fillStyle = '#e9f2f8'; ctx.fillRect(x - w / 2, y - 40, w, 40);
        ctx.fillStyle = '#9ed3ee'; ctx.fillRect(x - w / 2 + 4, y - 50, w - 8, 14);
        ctx.fillStyle = '#fff'; for (i = 0; i < 6; i++) ctx.fillRect(x - w / 2 + 10 + i * 20, y - 48, 10, 8);
        break;
      case 'tinpile':
        for (i = 0; i < 6; i++) {
          var tx = x - 15 + (i < 3 ? i * 11 : (i - 3) * 11 + 5.5) - (i >= 5 ? 5.5 : 0), ty = y - 12 - (i < 3 ? 0 : i < 5 ? 12 : 24);
          ctx.fillStyle = c1; ctx.fillRect(tx, ty, 10, 12); ctx.fillStyle = '#ddd'; ctx.fillRect(tx, ty, 10, 2);
        }
        break;
      case 'checkout':
        ctx.fillStyle = '#5b5b66'; ctx.fillRect(x - w / 2, y - 30, w, 30);
        ctx.fillStyle = '#222'; ctx.fillRect(x - w / 2 + 6, y - 34, w - 40, 4);
        ctx.fillStyle = '#d63a2f'; ctx.fillRect(x + w / 2 - 26, y - 52, 18, 22);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(1 + Math.floor(rng() * 9)), x + w / 2 - 17, y - 38);
        break;
      case 'carousel':
        ctx.fillStyle = '#f2e6c8'; ctx.beginPath(); ctx.ellipse(x, y - 14, w / 2, 14, 0, 0, TAU); ctx.fill();
        for (i = 0; i < 5; i++) {
          var hx = x - 70 + i * 35, bob = Math.sin(t * 3 + i) * 4;
          ctx.fillStyle = '#c9a54b'; ctx.fillRect(hx - 1, y - 110, 2, 96);
          ctx.fillStyle = bright[i]; rr(ctx, hx - 10, y - 56 + bob, 20, 10, 4); ctx.fill(); ctx.fillRect(hx + 6, y - 64 + bob, 5, 10);
        }
        for (i = 0; i < 10; i++) {
          ctx.fillStyle = i % 2 ? '#d63a2f' : '#fff';
          ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - w / 2 + i * w / 10, y - 110); ctx.lineTo(x - w / 2 + (i + 1) * w / 10, y - 110); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#f1c40f'; circle(ctx, x, y - h - 4, 5);
        break;
      case 'icevan':
        ctx.fillStyle = '#ffd1e8'; rr(ctx, x - 70, y - 72, 140, 64, 10); ctx.fill();
        ctx.fillStyle = '#9ed3ee'; ctx.fillRect(x - 50, y - 60, 60, 24);
        ctx.fillStyle = '#d9a35b'; ctx.beginPath(); ctx.moveTo(x + 30, y - 76); ctx.lineTo(x + 44, y - 76); ctx.lineTo(x + 37, y - 92); ctx.fill();
        ctx.fillStyle = '#fff3c4'; circle(ctx, x + 37, y - 80, 7);
        ctx.fillStyle = '#222'; circle(ctx, x - 44, y - 8, 9); circle(ctx, x + 44, y - 8, 9);
        ctx.fillStyle = '#d63a2f'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ICES', x - 20, y - 26);
        break;
      case 'balloons':
        ctx.strokeStyle = '#777'; ctx.lineWidth = 0.6;
        for (i = 0; i < 6; i++) {
          var bxx = x - 14 + (i % 3) * 14, byy = y - 80 - Math.floor(i / 3) * 18 + Math.sin(t * 2 + i) * 2;
          ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(bxx, byy); ctx.stroke();
          ctx.fillStyle = bright[i]; ctx.beginPath(); ctx.ellipse(bxx, byy - 6, 7, 8, 0, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x - 8, y - 20, 16, 20);
        break;
      case 'hook':
        ctx.fillStyle = '#fff'; ctx.fillRect(x - w / 2, y - 50, w, 50);
        for (i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? c1 : '#fff3c4'; ctx.fillRect(x - w / 2 - 4 + i * (w + 8) / 6, y - h, (w + 8) / 6, 24); }
        for (i = 0; i < 5; i++) { ctx.fillStyle = bright[i]; ctx.beginPath(); ctx.ellipse(x - 40 + i * 20, y - 30, 7, 4, 0, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#3a7bd5'; ctx.fillRect(x - w / 2, y - 22, w, 22);
        break;
      case 'pine':
        ctx.fillStyle = '#6b4a2f'; ctx.fillRect(x - 4, y - 16, 8, 16);
        for (var tl = 0; tl < 3; tl++) {
          ctx.fillStyle = tl % 2 ? '#2e7d4f' : '#246b42';
          ctx.beginPath(); ctx.moveTo(x, y - h + tl * 22); ctx.lineTo(x - w / 2 + tl * 2, y - 14 - (2 - tl) * 24); ctx.lineTo(x + w / 2 - tl * 2, y - 14 - (2 - tl) * 24); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - 8, y - h + 14); ctx.lineTo(x + 8, y - h + 14); ctx.fill();
        break;
      case 'snowman':
        ctx.fillStyle = '#fdfdfd'; ctx.strokeStyle = '#cfd8e3'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x, y - 12, 12, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y - 32, 9, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f08a24'; ctx.beginPath(); ctx.moveTo(x, y - 33); ctx.lineTo(x + 8, y - 31.5); ctx.lineTo(x, y - 30.5); ctx.fill();
        ctx.fillStyle = '#222'; ctx.fillRect(x - 7, y - 43, 14, 2); ctx.fillRect(x - 5, y - 50, 10, 8);
        break;
      case 'hut':
        ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x - w / 2 + 8, y - 66, w - 16, 66);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - w / 2 - 4, y - 62); ctx.lineTo(x, y - h); ctx.lineTo(x + w / 2 + 4, y - 62); ctx.fill();
        ctx.fillStyle = '#ffe08a'; ctx.fillRect(x - 40, y - 52, 26, 20); ctx.fillRect(x + 14, y - 52, 26, 20);
        ctx.fillStyle = '#f2e6c8'; ctx.fillRect(x - 34, y - 30, 68, 14);
        ctx.fillStyle = '#a33b2a'; ctx.font = 'bold 6.5px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('WHO TOOK OUR TRAYS?!', x, y - 20);
        break;
      case 'pole':
        ctx.fillStyle = '#9aa3ad'; ctx.fillRect(x - 3, y - h, 6, h);
        ctx.fillRect(x - 20, y - h, 40, 4);
        ctx.fillStyle = '#d63a2f'; ctx.fillRect(x - 22, y - h + 4, 10, 8); ctx.fillRect(x + 12, y - h + 4, 10, 8);
        break;
      case 'belt':
        ctx.fillStyle = '#3a3a44'; rr(ctx, x - w / 2, y - h, w, h, 30); ctx.fill();
        ctx.fillStyle = '#55555f'; rr(ctx, x - w / 2 + 10, y - h + 10, w - 20, h - 20, 20); ctx.fill();
        ctx.fillStyle = '#2a2a30'; rr(ctx, x - w / 2 + 30, y - h + 26, w - 60, h - 52, 8); ctx.fill();
        for (i = 0; i < 5; i++) { ctx.fillStyle = bright[(i + 2) % 7]; rr(ctx, x - w / 2 + 20 + i * 55, y - h + 13, 26, 14, 3); ctx.fill(); }
        break;
      case 'bags':
        ctx.fillStyle = c1; rr(ctx, x - 22, y - 24, 22, 24, 3); ctx.fill();
        ctx.fillStyle = c2; rr(ctx, x + 2, y - 18, 20, 18, 3); ctx.fill();
        ctx.fillStyle = '#222'; ctx.fillRect(x - 14, y - 28, 6, 4); ctx.fillRect(x + 9, y - 22, 6, 4);
        break;
      case 'bench':
        ctx.fillStyle = '#5b6b7a'; ctx.fillRect(x - w / 2, y - 22, w, 8); ctx.fillRect(x - w / 2, y - 34, w, 6);
        ctx.fillStyle = '#333'; ctx.fillRect(x - w / 2 + 6, y - 14, 4, 14); ctx.fillRect(x + w / 2 - 10, y - 14, 4, 14);
        break;
      case 'carpet':
        var cy0 = pr.top || 0;
        ctx.fillStyle = '#b3122a'; ctx.fillRect(x - w / 2, cy0, w, y - cy0);
        ctx.fillStyle = '#e8c04a'; ctx.fillRect(x - w / 2, cy0, 4, y - cy0); ctx.fillRect(x + w / 2 - 4, cy0, 4, y - cy0);
        break;
      case 'plinth':
        ctx.fillStyle = '#2a2a33'; ctx.fillRect(x - 16, y - 40, 32, 40);
        ctx.fillStyle = '#e8c04a'; ctx.fillRect(x - 18, y - 42, 36, 3);
        ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('STOLEN!', x, y - 46 + Math.sin(t * 4 + x) * 1.5);
        break;
      case 'spot':
        ctx.fillStyle = '#222'; ctx.fillRect(x - 4, y - 40, 8, 40); ctx.fillRect(x - 12, y - 3, 24, 3);
        ctx.fillStyle = '#444'; rr(ctx, x - 12, y - 70, 24, 30, 6); ctx.fill();
        ctx.fillStyle = '#fff6b0'; circle(ctx, x, y - 55, 8);
        break;
    }
    ctx.restore();
  }

  // ---------- backgrounds ----------
  function sky(ctx, W, top, c0, c1) {
    var g = ctx.createLinearGradient(0, 0, 0, top);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, top);
  }
  function banner(ctx, x, y, text, bg, fg, size) {
    ctx.font = 'bold ' + size + 'px "Trebuchet MS", sans-serif';
    var w = ctx.measureText(text).width + size * 1.4;
    ctx.fillStyle = bg; rr(ctx, x - w / 2, y - size, w, size * 1.6, size * 0.3); ctx.fill();
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.fillText(text, x, y + size * 0.35);
  }

  function drawBackground(ctx, scene) {
    var W = scene.w, H = scene.h, lv = scene.level, top = lv.top, id = lv.id;
    var rng = R.makeRng(scene.seed ^ 0x9e3779b9), i, x, y;
    if (id === 'zoo') {
      ctx.fillStyle = '#8cc76a'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#7dba5c'; for (i = 0; i < 700; i++) ctx.fillRect(rng() * W, top + rng() * (H - top), 3, 2);
      ctx.fillStyle = '#e6d6a8';
      ctx.beginPath(); ctx.moveTo(0, H * 0.55); ctx.bezierCurveTo(W * 0.3, H * 0.4, W * 0.6, H * 0.8, W, H * 0.6); ctx.lineTo(W, H * 0.6 + 70); ctx.bezierCurveTo(W * 0.6, H * 0.8 + 70, W * 0.3, H * 0.4 + 70, 0, H * 0.55 + 70); ctx.fill();
      sky(ctx, W, top, '#7cc7f0', '#c8ecff');
      ctx.fillStyle = '#2f7d3a'; for (x = 0; x < W; x += 40) circle(ctx, x + 20, top - 10, 30 + rng() * 10);
      banner(ctx, W / 2, 50, 'CITY ZOO', '#f2e6c8', '#3a6b2a', 34);
    } else if (id === 'library') {
      ctx.fillStyle = '#c99a63'; ctx.fillRect(0, 0, W, H);
      for (y = top; y < H; y += 22) { ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(0, y, W, 1.5); for (x = (y / 22 % 2) * 60; x < W; x += 120) ctx.fillRect(x, y, 1.5, 22); }
      ctx.fillStyle = '#5a3720'; ctx.fillRect(0, 0, W, top);
      for (x = 0; x < W; x += 6 + rng() * 4) { ctx.fillStyle = ['#a33b2a', '#2c3e66', '#2e7d4f', '#c9a54b', '#6d3f20'][Math.floor(rng() * 5)]; var bh = 30 + rng() * 14; ctx.fillRect(x, top - 20 - bh, 5, bh); ctx.fillRect(x, top - 90 - bh * 0.8, 5, bh * 0.8); }
      ctx.fillStyle = '#3e2414'; ctx.fillRect(0, top - 20, W, 20); ctx.fillRect(0, top - 92, W, 6);
      banner(ctx, W / 2, 46, 'QUIET PLEASE', '#f2e6c8', '#5a3720', 28);
      ctx.font = 'bold 18px sans-serif'; ctx.fillStyle = 'rgba(255,240,200,0.8)'; ctx.fillText('🤫', W / 2 - 150, 52); ctx.fillText('🤫', W / 2 + 150, 52);
    } else if (id === 'bakeoff') {
      ctx.fillStyle = '#9fd17a'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#8fc46c'; for (i = 0; i < 600; i++) ctx.fillRect(rng() * W, top + rng() * (H - top), 3, 2);
      sky(ctx, W, top, '#8fd3ff', '#e5f6ff');
      ctx.fillStyle = '#7fb85a'; ctx.beginPath(); ctx.moveTo(0, top); for (x = 0; x <= W; x += 80) ctx.quadraticCurveTo(x + 40, top - 40 - rng() * 30, x + 80, top); ctx.fill();
      for (x = 0; x < W; x += 30) { ctx.fillStyle = ['#d63a2f', '#f1c40f', '#3498db', '#fff'][(x / 30) % 4]; ctx.beginPath(); ctx.moveTo(x, 90); ctx.lineTo(x + 30, 90); ctx.lineTo(x + 15, 108); ctx.fill(); }
      ctx.strokeStyle = '#777'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 90); ctx.lineTo(W, 90); ctx.stroke();
      banner(ctx, W / 2, 46, 'VILLAGE BAKE-OFF', '#fff3c4', '#a33b2a', 30);
    } else if (id === 'museum') {
      for (y = 0; y < H; y += 40) for (x = 0; x < W; x += 40) { ctx.fillStyle = ((x + y) / 40) % 2 ? '#e8e2d6' : '#d8d0c0'; ctx.fillRect(x, y, 40, 40); }
      ctx.fillStyle = '#c9bda6'; ctx.fillRect(0, 0, W, top);
      for (x = 60; x < W; x += 200) { ctx.fillStyle = '#e8e2d6'; ctx.fillRect(x - 14, 30, 28, top - 30); ctx.fillRect(x - 20, 24, 40, 8); ctx.fillRect(x - 20, top - 8, 40, 8); }
      banner(ctx, W / 2, 50, 'MUSEUM OF OLD THINGS', '#5a1f2a', '#f2e6c8', 28);
    } else if (id === 'shop') {
      ctx.fillStyle = '#eef1f4'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#d5dbe1'; ctx.lineWidth = 1;
      for (x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, H); ctx.stroke(); }
      for (y = top; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.fillStyle = '#2e9e57'; ctx.fillRect(0, 0, W, top);
      ctx.fillStyle = '#27874a'; ctx.fillRect(0, top - 30, W, 30);
      banner(ctx, W / 2, 50, 'MEGAMART', '#f1c40f', '#a33b2a', 38);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
      for (x = 120; x < W; x += 260) ctx.fillText(['FRESH', 'TINS', 'BAKERY', 'FROZEN', 'SNACKS', 'TEA'][(x / 260 | 0) % 6], x, top - 10);
    } else if (id === 'funfair') {
      ctx.fillStyle = '#a3c97a'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#c9b48a'; for (i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(rng() * W, top + rng() * (H - top), 160, 60, 0, 0, TAU); ctx.fill(); }
      sky(ctx, W, top, '#ff9a6b', '#ffd59a');
      ctx.strokeStyle = '#7a4a6a'; ctx.lineWidth = 3;
      var fx = W * 0.78, fy = top - 70;
      ctx.beginPath(); ctx.arc(fx, fy, 70, 0, TAU); ctx.stroke();
      for (i = 0; i < 8; i++) { var a = i * TAU / 8; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(a) * 70, fy + Math.sin(a) * 70); ctx.stroke(); ctx.fillStyle = ['#d63a2f', '#3498db', '#f1c40f'][i % 3]; ctx.fillRect(fx + Math.cos(a) * 70 - 6, fy + Math.sin(a) * 70, 12, 9); }
      ctx.beginPath(); ctx.moveTo(fx - 40, top); ctx.lineTo(fx, fy); ctx.lineTo(fx + 40, top); ctx.stroke();
      banner(ctx, W * 0.32, 50, 'SUMMER FUNFAIR', '#7a2a6a', '#ffe9a0', 30);
    } else if (id === 'ski') {
      ctx.fillStyle = '#f4f8fc'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#e3edf6'; for (i = 0; i < 90; i++) { ctx.beginPath(); ctx.ellipse(rng() * W, top + rng() * (H - top), 30 + rng() * 60, 6 + rng() * 10, 0, 0, TAU); ctx.fill(); }
      sky(ctx, W, top, '#5aa8e6', '#cfe8fb');
      ctx.fillStyle = '#8ea9c4'; ctx.beginPath(); ctx.moveTo(0, top); for (x = 0; x <= W; x += 200) { ctx.lineTo(x + 100, top - 80 - rng() * 50); ctx.lineTo(x + 200, top); } ctx.fill();
      ctx.fillStyle = '#fff'; for (x = 0; x <= W; x += 200) { ctx.beginPath(); ctx.moveTo(x + 80, top - 70); ctx.lineTo(x + 100, top - 100); ctx.lineTo(x + 120, top - 70); ctx.fill(); }
      banner(ctx, W * 0.25, 44, 'SNOWY PEAKS', '#a33b2a', '#fff', 26);
    } else if (id === 'airport') {
      ctx.fillStyle = '#d9dde2'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#cdd2d8'; for (y = top; y < H; y += 60) for (x = ((y / 60) % 2) * 60; x < W; x += 120) ctx.fillRect(x, y, 60, 60);
      ctx.fillStyle = '#9ed3ee'; ctx.fillRect(0, 0, W, top);
      ctx.fillStyle = '#5b6b7a'; for (x = 0; x < W; x += 120) ctx.fillRect(x, 0, 6, top);
      ctx.fillRect(0, top - 8, W, 8);
      ctx.fillStyle = '#fff'; ctx.save(); ctx.translate(W * 0.7, 70); ctx.beginPath(); ctx.ellipse(0, 0, 80, 10, 0, 0, TAU); ctx.fill(); ctx.fillRect(-20, -32, 24, 64); ctx.fillRect(-78, -20, 10, 20); ctx.restore();
      ctx.fillStyle = '#1f2430'; rr(ctx, 60, 30, 260, 100, 6); ctx.fill();
      ctx.fillStyle = '#ffd400'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
      ['GATE 4   SUNNY ISLES  BOARDING', 'GATE 5   SNOWVILLE    DELAYED', 'BELT 2   BAGS         RABBITS?'].forEach(function (l, k) { ctx.fillText(l, 72, 58 + k * 26); });
    } else if (id === 'gala') {
      var gg = ctx.createLinearGradient(0, 0, 0, H); gg.addColorStop(0, '#20123a'); gg.addColorStop(1, '#3a1f2a');
      ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,220,120,0.08)'; for (i = 0; i < 400; i++) ctx.fillRect(rng() * W, top + rng() * (H - top), 2, 2);
      ctx.fillStyle = '#2a1a44'; ctx.fillRect(0, 0, W, top);
      for (i = 0; i < 80; i++) { ctx.fillStyle = 'rgba(255,240,180,' + (0.3 + rng() * 0.7) + ')'; star(ctx, rng() * W, rng() * (top - 40), 1 + rng() * 2.5); }
      banner(ctx, W / 2, 70, 'THE GLITTER AWARDS', '#e8c04a', '#2a1a44', 36);
    }
    scene.props.forEach(function (pr) { if (R.PROP_SIZES[pr.type].flat) drawProp(ctx, pr, 0); });
    scene.critters.forEach(function (c) { if (isFlat(c)) drawFlatCritter(ctx, c); });
  }

  function drawOverlay(ctx, scene, t) {
    if (scene.level.id !== 'gala') return;
    var cols = ['rgba(255,80,160,0.09)', 'rgba(80,200,255,0.09)', 'rgba(255,220,80,0.09)'];
    for (var i = 0; i < 5; i++) {
      ctx.fillStyle = cols[i % 3];
      var x0 = scene.w * (0.15 + i * 0.18), sw = Math.sin(t * 0.6 + i) * scene.w * 0.15;
      ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 - 120 + sw, scene.h); ctx.lineTo(x0 + 60 + sw, scene.h); ctx.closePath(); ctx.fill();
    }
  }

  // Depth-sorted list of everything standing up.
  function buildDrawList(scene) {
    var list = [];
    scene.props.forEach(function (pr) { if (!R.PROP_SIZES[pr.type].flat) list.push({ y: pr.y, prop: pr }); });
    scene.people.forEach(function (p) { list.push({ y: p.y, person: p }); });
    scene.critters.forEach(function (c) { if (!isFlat(c)) list.push({ y: c.y, critter: c }); });
    list.sort(function (a, b) { return a.y - b.y; });
    return list;
  }
  // view: optional {x0,y0,x1,y1} in world units, to skip things off screen.
  function drawScene(ctx, scene, list, t, view) {
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (view) {
        var x = it.prop ? it.prop.x : it.person ? it.person.x : it.critter.x;
        if (it.y < view.y0 - 10 || it.y - 200 > view.y1 || x < view.x0 - 160 || x > view.x1 + 160) continue;
      }
      if (it.prop) drawProp(ctx, it.prop, t);
      else if (it.person) drawPerson(ctx, it.person, t);
      else drawCritter(ctx, it.critter, t);
    }
    drawOverlay(ctx, scene, t);
  }

  // A portrait of a look, centred in a canvas. dark = silhouette (locked).
  function drawPortrait(canvas, look, dark) {
    var cx = canvas.getContext('2d');
    cx.clearRect(0, 0, canvas.width, canvas.height);
    var s = canvas.height / 64;
    cx.save();
    var p = Object.assign({ top2: '#fbfbf5', extraColor: '#3b6fd6', hatColor: '#1f1f24', facialColor: '#1a1a1a', pants: '#333', flip: false }, look, { x: 0, y: 0 });
    var dx = p.item === 'trolley' ? -9 : p.item === 'poodle' ? -6 : -2;
    cx.translate(canvas.width / 2 + dx * s, canvas.height - 3 * s);
    cx.scale(s, s);
    drawPerson(cx, p, 0);
    cx.restore();
    if (dark) {
      cx.save(); cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = '#2a2140'; cx.fillRect(0, 0, canvas.width, canvas.height); cx.restore();
    }
  }

  root.StarDraw = {
    drawPerson: drawPerson, drawProp: drawProp, drawCritter: drawCritter, drawBackground: drawBackground,
    buildDrawList: buildDrawList, drawScene: drawScene, drawPortrait: drawPortrait, star: star
  };
})(typeof self !== 'undefined' ? self : this);
