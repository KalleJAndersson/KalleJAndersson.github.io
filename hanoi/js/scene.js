/*
 * Sixty-Four Golden Discs: the temple scene on a canvas.
 *
 * The tower shows the real position of the shortest solution after the
 * current number of moves. Discs that would move faster than the eye can
 * follow are shown at a calm, made-up pace instead, while the big slow discs
 * stay exactly where the true count puts them.
 */
(function (root) {
  'use strict';

  var R = root.HanoiRules;
  var W = 960, H = 540;
  var NEEDLE_X = [260, 480, 700];
  var PLATE_Y = 436;
  var NEEDLE_TOP = 128;
  var DISC_H = 4.3;
  var CALM_PACE = 5; // moves a second the eye is shown once real moves get too fast

  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(c1, c2, t) {
    return 'rgb(' + Math.round(lerp(c1[0], c2[0], t)) + ',' + Math.round(lerp(c1[1], c2[1], t)) + ',' + Math.round(lerp(c1[2], c2[2], t)) + ')';
  }
  function mixArr(c1, c2, t) { return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]; }
  function rgb(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }

  // Sky over one temple day: [at, top colour, horizon colour, light 0..1]
  var SKY = [
    [0.00, [24, 28, 62], [92, 70, 110], 0.15],   // night
    [0.18, [70, 72, 130], [246, 168, 120], 0.55], // dawn
    [0.30, [120, 170, 220], [250, 222, 180], 1],  // morning
    [0.55, [110, 160, 215], [252, 228, 190], 1],  // afternoon
    [0.70, [92, 86, 150], [250, 160, 100], 0.7],  // golden hour
    [0.82, [44, 40, 92], [176, 92, 110], 0.35],   // dusk
    [1.00, [24, 28, 62], [92, 70, 110], 0.15]
  ];
  var DAY_SECONDS = 420;

  function skyAt(t) {
    for (var i = 0; i < SKY.length - 1; i++) {
      var a = SKY[i], b = SKY[i + 1];
      if (t >= a[0] && t <= b[0]) {
        var f = (t - a[0]) / (b[0] - a[0]);
        f = f * f * (3 - 2 * f);
        return { top: mixArr(a[1], b[1], f), hor: mixArr(a[2], b[2], f), light: lerp(a[3], b[3], f) };
      }
    }
    return { top: SKY[0][1], hor: SKY[0][2], light: SKY[0][3] };
  }

  function seeded(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function ridge(seed, base, amp, step) {
    var pts = [];
    for (var x = -20; x <= W + 20; x += step) {
      var y = base - amp * (0.5 * Math.sin(x / 140 + seed) + 0.3 * Math.sin(x / 57 + seed * 2.3) + 0.2 * seeded(x + seed * 100));
      pts.push([x, y]);
    }
    return pts;
  }

  var RIDGES = [ridge(1.3, 250, 90, 20), ridge(4.1, 300, 60, 16), ridge(7.7, 350, 36, 12)];

  function ctz(n) { // trailing zero bits of a positive integer below 2^53
    var c = 0;
    while (n > 0 && n % 2 === 0) { n /= 2; c++; }
    return c;
  }

  function create(canvas) {
    var ctx = canvas.getContext('2d');
    var vis = 0, visBits = -1;
    var petals = [], hearts = [], sparks = [];
    var pilgrimX = W + 60;
    var hot = { cat: null, pilgrim: null };
    var dpr = 1;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, root.devicePixelRatio || 1);
      var want = Math.round(rect.width * dpr);
      if (want > 0 && canvas.width !== want) {
        canvas.width = want;
        canvas.height = Math.round(want * H / W);
      }
    }

    // ---------- tower state ----------

    // Needle of disc k given the real move count and the calm counter.
    function tower(state, rate) {
      var m = state.moves;
      // discs 1..c move more than about twice a second: show them at a calm pace
      var c = rate >= 1 ? Math.max(0, Math.min(44, Math.floor(Math.log2(rate * 2)))) : 0;
      if (state.finished) c = 0;
      var out = { needles: new Array(65), flying: 0, from: 0, to: 0, frac: 0 };
      if (state.finished) {
        for (var z = 1; z <= 64; z++) out.needles[z] = 2;
        return out;
      }
      if (c === 0) {
        var M = Math.floor(vis);
        for (var k = 1; k <= 64; k++) out.needles[k] = R.needleOf(k, M);
        var f = vis - M;
        if (f > 0.001 && M < m && M + 1 <= R.TOTAL_MOVES && M < 9e15) {
          var d = ctz(M + 1) + 1;
          out.flying = d; out.from = out.needles[d]; out.to = R.needleOf(d, M + 1); out.frac = f;
        }
        return out;
      }
      var span = Math.pow(2, c);
      var Hc = Math.floor(m / span) % 3;
      var L = Math.floor(vis) % span;
      for (var j = 1; j <= 64; j++) {
        if (j > c) { out.needles[j] = R.needleOf(j, m); continue; }
        out.needles[j] = needleLow(j, c, Hc, L);
      }
      if (L + 1 < span) {
        var dd = ctz(L + 1) + 1;
        out.flying = dd; out.from = out.needles[dd]; out.to = needleLow(dd, c, Hc, L + 1); out.frac = vis - Math.floor(vis);
      }
      return out;
    }

    function needleLow(k, c, Hmod3, L) {
      var times = Hmod3 * ((c - k) % 2 === 0 ? 1 : 2) + Math.floor((L + Math.pow(2, k - 1)) / Math.pow(2, k));
      var dir = ((64 - k) % 2 === 0) ? 2 : 1;
      return (dir * (times % 3)) % 3;
    }

    function stepVis(state, rate, dt) {
      var c = rate >= 1 ? Math.floor(Math.log2(rate * 2)) : 0;
      if (state.finished) c = 0;
      if (c <= 0) {
        var target = Math.min(Math.floor(state.moves), 9e15);
        if (visBits > 0 || target - vis > 40 || vis > target) vis = Math.max(0, target - 1);
        var speed = Math.max(4, (target - vis) * 3);
        vis = Math.min(target, vis + speed * dt);
      } else {
        if (visBits <= 0) vis = 0;
        vis += CALM_PACE * dt;
      }
      visBits = c;
    }

    // ---------- drawing ----------

    function drawSky(sky, now) {
      var g = ctx.createLinearGradient(0, 0, 0, 360);
      g.addColorStop(0, rgb(sky.top)); g.addColorStop(1, rgb(sky.hor));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var night = 1 - Math.min(1, sky.light / 0.5);
      if (night > 0.02) {
        for (var i = 0; i < 90; i++) {
          var tw = 0.6 + 0.4 * Math.sin(now / 700 + i * 3.1);
          ctx.fillStyle = 'rgba(255,250,230,' + (night * tw * (0.3 + seeded(i) * 0.7)).toFixed(3) + ')';
          ctx.fillRect(seeded(i + 0.5) * W, seeded(i + 0.9) * 240, 1.6, 1.6);
        }
      }
    }

    function drawSunMoon(dayT, sky) {
      // sun from dawn (0.18) to dusk (0.82); moon the rest of the time
      var sunT = (dayT - 0.15) / 0.7;
      if (sunT > 0 && sunT < 1) {
        var x = lerp(60, W - 60, sunT), y = 230 - Math.sin(sunT * Math.PI) * 170;
        var g = ctx.createRadialGradient(x, y, 4, x, y, 70);
        g.addColorStop(0, 'rgba(255,246,210,0.95)'); g.addColorStop(0.3, 'rgba(255,220,150,0.45)'); g.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 70, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff6da'; ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
      } else {
        var mt = dayT > 0.5 ? (dayT - 0.85) / 0.3 : (dayT + 0.15) / 0.3;
        var mx = lerp(80, W - 80, mt), my = 200 - Math.sin(mt * Math.PI) * 140;
        ctx.fillStyle = 'rgba(255,250,225,0.15)'; ctx.beginPath(); ctx.arc(mx, my, 34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f6f0d6'; ctx.beginPath(); ctx.arc(mx, my, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(sky.top); ctx.beginPath(); ctx.arc(mx + 6, my - 3, 12, 0, Math.PI * 2); ctx.fill();
      }
    }

    function drawRidges(sky, state) {
      var far = [[96, 110, 150], [70, 82, 120], [52, 62, 90]];
      RIDGES.forEach(function (pts, i) {
        var col = mixArr(far[i], sky.hor, 0.45 - i * 0.12);
        col = mixArr(col, [20, 22, 40], (1 - sky.light) * 0.55);
        ctx.fillStyle = rgb(col);
        ctx.beginPath(); ctx.moveTo(-20, H);
        pts.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
        ctx.lineTo(W + 20, H); ctx.closePath(); ctx.fill();
        if (i === 0) {
          // snow caps
          ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.4 * sky.light).toFixed(2) + ')';
          pts.forEach(function (p, j) { if (p[1] < 190 && j % 2 === 0) { ctx.beginPath(); ctx.moveTo(p[0] - 10, p[1] + 9); ctx.lineTo(p[0], p[1]); ctx.lineTo(p[0] + 10, p[1] + 9); ctx.fill(); } });
        }
        if (i === 1 && state.owned.river > 0) {
          ctx.strokeStyle = 'rgba(150,200,240,' + (0.35 + 0.35 * sky.light).toFixed(2) + ')';
          ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(30, 400);
          ctx.bezierCurveTo(160, 330, 300, 360, 380, 320); ctx.stroke();
        }
        if (i === 2 && state.owned.road > 0) {
          ctx.strokeStyle = 'rgba(230,205,160,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
          ctx.beginPath(); ctx.moveTo(W, 420); ctx.bezierCurveTo(880, 360, 820, 380, 780, 340); ctx.stroke(); ctx.setLineDash([]);
        }
      });
    }

    function emoji(ch, x, y, size, alpha) {
      ctx.save();
      if (alpha !== undefined) ctx.globalAlpha = alpha;
      ctx.font = size + 'px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(ch, x, y);
      ctx.restore();
    }

    function drawFarHelpers(state, now, sky) {
      if (state.built.pagoda) emoji('🗼', 860, 250, 54, 0.85);
      if (state.owned.mountain > 0) emoji('⛰️', 120, 200, 40, 0.9), emoji('🏯', 118, 178, 22);
      if (state.owned.monastery > 0) emoji('🏯', 820, 318, 34);
      if (state.owned.cloud > 0) {
        var cx = 640 + Math.sin(now / 9000) * 30;
        emoji('☁️', cx, 70, 46, 0.95); emoji('🛕', cx, 58, 20);
      }
      if (state.owned.hands > 0) {
        var a = 0.12 + 0.05 * Math.sin(now / 2000);
        var g = ctx.createRadialGradient(480, 120, 10, 480, 120, 160);
        g.addColorStop(0, 'rgba(255,230,160,' + a + ')'); g.addColorStop(1, 'rgba(255,230,160,0)');
        ctx.fillStyle = g; ctx.fillRect(320, 0, 320, 280);
        emoji('🙏', 480, 90, 64, 0.35);
      }
      if (state.owned.star > 0) {
        var n = Math.min(30, 6 + state.owned.star);
        for (var i = 0; i < n; i++) {
          var tw = 0.5 + 0.5 * Math.sin(now / 400 + i * 2.2);
          ctx.fillStyle = 'rgba(255,240,170,' + (tw * (0.5 + 0.5 * (1 - sky.light))).toFixed(2) + ')';
          var x = seeded(i + 40) * W, y = 20 + seeded(i + 80) * 150;
          ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 1.5, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 1.5, y); ctx.fill();
          ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x, y + 1.5); ctx.lineTo(x + 5, y); ctx.lineTo(x, y - 1.5); ctx.fill();
        }
      }
    }

    function drawHall(sky, state) {
      var dark = (1 - sky.light) * 0.5;
      // the hall behind the plate
      ctx.fillStyle = mix([150, 52, 40], [40, 20, 30], dark);
      ctx.fillRect(150, 230, 660, 210);
      ctx.fillStyle = mix([120, 40, 34], [30, 14, 24], dark);
      for (var i = 0; i < 7; i++) ctx.fillRect(160 + i * 105, 236, 14, 204);
      // roof with upturned eaves
      ctx.fillStyle = mix([58, 52, 62], [20, 18, 30], dark);
      ctx.beginPath();
      ctx.moveTo(100, 236); ctx.quadraticCurveTo(140, 226, 190, 196); ctx.lineTo(770, 196);
      ctx.quadraticCurveTo(820, 226, 860, 236); ctx.lineTo(860, 242); ctx.lineTo(100, 242); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(220, 196); ctx.quadraticCurveTo(250, 180, 290, 158); ctx.lineTo(670, 158);
      ctx.quadraticCurveTo(710, 180, 740, 196); ctx.closePath(); ctx.fill();
      // warm light from inside
      var g = ctx.createLinearGradient(0, 250, 0, 440);
      g.addColorStop(0, 'rgba(255,190,110,' + (0.08 + 0.25 * (1 - sky.light)).toFixed(2) + ')');
      g.addColorStop(1, 'rgba(255,170,90,0)');
      ctx.fillStyle = g; ctx.fillRect(150, 242, 660, 200);
      if (state.built.gate) {
        ctx.strokeStyle = mix([235, 225, 210], [120, 115, 120], dark); ctx.lineWidth = 12;
        ctx.beginPath(); ctx.arc(60, 380, 52, 0, Math.PI * 2); ctx.stroke();
      }
    }

    function drawLanternsAndFlags(state, now, sky) {
      if (state.built.flags) {
        var cols = ['#4f7cc9', '#f1f1ea', '#d0473b', '#3f9a5a', '#e9c440'];
        ctx.strokeStyle = 'rgba(60,40,30,0.6)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, 40); ctx.quadraticCurveTo(240, 110, 470, 60); ctx.stroke();
        for (var i = 0; i < 16; i++) {
          var t = i / 16, x = lerp(10, 460, t), y = 40 + (1 - Math.pow(2 * t - 1, 2)) * 40 + Math.sin(now / 600 + i) * 1.5;
          ctx.fillStyle = cols[i % 5]; ctx.fillRect(x, y, 16, 18 + Math.sin(now / 400 + i) * 2);
        }
      }
      if (state.built.lanterns) {
        ctx.strokeStyle = 'rgba(40,30,30,0.7)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(500, 60); ctx.quadraticCurveTo(730, 120, W, 52); ctx.stroke();
        var glow = 0.25 + 0.6 * (1 - sky.light);
        for (var j = 0; j < 8; j++) {
          var tt = (j + 0.5) / 8, lx = lerp(510, W - 10, tt), ly = 60 + (1 - Math.pow(2 * tt - 1, 2)) * 34 + 12;
          var sway = Math.sin(now / 900 + j) * 2;
          var g = ctx.createRadialGradient(lx + sway, ly, 2, lx + sway, ly, 30);
          g.addColorStop(0, 'rgba(255,170,80,' + glow.toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,140,60,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx + sway, ly, 30, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#d8402c'; ctx.beginPath(); ctx.ellipse(lx + sway, ly, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#2a1a14'; ctx.fillRect(lx + sway - 4, ly - 12, 8, 3); ctx.fillRect(lx + sway - 4, ly + 9, 8, 3);
        }
      }
    }

    function drawPlateAndNeedles() {
      // brass plate
      var g = ctx.createLinearGradient(0, PLATE_Y, 0, PLATE_Y + 16);
      g.addColorStop(0, '#d9a94e'); g.addColorStop(1, '#7c5520');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(480, PLATE_Y + 6, 330, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,190,0.35)';
      ctx.beginPath(); ctx.ellipse(480, PLATE_Y + 2, 320, 9, 0, Math.PI, Math.PI * 2); ctx.fill();
      // diamond needles
      NEEDLE_X.forEach(function (x) {
        var ng = ctx.createLinearGradient(x - 3, 0, x + 3, 0);
        ng.addColorStop(0, 'rgba(190,225,255,0.85)'); ng.addColorStop(0.5, 'rgba(255,255,255,0.98)'); ng.addColorStop(1, 'rgba(150,200,240,0.85)');
        ctx.fillStyle = ng;
        ctx.beginPath(); ctx.moveTo(x - 3, PLATE_Y + 2); ctx.lineTo(x - 2, NEEDLE_TOP + 6); ctx.lineTo(x, NEEDLE_TOP); ctx.lineTo(x + 2, NEEDLE_TOP + 6); ctx.lineTo(x + 3, PLATE_Y + 2); ctx.fill();
      });
    }

    function discWidth(k) { return 20 + (k - 1) * (200 - 20) / 63; }

    function drawDisc(k, cx, y, newest, now) {
      var w = discWidth(k);
      var shade = 0.85 + 0.15 * Math.sin(k * 1.7);
      var g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
      g.addColorStop(0, rgb([150 * shade, 100 * shade, 24]));
      g.addColorStop(0.35, rgb([255, 222 * shade, 120]));
      g.addColorStop(0.6, rgb([236 * shade, 176 * shade, 50]));
      g.addColorStop(1, rgb([128 * shade, 82 * shade, 18]));
      if (k === newest) {
        ctx.save();
        ctx.shadowColor = 'rgba(255,230,140,' + (0.6 + 0.4 * Math.sin(now / 250)).toFixed(2) + ')';
        ctx.shadowBlur = 16;
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(cx - w / 2, y - DISC_H, w, DISC_H - 0.4, 2);
      else ctx.rect(cx - w / 2, y - DISC_H, w, DISC_H - 0.4);
      ctx.fill();
      if (k === newest) ctx.restore();
    }

    function drawTower(tw, state, now) {
      var stacks = [[], [], []];
      for (var k = 64; k >= 1; k--) {
        if (k === tw.flying) continue;
        stacks[tw.needles[k]].push(k);
      }
      var newest = state.finished ? 0 : state.disc;
      stacks.forEach(function (st, n) {
        st.forEach(function (k, i) { drawDisc(k, NEEDLE_X[n], PLATE_Y - i * DISC_H, newest, now); });
      });
      if (tw.flying) {
        var d = tw.flying, f = tw.frac;
        var y0 = PLATE_Y - stacks[tw.from].length * DISC_H;
        var y1 = PLATE_Y - stacks[tw.to].length * DISC_H;
        var top = NEEDLE_TOP - 14;
        var x0 = NEEDLE_X[tw.from], x1 = NEEDLE_X[tw.to], x, y;
        // lift, carry, lower: a third of the time each
        if (f < 0.33) { var a = ease(f / 0.33); x = x0; y = lerp(y0, top, a); }
        else if (f < 0.66) { var b = ease((f - 0.33) / 0.33); x = lerp(x0, x1, b); y = top - Math.sin(b * Math.PI) * 10; }
        else { var c = ease((f - 0.66) / 0.34); x = x1; y = lerp(top, y1, c); }
        drawDisc(d, x, y, newest, now);
      }
    }

    function ease(t) { return t * t * (3 - 2 * t); }

    function drawGround(sky) {
      var dark = (1 - sky.light) * 0.55;
      var g = ctx.createLinearGradient(0, 440, 0, H);
      g.addColorStop(0, mix([190, 178, 160], [60, 56, 70], dark));
      g.addColorStop(1, mix([150, 136, 120], [40, 36, 50], dark));
      ctx.fillStyle = g; ctx.fillRect(0, 446, W, H - 446);
      ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.lineWidth = 1;
      for (var y = 462; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      for (var r = 0; r < 5; r++) {
        for (var x = (r % 2) * 30; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 446 + r * 20); ctx.lineTo(x, 466 + r * 20); ctx.stroke(); }
      }
      // steps up to the plate
      ctx.fillStyle = mix([170, 160, 148], [55, 52, 64], dark);
      ctx.fillRect(130, 440, 700, 8);
    }

    function drawGrounds(state, now, sky) {
      var b = state.built;
      if (b.orchard) {
        [[34, 300], [920, 306]].forEach(function (p) {
          ctx.fillStyle = '#5a3a2a'; ctx.fillRect(p[0] - 4, p[1], 8, 150);
          for (var i = 0; i < 9; i++) {
            ctx.fillStyle = i % 2 ? 'rgba(248,190,210,0.95)' : 'rgba(240,160,190,0.95)';
            ctx.beginPath(); ctx.arc(p[0] + Math.cos(i * 0.9) * 32, p[1] - 10 + Math.sin(i * 1.3) * 22, 22, 0, Math.PI * 2); ctx.fill();
          }
        });
      }
      if (b.teahouse) emoji('🍵', 70, 470, 30), emoji('🫖', 100, 476, 22);
      if (b.koi) {
        ctx.fillStyle = 'rgba(70,130,160,0.85)'; ctx.beginPath(); ctx.ellipse(200, 506, 70, 20, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(200,190,170,0.9)'; ctx.lineWidth = 4; ctx.stroke();
        for (var f = 0; f < 3; f++) {
          var a = now / 2400 + f * 2.1;
          ctx.fillStyle = f === 1 ? '#f4f0e6' : '#f07a2a';
          ctx.beginPath(); ctx.ellipse(200 + Math.cos(a) * 44, 506 + Math.sin(a) * 10, 7, 3, a + Math.PI / 2, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (b.garden) {
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
        for (var r = 0; r < 4; r++) { ctx.beginPath(); ctx.ellipse(760, 510, 40 + r * 10, 10 + r * 4, 0, 0, Math.PI * 2); ctx.stroke(); }
        emoji('🪨', 760, 504, 24);
      }
      if (b.bell) {
        ctx.fillStyle = '#4a2c20'; ctx.fillRect(880, 360, 8, 90); ctx.fillRect(940, 360, 8, 90); ctx.fillRect(872, 356, 84, 8);
        var sw = Math.sin(now / 1300) * 0.04;
        ctx.save(); ctx.translate(914, 366); ctx.rotate(sw);
        ctx.fillStyle = '#8a6a2c'; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-18, 30, -24, 44); ctx.lineTo(24, 44); ctx.quadraticCurveTo(18, 30, 14, 0); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      if (b.spring) {
        ctx.fillStyle = 'rgba(160,200,210,0.85)'; ctx.beginPath(); ctx.ellipse(830, 518, 46, 12, 0, 0, Math.PI * 2); ctx.fill();
        for (var s = 0; s < 3; s++) {
          var t = (now / 3000 + s / 3) % 1;
          ctx.fillStyle = 'rgba(255,255,255,' + (0.35 * (1 - t)).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(812 + s * 18 + Math.sin(t * 6) * 4, 506 - t * 50, 6 + t * 8, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (b.library) emoji('📚', 620, 472, 24);
    }

    // Figures for each kind of nearby helper, gently bobbing.
    var SPOTS = {
      novice: [[300, 480], [330, 500], [360, 486], [280, 515]],
      monk: [[420, 484], [450, 506], [520, 490], [550, 512]],
      elder: [[600, 500], [640, 486], [580, 520]],
      elephant: [[700, 492], [740, 470]],
      choir: [[380, 520], [470, 526], [560, 528], [650, 524]]
    };

    function drawHelpers(state, now) {
      Object.keys(SPOTS).forEach(function (id, n) {
        var count = state.owned[id];
        if (!count) return;
        var h = R.findHelper(id);
        var spots = SPOTS[id];
        var show = Math.min(spots.length, Math.ceil(Math.log2(count + 1)));
        for (var i = 0; i < show; i++) {
          var bob = Math.sin(now / 500 + i * 1.7 + n) * 2;
          emoji(h.icon, spots[i][0], spots[i][1] + bob, id === 'elephant' ? 34 : 24);
        }
      });
    }

    function drawCat(state, now) {
      if (!state.owned.novice) { hot.cat = null; return; }
      var x, y, size = 26;
      if (R.catActive(state)) {
        x = 480 + Math.sin(now / 1500) * 120; y = 470;
        if (Math.random() < 0.05) hearts.push({ x: x, y: y - 16, t: 0 });
      } else if (state.built.spring) { x = 816; y = 506; }
      else { x = 120; y = 448; }
      emoji('🐈', x, y, size);
      if (R.catReady(state)) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath(); ctx.arc(x + 18, y - 26, 13, 0, Math.PI * 2); ctx.fill();
        emoji('🤍', x + 18, y - 26, 13);
      } else if (!R.catActive(state)) {
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = 'italic 13px Georgia, serif'; ctx.textAlign = 'left';
        ctx.fillText('z', x + 12, y - 14 - (now / 300 % 6)); ctx.fillText('z', x + 20, y - 24 - (now / 400 % 6));
      }
      hot.cat = { x: x, y: y, r: 30 };
    }

    function drawPilgrim(state, now, dt) {
      var here = R.pilgrimHere(state);
      var targetX = here ? 912 : W + 60;
      pilgrimX += Math.max(-60 * dt, Math.min(60 * dt, targetX - pilgrimX)) * (here ? 1 : 3);
      if (pilgrimX > W + 40) { hot.pilgrim = null; return; }
      var bob = Math.abs(Math.sin(now / 220)) * (Math.abs(pilgrimX - targetX) > 2 ? 3 : 0);
      emoji('🚶', pilgrimX, 488 - bob, 30);
      var g = ctx.createRadialGradient(pilgrimX - 16, 478, 1, pilgrimX - 16, 478, 22);
      g.addColorStop(0, 'rgba(255,200,110,0.8)'); g.addColorStop(1, 'rgba(255,180,90,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pilgrimX - 16, 478, 22, 0, Math.PI * 2); ctx.fill();
      emoji('🏮', pilgrimX - 16, 478, 14);
      if (here) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath(); ctx.arc(pilgrimX + 4, 452, 13, 0, Math.PI * 2); ctx.fill();
        emoji('🎁', pilgrimX + 4, 452, 14);
      }
      hot.pilgrim = here ? { x: pilgrimX, y: 482, r: 34 } : null;
    }

    function drawParticles(state, sky, dt) {
      var wantPetals = state.built.orchard ? 26 : 8;
      while (petals.length < wantPetals) petals.push({ x: Math.random() * W, y: -10 - Math.random() * H, s: 0.5 + Math.random(), p: Math.random() * 6 });
      var night = 1 - sky.light;
      petals.forEach(function (p, i) {
        p.y += (14 + 10 * p.s) * dt; p.x += Math.sin(p.y / 40 + p.p) * 12 * dt + 6 * dt;
        if (p.y > H || p.x > W + 10) { p.y = -10; p.x = Math.random() * W; }
        if (i < wantPetals) {
          ctx.fillStyle = state.built.orchard ? 'rgba(250,200,215,0.85)' : 'rgba(255,240,200,' + (0.25 + 0.5 * night).toFixed(2) + ')';
          ctx.beginPath(); ctx.ellipse(p.x, p.y, 3 * p.s, 1.8 * p.s, p.y / 30, 0, Math.PI * 2); ctx.fill();
        }
      });
      hearts = hearts.filter(function (h) { h.t += dt; return h.t < 1.6; });
      hearts.forEach(function (h) { emoji('💛', h.x + Math.sin(h.t * 5) * 6, h.y - h.t * 40, 12, 1 - h.t / 1.6); });
      sparks = sparks.filter(function (s) { s.t += dt; return s.t < s.life; });
      sparks.forEach(function (s) {
        var a = 1 - s.t / s.life;
        ctx.fillStyle = 'rgba(255,225,130,' + a.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(s.x + s.vx * s.t, s.y + s.vy * s.t + 40 * s.t * s.t, 2.2, 0, Math.PI * 2); ctx.fill();
      });
    }

    function celebrate() {
      for (var i = 0; i < 40; i++) {
        var a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 110;
        sparks.push({ x: NEEDLE_X[1], y: 300, vx: Math.cos(a) * v * 2, vy: Math.sin(a) * v - 60, t: 0, life: 1 + Math.random() });
      }
    }

    function draw(state, now, dt) {
      resize();
      var rate = R.movesPerSecond(state);
      stepVis(state, rate, dt);
      var tw = tower(state, rate);
      var dayT = ((now / 1000) / DAY_SECONDS + 0.62) % 1; // start in the golden afternoon
      var sky = skyAt(dayT);

      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      drawSky(sky, now);
      drawSunMoon(dayT, sky);
      drawFarHelpers(state, now, sky);
      drawRidges(sky, state);
      drawHall(sky, state);
      drawLanternsAndFlags(state, now, sky);
      drawGround(sky);
      drawGrounds(state, now, sky);
      drawPlateAndNeedles();
      drawTower(tw, state, now);
      drawHelpers(state, now);
      drawCat(state, now);
      drawPilgrim(state, now, dt);
      drawParticles(state, sky, dt);
      // a warm vignette
      var v = ctx.createRadialGradient(480, 300, 200, 480, 300, 620);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,10,0.35)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    }

    // Returns 'cat', 'pilgrim' or null for a click at page coordinates.
    function hit(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var x = (clientX - rect.left) * W / rect.width, y = (clientY - rect.top) * H / rect.height;
      if (hot.pilgrim && Math.hypot(x - hot.pilgrim.x, y - hot.pilgrim.y) < hot.pilgrim.r) return 'pilgrim';
      if (hot.cat && Math.hypot(x - hot.cat.x, y - hot.cat.y) < hot.cat.r) return 'cat';
      return null;
    }

    function bubbleAnchor(what) {
      var p = what === 'cat' ? hot.cat : hot.pilgrim;
      if (!p) return null;
      return { x: p.x / W, y: p.y / H };
    }

    return { draw: draw, hit: hit, celebrate: celebrate, bubbleAnchor: bubbleAnchor };
  }

  root.HanoiScene = { create: create };
})(this);
