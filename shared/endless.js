/* endless.js: the frame around an endless highscore game drawn with playkit.js (hedgehogpinball,
 * slothinahurry, cattower, shorething, bubblesqueak, paradice,
 * dayforknight, icetomeetyou, fauxpaws, doorsandsnores,
 * congatulations, bearminimum, crumbsafterdark, bankholiday, allinonebasket, milkywash, highdrama,
 * brassdismissed, pizzalanded, molesindisguise): one round that gets harder until it is lost, no levels, no highest score.
 * It writes the page around the canvas: title, top row and result card, and keeps the best round in
 * <folder>.v1 as { best }, which shared/leaderboard.js reads.
 *
 *   var kit = EndlessKit.create({
 *     hud: '<span id="balls"></span>',     // the game's own things in the top row
 *     dailyLabel: 'Forest of the day',
 *     badges: [{ id, icon, name, test: function (result, kit) {...} }],
 *     start: function (round) {...},       // round: { daily: day key or null, seed }; may set round.casual
 *     home: function () {...}              // the title is showing
 *   });
 *   kit.score(points)                      every frame: counts up, and says so when the old best is passed
 *   kit.finish({ score, title, quip, pic, ... })   the round is over; badges see this object
 *                                          casual: true for a round that must not count as a best (two on one phone)
 *   kit.once(key)                          true until kit.once(key, true) has been called: for helpers shown to new players
 *   kit.own, kit.put()                     free place in the save
 *   var fx = EndlessKit.fx()               fx.burst, fx.ring, fx.word, then fx.draw(ctx, dt) every frame
 *   EndlessKit.keys(ctx, x, y, ['←', '→', 'Space'], alpha)   key caps in a row with their middle at x, y: the first hint on a computer
 *   EndlessKit.mouse             true when the player has a mouse, not a touch screen
 *   EndlessKit.warm([function, ...])       makes pictures before they are needed */
(function (root) {
  'use strict';
  var doc = root.document, K = root.PlayKit;
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(root.location.pathname) || [])[1] || 'game', KEY = GAME + '.v1';
  function $(id) { return doc.getElementById(id); }
  function num(n) { return Math.round(n).toLocaleString('en'); }

  function create(o) {
    var save = null, round = null, over = false, shown = 0, passed = false;
    try { save = JSON.parse(root.localStorage.getItem(KEY)); } catch (e) { /* fresh */ }
    if (!save || typeof save !== 'object') save = {};
    save.best = Number(save.best) || 0; save.plays = Number(save.plays) || 0; save.own = save.own || {}; save.did = save.did || {};
    if (!Array.isArray(save.badges)) save.badges = [];
    function put() { try { root.localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

    // ---------- the page ----------
    $('title').insertAdjacentHTML('beforeend', '<div class="gap"></div><button id="playBtn" class="big">▶ Play</button><p id="titleBest" class="best"></p><p id="badges" class="badges"></p>');
    $('title').insertAdjacentHTML('afterend',
      '<section id="play" class="screen"><div class="hud"><button id="backBtn" aria-label="Back to the title">☰</button><span class="grow" id="score">0</span>' + (o.hud || '') + '<button id="muteBtn"></button></div>' +
      '<div id="toast" class="toast"></div>' +
      '<div id="card" class="card"><h2 id="resTitle"></h2><div id="resPic"></div><p class="score" id="resScore"></p><p id="resBest" class="small"></p><p id="resQuip"></p><p id="resBadges" class="won"></p>' +
      '<button id="againBtn" class="big">▶ Again</button><button id="homeBtn" class="link">🏠 Home</button><div id="dailyOut"></div><div id="rankOut"></div></div></section>');
    K.muteButton($('muteBtn'));

    function badges() {
      var box = $('badges'); box.textContent = ''; box.hidden = !save.plays;      // nothing to look at before the first round
      o.badges.forEach(function (b) {
        var s = doc.createElement('button'), have = save.badges.indexOf(b.id) >= 0;
        s.className = have ? 'have' : ''; s.textContent = b.icon; s.setAttribute('aria-label', b.name + (have ? ', won' : ', not won yet'));
        s.addEventListener('click', function () { $('titleBest').textContent = b.icon + ' ' + b.name; });
        box.appendChild(s);
      });
    }
    function home() {
      round = null; over = false; K.show('title'); doc.body.classList.remove('done'); $('card').classList.remove('show');
      $('titleBest').textContent = save.best ? '🏅 ' + num(save.best) : ''; badges();
      if (o.home) o.home();
    }
    function begin(r) {
      round = r; over = false; shown = live = 0; passed = !save.best || !!r.daily; doc.body.classList.remove('done');
      $('card').classList.remove('show'); $('dailyOut').textContent = ''; $('rankOut').textContent = ''; K.text($('score'), '0');
      K.show('play'); o.start(r); if (r.casual) passed = true;
    }
    // BOARD_SEED: set by duel.html, so both players get the same board
    function play() { begin({ daily: null, seed: root.BOARD_SEED || (Date.now() ^ Math.random() * 1e9) >>> 0 || 1 }); }
    var live = 0;
    // For squad battles (shared/battle.js): the score right now, null when no round is going on.
    root.RoundNow = function () { return round && !over && !round.casual ? Math.max(0, Math.round(live)) : null; };
    function score(points) {
      live = points;
      if (shown !== points) { shown += points > shown ? Math.ceil((points - shown) * 0.16) : points - shown; K.text($('score'), num(shown)); }
      if (!passed && points > save.best) { passed = true; K.toast($('toast'), '🏅 New best!'); }
    }
    function finish(res) {
      if (over || !round) return;
      over = true; var before = save.best, best = !res.casual && res.score > before, fresh = [], mine = round;
      res.score = Math.max(0, Math.round(res.score)); res.round = round; save.plays++; if (!res.casual) save.best = Math.max(before, res.score);
      if (!res.casual) o.badges.forEach(function (b) { if (save.badges.indexOf(b.id) < 0 && b.test(res, api)) { save.badges.push(b.id); fresh.push(b); } });
      if (!res.casual && root.Leaderboard && root.Leaderboard.season) root.Leaderboard.season({ score: res.score });
      put(); K.text($('score'), num(res.score));
      $('resTitle').textContent = best && before ? 'New best!' : res.title; $('resScore').textContent = num(res.score); $('resQuip').textContent = res.quip || '';
      $('resBest').textContent = !before || res.casual ? '' : best ? 'Before: ' + num(before) : '🏅 ' + num(before);
      $('resPic').textContent = ''; if (res.pic) $('resPic').appendChild(res.pic);
      $('resBadges').textContent = fresh.map(function (b) { return b.icon + ' ' + b.name; }).join('  ');
      setTimeout(function () { if (round === mine && over) { $('card').classList.add('show'); $('card').scrollTop = 0; doc.body.classList.add('done'); } }, res.wait || 700);
      if (round.daily && root.DailyRun) root.DailyRun.finish(GAME, round.daily, Math.max(1, res.score), $('dailyOut'));
      if (root.Leaderboard && !res.casual) { root.Leaderboard.poll(); if (!round.daily && root.Leaderboard.compare) root.Leaderboard.compare($('rankOut'), 'best'); }
      if (root.Mailbox && !round.daily) root.Mailbox.finished();      // daily.js reports its own rounds
    }

    $('playBtn').addEventListener('click', play);
    $('againBtn').addEventListener('click', function () { if (round.daily) begin({ daily: round.daily, seed: round.seed }); else play(); });
    $('homeBtn').addEventListener('click', home); $('backBtn').addEventListener('click', home);
    if (root.DailyRun) root.DailyRun.mount({ game: GAME, title: doc.title.split(' · ')[0], url: root.location.origin + root.location.pathname, after: $('playBtn'), label: o.dailyLabel, btnClass: 'big alt', onPlay: function (seed, day) { begin({ daily: day, seed: seed }); } });

    var api = {
      save: save, own: save.own, put: put, home: home, play: play, score: score, finish: finish, best: function () { return save.best; },
      toast: function (t) { K.toast($('toast'), t); },
      once: function (key, done) { if (done && !save.did[key]) { save.did[key] = 1; put(); } return !save.did[key]; }
    };
    return api;
  }
  // Makes pictures ahead of time, one now and then, so none has to be made in the middle of a round.
  // Call it again after PlayKit.dropPics(): the old list is dropped.
  var warming = 0;
  function warm(list) {
    var mine = ++warming, i = 0;
    (function next() { if (mine !== warming || i >= list.length) return; list[i++](); setTimeout(next, 25); })();
  }
  // Puffs, growing rings and floating words, all with a ceiling so they never make a game slow.
  function fx() {
    var puffs = [], rings = [], words = [];
    return {
      clear: function () { puffs.length = rings.length = words.length = 0; },
      burst: function (x, y, n, colors, power, size, fall) { K.burst(puffs, x, y, n, colors, power, size, fall); },
      ring: function (x, y, r, color) { if (rings.length < 12) rings.push({ x: x, y: y, r: r, c: color || '#fff', t: 0 }); },
      word: function (text, x, y, big) { words.forEach(function (o) { if (o.t < 0.3 && Math.abs(o.x - x) < 90 && Math.abs(o.y - o.t * 34 - y) < 22) y = o.y - o.t * 34 - 24; }); if (words.length < 14) words.push({ s: text, x: x, y: y, big: big, t: 0 }); },
      shift: function (dx, dy) { [puffs, rings, words].forEach(function (l) { l.forEach(function (o) { o.x += dx; o.y += dy; }); }); },      // when the camera moves
      draw: function (c, dt) {
        var i, q;
        for (i = rings.length - 1; i >= 0; i--) { q = rings[i]; q.t += dt * 2.8; if (q.t >= 1) { rings.splice(i, 1); continue; } c.globalAlpha = 1 - q.t; c.strokeStyle = q.c; c.lineWidth = 5 * (1 - q.t) + 1; c.beginPath(); c.arc(q.x, q.y, q.r * (1 + q.t * 0.8), 0, 7); c.stroke(); }
        c.globalAlpha = 1; K.puffs(c, puffs, dt); c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 4;
        for (i = words.length - 1; i >= 0; i--) {
          q = words[i]; q.t += dt * 1.2; if (q.t >= 1) { words.splice(i, 1); continue; }
          c.globalAlpha = Math.min(1, 2 - q.t * 2); c.font = '900 ' + (q.big ? 25 : 17) + 'px ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif';
          c.strokeStyle = 'rgba(12,18,40,.75)'; c.strokeText(q.s, q.x, q.y - q.t * 34); c.fillStyle = q.big ? '#ffe27a' : '#fff'; c.fillText(q.s, q.x, q.y - q.t * 34);
        }
        c.globalAlpha = 1;
      }
    };
  }
  // Key caps in a row, ready-made like everything else.
  function keys(c, x, y, list, alpha) {
    var w = list.map(function (t) { return t.length > 1 ? 26 + t.length * 11 : 46; }), all = w.reduce(function (a, b) { return a + b + 8; }, -8), left = x - all / 2, was = c.globalAlpha;
    c.globalAlpha = was * (alpha === undefined ? 1 : alpha);
    list.forEach(function (t, i) {
      var p = K.pic('key' + t, w[i] + 4, 56, function (q) {
        K.box(q, 2, 6, w[i], 48, 11); q.fillStyle = '#2b2350'; q.fill(); K.box(q, 4, 4, w[i] - 4, 42, 9); q.fillStyle = '#fff'; q.fill();
        q.fillStyle = '#2b2350'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '900 ' + (t.length > 1 ? 17 : 23) + 'px ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif'; q.fillText(t, 2 + w[i] / 2, 26);
      });
      c.drawImage(p, left - 2, y - 28, w[i] + 4, 56); left += w[i] + 8;
    });
    c.globalAlpha = was;
  }
  var mouse = !!(root.matchMedia && root.matchMedia('(hover: hover) and (pointer: fine)').matches);
  root.EndlessKit = { keys: keys, mouse: mouse, create: create, fx: fx, warm: warm, game: GAME };
})(window);
