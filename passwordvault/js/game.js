/* Password Vault: screens, input and sound. Rules live in rules.js (PV). */
(function () {
  'use strict';
  var PV = window.PV;
  var $ = function (id) { return document.getElementById(id); };
  var SAVE_KEY = 'passwordvault-save-v1';

  // Only stars and the sound setting are saved. Passwords you make stay in memory for this visit only.
  var save = load();
  var made = {};
  var current = null;

  function load() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.stars) return s; } catch (e) {}
    return { stars: {}, sound: true };
  }
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

  /* ---------- sound (Web Audio, no files) ---------- */
  var ctx = null;
  function beep(freq, dur, type, vol, delay) {
    if (!save.sound) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      var t = ctx.currentTime + (delay || 0);
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  var sfx = {
    key: function () { beep(1400 + Math.random() * 300, 0.03, 'square', 0.03); },
    tile: function (r, i) { beep(r === 'hit' ? 880 : r === 'near' ? 660 : 220, 0.12, r === 'miss' ? 'triangle' : 'sine', 0.09, i * 0.08); },
    unlock: function () { [523, 659, 784, 1046].forEach(function (f, i) { beep(f, 0.4, 'triangle', 0.12, i * 0.09); }); },
    alarm: function () { for (var i = 0; i < 4; i++) beep(i % 2 ? 330 : 440, 0.18, 'sawtooth', 0.06, i * 0.2); },
    clunk: function () { beep(90, 0.25, 'square', 0.12); beep(60, 0.3, 'sine', 0.15, 0.05); },
    bot: function (ok) { beep(ok ? 990 : 180, 0.08, ok ? 'sine' : 'square', 0.05); }
  };

  /* ---------- screens ---------- */
  var SCREENS = ['map', 'crack', '2fa', 'build', 'remember', 'result', 'end'];
  function show(name) {
    SCREENS.forEach(function (s) { $('screen-' + s).classList.toggle('hidden', s !== name); });
    window.scrollTo(0, 0);
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function starStr(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }
  function totalStars() {
    return PV.LEVELS.reduce(function (a, l) { return a + (save.stars[l.id] || 0); }, 0);
  }
  function unlocked(i) { return i === 0 || !!save.stars[PV.LEVELS[i - 1].id]; }

  function renderMap() {
    $('starTotal').textContent = '★ ' + totalStars() + ' / ' + PV.LEVELS.length * 3;
    var ol = $('levelList');
    ol.innerHTML = '';
    PV.LEVELS.forEach(function (l, i) {
      var li = document.createElement('li');
      var open = unlocked(i);
      if (!open) li.className = 'locked';
      var b = document.createElement('button');
      b.disabled = !open;
      b.innerHTML = '<span class="kind">' + (i + 1) + ' · ' + (l.type === 'crack' ? 'Crack it' : 'Build it') + '</span>' +
        '<span class="t">' + esc(l.title) + '</span>' +
        '<span class="s">' + (open ? starStr(save.stars[l.id] || 0) : '🔒 locked') + '</span>';
      b.onclick = function () { startLevel(l); };
      li.appendChild(b); ol.appendChild(li);
    });
    show('map');
  }

  function startLevel(level) {
    current = { level: level };
    if (level.type === 'crack') startCrack(level); else startBuild(level);
  }

  /* ---------- crack ---------- */
  function intelHtml(card) {
    var h = '<div class="intelcard ' + card.kind + '"><h4>' + esc(card.title) + '</h4>';
    if (card.kind === 'keyboard') {
      h += '<div class="kb">' + PV.KEYBOARD_ROWS.map(function (row, r) {
        return '<div class="row" style="padding-left:' + r * 0.8 + 'em">' + row.split('').map(function (c, k) {
          return '<span' + (r === 0 && k === 0 ? ' class="start"' : '') + '>' + esc(c) + '</span>';
        }).join('') + '</div>';
      }).join('') + '</div>';
    } else {
      h += '<ul>' + card.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul>';
    }
    return h + '</div>';
  }

  function startCrack(level) {
    current.guesses = []; current.failed = current.failed || false; current.done = false;
    $('crackTitle').textContent = level.title;
    $('crackOwner').textContent = 'Lock owner: ' + level.owner;
    $('crackIntro').textContent = level.intro;
    $('crackIntel').innerHTML = level.intel.map(intelHtml).join('');
    $('crackDoor').className = 'door small';
    $('guessInput').value = '';
    $('guessInput').maxLength = level.secret.length;
    $('guessHint').textContent = current.hintText ||
      ('The password has ' + level.secret.length + ' characters. You get ' + level.tries + ' tries.');
    renderBoard();
    show('crack');
    $('guessInput').focus();
  }

  function renderBoard() {
    var level = current.level, n = level.secret.length, board = $('board');
    board.innerHTML = '';
    for (var r = 0; r < level.tries; r++) {
      var row = document.createElement('div');
      row.className = 'boardrow';
      var g = current.guesses[r];
      for (var c = 0; c < n; c++) {
        var t = document.createElement('span');
        t.className = 'tile' + (g ? ' ' + g.fb[c] : '');
        t.textContent = g ? g.text[c] : '';
        row.appendChild(t);
      }
      board.appendChild(row);
    }
  }

  $('guessForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!current || current.done) return;
    var level = current.level, text = $('guessInput').value.trim();
    if (text.length !== level.secret.length) {
      $('guessHint').textContent = 'It needs exactly ' + level.secret.length + ' characters.';
      $('crackDoor').className = 'door small shake'; sfx.clunk();
      setTimeout(function () { $('crackDoor').className = 'door small'; }, 400);
      return;
    }
    var fb = PV.feedback(text, level.secret);
    current.guesses.push({ text: text.toLowerCase(), fb: fb });
    $('guessInput').value = '';
    renderBoard();
    fb.forEach(function (r, i) { sfx.tile(r, i); });
    var win = fb.every(function (r) { return r === 'hit'; });
    if (win) {
      current.done = true;
      $('crackDoor').className = 'door small spin';
      setTimeout(sfx.unlock, fb.length * 80);
      var stars = PV.crackStars(current.guesses.length, current.failed);
      setTimeout(function () {
        if (level.twoFactor) startTwoFactor(stars); else finish(stars, 'Cracked: ' + level.title);
      }, 1300);
    } else if (current.guesses.length >= level.tries) {
      current.done = true;
      sfx.alarm();
      $('crackDoor').className = 'door small shake';
      // reveal two letters and let the player try again for one star
      var s = level.secret, idx = [0, Math.floor(s.length / 2)];
      current.failed = true;
      current.hintText = 'Alarm! The lock reset. A helpful pigeon whispers: letter 1 is "' + s[idx[0]] +
        '" and letter ' + (idx[1] + 1) + ' is "' + s[idx[1]] + '".';
      $('guessHint').textContent = 'Locked out!';
      setTimeout(function () { startCrack(level); }, 1600);
    } else {
      $('guessHint').textContent = (level.tries - current.guesses.length) + ' tries left.';
    }
  });
  $('guessInput').addEventListener('input', sfx.key);

  function startTwoFactor(stars) {
    current.stars = stars;
    $('codeInput').value = ''; $('codeMsg').textContent = '';
    show('2fa');
    $('codeInput').focus();
  }
  $('codeForm').addEventListener('submit', function (e) {
    e.preventDefault();
    sfx.alarm();
    $('codeMsg').textContent = 'Wrong code. Only the Baron\'s phone gets it, and you don\'t have it.';
    setTimeout(function () { finish(current.stars, 'Stopped by the second step!'); }, 1800);
  });

  /* ---------- build ---------- */
  var KIND = {
    common: 'popular password', personal: 'about you', word: 'dictionary word', wordlike: 'word-like',
    year: 'a year', digits: 'digits', keyboard: 'keyboard pattern', sequence: 'sequence', repeat: 'repeat',
    random: 'random', separator: 'separator'
  };

  function startBuild(level) {
    var r = level.rules || {};
    $('buildTitle').textContent = level.title;
    $('buildIntro').textContent = level.intro;
    var chips = [];
    if (r.maxLen) chips.push('At most ' + r.maxLen + ' characters');
    if (r.lowercaseOnly) chips.push('Lowercase a to z only');
    if (r.tilesOnly) chips.push('Word tiles only');
    if (r.remember) chips.push('Must type it from memory');
    if (r.noReuse) chips.push('No reusing earlier passwords');
    if (level.profile) chips.push('Bots know: ' + level.profile.join(', '));
    $('buildRules').innerHTML = chips.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('');
    var input = $('buildInput');
    input.value = '';
    input.readOnly = !!r.tilesOnly;
    input.placeholder = r.tilesOnly ? 'click word tiles below' : 'make up a new password';
    $('tiles').classList.toggle('hidden', !r.tilesOnly);
    $('tileUndo').classList.toggle('hidden', !r.tilesOnly);
    if (r.tilesOnly) {
      current.words = [];
      var board = PV.tileBoard((Date.now() & 0xffffff) ^ 0x5eed);
      $('tiles').innerHTML = '';
      board.forEach(function (w) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = w;
        b.onclick = function () { current.words.push(w); syncTiles(); sfx.key(); };
        $('tiles').appendChild(b);
      });
    }
    updateBuild();
    show('build');
    if (!r.tilesOnly) input.focus();
  }

  function syncTiles() { $('buildInput').value = current.words.join('-'); updateBuild(); }
  $('tileUndo').onclick = function () { if (current && current.words) { current.words.pop(); syncTiles(); } };

  function earlierPasswords() {
    return Object.keys(made).map(function (k) { return made[k]; });
  }

  function updateBuild() {
    var level = current.level, pw = $('buildInput').value;
    var chk = PV.checkBuild(level, pw, earlierPasswords());
    var res = chk.result;
    current.check = chk;
    var pct = Math.min(100, res.log10 / 20 * 100);
    var fill = $('meterFill');
    fill.style.width = pct + '%';
    fill.style.background = res.log10 > 14 ? 'var(--good)' : res.log10 > 11 ? '#8fc34a' : res.log10 > 8 ? 'var(--near)' : 'var(--bad)';
    $('meterLabel').textContent = pw ? PV.label(res.log10) : 'Empty';
    $('meterTime').textContent = pw ? '· about 10^' + res.log10.toFixed(1) + ' guesses · a fast rig cracks it ' +
      (PV.crackTime(res.log10) === 'instantly' ? 'instantly' : 'in ' + PV.crackTime(res.log10)) : '';
    $('parts').innerHTML = res.parts.map(function (p) {
      return '<span class="part ' + p.kind + '">' + esc(p.text) + '<small>' + KIND[p.kind] + '</small></span>';
    }).join('');
    $('botList').innerHTML = chk.bots.map(function (b) {
      var bot = PV.BOT_BY_ID[b.id];
      return '<li class="' + (b.beaten ? 'beaten' : 'open') + '"><span class="m">' + (b.beaten ? '✔' : '✘') + '</span>' +
        '<b>' + esc(bot.name) + (b.beaten ? ' is stuck' : ' gets in') + '</b><small>' + esc(bot.blurb) + '</small></li>';
    }).join('');
    $('problems').innerHTML = (pw ? chk.problems : [])
      .map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
    $('lockBtn').disabled = !chk.ok;
    var beaten = chk.bots.filter(function (b) { return b.beaten; }).length;
    if (current.lastBeaten !== undefined && beaten !== current.lastBeaten) sfx.bot(beaten > current.lastBeaten);
    current.lastBeaten = beaten;
  }
  $('buildInput').addEventListener('input', function () { sfx.key(); updateBuild(); });
  $('buildInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !$('lockBtn').disabled) $('lockBtn').click();
  });

  $('lockBtn').onclick = function () {
    var level = current.level, pw = $('buildInput').value;
    if (!current.check || !current.check.ok) return;
    current.pw = pw;
    current.stars = PV.buildStars(current.check.result, level);
    sfx.clunk();
    if (level.rules && level.rules.remember) startRemember(); else { made[level.id] = pw; finish(current.stars, 'Locked tight: ' + level.title); }
  };

  /* ---------- remember it ---------- */
  var TIPS = [
    'Four random words are easier to picture than a jumble like kx9#Lm2!',
    'Make a silly picture out of your words: a walrus playing a violin in an igloo.',
    'A password manager can remember the rest. You only need to remember one.',
    'Turn on a second step (a code or a key) wherever you can.'
  ];
  function startRemember() {
    current.memTries = 0;
    $('rememberTitle').textContent = 'Guard shift change';
    $('rememberText').textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
    $('rememberForm').classList.add('hidden');
    $('rememberMsg').textContent = '';
    show('remember');
    var n = 6;
    $('rememberCount').textContent = n;
    var t = setInterval(function () {
      n--;
      $('rememberCount').textContent = n > 0 ? n : '';
      if (n > 0) beep(500, 0.05, 'sine', 0.05);
      if (n <= 0) {
        clearInterval(t);
        $('rememberTitle').textContent = 'The vault asks for your password';
        $('rememberText').textContent = 'Type it from memory.';
        $('rememberForm').classList.remove('hidden');
        $('rememberInput').value = '';
        $('rememberInput').focus();
      }
    }, 1000);
  }
  $('rememberForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('rememberInput').value;
    if (v === current.pw) {
      made[current.level.id] = current.pw;
      sfx.unlock();
      finish(current.stars, 'Locked tight: ' + current.level.title);
      return;
    }
    current.memTries++;
    sfx.clunk();
    $('rememberInput').value = '';
    if (current.memTries >= 3) {
      $('rememberMsg').textContent = 'Forgotten! A strong password you can\'t remember locks you out too. Build it again.';
      setTimeout(function () { startBuild(current.level); }, 2200);
    } else {
      $('rememberMsg').textContent = 'Not quite. ' + (3 - current.memTries) + ' tries left.';
    }
  });

  /* ---------- results ---------- */
  function finish(stars, title) {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var level = current.level;
    save.stars[level.id] = Math.max(save.stars[level.id] || 0, stars);
    store();
    $('starTotal').textContent = '★ ' + totalStars() + ' / ' + PV.LEVELS.length * 3;
    $('resultTitle').textContent = title;
    $('resultStars').textContent = starStr(stars);
    $('resultLesson').textContent = level.lesson;
    var i = PV.LEVELS.indexOf(level);
    $('nextBtn').textContent = i === PV.LEVELS.length - 1 ? 'Finish' : 'Next lock';
    show('result');
  }
  $('retryBtn').onclick = function () { current.failed = false; current.hintText = null; startLevel(current.level); };
  $('nextBtn').onclick = function () {
    var i = PV.LEVELS.indexOf(current.level);
    if (i === PV.LEVELS.length - 1) return showEnd();
    current = null;
    startLevel(PV.LEVELS[i + 1]);
  };
  function showEnd() {
    $('endLessons').innerHTML = PV.LEVELS.map(function (l) { return '<li>' + esc(l.lesson) + '</li>'; }).join('');
    show('end');
  }
  $('endHome').onclick = renderMap;
  $('homeBtn').onclick = renderMap;

  function syncSoundBtn() { $('soundBtn').textContent = save.sound ? '♪ on' : '♪ off'; }
  $('soundBtn').onclick = function () { save.sound = !save.sound; store(); syncSoundBtn(); };
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'm' || e.key === 'M') $('soundBtn').click();
  });

  syncSoundBtn();
  renderMap();
})();
