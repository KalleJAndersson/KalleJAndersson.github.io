/*
 * The Lamplighter of Königsberg: drawing the towns on a canvas.
 *
 * Map space is 100 wide and 140 tall. Water everywhere, river banks at the
 * top and bottom, islands as snowy blobs, and bridges drawn only over the
 * water between two pieces of land. Each bridge has a lantern in the middle.
 */
(function (root) {
  'use strict';

  var MW = 100, MH = 140;
  var TOP_SHORE = 20, BOTTOM_SHORE = 120;
  var LANE = 11;

  function seeded(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function hash(str) { var h = 7; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100003; return h; }

  // ---------- geometry ----------

  function nodeById(level, id) {
    for (var i = 0; i < level.nodes.length; i++) if (level.nodes[i].id === id) return level.nodes[i];
    return null;
  }

  function wobble(n, ang) {
    var s = hash(n.id + (n.name || ''));
    return 1 + 0.07 * Math.sin(ang * 3 + s) + 0.04 * Math.sin(ang * 5 + s * 1.7) + 0.03 * Math.sin(ang * 7 + s * 0.3);
  }

  function inLand(n, x, y) {
    if (n.kind === 'bank') return n.side === 'top' ? y < TOP_SHORE + 0.5 * Math.sin(x * 0.3) : y > BOTTOM_SHORE + 0.5 * Math.sin(x * 0.3);
    var dx = x - n.x, dy = y - n.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    return d < n.r * wobble(n, Math.atan2(dy, dx)) * 0.97;
  }

  function anchor(n, toward, shift) {
    if (n.kind !== 'bank') return { x: n.x, y: n.y };
    var x = (toward.kind === 'bank' ? 50 : toward.x) + shift;
    return { x: x, y: n.side === 'top' ? TOP_SHORE - 8 : BOTTOM_SHORE + 8 };
  }

  // Every crossing on the map: level edges, then build sites.
  function layout(level) {
    var items = [];
    level.edges.forEach(function (e, i) { items.push({ key: 'edge:' + i, from: 'edge', i: i, a: e[0], b: e[1], kind: e[2] || 'bridge' }); });
    if (level.build) level.build.sites.forEach(function (e, i) { items.push({ key: 'site:' + i, from: 'site', i: i, a: e[0], b: e[1], kind: e[2] || 'bridge', site: true }); });
    var groups = {};
    items.forEach(function (it) {
      var k = it.a < it.b ? it.a + '|' + it.b : it.b + '|' + it.a;
      (groups[k] = groups[k] || []).push(it);
    });
    Object.keys(groups).forEach(function (k) {
      var g = groups[k];
      g.forEach(function (it, j) { it.lane = (j - (g.length - 1) / 2) * LANE; });
    });
    items.forEach(function (it) { geometry(level, it); });
    var byKey = {};
    items.forEach(function (it) { byKey[it.key] = it; });
    return { items: items, byKey: byKey };
  }

  function geometry(level, it) {
    var na = nodeById(level, it.a), nb = nodeById(level, it.b);
    // direction from a to b, using island centres or the bank shore
    var pa0 = anchor(na, nb, 0), pb0 = anchor(nb, na, 0);
    var dx = pb0.x - pa0.x, dy = pb0.y - pa0.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
    var px = -dy / len, py = dx / len;
    // keep the lane side the same whichever way the pair is listed
    var sign = it.a < it.b ? 1 : -1;
    var lane = it.lane * sign;
    var pa = anchor(na, nb, na.kind === 'bank' ? lane * px : 0), pb = anchor(nb, na, nb.kind === 'bank' ? lane * px : 0);
    if (na.kind !== 'bank') { pa.x += px * lane * 0.45; pa.y += py * lane * 0.45; }
    if (nb.kind !== 'bank') { pb.x += px * lane * 0.45; pb.y += py * lane * 0.45; }
    var cx = (pa.x + pb.x) / 2 + px * lane * 0.9, cy = (pa.y + pb.y) / 2 + py * lane * 0.9;
    var pts = [];
    var STEPS = 60;
    for (var s = 0; s <= STEPS; s++) {
      var t = s / STEPS, u = 1 - t;
      pts.push({ x: u * u * pa.x + 2 * u * t * cx + t * t * pb.x, y: u * u * pa.y + 2 * u * t * cy + t * t * pb.y });
    }
    var i0 = 0, i1 = STEPS;
    while (i0 < STEPS && inLand(na, pts[i0].x, pts[i0].y)) i0++;
    while (i1 > 0 && inLand(nb, pts[i1].x, pts[i1].y)) i1--;
    i0 = Math.max(0, i0 - 2); i1 = Math.min(STEPS, i1 + 2);
    it.full = pts;
    it.pts = pts.slice(i0, i1 + 1);
    it.mid = pts[Math.round((i0 + i1) / 2)];
    var m0 = pts[Math.max(0, Math.round((i0 + i1) / 2) - 2)], m1 = pts[Math.min(STEPS, Math.round((i0 + i1) / 2) + 2)];
    it.dir = Math.atan2(m1.y - m0.y, m1.x - m0.x);
    it.endA = pts[i0]; it.endB = pts[i1];
  }

  function distToPolyline(pts, x, y) {
    var best = Infinity;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      var vx = b.x - a.x, vy = b.y - a.y, wx = x - a.x, wy = y - a.y;
      var l2 = vx * vx + vy * vy || 1;
      var t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / l2));
      var dx = a.x + vx * t - x, dy = a.y + vy * t - y;
      best = Math.min(best, Math.sqrt(dx * dx + dy * dy));
    }
    return best;
  }

  // Where the lamplighter stands on a piece of land, arriving by `item`.
  function standPoint(level, nodeId, item) {
    var n = nodeById(level, nodeId);
    if (n.kind !== 'bank') return { x: n.x, y: n.y + 2 };
    if (item) {
      var end = item.a === nodeId ? item.endA : item.endB;
      return { x: end.x, y: n.side === 'top' ? TOP_SHORE - 4 : BOTTOM_SHORE + 4 };
    }
    return { x: 50, y: n.side === 'top' ? TOP_SHORE - 4 : BOTTOM_SHORE + 4 };
  }

  // ---------- board ----------

  function createBoard(canvas) {
    var ctx = canvas.getContext('2d');
    var dpr = 1, cw = 0, ch = 0, scale = 1, ox = 0, oy = 0;
    var view = null;        // { level, lay, ... } set by setView
    var snow = [];
    var sparks = [];
    var anim = null;        // lamplighter crossing animation
    var litAt = {};         // key -> time lit (for the flare)
    var lastT = 0;

    for (var i = 0; i < 70; i++) snow.push({ x: seeded(i) * MW, y: seeded(i + 0.3) * MH, s: 0.3 + seeded(i + 0.7) * 0.8, v: 2 + seeded(i + 0.1) * 4 });

    function resize() {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, root.devicePixelRatio || 1);
      var w = Math.max(1, Math.round(rect.width * dpr)), h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      cw = w; ch = h;
      // a view may ask to show only part of the map height (the town does)
      var y0 = view && view.frame ? view.frame[0] : 0, y1 = view && view.frame ? view.frame[1] : MH;
      scale = Math.min(cw / MW, ch / (y1 - y0));
      ox = (cw - MW * scale) / 2; oy = (ch - (y1 - y0) * scale) / 2 - y0 * scale;
    }

    function toMap(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var x = (clientX - rect.left) * dpr, y = (clientY - rect.top) * dpr;
      return { x: (x - ox) / scale, y: (y - oy) / scale };
    }

    function toClient(x, y) {
      var rect = canvas.getBoundingClientRect();
      return { x: rect.left + (ox + x * scale) / dpr, y: rect.top + (oy + y * scale) / dpr };
    }

    function setView(v) {
      var prevLevel = view && view.level;
      view = v;
      if (!prevLevel || prevLevel !== v.level) {
        view.lay = layout(v.level);
        litAt = {}; anim = null; sparks = [];
      } else view.lay = view.lay || layout(v.level);
    }

    function layoutOf() { return view && view.lay; }

    // What is under a tap: a crossing (by key), or a land.
    function hitTest(clientX, clientY) {
      if (!view) return null;
      var p = toMap(clientX, clientY);
      var best = null, bestD = 8;
      view.lay.items.forEach(function (it) {
        if (view.hidden && view.hidden(it)) return;
        var d = distToPolyline(it.pts, p.x, p.y);
        if (d < bestD) { bestD = d; best = it; }
      });
      var land = null;
      view.level.nodes.forEach(function (n) { if (inLand(n, p.x, p.y)) land = n; });
      return { item: best, itemDist: bestD, land: land, x: p.x, y: p.y };
    }

    // ---------- drawing helpers ----------

    function X(x) { return ox + x * scale; }
    function Y(y) { return oy + y * scale; }
    function U(v) { return v * scale; }

    function drawWater(t) {
      var g = ctx.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, '#16213d'); g.addColorStop(0.5, '#1d2c4c'); g.addColorStop(1, '#141c34');
      ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      // slow ripples
      ctx.strokeStyle = 'rgba(160,190,230,0.07)';
      ctx.lineWidth = Math.max(1, U(0.25));
      for (var k = 0; k < 26; k++) {
        var yy = (k * 6.1 + t * 0.9) % (MH + 10) - 5;
        var xx = (seeded(k) * 90 + Math.sin(t * 0.3 + k) * 4);
        ctx.beginPath();
        ctx.moveTo(X(xx), Y(yy));
        ctx.quadraticCurveTo(X(xx + 4), Y(yy - 0.6), X(xx + 9 + seeded(k + 2) * 6), Y(yy));
        ctx.stroke();
      }
    }

    function mapLeft() { return Math.floor(-ox / scale / 2) * 2 - 4; }
    function mapRight() { return MW + Math.ceil(ox / scale / 2) * 2 + 4; }

    // Put a bank's name where no bridge lands.
    function bankLabelX(n) {
      var ends = [];
      view.lay.items.forEach(function (it) {
        if (it.a === n.id) ends.push(it.endA.x);
        if (it.b === n.id) ends.push(it.endB.x);
      });
      var best = 50, bestD = -1;
      [50, 32, 68, 18, 82].forEach(function (x) {
        var d = ends.reduce(function (m, e) { return Math.min(m, Math.abs(e - x)); }, 99);
        if (d > bestD + 4) { bestD = d; best = x; }
      });
      return best;
    }

    function houseRow(seed, y0, y1, flip) {
      // little gabled houses along a bank, windows lit
      var x = mapLeft();
      var k = 0;
      while (x < mapRight()) {
        var w = 7 + seeded(seed + k) * 5, h = 5 + seeded(seed + k + 0.5) * 5;
        var base = flip ? y0 : y1;
        var dir = flip ? 1 : -1;
        var hue = ['#6b4a3a', '#7a5540', '#5e4a5a', '#80604a', '#56463e'][Math.floor(seeded(seed + k + 0.2) * 5)];
        ctx.fillStyle = hue;
        ctx.fillRect(X(x), Y(flip ? base : base - h), U(w - 0.6), U(h));
        // roof
        ctx.fillStyle = '#e9eef5';
        ctx.beginPath();
        if (!flip) {
          ctx.moveTo(X(x - 0.6), Y(base - h)); ctx.lineTo(X(x + w / 2 - 0.3), Y(base - h - 3.4)); ctx.lineTo(X(x + w), Y(base - h));
        } else {
          ctx.moveTo(X(x - 0.6), Y(base + h)); ctx.lineTo(X(x + w / 2 - 0.3), Y(base + h + 3.4)); ctx.lineTo(X(x + w), Y(base + h));
        }
        ctx.fill();
        // windows
        for (var wi = 0; wi < 2; wi++) {
          if (seeded(seed + k * 3 + wi) < 0.3) continue;
          var wx = x + 1.3 + wi * (w / 2 - 0.4), wy = flip ? base + h * 0.35 : base - h * 0.65;
          ctx.fillStyle = 'rgba(255,200,110,0.95)';
          ctx.fillRect(X(wx), Y(wy), U(1.5), U(1.7));
        }
        x += w + 0.4; k++;
      }
    }

    function drawBank(n, t) {
      var top = n.side === 'top';
      ctx.save();
      ctx.beginPath();
      if (top) {
        ctx.moveTo(0, 0); ctx.lineTo(cw, 0); ctx.lineTo(cw, Y(TOP_SHORE));
        for (var x = mapRight(); x >= mapLeft(); x -= 2) ctx.lineTo(X(x), Y(TOP_SHORE + 0.5 * Math.sin(x * 0.3)));
        ctx.lineTo(0, Y(TOP_SHORE));
      } else {
        ctx.moveTo(0, ch); ctx.lineTo(cw, ch); ctx.lineTo(cw, Y(BOTTOM_SHORE));
        for (var x2 = mapRight(); x2 >= mapLeft(); x2 -= 2) ctx.lineTo(X(x2), Y(BOTTOM_SHORE + 0.5 * Math.sin(x2 * 0.3)));
        ctx.lineTo(0, Y(BOTTOM_SHORE));
      }
      ctx.closePath();
      ctx.fillStyle = '#d9e0ea'; ctx.fill();
      ctx.restore();
      // quay wall
      ctx.strokeStyle = '#7b7f8f'; ctx.lineWidth = U(1.4);
      ctx.beginPath();
      var q0 = mapLeft();
      for (var q = q0; q <= mapRight(); q += 2) {
        var yy = (top ? TOP_SHORE : BOTTOM_SHORE) + 0.5 * Math.sin(q * 0.3);
        if (q === q0) ctx.moveTo(X(q), Y(yy)); else ctx.lineTo(X(q), Y(yy));
      }
      ctx.stroke();
      // cobble lane
      ctx.fillStyle = 'rgba(150,140,130,0.25)';
      ctx.fillRect(0, Y(top ? TOP_SHORE - 6 : BOTTOM_SHORE + 1.5), cw, U(4));
      if (top) houseRow(11, 0, TOP_SHORE - 7, false);
      else houseRow(29, 0, BOTTOM_SHORE + 19, false);
      label(n.name, bankLabelX(n), top ? TOP_SHORE - 3.6 : BOTTOM_SHORE + 3.6, true);
    }

    function blobPath(n, grow) {
      ctx.beginPath();
      for (var a = 0; a <= 48; a++) {
        var ang = a / 48 * Math.PI * 2;
        var r = (n.r + grow) * wobble(n, ang);
        var x = n.x + Math.cos(ang) * r, y = n.y + Math.sin(ang) * r;
        if (a === 0) ctx.moveTo(X(x), Y(y)); else ctx.lineTo(X(x), Y(y));
      }
      ctx.closePath();
    }

    function drawIsland(n) {
      // reflection / shadow
      ctx.save();
      ctx.translate(0, U(1.2));
      blobPath(n, 0.6); ctx.fillStyle = 'rgba(5,10,25,0.45)'; ctx.fill();
      ctx.restore();
      blobPath(n, 0); ctx.fillStyle = '#7b7f8f'; ctx.fill();
      blobPath(n, -1.1); ctx.fillStyle = '#dfe5ee'; ctx.fill();
      // a little snowy texture
      var s = hash(n.id + n.name);
      ctx.fillStyle = 'rgba(160,170,190,0.25)';
      for (var i = 0; i < 6; i++) {
        var a = seeded(s + i) * Math.PI * 2, r = seeded(s + i + 0.5) * n.r * 0.7;
        ctx.beginPath(); ctx.arc(X(n.x + Math.cos(a) * r), Y(n.y + Math.sin(a) * r), U(0.6 + seeded(s + i + 0.2)), 0, Math.PI * 2); ctx.fill();
      }
      if (n.inn) drawInn(n.x, n.y - n.r * 0.35);
      else if (n.church) drawChurch(n.x, n.y - n.r * 0.3);
      else drawCottages(n, s);
      label(n.name, n.x, n.y + n.r * 0.62, false);
    }

    function drawCottage(x, y, w, h, hue, lit) {
      ctx.fillStyle = hue;
      ctx.fillRect(X(x - w / 2), Y(y - h), U(w), U(h));
      ctx.fillStyle = '#f4f7fb';
      ctx.beginPath(); ctx.moveTo(X(x - w / 2 - 0.6), Y(y - h)); ctx.lineTo(X(x), Y(y - h - w * 0.5)); ctx.lineTo(X(x + w / 2 + 0.6), Y(y - h)); ctx.fill();
      if (lit) {
        ctx.fillStyle = 'rgba(255,205,120,0.95)';
        ctx.fillRect(X(x - w * 0.22), Y(y - h * 0.65), U(w * 0.18), U(h * 0.3));
        ctx.fillRect(X(x + w * 0.05), Y(y - h * 0.65), U(w * 0.18), U(h * 0.3));
      }
    }

    function drawCottages(n, s) {
      var count = n.r >= 11 ? 2 : 1;
      for (var i = 0; i < count; i++) {
        var x = n.x + (count === 1 ? 0 : (i === 0 ? -n.r * 0.3 : n.r * 0.32));
        var y = n.y - n.r * 0.12 - (i % 2) * 1.2;
        var hue = ['#6b4a3a', '#7a5540', '#5e4a5a', '#80604a'][Math.floor(seeded(s + i) * 4)];
        drawCottage(x, y, 4.6, 3.6, hue, seeded(s + i + 0.4) > 0.2);
      }
      if (n.r >= 10) {
        // a fir tree
        var tx = n.x + (seeded(s + 9) > 0.5 ? 1 : -1) * n.r * 0.62, ty = n.y - n.r * 0.05;
        ctx.fillStyle = '#2f5a4a';
        ctx.beginPath(); ctx.moveTo(X(tx), Y(ty - 4.2)); ctx.lineTo(X(tx - 1.7), Y(ty)); ctx.lineTo(X(tx + 1.7), Y(ty)); ctx.fill();
        ctx.fillStyle = '#eef3f8';
        ctx.beginPath(); ctx.moveTo(X(tx), Y(ty - 4.2)); ctx.lineTo(X(tx - 0.8), Y(ty - 2.4)); ctx.lineTo(X(tx + 0.8), Y(ty - 2.4)); ctx.fill();
      }
    }

    function drawInn(x, y) {
      drawCottage(x, y + 2.2, 7, 4.6, '#8a4b35', true);
      // hanging sign
      ctx.strokeStyle = '#3b2a22'; ctx.lineWidth = U(0.3);
      ctx.beginPath(); ctx.moveTo(X(x + 3.6), Y(y - 1)); ctx.lineTo(X(x + 5.4), Y(y - 1)); ctx.stroke();
      ctx.fillStyle = '#e2b24f'; ctx.fillRect(X(x + 4.3), Y(y - 0.9), U(1.6), U(1.4));
      // warm door glow
      var g = ctx.createRadialGradient(X(x), Y(y + 1.6), 0, X(x), Y(y + 1.6), U(5));
      g.addColorStop(0, 'rgba(255,190,100,0.45)'); g.addColorStop(1, 'rgba(255,190,100,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X(x), Y(y + 1.6), U(5), 0, Math.PI * 2); ctx.fill();
      // chimney smoke
      var t = lastT;
      for (var i = 0; i < 4; i++) {
        var p = ((t * 0.25 + i / 4) % 1);
        ctx.fillStyle = 'rgba(230,235,245,' + (0.35 * (1 - p)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(X(x + 2.2 + Math.sin(p * 5 + i) * 0.8), Y(y - 3.6 - p * 6), U(0.7 + p * 1.2), 0, Math.PI * 2); ctx.fill();
      }
    }

    function drawChurch(x, y) {
      ctx.fillStyle = '#9b8a7a';
      ctx.fillRect(X(x - 3.6), Y(y - 1), U(7.2), U(4.4));
      ctx.fillRect(X(x - 1.2), Y(y - 6.5), U(2.4), U(5.6));
      ctx.fillStyle = '#4c6a7a';
      ctx.beginPath(); ctx.moveTo(X(x - 1.5), Y(y - 6.5)); ctx.lineTo(X(x), Y(y - 10)); ctx.lineTo(X(x + 1.5), Y(y - 6.5)); ctx.fill();
      ctx.fillStyle = '#f4f7fb';
      ctx.beginPath(); ctx.moveTo(X(x - 4.1), Y(y - 1)); ctx.lineTo(X(x), Y(y - 3)); ctx.lineTo(X(x + 4.1), Y(y - 1)); ctx.fill();
      ctx.fillStyle = 'rgba(255,205,120,0.95)';
      ctx.beginPath(); ctx.arc(X(x), Y(y + 0.8), U(0.9), 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(X(x - 0.4), Y(y - 4.5), U(0.8), U(1.2));
    }

    function label(text, x, y, onBank) {
      if (!text) return;
      var size = Math.max(10, U(2.6));
      ctx.font = 'italic ' + size + 'px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var w = ctx.measureText(text).width;
      ctx.fillStyle = onBank ? 'rgba(233,226,212,0.9)' : 'rgba(251,243,228,0.82)';
      roundRect(X(x) - w / 2 - U(1), Y(y) - size * 0.62, w + U(2), size * 1.24, size * 0.6);
      ctx.fill();
      ctx.fillStyle = '#3b2a22';
      ctx.fillText(text, X(x), Y(y) + 0.5);
    }

    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    function strokePts(pts, width, color, dash) {
      ctx.beginPath();
      pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(X(p.x), Y(p.y)); else ctx.lineTo(X(p.x), Y(p.y)); });
      ctx.lineWidth = U(width); ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (dash) ctx.setLineDash(dash.map(U)); else ctx.setLineDash([]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // state: 'dark' | 'lit' | 'ghost' | 'closed' | 'new'
    function drawCrossing(it, st, t, glow) {
      var pts = it.pts;
      if (st === 'ghost') {
        strokePts(pts, 4.2, 'rgba(240,220,170,0.10)');
        strokePts(pts, 3.6, 'rgba(240,220,170,0.55)', [1.4, 1.4]);
        plusMark(it.mid);
        return;
      }
      if (it.kind === 'ferry') { drawFerry(it, st, t, glow); return; }
      // shadow on the water
      ctx.save(); ctx.translate(0, U(1.3));
      strokePts(pts, 5, 'rgba(5,10,25,0.45)');
      ctx.restore();
      var deck = st === 'closed' ? '#6f6a66' : st === 'new' || it.site ? '#b08a5f' : '#b9aa98';
      strokePts(pts, 5, '#5f5850');
      strokePts(pts, 4.1, deck);
      strokePts(pts, 1.4, st === 'closed' ? '#6f6a66' : it.site ? '#c9a274' : '#cfc2b2');
      // snow on deck
      strokePts(pts, 1.1, 'rgba(244,248,252,0.7)', [0.6, 1.8]);
      if (glow) {
        var a = 0.35 + 0.25 * Math.sin(t * 4);
        strokePts(pts, 6.2, 'rgba(255,214,120,' + a.toFixed(3) + ')');
        strokePts(pts, 4.1, deck);
        strokePts(pts, 1.4, it.site ? '#c9a274' : '#cfc2b2');
      }
      if (it.kind === 'oneway') arrows(it, st);
      if (st === 'closed') { barrier(it.mid, it.dir); return; }
      lantern(it.mid, it.dir, st === 'lit', t, it.key);
    }

    function drawFerry(it, st, t, glow) {
      strokePts(it.pts, 0.5, 'rgba(220,200,160,0.65)', [0.8, 0.8]);
      if (glow) strokePts(it.pts, 3.4, 'rgba(255,214,120,' + (0.25 + 0.2 * Math.sin(t * 4)).toFixed(3) + ')');
      var m = it.mid;
      var bob = Math.sin(t * 2 + it.i) * 0.3;
      ctx.save();
      ctx.translate(X(m.x), Y(m.y + bob));
      ctx.rotate(it.dir);
      ctx.fillStyle = '#6b4a30';
      ctx.beginPath();
      ctx.moveTo(U(-3.4), U(-1.2)); ctx.lineTo(U(3.4), U(-1.2)); ctx.lineTo(U(2.4), U(1.2)); ctx.lineTo(U(-2.4), U(1.2)); ctx.closePath(); ctx.fill();
      ctx.restore();
      lantern({ x: m.x, y: m.y + bob - 0.6 }, 0, st === 'lit', t, it.key, 0.8);
    }

    function plusMark(m) {
      ctx.fillStyle = 'rgba(30,40,60,0.75)';
      ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), U(2.4), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f4d68a'; ctx.lineWidth = U(0.5);
      ctx.beginPath(); ctx.moveTo(X(m.x - 1.2), Y(m.y)); ctx.lineTo(X(m.x + 1.2), Y(m.y)); ctx.moveTo(X(m.x), Y(m.y - 1.2)); ctx.lineTo(X(m.x), Y(m.y + 1.2)); ctx.stroke();
    }

    function arrows(it, st) {
      var pts = it.pts, n = pts.length;
      [0.3, 0.72].forEach(function (f) {
        var i = Math.max(1, Math.min(n - 2, Math.round(f * (n - 1))));
        var a = pts[i - 1], b = pts[i + 1];
        var ang = Math.atan2(b.y - a.y, b.x - a.x);
        ctx.save(); ctx.translate(X(pts[i].x), Y(pts[i].y)); ctx.rotate(ang);
        ctx.strokeStyle = st === 'lit' ? '#7a4f12' : '#3c3530'; ctx.lineWidth = U(0.6); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(U(-0.8), U(-1.2)); ctx.lineTo(U(0.6), 0); ctx.lineTo(U(-0.8), U(1.2)); ctx.stroke();
        ctx.restore();
      });
    }

    function barrier(m, dir) {
      ctx.save(); ctx.translate(X(m.x), Y(m.y)); ctx.rotate(dir + Math.PI / 2);
      ctx.fillStyle = '#c0392b'; ctx.fillRect(U(-3), U(-0.7), U(6), U(1.4));
      ctx.fillStyle = '#f4f0e8';
      for (var k = -2; k <= 2; k += 2) ctx.fillRect(U(k - 0.5), U(-0.7), U(1), U(1.4));
      ctx.restore();
    }

    function lantern(m, dir, on, t, key, size) {
      size = size || 1;
      var flare = litAt[key] ? Math.max(0, 1 - (t - litAt[key]) / 0.8) : 0;
      var x = m.x + Math.cos(dir + Math.PI / 2) * 2.4 * (size === 1 ? 1 : 0), y = m.y + Math.sin(dir + Math.PI / 2) * 2.4 * (size === 1 ? 1 : 0);
      if (on) {
        var flick = 0.9 + 0.1 * Math.sin(t * 9 + hash(key)) * Math.sin(t * 5.3);
        var R = U((7 + flare * 8) * size) * flick;
        var g = ctx.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), R);
        g.addColorStop(0, 'rgba(255,225,150,0.75)'); g.addColorStop(0.35, 'rgba(255,190,90,0.25)'); g.addColorStop(1, 'rgba(255,170,60,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X(x), Y(y), R, 0, Math.PI * 2); ctx.fill();
        // reflection streak in the water
        ctx.fillStyle = 'rgba(255,200,110,0.16)';
        ctx.fillRect(X(x - 0.5), Y(y + 1.5), U(1), U(5 + Math.sin(t * 2 + hash(key)) * 1));
      }
      // post
      ctx.strokeStyle = '#2b2522'; ctx.lineWidth = U(0.45 * size);
      ctx.beginPath(); ctx.moveTo(X(x), Y(y + 0.2)); ctx.lineTo(X(x), Y(y - 2.6 * size)); ctx.stroke();
      ctx.fillStyle = on ? '#ffe7a8' : '#3a3836';
      roundRect(X(x - 0.8 * size), Y(y - 4 * size), U(1.6 * size), U(1.9 * size), U(0.3));
      ctx.fill();
      ctx.strokeStyle = '#2b2522'; ctx.lineWidth = U(0.25); ctx.stroke();
      if (!on) {
        ctx.fillStyle = 'rgba(255,170,80,' + (0.25 + 0.15 * Math.sin(t * 2 + hash(key))).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(X(x), Y(y - 3.05 * size), U(0.25 * size), 0, Math.PI * 2); ctx.fill();
      }
    }

    function drawLamplighter(p, t, moving) {
      var bob = moving ? Math.abs(Math.sin(t * 12)) * 0.5 : Math.sin(t * 2) * 0.15;
      var x = p.x, y = p.y - bob;
      // warm aura
      var g = ctx.createRadialGradient(X(x), Y(y - 2), 0, X(x), Y(y - 2), U(8));
      g.addColorStop(0, 'rgba(255,215,140,0.35)'); g.addColorStop(1, 'rgba(255,215,140,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X(x), Y(y - 2), U(8), 0, Math.PI * 2); ctx.fill();
      // shadow
      ctx.fillStyle = 'rgba(20,25,40,0.35)';
      ctx.beginPath(); ctx.ellipse(X(x), Y(p.y + 0.6), U(1.8), U(0.6), 0, 0, Math.PI * 2); ctx.fill();
      // coat
      ctx.fillStyle = '#2f4a6a';
      ctx.beginPath(); ctx.moveTo(X(x - 1.5), Y(y + 0.4)); ctx.lineTo(X(x - 0.9), Y(y - 3.2)); ctx.lineTo(X(x + 0.9), Y(y - 3.2)); ctx.lineTo(X(x + 1.5), Y(y + 0.4)); ctx.fill();
      // scarf
      ctx.fillStyle = '#b2432f'; ctx.fillRect(X(x - 0.9), Y(y - 3.4), U(1.8), U(0.6));
      // head and hat
      ctx.fillStyle = '#f0c9a0'; ctx.beginPath(); ctx.arc(X(x), Y(y - 4.2), U(0.85), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b2522'; ctx.fillRect(X(x - 1.2), Y(y - 4.95), U(2.4), U(0.35)); ctx.fillRect(X(x - 0.75), Y(y - 6.3), U(1.5), U(1.4));
      // the long pole with its little flame
      ctx.strokeStyle = '#5a3f2a'; ctx.lineWidth = U(0.3);
      ctx.beginPath(); ctx.moveTo(X(x + 1), Y(y - 1.5)); ctx.lineTo(X(x + 2.6), Y(y - 7.2)); ctx.stroke();
      var fl = 0.8 + 0.2 * Math.sin(t * 13);
      ctx.fillStyle = 'rgba(255,200,90,' + fl.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(X(x + 2.65), Y(y - 7.5), U(0.45), 0, Math.PI * 2); ctx.fill();
    }

    function drawSnow(t, dt) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      snow.forEach(function (f) {
        f.y += f.v * dt; f.x += Math.sin(t * 0.7 + f.s * 10) * dt * 1.2;
        if (f.y > MH + 2) { f.y = -2; f.x = Math.random() * MW; }
        ctx.beginPath(); ctx.arc(X(f.x), Y(f.y), U(f.s * 0.45), 0, Math.PI * 2); ctx.fill();
      });
    }

    function drawSparks(dt) {
      sparks = sparks.filter(function (s) { return s.life > 0; });
      sparks.forEach(function (s) {
        s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 6 * dt;
        ctx.fillStyle = 'rgba(255,215,130,' + Math.max(0, s.life).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(X(s.x), Y(s.y), U(0.45), 0, Math.PI * 2); ctx.fill();
      });
    }

    function burst(x, y, n) {
      for (var i = 0; i < (n || 16); i++) {
        var a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 10;
        sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, life: 0.6 + Math.random() * 0.6 });
      }
    }

    function countBadge(n, value, at) {
      var odd = value % 2 === 1;
      var x = at.x, y = at.y;
      ctx.fillStyle = odd ? '#f4c55a' : 'rgba(251,243,228,0.92)';
      ctx.beginPath(); ctx.arc(X(x), Y(y), U(2.6), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = odd ? '#9b5d12' : '#7b6a58'; ctx.lineWidth = U(0.4); ctx.stroke();
      ctx.fillStyle = '#3b2a22';
      ctx.font = 'bold ' + Math.max(10, U(3)) + 'px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(value), X(x), Y(y) + 1);
    }

    function badgePos(n) {
      if (n.kind === 'bank') return { x: 8, y: n.side === 'top' ? TOP_SHORE - 3 : BOTTOM_SHORE + 3 };
      return { x: n.x + n.r * 0.78, y: n.y - n.r * 0.78 };
    }

    // ---------- main draw ----------

    // view = { level, lay, state(it) -> 'dark'|'lit'|'ghost'|'closed'|'new'|null(hidden),
    //   glow(it) -> bool, glowLands: [ids], walker: { at, item }, counts: {id: n} | null,
    //   hintItem, hintLand, extra(ctx, helpers) }
    function draw(tMs) {
      var t = tMs / 1000;
      var dt = lastT ? Math.min(0.1, t - lastT) : 0.016;
      lastT = t;
      resize();
      ctx.clearRect(0, 0, cw, ch);
      drawWater(t);
      if (!view) return;
      var level = view.level;
      // banks first, then bridges, then islands so bridges meet the shore cleanly
      level.nodes.forEach(function (n) { if (n.kind === 'bank') drawBank(n, t); });
      view.lay.items.forEach(function (it) {
        var st = view.state(it);
        if (!st) return;
        drawCrossing(it, st, t, view.glow && view.glow(it));
      });
      level.nodes.forEach(function (n) {
        if (n.kind === 'bank') return;
        if (view.glowLands && view.glowLands.indexOf(n.id) >= 0) {
          blobPath(n, 1.8 + 0.6 * Math.sin(t * 4));
          ctx.fillStyle = 'rgba(255,214,120,0.35)'; ctx.fill();
        }
        drawIsland(n);
      });
      if (view.glowLands) level.nodes.forEach(function (n) {
        if (n.kind !== 'bank' || view.glowLands.indexOf(n.id) < 0) return;
        ctx.fillStyle = 'rgba(255,214,120,' + (0.18 + 0.1 * Math.sin(t * 4)).toFixed(3) + ')';
        var top = n.side === 'top';
        ctx.fillRect(0, Y(top ? TOP_SHORE - 6 : BOTTOM_SHORE), cw, U(6));
      });
      // hint marker
      if (view.hintItem) {
        var hm = view.hintItem.mid;
        ctx.strokeStyle = 'rgba(255,240,200,' + (0.6 + 0.4 * Math.sin(t * 6)).toFixed(3) + ')';
        ctx.lineWidth = U(0.7);
        ctx.beginPath(); ctx.arc(X(hm.x), Y(hm.y), U(5 + Math.sin(t * 6)), 0, Math.PI * 2); ctx.stroke();
      }
      if (view.hintLand) {
        var hn = nodeById(level, view.hintLand), hp = standPoint(level, hn.id, null);
        ctx.strokeStyle = 'rgba(255,240,200,' + (0.6 + 0.4 * Math.sin(t * 6)).toFixed(3) + ')';
        ctx.lineWidth = U(0.7);
        ctx.beginPath(); ctx.arc(X(hp.x), Y(hp.y - 2), U(7 + Math.sin(t * 6)), 0, Math.PI * 2); ctx.stroke();
      }
      if (view.counts) level.nodes.forEach(function (n) { countBadge(n, view.counts[n.id] || 0, badgePos(n)); });
      if (view.extra) view.extra(ctx, { X: X, Y: Y, U: U, t: t, dt: dt, lantern: lantern, roundRect: roundRect });
      // lamplighter
      if (anim) {
        var f = Math.min(1, (t - anim.t0) / anim.dur);
        var e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
        var pts = anim.pts, idx = e * (pts.length - 1), i0 = Math.floor(idx), i1 = Math.min(pts.length - 1, i0 + 1), fr = idx - i0;
        var p = { x: pts[i0].x + (pts[i1].x - pts[i0].x) * fr, y: pts[i0].y + (pts[i1].y - pts[i0].y) * fr };
        drawLamplighter(p, t, true);
        if (!anim.litDone && f >= 0.5) { anim.litDone = true; litAt[anim.key] = t; burst(anim.item.mid.x, anim.item.mid.y - 3, 14); if (anim.onMid) anim.onMid(); }
        if (f >= 1) { var done = anim.onDone; anim = null; if (done) done(); }
      } else if (view.walker && view.walker.at) {
        drawLamplighter(standPoint(level, view.walker.at, view.walker.item), t, false);
      }
      drawSparks(dt);
      drawSnow(t, dt);
    }

    // Walk the lamplighter across `it` starting from land `fromId`.
    function walkAcross(it, fromId, opts) {
      var forward = it.a === fromId;
      var level = view.level;
      var start = standPoint(level, fromId, opts.prevItem || null);
      var end = standPoint(level, forward ? it.b : it.a, it);
      var mid = it.pts.slice();
      if (!forward) mid.reverse();
      var pts = [start].concat(mid, [end]);
      anim = { pts: pts, t0: lastT || 0, dur: Math.max(0.55, Math.min(1.1, pts.length * 0.022)), key: it.key, item: it, onMid: opts.onMid, onDone: opts.onDone, litDone: false };
    }

    function busy() { return !!anim; }
    function finishAnim() {
      if (!anim) return;
      var a = anim; anim = null;
      if (!a.litDone) { litAt[a.key] = lastT; if (a.onMid) a.onMid(); }
      if (a.onDone) a.onDone();
    }

    function celebrate() {
      if (!view) return;
      view.lay.items.forEach(function (it, k) {
        setTimeout(function () { burst(it.mid.x, it.mid.y - 3, 10); }, k * 80);
      });
    }

    return {
      resize: resize, draw: draw, toClient: toClient, setView: setView, hitTest: hitTest, layoutOf: layoutOf,
      walkAcross: walkAcross, busy: busy, finishAnim: finishAnim, burst: burst, celebrate: celebrate,
      markLit: function (key) { litAt[key] = lastT; }
    };
  }

  root.BridgesRender = { createBoard: createBoard, layout: layout, nodeById: nodeById, standPoint: standPoint, MW: MW, MH: MH };
})(this);
