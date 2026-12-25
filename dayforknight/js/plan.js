/* Day for Knight: works out the jumps from one island to the next, for the title picture, the first hint and tools/bot.js. */
(function (root) {
  'use strict';
  var R = typeof module === 'object' && module.exports ? require('./rules.js') : root.Rules;
  // Where a jump at x (and a second one `after` seconds later, or 0) comes down: the island, or null. bitten: a creature was awake there.
  function fly(g, from, x, after) {
    var time = 1 - g.time, y = from.y, vy = R.JUMP, t = 0, dt = 1 / 60, second = after > 0, i, p, was;
    while (t < 2.4) {
      if (second && t >= after) { vy = R.JUMP2; time = 1 - time; second = false; }
      was = y; vy -= R.G * dt; y += vy * dt; x += R.speed(x) * dt; t += dt;
      if (vy <= 0) for (i = 0; i < g.land.length; i++) { p = g.land[i]; if (x >= p.x - 0.1 && x <= p.x + p.w && (p.kind === R.WALL || p.kind === time) && was >= p.y && y <= p.y) return second ? null : { p: p, x: x, time: time }; }
      if (y < from.y - 12) return null;
    }
    return null;
  }
  // The best next move for a knight standing on g.on: { x: where to jump, after: seconds to the second jump or 0 }, or null for "just run".
  function plan(g) {
    var on = g.on, i = g.land.indexOf(on), next = g.land[i + 1], end = on.x + on.w, v = R.speed(g.x), foes, best = null, x, a, f, ok, room;
    if (next && next.seam) return null;
    foes = g.things.filter(function (o) { return o.type === 'foe' && !o.got && o.x > g.x - 0.3 && o.x < end && o.kind === g.time; });
    var stop = foes.length ? foes[0].x - 0.7 : end, list = [];
    for (x = Math.max(g.x, stop - v * 0.95); x <= stop - 0.02; x += v * 0.03) for (a = 0; a < 0.62; a += a ? 0.06 : 0.12) {
      if (g.things.some(function (o) { return o.type === 'foe' && !o.got && o.kind !== g.time && o.x > x - 0.7 && o.x < x + v * 0.1 + 0.6 && Math.abs(o.y - on.y) < 0.1; })) continue;      // do not wake one by jumping on top of it
      f = fly(g, on, x, a); ok = f && (f.p === next || (foes.length && f.p === on && f.x > foes[0].x - 3)); if (!ok) { list.push({ x: x, a: a, ok: 0 }); continue; }
      room = Math.min(f.x - f.p.x + 0.2, f.p.x + f.p.w - f.x, 2.5) / v; if (f.p === on && f.time === foes[0].kind) { list.push({ x: x, a: a, ok: 0 }); continue; }
      if (g.things.some(function (o) { return o.type === 'foe' && !o.got && o.kind === f.time && Math.abs(o.y - f.p.y) < 0.1 && o.x > f.x - 0.6 && o.x < f.x + v * 0.35; })) { list.push({ x: x, a: a, ok: 0 }); continue; }
      list.push({ x: x, a: a, ok: Math.min(room, 0.25) + (a ? 0 : 0.05) });
    }
    // the middle of the largest patch that works
    list.forEach(function (o) { if (!o.ok) return; var s = 0; list.forEach(function (q) { if (q.ok && !!q.a === !!o.a && Math.abs(q.x - o.x) < v * 0.13 && Math.abs(q.a - o.a) < 0.13) s += q.ok; }); if (!best || s > best.s + 1e-6) best = { s: s, x: o.x, after: o.a }; });
    return best || { x: stop - 0.1, after: 0, lost: true };
  }
  if (typeof module === 'object' && module.exports) module.exports = { plan: plan, fly: fly }; else root.Plan = { plan: plan, fly: fly };
})(typeof window === 'undefined' ? this : window);
