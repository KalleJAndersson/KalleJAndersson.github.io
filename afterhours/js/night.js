/* After Hours: the night, without any drawing (also run by tests/). Which tiny game comes when, how fast, lives and points.
 *
 * Midnight is 00:00 and every round takes six minutes, so round 10 ends on the stroke of one: a boss. Round 60 is the
 * morning, and then it goes on. The night only ends when three lives are gone.
 *   var n = Night.create(seed); var r = n.next();   { n, id, L, seed, boss, pace, twist, faster, clock }
 *   n.done(won, nice)                               { points, life: -1 | 0 | 1, over, morning } */
(function (root) {
  'use strict';
  var M = typeof module === 'object' && module.exports ? require('./micro.js') : root.Micro;
  var LIVES = 3, HOUR = 10, MORNING = 60;
  // The first ones a new player meets, easy to understand at a glance.
  var FIRST = ['ice', 'bubble', 'duck', 'flapjack', 'doors', 'curling', 'pinball', 'grumps', 'moo', 'knock', 'sort', 'gnome', 'fossil', 'bang'];
  // Twists turn up from round 11. Games where the twist would hide what the player has to see are left out.
  var TWISTS = {
    flip: function (id) { return id !== 'shore' && id !== 'dice'; },
    dark: function (id) { return ['bubble', 'doors', 'moo', 'duck', 'sort', 'bang', 'flapjack', 'gnome', 'putt', 'wash', 'ice', 'knock', 'curling', 'quilt'].indexOf(id) >= 0; },
    small: function (id) { return ['paws', 'line', 'dermot', 'pipes', 'shore', 'bank', 'fossil', 'bear', 'duck'].indexOf(id) < 0; },
    cat: function (id) { return ['dermot', 'paws', 'bear', 'pipes', 'shore'].indexOf(id) < 0; }
  };
  function pace(n) { return 1 + 0.09 * Math.floor((n - 1) / 5); }
  function level(n) { return n <= 10 ? 1 : n <= 25 ? 2 : 3; }
  function clock(n) { var m = n * 6 % 1440, h = Math.floor(m / 60); return (h < 10 ? '0' : '') + h + ':' + (m % 60 < 10 ? '0' : '') + m % 60; }

  // o.fresh: a player's very first night starts with the easy ones
  function create(seed, o) {
    var r = M.rng(seed), bag = [], bosses = [], last = [], lastTwist = '', now = null;
    var g = { n: 0, lives: LIVES, score: 0, times: 1, bosses: 0, won: 0, row: 0, bestRow: 0, nice: 0, met: {} };
    function shuffled(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), q = l[i]; l[i] = l[j]; l[j] = q; } return l; }
    if (o && o.fresh) { bag = shuffled(FIRST); bag = shuffled(M.LIST.map(function (m) { return m.id; }).filter(function (id) { return bag.indexOf(id) < 0; })).concat(bag); }
    function draw() {
      if (!bag.length) { bag = shuffled(M.LIST.map(function (m) { return m.id; })); for (var i = 0; i < 6; i++) { var top = bag.length - 1; if (last.indexOf(bag[top]) < 0) break; bag.unshift(bag.pop()); } }
      var id = bag.pop(); last.push(id); if (last.length > 6) last.shift(); return id;
    }
    g.next = function () {
      g.n++; var boss = g.n % HOUR === 0, id, twist = '';
      if (boss) { if (!bosses.length) bosses = shuffled(M.BOSSES.map(function (m) { return m.id; })); id = bosses.pop(); }
      else {
        id = draw();
        if (g.n > 10 && r() < (g.n > 30 ? 0.42 : 0.26)) { var can = Object.keys(TWISTS).filter(function (t) { return t !== lastTwist && TWISTS[t](id); }); if (can.length) twist = lastTwist = can[Math.floor(r() * can.length)]; }
      }
      // a boss is long: it feels the speed of the night only half as much
      var p = pace(g.n); if (boss) p = 1 + (p - 1) * 0.5;
      now = { n: g.n, id: id, L: level(g.n), seed: Math.floor(r() * 1e9) + 1, boss: boss, pace: p, twist: twist, faster: g.n > 1 && pace(g.n) > pace(g.n - 1), clock: clock(g.n) };
      g.met[id] = true; return now;
    };
    g.done = function (won, nice) {
      var out = { points: 0, life: 0, over: false, morning: false };
      if (won) {
        g.won++; g.row++; g.bestRow = Math.max(g.bestRow, g.row); if (nice) g.nice++;
        out.points = ((now.boss ? 500 : 100) + (nice ? 50 : 0)) * g.times;
        if (now.boss) { g.bosses++; g.times++; if (g.lives < LIVES) { g.lives++; out.life = 1; } }
        if (g.n === MORNING) out.morning = true;
      } else { g.row = 0; g.lives--; out.life = -1; }
      g.score += out.points; out.over = g.lives <= 0; return out;
    };
    return g;
  }
  var api = { create: create, pace: pace, level: level, clock: clock, TWISTS: TWISTS, FIRST: FIRST, LIVES: LIVES, HOUR: HOUR, MORNING: MORNING };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Night = api;
})(typeof window === 'undefined' ? this : window);
