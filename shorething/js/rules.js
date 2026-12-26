/* Shore Thing: the rules, no page. Letters lie on a beach, 5 wide and 4 deep. Row 0 is the one by the sea.
 * Any letters may be used, in any order. After every word a wave comes: letters near the sea get wet and are counted down,
 * wet letters are worth more, and one that reaches 0 is taken by the sea together with a tower of the bamboo fort. */
(function (root) {
  'use strict';
  var W = 5, H = 4, TOWERS = 5, CRABS = 3;
  var BAG = 'eeeeeeeeeeeaaaaaaaaaiiiiiiiioooooooouuuunnnnnnrrrrrrrttttttttllllllssssssddddggghhhbbccccmmmppppffvwwyykjxzq';
  var VOWEL = /[aeiou]/, WORTH = { a: 1, e: 1, i: 1, o: 1, u: 1, n: 1, r: 1, t: 1, l: 1, s: 1, d: 2, g: 2, h: 2, b: 2, c: 2, m: 2, p: 2, f: 3, v: 3, w: 3, y: 3, k: 3, j: 6, x: 6, z: 6, q: 6 };
  var LONG = { 3: 1, 4: 1.5, 5: 2, 6: 3, 7: 4.5, 8: 6, 9: 8, 10: 10 };

  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function unpack(s) { var last = '', out = []; s.replace(/(\d)([a-z]+)/g, function (_, n, rest) { last = last.slice(0, +n) + rest; out.push(last); return ''; }); return out; }
  function dictionary(raw) {
    var common = unpack(raw.common), all = Object.create(null);
    common.forEach(function (w) { all[w] = 1; }); unpack(raw.more).forEach(function (w) { all[w] = 1; });
    return { has: function (w) { return all[w] === 1; }, common: common };
  }

  // The tide after word number n: how many letters get wet, how many waves they last, and how many rows the sea reaches.
  function tide(n) { return { wets: n < 3 ? 1 : n < 9 ? 2 : n < 17 ? 3 : n < 25 ? 4 : 5 + Math.max(0, Math.floor((n - 34) / 5)), rows: n < 25 ? 1 : n < 42 ? 2 : 3, lasts: n < 6 ? 4 : n < 22 ? 3 : n < 34 ? 2 : 1 }; }

  function newGame(seed, dict) {
    var g = { dict: dict, rnd: rng(seed), cols: [], n: 0, id: 0, score: 0, towers: TOWERS, crabs: CRABS, best: null, longest: '', most: 0, saved: 0, lost: 0, pearls: 0, over: false, last: 0 }, x;
    for (x = 0; x < W; x++) g.cols.push([]);
    fill(g); wet(g, 1, 4, 1);
    return g;
  }
  function tiles(g) { return [].concat.apply([], g.cols); }
  function where(g, t) { for (var x = 0; x < W; x++) { var y = g.cols[x].indexOf(t); if (y >= 0) return { x: x, y: y }; } return null; }
  function letter(g) {
    var all = tiles(g), vowels = all.filter(function (t) { return VOWEL.test(t.ch); }).length, left = W * H - all.length, ch, same, tries = 0;
    do {
      ch = BAG[Math.floor(g.rnd() * BAG.length)]; tries++;
      same = all.filter(function (t) { return t.ch === ch; }).length;
    } while (tries < 60 && ((vowels + left <= 7 && !VOWEL.test(ch)) || (vowels >= 9 && VOWEL.test(ch)) || same >= (ch === 'e' ? 3 : VOWEL.test(ch) || /[srtnl]/.test(ch) ? 2 : 1)));
    return ch;
  }
  function fill(g, pearl) {
    var fresh = [], x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (g.cols[x].length <= y) { var t = { id: ++g.id, ch: letter(g), wet: 0, pearl: false }; g.cols[x].push(t); fresh.push(t); }
    if (pearl && fresh.length) fresh[Math.floor(g.rnd() * fresh.length)].pearl = true;
    return fresh;
  }
  function wet(g, n, lasts, rows) {
    var dry = [].concat.apply([], g.cols.map(function (c) { return c.slice(0, rows); })).filter(function (t) { return !t.wet; }), out = [];
    while (n-- > 0 && dry.length) { var t = dry.splice(Math.floor(g.rnd() * dry.length), 1)[0]; t.wet = lasts; out.push(t); }
    return out;
  }
  function text(list) { return list.map(function (t) { return t.ch === 'q' ? 'qu' : t.ch; }).join(''); }
  // What a word is worth now; 0 if it is no word.
  function points(g, list, any) {
    var w = text(list), sum = 0, pearls = 0;
    if (w.length < 3 || w.length > 10 || !(any || g.dict.has(w))) return 0;
    list.forEach(function (t) { sum += WORTH[t.ch] * (t.wet ? 3 : 1); if (t.pearl) pearls++; });
    return Math.round(sum * LONG[w.length] * Math.pow(2, pearls)) * 10;
  }
  function wave(g) {
    var gone = [], all = tiles(g), t;
    all.forEach(function (o) { if (o.wet && --o.wet === 0) gone.push(o); });
    gone.forEach(function (o) { g.cols.forEach(function (c) { var i = c.indexOf(o); if (i >= 0) c.splice(i, 1); }); });
    g.towers = Math.max(0, g.towers - gone.length); g.lost += gone.length;
    return gone;
  }
  // Plays a word. Returns null if it is no word, else what happened, for the picture.
  function play(g, list, crab) {
    var p = g.over ? 0 : points(g, list); if (!p) return null;
    var w = text(list), e = { type: 'word', word: w, used: list, points: crab ? Math.round(p / 20) * 10 : p, crab: !!crab, wet: list.filter(function (t) { return t.wet; }).length };
    g.score += e.points; g.n++; g.saved += e.wet; g.most = Math.max(g.most, e.wet); g.pearls += list.filter(function (t) { return t.pearl; }).length;
    if (!crab) { if (w.length > g.longest.length) g.longest = w; if (!g.best || e.points > g.best.points) g.best = { word: w, points: e.points }; }
    list.forEach(function (t) { var a = where(g, t); g.cols[a.x].splice(a.y, 1); });
    e.gone = wave(g);
    e.tower = w.length >= 7 && !crab && g.towers > 0 && g.towers < TOWERS; if (e.tower) g.towers++;
    end(g, e, w.length >= 5 && !crab);
    return e;
  }
  // New letters for the dry ones; the wave comes all the same.
  function dig(g) {
    if (g.over) return null;
    var e = { type: 'dig', used: tiles(g).filter(function (t) { return !t.wet; }), points: 0 };
    g.cols = g.cols.map(function (c) { return c.filter(function (t) { return t.wet; }); }); g.n++;
    e.gone = wave(g); end(g, e, false); return e;
  }
  function end(g, e, pearl) {
    e.fresh = fill(g, pearl); g.over = g.towers <= 0;
    if (!g.over) { var t = tide(g.n); e.wets = wet(g, t.wets, t.lasts, t.rows); }
  }

  // ---------- finding words: the crab, and the bot that tests the balance ----------
  // Which letters to take for a word: those that are wet and soonest gone come first. Null if they are not all there.
  function pick(all, w) {
    var out = [], used = {};
    for (var i = 0; i < w.length; i++) {
      var ch = w[i], hit = null;
      if (ch === 'q') i++;
      for (var k = 0; k < all.length; k++) { var t = all[k]; if (t.ch === ch && !used[t.id] && (!hit || worthTaking(t) > worthTaking(hit))) hit = t; }
      if (!hit) return null;
      used[hit.id] = 1; out.push(hit);
    }
    return out;
  }
  function worthTaking(t) { return (t.wet ? 10 - t.wet : 0) + (t.pearl ? 5 : 0); }
  function find(g, longest, sharp, rnd) {
    var all = tiles(g), have = {}, best = null, top = 0;
    all.forEach(function (t) { have[t.ch] = 1; });
    g.dict.common.forEach(function (w) {
      if (w.length > longest || (rnd && rnd() > sharp)) return;
      for (var i = 0; i < w.length; i++) if (!have[w[i]] && !(w[i] === 'u' && w[i - 1] === 'q')) return;
      var l = pick(all, w); if (!l) return;
      var v = points(g, l, true); l.forEach(function (t) { if (t.wet === 1) v += 3000; else if (t.wet) v += 260 / t.wet; });
      if (v > top) { top = v; best = l; }
    });
    return best;
  }

  var api = { W: W, H: H, TOWERS: TOWERS, CRABS: CRABS, WORTH: WORTH, rng: rng, dictionary: dictionary, tide: tide, newGame: newGame, tiles: tiles, where: where, text: text, points: points, play: play, dig: dig, pick: pick, find: find };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
