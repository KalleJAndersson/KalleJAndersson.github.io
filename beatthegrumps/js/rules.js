/* Beat the Grumps rules, no DOM. One square is 1 long.
 * Grumps come to pull the plug on the party. Musicians along the road cheer them up, but only on
 * the beats they play. The music goes round in 8 beats, and when different instruments reach the
 * same grump on the same beat it is a chord, which works much better than the notes one by one. */
(function (root) {
  'use strict';
  var kit = typeof module !== 'undefined' && module.exports ? require('../../shared/actionkit.js') : root.ActionKit;
  var COLS = 8, ROWS = 10, LIVES = 5, BEATS = 8, REST = 12;
  var CHORD = [0, 1, 1.8, 2.8, 4, 5, 6];        // how much a note is worth by how many instruments play together
  var BAND = {
    drum: { name: 'Frog', plays: 'drums', cost: 40, beats: [0, 4], range: 1.75, dmg: 7, all: true },
    bells: { name: 'Mouse', plays: 'bells', cost: 35, beats: [0, 2, 4, 6], range: 2.5, dmg: 4.5 },
    trumpet: { name: 'Rooster', plays: 'trumpet', cost: 60, beats: [2, 6], range: 3.3, dmg: 13 },
    bass: { name: 'Bear', plays: 'bass', cost: 70, beats: [1, 4], range: 2.1, dmg: 5, all: true, slow: 1.3 },
    diva: { name: 'Cat', plays: 'song', cost: 90, beats: [3], range: 2.9, dmg: 10, two: true }
  };
  var UP = [1, 1.8, 3];                         // how strong level 1, 2 and 3 are
  // phones: headphones on, so single notes hardly reach it. hurt = how many lamps it puts out.
  var FOES = {
    grump: { hp: 24, sp: 0.75, pay: 8, hurt: 1 }, kid: { hp: 14, sp: 1.4, pay: 6, hurt: 1 }, phones: { hp: 34, sp: 0.7, pay: 12, hurt: 1, deaf: 0.12 },
    big: { hp: 95, sp: 0.48, pay: 20, hurt: 2 }, boss: { hp: 900, sp: 0.3, pay: 100, hurt: 5 }
  };
  // hard: times the hp of the grumps. way: the road. waves: kind*how many@seconds between, several with +
  var LEVELS = [
    { name: 'The garage', bpm: 104, coins: 110, hard: 1.9, band: ['drum', 'bells'], way: [[-0.6, 1.5], [6.5, 1.5], [6.5, 4.5], [1.5, 4.5], [1.5, 7.5], [6.5, 7.5], [6.5, 8.7]], waves: ['grump*5@2', 'grump*8@1.5', 'kid*8@1.1', 'grump*8@1.1+kid*8@0.8'] },
    { name: 'The backyard', bpm: 108, coins: 130, hard: 2.8, band: ['drum', 'bells', 'trumpet'], way: [[4.5, -0.6], [4.5, 2.5], [1.5, 2.5], [1.5, 6.5], [5.5, 6.5], [5.5, 8.7]], waves: ['grump*7@1.5', 'kid*10@0.9', 'big*2@4+grump*6@1', 'grump*10@0.9', 'big*4@3+kid*10@0.7'] },
    { name: 'The street', bpm: 112, coins: 150, hard: 3.6, band: ['drum', 'bells', 'trumpet', 'bass'], way: [[8.6, 1.5], [1.5, 1.5], [1.5, 3.5], [6.5, 3.5], [6.5, 6.5], [2.5, 6.5], [2.5, 8.7]], waves: ['grump*8@1.3', 'kid*14@0.7', 'big*4@2.6', 'grump*10@0.8+kid*10@0.6', 'big*5@2.2+grump*10@0.7'] },
    { name: 'The park', bpm: 100, coins: 170, hard: 3.6, band: ['drum', 'bells', 'trumpet', 'bass'], way: [[1.5, -0.6], [1.5, 7.5], [3.5, 7.5], [3.5, 1.5], [6.5, 1.5], [6.5, 8.7]], waves: ['grump*8@1.2', 'phones*4@2', 'phones*8@1.4', 'big*4@2.4+kid*10@0.7', 'phones*10@1.1+big*3@2.4'] },
    { name: 'The rooftop', bpm: 116, coins: 190, hard: 2.3, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[-0.6, 7.5], [2.5, 7.5], [2.5, 1.5], [5.5, 1.5], [5.5, 5.5], [6.5, 5.5], [6.5, 8.7]], waves: ['kid*12@0.9', 'phones*8@1.2', 'big*6@1.9', 'grump*16@0.6', 'phones*10@0.9+big*5@1.8', 'kid*24@0.4+big*4@2'] },
    { name: 'The harbour', bpm: 120, coins: 200, hard: 3.9, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[2.5, -0.6], [2.5, 1.5], [6.5, 1.5], [6.5, 3.5], [1.5, 3.5], [1.5, 5.5], [6.5, 5.5], [6.5, 7.5], [3.5, 7.5], [3.5, 8.7]], waves: ['grump*14@0.8', 'phones*12@0.9', 'big*8@1.6', 'kid*30@0.35', 'phones*14@0.7+big*6@1.6', 'big*12@1.2'] },
    { name: 'The castle', bpm: 96, coins: 200, hard: 1.8, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[8.6, 3.5], [4.5, 3.5], [4.5, 1.5], [1.5, 1.5], [1.5, 7.5], [5.5, 7.5], [5.5, 8.7]], waves: ['big*4@2.2', 'phones*12@0.8', 'kid*30@0.35', 'big*8@1.5+phones*8@0.9', 'grump*30@0.4', 'phones*18@0.6+big*8@1.4'] },
    { name: 'The big festival', bpm: 124, coins: 220, hard: 4.4, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[6.5, -0.6], [6.5, 2.5], [1.5, 2.5], [1.5, 4.5], [6.5, 4.5], [6.5, 6.5], [1.5, 6.5], [1.5, 8.7]], waves: ['grump*16@0.7', 'phones*14@0.8', 'big*10@1.4', 'kid*36@0.3', 'phones*16@0.6+big*8@1.4', 'kid*16@0.4+boss*1@1+phones*12@0.8'] }
  ];
  function key(x, y) { return x + ',' + y; }
  LEVELS.forEach(function (l) {
    l.path = kit.path(l.way); l.road = {};
    for (var s = 0; s < l.path.length; s += 0.25) { var p = l.path.at(s); l.road[key(Math.floor(p.x), Math.floor(p.y))] = true; }
    var e = l.way[l.way.length - 1]; l.goal = { x: e[0], y: 9.2 };
    [-1, 0, 1].forEach(function (d) { l.road[key(Math.floor(e[0]) + d, 9)] = true; });
  });
  function parse(w) { var out = []; w.split('+').forEach(function (g) { var m = /(\w+)\*(\d+)@([\d.]+)/.exec(g); for (var i = 0; i < Number(m[2]); i++) out.push([m[1], Number(m[3])]); }); return out; }

  function newRun(level) {
    var l = LEVELS[level];
    return { level: level, l: l, coins: l.coins, lives: LIVES, wave: 0, rest: 0, queue: [], gap: 0, band: [], foes: [], t: 0, beat: -1, beatT: 0, beatLen: 30 / l.bpm, bar: 0, score: 0, cheered: 0, bestChord: 0, over: false, won: false, stars: 0, events: [], ids: 0 };
  }
  function at(run, x, y) { return run.band.filter(function (m) { return m.x === x && m.y === y; })[0] || null; }
  function canBuild(run, x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS && !run.l.road[key(x, y)] && !at(run, x, y); }
  function build(run, kind, x, y) {
    var k = BAND[kind]; if (run.l.band.indexOf(kind) < 0 || !canBuild(run, x, y) || run.coins < k.cost) return null;
    run.coins -= k.cost; var m = { id: ++run.ids, kind: kind, x: x, y: y, shift: 0, up: 0, spent: k.cost, hit: 0, played: 0 };
    run.band.push(m); run.events.push({ type: 'build', m: m }); return m;
  }
  function plays(m, beat) { return BAND[m.kind].beats.indexOf((beat - m.shift + BEATS * 2) % BEATS) >= 0; }
  function shift(m, by) { m.shift = (m.shift + by + BEATS) % BEATS; }
  function upCost(m) { return m.up >= 2 ? 0 : Math.round(BAND[m.kind].cost * (m.up ? 1.6 : 0.9)); }
  function upgrade(run, m) { var c = upCost(m); if (!c || run.coins < c) return false; run.coins -= c; m.spent += c; m.up++; run.events.push({ type: 'up', m: m }); return true; }
  function sell(run, m) { run.coins += Math.floor(m.spent * 0.7); run.band.splice(run.band.indexOf(m), 1); }
  function start(run) {
    if (run.over || run.queue.length || run.foes.length || run.wave >= run.l.waves.length) return false;
    run.coins += Math.floor(run.rest); begin(run); return true;
  }
  function begin(run) { run.queue = parse(run.l.waves[run.wave++]); run.rest = 0; run.gap = 0.2; run.events.push({ type: 'wave', wave: run.wave, last: run.wave === run.l.waves.length }); }
  function foe(run, kind, s) { var h = FOES[kind], f = { id: ++run.ids, kind: kind, s: s || 0, hp: h.hp * power(run), full: h.hp * power(run), slow: 0, hit: 0, chord: 0, x: 0, y: 0 }; place(run, f); run.foes.push(f); return f; }
  function power(run) { return run.l.hard * (1 + Math.max(0, run.wave - 1) * 0.13); }
  function place(run, f) { var p = run.l.path.at(f.s); f.x = p.x; f.y = p.y; f.dx = p.dx; f.dy = p.dy; }
  function far(m, f) { return Math.hypot(m.x + 0.5 - f.x, m.y + 0.5 - f.y); }

  function step(run, dt) {
    if (run.over) return;
    run.t += dt; run.beatT += dt;
    while (run.beatT >= run.beatLen) { run.beatT -= run.beatLen; run.beat = (run.beat + 1) % BEATS; if (!run.beat) run.bar++; note(run); if (run.over) return; }
    if (run.rest > 0 && (run.rest -= dt) <= 0) begin(run);
    if (run.queue.length && (run.gap -= dt) <= 0) { var q = run.queue.shift(); foe(run, q[0]); run.gap = q[1]; }
    for (var i = run.foes.length - 1; i >= 0; i--) {
      var f = run.foes[i], h = FOES[f.kind];
      f.slow = Math.max(0, f.slow - dt); f.hit = Math.max(0, f.hit - dt);
      f.s += h.sp * (f.slow > 0 ? 0.5 : 1) * dt; place(run, f);
      if (f.s >= run.l.path.length) {
        run.lives = Math.max(0, run.lives - h.hurt); run.foes.splice(i, 1); run.events.push({ type: 'hurt', hurt: h.hurt });
        if (!run.lives) return end(run, false);
      }
    }
    clear(run);
  }
  function clear(run) {
    if (run.queue.length || run.foes.length || !run.wave || run.rest > 0 || run.over) return;
    if (run.wave >= run.l.waves.length) return end(run, true);
    run.rest = REST; var pay = 25 + run.wave * 5; run.coins += pay; run.events.push({ type: 'cleared', pay: pay });
  }
  // One beat: everybody who plays on it plays, and every grump adds up what reached it.
  function note(run) {
    var hits = [], who = run.band.filter(function (m) { return plays(m, run.beat); }), one = [];
    function add(m, f) {
      var k = BAND[m.kind], h = hits.filter(function (o) { return o.f === f; })[0]; if (!h) hits.push(h = { f: f, dmg: 0, kinds: [], n: 0 });
      h.dmg += k.dmg * UP[m.up]; if (h.kinds.indexOf(m.kind) < 0) { h.kinds.push(m.kind); h.n += k.two ? 2 : 1; }
      if (k.slow) f.slow = k.slow; m.hit = 1; run.events.push({ type: 'note', m: m, f: f });
    }
    who.forEach(function (m) {
      var k = BAND[m.kind]; m.played = 1; m.hit = 0;
      if (!k.all) { one.push(m); return; }
      run.foes.forEach(function (f) { if (far(m, f) <= k.range) add(m, f); });
    });
    // Those who play for one grump join in where a chord is already building, else for the first in line.
    one.forEach(function (m) {
      var best = null, top = -1;
      run.foes.forEach(function (f) {
        if (f.s < 0.3 || far(m, f) > BAND[m.kind].range) return;
        var h = hits.filter(function (o) { return o.f === f; })[0], v = f.s + (h && h.dmg < f.hp * 1.2 && h.kinds.indexOf(m.kind) < 0 ? 100 * h.n : 0) - (h && h.dmg >= f.hp ? 50 : 0);
        if (v > top) { top = v; best = f; }
      });
      if (best) add(m, best);
    });
    hits.forEach(function (h) {
      var f = h.f, dmg = h.dmg * CHORD[Math.min(6, h.n)], deaf = FOES[f.kind].deaf && h.n < 2;
      if (deaf) dmg *= FOES[f.kind].deaf;
      f.hp -= dmg; f.hit = 0.16; f.chord = h.n; if (h.n > 1) run.bestChord = Math.max(run.bestChord, h.n);
      run.events.push({ type: 'hit', f: f, chord: h.n, deaf: !!deaf, strong: dmg });
      if (f.hp > 0) return;
      var pay = FOES[f.kind].pay, pts = pay * 10 * Math.min(4, h.n); run.coins += pay; run.score += pts; run.cheered++;
      run.foes.splice(run.foes.indexOf(f), 1); run.events.push({ type: 'cheered', f: f, chord: h.n, points: pts, pay: pay });
    });
    run.events.push({ type: 'beat', beat: run.beat });
    clear(run);
  }
  function end(run, won) {
    run.over = true; run.won = won; if (won) { run.stars = run.lives === LIVES ? 3 : run.lives >= 3 ? 2 : 1; run.score += run.lives * 200; }
    run.events.push({ type: 'over' });
  }

  // A simple player for the title and the tests. tune: does it move everyone to the same beats?
  function bot(run, tune) {
    if (!run.spots) {
      run.spots = [];
      for (var x = 0; x < COLS; x++) for (var y = 0; y < ROWS; y++) if (canBuild(run, x, y)) { var n = 0; for (var s = 0; s < run.l.path.length; s += 0.25) { var p = run.l.path.at(s), d = Math.hypot(p.x - x - 0.5, p.y - y - 0.5); if (d < 1.8) n++; } run.spots.push({ x: x, y: y, n: n }); }
      run.spots.sort(function (a, b) { return b.n - a.n; });
    }
    var plan = ['drum', 'bells', 'trumpet', 'bass', 'diva', 'drum', 'trumpet', 'bells'].filter(function (k) { return run.l.band.indexOf(k) >= 0; }), kind = plan[run.band.length % plan.length], m;
    if (run.band.length >= 5) { var weak = run.band.filter(function (b) { return upCost(b); }).sort(function (a, b) { return a.up - b.up; })[0]; if (weak && run.band.length % 2 && run.coins >= upCost(weak)) { upgrade(run, weak); return; } if (weak && run.band.length % 2) return; }
    // stand close to the ones already there, so that notes can meet
    if (run.coins >= BAND[kind].cost) {
      var first = run.band[0], spot = run.spots.filter(function (q) { return canBuild(run, q.x, q.y); }).sort(function (a, b) { return val(b) - val(a); })[0];
      m = spot && build(run, kind, spot.x, spot.y);
      if (m && tune) shift(m, { drum: 0, bells: 0, trumpet: 2, bass: 0, diva: 1 }[kind]);
      if (m && tune === false) shift(m, { drum: 1, bells: 0, trumpet: 1, bass: 6, diva: 4 }[kind]);
    }
    function val(q) { return q.n - (first ? Math.hypot(q.x - first.x, q.y - first.y) * 2.2 : 0); }
  }
  var api = { COLS: COLS, ROWS: ROWS, LIVES: LIVES, BEATS: BEATS, BAND: BAND, FOES: FOES, LEVELS: LEVELS, CHORD: CHORD, newRun: newRun, step: step, start: start, build: build, canBuild: canBuild, at: at, plays: plays, shift: shift, upCost: upCost, upgrade: upgrade, sell: sell, foe: foe, note: note, parse: parse, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
