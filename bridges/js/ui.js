/*
 * The Lamplighter of Königsberg: screens and input.
 */
(function () {
  'use strict';

  var R = window.BridgesRules;
  var D = window.BridgesData;
  var Store = window.BridgesStorage;
  var A = window.BridgesAudio;
  var Render = window.BridgesRender;

  var $ = function (id) { return document.getElementById(id); };

  var state;
  var townBoard, town, board;
  var screen = 'town';
  var tab = 'walks';
  var cur = null;       // the walk on screen
  DayClock.watch(function () { return screen === 'walk' && cur && cur.mode === 'daily' && !cur.finished; }, 'walk-district');
  var modalQueue = [];
  var lastSave = 0, lastStats = 0;
  var lastRenderedShop = '';

  // ---------- formatting ----------

  function fmt(n) {
    if (n < 10 && n % 1 !== 0) return n.toFixed(1);
    if (n < 1e6) return Math.floor(n).toLocaleString('en-US');
    return (n / 1e6).toFixed(2) + ' million';
  }

  function duration(sec) {
    if (sec < 90) return Math.round(sec) + ' seconds';
    if (sec < 5400) return Math.round(sec / 60) + ' minutes';
    var h = Math.floor(sec / 3600), m = Math.round((sec - h * 3600) / 60);
    return h + ' h ' + m + ' min';
  }

  function stars(n, max) {
    var s = '';
    for (var i = 0; i < (max || 3); i++) s += i < n ? '★' : '☆';
    return s;
  }

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function save() { Store.save(R.serialize(state)); lastSave = Date.now(); }

  function haptic(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ } }

  // ---------- toasts and modals ----------

  function toast(text, kind) {
    var d = document.createElement('div');
    d.className = 'toast ' + (kind || '');
    d.textContent = text;
    var box = $('toasts');
    box.appendChild(d);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { d.classList.add('out'); }, 3600);
    setTimeout(function () { d.remove(); }, 4400);
  }

  // Modals queue up so a win, then a letter, show one after the other.
  function modal(title, bodyHtml, buttons) {
    modalQueue.push({ title: title, body: bodyHtml, buttons: buttons });
    if (modalQueue.length === 1) showModal();
  }

  function showModal() {
    var m = modalQueue[0];
    if (!m) { $('modal').classList.add('hidden'); return; }
    $('modal-title').textContent = m.title;
    $('modal-body').innerHTML = m.body;
    var box = $('modal-buttons');
    box.innerHTML = '';
    m.buttons.forEach(function (b) {
      var el = document.createElement('button');
      el.textContent = b.label;
      el.className = b.cls || 'big';
      el.onclick = function () {
        A.init();
        modalQueue.shift();
        if (b.fn) b.fn();
        showModal();
      };
      box.appendChild(el);
    });
    $('modal').classList.remove('hidden');
  }

  function closeAllModals() { modalQueue = []; $('modal').classList.add('hidden'); }

  // ---------- letters ----------

  function showLetter(l) {
    A.letter();
    state.lettersRead[l.id] = true;
    save();
    // a brand-new lamplighter goes straight from the welcome letter to the first town (with the guide)
    var fresh = l.id === 'welcome' && !Object.keys(state.stars || {}).length;
    modal(l.title, '<p class="from">From ' + esc(l.from) + '</p><div class="letter">' + esc(l.text) + '</div>',
      fresh ? [{ label: '🏮 Light the first lantern', fn: function () { A.init(); startLevel(D.LEVELS[0], 'level'); } }, { label: 'Fold the letter away', cls: 'big quiet' }]
        : [{ label: 'Fold the letter away', cls: 'big quiet' }]);
    renderLetters();
  }

  function newLetters() {
    return R.lettersAvailable(state, D).filter(function (l) { return !state.lettersRead[l.id]; });
  }

  // ---------- town screen ----------

  function nextLevel() {
    for (var i = 0; i < D.LEVELS.length; i++) {
      var l = D.LEVELS[i];
      if (!(state.stars[l.id] > 0) && R.levelUnlocked(state, D, l)) return l;
    }
    return null;
  }

  function lockedReason() {
    for (var i = 1; i < D.DISTRICTS.length; i++) {
      if (!R.districtUnlocked(state, D, i)) {
        var d = D.DISTRICTS[i];
        var need = d.lanterns - R.totalStars(state);
        if (!R.districtDone(state, D, D.DISTRICTS[i - 1].id)) return null;
        return need > 0 ? d.name + ' opens at ' + d.lanterns + ' 🏮 lanterns (' + need + ' more). Replay walks for more stars.' : null;
      }
    }
    return null;
  }

  function renderStats() {
    $('v-stars').textContent = R.totalStars(state) + '/' + D.LEVELS.length * 3;
    $('v-thaler').textContent = fmt(state.thaler);
    $('v-rate').textContent = '+' + fmt(R.ratePerMinute(state, D));
    var cat = state.decor.cat && R.catHere(state);
    $('btn-cat').classList.toggle('hidden', !cat);
    $('town-caption').textContent = town.caption(state);
    var affordable = D.DECOR.some(function (d) { return R.canBuy(state, D, d.id); });
    $('shop-dot').classList.toggle('hidden', !affordable || tab === 'shop');
    $('letters-dot').classList.toggle('hidden', newLetters().length === 0);
    if (tab === 'shop') renderShop(false);
  }

  function renderHome() {
    var nl = nextLevel();
    var btn = $('btn-continue');
    if (nl) {
      btn.textContent = (R.solvedCount(state) === 0 ? 'Begin: ' : 'Next: ') + nl.name;
      btn.disabled = false;
    } else {
      var why = lockedReason();
      btn.textContent = why ? 'Earn more lanterns to go on' : 'Every walk is done. Bravo!';
      btn.disabled = !!why;
      if (!why) btn.disabled = true;
    }
    // daily
    var key = R.dateKey();
    var dailyOpen = R.dailyUnlocked(state, D);
    var card = $('card-daily');
    card.disabled = !dailyOpen;
    card.classList.toggle('done', state.daily.last === key);
    card.classList.toggle('glow', dailyOpen && state.daily.last !== key);
    var streak = R.streakAlive(state, key) ? state.daily.streak : 0;
    if (!dailyOpen) $('daily-sub').textContent = 'Opens after the Altstadt';
    else if (state.daily.last === key) $('daily-sub').textContent = '✓ Done. 🔥 ' + streak + '-day streak. New town at midnight.';
    else $('daily-sub').textContent = streak ? '🔥 ' + streak + '-day streak. Keep it going!' : 'A new town every day';
    $('card-stroll').disabled = !dailyOpen;
    $('stroll-sub').textContent = dailyOpen ? (state.strolls ? state.strolls + ' strolls walked' : 'Endless little towns') : 'Opens after the Altstadt';
    renderWalks();
    renderShop(true);
    renderLetters();
    renderStats();
  }

  function renderWalks() {
    var box = $('panel-walks');
    box.innerHTML = '';
    var nl = nextLevel();
    D.DISTRICTS.forEach(function (d, di) {
      var open = R.districtUnlocked(state, D, di);
      var levels = R.districtLevels(D, d.id);
      var got = levels.reduce(function (a, l) { return a + (state.stars[l.id] || 0); }, 0);
      var sec = document.createElement('div');
      sec.className = 'district' + (open ? '' : ' locked');
      sec.innerHTML = '<h3>' + esc(d.name) + ' <small>' + (open ? got + '/' + levels.length * 3 + ' ★' : '🔒 ' + d.lanterns + ' 🏮') + '</small></h3><p>' + esc(d.blurb) + '</p>';
      var grid = document.createElement('div');
      grid.className = 'level-grid';
      levels.forEach(function (l) {
        var b = document.createElement('button');
        var unlocked = R.levelUnlocked(state, D, l);
        b.className = 'lvl' + (l === nl ? ' next' : '');
        b.disabled = !unlocked;
        b.innerHTML = '<span class="n">' + esc(l.name) + '</span><span class="s">' + (unlocked ? stars(state.stars[l.id] || 0) : '🔒') + '</span>';
        b.onclick = function () { A.init(); startLevel(l, 'level'); };
        grid.appendChild(b);
      });
      sec.appendChild(grid);
      box.appendChild(sec);
    });
  }

  function renderShop(force) {
    var key = JSON.stringify(state.decor) + '|' + Math.floor(state.thaler) + '|' + R.totalStars(state);
    if (!force && key === lastRenderedShop) return;
    lastRenderedShop = key;
    var box = $('shop');
    box.innerHTML = '';
    var lanterns = R.totalStars(state);
    D.DECOR.forEach(function (d) {
      var built = !!state.decor[d.id];
      var locked = d.needs && lanterns < d.needs;
      var can = R.canBuy(state, D, d.id);
      var row = document.createElement('button');
      row.className = 'item' + (built ? ' built' : locked ? ' locked' : can ? '' : ' cant');
      row.disabled = built || !can;
      var effect = d.mult ? 'Every stroller stays longer: ×' + d.mult : '+' + d.rate + ' thaler a minute';
      row.innerHTML = '<span class="icon">' + d.icon + '</span>' +
        '<span><span class="name">' + esc(d.name) + '</span><span class="desc">' + esc(d.text) + '</span><span class="meta">' + effect + '</span></span>' +
        '<span class="cost">' + (built ? '✓' : locked ? '🔒 ' + d.needs + ' 🏮' : '🪙 ' + fmt(d.cost)) + '</span>';
      row.onclick = function () {
        A.init();
        if (R.buy(state, D, d.id)) {
          A.buy();
          toast(d.icon + ' ' + d.name + ' added to the town', 'gold');
          save();
          renderShop(true); renderStats();
        }
      };
      box.appendChild(row);
    });
  }

  function renderLetters() {
    var box = $('letters');
    box.innerHTML = '';
    var avail = R.lettersAvailable(state, D);
    D.LETTERS.forEach(function (l) {
      var open = avail.indexOf(l) >= 0;
      var b = document.createElement('button');
      b.className = 'letter-row' + (open ? (state.lettersRead[l.id] ? '' : ' unread') : ' sealed');
      b.disabled = !open;
      b.innerHTML = open ? '<span class="from">' + esc(l.from) + '</span><span class="t">' + (state.lettersRead[l.id] ? '' : '✉️ ') + esc(l.title) + '</span>'
        : '<span class="from">Sealed</span><span class="t">A letter yet to come</span>';
      b.onclick = function () { showLetter(l); renderStats(); };
      box.appendChild(b);
    });
  }

  function setTab(t) {
    tab = t;
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === t); });
    ['walks', 'shop', 'letters'].forEach(function (p) { $('panel-' + p).classList.toggle('hidden', p !== t); });
    if (t === 'shop') renderShop(true);
    renderStats();
  }

  function showTown() {
    screen = 'town';
    cur = null;
    $('screen-walk').classList.add('hidden');
    $('screen-town').classList.remove('hidden');
    renderHome();
    var nlist = newLetters();
    if (nlist.length) showLetter(nlist[0]);
  }

  // ---------- a walk ----------

  function districtName(level) {
    if (level.daily) return 'Tonight\'s walk';
    if (level.random) return 'Evening stroll';
    var d = D.DISTRICTS.filter(function (x) { return x.id === level.district; })[0];
    return d ? d.name : '';
  }

  function startLevel(level, mode) {
    screen = 'walk';
    $('screen-town').classList.add('hidden');
    $('screen-walk').classList.remove('hidden');
    cur = {
      level: level, mode: mode,
      phase: R.needsSetup(level) ? 'setup' : 'walk',
      built: [], closed: [],
      walk: null,
      run: { hints: 0, undos: 0, restarts: 0, wrongClaims: 0 },
      hintItem: null, hintLand: null,
      showCount: false,
      graph: graphPref(),
      finished: false,
      stuckShown: false,
      prevItem: null
    };
    if (mode === 'level') LevelTime.start(level.id);
    if (cur.phase === 'walk') cur.walk = R.newWalk(level, {});
    $('walk-district').textContent = districtName(level);
    $('walk-name').textContent = level.name;
    boardView = makeView();
    board.setView(boardView);
    board.resize();
    refreshWalk();
    say(level.intro || defaultIntro(level));
    if (window.KGuide && mode === 'level' && level === D.LEVELS[0]) window.KGuide.auto(true);
  }

  function defaultIntro(level) {
    var parts = [];
    if (level.start) parts.push('Start at ' + Render.nodeById(level, level.start).name + '.');
    if (level.end === 'start') parts.push('End where you began.');
    else if (level.end) parts.push('End at ' + Render.nodeById(level, level.end).name + '.');
    parts.push('Light every bridge exactly once.');
    return parts.join(' ');
  }

  function gIndexOf(it) {
    if (!cur.walk) return -1;
    var es = cur.walk.g.edges;
    for (var i = 0; i < es.length; i++) if (es[i].from === it.from && es[i].i === it.i) return i;
    return -1;
  }

  function itemOfG(i) {
    var e = cur.walk.g.edges[i];
    return board.layoutOf().byKey[e.from + ':' + e.i];
  }

  function makeView() {
    return {
      level: cur.level,
      state: function (it) {
        if (cur.phase === 'setup') {
          if (it.site) return cur.built.indexOf(it.i) >= 0 ? 'new' : 'ghost';
          return cur.closed.indexOf(it.i) >= 0 ? 'closed' : 'dark';
        }
        if (it.site && cur.built.indexOf(it.i) < 0) return null;
        if (!it.site && cur.closed.indexOf(it.i) >= 0) return 'closed';
        var gi = gIndexOf(it);
        if (gi < 0 || it.key === cur.pendingKey) return 'dark';
        return (cur.walk.used & (1 << gi)) ? 'lit' : 'dark';
      },
      hidden: function (it) { return cur.phase === 'walk' && it.site && cur.built.indexOf(it.i) < 0; },
      glow: function (it) {
        if (cur.phase !== 'walk' || !cur.walk || cur.walk.at === null || board.busy()) return false;
        return R.moves(cur.walk).indexOf(gIndexOf(it)) >= 0;
      },
      get glowLands() {
        if (cur.phase !== 'walk' || !cur.walk || cur.walk.start !== null) return null;
        return cur.level.start ? [cur.level.start] : null;
      },
      get walker() {
        if (!cur.walk || cur.walk.at === null) return null;
        return { at: cur.walk.at, item: cur.prevItem };
      },
      get counts() {
        if (!cur.showCount) return null;
        return R.degrees(cur.phase === 'walk' ? cur.walk.g : R.makeGraph(cur.level, { built: cur.built, closed: cur.closed }));
      },
      get hintItem() { return cur.hintItem; },
      get hintLand() { return cur.hintLand; },
      extra: function (ctx, h) { if (cur && cur.graph) drawGraph(ctx, h); }
    };
  }

  // ---------- Euler's view: the town as a graph (20 Dec, Kalle: "even more nerdy") ----------

  // Euler named the four lands of Königsberg A, B, C and D and wrote a walk as the lands it
  // passes through. We do the same.
  function letterOf(id) {
    var ns = cur.level.nodes;
    for (var i = 0; i < ns.length; i++) if (ns[i].id === id) return String.fromCharCode(65 + i);
    return '?';
  }
  function vertexAt(n) {
    if (n.kind !== 'bank') return { x: n.x, y: n.y };
    var p = Render.standPoint(cur.level, n.id, null);
    return { x: 50, y: p.y + (n.side === 'top' ? -3 : 3) };
  }
  function currentGraph() {
    return cur.phase === 'walk' && cur.walk ? cur.walk.g : R.makeGraph(cur.level, { built: cur.built, closed: cur.closed });
  }
  function drawGraph(ctx, h) {
    var lvl = cur.level, X = h.X, Y = h.Y, U = h.U, view = board.layoutOf();
    ctx.save();
    ctx.fillStyle = 'rgba(8, 12, 28, 0.78)';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    // faint grid paper
    ctx.strokeStyle = 'rgba(140, 170, 230, 0.10)'; ctx.lineWidth = 1;
    for (var gx = 0; gx <= 100; gx += 5) { ctx.beginPath(); ctx.moveTo(X(gx), Y(0)); ctx.lineTo(X(gx), Y(140)); ctx.stroke(); }
    for (var gy = 0; gy <= 140; gy += 5) { ctx.beginPath(); ctx.moveTo(X(0), Y(gy)); ctx.lineTo(X(100), Y(gy)); ctx.stroke(); }
    var pos = {}; lvl.nodes.forEach(function (n) { pos[n.id] = vertexAt(n); });
    var pairCount = {}, pairSeen = {};
    var items = view.items.filter(function (it) { var st = makeViewState(it); return st && st !== 'closed' && st !== 'ghost'; });
    items.forEach(function (it) { var k = [it.a, it.b].sort().join('|'); pairCount[k] = (pairCount[k] || 0) + 1; });
    var g = currentGraph(), deg = R.degrees(g), odd = 0;
    var moving = cur.walk && cur.walk.at !== null ? R.moves(cur.walk) : [];
    items.forEach(function (it) {
      var k = [it.a, it.b].sort().join('|'), n = pairCount[k], j = pairSeen[k] = (pairSeen[k] || 0) + 1;
      var a = pos[it.a], b = pos[it.b];
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
      var bend = (j - (n + 1) / 2) * 9 * (it.a < it.b ? 1 : -1);
      var cx = mx - dy / L * bend, cy = my + dx / L * bend;
      var st = makeViewState(it), gi = gIndexOf(it), lit = st === 'lit', next = gi >= 0 && moving.indexOf(gi) >= 0;
      ctx.strokeStyle = lit ? '#f4c55a' : next ? 'rgba(160, 230, 255, 0.95)' : 'rgba(220, 225, 240, 0.55)';
      ctx.lineWidth = U(lit ? 1.1 : 0.8);
      ctx.setLineDash(it.kind === 'ferry' ? [U(1.5), U(1.5)] : []);
      ctx.beginPath(); ctx.moveTo(X(a.x), Y(a.y)); ctx.quadraticCurveTo(X(cx), Y(cy), X(b.x), Y(b.y)); ctx.stroke();
      ctx.setLineDash([]);
      if (it.kind === 'oneway') {
        // arrow head at the middle of the curve, pointing a -> b
        var qx = 0.25 * a.x + 0.5 * cx + 0.25 * b.x, qy = 0.25 * a.y + 0.5 * cy + 0.25 * b.y;
        var tx = b.x - a.x, ty = b.y - a.y, tl = Math.sqrt(tx * tx + ty * ty) || 1; tx /= tl; ty /= tl;
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath(); ctx.moveTo(X(qx + tx * 2.2), Y(qy + ty * 2.2));
        ctx.lineTo(X(qx - tx * 1.6 - ty * 1.6), Y(qy - ty * 1.6 + tx * 1.6)); ctx.lineTo(X(qx - tx * 1.6 + ty * 1.6), Y(qy - ty * 1.6 - tx * 1.6)); ctx.fill();
      }
    });
    lvl.nodes.forEach(function (n) {
      var p = pos[n.id], d = deg[n.id] || 0, isOdd = d % 2 === 1;
      if (isOdd) odd++;
      ctx.fillStyle = isOdd ? '#e8735a' : '#5fbf86';
      ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), U(4.2), 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = U(0.6);
      ctx.strokeStyle = cur.walk && cur.walk.at === n.id ? '#fff' : 'rgba(0,0,0,.5)'; ctx.stroke();
      ctx.fillStyle = '#10142a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold ' + Math.max(11, U(4)) + 'px Georgia, serif';
      ctx.fillText(letterOf(n.id), X(p.x), Y(p.y) + 1);
      ctx.fillStyle = '#e9eefc'; ctx.font = Math.max(9, U(2.6)) + 'px Georgia, serif';
      ctx.fillText('deg ' + d, X(p.x), Y(p.y + 6.6));
    });
    // legend
    ctx.fillStyle = 'rgba(233, 238, 252, 0.92)'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = Math.max(10, U(2.9)) + 'px Georgia, serif';
    var V = lvl.nodes.length, E = items.filter(function (it) { return it.kind !== 'ferry'; }).length;
    ctx.fillText('Euler\'s view   V = ' + V + ' lands   E = ' + E + ' bridges   odd vertices: ' + odd, X(2), Y(1.5));
    ctx.fillText(odd === 0 ? 'All even: a closed walk (a circuit) exists.' : odd === 2 ? 'Two odd: a walk exists, from one odd land to the other.' : 'More than two odd: no walk can light every bridge once.', X(2), Y(5.5));
    ctx.restore();
  }
  // the bridge state as the board draws it (makeView's state(), without building a new view)
  function makeViewState(it) { return boardView ? boardView.state(it) : null; }
  var boardView = null;

  function toggleGraph() {
    if (!cur) return;
    cur.graph = !cur.graph;
    try { localStorage.setItem('lamplighter.graph', cur.graph ? '1' : '0'); } catch (e) { /* ignore */ }
    A.init();
    if (window.KGuide) window.KGuide.event('graph');
    refreshWalk();
  }

  function graphPref() { try { return localStorage.getItem('lamplighter.graph') === '1'; } catch (e) { return false; } }

  function notation() {
    if (!cur || !cur.walk || cur.walk.start === null) return '';
    return cur.walk.lands.map(letterOf).join('');
  }

  var sayTimer = null;
  function say(text, warn) {
    var m = $('walk-msg');
    m.textContent = text || '';
    m.classList.toggle('warn', !!warn);
    clearTimeout(sayTimer);
  }

  function refreshWalk() {
    var lvl = cur.level;
    var setup = cur.phase === 'setup';
    $('setup-bar').classList.toggle('hidden', !R.needsSetup(lvl));
    if (R.needsSetup(lvl)) {
      var n = R.setupCount(lvl);
      var have = lvl.build ? cur.built.length : cur.closed.length;
      if (setup) {
        $('setup-text').textContent = (lvl.build ? 'Build ' : 'Close ') + n + (lvl.build ? ' new bridge' : ' bridge') + (n > 1 ? 's' : '') + ': ' + have + '/' + n + ' chosen';
        $('btn-go').disabled = have !== n;
        $('btn-go').textContent = 'Start walking';
        $('btn-go').classList.remove('hidden');
      } else {
        $('setup-text').textContent = lvl.build ? 'New bridges built. Light them all.' : 'Closed for repairs. Light all the others.';
        $('btn-go').textContent = 'Change plan';
        $('btn-go').disabled = false;
      }
    }
    if (cur.walk) {
      $('walk-lit').textContent = R.lit(cur.walk) + '/' + R.requiredCount(cur.walk) + ' 🏮';
    } else {
      $('walk-lit').textContent = '0/' + (lvl.edges.filter(function (e) { return e[2] !== 'ferry'; }).length + (lvl.build ? lvl.build.count : 0) - (lvl.close ? lvl.close.count : 0)) + ' 🏮';
    }
    var claimOk = !R.needsSetup(lvl) && (lvl.claim || R.claimUnlocked(state, D)) && !lvl.random;
    $('btn-claim').classList.toggle('hidden', !claimOk);
    var countOk = R.countToolUnlocked(state, D);
    $('btn-count').classList.toggle('hidden', !countOk);
    $('btn-count').classList.toggle('on', cur.showCount);
    $('btn-undo').disabled = setup ? (cur.built.length + cur.closed.length === 0) : !(cur.walk && cur.walk.start !== null);
    $('btn-graph').classList.toggle('on', !!cur.graph);
    var nt = notation();
    $('walk-notation').textContent = nt ? 'Euler would write your walk as ' + nt : '';
  }

  function onBoardTap(ev) {
    if (!cur || cur.finished) return;
    A.init();
    if (board.busy()) { board.finishAnim(); return; }
    var hit = board.hitTest(ev.clientX, ev.clientY);
    if (!hit) return;
    cur.hintItem = null; cur.hintLand = null;
    if (cur.phase === 'setup') return setupTap(hit);
    var w = cur.walk;
    if (w.start === null) {
      var land = hit.land;
      if (!land && hit.item) {
        // a tap on a bridge before starting: start on the nearer end
        land = Render.nodeById(cur.level, nearerEnd(hit.item, hit));
      }
      if (!land) { say('Tap a piece of land to begin there.'); return; }
      if (!R.startAt(w, land.id)) {
        A.bump();
        say('Tonight the walk starts at ' + Render.nodeById(cur.level, cur.level.start).name + '.', true);
        return;
      }
      cur.prevItem = null;
      A.place(); haptic(10);
      if (window.KGuide) window.KGuide.event('start');
      say('Starting at ' + land.name + '. Tap a bridge to cross it.');
      refreshWalk();
      return;
    }
    var mv = R.moves(w);
    var choice = -1;
    if (hit.item) {
      var gi = gIndexOf(hit.item);
      if (mv.indexOf(gi) >= 0) choice = gi;
    }
    if (choice < 0 && hit.land && hit.land.id !== w.at) {
      // a tap on land: take the nearest unlit bridge that leads there
      var best = Infinity;
      mv.forEach(function (i) {
        var e = w.g.edges[i];
        if (R.other(e, w.at) !== hit.land.id) return;
        var it = itemOfG(i), dx = it.mid.x - hit.x, dy = it.mid.y - hit.y, d = dx * dx + dy * dy;
        if (e.kind === 'ferry') d += 400; // prefer bridges over the ferry
        if (d < best) { best = d; choice = i; }
      });
    }
    if (choice < 0) {
      if (hit.item) {
        var gi2 = gIndexOf(hit.item), e2 = gi2 >= 0 ? w.g.edges[gi2] : null;
        A.bump(); haptic(25);
        if (gi2 >= 0 && (w.used & (1 << gi2))) say('That lantern is already lit. Each bridge only once.', true);
        else if (e2 && e2.kind === 'oneway' && e2.b === w.at) say('That bridge only goes the other way.', true);
        else if (hit.item.from === 'edge' && cur.closed.indexOf(hit.item.i) >= 0) say('That bridge is closed for repairs.', true);
        else say('You can only cross a bridge from the land you stand on.', true);
      }
      return;
    }
    doCross(choice);
  }

  function nearerEnd(it, hit) {
    var da = Math.pow(it.endA.x - hit.x, 2) + Math.pow(it.endA.y - hit.y, 2);
    var db = Math.pow(it.endB.x - hit.x, 2) + Math.pow(it.endB.y - hit.y, 2);
    return da <= db ? it.a : it.b;
  }

  function doCross(i) {
    var w = cur.walk;
    var from = w.at;
    var it = itemOfG(i);
    var prev = cur.prevItem;
    R.cross(w, i);
    cur.prevItem = it;
    A.steps(0.7);
    haptic(8);
    // draw the old position during the walk animation
    var litNow = R.lit(w);
    cur.pendingKey = it.key;
    board.walkAcross(it, from, {
      prevItem: prev,
      onMid: function () { if (cur) cur.pendingKey = null; A.lantern(litNow); refreshWalk(); },
      onDone: function () { afterCross(); if (window.KGuide) window.KGuide.event('cross'); }
    });
    say('');
  }

  function afterCross() {
    if (!cur) return;
    var w = cur.walk;
    refreshWalk();
    if (w.done) { finish(false); return; }
    if (R.stuck(w)) {
      var dark = R.requiredCount(w) - R.lit(w);
      A.stuck();
      if (dark > 0) say('No unlit bridge leads on from here, and ' + dark + ' lantern' + (dark > 1 ? 's are' : ' is') + ' still dark. Undo a few steps, or restart.', true);
      else say('Every lantern is lit, but this is not where the walk must end. Undo and try another way.', true);
    } else {
      var left = R.requiredCount(w) - R.lit(w);
      if (left === 0) {
        var target = cur.level.end === 'start' ? Render.nodeById(cur.level, w.start).name : cur.level.end ? Render.nodeById(cur.level, cur.level.end).name : '';
        if (target) say('All lit! Now get to ' + target + '.');
      }
    }
  }

  function setupTap(hit) {
    var lvl = cur.level, it = hit.item;
    if (!it) return;
    var n = R.setupCount(lvl);
    if (lvl.build) {
      if (!it.site) { say('Tap one of the dashed sites to build a bridge there.'); return; }
      var k = cur.built.indexOf(it.i);
      if (k >= 0) { cur.built.splice(k, 1); A.tick(); }
      else if (cur.built.length < n) { cur.built.push(it.i); A.place(); haptic(10); board.burst(it.mid.x, it.mid.y, 10); }
      else { A.bump(); say('That is all the bridges the council will pay for. Tap a new one to take it back.', true); return; }
    } else if (lvl.close) {
      if (it.site) return;
      var j = cur.closed.indexOf(it.i);
      if (j >= 0) { cur.closed.splice(j, 1); A.tick(); }
      else if (cur.closed.length < n) { cur.closed.push(it.i); A.place(); haptic(10); }
      else { A.bump(); say('Only ' + n + ' may close. Tap a closed bridge to open it again.', true); return; }
    }
    say('');
    refreshWalk();
  }

  function goWalking() {
    A.init();
    if (cur.phase === 'setup') {
      if ((cur.level.build ? cur.built.length : cur.closed.length) !== R.setupCount(cur.level)) return;
      cur.phase = 'walk';
      cur.walk = R.newWalk(cur.level, { built: cur.built, closed: cur.closed });
      cur.prevItem = null;
      A.place();
      say(cur.level.start ? 'Plans approved. Begin at ' + Render.nodeById(cur.level, cur.level.start).name + '.' : 'Plans approved. Tap a piece of land to begin.');
    } else {
      // back to the plans
      if (cur.walk && cur.walk.path.length) cur.run.restarts++;
      cur.phase = 'setup';
      cur.walk = null;
      say('Change the plan, then start walking again.');
    }
    cur.hintItem = null; cur.hintLand = null;
    refreshWalk();
  }

  function undo() {
    A.init();
    if (!cur || cur.finished) return;
    if (board.busy()) board.finishAnim();
    cur.hintItem = null; cur.hintLand = null;
    if (cur.phase === 'setup') {
      if (cur.level.build) cur.built.pop(); else cur.closed.pop();
      A.tick(); refreshWalk(); return;
    }
    var w = cur.walk;
    if (w.start === null) return;
    cur.pendingKey = null;
    var hadPath = w.path.length > 0;
    R.undo(w);
    if (hadPath) cur.run.undos++;
    cur.prevItem = w.path.length ? itemOfG(w.path[w.path.length - 1]) : null;
    A.tick();
    say(w.start === null ? 'Tap a piece of land to begin.' : '');
    refreshWalk();
  }

  function restart() {
    A.init();
    if (!cur || cur.finished) return;
    if (board.busy()) board.finishAnim();
    cur.hintItem = null; cur.hintLand = null;
    if (cur.phase === 'setup') { cur.built = []; cur.closed = []; A.tick(); refreshWalk(); return; }
    if (cur.walk.path.length) cur.run.restarts++;
    cur.walk = R.newWalk(cur.level, { built: cur.built, closed: cur.closed });
    cur.prevItem = null;
    A.tick();
    say(cur.level.start ? 'Fresh start from ' + Render.nodeById(cur.level, cur.level.start).name + '.' : 'Fresh start. Tap a piece of land to begin.');
    refreshWalk();
  }

  function toggleCount() {
    A.init();
    cur.showCount = !cur.showCount;
    A.tick();
    if (cur.showCount) say('Euler\'s count: the bridges touching each land. Gold = odd. Ferries are not counted.');
    else say('');
    refreshWalk();
  }

  function hint() {
    A.init();
    if (!cur || cur.finished) return;
    if (board.busy()) board.finishAnim();
    var lvl = cur.level;
    if (cur.phase === 'setup') {
      var plans = R.workingChoices(lvl);
      var picked = lvl.build ? cur.built : cur.closed;
      var fit = plans.filter(function (p) {
        var list = lvl.build ? p.built : p.closed;
        return picked.every(function (x) { return list.indexOf(x) >= 0; });
      })[0];
      cur.run.hints++; DayClock.add(30);
      if (!fit) {
        say('No good plan uses everything you picked. Take one back (Undo).', true);
        return;
      }
      var list = lvl.build ? fit.built : fit.closed;
      var next = list.filter(function (x) { return picked.indexOf(x) < 0; })[0];
      if (next === undefined) { say('This plan works. Start walking!'); return; }
      cur.hintItem = board.layoutOf().byKey[(lvl.build ? 'site:' : 'edge:') + next];
      say(lvl.build ? 'Try building at the circled site.' : 'Try closing the circled bridge.');
      return;
    }
    if (lvl.expect === 'impossible' || (!lvl.random && !lvl.daily && !R.isPossible(lvl))) {
      cur.run.hints++; DayClock.add(30);
      cur.showCount = R.countToolUnlocked(state, D) || cur.showCount;
      refreshWalk();
      say('Look hard at the counts. Can there be a walk at all?');
      return;
    }
    var h = R.hint(cur.walk);
    cur.run.hints++; DayClock.add(30);
    if (!h) return;
    if (h.start) { cur.hintLand = h.start; say('Begin on ' + Render.nodeById(lvl, h.start).name + '.'); }
    else if (h.cross !== undefined) { cur.hintItem = itemOfG(h.cross); say('Cross the circled bridge next.'); }
    else if (h.undo) say('This walk can\'t finish any more. Undo ' + h.undo + ' step' + (h.undo > 1 ? 's' : '') + '.', true);
  }

  function claim() {
    A.init();
    if (!cur || cur.finished) return;
    modal('Write to Mr Euler?', '<p>You will tell him there is no walk that crosses every bridge exactly once here, whatever you try.</p>' +
      '<p class="small">If there is a way after all, he will say so kindly, but you lose the clean-walk star.</p>', [
      { label: '✉️ Send the letter', fn: sendClaim },
      { label: 'Keep trying', cls: 'big quiet' }
    ]);
  }

  function sendClaim() {
    if (R.isPossible(cur.level)) {
      cur.run.wrongClaims++; DayClock.add(30);
      A.bump();
      toast('Euler writes back: "I am fairly sure there is a way. Count again."', 'warm');
      say('Euler thinks it can be done. Keep looking.', true);
      return;
    }
    finish(true);
  }

  function finish(byClaim) {
    if (cur.finished) return;
    cur.finished = true;
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var lvl = cur.level, run = cur.run;
    var n = R.starsFor(run);
    A.win(); haptic([10, 40, 10, 40, 30]);
    board.celebrate();
    refreshWalk();
    var notes = '<ul class="star-notes">' +
      '<li>★ ' + (byClaim ? 'Proved it can\'t be done' : 'Every lantern lit') + '</li>' +
      '<li class="' + (run.hints ? 'miss' : '') + '">' + (run.hints ? '☆ Used a hint' : '★ No hints') + '</li>' +
      '<li class="' + (run.undos || run.restarts || run.wrongClaims ? 'miss' : '') + '">' + (run.undos || run.restarts || run.wrongClaims ? '☆ Took a step back' : '★ A clean walk, no going back') + '</li></ul>';
    var starHtml = '<div class="big-stars">' + [0, 1, 2].map(function (i) { return '<span class="' + (i < n ? '' : 'off') + '">🏮</span>'; }).join('') + '</div>';
    var title = byClaim ? 'Euler agrees!' : 'Every bridge is lit';
    var gD = R.degrees(currentGraph()), oddN = lvl.nodes.filter(function (nd) { return (gD[nd.id] || 0) % 2 === 1; }).length;
    var nerd = '<p class="nerd">' + (byClaim ? '' : '📐 In Euler\'s notation: <b>' + esc(notation()) + '</b><br>') +
      'V = ' + lvl.nodes.length + ', E = ' + currentGraph().edges.filter(function (e) { return e.kind !== 'ferry'; }).length + ', odd vertices = ' + oddN +
      (byClaim ? '' : (cur.walk.start === cur.walk.at ? ' · a circuit (it ends where it began)' : ' · an open trail from ' + letterOf(cur.walk.start) + ' to ' + letterOf(cur.walk.at))) + '</p>';
    var body = starHtml + notes + nerd;
    var buttons = [];
    if (cur.mode === 'level') {
      var openBefore = [];
      D.DISTRICTS.forEach(function (d, i) { if (R.districtUnlocked(state, D, i)) openBefore.push(i); });
      var time = LevelTime.finish(n, state.stars[lvl.id]);
      var r = R.finishLevel(state, D, lvl, n);
      if (time) body += '<p class="small">' + time + '</p>';
      body += '<p>' + (r.reward ? '🪙 +' + r.reward + ' thaler' : 'Your best is still ' + stars(state.stars[lvl.id]) + '.') + '</p>';
      if (byClaim) body += '<p class="small">"Quite right. ' + esc(claimReason(lvl)) + '"</p>';
      var nl = nextLevel();
      if (nl) buttons.push({ label: 'Next: ' + nl.name, fn: function () { startLevel(nl, 'level'); } });
      if (n < 3) buttons.push({ label: 'Try for all three', cls: 'big quiet', fn: function () { startLevel(lvl, 'level'); } });
      buttons.push({ label: 'Back to town', cls: 'big quiet', fn: showTown });
      // a district opens?
      D.DISTRICTS.forEach(function (d, i) {
        if (i > 0 && openBefore.indexOf(i) < 0 && R.districtUnlocked(state, D, i)) {
          setTimeout(function () { toast('🔓 ' + d.name + ' is open!', 'gold'); A.cathedral(0); }, 600);
        }
      });
    } else if (cur.mode === 'daily') {
      var key = lvl.id.replace('daily-', '');
      var dr = R.finishDaily(state, key);
      body += dr.already ? '<p>Already walked today. See you tomorrow evening!</p>' : '<p>🪙 +' + dr.reward + ' thaler · 🔥 ' + dr.streak + '-day streak</p><p class="small">Strollers tip a little more for every day in a row (up to 10).</p>';
      DayClock.finish();
      body += DayClock.resultHtml('A hint or a wrong letter costs 30 s');
      buttons.push({ label: 'Back to town', fn: showTown });
    } else {
      var sr = R.finishStroll(state);
      body += '<p>🪙 +' + sr.reward + ' thaler</p>';
      buttons.push({ label: 'Another stroll', fn: function () { startStroll(); } });
      buttons.push({ label: 'Back to town', cls: 'big quiet', fn: showTown });
    }
    save();
    setTimeout(function () {
      modal(title, body, buttons);
      var nlist = newLetters();
      if (nlist.length) showLetter(nlist[0]);
    }, byClaim ? 200 : 900);
  }

  function claimReason(lvl) {
    var g = R.makeGraph(lvl), odd = R.oddLands(g);
    if (odd.length > 2) return odd.length + ' lands have an odd number of bridges, and a walk allows two at most.';
    if (lvl.edges.some(function (e) { return e[2] === 'oneway'; })) return 'The arrows don\'t balance: some land has more ways out than ways in.';
    return 'There is no way to finish where the walk must end.';
  }

  function startDaily() {
    A.init();
    startLevel(R.dailyLevel(R.dateKey()), 'daily');
  }

  function startStroll() {
    startLevel(R.strollLevel(state.strolls + 1), 'stroll');
  }

  function back() {
    A.init();
    if (board.busy()) board.finishAnim();
    closeAllModals();
    save();
    showTown();
  }

  // ---------- settings ----------

  function settings() {
    A.init();
    var body = '<div class="setting-row"><span>Sound</span><button class="toggle" id="t-sound">' + (A.soundOn() ? 'On' : 'Off') + '</button></div>' +
      '<div class="setting-row"><span>Music box</span><button class="toggle" id="t-music">' + (A.musicOn() ? 'On' : 'Off') + '</button></div>' +
      '<p class="small">Saved on this device. Strollers keep tipping for up to 12 hours while you are away.</p>' +
      '<p class="small">Based on Euler\'s real 1736 paper on the Seven Bridges of Königsberg.</p>';
    modal('Settings', body, [
      { label: 'Read the first letter again', cls: 'big quiet', fn: function () { showLetter(D.LETTERS[0]); } },
      { label: 'Start over', cls: 'big quiet', fn: confirmReset },
      { label: 'Close' }
    ]);
    $('t-sound').onclick = function () { A.setSound(!A.soundOn()); this.textContent = A.soundOn() ? 'On' : 'Off'; };
    $('t-music').onclick = function () { A.setMusic(!A.musicOn()); this.textContent = A.musicOn() ? 'On' : 'Off'; };
  }

  function confirmReset() {
    modal('Start over?', '<p>This forgets every lantern, thaler and letter on this device.</p>', [
      { label: 'Yes, start over', fn: function () { Store.clear(); state = R.newState(); state.seenIntro = true; save(); showTown(); } },
      { label: 'Keep my town', cls: 'big quiet' }
    ]);
  }

  // ---------- loop ----------

  // for the guided start (js/guide.js): where things are on screen
  window.KBridges = {
    screen: function () { return screen; },
    modalOpen: function () { return !$('modal').classList.contains('hidden'); },
    walk: function () { return cur && cur.walk; },
    level: function () { return cur && cur.level; },
    // client point of a land (where the lamplighter stands) and of a bridge you can cross next
    landPoint: function () {
      if (!cur) return null;
      var id = cur.level.start || cur.level.nodes[0].id, p = Render.standPoint(cur.level, id, null);
      return board.toClient(p.x, p.y - 2);
    },
    nextBridgePoint: function () {
      if (!cur || !cur.walk || cur.walk.at === null) return null;
      var mv = R.moves(cur.walk); if (!mv.length) return null;
      var it = itemOfG(mv[0]); return board.toClient(it.mid.x, it.mid.y);
    }
  };

  function frame(t) {
    A.update();
    if (screen === 'town') townBoard.draw(t); else board.draw(t);
    var now = Date.now();
    var dt = (now - state.lastTick) / 1000;
    if (dt > 0.25) { R.advance(state, D, dt); state.lastTick = now; }
    if (screen === 'town' && now - lastStats > 500) { renderStats(); lastStats = now; }
    if (now - lastSave > 5000) save();
    requestAnimationFrame(frame);
  }

  function boot() {
    state = R.deserialize(Store.load());
    var away = R.catchUp(state, D, Date.now());

    townBoard = Render.createBoard($('town'));
    town = window.BridgesTown.create(townBoard);
    town.attach(function () { return state; });
    board = Render.createBoard($('board'));

    $('board').addEventListener('pointerdown', function (e) { e.preventDefault(); onBoardTap(e); });
    $('town').addEventListener('pointerdown', function (e) {
      A.init();
      var hit = townBoard.hitTest(e.clientX, e.clientY);
      if (town.tapCat(hit, state)) petCat();
    });
    $('btn-cat').onclick = petCat;
    $('btn-continue').onclick = function () { A.init(); var l = nextLevel(); if (l) startLevel(l, 'level'); };
    $('card-daily').onclick = startDaily;
    $('card-stroll').onclick = function () { A.init(); startStroll(); };
    $('btn-back').onclick = back;
    $('btn-undo').onclick = undo;
    $('btn-restart').onclick = restart;
    $('btn-hint').onclick = hint;
    $('btn-count').onclick = toggleCount;
    $('btn-graph').onclick = toggleGraph;
    $('btn-claim').onclick = claim;
    $('btn-go').onclick = goWalking;
    $('btn-settings').onclick = settings;
    document.querySelectorAll('.tab').forEach(function (b) { b.onclick = function () { A.init(); setTab(b.dataset.tab); }; });
    window.addEventListener('resize', function () { townBoard.resize(); board.resize(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { save(); return; }
      var r = R.catchUp(state, D, Date.now());
      if (r.seconds > 300 && r.thaler >= 1) awayNote(r);
    });
    window.addEventListener('keydown', function (e) {
      if (screen !== 'walk') return;
      if (e.key === 'z' || e.key === 'Backspace') undo();
      if (e.key === 'r') restart();
      if (e.key === 'Escape') back();
    });

    var firstTime = !state.seenIntro;
    state.seenIntro = true;
    // a new player meets the picture first, then the first walk; the letter waits in town
    var meet = firstTime && !Object.keys(state.stars || {}).length && !/[?&]daily/.test(location.search);
    $('btn-splash').onclick = function () { A.init(); $('splash').classList.add('hidden'); startLevel(D.LEVELS[0], 'level'); };
    if (meet) { $('splash').classList.remove('hidden'); renderHome(); } else showTown();
    if (!firstTime && away.seconds > 300 && away.thaler >= 1) awayNote(away);
    save();
    requestAnimationFrame(frame);
  }

  function awayNote(r) {
    modal('While you were away', '<p>For ' + duration(r.seconds) + ', strollers wandered the lit bridges and left <b>🪙 ' + fmt(r.thaler) + ' thaler</b> in the lamplighter\'s tin.</p>' +
      (R.dailyUnlocked(state, D) && state.daily.last !== R.dateKey() ? '<p>Tonight\'s walk is waiting. 🌙</p>' : ''),
    [{ label: 'Lovely', fn: function () { A.coin(); } }]);
  }

  function petCat() {
    A.init();
    if (!state.decor.cat || !R.catHere(state)) return;
    var g = R.petCat(state, D);
    A.purr();
    toast('The cat purrs and stretches. Strollers stop to watch: 🪙 +' + fmt(g), 'warm');
    save();
    renderStats();
  }

  boot();
  // for automated checks
  window.BridgesDebug = { get cur() { return cur; }, board: function () { return board; }, get state() { return state; } };
})();
