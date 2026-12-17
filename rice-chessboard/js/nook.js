/*
 * Nook: "start empty and make it your own".
 *
 * A small room that starts bare. Playing the game unlocks furniture, and the
 * player chooses the name, the wall and floor colours and where every piece
 * goes, so no two rooms look alike. The same file is copied into each game
 * that has a room; each game only adds a Nook.mount({...}) call in index.html.
 *
 * The room reads the game's own save (read only) to see how far the player
 * has come, and keeps the best value it has seen, so a prestige reset or a
 * new season never takes furniture away. It never changes the game's save.
 */
(function (root) {
  'use strict';
  if (root.Nook) return;

  var COLS = 6, ROWS = 5;
  var WALLS = ['#efe3cf', '#d9e8d4', '#d6e3ef', '#f1d6d6', '#e4d8ef', '#5a4a3f'];
  var FLOORS = ['#b98a5e', '#8c6a4f', '#d8c3a0', '#9fae8a', '#a6a6ad', '#c99a7d'];
  var TEXT = {
    en: { empty: 'Empty! Pick a piece below, then tap the room.', next: 'Next', newPiece: 'New for your room!', close: 'Close', room: 'Your room', all: 'Everything unlocked!' },
    sv: { empty: 'Tomt! Välj en sak nedan och tryck i rummet.', next: 'Nästa', newPiece: 'Nytt till ditt rum!', close: 'Stäng', room: 'Ditt rum', all: 'Allt är upplåst!' }
  };

  // Pure helpers, also used by tests.
  function unlocked(items, best) { return items.filter(function (it) { return best >= it.at; }); }
  function nextItem(items, best) {
    var rest = items.filter(function (it) { return best < it.at; });
    return rest.length ? rest[0] : null;
  }
  function blankRoom() { return { name: '', wall: 0, floor: 0, cells: {}, seen: [], best: 0 }; }

  function load(key) {
    try {
      var o = JSON.parse(root.localStorage.getItem(key));
      if (o && typeof o === 'object' && o.cells) return Object.assign(blankRoom(), o);
    } catch (e) { /* fresh room */ }
    return blankRoom();
  }
  function store(key, room) { try { root.localStorage.setItem(key, JSON.stringify(room)); } catch (e) { /* private mode */ } }

  function readSave(key) {
    try { return JSON.parse(root.localStorage.getItem(key)) || null; } catch (e) { return null; }
  }

  function css() {
    if (document.getElementById('nook-css')) return;
    var st = document.createElement('style');
    st.id = 'nook-css';
    st.textContent = [
      '.nook-btn{position:fixed;z-index:15;width:46px;height:46px;border-radius:50%;border:3px solid #fff;background:#f3c86b;font-size:24px;line-height:1;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.35);padding:0}',
      '.nook-btn .nook-dot{position:absolute;top:-2px;right:-2px;width:14px;height:14px;border-radius:50%;background:#e2483d;border:2px solid #fff;display:none}',
      '.nook-btn.has-new .nook-dot{display:block}',
      '.nook-btn.pulse{animation:nookPulse .9s ease 3}',
      '@keyframes nookPulse{50%{transform:scale(1.25)}}',
      '.nook-toast{position:fixed;z-index:9001;background:#fff;color:#333;border-radius:14px;padding:8px 12px;font:600 15px system-ui,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.3);pointer-events:none;transition:opacity .4s}',
      '.nook-ov{position:fixed;inset:0;z-index:9002;background:rgba(20,16,12,.72);display:flex;align-items:center;justify-content:center;padding:10px;box-sizing:border-box}',
      '.nook-card{background:#fffaf1;color:#3b2f26;border-radius:18px;width:100%;max-width:460px;max-height:100%;overflow:auto;padding:12px;box-sizing:border-box;font:15px system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.4)}',
      '.nook-head{display:flex;gap:8px;align-items:center;margin-bottom:8px}',
      '.nook-name{flex:1;font:700 18px system-ui,sans-serif;border:none;border-bottom:2px dashed #d9c7ab;background:transparent;color:inherit;padding:4px 2px;min-width:0}',
      '.nook-x{width:40px;height:40px;border-radius:50%;border:none;background:#eadcc6;font-size:20px;cursor:pointer}',
      '.nook-room{position:relative;border-radius:12px;overflow:hidden;display:grid;grid-template-columns:repeat(' + COLS + ',1fr);aspect-ratio:' + COLS + '/' + ROWS + ';border:3px solid #6b5544}',
      '.nook-cell{display:flex;align-items:center;justify-content:center;font-size:min(9vw,40px);cursor:pointer;user-select:none;position:relative;z-index:1}',
      '.nook-cell:hover{background:rgba(255,255,255,.18)}',
      '.nook-hint{position:absolute;left:0;right:0;bottom:8px;text-align:center;font-weight:600;color:#fff;text-shadow:0 1px 3px #000;pointer-events:none;z-index:2;padding:0 8px}',
      '.nook-row{display:flex;gap:6px;align-items:center;margin-top:8px;flex-wrap:wrap}',
      '.nook-sw{width:28px;height:28px;border-radius:8px;border:3px solid transparent;cursor:pointer;padding:0}',
      '.nook-sw.on{border-color:#3b2f26}',
      '.nook-lbl{font-size:20px;width:26px;text-align:center}',
      '.nook-tray{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-top:10px}',
      '.nook-it{aspect-ratio:1;border-radius:12px;border:3px solid #e4d5bd;background:#fff;font-size:26px;cursor:pointer;padding:0;position:relative}',
      '.nook-it.sel{border-color:#e08a2c;background:#ffe9c7}',
      '.nook-it.used{opacity:.35}',
      '.nook-it.lock{filter:grayscale(1) brightness(.6);opacity:.45;cursor:default}',
      '.nook-it.lock::after{content:"🔒";position:absolute;right:1px;bottom:0;font-size:12px;filter:none}',
      '.nook-next{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px}',
      '.nook-bar{flex:1;height:10px;border-radius:6px;background:#eadcc6;overflow:hidden}',
      '.nook-bar i{display:block;height:100%;background:#7bb661}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /*
   * cfg: {
   *   key:      localStorage key for the room,
   *   title:    { en, sv } default room name shown as placeholder,
   *   items:    [{ id, icon, at }] in unlock order (at = progress needed),
   *   progress: function () -> number, read from the game's own save,
   *   lang:     function () -> 'en' | 'sv' (optional),
   *   pos:      { left|right, top|bottom } CSS for the button (optional)
   * }
   */
  function mount(cfg) {
    css();
    var room = load(cfg.key);
    var selected = null;
    var lang = function () { var l = cfg.lang ? cfg.lang() : 'en'; return TEXT[l] ? l : 'en'; };
    var t = function (k) { return TEXT[lang()][k]; };

    var btn = document.createElement('button');
    btn.className = 'nook-btn';
    btn.setAttribute('aria-label', 'Room');
    btn.innerHTML = '🏠<span class="nook-dot"></span>';
    var pos = cfg.pos || { left: '12px', bottom: '12px' };
    Object.keys(pos).forEach(function (k) { btn.style[k] = pos[k]; });
    document.body.appendChild(btn);

    var ov = null;

    function best() {
      var p = 0;
      try { p = Number(cfg.progress()) || 0; } catch (e) { p = 0; }
      if (p > room.best) { room.best = p; store(cfg.key, room); }
      return room.best;
    }

    function check(first) {
      var have = unlocked(cfg.items, best());
      var fresh = have.filter(function (it) { return room.seen.indexOf(it.id) < 0; });
      btn.classList.toggle('has-new', fresh.length > 0);
      if (fresh.length && !first) {
        btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse');
        toast(t('newPiece') + ' ' + fresh.map(function (it) { return it.icon; }).join(' '));
      }
      if (ov) draw();
    }
    var announced = {};
    function toast(text) {
      if (announced[text]) return;
      announced[text] = true;
      var el = document.createElement('div');
      el.className = 'nook-toast';
      el.textContent = text;
      var r = btn.getBoundingClientRect();
      el.style.left = Math.max(8, Math.min(window.innerWidth - 260, r.left)) + 'px';
      el.style.top = (r.top > 80 ? r.top - 48 : r.bottom + 8) + 'px';
      document.body.appendChild(el);
      setTimeout(function () { el.style.opacity = '0'; }, 2600);
      setTimeout(function () { el.remove(); }, 3100);
    }

    function open() {
      if (ov) return;
      ov = document.createElement('div');
      ov.className = 'nook-ov';
      ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
      document.body.appendChild(ov);
      draw();
    }
    function close() {
      if (!ov) return;
      unlocked(cfg.items, room.best).forEach(function (it) { if (room.seen.indexOf(it.id) < 0) room.seen.push(it.id); });
      store(cfg.key, room);
      ov.remove(); ov = null; selected = null;
      check(true);
    }

    function draw() {
      var have = unlocked(cfg.items, room.best);
      var used = {};
      Object.keys(room.cells).forEach(function (c) { used[room.cells[c]] = true; });
      ov.innerHTML = '';
      var card = el('div', 'nook-card');
      ov.appendChild(card);

      var head = el('div', 'nook-head');
      var name = el('input', 'nook-name');
      name.maxLength = 24;
      name.value = room.name;
      name.placeholder = (cfg.title && cfg.title[lang()]) || t('room');
      name.addEventListener('input', function () { room.name = name.value; store(cfg.key, room); });
      var x = el('button', 'nook-x'); x.textContent = '✕'; x.setAttribute('aria-label', t('close'));
      x.addEventListener('click', close);
      head.appendChild(name); head.appendChild(x);
      card.appendChild(head);

      var rm = el('div', 'nook-room');
      rm.style.background = 'linear-gradient(' + WALLS[room.wall] + ' 0 40%, #6b5544 40% calc(40% + 4px), ' + FLOORS[room.floor] + ' calc(40% + 4px))';
      for (var i = 0; i < COLS * ROWS; i++) {
        (function (i) {
          var c = el('div', 'nook-cell');
          var id = room.cells[i];
          var it = id && cfg.items.filter(function (q) { return q.id === id; })[0];
          c.textContent = it ? it.icon : '';
          c.addEventListener('click', function () {
            if (room.cells[i]) delete room.cells[i];          // tap a piece to put it back
            else if (selected && !used[selected]) { room.cells[i] = selected; selected = null; }
            store(cfg.key, room);
            draw();
          });
          rm.appendChild(c);
        })(i);
      }
      if (!Object.keys(room.cells).length) {
        var hint = el('div', 'nook-hint'); hint.textContent = t('empty'); rm.appendChild(hint);
      }
      card.appendChild(rm);

      [['🧱', WALLS, 'wall'], ['🟫', FLOORS, 'floor']].forEach(function (row) {
        var r = el('div', 'nook-row');
        var l = el('span', 'nook-lbl'); l.textContent = row[0]; r.appendChild(l);
        row[1].forEach(function (col, n) {
          var b = el('button', 'nook-sw' + (room[row[2]] === n ? ' on' : ''));
          b.style.background = col;
          b.addEventListener('click', function () { room[row[2]] = n; store(cfg.key, room); draw(); });
          r.appendChild(b);
        });
        card.appendChild(r);
      });

      var tray = el('div', 'nook-tray');
      cfg.items.forEach(function (it) {
        var open = have.indexOf(it) >= 0;
        var b = el('button', 'nook-it' + (!open ? ' lock' : used[it.id] ? ' used' : '') + (selected === it.id ? ' sel' : ''));
        b.textContent = it.icon;
        if (open && !used[it.id]) b.addEventListener('click', function () { selected = selected === it.id ? null : it.id; draw(); });
        tray.appendChild(b);
      });
      card.appendChild(tray);

      var nx = nextItem(cfg.items, room.best);
      var nr = el('div', 'nook-next');
      if (nx) {
        var prev = have.length ? have[have.length - 1].at : 0;
        var frac = nx.at > prev ? (room.best - prev) / (nx.at - prev) : 0;
        nr.innerHTML = '<span>' + t('next') + '</span><span class="nook-bar"><i style="width:' + Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%"></i></span><span style="font-size:22px">' + nx.icon + '</span>';
      } else {
        nr.textContent = '🎉 ' + t('all');
      }
      card.appendChild(nr);
    }

    function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }

    btn.addEventListener('click', open);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov) close(); });
    check(true);
    setInterval(function () { check(false); }, 4000);
    return { open: open, close: close, check: check };
  }

  root.Nook = { mount: mount, readSave: readSave, unlocked: unlocked, nextItem: nextItem };
})(this);
