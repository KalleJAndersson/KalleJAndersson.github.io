/* Night Bus, the solo game: input and levels. The rules are in rules.js, the drawing in bus.js,
 * the level frame in shell.js. */
(function () {
  'use strict';
  var R = window.Rules, $ = function (id) { return document.getElementById(id); };
  var ride = null, seats = [], taps = false, began = 0;

  var face = Bus.face, label = Bus.label, wins = Bus.wins;

  // ---------- the ride ----------
  function blank() {
    ride = null; taps = false;
    Bus.clear();
    $('tray').innerHTML = '';
  }

  async function start(n) {
    blank();
    ride = R.newRide(n, Math.floor(Math.random() * 1e9));
    Bus.clear(ride);
    Shell.ask('👀 Watch who gets on and off');
    await Bus.run(Shell.wait, ride.cfg.hop);
    seats = Bus.seats();
    Shell.ask('💡 Uh oh…');
    await Bus.lightsOut(Shell.wait);
    question();
  }

  var ASK = { on: '🌙 Who is still on board?', off: '🏠 Who got off?', order: '🔢 First on, first tapped!' };
  function question() {
    if (ride.cfg.ask === 'off') wins().forEach(function (w) { w.classList.remove('full'); });
    ride.places = ride.cfg.ask === 'off' ? null : seats.map(function (s, i) { return s ? i : -1; }).filter(function (i) { return i >= 0; });
    count();
    began = Date.now();   // only the answer is timed: the ride takes as long for everyone
    ride.tray.forEach(function (id) {
      var b = document.createElement('button');
      b.innerHTML = face(id);
      b.dataset.id = id;
      b.setAttribute('aria-label', label(id));
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); pick(b, id); });
      b.addEventListener('click', function (e) { if (e.detail === 0) pick(b, id); }); // keyboard
      $('tray').appendChild(b);
    });
    taps = true;
  }
  function count() { Shell.ask(ASK[ride.cfg.ask] + '  ' + ride.found.length + '/' + ride.answer.length); }

  function pick(b, id) {
    if (!taps) return;
    var res = R.tap(ride, id);
    if (res === 'again') return;
    b.classList.remove('shake'); void b.offsetWidth;
    if (res === 'wrong') {
      b.classList.add('shake');
      // In the order question a wrong turn may still be right later on.
      if (ride.answer.indexOf(id) < 0) b.classList.add('no');
      if (Shell.miss()) finish(false);
      return;
    }
    b.classList.add('yes');
    place(id);
    count();
    if (ride.done) finish(true);
  }
  // Found animals light up a window (or wave from the pavement when they went home).
  function place(id) {
    if (ride.places) {
      var w = wins()[ride.cfg.ask === 'order' ? ride.places[ride.found.length - 1] : seats.indexOf(id)];
      w.classList.add('lit');
      w.querySelector('b').innerHTML = face(id);
    } else {
      var d = document.createElement('div');
      d.className = 'walker home';
      d.style.left = 10 + (ride.found.length - 1) * 80 / Math.max(5, ride.answer.length) + '%';
      d.innerHTML = face(id);
      $('folk').appendChild(d);
    }
  }
  async function finish(won) {
    var secs = (Date.now() - began) / 1000;
    taps = false;
    var st = $('stage'), count = ride.answer.length;
    if (!won) ride.answer.forEach(function (id) {
      if (ride.found.indexOf(id) < 0) { ride.found.push(id); place(id); $('tray').querySelector('[data-id="' + id + '"]').classList.add('was'); }
    });
    await Shell.wait(won ? 400 : 1600);
    st.classList.remove('dark');
    if (won) { st.classList.add('party'); await Shell.wait(900); Shell.win('All ' + count + ' of them. Sleep tight!', count, secs); }
    else Shell.lose('The driver lost count. One more trip?');
  }

  // ---------- the title ----------
  $('town').innerHTML = Bus.town();
  $('titleArt').innerHTML = '<div class="bus">' + Bus.svg() + '</div>';
  ['🐻', '🦊', '', '🐸', '🐰', '', '🐷', ''].forEach(function (a, i) {
    var w = $('titleArt').querySelectorAll('.win')[i];
    if (a) { w.classList.add('lit'); w.querySelector('b').innerHTML = '<span class="animal">' + Animals.svg(a) + '</span>'; }
    else w.classList.add('full', 'asleep');
  });

  [].forEach.call(document.querySelectorAll('.pic span'), function (e) { e.innerHTML = Animals.svg(e.textContent); });

  var TWISTS = {
    3: { pic: '🌫️', text: 'Foggy windows. Now you only see them at the door.' },
    7: { pic: '🧣', text: 'Look-alikes! Check the scarf.' },
    9: { pic: '🏠', text: 'New question: who got off?' },
    11: { pic: '🔢', text: 'Remember the order. First on, first tapped.' },
    12: { pic: '🔁', text: 'Some forget their umbrella and hop back on.' }
  };
  Shell.init({ levels: R.LEVELS, extra: R.EXTRA.length, expertStars: 50, levelName: 'Night', expertLabel: '🎓 Expert nights', expertRule: '6 extra nights. One heart, and everyone moves faster', start: start, blank: blank, twist: function (n) {
    if (TWISTS[n]) return TWISTS[n];
    var a = R.config(n).ask;
    return a === 'off' ? { pic: '🏠', text: 'Tonight: who got off?' } : a === 'order' ? { pic: '🔢', text: 'Tonight: first on, first tapped.' } : null;
  } });
  window.__game = { ride: function () { return ride; }, ready: function () { return taps; } };
})();
