(function () {
  const R = window.Rules;
  const KEY = 'trickle.v1';
  let st;
  try { st = Object.assign(R.fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { st = R.fresh(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const $ = (id) => document.getElementById(id);
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  // Where each restoration sits in the garden scene (percent of scene box).
  const SPOT = { path: [50, 82], roses: [18, 62], bench: [32, 78], birdhouse: [82, 30], sunflowers: [88, 64],
    pond: [70, 82], hive: [10, 82], lanterns: [50, 46], tea: [66, 60], tree: [12, 34], fountain: [44, 64] };
  const WEEDS = [[24, 50], [58, 52], [80, 50], [38, 90], [92, 88], [6, 56], [74, 70]];

  function renderHome() {
    const done = new Set(st.bought);
    const sc = $('scene');
    let html = '<div class="cottage">🏡</div>';
    if (!done.has('weeds')) for (const [x, y] of WEEDS) html += `<span class="weed" style="left:${x}%;top:${y}%">🥀</span>`;
    for (const it of R.RESTORE) {
      const p = SPOT[it.id]; if (!p) continue;
      html += `<span class="item ${done.has(it.id) ? '' : 'off'}" style="left:${p[0]}%;top:${p[1]}%">${it.icon}</span>`;
    }
    sc.innerHTML = html;
    const f = st.bought.length / R.RESTORE.length;
    sc.style.filter = `saturate(${0.35 + 0.75 * f}) brightness(${0.85 + 0.2 * f})`;
    $('sceneNote').textContent = f === 1 ? "Granny Wren's garden is whole again. Thank you!" :
      `${st.bought.length} of ${R.RESTORE.length} mended. Earn stars to restore the rest.`;
    $('wallet').textContent = '⭐ ' + R.wallet(st);
    const alive = R.streakAlive(st, today());
    $('streak').textContent = '🔥 ' + (alive ? st.daily.streak : 0);
    const next = R.unlocked(st);
    $('playBtn').textContent = st.best[R.LEVEL_COUNT] ? 'Replay a level' : 'Play level ' + next;
    const doneToday = st.daily.last === today();
    $('dailyBtn').textContent = doneToday ? 'Daily done ✓' : 'Daily bed 🌼';
    $('dailyBtn').disabled = doneToday;
    $('shop').innerHTML = R.RESTORE.map((it) => {
      const own = done.has(it.id);
      return `<li class="${own ? 'done' : ''}"><span class="ic">${it.icon}</span><span class="nm">${it.name}</span>` +
        (own ? '<span>✓</span>' : `<button data-buy="${it.id}" ${R.wallet(st) < it.cost ? 'disabled' : ''}>⭐ ${it.cost}</button>`) + '</li>';
    }).join('');
    let lv = '';
    for (let n = 1; n <= R.LEVEL_COUNT; n++) {
      const b = st.best[n] || 0;
      lv += `<button data-lv="${n}" class="${n === next && !b ? 'cur' : ''}" ${n > next ? 'disabled' : ''}>${n}<span class="s">${'★'.repeat(b)}</span></button>`;
    }
    $('levels').innerHTML = lv;
  }

  $('shop').addEventListener('click', (e) => {
    const id = e.target.dataset && e.target.dataset.buy;
    if (id && R.buy(st, id)) { save(); chime(660); renderHome(); }
  });
  $('levels').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (b && !b.disabled) start(+b.dataset.lv);
  });
  $('playBtn').onclick = () => start(st.best[R.LEVEL_COUNT] ? 1 : R.unlocked(st));
  $('dailyBtn').onclick = () => start('daily');

  // ---- puzzle board ----
  let p, mode, taps, anim = {}, done;
  const cv = $('board'), ctx = cv.getContext('2d');
  let cell = 60;

  function start(m) {
    mode = m; taps = 0; done = false; anim = {};
    p = m === 'daily' ? R.daily(today()) : R.level(m);
    $('playTitle').textContent = m === 'daily' ? 'Daily bed · ' + today() : 'Level ' + m;
    $('home').classList.add('hidden'); $('play').classList.remove('hidden');
    layout(); hud(); draw();
  }
  function layout() {
    // Fit the whole board on screen: as wide as the column allows, but never
    // taller than the space left under the header (minus room for the tip line
    // and the trophy button), so big boards don't need scrolling on phones.
    cv.style.width = '100%';
    const wpx = cv.clientWidth || 360;
    const top = cv.getBoundingClientRect().top + window.scrollY;
    const hpx = Math.max(160, window.innerHeight - top - 90);
    cell = Math.max(28, Math.floor(Math.min(wpx / p.w, hpx / p.h)));
    const dpr = window.devicePixelRatio || 1;
    cv.style.width = cell * p.w + 'px';
    cv.style.height = cell * p.h + 'px';
    cv.width = cell * p.w * dpr; cv.height = cell * p.h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function hud() {
    $('taps').textContent = 'Taps ' + taps;
    $('par').textContent = '⭐⭐⭐ within ' + (p.par + 1);
  }
  function draw() {
    const wet = R.watered(p);
    ctx.clearRect(0, 0, cv.width, cv.height);
    const now = performance.now();
    let busy = false;
    for (let i = 0; i < p.w * p.h; i++) {
      const x = (i % p.w) * cell, y = ((i / p.w) | 0) * cell, c = cell / 2;
      ctx.fillStyle = (i + ((i / p.w) | 0)) % 2 ? '#8b6a45' : '#94734c';
      ctx.fillRect(x, y, cell, cell);
      let ang = 0;
      const a = anim[i];
      if (a) { const t = Math.min(1, (now - a) / 120); ang = (t - 1) * Math.PI / 2; if (t < 1) busy = true; else delete anim[i]; }
      ctx.save(); ctx.translate(x + c, y + c); ctx.rotate(ang);
      const m = p.tiles[i];
      ctx.lineCap = 'round';
      for (const [b, dx, dy] of [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]]) {
        if (!(m & b)) continue;
        ctx.strokeStyle = '#5b4630'; ctx.lineWidth = cell * 0.3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx * c, dy * c); ctx.stroke();
        ctx.strokeStyle = wet[i] ? '#4aa3d8' : '#c9b48a'; ctx.lineWidth = cell * 0.17;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx * c, dy * c); ctx.stroke();
      }
      ctx.restore();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (i === p.src) { ctx.font = cell * 0.5 + 'px serif'; ctx.fillText('🪣', x + c, y + c); }
      else if (p.flowers.includes(i)) { ctx.font = cell * 0.46 + 'px serif'; ctx.fillText(wet[i] ? '🌷' : '🌱', x + c, y + c); }
      else { ctx.fillStyle = wet[i] ? '#4aa3d8' : '#c9b48a'; ctx.beginPath(); ctx.arc(x + c, y + c, cell * 0.09, 0, 7); ctx.fill(); }
    }
    if (busy) requestAnimationFrame(draw);
  }
  cv.addEventListener('pointerdown', (e) => {
    if (done) return;
    const r = cv.getBoundingClientRect();
    const cx = Math.floor((e.clientX - r.left) / cell), cy = Math.floor((e.clientY - r.top) / cell);
    if (cx < 0 || cy < 0 || cx >= p.w || cy >= p.h) return;
    const i = cx + cy * p.w;
    R.tap(p, i); taps++; anim[i] = performance.now();
    if (navigator.vibrate) navigator.vibrate(8);
    tick(); hud(); draw();
    if (R.solved(p)) { done = true; setTimeout(win, 380); }
  });

  function win() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    const stars = R.starsFor(taps, p.par);
    let text;
    if (mode === 'daily') {
      const dew = R.finishDaily(st, today(), stars);
      if (window.Mailbox) Mailbox.dailyDone();
      text = `${taps} taps. Streak ${st.daily.streak} day${st.daily.streak > 1 ? 's' : ''}! You earned ⭐ ${dew} of morning dew.`;
      $('nextBtn').classList.add('hidden'); $('shareBtn').classList.remove('hidden');
    } else {
      const was = st.best[mode] || 0;
      if (stars > was) st.best[mode] = stars;
      text = `${taps} taps (three stars within ${p.par + 1}).` + (stars > was ? ` +⭐ ${stars - was} for the garden.` : '');
      $('nextBtn').classList.toggle('hidden', mode >= R.LEVEL_COUNT);
      $('shareBtn').classList.add('hidden');
    }
    save();
    $('shareBtn').textContent = 'Copy result';
    $('winStars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    $('winText').textContent = text;
    $('win').classList.remove('hidden');
    chime(523); setTimeout(() => chime(784), 140);
  }
  $('nextBtn').onclick = () => { $('win').classList.add('hidden'); start(mode + 1); };
  $('gardenBtn').onclick = () => { $('win').classList.add('hidden'); home(); };
  $('backBtn').onclick = home;
  $('resetBtn').onclick = () => start(mode);
  $('shareBtn').onclick = () => {
    const s = R.starsFor(taps, p.par);
    const t = `Trickle & Bloom daily ${today()}\n${'🌷'.repeat(s)}${'🌱'.repeat(3 - s)} ${taps} taps · 🔥${st.daily.streak}\nkallejandersson.github.io/trickle/`;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(
      () => { $('shareBtn').textContent = 'Copied!'; }, () => { prompt('Copy your result:', t); });
  };
  function home() { $('play').classList.add('hidden'); $('home').classList.remove('hidden'); renderHome(); }
  const relayout = () => { if (p && !$('play').classList.contains('hidden')) { layout(); draw(); } };
  window.addEventListener('resize', relayout);
  window.addEventListener('orientationchange', () => setTimeout(relayout, 150));

  // Tiny Web Audio sounds: a soft click per tap and a chime on success.
  let ac;
  function tone(f, d, v) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
    } catch (e) {}
  }
  const tick = () => tone(300 + Math.random() * 60, 0.06, 0.05);
  const chime = (f) => tone(f, 0.5, 0.12);

  renderHome();
})();
