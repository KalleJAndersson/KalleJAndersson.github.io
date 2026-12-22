/* Night Bus: drawing and input. The rules are in rules.js, the level frame in shell.js. */
(function () {
  'use strict';
  var R = window.Rules, $ = function (id) { return document.getElementById(id); };
  var ride = null, seats = [], taps = false;

  // ---------- the bus ----------
  // Eight windows: five upstairs, three downstairs beside the door. Units are the SVG's own.
  var WIN = [[20, 24], [78, 24], [136, 24], [194, 24], [252, 24], [20, 92], [78, 92], [136, 92]];
  function busSvg() {
    return '<svg viewBox="0 0 330 200">' +
      '<ellipse cx="165" cy="188" rx="150" ry="9" fill="#0005"/>' +
      '<rect x="6" y="8" width="314" height="164" rx="24" fill="#d8433b"/>' +
      '<rect x="6" y="74" width="314" height="11" fill="#ffe9c2"/>' +
      '<rect x="6" y="146" width="314" height="26" rx="12" fill="#a92e2f"/>' +
      '<rect x="258" y="92" width="50" height="40" rx="8" fill="#ffeeb0" class="cab"/>' +
      '<text x="283" y="123" font-size="27" text-anchor="middle">🦔</text>' +
      '<g class="door"><rect x="200" y="92" width="48" height="78" rx="7" fill="#2a1a2c"/>' +
      '<rect class="leaf l" x="200" y="92" width="24" height="78" rx="5" fill="#7fb7c9" stroke="#8a2527" stroke-width="3"/>' +
      '<rect class="leaf r" x="224" y="92" width="24" height="78" rx="5" fill="#7fb7c9" stroke="#8a2527" stroke-width="3"/></g>' +
      '<circle cx="315" cy="152" r="7" fill="#fff3b8"/>' +
      [66, 278].map(function (x) {
        return '<g class="wheel" style="transform-origin:' + x + 'px 172px"><circle cx="' + x + '" cy="172" r="21" fill="#231d2e"/><circle cx="' + x + '" cy="172" r="10" fill="#c9c4d4"/><path d="M' + (x - 9) + ' 172h18M' + x + ' 163v18" stroke="#77708a" stroke-width="3"/></g>';
      }).join('') + '</svg>' +
      WIN.map(function (w) {
        return '<div class="win" style="left:' + w[0] / 3.3 + '%;top:' + w[1] / 2 + '%"><i class="shape"></i><i class="eyes"></i><b></b></div>';
      }).join('');
  }
  function face(id) {
    var p = ride.riders[id];
    return '<span class="animal">' + p.animal + (p.scarf ? '<i class="scarf ' + p.scarf + '"></i>' : '') + '</span>';
  }
  function label(id) { var p = ride.riders[id]; return p.animal + (p.scarf ? ' with a ' + p.scarf + ' scarf' : ''); }
  function wins() { return [].slice.call($('bus').querySelectorAll('.win')); }
  function drawSeats() {
    wins().forEach(function (w, i) {
      w.classList.toggle('full', !!seats[i]);
      w.querySelector('b').innerHTML = seats[i] && ride.cfg.see ? face(seats[i]) : '';
    });
  }
  function sit(id) { var i = 0; while (seats[i]) i++; seats[i] = id; }

  // ---------- the ride ----------
  function blank() {
    ride = null; seats = []; taps = false;
    $('stage').className = '';
    $('bus').innerHTML = busSvg();
    $('folk').innerHTML = ''; $('tray').innerHTML = '';
  }
  function walker(id, cls) {
    var d = document.createElement('div');
    d.className = 'walker ' + cls;
    d.innerHTML = face(id);
    $('folk').appendChild(d);
    void d.offsetWidth; // so the first position is painted before it moves
    return d;
  }

  async function start(n) {
    blank();
    ride = R.newRide(n, Math.floor(Math.random() * 1e9));
    var c = ride.cfg, st = $('stage'), scroll = 0;
    if (Shell.expert()) c.hop = Math.round(c.hop * 0.6);
    st.style.setProperty('--hop', c.hop * 0.55 + 'ms');
    Shell.ask('👀 Watch who gets on and off');
    for (var i = 0; i < ride.stops.length; i++) {
      var stop = ride.stops[i];
      // the next ones wait at the stop, which rolls in with the street
      scroll -= 260;
      st.classList.add('drive');
      $('town').style.transform = 'translateX(' + scroll + 'px)';
      await Shell.wait(950);
      st.classList.remove('drive');
      st.classList.add('open');
      await Shell.wait(300);
      for (var j = 0; j < stop.off.length; j++) {
        seats[seats.indexOf(stop.off[j])] = null; drawSeats();
        var a = walker(stop.off[j], 'indoor');
        a.classList.add('leave');
        await Shell.wait(c.hop * 0.6);
        a.classList.add('gone');
        await Shell.wait(c.hop * 0.6);
        a.remove();
      }
      for (var k = 0; k < stop.on.length; k++) {
        var b = walker(stop.on[k], 'waiting');
        await Shell.wait(c.hop * 0.6);
        b.classList.add('board');
        await Shell.wait(c.hop * 0.5);
        b.remove();
        sit(stop.on[k]); drawSeats();
      }
      st.classList.remove('open');
      await Shell.wait(350);
      // The street jumps back unseen: it repeats every 780px.
      if (scroll <= -780) {
        scroll = 0;
        $('town').style.transition = 'none';
        $('town').style.transform = 'translateX(0)';
        void $('town').offsetWidth;
        $('town').style.transition = '';
      }
    }
    Shell.ask('💡 Uh oh…');
    st.classList.add('flicker');
    await Shell.wait(800);
    st.classList.remove('flicker');
    st.classList.add('dark');
    wins().forEach(function (w) { w.querySelector('b').innerHTML = ''; });
    await Shell.wait(300);
    question();
  }

  var ASK = { on: '🌙 Who is still on board?', off: '🏠 Who got off?', order: '🔢 First on, first tapped!' };
  function question() {
    if (ride.cfg.ask === 'off') wins().forEach(function (w) { w.classList.remove('full'); });
    ride.places = ride.cfg.ask === 'off' ? null : seats.map(function (s, i) { return s ? i : -1; }).filter(function (i) { return i >= 0; });
    count();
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
    taps = false;
    var st = $('stage'), count = ride.answer.length;
    if (!won) ride.answer.forEach(function (id) {
      if (ride.found.indexOf(id) < 0) { ride.found.push(id); place(id); $('tray').querySelector('[data-id="' + id + '"]').classList.add('was'); }
    });
    await Shell.wait(won ? 400 : 1600);
    st.classList.remove('dark');
    if (won) { st.classList.add('party'); await Shell.wait(900); Shell.win('All ' + count + ' of them. Sleep tight!', count); }
    else Shell.lose('The driver lost count. One more trip?');
  }

  // ---------- the street and the title ----------
  function town() {
    var one = '', x = 0, cols = ['#2c3a78', '#37306e', '#24406f', '#40356f'], hs = [92, 124, 78, 110, 138, 86, 116, 98];
    hs.forEach(function (h, i) {
      var w = 97.5;
      one += '<rect x="' + x + '" y="' + (150 - h) + '" width="' + (w + 1) + '" height="' + h + '" fill="' + cols[i % 4] + '"/>';
      if (i % 2) one += '<path d="M' + x + ' ' + (150 - h) + 'l' + w / 2 + ' -22l' + w / 2 + ' 22z" fill="' + cols[(i + 1) % 4] + '"/>';
      for (var r = 0; r < Math.floor(h / 34); r++) for (var c = 0; c < 3; c++)
        one += '<rect x="' + (x + 14 + c * 27) + '" y="' + (150 - h + 12 + r * 32) + '" width="14" height="17" rx="2" fill="' + ((i * 5 + r * 3 + c * 7) % 4 ? '#1a2354' : '#ffd97a') + '"/>';
      x += w;
    });
    return '<svg width="1560" height="150" viewBox="0 0 1560 150"><g>' + one + '</g><g transform="translate(780)">' + one + '</g></svg>';
  }
  $('town').innerHTML = town();
  $('titleArt').innerHTML = '<div class="bus">' + busSvg() + '</div>';
  ['🐻', '🦊', '', '🐸', '🐰', '', '🐷', ''].forEach(function (a, i) {
    var w = $('titleArt').querySelectorAll('.win')[i];
    if (a) { w.classList.add('lit'); w.querySelector('b').innerHTML = '<span class="animal">' + a + '</span>'; }
    else w.classList.add('full', 'asleep');
  });

  var TWISTS = {
    3: { pic: '🌫️', text: 'Foggy windows. Now you only see them at the door.' },
    7: { pic: '🧣', text: 'Look-alikes! Check the scarf.' },
    9: { pic: '🏠', text: 'New question: who got off?' },
    11: { pic: '🔢', text: 'Remember the order. First on, first tapped.' },
    12: { pic: '🔁', text: 'Some forget their umbrella and hop back on.' }
  };
  Shell.init({ levels: R.LEVELS, levelName: 'Night', expertRule: 'One heart, and everyone moves faster', start: start, blank: blank, twist: function (n) {
    if (TWISTS[n]) return TWISTS[n];
    var a = R.config(n).ask;
    return a === 'off' ? { pic: '🏠', text: 'Tonight: who got off?' } : a === 'order' ? { pic: '🔢', text: 'Tonight: first on, first tapped.' } : null;
  } });
  window.__game = { ride: function () { return ride; }, ready: function () { return taps; } };
})();
