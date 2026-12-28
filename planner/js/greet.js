// The creatures the player has won say hello when the arcade opens (Kalle, 28 Dec 2026: "Creatures you look after").
// Up to three peek up from the lower edge for a few seconds, with the hats and the size they have, and say so when they are
// hungry. A tap leads to the cabin (cabin.html on the games' address), where they are fed and petted.
// Who was won comes from the mailbox (me.pets of GET /ranking), how they are doing from the games ("mb.care", js/player.js).
(function (root) {
  'use strict';
  var MOST = 3, STAYS = 9000, AGAIN = 10 * 60e3, LS_GREETED = 'planner.greeted';

  // ---------- rules (no DOM) ----------
  // Who says hello today: the hungry ones first, and not the same ones every day. pets: [week], care: "mb.care".
  // Returns [{ week, hungry, size, hat }].
  function who(C, pets, care, day) {
    var all = pets.concat(Object.keys(care || {})).filter(function (w, i, a) { return /^\d{4}-\d\d-\d\d$/.test(w) && a.indexOf(w) === i; }).sort();
    var turn = all.length ? Math.round(Date.parse(day + 'T00:00:00Z') / 864e5) % all.length : 0;
    all = all.slice(turn).concat(all.slice(0, turn)).map(function (w) {
      var c = C.careOf(care, w);
      return { week: w, hungry: c.fed !== day, size: C.sizeOf(c.n), hat: c.hat };
    });
    return all.filter(function (p) { return p.hungry; }).concat(all.filter(function (p) { return !p.hungry; })).slice(0, MOST);
  }
  // "The Sleepy Player" is called Sleepy Player.
  function words(name, list) {
    var hungry = list.filter(function (p) { return p.hungry; }).length;
    return { hi: 'Hi, ' + name.replace(/^The (?=\S+ Player$)/, '') + '!', more: !hungry ? '' : hungry > 1 ? 'We\u2019re hungry!' : list.length > 1 ? 'One of us is hungry!' : 'I\u2019m hungry!' };
  }

  var api = { who: who, words: words };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- browser ----------
  var doc = root.document, C = root.Creatures, P = root.PlannerPlayer, V = root.VBSettings, done = false;
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function today() { var d = new Date(), two = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }

  // Called every time the mailbox has answered; they come once per visit.
  api.hello = function (pets) {
    if (done) return;
    var care = null, ago = Date.now() - (Number(read(LS_GREETED)) || 0);
    try { care = JSON.parse(read('mb.care')); } catch (e) { /* none yet */ }
    var list = who(C, pets, care, today());
    if (!list.length) return;
    done = true;
    if (ago >= 0 && ago < AGAIN) return;
    setTimeout(function wait() {
      // Not behind a window, and not while nobody looks.
      if (doc.hidden || doc.querySelector('dialog[open]')) { setTimeout(wait, 1500); return; }
      show(list);
    }, 900);
  };
  function show(list) {
    var a = doc.createElement('a'), row = doc.createElement('span'), say = doc.createElement('span'), b = doc.createElement('b'), text = words(P.name(), list), timer;
    try { localStorage.setItem(LS_GREETED, String(Date.now())); } catch (e) { /* private mode */ }
    a.id = 'greet'; a.className = 'shelf-link' + (V.calm() ? ' calm' : ''); // shelf-link: js/player.js takes the player along
    a.href = P.GAMES + '/cabin.html?feed'; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', text.hi + ' ' + text.more + ' To your creatures in the cabin');
    say.className = 'greet-say'; b.textContent = text.hi; say.appendChild(b); if (text.more) say.appendChild(doc.createTextNode(text.more));
    row.className = 'greet-row';
    list.forEach(function (p, i) {
      var s = doc.createElement('span');
      s.innerHTML = C.draw(p.week, false, false, p.hat); // our own drawing, nothing from outside in it
      s.style.setProperty('--size', p.size); s.style.setProperty('--wait', i * 0.18 + 's');
      row.appendChild(s);
    });
    a.appendChild(say); a.appendChild(row); doc.body.appendChild(a);
    function leave() { a.classList.add('gone'); setTimeout(function () { a.remove(); }, 700); }
    function stay() { clearTimeout(timer); }
    function soon() { stay(); timer = setTimeout(leave, STAYS); }
    ['pointerenter', 'focus'].forEach(function (e) { a.addEventListener(e, stay); });
    ['pointerleave', 'blur'].forEach(function (e) { a.addEventListener(e, soon); });
    a.addEventListener('click', function () { stay(); setTimeout(leave, 300); });
    soon();
  }
  root.Greet = api;
})(typeof self !== 'undefined' ? self : this);
