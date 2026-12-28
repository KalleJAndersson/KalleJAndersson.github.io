/* Thimble Croft rules: plain data and pure functions, no DOM, so Node can test and sim them. */
(function (root) {
  'use strict';

  var BASE_ENERGY = 14;
  var START_SIZE = 4;

  // grow = watered nights until ripe. regrow = nights to ripen again after picking (0 = tile goes back to soil).
  var CROPS = {
    carrot:     { name: 'Carrot',     icon: '🥕', seed: 2,  sell: 6,  grow: 2, regrow: 0 },
    lettuce:    { name: 'Lettuce',    icon: '🥬', seed: 3,  sell: 10, grow: 3, regrow: 0 },
    strawberry: { name: 'Strawberry', icon: '🍓', seed: 6,  sell: 8,  grow: 3, regrow: 2 },
    sunflower:  { name: 'Sunflower',  icon: '🌻', seed: 4,  sell: 15, grow: 4, regrow: 0 },
    corn:       { name: 'Corn',       icon: '🌽', seed: 7,  sell: 24, grow: 5, regrow: 0 },
    pumpkin:    { name: 'Pumpkin',    icon: '🎃', seed: 10, sell: 42, grow: 6, regrow: 0 }
  };
  var CROP_IDS = Object.keys(CROPS);
  var QUICK = ['carrot', 'lettuce', 'strawberry', 'sunflower']; // used for the daily letter

  // Decorations raise coziness; every 4 coziness is +1 energy each morning.
  var DECOR = {
    flowerbox:  { name: 'Window flower box', icon: '🌷', cost: 15,  cozy: 1, spot: 0 },
    bench:      { name: 'Garden bench',      icon: '🪑', cost: 25,  cozy: 2, spot: 1 },
    lantern:    { name: 'Paper lanterns',    icon: '🏮', cost: 40,  cozy: 3, spot: 2 },
    birdbath:   { name: 'Birdbath',          icon: '🐦', cost: 60,  cozy: 4, spot: 3 },
    cat:        { name: 'Cat basket',        icon: '🐈', cost: 90,  cozy: 5, spot: 4 },
    weathervane:{ name: 'Weathervane',       icon: '🐓', cost: 110, cozy: 4, spot: 5, note: 'Shows tomorrow\'s weather.' },
    beehive:    { name: 'Beehive',           icon: '🐝', cost: 140, cozy: 5, spot: 6, note: 'Bees bring 4 coins of honey each morning.' },
    roses:      { name: 'Rose arch',         icon: '🌹', cost: 220, cozy: 8, spot: 7 }
  };
  var UPGRADES = {
    boots: { name: 'Sturdy boots', icon: '🥾', cost: 50,  note: 'Digging a new bed costs 1 energy, not 2.' },
    can:   { name: 'Copper can',   icon: '🪣', cost: 90,  note: 'One tap waters every thirsty plant, for free.' },
    plot5: { name: 'Bigger garden', icon: '🧱', cost: 120, note: 'Garden grows to 5 × 5.' },
    plot6: { name: 'Biggest garden', icon: '🏡', cost: 320, note: 'Garden grows to 6 × 6.', needs: 'plot5' },
    scare2: { name: 'Second scarecrow', icon: '🧑‍🌾', cost: 70, note: 'Guard two lanes every night.' }
  };

  // Night visitors: announced in the morning, they walk one lane from its edge and eat the first crop they like.
  var GUESTS = {
    rabbit: { name: 'rabbit',   likes: ['carrot', 'lettuce'] },
    crow:   { name: 'crow',     likes: ['sunflower', 'corn'] },
    hog:    { name: 'hedgehog', likes: ['strawberry', 'pumpkin'] }
  };
  var GUEST_IDS = Object.keys(GUESTS);
  var FRIGHT = 6;      // coins a frightened visitor drops
  var GIANT = 8;       // crops in a giant one (four tiles, worth double)

  var FOLK = {
    mabel: { name: 'Mabel', icon: '👵', job: 'the baker' },
    otto:  { name: 'Otto',  icon: '🧔', job: 'the postman' },
    wren:  { name: 'Wren',  icon: '👩‍🎨', job: 'the painter' },
    pip:   { name: 'Pip',   icon: '🧒', job: 'from the mill' }
  };
  var FOLK_IDS = Object.keys(FOLK);

  // ---------- random ----------
  function seedOf(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rand(s) { // mulberry32 on s.rng
    var t = (s.rng = (s.rng + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function pick(s, list) { return list[Math.floor(rand(s) * list.length)]; }

  // ---------- dates ----------
  function dateKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function dayIndex(key) { var p = key.split('-'); return Math.round(Date.UTC(+p[0], p[1] - 1, +p[2]) / 864e5); }
  // '2026-12-25' -> '25 Dec'
  function dateLabel(key) { var p = key.split('-'); return +p[2] + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[p[1] - 1]; }

  // ---------- save ----------
  function newSave(seed) {
    var s = {
      v: 1, day: 1, coins: 30, energy: BASE_ENERGY, size: START_SIZE, tiles: [],
      basket: {}, seedSel: 'carrot', orders: [], decor: {}, upg: {}, hearts: {},
      weather: 'sun', tomorrow: 'sun', honey: 0,
      nights: 0, guests: [], guard: [],
      daily: { done: {}, streak: 0, best: 0, last: '' },
      stats: { picked: 0, delivered: 0, coinsEarned: 0 },
      rng: (seed === undefined ? 12345 : seed) >>> 0, sound: true
    };
    for (var i = 0; i < s.size * s.size; i++) s.tiles.push({ t: 'grass' });
    [5, 6, 9, 10].forEach(function (i) { s.tiles[i] = { t: 'soil' }; }); // a small bed is already dug
    s.tomorrow = rollWeather(s);
    while (s.orders.length < 3) s.orders.push(makeOrder(s));
    return s;
  }

  function cozy(s) {
    var c = 0;
    for (var id in s.decor) if (s.decor[id] && DECOR[id]) c += DECOR[id].cozy;
    for (var f in s.hearts) c += Math.floor(s.hearts[f] / 3);
    return c;
  }
  function maxEnergy(s) { return BASE_ENERGY + Math.floor(cozy(s) / 4); }
  function rollWeather(s) { return rand(s) < 0.22 ? 'rain' : 'sun'; }

  // What does a tap on tile i do right now? Pure peek, used for hints and by tap().
  function plan(s, i) {
    var tile = s.tiles[i], c = tile.c && CROPS[tile.c];
    if (tile.t === 'grass') return { act: 'dig', cost: s.upg.boots ? 1 : 2 };
    if (tile.big !== undefined) return { act: 'pick', cost: 0 };
    if (tile.t === 'soil') return { act: 'plant', cost: 1, price: CROPS[s.seedSel].seed };
    if (tile.age >= (tile.grown ? c.regrow : c.grow)) return { act: 'pick', cost: 0 };
    if (!tile.wet) return { act: 'water', cost: s.upg.can ? 0 : 1 };
    return { act: 'wait', cost: 0 };
  }
  function ripe(tile) { var c = CROPS[tile.c]; return tile.t === 'crop' && tile.age >= (tile.grown ? c.regrow : c.grow); }

  function tap(s, i) {
    var p = plan(s, i), tile = s.tiles[i];
    if (p.act === 'wait') return { ok: false, act: 'wait', why: 'Already watered. It grows overnight.' };
    if (s.energy < p.cost) return { ok: false, act: p.act, why: 'Too tired. Time for bed?' };
    if (p.act === 'plant' && s.coins < p.price) return { ok: false, act: p.act, why: 'Not enough coins for that seed.' };
    s.energy -= p.cost;
    if (p.act === 'dig') s.tiles[i] = { t: 'soil' };
    else if (p.act === 'plant') { s.coins -= p.price; s.tiles[i] = { t: 'crop', c: s.seedSel, age: 0, wet: s.weather === 'rain' }; }
    else if (p.act === 'water') {
      if (!s.upg.can) tile.wet = true;
      else { // the copper can waters the whole garden in one go
        var n = 0;
        s.tiles.forEach(function (t) { if (t.t === 'crop' && !t.wet && !ripe(t)) { t.wet = true; n++; } });
        return { ok: true, act: 'water', all: n };
      }
    }
    else if (p.act === 'pick') {
      var crop = CROPS[tile.c];
      if (tile.big !== undefined) {
        giantTiles(s, i).forEach(function (k) { s.tiles[k] = { t: 'soil' }; });
        s.basket[tile.c] = (s.basket[tile.c] || 0) + GIANT;
        s.stats.picked += GIANT; s.stats.giants = (s.stats.giants || 0) + 1;
        return { ok: true, act: 'pick', crop: tile.c, giant: true, n: GIANT };
      }
      s.basket[tile.c] = (s.basket[tile.c] || 0) + 1;
      s.stats.picked++;
      if (crop.regrow) { tile.grown = true; tile.age = 0; tile.wet = s.weather === 'rain'; }
      else s.tiles[i] = { t: 'soil' };
      return { ok: true, act: 'pick', crop: tile.c, regrow: crop.regrow };
    }
    return { ok: true, act: p.act };
  }

  // ---------- night visitors ----------
  // The tiles a visitor walks over, from its edge inwards. Rows start at the left, columns at the top.
  function lane(s, g) {
    var out = [];
    for (var k = 0; k < s.size; k++) out.push(g.side === 'row' ? g.lane * s.size + k : k * s.size + g.lane);
    return out;
  }
  // The tile this visitor would eat from tonight, or -1.
  function target(s, g) {
    var way = lane(s, g);
    for (var k = 0; k < way.length; k++) {
      var t = s.tiles[way[k]];
      if (t.t === 'crop' && t.big === undefined && !(t.grown && t.age === 0) && GUESTS[g.who].likes.indexOf(t.c) >= 0) return way[k];
    }
    return -1;
  }
  function guards(s) { return s.upg.scare2 ? 2 : 1; }
  // Put a scarecrow in front of visitor i, or take it away. With none left over, the one placed first moves.
  function guard(s, i) {
    var at = s.guard.indexOf(i);
    if (!s.guests[i]) return false;
    if (at >= 0) { s.guard.splice(at, 1); return false; }
    s.guard.push(i);
    while (s.guard.length > guards(s)) s.guard.shift();
    return true;
  }
  function guestCount(s) {
    var n = s.nights;
    return Math.min(s.size - 2, n < 3 ? 0 : n < 7 ? 1 : n < 20 ? 2 : n < 40 ? 3 : 4);
  }
  // Tonight's visitors: mostly lanes with something they like in them, never two in one lane.
  function rollGuests(s) {
    s.guests = []; s.guard = [];
    var n = guestCount(s), used = {}, all = [], good;
    GUEST_IDS.forEach(function (who) {
      ['row', 'col'].forEach(function (side) { for (var l = 0; l < s.size; l++) all.push({ who: who, side: side, lane: l }); });
    });
    while (s.guests.length < n) {
      var free = all.filter(function (g) { return !used[g.side + g.lane]; });
      good = free.filter(function (g) { return target(s, g) >= 0; });
      var g = pick(s, good.length && rand(s) < 0.8 ? good : free);
      used[g.side + g.lane] = true;
      s.guests.push(g);
    }
  }
  function visit(s) {
    var out = (s.guests || []).map(function (g, i) {
      var scared = s.guard.indexOf(i) >= 0, at = scared ? -1 : target(s, g), v = { who: g.who, side: g.side, lane: g.lane, scared: scared, at: at };
      if (scared) { s.coins += FRIGHT; s.stats.coinsEarned += FRIGHT; }
      else if (at >= 0) {
        var t = s.tiles[at];
        v.crop = t.c;
        if (CROPS[t.c].regrow) { t.grown = true; t.age = 0; } else s.tiles[at] = { t: 'soil' };
      }
      return v;
    });
    s.guests = []; s.guard = [];
    return out;
  }

  // ---------- giant crops ----------
  // The four tiles of the giant crop that tile i is part of. big: 0 top left, 1 top right, 2 bottom left, 3 bottom right.
  function giantTiles(s, i) {
    var b = s.tiles[i].big, c = i - (b & 1) - (b >> 1) * s.size;
    return [c, c + 1, c + s.size, c + s.size + 1];
  }
  // Four equal crops in a square that were ripe at bedtime join into one.
  function joinGiants(s, wasRipe) {
    var made = [];
    for (var r = 0; r < s.size - 1; r++) for (var c = 0; c < s.size - 1; c++) {
      var i = r * s.size + c, four = [i, i + 1, i + s.size, i + s.size + 1], kind = s.tiles[i].c;
      if (!kind || CROPS[kind].regrow) continue;
      if (!four.every(function (k) { var t = s.tiles[k]; return wasRipe[k] && t.t === 'crop' && t.c === kind && t.big === undefined; })) continue;
      four.forEach(function (k, n) { s.tiles[k].big = n; });
      made.push(kind);
    }
    return made;
  }

  // Night: visitors come, watered crops grow a day, the weather turns, energy refills.
  function sleep(s) {
    var grew = 0, news = [];
    if (s.nights === undefined) { s.nights = 0; s.guests = []; s.guard = []; } // a croft from before the visitors
    var wasRipe = s.tiles.map(ripe), visits = visit(s), giants = joinGiants(s, wasRipe);
    s.tiles.forEach(function (t) {
      if (t.t !== 'crop') return;
      if (t.wet && !ripe(t)) { t.age++; grew++; }
      t.wet = false;
    });
    s.day++;
    s.weather = s.tomorrow;
    s.tomorrow = rollWeather(s);
    if (s.weather === 'rain') s.tiles.forEach(function (t) { if (t.t === 'crop') t.wet = true; });
    if (s.decor.beehive) { s.coins += 4; s.stats.coinsEarned += 4; news.push('🐝 The bees left 4 coins of honey.'); }
    s.energy = maxEnergy(s);
    s.nights++;
    rollGuests(s);
    var late = 0;
    s.orders = s.orders.filter(function (o) { if (o.left === undefined) return true; o.left--; if (o.left <= 0) late++; return o.left > 0; });
    if (late) news.push('📮 ' + (late === 1 ? 'A request' : late + ' requests') + ' ran out of time.');
    if (s.orders.length < 3) { s.orders.push(makeOrder(s)); news.push('📮 A new request is on the board.'); }
    if (s.weather === 'rain') news.push('🌧️ It rained, so everything is watered.');
    return { grew: grew, news: news, visits: visits, giants: giants };
  }

  // ---------- orders ----------
  function unlockedCrops(s) {
    // Ask for bigger crops only once the player has grown something already.
    var n = 3 + Math.min(3, Math.floor(s.stats.delivered / 2));
    return CROP_IDS.slice(0, n);
  }
  function makeOrder(s) {
    var who = pick(s, FOLK_IDS), want = {}, kinds = rand(s) < 0.5 ? 1 : 2, pool = unlockedCrops(s), value = 0;
    for (var k = 0; k < kinds; k++) {
      var c = pick(s, pool), n = 1 + Math.floor(rand(s) * 3);
      want[c] = (want[c] || 0) + n;
    }
    for (var id in want) value += CROPS[id].sell * want[id];
    var slow = Math.max.apply(null, Object.keys(want).map(function (id) { return CROPS[id].grow; }));
    return { who: who, want: want, pay: Math.round(value * 1.6) + 2, left: slow + 5 };
  }
  function canFill(s, want) {
    for (var id in want) if ((s.basket[id] || 0) < want[id]) return false;
    return true;
  }
  function take(s, want) { for (var id in want) s.basket[id] -= want[id]; }

  function deliver(s, idx) {
    var o = s.orders[idx];
    if (!o || !canFill(s, o.want)) return { ok: false };
    take(s, o.want);
    s.coins += o.pay; s.stats.coinsEarned += o.pay; s.stats.delivered++;
    s.hearts[o.who] = (s.hearts[o.who] || 0) + 1;
    s.orders.splice(idx, 1);
    return { ok: true, pay: o.pay, who: o.who, heart: s.hearts[o.who] };
  }
  function sellAll(s) {
    var got = 0;
    for (var id in s.basket) { got += CROPS[id].sell * s.basket[id]; s.basket[id] = 0; }
    s.coins += got; s.stats.coinsEarned += got;
    return got;
  }

  // ---------- daily letter (same for everyone on a date) ----------
  function dailyLetter(key) {
    var r = { rng: seedOf('croft-' + key) };
    var who = pick(r, FOLK_IDS), a = pick(r, QUICK), b = pick(r, QUICK), want = {};
    want[a] = 2 + Math.floor(rand(r) * 2);
    want[b] = (want[b] || 0) + 1 + Math.floor(rand(r) * 2);
    var lines = {
      mabel: 'I\'m baking for the whole lane tomorrow. Could you spare',
      otto: 'My sister visits today and I promised her a basket of',
      wren: 'I\'m painting a still life and need something lovely:',
      pip: 'It\'s Granny\'s birthday! Please could I have'
    };
    return { key: key, date: dateLabel(key), who: who, want: want, text: lines[who], reward: 30 };
  }
  // Grace day: a streak survives one missed day, at most once a week.
  function graceGap(a, b) {
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function graceOk(last, graceAt, key) {
    return !!last && graceGap(last, key) === 2 && (!graceAt || graceGap(graceAt, key) >= 7);
  }

  function streakAlive(s, key) {
    var last = s.daily.last;
    return !!last && (last === key || dayIndex(key) - dayIndex(last) === 1 || graceOk(last, s.daily.graceAt, key));
  }
  function shownStreak(s, key) { return streakAlive(s, key) ? s.daily.streak : 0; }
  function sendLetter(s, key) {
    var L = dailyLetter(key);
    if (s.daily.done[key]) return { ok: false, why: 'Already sent today.' };
    if (!canFill(s, L.want)) return { ok: false, why: 'Your basket is missing something.' };
    take(s, L.want);
    var grace = graceOk(s.daily.last, s.daily.graceAt, key);
    if (grace) s.daily.graceAt = key;
    s.daily.streak = streakAlive(s, key) || grace ? s.daily.streak + 1 : 1;
    s.daily.best = Math.max(s.daily.best, s.daily.streak);
    s.daily.last = key; s.daily.done[key] = s.day;
    var bonus = Math.min(s.daily.streak, 7) * 5;
    s.coins += L.reward + bonus; s.stats.coinsEarned += L.reward + bonus;
    s.hearts[L.who] = (s.hearts[L.who] || 0) + 1;
    return { ok: true, coins: L.reward + bonus, streak: s.daily.streak };
  }
  function shareText(s, key) {
    var L = dailyLetter(key), w = '';
    for (var id in L.want) w += CROPS[id].icon.repeat(L.want[id]);
    return 'Thimble Croft letter ' + L.date + ' ✉️\n' + w + ' sent on croft day ' + s.daily.done[key] +
      '\n🔥 ' + s.daily.streak + ' day streak · 🏡 cozy ' + cozy(s) + '\nkallejandersson.github.io/croft/';
  }

  // ---------- shop ----------
  function buy(s, id) {
    var item = DECOR[id] || UPGRADES[id], owned = DECOR[id] ? s.decor : s.upg;
    if (!item || owned[id]) return { ok: false, why: 'Already yours.' };
    if (item.needs && !s.upg[item.needs]) return { ok: false, why: 'Get the bigger garden first.' };
    if (s.coins < item.cost) return { ok: false, why: 'Not enough coins yet.' };
    var maxBefore = maxEnergy(s);
    s.coins -= item.cost; owned[id] = true;
    if (id === 'plot5' || id === 'plot6') grow(s, id === 'plot5' ? 5 : 6);
    s.energy += maxEnergy(s) - maxBefore; // a cozier home helps from today
    return { ok: true };
  }
  function grow(s, n) {
    var old = s.size, tiles = [];
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) tiles.push(r < old && c < old ? s.tiles[r * old + c] : { t: 'grass' });
    s.tiles = tiles; s.size = n;
  }

  var api = {
    GUESTS: GUESTS, FRIGHT: FRIGHT, GIANT: GIANT, lane: lane, target: target, guard: guard, guards: guards, guestCount: guestCount, giantTiles: giantTiles,
    BASE_ENERGY: BASE_ENERGY, CROPS: CROPS, CROP_IDS: CROP_IDS, DECOR: DECOR, UPGRADES: UPGRADES, FOLK: FOLK,
    dateKey: dateKey, dayIndex: dayIndex, newSave: newSave, cozy: cozy, maxEnergy: maxEnergy,
    plan: plan, ripe: ripe, tap: tap, sleep: sleep, deliver: deliver, sellAll: sellAll, canFill: canFill,
    dailyLetter: dailyLetter, graceOk: graceOk, sendLetter: sendLetter, streakAlive: streakAlive, shownStreak: shownStreak,
    shareText: shareText, buy: buy
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TC = api;
})(this);
