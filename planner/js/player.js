// Who is playing: the player's name and id on this address, shared with the games on another one.
//
// People play from https://peasant-s-bargain.github.io/vp-planner/ but the games are on
// https://kallejandersson.github.io, and a browser keeps the two addresses' storage apart. So:
//   - a new visitor gets a name ("The Sleepy Player") and an id here, right away;
//   - a ▶ Play link takes them along as #vp.<id>.<renamed>.<name> (added only on the click, so a
//     copied link never carries them). The game keeps them if it does not know the player;
//   - the game tells this page (postMessage to the tab that opened it) who the player is and which
//     scores it has sent. A player the games already know keeps that name and id, here too.
// The games' half is in shared/mailbox.js on the site. Saved under the same names as there:
// "lb.name", "mb.cid" and "lb.sent.<game>"; "lb.renamed" = a name changed here that the games
// have not confirmed yet. On the games' own address (the internal copy) the storage is shared
// and nothing needs handing over.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./store.js'));
  else root.PlannerPlayer = factory(root.PlannerStore);
})(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';

  var GAMES = 'https://kallejandersson.github.io';
  var CID = /^[A-Za-z0-9_-]{8,40}$/;

  // The same words as in the site's shared/mailbox.js (a test there compares them).
  var WORDS = ('Sleepy Brave Sneaky Fluffy Mighty Wobbly Jolly Sparkly Curious Dizzy Cosmic Bouncy Clever Cheeky Daring ' +
    'Dreamy Eager Fancy Fearless Fuzzy Gentle Giggly Glowing Golden Goofy Groovy Happy Heroic Hungry Icy Jazzy Jumpy ' +
    'Kind Lively Lucky Magic Merry Minty Misty Musical Mystic Nimble Noble Odd Peppy Perky Playful Plucky ' +
    'Polite Proud Puzzled Quick Quiet Quirky Rapid Rosy Royal Rusty Salty Secret Shiny Shy Silent Silly Singing ' +
    'Sly Smiling Snappy Snowy Speedy Spicy Splendid Stellar Stormy Sunny Super Swift Tidy Tiny Toasty Tricky Turbo ' +
    'Twirly Unlikely Upbeat Velvet Whistly Wild Wise Witty Wonky Zany Zen Zesty Zippy Dancing Electric ' +
    'Friendly Humble Jubilant Laughing Peckish Radiant Bubbly Breezy Chilly Crafty Crispy Dapper Dashing').split(' ');
  function randomName() { return 'The ' + WORDS[Math.floor(Math.random() * WORDS.length)] + ' Player'; }

  // Two hex digits per letter (names stop at ÿ), so a game that reads its own # links sees nothing in it.
  function tag(p) {
    var hex = p.name.split('').map(function (c) { return ('0' + c.charCodeAt(0).toString(16)).slice(-2); }).join('');
    return '#vp.' + p.cid + '.' + (p.renamed ? 1 : 0) + '.' + hex;
  }

  // What a game's message changes here. me: { cid, name, renamed, sent: { key: text } }, msg from the game.
  // Returns { cid, name, renamed, sent: { only what is new }, tell: name the game should take over, or '' }.
  function merge(me, msg) {
    var name = S.playerName(msg.name), out = { cid: CID.test(msg.cid || '') ? msg.cid : me.cid, name: me.name, renamed: me.renamed, sent: {}, tell: '' };
    if (me.renamed && name !== me.name) out.tell = me.name;
    else { out.renamed = false; out.name = name || me.name; }
    Object.keys(msg.sent && typeof msg.sent === 'object' ? msg.sent : {}).slice(0, 300).forEach(function (key) {
      var e, old = null;
      if (!/^lb\.sent\.[A-Za-z0-9_-]{1,60}(\.finish)?$/.test(key)) return;
      try { e = JSON.parse(msg.sent[key]); } catch (err) { return; }
      if (!e || typeof e !== 'object') return;
      try { old = JSON.parse(me.sent[key]); } catch (err) { /* new here */ }
      e = { name: String(e.name || ''), best: Number(e.best) || 0, today: Number(e.today) || 0, day: String(e.day || '') };
      // This score already went out from here under the current name; the game's copy is older.
      if (old && old.name === out.name && old.best === e.best && old.today === e.today && old.day === e.day) return;
      out.sent[key] = JSON.stringify(e);
    });
    return out;
  }

  var api = { WORDS: WORDS, GAMES: GAMES, tag: tag, merge: merge, randomName: randomName };
  if (typeof window === 'undefined') return api;

  // ---- Browser ----------------------------------------------------------------
  var away = location.origin !== GAMES;

  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); return true; } catch (e) { return false; } }

  api.name = function () { return S.playerName(get('lb.name')); };
  api.cid = function () { return get('mb.cid'); };

  // First visit: a name and an id. A guest who has rated games keeps the id they had.
  api.start = function () {
    if (!CID.test(get('mb.cid'))) {
      var g = {};
      try { g = JSON.parse(get('planner.guest')) || {}; } catch (e) { /* none */ }
      set('mb.cid', CID.test(g.cid || '') ? g.cid : 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
    }
    if (!api.name()) set('lb.name', randomName());
  };

  api.rename = function (to) {
    if (!set('lb.name', to)) return false;
    if (away) set('lb.renamed', '1');
    return true;
  };

  // Hands the player to the games and listens for what they say. changed(): the name or scores moved.
  api.connect = function (changed) {
    if (!away) return;
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a.play, a.thumb-link, a.start-card, a.win-game');
      if (!a || a.origin !== GAMES || a.hash || !api.name() || !CID.test(api.cid())) return;
      var href = a.getAttribute('href'), rel = a.rel;
      a.rel = 'opener'; // lets the game answer
      a.href = href + tag({ cid: api.cid(), name: api.name(), renamed: !!get('lb.renamed') });
      setTimeout(function () { a.setAttribute('href', href); a.rel = rel; }, 0);
    }, true);
    window.addEventListener('message', function (e) {
      var m = e.data;
      if (e.origin !== GAMES || !m || m.type !== 'vb-player') return;
      var sent = {};
      Object.keys(m.sent || {}).forEach(function (k) { sent[k] = get(k); });
      var r = merge({ cid: api.cid(), name: api.name(), renamed: !!get('lb.renamed'), sent: sent }, m);
      set('mb.cid', r.cid); set('lb.name', r.name); set('lb.renamed', r.renamed ? '1' : '');
      Object.keys(r.sent).forEach(function (k) { set(k, r.sent[k]); });
      if (r.tell && e.source) e.source.postMessage({ type: 'vb-rename', name: r.tell }, GAMES);
      changed();
    });
  };
  return api;
});
