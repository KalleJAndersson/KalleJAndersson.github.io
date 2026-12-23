/*
 * Living Bridge: screens, drawing and touch. Rules live in rules.js (global LB),
 * the gardener bot in bot.js (LBBot, used for hints and the daily ravine).
 */
(function () {
  'use strict';

  var SAVE_KEY = 'livingbridge.v1', GAME = 'livingbridge';
  var URL = 'kallejandersson.github.io/livingbridge/';
  var $ = function (id) { return document.getElementById(id); };

  // ------------------------------------------------------------------ save

  function fresh() {
    return { stars: {}, best: {}, badges: {}, muted: false, elder: { rings: 0, last: '' },
      stats: { crossings: 0, threeStar: 0, snips: 0, dew: 0, bears: 0, bestEarly: 0, dailies: 0, bestStreak: 0, elder: 0, levelsDone: 0 } };
  }
  var S = (function () {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.stats) return s; } catch (e) { /* new */ }
    return fresh();
  })();
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } }
  function dailyLoad() {
    try { var d = JSON.parse(localStorage.getItem('daily.' + GAME)); if (d && d.scores) return d; } catch (e) { /* new */ }
    return DailyRun.fresh();
  }
  function dailyStore(d) { try { localStorage.setItem('daily.' + GAME, JSON.stringify(d)); } catch (e) { /* private */ } }
  function totalStars() { var t = 0; for (var i in S.stars) t += S.stars[i]; return t; }
  function unlocked() { var n = 0; while (S.stars[n]) n++; return Math.min(n, LB.LEVELS.length - 1); }
  SFX.setMuted(!!S.muted);

  // ------------------------------------------------------------------ screens

  var screen = 'title';
  function show(id) {
    ['title', 'map', 'play', 'end', 'elder', 'badges'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id && !(id === 'end' && s === 'play')); });
    screen = id;
    if (id === 'title') refreshTitle();
  }

  function refreshTitle() {
    var k = DailyRun.key(), d = dailyLoad(), streak = DailyRun.shown(d, k), done = k in d.scores;
    $('dailyBtn').textContent = '📅 Daily ravine #' + DailyRun.number(k) + (done ? ' ✓' : '');
    $('dailyLine').textContent = (done ? 'Today: ' + d.scores[k] + ' pts · ' : 'Same ravine for everyone today · ') +
      (streak ? '🔥 ' + streak + ' in a row' : 'start a 🔥 streak');
    $('starTotal').textContent = '⭐' + totalStars();
    $('elderN').textContent = S.elder.rings;
    $('badgeN').textContent = Object.keys(S.badges).length + '/' + LB.BADGES.length;
    $('muteBtn').textContent = S.muted ? '🔇' : '🔊';
    $('playBtn').textContent = '▶ ' + (totalStars() ? 'Ravine ' + (unlocked() + 1) : 'Play');
  }

  function buildMap() {
    var g = $('levelGrid'), top = unlocked();
    g.innerHTML = '';
    LB.LEVELS.forEach(function (def, i) {
      var b = document.createElement('button'), s = S.stars[i] || 0;
      b.className = 'lvl' + (i > top ? ' locked' : '') + (i === top && !s ? ' next' : '');
      b.innerHTML = LB.TRAVELLERS[def.who].emoji + '<small>' + (i + 1) + ' ' + '★'.repeat(s) + '☆'.repeat(3 - s) + '</small>';
      b.disabled = i > top;
      b.addEventListener('click', function () { startLevel(i); });
      g.appendChild(b);
    });
  }

  // ------------------------------------------------------------------ game state

  var mode = null, lv = null, st = null, hist = [], sel = null, pend = null, cross = null, fx = [], growAt = {}, hintAt = null;
  var dailyCache = {};

  function startLevel(i) {
    mode = { kind: 'level', idx: i };
    begin(LB.parse(LB.LEVELS[i]), (i + 1) + '. ' + LB.LEVELS[i].name);
  }
  function startDaily() {
    var k = DailyRun.key();
    if (!dailyCache[k]) dailyCache[k] = LB.dailyLevel(DailyRun.seed(GAME, k), function (l) { return LBBot.best(l, true); });
    mode = { kind: 'daily', key: k };
    begin(dailyCache[k], '📅 Daily #' + DailyRun.number(k));
  }
  function begin(level, name) {
    lv = level; st = LB.start(lv); hist = []; sel = null; pend = null; cross = null; fx = []; growAt = {}; hintAt = null;
    $('lvName').textContent = name;
    show('play');
    resize();
    hud();
    if (window.LBGuide) LBGuide.level(mode);
  }

  function push() { hist.push(LB.clone(st)); if (hist.length > 80) hist.shift(); }

  function hud() {
    var w = LB.weight(lv), p = LB.bestPath(st, 1), have = p ? p.rings : 0, who = LB.TRAVELLERS[lv.who];
    $('dayN').textContent = st.day;
    $('dayMax').textContent = lv.days;
    $('dayBox').classList.toggle('late', lv.days - st.day <= 2);
    $('whoIcon').textContent = who.emoji;
    $('needRings').innerHTML = ringsHtml(w, w);
    $('haveRings').innerHTML = p ? ringsHtml(have, LB.MAX_RING) : '<span style="font-size:.9rem;color:#8a7a5a">no way yet</span>';
    $('needs').classList.toggle('ok', have >= w);
    var ready = have >= w && !st.over;
    $('crossBtn').classList.toggle('ready', ready);
    $('crossBtn').disabled = !!st.over || cross !== null;
    $('growBtn').disabled = !!st.over || cross !== null;
    $('undoBtn').disabled = !hist.length || cross !== null;
  }
  function ringsHtml(n, of) {
    var s = '';
    for (var i = 0; i < of; i++) s += '<i class="ring' + (i < n ? ' on' : '') + '"></i>';
    return s;
  }

  var toastT = 0;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 1800);
  }

  // ------------------------------------------------------------------ actions

  function growDay() {
    if (st.over || cross) return;
    push(); sel = null; pend = null; hintAt = null;
    var hungryBefore = false;
    var log = LB.grow(st), now = performance.now();
    var grew = false;
    log.forEach(function (e) {
      var key = LB.k(e.x, e.y), p = centre(e.x, e.y);
      if (e.type === 'grow' || e.type === 'shoot') growAt[key] = now;
      if (e.type === 'grow') grew = true;
      if (e.type === 'dew') { SFX.dew(); burst(p.x, p.y, '#7ec8ff', 14); toast('💧 Dew! Every old cell +1 ring'); S.stats.dew++; }
      if (e.type === 'anchor') { SFX.anchor(); burst(p.x, p.y, '#c9a86a', 12); toast('🪨 Rooted in the far cliff!'); }
      if (e.type === 'graft') { SFX.anchor(); burst(p.x, p.y, '#9fdc7a', 14); toast('🤝 The vines grew together!'); }
      if (e.type === 'shoot') { SFX.shoot(); }
      if (window.LBGuide) LBGuide.event(e.type);
    });
    if (grew) SFX.grow();
    LB.tips(st).forEach(function (t) { if (t.hungry && !t.wild) hungryBefore = true; });
    if (hungryBefore) toast('😴 A shoot ate the sun. Snip it ✂️');
    else if (!grew && !log.length) {
      var stuck = LB.tips(st).some(function (t) { return t.stuck; });
      toast(stuck ? '✋ A bud is stuck. Tap it to turn it' : '🌞 The vines are getting older');
    }
    if (window.LBGuide) LBGuide.event('grow');
    if (st.day >= lv.days) {
      setTimeout(function () { toast(LB.TRAVELLERS[lv.who].emoji + ' is here!'); startCross(false); }, 500);
    }
    hud();
  }

  function startCross(byBell) {
    if (st.over || cross) return;
    if (byBell) push();
    var r = LB.cross(st), who = LB.TRAVELLERS[lv.who];
    r.emoji = who.emoji;
    var pts = [], ep = edgePoint(0, r.path.length ? st.cells[r.path[0]] : null);
    pts.push(ep);
    r.path.forEach(function (key) { var c = st.cells[key]; pts.push(centre(c.x, c.y)); });
    if (r.path.length) pts.push(edgePoint(1, st.cells[r.path[r.path.length - 1]]));
    var stop = pts.length - 1;
    if (!r.ok && r.snap) stop = r.path.indexOf(LB.k(r.snap.x, r.snap.y)) + 1;
    cross = { r: r, pts: pts, stop: stop, t0: performance.now(), fell: false, done: false };
    sel = null; pend = null;
    hud();
    if (window.LBGuide) LBGuide.event('cross');
  }

  function finishCross() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var r = cross.r;
    cross.done = true;
    if (r.ok) SFX.win();
    var extra = '';
    if (r.ok) {
      S.stats.crossings++;
      if (r.stars === 3) S.stats.threeStar++;
      if (lv.who === 'bear') S.stats.bears++;
      S.stats.bestEarly = Math.max(S.stats.bestEarly, r.early);
      var today = DailyRun.key();
      if (S.elder.last !== today) {
        S.elder.rings++; S.elder.last = today; S.stats.elder = S.elder.rings;
        extra += '<p class="pic-line">🌳 Your Elder Bridge grew a ring: <b>' + S.elder.rings + '</b></p>';
        var perk = LB.ELDER.filter(function (e) { return e.rings === S.elder.rings; })[0];
        if (perk && perk.note) extra += '<p class="pic-line">' + perk.icon + ' ' + perk.note + '!</p>';
      }
      if (mode.kind === 'level') {
        var i = mode.idx;
        S.stars[i] = Math.max(S.stars[i] || 0, r.stars);
        S.best[i] = Math.max(S.best[i] || 0, r.score);
        S.stats.levelsDone = Object.keys(S.stars).length;
      } else {
        var d = dailyLoad(), first = !(mode.key in d.scores), res = DailyRun.record(d, mode.key, r.score);
        dailyStore(d);
        if (first) S.stats.dailies++;
        S.stats.bestStreak = Math.max(S.stats.bestStreak, d.best);
        r.streak = res.streak;
        extra += '<p class="pic-line">📅 Best today <b>' + res.score + '</b> · 🔥 ' + res.streak + (res.streak === 1 ? ' day' : ' days') + '</p>';
      }
    }
    S.stats.snips += st.snips;
    var got = LB.newBadges(S.stats, S.badges);
    got.forEach(function (b) { S.badges[b.id] = DailyRun.key(); extra += '<p class="pic-line">🏅 New badge: ' + b.icon + ' <b>' + b.name + '</b></p>'; });
    save();
    st.snips = 0;
    endCard(r, extra);
  }

  function endCard(r, extra) {
    var who = LB.TRAVELLERS[lv.who], w = r.weight;
    $('endPic').textContent = r.ok ? who.emoji + '🌿' : '💦' + who.emoji;
    $('endTitle').textContent = r.ok ? 'Across!' : 'Splash!';
    var stars = '';
    for (var i = 0; i < 3; i++) stars += i < r.stars ? '⭐' : '<span class="dim">⭐</span>';
    $('endStars').innerHTML = stars;
    var rows = [];
    if (r.ok) {
      rows.push(['✅', who.name + ' crossed on day ' + r.day]);
      rows.push([r.rings > w ? '⭐' : '<span class="off">⭐</span>', ringsHtml(r.rings, r.rings) + ' ' + (r.rings > w ? 'Extra strong!' : 'An extra ring = ⭐')]);
      rows.push([r.early ? '⭐' : '<span class="off">⭐</span>', r.early ? '🔔 ' + r.early + (r.early === 1 ? ' day' : ' days') + ' early' : '🔔 Ring before day ' + lv.days + ' = ⭐']);
      if (r.dewAll) rows.push(['💧', r.dew + ' / ' + r.dewAll + ' dew drops']);
      rows.push(['🏁', '<b>' + r.score + '</b> points']);
    } else if (!r.path.length) {
      rows.push(['🤷', 'No vine reached the far cliff']);
      rows.push(['🌱➜🪨', 'Steer a bud all the way across']);
    } else {
      rows.push([ringsHtml(r.rings, r.rings), 'Too thin! ' + who.name + ' needs ' + w + (w === 1 ? ' ring' : ' rings')]);
      rows.push(['⏳', 'Older vines are thicker. Grow sooner, snip shoots']);
      rows.push(['😊', who.name + ' swam home, all fine']);
    }
    $('endRows').innerHTML = rows.map(function (x) { return '<div><span>' + x[0] + '</span><div>' + x[1] + '</div></div>'; }).join('');
    $('endExtra').innerHTML = extra || '';
    var last = mode.kind === 'level' && mode.idx >= LB.LEVELS.length - 1;
    $('nextBtn').classList.toggle('hidden', !r.ok || mode.kind === 'daily' || last);
    $('shareBtn').classList.toggle('hidden', !r.ok);
    $('rewindBtn').classList.toggle('hidden', !hist.length);
    show('end');
  }

  function rewind() {
    if (!hist.length) return;
    st = hist.pop(); cross = null; sel = null; pend = null; growAt = {};
    if (screen === 'end') show('play');
    hud();
  }

  function share() {
    var r = cross && cross.r;
    if (!r) return;
    var title = mode.kind === 'daily' ? 'Daily #' + DailyRun.number(mode.key) : 'Ravine ' + (mode.idx + 1);
    var text = LB.shareText(title, r, r.streak, URL);
    var btn = $('shareBtn');
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { btn.textContent = '✓ Copied'; setTimeout(function () { btn.textContent = '📤 Share'; }, 1500); });
  }

  function hint() {
    if (st.over || cross) return;
    var tips = LB.tips(st), wild = tips.filter(function (t) { return t.wild; })[0];
    var w = LB.weight(lv), p = LB.bestPath(st, 1);
    if (p && p.rings >= w) { hintAt = { pic: '🔔', key: null }; toast('🔔 Strong enough! Ring the bell (or wait for ⭐)'); return; }
    if (wild) { hintAt = { pic: '✂️', key: LB.k(wild.x, wild.y), t: performance.now() }; toast('✂️ Snip this hungry shoot: tap it twice'); return; }
    var c = LB.clone(st);
    LBBot.tend(c);
    for (var key in c.cells) {
      var a = c.cells[key], b = st.cells[key];
      if (a.tip && b && b.tip && a.dir !== b.dir) {
        hintAt = { pic: '👆', key: key, dir: a.dir, t: performance.now() };
        toast('👆 Tap this bud, then the glowing square');
        return;
      }
    }
    if (p) toast('⏳ Just wait: each 2 days = 1 more ring');
    else toast('🌞 Keep growing towards the far cliff');
    hintAt = null;
  }

  // ------------------------------------------------------------------ canvas

  var cv = $('cv'), cx = cv.getContext('2d'), W = 0, H = 0, DPR = 1, cs = 40, ox = 0, oy = 0;
  function resize() {
    var r = $('stage').getBoundingClientRect();
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!lv) return;
    cs = Math.min(W / (lv.w + 1.6), H / (lv.h + 1.1), 72);
    ox = (W - lv.w * cs) / 2;
    oy = (H - (lv.h + 1.1) * cs) / 2 + 0.45 * cs;
  }
  window.addEventListener('resize', resize);
  function centre(x, y) { return { x: ox + (x + 0.5) * cs, y: oy + (y + 0.5) * cs }; }
  function edgePoint(side, cell) {
    var y = cell ? centre(cell.x, cell.y).y : oy + cs * 0.5;
    return { x: side === 0 ? ox - cs * 0.35 : ox + lv.w * cs + cs * 0.35, y: y };
  }
  function cellAt(px, py) {
    var x = Math.floor((px - ox) / cs), y = Math.floor((py - oy) / cs);
    return LB.inside(lv, x, y) ? { x: x, y: y } : null;
  }
  // Read by guide.js: a cell's box in page pixels.
  function cellRect(key) {
    var c = st && st.cells[key] ? st.cells[key] : null;
    if (!c) return null;
    return { left: ox + c.x * cs, top: oy + c.y * cs, size: cs };
  }

  var RING_COL = ['#8fd46e', '#62a84a', '#7d7038', '#6b4a2b', '#5a3a1e'];
  function perks() { var n = S.elder.rings; return { bloom: n >= 3, lantern: n >= 7, fly: n >= 14, nest: n >= 30 }; }

  function draw(now) {
    if (screen !== 'play' && screen !== 'end') return;
    var P = perks();
    // sky and river
    var sky = cx.createLinearGradient(0, 0, 0, H);
    var late = lv.days - st.day <= 1;
    sky.addColorStop(0, late ? '#f7d9a8' : '#bfe3f2'); sky.addColorStop(1, '#e8f4e0');
    cx.fillStyle = sky; cx.fillRect(0, 0, W, H);
    var ry = oy + lv.h * cs + cs * 0.15;
    cx.fillStyle = '#6fb6d8'; cx.fillRect(0, ry, W, H - ry);
    cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 2;
    for (var wv = 0; wv < 3; wv++) {
      cx.beginPath();
      for (var xx = 0; xx <= W; xx += 8) {
        var yy = ry + 8 + wv * 12 + Math.sin(xx / 22 + now / 600 + wv) * 2.5;
        if (xx === 0) cx.moveTo(xx, yy); else cx.lineTo(xx, yy);
      }
      cx.stroke();
    }
    // air dots
    cx.fillStyle = 'rgba(80,110,60,.16)';
    for (var y = 0; y < lv.h; y++) for (var x = 0; x < lv.w; x++) {
      var p = centre(x, y); cx.beginPath(); cx.arc(p.x, p.y, Math.max(1.5, cs * 0.04), 0, 6.3); cx.fill();
    }
    // cliffs
    cliff(0, ox, now); cliff(1, ox + lv.w * cs, now);
    // rocks and dew
    for (var rk in lv.rocks) { var rc = rk.split(',').map(Number); rock(rc[0], rc[1]); }
    for (var dk in lv.dew) if (!st.drunk[dk]) { var dc = dk.split(',').map(Number); dew(dc[0], dc[1], now); }

    // best path glow
    var best = LB.bestPath(st, 1);
    if (best && !cross) {
      cx.save(); cx.strokeStyle = best.rings >= LB.weight(lv) ? 'rgba(255,226,122,.7)' : 'rgba(255,255,255,.45)';
      cx.lineWidth = cs * 0.62; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.beginPath();
      best.path.forEach(function (key, i) { var c = st.cells[key], q = centre(c.x, c.y); if (i) cx.lineTo(q.x, q.y); else cx.moveTo(q.x, q.y); });
      cx.stroke(); cx.restore();
    }

    var cut = pend ? LB.subtree(st, pend) : [];
    var snapKey = cross && cross.fell && cross.r.snap ? LB.k(cross.r.snap.x, cross.r.snap.y) : null;
    // stems
    var keys = Object.keys(st.cells).sort(function (a, b) { return st.cells[a].born - st.cells[b].born; });
    keys.forEach(function (key) {
      var c = st.cells[key], q = centre(c.x, c.y), r = LB.rings(st, c), g = grown(key, now);
      var from;
      if (c.seed) from = { x: c.side === 0 ? ox - cs * 0.1 : ox + lv.w * cs + cs * 0.1, y: q.y };
      else from = centre(st.cells[c.parent].x, st.cells[c.parent].y);
      if (key === snapKey) return;
      var to = { x: from.x + (q.x - from.x) * g, y: from.y + (q.y - from.y) * g };
      stem(from, to, r, c.wild, cut.indexOf(key) >= 0);
      if (c.anchored) {
        var e = { x: c.side === 0 ? ox + lv.w * cs + cs * 0.15 : ox - cs * 0.15, y: q.y };
        if (g >= 1) { stem(q, e, r, false, cut.indexOf(key) >= 0); roots(e, c.side === 0 ? 1 : -1); }
      }
    });
    st.grafts.forEach(function (gk) {
      var a = st.cells[gk[0]], b = st.cells[gk[1]];
      stem(centre(a.x, a.y), centre(b.x, b.y), Math.min(LB.rings(st, a), LB.rings(st, b)), false, false);
    });
    // nodes: tree rings, leaves, flowers
    keys.forEach(function (key, i) {
      var c = st.cells[key], q = centre(c.x, c.y), r = LB.rings(st, c);
      if (grown(key, now) < 1 || c.tip || key === snapKey) return;
      node(q, r, c.wild);
      if (!c.wild && i % 2 === 0) leaf(q, (c.x + c.y) % 2 ? 1 : -1, now);
      if (P.bloom && r >= 2 && !c.wild && (c.x * 7 + c.y * 3) % 3 === 0) flower(q.x + cs * 0.18, q.y - cs * 0.2);
      if (P.lantern && !c.wild && c.depth % 4 === 2) lantern(q, now);
    });
    // buds
    LB.tips(st).forEach(function (t) {
      var key = LB.k(t.x, t.y), q = centre(t.x, t.y);
      if (grown(key, now) < 1) return;
      bud(t, q, now, key === sel, cut.indexOf(key) >= 0);
    });
    // steering targets
    if (sel && st.cells[sel]) {
      var sc = st.cells[sel];
      for (var d = 0; d < 8; d++) {
        if (!LB.canSteer(st, sc, d)) continue;
        var tx = sc.x + LB.DIRS[d][0], ty = sc.y + LB.DIRS[d][1], tq = centre(tx, ty);
        cx.fillStyle = d === sc.dir ? 'rgba(255,226,122,.85)' : 'rgba(255,255,255,.7)';
        cx.strokeStyle = '#e0a52a'; cx.lineWidth = 2;
        roundRect(tq.x - cs * 0.42, tq.y - cs * 0.42, cs * 0.84, cs * 0.84, cs * 0.2); cx.fill(); cx.stroke();
        arrow(centre(sc.x, sc.y), tq, '#b07a1a');
      }
    }
    if (pend && st.cells[pend]) {
      var pc = centre(st.cells[pend].x, st.cells[pend].y);
      emoji('✂️', pc.x, pc.y - cs * 0.45, cs * 0.55);
    }
    if (hintAt && hintAt.key && st.cells[hintAt.key] && now - hintAt.t < 4000) {
      var hc = st.cells[hintAt.key], hq = centre(hc.x, hc.y);
      cx.strokeStyle = 'rgba(255,200,40,' + (0.5 + 0.5 * Math.sin(now / 150)) + ')'; cx.lineWidth = 4;
      cx.beginPath(); cx.arc(hq.x, hq.y, cs * 0.48, 0, 6.3); cx.stroke();
      if (hintAt.dir != null) {
        var hx = hc.x + LB.DIRS[hintAt.dir][0], hy = hc.y + LB.DIRS[hintAt.dir][1], ht = centre(hx, hy);
        cx.fillStyle = 'rgba(255,226,122,.6)'; roundRect(ht.x - cs * 0.42, ht.y - cs * 0.42, cs * 0.84, cs * 0.84, cs * 0.2); cx.fill();
      }
      emoji(hintAt.pic, hq.x + cs * 0.35, hq.y - cs * 0.45, cs * 0.45);
    }
    // traveller
    traveller(now);
    if (P.fly) fireflies(now);
    if (P.nest) emoji('🪺', ox - cs * 0.45, oy - cs * 0.12, cs * 0.45);
    // particles
    fx = fx.filter(function (f) {
      var age = (now - f.t) / 1000;
      if (age > f.life) return false;
      cx.globalAlpha = 1 - age / f.life;
      cx.fillStyle = f.c; cx.beginPath();
      cx.arc(f.x + f.vx * age, f.y + f.vy * age + 140 * age * age, f.r, 0, 6.3); cx.fill();
      cx.globalAlpha = 1;
      return true;
    });
  }

  function grown(key, now) { var t = growAt[key]; return t ? Math.min(1, (now - t) / 380) : 1; }
  function roundRect(x, y, w, h, r) {
    cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r);
    cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath();
  }
  function emoji(e, x, y, size) {
    cx.font = Math.round(size) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(e, x, y);
  }
  function cliff(side, edge, now) {
    var top = oy - cs * 0.25, x0 = side === 0 ? 0 : edge, x1 = side === 0 ? edge : W;
    var g = cx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(side === 0 ? 0 : 1, '#9a7448'); g.addColorStop(side === 0 ? 1 : 0, '#7a5a36');
    cx.fillStyle = g;
    var outer = side === 0 ? 0 : W, sgn = side === 0 ? 1 : -1;
    cx.beginPath();
    cx.moveTo(outer, top); cx.lineTo(edge, top);
    for (var y = top; y <= H; y += cs * 0.5) cx.lineTo(edge + sgn * Math.sin(y * 0.7) * cs * 0.06, y);
    cx.lineTo(edge, H); cx.lineTo(outer, H); cx.closePath(); cx.fill();
    cx.strokeStyle = 'rgba(60,40,20,.25)'; cx.lineWidth = 2;
    for (var s = 1; s < 6; s++) { var yy = top + s * (H - top) / 6; cx.beginPath(); cx.moveTo(x0 + 4, yy); cx.lineTo(x1 - 4, yy + 6); cx.stroke(); }
    cx.fillStyle = '#6fb552'; cx.fillRect(x0, top - cs * 0.12, x1 - x0, cs * 0.18);
    cx.fillStyle = '#88c86a';
    for (var gx = x0 + 3; gx < x1; gx += 7) { cx.beginPath(); cx.moveTo(gx, top - cs * 0.1); cx.lineTo(gx + 2, top - cs * 0.26 - Math.sin(gx + now / 700) * 2); cx.lineTo(gx + 4, top - cs * 0.1); cx.fill(); }
  }
  function rock(x, y) {
    var p = centre(x, y), r = cs * 0.43;
    cx.fillStyle = '#8b8f8c'; cx.beginPath();
    cx.ellipse(p.x, p.y + r * 0.05, r, r * 0.88, 0, 0, 6.3); cx.fill();
    cx.fillStyle = '#a9ada8'; cx.beginPath(); cx.ellipse(p.x - r * 0.25, p.y - r * 0.25, r * 0.45, r * 0.3, -0.5, 0, 6.3); cx.fill();
    cx.strokeStyle = 'rgba(40,40,40,.25)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(p.x + r * 0.1, p.y - r * 0.2); cx.lineTo(p.x + r * 0.35, p.y + r * 0.3); cx.stroke();
  }
  function dew(x, y, now) {
    var p = centre(x, y), r = cs * 0.2, b = Math.sin(now / 400 + x) * cs * 0.04;
    cx.fillStyle = '#7ec8ff'; cx.beginPath();
    cx.moveTo(p.x, p.y - r * 1.7 + b); cx.quadraticCurveTo(p.x + r * 1.1, p.y + b, p.x, p.y + r + b);
    cx.quadraticCurveTo(p.x - r * 1.1, p.y + b, p.x, p.y - r * 1.7 + b); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.8)'; cx.beginPath(); cx.arc(p.x - r * 0.3, p.y - r * 0.2 + b, r * 0.25, 0, 6.3); cx.fill();
  }
  function stem(a, b, r, wild, cut) {
    var w = cs * (0.07 + 0.065 * r);
    cx.lineCap = 'round';
    cx.strokeStyle = cut ? '#e05a4a' : 'rgba(40,30,10,.35)'; cx.lineWidth = w + 3;
    cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
    cx.strokeStyle = cut ? '#f08a7a' : wild ? '#b5dc6a' : RING_COL[r]; cx.lineWidth = w;
    cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
    if (r >= 3 && !cut) { // bark lines
      cx.strokeStyle = 'rgba(40,25,10,.35)'; cx.lineWidth = 1;
      var dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len * w * 0.25, ny = dx / len * w * 0.25;
      cx.beginPath(); cx.moveTo(a.x + nx, a.y + ny); cx.lineTo(b.x + nx, b.y + ny); cx.moveTo(a.x - nx, a.y - ny); cx.lineTo(b.x - nx, b.y - ny); cx.stroke();
    }
  }
  function node(q, r, wild) {
    var rad = cs * (0.06 + 0.05 * r);
    cx.fillStyle = wild ? '#b5dc6a' : r >= 3 ? '#b58b55' : '#9cd47a';
    cx.beginPath(); cx.arc(q.x, q.y, rad, 0, 6.3); cx.fill();
    cx.strokeStyle = r >= 3 ? 'rgba(80,50,20,.7)' : 'rgba(40,80,20,.5)'; cx.lineWidth = 1;
    for (var i = 1; i <= r; i++) { cx.beginPath(); cx.arc(q.x, q.y, rad * i / r, 0, 6.3); cx.stroke(); }
  }
  function leaf(q, s, now) {
    var a = s * 0.7 + Math.sin(now / 900 + q.x) * 0.12;
    cx.save(); cx.translate(q.x + s * cs * 0.12, q.y - cs * 0.1); cx.rotate(-a);
    cx.fillStyle = '#5fb04a'; cx.beginPath(); cx.ellipse(0, -cs * 0.14, cs * 0.07, cs * 0.15, 0, 0, 6.3); cx.fill();
    cx.restore();
  }
  function flower(x, y) {
    cx.fillStyle = '#f6a6c4';
    for (var i = 0; i < 5; i++) { cx.beginPath(); cx.arc(x + Math.cos(i * 1.26) * cs * 0.06, y + Math.sin(i * 1.26) * cs * 0.06, cs * 0.05, 0, 6.3); cx.fill(); }
    cx.fillStyle = '#ffe27a'; cx.beginPath(); cx.arc(x, y, cs * 0.035, 0, 6.3); cx.fill();
  }
  function lantern(q, now) {
    var sw = Math.sin(now / 700 + q.x) * cs * 0.04, ly = q.y + cs * 0.38;
    cx.strokeStyle = '#5a3a1e'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(q.x, q.y); cx.lineTo(q.x + sw, ly); cx.stroke();
    cx.fillStyle = 'rgba(255,190,80,.35)'; cx.beginPath(); cx.arc(q.x + sw, ly, cs * 0.18, 0, 6.3); cx.fill();
    cx.fillStyle = '#f08a3a'; roundRect(q.x + sw - cs * 0.07, ly - cs * 0.08, cs * 0.14, cs * 0.16, cs * 0.04); cx.fill();
  }
  function roots(e, dir) {
    cx.strokeStyle = '#6b4a2b'; cx.lineWidth = 2;
    for (var i = -1; i <= 1; i++) { cx.beginPath(); cx.moveTo(e.x, e.y); cx.quadraticCurveTo(e.x + dir * cs * 0.2, e.y + i * cs * 0.1, e.x + dir * cs * 0.32, e.y + i * cs * 0.22); cx.stroke(); }
  }
  function arrow(a, b, col) {
    var dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    var tip = { x: b.x - ux * cs * 0.12, y: b.y - uy * cs * 0.12 }, s = cs * 0.16;
    cx.fillStyle = col; cx.beginPath();
    cx.moveTo(tip.x, tip.y); cx.lineTo(tip.x - ux * s - uy * s * 0.7, tip.y - uy * s + ux * s * 0.7);
    cx.lineTo(tip.x - ux * s + uy * s * 0.7, tip.y - uy * s - ux * s * 0.7); cx.fill();
  }
  function bud(t, q, now, chosen, cut) {
    var pulse = 1 + Math.sin(now / 260) * 0.06, r = cs * 0.2 * pulse;
    var look = LB.look(st, t), nq = centre(t.x + LB.DIRS[t.dir][0], t.y + LB.DIRS[t.dir][1]);
    if (chosen) { cx.fillStyle = 'rgba(255,226,122,.6)'; cx.beginPath(); cx.arc(q.x, q.y, cs * 0.46, 0, 6.3); cx.fill(); }
    // where it grows next
    var ghost = { x: q.x + (nq.x - q.x) * 0.62, y: q.y + (nq.y - q.y) * 0.62 };
    if (!st.over) arrow(q, ghost, look.what === 'blocked' ? 'rgba(200,70,50,.75)' : t.wild ? 'rgba(150,180,60,.7)' : 'rgba(60,120,40,.7)');
    cx.fillStyle = cut ? '#f08a7a' : t.wild ? '#d4ec7a' : '#7fd05e';
    cx.strokeStyle = '#3d7a2a'; cx.lineWidth = 2;
    cx.beginPath(); cx.arc(q.x, q.y, r, 0, 6.3); cx.fill(); cx.stroke();
    cx.fillStyle = '#4f9a3a'; cx.beginPath(); cx.ellipse(q.x + r * 0.5, q.y - r * 0.7, r * 0.35, r * 0.7, 0.8, 0, 6.3); cx.fill();
    if (t.wild && !st.over) emoji('✂️', q.x - cs * 0.3, q.y - cs * 0.32, cs * 0.3 * pulse);
    else if (look.what === 'blocked' && !st.over) emoji('✋', q.x + cs * 0.3, q.y - cs * 0.32, cs * 0.3);
    else if (t.hungry && !st.over) emoji('😴', q.x + cs * 0.3, q.y - cs * 0.32, cs * 0.3);
  }
  function fireflies(now) {
    for (var i = 0; i < 7; i++) {
      var x = ox + ((Math.sin(now / 2300 + i * 2.1) + 1) / 2) * lv.w * cs, y = oy + ((Math.cos(now / 1900 + i * 1.3) + 1) / 2) * lv.h * cs;
      cx.fillStyle = 'rgba(255,240,120,' + (0.4 + 0.4 * Math.sin(now / 200 + i)) + ')';
      cx.beginPath(); cx.arc(x, y, 3, 0, 6.3); cx.fill();
    }
  }
  function traveller(now) {
    var who = LB.TRAVELLERS[lv.who], size = cs * 0.7;
    if (!cross) {
      var seed = lv.seeds.filter(function (s) { return s.side === 0; })[0];
      var y = seed ? centre(0, seed.y).y : oy;
      var bob = Math.sin(now / 300) * 2;
      emoji(who.emoji, ox - cs * 0.42, oy - cs * 0.6 + bob, size);
      if (seed && y) return;
      return;
    }
    var stepMs = 330, t = (now - cross.t0) / stepMs, pts = cross.pts, i = Math.floor(t), f = t - i;
    if (i >= cross.stop) {
      var end = pts[Math.min(cross.stop, pts.length - 1)];
      if (!cross.r.ok) {
        if (!cross.fell) { cross.fell = true; cross.fallT = now; SFX.creak(); }
        var ft = (now - cross.fallT) / 1000, ry = oy + lv.h * cs + cs * 0.4;
        var fy = Math.min(ry, end.y + 300 * ft * ft);
        emoji(who.emoji, end.x, fy, size);
        if (fy >= ry && !cross.splashed) { cross.splashed = true; SFX.splash(); burst(end.x, ry, '#bfe6ff', 20); }
        if (ft > 1.4 && !cross.done) finishCross();
      } else {
        emoji(who.emoji, end.x, end.y - cs * 0.35, size);
        if (!cross.done) { cross.done = true; burst(end.x, end.y, '#ffe27a', 18); setTimeout(finishCross, 500); }
      }
      return;
    }
    var a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)];
    if (f < 0.05 && cross.lastStep !== i) { cross.lastStep = i; SFX.step(); }
    emoji(who.emoji, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f - cs * 0.35 - Math.abs(Math.sin(f * Math.PI)) * cs * 0.12, size);
  }
  function burst(x, y, c, n) {
    var t = performance.now();
    for (var i = 0; i < n; i++) fx.push({ x: x, y: y, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 160, r: 2 + Math.random() * 3, c: c, t: t, life: 0.8 });
  }

  function loop(now) { draw(now); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);

  // ------------------------------------------------------------------ touch

  var down = null;
  cv.addEventListener('pointerdown', function (e) {
    var r = cv.getBoundingClientRect();
    down = { x: e.clientX - r.left, y: e.clientY - r.top };
    var c = cellAt(down.x, down.y);
    down.cell = c;
    if (c && !st.over && !cross) {
      var key = LB.k(c.x, c.y), cell = st.cells[key];
      if (cell && cell.tip && key !== sel) { sel = key; pend = null; down.picked = true; SFX.steer(); }
    }
  });
  cv.addEventListener('pointerup', function (e) {
    if (!down || st.over || cross) { down = null; return; }
    var r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    var c = cellAt(px, py), d0 = down;
    down = null;
    if (!c) { sel = null; pend = null; return; }
    var key = LB.k(c.x, c.y), cell = st.cells[key];
    // a drag or tap from the chosen bud to a neighbour steers it
    if (sel && st.cells[sel] && key !== sel) {
      var s = st.cells[sel];
      for (var d = 0; d < 8; d++) {
        if (s.x + LB.DIRS[d][0] === c.x && s.y + LB.DIRS[d][1] === c.y) {
          if (LB.canSteer(st, s, d)) {
            push(); LB.steer(st, sel, d); SFX.steer();
            if (window.LBGuide) LBGuide.event('steer');
            sel = null; hintAt = null; hud(); return;
          }
          if (!cell) { toast('🪨 Can\'t grow there'); return; }
        }
      }
    }
    if (d0.picked) return;               // just chose this bud
    if (cell && cell.tip && key === sel) {
      if (cell.wild || pend === key) { pend = key; }
      else { sel = null; return; }
    }
    if (cell && !cell.seed) {
      if (pend === key) {
        push();
        var n = LB.snip(st, key);
        var q = centre(c.x, c.y);
        SFX.snip(); burst(q.x, q.y, '#8fd46e', 8 + n * 2);
        pend = null; sel = null; hintAt = null;
        if (window.LBGuide) LBGuide.event('snip');
        hud();
      } else { pend = key; sel = null; toast('✂️ Tap again to snip'); }
      return;
    }
    if (cell && cell.seed) { toast('🌰 The seed stays'); }
    sel = null; pend = null;
  });

  // ------------------------------------------------------------------ elder + badges

  function drawElder() {
    var c = $('elderCv'), g = c.getContext('2d'), n = S.elder.rings, P = perks();
    g.clearRect(0, 0, 300, 140);
    g.fillStyle = '#8a6a40'; g.fillRect(0, 50, 40, 90); g.fillRect(260, 50, 40, 90);
    g.fillStyle = '#6fb552'; g.fillRect(0, 46, 40, 6); g.fillRect(260, 46, 40, 6);
    g.fillStyle = '#6fb6d8'; g.fillRect(40, 120, 220, 20);
    var r = Math.min(4, 1 + Math.floor(n / 3)), w = 4 + Math.min(n, 30) * 0.5;
    g.strokeStyle = RING_COL[r]; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(38, 62); g.quadraticCurveTo(150, 100, 262, 62); g.stroke();
    if (n >= 2) { g.lineWidth = w * 0.5; g.beginPath(); g.moveTo(38, 70); g.quadraticCurveTo(150, 114, 262, 70); g.stroke(); }
    g.font = '18px sans-serif'; g.textAlign = 'center';
    if (P.bloom) ['🌸', '🌸', '🌸'].forEach(function (e, i) { g.fillText(e, 90 + i * 60, 80 + (i === 1 ? 6 : 0)); });
    if (P.lantern) ['🏮', '🏮'].forEach(function (e, i) { g.fillText(e, 120 + i * 60, 108); });
    if (P.fly) ['✨', '✨', '✨'].forEach(function (e, i) { g.fillText(e, 70 + i * 80, 30 + i * 8); });
    if (P.nest) g.fillText('🪺', 20, 40);
    if (!n) g.fillText('🌱', 30, 44);
    $('elderRings').textContent = n;
    $('elderList').innerHTML = LB.ELDER.map(function (e) {
      return '<div' + (n >= e.rings ? '' : ' class="off"') + '><span>' + e.icon + ' ' + e.rings + '</span><div><b>' + e.name + '</b>' + (e.note ? '<br><small>' + e.note + '</small>' : '') + '</div></div>';
    }).join('');
  }
  function drawBadges() {
    $('badgeList').innerHTML = LB.BADGES.map(function (b) {
      return '<div class="badge' + (S.badges[b.id] ? '' : ' off') + '"><span class="ic">' + b.icon + '</span><div><b>' + b.name + '</b><small>' + (b.sub || '') + '</small></div></div>';
    }).join('');
  }

  // ------------------------------------------------------------------ buttons

  $('playBtn').addEventListener('click', function () { startLevel(unlocked()); });
  $('dailyBtn').addEventListener('click', startDaily);
  $('mapBtn').addEventListener('click', function () { buildMap(); show('map'); });
  $('elderBtn').addEventListener('click', function () { drawElder(); show('elder'); });
  $('badgeBtn').addEventListener('click', function () { drawBadges(); show('badges'); });
  $('muteBtn').addEventListener('click', function () { S.muted = !S.muted; SFX.setMuted(S.muted); save(); refreshTitle(); });
  Array.prototype.forEach.call(document.querySelectorAll('.back'), function (b) { b.addEventListener('click', function () { show('title'); }); });
  $('homeBtn').addEventListener('click', function () { show('title'); });
  $('endHome').addEventListener('click', function () { show('title'); });
  $('growBtn').addEventListener('click', growDay);
  $('crossBtn').addEventListener('click', function () {
    var p = LB.bestPath(st, 1);
    if (!p) { toast('🌱 No vine reaches the far cliff yet'); return; }
    if (p.rings < LB.weight(lv) && !confirmTry) { confirmTry = true; toast('⚠️ Too thin! Tap 🔔 again to try anyway'); setTimeout(function () { confirmTry = false; }, 2500); return; }
    confirmTry = false;
    startCross(true);
  });
  var confirmTry = false;
  $('undoBtn').addEventListener('click', rewind);
  $('hintBtn').addEventListener('click', hint);
  $('rewindBtn').addEventListener('click', rewind);
  $('retryBtn').addEventListener('click', function () { if (mode.kind === 'daily') startDaily(); else startLevel(mode.idx); });
  $('nextBtn').addEventListener('click', function () { startLevel(Math.min(mode.idx + 1, LB.LEVELS.length - 1)); });
  $('shareBtn').addEventListener('click', share);
  $('guideAgain').addEventListener('click', function () { if (window.LBGuide) LBGuide.again(); startLevel(0); });

  // read by js/guide.js
  window.__lb = {
    screen: function () { return screen; }, mode: function () { return mode; }, state: function () { return st; },
    crossing: function () { return !!cross; }, cellRect: cellRect, isNew: function () { return !S.stats.crossings; }
  };

  show('title');
  // Open a daily straight from a shared link: #daily
  if (/daily/.test(location.hash)) startDaily();
})();
