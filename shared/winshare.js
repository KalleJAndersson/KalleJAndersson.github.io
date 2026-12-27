/* 📣 Share your win: a picture to send to friends, with a link straight to the game: "Can you beat me?"
 *
 * Loaded by shared/mailbox.js in every game. WinShare.open(what) shows the picture with a Share button (the
 * phone's own share sheet), and Copy link / Save picture for computers. It opens from
 *   - the 📣 tab beside 🎮 More games when a round ends (shared/moregames.js),
 *   - the Share buttons of the 🏆 board and the daily run,
 *   - the trophy shelf, for a title, a creature of the week, a cup or a first place.
 *
 * The link is the friends link of the 🏆 board with the sender's name in vs: opening it adds the sender to the
 * friend's own board (shared/leaderboard.js) and tells the friend what to beat: "KalleKing got 36 ⭐. Can you beat
 * it?" When the friend's best passes it they hear about it, and can send one back.
 * Saved: "lb.vs.<game>" = { name, best, won, told }, written by leaderboard.js. */
(function (root) {
  'use strict';
  var doc = root.document;
  var ARCADE = 'https://peasant-s-bargain.github.io/arcade/';
  var W = 1080, H = 1350;
  var me = doc.currentScript, HERE = me && me.src ? me.src.replace(/winshare\.js.*$/, '') : '/shared/';
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(root.location.pathname) || [])[1] || '';
  function sv() { return /^sv/i.test(doc.documentElement.lang || ''); }
  function T(en, s) { return sv() ? s : en; }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* private mode */ } return null; }

  // ---------- the picture ----------
  var FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", "Trebuchet MS", system-ui, sans-serif';
  var pixel = null;
  function font() {
    if (!pixel) {
      var f = root.FontFace ? new root.FontFace('VBSilk', 'url(' + HERE + 'silkscreen.woff2)') : null;
      pixel = f ? f.load().then(function () { doc.fonts.add(f); }, function () {}) : Promise.resolve();
    }
    return pixel;
  }
  function image(src) {
    return new Promise(function (done) {
      if (!src) { done(null); return; }
      var i = new Image();
      i.onload = function () { done(i); };
      i.onerror = function () { done(null); };
      i.src = src;
    });
  }
  function svg(markup) {
    return image('data:image/svg+xml,' + encodeURIComponent(markup.replace(/^<svg/, '<svg width="800" height="800"' + (/xmlns=/.test(markup) ? '' : ' xmlns="http://www.w3.org/2000/svg"'))));
  }
  function box(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  // One line of text in the middle, made smaller until it fits. rim: colour of the thick edge.
  function line(c, text, y, size, fill, rim, face, max) {
    do { c.font = (face ? '400 ' : '900 ') + size + 'px ' + (face || FONT); size -= 2; } while (c.measureText(text).width > (max || W - 130) && size > 24);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (rim) {
      c.strokeStyle = rim; c.lineWidth = size * 0.22; c.strokeText(text, W / 2, y + size * 0.07); c.strokeText(text, W / 2, y);
    }
    c.fillStyle = fill; c.fillText(text, W / 2, y);
  }

  // o: { game (folder, for its picture), art (an <svg> text or an emoji), pet (<svg> of a creature),
  //      name, big, sub, ribbon, ask }
  function draw(canvas, o) {
    return Promise.all([o.game && !o.art ? image('/planner/thumbs/' + o.game + '.jpg') : null, /^<svg/.test(o.art || '') ? svg(o.art) : null, o.pet ? svg(o.pet) : null, font()]).then(function (got) {
      var c = canvas.getContext('2d'), i, a;
      canvas.width = W; canvas.height = H;
      var bg = c.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#ff6db4'); bg.addColorStop(0.5, '#b0237e'); bg.addColorStop(1, '#3b1f8f');
      c.fillStyle = bg; c.fillRect(0, 0, W, H);
      // Sun rays from behind the picture
      c.save(); c.translate(W / 2, 470); c.fillStyle = 'rgba(255,255,255,.09)';
      for (i = 0; i < 16; i++) { a = i * Math.PI / 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(1300 * Math.cos(a), 1300 * Math.sin(a)); c.lineTo(1300 * Math.cos(a + 0.2), 1300 * Math.sin(a + 0.2)); c.fill(); }
      c.restore();
      // Confetti, the same every time
      var paint = ['#fff36b', '#29c4f0', '#8fd400', '#ff9a1f', '#ffffff'];
      for (i = 0; i < 46; i++) {
        if ((i * 263 + 60) % 1130 > 770 && Math.abs((i * 397) % W - W / 2) < 440) continue; // not behind the words
        c.save(); c.translate((i * 397) % W, (i * 263 + 60) % 1130); c.rotate(i); c.fillStyle = paint[i % 5]; c.globalAlpha = 0.85;
        c.fillRect(-9, -5, 18, 10); c.restore();
      }
      line(c, '★ VB ARCADE', 74, 56, '#fff36b', '#7a0f4b', 'VBSilk, monospace');

      if (got[0]) { // the game's own picture, like a photo on a table
        c.save(); c.translate(W / 2, 445); c.rotate(-0.025);
        c.shadowColor = 'rgba(20,0,50,.45)'; c.shadowBlur = 44; c.shadowOffsetY = 20;
        c.fillStyle = '#fff'; box(c, -465, -300, 930, 600, 44); c.fill();
        c.shadowColor = 'transparent';
        box(c, -447, -282, 894, 564, 30); c.clip();
        c.drawImage(got[0], -451, -282, 902, 564);
        c.restore();
      } else if (o.art) {
        var glow = c.createRadialGradient(W / 2, 440, 60, W / 2, 440, 330);
        glow.addColorStop(0, '#fffbd9'); glow.addColorStop(0.75, '#ffe27a'); glow.addColorStop(1, 'rgba(255,226,122,0)');
        c.fillStyle = glow; c.fillRect(0, 100, W, 700);
        if (got[1]) c.drawImage(got[1], W / 2 - 290, 150, 580, 580);
        else { c.font = '360px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2a2470'; c.fillText(o.art, W / 2, 455); }
      }
      if (got[2]) c.drawImage(got[2], W - 290, 545, 260, 260);

      line(c, o.name, 818, 62, '#ffffff', '#5a1460');
      if (o.ribbon) line(c, o.ribbon, 882, 40, '#ffd9ee', null);
      line(c, o.big, o.ribbon ? 982 : 950, 128, '#fff36b', '#5a1460');
      if (o.sub) line(c, o.sub, o.ribbon ? 1078 : 1060, 42, '#ffffff', null);

      c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 24; c.shadowOffsetY = 10;
      var go = c.createLinearGradient(0, 1140, 0, 1270); go.addColorStop(0, '#a4e635'); go.addColorStop(1, '#5fb000');
      c.fillStyle = go; box(c, 130, 1140, W - 260, 126, 63); c.fill(); c.restore();
      line(c, o.ask, 1205, 60, '#ffffff', '#3f7d00', null, W - 340);
      line(c, o.where, 1310, 30, '#e6dcff', null);
    });
  }

  // ---------- the sheet ----------
  var CSS = '.ws-ov{position:fixed;inset:0;z-index:9400;background:rgba(20,10,45,.8);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;font:16px/1.35 system-ui,-apple-system,Segoe UI,sans-serif}' +
    '.ws-card{position:relative;box-sizing:border-box;width:100%;max-width:370px;max-height:96vh;overflow:auto;padding:12px;border-radius:20px;background:#fffdf7;color:#2a2470;text-align:center}' +
    '.ws-card canvas{display:block;width:auto;max-width:100%;max-height:calc(96vh - 150px);margin:0 auto;border-radius:12px;aspect-ratio:4/5}' +
    // Undo the game's own <button> look.
    '.ws-ov button{box-shadow:none;transform:none;text-shadow:none;letter-spacing:0;margin:0;min-width:0;min-height:0;text-transform:none;cursor:pointer}' +
    '.ws-ov .ws-x{position:absolute;z-index:1;top:18px;right:18px;display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:40px;height:40px;padding:0;border:2px solid #fff;border-radius:50%;background:#2a2470;color:#fff;font:18px/1 system-ui,sans-serif}' +
    '.ws-ov .ws-go{display:block;width:100%;margin-top:10px;padding:13px;border:0;border-radius:99px;background:#3f8500;color:#fff;font:700 18px/1.2 system-ui,sans-serif}' +
    '.ws-two{display:flex;gap:8px;margin-top:8px}' +
    '.ws-two button{flex:1;padding:10px 6px;border:2px solid #cfc7ee;border-radius:99px;background:#fff;color:#2a2470;font:700 14px/1.2 system-ui,sans-serif}' +
    '.ws-ov button:focus-visible{outline:3px solid #2f7bff;outline-offset:2px}' +
    '.ws-vs{position:fixed;left:50%;top:calc(max(10px,env(safe-area-inset-top)));transform:translateX(-50%);z-index:9240;box-sizing:border-box;width:max-content;max-width:94vw;padding:9px 18px;border:3px solid #ff53a6;border-radius:22px;background:#fff36b;color:#2a2470;font:700 16px/1.25 system-ui,-apple-system,Segoe UI,sans-serif;text-align:center;box-shadow:0 4px 16px rgba(0,0,0,.4);pointer-events:none;transition:opacity .5s}';
  var styled = false, ov = null;
  function style() { if (styled) return; styled = true; var s = el('style'); s.textContent = CSS; doc.head.appendChild(s); }
  function close() { if (ov) { ov.remove(); ov = null; } }

  // o: what draw() takes, and { link, text }. more: a promise of things to add to the picture when they are known.
  function open(o, more) {
    close(); style();
    var mine = ov = el('div', 'ws-ov'), card = el('div', 'ws-card'), x = el('button', 'ws-x', '✕'), canvas = el('canvas'), file = null, blob = null;
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', T('Share your win', 'Dela din vinst'));
    // Games listen for taps and keys on the whole page: keep the sheet's own to itself.
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'keydown', 'keyup'].forEach(function (ev) {
      ov.addEventListener(ev, function (e) { e.stopPropagation(); if (e.key === 'Escape') close(); });
    });
    ov.addEventListener('click', function (e) { e.stopPropagation(); if (e.target === ov) close(); });
    x.type = 'button'; x.setAttribute('aria-label', T('Close', 'Stäng')); x.addEventListener('click', close);
    canvas.width = W; canvas.height = H;
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', [o.name, o.ribbon, o.big, o.sub].filter(Boolean).join(', '));
    o.where = o.link.replace(/^https?:\/\//, '').replace(/[#?].*$/, '').replace(/\/$/, '');
    var message = o.text + '\n' + o.link;
    // The short link is asked for right away, so it is there when the button is pressed. fn: what to do once it is.
    function linked(fn) {
      var M = root.Mailbox, use = function (link) { message = o.text + '\n' + link; fn(); };
      if (M && M.shorten) M.shorten(o.link, use); else use(o.link);
    }
    linked(function () {});

    // The picture is made before the button is pressed: phones only open their share sheet right on a tap.
    function paint() {
      return draw(canvas, o).then(function () {
        return new Promise(function (done) { canvas.toBlob(function (b) {
          blob = b;
          try { file = new File([b], 'vb-arcade.jpg', { type: 'image/jpeg' }); } catch (e) { file = null; }
          done();
        }, 'image/jpeg', 0.9); });
      });
    }
    var first = paint();
    if (more) more.then(function (add) { if (ov !== mine || !add) return; Object.assign(o, add); first.then(paint); }, function () {});

    var copy = el('button', '', T('🔗 Copy link', '🔗 Kopiera länk')), save = el('button', '', T('💾 Save picture', '💾 Spara bild')), two = el('div', 'ws-two');
    copy.type = save.type = 'button';
    function copied(b) {
      var ok = function () { b.textContent = T('✓ Copied!', '✓ Kopierat!'); }, no = function () { root.prompt(T('Copy:', 'Kopiera:'), message); };
      if (root.navigator.clipboard) root.navigator.clipboard.writeText(message).then(ok, no); else no();
    }
    copy.addEventListener('click', function () { linked(function () { copied(copy); }); });
    save.addEventListener('click', function () {
      if (!blob) return;
      var a = el('a'); a.href = URL.createObjectURL(blob); a.download = 'vb-arcade.jpg';
      doc.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    });
    card.appendChild(x); card.appendChild(canvas);
    if (root.navigator.share) {
      var go = el('button', 'ws-go', T('📣 Share', '📣 Dela'));
      go.type = 'button';
      go.addEventListener('click', function () { linked(function () {
        // The link goes in the text: some apps drop a separate link when there is a picture.
        var full = file ? { files: [file], text: message } : null;
        var can = full && root.navigator.canShare && root.navigator.canShare(full);
        root.navigator.share(can ? full : { text: message }).catch(function () { /* changed their mind */ });
      }); });
      card.appendChild(go);
    }
    two.appendChild(copy); two.appendChild(save); card.appendChild(two);
    ov.appendChild(card); doc.body.appendChild(ov);
    x.focus({ preventScroll: true });
  }

  // ---------- what to share ----------
  function name() { return (root.Mailbox && root.Mailbox.nameMe()) || ls('lb.name') || T('A player', 'En spelare'); }
  function need(file, name) { // another shared script, unless it is here already
    if (root[name]) return Promise.resolve();
    return new Promise(function (done) {
      var s = el('script'); s.src = HERE + file; s.onload = s.onerror = done; doc.head.appendChild(s);
    });
  }
  function creature() { // this week's, when it is won
    try {
      var C = root.Creatures, d = new Date(), two = function (n) { return (n < 10 ? '0' : '') + n; };
      var week = C.weekOf(d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate())), pets = JSON.parse(ls('mb.pets')) || [];
      return pets.indexOf(week) >= 0 ? C.draw(week, false) : '';
    } catch (e) { return ''; }
  }
  // The best score of this game, or null while there is none.
  function mine() { return root.Leaderboard && root.Leaderboard.mine ? root.Leaderboard.mine() : null; }

  // This week's creature, and the place in the world and a title in one of the arcade's categories when the mailbox tells.
  function extras() {
    var L = root.Leaderboard, M = root.Mailbox, out = {};
    var place = L.place('best').then(function (st) { if (st && st.n) out.sub = L.rules.verdict(st, { word: 'good', sv: sv() }); });
    var titles = !M || !M.live() ? null : need('titles.js', 'Titles').then(function () { return fetch(M.url + '/ranking?cid=' + encodeURIComponent(M.cid())); }).then(function (r) { return r.ok ? r.json() : null; }).then(function (r) {
      var t = ((r && r.titles) || []).filter(function (x) { return x.mine; }).sort(function (a, b) { return b.points - a.points; })[0];
      if (t) out.ribbon = root.Titles.icon(t.category) + ' ' + root.Titles.name(t.category);
    });
    return Promise.all([place, titles, need('creatures.js', 'Creatures').then(function () { out.pet = creature(); })].map(function (p) { return Promise.resolve(p).catch(function () {}); })).then(function () { return out; });
  }

  // link: another link than the one with only the player on it (the 🏆 board sends everyone it knows).
  function score(link) {
    var m = mine();
    if (!m) return false;
    open({ game: GAME, name: name(), big: m.text, sub: m.title, ask: T('Can you beat me?', 'Kan du slå mig?'), link: link || m.link,
      text: T('I got ' + m.text + ' in ' + m.title + '. Can you beat me?', 'Jag fick ' + m.text + ' i ' + m.title + '. Kan du slå mig?') }, extras());
    return true;
  }
  // A finished daily run (shared/daily.js).
  function daily(title, date, points, streak) {
    var m = mine(), text = points + T(' points', ' poäng');
    open({ game: GAME, name: name(), big: text, sub: '📅 ' + date + (streak > 1 ? ' · 🔥 ' + streak + T(' days in a row', ' dagar i rad') : ''),
      ask: T('Can you beat me?', 'Kan du slå mig?'), link: m ? m.link : root.location.origin + root.location.pathname,
      text: T('I got ' + text + ' in today\'s ' + title + ' (' + date + '). Can you beat me?', 'Jag fick ' + text + ' i dagens ' + title + ' (' + date + '). Kan du slå mig?') }, need('creatures.js', 'Creatures').then(function () { return { pet: creature() }; }));
  }
  // From the trophy shelf. o: { art or game, big, sub, link }
  function trophy(o) {
    open({ game: o.game, art: o.art, name: name(), big: o.big, sub: o.sub, ask: o.ask || 'Can you beat me?', link: o.link || ARCADE, text: o.text });
  }

  // ---------- "KalleKing got 36 ⭐. Can you beat it?" ----------
  var banner = null;
  function say(text, ms) {
    if (banner) banner.remove();
    style();
    var b = banner = el('div', 'ws-vs', text);
    b.setAttribute('role', 'status');
    doc.body.appendChild(b);
    var gone = function () { b.style.opacity = '0'; setTimeout(function () { b.remove(); }, 500); };
    setTimeout(gone, ms);
  }
  function versus() {
    var v = null, L = root.Leaderboard;
    try { v = JSON.parse(ls('lb.vs.' + GAME)); } catch (e) { /* none */ }
    if (!v || !L || v.told === (v.won ? 2 : 1)) return;
    var got = v.name + T(' got ', ' fick ') + L.showBest(GAME, v.best, sv());
    if (v.won) say(v.told ? '🎉 ' + T('You beat ' + v.name + '!', 'Du slog ' + v.name + '!') : got + '. ' + T('You are ahead!', 'Du leder!'), 5000);
    else say('⚔️ ' + got + '. ' + T('Can you beat it?', 'Kan du slå det?'), 9000);
    v.told = v.won ? 2 : 1;
    ls('lb.vs.' + GAME, JSON.stringify(v));
  }
  doc.addEventListener('vb-vs', versus);

  root.WinShare = { open: open, score: score, daily: daily, trophy: trophy, ready: function () { return !!mine(); }, close: close };
  if (doc.readyState === 'complete') versus(); else root.addEventListener('load', versus);
})(window);
