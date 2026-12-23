/* Loppislådan screen. Rules live in rules.js; this file only draws and saves. */
(function () {
  'use strict';
  var R = window.LoppisRules, KEY = 'loppis.v1';
  var today = R.dayNumber(new Date());
  var p = R.puzzleFor(today, window.LOPPIS_PUZZLES);
  var save = load();
  if (!save.state || save.state.day !== today) save.state = R.newState(p);
  var st = save.state, picked = [];
  var $ = function (id) { return document.getElementById(id); };

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.stats) return s; } catch (e) {}
    return { stats: R.newStats(), state: null, seenHelp: false };
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.add('hidden'); }, 1600);
  }
  function buzz(ms) { if (navigator.vibrate) navigator.vibrate(ms); }

  function crate(g, lost) {
    var d = document.createElement('div');
    d.className = 'crate lv' + g.level + (lost ? ' lost' : '');
    d.innerHTML = '<b>' + R.EMOJI[g.level] + ' ' + g.name + '</b><span>' + g.words.join(', ') + '</span>';
    return d;
  }

  function render() {
    var dateText = new Date().toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' });
    $('sub').textContent = '#' + today + ' · ' + dateText;
    $('streak').textContent = R.currentStreak(save.stats, today);
    var crates = $('crates'); crates.innerHTML = '';
    st.found.forEach(function (gi) { crates.appendChild(crate(p.groups[gi])); });
    if (st.done && !st.won) p.groups.forEach(function (g, gi) { if (st.found.indexOf(gi) < 0) crates.appendChild(crate(g, true)); });

    var table = $('table'); table.innerHTML = '';
    if (!st.done) st.order.forEach(function (w) {
      var b = document.createElement('button');
      b.className = 'tile' + (w.length > 8 ? ' long' : '') + (picked.indexOf(w) >= 0 ? ' sel' : '');
      b.textContent = w;
      b.onclick = function () { tap(w); };
      table.appendChild(b);
    });
    var coins = '';
    for (var i = 0; i < R.COINS; i++) coins += i < R.COINS - st.mistakes ? '🪙' : '<i>🪙</i>';
    $('coins').innerHTML = st.done ? '' : 'Mynt kvar ' + coins;
    $('actions').classList.toggle('hidden', st.done);
    $('coins').classList.toggle('hidden', st.done);
    $('lead').classList.toggle('hidden', st.found.length > 0 || st.done);
    $('btn-pack').disabled = picked.length !== 4;
    if (st.done) showResult();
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
    if (r.repeat) { toast('Den lådan har du redan provat'); return; }
    if (r.correct !== undefined) { picked = []; buzz(30); toast(['Fint fynd!', 'Snyggt packat!', 'Klockrent!', 'Fyndat!'][st.found.length - 1]); }
    else {
      buzz([40, 40, 40]);
      $('table').classList.remove('shake'); void $('table').offsetWidth; $('table').classList.add('shake');
      toast(r.lost ? 'Slut på mynt!' : r.oneAway ? 'Nästan! Ett ord fel.' : 'Nej, de hör inte ihop.');
    }
    if (r.correct === undefined) DayClock.add(30);
    if (st.won) DayClock.finish();
    if (st.done && window.Mailbox) Mailbox.finished(); // the round is over
    if (st.done) { R.finish(save.stats, today, st.won, st.mistakes); picked = []; }
    store(); render();
  }

  function share() { return R.shareText(st, R.currentStreak(save.stats, today)); }

  function showResult() {
    $('result').classList.remove('hidden');
    $('res-title').textContent = st.won ? (st.mistakes === 0 ? 'Perfekt fyndat! 🧺' : 'Alla lådor packade! 🧺') : 'Slut på mynt, kom tillbaka i morgon';
    if (st.won && !$('res-time').firstChild) $('res-time').innerHTML = DayClock.resultHtml('Varje fel kostar 30 s');
    $('res-share').textContent = share();
    $('res-stats').innerHTML = statsHtml();
  }

  function statsHtml() {
    var s = save.stats;
    var pct = s.played ? Math.round(100 * s.won / s.played) : 0;
    return [[s.played, 'Spelade'], [pct + '%', 'Lösta'], [R.currentStreak(s, today), 'Svit 🔥'], [s.best, 'Bästa svit']]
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
    if (R.dayNumber(now) !== today && st.done) location.reload();
  }

  $('btn-pack').onclick = pack;
  $('btn-clear').onclick = function () { picked = []; render(); };
  $('btn-shuffle').onclick = function () { st.order = R.shuffle(st.order, Math.random); store(); render(); };
  $('btn-help').onclick = function () { $('help').classList.remove('hidden'); };
  $('btn-stats').onclick = openStats;
  $('btn-share').onclick = function () {
    var text = share() + '\nhttps://kallejandersson.github.io/loppis/';
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Kopierat!'); }, function () { toast('Kunde inte kopiera'); });
  };
  Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) {
    b.onclick = function () { b.closest('.modal').classList.add('hidden'); };
  });
  if (!save.seenHelp) { save.seenHelp = true; store(); $('help').classList.remove('hidden'); }
  DayClock.watch(function () { return !st.done; }, 'sub', ['help']);
  render(); tick(); setInterval(tick, 1000);
})();
