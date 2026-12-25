/* Night Bus party: what each device shows. The game itself is party-rules.js; it runs on the
 * host device only. Every device, the host's too, just draws the latest view it was given. */
(function () {
  'use strict';
  var P = window.Party, Bus = window.Bus, $ = function (id) { return document.getElementById(id); };
  var LIFE = {
    peek: ['💡', 'Peek', 'Lights on for a second'],
    ticket: ['🎫', 'Ticket', 'One right answer for you'],
    fog: ['🌫️', 'Fog', 'Rivals can’t see a thing'],
    bump: ['🕳️', 'Bump', 'Rivals’ animals tumble out']
  };
  var game = null, line = null, me = '', code = '';      // game = the state machine, on the host only
  var v = null, got = 0, stage = '', ride = null, token = 0, sel = null, newsSeen = 0, wake = null, tv = false, dark = false;

  function store(box, k, x) { try { if (x === undefined) return box.getItem(k) || ''; box.setItem(k, x); } catch (e) { /* private mode */ } return ''; }
  function esc(s) { var d = document.createElement('i'); d.textContent = s; return d.innerHTML; }
  function show(name) { ['home', 'lobby', 'play', 'end'].forEach(function (n) { $(n).classList.toggle('show', n === name); }); }
  function buzz(p) { if (navigator.vibrate) navigator.vibrate(p); }
  var toastTimer = 0;
  function toast(text) {
    $('toast').textContent = text;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $('toast').classList.remove('show'); }, 2400);
  }
  function wait(ms) {
    var mine = token;
    return new Promise(function (ok) { setTimeout(function () { if (mine === token) ok(); }, ms); });
  }
  function awake() {
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { wake = w; }, function () { /* not allowed */ });
  }

  // ---------- connecting ----------
  me = store(sessionStorage, 'nightbus.pid');
  if (!me) { me = 'p' + Math.random().toString(36).slice(2, 12) + '0000'; store(sessionStorage, 'nightbus.pid', me); }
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
    store(localStorage, 'nightbus.name', n);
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
    $('homeErr').textContent = 'Starting the engine…';
    code = newCode();
    line = window.Net.host(code, {
      ready: function () {
        if (game) return;         // back after a drop: the party goes on
        game = P.create({ code: code, host: me, rideMs: function (r) { return Bus.time(r, r.cfg.hop); } });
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
    $('homeErr').textContent = 'Running for the bus…';
    line = window.Net.join(code, {
      hello: hello,
      message: function (m) { if (m.t === 'view') { $('lost').classList.remove('show'); if (!v) awake(); receive(m); } },
      lost: function () { if (v) $('lost').classList.add('show'); },
      error: function (type) {
        if (v) return;
        giveUp();
        $('homeErr').textContent = type === 'peer-unavailable' ? 'No bus with that code.' : 'No connection. Check the internet and try again.';
      }
    });
    var mine = line;
    setTimeout(function () {
      if (v || line !== mine || !mine) return;
      giveUp();
      $('homeErr').textContent = 'Could not get through. Is the room full, or are you on different networks? The same Wi-Fi works best.';
    }, 15000);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && v && (!wake || wake.released)) awake(); });

  // ---------- drawing ----------
  function receive(view) {
    v = view; got = Date.now();
    render();
  }
  function rest(ms) { return Math.max(0, ms - (Date.now() - got)); }
  function nameOf(pid) { var p = v.players.filter(function (x) { return x.pid === pid; })[0]; return p ? p.name : '?'; }

  function render() {
    if (v.phase === 'lobby') { stage = ''; token++; show('lobby'); return lobby(); }
    if (v.phase === 'end') { if (stage !== 'end') { stage = 'end'; token++; show('end'); podium(); } return; }
    show('play');
    var key = v.night + v.phase;
    if (key !== stage) { stage = key; token++; enter(); }
    hud();
    if (v.phase === 'ask' && v.my) answer();
    if (v.screen) standings();
    if (v.my && v.my.news && v.my.news.n !== newsSeen) {
      newsSeen = v.my.news.n;
      var fog = v.my.news.kind === 'fog';
      toast(LIFE[v.my.news.kind][0] + ' ' + v.my.news.from + (fog ? ' fogged your windows!' : ' hit a bump! Hold on!'));
      buzz([40, 30, 80]);
      if (!fog) { $('play').classList.remove('bumped'); void $('play').offsetWidth; $('play').classList.add('bumped'); }
    }
  }

  function lobby() {
    if ($('roomCode').textContent !== v.code) {
      $('roomCode').textContent = v.code;
      var q = window.qrcode(0, 'M');
      q.addData(link()); q.make();
      $('qr').innerHTML = q.createSvgTag({ cellSize: 5, margin: 0, scalable: true });
    }
    [].forEach.call(document.querySelectorAll('.modes button'), function (b) { b.classList.toggle('on', b.dataset.mode === v.mode); b.disabled = !v.run; });
    [].forEach.call(document.querySelectorAll('.nights button'), function (b) { b.classList.toggle('on', +b.textContent === v.nights); b.disabled = !v.run; });
    var pairs = v.mode === 'pairs', mine = v.players.filter(function (p) { return p.pid === v.me; })[0], done = {};
    $('pairHint').textContent = !pairs || v.screen ? '' : mine && mine.mate ? 'Tap your team to split up' : 'Tap a friend to team up, or ride alone';
    $('people').innerHTML = '';
    v.players.forEach(function (p) {
      if (done[p.pid]) return;
      var mate = pairs && p.mate, b = document.createElement('button');
      done[p.pid] = true;
      if (mate) done[mate] = true;
      b.className = 'person';
      b.textContent = mate ? p.name + ' 🤝 ' + nameOf(mate) : p.name;
      var isMe = p.pid === v.me || mate === v.me;
      b.classList.toggle('me', isMe);
      b.classList.toggle('pair', !!mate);
      var can = pairs && !v.screen && (isMe ? !!mate : !mate);
      b.classList.toggle('tap', can && !isMe);
      b.disabled = !can;
      b.addEventListener('click', function () { send({ t: 'pair', with: isMe ? mine.mate : p.pid }); });
      $('people').appendChild(b);
    });
    $('startBtn').style.display = v.run ? '' : 'none';
    $('startBtn').disabled = !!v.problem;
    $('startBtn').style.opacity = v.problem ? 0.5 : '';
    $('lobbyNote').textContent = v.problem || (v.run ? '' : 'Waiting for the driver to start');
  }
  function link() {
    var peer = /[?&](peer=[^&]+)/.exec(location.search);
    return location.origin + location.pathname + '?room=' + v.code + (peer ? '&' + peer[1] : '');
  }

  function hud() {
    $('lvl').textContent = (P.lastNight(v.night, v.nights) ? '🏁 Last stop ×2' : '🌙 Night ' + (v.night + 1) + '/' + v.nights);
    $('pts').textContent = v.my ? v.sides[v.my.side].points : '';
    $('clock').classList.toggle('on', v.phase === 'ask');
  }
  // The clock runs on its own between views.
  setInterval(function () {
    if (!v || v.phase !== 'ask') return;
    var left = rest(v.left);
    $('clock').firstElementChild.style.transform = 'scaleX(' + left / v.dur + ')';
    $('clock').classList.toggle('hurry', left < 6000);
  }, 100);

  var ASK = {
    on: ['🌙', 'Who is still on board?'], off: ['🏠', 'Who got off?'],
    order: ['🔢', 'Still on board: who got on first?'], seats: ['🪟', 'Who sits where?']
  };
  function enter() {
    var ph = v.phase, my = v.my;
    if (!ride || ride.key !== v.seed + '/' + v.night + v.mode) { ride = P.ride(v.mode, v.night, v.nights, v.seed); ride.key = v.seed + '/' + v.night + v.mode; }
    var ask = ride.cfg.ask;
    $('play').dataset.phase = ph;
    $('play').className = 'screen show' + (ask === 'seats' ? ' seats' : '');
    $('card').classList.remove('show');
    $('sneakPick').classList.remove('show');
    sel = null; dark = false;
    if (ph === 'ready') {
      Bus.clear(ride);
      $('tray').innerHTML = '';
      $('ask').textContent = '';
      $('cardPic').textContent = P.lastNight(v.night, v.nights) ? '🏁' : ASK[ask][0];
      var door = my && my.door !== null, text = [ASK[ask][1]];
      if (P.lastNight(v.night, v.nights)) text.unshift('Last stop: double points!');
      if (door) text.push('You only see the ' + doorName(my.door) + ' door. Your teammate sees the other one, so talk!');
      if (v.night === 0) text.push('Right answers first, then speed.');
      $('cardText').innerHTML = text.map(esc).join('<br>');
      $('card').classList.add('show');
    } else if (ph === 'watch') watch();
    else if (ph === 'ask') lights();
    else afterwards();
  }
  function doorName(d) { return d ? 'back' : 'front'; }

  async function watch() {
    Bus.clear(ride);
    var door = v.my && v.my.door !== null ? v.my.door : v.shut ? -1 : undefined;
    $('ask').textContent = door === undefined ? '👀 Watch who gets on and off' : door < 0 ? '🤫 Eyes on your own phones!' : '🚪 You watch the ' + doorName(door) + ' door';
    await Bus.run(wait, ride.cfg.hop, door);
    $('ask').textContent = '💡 Uh oh…';
    await Bus.lightsOut(wait);
  }

  // The lights are out: the question.
  function lights() {
    var ask = ride.cfg.ask;
    Bus.clear(ride);
    Bus.dark();
    dark = true;
    var at = truth();
    Bus.wins().forEach(function (w, i) { w.classList.toggle('full', ask !== 'off' && !ride.blind && !!at[i]); });
    $('tray').innerHTML = '';
    $('tray').classList.toggle('seatsTray', ask === 'seats');
    $('ask').textContent = ASK[ask][0] + ' ' + ASK[ask][1];
    if (!v.my) { if (!v.screen) $('ask').textContent = '🚏 You hop on at the next stop'; return; }
    ride.tray.forEach(function (id) {
      var b = document.createElement('button');
      b.innerHTML = Bus.face(id) + '<i class="num"></i>';
      b.dataset.id = id;
      b.setAttribute('aria-label', Bus.label(id));
      tap(b, function () { pick(id); });
      $('tray').appendChild(b);
    });
    if (ask === 'seats') Bus.wins().forEach(function (w, i) { tap(w, function () { seat(i); }); });
  }
  function tap(el, fn) {
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); fn(); });
    el.addEventListener('click', function (e) { if (e.detail === 0) fn(); }); // keyboard
  }
  // Who really sits at each window when the lights go out.
  function truth() {
    if (ride.windows) return ride.windows;
    var at = [];
    ride.stops.forEach(function (s) {
      s.off.forEach(function (x) { at[at.indexOf(x)] = null; });
      s.on.forEach(function (x) { var i = 0; while (at[i]) i++; at[i] = x; });
    });
    return at;
  }

  function playing() { return v.phase === 'ask' && v.my && !v.my.done; }
  function placed() { return v.my.board.filter(Boolean).length; }
  function full() { toast('Only ' + ride.count + (ride.cfg.ask === 'off' ? ' got off' : ' on board')); }
  function pick(id) {
    if (!playing() || v.my.locked.indexOf(id) >= 0) return;
    var i = v.my.board.indexOf(id);
    if (ride.cfg.ask === 'seats') { sel = sel === id ? null : id; send({ t: 'hold', id: sel }); if (!game) answer(); return; }
    if (i < 0 && placed() >= ride.count) return full();
    send({ t: i < 0 ? 'put' : 'take', id: id });
  }
  function seat(i) {
    if (!playing() || rest(v.my.peek)) return;
    var there = v.my.board[i];
    if (there && v.my.locked.indexOf(there) >= 0) return;
    if (!sel) {
      if (!there) return toast('Tap an animal first');
      sel = there;
      send({ t: 'take', id: there }); send({ t: 'hold', id: there });
      return;
    }
    if (!there && v.my.board.indexOf(sel) < 0 && placed() >= ride.count) return full();
    var id = sel;
    sel = null;
    if (there === id) return send({ t: 'take', id: id });
    send({ t: 'put', id: id, slot: i });
  }

  var again = 0;
  function answer() {
    var my = v.my, ask = ride.cfg.ask, peek = rest(my.peek), fog = rest(my.fog), at = truth();
    // Come back to draw again when a peek or the fog is over.
    clearTimeout(again);
    if (peek || fog) again = setTimeout(function () { if (v.phase === 'ask') answer(); }, Math.min(peek || 1e9, fog || 1e9) + 20);
    $('play').classList.toggle('foggy', fog > 0);
    $('play').classList.toggle('done', my.done);
    if (sel && my.locked.indexOf(sel) >= 0) sel = null;
    Bus.wins().forEach(function (w, i) {
      var id = peek ? at[i] : ask === 'seats' ? my.board[i] : null, html = id ? Bus.face(id) : '';
      w.classList.toggle('lit', !!id);
      w.classList.toggle('locked', !peek && !!id && my.locked.indexOf(id) >= 0);
      if (w.dataset.shown !== html) { w.dataset.shown = html; w.querySelector('b').innerHTML = html; }
    });
    var held = Object.keys(my.hold).filter(function (p) { return p !== v.me; }).map(function (p) { return my.hold[p]; });
    [].forEach.call($('tray').children, function (b) {
      var id = b.dataset.id, i = my.board.indexOf(id);
      b.classList.toggle('in', i >= 0);
      b.classList.toggle('sel', id === sel);
      b.classList.toggle('held', held.indexOf(id) >= 0);
      b.classList.toggle('lock', my.locked.indexOf(id) >= 0);
      b.querySelector('.num').textContent = i < 0 || ask === 'seats' ? '' : ask === 'order' ? i + 1 : '✓';
    });
    $('ask').textContent = ASK[ask][0] + ' ' + ASK[ask][1] + '  ' + placed() + '/' + ride.count;
    [].forEach.call($('lives').querySelectorAll('[data-life]'), function (b) {
      b.disabled = my.done || !!my.used || my.lives.indexOf(b.dataset.life) < 0;
    });
    var sb = $('lives').querySelector('.sneakBtn');
    sb.firstChild.textContent = my.accuse || '🕵️';
    sb.classList.toggle('on', !!my.accuse);
    [].forEach.call($('sneakPick').children, function (b) { b.classList.toggle('on', b.textContent === my.accuse); });
    ready();
  }
  function ready() {
    var my = v.my, b = $('readyBtn'), mine = my.ready.indexOf(v.me) >= 0, other = my.here.filter(function (p) { return p !== v.me; })[0];
    b.disabled = my.done || !placed();
    if (my.done) b.textContent = '✅ Handed in';
    else if (mine) b.textContent = '⏳ Waiting for ' + nameOf(other);
    else if (other && my.ready.length) b.textContent = '✅ ' + nameOf(other) + ' is ready. Agree?';
    else b.textContent = '✅ Hand in';
  }

  // ---------- the light comes back ----------
  function ranked() { return v.sides.map(function (s, i) { return { s: s, i: i }; }).sort(function (a, b) { return b.s.points - a.s.points; }); }
  function medal(list, i) {
    var place = list.filter(function (x) { return x.s.points > list[i].s.points; }).length;
    return ['🥇', '🥈', '🥉'][place] || place + 1 + '.';
  }
  function afterwards() {
    var ask = ride.cfg.ask, at = truth(), my = v.my;
    Bus.clear(ride);
    Bus.wins().forEach(function (w, i) {
      if (at[i]) { w.classList.add('lit'); w.querySelector('b').innerHTML = Bus.face(at[i]); }
      if (ask === 'order' && at[i]) w.insertAdjacentHTML('beforeend', '<i class="nr">' + (ride.answer.indexOf(at[i]) + 1) + '</i>');
      if (ask === 'seats' && my && my.board && (at[i] || my.board[i])) w.classList.add(my.board[i] === at[i] ? 'good' : 'bad');
    });
    if (ask === 'off') ride.answer.forEach(function (id, i) {
      var d = document.createElement('div');
      d.className = 'walker home';
      d.style.left = 6 + i * 84 / Math.max(5, ride.answer.length) + '%';
      d.innerHTML = Bus.face(id);
      $('folk').appendChild(d);
    });
    $('stage').classList.add('party');
    $('ask').textContent = ride.sneak ? '🕵️ ' + ride.sneak.who + ' sneaked on board!' : '🕵️ No stowaway tonight';
    $('mine').innerHTML = '';
    var l = my && v.sides[my.side].last;
    if (l) {
      var bits = ['✅ ' + l.right + '/' + l.of];
      if (l.near) bits.push('↔️ ' + l.near + ' in the wrong place');
      if (l.wrong) bits.push('❌ ' + l.wrong);
      if (l.speed) bits.push('⚡ +' + l.speed);
      if (l.perfect) bits.push('💯 +' + l.perfect);
      if (l.sneak) bits.push('🕵️ ' + (l.sneak > 0 ? '+' : '') + l.sneak);
      if (P.lastNight(v.night, v.nights)) bits.push('🏁 ×2');
      $('mine').innerHTML = '<div class="big-pts">+' + l.total + '</div><small>' + bits.join(' &nbsp; ') + '</small>';
      if (l.perfect) buzz(60);
    }
    standings();
    $('nextBtn').style.display = v.run ? '' : 'none';
    $('nextBtn').textContent = P.lastNight(v.night, v.nights) ? '🏆 Results' : '▶ Next night';
  }
  // On the shared screen the list is there all night and shows who has handed in.
  function standings() {
    var list = ranked();
    $('board').innerHTML = list.map(function (x, i) {
      var note = v.phase === 'reveal' ? (x.s.last ? '+' + x.s.last.total : '') : v.phase === 'ask' ? (x.s.done ? '✅' : x.s.online ? '🤔' : '📡') : '';
      return '<li class="' + (v.my && v.my.side === x.i ? 'me' : '') + '">' + medal(list, i) + '<span>' + esc(x.s.names) + '</span><small>' + note + '</small><b>' + x.s.points + '</b></li>';
    }).join('');
    if (v.screen && v.phase !== 'reveal') { $('nextBtn').style.display = 'none'; $('mine').innerHTML = ''; }
  }
  function podium() {
    var list = ranked();
    $('podium').innerHTML = list.map(function (x, i) {
      var extra = (x.s.perfects ? ' 💯' + x.s.perfects : '') + (x.s.spotted ? ' 🕵️' + x.s.spotted : '');
      return '<li class="' + (v.my && v.my.side === x.i ? 'me' : '') + '">' + medal(list, i) + '<span>' + esc(x.s.names) + '</span><small>' + extra + '</small><b>' + x.s.points + '</b></li>';
    }).join('');
    $('againBtn').style.display = v.run ? '' : 'none';
    $('endNote').textContent = v.run ? '' : 'Waiting for the driver';
  }

  // ---------- buttons ----------
  function on(id, fn) { $(id).addEventListener('click', fn); }
  function leave() { location.href = location.pathname + (/[?&]peer=/.test(location.search) ? '?' + /peer=[^&]+/.exec(location.search)[0] : ''); }
  on('hostBtn', function () { openRoom(); });
  on('joinBtn', joinRoom);
  $('code').addEventListener('keydown', function (e) { if (e.key === 'Enter') joinRoom(); });
  // A big screen joins the room in the code box, or else opens a room of its own.
  on('tvBtn', function () {
    tv = true;
    document.documentElement.classList.add('tv');
    if ($('code').value) joinRoom(); else openRoom();
  });
  on('shareBtn', function () {
    var data = { title: 'Night Bus Party', text: 'Hop on the night bus! Room ' + v.code, url: link() };
    if (navigator.share) navigator.share(data).catch(function () { /* closed */ });
    else if (navigator.clipboard) navigator.clipboard.writeText(data.url).then(function () { toast('Link copied'); }, function () { toast(data.url); });
    else toast(data.url);
  });
  [].forEach.call(document.querySelectorAll('.modes button'), function (b) { b.addEventListener('click', function () { send({ t: 'mode', mode: b.dataset.mode }); }); });
  P.NIGHTS.forEach(function (n) {
    var b = document.createElement('button');
    b.textContent = n;
    b.addEventListener('click', function () { send({ t: 'nights', nights: n }); });
    $('nights').appendChild(b);
  });
  on('startBtn', function () { send({ t: 'start' }); });
  on('nextBtn', function () { send({ t: 'next' }); });
  on('againBtn', function () { send({ t: 'again' }); });
  on('readyBtn', function () { if (playing()) send({ t: 'ready', on: v.my.ready.indexOf(v.me) < 0 }); });
  P.LIVES.forEach(function (k) {
    var b = document.createElement('button');
    b.dataset.life = k;
    b.innerHTML = '<span>' + LIFE[k][0] + '</span><b>' + LIFE[k][1] + '</b>';
    b.setAttribute('aria-label', LIFE[k][1] + ': ' + LIFE[k][2]);
    b.addEventListener('click', function () { if (playing()) send({ t: 'life', kind: k }); });
    $('lives').appendChild(b);
    $('legend').insertAdjacentHTML('beforeend', '<div><i>' + LIFE[k][0] + '</i>' + LIFE[k][2] + '</div>');
  });
  $('legend').insertAdjacentHTML('beforeend', '<div><i>🕵️</i>Spot the stowaway: +150</div><div><i>🏁</i>Last stop: double points</div>');
  $('lives').insertAdjacentHTML('beforeend', '<button class="sneakBtn" aria-label="Someone sneaked on board"><span>🕵️</span><b>Stowaway</b></button>');
  $('lives').lastChild.addEventListener('click', function () { if (playing()) $('sneakPick').classList.toggle('show'); });
  P.SNEAKS.forEach(function (who) {
    var b = document.createElement('button');
    b.textContent = who;
    b.addEventListener('click', function () { send({ t: 'accuse', who: who }); $('sneakPick').classList.remove('show'); });
    $('sneakPick').appendChild(b);
  });
  function askLeave() {
    $('leaveText').textContent = game ? 'This device drives the bus. If you leave, the party ends for everyone.' : 'Leave the party?';
    $('lobbyBtn').style.display = v.run ? '' : 'none';
    $('leaveCard').classList.add('show');
  }
  on('backBtn', askLeave);
  on('stayBtn', function () { $('leaveCard').classList.remove('show'); });
  on('lobbyBtn', function () { $('leaveCard').classList.remove('show'); send({ t: 'lobby' }); });
  on('leaveBtn', leave);
  on('endLeave', leave);
  on('lobbyLeave', leave);

  $('town').innerHTML = Bus.town();
  $('homeArt').innerHTML = '<div class="bus">' + Bus.svg() + '</div>';
  ['🐻', '🦊', '', '🐸', '🐰', '', '🐷', ''].forEach(function (a, i) {
    var w = $('homeArt').querySelectorAll('.win')[i];
    if (a) { w.classList.add('lit'); w.querySelector('b').innerHTML = '<span class="animal">' + Animals.svg(a) + '</span>'; } else w.classList.add('full', 'asleep');
  });
  [].forEach.call(document.querySelectorAll('.modes span'), function (e) { e.innerHTML = Array.from(e.textContent).map(function (a) { return '<i>' + Animals.svg(a) + '</i>'; }).join(''); });
  $('name').value = store(localStorage, 'nightbus.name');
  var room = /[?&]room=([A-Za-z]{4})/.exec(location.search);
  if (room) {
    $('code').value = room[1].toUpperCase();
    $('hostBtn').classList.add('alt');
  }
  window.__party = { view: function () { return v; }, ride: function () { return ride; }, dark: function () { return dark; } };
})();
