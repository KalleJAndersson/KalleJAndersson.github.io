/* Many Tomorrows: screens, taps, panels, sound and saving. Rules live in rules.js. */
(function () {
  'use strict';
  var TT = window.TT, KEY = 'manytomorrows-v1', URL = 'kallejandersson.github.io/tomorrows/';
  var $ = function (id) { return document.getElementById(id); };
  var s = load();
  var day = TT.daily(today());
  var pickSlot = -1, buildStep = { type: null, color: TT.COLORS[0], emblem: TT.EMBLEMS[0] };
  var run = null;          // { choices, i, daily }
  var labCur = 0, labCmp = false, resultFrom = 'home';

  function load() {
    try { var o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) return o; } catch (e) { /* fresh */ }
    return TT.newSave();
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } }
  function today() { return TT.dateKey(new Date()); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- sound ----------
  var ac = null;
  function tone(f, dur, type, vol, delay) {
    if (!s.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), v = ac.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      v.gain.setValueAtTime(vol || 0.1, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + dur);
    } catch (e) { /* no audio */ }
  }
  var SND = {
    tap: function () { tone(520, 0.07, 'triangle', 0.1); },
    place: function () { tone(392, 0.08, 'sine', 0.12); tone(587, 0.12, 'sine', 0.1, 0.06); },
    whoosh: function () { for (var i = 0; i < 6; i++) tone(200 + i * 90, 0.12, 'sine', 0.04, i * 0.05); },
    good: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.08, i * 0.1); }); },
    bad: function () { [330, 294, 247].forEach(function (f, i) { tone(f, 0.3, 'sine', 0.08, i * 0.15); }); }
  };

  var toastT = 0;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function show(id) {
    ['intro', 'build', 'home', 'decide', 'result', 'lab'].forEach(function (x) { $(x).classList.toggle('hidden', x !== id); });
    window.scrollTo(0, 0);
  }

  // ---------- shelter ----------
  function roomHTML(sh, editable) {
    var h = '<div class="room ' + sh.type + '"><div class="walls" style="background:' + sh.color + '"></div><div class="grid">';
    sh.slots.forEach(function (it, i) {
      h += '<div class="slot' + (it ? '' : ' empty') + (editable && i === pickSlot ? ' pick' : '') + '" data-slot="' + i + '">' + (it ? TT.ITEMS[it].icon : '') + '</div>';
    });
    return h + '</div><div class="badge">' + sh.emblem + ' Shelter ' + sh.code + '</div></div>';
  }

  function startBuild() {
    show('build');
    var b = $('buildBody');
    if (!buildStep.type) {
      $('buildTitle').textContent = 'Pick your shelter';
      b.innerHTML = '<div class="tiles">' + TT.SHELTERS.map(function (x) {
        return '<button class="tile" data-type="' + x.id + '"><span>' + x.icon + '</span>' + x.name + '</button>';
      }).join('') + '</div>';
      b.querySelectorAll('[data-type]').forEach(function (el) {
        el.onclick = function () { SND.tap(); buildStep.type = el.dataset.type; startBuild(); };
      });
      return;
    }
    $('buildTitle').textContent = 'Make it yours';
    var preview = TT.newShelter(buildStep.type, buildStep.color, buildStep.emblem, '····');
    b.innerHTML = roomHTML(preview, false) + '<div style="height:14px"></div>' +
      '<div class="swatches">' + TT.COLORS.map(function (c) {
        return '<button class="swatch' + (c === buildStep.color ? ' on' : '') + '" data-color="' + c + '" style="background:' + c + '"></button>';
      }).join('') + '</div>' +
      '<div class="emblems">' + TT.EMBLEMS.map(function (e) {
        return '<button class="' + (e === buildStep.emblem ? 'on' : '') + '" data-emblem="' + e + '">' + e + '</button>';
      }).join('') + '</div>' +
      '<div class="row"><button class="ghost" id="buildBack">‹ Back</button><button class="big" id="buildDone">Move in 🔑</button></div>';
    b.querySelectorAll('[data-color]').forEach(function (el) { el.onclick = function () { SND.tap(); buildStep.color = el.dataset.color; startBuild(); }; });
    b.querySelectorAll('[data-emblem]').forEach(function (el) { el.onclick = function () { SND.tap(); buildStep.emblem = el.dataset.emblem; startBuild(); }; });
    $('buildBack').onclick = function () { buildStep.type = null; startBuild(); };
    $('buildDone').onclick = function () {
      var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = '';
      for (var i = 0; i < 4; i++) code += abc[Math.floor(Math.random() * abc.length)];
      s.shelter = TT.newShelter(buildStep.type, buildStep.color, buildStep.emblem, code);
      store(); SND.good(); home();
    };
  }

  function openItems(slot) {
    pickSlot = slot; drawRoom();
    var sh = s.shelter;
    sheet('Put something here', '<div class="items">' + s.items.map(function (id) {
      var used = sh.slots.indexOf(id) >= 0;
      return '<button data-item="' + id + '" class="' + (used ? 'used' : '') + '">' + TT.ITEMS[id].icon + '<small>' + esc(TT.ITEMS[id].name) + '</small></button>';
    }).join('') + (sh.slots[slot] ? '<button data-item=""><span>🧹</span><small>Clear</small></button>' : '') + '</div>' +
      '<p class="hint" style="margin-top:12px">Get more things by finding new futures and badges.</p>', function () { pickSlot = -1; drawRoom(); });
    $('sheetBody').querySelectorAll('[data-item]').forEach(function (el) {
      el.onclick = function () {
        TT.place(s, slot, el.dataset.item || null);
        var fresh = TT.checkHome(s);
        store(); SND.place(); closeSheet(); announce(fresh);
      };
    });
  }

  // ---------- home ----------
  function home() {
    day = TT.daily(today());
    show('home');
    var st = s.streak, alive = TT.streakAlive(st, day.key);
    $('nameTag').textContent = s.shelter.emblem + ' ' + s.shelter.code;
    $('streakPill').textContent = '🔥 ' + (alive ? st.n : 0) + (st.grace > 0 ? ' 🧊' : '');
    $('streakPill').title = 'Daily streak. 🧊 = one missed day is forgiven.';
    $('soundBtn').textContent = s.sound ? '🔊' : '🔇';
    drawRoom();
    var filled = s.shelter.slots.filter(Boolean).length;
    $('roomHint').textContent = filled === 0 ? '👆 Tap a + to put your things in your shelter' : filled < 3 ? '👆 Keep decorating. It is yours!' : '';
    var done = s.dailyDone[day.key], g = day.goal, gp = TT.PARAM[g.p];
    var goalTxt = gp.icon + ' ' + (g.min !== undefined ? '≥ ' + TT.fmt(g.p, g.min) : '≤ ' + TT.fmt(g.p, g.max));
    $('dayCard').innerHTML = '<div class="ic">' + day.start.icon + '</div><div><div class="t">Day ' + day.number + ': ' + esc(day.start.name) + '</div>' +
      '<div class="hint" style="text-align:left">' + esc(day.start.text) + '</div>' +
      '<div class="goal"><span class="' + (done && done.thriveOk ? 'ok' : '') + '">🌟 ≥ ' + day.thrive + '%</span><span class="' + (done && done.paramOk ? 'ok' : '') + '">' + goalTxt + '</span>' +
      (done ? '<span>' + (done.met ? '✅' : '☑️') + '</span>' : '') + '</div></div>';
    $('playBtn').textContent = done ? '▶ Play again' : '▶ Shape the future';
  }
  function drawRoom() {
    if (!s.shelter) return;
    $('room').innerHTML = roomHTML(s.shelter, true);
    $('room').querySelectorAll('[data-slot]').forEach(function (el) {
      el.onclick = function () { SND.tap(); openItems(+el.dataset.slot); };
    });
  }

  // ---------- decisions ----------
  function startRun() {
    run = { choices: {}, i: 0, daily: !s.dailyDone[day.key] };
    show('decide'); drawDecision();
  }
  function drawDecision() {
    var d = TT.DECISIONS[run.i];
    $('dots').innerHTML = TT.DECISIONS.map(function (x, i) { return '<i class="' + (i === run.i ? 'on' : i < run.i ? 'done' : '') + '"></i>'; }).join('');
    $('qIcon').textContent = d.icon;
    $('qText').textContent = d.q;
    $('qInfo').textContent = d.info; $('qInfo').classList.add('hidden');
    $('options').innerHTML = d.options.map(function (o) {
      return '<button class="opt' + (run.choices[d.id] === o.id ? ' on' : '') + '" data-opt="' + o.id + '"><span>' + o.icon + '</span>' + esc(o.label) + '</button>';
    }).join('');
    $('options').querySelectorAll('[data-opt]').forEach(function (el) {
      el.onclick = function () {
        SND.tap(); run.choices[d.id] = el.dataset.opt; el.classList.add('on');
        setTimeout(function () {
          if (run.i < TT.DECISIONS.length - 1) { run.i++; drawDecision(); } else finishRun();
        }, 160);
      };
    });
  }
  function finishRun() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var res = TT.simulate(run.choices, { start: day.start, seed: day.seed });
    var met = null;
    if (run.daily) {
      met = TT.goalMet(day, res);
      s.dailyDone[day.key] = { thriveOk: met.thrive, paramOk: met.param, met: met.all, thrive: res.odds.thrive };
      TT.markDay(s.streak, day.key);
    }
    var fresh = TT.record(s, res);
    if (!s.timelines.length) s.timelines = [Object.assign({}, run.choices)];
    store();
    SND.whoosh();
    resultFrom = 'home';
    showResult(res, run.choices, met, fresh);
  }

  // ---------- result ----------
  function outbar(odds) {
    return '<div class="outbar">' + TT.OUTCOMES.map(function (o) {
      return '<div style="width:' + (odds[o.id] * 100).toFixed(1) + '%;background:' + o.color + '"></div>';
    }).join('') + '</div>';
  }
  function legend(odds) {
    return '<div class="legend">' + TT.OUTCOMES.map(function (o) {
      return '<span><i style="background:' + o.color + '"></i>' + o.icon + ' ' + o.name + ' ' + Math.round(odds[o.id] * 100) + '%</span>';
    }).join('') + '</div>';
  }
  var MOODS = ['😱', '😟', '😐', '🙂', '😀'];
  function startOf() {
    var w = {}; TT.PARAMS.forEach(function (p) { w[p.id] = p.start + ((day.start.mods || {})[p.id] || 0); }); return w;
  }
  function showResult(res, choices, met, fresh) {
    show('result');
    var pc = TT.POSTCARDS.filter(function (p) { return p.id === res.postcard; })[0], w0 = startOf();
    $('resTag').textContent = res.worlds + ' worlds';
    var h = '';
    if (met) {
      var g = day.goal, gp = TT.PARAM[g.p];
      h += '<div class="goalrow"><span class="' + (met.thrive ? 'ok' : 'no') + '">🌟 ≥ ' + day.thrive + '%</span><span class="' + (met.param ? 'ok' : 'no') + '">' +
        gp.icon + ' ' + (g.min !== undefined ? '≥ ' + TT.fmt(g.p, g.min) : '≤ ' + TT.fmt(g.p, g.max)) + '</span><span>🔥 ' + s.streak.n + '</span></div>';
    }
    h += '<p class="headline"><b>' + Math.round(res.odds.thrive * 100) + '%</b>of futures where humans thrive</p>' + outbar(res.odds) + legend(res.odds);
    h += '<div class="postcard"><div class="ic">' + pc.icon + '</div><div><small>' + (fresh && fresh.postcard ? '🆕 New postcard · ' : '') + 'Most likely 2100</small><b>' + esc(pc.name) + '</b>' + esc(pc.text) + '</div></div>';
    h += '<div class="params">' + TT.PARAMS.map(function (p) {
      var v = res.mean[p.id], dv = v - w0[p.id], m = TT.mood(p.id, v), cls = '';
      if (p.good && Math.abs(dv) >= 2) cls = (dv * p.good > 0) ? 'up' : 'down';
      var arrow = Math.abs(dv) < (p.id === 'pop' ? 0.2 : 2) ? '·' : dv > 0 ? '▲' : '▼';
      return '<div class="param">' + (m >= 0 ? '<span class="m">' + MOODS[m] + '</span>' : '') + '<div class="i">' + p.icon + '</div><span class="v">' + TT.fmt(p.id, v) + '</span>' +
        esc(p.name) + '<div class="d ' + cls + '">' + arrow + ' from ' + TT.fmt(p.id, w0[p.id]) + '</div></div>';
    }).join('') + '</div>';
    h += '<p class="hint">📜 One of these worlds</p><div class="story">' + res.story.map(function (e) {
      return '<div><em>' + e[0] + '</em><span>' + e[1] + '</span><span>' + esc(e[2]) + '</span></div>';
    }).join('') + '</div>';
    h += '<div class="row"><button class="ghost" id="shareBtn">📤 Share</button><button class="big" id="toLab">🔀 Try another path</button></div>';
    $('resBody').innerHTML = h;
    $('shareBtn').onclick = function () { share(TT.shareText(res, met ? day : null, met ? s.streak.n : 0, URL)); };
    $('toLab').onclick = function () {
      if (resultFrom === 'home') {
        // Put this run first in the lab and add a copy to play with.
        s.timelines = [Object.assign({}, choices), Object.assign({}, choices)];
        labCur = 1; store();
      }
      openLab();
    };
    setTimeout(function () { if (res.odds.thrive >= 0.5) SND.good(); else if (res.odds.gone + res.odds.ruin > 0.2) SND.bad(); }, 350);
    announce(fresh);
  }
  function announce(fresh) {
    if (!fresh) return;
    var bits = [];
    fresh.badges.forEach(function (id) { var b = TT.BADGES.filter(function (x) { return x.id === id; })[0]; bits.push(b.icon + ' ' + b.name); });
    if (fresh.items.length) bits.push('New for your shelter: ' + fresh.items.map(function (i) { return TT.ITEMS[i].icon; }).join(' '));
    if (bits.length) toast(bits.join(' · '));
  }
  function share(text) {
    if (navigator.share) { navigator.share({ text: text }).catch(function () { /* cancelled */ }); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Copied! 📋'); }, function () { toast(text); });
    else toast(text);
  }

  // ---------- lab: parallel timelines ----------
  var NAMES = ['A', 'B', 'C'];
  function labResult(c) { return TT.simulate(c, { start: day.start, seed: day.seed }); }
  function openLab() {
    if (!s.timelines.length) s.timelines = [{}];
    labCur = Math.min(labCur, s.timelines.length - 1);
    show('lab'); drawLab();
  }
  function drawLab() {
    var tl = s.timelines;
    $('tabs').innerHTML = tl.map(function (c, i) { return '<button class="' + (i === labCur && !labCmp ? 'on' : '') + '" data-tab="' + i + '">' + NAMES[i] + '</button>'; }).join('') +
      (tl.length < 3 ? '<button data-tab="new">＋</button>' : '');
    $('tabs').querySelectorAll('[data-tab]').forEach(function (el) {
      el.onclick = function () {
        SND.tap(); labCmp = false;
        if (el.dataset.tab === 'new') { tl.push(Object.assign({}, tl[labCur])); labCur = tl.length - 1; store(); toast('Copied ' + NAMES[labCur - 1 < 0 ? 0 : labCur - 1] + '. Change one thing!'); }
        else labCur = +el.dataset.tab;
        drawLab();
      };
    });
    $('cmpBtn').classList.toggle('on', labCmp);
    if (labCmp) return drawCompare();
    var c = tl[labCur], base = tl[0], res = labResult(c);
    var fresh = TT.record(s, res); store(); announce(fresh);
    var h = '<p class="hint">Timeline ' + NAMES[labCur] + ' · ' + day.start.icon + ' ' + esc(day.start.name) + (labCur > 0 ? ' · <span style="color:#7fd1ff">blue</span> = differs from A' : '') + '</p>';
    h += TT.DECISIONS.map(function (d) {
      var cur = c[d.id] || d.options[1].id, b = base[d.id] || d.options[1].id;
      return '<div class="lrow"><span class="q" title="' + esc(d.q) + '">' + d.icon + '</span>' + d.options.map(function (o) {
        return '<button data-d="' + d.id + '" data-o="' + o.id + '" class="' + (cur === o.id ? 'on' : '') + (labCur > 0 && cur === o.id && b !== o.id ? ' diff' : '') + '">' + o.icon + '<small>' + esc(o.label) + '</small></button>';
      }).join('') + '</div>';
    }).join('');
    var pc = TT.POSTCARDS.filter(function (p) { return p.id === res.postcard; })[0];
    h += '<div class="mini">' + outbar(res.odds) + '<b>' + Math.round(res.odds.thrive * 100) + '%🌟</b></div>' + legend(res.odds) +
      '<div class="row"><button class="ghost" id="labMore">' + pc.icon + ' ' + esc(pc.name) + ' ›</button>' +
      (tl.length > 1 ? '<button class="ghost" id="labDel" style="flex:0 0 52px">🗑️</button>' : '') + '</div>';
    if (tl.length < 3) h += '<p class="hint">Tap ＋ to copy this timeline, change one choice, then ⚖️ compare.</p>';
    $('labBody').innerHTML = h;
    $('labBody').querySelectorAll('[data-d]').forEach(function (el) {
      el.onclick = function () { SND.tap(); c[el.dataset.d] = el.dataset.o; store(); drawLab(); };
    });
    $('labMore').onclick = function () { resultFrom = 'lab'; showResult(res, c, null, null); };
    if ($('labDel')) $('labDel').onclick = function () { tl.splice(labCur, 1); labCur = Math.max(0, labCur - 1); store(); drawLab(); };
  }
  function drawCompare() {
    var tl = s.timelines, rs = tl.map(labResult);
    var fresh = null;
    if (tl.length === 3) { fresh = TT.record(s, rs[0], { compared3: true }); store(); }
    var head = '<tr><th></th>' + tl.map(function (c, i) { return '<th>' + NAMES[i] + '</th>'; }).join('') + '</tr>';
    function row(label, vals, good, fmtf) {
      var best = good > 0 ? Math.max.apply(null, vals) : Math.min.apply(null, vals);
      var worst = good > 0 ? Math.min.apply(null, vals) : Math.max.apply(null, vals);
      return '<tr><td>' + label + '</td>' + vals.map(function (v) {
        var cls = good && vals.length > 1 && best !== worst ? (v === best ? 'best' : v === worst ? 'worst' : '') : '';
        return '<td class="' + cls + '">' + fmtf(v) + '</td>';
      }).join('') + '</tr>';
    }
    var pct = function (v) { return Math.round(v * 100) + '%'; };
    var h = '<table class="cmp">' + head +
      '<tr><td>2100</td>' + rs.map(function (r) { var pc = TT.POSTCARDS.filter(function (p) { return p.id === r.postcard; })[0]; return '<td style="font-size:24px" title="' + esc(pc.name) + '">' + pc.icon + '</td>'; }).join('') + '</tr>' +
      row('🌟 Thriving', rs.map(function (r) { return r.odds.thrive; }), 1, pct) +
      row('🏚️ Collapse', rs.map(function (r) { return r.odds.ruin; }), -1, pct) +
      row('💀 Gone', rs.map(function (r) { return r.odds.gone; }), -1, pct) +
      TT.PARAMS.map(function (p) {
        return row(p.icon + ' ' + esc(p.name), rs.map(function (r) { return Math.round(r.mean[p.id] * (p.id === 'pop' ? 10 : 1)) / (p.id === 'pop' ? 10 : 1); }), p.good, function (v) { return TT.fmt(p.id, v); });
      }).join('') + '</table>';
    h += '<p class="hint">Green = best of the timelines, orange = worst. Some things are neither good nor bad, just different.</p>';
    if (tl.length < 3) h += '<p class="hint">Make a third timeline to earn 🔀 Many Worlds.</p>';
    h += '<button class="ghost" id="cmpShare">📤 Share comparison</button>';
    $('labBody').innerHTML = h;
    $('cmpShare').onclick = function () {
      share('Many Tomorrows, ' + tl.length + ' timelines\n' + rs.map(function (r, i) {
        return NAMES[i] + ' ' + TT.bar(r.odds) + ' ' + Math.round(r.odds.thrive * 100) + '%';
      }).join('\n') + '\n(made-up game, not a forecast)\n' + URL);
    };
    announce(fresh);
  }

  // ---------- sheets ----------
  var onClose = null;
  function sheet(title, body, closeFn) {
    $('sheetTitle').textContent = title; $('sheetBody').innerHTML = body;
    $('sheet').classList.remove('hidden'); onClose = closeFn || null;
  }
  function closeSheet() { $('sheet').classList.add('hidden'); var f = onClose; onClose = null; if (f) f(); }
  $('sheetClose').onclick = closeSheet;
  $('sheet').onclick = function (e) { if (e.target === $('sheet')) closeSheet(); };

  function postcards() {
    var got = Object.keys(s.postcards).length;
    sheet('Future postcards ' + got + '/' + TT.POSTCARDS.length, '<div class="coll">' + TT.POSTCARDS.map(function (p) {
      var have = s.postcards[p.id];
      return '<div class="' + (have ? '' : 'locked') + '"><span>' + p.icon + '</span><b>' + (have ? esc(p.name) : '???') + '</b><br>' +
        (have ? esc(p.text) + '<br>🎁 ' + TT.ITEMS[p.id].icon : 'Not found yet') + '</div>';
    }).join('') + '</div>');
  }
  function badges() {
    sheet('Badges', '<div class="coll">' + TT.BADGES.map(function (b) {
      var have = s.badges[b.id];
      return '<div class="' + (have ? '' : 'locked') + '"><span>' + b.icon + '</span><b>' + esc(b.name) + '</b><br>' + esc(b.text) + '<br>🎁 ' + TT.ITEMS[b.id].icon + '</div>';
    }).join('') + '</div><p class="hint" style="margin-top:10px">🔥 Best streak: ' + s.streak.best + ' · 🧊 one missed day is forgiven each week.</p>');
  }
  function about() {
    sheet('How it works', '<div class="notice" style="margin-bottom:12px"><b>⚠️ Totally made up!</b><p>Every number in this game is invented for play. ' +
      'It is not a forecast of real AI or real politics.</p></div>' +
      '<p>🗳️ Make 7 choices about superintelligence (SI) in 2027.</p>' +
      '<p>🎲 The game plays out ' + TT.WORLDS + ' possible worlds until 2100. Luck matters: wars, viruses, storms, rogue SI and lucky breakthroughs.</p>' +
      '<p>📊 You see how often humans thrive, get by, collapse or vanish, and what the world looks like.</p>' +
      '<p>🔀 In the Lab, run up to three timelines side by side and compare them.</p>' +
      '<p>📅 Everyone gets the same world each day. Reach the goal, keep your 🔥 streak.</p>' +
      '<p>🏠 New postcards and badges give you things for your shelter.</p>');
  }

  // ---------- wiring ----------
  $('agreeBtn').onclick = function () { s.agreed = true; store(); SND.good(); if (s.shelter) home(); else startBuild(); };
  $('playBtn').onclick = function () { SND.tap(); startRun(); };
  $('decBack').onclick = function () { if (run.i > 0) { run.i--; drawDecision(); } else home(); };
  $('qInfoBtn').onclick = function () { $('qInfo').classList.toggle('hidden'); };
  $('resHome').onclick = function () { if (resultFrom === 'lab') openLab(); else home(); };
  $('labBtn').onclick = function () { SND.tap(); openLab(); };
  $('labHome').onclick = home;
  $('cmpBtn').onclick = function () { SND.tap(); labCmp = !labCmp; drawLab(); };
  $('cardsBtn').onclick = postcards;
  $('badgesBtn').onclick = badges;
  $('aboutBtn').onclick = about;
  $('soundBtn').onclick = function () { s.sound = !s.sound; store(); home(); };

  // The made-up notice shows before every first visit of the day, so nobody misses it.
  if (!s.agreed || s.seenNotice !== day.key) { s.seenNotice = day.key; s.agreed = false; show('intro'); }
  else if (!s.shelter) startBuild();
  else home();
})();
