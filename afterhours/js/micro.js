/* After Hours: the tiny games, without any drawing (also run by tests/ and tools/bot.js).
 *
 * Each one is a few seconds of one of the arcade's own games, on a screen of 360 x 520. Everything counts in the tiny
 * game's own seconds: when the night speeds up, the clock runs faster and the rules stay as they are.
 *
 *   M(id, { game, verb, how, T, safe, init(s), step(s, dt, p), bot(s) })
 *     game   the arcade game it comes from       verb   the order, as a text or verb(s)
 *     how    the hand shown to the player: tap, hold, drag, swipe, rub
 *     T      seconds on the fuse, or one number per level       safe   still standing when the fuse is out: won
 *     s      the state: s.r() chance, s.L level 1 to 3, s.t time, s.done 'win' or 'lose', s.nice an extra good one, s.ev sounds
 *     p      the finger: x, y, down, hit (this very moment), up, swipe ('L', 'R', 'U', 'D', once per stroke), flick ({ x, y }, once per stroke)
 *     bot    where a player who knows what to do has the finger: { x, y, down }
 * paint.js draws them under the same id. A new tiny game: one M() here and one picture there. */
(function (root) {
  'use strict';
  var SHAPES = typeof module === 'object' && module.exports ? require('../../shared/shapes.js') : root.Shapes;
  var W = 360, H = 520, LIST = [], BOSSES = [], BY = {};
  function M(id, o) { o.id = id; LIST.push(o); BY[id] = o; }
  function B(id, o) { o.id = id; o.boss = true; BOSSES.push(o); BY[id] = o; }

  // ---------- small tools ----------
  function rng(seed) { var a = seed >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function between(s, a, b) { return a + (b - a) * s.r(); }
  function whole(s, a, b) { return Math.floor(between(s, a, b + 1)); }
  function pick(s, l) { return l[Math.floor(s.r() * l.length)]; }
  function mix(s, l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(s.r() * (i + 1)), q = l[i]; l[i] = l[j]; l[j] = q; } return l; }
  function range(n) { var l = []; for (var i = 0; i < n; i++) l.push(i); return l; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function lv(s, a, b, c) { return s.L === 1 ? a : s.L === 2 ? b : c; }
  function win(s, nice) { if (!s.done) { s.done = 'win'; s.nice = !!nice; s.at = s.t; } }
  function lose(s) { if (!s.done) { s.done = 'lose'; s.at = s.t; } }
  function say(s, name, pitch) { s.ev.push([name, pitch || 1]); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function go(o, x, y, max) { var d = Math.hypot(x - o.x, y - o.y); if (d <= max) { o.x = x; o.y = y; } else { o.x += (x - o.x) * max / d; o.y += (y - o.y) * max / d; } }
  // n places in rows, a little out of line
  function places(s, n, cols, x0, y0, x1, y1, off) {
    var rows = Math.ceil(n / cols), l = [];
    for (var i = 0; i < cols * rows; i++) l.push({ x: x0 + (x1 - x0) * ((i % cols) + 0.5) / cols + between(s, -off, off), y: y0 + (y1 - y0) * (Math.floor(i / cols) + 0.5) / rows + between(s, -off, off) });
    return mix(s, l).slice(0, n);
  }
  function near(list, p, r) { var best = null, d = r; list.forEach(function (o) { var q = dist(o, p); if (q < d) { d = q; best = o; } }); return best; }
  // tap one of several things: o.ok says which are right
  function choose(s, list, p, r) {
    if (s.done || !p.hit) return; var o = near(list, p, r); if (!o) return;
    s.chosen = o; if (o.ok) win(s, s.t < 1.6); else lose(s);
  }
  function tapOk(list) { return function (s) { var o = (typeof list === 'string' ? s[list] : list(s)).filter(function (q) { return q.ok; })[0]; return { x: o.x, y: o.y, down: true }; }; }
  var REST = { x: 180, y: 400, down: false };
  function pulse(s, x, y) { return { x: x, y: y, down: Math.floor(s.t * 9) % 2 === 0 }; }

  // ---------- one touch at the right moment ----------
  M('sloth', { game: 'Sloth in a Hurry', verb: 'Let go!', how: 'tap', T: 5.5,
    init: function (s) { s.w = lv(s, 2.4, 2.9, 3.4); s.ph = between(s, 3, 4.6); s.a = Math.sin(s.ph); s.fly = 0; },
    step: function (s, dt, p) {
      if (s.done) { s.fly += dt; return; }
      s.a = Math.sin(s.ph + s.t * s.w); s.out = Math.cos(s.ph + s.t * s.w) > 0;
      if (p.hit) { say(s, 'swish'); if (s.a > 0.45) win(s, s.out && s.a > 0.6 && s.a < 0.93); else lose(s); }
    },
    bot: function (s) { return { x: 180, y: 400, down: s.t > 0.3 && s.out && s.a > 0.62 }; } });

  M('tower', { game: 'Cat Tower', verb: 'Stack!', how: 'tap', T: 6,
    init: function (s) { s.w = lv(s, 1.9, 2.3, 2.7); s.ph = between(s, 0, 6); s.need = lv(s, 1, 2, 2); s.wide = lv(s, 40, 36, 32); s.pile = [{ x: between(s, 130, 230) }]; s.drop = null; s.x = 180; },
    step: function (s, dt, p) {
      s.x = 180 + Math.sin(s.ph + s.t * s.w) * 128;
      if (s.drop) {
        s.drop.t += dt / 0.3; if (s.drop.t < 1) return; var top = s.pile[s.pile.length - 1], off = s.drop.x - top.x; 
        if (Math.abs(off) < s.wide) { s.pile.push({ x: s.drop.x, t: s.t }); s.close = (s.close || 0) + (Math.abs(off) < 12 ? 1 : 0); say(s, 'thud'); s.drop = null; if (s.pile.length > s.need) win(s, s.close === s.need); }
        else if (!s.done) { s.off = off; lose(s); }
      } else if (p.hit && !s.done) { s.drop = { x: s.x, t: 0 }; say(s, 'swish'); }
    },
    bot: function (s) { var x = s.x, top = s.pile[s.pile.length - 1]; return { x: 180, y: 400, down: !s.drop && Math.abs(x - top.x) < 16 }; } });

  M('pinball', { game: 'Hedgehog Pinball', verb: 'Flip!', how: 'tap', T: 5,
    init: function (s) { s.from = between(s, 0.9, 1.9); s.roll = lv(s, 0.75, 0.62, 0.52); s.u = -1; s.kind = whole(s, 0, 7); s.flip = 0; },
    step: function (s, dt, p) {
      s.flip = Math.max(0, s.flip - dt); s.u = (s.t - s.from) / s.roll; if (s.done) return;
      if (p.hit && !s.flip) { s.flip = 0.45; say(s, 'flip'); if (s.u > 0.12 && s.u < 1) { s.hit = s.u; win(s, s.u > 0.4 && s.u < 0.8); } }
      if (s.u >= 1.05) lose(s);
    },
    bot: function (s) { return { x: 180, y: 400, down: s.u > 0.35 }; } });

  M('flapjack', { game: 'Flapjack Weather', verb: 'Flip when golden!', how: 'tap', T: 5.5,
    init: function (s) { var n = s.L === 3 ? 2 : 1; s.pans = range(n).map(function (i) { return { x: n === 1 ? 180 : 100 + i * 160, y: 330, d: between(s, -0.15, 0.1) - i * 0.22, v: lv(s, 0.29, 0.34, 0.32), up: 0 }; }); if (n === 2 && s.r() < 0.5) { s.pans[0].x = 260; s.pans[1].x = 100; } },
    step: function (s, dt, p) {
      s.pans.forEach(function (o) { if (o.ok) o.up += dt; else if (!s.done) { o.d += o.v * dt; if (o.d > 0.98) { o.burnt = true; lose(s); } } });
      if (!p.hit || s.done) return; var o = near(s.pans.filter(function (q) { return !q.ok; }), p, s.pans.length === 1 ? 400 : 110); if (!o) return;
      if (o.d < 0.56) { o.raw = true; lose(s); return; }
      o.ok = true; say(s, 'flip'); s.fine = (s.fine || 0) + (o.d < 0.82 ? 1 : 0); if (s.pans.every(function (q) { return q.ok; })) win(s, s.fine === s.pans.length);
    },
    bot: function (s) { var o = s.pans.filter(function (q) { return !q.ok && q.d > 0.62; })[0]; return o ? { x: o.x, y: o.y, down: true } : REST; } });

  M('knight', { game: 'Day for Knight', verb: 'Day or night?', how: 'tap', T: 6.5,
    init: function (s) {
      s.v = lv(s, 200, 215, 230); s.len = lv(s, 260, 235, 215); s.night = 0; s.x = 0; s.y = 0; s.off = 0; var n = lv(s, 3, 4, 5), x = 210, k = s.r() < 0.5 ? 0 : 1; s.land = [{ x: -200, to: 290, k: 2 }];
      for (var i = 0; i < n; i++) { s.land.push({ x: x, to: x + s.len + 80, k: k }); x += s.len; k = i && s.r() < 0.25 && s.land[i].k !== k ? k : 1 - k; }
      s.end = x; s.land.push({ x: x, to: x + 900, k: 2 });
    },
    step: function (s, dt, p) {
      if (p.hit && s.done !== 'lose') { s.night = 1 - s.night; say(s, 'switch', s.night ? 0.8 : 1.2); }
      if (s.done === 'lose') { s.y += dt * 420; return; }
      s.x += s.v * dt; var on = s.land.some(function (l) { return s.x >= l.x && s.x <= l.to && (l.k === 2 || l.k === s.night); });
      s.off = on ? 0 : s.off + dt; if (s.off > 0.14) lose(s); if (s.x > s.end + 20) win(s, true);
    },
    bot: function (s) {
      var a = s.x + s.v * 0.08, l = s.land.filter(function (q) { return a >= q.x && a <= q.to; }), last = l[l.length - 1]; if (!last) return REST;
      return { x: 180, y: 400, down: last.k !== 2 && last.k !== s.night };
    } });

  M('basket', { game: 'All in One Basket', verb: 'Cross the road!', how: 'tap', T: [6, 6.8, 7.4],
    init: function (s) {
      var plan = lv(s, 'ccc', 'ccvcc', 'ccvccc'); s.n = plan.length; s.row = 0; s.hop = 0; s.gap = lv(s, 62, 62, 55); s.lanes = range(s.n).map(function (i) {
        if (plan[i] === 'v') return { d: 1, v: 0, cars: [], verge: true };
        var v = between(s, 115, 155) * lv(s, 1, 1.05, 1.15), cars = s.L === 1 ? 1 : i % 2 ? 2 : 1, x = between(s, 0, 540);
        return { d: s.r() < 0.5 ? -1 : 1, v: v, look: whole(s, 0, 3), name: whole(s, 0, 2), cars: range(cars).map(function (k) { return x + k * 270; }) };
      });
    },
    at: function (s, i, t) { var l = s.lanes[i]; return l.cars.map(function (x) { var q = ((x + l.v * t) % 540 + 540) % 540 - 90; return l.d > 0 ? q : 360 - q; }); },
    step: function (s, dt, p) {
      s.hop = Math.max(0, s.hop - dt / 0.15); if (s.done) return;
      if (p.hit && s.hop < 0.35) { s.row++; s.hop = 1; say(s, 'hop', 1 + s.row * 0.06); }
      var i = s.hop > 0.55 ? s.row - 2 : s.row - 1;
      if (i >= 0 && i < s.n && this.at(s, i, s.t).some(function (x) { return Math.abs(x - 180) < 49; })) { s.splat = i; lose(s); }
      if (s.row > s.n) win(s, s.t < 3.4);
    },
    bot: function (s) {      // looks ahead: is there a way through from here?
      var me = this; if (s.hop >= 0.3) return REST; function free(i, a, b) { if (i < 0 || i >= s.n || s.lanes[i].verge) return true; for (var q = a; q <= b; q += 0.05) if (me.at(s, i, q).some(function (x) { return Math.abs(x - 180) < 54; })) return false; return true; }
      function way(row, t, deep) { if (row > s.n - 0 || deep > 60 || t > s.T + 1) return row > s.n - 0; if (free(row, t + 0.04, t + 0.16) && way(row + 1, t + 0.16, deep + 1)) return true; return free(row - 1, t, t + 0.1) && way(row, t + 0.1, deep + 1); }
      return { x: 180, y: 400, down: s.row > s.n - 1 || free(s.row, s.t + 0.02, s.t + 0.2) && way(s.row + 1, s.t + 0.16, 0) };
    } });

  M('ice', { game: 'Ice to Meet You', verb: 'Smash the ice!', how: 'tap', T: 4.6,
    init: function (s) { s.need = lv(s, 6, 8, 9); s.hits = 0; s.kind = pick(s, ['chick', 'fox', 'hare', 'seal']); s.shake = 0; },
    step: function (s, dt, p) { s.shake = Math.max(0, s.shake - dt * 5); if (p.hit && !s.done) { s.hits++; s.shake = 1; say(s, 'crack', 1 + s.hits * 0.05); if (s.hits >= s.need) win(s, s.t < 2.6); } },
    bot: function (s) { return pulse(s, 180, 280); } });

  // ---------- press and hold ----------
  M('moose', { game: 'Air Moose', verb: 'Hold to spin!', how: 'hold', T: 4.8,
    init: function (s) { s.need = between(s, 3.4, 5.6); s.a = 0; s.spin = lv(s, 3, 3.4, 3.9); s.fall = 3; s.room = lv(s, 0.55, 0.47, 0.4); },
    step: function (s, dt, p) {
      if (s.done) return; if (p.down) s.a += s.spin * dt; s.h = Math.max(0, 1 - s.t / s.fall);
      if (s.t >= s.fall) { var off = Math.abs(((s.a - s.need + Math.PI * 3) % (Math.PI * 2)) - Math.PI); say(s, 'thud'); if (off < s.room) win(s, off < 0.2); else lose(s); }
    },
    bot: function (s) { return { x: 180, y: 400, down: s.a < s.need - 0.05 }; } });

  M('drawbridge', { game: 'Drawbridge Rush', verb: 'Hold to open!', how: 'hold', T: [5.6, 6.4, 6.6],
    init: function (s) {
      s.open = 0; s.v = lv(s, 165, 180, 200); s.go = []; var t = between(s, 1.5, 1.9), gap = lv(s, 1.95, 1.75, 1.55), kinds = s.L === 1 ? ['ship', 'car'] : s.r() < 0.5 ? ['car', 'ship', 'car'] : ['ship', 'car', 'ship'];
      kinds.forEach(function (k, i) { s.go.push({ k: k, t: t + i * gap }); });      // t: in the middle of the bridge
    },
    at: function (s, o) { return 180 + (s.t - o.t) * s.v; },
    step: function (s, dt, p) {
      var me = this; if (s.done === 'lose') return; s.open = clamp(s.open + (p.down ? 2.6 : -2.8) * dt, 0, 1);
      s.go.forEach(function (o) { var x = me.at(s, o); if (Math.abs(x - 180) < (o.k === 'car' ? 62 : 46) && (o.k === 'ship' ? s.open < 0.75 : s.open > 0.2)) { o.crash = true; lose(s); } });
      if (me.at(s, s.go[s.go.length - 1]) > 262) win(s, true);
    },
    bot: function (s) { var me = this, n = s.go.filter(function (o) { return me.at(s, o) < 236; })[0]; return { x: 180, y: 400, down: !!n && n.k === 'ship' }; } });

  M('soup', { game: 'Soup Delivery GP', verb: 'Keep it level!', how: 'sides', T: 5, safe: true,
    init: function (s) { s.a = (s.r() < 0.5 ? -1 : 1) * 0.13; s.v = 0; s.k = lv(s, 3, 3.8, 4.6); s.wind = between(s, 0, 6); },
    step: function (s, dt, p) {
      if (s.done === 'win') { s.a *= 0.9; return; } if (s.done) { s.a += s.v * dt; return; }
      s.push = p.down ? (p.x < 180 ? -1 : 1) : 0; s.v += (s.k * s.a + s.push * 3.6 + Math.sin(s.t * 2.1 + s.wind) * 0.35 - s.v * 0.7) * dt; s.a += s.v * dt; s.most = Math.max(s.most || 0, Math.abs(s.a)); if (Math.abs(s.a) > 0.72) lose(s);
    },
    end: function (s) { s.nice = s.most < 0.3; },
    bot: function (s) { var q = s.a + s.v * 0.5; return { x: q > 0 ? 80 : 280, y: 420, down: Math.abs(q) > 0.05 }; } });

  // ---------- pull and drag ----------
  M('putt', { game: 'Putt It There', verb: 'Pull and putt!', how: 'pull', T: 6,
    init: function (s) { s.hx = between(s, 90, 270); s.hole = { x: s.hx, y: between(s, 120, 180) }; s.wide = lv(s, 27, 24, 23); s.ball = { x: 180, y: 410 }; s.v = null; s.tries = 0; s.w = s.L === 3 ? 1.3 : 0; s.aim = null; },
    step: function (s, dt, p) {
      if (s.w && !s.done) s.hole.x = s.hx + Math.sin(s.t * s.w) * 40; if (s.done) return; var b = s.ball;
      if (!s.v) {
        s.aim = p.down && p.len > 14 ? { x: p.dy < -14 && Math.abs(p.dy) > Math.abs(p.dx) * 0.4 ? p.dx : -p.dx, y: -Math.abs(p.dy) } : null;
        if (p.up && p.len > 22 && Math.abs(p.dy) > 8) { var sg = p.dy < 0 ? 1 : -1, l = Math.hypot(p.dx, p.dy); s.v = { x: p.dx * sg / l * 760, y: -Math.abs(p.dy) / l * 760, t: 0 }; s.aim = null; say(s, 'putt'); }
        return;
      }
      s.v.t += dt; for (var i = 0; i < 4; i++) { b.x += s.v.x * dt / 4; b.y += s.v.y * dt / 4; if (b.x < 34 || b.x > 326) { b.x = clamp(b.x, 34, 326); s.v.x *= -0.8; } if (b.y < 74) { b.y = 74; s.v.y *= -0.5; } if (dist(b, s.hole) < s.wide) { b.x = s.hole.x; b.y = s.hole.y; win(s, !s.tries); return; } }
      s.v.x *= 1 - dt * 0.6; s.v.y *= 1 - dt * 0.6; if (s.v.t > 0.75) { s.v = null; s.tries++; b.x = 180; b.y = 410; }
    },
    bot: function (s) {
      if (s.v) { s.bt = null; return REST; } if (s.bt == null) s.bt = s.t; var t = s.t - s.bt, hx = s.w ? s.hx + Math.sin((s.t + 0.42 + Math.max(0, 0.55 - t)) * s.w) * 40 : s.hole.x, dx = hx - 180, dy = s.hole.y - 410, l = Math.hypot(dx, dy), k = clamp((t - 0.15) / 0.3, 0, 1) * 70;
      return { x: 180 - dx / l * k, y: 400 - dy / l * k, down: t > 0.1 && t < 0.55 };
    } });

  M('paws', { game: 'Faux Paws', verb: 'Trace it!', how: 'drag', T: [6.5, 6.5, 7],
    init: function (s) {
      var o = pick(s, SHAPES.filter(function (q) { return q.tier === lv(s, 1, s.r() < 0.5 ? 1 : 2, 2); })), l = 0, i, n = 28, want, all = [0]; s.shape = o; s.dots = []; s.line = [];
      for (i = 1; i < o.pts.length; i++) { l += Math.hypot(o.pts[i][0] - o.pts[i - 1][0], o.pts[i][1] - o.pts[i - 1][1]); all.push(l); }
      for (var k = 0; k < n; k++) { want = l * k / n; i = 1; while (all[i] < want) i++; s.dots.push({ x: 35 + o.pts[i][0] * 2.9, y: 118 + o.pts[i][1] * 2.9, on: false }); }
      s.got = 0;
    },
    step: function (s, dt, p) {
      if (s.done || !p.down) { s.last = null; return; } var a = s.last || p, i, q; s.last = { x: p.x, y: p.y }; if (s.line.length < 900) s.line.push([p.x, p.y, !!p.hit]);
      for (i = 0; i <= 4; i++) { q = { x: a.x + (p.x - a.x) * i / 4, y: a.y + (p.y - a.y) * i / 4 }; s.dots.forEach(function (d) { if (!d.on && dist(d, q) < 25) { d.on = true; s.got++; if (s.got % 3 === 0) say(s, 'tick', 1 + s.got * 0.03); } }); }
      if (s.got >= s.dots.length - 2) win(s, s.got === s.dots.length || s.t < 3.6);
    },
    bot: function (s) { var i = 0; while (i < s.dots.length && s.dots[i].on) i++; var d = s.dots[Math.min(i, s.dots.length - 1)]; return { x: d.x, y: d.y, down: true }; } });

  M('line', { game: 'Draw the Line', verb: 'Draw a road!', how: 'draw', T: 5.5,
    init: function (s) {
      s.a = { x: 84, y: between(s, 230, 350) }; s.b = { x: 276, y: between(s, 230, 350) }; s.line = []; s.car = 0; s.rocks = [];
      if (s.L > 1) { var my = (s.a.y + s.b.y) / 2; s.rocks.push({ x: s.L === 2 ? 180 : 145, y: my + between(s, -14, 14), r: 30 }); if (s.L === 3) s.rocks.push({ x: 225, y: s.rocks[0].y + (s.r() < 0.5 ? -62 : 62), r: 27 }); }
    },
    step: function (s, dt, p) {
      if (s.done === 'win') { s.car = Math.min(1, s.car + dt * 1.5); return; } if (s.done) return;
      if (!p.down) { s.line = []; s.on = false; return; }
      if (p.hit) { s.on = p.x < 128 && Math.abs(p.y - s.a.y) < 62; s.line = s.on ? [[s.a.x, s.a.y]] : []; }
      if (!s.on) return; var a = s.line[s.line.length - 1], i, x, y;
      for (i = 1; i <= 5; i++) { x = a[0] + (p.x - a[0]) * i / 5; y = a[1] + (p.y - a[1]) * i / 5; if (s.rocks.some(function (r) { return Math.hypot(x - r.x, y - r.y) < r.r; })) { s.on = false; s.bump = s.t; s.line = []; say(s, 'no'); return; } }
      if (Math.hypot(p.x - a[0], p.y - a[1]) > 5) s.line.push([p.x, p.y]);
      if (p.x > 262 && Math.abs(p.y - s.b.y) < 62) { s.line.push([s.b.x, s.b.y]); win(s, s.t < 2); say(s, 'car'); }
    },
    bot: function (s) {
      var way = [[88, s.a.y]], k = s.bk || 0; if (s.rocks[0]) { var o = s.rocks[1], up = o ? (o.y > s.rocks[0].y ? -1 : 1) : -1; way.push([90, s.rocks[0].y + up * 62], [s.rocks[0].x, s.rocks[0].y + up * 62]); if (o) way.push([245, s.rocks[0].y + up * 55]); else way.push([240, s.rocks[0].y + up * 58]); } way.push([284, s.b.y]);
      if (!s.on) { s.bk = 0; if (s.t > 0.1 && !s.bw) { s.bw = 1; } return { x: 88, y: s.a.y, down: s.t > 0.55 && Math.floor(s.t * 8) % 4 !== 0 }; }
      if (k < way.length - 1 && Math.hypot(s.px - way[k][0], s.py - way[k][1]) < 6) k = s.bk = k + 1; return { x: way[k][0], y: way[k][1], down: true };
    } });

  M('bang', { game: 'Little Big Bang', verb: 'Drag the twins together!', how: 'drag', T: [6, 6.5, 7.5],
    init: function (s) { var k = lv(s, [1, 1, 2], [1, 1, 2, 3], [0, 0, 1, 2, 3]), at = places(s, k.length, 2, 40, 90, 320, 470, 12); s.list = k.map(function (q, i) { return { k: q, x: at[i].x, y: at[i].y, r: 27 + q * 5, vx: s.L === 3 ? between(s, -26, 26) : 0, vy: s.L === 3 ? between(s, -26, 26) : 0 }; }); s.held = null; },
    step: function (s, dt, p) {
      s.list.forEach(function (o) { if (o === s.held) return; o.x += o.vx * dt; o.y += o.vy * dt; if (o.x < 50 || o.x > 310) o.vx *= -1; if (o.y < 100 || o.y > 470) o.vy *= -1; o.x = clamp(o.x, 48, 312); o.y = clamp(o.y, 98, 472); o.pop = Math.max(0, (o.pop || 0) - dt * 3); });
      if (s.done) return; if (p.hit) { s.held = near(s.list, p, 70); if (s.held) say(s, 'tick'); } if (!p.down) s.held = null; if (!s.held) return;
      s.held.x = clamp(p.x, 30, 330); s.held.y = clamp(p.y, 60, 490); var h = s.held, o = s.list.filter(function (q) { return q !== h && q.k === h.k && dist(q, h) < q.r + h.r - 4; })[0]; if (!o) return;
      s.list = s.list.filter(function (q) { return q !== h; }); o.k++; o.r = 27 + o.k * 5; o.pop = 1; s.held = null; say(s, 'merge', 0.8 + o.k * 0.12); if (s.list.length === 1) win(s, s.t < 3.4);
    },
    bot: function (s) {
      var a = null, b = null; if (s.list.length < 2) return REST; if (s.held) { a = s.held; b = s.list.filter(function (q) { return q !== a && q.k === a.k; })[0]; return b ? { x: b.x, y: b.y, down: true } : REST; }
      s.list.forEach(function (q) { s.list.forEach(function (o) { if (!a && o !== q && o.k === q.k) a = q; }); }); return a ? { x: a.x, y: a.y, down: dist({ x: s.px, y: s.py }, a) < 14 } : REST;
    } });

  M('knock', { game: 'Knock It Off!', verb: 'Knock it off!', how: 'drag', T: [5, 5.5, 6],
    init: function (s) { s.box = [44, 170, 316, 420]; var k = mix(s, ['mug', 'yarn', 'jar', 'plant', 'cookie', 'fish']); s.list = places(s, lv(s, 2, 3, 4), 2, 70, 195, 290, 395, 14).map(function (o, i) { return { x: o.x, y: o.y, vx: 0, vy: 0, r: 27, k: k[i], off: 0, a: 0 }; }); s.paw = null; },
    step: function (s, dt, p) {
      var was = s.paw; s.paw = p.down ? { x: p.x, y: p.y } : null; var vx = was && s.paw ? (p.x - was.x) / dt : 0, vy = was && s.paw ? (p.y - was.y) / dt : 0;
      s.list.forEach(function (o) {
        if (o.off) { o.off += dt; o.x += o.vx * dt * 0.6; o.y += o.vy * dt * 0.6; return; }
        if (s.paw) { for (var i = 1; i <= 4; i++) { var q = was ? { x: was.x + (p.x - was.x) * i / 4, y: was.y + (p.y - was.y) * i / 4 } : p, d = dist(o, q), m = o.r + 26; if (d < m) { var nx = d > 1 ? (o.x - q.x) / d : 0, ny = d > 1 ? (o.y - q.y) / d : -1; o.x += nx * (m - d); o.y += ny * (m - d); if (!o.hot) say(s, 'bonk'); o.hot = 0.3; o.vx = clamp(nx * 120 + vx * 0.55, -520, 520); o.vy = clamp(ny * 120 + vy * 0.55, -520, 520); } } }
        o.hot = Math.max(0, (o.hot || 0) - dt); o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.vx * dt * 0.02; o.vx *= 1 - 2.2 * dt; o.vy *= 1 - 2.2 * dt;
        if (o.x < s.box[0] || o.x > s.box[2] || o.y < s.box[1] || o.y > s.box[3]) { o.off = 0.01; say(s, 'fall'); }
      });
      if (s.list.every(function (o) { return o.off; })) win(s, s.t < 2.6);
    },
    bot: function (s) {
      var o = s.list.filter(function (q) { return !q.off; })[0]; if (!o) return REST; var c = { x: 180, y: 295 }, dx = o.x - c.x, dy = o.y - c.y, l = Math.hypot(dx, dy) || 1; if (Math.abs(dx) * 125 > Math.abs(dy) * 136) { dx = dx < 0 ? -1 : 1; dy = 0; } else { dx = 0; dy = dy < 0 ? -1 : 1; }
      var bx = o.x - dx * 60, by = o.y - dy * 60; if (s.bo !== o) { s.bo = o; s.go = false; } if (!s.go && Math.hypot(s.px - bx, s.py - by) < 14) s.go = true; return s.go ? { x: o.x + dx * 30, y: o.y + dy * 30, down: true } : { x: bx, y: by, down: false };
    } });

  M('nest', { game: 'Nothing But Nest', verb: 'Catch!', how: 'drag', T: [5, 5.6, 6],
    init: function (s) { var x = 180; s.x = 180; s.list = range(lv(s, 2, 3, 4)).map(function (i) { x = clamp(x + (s.r() < 0.5 ? -1 : 1) * between(s, 80, 150), 55, 305); if (Math.abs(x - 180) < 62) x = s.r() < 0.5 ? between(s, 60, 112) : between(s, 248, 300); return { x: x, t: 0.35 + i * lv(s, 1.05, 0.9, 0.8), y: -40, kind: whole(s, 0, 3) }; }); s.fall = lv(s, 1.9, 1.75, 1.6); s.got = 0; },
    step: function (s, dt, p) {
      if (p.down || p.over) { var q = { x: s.x, y: 0 }; go(q, clamp(p.x, 46, 314), 0, dt * 900); s.x = q.x; } if (s.done === 'lose') { s.list.forEach(function (o) { if (o.miss) o.y += dt * 200; }); return; }
      s.list.forEach(function (o) { if (o.in || s.t < o.t) return; var k = (s.t - o.t) / s.fall, was = o.y; o.y = -40 + 460 * k * (0.5 + 0.5 * k); if (was < 408 && o.y >= 408) { if (Math.abs(o.x - s.x) < 56) { o.in = true; s.got++; say(s, 'chirp', 1 + s.got * 0.1); s.fine = (s.fine || 0) + (Math.abs(o.x - s.x) < 20 ? 1 : 0); } else { o.miss = true; lose(s); } } });
      if (s.got === s.list.length) win(s, s.fine === s.list.length);
    },
    bot: function (s) { var o = s.list.filter(function (q) { return !q.in; })[0]; return { x: o ? o.x : 180, y: 440, down: true }; } });

  M('bank', { game: 'Bank Holiday', verb: 'Find the gap!', how: 'drag', T: 5,
    init: function (s) {
      var w = whole(s, 1, 3), i; s.w = w; s.u = 44; s.x0 = 26; s.fill = []; s.gap = whole(s, 0, 7 - w); for (i = 0; i < 7; i++) s.fill.push(i >= s.gap && i < s.gap + w ? 0 : 1);
      if (s.L > 1 && w > 1) { var o = range(7 - w + 2).filter(function (c) { return (c + w - 1 < s.gap || c > s.gap + w) && c + w - 1 <= 7; }); if (o.length) { i = pick(s, o); for (var k = 0; k < w - 1; k++) if (i + k < 7) s.fill[i + k] = 0; } }
      s.c = s.gap > 3 ? 0 : 7 - w; s.y = 0; s.fall = lv(s, 3.4, 3.1, 2.8); s.look = whole(s, 0, 3); s.fast = false;
    },
    fits: function (s) { for (var i = 0; i < s.w; i++) if (s.fill[s.c + i]) return false; return true; },
    step: function (s, dt, p) {
      if (s.done) { if (s.done === 'win') s.y = Math.min(1.35, s.y + dt * 4); return; }
      if (p.down && s.t > 0.05 && (p.len > 4 || p.y > 0)) { var c = clamp(Math.round((p.x - s.x0) / s.u - s.w / 2), 0, 7 - s.w); if (c !== s.c) say(s, 'tick'); s.c = c; } if (p.up && this.fits(s)) s.fast = true;
      if (!this.fits(s)) s.fast = false; s.y += dt / s.fall * (s.fast ? 6 : 1); if (s.y >= 1) { say(s, 'thud'); if (this.fits(s)) win(s, s.t < 2.2); else lose(s); }
    },
    bot: function (s) { var x = s.x0 + (s.gap + s.w / 2) * s.u; return { x: x, y: 300, down: s.c !== s.gap || s.t < 0.7 }; } });

  M('dust', { game: 'Dust Bunny', verb: 'Run!', how: 'drag', T: 4.8, safe: true,
    init: function (s) { s.me = { x: 180, y: 300 }; s.r0 = 19; s.list = range(lv(s, 2, 3, 3)).map(function (i) { var a = i * 2.1 + s.r() * 2, v = lv(s, 105, 115, 135); return { x: [60, 300, 180][i], y: [130, 150, 470][i], a: a, v: v, r: 30 }; }); },
    step: function (s, dt, p) {
      if (s.done) return; if (p.down) go(s.me, clamp(p.x, 34, 326), clamp(p.y, 84, 486), dt * 460);
      s.list.forEach(function (o) {
        var to = Math.atan2(s.me.y - o.y, s.me.x - o.x), d = Math.atan2(Math.sin(to - o.a), Math.cos(to - o.a)); o.a += clamp(d, -1.15 * dt, 1.15 * dt); o.x += Math.cos(o.a) * o.v * dt; o.y += Math.sin(o.a) * o.v * dt;
        if (o.x < 40 || o.x > 320) { o.a = Math.PI - o.a; o.x = clamp(o.x, 40, 320); } if (o.y < 92 || o.y > 480) { o.a = -o.a; o.y = clamp(o.y, 92, 480); } if (dist(o, s.me) < o.r + s.r0 - 7) { say(s, 'suck'); lose(s); }
      });
    },
    bot: function (s) {
      var best = null, top = -1e9; for (var i = 0; i < 17; i++) {
        var a = i * 0.3927, f = i < 16 ? 110 : 0, to = { x: clamp(s.me.x + Math.cos(a) * f, 40, 320), y: clamp(s.me.y + Math.sin(a) * f, 92, 480) }, me = { x: s.me.x, y: s.me.y }, v = 1e9; for (var k = 1; k <= 8; k++) { go(me, to.x, to.y, 460 * 0.06); s.list.forEach(function (o) { v = Math.min(v, dist({ x: o.x + Math.cos(o.a) * o.v * k * 0.06, y: o.y + Math.sin(o.a) * o.v * k * 0.06 }, me)); }); }
        v = Math.min(v, 110) - Math.hypot(to.x - 180, to.y - 285) * 0.12 + (i === s.bk ? 6 : 0); if (v > top) { top = v; best = to; s.bi = i; } } s.bk = s.bi;
      return { x: best.x, y: best.y, down: true };
    } });

  M('fish', { game: 'Fish in a Fish', verb: 'Eat the small ones!', how: 'drag', T: [5.6, 6.2, 6.8],
    init: function (s) {
      s.me = { x: 180, y: 300, f: 1 }; s.eaten = 0; s.need = lv(s, 3, 4, 5); s.list = [];
      places(s, s.need, 3, 30, 110, 330, 480, 14).forEach(function (o) { s.list.push({ x: o.x, y: o.y, small: true, v: between(s, -30, 30), k: pick(s, ['minnow', 'gold']) }); });
      range(lv(s, 1, 1, 2)).forEach(function (i) { var d = s.r() < 0.5 ? 1 : -1; s.list.push({ x: d > 0 ? -50 - i * 40 : 410 + i * 40, y: i ? 420 : 170, v: d * lv(s, 70, 80, 95), k: i ? 'angler' : 'shark' }); });
    },
    step: function (s, dt, p) {
      if (s.done === 'lose') return; var was = s.me.x; if (p.down) go(s.me, clamp(p.x, 30, 330), clamp(p.y, 84, 490), dt * 430); if (Math.abs(s.me.x - was) > 0.4) s.me.f = s.me.x > was ? 1 : -1;
      s.list = s.list.filter(function (o) {
        o.x += o.v * dt; if (o.small) { if (o.x < 34 || o.x > 326) { o.v *= -1; o.x = clamp(o.x, 34, 326); } } else o.y += clamp(s.me.y - o.y, -26, 26) * dt;
        if (o.small && dist(o, s.me) < 40) { s.eaten++; s.gulp = s.t; say(s, 'gulp', 1 + s.eaten * 0.08); return false; }
        if (!o.small && !s.done && Math.abs(o.x - s.me.x) < 56 && Math.abs(o.y - s.me.y) < 34) { say(s, 'chomp'); s.eatenBy = o; lose(s); } return true;
      });
      if (s.eaten >= s.need) win(s, s.t < 3);
    },
    bot: function (s) {
      var big = s.list.filter(function (o) { return !o.small; }), best = null, v = 1e9;
      function safe(to) { var me = { x: s.me.x, y: s.me.y }, v = 9; for (var k = 1; k <= 14; k++) { go(me, to.x, to.y, 430 * 0.05); big.forEach(function (b) { v = Math.min(v, Math.max(Math.abs(b.x + b.v * k * 0.05 - me.x) / 66, Math.abs(b.y + clamp(me.y - b.y, -26, 26) * k * 0.05 - me.y) / 44)); }); } return v; }
      s.list.forEach(function (o) { if (o.small && safe(o) > 1 && dist(o, s.me) < v) { v = dist(o, s.me); best = o; } }); if (best) return { x: best.x, y: best.y, down: true };
      v = -1; for (var i = 0; i < 17; i++) { var q = { x: clamp(s.me.x + (i < 16 ? Math.cos(i * 0.3927) * 130 : 0), 34, 326), y: clamp(s.me.y + (i < 16 ? Math.sin(i * 0.3927) * 130 : 0), 92, 480) }, w = safe(q); if (w > v) { v = w; best = q; } } return { x: best.x, y: best.y, down: true };
    } });

  // ---------- rub ----------
  M('curling', { game: 'Belly Curling', verb: 'Sweep!', how: 'rub', T: 5,
    init: function (s) { s.need = lv(s, 1300, 1700, 2100); s.rub = 0; s.z = 0; s.who = pick(s, ['seal', 'puffin', 'walrus', 'bear']); },
    step: function (s, dt, p) { if (p.down && s.last && !s.done) { s.rub += Math.min(130, dist(p, s.last)); if (Math.floor(s.rub / 160) !== s.q) { s.q = Math.floor(s.rub / 160); say(s, 'sweep'); } } s.last = p.down ? { x: p.x, y: p.y } : null; var to = Math.min(1, s.rub / s.need); s.z += (to - s.z) * Math.min(1, dt * 7); if (to >= 1) win(s, s.t < 2.8); },
    bot: function (s) { return { x: Math.floor(s.t * 5) % 2 ? 80 : 280, y: 330, down: true }; } });

  M('fossil', { game: 'Fossil Hunt', verb: 'Dig it out!', how: 'rub', T: [5.5, 5.8, 6.2],
    init: function (s) { s.n = 9; s.x0 = 45; s.y0 = 140; s.c = 30; s.dirt = range(81).map(function () { return 1; }); s.left = 81; s.brush = lv(s, 44, 38, 34); s.kind = whole(s, 0, 2); s.turn = between(s, -0.4, 0.4); s.marks = []; },
    step: function (s, dt, p) {
      if (s.done || !p.down) { s.last = null; return; } var a = s.last || p, i; s.last = { x: p.x, y: p.y };
      for (i = 0; i <= 5; i++) { var x = a.x + (p.x - a.x) * i / 5, y = a.y + (p.y - a.y) * i / 5; if (i === 5 || i === 2) s.marks.push([x, y]); s.dirt.forEach(function (d, k) { if (d && Math.hypot(s.x0 + (k % 9 + 0.5) * 30 - x, s.y0 + (Math.floor(k / 9) + 0.5) * 30 - y) < s.brush) { s.dirt[k] = 0; s.left--; if (s.left % 8 === 0) say(s, 'sweep'); } }); }
      if (s.left <= 81 * 0.2) win(s, s.t < 3);
    },
    bot: function (s) { var w = [[60, 165], [300, 165], [300, 225], [60, 225], [60, 285], [300, 285], [300, 345], [60, 345], [60, 395], [300, 395]], k = s.bk || 0; if (Math.hypot(s.px - w[k][0], s.py - w[k][1]) < 12 && k < 9) k = s.bk = k + 1; return { x: w[k][0], y: w[k][1], down: true }; } });

  // ---------- swipe ----------
  M('conga', { game: 'Conga-tulations', verb: 'Join the conga!', how: 'swipe', T: 6.5,
    init: function (s) {
      s.c = 44; s.x0 = 26; s.y0 = 118; s.w = 7; s.h = 8; s.tail = []; s.way = [[3, 6]]; s.d = 'U'; s.every = lv(s, 0.33, 0.3, 0.27); s.next = 0.75; s.got = 0; s.kinds = []; s.goal = [];
      while (s.goal.length < lv(s, 1, 2, 2)) { var x = whole(s, 1, 5), y = whole(s, 1, 5); if (x !== 3 && !s.goal.some(function (g) { return Math.abs(g.x - x) + Math.abs(g.y - y) < 3; })) s.goal.push({ x: x, y: y, k: whole(s, 0, 4) }); }
    },
    step: function (s, dt, p) {
      if (p.swipe && !(p.swipe + s.d).match(/UD|DU|LR|RL/)) s.want = p.swipe; if (s.done) return; if (s.t < s.next) return; s.next += s.every; if (s.want) { if (s.want !== s.d) say(s, 'tick'); s.d = s.want; s.want = null; }
      var h = s.way[0], n = [h[0] + (s.d === 'R' ? 1 : s.d === 'L' ? -1 : 0), h[1] + (s.d === 'D' ? 1 : s.d === 'U' ? -1 : 0)]; if (n[0] < 0 || n[1] < 0 || n[0] >= s.w || n[1] >= s.h) { say(s, 'bonk'); lose(s); return; }
      s.way.unshift(n); s.way.length = Math.min(s.way.length, s.got + 2); s.moved = s.t; var g = s.goal.filter(function (o) { return !o.got && o.x === n[0] && o.y === n[1]; })[0]; if (g) { g.got = true; s.kinds.push(g.k); s.got++; say(s, 'merge', 1 + s.got * 0.15); if (s.got === s.goal.length) win(s, s.t < 3.6); }
    },
    bot: function (s) {
      var g = s.goal.filter(function (o) { return !o.got; })[0], h = s.way[0], d = s.d; if (!g) return REST; var dx = g.x - h[0], dy = g.y - h[1], w = d;
      if (d === 'U' || d === 'D') { if (dy === 0 || (dy < 0) !== (d === 'U')) w = dx > 0 ? 'R' : dx < 0 ? 'L' : h[0] > 3 ? 'L' : 'R'; } else if (dx === 0 || (dx > 0) !== (d === 'R')) w = dy > 0 ? 'D' : dy < 0 ? 'U' : h[1] > 3 ? 'U' : 'D';
      return s.want === w || w === d ? { x: 180, y: 300, swipe: null } : { swipe: w };
    } });

  M('crumbs', { game: 'Crumbs After Dark', verb: 'Follow the crumbs!', how: 'swipe', T: 6,
    init: function (s) {
      var n = lv(s, 3, 4, 5), x = whole(s, 1, 5), y = 8, i, d, nx; s.pts = [[x, y]]; s.dirs = [];
      for (i = 0; i <= n; i++) { if (i % 2 === 0) { y -= 2; d = 'U'; } else { do { nx = whole(s, 0, 6); } while (Math.abs(nx - x) < 2 || Math.abs(nx - x) > 4); d = nx > x ? 'R' : 'L'; x = nx; } s.pts.push([x, y]); s.dirs.push(d); }
      s.seg = 0; s.k = 0; s.v = 9; s.len = s.dirs.map(function (q, j) { return Math.abs(s.pts[j + 1][0] - s.pts[j][0]) + Math.abs(s.pts[j + 1][1] - s.pts[j][1]); }); s.all = s.len.reduce(function (a, b) { return a + b; }, 0); s.cat = -3.2; s.run = 0;
    },
    step: function (s, dt, p) {
      if (s.done) { if (s.done === 'win') s.k = Math.min(s.len[s.seg], s.k + s.v * dt); return; } if (p.swipe) { if (p.swipe === s.dirs[s.seg + 1]) s.want = p.swipe; else if (p.swipe !== s.dirs[s.seg]) say(s, 'no'); }
      if (s.t > 0.35) { s.k += s.v * dt; } if (s.k >= s.len[s.seg]) { s.k = s.len[s.seg]; if (s.seg === s.dirs.length - 1) { win(s, s.run - s.cat > 4); return; } if (s.want) { s.k = 0; s.seg++; s.want = null; say(s, 'hop', 1 + s.seg * 0.08); } }
      s.run = s.k; for (var i = 0; i < s.seg; i++) s.run += s.len[i]; s.cat += dt * (s.all + 1.5) / 4.9; if (s.cat > s.run - 0.7) { say(s, 'chomp'); lose(s); }
    },
    bot: function (s) { return s.want || s.seg >= s.dirs.length - 1 ? { swipe: null } : { swipe: s.dirs[s.seg + 1] }; } });

  M('gnome', { game: 'Gnome Advantage', verb: 'Shoot!', how: 'swipe', T: 4.8,
    init: function (s) { var o = whole(s, 0, 4); s.shut = range(5).map(function (i) { return i !== o && !(s.L === 1 && i === (o < 4 ? o + 1 : o - 1)); }); s.w = s.L === 3 ? between(s, 1.6, 2.2) : 0; s.sway = 0; s.ball = null; },
    x: function (s, i) { return 60 + i * 60 + s.sway; },
    step: function (s, dt, p) {
      if (!s.ball) { s.sway = s.w ? Math.sin(s.t * s.w) * 24 : 0; if (p.flick && p.flick.y < -10 && !s.done) { s.ball = { t: 0, to: 180 + p.flick.x / -p.flick.y * 268 }; say(s, 'kick'); } return; }
      s.ball.t += dt / 0.34; if (s.done || s.ball.t < 1) return; var me = this, x = s.ball.to, i = 0, d = 99; range(5).forEach(function (k) { var q = Math.abs(me.x(s, k) - x); if (q < d) { d = q; i = k; } });
      if (d > 34 || s.shut[i]) { s.saved = i; say(s, 'bonk'); lose(s); } else win(s, d < 12);
    },
    bot: function (s) { var me = this, o = s.shut.map(function (q, i) { return q ? -1 : i; }).filter(function (i) { return i >= 0; })[0], x = me.x(s, o); return { flick: s.ball ? null : { x: (x - 180) / 268 * 100, y: -100 } }; } });

  M('sort', { game: 'Sorted!', verb: 'Food left, things right!', how: 'swipe', T: [5.5, 6, 6.5],
    init: function (s) { var a = ['🍌', '🍕', '🍩', '🍪', '🧀', '🍳', '🍿', '🥔'], b = ['🧦', '👟', '🧸', '🎾', '📚', '🪥', '🧻', '🎁']; s.list = range(lv(s, 4, 5, 6)).map(function () { var l = s.r() < 0.5; return { food: l, e: pick(s, l ? a : b) }; }); if (s.list.every(function (o) { return o.food === s.list[0].food; })) { s.list[1] = { food: !s.list[0].food, e: s.list[0].food ? '👟' : '🍌' }; } s.i = 0; s.gone = []; },
    step: function (s, dt, p) { s.gone.forEach(function (o) { o.t += dt * 4; }); if (s.done || (p.swipe !== 'L' && p.swipe !== 'R')) return; var o = s.list[s.i], l = p.swipe === 'L'; s.i++; s.gone.push({ e: o.e, l: l, t: 0, bad: l !== o.food }); if (l !== o.food) { say(s, 'no'); lose(s); } else { say(s, 'swish', 1 + s.i * 0.08); if (s.i === s.list.length) win(s, s.t < 3.4); } },
    bot: function (s) { var o = s.list[s.i]; return { swipe: o ? (o.food ? 'L' : 'R') : null }; } });

  // ---------- look and tap ----------
  M('bubble', { game: 'Bubble & Squeak', verb: 'Same colour!', how: 'tap', T: 4.5,
    init: function (s) { var n = lv(s, 3, 4, 5), hue = mix(s, range(5)), at = places(s, n, n > 3 ? 3 : 3, 36, 96, 324, n > 3 ? 330 : 240, 6); s.c = hue[0]; s.list = at.map(function (o, i) { return { x: o.x, y: o.y, c: hue[i], ok: !i, n: whole(s, 2, 3), a: s.r() * 6 }; }); s.fly = 0; },
    step: function (s, dt, p) { if (s.chosen) s.fly = Math.min(1, s.fly + dt * 6); choose(s, s.list, p, 62); }, bot: tapOk('list') });

  M('wash', { game: 'Milky Wash', verb: 'Find the pair!', how: 'tap', T: [5, 5.4, 6],
    init: function (s) { var n = lv(s, 5, 6, 8), k = mix(s, range(10)).slice(0, n - 1); k.push(k[0]); s.list = places(s, n, n > 6 ? 3 : 2, 40, 100, 320, 480, 10).map(function (o, i) { return { x: o.x, y: o.y, k: k[i], a: between(s, -0.4, 0.4), ok: k[i] === k[0] }; }); s.first = null; },
    step: function (s, dt, p) { if (s.done || !p.hit) return; var o = near(s.list, p, 58); if (!o || o === s.first) return; o.on = true; if (!s.first) { s.first = o; say(s, 'tick'); return; } s.second = o; if (o.k === s.first.k) win(s, s.t < 2); else lose(s); },
    bot: function (s) { var o = s.list.filter(function (q) { return q.ok && !q.on; })[0]; return o ? { x: o.x, y: o.y, down: true } : REST; } });

  M('bear', { game: 'Bear Minimum', verb: 'Don’t wake the bears!', how: 'tap', T: [5.8, 6.2, 6.2],
    init: function (s) { var b = mix(s, range(9)).slice(0, lv(s, 4, 5, 6)); s.list = range(9).map(function (i) { return { x: 76 + (i % 3) * 104, y: 180 + Math.floor(i / 3) * 104, bear: b.indexOf(i) >= 0, i: i }; }); s.need = lv(s, 2, 3, 3); s.got = 0; s.look = lv(s, 1.6, 1.7, 1.6); },
    step: function (s, dt, p) { if (!s.shut && s.t > s.look) { s.shut = true; say(s, 'thud'); } if (s.done || !p.hit || !s.shut) return; var o = near(s.list, p, 58); if (!o || o.dug) return; o.dug = s.t; if (o.bear) { say(s, 'growl'); lose(s); } else { s.got++; say(s, 'dig', 1 + s.got * 0.1); if (s.got === s.need) win(s, s.t < s.look + 1.6); } },
    bot: function (s) { var o = s.list.filter(function (q) { return !q.bear && !q.dug; })[0]; return s.shut && o ? { x: o.x, y: o.y, down: true } : REST; } });

  M('doors', { game: 'Doors & Snores', verb: 'Whose shadow?', how: 'tap', T: 4.8,
    init: function (s) { var n = lv(s, 3, 4, 6), l = mix(s, SHAPES).slice(0, n); s.target = l[0]; s.list = places(s, n, n === 3 ? 3 : n === 4 ? 2 : 3, 24, 285, 336, 505, 0).map(function (o, i) { return { x: o.x, y: o.y, shape: l[i], ok: !i }; }); },
    step: function (s, dt, p) { choose(s, s.list, p, 60); }, bot: tapOk('list') });

  M('dice', { game: 'Paradice', verb: function (s) { return 'Make ' + s.sum + '!'; }, how: 'tap', T: [5.5, 5.8, 6.2],
    init: function (s) { var n = lv(s, 4, 5, 6), v; s.list = places(s, n, 2, 60, 170, 300, 490, 8); s.list.forEach(function (o) { o.v = whole(s, 1, 6); o.a = between(s, -0.2, 0.2); }); v = [s.list[0].v, s.list[1].v]; s.sum = v[0] + v[1]; s.list = mix(s, s.list); s.first = null; },
    step: function (s, dt, p) { if (s.done || !p.hit) return; var o = near(s.list, p, 62); if (!o) return; if (o === s.first) { o.on = false; s.first = null; say(s, 'tick', 0.8); return; } o.on = true; if (!s.first) { s.first = o; say(s, 'tick'); return; } if (o.v + s.first.v === s.sum) win(s, s.t < 2.4); else lose(s); },
    bot: function (s) { var l = s.list, i, j; if (s.first) { j = l.filter(function (o) { return o !== s.first && o.v + s.first.v === s.sum; })[0]; return j ? { x: j.x, y: j.y, down: true } : REST; } for (i = 0; i < l.length; i++) for (j = i + 1; j < l.length; j++) if (l[i].v + l[j].v === s.sum) return { x: l[i].x, y: l[i].y, down: true }; return REST; } });

  var WORDS = [['CAT', 'SUN', 'PIG', 'BEE', 'FOX', 'OWL', 'JAM', 'SEA', 'HEN', 'PIE'], ['CRAB', 'FISH', 'SAND', 'MOON', 'DUCK', 'FROG', 'CAKE', 'STAR', 'BOAT', 'BEAR'], ['SHELL', 'SLOTH', 'BEACH', 'PIZZA', 'SNAIL', 'HONEY', 'MOUSE', 'NIGHT', 'TIGER', 'GNOME']];
  M('shore', { game: 'Shore Thing', verb: function (s) { return 'Spell ' + s.word + '!'; }, how: 'tap', T: [5, 6, 6.8],
    init: function (s) { s.word = pick(s, WORDS[s.L - 1]); s.n = 0; s.list = places(s, s.word.length, s.word.length === 4 ? 2 : 3, 40, 210, 320, 480, 10); s.list.forEach(function (o, i) { o.ch = s.word[i]; o.a = between(s, -0.16, 0.16); o.hue = whole(s, 0, 3); }); },
    step: function (s, dt, p) { if (s.done || !p.hit) return; var o = near(s.list.filter(function (q) { return !q.on; }), p, 58); if (!o) return; if (o.ch !== s.word[s.n]) { o.no = s.t; s.slip = true; say(s, 'no'); return; } o.on = s.t; s.n++; say(s, 'chirp', 0.8 + s.n * 0.12); if (s.n === s.word.length) win(s, !s.slip); },
    bot: function (s) { var o = s.list.filter(function (q) { return !q.on && q.ch === s.word[s.n]; })[0]; return o ? { x: o.x, y: o.y, down: true } : REST; } });

  M('moo', { game: 'Moo Meets Quack', verb: 'Who is on the sign?', how: 'tap', T: 4.8,
    init: function (s) {
      var k = ['cow', 'duck', 'pig', 'sheep', 'frog'], a = mix(s, k), n = lv(s, 4, 4, 6), l = [[a[0], a[1]], [a[1], a[0]], [a[0], a[2]], [a[2], a[1]], [a[2], a[0]], [a[1], a[2]]]; if (s.L === 1) { l[2] = [a[2], a[3]]; l[3] = [a[3], a[2]]; } s.want = l[0];
      s.list = places(s, n, 2, 20, 230, 340, 510, 0).map(function (o, i) { return { x: o.x, y: o.y, head: l[i][0], body: l[i][1], ok: !i }; });
    },
    step: function (s, dt, p) { choose(s, s.list, p, 72); }, bot: tapOk('list') });

  M('grumps', { game: 'Beat the Grumps', verb: 'Cheer them up!', how: 'tap', T: [4.8, 5.4, 6],
    init: function (s) { var n = lv(s, 4, 6, 8), at = mix(s, range(9)); s.list = range(n).map(function (i) { return { x: 76 + (at[i] % 3) * 104, y: 180 + Math.floor(at[i] / 3) * 112, t: 0.05 + i * lv(s, 0.4, 0.34, 0.3), k: pick(s, ['grump', 'kid', 'big', 'phones']) }; }); s.left = n; },
    step: function (s, dt, p) { if (s.done || !p.hit) return; var o = near(s.list.filter(function (q) { return !q.glad && s.t > q.t; }), p, 58); if (!o) return; o.glad = s.t; s.left--; say(s, 'chirp', 1.6 - s.left * 0.08); if (!s.left) win(s, s.t < s.list[s.list.length - 1].t + 0.9); },
    bot: function (s) { var o = s.list.filter(function (q) { return !q.glad && s.t > q.t; })[0]; return o ? { x: o.x, y: o.y, down: true } : REST; } });

  M('bus', { game: 'Night Bus', verb: 'Who got off?', how: 'tap', T: [6, 6.6, 7],
    init: function (s) { var a = mix(s, ['🐻', '🦊', '🐸', '🐰', '🐷', '🐼', '🐯', '🐔', '🐮', '🐵', '🐨', '🦁']).slice(0, lv(s, 3, 4, 5)), off = whole(s, 0, a.length - 1); s.on = a; s.off = off; s.look = lv(s, 1.7, 2, 2.2); s.list = mix(s, range(a.length)).map(function (k, i) { return { x: 180 + (i - (a.length - 1) / 2) * Math.min(80, 320 / a.length), y: 440, e: a[k], ok: k === off }; }); },
    step: function (s, dt, p) { if (!s.ask && s.t > s.look + 0.5) { s.ask = true; say(s, 'switch'); } if (s.ask) choose(s, s.list, p, 60); },
    bot: function (s) { return s.ask ? tapOk('list')(s) : REST; } });

  M('quilt', { game: 'Grandma’s Quilt', verb: 'Patch the hole!', how: 'tap', T: [5.5, 6, 6.4],
    init: function (s) {
      var c = mix(s, range(5)), f = mix(s, range(4)), dx = whole(s, 1, 2), want, bad; s.hole = whole(s, 0, 8); s.cells = range(9).map(function (i) { var x = i % 3, y = Math.floor(i / 3); return { c: c[(x + (s.L > 1 ? y * dx : 0)) % 3], f: f[s.L > 2 ? (x + y) % 3 : y % 3] }; }); want = s.cells[s.hole];
      bad = mix(s, [{ c: want.c, f: f[(f.indexOf(want.f) + 1) % 3] }, { c: c[(c.indexOf(want.c) + 1) % 3], f: want.f }, { c: c[(c.indexOf(want.c) + 2) % 3], f: f[(f.indexOf(want.f) + 2) % 3] }]).slice(0, lv(s, 2, 2, 3));
      s.list = mix(s, [want].concat(bad)).map(function (o, i, l) { return { x: 180 + (i - (l.length - 1) / 2) * (l.length > 3 ? 84 : 104), y: 450, c: o.c, f: o.f, ok: o === want }; });
    },
    step: function (s, dt, p) { choose(s, s.list, p, 60); }, bot: tapOk('list') });

  M('scales', { game: 'Market Scales', verb: 'Heaviest?', how: 'tap', T: [4.8, 6.2, 6.4],
    init: function (s) { var e = mix(s, ['🍌', '🍕', '🍩', '🍪', '🧀', '🥔', '🥚', '🎂']), n = lv(s, 2, 3, 3), a = [[0, 1], [1, 2]].slice(0, n - 1); s.on = mix(s, a.map(function (q) { return s.r() < 0.5 ? { l: e[q[0]], r: e[q[1]], d: 1 } : { l: e[q[1]], r: e[q[0]], d: -1 }; })); s.list = mix(s, range(n)).map(function (k, i) { return { x: 180 + (i - (n - 1) / 2) * 108, y: 452, e: e[k], ok: !k }; }); },
    step: function (s, dt, p) { choose(s, s.list, p, 60); }, bot: tapOk('list') });

  M('duck', { game: 'Odd Duck Out', verb: 'Odd one out!', how: 'tap', T: 4.6,
    init: function (s) { var n = lv(s, 9, 12, 20), cols = lv(s, 3, 3, 4), rows = n / cols, o = whole(s, 0, n - 1); s.how = lv(s, 'kind', pick(s, ['kind', 'turn']), 'turn'); s.size = lv(s, 92, 84, 66); s.list = range(n).map(function (i) { return { x: 20 + 320 * (i % cols + 0.5) / cols, y: 92 + 410 * (Math.floor(i / cols) + 0.5) / rows, ok: i === o, d: between(s, 0, 6) }; }); },
    step: function (s, dt, p) { choose(s, s.list, p, s.size * 0.62); }, bot: tapOk('list') });

  M('dermot', { game: 'Find Dermot', verb: 'Find Dermot!', how: 'tap', T: [6, 6.6, 7],
    init: function (s) {
      var n = lv(s, 12, 20, 25), cols = lv(s, 4, 5, 5), rows = n / cols, o = whole(s, 0, n - 1), S = ['#f7d7c0', '#f2c9a6', '#e0ac85', '#a06a42', '#7a4b2c'], C = ['#3b6fd6', '#2e9e57', '#8a4fc6', '#e2702b', '#d94f8a', '#5b5b66', '#b0413e'], hair = ['#2b1d14', '#7b5434', '#e6cf8f', '#8a8a8a', '#a33b2a'];
      s.k = lv(s, 1.9, 1.7, 1.6); s.list = range(n).map(function (i) {
        var d = { skin: pick(s, S), hair: pick(s, hair), hairStyle: pick(s, ['short', 'long', 'bun', 'bald', 'curly']), hat: pick(s, ['none', 'none', 'cap', 'beanie', 'sunhat', 'bucket']), hatColor: pick(s, ['#c0392b', '#2c3e66', '#8e44ad', '#f39c12']), beard: s.r() < 0.25, beardColor: pick(s, hair), glasses: pick(s, ['none', 'none', 'round', 'shades']), topStyle: 'plain', top: pick(s, C), top2: '#fff', pants: pick(s, ['#2c3e66', '#1f1f24', '#556b2f', '#8b8b8b']), item: pick(s, ['none', 'none', 'bag', 'phone', 'mug']), itemColor: pick(s, C), flip: s.r() < 0.5 };
        return { x: 24 + 312 * (i % cols + 0.5) / cols + between(s, -8, 8), y: 118 + 380 * (Math.floor(i / cols) + 0.5) / rows + between(s, -6, 6), look: d, ok: i === o };
      });
    },
    step: function (s, dt, p) { if (s.done || !p.hit) return; var o = near(s.list, p, 52); if (!o) return; if (o.ok) { s.chosen = o; win(s, !s.slip && s.t < 3); } else { o.no = s.t; s.slip = (s.slip || 0) + 1; say(s, 'no'); if (s.slip > 1) { s.chosen = o; lose(s); } } },
    bot: tapOk('list') });

  // sides: 0 up, 1 right, 2 down, 3 left. A straight pipe opens at t and t + 2, a bend at t and t + 1.
  M('pipes', { game: 'Trickle & Bloom', verb: 'Turn the pipes!', how: 'tap', T: [6, 6.6, 7.2],
    ends: function (o) { return o.bend ? [o.t, (o.t + 1) % 4] : [o.t % 4, (o.t + 2) % 4]; },
    init: function (s) {
      var x = whole(s, 0, 2), y = 0, from = 0, rows = lv(s, 3, 3, 4), d, l = [], wrong, me = this; s.rows = rows; s.from = x; var side = null;
      while (y < rows) { d = 2; if (!side && s.r() < 0.62 && l.length) { var o = [1, 3].filter(function (q) { return q === 1 ? x < 2 : x > 0; }); d = pick(s, o); side = d; } else if (side) { d = 2; side = null; }
        l.push({ c: x, w: y, a: from, b: d }); from = (d + 2) % 4; if (d === 2) y++; else x += d === 1 ? 1 : -1; }
      s.to = x; s.list = l.map(function (q) { var bend = (q.b - q.a + 4) % 4 !== 2, t = bend ? ((q.b - q.a + 4) % 4 === 1 ? q.a : q.b) : q.a % 2; return { x: 80 + q.c * 100, y: 150 + q.w * (rows === 4 ? 88 : 100), a: q.a, b: q.b, bend: bend, t: t, right: t, turn: 0 }; });
      wrong = mix(s, s.list).slice(0, Math.min(s.list.length, lv(s, 2, 3, 4))); wrong.forEach(function (o) { o.t = (o.t + 4 - (o.bend ? whole(s, 1, 2) : 1)) % 4; }); s.flow = 0; me.good(s);
    },
    good: function (s) { var me = this; s.wet = 0; for (var i = 0; i < s.list.length; i++) { var o = s.list[i], e = me.ends(o); if (e.indexOf(o.a) < 0 || e.indexOf(o.b) < 0) break; s.wet++; } return s.wet === s.list.length; },
    step: function (s, dt, p) { s.list.forEach(function (o) { o.turn = Math.max(0, o.turn - dt * 7); }); s.flow += (s.wet - s.flow) * Math.min(1, dt * 9); if (s.done || !p.hit) return; var o = near(s.list, p, 58); if (!o) return; o.t = (o.t + 1) % 4; o.turn = 1; say(s, 'tick'); if (this.good(s)) { win(s, s.t < 3.2); say(s, 'water'); } },
    bot: function (s) { var me = this, o = s.list.filter(function (q) { var e = me.ends(q); return e.indexOf(q.a) < 0 || e.indexOf(q.b) < 0; })[0]; return o ? { x: o.x, y: o.y, down: true } : REST; } });

  // ---------- the bosses, one for each hour ----------
  B('guard', { game: 'The Night Guard', verb: 'Hold to sneak!', how: 'hold', T: 18,
    init: function (s) { s.x = 0; s.v = lv(s, 0.16, 0.15, 0.14); s.mode = 'away'; s.until = 1.6; s.eye = 0; },
    step: function (s, dt, p) {
      if (s.done) return; s.go = p.down; if (p.down) s.x += s.v * dt; if (s.t > s.until) { if (s.mode === 'away') { s.mode = 'turn'; s.until = s.t + lv(s, 0.62, 0.55, 0.5); say(s, 'alarm'); } else if (s.mode === 'turn') { s.mode = 'look'; s.since = s.t; s.until = s.t + between(s, 0.8, 1.5); } else { s.mode = 'away'; s.until = s.t + between(s, 0.9, lv(s, 2.3, 2, 1.7)); } }
      if (s.mode === 'look' && p.down && s.t - s.since > 0.1) { say(s, 'whistle'); lose(s); } if (s.x >= 1) win(s, true);
    },
    bot: function (s) { return { x: 180, y: 400, down: s.mode === 'away' }; } });

  B('claw', { game: 'The Claw', verb: 'Don’t get grabbed!', how: 'drag', T: 20, safe: true,
    init: function (s) { s.x = 180; s.claws = range(s.L > 1 ? 2 : 1).map(function (i) { return { x: 60 + i * 240, t: -0.6 - i * 1.03, y: 0 }; }); s.n = 0; s.all = lv(s, 8, 12, 14); },
    step: function (s, dt, p) {
      if (s.done === 'lose') { s.up = (s.up || 0) + dt; return; } if (p.down || p.over) { var q = { x: s.x, y: 0 }; go(q, clamp(p.x, 34, 326), 0, dt * 560); s.dir = q.x > s.x ? 1 : q.x < s.x ? -1 : s.dir || 1; s.x = q.x; }
      s.claws.forEach(function (o, i) {
        var fast = 1 + Math.min(0.5, s.n * lv(s, 0.045, 0.02, 0.022)); o.t += dt * fast; if (o.t < 0.75) { o.x += clamp((s.x - o.x) * 7 * dt, -420 * dt, 420 * dt); o.x = clamp(o.x, 30, 330); o.y = 0; }
        else if (o.t < 1.12) o.y = 0; else if (o.t < 1.36) { o.y = (o.t - 1.12) / 0.24; } else if (o.t < 1.75) { if (!o.down) { o.down = true; s.n++; say(s, 'clang'); } o.y = 1; } else { o.y = Math.max(0, 1 - (o.t - 1.75) / 0.3); if (o.t > 2.05) { o.t = 0; o.down = false; } }
        if (o.y > 0.82 && o.t < 1.6 && Math.abs(o.x - s.x) < 41) { s.by = o; lose(s); }
      });
      if (s.n >= s.all) win(s, true);
    },
    bot: function (s) {
      var best = s.x, top = -1e9, x, v; for (x = 40; x <= 320; x += 8) {
        v = -Math.abs(x - s.x) * 0.1 - Math.abs(x - 180) * 0.1; var me = s.x; for (var k = 0; k <= 12; k++) { me += clamp(x - me, -28, 28); s.claws.forEach(function (o) { var t = o.t + k * 0.05 * 1.2; if (t > 1.2 && t < 1.66 && Math.abs((o.t < 0.75 ? me : o.x) - me) < 52 && o.t >= 0.75) v -= 500; }); }
        s.claws.forEach(function (o) { if (o.t >= 0.6 && o.t < 1.7) v -= Math.max(0, 70 - Math.abs(o.x - x)); }); if (v > top) { top = v; best = x; } } return { x: best, y: 440, down: true };
    } });

  B('jukebox', { game: 'The Jukebox', verb: 'Play it back!', how: 'tap', T: [27, 32, 37],
    init: function (s) { s.pads = range(4).map(function (i) { return { x: 100 + (i % 2) * 160, y: 250 + Math.floor(i / 2) * 150, i: i, lit: 0 }; }); s.sets = lv(s, [3, 4, 5], [4, 5, 6], [5, 6, 7]); s.round = 0; s.say = 0; this.tune(s); },
    tune: function (s) { var l = [], k; while (l.length < s.sets[s.round]) { k = whole(s, 0, 3); if (l.length < 2 || l[l.length - 1] !== k || l[l.length - 2] !== k) l.push(k); } s.tune = l; s.at0 = s.t + 0.9; s.shown = 0; s.i = 0; s.turn = false; },
    step: function (s, dt, p) {
      s.pads.forEach(function (o) { o.lit = Math.max(0, o.lit - dt * 3); }); if (s.done) return; var beat = lv(s, 0.52, 0.47, 0.42);
      if (!s.turn) { if (s.shown < s.tune.length && s.t >= s.at0 + s.shown * beat) { var k = s.tune[s.shown++]; s.pads[k].lit = 1; say(s, 'note', [1, 1.26, 1.5, 2][k]); } if (s.shown === s.tune.length && s.t > s.at0 + s.shown * beat) s.turn = true; return; }
      if (!p.hit) return; var o = near(s.pads, p, 84); if (!o) return; o.lit = 1; say(s, 'note', [1, 1.26, 1.5, 2][o.i]); if (o.i !== s.tune[s.i]) { say(s, 'no'); lose(s); return; } s.i++; if (s.i === s.tune.length) { s.round++; if (s.round === s.sets.length) win(s, true); else { this.tune(s); say(s, 'merge'); } }
    },
    bot: function (s) { var o = s.turn && s.pads[s.tune[s.i]]; return o ? { x: o.x, y: o.y, down: true } : REST; } });

  B('laundry', { game: 'The Big Wash', verb: 'Pop the laundry!', how: 'drag', T: [21, 23, 25],
    init: function (s) { s.x = 180; s.full = s.hp = lv(s, 34, 44, 54); s.shots = []; s.next = 0.5; s.bad = []; s.drop = 1.4; s.bx = 180; s.lives = 2; s.safe = 0; s.hurt = 0; },
    step: function (s, dt, p) {
      s.hurt = Math.max(0, s.hurt - dt * 5); s.safe = Math.max(0, s.safe - dt); if (s.done === 'lose') return; var anger = 1 - s.hp / s.full; s.bx = 180 + Math.sin(s.t * (0.9 + anger * 0.5)) * 115; if (p.down || p.over) { var q = { x: s.x, y: 0 }; go(q, clamp(p.x, 30, 330), 0, dt * 640); s.x = q.x; } if (s.done) return;
      if (s.t > s.next) { s.next = s.t + 0.17; s.shots.push({ x: s.x, y: 408 }); } s.shots = s.shots.filter(function (o) { o.y -= dt * 620; if (o.y < 178 && o.y > 90 && Math.abs(o.x - s.bx) < 62) { s.hp--; s.hurt = 1; if (s.hp % 3 === 0) say(s, 'pop', 1 + anger); return false; } return o.y > 60; });
      if (s.t > s.drop) { s.drop = s.t + lv(s, 1.1, 0.98, 0.88) * (1 - anger * 0.25); var to = s.r() < 0.55 ? s.x : between(s, 40, 320); s.bad.push({ x: s.bx, y: 170, vx: clamp((to - s.bx) / 1.45, -150, 150), a: 0 }); say(s, 'fall'); }
      s.bad = s.bad.filter(function (o) { o.y += dt * 185; o.x += o.vx * dt; if (Math.abs(o.x - s.x) < 40 && Math.abs(o.y - 440) < 32 && !s.safe) { s.lives--; s.safe = 1.3; say(s, 'bonk'); if (!s.lives) lose(s); return false; } return o.y < 560; }); if (s.hp <= 0) win(s, s.lives === 2);
    },
    bot: function (s) {
      var best = s.x, top = -1e9, x, v; for (x = 34; x <= 326; x += 8) {
        v = -Math.max(0, Math.abs(x - s.bx) - 30) * 0.5 - Math.abs(x - s.x) * 0.1; var me = s.x; for (var k = 0; k <= 14; k++) { s.bad.forEach(function (o) { var y = o.y + 185 * k * 0.05; if (Math.abs(y - 440) < 38 && Math.abs(o.x + o.vx * k * 0.05 - me) < 50) v -= 90; }); me += clamp(x - me, -32, 32); } if (v > top) { top = v; best = x; } } return { x: best, y: 460, down: true };
    } });

  B('dragon', { game: 'The Dragon', verb: 'Hit the fire back!', how: 'tap', T: [21, 24, 26],
    init: function (s) { s.need = lv(s, 6, 8, 10); s.hits = 0; s.lives = 2; s.ball = null; s.next = 1; s.swing = 0; s.roar = 0; },
    step: function (s, dt, p) {
      s.swing = Math.max(0, s.swing - dt); s.roar = Math.max(0, s.roar - dt * 3); s.ow = Math.max(0, (s.ow || 0) - dt * 2); if (s.done) return; var b = s.ball;
      if (!b) { if (s.t > s.next) { s.ball = { k: 0, v: 0.78 + s.hits * lv(s, 0.07, 0.075, 0.08), side: between(s, -1, 1), back: false, wait: s.L > 1 && s.r() < 0.35 ? 0.35 : 0 }; s.roar = 1; say(s, 'roar'); } return; }
      if (b.back) { b.k -= dt * 2.6; if (b.k <= 0) { s.ball = null; s.hits++; s.ow = 1; s.next = s.t + 0.35; say(s, 'pop'); if (s.hits >= s.need) win(s, s.lives === 2); } return; }
      if (b.wait && b.k > 0.45) { b.wait = Math.max(0, b.wait - dt); } else b.k += b.v * dt;
      if (p.hit && !s.swing) { s.swing = 0.32; say(s, 'swish'); if (b.k > 0.74) { b.back = true; say(s, 'clang'); return; } }
      if (b.k >= 1.04) { s.ball = null; s.lives--; s.next = s.t + 0.8; say(s, 'burn'); s.burn = s.t; if (!s.lives) lose(s); }
    },
    bot: function (s) { return { x: 180, y: 400, down: !!s.ball && !s.ball.back && s.ball.k > 0.82 }; } });

  B('breakout', { game: 'The Great Breakout', verb: 'Break them out!', how: 'drag', T: [24, 26, 28],
    init: function (s) {
      var k = ['sloth', 'hog', 'cat', 'crab', 'duck', 'chick', 'mouse', 'hen', 'fish', 'moo']; s.need = lv(s, 11, 14, 17); s.x = 180; s.wide = lv(s, 54, 50, 44); s.v = lv(s, 390, 420, 450); s.lives = 2; s.got = 0;
      s.blocks = range(20).map(function (i) { return { x: 44 + (i % 5) * 68, y: 104 + Math.floor(i / 5) * 52, k: pick(s, k) }; }); s.balls = [{ x: 180, y: 400, vx: 0.45 * s.v, vy: -0.89 * s.v }]; s.free = []; s.start = 0.8;
    },
    step: function (s, dt, p) {
      if (p.down || p.over) { var q = { x: s.x, y: 0 }; go(q, clamp(p.x, s.wide, 360 - s.wide), 0, dt * 760); s.x = q.x; } s.free = s.free.filter(function (o) { o.t += dt; return o.t < 1.4; }); if (s.done || s.t < s.start) return;
      for (var n = 0; n < 3; n++) s.balls.forEach(function (b) {
        b.x += b.vx * dt / 3; b.y += b.vy * dt / 3; if (b.x < 12 || b.x > 348) { b.x = clamp(b.x, 12, 348); b.vx *= -1; } if (b.y < 74) { b.y = 74; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && b.y > 442 && b.y < 462 && Math.abs(b.x - s.x) < s.wide + 8) { var a = clamp((b.x - s.x) / s.wide, -1, 1) * 1.02; b.vx = Math.sin(a) * s.v; b.vy = -Math.cos(a) * s.v; b.y = 442; say(s, 'thud', 1.4); }
        var o = s.blocks.filter(function (q) { return Math.abs(q.x - b.x) < 41 && Math.abs(q.y - b.y) < 33; })[0];
        if (o) { if (Math.abs(o.x - b.x) / 41 > Math.abs(o.y - b.y) / 33) b.vx = Math.abs(b.vx) * (b.x < o.x ? -1 : 1); else b.vy = Math.abs(b.vy) * (b.y < o.y ? -1 : 1); s.blocks.splice(s.blocks.indexOf(o), 1); s.free.push({ x: o.x, y: o.y, k: o.k, t: 0 }); s.got++; say(s, 'crack', 1 + s.got * 0.04); if (s.got === 4) s.balls.push({ x: b.x, y: b.y, vx: -b.vx, vy: b.vy }); if (s.got >= s.need) win(s, s.lives === 2); }
      });
      s.balls = s.balls.filter(function (b) { return b.y < 530; }); if (!s.balls.length && !s.done) { s.lives--; say(s, 'fall'); if (!s.lives) lose(s); else { s.balls.push({ x: s.x, y: 400, vx: 0.4 * s.v, vy: -0.91 * s.v }); s.start = s.t + 0.7; } }
    },
    bot: function (s) {
      var b = s.balls.filter(function (q) { return q.vy > 0; }).sort(function (a, c) { return c.y - a.y; })[0]; if (!b) return { x: s.x, y: 470, down: true }; var t = (442 - b.y) / b.vy, x = b.x + b.vx * t; while (x < 12 || x > 348) x = x < 12 ? 24 - x : 696 - x;
      var o = s.blocks[Math.floor(s.blocks.length / 2)], a = o ? Math.atan2(o.x - x, 442 - o.y) : 0; return { x: x - clamp(a / 1.02, -0.7, 0.7) * s.wide, y: 470, down: true };
    } });

  // ---------- one tiny game, from start to end ----------
  function make(id, L, seed) {
    var m = BY[id], s = { id: id, m: m, L: L, r: rng(seed), t: 0, done: null, at: 0, nice: false, ev: [], px: 180, py: 400 };
    m.init(s); s.T = Array.isArray(m.T) ? m.T[L - 1] : m.T; s.verb = typeof m.verb === 'function' ? m.verb(s) : m.verb; return s;
  }
  function step(s, dt, p) {
    s.t += dt; s.px = p.x; s.py = p.y; s.m.step(s, dt, p);
    if (!s.done && s.t >= s.T) { if (s.m.safe) { s.done = 'win'; s.at = s.t; if (s.m.end) s.m.end(s); } else { s.late = true; lose(s); } }
  }
  // The finger, from raw places to what the games want to know. One stroke gives one swipe and one flick.
  function finger() {
    var p = { x: 180, y: 400, down: false, hit: false, up: false, over: false, dx: 0, dy: 0, len: 0, swipe: null, flick: null }, from = null, used = false, flicked = false;
    return {
      p: p,
      feed: function (x, y, down, over) {
        p.hit = down && !p.down; p.up = !down && p.down; if (p.hit) { from = { x: x, y: y }; used = flicked = false; } p.x = x; p.y = y; p.down = down; p.over = !!over; p.swipe = p.flick = null;
        if (from) { p.dx = x - from.x; p.dy = y - from.y; p.len = Math.hypot(p.dx, p.dy); }
        if (from && (down || p.up)) {
          if (!used && p.len > 24) { used = true; p.swipe = Math.abs(p.dx) > Math.abs(p.dy) ? (p.dx > 0 ? 'R' : 'L') : (p.dy > 0 ? 'D' : 'U'); }
          if (!flicked && (p.len > 70 || p.up && p.len > 24)) { flicked = true; p.flick = { x: p.dx, y: p.dy }; }
        }
        return p;
      },
      // a new stroke without lifting the finger: for several swipes in one go
      again: function () { from = { x: p.x, y: p.y }; used = false; },
      reset: function () { p.down = p.hit = p.up = false; from = null; p.swipe = p.flick = null; p.len = p.dx = p.dy = 0; }
    };
  }

  var api = { W: W, H: H, LIST: LIST, BOSSES: BOSSES, BY: BY, make: make, step: step, finger: finger, rng: rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Micro = api;
})(typeof window === 'undefined' ? this : window);
