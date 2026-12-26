/* shared/showme.js: a game shows how it is played with a few seconds of moving pictures, before a player's first
 * round. The real game runs, and a hand plays it. Any tap or key skips it, and it is shown once per player.
 *
 *   ShowMe.first({
 *     key: 'mygame.intro',                 // localStorage; start it with a name that shared/progress.js knows
 *     secs: 9,                             // about how long it is, for the ring around the skip sign
 *     skipAt: { right: 12, top: 70 },      // where the skip sign sits, in pixels (this is the default)
 *     script: function* (h) { ... },       // the film, see below
 *     then: function () { startRound(); }  // always called once: at the end, after a skip, or at once if seen before
 *   });
 *
 * In the script, yield a number to wait that many seconds, or a function(dt) to wait until it returns true.
 *   yield h.go(at, secs)       move the hand. at: { x, y } on the screen, an element, or a function giving either
 *   h.at(at)                   put it there at once, to follow something that is dragged
 *   yield h.tap(fn)            press, call fn, let go
 *   h.press(true)              hold the finger down (false: let go); h.hide() takes the hand away
 *   h.ring(at, secs, r)        a pulsing ring round a point (radius r) or an element
 *   h.mark(true, at)           a green tick, or with false a red cross
 *
 * ShowMe.on is true while a film runs: let the game hold back its texts, its saves and its counting then. */
(function (root) {
  'use strict';
  var GONE = 0.35;       // taps this soon belong to the start button

  // ---------- the clock of a film, without any drawing (tests/showme.test.js) ----------
  function player(film) {
    var now = null, over = false;
    function next() { var n = film.next(); over = !!n.done; now = over ? null : n.value; }
    return {
      over: function () { return over; },
      tick: function (dt) {
        for (var guard = 0; !over && guard < 50; guard++) {
          if (now === null || now === undefined) next();
          else if (typeof now === 'number') { now -= dt; if (now > 0) return; dt = -now; now = null; }
          else if (typeof now === 'function') { if (!now(dt)) return; dt = 0; now = null; }
          else now = null;
        }
      }
    };
  }
  function soft(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }

  var api = { on: false, player: player, soft: soft };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.ShowMe = api;

  var CSS = '.sm-all{position:fixed;inset:0;z-index:2147480000;touch-action:none;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}' +
    '.sm-top{position:fixed;inset:0;z-index:2147480001;pointer-events:none;overflow:hidden}' +
    '.sm-hand,.sm-ring,.sm-mark{position:absolute;left:0;top:0;pointer-events:none;will-change:transform}' +
    '.sm-hand{width:80px;height:100px;margin:-4px 0 0 -40px;transform-origin:40px 4px;filter:drop-shadow(0 5px 5px rgba(20,10,40,.35));transition:opacity .18s}' +
    '.sm-dot{position:absolute;left:0;top:0;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;border:5px solid #ffcf4a;box-shadow:0 0 0 2px rgba(43,35,80,.55),inset 0 0 0 2px rgba(43,35,80,.35);opacity:0}' +
    '.sm-ring{border:5px solid #ffcf4a;box-shadow:0 0 0 3px rgba(43,35,80,.7),inset 0 0 0 2px rgba(43,35,80,.5),0 0 22px 6px rgba(255,220,110,.75)}' +
    '.sm-mark{width:76px;height:76px;margin:-38px 0 0 -38px;filter:drop-shadow(0 4px 6px rgba(20,10,40,.4))}' +
    '.sm-skip{position:absolute;width:44px;height:44px;border-radius:50%}' +
    '.sm-veil{position:absolute;inset:0;background:var(--showme-veil,#fff);opacity:0}';
  var HAND = '<svg viewBox="0 0 80 100" width="80" height="100"><g id="o" fill="#2b2350" stroke="#2b2350" stroke-width="7" stroke-linejoin="round">S</g><g fill="#fff">S</g>' +
    '<path d="M47 50v14M60 52v12" fill="none" stroke="#2b2350" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round"/><rect x="31" y="80" width="40" height="13" rx="5" fill="#ffcf4a" stroke="#2b2350" stroke-width="3.5"/></svg>';
  HAND = HAND.replace(' id="o"', '').replace(/S(?=<\/g>)/g, '<rect x="31" y="4" width="18" height="62" rx="9"/><rect x="46" y="36" width="16" height="34" rx="8"/><rect x="59" y="40" width="14" height="30" rx="7"/><rect x="31" y="46" width="42" height="36" rx="13"/><rect x="-8" y="-26" width="16" height="34" rx="8" transform="translate(33 66) rotate(-37)"/>');
  var TICK = '<svg viewBox="0 0 76 76"><circle cx="38" cy="38" r="33" fill="#2fb765" stroke="#fff" stroke-width="6"/><path d="M22 39l11 12 21-25" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CROSS = '<svg viewBox="0 0 76 76"><circle cx="38" cy="38" r="33" fill="#e5414f" stroke="#fff" stroke-width="6"/><path d="M26 26l24 24M50 26L26 50" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/></svg>';
  var SKIP = '<svg viewBox="0 0 44 44" width="44" height="44"><circle cx="22" cy="22" r="20" fill="rgba(35,24,64,.72)"/><circle cx="22" cy="22" r="18" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="3"/><circle class="sm-left" cx="22" cy="22" r="18" fill="none" stroke="#ffcf4a" stroke-width="3" stroke-linecap="round" stroke-dasharray="113.1" transform="rotate(-90 22 22)"/><path d="M14 15l8 7-8 7zM23 15l8 7-8 7z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';

  var styled = false;
  function el(cls, html, into) {
    if (!styled) { styled = true; var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
    var e = document.createElement('div'); e.className = cls; e.setAttribute('aria-hidden', 'true'); e.innerHTML = html || ''; (into || document.body).appendChild(e); return e;
  }
  // Where something is on the screen: { x, y } and, for an element, its size too.
  function spot(at) {
    if (typeof at === 'function') at = at();
    if (at && at.getBoundingClientRect) { var r = at.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, round: parseFloat(getComputedStyle(at).borderTopLeftRadius) || 0 }; }
    return at || { x: innerWidth / 2, y: innerHeight / 2 };
  }

  // ---------- the hand, its rings and marks ----------
  function makeHand(top) {
    var dot = el('sm-dot', '', top), box = el('sm-hand', HAND, top), at = null, down = 0, want = 0, seen = false, lean = null, extra = [];
    box.style.opacity = 0;
    function draw() {
      if (!at) return;
      // it leans in from the side that has room, and lies down near the lower edge
      var low = soft((at.y - innerHeight + 110) / 60), side = at.x > innerWidth * 0.62 ? 1 : -1, aim = side * (18 + 62 * low);
      lean = lean === null ? aim : lean + (aim - lean) * 0.14;
      box.style.transform = 'translate(' + at.x + 'px,' + at.y + 'px) rotate(' + lean + 'deg) translateY(' + (1 - down) * 10 + 'px) scale(' + (1.12 - 0.14 * down) + ')';
      dot.style.transform = 'translate(' + at.x + 'px,' + at.y + 'px) scale(' + (0.5 + down * 0.5) + ')'; dot.style.opacity = seen ? down : 0;
    }
    return {
      show: function (p) { at = { x: p.x, y: p.y }; if (!seen) { seen = true; lean = null; box.style.opacity = 1; } },
      hide: function () { seen = false; want = 0; box.style.opacity = 0; },
      at: function () { return at && seen ? at : null; },
      press: function (on) { want = on ? 1 : 0; },
      ring: function (what, secs, r) { extra.push({ e: el('sm-ring', '', top), what: what, r: r, t: 0, life: secs || 1.2 }); },
      mark: function (ok, what) { extra.push({ e: el('sm-mark', ok ? TICK : CROSS, top), what: spot(what), mark: true, t: 0, life: 1.05 }); },
      step: function (dt) {
        down += (want - down) * Math.min(1, dt * 22); draw();
        extra = extra.filter(function (x) {
          x.t += dt; if (x.t >= x.life) { x.e.remove(); return false; }
          var p = x.mark ? x.what : spot(x.what), a = Math.min(1, x.t * 8, (x.life - x.t) * 6), k;
          if (x.mark) { k = x.t < 0.16 ? x.t / 0.16 * 1.25 : 1 + 0.25 * Math.max(0, 1 - (x.t - 0.16) / 0.12); x.e.style.transform = 'translate(' + Math.max(42, Math.min(innerWidth - 42, p.x)) + 'px,' + Math.max(42, p.y) + 'px) scale(' + k + ')'; }
          else {
            var grow = 5 + 4 * Math.sin(x.t * 8), w = (x.r ? x.r * 2 : p.w || 60) + grow * 2, h = (x.r ? x.r * 2 : p.h || 60) + grow * 2;
            x.e.style.width = w + 'px'; x.e.style.height = h + 'px'; x.e.style.margin = -h / 2 + 'px 0 0 ' + -w / 2 + 'px'; x.e.style.borderRadius = x.r ? '50%' : (p.round || 12) + grow + 'px'; x.e.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
          }
          x.e.style.opacity = a; return true;
        });
      }
    };
  }

  function seen(key) { try { return !!localStorage.getItem(key); } catch (e) { return false; } }
  function remember(key) { try { localStorage.setItem(key, '1'); } catch (e) { /* private mode: shown again next time */ } }

  api.first = function (o) {
    if (api.on) return;
    if (seen(o.key)) { o.then(); return; }
    api.play(o);
  };
  api.play = function (o) {
    if (api.on) return;
    api.on = true; document.documentElement.classList.add('showing');
    var all = el('sm-all'), top = el('sm-top'), veil = el('sm-veil', '', top), skip = el('sm-skip', SKIP, top), left = skip.querySelector('.sm-left');
    var hand = makeHand(top), place = o.skipAt || { right: 12, top: 70 }, time = 0, last = 0, ended = 0, film;
    Object.keys(place).forEach(function (k) { skip.style[k] = place[k] + 'px'; });
    var h = {
      at: function (at) { hand.show(spot(at)); }, press: hand.press, hide: hand.hide, ring: hand.ring, mark: hand.mark,
      go: function (to, secs) {
        var from = null, t = 0;
        return function (dt) {
          var p = spot(to); if (!from) { from = hand.at() || { x: p.x + 70, y: Math.min(innerHeight + 40, p.y + 120) }; }
          t += dt; var k = soft(t / (secs || 0.5)); hand.show({ x: from.x + (p.x - from.x) * k, y: from.y + (p.y - from.y) * k }); return t >= (secs || 0.5);
        };
      },
      tap: function (fn) {
        var t = 0, did = false;
        return function (dt) { hand.press(t < 0.2); t += dt; if (!did && t > 0.12) { did = true; if (fn) fn(); } return t > 0.34; };
      }
    };
    film = player(o.script(h));

    function finish() {
      if (ended) return;
      ended = 0.001; remember(o.key); hand.hide(); skip.remove(); veil.style.opacity = 1;
      api.on = false; document.documentElement.classList.remove('showing');
      window.removeEventListener('keydown', key, true);
      try { o.then(); } catch (e) { setTimeout(function () { throw e; }); }
    }
    // The cover stays until the finger is up and its click has passed, so that the skip never presses a button below.
    var covered = true, wait = 0;
    function uncover() { if (covered) { covered = false; all.remove(); } }
    function key(e) { if (/^(Shift|Control|Alt|Meta|Tab)/.test(e.key) || e.ctrlKey || e.metaKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (time > GONE) { finish(); uncover(); } }
    all.addEventListener('pointerdown', function (e) { e.preventDefault(); if (time > GONE) { finish(); wait = 1; } });
    all.addEventListener('pointerup', function () { if (ended) wait = Math.min(wait, 0.4); }); all.addEventListener('pointercancel', function () { if (ended) wait = 0; });
    all.addEventListener('click', function (e) { e.stopPropagation(); if (ended) uncover(); });
    all.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('keydown', key, true);

    function frame(now) {
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
      if (!ended) {
        time += dt; left.style.strokeDashoffset = 113.1 * Math.min(1, time / (o.secs || 9));
        try { film.tick(dt); } catch (e) { finish(); uncover(); setTimeout(function () { throw e; }); }
        hand.step(dt); if (film.over()) { finish(); uncover(); }
      } else {
        ended += dt; hand.step(dt); veil.style.opacity = Math.max(0, 1 - ended / 0.45); if ((wait -= dt) <= 0) uncover();
        if (ended > 0.5 && !covered) { top.remove(); return; }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
})(this);
