/* Say Cheese, Eric!: the rules, no DOM. A customer describes a cheese, the player finds it among the four of the
 * country, cuts a piece with the right weight and hands it over. Four customers in a country, then the trip goes on.
 *
 * The score is time and precision, half each: a customer is worth up to 500 for the cut and 500 for the time from
 * when they arrive until they have their cheese. One second costs as much as one per cent of the cheese: 50 points.
 *
 * Everything on the board comes from the seed and the customer's number, so the same seed gives every player the
 * same customers however they play (daily, duels). A cut is a number 0..1: how far across the cheese from the left,
 * or how far round a wheel, clockwise from the top. Weight is the area to the left of the knife
 * (to the right of it when order.right); holes weigh nothing. */
(function (root) {
  'use strict';
  var WORLD = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.CheeseWorld;
  var PER = 4, BINS = 360, ROWS = 60, PERFECT = 0.01, LIVES = 3, SMILES = 5, HALF = 500, COST = 50, FREE = 2.5, WRONG = 2;     // FREE: seconds that cost nothing, so quick hands on a phone and a mouse are equal

  function rng(seed) { var a = seed >>> 0; return function () { a = a + 0x6D2B79F5 >>> 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function mix(seed, n) { return Math.imul((seed ^ n * 2654435761) >>> 0, 1597334677) >>> 0; }
  function shuffle(list, r) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---------- shapes: from y = lo to hi at x, in widths of the cheese ----------
  var TALL = { block: 0.5, drum: 0.46, log: 0.28, ball: 0.84, wedge: 0.6, pillow: 0.5, wheel: 1 };
  function edge(shape, x) {
    var h = TALL[shape], m = h / 2, d;
    if (shape === 'log') { d = x < m ? m - x : x > 1 - m ? x - 1 + m : 0; d = Math.sqrt(Math.max(0, m * m - d * d)); return [m - d, m + d]; }
    if (shape === 'ball') { d = Math.sqrt(Math.max(0, 1 - Math.pow(x * 2 - 1, 2))) * m; return [m - d, m + d]; }
    if (shape === 'pillow') { d = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x * 2 - 1), 5)), 0.2) * m; return [m - d, m + d]; }
    if (shape === 'wedge') { d = m * (0.04 + 0.96 * x); return [m - d, m + d]; }
    if (shape === 'drum') { d = Math.min(x, 1 - x); d = d < 0.05 ? 0.05 - Math.sqrt(Math.max(0, 0.0025 - Math.pow(0.05 - d, 2))) : 0; return [d, h - d]; }
    return [0, h];
  }
  // What is left at x when somebody has cut on the slant. y is counted from below.
  function top(cut, x) { var e = edge(cut.shape, x), s = cut.slope; if (s) { var k = s > 0 ? x : 1 - x; e[1] = e[0] + (e[1] - e[0]) * (1 - Math.abs(s) * k * k); } return e; }
  function solid(cut, x, y) {
    if (cut.shape === 'wheel') { if ((x - 0.5) * (x - 0.5) + (y - 0.5) * (y - 0.5) > 0.25) return false; } else { if (x < 0 || x > 1) return false; var e = top(cut, x); if (y < e[0] || y > e[1]) return false; }
    for (var i = 0; i < cut.gone.length; i++) { var g = cut.gone[i]; if ((x - g.x) * (x - g.x) + (y - g.y) * (y - g.y) < g.r * g.r) return false; }
    return true;
  }
  // Shares of the whole up to each step across (or round), 0..1.
  function weigh(cut) {
    var sum = [0], all = 0, i, j, n;
    for (i = 0; i < BINS; i++) {
      n = 0;
      if (cut.shape === 'wheel') { var a = (i + 0.5) / BINS * Math.PI * 2; for (j = 0; j < ROWS; j++) { var q = (j + 0.5) / ROWS * 0.5; if (solid(cut, 0.5 + Math.sin(a) * q, 0.5 + Math.cos(a) * q)) n += q; } }
      else { var x = (i + 0.5) / BINS, h = TALL[cut.shape]; for (j = 0; j < ROWS; j++) if (solid(cut, x, (j + 0.5) / ROWS * h)) n++; }
      all += n; sum.push(all);
    }
    for (i = 0; i <= BINS; i++) sum[i] /= all;
    return sum;
  }
  function share(cut, at) { at = Math.max(0, Math.min(1, at)) * BINS; var i = Math.min(BINS - 1, Math.floor(at)); return cut.sum[i] + (cut.sum[i + 1] - cut.sum[i]) * (at - i); }
  function where(cut, part) { var a = 0, b = 1; for (var i = 0; i < 24; i++) { var m = (a + b) / 2; if (share(cut, m) < part) a = m; else b = m; } return (a + b) / 2; }

  // ---------- the trip ----------
  function route(seed, stop) {       // every country once before any comes back, and never the same twice in a row
    var lap = Math.floor(stop / WORLD.length), list = shuffle(WORLD, rng(mix(seed, 7000 + lap)));
    if (lap && list[0] === shuffle(WORLD, rng(mix(seed, 6999 + lap)))[WORLD.length - 1]) list.push(list.shift());
    return list[stop % WORLD.length];
  }
  function shelf(seed, stop) { return shuffle(route(seed, stop).cheeses, rng(mix(seed, 9000 + stop))); }
  function limit(n) { return 5.5 + 9.5 * Math.pow(0.978, n); }        // seconds of patience
  function slack(n) { return 0.016 + 0.06 * Math.pow(0.978, n); }   // how far off a cut may be, as a share of the whole
  var PARTS = [[1, 4, '¼'], [1, 3, '⅓'], [3, 8, '⅜'], [1, 2, '½'], [5, 8, '⅝'], [2, 3, '⅔'], [3, 4, '¾'], [1, 8, '⅛'], [2, 5, '⅖'], [3, 5, '⅗']];

  function order(seed, n) {
    var stop = Math.floor(n / PER), i = n % PER, land = route(seed, stop), list = shelf(seed, stop), r = rng(mix(seed, 100 + n)), k, last = -1;
    for (k = 0; k <= i; k++) { var q = rng(mix(seed, 5000 + stop * PER + k)), c = Math.floor(q() * 4); last = c === last ? (c + 1 + Math.floor(q() * 3)) % 4 : c; }
    var cheese = list[last], twists = stop ? [land.twist] : [], lap = Math.floor(stop / WORLD.length);
    // one more trouble at the end of a country from the fourth one on, and for everybody from the ninth
    if (stop >= 8 || stop >= 3 && i >= 2) { var more = shuffle(['slope', 'holes', 'mouse', 'roll', 'sway', 'tilt'], r).filter(function (t) { return twists.indexOf(t) < 0 && !(t === 'roll' && has('tilt')) && !(t === 'tilt' && has('roll')) && !(t === 'sway' && has('slip')); })[0]; twists.push(more); }
    function has(t) { return twists.indexOf(t) >= 0; }
    var cut = { shape: cheese.shape, slope: 0, gone: [] }, tall = TALL[cut.shape], tries, g;
    if (has('slope') && cut.shape !== 'wheel') cut.slope = (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.25);
    function room(o, gap) { return cut.gone.every(function (p) { return Math.hypot(p.x - o.x, p.y - o.y) > p.r + o.r + gap; }); }
    if (has('holes') || cheese.look.d.indexOf('holes') >= 0) for (tries = 0; tries < 90 && cut.gone.length < 5; tries++) {
      g = { x: 0.1 + r() * 0.8, y: r() * tall, r: (0.05 + r() * 0.065) * Math.min(1, tall * 2.2), hole: true };
      for (var a = 0, fits = room(g, 0.02); a < 6.2 && fits; a += 0.5) fits = solid({ shape: cut.shape, slope: cut.slope, gone: [] }, g.x + Math.cos(a) * (g.r + 0.02), g.y + Math.sin(a) * (g.r + 0.02));
      if (fits) cut.gone.push(g);
    }
    if (has('mouse')) for (k = 0; k < 2; k++) {
      var br = 0.08 + r() * 0.05, bx = k * 0.45 + 0.1 + r() * 0.35;
      if (cut.shape === 'wheel') { a = bx * 6.283; bx = 0.5 + Math.sin(a) * 0.49; g = 0.5 + Math.cos(a) * 0.49; } else { br *= Math.min(1, tall * 2.4); g = top(cut, bx)[1]; }
      [[-0.75, 0], [0.5, 0.12], [0, -0.35]].forEach(function (o) { cut.gone.push({ x: bx + o[0] * br, y: g + o[1] * br, r: br * 0.8 }); });
    }
    cut.sum = weigh(cut);
    var whole = Math.round(cheese.whole * (0.85 + r() * 0.3) / 50) * 50, part = 0.16 + r() * 0.54, text, want, small;
    function gram(v) { return String(v).replace(/(\d)(?=\d{3}$)/, '$1,') + ' g'; }
    function tens(v) { return Math.max(10, Math.round(v / 10) * 10); }
    // the first one gets quarters of a round number, the next two tenths
    if (n < 3) { k = n < 1 ? 4 : 10; whole = Math.max(k * 100, Math.round(cheese.whole / (k * 100)) * k * 100); part = n < 1 ? (1 + Math.floor(r() * 3)) / 4 : (2 + Math.floor(r() * 6)) / 10; }
    if (has('plates')) { k = 2 + Math.floor(r() * 4); g = tens(whole * part / k); want = g * k; text = k + ' × ' + gram(g); small = 'for ' + k + ' plates'; }
    else if (has('topup')) { want = tens(whole * part); g = tens(want * (0.25 + r() * 0.4)); text = gram(want + g); small = 'but I have ' + gram(g) + ' at home'; }
    else if (has('part')) { g = PARTS[Math.floor(r() * PARTS.length)]; want = whole * g[0] / g[1]; text = g[2] + ' of it'; small = ''; }
    else if (has('leave')) { g = tens(whole * (1 - part)); want = whole - g; text = 'Leave ' + gram(g); small = 'I take the rest'; }
    else if (has('half')) { g = tens(whole * part / 2); want = g * 2; text = '½ = ' + gram(g); small = 'and I want all of it'; }
    else if (has('pound')) { k = Math.max(2, Math.round(whole * part / 125)); want = k * 125; text = (k > 3 ? Math.floor(k / 4) : '') + ['', '¼', '½', '¾'][k % 4] + ' Pfund'; small = ''; }
    else { want = tens(whole * part); text = gram(want); small = ''; }
    // somebody who haggles wants another weight a moment later
    var then = null; if (has('haggle')) { k = part + (part > 0.45 || part > 0.3 && r() < 0.5 ? -1 : 1) * (0.1 + r() * 0.1); g = tens(whole * k); then = { want: g, text: gram(g), small: 'No wait, this much!' }; }
    return { n: n, stop: stop, i: i, land: land, shelf: list, pick: last, cheese: cheese, named: n === 0, ask: n === 0 ? cheese.name + ', please!' : cheese.ask[r() < 0.5 ? 0 : 1],
      labels: !i && !lap, twists: twists, cut: cut, whole: whole, want: want, text: text, small: small, who: Math.floor(r() * 1000), limit: limit(n) * (has('haste') ? 0.7 : 1), right: has('mirror'), then: then, slack: slack(n), phase: r() * 6.28,
      marks: n < 1 };       // quarter marks on the board for the first customer
  }

  function best(o) { return where(o.cut, o.right ? 1 - o.want / o.whole : o.want / o.whole); }      // where the perfect cut is

  // phase: pick, cut, hand (the piece is cut, not handed over), result (waiting for next), travel (waiting for go), over
  function newGame(seed) {
    var g = { seed: seed >>> 0 || 1, n: 0, t: 0, score: 0, lives: LIVES, smile: 1, phase: 'pick', order: null, left: 0, used: 0, cutT: 0, wrong: [], res: null, events: [], stopOk: true, stopGreat: 0, served: 0, perfect: 0, row: 0, bestRow: 0, topSmile: 1, stamps: 0, gold: 0, got: [], wrongs: 0, secs: 0, offs: 0 };
    bring(g); return g;
  }
  function bring(g) { g.order = order(g.seed, g.n); g.phase = 'pick'; g.left = g.order.limit; g.used = g.cutT = 0; g.wrong = []; g.res = null; g.events.push({ type: 'guest' }); }
  function pick(g, i) {
    if (g.phase !== 'pick' || g.wrong.indexOf(i) >= 0) return false;
    if (i === g.order.pick) { g.phase = 'cut'; g.events.push({ type: 'right', i: i }); return true; }
    g.wrong.push(i); g.wrongs++; g.stopOk = false; g.smile = Math.max(1, g.smile - 1); g.left -= WRONG; g.used += WRONG; g.events.push({ type: 'wrong', i: i }); return false;
  }
  // The cheese slides (or a wheel turns) under the knife, and the knife sways: both in shares of the cheese.
  function moved(g) { var o = g.order; return o.twists.indexOf('roll') < 0 ? 0 : Math.sin(g.t * (1.25 + Math.min(0.9, o.n * 0.012)) + o.phase) * 0.08; }
  function sway(g) { var o = g.order; return o.twists.indexOf('sway') < 0 ? 0 : Math.sin(g.t * 2.1 + o.phase) * 0.035 + Math.sin(g.t * 3.7) * 0.012; }
  function tilt(g) { var o = g.order; return o.twists.indexOf('tilt') < 0 ? 0 : Math.sin(g.t * 1.5 + o.phase) * 0.1; }      // radians
  function cut(g, at) {
    if (g.phase !== 'cut') return null;
    var o = g.order, part = share(o.cut, at), grams = (o.right ? 1 - part : part) * o.whole, off = Math.abs(grams - o.want) / o.whole, res = { at: at, best: best(o), grams: Math.round(grams), want: Math.round(o.want), off: off, points: 0, precision: 0, speed: 0, secs: 0 };
    res.kind = off <= PERFECT ? 'perfect' : off <= o.slack * 0.4 ? 'great' : off <= o.slack ? 'good' : 'miss';
    if (res.kind === 'miss') { lose(g, res); return res; }
    res.precision = Math.round(HALF - COST * 100 * Math.max(0, off - PERFECT));
    g.res = res; g.phase = 'hand'; g.events.push({ type: 'cut', res: res }); return res;
  }
  function deliver(g) {
    if (g.phase !== 'hand') return null;
    var o = g.order, res = g.res; res.secs = g.used;
    res.speed = Math.round(Math.max(0, Math.min(HALF, HALF - COST * (g.used - FREE))));
    res.points = res.precision + res.speed; g.score += res.points; g.served++; g.secs += g.used; g.offs += res.off;
    if (res.kind !== 'good') { g.smile = Math.min(SMILES, g.smile + 1); g.stopGreat++; }
    g.topSmile = Math.max(g.topSmile, g.smile);
    if (res.kind === 'perfect') { g.perfect++; g.row++; g.bestRow = Math.max(g.bestRow, g.row); } else g.row = 0;
    if (g.got.indexOf(o.cheese.id) < 0) g.got.push(o.cheese.id);
    finish(g, res); return res;
  }
  function lose(g, res) { g.lives--; g.smile = 1; g.row = 0; g.stopOk = false; finish(g, res); }
  function finish(g, res) { g.res = res; g.phase = 'result'; g.events.push({ type: 'served', res: res }); if (g.lives <= 0) { g.phase = 'over'; g.events.push({ type: 'over' }); } }
  function next(g) {
    if (g.phase !== 'result') return;
    g.n++;
    if (g.n % PER) { bring(g); return; }
    var stamp = { gold: g.stopOk, life: false, from: g.order.land, to: route(g.seed, g.n / PER) };
    g.stamps++;
    if (stamp.gold) g.gold++;
    if (g.stopGreat === PER && g.lives < LIVES) { g.lives++; stamp.life = true; }
    g.stopOk = true; g.stopGreat = 0; g.phase = 'travel'; g.stamp = stamp; g.events.push({ type: 'travel', stamp: stamp });
  }
  function go(g) { if (g.phase === 'travel') bring(g); }
  function step(g, dt) {
    g.t += dt;
    if (g.phase !== 'pick' && g.phase !== 'cut' && g.phase !== 'hand') return;
    g.left -= dt; g.used += dt;
    if (g.phase === 'cut') { g.cutT += dt; var o = g.order; if (o.then && g.cutT > 0.6) { o.want = o.then.want; o.text = o.then.text; o.small = o.then.small; o.then = null; g.events.push({ type: 'haggle' }); } }
    if (g.left <= 0) { g.left = 0; lose(g, { kind: 'late', off: 1, points: 0, precision: 0, speed: 0, secs: 0, at: null, best: best(g.order), grams: 0, want: Math.round(g.order.want) }); }
  }

  var api = { WORLD: WORLD, PER: PER, LIVES: LIVES, SMILES: SMILES, TALL: TALL, PERFECT: PERFECT, rng: rng, edge: edge, top: top, solid: solid, weigh: weigh, share: share, where: where, route: route, shelf: shelf, order: order, limit: limit, slack: slack,
    newGame: newGame, pick: pick, cut: cut, deliver: deliver, best: best, tilt: tilt, next: next, go: go, step: step, moved: moved, sway: sway };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof window !== 'undefined' ? window : this);
