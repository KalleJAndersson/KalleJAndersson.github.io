/* Skärmar, tryck, ljud och sparande. Reglerna ligger i rules.js, orden i words.js. */
(function () {
  'use strict';
  var R = window.Rules, W = window.Words, A = window.Art;
  var KEY = 'bokstavsmasken.v1';
  var $ = function (id) { return document.getElementById(id); };

  // stars[svårighet][bana] = 1-3
  var save = { diff: 0, mute: false, stars: {} };
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.stars) save = s; } catch (e) { /* ny spelare */ }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* privat läge */ } }
  function starsFor(d, id) { return (save.stars[d] || {})[id] || 0; }

  // ---------- röst och ljud ----------
  var synth = window.speechSynthesis, voice = null;
  function pickVoice() {
    if (!synth) return;
    var sv = synth.getVoices().filter(function (v) { return /^sv/i.test(v.lang); });
    voice = sv.filter(function (v) { return v.localService; })[0] || sv[0] || null;
  }
  pickVoice();
  if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', pickVoice);
  function hush() { if (synth) synth.cancel(); }
  function speak(text) {
    if (!synth || save.mute) return;
    if (!voice) pickVoice();
    // Finns röster men ingen svensk: var tyst hellre än att läsa svenska med engelskt uttal.
    if (!voice && synth.getVoices().length) return;
    synth.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = 'sv-SE'; u.rate = 0.88; u.pitch = 1.1;
    if (voice) u.voice = voice;
    synth.speak(u);
  }
  var ac = null;
  function notes(list) {
    if (save.mute) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      list.forEach(function (f, i) {
        var t = ac.currentTime + i * 0.1, o = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.4);
      });
    } catch (e) { /* inget ljud */ }
  }

  // ---------- startskärm ----------
  var level = null, run = null, timer = 0;
  function show(name) { ['title', 'play', 'end'].forEach(function (n) { $(n).classList.toggle('show', n === name); }); window.scrollTo(0, 0); }
  function starRow(n) { return '<span class="stars">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= n ? 'on' : '') + '">★</i>'; }).join('') + '</span>'; }

  function drawTitle() {
    $('diffs').innerHTML = '';
    R.DIFFS.forEach(function (d, i) {
      var b = document.createElement('button');
      b.className = 'diff'; b.setAttribute('aria-pressed', i === save.diff);
      b.innerHTML = '<span>' + d.icon + '</span>' + d.name;
      b.addEventListener('click', function () { save.diff = i; store(); notes([392, 523]); drawTitle(); speak(d.name); });
      $('diffs').appendChild(b);
    });
    $('levels').innerHTML = '';
    // På Lätt och Lagom visas banorna i tre bokstavssteg, annars i en enda grupp.
    var steps = R.DIFFS[save.diff].stegvis, group = null, lastStep = 0;
    W.forEach(function (l) {
      if (!group || (steps && l.steg !== lastStep)) {
        if (steps) {
          var h = document.createElement('h2');
          h.className = 'steg s' + l.steg;
          h.innerHTML = 'Nivå ' + l.steg + ' <span>' + (l.steg === 1 ? '' : '+ ') +
            (l.steg === W.STEPS.length ? 'resten' : W.STEPS[l.steg - 1].toUpperCase().split('').join(' ')) + '</span>';
          $('levels').appendChild(h);
        }
        group = document.createElement('div');
        group.className = 'group';
        $('levels').appendChild(group);
        lastStep = l.steg;
      }
      var b = document.createElement('button');
      b.className = 'level';
      b.innerHTML = A.scene(l) + '<span class="pic">' + l.icon + '</span><b>' + l.name + '</b>' + starRow(starsFor(save.diff, l.id));
      b.addEventListener('click', function () { start(l); });
      group.appendChild(b);
    });
    drawMute();
  }
  function drawMute() {
    document.querySelectorAll('.mute').forEach(function (b) { b.textContent = save.mute ? '🔇' : '🔊'; b.setAttribute('aria-label', save.mute ? 'Sätt på ljudet' : 'Stäng av ljudet'); });
  }
  function home() { clearTimeout(timer); hush(); drawTitle(); show('title'); }

  // ---------- spelet ----------
  function start(l) {
    clearTimeout(timer);
    level = l;
    run = R.newRun(l, save.diff, Math.floor(Math.random() * 1e9));
    $('scene').innerHTML = A.scene(l);
    $('worm').innerHTML = A.head() + run.rounds.map(function () { return '<span class="seg"></span>'; }).join('');
    show('play');
    drawRound();
  }

  // Bilden av uppdraget: var i ordet bokstaven ska finnas, för den som inte läser än.
  function picture(round) {
    var tile = function (c) { return '<span class="tile key">' + c.letter.toUpperCase() + '<small>' + c.letter + '</small></span>'; };
    var gap = '<span class="tile gap"></span>', by = {};
    round.conds.forEach(function (c) { by[c.kind] = c; });
    return (by.start ? tile(by.start) : gap) + (by.has ? tile(by.has) : gap) + (by.end ? tile(by.end) : gap);
  }
  function drawRound() {
    var r = run.rounds[run.at];
    $('ask').textContent = R.ask(r);
    $('askPic').innerHTML = picture(r);
    $('strip').innerHTML = ''; $('strip').className = 'strip';
    $('left').innerHTML = r.answers.length > 1 ? r.answers.map(function () { return '<i></i>'; }).join('') : '';
    var f = $('field');
    f.innerHTML = '';
    f.className = 'field n' + r.items.length;
    r.items.forEach(function (it, i) {
      var b = document.createElement('button');
      b.className = 'obj';
      b.setAttribute('aria-label', it.names[0]);
      b.style.setProperty('--dx', (Math.random() * 10 - 5).toFixed(1) + '%');
      b.style.setProperty('--dy', (Math.random() * 10 - 5).toFixed(1) + '%');
      b.style.setProperty('--rot', (Math.random() * 14 - 7).toFixed(1) + 'deg');
      b.style.setProperty('--wait', (i * 0.06).toFixed(2) + 's');
      b.innerHTML = '<span>' + it.pic + '</span>';
      b.addEventListener('click', function () { onTap(it, b); });
      f.appendChild(b);
    });
    speak(R.ask(r));
  }

  // Ordet i bokstavsbrickor. Stora bokstäver på Lätt, små på de andra.
  function spell(word, on) {
    return '<span class="word">' + word.split('').map(function (l, i) {
      return '<span class="tile' + (on[i] ? ' lit' : '') + '">' + (save.diff === 0 ? l.toUpperCase() : l) + '</span>';
    }).join('') + '</span>';
  }
  function anim(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  function onTap(it, b) {
    var r = run.rounds[run.at], res = R.tap(run, it), word = it.names[0];
    if (!res) return;
    if (res === 'wrong') {
      var c = r.conds.filter(function (x) { return !R.fits(word, x); })[0];
      var on = word.split('').map(function (l, i) { return c.kind === 'start' ? i === 0 : c.kind === 'end' ? i === word.length - 1 : false; });
      $('strip').className = 'strip hint';
      $('strip').innerHTML = spell(word, on) + '<p>' + R.hint(it, r) + '</p>';
      anim(b, 'nope');
      notes([330, 294]);
      speak(R.hint(it, r));
      // Efter tre försök börjar de rätta sakerna glittra.
      if (run.roundMisses >= 3) Array.prototype.forEach.call($('field').children, function (el, i) { if (r.answers.indexOf(r.items[i]) >= 0) el.classList.add('help'); });
      return;
    }
    b.classList.add('found');
    confetti(b);
    if (navigator.vibrate) navigator.vibrate(15);
    $('strip').className = 'strip yes';
    $('strip').innerHTML = spell(word, R.marks(word, r.conds));
    var dot = $('left').children[run.found.length - 1];
    if (dot) dot.className = 'on';
    if (res === 'right') { notes([523, 659]); speak(word + '! En till!'); return; }
    var seg = $('worm').querySelectorAll('.seg')[run.at];
    seg.style.background = A.COLORS[run.at % A.COLORS.length];
    seg.textContent = r.conds[0].letter.toUpperCase();
    seg.classList.add('on');
    anim($('worm'), 'munch');
    notes([523, 659, 784]);
    speak('Ja! ' + word + '!');
    timer = setTimeout(function () { R.next(run); if (run.over) finish(); else drawRound(); }, 2300);
  }

  function confetti(b) {
    var box = b.getBoundingClientRect();
    for (var i = 0; i < 16; i++) {
      var p = document.createElement('i'), a = i / 16 * Math.PI * 2, d = 70 + Math.random() * 60;
      p.className = 'bit';
      p.style.cssText = 'left:' + (box.left + box.width / 2) + 'px;top:' + (box.top + box.height / 2) + 'px;background:' + A.COLORS[i % 6] +
        ';--x:' + Math.cos(a) * d + 'px;--y:' + Math.sin(a) * d + 'px';
      document.body.appendChild(p);
      setTimeout(p.remove.bind(p), 900);
    }
  }

  function finish() {
    var n = R.stars(run), mine = save.stars[save.diff] = save.stars[save.diff] || {};
    mine[level.id] = Math.max(mine[level.id] || 0, n);
    store();
    if (window.Mailbox) Mailbox.finished();
    $('endBg').innerHTML = A.scene(level);
    $('endWorm').innerHTML = $('worm').innerHTML;
    $('endStars').innerHTML = starRow(n);
    var praise = ['Bra kämpat!', 'Vad duktig du är!', 'Fantastiskt!'][n - 1];
    $('endTitle').textContent = praise;
    var harder = R.DIFFS[save.diff + 1];
    $('harderBtn').hidden = !harder || n < 2;
    if (harder) $('harderBtn').textContent = harder.icon + ' Prova ' + harder.name;
    // Efter sista banan börjar nästa svårighet, så att det hela tiden går lite uppåt.
    var last = level.n === W.length - 1, nx = W[last ? 0 : level.n + 1], up = last && harder;
    if (up) $('harderBtn').hidden = true;
    $('nextBtn').textContent = '▶ ' + (up ? harder.name + ': ' : '') + nx.name + ' ' + nx.icon;
    $('nextBtn').onclick = function () { if (up) { save.diff++; store(); } start(nx); };
    show('end');
    notes([523, 659, 784, 1047]);
    speak(praise + ' Masken är mätt!');
  }

  // ---------- knappar ----------
  $('titleWorm').innerHTML = A.head() + 'ABCÅÄÖ'.split('').map(function (l, i) { return '<span class="seg on" style="background:' + A.COLORS[i] + '">' + l + '</span>'; }).join('');
  $('homeBtn').addEventListener('click', home);
  $('endHome').addEventListener('click', home);
  $('againBtn').addEventListener('click', function () { start(level); });
  $('harderBtn').addEventListener('click', function () { save.diff++; store(); start(level); });
  $('bubble').addEventListener('click', function () { speak(R.ask(run.rounds[run.at])); });
  document.querySelectorAll('.mute').forEach(function (b) {
    b.addEventListener('click', function () { save.mute = !save.mute; if (save.mute) hush(); store(); drawMute(); });
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) hush(); });
  drawTitle();

  window.__game = { run: function () { return run; } }; // för tester
})();
