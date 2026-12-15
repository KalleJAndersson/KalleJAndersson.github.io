/* Find Dermot: everything is drawn in code, no image files. */
(function (root) {
  'use strict';
  var R = root.DermotRules;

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
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // Person drawn with feet at (0,0), about 46 units tall.
  function drawPerson(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.flip) ctx.scale(-1, 1);

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 3, 0, 0, Math.PI * 2); ctx.fill();

    // held item behind (balloon string goes up)
    if (p.item === 'balloon') {
      ctx.strokeStyle = '#555'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(8, -17); ctx.lineTo(11, -50); ctx.stroke();
      ctx.fillStyle = p.itemColor;
      ctx.beginPath(); ctx.ellipse(11, -55, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
    }

    // legs + shoes
    ctx.fillStyle = p.pants;
    ctx.fillRect(-5, -15, 4, 14);
    ctx.fillRect(1, -15, 4, 14);
    ctx.fillStyle = '#2a2220';
    ctx.fillRect(-6, -2, 5, 2.5);
    ctx.fillRect(1, -2, 5, 2.5);

    // arms (behind body edges)
    var armCol = p.topStyle === 'cardigan' || p.topStyle === 'twotone' ? p.top : p.top;
    ctx.fillStyle = armCol;
    rr(ctx, -10, -28, 4, 13, 2); ctx.fill();
    rr(ctx, 6, -28, 4, 13, 2); ctx.fill();
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(-8, -14.5, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -14.5, 2, 0, Math.PI * 2); ctx.fill();

    // body
    if (p.topStyle === 'cardigan') {
      ctx.fillStyle = p.top2;
      rr(ctx, -7, -29, 14, 16, 3); ctx.fill();
      ctx.fillStyle = p.top;
      rr(ctx, -7, -29, 5, 16, 2); ctx.fill();
      rr(ctx, 2, -29, 5, 16, 2); ctx.fill();
      ctx.fillStyle = shade(p.top, -60);
      ctx.fillRect(2.6, -25, 1, 1); ctx.fillRect(2.6, -21, 1, 1); ctx.fillRect(2.6, -17, 1, 1);
    } else if (p.topStyle === 'twotone') {
      ctx.fillStyle = p.top;
      rr(ctx, -7, -29, 14, 16, 3); ctx.fill();
      ctx.fillStyle = p.top2;
      ctx.fillRect(-7, -21, 14, 4);
    } else {
      ctx.fillStyle = p.top;
      rr(ctx, -7, -29, 14, 16, 3); ctx.fill();
    }

    // held items in front
    if (p.item === 'mug') {
      ctx.fillStyle = p.isDermot ? '#b23a2e' : p.itemColor;
      ctx.fillRect(8.5, -19, 4, 4.5);
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(12.8, -16.8, 1.4, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      if (p.isDermot) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(10, -20); ctx.quadraticCurveTo(9, -22, 10.5, -23.5); ctx.quadraticCurveTo(12, -25, 10.5, -26.5); ctx.stroke();
      }
    } else if (p.item === 'bag') {
      ctx.fillStyle = p.itemColor;
      rr(ctx, -13, -16, 6, 7, 1.5); ctx.fill();
    } else if (p.item === 'icecream') {
      ctx.fillStyle = '#d9a35b';
      ctx.beginPath(); ctx.moveTo(7, -16); ctx.lineTo(10, -16); ctx.lineTo(8.5, -11); ctx.fill();
      ctx.fillStyle = '#f7b6c9';
      ctx.beginPath(); ctx.arc(8.5, -17, 2, 0, Math.PI * 2); ctx.fill();
    } else if (p.item === 'phone') {
      ctx.fillStyle = '#222';
      ctx.fillRect(7, -19, 3, 5);
    }

    // neck + head
    ctx.fillStyle = p.skin;
    ctx.fillRect(-2, -32, 4, 4);
    ctx.beginPath(); ctx.arc(0, -36, 6.5, 0, Math.PI * 2); ctx.fill();

    // hair (hidden under most hats, still shows at the sides)
    if (p.hairStyle !== 'bald' || p.hat === 'none') {
      ctx.fillStyle = p.hair;
      if (p.hairStyle === 'bald') {
        ctx.fillRect(-6.6, -37, 1.6, 3); ctx.fillRect(5, -37, 1.6, 3);
      } else {
        ctx.beginPath(); ctx.arc(0, -37.5, 6.8, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
        ctx.fillRect(-6.8, -38, 2, 5);
        if (p.hairStyle === 'long') { ctx.fillRect(-7, -38, 3, 11); ctx.fillRect(4, -38, 3, 11); }
        if (p.hairStyle === 'bun') { ctx.beginPath(); ctx.arc(-4, -44, 2.8, 0, Math.PI * 2); ctx.fill(); }
        if (p.hairStyle === 'curly') {
          for (var c = -5; c <= 5; c += 2.5) { ctx.beginPath(); ctx.arc(c, -42.5, 2.3, 0, Math.PI * 2); ctx.fill(); }
        }
      }
    }

    // beard
    if (p.beard) {
      ctx.fillStyle = p.beardColor;
      ctx.beginPath();
      ctx.moveTo(-6.3, -36);
      ctx.quadraticCurveTo(-6, -27.5, 0, -27);
      ctx.quadraticCurveTo(6, -27.5, 6.3, -36);
      ctx.quadraticCurveTo(0, -32, -6.3, -36);
      ctx.fill();
    }

    // eyes + glasses
    ctx.fillStyle = '#222';
    if (p.glasses === 'shades') {
      ctx.fillRect(-5, -38.5, 10, 2.6);
    } else {
      ctx.fillRect(-2.8, -37.6, 1.2, 1.4);
      ctx.fillRect(1.8, -37.6, 1.2, 1.4);
      if (p.glasses === 'round') {
        ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(-2.2, -37, 2.1, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(2.4, -37, 2.1, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-0.1, -37.2); ctx.lineTo(0.3, -37.2); ctx.stroke();
      }
    }
    if (!p.beard) {
      ctx.strokeStyle = 'rgba(80,30,20,0.7)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(0.3, -33.5, 1.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }

    // hats
    var hc = p.hatColor;
    if (p.hat === 'bucket') {
      ctx.fillStyle = hc;
      ctx.beginPath();
      ctx.moveTo(-5.5, -46); ctx.lineTo(5.5, -46); ctx.lineTo(7, -40.5); ctx.lineTo(-7, -40.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(hc, -25);
      ctx.beginPath(); ctx.ellipse(0, -40.3, 10.5, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.isDermot ? '#f08a24' : shade(hc, 40);
      ctx.fillRect(-6.2, -42.5, 12.4, 1.4);
    } else if (p.hat === 'cap') {
      ctx.fillStyle = hc;
      ctx.beginPath(); ctx.arc(0, -39.5, 6.8, Math.PI, 0); ctx.fill();
      ctx.fillRect(3, -40.5, 7, 1.8);
    } else if (p.hat === 'beanie') {
      ctx.fillStyle = hc;
      ctx.beginPath(); ctx.arc(0, -39.5, 7, Math.PI, 0); ctx.fill();
      ctx.fillStyle = shade(hc, -30);
      ctx.fillRect(-7, -41, 14, 2.6);
      ctx.fillStyle = shade(hc, 60);
      ctx.beginPath(); ctx.arc(0, -47, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (p.hat === 'sunhat') {
      ctx.fillStyle = '#e9d39a';
      ctx.beginPath(); ctx.ellipse(0, -40.5, 12.5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -41, 5.5, Math.PI, 0); ctx.fill();
      ctx.fillStyle = hc; ctx.fillRect(-5.5, -42.5, 11, 1.5);
    } else if (p.hat === 'headband') {
      ctx.fillStyle = hc; ctx.fillRect(-6.8, -41.5, 13.6, 2);
    }
    ctx.restore();
  }

  function drawProp(ctx, pr) {
    var s = R.PROP_SIZES[pr.type], x = pr.x, y = pr.y, w = s.w, h = s.h;
    var rng = R.makeRng(pr.seed);
    var bright = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6', '#e67e22', '#1abc9c'];
    var c1 = bright[Math.floor(rng() * bright.length)], c2 = bright[Math.floor(rng() * bright.length)];
    ctx.save();
    switch (pr.type) {
      case 'towel':
        ctx.fillStyle = c1; ctx.fillRect(x - w / 2, y - h, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        for (var i = 0; i < 3; i++) ctx.fillRect(x - w / 2 + 6 + i * 14, y - h, 5, h);
        break;
      case 'umbrella':
        ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(x, y, 30, 8, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#ddd'; ctx.fillRect(x - 1.5, y - 62, 3, 62);
        for (var k = 0; k < 6; k++) {
          ctx.fillStyle = k % 2 ? c1 : '#fff7e0';
          ctx.beginPath(); ctx.moveTo(x, y - h);
          var a0 = Math.PI + (k / 6) * Math.PI, a1 = Math.PI + ((k + 1) / 6) * Math.PI;
          ctx.lineTo(x + Math.cos(a0) * w / 2, y - 58 + Math.sin(a0) * -2);
          ctx.lineTo(x + Math.cos(a1) * w / 2, y - 58 + Math.sin(a1) * -2);
          ctx.closePath(); ctx.fill();
        }
        break;
      case 'sandcastle':
        ctx.fillStyle = '#d8b66a';
        ctx.fillRect(x - 18, y - 16, 36, 16);
        ctx.fillRect(x - 18, y - 26, 10, 10); ctx.fillRect(x + 8, y - 26, 10, 10); ctx.fillRect(x - 5, y - 30, 10, 14);
        ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x, y - 40); ctx.lineTo(x + 7, y - 36); ctx.lineTo(x, y - 34); ctx.fill();
        break;
      case 'palm':
        ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y - 60, x + 4, y - 110); ctx.stroke();
        ctx.fillStyle = '#2f8f3a';
        for (var f = 0; f < 6; f++) {
          var ang = (f / 6) * Math.PI * 2;
          ctx.beginPath(); ctx.ellipse(x + 4 + Math.cos(ang) * 18, y - 112 + Math.sin(ang) * 8, 22, 6, ang, 0, 7); ctx.fill();
        }
        break;
      case 'stall':
        ctx.fillStyle = '#8b6a4a'; ctx.fillRect(x - w / 2 + 4, y - 70, 5, 70); ctx.fillRect(x + w / 2 - 9, y - 70, 5, 70);
        ctx.fillStyle = '#a0785a'; ctx.fillRect(x - w / 2, y - 34, w, 34);
        // produce on the counter
        for (var q = 0; q < 14; q++) {
          ctx.fillStyle = bright[Math.floor(rng() * bright.length)];
          ctx.beginPath(); ctx.arc(x - w / 2 + 8 + q * 8.5, y - 36, 4, 0, 7); ctx.fill();
        }
        for (var st = 0; st < 8; st++) {
          ctx.fillStyle = st % 2 ? c1 : c2 === c1 ? '#fff3c4' : c2;
          ctx.fillRect(x - w / 2 - 4 + st * (w + 8) / 8, y - h, (w + 8) / 8, 24);
        }
        break;
      case 'crates':
        ctx.fillStyle = '#b48650'; ctx.fillRect(x - 20, y - 18, 20, 18); ctx.fillRect(x, y - 18, 20, 18); ctx.fillRect(x - 10, y - 30, 20, 12);
        ctx.strokeStyle = '#7a5a33'; ctx.lineWidth = 1;
        ctx.strokeRect(x - 20, y - 18, 20, 18); ctx.strokeRect(x, y - 18, 20, 18); ctx.strokeRect(x - 10, y - 30, 20, 12);
        break;
      case 'fountain':
        ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.ellipse(x, y - 18, 75, 22, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#5fb7e5'; ctx.beginPath(); ctx.ellipse(x, y - 22, 64, 16, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#9aa3ad'; ctx.fillRect(x - 6, y - 62, 12, 42);
        ctx.fillStyle = 'rgba(200,235,255,0.8)'; ctx.beginPath(); ctx.ellipse(x, y - 64, 16, 6, 0, 0, 7); ctx.fill();
        break;
      case 'lamp':
        ctx.fillStyle = '#2d2d35'; ctx.fillRect(x - 2, y - 84, 4, 84); ctx.fillRect(x - 6, y - 4, 12, 4);
        ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(x, y - 86, 6, 0, 7); ctx.fill();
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
        ctx.beginPath(); ctx.arc(x, y - 12, 12, 0, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y - 32, 9, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f08a24'; ctx.beginPath(); ctx.moveTo(x, y - 33); ctx.lineTo(x + 8, y - 31.5); ctx.lineTo(x, y - 30.5); ctx.fill();
        ctx.fillStyle = '#222'; ctx.fillRect(x - 7, y - 43, 14, 2); ctx.fillRect(x - 5, y - 50, 10, 8);
        break;
      case 'rink':
        ctx.fillStyle = '#cfeaf7'; ctx.beginPath(); ctx.ellipse(x, y - h / 2, w / 2, h / 2, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#8fb9d1'; ctx.lineWidth = 4; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
        for (var sk = 0; sk < 5; sk++) { ctx.beginPath(); ctx.arc(x - 60 + sk * 30, y - h / 2, 30 + sk * 6, 0.2, 1.4); ctx.stroke(); }
        break;
      case 'cocoa':
        ctx.fillStyle = '#7b4a2a'; ctx.fillRect(x - 40, y - 60, 80, 60);
        ctx.fillStyle = '#5a341c'; ctx.beginPath(); ctx.moveTo(x - 46, y - 58); ctx.lineTo(x, y - 80); ctx.lineTo(x + 46, y - 58); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 46, y - 60, 92, 4);
        ctx.fillStyle = '#ffd77a'; ctx.fillRect(x - 30, y - 50, 60, 18);
        ctx.fillStyle = '#5a341c'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('COCOA', x, y - 37);
        break;
      case 'speaker':
        ctx.fillStyle = '#16161c'; ctx.fillRect(x - w / 2, y - h, w, h);
        ctx.fillStyle = '#33333d';
        for (var sp = 0; sp < 3; sp++) { ctx.beginPath(); ctx.arc(x, y - h + 22 + sp * 38, 15, 0, 7); ctx.fill(); }
        break;
      case 'tower':
        ctx.strokeStyle = '#9a9aa8'; ctx.lineWidth = 2;
        ctx.strokeRect(x - 14, y - h, 28, h);
        for (var tw = 0; tw < 8; tw++) { ctx.beginPath(); ctx.moveTo(x - 14, y - h + tw * 20); ctx.lineTo(x + 14, y - h + (tw + 1) * 20); ctx.stroke(); }
        ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(x, y - h - 4, 7, 0, 7); ctx.fill();
        break;
      case 'foodtruck':
        ctx.fillStyle = c1; rr(ctx, x - 70, y - 70, 140, 62, 8); ctx.fill();
        ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - 50, y - 58, 70, 24);
        ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x - 44, y - 8, 9, 0, 7); ctx.arc(x + 44, y - 8, 9, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(pick2(rng, ['TACOS', 'CHIPS', 'NOODLES', 'WAFFLES']), x - 15, y - 42);
        break;
    }
    ctx.restore();
  }
  function pick2(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

  // Ground and scenery that sits behind everybody.
  function drawBackground(ctx, scene) {
    var W = R.WORLD.w, H = R.WORLD.h, id = scene.level.id;
    var rng = R.makeRng(scene.seed ^ 0x9e3779b9);
    var i;
    if (id === 'beach') {
      ctx.fillStyle = '#f0d9a0'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#e6c98a';
      for (i = 0; i < 500; i++) ctx.fillRect(rng() * W, rng() * H, 2, 2);
      var g = ctx.createLinearGradient(0, 0, 0, 210);
      g.addColorStop(0, '#2a7fc0'); g.addColorStop(1, '#5cc0e0');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 190);
      for (i = W; i >= 0; i -= 40) ctx.quadraticCurveTo(i - 20, 205 + Math.sin(i) * 6, i - 40, 192);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
      for (i = 0; i < 40; i++) { var wx = rng() * W, wy = 20 + rng() * 150; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 10, wy - 4, wx + 20, wy); ctx.stroke(); }
    } else if (id === 'market') {
      ctx.fillStyle = '#b9b2a5'; ctx.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 14) {
        for (var x = (y / 14) % 2 ? 0 : 12; x < W; x += 24) {
          ctx.fillStyle = rng() < 0.5 ? '#aea697' : '#c4bdb0';
          rr(ctx, x, y, 22, 12, 3); ctx.fill();
        }
      }
      ctx.fillStyle = '#c9a77d'; ctx.fillRect(0, 0, W, 90);
      for (i = 0; i < 16; i++) {
        ctx.fillStyle = ['#d98a6a', '#e7c27a', '#9fb5c9', '#c9d6a3'][i % 4];
        ctx.fillRect(i * 100, 0, 96, 95);
        ctx.fillStyle = '#4a3b2e';
        ctx.fillRect(i * 100 + 18, 20, 18, 26); ctx.fillRect(i * 100 + 60, 20, 18, 26); ctx.fillRect(i * 100 + 38, 58, 20, 37);
      }
    } else if (id === 'snow') {
      ctx.fillStyle = '#eef5fb'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#dbe7f2';
      for (i = 0; i < 80; i++) { ctx.beginPath(); ctx.ellipse(rng() * W, rng() * H, 30 + rng() * 60, 6 + rng() * 10, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#c9dbe9'; ctx.fillRect(0, 0, W, 70);
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 80); for (i = 0; i <= W; i += 50) ctx.quadraticCurveTo(i + 25, 100, i + 50, 80); ctx.stroke();
      for (i = 25; i < W; i += 50) { ctx.fillStyle = ['#f1c40f', '#e74c3c', '#2ecc71', '#3498db'][(i / 50 | 0) % 4]; ctx.beginPath(); ctx.arc(i, 90, 4, 0, 7); ctx.fill(); }
    } else if (id === 'festival') {
      var fg = ctx.createLinearGradient(0, 0, 0, H);
      fg.addColorStop(0, '#1b1233'); fg.addColorStop(1, '#3d2a1f');
      ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#4a3a2a';
      for (i = 0; i < 600; i++) ctx.fillRect(rng() * W, 260 + rng() * (H - 260), 2, 2);
      // stage
      ctx.fillStyle = '#26262e'; ctx.fillRect(300, 40, 1000, 190);
      ctx.fillStyle = '#3a3a46'; ctx.fillRect(280, 200, 1040, 40);
      ctx.fillStyle = '#0f0f14'; ctx.fillRect(330, 60, 940, 140);
      ctx.fillStyle = '#ffcc33'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('THE TEABAGS', 800, 120);
      ctx.fillStyle = '#ff6b9a'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('live tonight', 800, 148);
      // band silhouettes
      for (i = 0; i < 4; i++) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(560 + i * 160, 172, 9, 0, 7); ctx.fill(); ctx.fillRect(552 + i * 160, 180, 16, 22); }
    }
    // flat props sit on the ground under everyone
    scene.props.forEach(function (pr) { if (R.PROP_SIZES[pr.type].flat) drawProp(ctx, pr); });
  }

  function drawOverlay(ctx, scene) {
    if (scene.level.id !== 'festival') return;
    var cols = ['rgba(255,80,160,0.10)', 'rgba(80,200,255,0.10)', 'rgba(255,220,80,0.10)'];
    for (var i = 0; i < 6; i++) {
      ctx.fillStyle = cols[i % 3];
      var x0 = 340 + i * 180;
      ctx.beginPath(); ctx.moveTo(x0, 60); ctx.lineTo(x0 - 220 + (i % 2) * 300, 1000); ctx.lineTo(x0 - 40 + (i % 2) * 300, 1000); ctx.closePath(); ctx.fill();
    }
  }

  // Depth-sorted list of everything standing up.
  function buildDrawList(scene) {
    var list = [];
    scene.props.forEach(function (pr) { if (!R.PROP_SIZES[pr.type].flat) list.push({ y: pr.y, prop: pr }); });
    scene.people.forEach(function (p) { list.push({ y: p.y, person: p }); });
    list.sort(function (a, b) { return a.y - b.y; });
    return list;
  }

  function drawScene(ctx, scene, list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].prop) drawProp(ctx, list[i].prop);
      else drawPerson(ctx, list[i].person);
    }
    drawOverlay(ctx, scene);
  }

  root.DermotDraw = {
    drawPerson: drawPerson,
    drawProp: drawProp,
    drawBackground: drawBackground,
    buildDrawList: buildDrawList,
    drawScene: drawScene
  };
})(typeof self !== 'undefined' ? self : this);
