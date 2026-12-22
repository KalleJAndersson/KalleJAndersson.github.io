/* Café Regulars: drawing and input. The rules are in rules.js, the level frame in shell.js. */
(function () {
  'use strict';
  var R = window.Rules, $ = function (id) { return document.getElementById(id); };
  var PIC = {};
  R.DISHES.forEach(function (d) { PIC[d.id] = d.pic; });
  // Where the tables stand, in % of the room, for 3 to 6 guests.
  var SPOTS = {
    3: [[50, 27], [25, 71], [75, 71]],
    4: [[27, 27], [73, 27], [27, 74], [73, 74]],
    5: [[27, 27], [73, 27], [17, 74], [50, 74], [83, 74]],
    6: [[17, 27], [50, 27], [83, 27], [17, 74], [50, 74], [83, 74]]
  };
  var day = null, els = [], tables = [], now = -1, taps = false;

  function blank() {
    day = null; els = []; tables = []; now = -1; taps = false;
    $('room').className = '';
    $('room').innerHTML = ''; $('tray').innerHTML = '';
  }
  function put(el, seat) {
    var s = SPOTS[day.cfg.guests][seat];
    el.style.left = s[0] + '%'; el.style.top = s[1] + '%';
  }
  function bubble(w, html, cls) {
    var b = els[w].querySelector('.bubble');
    b.className = 'bubble show ' + (cls || '');
    b.innerHTML = html;
  }
  function hush(w) { els[w].querySelector('.bubble').className = 'bubble'; }

  async function start(n) {
    blank();
    day = R.newDay(n, Math.floor(Math.random() * 1e9));
    var c = day.cfg, room = $('room');
    if (Shell.expert()) { c.show = Math.round(c.show * 0.6); c.swapTime = Math.round(c.swapTime * 0.6); }
    room.style.setProperty('--swap', c.swapTime + 'ms');
    room.classList.toggle('many', c.guests > 4);
    day.people.forEach(function (p, w) {
      var t = document.createElement('div');
      t.className = 'table'; put(t, w); room.appendChild(t); tables.push(t);
    });
    day.people.forEach(function (p, w) {
      var g = document.createElement('button');
      g.className = 'guest';
      g.innerHTML = '<span class="face">' + p.face + '</span><span class="paper">📰</span><span class="bubble"></span><span class="mood"></span>';
      g.setAttribute('aria-label', p.name || 'guest ' + (w + 1));
      g.addEventListener('click', function () { if (taps && day.served.indexOf(w) < 0) ring(w); });
      put(g, w); room.appendChild(g); els.push(g);
    });
    Shell.ask('👂 Listen to the orders');
    await Shell.wait(700);
    for (var i = 0; i < day.steps.length; i++) await act(day.steps[i], c);
    Shell.ask('🛎️ Who gets what?');
    menu();
    taps = true;
    ring(R.next(day));
  }

  async function act(s, c) {
    if (s.t === 'papers') {
      Shell.ask('📰 Follow the newspapers!');
      $('room').classList.add('papers');
      await Shell.wait(900);
    } else if (s.t === 'swap') {
      var a = els[s.a], b = els[s.b], l = a.style.left, t = a.style.top;
      a.classList.add('move'); b.classList.add('move');
      a.style.left = b.style.left; a.style.top = b.style.top;
      b.style.left = l; b.style.top = t;
      await Shell.wait(c.swapTime + 250);
      a.classList.remove('move'); b.classList.remove('move');
    } else {
      var html = PIC[s.dish], time = c.show, cls = '';
      if (s.t === 'meet') { html = PIC[s.dish] + '<i>⭐</i>'; time = 2600; cls = 'star'; Shell.ask('⭐ ' + day.people[s.who].name + '’s usual. Every time!'); }
      if (s.t === 'usual') { html = '⭐'; cls = 'star'; Shell.ask('⭐ “The usual, please!”'); }
      if (s.t === 'same') {
        html = '🟰<em>' + day.people[s.as].face + '</em>'; time += 500; cls = 'wide';
        els[s.as].classList.add('hey');
        Shell.ask('🟰 “Same as them!”');
      }
      if (s.t === 'change') { cls = 'new'; time += 200; Shell.ask('🔄 “Oh, no, wait…”'); }
      if (s.t === 'order') Shell.ask('👂 Listen to the orders');
      bubble(s.who, html, cls);
      await Shell.wait(time);
      hush(s.who);
      if (s.t === 'same') els[s.as].classList.remove('hey');
      await Shell.wait(280);
    }
  }

  function menu() {
    var tray = $('tray');
    tray.style.setProperty('--cols', day.menu.length === 4 || day.menu.length > 6 ? 4 : 3);
    day.menu.forEach(function (d) {
      var b = document.createElement('button');
      b.textContent = PIC[d];
      b.dataset.dish = d;
      b.setAttribute('aria-label', d);
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); give(b, d); });
      b.addEventListener('click', function (e) { if (e.detail === 0) give(b, d); }); // keyboard
      tray.appendChild(b);
    });
  }
  function ring(w) {
    now = w;
    els.forEach(function (e, i) { e.classList.toggle('now', i === w); });
    [].forEach.call($('tray').children, function (b) { b.classList.remove('no'); });
  }
  function dishOn(w, cls) {
    var d = document.createElement('span');
    d.className = 'dish ' + (cls || '');
    d.textContent = PIC[day.order[w]];
    tables[day.seat[w]].appendChild(d);
  }
  function give(b, dish) {
    if (!taps || now < 0 || b.classList.contains('no')) return;
    var res = R.serve(day, now, dish), g = els[now];
    if (res === 'wrong') {
      b.classList.add('no');
      g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake');
      if (Shell.miss()) finish(false);
      return;
    }
    g.classList.remove('now');
    g.classList.add('happy');
    g.querySelector('.mood').textContent = '❤️';
    dishOn(now);
    if (day.done) finish(true); else ring(R.next(day));
  }
  async function finish(won) {
    taps = false;
    els.forEach(function (e) { e.classList.remove('now'); });
    $('room').classList.remove('papers');
    if (!won) day.people.forEach(function (_, w) { if (day.served.indexOf(w) < 0) dishOn(w, 'missed'); });
    await Shell.wait(won ? 900 : 2200);
    if (won) Shell.win('Everyone got what they wanted.', day.people.length);
    else Shell.lose('Soup in the tea again. Try once more?');
  }

  // ---------- title ----------
  $('titleArt').innerHTML = '<div class="awning"></div><div class="front">' +
    [['👵', '🫖'], ['🧔', '🥨'], ['👦', '❓']].map(function (g) {
      return '<div class="sit"><span class="say">' + g[1] + '</span><span class="who">' + g[0] + '</span><span class="top"></span></div>';
    }).join('') + '</div>';
  function book(save) {
    // Reached day n when every day before it has stars.
    var reached = save.stars.filter(function (s) { return s > 0; }).length + 1;
    $('book').innerHTML = '';
    R.met(reached).forEach(function (r) {
      var b = document.createElement('button');
      b.textContent = r.face;
      b.setAttribute('aria-label', r.name + ' has ' + r.dish);
      b.addEventListener('click', function () { b.textContent = b.textContent === r.face ? PIC[r.dish] : r.face; });
      $('book').appendChild(b);
    });
    if ($('book').children.length) $('book').insertAdjacentHTML('afterbegin', '<span>⭐</span>');
  }

  var TWISTS = {
    3: { pic: '🔄', text: 'Some guests swap seats. The order goes with the guest!' },
    5: { pic: '💭', text: 'People change their minds. And regulars say “the usual”…' },
    8: { pic: '🟰', text: '“Same as them, please!”' },
    9: { pic: '📰', text: 'Newspapers up! Then they swap seats. Follow them.' }
  };
  Shell.init({ levels: R.LEVELS, levelName: 'Day', expertRule: 'One heart, and the orders are quicker', start: start, blank: blank, home: book, twist: function (n) {
    var m = R.meeting(n);
    return TWISTS[n] || (m ? { pic: m.face + '⭐', text: 'Meet ' + m.name + ', a new regular. Remember the usual, you will need it on other days too.' } : null);
  } });
  window.__game = { day: function () { return day; }, now: function () { return now; }, ready: function () { return taps; } };
})();
