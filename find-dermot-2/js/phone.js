/* Find Dermot: Hide & Seek Party: a player's phone. Joins the host, dresses up and hides
 * Dermot on its turn, and hunts for him on everyone else's turn. */
(function (root) {
  'use strict';
  var R = root.PartyRules, U = root.UI, $ = U.$;

  var view = null, net = null, me = null, st = null;
  var stage = '';          // which screen this phone is showing for the current round
  var roundKey = '';
  var look = null, place = null, pos = null, flip = false, hidScene = null;
  var seek = null;         // { scene, start, penalty, wrong, done }
  var pingTimer = 0;

  function pidOf() {
    var k = 'fd2.pid', v = '';
    try { v = sessionStorage.getItem(k); } catch (e) { /* private */ }
    if (!v) { v = Math.random().toString(36).slice(2, 12); try { sessionStorage.setItem(k, v); } catch (e) { /* private */ } }
    return v;
  }
  function saved(key, def) { try { return localStorage.getItem(key) || def; } catch (e) { return def; } }
  function store(key, v) { try { localStorage.setItem(key, v); } catch (e) { /* private */ } }

  function msg(icon, title, text, face, extra) {
    U.show('p-msg');
    view.dim = 0.3;
    $('p-msg-icon').textContent = icon; $('p-msg-title').textContent = title; $('p-msg-text').textContent = text || '';
    $('p-msg-face').classList.toggle('hidden', !face);
    if (face) root.portrait($('p-msg-face'), face);
    $('p-msg-extra').innerHTML = extra || '';
  }

  // ---------- joining ----------
  function showJoin(code, err) {
    U.show('p-join');
    view.dim = 0.3;
    $('p-code').value = code || saved('fd2.code', '');
    $('p-name').value = saved('fd2.name', '');
    $('p-err').textContent = err || '';
    var chosen = saved('fd2.color', U.COLORS[Math.floor(Math.random() * 8)]);
    var box = $('p-colors'); box.innerHTML = '';
    U.COLORS.forEach(function (c) {
      var b = U.el('button', 'sw' + (c === chosen ? ' on' : ''));
      b.style.background = c; b.setAttribute('aria-label', 'Colour');
      b.onclick = function () { chosen = c; Array.prototype.forEach.call(box.children, function (o) { o.classList.toggle('on', o === b); }); };
      box.appendChild(b);
    });
    $('p-go').onclick = function () {
      U.sound.unlock();
      var c = R.cleanCode($('p-code').value), n = R.cleanName($('p-name').value);
      if (c.length !== 4) { $('p-err').textContent = 'The room code has 4 letters.'; return; }
      if (!n) { $('p-err').textContent = 'Type your name.'; return; }
      store('fd2.code', c); store('fd2.name', n); store('fd2.color', chosen);
      connect(c, n, chosen);
    };
    if (code && $('p-name').value) $('p-name').focus();
  }
  function connect(code, name, color) {
    msg('📡', 'Joining room ' + code + '…', 'Hang on a second.');
    if (net) net.close();
    var opened = false;
    net = root.Net.join(code, {
      open: function () {
        opened = true; net.send({ t: 'hello', pid: pidOf(), name: name, color: color });
        // heartbeat: a phone that is switched off or closed never says goodbye, so the host
        // counts it as gone when the pings stop (found in a 4-phone playtest, 20 Dec)
        clearInterval(pingTimer);
        var mine = net;
        pingTimer = setInterval(function () { if (net === mine) net.send({ t: 'ping' }); else clearInterval(pingTimer); }, 2000);
      },
      message: function (m) { onMessage(m); },
      closed: function () {
        msg('🔌', 'Lost the connection', 'Tap to join again.', null, '<button class="big" id="p-rejoin">Rejoin</button>');
        $('p-rejoin').onclick = function () { connect(code, name, color); };
      },
      error: function (type) {
        if (type === 'peer-unavailable') showJoin(code, 'No room called ' + code + '. Check the big screen.');
        else if (!opened) showJoin(code, 'Could not connect (' + type + '). Check the internet and try again.');
      }
    });
  }

  function onMessage(m) {
    if (m.t === 'welcome') { me = m.pid; U.sound.join(); return; }
    if (m.t === 'full') { showJoin('', 'That room is full (8 players).'); return; }
    if (m.t === 'badspot') { U.toast('Pick another spot'); return; }
    if (m.t === 'state') { st = m; render(); }
  }
  function player(pid) { for (var i = 0; i < st.players.length; i++) if (st.players[i].pid === pid) return st.players[i]; return null; }

  // ---------- following the host ----------
  function render() {
    var key = st.phase + ':' + st.round;
    var fresh = key !== roundKey;
    roundKey = key;
    var mine = player(me);
    if (st.phase === 'lobby') {
      var names = st.players.map(function (p) { return '<span class="pchip"><span class="dot" style="background:' + p.color + '"></span>' + U.esc(p.name) + '</span>'; }).join('');
      msg('🎉', 'You\'re in!', 'Waiting for the host to start. Look at the big screen.', null, '<div class="players">' + names + '</div>');
      return;
    }
    if (st.phase === 'dress') {
      if (st.hider === me) { if (fresh) startDress(); }
      else msg('🙈', st.hiderName + ' is hiding Dermot…', 'No peeking at their phone!', R.randomLook(Math.random));
      return;
    }
    if (st.phase === 'seek') {
      if (st.hider === me) { if (fresh) startWatch(); updateWatch(); }
      else if (st.seekers.indexOf(me) < 0) msg('⏳', 'You\'re in the next round', 'Watch the big screen for now.');
      else if (fresh) startSeek();
      return;
    }
    if (st.phase === 'reveal') {
      stopPlay();
      var r = st.result, txt;
      if (st.hider === me) txt = 'Your hiding scored +' + r.hide + '.';
      else if (r.seek[me] != null) txt = st.found[me] != null ? 'Found in ' + st.found[me].toFixed(1) + 's: +' + r.seek[me] + '.' : 'Not found this time: +0.';
      else txt = '';
      msg(st.hider === me ? '🤫' : (st.found[me] != null ? '📸' : '🙈'), 'Round over!', txt + ' Total: ' + (mine ? mine.hide + mine.seek : 0), st.look,
        '<p class="small">Look at the big screen to see where he was.</p>');
      return;
    }
    if (st.phase === 'end') {
      stopPlay();
      var idx = -1;
      st.final.list.forEach(function (p, i) { if (p.pid === me) idx = i; });
      var medal = ['🥇', '🥈', '🥉'][idx] || '🎈';
      var row = st.final.list[idx];
      var awards = (st.final.bestHider === me ? '<div class="award">🙈 Sneakiest hider!</div>' : '') + (st.final.bestSeeker === me ? '<div class="award">🔍 Sharpest eyes!</div>' : '');
      msg(medal, idx >= 0 ? 'You came ' + ordinal(idx + 1) + '!' : 'Game over', row ? row.total + ' points (🙈 ' + row.hide + ' + 🔍 ' + row.seek + ')' : '', null, awards);
    }
  }
  function ordinal(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }
  function stopPlay() { seek = null; view.onTap = null; view.ghost = null; view.ring = null; }

  // ---------- hider: dress up ----------
  var TABS = [
    { id: 'hat', label: '🎩', opts: 'hat', color: 'hatColor' },
    { id: 'hair', label: '💇', opts: 'hairStyle', color: 'hair' },
    { id: 'face', label: '🧔', opts: 'facial', color: 'hair' },
    { id: 'glasses', label: '👓', opts: 'glasses' },
    { id: 'top', label: '👕', opts: 'topStyle', color: 'top' },
    { id: 'neck', label: '🧣', opts: 'extra', color: 'extraColor' },
    { id: 'legs', label: '👖', color: 'pants' },
    { id: 'hands', label: '✋', opts: 'item' },
    { id: 'skin', label: '🙂', color: 'skin' }
  ];
  var tab = 'hat';
  function startDress() {
    stopPlay();
    look = look ? R.cleanLook(look) : R.cleanLook(R.CLASSIC);
    U.show('p-dress');
    view.dim = 0.7;
    U.sound.fanfare();
    var tabs = $('p-tabs'); tabs.innerHTML = '';
    TABS.forEach(function (t) {
      var b = U.el('button', 'tab', t.label); b.dataset.tab = t.id;
      b.onclick = function () { tab = t.id; drawDress(); };
      tabs.appendChild(b);
    });
    $('p-random').onclick = function () { look = R.randomLook(Math.random); drawDress(); };
    $('p-classic').onclick = function () { look = R.cleanLook(R.CLASSIC); drawDress(); };
    $('p-dress-done').onclick = pickPlace;
    drawDress();
  }
  function drawDress() {
    root.portrait($('p-preview'), look);
    var t = TABS.filter(function (x) { return x.id === tab; })[0];
    Array.prototype.forEach.call($('p-tabs').children, function (b) { b.classList.toggle('on', b.dataset.tab === tab); });
    var opts = $('p-opts'); opts.innerHTML = '';
    if (t.opts) R.WARDROBE[t.opts].forEach(function (o) {
      var b = U.el('button', 'opt' + (look[t.opts] === o[0] ? ' on' : ''), o[1]);
      b.onclick = function () { look[t.opts] = o[0]; look = R.cleanLook(look); drawDress(); };
      opts.appendChild(b);
    });
    var sw = $('p-swatches'); sw.innerHTML = '';
    if (t.color) R.PALETTE[t.color].forEach(function (c) {
      var b = U.el('button', 'sw' + (look[t.color] === c ? ' on' : ''));
      b.style.background = c; b.setAttribute('aria-label', 'Colour');
      b.onclick = function () { look[t.color] = c; look = R.cleanLook(look); drawDress(); };
      sw.appendChild(b);
    });
  }
  function pickPlace() {
    U.show('p-place');
    var box = $('p-places'); box.innerHTML = '';
    R.PLACES.forEach(function (pl) {
      var b = U.el('button', 'place');
      b.innerHTML = '<span class="ic">' + pl.icon + '</span><span>' + pl.name + '</span>';
      b.onclick = function () { place = pl.id; startHide(); };
      box.appendChild(b);
    });
    var back = U.el('button', 'ghost small', '◀ Back to the wardrobe');
    back.onclick = function () { U.show('p-dress'); };
    box.appendChild(back);
  }
  function startHide() {
    hidScene = R.generateScene(place, st.seed, look, null);
    view.setScene(hidScene); view.dim = 0;
    pos = null; flip = false;
    U.show(['p-hud', 'p-bottom']);
    root.portrait($('p-hud-face'), look);
    $('p-hud-title').textContent = 'Hide him!';
    $('p-hud-sub').textContent = 'Zoom in and tap a spot';
    hudInsets(true);
    $('p-hide-done').disabled = true;
    $('p-bottom-text').textContent = 'Tap where Dermot hides';
    view.onTap = function (x, y) {
      var s = R.nearestSpot(hidScene, x, y);
      if (!s) { U.toast('Not there. Try another spot'); return; }
      pos = s;
      view.ghost = Object.assign({}, look, { x: s.x, y: s.y, flip: flip, dermot: true });
      view.dirty = true;
      $('p-hide-done').disabled = false;
      $('p-bottom-text').textContent = 'Tap again to move him';
    };
    $('p-flip').onclick = function () { flip = !flip; if (view.ghost) { view.ghost.flip = flip; view.dirty = true; } };
    $('p-hide-done').onclick = function () {
      if (!pos) return;
      net.send({ t: 'hide', look: look, place: place, x: pos.x, y: pos.y, flip: flip });
      view.onTap = null;
      msg('🤫', 'Hidden!', 'Now watch them hunt on the big screen.', look);
    };
  }
  function hudInsets(bottom) {
    setTimeout(function () { view.setInsets($('p-hud').offsetHeight, bottom ? $('p-bottom').offsetHeight : 0); view.cover(); }, 0);
  }

  // ---------- hider: watching ----------
  function startWatch() {
    var scene = R.generateScene(st.place, st.seed, st.look, st.pos);
    view.setScene(scene); view.dim = 0;
    view.ring = { x: st.pos.x, y: st.pos.y, color: '#5be08a' };
    U.show('p-hud');
    root.portrait($('p-hud-face'), st.look);
    $('p-hud-title').textContent = '🤫 Your Dermot';
    hudInsets(false);
  }
  function updateWatch() {
    var n = st.seekers.filter(function (pid) { return st.found[pid] != null; }).length;
    $('p-hud-sub').textContent = n + ' of ' + st.seekers.length + ' found him';
  }

  // ---------- seekers ----------
  var FAN_LINES = ['Who, me?', 'Nope!', 'Not Dermot!', 'Close, but no.', 'I\'m Kevin.', 'Wrong person!', 'Hey!', 'Do I look like him?'];
  function startSeek() {
    hunt(st, function (secs) { net.send({ t: 'found', secs: secs }); },
      function () { msg('⌛', 'Time\'s up!', 'Let\'s see where he was…', st.look); });
  }
  // One hunt on this screen, also used when playing alone (js/solo.js).
  // round: { place, seed, look, pos, startIn, doubles }. Calls found(seconds) or timeUp().
  function hunt(round, found, timeUp) {
    stopPlay();
    var scene = R.generateScene(round.place, round.seed, round.look, round.pos, round.doubles);
    view.setScene(scene); view.dim = 0.6;
    seek = { scene: scene, start: 0, penalty: 0, wrong: 0, done: false, found: found, timeUp: timeUp };
    U.show('p-wanted');
    root.portrait($('p-wanted-face'), round.look);
    root.portrait($('p-hud-face'), round.look);
    var startAt = Date.now() + round.startIn * 1000, mySeek = seek;
    (function count() {
      if (seek !== mySeek) return;
      var left = Math.ceil((startAt - Date.now()) / 1000);
      if (left > 0) { $('p-count').textContent = left; setTimeout(count, 120); return; }
      U.sound.tick();
      seek.start = performance.now();
      view.dim = 0;
      U.show('p-hud');
      $('p-hud-title').textContent = '🔍 Find him!';
      hudInsets(false);
      timer();
    })();
    view.onTap = tapSeek;
  }
  function elapsed() { return seek && seek.start ? (performance.now() - seek.start) / 1000 : 0; }
  function timer() {
    if (!seek || seek.done) return;
    var t = elapsed() + seek.penalty;
    $('p-hud-sub').textContent = '⏱ ' + t.toFixed(1) + 's' + (seek.penalty ? ' (+' + seek.penalty + ')' : '') + ' · ' + R.seekPoints(t) + ' pts';
    if (t > R.LIMIT) { seek.done = true; seek.timeUp(); return; }
    setTimeout(timer, 100);
  }
  function tapSeek(x, y) {
    if (!seek || seek.done || !seek.start) return;
    if (R.isHit(seek.scene, x, y)) {
      seek.done = true;
      var secs = elapsed() + seek.penalty;
      U.sound.shutter();
      if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
      view.ring = { x: seek.scene.dermot.x, y: seek.scene.dermot.y, color: '#5be08a' };
      view.lookAt(seek.scene.dermot.x, seek.scene.dermot.y - 24, 3);
      $('p-hud-title').textContent = '📸 Found him!';
      $('p-hud-sub').textContent = secs.toFixed(1) + 's · +' + R.seekPoints(secs) + ' pts';
      U.toast('📸 Got him! +' + R.seekPoints(secs));
      seek.found(secs);
      return;
    }
    seek.penalty += R.WRONG_PENALTY; seek.wrong++;
    U.sound.buzz();
    if (navigator.vibrate) navigator.vibrate(40);
    view.mark(x, y);
    var p = R.personAt(seek.scene, x, y);
    if (p) view.say(p.x, p.y - 54, FAN_LINES[Math.floor(Math.random() * FAN_LINES.length)]);
  }

  function useView(v) {
    v.dead = true; // the menu view stops; this one takes over the canvas
    view = new root.SceneView(v.canvas, {});
    view.setScene(v.scene);
    $('p-zin').onclick = function () { view.zoomCenter(1.6); };
    $('p-zout').onclick = function () { view.zoomCenter(1 / 1.6); };
    return view;
  }

  function start(v, code) {
    useView(v);
    var name = saved('fd2.name', ''), color = saved('fd2.color', '');
    if (code && name && color) { store('fd2.code', code); connect(code, name, color); }
    else showJoin(code);
    window.__phone = { view: view, st: function () { return st; }, seek: function () { return seek; }, me: function () { return me; } };
  }

  root.Phone = { start: start, useView: useView, hunt: hunt };
})(typeof self !== 'undefined' ? self : this);
