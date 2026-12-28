/* Moles in Disguise: the rules, no DOM. Somebody pops up in one of SPOTS pots: a neighbour, or a mole dressed up as one.
 * Bop the moles, leave the neighbours alone. A mole that gets away takes one of the five prize vegetables, and a bopped neighbour wants one
 * as a plaster. No vegetables, no garden show. Moles come digging, and the bump they push along can be seen before they pop up.
 * Neighbours left in peace fill the magnifying glass, and for a while it shows every mole there is.
 * The whole morning is planned ahead from the seed, with its pots and times, so everyone who plays a daily or a duel meets the same visitors. */
(function (root) {
  'use strict';
  var STEP = 1 / 60, SPOTS = 12, VEG = 5, LENS = 6, SHOWN = 7, DIG = 0.85, KINDS = ['dog', 'cat', 'pig', 'sheep', 'owl', 'bear', 'duck'], FROM = [1, 1, 2, 3, 4, 6, 7], TELLS = ['nose', 'claws', 'teeth', 'chin', 'loot'];
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function newGame(seed) {
    return { seed: seed, t: 0, wave: 0, rest: 1.2, clock: 0, plan: [], out: [], veg: [0, 1, 2, 3, 4], score: 0, combo: 0, top: 1, lens: 0, shown: 0, moles: 0, best: 0, run: 0, spared: 0, wrong: 0, bosses: 0, clean: 0, hurt: false, boss: null, end: 0, id: 0, events: [], over: false };
  }
  // x2 after 4 in a row, x3 after 12, x4 after 24, and so on without an end.
  function mult(g) { var n = 1; while (2 * n * (n + 1) <= g.combo) n++; return n; }
  function stay(w) { return Math.max(0.62, 2.05 * Math.pow(0.935, w - 1)); }
  function gap(w) { return Math.max(0.2, 1.0 * Math.pow(0.915, w - 1)); }

  function wave(g) {
    g.wave++; var w = g.wave, r = rng((g.seed + w * 7919) >>> 0), n = 9 + Math.min(40, w * 3), open = KINDS.filter(function (k, i) { return FROM[i] <= w; }), fresh = KINDS.filter(function (k, i) { return FROM[i] === w && w > 1; })[0] || null, t = 1.9, busy = [], i, same = 0, last = null;
    for (i = 0; i < SPOTS; i++) busy.push(-9); g.plan = []; g.clock = 0; g.hurt = false; g.boss = null;
    for (i = 0; i < n; i++) {
      var mole = i === 0 ? false : i === 1 ? true : r() < 0.56; if (mole === last) { if (++same > 3) { mole = !mole; same = 0; } } else same = 0; last = mole;
      var up = stay(w) * (0.88 + r() * 0.24), kind = fresh && i < 2 ? fresh : open[Math.floor(r() * open.length)], q = !mole ? 0 : w === 1 ? 0 : Math.max(0, Math.min(3, Math.floor(r() * 1.7 + (w - 1) * 0.42))), spot = Math.floor(r() * SPOTS), tries = 0; while (busy[spot] > t - DIG - 0.45 && tries++ < SPOTS) spot = (spot + 5) % SPOTS; if (tries > SPOTS) { t += 0.4; i--; last = null; continue; }
      var o = { id: 0, spot: spot, from: (spot + (r() < 0.5 ? 1 : SPOTS - 1)) % SPOTS, kind: kind, mole: mole, q: q, tells: [], pot: mole && w > 3 && r() < 0.16, at: t, up: up, dig: mole && (w < 4 || r() < 0.85 - Math.min(0.45, w * 0.03)), state: 'wait' }; if (o.pot) o.up *= 1.25; o.hp = o.pot ? 2 : 1;
      if (mole && q > 1) { var a = Math.floor(r() * TELLS.length); o.tells = [TELLS[a]]; if (q === 2) o.tells.push(TELLS[(a + 1 + Math.floor(r() * (TELLS.length - 1))) % TELLS.length]); }
      busy[spot] = t + o.up; g.plan.push(o); t += gap(w) * (0.6 + r() * 0.8) + (r() < 0.2 && w > 2 ? -gap(w) * 0.45 : 0) + 0.12;
    }
    if (w % 5 === 0) { var spots = []; for (i = 0; i < 40; i++) spots.push(Math.floor(r() * SPOTS)); g.boss = { hp: 3 + Math.floor(w / 5), max: 3 + Math.floor(w / 5), spots: spots, i: 0, at: t * 0.35, up: Math.max(0.72, 1.45 - w * 0.03), left: 9 + w * 0.2, state: 'wait' }; }
    g.end = t; g.events.push({ type: 'wave', n: w, fresh: fresh, boss: !!g.boss });
  }
  function lose(g, why, spot) { g.hurt = true; var v = g.veg.pop(); g.events.push({ type: 'veg', why: why, veg: v, spot: spot, left: g.veg.length }); if (!g.veg.length) { g.over = true; g.events.push({ type: 'over' }); } }
  function free(g, spot) { return !g.out.some(function (o) { return o.spot === spot && (o.state === 'up' || o.state === 'dig'); }) && !(g.boss && g.boss.state === 'up' && g.boss.spot === spot); }

  function step(g, dt) {
    if (g.over) return; g.t += dt; g.shown = Math.max(0, g.shown - dt);
    if (g.rest > 0) { g.rest -= dt; if (g.rest <= 0) wave(g); return; }
    g.clock += dt; var i, o;
    while (g.plan.length && g.clock >= g.plan[0].at - (g.plan[0].dig ? DIG : 0)) { o = g.plan.shift(); o.id = ++g.id; o.state = o.dig ? 'dig' : 'up'; o.t = o.dig ? -DIG : 0; g.out.push(o); g.events.push({ type: o.dig ? 'dig' : 'pop', spot: o.spot, mole: o.mole }); }
    for (i = g.out.length - 1; i >= 0; i--) {
      o = g.out[i]; o.t += dt; if (o.state === 'dig' && o.t >= 0) { o.state = 'up'; g.events.push({ type: 'pop', spot: o.spot, mole: true }); }
      if (o.state === 'up' && o.t >= o.up) {
        if (o.mole) { o.state = 'away'; o.gone = 0; g.combo = Math.floor(g.combo / 2); g.run = 0; g.events.push({ type: 'escape', spot: o.spot, kind: o.kind }); lose(g, 'stolen', o.spot); if (g.over) return; }
        else { o.state = 'bye'; o.gone = 0; g.spared++; if (!g.shown && ++g.lens >= LENS) { g.lens = 0; g.shown = SHOWN; g.events.push({ type: 'lens' }); } g.events.push({ type: 'bye', spot: o.spot }); }
      } else if (o.state === 'hit' || o.state === 'away' || o.state === 'bye') { o.gone += dt; if (o.gone > (o.state === 'bye' ? 0.2 : 0.75)) g.out.splice(i, 1); }
    }
    if (g.boss && g.boss.state !== 'done') boss(g, dt);
    if (!g.plan.length && !g.out.length && (!g.boss || g.boss.state === 'done')) {
      var pts = 50 * g.wave * (g.hurt ? 1 : 2), grew = !g.hurt && g.veg.length < VEG; g.score += pts; if (!g.hurt) g.clean++; if (grew) for (i = 0; i < VEG; i++) if (g.veg.indexOf(i) < 0) { g.veg.push(i); break; }
      g.events.push({ type: 'clear', n: g.wave, points: pts, clean: !g.hurt, grew: grew }); g.rest = 1.5;
    }
  }
  // The Molefather: comes up again and again until he has been bopped enough, or walks off with two vegetables.
  function boss(g, dt) {
    var b = g.boss; if (b.state === 'wait') { if (g.clock < b.at) return; b.state = 'dig'; b.t = -DIG; b.from = b.spots[39]; b.spot = place(g, b); g.events.push({ type: 'boss', spot: b.spot }); return; }
    b.t += dt; b.left -= dt; if (b.state === 'hit') { if (b.t > 0.45) next(g, b); return; }
    if (b.state === 'dig') { if (b.t >= 0) { b.state = 'up'; g.events.push({ type: 'pop', spot: b.spot, mole: true, boss: true }); } return; }
    if (b.t >= b.up) { if (b.left <= 0) { b.state = 'done'; g.combo = Math.floor(g.combo / 2); g.events.push({ type: 'escape', spot: b.spot, boss: true }); lose(g, 'stolen', b.spot); if (!g.over) lose(g, 'stolen', b.spot); } else next(g, b); }
  }
  function next(g, b) { b.from = b.spot; b.i++; b.spot = place(g, b); b.state = 'dig'; b.t = -DIG * 0.7; g.events.push({ type: 'dig', spot: b.spot }); }
  function place(g, b) { for (var k = 0; k < SPOTS; k++) { var s = (b.spots[b.i % 40] + k * 5) % SPOTS; if (s !== b.spot && free(g, s) && !g.plan.some(function (o) { return o.spot === s && o.at < g.clock + 2.6; })) return s; } return b.spots[b.i % 40]; }

  // The mallet comes down on a pot, now. Returns what it hit: 'mole', 'crack', 'boss', 'friend', 'miss' or '' (somebody already on the way down).
  function bop(g, spot) {
    if (g.over || g.rest > 0) return ''; var o = null, i, b = g.boss, pts, m = mult(g); for (i = 0; i < g.out.length; i++) if (g.out[i].spot === spot && g.out[i].state === 'up') o = g.out[i];
    if (!o && b && b.state === 'up' && b.spot === spot) {
      b.hp--; g.combo++; g.run++; g.best = Math.max(g.best, g.run); pts = 50 * m; g.score += pts; b.t = 0;
      if (b.hp <= 0) { b.state = 'done'; g.bosses++; g.moles++; pts += 300 * m; g.score += 300 * m; g.events.push({ type: 'bossdown', spot: spot, points: pts }); } else { b.state = 'hit'; g.events.push({ type: 'bosshit', spot: spot, points: pts, hp: b.hp }); } more(g, m); return 'boss';
    }
    if (!o) { if (g.out.some(function (q) { return q.spot === spot && q.state !== 'dig'; }) || (b && b.spot === spot && b.state === 'hit')) return ''; g.combo = Math.floor(g.combo * 0.6); g.run = 0; g.events.push({ type: 'miss', spot: spot }); return 'miss'; }
    if (!o.mole) { o.state = 'hit'; o.gone = 0; g.combo = 0; g.run = 0; g.wrong++; g.events.push({ type: 'friend', spot: spot, kind: o.kind }); lose(g, 'friend', spot); return 'friend'; }
    if (--o.hp > 0) { o.up += 0.25; o.crack = o.t; g.events.push({ type: 'crack', spot: spot }); return 'crack'; }
    o.state = 'hit'; o.gone = 0; var quick = Math.max(0, 1 - o.t / o.up); pts = Math.round((10 + 5 * o.q + (o.pot ? 10 : 0)) * (1 + quick)) * m; g.score += pts; g.combo++; g.run++; g.moles++; g.best = Math.max(g.best, g.run);
    g.events.push({ type: 'mole', spot: spot, kind: o.kind, q: o.q, points: pts, quick: quick > 0.62 }); more(g, m); return 'mole';
  }
  function more(g, m) { if (mult(g) > m) { g.top = Math.max(g.top, mult(g)); g.events.push({ type: 'more', mult: mult(g) }); } }

  // ---------- a computer player: sharp 0..1 how fast it sees and how seldom it is fooled ----------
  function bot(g, sharp, r) {
    if (g.over || g.rest > 0) return; r = r || Math.random; var o = g.bot || (g.bot = { free: 0, seen: {} }), i, q, b = g.boss, pick = null; if (g.t < o.free) return;
    for (i = 0; i < g.out.length; i++) {
      q = g.out[i]; if (q.state !== 'up') continue; var s = o.seen[q.id]; if (!s) { var hard = q.mole ? q.q / 3 : Math.min(1, g.wave / 8), sure = 1 - (1 - sharp) * (0.03 + 0.17 * hard) * (q.dig && q.mole ? 0.7 : 1) * (g.shown ? 0.1 : 1); s = o.seen[q.id] = { at: g.t + 0.27 + (0.12 + 0.12 * hard) * (0.5 + r()) + (1 - sharp) * (0.18 + r() * 0.3), yes: r() < sure ? q.mole : !q.mole }; if (r() < (1 - sharp) * 0.03) s.yes = false; }
      if (s.yes && g.t >= s.at && (!pick || q.up - q.t < pick.left)) pick = { spot: q.spot, left: q.up - q.t };
    }
    if (!pick && b && b.state === 'up' && b.t > 0.3 + (1 - sharp) * 0.35) pick = { spot: b.spot };
    if (pick) { bop(g, pick.spot); o.free = g.t + 0.15 + (1 - sharp) * 0.16; }
  }

  var api = { STEP: STEP, SPOTS: SPOTS, VEG: VEG, LENS: LENS, SHOWN: SHOWN, DIG: DIG, KINDS: KINDS, TELLS: TELLS, rng: rng, newGame: newGame, mult: mult, stay: stay, gap: gap, wave: wave, step: step, bop: bop, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
