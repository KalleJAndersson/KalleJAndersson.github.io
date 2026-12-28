/*
 * Squeaky Peek: screens, HUD and game flow for the three single-player modes
 * (streets, tower climbs, daily window). The window itself is drawn by glass.js;
 * all rules live in rules.js (global SP).
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var LABEL = { hat: 'hat', hair: 'hair', glasses: 'eyes', mouth: 'mouth', shirt: 'shirt', pet: 'windowsill', wall: 'wall' };
  var GAME = 'squeakypeek', TITLE = 'Squeaky Peek', URL = 'kallejandersson.github.io/squeakypeek/';

  var S = null, mode = 'title';         // title | wipe | story | result | shop | end
  var game = 'street';                  // street | tower | daily
  var toastT = 0, dailyKey = '';
  var best = 0;
  try { best = +localStorage.getItem('sp.best') || 0; } catch (e) { /* ignore */ }

  var view = new SPGlass($('glass'), {
    input: true,
    canSwipe: function () { return mode === 'wipe'; },
    onBlocked: function () {
      $('sponges').classList.remove('shake'); void $('sponges').offsetWidth; $('sponges').classList.add('shake');
      toast('Out of swipes! Tap who lives here.');
    },
    onDry: function () { toast('Squeegee ran dry. Lift and swipe again.', 1.6); },
    onSwipeEnd: function () { hud(); }
  });

  // ------------------------------------------------------------ storage

  function load(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  function towerSave() { var t = load('sp.tower', null); return t && t.best ? t : { unlocked: 0, best: {}, tops: 0 }; }

  // ------------------------------------------------------------ layout

  function fit() {
    if (mode === 'title' || mode === 'shop' || mode === 'end') return;
    var wrap = $('glassWrap');
    var size = view.fit(wrap.clientWidth, wrap.clientHeight);
    $('waveBar').style.width = Math.round(size.w * 0.62) + 'px';
    $('rivalBar').style.width = Math.round(size.w * 0.62) + 'px';
    drawCards();
  }
  window.addEventListener('resize', fit);

  function drawCards() {
    if (!S || !S.win) return;
    S.win.cards.forEach(function (c, i) {
      var cv = $('card' + i);
      if (!cv) return;
      var cw = cv.clientWidth || 100;
      var k = Math.min(3, window.devicePixelRatio || 1);
      cv.width = Math.round(cw * k); cv.height = Math.round(cw * SP.GH * k);
      var g = cv.getContext('2d');
      g.setTransform(k, 0, 0, k, 0, 0);
      SPDraw.drawRoom(g, c.look, cw, { t: 0.6, night: false });
    });
  }

  function buildCards() {
    var box = $('cards');
    box.innerHTML = '';
    box.style.gridTemplateColumns = 'repeat(' + S.win.cards.length + ', minmax(0, 1fr))';
    S.win.cards.forEach(function (c, i) {
      var el = document.createElement('div');
      el.className = 'card';
      el.innerHTML = '<canvas id="card' + i + '"></canvas><div class="nm"></div>';
      el.querySelector('.nm').textContent = c.name;
      el.addEventListener('click', function () { onGuess(i); });
      box.appendChild(el);
    });
    requestAnimationFrame(drawCards);
  }

  // ------------------------------------------------------------ HUD

  function hud() {
    if (!S || !S.win) return;
    var w = S.win, def = w.def, st = S.st;
    if (game === 'tower') {
      $('hStreet').textContent = st.def.name;
      $('hWin').textContent = def.boss ? 'The Penthouse!' : 'Floor ' + (st.index + 1) + ' of ' + st.def.windows;
    } else if (game === 'daily') {
      $('hStreet').textContent = '📅 Daily ' + DailyRun.date(dailyKey);
      $('hWin').textContent = 'One try. Fewest swipes wins.';
    } else {
      $('hStreet').textContent = st.def.name;
      $('hWin').textContent = 'Window ' + (st.index + 1) + ' of ' + st.def.windows;
    }
    $('hScore').textContent = S.score.toLocaleString('en');
    $('hCoins').parentNode.classList.toggle('hidden', game !== 'street');
    $('hCoins').textContent = S.coins;
    $('ropes').classList.toggle('hidden', game !== 'tower');
    if (game === 'tower') {
      $('ropes').textContent = '🪢'.repeat(S.tower.ropes) + '✂️'.repeat(SP.ROPES - S.tower.ropes);
    }
    var left = SP.timeLeft(S);
    $('waveFill').style.width = (100 * left / w.wave) + '%';
    $('waveText').textContent = w.done ? '' : 'Waves hello in ' + Math.ceil(left) + ' s';
    var rb = $('rivalBar');
    rb.classList.toggle('hidden', !w.rivalAt || !!w.done);
    if (w.rivalAt && !w.done) {
      var rl = Math.max(0, w.rivalAt - w.time);
      $('rivalFill').style.width = (100 * rl / w.rivalAt) + '%';
      $('rivalText').textContent = w.rivalDone ? '🧽 Gus across the street peeked first' : '🧽 Beat Gus across the street: ' + Math.ceil(rl) + ' s';
      rb.classList.toggle('lost', w.rivalDone);
    }
    var sp = $('sponges');
    if (sp.children.length !== w.strokes) {
      sp.innerHTML = '';
      for (var i = 0; i < w.strokes; i++) {
        var d = document.createElement('div');
        d.className = 'sponge';
        d.innerHTML = '<div class="soap"></div>';
        sp.appendChild(d);
      }
    }
    for (var j = 0; j < w.strokes; j++) {
      var el = sp.children[j], soap = el.firstChild;
      var active = w.swiping && j === w.used - 1;
      el.classList.toggle('used', j < w.used && !active);
      soap.style.width = active ? (100 * w.swipeLeft / SP.swipeLength(S)) + '%' : '0%';
      soap.style.opacity = active ? 1 : 0;
    }
    var cb = $('combo');
    cb.classList.toggle('hidden', w.combo < 2);
    cb.textContent = '✨ Combo ×' + w.combo;
    var ear = $('earBtn');
    ear.classList.toggle('hidden', !SP.level(S, 'gossip'));
    ear.disabled = w.gossipUsed || !!w.done;
    var haz = [];
    if (def.pigeons) haz.push('🐦');
    if (def.rain) haz.push('🌧️');
    $('hazards').textContent = haz.join(' ');
  }

  function toast(msg, secs) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    toastT = secs || 2;
  }

  // ------------------------------------------------------------ input

  $('earBtn').addEventListener('click', function () {
    var key = SP.gossip(S);
    if (!key) return;
    view.tip = { key: key, t: 3 };
    SPAudio.pop();
    toast('Psst… look at the ' + LABEL[key] + '!', 2.5);
  });

  $('muteBtn').addEventListener('click', function () {
    $('muteBtn').textContent = SPAudio.toggle() ? '×' : '♪';
  });

  // ------------------------------------------------------------ guessing

  function onGuess(i) {
    if (mode !== 'wipe' || S.win.done) return;
    view.release();
    showResult(SP.guess(S, i));
  }

  function verdict(r, t, quiet) {
    var w = S.win, real = w.cards[w.answer];
    if (r.result === 'right') {
      if (!quiet) SPAudio.right();
      var extra = [];
      if (r.spare) extra.push(r.spare + ' spare swipe' + (r.spare > 1 ? 's' : ''));
      if (r.combo) extra.push('combo ×' + r.combo);
      if (r.rivalBeat) extra.push('beat Gus!');
      t.innerHTML = '<b class="big"></b><span></span>';
      t.querySelector('b').textContent = 'Yes, it\'s ' + real.name + '!';
      t.querySelector('span').textContent = '+' + r.points + ' points' + (extra.length ? ' · ' + extra.join(' · ') : '');
    } else if (r.result === 'wrong') {
      if (!quiet) SPAudio.wrong();
      t.innerHTML = '<b class="big"></b><span></span>';
      t.querySelector('b').textContent = 'Oops! It\'s ' + real.name + '.';
      t.querySelector('span').textContent = w.cards[r.guess].name + ' lives next door.' + (game === 'tower' ? ' A rope snaps!' : '');
      if (game === 'tower' && !quiet) SPAudio.rope();
    } else {
      t.innerHTML = '<b class="big"></b><span></span>';
      t.querySelector('b').textContent = real.name + ' got bored and waved!';
      t.querySelector('span').textContent = game === 'tower' ? 'A rope snaps!' : 'No points this time. Peek a bit quicker next window.';
      if (game === 'tower' && !quiet) SPAudio.rope();
    }
  }

  function showResult(r) {
    var w = S.win;
    var cards = $('cards').children;
    for (var i = 0; i < cards.length; i++) {
      cards[i].classList.toggle('right', i === w.answer);
      cards[i].classList.toggle('wrong', i === r.guess && r.result === 'wrong');
      cards[i].classList.toggle('off', i !== w.answer && i !== r.guess);
    }
    if (ShowMe.on) {               // the film leaves the question about the story out
      SPAudio.right(); reveal();
    } else if (r.result !== 'waved') {
      // Stories: what's going on in there? Answered below the window, before the glass comes off,
      // so the dirty glass stays in view while you think.
      mode = 'story';
      $('spAsk').className = 'sq';
      verdict(r, $('spVerdict'));
      var q = $('spChoices');
      q.innerHTML = '';
      $('spAsk').textContent = 'What\'s going on in there? Bonus up to +' + SP.storyBonus(r.clean);
      w.storyChoices.forEach(function (si, k) {
        var st = SP.STORIES[si], b = document.createElement('button');
        b.className = 'chip';
        b.textContent = st.emoji + ' ' + st.text;
        b.addEventListener('click', function () { onStory(k); });
        q.appendChild(b);
      });
      storyPanel(true);
      $('nextBtn').classList.add('hidden');
    } else {
      verdict(r, $('spVerdict'));
      $('spAsk').textContent = '';
      $('spChoices').innerHTML = '';
      storyPanel(true);
      reveal();
    }
    hud();
  }

  function storyPanel(on) {
    $('storyPanel').classList.toggle('hidden', !on);
    $('cards').classList.toggle('hidden', on);
    $('ask').classList.toggle('hidden', on);
    $('tools').classList.toggle('hidden', on);
  }

  function onStory(k) {
    if (mode !== 'story') return;
    var res = SP.guessStory(S, k), w = S.win, st = SP.STORIES[w.story];
    [].forEach.call($('spChoices').querySelectorAll('.chip'), function (b, i) {
      b.disabled = true;
      b.classList.toggle('right', w.storyChoices[i] === w.story);
      b.classList.toggle('wrong', i === k && !res.right);
    });
    var a = $('spAsk');
    a.className = 'sq ' + (res.right ? 'ok' : 'no');
    a.textContent = res.right ? st.emoji + ' Yes! +' + res.bonus + ' story bonus' : 'Not quite. It was: ' + st.emoji + ' ' + st.text;
    if (res.right) SPAudio.coin(); else SPAudio.dry();
    reveal();
    hud();
  }

  function reveal() {
    mode = 'result';
    view.reveal();
    setTimeout(function () { SPAudio.hello(); }, 350);
    var b = $('nextBtn');
    b.classList.remove('hidden');
    if (game === 'daily') b.textContent = 'See how you did';
    else if (game === 'tower') {
      if (SP.towerFailed(S)) b.textContent = 'Slide back down';
      else b.textContent = S.st.index + 1 < S.st.def.windows ? (S.st.index + 2 === S.st.def.windows ? 'Up to the Penthouse ▲' : 'Up a floor ▲') : 'You made it to the top!';
    } else b.textContent = S.st.index + 1 < S.st.def.windows ? 'Next window' : 'Finish the street';
  }

  $('nextBtn').addEventListener('click', function () {
    SPAudio.pop();
    if (game === 'daily') { dailyEnd(); return; }
    if (game === 'tower' && SP.towerFailed(S)) { towerEnd(false); return; }
    if (SP.nextWindow(S) === 'window') {
      if (game === 'tower') { view.climbUp(); SPAudio.climb(); }
      beginWindow();
    } else if (game === 'tower') towerEnd(true);
    else finishStreet();
  });

  function beginWindow() {
    mode = 'wipe';
    view.setState(S);
    storyPanel(false);
    $('toast').classList.add('hidden');
    $('sponges').innerHTML = '';
    document.body.classList.toggle('night', !!S.win.def.night);
    buildCards();
    hud();
    requestAnimationFrame(fit);
    var d = S.win.def;
    if (d.boss) toast('★ The Penthouse: four look-alikes! ★', 2.4);
    else if (game === 'tower') toast(d.name + (d.pigeons ? ' · pigeons 🐦' : '') + (d.rain ? ' · rain 🌧️' : ''), 1.6);
  }

  // ------------------------------------------------------------ moving pictures before the first window

  // Only the hats differ: wipe where the hat is, look, tap the one with the same hat.
  function film(then) {
    ShowMe.first({ key: 'sp.intro', secs: 8, skipAt: { right: 12, top: 74 }, then: then, script: function* (h) {
      game = 'street'; S = SP.newRun(4); SP.startStreet(S);
      var w = S.win, look = { hat: 'tophat', hair: '#b8461f', glasses: 'round', mouth: 'smile', shirt: '#2e86ab', pet: 'cat', wall: 'clock', room: 1, skin: 1 };
      ['beanie', 'tophat', 'flowers'].forEach(function (hat, i) { w.cards[i].look = Object.assign({}, look, { hat: hat }); w.cards[i].real = i === 1; });
      w.answer = 1; w.grime = w.grime.map(function () { return 1; }); w.ver++;
      show('play'); beginWindow(); $('toast').classList.add('hidden');
      function glass(x, y) { var r = $('glass').getBoundingClientRect(); return { x: r.left + (SPGlass.M + x) * view.u, y: r.top + (SPGlass.M + y) * view.u }; }
      function hat(i) { return function () { var r = $('card' + i).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.width * 0.35 }; }; }
      function put(x, y) { return { px: (SPGlass.M + x) * view.u, py: (SPGlass.M + y) * view.u, x: x, y: y }; }
      yield 0.7;
      yield h.go(function () { return glass(0.1, 0.4); }, 0.6);
      // wipe
      SP.beginSwipe(S); view.down(put(0.1, 0.4)); h.press(true);
      var t = 0;
      yield function (dt) { t += dt; var k = ShowMe.soft(t / 1.1), x = 0.1 + 0.8 * k, y = 0.4 - 0.05 * Math.sin(k * 3.14); view.drag(put(x, y)); h.at(glass(x, y)); return t > 1.1; };
      view.release(); h.press(false); yield 0.25; h.hide();
      // look
      h.ring(function () { return glass(0.5, 0.36); }, 3.4, view.u * 0.17); yield 0.75;
      h.mark(false, hat(0)); SPAudio.dry(); yield 0.5; h.mark(false, hat(2)); SPAudio.dry(); yield 0.6;
      h.ring(hat(1), 1.5, $('card1').clientWidth * 0.24); yield 0.35;
      // tap
      yield h.go($('card1'), 0.55); yield h.tap(function () { onGuess(1); });
      h.hide(); h.mark(true, function () { return glass(0.84, 0.3); }); yield 2;
    } });
  }

  // ------------------------------------------------------------ streets

  function beginStreet() {
    game = 'street';
    SP.startStreet(S);
    show('play');
    beginWindow();
    var d = S.st.def, news = [];
    if (d.pigeons) news.push('pigeons 🐦');
    if (d.rain) news.push('rain 🌧️');
    if (d.rival) news.push('a rival 🧽');
    toast(d.name + (d.night ? ' (night shift)' : '') + (news.length ? ' · ' + news.join(', ') : ''), 2.2);
  }

  function finishStreet() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var out = SP.endStreet(S);
    if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: S.score });
    best = Math.max(best, S.score);
    try {
      localStorage.setItem('sp.best', best);
      localStorage.setItem('sp.run', JSON.stringify({ seed: S.seed, street: S.street, coins: S.coins, score: S.score, up: S.up, stars: S.stars }));
    } catch (e) { /* ignore */ }
    mode = 'shop';
    document.body.classList.remove('night');
    show('shop');
    var right = out.results.filter(function (r) { return r.result === 'right'; }).length;
    var stories = out.results.filter(function (r) { return r.story && r.story.right; }).length;
    var pts = out.results.reduce(function (a, r) { return a + r.points; }, 0);
    $('shopTitle').textContent = out.def.name + (out.stars ? ' sparkles!' : ' is done');
    $('stars').innerHTML = [1, 2, 3].map(function (n) { return '<span class="' + (n <= out.stars ? '' : 'dim') + '">★</span>'; }).join('');
    var hint = out.stars < 2 ? 'Get every window right for 2 stars.' : out.stars < 3 ? 'Average 3 swipes or fewer for 3 stars.' : 'Spotless!';
    $('summary').textContent = right + ' of ' + out.def.windows + ' right · ' + stories + ' stories guessed · ' + pts.toLocaleString('en') + ' points' +
      (out.bonus ? ' · +' + out.bonus + ' bonus coins' : '') + '. ' + hint;
    if (S.street === SP.STREETS.length) $('summary').textContent += ' You cleaned the whole town! Endless Avenue is next.';
    var nd = SP.streetDef(S.street), news = [];
    if (nd.pigeons) news.push('🐦 pigeons');
    if (nd.rain) news.push('🌧️ rain');
    if (nd.rival) news.push('🧽 Gus the rival');
    $('streetBtn').textContent = 'On to ' + nd.name;
    $('nextNews').textContent = news.length ? 'Next street has ' + news.join(', ') : '';
    renderShop();
  }

  function renderShop() {
    $('sCoins').textContent = S.coins;
    var box = $('shopItems');
    box.innerHTML = '';
    Object.keys(SP.UPGRADES).forEach(function (id) {
      var def = SP.UPGRADES[id], lv = SP.level(S, id), cost = SP.upgradeCost(S, id);
      var el = document.createElement('div');
      el.className = 'item';
      el.innerHTML = '<div class="txt"><b></b> <span class="lv"></span><br><span class="d"></span></div><button></button>';
      el.querySelector('b').textContent = def.name;
      el.querySelector('.lv').textContent = def.costs.length > 1 ? 'level ' + lv + '/' + def.costs.length : (lv ? 'owned' : '');
      el.querySelector('.d').textContent = def.desc;
      var b = el.querySelector('button');
      b.textContent = cost === null ? 'Max' : '● ' + cost;
      b.disabled = !SP.canBuy(S, id);
      b.addEventListener('click', function () {
        if (SP.buy(S, id)) { SPAudio.coin(); renderShop(); }
      });
      box.appendChild(el);
    });
  }

  $('streetBtn').addEventListener('click', function () { SPAudio.unlock(); beginStreet(); });

  function show(id) {
    ['title', 'play', 'shop', 'towers', 'end'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
  }

  // ------------------------------------------------------------ tower climbs

  function towerList() {
    mode = 'title';
    show('towers');
    document.body.classList.remove('night');
    var ts = towerSave(), box = $('towerItems');
    box.innerHTML = '';
    SP.TOWERS.forEach(function (t, n) {
      var el = document.createElement('div'), locked = n > ts.unlocked, b = ts.best[n] || 0;
      el.className = 'item tower' + (locked ? ' locked' : '');
      el.innerHTML = '<div class="txt"><b></b><br><span class="d"></span></div><button></button>';
      el.querySelector('b').textContent = (locked ? '🔒 ' : b >= t.floors ? '🏆 ' : '🏙️ ') + t.name;
      el.querySelector('.d').textContent = t.floors + ' floors' + (t.night ? ' · at night' : '') +
        (b ? ' · best: ' + (b >= t.floors ? 'the top!' : 'floor ' + b) : '') + (locked ? ' · reach the top of the one before' : '');
      var btn = el.querySelector('button');
      btn.textContent = locked ? 'Locked' : 'Climb ▲';
      btn.disabled = locked;
      btn.addEventListener('click', function () { startTower(n); });
      box.appendChild(el);
    });
  }

  function startTower(n) {
    SPAudio.unlock();
    film(function () { beginTower(n); });
  }
  function beginTower(n) {
    game = 'tower';
    S = SP.newTower((Math.random() * 1e9) >>> 0, n);
    SP.startStreet(S);
    show('play');
    view.climbUp(); SPAudio.climb();
    beginWindow();
  }

  function towerEnd(top) {
    var ts = towerSave(), n = S.tower.n, reached = top ? S.st.def.windows : S.st.index + 1;
    ts.best[n] = Math.max(ts.best[n] || 0, reached);
    if (top) { ts.unlocked = Math.max(ts.unlocked, Math.min(SP.TOWERS.length - 1, n + 1)); ts.tops = (ts.tops || 0) + 1; }
    save('sp.tower', ts);
    if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: S.score });
    best = Math.max(best, S.score);
    try { localStorage.setItem('sp.best', best); } catch (e) { /* ignore */ }
    mode = 'end';
    document.body.classList.remove('night');
    show('end');
    $('endTitle').textContent = top ? '🏆 Top of ' + S.st.def.name + '!' : '🪢 The ropes snapped';
    $('endBig').textContent = top ? '★ ★ ★' : 'Floor ' + reached + ' of ' + S.st.def.windows;
    $('endText').textContent = S.score.toLocaleString('en') + ' points. ' +
      (top ? (n + 1 < SP.TOWERS.length ? SP.TOWERS[n + 1].name + ' is open now.' : 'You cleaned every tower in town!') : 'Best on this tower: floor ' + ts.best[n] + '.');
    $('endShare').classList.add('hidden');
    $('endAgain').textContent = top && n + 1 < SP.TOWERS.length ? 'Climb ' + SP.TOWERS[n + 1].name : 'Climb again';
    $('endAgain').onclick = function () { startTower(top && n + 1 < SP.TOWERS.length ? n + 1 : n); };
    if (top) SPAudio.right();
  }

  // ------------------------------------------------------------ daily window

  function dailyState() {
    var st = load('daily.' + GAME, null);
    return st && st.scores ? st : DailyRun.fresh();
  }
  function dailyPlayed(k) { return load('sp.dailyTried', '') === k; }

  function refreshDaily() {
    var k = DailyRun.key(), st = dailyState(), s = DailyRun.shown(st, k);
    var played = dailyPlayed(k), sc = st.scores[k];
    $('dailyBtn').textContent = '📅 Daily window ' + DailyRun.date(k);
    var res = played ? (sc ? '✓ Today: ' + swipesText(SP.dailyFromScore(sc)) + '. ' : '✓ Today: missed it. ') : 'Same window for everyone today. One try. ';
    $('dailyLine').textContent = res + (s ? '🔥 ' + s + (s === 1 ? ' day' : ' days') + ' in a row' : 'Play it to start a streak');
    $('dailyShare').classList.toggle('hidden', !played);
  }
  function swipesText(d) {
    if (!d) return 'missed';
    return d.used + (d.used === 1 ? ' swipe' : ' swipes') + ', ' + d.secs.toFixed(1) + ' s to spare';
  }
  function dailyShareText() {
    var k = DailyRun.key(), st = dailyState(), d = SP.dailyFromScore(st.scores[k]), s = DailyRun.shown(st, k);
    var sponges = d ? '🧽'.repeat(Math.max(1, d.used)) : '🙈';
    return TITLE + ' daily ' + DailyRun.date(k) + '\n' + sponges + ' ' + (d ? swipesText(d) : 'the resident waved first') +
      (s ? ' · 🔥' + s : '') + '\nCan you peek with fewer? ' + URL;
  }
  function shareDaily(btn) {
    var text = dailyShareText();
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { btn.textContent = '✓ Copied!'; });
  }

  function startDaily() {
    SPAudio.unlock();
    var k = DailyRun.key();
    if (dailyPlayed(k)) { refreshDaily(); toast('One try a day. Come back tomorrow!'); return; }
    film(function () { beginDaily(k); });
  }
  function beginDaily(k) {
    save('sp.dailyTried', k);                     // a peek at the answer would spoil a retry
    dailyKey = k;
    game = 'daily';
    var seed = DailyRun.seed(GAME, k);
    S = SP.newRun(seed);
    SP.startStreet(S, SP.dailyDef(seed));
    show('play');
    beginWindow();
    toast('Daily window: fewest swipes wins!', 2);
  }

  function dailyEnd() {
    var done = S.win.done, score = SP.dailyScore(done);
    var st = dailyState(), r = DailyRun.record(st, dailyKey, score);
    save('daily.' + GAME, st);
    if (window.Mailbox) Mailbox.dailyDone(); // a miss counts too: one try a day
    if (window.Leaderboard && Leaderboard.poll) Leaderboard.poll();   // reads daily.squeakypeek for today's board
    mode = 'end';
    document.body.classList.remove('night');
    show('end');
    $('endTitle').textContent = '📅 Daily window ' + DailyRun.date(dailyKey);
    $('endBig').textContent = score ? '🧽'.repeat(Math.max(1, done.used)) : '🙈';
    $('endText').textContent = (score ? 'You peeked with ' + swipesText(SP.dailyFromScore(score)) + '.' : 'Not this time.') +
      ' 🔥 ' + r.streak + (r.streak === 1 ? ' day' : ' days') + ' in a row. Tap 🏆 to see who used the fewest swipes today.';
    $('endShare').classList.remove('hidden');
    $('endShare').textContent = '📤 Share';
    $('endShare').onclick = function () { shareDaily($('endShare')); };
    $('endAgain').textContent = 'Back to the street';
    $('endAgain').onclick = titleScreen;
    if (score) SPAudio.right();
  }

  // ------------------------------------------------------------ title

  function savedRun() {
    try { return JSON.parse(localStorage.getItem('sp.run') || 'null'); } catch (e) { return null; }
  }

  function titleScreen() {
    mode = 'title';
    document.body.classList.remove('night');
    show('title');
    var saved = savedRun();
    $('contBtn').classList.toggle('hidden', !saved);
    if (saved) $('contStreet').textContent = SP.streetDef(saved.street).name;
    $('bestLine').textContent = best ? 'Best score: ' + best.toLocaleString('en') : 'Eight streets to clean. Then it never ends.';
    refreshDaily();
    // title art: a half-wiped window
    var c = $('titleArt'), k = Math.min(3, window.devicePixelRatio || 1), w = 230;
    c.width = w * k; c.height = Math.round(w * SP.GH * k);
    var g = c.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0);
    var look = SP.makeResident(SP.rng(12));
    look.hat = 'tophat'; look.glasses = 'round'; look.pet = 'cat'; look.mouth = 'mustache';
    SPDraw.drawRoom(g, look, w, { t: 1, story: 'cake' });
    var fog = document.createElement('canvas');
    fog.width = c.width; fog.height = c.height;
    var f = fog.getContext('2d');
    f.fillStyle = '#dde6ea'; f.fillRect(0, 0, fog.width, fog.height);
    f.globalCompositeOperation = 'destination-out';
    f.lineCap = 'round'; f.lineWidth = 46 * k;
    f.beginPath(); f.moveTo(30 * k, 135 * k); f.bezierCurveTo(90 * k, 80 * k, 150 * k, 150 * k, 205 * k, 75 * k); f.stroke();
    f.beginPath(); f.moveTo(25 * k, 270 * k); f.lineTo(95 * k, 268 * k); f.stroke();
    f.beginPath(); f.moveTo(180 * k, 240 * k); f.lineTo(215 * k, 250 * k); f.stroke();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(fog, 0, 0);
  }

  $('startBtn').addEventListener('click', function () {
    SPAudio.unlock();
    try { localStorage.removeItem('sp.run'); } catch (e) { /* ignore */ }
    film(function () { S = SP.newRun(window.BOARD_SEED || (Math.random() * 1e9) >>> 0); beginStreet(); });
  });
  $('contBtn').addEventListener('click', function () { SPAudio.unlock(); film(carryOn); });
  function carryOn() {
    var sv = savedRun();
    S = SP.newRun(sv.seed);
    S.street = sv.street; S.coins = sv.coins; S.score = sv.score; S.up = sv.up || {}; S.stars = sv.stars || [];
    beginStreet();
  }
  $('towerBtn').addEventListener('click', function () { SPAudio.unlock(); towerList(); });
  $('towerBack').addEventListener('click', titleScreen);
  $('dailyBtn').addEventListener('click', startDaily);
  $('dailyShare').addEventListener('click', function () { shareDaily($('dailyShare')); });
  $('homeBtn').addEventListener('click', function () {
    view.release();
    if (game === 'street' && S && S.st) {     // a street in progress restarts from its first window
      try { localStorage.setItem('sp.run', JSON.stringify({ seed: S.seed, street: S.street, coins: S.coins, score: S.score - S.st.results.reduce(function (a, r) { return a + r.points; }, 0), up: S.up, stars: S.stars })); } catch (e) { /* ignore */ }
    }
    titleScreen();
  });

  // ------------------------------------------------------------ loop

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (S && S.win && (mode === 'wipe' || mode === 'story' || mode === 'result')) {
      if (mode === 'wipe') {
        if (SP.tick(S, dt)) { view.release(); showResult(S.win.done); }
        view.takeEvents().forEach(function (e) {
          if (e.type === 'pigeon') toast('🐦 A pigeon! Splat on the ' + LABEL[e.key] + '.', 1.8);
          if (e.type === 'rival') { toast('🧽 Gus peeked first! No rival bonus.', 1.8); SPAudio.rival(); }
        });
      }
      if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.add('hidden'); }
      view.frame(dt);
      if (mode === 'wipe') hud();
    }
    requestAnimationFrame(frame);
  }

  titleScreen();
  requestAnimationFrame(frame);

  // for automated screenshots / debugging
  window.SPGame = {
    state: function () { return S; }, mode: function () { return mode; }, view: view,
    startTower: startTower, startDaily: startDaily
  };
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return S && /wipe|story|result|shop/.test(mode) ? S.score : null; };
})();
