/*
 * Squeaky Peek Party: everyone plays on their own phone. One phone starts the
 * party (it hosts and plays too), the others join with a 4-letter code or QR.
 *
 *  prep   everyone adds 1-3 photos from their phone + a question and answer each
 *         (the host up to 10, and can prepare them ahead of time: store.js)
 *  peek   one photo per round: everyone but its owner wipes a dirty window on
 *         their own phone to peek at it, then types (or taps) an answer
 *  judge  the owner marks typed answers right / close / wrong
 *  reveal clean photo, the answer, points
 *  end    podium + awards
 *
 * The host phone keeps the game state. Photos travel phone -> host -> phones over
 * WebRTC (see net.js). Guests' photos are only kept in memory; the host's own
 * prepared photos also sit in the host phone's IndexedDB until played.
 * Every phone draws its own screens in its own language (i18n.js).
 */
(function (root) {
  'use strict';
  var R = root.PhotoParty, SP = root.SP, PH = root.PPhoto, I18N = root.PPi18n, T = I18N.t, STORE = root.PPStore;
  var $ = function (id) { return document.getElementById(id); };
  var SECTIONS = ['home', 'join', 'prep', 'edit', 'msg', 'peek', 'own', 'judge', 'wait', 'reveal', 'end'];
  var COLORS = ['#ff4fa3', '#3b6fd6', '#2e9e57', '#f39c12', '#8e44ad', '#17a3a0', '#d63a2f', '#6d4c33'];
  var VERDICT = { right: '✅', close: '🤏', wrong: '❌' };
  var SITE = 'https://kallejandersson.github.io/peekparty/';

  function audio() { return root.SPAudio || { pop: function () {}, right: function () {}, wrong: function () {}, coin: function () {}, hello: function () {}, climb: function () {}, unlock: function () {} }; }
  function show(id) { SECTIONS.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); }); P.screen = id; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var toastTimer;
  function toast(text, ms) {
    var t = $('ptoast'); t.textContent = text; t.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.add('hidden'); }, ms || 1800);
  }
  function pct(x) { return Math.round(100 * x) + '%'; }
  function partyDef() { return { name: 'Party', windows: 1, party: true, wave: 9999, strokes: R.STROKES, diff: 1, mud: 0.2, night: false }; }

  // ======================================================================= host

  var H = null, net = null, LOCAL = { local: true, pid: '' };

  function fresh(code) {
    return { phase: 'prep', code: code, players: {}, joinOrder: [], photos: {}, order: [], round: -1, cur: null,
      answers: {}, progress: {}, guessers: [], auto: {}, verdicts: null, result: null, final: null };
  }
  function plist() { return H.joinOrder.map(function (pid) { return H.players[pid]; }); }
  function online() { return plist().filter(function (p) { return p.online; }); }
  function photosOf(pid) { return Object.keys(H.photos).filter(function (id) { return H.photos[id].owner === pid; }); }

  function hostSend(pid, msg) {
    var p = H.players[pid];
    if (!p || !p.online) return;
    if (p.local) { var copy = JSON.parse(JSON.stringify(msg)); setTimeout(function () { phoneMessage(copy); }, 0); }
    else if (net) net.send(p.conn, msg);
  }
  function broadcast() {
    var st = publicState();
    plist().forEach(function (p) { hostSend(p.pid, st); });
  }

  function publicState() {
    var c = H.cur, showAns = H.phase === 'judge' || H.phase === 'reveal';
    var st = {
      t: 'state', phase: H.phase, round: H.round, rounds: H.order.length,
      players: plist().map(function (p) {
        return { pid: p.pid, name: p.name, color: p.color, online: p.online, photos: photosOf(p.pid).length,
          total: p.guess + p.owner, guess: p.guess, owner: p.owner };
      }),
      final: H.final
    };
    if (c && H.phase !== 'prep' && H.phase !== 'end') {
      st.owner = c.owner; st.ownerName = H.players[c.owner] ? H.players[c.owner].name : '';
      st.photoId = c.id; st.q = c.q; st.qk = c.qk; st.choices = c.choices; st.seed = c.seed;
      st.startIn = Math.max(0, (c.startAt - Date.now()) / 1000);
      st.left = Math.max(0, (c.deadline - Date.now()) / 1000);
      st.guessers = H.guessers.slice();
      st.answered = Object.keys(H.answers);
      st.progress = H.progress;
      if (showAns) st.list = H.guessers.filter(function (pid) { return H.answers[pid]; }).map(function (pid) { return { pid: pid, text: H.answers[pid].text, dirt: H.answers[pid].dirt }; });
      if (H.phase === 'judge') st.auto = H.auto;
      if (H.phase === 'reveal') { st.answer = H.photos[c.id].a; st.verdicts = H.verdicts; st.result = H.result; }
    }
    return st;
  }

  function sendImage(pid) {
    if (!H.cur || !H.photos[H.cur.id] || pid === H.cur.owner) return;
    hostSend(pid, { t: 'img', id: H.cur.id, img: H.photos[H.cur.id].img });
  }

  function onMessage(conn, m) {
    if (m.t === 'hello') {
      var pid = String(m.pid || '').slice(0, 24), name = R.cleanName(m.name) || 'Player';
      if (!pid) return;
      var p = H.players[pid];
      if (!p) {
        if (H.joinOrder.length >= R.MAX_PLAYERS) { if (net && !conn.local) net.send(conn, { t: 'full' }); return; }
        p = H.players[pid] = { pid: pid, name: name, color: COLORS[H.joinOrder.length % COLORS.length], guess: 0, owner: 0, rights: 0, closes: 0, dirtSum: 0 };
        H.joinOrder.push(pid);
        if (!conn.local) audio().pop();
      }
      p.name = name; p.online = true; p.local = !!conn.local; p.conn = conn; conn.pid = pid;
      hostSend(pid, { t: 'welcome', pid: pid, code: H.code });
      if (H.phase !== 'prep' && H.phase !== 'end') sendImage(pid);
      broadcast();
      return;
    }
    var me = H.players[conn.pid];
    if (!me) return;
    var c = H.cur, now = Date.now();
    if (m.t === 'photo' && H.phase === 'prep') {
      var ph = R.cleanPhoto(m);
      if (!ph || !ph.id) return;
      if (!H.photos[ph.id] && photosOf(me.pid).length >= (me.local ? R.HOST_PHOTOS : R.MAX_PHOTOS)) return;
      if (H.photos[ph.id] && H.photos[ph.id].owner !== me.pid) return;
      ph.owner = me.pid;
      H.photos[ph.id] = ph;
      broadcast();
    } else if (m.t === 'unphoto' && H.phase === 'prep') {
      var id = String(m.id || '');
      if (H.photos[id] && H.photos[id].owner === me.pid) { delete H.photos[id]; broadcast(); }
    } else if (m.t === 'prog' && H.phase === 'peek' && H.guessers.indexOf(me.pid) >= 0 && !H.answers[me.pid]) {
      H.progress[me.pid] = Math.max(0, Math.min(1, +m.dirt || 0));
      broadcast();
    } else if (m.t === 'ans' && H.phase === 'peek' && now >= c.startAt - 500 && H.guessers.indexOf(me.pid) >= 0 && !H.answers[me.pid]) {
      var text = c.choices ? c.choices[+m.choice] : R.cleanText(m.text, 50);
      if (!text) return;
      var dirt = Math.max(0, Math.min(1, +m.dirt || 0));
      H.answers[me.pid] = { text: text, dirt: dirt, secs: Math.round((now - c.startAt) / 100) / 10 };
      H.progress[me.pid] = dirt;
      broadcast(); checkOver();
    } else if (m.t === 'judge' && H.phase === 'judge' && me.pid === c.owner) {
      var v = {};
      Object.keys(H.answers).forEach(function (pid) {
        var x = m.verdicts && m.verdicts[pid];
        v[pid] = x === 'right' || x === 'close' ? x : 'wrong';
      });
      reveal(v);
    } else if (m.t === 'next' && conn.local && H.phase === 'reveal') nextRound();
    else if (m.t === 'skipJudge' && conn.local && H.phase === 'judge') reveal(H.auto);
    else if (m.t === 'start' && conn.local && H.phase === 'prep') startGame();
    else if (m.t === 'again' && conn.local && H.phase === 'end') backToPrep();
  }
  function onClosed(conn) {
    var p = H.players[conn.pid];
    if (p && p.conn === conn) {
      p.online = false;
      broadcast();
      if (H.phase === 'peek') checkOver();
      if (H.phase === 'judge' && p.pid === H.cur.owner) reveal(H.auto);
    }
  }

  function canStart() { return online().length >= 2 && Object.keys(H.photos).some(function (id) { return (H.players[H.photos[id].owner] || {}).online; }); }

  function startGame() {
    if (!canStart()) return;
    var by = {};
    online().forEach(function (p) { by[p.pid] = photosOf(p.pid); });
    plist().forEach(function (p) { p.guess = 0; p.owner = 0; p.rights = 0; p.closes = 0; p.dirtSum = 0; });
    H.order = R.roundOrder(by, (Math.random() * 1e9) | 0);
    H.round = -1; H.final = null;
    nextRound();
  }
  function nextRound() {
    H.round++;
    while (H.round < H.order.length && !((H.players[H.order[H.round].owner] || {}).online && H.photos[H.order[H.round].id])) H.round++;
    if (H.round >= H.order.length || online().length < 2) { endGame(); return; }
    var o = H.order[H.round], ph = H.photos[o.id], seed = ((Math.random() * 2147483646) | 0) + 1;
    H.cur = { owner: o.owner, id: o.id, q: ph.q, qk: ph.qk || '', choices: R.choicesFor(ph, seed), seed: seed,
      startAt: Date.now() + R.COUNTDOWN * 1000 + 600, deadline: 0 };
    H.cur.deadline = H.cur.startAt + R.LIMIT * 1000;
    H.phase = 'peek';
    H.answers = {}; H.progress = {}; H.verdicts = null; H.result = null; H.auto = {};
    H.guessers = online().map(function (p) { return p.pid; }).filter(function (pid) { return pid !== o.owner; });
    H.guessers.forEach(sendImage);
    broadcast();
  }
  function checkOver() {
    if (H.phase !== 'peek') return;
    var waiting = H.guessers.filter(function (pid) { return !H.answers[pid] && H.players[pid].online; });
    if (!waiting.length || Date.now() > H.cur.deadline + 400) toJudge();
  }
  function toJudge() {
    var ph = H.photos[H.cur.id];
    H.auto = {};
    Object.keys(H.answers).forEach(function (pid) {
      H.auto[pid] = H.cur.choices ? (H.answers[pid].text === ph.a ? 'right' : 'wrong') : R.autoJudge(ph.a, H.answers[pid].text);
    });
    if (H.cur.choices || !Object.keys(H.answers).length || !H.players[H.cur.owner].online) { reveal(H.auto); return; }
    H.phase = 'judge';
    broadcast();
  }
  function reveal(verdicts) {
    if (H.phase !== 'peek' && H.phase !== 'judge') return;
    H.phase = 'reveal';
    H.verdicts = verdicts;
    var r = R.scoreRound({ guessers: H.guessers, answers: H.answers, verdicts: verdicts });
    Object.keys(r.pts).forEach(function (pid) { H.players[pid].guess += r.pts[pid]; });
    r.right.forEach(function (pid) { H.players[pid].rights++; H.players[pid].dirtSum += H.answers[pid].dirt; });
    r.close.forEach(function (pid) { H.players[pid].closes++; });
    H.players[H.cur.owner].owner += r.owner;
    H.result = r;
    broadcast();
  }
  function endGame() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    H.phase = 'end'; H.cur = null;
    H.final = R.standings(plist().map(function (p) {
      return { pid: p.pid, name: p.name, color: p.color, guess: p.guess, owner: p.owner, rights: p.rights, closes: p.closes, dirtSum: p.dirtSum };
    }));
    broadcast();
  }
  function backToPrep() {
    H.phase = 'prep'; H.photos = {}; H.order = []; H.round = -1; H.cur = null; H.final = null;
    plist().forEach(function (p) { p.guess = 0; p.owner = 0; p.rights = 0; p.closes = 0; p.dirtSum = 0; });
    broadcast();
  }

  function joinUrl(code) {
    var base = location.origin + location.pathname;
    var extra = /[?&]peer=[^&]+/.exec(location.search);
    return base + '?room=' + code + (extra ? '&' + extra[0].slice(1) : '');
  }
  function openRoom(code, tries, name) {
    H = fresh(code);
    $('roomCode').textContent = code;
    var url = joinUrl(code);
    $('roomUrl').textContent = url.replace(/^https?:\/\//, '').replace(/\?.*$/, '');
    var box = $('roomQr'); box.innerHTML = '';
    if (root.qrcode) { var q = root.qrcode(0, 'M'); q.addData(url); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
    LOCAL.pid = P.pid;
    onMessage(LOCAL, { t: 'hello', pid: P.pid, name: name });
    net = root.Net.host(code, {
      ready: function () { net.ready = true; renderPrep(); },
      message: onMessage,
      closed: onClosed,
      error: function (type) {
        if (type === 'unavailable-id' && tries < 5) { net.close(); openRoom(R.roomCode(), tries + 1, name); return; }
        if (/network|server-error|socket/.test(type)) { P.noNet = true; $('roomStatus').textContent = T('prep.noNet'); }
      }
    });
    setInterval(function () { if (H && H.phase === 'peek') checkOver(); }, 250);
  }

  // ====================================================================== phone

  var P = { pid: '', name: '', isHost: false, conn: null, st: null, screen: 'home', imgs: {}, mine: [], nextId: 1,
    view: null, S: null, pic: null, picFor: '', startLocal: 0, endLocal: 0, setupFor: '', answered: false,
    judged: '', revealed: '', editing: null, verdicts: {}, prepOnly: false, noNet: false };

  function maxPhotos() { return P.isHost ? R.HOST_PHOTOS : R.MAX_PHOTOS; }
  function qText(q, qk) { return qk ? T('q.' + qk) : q; }
  // The host's photos are kept on the host phone, so a party can be prepared ahead.
  function keepMine() { if (P.isHost && STORE) STORE.save(P.mine); }

  function myPid() {
    var id = '';
    try { id = sessionStorage.getItem('ppp.pid') || ''; } catch (e) { /* private */ }
    if (!id) { id = 'p' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('ppp.pid', id); } catch (e) { /* private */ } }
    return id;
  }
  function toHost(msg) {
    if (P.prepOnly) return;                 // preparing ahead: no room yet
    if (P.isHost) { var copy = JSON.parse(JSON.stringify(msg)); setTimeout(function () { onMessage(LOCAL, copy); }, 0); }
    else if (P.conn) P.conn.send(msg);
  }
  function message(icon, title, text) {
    show('msg');
    $('msgIcon').textContent = icon; $('msgTitle').textContent = title; $('msgText').textContent = text || '';
  }
  function player(pid) {
    var out = null;
    if (P.st) P.st.players.forEach(function (p) { if (p.pid === pid) out = p; });
    return out;
  }
  function nameTag(pid, fallback) {
    var p = player(pid), b = el('b', 'pname', p ? p.name : (fallback || '?'));
    if (p) b.style.color = p.color;
    return b;
  }
  function imgFor(id) {
    if (P.imgs[id]) return P.imgs[id];
    for (var i = 0; i < P.mine.length; i++) if (P.mine[i].id === id) return P.mine[i].img;
    return '';
  }

  function phoneMessage(m) {
    if (m.t === 'full') { message('😅', T('msg.full'), T('msg.fullText', R.MAX_PLAYERS)); return; }
    if (m.t === 'welcome') {
      P.code = m.code;
      P.mine.forEach(function (ph) { toHost(photoMsg(ph)); });       // after a reconnect too
      return;
    }
    if (m.t === 'img') {
      if (/^data:image\/jpeg;base64,/.test(String(m.img || ''))) { P.imgs[String(m.id)] = m.img; if (P.st) render(); }
      return;
    }
    if (m.t !== 'state') return;
    var prev = P.st;
    P.st = m;
    if (m.phase === 'prep' && prev && prev.phase === 'end') { P.mine = []; P.imgs = {}; keepMine(); }   // play again: new photos (played ones leave the host's saved set)
    if (m.phase === 'prep' && prev && prev.phase !== 'prep') audio().hello();
    if (m.phase === 'end' && P.isHost && (!prev || prev.phase !== 'end') && STORE) STORE.clear();   // prepared photos are played now
    render();
  }

  function render() {
    var m = P.st;
    if (!m) return;
    if (m.phase === 'prep') { if (P.screen !== 'edit') renderPrep(); return; }
    P.editing = null;
    if (m.phase === 'peek') { if (m.owner === P.pid) renderOwn(); else if (m.guessers.indexOf(P.pid) >= 0) renderPeek(); else message('👀', T('msg.nextYours'), T('msg.nextText', m.ownerName)); return; }
    if (m.phase === 'judge') { if (m.owner === P.pid) renderJudge(); else renderWait(); return; }
    if (m.phase === 'reveal') { renderReveal(); return; }
    if (m.phase === 'end') renderEnd();
  }

  // ------------------------------------------------------------ prep

  function photoMsg(ph) { return { t: 'photo', id: ph.id, q: ph.q, qk: ph.qk || '', a: ph.a, wrong: ph.wrong, img: ph.img }; }

  function renderPrep() {
    show('prep');
    var st = P.st, pre = P.prepOnly;
    $('roomBox').classList.toggle('hidden', !P.isHost || pre);
    $('preBox').classList.toggle('hidden', !pre);
    $('playersBox').classList.toggle('hidden', pre);
    $('btnPreGo').classList.toggle('hidden', !pre);
    $('preBack').classList.toggle('hidden', !pre);
    $('preHint').textContent = T('prep.preHint', R.HOST_PHOTOS);
    if (P.isHost && net && !P.noNet) $('roomStatus').textContent = net.ready ? T('prep.friendsJoin') : T('prep.opening');
    var box = $('prepPlayers'); box.innerHTML = '';
    var players = st ? st.players : [];
    players.forEach(function (p) {
      var d = el('div', 'pchip' + (p.online ? '' : ' off'), p.name + ' ' + (p.photos ? '📸'.repeat(p.photos) : '…'));
      d.style.background = p.color;
      box.appendChild(d);
    });
    var list = $('myPhotos'); list.innerHTML = '';
    P.mine.forEach(function (ph) {
      var row = el('div', 'myphoto'), im = el('img'); im.src = ph.img; im.alt = '';
      row.appendChild(im);
      var t = el('div', 'mytext'); t.appendChild(el('b', '', qText(ph.q, ph.qk))); t.appendChild(el('span', '', '→ ' + ph.a + (ph.wrong.length ? '  👆' + ph.wrong.length : '')));
      row.appendChild(t);
      var ed = el('button', 'mini', '✏️'); ed.onclick = function () { openEditor(ph); };
      var del = el('button', 'mini', '🗑'); del.onclick = function () {
        P.mine = P.mine.filter(function (x) { return x !== ph; });
        keepMine();
        toHost({ t: 'unphoto', id: ph.id }); renderPrep();
      };
      row.appendChild(ed); row.appendChild(del);
      list.appendChild(row);
    });
    $('myCount').textContent = P.mine.length;
    $('myMax').textContent = maxPhotos();
    // Empty slots up to 3 make it plain that 1, 2 or 3 photos are all fine; the host can go on to 10 with the button.
    var slots = Math.min(3, maxPhotos()) - P.mine.length;
    for (var k = 0; k < slots; k++) {
      var slot = el('button', 'myslot' + (k === 0 ? ' next' : ''), '＋ ' + T('prep.slot', P.mine.length + k + 1) + (P.mine.length + k > 0 ? ' · ' + T('prep.optional') : ''));
      slot.onclick = function () { openEditor(null); };
      list.appendChild(slot);
    }
    $('photoHelp').textContent = maxPhotos() > 3 ? T('prep.howManyHost', maxPhotos()) : T('prep.howMany');
    $('btnAddPhoto').classList.toggle('hidden', slots > 0 || P.mine.length >= maxPhotos());
    $('btnAddPhoto').textContent = P.mine.length ? T('prep.addMore') : T('prep.add');
    if (pre) { $('btnStart').classList.add('hidden'); $('prepHint').textContent = P.mine.length ? '💾 ' + T('prep.saved') : ''; return; }
    var withPhotos = players.filter(function (p) { return p.online && p.photos; }).length, on = players.filter(function (p) { return p.online; }).length;
    var missing = players.filter(function (p) { return p.online && !p.photos; }).map(function (p) { return p.name; });
    $('btnStart').classList.toggle('hidden', !P.isHost);
    $('btnStart').disabled = !(on >= 2 && withPhotos >= 1);
    var hint = '';
    if (on < 2) hint = T('prep.waitFriends');
    else if (!P.mine.length) hint = T('prep.addOne');
    else if (missing.length) hint = T('prep.stillPicking', missing.join(', ')) + (P.isHost ? T('prep.startAnyway') : '');
    else hint = P.isHost ? T('prep.allSetHost') : T('prep.allSet');
    $('prepHint').textContent = hint;
  }

  // ------------------------------------------------------------ editor

  function tapPref() { try { return localStorage.getItem('pp.tap') === '1'; } catch (e) { return false; } }
  function openEditor(ph) {
    P.editing = ph ? { id: ph.id, img: ph.img, q: ph.q, qk: ph.qk || '', a: ph.a, wrong: ph.wrong.slice(), tap: ph.wrong.length > 0, old: ph } : null;
    if (!ph) { $('filePick').value = ''; $('filePick').multiple = true; $('filePick').click(); return; }
    fillEditor();
  }
  function fillEditor() {
    var e = P.editing;
    show('edit');
    $('editImg').src = e.img;
    $('inQ').value = qText(e.q, e.qk) || ''; $('inA').value = e.a || '';
    $('inW1').value = e.wrong[0] || ''; $('inW2').value = e.wrong[1] || ''; $('inW3').value = e.wrong[2] || '';
    $('editErr').textContent = '';
    setTap(e.tap);
    markChips();
  }
  // Tap answers: one switch; the choice is remembered for the next photo.
  function setTap(on) {
    if (P.editing) P.editing.tap = on;
    $('btnTap').setAttribute('aria-pressed', on ? 'true' : 'false');
    $('btnTap').classList.toggle('on', on);
    $('tapState').textContent = on ? T('edit.tapOn') : T('edit.tapOff');
    $('tapFields').classList.toggle('hidden', !on);
    $('inW1').placeholder = T('edit.w', 1); $('inW2').placeholder = T('edit.wOpt', 2); $('inW3').placeholder = T('edit.wOpt', 3);
  }
  function makeChips() {
    var box = $('qChips'); box.innerHTML = '';
    R.QUESTIONS.forEach(function (q) {
      var b = el('button', 'chip', q.icon + ' ' + T('q.' + q.key)); b.dataset.k = q.key;
      b.onclick = function () { if (P.editing) P.editing.qk = q.key; $('inQ').value = T('q.' + q.key); markChips(); };
      box.appendChild(b);
    });
  }
  function markChips() {
    var e = P.editing;
    if (e && e.qk && $('inQ').value !== T('q.' + e.qk)) e.qk = '';
    [].forEach.call($('qChips').children, function (b) { b.classList.toggle('on', !!e && b.dataset.k === e.qk); });
  }
  function onFile() {
    var files = [].slice.call($('filePick').files || []);
    if (!files.length) return;
    // Picked several at once: edit them one after the other (only as many as there are free spots).
    if (!P.editing && files.length > 1) {
      P.queue = files.slice(1, Math.max(1, maxPhotos() - P.mine.length));
      files = files.slice(0, 1);
    }
    loadFile(files[0]);
  }
  function nextQueued() {
    var f = P.queue && P.queue.shift();
    if (f && P.mine.length < maxPhotos()) { loadFile(f); return true; }
    P.queue = [];
    return false;
  }
  function loadFile(f) {
    toast(T('edit.getting'), 1200);
    PH.load(f).then(function (img) {
      if (P.st && P.st.phase !== 'prep') return;
      if (P.editing) { P.editing.img = img; $('editImg').src = img; return; }
      var q0 = R.QUESTIONS[0];
      P.editing = { id: P.pid + '-' + Date.now().toString(36) + (P.nextId++), img: img, q: q0.text, qk: q0.key, a: '', wrong: [], tap: tapPref(), old: null };
      fillEditor();
      setTimeout(function () { $('inA').focus(); }, 50);
    }).catch(function () { toast(T('edit.badFile'), 2500); if (!nextQueued()) renderPrep(); });
  }
  function saveEditor() {
    var e = P.editing;
    var q = R.cleanText($('inQ').value, 70), a = R.cleanText($('inA').value, 50);
    var w = e.tap ? [$('inW1').value, $('inW2').value, $('inW3').value].map(function (x) { return R.cleanText(x, 50); }).filter(Boolean) : [];
    if (!q) { $('editErr').textContent = T('edit.needQ'); return; }
    if (!a) { $('editErr').textContent = T('edit.needA'); $('inA').focus(); return; }
    if (e.tap && !w.length) { $('editErr').textContent = T('edit.needW'); $('inW1').focus(); return; }
    var ph = { id: e.id, img: e.img, q: q, qk: e.qk || '', a: a, wrong: w };
    var i = P.mine.indexOf(e.old);
    if (i >= 0) P.mine[i] = ph; else P.mine.push(ph);
    P.editing = null;
    keepMine();
    toHost(photoMsg(ph));
    audio().pop();
    renderPrep();
    nextQueued();
  }

  // ------------------------------------------------------------ peek (wipe + answer)

  function renderPeek() {
    var m = P.st;
    if (P.setupFor !== m.photoId + ':' + m.seed) {
      P.setupFor = m.photoId + ':' + m.seed;
      P.startLocal = Date.now() + m.startIn * 1000;
      P.endLocal = Date.now() + m.left * 1000;
      P.answered = false;
      P.S = SP.newRun(m.seed); SP.startStreet(P.S, partyDef());
      P.view.setState(P.S);
      P.pic = null; P.picFor = '';
      $('peekWho').textContent = T('peek.photoOf', m.ownerName);
      $('peekQ').textContent = qText(m.q, m.qk);
      $('inGuess').value = '';
      $('ansText').classList.toggle('hidden', !!m.choices);
      $('ansChoices').classList.toggle('hidden', !m.choices);
      $('peekLocked').classList.add('hidden');
      var cb = $('ansChoices'); cb.innerHTML = '';
      (m.choices || []).forEach(function (c, i) {
        var b = el('button', 'choice', c);
        b.onclick = function () { answer({ choice: i }, b); };
        cb.appendChild(b);
      });
      show('peek');
      requestAnimationFrame(fitGlass);
      audio().climb();
    } else if (P.screen !== 'peek') show('peek');
    loadPic(m.photoId);
  }
  function loadPic(id) {
    var src = imgFor(id);
    if (!src || P.picFor === id) return;
    P.picFor = id;
    PH.image(src).then(function (img) { if (P.picFor === id) P.pic = PH.windowPicture(img, SP.GH / SP.GW); });
  }
  function fitGlass() {
    var box = $('glassWrap');
    if (box.clientWidth) P.view.fit(box.clientWidth, box.clientHeight);
  }
  function dirt() { return P.S ? R.dirtLeft(P.S.win.grime) : 1; }
  function answer(a, btn) {
    if (P.answered || !P.st || P.st.phase !== 'peek') return;
    if (Date.now() < P.startLocal) { toast(T('peek.wait')); return; }
    if (a.text != null && !R.cleanText(a.text, 50)) { toast(T('peek.typeFirst')); return; }
    P.answered = true;
    P.view.release();
    a.t = 'ans'; a.dirt = Math.round(dirt() * 1000) / 1000;
    toHost(a);
    audio().pop();
    if (btn) [].forEach.call($('ansChoices').children, function (c) { c.classList.toggle(c === btn ? 'picked' : 'off', true); });
    $('inGuess').blur();
    $('peekLocked').textContent = T('peek.sent', pct(a.dirt));
    $('peekLocked').classList.remove('hidden');
    $('ansText').classList.add('hidden');
  }
  function peekHud() {
    var w = P.S.win, box = $('sponges');
    if (box.children.length !== w.strokes) { box.innerHTML = ''; for (var i = 0; i < w.strokes; i++) box.appendChild(el('div', 'sponge')); }
    for (var j = 0; j < w.strokes; j++) box.children[j].classList.toggle('used', j < w.used);
    $('dirtPct').textContent = T('peek.clean', pct(1 - dirt()));
    var pre = (P.startLocal - Date.now()) / 1000;
    $('count3').classList.toggle('hidden', pre <= 0);
    if (pre > 0) $('count3').textContent = Math.ceil(pre);
    $('loading').classList.toggle('hidden', !!P.pic || pre > 0);
    timer($('peekTimer'));
  }
  function timer(t) {
    var pre = (P.startLocal - Date.now()) / 1000, left = Math.max(0, (P.endLocal - Date.now()) / 1000);
    t.querySelector('i').style.width = (100 * Math.min(1, left / R.LIMIT)) + '%';
    t.querySelector('span').textContent = pre > 0 ? T('peek.ready', Math.ceil(pre)) : T('peek.secs', Math.ceil(left));
  }

  // ------------------------------------------------------------ owner watches

  function renderOwn() {
    var m = P.st;
    if (P.setupFor !== m.photoId + ':' + m.seed) {
      P.setupFor = m.photoId + ':' + m.seed;
      P.startLocal = Date.now() + m.startIn * 1000;
      P.endLocal = Date.now() + m.left * 1000;
      var mine = null;
      P.mine.forEach(function (ph) { if (ph.id === m.photoId) mine = ph; });
      $('ownImg').src = imgFor(m.photoId);
      $('ownQ').textContent = qText(m.q, m.qk);
      $('ownA').textContent = mine ? '✅ ' + mine.a : '';
      audio().climb();
    }
    show('own');
    var list = $('ownList'); list.innerHTML = '';
    m.guessers.forEach(function (pid) {
      var p = player(pid), row = el('div', 'prow' + (p && p.online ? '' : ' off'));
      row.appendChild(nameTag(pid));
      var bar = el('div', 'wipebar'), fill = el('i');
      fill.style.width = pct(1 - (m.progress[pid] != null ? m.progress[pid] : 1));
      bar.appendChild(fill); row.appendChild(bar);
      row.appendChild(el('span', 'pstat', m.answered.indexOf(pid) >= 0 ? '✋' : '🧽'));
      list.appendChild(row);
    });
  }

  // ------------------------------------------------------------ judging

  function renderJudge() {
    var m = P.st, key = m.photoId + ':' + m.seed;
    show('judge');
    if (P.judged === key) return;
    P.judged = key;
    var mine = null;
    P.mine.forEach(function (ph) { if (ph.id === m.photoId) mine = ph; });
    $('judgeA').textContent = mine ? mine.a : '';
    P.verdicts = {};
    var list = $('judgeList'); list.innerHTML = '';
    m.list.forEach(function (a) {
      P.verdicts[a.pid] = m.auto[a.pid] || 'wrong';
      var row = el('div', 'jrow');
      var top = el('div', 'jtop'); top.appendChild(nameTag(a.pid)); top.appendChild(el('span', 'jtext', '“' + a.text + '”'));
      row.appendChild(top);
      var btns = el('div', 'jbtns');
      ['right', 'close', 'wrong'].forEach(function (v) {
        var b = el('button', 'jb ' + v, VERDICT[v] + ' ' + T('judge.' + v));
        b.onclick = function () {
          P.verdicts[a.pid] = v;
          [].forEach.call(btns.children, function (o) { o.classList.toggle('on', o === b); });
          audio().pop();
        };
        if (P.verdicts[a.pid] === v) b.classList.add('on');
        btns.appendChild(b);
      });
      row.appendChild(btns);
      list.appendChild(row);
    });
  }
  function renderWait() {
    var m = P.st;
    show('wait');
    $('waitTitle').textContent = T('wait.checking', m.ownerName);
    var list = $('waitList'); list.innerHTML = '';
    m.list.forEach(function (a) {
      var row = el('div', 'prow'); row.appendChild(nameTag(a.pid)); row.appendChild(el('span', 'jtext', '“' + a.text + '”'));
      list.appendChild(row);
    });
    $('btnSkipJudge').classList.toggle('hidden', !P.isHost);
  }

  // ------------------------------------------------------------ reveal

  function renderReveal() {
    var m = P.st, key = m.photoId + ':' + m.seed, r = m.result;
    show('reveal');
    if (P.revealed !== key) {
      P.revealed = key;
      var img = $('revImg');
      img.classList.remove('pop'); void img.offsetWidth; img.classList.add('pop');
      img.src = imgFor(m.photoId);
      if (m.owner === P.pid) audio().hello();
      else if (r.pts[P.pid] && m.verdicts[P.pid] === 'right') audio().right();
      else if (r.pts[P.pid]) audio().coin();
      else audio().wrong();
    }
    $('revWho').textContent = T('peek.photoOf', m.ownerName);
    $('revQ').textContent = qText(m.q, m.qk);
    $('revA').textContent = '✅ ' + m.answer;
    var list = $('revList'); list.innerHTML = '';
    var texts = {};
    (m.list || []).forEach(function (a) { texts[a.pid] = a; });
    m.guessers.forEach(function (pid) {
      var a = texts[pid], v = a ? m.verdicts[pid] : null;
      var row = el('div', 'prow' + (pid === P.pid ? ' me' : ''));
      row.appendChild(el('span', 'pstat v', a ? VERDICT[v] : '💤'));
      var mid = el('div', 'rmid'); mid.appendChild(nameTag(pid));
      mid.appendChild(el('span', 'jtext', a ? '“' + a.text + '” · ' + T('rev.wiped', pct(1 - a.dirt)) : T('rev.none')));
      row.appendChild(mid);
      row.appendChild(el('span', 'ppts', r.pts[pid] ? '+' + r.pts[pid] : ''));
      list.appendChild(row);
    });
    var ownRow = el('div', 'prow owner' + (m.owner === P.pid ? ' me' : ''));
    ownRow.appendChild(el('span', 'pstat v', '📸'));
    var om = el('div', 'rmid'); om.appendChild(nameTag(m.owner, m.ownerName)); om.appendChild(el('span', 'jtext', T('rev.owner')));
    ownRow.appendChild(om);
    ownRow.appendChild(el('span', 'ppts', r.owner ? '+' + r.owner : ''));
    list.appendChild(ownRow);
    var last = m.round + 1 >= m.rounds;
    $('btnNext').classList.toggle('hidden', !P.isHost);
    $('btnNext').textContent = last ? T('rev.last') : T('rev.next');
    $('revWait').textContent = P.isHost ? '' : T('rev.of', m.round + 1, m.rounds);
  }

  // ------------------------------------------------------------ end

  function renderEnd() {
    var f = P.st.final;
    show('end');
    var pod = $('podium'); pod.innerHTML = '';
    f.list.forEach(function (p, i) {
      var row = el('div', 'prow' + (i < 3 ? ' top' : '') + (p.pid === P.pid ? ' me' : ''));
      row.appendChild(el('span', 'medal', ['🥇', '🥈', '🥉'][i] || String(i + 1)));
      var nm = el('span', 'pname', p.name); nm.style.color = p.color; row.appendChild(nm);
      row.appendChild(el('span', 'ppts', p.total.toLocaleString('en')));
      pod.appendChild(row);
    });
    var aw = $('awards'); aw.innerHTML = '';
    function award(icon, title, pid) {
      if (!pid) return;
      var p = null; f.list.forEach(function (x) { if (x.pid === pid) p = x; });
      if (p) aw.appendChild(el('div', 'award', icon + ' ' + title + ': ' + p.name));
    }
    award('🧠', T('aw.mind'), f.mindReader);
    award('🦅', T('aw.eagle'), f.eagleEyes);
    award('📸', T('aw.story'), f.storyteller);
    award('🤏', T('aw.close'), f.soClose);
    $('btnAgain').classList.toggle('hidden', !P.isHost);
    $('endWait').textContent = P.isHost ? '' : T('end.wait');
    if (P.endShown !== f) { P.endShown = f; audio().right(); }
  }
  function shareText() {
    var f = P.st && P.st.final;
    if (!f) return '';
    var text = '🧽📸 Squeaky Peek Party\n';
    f.list.forEach(function (p, i) { text += (['🥇', '🥈', '🥉'][i] || (i + 1) + '.') + ' ' + p.name + ' ' + p.total + '\n'; });
    return text + SITE;
  }

  // ====================================================================== start

  function begin(asHost, room) {
    show('join');
    P.isHost = asHost;
    $('joinTitle').textContent = asHost ? T('join.titleHost') : T('join.titleJoin');
    $('codeRow').classList.toggle('hidden', asHost);
    $('inCode').value = room || '';
    // A name the site made up ("The Sleepy Player") says nothing to friends in the room: leave it blank.
    try { $('inName').value = (localStorage.getItem('lb.name') || '').replace(/^The \S+ Player$/, '') || localStorage.getItem('pp.name') || ''; } catch (e) { /* private */ }
    $('joinErr').textContent = '';
  }
  function go() {
    audio().unlock();
    var name = R.cleanName($('inName').value);
    if (!name) { $('joinErr').textContent = T('err.name'); return; }
    try { localStorage.setItem('pp.name', name); } catch (e) { /* private */ }
    P.pid = myPid(); P.name = name;
    if (P.isHost) {
      // The host's prepared photos come along into the new room.
      var opened = false, openIt = function (list) {
        if (opened) return; opened = true;
        if (!P.mine.length && list && list.length) P.mine = list.slice(0, R.HOST_PHOTOS);
        openRoom(R.roomCode(), 0, name); renderPrep();
      };
      if (STORE) { STORE.load().then(openIt); setTimeout(openIt, 1500); } else openIt([]);
      return;
    }
    var code = R.cleanCode($('inCode').value);
    if (code.length !== 4) { $('joinErr').textContent = T('err.code'); return; }
    $('joinErr').textContent = T('err.joining');
    P.conn = root.Net.join(code, {
      open: function () { P.conn.send({ t: 'hello', pid: P.pid, name: name }); },
      message: phoneMessage,
      closed: function () { message('📴', T('msg.gone'), T('msg.goneText')); },
      error: function (type) {
        $('joinErr').textContent = type === 'peer-unavailable' ? T('err.noRoom') : T('err.conn', type);
        show('join');
      }
    });
  }

  function start() {
    PH.drawHomeArt($('homeArt'));
    $('btnHost').onclick = function () { audio().unlock(); begin(true); };
    $('btnJoin').onclick = function () { audio().unlock(); begin(false, ''); };
    $('btnGo').onclick = go;
    $('inName').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    $('btnStart').onclick = function () { toHost({ t: 'start' }); };
    $('btnAddPhoto').onclick = function () { openEditor(null); };
    $('btnRepick').onclick = function () { $('filePick').value = ''; $('filePick').multiple = false; $('filePick').click(); };
    $('filePick').addEventListener('change', onFile);
    $('btnEditCancel').onclick = function () { P.editing = null; renderPrep(); nextQueued(); };
    $('btnEditSave').onclick = saveEditor;
    $('inQ').addEventListener('input', markChips);
    $('btnTap').onclick = function () {
      var on = !(P.editing && P.editing.tap);
      setTap(on);
      try { localStorage.setItem('pp.tap', on ? '1' : '0'); } catch (e) { /* private */ }
      if (on) setTimeout(function () { $('inW1').focus(); }, 30);
    };
    $('btnPrepare').onclick = function () {
      audio().unlock();
      P.isHost = true; P.prepOnly = true; P.pid = myPid();
      var shown = false, showIt = function (list) {
        if (shown) return; shown = true;
        P.mine = (list || []).slice(0, R.HOST_PHOTOS);
        renderPrep();
      };
      if (STORE) { STORE.load().then(showIt); setTimeout(function () { showIt([]); }, 1500); } else showIt([]);
    };
    $('btnPreGo').onclick = function () { P.prepOnly = false; begin(true); };
    [].forEach.call(document.querySelectorAll('.lang'), function (b) {
      b.onclick = function () {
        I18N.set(I18N.get() === 'sv' ? 'en' : 'sv');
        makeChips();
        if (P.screen === 'join') $('joinTitle').textContent = P.isHost ? T('join.titleHost') : T('join.titleJoin');
      };
    });
    I18N.apply();
    makeChips();
    $('btnSend').onclick = function () { answer({ text: $('inGuess').value }); };
    $('inGuess').addEventListener('keydown', function (e) { if (e.key === 'Enter') answer({ text: $('inGuess').value }); });
    $('btnReveal').onclick = function () { toHost({ t: 'judge', verdicts: P.verdicts }); };
    $('btnSkipJudge').onclick = function () { toHost({ t: 'skipJudge' }); };
    $('btnNext').onclick = function () { toHost({ t: 'next' }); };
    $('btnAgain').onclick = function () { toHost({ t: 'again' }); };
    $('btnShare').onclick = function () {
      var text = shareText();
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast(T('end.copied')); });
    };

    P.view = new root.SPGlass($('glass'), {
      input: true, regions: false, waveOnReveal: false,
      backdrop: function (g, u) {
        if (P.pic) g.drawImage(P.pic, 0, 0, SP.GW * u, SP.GH * u);
        else { g.fillStyle = '#9fb7c4'; g.fillRect(0, 0, SP.GW * u, SP.GH * u); }
      },
      canSwipe: function () {
        return P.st && P.st.phase === 'peek' && !P.answered && !!P.pic && Date.now() >= P.startLocal && Date.now() < P.endLocal;
      },
      onSwipeEnd: function () { toHost({ t: 'prog', dirt: Math.round(dirt() * 1000) / 1000 }); },
      onBlocked: function () { if (P.S && P.S.win.used >= P.S.win.strokes) toast(T('peek.noSwipes')); },
      onDry: function () { toast(T('peek.dry'), 1200); }
    });
    window.addEventListener('resize', function () { if (P.screen === 'peek') fitGlass(); });
    var last = performance.now();
    (function loop(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (P.screen === 'peek' && P.S) { P.view.frame(dt); peekHud(); }
      if (P.screen === 'own') timer($('ownTimer'));
      requestAnimationFrame(loop);
    })(last);
    window.__pp = { H: function () { return H; }, P: P };

    var m = /[?&]room=([A-Za-z]{4})/.exec(location.search);
    if (m) { begin(false, R.cleanCode(m[1])); return; }
    show('home');
  }
  document.addEventListener('DOMContentLoaded', start);
})(typeof self !== 'undefined' ? self : this);
