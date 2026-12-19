/*
 * phone.js: small shared helper for playing on a phone.
 *
 * Adds classes to <html>: "phone" on touch phones (never on desktop or tablets),
 * plus "portrait" or "landscape". Games use them in CSS to make text and buttons
 * bigger without touching the desktop layout.
 *
 * Games that need a wide screen set <html data-phone="landscape">. On a phone held
 * upright they then show a card asking to turn the phone sideways, with a
 * "Play fullscreen" button where the browser allows it (Android).
 * Games laid out for an upright phone set <html data-phone="portrait"> and get the
 * opposite card when the phone is turned sideways.
 *
 * window.PHONE = { is: bool, portrait: bool } is kept up to date.
 * PHONE.wideWidth(w, h) gives the stage width to use for a w x h stage: on a phone held
 * sideways the stage grows wider to fill the screen (up to 1.4 w), so the side panels can
 * move out to the edges instead of covering the playfield. Elsewhere it is just w.
 */
(function () {
  var root = document.documentElement;
  var touch = window.matchMedia ? window.matchMedia('(hover: none) and (pointer: coarse)') : { matches: false };
  var api = window.PHONE = { is: false, portrait: false };

  var TXT = {
    landscape: {
      en: { title: 'Turn your phone sideways', body: 'This game is made for a wide screen.', full: 'Play fullscreen', anyway: 'Play upright anyway' },
      sv: { title: 'Vänd telefonen på sidan', body: 'Spelet är gjort för en bred skärm.', full: 'Spela i helskärm', anyway: 'Spela ändå' }
    },
    portrait: {
      en: { title: 'Turn your phone upright', body: 'On a phone this game is laid out for holding it upright.', full: '', anyway: 'Play sideways anyway' },
      sv: { title: 'Håll telefonen upprätt', body: 'På en telefon är spelet gjort för att hållas upprätt.', full: '', anyway: 'Spela ändå' }
    }
  };
  var card = null, dismissed = false;

  function canFull() {
    return !!(document.fullscreenEnabled && root.requestFullscreen);
  }
  function goFull() {
    try {
      var p = root.requestFullscreen({ navigationUI: 'hide' });
      if (p && p.then) {
        p.then(function () {
          if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
        }).catch(function () {});
      }
    } catch (e) { /* not allowed */ }
  }

  function buildCard() {
    card = document.createElement('div');
    card.id = 'phoneTurn';
    card.innerHTML =
      '<div class="pt-box"><div class="pt-icon">\u{1F4F1}</div><b class="pt-title"></b><p class="pt-body"></p>' +
      '<button type="button" class="pt-full"></button><button type="button" class="pt-anyway"></button></div>';
    var css = document.createElement('style');
    css.textContent =
      '#phoneTurn{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;' +
      'background:rgba(10,14,22,.92);color:#fff;font:16px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;padding:24px}' +
      '#phoneTurn.show{display:flex}' +
      '#phoneTurn .pt-box{max-width:300px;display:flex;flex-direction:column;align-items:center;gap:10px}' +
      '#phoneTurn .pt-icon{font-size:56px;animation:ptTurn 2.4s ease-in-out infinite}' +
      '#phoneTurn.up .pt-icon{animation-name:ptUp}' +
      '#phoneTurn .pt-title{font-size:22px}' +
      '#phoneTurn p{margin:0;opacity:.85}' +
      '#phoneTurn button{font:inherit;font-weight:bold;border:0;border-radius:12px;padding:12px 22px;min-width:220px;cursor:pointer;box-shadow:none;transform:none}' +
      '#phoneTurn .pt-full{background:#ffd34d;color:#222}' +
      '#phoneTurn .pt-anyway{background:transparent;color:#fff;text-decoration:underline;font-weight:normal;opacity:.75}' +
      '@keyframes ptTurn{0%,30%{transform:rotate(0)}55%,85%{transform:rotate(-90deg)}100%{transform:rotate(0)}}' +
      '@keyframes ptUp{0%,30%{transform:rotate(-90deg)}55%,85%{transform:rotate(0)}100%{transform:rotate(-90deg)}}';
    document.head.appendChild(css);
    document.body.appendChild(card);
    card.querySelector('.pt-full').addEventListener('click', goFull);
    card.querySelector('.pt-anyway').addEventListener('click', function () { dismissed = true; update(); });
  }

  function lang() { return /^sv/i.test(root.lang || '') ? 'sv' : 'en'; }

  function update() {
    var w = window.innerWidth, h = window.innerHeight;
    var small = Math.min(screen.width || w, screen.height || h) < 600 || Math.min(w, h) < 500;
    api.is = !!(touch.matches && small);
    api.portrait = h > w;
    root.classList.toggle('phone', api.is);
    root.classList.toggle('portrait', api.is && api.portrait);
    root.classList.toggle('landscape', api.is && !api.portrait);
    var want = root.getAttribute('data-phone');
    if (!TXT[want] || !document.body) return;
    var need = api.is && (want === 'landscape' ? api.portrait : !api.portrait) && !dismissed;
    if (need && !card) buildCard();
    if (card) {
      var t = TXT[want][lang()];
      card.querySelector('.pt-title').textContent = t.title;
      card.querySelector('.pt-body').textContent = t.body;
      var full = card.querySelector('.pt-full');
      full.textContent = t.full;
      full.style.display = t.full && canFull() ? '' : 'none';
      card.querySelector('.pt-anyway').textContent = t.anyway;
      card.classList.toggle('up', want === 'portrait');
      card.classList.toggle('show', need);
    }
  }

  update();
  window.addEventListener('resize', update);
  window.addEventListener('orientationchange', function () { setTimeout(update, 200); });
  if (touch.addEventListener) touch.addEventListener('change', update);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', update);
  api.update = update;
  api.wideWidth = function (w, h) {
    update();
    if (!api.is || api.portrait) return w;
    return Math.round(Math.min(w * 1.4, Math.max(w, h * window.innerWidth / window.innerHeight)));
  };
})();
