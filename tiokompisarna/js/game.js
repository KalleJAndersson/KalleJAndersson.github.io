/* Skärmar, tryck, ljud och sparande. Reglerna ligger i rules.js, bilderna i art.js. */
(function () {
  'use strict';
  var R = window.Rules, A = window.Art, L = R.LEVELS;
  var KEY = 'tiokompisarna.v1';
  var $ = function (id) { return document.getElementById(id); };

  // stars[svårighet][hus] = 1-3
  var save = { diff: 0, mute: false, stars: {} };
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.stars && R.DIFFS[s.diff]) save = s; } catch (e) { /* ny spelare */ }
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
  var ac = null, SCALE = [392, 440, 494, 523, 587, 659, 698, 784, 880, 988];
  function notes(list, gap, wait) {
    if (save.mute) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      list.forEach(function (f, i) {
        var t = ac.currentTime + (wait || 0) + i * (gap || 0.1), o = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.45);
      });
    } catch (e) { /* inget ljud */ }
  }

  // ---------- startskärm ----------
  var level = null, run = null, timer = 0, held = -1;
  function show(name) { ['title', 'play', 'end'].forEach(function (n) { $(n).classList.toggle('show', n === name); }); window.scrollTo(0, 0); }
  function starRow(n) { return '<span class="stars">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= n ? 'on' : '') + '">★</i>'; }).join('') + '</span>'; }
  function button(cls, html, label, tap) {
    var b = document.createElement('button');
    b.className = cls; b.innerHTML = html;
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', function () { tap(b); });
    return b;
  }

  function drawTitle() {
    $('diffs').innerHTML = '';
    R.DIFFS.forEach(function (d, i) {
      var b = button('diff', '<span>' + d.icon + '</span>' + d.name, '', function () { save.diff = i; store(); notes([392, 523]); drawTitle(); speak(d.name); });
      b.setAttribute('aria-pressed', i === save.diff);
      $('diffs').appendChild(b);
    });
    $('levels').innerHTML = '';
    L.forEach(function (l) {
      var got = starsFor(save.diff, l.id);
      // Ljuset är tänt i husen man har klarat.
      var lit = got ? A.fill([l.n - Math.floor(l.n / 2), Math.floor(l.n / 2)]) : [];
      $('levels').appendChild(button('level' + (l.n === 10 ? ' ten' : ''), A.scene(l) + (l.fest ? '<span class="guests">' + A.critter(7) + A.critter(3) + '</span>' : A.house(l.n, lit, 99)) +
        '<b>' + l.name + (l.fest ? ' 🎉' : '') + '</b>' + starRow(got), '', function () { start(l); }));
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
    $('lamps').innerHTML = run.rounds.map(function () { return '<i></i>'; }).join('');
    show('play');
    drawRound();
  }

  function tile(n, cls) { return '<span class="tile ' + (cls || '') + '"' + (n === '?' ? '' : ' style="background:' + (cls === 'total' ? '' : A.COLORS[n]) + '"') + '>' + n + '</span>'; }
  // Uppdraget som räkning: 7 + ? = 10, för den som inte läser än.
  function equation(nums, n) { return nums.map(function (v) { return tile(v, v === '?' ? 'gap' : ''); }).join('<em>+</em>') + '<em>=</em>' + tile(n, 'total'); }

  function drawRound() {
    var r = run.rounds[run.at], d = R.DIFFS[run.diff], pairs = r.kind === 'pairs';
    held = -1;
    $('ask').textContent = R.ask(r);
    $('askPic').className = 'askRow' + (!pairs && r.given.length > 1 ? ' tight' : '');
    $('askPic').innerHTML = equation(pairs ? ['?', '?'] : r.given.concat('?'), r.n);
    $('strip').innerHTML = ''; $('strip').className = 'strip';
    $('options').innerHTML = ''; $('options').hidden = pairs;
    var st = $('stage');
    st.innerHTML = ''; st.className = 'stage ' + r.kind;
    if (pairs) {
      st.classList.add('c' + r.cards.length);
      r.cards.forEach(function (v, i) {
        var b = button('pal', A.critter(v, d.dots), String(v), function () { pick(i); });
        b.style.setProperty('--wait', (i * 0.06).toFixed(2) + 's');
        st.appendChild(b);
      });
    } else {
      st.innerHTML = '<div class="home">' + A.house(r.n, d.windows ? A.fill(r.given) : [], 99) + '</div><div class="yard"></div>';
      if (r.kind === 'hide') st.lastChild.innerHTML = A.hide(r.given[0], r.answer, false);
      else {
        var yard = st.lastChild;
        r.given.forEach(function (v) { yard.appendChild(button('pal', A.critter(v, d.dots), String(v), function (b) { anim(b, 'hop'); notes([SCALE[v - 1]]); speak(String(v)); })); });
        var slot = document.createElement('span');
        slot.className = 'slot'; slot.textContent = '?';
        yard.appendChild(slot);
      }
      r.options.forEach(function (v) { $('options').appendChild(button('pal opt', A.critter(v, d.dots), String(v), function (b) { choose(v, b); })); });
    }
    speak(R.ask(r));
  }
  function anim(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  function oops(nums, r) {
    var h = R.hint(nums, r.n, run.roundMisses > 1);
    $('strip').className = 'strip hint';
    $('strip').innerHTML = '<div class="note">' + A.dots(run.roundMisses > 1 ? nums.slice(0, -1) : nums, r.n) + '<p>' + h + '</p></div>';
    notes([330, 294]);
    speak(h);
  }
  function yes(nums, r) {
    $('strip').className = 'strip yes';
    $('strip').innerHTML = '<div class="note">' + A.dots(nums, r.n) + '<div class="askRow">' + equation(nums, r.n) + '</div></div>';
    if (navigator.vibrate) navigator.vibrate(15);
  }
  function done(words, wait) {
    $('lamps').children[run.at].className = 'on';
    speak(words);
    timer = setTimeout(function () { R.next(run); if (run.over) finish(); else drawRound(); }, wait);
  }

  function choose(v, b) {
    var r = run.rounds[run.at], res = R.answer(run, v), nums = r.given.concat(v);
    if (!res) return;
    if (res === 'wrong') {
      anim(b, 'nope');
      oops(nums, r);
      // Efter tre försök börjar den rätta kompisen glittra.
      if (run.roundMisses >= 3) $('options').children[r.options.indexOf(r.answer)].classList.add('help');
      return;
    }
    b.classList.add('gone');
    yes(nums, r);
    var st = $('stage');
    st.firstChild.innerHTML = A.house(r.n, A.fill(nums), R.DIFFS[run.diff].windows ? R.sum(r.given) : 0);
    if (r.kind === 'hide') st.lastChild.innerHTML = A.hide(r.given[0], v, true);
    else {
      var pal = document.createElement('span');
      pal.className = 'pal come'; pal.innerHTML = A.critter(v, R.DIFFS[run.diff].dots);
      st.lastChild.replaceChild(pal, st.lastChild.lastChild);
      st.lastChild.classList.add('hug');
    }
    hearts(st);
    // En ton per kompis som flyttar in, uppåt till hela talet.
    notes(SCALE.slice(R.sum(r.given), r.n), 0.14, 0.35);
    done('Ja! ' + R.praise(nums, r.n), 2900);
  }

  function pick(i) {
    var r = run.rounds[run.at], pals = $('stage').children;
    if (run.solved || r.gone.indexOf(i) >= 0) return;
    if (held < 0 || held === i) {
      held = held === i ? -1 : i;
      pals[i].classList.toggle('held', held === i);
      if (held === i) { notes([SCALE[r.cards[i] - 1]]); speak(String(r.cards[i])); }
      return;
    }
    var j = held, nums = [r.cards[j], r.cards[i]], res = R.match(run, j, i);
    pals[j].classList.remove('held');
    held = -1;
    if (res === 'wrong') {
      anim(pals[i], 'nope'); anim(pals[j], 'nope');
      oops(nums, r);
      if (run.roundMisses >= 3) {
        // Visa den som passar ihop med den första.
        var fits = r.cards.findIndex(function (v, k) { return k !== j && r.gone.indexOf(k) < 0 && v + r.cards[j] === r.n; });
        [j, fits].forEach(function (k) { pals[k].classList.add('help'); });
      }
      return;
    }
    Array.prototype.forEach.call(pals, function (p) { p.classList.remove('help'); });
    [i, j].forEach(function (k) { pals[k].classList.add('found'); hearts(pals[k]); });
    yes(nums, r);
    if (res === 'right') { notes([523, 659]); speak(R.praise(nums, r.n)); return; }
    notes([523, 659, 784, 1047]);
    done(R.praise(nums, r.n) + ' Alla har en kompis!', 2900);
  }

  function hearts(el) {
    var box = el.getBoundingClientRect();
    for (var i = 0; i < 9; i++) {
      var p = document.createElement('i'), a = i / 9 * Math.PI * 2, d = 60 + Math.random() * 60;
      p.className = 'bit'; p.textContent = i % 3 ? '❤️' : '⭐';
      p.style.cssText = 'left:' + (box.left + box.width / 2 - 10) + 'px;top:' + (box.top + box.height / 2) + 'px;--x:' + Math.cos(a) * d + 'px;--y:' + (Math.sin(a) * d - 40) + 'px';
      document.body.appendChild(p);
      setTimeout(p.remove.bind(p), 1200);
    }
  }

  function finish() {
    var n = R.stars(run), mine = save.stars[save.diff] = save.stars[save.diff] || {};
    mine[level.id] = Math.max(mine[level.id] || 0, n);
    store();
    if (window.Mailbox) Mailbox.finished();
    $('endBg').innerHTML = A.scene(level);
    $('endBow').innerHTML = A.rainbow(R.pairs(level.n));
    $('endStars').innerHTML = starRow(n);
    var praise = ['Bra kämpat!', 'Vad duktig du är!', 'Fantastiskt!'][n - 1];
    $('endTitle').textContent = praise;
    var harder = R.DIFFS[save.diff + 1];
    $('harderBtn').hidden = !harder || n < 2;
    if (harder) $('harderBtn').textContent = harder.icon + ' Prova ' + harder.name;
    // Efter festen börjar nästa svårighet, så att det hela tiden går lite uppåt.
    var last = level.at === L.length - 1, nx = L[last ? 0 : level.at + 1], up = last && harder;
    if (up) $('harderBtn').hidden = true;
    $('nextBtn').textContent = '▶ ' + (up ? harder.name + ': ' : '') + nx.name;
    $('nextBtn').onclick = function () { if (up) { save.diff++; store(); } start(nx); };
    show('end');
    notes([523, 659, 784, 1047]);
    speak(praise + (level.n === 10 ? ' Nu kan du tiokompisarna!' : ' Nu lyser det i hela huset!'));
  }

  // ---------- knappar ----------
  $('titleBow').innerHTML = A.rainbow(R.pairs(10));
  $('homeBtn').addEventListener('click', home);
  $('endHome').addEventListener('click', home);
  $('againBtn').addEventListener('click', function () { start(level); });
  $('harderBtn').addEventListener('click', function () { save.diff++; store(); start(level); });
  $('bubble').addEventListener('click', function () { if (!run.solved) speak(R.ask(run.rounds[run.at])); });
  document.querySelectorAll('.mute').forEach(function (b) {
    b.addEventListener('click', function () { save.mute = !save.mute; if (save.mute) hush(); store(); drawMute(); });
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) hush(); });
  drawTitle();

  window.__game = { run: function () { return run; } }; // för tester
})();
