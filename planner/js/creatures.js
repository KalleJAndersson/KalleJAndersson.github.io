/* 🐾 The creature of the week: finish NEED daily challenges between Monday and Sunday and it moves in on
 * the trophy shelf (trophies.html). It can't be won once its week is over.
 *
 * Every week has its own, put together from parts by the week's number, so there is nothing to add:
 * the same body, color and head only come back after 360 weeks. Winter ones have a scarf, summer ones an ice cream, and
 * the one in the week of Christmas Eve a red hat.
 *
 * Counting is done by shared/mailbox.js in the games: "mb.week" = { week, done: ['2026-12-25 scoops', ...] }
 * and "mb.pets" = [week, ...], the ones that were won.
 * They are looked after in the cabin (cabin.html on the games' site): "mb.care" = { week: { n: hearts, fed: day, pet: day,
 * hat: id, fav: 1 when its favourite food is found } }. Food and a cuddle give hearts once a day each, hearts make it grow and
 * give it hats. A creature that waits only gets hungry: it never shrinks, leaves or loses hearts (children play).
 * All are blob monsters of our own: no cats, dogs or other real animals, and nothing from Kongregate's Kongpanions
 * (Kalle, 25 Dec 2026), so keep animal ears, antlers and the like off them.
 * No DOM. Change it only in Peasant-s-Bargain/vp, js/creatures.js: a workflow copies it to shared/ and planner/js/ on the games' site. */
(function (root) {
  'use strict';
  var NEED = 5, FIRST = Date.UTC(2026, 11, 21), INK = '#2b2038';

  // The Monday of a day: '2026-12-25' -> '2026-12-21'.
  function weekOf(day) {
    var t = Date.parse(day + 'T12:00:00Z');
    return isNaN(t) ? '' : new Date(t - (new Date(t).getUTCDay() + 6) % 7 * 864e5).toISOString().slice(0, 10);
  }
  // The finished challenges of one week. log: "mb.week", marks: { folder: '2026-12-25,2026-12-24' } ("mb.daily.<folder>",
  // which knows the last two days, also from before this was built). Returns ['2026-12-25 scoops', ...], each once.
  function done(week, log, marks) {
    var out = {};
    ((log && log.week === week && log.done) || []).forEach(function (x) { if (typeof x === 'string') out[x] = 1; });
    Object.keys(marks || {}).forEach(function (f) {
      String(marks[f] || '').split(',').forEach(function (d) { if (d && weekOf(d) === week) out[d + ' ' + f] = 1; });
    });
    return Object.keys(out).sort();
  }

  // Brings the count up to date and moves a creature in when it is earned.
  // read(key): parsed save or null, write(key, value), marks as above, day: today ('2026-12-25').
  // Returns { week, n: finished this week, won: this week's is home, fresh: it moved in right now, pets: [week, ...] }.
  function collect(read, write, marks, day) {
    var week = weekOf(day), log = read('mb.week'), pets = read('mb.pets'), list = done(week, log, marks);
    pets = Array.isArray(pets) ? pets : [];
    var fresh = list.length >= NEED && pets.indexOf(week) < 0;
    if (fresh) { pets = pets.concat(week); write('mb.pets', pets); }
    if (!log || log.week !== week || (log.done || []).length !== list.length) write('mb.week', { week: week, done: list });
    return { week: week, n: list.length, won: pets.indexOf(week) >= 0, fresh: fresh, pets: pets };
  }

  // ---------- looking after them ----------
  var GROW = [[0, 0.74], [6, 0.86], [20, 1], [50, 1.12]]; // [hearts, size]
  var HATS = [ // in the order they are won
    { id: 'knit', name: 'Woolly hat', at: 3 }, { id: 'party', name: 'Party hat', at: 10 }, { id: 'straw', name: 'Straw hat', at: 15 }, { id: 'beret', name: 'Beret', at: 28 },
    { id: 'chef', name: 'Chef\u2019s hat', at: 38 }, { id: 'top', name: 'Top hat', at: 60 }, { id: 'wizard', name: 'Wizard hat', at: 80 }, { id: 'crown', name: 'Crown', at: 100 }];
  var FOODS = [{ id: 'berry', icon: '\ud83c\udf53', name: 'Strawberry' }, { id: 'carrot', icon: '\ud83e\udd55', name: 'Carrot' }, { id: 'cookie', icon: '\ud83c\udf6a', name: 'Cookie' }, { id: 'cheese', icon: '\ud83e\uddc0', name: 'Cheese' }];
  function number(week) { return Math.round((Date.parse(week + 'T00:00:00Z') - FIRST) / 6048e5); }
  function favourite(week) { var n = number(week); return pick(FOODS, n + Math.floor(n / 4), 3).id; }
  // How one of them is doing, whatever was saved. all: "mb.care".
  function careOf(all, week) {
    var c = all && typeof all === 'object' && Object.prototype.hasOwnProperty.call(all, week) && all[week] || {}, n = Math.max(0, Math.floor(Number(c.n)) || 0);
    var hat = HATS.filter(function (h) { return h.id === c.hat && h.at <= n; })[0];
    return { n: n, fed: String(c.fed || ''), pet: String(c.pet || ''), hat: hat ? hat.id : '', fav: c.fav ? 1 : 0 };
  }
  function sizeOf(n) { return GROW.filter(function (g) { return g[0] <= n; }).pop()[1]; }
  // What the next hearts lead to: { at, from, hat: id, or '' when it grows }, null when it has everything.
  function nextOf(n) {
    var all = GROW.map(function (g) { return { at: g[0], hat: '' }; }).concat(HATS.map(function (h) { return { at: h.at, hat: h.id }; })).sort(function (a, b) { return a.at - b.at; });
    var next = all.filter(function (x) { return x.at > n; })[0];
    return next ? { at: next.at, hat: next.hat, from: all.filter(function (x) { return x.at <= n; }).pop().at } : null;
  }
  // Feeds it (what: the id of a food) or cuddles it (what: 'pet'). Returns { all: the new "mb.care", hearts: won now, loved, grew,
  // hat: a new one }, or null when it has eaten today already.
  function tend(all, week, what, day) {
    var c = careOf(all, week), was = c.n, out = {}, loved = what === favourite(week), won;
    if (what === 'pet') { if (c.pet !== day) c.n += 1; c.pet = day; }
    else {
      if (c.fed === day) return null;
      c.n += loved ? 2 : 1; c.fed = day; if (loved) c.fav = 1;
    }
    won = HATS.filter(function (h) { return h.at > was && h.at <= c.n; }).pop();
    // A new hat goes right on, unless the player took the last one off.
    if (won && (c.hat || was < HATS[0].at)) c.hat = won.id;
    Object.keys(all && typeof all === 'object' ? all : {}).forEach(function (k) { out[k] = all[k]; });
    out[week] = c;
    return { all: out, hearts: c.n - was, loved: loved, grew: sizeOf(c.n) > sizeOf(was), hat: won ? won.id : '' };
  }

  // ---------- the drawing, 120 x 120 ----------
  var COLORS = [ // body, dark, belly, accent
    ['#62c3f0', '#2f86c4', '#d9f3ff', '#ffd23f'], ['#ff8fb1', '#d9527f', '#ffe3ec', '#7fe0c4'], ['#8edb6a', '#4a9f3c', '#ecffd8', '#ff8a5c'],
    ['#b592f0', '#7a53c4', '#efe5ff', '#ffe066'], ['#ffb347', '#d97a18', '#fff0d1', '#5cc8e8'], ['#5fd6bd', '#259580', '#dbfff5', '#ff7fa8'],
    ['#ff8371', '#cb4738', '#ffe4dc', '#8be06a'], ['#8fa2ff', '#4f60cf', '#e6eaff', '#ffb35c']];
  // d: outline, top: where the head ends, eye: height of the eyes, w: half the width at the arms.
  var BODIES = [
    { d: 'M60 32C88 32 98 54 98 76C98 98 84 107 60 107C36 107 22 98 22 76C22 54 32 32 60 32Z', top: 34, eye: 60, w: 36 },
    { d: 'M60 30C77 30 82 43 84 56C87 70 100 76 99 91C98 104 82 107 60 107C38 107 22 104 21 91C20 76 33 70 36 56C38 43 43 30 60 30Z', top: 32, eye: 55, w: 34 },
    { d: 'M60 27C82 27 88 44 88 64V88C88 102 78 107 60 107C42 107 32 102 32 88V64C32 44 38 27 60 27Z', top: 29, eye: 54, w: 28 },
    { d: 'M60 42C92 42 107 58 107 78C107 98 90 107 60 107C30 107 13 98 13 78C13 58 28 42 60 42Z', top: 44, eye: 67, w: 45 },
    { d: fluff(), top: 36, eye: 63, w: 36 }];
  function fluff() {
    var s = '', n = 15;
    for (var i = 0; i <= n; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n, b = a - Math.PI / n, x = (60 + 37 * Math.cos(a)).toFixed(1), y = (70 + 36 * Math.sin(a)).toFixed(1);
      s += i ? 'Q' + (60 + 47 * Math.cos(b)).toFixed(1) + ' ' + (70 + 45 * Math.sin(b)).toFixed(1) + ' ' + x + ' ' + y : 'M' + x + ' ' + y;
    }
    return s + 'Z';
  }
  function el(x, y, rx, ry, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function path(d, fill, stroke, w) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + '/>'; }
  function both(s) { return s + '<g transform="matrix(-1 0 0 1 120 0)">' + s + '</g>'; }
  function at(y, s) { return '<g transform="translate(0 ' + y + ')">' + s + '</g>'; }

  // On the head, drawn behind the body with y = 0 at the top of the head.
  var TOPS = [
    function (c) { return path('M30 10Q32 -12 60 -13Q88 -12 90 10Z', c[3], c[1], 2.5) + path('M35 2Q60 10 85 2', null, c[1], 2.5) + el(60, -18, 7, 6.5, c[3], 'stroke="' + c[1] + '" stroke-width="2.5"'); }, // teapot lid
    function (c) { return both(path('M44 8Q28 -8 31 -24Q46 -20 50 4Z', '#fff3d6', '#d8b67c', 2.5)); },                                                     // horns
    function (c) { return both(path('M52 6Q48 -10 38 -17', null, c[1], 3.5) + el(37, -18, 6.5, 6.5, c[3], 'stroke="' + c[1] + '" stroke-width="2"')); },   // feelers
    function (c) { return path('M38 9Q40 -8 60 -8Q80 -8 82 9Z', c[3], c[1], 2.5) + path('M60 -8V-19', null, c[1], 3.5) + el(43, -20, 16, 4.8, c[2], 'transform="rotate(8 43 -20)" stroke="' + c[1] + '" stroke-width="2"') + el(77, -20, 16, 4.8, c[2], 'transform="rotate(-8 77 -20)" stroke="' + c[1] + '" stroke-width="2"') + el(60, -20, 4, 4, c[1]); }, // propeller
    function (c) { return path('M60 6V-10', null, '#4a9f3c', 4) + path('M60 -9Q42 -8 39 -23Q57 -26 60 -9Z', '#7fd35e', '#4a9f3c', 2) + path('M60 -9Q78 -6 83 -20Q66 -27 60 -9Z', '#9be27c', '#4a9f3c', 2); }, // sprout
    function (c) { return path('M51 8V-9Q60 -13 69 -9V8Z', '#fff6e0', '#d8b67c', 2.5) + path('M60 -11V-15', null, '#6b4a2f', 2.5) + path('M60 -13Q50 -18 60 -30Q70 -18 60 -13Z', '#ffc83d', '#f0802c', 2); }, // candle
    function (c) { var s = ''; [-56, -28, 0, 28, 56].forEach(function (a) { s += el(60, -10, 7.5, 14, c[3], 'transform="rotate(' + a + ' 60 10)" stroke="' + c[1] + '" stroke-width="2.5"'); }); return s; }, // petals
    function (c) { return path('M34 10Q32 -8 43 -11Q46 -24 58 -19Q70 -28 76 -13Q88 -10 86 10Z', c[3], c[1], 2.5); },                                        // curls
    function (c) { return path('M36 10L34 -7L45 -2L51 -18L60 -5L70 -18L75 -2L87 -7L84 10Z', c[3], c[1], 2.5); }];                                         // spikes
  var UNDER = [TOPS[0], TOPS[3], TOPS[4], TOPS[5]]; // no room for these under a hat
  function santa() { return path('M33 9Q40 -26 76 -22Q95 -18 93 0Q82 -9 78 -5Q86 4 87 10Z', '#e2333f', '#a81826', 2.5) + el(94, 3, 7, 7, '#fff', 'stroke="#d5dbe8" stroke-width="1.5"') + '<rect x="29" y="4" width="62" height="13" rx="6.5" fill="#fff" stroke="#d5dbe8" stroke-width="1.5"/>'; }

  // Hats, drawn in front of the head. y = 0 at the top of the head.
  var HAT_ART = {
    knit: path('M37 9Q36 -17 60 -17Q84 -17 83 9Z', '#ff5d73', '#b42a45', 2.5) + path('M49 -14Q45 -4 46 6M60 -16V6M71 -14Q75 -4 74 6', null, '#ffb3bf', 3) + '<rect x="33" y="3" width="54" height="11" rx="5.5" fill="#fff" stroke="#d5b8c0" stroke-width="2"/>' + el(60, -20, 7.5, 7, '#fff', 'stroke="#d5b8c0" stroke-width="2"'),
    party: path('M42 9L60 -29L78 9Q60 16 42 9Z', '#3fb8e8', '#1c6f9c', 2.5) + path('M51 -9Q60 -4 68 -11M46 2Q60 9 74 1', null, '#ffe066', 4) + el(60, -29, 6, 6, '#ff5da2', 'stroke="#b42a6a" stroke-width="2"'),
    straw: el(60, 7, 40, 7.5, '#f6d37a', 'stroke="#b98a2c" stroke-width="2.5"') + path('M40 6Q40 -17 60 -17Q80 -17 80 6Q60 12 40 6Z', '#fbe19a', '#b98a2c', 2.5) + path('M40 1Q60 8 80 1', null, '#e0455e', 5),
    beret: path('M60 -14Q61 -20 65 -21', null, '#5b2a86', 4) + path('M32 4Q30 -15 60 -15Q94 -14 93 1Q92 9 78 9H42Q33 10 32 4Z', '#8e4fc9', '#5b2a86', 2.5) + path('M42 8Q60 12 78 8', null, '#5b2a86', 4),
    chef: path('M42 6Q28 0 34 -12Q40 -20 48 -16Q52 -28 62 -25Q72 -27 75 -16Q87 -18 88 -7Q88 2 78 6Z', '#fff', '#b9bfd0', 2.5) + path('M42 0H78V11Q60 15 42 11Z', '#fff', '#b9bfd0', 2.5),
    top: path('M42 7L39 -25Q60 -31 81 -25L78 7Z', '#3a3350', '#1e1930', 2.5) + path('M41.5 0Q60 6 78.5 0L79 -7Q60 -1 41 -7Z', '#e0455e') + path('M29 7Q60 16 91 7Q92 2 86 2Q60 11 34 2Q28 2 29 7Z', '#3a3350', '#1e1930', 2.5),
    wizard: path('M41 6Q54 -10 56 -33Q70 -30 79 6Z', '#4a5bd0', '#28327f', 2.5) + path('M61 -20l1.5 4 4 .2-3.2 2.5 1.2 4-3.5-2.3-3.5 2.3 1.2-4-3.2-2.5 4-.2ZM54 -4l1 2.6 2.7.1-2.1 1.7.7 2.7-2.3-1.5-2.3 1.5.7-2.7-2.1-1.7 2.7-.1Z', '#ffe066') + path('M28 7Q60 18 92 7Q92 1 85 2Q60 11 35 2Q28 1 28 7Z', '#5f70e6', '#28327f', 2.5),
    crown: path('M38 9L34 -15L47 -5L60 -21L73 -5L86 -15L82 9Q60 15 38 9Z', '#ffcf3a', '#b87a08', 2.5) + el(60, 3, 4.5, 4.5, '#e0455e') + el(46, 2, 3.4, 3.4, '#3fb8e8') + el(74, 2, 3.4, 3.4, '#3fb8e8') + el(34, -16, 3.4, 3.4, '#fff3b8') + el(60, -22, 3.4, 3.4, '#fff3b8') + el(86, -16, 3.4, 3.4, '#fff3b8')
  };
  // Only the hat, to choose from.
  function hatArt(id) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="16 -40 88 62" aria-hidden="true">' + (HAT_ART[id] || '') + '</svg>'; }

  function eye(x, y, r) { return el(x, y, r, r * 1.08, '#fff', 'stroke="' + INK + '" stroke-width="1.6"') + el(x, y + r * 0.1, r * 0.58, r * 0.64, INK) + el(x - r * 0.2, y - r * 0.2, r * 0.22, r * 0.22, '#fff'); }
  var EYES = [
    function (y) { return eye(47, y, 9.5) + eye(73, y, 9.5); },
    function (y) { return eye(60, y - 1, 15); },
    function (y) { return el(47, y, 5, 6, INK) + el(73, y, 5, 6, INK) + el(45.4, y - 2.2, 1.8, 1.8, '#fff') + el(71.4, y - 2.2, 1.8, 1.8, '#fff'); },
    function (y) { return eye(42, y + 2, 7.5) + eye(60, y - 4, 8.5) + eye(78, y + 2, 7.5); },
    function (y) { return both(path('M39 ' + y + 'q8 -8 16 0', null, INK, 3.4)); }];
  var MOUTHS = [
    function (y) { return path('M49 ' + y + 'q11 10 22 0', null, INK, 3) + path('M54 ' + (y + 3) + 'l2.5 6l3.5 -4.3Z', '#fff', INK, 1.2); },
    function (y) { return path('M48 ' + (y - 1) + 'h24q-1 15 -12 15t-12 -15Z', '#7a1f3c', INK, 2.2) + el(60, y + 10, 6, 3.4, '#ff7f9a'); },
    function (y) { return path('M50 ' + y + 'q5 7 10 0q5 7 10 0', null, INK, 3); },
    function (y) { return el(60, y + 4, 4.6, 5.6, '#7a1f3c', 'stroke="' + INK + '" stroke-width="2"'); }];
  var COATS = [
    function (c, b) { return el(60, 101, 23, 21, c[2]); },
    function (c, b) { return el(60 - b.w * 0.72, 80, 6, 7, c[1], 'opacity=".45"') + el(60 + b.w * 0.68, 86, 7, 6, c[1], 'opacity=".45"') + el(60 + b.w * 0.45, 98, 4, 4, c[1], 'opacity=".45"') + el(60 - b.w * 0.4, 97, 5, 4, c[1], 'opacity=".45"'); },
    function (c, b) { return both(path('M10 74Q28 72 ' + (60 - b.w * 0.55) + ' 78M10 86Q28 84 ' + (60 - b.w * 0.45) + ' 90M10 98Q28 96 ' + (60 - b.w * 0.55) + ' 101', null, c[1], 5)); }];

  // What the creature carries, by month.
  function extra(month, c, b, arm) {
    if (month === 12 || month <= 2) return path('M' + (60 - b.w - 1) + ' 87Q60 100 ' + (60 + b.w + 1) + ' 87L' + (60 + b.w) + ' 96Q60 110 ' + (60 - b.w) + ' 96Z', c[3], c[1], 2) + path('M70 97L82 95L84 113L72 114Z', c[3], c[1], 2);
    var x = arm.x, y = arm.y;
    if (month <= 5) {
      var f = path('M' + x + ' ' + (y + 6) + 'V' + (y - 14), null, '#4a9f3c', 3);
      for (var i = 0; i < 5; i++) f += el((x + 6 * Math.cos(i * 1.257 - 1.57)).toFixed(1), (y - 18 + 6 * Math.sin(i * 1.257 - 1.57)).toFixed(1), 4.6, 4.6, '#fff', 'stroke="#e0a4c4" stroke-width="1"');
      return f + el(x, y - 18, 3.8, 3.8, '#ffc83d');
    }
    if (month <= 8) return path('M' + (x - 6) + ' ' + (y - 9) + 'h12l-6 18Z', '#e7a95c', '#b97a30', 1.6) + el(x, y - 14, 8, 7.5, '#ffb3cf', 'stroke="#d9789d" stroke-width="1.6"') + el(x + 1, y - 22, 2.6, 2.6, '#d8283c');
    return path('M' + x + ' ' + (y + 6) + 'V' + (y - 6), null, '#a8703c', 3) + path('M' + x + ' ' + (y - 5) + 'Q' + (x - 14) + ' ' + (y - 12) + ' ' + x + ' ' + (y - 28) + 'Q' + (x + 14) + ' ' + (y - 12) + ' ' + x + ' ' + (y - 5) + 'Z', '#f0802c', '#b9501a', 2);
  }

  var drawn = 0;
  function pick(list, n, step) { return list[((n * step) % list.length + list.length) % list.length]; }
  // shadow: true draws only its shadow, for one that is not won yet.
  // asleep: with its eyes shut (the player's room at night).
  // hat: one of HATS. It takes the place of what sits in the middle of the head; horns, feelers and hair stay.
  function draw(week, shadow, asleep, hat) {
    var t = Date.parse(week + 'T00:00:00Z'), n = Math.round((t - FIRST) / 6048e5), month = new Date(t + 3 * 864e5).getUTCMonth() + 1, cap = HAT_ART[hat] || '';
    var c = pick(COLORS, n, 3), b = pick(BODIES, n, 2), xmas = weekOf(week.slice(0, 4) + '-12-24') === week;
    var hand = { x: Math.min(111, 60 + b.w + 13), y: 72 }, mix = n + Math.floor(n / 5), id = 'cr' + (++drawn);
    var arms = path('M' + (60 - b.w + 5) + ' 82Q' + (60 - b.w - 9) + ' 84 ' + (60 - b.w - 10) + ' 94', null, c[1], 8) + path('M' + (60 + b.w - 5) + ' 84Q' + (hand.x - 2) + ' 86 ' + hand.x + ' ' + hand.y, null, c[1], 8);
    var feet = both(el(45, 109, 12, 6.5, c[1]));
    var art = feet + arms + (xmas || cap && UNDER.indexOf(pick(TOPS, n, 4)) >= 0 ? '' : at(b.top, pick(TOPS, n, 4)(c))) + path(b.d, c[0], c[1], 3) +
      '<clipPath id="' + id + '"><path d="' + b.d + '"/></clipPath><g clip-path="url(#' + id + ')">' + pick(COATS, n, 1)(c, b) + el(46, b.top + 9, 13, 5, '#fff', 'opacity=".28" transform="rotate(-18 46 ' + (b.top + 9) + ')"') + '</g>' +
      both(el(60 - Math.min(b.w - 5, 27), b.eye + 13, 5.5, 3.6, '#ff6f91', 'opacity=".5"')) + (asleep ? both(path('M40 ' + b.eye + 'q7 7 14 0', null, INK, 3.4)) : pick(EYES, mix, 1)(b.eye)) + pick(MOUTHS, n, 1)(b.eye + 15) +
      extra(month, c, b, hand) + (cap ? at(b.top, cap) : xmas ? at(b.top - 6, santa()) : '');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -8 128 126" aria-hidden="true"' + (shadow ? ' style="filter:brightness(0) opacity(.45)"' : '') + '>' + art + '</svg>';
  }

  var A = 'Bo Mu Fli Zu Pom Grum Ti Wob Sno Ke Lo'.split(' '), Z = 'bble ddo zzle mpo ffle nki gglo'.split(' ');
  function name(week) {
    var n = number(week);
    var a = pick(A, n, 3), z = pick(Z, n, 2);
    return /[aeiou]$/.test(a) ? a + z : a + { bble: 'ble', ddo: 'do', zzle: 'zle', mpo: 'po', ffle: 'fle', nki: 'ki', gglo: 'lo' }[z];
  }

  var api = { NEED: NEED, weekOf: weekOf, done: done, collect: collect, draw: draw, name: name,
    HATS: HATS, FOODS: FOODS, favourite: favourite, careOf: careOf, sizeOf: sizeOf, nextOf: nextOf, tend: tend, hatArt: hatArt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Creatures = api;
})(typeof self !== 'undefined' ? self : this);
