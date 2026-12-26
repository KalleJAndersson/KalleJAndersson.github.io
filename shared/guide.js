/* shared/guide.js: a picture-first guided start, shared by games on the site.
 *
 * The same look as the one built for Alembic Works 2: a golden spotlight on the
 * next thing to tap, a bouncing hand, and a small card with big icons and a few
 * words. Every step waits for the player to really do the thing, so the game
 * teaches by playing. Progress is kept in localStorage, so a reload carries on.
 *
 *   var guide = GameGuide.create({
 *     key: 'myGame.guide.v1',            // localStorage key
 *     steps: [ ... ],                    // see below
 *     blocked: function () { ... },      // true while the game's own modal is open
 *     skipLabel: 'Skip guide ✕'          // optional
 *   });
 *   guide.event('buy', { id: 'novice' }); // the game reports what happened
 *   guide.auto();                         // start for a new player, or resume
 *   guide.restart();                      // "Show me again"
 *
 * A step is one of:
 *   pointer: { id, target, pic, text, sub?, button?, progress?, done?(e), check?(), back?(), skipIf?(), route?(), wait? }
 *            target is a CSS selector (or a function returning one). progress()
 *            returns [have, need, icon] and draws a small bar. route() may return
 *            { sel, pic, text } to point somewhere else first (a tab). wait is the
 *            { pic, text, button? } card shown while the target is not on screen.
 *   card:    { id, card: true, pic, text, sub?, button }   a centred picture card.
 * Any value may be a function. A step with button moves on when it is pressed.
 *
 * Colours come from CSS variables the game can set on :root:
 *   --guide-paper, --guide-paper2, --guide-ink, --guide-muted, --guide-frame, --guide-glow
 */
(function () {
  'use strict';

  var CSS = '' +
    '.g-dim{position:fixed;z-index:80;pointer-events:none;border-radius:10px;' +
    'box-shadow:0 0 0 9999px rgba(10,5,15,.55),0 0 0 3px var(--guide-glow,#ffd86b),0 0 22px 6px rgba(255,216,107,.7);' +
    'transition:left .25s,top .25s,width .25s,height .25s;animation:g-ring 1.4s ease-in-out infinite}' +
    '.g-dim.full{left:50%!important;top:50%!important;width:0!important;height:0!important;box-shadow:0 0 0 9999px rgba(10,5,15,.6);animation:none}' +
    '@keyframes g-ring{50%{box-shadow:0 0 0 9999px rgba(10,5,15,.55),0 0 0 5px var(--guide-glow,#ffd86b),0 0 30px 10px rgba(255,216,107,.9)}}' +
    '.g-hand{position:fixed;z-index:82;font-size:40px;line-height:1;pointer-events:none;filter:drop-shadow(0 3px 3px #000)}' +
    '.g-hand.up{animation:g-up .9s ease-in-out infinite}.g-hand.down{animation:g-down .9s ease-in-out infinite}' +
    '@keyframes g-up{50%{transform:translateY(10px)}}@keyframes g-down{50%{transform:translateY(-10px)}}' +
    '.g-bubble{position:fixed;z-index:82;max-width:260px;padding:10px 14px 8px;text-align:center;color:var(--guide-ink,#3a240c);' +
    'font-family:Georgia,"Palatino Linotype","Book Antiqua",serif;' +
    'background:radial-gradient(ellipse at center,transparent 55%,rgba(120,70,20,.3)),linear-gradient(180deg,var(--guide-paper,#f4e4b8),var(--guide-paper2,#e4cd94));' +
    'border-radius:8px;box-shadow:0 0 0 2px var(--guide-frame,#b8892e),0 0 0 3px #2a1805,0 10px 24px rgba(0,0,0,.7)}' +
    '.g-bubble.hidden,.g-dim.hidden,.g-hand.hidden{display:none!important}' +
    '.g-pic{font-size:1.8rem;line-height:1.25;letter-spacing:.04em}.g-pic b{font-size:1rem;letter-spacing:0}' +
    '.g-pic-big{font-size:2.8rem}' +
    '.g-text{font-weight:bold;font-size:1.02rem;margin-top:2px}' +
    '.g-sub{font-size:.85rem;color:var(--guide-muted,#6a4a1c);margin-top:4px}' +
    '.g-next{margin-top:10px;font:inherit;font-weight:bold;font-size:1rem;padding:8px 20px;border-radius:999px;cursor:pointer;' +
    'color:#fff;background:linear-gradient(180deg,#c9572f,#9a2f1f);border:2px solid var(--guide-frame,#b8892e);box-shadow:0 3px 0 #5a1a10}' +
    '.g-skip{display:block;margin:4px auto -4px;min-height:36px;padding:4px 14px;font:inherit;font-size:.72rem;background:transparent;border:0;box-shadow:none;' +
    'color:var(--guide-muted,#7a5a2c);opacity:.85;cursor:pointer;text-decoration:underline}' +
    '.g-card{left:50%;top:50%;transform:translate(-50%,-50%);width:min(340px,88vw);max-width:none;padding:18px 20px 12px}' +
    '.g-float{left:50%;bottom:24px;transform:translateX(-50%);width:max-content;max-width:88vw}' +
    '.g-bar{height:9px;margin:5px 0 2px;border-radius:5px;background:rgba(60,30,10,.22);overflow:hidden}' +
    '.g-bar i{display:block;height:100%;background:linear-gradient(90deg,#e6c04a,#ffd86b);transition:width .3s}' +
    '.g-count{font-size:.95rem;font-weight:bold}' +
    '.g-strip{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px;margin-top:6px}' +
    '.g-strip span{background:rgba(120,70,20,.14);border-radius:5px;padding:2px 6px}' +
    /* picture strip for welcome and help screens */
    '.pic-strip{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 6px;margin:10px 0 14px}' +
    '.pic-strip>i{font-style:normal;color:var(--guide-frame,#a0702a);font-size:1.1rem}' +
    '.pic-step{display:flex;flex-direction:column;align-items:center;min-width:62px;padding:6px 4px;' +
    'background:rgba(120,70,20,.1);border-radius:8px;box-shadow:inset 0 0 0 1px rgba(120,70,20,.35)}' +
    '.pic-step .pic{font-size:1.9rem;line-height:1.2}.pic-step b{font-size:.78rem}' +
    '.pic-step.goal{box-shadow:inset 0 0 0 2px var(--guide-goal,#b2432f)}' +
    '.pic-line{font-size:1.05rem;margin:4px 0 12px;text-align:center}' +
    '.pic-rows{text-align:left;margin:0 0 12px}' +
    '.pic-rows>div{display:flex;align-items:center;gap:10px;padding:5px 0;border-bottom:1px dashed rgba(120,70,20,.3);font-size:.92rem}' +
    '.pic-rows span{flex:0 0 96px;font-size:1.2rem;text-align:center;white-space:nowrap}' +
    '.g-replay{display:block;margin:4px auto 12px;font:inherit;padding:6px 14px;border-radius:999px;cursor:pointer;' +
    'background:#fff4dc;border:1px solid var(--guide-frame,#b8892e);color:inherit}' +
    '@media (prefers-reduced-motion:reduce){.g-hand,.g-dim{animation:none!important}.g-dim{transition:none}}';

  var styled = false;
  function addStyle() {
    if (styled) return;
    styled = true;
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function val(v) { return typeof v === 'function' ? v() : v; }

  function create(opts) {
    addStyle();
    var KEY = opts.key;
    var STEPS = opts.steps;
    var skipLabel = opts.skipLabel || 'Skip guide ✕';
    var blocked = opts.blocked || function () { return false; };
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function load() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function store(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } }

    var BY_ID = {};
    STEPS.forEach(function (st, i) { BY_ID[st.id] = i; });

    var dim = document.createElement('div'); dim.className = 'g-dim hidden';
    var hand = document.createElement('div'); hand.className = 'g-hand hidden'; hand.setAttribute('aria-hidden', 'true');
    var bub = document.createElement('div'); bub.className = 'g-bubble hidden'; bub.setAttribute('role', 'status');
    document.body.appendChild(dim); document.body.appendChild(hand); document.body.appendChild(bub);

    var idx = -1, lastTarget = null, bubHTML = '';
    function stepNow() { return idx >= 0 ? STEPS[idx] : null; }

    function go(i) {
      while (i < STEPS.length && STEPS[i].skipIf && STEPS[i].skipIf()) i++;
      if (i >= STEPS.length) { finish(); return; }
      idx = i; lastTarget = null;
      store(String(STEPS[i].id));
    }
    function next() { go(idx + 1); }
    function finish() { idx = -1; store('done'); hideAll(); }
    function hideAll() { dim.classList.add('hidden'); hand.classList.add('hidden'); bub.classList.add('hidden'); }

    bub.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.getAttribute('data-g') === 'next') next();
      if (b.getAttribute('data-g') === 'skip') finish();
    });

    function isFixed(el) {
      for (; el && el !== document.body; el = el.parentElement) if (getComputedStyle(el).position === 'fixed') return true;
      return false;
    }
    function setBubble(html) { if (html !== bubHTML) { bub.innerHTML = html; bubHTML = html; } }
    function skipLink() { return '<button class="g-skip" data-g="skip">' + skipLabel + '</button>'; }
    function nextBtn(label) { return '<button class="g-next" data-g="next">' + label + '</button>'; }
    function bar(st) {
      if (!st.progress) return '';
      var p = st.progress(), have = Math.max(0, Math.floor(p[0])), need = p[1];
      var pct = Math.min(100, Math.round(have / need * 100));
      return '<div class="g-count">' + (p[2] || '') + ' ' + Math.min(have, need) + ' / ' + need + '</div>' +
        '<div class="g-bar"><i style="width:' + pct + '%"></i></div>';
    }

    function place(st) {
      if (blocked() || document.hidden) { hideAll(); return; }

      if (st.card) {
        dim.classList.remove('hidden'); dim.classList.add('full');
        hand.classList.add('hidden');
        bub.className = 'g-bubble g-card';
        setBubble('<div class="g-pic g-pic-big">' + val(st.pic) + '</div><div class="g-text">' + val(st.text) + '</div>' +
          (st.sub ? '<div class="g-sub">' + val(st.sub) + '</div>' : '') + nextBtn(val(st.button) || 'Next ▶'));
        bub.style.left = ''; bub.style.top = '';
        return;
      }

      var r = (st.route && st.route()) || null;
      var own = !r;
      if (!r) r = { sel: val(st.target), pic: val(st.pic), text: val(st.text) };
      var el = r.sel ? document.querySelector(r.sel) : null;
      if (!el || !el.getClientRects().length) {
        var w = val(st.wait) || { pic: r.pic, text: r.text };
        dim.classList.add('hidden'); hand.classList.add('hidden');
        bub.className = 'g-bubble g-float';
        setBubble('<div class="g-pic">' + w.pic + '</div><div class="g-text">' + w.text + '</div>' +
          (w.sub ? '<div class="g-sub">' + w.sub + '</div>' : '') +
          (w.button ? nextBtn(w.button) : '') + skipLink());
        bub.style.left = ''; bub.style.top = '';
        return;
      }
      if (el !== lastTarget) {
        lastTarget = el;
        // Bars that stay on screen: a game tells how high they are with scroll-padding on <html>.
        var rr = el.getBoundingClientRect(), cs = getComputedStyle(document.documentElement);
        var barTop = parseFloat(cs.scrollPaddingTop) || 0, barBottom = parseFloat(cs.scrollPaddingBottom) || 0;
        if (!isFixed(el) && (rr.top < barTop || rr.bottom > window.innerHeight - barBottom)) el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      }
      var b = el.getBoundingClientRect(), pad = 6;
      dim.classList.remove('hidden', 'full');
      dim.style.left = (b.left - pad) + 'px'; dim.style.top = (b.top - pad) + 'px';
      dim.style.width = (b.width + pad * 2) + 'px'; dim.style.height = (b.height + pad * 2) + 'px';

      var below = b.top + b.height / 2 < window.innerHeight * 0.55;
      var cx = Math.max(24, Math.min(window.innerWidth - 24, b.left + b.width / 2));
      hand.textContent = below ? '👆' : '👇';
      hand.className = 'g-hand ' + (below ? 'up' : 'down');
      hand.style.left = (cx - 20) + 'px';
      hand.style.top = (below ? b.bottom + 2 : b.top - 46) + 'px';

      bub.className = 'g-bubble g-point';
      setBubble('<div class="g-pic">' + r.pic + '</div><div class="g-text">' + r.text + '</div>' +
        (own ? bar(st) : '') +
        (own && st.sub ? '<div class="g-sub">' + val(st.sub) + '</div>' : '') +
        (own && st.button ? nextBtn(val(st.button)) : '') + skipLink());
      var bw = bub.offsetWidth, bh = bub.offsetHeight;
      var left = Math.max(8, Math.min(window.innerWidth - bw - 8, cx - bw / 2));
      var top = below ? b.bottom + 50 : b.top - 50 - bh;
      top = Math.max(8, Math.min(window.innerHeight - bh - 8, top));
      bub.style.left = left + 'px'; bub.style.top = top + 'px';
    }

    function check() {
      var st = stepNow();
      if (!st) return;
      if (st.back) { var to = st.back(); if (to != null) { go(BY_ID[to]); return; } }
      if (st.check && st.check()) next();
    }

    function frame() {
      var st = stepNow();
      if (st) { check(); st = stepNow(); if (st) place(st); }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    return {
      event: function (type, data) {
        var st = stepNow();
        if (st && st.done && st.done({ type: type, data: data || {} })) next();
      },
      start: function () { go(0); },
      restart: function () { store(''); go(0); },
      running: function () { return idx >= 0; },
      // isNew: true for a player who has not really started yet
      auto: function (isNew) {
        var saved = load();
        if (saved === 'done') return false;
        if (saved && BY_ID[saved] != null) { go(BY_ID[saved]); return true; }
        if (isNew) { go(0); return true; }
        return false;
      },
      saved: load
    };
  }

  window.GameGuide = { create: create };
})();
