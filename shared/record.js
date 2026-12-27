/* 🎉 Personal records (Kalle, 27 Dec 2026): the game celebrates when players beat their own best, not only when they beat others.
 *
 * Loaded by shared/mailbox.js in every game, so a new game needs nothing more than its line in READERS and its call to
 * Leaderboard.season() (shared/leaderboard.js). That file tells two things: a round is over ("vb-round"), and the player's best
 * went up ("vb-beat", { from, to }). Only together are they a personal record, so nothing is said in the middle of a round:
 *   - a game that goes by its best round: "1,240 → 1,380 points"
 *   - a game with levels: only a level that was won before and went better now ("+1 ⭐", "3.2 s faster"). A new level also makes
 *     the total higher, but there was nothing to beat.
 *   - an incremental game: a faster finish. Scores that only ever grow (grow: true) are no records.
 * The arcade's "Most improved this week" is counted by the mailbox, from the same scores.
 * Quiet in King of the Hill and in battles with an empty save: there every round would be a record. */
(function (root) {
  'use strict';
  var STAR = 1e6, SLOWEST = 600; // as in leaderboard.js

  // ---------- rules (no DOM) ----------
  // What was beaten, or null. g: the game's line in READERS, from and to: the best before and now, r: the round (Leaderboard.season).
  // Gives { from, to } to show both, or { stars }, { secs } or { points } gained on one level.
  function what(g, from, to, r) {
    if (!g || g.grow || !(from > 0) || !(to > from)) return null;
    if (g.race) return { from: from, to: to };
    if (!r) return null;
    if (r.level == null) return r.score >= to ? { from: from, to: to } : null;
    if (r.points != null) return to - from < r.points ? { points: to - from } : null;
    if (!g.starTime) return to - from < r.stars ? { stars: to - from } : null;
    if (from < STAR) return null; // the same stars, written in the old way
    var more = Math.floor(to / STAR) - Math.floor(from / STAR), secs = (to % STAR - from % STAR) / 10;
    if (more > 0) return more < r.stars ? { stars: more } : null;
    return r.secs + secs < SLOWEST ? { secs: secs } : null; // else it had no time before
  }

  function number(n, sv) { return Math.round(n).toLocaleString(sv ? 'sv' : 'en'); }
  function time(secs) {
    if (secs < 60) return secs.toFixed(1) + ' s';
    var s = Math.round(secs);
    return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60 + ' min';
  }
  // The line under "Personal record!".
  function words(g, w, sv) {
    var unit = g.unit[sv ? 1 : 0], best = function (n) { return g.fmtBest ? g.fmtBest(n).replace(/^\W+/, '') : n < 1e9 ? number(n, sv) : n.toExponential(2).replace('+', ''); };
    if (w.from) return best(w.from) + ' → ' + best(w.to) + (g.race ? '' : ' ' + unit);
    var here = sv ? ' på den här banan' : ' on this level';
    if (w.stars) return '+' + w.stars + ' ⭐' + here;
    if (w.points) return '+' + number(w.points, sv) + ' ' + (sv ? 'poäng' : w.points === 1 ? 'point' : 'points') + here;
    return time(w.secs) + (g.waiting ? (sv ? ' mindre väntan' : ' less waiting') : sv ? ' snabbare' : ' faster') + here;
  }

  var api = { what: what, words: words };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.PersonalRecord = api;

  // ---------- browser ----------
  var doc = root.document, L = root.Leaderboard, M = root.Mailbox, g = null;
  var round = null, ended = 0, beat = null, JUST = 8000; // ms after a round in which a higher best belongs to it

  doc.addEventListener('vb-beat', function (e) {
    var d = e.detail || {};
    beat = { from: beat ? beat.from : d.from, to: d.to };
    if (Date.now() - ended < JUST) settle(); else if (reader() && g.race) settle();
  });
  doc.addEventListener('vb-round', function (e) {
    round = e.detail; ended = Date.now();
    // The game saves the round now. The leaderboard looks every five seconds, which is late for a cheer.
    setTimeout(function () { if (root.Leaderboard) root.Leaderboard.poll(); if (beat) settle(); }, 900);
  });
  function reader() {
    L = L || root.Leaderboard; M = M || root.Mailbox;
    return (g = L && L.rules.READERS[L.game]);
  }
  function settle() {
    var b = beat;
    beat = null;
    if (!reader() || !M || (root.BattleMode && root.BattleMode.on)) return;
    var w = what(g, b.from, b.to, round);
    if (w) cheer(w);
  }

  var CSS = '.vb-rec{position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));z-index:9245;box-sizing:border-box;display:flex;align-items:center;gap:12px;width:max-content;max-width:94vw;margin:0;padding:9px 20px 10px 12px;' +
    'border:3px solid #ff53a6;border-radius:22px;background:#fff36b;color:#2a2470;font:700 16px/1.25 system-ui,-apple-system,Segoe UI,sans-serif;text-align:left;box-shadow:0 5px 20px rgba(0,0,0,.42);transform:translateX(-50%);' +
    'pointer-events:none;transition:opacity .5s;animation:vb-rec .55s cubic-bezier(.2,1.5,.4,1)}' +
    '.vb-rec svg{flex:none;width:46px;height:46px}' +
    '.vb-rec b{display:block;font-size:20px;font-weight:900;color:#b3125f}' +
    '.vb-rec span{display:block;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}' +
    '.vb-rec i{position:absolute;left:50%;top:50%;width:9px;height:14px;border-radius:2px;opacity:0;z-index:-1;animation:vb-rec-bit 1.7s .15s ease-out}' +
    '@keyframes vb-rec{from{transform:translate(-50%,-130%) scale(.7)}to{transform:translateX(-50%)}}' +
    '@keyframes vb-rec-bit{0%{opacity:1;transform:translate(0,0)}45%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r))}}' +
    '@media (prefers-reduced-motion:reduce){.vb-rec,.vb-rec i{animation:none}}';
  var MEDAL = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 2h9l6 15-8 4z" fill="#29a7e0"/><path d="M35 2h-9l-6 15 8 4z" fill="#ff53a6"/><circle cx="24" cy="31" r="15" fill="#e69a00"/><circle cx="24" cy="30" r="13.5" fill="#ffc928"/>' +
    '<path d="M24 20.500l2.900 5.900 6.500.9-4.700 4.600 1.100 6.500-5.800-3.100-5.800 3.100 1.100-6.500-4.700-4.600 6.500-.9z" fill="#fff"/></svg>';
  var styled = false;

  // Other news sits in the same place: a friend was beaten (winshare.js), a piece of the creature (mailbox.js). They go first.
  function cheer(w, tries) {
    if ((tries || 0) < 14 && doc.querySelector('.ws-vs,.vb-creature')) { setTimeout(function () { cheer(w, (tries || 0) + 1); }, 500); return; }
    if (!styled) { styled = true; var s = doc.createElement('style'); s.textContent = CSS; doc.head.appendChild(s); }
    var sv = /^sv/i.test(doc.documentElement.lang || ''), box = doc.createElement('div'), text = doc.createElement('div'), head = doc.createElement('b'), line = doc.createElement('span'), i, bit;
    box.className = 'vb-rec';
    box.setAttribute('role', 'status');
    box.innerHTML = MEDAL;
    head.textContent = sv ? 'Personligt rekord!' : 'Personal record!';
    line.textContent = words(g, w, sv);
    text.appendChild(head); text.appendChild(line); box.appendChild(text);
    if (!(root.VBSettings && root.VBSettings.calm())) for (i = 0; i < 26; i++) {
      bit = doc.createElement('i');
      bit.style.cssText = '--x:' + Math.round((i % 13 - 6) * 27 + Math.random() * 20 - 10) + 'px;--y:' + Math.round((i < 13 ? -30 : 70) + Math.random() * 90) + 'px;--r:' + Math.round(Math.random() * 900 - 450) + 'deg;background:' + ['#ff53a6', '#29c4f0', '#8fd400', '#ff9a1f', '#7a53c4'][i % 5];
      box.appendChild(bit);
    }
    // A level game is already on its way to the next level, so there it is shorter.
    M.pop(box, w.from ? 4200 : 2800);
  }
})(typeof self !== 'undefined' ? self : this);
