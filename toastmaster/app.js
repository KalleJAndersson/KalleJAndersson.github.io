/* Toastmasterverktyg – Ted & Evelina
 * Data: data.json i repot. Ändringar sparas automatiskt i webbläsaren (localStorage)
 * och kan sparas tillbaka till GitHub (Inställningar) eller exporteras som fil.
 */
(() => {
  'use strict';

  const LS_DATA = 'tm-data-v1';
  const LS_GH = 'tm-github-v1';
  const LS_LIVE = 'tm-live-v1';
  const LS_TAB = 'tm-tab';

  const TYPES = {
    forberedelse: 'Förberedelse', vigsel: 'Vigsel', transport: 'Transport', mingel: 'Mingel',
    middag: 'Middag', tal: 'Tal', underhallning: 'Underhållning', dans: 'Dans', ovrigt: 'Övrigt',
  };
  const TYPE_COLORS = {
    forberedelse: '#b9b3a6', vigsel: '#9c7c4e', transport: '#9aa5ad', mingel: '#c9b27c', middag: '#8fa889',
    tal: '#c98a8a', underhallning: '#a58cb3', dans: '#7891a3', ovrigt: '#d5d0c6',
  };
  const SIDES = { brud: 'Brudens sida', brudgum: 'Brudgummens sida', 'båda': 'Båda' };

  let state = null;
  let tab = location.hash.slice(1) || localStorage.getItem(LS_TAB) || 'guests';
  let selectedGuest = null; // för bordsplacering
  let guestFilter = '';
  let presFilter = 'alla';
  let presSort = 'bord';
  let unseatedFilter = '';
  let liveTimer = null;

  const gh = Object.assign({
    owner: 'KalleJAndersson', repo: 'KalleJAndersson.github.io', branch: 'main',
    path: 'toastmaster/data.json', token: '', sha: '', dirty: false, lastSync: '',
  }, JSON.parse(localStorage.getItem(LS_GH) || '{}'));

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p) => p + '-' + Math.random().toString(36).slice(2, 9);

  /* ---------------- storage ---------------- */

  function normalize(d) {
    d.meta = Object.assign({ couple: '', date: '', hosts: '', dayStart: '08:00', warnPartnersAdjacent: true, warnSameGenderAdjacent: true }, d.meta || {});
    d.guests = d.guests || [];
    d.tables = d.tables || [];
    d.schedule = d.schedule || [];
    d.guests.forEach((g) => {
      for (const k of ['name', 'birthYear', 'gender', 'side', 'relation', 'fact', 'phone', 'diet', 'partnerId', 'presentation']) if (g[k] == null) g[k] = '';
      g.speech = !!g.speech;
    });
    return d;
  }

  function save(markDirty = true) {
    localStorage.setItem(LS_DATA, JSON.stringify(state));
    if (markDirty) { gh.dirty = true; saveGh(); }
    renderSync();
  }
  function saveGh() { localStorage.setItem(LS_GH, JSON.stringify(gh)); }

  let saveTimer = null;
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(() => save(), 400); }

  async function loadInitial() {
    const local = localStorage.getItem(LS_DATA);
    if (local) { state = normalize(JSON.parse(local)); return; }
    await loadFromRepoFile();
  }

  async function loadFromRepoFile() {
    const r = await fetch('data.json?t=' + Date.now());
    state = normalize(await r.json());
    gh.dirty = false; saveGh();
    save(false);
  }

  /* ---------------- GitHub sync ---------------- */

  function b64encodeUtf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function b64decodeUtf8(b64) {
    const bin = atob(b64.replace(/\s/g, ''));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  function ghUrl() { return `https://api.github.com/repos/${gh.owner}/${gh.repo}/contents/${gh.path}`; }
  function ghHeaders() {
    const h = { Accept: 'application/vnd.github+json' };
    if (gh.token) h.Authorization = 'Bearer ' + gh.token;
    return h;
  }

  async function ghPull({ force = false } = {}) {
    if (gh.dirty && !force && !confirm('Du har lokala ändringar som inte sparats till GitHub. Vill du skriva över dem med versionen från GitHub?')) return;
    const r = await fetch(ghUrl() + '?ref=' + gh.branch + '&t=' + Date.now(), { headers: ghHeaders(), cache: 'no-store' });
    if (!r.ok) throw new Error('Kunde inte hämta från GitHub (' + r.status + ')');
    const j = await r.json();
    state = normalize(JSON.parse(b64decodeUtf8(j.content)));
    gh.sha = j.sha; gh.dirty = false; gh.lastSync = new Date().toISOString(); saveGh();
    save(false);
    render();
    toast('Hämtade senaste versionen från GitHub');
  }

  async function ghPush() {
    if (!gh.token) { toast('Lägg in en GitHub-token under Inställningar först'); switchTab('settings'); return; }
    // hämta aktuell sha för att upptäcka konflikter
    const cur = await fetch(ghUrl() + '?ref=' + gh.branch + '&t=' + Date.now(), { headers: ghHeaders(), cache: 'no-store' });
    let remoteSha = '';
    if (cur.ok) remoteSha = (await cur.json()).sha;
    if (remoteSha && !gh.sha) {
      if (!confirm('Du har inte hämtat från GitHub i den här webbläsaren. Vill du ändå skriva över versionen på GitHub med din?')) return;
    } else if (gh.sha && remoteSha && gh.sha !== remoteSha) {
      if (!confirm('Någon annan (t.ex. din medvärd) har sparat en nyare version på GitHub sedan du senast hämtade.\n\nOK = skriv över deras ändringar med dina\nAvbryt = avbryt (hämta sedan deras version först)')) return;
    }
    const who = gh.who ? ` (${gh.who})` : '';
    const body = {
      message: 'Toastmaster: uppdatera data' + who,
      content: b64encodeUtf8(JSON.stringify(state, null, 2) + '\n'),
      branch: gh.branch,
    };
    if (remoteSha) body.sha = remoteSha;
    const r = await fetch(ghUrl(), { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, ghHeaders()), body: JSON.stringify(body) });
    if (!r.ok) throw new Error('Kunde inte spara till GitHub (' + r.status + '): ' + (await r.text()).slice(0, 200));
    const j = await r.json();
    gh.sha = j.content.sha; gh.dirty = false; gh.lastSync = new Date().toISOString(); saveGh();
    renderSync();
    toast('Sparat till GitHub ✓');
  }

  /** Vid start: finns en nyare version på GitHub? Hämta den automatiskt om inga lokala ändringar finns. */
  async function checkRemote() {
    try {
      const r = await fetch(ghUrl() + '?ref=' + gh.branch + '&t=' + Date.now(), { headers: ghHeaders(), cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      if (j.sha === gh.sha) return;
      if (!gh.dirty) {
        state = normalize(JSON.parse(b64decodeUtf8(j.content)));
        gh.sha = j.sha; gh.lastSync = new Date().toISOString(); saveGh();
        save(false); render();
        toast('Hämtade senaste versionen från GitHub');
      } else {
        toast('Det finns en nyare version på GitHub. Spara eller hämta för att synka.');
      }
    } catch (err) { console.warn(err); }
  }

  function renderSync() {
    const el = $('#syncStatus');
    if (!el) return;
    const last = gh.lastSync ? new Date(gh.lastSync).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' }) : 'aldrig';
    el.innerHTML = `
      <span class="dot ${gh.dirty ? 'dirty' : ''}"></span>
      <span>${gh.dirty ? 'Osparade ändringar' : 'Synkat'} · senast ${esc(last)}</span>
      <button class="btn icon" data-act="gh-pull" title="Hämta senaste från GitHub">⟳ Hämta</button>
      <button class="btn icon primary" data-act="gh-push" title="Spara till GitHub">Spara</button>`;
  }

  /* ---------------- helpers ---------------- */

  function weddingYear() {
    const y = parseInt((state.meta.date || '').slice(0, 4), 10);
    return y || new Date().getFullYear();
  }
  function age(g) {
    const y = parseInt(g.birthYear, 10);
    if (!y || y < 1900) return null;
    return weddingYear() - y;
  }
  const guestById = (id) => state.guests.find((g) => g.id === id);
  function seatMap() {
    const m = {};
    state.tables.forEach((t, ti) => t.seats.forEach((gid, si) => { if (gid) m[gid] = { t, ti, si }; }));
    return m;
  }
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
  const fmt1 = (n) => (n == null ? '–' : (Math.round(n * 10) / 10).toLocaleString('sv-SE'));
  const shortName = (n) => {
    const p = String(n || '').trim().split(/\s+/);
    return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || '?';
  };

  function toMin(hhmm) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
    return m ? (+m[1]) * 60 + (+m[2]) : null;
  }
  function fmtTime(min) {
    const m = ((Math.round(min) % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }
  function fmtDur(min) {
    min = Math.round(min);
    const h = Math.floor(Math.abs(min) / 60), m = Math.abs(min) % 60;
    return (min < 0 ? '-' : '') + (h ? `${h} h ${m ? m + ' min' : ''}` : `${m} min`).trim();
  }

  /** Beräknar start/slut (minuter från midnatt på bröllopsdagen) för alla programpunkter. */
  function computeSchedule() {
    const dayStart = toMin(state.meta.dayStart) ?? 480;
    let t = dayStart;
    return state.schedule.map((it) => {
      const out = { item: it, warn: '', gap: 0 };
      let fixed = toMin(it.fixed);
      if (fixed != null) {
        if (fixed < dayStart - 60) fixed += 1440; // efter midnatt
        if (fixed < t) out.warn = `Krockar: föregående punkt slutar ${fmtTime(t)}, ${fmtDur(t - fixed)} efter låst tid`;
        else if (fixed > t) out.gap = fixed - t;
        t = fixed;
      }
      out.start = t;
      out.end = t + (+it.duration || 0);
      t = out.end;
      return out;
    });
  }

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ---------------- render: shell ---------------- */

  function switchTab(t) {
    tab = t; localStorage.setItem(LS_TAB, t); history.replaceState(null, '', '#' + t);
    $$('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === t));
    render();
  }

  /** Rendera om men behåll fokus på det fält användaren tabbade/klickade till. */
  function renderKeepFocus() {
    setTimeout(() => {
      const el = document.activeElement;
      let sel = null;
      if (el && el !== document.body && $('#view').contains(el)) {
        const attrs = ['data-f', 'data-sf', 'data-tf', 'data-meta', 'data-gh', 'data-pres'];
        const own = attrs.find((a) => el.hasAttribute(a));
        const ctx = el.closest('[data-g]') ? `[data-g="${el.closest('[data-g]').dataset.g}"] ` : el.closest('[data-s]') ? `[data-s="${el.closest('[data-s]').dataset.s}"] ` : '';
        if (own) sel = ctx + `[${own}="${el.getAttribute(own)}"]` + (el.dataset.t != null ? `[data-t="${el.dataset.t}"]` : '');
      }
      render();
      if (sel) { const n = $(sel, $('#view')); if (n) n.focus(); }
    }, 0);
  }

  function render() {
    $('#coupleName').textContent = state.meta.couple || 'Bröllop';
    const d = state.meta.date ? new Date(state.meta.date + 'T12:00').toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    $('#subLine').textContent = [d, state.meta.hosts && 'Toastmasters ' + state.meta.hosts].filter(Boolean).join(' · ');
    document.title = 'Toastmaster · ' + (state.meta.couple || '');
    clearInterval(liveTimer);
    const v = $('#view');
    ({ guests: renderGuests, seating: renderSeating, presentations: renderPresentations, schedule: renderSchedule, live: renderLive, settings: renderSettings }[tab] || renderGuests)(v);
    renderSync();
  }

  /* ---------------- Gäster ---------------- */

  function renderGuests(v) {
    const sm = seatMap();
    const q = guestFilter.toLowerCase();
    const list = state.guests.filter((g) => !q || [g.name, g.relation, g.fact].join(' ').toLowerCase().includes(q));
    const ages = state.guests.map(age).filter((a) => a != null);
    const nBride = state.guests.filter((g) => g.side === 'brud').length;
    const nGroom = state.guests.filter((g) => g.side === 'brudgum').length;
    const nSpeech = state.guests.filter((g) => g.speech).length;
    const nDiet = state.guests.filter((g) => g.diet.trim()).length;

    const partnerOpts = (g) => '<option value="">–</option>' + state.guests.filter((o) => o.id !== g.id)
      .map((o) => `<option value="${o.id}" ${o.id === g.partnerId ? 'selected' : ''}>${esc(o.name)}</option>`).join('');

    v.innerHTML = `
      <div class="stats">
        <div class="stat"><div class="v">${state.guests.length}</div><div class="l">gäster</div></div>
        <div class="stat"><div class="v">${fmt1(avg(ages))}</div><div class="l">medelålder (${ages.length} med ålder)</div></div>
        <div class="stat"><div class="v">${nBride} / ${nGroom}</div><div class="l">brudens / brudgummens sida</div></div>
        <div class="stat"><div class="v">${nSpeech}</div><div class="l">håller tal</div></div>
        <div class="stat"><div class="v">${nDiet}</div><div class="l">med specialkost</div></div>
      </div>
      <div class="toolbar">
        <h2 style="margin:0">Gästlista</h2>
        <span class="spacer"></span>
        <input type="search" placeholder="Sök gäst…" value="${esc(guestFilter)}" data-act="guest-filter">
        <button class="btn" data-act="import-open">Importera lista</button>
        <button class="btn primary" data-act="guest-add">+ Lägg till gäst</button>
      </div>
      <div class="guest-table-wrap">
        <table class="guests">
          <thead><tr>
            <th class="col-name">Namn</th><th class="col-year">Födelseår</th><th class="col-age">Ålder</th><th class="col-sex">Kön</th>
            <th class="col-side">Sida</th><th class="col-rel">Relation till brudparet</th><th class="col-partner">Partner</th>
            <th class="col-speech">Tal</th><th class="col-diet">Specialkost</th><th class="col-phone">Telefon</th>
            <th>Rolig fakta / anteckningar</th><th class="col-table">Plats</th><th></th>
          </tr></thead>
          <tbody>
          ${list.map((g) => {
            const s = sm[g.id];
            return `<tr data-g="${g.id}">
              <td><input type="text" data-f="name" value="${esc(g.name)}" placeholder="Namn"></td>
              <td><input type="text" inputmode="numeric" data-f="birthYear" value="${esc(g.birthYear)}" placeholder="ÅÅÅÅ"></td>
              <td class="num">${age(g) ?? ''}</td>
              <td><select data-f="gender">${['', 'K', 'M', 'A'].map((x) => `<option value="${x}" ${g.gender === x ? 'selected' : ''}>${{ '': '–', K: 'Kvinna', M: 'Man', A: 'Annat' }[x]}</option>`).join('')}</select></td>
              <td><select data-f="side">${['', 'brud', 'brudgum', 'båda'].map((x) => `<option value="${x}" ${g.side === x ? 'selected' : ''}>${x ? { brud: 'Brud', brudgum: 'Brudgum', 'båda': 'Båda' }[x] : '–'}</option>`).join('')}</select></td>
              <td><input type="text" data-f="relation" value="${esc(g.relation)}" placeholder="t.ex. Brudens kusin"></td>
              <td><select data-f="partnerId">${partnerOpts(g)}</select></td>
              <td style="text-align:center"><input type="checkbox" data-f="speech" ${g.speech ? 'checked' : ''}></td>
              <td><input type="text" data-f="diet" value="${esc(g.diet)}"></td>
              <td><input type="text" data-f="phone" value="${esc(g.phone)}"></td>
              <td><textarea data-f="fact" rows="1">${esc(g.fact)}</textarea></td>
              <td class="num">${s ? esc(s.t.name) + ', pl ' + (s.si + 1) : '<span class="pill warn">Ej placerad</span>'}</td>
              <td><button class="btn icon ghost danger" data-act="guest-del" title="Ta bort">✕</button></td>
            </tr>`;
          }).join('')}
          </tbody>
        </table>
        ${list.length ? '' : '<div class="empty">Inga gäster ännu. Lägg till en gäst eller importera en lista.</div>'}
      </div>

      <dialog id="importDlg">
        <h3>Importera gäster</h3>
        <p class="muted small">Klistra in från Excel/Google Sheets (en gäst per rad) eller separera kolumner med semikolon.<br>
        Kolumnordning: <b>Namn ; Födelseår ; Kön (K/M) ; Sida (brud/brudgum/båda) ; Relation ; Rolig fakta ; Specialkost ; Telefon</b><br>
        Bara namn krävs. En rubrikrad som börjar med "Namn" hoppas över.</p>
        <textarea id="importText" placeholder="Anna Svensson;1990;K;brud;Brudens bästa vän;Har bestigit Kebnekaise tre gånger"></textarea>
        <div class="row" style="margin-top:12px"><span class="spacer"></span>
          <button class="btn" data-act="import-close">Avbryt</button>
          <button class="btn primary" data-act="import-run">Importera</button>
        </div>
      </dialog>`;
  }

  function parseGender(s) {
    s = (s || '').trim().toLowerCase();
    if (/^(k|kvinna|f|female|tjej)/.test(s)) return 'K';
    if (/^(m|man|male|kille)/.test(s)) return 'M';
    return s ? 'A' : '';
  }
  function parseSide(s) {
    s = (s || '').trim().toLowerCase();
    if (s.startsWith('brudg') || s.startsWith('ted')) return 'brudgum';
    if (s.startsWith('brud') || s.startsWith('evel')) return 'brud';
    if (s.startsWith('båd') || s.startsWith('bad') || s === 'b') return 'båda';
    return '';
  }
  function importGuests(text) {
    let n = 0;
    text.split(/\r?\n/).forEach((line) => {
      if (!line.trim()) return;
      const c = (line.includes('\t') ? line.split('\t') : line.split(';')).map((x) => x.trim());
      if (/^namn$/i.test(c[0])) return;
      state.guests.push(normalize({ guests: [{
        id: uid('g'), name: c[0], birthYear: (c[1] || '').replace(/\D/g, '').slice(0, 4), gender: parseGender(c[2]), side: parseSide(c[3]),
        relation: c[4] || '', fact: c[5] || '', diet: c[6] || '', phone: c[7] || '', speech: false, partnerId: '', presentation: '',
      }] }).guests[0]);
      n++;
    });
    return n;
  }

  function setPartner(g, pid) {
    const old = guestById(g.partnerId);
    if (old && old.partnerId === g.id) old.partnerId = '';
    g.partnerId = pid;
    const p = guestById(pid);
    if (p) {
      const pOld = guestById(p.partnerId);
      if (pOld && pOld.id !== g.id) pOld.partnerId = '';
      p.partnerId = g.id;
    }
  }

  function deleteGuest(id) {
    const g = guestById(id);
    if (!g || !confirm(`Ta bort ${g.name || 'gästen'}?`)) return;
    state.tables.forEach((t) => { t.seats = t.seats.map((s) => (s === id ? null : s)); });
    state.guests.forEach((o) => { if (o.partnerId === id) o.partnerId = ''; });
    state.schedule.forEach((s) => { if (s.speakerId === id) s.speakerId = ''; });
    state.guests = state.guests.filter((x) => x.id !== id);
    save(); render();
  }

  /* ---------------- Bordsplacering ---------------- */

  function tableAnalysis(t) {
    const gs = t.seats.map(guestById);
    const ages = gs.filter(Boolean).map(age).filter((a) => a != null);
    const warns = [];
    const flagged = new Set();
    const n = t.seats.length;
    let sameGender = 0;
    for (let i = 0; i < n; i++) {
      const a = gs[i], b = gs[(i + 1) % n];
      if (!a || !b || n < 2) continue;
      if (state.meta.warnPartnersAdjacent && a.partnerId === b.id) {
        warns.push(`${esc(shortName(a.name))} och ${esc(shortName(b.name))} är par och sitter bredvid varandra`);
        flagged.add(i); flagged.add((i + 1) % n);
      }
      if (state.meta.warnSameGenderAdjacent && a.gender && a.gender === b.gender && a.gender !== 'A') {
        sameGender++; flagged.add(i); flagged.add((i + 1) % n);
      }
    }
    if (sameGender) warns.push(`${sameGender} grannar av samma kön`);
    return {
      count: gs.filter(Boolean).length,
      avg: avg(ages),
      min: ages.length ? Math.min(...ages) : null,
      max: ages.length ? Math.max(...ages) : null,
      bride: gs.filter((g) => g && g.side === 'brud').length,
      groom: gs.filter((g) => g && g.side === 'brudgum').length,
      warns, flagged,
    };
  }

  function renderSeating(v) {
    const sm = seatMap();
    const unseated = state.guests.filter((g) => !sm[g.id]);
    const q = unseatedFilter.toLowerCase();
    const shown = unseated.filter((g) => !q || (g.name + ' ' + g.relation).toLowerCase().includes(q));
    const totalSeats = state.tables.reduce((a, t) => a + t.seats.length, 0);
    const allAges = state.guests.filter((g) => sm[g.id]).map(age).filter((a) => a != null);
    const overall = avg(allAges);
    const analyses = state.tables.map(tableAnalysis);
    const maxAge = Math.max(70, ...state.guests.map(age).filter((a) => a != null));

    v.innerHTML = `
      <div class="stats">
        <div class="stat"><div class="v">${state.guests.length - unseated.length} / ${state.guests.length}</div><div class="l">gäster placerade</div></div>
        <div class="stat"><div class="v">${totalSeats}</div><div class="l">platser på ${state.tables.length} bord (${totalSeats - (state.guests.length - unseated.length)} lediga)</div></div>
        <div class="stat"><div class="v">${fmt1(overall)}</div><div class="l">medelålder, placerade gäster</div></div>
        <div class="stat"><div class="v">${analyses.reduce((a, x) => a + x.warns.length, 0)}</div><div class="l">varningar</div></div>
      </div>

      <div class="card noprint" style="margin-bottom:20px">
        <div class="row" style="margin-bottom:10px"><h3 style="margin:0">Medelålder per bord</h3><span class="spacer"></span><span class="muted small">Strecket visar medelåldern för alla placerade gäster</span></div>
        <div class="agebars">
          ${state.tables.map((t, i) => {
            const a = analyses[i];
            return `<div>${esc(t.name)}</div>
              <div class="bar">${a.avg != null ? `<i style="width:${(a.avg / maxAge) * 100}%"></i>` : ''}${overall != null ? `<b style="left:${(overall / maxAge) * 100}%"></b>` : ''}</div>
              <div>${fmt1(a.avg)}</div>`;
          }).join('')}
        </div>
      </div>

      <div class="toolbar">
        <h2 style="margin:0">Bordsplacering</h2>
        <div class="legend"><span class="lb">Brudens sida</span><span class="lg">Brudgummens sida</span><span class="lo">Båda / okänd</span></div>
        <span class="spacer"></span>
        <span class="muted small">${selectedGuest ? 'Klicka på en plats för att placera <b>' + esc(guestById(selectedGuest)?.name) + '</b>' : 'Klicka på en gäst och sedan på en plats, eller dra och släpp'}</span>
        <button class="btn" data-act="print">Skriv ut</button>
        <button class="btn primary" data-act="table-add">+ Lägg till bord</button>
      </div>

      <div class="seating">
        <div class="card unseated" data-drop="unseat">
          <div class="row"><b>Ej placerade (${unseated.length})</b></div>
          <input type="search" placeholder="Filtrera…" value="${esc(unseatedFilter)}" data-act="unseated-filter" style="margin-top:8px">
          <div class="list">
            ${shown.map((g) => `<div class="chip ${g.side === 'båda' ? '' : esc(g.side)} ${selectedGuest === g.id ? 'selected' : ''}" draggable="true" data-pick="${g.id}" title="${esc(g.relation)}">
              <span>${esc(g.name || '(namnlös)')}</span><span class="age">${age(g) ?? ''}</span></div>`).join('') || '<div class="muted small" style="padding:8px">Alla är placerade 🎉</div>'}
          </div>
          <div class="muted small" style="margin-top:10px">Släpp en gäst här för att ta bort hen från bordet.</div>
        </div>

        <div class="tables">
          ${state.tables.map((t, ti) => renderTable(t, ti, analyses[ti])).join('')}
        </div>
      </div>`;
  }

  function renderTable(t, ti, a) {
    const n = t.seats.length;
    const r = Math.max(108, n * 12.5);
    const size = 2 * r + 84;
    const c = size / 2;
    const disc = r * 2 - 70;
    const seats = t.seats.map((gid, i) => {
      const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
      const x = c + Math.cos(ang) * r, y = c + Math.sin(ang) * r;
      const g = gid && guestById(gid);
      const cls = ['seat', g ? 'filled' : 'empty-seat', g && g.side !== 'båda' ? g.side : '', g && selectedGuest === g.id ? 'selected' : '', a.flagged.has(i) ? 'flag' : '', !g && selectedGuest ? 'target' : ''].join(' ');
      return `<div class="${cls}" style="left:${x}px;top:${y}px" data-seat="${ti}:${i}" ${g ? `draggable="true" data-pick="${g.id}"` : ''}
        title="${g ? esc(g.name) + (age(g) != null ? ', ' + age(g) + ' år' : '') + (g.relation ? ' – ' + esc(g.relation) : '') : 'Plats ' + (i + 1)}">
        ${g ? `<span class="n">${esc(shortName(g.name))}</span><span class="a">${age(g) ?? ''}</span>` : `<span class="a">${i + 1}</span>`}
      </div>`;
    }).join('');
    return `<div class="card tcard">
      <div class="thead">
        <input type="text" class="tname" value="${esc(t.name)}" data-t="${ti}" data-tf="name">
        <input type="number" class="tseats" min="1" max="20" value="${n}" data-t="${ti}" data-tf="seats" title="Antal platser">
        <button class="btn icon ghost danger" data-act="table-del" data-t="${ti}" title="Ta bort bord">✕</button>
      </div>
      <div class="round" style="width:${size}px;height:${size}px">
        <div class="disc" style="left:${c - disc / 2}px;top:${c - disc / 2}px;width:${disc}px;height:${disc}px">
          <div class="avg">${fmt1(a.avg)}</div><div class="lbl">medelålder</div>
          <div class="lbl">${a.count}/${n} platser</div>
        </div>
        ${seats}
      </div>
      <div class="tstats">
        ${a.min != null ? `<span class="pill">${a.min}–${a.max} år</span>` : ''}
        <span class="pill brud">Brud ${a.bride}</span><span class="pill brudgum">Brudgum ${a.groom}</span>
      </div>
      ${a.warns.length ? `<div class="twarn">⚠ ${a.warns.join('<br>⚠ ')}</div>` : ''}
    </div>`;
  }

  function placeGuest(gid, ti, si) {
    const t = state.tables[ti];
    const pos = seatMap()[gid];
    const occupant = t.seats[si];
    if (occupant === gid) return;
    if (pos) pos.t.seats[pos.si] = occupant || null; // byt plats
    t.seats[si] = gid;
    save();
  }
  function unseatGuest(gid) {
    state.tables.forEach((t) => { t.seats = t.seats.map((s) => (s === gid ? null : s)); });
    save();
  }

  /* ---------------- Presentationer ---------------- */

  function renderPresentations(v) {
    const sm = seatMap();
    let list = state.guests.slice();
    if (presFilter === 'saknar') list = list.filter((g) => !g.presentation.trim());
    if (presFilter === 'klara') list = list.filter((g) => g.presentation.trim());
    if (presFilter === 'talare') list = list.filter((g) => g.speech);
    const key = (g) => {
      const s = sm[g.id];
      return presSort === 'bord' ? (s ? s.ti * 100 + s.si : 99999) : 0;
    };
    list.sort((a, b) => key(a) - key(b) || a.name.localeCompare(b.name, 'sv'));
    const done = state.guests.filter((g) => g.presentation.trim()).length;

    v.innerHTML = `
      <div class="toolbar">
        <h2 style="margin:0">Presentationer</h2>
        <span class="pill">${done} av ${state.guests.length} klara</span>
        <span class="spacer"></span>
        <select data-act="pres-filter" style="width:auto">
          ${[['alla', 'Alla gäster'], ['saknar', 'Saknar text'], ['klara', 'Klara'], ['talare', 'Talare']].map(([k, l]) => `<option value="${k}" ${presFilter === k ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
        <select data-act="pres-sort" style="width:auto">
          <option value="bord" ${presSort === 'bord' ? 'selected' : ''}>Sortera efter bord</option>
          <option value="namn" ${presSort === 'namn' ? 'selected' : ''}>Sortera efter namn</option>
        </select>
        <button class="btn" data-act="print">Skriv ut</button>
      </div>
      <div class="pres-list">
        ${list.map((g) => {
          const s = sm[g.id];
          const words = g.presentation.trim() ? g.presentation.trim().split(/\s+/).length : 0;
          return `<div class="card pres">
            <div class="who">
              <div class="nm">${esc(g.name || '(namnlös)')}</div>
              <div class="meta">
                ${g.relation ? `<span>${esc(g.relation)}</span>` : ''}
                <span>${[age(g) != null ? age(g) + ' år' : '', g.side ? SIDES[g.side] : ''].filter(Boolean).join(' · ')}</span>
                <span>${s ? esc(s.t.name) + ', plats ' + (s.si + 1) : 'Ej placerad'}</span>
                ${g.partnerId && guestById(g.partnerId) ? `<span>Partner: ${esc(guestById(g.partnerId).name)}</span>` : ''}
                ${g.speech ? '<span class="pill brud" style="align-self:flex-start">Håller tal</span>' : ''}
                ${g.fact ? `<span style="margin-top:6px;color:var(--ink)">💡 ${esc(g.fact)}</span>` : ''}
              </div>
            </div>
            <div>
              <textarea data-pres="${g.id}" placeholder="Presentationstext för ${esc(g.name)}…">${esc(g.presentation)}</textarea>
              <div class="count" data-count="${g.id}">${words} ord · ca ${Math.max(0, Math.round(words / 2.3))} sek</div>
            </div>
          </div>`;
        }).join('') || '<div class="empty card">Inga gäster att visa.</div>'}
      </div>`;
  }

  /* ---------------- Tidsplan ---------------- */

  function renderSchedule(v) {
    const comp = computeSchedule();
    const dayStart = toMin(state.meta.dayStart) ?? 480;
    const dayEnd = comp.length ? comp[comp.length - 1].end : dayStart;
    const span = Math.max(dayEnd - dayStart, 60);
    const speakers = state.guests.filter((g) => g.speech);
    const speakerOpts = (sel) => '<option value="">Välj talare…</option>' + state.guests
      .slice().sort((a, b) => (b.speech - a.speech) || a.name.localeCompare(b.name, 'sv'))
      .map((g) => `<option value="${g.id}" ${g.id === sel ? 'selected' : ''}>${esc(g.name)}${g.speech ? ' ★' : ''}</option>`).join('');
    const talItems = comp.filter((c) => c.item.type === 'tal');
    const talMin = talItems.reduce((a, c) => a + (+c.item.duration || 0), 0);
    const assigned = new Set(talItems.map((c) => c.item.speakerId).filter(Boolean));
    const missing = speakers.filter((g) => !assigned.has(g.id));

    // segment av programmet (fr.o.m. vigsel) för hela-dagen-linjen
    const ticks = [];
    for (let h = Math.ceil(dayStart / 60); h * 60 <= dayStart + span; h += 2) ticks.push(h * 60);

    v.innerHTML = `
      <div class="toolbar">
        <h2 style="margin:0">Tidsplan</h2>
        <label class="row small muted" style="gap:6px">Dagen börjar <input type="time" value="${esc(state.meta.dayStart)}" data-act="day-start" style="width:110px"></label>
        <span class="pill">Slut ${fmtTime(dayEnd)}</span>
        <span class="spacer"></span>
        <button class="btn" data-act="print">Skriv ut</button>
        <button class="btn primary" data-act="sched-add">+ Lägg till punkt</button>
      </div>

      <div class="dayline noprint">
        ${comp.map((c) => `${c.gap ? `<div style="width:${(c.gap / span) * 100}%"></div>` : ''}<div title="${fmtTime(c.start)} ${esc(c.item.title)}" style="width:${((c.end - c.start) / span) * 100}%;background:${TYPE_COLORS[c.item.type] || '#ccc'}"></div>`).join('')}
      </div>
      <div class="dayticks noprint">${ticks.map((t) => `<span>${fmtTime(t)}</span>`).join('')}</div>

      <div class="sched-grid">
        <div>
          ${comp.map((c, i) => {
            const it = c.item;
            return `<div class="sitem t-${esc(it.type)}" data-s="${i}">
              <div class="time">${fmtTime(c.start)}<span class="end">till ${fmtTime(c.end)}</span>${it.fixed ? '<span class="end">🔒 låst</span>' : ''}</div>
              <div>
                <div class="l1">
                  <input type="text" class="title" data-sf="title" value="${esc(it.title)}" placeholder="Programpunkt">
                  <input type="number" min="0" step="1" data-sf="duration" value="${esc(it.duration)}" title="Längd i minuter">
                  <select data-sf="type">${Object.entries(TYPES).map(([k, l]) => `<option value="${k}" ${it.type === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
                  <input type="time" data-sf="fixed" value="${esc(it.fixed)}" title="Lås starttid (valfritt)">
                  <div class="acts">
                    <button class="btn icon ghost" data-act="s-up" title="Flytta upp">↑</button>
                    <button class="btn icon ghost" data-act="s-down" title="Flytta ner">↓</button>
                    <button class="btn icon ghost" data-act="s-insert" title="Ny punkt under">＋</button>
                    <button class="btn icon ghost danger" data-act="s-del" title="Ta bort">✕</button>
                  </div>
                </div>
                <div class="l2">
                  <input type="text" data-sf="place" value="${esc(it.place)}" placeholder="Plats">
                  <input type="text" data-sf="responsible" value="${esc(it.responsible)}" placeholder="Ansvarig">
                  ${it.type === 'tal' ? `<select data-sf="speakerId">${speakerOpts(it.speakerId)}</select>` : '<span></span>'}
                  <input type="text" data-sf="note" value="${esc(it.note)}" placeholder="Anteckning">
                </div>
              </div>
              ${c.warn ? `<div></div><div class="warnline">⚠ ${esc(c.warn)}</div>` : ''}
              ${c.gap ? `<div></div><div class="gapline">${fmtDur(c.gap)} luft innan denna punkt</div>` : ''}
            </div>`;
          }).join('')}
          ${dayEnd > dayStart + 19 * 60 + 1 ? `<div class="twarn">⚠ Programmet slutar ${fmtTime(dayEnd)}, efter 03:00.</div>` : ''}
          <p class="muted small">Längd anges i minuter. Fyll i en låst tid (t.ex. vigseln kl 15:00) så räknas resten av dagen om utifrån den.</p>
        </div>

        <div>
          <div class="card speakers" style="margin-bottom:16px">
            <h3>Talarlista</h3>
            <div class="muted small" style="margin-bottom:6px">${talItems.length} tal · ${fmtDur(talMin)} totalt</div>
            ${talItems.map((c) => {
              const g = guestById(c.item.speakerId);
              return `<div class="sp">
                <div class="row"><span class="t">${fmtTime(c.start)}</span><span class="spacer"></span><span class="muted small">${c.item.duration} min</span></div>
                <div><b>${g ? esc(g.name) : '<span class="pill warn">Talare saknas</span>'}</b> ${c.item.title !== 'Tal' ? '· ' + esc(c.item.title) : ''}</div>
                ${g ? `<div class="muted small">${esc(g.relation)}${g.phone ? ' · ' + esc(g.phone) : ''}</div>` : ''}
              </div>`;
            }).join('') || '<div class="muted">Inga tal inlagda. Lägg till en punkt med typen "Tal".</div>'}
            ${missing.length ? `<div class="twarn" style="margin-top:10px">Ska hålla tal men har ingen tid: ${missing.map((g) => esc(g.name)).join(', ')}</div>` : ''}
          </div>
          <div class="card">
            <h3>Tid per typ</h3>
            ${Object.entries(TYPES).map(([k, l]) => {
              const m = comp.filter((c) => c.item.type === k).reduce((a, c) => a + (+c.item.duration || 0), 0);
              return m ? `<div class="row small" style="justify-content:space-between"><span><span class="pill" style="background:${TYPE_COLORS[k]};width:10px;height:10px;padding:0;margin-right:6px"></span>${l}</span><span>${fmtDur(m)}</span></div>` : '';
            }).join('')}
          </div>
        </div>
      </div>`;
  }

  /* ---------------- Kvällsläge ---------------- */

  const live = Object.assign({ index: 0, startedAt: null }, JSON.parse(localStorage.getItem(LS_LIVE) || '{}'));
  const saveLive = () => localStorage.setItem(LS_LIVE, JSON.stringify(live));

  function nowMinutes() {
    const d = new Date();
    let m = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
    const dayStart = toMin(state.meta.dayStart) ?? 480;
    if (m < dayStart - 120) m += 1440; // efter midnatt räknas som samma dag
    return m;
  }

  function renderLive(v) {
    const comp = computeSchedule();
    if (!comp.length) { v.innerHTML = '<div class="empty">Tidsplanen är tom.</div>'; return; }
    live.index = Math.min(Math.max(0, live.index), comp.length - 1);
    const draw = () => {
      const cur = comp[live.index];
      const now = nowMinutes();
      const startedMin = live.startedAt != null ? live.startedAt : null;
      const delay = startedMin != null ? startedMin - cur.start : 0;
      const remaining = startedMin != null ? startedMin + (+cur.item.duration || 0) - now : null;
      const speaker = guestById(cur.item.speakerId);
      const next = comp[live.index + 1];
      const nextSpeaker = next && guestById(next.item.speakerId);

      v.innerHTML = `<div class="live">
        <div class="clock">${fmtTime(now)}</div>
        <div class="delay ${delay > 2 ? 'late' : delay < -2 ? 'early' : ''}">
          ${startedMin == null ? 'Tryck "Starta" när punkten börjar' : Math.abs(delay) <= 2 ? 'Enligt schemat' : delay > 0 ? `${fmtDur(delay)} efter schemat` : `${fmtDur(-delay)} före schemat`}
        </div>

        <div class="card now">
          <div class="lbl">Nu · planerat ${fmtTime(cur.start)}–${fmtTime(cur.end)} · ${TYPES[cur.item.type] || ''}</div>
          <div class="title">${esc(cur.item.title)}${speaker ? ': ' + esc(speaker.name) : ''}</div>
          ${remaining != null ? `<div class="remaining ${remaining < 0 ? 'over' : ''}">${remaining >= 0 ? fmtDur(Math.ceil(remaining)) + ' kvar' : fmtDur(Math.ceil(-remaining)) + ' över tiden'}</div>` : ''}
          ${cur.item.place || cur.item.responsible || cur.item.note ? `<div class="muted" style="margin-top:8px">${[cur.item.place, cur.item.responsible && 'Ansvarig: ' + cur.item.responsible, cur.item.note].filter(Boolean).map(esc).join(' · ')}</div>` : ''}
          ${speaker && speaker.presentation ? `<div class="pres-big">${esc(speaker.presentation)}</div>` : ''}
        </div>

        <div class="controls">
          <button class="btn" data-act="live-prev">← Föregående</button>
          <button class="btn primary" data-act="live-start">${startedMin == null ? '▶ Starta' : '↻ Starta om'}</button>
          <button class="btn" data-act="live-next">Nästa →</button>
        </div>

        ${next ? `<div class="card" style="margin-bottom:16px">
          <div class="muted small">NÄSTA · beräknat ${fmtTime(next.start + delay + ((remaining ?? 0) < 0 ? -remaining : 0))}</div>
          <h3 style="margin:4px 0">${esc(next.item.title)}${nextSpeaker ? ': ' + esc(nextSpeaker.name) : ''}</h3>
          ${nextSpeaker ? `<div class="muted">${esc(nextSpeaker.relation)}${nextSpeaker.phone ? ' · ' + esc(nextSpeaker.phone) : ''}</div>` : ''}
          ${nextSpeaker && nextSpeaker.presentation ? `<div class="pres-big" style="font-size:18px">${esc(nextSpeaker.presentation)}</div>` : ''}
        </div>` : ''}

        <div class="card upcoming">
          <h3>Resten av kvällen</h3>
          ${comp.slice(live.index + 1, live.index + 12).map((c) => {
            const g = guestById(c.item.speakerId);
            return `<div class="u"><span class="e">${fmtTime(c.start + delay)}</span><span class="p">${delay ? fmtTime(c.start) : ''}</span><span>${esc(c.item.title)}${g ? ': ' + esc(g.name) : ''}</span></div>`;
          }).join('')}
        </div>
      </div>`;
    };
    draw();
    liveTimer = setInterval(draw, 10000);
  }

  /* ---------------- Inställningar ---------------- */

  function renderSettings(v) {
    const m = state.meta;
    v.innerHTML = `<div class="settings">
      <div class="card">
        <h3>Bröllopet</h3>
        <label class="field">Brudpar<input type="text" data-meta="couple" value="${esc(m.couple)}"></label>
        <label class="field">Datum (används för att räkna ut åldrar)<input type="date" data-meta="date" value="${esc(m.date)}"></label>
        <label class="field">Toastmasters<input type="text" data-meta="hosts" value="${esc(m.hosts)}"></label>
        <label class="field">Dagen börjar<input type="time" data-meta="dayStart" value="${esc(m.dayStart)}"></label>
      </div>
      <div class="card">
        <h3>Bordsplacering</h3>
        <label class="check"><input type="checkbox" data-meta="warnPartnersAdjacent" ${m.warnPartnersAdjacent ? 'checked' : ''}> Varna när par sitter bredvid varandra</label>
        <label class="check"><input type="checkbox" data-meta="warnSameGenderAdjacent" ${m.warnSameGenderAdjacent ? 'checked' : ''}> Varna när grannar har samma kön</label>
      </div>
      <div class="card">
        <h3>Dela med medvärden via GitHub</h3>
        <p class="muted small" style="margin:0">Allt sparas automatiskt i den här webbläsaren. När du klickar <b>Spara</b> skrivs datan till
          <code>${esc(gh.path)}</code> i repot, och din medvärd hämtar den med <b>Hämta</b>. Klicka alltid Hämta innan du börjar ändra,
          så skriver ni inte över varandras ändringar. Varje person behöver en egen token.</p>
        <label class="field">GitHub-token (fine-grained, endast detta repo, behörighet: Contents read/write)
          <input type="password" data-gh="token" value="${esc(gh.token)}" placeholder="github_pat_…"></label>
        <label class="field">Ditt namn (syns i commit-meddelandet)<input type="text" data-gh="who" value="${esc(gh.who || '')}" placeholder="Kalle / Emmie"></label>
        <details><summary class="small muted">Avancerat</summary>
          <div style="display:grid;gap:8px;margin-top:8px">
            <label class="field">Ägare<input type="text" data-gh="owner" value="${esc(gh.owner)}"></label>
            <label class="field">Repo<input type="text" data-gh="repo" value="${esc(gh.repo)}"></label>
            <label class="field">Branch<input type="text" data-gh="branch" value="${esc(gh.branch)}"></label>
            <label class="field">Sökväg<input type="text" data-gh="path" value="${esc(gh.path)}"></label>
          </div>
        </details>
        <div class="row"><button class="btn" data-act="gh-pull">⟳ Hämta från GitHub</button><button class="btn primary" data-act="gh-push">Spara till GitHub</button></div>
        <p class="muted small" style="margin:0">Skapa token: github.com → Settings → Developer settings → Fine-grained tokens.
          Emmie behöver vara tillagd som collaborator på repot för att kunna skapa en egen.</p>
      </div>
      <div class="card">
        <h3>Fil</h3>
        <p class="muted small" style="margin:0">Alternativ utan token: exportera filen och skicka den till varandra, eller lägg den i repot som <code>toastmaster/data.json</code>.</p>
        <div class="row">
          <button class="btn" data-act="export">Exportera JSON</button>
          <label class="btn">Importera JSON<input type="file" accept=".json,application/json" data-act="import-file" hidden></label>
        </div>
        <div class="row">
          <button class="btn danger" data-act="reload-repo">Läs om data.json från sajten</button>
        </div>
      </div>
    </div>`;
  }

  /* ---------------- events ---------------- */

  function bind() {
    $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (b) switchTab(b.dataset.tab); });
    $('#syncStatus').addEventListener('click', onAction);

    const view = $('#view');
    view.addEventListener('click', onAction);
    view.addEventListener('click', onSeatingClick);

    // fält som sparas vid ändring
    view.addEventListener('change', (e) => {
      const el = e.target;
      const val = el.type === 'checkbox' ? el.checked : el.value;

      const tr = el.closest('[data-g]');
      if (tr && el.dataset.f) {
        const g = guestById(tr.dataset.g);
        if (el.dataset.f === 'partnerId') setPartner(g, val);
        else g[el.dataset.f] = el.dataset.f === 'birthYear' ? String(val).replace(/\D/g, '').slice(0, 4) : val;
        save(); renderKeepFocus(); return;
      }
      if (el.dataset.tf) {
        const t = state.tables[+el.dataset.t];
        if (el.dataset.tf === 'name') t.name = val;
        if (el.dataset.tf === 'seats') {
          const n = Math.max(1, Math.min(20, parseInt(val, 10) || 1));
          const removed = t.seats.slice(n).filter(Boolean);
          if (removed.length && !confirm(`${removed.length} gäst(er) på de borttagna platserna blir oplacerade. Fortsätt?`)) { renderKeepFocus(); return; }
          t.seats = t.seats.slice(0, n).concat(Array(Math.max(0, n - t.seats.length)).fill(null));
        }
        save(); renderKeepFocus(); return;
      }
      const si = el.closest('[data-s]');
      if (si && el.dataset.sf) {
        const it = state.schedule[+si.dataset.s];
        it[el.dataset.sf] = el.dataset.sf === 'duration' ? Math.max(0, parseInt(val, 10) || 0) : val;
        save(); renderKeepFocus(); return;
      }
      if (el.dataset.meta) { state.meta[el.dataset.meta] = val; save(); renderKeepFocus(); return; }
      if (el.dataset.gh) { gh[el.dataset.gh] = String(val).trim(); saveGh(); toast('Sparat'); return; }
      if (el.dataset.act === 'day-start') { state.meta.dayStart = val; save(); renderKeepFocus(); return; }
      if (el.dataset.act === 'pres-filter') { presFilter = val; renderKeepFocus(); return; }
      if (el.dataset.act === 'pres-sort') { presSort = val; renderKeepFocus(); return; }
      if (el.dataset.act === 'import-file' && el.files[0]) {
        el.files[0].text().then((txt) => {
          try { state = normalize(JSON.parse(txt)); save(); renderKeepFocus(); toast('Importerat'); } catch (err) { alert('Kunde inte läsa filen: ' + err.message); }
        });
      }
    });

    // text som sparas medan man skriver
    view.addEventListener('input', (e) => {
      const el = e.target;
      if (el.dataset.pres) {
        const g = guestById(el.dataset.pres);
        g.presentation = el.value;
        const w = el.value.trim() ? el.value.trim().split(/\s+/).length : 0;
        const c = $(`[data-count="${el.dataset.pres}"]`);
        if (c) c.textContent = `${w} ord · ca ${Math.round(w / 2.3)} sek`;
        saveSoon();
      }
      if (el.dataset.act === 'guest-filter') {
        guestFilter = el.value; render();
        const s = $('[data-act="guest-filter"]'); s.focus(); s.setSelectionRange(s.value.length, s.value.length);
      }
      if (el.dataset.act === 'unseated-filter') {
        unseatedFilter = el.value; render();
        const s = $('[data-act="unseated-filter"]'); s.focus(); s.setSelectionRange(s.value.length, s.value.length);
      }
    });

    // drag & drop för bordsplacering
    view.addEventListener('dragstart', (e) => {
      const p = e.target.closest('[data-pick]');
      if (!p) return;
      e.dataTransfer.setData('text/plain', p.dataset.pick);
      e.dataTransfer.effectAllowed = 'move';
    });
    view.addEventListener('dragover', (e) => {
      const t = e.target.closest('[data-seat], [data-drop]');
      if (!t) return;
      e.preventDefault();
      $$('.drop-hover').forEach((x) => x !== t && x.classList.remove('drop-hover'));
      t.classList.add('drop-hover');
    });
    view.addEventListener('dragleave', (e) => {
      const t = e.target.closest('[data-seat], [data-drop]');
      if (t && !t.contains(e.relatedTarget)) t.classList.remove('drop-hover');
    });
    view.addEventListener('drop', (e) => {
      const t = e.target.closest('[data-seat], [data-drop]');
      if (!t) return;
      e.preventDefault();
      const gid = e.dataTransfer.getData('text/plain');
      if (!gid) return;
      if (t.dataset.seat) { const [ti, si] = t.dataset.seat.split(':').map(Number); placeGuest(gid, ti, si); }
      else unseatGuest(gid);
      selectedGuest = null;
      render();
    });
  }

  function onSeatingClick(e) {
    if (tab !== 'seating') return;
    const seat = e.target.closest('[data-seat]');
    const chip = e.target.closest('.chip[data-pick]');
    if (chip) { selectedGuest = selectedGuest === chip.dataset.pick ? null : chip.dataset.pick; render(); return; }
    if (seat) {
      const [ti, si] = seat.dataset.seat.split(':').map(Number);
      const occ = state.tables[ti].seats[si];
      if (selectedGuest) {
        if (occ === selectedGuest) selectedGuest = null;
        else { placeGuest(selectedGuest, ti, si); selectedGuest = null; }
      } else if (occ) selectedGuest = occ;
      render();
      return;
    }
    const drop = e.target.closest('[data-drop="unseat"]');
    if (drop && selectedGuest && seatMap()[selectedGuest] && !e.target.closest('input')) { unseatGuest(selectedGuest); selectedGuest = null; render(); }
  }

  async function onAction(e) {
    const b = e.target.closest('[data-act]');
    if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
    const act = b.dataset.act;
    const row = b.closest('[data-g]');
    const srow = b.closest('[data-s]');
    try {
      switch (act) {
        case 'gh-pull': await ghPull(); break;
        case 'gh-push': await ghPush(); break;
        case 'guest-add':
          state.guests.push(normalize({ guests: [{ id: uid('g'), name: '', side: '', gender: '' }] }).guests[0]);
          guestFilter = ''; save(); render();
          setTimeout(() => { const ins = $$('input[data-f="name"]'); ins[ins.length - 1]?.focus(); }, 0);
          break;
        case 'guest-del': deleteGuest(row.dataset.g); break;
        case 'import-open': $('#importDlg').showModal(); break;
        case 'import-close': $('#importDlg').close(); break;
        case 'import-run': {
          const n = importGuests($('#importText').value);
          $('#importDlg').close(); save(); render(); toast(`${n} gäster importerade`);
          break;
        }
        case 'table-add':
          state.tables.push({ id: uid('t'), name: 'Bord ' + (state.tables.length + 1), seats: Array(8).fill(null) });
          save(); render(); break;
        case 'table-del': {
          const t = state.tables[+b.dataset.t];
          if (!confirm(`Ta bort ${t.name}? Gästerna vid bordet blir oplacerade.`)) return;
          state.tables.splice(+b.dataset.t, 1); save(); render(); break;
        }
        case 'sched-add':
          state.schedule.push({ id: uid('s'), title: 'Ny punkt', duration: 15, type: 'ovrigt', fixed: '', place: '', responsible: '', speakerId: '', note: '' });
          save(); render(); break;
        case 's-up': case 's-down': {
          const i = +srow.dataset.s, j = act === 's-up' ? i - 1 : i + 1;
          if (j < 0 || j >= state.schedule.length) return;
          [state.schedule[i], state.schedule[j]] = [state.schedule[j], state.schedule[i]];
          save(); render(); break;
        }
        case 's-insert':
          state.schedule.splice(+srow.dataset.s + 1, 0, { id: uid('s'), title: '', duration: 10, type: 'ovrigt', fixed: '', place: '', responsible: '', speakerId: '', note: '' });
          save(); render(); break;
        case 's-del':
          if (!confirm('Ta bort programpunkten?')) return;
          state.schedule.splice(+srow.dataset.s, 1); save(); render(); break;
        case 'live-prev': live.index--; live.startedAt = null; saveLive(); render(); break;
        case 'live-next': live.index++; live.startedAt = nowMinutes(); saveLive(); render(); break;
        case 'live-start': live.startedAt = nowMinutes(); saveLive(); render(); break;
        case 'print': window.print(); break;
        case 'export': {
          const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = 'data.json'; a.click();
          URL.revokeObjectURL(a.href);
          break;
        }
        case 'reload-repo':
          if (!confirm('Ersätta allt i den här webbläsaren med data.json från sajten?')) return;
          await loadFromRepoFile(); render(); toast('Inläst'); break;
      }
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  }

  /* ---------------- start ---------------- */

  (async () => {
    try { await loadInitial(); } catch (err) { $('#view').innerHTML = `<div class="empty">Kunde inte läsa data.json: ${esc(err.message)}</div>`; return; }
    bind();
    checkRemote();
    $$('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    render();
  })();
})();
