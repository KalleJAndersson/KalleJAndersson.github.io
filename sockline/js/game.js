/*
 * Sock Line: screens, input and animation.
 * All game rules live in rules.js (global SL); this file only shows them.
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var app = $('app'), grid = $('grid');
  var SAVE = 'sockline.save';

  var run = null;          // SL.newRun
  var day = null;          // SL.newDay state
  var summed = null;       // the day whose score is in run.score already
  var collection = [];     // lost socks
  var best = 0;
  var mode = 'title';      // title | intro | play | anim | result | week | collection
  var rollTimer = null;    // pending roll-back after a mismatch
  var busy = {};           // cells that are moving (gust)
  var peeking = false;
  var last = 0;

  // ------------------------------------------------------------ save

  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(SAVE) || 'null');
      if (d) { run = d.run || null; collection = d.collection || []; best = d.best || 0; }
    } catch (e) { /* storage blocked or broken: start fresh */ }
  }
  function save() {
    try { localStorage.setItem(SAVE, JSON.stringify({ run: run, collection: collection, best: best })); } catch (e) { /* ignore */ }
  }

  // ------------------------------------------------------------ helpers

  function show(id) {
    ['title', 'intro', 'result', 'week', 'collection'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
  }
  function buzz(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* ignore */ } }

  var toastTimer = null;
  function toast(text, cls) {
    var t = $('toast');
    t.textContent = text; t.className = 'show ' + (cls || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = ''; }, 1300);
  }

  function hud() {
    if (!run) return;
    $('dayLabel').textContent = (run.expert ? '🎓 ' : '') + SL.season(run.week).icon + ' ' + SL.DAYS[run.day].name + (run.week > 1 ? ' · Week ' + run.week : '');
    $('scoreLabel').textContent = run.score + (day ? day.score : 0);
    $('pins').textContent = run.pins;
    document.querySelectorAll('.power').forEach(function (b) {
      var k = b.dataset.kind;
      b.querySelector('.n').textContent = run.powers[k];
      b.disabled = !run.powers[k] || mode !== 'play' || peeking;
    });
  }

  // ------------------------------------------------------------ basket

  function cellEl(i) { return grid.children[i]; }

  function buildBasket() {
    var n = day.cells.length, cols = SL.gridCols(n), rows = Math.ceil(n / cols);
    grid.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
    grid.style.gridTemplateRows = 'repeat(' + rows + ', 1fr)';
    grid.innerHTML = '';
    for (var i = 0; i < n; i++) {
      var b = document.createElement('button');
      b.className = 'cell';
      b.setAttribute('aria-label', 'Rolled-up sock');
      b.innerHTML = '<div class="card"><div class="back">' + SOCKS.back + '</div><div class="face"></div></div>';
      b.addEventListener('pointerdown', onTap.bind(null, i));
      grid.appendChild(b);
      paintFace(i);
    }
    document.querySelectorAll('.slots').forEach(function (s) { s.innerHTML = ''; });
  }

  function paintFace(i) {
    var id = day.cells[i];
    cellEl(i).querySelector('.face').innerHTML = SOCKS.svg(day.socks[id].look);
  }

  function setUp(i, up) { cellEl(i).classList.toggle('up', up); }

  // ------------------------------------------------------------ washing line

  function slotFor(n) {
    var line = n < 6 ? $('line1') : $('line2');
    return line.querySelector('.slots');
  }

  function hangPair(look, n) {
    var slots = slotFor(n);
    var el = document.createElement('div');
    el.className = 'slot new';
    el.innerHTML = '<span class="peg l"></span><span class="peg r"></span>' +
      SOCKS.svg(look, { flip: true }) + SOCKS.svg(look);
    // follow the sag of the rope (the rope is a curve, the slots a row)
    var x = ((n % 6) + 0.5) / 6;
    el.style.top = (4 * 7 * x * (1 - x)) + 'px';
    slots.appendChild(el);
    setTimeout(function () { el.classList.remove('new'); }, 1700);
    return el;
  }

  /** Fly two socks from the basket up to the next free spot on the line. */
  function flyToLine(ids, done) {
    var n = day.pegged.length - 1;
    var look = day.socks[ids[0]].look;
    // Measure where the pair will hang by placing it invisibly first.
    var slot = hangPair(look, n);
    slot.style.visibility = 'hidden';
    var targets = slot.querySelectorAll('.sock');
    var flyers = ids.map(function (id, k) {
      var from = cellEl(day.cells.indexOf(id)).querySelector('.face .sock').getBoundingClientRect();
      var to = targets[k].getBoundingClientRect();
      var f = document.createElement('div');
      f.className = 'flyer';
      f.style.left = from.left + 'px'; f.style.top = from.top + 'px';
      f.style.width = from.width + 'px'; f.style.height = from.height + 'px';
      f.innerHTML = SOCKS.svg(look, { flip: k === 0 });
      document.body.appendChild(f);
      var dx = to.left - from.left, dy = to.top - from.top, s = to.width / from.width;
      var anim = f.animate([
        { transform: 'translate(0,0) scale(1) rotate(0)' },
        { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 40) + 'px) scale(' + (1 + s) / 2 + ') rotate(' + (k ? 20 : -20) + 'deg)', offset: 0.55 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ') rotate(0)' }
      ], { duration: 520, easing: 'ease-in-out', fill: 'forwards' });
      f.style.transformOrigin = '0 0';
      return { el: f, anim: anim };
    });
    ids.forEach(function (id) { cellEl(day.cells.indexOf(id)).classList.add('done'); });
    flyers[0].anim.onfinish = function () {
      flyers.forEach(function (f) { f.el.remove(); });
      slot.style.visibility = '';
      slot.classList.remove('new'); void slot.offsetWidth; slot.classList.add('new');
      if (done) done();
    };
  }

  // ------------------------------------------------------------ input

  function onTap(i, e) {
    if (e) e.preventDefault();
    SFX.unlock();
    if (mode !== 'play' || peeking || busy[i]) return;
    if (rollTimer) { clearTimeout(rollTimer); rollBack(); }
    var ev = SL.flip(day, i);
    if (ev.type === 'ignored') return;
    setUp(i, true);
    SFX.flip();
    if (ev.type === 'match') {
      buzz(15);
      mode = 'anim';
      var streak = ev.streak;
      setTimeout(function () {
        SFX.peg(streak);
        flyToLine(ev.ids, function () {
          toast('+' + ev.points + (streak > 1 ? '  ×' + Math.min(5, streak) + ' streak!' : ''), 'good');
          if (ev.cleared) dayOver(); else mode = 'play';
          hud();
        });
      }, 260);
    } else if (ev.type === 'mismatch') {
      var cells = ev.ids.map(function (id) { return day.cells.indexOf(id); });
      cells.forEach(function (c) { cellEl(c).classList.add('shake'); if (ev.slip) cellEl(c).classList.add('slip'); });
      if (ev.slip) { SFX.slip(); toast('Slip! You had seen its partner.', 'bad'); buzz([20, 40, 20]); }
      else setTimeout(SFX.miss, 120);
      rollTimer = setTimeout(rollBack, ev.slip ? 1300 : 1000);
      if (ev.mischief) setTimeout(playMischief.bind(null, ev.mischief), 350);
    }
    hud();
  }

  function rollBack() {
    rollTimer = null;
    day.up.forEach(function (id) {
      var c = day.cells.indexOf(id);
      setUp(c, false);
      cellEl(c).classList.remove('shake', 'slip');
    });
    grid.querySelectorAll('.shake,.slip').forEach(function (el) { el.classList.remove('shake', 'slip'); });
    SL.rollBack(day);
    SFX.roll();
  }

  function usePower(kind) {
    SFX.unlock();
    if (mode !== 'play' || peeking || !run.powers[kind]) return;
    if (rollTimer) { clearTimeout(rollTimer); rollBack(); }
    var ev = SL.usePower(day, kind);
    if (!ev) return;
    run.powers[kind]--;
    if (kind === 'sun') { SFX.sun(); toast('The sun pushes the cloud back', 'good'); }
    if (kind === 'peek') {
      peeking = true;
      SFX.flip();
      for (var i = 0; i < day.cells.length; i++) if (!day.done[day.cells[i]]) setUp(i, true);
      setTimeout(function () {
        for (var j = 0; j < day.cells.length; j++) if (!day.done[day.cells[j]]) setUp(j, false);
        SFX.roll(); peeking = false; hud();
      }, 1500);
    }
    if (kind === 'dog') {
      SFX.woof(); mode = 'anim';
      ev.ids.forEach(function (id) { setUp(day.cells.indexOf(id), true); });
      toast('Rex found a pair!', 'good');
      setTimeout(function () {
        SFX.peg(1);
        flyToLine(ev.ids, function () { if (ev.cleared) dayOver(); else mode = 'play'; hud(); });
      }, 600);
    }
    save();
    hud();
  }
  document.querySelectorAll('.power').forEach(function (b) {
    b.addEventListener('click', function () { usePower(b.dataset.kind); });
  });

  // ------------------------------------------------------------ wind and rain

  function animateGust(cells) {
    SFX.gust();
    app.classList.add('windy');
    toast('Whoosh! The wind rolls two socks', '');
    animateMoves([[cells[0], cells[1]], [cells[1], cells[0]]], 900, function () { app.classList.remove('windy'); });
  }

  /** Roll socks from cell to cell. moves = [[from, to], ...]; the rules have already moved them. */
  function animateMoves(moves, dur, done) {
    var anim = null;
    moves.forEach(function (m, k) {
      var el = cellEl(m[0]), ra = el.getBoundingClientRect(), rb = cellEl(m[1]).getBoundingClientRect();
      var dx = rb.left - ra.left, dy = rb.top - ra.top, lift = k % 2 ? 30 : -30, turn = k % 2 ? -1 : 1;
      busy[m[0]] = true;
      el.style.zIndex = 3;
      anim = el.animate([{ transform: 'translate(0,0) rotate(0)' },
        { transform: 'translate(' + dx / 2 + 'px,' + (dy / 2 + lift) + 'px) rotate(' + 200 * turn + 'deg)' },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + 360 * turn + 'deg)' }], { duration: dur, easing: 'ease-in-out' });
    });
    if (!anim) { if (done) done(); return; }
    anim.onfinish = function () {
      moves.forEach(function (m) { paintFace(m[0]); paintFace(m[1]); cellEl(m[0]).style.zIndex = ''; delete busy[m[0]]; });
      if (done) done();
    };
  }

  // 20 Dec: something naughty happens after a wrong pair (see SL.SEASONS)
  function playMischief(m) {
    if (!day || day.over) return;
    if (m.type === 'thunder') {
      SFX.thunder(); buzz([60, 40, 60]);
      app.classList.add('thunder');
      setTimeout(function () { app.classList.remove('thunder'); }, 700);
      toast('⛈️ Thunder! The cloud jumps ' + m.secs + 's closer', 'bad');
      skyUpdate();
      return;
    }
    var who = m.type === 'kitten' ? '🐈' : '🐦';
    if (m.type === 'kitten') { SFX.meow(); toast('🐈 The kitten swapped two socks!', 'bad'); }
    else { SFX.caw(); toast('🐦 The magpie shuffled a row!', 'bad'); }
    var first = cellEl(m.moves[0][0]), r = first.getBoundingClientRect(), pet = document.createElement('div');
    pet.className = 'pet'; pet.textContent = who;
    pet.style.left = (r.left + r.width / 2) + 'px'; pet.style.top = (r.top - 10) + 'px';
    document.body.appendChild(pet);
    setTimeout(function () { pet.remove(); }, 1200);
    animateMoves(m.moves, 750);
  }

  function skyUpdate() {
    var p = Math.min(1, day.time / day.rainTime);
    var sky = $('sky').getBoundingClientRect();
    var endX = sky.width - 120;
    $('cloud').style.transform = 'translateX(' + (4 + p * (endX - 4)) + 'px)';
    var left = Math.max(0, Math.ceil(day.rainTime - day.time));
    $('timeLeft').textContent = left + 's';
    $('cloud').classList.toggle('dark', left <= 10);
  }

  function loop(now) {
    var dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    if (day && (mode === 'play' || mode === 'anim') && !document.hidden) {
      var evs = SL.tick(day, dt);
      evs.forEach(function (e) {
        if (e.type === 'gust') animateGust(e.cells);
        if (e.type === 'rain') rainedOff();
      });
      skyUpdate();
    }
    requestAnimationFrame(loop);
  }

  function rainedOff() {
    mode = 'result';
    if (rollTimer) { clearTimeout(rollTimer); rollTimer = null; }
    app.classList.add('raining');
    SFX.rain();
    toast('Rain! Bring the washing in!', 'bad');
    setTimeout(function () { app.classList.remove('raining'); showResult(); }, 2200);
  }

  function dayOver() {
    mode = 'result';
    setTimeout(showResult, 700);
  }

  // ------------------------------------------------------------ screens

  function startDay() {
    if (!run) run = SL.newRun((Math.random() * 1e9) >>> 0);
    day = SL.startDay(run);
    save();
    var info = day.info;
    $('introWeek').textContent = info.seasonIcon + ' Week ' + run.week + ' · ' + info.season;
    $('introDay').textContent = info.name;
    // Grandma from Grandma's Quilt has knitted the socks, and tells about the day.
    $('introNote').textContent = ''; $('introNote').appendChild(Granny.card(info.note + (info.mischief.length ? ' ' + info.seasonNote : ''), Granny.look('start')));
    $('introSocks').textContent = info.pairs + ' pairs + ' + (info.odd === 1 ? 'one odd sock' : info.odd + ' odd socks') + ' · rain in ' + day.rainTime + 's';
    $('introGoals').innerHTML = ['Every pair on the line', 'At most 1 slip', 'Done with a third of the time left']
      .map(function (g) { return '<li>' + g + '</li>'; }).join('');
    buildBasket();
    skyUpdate();
    mode = 'intro';
    show('intro');
    hud();
  }

  function play() {
    SFX.unlock(); SFX.click();
    show(null);
    mode = 'play';
    hud();
  }

  function showResult() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var f = SL.finishDay(run, day);
    summed = day;
    var res = f.result;
    var found = res.stars > 0 ? SL.collect(collection, res.oddSocks) : [];
    if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: run.score });
    if (run.score > best) best = run.score;
    $('resTitle').textContent = day.cleared ? (res.stars === 3 ? 'Perfectly pegged!' : 'All on the line!') : 'Rained off!';
    $('stars').innerHTML = [0, 1, 2].map(function (i) { return '<span class="' + (i < res.stars ? '' : 'off') + '">★</span>'; }).join('');
    for (var i = 0; i < res.stars; i++) setTimeout(SFX.star.bind(null, i), 250 + i * 250);
    $('resGoals').innerHTML = res.goals.map(function (g) { return '<li class="' + (g.ok ? 'ok' : 'no') + '">' + g.text + '</li>'; }).join('');
    $('resGran').textContent = ''; $('resGran').appendChild(Granny.card(Granny.say('socks', day.cleared ? 'win' : 'lose'), Granny.look(day.cleared ? 'win' : 'lose')));
    $('resScore').innerHTML =
      ln(day.pegged.length + ' pairs pegged', res.matchPoints) +
      (res.timeBonus ? ln(Math.round(res.timeLeft) + 's of sunshine left', res.timeBonus) : '') +
      (res.starBonus ? ln('Star bonus', res.starBonus) : '') +
      (day.expert ? ln('🎓 Expert, double points', res.total / 2) : '') +
      '<div class="ln tot"><span>Day total</span><span>' + res.total + '</span></div>' +
      '<div class="ln"><span>Clothespins earned</span><span><span class="pin"></span>' + res.pins + '</span></div>';
    var fd = $('found');
    if (found.length) {
      fd.innerHTML = found.map(function (e) {
        return SOCKS.svg(e.look) + '<div>Lost sock found!<b>“' + e.name + '”</b>Added to your collection (' + collection.length + '/' + SL.LOST_SOCKS.length + ').</div>';
      }).join('');
      fd.classList.remove('hidden');
      setTimeout(SFX.lost, 1100);
    } else if (!day.cleared) {
      fd.innerHTML = '<div>The odd sock got soggy and slipped away. Clear the day to catch it next time.</div>';
      fd.classList.remove('hidden');
    } else fd.classList.add('hidden');
    $('nextBtn').textContent = f.weekDone ? 'See the week' : 'Next day: ' + SL.DAYS[run.day + 1].name;
    $('nextBtn').dataset.week = f.weekDone ? '1' : '';
    // A turn = two socks. Without the slips you would have needed that many fewer.
    var turns = Math.ceil(day.flips / 2), smart = { level: (day.expert ? 'x' : '') + 'w' + day.week + '-d' + (day.day + 1), won: day.cleared,
      perfect: { you: turns, best: turns - day.slips, unit: 'turns', note: 'with the same luck' } };
    day = null;
    save();
    renderShop();
    show('result');
    if (window.Smart) Smart.result($('resSmart'), smart);
    hud();
  }
  function ln(a, b) { return '<div class="ln"><span>' + a + '</span><span>+' + b + '</span></div>'; }

  var ICONS = { sun: '☀', peek: '👀', dog: '🐕' };
  function renderShop() {
    $('shopPins').textContent = run.pins;
    $('shop').innerHTML = Object.keys(SL.POWERS).map(function (k) {
      var p = SL.POWERS[k];
      return '<div class="item"><span class="ico">' + ICONS[k] + '</span><div class="txt"><b>' + p.name + ' (' + run.powers[k] + '/' + SL.MAX_POWER + ')</b>' + p.desc + '</div>' +
        '<button data-buy="' + k + '"' + (SL.canBuy(run, k) ? '' : ' disabled') + '><span class="pin"></span>' + p.price + '</button></div>';
    }).join('');
    $('shop').querySelectorAll('[data-buy]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (SL.buy(run, b.dataset.buy)) { SFX.coin(); save(); renderShop(); hud(); }
      });
    });
  }

  function next() {
    SFX.click();
    if ($('nextBtn').dataset.week) return showWeek();
    SL.nextDay(run);
    startDay();
  }

  function showWeek() {
    var total = 0;
    $('weekDays').innerHTML = SL.DAYS.map(function (d, i) {
      var st = run.stars[i] || 0; total += st;
      return '<span>' + d.name + '</span><span class="st">' + '★★★'.slice(0, st) + '<span style="opacity:.25">' + '★★★'.slice(0, 3 - st) + '</span></span>';
    }).join('');
    $('weekTitle').textContent = 'Week ' + run.week + ' is dry!';
    $('weekText').textContent = total + ' of 21 stars. Score so far: ' + run.score + '. ' +
      (total === 21 ? 'Not a single sock out of place. Next week the rain comes a little sooner.' :
        'Next week the rain comes a little sooner, and the near-twins get sneakier.');
    mode = 'week';
    show('week');
  }

  function renderCollection() {
    $('colGrid').innerHTML = SL.LOST_SOCKS.map(function (name, i) {
      var e = collection[i];
      return e ? '<div class="lost">' + SOCKS.svg(e.look) + name + '</div>' : '<div class="lost locked">?</div>';
    }).join('');
  }

  function titleScreen() {
    mode = 'title';
    var looks = [{ color: 'red', accent: 'white', pattern: 'stripes', length: 'knee' },
      { color: 'teal', accent: 'mustard', pattern: 'dots', length: 'crew' },
      { color: 'purple', accent: 'white', pattern: 'hearts', length: 'knee' }];
    $('titleArt').innerHTML = looks.map(function (l) { return SOCKS.svg(l); }).join('');
    var inRun = run && (run.day > 0 || run.week > 1);
    $('startBtn').textContent = inRun ? 'Continue: ' + SL.DAYS[run.day].name + (run.week > 1 ? ', week ' + run.week : '') : 'Hang out the washing';
    $('newBtn').classList.toggle('hidden', !inRun);
    $('colCount').textContent = '(' + collection.length + '/' + SL.LOST_SOCKS.length + ')';
    show('title');
  }

  $('startBtn').addEventListener('click', function () { SFX.unlock(); SFX.click(); startDay(); });
  $('newBtn').addEventListener('click', function () { SFX.click(); run = null; startDay(); });
  // Expert week: a new run, so a week that is under way asks for a second tap.
  var sureUntil = 0;
  if (window.Smart) Smart.expert($('expertBtn'), { min: 1000, unit: 'points', rule: 'Rain comes sooner, more near-twins, double points', label: '🎓 New expert week', on: function () {
    SFX.unlock(); SFX.click();
    if (run && (run.day > 0 || run.week > 1) && Date.now() > sureUntil) {
      sureUntil = Date.now() + 4000;
      $('expertBtn').textContent = 'This ends your week. Tap again to start';
      return;
    }
    run = SL.newRun((Math.random() * 1e9) >>> 0);
    run.expert = true;
    startDay();
  } });
  $('goBtn').addEventListener('click', play);
  $('nextBtn').addEventListener('click', next);
  $('weekBtn').addEventListener('click', function () { SFX.click(); SL.nextDay(run); startDay(); });
  $('colBtn').addEventListener('click', function () { SFX.click(); renderCollection(); mode = 'collection'; show('collection'); });
  $('colClose').addEventListener('click', function () { SFX.click(); titleScreen(); });
  $('muteBtn').addEventListener('click', function () { $('muteBtn').style.opacity = SFX.toggle() ? 0.4 : 1; });
  $('muteBtn').style.opacity = SFX.isMuted() ? 0.4 : 1;

  // Debug/test hook: lets the screenshot script peek at the state.
  window.SockLine = { get day() { return day; }, get run() { return run; }, tap: function (i) { onTap(i); } };

  load();
  // A day in progress can't be resumed (the basket would be known), so it restarts.
  titleScreen();
  hud();
  requestAnimationFrame(function (t) { last = t; loop(t); });
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return run ? run.score + (day && day !== summed ? day.score : 0) : null; };
})();
