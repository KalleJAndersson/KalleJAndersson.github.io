/* Beat the Grumps rules, no DOM. One square is 1 long.
 * Grumps come to pull the plug on the party. Musicians along the road cheer them up, but only on
 * the beats they play. The music goes round in 8 beats, and when different instruments reach the
 * same grump on the same beat it is a chord, which works much better than the notes one by one. */
(function (root) {
  'use strict';
  var kit = typeof module !== 'undefined' && module.exports ? require('../../shared/actionkit.js') : root.ActionKit;
  var COLS = 8, ROWS = 10, LIVES = 5, BEATS = 8, REST = 12, DEAF = 0.12;
  var CHORD = [0, 1, 1.8, 2.8, 4, 5, 6];        // how much a note is worth by how many instruments play together
  var BAND = {
    drum: { name: 'Frog', plays: 'drums', cost: 40, beats: [0, 4], range: 1.75, dmg: 7, all: true },
    bells: { name: 'Mouse', plays: 'bells', cost: 35, beats: [0, 2, 4, 6], range: 2.5, dmg: 4.5 },
    trumpet: { name: 'Rooster', plays: 'trumpet', cost: 60, beats: [2, 6], range: 3.3, dmg: 13 },
    bass: { name: 'Bear', plays: 'bass', cost: 70, beats: [1, 4], range: 2.1, dmg: 5, all: true, slow: 1.3 },
    diva: { name: 'Cat', plays: 'song', cost: 90, beats: [3], range: 2.9, dmg: 10, two: true },
    crash: { name: 'Hedgehog', plays: 'cymbals', cost: 80, beats: [7], range: 1.8, dmg: 26, all: true }
  };
  var UP = [1, 1.8, 3];                         // how strong level 1, 2 and 3 are
  // hurt = how many lamps it puts out. need: fewer instruments than this at once hardly reach it (headphones,
  // the critic with a monocle). kids: jump out of the pram. moan: how much worse it makes the mood around it, each beat.
  var FOES = {
    grump: { hp: 24, sp: 0.75, pay: 8, hurt: 1 }, kid: { hp: 14, sp: 1.4, pay: 6, hurt: 1 }, phones: { hp: 34, sp: 0.7, pay: 12, hurt: 1, need: 2 },
    big: { hp: 95, sp: 0.48, pay: 20, hurt: 2 }, boss: { hp: 900, sp: 0.3, pay: 100, hurt: 5 },
    pram: { hp: 50, sp: 0.6, pay: 10, hurt: 2, kids: 3 }, critic: { hp: 42, sp: 0.55, pay: 18, hurt: 1, need: 3 }, moaner: { hp: 60, sp: 0.62, pay: 16, hurt: 1, moan: 0.03 },
    baron: { hp: 1000, sp: 0.28, pay: 120, hurt: 5, need: 2 }
  };
  // hard: times the hp of the grumps. way: the road (way2: a second one, they take turns). block: squares with
  // something in the way. waves: kind*how many@seconds between, several with +. tip: what is new here.
  var LEVELS = [
    { name: 'The garage', bpm: 104, coins: 110, hard: 1.9, band: ['drum', 'bells'], way: [[-0.6, 1.5], [6.5, 1.5], [6.5, 4.5], [1.5, 4.5], [1.5, 7.5], [6.5, 7.5], [6.5, 8.7]], waves: ['grump*5@2', 'grump*8@1.5', 'kid*8@1.1', 'grump*8@1.1+kid*8@0.8'] },
    { name: 'The backyard', bpm: 108, coins: 130, hard: 2.8, band: ['drum', 'bells', 'trumpet'], way: [[4.5, -0.6], [4.5, 2.5], [1.5, 2.5], [1.5, 6.5], [5.5, 6.5], [5.5, 8.7]], waves: ['grump*7@1.5', 'kid*10@0.9', 'big*2@4+grump*6@1', 'grump*10@0.9', 'big*4@3+kid*10@0.7'] },
    { name: 'The street', bpm: 112, coins: 150, hard: 3.6, band: ['drum', 'bells', 'trumpet', 'bass'], way: [[8.6, 1.5], [1.5, 1.5], [1.5, 3.5], [6.5, 3.5], [6.5, 6.5], [2.5, 6.5], [2.5, 8.7]], waves: ['grump*8@1.3', 'kid*14@0.7', 'big*4@2.6', 'grump*10@0.8+kid*10@0.6', 'big*5@2.2+grump*10@0.7'] },
    { name: 'The park', bpm: 100, coins: 170, hard: 3.6, band: ['drum', 'bells', 'trumpet', 'bass'], way: [[1.5, -0.6], [1.5, 7.5], [3.5, 7.5], [3.5, 1.5], [6.5, 1.5], [6.5, 8.7]], waves: ['grump*8@1.2', 'phones*4@2', 'phones*8@1.4', 'big*4@2.4+kid*10@0.7', 'phones*10@1.1+big*3@2.4'] },
    { name: 'The rooftop', bpm: 116, coins: 190, hard: 2.3, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[-0.6, 7.5], [2.5, 7.5], [2.5, 1.5], [5.5, 1.5], [5.5, 5.5], [6.5, 5.5], [6.5, 8.7]], waves: ['kid*12@0.9', 'phones*8@1.2', 'big*6@1.9', 'grump*16@0.6', 'phones*10@0.9+big*5@1.8', 'kid*24@0.4+big*4@2'] },
    { name: 'The harbour', bpm: 120, coins: 200, hard: 3.9, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[2.5, -0.6], [2.5, 1.5], [6.5, 1.5], [6.5, 3.5], [1.5, 3.5], [1.5, 5.5], [6.5, 5.5], [6.5, 7.5], [3.5, 7.5], [3.5, 8.7]], waves: ['grump*14@0.8', 'phones*12@0.9', 'big*8@1.6', 'kid*30@0.35', 'phones*14@0.7+big*6@1.6', 'big*12@1.2'] },
    { name: 'The castle', bpm: 96, coins: 200, hard: 1.8, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[8.6, 3.5], [4.5, 3.5], [4.5, 1.5], [1.5, 1.5], [1.5, 7.5], [5.5, 7.5], [5.5, 8.7]], waves: ['big*4@2.2', 'phones*12@0.8', 'kid*30@0.35', 'big*8@1.5+phones*8@0.9', 'grump*30@0.4', 'phones*18@0.6+big*8@1.4'] },
    { name: 'The big festival', bpm: 124, coins: 220, hard: 4.4, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[6.5, -0.6], [6.5, 2.5], [1.5, 2.5], [1.5, 4.5], [6.5, 4.5], [6.5, 6.5], [1.5, 6.5], [1.5, 8.7]], waves: ['grump*16@0.7', 'phones*14@0.8', 'big*10@1.4', 'kid*36@0.3', 'phones*16@0.6+big*8@1.4', 'kid*16@0.4+boss*1@1+phones*12@0.8'] },
    // --- On tour ---
    { name: 'The school', tip: 'Prams are full of kids!', bpm: 106, coins: 170, hard: 3.4, band: ['drum', 'bells', 'trumpet', 'bass'], way: [[-0.6, 2.5], [2.5, 2.5], [2.5, 0.5], [5.5, 0.5], [5.5, 5.5], [1.5, 5.5], [1.5, 7.5], [4.5, 7.5], [4.5, 8.7]], waves: ['grump*8@1.2', 'pram*3@3', 'kid*16@0.6', 'pram*5@2.2', 'pram*6@1.8+grump*8@0.8'] },
    { name: 'The beach', tip: 'New in the band: cymbals!', bpm: 118, coins: 190, hard: 3.15, band: ['drum', 'bells', 'trumpet', 'crash'], way: [[8.6, 1.5], [5.5, 1.5], [5.5, 3.5], [2.5, 3.5], [2.5, 1.5], [0.5, 1.5], [0.5, 6.5], [6.5, 6.5], [6.5, 8.7]], block: [[4, 1], [1, 3], [3, 5], [6, 4]], waves: ['grump*10@1', 'kid*18@0.5', 'big*5@2.2', 'pram*6@1.8', 'grump*16@0.55+big*4@1.8'] },
    { name: 'The train station', tip: 'Two roads!', bpm: 112, coins: 230, hard: 3.0, band: ['drum', 'bells', 'trumpet', 'bass', 'crash'], way: [[-0.6, 1.5], [2.5, 1.5], [2.5, 4.5], [4.5, 4.5], [4.5, 8.7]], way2: [[8.6, 2.5], [6.5, 2.5], [6.5, 6.5], [4.5, 6.5], [4.5, 8.7]], waves: ['grump*12@0.9', 'kid*20@0.5', 'phones*10@1.1', 'big*8@1.7', 'pram*8@1.5', 'phones*12@0.8+big*6@1.5'] },
    { name: 'The library', tip: 'Critics want 3 at once!', bpm: 90, coins: 220, hard: 3.5, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[3.5, -0.6], [3.5, 1.5], [0.5, 1.5], [0.5, 4.5], [6.5, 4.5], [6.5, 7.5], [2.5, 7.5], [2.5, 8.7]], block: [[5, 1], [6, 1], [3, 6], [4, 6]], waves: ['phones*8@1.3', 'critic*4@2.4', 'grump*16@0.7', 'critic*7@1.8', 'big*6@1.8+phones*8@0.9', 'critic*10@1.3+kid*12@0.6'] },
    { name: 'The ski slope', tip: 'Moaners spoil the mood around them!', bpm: 122, coins: 220, hard: 4.9, band: ['drum', 'bells', 'trumpet', 'bass', 'crash'], way: [[0.5, -0.6], [0.5, 1.5], [6.5, 1.5], [6.5, 3.5], [1.5, 3.5], [1.5, 6.5], [4.5, 6.5], [4.5, 8.7]], block: [[4, 0], [3, 2], [5, 5], [7, 6]], waves: ['kid*20@0.5', 'moaner*2@3+grump*8@0.8', 'big*6@1.8', 'grump*8@0.6+moaner*4@1.5+grump*8@0.6', 'phones*14@0.8', 'big*4@1.4+moaner*4@1.4+big*4@1.4'] },
    { name: 'The desert', tip: 'A short road and not much room', bpm: 98, coins: 260, hard: 1.65, band: ['bells', 'trumpet', 'bass', 'diva', 'crash'], way: [[8.6, 4.5], [5.5, 4.5], [5.5, 1.5], [2.5, 1.5], [2.5, 6.5], [3.5, 6.5], [3.5, 8.7]], block: [[4, 3], [1, 2], [6, 2], [1, 6], [5, 6], [3, 4]], waves: ['big*4@2.4', 'pram*6@1.8', 'critic*6@1.8', 'grump*22@0.5', 'moaner*5@1.6+phones*10@0.8', 'big*10@1.2+kid*16@0.4'] },
    { name: 'The jungle', bpm: 116, coins: 270, hard: 1.9, band: ['drum', 'trumpet', 'bass', 'diva', 'crash'], way: [[1.5, -0.6], [1.5, 3.5], [3.5, 3.5], [3.5, 6.5], [5.5, 6.5], [5.5, 8.7]], way2: [[6.5, -0.6], [6.5, 2.5], [4.5, 2.5], [4.5, 4.5], [6.5, 4.5], [6.5, 6.5], [5.5, 6.5], [5.5, 8.7]], block: [[0, 1], [3, 1], [1, 6], [7, 8]], waves: ['pram*6@1.8', 'kid*30@0.35', 'moaner*6@1.5+grump*10@0.6', 'phones*18@0.6', 'critic*10@1.3', 'pram*12@1', 'big*10@1.1+moaner*6@1.1'] },
    { name: 'The ice palace', tip: 'The Baron is coming. Only chords!', bpm: 124, coins: 250, hard: 5.0, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[-0.6, 0.5], [6.5, 0.5], [6.5, 2.5], [1.5, 2.5], [1.5, 5.5], [3.5, 5.5], [3.5, 4.5], [6.5, 4.5], [6.5, 7.5], [2.5, 7.5], [2.5, 8.7]], block: [[4, 1], [5, 6], [0, 7]], waves: ['phones*14@0.8', 'critic*8@1.5', 'big*10@1.2', 'pram*10@1.2', 'moaner*6@1.2+phones*14@0.6', 'kid*20@0.35+baron*1@1+critic*8@1.4'] },
    // --- World stars ---
    { name: 'The ferry', bpm: 108, coins: 240, hard: 2.0, band: ['drum', 'bells', 'trumpet', 'diva', 'crash'], way: [[2.5, -0.6], [2.5, 2.5], [5.5, 2.5], [5.5, 0.5], [7.5, 0.5], [7.5, 5.5], [0.5, 5.5], [0.5, 7.5], [5.5, 7.5], [5.5, 8.7]], block: [[4, 1], [3, 4], [5, 4]], waves: ['grump*14@0.8', 'pram*8@1.4', 'phones*16@0.7', 'big*8@1.4+moaner*4@1.4', 'critic*10@1.2', 'kid*40@0.25+pram*8@1.1'] },
    { name: 'The market', tip: 'Two roads that cross', bpm: 114, coins: 280, hard: 5.2, band: ['drum', 'bells', 'trumpet', 'bass', 'crash'], way: [[-0.6, 2.5], [6.5, 2.5], [6.5, 5.5], [3.5, 5.5], [3.5, 8.7]], way2: [[4.5, -0.6], [4.5, 4.5], [1.5, 4.5], [1.5, 7.5], [3.5, 7.5], [3.5, 8.7]], block: [[2, 0], [6, 0], [5, 7], [0, 6]], waves: ['kid*30@0.35', 'big*8@1.5', 'phones*20@0.55', 'moaner*8@1.2+pram*6@1.4', 'grump*36@0.35', 'big*14@0.9', 'critic*12@1+pram*8@1'] },
    { name: 'The museum', bpm: 92, coins: 290, hard: 2.75, band: ['bells', 'trumpet', 'bass', 'diva', 'crash'], way: [[8.6, 0.5], [0.5, 0.5], [0.5, 3.5], [4.5, 3.5], [4.5, 5.5], [1.5, 5.5], [1.5, 8.7]], block: [[3, 2], [6, 2], [3, 7], [6, 5], [6, 7]], waves: ['critic*6@1.6', 'big*8@1.4', 'moaner*8@1.2+phones*12@0.7', 'critic*14@1', 'pram*12@1', 'critic*8@1+moaner*4@1+critic*8@1'] },
    { name: 'The fairground', bpm: 128, coins: 290, hard: 1.5, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[-0.6, 4.5], [1.5, 4.5], [1.5, 1.5], [3.5, 1.5], [3.5, 6.5], [4.5, 6.5], [4.5, 8.7]], way2: [[8.6, 4.5], [6.5, 4.5], [6.5, 1.5], [4.5, 1.5], [4.5, 8.7]], block: [[2, 3], [5, 3], [2, 7], [6, 7]], waves: ['kid*40@0.28', 'pram*12@1.1', 'phones*24@0.5', 'moaner*8@1+big*8@1.1', 'critic*14@0.9', 'grump*50@0.25', 'big*16@0.8+kid*30@0.25'] },
    { name: 'The volcano', tip: 'Hardly any room here', bpm: 102, coins: 320, hard: 2.95, band: ['drum', 'trumpet', 'bass', 'diva', 'crash'], way: [[4.5, -0.6], [4.5, 1.5], [1.5, 1.5], [1.5, 4.5], [5.5, 4.5], [5.5, 6.5], [2.5, 6.5], [2.5, 8.7]], block: [[0, 2], [2, 0], [3, 3], [3, 5], [6, 3], [6, 6], [0, 6], [6, 1]], waves: ['big*8@1.4', 'phones*22@0.5', 'pram*12@1', 'moaner*10@0.9+grump*16@0.4', 'critic*16@0.8', 'big*18@0.7', 'moaner*6@0.8+critic*10@0.8+pram*8@0.9'] },
    { name: 'The theatre', tip: 'No drummer tonight', bpm: 96, coins: 300, hard: 2.4, band: ['bells', 'trumpet', 'bass', 'diva'], way: [[-0.6, 6.5], [1.5, 6.5], [1.5, 3.5], [0.5, 3.5], [0.5, 0.5], [6.5, 0.5], [6.5, 2.5], [3.5, 2.5], [3.5, 5.5], [6.5, 5.5], [6.5, 8.7]], block: [[2, 1], [5, 4], [4, 7]], waves: ['grump*24@0.5', 'critic*10@1.2', 'moaner*10@0.9+phones*14@0.6', 'pram*14@0.9', 'big*16@0.8', 'critic*20@0.7', 'baron*1@4+moaner*8@1+kid*20@0.35'] },
    { name: 'The moon', bpm: 86, coins: 330, hard: 2.0, band: ['drum', 'bells', 'bass', 'diva', 'crash'], way: [[0.5, -0.6], [0.5, 4.5], [2.5, 4.5], [2.5, 7.5], [4.5, 7.5], [4.5, 8.7]], way2: [[7.5, -0.6], [7.5, 2.5], [3.5, 2.5], [3.5, 5.5], [6.5, 5.5], [6.5, 7.5], [4.5, 7.5], [4.5, 8.7]], block: [[2, 1], [5, 1], [1, 6], [5, 4]], waves: ['phones*24@0.5', 'pram*14@0.9', 'big*16@0.8', 'moaner*12@0.8+critic*8@0.9', 'kid*60@0.18', 'critic*20@0.7', 'big*12@0.7+moaner*8@0.7+big*12@0.7'] },
    { name: 'The world finale', tip: 'Both big bosses. Play like stars!', bpm: 126, coins: 320, hard: 5.3, band: ['drum', 'bells', 'trumpet', 'diva', 'crash'], way: [[1.5, -0.6], [1.5, 1.5], [6.5, 1.5], [6.5, 3.5], [0.5, 3.5], [0.5, 5.5], [5.5, 5.5], [5.5, 7.5], [3.5, 7.5], [3.5, 8.7]], block: [[3, 0], [4, 2], [3, 4], [7, 6]], waves: ['grump*30@0.4', 'pram*14@0.9', 'critic*16@0.8', 'moaner*10@0.8+big*12@0.8', 'phones*40@0.3', 'boss*1@6+kid*30@0.3', 'baron*1@5+critic*10@0.9+pram*8@1'] }
  ];
  function key(x, y) { return x + ',' + y; }
  LEVELS.forEach(function (l) {
    l.paths = [l.way].concat(l.way2 ? [l.way2] : []).map(kit.path); l.path = l.paths[0]; l.road = {}; l.full = {};
    l.longest = Math.max.apply(null, l.paths.map(function (p) { return p.length; }));
    l.paths.forEach(function (path) { for (var s = 0; s < path.length; s += 0.25) { var p = path.at(s); l.road[key(Math.floor(p.x), Math.floor(p.y))] = true; } });
    (l.block || []).forEach(function (b) { l.full[key(b[0], b[1])] = true; });
    var e = l.way[l.way.length - 1]; l.goal = { x: e[0], y: 9.2 };
    [-1, 0, 1].forEach(function (d) { l.road[key(Math.floor(e[0]) + d, 9)] = true; });
  });
  function parse(w) { var out = []; w.split('+').forEach(function (g) { var m = /(\w+)\*(\d+)@([\d.]+)/.exec(g); for (var i = 0; i < Number(m[2]); i++) out.push([m[1], Number(m[3])]); }); return out; }

  function newRun(level) {
    var l = LEVELS[level];
    return { level: level, l: l, coins: l.coins, lives: LIVES, wave: 0, rest: 0, queue: [], gap: 0, band: [], foes: [], t: 0, beat: -1, beatT: 0, beatLen: 30 / l.bpm, bar: 0, score: 0, cheered: 0, bestChord: 0, over: false, won: false, stars: 0, events: [], ids: 0, sent: 0 };
  }
  function at(run, x, y) { return run.band.filter(function (m) { return m.x === x && m.y === y; })[0] || null; }
  function canBuild(run, x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS && !run.l.road[key(x, y)] && !run.l.full[key(x, y)] && !at(run, x, y); }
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
  // way: which road, 0 or 1
  function foe(run, kind, s, way) { var h = FOES[kind], f = { id: ++run.ids, kind: kind, s: s || 0, way: way || 0, hp: h.hp * power(run), full: h.hp * power(run), slow: 0, hit: 0, chord: 0, x: 0, y: 0 }; place(run, f); run.foes.push(f); return f; }
  function power(run) { return run.l.hard * (1 + Math.max(0, run.wave - 1) * 0.13); }
  function place(run, f) { var p = run.l.paths[f.way].at(f.s); f.x = p.x; f.y = p.y; f.dx = p.dx; f.dy = p.dy; }
  function far(m, f) { return Math.hypot(m.x + 0.5 - f.x, m.y + 0.5 - f.y); }

  function step(run, dt) {
    if (run.over) return;
    run.t += dt; run.beatT += dt;
    while (run.beatT >= run.beatLen) { run.beatT -= run.beatLen; run.beat = (run.beat + 1) % BEATS; if (!run.beat) run.bar++; note(run); if (run.over) return; }
    if (run.rest > 0 && (run.rest -= dt) <= 0) begin(run);
    if (run.queue.length && (run.gap -= dt) <= 0) { var q = run.queue.shift(); foe(run, q[0], 0, run.sent++ % run.l.paths.length); run.gap = q[1]; }
    for (var i = run.foes.length - 1; i >= 0; i--) {
      var f = run.foes[i], h = FOES[f.kind];
      f.slow = Math.max(0, f.slow - dt); f.hit = Math.max(0, f.hit - dt);
      f.s += h.sp * (f.slow > 0 ? 0.5 : 1) * dt; place(run, f);
      if (f.s >= run.l.paths[f.way].length) {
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
    var hits = [], out = [], who = run.band.filter(function (m) { return plays(m, run.beat); }), one = [];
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
        var h = hits.filter(function (o) { return o.f === f; })[0], v = f.s + run.l.longest - run.l.paths[f.way].length + (h && h.dmg < f.hp * 1.2 && h.kinds.indexOf(m.kind) < 0 ? 100 * h.n : 0) - (h && h.dmg >= f.hp ? 50 : 0);
        if (v > top) { top = v; best = f; }
      });
      if (best) add(m, best);
    });
    hits.forEach(function (h) {
      var f = h.f, dmg = h.dmg * CHORD[Math.min(6, h.n)], need = FOES[f.kind].need || 1, deaf = h.n < need;
      if (deaf) dmg *= DEAF;
      f.hp -= dmg; f.hit = 0.16; f.chord = h.n; if (h.n > 1) run.bestChord = Math.max(run.bestChord, h.n);
      run.events.push({ type: 'hit', f: f, chord: h.n, deaf: deaf && need, strong: dmg });
      if (f.hp > 0) return;
      var pay = FOES[f.kind].pay, pts = pay * 10 * Math.min(4, h.n); run.coins += pay; run.score += pts; run.cheered++;
      run.foes.splice(run.foes.indexOf(f), 1); run.events.push({ type: 'cheered', f: f, chord: h.n, points: pts, pay: pay });
      if (FOES[f.kind].kids) out.push(f);
    });
    out.forEach(function (f) { for (var i = 0; i < FOES[f.kind].kids; i++) foe(run, 'kid', Math.max(0, f.s - i * 0.4), f.way); });
    run.foes.forEach(function (m) {
      var moan = FOES[m.kind].moan; if (!moan) return;
      run.foes.forEach(function (f) { if (f !== m && !FOES[f.kind].moan && f.hp < f.full && Math.hypot(f.x - m.x, f.y - m.y) < 1.7) f.hp = Math.min(f.full, f.hp + f.full * moan * (f.full > 1500 ? 0.2 : 1)); });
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
      for (var x = 0; x < COLS; x++) for (var y = 0; y < ROWS; y++) if (canBuild(run, x, y)) { var n = 0; run.l.paths.forEach(function (path) { for (var s = 0; s < path.length; s += 0.25) { var p = path.at(s), d = Math.hypot(p.x - x - 0.5, p.y - y - 0.5); if (d < 1.8) n++; } }); run.spots.push({ x: x, y: y, n: n }); }
      run.spots.sort(function (a, b) { return b.n - a.n; });
    }
    var plan = ['drum', 'bells', 'trumpet', 'crash', 'bass', 'diva', 'drum', 'trumpet', 'bells'].filter(function (k) { return run.l.band.indexOf(k) >= 0; }), kind = plan[run.band.length % plan.length], m;
    if (run.band.length >= 5) { var weak = run.band.filter(function (b) { return upCost(b); }).sort(function (a, b) { return a.up - b.up; })[0]; if (weak && run.band.length % 2 && run.coins >= upCost(weak)) { upgrade(run, weak); return; } if (weak && run.band.length % 2) return; }
    // stand close to the ones already there, so that notes can meet
    if (run.coins >= BAND[kind].cost) {
      var first = run.band[0], spot = run.spots.filter(function (q) { return canBuild(run, q.x, q.y); }).sort(function (a, b) { return val(b) - val(a); })[0];
      m = spot && build(run, kind, spot.x, spot.y);
      if (m && tune) shift(m, { drum: 0, bells: 0, trumpet: 2, bass: 0, diva: 1, crash: 5 }[kind]);
      if (m && tune === false) shift(m, { drum: 1, bells: 0, trumpet: 1, bass: 6, diva: 4, crash: 4 }[kind]);
    }
    function val(q) { return q.n - (first ? Math.hypot(q.x - first.x, q.y - first.y) * 2.2 : 0); }
  }
  var api = { COLS: COLS, ROWS: ROWS, LIVES: LIVES, BEATS: BEATS, BAND: BAND, FOES: FOES, LEVELS: LEVELS, CHORD: CHORD, newRun: newRun, step: step, start: start, build: build, canBuild: canBuild, at: at, plays: plays, shift: shift, upCost: upCost, upgrade: upgrade, sell: sell, foe: foe, note: note, parse: parse, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
