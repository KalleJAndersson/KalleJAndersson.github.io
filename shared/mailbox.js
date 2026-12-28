/* Mailbox: the small link between the games and the planner's guest mailbox
 * (a Cloudflare Worker, source in Peasant-s-Bargain/vp worker/guest-mailbox.js).
 *
 * - Play counts: sends "played" the first time someone taps or presses a key in
 *   a game (at most once per 10 minutes per game), and "finished" when a round
 *   ends. Members see the counts on the planner's 📈 Trends → 🎮 Plays page.
 *   No names, no cookies; only a random visitor id that never leaves the mailbox.
 *   With them goes whether this is a phone or tablet ("mobile") or a computer ("desktop"), whether the
 *   player has played on an earlier day, and which "finished" is the first one of a play. The time played
 *   (Mailbox.time(), from shared/arcadestats.js) is sent every five minutes and when the game is left.
 * - Level counts: Mailbox.solve tells how rare it is to solve a level (shared/smart.js).
 * - World leaderboards: shared/leaderboard.js uses Mailbox.score/board.
 * - Player names: a new player is called "The Sleepy Player" (a random word from
 *   WORDS) at the latest when their first game is over, see Mailbox.nameMe(). They can
 *   change it on the 🏆 board or above the planner's Hall of Fame.
 * - Playing from the arcade address: its links bring the player's name and id along,
 *   and the game tells it who is playing (the other half is js/player.js in vp).
 * - The arcade's "Continue playing" and "Today's challenges" rows: the game notes when it was
 *   last played and on which days its daily challenge was finished (Mailbox.dailyDone(), called
 *   by shared/leaderboard.js for games with a "today" score), and tells the planner. A challenge
 *   card opens the game with ?daily, which makes the button marked data-daily glow (data-daily="way": a tab that leads to it). It is not
 *   pressed for the player: many dailies are on the clock from the start. Finishing one of the
 *   player's challenges gives 1 point in the Hall of Fame: dailyDone() tells the mailbox, which
 *   decides, and the game shows "+1 point". One that did not get through is sent again later.
 *
 * Each finished daily challenge also counts towards the creature of the week (shared/creatures.js,
 * loaded when it is needed): dailyDone() keeps "mb.week" and "mb.pets", and shows how far the player is.
 *
 * - Short links: whatever a page shares after the # of its own address can be sent as "quilt/#s=K7MPQ2WX".
 *   Mailbox.shorten(link, then) calls then() with the short one, or with the long one when there is no internet,
 *   and right away when it is known already. PlayKit.share and the share picture (winshare.js) do it by themselves, so a new
 *   game needs nothing. Opening one is done here too: the page starts again with the long link, so a game only knows those.
 *
 * A game reports the end of a round with Mailbox.finished(). DailyRun.finish,
 * Leaderboard.submit and a new score in the leaderboard already do it.
 *
 * Every finished round uncovers a piece of the picture everyone in the arcade uncovers together (shared/posters.js). The
 * mailbox counts and answers what it gave, and pieces() shows "+1 piece". In games that hardly ever finish a round, time played counts.
 *
 * The settings chosen in the arcade (sound, vibration, calm mode, look, favourites) are in shared/settings.js, which
 * every game loads first; this file only passes them between the game and the arcade.
 *
 * It loads shared/cup.js (the weekly cup) in games with a daily run. The arcade opens the week's game
 * with ?cup, which makes the button marked data-cup glow the way ?daily does.
 *
 * It loads shared/offline.js, which keeps the game on the phone, and tells the planner which games are kept.
 *
 * It loads shared/toarcade.js, the tab on the start screen that leads back to the arcade.
 *
 * It also loads shared/moregames.js and tells it that the round is over, which shows the
 * 🎮 More games tab. Mailbox.finished(true) only counts: used when a score went up but
 * nobody knows if a round ended (the leaderboard's own check of the save).
 *
 * Counts are only sent from the real site (not localhost or automated browsers),
 * unless the page sets window.MAILBOX_FORCE = true (tests).
 * Save: localStorage "mb.cid" (visitor id, shared with the planner's guest id),
 * "lb.name" (the player's name, shared with leaderboard.js and the planner),
 * "mb.seen.<game>" (played here before), "mb.last.<game>" (when it was last played, ms),
 * "mb.daily.<game>" (the last two days its daily was finished, newest first),
 * "mb.open.<game>" (1 while a counted play has no finished round yet),
 * "mb.point.<game>" (the last of those days the mailbox has heard about), sessionStorage "mb.played.<game>". */
(function (root) {
  'use strict';

  var URL_ = root.MAILBOX_URL || 'https://planner-mailbox.burpeesforall.workers.dev';
  var doc = root.document, loc = root.location;
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(loc.pathname) || [])[1] || '';
  var PLAYED_EVERY = 10 * 60e3, FINISHED_EVERY = 15e3;

  // In the frame of a round in King of the Hill (hill.html) or a duel (duel.html): no tabs that lead away, and no word about squad battles.
  var HILL = !!GAME && /[?&]hill=/.test(loc.search);
  if (HILL) {
    doc.documentElement.setAttribute('data-moregames', 'off');
    var tabs = doc.createElement('style');
    tabs.textContent = '.lb-btn,.mg-tab{display:none!important}';
    doc.head.appendChild(tabs);
  }

  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* private mode */ }
    return null;
  }
  function ss(k, v) {
    try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { /* private mode */ }
    return null;
  }

  // One random id per device, the same one the planner uses for guest ratings.
  function cid() {
    var c = ls('mb.cid');
    if (!/^[A-Za-z0-9_-]{8,40}$/.test(c || '')) {
      try { var g = JSON.parse(ls('planner.guest') || '{}'); if (/^[A-Za-z0-9_-]{8,40}$/.test(g.cid || '')) c = g.cid; } catch (e) { /* none */ }
      if (!/^[A-Za-z0-9_-]{8,40}$/.test(c || '')) c = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      ls('mb.cid', c);
    }
    return c;
  }

  // Words for new players' names: friendly, and at most 8 letters. The mailbox cuts names
  // at 14 characters, and cleanName in leaderboard.js can only mend the cut up to there.
  var WORDS = ('Sleepy Brave Sneaky Fluffy Mighty Wobbly Jolly Sparkly Curious Dizzy Cosmic Bouncy Clever Cheeky Daring ' +
    'Dreamy Eager Fancy Fearless Fuzzy Gentle Giggly Glowing Golden Goofy Groovy Happy Heroic Hungry Icy Jazzy Jumpy ' +
    'Kind Lively Lucky Magic Merry Minty Misty Musical Mystic Nimble Noble Odd Peppy Perky Playful Plucky ' +
    'Polite Proud Puzzled Quick Quiet Quirky Rapid Rosy Royal Rusty Salty Secret Shiny Shy Silent Silly Singing ' +
    'Sly Smiling Snappy Snowy Speedy Spicy Splendid Stellar Stormy Sunny Super Swift Tidy Tiny Toasty Tricky Turbo ' +
    'Twirly Unlikely Upbeat Velvet Whistly Wild Wise Witty Wonky Zany Zen Zesty Zippy Dancing Electric ' +
    'Friendly Humble Jubilant Laughing Peckish Radiant Bubbly Breezy Chilly Crafty Crispy Dapper Dashing').split(' ');

  // ---------- played from the public planner, which is on another address ----------
  var PLANNER = 'https://peasant-s-bargain.github.io';

  // Its ▶ Play links end in #vp.<id>.<renamed>.<name in hex>, and .f<time>-<ids> for the favourites. Only trusted when the visitor
  // really comes from there. A player already known here keeps their id, and their name
  // unless they just changed it in the planner.
  function welcome() {
    var m = /^#vp\.([A-Za-z0-9_-]{8,40})\.([01])\.((?:[0-9a-f]{2}){1,20})(?:\.f([0-9a-z]{1,10})-([a-z0-9~-]*))?$/.exec(loc.hash || '');
    if (!m) return;
    root.history.replaceState(root.history.state, '', loc.pathname + loc.search);
    if (String(doc.referrer).indexOf(PLANNER + '/') !== 0) return;
    var name = m[3].replace(/../g, function (h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ ]/g, '').trim();
    if (!ls('mb.cid') && !ls('planner.guest')) ls('mb.cid', m[1]);
    if (name && (m[2] === '1' || !ls('lb.name'))) ls('lb.name', name);
    if (m[4] && root.VBSettings) root.VBSettings.takeFavs({ at: parseInt(m[4], 36), ids: m[5] ? m[5].split('~') : [] });
  }

  // Opened from "Today's challenges": show the player where the daily starts, as soon as that
  // button is on screen (an introduction may come first), until it is pressed or gone again.
  function showDaily() {
    var what = (/[?&](daily|cup)(&|=|$)/.exec(loc.search) || [])[1];
    if (!what) return;
    if (what === 'cup') root.MAILBOX_CUP = true; // for shared/cup.js
    root.history.replaceState(root.history.state, '', loc.pathname + loc.hash); // a copied link stays clean
    var css = doc.createElement('style');
    css.textContent = '.vb-daily{outline:4px solid #ff53a6!important;outline-offset:3px;animation:vb-daily 1.2s ease-in-out infinite!important}' +
      '@keyframes vb-daily{50%{outline-color:#ffd65a;outline-offset:7px}}' +
      '@media (prefers-reduced-motion:reduce){.vb-daily{animation:none!important}}';
    doc.head.appendChild(css);
    var at = null, used = [], timer = setInterval(look, 300);
    function stop() { clearInterval(timer); if (at) at.classList.remove('vb-daily'); }
    function onScreen(b) { return used.indexOf(b) < 0 && !b.disabled && b.getClientRects().length > 0 && root.getComputedStyle(b).visibility !== 'hidden'; }
    function isWay(b) { return b.getAttribute('data-daily') === 'way'; } // a tab on the way to the daily, not the daily itself
    function pressed() {
      if (!isWay(at)) { stop(); return; }
      used.push(at); at.classList.remove('vb-daily'); at = null;
    }
    function look() {
      if (at && at.isConnected) {
        if (onScreen(at)) return;
        if (!isWay(at)) { stop(); return; } // the player started something else
        at.classList.remove('vb-daily'); // a first lesson came in between: the tab comes back after it
      }
      var all = Array.prototype.filter.call(doc.querySelectorAll('[data-' + what + ']'), onScreen);
      at = all.filter(function (b) { return !isWay(b); })[0] || all[0] || null;
      if (!at) return;
      at.classList.add('vb-daily');
      at.addEventListener('click', pressed, { once: true });
      at.scrollIntoView({ block: 'center' });
    }
  }

  // What the arcade wants to know: who is playing, which scores are sent and what was played when. Games open in the
  // same tab as the arcade, so it goes along at the end of every link back there (wayBack), whichever page the link is on.
  // An arcade in a tab of its own that opened this one is told whenever something changes (tell). It answers with the
  // new name if the player changed it there.
  var told = '', extra = null, extraAt = 0;
  // For the arcade's filters: games the player has been number one in, stars won, and how each game counts its scores.
  // It reads every game's save, so not each time.
  function extras() {
    if (extra && Date.now() - extraAt < 15000) return extra;
    var R = root.Leaderboard && root.Leaderboard.rules, i, k;
    extra = { first: [], stars: undefined, kinds: undefined }; extraAt = R ? Date.now() : 0;
    for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (k.indexOf('mb.first.') === 0) extra.first.push(k.slice(9)); }
    if (R && R.starsOf) {
      extra.stars = {}; extra.kinds = {};
      Object.keys(R.READERS).forEach(function (f) { var s = R.starsOf(f); extra.kinds[f] = R.kindOf(f); if (s) extra.stars[f] = s; });
    }
    return extra;
  }
  function news() {
    if (!ls('lb.name')) return null;
    var sent = {}, last = {}, daily = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k.indexOf('lb.sent.') === 0) sent[k] = localStorage.getItem(k);
        else if (k.indexOf('mb.last.') === 0) last[k.slice(8)] = Number(localStorage.getItem(k)) || 0;
        else if (k.indexOf('mb.daily.') === 0) daily[k.slice(9)] = localStorage.getItem(k);
      }
    } catch (e) { return null; }
    var more = extras();
    return { type: 'vb-player', first: more.first, stars: more.stars, kinds: more.kinds, cid: cid(), name: ls('lb.name'), sent: sent, last: last, daily: daily, week: json('mb.week'), care: json('mb.care') || undefined, settings: json('mb.settings') || undefined, favs: json('mb.favs') || undefined, saved: root.Offline ? root.Offline.folders() : undefined };
  }
  function tell() {
    var msg = root.opener && news(), text;
    if (!msg) return;
    text = JSON.stringify(msg);
    if (text === told) return;
    told = text;
    try { root.opener.postMessage(msg, PLANNER); } catch (e) { /* that tab is gone */ }
  }

  // The arcade's address with the news at the end. "?back" lets it show what it had at once (sw.js in vp).
  function wayBack(href) {
    var msg = news();
    if (!msg) return href;
    var bytes = encodeURIComponent(JSON.stringify(msg)).replace(/%([0-9A-F]{2})/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); });
    return href + '?back#vb=' + btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  // Only while it is tapped, so that a copied link never carries it. A link that says something itself is left alone.
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.origin !== PLANNER || a.pathname !== '/arcade/' || a.hash) return;
    var href = a.getAttribute('href');
    a.href = wayBack(href);
    setTimeout(function () { a.setAttribute('href', href); }, 0);
  }, true);

  function json(k) { try { return JSON.parse(ls(k)); } catch (e) { return null; } }

  // The player's name. Someone without one gets a random name, which is kept.
  function nameMe() {
    var n = ls('lb.name');
    if (!n) {
      n = 'The ' + WORDS[Math.floor(Math.random() * WORDS.length)] + ' Player';
      ls('lb.name', n);
    }
    return n;
  }
  // Was this name given by nameMe (not chosen by the player)?
  function isGiven(name) {
    var m = /^The (\S+) Player$/.exec(name || '');
    return !!m && WORDS.indexOf(m[1]) >= 0;
  }

  function live() {
    if (root.MAILBOX_FORCE) return true;
    if (root.navigator && root.navigator.webdriver) return false;
    return loc.protocol === 'https:' && !/^(localhost|127\.|\[?::1)/.test(loc.hostname);
  }

  // text/plain keeps it a "simple" request: no extra CORS round trip.
  // Browsers refuse keepalive for more than 64 kB, so `big` goes without.
  function post(path, body, big) {
    return fetch(URL_ + path, {
      method: 'POST', body: JSON.stringify(body), keepalive: !big,
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' }
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        if (!res.ok) { var e = new Error(j.error || ('Mailbox answered ' + res.status)); e.status = res.status; throw e; }
        return j;
      });
    });
  }
  function get(path) {
    return fetch(URL_ + path).then(function (res) {
      if (res.ok) return res.json();
      return res.json().catch(function () { return {}; }).then(function (j) { var e = new Error(j.error || ('Mailbox answered ' + res.status)); e.status = res.status; throw e; });
    });
  }

  // A phone or tablet, or a computer? A computer with a touch screen has a mouse as its main pointer. An iPad says it is a Mac.
  function device() {
    var n = root.navigator || {};
    if (/Android|iPhone|iPad|iPod|Mobi/i.test(n.userAgent || '')) return 'mobile';
    return root.matchMedia && root.matchMedia('(pointer: coarse)').matches ? 'mobile' : 'desktop';
  }
  // Has this player played any game on an earlier day?
  function playedBefore() {
    var today = dayKey(Date.now());
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i), at = k.indexOf('mb.last.') === 0 ? Number(localStorage.getItem(k)) : 0;
        if (at > 0 && dayKey(at) < today) return true;
      }
    } catch (e) { /* private mode */ }
    return false;
  }

  // Time played, in seconds, that the mailbox has not heard about yet.
  var unsent = 0, TIME_EVERY = 300, TIME_MIN = 10;
  function time(secs) {
    unsent += secs;
    if (unsent >= TIME_EVERY) sendTime();
  }
  function sendTime() {
    if (!GAME || unsent < TIME_MIN || !live()) return;
    var secs = Math.round(unsent);
    unsent = 0;
    post('/play', { game: GAME, cid: cid(), kind: 'time', secs: secs, device: device() }).then(function (r) { pieces(r.together); }).catch(function () {});
  }
  doc.addEventListener('visibilitychange', function () { if (doc.hidden) sendTime(); });
  root.addEventListener('pagehide', sendTime);

  function played() {
    if (!GAME) return;
    var back = playedBefore();
    ls('mb.last.' + GAME, String(Date.now()));
    if (!live()) return;
    var now = Date.now(), last = Number(ss('mb.played.' + GAME)) || 0;
    if (now - last < PLAYED_EVERY) return;
    ss('mb.played.' + GAME, String(now));
    var first = !ls('mb.seen.' + GAME);
    ls('mb.seen.' + GAME, '1');
    var open = ls('mb.open.' + GAME);
    ls('mb.open.' + GAME, '1');
    post('/play', { game: GAME, cid: cid(), kind: 'played', first: first, device: device(), back: back }).then(function (r) {
      // Opened again within ten minutes: still the same play, which may have finished a round already.
      if (r.counted === false && !open) ls('mb.open.' + GAME, '');
    }).catch(function () {});
  }

  function dayKey(ms) {
    var d = new Date(ms), two = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  }

  // Today's daily challenge of this game is finished, won or lost. May be called again and again.
  function dailyDone() {
    if (!GAME) return;
    var day = dayKey(Date.now()), old = (ls('mb.daily.' + GAME) || '').split(',')[0];
    if (old !== day) { ls('mb.daily.' + GAME, day + (old ? ',' + old : '')); creature(day); }
    sendDaily();
  }

  // "mb.daily.<game>" of every game: { game: '2026-12-25,2026-12-24' }.
  function dailyMarks() {
    var out = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k.indexOf('mb.daily.') === 0) out[k.slice(9)] = localStorage.getItem(k);
      }
    } catch (e) { /* private mode */ }
    return out;
  }
  // One more finished challenge this week: count it for the creature of the week. When the file does
  // not load, the marks still tell the next time.
  function creature(day) {
    if (!add) return;
    add('creatures.js', function () {
      var C = root.Creatures, had = json('mb.week'), r = C.collect(json, function (k, v) { ls(k, JSON.stringify(v)); }, dailyMarks(), day);
      if (r.won && !r.fresh) return; // already home
      if (had && had.week === r.week && had.done && had.done.length === r.n) return;
      var sv = /^sv/i.test(doc.documentElement.lang || ''), t = doc.createElement('div'), pic = doc.createElement('span'), text = doc.createElement('span');
      t.className = 'vb-creature';
      t.setAttribute('role', 'status');
      t.style.cssText = 'position:fixed;left:50%;top:calc(max(14px,env(safe-area-inset-top)) + 56px);transform:translateX(-50%);z-index:9240;display:flex;align-items:center;gap:10px;box-sizing:border-box;width:max-content;max-width:94vw;' +
        'background:#fff;color:#2a2470;border:3px solid #7a53c4;border-radius:18px;padding:6px 16px 6px 8px;font:700 16px/1.25 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.4);pointer-events:none;transition:opacity .5s';
      pic.style.cssText = 'flex:none;width:' + (r.fresh ? 84 : 48) + 'px;height:' + (r.fresh ? 84 : 48) + 'px';
      pic.innerHTML = C.draw(r.week, !r.fresh);
      var name = C.name(r.week);
      text.textContent = r.fresh ? (sv ? name + ' är din! Se troféhyllan.' : 'You got ' + name + '! See your trophy shelf.')
        : (sv ? 'Veckans figur: ' : 'Creature of the week: ') + r.n + ' / ' + C.NEED;
      t.appendChild(pic); t.appendChild(text);
      doc.body.appendChild(t);
      setTimeout(function () { t.style.opacity = '0'; }, r.fresh ? 6000 : 4500);
      setTimeout(function () { t.remove(); }, r.fresh ? 6600 : 5100);
    });
  }

  // Tells the mailbox about the finished daily, until it has answered once.
  var dailyBusy = false, dailyTries = 0;
  function sendDaily() {
    var day = (ls('mb.daily.' + GAME) || '').split(',')[0];
    if (!day || dailyBusy || !live() || ls('mb.point.' + GAME) === day || day < dayKey(Date.now() - 864e5)) return;
    dailyBusy = true;
    post('/daily', { game: GAME, cid: cid(), name: nameMe(), day: day }).then(function (r) {
      ls('mb.point.' + GAME, day);
      dailyBusy = false;
      if (r.point > 0) showPoint(r.point, '🏆');
      if (r.present) pop(swedish() ? '🎁 Du vann en present att ge bort!' : '🎁 You won a present to give away!', 5500);
    }, function (err) {
      // Refused (such as by an older mailbox): not again on this page. Otherwise soon, a few times.
      if (err && err.status >= 400 && err.status < 500 && err.status !== 429) return;
      if (++dailyTries < 5) setTimeout(function () { dailyBusy = false; sendDaily(); }, 30e3 * dailyTries);
    });
  }

  // Points for a finished daily or a new badge. The next one waits until this one is gone.
  var pointFree = 0;
  function swedish() { return /^sv/i.test(doc.documentElement.lang || ''); }
  function showPoint(n, icon) {
    pop(swedish() ? icon + ' +' + n + ' poäng i Hall of Fame!' : icon + ' +' + n + (n === 1 ? ' point' : ' points') + ' in the Hall of Fame!', 4500);
  }
  // The picture everyone in the arcade uncovers together (Kalle, 26 Dec 2026): a finished round gave pieces of it.
  // w: { add, first: the player's first this week, n, goal, done }, from the mailbox. Nothing when the round gave none.
  function pieces(w) {
    if (!w || !(w.add > 0)) return;
    var sv = swedish(), left = w.goal - w.n, text = sv ? '🖼️ +' + w.add + (w.add === 1 ? ' bit' : ' bitar') : '🖼️ +' + w.add + (w.add === 1 ? ' piece' : ' pieces');
    if (w.done) pop(text + (sv ? '. Bilden är klar!' : '. The picture is complete!'), 4500);
    else pop(text + ' · ' + (left <= 25 ? (sv ? left + ' kvar!' : left + ' to go!') : w.n + ' / ' + w.goal), 2200);
  }
  function pop(text, ms) {
    var now = Date.now(), wait = Math.max(0, pointFree - now);
    pointFree = now + wait + ms + 700;
    if (wait) setTimeout(function () { popNow(text, ms); }, wait); else popNow(text, ms);
  }
  // text: words for the usual sign, or an element that brings its own look (shared/record.js).
  function popNow(text, ms) {
    var t = text.nodeType ? text : doc.createElement('div');
    if (t !== text) {
      t.setAttribute('role', 'status');
      t.textContent = text;
      t.style.cssText = 'position:fixed;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);z-index:9250;background:#fff36b;color:#2a2470;' +
        'border:3px solid #ff53a6;border-radius:999px;padding:10px 18px;font:700 17px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;white-space:nowrap;' +
        'box-shadow:0 4px 16px rgba(0,0,0,.4);pointer-events:none;transition:opacity .5s';
    }
    doc.body.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; }, ms);
    setTimeout(function () { t.remove(); }, ms + 600);
  }

  var lastFinished = 0;
  function finished(countOnly) {
    nameMe();
    if (countOnly !== true) {
      if (root.MoreGames) root.MoreGames.roundOver(); else root.MailboxRoundOver = true;
    }
    if (!GAME || !live()) return;
    var now = Date.now();
    if (now - lastFinished < FINISHED_EVERY) return;
    lastFinished = now;
    played(); // a round can't end without a start (also covers games that never got a tap)
    var done = !!ls('mb.open.' + GAME);
    ls('mb.open.' + GAME, '');
    post('/play', { game: GAME, cid: cid(), name: nameMe(), kind: 'finished', done: done }).then(function (r) { pieces(r.together); if (r.points > 0) showPoint(r.points, '🐾'); invited(r.invited); }).catch(function () {});
  }

  // Somebody who came with a friend's invitation has finished a round on one more day. w: { days, need }, from the mailbox.
  function invited(w) {
    if (!w || !(w.days > 0)) return;
    var sv = swedish();
    if (w.days >= w.need) pop(sv ? '🧺 Du vann en korg till stugan!' : '🧺 Basket won! It’s in your cabin', 5500);
    else pop(sv ? '🧺 Välkomstkorg: dag ' + w.days + ' av ' + w.need : '🧺 Welcome basket: day ' + w.days + ' of ' + w.need, 3500);
  }

  // World leaderboard: send a score, read a board.
  // season: the best this month, for the friends' leagues.
  function score(game, name, best, today, day, season) {
    if (!live()) return Promise.reject(new Error('Scores are only sent from the real site.'));
    return post('/score', { game: game, cid: cid(), name: name, best: best, today: today, day: day, season: season })
      .then(function (b) { if (b && b.points > 0) showPoint(b.points, '🐾'); return b; });
  }
  function board(game, day) {
    return get('/scores?game=' + encodeURIComponent(game) + '&day=' + encodeURIComponent(day || '') + '&cid=' + encodeURIComponent(cid()));
  }

  // The weekly cup (shared/cup.js): this week's game and board, and a finished round.
  function cup() { return get('/cup?cid=' + encodeURIComponent(cid())); }
  function cupScore(week, score) {
    return post('/cup', { game: GAME, cid: cid(), name: nameMe(), week: week, score: score });
  }

  // Badges, medals and creatures that were won, for points in the Hall of Fame (shared/awards.js).
  function awards(ids, old) { return post('/awards', { cid: cid(), name: nameMe(), ids: ids, old: !!old }); }

  // A player's progress, kept under a code (progress.html).
  // The player's room, for the friends in their league (shared/roomsend.js). Answers { kept }.
  function room(link) { return post('/room', { cid: cid(), link: link }); }
  // The guest book in a room (cabin.html). Without o: the player's own. o: { do: 'sign' | 'seen' | 'tear', ... }. Answers { book }.
  function book(o) { return o ? post('/book', Object.assign({ cid: cid(), name: nameMe() }, o)) : get('/book?cid=' + encodeURIComponent(cid())); }
  // Squads and their battles (squads.html and shared/battle.js). The answers are described in the mailbox's own file.
  function squads(code) { return get('/squads?cid=' + encodeURIComponent(cid()) + (code ? '&code=' + encodeURIComponent(code) : '')); }
  function squad(o) { return post('/squad', Object.assign({ cid: cid(), name: nameMe() }, o)); }
  function battle(code) { return get('/battle?code=' + encodeURIComponent(code) + '&cid=' + encodeURIComponent(cid())); }
  function battleRound(o) { return post('/battle', Object.assign({ cid: cid(), name: nameMe() }, o)); }
  // King of the Hill (hill.html). A match begins: { match, of, real, seat, start: 1 }. How it went: { match, place, of, real, seat, got: { folder: score },
  // told: { 1-3: the seat seen in that place } }. Answers { points, done, held }: points for the podium, and if a member has to look at it first.
  function hill(o) { return post('/hill', Object.assign({ cid: cid(), name: nameMe() }, o)); }
  // Duels (duel.html): the player's own, one from an invitation, and a move: { do: 'create' | 'join' | 'pick' | 'score' | 'leave' | 'seen', ... }.
  function duels() { return get('/duels?cid=' + encodeURIComponent(cid())); }
  function duel(o) { return typeof o === 'string' ? get('/duel?code=' + encodeURIComponent(o) + '&cid=' + encodeURIComponent(cid())) : post('/duel', Object.assign({ cid: cid(), name: nameMe() }, o)); }
  // Hold the hill (Kalle, 28 Dec 2026): one player holds it until someone beats their score, and every day on it gives points. For games on
  // the shelf "peak" in their game.json, which call this with the score of every finished round. The arcade page shows who holds it.
  function peak(score) {
    if (HILL || !(score > 0) || !live()) return;
    post('/peak', { game: GAME, cid: cid(), name: nameMe(), score: score }).then(function (r) {
      if (r.took) pop('⛰️ You took the hill!', 4500);
      else if (r.raised) pop('⛰️ Your hill is harder to take now!', 3000);
    }).catch(function () { /* no internet, or an older mailbox */ });
  }
  function save(body) { return post('/save', body, true); }
  function load(code) { return post('/load', { code: code }); }

  // The picture a player has chosen: their creature of the week, by its Monday ("pic" in the lists from the mailbox).
  // Gives a <span>, empty until the drawing has been fetched, or null for no picture.
  var pets = null;
  function pet(week, size) {
    if (!/^\d{4}-\d\d-\d\d$/.test(week || '')) return null;
    var s = doc.createElement('span'), fill = function () { s.innerHTML = root.Creatures.draw(week); };
    s.className = 'vb-pet';
    s.style.cssText = 'display:inline-block;flex:none;vertical-align:middle;width:' + size + 'px;height:' + size + 'px';
    if (root.Creatures) fill();
    else if (pets) pets.push(fill);
    else if (add) { pets = [fill]; add('creatures.js', function () { pets.forEach(function (f) { f(); }); pets = null; }); }
    return s;
  }

  // ---- Short links (Kalle, 27 Dec 2026). The mailbox keeps the long one as it was, and never one that says who is playing (#vp.). ----
  var SHORT = /#s=([0-9A-Za-z]{8})(?![0-9A-Za-z])/, PRIVATE = /^(vp\.|s=|code=)/, SHORT_ENOUGH = 24, shorts = {}, asking = {};
  function shorten(link, then) {
    var base = loc.origin + '/', long = String(link).replace(/\/index\.html#/, '/#'), at = long.indexOf('#'), hash = at < 0 ? '' : long.slice(at + 1);
    if (shorts[link]) { then(shorts[link]); return; }
    if (hash.length <= SHORT_ENOUGH || PRIVATE.test(hash) || long.indexOf(base) !== 0 || !live()) { then(link); return; }
    if (asking[link]) { asking[link].push(then); return; }
    asking[link] = [then];
    function done(answer) { var all = asking[link] || []; delete asking[link]; all.forEach(function (f) { f(answer); }); }
    var late = setTimeout(function () { done(link); }, 3000);
    post('/link', { cid: cid(), link: long.slice(base.length) }).then(function (r) {
      if (/^[0-9A-Z]{8}$/.test(r.code || '')) shorts[link] = long.slice(0, at) + '#s=' + r.code;
    }, function () { /* no internet, or an older mailbox */ }).then(function () { clearTimeout(late); done(shorts[link] || link); });
  }
  // The long link behind a short one, or in a text with one: a promise of 'quilt/#...', or null when there is none in it.
  function longLink(text) {
    var m = SHORT.exec(String(text));
    return m ? get('/link?code=' + m[1]).then(function (r) { return String(r.link); }) : null;
  }
  // This page was opened with a short link: it starts again with the long one. Until then nothing can be tapped.
  function openShort() {
    var sv = doc.documentElement.lang === 'sv', say = function (en, s) { return sv ? s : en; }, cover = doc.createElement('div'), words = doc.createElement('p');
    cover.id = 'vb-opening'; cover.setAttribute('role', 'status');
    cover.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;box-sizing:border-box;background:#2b1450;color:#fff;font:700 19px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;text-align:center';
    words.style.margin = '0'; words.textContent = say('Opening\u2026', 'Öppnar\u2026'); cover.appendChild(words);
    var old = doc.getElementById('vb-opening'); if (old) old.remove();
    doc.body.appendChild(cover);
    function button(text, act) {
      var b = doc.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', act);
      b.style.cssText = 'min-width:200px;min-height:50px;padding:8px 20px;border:0;border-radius:14px;background:#fff36b;color:#2a2470;font:inherit;cursor:pointer';
      cover.appendChild(b);
    }
    function go(hash) { root.history.replaceState(null, '', loc.pathname + loc.search + hash); loc.reload(); }
    var late = new Promise(function (ok, no) { setTimeout(function () { no(new Error('late')); }, 12000); });
    Promise.race([longLink(loc.hash), late]).then(function (link) {
      link = link.replace(/^room\.html#/, 'cabin.html#'); // its name until 28 Dec 2026
      var at = link.indexOf('#'), hash = link.slice(at + 1);
      if (at < 0 || !hash || PRIVATE.test(hash) || '/' + link.slice(0, at) !== loc.pathname.replace(/index\.html$/, '')) throw Object.assign(new Error(), { status: 404 });
      go('#' + hash);
    }).catch(function (e) {
      var gone = e.status === 404;
      words.textContent = gone ? say('That link doesn\u2019t work. Ask your friend to send it again.', 'Länken fungerar inte. Be din vän att skicka den igen.') : say('The link could not be opened. Check the internet and try again.', 'Länken gick inte att öppna. Kolla internet och försök igen.');
      if (!gone) button(say('Try again', 'Försök igen'), function () { loc.reload(); });
      button(say('Go on without it', 'Fortsätt utan den'), function () { go(''); });
    });
  }
  var opening = !HILL && /^#s=[0-9A-Za-z]{8}$/.test(loc.hash) && live();
  if (opening) { if (doc.body) openShort(); else doc.addEventListener('DOMContentLoaded', openShort); }
  root.addEventListener('hashchange', function () { if (!HILL && /^#s=[0-9A-Za-z]{8}$/.test(loc.hash) && live()) openShort(); });

  // How many players tried and solved a level. Sends the player's first try and
  // first solve, answers { tried, solved } for everyone (the player included).
  function solve(game, level, tried, solved) {
    if (!live()) return Promise.reject(new Error('Only sent from the real site.'));
    return post('/solve', { game: game, cid: cid(), level: String(level), tried: !!tried, solved: !!solved });
  }

  // The first real input counts as "played" (page views from bots or link previews don't).
  var INPUTS = ['pointerdown', 'keydown', 'touchstart'];
  function firstInput() {
    INPUTS.forEach(function (ev) { doc.removeEventListener(ev, firstInput, true); });
    played();
  }
  INPUTS.forEach(function (ev) { doc.addEventListener(ev, firstInput, true); });

  var self = doc.currentScript, add = null;
  if (self && self.src && !root.MAILBOX_ONLY) { // back.html needs nothing more
    add = function (file, then) {
      var s = doc.createElement('script');
      s.src = self.src.replace(/mailbox\.js.*$/, file);
      s.async = true;
      if (then) s.onload = then;
      doc.head.appendChild(s);
    };
    add('moregames.js');
    add('winshare.js'); // the picture to share after a round, and "Can you beat me?" links
    if (!root.Offline) add('offline.js'); // keeps the game on the phone, to play without internet
    var cupToo = function () { if (GAME && root.DailyRun) add('cup.js'); };
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', cupToo); else cupToo();
  }

  // Presents for friends (cabin.html). Without o: what there is. o: { do: 'send' | 'open', ... }.
  function presents(o) { return o ? post('/presents', Object.assign({ cid: cid(), name: nameMe() }, o)) : get('/presents?cid=' + encodeURIComponent(cid())); }
  // The player's invitations and who came with them (cabin.html). seen: the player knows now. Answers what shared/invites.js reads.
  function invites() { return post('/invites', { cid: cid(), name: nameMe(), do: 'seen' }); }
  var api = { wayBack: wayBack, presents: presents, invites: invites, shorten: shorten, longLink: longLink, opening: opening, url: URL_, game: GAME, cid: cid, live: live, device: device, time: time, played: played, pop: pop, finished: finished, dailyDone: dailyDone, dailyMarks: dailyMarks, score: score, board: board, solve: solve, cup: cup, cupScore: cupScore, awards: awards, room: room, book: book, squads: squads, squad: squad, battle: battle, battleRound: battleRound, hill: hill, duels: duels, duel: duel, peak: peak, showPoint: showPoint, pet: pet, save: save, load: load, nameMe: nameMe, isGiven: isGiven, WORDS: WORDS };

  welcome();
  showDaily();
  if (GAME) sendDaily(); // one from before that didn't get through
  root.Mailbox = api;
  if (GAME && add && !HILL) add('toarcade.js'); // the way back to the arcade, on the start screen
  if (GAME && add) add('awards.js'); // points for new badges
  if (GAME && add && !HILL) add('record.js'); // cheers when the player beats their own best
  if (GAME && add) add('roomsend.js'); // the player's room, for friends who visit
  if (GAME && add && !HILL) add('battle.js'); // rounds for the player's squad while a battle is on
  if (GAME && add) add('arcadestats.js'); // time played and more, for the badges on the trophy shelf
  if (root.opener) {
    root.addEventListener('message', function (e) {
      var m = e.data, V = root.VBSettings;
      // Newer settings or favourites than the game knew (shared/settings.js).
      if (e.origin === PLANNER && m && m.type === 'vb-settings' && V) { V.take(m.settings); V.takeFavs(m.favs); tell(); return; }
      if (e.origin !== PLANNER || !m || m.type !== 'vb-rename' || typeof m.name !== 'string' || !m.name) return;
      ls('lb.name', m.name.slice(0, 20));
      tell();
    });
    tell();
    setInterval(tell, 2000);
    doc.addEventListener('visibilitychange', tell);
    root.addEventListener('pagehide', tell);
  }
})(this);
