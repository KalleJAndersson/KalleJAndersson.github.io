/*
 * Mind the Maze: screens, input, phases and the run animation.
 * Rules live in rules.js (MJ), drawing in render.js (MJDraw), sounds in audio.js (SFX).
 */
(function () {
  'use strict';
  var MJ = window.MJ, D = window.MJDraw;
  // W x H: the stage in layout pixels. 960 x 640 on a computer (scaled to fit), wider on a
  // phone held sideways, and the whole screen on a phone held upright (see fit()).
  var W = 960, H = 640, VW = 480, VH = 320, DPR = 1, upright = false;

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('view'), ctx = canvas.getContext('2d');
  var off = document.createElement('canvas'); off.width = VW; off.height = VH;
  var octx = off.getContext('2d');

  // ---------------------------------------------------------------- scaling

  var stage = $('stage');
  function fit() {
    var ph = window.PHONE;
    if (ph && ph.update) ph.update();
    upright = !!(ph && ph.is && ph.portrait);
    var dpr = window.devicePixelRatio || 1;
    if (upright) {
      // phone held upright: the stage is the screen itself, laid out by CSS (html.phone.portrait)
      W = window.innerWidth; H = window.innerHeight;
      stage.style.width = W + 'px'; stage.style.height = H + 'px';
      stage.style.transform = 'none';
      DPR = Math.min(2.5, dpr);
    } else {
      // on a phone held sideways the stage gets wider than 960 px, so the map and the run
      // fill the screen and the HUD spreads out to the sides (see phone.js and style.css)
      H = 640; W = ph ? ph.wideWidth(960, H) : 960;
      stage.style.width = W + 'px'; stage.style.height = H + 'px';
      var s = Math.min(window.innerWidth / W, window.innerHeight / H);
      stage.style.transform = 'scale(' + s + ') translate(-' + W / 2 + 'px,-' + H / 2 + 'px)';
      DPR = Math.min(2.5, Math.max(1, dpr * s));
    }
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // first-person view: about 480 x 320 pixels worth of rays, in the screen's own shape
    VW = Math.round(Math.sqrt(153600 * W / H)); VH = Math.round(VW * H / W);
    off.width = VW; off.height = VH;
    layoutMap();
  }

  // The box the top-down map is drawn in: between the top bar and the bar at the bottom.
  var mapBox = { top: 60, h: 400 };
  function layoutMap() {
    var tb = $('topbar'), top = tb.offsetTop + tb.offsetHeight + 4, bottom = H * 0.75;
    ['viewBar', 'planBar'].forEach(function (id) { var b = $(id); if (!b.classList.contains('hidden')) bottom = b.offsetTop - 4; });
    if ($('hud').classList.contains('hidden')) top = 60;
    mapBox = { top: top, h: Math.max(80, bottom - top) };
  }

  /** A short buzz on phones that have it (Android). */
  function buzz(p) {
    if (!(window.PHONE && PHONE.is) || !navigator.vibrate) return;
    try { navigator.vibrate(p); } catch (e) { /* not allowed */ }
  }

  // ---------------------------------------------------------------- save data

  var save = { best: 0, unlocked: 1 };
  try { var raw = localStorage.getItem('mj.save'); if (raw) save = JSON.parse(raw); } catch (e) { /* storage blocked */ }
  function persist() { try { localStorage.setItem('mj.save', JSON.stringify(save)); } catch (e) { /* ignore */ } }

  // ---------------------------------------------------------------- state

  var S = null; // the current run of levels
  var phase = 'title';
  var KEYS = { left: '←', right: '→', ahead: '↑', jump: 'Space', duck: '↓', climb: 'C', wait: 'W' };

  // Expert mode (22 Dec, opens for the top 10%): half the time to look, no peeking, one life, double points.
  function newGame(level, party) {
    var expert = !party && !!window.Smart && Smart.isExpert();
    S = { level: level, score: 0, expert: expert, lives: expert ? 1 : MJ.START_LIVES, seed: (Date.now() % 100000) + 1, party: party || null };
    startLevel();
  }

  function startLevel() {
    S.cfg = MJ.levelConfig(S.level);
    // phone held upright: the same level as a tall maze, so the map uses the screen's height
    if (upright) S.cfg = MJ.tallConfig(S.cfg);
    if (S.expert) S.cfg = Object.assign({}, S.cfg, { view: Math.max(3, Math.round(S.cfg.view / 2)) });
    S.maze = MJ.makeMaze(S.cfg, S.seed + S.level * 31);
    S.viewTime = 0; S.fails = 0; S.plan = []; S.lastTick = 0;
    // party relay: split the route between the runners, a new runner starts each maze
    S.legs = S.party ? MJ.relayLegs(S.maze.plan.length, S.party.length, S.level - 1) : null;
    showIntro();
  }

  // ---------------------------------------------------------------- HUD

  function hud() {
    $('hLevel').textContent = S.level;
    $('hTheme').textContent = MJ.THEMES[S.cfg.theme].name;
    $('hScore').textContent = S.score;
    var l = ''; for (var i = 0; i < S.lives; i++) l += '♥';
    $('hLives').textContent = l || '–';
    var frac = Math.max(0, 1 - S.viewTime / S.cfg.view);
    $('memoFill').style.width = (frac * 100) + '%';
    $('memoText').textContent = frac > 0
      ? 'Memory bonus ' + Math.round(frac * 100) + '%  ·  ' + S.viewTime.toFixed(1) + ' s looked'
      : 'No memory bonus left  ·  ' + S.viewTime.toFixed(1) + ' s looked';
  }

  function show(id) {
    ['title', 'party', 'how', 'card'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
  }
  function bars(id) {
    ['viewBar', 'planBar', 'runBar'].forEach(function (b) { $(b).classList.toggle('hidden', b !== id); });
    $('hud').classList.toggle('hidden', !id && phase === 'title');
    document.documentElement.classList.toggle('ingame', phase !== 'title');
    layoutMap();
  }

  function iconCanvas(kind) {
    var c = document.createElement('canvas'); c.width = c.height = 44;
    var g = c.getContext('2d'); D.drawObstacleIcon(g, kind, 22, 22, 40);
    return c;
  }
  function legendHtml(container, cfg) {
    container.innerHTML = '';
    cfg.moves.forEach(function (mv) {
      var ob = MJ.MOVES[mv].obstacle;
      if (!ob) return;
      var d = document.createElement('div'); d.className = 'leg';
      d.appendChild(iconCanvas(ob));
      // the obstacle's name is left out on an upright phone, where the picture says it
      var nm = document.createElement('span'); nm.className = 'obn'; nm.textContent = MJ.OBSTACLES[ob].name + ' ';
      d.appendChild(nm);
      d.appendChild(document.createTextNode('→ ' + MJ.MOVES[mv].label));
      d.title = MJ.OBSTACLES[ob].name + ' → ' + MJ.MOVES[mv].label;
      container.appendChild(d);
    });
  }

  // ---------------------------------------------------------------- party relay

  var COLORS = ['#ff6b6b', '#4dabf7', '#69db7c', '#ffd43b', '#da77f2', '#ff922b'];
  var DOTS = ['🔴', '🔵', '🟢', '🟡', '🟣', '🟠'];
  var names = [];
  try { names = JSON.parse(localStorage.getItem('mj.party') || '[]'); } catch (e) { /* storage blocked */ }
  if (!names.length) names = ['', ''];

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function runner(p) { return S.party[p]; }
  function legNeed() { return S.maze.plan.length; }
  /** Index of the leg being planned now (the first one not yet full). */
  function planLeg() { return MJ.legOf(S.legs, S.plan.length); }
  function legBadge(leg, cls, text) {
    var r = runner(leg.p);
    return '<span class="legb ' + (cls || '') + '" style="--c:' + r.color + '">' + r.dot + ' ' + esc(r.name) + (text ? ' ' + text : '') + '</span>';
  }

  function showParty() {
    show('party');
    var box = $('runners'); box.innerHTML = '';
    names.forEach(function (n, i) {
      var d = document.createElement('label'); d.className = 'runner'; d.style.setProperty('--c', COLORS[i]);
      d.innerHTML = '<span class="dot">' + DOTS[i] + '</span>';
      var inp = document.createElement('input'); inp.maxLength = 12; inp.value = n; inp.placeholder = 'Runner ' + (i + 1);
      inp.oninput = function () { names[i] = inp.value; };
      d.appendChild(inp); box.appendChild(d);
    });
    $('addRunner').disabled = names.length >= COLORS.length;
    $('removeRunner').disabled = names.length <= 2;
    $('partyBest').textContent = save.partyBest ? 'Best team score: ' + save.partyBest : '';
  }
  function startParty() {
    try { localStorage.setItem('mj.party', JSON.stringify(names)); } catch (e) { /* ignore */ }
    var team = names.map(function (n, i) {
      return { name: (n || '').trim() || 'Runner ' + (i + 1), color: COLORS[i], dot: DOTS[i] };
    });
    SFX.unlock(); SFX.click(); newGame(1, team);
  }

  var batonTimer = 0;
  function baton(p, text) {
    var b = $('baton'), r = runner(p);
    b.style.setProperty('--c', r.color);
    b.textContent = text.replace('#', r.dot + ' ' + r.name);
    b.classList.add('on');
    clearTimeout(batonTimer);
    batonTimer = setTimeout(function () { b.classList.remove('on'); }, 1600);
  }
  function hideBaton() { clearTimeout(batonTimer); $('baton').classList.remove('on'); }

  /** The row of leg badges above the plan: who has planned, who is on now. */
  function renderLegBar() {
    var el = $('legBar');
    el.classList.toggle('hidden', !S.legs);
    if (!S.legs) return;
    var now = S.plan.length >= legNeed() ? -1 : planLeg();
    el.innerHTML = S.legs.map(function (l, j) {
      var got = Math.max(0, Math.min(l.n, S.plan.length - l.from));
      return legBadge(l, j === now ? 'now' : got === l.n ? 'ok' : '', got === l.n ? '✓' : got + '/' + l.n);
    }).join('') + (now >= 0 ? '' : '<span class="small">&nbsp;All legs planned. Run!</span>');
  }

  // ---------------------------------------------------------------- cards

  function card(html, buttons, cls) {
    $('card').className = 'screen' + (cls ? ' ' + cls : '');
    $('cardBody').innerHTML = html;
    var b = $('cardBtns'); b.innerHTML = '';
    buttons.forEach(function (bt, i) {
      var e = document.createElement('button'); e.textContent = bt[0];
      if (i === 0) e.className = 'big';
      e.onclick = function () { SFX.click(); bt[1](); };
      b.appendChild(e);
    });
    show('card');
    cardAction = buttons.length ? buttons[0][1] : null;
  }
  var cardAction = null;

  /** The turn rule as two small pictures: a bend needs no move, a fork needs one. */
  function turnRule() {
    function pic(path, extra) {
      return '<svg viewBox="0 0 90 70" aria-hidden="true"><rect width="90" height="70" rx="8" fill="#2f6b2a"/>' +
        '<path d="' + path + '" fill="none" stroke="#c9b48a" stroke-width="20"/>' + extra + '</svg>';
    }
    var runner = '<path d="M45 48l8 16-8-4-8 4z" fill="#ffd23a" stroke="#3a2a00" stroke-width="1.5"/>';
    return '<div class="turnrule">' +
      '<div class="skip">' + pic('M45 70V25H90', '<path d="M45 44V25H74M67 18l8 7-8 7" fill="none" stroke="#3a2a00" stroke-width="3"/>' + runner) +
      '<b>Only one way?</b><span>Plan nothing. The runner turns by itself.</span></div>' +
      '<div class="pick">' + pic('M45 70V25M0 25H90', '<path d="M30 25H12M18 19l-7 6 7 6M60 25H78M72 19l7 6-7 6" fill="none" stroke="#3a2a00" stroke-width="3"/>' +
        '<circle cx="45" cy="25" r="11" fill="#ffd23a"/><text x="45" y="30.5" text-anchor="middle" font-size="16" font-weight="bold" fill="#3a2a00">?</text>' + runner) +
      '<b>More than one way?</b><span>Plan one move: which way to go.</span></div></div>';
  }

  function showIntro() {
    phase = 'intro'; bars(null); $('hud').classList.remove('hidden'); hud();
    var cfg = S.cfg, th = MJ.THEMES[cfg.theme], prev = S.level > 1 ? MJ.levelConfig(S.level - 1) : { moves: [] };
    var fresh = cfg.moves.filter(function (m) { return prev.moves.indexOf(m) < 0; });
    var world = Math.ceil(cfg.n / MJ.LEVELS_PER_WORLD);
    $('card').style.setProperty('--wall', th.wall);
    var html = '<div class="small">Level ' + cfg.n + (cfg.n > MJ.LEVELS.length ? ' (endless)'
      : ' · world ' + world + ' of ' + MJ.WORLDS.length + ' · maze ' + ((cfg.n - 1) % MJ.LEVELS_PER_WORLD + 1) + '/' + MJ.LEVELS_PER_WORLD) + (S.expert ? ' · 🎓 expert' : '') + '</div>' +
      '<div class="big">' + th.name + '</div>' +
      '<canvas id="lurker" width="240" height="240"></canvas><p class="who">Something lurks here: <b>' + th.monster.name + '</b>.</p>' +
      (th.tip && cfg.n <= MJ.LEVELS.length ? '<p class="small">' + th.tip + '</p>' : '');
    if (fresh.length && cfg.n > 1) { // level 1 shows the turn pictures instead
      html += '<div>' + fresh.map(function (m) {
        var mv = MJ.MOVES[m], ob = mv.obstacle ? MJ.OBSTACLES[mv.obstacle].name + ' → ' : 'New move: ';
        return '<span class="new">' + ob + mv.icon + ' <b>' + mv.label + '</b> (' + KEYS[m] + ')</span>';
      }).join('') + '</div>';
    }
    if (cfg.n === 1) html += turnRule() + '<p class="small">Left and right are from your runner\'s point of view.</p>';
    if (fresh.indexOf('ahead') >= 0) html += '<p class="small">If you can go straight on <b>or</b> turn off, that is a choice too. Plan ⬆ to go straight on.</p>';
    if (fresh.length && MJ.MOVES[fresh[0]].obstacle) html += '<p class="small">Every obstacle on your way needs its own move in the plan, in the order you reach it.</p>';
    if (S.legs) {
      html += '<div class="cardlegs">' + S.legs.map(function (l) { return legBadge(l, 'now', '· ' + l.n + (l.n === 1 ? ' move' : ' moves')); }).join('') + '</div>' +
        '<p class="small">👀 Look together and agree who remembers which part. 🏃 Then each runner plans their own leg, in order.</p>';
    }
    html += '<p>You can look for up to <b>' + cfg.view + ' s</b>. Hide the maze sooner for a bigger bonus.</p>';
    card(html, [['Show me the maze', startViewing]]);
    D.drawMonster($('lurker').getContext('2d'), th.monster, 120, 124, 178, 0);
  }

  // ---------------------------------------------------------------- phase: view

  var hideAt = 0;
  function startViewing() {
    phase = 'view'; show(null); bars('viewBar');
    hideAt = Math.max(S.cfg.view, S.viewTime + 3);
    legendHtml($('legend'), S.cfg);
    // level 1 marks every choice on the map, so its hint also shows on an upright phone
    $('viewBar').classList.toggle('teach', S.level === 1);
    $('viewHint').textContent = S.level === 1
      ? 'Only plan a move where you see a yellow ? on your way out. Bends turn by themselves.'
      : S.plan.length
      ? 'Peeking. Your plan is kept. The maze hides at ' + hideAt.toFixed(0) + ' s.'
      : S.legs ? 'Look together! Who remembers which part of the way out?'
      : 'Memorize the way out. The sooner you hide the maze, the more points.';
    hud();
    layoutMap();
  }

  function stopViewing() {
    if (phase !== 'view') return;
    SFX.hide();
    startPlanning();
  }

  // ---------------------------------------------------------------- phase: plan

  function startPlanning() {
    phase = 'plan'; show(null); bars('planBar');
    var mb = $('moveBtns'); mb.innerHTML = '';
    // turns in the order they point: left, straight on, right; then the obstacle moves
    var order = ['left', 'ahead', 'right'].concat(MJ.MOVE_ORDER);
    order.filter(function (m, i) { return S.cfg.moves.indexOf(m) >= 0 && order.indexOf(m) === i; }).forEach(function (m) {
      var mv = MJ.MOVES[m], b = document.createElement('button');
      b.className = 'mv ' + (mv.turn !== undefined ? 'turn' : 'act');
      b.innerHTML = '<span class="ico">' + mv.icon + '</span>' + mv.label + '<span class="kb">' + KEYS[m] + '</span>';
      b.onclick = function () { addMove(m); };
      mb.appendChild(b);
    });
    $('peekBtn').classList.toggle('hidden', !!S.expert);
    renderPlan();
    if (S.legs && S.plan.length < legNeed()) { var l = S.legs[planLeg()]; baton(l.p, '# plans ' + l.n + (l.n === 1 ? ' move' : ' moves')); }
    hud();
  }

  function renderPlan() {
    var el = $('planChips');
    renderChips(el, S.plan, -1, -1); renderLegBar();
    el.scrollTop = el.scrollHeight; // newest move in sight when the plan is long (phone)
    layoutMap();
  }

  function addMove(m) {
    if (phase !== 'plan' || S.cfg.moves.indexOf(m) < 0 || S.plan.length >= 60) return;
    if (S.legs && S.plan.length >= legNeed()) { SFX.undo(); return; } // every leg is full
    var before = S.legs ? planLeg() : 0;
    S.plan.push(m); SFX.click(); buzz(12);
    renderPlan();
    if (S.legs && S.plan.length < legNeed() && planLeg() !== before) {
      // this runner's leg is full: hand the phone on
      var l = S.legs[planLeg()]; SFX.baton();
      baton(l.p, '📱 Pass to #');
    }
  }
  function undo() { if (phase === 'plan' && S.plan.length) { S.plan.pop(); SFX.undo(); buzz(6); renderPlan(); } }

  function renderChips(el, plan, cur, bad) {
    el.innerHTML = '';
    if (S && S.legs) {
      // party: one slot per move of the route, coloured by the runner who owns it
      var n = Math.max(plan.length, legNeed());
      for (var i = 0; i < n; i++) {
        var c = document.createElement('div'), l = S.legs[MJ.legOf(S.legs, i)], m = plan[i];
        c.className = 'chip leg' + (!m ? ' slot' : i === bad ? ' bad' : i === cur ? ' cur' : i < cur ? ' done' : '');
        c.style.setProperty('--c', runner(l.p).color);
        c.innerHTML = '<span class="n">' + (i + 1) + '</span>' + (m ? MJ.MOVES[m].icon : '');
        if (m) c.title = MJ.MOVES[m].label;
        el.appendChild(c);
      }
      return;
    }
    if (!plan.length) {
      var e = document.createElement('div'); e.className = 'chip empty';
      var also = S.cfg.obstacles ? ', plus one move per obstacle' : '';
      e.textContent = window.PHONE && PHONE.is
        ? 'Only plan a turn where there is more than one way to go' + also + '. Tip: swipe ← ↑ → on the maze.'
        : 'Only plan a turn where there is more than one way to go' + also + '. Bends turn by themselves.';
      el.appendChild(e); return;
    }
    plan.forEach(function (m, i) {
      var c = document.createElement('div');
      c.className = 'chip' + (i === bad ? ' bad' : i === cur ? ' cur' : i < cur ? ' done' : '');
      c.innerHTML = '<span class="n">' + (i + 1) + '</span>' + MJ.MOVES[m].icon;
      c.title = MJ.MOVES[m].label;
      el.appendChild(c);
    });
  }

  // ---------------------------------------------------------------- phase: run

  var R = null; // run animation
  function startRun() {
    if (phase !== 'plan') return;
    if (!S.plan.length) { SFX.undo(); return; }
    if (S.legs && S.plan.length < legNeed()) {
      var w = S.legs[planLeg()]; SFX.undo();
      baton(w.p, '# still has moves to plan');
      return;
    }
    var res = MJ.simulate(S.maze, S.plan);
    phase = 'run'; bars('runBar'); hideBaton();
    renderChips($('runChips'), S.plan, -1, -1);
    // Lay the steps out on a timeline.
    var speed = 2.4 + Math.min(1.6, S.level * 0.12), t = 0, h = 0, list = [];
    res.steps.forEach(function (st) {
      var dur = 0;
      if (st.k === 'move') dur = Math.hypot(st.to.x - st.from.x, st.to.y - st.from.y) / speed;
      else if (st.k === 'turn') dur = 0.24;
      else if (st.k === 'wait') dur = 1.2;
      else if (st.k === 'win') dur = 1.0;
      else if (st.k === 'scare') dur = 2.2;
      list.push({ st: st, t0: t, t1: t + dur, h: h });
      if (st.k === 'turn') h = st.h1;
      t += dur;
    });
    R = { res: res, list: list, t: 0, i: 0, cur: -1, leg: -1, stepDist: 0, cam: { x: S.maze.start.x + 0.5, y: S.maze.start.y + 0.5, a: -Math.PI / 2, eye: 0.5 }, done: false, fired: {} };
    SFX.unlock();
  }

  function angleOf(h) { return (h - 1) * Math.PI / 2; }
  function bump(t, c, w) { var u = (t - c) / w; return Math.max(0, 1 - u * u); }

  function updateRun(dt) {
    if (!R || R.done) return;
    R.t += dt;
    while (R.i < R.list.length - 1 && R.t >= R.list[R.i].t1) R.i++;
    var e = R.list[R.i], st = e.st, u = e.t1 > e.t0 ? Math.min(1, (R.t - e.t0) / (e.t1 - e.t0)) : 1;
    var cam = R.cam;
    // fire one-shot effects on entering a step
    if (!R.fired[R.i]) {
      R.fired[R.i] = true;
      // marks are zero-length; apply all marks up to here
      for (var j = 0; j <= R.i; j++) if (R.list[j].st.k === 'mark') R.cur = R.list[j].st.uses;
      if (st.k === 'turn') SFX.turn();
      if (st.k === 'wait') SFX.blade();
      if (st.k === 'move' && st.act) setTimeout(function (a) { return function () { (SFX[a] || SFX.click)(); }; }(st.act), 250);
      if (st.k === 'scare') { SFX.scare(); buzz([80, 40, 160]); }
      if (st.k === 'win') { SFX.win(); buzz([20, 40, 20]); }
      var badIdx = st.k === 'scare' ? st.step : -1;
      renderChips($('runChips'), S.plan, st.k === 'scare' ? -1 : R.cur, badIdx);
      var curChip = $('runChips').querySelector('.cur, .bad');
      if (curChip) { var rc = $('runChips'); rc.scrollTop = Math.max(0, curChip.offsetTop - rc.offsetTop - 4); }
      if (S.legs) runLeg(st);
    }
    if (st.k === 'move') {
      var fx = st.from.x + 0.5, fy = st.from.y + 0.5, tx = st.to.x + 0.5, ty = st.to.y + 0.5;
      cam.x = fx + (tx - fx) * u; cam.y = fy + (ty - fy) * u; cam.a = angleOf(e.h);
      var eye = 0.5, d = Math.hypot(tx - fx, ty - fy) * u;
      if (st.act === 'jump') eye += 0.32 * bump(u, 0.5, 0.32);
      if (st.act === 'duck') eye -= 0.3 * bump(u, 0.5, 0.36);
      if (st.act === 'climb') eye += 0.42 * bump(u, 0.5, 0.4);
      eye += 0.018 * Math.sin(d * Math.PI * 2.2);
      cam.eye = eye;
      var stepN = Math.floor((R.t) * speedSteps());
      if (stepN !== R.stepDist) { R.stepDist = stepN; SFX.step(); }
    } else if (st.k === 'turn') {
      var dh = (st.h1 - st.h0 + 4) % 4; if (dh === 3) dh = -1;
      var k = u * u * (3 - 2 * u);
      cam.a = angleOf(st.h0) + dh * Math.PI / 2 * k; cam.eye = 0.5;
    } else if (st.k === 'scare') {
      var sh = u < 0.75 ? (1 - u) * 0.02 : 0;
      cam.a += (Math.random() - 0.5) * sh;
      if (st.reason.indexOf('pit') >= 0) cam.eye = Math.max(-0.6, 0.5 - u * 3);
      $('flash').style.opacity = u > 0.18 && u < 0.7 && !VBSettings.calm() ? (0.25 + 0.25 * Math.sin(R.t * 50)) : 0;
    }
    if (R.t >= R.list[R.list.length - 1].t1) {
      R.done = true; $('flash').style.opacity = 0;
      if (R.res.ok) levelWon(); else levelLost();
    }
  }
  function speedSteps() { return 3.2; }

  /** Party: who has the baton now. It passes right after a runner's last move. */
  function runLeg(st) {
    var leg = MJ.legOf(S.legs, Math.min(R.cur + 1, S.plan.length - 1));
    if (st.k === 'scare' || st.k === 'win') leg = st.k === 'scare' ? MJ.legOf(S.legs, st.step) : R.leg;
    var el = $('legRun'); el.classList.remove('hidden');
    el.innerHTML = S.legs.map(function (l, j) { return legBadge(l, j === leg ? 'now' : j < leg ? 'ok' : '', j < leg || st.k === 'win' ? '✓' : j === leg ? '🏃' : ''); }).join('');
    if (leg !== R.leg && st.k !== 'scare') {
      if (R.leg >= 0) { SFX.baton(); baton(S.legs[leg].p, '🏃 Baton to #!'); }
      else baton(S.legs[leg].p, '🏃 # runs first');
      R.leg = leg;
    }
  }

  // ---------------------------------------------------------------- results

  function levelWon() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    phase = 'result';
    var sc = MJ.score(S.cfg, S.maze.plan.length, S.viewTime, S.fails);
    var times = S.expert ? 2 : 1, total = sc.total * times, most = MJ.score(S.cfg, S.maze.plan.length, 0, 0).total * times;
    S.score += total;
    if (S.level + 1 > save.unlocked) save.unlocked = Math.min(MJ.LEVELS.length, S.level + 1);
    if (!S.party && window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: S.score });
    if (!S.party && S.score > save.best) save.best = S.score;
    persist(); hud();
    var extra = R.res.extra > 0 ? '<p class="small">You had ' + R.res.extra + ' move' + (R.res.extra > 1 ? 's' : '') + ' left over. No harm done.</p>' : '';
    var last = S.level === MJ.LEVELS.length;
    if (S.party) {
      if (S.score > (save.partyBest || 0)) save.partyBest = S.score;
      persist();
    }
    var html = '<div class="big">' + (last ? 'You escaped every maze!' : 'Escaped!') + '</div>' +
      (S.legs ? '<div class="cardlegs">' + S.legs.map(function (l) { return legBadge(l, 'now', '✓'); }).join('') + '</div>' : '') +
      '<table>' +
      '<tr><td>Moves in the route</td><td>' + S.maze.plan.length + '</td></tr>' +
      '<tr><td>Time looking at the maze</td><td>' + S.viewTime.toFixed(1) + ' s / ' + S.cfg.view + ' s</td></tr>' +
      '<tr><td>Route points</td><td>' + sc.base + '</td></tr>' +
      '<tr><td>Memory bonus (' + Math.round(sc.frac * 100) + '%)</td><td>+' + sc.memory + '</td></tr>' +
      '<tr><td>Flawless</td><td>' + (sc.flawless ? '+' + sc.flawless : '–') + '</td></tr>' +
      (S.expert ? '<tr><td>🎓 Expert</td><td>×2</td></tr>' : '') +
      '<tr class="total"><td>Level total</td><td>' + total + '</td></tr>' +
      '</table>' + extra +
      (last ? '<p>The mazes keep coming in endless mode. How far can you go?</p>' : '') +
      smart(true, { you: total, best: most, unit: 'points', higher: true, note: '(no mistakes, no looking time)' });
    card(html, [[last ? 'Keep running (endless)' : 'Next maze', function () { S.level++; startLevel(); }], ['Quit to title', toTitle]]);
  }

  /** Ranking, rarity and best possible score (shared/smart.js). Not for parties. */
  function smart(won, perfect) {
    if (S.party || !window.Smart) return '';
    return Smart.resultHtml({ level: (S.expert ? 'x' : '') + S.level, won: won, perfect: perfect });
  }

  function levelLost() {
    phase = 'result';
    S.lives--; S.fails++;
    hud();
    var st = R.res.steps[R.res.steps.length - 1];
    S.failAt = st.at;
    var mon = MJ.THEMES[S.cfg.theme].monster.name;
    // party: whose leg it happened on (the team shares the lives, so no blame, just where)
    var who = '';
    if (S.legs) {
      var bad = S.legs[MJ.legOf(S.legs, st.step)];
      who = '<div class="cardlegs">' + legBadge(bad, 'now', '· leg ' + (S.legs.indexOf(bad) + 1)) + '</div>';
    }
    if (S.lives <= 0) {
      if (window.Mailbox) Mailbox.finished(); // the round is over
      var team = S.party;
      if (team) { if (S.score > (save.partyBest || 0)) save.partyBest = S.score; }
      else if (S.score > save.best) save.best = S.score;
      persist();
      var bestNow = team ? save.partyBest : save.best;
      card('<div class="reason">' + st.reason + '</div>' + who + '<p>' + cap(mon) + ' got ' + (team ? 'the team' : 'you') + '.</p>' +
        '<div class="big">Game over</div><p>' + (team ? 'Team score' : 'Final score') + ' <b>' + S.score + '</b> on level ' + S.level + '.<br>Best ever: ' + bestNow + '</p>' + smart(false),
        [['Try again', function () { newGame(1, team); }], ['Quit to title', toTitle]], 'fail');
      return;
    }
    var where = st.step >= S.plan.length ? ' after your last move (the plan was too short)' : ' on move ' + (st.step + 1);
    card('<div class="reason">' + st.reason + '</div>' + who + '<p>' + cap(mon) + ' got ' + (S.party ? 'the team' : 'you') + where + '.</p>' +
      '<p>' + (S.party ? 'The team has' : 'You have') + ' <b>' + S.lives + '</b> ' + (S.lives === 1 ? 'life' : 'lives') + ' left. ' +
      (S.party ? 'The plan is kept so you can fix it together,' : 'Your plan is kept so you can fix it,') +
      '<br>and you get another look at the maze (the clock keeps counting).</p>' +
      // new players often plan a move for every bend, which shifts the whole plan
      (S.level <= MJ.LEVELS_PER_WORLD ? turnRule() : ''),
      [['Look again', startViewing]], 'fail');
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function toTitle() {
    phase = 'title'; S = null; R = null; bars(null); $('hud').classList.add('hidden'); hideBaton();
    $('legRun').classList.add('hidden');
    $('levelGrid').classList.add('hidden'); $('title').classList.remove('withgrid');
    $('bestLine').textContent = save.best ? 'Best score: ' + save.best : '';
    show('title');
  }

  // ---------------------------------------------------------------- drawing

  var titleMaze = MJ.makeMaze(MJ.levelConfig(4), 3);
  var lastTime = 0, clock = 0;

  function frame(now) {
    var dt = Math.min(0.05, (now - lastTime) / 1000 || 0); lastTime = now; clock += dt;
    if (phase === 'view') {
      S.viewTime += dt;
      if (Math.floor(S.viewTime) !== S.lastTick) { S.lastTick = Math.floor(S.viewTime); SFX.tick(); }
      if (S.viewTime >= hideAt) stopViewing();
      hud();
    }
    if (phase === 'run') updateRun(dt);
    draw();
    requestAnimationFrame(frame);
  }

  function draw() {
    ctx.imageSmoothingEnabled = true;
    if (phase === 'title' || !S) {
      drawFirstPerson(titleMaze, titleCam(), false);
      if (!$('title').classList.contains('hidden')) drawLurker();
      return;
    }
    if (phase === 'view') { D.drawMap(ctx, S.maze, W, mapBox.h, { top: mapBox.top, junctions: S.level === 1 }); return; }
    if (phase === 'plan' || phase === 'intro') { D.drawMap(ctx, S.maze, W, mapBox.h, { top: mapBox.top, hidden: true }); return; }
    if (R) drawFirstPerson(S.maze, R.cam, true);
  }

  // Start screen: something comes closer down the path, and is gone again. A new one every time.
  var LURKERS = Object.keys(MJ.THEMES).map(function (k) { return MJ.THEMES[k].monster; });
  var CALM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function drawLurker() {
    var u = CALM ? 0.6 : (clock % 7) / 7, a = Math.min(1, u * 4, (1 - u) * 14);
    var near = u * u, tall = H > W, size = (tall ? W * 0.5 : H * 0.3) * (0.25 + 0.75 * near);
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    D.drawMonster(ctx, LURKERS[CALM ? 0 : Math.floor(clock / 7) % LURKERS.length], W / 2 + Math.sin(clock * 1.3) * 8, H * (tall ? 0.44 : 0.47), size, CALM ? 0 : clock * 0.25);
    ctx.restore();
  }

  function titleCam() {
    // drift slowly along the title maze's route
    var p = titleMaze.path, f = (clock * 0.9) % (p.length - 1), i = Math.floor(f), u = f - i;
    var a = p[i], b = p[i + 1], c = p[Math.min(p.length - 1, i + 2)];
    var ang = Math.atan2(b.y - a.y, b.x - a.x), ang2 = Math.atan2(c.y - b.y, c.x - b.x);
    var da = ang2 - ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    return { x: a.x + 0.5 + (b.x - a.x) * u, y: a.y + 0.5 + (b.y - a.y) * u, a: ang + da * Math.max(0, u - 0.5) * 2, eye: 0.5 + 0.015 * Math.sin(clock * 9) };
  }

  function drawFirstPerson(m, cam, live) {
    var info = D.drawView(octx, VW, VH, m, cam, clock);
    D.drawObstacles(octx, VW, VH, m, cam, info, clock);
    ctx.drawImage(off, 0, 0, W, H);
    if (!live || !R) return;
    var e = R.list[R.i], st = e.st;
    // the monster
    if (st.k === 'scare') {
      var u = Math.min(1, (R.t - e.t0) / (e.t1 - e.t0));
      var mon = MJ.THEMES[m.theme].monster;
      var approach = Math.min(1, u / 0.22);
      var size = Math.min(H, W * 1.1) * (0.18 + 0.82 * approach * approach * approach) * (u > 0.22 ? 1 + (u - 0.22) * 0.35 : 1);
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.7, u * 2) + ')'; ctx.fillRect(0, 0, W, H);
      var shake = u > 0.2 && u < 0.75 ? 14 : 0;
      D.drawMonster(ctx, mon, W / 2 + (Math.random() - 0.5) * shake, H / 2 + 20 + (Math.random() - 0.5) * shake, size, R.t);
      if (u > 0.35) {
        ctx.font = 'bold 54px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff2a2a';
        ctx.fillText('CAUGHT!', W / 2, Math.max(110, H * 0.2));
      }
      ctx.restore();
    }
    if (st.k === 'win') {
      var w = Math.min(1, (R.t - e.t0) / (e.t1 - e.t0));
      ctx.fillStyle = 'rgba(255,252,225,' + w + ')'; ctx.fillRect(0, 0, W, H);
    }
  }

  // ---------------------------------------------------------------- input

  if (window.Smart) Smart.expert($('expertBtn'), { min: 5000, unit: 'points', rule: 'Half the time to look, no peeking, one life, double points', on: function () { SFX.click(); } });
  $('startBtn').onclick = function () { SFX.unlock(); SFX.click(); newGame(1); };
  $('levelsBtn').onclick = function () {
    SFX.click();
    var g = $('levelGrid'); g.innerHTML = '';
    for (var n = 1; n <= MJ.LEVELS.length; n++) {
      var b = document.createElement('button'), th = MJ.THEMES[MJ.LEVELS[n - 1].theme];
      b.innerHTML = n + '<small>' + (n <= save.unlocked ? th.name : '🔒') + '</small>';
      b.title = 'Level ' + n + ': ' + th.name;
      b.disabled = n > save.unlocked;
      b.onclick = (function (k) { return function () { SFX.unlock(); SFX.click(); newGame(k); }; })(n);
      g.appendChild(b);
    }
    g.classList.toggle('hidden');
    $('title').classList.toggle('withgrid', !g.classList.contains('hidden'));
  };
  $('howBtn').onclick = function () {
    SFX.click(); show('how');
    $('howTurns').innerHTML = turnRule();
    var h = $('howObs'); h.innerHTML = '';
    ['jump', 'duck', 'climb', 'wait'].forEach(function (m) {
      var d = document.createElement('div'); d.className = 'leg';
      d.appendChild(iconCanvas(MJ.MOVES[m].obstacle));
      d.appendChild(document.createTextNode(MJ.OBSTACLES[MJ.MOVES[m].obstacle].name + ' → ' + MJ.MOVES[m].label + ' (' + KEYS[m] + ')'));
      h.appendChild(d);
    });
  };
  $('partyBtn').onclick = function () { SFX.unlock(); SFX.click(); showParty(); };
  $('addRunner').onclick = function () { if (names.length < COLORS.length) { SFX.click(); names.push(''); showParty(); } };
  $('removeRunner').onclick = function () { if (names.length > 2) { SFX.undo(); names.pop(); showParty(); } };
  $('partyGo').onclick = startParty;
  $('partyBack').onclick = function () { SFX.click(); show('title'); };
  $('howBack').onclick = function () { SFX.click(); show('title'); };
  $('hideBtn').onclick = stopViewing;
  $('undoBtn').onclick = undo;
  $('clearBtn').onclick = function () { if (phase === 'plan') { S.plan = []; SFX.undo(); renderChips($('planChips'), S.plan, -1, -1); } };
  $('peekBtn').onclick = function () { if (phase === 'plan' && !S.expert) { SFX.click(); startViewing(); } };
  $('runBtn').onclick = startRun;

  // Phone: swipe on the hidden maze to plan turns (left, right, up = straight on).
  var swipe = null;
  canvas.addEventListener('touchstart', function (e) {
    if (phase !== 'plan' || e.touches.length !== 1) { swipe = null; return; }
    swipe = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  canvas.addEventListener('touchend', function (e) {
    if (!swipe || phase !== 'plan') return;
    var t = e.changedTouches[0], dx = t.clientX - swipe.x, dy = t.clientY - swipe.y; swipe = null;
    var min = 30;
    if (Math.abs(dx) > Math.abs(dy) * 1.3 && Math.abs(dx) > min) addMove(dx < 0 ? 'left' : 'right');
    else if (-dy > Math.abs(dx) * 1.3 && -dy > min) addMove('ahead');
  }, { passive: true });
  $('muteBtn').onclick = function () { $('muteBtn').textContent = SFX.toggle() ? '×' : '♪'; };
  $('muteBtn').textContent = SFX.isMuted() ? '×' : '♪';

  window.addEventListener('keydown', function (e) {
    var k = e.key;
    if (e.target && e.target.tagName === 'INPUT') { if (k === 'Enter') startParty(); return; } // typing a runner's name
    if (k === 'm' || k === 'M') { $('muteBtn').click(); return; }
    if (phase === 'view' && (k === 'Enter' || k === ' ')) { e.preventDefault(); stopViewing(); return; }
    if (phase === 'plan') {
      var map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'ahead', ' ': 'jump', ArrowDown: 'duck', c: 'climb', C: 'climb', w: 'wait', W: 'wait' };
      if (map[k]) { e.preventDefault(); addMove(map[k]); return; }
      if (k === 'Backspace') { e.preventDefault(); undo(); return; }
      if (k === 'Enter') { e.preventDefault(); startRun(); return; }
      if (k === 'p' || k === 'P') { if (!S.expert) { SFX.click(); startViewing(); } return; }
    }
    if ((phase === 'intro' || phase === 'result') && k === 'Enter' && cardAction) { e.preventDefault(); var a = cardAction; cardAction = null; SFX.click(); a(); }
  });

  // Debug/test hook (used by the headless check, harmless in play).
  window.MJGame = {
    state: function () { return { phase: phase, S: S, R: R }; },
    newGame: newGame, startParty: startParty, stopViewing: stopViewing, addMove: addMove, startRun: startRun,
    skip: function () { if (R) R.t = 1e9; }
  };

  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
  fit();
  toTitle();
  requestAnimationFrame(frame);
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return S && !S.party ? S.score : null; };
})();
