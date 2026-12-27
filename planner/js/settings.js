/* ⚙️ One place for the settings: sound, vibration, calm mode, the look of the arcade and the favourites.
 *
 * They are chosen in the arcade (its ⚙️ button) and followed by every game. NEW GAME: load this file first in
 * <head>, before anything that makes sound or asks about motion. Nothing else is needed:
 *   - sound off: everything a game plays goes through one volume, which is then 0. The game's own ♪ button is
 *     crossed out, and a tap on it turns the sound on again, everywhere. The button is found by SOUND below;
 *     give another one data-sound. A game muted with its own button stays muted.
 *   - vibration off: navigator.vibrate does nothing.
 *   - calm mode: the page is told that the player wants less motion, as if the phone's own setting was on
 *     (matchMedia and @media (prefers-reduced-motion)). Endless and shaking CSS animations stop too.
 *     Shaking drawn on a canvas: check VBSettings.calm() (or PlayKit.calm and the like).
 *   - bigger text: the font sizes in the page's style sheets grow, small text the most and headings hardly at all
 *     (bigger). Sizes in em follow by themselves. Text drawn on a canvas stays as it is, and so do sizes in a
 *     style attribute. A page that needs more room then: rules under html.vb-big. Do not set a font size on html.
 *     Test with node shared/tools/screens.js <folder> --text.
 *   - look: only pages with <html data-looks> follow it, as data-look on <html>. Colours in shared/looks.css.
 *
 * The arcade is on another address than the games, and a browser keeps their storage apart. A ▶ Play link
 * takes the settings along (tail), and the open game and the arcade tell each other the rest (shared/mailbox.js
 * and js/player.js in vp). The newest choice wins.
 * Saved: "mb.settings" { sound, buzz, calm, text, look, evening, at } and "mb.favs" { ids, at }.
 *
 * Change it only in Peasant-s-Bargain/vp, js/settings.js: a workflow copies it to shared/ and planner/js/ on the games' site. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.VBSettings = api; api.browser(root); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- rules (no DOM) ----------
  // points: what the look costs in Hall of Fame points. Every look but the light one is dark.
  var LOOKS = [
    { id: 'light', name: 'Light', icon: '☀️', bar: '#ff53a6' },
    { id: 'dark', name: 'Dark', icon: '🌙', bar: '#2b1a3f' },
    { id: 'space', name: 'Space', icon: '🚀', bar: '#0b0a2a' },
    { id: 'winter', name: 'Winter night', icon: '❄️', bar: '#0c2244', points: 200 },
    { id: 'sea', name: 'Underwater', icon: '🐠', bar: '#04384f', points: 400 },
    { id: 'forest', name: 'Magic forest', icon: '🍄', bar: '#0b2a2a', points: 750 },
    { id: 'retro', name: 'Retro arcade', icon: '👾', bar: '#17062e', points: 1000 },
    { id: 'dragon', name: 'Dragon gold', icon: '🐉', bar: '#2a0808', points: 2000 }
  ];
  var EVENING = 20, MORNING = 7;
  function lookOf(id) { return LOOKS.filter(function (l) { return l.id === id; })[0]; }

  // Whatever was saved or sent, made whole. look and evening stay undefined until the player chooses.
  function clean(s) {
    s = s && typeof s === 'object' ? s : {};
    return {
      sound: s.sound !== false, buzz: s.buzz !== false, calm: s.calm === true, text: s.text === true,
      look: lookOf(s.look) ? s.look : undefined,
      evening: typeof s.evening === 'boolean' ? s.evening : undefined,
      at: s.at > 0 ? Math.floor(Number(s.at)) : 0
    };
  }
  function cleanFavs(f) {
    var ids = f && Array.isArray(f.ids) ? f.ids : [];
    return {
      ids: ids.filter(function (id, i) { return /^[A-Za-z0-9_-]{1,60}$/.test(id) && ids.indexOf(id) === i; }).slice(0, 300),
      at: f && f.at > 0 ? Math.floor(Number(f.at)) : 0
    };
  }
  // The look that is chosen. Dark until the player picks one (Kalle, 26 Dec 2026). It was light until then, so a
  // player who only said no to dark evenings wants it light.
  function chosen(s) { return s.look || (s.evening === false ? 'light' : 'dark'); }
  // Light turns dark by itself in the evening: only for a player who asked for it.
  function eveningOn(s) { return s.evening === true; }
  function isEvening(hour) { return hour >= EVENING || hour < MORNING; }
  // The look to show now. Only the light one turns dark.
  function lookNow(s, hour) {
    var look = chosen(s);
    return look === 'light' && eveningOn(s) && isEvening(hour) ? 'dark' : look;
  }
  // The player picks a look. Light in the evening means light now, so then the evening no longer decides.
  function pick(s, look, hour) {
    var out = { look: look };
    out.evening = look === 'light' && isEvening(hour) ? false : s.evening;
    return out;
  }

  // At the end of the arcade's links: ".s" sound buzz calm evening "-" look "-" time, and "-t" for bigger text.
  function tail(s) {
    if (!s.at) return '';
    return '.s' + (s.sound ? 1 : 0) + (s.buzz ? 1 : 0) + (s.calm ? 1 : 0) + (s.evening === undefined ? 'x' : s.evening ? 1 : 0) +
      '-' + (s.look || 'x') + '-' + s.at.toString(36) + (s.text ? '-t' : '');
  }
  // "#vp....s110x-dark-abc" -> { hash: "#vp...", settings }, or null without a tail.
  function untail(hash) {
    var m = /^(#vp\..+)\.s([01])([01])([01])([01x])-([a-z]+)-([0-9a-z]{1,10})(-t)?$/.exec(hash || '');
    return m && { hash: m[1], settings: clean({ sound: m[2] === '1', buzz: m[3] === '1', calm: m[4] === '1', text: !!m[8],
      evening: m[5] === 'x' ? undefined : m[5] === '1', look: m[6], at: parseInt(m[7], 36) }) };
  }

  // A font size for bigger text, as CSS: up to 16px a quarter more, 24px becomes 26px, and from 32px on it stays.
  // '' for one that is left alone. In em it follows its parent, which has grown already: only a heading is held back.
  function bigger(size) {
    var em = /^([\d.]+)(em|%)$/.exec(size), v = size.replace(/^calc(?=\()/, '');
    if (em) return em[1] / (em[2] === '%' ? 100 : 1) < 1.2 ? '' : 'max(' + v + '*.8,min(' + v + ',' + v + '*.6 + 8px))';
    if (!/^([\d.]+(px|pt|rem|v[a-z]+|cq[a-z]+)|(calc|clamp|min|max|var)\(.*\))$/.test(size) || /[\d.](em|%)/.test(size)) return '';
    return 'max(' + v + ',min(' + v + '*1.25,' + v + '*.75 + 8px))';
  }

  var api = { bigger: bigger, LOOKS: LOOKS, lookOf: lookOf, clean: clean, cleanFavs: cleanFavs, chosen: chosen, eveningOn: eveningOn, isEvening: isEvening, lookNow: lookNow, pick: pick, tail: tail, untail: untail };

  // ---------- browser ----------
  api.browser = function (root) {
    var doc = root.document, html = doc.documentElement, KEY = 'mb.settings', FAVS = 'mb.favs', OLD = 'planner.look';
    var ARCADE = 'https://peasant-s-bargain.github.io';
    var now, listeners = [];

    function read(k) { try { return JSON.parse(root.localStorage.getItem(k)); } catch (e) { return null; } }
    function write(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: until the page closes */ } }
    function load() {
      var s = read(KEY), old;
      if (!s) { try { old = root.localStorage.getItem(OLD); } catch (e) { /* none */ } if (old) { s = { look: old, at: 1 }; write(KEY, clean(s)); } } // from before the settings
      return clean(s);
    }
    function changed() { apply(); listeners.forEach(function (f) { f(now); }); }

    api.get = function () { return now; };
    api.set = function (part) { now = clean(Object.assign({}, now, part, { at: Math.max(Date.now(), now.at + 1) })); write(KEY, now); changed(); };
    // From the other address: taken when it is newer. at may not lie in the future, or it would win for ever.
    api.take = function (s) {
      s = clean(s);
      if (s.at <= now.at || s.at > Date.now() + 864e5) return false;
      now = s; write(KEY, now); changed();
      return true;
    };
    api.favs = function () { return cleanFavs(read(FAVS)); };
    api.toggleFav = function (id) {
      var f = api.favs(), i = f.ids.indexOf(id);
      if (i < 0) f.ids.unshift(id); else f.ids.splice(i, 1);
      f.at = Math.max(Date.now(), f.at + 1);
      write(FAVS, f);
      return i < 0;
    };
    api.takeFavs = function (f) {
      f = cleanFavs(f);
      if (f.at <= api.favs().at || f.at > Date.now() + 864e5) return false;
      write(FAVS, f);
      return true;
    };
    api.calm = function () { return now.calm; };
    api.look = function () { return lookNow(now, new Date().getHours()); };
    api.onChange = function (f) { listeners.push(f); };

    // Sound: whatever goes to the speakers goes through a volume of ours first.
    var gates = [], Node_ = root.AudioNode, Out = root.AudioDestinationNode;
    if (Node_ && Out) {
      var connect = Node_.prototype.connect, disconnect = Node_.prototype.disconnect;
      var gate = function (ctx) {
        var g = ctx.vbGate;
        if (!g) {
          g = ctx.vbGate = ctx.createGain();
          g.gain.value = now.sound ? 1 : 0;
          connect.call(g, ctx.destination);
          gates.push(g);
        }
        return g;
      };
      var toSpeakers = function (node, to) { return to instanceof Out && !(root.OfflineAudioContext && node.context instanceof root.OfflineAudioContext); };
      Node_.prototype.connect = function (to) {
        if (!toSpeakers(this, to)) return connect.apply(this, arguments);
        connect.call(this, gate(this.context));
        return to;
      };
      Node_.prototype.disconnect = function (to) {
        return toSpeakers(this, to) ? disconnect.call(this, gate(this.context)) : disconnect.apply(this, arguments);
      };
    }
    // Quiet from now on, for a page whose game is over (shared/battle.js).
    api.hush = function () { now.sound = false; gates.forEach(function (g) { g.gain.value = 0; }); };
    var voice = root.speechSynthesis && root.SpeechSynthesis && root.SpeechSynthesis.prototype, speak = voice && voice.speak;
    if (speak) voice.speak = function (u) { if (!now.sound) u.volume = 0; return speak.call(this, u); };

    var nav = root.Navigator && root.Navigator.prototype, vibrate = nav && nav.vibrate;
    api.canBuzz = !!vibrate;
    if (vibrate) nav.vibrate = function (p) { return now.buzz ? vibrate.call(this, p) : true; };

    // Calm: questions about motion are answered with "less, please".
    function still(q) {
      return q.replace(/\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/gi, '(max-width: 0px)').replace(/\(\s*prefers-reduced-motion\s*(:\s*reduce\s*)?\)/gi, '(min-width: 0px)');
    }
    var match = root.matchMedia;
    if (match) root.matchMedia = function (q) { return match.call(root, now.calm ? still(String(q)) : q); };
    var moved = []; // [rule, its own words]
    function rules(list) {
      Array.prototype.forEach.call(list, function (r) {
        if (r.media && /prefers-reduced-motion/i.test(r.media.mediaText)) { moved.push([r, r.media.mediaText]); r.media.mediaText = still(r.media.mediaText); }
        if (r.cssRules) rules(r.cssRules);
      });
    }
    // Bigger text: the same for the font sizes. [rule, its own size, its own line height]
    var grown = new Map();
    function grow(list) {
      Array.prototype.forEach.call(list, function (r) {
        var st = r.style, size = st && !grown.has(r) && r.selectorText && st.getPropertyValue('font-size');
        // Not on <html>: everything in rem hangs on it. A rule with a fill is for words in a drawing.
        if (size && !st.fill && r.selectorText.indexOf('vb-big') < 0 && !/(^|,)\s*(html|:root)[^\s,>]*\s*(,|$)/.test(r.selectorText)) {
          var to = bigger(size), line = st.getPropertyValue('line-height');
          if (to) {
            grown.set(r, [size, line]);
            st.setProperty('font-size', to, st.getPropertyPriority('font-size'));
            if (/^[\d.]+(px|rem)$/.test(line)) st.setProperty('line-height', bigger(line), st.getPropertyPriority('line-height'));
          }
        }
        if (r.cssRules && r.cssRules.length && !/keyframes/i.test(r.cssText.slice(0, 20))) grow(r.cssRules);
      });
    }
    function texts() {
      var n = grown.size;
      if (now.text) Array.prototype.forEach.call(doc.styleSheets, function (s) { try { grow(s.cssRules); } catch (e) { /* from another address, or not in yet */ } });
      else {
        grown.forEach(function (old, r) {
          r.style.setProperty('font-size', old[0], r.style.getPropertyPriority('font-size'));
          if (old[1]) r.style.setProperty('line-height', old[1], r.style.getPropertyPriority('line-height'));
        });
        grown.clear();
      }
      // A game that has measured its page does it again.
      if (n !== grown.size && doc.readyState !== 'loading') root.dispatchEvent(new Event('resize'));
    }
    function sheets() {
      if (now.text || grown.size) texts();
      if (now.calm) Array.prototype.forEach.call(doc.styleSheets, function (s) { try { rules(s.cssRules); } catch (e) { /* from another address, or not in yet */ } });
      else moved.splice(0).forEach(function (m) { m[0].media.mediaText = m[1]; });
    }
    doc.addEventListener('animationstart', function (e) {
      var t = e.target;
      if (!now.calm || !t.getAnimations || (t.matches && t.matches('.spinner'))) return;
      t.getAnimations({ subtree: true }).forEach(function (a) {
        var f = a.effect;
        if (!a.animationName || !f || f.target !== t || /^(g|vb)-/.test(a.animationName)) return; // the guide's hand still points
        if (f.getTiming().iterations === Infinity || /shak|quak|flash|jolt|rattle|buzz/i.test(a.animationName)) a.cancel();
      });
    }, true);
    if (root.MutationObserver) new root.MutationObserver(function (list) {
      if (!now.calm && !now.text) return;
      list.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.tagName === 'LINK') n.addEventListener('load', sheets); }); });
      sheets();
    }).observe(doc.head || html, { childList: true });
    doc.addEventListener('DOMContentLoaded', sheets);
    root.addEventListener('load', sheets);

    // The game's own sound button, while the sound is off everywhere.
    var SOUND = '#muteBtn,#soundBtn,#soundHome,#btn-sound,.muteBtn,button.mute,#mute,#t-sound,#set-sound,[data-sound]';
    var css = doc.createElement('style');
    css.textContent = SOUND.split(',').map(function (s) { return 'html.vb-silent ' + s; }).join(',') +
      '{background-image:linear-gradient(to top right,transparent 46%,#e0245e 46% 54%,transparent 54%)!important}' +
      // Bigger text where the page sets no size of its own. :where gives way to every rule of the page.
      ':where(html.vb-big body){font-size:' + bigger('1rem') + '}:where(html.vb-big) :where(button,input,select,textarea){font-size:1.04rem}' +
      ':where(html.vb-big h1){font-size:' + bigger('2em') + '}:where(html.vb-big h2){font-size:' + bigger('1.5em') + '}';
    (doc.head || html).appendChild(css);
    doc.addEventListener('click', function (e) {
      if (now.sound || !e.target.closest || !e.target.closest(SOUND)) return;
      e.stopImmediatePropagation(); e.preventDefault();
      api.set({ sound: true });
    }, true);

    var shown;
    function apply() {
      gates.forEach(function (g) { g.gain.value = now.sound ? 1 : 0; });
      html.classList.toggle('vb-silent', !now.sound);
      html.classList.toggle('vb-big', now.text);
      if (now.calm || now.text || moved.length || grown.size) sheets();
      if (!html.hasAttribute('data-looks')) return;
      var look = api.look();
      if (look === shown) return;
      shown = look;
      if (look === 'light') html.removeAttribute('data-look'); else html.setAttribute('data-look', look);
      bar();
    }
    function bar() {
      var m = doc.querySelector('meta[name="theme-color"]');
      if (m && shown) m.content = lookOf(shown).bar;
    }
    doc.addEventListener('DOMContentLoaded', bar);

    now = load();
    // Opened from the arcade: its settings are at the end of the link. Only trusted when the visitor comes from there.
    var from = untail(root.location.hash);
    if (from) {
      root.history.replaceState(root.history.state, '', root.location.pathname + root.location.search + from.hash);
      if (String(doc.referrer).indexOf(ARCADE + '/') === 0) api.take(from.settings);
    }
    apply();
    // Changed in another tab, or evening came.
    root.addEventListener('storage', function (e) { if (e.key === KEY || e.key === FAVS || e.key === null) { now = load(); changed(); } });
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden) tick(); });
    var was = api.look();
    function tick() { var l = api.look(); if (l !== was) { was = l; changed(); } }
    root.setInterval(tick, 60e3);
  };
  return api;
});
