/* Loot & Behold: screens, taps, the fight and everything that flies. Rules in rules.js, pictures in things.js, folk.js and draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, LEVELS = window.LEVELS;
  var $ = function (id) { return document.getElementById(id); };
  var NAMES = { slime: 'Sir Slime', bat: 'Battina', shroom: 'Old Sporey', goblin: 'Nick the Goblin', troll: 'Bridge Troll', bones: 'Rattles', spider: 'Aunt Webbie', armour: 'The Empty Knight', yeti: 'Big Snowy', golem: 'Ice Golem', imp: 'Hot Pepper', mimic: 'Not a Chest', dragon: 'The Dragon' };
  var BOSS = ['troll', 'armour', 'golem', 'imp', 'dragon'];
  var st = K.stage($('stage')), P = {}, g = null, round = null, held = false, dirty = true, zone = 4;
  var secs = 0, view = [], order = [], state = [], pops = [], queue = [], shots = [], puffs = [], words = [], specks = [], born = 0, idle = 0, ended = 0, shake = 0, now = null, hero = null, foe = null, qt = 0;

  K.sounds({
    pick: [['triangle', 420, 640, 0.07, 0.18], ['square', 1500, 1900, 0.03, 0.025, 0.03]], no: [['triangle', 190, 150, 0.1, 0.18]], match: [['triangle', 523, 523, 0.09, 0.18], ['triangle', 659, 659, 0.09, 0.18, 0.06], ['triangle', 988, 988, 0.18, 0.18, 0.12]],
    blade: [['sawtooth', 2600, 700, 0.12, 0.05], ['square', 1900, 1500, 0.16, 0.04, 0.09]], thud: [['sine', 170, 55, 0.22, 0.34], ['square', 240, 90, 0.09, 0.08]], fire: [['sawtooth', 160, 420, 0.35, 0.09], ['sawtooth', 900, 200, 0.3, 0.04, 0.05]], ice: [['sine', 1800, 2600, 0.25, 0.1], ['triangle', 1200, 2100, 0.3, 0.07, 0.06]], boom: [['sawtooth', 130, 34, 0.55, 0.26], ['square', 90, 30, 0.45, 0.14, 0.03]],
    shield: [['triangle', 440, 660, 0.12, 0.18], ['sine', 1320, 1320, 0.3, 0.08, 0.07]], block: [['square', 1100, 700, 0.12, 0.09], ['triangle', 1760, 1500, 0.35, 0.1]], heal: [['sine', 523, 784, 0.18, 0.18], ['sine', 784, 1175, 0.25, 0.14, 0.13]], roar: [['sawtooth', 150, 70, 0.32, 0.17], ['square', 110, 60, 0.3, 0.07]], ouch: [['square', 330, 130, 0.22, 0.12], ['sine', 150, 60, 0.3, 0.3]],
    steal: [['sine', 900, 300, 0.25, 0.16]], lock: [['sine', 300, 1300, 0.25, 0.1], ['sine', 1300, 1500, 0.1, 0.08, 0.22]], mix: [['sine', 300, 700, 0.2, 0.13], ['sine', 700, 300, 0.25, 0.13, 0.2]], down: [['square', 600, 90, 0.5, 0.09], ['triangle', 784, 784, 0.1, 0.2, 0.25], ['triangle', 1047, 1047, 0.28, 0.2, 0.35]], meet: [['sine', 110, 90, 0.3, 0.3], ['sine', 110, 80, 0.35, 0.3, 0.3]],
    win: [['triangle', 523, 523, 0.12, 0.2, 0.3], ['triangle', 523, 523, 0.08, 0.2, 0.44], ['triangle', 784, 784, 0.2, 0.2, 0.54], ['triangle', 698, 698, 0.12, 0.2, 0.74], ['triangle', 1047, 1047, 0.6, 0.22, 0.88]], lose: [['triangle', 330, 311, 0.25, 0.18], ['triangle', 262, 196, 0.6, 0.18, 0.24]]
  });

  function pictures(w, h, draw) { var cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; cv.style.width = w + 'px'; var c = cv.getContext('2d'); c.scale(2, 2); draw(c); return cv; }
  function row(list) { return pictures(list.length * 64, 76, function (c) { list.forEach(function (q, i) { if (typeof q === 'string') { c.fillStyle = '#e8364a'; c.font = '900 34px system-ui'; c.textAlign = 'center'; c.fillText(q, 32 + i * 64, 49); } else A.put(c, q, 32 + i * 64, 38); }); }); }
  var TWISTS = {
    1: function () { return { pic: row([D.thing(0, 54), D.thing(0, 54), D.thing(0, 54), '›', D.foe('slime', 2, 46)]), text: 'Three swords make one mighty blow. Clear the way!' }; },
    2: function () { return { pic: row([D.move('hit', '', 60), '›', D.thing(6, 56)]), text: 'The bubble shows what the monster does next, and after how many picks. A shield takes the hit.' }; },
    4: function () { return { pic: row([D.move('steal', '', 60)]), text: 'Sticky fingers! It snatches the last thing off your belt.' }; },
    6: function () { return { pic: row([D.foe('troll', 1, 66), D.thing(3, 54), '×2']), text: 'Every monster hates something. It hurts twice as much.' }; },
    12: function () { return { pic: row([D.thing(2, 56), '›', D.foe('armour', 2, 62)]), text: 'Armour softens every blow until a hammer cracks it.' }; }
  };
  var kit = window.LevelKit.create({
    levels: 30, extra: 6, gate: 63, word: 'Quest', zones: ['The Whispering Wood', 'The Old Crypt', 'The Frozen Cave', 'The Fire Pits', 'The Dragon’s Hoard'], dailyLabel: 'Quest of the day', hud: '<span id="hearts"></span>',
    twist: function (n) { return TWISTS[n] && TWISTS[n](); },
    badges: [
      { id: 'first', icon: '⚔️', name: 'Your first monster', test: function (r) { return r.won; } },
      { id: 'combo', icon: '⚡', name: 'Three matches in quick succession', test: function (r) { return r.combo >= 3; } },
      { id: 'big', icon: '💥', name: 'One blow of 30 or more', test: function (r) { return r.big >= 30; } },
      { id: 'block', icon: '🛡️', name: 'Three hits blocked on one quest', test: function (r) { return r.blocked >= 3; } },
      { id: 'close', icon: '😅', name: 'Won on the last heart', test: function (r) { return r.won && r.hearts === 1; } },
      { id: 'dragon', icon: '🐉', name: 'The dragon is beaten', test: function (r, k) { return k.starsOf(30) > 0; } },
      { id: 'all', icon: '👑', name: 'Every quest done', test: function (r, k) { return k.won() >= 30; } },
      { id: 'daily', icon: '📅', name: 'Five quests of the day', test: function (r, k) { return k.save.dailies >= 5; } }
    ],
    home: function () { g = null; dirty = true; puffs = []; words = []; specks = []; zone = !kit || !kit.total() ? 4 : Math.min(4, Math.floor((Math.min(30, kit.next()) - 1) / 6)); },
    start: function (r, wait) {
      round = r; held = wait; var x = r.extra ? r.n - 30 : 0, l = r.daily ? [r.seed, 1.25] : LEVELS[r.n - 1];
      g = R.create({ n: r.n, extra: x, daily: !!r.daily, seed: l[0], hard: l[1] }); zone = g.plan.zone;
      secs = 0; pops = []; queue = []; shots = []; puffs = []; words = []; specks = []; born = idle = ended = shake = qt = 0; view = []; dirty = true;
      now = { hearts: 3, shield: 0, hp: g.foe.hp, hpv: g.foe.hp }; hero = { x: 0, arm: 0, mood: 0, t: 0, jump: 0 }; foe = { f: g.foe, x: 1, hurt: 0, lunge: 0, down: 0, flash: 0, wait: g.foe.wait, move: 0 };
      place(); fresh(); sort(); hud();
    }
  });
  function fresh() { for (var i = view.length; i < g.things.length; i++) { var q = g.things[i]; view.push({ x: fx(q), y: P.sceneB - 80 - Math.random() * 60, s: 1, r: q.rot + (Math.random() - 0.5) * 2, wait: 0.05 + (i % g.plan.n) * (0.5 / g.plan.n), shake: 0, kind: q.kind }); } }
  function hud() { K.text($('hearts'), '❤️❤️❤️'.slice(0, 2 * now.hearts) + '🤍🤍🤍'.slice(0, 2 * (3 - now.hearts))); kit.info((round.daily ? '📅 ' + g.points : '⚔️ ' + Math.min(g.plan.foes.length, g.met - (queue.some(function (e) { return e.e === 'meet'; }) ? 1 : 0)) + ' / ' + g.plan.foes.length)); }

  // ---------- where everything goes ----------
  function place() {
    var w = st.w, h = st.h, top = 56;
    if ($('title').classList.contains('show')) {
      var a = $('title').querySelector('h1').getBoundingClientRect().bottom, b = $('playBtn').getBoundingClientRect().top;
      P.tk = Math.min(w / 330, (b - a) / 236, 2.2); P.tfloor = b - 30 * P.tk; return;
    }
    P.wide = w >= 900; P.left = P.wide ? w - 580 : 0; P.bw = w - P.left; var W = Math.min(P.bw, 600);
    P.gap = Math.min((W - 12) / 7, 74); P.beltH = P.gap * 1.24; P.belt = h - P.beltH - (P.wide ? 18 : Math.max(4, Math.min(24, (h - 640) * 0.1))); P.bx = P.left + (P.bw - P.gap * 7) / 2;
    P.sw = P.wide ? P.left : w; P.sceneB = P.wide ? h : top + Math.max(146, Math.min(300, (P.belt - top) * 0.36)); P.scene0 = P.wide ? 0 : 0; P.floor = P.wide ? h * 0.7 : P.sceneB - 44;
    P.k = P.wide ? Math.min(2.3, P.sw / 330, h * 0.55 / 160) : Math.min(1.75, (P.floor - top) / 140, w / 330);
    P.hx = P.wide ? P.sw * 0.5 - 88 * P.k : w * 0.5 - 98 * P.k; P.fxx = P.wide ? P.sw * 0.5 + 72 * P.k : w * 0.5 + 72 * P.k;
    var y0 = P.wide ? top : P.sceneB; P.pile = y0; var room = P.belt - y0, b0 = { l: 0, r: R.W, t: 0, b: R.H };
    if (g) { var half = g.size * 0.54, xs = g.things.map(function (q) { return q.x; }), ys = g.things.map(function (q) { return q.y; }); b0 = { l: Math.min.apply(null, xs) - half, r: Math.max.apply(null, xs) + half, t: Math.min.apply(null, ys) - half, b: Math.max.apply(null, ys) + half }; }
    P.f = Math.min((W - 8) / (b0.r - b0.l), (room - 14) / (b0.b - b0.t), g ? 100 / g.size : 1.4);
    P.fx = P.left + P.bw / 2 - (b0.l + b0.r) / 2 * P.f; P.fy = y0 + room / 2 - (b0.t + b0.b) / 2 * P.f;
  }
  function fx(q) { return P.fx + q.x * P.f; }
  function fy(q) { return P.fy + q.y * P.f; }
  function slot(i) { return { x: P.bx + (i + 0.5) * P.gap, y: P.belt + P.beltH / 2 }; }
  st.onfit = function () { dirty = true; K.dropPics(); };
  function sort() { order = g.things.filter(function (q) { return !q.gone; }).sort(function (a, b) { return a.z - b.z; }).map(function (q) { return q.id; }); state = g.things.map(function (q) { return R.why(g, q); }); }

  // ---------- taps ----------
  $('stage').addEventListener('pointerdown', function (e) {
    if (!g || held || g.over || kit.busy() || born < 0.35 || queue.some(function (q) { return q.e === 'mix' || q.e === 'deal'; })) return;
    var size = g.size * P.f, best = null, d = size * 0.58, top = null;
    g.things.forEach(function (q) {
      if (q.gone) return; var r = Math.hypot(fx(q) - e.clientX, fy(q) - e.clientY);
      if (!state[q.id] && r < d) { d = r; best = q; }
      if (r < size * 0.5 && (!top || q.z > top.z)) top = q;
    });
    if (best) take(best); else if (top) { view[top.id].shake = 0.3; K.sfx('no'); K.buzz(12); }
  });
  function take(q) {
    var ev = R.pick(g, q.id); if (!ev) return;
    idle = 0; kit.extra.taps = Math.min(99, (kit.extra.taps || 0) + 1); K.sfx('pick', 0.92 + g.belt.length * 0.04); K.buzz(8);
    ev.forEach(function (o) {
      if (o.e === 'hold') return;
      if (o.e === 'match') { pops.push({ ids: o.ids, kind: o.kind, t: -0.12, combo: g.combo }); queue.push({ e: 'wait', t: 0.36 }); return; }
      if (o.e === 'won' || o.e === 'lost') return;
      queue.push(o);
    });
    queue.push({ e: 'sync', wait: g.foe.wait, froze: g.foe.froze, move: g.foe.moves[g.foe.move % g.foe.moves.length], burn: g.foe.burn, plate: g.foe.plate, hearts: g.hearts, shield: g.shield, hp: g.foe.hp, f: g.foe, end: g.over });
    sort();
  }
  function word(t, x, y, color, size) { words.push({ t: t, x: x, y: y, a: 0, color: color || '#fff', size: size || 30 }); }
  function headY() { return P.floor - 95 * P.k; }
  var HOLD = { hurt: 0.34, burn: 0.12, block: 0.4, ouch: 0.45, shield: 0.3, heal: 0.3, trick: 0.42, back: 0.15, lock: 0.3, mix: 0.4, spill: 0.4, crack: 0.2, down: 0.6, meet: 0.55, deal: 0.3 };
  function shoot(kind, x1, y1) { shots.push({ kind: kind, x: P.left + P.bw / 2, y: P.belt - P.gap * 0.5, tx: x1, ty: y1, t: 0 }); }
  // One thing after another, so the eye can follow. Returns how long it holds the next one back.
  function act(o) {
    var mx = P.fxx, my = P.floor - 56 * P.k, k = P.k;
    if (o.e === 'wait') return o.t;
    if (o.e === 'sync') { now.hearts = o.hearts; now.shield = o.shield; now.hp = o.hp; foe.f = o.f; foe.wait = o.wait; foe.froze = o.froze; foe.next = o.move; foe.burn = o.burn; foe.plate = o.plate; hud(); if (o.end) { if (g.won) { hero.mood = 3; hero.t = 9; K.sfx('win'); K.burst(puffs, P.hx + 60 * k, P.floor - 60 * k, 50, ['#ffe27a', '#fff', '#ff6a8c', '#5ac8ff'], 320, 7, 220); ended = 1.5; } else { hero.mood = 2; hero.t = 9; K.sfx('lose'); ended = 1.3; } } return 0; }
    if (o.e === 'hurt') {
      now.hp = o.hp; foe.hurt = 0.4; foe.flash = 0.16; hero.arm = 1; shake = o.much > 18 ? 0.3 : 0.12; word(o.much, mx, my - 24 * k, o.weak ? '#ffe03a' : '#fff', 24 + Math.min(26, o.much * 0.7)); if (o.weak) word('Ouch!', mx + 40 * k, my - 62 * k, '#ff9ad0', 22);
      K.sfx([ 'blade', 'blade', 'thud', 'fire', 'ice', 'boom'][o.kind] || 'thud'); K.buzz(16); K.burst(puffs, mx, my, 12 + o.much * 0.6, [['#fff', '#cfe0f4'], ['#fff', '#8ad0ff'], ['#fff', '#ffcf4a'], ['#ffd23f', '#ff6a1e'], ['#fff', '#8ae4ff'], ['#ffd23f', '#ff5a3c', '#5a5478']][o.kind] || ['#fff', '#ffe0a8'], 220 + o.much * 5, 6, 160);
    }
    if (o.e === 'burn') { now.hp = o.hp; word(o.much, mx + 24 * k, my - 34 * k, '#ff9a3c', 20); K.burst(puffs, mx, my, 4, ['#ffb52e'], 90, 4, -80); }
    if (o.e === 'crack') { K.sfx('block'); foe.plate = false; K.burst(puffs, mx, my, 16, ['#93a8c4', '#dfe8f5'], 260, 7, 500); word('Crack!', mx, my - 60 * k, '#dfe8f5', 26); }
    if (o.e === 'trick') { foe.lunge = 0.42; K.sfx('roar', o.move === 'hit' ? 1 : 1.4); }
    if (o.e === 'ouch') { now.hearts = o.hearts; hud(); hero.mood = 2; hero.t = 0.8; hero.x = -14; shake = 0.35; K.sfx('ouch'); K.buzz([40, 40, 40]); word('♥', P.hx, P.floor - 128 * k, '#ff4a5e', 40); K.burst(puffs, P.hx, P.floor - 50 * k, 12, ['#ff5a6a', '#fff'], 200, 5, 200); }
    if (o.e === 'block') { now.shield = Math.max(0, now.shield - 1); hero.x = -6; K.sfx('block'); K.buzz(20); word('Blocked!', P.hx + 20 * k, P.floor - 128 * k, '#9ad0ff', 26); K.burst(puffs, P.hx + 40 * k, P.floor - 40 * k, 14, ['#ffcf4a', '#fff', '#4a90ff'], 220, 5, 200); }
    if (o.e === 'shield') { now.shield = Math.min(2, now.shield + 1); K.sfx('shield'); }
    if (o.e === 'heal') { if (o.full) word('+50', P.hx, P.floor - 128 * k, '#ffe27a', 24); else { now.hearts++; hud(); word('+♥', P.hx, P.floor - 128 * k, '#ff7a9a', 30); } hero.mood = 3; hero.t = 0.8; K.sfx('heal'); }
    if (o.e === 'back') { K.sfx('steal'); word('Mine!', mx - 20 * k, my - 64 * k, '#ffcf4a', 24); }
    if (o.e === 'lock') { K.sfx('lock'); o.ids.forEach(function (id) { var q = g.things[id]; K.burst(puffs, fx(q), fy(q), 6, ['#fff', '#d9c4ff'], 110, 4, 60); }); }
    if (o.e === 'mix') { K.sfx('mix'); o.ids.forEach(function (id) { var v = view[id]; v.kind = g.things[id].kind; v.r += 6.28; v.s = 0.5; }); }
    if (o.e === 'spill') { kit.toast('Belt full!'); K.sfx('steal'); }
    if (o.e === 'down') { foe.down = 0.001; K.sfx('down'); K.burst(puffs, mx, my, 40, ['#fff', '#ffe27a', D.LANDS[zone].dust], 330, 9, 60); shake = 0.3; hero.mood = 3; hero.t = 0.9; }
    if (o.e === 'meet') { foe = { f: g.foe, x: 1, hurt: 0, lunge: 0, down: 0, flash: 0, wait: g.foe.wait, move: 0, next: g.foe.moves[0], plate: g.foe.plate, burn: 0, froze: 0 }; now.hp = now.hpv = g.foe.hp; hud(); K.sfx('meet'); kit.toast(NAMES[g.foe.id]); }
    if (o.e === 'deal') { place(); fresh(); }
    return HOLD[o.e] || 0;
  }
  function finish() {
    var won = g.won, h = g.hearts, last = g.foe.id, boss = g.foe.boss, z = zone, left = Math.ceil(100 * g.foe.hp / g.foe.max);
    kit.finish({ won: won, stars: h, hearts: h, secs: secs, points: g.points, combo: g.best, big: g.biggest, blocked: g.blocked, title: won ? boss && !round.daily ? 'Boss beaten!' : 'Victory!' : 'Down you go!',
      pic: pictures(300, 136, function (c) { D.place(c, 0, 300, 0, 136, 112, z); A.put(c, D.hero(won ? 3 : 2, won ? 4 : 0, 74), won ? 112 : 84, 55); if (won) { A.put(c, D.thing(g.kinds[0], 40), 190, 112, 1, 0.4); A.put(c, D.thing(g.kinds[Math.min(3, g.kinds.length - 1)], 42), 222, 108, 1, -0.3); A.put(c, D.thing(6, 40), 206, 84, 1, 0.1); } else A.put(c, D.foe(last, 0, 78), 208, 50); }),
      quip: won ? round.daily ? g.points + ' points.' : h === 3 ? 'Not a scratch on you.' : 'One star for every heart you keep.' : NAMES[last] + ' had ' + left + '% left. A match of what it hates does double.' });
  }

  // ---------- drawing ----------
  function float(c, dt, time, n, x0, w, y0, y1) {
    var L = D.LANDS[zone]; while (specks.length < n) specks.push({ x: Math.random(), y: Math.random(), v: 0.03 + Math.random() * 0.05, s: 1.4 + Math.random() * 2.4, p: Math.random() * 6 });
    specks.forEach(function (b) { b.y += (zone === 2 ? 1 : -1) * b.v * dt; if (b.y < 0) b.y = 1; if (b.y > 1) b.y = 0; c.globalAlpha = 0.45 + Math.sin(time * 2 + b.p) * 0.4; K.disc(c, x0 + b.x * w + Math.sin(time * 0.6 + b.p) * 14, y0 + b.y * (y1 - y0), b.s, L.speck); }); c.globalAlpha = 1;
  }
  function drawTitle(c, dt, time) {
    var w = st.w, k = P.tk, i;
    if (dirty) { place(); k = P.tk; st.still(function (b) { D.place(b, 0, st.w, 0, st.h, P.tfloor - 34 * P.tk, zone); if (zone === 4) { D.treasure(b, st.w / 2 + 90 * P.tk, P.tfloor + 16 * P.tk, 150 * P.tk, 46 * P.tk, 9); D.treasure(b, st.w / 2 - 110 * P.tk, P.tfloor + 26 * P.tk, 120 * P.tk, 34 * P.tk, 33); } for (var i = 0; i < 9; i++) { var a = (i - 4) * Math.min(st.w / 8.6, 62 * P.tk); A.put(b, D.shadow(60 * P.tk), st.w / 2 + a, P.tfloor + 16 * P.tk); A.put(b, D.thing([10, 5, 8, 7, 3, 9, 2, 11, 4][i], 42 * P.tk), st.w / 2 + a, P.tfloor + (i % 2 ? 4 : 12) * P.tk, 1, A.rnd(i) - 0.5); } }); dirty = false; }
    st.paint(); float(c, dt, time, 26, 0, w, 0, P.tfloor);
    var fy0 = P.tfloor - (zone === 4 ? 14 : 0) * k, id = BOSS[zone], phase = time % 5, roar = phase > 3.1 && phase < 4.1, up = Math.round(4 * K.ease(phase, 2.9, 3.2) * (1 - K.ease(phase, 4, 4.4)));
    A.put(c, D.foe(id, roar ? 1 : 0, 118 * k), w / 2 + 58 * k - (roar ? K.ease(phase, 3.1, 3.3) * 12 * k : 0), fy0 - 90 * k + Math.sin(time * 2.2) * 2.5 * k, 1, Math.sin(time * 1.6) * 0.02);
    if (roar && id === 'dragon') for (i = 0; i < 5; i++) { var a = (phase - 3.15 - i * 0.05) / 0.6; if (a > 0 && a < 1) { c.globalAlpha = 1 - a; A.put(c, D.flame(100 * k, i % 2), w / 2 - 14 * k - a * 66 * k, fy0 - 102 * k + a * 12 * k + Math.sin(i * 3 + time * 20) * 5, 0.5 + a * 0.9, -1.4); c.globalAlpha = 1; } }
    A.put(c, D.hero(roar ? 0 : 3, up, 92 * k), w / 2 - 92 * k, P.tfloor - 72 * k - Math.abs(Math.sin(time * 2.6)) * 3 * k);
    if (roar) A.put(c, D.thing(6, 58 * k), w / 2 - 52 * k, P.tfloor - 46 * k, K.ease(phase, 3.1, 3.3), 0.05);
  }
  function bar(c, x, y, w) {
    var f = foe.f, h = Math.max(13, 13 * Math.min(1.5, P.k)); now.hpv += (now.hp - now.hpv) * 0.12;
    R2(c, x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, h, 'rgba(20,8,30,.85)'); R2(c, x - w / 2, y - h / 2, w, h, h / 2, '#5a2a44');
    var p = Math.max(0, now.hpv / f.max), q = Math.max(0, now.hp / f.max); if (p > q) R2(c, x - w / 2, y - h / 2, Math.max(h, w * p), h, h / 2, '#fff'); if (q > 0) R2(c, x - w / 2, y - h / 2, Math.max(h, w * q), h, h / 2, q > 0.3 ? '#ff5a5e' : '#ff9a2e');
    A.put(c, A.word(Math.max(0, Math.round(now.hp)), 13, '#fff', 'rgba(60,10,30,.8)'), x, y + 0.5);
    var s = h * 2.5, wx = x + w / 2 + s * 0.62; K.disc(c, wx, y, s * 0.6, 'rgba(20,8,30,.85)'); A.put(c, D.thing(f.weak, s * 0.86), wx, y); A.put(c, A.word('×2', 12, '#ffe03a'), wx + s * 0.34, y + s * 0.46);
    if (foe.plate) { K.disc(c, x - w / 2 - s * 0.55, y, s * 0.5, 'rgba(20,8,30,.85)'); A.put(c, A.unit('plate', 100, 100, s * 0.7, function (d) { A.P(d, 'M-34 -36 L0 -44 L34 -36 V4 Q30 34 0 46 Q-30 34 -34 4Z', '#a8b8d4'); A.P(d, 'M0 -44 L34 -36 V4 Q30 34 0 46Z', '#7484a4'); }), x - w / 2 - s * 0.55, y); }
  }
  function R2(c, x, y, w, h, r, fill) { K.box(c, x, y, w, h, Math.min(r, w / 2, h / 2)); c.fillStyle = fill; c.fill(); }
  function drawScene(c, dt, time) {
    var k = P.k, f = foe.f, size = f.boss ? 98 : 88, near = foe.wait <= 2 && !foe.froze, mood = foe.hurt > 0 ? 2 : foe.lunge > 0 || near ? 1 : 0, y = P.floor + 10 * k;
    float(c, dt, time, 16, 0, P.sw, P.wide ? 60 : 50, P.floor);
    hero.x += (0 - hero.x) * Math.min(1, dt * 7); hero.arm = Math.max(0, hero.arm - dt * 2.6); if (hero.t > 0) { hero.t -= dt; if (hero.t <= 0) hero.mood = 0; }
    ['hurt', 'flash', 'lunge'].forEach(function (n) { if (foe[n] > 0) foe[n] -= dt; }); foe.x += (0 - foe.x) * Math.min(1, dt * 6); if (foe.down) foe.down += dt;
    var jump = hero.mood === 3 ? Math.abs(Math.sin(time * 8)) * 10 * k : 0, dash = hero.arm > 0.5 ? (1 - hero.arm) * 40 * k : hero.arm * 40 * k;
    A.put(c, D.shadow(120), P.hx + dash, y - 1 * k, 0.9 * k * 0.8); c.save(); c.translate(P.hx + hero.x * k * 0.7 + dash, y - 73 * k - jump); A.put(c, D.hero(hero.mood, Math.round(Math.sin(Math.min(1, hero.arm) * 3.14) * 4), 92 * k), 0, 0, 1, g.over && !g.won && ended ? -1.3 : Math.sin(time * 2.4) * 0.015); c.restore();
    for (var i = 0; i < now.shield; i++) A.put(c, D.thing(6, 40 * k), P.hx + (42 + i * 11) * k + dash, y - (34 + i * 7) * k + Math.sin(time * 3 + i) * 2, 1);
    // the monster
    var lx = foe.lunge > 0 ? Math.sin((0.42 - foe.lunge) / 0.42 * 3.14) * -70 * k : 0, mx = P.fxx + foe.x * 200 * k + lx + (foe.hurt > 0 ? Math.sin(time * 60) * 4 : 0), my = y - 0.82 * size * k + (f.id === 'bat' ? -16 * k + Math.sin(time * 5) * 6 * k : Math.sin(time * 2.3) * 1.6 * k);
    if (foe.down) { var a = Math.min(1, foe.down / 0.5); if (a < 1) { c.globalAlpha = 1 - a; A.put(c, D.foe(f.id, 2, size * k), mx, my - a * 24 * k, 1 + a * 0.3, a * 0.9); c.globalAlpha = 1; } return; }
    A.put(c, D.shadow(170), mx, y, k * 0.9); A.put(c, D.foe(f.id, mood, size * k), mx, my, foe.hurt > 0 ? 0.94 : 1);
    if (foe.flash > 0) { c.globalAlpha = 0.6; A.put(c, A.glow(200, 'rgba(255,255,255,.95)'), mx, my, k); c.globalAlpha = 1; }
    if (foe.froze > 0) A.put(c, D.lock('frost', 132 * k), mx, my + 4 * k, 1); if (foe.burn > 0) for (i = 0; i < 3; i++) A.put(c, D.flame(70 * k, i % 2), mx + (i - 1) * 32 * k, y - 16 * k - Math.abs(Math.sin(time * 9 + i)) * 4 * k, 0.9 + Math.sin(time * 13 + i) * 0.1);
    bar(c, P.fxx - 6 * k, P.wide ? P.floor + 40 * k : P.sceneB - 22, Math.min(96 * k, 150));
    // what it does next, and after how many picks
    if (foe.x < 0.2 && !g.over) {
      var bs = 21 * Math.max(1, Math.min(1.6, k)), bx = P.fxx - (P.wide ? 80 : 78) * k, by = P.floor - 108 * k, beat = near ? 1 + Math.sin(time * 12) * 0.06 : 1, move = foe.next || f.moves[0];
      c.save(); c.translate(bx, by); c.scale(beat, beat); R2(c, -bs * 2.05, -bs * 1.05, bs * 4.1, bs * 2.1, bs, near ? '#ffe0dc' : '#fff'); c.beginPath(); c.moveTo(bs * 0.9, bs * 0.7); c.lineTo(bs * 2.5, bs * 1.6); c.lineTo(bs * 1.7, bs * 0.3); c.fill(); A.put(c, D.move(move, f.lock, bs * 1.72), -bs * 0.96, 0); A.put(c, A.word(foe.froze > 0 ? foe.wait + foe.froze : foe.wait, bs * 1.3, foe.froze > 0 ? '#2f8ed9' : near ? '#e02a3c' : '#2a1c2e', 'none'), bs * 0.98, 1); c.restore();
    }
  }

  function move(v, x, y, r, s, dt, fast) { if (v.wait > 0) { v.wait -= dt; return; } var m = Math.min(1, dt * (fast || 11)); v.x += (x - v.x) * m; v.y += (y - v.y) * m; v.r += (r - v.r) * m; v.s += (s - v.s) * m; if (v.shake > 0) v.shake -= dt; }
  function drawPile(c, dt, time) {
    var size = g.size * P.f, dim, q, v;
    c.save(); c.beginPath(); c.rect(P.left, P.pile, P.bw, st.h - P.pile); c.clip();
    order.forEach(function (id) {
      q = g.things[id]; v = view[id]; if (!v) return; move(v, fx(q), fy(q), q.rot, 1, dt, 9); dim = state[id] === 'covered';
      var x = v.x + (v.shake > 0 ? Math.sin(v.shake * 45) * 5 : 0); A.put(c, D.shadow(size * 1.1), x + 1, v.y + size * 0.1); A.put(c, D.thing(v.kind, size * 0.88, dim), x, v.y, v.s, v.r);
      if (q.lock > 0) A.put(c, D.lock(q.how, size), x, v.y, 1 + Math.sin(time * 4 + id) * 0.02);
    });
    c.restore();
  }
  function drawBelt(c, dt, time) {
    var size = g.size * P.f, hold = P.gap * 0.86 / (size * 0.88), n = g.belt.length, i, v, s;
    if (n >= 5 && !g.over) for (i = n; i < 7; i++) { s = slot(i); c.strokeStyle = 'rgba(255,90,90,' + ((n === 6 ? 0.6 : 0.3) + Math.sin(time * (n === 6 ? 10 : 5)) * 0.3) + ')'; c.lineWidth = 4; K.box(c, s.x - P.gap * 0.43, s.y - P.gap * 0.43, P.gap * 0.86, P.gap * 0.86, P.gap * 0.22); c.stroke(); }
    g.belt.forEach(function (q, k) { v = view[q.id]; s = slot(k); move(v, s.x, s.y, 0, hold, dt, 14); A.put(c, D.thing(q.kind, size * 0.88), v.x, v.y, v.s, v.r); });
    for (i = pops.length - 1; i >= 0; i--) {      // three alike: up off the belt, together, and off to the fight
      var p = pops[i]; p.t += dt; var mx = P.left + P.bw / 2, my = P.belt - P.gap * 0.5, gone = p.t > 0.24;
      p.ids.forEach(function (id, k) { v = view[id]; v.wait = 0; move(v, mx + (k - 1) * P.gap * (p.t > 0.1 ? 0.1 : 1), my, 0, hold * 1.2, dt, 20); if (!gone) A.put(c, D.thing(p.kind, size * 0.88), v.x, v.y, v.s, v.r); });
      if (gone) { pops.splice(i, 1); K.sfx('match', Math.pow(1.06, Math.min(9, p.combo - 1))); K.buzz(14); K.burst(puffs, mx, my, 14, ['#fff', '#ffe27a'], 190, 5, 40); if (p.combo > 1) word('×' + p.combo, mx + P.gap * 0.9, my - 10, '#ffe27a', 28 + p.combo * 2); if (p.kind === R.SHIELD || p.kind === R.POTION) shoot(p.kind, P.hx + 30 * P.k, P.floor - 40 * P.k); else { shoot(p.kind, P.fxx, P.floor - 45 * P.k); hero.arm = 1; } }
    }
  }
  function drawShots(c, dt) {
    for (var i = shots.length - 1; i >= 0; i--) { var s = shots[i]; s.t += dt / 0.24; if (s.t >= 1) { shots.splice(i, 1); continue; } var m = s.t * s.t * (3 - 2 * s.t); A.put(c, D.thing(s.kind, 74), s.x + (s.tx - s.x) * m, s.y + (s.ty - s.y) * m - Math.sin(m * 3.14) * 40, 1 + Math.sin(m * 3.14) * 0.5, s.kind === R.BOW ? 0.4 : m * 9); }
  }
  function help(c, dt, time) {      // the hand that shows a new player what to do
    if (round.n > 2 || round.daily || (kit.extra.taps || 0) > 9 || g.over || born < 1) return; idle += dt; if (idle < 0.7) return;
    var n = {}, best = null, score = 0, list = R.free(g); list.concat(g.belt).forEach(function (q) { n[q.kind] = (n[q.kind] || 0) + 1; });
    list.forEach(function (q) { var s = n[q.kind] + (g.belt.some(function (r) { return r.kind === q.kind; }) ? 10 : 0) + (q.kind === 0 ? 1 : 0); if (s > score) { score = s; best = q; } });
    var t = (time * 0.8) % 1; if (best) K.hand(c, fx(best) + 4, fy(best) + 6, 84, t > 0.35 && t < 0.65 ? 1 : 0);
  }
  function frame(c, dt, time) {
    if (dirty) { place(); st.still(function (b) { D.place(b, 0, P.sw, 0, P.sceneB, P.floor, zone); D.ground(b, P.left, P.wide ? 0 : P.sceneB, P.bw, st.h, zone); if (!P.wide) { b.fillStyle = 'rgba(20,8,30,.7)'; b.fillRect(0, P.sceneB - 2, st.w, 4); } else { b.fillStyle = 'rgba(20,8,30,.6)'; b.fillRect(P.left - 3, 0, 6, st.h); } D.belt(b, P.left, P.bw, P.belt, P.beltH, P.bx, P.gap, zone); }); dirty = false; }
    if (!held) born += dt; if (!held && !g.over && !kit.busy()) secs += dt;
    if (!held) { qt -= dt * (1 + Math.max(0, queue.length - 4) * 0.18); while (qt <= 0 && queue.length) qt = act(queue.shift()); if (qt < 0) qt = 0; }
    st.paint(); if (shake > 0) { shake -= dt; c.save(); if (!K.calm) c.translate(Math.sin(time * 70) * shake * 14, Math.cos(time * 60) * shake * 10); }
    c.save(); c.beginPath(); c.rect(0, 0, P.sw, P.sceneB); c.clip(); drawScene(c, dt, time); c.restore();
    if (!held) { drawPile(c, dt, time); drawBelt(c, dt, time); } drawShots(c, dt); K.puffs(c, puffs, dt); if (shake > 0) c.restore();
    for (var i = words.length - 1; i >= 0; i--) { var w = words[i]; w.a += dt; if (w.a > 1) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, (1 - w.a) * 3); A.put(c, A.word(w.t, w.size, w.color), Math.max(50, Math.min(st.w - 50, w.x)), Math.max(70, w.y - w.a * 36), 0.6 + 0.4 * Math.min(1, w.a * 9)); c.globalAlpha = 1; }
    if (!held && !kit.busy()) help(c, dt, time);
    if (ended > 0) { ended -= dt; if (ended <= 0) { finish(); ended = -1; } }
  }
  var loop = K.loop(function (dt, time) { if (g) frame(st.ctx, dt, time); else drawTitle(st.ctx, dt, time); }, st);
  st.fit(); kit.home(); loop.start();
  window.__game = { state: function () { return g; }, take: take, at: function (id) { return [fx(g.things[id]), fy(g.things[id])]; }, kit: kit };
})();
