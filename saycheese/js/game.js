/* Say Cheese, Eric!: screens, input and what moves. Rules in rules.js, words in world.js, pictures in draw.js,
 * the frame (title, top row, result card, daily) in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), fx = EndlessKit.fx(), g = R.newGame(1), mode = 'title', time = 0, since = 0, land = 'se', counter = 230, col = 360, box = { x: 0, y: 0, w: 300, h: 150 }, pic = null, knife = 0.5, down = false, hint = 0, blink = 2, chew = 0, love = 0, happy = 0, blade = 0.5, speed = 0, point = null, moved = 0, sway = 0, held = 0, heldT = 0, hearts = [], shake = 0;
  var INK = D.INK, TURN = Math.PI * 2;
  var SAY = { perfect: ['Legen-dairy!', 'Un-brie-lievable!', 'Sharp!', 'Grate!'], great: ['Gouda job!', 'Nice slice!', 'So fine!'], good: ['Good!', 'Okay!'] };
  var OOPS = ['That one is mine then. Nothing goes to waste!', 'Oh no! Oh well. More for me!', 'Wrong piece? There are no wrong pieces of cheese!'], LATE = ['They left! So I ate it myself. Mmm!', 'Gone already? Then it is my lunch!'];
  K.sounds({
    right: [['triangle', 523, 523, 0.08, 0.16], ['triangle', 784, 784, 0.14, 0.16, 0.07]], wrong: [['triangle', 300, 200, 0.16, 0.16], ['triangle', 220, 150, 0.2, 0.14, 0.12]],
    cut: [['sawtooth', 900, 240, 0.09, 0.05], ['sine', 170, 70, 0.12, 0.26, 0.06]], good: [['triangle', 523, 523, 0.1, 0.16, 0.1], ['triangle', 659, 659, 0.16, 0.16, 0.19]],
    great: [['triangle', 523, 523, 0.09, 0.16, 0.1], ['triangle', 659, 659, 0.09, 0.16, 0.18], ['triangle', 784, 784, 0.2, 0.17, 0.26]],
    perfect: [['triangle', 659, 659, 0.09, 0.17, 0.1], ['triangle', 880, 880, 0.09, 0.17, 0.18], ['triangle', 1047, 1047, 0.09, 0.17, 0.26], ['triangle', 1319, 1319, 0.34, 0.18, 0.34]],
    miss: [['triangle', 330, 240, 0.2, 0.18, 0.08], ['triangle', 250, 130, 0.36, 0.18, 0.26]], munch: [['square', 160, 90, 0.05, 0.06], ['square', 140, 80, 0.05, 0.06, 0.16], ['square', 170, 90, 0.05, 0.06, 0.32]],
    dive: [['sine', 700, 220, 0.4, 0.14], ['sine', 120, 50, 0.3, 0.26, 0.42], ['sine', 400, 900, 0.18, 0.08, 0.66]], stamp: [['sine', 130, 60, 0.14, 0.3], ['triangle', 1047, 1047, 0.24, 0.12, 0.1]], tick: [['sine', 1100, 1100, 0.04, 0.07]],
    over: [['triangle', 523, 523, 0.14, 0.17], ['triangle', 440, 440, 0.14, 0.17, 0.16], ['triangle', 349, 349, 0.4, 0.18, 0.32]]
  });

  // ---------- the page ----------
  // Since 28 Dec 2026 the score is time and precision: a best score by the old rules can't be compared, so it starts again.
  try { var old = JSON.parse(localStorage.getItem('saycheese.v1')); if (old && old.own && old.own.rules !== 2) { old.best = 0; old.own.rules = 2; localStorage.setItem('saycheese.v1', JSON.stringify(old)); localStorage.removeItem('lb.month.saycheese'); } } catch (e) { /* private mode */ }
  var kit = EndlessKit.create({
    hud: '<span id="lives"></span>', dailyLabel: 'Trip of the day',
    badges: [
      { id: 'stamp1', icon: '🛂', name: 'Get the first stamp in the passport', test: function () { return g.stamps >= 1; } },
      { id: 'perfect3', icon: '🔪', name: 'Three perfect cuts in a row', test: function () { return g.bestRow >= 3; } },
      { id: 'smile5', icon: '😁', name: 'Give Eric his biggest smile', test: function () { return g.topSmile >= 5; } },
      { id: 'gold4', icon: '🥇', name: 'Four golden stamps in one trip', test: function () { return g.gold >= 4; } },
      { id: 'world', icon: '🌍', name: 'Twelve countries in one trip', test: function () { return g.stamps >= 12; } },
      { id: 'book48', icon: '📖', name: '48 cheeses in the cheese book', test: function () { return known() >= 48; } },
      { id: 'world20', icon: '🚀', name: 'All 20 countries in one trip', test: function () { return g.stamps >= 20; } },
      { id: 'book80', icon: '🧀', name: 'All 80 cheeses in the cheese book', test: function () { return known() >= 80; } }
    ],
    start: function (round) { film(function () { reset(round.seed); mode = 'play'; hint = kit.once('cut') ? 1 : 0; arrive(); }); },
    home: function () { mode = 'title'; hideAll(); fx.clear(); hearts = []; land = 'se'; since = 0; if ($('bookBtn')) $('bookBtn').textContent = '📖 Cheese book ' + known() + '/' + R.WORLD.length * 4; paint(); }
  });
  $('titleBest').insertAdjacentHTML('beforebegin', '<button id="bookBtn"></button>');
  $('card').insertAdjacentHTML('beforebegin', '<div id="ask" hidden></div><div id="picks" hidden></div><button id="serve" class="big" hidden>▶ Serve!</button><div id="fact" hidden></div><div id="trip" hidden></div>');
  if (!kit.own.book) kit.own.book = {}; kit.own.rules = 2;
  function known() { return Object.keys(kit.own.book || {}).length; }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
  function hideAll() { ['ask', 'picks', 'serve', 'fact', 'trip'].forEach(function (id) { $(id).hidden = true; }); }
  function reset(seed) { g = R.newGame(seed); fx.clear(); hearts = []; chew = love = happy = shake = 0; point = null; lives(); }
  function lives() { var b = $('lives'); if (b.k === g.lives) return; b.k = g.lives; b.textContent = ''; for (var i = 0; i < R.LIVES; i++) { var p = D.slice(30, i < g.lives), c = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); b.appendChild(c); } b.setAttribute('aria-label', g.lives + ' lives left'); }

  function paint() { st.still(function (c) { if (mode === 'play' && g.phase === 'travel') D.sea(c, st.w, st.h); else D.scene(c, st.w, st.h, mode === 'title' ? titleY() : counter, land); }); }
  function titleY() { var b = $('playBtn').getBoundingClientRect().top; return Math.round(Math.min(st.h * 0.66, (b || st.h) - 46)); }
  st.onfit = function () {
    col = Math.min(st.w, 560); counter = Math.round(Math.max(226, Math.min(390, st.h * 0.42)));
    var s = document.documentElement.style; s.setProperty('--col', col + 'px'); s.setProperty('--counter', counter + 'px');
    K.dropPics(); $('lives') && ($('lives').k = -1, lives()); place(); paint();
  };
  // Where the cheese lies on the bench.
  function place() {
    var o = g.order; if (!o) return; var tall = R.TALL[o.cut.shape], room = st.h - counter - 34 - 32 - 84, w = Math.min(col - 64, 420, room / tall);
    box = { w: w, h: w * tall, x: (st.w - w) / 2, y: counter + 34 + 34 + Math.max(0, (room - w * tall) * 0.4) };
    pic = mode === 'title' ? null : D.cheese(o.cheese, o.cut, w);
  }

  // ---------- one customer ----------
  function arrive() {        // somebody new at the counter
    var o = g.order; since = 0; happy = 0; knife = blade = 0.5; speed = 0; down = false; point = null;
    if (land !== o.land.id || !o.i) { land = o.land.id; paint(); }
    place(); $('fact').hidden = $('trip').hidden = $('serve').hidden = true; clue(); shelf();
  }
  function clue() { var a = $('ask'); a.className = ''; a.textContent = ''; a.appendChild(el('span', g.order.ask)); a.appendChild(el('i')); a.hidden = false; }
  function wish(again) { var a = $('ask'), o = g.order; a.className = again ? 'cut again' : 'cut'; a.textContent = ''; a.appendChild(el('b', o.text)); if (o.small) a.appendChild(el('span', o.small)); a.appendChild(el('i')); }
  function shelf() {
    var p = $('picks'), o = g.order; p.textContent = '';
    o.shelf.forEach(function (ch, i) {
      var b = el('button'), box2 = el('span', '', 'pic'), src = D.icon(ch, 116), c = document.createElement('canvas');
      c.width = src.width; c.height = src.height; c.style.width = src.width / 2 + 'px'; c.getContext('2d').drawImage(src, 0, 0); box2.appendChild(c); b.appendChild(box2); b.appendChild(el('b', ch.name)); if (o.labels) b.appendChild(el('small', ch.tag));
      b.addEventListener('click', function () { if (mode === 'play' && !ShowMe.on) choose(i); }); p.appendChild(b);
    });
    p.hidden = false;
  }
  function choose(i) { if (R.pick(g, i)) { $('picks').hidden = true; if (document.activeElement) document.activeElement.blur(); wish(); since = 0; } events(); }
  function slash() {
    if (g.phase !== 'cut') return; var at = cutAt(); if (at < 0.015 || at > 0.985) return;
    hint = 0; if (mode === 'play') kit.once('cut', true); R.cut(g, at); events();
  }
  function serve() { if (g.phase !== 'hand') return; R.deliver(g); events(); }
  function slips() { return g.order.twists.indexOf('slip') >= 0; }
  function cutAt() { var v = (slips() ? blade : knife) + sway - moved; return g.order.cut.shape === 'wheel' ? ((v % 1) + 1) % 1 : v; }
  function any(list) { return list[Math.floor(Math.random() * list.length)]; }
  function grams(v) { return Math.round(v).toLocaleString('en') + ' g'; }
  function say(text) { $('fact').textContent = text; $('fact').hidden = false; }

  function events() {
    g.events.splice(0).forEach(function (e) {
      if (e.type === 'right') K.sfx('right');
      if (e.type === 'wrong') { K.sfx('wrong'); K.buzz(25); var b = $('picks').children[e.i], ch = g.order.shelf[e.i]; b.className = 'no'; b.setAttribute('aria-disabled', 'true'); if (!b.querySelector('small')) b.appendChild(el('small', ch.tag)); }
      if (e.type === 'haggle') { K.sfx('tick'); K.buzz(15); wish(true); }
      if (e.type === 'cut') sliced(e.res);
      if (e.type === 'served') served(e.res);
      if (e.type === 'travel') travel(e.stamp);
      if (e.type === 'over') over();
    });
  }
  function sliced(res) {        // the piece lies there: now the customer wants it
    since = 0; K.sfx('cut'); K.sfx(res.kind); K.buzz(res.kind === 'perfect' ? 30 : 12); $('serve').hidden = false;
    fx.word(any(SAY[res.kind]), st.w / 2, box.y + box.h * 0.42, true); if (res.kind === 'perfect') fx.burst(st.w / 2, box.y + box.h * 0.42, 34, ['#ffd447', '#fff', '#ff8f6b', '#ffe89a'], 330, 5, 260);
  }
  function served(res) {
    var o = g.order, x = st.w / 2, y = box.y + box.h * 0.42, ex = st.w / 2 - col * 0.27; since = 0; $('picks').hidden = $('serve').hidden = true; lives();
    if (res.kind === 'late') { K.sfx('miss'); chew = 2.2; setTimeout(function () { K.sfx('munch'); }, 500); fx.word('Too slow!', x, y, true); say(any(LATE)); return; }
    if (res.kind === 'miss') { K.sfx('cut'); K.sfx('miss'); K.buzz(45); shake = 0.4; chew = 2.6; setTimeout(function () { K.sfx('munch'); }, 700); fx.word(res.grams > res.want ? 'Too much!' : 'Too little!', x, y, true); say(any(OOPS)); return; }
    K.sfx('right', 1 + (g.smile - 1) * 0.04); K.buzz(12); happy = 1.6; fx.clear();
    fx.word('🎯 ' + percent(res.off) + '  +' + res.precision, x, y - 14, true); fx.word('⏱ ' + res.secs.toFixed(1) + ' s  +' + res.speed, x, y + 18, true);
    if (res.kind === 'perfect') { love = 1.7; for (var i = 0; i < 6; i++) hearts.push({ x: ex + (i - 2.5) * 20, y: counter - 90 - (i % 2) * 24, t: -i * 0.08 }); }
    say(o.cheese.fact); if (mode === 'play') { kit.own.book[o.cheese.id] = (kit.own.book[o.cheese.id] || 0) + 1; kit.put(); }
  }
  function percent(off) { return (100 - off * 100).toFixed(1).replace('.0', '') + '%'; }
  function onward() { if (g.phase !== 'result' || mode !== 'play') return; R.next(g); events(); if (g.phase === 'pick') arrive(); }

  // ---------- on to the next country: Eric dives into a sea of cheese ----------
  function travel(s) {
    var t = $('trip'), b; since = 0; hideAll(); fx.clear(); paint(); lives(); K.sfx('dive'); t.textContent = '';
    b = el('div', (s.gold ? '★ ' : '✓ ') + s.from.name + (s.life ? '  +1 life' : ''), 'stamped' + (s.gold ? ' gold' : '')); t.appendChild(b);
    var h = el('h2', s.to.name + ' '); h.appendChild(el('em', s.to.say)); t.appendChild(h); t.appendChild(el('p', s.to.culture)); t.appendChild(el('div', s.to.rule, 'rule'));
    b = el('button', '▶ Dive in', 'big'); b.id = 'diveBtn'; b.addEventListener('click', function () { if (mode !== 'play' || g.phase !== 'travel') return; K.sfx('stamp'); R.go(g); events(); arrive(); }); t.appendChild(b); t.hidden = false;
  }
  function over() {
    if (mode !== 'play') return; mode = 'over'; K.sfx('over');
    var c = document.createElement('canvas'), q = c.getContext('2d'), n = g.stamps; c.width = 520; c.height = 220; c.style.width = '260px'; q.scale(2, 2); D.scene(q, 260, 110, 100, land); A.put(q, D.eric(48, { hat: land, smile: 5 }), 130, 52, 1);
    kit.finish({ score: g.score, title: 'Still smiling!', quip: g.served + (g.served === 1 ? ' happy customer' : ' happy customers') + (n ? ' in ' + (n + 1) + ' countries' : ' in ' + g.order.land.name) + (g.served ? ' · on average ' + percent(g.offs / g.served) + ' right in ' + (g.secs / g.served).toFixed(1) + '\u00a0s' : ''), pic: c, wait: 1700 });
    setTimeout(function () { if (mode === 'over') hideAll(); }, 1650);
  }

  // ---------- hands: drag the knife and let go; or a mouse; or keys ----------
  var cv = $('stage'), finger = null;
  function live() { return mode === 'play' && !ShowMe.on; }
  function aim(x, y) {
    point = { x: x, y: y }; var t = R.tilt(g); if (t) { var mx = box.x + box.w / 2, my = box.y + box.h / 2, dx = x - mx, dy = y - my; x = mx + dx * Math.cos(t) + dy * Math.sin(t); y = my - dx * Math.sin(t) + dy * Math.cos(t); }
    if (g.order.cut.shape === 'wheel') { var a = Math.atan2(x - (box.x + box.w / 2), (box.y + box.h / 2) - y) / TURN; knife = (a + 1) % 1; } else knife = Math.max(-0.06, Math.min(1.06, (x - box.x) / box.w));
  }
  cv.addEventListener('pointerdown', function (e) {
    if (!live() || e.button > 0) return;
    if (g.phase === 'result') { if (since > 0.45) onward(); return; }
    if (g.phase === 'hand') { if (since > 0.12) serve(); return; }
    if (g.phase !== 'cut' || since < 0.18 || e.clientY < counter) return;
    finger = e.pointerId; down = true; aim(e.clientX, e.clientY); try { cv.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
  });
  cv.addEventListener('pointermove', function (e) { if (live() && g.phase === 'cut' && (e.pointerId === finger || e.pointerType === 'mouse')) aim(e.clientX, e.clientY); });
  cv.addEventListener('pointerup', function (e) { if (e.pointerId !== finger) return; finger = null; if (!down) return; down = false; if (live() && g.phase === 'cut' && e.clientY > counter - 10) { aim(e.clientX, e.clientY); slash(); } });
  cv.addEventListener('pointercancel', function () { finger = null; down = false; });
  window.addEventListener('keydown', function (e) {
    if (!live() || e.ctrlKey || e.metaKey || e.altKey) return; var k = e.key;
    if (g.phase === 'pick' && k >= '1' && k <= '4') { e.preventDefault(); if (!e.repeat) choose(+k - 1); }
    else if (g.phase === 'pick' && (/^Arrow/.test(k) || k === ' ' || k === 'Enter')) {      // arrows walk over the four cheeses
      var list = [].slice.call($('picks').children), at = list.indexOf(document.activeElement); if (at < 0 && !/^Arrow/.test(k)) return;
      e.preventDefault(); e.stopPropagation(); if (at < 0) at = 0; else if (k === 'ArrowLeft' || k === 'ArrowRight') at ^= 1; else if (k === 'ArrowUp' || k === 'ArrowDown') at ^= 2; else { if (!e.repeat) choose(at); return; }
      list[at].focus();
    }
    else if (g.phase === 'travel' && (k === ' ' || k === 'Enter')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat && since > 0.3) $('diveBtn').click(); }
    else if (g.phase === 'cut' && (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'a' || k === 'd')) { e.preventDefault(); if (!e.repeat) { held = k === 'ArrowLeft' || k === 'a' ? -1 : 1; heldT = 0; point = null; knife += held * 0.004; } }
    else if (g.phase === 'cut' && (k === ' ' || k === 'Enter')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat && since > 0.18) slash(); }
    else if (g.phase === 'hand' && (k === ' ' || k === 'Enter')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat && since > 0.12) serve(); }
    else if (g.phase === 'result' && (k === ' ' || k === 'Enter')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat && since > 0.45) onward(); }
  }, true);
  window.addEventListener('keyup', function (e) { if (/^(ArrowLeft|ArrowRight|a|d)$/.test(e.key)) held = 0; });
  function keys(dt) { if (!held || g.phase !== 'cut') return; heldT += dt; if (heldT < 0.12) return; knife += held * dt * Math.min(0.55, 0.08 + heldT * 0.5); if (g.order.cut.shape === 'wheel') knife = ((knife % 1) + 1) % 1; else knife = Math.max(0, Math.min(1, knife)); }

  $('serve').addEventListener('pointerdown', function (e) { e.preventDefault(); if (live() && since > 0.12) serve(); });
  $('serve').addEventListener('click', function () { if (live() && since > 0.12) serve(); });
  // On the ice the knife glides after the hand, a little too far.
  function glide(dt) {
    if (g.phase !== 'cut') return; if (point && R.tilt(g)) aim(point.x, point.y); if (!slips()) return;
    var d = knife - blade; if (g.order.cut.shape === 'wheel') d -= Math.round(d); for (var k = 0; k < 4; k++) { speed += (d * 55 - speed * 7) * dt / 4; blade += speed * dt / 4; d -= speed * dt / 4; }
  }

  // ---------- every frame ----------
  // The clock is part of the score, so it goes by real time even where the frames are slow.
  var tick = performance.now(); function real(dt) { var now = performance.now(), d = (now - tick) / 1000; tick = now; return d > 0.05 ? Math.min(0.5, d) : dt; }
  function calm() { return K.calm || (window.VBSettings && VBSettings.calm()); }
  function frame(dt) {
    var clock = real(dt);
    time += dt; since += dt; blink -= dt; if (blink < -0.13) blink = 1.6 + Math.random() * 2.6; chew = Math.max(0, chew - dt); love = Math.max(0, love - dt); happy = Math.max(0, happy - dt); shake = Math.max(0, shake - dt);
    if (mode === 'title') { title(); return; }
    if (mode === 'play') {
      var was = g.left; keys(dt); glide(dt); R.step(g, clock); events();
      if (busy() && g.left < 3 && Math.ceil(was) !== Math.ceil(g.left)) K.sfx('tick');
      kit.score(g.score); if (g.phase === 'result' && since > 3.6) onward();
    }
    if (g.phase === 'travel') swim(dt); else shop(dt);
  }
  function busy() { return g.phase === 'pick' || g.phase === 'cut' || g.phase === 'hand'; }
  function bar() { var a = $('ask'), p = Math.max(0, g.left / g.order.limit); a.style.setProperty('--left', p.toFixed(3)); a.style.setProperty('--hot', p > 0.5 ? '#3fae5f' : p > 0.25 ? '#f0a02c' : '#e0413a'); }
  function face() { return { hat: land, smile: g.smile, blink: blink < 0 && !love, chew: chew ? (Math.floor(time * 7) % 2 ? 2 : 1) : 0, love: love > 0 }; }
  function shop(dt) {
    var c = st.ctx, o = g.order, mid = st.w / 2, ex = mid - col * 0.27, gx = mid + col * 0.26, size = Math.min(col * 0.225, (counter - 66) * 0.46), gs = Math.min(col * 0.24, (counter - 62) * 0.5), wait = busy(); bar();
    st.paint(); c.save(); if (shake > 0 && !calm()) c.translate(Math.sin(time * 70) * shake * 9, 0);
    c.save(); c.beginPath(); c.rect(0, 0, st.w, counter - 8); c.clip();
    var bob = calm() ? 0 : Math.sin(time * 2.4) * 1.6 - (love || happy ? Math.abs(Math.sin(time * 9)) * 6 : 0);
    A.put(c, D.eric(Math.round(size), face()), ex, counter - 8 - size * 0.98 + bob, 1);
    // the customer walks in, waits, and walks off happy or cross
    var gone = wait ? 0 : g.res && (g.res.kind === 'miss' || g.res.kind === 'late') ? K.ease(since, 0.1, 0.7) : K.ease(since, 1.3, 2.2), come = g.phase === 'pick' && !g.wrong.length && since < 0.4 ? 1 - K.ease(since, 0, 0.35) : 0;
    D.guest(c, o.who, gx + (gone + come) * (st.w - gx + gs), counter - 6, gs, happy ? 'happy' : 1 - g.left / o.limit, time); c.restore();
    if (!wait && gone > 0.1) $('ask').hidden = true;
    hearts = hearts.filter(function (h) { h.t += dt; if (h.t > 1.3) return false; if (h.t > 0) { c.globalAlpha = Math.min(1, 2.6 - h.t * 2); A.put(c, D.heart(44), h.x + Math.sin(h.t * 6 + h.x) * 6, h.y - h.t * 60, 0.6 + h.t * 0.4); c.globalAlpha = 1; } return true; });
    if (g.phase !== 'pick' && !(g.phase === 'result' && g.res.at === null) && !(g.phase === 'over' && g.res.at === null)) bench(c);
    fx.draw(c, dt); c.restore();
  }

  function label(c, text, x, y, size, color, back) { c.font = '900 ' + size + 'px ' + A.FONT; var w = c.measureText(text).width + size * 1.1; x = Math.max(w / 2 + 6, Math.min(st.w - w / 2 - 6, x)); K.box(c, x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.5); c.fillStyle = back || INK; c.fill(); c.fillStyle = color || '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 1); c.textBaseline = 'alphabetic'; }
  function bench(c) {
    var o = g.order, wheel = o.cut.shape === 'wheel', b = box, cx = b.x + b.w / 2, cy = b.y + b.h / 2, res = g.phase === 'cut' ? null : g.res, i, v, a;
    if (!res) { moved = R.moved(g); sway = R.sway(g); }
    var at = res ? res.at : cutAt(), hand = g.phase === 'hand', gap = !res ? 0 : hand ? K.ease(since, 0, 0.2) : 1, mine = o.right ? 1 : 0, fly = g.phase === 'result' && res.points ? K.ease(since, 0, 0.4) : 0, turn = R.tilt(g);
    if (g.phase === 'result' && !res.points) gap = K.ease(since, 0, 0.25);
    if (o.twists.indexOf('fade') >= 0 && !res) $('ask').classList.toggle('gone', g.cutT > 1.8); else $('ask').classList.remove('gone');
    // the piece they get flies over to the customer
    function piece(k, x, y) { if (k !== mine) return true; if (fly >= 1) return false; if (fly) { c.globalAlpha = 1 - fly * fly; c.translate((st.w / 2 + col * 0.26 - x) * fly, (counter - 70 - y) * fly); var q = 1 - fly * 0.6; c.translate(x, y); c.scale(q, q); c.translate(-x, -y); } return true; }
    c.save(); if (turn) { c.translate(cx, cy); c.rotate(turn); c.translate(-cx, -cy); }
    // the board under the cheese
    var bw = Math.min(st.w - 14, b.w + 46), by = b.y - 12, bh = b.h + 26;
    if (wheel) { A.D(c, cx, cy + 5, b.w / 2 + 17, 'rgba(70,35,10,.35)'); A.D(c, cx, cy, b.w / 2 + 17, INK); A.D(c, cx, cy, b.w / 2 + 13, '#e9b878'); A.ring(c, cx, cy, b.w / 2 + 7, 'rgba(120,65,20,.25)', 3); }
    else { K.box(c, cx - bw / 2, by + 6, bw, bh, 18); c.fillStyle = 'rgba(70,35,10,.35)'; c.fill(); K.box(c, cx - bw / 2, by, bw, bh, 18); c.fillStyle = '#e9b878'; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); for (i = 1; i < 4; i++) { c.fillStyle = 'rgba(120,65,20,.16)'; c.fillRect(cx - bw / 2 + 10, by + bh * i / 4, bw - 20, 2.5); } }
    c.save();
    if (wheel) {
      c.translate(cx, cy); c.rotate(moved * TURN);
      [0, 1].forEach(function (k) { var from = (k ? at : 0) * TURN - Math.PI / 2, to = (k ? 1 : at) * TURN - Math.PI / 2, m = (from + to) / 2; c.save(); if (k === mine && fly) { c.translate(-cx, -cy); if (!piece(k, cx, cy)) { c.restore(); return; } c.translate(cx, cy); } if (k === mine) c.translate(Math.cos(m) * gap * 15, Math.sin(m) * gap * 15); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, b.w, from, to); c.closePath(); c.clip(); c.drawImage(pic, -b.w / 2 - pic.pad, -b.w / 2 - pic.pad, pic.width / 2, pic.height / 2); if (k !== mine) { c.fillStyle = 'rgba(60,30,70,.26)'; c.beginPath(); c.arc(0, 0, b.w / 2 + 2, 0, 7); c.fill(); } c.restore(); });
      // the first edge is already there: straight up
      c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -b.w / 2 - 6); c.stroke(); A.D(c, 0, 0, 5, INK);
      if (o.marks) for (i = 1; i < 4; i++) { a = i / 4 * TURN; A.P(c, 'M' + Math.sin(a) * (b.w / 2 + 3) + ' ' + -Math.cos(a) * (b.w / 2 + 3) + ' L' + Math.sin(a) * (b.w / 2 + 14) + ' ' + -Math.cos(a) * (b.w / 2 + 14), null, INK, 4); }
      if (res && g.res.kind !== 'perfect') { a = res.best * TURN; c.setLineDash([7, 7]); A.P(c, 'M0 0 L' + Math.sin(a) * (b.w / 2 + 8) + ' ' + -Math.cos(a) * (b.w / 2 + 8), null, '#2f9e4e', 4.5); c.setLineDash([]); }
    } else {
      c.translate(b.x + moved * b.w, b.y);
      [0, 1].forEach(function (k) { var x0 = k ? at * b.w : -20, x1 = k ? b.w + 20 : at * b.w; c.save(); if (k === mine && fly) { c.translate(-b.x, -b.y); if (!piece(k, b.x + (x0 + x1) / 2, cy)) { c.restore(); return; } c.translate(b.x, b.y); } c.translate(k ? gap * 8 : -gap * 8, 0); if (x1 > x0) { c.beginPath(); c.rect(x0, -20, x1 - x0, b.h + 40); c.clip(); c.drawImage(pic, -pic.pad, -pic.pad, pic.width / 2, pic.height / 2); if (k !== mine) { c.fillStyle = 'rgba(60,30,70,.26)'; c.fill(D.outline(o.cut, b.w)); } } c.restore(); });
      if (o.marks) for (i = 1; i < 4; i++) A.P(c, 'M' + b.w * i / 4 + ' ' + (b.h + 3) + ' v' + (i === 2 ? 11 : 8), null, INK, 4);
      if (res && g.res.kind !== 'perfect') { v = res.best * b.w; c.setLineDash([7, 7]); A.P(c, 'M' + v + ' -8 V' + (b.h + 8), null, '#2f9e4e', 4.5); c.setLineDash([]); }
    }
    c.restore();
    if (!res) { veil(c, o, wheel, cx, cy); knifeAt(c, wheel, cx, cy); }
    c.restore();
    if (!res) {
      label(c, 'Whole: ' + grams(o.whole), cx, b.y - 30, 17, '#ffe27a');
      if (hint) help(c, wheel, cx, cy);
    } else {
      var leave = o.twists.indexOf('leave') >= 0, part = o.twists.indexOf('part') >= 0, got = leave ? o.whole - res.grams : res.grams, want = leave ? o.whole - res.want : res.want;
      label(c, (leave ? 'Left: ' : '') + grams(got) + (Math.round(got) === Math.round(want) ? '' : '  (' + (part ? o.text.split(' ')[0] + ' = ' : '') + grams(want) + ')'), cx, b.y - 30, 17, res.kind === 'miss' ? '#ffb0a0' : '#a6f0b0');
    }
  }
  function knifeAt(c, wheel, cx, cy) {
    var v = (slips() ? blade : knife) + sway, k; c.save();
    if (wheel) { c.translate(cx, cy); c.rotate(v * TURN + Math.PI); k = D.knife(box.w / 2 + 2); c.drawImage(k, -30, -4, k.width / 2, k.height / 2); }
    else { k = D.knife(box.h + 10); c.drawImage(k, box.x + v * box.w - 30, box.y - 10, k.width / 2, k.height / 2); }
    c.restore();
  }
  // The dark cave (a lamp follows the knife) and the steam from the kitchen: the same share of the cheese on every screen.
  function veil(c, o, wheel, cx, cy) {
    var b = box, i, x, y;
    if (o.twists.indexOf('dark') >= 0) {
      var r = b.w * 0.3, a = (knife + sway) * TURN; x = wheel ? cx + Math.sin(a) * b.w * 0.3 : b.x + knife * b.w; y = wheel ? cy - Math.cos(a) * b.w * 0.3 : cy;
      var p = K.pic('lamp' + Math.round(r), r * 2, r * 2, function (q) { q.fillStyle = 'rgba(28,18,48,.93)'; q.fillRect(0, 0, r * 2, r * 2); var m = q.createRadialGradient(r, r, r * 0.35, r, r, r); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-out'; q.fillStyle = m; q.fillRect(0, 0, r * 2, r * 2); });
      r = Math.round(r); x = Math.round(x); y = Math.round(y); var L = Math.floor(b.x - 30), T = Math.floor(b.y - 14), W = b.w + 60, H = b.h + 34; c.save(); K.box(c, L, T, W, H, 18); c.clip(); c.fillStyle = 'rgba(28,18,48,.93)'; c.fillRect(L, T, W, y - r - T); c.fillRect(L, y + r, W, T + H); c.fillRect(L, y - r, x - r - L, r * 2); c.fillRect(x + r, y - r, W * 2, r * 2); c.drawImage(p, x - r, y - r, r * 2, r * 2); c.restore();
    }
    if (o.twists.indexOf('sheep') >= 0) { var w = Math.max(90, b.w * 0.42), go = (g.t * 0.32 + o.phase) % 2, back = go > 1, f = back ? 2 - go : go; c.save(); c.translate(b.x + (f * 1.3 - 0.15) * b.w, cy + (calm() ? 0 : Math.abs(Math.sin(g.t * 9)) * -5)); if (back) c.scale(-1, 1); A.put(c, D.sheep(Math.round(w)), 0, 0, 1); c.restore(); }
    if (o.twists.indexOf('steam') >= 0) for (i = 0; i < 7; i++) { var t = (g.t * 0.17 + i / 7 + o.phase) % 1, s = b.w * (0.3 + 0.12 * A.rnd(i)); c.globalAlpha = Math.sin(t * Math.PI) * 0.95; A.put(c, D.puff(Math.round(b.w * 0.4)), b.x + b.w * (0.08 + 0.84 * ((A.rnd(i + 4) + t * 0.4) % 1)), b.y + b.h * (1 - t * 1.05), s / (b.w * 0.4)); } c.globalAlpha = 1;
  }
  function help(c, wheel, cx, cy) {
    if (down) return; if (EndlessKit.mouse) { EndlessKit.keys(c, st.w / 2, st.h - 46, ['←', '→', 'Space'], 0.9); return; }
    var k = Math.sin(time * 2.2) * 0.16 + 0.5; if (wheel) K.hand(c, cx + Math.sin(k * TURN) * box.w * 0.42, cy - Math.cos(k * TURN) * box.w * 0.42, 80, 1, 0.95); else K.hand(c, box.x + k * box.w, box.y + box.h + 8, 80, 1, 0.95);
  }

  // ---------- the dive ----------
  var bits = []; function floats() { if (!bits.length) R.WORLD.forEach(function (l, i) { bits.push(l.cheeses[i % 4]); }); return bits; }
  function wave(c, y, h, color, speed) { var d = 'M-20 ' + (st.h + 9), x; for (x = -20; x <= st.w + 30; x += 24) d += ' L' + x + ' ' + (y + Math.sin(x * 0.021 + time * speed) * h + Math.sin(x * 0.009 - time * speed * 0.6) * h * 0.7).toFixed(1); A.P(c, d + ' V' + (st.h + 9) + 'Z', color); }
  function swim(dt) {
    var c = st.ctx, sea = st.h * 0.3, w = Math.min(st.w, 700), x0 = (st.w - w) / 2, t = Math.min(1, since / 1.05), size = Math.min(66, st.h * 0.1), to = g.stamp.to; st.paint();
    // above the surface: the sky and the country on its way
    c.fillStyle = D.LOOK[to.id][0]; c.fillRect(0, 0, st.w, sea + 20); A.at(c, st.w / 2 + w * 0.27, sea + 6, Math.min(0.95, sea / 160), D.mark[to.id]);
    wave(c, sea, 5, '#fff0a8', 1.6); wave(c, sea + 9, 6, '#ffd957', -1.3);
    floats().forEach(function (ch, i) { var y = sea + 40 + A.rnd(i) * (st.h - sea - 60), x = ((A.rnd(i + 9) * (st.w + 120) - time * (16 + 20 * A.rnd(i + 3))) % (st.w + 120) + st.w + 120) % (st.w + 120) - 60; c.globalAlpha = 0.5; var p = D.icon(ch, 116), k = 0.25; c.save(); c.translate(x, y + Math.sin(time + i) * 6); c.rotate(Math.sin(time * 0.7 + i) * 0.3); c.drawImage(p, -p.width * k / 2, -p.height * k / 2, p.width * k, p.height * k); c.restore(); c.globalAlpha = 1; });
    for (var i = 0; i < 12; i++) { var up = (time * (0.12 + 0.1 * A.rnd(i)) + A.rnd(i + 20)) % 1; A.ring(c, A.rnd(i + 50) * st.w, st.h - up * (st.h - sea - 20), 4 + 7 * A.rnd(i + 70), 'rgba(255,255,255,.6)', 2.5); }
    var x, y, rot;
    if (t < 1) { x = x0 + w * (0.05 + t * 0.35); y = sea + 30 - Math.sin(t * Math.PI) * sea * 0.62; rot = -0.6 + t * 2.4; } else { var u = since - 1.05; x = x0 + w * 0.4 + Math.sin(u * 0.7) * w * 0.07; y = sea + size * 0.9 + Math.sin(u * 2) * 5; rot = Math.sin(u * 1.4) * 0.12; if (g.stamp && !g.stamp.splash) { g.stamp.splash = true; fx.burst(x, sea, 34, ['#ffe27a', '#fff', '#ffc93c'], 380, 7, 620); } }
    c.save(); c.translate(x, y); c.rotate(rot); A.put(c, D.eric(Math.round(size), { smile: 5, dive: true }), 0, 0, 1); c.restore(); if (t >= 1) wave(c, sea + 10, 6, 'rgba(255,214,80,.24)', -1.3);
    fx.draw(c, dt);
  }

  // ---------- the title: Eric at his counter, a new country now and then ----------
  function title() {
    var c = st.ctx, y = titleY(), top = $('title').querySelector('h1').getBoundingClientRect().bottom, room = y - top, size = Math.min(st.w * 0.36, Math.max(60, room * 0.47), 190), turn = Math.floor(since / 3.2) % R.WORLD.length, id = R.WORLD[turn].id, i;
    if (id !== land) { land = id; paint(); }
    st.paint(); var jump = calm() ? 0 : Math.max(0, 1 - (since % 3.2) * 3) * 10;
    c.save(); c.beginPath(); c.rect(0, 0, st.w, y - 8); c.clip(); A.put(c, D.eric(Math.round(size), { hat: land, smile: 3 + Math.floor(since / 1.6) % 3, blink: blink < 0 }), st.w / 2, y - 8 - size * 0.98 - jump + Math.sin(time * 2.2) * 2, 1); c.restore();
    var list = R.WORLD[turn].cheeses, w = Math.min(96, st.w * 0.23), gap = Math.min(150, st.w / 4); for (i = 0; i < 4; i++) { var p = D.icon(list[i], 116), k = w / p.width; c.drawImage(p, st.w / 2 + (i - 1.5) * gap - w / 2, y - 4 - p.height * k + (i === 0 || i === 3 ? 0 : 24), w, p.height * k); }
    c.drawImage(K.pic('shade', 4, 200, function (q) { q.fillStyle = A.lin(q, 0, 200, 'rgba(110,50,10,0)', 'rgba(110,50,10,.6)'); q.fillRect(0, 0, 4, 200); }), 0, st.h - 260, st.w, 260);
  }

  // ---------- the cheese book ----------
  function book() {
    var list = $('bookList'); list.textContent = ''; $('bookSay').textContent = known() ? 'Tap a cheese and I will tell you all about it!' : 'Sell a cheese and it goes in the book!';
    R.WORLD.forEach(function (l) {
      list.appendChild(el('h3', l.name)); var row = el('div', '', 'row');
      l.cheeses.forEach(function (ch) {
        var have = !!kit.own.book[ch.id], b = el('button', '', have ? '' : 'hid'), src = D.icon(ch, 116), c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); b.appendChild(c); b.appendChild(el('span', have ? ch.name : '?')); if (!have) b.setAttribute('aria-label', 'A cheese you have not sold yet');
        b.addEventListener('click', function () { [].forEach.call(list.querySelectorAll('.on'), function (q) { q.classList.remove('on'); }); b.classList.add('on'); $('bookSay').textContent = have ? ch.name + ': ' + ch.fact : 'Not sold yet. Find it in ' + l.name + '!'; }); row.appendChild(b);
      });
      list.appendChild(row);
    });
    K.show('book'); $('book').scrollTop = 0;
  }
  $('bookBtn').addEventListener('click', book); $('bookClose').addEventListener('click', kit.home);

  // ---------- moving pictures before the first round ----------
  function film(then) {
    ShowMe.first({ key: 'saycheese.intro', secs: 7, skipAt: { left: 10, top: 62 }, then: then, script: function* (h) {      // a seed whose first customer wants half a block of Cheddar
      reset(99); mode = 'film'; arrive(); var o = g.order, best = R.best(o);
      function spot(v) { return o.cut.shape === 'wheel' ? { x: box.x + box.w / 2 + Math.sin(v * TURN) * box.w * 0.42, y: box.y + box.h / 2 - Math.cos(v * TURN) * box.w * 0.42 } : { x: box.x + v * box.w, y: box.y + box.h + 4 }; }
      yield 0.5; h.ring($('ask'), 1.2); yield 1; yield h.go($('picks').children[o.pick], 0.6); yield h.tap(function () { choose(o.pick); }); h.ring($('ask'), 1.3); yield 0.7;
      yield h.go(spot(0.08), 0.4); h.press(true); var t = 0; yield function (dt) { t += dt; knife = 0.08 + (best - 0.08) * ShowMe.soft(t / 1.3); h.at(spot(knife)); return t > 1.6; };
      knife = best; h.press(false); slash(); yield 0.5; yield h.go($('serve'), 0.4); yield h.tap(serve); h.hide(); yield 1.7;
    } });
  }

  R.WORLD.forEach(function (_, i) { D.guestHead(i); }); for (var w = 0; w < 20; w++) D.guestHead(w);
  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, box: function () { return box; }, set: function (n, seed) { reset(seed || g.seed); g.n = n; g.order = R.order(g.seed, n); g.left = g.order.limit; g.events = []; mode = 'play'; arrive(); }, choose: choose, aim: function (v) { knife = v; }, slash: slash, serve: serve, onward: onward };
})();
