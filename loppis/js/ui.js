/* Flea Market Crates screen. Rules live in rules.js, the level grid and stars in shell.js;
   this file draws the table for a level or for today's crates and saves the daily. */
(function () {
  'use strict';
  var R = window.LoppisRules, P = window.LOPPIS_PUZZLES;
  var $ = function (id) { return document.getElementById(id); };
  var today = R.dayNumber(new Date());
  var p = null, st = null, picked = [], daily = false, shell = null, save = null, firstHelp = false;

  shell = window.Shell({
    levels: P.levels.length, extra: P.extra.length, expertStars: 63, expertRule: 'Only two coins',
    start: function (i) { daily = false; p = R.levelFor(i, P); begin(R.newState(p)); },
    home: function () { if (shell) title(); }
  });
  save = shell.save;
  save.stats = save.stats || R.newStats();

  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.add('hidden'); }, 1600);
  }
  function buzz(ms) { if (navigator.vibrate) navigator.vibrate(ms); }

  // ---------- title ----------
  function title() {
    daily = false;
    var done = save.state && save.state.day === today && save.state.done;
    $('dailyBtn').textContent = done ? '✅ Today’s crates' : '📅 Today’s crates';
    $('streak').textContent = R.currentStreak(save.stats, today);
  }
  function openDaily() {
    if (R.dayNumber(new Date()) !== today) { location.reload(); return; }
    daily = true;
    p = R.puzzleFor(today, P.daily);
    if (!R.fits(p, save.state)) save.state = R.newState(p);
    $('lvl').textContent = 'Today’s crates';
    shell.show('play');
    begin(save.state);
  }

  // ---------- a round ----------
  function begin(state) {
    st = state; picked = [];
    $('play').classList.toggle('day', daily);
    $('sub').textContent = daily ? '#' + today + ' · ' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
    window.scrollTo(0, 0);
    if (!save.seenHelp) { save.seenHelp = true; firstHelp = true; shell.store(); $('help').classList.remove('hidden'); }
    render();
    if (daily && st.done) showDay();
  }

  function crate(g, lost) {
    var d = document.createElement('div');
    d.className = 'crate lv' + g.level + (lost ? ' lost' : '');
    d.innerHTML = '<b>' + R.EMOJI[g.level] + ' ' + g.name + '</b><span>' + g.words.join(', ') + '</span>';
    return d;
  }

  function render() {
    var crates = $('crates'); crates.innerHTML = '';
    st.found.forEach(function (gi) { crates.appendChild(crate(p.groups[gi])); });
    // A lost day shows the answers. A lost level keeps them secret, since it can be tried again.
    if (daily && st.done && !st.won) p.groups.forEach(function (g, gi) { if (st.found.indexOf(gi) < 0) crates.appendChild(crate(g, true)); });

    var table = $('table'); table.innerHTML = '';
    if (!st.done) st.order.forEach(function (w) {
      var b = document.createElement('button'), on = picked.indexOf(w) >= 0;
      b.className = 'tile' + (w.length > 6 ? ' long' : '') + (on ? ' sel' : '');
      b.setAttribute('aria-pressed', on);
      b.textContent = w;
      b.onclick = function () { tap(w); };
      table.appendChild(b);
    });
    var coins = '';
    for (var i = 0; i < p.coins; i++) coins += i < p.coins - st.mistakes ? '🪙' : '<i>🪙</i>';
    $('coins').innerHTML = 'Coins left ' + coins;
    $('actions').classList.toggle('hidden', st.done);
    $('coins').classList.toggle('hidden', st.done);
    $('lead').classList.toggle('hidden', st.found.length > 0 || st.done);
    $('btn-pack').disabled = picked.length !== 4;
  }

  function tap(w) {
    var i = picked.indexOf(w);
    if (i >= 0) picked.splice(i, 1);
    else if (picked.length < 4) picked.push(w);
    buzz(8); render();
  }

  function pack() {
    if (picked.length !== 4) return;
    var r = R.guess(p, st, picked);
    if (r.repeat) { toast('You already tried that crate'); return; }
    if (r.correct !== undefined) { picked = []; buzz(30); toast(['Great find!', 'Nicely packed!', 'Spot on!', 'What a haul!'][st.found.length - 1]); }
    else {
      buzz([40, 40, 40]);
      $('table').classList.remove('shake'); void $('table').offsetWidth; $('table').classList.add('shake');
      toast(r.lost ? 'Out of coins!' : r.oneAway ? 'Almost! One word is wrong.' : 'No, those don’t belong together.');
      if (daily) DayClock.add(30);
    }
    if (st.done) picked = [];
    render();
    if (daily) {
      if (st.done) endDay();
      shell.store();
    } else if (st.won) shell.win(R.starsFor(st.mistakes), '');
    else if (st.done) shell.fail('You packed ' + st.found.length + ' of 4 crates. Try again!');
  }

  // ---------- today's crates ----------
  function endDay() {
    if (st.won) DayClock.finish();
    R.finish(save.stats, today, st.won, st.mistakes);
    showDay();
    if (window.Mailbox) { Mailbox.finished(); Mailbox.dailyDone(); } // the round is over
  }
  function share() { return R.shareText(st, R.currentStreak(save.stats, today)); }
  function showDay() {
    $('result').classList.add('show');
    $('resTitle').textContent = st.won ? (st.mistakes === 0 ? 'Perfect haul! 🧺' : 'All crates packed! 🧺') : 'Out of coins, come back tomorrow';
    $('res-time').innerHTML = st.won ? DayClock.resultHtml('Each mistake costs 30 s') : '';
    $('res-share').textContent = share();
    $('res-stats').innerHTML = statsHtml();
  }

  function statsHtml() {
    var s = save.stats;
    var pct = s.played ? Math.round(100 * s.won / s.played) : 0;
    return [[s.played, 'Played'], [pct + '%', 'Solved'], [R.currentStreak(s, today), 'Streak 🔥'], [s.best, 'Best streak']]
      .map(function (x) { return '<div><b>' + x[0] + '</b><small>' + x[1] + '</small></div>'; }).join('');
  }
  function openStats() {
    $('stats-row').innerHTML = statsHtml();
    var m = save.stats.mistakes, max = Math.max(1, Math.max.apply(null, m));
    $('dist').innerHTML = m.map(function (n, i) {
      return '<div class="bar"><span>' + i + '</span><div style="width:' + (8 + 80 * n / max) + '%">' + n + '</div></div>';
    }).join('');
    $('stats').classList.remove('hidden');
  }

  function tick() {
    var now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    var s = Math.max(0, Math.floor((mid - now) / 1000));
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    $('countdown').textContent = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
    if (R.dayNumber(now) !== today && daily && st.done) location.reload();
  }

  $('dailyBtn').onclick = openDaily;
  $('btn-levels').onclick = shell.home;
  $('btn-pack').onclick = pack;
  $('btn-clear').onclick = function () { picked = []; render(); };
  $('btn-shuffle').onclick = function () { st.order = R.shuffle(st.order, Math.random); if (daily) shell.store(); render(); };
  $('btn-help').onclick = function () { $('help').classList.remove('hidden'); };
  $('btn-stats').onclick = openStats;
  $('btn-share').onclick = function () {
    var text = share() + '\nhttps://kallejandersson.github.io/loppis/';
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Copied!'); }, function () { toast('Could not copy'); });
  };
  Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) {
    b.onclick = function () {
      b.closest('.modal').classList.add('hidden');
      if (firstHelp) { firstHelp = false; shell.restartClock(); } // reading the rules is not play time
    };
  });
  DayClock.watch(function () { return daily && !st.done; }, 'sub', ['help']);
  title(); tick(); setInterval(tick, 1000);
})();
