/* levelkit.js: the frame around a level game drawn with playkit.js (boobreakfast, handsfull, gravytrain,
 * greaseglory, lootbehold, outtolaunch, nothingbutnest, gnomeadvantage, airmoose, sleepwalkinn).
 * It writes the page around the canvas: title, level map, top row, twist cards and the result card, and it
 * keeps the save in the shape shared/leaderboard.js reads with brain(game, levels, extra).
 *
 *   var kit = LevelKit.create({
 *     levels: 30, extra: 6, gate: 63,      // extra (expert) levels open for everyone at `gate` stars
 *     word: 'Night',                       // "Night 4"
 *     zones: ['The hall', ...],            // names over every six levels, optional
 *     hud: '<span id="moon"></span>',      // the game's own things in the top row
 *     dailyLabel: 'Guest of the day',
 *     badges: [{ id, icon, name, test: function (round, kit) {...} }],
 *     twist: function (n) { return { pic: canvas or text, text: 'one line' } or null; },
 *     start: function (round) {...},       // round: { n, name, extra, daily: day key or null, seed }
 *     home: function () {...}              // the title is showing
 *   });
 *   kit.finish({ won, stars, secs, points, title, quip, pic, ... })   a round is over; badges see this object
 *   kit.starsOf(n), kit.total(), kit.won(), kit.home(), kit.extra (free place in the save), kit.put()
 *
 * Rules that must stay (Kalle, 24 Dec 2026): expert levels only come after the ordinary ones, open for
 * everyone at about 70% of the stars, no level gives stars twice, equal stars go to the lowest total time. */
(function (root) {
  'use strict';
  var doc = root.document, K = root.PlayKit;
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(root.location.pathname) || [])[1] || 'game';
  var KEY = GAME + '.v1', SLOWEST = 600;
  function $(id) { return doc.getElementById(id); }
  function clock(s) { var t = Math.round(s * 10), m = Math.floor(t / 600), sec = (t % 600) / 10; return m >= 60 ? Math.floor(m / 60) + ' h ' + m % 60 + ' min' : m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(1); }

  function create(o) {
    var save = null, round = null, over = false, count = o.levels + o.extra;
    var battle = root.BattleMode && root.BattleMode.on ? root.BattleMode : null; // opened from a squad battle: shared/battlemode.js
    try { save = JSON.parse(root.localStorage.getItem(KEY)); } catch (e) { /* fresh */ }
    if (!save || typeof save !== 'object') save = {};
    ['stars', 'times', 'extra', 'extraTimes', 'badges', 'seen'].forEach(function (k) { if (!Array.isArray(save[k])) save[k] = []; });
    save.plays = save.plays || 0; save.dailies = save.dailies || 0; save.own = save.own || {};
    function put() { try { root.localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

    function isExtra(n) { return n > o.levels; }
    function slot(n) { return isExtra(n) ? n - o.levels - 1 : n - 1; }
    function set(list, i, v) { while (list.length < i) list.push(0); list[i] = v; }
    function starsOf(n) { return (isExtra(n) ? save.extra : save.stars)[slot(n)] || 0; }
    function timeOf(n) { return (isExtra(n) ? save.extraTimes : save.times)[slot(n)] || 0; }
    function name(n) { return isExtra(n) ? 'X' + (n - o.levels) : String(n); }
    function sum(a) { return a.reduce(function (t, v) { return t + (Number(v) || 0); }, 0); }
    function ordinary() { return sum(save.stars); }
    function total() { return ordinary() + sum(save.extra); }
    function gateOpen() { return ordinary() >= o.gate; }
    function open(n) { return isExtra(n) ? gateOpen() || starsOf(n) > 0 : n === 1 || starsOf(n - 1) > 0 || starsOf(n) > 0; }
    function next() { for (var n = 1; n <= count; n++) if (open(n) && !starsOf(n)) return n; return gateOpen() ? count : o.levels; }
    function nextExtra() { for (var n = o.levels + 1; n <= count; n++) if (!starsOf(n)) return n; return o.levels + 1; }

    // ---------- the page ----------
    var title = $('title');
    title.insertAdjacentHTML('beforeend',
      '<div class="gap"></div><button id="playBtn" class="big">▶ Play</button>' +
      '<div class="under"><button id="mapBtn" class="pill" aria-label="All levels">▦ Levels</button><span id="titleStars" class="pill flat"></span></div>');
    title.insertAdjacentHTML('afterend',
      '<section id="levels" class="screen"><div class="maptop"><button id="mapBack" class="pill" aria-label="Back">←</button><b id="mapStars"></b></div>' +
      '<div id="map"></div><p id="tally" class="small"></p><button id="expertBtn"></button><p id="badges" class="badges"></p></section>' +
      '<section id="play" class="screen"><div class="hud"><button id="backBtn" aria-label="Back to the title">☰</button><span class="grow" id="info"></span>' + (o.hud || '') + '<button id="muteBtn"></button></div>' +
      '<div id="toast" class="toast"></div>' +
      '<div id="twist" class="card"><div id="twistPic"></div><p id="twistText"></p><button id="twistBtn" class="big">▶ Go</button></div>' +
      '<div id="card" class="card"><div id="resPic"></div><h2 id="resTitle"></h2><p class="stars" id="resStars"></p><p id="resQuip"></p><p id="resTime" class="small"></p><p id="resBadges" class="won"></p>' +
      '<button id="nextBtn" class="big"></button><button id="retryBtn" class="big alt">↻ Again</button><button id="homeBtn" class="link">🏠 Home</button><div id="dailyOut"></div><div id="smartOut"></div></div></section>');
    K.muteButton($('muteBtn'));

    function home() {
      round = null; over = false; K.show('title'); doc.body.classList.remove('done');
      $('twist').classList.remove('show'); $('card').classList.remove('show');
      var n = next();
      $('playBtn').textContent = n > 1 || starsOf(1) ? '▶ ' + o.word + ' ' + name(n) : '▶ Play';
      $('titleStars').textContent = '⭐ ' + total(); $('titleStars').hidden = $('mapBtn').hidden = !total();
      if (o.home) o.home();
      if (battle) battle.open();
    }
    function map() {
      var box = $('map'), n, b, grid, at = next(); box.textContent = '';
      for (n = 1; n <= count; n++) {
        if (n % 6 === 1) {
          var head = doc.createElement('h3'); head.textContent = isExtra(n) ? '🎓 Expert' : (o.zones || [])[(n - 1) / 6] || ''; box.appendChild(head);
          grid = doc.createElement('div'); grid.className = 'levels'; box.appendChild(grid);
        }
        b = doc.createElement('button'); b.textContent = name(n); b.disabled = !open(n);
        if (starsOf(n)) b.setAttribute('data-stars', '★★★'.slice(0, starsOf(n)));
        if (n === at && !starsOf(n)) b.className = 'next';
        b.setAttribute('aria-label', o.word + ' ' + name(n) + ', ' + starsOf(n) + ' stars');
        b.addEventListener('click', play.bind(null, n)); grid.appendChild(b);
      }
      var secs = 0;
      for (n = 1; n <= count; n++) if (starsOf(n)) secs += timeOf(n) || SLOWEST;
      $('mapStars').textContent = '⭐ ' + total() + ' / ' + 3 * count;
      $('tally').textContent = total() ? '⏱ ' + clock(secs) + ' in all. Most stars wins, then the fastest.' : '';
      badges(); K.show('levels');
      var now = box.querySelector('.next'); if (now) now.scrollIntoView({ block: 'center' });
    }
    function badges() {
      var box = $('badges'); box.textContent = '';
      o.badges.forEach(function (b) {
        var s = doc.createElement('span'), have = save.badges.indexOf(b.id) >= 0;
        s.className = have ? 'have' : ''; s.textContent = b.icon; s.title = b.name; s.setAttribute('aria-label', b.name + (have ? ', won' : ', not won yet')); s.setAttribute('role', 'button');
        s.addEventListener('click', function () { $('tally').textContent = b.icon + ' ' + b.name; });
        box.appendChild(s);
      });
    }

    // ---------- a round ----------
    function begin(r) {
      round = r; over = false; doc.body.classList.remove('done');
      $('card').classList.remove('show'); $('dailyOut').textContent = ''; $('smartOut').textContent = '';
      K.show('play');
      var t = o.twist && !r.daily && o.twist(r.n), fresh = t && save.seen.indexOf(r.n) < 0;
      $('twist').classList.toggle('show', !!fresh);
      if (!fresh) return o.start(r, false);
      var pic = $('twistPic'); pic.textContent = '';
      if (typeof t.pic === 'string') pic.textContent = t.pic; else pic.appendChild(t.pic);
      $('twistText').textContent = t.text;
      o.start(r, true);                       // laid out behind the card, not running yet
    }
    function play(n) { begin({ n: n, name: name(n), extra: isExtra(n), daily: null, seed: n * 7919 + 13 }); }
    function daily(seed, day) { begin({ n: 0, name: '📅', extra: false, daily: day, seed: seed }); }

    function finish(res) {
      if (over || !round) return;
      over = true; doc.body.classList.add('done');
      var n = round.n, timed = '', stars = res.won ? Math.max(1, Math.min(3, res.stars)) : 0, fresh = [];
      res.stars = stars; res.round = round; save.plays++;
      if (round.daily) { if (!root.DailyRun.isCup(round.daily)) save.dailies++; }      // daily.js shows the time
      else if (res.won) {
        var had = starsOf(n), best = timeOf(n), secs = Math.min(SLOWEST, Math.max(0.1, Math.round(res.secs * 10) / 10));
        timed = '⏱ ' + clock(secs);
        if (stars > had || (stars === had && (!best || secs < best))) {
          set(isExtra(n) ? save.extraTimes : save.times, slot(n), secs);
          if (stars === had && best) timed += ' · new best! Before: ' + clock(best);
        } else timed += stars < had ? ' · best with ' + '★★★'.slice(0, had) + ': ' + clock(best) : ' · best: ' + clock(best);
        if (battle) battle.won(n, stars, secs);
        else if (root.Leaderboard && root.Leaderboard.season) root.Leaderboard.season({ level: n, stars: stars, secs: secs });
        if (stars > had) set(isExtra(n) ? save.extra : save.stars, slot(n), stars);
      }
      o.badges.forEach(function (b) { if (save.badges.indexOf(b.id) < 0 && b.test(res, api)) { save.badges.push(b.id); fresh.push(b); } });
      put();
      $('resTitle').textContent = res.title; $('resQuip').textContent = res.quip || ''; $('resTime').textContent = timed;
      $('resPic').textContent = ''; if (res.pic) $('resPic').appendChild(res.pic);
      $('resStars').innerHTML = round.daily || !res.won ? '' : K.stars(stars);
      $('resBadges').textContent = fresh.map(function (b) { return b.icon + ' ' + b.name; }).join('  ');
      var more = !battle && !round.daily && res.won && n < count && open(n + 1);
      $('nextBtn').hidden = !more; $('nextBtn').textContent = '▶ ' + o.word + ' ' + name(n + 1);
      $('retryBtn').className = more ? 'big alt' : 'big';
      $('card').classList.add('show'); $('card').scrollTop = 0;
      if (round.daily && root.DailyRun) root.DailyRun.finish(GAME, round.daily, Math.max(1, res.points || 0), $('dailyOut'));
      if (root.Leaderboard) root.Leaderboard.poll();
      if (root.Smart && !round.daily) root.Smart.result($('smartOut'), { level: isExtra(n) ? 'extra' + (n - o.levels) : n, won: !!res.won });
      if (root.Mailbox && !round.daily) root.Mailbox.finished();      // daily.js reports its own rounds
    }

    // ---------- buttons ----------
    var again = null;
    $('playBtn').addEventListener('click', function () { play(next()); });
    $('mapBtn').addEventListener('click', map);
    $('mapBack').addEventListener('click', home);
    $('homeBtn').addEventListener('click', home);
    $('backBtn').addEventListener('click', home);
    $('nextBtn').addEventListener('click', function () { play(round.n + 1); });
    $('retryBtn').addEventListener('click', function () { again = round; begin(again); });
    $('twistBtn').addEventListener('click', function () { save.seen.push(round.n); put(); $('twist').classList.remove('show'); o.start(round, false); });
    if (battle) battle.mount({ play: play, word: o.word });
    if (root.Smart) root.Smart.expert($('expertBtn'), { min: o.gate, score: ordinary, extra: o.extra, label: '🎓 Expert levels', on: function () { play(nextExtra()); } });
    if (root.DailyRun) root.DailyRun.mount({ game: GAME, title: doc.title.split(' · ')[0], url: root.location.origin + root.location.pathname, after: $('playBtn'), label: o.dailyLabel, btnClass: 'big alt', onPlay: daily });

    var api = {
      finish: finish, home: home, play: play, map: map, put: put, name: name, starsOf: starsOf, total: total, extra: save.own, save: save, next: next,
      won: function () { var t = 0; for (var i = 1; i <= o.levels; i++) if (starsOf(i)) t++; return t; },
      perfect: function () { return save.stars.filter(function (s) { return s === 3; }).length; },
      info: function (t) { K.text($('info'), t); }, toast: function (t) { K.toast($('toast'), t); },
      busy: function () { return over || $('twist').classList.contains('show'); }
    };
    return api;
  }
  root.LevelKit = { create: create, game: GAME, clock: clock };
})(window);
