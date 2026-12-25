/* Rewild: the page. Rules live in rules.js, the idle economy in idle.js. */
(function () {
  'use strict';
  var R = window.RewildRules, I = window.RewildIdle, LEVELS = window.REWILD_LEVELS;
  var SAVE_KEY = 'rewild-save-v1';
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- save ---------- */
  var st = load();
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s && typeof s.bp === 'number') {
        var fresh = I.newState(Date.now());
        for (var k in fresh) if (s[k] === undefined) s[k] = fresh[k];
        return s;
      }
    } catch (e) { /* start fresh */ }
    return I.newState(Date.now());
  }
  function save() {
    st.last = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(st)); } catch (e) { /* private mode */ }
  }

  /* ---------- sound: tiny Web Audio blips, no files ---------- */
  var actx = null, muted = !!st.muted;
  function tone(freq, dur, type, vol, delay) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var t = actx.currentTime + (delay || 0), o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* no audio */ }
  }
  var PENTA = [392, 440, 523, 587, 659, 784, 880];
  function sndPlace(s) { var l = R.SPECIES[s].level; tone(PENTA[l + 1], 0.18, 'triangle', 0.13); tone(PENTA[l + 2], 0.2, 'sine', 0.07, 0.06); }
  function sndBad() { tone(180, 0.18, 'square', 0.05); tone(150, 0.2, 'square', 0.04, 0.07); }
  function sndTake() { tone(330, 0.12, 'sine', 0.08); }
  function sndWin() { [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.5, 'triangle', 0.1, i * 0.11); }); }
  function sndBuy() { tone(784, 0.12, 'sine', 0.09); tone(1046, 0.2, 'sine', 0.09, 0.08); }

  /* ---------- helpers ---------- */
  function fmt(n) {
    if (n < 1000) return n < 10 ? n.toFixed(1) : Math.floor(n).toString();
    var u = ['K', 'M', 'B', 'T'], i = -1;
    while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
    return n.toFixed(n < 10 ? 2 : 1) + u[i];
  }
  function starStr(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }
  var toastT = 0;
  function toast(text) {
    var t = $('toast'); t.textContent = text; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function terrainName(id) { for (var k in R.TERRAIN) if (R.TERRAIN[k].id === id) return R.TERRAIN[k].name; return id; }

  /* ---------- top bar + idle loop ---------- */
  function renderTop() {
    $('bpVal').textContent = fmt(st.bp);
    $('bpRate').textContent = '+' + fmt(I.income(st)) + '/s';
  }
  var lastFrame = Date.now(), shopTimer = 0;
  setInterval(function () {
    var now = Date.now();
    I.tick(st, (now - lastFrame) / 1000);
    lastFrame = now;
    renderTop();
    if (++shopTimer % 4 === 0 && screen === 'map') renderMap();
    if (screen === 'play') renderHintBtn();
  }, 250);
  setInterval(save, 5000);
  window.addEventListener('beforeunload', save);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) save();
    else { lastFrame = Date.now(); welcomeBack(); }
  });

  function welcomeBack() {
    var away = I.catchUp(st, Date.now());
    lastFrame = Date.now();
    if (away.gained >= 1 && away.seconds > 30) {
      var mins = Math.round(away.seconds / 60);
      showOverlay('<h3>Welcome back</h3><p>While you were away (' + (mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min' : mins + ' min') +
        '), your reserves grew</p><div class="bigStars">+' + fmt(away.gained) + ' BP</div>' +
        (st.upgrades.science ? '' : '<p>Offline growth runs at half speed until you get Citizen science.</p>') +
        '<div class="row"><button class="primary" data-act="close">Nice</button></div>');
    }
    save();
  }

  /* ---------- map screen ---------- */
  var screen = 'map';
  function showMap() {
    screen = 'map';
    $('mapScreen').classList.remove('hidden');
    $('playScreen').classList.add('hidden');
    $('mapBtn').classList.add('hidden');
    renderMap();
  }

  function speciesIcons(lv) {
    var seen = {};
    lv.solution.forEach(function (s) { if (s) seen[s] = 1; });
    return R.ORDER.filter(function (s) { return seen[s]; }).map(function (s) { return R.SPECIES[s].icon; }).join('');
  }

  function renderMap() {
    var grid = $('levelGrid');
    grid.innerHTML = '';
    LEVELS.forEach(function (lv, i) {
      var state = I.levelState(st, LEVELS, i), res = st.reserves[lv.id];
      var c = el('div', 'lvCard ' + state);
      c.appendChild(el('div', 'num', 'Reserve ' + (i + 1)));
      c.appendChild(el('div', 'nm', lv.name));
      c.appendChild(el('div', 'icons', state === 'locked' ? '❔' : speciesIcons(lv)));
      var b;
      if (state === 'restored') {
        c.appendChild(el('div', 'sub', '<span class="stars">' + starStr(res.stars) + '</span> · +' +
          fmt(I.baseRate(res.counts, res.stars) * I.multiplier(st)) + ' BP/s'));
        b = el('button', '', res.stars < 3 ? 'Replay for ' + (res.stars + 1) + '★' : 'Visit');
        b.onclick = function () { startLevel(lv); };
      } else if (state === 'locked') {
        c.appendChild(el('div', 'sub', 'Rewild the reserve before this one first.'));
        b = el('button', '', 'Locked'); b.disabled = true;
      } else if (state === 'buy') {
        var cost = I.landCost(lv.id);
        c.appendChild(el('div', 'sub', 'This land is for sale. Your reserves earn the money.'));
        b = el('button', 'primary', 'Buy land · ' + fmt(cost) + ' BP');
        b.disabled = st.bp < cost;
        b.onclick = function () {
          var r = I.buyLand(st, lv.id);
          if (r.ok) { sndBuy(); save(); renderMap(); renderTop(); } else toast(r.why);
        };
      } else {
        c.appendChild(el('div', 'sub', lv.W ? '' : lv.map[0].length + '×' + lv.map.length + ' tiles'));
        b = el('button', 'primary', 'Rewild');
        b.onclick = function () { startLevel(lv); };
      }
      c.appendChild(b);
      grid.appendChild(c);
    });
    grid.appendChild(wildCard());
    renderShop();
  }

  function wildCard() {
    var c = el('div', 'lvCard wild');
    c.appendChild(el('div', 'num', 'Endless'));
    c.appendChild(el('div', 'nm', 'Wild lands'));
    c.appendChild(el('div', 'icons', '🗺️ ' + (st.wild.length ? '× ' + st.wild.length + ' rewilded' : '')));
    var b;
    if (!st.upgrades.expeditions) {
      c.appendChild(el('div', 'sub', 'Get the Wild expeditions upgrade to find new land to rewild, forever.'));
      b = el('button', '', 'Locked'); b.disabled = true;
    } else if (st.pendingWild) {
      c.appendChild(el('div', 'sub', 'You have surveyed land waiting.'));
      b = el('button', 'primary', 'Continue');
      b.onclick = function () { startLevel(st.pendingWild); };
    } else {
      var cost = I.expeditionCost(st);
      c.appendChild(el('div', 'sub', 'A new random puzzle that becomes a reserve when solved.'));
      b = el('button', 'primary', 'Survey land · ' + fmt(cost) + ' BP');
      b.disabled = st.bp < cost;
      b.onclick = function () {
        if (!I.spend(st, cost)) return toast('Not enough BP yet.');
        b.disabled = true; b.textContent = 'Surveying…';
        setTimeout(function () {
          var lv = null, rec = I.wildRecipe(st);
          lv = R.generateGood(rec, 60);
          st.wildSeed++;
          if (!lv) { st.bp += cost; toast('The survey found nothing. BP refunded.'); renderMap(); return; }
          lv.name = 'Wild land #' + (st.wild.length + 1);
          lv.intro = 'Unmapped land, surveyed by your rangers. Like every reserve it has exactly one way to bring it all back.';
          lv.wild = true;
          st.pendingWild = lv;
          save();
          startLevel(lv);
        }, 30);
      };
    }
    c.appendChild(b);
    return c;
  }

  function renderShop() {
    var list = $('shopList');
    list.innerHTML = '';
    Object.keys(I.UPGRADES).forEach(function (id) {
      var u = I.UPGRADES[id], n = st.upgrades[id] || 0, cost = I.upgradeCost(st, id);
      var d = el('div', 'upg');
      d.appendChild(el('b', '', u.name + (u.max > 1 && n ? ' <span class="lvl">lvl ' + n + '</span>' : '')));
      var b = el('button', cost === null ? '' : 'primary', cost === null ? 'Owned' : fmt(cost) + ' BP');
      b.disabled = cost === null || st.bp < cost;
      b.onclick = function () {
        var r = I.buy(st, id);
        if (r.ok) { sndBuy(); toast(u.name + '!'); save(); renderMap(); renderTop(); } else toast(r.why);
      };
      d.appendChild(b);
      d.appendChild(el('small', '', u.desc));
      list.appendChild(d);
    });
    var web = $('webList');
    if (!web.children.length) {
      R.ORDER.forEach(function (s) {
        var sp = R.SPECIES[s];
        web.appendChild(el('li', '', sp.icon + ' <b>' + sp.name + '</b>: ' + sp.rule +
          ' <i>(' + I.VALUE[sp.kind] + ' BP/s)</i>'));
      });
    }
  }

  /* ---------- play screen ---------- */
  var game = null, sel = null, hover = -1, hintTile = -1, hintBad = -1, hintsUsed = 0, justPlaced = -1;

  function startLevel(lv) {
    screen = 'play';
    game = R.newGame(lv);
    sel = null; hover = -1; hintTile = hintBad = -1; hintsUsed = 0;
    $('mapScreen').classList.add('hidden');
    $('playScreen').classList.remove('hidden');
    $('mapBtn').classList.remove('hidden');
    $('lvName').textContent = lv.name;
    $('lvIntro').textContent = lv.intro;
    var b = $('board');
    b.style.setProperty('--cols', game.board.W);
    var maxTile = Math.floor(Math.min(84, (Math.min(window.innerWidth - (window.innerWidth > 860 ? 420 : 40), 640)) / game.board.W) - 4);
    if (window.innerWidth > 860) b.style.setProperty('--tile', maxTile + 'px');
    // pick the first species with any left
    for (var k = 0; k < R.ORDER.length; k++) if (game.tray[R.ORDER[k]]) { sel = R.ORDER[k]; break; }
    setMsg('');
    $('tileInfo').textContent = 'Pick a species, then a tile. Hover a tile to see how it is doing.';
    renderPlay();
    if (lv.id === LEVELS[0].id && !st.reserves[lv.id]) $('tileInfo').innerHTML = 'Start with the <b>wildflowers</b> 🌼 on the meadow, then release the bees next to them.';
  }

  function setMsg(text, good) { var m = $('msg'); m.textContent = text; m.className = 'msg' + (good ? ' good' : ''); }

  function renderPlay() {
    var b = game.board, statuses = R.evaluate(b), board = $('board');
    board.innerHTML = '';
    var range = {};
    var focusTile = hover >= 0 && (b.species[hover] === 'wolf' || b.species[hover] === 'deer') ? hover : -1;
    if (focusTile >= 0) R.within(b, focusTile, R.WOLF_RANGE).forEach(function (j) { range[j] = 1; });
    else if (sel === 'wolf' && hover >= 0 && !b.species[hover]) R.within(b, hover, R.WOLF_RANGE).forEach(function (j) { range[j] = 1; });

    for (var i = 0; i < b.species.length; i++) {
      var t = el('div', 'tile t-' + b.terrain[i]);
      t.dataset.i = i;
      var s = b.species[i], stt = statuses[i];
      if (s) {
        t.appendChild(el('span', 'sp', R.SPECIES[s].icon));
        if (!stt.ok) {
          t.classList.add(stt.tag === 'grazed' ? 'grazed' : stt.tag === 'overgrazing' ? 'overgrazing' : 'sick');
          t.appendChild(el('span', 'badge', '!'));
        }
        if (b.locked[i]) t.appendChild(el('span', 'pin', '📌'));
        if (i === justPlaced) t.classList.add('pop');
      } else if (sel && game.tray[sel] && b.terrain[i] !== 'void' && R.SPECIES[sel].on.indexOf(b.terrain[i]) >= 0) {
        t.classList.add('can');
      }
      if (range[i]) t.classList.add('range');
      if (i === hintTile) {
        t.classList.add('hint');
        if (!s) t.appendChild(el('span', 'ghost', R.SPECIES[game.level.solution[i]].icon));
      }
      if (i === hintBad) t.classList.add('hintBad');
      board.appendChild(t);
    }
    justPlaced = -1;
    renderTray();
    renderInfo(statuses);
    var left = R.trayLeft(game);
    $('leftTxt').textContent = left ? left + ' to release' : 'all released';
    $('movesTxt').textContent = game.removals ? game.removals + ' taken back' : 'nothing taken back';
    renderHintBtn();
  }

  function renderTray() {
    var tray = $('tray');
    tray.innerHTML = '';
    R.ORDER.forEach(function (s) {
      if (game.tray[s] === undefined) return;
      var sp = R.SPECIES[s];
      var b = el('button', 'trayItem' + (s === sel ? ' sel' : '') + (game.tray[s] ? '' : ' empty'),
        '<span class="ic">' + sp.icon + '</span><span class="nm">' + sp.name + '</span><span class="ct">' + game.tray[s] + '</span>');
      b.onclick = function () { sel = s; renderPlay(); };
      tray.appendChild(b);
    });
    var sp = sel && R.SPECIES[sel];
    $('ruleCard').innerHTML = sp ? sp.icon + ' <b>' + sp.name + '</b><br>' + sp.rule : 'Pick a species.';
  }

  function renderInfo(statuses) {
    if (hover < 0) return;
    var b = game.board, s = b.species[hover];
    if (b.terrain[hover] === 'void') return;
    var txt = '<b>' + terrainName(b.terrain[hover]) + '</b>';
    if (s) {
      var stt = statuses[hover];
      txt += ' · ' + R.SPECIES[s].icon + ' <b>' + R.SPECIES[s].name + '</b>' + (b.locked[hover] ? ' (already living here)' : '') +
        ': ' + (stt.ok ? 'thriving.' : stt.why);
      if (!b.locked[hover] && !game.won) txt += ' <i>Click to take it back.</i>';
    } else if (sel && game.tray[sel]) {
      var c = R.canPlace(b, hover, sel);
      txt += ' · ' + (c.ok ? 'Release ' + R.SPECIES[sel].name.toLowerCase() + ' here.' : c.why);
    }
    $('tileInfo').innerHTML = txt;
  }

  function renderHintBtn() {
    var hb = $('hintBtn');
    if (!game) return;
    if (!st.upgrades.seedbank) { hb.textContent = 'Hint (needs Seed bank)'; hb.disabled = true; return; }
    var c = I.hintCost(hintsUsed);
    hb.textContent = 'Hint · ' + fmt(c) + ' BP';
    hb.disabled = game.won || st.bp < c;
  }

  $('board').addEventListener('mousemove', function (e) {
    var t = e.target.closest('.tile');
    var i = t ? +t.dataset.i : -1;
    if (i !== hover) { hover = i; renderPlay(); }
  });
  $('board').addEventListener('mouseleave', function () { hover = -1; renderPlay(); });
  $('board').addEventListener('click', function (e) {
    var t = e.target.closest('.tile');
    if (!t || !game || game.won) return;
    var i = +t.dataset.i, b = game.board;
    hover = i;
    if (b.species[i]) {
      var r = R.remove(game, i);
      if (r.ok) { sndTake(); setMsg(''); if (!game.tray[sel]) sel = r.species; } else { sndBad(); setMsg(r.why); }
      if (i === hintBad) hintBad = -1;
      renderPlay();
      return;
    }
    if (!sel || !game.tray[sel]) { sndBad(); setMsg('Pick a species from the tray first.'); return; }
    var res = R.place(game, i, sel);
    if (!res.ok) { sndBad(); setMsg(res.why); renderPlay(); return; }
    sndPlace(sel);
    justPlaced = i;
    if (i === hintTile) hintTile = -1;
    var st2 = R.evaluate(b)[i];
    setMsg(st2.tag === 'overgrazing' ? 'The deer are grazing everything bare. They need a wolf nearby.' : '', false);
    if (!game.tray[sel]) {
      for (var k = 0; k < R.ORDER.length; k++) if (game.tray[R.ORDER[k]]) { sel = R.ORDER[k]; break; }
    }
    renderPlay();
    if (res.won) setTimeout(win, 450);
    else if (!R.trayLeft(game)) setMsg('Everything is released, but not every species is thriving yet.');
  });

  $('hintBtn').onclick = function () {
    if (!game || game.won) return;
    var c = I.hintCost(hintsUsed);
    if (!I.spend(st, c)) return toast('Not enough BP.');
    hintsUsed++;
    var b = game.board, sol = game.level.solution;
    hintTile = hintBad = -1;
    // first point out a mistake, else show one empty tile from the solution (lowest level first)
    for (var i = 0; i < b.species.length; i++) if (b.species[i] && !b.locked[i] && b.species[i] !== sol[i]) { hintBad = i; break; }
    if (hintBad >= 0) setMsg('That ' + R.SPECIES[b.species[hintBad]].name.toLowerCase() + ' does not belong there in the finished reserve.');
    else {
      var best = -1;
      for (i = 0; i < b.species.length; i++) {
        if (!b.species[i] && sol[i] && R.canPlace(b, i, sol[i]).ok &&
            (best < 0 || R.SPECIES[sol[i]].level < R.SPECIES[sol[best]].level)) best = i;
      }
      if (best < 0) for (i = 0; i < b.species.length; i++) if (!b.species[i] && sol[i]) { best = i; break; }
      hintTile = best;
      if (best >= 0) { sel = sol[best]; setMsg('Try a ' + R.SPECIES[sol[best]].name.toLowerCase() + ' on the glowing tile.', true); }
    }
    save();
    renderPlay();
    renderTop();
  };

  $('restartBtn').onclick = function () { if (game) startLevel(game.level); };
  $('mapBtn').onclick = function () { save(); showMap(); };
  $('muteBtn').onclick = function () {
    muted = !muted; st.muted = muted;
    $('muteBtn').style.opacity = muted ? 0.4 : 1;
    save();
  };
  $('muteBtn').style.opacity = muted ? 0.4 : 1;

  function win() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var stars = R.stars(game), lv = game.level, r, idx = LEVELS.indexOf(lv);
    if (lv.wild) { r = I.restoreWild(st, game.board.species, stars); st.pendingWild = null; }
    else r = I.restore(st, lv.id, game.board.species, stars);
    save();
    sndWin();
    renderTop();
    var next = idx >= 0 && idx < LEVELS.length - 1 ? LEVELS[idx + 1] : null;
    var nextState = next ? I.levelState(st, LEVELS, idx + 1) : null;
    var nextBtn = next && nextState === 'open' ? '<button class="primary" data-act="next">Next: ' + next.name + '</button>' : '';
    var note = next && nextState === 'buy' ? '<p>The next reserve, ' + next.name + ', is for sale for ' + fmt(I.landCost(next.id)) + ' BP. Your reserves are earning it now.</p>' : '';
    if (!next && !lv.wild && !st.upgrades.expeditions) note = '<p>Every reserve is rewilded! Get Wild expeditions to keep finding new land.</p>';
    showOverlay('<h3>' + lv.name + ' is wild again!</h3><div class="bigStars">' + starStr(stars) + '</div>' +
      '<p>' + (game.removals ? 'You took back ' + game.removals + ' species. Take back none for 3 stars.' : 'Not a single species taken back.') + '</p>' +
      '<p>This reserve grows <b>' + fmt(r.rate * I.multiplier(st)) + ' BP/s</b>' + (r.bonus ? ', and the first sightings bring in <b>+' + fmt(r.bonus) + ' BP</b>.' : '.') + '</p>' + note +
      '<div class="row"><button data-act="map">Reserves</button>' + nextBtn + '</div>', function (act) {
      if (act === 'next') startLevel(next); else showMap();
    });
  }

  var overlayCb = null;
  function showOverlay(html, cb) {
    $('overlayCard').innerHTML = html;
    $('overlay').classList.remove('hidden');
    overlayCb = cb || null;
  }
  $('overlay').addEventListener('click', function (e) {
    var act = e.target.dataset && e.target.dataset.act;
    if (!act) return;
    $('overlay').classList.add('hidden');
    if (overlayCb) overlayCb(act);
  });

  // keyboard: 1-9 pick species from the tray, Esc back to reserves
  document.addEventListener('keydown', function (e) {
    if (screen !== 'play' || !game) return;
    if (e.key === 'Escape') { save(); showMap(); return; }
    var n = +e.key;
    if (n >= 1 && n <= 9) {
      var list = R.ORDER.filter(function (s) { return game.tray[s] !== undefined; });
      if (list[n - 1]) { sel = list[n - 1]; renderPlay(); }
    }
  });

  // debug/testing hook
  window.Rewild = { state: function () { return st; }, game: function () { return game; }, start: startLevel, map: showMap, save: save };

  renderTop();
  showMap();
  // a new player meets the picture first; its button opens the first reserve
  $('btn-splash').onclick = function () { $('splash').classList.add('hidden'); startLevel(LEVELS[0]); };
  if (!Object.keys(st.reserves).length) $('splash').classList.remove('hidden');
  welcomeBack();
})();
