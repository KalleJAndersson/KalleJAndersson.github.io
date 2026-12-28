/* Brass Dismissed: the rules, no DOM. A marching band comes down a staircase of ROWS steps and LANES lanes, and a baby sleeps at the bottom.
 * Pillows are thrown on the beat: one per beat, and one that is out of time falls short. The band only moves between two beats, so nothing
 * changes while a player throws. Every instrument does something for as long as anyone plays it:
 *   trumpet nothing more, drum everybody comes twice as fast, tuba takes two hits, cymbals stop a pillow on the fourth beat,
 *   trombone slides two steps at a time, flute makes the rows sway sideways.
 * From wave ENCORE on the band comes twice as fast with or without a drum.
 * Everything random comes from the seed, so a daily has the same band for everyone. */
(function (root) {
  'use strict';
  var STEP = 1 / 120, LANES = 5, ROWS = 9, ENCORE = 10, HEARTS = 3, FULL = 8, KINDS = ['trumpet', 'drum', 'tuba', 'cymbal', 'trombone', 'flute'], FROM = { trumpet: 1, drum: 1, tuba: 2, cymbal: 3, trombone: 4, flute: 5 };
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function tempo(wave) { return wave < 2 ? 92 : Math.min(182, 92 + (wave - 1) * 6) + Math.max(0, wave - 16) * 2; }

  function newGame(seed, lag) {
    return { r: rng(seed), pos: -4, bpm: tempo(1), wave: 0, score: 0, hearts: HEARTS, combo: 0, top: 1, band: [], rows: [], bird: null, birdAt: 0, hush: 0, last: -99, lag: lag || 0, t: 0, quiet: 0, sway: 1,
      thrown: 0, perfect: 0, run: 0, bestRun: 0, out: 0, birds: 0, clean: 0, woke: false, parts: {}, id: 0, events: [], over: false };
  }
  // The multiplier: x2 after 10 in a row, x3 after 30, x4 after 60, and so on without an end.
  function mult(g) { var n = 1; while (5 * n * (n + 1) <= g.combo) n++; return n; }
  function spb(g) { return 60 / g.bpm; }
  function good(g) { return Math.min(0.15, spb(g) * 0.3); }
  function fine(g) { return Math.min(0.06, spb(g) * 0.13); }
  function playing(g, kind) { return g.band.some(function (m) { return m.kind === kind; }); }
  function at(g, lane, row) { for (var i = 0; i < g.band.length; i++) if (g.band[i].lane === lane && g.band[i].row === row) return g.band[i]; return null; }
  function add(g, kind, lane, row) { var m = { id: ++g.id, kind: kind, lane: lane, row: row, hp: kind === 'tuba' ? 2 : 1, moved: g.pos, fromLane: lane, fromRow: row - 1, hit: -9 }; g.band.push(m); g.parts[kind] = true; return m; }
  function closed(g) { var b = Math.floor(g.pos + 0.5) % 4; return (b + 4) % 4 === 3; }      // the cymbals are together around every fourth beat

  function wave(g) {
    g.wave++; g.bpm = tempo(g.wave); g.woke = false; g.parts = {}; g.rows = [];
    var n = 4 + g.wave, open = KINDS.filter(function (k) { return FROM[k] <= g.wave; }), fresh = open.filter(function (k) { return FROM[k] === g.wave && g.wave > 1; })[0], i, l;
    for (i = 0; i < n; i++) {
      var many = Math.min(LANES, 1 + Math.floor(g.r() * 2 + g.wave * 0.42)), row = [null, null, null, null, null], put = 0;
      if (g.wave === 1) many = i ? 2 : 1;
      while (put < many) { l = Math.floor(g.r() * LANES); if (row[l]) continue; var x = g.r(), k = x < 0.34 ? 'trumpet' : open[Math.floor(g.r() * open.length)]; row[l] = k; put++; }
      if (g.wave === 1) row = row.map(function (k) { return k && 'trumpet'; });
      g.rows.push(row);
    }
    // the first drummer, and whoever is new this time, comes early and is easy to see
    if (g.wave === 1) g.rows[2][g.rows[2].indexOf('trumpet')] = 'drum';
    if (fresh) { g.rows[1] = [null, null, null, null, null]; g.rows[1][1 + Math.floor(g.r() * 3)] = fresh; if (g.wave === 3) g.rows[1] = [fresh, null, null, null, fresh]; }
    g.birdAt = g.wave > 1 ? 8 + Math.floor(g.r() * 14) : 0;
    g.events.push({ type: 'wave', n: g.wave, fresh: fresh || null });
  }
  // Down a number of steps. The lowest first, so nobody walks into anybody.
  function march(g, slide) {
    g.band.sort(function (a, b) { return b.row - a.row; });
    g.band.slice().forEach(function (m) {
      var n = slide && m.kind === 'trombone' ? 2 : 1, from = m.row; while (n-- > 0 && !at(g, m.lane, m.row + 1)) m.row++;
      if (m.row !== from) { m.fromRow = from; m.fromLane = m.lane; m.moved = g.pos; }
      if (m.row >= ROWS) wake(g, m);
    });
  }
  function wake(g, m) {
    if (g.over) return; g.band.splice(g.band.indexOf(m), 1); g.hearts--; g.combo = 0; g.run = 0; g.woke = true; g.events.push({ type: 'wake', lane: m.lane, kind: m.kind }); gone(g, m);
    if (g.hearts <= 0) { g.over = true; g.events.push({ type: 'over' }); }
  }
  function sway(g) {
    for (var r = 0; r < ROWS; r++) { var row = g.band.filter(function (m) { return m.row === r; }), d = g.sway; if (!row.length || row.some(function (m) { return m.lane + d < 0 || m.lane + d >= LANES; })) continue; row.forEach(function (m) { m.fromLane = m.lane; m.fromRow = m.row; m.lane += d; m.moved = g.pos; }); }
    g.sway = -g.sway;
  }
  function gone(g, m) { if (!playing(g, m.kind) && !g.rows.some(function (r) { return r.indexOf(m.kind) >= 0; }) && g.parts[m.kind]) { g.parts[m.kind] = false; return true; } return false; }

  // Between beat b and the next one.
  function between(g, b) {
    var bar = ((b % 4) + 4) % 4;
    if (g.bird) { g.bird.lane += g.bird.dir; g.bird.moved = g.pos; if (g.bird.lane < -1 || g.bird.lane > LANES) g.bird = null; }
    if (g.birdAt && --g.birdAt === 0) { var left = g.r() < 0.5; g.bird = { lane: left ? -1 : LANES, dir: left ? 1 : -1, moved: g.pos }; g.events.push({ type: 'bird' }); }
    if (bar === 3) {
      march(g, true); enter(g);
    } else if (bar === 1 && (playing(g, 'drum') || g.wave >= ENCORE)) { march(g, false); enter(g); }
    else if (bar === 2 && playing(g, 'flute')) sway(g);
  }
  function enter(g) {
    if (g.over || !g.rows.length) return; var row = g.rows.shift(), left = null;
    row.forEach(function (k, l) { if (!k) return; if (!at(g, l, 0)) add(g, k, l, 0); else (left = left || [null, null, null, null, null])[l] = k; });
    if (left) g.rows.unshift(left); g.events.push({ type: 'row' });
  }
  function step(g, dt) {
    if (g.over) return; g.t += dt; var was = g.pos; g.pos += dt / spb(g);
    var b = Math.floor(g.pos); if (b > Math.floor(was)) g.events.push({ type: 'beat', n: b });
    if (Math.floor(g.pos - 0.5) > Math.floor(was - 0.5)) {
      b = Math.floor(g.pos - 0.5); if (g.wave) between(g, b); if (g.over) return;
      if (!g.band.length && !g.rows.length) {
        if (!g.quiet) { g.quiet = 1; if (g.wave) { var pts = 100 * g.wave * (g.woke ? 1 : 2); g.score += pts; if (!g.woke) g.clean++; if (g.wave % 3 === 0 && g.hearts < HEARTS) { g.hearts++; g.events.push({ type: 'heart' }); } g.events.push({ type: 'silence', n: g.wave, points: pts, clean: !g.woke }); } }
        else if (((b % 4) + 4) % 4 === 2 && (g.quiet > 3 || !g.wave)) { g.quiet = 0; wave(g); } else g.quiet++;
      }
    }
  }

  function hit(g, m, force, pts, why) {
    m.hp -= force; m.hit = g.pos; if (m.hp > 0) { g.events.push({ type: 'knock', lane: m.lane, row: m.row, kind: m.kind }); return; }
    g.band.splice(g.band.indexOf(m), 1); g.out++; g.score += pts; g.events.push({ type: 'out', id: m.id, lane: m.lane, row: m.row, kind: m.kind, points: pts, how: why });
    if (gone(g, m) && (g.band.length || g.rows.length)) { pts = 50 * mult(g); g.score += pts; g.events.push({ type: 'part', kind: m.kind, points: pts }); }
  }
  // A throw at a lane, now. Returns how it went: 'wait' (one pillow per beat), 'flop', 'miss', 'good' or 'perfect'.
  function toss(g, lane) {
    if (g.over || g.pos < -1.5) return 'wait';
    var beat = Math.round(g.pos - g.lag / spb(g)), off = (g.pos - beat) * spb(g), d = off - g.lag, how, list, m = mult(g), i;
    if (beat <= g.last) return 'wait';
    g.last = beat; g.thrown++; if (Math.abs(d) < spb(g) * 0.4) g.lag = Math.max(-0.05, Math.min(0.14, g.lag + d * 0.07));      // phones and headphones are late: the game follows the player's ear
    if (Math.abs(d) > good(g)) { g.combo = Math.floor(g.combo / 2); g.run = 0; g.events.push({ type: 'throw', lane: lane, how: 'flop', off: d }); return 'flop'; }
    how = Math.abs(d) <= fine(g) ? 'perfect' : 'good'; var quilt = g.hush >= FULL, bird = g.bird && Math.abs(g.bird.lane - lane) <= (quilt ? 1 : 0), any = false, stopped = false;
    if (quilt) g.hush = 0;
    var targets = []; (quilt ? [lane, lane - 1, lane + 1] : [lane]).forEach(function (l) {
      if (l < 0 || l >= LANES) return; list = g.band.filter(function (q) { return q.lane === l; }).sort(function (a, b) { return b.row - a.row; });
      for (i = 0; i < list.length && i < (quilt ? 3 : how === 'perfect' ? 2 : 1); i++) { if (!quilt && list[i].kind === 'cymbal' && closed(g)) { stopped = list[i]; break; } targets.push(list[i]); if (!quilt && i === 0 && list[i].hp > (how === 'perfect' ? 2 : 1)) break; }
    });
    var far = targets.length ? Math.min.apply(null, targets.map(function (q) { return q.row; })) : stopped ? stopped.row : -1;
    g.events.push({ type: 'throw', lane: lane, how: how, quilt: quilt, row: far, off: d });
    if (bird) { g.bird = null; g.birds++; any = true; var bp = 200 * m; g.score += bp; g.events.push({ type: 'caught', lane: lane, points: bp }); if (g.hearts < HEARTS) { g.hearts++; g.events.push({ type: 'heart' }); } }
    if (stopped) { any = true; g.events.push({ type: 'clang', lane: stopped.lane, row: stopped.row }); }
    if (!targets.length && !any) { g.combo = Math.floor(g.combo / 2); g.run = 0; g.events.push({ type: 'miss', lane: lane }); return 'miss'; }
    targets.forEach(function (q, n) { hit(g, q, quilt ? 9 : how === 'perfect' && !n ? 2 : 1, (how === 'perfect' ? 20 : 10) * m, quilt ? 'quilt' : how); });
    if (targets.length) { g.combo++; g.run++; g.bestRun = Math.max(g.bestRun, g.run); if (how === 'perfect') { g.perfect++; if (!quilt && g.hush < FULL && ++g.hush === FULL) g.events.push({ type: 'full' }); } if (mult(g) > m) { g.top = Math.max(g.top, mult(g)); g.events.push({ type: 'more', mult: mult(g) }); } }
    return how;
  }

  // ---------- a computer player: sharp 0..1 how well it keeps time, clever: takes out the drums and waits for the cymbals ----------
  function bot(g, sharp, clever, r) {
    if (g.over || !g.wave) return; r = r || Math.random; var o = g.bot || (g.bot = { beat: -99, when: 0 }), next = Math.round(g.pos + 0.5);
    if (o.beat !== next && g.pos > o.when) { o.beat = next; var e = (r() + r() + r() - 1.5) / 1.5 * (0.03 + 0.26 * (1 - sharp)); o.when = next + (e + g.lag) / spb(g); o.lane = -1; }
    if (g.pos < o.when || o.done === o.beat) return; o.done = o.beat;
    var best = null, l; for (l = 0; l < LANES; l++) {
      var list = g.band.filter(function (m) { return m.lane === l; }).sort(function (a, b) { return b.row - a.row; }), m = list[0], v; if (!m) { if (g.bird && g.bird.lane === l) { v = 3 + sharp * 3; if (!best || v > best.v) best = { v: v, l: l }; } continue; }
      v = m.row + 1 + (g.bird && g.bird.lane === l ? 4 : 0); if (clever) { if (m.kind === 'cymbal' && closed(g)) v -= 9; if (m.kind === 'drum' || list[1] && list[1].kind === 'drum') v += 2.5; if (m.kind === 'trombone') v += 1.5; if (list[1]) v += 1; } v += r() * (1 - sharp) * 3;
      if (!best || v > best.v) best = { v: v, l: l };
    }
    if (best && best.v > 0) toss(g, best.l);
  }

  var api = { STEP: STEP, ENCORE: ENCORE, LANES: LANES, ROWS: ROWS, HEARTS: HEARTS, FULL: FULL, KINDS: KINDS, FROM: FROM, rng: rng, newGame: newGame, tempo: tempo, mult: mult, spb: spb, good: good, fine: fine, playing: playing, closed: closed, add: add, step: step, toss: toss, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
