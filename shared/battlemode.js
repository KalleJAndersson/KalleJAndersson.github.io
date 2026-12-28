/* ⚔️ A game opened from a squad battle (Kalle, 26 Dec 2026): <game>/?battle=<code>, the Play button in squads.html.
 *
 * Most games are fair as they are: every round starts from nothing (nothing to do here). Two kinds need help, and load this
 * file right after shared/settings.js, before their own scripts:
 *
 * FRESH  Games with a score where a run, coins or upgrades are saved between visits. In a battle those saves are put aside:
 *        the game sees an empty save of its own for this battle, so everyone starts from zero, and the ordinary one is not touched.
 *        [] = nothing is saved, but a run gives its score many times, so it must not have begun before the battle.
 * LEVELS Games with levels. Three of the harder ones are drawn, the same for both squads (the seed comes with the battle) and
 *        open for everyone. Stars first, then speed; each player's best on every level counts, added up. The ordinary save is not touched.
 *        A game's own frame calls BattleMode.mount({ play(n), word }), open() instead of its title, and won(n, stars, secs).
 *
 * NEW GAME: "battle" among the shelves in its game.json, with "battleLevels" if it has levels (shared/tools/games.js writes LEVELS). A line
 * in FRESH below if its save has to be empty for a battle. FRESH and LEVELS games have this file in their index.html.
 * Not possible: idle games that grow for days, party games without a round alone, and Burrow (its score only means something at the end:
 * a shelter that was just begun already has 775 points).
 * Save: <key>@<battle code>, thrown away when the battle is no longer known.
 *
 * King of the Hill (hill.html) opens the FRESH games in the same way, with ?hill=<the round> in place of a battle: an empty save for every round.
 * So do duels (duel.html). */
(function (root) {
  'use strict';
  var FRESH = {
    cottoncandy: [], flapjacks: [], jamjar: [], dumplings: [],
    mazerunner: ['mj.save'], poppost: ['pp.run'], sockline: ['sockline.save'], squeakypeek: ['sp.run', 'sp.best', 'sp.tower'],
    picnic: ['picnicpack-v1'], hedgelight: ['hedgelight-v1', 'hedgelight.run'], sneezerocket: ['sneezerocket.v1']
  };
  // [first, last]: the levels to draw from, the harder part of the ordinary ones.
  var LEVELS = {
    quilt: [30, 60], nightbus: [13, 24], caferegulars: [13, 24], oddmachine: [17, 30], marketscales: [17, 30], steppingstones: [17, 30],
    boobreakfast: [18, 30], handsfull: [18, 30], gravytrain: [18, 30], greaseglory: [18, 30], lootbehold: [18, 30], outtolaunch: [18, 30],
    nothingbutnest: [18, 30], gnomeadvantage: [18, 30], airmoose: [18, 30], sleepwalkinn: [18, 30]
  };
  var DRAWN = 3, MARK = /^(.+)@([A-Za-z0-9]{6,20})$/;

  // ---------- rules (no DOM) ----------
  function needs(game) { return !!(FRESH[game] || LEVELS[game]); }
  // The levels for a seed, easiest first: one from each third, so they are never all alike.
  function draw(game, seed) {
    var p = LEVELS[game], out = [], a = seed >>> 0;
    if (!p) return out;
    for (var i = 0; i < DRAWN; i++) {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), a | 1), n = p[1] - p[0] + 1, from = Math.floor(n * i / DRAWN), to = Math.floor(n * (i + 1) / DRAWN);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      out.push(p[0] + from + Math.floor(((t ^ (t >>> 14)) >>> 0) / 4294967296 * (to - from)));
    }
    return out;
  }
  // A won level: a star more always beats a faster time.
  function points(stars, secs) { return stars > 0 ? 1000 * Math.min(3, stars) + Math.floor(999 * 60 / (60 + Math.max(0, secs))) : 0; }
  function sum(o) { return Object.keys(o).reduce(function (t, k) { return t + o[k]; }, 0); }

  var api = { on: null, needs: needs, draw: draw, points: points, FRESH: FRESH, LEVELS: LEVELS, link: function (game, code) { return game + '/' + (needs(game) ? '?battle=' + code : ''); } };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.BattleMode = api;

  // ---------- browser ----------
  var doc = root.document, store = root.localStorage, GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(root.location.pathname) || [])[1] || '';
  var code = (/[?&]battle=([A-Za-z0-9]{6,12})(?:&|$)/.exec(root.location.search) || [])[1], state = null, mine = null;
  try { state = JSON.parse(store.getItem('mb.squad')); } catch (e) { /* private mode */ }
  function now() { return Date.now() + ((state && state.skew) || 0); }
  if (!needs(GAME)) return;
  var hill = (/[?&]hill=([A-Za-z0-9]{6,20})(?:&|$)/.exec(root.location.search) || [])[1] || '';
  if (hill) code = hill; else if (code) mine = ((state && state.battles) || []).filter(function (b) { return b.code === code && b.playing && b.games.indexOf(GAME) >= 0 && now() >= b.start && now() < b.end; })[0] || null;
  try {
    // Saves from battles that are gone
    var known = ((state && state.battles) || []).map(function (b) { return b.code; }).concat(hill || []);
    Object.keys(store).forEach(function (k) { var m = MARK.exec(k); if (m && known.indexOf(m[2]) < 0) store.removeItem(k); });
  } catch (e) { /* private mode */ }
  if (!mine && !hill) { // an old link, or the time is up: the game as usual
    if (code) try { root.history.replaceState(null, '', root.location.pathname + root.location.hash); } catch (e) { /* fine */ }
    return;
  }
  if (mine) api.on = { code: code, foe: mine.foe, end: mine.end, levels: draw(GAME, (mine.seeds || {})[GAME] || 0) };

  // The saves that are put aside
  var aside = LEVELS[GAME] ? [GAME + '.v1'] : FRESH[GAME], S = root.Storage && root.Storage.prototype;
  if (S) ['getItem', 'setItem', 'removeItem'].forEach(function (f) {
    var real = S[f];
    S[f] = function (k) {
      if (this === store && aside.indexOf(String(k)) >= 0) arguments[0] = k + '@' + code;
      return real.apply(this, arguments);
    };
  });

  // ---------- the levels: a page over the game's own title ----------
  var game = null, box = null, KEY = 'battle.levels.' + GAME + '@' + code;
  function best() { try { return JSON.parse(store.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function el(tag, css, text) { var e = doc.createElement(tag); e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  function clock() {
    var s = Math.max(0, Math.ceil((mine.end - now()) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = function (n) { return (n < 10 ? '0' : '') + n; };
    return s ? '⏱ ' + (h ? h + ':' + two(m) : m) + ':' + two(s % 60) : 'Time is up!';
  }
  function paint() {
    if (!box) return;
    var had = best(), time = el('p', 'margin:0;font-size:24px;font-weight:800;font-variant-numeric:tabular-nums', clock()), over = now() >= mine.end;
    box.textContent = '';
    var card = el('div', 'width:min(100%,420px);margin:auto;display:grid;gap:12px;text-align:center');
    card.appendChild(el('h2', 'margin:0;font-size:24px;line-height:1.2;color:#ffe27a;overflow-wrap:anywhere', '⚔️ Battle' + (mine.foe ? ' against ' + mine.foe : '')));
    card.appendChild(time);
    api.on.levels.forEach(function (n) {
      var b = el('button', 'display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:64px;margin:0;padding:10px 18px;border:0;border-bottom:4px solid rgba(0,0,0,.3);border-radius:16px;' +
        'background:' + (had[n] ? '#fff36b;color:#2a2470' : '#3f8500;color:#fff') + ';font:800 20px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer;opacity:' + (over ? '.5' : '1'));
      b.type = 'button'; b.disabled = over;
      b.appendChild(el('span', '', game.word + ' ' + n));
      b.appendChild(el('span', 'white-space:nowrap', had[n] ? '⭐'.repeat(Math.floor(had[n] / 1000)) + ' ' + had[n].toLocaleString('en') : 'Play'));
      b.addEventListener('click', function () { box.hidden = true; box.style.display = 'none'; game.play(n); });
      card.appendChild(b);
    });
    card.appendChild(el('p', 'margin:0;font-size:17px;font-weight:700', 'Your points: ' + sum(had).toLocaleString('en')));
    card.appendChild(el('p', 'margin:0;font-size:15px;line-height:1.35;opacity:.85', 'Win all three. Stars count most, then speed. You can try again: your best on each level counts.'));
    var back = el('a', 'min-height:44px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:17px;font-weight:700', 'See the battle');
    back.href = '../squads.html'; card.appendChild(back);
    box.appendChild(card);
    api.tick = function () { time.textContent = clock(); if (!over && now() >= mine.end) paint(); };
  }
  api.mount = function (g) { game = g; root.setInterval(function () { if (api.tick && box && box.style.display !== 'none') api.tick(); }, 500); };
  api.open = function () {
    if (!box) {
      box = el('section', '');
      box.setAttribute('aria-label', 'Squad battle'); box.setAttribute('data-qs-keep', '');
      doc.body.appendChild(box);
    }
    box.hidden = false;
    box.style.cssText = 'position:fixed;inset:0;z-index:9200;display:flex;box-sizing:border-box;overflow-y:auto;padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));' +
      'background:#2b1450;color:#fff;font-family:system-ui,-apple-system,Segoe UI,sans-serif';
    paint();
  };
  // A level is won: shared/battle.js hears about the sum and sends it.
  api.won = function (n, stars, secs) {
    if (now() >= mine.end) return;
    var had = best();
    had[n] = Math.max(had[n] || 0, points(stars, secs));
    try { store.setItem(KEY, JSON.stringify(had)); } catch (e) { /* private mode */ }
    doc.dispatchEvent(new root.CustomEvent('vb-round', { detail: { score: sum(had) } }));
  };
})(typeof self !== 'undefined' ? self : this);
