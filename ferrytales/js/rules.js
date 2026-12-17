/*
 * Ferry Tales: progress, gifts, the riverside village and the daily puzzle.
 * No DOM code here, so it runs in Node for tests.
 */
(function (root) {
  'use strict';

  var E = root.FerryEngine || (typeof require !== 'undefined' && require('./engine.js'));
  var LV = root.FerryLevels || (typeof require !== 'undefined' && require('./levels.js'));

  var SAVE_VERSION = 1;
  var GIFTS_PER_STAR = 3;
  var HOUR = 3600 * 1000;

  // Things to build along the river. `every` hours makes one gift, up to `cap` waiting.
  var VILLAGE = [
    { id: 'lantern',  name: 'Jetty Lantern',   icon: '🏮', cost: 8,   text: 'A warm light for late passengers. Night crossings glow.' },
    { id: 'willow',   name: 'Weeping Willow',  icon: '🌳', cost: 14,  text: 'Long green hair trailing in the water. Good for naps.' },
    { id: 'flowers',  name: 'Flower Boxes',    icon: '🌷', cost: 20,  text: 'Red and yellow along the jetty rail.' },
    { id: 'fisher',   name: 'Fisher’s Hut', icon: '🎣', cost: 28,  every: 4, cap: 3, text: 'Old Mags fishes off the far bank and shares her catch. A gift every 4 hours.' },
    { id: 'ducks',    name: 'Duck Family',     icon: '🦆', cost: 36,  text: 'They swim across for free and look smug about it.' },
    { id: 'bakery',   name: 'Bakery',          icon: '🥖', cost: 48,  every: 3, cap: 4, text: 'Warm bread for the ferry. A gift every 3 hours.' },
    { id: 'sail',     name: 'Patched Sail',    icon: '⛵', cost: 60,  text: 'A little sail for the boat, sewn from old aprons.' },
    { id: 'mill',     name: 'Water Mill',      icon: '⚙️', cost: 75,  every: 2, cap: 5, text: 'The river turns the wheel, the wheel grinds the flour. A gift every 2 hours.' },
    { id: 'teahouse', name: 'Tea House',       icon: '🍵', cost: 95,  every: 2, cap: 6, text: 'Passengers wait here with a cup. A gift every 2 hours.' },
    { id: 'market',   name: 'Market Stalls',   icon: '🧺', cost: 120, text: 'Apples, wool and gossip, every Saturday.' },
    { id: 'bell',     name: 'Bell Tower',      icon: '🔔', cost: 150, text: 'Rings when the ferry lands. Everybody waves.' },
    { id: 'bridge',   name: 'Stone Bridge',    icon: '🌉', cost: 200, text: 'A fine stone bridge. Everyone agrees it is lovely, and still they take the ferry.' }
  ];

  // ---------- save ----------

  function newSave() {
    return {
      version: SAVE_VERSION,
      stars: {},          // level id -> best stars
      best: {},           // level id -> fewest crossings
      gifts: 0,
      giftsEver: 0,
      built: {},          // building id -> time built (ms)
      collected: {},      // building id -> last collect time (ms)
      met: {},            // passenger kind -> true
      daily: { last: '', streak: 0, bestStreak: 0, stars: {} },
      sound: true, music: true,
      seenIntro: false
    };
  }

  function load(text) {
    if (!text) return newSave();
    try {
      var s = JSON.parse(text);
      if (!s || s.version !== SAVE_VERSION) return newSave();
      var base = newSave();
      for (var k in base) if (!(k in s)) s[k] = base[k];
      return s;
    } catch (e) { return newSave(); }
  }

  // ---------- levels ----------

  function levelById(id) {
    for (var i = 0; i < LV.LEVELS.length; i++) if (LV.LEVELS[i].id === id) return LV.LEVELS[i];
    return null;
  }

  function totalStars(save) {
    var t = 0;
    for (var k in save.stars) if (levelById(k)) t += save.stars[k];
    return t;
  }

  function chapterOpen(save, chapterId) {
    for (var i = 0; i < LV.CHAPTERS.length; i++) {
      if (LV.CHAPTERS[i].id === chapterId) return totalStars(save) >= LV.CHAPTERS[i].needStars;
    }
    return false;
  }

  /* A level is open when its chapter is open and the level before it in that chapter is solved. */
  function levelOpen(save, id) {
    var lv = levelById(id);
    if (!lv || !chapterOpen(save, lv.chapter)) return false;
    var list = LV.LEVELS.filter(function (l) { return l.chapter === lv.chapter; });
    var idx = list.indexOf(lv);
    return idx === 0 || !!save.stars[list[idx - 1].id];
  }

  /* The next level worth playing: the first open one without three stars, else the first unsolved. */
  function nextLevel(save, afterId) {
    var L = LV.LEVELS, start = 0;
    if (afterId) for (var i = 0; i < L.length; i++) if (L[i].id === afterId) start = i + 1;
    for (var j = start; j < L.length; j++) if (levelOpen(save, L[j].id) && !save.stars[L[j].id]) return L[j];
    return null;
  }

  function meet(save, cast) {
    var fresh = [];
    cast.forEach(function (k) { if (!save.met[k]) { save.met[k] = true; fresh.push(k); } });
    return fresh;
  }

  /* Records a solved level. Returns { stars, newStars, gifts, best }. */
  function recordWin(save, levelId, crossings, usedHint) {
    var lv = levelById(levelId);
    var stars = E.starsFor(lv.par, crossings, usedHint);
    var before = save.stars[levelId] || 0;
    var gain = Math.max(0, stars - before);
    if (stars > before) save.stars[levelId] = stars;
    var best = !save.best[levelId] || crossings < save.best[levelId];
    if (best) save.best[levelId] = crossings;
    var gifts = gain * GIFTS_PER_STAR;
    addGifts(save, gifts);
    meet(save, lv.cast);
    return { stars: stars, newStars: gain, gifts: gifts, best: best };
  }

  function addGifts(save, n) { save.gifts += n; save.giftsEver += n; }

  // ---------- village ----------

  function building(id) { for (var i = 0; i < VILLAGE.length; i++) if (VILLAGE[i].id === id) return VILLAGE[i]; return null; }

  function canBuild(save, id) {
    var b = building(id);
    return !!b && !save.built[id] && save.gifts >= b.cost;
  }

  function build(save, id, now) {
    if (!canBuild(save, id)) return false;
    var b = building(id);
    save.gifts -= b.cost;
    save.built[id] = now;
    if (b.every) save.collected[id] = now;
    return true;
  }

  /* Gifts waiting at one building. */
  function waiting(save, id, now) {
    var b = building(id);
    if (!b || !b.every || !save.built[id]) return 0;
    var since = now - (save.collected[id] || save.built[id]);
    return Math.max(0, Math.min(b.cap, Math.floor(since / (b.every * HOUR))));
  }

  /* Collects every waiting gift. Returns [{ id, n }]. */
  function collectAll(save, now) {
    var out = [];
    VILLAGE.forEach(function (b) {
      var n = waiting(save, b.id, now);
      if (!n) return;
      var last = save.collected[b.id] || save.built[b.id];
      // keep the part-made gift unless the building was full
      var full = n >= b.cap;
      save.collected[b.id] = full ? now : last + n * b.every * HOUR;
      addGifts(save, n);
      out.push({ id: b.id, n: n });
    });
    return out;
  }

  function builtCount(save) { var n = 0; for (var k in save.built) if (building(k)) n++; return n; }

  // ---------- the daily crossing ----------

  /* Local calendar day as YYYY-MM-DD. */
  function dayKey(date) {
    var y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    return y + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
  }

  function prevDay(key) {
    var p = key.split('-').map(Number);
    var d = new Date(p[0], p[1] - 1, p[2] - 1, 12);
    return dayKey(d);
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function rng(seed) {
    var s = seed | 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var FOOD = [['wolf', 'goat'], ['goat', 'cabbage'], ['fox', 'hen'], ['hen', 'corn'], ['fox', 'rabbit'],
    ['rabbit', 'carrot'], ['dog', 'cat'], ['cat', 'mouse'], ['mouse', 'cheese'], ['bear', 'honey'],
    ['owl', 'mouse'], ['goat', 'carrot'], ['bear', 'wolf'], ['hedgehog', 'carrot']];
  var FOOD_KINDS = ['wolf', 'goat', 'cabbage', 'fox', 'hen', 'corn', 'rabbit', 'carrot', 'cat', 'mouse', 'cheese', 'bear', 'honey', 'owl', 'hedgehog'];

  var DAILY_NAMES = ['Misty Morning', 'Ripples', 'Reed Song', 'Low Water', 'Kingfisher', 'Lantern Hour', 'Slow Current',
    'Heron’s Watch', 'Willow Bend', 'Drizzle', 'Apple Cart', 'Moonrise', 'Cold Tea', 'Frog Chorus', 'Sunday Best',
    'Driftwood', 'Market Bell', 'Two Banks', 'Paper Boats', 'Long Shadows'];

  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }

  function foodRules(kinds, unless) {
    var rules = [];
    FOOD.forEach(function (p) {
      if (kinds.indexOf(p[0]) >= 0 && kinds.indexOf(p[1]) >= 0) rules.push(LV.eats(p[0], p[1], unless));
    });
    return rules;
  }

  function shuffle(r, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* One random puzzle shape. May be unsolvable; the caller checks. */
  function randomDef(r) {
    var type = pick(r, ['farm', 'farm', 'rufus', 'count', 'families', 'family']);
    var def;
    if (type === 'farm' || type === 'rufus') {
      var n = 3 + Math.floor(r() * 3);
      var kinds = shuffle(r, FOOD_KINDS.slice()).slice(0, n);
      if (r() < 0.25) kinds.push(kinds[0]);
      var rower = type === 'farm' ? 'farmer' : 'dog';
      if (rower === 'dog') kinds = kinds.filter(function (k) { return k !== 'cat'; });
      def = { cast: [rower].concat(kinds), seats: kinds.length >= 5 ? 3 : 2 + (r() < 0.3 ? 1 : 0),
        rules: foodRules(kinds, rower === 'dog' ? ['dog'] : null) };
      if (rower === 'dog') def.rowers = ['dog'];
    } else if (type === 'count') {
      var c = 2 + Math.floor(r() * 3);
      def = { cast: LV.times('fox', c).concat(LV.times('hen', c)), seats: c >= 4 ? 3 : 2 + (r() < 0.3 ? 1 : 0),
        rowers: pick(r, [['fox', 'hen'], ['fox', 'hen'], ['hen'], ['fox']]), rules: [LV.outnumber('fox', 'hen')] };
    } else if (type === 'families') {
      var f = 2 + Math.floor(r() * 3);
      def = { cast: LV.times('mother', f).concat(LV.times('chick', f)), seats: f >= 4 ? 3 : 2 + (r() < 0.3 ? 1 : 0),
        rowers: pick(r, [['mother', 'chick'], ['mother', 'chick'], ['mother']]), rules: [LV.SHY] };
    } else {
      var grown = pick(r, [['grandpa'], ['granny'], ['grandpa', 'granny']]);
      var kids = pick(r, [['girl', 'boy'], ['girl'], ['boy', 'girl']]);
      var pets = shuffle(r, ['puppy', 'goat', 'cabbage', 'cat', 'wolf']).slice(0, 1 + Math.floor(r() * 3));
      var rules = foodRules(pets, null);
      if (pets.indexOf('puppy') >= 0) rules.push(LV.lonely('puppy'));
      if (pets.indexOf('puppy') >= 0 && pets.indexOf('cat') >= 0) rules.push(LV.eats('puppy', 'cat', ['grandpa', 'granny', 'girl', 'boy']));
      def = { cast: grown.concat(kids, pets), seats: 2, maxWeight: 2 + Math.floor(r() * 2), rules: rules };
    }
    def.kind = type;
    return def;
  }

  var dailyCache = {};

  /*
   * The same puzzle for everyone on a given day. Tries random shapes until
   * one is solvable in 5 to 13 crossings and has at least one rule.
   */
  function dailyPuzzle(key) {
    if (dailyCache[key]) return dailyCache[key];
    var r = rng(hash('ferry:' + key));
    for (var tries = 0; tries < 500; tries++) {
      var def = randomDef(r);
      if (!def.rules.length) continue;
      var p = E.prepare(def);
      var path = E.solve(p);
      if (!path || path.length < 5 || path.length > 13) continue;
      def.par = path.length;
      def.id = 'daily-' + key;
      def.name = pick(r, DAILY_NAMES);
      def.daily = key;
      dailyCache[key] = def;
      return def;
    }
    // should never happen; fall back to the old riddle
    var lv = levelById('s3');
    var fb = JSON.parse(JSON.stringify(lv));
    fb.id = 'daily-' + key; fb.daily = key; fb.name = 'The Old Riddle Again';
    dailyCache[key] = fb;
    return fb;
  }

  // Grace day: a streak survives one missed day, at most once a week.
  function graceGap(a, b) {
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function graceOk(last, graceAt, key) {
    return !!last && graceGap(last, key) === 2 && (!graceAt || graceGap(graceAt, key) >= 7);
  }

  /* Records today's crossing. Streaks count days in a row. Returns { stars, gifts, streak, first }. */
  function recordDaily(save, key, crossings, usedHint) {
    var def = dailyPuzzle(key);
    var stars = E.starsFor(def.par, crossings, usedHint);
    var d = save.daily;
    var first = d.last !== key;
    var gifts = 0;
    if (first) {
      var grace = graceOk(d.last, d.graceAt, key);
      if (grace) d.graceAt = key;
      d.streak = d.last === prevDay(key) || grace ? d.streak + 1 : 1;
      d.last = key;
      d.bestStreak = Math.max(d.bestStreak, d.streak);
      gifts = 6 + 2 * Math.min(d.streak - 1, 5) + (stars === 3 ? 3 : 0);
      d.stars[key] = stars;
    } else if (stars > (d.stars[key] || 0)) {
      if (stars === 3) gifts = 3;
      d.stars[key] = stars;
    }
    // keep the star record small
    var keys = Object.keys(d.stars).sort();
    while (keys.length > 60) delete d.stars[keys.shift()];
    addGifts(save, gifts);
    meet(save, def.cast);
    return { stars: stars, gifts: gifts, streak: d.streak, first: first };
  }

  /* The streak as it stands today: it lapses if yesterday was missed. */
  function currentStreak(save, todayKey) {
    var d = save.daily;
    if (d.last === todayKey || d.last === prevDay(todayKey)) return d.streak;
    if (graceOk(d.last, d.graceAt, todayKey)) return d.streak;
    return 0;
  }

  root.FerryRules = {
    SAVE_VERSION: SAVE_VERSION, GIFTS_PER_STAR: GIFTS_PER_STAR, VILLAGE: VILLAGE,
    newSave: newSave, load: load, levelById: levelById, totalStars: totalStars,
    chapterOpen: chapterOpen, levelOpen: levelOpen, nextLevel: nextLevel, recordWin: recordWin, meet: meet,
    building: building, canBuild: canBuild, build: build, waiting: waiting, collectAll: collectAll, builtCount: builtCount,
    dayKey: dayKey, prevDay: prevDay, graceOk: graceOk, dailyPuzzle: dailyPuzzle, recordDaily: recordDaily, currentStreak: currentStreak,
    randomDef: randomDef, rng: rng, hash: hash
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.FerryRules;
})(typeof window !== 'undefined' ? window : this);
