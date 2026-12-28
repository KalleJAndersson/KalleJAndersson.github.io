/* High Drama: a computer player. The title picture and tools/bot.js use it.
 * skill: { see: seconds before it reacts to something new, slip: how often it places badly, late: seconds between decisions } */
(function (root) {
  'use strict';
  var R = typeof module !== 'undefined' && module.exports ? require('./rules.js') : root.Rules;
  // The highest place that can be reached from here with what stands there, and the first column on the way
  function plan(g) {
    var start = Math.max(0, Math.min(8, Math.floor(g.x))), seen = {}, list = [{ c: start, y: g.y, first: start }], best = list[0], i, q, d, r; seen[start + ',' + g.y] = 1;
    for (i = 0; i < list.length && i < 200; i++) { q = list[i]; if (q.y > best.y + 0.01) best = q; for (d = -1; d <= 1; d++) { r = R.reach(g, q.c + d, q.y); if (!r || r.y < q.y - 3 || seen[q.c + d + ',' + r.y]) continue; seen[q.c + d + ',' + r.y] = 1; list.push({ c: q.c + d, y: r.y, first: i ? q.first : q.c + d }); } }
    return best;
  }
  function worth(g, col) {
    var s = R.spot(g, col); if (!s) return -1; var b = { x: s.x, y: s.y, w: s.w, h: s.h, kind: g.hold }; g.blocks.push(b); var p = plan(g).y, up = null, i, v;
    for (i = 0; i < g.ledges.length; i++) if (g.ledges[i].y > g.y + 0.5) { up = g.ledges[i]; break; }
    v = p * 10 + (s.y + s.h) * 1.5; if (up) { var off = Math.max(up.a - 1 - s.x, s.x - up.b - 1, 0); v -= off * 6; if (g.hold === 'drum') v += Math.min(5, up.y - s.y - 1) * 4 - off * 8; } g.blocks.pop(); return v;
  }
  function pilot(g, dt, skill, rand) {
    var m = g.mind || (g.mind = { t: 0 }); m.t -= dt; if (m.t > 0 || g.over) return; m.t = skill.late;
    var me = g.x, i, o, want = null, danger = null;
    for (i = 0; i < g.air.length; i++) { o = g.air[i]; if (o.of - o.wait < skill.see && o.wait > 0) continue; if (o.bad && Math.abs(o.x - me) < o.w / 2 + 0.7) danger = o; else if (!o.bad && !g.hold && (!want || o.y < want.y)) want = o; }
    if (g.notes.length && g.notes[0].y > g.y - 0.5) { g.to = g.notes[0].gap + 0.5; return; }
    if (danger) { var side = me >= danger.x ? 1 : -1, x = danger.x + side * (danger.w / 2 + 1), r = R.reach(g, Math.floor(x), g.y); if (x < 0.4 || x > 8.6 || !r || r.y < g.y - 3) x = danger.x - side * (danger.w / 2 + 1); g.to = x; return; }
    if (g.hold) {
      var c = Math.floor(me), best = -1, at = null; for (i = c - 2; i <= c + 2; i++) { var v = worth(g, i) + rand() * 0.5; if (v > best) { best = v; at = i; } }
      if (rand() < skill.slip) at = c + (rand() < 0.5 ? 1 : -1); if (at !== null) R.put(g, at); return;
    }
    if (want) { g.to = want.x; return; }
    var p = plan(g); if (p.y > g.y + 0.5) { g.to = p.first + 0.5; return; }
    var up = null; for (i = 0; i < g.ledges.length; i++) if (g.ledges[i].y > g.y + 0.5) { up = g.ledges[i]; break; } if (up) g.to = Math.max(up.a + 0.5, Math.min(up.b + 0.5, me)); if (g.to !== null && Math.abs(g.to - me) < 0.1) g.to = null;
  }
  pilot.plan = plan; pilot.EASY = { see: 0.7, slip: 0.35, late: 0.35 }; pilot.GOOD = { see: 0.45, slip: 0.12, late: 0.16 }; pilot.HARD = { see: 0.2, slip: 0, late: 0.06 };
  if (typeof module !== 'undefined' && module.exports) module.exports = pilot; else root.Pilot = pilot;
})(typeof self !== 'undefined' ? self : this);
