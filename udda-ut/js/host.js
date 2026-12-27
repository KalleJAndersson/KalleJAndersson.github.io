/* Odd Duck Out Party: storskärmen (tv eller dator). Den kör spelet och
 * skickar läget till alla mobiler, som bara visar det och skickar sina röster. */
(function (root) {
  'use strict';
  var UP = root.UP, U = root.PartyUI, $ = U.$, esc = U.esc;
  var SETS = root.UU_SETS;
  var INTRO_SECS = 4;

  var S = null, net = null, tickTimer = null, lastSec = -1;
  var box = null;

  function fresh(code) {
    return { phase: 'lobby', code: code, players: {}, joinOrder: [], mode: 'mix', roundsN: 10,
      plan: [], round: -1, votes: {}, times: {}, owners: {}, startAt: 0, deadline: 0,
      result: null, prompt: '', bonusPid: null, retried: false, final: null };
  }
  function list() { return S.joinOrder.map(function (pid) { return S.players[pid]; }); }
  function online() { return list().filter(function (p) { return p.online; }); }
  function cur() { return S.plan[S.round]; }
  function items() {
    var r = cur(); if (!r) return [];
    var set = SETS[r.set];
    return r.order.map(function (i) { return { e: set.items[i].e, n: set.items[i].n }; });
  }
  function theme() { var r = cur(); return r ? SETS[r.set].theme : ''; }
  // Ledtråden (bara i läget clue): skälet för saken på platsen r.clue.
  function clueText() {
    var r = cur(); if (!r || r.mode !== 'clue' || r.clue == null) return '';
    return SETS[r.set].items[r.order[r.clue]].why || '';
  }
  function names() { var o = {}; list().forEach(function (p) { o[p.pid] = p.name; }); return o; }
  function secsLeft() { return Math.max(0, (S.deadline - Date.now()) / 1000); }

  // ---------- nätverk ----------
  function publicState() {
    var r = cur(), inRound = S.phase === 'intro' || S.phase === 'talk' || S.phase === 'vote' || S.phase === 'reveal';
    return {
      t: 'state', phase: S.phase, round: S.round, rounds: S.plan.length,
      mode: r ? r.mode : null, judge: r ? r.judge : null,
      theme: inRound ? theme() : '', items: inRound && S.phase !== 'intro' ? items() : [],
      owners: r && r.mode === 'agree' ? S.owners : {},
      clue: (S.phase === 'vote' || S.phase === 'reveal') ? clueText() : '',
      voted: Object.keys(S.votes), left: secsLeft(),
      result: S.phase === 'reveal' ? S.result : null,
      players: list().map(function (p) { return { pid: p.pid, name: p.name, avatar: p.avatar, score: p.score, online: p.online }; }),
      final: S.final
    };
  }
  function broadcast() { if (net) net.broadcast(publicState()); }

  function onMessage(conn, m) {
    if (m.t === 'hello') {
      var pid = String(m.pid || '').slice(0, 24), name = UP.cleanName(m.name) || 'Player';
      if (!pid) return;
      var p = S.players[pid];
      if (!p) {
        if (S.joinOrder.length >= UP.MAX_PLAYERS) { net.send(conn, { t: 'full' }); return; }
        p = S.players[pid] = { pid: pid, score: 0, flock: 0, alone: 0, read: 0, clues: 0, eggs: 0, bonus: 0, fast: [] };
        S.joinOrder.push(pid);
        U.sound.join();
      }
      p.name = name; p.avatar = UP.cleanAvatar(m.avatar, S.joinOrder.indexOf(pid));
      p.online = true; p.conn = conn; conn.pid = pid;
      net.send(conn, { t: 'welcome', pid: pid });
      render(); broadcast();
      return;
    }
    var me = S.players[conn.pid];
    if (!me) return;
    if (m.t === 'vote' && S.phase === 'vote' && S.votes[conn.pid] == null) {
      var slot = m.slot | 0;
      if (slot < 0 || slot > 3) return;
      S.votes[conn.pid] = slot;
      S.times[conn.pid] = Math.round((Date.now() - S.startAt) / 100) / 10;
      U.sound.lock();
      render(); broadcast(); checkVotes();
    }
  }
  function onClosed(conn) {
    var p = S.players[conn.pid];
    if (p && p.conn === conn) { p.online = false; render(); broadcast(); checkVotes(); }
  }

  // ---------- flöde ----------
  function startGame() {
    if (online().length < UP.MIN_PLAYERS) return;
    list().forEach(function (p) { p.score = 0; p.flock = 0; p.alone = 0; p.read = 0; p.clues = 0; p.eggs = 0; p.bonus = 0; p.fast = []; });
    S.plan = UP.plan({ sets: SETS, rounds: S.roundsN, mode: S.mode, pids: online().map(function (p) { return p.pid; }), seed: (Math.random() * 1e9) | 0 });
    S.round = -1; S.final = null;
    nextRound();
  }
  function nextRound() {
    S.round++;
    if (S.round >= S.plan.length || online().length < UP.MIN_PLAYERS) { endGame(); return; }
    var r = cur();
    // Domaren har gått? Ta någon annan som är med.
    if (r.mode === 'judge' && !(S.players[r.judge] || {}).online) r.judge = online()[S.round % online().length].pid;
    S.votes = {}; S.times = {}; S.result = null; S.prompt = ''; S.bonusPid = null; S.retried = false;
    S.owners = r.mode === 'agree' ? UP.assignOwners(online().map(function (p) { return p.pid; }), Math.random) : {};
    setPhase('intro', INTRO_SECS);
  }
  function setPhase(ph, secs) {
    S.phase = ph;
    S.startAt = Date.now();
    S.deadline = S.startAt + (secs || 0) * 1000;
    lastSec = -1;
    if (ph === 'vote' || ph === 'talk') U.sound.reveal();
    render(); broadcast();
  }
  function afterIntro() {
    if (cur().mode === 'agree') setPhase('talk', UP.TALK_SECS);
    else setPhase('vote', UP.VOTE_SECS);
  }
  function voters() {
    // Alla som är uppkopplade får rösta (sena spelare också).
    return online().map(function (p) { return p.pid; });
  }
  function checkVotes() {
    if (!S || S.phase !== 'vote') return;
    var waiting = voters().filter(function (pid) { return S.votes[pid] == null; });
    if (!waiting.length || Date.now() >= S.deadline) reveal();
  }
  function reveal() {
    var r = cur();
    var res = UP.scoreRound({ mode: r.mode, judge: r.judge, clue: r.clue, egg: r.egg, votes: S.votes, times: S.times, owners: S.owners,
      players: online().map(function (p) { return p.pid; }), limit: UP.VOTE_SECS });
    res.clue = clueText();
    S.result = res;
    Object.keys(res.points).forEach(function (pid) { if (S.players[pid]) S.players[pid].score += res.points[pid]; });
    if (r.mode === 'flock') res.match.forEach(function (pid) { S.players[pid].flock++; });
    if (r.mode === 'lone') res.alone.forEach(function (pid) { S.players[pid].alone++; });
    if (r.mode === 'judge') res.match.forEach(function (pid) { S.players[pid].read++; });
    if (r.mode === 'clue') res.match.forEach(function (pid) { S.players[pid].clues++; });
    if (r.mode === 'egg') res.match.forEach(function (pid) { S.players[pid].eggs++; });
    if (r.mode !== 'agree' && r.mode !== 'egg') Object.keys(S.times).forEach(function (pid) { if (S.players[pid]) S.players[pid].fast.push(S.times[pid]); });
    S.prompt = UP.talkPrompt(res, names(), items());
    S.phase = 'reveal';
    U.sound.fanfare();
    render(); broadcast();
  }
  function retryAgree() {
    if (S.retried) return;
    S.retried = true; S.votes = {}; S.times = {}; S.result = null;
    setPhase('talk', 20);
  }
  function giveBonus(pid) {
    if (S.phase !== 'reveal' || !S.players[pid]) return;
    if (S.bonusPid) { S.players[S.bonusPid].score -= UP.BONUS; S.players[S.bonusPid].bonus--; }
    if (S.bonusPid === pid) { S.bonusPid = null; }
    else { S.bonusPid = pid; S.players[pid].score += UP.BONUS; S.players[pid].bonus++; U.sound.good(); }
    render(); broadcast();
  }
  function endGame() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    S.phase = 'end';
    S.final = UP.standings(list());
    U.sound.fanfare();
    render(); broadcast();
  }

  // ---------- storskärmen ----------
  function topbar() {
    var r = cur();
    return '<div class="hbar"><span class="rnd">Round ' + (S.round + 1) + ' / ' + S.plan.length + '</span>' +
      U.modeBadge(r.mode) + '<span id="h-clock" class="clock"></span></div>';
  }
  function judgeLine() {
    var r = cur(), j = S.players[r.judge];
    return j ? '<div class="judge">👑 Judge: ' + U.avatar(j) + ' <b>' + esc(j.name) + '</b></div>' : '';
  }
  function votedRow() {
    var vs = voters();
    return '<div class="voted"><span>Answered ' + Object.keys(S.votes).length + ' / ' + vs.length + '</span> ' +
      list().filter(function (p) { return p.online; }).map(function (p) { return U.avatar(p, S.votes[p.pid] != null ? 'on' : 'off'); }).join('') + '</div>';
  }
  function ownersOf(slot) {
    return list().filter(function (p) { return S.owners[p.pid] === slot; }).map(function (p) { return U.avatar(p); }).join('');
  }

  function vLobby() {
    var url = joinUrl(S.code);
    var modes = ['mix', 'flock', 'judge', 'lone', 'clue', 'egg'].map(function (id) {
      var m = UP.MODES[id];
      return '<button class="mode m-' + id + (S.mode === id ? ' on' : '') + '" data-mode="' + id + '">' +
        '<span class="mi">' + m.icon + '</span><b>' + esc(m.name) + '</b><small>' + esc(m.short) + '</small></button>';
    }).join('');
    var ps = list().map(function (p) {
      return '<span class="pchip' + (p.online ? '' : ' off') + '">' + U.avatar(p) + esc(p.name) + '</span>';
    }).join('');
    return '<div class="lobby">' +
      '<div class="joinbox"><a class="back" href="./">← Menu</a><h1 class="logo small">' + U.LOGO + '</h1>' +
        '<div class="lbl">Go to</div><div class="url">' + esc(url.replace(/^https?:\/\//, '').replace(/\?.*$/, '')) + '</div>' +
        '<div class="lbl">Room code</div><div class="code" id="h-code">' + esc(S.code) + '</div>' +
        '<div class="qr" id="h-qr"></div><div class="lbl">or scan with your camera</div></div>' +
      '<div class="setupbox">' +
        '<div class="lbl">Players ' + S.joinOrder.length + ' / ' + UP.MAX_PLAYERS + '</div>' +
        '<div class="pchips">' + (ps || '<span class="wait">Waiting for phones… 📱</span>') + '</div>' +
        '<div class="lbl">Game mode</div><div class="modes">' + modes + '</div>' +
        '<p class="modelong" data-qs-keep>' + esc(UP.MODES[S.mode].long) + '</p>' +
        '<div class="lbl">Rounds</div><div class="seg">' + [5, 10, 15, 20].map(function (n) {
          return '<button data-rounds="' + n + '" class="' + (S.roundsN === n ? 'on' : '') + '">' + n + '</button>';
        }).join('') + '</div>' +
        '<button class="pstart" id="h-start" ' + (online().length < UP.MIN_PLAYERS ? 'disabled' : '') + '>▶ Start</button>' +
        '<p class="status" id="h-status">' + (online().length < UP.MIN_PLAYERS ? 'You need at least 2 phones.' : 'Ready when you are!') + '</p>' +
      '</div></div>';
  }
  function vIntro() {
    var r = cur(), m = UP.MODES[r.mode];
    return '<div class="intro m-' + r.mode + '"><div class="rnd">Round ' + (S.round + 1) + ' / ' + S.plan.length + '</div>' +
      '<div class="big-ic">' + m.icon + '</div><h2>' + esc(m.name) + '</h2><p data-qs-keep>' + esc(m.long) + '</p>' +
      (r.mode === 'judge' ? judgeLine() : '') +
      '<div class="theme">' + esc(theme()) + '</div><div id="h-clock" class="clock big"></div></div>';
  }
  function vTalk() {
    var its = items();
    return topbar() + '<div class="theme">' + esc(theme()) + '</div>' +
      '<h2 class="ask">🗣️ Defend your thing! You have to agree.</h2>' +
      '<div class="tiles">' + its.map(function (it, i) {
        return U.tile(it, i, { inner: '<span class="owners">' + ownersOf(i) + '</span>' });
      }).join('') + '</div>' +
      '<div class="hfoot"><span>Each phone shows which thing you should defend.</span>' +
      '<button class="pbtn" id="h-tovote">Vote now ▶</button></div>';
  }
  function vVote() {
    var r = cur(), its = items();
    var ask = { flock: 'Which one do MOST people pick?', judge: 'What does the judge pick?', lone: 'Pick something NOBODY else picks!', agree: 'Vote! Everyone has to pick the same.',
      clue: 'Which thing is the clue about?', egg: '🦆 Where did the duck hide the golden egg?' }[r.mode];
    return topbar() + '<div class="theme">' + esc(theme()) + '</div>' +
      (r.mode === 'judge' ? judgeLine() : '') + '<h2 class="ask">' + esc(ask) + '</h2>' +
      (r.mode === 'clue' ? '<div class="clue">🔍 “' + esc(clueText()) + '”</div>' : '') +
      '<div class="tiles">' + its.map(function (it, i) {
        return U.tile(it, i, { inner: r.mode === 'agree' ? '<span class="owners">' + ownersOf(i) + '</span>' : '' });
      }).join('') + '</div>' +
      '<div class="hfoot">' + votedRow() + '<button class="pbtn ghost" id="h-skip">Show the answers</button></div>';
  }
  function vReveal() {
    var r = cur(), res = S.result, its = items();
    var max = Math.max(1, Math.max.apply(null, res.counts));
    var head;
    if (r.mode === 'judge') head = res.judgePick == null ? 'The judge ran out of time!' : '👑 The judge picked: ' + esc(its[res.judgePick].n);
    else if (r.mode === 'agree') head = res.team ? '🤝 You agreed!' : '😬 No agreement…';
    else if (res.out == null) head = res.leaders.length ? 'It is a tie!' : 'Nobody voted';
    else head = 'Has to go: ' + esc(its[res.out].n);
    if (r.mode === 'clue') head = res.spot == null ? 'The clue' : '🔍 The clue was about: ' + esc(its[res.spot].n);
    if (r.mode === 'egg') head = res.spot == null ? 'The golden egg' : '🥚 The egg was under: ' + esc(its[res.spot].n);
    if (r.mode === 'lone') head = res.alone.length ? '🦄 All alone: ' + res.alone.map(function (pid) { return esc(S.players[pid].name); }).join(', ') : '🦄 Nobody was alone!';
    var tiles = its.map(function (it, i) {
      var cls = (r.mode === 'judge' ? res.judgePick === i : res.out === i) ? 'out' : (res.counts[i] ? '' : 'dim');
      var who = res.voters[i].map(function (pid) { return S.players[pid] ? U.avatar(S.players[pid]) : ''; }).join('');
      var inner = '<span class="cnt">' + res.counts[i] + '</span><div class="bar"><i style="width:' + Math.round(100 * res.counts[i] / max) + '%"></i></div>' +
        '<span class="owners">' + who + '</span>';
      return U.tile(it, i, { cls: cls, inner: inner });
    }).join('');
    var sorted = list().slice().sort(function (a, b) { return b.score - a.score; });
    var board = sorted.map(function (p, i) {
      var pts = res.points[p.pid] || 0;
      return '<li><span class="pos">' + (i + 1) + '</span>' + U.avatar(p) + '<span class="nm">' + esc(p.name) +
        (S.bonusPid === p.pid ? ' ⭐' : '') + '</span>' + (pts ? '<span class="gain">+' + pts + '</span>' : '<span></span>') +
        '<b>' + p.score + '</b></li>';
    }).join('');
    var bonus = '<div class="bonus"><span>⭐ Best reason? (+' + UP.BONUS + ')</span>' + list().filter(function (p) { return p.online; }).map(function (p) {
      return '<button class="bchip' + (S.bonusPid === p.pid ? ' on' : '') + '" data-bonus="' + esc(p.pid) + '">' + U.avatar(p) + esc(p.name) + '</button>';
    }).join('') + '</div>';
    var last = S.round + 1 >= S.plan.length;
    return topbar() + '<h2 class="ask">' + head + '</h2>' +
      (r.mode === 'clue' && res.clue ? '<div class="clue">🔍 “' + esc(res.clue) + '”</div>' : '') +
      '<div class="reveal m-' + r.mode + '"><div><div class="tiles small">' + tiles + '</div>' +
        '<div class="talk">💬 ' + esc(S.prompt) + '</div>' + bonus + '</div>' +
        '<ol class="board">' + board + '</ol></div>' +
      '<div class="hfoot">' + (r.mode === 'agree' && !res.team && !S.retried ? '<button class="pbtn ghost" id="h-retry">🔁 Try again</button>' : '<span></span>') +
      '<button class="pbtn" id="h-next">' + (last ? '🏆 Results' : 'Next ▶') + '</button></div>';
  }
  function vEnd() {
    var st = S.final, medals = ['🥇', '🥈', '🥉'];
    var pod = st.list.slice(0, 3).map(function (p, i) {
      return '<div class="pod p' + (i + 1) + '"><div class="medal">' + medals[i] + '</div><div class="av big">' + esc(p.avatar) + '</div><b>' + esc(p.name) + '</b><div class="tot">' + p.score + '</div></div>';
    }).join('');
    var A = st.awards, aw = '';
    function award(pid, ic, label) { if (pid && S.players[pid]) aw += '<div class="award">' + ic + ' ' + label + ': <b>' + esc(S.players[pid].name) + '</b></div>'; }
    award(A.flock, '🐑', 'Flock favourite'); award(A.lone, '🦄', 'Lone unicorn'); award(A.mind, '🔮', 'Mind reader');
    award(A.sleuth, '🔍', 'Detective'); award(A.egg, '🥚', 'Egg hunter');
    award(A.talk, '🗣️', 'Best talker'); award(A.fast, '⚡', 'Fastest');
    var rest = st.list.slice(3).map(function (p, i) { return '<li>' + (i + 4) + '. ' + esc(p.avatar) + ' ' + esc(p.name) + ' <b>' + p.score + '</b></li>'; }).join('');
    return '<div class="end"><h1 class="logo small">🏆 Results</h1><div class="podium">' + pod + '</div>' +
      '<div class="awards">' + aw + '</div>' + (rest ? '<ol class="rest">' + rest + '</ol>' : '') +
      '<div class="hfoot center"><button class="pbtn ghost" id="h-share">📤 Share</button><button class="pbtn ghost" id="h-lobby">⚙️ Change mode</button><button class="pbtn" id="h-again">🔁 Play again</button></div></div>';
  }

  function render() {
    var v = { lobby: vLobby, intro: vIntro, talk: vTalk, vote: vVote, reveal: vReveal, end: vEnd }[S.phase];
    box.className = 'party host ph-' + S.phase;
    box.innerHTML = v();
    if (S.phase === 'lobby') drawQr(joinUrl(S.code));
    paintClock();
  }
  function paintClock() {
    var el = $('h-clock'); if (!el) return;
    if (S.phase === 'lobby' || S.phase === 'reveal' || S.phase === 'end') { el.textContent = ''; return; }
    var s = Math.ceil(secsLeft());
    el.textContent = s;
    el.classList.toggle('hurry', s <= 5 && S.phase !== 'intro');
    if (s !== lastSec && s <= 5 && s > 0 && S.phase !== 'intro') U.sound.tick();
    lastSec = s;
  }
  function tick() {
    if (!S) return;
    paintClock();
    if (S.phase === 'intro' && Date.now() >= S.deadline) afterIntro();
    else if (S.phase === 'talk' && Date.now() >= S.deadline) setPhase('vote', UP.VOTE_SECS);
    else if (S.phase === 'vote') checkVotes();
  }

  function joinUrl(code) {
    var base = location.origin + location.pathname.replace(/index\.html$/, '');
    var extra = /[?&]peer=[^&]+/.exec(location.search);
    return base + '?room=' + code + (extra ? '&' + extra[0].slice(1) : '');
  }
  function drawQr(text) {
    var q = $('h-qr'); if (!q || !root.qrcode) return;
    var c = root.qrcode(0, 'M'); c.addData(text); c.make();
    q.innerHTML = c.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
  }

  function open(code, tries) {
    var keep = S;
    S = fresh(code);
    if (keep) { S.mode = keep.mode; S.roundsN = keep.roundsN; }
    render();
    net = root.Net.host(code, {
      ready: function () { /* rummet är öppet */ },
      message: onMessage,
      closed: onClosed,
      error: function (type) {
        if (type === 'unavailable-id' && tries < 5) { open(UP.roomCode(), tries + 1); return; }
        if (/network|server-error|socket/.test(type)) {
          var st = $('h-status');
          if (st) st.textContent = '⚠️ Can\'t reach the matchmaking service. Check the internet and reload.';
        }
      }
    });
  }

  function share() {
    var st = S.final, text = '🦆 Odd Duck Out – party results\n';
    st.list.forEach(function (p, i) { text += (['🥇', '🥈', '🥉'][i] || (i + 1) + '.') + ' ' + p.avatar + ' ' + p.name + ' ' + p.score + '\n'; });
    text += 'https://kallejandersson.github.io/udda-ut/';
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { U.toast('Copied!'); });
  }

  function start() {
    box = $('party');
    box.classList.remove('hidden');
    document.body.classList.add('party-on');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !S) return;
      U.sound.unlock();
      if (b.dataset.mode) { S.mode = b.dataset.mode; render(); return; }
      if (b.dataset.rounds) { S.roundsN = +b.dataset.rounds; render(); return; }
      if (b.dataset.bonus) { giveBonus(b.dataset.bonus); return; }
      switch (b.id) {
        case 'h-start': case 'h-again': startGame(); break;
        case 'h-tovote': setPhase('vote', UP.VOTE_SECS); break;
        case 'h-skip': reveal(); break;
        case 'h-next': nextRound(); break;
        case 'h-retry': retryAgree(); break;
        case 'h-share': share(); break;
        case 'h-lobby': S.phase = 'lobby'; S.final = null; render(); broadcast(); break;
      }
    });
    open(UP.roomCode(), 0);
    clearInterval(tickTimer);
    tickTimer = setInterval(tick, 250);
    window.__host = { S: function () { return S; } };
  }

  root.Host = { start: start };
})(typeof self !== 'undefined' ? self : this);
