/* node afterhours/tools/bot.js [rounds] [id]
 * Can every tiny game be won, on every level and also when the night has become fast? A player with human hands (0.35 s
 * to understand, 1500 units a second, five taps a second) plays each of them, and one who does nothing must lose. */
'use strict';
const M = require('../js/micro.js');

// skill: { wait, speed, taps } in real seconds; pace: how fast the night runs
function play(id, L, seed, pace, skill, trace) {
  const s = M.make(id, L, seed), f = M.finger(), dt = 1 / 60; let x = 180, y = 400, down = false, t = 0, last = -9, stroke = null, held = 0;
  while (t < 60) {
    t += dt; const w = skill && t > skill.wait && !s.done ? s.m.bot(s) : null; let to = false;
    if (w && ('swipe' in w || 'flick' in w)) {       // a stroke of 90 units in 0.1 s, then a short rest
      if (!stroke && t - last > skill.taps * 1.1 && (w.swipe || w.flick)) { const v = w.flick || { L: { x: -90, y: 0 }, R: { x: 90, y: 0 }, U: { x: 0, y: -90 }, D: { x: 0, y: 90 } }[w.swipe]; stroke = { v, k: 0 }; x = 180; y = 400; }
      if (stroke) { x = 180 + stroke.v.x * stroke.k; y = 400 + stroke.v.y * stroke.k; to = stroke.k < 1; stroke.k += dt / 0.1; if (stroke.k > 1.01) { stroke = null; last = t; } }
    } else if (w) {
      if (/tap/.test(s.m.how)) { x = w.x; y = w.y; if (w.down && t - last > skill.taps) { to = true; held = 3; last = t; } else if (held-- > 0) to = true; }
      else { const d = Math.hypot(w.x - x, w.y - y), m = skill.speed * dt; if (d <= m) { x = w.x; y = w.y; } else { x += (w.x - x) * m / d; y += (w.y - y) * m / d; } to = w.down; }
    }
    down = to; M.step(s, dt * pace, f.feed(x, y, down)); if (trace) trace(s, f.p); s.ev.length = 0; if (s.done) return s;
  }
  return s;
}
const HANDS = { wait: 0.35, speed: 1500, taps: 0.2 };
module.exports = { play, HANDS };

if (require.main === module) {
  const n = Number(process.argv[2]) || 100, only = process.argv[3];
  console.log('won by a good player at pace 1, 1.5, 2 (level 1/2/3) and by nobody'.padEnd(12));
  M.LIST.concat(M.BOSSES).filter(m => !only || m.id === only).forEach(m => {
    const row = [1, 1.5, 2].map(pace => [1, 2, 3].map(L => { let w = 0; for (let i = 0; i < n; i++) if (play(m.id, L, i * 77 + L, pace, HANDS).done === 'win') w++; return String(Math.round(w * 100 / n)).padStart(3); }).join(' '));
    let idle = 0; for (let i = 0; i < n; i++) if (play(m.id, 1 + i % 3, i * 31 + 5, 1, null).done === 'win') idle++;
    console.log(m.id.padEnd(11), row.join('  |  '), ' idle', Math.round(idle * 100 / n));
  });
}
