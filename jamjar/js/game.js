/*
 * Jam Jar Jumble: drawing, touch input and screens.
 * All game rules live in rules.js (global JJ); this file only draws and reacts.
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('view'), ctx = canvas.getContext('2d');

  var S = null;              // rules state
  var mode = 'title';        // title | play | sealing | shop | over
  var drag = null;           // { slot, x, y, sx, sy, moved }
  var falling = [];          // fruit dropping into place
  var wobble = {};           // piece id -> time of landing
  var turning = {};          // tray slot -> spin animation start
  var particles = [];
  var sealAnim = null;       // { t, result }
  var armed = null;          // 'masher' when the next basket tap mashes
  var lastTick = 0;
  var shelf = [];            // colours of jars made this run
  var best = 0;
  try { best = +localStorage.getItem('jj.best') || 0; } catch (e) { /* ignore */ }
  var mapSave = { stars: {} };   // best stars per map level
  try { mapSave = JSON.parse(localStorage.getItem('jj.map')) || mapSave; } catch (e) { /* ignore */ }
  function saveMap() { try { localStorage.setItem('jj.map', JSON.stringify(mapSave)); } catch (e) { /* ignore */ } }
  function mapUnlocked() { var n = 1; while (n < JJ.MAP.length && mapSave.stars[n]) n++; return n; }

  var FRUIT_ICON = { berry: '🫐', cherry: '🍒', apricot: '🍑', rhubarb: '🌱', plum: '🟣', pear: '🍐', fig: '🟤', strawberry: '🍓' };
  function fruitLabel(t) { return FRUIT_ICON[t] + ' ' + JJ.FRUITS[t].name; }
  var SIDE_TEXT = {
    order: { ic: '👵', name: 'Grandma\'s order', text: 'Grandma wants some of one fruit in this jar. Fill the order and the goal line, or the jam does not count.' },
    bee: { ic: '🐝', name: 'Bees', text: 'A bee lands on the jar and blocks two columns. Feed it the fruit it asks for (drop it anywhere) and it buzzes off, with 5 seconds back on the lid.' },
    snail: { ic: '🐌', name: 'Snails', text: 'A snail naps at the bottom. Fill the rest of its row and it crawls away, leaving a gap to fill. Do not cover it, or the gap turns into a bubble.' }
  };

  // ------------------------------------------------------------ layout

  var CW = 0, CH = 0, DPR = 1, L = null;
  function resize() {
    var r = canvas.getBoundingClientRect();
    DPR = Math.min(3, window.devicePixelRatio || 1);
    CW = r.width; CH = r.height;
    canvas.width = Math.round(CW * DPR);
    canvas.height = Math.round(CH * DPR);
    layout();
  }
  window.addEventListener('resize', resize);

  function layout() {
    if (!S || !S.jar) { L = null; return; }
    var jar = S.jar, n = S.tray.length;
    var trayH = Math.max(96, Math.min(150, CH * 0.22));
    var shelfH = 34;
    var areaH = CH - trayH - shelfH;
    var lidRoom = 1.5;    // cells of headroom for the hovering lid
    var cell = Math.floor(Math.min((CW - 36) / jar.w, (areaH - 22) / (jar.h + lidRoom), 64));
    var jw = cell * jar.w, jh = cell * jar.h;
    var jx = Math.round((CW - jw) / 2);
    var jy = Math.round(shelfH + (areaH - jh) / 2 + cell * lidRoom * 0.55);
    var slotW = CW / n;
    var tcell = Math.min(slotW / 4.2, (trayH - 26) / 3.4, cell * 0.85);
    L = { cell: cell, jx: jx, jy: jy, jw: jw, jh: jh, trayTop: CH - trayH, trayH: trayH, slotW: slotW, tcell: tcell, shelfH: shelfH };
  }

  // ------------------------------------------------------------ colours

  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var f = function (v) { return Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); };
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  }
  function jamColour(jar) {
    var r = 0, g = 0, b = 0, n = 0;
    jar.grid.forEach(function (row) {
      row.forEach(function (c) {
        if (c && c.type && JJ.FRUITS[c.type]) {
          var v = parseInt(JJ.FRUITS[c.type].color.slice(1), 16);
          r += (v >> 16) & 255; g += (v >> 8) & 255; b += v & 255; n++;
        }
      });
    });
    if (!n) return '#d04060';
    var h = function (v) { return ('0' + Math.round(v / n * 0.85).toString(16)).slice(-2); };
    return '#' + h(r) + h(g) + h(b);
  }

  // ------------------------------------------------------------ drawing fruit

  function rr(x, y, w, h, r) {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** One lumpy fruit: cells are [x, y] in grid units, drawn at (ox, oy) with cell size c. */
  function drawFruit(type, cells, ox, oy, c, opts) {
    opts = opts || {};
    var f = JJ.FRUITS[type], col = f.color;
    var pad = c * 0.06, rad = c * 0.42;
    var has = {};
    cells.forEach(function (q) { has[q[0] + ',' + q[1]] = true; });
    function body() {
      ctx.beginPath();
      cells.forEach(function (q) {
        var x = ox + q[0] * c, y = oy + q[1] * c;
        rr(x + pad, y + pad, c - pad * 2, c - pad * 2, rad);
        if (has[(q[0] + 1) + ',' + q[1]]) ctx.rect(x + c * 0.5, y + pad * 1.6, c, c - pad * 3.2);
        if (has[q[0] + ',' + (q[1] + 1)]) ctx.rect(x + pad * 1.6, y + c * 0.5, c - pad * 3.2, c);
        if (has[(q[0] + 1) + ',' + q[1]] && has[q[0] + ',' + (q[1] + 1)] && has[(q[0] + 1) + ',' + (q[1] + 1)]) ctx.rect(x + c * 0.5, y + c * 0.5, c, c);
      });
    }
    ctx.save();
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    if (opts.ghost) {
      body();
      ctx.fillStyle = opts.bad ? 'rgba(220,60,60,0.35)' : shade(col, 0.55);
      ctx.fill();
      ctx.restore();
      return;
    }
    // shadow
    ctx.save(); ctx.translate(0, c * 0.06); body(); ctx.fillStyle = shade(col, -0.45); ctx.fill(); ctx.restore();
    body();
    var minY = Infinity, maxY = -Infinity;
    cells.forEach(function (q) { minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]); });
    var grad = ctx.createLinearGradient(0, oy + minY * c, 0, oy + (maxY + 1) * c);
    grad.addColorStop(0, shade(col, 0.25)); grad.addColorStop(1, shade(col, -0.15));
    ctx.fillStyle = grad; ctx.fill();

    // details per cell
    cells.forEach(function (q, i) {
      var x = ox + q[0] * c, y = oy + q[1] * c, cx = x + c / 2, cy = y + c / 2;
      // shine
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.ellipse(x + c * 0.33, y + c * 0.3, c * 0.12, c * 0.08, -0.6, 0, 6.3); ctx.fill();
      if (type === 'strawberry' || type === 'fig') {
        ctx.fillStyle = type === 'fig' ? 'rgba(255,220,200,0.6)' : 'rgba(255,240,150,0.9)';
        for (var k = 0; k < 5; k++) {
          var a = k * 1.3 + i, d = c * (0.12 + (k % 3) * 0.08);
          ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d + c * 0.05, c * 0.03, c * 0.045, 0, 0, 6.3); ctx.fill();
        }
      } else if (type === 'rhubarb') {
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = Math.max(1, c * 0.04);
        var horiz = has[(q[0] + 1) + ',' + q[1]] || has[(q[0] - 1) + ',' + q[1]];
        for (var s = -1; s <= 1; s++) {
          ctx.beginPath();
          if (horiz) { ctx.moveTo(x + pad, cy + s * c * 0.16); ctx.lineTo(x + c - pad, cy + s * c * 0.16); }
          else { ctx.moveTo(cx + s * c * 0.16, y + pad); ctx.lineTo(cx + s * c * 0.16, y + c - pad); }
          ctx.stroke();
        }
      } else if (type === 'apricot' || type === 'plum') {
        ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = Math.max(1, c * 0.04);
        ctx.beginPath(); ctx.arc(cx + c * 0.1, cy, c * 0.25, -1.2, 1.2); ctx.stroke();
      } else if (type === 'berry') {
        ctx.fillStyle = shade(col, -0.5);
        ctx.beginPath();
        for (var p = 0; p < 5; p++) {
          var an = p / 5 * 6.283 - 1.57, rx = cx + Math.cos(an) * c * 0.1, ry = cy - c * 0.05 + Math.sin(an) * c * 0.1;
          if (p) ctx.lineTo(rx, ry); else ctx.moveTo(rx, ry);
        }
        ctx.closePath(); ctx.fill();
      }
    });

    // stem and leaf on the top-left-most cell
    var top = cells.slice().sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; })[0];
    var tx = ox + top[0] * c + c / 2, ty = oy + top[1] * c + pad;
    if (type !== 'rhubarb' && type !== 'berry') {
      ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = Math.max(1.5, c * 0.06); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tx, ty + c * 0.08); ctx.quadraticCurveTo(tx + c * 0.04, ty - c * 0.08, tx + c * 0.1, ty - c * 0.14); ctx.stroke();
      ctx.fillStyle = type === 'strawberry' ? '#3f9b3a' : '#6cbf45';
      ctx.beginPath(); ctx.ellipse(tx + c * 0.2, ty - c * 0.06, c * 0.14, c * 0.06, -0.5, 0, 6.3); ctx.fill();
      if (type === 'cherry') {
        // a second stem from the other cherry joining the first
        var other = cells[1];
        var ux = ox + other[0] * c + c / 2, uy = oy + other[1] * c + pad;
        ctx.beginPath(); ctx.moveTo(ux, uy + c * 0.08); ctx.quadraticCurveTo(ux - c * 0.1, uy - c * 0.1, tx + c * 0.1, ty - c * 0.14); ctx.stroke();
      }
    }
    if (opts.tint) {
      ctx.globalAlpha = opts.tintAlpha;
      body(); ctx.fillStyle = opts.tint; ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (opts.mashed) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = 'bold ' + Math.round(c * 0.3) + 'px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('mash', ox + c / 2, oy + c * 0.95);
    }
    ctx.restore();
  }

  // ------------------------------------------------------------ drawing scene

  var bg = null;
  function drawBackground() {
    if (!bg || bg.w !== CW || bg.h !== CH) {
      var c = document.createElement('canvas');
      c.width = Math.round(CW * DPR); c.height = Math.round(CH * DPR);
      var g = c.getContext('2d');
      g.scale(DPR, DPR);
      // wallpaper
      var grad = g.createLinearGradient(0, 0, 0, CH);
      grad.addColorStop(0, '#fbe6cc'); grad.addColorStop(1, '#f3cfa6');
      g.fillStyle = grad; g.fillRect(0, 0, CW, CH);
      g.fillStyle = 'rgba(214,120,90,0.12)';
      for (var y = 0; y < CH; y += 28) for (var x = (y / 28) % 2 ? 14 : 0; x < CW; x += 28) {
        g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill();
      }
      // shelf
      g.fillStyle = '#b8794a'; g.fillRect(0, 26, CW, 8);
      g.fillStyle = '#8f5730'; g.fillRect(0, 34, CW, 3);
      // gingham tablecloth for the basket
      if (L) {
        var t = L.trayTop;
        g.fillStyle = '#fff3f0'; g.fillRect(0, t, CW, CH - t);
        g.fillStyle = 'rgba(214,60,80,0.28)';
        for (var gx = 0; gx < CW; gx += 24) g.fillRect(gx, t, 12, CH - t);
        for (var gy = t; gy < CH; gy += 24) g.fillRect(0, gy, CW, 12);
        // basket
        g.fillStyle = '#c98a4b';
        rrOn(g, 6, t + 8, CW - 12, CH - t - 12, 18); g.fill();
        g.strokeStyle = '#a06a33'; g.lineWidth = 2;
        for (var bx = 16; bx < CW - 10; bx += 14) { g.beginPath(); g.moveTo(bx, t + 10); g.lineTo(bx, CH - 6); g.stroke(); }
        g.fillStyle = '#e8b47a';
        for (var by = t + 18; by < CH - 6; by += 16) g.fillRect(8, by, CW - 16, 6);
        g.strokeStyle = '#8a5528'; g.lineWidth = 4; rrOn(g, 6, t + 8, CW - 12, CH - t - 12, 18); g.stroke();
      }
      bg = { c: c, w: CW, h: CH };
    }
    ctx.drawImage(bg.c, 0, 0, CW, CH);
  }
  function rrOn(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  function drawShelf() {
    for (var i = 0; i < shelf.length && i < 12; i++) {
      var j = shelf[shelf.length - 1 - i];
      var x = CW - 24 - i * 28, y = 4;
      ctx.fillStyle = j.colour; rrOn(ctx, x, y + 4, 18, 18, 4); ctx.fill();
      ctx.fillStyle = j.passed ? '#e8b02a' : '#999'; ctx.fillRect(x - 1, y, 20, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(x + 3, y + 7, 3, 10);
      if (j.stars) {
        ctx.fillStyle = '#fff'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('★'.repeat(j.stars), x + 9, y + 18);
      }
    }
  }

  function jarOutline(jar) {
    var c = L.cell, pts = [], y;
    for (y = 0; y < jar.h; y++) {
      var lx = L.jx + firstCol(jar, y) * c;
      pts.push([lx, L.jy + y * c], [lx, L.jy + (y + 1) * c]);
    }
    for (y = jar.h - 1; y >= 0; y--) {
      var rx = L.jx + (lastCol(jar, y) + 1) * c;
      pts.push([rx, L.jy + (y + 1) * c], [rx, L.jy + y * c]);
    }
    return pts;
  }
  function firstCol(jar, y) { for (var x = 0; x < jar.w; x++) if (jar.grid[y][x] !== -1) return x; return 0; }
  function lastCol(jar, y) { for (var x = jar.w - 1; x >= 0; x--) if (jar.grid[y][x] !== -1) return x; return jar.w - 1; }
  function pathPts(pts, grow) {
    var cx = L.jx + L.jw / 2;
    ctx.beginPath();
    pts.forEach(function (p, i) {
      var x = p[0] + (p[0] < cx ? -grow : grow), y = p[1] + (p[1] > L.jy + 1 ? grow : -grow * 0.2);
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath();
  }

  function drawJar(now) {
    var jar = S.jar, c = L.cell;
    var pts = jarOutline(jar), gw = Math.max(4, c * 0.14);

    // glass back
    ctx.save();
    ctx.lineJoin = 'round';
    pathPts(pts, gw * 0.5);
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill();
    ctx.restore();

    // fill line
    ctx.strokeStyle = 'rgba(180,80,80,0.35)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
    var goalRow = goalRowFor(jar);
    if (goalRow != null && mode === 'play') {
      ctx.beginPath(); ctx.moveTo(L.jx - 4, L.jy + goalRow * c); ctx.lineTo(L.jx + L.jw + 4, L.jy + goalRow * c); ctx.stroke();
    }
    ctx.setLineDash([]);

    // contents
    var sealedT = sealAnim ? Math.min(1, Math.max(0, (sealAnim.t - 0.7) / 0.8)) : 0;
    var groups = {}, x, y;
    for (y = 0; y < jar.h; y++) for (x = 0; x < jar.w; x++) {
      var cell = jar.grid[y][x];
      if (!cell || cell === -1) continue;
      if (cell.snail) {
        drawSnail(L.jx + x * c, L.jy + y * c, c, now);
        continue;
      }
      if (cell.pod) {
        ctx.fillStyle = '#4a2a14';
        ctx.beginPath(); ctx.ellipse(L.jx + x * c + c / 2, L.jy + y * c + c * 0.7, c * 0.4, c * 0.12, 0.2, 0, 6.3); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(L.jx + x * c + c * 0.25, L.jy + y * c + c * 0.64, c * 0.4, 2);
      } else if (cell.syrup) {
        ctx.fillStyle = sealedT > 0 ? sealAnim.colour : 'rgba(240,170,40,0.85)';
        rrOn(ctx, L.jx + x * c + 2, L.jy + y * c + 2, c - 4, c - 4, c * 0.3); ctx.fill();
      } else if (cell.type) {
        (groups[cell.id] = groups[cell.id] || { type: cell.type, cells: [] }).cells.push([x, y]);
      }
    }
    Object.keys(groups).forEach(function (id) {
      if (falling.some(function (f) { return f.id === +id; })) return;
      var g = groups[id];
      var w = wobble[id] ? Math.max(0, 1 - (now - wobble[id]) / 260) : 0;
      ctx.save();
      if (w > 0) {
        var by = L.jy + (Math.max.apply(null, g.cells.map(function (q) { return q[1]; })) + 1) * c;
        ctx.translate(0, by); ctx.scale(1 + w * 0.06, 1 - w * 0.1); ctx.translate(0, -by);
      }
      drawFruit(g.type, g.cells, L.jx, L.jy, c, sealedT > 0 ? { tint: sealAnim.colour, tintAlpha: sealedT * 0.8 } : null);
      ctx.restore();
    });

    // air bubbles
    JJ.bubbles(jar).forEach(function (b) {
      var bx = L.jx + b[0] * c + c / 2, byy = L.jy + b[1] * c + c / 2;
      var pulse = 1 + Math.sin(now / 300 + b[0] * 2 + b[1]) * 0.06;
      ctx.strokeStyle = 'rgba(120,170,210,0.75)'; ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(220,240,255,0.55)';
      ctx.beginPath(); ctx.arc(bx, byy, c * 0.3 * pulse, 0, 6.3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(bx - c * 0.1, byy - c * 0.1, c * 0.06, 0, 6.3); ctx.fill();
    });

    // glass front
    ctx.save();
    ctx.lineJoin = 'round';
    pathPts(pts, gw * 0.5);
    ctx.strokeStyle = 'rgba(150,200,215,0.9)'; ctx.lineWidth = gw; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(1.5, gw * 0.25); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(L.jx + c * 0.18, L.jy + c * 0.4, c * 0.16, L.jh - c * 1.2);
    // rim
    ctx.fillStyle = 'rgba(170,215,228,0.95)';
    rrOn(ctx, L.jx - gw * 1.3, L.jy - gw * 1.1, L.jw + gw * 2.6, gw * 1.3, gw * 0.5); ctx.fill();
    ctx.restore();
  }

  function drawSnail(x, y, c, now) {
    var wig = Math.sin(now / 400) * c * 0.03;
    ctx.fillStyle = '#c8b28a';
    ctx.beginPath(); ctx.ellipse(x + c * 0.5 + wig, y + c * 0.82, c * 0.42, c * 0.13, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#b07040';
    ctx.beginPath(); ctx.arc(x + c * 0.45, y + c * 0.55, c * 0.3, 0, 6.3); ctx.fill();
    ctx.strokeStyle = '#f2c48a'; ctx.lineWidth = Math.max(1.5, c * 0.06);
    ctx.beginPath();
    for (var a = 0; a < 12; a += 0.3) { var rr2 = c * 0.025 * a; ctx.lineTo(x + c * 0.45 + Math.cos(a) * rr2, y + c * 0.55 + Math.sin(a) * rr2); }
    ctx.stroke();
    ctx.strokeStyle = '#8a7350'; ctx.lineWidth = Math.max(1, c * 0.04);
    ctx.beginPath(); ctx.moveTo(x + c * 0.82, y + c * 0.75); ctx.lineTo(x + c * 0.9 + wig, y + c * 0.45); ctx.stroke();
    ctx.fillStyle = '#4a3020'; ctx.beginPath(); ctx.arc(x + c * 0.9 + wig, y + c * 0.44, c * 0.05, 0, 6.3); ctx.fill();
  }

  function drawBee(now) {
    if (!S.bee) return;
    var c = L.cell, cols = S.bee.cols;
    var cx = L.jx + (cols[0] + 1) * c, cy = L.jy - c * 0.55 + Math.sin(now / 180) * c * 0.08;
    // the blocked mouth
    ctx.fillStyle = 'rgba(240,190,40,0.18)';
    ctx.fillRect(L.jx + cols[0] * c, L.jy - c * 1.2, c * 2, c * 1.2);
    // wings
    var flap = Math.abs(Math.sin(now / 40));
    ctx.fillStyle = 'rgba(230,245,255,0.85)'; ctx.strokeStyle = 'rgba(120,160,190,0.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(cx - c * 0.15, cy - c * 0.3, c * 0.22, c * 0.32 * (0.6 + flap * 0.4), -0.4, 0, 6.3); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx + c * 0.15, cy - c * 0.3, c * 0.22, c * 0.32 * (0.6 + flap * 0.4), 0.4, 0, 6.3); ctx.fill(); ctx.stroke();
    // body with stripes
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, c * 0.5, c * 0.32, 0, 0, 6.3); ctx.clip();
    ctx.fillStyle = '#f5c518'; ctx.fillRect(cx - c * 0.5, cy - c * 0.4, c, c * 0.8);
    ctx.fillStyle = '#2b2118';
    for (var i = -1; i <= 1; i++) ctx.fillRect(cx + i * c * 0.26 - c * 0.06, cy - c * 0.4, c * 0.12, c * 0.8);
    ctx.restore();
    ctx.fillStyle = '#2b2118'; ctx.beginPath(); ctx.arc(cx + c * 0.48, cy, c * 0.16, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + c * 0.52, cy - c * 0.04, c * 0.05, 0, 6.3); ctx.fill();
    // speech bubble with the fruit it wants
    var bx = cx + c * 0.95, by = cy - c * 0.65, bw = c * 0.95;
    ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#e0a800'; ctx.lineWidth = 2;
    rrOn(ctx, bx - bw / 2, by - bw / 2, bw, bw, bw * 0.3); ctx.fill(); ctx.stroke();
    var mini = JJ.cellsOf({ type: S.bee.wants, rot: 0 }), sz = JJ.sizeOf(mini), mc = bw * 0.7 / Math.max(sz.w, sz.h);
    drawFruit(S.bee.wants, mini, bx - sz.w * mc / 2, by - sz.h * mc / 2, mc, null);
  }

  function goalRowFor(jar) {
    // the row line above which you need to fill to reach the goal, if rows filled solid
    var need = Math.ceil(jar.capacity * jar.goal), sum = 0;
    for (var y = jar.h - 1; y >= 0; y--) {
      for (var x = 0; x < jar.w; x++) if (jar.grid[y][x] !== -1) sum++;
      if (sum >= need) return y;
    }
    return 0;
  }

  function drawLid(now) {
    var c = L.cell, gw = Math.max(4, c * 0.14);
    var t = S.timeMax ? S.timeLeft / S.timeMax : 0;
    var lift = c * 1.25 * t;
    if (sealAnim) lift = c * 1.25 * Math.max(0, 1 - sealAnim.t / 0.6) * sealAnim.from;
    var shakeX = 0;
    if (mode === 'play' && S.timeLeft < 10) shakeX = Math.sin(now / 40) * (10 - S.timeLeft) * 0.15;
    var lw = L.jw + gw * 3.2, lh = Math.max(12, c * 0.4);
    var lx = L.jx - gw * 1.6 + shakeX, ly = L.jy - gw * 1.1 - lh - lift;
    // gingham cloth cover
    ctx.fillStyle = '#d23a4f';
    rrOn(ctx, lx, ly, lw, lh, lh * 0.35); ctx.fill();
    ctx.save(); rrOn(ctx, lx, ly, lw, lh, lh * 0.35); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    var sq = Math.max(5, lh / 2.5);
    for (var x = lx; x < lx + lw; x += sq * 2) ctx.fillRect(x, ly, sq, lh);
    for (var y = ly; y < ly + lh; y += sq * 2) ctx.fillRect(lx, y, lw, sq);
    ctx.restore();
    ctx.strokeStyle = '#8f1f33'; ctx.lineWidth = 2; rrOn(ctx, lx, ly, lw, lh, lh * 0.35); ctx.stroke();
    // little bow
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.ellipse(lx + lw / 2 - lh * 0.4, ly + lh / 2, lh * 0.4, lh * 0.28, 0.3, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(lx + lw / 2 + lh * 0.4, ly + lh / 2, lh * 0.4, lh * 0.28, -0.3, 0, 6.3); ctx.fill();
  }

  function trayCenter(i) { return { x: L.slotW * (i + 0.5), y: L.trayTop + L.trayH / 2 + 4 }; }

  function drawTray(now) {
    S.tray.forEach(function (p, i) {
      if (!p) return;
      if (drag && drag.slot === i && drag.moved) return;
      var cells = JJ.cellsOf(p), sz = JJ.sizeOf(cells), c = L.tcell;
      var ctr = trayCenter(i);
      ctx.save();
      ctx.translate(ctr.x, ctr.y);
      if (turning[i]) {
        var k = Math.min(1, (now - turning[i].t) / 160);
        ctx.rotate((1 - k) * -Math.PI / 2 * turning[i].dir);
        if (k >= 1) delete turning[i];
      }
      var lift = drag && drag.slot === i ? 1.08 : 1;
      ctx.scale(lift, lift);
      if (armed === 'masher') {
        ctx.strokeStyle = 'rgba(61,155,208,0.9)'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.arc(0, 0, Math.min(L.slotW, L.trayH) * 0.42, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
      }
      drawFruit(p.type, cells, -sz.w * c / 2, -sz.h * c / 2, c, { mashed: p.mashed });
      ctx.restore();
      // can it go anywhere?
      if (!fitsSomewhere(p)) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.arc(ctr.x, ctr.y, Math.min(L.slotW, L.trayH) * 0.38, 0, 6.3); ctx.fill();
      }
    });
  }

  function fitsSomewhere(p) {
    for (var c = 0; c < S.jar.w; c++) if (JJ.dropAt(S.jar, p, c).ok) return true;
    return false;
  }

  /** The column the dragged fruit would drop into, plus where it shows. */
  function dragTarget() {
    var p = S.tray[drag.slot], cells = JJ.cellsOf(p), sz = JJ.sizeOf(cells), c = L.cell;
    var left = drag.x - sz.w * c / 2;
    var top = drag.y - sz.h * c - c * 0.9;    // fruit floats above the finger
    var col = JJ.clampCol(S.jar, p, Math.round((left - L.jx) / c));
    var over = drag.y < L.trayTop - 6;
    // over the jar the fruit hangs just above the rim so the landing spot stays visible
    if (over) top = Math.min(top, L.jy - sz.h * c - c * 0.25);
    return { p: p, cells: cells, sz: sz, left: left, top: top, col: col, over: over, drop: over ? JJ.dropAt(S.jar, p, col) : null };
  }

  function drawDrag() {
    if (!drag || !drag.moved) return;
    var t = dragTarget(), c = L.cell;
    if (t.drop) {
      var d = t.drop;
      if (d.ok) {
        drawFruit(t.p.type, d.cells.map(function (q) { return [q[0] - t.col, q[1] - d.row]; }), L.jx + t.col * c, L.jy + d.row * c, c, { ghost: true });
      } else {
        // poking out of the top: show it red where it would rest
        drawFruit(t.p.type, t.cells, L.jx + t.col * c, L.jy + d.row * c, c, { ghost: true, bad: true });
      }
      // column guide
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(L.jx + t.col * c, L.jy, t.sz.w * c, L.jh);
    }
    drawFruit(t.p.type, t.cells, t.left, t.top, c, { alpha: 0.95 });
  }

  function drawFalling(dt) {
    var c = L.cell;
    falling = falling.filter(function (f) {
      f.v += 3600 * dt; f.y += f.v * dt;
      if (f.y >= f.ty) {
        wobble[f.id] = performance.now();
        SFX.plop(f.cells.length);
        puff(f);
        return false;
      }
      drawFruit(f.type, f.cells, f.x, f.y, c);
      return true;
    });
  }

  function puff(f) {
    var c = L.cell, col = JJ.FRUITS[f.type].color;
    f.cells.forEach(function (q) {
      for (var i = 0; i < 2; i++) {
        particles.push({ x: f.x + (q[0] + Math.random()) * c, y: f.ty + (q[1] + 1) * c, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 140, life: 0.5, col: col, r: 2 + Math.random() * 3 });
      }
    });
  }

  function drawParticles(dt) {
    particles = particles.filter(function (p) {
      p.life -= dt; if (p.life <= 0) return false;
      p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.3); ctx.fill();
      return true;
    });
    ctx.globalAlpha = 1;
  }

  function drawSealLabel() {
    if (!sealAnim || sealAnim.t < 1.2) return;
    var r = sealAnim.result, k = Math.min(1, (sealAnim.t - 1.2) / 0.25);
    var cx = L.jx + L.jw / 2, cy = L.jy + L.jh * 0.55, w = Math.min(L.jw * 0.9, 220), h = 86;
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(-0.04); ctx.scale(k, k);
    ctx.fillStyle = '#fffaf0'; rrOn(ctx, -w / 2, -h / 2, w, h, 12); ctx.fill();
    ctx.strokeStyle = '#d9895b'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4a2a1c'; ctx.font = 'bold 13px sans-serif';
    ctx.fillText(r.passed ? jamName(S.jar) : r.orderMissed ? 'Grandma\'s order is missing' : 'Too runny…', 0, -h / 2 + 22);
    ctx.font = 'bold 28px sans-serif';
    for (var i = 0; i < 3; i++) {
      ctx.fillStyle = i < r.stars && sealAnim.t > 1.4 + i * 0.25 ? '#f0a800' : '#e6d6c4';
      ctx.fillText('★', (i - 1) * 32, 10);
    }
    ctx.fillStyle = r.passed ? '#4a2a1c' : '#c0392b'; ctx.font = 'bold 15px sans-serif';
    ctx.fillText(Math.round(r.fill * 100) + '% full', 0, h / 2 - 12);
    ctx.restore();
  }

  function jamName(jar) {
    var count = {};
    jar.grid.forEach(function (row) { row.forEach(function (c) { if (c && c.type) count[c.type] = (count[c.type] || 0) + 1; }); });
    var top = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; });
    var n = function (k) { return JJ.FRUITS[k].name.replace(/ies$/, 'y').replace(/s$/, ''); };
    if (!top.length) return 'Empty jar';
    if (top.length === 1) return n(top[0]) + ' jam';
    return n(top[0]) + ' & ' + n(top[1]).toLowerCase() + ' jam';
  }

  // ------------------------------------------------------------ main loop

  var prev = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (S && S.jar && L) {
      if (mode === 'play') {
        if (JJ.tick(S, dt)) startSeal('time');
        while (S.events && S.events.length) {
          var ev = S.events.shift();
          if (ev.bee) { toast('🐝 A bee! Feed it ' + fruitLabel(ev.bee.wants) + ' to shoo it', 3000); if (SFX.buzz) SFX.buzz(); else SFX.pick(); }
        }
        var sec = Math.ceil(S.timeLeft);
        if (S.timeLeft < 10 && sec !== lastTick) { lastTick = sec; SFX.tick(); }
      }
      if (sealAnim) {
        var was = sealAnim.t;
        sealAnim.t += dt;
        if (was < 0.6 && sealAnim.t >= 0.6) SFX.lid();
        for (var i = 0; i < 3; i++) {
          var at = 1.4 + i * 0.25;
          if (was < at && sealAnim.t >= at && i < sealAnim.result.stars) SFX.star(i);
        }
        if (was < 1.25 && sealAnim.t >= 1.25 && !sealAnim.result.passed) SFX.sad();
        if (sealAnim.t > 2.6 && mode === 'sealing') showShop();
      }
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      drawBackground();
      drawShelf();
      drawJar(now);
      drawFalling(dt);
      drawLid(now);
      drawBee(now);
      drawTray(now);
      drawDrag();
      drawParticles(dt);
      drawSealLabel();
      updateHud();
    } else {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.fillStyle = '#f6d9b8'; ctx.fillRect(0, 0, CW, CH);
    }
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------ HUD

  var hudCache = '';
  function updateHud() {
    var t = Math.ceil(S.timeLeft);
    var fill = S.jar.filled / S.jar.capacity;
    var key = [S.jarNo, S.hearts, S.coins, t, S.jar.filled, S.tools.masher, S.tools.spoon, S.tools.fresh, S.history.length, armed, mode,
      S.bee ? S.bee.wants : '', S.order ? S.order.got : '', JJ.snailsLeft(S.jar)].join('|');
    if (key === hudCache) return;
    hudCache = key;
    $('hJar').textContent = S.mapLevel ? 'Level ' + S.mapLevel + ' · ' + S.jar.name
      : (S.jarNo > JJ.FAIR_JARS ? 'Endless jar ' : 'Jar ') + S.jarNo + (S.jarNo <= JJ.FAIR_JARS ? ' / ' + JJ.FAIR_JARS : '') + ' · ' + S.jar.name;
    $('hHearts').textContent = '♥'.repeat(Math.max(0, S.hearts));
    $('hHearts').classList.toggle('hidden', !!S.mapLevel);
    $('hCoins').classList.toggle('hidden', !!S.mapLevel);
    var tasks = [];
    if (S.order) tasks.push('<span class="task' + (S.order.got >= S.order.n ? ' done' : '') + '">👵 ' + FRUIT_ICON[S.order.type] + ' ' + Math.min(S.order.got, S.order.n) + '/' + S.order.n + '</span>');
    if (S.bee) tasks.push('<span class="task bee">🐝 wants ' + fruitLabel(S.bee.wants) + '</span>');
    var sn = JJ.snailsLeft(S.jar);
    if (sn) tasks.push('<span class="task">🐌 ' + sn + ' napping</span>');
    $('tasks').innerHTML = tasks.join('');
    $('hCoins').textContent = S.coins;
    $('lidFill').style.width = (S.timeLeft / S.timeMax * 100) + '%';
    $('lidFill').classList.toggle('late', S.timeLeft < 10);
    $('lidText').textContent = mode === 'play' ? 'Lid closes in ' + t + 's' : 'Lid closed';
    var pct = Math.round(fill * 100), goal = Math.round(S.jar.goal * 100);
    $('goalLine').innerHTML = 'Filled <b>' + pct + '%</b> · goal ' + goal + '% · ★★★ at 95%';
    ['masher', 'spoon', 'fresh'].forEach(function (k) {
      var b = document.querySelector('[data-tool="' + k + '"]');
      b.querySelector('b').textContent = S.tools[k] || 0;
      b.disabled = mode !== 'play' || !S.tools[k] || (k === 'spoon' && !S.history.length);
      b.classList.toggle('armed', armed === k);
    });
    $('sealBtn').disabled = mode !== 'play';
  }

  var toastTimer = 0;
  function toast(msg, ms) {
    var el = $('toast');
    el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, ms || 1800);
  }

  // ------------------------------------------------------------ input

  function pos(e) {
    var r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function slotAt(p) {
    if (p.y < L.trayTop) return -1;
    var i = Math.floor(p.x / L.slotW);
    return i >= 0 && i < S.tray.length ? i : -1;
  }

  canvas.addEventListener('pointerdown', function (e) {
    SFX.unlock();
    if (mode !== 'play' || !L) return;
    var p = pos(e), i = slotAt(p);
    if (i < 0 || !S.tray[i]) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    if (armed === 'masher') {
      armed = null;
      if (JJ.useMasher(S, i)) { SFX.squish(); toast('Squashed into a little lump'); }
      return;
    }
    drag = { slot: i, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false, id: e.pointerId };
    SFX.pick();
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var p = pos(e);
    drag.x = p.x; drag.y = p.y;
    if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 12) drag.moved = true;
  });

  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (cancelled) return;
    if (!d.moved) {
      JJ.rotate(S, d.slot, 1);
      turning[d.slot] = { t: performance.now(), dir: 1 };
      SFX.turn();
      return;
    }
    drag = d; var t = dragTarget(); drag = null;
    if (!t.over) return;
    if (!t.drop || !t.drop.ok) { SFX.nope(); toast('That would poke out of the jar'); return; }
    var res = JJ.place(S, d.slot, t.col);
    if (!res.ok) return;
    falling.push({ id: res.piece.id, type: res.piece.type, cells: res.cells.map(function (q) { return [q[0] - t.col, q[1] - res.row]; }),
      x: L.jx + t.col * L.cell, y: Math.min(t.top, L.jy + res.row * L.cell), ty: L.jy + res.row * L.cell, v: 0 });
    if (res.beeFed) { toast('🐝 Yum! The bee buzzes off · +' + JJ.BEE_BONUS + 's', 2200); SFX.coin(); }
    else if (res.snailsFreed && res.snailsFreed.length) { toast('🐌 The snail wakes up and crawls away', 2200); SFX.spoon(); }
    else if (res.order && S.order.got === S.order.n) { toast('👵 Grandma\'s order is in the jar!', 2000); SFX.coin(); }
    hudCache = '';
    if (res.full) { setTimeout(function () { startSeal('full'); }, 350); }
    else if (res.stuck) { setTimeout(function () { if (mode === 'play' && !JJ.canPlaceAny(S)) startSeal('stuck'); }, 450); }
  }
  canvas.addEventListener('pointerup', function (e) { endDrag(e, false); });
  canvas.addEventListener('pointercancel', function (e) { endDrag(e, true); });

  // desktop nicety: right click or R turns the fruit you are holding
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); if (drag) { JJ.rotate(S, drag.slot, 1); SFX.turn(); } });
  window.addEventListener('keydown', function (e) {
    if ((e.key === 'r' || e.key === 'R') && drag && mode === 'play') { JJ.rotate(S, drag.slot, 1); SFX.turn(); }
  });

  document.querySelectorAll('.tool').forEach(function (b) {
    b.addEventListener('click', function () {
      if (mode !== 'play') return;
      var k = b.getAttribute('data-tool');
      if (k === 'masher') {
        armed = armed === 'masher' ? null : 'masher';
        if (armed) toast('Tap a fruit in the basket to squash it');
      } else if (k === 'spoon') {
        if (JJ.useSpoon(S)) { SFX.spoon(); falling = []; }
      } else if (k === 'fresh') {
        if (JJ.useFresh(S)) { SFX.basket(); toast('Fresh fruit!'); }
      }
      hudCache = '';
    });
  });

  $('sealBtn').addEventListener('click', function () { if (mode === 'play') startSeal('button'); });
  $('muteBtn').addEventListener('click', function () {
    SFX.setMuted(!SFX.isMuted());
    $('muteBtn').textContent = SFX.isMuted() ? '×' : '♪';
  });
  $('muteBtn').textContent = SFX.isMuted() ? '×' : '♪';

  // ------------------------------------------------------------ flow

  function startSeal(why) {
    if (mode !== 'play') return;
    drag = null; armed = null; falling = [];
    var from = S.timeMax ? S.timeLeft / S.timeMax : 0;
    var colour = jamColour(S.jar);
    var res = JJ.seal(S);
    shelf.push({ colour: colour, stars: res.stars, passed: res.passed });
    mode = 'sealing';
    sealAnim = { t: 0, result: res, from: from, colour: colour };
    if (why === 'stuck') toast('No fruit fits any more, on goes the lid');
    else if (why === 'time') toast('Time! The lid comes down');
    else if (why === 'full') toast('Packed to the brim!');
    hudCache = '';
  }

  function labelHtml(r, name) {
    var st = '';
    for (var i = 0; i < 3; i++) st += i < r.stars ? '★' : '<span class="off">★</span>';
    return '<div class="label"><div class="jn">Jar ' + r.jarNo + ' · ' + name + '</div><div class="st">' + st + '</div>' +
      '<div class="pc' + (r.passed ? '' : ' bad') + '">' + Math.round(r.fill * 100) + '% full' + (r.passed ? '' : ' (needed ' + Math.round(r.goal * 100) + '%)') + '</div></div>';
  }

  function showShop() {
    if (S.mapLevel) { showLevelDone(); return; }
    var r = S.lastResult, name = r.passed ? jamName(S.jar) : 'Runny jam';
    saveBest();
    if (S.phase === 'over') { showOver(name); return; }
    mode = 'shop';
    var lines = [];
    lines.push(['Jam made', r.sweetness + ' sweetness']);
    if (r.syrup.length) lines.push(['Syrup filled', r.syrup.length + ' bubbles']);
    if (r.bubbles) lines.push(['Air bubbles left', r.bubbles]);
    if (r.perfect) lines.push(['Not a single gap!', '+3 coins']);
    lines.push(['Coins earned', '+' + r.coins]);
    if (!r.passed) lines.push(['Too runny for the fair', '−1 ♥']);
    $('result').innerHTML = labelHtml(r, name) + '<div class="lines">' +
      lines.map(function (l) { return '<div class="line"><span>' + l[0] + '</span><b>' + l[1] + '</b></div>'; }).join('') + '</div>';
    $('wonBanner').classList.toggle('hidden', !r.justWon);
    if (r.justWon) SFX.fanfare();
    renderShop();
    $('shop').classList.remove('hidden');
    $('shop').scrollTop = 0;
  }

  function renderShop() {
    $('sCoins').textContent = S.coins;
    $('offers').innerHTML = '';
    if (!S.offers.length) $('offers').innerHTML = '<p class="small">The stall is sold out.</p>';
    S.offers.forEach(function (id) {
      var it = JJ.ITEMS[id];
      var el = document.createElement('div');
      el.className = 'offer';
      var kind = it.kind === 'perk' ? 'keeps' : it.kind === 'tool' ? 'tool, you have ' + (S.tools[id] || 0) : 'heart';
      el.innerHTML = '<div class="tx"><div class="nm">' + it.name + '<span class="kind">' + kind + '</span></div><div class="ds">' + it.desc + '</div></div>';
      var b = document.createElement('button');
      b.textContent = '● ' + it.cost;
      b.disabled = S.coins < it.cost || !JJ.available(S, id);
      b.addEventListener('click', function () {
        if (JJ.buy(S, id)) { SFX.coin(); renderShop(); }
      });
      el.appendChild(b);
      $('offers').appendChild(el);
    });
    var owned = Object.keys(S.perks).map(function (k) { return '<span>' + JJ.ITEMS[k].name + '</span>'; });
    $('owned').innerHTML = owned.length ? 'Your kitchen: ' + owned.join('') : '';
    $('rerollBtn').textContent = 'New stock (● ' + JJ.rerollCost(S) + ')';
    $('rerollBtn').disabled = S.coins < JJ.rerollCost(S);
    var next = JJ.levelFor(S.jarNo + 1, JJ.rng(1));
    $('nextInfo').textContent = S.jarNo < JJ.FAIR_JARS
      ? 'Next: ' + JJ.JARS[next.jar].name + ', fill ' + Math.round(next.goal * 100) + '%' + (next.pods ? ', with vanilla pods at the bottom' : '') + '. ♥ ' + S.hearts
      : 'Endless jars: the goal creeps up a little each time. ♥ ' + S.hearts;
  }

  $('rerollBtn').addEventListener('click', function () { if (JJ.reroll(S)) { SFX.coin(); renderShop(); } });
  $('nextBtn').addEventListener('click', function () {
    $('shop').classList.add('hidden');
    JJ.nextJar(S);
    beginJar();
  });

  function showOver(name) {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    mode = 'over';
    var r = S.lastResult;
    $('result2').innerHTML = labelHtml(r, name);
    $('overText').innerHTML = 'You made <b>' + S.jarNo + '</b> jars and earned <b>' + S.stars + '</b> stars.<br>Total sweetness: <b>' + S.sweetness + '</b>' +
      (S.won ? '<br>You won the County Fair!' : '') + '<br>Best: ' + best;
    $('over').classList.remove('hidden');
  }

  function saveBest() {
    if (S.sweetness > best) {
      best = S.sweetness;
      try { localStorage.setItem('jj.best', String(best)); } catch (e) { /* ignore */ }
    }
  }

  function beginJar() {
    mode = 'play';
    sealAnim = null; falling = []; wobble = {}; drag = null; armed = null;
    lastTick = 0;
    layout(); bg = null; hudCache = '';
    if (S.mapLevel) toast('Level ' + S.mapLevel + ': fill it to ' + Math.round(S.jar.goal * 100) + '%', 2200);
    else if (S.jarNo === 1) toast('Drag fruit into the jar · tap to turn it', 3200);
    else if (S.jar.goal) toast(S.jar.name + ': fill it to ' + Math.round(S.jar.goal * 100) + '%', 2200);
  }

  // ------------------------------------------------------------ level map

  function sidesOf(lv) {
    var out = [];
    if (lv.order) out.push('order');
    if (lv.bees) out.push('bee');
    if (lv.snails) out.push('snail');
    return out;
  }

  function showMap() {
    mode = 'map';
    ['title', 'over', 'shop', 'lvl'].forEach(function (id) { $(id).classList.add('hidden'); });
    $('hud').classList.add('hidden'); $('tools').classList.add('hidden');
    $('map').classList.remove('hidden');
    var path = $('path'); path.innerHTML = '';
    var W = path.clientWidth || 360, gap = 96, n = JJ.MAP.length, H = n * gap + 120;
    var open = mapUnlocked(), total = 0;
    var pts = [];
    for (var i = 0; i < n; i++) {
      var y = H - 70 - i * gap, x = W / 2 + Math.sin(i * 0.9) * W * 0.3;
      pts.push([x, y]);
    }
    var svg = '<svg id="pathSvg" width="' + W + '" height="' + H + '"><path d="M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') +
      '" fill="none" stroke="#fff6dc" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 22"/></svg>';
    path.innerHTML = '<div style="position:relative;height:' + H + 'px">' + svg + '</div>';
    var inner = path.firstChild;
    JJ.MAP.forEach(function (lv, i) {
      var k = i + 1, st = mapSave.stars[k] || 0;
      total += st;
      var b = document.createElement('button');
      b.className = 'node' + (st ? ' done' : '') + (k > open ? ' locked' : '') + (k === open && !st ? ' current' : '');
      b.style.left = pts[i][0] + 'px'; b.style.top = pts[i][1] + 'px';
      var sides = sidesOf(lv).map(function (sd) { return SIDE_TEXT[sd].ic; }).join('');
      b.innerHTML = (k > open ? '🔒' : k) + (sides && k <= open ? '<span class="ic">' + sides + '</span>' : '') +
        (st ? '<span class="st">' + '★★★'.slice(0, st) + '<span class="off">' + '★★★'.slice(st) + '</span></span>' : '');
      b.disabled = k > open;
      b.addEventListener('click', function () { SFX.unlock(); SFX.pick(); showLevelIntro(k); });
      inner.appendChild(b);
    });
    $('mapStars').textContent = '★ ' + total + ' / ' + n * 3;
    var cur = pts[Math.min(open, n) - 1];
    path.scrollTop = Math.max(0, cur[1] - path.clientHeight * 0.6);
  }

  function showLevelIntro(k) {
    var lv = JJ.MAP[k - 1];
    $('lvlTitle').textContent = 'Level ' + k + ' · ' + JJ.JARS[lv.jar].name;
    var html = '<p>Fill it to <b>' + Math.round(lv.goal * 100) + '%</b> before the lid comes down.</p>';
    if (lv.pods) html += '<div class="side"><span class="ic">🌿</span><div><b>Vanilla pods</b><br>' + lv.pods + ' at the bottom make the floor bumpy.</div></div>';
    sidesOf(lv).forEach(function (sd) {
      var t = SIDE_TEXT[sd], extra = '';
      if (sd === 'order') extra = ' This time: <b>' + lv.order.n + ' × ' + fruitLabel(lv.order.type) + '</b>.';
      if (sd === 'bee') extra = ' ' + lv.bees.length + ' bee' + (lv.bees.length > 1 ? 's' : '') + ' today.';
      if (sd === 'snail') extra = ' ' + lv.snails + ' snail' + (lv.snails > 1 ? 's' : '') + ' today.';
      html += '<div class="side' + (lv.intro === sd ? ' new' : '') + '"><span class="ic">' + t.ic + '</span><div><b>' + (lv.intro === sd ? 'New! ' : '') + t.name + '</b><br>' + t.text + extra + '</div></div>';
    });
    var st = mapSave.stars[k] || 0;
    if (st) html += '<p class="small">Your best: ' + '★★★'.slice(0, st) + '</p>';
    $('lvlBody').innerHTML = html;
    lvlButtons([['Back', showMap], ['Play', function () { startLevel(k); }, true]]);
    $('lvl').classList.remove('hidden');
  }

  function lvlButtons(list) {
    var row = $('lvlBtns'); row.innerHTML = '';
    list.forEach(function (b) {
      var e = document.createElement('button');
      e.textContent = b[0]; if (b[2]) e.className = 'big';
      e.addEventListener('click', function () { SFX.unlock(); b[1](); });
      row.appendChild(e);
    });
  }

  function startLevel(k) {
    S = JJ.newLevel(k, (Math.random() * 1e9) >>> 0);
    shelf = [];
    ['title', 'over', 'shop', 'map', 'lvl'].forEach(function (id) { $(id).classList.add('hidden'); });
    $('hud').classList.remove('hidden');
    $('tools').classList.remove('hidden');
    resize();
    beginJar();
  }

  function showLevelDone() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    mode = 'lvldone';
    var r = S.lastResult, k = S.mapLevel;
    var before = mapSave.stars[k] || 0;
    if (r.stars > before) { mapSave.stars[k] = r.stars; saveMap(); }
    var stars = '';
    for (var i = 0; i < 3; i++) stars += i < r.stars ? '★' : '<span class="off">★</span>';
    $('lvlTitle').textContent = r.passed ? 'Level ' + k + ' done!' : 'Not quite…';
    var why = r.passed ? jamName(S.jar) + ', ' + Math.round(r.fill * 100) + '% full.'
      : r.orderMissed ? 'Grandma wanted ' + r.order.n + ' × ' + fruitLabel(r.order.type) + ' and got ' + r.order.got + '.'
      : 'Only ' + Math.round(r.fill * 100) + '% full, the line was ' + Math.round(r.goal * 100) + '%.';
    var extra = [];
    if (r.beesFed) extra.push('🐝 ' + r.beesFed + ' bee' + (r.beesFed > 1 ? 's' : '') + ' fed');
    if (r.bubbles) extra.push(r.bubbles + ' air bubble' + (r.bubbles > 1 ? 's' : ''));
    $('lvlBody').innerHTML = '<div class="lvl-stars">' + stars + '</div><p>' + why + '</p>' + (extra.length ? '<p class="small">' + extra.join(' · ') + '</p>' : '') +
      (r.passed && k === JJ.MAP.length ? '<p><b>That was the last jar on the path. Blue ribbon!</b></p>' : '');
    var btns = [['Map', showMap], ['Again', function () { startLevel(k); }, !r.passed]];
    if (r.passed && k < JJ.MAP.length) btns.push(['Next', function () { showLevelIntro(k + 1); }, true]);
    lvlButtons(btns);
    $('lvl').classList.remove('hidden');
    if (r.passed && k === JJ.MAP.length) SFX.fanfare();
  }

  $('mapBtn').addEventListener('click', function () { SFX.unlock(); showMap(); });
  $('mapHome').addEventListener('click', function () { $('map').classList.add('hidden'); $('title').classList.remove('hidden'); mode = 'title'; });

  function startRun() {
    S = JJ.newRun((Math.random() * 1e9) >>> 0);
    shelf = [];
    JJ.startJar(S);
    ['title', 'over', 'shop', 'map', 'lvl'].forEach(function (id) { $(id).classList.add('hidden'); });
    $('hud').classList.remove('hidden');
    $('tools').classList.remove('hidden');
    resize();
    beginJar();
  }

  $('startBtn').addEventListener('click', function () { SFX.unlock(); startRun(); });
  $('againBtn').addEventListener('click', startRun);
  $('bestLine').textContent = best ? 'Best sweetness: ' + best : 'Made for phones. Works with a mouse too.';

  resize();
  requestAnimationFrame(frame);

  // for screenshots and debugging
  window.JJGame = { state: function () { return S; }, start: startRun, layout: function () { return L; }, level: startLevel, map: showMap };
})();
