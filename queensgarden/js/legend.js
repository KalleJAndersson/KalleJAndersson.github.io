/*
 * The Queen's Garden: the legend as a picture book.
 * Six pages along a timeline (1848, 1850, 1972, today). Each page has one
 * moving picture drawn on a canvas and two short sentences, so the history
 * reads at a glance: the question, a queen's reach, the 92 answers, the 12
 * truly different ones, backtracking, and how the queens became fountains.
 */
(function (root) {
  'use strict';

  var R = root.QueensRules;
  var G = root.QueensGarden;

  var LIGHT = '#f1e3c4', DARK = '#b98d5e', INK = '#3b2c1c';
  var LAWN_A = '#96c474', LAWN_B = '#8aba6a';

  var PAGES = [
    { year: '1848', era: 0, title: 'A question in a chess paper',
      text: 'Max Bezzel, a chess player, asked the readers of a Berlin chess paper:',
      quote: 'Can eight queens stand on one chessboard so that no queen can take another?' },
    { year: '1848', era: 0, title: 'How far a queen reaches',
      text: 'A queen moves any distance along her row, her column and both diagonals. So every queen needs a row, a column and two diagonals all to herself.' },
    { year: '1850', era: 1, title: 'Exactly ninety-two answers',
      text: 'Franz Nauck found every answer: 92. He also asked the bigger question: what about N queens on an N×N board? Even the great Carl Friedrich Gauss wrote letters about it.' },
    { year: '1850', era: 1, title: 'Only twelve are truly new',
      text: 'Turn an answer, or hold it up to a mirror, and you get another answer. Count those as one and only 12 different answers are left.' },
    { year: '1972', era: 2, title: 'Teaching computers to think',
      text: 'Computer pioneer Edsger Dijkstra used the puzzle to teach backtracking: place a queen, check, and step back when you are stuck. Your Undo button does the same.' },
    { year: 'Today', era: 3, title: 'The queens become fountains',
      text: 'Her Majesty loves fountains and hates wet slippers. A queen’s reach is now a fountain’s spray. Solve her own 8×8 lawn to start the Book of 92: Nauck’s list, one drawing at a time.' }
  ];
  var ERAS = [
    { year: '1848', label: 'The question', page: 0 },
    { year: '1850', label: '92 answers', page: 2 },
    { year: '1972', label: 'Computers', page: 4 },
    { year: 'Today', label: 'Your garden', page: 5 }
  ];

  // a fixed 8x8 answer to draw (row -> column)
  var ANSWER = [0, 4, 7, 5, 2, 6, 1, 3];

  // ----- the backtracking film (6x6), worked out once -----
  var TRACE = (function () {
    var n = 6, cols = [], out = [];
    function ok(r, c) {
      for (var i = 0; i < r; i++) if (cols[i] === c || Math.abs(cols[i] - c) === r - i) return false;
      return true;
    }
    function go(r) {
      if (r === n) return true;
      for (var c = 0; c < n; c++) {
        if (ok(r, c)) {
          cols[r] = c; out.push({ cols: cols.slice(0, r + 1), kind: 'place' });
          if (go(r + 1)) return true;
          out.push({ cols: cols.slice(0, r), kind: 'back', was: [r, c] });
        } else out.push({ cols: cols.slice(0, r), kind: 'try', at: [r, c] });
      }
      return false;
    }
    go(0);
    return out.filter(function (s, i) { return s.kind !== 'try' || i % 2 === 0; });
  })();

  // ----- drawing helpers -----

  function board(c, x, y, size, n, lawn) {
    var cs = size / n;
    for (var r = 0; r < n; r++) for (var col = 0; col < n; col++) {
      c.fillStyle = lawn ? ((r + col) % 2 ? LAWN_B : LAWN_A) : ((r + col) % 2 ? DARK : LIGHT);
      c.fillRect(x + col * cs, y + r * cs, cs + 0.5, cs + 0.5);
    }
    c.strokeStyle = lawn ? '#4f7d4a' : '#6b4a2a'; c.lineWidth = Math.max(2, size * 0.015);
    c.strokeRect(x, y, size, size);
    return cs;
  }

  function queen(c, x, y, s, col) {
    // a small crown-topped queen piece
    c.save();
    c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,0.2)'; G.ellipse(c, s * 0.04, s * 0.36, s * 0.34, s * 0.09); c.fill();
    c.fillStyle = col || '#fbf6ea'; c.strokeStyle = '#3b2c1c'; c.lineWidth = Math.max(1, s * 0.05);
    c.beginPath();
    c.moveTo(-s * 0.3, s * 0.34); c.lineTo(s * 0.3, s * 0.34);
    c.lineTo(s * 0.22, s * 0.18); c.lineTo(s * 0.34, -s * 0.22);
    c.lineTo(s * 0.12, -s * 0.02); c.lineTo(0, -s * 0.3);
    c.lineTo(-s * 0.12, -s * 0.02); c.lineTo(-s * 0.34, -s * 0.22);
    c.lineTo(-s * 0.22, s * 0.18); c.closePath();
    c.fill(); c.stroke();
    c.fillStyle = '#e8c26a';
    [[-0.34, -0.25], [0, -0.34], [0.34, -0.25]].forEach(function (p) { c.beginPath(); c.arc(p[0] * s, p[1] * s, s * 0.06, 0, 7); c.fill(); });
    c.restore();
  }

  function fountain(c, x, y, r, t) {
    c.fillStyle = 'rgba(0,0,0,0.18)'; G.ellipse(c, x + r * 0.08, y + r * 0.18, r, r * 0.9); c.fill();
    c.fillStyle = '#e7e1d3'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = '#6fb2e4'; c.beginPath(); c.arc(x, y, r * 0.72, 0, 7); c.fill();
    var ph = (t * 0.8) % 1;
    c.strokeStyle = 'rgba(255,255,255,' + (0.7 * (1 - ph)) + ')'; c.lineWidth = 1;
    c.beginPath(); c.arc(x, y, r * 0.2 + r * 0.5 * ph, 0, 7); c.stroke();
    c.fillStyle = '#d4cdbd'; c.beginPath(); c.arc(x, y, r * 0.16, 0, 7); c.fill();
  }

  function dropShape(c, x, y, r) {
    c.beginPath();
    c.moveTo(x, y - r * 2);
    c.quadraticCurveTo(x + r * 1.3, y, x, y + r);
    c.quadraticCurveTo(x - r * 1.3, y, x, y - r * 2);
    c.fill();
  }

  function label(c, text, x, y, size, color, align) {
    c.font = 'bold ' + size + 'px Georgia, serif';
    c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.fillStyle = color || INK;
    c.fillText(text, x, y);
  }

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  // ----- the six pictures -----
  // Each takes (ctx, width, height, t seconds since the page opened).

  var DRAW = [
    // 1848: the newspaper with the question
    function (c, W, H, t) {
      var pw = W * 0.86, ph = H * 0.9, px = (W - pw) / 2, py = (H - ph) / 2;
      c.save();
      c.translate(W / 2, H / 2); c.rotate(-0.025); c.translate(-W / 2, -H / 2);
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(px + 5, py + 6, pw, ph);
      c.fillStyle = '#f6eed8'; c.fillRect(px, py, pw, ph);
      label(c, 'Berliner Schachzeitung', W / 2, py + ph * 0.09, Math.round(ph * 0.075), INK);
      c.fillStyle = INK; c.fillRect(px + pw * 0.06, py + ph * 0.16, pw * 0.88, 2);
      label(c, '1848', px + pw * 0.08, py + ph * 0.21, Math.round(ph * 0.045), '#7a5a3a', 'left');
      // columns of "text"
      c.fillStyle = 'rgba(59,44,28,0.22)';
      for (var i = 0; i < 9; i++) {
        c.fillRect(px + pw * 0.06, py + ph * (0.28 + i * 0.07), pw * 0.3, ph * 0.025);
        c.fillRect(px + pw * 0.64, py + ph * (0.28 + i * 0.07), pw * 0.3, ph * 0.025);
      }
      var bs = Math.min(pw * 0.24, ph * 0.5), bx = W / 2 - bs / 2, by = py + ph * 0.27;
      board(c, bx, by, bs, 8, false);
      // queens drop in one by one, then a big question mark
      var shown = Math.min(8, Math.floor(t * 2.2));
      for (i = 0; i < 8; i++) {
        var qx = px + pw * 0.1 + (i % 4) * pw * 0.065, qy = py + ph * 0.82 + Math.floor(i / 4) * ph * 0.1;
        if (i >= shown) { c.globalAlpha = 0.25; }
        queen(c, i < 4 ? qx : qx + pw * 0.54 - pw * 0.0, qy, ph * 0.09);
        c.globalAlpha = 1;
      }
      var q = clamp01((t - 4) / 0.6);
      if (q > 0) {
        c.globalAlpha = q;
        label(c, '?', W / 2, by + bs / 2, Math.round(bs * (0.7 + 0.08 * Math.sin(t * 3))), '#b44b63');
        c.globalAlpha = 1;
      }
      c.restore();
    },

    // a queen's reach: rays sweep out, a second queen in the way flashes
    function (c, W, H, t) {
      var bs = Math.min(W * 0.8, H * 0.94), bx = (W - bs) / 2, by = (H - bs) / 2;
      var cs = board(c, bx, by, bs, 8, false);
      var qr = 3, qc = 3, k = (t % 6);
      var reach = clamp01(k / 1.6) * 8;
      var dirs = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      dirs.forEach(function (d) {
        for (var s = 1; s <= 7; s++) {
          var r = qr + d[0] * s, col = qc + d[1] * s;
          if (r < 0 || col < 0 || r > 7 || col > 7) break;
          if (s > reach) break;
          c.fillStyle = 'rgba(200,70,100,0.55)';
          c.fillRect(bx + col * cs + 2, by + r * cs + 2, cs - 4, cs - 4);
        }
      });
      queen(c, bx + qc * cs + cs / 2, by + qr * cs + cs / 2, cs * 0.9);
      // a second queen tries a square on the diagonal, then a safe one
      if (k > 2.2) {
        var bad = k < 4;
        var r2 = bad ? 6 : 5, c2 = bad ? 6 : 4 - 4;
        var x2 = bx + c2 * cs + cs / 2, y2 = by + r2 * cs + cs / 2;
        if (bad) {
          c.strokeStyle = 'rgba(200,60,40,' + (0.6 + 0.4 * Math.sin(t * 12)) + ')'; c.lineWidth = Math.max(3, cs * 0.12);
          c.beginPath(); c.moveTo(bx + qc * cs + cs / 2, by + qr * cs + cs / 2); c.lineTo(x2, y2); c.stroke();
        }
        queen(c, x2, y2, cs * 0.9, bad ? '#f3b3a6' : '#fbf6ea');
        label(c, bad ? '✕' : '✓', x2 + cs * 0.42, y2 - cs * 0.42, Math.round(cs * 0.6), bad ? '#c0392b' : '#3f7d3a');
      }
    },

    // 1850: ninety-two little boards appear, with a counter
    function (c, W, H, t) {
      var all = R.allEight().keys;
      var colsN = 12, rowsN = 8, gap = 3;
      var top = H * 0.2;
      var s = Math.min((W - gap * (colsN + 1)) / colsN, (H - top - gap * (rowsN + 1)) / rowsN);
      var gx = (W - (s * colsN + gap * (colsN - 1))) / 2;
      var shown = Math.min(92, Math.floor(t * 30));
      for (var i = 0; i < 92; i++) {
        var x = gx + (i % colsN) * (s + gap), y = top + Math.floor(i / colsN) * (s + gap);
        if (i >= shown) { c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x, y, s, s); continue; }
        var cs = s / 8;
        c.fillStyle = LIGHT; c.fillRect(x, y, s, s);
        c.fillStyle = INK;
        for (var r = 0; r < 8; r++) c.fillRect(x + Number(all[i].charAt(r)) * cs, y + r * cs, cs, cs);
      }
      label(c, shown + ' answers', W / 2, H * 0.09, Math.round(H * 0.11), shown === 92 ? '#e8c26a' : '#fbf6ea');
    },

    // twelve really different: one answer turns and mirrors, then the 12 pages
    function (c, W, H, t) {
      var k = t % 9;
      if (k < 5) {
        var bs = Math.min(W * 0.5, H * 0.72), cx = W / 2, cy = H * 0.46;
        var step = Math.floor(k / 1.25), f = clamp01((k % 1.25) / 0.5);
        var angle = (step % 4) * Math.PI / 2;
        var turning = step < 3;
        c.save();
        c.translate(cx, cy);
        if (turning) c.rotate(angle + f * Math.PI / 2);
        else { c.rotate(Math.PI * 1.5); c.scale(1 - 2 * f, 1); }
        var cs = board(c, -bs / 2, -bs / 2, bs, 8, false);
        for (var r = 0; r < 8; r++) queen(c, -bs / 2 + ANSWER[r] * cs + cs / 2, -bs / 2 + r * cs + cs / 2, cs * 0.9);
        c.restore();
        label(c, turning ? '↻ turn' : '⇋ mirror', W / 2, H * 0.93, Math.round(H * 0.08), '#fbf6ea');
      } else {
        var fams = R.allEight().families;
        var cols = 6, gap = 8, s = Math.min((W - gap * 7) / cols, H * 0.34);
        var gx = (W - (s * cols + gap * (cols - 1))) / 2, gy = H * 0.2;
        var shown = Math.min(12, Math.floor((k - 5) * 8));
        for (var i = 0; i < 12; i++) {
          var x = gx + (i % cols) * (s + gap), y = gy + Math.floor(i / cols) * (s + gap + 4);
          if (i >= shown) continue;
          var key = fams[i].members[0], q = s / 8;
          c.fillStyle = LIGHT; c.fillRect(x, y, s, s);
          c.fillStyle = INK;
          for (r = 0; r < 8; r++) c.fillRect(x + Number(key.charAt(r)) * q, y + r * q, q, q);
        }
        label(c, '92 → ' + shown, W / 2, H * 0.09, Math.round(H * 0.1), shown === 12 ? '#e8c26a' : '#fbf6ea');
      }
    },

    // 1972: backtracking on a 6x6 board, played as a little film
    function (c, W, H, t) {
      var bs = Math.min(W * 0.7, H * 0.86), bx = (W - bs) / 2, by = (H - bs) / 2 - H * 0.02;
      var cs = board(c, bx, by, bs, 6, false);
      var i = Math.floor(t * 4) % (TRACE.length + 10);
      var s = TRACE[Math.min(i, TRACE.length - 1)];
      s.cols.forEach(function (col, r) { queen(c, bx + col * cs + cs / 2, by + r * cs + cs / 2, cs * 0.9); });
      if (i < TRACE.length && s.kind === 'try') {
        c.fillStyle = 'rgba(200,60,40,0.35)';
        c.fillRect(bx + s.at[1] * cs + 2, by + s.at[0] * cs + 2, cs - 4, cs - 4);
      }
      if (i < TRACE.length && s.kind === 'back') {
        c.globalAlpha = 0.45; queen(c, bx + s.was[1] * cs + cs / 2, by + s.was[0] * cs + cs / 2, cs * 0.9, '#f3b3a6'); c.globalAlpha = 1;
        label(c, '↶ step back', W / 2, by + bs + H * 0.045, Math.round(H * 0.06), '#f6c9a8');
      }
      if (i >= TRACE.length - 1) label(c, 'Solved!', W / 2, by + bs + H * 0.045, Math.round(H * 0.06), '#e8c26a');
    },

    // today: queens on a chessboard melt into fountains on a lawn
    function (c, W, H, t) {
      var k = t % 7, m = clamp01((k - 1.5) / 1.5);
      var bs = Math.min(W * 0.62, H * 0.9), bx = (W - bs) / 2, by = (H - bs) / 2;
      var cs = bs / 8;
      for (var r = 0; r < 8; r++) for (var col = 0; col < 8; col++) {
        c.fillStyle = (r + col) % 2 ? DARK : LIGHT; c.fillRect(bx + col * cs, by + r * cs, cs + 0.5, cs + 0.5);
        if (m > 0) { c.globalAlpha = m; c.fillStyle = (r + col) % 2 ? LAWN_B : LAWN_A; c.fillRect(bx + col * cs, by + r * cs, cs + 0.5, cs + 0.5); c.globalAlpha = 1; }
      }
      c.strokeStyle = m > 0.5 ? '#4f7d4a' : '#6b4a2a'; c.lineWidth = 3; c.strokeRect(bx, by, bs, bs);
      for (r = 0; r < 8; r++) {
        var x = bx + ANSWER[r] * cs + cs / 2, y = by + r * cs + cs / 2;
        if (m < 1) { c.globalAlpha = 1 - m; queen(c, x, y, cs * 0.9); c.globalAlpha = 1; }
        if (m > 0) {
          c.globalAlpha = m; fountain(c, x, y, cs * 0.36, t + r * 0.2);
          c.fillStyle = 'rgba(210,236,255,0.95)';
          for (var d = 0; d < 3; d++) {
            var ph = (t * 1.3 + d / 3 + r * 0.17) % 1;
            dropShape(c, x + (d - 1) * cs * 0.22 * ph * 2, y - cs * 0.2 - Math.sin(ph * Math.PI) * cs * 0.5, cs * 0.04);
          }
          c.globalAlpha = 1;
        }
      }
    }
  ];

  // ----- the book on the page -----

  function Legend(opts) {
    this.el = opts.el;
    this.onPlay = opts.onPlay;
    this.page = 0;
    this.t = 0;
    this.build();
  }

  Legend.prototype.build = function () {
    var self = this, doc = root.document;
    var h = '<div class="lg-time" role="tablist">';
    ERAS.forEach(function (e, i) {
      h += '<button class="lg-era" data-era="' + i + '" role="tab"><b>' + e.year + '</b><small>' + e.label + '</small></button>';
    });
    h += '<i class="lg-line"></i></div>' +
      '<div class="lg-card">' +
      '<div class="lg-pic"><canvas class="lg-canvas" aria-hidden="true"></canvas><span class="lg-year"></span></div>' +
      '<h3 class="lg-title"></h3><p class="lg-text"></p><p class="lg-quote hidden"></p>' +
      '</div>' +
      '<div class="lg-nav"><button class="lg-prev" aria-label="Previous page">‹</button>' +
      '<span class="lg-dots"></span>' +
      '<button class="lg-next" aria-label="Next page">›</button></div>' +
      '<button class="big lg-play hidden">▶ Plant the fountains</button>';
    this.el.innerHTML = h;
    this.canvas = this.el.querySelector('.lg-canvas');
    this.ctx = this.canvas.getContext('2d');
    var dots = this.el.querySelector('.lg-dots');
    PAGES.forEach(function (p, i) {
      var d = doc.createElement('button');
      d.className = 'lg-dot'; d.setAttribute('aria-label', 'Page ' + (i + 1));
      d.addEventListener('click', function () { self.go(i); });
      dots.appendChild(d);
    });
    this.el.querySelectorAll('.lg-era').forEach(function (b) {
      b.addEventListener('click', function () { self.go(ERAS[Number(b.dataset.era)].page); });
    });
    this.el.querySelector('.lg-prev').addEventListener('click', function () { self.go(self.page - 1); });
    this.el.querySelector('.lg-next').addEventListener('click', function () { self.go(self.page + 1); });
    this.el.querySelector('.lg-play').addEventListener('click', function () { if (self.onPlay) self.onPlay(); });
    // swipe between pages
    var sx = null, sy = 0;
    var card = this.el.querySelector('.lg-card');
    card.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
    card.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) self.go(self.page + (dx < 0 ? 1 : -1));
    });
    this.go(0);
  };

  Legend.prototype.go = function (i) {
    i = Math.max(0, Math.min(PAGES.length - 1, i));
    this.page = i; this.t = 0;
    var p = PAGES[i], el = this.el;
    el.querySelector('.lg-year').textContent = p.year;
    el.querySelector('.lg-title').textContent = p.title;
    el.querySelector('.lg-text').textContent = p.text;
    var q = el.querySelector('.lg-quote');
    q.textContent = p.quote ? '“' + p.quote + '”' : '';
    q.classList.toggle('hidden', !p.quote);
    el.querySelectorAll('.lg-dot').forEach(function (d, k) { d.classList.toggle('on', k === i); });
    el.querySelectorAll('.lg-era').forEach(function (b, k) {
      b.classList.toggle('on', k === p.era);
      b.classList.toggle('past', k < p.era);
    });
    el.querySelector('.lg-prev').disabled = i === 0;
    el.querySelector('.lg-next').disabled = i === PAGES.length - 1;
    el.querySelector('.lg-play').classList.toggle('hidden', i !== PAGES.length - 1);
    var card = el.querySelector('.lg-card');
    card.classList.remove('turn'); void card.offsetWidth; card.classList.add('turn');
    this.resize();
  };

  Legend.prototype.resize = function () {
    var dpr = Math.min(3, root.devicePixelRatio || 1);
    var w = this.canvas.clientWidth || 320, h = this.canvas.clientHeight || 200;
    this.w = w; this.h = h; this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
  };

  Legend.prototype.draw = function (dt) {
    this.t += dt;
    if (!this.w || this.canvas.clientWidth !== this.w) this.resize();
    var c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    DRAW[this.page](c, this.w, this.h, this.t);
  };

  root.QueensLegend = { Legend: Legend, PAGES: PAGES, ERAS: ERAS, TRACE: TRACE };
})(this);
