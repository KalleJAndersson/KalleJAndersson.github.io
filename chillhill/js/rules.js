/* Chill Hill rules, no DOM. One square of the hill is 1 long.
 * Hot things walk up the hill to melt the igloo. Snowmen throw snowballs made of themselves,
 * so snow is everything: what you build with, what they throw and what keeps them standing. */
(function (root) {
  'use strict';
  var kit = typeof module !== 'undefined' && module.exports ? require('../../shared/actionkit.js') : root.ActionKit;
  var COLS = 8, ROWS = 11, LIVES = 10, START_SNOW = 80, POUR = 26, TAP = 4, MOVE_COST = 5, SELL = 0.7;   // SELL times Scoop's extra must stay under 1, or selling makes snow out of nothing
  var WAY = kit.path([[1.5, 11.6], [1.5, 8.5], [6.5, 8.5], [6.5, 5.5], [1.5, 5.5], [1.5, 2.5], [5.5, 2.5], [5.5, 0.9]]);
  var KEEP_OUT = ['5,0', '4,0', '6,0', '3,0'];      // the igloo and the penguins

  // cost = the snow it is built from; it can hold up to max. use = snow per throw.
  // many = throws at that many at once, far = picks the strongest it can see, tough = how much of the heat gets through,
  // gift = snow for each wave you clear, feeds = snow per second it shovels over to the snowmen next to it.
  var MEN = {
    thrower: { name: 'Thrower', cost: 20, max: 40, range: 2.5, rate: 0.62, use: 0.8, dmg: 4.6 },
    bucket: { name: 'Big Bertha', cost: 35, max: 60, range: 2.9, rate: 1.7, use: 2.6, dmg: 10, splash: 1.05 },
    breezy: { name: 'Breezy', cost: 30, max: 45, range: 1.9, rate: 0, use: 0.5, slow: 0.45, dmg: 1.6 },
    triplet: { name: 'Triplet', cost: 35, max: 55, range: 2.4, rate: 0.95, use: 0.65, dmg: 3.7, many: 3 },
    longshot: { name: 'Longshot', cost: 40, max: 55, range: 4.4, rate: 2.1, use: 2.6, dmg: 15, far: true },
    wally: { name: 'Wally', cost: 30, max: 100, range: 0, tough: 0.5 },
    cloudia: { name: 'Cloudia', cost: 45, max: 55, range: 0, gift: 10 },
    scoop: { name: 'Scoop', cost: 30, max: 70, range: 1.5, feeds: 3, extra: 1.4 }
  };
  // hp = heat to take away, sp = squares per second, heat = how fast it melts a snowman next to it
  var HOT = {
    candle: { hp: 16, sp: 0.85, heat: 0.7, pay: 5, hurt: 1 },
    chili: { hp: 11, sp: 1.65, heat: 0.6, pay: 4, hurt: 1 },
    toaster: { hp: 42, sp: 0.62, heat: 1, pay: 9, hurt: 1 },
    toast: { hp: 8, sp: 1.9, heat: 0.3, pay: 1, hurt: 1, hops: 1 },
    dryer: { hp: 34, sp: 0.75, heat: 2.2, pay: 9, hurt: 1, reach: 2.4 },
    kettle: { hp: 105, sp: 0.5, heat: 2.4, pay: 18, hurt: 2 },
    dragon: { hp: 420, sp: 0.36, heat: 4, pay: 70, hurt: 5 }
  };
  var WEATHER = { calm: { fall: 2.1 }, sun: { fall: 0.9, melt: 0.2 }, storm: { fall: 4.4, slow: 0.8 } };

  function key(x, y) { return x + ',' + y; }
  var ON_WAY = {};
  for (var s = 0; s < WAY.length; s += 0.25) { var q = WAY.at(s); if (q.y < ROWS) ON_WAY[key(Math.floor(q.x), Math.floor(q.y))] = true; }

  // What comes in wave n (from 1). The first waves teach one thing each, then it mixes and grows.
  function wave(n, rnd) {
    var list = [], add = function (kind, count, gap) { for (var i = 0; i < count; i++) list.push([kind, gap]); };
    if (n % 10 === 0) { add('candle', 6, 0.7); add('dragon', Math.ceil(n / 20), 4); add('chili', n / 2, 0.5); }
    else if (n === 1) add('candle', 6, 1.5);
    else if (n === 2) add('candle', 10, 1.1);
    else if (n === 3) { add('chili', 8, 0.8); add('candle', 5, 1); }
    else if (n === 4) { add('candle', 6, 0.8); add('toaster', 3, 2); }
    else if (n === 6) { add('dryer', 3, 2.4); add('candle', 10, 0.7); }
    else if (n === 8) { add('kettle', 2, 4); add('chili', 12, 0.5); }
    else {
      var kinds = ['candle', 'chili', 'toaster'].concat(n > 6 ? ['dryer'] : [], n > 8 ? ['kettle'] : []), budget = 60 + n * 30;
      while (budget > 0) { var k = kinds[Math.floor(rnd() * kinds.length)], c = Math.max(1, Math.round(Math.min(budget, 90 + n * 5) / (HOT[k].hp + 6))); add(k, c, { candle: 0.75, chili: 0.45, toaster: 1.4, dryer: 1.5, kettle: 2.6 }[k]); budget -= c * (HOT[k].hp + 6); }
    }
    return list;
  }
  function weather(n) { return n < 5 ? 'calm' : n % 5 === 0 ? 'storm' : n % 5 === 2 ? 'sun' : 'calm'; }
  function power(n) { return n < 6 ? 1 : Math.pow(1.105, n - 5); }

  function newRun(opts) {
    opts = opts || {};
    return { snow: START_SNOW, lives: LIVES, wave: 0, score: 0, cooled: 0, t: 0, men: [], foes: [], balls: [], queue: [], gap: 0, calm: 12, sky: 'calm', over: false, events: [], ids: 0, rnd: opts.rnd || Math.random, next: wave(1), pour: null };
  }
  function manAt(run, x, y) { return run.men.filter(function (m) { return m.x === x && m.y === y; })[0] || null; }
  function canBuild(run, x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS && KEEP_OUT.indexOf(key(x, y)) < 0 && !manAt(run, x, y); }
  function build(run, kind, x, y) {
    var k = MEN[kind]; if (!canBuild(run, x, y) || run.snow < k.cost) return null;
    run.snow -= k.cost;
    var m = { id: ++run.ids, kind: kind, x: x, y: y, body: k.cost, wait: 0.3, aim: 1, throwing: 0, road: !!ON_WAY[key(x, y)] };
    run.men.push(m); run.events.push({ type: 'build', man: m }); return m;
  }
  function move(run, m, x, y) {
    if (!canBuild(run, x, y) || run.snow < MOVE_COST) return false;
    run.snow -= MOVE_COST; m.x = x; m.y = y; m.wait = 0.5; m.road = !!ON_WAY[key(x, y)];
    run.events.push({ type: 'build', man: m }); return true;
  }
  // Sells a snowman for most of the snow that is left in it
  function worth(m) { return Math.floor(m.body * SELL); }
  function sell(run, m) {
    var i = run.men.indexOf(m), n = worth(m); if (i < 0) return -1;
    run.men.splice(i, 1); run.snow += n; if (run.pour === m) run.pour = null;
    run.events.push({ type: 'sold', man: m, snow: n }); return n;
  }
  // Packs more snow on a snowman, up to `much`. Also brings back one that is only a hat on the ground.
  function pour(run, m, much) {
    var n = Math.min(much, run.snow, MEN[m.kind].max - m.body); if (n <= 0) return 0;
    run.snow -= n; m.body += n; return n;
  }
  function start(run) {        // the next wave, before its time: the seconds left are paid in snow
    if (run.queue.length || run.foes.length || run.over) return false;
    if (run.wave) run.snow += Math.floor(run.calm);
    begin(run); return true;
  }
  function begin(run) {
    run.wave++; run.calm = 0; run.sky = weather(run.wave); run.queue = run.next; run.next = wave(run.wave + 1, run.rnd); run.gap = 0.4;
    run.events.push({ type: 'wave', wave: run.wave, sky: run.sky, boss: run.wave % 10 === 0 });
  }
  function foe(run, kind, at) {
    var h = HOT[kind], p = power(run.wave), f = { id: ++run.ids, kind: kind, s: at || 0, hp: h.hp * p, full: h.hp * p, slow: 0, hit: 0, stop: null, hop: 0, stuck: 0, x: 0, y: 0, dx: 0, dy: -1 };
    place(f); run.foes.push(f); return f;
  }
  function place(f) { var p = WAY.at(f.s); f.x = p.x; f.y = p.y; f.dx = p.dx; f.dy = p.dy; }
  function strength(m) { return 0.55 + 0.45 * Math.min(1, m.body / MEN[m.kind].cost); }
  function reach(m) { return MEN[m.kind].range * (0.8 + 0.2 * Math.min(1.5, m.body / MEN[m.kind].cost)); }

  function step(run, dt) {
    if (run.over) return;
    var sky = WEATHER[run.sky], i, j, m, k, f, h, d;
    run.t += dt; run.snow += sky.fall * dt;
    if (run.pour) pour(run, run.pour, POUR * dt);
    if (!run.queue.length && !run.foes.length) {
      if (run.wave && !run.calm) {
        run.calm = 9; run.sky = 'calm'; var bonus = 20 + Math.min(60, run.wave * 3); run.snow += bonus + gifts(run); run.score += 50 * run.wave;
        run.events.push({ type: 'cleared', wave: run.wave, snow: bonus });
      }
      if (run.wave && (run.calm -= dt) <= 0) begin(run);
    }
    if (run.queue.length && (run.gap -= dt) <= 0) { var q = run.queue.shift(); foe(run, q[0]); run.gap = q[1]; }

    for (i = 0; i < run.men.length; i++) {
      m = run.men[i]; k = MEN[m.kind]; m.throwing = Math.max(0, m.throwing - dt); m.melting = false;
      if (sky.melt) m.body = Math.max(0, m.body - sky.melt * dt);
      if (m.body <= 0) { m.flat = true; if (!m.gone) { m.gone = true; run.events.push({ type: 'melted', man: m }); } continue; }
      m.gone = false; if (m.body >= 4) m.flat = false; m.wait -= dt;   // flat = melted and not yet big enough to block the road again
      if (k.feeds) { feed(run, m, dt); continue; }
      if (!k.dmg) continue;
      var R2 = reach(m), best = null, seen = [], cx = m.x + 0.5, cy = m.y + 0.5; m.busy = false;
      for (j = 0; j < run.foes.length; j++) {
        f = run.foes[j]; if (f.y > ROWS + 0.2) continue;
        d = Math.hypot(f.x - cx, f.y - cy); if (d > R2) continue;
        if (m.kind === 'breezy') { f.slow = 0.25; f.slowBy = k.slow; m.busy = true; harm(run, f, k.dmg * strength(m) * dt, true); }
        else { seen.push(f); if (!best || (k.far ? f.hp > best.hp : f.s > best.s)) best = f; }
      }
      if (m.kind === 'breezy') { if (m.busy) m.body = Math.max(0, m.body - k.use * dt); }
      else if (best && m.wait <= 0) {
        m.wait = k.rate; m.throwing = 0.22; m.aim = best.x < cx ? -1 : 1;
        var at = k.many ? seen.sort(first).slice(0, k.many) : [best];
        for (j = 0; j < at.length && m.body > 0; j++) toss(run, m, at[j]);
        run.events.push({ type: 'throw', man: m });
      }
    }
    for (i = run.foes.length - 1; i >= 0; i--) {
      f = run.foes[i]; h = HOT[f.kind]; f.slow = Math.max(0, f.slow - dt); f.hit = Math.max(0, f.hit - dt); f.hop = Math.max(0, f.hop - dt);
      if (f.hp <= 0) { cooled(run, f); run.foes.splice(i, 1); continue; }
      // melt the snowmen close by; one that stands on the road stops the walker
      f.stop = null;
      for (j = 0; j < run.men.length; j++) {
        m = run.men[j]; if (m.body <= 0) continue;
        d = Math.hypot(m.x + 0.5 - f.x, m.y + 0.5 - f.y);
        if (m.road && !m.flat && !h.hops && d < 0.85 && ahead(f, m)) f.stop = m;
        else if (d > (h.reach || 1.15)) continue;
        if (m.road && h.hops && d < 0.7) f.hop = 0.25;
        // the longer something has been held up, the hotter it gets, so nobody can be held up for ever
        m.body = Math.max(0, m.body - h.heat * (f.stop === m ? 3 * (1 + f.stuck / 10) : 1) * (MEN[m.kind].tough || 1) * dt); m.melting = true; if (!m.body) m.flat = true;
      }
      if (f.stop) f.stuck += dt;
      else { f.s += h.sp * (f.slow > 0 ? 1 - f.slowBy : 1) * (sky.slow || 1) * dt; place(f); }
      if (f.s >= WAY.length) {
        run.lives = Math.max(0, run.lives - h.hurt); run.foes.splice(i, 1);
        run.events.push({ type: 'hurt', foe: f, hurt: h.hurt });
        if (!run.lives) { run.over = true; run.events.push({ type: 'over' }); return; }
      }
    }
    for (i = run.balls.length - 1; i >= 0; i--) {
      var b = run.balls[i]; b.t += dt; if (b.foe.hp > 0) { b.tx = b.foe.x; b.ty = b.foe.y; }
      var u = Math.min(1, b.t / b.len); b.x = b.sx + (b.tx - b.sx) * u; b.y = b.sy + (b.ty - b.sy) * u;
      if (u < 1) continue;
      run.balls.splice(i, 1); run.events.push({ type: 'splat', x: b.tx, y: b.ty, big: b.big });
      if (b.splash) { for (j = 0; j < run.foes.length; j++) { f = run.foes[j]; if (Math.hypot(f.x - b.tx, f.y - b.ty) < b.splash) harm(run, f, b.dmg); } }
      else harm(run, b.foe, b.dmg);
    }
  }
  function first(a, b) { return b.s - a.s; }
  function toss(run, m, f) {
    var k = MEN[m.kind], cx = m.x + 0.5, cy = m.y + 0.5, use = Math.min(k.use, m.body), d = Math.hypot(f.x - cx, f.y - cy); m.body -= use;
    run.balls.push({ x: cx, y: cy, sx: cx, sy: cy, foe: f, tx: f.x, ty: f.y, t: 0, len: 0.16 + d * 0.09, dmg: k.dmg * strength(m) * use / k.use, splash: k.splash || 0, big: !!k.splash });
  }
  // Cloudia's snow, paid out when a wave is cleared
  function gifts(run) {
    var sum = 0; run.men.forEach(function (m) { var n = MEN[m.kind].gift; if (!n || m.body <= 0) return; n = Math.round(n * strength(m)); sum += n; run.events.push({ type: 'gift', man: m, snow: n }); });
    return sum;
  }
  // Scoop fills up the neediest snowman next to it, from its own body. Well packed snow lasts longer (extra).
  // Never another Scoop: two of them would make snow out of nothing.
  function feed(run, m, dt) {
    var k = MEN[m.kind], to = null, low = 1; m.busy = false;
    run.men.forEach(function (n) {
      var full = n.body / MEN[n.kind].cost; if (MEN[n.kind].feeds || full >= low || Math.hypot(n.x - m.x, n.y - m.y) > k.range) return;
      low = full; to = n;
    });
    if (!to) return;
    var n = Math.min(k.feeds * dt, m.body); m.body -= n; to.body = Math.min(MEN[to.kind].max, to.body + n * k.extra); m.busy = true;
    if (m.wait <= 0) { m.wait = 0.6; m.throwing = 0.22; m.aim = to.x < m.x ? -1 : 1; run.events.push({ type: 'feed', man: m, to: to }); }
  }
  function ahead(f, m) { return (m.x + 0.5 - f.x) * f.dx + (m.y + 0.5 - f.y) * f.dy > 0.1; }
  function harm(run, f, dmg, soft) { f.hp -= dmg; if (!soft) f.hit = 0.12; }
  function cooled(run, f) {
    var h = HOT[f.kind]; run.snow += h.pay; run.cooled++;
    var pts = Math.round(h.hp * (1 + run.wave * 0.1)); run.score += pts;
    run.events.push({ type: 'cooled', foe: f, snow: h.pay, points: pts });
    if (f.kind === 'toaster') { foe(run, 'toast', f.s); foe(run, 'toast', Math.max(0, f.s - 0.5)); }
  }

  // A simple player for the title and the tests: fills up tired snowmen, builds near the road's bends.
  var SPOTS = [[2, 7], [5, 7], [2, 6], [5, 6], [2, 4], [2, 3], [3, 3], [4, 3], [5, 4], [3, 7], [4, 6], [3, 4], [6, 3], [7, 7], [0, 4], [3, 6], [4, 7], [4, 4], [0, 7], [7, 4]];
  var TEAM = ['thrower', 'thrower', 'breezy', 'triplet', 'bucket', 'cloudia', 'longshot', 'breezy', 'scoop', 'bucket'];
  function bot(run, team) {
    var low = run.men.filter(function (m) { return m.body < MEN[m.kind].cost * 0.45; }).sort(function (a, b) { return a.body - b.body; })[0];
    if (low && run.snow > 5) { pour(run, low, 12); return; }
    var n = run.men.length, all = Array.isArray(team) ? team : TEAM, kind = all[n % all.length];
    if (n < SPOTS.length && run.snow > MEN[kind].cost + Math.min(80, n * 9)) build(run, kind, SPOTS[n][0], SPOTS[n][1]);
    if (run.snow > 150) run.men.forEach(function (m) { if (run.snow > 90) pour(run, m, 6); });
  }
  var api = { COLS: COLS, ROWS: ROWS, LIVES: LIVES, MEN: MEN, HOT: HOT, WAY: WAY, ON_WAY: ON_WAY, KEEP_OUT: KEEP_OUT, TAP: TAP, MOVE_COST: MOVE_COST, wave: wave, weather: weather, newRun: newRun, step: step, build: build, move: move, worth: worth, sell: sell, pour: pour, start: start, manAt: manAt, canBuild: canBuild, reach: reach, foe: foe, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
