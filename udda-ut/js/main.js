/*
 * Udda Ut: gränssnitt. Regler finns i rules.js, kortlekar i sets.js.
 * Allt är vanlig HTML och JS utan nätverk, så spelet går att packa in
 * i Electron/NW.js senare.
 */
(function () {
  'use strict';
  var SETS = window.UU_SETS, UU = window.UU;
  var app = document.getElementById('app');
  var STORE = 'uddaut.setup.v1';

  var setup = load() || { names: [], mode: 'pass', rounds: 10 };
  var g = null;            // pågående spel
  var screen = 'setup';
  var voter = 0;           // vems tur det är att rösta (pass-läge)
  var picked = null;       // markerat kort innan bekräftelse
  var showWhy = false;
  var talk = null;         // diskussionsfråga för omgången
  var timer = null, timeLeft = 0;

  function load() { try { return JSON.parse(localStorage.getItem(STORE)); } catch (e) { return null; } }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(setup)); } catch (e) { /* privat läge */ } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function isText(e) { return /^[A-ZÅÄÖ0-9]+$/.test(e); }
  function set() { return UU.currentSet(g, SETS); }
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }

  function go(s) { screen = s; picked = null; render(); window.scrollTo(0, 0); }

  // ------------------------------------------------------------------ vyer
  function vSetup() {
    var n = setup.names;
    var canStart = setup.mode === 'hands' || n.length >= UU.MIN_PLAYERS;
    return '' +
      '<a class="back" href="./">← Menu</a>' +
      '<div class="center"><h1 class="logo solo">' + window.PartyUI.LOGO + '</h1>' +
      '<p class="sub">Four things. One has to go. But which one? You decide together.</p></div>' +
      '<div class="panel"><h2>Players</h2>' +
        '<form id="addForm" class="row"><input id="nameIn" type="text" maxlength="16" placeholder="Type a name" autocomplete="off">' +
        '<button type="submit" ' + (n.length >= UU.MAX_PLAYERS ? 'disabled' : '') + '>Add</button></form>' +
        '<div class="chips">' + n.map(function (name, i) {
          return '<span class="chip">' + esc(name) + '<button data-rm="' + i + '" aria-label="Remove ' + esc(name) + '">×</button></span>';
        }).join('') + '</div>' +
        (n.length ? '' : '<p class="sub">Add 2–12 players.</p>') +
      '</div>' +
      '<div class="panel"><h2>How do you vote?</h2>' +
        '<div class="seg"><button data-mode="pass" class="' + (setup.mode === 'pass' ? 'on' : '') + '">Pass it around</button>' +
        '<button data-mode="hands" class="' + (setup.mode === 'hands' ? 'on' : '') + '">Point together</button></div>' +
        '<p class="sub">' + (setup.mode === 'pass'
          ? 'Everyone votes in secret on the same phone or tablet. Vote like the majority and you get a point.'
          : 'Perfect for a big group by the TV. Everyone points on three, and the game leader counts the votes. Names are only needed for bonus points.') + '</p>' +
      '</div>' +
      '<div class="panel"><h2>Number of rounds</h2><div class="seg">' + [5, 10, 15, 20].map(function (r) {
        return '<button data-rounds="' + r + '" class="' + (setup.rounds === r ? 'on' : '') + '">' + r + '</button>';
      }).join('') + '</div></div>' +
      '<div class="center"><button class="big" id="start" ' + (canStart ? '' : 'disabled') + '>Start the game</button></div>' +
      '<div class="panel"><h2>How to play</h2><p>Every round shows four things. Everyone picks the one that has to go. ' +
        'There is no answer key: what most people pick is right. Then you explain how you were thinking, and ' +
        'the group can give a bonus point to the best reason.</p></div>';
  }

  function topbar() {
    return '<div class="topbar"><span>Round ' + (g.round + 1) + ' of ' + g.deck.length + '</span>' +
      '<button class="small ghost" id="quit">Quit</button></div>';
  }

  function card(it, i, extra, inner) {
    return '<button class="item ' + (extra || '') + '" data-slot="' + i + '">' +
      '<span class="key">' + (i + 1) + '</span>' +
      '<span class="e ' + (isText(it.e) ? 'txt' : '') + '" aria-hidden="true">' + esc(it.e) + '</span>' +
      '<span>' + esc(it.n) + '</span>' + (inner || '') + '</button>';
  }

  function vPass() {
    var p = g.players[voter];
    return '<div class="pass"><p class="sub">Round ' + (g.round + 1) + ' of ' + g.deck.length + '</p>' +
      '<p>Pass the device to</p><div class="who">' + esc(p.name) + '</div>' +
      '<p class="sub">Nobody else may look!</p>' +
      '<button class="big" id="ready">I am ' + esc(p.name) + '</button></div>';
  }

  function vVote() {
    var s = set();
    return topbar() + '<p class="theme">' + esc(s.theme) + '</p>' +
      '<h2>' + esc(g.players[voter].name) + ', which one has to go?</h2>' +
      '<div class="grid">' + s.items.map(function (it, i) { return card(it, i, picked === i ? 'sel' : ''); }).join('') + '</div>' +
      '<div class="center"><button class="big" id="confirm" ' + (picked == null ? 'disabled' : '') + '>Confirm</button></div>';
  }

  function vHands() {
    var s = set();
    return topbar() + '<p class="theme">' + esc(s.theme) + '</p>' +
      '<h2>Which one has to go? Point in three... two... one!</h2>' +
      '<div class="grid">' + s.items.map(function (it, i) {
        return '<div class="item"><span class="e ' + (isText(it.e) ? 'txt' : '') + '" aria-hidden="true">' + esc(it.e) + '</span>' +
          '<span>' + esc(it.n) + '</span><div class="counter">' +
          '<button class="small" data-dec="' + i + '" aria-label="One vote less for ' + esc(it.n) + '">−</button><b>' + g.counts[i] + '</b>' +
          '<button class="small" data-inc="' + i + '" aria-label="One vote more for ' + esc(it.n) + '">+</button></div></div>';
      }).join('') + '</div>' +
      '<div class="center"><button class="big" id="showRes" ' + (g.counts.some(function (c) { return c > 0; }) ? '' : 'disabled') + '>Show result</button></div>';
  }

  function vReveal() {
    var s = set(), r = g.result;
    var max = Math.max(1, Math.max.apply(null, r.counts));
    var tie = r.leaders.length > 1;
    var cards = s.items.map(function (it, i) {
      var lead = r.leaders.indexOf(i) >= 0;
      var names = r.voters[i].map(function (p) { return esc(g.players[p].name); }).join(', ');
      var inner = '<div class="bar"><i style="width:' + Math.round(100 * r.counts[i] / max) + '%"></i></div>' +
        '<span>' + r.counts[i] + (r.counts[i] === 1 ? ' vote' : ' votes') + '</span>' +
        (g.mode === 'pass' ? '<span class="voters">' + (names || '&nbsp;') + '</span>' : '') +
        (showWhy ? '<span class="why">' + esc(it.why) + '</span>' : '');
      return card(it, i, lead && !tie ? 'out' : (lead ? 'sel' : 'dim'), inner);
    }).join('');

    var gained = r.scored.length
      ? '<p><span class="plus">+1</span> to ' + r.scored.map(function (p) { return esc(g.players[p].name); }).join(', ') + '</p>' : '';
    var bonus = g.players.length
      ? '<div class="panel"><b>Best reason?</b> <span class="sub">Give a bonus point (optional).</span><div class="chips">' +
        g.players.map(function (p, i) {
          return '<button class="chip ' + (r.bonus === i ? 'on' : '') + '" data-bonus="' + i + '">' + esc(p.name) + (r.bonus === i ? ' ⭐' : '') + '</button>';
        }).join('') + '</div></div>' : '';

    return topbar() + '<p class="theme">' + esc(s.theme) + '</p>' +
      '<h2>' + (tie ? 'It is a tie!' : 'This one has to go: ' + esc(s.items[r.leaders[0]].n)) + '</h2>' +
      '<div class="grid">' + cards + '</div>' + gained +
      '<div class="panel"><p class="theme">Talk about it</p><p class="prompt">' + esc(talk.text) + '</p>' +
        '<div class="row"><button class="small ghost" id="why">' + (showWhy ? 'Hide the reasons' : 'Show possible reasons') + '</button>' +
        '<button class="small ghost" id="timer">' + (timer ? '<span class="timer">' + timeLeft + ' s</span>' : 'Start 60 s') + '</button></div>' +
      '</div>' + bonus +
      '<div class="row spread">' +
        (tie ? '<button class="ghost" id="revote">Vote again</button>' : '<span></span>') +
        '<button class="big" id="next">' + (g.round + 1 >= g.deck.length ? 'See the result' : 'Next round') + '</button>' +
      '</div>' + scoreList();
  }

  function scoreList() {
    if (!g.players.length) return '';
    return '<div class="panel"><b>Points</b><ul class="score">' + UU.standings(g).map(function (p) {
      return '<li><span>' + esc(p.name) + (p.bonus ? ' <span class="sub">(' + p.bonus + ' ⭐)</span>' : '') + '</span><b>' + p.score + '</b></li>';
    }).join('') + '</ul></div>';
  }

  function vEnd() {
    var st = UU.standings(g);
    var head;
    if (!st.length) head = '<h2>Well played!</h2>';
    else {
      var best = st.filter(function (p) { return p.score === st[0].score; });
      head = '<h2>' + (best.length > 1 ? 'Shared win: ' : 'Winner: ') +
        best.map(function (p) { return esc(p.name); }).join(' and ') + '!</h2>' +
        '<p class="sub">The one who thought most like the group, plus a bonus for the best reasons.</p>';
    }
    return '<div class="center"><div class="confetti" aria-hidden="true">🎉</div>' + head + '</div>' + scoreList() +
      '<div class="row spread"><button class="ghost" id="toSetup">Change players</button><button class="big" id="again">Play again</button></div>';
  }

  function render() {
    var v = { setup: vSetup, pass: vPass, vote: vVote, hands: vHands, reveal: vReveal, end: vEnd }[screen];
    app.innerHTML = v();
  }

  // ---------------------------------------------------------------- flöde
  function startGame() {
    g = UU.newGame({ names: setup.names, sets: SETS, rounds: setup.rounds, mode: setup.mode });
    beginRound();
  }

  function beginRound() {
    stopTimer(); showWhy = false; talk = null; voter = 0;
    go(g.mode === 'pass' ? 'pass' : 'hands');
  }

  function confirmVote() {
    if (picked == null) return;
    UU.castVote(g, voter, picked);
    voter++;
    if (voter < g.players.length) go('pass');
    else doReveal();
  }

  function doReveal() {
    UU.reveal(g);
    talk = UU.discussion(g, set());
    go('reveal');
  }

  function next() {
    stopTimer();
    UU.nextRound(g);
    if (UU.isOver(g)) go('end'); else beginRound();
  }

  function toggleTimer() {
    if (timer) { stopTimer(); render(); return; }
    timeLeft = 60;
    timer = setInterval(function () {
      timeLeft--;
      if (timeLeft <= 0) { stopTimer(); }
      if (screen === 'reveal') {
        var b = document.getElementById('timer');
        if (b) b.innerHTML = timer ? '<span class="timer">' + timeLeft + ' s</span>' : 'Time is up!';
      }
    }, 1000);
    render();
  }

  // ---------------------------------------------------------------- input
  app.addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = document.getElementById('nameIn');
    setup.names = UU.cleanNames(setup.names.concat([inp.value]));
    inp.value = '';
    save(); render();
    document.getElementById('nameIn').focus();
  });

  app.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var d = b.dataset;
    if (d.rm != null) { setup.names.splice(+d.rm, 1); save(); render(); return; }
    if (d.mode) { setup.mode = d.mode; save(); render(); return; }
    if (d.rounds) { setup.rounds = +d.rounds; save(); render(); return; }
    if (d.slot != null && screen === 'vote') { picked = +d.slot; render(); return; }
    if (d.inc != null) { UU.setCount(g, +d.inc, g.counts[+d.inc] + 1); render(); return; }
    if (d.dec != null) { UU.setCount(g, +d.dec, g.counts[+d.dec] - 1); render(); return; }
    if (d.bonus != null) { UU.giveBonus(g, +d.bonus); render(); return; }
    switch (b.id) {
      case 'start': startGame(); break;
      case 'ready': go('vote'); break;
      case 'confirm': confirmVote(); break;
      case 'showRes': doReveal(); break;
      case 'why': showWhy = !showWhy; render(); break;
      case 'timer': toggleTimer(); break;
      case 'revote': stopTimer(); UU.revote(g); beginRound(); break;
      case 'next': next(); break;
      case 'quit': stopTimer(); go('end'); break;
      case 'again': startGame(); break;
      case 'toSetup': go('setup'); break;
    }
  });

  // Tangentbord för dator/Steam: 1–4 väljer, Enter bekräftar.
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT' || app.classList.contains('hidden')) return;
    var n = parseInt(e.key, 10);
    if (screen === 'vote' && n >= 1 && n <= 4) { picked = n - 1; render(); }
    else if (screen === 'hands' && n >= 1 && n <= 4) { UU.setCount(g, n - 1, g.counts[n - 1] + (e.shiftKey ? -1 : 1)); render(); }
    else if (e.key === 'Enter') {
      var id = { pass: 'ready', vote: 'confirm', hands: 'showRes', reveal: 'next', end: 'again' }[screen];
      var b = id && document.getElementById(id);
      if (b && !b.disabled) { e.preventDefault(); b.click(); }
    }
  });

  // Startmenyn (start.js) visar det här läget när man väljer "En enhet".
  window.UddaSolo = { start: function () { app.classList.remove('hidden'); render(); } };
})();
