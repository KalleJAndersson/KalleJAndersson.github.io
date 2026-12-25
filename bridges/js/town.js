/*
 * The Lamplighter of Königsberg: the town you come home to.
 *
 * Königsberg's seven bridges light up as you finish walks, and the things
 * you buy appear around the river. Strollers walk the quays; more of them
 * the nicer the town is. The cat naps on a bridge and can be petted.
 */
(function (root) {
  'use strict';

  var R = root.BridgesRules;
  var D = root.BridgesData;

  var HUB = {
    id: 'hub', name: 'Königsberg',
    nodes: [
      { id: 'n', kind: 'bank', side: 'top', name: 'Altstadt' },
      { id: 'k', x: 38, y: 70, r: 14, name: 'Kneiphof', church: true },
      { id: 'l', x: 80, y: 70, r: 10, name: 'Lomse' },
      { id: 's', kind: 'bank', side: 'bottom', name: 'Vorstadt' }
    ],
    // in the order they light up
    edges: [['n', 'k'], ['k', 's'], ['k', 'l'], ['n', 'l'], ['n', 'k'], ['l', 's'], ['k', 's']]
  };
  var BRIDGE_NAMES = ['Krämer Bridge', 'Green Bridge', 'Honey Bridge', 'Wooden Bridge', 'Smiths\' Bridge', 'High Bridge', 'Kötteln Bridge'];

  // Where each thing stands, in map units.
  var SPOTS = {
    pretzels: { x: 14, y: 16 }, chestnuts: { x: 66, y: 16.5 }, snowman: { x: 29, y: 79 },
    skating: { x: 80, y: 98 }, cafe: { x: 18, y: 124 }, stalls: { x: 52, y: 124.5 },
    carols: { x: 47, y: 79 }, tree: { x: 80, y: 66 }, bells: { x: 38, y: 58 },
    gingerbread: { x: 86, y: 124 }, walk: null, icelanterns: null, boats: null, fireworks: null, cat: null
  };

  function create(board) {
    var lay = null;
    var walkers = [];
    var boats = [];
    var fireworks = [];
    var fwNext = 0;
    var catKey = null, catSpot = null;
    var getState = null;

    function litCount(s) {
      var total = 26; // the towns before The Harbour light all seven bridges
      return Math.min(7, Math.floor(7 * R.solvedCount(s) / total + (R.solvedCount(s) > 0 ? 0.99 : 0)));
    }

    function attach(stateFn) {
      getState = stateFn;
      board.setView({
        level: HUB,
        frame: [10, 130],
        state: function (it) { return it.i < litCount(getState()) ? 'lit' : 'dark'; },
        walker: null,
        extra: extra
      });
      lay = board.layoutOf();
    }

    function strollerTarget(s) {
      var rate = R.ratePerMinute(s, D);
      return Math.min(14, Math.round(1 + Math.log(1 + rate) * 2.4));
    }

    function extra(ctx, h) {
      var s = getState();
      var X = h.X, Y = h.Y, U = h.U, t = h.t, dt = h.dt;
      // quay lanterns
      if (s.decor.icelanterns) {
        for (var x = 6; x < 100; x += 11) {
          glow(ctx, h, x, 21.5, 3.2, 0.35);
          glow(ctx, h, x + 5, 118.5, 3.2, 0.35);
          ctx.fillStyle = 'rgba(210,235,255,0.9)';
          ctx.fillRect(X(x - 0.6), Y(20.6), U(1.2), U(1.2));
          ctx.fillRect(X(x + 4.4), Y(118), U(1.2), U(1.2));
        }
      }
      // skating patch
      if (s.decor.skating) {
        ctx.fillStyle = 'rgba(210,230,245,0.55)';
        ctx.beginPath(); ctx.ellipse(X(80), Y(99), U(13), U(7), 0, 0, Math.PI * 2); ctx.fill();
        for (var k = 0; k < 3; k++) {
          var a = t * 0.6 + k * 2.1;
          emoji(ctx, h, '⛸️', 80 + Math.cos(a) * 9, 99 + Math.sin(a) * 4.2, 3.2);
        }
      }
      // lantern boats
      if (s.decor.boats) {
        if (boats.length < 3) boats.push({ x: -5 - Math.random() * 40, y: 30 + Math.random() * 10 + boats.length * 30, v: 1.2 + Math.random() });
        boats.forEach(function (b) {
          b.x += b.v * dt; if (b.x > 108) { b.x = -8; }
          ctx.fillStyle = '#5b3d28';
          ctx.beginPath(); ctx.ellipse(X(b.x), Y(b.y), U(2.2), U(0.8), 0, 0, Math.PI * 2); ctx.fill();
          glow(ctx, h, b.x, b.y - 1, 4, 0.55);
          ctx.fillStyle = '#ffe7a8'; ctx.fillRect(X(b.x - 0.3), Y(b.y - 1.8), U(0.6), U(1));
        });
      }
      // things on land
      D.DECOR.forEach(function (d) {
        var p = SPOTS[d.id];
        if (!p || !s.decor[d.id] || d.id === 'skating') return;
        glow(ctx, h, p.x, p.y - 1.5, 6, 0.3);
        var bob = d.id === 'carols' ? Math.sin(t * 3) * 0.3 : 0;
        emoji(ctx, h, d.icon, p.x, p.y - 2 + bob, d.id === 'tree' ? 7 : 4.4);
      });
      if (s.decor.bells) {
        var ring = (t % 6) / 6;
        ctx.strokeStyle = 'rgba(255,230,170,' + (0.4 * (1 - ring)).toFixed(3) + ')';
        ctx.lineWidth = U(0.4);
        ctx.beginPath(); ctx.arc(X(38), Y(60), U(4 + ring * 14), 0, Math.PI * 2); ctx.stroke();
      }
      // strollers
      var want = strollerTarget(s);
      while (walkers.length < want) walkers.push(newWalker());
      if (walkers.length > want) walkers.length = want;
      walkers.forEach(function (w) {
        w.x += w.v * dt;
        if (w.x < -4 || w.x > 104) { w.v = -w.v; }
        drawPerson(ctx, h, w.x, w.y, w.c, t + w.ph);
      });
      // the philosopher, on time as always
      if (s.decor.walk) {
        var px = 10 + ((t * 2.2) % 80);
        drawPerson(ctx, h, px, 123, '#222', t, true);
      }
      // the cat
      if (s.decor.cat) {
        var catAt = catPlace(s);
        if (R.catHere(s)) {
          emoji(ctx, h, '🐈', catAt.x, catAt.y - 1.5, 4.2);
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.font = 'italic ' + Math.max(9, U(2.2)) + 'px Georgia, serif';
          ctx.fillText('z', X(catAt.x + 2.5 + Math.sin(t) * 0.5), Y(catAt.y - 5 - (t % 2)));
        }
      }
      // fireworks over the river
      if (s.decor.fireworks) {
        if (t > fwNext) {
          fwNext = t + 1.6 + Math.random() * 2.5;
          var fx = 15 + Math.random() * 70, fy = 28 + Math.random() * 20, col = ['255,210,120', '255,150,150', '170,220,255', '200,255,190'][Math.floor(Math.random() * 4)];
          for (var i = 0; i < 26; i++) {
            var ang = i / 26 * Math.PI * 2, v = 6 + Math.random() * 3;
            fireworks.push({ x: fx, y: fy, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: 1.3, c: col });
          }
        }
        fireworks = fireworks.filter(function (f) { return f.life > 0; });
        fireworks.forEach(function (f) {
          f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 3 * dt; f.vx *= 0.98;
          ctx.fillStyle = 'rgba(' + f.c + ',' + Math.max(0, f.life / 1.3).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(X(f.x), Y(f.y), U(0.45), 0, Math.PI * 2); ctx.fill();
        });
      }
    }

    function catPlace(s) {
      var lit = Math.max(1, litCount(s));
      var idx = (s.catPets || 0) % lit;
      var it = lay.items[idx];
      return { x: it.mid.x + 2.5, y: it.mid.y };
    }

    function newWalker() {
      var top = Math.random() < 0.5;
      return {
        x: Math.random() * 100, y: top ? 16.5 + Math.random() * 1.5 : 122.5 + Math.random() * 1.5,
        v: (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 2), ph: Math.random() * 10,
        c: ['#7a3b3b', '#3b5a7a', '#5a7a3b', '#7a6a3b', '#5a3b7a'][Math.floor(Math.random() * 5)]
      };
    }

    function drawPerson(ctx, h, x, y, color, t, hat) {
      var X = h.X, Y = h.Y, U = h.U;
      var bob = Math.abs(Math.sin(t * 6)) * 0.25;
      ctx.fillStyle = color;
      ctx.fillRect(X(x - 0.6), Y(y - 2.6 - bob), U(1.2), U(2.4));
      ctx.fillStyle = '#f0c9a0';
      ctx.beginPath(); ctx.arc(X(x), Y(y - 3.2 - bob), U(0.55), 0, Math.PI * 2); ctx.fill();
      if (hat) { ctx.fillStyle = '#111'; ctx.fillRect(X(x - 0.5), Y(y - 4.8 - bob), U(1), U(1.2)); ctx.fillRect(X(x - 0.8), Y(y - 3.75 - bob), U(1.6), U(0.25)); }
    }

    function glow(ctx, h, x, y, r, a) {
      var g = ctx.createRadialGradient(h.X(x), h.Y(y), 0, h.X(x), h.Y(y), h.U(r));
      g.addColorStop(0, 'rgba(255,210,130,' + a + ')'); g.addColorStop(1, 'rgba(255,210,130,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.X(x), h.Y(y), h.U(r), 0, Math.PI * 2); ctx.fill();
    }

    function emoji(ctx, h, ch, x, y, size) {
      ctx.font = Math.max(10, h.U(size)) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(ch, h.X(x), h.Y(y));
    }

    // Was the tap on the sleeping cat?
    function tapCat(hit, s) {
      if (!s.decor.cat || !R.catHere(s) || !hit) return false;
      var c = catPlace(s);
      var dx = hit.x - c.x, dy = hit.y - (c.y - 1.5);
      return dx * dx + dy * dy < 49;
    }

    function caption(s) {
      var n = litCount(s);
      if (n === 0) return 'Seven bridges, all dark. Time to light the first one.';
      if (n < 7) return n + ' of Königsberg\'s seven bridges glow tonight. Next: the ' + BRIDGE_NAMES[n] + '.';
      return 'All seven bridges of Königsberg are lit.';
    }

    return { attach: attach, tapCat: tapCat, caption: caption, litCount: litCount };
  }

  root.BridgesTown = { create: create, HUB: HUB };
})(this);
