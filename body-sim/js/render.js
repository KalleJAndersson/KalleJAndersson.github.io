/*
 * BIOSTACK rendering: the animated "body factory" flow view, the body
 * silhouette and the history chart. Placeholder art drawn with canvas shapes.
 */
(function (root) {
  'use strict';
  var S = root.BodySim;

  var COLORS = {
    protein: '#59a8ff', carbs: '#ffd166', fat: '#ff9f43', micro: '#3ee6b0',
    testo: '#b28dff', cortisol: '#ff5d6c', line: '#243243', text: '#d9e4ee', muted: '#7d8fa3'
  };

  function fitCanvas(canvas) {
    var dpr = root.devicePixelRatio || 1;
    var r = canvas.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: r.width, h: r.height };
  }

  // ---------------- flow view ----------------
  var NODES = {
    plate: { x: 0.07, y: 0.50, label: 'Intake' },
    gut: { x: 0.22, y: 0.50, label: 'Gut' },
    blood: { x: 0.40, y: 0.50, label: 'Bloodstream' },
    endo: { x: 0.40, y: 0.13, label: 'Endocrine' },
    brain: { x: 0.20, y: 0.15, label: 'Brain' },
    immune: { x: 0.20, y: 0.86, label: 'Immune' },
    liver: { x: 0.60, y: 0.17, label: 'Glycogen' },
    muscle: { x: 0.64, y: 0.47, label: 'Muscle' },
    fat: { x: 0.58, y: 0.80, label: 'Fat store' }
  };
  // Narrow, tall canvases (phones): flow uses the full width, body figure bottom right.
  var NODES_TALL = {
    plate: { x: 0.15, y: 0.34 }, gut: { x: 0.15, y: 0.56 }, blood: { x: 0.50, y: 0.44 },
    endo: { x: 0.50, y: 0.09 }, brain: { x: 0.15, y: 0.11 }, immune: { x: 0.15, y: 0.75 },
    liver: { x: 0.85, y: 0.11 }, muscle: { x: 0.85, y: 0.38 }, fat: { x: 0.48, y: 0.72 }
  };
  var EDGES = {
    intake: ['plate', 'gut'], absorb: ['gut', 'blood'], toLiver: ['blood', 'liver'],
    toMuscle: ['blood', 'muscle'], toFat: ['blood', 'fat'], fromFat: ['fat', 'blood'],
    toBrain: ['blood', 'brain'], toImmune: ['blood', 'immune'],
    tSignal: ['endo', 'muscle'], cSignal: ['endo', 'fat']
  };

  function FlowView(canvas) {
    this.canvas = canvas;
    this.particles = [];
    this.time = 0;
  }

  FlowView.prototype.pos = function (id, w) {
    if (this.tall) {
      var t = NODES_TALL[id];
      return { x: 12 + t.x * (w - 24), y: t.y * this.h };
    }
    var n = NODES[id];
    var fw = w * 0.74;
    return { x: n.x * fw + 20, y: n.y * this.h };
  };

  FlowView.prototype.curve = function (edge, t, w) {
    var a = this.pos(EDGES[edge][0], w), b = this.pos(EDGES[edge][1], w);
    // Gentle bend so lines are not perfectly straight.
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    var dx = b.x - a.x, dy = b.y - a.y;
    var bend = (edge === 'fromFat') ? -0.18 : 0.12;
    var cx = mx - dy * bend, cy = my + dx * bend;
    var u = 1 - t;
    return { x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y };
  };

  // Flow rates (particles per second) from the current state.
  FlowView.prototype.rates = function (s) {
    var r = s.lastReport || S.estimateDay(s);
    var p = s.protocol;
    var kcal = r.kcalIn || S.kcalOf(p.protein, p.carbs, p.fat);
    var fatFlow = r.fatFlow || 0;
    return {
      intake: kcal / 400, absorb: kcal / 400,
      toLiver: Math.max(0.5, (r.glycoIn || 0) / 6),
      toMuscle: 1 + p.protein / 40 + (r.muscleFlow || 0) * 120,
      toFat: fatFlow > 0 ? fatFlow * 80 : 0,
      fromFat: fatFlow < 0 ? -fatFlow * 80 : 0,
      toBrain: 0.5 + s.mood / 25, toImmune: 0.5 + s.immune / 25,
      tSignal: s.hormones.testosterone / 22, cSignal: s.hormones.cortisol / 22
    };
  };

  var EDGE_COLORS = {
    toLiver: [COLORS.carbs], toMuscle: [COLORS.protein], toFat: [COLORS.fat], fromFat: [COLORS.fat],
    toBrain: [COLORS.micro], toImmune: [COLORS.micro], tSignal: [COLORS.testo], cSignal: [COLORS.cortisol]
  };

  FlowView.prototype.spawn = function (s, dt, speedMul) {
    var rates = this.rates(s);
    var p = s.protocol;
    var tot = Math.max(1, S.kcalOf(p.protein, p.carbs, p.fat));
    var mix = [[COLORS.protein, 4 * p.protein / tot], [COLORS.carbs, 4 * p.carbs / tot], [COLORS.fat, 9 * p.fat / tot]];
    for (var e in rates) {
      var n = rates[e] * dt * (0.6 + 0.4 * speedMul);
      while (n > 0) {
        if (Math.random() < Math.min(1, n)) {
          var color;
          if (EDGE_COLORS[e]) color = EDGE_COLORS[e][0];
          else {
            var x = Math.random(), acc = 0; color = mix[0][0];
            for (var i = 0; i < mix.length; i++) { acc += mix[i][1]; if (x <= acc) { color = mix[i][0]; break; } }
          }
          this.particles.push({ e: e, t: 0, c: color, v: 0.35 + Math.random() * 0.25,
            sig: e === 'tSignal' || e === 'cSignal' });
        }
        n -= 1;
      }
    }
    if (this.particles.length > 900) this.particles.splice(0, this.particles.length - 900);
  };

  FlowView.prototype.draw = function (s, dt, speedMul) {
    var f = fitCanvas(this.canvas), ctx = f.ctx, w = f.w, h = f.h;
    this.h = h;
    this.tall = w < 560 && h > w;
    this.time += dt;
    ctx.clearRect(0, 0, w, h);

    // background grid
    ctx.strokeStyle = 'rgba(36,50,67,.35)'; ctx.lineWidth = 1;
    for (var gx = 0; gx < w; gx += 28) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
    for (var gy = 0; gy < h; gy += 28) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

    // edges
    for (var e in EDGES) {
      var sig = e === 'tSignal' || e === 'cSignal';
      ctx.strokeStyle = sig ? 'rgba(178,141,255,.25)' : 'rgba(90,120,150,.35)';
      ctx.setLineDash(sig ? [4, 5] : []);
      ctx.lineWidth = sig ? 1 : 3;
      ctx.beginPath();
      for (var k = 0; k <= 24; k++) {
        var pt = this.curve(e, k / 24, w);
        if (k === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // particles
    this.spawn(s, dt, speedMul);
    var alive = [];
    for (var i = 0; i < this.particles.length; i++) {
      var q = this.particles[i];
      q.t += q.v * dt * (0.7 + 0.5 * speedMul);
      if (q.t >= 1) continue;
      alive.push(q);
      var pp = this.curve(q.e, q.t, w);
      ctx.fillStyle = q.c;
      ctx.globalAlpha = q.sig ? 0.6 : 0.9;
      ctx.beginPath(); ctx.arc(pp.x, pp.y, q.sig ? 1.6 : 2.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.particles = alive;

    this.drawNodes(ctx, s, w, h);
    if (this.tall) drawSilhouette(ctx, s, w * 0.66, h * 0.56, w * 0.34, h * 0.38, this.time);
    else drawSilhouette(ctx, s, w * 0.78, 0, w * 0.22, h, this.time);
  };

  function ring(ctx, x, y, r, frac, color, width) {
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = width;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * S.clamp(frac, 0, 1)); ctx.stroke();
  }

  FlowView.prototype.drawNodes = function (ctx, s, w, h) {
    var lab = !!s.modules.labPanel;
    var H = s.hormones;
    var leanD = s.body.lean - s.start.lean;
    var today = S.TRAINING[S.todaysTraining(s)].name;
    var nodes = {
      plate: { r: 22, frac: S.clamp((s.lastReport ? s.lastReport.kcalIn : 2400) / 4000, 0, 1), color: COLORS.carbs,
        val: Math.round(s.lastReport ? s.lastReport.kcalIn : 0) + ' kcal' },
      gut: { r: 18, frac: 0.5 + 0.5 * Math.sin(this.time * 2) * 0.2, color: COLORS.micro, val: 'Today: ' + today },
      blood: { r: 26, frac: s.energy / 100, color: COLORS.micro, val: 'Energy ' + Math.round(s.energy) },
      endo: { r: 20, frac: H.testosterone / 100, color: COLORS.testo, frac2: H.cortisol / 100,
        val: lab ? 'T ' + Math.round(H.testosterone) + ' / C ' + Math.round(H.cortisol) : 'Hormones' },
      brain: { r: 20, frac: s.mood / 100, color: '#f78fb3', val: 'Mood ' + Math.round(s.mood) },
      immune: { r: 20, frac: s.immune / 100, color: s.sickDays > 0 ? COLORS.cortisol : COLORS.micro,
        val: s.sickDays > 0 ? 'SICK (' + s.sickDays + 'd)' : 'Immune ' + Math.round(s.immune) },
      liver: { r: 20, frac: s.body.glycogen / 100, color: COLORS.carbs, val: Math.round(s.body.glycogen) + '%' },
      muscle: { r: 18 + s.body.lean / 7, frac: S.clamp(0.5 + leanD / 4, 0, 1), color: COLORS.protein,
        val: s.body.lean.toFixed(1) + ' kg' + (leanD >= 0 ? ' (+' : ' (') + leanD.toFixed(2) + ')' },
      fat: { r: 12 + Math.sqrt(s.body.fat) * 3.2, frac: S.fatPct(s) / 35, color: COLORS.fat,
        val: S.fatPct(s).toFixed(1) + '%' }
    };
    for (var id in nodes) {
      var n = nodes[id], p = this.pos(id, w);
      var grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, n.r);
      grad.addColorStop(0, '#22303f'); grad.addColorStop(1, '#141d27');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(p.x, p.y, n.r, 0, Math.PI * 2); ctx.fill();
      ring(ctx, p.x, p.y, n.r + 3, n.frac, n.color, 4);
      if (n.frac2 != null) ring(ctx, p.x, p.y, n.r + 9, n.frac2, COLORS.cortisol, 3);
      if (id === 'immune' && s.sickDays > 0) {
        ctx.strokeStyle = 'rgba(255,93,108,' + (0.4 + 0.4 * Math.sin(this.time * 6)) + ')';
        ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, n.r + 12, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = COLORS.text; ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(NODES[id].label, p.x, p.y + n.r + 18);
      ctx.fillStyle = COLORS.muted; ctx.font = '11px ui-monospace, Menlo, monospace';
      ctx.fillText(n.val, p.x, p.y + n.r + 31);
    }
    // legend
    var lx = 12, ly = h - 12;
    var items = [['Protein', COLORS.protein], ['Carbs', COLORS.carbs], ['Fat', COLORS.fat], ['Micros', COLORS.micro],
      ['T signal', COLORS.testo], ['Cortisol', COLORS.cortisol]];
    ctx.font = '11px system-ui, sans-serif';
    var full = items.reduce(function (a, it) { return a + ctx.measureText(it[0]).width + 26; }, 0);
    if (full > w - 12) ly = h - 30; // two rows on narrow canvases
    items.forEach(function (it, i) {
      if (full > w - 12 && i === 3) { lx = 12; ly = h - 12; }
      ctx.fillStyle = it[1]; ctx.beginPath(); ctx.arc(lx + 4, ly - 4, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.muted; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(it[0], lx + 11, ly);
      lx += ctx.measureText(it[0]).width + 26;
    });
  };

  // ---------------- silhouette ----------------
  function drawSilhouette(ctx, s, x, y, w, h, time) {
    var cx = x + w / 2;
    var scale = Math.min(w / 160, h / 330);
    var top = y + (h - 300 * scale) / 2;
    var leanD = s.body.lean - s.start.lean;
    var fp = S.fatPct(s);
    var mus = S.clamp(1 + leanD / 6, 0.7, 1.5);
    var fatW = S.clamp(0.75 + (fp - 10) / 25, 0.6, 1.6);
    var breathe = 1 + Math.sin(time * 1.6) * 0.012;

    function u(v) { return v * scale; }
    ctx.save();
    ctx.translate(cx, top);
    ctx.scale(breathe, 1);

    var body = ctx.createLinearGradient(0, 0, 0, u(300));
    body.addColorStop(0, '#2d4b63'); body.addColorStop(1, '#1b2c3b');
    ctx.fillStyle = body;
    ctx.strokeStyle = '#3ee6b0'; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.95;

    var sh = u(38 * mus), waist = u(24 * fatW), hip = u(27 * Math.max(fatW, 0.9));
    // torso
    ctx.beginPath();
    ctx.moveTo(-sh, u(60));
    ctx.quadraticCurveTo(-sh - u(4), u(90), -waist, u(140));
    ctx.lineTo(-hip, u(170));
    ctx.lineTo(hip, u(170));
    ctx.lineTo(waist, u(140));
    ctx.quadraticCurveTo(sh + u(4), u(90), sh, u(60));
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // head + neck
    ctx.beginPath(); ctx.rect(-u(7 * mus), u(42), u(14 * mus), u(20)); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, u(28), u(16), u(20), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // arms
    var arm = u(9 * mus + 2 * (fatW - 1));
    [-1, 1].forEach(function (sd) {
      ctx.beginPath();
      ctx.moveTo(sd * sh, u(62));
      ctx.quadraticCurveTo(sd * (sh + arm * 1.6), u(110), sd * (sh + arm * 0.6), u(165));
      ctx.lineTo(sd * (sh - arm * 0.4), u(165));
      ctx.quadraticCurveTo(sd * (sh - arm * 0.2), u(110), sd * (sh - arm * 0.6), u(70));
      ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    // legs
    var leg = u(13 * (0.6 * mus + 0.4 * fatW));
    [-1, 1].forEach(function (sd) {
      ctx.beginPath();
      ctx.moveTo(sd * hip, u(168));
      ctx.lineTo(sd * (hip - leg * 0.3), u(290));
      ctx.lineTo(sd * (hip - leg * 1.5), u(290));
      ctx.lineTo(sd * u(2), u(175));
      ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    ctx.restore();

    // status marks
    ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    var marks = [];
    if (s.sleepDebt > 4) marks.push(['z z z', '#59a8ff']);
    if (s.sickDays > 0) marks.push(['sick', '#ff5d6c']);
    if (s.injuryDays > 0) marks.push(['injured', '#ff5d6c']);
    if (s.fatigue > 75) marks.push(['fried', '#ffb547']);
    marks.forEach(function (m, i) {
      ctx.fillStyle = m[1];
      ctx.fillText(m[0], cx + u(40), top + u(10) + i * 15 + Math.sin(time * 2 + i) * 2);
    });
    ctx.fillStyle = COLORS.text;
    ctx.fillText(S.weight(s).toFixed(1) + ' kg', cx, top + u(312));
  }

  // ---------------- chart ----------------
  var CHARTS = {
    bio: { series: [['bio', 'BioScore', '#3ee6b0']], fixed: [0, 100] },
    comp: { series: [['fatPct', 'Body fat %', '#ff9f43'], ['lean', 'Lean kg', '#59a8ff']], dual: true },
    horm: { series: [['t', 'Testosterone', '#b28dff'], ['c', 'Cortisol', '#ff5d6c']], fixed: [0, 100], lab: true },
    feel: { series: [['energy', 'Energy', '#ffd166'], ['mood', 'Mood', '#f78fb3'], ['fatigue', 'Fatigue', '#7d8fa3']], fixed: [0, 100] }
  };

  function drawChart(canvas, s, which) {
    var f = fitCanvas(canvas), ctx = f.ctx, w = f.w, h = f.h;
    ctx.clearRect(0, 0, w, h);
    var cfg = CHARTS[which];
    var hist = s.history.slice(-120);
    var pad = { l: 34, r: cfg.dual ? 34 : 10, t: 18, b: 18 };
    var pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;

    ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1;
    ctx.strokeRect(pad.l, pad.t, pw, ph);

    // legend
    var lx = pad.l;
    ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left';
    cfg.series.forEach(function (sr) {
      ctx.fillStyle = sr[2]; ctx.fillRect(lx, 5, 10, 3);
      ctx.fillStyle = COLORS.muted; ctx.fillText(sr[1], lx + 14, 11);
      lx += ctx.measureText(sr[1]).width + 30;
    });

    if (cfg.lab && !s.modules.labPanel) {
      ctx.fillStyle = COLORS.muted; ctx.textAlign = 'center'; ctx.font = '13px system-ui, sans-serif';
      ctx.fillText('Install the Lab Panel module to chart hormone readings.', w / 2, h / 2 + 4);
      return;
    }
    if (hist.length < 2) {
      ctx.fillStyle = COLORS.muted; ctx.textAlign = 'center'; ctx.font = '13px system-ui, sans-serif';
      ctx.fillText('Run a few days to see history.', w / 2, h / 2 + 4);
      return;
    }
    var d0 = hist[0].day, d1 = hist[hist.length - 1].day;
    var sc = S.getScenario(s.scenario);
    if (sc.days && sc.days <= d0 + 120) d1 = Math.max(d1, sc.days);
    function X(d) { return pad.l + (d - d0) / Math.max(1, d1 - d0) * pw; }

    cfg.series.forEach(function (sr, idx) {
      var lo, hi;
      if (cfg.fixed) { lo = cfg.fixed[0]; hi = cfg.fixed[1]; }
      else {
        lo = Infinity; hi = -Infinity;
        hist.forEach(function (r) { lo = Math.min(lo, r[sr[0]]); hi = Math.max(hi, r[sr[0]]); });
        var m = Math.max(0.5, (hi - lo) * 0.15); lo -= m; hi += m;
      }
      function Y(v) { return pad.t + ph - (v - lo) / (hi - lo) * ph; }
      ctx.strokeStyle = sr[2]; ctx.lineWidth = 1.8; ctx.beginPath();
      hist.forEach(function (r, i) { var X1 = X(r.day), Y1 = Y(r[sr[0]]); if (i) ctx.lineTo(X1, Y1); else ctx.moveTo(X1, Y1); });
      ctx.stroke();
      // axis labels
      if (idx === 0 || cfg.dual) {
        ctx.fillStyle = cfg.dual ? sr[2] : COLORS.muted; ctx.font = '10px ui-monospace, monospace';
        ctx.textAlign = idx === 0 ? 'right' : 'left';
        var ax = idx === 0 ? pad.l - 4 : pad.l + pw + 4;
        ctx.fillText(hi.toFixed(cfg.fixed ? 0 : 1), ax, pad.t + 8);
        ctx.fillText(lo.toFixed(cfg.fixed ? 0 : 1), ax, pad.t + ph);
      }
    });
    // deadline marker
    if (sc.days && sc.days <= d1) {
      ctx.strokeStyle = 'rgba(255,181,71,.7)'; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(X(sc.days), pad.t); ctx.lineTo(X(sc.days), pad.t + ph); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = COLORS.muted; ctx.textAlign = 'center'; ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('day ' + d0, X(d0) + 14, h - 4);
    ctx.fillText('day ' + d1, X(d1) - 16, h - 4);
  }

  root.BodyRender = { FlowView: FlowView, drawChart: drawChart };
})(this);
