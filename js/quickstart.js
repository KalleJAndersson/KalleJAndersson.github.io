/* quickstart.js — shared by every game on the site.
   Makes the first screen quick to get past: the intro card keeps its title,
   one short line and the play button; the rest of the rules fold away behind
   a small "How to play" toggle. Nothing is removed from the page, only hidden,
   so the games' own code still finds every element it expects.
   Opt out per element with data-qs-keep, or per page with <html data-qs="off">. */
(function () {
  'use strict';
  // Slim scrollbars on every game (shared/scrollbar.css), also where the rest is opted out.
  var me = document.currentScript;
  if (me && me.src) {
    var bar = document.createElement('link');
    bar.rel = 'stylesheet'; bar.href = me.src.replace(/js\/quickstart\.js.*$/, 'shared/scrollbar.css');
    document.head.appendChild(bar);
  }
  if (document.documentElement.getAttribute('data-qs') === 'off') return;

  var SV = /^sv/i.test(document.documentElement.lang || '');
  var LABEL_SHOW = SV ? 'ℹ️ Så spelar du' : 'ℹ️ How to play';
  var LABEL_HIDE = SV ? 'Dölj' : 'Hide';
  var MIN_WORDS = 35;   // a card with less text than this is already quick
  var done = false;
  var BLOCKS = 'p,ul,ol,blockquote,dl,.letter';
  // Notes like "no real money" or "not health advice" always stay in view.
  var KEEP_TEXT = /real money|not health|real password|no real|fictional|are invented|ingen riktig|inga riktiga|påhittad/i;
  var OVERLAY = /modal|overlay|intro|title|splash|start|welcome|dialog|screen|cover|how|help|legend|story/i;

  var css = '' +
    '.qs-hide{display:none!important}' +
    '.qs-toggle{display:block;margin:.5em auto;padding:.35em .9em;font:inherit;font-size:.85em;' +
    'background:transparent;border:1px solid currentColor;border-radius:999px;opacity:.7;cursor:pointer;color:inherit}' +
    '.qs-toggle:hover{opacity:1}' +
    // Easy to hit with a thumb.
    '@media (pointer:coarse){.qs-toggle{min-height:36px}}' +
    '.qs-go{animation:qs-pulse 1.6s ease-in-out infinite}' +
    '@keyframes qs-pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,214,90,.0)}50%{box-shadow:0 0 0 7px rgba(255,214,90,.55)}}' +
    '@media (prefers-reduced-motion:reduce){.qs-go{animation:none}}';

  function words(el) { return (el.innerText || '').split(/\s+/).filter(Boolean).length; }
  function visible(el) {
    if (!el.getClientRects().length) return false;
    var s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.opacity !== '0';
  }
  function hasControl(el) { return !!el.querySelector('button,input,select,textarea,a[href],[data-qs-keep]'); }
  function blocks(card) {
    return [].slice.call(card.querySelectorAll(BLOCKS)).filter(function (b) {
      if (!visible(b) || b.closest('[data-qs-keep]') || b.hasAttribute('data-qs-keep')) return false;
      var outer = b.parentElement.closest(BLOCKS);
      if (outer && card.contains(outer)) return false;   // only top-level text blocks
      if (!words(b) || KEEP_TEXT.test(b.innerText)) return false;   // empty, or a safety note
      return !hasControl(b);
    });
  }
  function textWords(card) { return blocks(card).reduce(function (n, b) { return n + words(b); }, 0); }

  // Only start screens and pop-up cards count, never the game's own panels.
  function isOverlay(el) {
    for (var e = el; e && e !== document.body; e = e.parentElement) {
      if (e.tagName === 'DIALOG' || e.getAttribute('role') === 'dialog') return true;
      if (OVERLAY.test((e.id || '') + ' ' + (typeof e.className === 'string' ? e.className : ''))) return true;
      if (getComputedStyle(e).position === 'fixed') return true;
    }
    return false;
  }

  function findCard() {
    // The smallest visible element that holds a button and a lot of rule text.
    var best = null, bestArea = Infinity;
    [].slice.call(document.querySelectorAll('body *')).forEach(function (el) {
      if (/^(P|UL|OL|LI|BUTTON|A|SPAN|B|I|EM|STRONG|SCRIPT|STYLE|SVG|CANVAS)$/.test(el.tagName)) return;
      if (!visible(el) || !el.querySelector('button,a.btn,[role=button]')) return;
      if (textWords(el) < MIN_WORDS || !isOverlay(el)) return;
      var r = el.getBoundingClientRect(), area = r.width * r.height;
      if (area > 0 && area < bestArea) { best = el; bestArea = area; }
    });
    return best;
  }

  function run() {
    if (done) return;
    var card = findCard();
    if (!card) return;
    done = true;
    var list = blocks(card);
    // Keep the first block if it is a short tagline; fold the rest.
    var keepFirst = list.length && words(list[0]) <= 22;
    var fold = list.slice(keepFirst ? 1 : 0);
    if (!fold.length) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    fold.forEach(function (b) { b.classList.add('qs-hide'); });

    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'qs-toggle'; btn.textContent = LABEL_SHOW;
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = btn.textContent === LABEL_HIDE;
      fold.forEach(function (b) { b.classList.toggle('qs-hide', open); });
      btn.textContent = open ? LABEL_SHOW : LABEL_HIDE;
    });
    var anchor = fold[fold.length - 1];
    anchor.parentNode.insertBefore(btn, anchor.nextSibling);

    // Make the main play button stand out: the first real button after the text.
    var go = [].slice.call(card.querySelectorAll('button,a.btn,[role=button]')).filter(function (b) {
      return b !== btn && visible(b) && !b.closest('.gy-pick') && !/how to|så spelar|regler|rules|handbook|legend|first|menu|svenska|english|♪|🔊/i.test(b.innerText);
    })[0];
    if (go) {
      go.classList.add('qs-go');
      if (!/^[\u2190-\u2bff\ud83c-\udbff▶]/.test((go.innerText || '').trim()) && go.children.length === 0) {
        go.textContent = '▶ ' + go.textContent.trim();
      }
    }
  }

  function start() {
    run();
    // Some games build their intro card a moment after load.
    [150, 500, 1200].forEach(function (t) { setTimeout(run, t); });
  }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();
