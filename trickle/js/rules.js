// Trickle & Bloom: pure rules, no DOM. Pipe-rotation puzzle on a grid.
// Tile masks: N=1, E=2, S=4, W=8. A tap turns a tile a quarter turn clockwise.
(function (root) {
  const N = 1, E = 2, S = 4, W = 8;
  const DIRS = [[N, 0, -1, S], [E, 1, 0, W], [S, 0, 1, N], [W, -1, 0, E]];

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function rot(m) { return ((m << 1) | (m >> 3)) & 15; }
  function rotN(m, n) { for (let i = 0; i < (n & 3); i++) m = rot(m); return m; }
  function bits(m) { return (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1); }

  // Fewest clockwise taps that turn mask `from` into mask `to` (Infinity if never).
  function tapsTo(from, to) {
    let m = from;
    for (let i = 0; i < 4; i++) { if (m === to) return i; m = rot(m); }
    return Infinity;
  }

  // Random spanning tree from the source (randomized Prim), then scramble rotations.
  function generate(w, h, seed) {
    const r = rng(seed);
    const n = w * h;
    const sol = new Array(n).fill(0);
    const src = Math.floor(w / 2) + w * Math.floor(r() * h);
    const inTree = new Array(n).fill(false);
    inTree[src] = true;
    let frontier = [];
    const addEdges = (i) => {
      const x = i % w, y = (i / w) | 0;
      for (const [b, dx, dy, ob] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        frontier.push([i, nx + ny * w, b, ob]);
      }
    };
    addEdges(src);
    let count = 1;
    while (count < n) {
      const k = Math.floor(r() * frontier.length);
      const [a, b, ba, bb] = frontier[k];
      frontier[k] = frontier[frontier.length - 1]; frontier.pop();
      if (inTree[b]) continue;
      // Keep tiles to at most 3 openings so every tile can be read at a glance.
      if (bits(sol[a]) >= 3) continue;
      inTree[b] = true; sol[a] |= ba; sol[b] |= bb; count++;
      addEdges(b);
      if (!frontier.length) break;
    }
    if (count < n) return generate(w, h, (seed * 31 + 7) >>> 0); // rare dead end: reseed
    const tiles = sol.map((m) => rotN(m, Math.floor(r() * 4)));
    // Never hand out a board that is already solved.
    let par = 0;
    for (let i = 0; i < n; i++) par += tapsTo(tiles[i], sol[i]);
    if (par < Math.max(2, n / 3)) return generate(w, h, (seed * 17 + 3) >>> 0);
    const flowers = [];
    for (let i = 0; i < n; i++) if (i !== src && bits(sol[i]) === 1) flowers.push(i);
    return { w, h, src, sol, tiles, flowers, par };
  }

  function watered(p, tiles) {
    tiles = tiles || p.tiles;
    const seen = new Array(p.w * p.h).fill(false);
    const q = [p.src]; seen[p.src] = true;
    while (q.length) {
      const i = q.pop(), x = i % p.w, y = (i / p.w) | 0;
      for (const [b, dx, dy, ob] of DIRS) {
        if (!(tiles[i] & b)) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= p.w || ny >= p.h) continue;
        const j = nx + ny * p.w;
        if (!seen[j] && (tiles[j] & ob)) { seen[j] = true; q.push(j); }
      }
    }
    return seen;
  }

  function solved(p, tiles) {
    const s = watered(p, tiles);
    return p.flowers.every((i) => s[i]);
  }

  function tap(p, i) { p.tiles[i] = rot(p.tiles[i]); }

  function starsFor(taps, par) {
    if (taps <= par + 1) return 3;
    if (taps <= par + Math.ceil(par * 0.5) + 3) return 2;
    return 1;
  }

  // Level ladder: 36 levels that grow from 3x3 to 6x7 (phone portrait fits 6 wide).
  const LEVEL_COUNT = 36;
  function levelSize(n) {
    if (n <= 4) return [3, 3];
    if (n <= 10) return [4, 4];
    if (n <= 18) return [4, 5];
    if (n <= 26) return [5, 6];
    return [6, 7];
  }
  function level(n) { const [w, h] = levelSize(n); return generate(w, h, n * 7919 + 13); }
  function daily(dateStr) { return generate(5, 6, hash('trickle-' + dateStr)); }

  // Garden restorations bought with stars, cheapest first. Total 96 of 108 possible + daily dew.
  const RESTORE = [
    { id: 'weeds', name: 'Pull the weeds', cost: 2, icon: '🌱' },
    { id: 'path', name: 'Relay the gravel path', cost: 3, icon: '🪨' },
    { id: 'roses', name: 'Prune the roses', cost: 4, icon: '🌹' },
    { id: 'bench', name: 'Mend the old bench', cost: 5, icon: '🪑' },
    { id: 'birdhouse', name: 'Hang a birdhouse', cost: 6, icon: '🐦' },
    { id: 'sunflowers', name: 'Sow sunflowers', cost: 7, icon: '🌻' },
    { id: 'pond', name: 'Clear the duck pond', cost: 8, icon: '🦆' },
    { id: 'hive', name: 'Bring back the bees', cost: 9, icon: '🐝' },
    { id: 'lanterns', name: 'String up lanterns', cost: 10, icon: '🏮' },
    { id: 'tea', name: 'Set the tea table', cost: 11, icon: '🫖' },
    { id: 'tree', name: 'Plant the apple tree', cost: 12, icon: '🌳' },
    { id: 'fountain', name: 'Restore the fountain', cost: 14, icon: '⛲' }
  ];

  // Save-state helpers (state object stays plain JSON for localStorage).
  function fresh() { return { best: {}, bought: [], dew: 0, daily: { last: '', streak: 0, bestStreak: 0 } }; }
  function totalStars(st) { let t = st.dew; for (const k in st.best) t += st.best[k]; return t; }
  function spent(st) { return st.bought.reduce((a, id) => a + (RESTORE.find((r) => r.id === id) || { cost: 0 }).cost, 0); }
  function wallet(st) { return totalStars(st) - spent(st); }
  function buy(st, id) {
    const it = RESTORE.find((r) => r.id === id);
    if (!it || st.bought.includes(id) || wallet(st) < it.cost) return false;
    st.bought.push(id); return true;
  }
  function unlocked(st) { // next unbeaten level is playable
    let n = 1; while (st.best[n] && n < LEVEL_COUNT) n++; return n;
  }
  function prevDay(dateStr) {
    const d = new Date(dateStr + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
  }
  // Grace day: a streak survives one missed day, at most once a week.
  function graceGap(a, b) {
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function graceOk(last, graceAt, key) {
    return !!last && graceGap(last, key) === 2 && (!graceAt || graceGap(graceAt, key) >= 7);
  }

  // Record a finished daily. Returns dew earned (0 if already done today).
  function finishDaily(st, dateStr, stars) {
    const dl = st.daily;
    if (dl.last === dateStr) return 0;
    const grace = graceOk(dl.last, dl.graceAt, dateStr);
    if (grace) dl.graceAt = dateStr;
    dl.streak = dl.last === prevDay(dateStr) || grace ? dl.streak + 1 : 1;
    dl.last = dateStr;
    dl.bestStreak = Math.max(dl.bestStreak, dl.streak);
    const dew = stars + Math.min(3, Math.floor(dl.streak / 3));
    st.dew += dew;
    return dew;
  }
  function streakAlive(st, today) {
    return st.daily.last === today || st.daily.last === prevDay(today) || graceOk(st.daily.last, st.daily.graceAt, today);
  }

  const api = { N, E, S, W, rng, hash, rot, rotN, bits, tapsTo, generate, watered, solved, tap, starsFor,
    LEVEL_COUNT, levelSize, level, daily, RESTORE, fresh, totalStars, spent, wallet, buy, unlocked,
    prevDay, finishDaily, streakAlive, graceOk };
  if (typeof module !== 'undefined') module.exports = api; else root.Rules = api;
})(this);
