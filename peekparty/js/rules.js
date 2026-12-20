/*
 * Squeaky Peek Party: rules with no DOM (Node tests: tests/rules.test.js).
 * Each player brings photos from their own phone and asks a question about each
 * one (where, when, who, what...). In a round, everyone else wipes a
 * dirty window on their own phone to peek at the photo and answers. The less
 * you wiped before a right answer, the more it's worth. The photo's owner marks
 * typed answers right, close or wrong.
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.PhotoParty = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MAX_PLAYERS = 8, MAX_PHOTOS = 3, HOST_PHOTOS = 10, LIMIT = 60, COUNTDOWN = 3, STROKES = 6;
  var RIGHT_BASE = 500, RIGHT_DIRT = 500;   // right: 500 + up to 500 for glass still dirty
  var CLOSE_SHARE = 0.5;                    // close: half of that
  var OWNER_RIGHT = 200, OWNER_CLOSE = 100; // the photo's owner, per friend who got it

  // Quick questions. `key` lets every phone show it in its own language (i18n.js q.<key>).
  var QUESTIONS = [
    { key: 'where', icon: '📍', text: 'Where was this taken?' },
    { key: 'when', icon: '📅', text: 'When was this taken?' },
    { key: 'who', icon: '🙋', text: 'Who is this?' },
    { key: 'what', icon: '🔎', text: 'What is it?' }
  ];
  function questionKey(k) { for (var i = 0; i < QUESTIONS.length; i++) if (QUESTIONS[i].key === k) return k; return ''; }

  function makeRng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, rng) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // ------------------------------------------------------------ text

  // Player text: one line, no control characters, capped. Always shown with textContent.
  function cleanText(s, max) {
    return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 80);
  }
  function cleanName(s) { return String(s || '').replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); }
  var CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  function roomCode(rng) {
    rng = rng || Math.random;
    var c = '';
    for (var i = 0; i < 4; i++) c += CODE_LETTERS[Math.floor(rng() * CODE_LETTERS.length)];
    return c;
  }
  function cleanCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); }

  // For comparing answers: lower case, no accents, no punctuation, no little words.
  function norm(s) {
    var t = String(s || '').toLowerCase();
    if (t.normalize) t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return t.replace(/['’]/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(function (w) {
      return w && ['the', 'a', 'an', 'in', 'at', 'on', 'of', 'i', 'my', 'we', 'our', 'it', 'was', 'to',
        'pa', 'en', 'ett', 'min', 'mitt', 'mina', 'vi', 'var', 'det', 'hos', 'vid', 'av'].indexOf(w) < 0;
    }).join(' ');
  }
  // First guess at a typed answer, before the owner looks: same words = right,
  // one holds the other (3+ letters) = right too ("paris" vs "in paris france").
  function autoJudge(answer, guess) {
    var a = norm(answer), g = norm(guess);
    if (!g) return 'wrong';
    if (a === g) return 'right';
    if (a.length >= 3 && g.length >= 3 && ((' ' + g + ' ').indexOf(' ' + a + ' ') >= 0 || (' ' + a + ' ').indexOf(' ' + g + ' ') >= 0)) return 'right';
    return 'wrong';
  }

  // A photo card as the owner made it -> clean, or null if unusable.
  function cleanPhoto(m) {
    if (!m) return null;
    var img = String(m.img || '');
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 1500000) return null;
    var q = cleanText(m.q, 70), a = cleanText(m.a, 50);
    if (!q || !a) return null;
    // 1, 2 or 3 wrong answers turn it into tap-to-answer; copies of the right answer are dropped.
    var seen = [norm(a)], wrong = [];
    (m.wrong || []).forEach(function (w) {
      w = cleanText(w, 50);
      var k = norm(w) || w.toLowerCase();
      if (w && wrong.length < 3 && seen.indexOf(k) < 0) { seen.push(k); wrong.push(w); }
    });
    return { id: cleanText(m.id, 24), q: q, qk: questionKey(m.qk), a: a, wrong: wrong, img: img };
  }
  // Tap-to-answer: the right answer and the made-up ones, shuffled.
  function choicesFor(photo, seed) {
    if (!photo.wrong || !photo.wrong.length) return null;
    return shuffle([photo.a].concat(photo.wrong), makeRng(seed));
  }

  // ------------------------------------------------------------ order

  // photos: { pid: [photoId, ...] } -> list of { owner, id }. Each player's first
  // photo, then everyone's second, and so on; the same owner never twice in a row.
  function roundOrder(photos, seed) {
    var rng = makeRng(seed), pids = shuffle(Object.keys(photos).filter(function (p) { return photos[p].length; }), rng);
    var out = [], most = 0;
    pids.forEach(function (p) { most = Math.max(most, photos[p].length); });
    for (var lap = 0; lap < most; lap++) {
      var row = shuffle(pids.filter(function (p) { return photos[p].length > lap; }), rng);
      if (out.length && row.length > 1 && row[0] === out[out.length - 1].owner) { var t = row[0]; row[0] = row[1]; row[1] = t; }
      row.forEach(function (p) { out.push({ owner: p, id: photos[p][lap] }); });
    }
    return out;
  }

  // ------------------------------------------------------------ points

  function guessPoints(verdict, dirt) {
    var d = Math.max(0, Math.min(1, +dirt || 0));
    var full = RIGHT_BASE + Math.round(RIGHT_DIRT * d);
    return verdict === 'right' ? full : verdict === 'close' ? Math.round(full * CLOSE_SHARE) : 0;
  }

  // r = { guessers: [pid], answers: { pid: { text, dirt } }, verdicts: { pid: verdict } }
  function scoreRound(r) {
    var out = { pts: {}, owner: 0, right: [], close: [], wrong: [], missed: [] };
    r.guessers.forEach(function (pid) {
      var a = r.answers[pid];
      if (!a) { out.missed.push(pid); out.pts[pid] = 0; return; }
      var v = r.verdicts[pid] === 'right' || r.verdicts[pid] === 'close' ? r.verdicts[pid] : 'wrong';
      out[v].push(pid);
      out.pts[pid] = guessPoints(v, a.dirt);
      out.owner += v === 'right' ? OWNER_RIGHT : v === 'close' ? OWNER_CLOSE : 0;
    });
    return out;
  }

  // players: [{ pid, name, color, guess, owner, rights, closes, dirtSum }] -> sorted + awards
  function standings(players) {
    var list = players.map(function (p) {
      var o = {}; for (var k in p) o[k] = p[k];
      o.total = (p.guess || 0) + (p.owner || 0);
      return o;
    });
    list.sort(function (a, b) { return b.total - a.total || (b.rights || 0) - (a.rights || 0); });
    function top(score) {
      var best = null, bs = 0;
      list.forEach(function (p) { var s = score(p); if (s > bs) { best = p; bs = s; } });
      return best ? best.pid : null;
    }
    return {
      list: list,
      mindReader: top(function (p) { return p.rights || 0; }),                       // most right answers
      eagleEyes: top(function (p) { return p.rights ? (p.dirtSum || 0) / p.rights : 0; }), // least wiped when right
      storyteller: top(function (p) { return p.owner || 0; }),                       // photos friends could read
      soClose: top(function (p) { return p.closes || 0; })
    };
  }

  // Share of the window still dirty (0..1) from a grime grid.
  function dirtLeft(grime) {
    if (!grime || !grime.length) return 0;
    var d = 0;
    for (var i = 0; i < grime.length; i++) if (grime[i]) d++;
    return d / grime.length;
  }

  return {
    MAX_PLAYERS: MAX_PLAYERS, MAX_PHOTOS: MAX_PHOTOS, HOST_PHOTOS: HOST_PHOTOS, questionKey: questionKey, LIMIT: LIMIT, COUNTDOWN: COUNTDOWN, STROKES: STROKES,
    RIGHT_BASE: RIGHT_BASE, OWNER_RIGHT: OWNER_RIGHT, OWNER_CLOSE: OWNER_CLOSE, QUESTIONS: QUESTIONS,
    makeRng: makeRng, cleanText: cleanText, cleanName: cleanName, roomCode: roomCode, cleanCode: cleanCode,
    norm: norm, autoJudge: autoJudge, cleanPhoto: cleanPhoto, choicesFor: choicesFor, roundOrder: roundOrder,
    guessPoints: guessPoints, scoreRound: scoreRound, standings: standings, dirtLeft: dirtLeft
  };
});
