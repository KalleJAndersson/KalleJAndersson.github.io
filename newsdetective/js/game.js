/* Headline Detective: screens, input and sound. Rules live in rules.js, stories in cases.js. */
(function () {
  'use strict';
  var D = ND.D;
  var SAVE_KEY = 'headline-detective-v1';
  var $ = function (id) { return document.getElementById(id); };

  // ---------- save ----------
  var save = ND.emptySave();
  try { var raw = localStorage.getItem(SAVE_KEY); if (raw) save = Object.assign(save, JSON.parse(raw)); } catch (e) { /* storage blocked */ }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }

  // ---------- sound (all synthesised, no files) ----------
  var SND = (function () {
    var ctx = null;
    function ac() {
      if (save.muted) return null;
      if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(f, t0, dur, type, vol) {
      var c = ac(); if (!c) return;
      var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || .15, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + .02);
    }
    function noise(dur, freq, vol, t0) {
      var c = ac(); if (!c) return;
      var n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
      var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + (t0 || 0);
      s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8; g.gain.value = vol;
      s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
    }
    return {
      paper: function () { noise(.18, 2400, .35); noise(.12, 3800, .2, .07); },
      type: function () { for (var i = 0; i < 5; i++) noise(.03, 1800 + Math.random() * 1500, .5, i * .06); tone(1400, .33, .25, 'sine', .06); },
      flag: function () { tone(330, 0, .18, 'square', .06); tone(262, .14, .3, 'square', .06); },
      ok: function () { tone(660, 0, .15, 'triangle', .1); tone(880, .1, .25, 'triangle', .1); },
      stamp: function () { noise(.25, 180, 1.2); tone(90, 0, .2, 'sine', .3); },
      win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * .11, .5, 'triangle', .12); }); },
      lose: function () { [392, 330, 262].forEach(function (f, i) { tone(f, i * .18, .4, 'sawtooth', .05); }); }
    };
  })();
  function updateMute() { Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.classList.toggle('off', !!save.muted); }); }
  function toggleMute() { save.muted = !save.muted; persist(); updateMute(); }

  // ---------- placeholder photos ----------
  var SKY = { day: ['#9fd3f2', '#e3f3fb'], dusk: ['#f2a65a', '#6a4c93'], night: ['#0d1b2a', '#274060'], grey: ['#9aa5ad', '#cfd6db'] };
  var GROUND = { grass: '#7bb661', water: '#3d85b8', street: '#8d8d8d', indoor: '#c9a27e', sand: '#e7cf95', snow: '#f4f7fb', field: '#a3b85c' };
  function photoSVG(p, seed) {
    var sky = SKY[p.sky] || SKY.day, g = GROUND[p.ground] || GROUND.grass, w = 320, h = 180, horizon = p.ground === 'indoor' ? 120 : 112;
    var id = 'g' + seed, s = '<svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" role="img">';
    s += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[1] + '"/><stop offset="1" stop-color="' + sky[0] + '"/></linearGradient></defs>';
    if (p.ground === 'indoor') s += '<rect width="' + w + '" height="' + h + '" fill="#efe3cf"/><rect x="40" y="18" width="80" height="54" fill="url(#' + id + ')" stroke="#a58a6a" stroke-width="4"/>';
    else s += '<rect width="' + w + '" height="' + h + '" fill="url(#' + id + ')"/>';
    if (p.sky === 'night') for (var i = 0; i < 18; i++) s += '<circle cx="' + ((seed * 37 + i * 53) % w) + '" cy="' + ((seed * 11 + i * 29) % 90) + '" r="1.2" fill="#fff" opacity=".8"/>';
    else if (p.sky === 'day' && p.ground !== 'indoor') s += '<circle cx="268" cy="34" r="16" fill="#fff3b0" opacity=".9"/>';
    if (p.ground !== 'indoor' && p.sky !== 'night') s += '<path d="M0 ' + (horizon - 10) + ' Q 60 ' + (horizon - 40) + ' 130 ' + (horizon - 8) + ' T 320 ' + (horizon - 14) + ' V ' + horizon + ' H0z" fill="rgba(60,90,70,.35)"/>';
    s += '<rect y="' + horizon + '" width="' + w + '" height="' + (h - horizon) + '" fill="' + g + '"/>';
    if (p.ground === 'water') for (var k = 0; k < 6; k++) s += '<path d="M' + (20 + k * 50) + ' ' + (horizon + 18 + (k % 3) * 16) + ' q 10 -5 20 0" stroke="#bfe0f4" stroke-width="2" fill="none"/>';
    if (p.ground === 'street') s += '<rect y="' + (horizon + 30) + '" width="' + w + '" height="6" fill="#e9e9e9" opacity=".6"/>';
    var n = p.items.length;
    p.items.forEach(function (e, j) {
      var x = w * (j + 1) / (n + 1), big = j === Math.floor((n - 1) / 2) ? 74 : 50, y = horizon + 18 + (big > 60 ? 8 : 0);
      s += '<text x="' + x + '" y="' + y + '" font-size="' + big + '" text-anchor="middle" style="font-family:\'Segoe UI Emoji\',\'Apple Color Emoji\',\'Noto Color Emoji\',sans-serif">' + e + '</text>';
    });
    s += '<rect width="' + w + '" height="' + h + '" fill="none" stroke="rgba(0,0,0,.15)" stroke-width="2"/></svg>';
    return s;
  }

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function stars(n) { return '★★★'.slice(0, n) + '<span style="opacity:.3">' + '★★★'.slice(0, 3 - n) + '</span>'; }
  function outletHTML(s) { var o = D.OUTLETS[s.outlet]; return '<div class="outlet" style="color:' + o.color + '">' + esc(o.name) + '<span class="dom">' + esc(o.domain) + '</span></div>'; }
  function checkLabel(k) { return k === 'tone' ? D.TONE : D.CHECKS[k]; }

  // ---------- screens ----------
  var screens = ['title', 'cases', 'desk', 'debrief'];
  function show(id) { screens.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); }); window.scrollTo(0, 0); }
  function openModal(id) { $(id).classList.remove('hidden'); }
  function closeModal(id) { $(id).classList.add('hidden'); }

  function renderTitle() {
    var t = ND.totals(save);
    $('rankLine').textContent = t.stars ? 'Rank: ' + ND.rank(t.stars) + ' · ' + t.stars + ' / ' + t.maxStars + ' stars · ' + t.points + ' points' : '';
    show('title');
  }

  function renderCases() {
    var t = ND.totals(save);
    $('casesTotal').textContent = ND.rank(t.stars) + ' · ' + t.stars + '/' + t.maxStars + ' ★';
    var html = '';
    D.EDITIONS.forEach(function (ed, e) {
      html += '<div class="edition"><h3>Edition ' + (e + 1) + ': ' + esc(ed.name) + '<small>' + (ed.hints ? 'Clues are marked for you' : 'No hints. Read the clues yourself') + '</small></h3><div class="tiles">';
      ed.cases.forEach(function (ci) {
        var c = D.CASES[ci], open = ND.isUnlocked(save, ci), b = save.best[ci];
        html += '<button class="tile paper' + (open ? '' : ' locked') + '" data-case="' + ci + '"' + (open ? '' : ' disabled') + '>' +
          '<span class="small">Case ' + (ci + 1) + ' · ' + c.stories.length + ' stories · ' + c.leads + ' leads</span>' +
          '<b>' + (open ? esc(c.title) : '🔒 Locked') + '</b>' +
          '<span class="stars">' + (b ? stars(b.stars) : '') + '</span>' + (b ? '<span class="small">Best: ' + b.points + ' pts</span>' : '') + '</button>';
      });
      html += '</div></div>';
    });
    $('editions').innerHTML = html;
    show('cases');
  }

  // ---------- a case ----------
  var st = null, current = null, lastResult = null;

  function startCase(ci) {
    st = ND.newCase(ci);
    $('caseTitle').textContent = 'Case ' + (ci + 1) + ': ' + D.CASES[ci].title;
    $('deskHint').textContent = ci === 0 ? 'Tap a story to read it and investigate. One of these three is fake.' :
      'One story is fake. Spend your leads wisely: you can\'t check everything.';
    renderDesk();
    show('desk');
    SND.paper();
    if (ci === 0 && !save.seenTips.intro) { save.seenTips.intro = true; persist(); openHandbook(); }
  }

  function renderLeads(el) {
    var c = D.CASES[st.caseIdx], h = '';
    for (var i = 0; i < c.leads; i++) h += '<span class="' + (i < st.leads ? '' : 'used') + '">🔍</span>';
    el.innerHTML = h;
  }

  function renderDesk() {
    renderLeads($('leads'));
    var c = D.CASES[st.caseIdx];
    $('feed').innerHTML = c.stories.map(function (s, i) {
      var n = ND.CHECK_IDS.filter(function (k) { return ND.hasRun(st, s.id, k); }).length;
      return '<div class="card paper" data-story="' + s.id + '">' + (n ? '<span class="checked">🔍 ' + n + '</span>' : '') + outletHTML(s) +
        '<h4>' + esc(s.headline) + '</h4><div class="photo">' + photoSVG(s.photo, st.caseIdx * 10 + i) + '</div>' +
        '<p>' + esc(s.lede) + '</p><div class="byline">By ' + esc(D.AUTHORS[s.author].name) + '</div></div>';
    }).join('');
  }

  function noteHTML(k, cl, showFlag) {
    var cls = showFlag ? (cl[1] ? ' flag' : ' ok') : '', lab = checkLabel(k);
    var mark = showFlag ? (cl[1] ? '⚠️' : '✔️') : lab.icon;
    return '<div class="note' + cls + '"><span class="i">' + mark + '</span><div><b>' + esc(lab.name) + '</b>' + esc(cl[0]) + '</div></div>';
  }

  function openStory(id) {
    var c = D.CASES[st.caseIdx], s = ND.findStory(c, id), idx = c.stories.indexOf(s);
    current = s;
    $('artOutlet').outerHTML = outletHTML(s).replace('class="outlet"', 'id="artOutlet" class="outlet"');
    $('artHead').textContent = s.headline;
    $('artByline').textContent = 'By ' + D.AUTHORS[s.author].name + ' · Tuesday 14 May';
    $('artPhoto').innerHTML = photoSVG(s.photo, st.caseIdx * 10 + idx);
    $('artCaption').textContent = s.photo.caption;
    $('artLede').textContent = s.lede;
    renderTools();
    openModal('storyModal');
    $('storyModal').scrollTop = 0;
    SND.paper();
  }

  function renderTools() {
    var s = current;
    renderLeads($('artLeads'));
    $('tools').innerHTML = ND.CHECK_IDS.map(function (k) {
      var done = ND.hasRun(st, s.id, k), ch = D.CHECKS[k];
      return '<button data-check="' + k + '" class="' + (done ? 'done' : '') + '"' + (!done && st.leads <= 0 ? ' disabled' : '') + ' title="' + esc(ch.tip) + '">' +
        '<span class="i">' + ch.icon + '</span>' + esc(ch.name) + '<span class="small">' + (done ? 'checked' : '1 lead') + '</span></button>';
    }).join('');
    var notes = ND.CHECK_IDS.filter(function (k) { return ND.hasRun(st, s.id, k); }).map(function (k) { return noteHTML(k, ND.clue(s, k), st.hints); });
    if (!notes.length) notes.push('<p class="small">' + (st.leads ? 'Pick a check above. Each one costs a lead.' : 'You are out of leads. Decide with what you know.') + '</p>');
    $('notes').innerHTML = notes.join('');
  }

  function doCheck(k) {
    if (ND.hasRun(st, current.id, k)) return;
    var cl = ND.runCheck(st, current.id, k);
    if (!cl) return;
    SND.type();
    if (st.hints) setTimeout(cl[1] ? SND.flag : SND.ok, 380);
    renderTools(); renderDesk();
  }

  function openAccuse() {
    var s = current;
    $('accHead').textContent = s.headline;
    $('reasons').innerHTML = ND.availableReasons(st, s.id).map(function (k) {
      var lab = checkLabel(k), text = k === 'tone' ? lab.tip : ND.clue(s, k)[0];
      return '<label><input type="checkbox" value="' + k + '"><span>' + lab.icon + ' <b>' + esc(lab.name) + '</b><small>' + esc(text) + '</small></span></label>';
    }).join('');
    openModal('accuseModal');
  }

  function confirmAccuse() {
    var reasons = Array.prototype.map.call(document.querySelectorAll('#reasons input:checked'), function (i) { return i.value; });
    var accused = current.id;
    lastResult = ND.accuse(st, accused, reasons);
    lastResult.accused = accused;
    if (lastResult.correct) ND.record(save, st.caseIdx, lastResult);
    else if (!save.best[st.caseIdx]) save.best[st.caseIdx] = { stars: 0, points: 0 };
    persist();
    closeModal('accuseModal'); closeModal('storyModal');
    SND.stamp();
    setTimeout(lastResult.correct ? SND.win : SND.lose, 300);
    renderDebrief();
  }

  function renderDebrief() {
    var c = D.CASES[st.caseIdx], r = lastResult, fake = ND.findStory(c, r.fakeId);
    $('dbTitle').textContent = 'Case ' + (st.caseIdx + 1) + ': ' + c.title;
    var b = '<div class="big-stars">' + stars(r.stars) + '</div>';
    if (r.correct) {
      b += '<h3>' + (r.stars === 3 ? 'Case closed! Airtight evidence.' : r.stars === 2 ? 'Case closed!' : 'Right story, thin evidence') + '</h3>';
      b += '<p><b>' + r.points + '</b> points: 100 for the right story, +' + ND.PTS.goodReason + ' × ' + r.good.length + ' good clues' +
        (r.bad.length ? ', −' + ND.PTS.badReason + ' × ' + r.bad.length + ' clues that were actually fine' : '') + ', +' + ND.PTS.leftLead + ' × ' + r.leadsLeft + ' leads left.</p>';
      if (r.stars < 3) b += '<p class="small">Three stars need at least two real red flags and no wrong ones.</p>';
    } else {
      b += '<h3>Oops, that story was true!</h3><p>The fake was: <b>' + esc(fake.headline) + '</b></p><p class="small">Read why below, then try again.</p>';
    }
    $('dbBanner').innerHTML = b;
    $('dbStories').innerHTML = c.stories.slice().sort(function (a, z) { return (z.fake ? 1 : 0) - (a.fake ? 1 : 0); }).map(function (s) {
      var clues = ND.CHECK_IDS.map(function (k) { return noteHTML(k, ND.clue(s, k), true); }).join('');
      if (s.tone) clues += noteHTML('tone', ['The headline and text use shouting and pressure to share.', true], true);
      var msg = s.fake ? s.lesson : (s.note || '');
      return '<div class="verdict paper' + (s.id === r.accused ? ' yours' : '') + '"><span class="stamp ' + (s.fake ? 'fake">FAKE' : 'real">TRUE') + '</span>' +
        outletHTML(s) + '<h4>' + esc(s.headline) + '</h4><div class="clues">' + clues + '</div>' + (msg ? '<p class="lesson">' + esc(msg) + '</p>' : '') + '</div>';
    }).join('');
    var next = st.caseIdx + 1;
    $('dbNext').classList.toggle('hidden', next >= D.CASES.length || !ND.isUnlocked(save, next));
    show('debrief');
  }

  function openHandbook() {
    var keys = ND.CHECK_IDS.concat(['tone']);
    $('tips').innerHTML = keys.map(function (k) { var l = checkLabel(k); return '<div class="note"><span class="i">' + l.icon + '</span><div><b>' + esc(l.name) + '</b>' + esc(l.tip) + '</div></div>'; }).join('') +
      '<div class="note ok"><span class="i">🧠</span><div><b>Golden rule</b>A story that makes you feel very angry, scared or excited is exactly the one to check before you share it.</div></div>';
    openModal('bookModal');
  }

  // ---------- input ----------
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : e.target.parentNode;
    var el;
    if ((el = t.closest('[data-close]'))) { closeModal(el.getAttribute('data-close')); if (current && el.getAttribute('data-close') === 'storyModal') renderDesk(); return; }
    if ((el = t.closest('.modal')) && t === el) { el.classList.add('hidden'); return; }
    if ((el = t.closest('[data-case]'))) { startCase(+el.getAttribute('data-case')); return; }
    if ((el = t.closest('[data-story]'))) { openStory(el.getAttribute('data-story')); return; }
    if ((el = t.closest('[data-check]'))) { doCheck(el.getAttribute('data-check')); return; }
    if (t.closest('.muteBtn')) { toggleMute(); }
  });
  $('playBtn').onclick = function () { SND.paper(); renderCases(); };
  $('titleHandbook').onclick = openHandbook;
  $('deskHandbook').onclick = openHandbook;
  $('casesBack').onclick = renderTitle;
  $('deskBack').onclick = renderCases;
  $('accuseBtn').onclick = openAccuse;
  $('confirmAccuse').onclick = confirmAccuse;
  $('dbCases').onclick = renderCases;
  $('dbRetry').onclick = function () { startCase(st.caseIdx); };
  $('dbNext').onclick = function () { startCase(st.caseIdx + 1); };
  document.addEventListener('keydown', function (e) {
    if (e.key === 'm' || e.key === 'M') toggleMute();
    if (e.key === 'Escape') ['accuseModal', 'storyModal', 'bookModal'].some(function (m) { if (!$(m).classList.contains('hidden')) { closeModal(m); return true; } });
  });

  updateMute();
  renderTitle();
})();
