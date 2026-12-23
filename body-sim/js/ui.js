/*
 * BIOSTACK UI: wires the DOM controls to the simulation, runs the game loop,
 * and saves to localStorage.
 */
(function (root) {
  'use strict';
  var S = root.BodySim, R = root.BodyRender;
  var doc = root.document;
  var SAVE_KEY = 'biostack.save.v1';
  var SECONDS_PER_DAY = [Infinity, 2.0, 0.8, 0.25];

  var state = null;
  var speed = 0;
  var acc = 0;
  var chartTab = 'bio';
  var flow = new R.FlowView(doc.getElementById('flowCanvas'));
  var chartCanvas = doc.getElementById('chartCanvas');
  var sliders = {};

  function $(id) { return doc.getElementById(id); }
  function el(tag, cls, html) { var e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  // ---------- save / load ----------
  function save() {
    try { root.localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* storage may be off */ }
  }
  function loadSaved() {
    try { var raw = root.localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }

  // ---------- sliders ----------
  function makeSlider(parent, key, o) {
    var wrap = el('div', 'slider');
    var row = el('div', 'row');
    var lab = el('span', null, o.label);
    var tag = el('span', 'tag'); tag.hidden = true; lab.appendChild(tag);
    var val = el('span', 'val');
    row.appendChild(lab); row.appendChild(val);
    var input = el('input'); input.type = 'range';
    input.min = o.min; input.max = o.max; input.step = o.step;
    input.addEventListener('input', function () {
      o.set(parseFloat(input.value));
      val.textContent = o.fmt(o.get());
      onProtocolChange();
    });
    wrap.appendChild(row); wrap.appendChild(input);
    parent.appendChild(wrap);
    var api = {
      wrap: wrap, tag: tag,
      sync: function () { input.value = o.get(); val.textContent = o.fmt(o.get()); },
      setTag: function (text) { tag.hidden = !text; tag.textContent = text || ''; }
    };
    sliders[key] = api;
    return api;
  }

  function buildControls() {
    var P = function () { return state.protocol; };
    var macro = $('macroSliders');
    makeSlider(macro, 'protein', { label: 'Protein', min: 40, max: 300, step: 5,
      get: function () { return P().protein; }, set: function (v) { P().protein = v; },
      fmt: function (v) { return v + ' g'; } });
    makeSlider(macro, 'carbs', { label: 'Carbs', min: 30, max: 600, step: 5,
      get: function () { return P().carbs; }, set: function (v) { P().carbs = v; },
      fmt: function (v) { return v + ' g'; } });
    makeSlider(macro, 'fat', { label: 'Fat', min: 20, max: 200, step: 5,
      get: function () { return P().fat; }, set: function (v) { P().fat = v; },
      fmt: function (v) { return v + ' g'; } });
    makeSlider($('governorSlider'), 'balanceTarget', { label: 'Governor target balance', min: -900, max: 600, step: 50,
      get: function () { return P().balanceTarget; }, set: function (v) { P().balanceTarget = v; },
      fmt: function (v) { return (v > 0 ? '+' : '') + v + ' kcal'; } });

    var micro = $('microSliders');
    S.NUTRIENTS.forEach(function (n) {
      makeSlider(micro, 'dose_' + n.id, { label: n.name, min: 0, max: 3, step: 0.1,
        get: function () { return P().doses[n.id]; }, set: function (v) { P().doses[n.id] = v; },
        fmt: function (v) { return v.toFixed(1) + '×'; } });
    });

    var rec = $('recoverySliders');
    makeSlider(rec, 'sleep', { label: 'Sleep', min: 4, max: 10, step: 0.5,
      get: function () { return P().sleep; }, set: function (v) { P().sleep = v; },
      fmt: function (v) { return v.toFixed(1) + ' h'; } });
    makeSlider(rec, 'caffeine', { label: 'Caffeine', min: 0, max: 600, step: 25,
      get: function () { return P().caffeine; }, set: function (v) { P().caffeine = v; },
      fmt: function (v) { return v + ' units'; } });

    makeSlider($('volumeSlider'), 'volume', { label: 'Session volume', min: 0.5, max: 1.5, step: 0.1,
      get: function () { return P().volume; }, set: function (v) { P().volume = v; },
      fmt: function (v) { return Math.round(v * 100) + '%'; } });

    var plan = $('weekPlan');
    S.DAYS.forEach(function (d, i) {
      var b = el('button');
      b.addEventListener('click', function () {
        var cur = S.TRAINING_ORDER.indexOf(state.protocol.plan[i]);
        state.protocol.plan[i] = S.TRAINING_ORDER[(cur + 1) % S.TRAINING_ORDER.length];
        onProtocolChange();
      });
      plan.appendChild(b);
    });

    // tabs
    Array.prototype.forEach.call(doc.querySelectorAll('#protoTabs button'), function (b) {
      b.addEventListener('click', function () {
        doc.querySelectorAll('#protoTabs button').forEach(function (x) { x.classList.toggle('active', x === b); });
        doc.querySelectorAll('.protocol .tab-body').forEach(function (t) { t.hidden = t.dataset.tab !== b.dataset.tab; });
      });
    });
    Array.prototype.forEach.call(doc.querySelectorAll('#chartTabs button'), function (b) {
      b.addEventListener('click', function () {
        doc.querySelectorAll('#chartTabs button').forEach(function (x) { x.classList.toggle('active', x === b); });
        chartTab = b.dataset.chart;
        drawChart();
      });
    });

    // speed
    Array.prototype.forEach.call(doc.querySelectorAll('.speed [data-speed]'), function (b) {
      b.addEventListener('click', function () { setSpeed(parseInt(b.dataset.speed, 10)); });
    });
    $('stepBtn').addEventListener('click', function () { setSpeed(0); advanceDay(); });
    $('menuBtn').addEventListener('click', function () { setSpeed(0); showSplash(); });
    $('keepPlayingBtn').addEventListener('click', function () {
      state.outcome.continued = true; $('outcome').hidden = true; save(); renderAll();
    });
    $('newRunBtn').addEventListener('click', function () { $('outcome').hidden = true; showSplash(); });

    doc.addEventListener('keydown', function (e) {
      if (!$('splash').hidden || !$('outcome').hidden) return;
      if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
      if (e.code === 'Space') { e.preventDefault(); setSpeed(speed ? 0 : 1); }
      else if (e.key === '1' || e.key === '2' || e.key === '3') setSpeed(parseInt(e.key, 10));
      else if (e.key === 'n' || e.key === 'N') { setSpeed(0); advanceDay(); }
    });
    root.addEventListener('resize', drawChart);

    // Phone tab bar: show one section at a time on narrow screens.
    Array.prototype.forEach.call(doc.querySelectorAll('.ptab'), function (b) {
      b.addEventListener('click', function () { showPane(b.dataset.pane); });
    });
  }

  var narrow = root.matchMedia('(max-width: 1100px)');
  function showPane(p) {
    doc.body.setAttribute('data-pane', p);
    doc.querySelectorAll('.ptab').forEach(function (b) { b.classList.toggle('active', b.dataset.pane === p); });
    if (narrow.matches) root.scrollTo(0, 0);
    if (p === 'body') drawChart();
  }

  function setSpeed(v) {
    speed = v; acc = 0;
    doc.querySelectorAll('.speed [data-speed]').forEach(function (b) {
      b.classList.toggle('active', parseInt(b.dataset.speed, 10) === speed);
    });
  }

  function onProtocolChange() {
    if (!state.history.length) state.lastReport = S.estimateDay(state);
    renderProtocol();
    save();
  }

  // ---------- rendering of DOM panels ----------
  function renderProtocol() {
    for (var k in sliders) sliders[k].sync();
    var gov = !!state.modules.caloGovernor;
    sliders.carbs.wrap.classList.toggle('locked', gov);
    sliders.carbs.setTag(gov ? 'auto' : '');
    $('governorBox').hidden = !gov;

    var est = S.estimateDay(state);
    if (gov) sliders.carbs.wrap.querySelector('.val').textContent = est.carbs + ' g';
    $('kcalIn').textContent = Math.round(est.kcalIn);
    $('kcalOut').textContent = Math.round(est.tdee);
    var bal = Math.round(est.balance);
    $('kcalBal').textContent = (bal > 0 ? '+' : '') + bal;
    $('kcalBal').style.color = bal < -600 ? 'var(--bad)' : bal > 400 ? 'var(--warn)' : 'var(--good)';

    var lab = !!state.modules.labPanel;
    S.NUTRIENTS.forEach(function (n) {
      var st = S.nutrientStatus(state, n.id);
      sliders['dose_' + n.id].setTag(st + (lab ? ' ' + Math.round(state.stores[n.id]) : ''));
      sliders['dose_' + n.id].wrap.classList.toggle('locked', !!state.modules.microDispenser);
    });

    var todayIdx = state.day % 7;
    var buttons = $('weekPlan').children;
    for (var i = 0; i < 7; i++) {
      var t = state.protocol.plan[i];
      buttons[i].className = 't-' + t + (i === todayIdx ? ' today' : '');
      buttons[i].innerHTML = '<span class="d">' + S.DAYS[i] + '</span>' + S.TRAINING[t].name;
    }
  }

  function bar(label, v, max, color, text, hidden) {
    var pct = Math.max(0, Math.min(100, 100 * v / max));
    return '<div class="bar' + (hidden ? ' hidden-val' : '') + '"><div class="row"><span>' + label +
      '</span><span class="v">' + text + '</span></div><div class="track">' +
      (hidden ? '' : '<div class="fill" style="width:' + pct + '%;background:' + color + '"></div>') + '</div></div>';
  }

  function rough(v, lowBad) {
    if (v < 35) return lowBad ? 'Low' : 'Low';
    if (v < 65) return 'Normal';
    return 'High';
  }

  function goodBad(v, invert) {
    var x = invert ? 100 - v : v;
    return x > 65 ? 'var(--good)' : x > 40 ? 'var(--warn)' : 'var(--bad)';
  }

  function renderSystems() {
    var s = state, H = s.hormones, lab = !!s.modules.labPanel;
    var leanD = s.body.lean - s.start.lean;
    $('bodyComp').innerHTML =
      '<div><b>' + S.weight(s).toFixed(1) + '</b><span>weight kg</span></div>' +
      '<div><b>' + s.body.lean.toFixed(1) + '</b><span>lean kg (' + (leanD >= 0 ? '+' : '') + leanD.toFixed(2) + ')</span></div>' +
      '<div><b>' + S.fatPct(s).toFixed(1) + '%</b><span>body fat</span></div>';

    var html = '';
    html += bar('Energy', s.energy, 100, goodBad(s.energy), Math.round(s.energy));
    html += bar('Mood / focus', s.mood, 100, goodBad(s.mood), Math.round(s.mood));
    html += bar('Fatigue', s.fatigue, 100, goodBad(s.fatigue, true), Math.round(s.fatigue));
    html += bar('Glycogen', s.body.glycogen, 100, '#ffd166', Math.round(s.body.glycogen) + '%');
    html += bar('Sleep debt', s.sleepDebt, 15, goodBad(s.sleepDebt * 6.6, true), s.sleepDebt.toFixed(1) + ' h');
    html += bar('Inflammation', s.inflammation, 100, goodBad(s.inflammation, true), Math.round(s.inflammation));
    html += bar('Immune', s.immune, 100, goodBad(s.immune), s.sickDays > 0 ? 'SICK' : Math.round(s.immune));
    [['Testosterone', H.testosterone, false], ['Cortisol', H.cortisol, true],
      ['Metabolic rate', H.thyroid, false], ['Insulin sensitivity', H.insulinSens, false]].forEach(function (h) {
      html += bar(h[0], h[1], 100, goodBad(h[1], h[2]), lab ? Math.round(h[1]) : rough(h[1]) + ' ?', !lab);
    });
    $('systemBars').innerHTML = html;

    var sh = '';
    S.NUTRIENTS.forEach(function (n) {
      var v = s.stores[n.id], st = S.nutrientStatus(s, n.id);
      var col = st === 'Optimal' ? 'var(--good)' : st === 'Excess' || st === 'Deficient' ? 'var(--bad)' : 'var(--warn)';
      sh += bar(n.name, v, 160, col, lab ? Math.round(v) : st, false);
    });
    $('storeBars').innerHTML = sh;

    var canBuy = S.MODULES.filter(function (m) { return !s.modules[m.id] && s.credits >= m.cost; }).length;
    $('modsBadge').textContent = canBuy ? canBuy : '';

    var ml = $('moduleList'); ml.innerHTML = '';
    S.MODULES.forEach(function (m) {
      var owned = !!s.modules[m.id];
      var d = el('div', 'module' + (owned ? ' owned' : ''));
      d.innerHTML = '<div class="row"><b class="name">' + m.name + '</b></div><p>' + m.desc + '</p>';
      if (!owned) {
        var b = el('button', 'btn', m.cost + ' cr');
        b.disabled = s.credits < m.cost;
        b.addEventListener('click', function () {
          if (S.buyModule(state, m.id)) { onProtocolChange(); renderAll(); }
        });
        d.querySelector('.row').appendChild(b);
      }
      ml.appendChild(d);
    });

    var log = $('log'); log.innerHTML = '';
    s.log.slice(0, 40).forEach(function (l) {
      var li = el('li', l.kind);
      li.innerHTML = '<span class="d">D' + l.day + '</span>';
      li.appendChild(doc.createTextNode(l.text));
      log.appendChild(li);
    });
  }

  function renderTop() {
    var s = state, sc = S.getScenario(s.scenario);
    $('dayLabel').textContent = 'Day ' + s.day + (sc.days ? ' / ' + sc.days : '');
    $('dowLabel').textContent = S.DAYS[s.day % 7];
    $('bioScore').textContent = s.bioScore;
    $('credits').textContent = s.credits;
    var goals = S.progress(s);
    $('contractBox').innerHTML = '<b>' + sc.name + '</b>: ' + (goals.length ? goals.map(function (g) {
      return '<span class="goal' + (g.ok ? ' ok' : '') + '">' + (g.ok ? '✓ ' : '') + g.label + ' ' + g.value + '</span>';
    }).join('') : 'free play');
  }

  function drawChart() { if (state) R.drawChart(chartCanvas, state, chartTab); }

  function renderAll() { renderTop(); renderProtocol(); renderSystems(); drawChart(); }

  // ---------- game flow ----------
  function advanceDay() {
    var rep = S.step(state);
    if (!rep) return;
    save();
    renderAll();
    if (state.outcome && state.outcome.final && !state.outcome.shown) {
      state.outcome.shown = true; save();
      setSpeed(0);
      showOutcome();
    }
  }

  function showOutcome() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var o = state.outcome;
    $('outcomeTitle').textContent = o.win ? 'Contract complete' : 'Contract failed';
    $('outcomeTitle').style.color = o.win ? 'var(--good)' : 'var(--bad)';
    $('outcomeText').textContent = o.text;
    $('outcomeList').innerHTML = S.progress(state).map(function (g) {
      return '<li class="' + (g.ok ? 'ok' : 'no') + '">' + (g.ok ? '✓ ' : '✗ ') + g.label + ': ' + g.value + '</li>';
    }).join('');
    $('outcome').hidden = false;
  }

  function startRun(id) {
    state = S.createState(id);
    var sc = S.getScenario(id);
    state.log.unshift({ day: 0, kind: 'note', text: 'Contract: ' + sc.brief });
    $('splash').hidden = true;
    save();
    renderAll();
    setSpeed(0);
  }

  function showSplash() {
    var list = $('scenarioList'); list.innerHTML = '';
    S.SCENARIOS.forEach(function (sc) {
      var b = el('button', 'scenario');
      b.innerHTML = '<b>' + sc.name + '</b><span class="days">' + (sc.days ? sc.days + ' days' : 'endless') +
        '</span><div class="muted">' + sc.brief + '</div>';
      b.addEventListener('click', function () { startRun(sc.id); });
      list.appendChild(b);
    });
    var saved = state || loadSaved();
    $('continueBtn').hidden = !saved;
    $('continueBtn').onclick = function () {
      state = saved; $('splash').hidden = true; renderAll();
    };
    $('splash').hidden = false;
  }

  var last = 0;
  function frame(ts) {
    var dt = Math.min(0.1, (ts - last) / 1000 || 0);
    last = ts;
    if (state) {
      if (speed > 0 && $('splash').hidden && $('outcome').hidden) {
        acc += dt;
        if (acc >= SECONDS_PER_DAY[speed]) { acc = 0; advanceDay(); }
      }
      flow.draw(state, dt, speed);
    }
    root.requestAnimationFrame(frame);
  }

  // Draw something behind the splash screen.
  state = S.createState('sandbox', 1);
  buildControls();
  renderAll();
  state = null;
  showSplash();
  // keep a preview body animating behind the splash
  var preview = S.createState('sandbox', 1);
  (function previewLoop() {
    if (!state) { flow.draw(preview, 1 / 60, 1); root.requestAnimationFrame(previewLoop); }
  })();
  root.requestAnimationFrame(frame);

  // Exposed for debugging and automated tests.
  root.BIOSTACK = {
    get state() { return state; },
    startRun: startRun, advanceDay: advanceDay, setSpeed: setSpeed
  };
})(this);
