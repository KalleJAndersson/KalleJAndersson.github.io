/* 👑 hill.html: the page around King of the Hill. The rules are in shared/hill.js.
 *
 * One phone is the host: it keeps the room and the clock and sends the whole room to everyone when something changes, and the scores
 * once a second in a round. The others send their score. Phones talk straight to each other (shared/mazekit/net.js), so a match needs
 * no mailbox; only the points for the podium do (POST /hill in vp worker/guest-mailbox.js; an older mailbox: they are sent later).
 *
 * When the host leaves, the next person in the list takes over: everybody has the whole room. The room is then at the next
 * address (<code>-<gen>), so an old host that wakes up is in nobody's way, and joins the new one.
 *
 * room = { code, gen, host: id, one: '' or a folder, people: [{ id, name, look, on, off: since when, gone }], bots: [{ id, name, bot }], match }
 * Everything a phone knows about time is "this long left", counted on its own clock. */
(function (root) {
  'use strict';
  var H = root.Hill, M = root.Mailbox, L = root.Leaderboard, A = root.Animals, doc = root.document;
  var LINK = root.location.origin + root.location.pathname, AWAY = 9000, WAIT = 'mb.hill.wait', KEEP = 2 * 864e5;
  function $(id) { return doc.getElementById(id); }
  function el(tag, cls, inside, more) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    [].concat(inside == null ? [] : inside).forEach(function (x) { if (x) e.appendChild(typeof x === 'object' ? x : doc.createTextNode(x)); });
    Object.keys(more || {}).forEach(function (k) { if (typeof more[k] === 'function') e.addEventListener(k, more[k]); else e.setAttribute(k, more[k]); });
    return e;
  }
  function btn(text, cls, click) { return el('button', 'btn ' + (cls || ''), text, { type: 'button', click: click }); }
  function read(k) { try { return JSON.parse(root.localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  function raw(k) { try { return root.localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function clean(n) { return L.rules.cleanName(String(n || '')) || 'A player'; }
  function now() { return root.performance.now(); }
  function code(n) { var abc = 'ABCDEFGHJKMNPQRSTUVWXYZ', r = new Uint32Array(n), s = ''; root.crypto.getRandomValues(r); r.forEach(function (x) { s += abc[x % abc.length]; }); return s; }
  function points(n) { return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : Math.round(n).toLocaleString('en'); }
  function plural(n, one) { return n + ' ' + one + (n === 1 ? '' : 's'); }
  var toastTimer = 0;
  function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { $('toast').hidden = true; }, 3500); }
  function twice(b, sure, f) { var armed = false; b.addEventListener('click', function () { if (armed) { f(); return; } armed = true; var t = b.textContent; b.textContent = sure; setTimeout(function () { armed = false; if (b.isConnected) b.textContent = t; }, 3500); }); return b; }

  // ---------- pictures ----------
  // A computer player is always a robot, a person never: green is easy, yellow medium, red hard.
  function robot(level) {
    var c = [['#7fce5f', '#3f8a2a'], ['#ffc93c', '#b57d00'], ['#ff6b63', '#a81e25']][level - 1], ink = '#2a2038';
    var eye = level === 3 ? '<path d="M24 45l18 7M76 45l-18 7" stroke="' + ink + '" stroke-width="5" stroke-linecap="round"/>' : '';
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 22V8" stroke="' + c[1] + '" stroke-width="5"/><circle cx="50" cy="8" r="7" fill="#ff8ad0"/><path d="M4 48h10v22H4zM86 48h10v22H86z" fill="' + c[1] + '"/>' +
      '<rect x="12" y="22" width="76" height="70" rx="17" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="4"/><rect x="21" y="36" width="58" height="29" rx="12" fill="#fff"/>' +
      '<circle cx="36" cy="51" r="7" fill="' + ink + '"/><circle cx="64" cy="51" r="7" fill="' + ink + '"/>' + eye +
      (level === 1 ? '<path d="M38 75q12 11 24 0" fill="none" stroke="' + ink + '" stroke-width="5" stroke-linecap="round"/>' : '<path d="M33 74h34v9H33zM44 74v9M56 74v9" fill="#fff" stroke="' + ink + '" stroke-width="3"/>') + '</svg>';
  }
  function face(p, tag, more) { var e = el(tag || 'span', 'face', null, more); e.innerHTML = p.bot ? robot(p.bot) : A.svg(H.LOOKS.indexOf(p.look) < 0 ? H.LOOKS[0] : p.look); return e; }
  var CROWN = '<svg viewBox="0 0 60 40" aria-hidden="true"><path d="M5 36L2 9l15 11L30 3l13 17L58 9l-3 27z" fill="#ffd23f" stroke="#a86a00" stroke-width="3.5" stroke-linejoin="round"/><circle cx="30" cy="27" r="4" fill="#e0245e"/></svg>';
  var ROWS = [[], [1], [1, 1], [1, 2], [1, 3], [1, 2, 2], [1, 2, 3], [1, 2, 4], [1, 3, 4], [1, 2, 3, 3], [1, 2, 3, 4]];
  // list: [{ look or bot, name, id, text, cls }], the best first.
  function hill(list, crown) {
    var box = el('div', 'hill'), i = 0;
    box.innerHTML = '<svg class="land" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M-5 100V74Q12 52 28 60T60 50 84 58 105 48V100z" fill="#a9dd92"/><path d="M-10 104C20 96 26 30 50 26S80 96 110 104z" fill="#6cbf4f"/><path d="M50 26C74 30 80 96 110 104H60C66 80 62 44 50 26z" fill="#58aa40"/></svg>';
    (ROWS[list.length] || ROWS[10]).forEach(function (n) {
      box.appendChild(el('div', 'row', list.slice(i, i + n).map(function (p) {
        var top = i++ === 0 && crown, e = el('div', 'one ' + (p.id === me ? 'you ' : '') + (p.cls || ''), [top ? el('span', 'crown') : null, face(p), el('b', '', p.id === me ? 'You' : p.name), p.text != null ? el('i', '', p.text) : null]);
        if (top) e.firstChild.innerHTML = CROWN;
        return e;
      })));
    });
    return box;
  }
  function thumb(folder) { if (!folder) return el('span', 'thumb', '🎲'); var i = el('img', 'thumb', null, { alt: '' }); i.addEventListener('error', function () { i.style.visibility = 'hidden'; }); i.src = 'planner/thumbs/small/' + folder + '.webp'; return i; }

  // ---------- sound ----------
  var ctx = null;
  function note(f, at, long, loud) { var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(loud || 0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + long); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + long); }
  var TUNES = { tick: [[660, 0, 0.09]], go: [[523, 0, 0.12], [784, 0.12, 0.3]], bell: [[880, 0, 0.5], [660, 0.1, 0.6]], safe: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.25]], out: [[392, 0, 0.25], [330, 0.22, 0.25], [262, 0.44, 0.6]], win: [[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1047, 0.39, 0.7]] };
  function sound(n) { try { if (ctx) TUNES[n].forEach(function (x) { note(x[0], x[1], x[2]); }); } catch (e) { /* no sound */ } }
  doc.addEventListener('pointerdown', function () { try { ctx = ctx || new (root.AudioContext || root.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { /* no sound */ } }, true);

  // ---------- who I am ----------
  var me = 'p' + code(10), look = raw('hill.look');
  try { me = root.sessionStorage.getItem('hill.me') || me; root.sessionStorage.setItem('hill.me', me); } catch (e) { /* private mode */ }
  if (H.LOOKS.indexOf(look) < 0) look = H.LOOKS[Math.floor(Math.random() * H.LOOKS.length)];
  // The room this tab is in, so that a reload goes straight back. A game against only the computer is gone then.
  function inRoom(v) { try { if (v == null) return root.sessionStorage.getItem('hill.in') || ''; root.sessionStorage.setItem('hill.in', v); } catch (e) { /* private mode */ } return ''; }
  function myName() { return clean(M.nameMe()); }
  function hello() { return { t: 'hello', pid: me, name: myName(), look: look }; }

  // ---------- the room ----------
  var room = null, line = null, turn = 0, endAt = 0, startAt = 0, ended = {}, grace = 0, ticked = now(), sentAt = 0, offline = false, awake = null, trying = false;
  function hosting() { return !!room && room.host === me; }
  function person(id) { return room && room.people.filter(function (p) { return p.id === id; })[0]; }
  function here() { return room.people.filter(function (p) { return p.on; }); }
  function seat(id) { return room && room.match && room.match.seats.filter(function (s) { return s.id === id; })[0]; }
  function lib(then, fail) {
    var list = ['nightbus/vendor/peerjs.min.js', 'shared/meet.js', 'nightbus/vendor/qrcode.js'];
    if (root.Peer && root.qrcode) { then(); return; }
    (function more() { var f = list.shift(); if (!f) { then(); return; } var s = el('script', '', null, { src: f }); s.onload = more; s.onerror = fail; doc.body.appendChild(s); })();
  }
  root.Net.name('hill');
  function wake() { if (root.navigator.wakeLock && !awake) root.navigator.wakeLock.request('screen').then(function (w) { awake = w; w.addEventListener('release', function () { awake = null; }); }, function () { /* not allowed */ }); }
  function freeLook(l, p) {
    var k = Math.max(0, H.LOOKS.indexOf(l)), n = 0, taken = function (x) { return room.people.some(function (q) { return q !== p && q.look === x; }); };
    while (n++ < H.LOOKS.length && taken(H.LOOKS[k])) k = (k + 1) % H.LOOKS.length;
    return H.LOOKS[k];
  }

  // ----- host -----
  function create() {
    room = { code: code(5), gen: 0, host: me, one: '', people: [{ id: me, name: myName(), look: look, on: true, off: 0 }], bots: [], match: null };
    addBot(1); addBot(2); addBot(3);
    open(0); draw();
  }
  // Opens the room for the others. Without a connection the player can still play against the computer.
  function open(gen) {
    var mine = ++turn;
    room.gen = gen; room.host = me; offline = false; trying = false; wake();
    lib(function () {
      if (mine !== turn) return;
      line = root.Net.host(room.code + '-' + gen, {
        ready: function () { if (mine === turn) { offline = false; tell(); } },
        error: function (e) {
          if (mine !== turn) return;
          if (e === 'unavailable-id') { drop(); find([gen], 6000).then(function (ok) { if (!ok && room) open(gen + 1); }); return; }
          if (e !== 'peer-unavailable' && !line.pids().length) { offline = true; if (!room.match) draw(); }
        },
        gone: function (id) { var p = person(id); if (mine !== turn || !p) return; p.on = false; p.off = now(); if (!room.match) room.people.splice(room.people.indexOf(p), 1); tell(); },
        message: function (id, m) { if (mine === turn) hear(id, m); }
      });
    }, function () { if (mine === turn) { offline = true; draw(); } });
  }
  function hear(id, m) {
    var p = person(id), s = seat(id);
    if (m.t === 'hello') {
      if (!p) {
        if (here().length >= 16) { line.send(id, { t: 'full' }); return; }
        room.people.push(p = { id: id, off: 0 });
        while (here().length + 1 + room.bots.length > H.MOST && room.bots.length) room.bots.pop();
      }
      p.on = true; p.gone = false; p.name = clean(m.name); p.look = freeLook(m.look, p);
      tell(); return;
    }
    if (!p) return;
    if (m.t === 'bye') { p.on = false; p.gone = true; if (!room.match) room.people.splice(room.people.indexOf(p), 1); tell(); return; }
    if (m.t === 'look') { p.look = freeLook(m.look, p); tell(); return; }
    if (m.t === 'score' && s && !s.place && m.n === room.match.n && isFinite(m.s) && m.s >= 0) {
      if (m.s > s.score) { s.score = Number(m.s); s.at = Math.max(0, Number(m.at) || 0); }
      if (m.end) ended[id] = m.n;
    }
  }
  function toAll(m) { if (line && line.pids) line.pids().forEach(function (id) { line.send(id, m); }); }
  // Everything, to everyone, and on this phone.
  function tell() { if (!room) return; toAll({ t: 'room', room: room, left: Math.max(0, endAt - now()) }); draw(); }
  function phase(p, secs) { room.match.phase = p; endAt = now() + secs * 1000; }
  function begin() {
    var who = here().slice(0, H.MOST), bots = room.bots.slice(0, H.MOST - who.length);
    if (who.length + bots.length < H.LEAST) return;
    room.people = room.people.filter(function (p) { return p.on; }); ended = {};
    room.match = H.start(code(12), String(Math.random()).slice(2, 12), room.one, who.concat(bots));
    endAt = now() + H.TIMES.ready * 1000;
    tell();
  }
  function marks() { room.match.seats.forEach(function (s) { if (s.bot || s.place) return; var p = person(s.id); s.left = !p || !!p.gone || (!p.on && now() - p.off > AWAY); }); }
  function tick() {
    var t = now(), slept = t - ticked > 6000, m = room && room.match;
    ticked = t;
    if (!room || !hosting() || trying) return;
    // This phone was asleep: the others have gone on without it.
    if (slept && m && m.phase !== 'over' && room.people.some(function (p) { return p.id !== me && !p.gone; })) { var g = room.gen; drop(); trying = true; find([g + 1, g + 2], 5000).then(function (ok) { trying = false; if (!ok && room) open(g + 3); }); return; }
    if (!m || m.phase === 'over') return;
    if (m.phase === 'play') H.bots(m, m.secs - (endAt - t) / 1000);
    if (m.phase === 'play' && t - sentAt > 900) { sentAt = t; toAll({ t: 's', n: m.n, d: H.alive(m).map(function (s) { return [s.id, s.score, s.at]; }) }); chips(); }
    var all = m.phase === 'count' && H.alive(m).every(function (s) { var p = person(s.id); return s.bot || ended[s.id] === m.n || !p || p.gone; });
    if ((t < endAt && !all) || t < grace) return;
    if (m.phase === 'ready') phase('play', m.secs);
    else if (m.phase === 'play') { H.bots(m, m.secs); phase('count', H.TIMES.count); }
    else if (m.phase === 'count') { marks(); H.settle(m); H.rush(m); endAt = t + H.TIMES.out * 1000; }
    else { H.next(m); endAt = t + H.TIMES.ready * 1000; }
    tell();
  }

  // ----- everyone else -----
  function drop() { turn++; if (line) { var l = line; line = null; setTimeout(function () { l.close(); }, 200); } }
  // One try to get into the room at one address. Resolves with true when the host has answered.
  function join(where, gen, ms) {
    return new Promise(function (done) {
      drop();
      var mine = turn, inside = false, over = function (ok) { clearTimeout(timer); if (!ok && mine === turn) drop(); done(ok); }, timer = setTimeout(function () { over(false); }, ms);
      line = root.Net.join(where + '-' + gen, {
        hello: hello,
        lost: function () { if (mine !== turn) return; if (inside) lost(false); },
        error: function () { if (mine === turn && !inside) over(false); },
        message: function (m) {
          if (mine !== turn) return;
          if (m.t === 'full') { over(false); leave('The game is full.'); return; }
          if (m.t === 'bye') { lost(true); return; }
          if (m.t === 'room') {
            var fresh = !room || !room.match || !m.room.match || room.match.n !== m.room.match.n || room.match.phase !== m.room.match.phase;
            room = m.room; if (fresh || !inside) endAt = now() + m.left;
            var p = person(me); if (p) look = p.look;
            if (!inside) { inside = true; wake(); over(true); push(true); }
            draw();
          }
          if (m.t === 's' && room && room.match && room.match.n === m.n) { m.d.forEach(function (d) { var s = seat(d[0]); if (s) { s.score = d[1]; s.at = d[2]; } }); chips(); }
        }
      });
    });
  }
  // Goes through the addresses until one answers.
  function find(gens, ms, where) {
    var until = now() + ms, i = 0, code = where || room.code, mine;
    return (function more() {
      return join(code, gens[i++ % gens.length], 4000).then(function (ok) {
        if (ok) return true;
        mine = turn;
        if (now() > until) return false;
        return new Promise(function (r) { setTimeout(r, 250); }).then(function () { return mine === turn ? more() : false; });
      });
    })();
  }
  // The host is gone. bye: it said so. The first in the list takes over, the next one if that does not happen, and so on.
  function lost(bye) {
    var g = room.gen, was = room.host, list = room.people.filter(function (p) { return p.on && p.id !== was; }).map(function (p) { return p.id; }), k = list.indexOf(me);
    if (k < 0) k = list.length;
    drop(); toast('📡 …'); trying = true;
    var after = function () {
      if (!room) return;
      var mine = turn;
      (k ? find([g + 1], k * 3500) : Promise.resolve(false)).then(function (ok) { trying = false; if (!ok && room && (turn === mine || k)) take(g + 1, was, bye); });
    };
    if (bye) after(); else find([g], 1).then(function (ok) { if (ok) trying = false; else after(); });
  }
  function take(gen, was, bye) {
    var t = now();
    room.people.forEach(function (p) { if (p.id === me) { p.on = true; return; } p.on = false; p.off = t; if (p.id === was && bye) p.gone = true; });
    if (!room.match) room.people = room.people.filter(function (p) { return !p.gone; });
    ended = {}; grace = t + 5000; ticked = t;
    open(gen); draw();
  }

  function leave(text) {
    if (room) { if (hosting()) toAll({ t: 'bye' }); else if (line) line.send({ t: 'bye' }); }
    stopFrame(); drop(); room = null; shown = ''; trying = false; inRoom('');
    if (awake) { awake.release().catch(function () {}); awake = null; }
    root.history.replaceState(null, '', root.location.pathname + root.location.search);
    home(text);
  }

  // ---------- playing a round ----------
  var frame = null, mine = { n: 0, score: 0, at: 0, sent: -1 }, over = 0;
  function stopFrame() { if (frame) { frame.remove(); frame = null; } }
  function loadFrame() {
    var m = room.match, f = m.game, key = m.id + 'r' + m.n;
    if (frame && frame.key === key) return;
    stopFrame();
    mine = { n: m.n, score: 0, at: 0, sent: -1 };
    frame = el('iframe', '', null, { title: H.game(f)[1], allow: 'autoplay; vibrate' });
    frame.key = key;
    var src = f + '/?hill=' + key, my = frame;
    frame.addEventListener('load', function () {
      var w = my.contentWindow;
      // Went somewhere else (a link out of the game): back again.
      try { if (w.location.pathname.indexOf('/' + f + '/') < 0) { my.src = src; return; } } catch (e) { my.src = src; return; }
      // A finished round of the game counts too, and the player may start another.
      w.document.addEventListener('vb-round', function (e) { var s = Number(e.detail && e.detail.score); if (my === frame) got(s); });
    });
    frame.src = src;
    $('box').insertBefore(frame, $('cover'));
  }
  // The round begins: the game's own start button is pressed for everyone, so nobody is late or in another mode.
  function press() {
    var my = frame, tries = 0;
    (function again() {
      if (my !== frame || !room || room.match.phase !== 'play') return;
      var b = null, w = my.contentWindow;
      try { b = w.document.readyState === 'complete' && w.location.pathname !== 'blank' && w.document.querySelector(H.button(room.match.game)); } catch (e) { /* still loading */ }
      if (b) { b.click(); try { my.focus(); w.focus(); } catch (e) { /* fine */ } } else if (tries++ < 100) setTimeout(again, 150);
    })();
  }
  // The score as it is right now, kept when it is the best so far in the round.
  function got(s) { if (!(s > mine.score) || !isFinite(s) || room.match.phase !== 'play') return; mine.score = Math.floor(s); mine.at = Math.round((now() - startAt) / 100) / 10; }
  function look1() { if (!frame) return; var s = null; try { s = frame.contentWindow.RoundNow && frame.contentWindow.RoundNow(); } catch (e) { /* still loading */ } if (s != null) got(Number(s)); }
  function push(force, end) {
    var m = room && room.match, s = seat(me);
    if (!m || !s || s.place || mine.n !== m.n || (!force && mine.sent === mine.score)) return;
    mine.sent = mine.score; if (end && mine.score) got1[m.game] = mine.score;
    if (hosting()) { if (mine.score > s.score) { s.score = mine.score; s.at = mine.at; } if (end) ended[me] = m.n; } else if (line) line.send({ t: 'score', n: m.n, s: mine.score, at: mine.at, end: end ? 1 : 0 });
  }
  var beeped = 0;
  function beat() {
    var m = room && room.match, left = Math.max(0, (endAt - now()) / 1000), s = Math.ceil(left);
    if (!m) return;
    if (m.phase !== 'play') $('clock').textContent = '';
    if (m.phase === 'play' || m.phase === 'ready') {
      $('clock').textContent = m.phase === 'play' ? Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60 : '';
      $('clock').classList.toggle('hurry', s <= 10 && m.phase === 'play');
      var c = doc.querySelector('.huge'); if (c) c.textContent = s;
      if (s !== beeped && s > 0 && (m.phase === 'ready' ? s <= 3 : s <= 5)) sound('tick');
      beeped = s;
    }
    var bell = $('bell'), show = m.phase === 'play' && !!frame && s <= 5 && s > 0;
    bell.hidden = !show; if (show) bell.textContent = s;
    if (m.phase === 'play' && frame) {
      look1();
      if (left <= 0) { if (over !== m.n) { over = m.n; push(true, true); sound('bell'); stopFrame(); cover(note1('Time is up!', points(mine.score))); } } else if (now() - (mine.told || 0) > 900) { mine.told = now(); push(); }
    }
  }
  function note1(big, small) { return [el('p', 'big3', big), small != null ? el('p', 'huge', small) : null]; }

  // ---------- what the player sees ----------
  var shown = '';
  function cover(list) { var c = $('cover'); c.textContent = ''; c.hidden = !list; if (list) c.appendChild(el('div', '', list)); c.scrollTop = 0; }
  function chips() {
    var m = room && room.match, box = $('chips');
    if (!m || $('play').hidden) return;
    var list = H.order(m), s = seat(me);
    if (hosting() && s && mine.n === m.n) { s.score = Math.max(s.score, mine.score); }
    box.textContent = '';
    if (m.phase === 'play' || m.phase === 'count') list.forEach(function (x, i) { var c = el('span', 'chip' + (x.id === me ? ' you' : '') + (i === list.length - 1 ? ' low' : ''), face(x)); box.appendChild(c); });
    var live = doc.querySelector('.live');
    if (live) { live.textContent = ''; list.forEach(function (x) { live.appendChild(el('li', x.id === me ? 'you' : '', [face(x), el('span', '', x.name), points(x.score)])); }); }
  }
  function draw() {
    if (!room) return;
    var m = room.match, playing = !!m && m.phase !== 'over', s = seat(me), inIt = !!s && !s.place;
    if (hosting() || line) { var hash = '#hill=' + room.code; if (root.location.hash !== hash && !offline) root.history.replaceState(null, '', root.location.pathname + root.location.search + hash); }
    inRoom(room.code + ' ' + (hosting() && here().length < 2 ? 'alone' : room.gen));
    if (s && s.place) finished(m, s); else if (s && m.n === 1) started(m);
    $('play').hidden = !playing; $('main').hidden = $('head').hidden = playing;
    if (!m) { stopFrame(); lobby(); return; }
    var key = m.id + m.n + m.phase + (m.phase === 'over' ? room.host + here().length : '');
    if (key === shown) { chips(); return; }
    shown = key;
    if (m.phase === 'over') { stopFrame(); ending(); return; }
    var g = H.game(m.game), left = H.alive(m).length;
    if (m.phase === 'ready') {
      stopFrame(); if (inIt) loadFrame();
      cover([el('p', 'say', 'Round ' + m.n + ' · ' + left + ' left on the hill'), thumb(m.game), el('h2', '', g[1]), el('p', 'huge', ''), el('p', 'say', inIt ? (left === 2 ? 'The final! The best score wins.' : 'Best score you can in ' + g[2] + ' seconds. The lowest goes out!') : 'You are watching.')]);
    } else if (m.phase === 'play') {
      if (inIt) { startAt = endAt - m.secs * 1000; loadFrame(); cover(null); sound('go'); press(); }
      else cover([el('p', 'say', 'Round ' + m.n + ' · ' + g[1]), el('ol', 'live')]);
    } else if (m.phase === 'count') {
      if (inIt && over !== m.n) { look1(); over = m.n; push(true, true); sound('bell'); }
      stopFrame(); cover(note1('Who goes out?'));
    } else if (m.phase === 'out') {
      stopFrame();
      var list = m.last.map(function (x) { var q = seat(x[0]); return { id: q.id, name: q.name, look: q.look, bot: q.bot, text: q.left ? 'Left' : points(x[1]), cls: q.out === m.n && q.place ? 'fall' : 'up' }; });
      var gone = list.filter(function (x) { return x.cls === 'fall'; }), mineOut = gone.some(function (x) { return x.id === me; }), i = list.map(function (x) { return x.id; }).indexOf(me);
      cover([el('p', 'big3', mineOut ? 'You are out!' : gone.map(function (x) { return x.name; }).join(' and ') + (gone.length > 1 ? ' are out!' : ' is out!')), hill(list, true),
        el('p', 'say', mineOut ? 'Number ' + s.place + ' of ' + m.seats.length + '. Stay and see who wins!' : i >= 0 && i === list.length - gone.length - 1 ? 'Phew! That was close.' : ' ')]);
      sound(mineOut ? 'out' : 'safe');
      if (mineOut && root.navigator.vibrate) root.navigator.vibrate(120);
    }
    chips(); beat();
  }

  function ending() {
    var m = room.match, list = H.results(m), win = list[0], s = seat(me), host = hosting();
    var pod = list.slice(0, 3).map(function (x, i) { return { id: x.id, name: x.name, look: x.look, bot: x.bot, text: ['1st', '2nd', '3rd'][i] }; });
    var box = $('main'); box.textContent = '';
    var again = function () { room.match = null; shown = ''; room.people = here(); tell(); };
    box.appendChild(el('section', 'panel stack', [
      el('h2', '', win.id === me ? '👑 You are King of the Hill!' : '👑 ' + win.name + ' is King of the Hill!'), hill(pod, true),
      s ? el('p', 'say', 'You came ' + ['first', 'second', 'third'][s.place - 1] || '') : null,
      host ? btn('Play again', 'go big', again) : el('p', 'say', 'Waiting for ' + clean((person(room.host) || {}).name) + ' to play again'),
      el('ol', 'rest', list.slice(3).map(function (x) { return el('li', x.id === me ? 'you' : '', [el('i', '', String(x.place)), face(x), x.id === me ? 'You' : x.name, el('small', '', 'Round ' + x.out)]); })),
      twice(btn('Leave'), 'Really leave?', function () { leave(); })
    ]));
    if (s && s.place > 3) box.querySelector('.say').textContent = 'You came number ' + s.place + ' of ' + m.seats.length + '.'; else if (s) box.querySelector('.say').textContent += '!';
    root.scrollTo(0, 0); sound(win.id === me ? 'win' : 'safe');
  }

  function lobby() {
    var host = hosting(), list = here(), all = list.length + room.bots.length, key = JSON.stringify(['lobby', room.people, room.bots, room.one, host, offline, !!line]);
    if (key === shown) return;
    shown = key;
    var box = $('main'), top = root.scrollY, one = room.one && H.game(room.one); box.textContent = '';
    var link = LINK + '#hill=' + room.code, qr = el('div', '', null, { id: 'qr', role: 'img', 'aria-label': 'QR code to join' });
    if (root.qrcode) { var q = root.qrcode(0, 'M'); q.addData(link); q.make(); qr.innerHTML = q.createSvgTag({ cellSize: 5, margin: 0, scalable: true }); }
    box.appendChild(el('section', 'panel', offline ? el('p', 'say', 'No connection, so nobody can join. You can still play against the computer.') : el('div', 'ticket', [qr, el('div', '', [el('div', 'code', room.code), btn('Invite friends', 'main', function () { share(link); })])])));
    box.appendChild(el('section', 'panel', [el('h3', '', all + ' of ' + H.MOST + ' players'), el('ul', 'people', list.map(function (p) {
      var you = p.id === me;
      return el('li', you ? 'you' : '', [face(p, you ? 'button' : 'span', you ? { type: 'button', 'aria-label': 'Change animal', title: 'Change animal', click: function () { look = H.LOOKS[(H.LOOKS.indexOf(look) + 1) % H.LOOKS.length]; if (host) { p.look = look = freeLook(look, p); tell(); } else line.send({ t: 'look', look: look }); try { root.localStorage.setItem('hill.look', look); } catch (e) { /* private mode */ } } } : {}), el('span', '', [p.name, you ? el('small', '', 'You') : null])]);
    }).concat(room.bots.map(function (b) {
      return el('li', '', [face(b), el('span', '', [b.name, el('small', '', H.LEVELS[b.bot])]), host ? el('button', 'x', '✕', { type: 'button', 'aria-label': 'Remove ' + b.name, click: function () { room.bots.splice(room.bots.indexOf(b), 1); tell(); } }) : null]);
    })).concat(all < H.LEAST ? el('li', 'free', (H.LEAST - all) + ' more needed') : [])),
      host && all < H.MOST ? el('div', 'add', [1, 2, 3].map(function (l) { var b = btn(null, 'l' + l, function () { addBot(l); tell(); }); b.setAttribute('aria-label', 'Add a computer player: ' + H.LEVELS[l]); b.appendChild(face({ bot: l })); b.appendChild(doc.createTextNode('+ ' + H.LEVELS[l])); return b; })) : null, offline ? null : prize(list.length)]));
    var what = [thumb(room.one), el('span', '', one ? [one[1] + ' every round'] : 'A new game every round')];
    box.appendChild(el('section', 'panel stack', [
      host ? el('button', 'pick', what.concat(el('span', 'btn', 'Change')), { type: 'button', click: chooseGame }) : el('div', 'pick', what),
      host ? btn('Start', 'go big', begin) : el('p', 'say', 'Waiting for ' + clean((person(room.host) || {}).name) + ' to start'),
      twice(btn('Leave'), 'Really leave?', function () { leave(); })
    ]));
    var go = box.querySelector('.btn.go'); if (go) go.disabled = all < H.LEAST;
    root.scrollTo(0, top);
  }
  // What can be won: points for the leaderboard need real players.
  function prize(real) {
    var more = H.REAL - real;
    return el('p', 'prize', more > 0 ? '🏆 ' + more + ' more real ' + (more === 1 ? 'player' : 'players') + ', and the top three can win leaderboard points' : '🏆 The top three can win 3, 2 and 1 leaderboard points');
  }
  function addBot(level) {
    var used = room.bots.map(function (b) { return b.name; }), name = H.BOTS.filter(function (n) { return used.indexOf(n) < 0; });
    if (here().length + room.bots.length >= H.MOST) return;
    name = name[Math.floor(Math.random() * name.length)];
    room.bots.push({ id: 'b-' + name, name: name, bot: level });
  }
  function chooseGame() {
    var d = $('dlg'), tile = function (f, title) { return el('button', 'tile', [thumb(f), title], { type: 'button', 'aria-pressed': String(room.one === f), click: function () { room.one = f; d.close(); tell(); } }); };
    d.textContent = '';
    d.appendChild(el('div', 'dlg-head', [el('h2', '', 'Which game?', { id: 'dlgTitle' }), el('button', 'round', '✕', { type: 'button', 'aria-label': 'Close', click: function () { d.close(); } })]));
    d.appendChild(el('div', 'tiles', [tile('', 'A new one every round')].concat(H.GAMES.slice().sort(function (a, b) { return a[1].localeCompare(b[1]); }).map(function (g) { return tile(g[0], g[1]); }))));
    d.showModal();
  }
  function share(link) {
    var text = 'Join me in King of the Hill! One goes out every round.', copy = function () { return root.navigator.clipboard.writeText(link).then(function () { toast('Link copied. Send it to your friends!'); }); };
    Promise.resolve().then(function () { return root.navigator.share && root.matchMedia('(pointer: coarse)').matches ? root.navigator.share({ title: 'King of the Hill', text: text, url: link }) : copy(); })
      .catch(function (e) { if (e && e.name === 'AbortError') return; return Promise.resolve().then(copy).catch(function () { root.prompt('Send this link:', link); }); });
  }

  // The first page, or the way in for someone with a link (asked: its code).
  function home(error, asked, back) {
    var st = read('mb.hill') || {}, box = $('main'), given = M.isGiven(M.nameMe()), name = el('input', '', null, { maxlength: 14, placeholder: myName(), autocomplete: 'nickname' }), into = el('input', '', null, { maxlength: 5, placeholder: 'Code', 'aria-label': 'Code of a game', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
    if (!given) name.value = myName();
    var save = function () { var v = L.rules.cleanName(name.value); if (v && !L.rules.isRude(name.value)) try { root.localStorage.setItem('lb.name', v); } catch (e) { /* private mode */ } };
    var enter = function (c) {
      save(); box.textContent = ''; box.appendChild(el('p', 'panel say', 'Looking for the game…', { role: 'status' }));
      lib(function () { room = null; find(back == null ? [0, 1, 2, 3, 4, 5] : [back, back + 1, back + 2, back + 3], 12000, c).then(function (ok) { if (!ok && !room) home('There is no game with that code right now.'); }); }, function () { home('You need internet to join a game.'); });
    };
    $('play').hidden = true; $('main').hidden = $('head').hidden = false; box.textContent = '';
    var pic = hill([{ look: '🦁', name: '' }, { look: '🦊', name: '' }, { look: '🐼', name: '' }, { bot: 1, name: '' }, { look: '🐸', name: '' }, { bot: 3, name: '' }], true);
    [].forEach.call(pic.querySelectorAll('b'), function (b) { b.remove(); });
    var medals = [['👑', st.first], ['🥈', st.second], ['🥉', st.third]].filter(function (x) { return x[1]; }).map(function (x) { return x[0] + ' ' + x[1]; }).join('   ');
    box.appendChild(el('section', 'panel stack', [pic, el('p', 'say', '4 to 10 players, one game at a time. The lowest score goes out every round, until one is left.'), el('p', 'prize', '🏆 The top three win 3, 2 and 1 leaderboard points, with at least ' + H.REAL + ' real players'), medals ? el('p', 'say', medals) : null,
      error ? el('p', 'error', error, { role: 'alert' }) : null, el('label', '', ['Your name', name]),
      asked ? btn('Join the game', 'go big', function () { enter(asked); }) : btn('New game', 'go big', function () { save(); create(); }),
      asked ? null : el('form', 'codein', [into, el('button', 'btn', 'Join', { type: 'submit' })], { submit: function (e) { e.preventDefault(); var c = into.value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 5) enter(c); else into.focus(); } })]));
    if (back != null) enter(asked);
  }

  // ---------- what a match gives ----------
  // As soon as my place is known: counted for the badges, and told to the mailbox.
  function finished(m, s) {
    var st = read('mb.hill') || {};
    if (st.last === m.id) { if (m.phase === 'over') witness(m, s); return; }
    write('mb.hill', H.note(st, m, me));
    if (M.live()) M.finished(true);
    var w = (read(WAIT) || []).concat({ match: m.id, place: s.place, of: m.seats.length, real: H.real(m), got: got1, seat: me, told: podium(m), at: Date.now() }).slice(-20);
    if (m.phase === 'over') saw = m.id;
    got1 = {}; write(WAIT, w); report(); badges();
  }
  // Who is on the podium, as far as it is known: the mailbox gives points for a place that another phone has seen too.
  function podium(m) { var o = {}; m.seats.forEach(function (x) { if (x.place && x.place <= 3) o[x.place] = x.id; }); return o; }
  // I was out before the end, and now everybody's place is known.
  var saw = '', begun = '';
  function witness(m, s) {
    if (saw === m.id || H.real(m) < H.REAL) return;
    saw = m.id;
    var w = read(WAIT) || [], mine = w.filter(function (x) { return x.match === m.id; })[0];
    if (!mine) w.push(mine = { match: m.id, place: s.place, of: m.seats.length, real: H.real(m), got: {}, seat: me, at: Date.now() });
    mine.told = podium(m); delete asked[m.id];
    write(WAIT, w.slice(-20)); report();
  }
  // A match begins: whoever closes the page before the end has still been in it.
  function started(m) {
    if (begun === m.id || H.real(m) < H.REAL || !M.live()) return;
    begun = m.id;
    M.hill({ match: m.id, of: m.seats.length, real: H.real(m), seat: me, start: 1 }).catch(function () { /* an older mailbox, or no internet: told at the end */ });
  }
  var got1 = {}, reporting = false, asked = {};
  function report() {
    var w = (read(WAIT) || []).filter(function (x) { return Date.now() - x.at < KEEP; });
    write(WAIT, w);
    // The place on the podium counts when enough of the others have told theirs, so it is asked about again:
    // often in the first minutes, then once each time the page opens.
    w = w.filter(function (x) { return Date.now() - x.at < 5 * 60e3 || !asked[x.match]; });
    if (reporting || !w.length || !M.live()) return;
    reporting = true;
    (function one(i) {
      var x = w[i]; asked[x.match] = 1;
      var more = function () { if (i + 1 < w.length) one(i + 1); else reporting = false; }, away = function () { write(WAIT, (read(WAIT) || []).filter(function (y) { return y.match !== x.match || JSON.stringify(y.told) !== JSON.stringify(x.told); })); };
      M.hill(x).then(function (r) { if (r.points > 0) M.showPoint(r.points, '👑'); if (r.held) toast('Your podium points will be checked by hand first.'); if (r.done) away(); more(); },
        function (e) { if (e && e.status === 400) away(); if (e && e.status === 404) reporting = false; else more(); }); // 404: an older mailbox
    })(0);
  }
  setInterval(report, 25000);
  // Points for new badges, as in the games (shared/awards.js).
  var awards = false;
  function badges() {
    if (root.Awards) { root.Awards.sync(); return; }
    if (awards) return;
    awards = true;
    var list = ['badgebook.js', 'trophies.js', 'awards.js'];
    (function more() { var f = list.shift(); if (!f) { root.Awards.sync(); return; } var s = el('script', '', null, { src: 'shared/' + f }); s.onload = more; doc.body.appendChild(s); })();
  }

  var quit = $('quit'), sure = 0;
  quit.addEventListener('click', function () { if (Date.now() - sure < 3500) { leave(); return; } sure = Date.now(); toast('Tap ✕ again to leave the game.'); });
  setInterval(function () { tick(); beat(); }, 200);
  root.addEventListener('pagehide', function () { if (room) { if (hosting()) toAll({ t: 'bye' }); else if (line) line.send({ t: 'bye' }); } });
  root.addEventListener('pageshow', function (e) { if (e.persisted) root.location.reload(); });
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden && room) wake(); });
  function fromLink() { var m = /^#hill=([A-Za-z]{5})$/.exec(root.location.hash); return m ? m[1].toUpperCase() : ''; }
  root.addEventListener('hashchange', function () { var c = fromLink(); if (c && (!room || room.code !== c)) { if (room) leave(); home('', c); } });
  var was = fromLink(), before = inRoom().split(' ');
  if (was && before[0] === was && before[1] === 'alone') { was = ''; root.history.replaceState(null, '', root.location.pathname + root.location.search); }
  home('', was, before[0] === was && was ? Number(before[1]) : null); report(); badges();
  root.__hill = { room: function () { return room; }, mine: function () { return mine; }, left: function () { return endAt - now(); }, skip: function (s) { endAt = now() + (s || 0) * 1000; }, me: me };
})(window);
