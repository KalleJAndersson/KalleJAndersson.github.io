/* Cargo Knots: screens, map drawing and input. Rules live in rules.js. */
(function () {
  'use strict';
  var CK = window.CK, LEVELS = window.CK_LEVELS, SND = window.CKAudio;
  var COLORS = ['#ff6b5a', '#4fc3f7', '#ffd54f', '#81e07a', '#c792ea', '#ff9f43', '#f78fb3', '#5ee0c8'];
  var KIND_COL = { sea: '#6fb7e0', strait: '#c9a2ff', canal: '#ffcf5a', rail: '#e0e0e0' };
  var DAY_MS = [800, 420, 200];
  var $ = function (id) { return document.getElementById(id); };
  var map = $('map'), g = map.getContext('2d'), tl = $('timeline'), tg = tl.getContext('2d');

  var save = { stars: {} };
  try { save = JSON.parse(localStorage.getItem('cargoknots.v1')) || save; } catch (e) {}
  function persist() { try { localStorage.setItem('cargoknots.v1', JSON.stringify(save)); } catch (e) {} }
  var unlockAll = /[?&]all\b/.test(location.search);

  // game state
  var G = { lv: 0, L: null, st: null, phase: 'plan', sel: 0, fc: null, plan: null, p: 0, lastT: 0, speed: 0, shownNews: {}, bg: null,
    hoverNode: null, hoverEdge: -1, mouse: { x: 0, y: 0 }, delivered: {} };

  // ---------- layout scaling ----------
  function fit() {
    var s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    $('stage').style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit); fit();

  // ---------- title ----------
  function showTitle() {
    G.phase = 'title';
    $('title').classList.remove('hidden'); $('game').classList.add('hidden');
    $('news').classList.add('hidden'); $('result').classList.add('hidden');
    var box = $('levels'); box.innerHTML = '';
    LEVELS.forEach(function (d, i) {
      var b = document.createElement('button'), st = save.stars[d.id] || 0;
      var open = unlockAll || i === 0 || (save.stars[LEVELS[i - 1].id] || 0) > 0;
      b.className = 'lvcard' + (open ? '' : ' locked');
      b.innerHTML = '<small>Level ' + (i + 1) + '</small><b>' + d.name + '</b><span class="st">' + stars(st) + '</span>';
      if (open) b.onclick = function () { SND.play('click'); startLevel(i); };
      box.appendChild(b);
    });
  }
  function stars(n) { var s = ''; for (var i = 0; i < 3; i++) s += i < n ? '★' : '<i>★</i>'; return s; }

  // ---------- level ----------
  function startLevel(i, routes) {
    G.lv = i; G.L = CK.build(LEVELS[i]);
    var L = G.L;
    G.plan = routes ? routes.map(function (r) { return r.slice(); }) : L.ships.map(function (s) { return CK.shortestRoute(L, s.from, s.to); });
    G.st = CK.newState(L, G.plan);
    G.phase = 'plan'; G.sel = 0; G.p = 1; G.shownNews = {}; G.delivered = {};
    G.bg = paintBackground(L);
    $('title').classList.add('hidden'); $('game').classList.remove('hidden');
    $('result').classList.add('hidden'); $('news').classList.add('hidden');
    $('lvNum').textContent = 'Level ' + (i + 1) + ' of ' + LEVELS.length;
    $('lvName').textContent = L.name;
    $('brief').textContent = L.brief;
    $('tip').textContent = L.tip || '';
    $('parText').textContent = 'par ' + L.par;
    refresh();
  }

  function editable() { return G.phase === 'plan' || G.phase === 'news'; }
  function visible() { return CK.visibleEvents(G.L, G.st.day); }

  // the part of a ship's route the player may still change starts here
  function anchor(i) { return G.phase === 'plan' ? 0 : CK.anchorIndex(G.st.ships[i]); }

  function routeComplete(i) {
    var r = G.st.ships[i].route; return r[r.length - 1] === G.L.ships[i].to;
  }
  function allComplete() { for (var i = 0; i < G.L.ships.length; i++) if (!routeComplete(i)) return false; return true; }

  function refresh() {
    G.fc = allComplete() ? CK.forecast(G.L, G.st) : null;
    renderSide();
    var running = G.phase === 'run';
    $('sailBtn').textContent = running ? 'Pause' : 'Sail';
    $('sailBtn').disabled = !running && (!allComplete() || G.phase === 'done');
    $('resetBtn').disabled = G.phase !== 'plan';
    $('dayText').textContent = Math.max(0, G.st.day - (G.phase === 'plan' ? 0 : 1) + (G.phase === 'run' ? 0 : 0));
    $('costText').textContent = G.fc ? G.fc.cost : '—';
    $('costLabel').textContent = G.phase === 'plan' ? 'Forecast cost' : 'Cost so far';
    if (G.phase !== 'plan') $('costText').textContent = G.st.ships.reduce(function (a, s) { return a + s.cost; }, 0) + (G.fc ? ' → ' + G.fc.cost : '');
    $('speedBtn').innerHTML = [1, 2, 4][G.speed] + '&times;';
    $('muteBtn').classList.toggle('off', SND.isMuted());
    var m = $('mode');
    m.className = 'mode' + (G.phase === 'news' ? ' news' : G.phase === 'run' ? ' run' : '');
    m.textContent = G.phase === 'plan' ? 'Planning: day 0' : G.phase === 'news' ? 'Paused: reroute your ships' : G.phase === 'paused' ? 'Paused' : G.phase === 'run' ? 'Under way' : 'Voyage over';
  }

  function nodeName(id) { return G.L.nodes[id].name; }

  function renderSide() {
    var L = G.L, box = $('ships'); box.innerHTML = '';
    L.ships.forEach(function (ship, i) {
      var s = G.st.ships[i], div = document.createElement('div');
      div.className = 'ship' + (i === G.sel ? ' sel' : '');
      var where = '', eta = '', cls = '';
      if (s.mode === 'done') { where = 'Delivered day ' + s.delivered; }
      else if (G.phase === 'plan') where = nodeName(ship.from) + ' → ' + nodeName(ship.to);
      else if (s.mode === 'sail') where = 'Sailing to ' + nodeName(s.route[s.idx + 1]) + (s.held ? ' (held)' : '');
      else where = (s.idx === 0 && G.st.day <= ship.start ? 'In port at ' : 'Waiting at ') + nodeName(s.at);
      if (!routeComplete(i)) { eta = 'Route unfinished'; cls = 'warn'; }
      else {
        var f = s.mode === 'done' ? { eta: s.delivered, late: Math.max(0, s.delivered - ship.deadline) } : G.fc && G.fc.ships[i];
        if (!f || f.eta < 0) { eta = 'Stuck'; cls = 'bad'; }
        else if (f.late) { eta = 'Day ' + f.eta + ', ' + f.late + ' late'; cls = 'bad'; }
        else { eta = (s.mode === 'done' ? 'On time ✓' : 'ETA day ' + f.eta + ' ✓'); cls = 'ok'; }
      }
      div.innerHTML = '<span class="sw" style="background:' + COLORS[i % COLORS.length] + '"></span><b>' + ship.cargo + '</b>' +
        '<span class="due">due day ' + ship.deadline + '</span><span class="where">' + where + '</span><span class="eta ' + cls + '">' + eta + '</span>';
      div.onclick = function () { select(i); };
      box.appendChild(div);
    });
  }

  function select(i) { G.sel = i; SND.play('click'); refresh(); }

  // ---------- route editing ----------
  function clickNode(id) {
    if (!editable()) return;
    var i = G.sel, s = G.st.ships[i], a = anchor(i);
    if (a < 0) { SND.play('bad'); return; }
    var r = s.route, last = r[r.length - 1];
    var pos = r.lastIndexOf(id);
    if (pos >= a) {                       // cut back to a stop already on the editable route
      if (pos === r.length - 1) return;
      s.route = r.slice(0, pos + 1); SND.play('undo');
    } else if (last === G.L.ships[i].to && routeComplete(i)) {
      // route is complete: clicking elsewhere starts a detour from the closest editable stop that touches it
      for (var k = r.length - 2; k >= a; k--) if (CK.edgeOf(G.L, r[k], id) >= 0) { s.route = r.slice(0, k + 1).concat([id]); break; }
      if (k < a) { SND.play('bad'); return; }
      SND.play('click');
    } else if (CK.edgeOf(G.L, last, id) >= 0) {
      if (G.L.nodes[id].type === 'depot' && id !== G.L.ships[i].to) { SND.play('bad'); return; }
      s.route = r.concat([id]); SND.play('click');
    } else { SND.play('bad'); return; }
    if (G.phase === 'plan') G.plan[i] = s.route.slice();
    // finish the route automatically if the destination is one hop away
    refresh();
  }

  function undoStop() {
    if (!editable()) return;
    var s = G.st.ships[G.sel], a = anchor(G.sel);
    if (a < 0 || s.route.length - 1 <= a) return;
    s.route.pop(); if (G.phase === 'plan') G.plan[G.sel] = s.route.slice();
    SND.play('undo'); refresh();
  }

  function resetRoutes() {
    if (G.phase !== 'plan') return;
    startLevel(G.lv); SND.play('undo');
  }

  // ---------- voyage ----------
  function sail() {
    if (G.phase === 'run') { G.phase = 'paused'; refresh(); return; }
    if (!allComplete()) { SND.play('bad'); return; }
    if (G.phase === 'plan') { G.plan = G.st.ships.map(function (s) { return s.route.slice(); }); SND.play('horn'); }
    $('news').classList.add('hidden');
    G.phase = 'run'; G.lastT = performance.now();
    if (G.p >= 1) advanceDay();
    refresh();
  }

  function advanceDay() {
    var L = G.L, st = G.st;
    if (CK.finished(st) || st.day > CK.MAX_DAY) { endVoyage(); return; }
    var news = L.events.filter(function (ev) { return ev.reveal === st.day && ev.reveal > 0 && !G.shownNews[L.events.indexOf(ev)]; });
    if (news.length) {
      news.forEach(function (ev) { G.shownNews[L.events.indexOf(ev)] = true; });
      G.phase = 'news'; G.p = 1;
      $('newsDay').textContent = st.day; $('newsTitle').textContent = news[0].title; $('newsText').textContent = news.map(function (e) { return e.text; }).join(' ');
      $('news').classList.remove('hidden'); SND.play('news');
      refresh(); return;
    }
    CK.step(L, st, L.events);
    st.ships.forEach(function (s, i) { if (s.mode === 'done' && !G.delivered[i]) { G.delivered[i] = true; SND.play('deliver'); } });
    G.p = 0;
    refresh();
  }

  function endVoyage() {
    G.phase = 'done';
    var L = G.L, r = CK.score(L, G.st), n = CK.stars(L, r);
    if (n > (save.stars[L.id] || 0)) { save.stars[L.id] = n; persist(); }
    $('resTitle').textContent = r.onTime ? (n === 3 ? 'Flawless logistics' : 'All cargo on time') : 'Deadlines missed';
    $('resStars').innerHTML = stars(n);
    var rows = L.ships.map(function (s, i) {
      var x = r.ships[i];
      return '<tr><td><span style="color:' + COLORS[i % COLORS.length] + '">■</span> ' + s.cargo + '</td><td>' +
        (x.eta < 0 ? '<span class="bad">never arrived</span>' : 'day ' + x.eta + ' / due ' + s.deadline + (x.late ? ' <span class="bad">' + x.late + ' late</span>' : ' <span class="ok">✓</span>')) +
        '</td><td>' + x.cost + '</td></tr>';
    }).join('');
    $('resBody').innerHTML = '<table>' + rows + '</table><div class="sum">Total cost <b>' + r.cost + '</b> &middot; par ' + L.par +
      (r.onTime ? (r.cost <= L.par ? ' &middot; <span class="ok">at or under par</span>' : ' &middot; 3 stars at par, 2 stars within ' + Math.round(L.par * 1.15)) : '') + '</div>' +
      (r.onTime ? '' : '<p class="muted small">Every ship must arrive by its due day. Waiting costs ' + CK.WAIT_COST + ' a day, lateness ' + CK.LATE_COST + ' a day.</p>');
    $('resNext').disabled = !r.onTime || G.lv >= LEVELS.length - 1;
    $('resNext').textContent = G.lv >= LEVELS.length - 1 && r.onTime ? 'Fleet master!' : 'Next';
    $('result').classList.remove('hidden');
    SND.play(r.onTime ? 'win' : 'lose');
    refresh();
  }

  // ---------- drawing ----------
  function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }

  function paintBackground(L) {
    var c = document.createElement('canvas'); c.width = 960; c.height = 600;
    var x = c.getContext('2d');
    x.fillStyle = '#cdbf8f'; x.fillRect(0, 0, 960, 600);
    for (var i = 0; i < 1600; i++) {          // land speckle
      var px = hash(i, 1) * 960, py = hash(i, 2) * 600;
      x.fillStyle = hash(i, 3) > 0.5 ? 'rgba(120,140,70,.18)' : 'rgba(90,70,40,.10)';
      x.beginPath(); x.arc(px, py, 2 + hash(i, 4) * 9, 0, 6.3); x.fill();
    }
    var widths = { sea: 92, strait: 44, canal: 22 };
    function carve(extra, color, jitter) {
      x.strokeStyle = color; x.fillStyle = color; x.lineCap = 'round'; x.lineJoin = 'round';
      L.edges.forEach(function (e) {
        if (e.kind === 'rail') return;
        var a = L.nodes[e.a], b = L.nodes[e.b], w = widths[e.kind] + extra;
        var segs = 14, nx = -(b.y - a.y), ny = b.x - a.x, len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
        x.lineWidth = w; x.beginPath(); x.moveTo(a.x, a.y);
        for (var s = 1; s < segs; s++) {
          var t = s / segs, wob = e.kind === 'canal' ? 0 : (hash(e.i * 7 + s, extra) - 0.5) * jitter;
          x.lineTo(a.x + (b.x - a.x) * t + nx * wob, a.y + (b.y - a.y) * t + ny * wob);
        }
        x.lineTo(b.x, b.y); x.stroke();
      });
      L.nodeList.forEach(function (n) {
        var water = L.edges.some(function (e) { return e.kind !== 'rail' && (e.a === n.id || e.b === n.id); });
        if (!water) return;
        var big = L.edges.some(function (e) { return e.kind === 'sea' && (e.a === n.id || e.b === n.id); });
        x.beginPath(); x.arc(n.x, n.y, (big ? 52 : 26) + extra / 2, 0, 6.3); x.fill();
      });
    }
    carve(22, '#e6d8a6', 26);     // beach
    carve(10, '#5d9fc4', 22);     // shallows
    carve(0, '#2f6f98', 18);      // water
    // ripples
    x.strokeStyle = 'rgba(255,255,255,.10)'; x.lineWidth = 1.5;
    for (i = 0; i < 260; i++) {
      var rx = hash(i, 9) * 960, ry = hash(i, 10) * 600, d = x.getImageData(rx | 0, ry | 0, 1, 1).data;
      if (d[2] > 140 && d[0] < 80) { x.beginPath(); x.arc(rx, ry, 6, 3.6, 5.8); x.stroke(); }
    }
    // rail tracks
    L.edges.forEach(function (e) {
      if (e.kind !== 'rail') return;
      var a = L.nodes[e.a], b = L.nodes[e.b];
      x.strokeStyle = '#6b5b45'; x.lineWidth = 8; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke();
      x.strokeStyle = '#3c342a'; x.lineWidth = 2; x.setLineDash([2, 6]);
      x.lineWidth = 10; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); x.setLineDash([]);
      x.strokeStyle = '#d8d8d8'; x.lineWidth = 1.5;
      var nx = -(b.y - a.y), ny = b.x - a.x, len = Math.hypot(nx, ny); nx = nx / len * 3; ny = ny / len * 3;
      [1, -1].forEach(function (sg) { x.beginPath(); x.moveTo(a.x + nx * sg, a.y + ny * sg); x.lineTo(b.x + nx * sg, b.y + ny * sg); x.stroke(); });
    });
    return c;
  }

  function lanePoint(e, t) {
    var a = G.L.nodes[e.a], b = G.L.nodes[e.b];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  function activeEvents(e, day) {
    return visible().filter(function (ev) { return ev.edge === e && day >= ev.from && day <= ev.to; });
  }

  function drawLanes(day) {
    var L = G.L;
    L.edges.forEach(function (e) {
      var a = L.nodes[e.a], b = L.nodes[e.b], hov = G.hoverEdge === e.i;
      g.strokeStyle = KIND_COL[e.kind]; g.globalAlpha = hov ? 0.95 : 0.45; g.lineWidth = hov ? 3 : 2;
      g.setLineDash(e.kind === 'rail' ? [] : [6, 6]);
      if (e.kind !== 'rail') { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
      g.setLineDash([]); g.globalAlpha = 1;
      var m = lanePoint(e, 0.5), evs = activeEvents(e.i, day), ls = CK.laneState(L, e.i, day, visible());
      // day label
      g.font = 'bold 12px Segoe UI, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var label = e.days + 'd' + (e.kind !== 'sea' ? ' · ' + ls.cap + '/day' : '');
      if (ls.blocked) label = 'CLOSED';
      var w = g.measureText(label).width + 12;
      var later = visible().some(function (x) { return x.edge === e.i && x.to >= day; });
      if (later && !ls.blocked && !evs.length) label = '⚠ ' + label;
      g.fillStyle = ls.blocked ? '#c0392b' : evs.length ? '#b9770e' : later ? '#7a4a12' : 'rgba(10,25,40,.78)';
      roundRect(m.x - w / 2, m.y - 10, w, 20, 6); g.fill();
      g.fillStyle = '#fff'; g.fillText(label, m.x, m.y + 1);
      if (e.kind !== 'sea' && e.name) {
        g.font = 'italic 11px Segoe UI, sans-serif'; g.fillStyle = 'rgba(20,30,40,.85)';
        g.fillText(e.name, m.x, m.y + (e.kind === 'canal' || e.kind === 'rail' ? -22 : -32));
      }
      if (ls.blocked) {                 // wedged ship / storm icon
        var ev = evs[0];
        if (e.kind === 'canal') drawWedge(m.x, m.y + 24);
        else drawStorm(m.x, m.y + 26);
      } else if (evs.length) drawStorm(m.x, m.y + 26, true);
    });
  }

  function drawWedge(x, y) {
    g.save(); g.translate(x, y); g.rotate(0.5);
    g.fillStyle = '#7a3b2e'; g.fillRect(-26, -6, 52, 12);
    g.fillStyle = '#e74c3c'; g.fillRect(-22, -6, 10, 6); g.fillStyle = '#3498db'; g.fillRect(-10, -6, 10, 6); g.fillStyle = '#f1c40f'; g.fillRect(2, -6, 10, 6);
    g.restore();
  }
  function drawStorm(x, y, light) {
    g.fillStyle = light ? 'rgba(80,90,110,.7)' : 'rgba(50,55,70,.9)';
    [[-10, 0, 9], [0, -5, 11], [11, 0, 9]].forEach(function (c) { g.beginPath(); g.arc(x + c[0], y + c[1], c[2], 0, 6.3); g.fill(); });
    g.strokeStyle = '#ffd54f'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 2, y + 4); g.lineTo(x - 3, y + 12); g.lineTo(x + 3, y + 12); g.lineTo(x - 2, y + 20); g.stroke();
  }

  function roundRect(x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  function drawRoutes() {
    var L = G.L, n = L.ships.length;
    L.ships.forEach(function (ship, i) {
      var s = G.st.ships[i], r = s.route, sel = i === G.sel, off = (i - (n - 1) / 2) * 3.5;
      if (s.mode === 'done' && !sel) return;
      var a0 = G.phase === 'plan' ? 0 : Math.max(0, s.mode === 'sail' ? s.idx : s.idx);
      g.strokeStyle = COLORS[i % COLORS.length]; g.lineWidth = sel ? 5 : 2.5; g.globalAlpha = sel ? 0.95 : 0.55;
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath();
      for (var k = a0; k < r.length; k++) {
        var p = L.nodes[r[k]], q = L.nodes[r[Math.min(k + 1, r.length - 1)]], pr = L.nodes[r[Math.max(k - 1, 0)]];
        var dx = q.x - pr.x, dy = q.y - pr.y, len = Math.hypot(dx, dy) || 1;
        var x = p.x - dy / len * off, y = p.y + dx / len * off;
        if (k === a0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      if (sel) {                 // arrows along the route
        for (k = a0; k < r.length - 1; k++) {
          var A = L.nodes[r[k]], B = L.nodes[r[k + 1]], ang = Math.atan2(B.y - A.y, B.x - A.x);
          var mx = A.x + (B.x - A.x) * 0.72, my = A.y + (B.y - A.y) * 0.72;
          g.save(); g.translate(mx, my); g.rotate(ang); g.fillStyle = COLORS[i % COLORS.length];
          g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -7); g.lineTo(-6, 7); g.closePath(); g.fill(); g.restore();
        }
      }
      g.globalAlpha = 1;
    });
  }

  function drawNodes() {
    var L = G.L, sel = G.L.ships[G.sel], s = G.st.ships[G.sel], last = s.route[s.route.length - 1];
    L.nodeList.forEach(function (n) {
      var hov = G.hoverNode === n.id, reach = editable() && !routeComplete(G.sel) && CK.edgeOf(L, last, n.id) >= 0;
      if (reach) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.arc(n.x, n.y, 20, 0, 6.3); g.stroke(); g.setLineDash([]); }
      if (n.type === 'port') {
        g.fillStyle = '#5b4636'; g.fillRect(n.x - 13, n.y - 13, 26, 26);
        g.fillStyle = '#d9c7a0'; g.fillRect(n.x - 10, n.y - 10, 20, 20);
        g.fillStyle = '#c0392b'; g.fillRect(n.x - 7, n.y - 7, 6, 5); g.fillStyle = '#2980b9'; g.fillRect(n.x + 1, n.y - 7, 6, 5);
        g.fillStyle = '#27ae60'; g.fillRect(n.x - 7, n.y + 0, 6, 5); g.fillStyle = '#f39c12'; g.fillRect(n.x + 1, n.y + 0, 6, 5);
      } else if (n.type === 'depot') {
        g.fillStyle = '#4b3b2f'; g.beginPath(); g.moveTo(n.x - 16, n.y + 12); g.lineTo(n.x - 16, n.y - 4); g.lineTo(n.x, n.y - 15); g.lineTo(n.x + 16, n.y - 4); g.lineTo(n.x + 16, n.y + 12); g.closePath(); g.fill();
        g.fillStyle = '#e8d9b5'; g.fillRect(n.x - 6, n.y, 12, 12);
      } else {
        g.fillStyle = '#f4f4f4'; g.beginPath(); g.arc(n.x, n.y, 7, 0, 6.3); g.fill();
        g.fillStyle = '#e74c3c'; g.beginPath(); g.arc(n.x, n.y, 7, 3.14, 6.3); g.fill();
        g.strokeStyle = '#223'; g.lineWidth = 1.2; g.beginPath(); g.arc(n.x, n.y, 7, 0, 6.3); g.stroke();
      }
      if (hov) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(n.x, n.y, 18, 0, 6.3); g.stroke(); }
      var isDest = n.id === sel.to, isFrom = n.id === sel.from;
      g.font = (n.type === 'junction' ? '' : 'bold ') + '12px Segoe UI, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
      var ty = n.y + (n.type === 'junction' ? 11 : 17), tw = g.measureText(n.name).width + 10;
      g.fillStyle = isDest ? 'rgba(240,168,48,.95)' : 'rgba(255,250,235,.85)'; roundRect(n.x - tw / 2, ty - 2, tw, 17, 5); g.fill();
      g.fillStyle = isDest ? '#1d1405' : '#1c2a36'; g.fillText(n.name, n.x, ty + 1);
      if (isDest) { g.font = 'bold 10px Segoe UI, sans-serif'; g.fillStyle = '#ffe0a3'; g.fillText('DESTINATION', n.x, ty + 17); }
      else if (isFrom && G.phase === 'plan') { g.font = 'bold 10px Segoe UI, sans-serif'; g.fillStyle = '#fff'; g.fillText('FROM', n.x, ty + 17); }
    });
  }

  // where each ship is drawn at fractional time tau
  function shipPositions(tau) {
    var L = G.L, out = [], atNode = {};
    G.st.ships.forEach(function (s, i) {
      var pos;
      if (s.mode === 'sail') {
        var e = L.edges[s.edge], from = s.route[s.idx], f = Math.max(0, Math.min(1, (tau - s.departDay) / (s.arriveDay - s.departDay)));
        var p = lanePoint(e, e.a === from ? f : 1 - f), to = L.nodes[s.route[s.idx + 1]], fr = L.nodes[from];
        pos = { x: p.x, y: p.y, ang: Math.atan2(to.y - fr.y, to.x - fr.x), rail: e.kind === 'rail' };
      } else {
        var nid = s.mode === 'done' ? L.ships[i].to : s.at, n = L.nodes[nid], k = (atNode[nid] = (atNode[nid] || 0) + 1) - 1;
        var ang = k * 2.2 + 0.6, rad = (n.type === 'junction' ? 20 : 30) + k * 3;
        var nxt = s.route[s.idx + 1] ? L.nodes[s.route[s.idx + 1]] : n;
        pos = { x: n.x + Math.cos(ang) * rad, y: n.y + Math.sin(ang) * rad, ang: Math.atan2(nxt.y - n.y, nxt.x - n.x), done: s.mode === 'done', rail: L.nodes[nid].type === 'depot' };
      }
      out.push(pos);
    });
    return out;
  }

  function drawShips(tau) {
    var ps = shipPositions(tau);
    ps.forEach(function (p, i) {
      if (p.done && i !== G.sel) { g.globalAlpha = 0.45; }
      g.save(); g.translate(p.x, p.y); g.rotate(p.ang);
      var c = COLORS[i % COLORS.length];
      if (p.rail) {
        g.fillStyle = '#333'; g.fillRect(-12, -5, 24, 10); g.fillStyle = c; g.fillRect(-10, -4, 9, 8); g.fillRect(1, -4, 9, 8);
      } else {
        g.fillStyle = '#1b2733'; g.beginPath(); g.moveTo(15, 0); g.lineTo(7, -7); g.lineTo(-13, -7); g.lineTo(-13, 7); g.lineTo(7, 7); g.closePath(); g.fill();
        g.fillStyle = c; g.fillRect(-9, -5, 6, 10); g.fillRect(-2, -5, 6, 10);
        g.fillStyle = '#fff'; g.fillRect(-13, -4, 3, 8);
      }
      if (i === G.sel) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 19, 0, 6.3); g.stroke(); }
      g.restore(); g.globalAlpha = 1;
    });
    return ps;
  }

  function drawTimeline(tau) {
    var L = G.L, days = Math.max(14, Math.max.apply(null, L.ships.map(function (s) { return s.deadline; })) + 4);
    if (G.fc) days = Math.max(days, Math.min(40, G.fc.day + 2));
    var x0 = 70, w = 960 - x0 - 16, dx = w / days;
    tg.clearRect(0, 0, 960, 68);
    tg.fillStyle = '#93a7bb'; tg.font = '11px Segoe UI, sans-serif'; tg.textAlign = 'left'; tg.textBaseline = 'middle';
    tg.fillText('Forecast', 10, 18); tg.fillText('Due days', 10, 50);
    for (var d = 0; d <= days; d++) {
      tg.fillStyle = d % 5 === 0 ? '#2d4862' : '#1b2e42'; tg.fillRect(x0 + d * dx, 6, 1, 56);
      if (d % 5 === 0) { tg.fillStyle = '#6f879e'; tg.textAlign = 'center'; tg.fillText(d, x0 + d * dx, 62); }
    }
    var evs = visible();
    evs.forEach(function (ev, k) {
      var e = L.edges[ev.edge], y = 8 + (k % 3) * 9;
      tg.fillStyle = ev.type === 'block' ? '#c0392b' : '#b9770e';
      tg.fillRect(x0 + ev.from * dx, y, Math.max(3, (Math.min(ev.to, days) - ev.from + 1) * dx), 7);
      var name = e.name || (L.nodes[e.a].name + '–' + L.nodes[e.b].name);
      tg.fillStyle = '#fff'; tg.font = '9px Segoe UI, sans-serif'; tg.textAlign = 'left';
      tg.fillText((ev.type === 'block' ? 'closed: ' : 'slow: ') + name, x0 + ev.from * dx + 3, y + 4);
    });
    L.ships.forEach(function (s, i) {
      var x = x0 + s.deadline * dx, y = 40 + (i % 2) * 6;
      tg.fillStyle = COLORS[i % COLORS.length]; tg.globalAlpha = i === G.sel ? 1 : 0.6;
      tg.beginPath(); tg.moveTo(x, y + 8); tg.lineTo(x - 5, y); tg.lineTo(x + 5, y); tg.closePath(); tg.fill();
      if (G.fc && G.fc.ships[i] && G.fc.ships[i].eta >= 0 && G.st.ships[i].mode !== 'done') {
        var ex = x0 + G.fc.ships[i].eta * dx; tg.fillRect(ex - 2, 34, 4, 4);
      }
      tg.globalAlpha = 1;
    });
    tg.fillStyle = '#f0a830'; tg.fillRect(x0 + tau * dx - 1, 4, 3, 60);
  }

  function frame(now) {
    if (G.phase === 'run') {
      G.p += (now - G.lastT) / DAY_MS[G.speed];
      if (G.p >= 1) { G.p = 1; advanceDay(); }
    }
    G.lastT = now;
    if (G.L && G.phase !== 'title') {
      var tau = G.phase === 'plan' ? 0 : (G.st.day - 1) + Math.min(1, G.p);
      if (G.phase === 'news' || G.phase === 'paused' || G.phase === 'done') tau = G.st.day - 1 + (G.p >= 1 ? 1 : G.p);
      var showDay = Math.max(0, Math.floor(tau));
      g.drawImage(G.bg, 0, 0);
      drawLanes(G.phase === 'plan' ? 0 : showDay);
      drawRoutes();
      drawNodes();
      drawShips(tau);
      drawTimeline(Math.max(0, tau));
      $('dayText').textContent = showDay;
    }
    requestAnimationFrame(frame);
  }

  // ---------- input ----------
  function mapPos(ev) {
    var r = map.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * 960 / r.width, y: (ev.clientY - r.top) * 600 / r.height };
  }
  function nodeAt(p) {
    var best = null, bd = 24;
    G.L.nodeList.forEach(function (n) { var d = Math.hypot(n.x - p.x, n.y - p.y); if (d < bd) { bd = d; best = n.id; } });
    return best;
  }
  function edgeAt(p) {
    var best = -1, bd = 14;
    G.L.edges.forEach(function (e) {
      var a = G.L.nodes[e.a], b = G.L.nodes[e.b], dx = b.x - a.x, dy = b.y - a.y, t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
      if (t < 0.12 || t > 0.88) return;
      var d = Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y); if (d < bd) { bd = d; best = e.i; }
    });
    return best;
  }
  map.addEventListener('mousemove', function (ev) {
    if (!G.L) return;
    var p = mapPos(ev); G.hoverNode = nodeAt(p); G.hoverEdge = G.hoverNode ? -1 : edgeAt(p);
    var h = $('hover');
    if (G.hoverEdge >= 0) {
      var e = G.L.edges[G.hoverEdge], k = CK.KINDS[e.kind], L = G.L;
      var evs = visible().filter(function (x) { return x.edge === e.i; });
      h.innerHTML = '<b>' + (e.name || L.nodes[e.a].name + ' – ' + L.nodes[e.b].name) + '</b><br>' + k.label + ' · ' + e.days + ' day' + (e.days > 1 ? 's' : '') +
        ' · cost ' + e.cost + (e.toll ? ' (toll ' + e.toll + ')' : '') + '<br>' + e.cap + ' per day may enter' +
        evs.map(function (x) { return '<br><span class="' + (x.type === 'block' ? 'bad' : 'warn') + '">' + x.title + ': ' + x.text + '</span>'; }).join('');
      var r = map.getBoundingClientRect(), sr = $('stage').getBoundingClientRect(), sc = sr.width / 1280;
      h.style.left = Math.min(960 - 270, (ev.clientX - sr.left) / sc + 14) + 'px'; h.style.top = ((ev.clientY - sr.top) / sc + 14) + 'px';
      h.classList.remove('hidden');
    } else h.classList.add('hidden');
    map.style.cursor = G.hoverNode ? 'pointer' : 'crosshair';
  });
  map.addEventListener('mouseleave', function () { $('hover').classList.add('hidden'); G.hoverNode = null; G.hoverEdge = -1; });
  map.addEventListener('mousedown', function (ev) {
    if (!G.L || G.phase === 'title') return;
    var p = mapPos(ev);
    if (ev.button === 2) { undoStop(); return; }
    // clicking a ship selects it
    var ps = shipPositions(G.phase === 'plan' ? 0 : G.st.day - 1 + G.p);
    for (var i = 0; i < ps.length; i++) if (Math.hypot(ps[i].x - p.x, ps[i].y - p.y) < 13 && i !== G.sel) { select(i); return; }
    var n = nodeAt(p);
    if (n) clickNode(n);
  });
  map.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });

  $('sailBtn').onclick = sail;
  $('resetBtn').onclick = resetRoutes;
  $('speedBtn').onclick = function () { G.speed = (G.speed + 1) % 3; refresh(); };
  $('muteBtn').onclick = function () { SND.toggle(); refresh(); };
  $('menuBtn').onclick = function () { SND.play('click'); showTitle(); };
  $('newsOk').onclick = function () { $('news').classList.add('hidden'); SND.play('click'); };
  $('resRetry').onclick = function () { startLevel(G.lv, G.plan); };
  $('resLevels').onclick = showTitle;
  $('resNext').onclick = function () { if (G.lv < LEVELS.length - 1) startLevel(G.lv + 1); };

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'm' || ev.key === 'M') { SND.toggle(); if (G.L) refresh(); return; }
    if (G.phase === 'title' || !G.L) return;
    if (ev.key === ' ') { ev.preventDefault(); if (!$('news').classList.contains('hidden')) $('newsOk').click(); else if (G.phase !== 'done') sail(); }
    else if (ev.key === 'Backspace') { ev.preventDefault(); undoStop(); }
    else if (ev.key === 'Tab') { ev.preventDefault(); select((G.sel + (ev.shiftKey ? G.L.ships.length - 1 : 1)) % G.L.ships.length); }
    else if (ev.key === 'Escape') showTitle();
    else if (ev.key >= '1' && ev.key <= '9' && +ev.key <= G.L.ships.length) select(+ev.key - 1);
  });

  // debug/test hook
  window.CKGame = { G: G, start: startLevel, sail: sail, clickNode: clickNode, select: select, title: showTitle };

  showTitle();
  requestAnimationFrame(frame);
})();
