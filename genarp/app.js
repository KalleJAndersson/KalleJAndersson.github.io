/* Gotta Catch 'Em All · Genarp
 * Data: genarp/data.json i repot. Allt sparas direkt i webbläsaren (localStorage)
 * och synkas automatiskt till GitHub om en token finns (Inställningar).
 * Vid krock slås ändringar ihop: loggar och rutter förenas, raderingar följer med.
 */
(() => {
  'use strict';

  const LS_DATA = 'genarp-data-v1';
  const LS_GH = 'genarp-github-v1';
  const LS_TAB = 'genarp-tab';

  const MODES = {
    walk: { label: 'Vandring', short: 'Vandra', icon: '🥾', cls: 'm-walk' },
    stroller: { label: 'Barnvagn', short: 'Barnvagn', icon: '👶', cls: 'm-stroller' },
    run: { label: 'Löpvagn', short: 'Löpvagn', icon: '🏃', cls: 'm-run' },
  };
  const SURFACES = { asfalt: 'Asfalt', grus: 'Grus', blandat: 'Blandat', stig: 'Stig' };
  const DIFF_NAMES = ['', 'Lätt', 'Lagom', 'Medel', 'Tuff', 'Boss'];

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nowIso = () => new Date().toISOString();
  const uid = (p) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fmt1 = (n) => (Math.round((n || 0) * 10) / 10).toLocaleString('sv-SE');
  const fmt0 = (n) => Math.round(n || 0).toLocaleString('sv-SE');
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const weekStart = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const weekKey = (d) => dayKey(weekStart(d));
  function isoWeekNo(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil(((t - y0) / 864e5 + 1) / 7);
  }
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const WEEKDAYS = ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön'];
  const fmtDate = (k) => { const d = parseDay(k); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const fmtDur = (min) => { min = Math.round(min); const h = Math.floor(min / 60); return h ? `${h} h ${pad(min % 60)} min` : `${min} min`; };

  /* ---------------- state ---------------- */

  let state = null;
  let tab = location.hash.slice(1) || localStorage.getItem(LS_TAB) || 'home';
  let routeFilter = { mode: 'all', sort: 'difficulty' };
  let map = null;

  const gh = Object.assign({
    owner: 'KalleJAndersson', repo: 'KalleJAndersson.github.io', branch: 'main',
    path: 'genarp/data.json', token: '', sha: '', dirty: false, lastSync: '', busy: false, error: '',
  }, JSON.parse(localStorage.getItem(LS_GH) || '{}'));
  gh.busy = false;

  function normalize(d) {
    d = d || {};
    d.version = 1;
    d.profile = Object.assign({ name: '', home: { name: 'Lillegårdsvägen 23, Genarp', lat: 55.5985, lon: 13.399 }, weeklyTarget: 1, updatedAt: '' }, d.profile || {});
    d.routes = (d.routes || []).map((r) => Object.assign({ modes: ['walk'], surface: 'blandat', difficulty: null, description: '', emoji: '📍', estimated: false, track: null, updatedAt: '' }, r));
    d.logs = d.logs || [];
    d.deleted = d.deleted || [];
    return d;
  }
  function saveLocal() { localStorage.setItem(LS_DATA, JSON.stringify(state)); }
  function saveGh() { const { busy, ...rest } = gh; localStorage.setItem(LS_GH, JSON.stringify(rest)); }
  /** Spara en ändring: lokalt direkt, till GitHub strax efter. */
  function commit() {
    saveLocal();
    gh.dirty = true; saveGh(); renderSync();
    if (gh.token) { clearTimeout(commit._t); commit._t = setTimeout(() => ghSync().catch(showSyncError), 1200); }
  }
  function showSyncError(err) { gh.error = err.message; gh.busy = false; renderSync(); toast('⚠️ ' + err.message); }

  /* ---------------- GitHub sync ---------------- */

  function b64encodeUtf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function b64decodeUtf8(b64) {
    const bin = atob(b64.replace(/\s/g, ''));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  }
  const ghUrl = () => `https://api.github.com/repos/${gh.owner}/${gh.repo}/contents/${gh.path}`;
  function ghHeaders() {
    const h = { Accept: 'application/vnd.github+json' };
    if (gh.token) h.Authorization = 'Bearer ' + gh.token;
    return h;
  }
  async function ghFetchRemote() {
    const r = await fetch(ghUrl() + '?ref=' + encodeURIComponent(gh.branch) + '&t=' + Date.now(), { headers: ghHeaders(), cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('Kunde inte hämta från GitHub (' + r.status + ')');
    const j = await r.json();
    // filer > 1 MB har inget content-fält, hämta då via raw
    let text = j.content ? b64decodeUtf8(j.content) : await (await fetch(j.download_url + '?t=' + Date.now(), { cache: 'no-store' })).text();
    return { sha: j.sha, data: normalize(JSON.parse(text)) };
  }

  /** Slå ihop två versioner. Inget försvinner utom det som uttryckligen raderats. */
  function merge(a, b) {
    const deleted = [...new Set([...(a.deleted || []), ...(b.deleted || [])])];
    const del = new Set(deleted);
    const byId = (la, lb) => {
      const m = new Map();
      [...la, ...lb].forEach((x) => {
        const cur = m.get(x.id);
        if (!cur || (x.updatedAt || '') > (cur.updatedAt || '')) m.set(x.id, x);
      });
      return [...m.values()].filter((x) => !del.has(x.id));
    };
    const routeOrder = [...a.routes, ...b.routes].map((r) => r.id);
    const routes = byId(a.routes, b.routes).sort((x, y) => routeOrder.indexOf(x.id) - routeOrder.indexOf(y.id));
    const logs = byId(a.logs, b.logs).sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time));
    const profile = (a.profile.updatedAt || '') >= (b.profile.updatedAt || '') ? a.profile : b.profile;
    return normalize({ profile, routes, logs, deleted });
  }

  async function ghSync({ quiet = false } = {}) {
    if (gh.busy) { clearTimeout(commit._t); commit._t = setTimeout(() => ghSync().catch(showSyncError), 1500); return; }
    gh.busy = true; gh.error = ''; renderSync();
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const remote = await ghFetchRemote();
        if (remote && remote.sha !== gh.sha) {
          const merged = remote && gh.dirty ? merge(state, remote.data) : remote.data;
          state = merged; saveLocal();
          if (!gh.dirty) { gh.sha = remote.sha; gh.lastSync = nowIso(); saveGh(); render(); if (!quiet) toast('Hämtade senaste från GitHub'); return; }
          render();
        }
        if (!gh.dirty) { gh.lastSync = nowIso(); saveGh(); return; }
        if (!gh.token) return;
        const body = {
          message: 'Genarp: uppdatera rundor',
          content: b64encodeUtf8(JSON.stringify(state, null, 2) + '\n'),
          branch: gh.branch,
        };
        if (remote) body.sha = remote.sha;
        const r = await fetch(ghUrl(), { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, ghHeaders()), body: JSON.stringify(body) });
        if (r.status === 409 || r.status === 422) continue; // någon annan hann före – slå ihop igen
        if (!r.ok) throw new Error('Kunde inte spara till GitHub (' + r.status + ')');
        const j = await r.json();
        gh.sha = j.content.sha; gh.dirty = false; gh.lastSync = nowIso(); saveGh();
        if (!quiet) toast('Synkat ✓');
        return;
      }
      throw new Error('Kunde inte synka, försök igen');
    } finally { gh.busy = false; renderSync(); }
  }

  async function loadInitial() {
    const local = localStorage.getItem(LS_DATA);
    if (local) state = normalize(JSON.parse(local));
    else {
      const r = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' });
      state = normalize(await r.json());
      saveLocal();
    }
  }

  function renderSync() {
    const el = $('#syncStatus');
    if (!el) return;
    const last = gh.lastSync ? new Date(gh.lastSync).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' }) : 'aldrig';
    let txt, cls;
    if (gh.busy) { txt = 'Synkar…'; cls = 'busy'; }
    else if (gh.error) { txt = 'Synkfel'; cls = 'err'; }
    else if (!gh.token) { txt = gh.dirty ? 'Sparat på enheten' : 'Endast läsning'; cls = 'warn'; }
    else if (gh.dirty) { txt = 'Väntar på synk'; cls = 'warn'; }
    else { txt = 'Synkat ' + last; cls = 'ok'; }
    el.innerHTML = `<button class="syncbtn ${cls}" data-act="sync" title="${esc(gh.error || 'Synka nu')}"><span class="dot"></span>${esc(txt)}</button>`;
  }

  /* ---------------- geometry & GPX ---------------- */

  function haversine(a, b) {
    const R = 6371, toR = Math.PI / 180;
    const dLat = (b[0] - a[0]) * toR, dLon = (b[1] - a[1]) * toR;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * toR) * Math.cos(b[0] * toR) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
  }
  function parseGpx(text) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('Filen är inte en giltig GPX');
    let pts = $$('trkpt', doc);
    if (!pts.length) pts = $$('rtept', doc);
    if (!pts.length) throw new Error('Hittade inga punkter i GPX-filen');
    const raw = pts.map((p) => {
      const e = p.querySelector('ele');
      return [+p.getAttribute('lat'), +p.getAttribute('lon'), e ? +e.textContent : null];
    }).filter((p) => isFinite(p[0]) && isFinite(p[1]));
    let km = 0;
    for (let i = 1; i < raw.length; i++) km += haversine(raw[i - 1], raw[i]);
    // höjdmeter med 3 m hysteres för att filtrera brus
    let gain = 0, anchor = null;
    raw.forEach((p) => {
      if (p[2] == null) return;
      if (anchor == null) { anchor = p[2]; return; }
      if (p[2] - anchor >= 3) { gain += p[2] - anchor; anchor = p[2]; }
      else if (anchor - p[2] >= 3) anchor = p[2];
    });
    const step = Math.max(1, Math.ceil(raw.length / 500));
    const track = raw.filter((_, i) => i % step === 0 || i === raw.length - 1)
      .map((p) => p[2] == null ? [+p[0].toFixed(5), +p[1].toFixed(5)] : [+p[0].toFixed(5), +p[1].toFixed(5), Math.round(p[2])]);
    const name = (doc.querySelector('trk > name') || doc.querySelector('rte > name') || doc.querySelector('metadata > name') || {}).textContent || '';
    return { name: name.trim(), distanceKm: Math.round(km * 100) / 100, elevationM: Math.round(gain), track };
  }

  /* ---------------- derived data ---------------- */

  const routeById = (id) => state.routes.find((r) => r.id === id);
  function difficulty(r) {
    if (r.difficulty) return r.difficulty;
    const surf = { asfalt: 0, grus: 0.5, blandat: 1, stig: 2 }[r.surface] || 0;
    const score = (+r.distanceKm || 0) + (+r.elevationM || 0) / 30 + surf;
    return score < 4 ? 1 : score < 8 ? 2 : score < 13 ? 3 : score < 20 ? 4 : 5;
  }
  const diffDots = (n) => `<span class="diff d${n}" title="Svårighet ${n}/5: ${DIFF_NAMES[n]}">${'●'.repeat(n)}${'○'.repeat(5 - n)}</span>`;
  const logKm = (l) => +(routeById(l.routeId)?.distanceKm || l.distanceKm || 0);
  const logHm = (l) => +(routeById(l.routeId)?.elevationM || l.elevationM || 0);

  function xpForLog(l, firstTime) {
    const r = routeById(l.routeId);
    const d = r ? difficulty(r) : 1;
    return Math.round(logKm(l) * 10 + logHm(l) * 0.5 + d * 10) + (firstTime ? 50 : 0);
  }
  const LEVEL_TITLES = [
    [1, 'Soffpotatis på rymmen'], [2, 'Brevlådevandrare'], [3, 'Kvarterskännare'], [4, 'Bybo på väg'],
    [5, 'Kyrkbacksbestigare'], [6, 'Stigfinnare'], [8, 'Risenräv'], [10, 'Häckebergahjälte'],
    [13, 'Åsens vandrare'], [16, 'Romeleåsens legend'], [20, 'Skånes sjumilakliv'], [25, 'Genarps odödlige'],
  ];
  const levelXp = (L) => 50 * L * (L - 1); // XP som krävs för att nå nivå L
  function levelInfo(xp) {
    let L = 1; while (xp >= levelXp(L + 1)) L++;
    const title = LEVEL_TITLES.filter(([n]) => n <= L).pop()[1];
    const from = levelXp(L), to = levelXp(L + 1);
    return { level: L, title, xp, from, to, pct: (xp - from) / (to - from) };
  }

  function streaks(dayKeys, stepFn, todayKey, prevKey) {
    const set = new Set(dayKeys);
    const sorted = [...set].sort();
    let best = 0, run = 0, prev = null;
    sorted.forEach((k) => { run = prev && stepFn(prev) === k ? run + 1 : 1; best = Math.max(best, run); prev = k; });
    let cur = 0, k = set.has(todayKey) ? todayKey : prevKey;
    const back = (x) => { for (const y of sorted) if (stepFn(y) === x) return y; return null; };
    while (k && set.has(k)) { cur++; k = back(k); }
    return { cur, best, doneNow: set.has(todayKey) };
  }

  function computeStats() {
    const logs = [...state.logs].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const today = new Date();
    const tKey = dayKey(today);
    const seen = new Set();
    let xp = 0;
    const perLog = logs.map((l) => {
      const first = !seen.has(l.routeId); seen.add(l.routeId);
      const x = xpForLog(l, first); xp += x;
      return { log: l, first, xp: x };
    });
    const days = logs.map((l) => l.date);
    const daily = streaks(days, (k) => dayKey(addDays(parseDay(k), 1)), tKey, dayKey(addDays(today, -1)));
    const target = Math.max(1, +state.profile.weeklyTarget || 1);
    const weekCounts = {};
    logs.forEach((l) => { const w = weekKey(parseDay(l.date)); weekCounts[w] = (weekCounts[w] || 0) + 1; });
    const goodWeeks = Object.keys(weekCounts).filter((w) => weekCounts[w] >= target);
    const weekly = streaks(goodWeeks, (k) => dayKey(addDays(parseDay(k), 7)), weekKey(today), weekKey(addDays(today, -7)));
    const thisWeek = weekCounts[weekKey(today)] || 0;

    const km = logs.reduce((s, l) => s + logKm(l), 0);
    const hm = logs.reduce((s, l) => s + logHm(l), 0);
    const minutes = logs.reduce((s, l) => s + (+l.durationMin || 0), 0);
    const byRoute = {};
    logs.forEach((l) => {
      const b = byRoute[l.routeId] = byRoute[l.routeId] || { count: 0, last: null, ratings: [], best: {} };
      b.count++; b.last = l.date;
      if (l.rating) b.ratings.push(l.rating);
      if (l.durationMin) { const m = l.mode; if (!b.best[m] || l.durationMin < b.best[m].durationMin) b.best[m] = l; }
    });
    const byMode = {};
    Object.keys(MODES).forEach((m) => { byMode[m] = { count: 0, km: 0 }; });
    logs.forEach((l) => { if (byMode[l.mode]) { byMode[l.mode].count++; byMode[l.mode].km += logKm(l); } });
    const ratings = logs.filter((l) => l.rating).map((l) => l.rating);
    return {
      logs, perLog, xp, level: levelInfo(xp), daily, weekly, thisWeek, target, km, hm, minutes,
      byRoute, byMode, unique: Object.keys(byRoute).filter((id) => routeById(id)).length,
      avgRating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
    };
  }

  /* ---------------- badges ---------------- */

  function season(d) { const m = d.getMonth(); return m === 11 || m < 2 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; }
  const SEASONS = { winter: '❄️ Vinter', spring: '🌱 Vår', summer: '☀️ Sommar', autumn: '🍂 Höst' };

  /** Varje badge: id, ikon, namn, beskrivning, progress(ctx) -> [nu, mål]. */
  function badgeDefs() {
    const B = [];
    const tier = (id, icon, name, desc, goals, fn, group) => goals.forEach((g, i) => B.push({ id: `${id}-${g}`, icon, name: typeof name === 'function' ? name(g, i) : name, desc: desc(g), prog: (c) => [fn(c), g], group, tier: i }));
    tier('rounds', '👣', (g) => ({ 1: 'Första steget', 5: 'Igång', 25: 'Vanedjur', 50: 'Femtio nyanser av grus', 100: 'Hundraklubben', 250: 'Oslagbar' }[g]), (g) => `Genomför ${g} rund${g > 1 ? 'or' : 'a'}`, [1, 5, 25, 50, 100, 250], (c) => c.s.logs.length, 'Rundor');
    tier('km', '📏', (g) => ({ 10: 'Första milen', 50: 'Genarp–Malmö t/r', 100: 'Hundra kilometer', 250: 'Skåne på längden', 500: 'Halvvägs till Stockholm', 1000: 'Tusen kilometer' }[g]), (g) => `Totalt ${g} km`, [10, 50, 100, 250, 500, 1000], (c) => c.s.km, 'Distans');
    tier('hm', '⛰️', (g) => ({ 100: 'Backkrön', 500: 'Romeleklint x3', 1000: 'Tusen höjdmeter', 2097: 'Kebnekaise', 4808: 'Mont Blanc', 8849: 'Everest' }[g]), (g) => `Totalt ${g.toLocaleString('sv-SE')} höjdmeter`, [100, 500, 1000, 2097, 4808, 8849], (c) => c.s.hm, 'Höjd');
    tier('daily', '🔥', (g) => ({ 3: 'Tre dagar i rad', 7: 'Veckan full', 14: 'Två veckor raka', 30: 'Månadsmaskin', 100: 'Hundra dagar' }[g]), (g) => `Dagsstreak på ${g} dagar`, [3, 7, 14, 30, 100], (c) => c.s.daily.best, 'Streaks');
    tier('weekly', '📅', (g) => ({ 4: 'En månad stadigt', 12: 'Ett kvartal', 26: 'Halvåret', 52: 'Året runt' }[g]), (g) => `Veckostreak på ${g} veckor`, [4, 12, 26, 52], (c) => c.s.weekly.best, 'Streaks');
    const n = state.routes.length || 1;
    tier('unique', '🗺️', (g, i) => ['Upptäckare', 'Kartläggare', 'Halva kartan'][i], (g) => `Klara ${g} olika rutter`, [3, 6, Math.ceil(n / 2)], (c) => c.s.unique, 'Rutter');
    B.push({ id: 'all-routes', icon: '🏆', name: "Gotta Catch 'Em All", desc: 'Klara samtliga rutter', prog: (c) => [c.s.unique, n], group: 'Rutter' });
    B.push({ id: 'boss', icon: '👑', name: 'Bossbesegrare', desc: 'Klara en rutt med svårighet 5', prog: (c) => [c.L.some((l) => routeById(l.routeId) && difficulty(routeById(l.routeId)) === 5) ? 1 : 0, 1], group: 'Rutter' });
    B.push({ id: 'loyal', icon: '💚', name: 'Stamgäst', desc: 'Gå samma rutt 10 gånger', prog: (c) => [Math.max(0, ...Object.values(c.s.byRoute).map((b) => b.count)), 10], group: 'Rutter' });
    Object.entries(MODES).forEach(([m, M]) => {
      tier('mode-' + m, M.icon, (g) => g === 1 ? `Första ${M.label.toLowerCase()}` : `${M.label}sproffs`, (g) => `${g} rund${g > 1 ? 'or' : 'a'} som ${M.label.toLowerCase()}`, [1, 10, 50], (c) => c.s.byMode[m].count, 'Sätt');
    });
    B.push({ id: 'triple', icon: '🎯', name: 'Trippelhot', desc: 'Alla tre sätten under samma vecka', group: 'Sätt', prog: (c) => {
      const w = {}; c.L.forEach((l) => { const k = weekKey(parseDay(l.date)); (w[k] = w[k] || new Set()).add(l.mode); });
      return [Math.max(0, ...Object.values(w).map((s) => s.size)), 3];
    } });
    const hour = (l) => +String(l.time || '12').slice(0, 2);
    B.push({ id: 'early', icon: '🐓', name: 'Morgonpigg', desc: 'Starta en runda före kl 07', group: 'Tider', prog: (c) => [c.L.filter((l) => hour(l) < 7).length ? 1 : 0, 1] });
    B.push({ id: 'night', icon: '🦉', name: 'Nattuggla', desc: 'Starta en runda efter kl 21', group: 'Tider', prog: (c) => [c.L.filter((l) => hour(l) >= 21).length ? 1 : 0, 1] });
    B.push({ id: 'double', icon: '✌️', name: 'Dubbelpass', desc: 'Två rundor samma dag', group: 'Tider', prog: (c) => {
      const d = {}; c.L.forEach((l) => { d[l.date] = (d[l.date] || 0) + 1; }); return [Math.max(0, ...Object.values(d)), 2];
    } });
    B.push({ id: 'weekend', icon: '🛋️', name: 'Helgkrigare', desc: 'Runda både lördag och söndag samma helg', group: 'Tider', prog: (c) => {
      const s = new Set(c.L.map((l) => l.date));
      return [[...s].some((k) => parseDay(k).getDay() === 6 && s.has(dayKey(addDays(parseDay(k), 1)))) ? 1 : 0, 1];
    } });
    B.push({ id: 'marathon-month', icon: '🏅', name: 'Maraton på en månad', desc: '42,2 km under samma kalendermånad', group: 'Distans', prog: (c) => {
      const m = {}; c.L.forEach((l) => { const k = l.date.slice(0, 7); m[k] = (m[k] || 0) + logKm(l); }); return [Math.max(0, ...Object.values(m)), 42.2];
    } });
    Object.entries(SEASONS).forEach(([k, label]) => B.push({ id: 'season-' + k, icon: label.split(' ')[0], name: label.split(' ')[1] + 'vandrare', desc: `En runda under ${label.split(' ')[1].toLowerCase()}en`, group: 'Årstider', prog: (c) => [c.L.some((l) => season(parseDay(l.date)) === k) ? 1 : 0, 1] }));
    B.push({ id: 'all-seasons', icon: '🌍', name: 'Året runt-vandrare', desc: 'Rundor under alla fyra årstider', group: 'Årstider', prog: (c) => [new Set(c.L.map((l) => season(parseDay(l.date)))).size, 4] });
    B.push({ id: 'xmas', icon: '🎄', name: 'Julrundan', desc: 'En runda någon av dagarna 24–26 december', group: 'Årstider', prog: (c) => [c.L.some((l) => /-12-2[456]$/.test(l.date)) ? 1 : 0, 1] });
    B.push({ id: 'newyear', icon: '🎆', name: 'Nyårslöftet', desc: 'En runda på nyårsdagen', group: 'Årstider', prog: (c) => [c.L.some((l) => /-01-01$/.test(l.date)) ? 1 : 0, 1] });
    B.push({ id: 'midsummer', icon: '🌸', name: 'Ljusaste kvällen', desc: 'En runda mellan 19 och 25 juni', group: 'Årstider', prog: (c) => [c.L.some((l) => { const m = /-06-(\d\d)$/.exec(l.date); return m && +m[1] >= 19 && +m[1] <= 25; }) ? 1 : 0, 1] });
    B.push({ id: 'critic', icon: '⭐', name: 'Recensenten', desc: 'Betygsätt 10 rundor', group: 'Övrigt', prog: (c) => [c.L.filter((l) => l.rating).length, 10] });
    B.push({ id: 'pb', icon: '⏱️', name: 'Personbästa', desc: 'Slå din egen tid på en rutt', group: 'Övrigt', prog: (c) => {
      const best = {}; let beat = 0;
      c.L.forEach((l) => { if (!l.durationMin) return; const k = l.routeId + l.mode; if (best[k] && l.durationMin < best[k]) beat = 1; if (!best[k] || l.durationMin < best[k]) best[k] = l.durationMin; });
      return [beat, 1];
    } });
    return B;
  }
  function evalBadges(s) {
    const ctx = { s, L: s.logs };
    return badgeDefs().map((b) => { const [cur, goal] = b.prog(ctx); return Object.assign({}, b, { cur, goal, done: cur >= goal }); });
  }

  /* ---------------- UI helpers ---------------- */

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2800);
  }
  function switchTab(t) {
    tab = t; localStorage.setItem(LS_TAB, t); history.replaceState(null, '', '#' + t);
    render(); window.scrollTo(0, 0);
  }
  const bar = (pct, cls = '') => `<div class="bar ${cls}"><div style="width:${Math.max(0, Math.min(100, pct * 100)).toFixed(1)}%"></div></div>`;
  const modeChip = (m) => `<span class="chip ${MODES[m].cls}">${MODES[m].icon} ${MODES[m].label}</span>`;

  function suggestion(s) {
    const notDone = state.routes.filter((r) => !s.byRoute[r.id]).sort((a, b) => difficulty(a) - difficulty(b) || a.distanceKm - b.distanceKm);
    if (notDone.length) return { r: notDone[0], why: 'Ny rutt att fånga!' };
    const sorted = [...state.routes].sort((a, b) => (s.byRoute[a.id].last || '').localeCompare(s.byRoute[b.id].last || ''));
    return sorted[0] ? { r: sorted[0], why: 'Längesedan sist' } : null;
  }

  /* ---------------- render ---------------- */

  function render() {
    $$('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    const view = $('#view');
    if (map) { map.remove(); map = null; }
    const s = computeStats();
    const fn = { home: renderHome, routes: renderRoutes, map: renderMap, stats: renderStats, badges: renderBadges, settings: renderSettings }[tab] || renderHome;
    view.innerHTML = fn(s);
    if (tab === 'map') initMap(s);
    renderSync();
  }

  function renderHome(s) {
    const L = s.level;
    const sug = suggestion(s);
    const today = new Date();
    const se = season(today);
    const seLogs = s.logs.filter((l) => { const d = parseDay(l.date); return season(d) === se && Math.abs(d - today) < 200 * 864e5; });
    const seKm = seLogs.reduce((a, l) => a + logKm(l), 0);
    const seUnique = new Set(seLogs.map((l) => l.routeId)).size;
    const badges = evalBadges(s);
    const next = badges.filter((b) => !b.done).sort((a, b) => b.cur / b.goal - a.cur / a.goal).slice(0, 3);
    const recent = [...s.logs].reverse().slice(0, 5);
    return `
      <section class="hero card">
        <div class="lvl"><div class="lvlnum">${L.level}</div><div><div class="muted small">Nivå ${L.level}${state.profile.name ? ' · ' + esc(state.profile.name) : ''}</div><div class="lvltitle">${esc(L.title)}</div></div></div>
        ${bar(L.pct, 'xp')}
        <div class="muted small">${fmt0(L.xp)} XP · ${fmt0(L.to - L.xp)} XP till nivå ${L.level + 1}</div>
      </section>

      <section class="grid3">
        <div class="card streak ${s.daily.doneNow ? 'lit' : ''}">
          <div class="big">🔥 ${s.daily.cur}</div><div class="lbl">dagar i rad</div>
          <div class="muted small">${s.daily.doneNow ? 'Klar för idag!' : s.daily.cur ? 'Gå en runda idag för att hålla elden vid liv' : 'Starta en ny streak idag'} · rekord ${s.daily.best}</div>
        </div>
        <div class="card streak ${s.weekly.doneNow ? 'lit' : ''}">
          <div class="big">📅 ${s.weekly.cur}</div><div class="lbl">veckor i rad</div>
          <div class="muted small">Denna vecka ${s.thisWeek}/${s.target} ${s.thisWeek >= s.target ? '✓' : ''} · rekord ${s.weekly.best}</div>
        </div>
        <div class="card streak">
          <div class="big">🗺️ ${s.unique}/${state.routes.length}</div><div class="lbl">rutter fångade</div>
          ${bar(s.unique / (state.routes.length || 1))}
        </div>
      </section>

      ${sug ? `<section class="card suggest">
        <div class="muted small">${esc(sug.why)}</div>
        <div class="sugrow">
          <div class="emoji">${esc(sug.r.emoji)}</div>
          <div class="grow"><h3>${esc(sug.r.name)}</h3><div class="muted small">${fmt1(sug.r.distanceKm)} km · ${fmt0(sug.r.elevationM)} hm · ${diffDots(difficulty(sug.r))}</div></div>
          <button class="btn primary" data-act="check" data-id="${esc(sug.r.id)}">✓ Klar!</button>
        </div>
      </section>` : ''}

      <section class="card">
        <h3>${SEASONS[se]}utmaningen</h3>
        <div class="challenge"><span>20 rundor</span>${bar(seLogs.length / 20)}<span class="small">${Math.min(seLogs.length, 20)}/20${seLogs.length >= 20 ? ' ✓' : ''}</span></div>
        <div class="challenge"><span>100 km</span>${bar(seKm / 100)}<span class="small">${fmt0(Math.min(seKm, 100))}/100${seKm >= 100 ? ' ✓' : ''}</span></div>
        <div class="challenge"><span>6 olika rutter</span>${bar(seUnique / 6)}<span class="small">${Math.min(seUnique, 6)}/6${seUnique >= 6 ? ' ✓' : ''}</span></div>
      </section>

      <section class="card">
        <h3>Nästan där</h3>
        ${next.map((b) => `<div class="nextbadge"><span class="bicon">${b.icon}</span><div class="grow"><b>${esc(b.name)}</b> <span class="muted small">${esc(b.desc)}</span>${bar(b.cur / b.goal)}</div></div>`).join('')}
      </section>

      <section class="card">
        <h3>Senaste rundorna</h3>
        ${recent.length ? recent.map((l) => logRow(l)).join('') : '<p class="muted">Inga rundor ännu. Välj en rutt under <a href="#routes" data-tab-link="routes">Rutter</a> och bocka av när du gått den!</p>'}
      </section>`;
  }

  function logRow(l) {
    const r = routeById(l.routeId);
    return `<div class="logrow">
      <span class="emoji sm">${esc(r?.emoji || '❔')}</span>
      <div class="grow"><b>${esc(r?.name || 'Borttagen rutt')}</b><div class="muted small">${fmtDate(l.date)} ${esc(l.time || '')} · ${MODES[l.mode]?.icon || ''} ${MODES[l.mode]?.label || ''}${l.durationMin ? ' · ' + fmtDur(l.durationMin) : ''}</div></div>
      <span class="stars">${l.rating ? '★'.repeat(l.rating) : ''}</span>
    </div>`;
  }

  function renderRoutes(s) {
    let list = state.routes.filter((r) => routeFilter.mode === 'all' || r.modes.includes(routeFilter.mode));
    const sorters = {
      difficulty: (a, b) => difficulty(a) - difficulty(b) || a.distanceKm - b.distanceKm,
      distance: (a, b) => a.distanceKm - b.distanceKm,
      elevation: (a, b) => b.elevationM - a.elevationM,
      todo: (a, b) => (!!s.byRoute[a.id] - !!s.byRoute[b.id]) || difficulty(a) - difficulty(b),
      popular: (a, b) => (s.byRoute[b.id]?.count || 0) - (s.byRoute[a.id]?.count || 0),
    };
    list = [...list].sort(sorters[routeFilter.sort] || sorters.difficulty);
    return `
      <div class="toolbar">
        <div class="seg">${[['all', 'Alla'], ...Object.entries(MODES).map(([k, m]) => [k, m.icon + ' ' + m.label])].map(([k, t]) => `<button class="${routeFilter.mode === k ? 'on' : ''}" data-act="filter-mode" data-v="${k}">${t}</button>`).join('')}</div>
        <select data-act="sort">${[['difficulty', 'Svårighet'], ['distance', 'Distans'], ['elevation', 'Höjdmeter'], ['todo', 'Ej klarade först'], ['popular', 'Mest gångna']].map(([k, t]) => `<option value="${k}" ${routeFilter.sort === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <button class="btn" data-act="route-new">+ Ny rutt</button>
      </div>
      <div class="routes">
        ${list.map((r) => {
          const b = s.byRoute[r.id];
          const d = difficulty(r);
          const pbs = b ? Object.values(b.best) : [];
          return `<article class="card route ${b ? 'caught' : ''}">
            <div class="rhead">
              <div class="emoji">${esc(r.emoji)}</div>
              <div class="grow">
                <h3>${esc(r.name)} ${b ? '<span class="caughtmark" title="Fångad">✔</span>' : ''}</h3>
                <div class="facts"><b>${fmt1(r.distanceKm)} km</b> · ${fmt0(r.elevationM)} hm · ${SURFACES[r.surface] || r.surface} · ${diffDots(d)} <span class="muted">${DIFF_NAMES[d]}</span></div>
              </div>
            </div>
            <p class="desc">${esc(r.description)}</p>
            <div class="chips">${r.modes.map(modeChip).join('')}${r.estimated ? '<span class="chip est" title="Distans och höjd är uppskattade. Ladda upp en GPX för exakta värden.">≈ uppskattad</span>' : '<span class="chip gpx">GPX</span>'}</div>
            ${b ? `<div class="muted small">Gången ${b.count} ${b.count === 1 ? 'gång' : 'gånger'} · senast ${fmtDate(b.last)}${b.ratings.length ? ' · ★ ' + fmt1(b.ratings.reduce((a, c) => a + c, 0) / b.ratings.length) : ''}${pbs.map((p) => ` · PB ${MODES[p.mode].icon} ${fmtDur(p.durationMin)}`).join('')}</div>` : ''}
            <div class="ractions">
              <button class="btn primary" data-act="check" data-id="${esc(r.id)}">✓ Klar!</button>
              <button class="btn ghost" data-act="route-edit" data-id="${esc(r.id)}">Redigera / GPX</button>
            </div>
          </article>`;
        }).join('')}
      </div>`;
  }

  function renderMap(s) {
    return `<section class="card mapcard">
      <div id="map"></div>
      <div class="maplegend small"><span><i class="lg caught"></i>Fångad rutt</span><span><i class="lg todo"></i>Ej fångad ännu</span><span>🏠 Start: ${esc(state.profile.home.name)}</span></div>
      ${state.routes.some((r) => !r.track) ? `<p class="muted small">${state.routes.filter((r) => !r.track).length} rutter saknar GPX och syns inte på kartan än. Ladda upp GPX under Rutter → Redigera, eller flera på en gång under Inställningar.</p>` : ''}
    </section>`;
  }
  function initMap(s) {
    if (!window.L) { $('#map').innerHTML = '<p class="muted">Kartan kunde inte laddas (offline?).</p>'; return; }
    const h = state.profile.home;
    map = L.map('map').setView([h.lat, h.lon], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
    L.marker([h.lat, h.lon], { icon: L.divIcon({ className: 'homeicon', html: '🏠', iconSize: [28, 28] }) }).addTo(map).bindPopup(esc(h.name));
    const bounds = [[h.lat, h.lon]];
    state.routes.filter((r) => r.track && r.track.length > 1).forEach((r) => {
      const caught = !!s.byRoute[r.id];
      const pts = r.track.map((p) => [p[0], p[1]]);
      bounds.push(...pts);
      L.polyline(pts, caught ? { color: '#2f8f4e', weight: 5, opacity: .9 } : { color: '#8a8f99', weight: 3, opacity: .8, dashArray: '6 6' })
        .addTo(map).bindPopup(`<b>${esc(r.emoji)} ${esc(r.name)}</b><br>${fmt1(r.distanceKm)} km · ${fmt0(r.elevationM)} hm<br>${caught ? 'Fångad ' + s.byRoute[r.id].count + '×' : 'Ej fångad ännu'}`);
    });
    if (bounds.length > 1) map.fitBounds(bounds, { padding: [20, 20] });
  }

  function renderStats(s) {
    if (!s.logs.length) return `<section class="card"><h3>Statistik</h3><p class="muted">Statistiken fylls på när du bockat av din första runda.</p></section>`;
    const first = parseDay(s.logs[0].date);
    const daysSince = Math.max(1, Math.round((new Date() - first) / 864e5) + 1);
    // månader (12 senaste)
    const now = new Date();
    const months = [];
    for (let i = 11; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push({ key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}`, label: MONTHS[d.getMonth()], km: 0, n: 0 }); }
    s.logs.forEach((l) => { const m = months.find((x) => x.key === l.date.slice(0, 7)); if (m) { m.km += logKm(l); m.n++; } });
    const maxKm = Math.max(1, ...months.map((m) => m.km));
    // veckodagar
    const wd = [0, 0, 0, 0, 0, 0, 0];
    s.logs.forEach((l) => { wd[(parseDay(l.date).getDay() + 6) % 7]++; });
    const maxWd = Math.max(1, ...wd);
    // tid på dygnet
    const tod = [['Morgon', 5, 10], ['Förmiddag', 10, 12], ['Eftermiddag', 12, 17], ['Kväll', 17, 21], ['Natt', 21, 29]].map(([n, a, b]) => ({ n, c: s.logs.filter((l) => { let h = +String(l.time || '12').slice(0, 2); if (h < 5) h += 24; return h >= a && h < b; }).length }));
    const maxTod = Math.max(1, ...tod.map((t) => t.c));
    // heatmap 26 veckor
    const kmPerDay = {};
    s.logs.forEach((l) => { kmPerDay[l.date] = (kmPerDay[l.date] || 0) + logKm(l); });
    const start = addDays(weekStart(now), -25 * 7);
    let cols = '';
    for (let w = 0; w < 26; w++) {
      let cells = '';
      for (let d = 0; d < 7; d++) {
        const day = addDays(start, w * 7 + d); const k = dayKey(day);
        const km = kmPerDay[k] || 0;
        const lvl = day > now ? 'f' : km === 0 ? 0 : km < 3 ? 1 : km < 6 ? 2 : km < 10 ? 3 : 4;
        cells += `<i class="h${lvl}" data-tip="${fmtDate(k)}: ${km ? fmt1(km) + ' km' : 'ingen runda'}"></i>`;
      }
      cols += `<div class="hcol">${cells}</div>`;
    }
    const routeRows = state.routes.map((r) => ({ r, b: s.byRoute[r.id] })).filter((x) => x.b).sort((a, b) => b.b.count - a.b.count);
    const funDist = [['Genarp → Lund', 20], ['Genarp → Malmö', 25], ['Genarp → Ystad', 40], ['Skåne på längden', 130], ['Genarp → Stockholm', 600], ['Sverige på längden', 1570]];
    const nextFun = funDist.find(([, d]) => d > s.km) || funDist[funDist.length - 1];
    const doneFun = funDist.filter(([, d]) => d <= s.km).pop();

    return `
      <section class="grid4">
        <div class="card kpi"><div class="big">${s.logs.length}</div><div class="lbl">rundor</div></div>
        <div class="card kpi"><div class="big">${fmt1(s.km)}</div><div class="lbl">km totalt</div></div>
        <div class="card kpi"><div class="big">${fmt0(s.hm)}</div><div class="lbl">höjdmeter</div></div>
        <div class="card kpi"><div class="big">${s.avgRating ? '★ ' + fmt1(s.avgRating) : '–'}</div><div class="lbl">snittbetyg</div></div>
      </section>
      <section class="grid4">
        <div class="card kpi"><div class="mid">${fmt1(s.km / s.logs.length)} km</div><div class="lbl">snitt per runda</div></div>
        <div class="card kpi"><div class="mid">${fmt1(s.km / daysSince * 7)} km</div><div class="lbl">per vecka sedan start</div></div>
        <div class="card kpi"><div class="mid">${s.minutes ? fmtDur(s.minutes) : '–'}</div><div class="lbl">loggad tid ute</div></div>
        <div class="card kpi"><div class="mid">${s.daily.best} / ${s.weekly.best}</div><div class="lbl">rekordstreak dag / vecka</div></div>
      </section>

      <section class="card">
        <h3>Resan hittills</h3>
        <p>${doneFun ? `Du har gått längre än <b>${doneFun[0]}</b> (${doneFun[1]} km)! ` : ''}Nästa mål: <b>${nextFun[0]}</b>, ${fmt1(Math.max(0, nextFun[1] - s.km))} km kvar.</p>
        ${bar(s.km / nextFun[1])}
      </section>

      <section class="card">
        <h3>Aktivitet, senaste 26 veckorna</h3>
        <div class="heat"><div class="hdays">${WEEKDAYS.map((d, i) => `<span>${i % 2 ? '' : d}</span>`).join('')}</div><div class="hgrid">${cols}</div></div>
        <div class="hlegend small muted">Mindre <i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i> Mer (km per dag)</div>
      </section>

      <section class="card">
        <h3>Kilometer per månad</h3>
        <div class="vbars">${months.map((m) => `<div class="vb" data-tip="${m.label}: ${fmt1(m.km)} km, ${m.n} rundor"><div class="vbv">${m.km === maxKm && m.km > 0 ? fmt0(m.km) : ''}</div><div class="vbf" style="height:${(m.km / maxKm * 100).toFixed(1)}%"></div><div class="vbl">${m.label}</div></div>`).join('')}</div>
      </section>

      <section class="grid2">
        <div class="card">
          <h3>Sätt</h3>
          ${Object.entries(MODES).map(([k, M]) => `<div class="hb"><span class="hbl">${M.icon} ${M.label}</span><div class="hbt"><div class="hbf ${M.cls}" style="width:${(s.byMode[k].count / s.logs.length * 100).toFixed(1)}%"></div></div><span class="hbv">${s.byMode[k].count} st · ${fmt1(s.byMode[k].km)} km</span></div>`).join('')}
        </div>
        <div class="card">
          <h3>Veckodagar</h3>
          ${WEEKDAYS.map((d, i) => `<div class="hb"><span class="hbl">${d}</span><div class="hbt"><div class="hbf" style="width:${(wd[i] / maxWd * 100).toFixed(1)}%"></div></div><span class="hbv">${wd[i]}</span></div>`).join('')}
        </div>
        <div class="card">
          <h3>Tid på dygnet</h3>
          ${tod.map((t) => `<div class="hb"><span class="hbl">${t.n}</span><div class="hbt"><div class="hbf" style="width:${(t.c / maxTod * 100).toFixed(1)}%"></div></div><span class="hbv">${t.c}</span></div>`).join('')}
        </div>
        <div class="card">
          <h3>Per rutt</h3>
          <table class="tbl"><thead><tr><th>Rutt</th><th>Antal</th><th>Betyg</th><th>PB</th></tr></thead><tbody>
          ${routeRows.map(({ r, b }) => `<tr><td>${esc(r.emoji)} ${esc(r.name)}</td><td>${b.count}</td><td>${b.ratings.length ? '★ ' + fmt1(b.ratings.reduce((a, c) => a + c, 0) / b.ratings.length) : '–'}</td><td>${Object.values(b.best).map((p) => MODES[p.mode].icon + ' ' + fmtDur(p.durationMin)).join('<br>') || '–'}</td></tr>`).join('')}
          </tbody></table>
        </div>
      </section>

      <section class="card">
        <h3>Alla rundor</h3>
        <table class="tbl log"><thead><tr><th>Datum</th><th>Rutt</th><th>Sätt</th><th>Tid</th><th>Betyg</th><th>XP</th><th></th></tr></thead><tbody>
        ${[...s.perLog].reverse().map(({ log: l, xp, first }) => `<tr><td>${fmtDate(l.date)} ${esc(l.time || '')}</td><td>${esc(routeById(l.routeId)?.name || '–')}${first ? ' <span class="chip new">Ny!</span>' : ''}</td><td>${MODES[l.mode]?.icon || ''}</td><td>${l.durationMin ? fmtDur(l.durationMin) : ''}</td><td>${l.rating ? '★'.repeat(l.rating) : ''}</td><td>+${xp}</td><td><button class="btn tiny ghost" data-act="log-edit" data-id="${esc(l.id)}">✎</button></td></tr>`).join('')}
        </tbody></table>
      </section>`;
  }

  function renderBadges(s) {
    const badges = evalBadges(s);
    const groups = [...new Set(badges.map((b) => b.group))];
    const done = badges.filter((b) => b.done).length;
    return `
      <section class="card"><h3>${done} av ${badges.length} badges</h3>${bar(done / badges.length)}</section>
      ${groups.map((g) => `<section class="card"><h3>${esc(g)}</h3><div class="badges">
        ${badges.filter((b) => b.group === g).map((b) => `<div class="badge ${b.done ? 'done' : ''}" data-tip="${esc(b.desc)} (${fmt0(Math.min(b.cur, b.goal))}/${fmt0(b.goal)})">
          <div class="bicon">${b.icon}</div><div class="bname">${esc(b.name)}</div>
          ${b.done ? '<div class="small ok">Upplåst</div>' : bar(b.cur / b.goal)}
        </div>`).join('')}
      </div></section>`).join('')}`;
  }

  function renderSettings() {
    const p = state.profile;
    return `
      <section class="card">
        <h3>Profil</h3>
        <label class="field">Namn<input data-prof="name" value="${esc(p.name)}"></label>
        <label class="field">Veckomål (rundor per vecka för att hålla veckostreaken)<input type="number" min="1" max="14" data-prof="weeklyTarget" value="${esc(p.weeklyTarget)}"></label>
        <label class="field">Startpunkt<input data-home="name" value="${esc(p.home.name)}"></label>
        <div class="row"><label class="field">Latitud<input type="number" step="0.0001" data-home="lat" value="${esc(p.home.lat)}"></label><label class="field">Longitud<input type="number" step="0.0001" data-home="lon" value="${esc(p.home.lon)}"></label></div>
        <p class="muted small">Tips: högerklicka/långtryck på platsen i Google Maps för att kopiera koordinaterna.</p>
      </section>

      <section class="card">
        <h3>Synka mellan dator och telefon</h3>
        <p class="small">All data ligger i <code>${esc(gh.path)}</code> i repot. Med en GitHub-token sparas varje avbockning automatiskt dit, och andra enheter hämtar den när appen öppnas. Ändringar från två enheter slås ihop, så inget skrivs över. Varje enhet behöver tokenen inlagd en gång.</p>
        <label class="field">GitHub-token (fine-grained, endast detta repo, Contents: Read and write)
          <input type="password" data-gh="token" value="${esc(gh.token)}" placeholder="github_pat_…" autocomplete="off"></label>
        <details><summary class="small">Avancerat</summary>
          <div class="row">
            <label class="field">Ägare<input data-gh="owner" value="${esc(gh.owner)}"></label>
            <label class="field">Repo<input data-gh="repo" value="${esc(gh.repo)}"></label>
            <label class="field">Gren<input data-gh="branch" value="${esc(gh.branch)}"></label>
            <label class="field">Fil<input data-gh="path" value="${esc(gh.path)}"></label>
          </div>
        </details>
        <div class="row"><button class="btn primary" data-act="sync">⟳ Synka nu</button></div>
        <p class="muted small">Skapa token: github.com → Settings → Developer settings → Personal access tokens → Fine-grained tokens. Tokenen sparas bara i den här webbläsaren. Obs: repot är publikt, så loggen i data.json går att läsa för den som letar.</p>
      </section>

      <section class="card">
        <h3>Ladda upp GPX-filer</h3>
        <p class="small">Välj en eller flera GPX-filer. Finns en rutt med samma namn som filen (eller GPX-spårets namn) uppdateras den, annars skapas en ny rutt. Distans och höjdmeter räknas ut automatiskt.</p>
        <input type="file" accept=".gpx,application/gpx+xml" multiple data-act="gpx-bulk">
      </section>

      <section class="card">
        <h3>Backup</h3>
        <div class="row">
          <button class="btn" data-act="export">Exportera data.json</button>
          <label class="btn">Importera fil<input type="file" accept=".json" data-act="import" hidden></label>
          <button class="btn ghost" data-act="reset-local">Läs om från repot</button>
        </div>
      </section>`;
  }

  /* ---------------- dialogs ---------------- */

  function openDialog(html, onReady) {
    const dlg = $('#dlg');
    dlg.innerHTML = html;
    dlg.showModal();
    onReady && onReady(dlg);
  }
  const closeDialog = () => $('#dlg').close();

  function checkDialog(routeId, logId) {
    const existing = logId ? state.logs.find((l) => l.id === logId) : null;
    const r = routeById(existing ? existing.routeId : routeId);
    if (!r) return;
    const now = new Date();
    const lastMode = [...state.logs].reverse().find((l) => l.routeId === r.id)?.mode;
    const mode = existing?.mode || (r.modes.includes(lastMode) ? lastMode : r.modes[0]);
    const v = existing || { date: dayKey(now), time: `${pad(now.getHours())}:${pad(now.getMinutes())}`, rating: 0, durationMin: '' };
    openDialog(`
      <form method="dialog" class="dform" id="checkForm">
        <div class="dhead"><span class="emoji">${esc(r.emoji)}</span><div><h3>${esc(r.name)}</h3><div class="muted small">${fmt1(r.distanceKm)} km · ${fmt0(r.elevationM)} hm</div></div></div>
        <div class="seg modes">${r.modes.map((m) => `<label><input type="radio" name="mode" value="${m}" ${m === mode ? 'checked' : ''}><span>${MODES[m].icon} ${MODES[m].label}</span></label>`).join('')}</div>
        <div class="row"><label class="field">Datum<input type="date" name="date" value="${esc(v.date)}" required></label><label class="field">Starttid<input type="time" name="time" value="${esc(v.time)}"></label></div>
        <div class="field">Betyg (valfritt)<div class="rating">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star ${n <= (v.rating || 0) ? 'on' : ''}" data-star="${n}">★</button>`).join('')}</div><input type="hidden" name="rating" value="${v.rating || 0}"></div>
        <details ${v.durationMin ? 'open' : ''}><summary class="small">Lägg till tid för personbästa (valfritt)</summary><label class="field">Minuter<input type="number" name="durationMin" min="1" max="1440" value="${esc(v.durationMin)}"></label></details>
        <div class="dactions">
          ${existing ? '<button type="button" class="btn danger" data-act="log-delete">Ta bort</button>' : ''}
          <span class="grow"></span>
          <button type="button" class="btn ghost" data-act="close">Avbryt</button>
          <button type="submit" class="btn primary">${existing ? 'Spara' : '✓ Bocka av'}</button>
        </div>
      </form>`, (dlg) => {
      dlg.querySelector('.rating').addEventListener('click', (e) => {
        const n = +e.target.dataset.star; if (!n) return;
        const inp = dlg.querySelector('[name=rating]'); const val = +inp.value === n ? 0 : n; inp.value = val;
        $$('.star', dlg).forEach((s) => s.classList.toggle('on', +s.dataset.star <= val));
      });
      dlg.querySelector('[data-act=log-delete]')?.addEventListener('click', () => {
        if (!confirm('Ta bort rundan?')) return;
        state.logs = state.logs.filter((l) => l.id !== existing.id);
        state.deleted.push(existing.id);
        closeDialog(); commit(); render(); toast('Rundan borttagen');
      });
      $('#checkForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        closeDialog();
        const before = computeStats();
        const beforeBadges = new Set(evalBadges(before).filter((b) => b.done).map((b) => b.id));
        const log = Object.assign(existing || { id: uid('l'), routeId: r.id }, {
          mode: f.get('mode'), date: f.get('date'), time: f.get('time') || '',
          rating: +f.get('rating') || 0, durationMin: +f.get('durationMin') || null, updatedAt: nowIso(),
        });
        if (!existing) state.logs.push(log);
        commit();
        const after = computeStats();
        render();
        if (!existing) celebrate(before, after, beforeBadges, log);
        else toast('Sparat');
      });
    });
  }

  function celebrate(before, after, beforeBadges, log) {
    const newBadges = evalBadges(after).filter((b) => b.done && !beforeBadges.has(b.id));
    const gained = after.xp - before.xp;
    const lvlUp = after.level.level > before.level.level;
    const firstCatch = !before.byRoute[log.routeId];
    const r = routeById(log.routeId);
    openDialog(`<div class="celebrate">
      <div class="confetti">${Array.from({ length: 24 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
      <div class="cbig">${firstCatch ? '🎉' : '💪'}</div>
      <h2>${firstCatch ? `Du fångade ${esc(r.name)}!` : 'Bra jobbat!'}</h2>
      <p class="xpgain">+${gained} XP</p>
      ${lvlUp ? `<p class="lvlup">⬆️ Nivå ${after.level.level}: <b>${esc(after.level.title)}</b></p>` : ''}
      <p>🔥 ${after.daily.cur} ${after.daily.cur === 1 ? 'dag' : 'dagar'} i rad · 📅 ${after.weekly.cur} ${after.weekly.cur === 1 ? 'vecka' : 'veckor'} i rad</p>
      ${newBadges.length ? `<div class="newbadges">${newBadges.map((b) => `<div class="badge done"><div class="bicon">${b.icon}</div><div class="bname">${esc(b.name)}</div></div>`).join('')}</div>` : ''}
      <button class="btn primary" data-act="close">Toppen!</button>
    </div>`);
  }

  function routeDialog(id) {
    const r = id ? routeById(id) : { id: '', name: '', emoji: '📍', modes: ['walk'], surface: 'blandat', distanceKm: '', elevationM: '', difficulty: null, description: '', track: null, estimated: true };
    let pending = null;
    openDialog(`
      <form method="dialog" class="dform" id="routeForm">
        <h3>${id ? 'Redigera rutt' : 'Ny rutt'}</h3>
        <div class="row"><label class="field narrow">Ikon<input name="emoji" value="${esc(r.emoji)}" maxlength="4"></label><label class="field">Namn<input name="name" value="${esc(r.name)}" required></label></div>
        <div class="field">Passar för<div class="seg">${Object.entries(MODES).map(([k, M]) => `<label><input type="checkbox" name="modes" value="${k}" ${r.modes.includes(k) ? 'checked' : ''}><span>${M.icon} ${M.label}</span></label>`).join('')}</div></div>
        <div class="field">GPX-fil<input type="file" accept=".gpx,application/gpx+xml" name="gpx"><span class="small muted" id="gpxInfo">${r.track ? `Spår med ${r.track.length} punkter finns.` : 'Ingen GPX än, värdena nedan är uppskattade.'}</span></div>
        <div class="row">
          <label class="field">Distans (km)<input type="number" step="0.1" name="distanceKm" value="${esc(r.distanceKm)}" required></label>
          <label class="field">Höjdmeter<input type="number" name="elevationM" value="${esc(r.elevationM)}"></label>
        </div>
        <div class="row">
          <label class="field">Underlag<select name="surface">${Object.entries(SURFACES).map(([k, t]) => `<option value="${k}" ${r.surface === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <label class="field">Svårighet<select name="difficulty"><option value="">Automatisk</option>${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${r.difficulty === n ? 'selected' : ''}>${n} · ${DIFF_NAMES[n]}</option>`).join('')}</select></label>
        </div>
        <label class="field">Beskrivning<textarea name="description" rows="3">${esc(r.description)}</textarea></label>
        <div class="dactions">
          ${id ? '<button type="button" class="btn danger" data-act="route-delete">Ta bort</button>' : ''}
          <span class="grow"></span>
          <button type="button" class="btn ghost" data-act="close">Avbryt</button>
          <button type="submit" class="btn primary">Spara</button>
        </div>
      </form>`, (dlg) => {
      dlg.querySelector('[name=gpx]').addEventListener('change', async (e) => {
        const file = e.target.files[0]; if (!file) return;
        try {
          pending = parseGpx(await file.text());
          dlg.querySelector('[name=distanceKm]').value = pending.distanceKm;
          dlg.querySelector('[name=elevationM]').value = pending.elevationM;
          if (!dlg.querySelector('[name=name]').value) dlg.querySelector('[name=name]').value = pending.name || file.name.replace(/\.gpx$/i, '');
          $('#gpxInfo').textContent = `✓ ${pending.track.length} punkter · ${fmt1(pending.distanceKm)} km · ${pending.elevationM} hm`;
        } catch (err) { alert(err.message); }
      });
      dlg.querySelector('[data-act=route-delete]')?.addEventListener('click', () => {
        const n = state.logs.filter((l) => l.routeId === id).length;
        if (!confirm(`Ta bort rutten${n ? ` och dess ${n} loggade rundor` : ''}?`)) return;
        state.deleted.push(id, ...state.logs.filter((l) => l.routeId === id).map((l) => l.id));
        state.routes = state.routes.filter((x) => x.id !== id);
        state.logs = state.logs.filter((l) => l.routeId !== id);
        closeDialog(); commit(); render();
      });
      $('#routeForm').addEventListener('submit', (e) => {
        const f = new FormData(e.target);
        const modes = f.getAll('modes');
        e.preventDefault();
        if (!modes.length) { alert('Välj minst ett sätt'); return; }
        closeDialog();
        const upd = {
          name: f.get('name').trim(), emoji: f.get('emoji').trim() || '📍', modes, surface: f.get('surface'),
          distanceKm: +f.get('distanceKm') || 0, elevationM: +f.get('elevationM') || 0,
          difficulty: +f.get('difficulty') || null, description: f.get('description').trim(), updatedAt: nowIso(),
        };
        if (pending) Object.assign(upd, { track: pending.track, estimated: false });
        if (id) Object.assign(r, upd);
        else state.routes.push(Object.assign({ id: uid('r'), estimated: !pending, track: null }, upd));
        commit(); render(); toast('Rutten sparad');
      });
    });
  }

  async function bulkGpx(files) {
    let created = 0, updated = 0;
    for (const file of files) {
      try {
        const g = parseGpx(await file.text());
        const base = file.name.replace(/\.gpx$/i, '').trim();
        const norm = (s) => String(s).toLowerCase().replace(/[^a-zåäö0-9]/g, '');
        const match = state.routes.find((r) => [base, g.name].filter(Boolean).some((n) => norm(n) === norm(r.name) || norm(n) === norm(r.id)));
        const upd = { distanceKm: g.distanceKm, elevationM: g.elevationM, track: g.track, estimated: false, updatedAt: nowIso() };
        if (match) { Object.assign(match, upd); updated++; }
        else { state.routes.push(Object.assign({ id: uid('r'), name: g.name || base, emoji: '📍', modes: ['walk'], surface: 'blandat', difficulty: null, description: '' }, upd)); created++; }
      } catch (err) { alert(`${file.name}: ${err.message}`); }
    }
    commit(); render();
    toast(`${updated} rutter uppdaterade, ${created} nya`);
  }

  /* ---------------- events ---------------- */

  document.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('#tabs button');
    if (tabBtn) { switchTab(tabBtn.dataset.tab); return; }
    const link = e.target.closest('[data-tab-link]');
    if (link) { e.preventDefault(); switchTab(link.dataset.tabLink); return; }
    const b = e.target.closest('[data-act]');
    if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
    const id = b.dataset.id;
    switch (b.dataset.act) {
      case 'check': checkDialog(id); break;
      case 'log-edit': checkDialog(null, id); break;
      case 'route-edit': routeDialog(id); break;
      case 'route-new': routeDialog(null); break;
      case 'close': closeDialog(); break;
      case 'filter-mode': routeFilter.mode = b.dataset.v; render(); break;
      case 'sync':
        if (!gh.token) { toast('Lägg in en GitHub-token först'); if (tab !== 'settings') switchTab('settings'); }
        ghSync().catch(showSyncError); break;
      case 'export': {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'data.json'; a.click();
        break;
      }
      case 'reset-local':
        if (!confirm('Läsa in data.json från repot igen? Osynkade ändringar på den här enheten försvinner.')) return;
        localStorage.removeItem(LS_DATA); gh.sha = ''; gh.dirty = false; saveGh();
        loadInitial().then(() => ghSync({ quiet: true }).catch(() => {})).then(render);
        break;
    }
  });

  document.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.dataset.act === 'sort') { routeFilter.sort = el.value; render(); return; }
    if (el.dataset.act === 'gpx-bulk') { await bulkGpx([...el.files]); return; }
    if (el.dataset.act === 'import') {
      try { state = merge(state, normalize(JSON.parse(await el.files[0].text()))); commit(); render(); toast('Importerat och sammanslaget'); }
      catch (err) { alert('Kunde inte läsa filen: ' + err.message); }
      return;
    }
    if (el.dataset.prof) {
      state.profile[el.dataset.prof] = el.type === 'number' ? Math.max(1, +el.value || 1) : el.value;
      state.profile.updatedAt = nowIso(); commit(); toast('Sparat'); return;
    }
    if (el.dataset.home) {
      state.profile.home[el.dataset.home] = el.type === 'number' ? +el.value : el.value;
      state.profile.updatedAt = nowIso(); commit(); toast('Sparat'); return;
    }
    if (el.dataset.gh) {
      gh[el.dataset.gh] = el.value.trim(); if (el.dataset.gh !== 'token') gh.sha = '';
      saveGh(); renderSync();
      if (el.dataset.gh === 'token' && gh.token) ghSync().catch(showSyncError);
    }
  });

  // tooltip för diagram och badges (hover på dator, tryck på mobil)
  const tip = $('#tip');
  function showTip(el, x, y) {
    tip.textContent = el.dataset.tip; tip.classList.add('show');
    const w = tip.offsetWidth;
    tip.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x - w / 2)) + 'px';
    tip.style.top = (y - tip.offsetHeight - 12 + window.scrollY) + 'px';
  }
  document.addEventListener('pointerover', (e) => { const el = e.target.closest('[data-tip]'); if (el && e.pointerType === 'mouse') { const r = el.getBoundingClientRect(); showTip(el, r.left + r.width / 2, r.top); } });
  document.addEventListener('pointerout', (e) => { if (e.target.closest('[data-tip]')) tip.classList.remove('show'); });
  document.addEventListener('pointerdown', (e) => { const el = e.target.closest('[data-tip]'); if (el && e.pointerType !== 'mouse') { const r = el.getBoundingClientRect(); showTip(el, r.left + r.width / 2, r.top); } else if (!el) tip.classList.remove('show'); });

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ghSync({ quiet: true }).catch(() => {}); });

  (async () => {
    await loadInitial();
    render();
    ghSync({ quiet: true }).catch((err) => { gh.error = err.message; renderSync(); });
  })();
})();
