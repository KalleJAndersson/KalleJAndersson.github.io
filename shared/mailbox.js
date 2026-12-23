/* Mailbox: the small link between the games and the planner's guest mailbox
 * (a Cloudflare Worker, source in Peasant-s-Bargain/vp worker/guest-mailbox.js).
 *
 * - Play counts: sends "played" the first time someone taps or presses a key in
 *   a game (at most once per 10 minutes per game), and "finished" when a round
 *   ends. Members see the counts on the planner's 📈 Trends → 🎮 Plays page.
 *   No names, no cookies; only a random visitor id that never leaves the mailbox.
 * - Level counts: Mailbox.solve tells how rare it is to solve a level (shared/smart.js).
 * - World leaderboards: shared/leaderboard.js uses Mailbox.score/board.
 * - Player names: a new player is called "The Sleepy Player" (a random word from
 *   WORDS) at the latest when their first game is over, see Mailbox.nameMe(). They can
 *   change it on the 🏆 board or above the planner's Hall of Fame.
 * - Playing from the vp-planner address: its links bring the player's name and id along,
 *   and the game tells it who is playing (the other half is js/player.js in vp).
 *
 * A game reports the end of a round with Mailbox.finished(). DailyRun.finish,
 * Leaderboard.submit and a new score in the leaderboard already do it.
 *
 * It also loads shared/moregames.js and tells it that the round is over, which shows the
 * 🎮 More games tab. Mailbox.finished(true) only counts: used when a score went up but
 * nobody knows if a round ended (the leaderboard's own check of the save).
 *
 * Counts are only sent from the real site (not localhost or automated browsers),
 * unless the page sets window.MAILBOX_FORCE = true (tests).
 * Save: localStorage "mb.cid" (visitor id, shared with the planner's guest id),
 * "lb.name" (the player's name, shared with leaderboard.js and the planner),
 * "mb.seen.<game>" (played here before), sessionStorage "mb.played.<game>". */
(function (root) {
  'use strict';

  var URL_ = root.MAILBOX_URL || 'https://planner-mailbox.burpeesforall.workers.dev';
  var doc = root.document, loc = root.location;
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(loc.pathname) || [])[1] || '';
  var PLAYED_EVERY = 10 * 60e3, FINISHED_EVERY = 15e3;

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

  // Its ▶ Play links end in #vp.<id>.<renamed>.<name in hex>. Only trusted when the visitor
  // really comes from there. A player already known here keeps their id, and their name
  // unless they just changed it in the planner.
  function welcome() {
    var m = /^#vp\.([A-Za-z0-9_-]{8,40})\.([01])\.((?:[0-9a-f]{2}){1,20})$/.exec(loc.hash || '');
    if (!m) return;
    root.history.replaceState(root.history.state, '', loc.pathname + loc.search);
    if (String(doc.referrer).indexOf(PLANNER + '/') !== 0) return;
    var name = m[3].replace(/../g, function (h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ ]/g, '').trim();
    if (!ls('mb.cid') && !ls('planner.guest')) ls('mb.cid', m[1]);
    if (name && (m[2] === '1' || !ls('lb.name'))) ls('lb.name', name);
  }

  // Tells the planner tab that opened this game who is playing and which scores are sent,
  // whenever that changes. It answers with the new name if the player changed it there.
  var told = '';
  function tell() {
    if (!root.opener || !ls('lb.name')) return;
    var sent = {}, text;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k.indexOf('lb.sent.') === 0) sent[k] = localStorage.getItem(k);
      }
    } catch (e) { return; }
    var msg = { type: 'vb-player', cid: cid(), name: ls('lb.name'), sent: sent };
    text = JSON.stringify(msg);
    if (text === told) return;
    told = text;
    try { root.opener.postMessage(msg, PLANNER); } catch (e) { /* that tab is gone */ }
  }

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
  function post(path, body) {
    return fetch(URL_ + path, {
      method: 'POST', body: JSON.stringify(body), keepalive: true,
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
      if (!res.ok) throw new Error('Mailbox answered ' + res.status);
      return res.json();
    });
  }

  function played() {
    if (!GAME || !live()) return;
    var now = Date.now(), last = Number(ss('mb.played.' + GAME)) || 0;
    if (now - last < PLAYED_EVERY) return;
    ss('mb.played.' + GAME, String(now));
    var first = !ls('mb.seen.' + GAME);
    ls('mb.seen.' + GAME, '1');
    post('/play', { game: GAME, cid: cid(), kind: 'played', first: first }).catch(function () {});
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
    post('/play', { game: GAME, cid: cid(), kind: 'finished' }).catch(function () {});
  }

  // World leaderboard: send a score, read a board.
  function score(game, name, best, today, day) {
    if (!live()) return Promise.reject(new Error('Scores are only sent from the real site.'));
    return post('/score', { game: game, cid: cid(), name: name, best: best, today: today, day: day });
  }
  function board(game, day) {
    return get('/scores?game=' + encodeURIComponent(game) + '&day=' + encodeURIComponent(day || '') + '&cid=' + encodeURIComponent(cid()));
  }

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

  var self = doc.currentScript;
  if (self && self.src) {
    var more = doc.createElement('script');
    more.src = self.src.replace(/mailbox\.js.*$/, 'moregames.js');
    more.async = true;
    doc.head.appendChild(more);
  }

  welcome();
  if (root.opener) {
    root.addEventListener('message', function (e) {
      var m = e.data;
      if (e.origin !== PLANNER || !m || m.type !== 'vb-rename' || typeof m.name !== 'string' || !m.name) return;
      ls('lb.name', m.name.slice(0, 20));
      tell();
    });
    tell();
    setInterval(tell, 2000);
    doc.addEventListener('visibilitychange', tell);
    root.addEventListener('pagehide', tell);
  }

  root.Mailbox = { url: URL_, game: GAME, cid: cid, live: live, played: played, finished: finished, score: score, board: board, solve: solve, nameMe: nameMe, isGiven: isGiven, WORDS: WORDS };
})(this);
