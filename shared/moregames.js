/* 🎮 More games: the way from a game to the next one, and back to the arcade.
 *
 * When a round ends (Mailbox.finished() in shared/mailbox.js, which loads this file) a small
 * "More games" tab slides in on the screen edge, under the 🏆 tab. It goes away with the
 * player's next tap elsewhere, so it is never in the way of the next round. Tapping it opens a
 * sheet with two similar games and a button to all games on the public planner. The 🏆 board
 * has a "More games" button too (shared/leaderboard.js), for games that have no rounds.
 *
 * The games come from the public planner's list, fetched only when the sheet opens. Without a
 * connection the sheet still has the button to the arcade.
 * Turn the tab off in a game with <html data-moregames="off">.
 * The rules part (similar) has no DOM so Node can test it. */
(function (root) {
  'use strict';

  var ARCADE = 'https://peasant-s-bargain.github.io/vp-planner/';
  var LIST = ARCADE + 'data/seed.json';
  var SITE = 'https://kallejandersson.github.io/';

  // ---------- rules (no DOM) ----------
  function folderOf(g) {
    var m = /^https:\/\/kallejandersson\.github\.io\/([A-Za-z0-9_-]+)\/(?:index\.html)?$/.exec((g && g.url) || '');
    return m ? m[1] : '';
  }
  // The n games most like the one in `folder`: same shelves in planner.json ("Party",
  // "Kids", ...) count most, then same categories. Games not played yet go first, then the
  // planner's ranking decides. opts: { phone, seen(folder), n }.
  function similar(data, folder, opts) {
    opts = opts || {};
    var games = (data && data.games) || [], rank = (data && data.ranking) || [];
    var shelves = ((data && data.shelves) || []).filter(function (s) { return s && Array.isArray(s.games) && s.id !== 'start' && s.id !== 'daily'; });
    var me = games.filter(function (g) { return folderOf(g) === folder; })[0];
    function kids(g) { return shelves.some(function (s) { return s.id === 'kids' && s.games.indexOf(g.id) >= 0; }); }
    function place(g) { var i = rank.indexOf(g.id); return i < 0 ? 1e6 : i; }
    return games.filter(function (g) {
      var f = folderOf(g);
      return f && f !== folder && !(opts.phone && g.mobile === 'no');
    }).map(function (g) {
      var score = 0;
      if (me) {
        shelves.forEach(function (s) { if (s.games.indexOf(me.id) >= 0 && s.games.indexOf(g.id) >= 0) score += 2; });
        (me.categories || []).forEach(function (c) { if ((g.categories || []).indexOf(c) >= 0) score += 1; });
        if (kids(me) && kids(g)) score += 2;
      }
      if (opts.seen && opts.seen(folderOf(g))) score -= 3;
      return { g: g, score: score };
    }).sort(function (a, b) { return b.score - a.score || place(a.g) - place(b.g); })
      .slice(0, opts.n || 2)
      .map(function (x) { return { title: x.g.title, folder: folderOf(x.g) }; });
  }

  var api = { similar: similar, folderOf: folderOf, ARCADE: ARCADE };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- look ----------
  var doc = root.document;
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(root.location.pathname) || [])[1] || '';
  function T(en, sv) { return /^sv/i.test(doc.documentElement.lang || '') ? sv : en; }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var CSS = '' +
    '.mg-tab{position:fixed;z-index:9000;right:0;top:calc(44% + 52px);width:62px;padding:6px 4px 7px;border:2px solid #fff;border-right:none;border-radius:12px 0 0 12px;' +
    'background:#ff53a6;color:#fff;font:700 11px/1.15 system-ui,-apple-system,Segoe UI,sans-serif;text-align:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.35);animation:mg-in .35s ease-out}' +
    '.mg-tab b{display:block;font-size:19px;line-height:1.1}' +
    '.mg-tab.mg-share{background:#fff36b;color:#2a2470;border-color:#ff53a6}' +
    '@keyframes mg-in{from{transform:translateX(100%)}to{transform:none}}' +
    '@media (prefers-reduced-motion:reduce){.mg-tab{animation:none}}' +
    '.mg-ov{position:fixed;inset:0;z-index:9300;background:rgba(15,15,25,.72);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;font:16px/1.35 system-ui,-apple-system,Segoe UI,sans-serif}' +
    '.mg-card{background:#fffdf7;color:#2b2622;border-radius:18px;width:100%;max-width:380px;max-height:92vh;overflow:auto;padding:16px;box-sizing:border-box;box-shadow:0 10px 40px rgba(0,0,0,.4)}' +
    '.mg-card h2{margin:0 40px 12px 0;font:700 20px/1.3 system-ui,sans-serif;color:#2b2622}' +
    // Undo the game's own <button> look, so the ✕ sits in the middle of its circle.
    '.mg-ov .mg-x{float:right;display:flex;align-items:center;justify-content:center;box-sizing:border-box;margin:0;padding:0;min-width:0;min-height:0;border:none;box-shadow:none;transform:none;background:#eee5d8;border-radius:50%;width:36px;height:36px;font:18px/1 system-ui,sans-serif;letter-spacing:0;cursor:pointer;color:#2b2622}' +
    '.mg-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
    '.mg-two:empty{display:none}' +
    '.mg-game{display:block;border:2px solid #e4d5bd;border-radius:12px;overflow:hidden;background:#fff;color:#2b2622;text-decoration:none;font-weight:700;font-size:14px}' +
    '.mg-game img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;background:#eee5d8}' +
    '.mg-game span{display:block;padding:8px}' +
    '.mg-all{display:block;margin-top:12px;padding:12px;border-radius:12px;background:#ff53a6;color:#fff;text-align:center;text-decoration:none;font-weight:700}';

  var tab = null, shareTab = null, ov = null, list = null, timer = 0, styled = false;
  function style() {
    if (styled) return;
    styled = true;
    var s = el('style'); s.textContent = CSS; doc.head.appendChild(s);
  }

  function hide() {
    clearTimeout(timer);
    doc.removeEventListener('pointerdown', away, true);
    if (tab) { tab.remove(); tab = null; }
    if (shareTab) { shareTab.remove(); shareTab = null; }
  }
  // Any tap outside this file's and the 🏆 board's own things means the player goes on playing.
  function away(e) {
    if (e.target.closest && e.target.closest('.mg-tab,.mg-ov,.lb-ov,.lb-btn,.ws-ov')) return;
    hide();
  }

  // Called when a round ends. Waits a moment, so the result is seen first and the last taps
  // of the round don't count as "goes on playing".
  function roundOver() {
    if (doc.documentElement.getAttribute('data-moregames') === 'off') return;
    clearTimeout(timer);
    timer = setTimeout(show, 1500);
  }
  function show() {
    if (tab || ov) return;
    style();
    tab = el('button', 'mg-tab');
    tab.type = 'button';
    tab.appendChild(el('b', '', '🎮'));
    tab.appendChild(doc.createTextNode(T('More games', 'Fler spel')));
    // Under the 🏆 tab where that sits on the right edge, wherever the game has put it.
    var lb = doc.querySelector('.lb-btn.lb-edge:not(.lb-left)');
    if (lb) {
      var r = lb.getBoundingClientRect();
      if (r.height) tab.style.top = Math.min(r.bottom + 8, root.innerHeight - 70) + 'px';
    }
    tab.addEventListener('click', function (e) { e.stopPropagation(); open(); });
    doc.body.appendChild(tab);
    // 📣 Share, right under it, for a player with a score (shared/winshare.js).
    if (root.WinShare && root.WinShare.ready()) {
      shareTab = el('button', 'mg-tab mg-share');
      shareTab.type = 'button';
      shareTab.appendChild(el('b', '', '📣'));
      shareTab.appendChild(doc.createTextNode(T('Share', 'Dela')));
      shareTab.addEventListener('click', function (e) { e.stopPropagation(); hide(); root.WinShare.score(); });
      doc.body.appendChild(shareTab);
      var box = tab.getBoundingClientRect(), top = Math.min(box.top, root.innerHeight - box.height - shareTab.offsetHeight - 14);
      tab.style.top = top + 'px';
      shareTab.style.top = top + box.height + 6 + 'px';
    }
    dodge();
    doc.addEventListener('pointerdown', away, true);
  }
  // Slides the tabs along the edge if they would cover a button or a word of the result.
  function dodge() {
    var LB = root.Leaderboard;
    if (!LB || !LB.inTheWay || root.innerWidth > 1000) return;
    var start = parseFloat(tab.style.top) || tab.offsetTop, gap = tab.offsetHeight + 6, all = shareTab ? gap + shareTab.offsetHeight : tab.offsetHeight;
    tab.style.visibility = 'hidden'; if (shareTab) shareTab.style.visibility = 'hidden';
    for (var d = 0; d < root.innerHeight; d += 8) {
      for (var s = 1; s > -2; s -= 2) {
        var top = start + s * d;
        if (top < 56 || top + all > root.innerHeight - 8 || LB.inTheWay(tab, top, all)) continue;
        tab.style.top = top + 'px'; if (shareTab) shareTab.style.top = top + gap + 'px';
        d = root.innerHeight; break;
      }
    }
    tab.style.visibility = ''; if (shareTab) shareTab.style.visibility = '';
  }

  function close() { if (ov) { ov.remove(); ov = null; } }
  function seen(folder) { try { return !!localStorage.getItem('mb.seen.' + folder); } catch (e) { return false; } }

  function open() {
    hide(); close(); style();
    ov = el('div', 'mg-ov');
    // Games listen for taps and keys on the whole page: keep the sheet's own to itself.
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'keydown'].forEach(function (ev) {
      ov.addEventListener(ev, function (e) { e.stopPropagation(); });
    });
    ov.addEventListener('click', function (e) { e.stopPropagation(); if (e.target === ov) close(); });
    var card = el('div', 'mg-card'), x = el('button', 'mg-x', '✕'), two = el('div', 'mg-two');
    x.type = 'button';
    x.setAttribute('aria-label', T('Close', 'Stäng'));
    x.addEventListener('click', close);
    card.appendChild(x);
    card.appendChild(el('h2', '', T('🎮 More games like this', '🎮 Fler spel som det här')));
    card.appendChild(two);
    var all = el('a', 'mg-all', T('See all games', 'Se alla spel'));
    all.href = ARCADE;
    card.appendChild(all);
    ov.appendChild(card);
    doc.body.appendChild(ov);

    var mine = ov;
    (list ? Promise.resolve(list) : fetch(LIST).then(function (r) { return r.ok ? r.json() : null; })).then(function (d) {
      list = d;
      if (ov !== mine || !d) return;
      similar(d, GAME, { phone: root.matchMedia && root.matchMedia('(pointer:coarse)').matches, seen: seen, n: 2 }).forEach(function (g) {
        var a = el('a', 'mg-game'), img = el('img');
        a.href = SITE + g.folder + '/';
        img.alt = ''; img.src = '/planner/thumbs/' + g.folder + '.jpg';
        a.appendChild(img);
        a.appendChild(el('span', '', '▶ ' + g.title));
        two.appendChild(a);
      });
    }).catch(function () { /* offline: the button to the arcade is still there */ });
  }

  api.roundOver = roundOver; api.open = open; api.close = close; api.hide = hide;
  root.MoreGames = api;
  if (root.MailboxRoundOver) roundOver(); // a round ended before this file was here
})(typeof window !== 'undefined' ? window : this);
