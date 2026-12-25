/* Gossip on Pebble Lane: page wiring. Rules in rules.js, voices in talk.js. */
(function () {
  'use strict';
  var R = window.PebbleRules, T = window.PebbleTalk, KEY = 'pebblelane.v1';
  var $ = function (id) { return document.getElementById(id); };
  var save = load(), today = R.dayNumber(new Date());
  var c, st, logs, last = null, current = null, confirming = false, busy = false, used = {};

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.stats) return s; } catch (e) { /* fresh */ }
    return { name: '', stats: R.newStats(), last: null, daily: null, free: null, mode: 'daily' };
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
  function first(id) { return T.CAST[id].name.split(' ')[0]; }
  function slot() { return save.mode === 'free' && save.free ? save.free : save.daily; }

  function start() {
    if (!save.daily || save.daily.day !== today) save.daily = { day: today, st: null, logs: {} };
    if (save.mode === 'free' && !save.free) save.mode = 'daily';
    var s = slot();
    c = save.mode === 'free' ? R.makeCase(s.seed) : R.dailyCase(today);
    if (!s.st) s.st = R.newState(c, save.mode === 'free' ? 0 : today);
    st = s.st; logs = s.logs; current = null; confirming = false;
    store(); render();
  }

  DayClock.watch(function () { return save.mode === 'daily' && !st.done; }, 'sub', ['welcome', 'help']);

  function ctx() {
    var d = new Date();
    return { you: save.name || 'detective', hour: d.getHours(), weekday: d.getDay(),
      streak: R.currentStreak(save.stats, today), item: c.item, used: used };
  }

  function render() {
    $('sub').textContent = save.mode === 'free' ? 'Just-for-fun case' : 'Daily case ' + R.dateLabel(today);
    $('streak').textContent = R.currentStreak(save.stats, today);
    $('case').innerHTML = 'Someone took <b>' + c.item + '</b> from <b>' + T.PLACE[c.scene] + '</b>. ' +
      (st.done ? '' : 'One neighbour is fibbing. Who?');
    var cast = $('cast'); cast.innerHTML = '';
    c.people.forEach(function (p) {
      var b = document.createElement('button'), ch = T.CAST[p];
      b.className = 'who' + (p === current ? ' on' : '') + (st.accused.indexOf(p) >= 0 && p !== c.culprit ? ' out' : '') +
        (st.done && p === c.culprit ? ' guilty' : '');
      b.innerHTML = '<span class="face" style="background:' + ch.color + '">' + LaneArt.face(p) + '</span>' + first(p);
      b.onclick = function () { open(p); };
      cast.appendChild(b);
    });
    drawLog(); drawChips();
    $('nclues').textContent = R.clues(c, st).length;
    $('hunches').textContent = st.done ? '' : 'Hunches left: ' + '🔍'.repeat(R.HUNCHES - st.accused.length);
    $('result').classList.toggle('hidden', !st.done);
    if (st.done) drawResult();
  }

  function drawLog() {
    var log = $('log'); log.innerHTML = '';
    if (!current) {
      add({ k: 'note', t: 'Tap a neighbour above to start chatting.' });
      return;
    }
    (logs[current] || []).forEach(add);
    log.scrollTop = log.scrollHeight;
  }
  function add(m) {
    var d = document.createElement('div');
    d.className = 'msg ' + m.k; d.textContent = m.t;
    $('log').appendChild(d); $('log').scrollTop = $('log').scrollHeight;
    return d;
  }
  function push(p, k, t) { (logs[p] = logs[p] || []).push({ k: k, t: t }); }

  function open(p) {
    if (busy) return;
    var was0 = last; last = p;
    current = p; confirming = false;
    if (!logs[p]) {
      var x = ctx(), lines = [];
      var wronged = st.accused.indexOf(p) >= 0;
      lines.push(T.say(p, 'hello', x));
      if (x.streak >= 2 && Math.random() < 0.5) lines.push(T.say(p, 'streak', x));
      if (save.last && save.last.day === today - 1) {
        if (save.last.who === p) lines.push('And yes, yes, I know. Yesterday. ' + save.last.item + '. I said sorry!');
        else if (Math.random() < 0.6) lines.push('Can you believe ' + first(save.last.who) + ' took ' + save.last.item + ' yesterday?');
      }
      if (wronged) lines.unshift('Oh. It\'s you.');
      logs[p] = [];
      render();
      reply(p, lines);
    } else {
      var was = was0; render();
      if (was && was !== p && !st.done) reply(p, [(st.accused.indexOf(p) >= 0 ? 'Hmph. ' : '') + T.say(p, 'back', ctx())]);
    }
  }

  // Show the neighbour "typing", then their lines one by one.
  function reply(p, lines, after) {
    busy = true; drawChips();
    var i = 0;
    (function next() {
      if (i >= lines.length) { busy = false; store(); render(); if (after) after(); return; }
      var dots = add({ k: 'them typing', t: '•••' });
      setTimeout(function () {
        dots.remove();
        push(p, 'them', lines[i]); add({ k: 'them', t: lines[i] });
        i++; next();
      }, 380 + Math.min(900, lines[i].length * 14));
    })();
  }

  function chip(label, fn, cls) {
    var b = document.createElement('button');
    b.className = 'chip' + (cls ? ' ' + cls : ''); b.textContent = label; b.disabled = busy;
    b.onclick = fn; $('chips').appendChild(b);
  }
  function drawChips() {
    var box = $('chips'); box.innerHTML = '';
    if (!current) return;
    var p = current, x = ctx();
    if (st.done) {
      chip('How are you?', function () { askFlavour(p, 'How are you?', T.say(p, 'mood', x)); });
      chip('Well, that\'s solved!', function () { askFlavour(p, 'Well, that\'s solved!', p === c.culprit ? 'Don\'t rub it in.' : T.say(p, 'after', x)); });
      return;
    }
    if (confirming) {
      chip('Yes, it was ' + first(p) + '!', function () { accuse(p); }, 'warn');
      chip('Hmm, not yet', function () { confirming = false; drawChips(); });
      return;
    }
    chip('Where were you?', function () { askClue(p, 'where', 'Where were you when ' + c.item + ' went missing?'); });
    chip('Seen anyone?', function () { askClue(p, 'seen', 'Did you see anyone around then?'); });
    var others = c.people.filter(function (q) { return q !== p; });
    var g = others[(R.questions(st) + p.length) % others.length];
    chip('What about ' + first(g) + '?', function () { askFlavour(p, 'What do you make of ' + first(g) + '?', T.say(p, 'gossip', x, { who: first(g) })); });
    chip('How are you?', function () { askFlavour(p, 'How are you today?', T.say(p, 'mood', x)); });
    if (st.accused.indexOf(p) < 0) chip('Accuse ' + first(p), function () { confirming = true; drawChips(); }, 'warn');
  }

  function askClue(p, topic, q) {
    var again = R.ask(st, p, topic), x = ctx(), s = c.says[p][topic === 'where' ? 0 : 1];
    push(p, 'me', q); add({ k: 'me', t: q });
    var lines = [];
    if (again) lines.push(T.say(p, 'again', x));
    lines.push(T.statement(p, s, x));
    if (!again && R.questions(st) === 14) lines.push('You ask more questions than a census, ' + x.you + '!');
    reply(p, lines);
  }
  function askFlavour(p, q, a) {
    if (!st.done) R.ask(st, p, 'chat');
    push(p, 'me', q); add({ k: 'me', t: q });
    reply(p, [a]);
  }

  function accuse(p) {
    confirming = false;
    var q = 'It was you, ' + first(p) + '. You took ' + c.item + '.', x = ctx();
    push(p, 'me', q); add({ k: 'me', t: q });
    var r = R.accuse(c, st, p);
    if ((r.right || r.lost) && window.Mailbox) {
      Mailbox.finished(); // the round is over
      if (save.mode === 'daily') Mailbox.dailyDone();
    }
    if (r.right) {
      if (save.mode === 'daily') { DayClock.finish(); R.finish(save.stats, today, true); save.last = { day: today, who: p, item: c.item }; }
      else save.stats.free = (save.stats.free || 0) + 1;
      reply(p, ['...', T.say(p, 'confess', x)], function () { $('result').scrollIntoView({ behavior: 'smooth' }); });
    } else {
      DayClock.add(60);
      if (r.lost && save.mode === 'daily') { R.finish(save.stats, today, false); save.last = { day: today, who: c.culprit, item: c.item }; }
      reply(p, [T.say(p, 'wronged', x)].concat(r.lost ? ['(Out of hunches. ' + T.CAST[c.culprit].name + ' slips away with ' + c.item + '.)'] : []));
    }
  }

  function drawResult() {
    var cul = T.CAST[c.culprit], streak = R.currentStreak(save.stats, today);
    $('res-title').textContent = st.won ? '🕵️ Case closed!' : '🫖 They got away';
    $('res-text').textContent = (st.won ? '' : 'It was ' + cul.name + '. ') + cul.name.split(' ')[0] + ' was really at ' +
      T.PLACE[c.scene] + ', and every word they said was a fib. You asked ' + R.questions(st) + ' questions.';
    var timed = save.mode === 'daily' && st.won, box = $('res-time');
    if (!timed) box.innerHTML = '';
    else if (!box.firstChild) box.innerHTML = DayClock.resultHtml('A wrong name costs 60 s');
    $('res-share').textContent = save.mode === 'daily' ? R.shareText(st, streak) : 'Just-for-fun cases solved: ' + (save.stats.free || 0);
    $('btn-share').classList.toggle('hidden', save.mode !== 'daily');
    $('btn-more').textContent = save.mode === 'free' ? 'Another case' : 'Another case (just for fun)';
  }

  $('btn-share').onclick = function () {
    var text = $('res-share').textContent + '\n' + location.href.split('#')[0];
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Copied!'); });
  };
  $('btn-more').onclick = function () {
    save.free = { seed: (Math.random() * 1e9) | 0, st: null, logs: {} };
    save.mode = 'free'; used = {}; start(); window.scrollTo(0, 0);
  };
  $('btn-notes').onclick = function () {
    var list = $('notes-list'), cl = R.clues(c, st);
    $('notes-case').textContent = 'Missing: ' + c.item + ', from ' + T.PLACE[c.scene] + '.';
    list.innerHTML = cl.length ? '' : '<li>Nothing yet. Go and chat!</li>';
    cl.forEach(function (k) {
      var li = document.createElement('li');
      li.textContent = T.CAST[k.by].emoji + ' ' + first(k.by) + ': ' + T.plain(k.s, k.by);
      list.appendChild(li);
    });
    show('notes');
  };
  $('btn-help').onclick = function () { show('help'); };
  $('btn-stats').onclick = function () {
    var s = save.stats;
    $('stats-row').innerHTML = '<div><b>' + s.played + '</b>played</div><div><b>' + s.won + '</b>solved</div><div><b>' +
      R.currentStreak(s, today) + '</b>streak</div><div><b>' + s.best + '</b>best</div>';
    show('stats');
  };
  $('btn-rename').onclick = function () { hide('stats'); $('name').value = save.name; show('welcome'); };
  $('btn-name').onclick = function () {
    save.name = $('name').value.trim().slice(0, 16); store(); hide('welcome');
    if (!localStorage.getItem(KEY + '.help')) { localStorage.setItem(KEY + '.help', '1'); show('help'); }
  };
  document.querySelectorAll('[data-close]').forEach(function (b) {
    b.onclick = function () { b.closest('.modal').classList.add('hidden'); };
  });
  function show(id) { $(id).classList.remove('hidden'); }
  function hide(id) { $(id).classList.add('hidden'); }
  function toast(t) { var e = $('toast'); e.textContent = t; show('toast'); setTimeout(function () { hide('toast'); }, 1600); }

  setInterval(function () {
    var n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.floor((m - n) / 1000);
    $('countdown').textContent = [s / 3600, s / 60 % 60, s % 60].map(function (v) { return ('0' + Math.floor(v)).slice(-2); }).join(':');
    if (R.dayNumber(n) !== today) { today = R.dayNumber(n); save.mode = 'daily'; start(); }
  }, 1000);

  start();
  if (!save.name && !localStorage.getItem(KEY + '.help')) show('welcome');
})();
