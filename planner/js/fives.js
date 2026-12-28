// High fives (Kalle, 28 Dec 2026): when a friend sets a record or wins a trophy, one tap cheers for it, and the friend is told next time.
// Friends are the players in the same arcade. The mailbox knows what they have done and who has cheered (worker/fives.js); this draws the
// part of the page, #fives in index.html: at most one line with the high fives the player got, and one with a friend's news.
// It gives no points.
//
// js/app.js starts it with what it needs from the page and calls draw(fives): `fives` from GET /ranking.
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HighFives = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- words (no DOM) ----------
  function read(what) { var i = what.indexOf(':'), rest = what.slice(i + 1).split(':'); return { kind: what.slice(0, i), all: what.slice(i + 1), a: rest[0], b: rest[1] }; }
  var PLACE = { 1: 'first', 2: 'second', 3: 'third' };
  function month(season) { return new Date(season + '-15T12:00:00').toLocaleDateString('en', { month: 'long' }); }

  // What a friend did, after their name, or what the player is cheered for, after "for your". null: a game or a badge that is not known here.
  // Parts in [ ] are written in bold. look: { game(id): title or null, badge(award): { name, from, pet? } or null }
  function did(n, look) {
    var w = read(n.what), g = w.kind === 'record' && look.game(w.a), b = w.kind === 'award' && look.badge(w.all);
    if (g) return n.first ? ['is number one in the world in ', [g], '!'] : ['set a new personal record in ', [g], '!'];
    if (b) return b.pet ? ['won the creature ', [b.name], '!'] : b.from === 'Medal' ? ['won ', [b.name], '!'] : ['won the badge ', ['“' + b.name + '”'], (b.from === 'VB Arcade' ? '' : ' in ' + b.from) + '!'];
    if (w.kind === 'cup' && PLACE[w.b]) return ['came ' + PLACE[w.b] + ' in the ', ['weekly cup'], '!'];
    if (w.kind === 'month' && PLACE[w.b]) return ['came ' + PLACE[w.b] + ' in the ', [month(w.a) + ' list'], '!'];
    return null;
  }
  function reason(what, look) {
    var w = read(what), g = w.kind === 'record' && look.game(w.a), b = w.kind === 'award' && look.badge(w.all);
    if (g) return ['record in ', [g]];
    if (b) return b.pet ? ['creature ', [b.name]] : b.from === 'Medal' ? [[b.name]] : ['badge ', ['“' + b.name + '”']];
    if (w.kind === 'cup') return ['place in the ', ['weekly cup']];
    if (w.kind === 'month') return ['place in the ', [month(w.a) + ' list']];
    return null;
  }
  // The line about the high fives a player got: "Raffe and Kim gave you a high five for your record in Moo Meets Quack!"
  // got: newest first. name: makes a name fit to show.
  function thanks(got, look, name) {
    var who = got.map(function (f) { return name(f.name); }).filter(function (n, i, a) { return a.indexOf(n) === i; });
    var same = got.every(function (f) { return f.what === got[0].what; }), why = same && reason(got[0].what, look), out = [[who[0]]];
    if (who.length === 2) out.push(' and ', [who[1]]);
    if (who.length > 2) out.push(' and ' + (who.length - 1) + ' other friends');
    out.push(' gave you ' + (got.length > 1 && !same ? got.length + ' high fives' : 'a high five'));
    return why ? out.concat(' for your ', why, '!') : out.concat('!');
  }

  // ---------- the part of the page ----------
  // app: { root, el, petEl, playerName, findGame(id), badgeOf, badgeBook, send(body): a promise of { fives }, ready(), changed(): the part came or went,
  //        fail(message), get(key), set(key, value): the browser's memory }
  var LS_SKIP = 'planner.fives.skip', PAUSE = 1100;
  function start(app) {
    var el = app.el, root = app.root, fives = null, gone = {}, away = {}, busy = false, book = false;
    try { JSON.parse(app.get(LS_SKIP) || '[]').forEach(function (k) { gone[k] = 1; }); } catch (e) { /* none */ }
    var look = { game: function (id) { var g = app.findGame(id); return g ? g.title : null; }, badge: app.badgeOf };
    var key = function (n) { return n.who + ' ' + n.what; }, gotKey = function (f) { return f.name + ' ' + f.what; };

    function words(parts) { return parts.map(function (p) { return Array.isArray(p) ? el('b', { text: p[0] }) : p; }); }
    function face(p) { return app.petEl(p.pic) || el('i', { class: 'five-face', 'aria-hidden': 'true', text: app.playerName(p.name).replace(/^The /, '').charAt(0) || '?' }); }
    function close(label, tap) { return el('button', { type: 'button', class: 'rival-x', 'aria-label': label, title: label, text: '✕', onclick: tap }); }

    function skip(n) {
      gone[key(n)] = 1;
      var old = [];
      try { old = JSON.parse(app.get(LS_SKIP) || '[]'); } catch (e) { /* none */ }
      app.set(LS_SKIP, JSON.stringify(old.concat(key(n)).slice(-60)));
      paint(true);
    }
    function give(n, btn) {
      if (busy) return;
      busy = true;
      btn.classList.add('slap');
      btn.lastChild.textContent = 'High five!';
      app.send({ do: 'give', who: n.who, what: n.what }).then(function () {
        gone[key(n)] = 1;
        return new Promise(function (done) { setTimeout(done, PAUSE); });
      }, function (e) { app.fail(e.message); }).then(function () { busy = false; paint(true); });
    }
    function putAway(got) {
      got.forEach(function (f) { away[gotKey(f)] = 1; });
      paint(true);
      app.send({ do: 'seen' }).catch(function () { /* they show again next time */ });
    }

    // moved: the player tapped something here, so the focus goes on to what comes next.
    function paint(moved) {
      if (busy) return; // the hands are meeting
      var got = ((fives && fives.got) || []).filter(function (f) { return !away[gotKey(f)]; });
      var all = ((fives && fives.news) || []).filter(function (n) { return !gone[key(n)]; });
      if (!book && got.concat(all).some(function (n) { return /^award:(?!cat:|pet:)/.test(n.what); })) {
        book = true; // the names of the badges are on the games' address
        app.badgeBook().then(function () { paint(); });
      }
      var news = all.filter(function (n) { return did(n, look); }), n = news[0], was = root.hidden;
      root.hidden = !app.ready() || !(got.length || n);
      if (root.hidden !== was) app.changed();
      var now = root.hidden ? '' : JSON.stringify([got, n, news.length, got.length && thanks(got, look, app.playerName), n && did(n, look)]);
      if (root.getAttribute('data-key') === now) return;
      root.setAttribute('data-key', now);
      root.textContent = '';
      if (root.hidden) return;
      if (got.length) root.appendChild(el('div', { class: 'five got' }, [
        el('span', { class: 'five-hand', 'aria-hidden': 'true', text: '🖐️' }),
        el('p', {}, words(thanks(got, look, app.playerName))),
        close('Put away', function () { putAway(got); })
      ]));
      if (n) {
        var btn = el('button', { type: 'button', class: 'btn primary five-give', onclick: function () { give(n, btn); } }, [el('span', { class: 'five-hand', 'aria-hidden': 'true', text: '🖐️' }), el('span', { text: 'High five' })]);
        root.appendChild(el('div', { class: 'five' }, [
          face(n),
          el('p', {}, [el('b', { text: app.playerName(n.name) }), ' '].concat(words(did(n, look)))),
          btn,
          close('Skip', function () { skip(n); })
        ]));
      }
      if (moved === true) { var next = root.querySelector('.five-give') || root.querySelector('button'); if (next) next.focus({ preventScroll: true }); }
    }
    // f: null with an older mailbox or without internet. Then nothing shows.
    return { draw: function (f) { if (f !== undefined) fives = f; paint(); } };
  }

  return { did: did, thanks: thanks, start: start };
});
