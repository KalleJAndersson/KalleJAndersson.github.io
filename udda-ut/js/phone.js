/* Odd Duck Out Party: en spelares mobil. Går med i rummet, visar fyra stora
 * färgknappar när det är dags att rösta och visar poängen efteråt. */
(function (root) {
  'use strict';
  var UP = root.UP, U = root.PartyUI, $ = U.$, esc = U.esc;

  var box = null, net = null, me = null, st = null, endAt = 0, clockT = null, lastKey = '';

  function pidOf() {
    var k = 'uddaut.pid', v = '';
    try { v = sessionStorage.getItem(k); } catch (e) { /* privat läge */ }
    if (!v) { v = Math.random().toString(36).slice(2, 12); try { sessionStorage.setItem(k, v); } catch (e) { /* privat läge */ } }
    return v;
  }
  function saved(key, def) { try { return localStorage.getItem(key) || def; } catch (e) { return def; } }
  function store(key, v) { try { localStorage.setItem(key, v); } catch (e) { /* privat läge */ } }

  function screen(html, cls) {
    box.className = 'party phone ' + (cls || '');
    box.innerHTML = html;
    box.onclick = null;
  }
  function msg(icon, title, text, extra) {
    screen('<div class="pmsg"><div class="big-ic">' + icon + '</div><h2>' + esc(title) + '</h2>' +
      (text ? '<p>' + esc(text) + '</p>' : '') + (extra || '') + '</div>');
  }

  // ---------- gå med ----------
  function showJoin(code, err) {
    var avatar = saved('uddaut.avatar', UP.AVATARS[Math.floor(Math.random() * UP.AVATARS.length)]);
    screen('<div class="pjoin"><a class="back" href="./">← Menu</a><h1 class="logo small">' + U.LOGO + '</h1>' +
      '<label class="lbl" for="p-code">Room code</label>' +
      '<input id="p-code" class="codein" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="ABCD" value="' + esc(code || saved('uddaut.code', '')) + '">' +
      '<label class="lbl" for="p-name">Your name</label>' +
      '<input id="p-name" class="namein" maxlength="12" autocomplete="nickname" placeholder="Name" value="' + esc(saved('uddaut.name', '')) + '">' +
      '<div class="lbl">Pick an animal</div><div class="avs">' + UP.AVATARS.map(function (a) {
        return '<button class="avpick' + (a === avatar ? ' on' : '') + '" data-av="' + a + '" aria-label="Animal ' + a + '">' + a + '</button>';
      }).join('') + '</div>' +
      '<button class="pstart" id="p-go">Join ▶</button><p class="err">' + esc(err || '') + '</p></div>');
    box.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.av) {
        avatar = b.dataset.av;
        Array.prototype.forEach.call(box.querySelectorAll('.avpick'), function (o) { o.classList.toggle('on', o === b); });
      } else if (b.id === 'p-go') {
        U.sound.unlock();
        var c = UP.cleanCode($('p-code').value), n = UP.cleanName($('p-name').value);
        if (c.length !== 4) { box.querySelector('.err').textContent = 'The room code has 4 letters.'; return; }
        if (!n) { box.querySelector('.err').textContent = 'Type your name.'; return; }
        store('uddaut.code', c); store('uddaut.name', n); store('uddaut.avatar', avatar);
        connect(c, n, avatar);
      }
    };
    if (code && saved('uddaut.name', '')) $('p-go').focus();
  }

  function connect(code, name, avatar) {
    msg('📡', 'Joining ' + code + '…', 'One moment.');
    if (net) net.close();
    var opened = false;
    net = root.Net.join(code, {
      open: function () { opened = true; net.send({ t: 'hello', pid: pidOf(), name: name, avatar: avatar }); },
      message: onMessage,
      closed: function () {
        msg('🔌', 'Lost the connection', 'Tap to join again.', '<button class="pstart" id="p-rejoin">Join again</button>');
        box.onclick = function (e) { if (e.target.id === 'p-rejoin') connect(code, name, avatar); };
      },
      error: function (type) {
        if (type === 'peer-unavailable') showJoin(code, 'Cannot find room ' + code + '. Check the big screen.');
        else if (!opened) showJoin(code, 'Could not connect (' + type + '). Check the internet and try again.');
      }
    });
  }

  function onMessage(m) {
    if (m.t === 'welcome') { me = m.pid; U.sound.join(); return; }
    if (m.t === 'full') { showJoin('', 'The room is full (' + UP.MAX_PLAYERS + ' players).'); return; }
    if (m.t === 'state') { st = m; endAt = Date.now() + (m.left || 0) * 1000; render(); }
  }
  function player(pid) { for (var i = 0; i < st.players.length; i++) if (st.players[i].pid === pid) return st.players[i]; return null; }
  function rank() {
    var sorted = st.players.slice().sort(function (a, b) { return b.score - a.score; });
    for (var i = 0; i < sorted.length; i++) if (sorted[i].pid === me) return i + 1;
    return 0;
  }
  function header() {
    var p = player(me);
    return '<div class="phead">' + (p ? U.avatar(p) + '<b>' + esc(p.name) + '</b>' : '') +
      '<span class="pts">' + (p ? p.score : 0) + ' pts</span><span id="p-clock" class="clock"></span></div>';
  }

  // ---------- följ värden ----------
  function render() {
    var key = st.phase + ':' + st.round + ':' + st.voted.length;
    var mine = player(me);
    if (st.phase === 'lobby') {
      msg('🎉', 'You are in!', 'Look at the big screen. The game starts soon.',
        '<div class="pchips">' + st.players.map(function (p) { return '<span class="pchip">' + U.avatar(p) + esc(p.name) + '</span>'; }).join('') + '</div>');
      return;
    }
    if (st.phase === 'intro') {
      var m = UP.MODES[st.mode];
      var j = st.judge && player(st.judge);
      msg(m.icon, m.name, m.long, st.mode === 'judge' && j ? '<p class="judge">👑 ' + (st.judge === me ? 'YOU are the judge!' : 'Judge: ' + esc(j.name)) + '</p>' : '');
      box.classList.add('m-' + st.mode);
      return;
    }
    if (st.phase === 'talk') {
      var own = st.owners[me];
      if (own == null) { msg('🗣️', 'Talk!', 'Listen to the others and decide together.'); return; }
      screen(header() + '<div class="theme">' + esc(st.theme) + '</div>' +
        '<h2 class="ask">Your thing. Defend it!</h2>' +
        '<div class="ptiles one">' + U.tile(st.items[own], own) + '</div>' +
        '<p class="hint">Say why <b>' + esc(st.items[own].n) + '</b> should NOT go. Then everyone has to vote the same.</p>', 'm-agree');
      startClock();
      return;
    }
    if (st.phase === 'vote') {
      if (st.voted.indexOf(me) >= 0) {
        if (lastKey.indexOf('vote:' + st.round + ':') === 0 && box.querySelector('.locked')) { lastKey = key; return; }
        var myPick = myVote;
        screen(header() + '<div class="locked"><div class="big-ic">🔒</div><h2>Locked!</h2>' +
          (myPick != null && st.items[myPick] ? '<div class="ptiles one">' + U.tile(st.items[myPick], myPick) + '</div>' : '') +
          '<p>Waiting for the others…</p></div>', 'm-' + st.mode);
        lastKey = key; startClock();
        return;
      }
      if (lastKey.indexOf('vote:' + st.round + ':') === 0 && box.querySelector('.ptiles.vote')) { lastKey = key; return; }
      var ask = {
        flock: 'Which one do MOST people pick?',
        judge: st.judge === me ? '👑 You are the judge! Which one has to go?' : 'What does ' + esc((player(st.judge) || {}).name || 'the judge') + ' pick?',
        lone: 'Pick something NOBODY else picks!',
        agree: 'Vote! Everyone has to pick the same.',
        clue: 'Which thing is the clue about?',
        egg: '🦆 Where is the golden egg?'
      }[st.mode];
      screen(header() + '<div class="theme">' + esc(st.theme) + '</div><h2 class="ask">' + ask + '</h2>' +
        (st.mode === 'clue' && st.clue ? '<div class="clue">🔍 “' + esc(st.clue) + '”</div>' : '') +
        '<div class="ptiles vote">' + st.items.map(function (it, i) { return U.tile(it, i, { button: true }); }).join('') + '</div>', 'm-' + st.mode);
      box.onclick = function (e) {
        var b = e.target.closest('button[data-slot]'); if (!b) return;
        myVote = +b.dataset.slot;
        net.send({ t: 'vote', slot: myVote });
        U.sound.lock();
        if (navigator.vibrate) navigator.vibrate(30);
      };
      lastKey = key; startClock();
      return;
    }
    lastKey = key;
    stopClock();
    if (st.phase === 'reveal') {
      var r = st.result, pts = r.points[me] || 0, icon, title, text = '';
      if (st.mode === 'agree') { icon = r.team ? '🤝' : '😬'; title = r.team ? 'You agreed!' : 'No agreement…'; }
      else if (st.mode === 'judge' && st.judge === me) { icon = '👑'; title = pts ? r.match.length + ' read you right!' : 'Nobody read you'; }
      else if (pts && st.mode === 'egg') { icon = '🥚'; title = 'You found the golden egg!'; }
      else if (pts) { icon = '✅'; title = 'Nice!'; }
      else if (myVote == null) { icon = '⏰'; title = 'Too slow this time'; }
      else { icon = '❌'; title = { flock: 'Not like most people', judge: 'The judge picked another', lone: 'Someone picked the same', clue: 'Wrong thing', egg: 'No egg there' }[st.mode] || 'No points'; }
      if (st.mode === 'judge' && r.judgePick != null && st.judge !== me) text = 'The judge picked ' + st.items[r.judgePick].n + '.';
      if ((st.mode === 'clue' || st.mode === 'egg') && r.spot != null) text = (st.mode === 'clue' ? 'The clue was about ' : 'The egg was under ') + st.items[r.spot].n + '.';
      if (st.mode === 'flock' && r.out != null) text = 'Most people picked ' + st.items[r.out].n + '.';
      if (pts) U.sound.good(); else U.sound.bad();
      msg(icon, title, text, '<div class="gain big">+' + pts + '</div><p class="small">' + (mine ? mine.score : 0) + ' points · place ' + rank() + ' of ' + st.players.length + '</p>' +
        '<p class="small">Look at the big screen and talk about it! 💬</p>');
      myVote = null;
      return;
    }
    if (st.phase === 'end') {
      var idx = -1;
      st.final.list.forEach(function (p, i) { if (p.pid === me) idx = i; });
      var A = st.final.awards, aw = '';
      if (A.flock === me) aw += '<div class="award">🐑 Flock favourite</div>';
      if (A.lone === me) aw += '<div class="award">🦄 Lone unicorn</div>';
      if (A.mind === me) aw += '<div class="award">🔮 Mind reader</div>';
      if (A.sleuth === me) aw += '<div class="award">🔍 Detective</div>';
      if (A.egg === me) aw += '<div class="award">🥚 Egg hunter</div>';
      if (A.talk === me) aw += '<div class="award">🗣️ Best talker</div>';
      if (A.fast === me) aw += '<div class="award">⚡ Fastest</div>';
      var row = st.final.list[idx];
      msg(['🥇', '🥈', '🥉'][idx] || '🎈', idx >= 0 ? 'Place ' + (idx + 1) + '!' : 'The end!', row ? row.score + ' points' : '', aw);
    }
  }
  var myVote = null;

  function startClock() {
    stopClock();
    var paint = function () {
      var el = $('p-clock'); if (!el) return;
      var s = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      el.textContent = '⏱ ' + s;
      el.classList.toggle('hurry', s <= 5);
    };
    paint(); clockT = setInterval(paint, 250);
  }
  function stopClock() { clearInterval(clockT); clockT = null; }

  function start(code) {
    box = $('party');
    box.classList.remove('hidden');
    document.body.classList.add('party-on');
    showJoin(code);
  }

  root.Phone = { start: start };
})(typeof self !== 'undefined' ? self : this);
