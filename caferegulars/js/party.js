/* Café Regulars party: what each device shows. The game itself is party-rules.js; it runs on the
 * host device only. Every device, the host's too, just draws the latest view it was given. */
(function () {
  'use strict';
  var R = window.Rules, P = window.Party, Cafe = window.Cafe, $ = function (id) { return document.getElementById(id); };
  var PIC = {};
  P.DISHES.forEach(function (d) { PIC[d.id] = d.pic; });
  var game = null, line = null, me = '', code = '';      // game = the state machine, on the host only
  var v = null, got = 0, stage = '', sel = null, newsSeen = 0, heartsSeen = 0, wake = null, tv = false;
  var els = {}, room = '', best = null;                    // els = guest id -> element

  function store(box, k, x) { try { if (x === undefined) return box.getItem(k) || ''; box.setItem(k, x); } catch (e) { /* private mode */ } return ''; }
  function esc(s) { var d = document.createElement('i'); d.textContent = s; return d.innerHTML; }
  function pics(list) { return list.map(function (d) { return PIC[d]; }).join(''); }
  function show(name) { ['home', 'lobby', 'play', 'end'].forEach(function (n) { $(n).classList.toggle('show', n === name); }); }
  function buzz(p) { if (navigator.vibrate) navigator.vibrate(p); }
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  var toastTimer = 0;
  function toast(text, bad) {
    $('toast').textContent = text;
    $('toast').classList.toggle('bad', !!bad);
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $('toast').classList.remove('show'); }, 2400);
  }
  function awake() {
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { wake = w; }, function () { /* not allowed */ });
  }

  // ---------- connecting ----------
  me = store(sessionStorage, 'caferegulars.pid');
  if (!me) { me = 'p' + Math.random().toString(36).slice(2, 12) + '0000'; store(sessionStorage, 'caferegulars.pid', me); }
  function hello() { return { t: 'hello', pid: me, name: $('name').value, screen: tv }; }
  function send(m) {
    if (game) { if (game.act(me, m)) push(); } else if (line) line.send(m);
  }
  function push() {
    line.pids().forEach(function (pid) { line.send(pid, game.view(pid)); });
    receive(game.view(me));
  }
  function named() {
    if (tv) return true;
    var n = P.cleanName($('name').value);
    if (!n) { $('homeErr').textContent = 'What should we call you?'; $('name').focus(); return false; }
    store(localStorage, 'caferegulars.name', n);
    return true;
  }
  function busy(on) { ['hostBtn', 'joinBtn', 'tvBtn'].forEach(function (b) { $(b).disabled = on; }); }
  // Back to the first screen after a failed start.
  function giveUp() {
    line.close(); line = null; busy(false);
    tv = false;
    document.documentElement.classList.remove('tv');
  }
  function newCode() { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ', s = ''; while (s.length < 4) s += a[Math.floor(Math.random() * a.length)]; return s; }

  function openRoom(tries) {
    if (!named()) return;
    busy(true);
    $('homeErr').textContent = 'Warming up the oven…';
    code = newCode();
    line = window.Net.host(code, {
      ready: function () {
        if (game) return;         // back after a drop: the party goes on
        game = P.create({ code: code, host: me });
        game.act(me, hello());
        setInterval(function () { if (game.tick()) push(); }, 100);
        awake();
        push();
      },
      message: function (pid, m) { if (game && game.act(pid, m)) push(); },
      gone: function (pid) { if (game && game.leave(pid)) push(); },
      error: function (type) {
        if (game) return;
        if (type === 'unavailable-id' && !tries) { line.close(); return openRoom(1); }
        giveUp();
        $('homeErr').textContent = 'No connection. Check the internet and try again.';
      }
    });
  }
  function joinRoom() {
    if (!named()) return;
    code = $('code').value.toUpperCase().replace(/[^A-Z]/g, '');
    if (code.length !== 4) { $('homeErr').textContent = 'The code is four letters.'; $('code').focus(); return; }
    busy(true);
    $('homeErr').textContent = 'Tying the apron…';
    line = window.Net.join(code, {
      hello: hello,
      message: function (m) { if (m.t === 'view') { $('lost').classList.remove('show'); if (!v) awake(); receive(m); } },
      lost: function () { if (v) $('lost').classList.add('show'); },
      error: function (type) {
        if (v) return;
        giveUp();
        $('homeErr').textContent = type === 'peer-unavailable' ? 'No café with that code.' : 'No connection. Check the internet and try again.';
      }
    });
    var mine = line;
    setTimeout(function () {
      if (v || line !== mine || !mine) return;
      giveUp();
      $('homeErr').textContent = 'Could not get through. Is the café full, or are you on different networks? The same Wi-Fi works best.';
    }, 15000);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && v && (!wake || wake.released)) awake(); });

  // ---------- drawing ----------
  function receive(view) {
    // Whoever joins in the middle doesn't get the old news.
    if (!v && view.news) view.news.forEach(function (x) { newsSeen = x.n; });
    v = view; got = Date.now();
    render();
  }
  function rest(ms) { return v.paused ? ms : Math.max(0, ms - (Date.now() - got)); }
  function nameOf(pid) { var p = v.players.filter(function (x) { return x.pid === pid; })[0]; return p ? p.name : '?'; }

  function render() {
    if (v.phase === 'lobby') { stage = ''; blank(); show('lobby'); return lobby(); }
    if (v.phase === 'end') {
      tell();
      if (stage !== 'end') { stage = 'end'; ending(); show('end'); }
      $('againBtn').style.display = v.run ? '' : 'none';
      $('endNote').textContent = v.run ? '' : 'Waiting for the boss';
      return;
    }
    show('play');
    var key = v.day + v.phase;
    if (key !== stage) { stage = key; if (v.phase === 'ready') blank(); }
    hud();
    tables();
    guests();
    tray();
    card();
    tell();
    $('play').classList.toggle('paused', v.paused);
  }
  function blank() {
    els = {}; room = ''; sel = null; heartsSeen = 0;
    $('room').innerHTML = ''; $('tray').innerHTML = ''; $('tray').dataset.dishes = '';
  }

  function lobby() {
    if ($('roomCode').textContent !== v.code) {
      $('roomCode').textContent = v.code;
      var q = window.qrcode(0, 'M');
      q.addData(link()); q.make();
      $('qr').innerHTML = q.createSvgTag({ cellSize: 5, margin: 0, scalable: true });
    }
    $('people').innerHTML = v.players.map(function (p) { return '<span class="person' + (p.pid === v.me ? ' me' : '') + '">' + esc(p.name) + '</span>'; }).join('');
    $('startBtn').style.display = v.run ? '' : 'none';
    $('startBtn').disabled = !!v.problem;
    $('lobbyNote').textContent = v.problem || (v.run ? '' : 'Waiting for the boss to open');
  }
  function link() {
    var peer = /[?&](peer=[^&]+)/.exec(location.search);
    return location.origin + location.pathname + '?room=' + v.code + (peer ? '&' + peer[1] : '');
  }

  function hud() {
    Cafe.day(v.day);
    Cafe.badge(v.screen ? '' : '☕ ' + nameOf(v.me));
    Cafe.hour(v.phase === 'ready' ? 0 : v.phase === 'done' ? 1 : 1 - (v.toCome + 0.5 * v.guests.length) / v.booked);
    $('lvl').textContent = '☀️ Day ' + v.day + '  😊 ' + v.happy + (v.phase === 'work' ? '  🚶 ' + v.toCome : '');
    $('lvl').setAttribute('aria-label', 'Day ' + v.day + ', ' + v.happy + ' happy guests, ' + v.toCome + ' still to come');
    $('hearts').innerHTML = '<b>' + v.hearts + '</b>❤️';
    $('hearts').setAttribute('aria-label', v.hearts + ' hearts left');
    if (v.hearts < heartsSeen) { restart($('hearts'), 'hit'); restart($('room'), 'shake'); buzz([60, 40, 60]); }
    heartsSeen = v.hearts;
  }

  function spot(el, table) { var s = R.SPOTS[v.tables][table]; el.style.left = s[0] + '%'; el.style.top = s[1] + '%'; }
  function tables() {
    var key = v.day + '/' + v.tables;
    if (key === room) return;
    room = key;
    [].slice.call(document.querySelectorAll('#room > .table')).forEach(function (t) { t.remove(); }); // missed the morning
    $('room').classList.toggle('many', v.tables > 4);
    for (var i = 0; i < v.tables; i++) {
      var t = document.createElement('div');
      t.className = 'table';
      t.innerHTML = '<i>' + (i + 1) + '</i>';
      spot(t, i);
      $('room').appendChild(t);
    }
  }
  function guests() {
    var here = {};
    $('room').classList.toggle('papers', v.papers > 0);
    v.guests.forEach(function (g) {
      here[g.id] = true;
      var el = els[g.id];
      if (!el) {
        el = els[g.id] = document.createElement('button');
        el.className = 'guest';
        el.innerHTML = '<span class="face"></span><span class="paper">📰</span><span class="mood"></span><span class="time"><i></i></span>' +
          '<span class="plate"></span><span class="ear"></span><span class="bubble"></span>';
        el.querySelector('.face').textContent = g.face;
        el.addEventListener('pointerdown', function (e) { e.preventDefault(); tap(g.id); });
        el.addEventListener('click', function (e) { if (e.detail === 0) tap(g.id); }); // keyboard
        // In through the door, and then to the table.
        var door = Cafe.door($('room'));
        if (g.st === 'sit') { el.style.left = door.left + 'px'; el.style.top = door.top + 'px'; Cafe.ding(); }
        $('room').appendChild(el);
        void el.offsetWidth;
      }
      var mine = g.ear === v.me;
      spot(el, g.table);
      el.setAttribute('aria-label', 'Table ' + (g.table + 1) + (g.usual ? ', the usual' : mine ? ', told you' : g.ear ? ', told ' + nameOf(g.ear) : ''));
      el.classList.toggle('happy', g.st === 'eat');
      el.classList.toggle('huff', g.st === 'huff');
      el.classList.toggle('mine', mine && g.st === 'wait');
      el.querySelector('.mood').textContent = g.st === 'eat' ? '❤️' : g.st === 'huff' ? '💢' : '';
      el.querySelector('.plate').textContent = pics(g.got);
      el.querySelector('.ear').textContent = g.st !== 'wait' ? '' : (g.usual ? '⭐ The usual!' : '🤫 ' + (mine ? 'You' : nameOf(g.ear))) + (g.n > 1 ? ' ×' + g.n : '');
      el.querySelector('.time').style.visibility = g.st === 'wait' ? '' : 'hidden';
      var b = el.querySelector('.bubble');
      if (g.say) {
        var html = (g.say.as ? '🟰' + g.say.as : pics(g.say.dishes)) + (g.say.star ? '<i>⭐</i>' : '');
        if (!b.classList.contains('show')) buzz(40);
        b.innerHTML = html;
        b.className = 'bubble show' + (g.say.star ? ' star' : g.say.change ? ' new' : '') + (g.say.as || g.say.dishes.length > 1 ? ' wide' : '');
      } else b.className = b.className.replace(' show', '');
    });
    Object.keys(els).forEach(function (id) { if (!here[id]) { goHome(els[id]); delete els[id]; } });
    clocks();
  }
  function goHome(el) {
    var door = Cafe.door($('room'));
    el.classList.remove('hurry', 'mine');
    el.classList.add('bye');
    el.style.left = door.left + 'px'; el.style.top = door.top + 'px';
    setTimeout(Cafe.ding, 500);
    setTimeout(function () { el.remove(); }, 1000);
  }
  // Patience and whispers run on their own between views.
  function clocks() {
    if (!v || !v.guests) return;
    v.guests.forEach(function (g) {
      var el = els[g.id];
      if (!el) return;
      if (g.st === 'wait') {
        var part = rest(g.left) / g.dur;
        el.querySelector('.time i').style.transform = 'scaleX(' + part + ')';
        el.classList.toggle('hurry', part < 0.33);
      }
      if (g.say && !rest(g.say.left)) { var b = el.querySelector('.bubble'); b.className = b.className.replace(' show', ''); }
    });
    if (v.phase === 'work') ask();
  }
  setInterval(clocks, 100);

  function ask() {
    var text = '📣 Shout your orders, serve your dishes';
    var told = v.guests.filter(function (g) { return g.say && rest(g.say.left); })[0];
    if (v.papers) text = '📰 Follow the newspapers!';
    else if (told) text = '🤫 Table ' + (told.table + 1) + ' whispers to you!';
    else if (sel) text = PIC[sel] + ' Tap the guest who gets it';
    else if (v.screen) text = '📣 Who wants what?';
    else if (!v.tray.length) text = '🧑‍🍳 You start tomorrow';
    if ($('ask').textContent !== text) $('ask').textContent = text;
  }

  function tray() {
    var key = v.tray.join();
    if ($('tray').dataset.dishes !== key) {
      $('tray').dataset.dishes = key;
      $('tray').innerHTML = '';
      if (v.tray.indexOf(sel) < 0) sel = null;
      $('tray').style.setProperty('--cols', v.tray.length > 4 ? 3 : v.tray.length === 4 ? 2 : Math.max(1, v.tray.length));
      v.tray.forEach(function (d) {
        var b = document.createElement('button');
        b.textContent = PIC[d];
        b.dataset.dish = d;
        b.setAttribute('aria-label', d);
        function choose() { sel = sel === d ? null : d; tray(); if (v.phase === 'work') ask(); }
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); choose(); });
        b.addEventListener('click', function (e) { if (e.detail === 0) choose(); });
        $('tray').appendChild(b);
      });
    }
    [].forEach.call($('tray').children, function (b) { b.classList.toggle('sel', b.dataset.dish === sel); });
  }
  function tap(id) {
    var g = v.guests.filter(function (x) { return x.id === id; })[0];
    if (!g || v.phase !== 'work' || v.screen || v.paused || g.st !== 'wait') return;
    if (sel) {
      if (g.got.indexOf(sel) >= 0) return toast('Already has ' + PIC[sel]);
      send({ t: 'serve', who: id, dish: sel });
      sel = null;
      tray(); ask();
    } else if (g.usual) toast('⭐ “The usual!” Who remembers?');
    else if (g.ear !== v.me) toast('🤫 ' + nameOf(g.ear) + ' knows. Ask!');
    else if (!g.say || !rest(g.say.left)) { send({ t: 'ask', who: id }); toast('🙄 “I just told you…”'); }
  }

  // The card before and after a day.
  var TWISTS = {
    whisper: ['🤫', 'A guest whispers to one of you. Somebody else has the dish. Shout!'],
    swap: ['🔄', 'Guests move to other tables. And ⭐ regulars always have the same: remember it, next time they just say “the usual”.'],
    change: ['💭', 'Guests can change their minds.'],
    pair: ['🍽️', 'Hungry guests want two things.'],
    same: ['🟰', '“Same as them, please!”'],
    papers: ['📰', 'Newspapers up! Follow them when they move. And whoever changes their mind may tell somebody else.']
  };
  function card() {
    var ready = v.phase === 'ready', done = v.phase === 'done';
    $('card').classList.toggle('show', ready || done);
    if (!ready && !done) return;
    $('ask').textContent = '';
    var t = v.today, tw = ready && TWISTS[v.twist];
    $('cardTitle').textContent = ready ? '☀️ Day ' + v.day : '🌙 Day ' + v.day + ' done!';
    $('cardPic').textContent = ready ? (tw ? tw[0] : '🏃') : '';
    $('cardPic').style.display = ready ? '' : 'none';
    $('cardText').textContent = ready ? (tw ? tw[1] : 'More guests, less patience.')
      : '😊 ' + t.happy + (t.lost ? '   💔 ' + t.lost : t.healed ? '   ❤️ +1 for a perfect day!' : '   ✨ A perfect day!');
    $('cardTray').innerHTML = ready && v.tray.length ? '<small>You have</small>' + pics(v.tray) : ready && !v.screen ? '<small>You start tomorrow</small>' : '';
    $('nextBtn').style.display = done && v.run ? '' : 'none';
    $('cardNote').textContent = done && !v.run ? 'Waiting for the boss' : '';
  }

  function tell() {
    (v.news || []).forEach(function (x) {
      if (x.n <= newsSeen) return;
      newsSeen = x.n;
      if (x.kind === 'wrong') toast('💔 ' + x.name + ' gave ' + x.face + ' ' + pics(x.dishes), true);
      else if (x.kind === 'left') toast('💔 ' + x.face + ' gave up. Wanted ' + pics(x.dishes), true);
      else if (x.kind === 'change') toast('💭 ' + x.face + ' “Oh, no, wait…”');
      else if (x.kind === 'papers') buzz(80);
    });
  }

  function ending() {
    var days = v.day - 1;                                    // the last one was too much
    $('score').innerHTML = '<div><b>' + days + '</b>☀️ ' + (days === 1 ? 'day' : 'days') + '</div><div><b>' + v.happy + '</b>😊 happy guests</div>';
    var had = best, now = { days: days, happy: v.happy };
    var record = now.happy > 0 && (!had || days > had.days || (days === had.days && v.happy > had.happy));
    if (record) { best = now; store(localStorage, 'caferegulars.party.v1', JSON.stringify(best)); }
    $('record').textContent = record ? '🏆 New record!' : had ? '🏆 Record: ' + had.days + (had.days === 1 ? ' day, ' : ' days, ') + had.happy + ' happy guests' : '';
    $('crew').innerHTML = v.players.slice().sort(function (a, b) { return b.served - a.served; }).map(function (p) {
      return '<li class="' + (p.pid === v.me ? 'me' : '') + '"><span>' + esc(p.name) + '</span><small>🛎️ ' + p.served + (p.oops ? ' &nbsp;💥 ' + p.oops : '') + '</small></li>';
    }).join('');
  }

  // ---------- buttons ----------
  function on(id, fn) { $(id).addEventListener('click', fn); }
  function leave() { location.href = location.pathname + (/[?&]peer=/.test(location.search) ? '?' + /peer=[^&]+/.exec(location.search)[0] : ''); }
  on('hostBtn', function () { openRoom(); });
  on('joinBtn', joinRoom);
  $('code').addEventListener('keydown', function (e) { if (e.key === 'Enter') joinRoom(); });
  // A big screen joins the café in the code box, or else opens one of its own.
  on('tvBtn', function () {
    tv = true;
    document.documentElement.classList.add('tv');
    if ($('code').value) joinRoom(); else openRoom();
  });
  on('shareBtn', function () {
    var data = { title: 'Café Regulars Party', text: 'Help! The café is full. Room ' + v.code, url: link() };
    if (navigator.share) navigator.share(data).catch(function () { /* closed */ });
    else if (navigator.clipboard) navigator.clipboard.writeText(data.url).then(function () { toast('Link copied'); }, function () { toast(data.url); });
    else toast(data.url);
  });
  on('startBtn', function () { send({ t: 'start' }); });
  on('nextBtn', function () { send({ t: 'next' }); });
  on('againBtn', function () { send({ t: 'again' }); });
  // Whoever runs the game stops the clock with the same button.
  on('backBtn', function () {
    send({ t: 'pause', on: true });
    $('leaveText').textContent = game ? '⏸️ Coffee break. The café runs on this device: if you leave, it closes for everyone.' : v.run ? '⏸️ Coffee break for everyone.' : 'Leave the café?';
    $('lobbyBtn').style.display = v.run ? '' : 'none';
    $('leaveCard').classList.add('show');
  });
  function closeCard() { $('leaveCard').classList.remove('show'); }
  on('stayBtn', function () { closeCard(); send({ t: 'pause', on: false }); });
  on('lobbyBtn', function () { closeCard(); send({ t: 'lobby' }); });
  on('leaveBtn', leave);
  on('endLeave', leave);
  on('lobbyLeave', leave);

  try { best = JSON.parse(store(localStorage, 'caferegulars.party.v1')); } catch (e) { /* first time */ }
  $('name').value = store(localStorage, 'caferegulars.name');
  var invited = /[?&]room=([A-Za-z]{4})/.exec(location.search);
  if (invited) {
    $('code').value = invited[1].toUpperCase();
    $('hostBtn').classList.add('alt');
  }
  window.__party = { view: function () { return v; }, game: function () { return game; } };
})();
