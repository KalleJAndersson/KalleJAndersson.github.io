/* Night Bus: drawing the bus, the street and a ride. Used by the solo game (game.js) and the
 * party game (party.js); both pages have #stage with #town, #bus and #folk in it. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var ride = null, seats = [], known = [];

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
      var full = !!seats[i] && known[i];
      w.classList.toggle('full', full);
      w.querySelector('b').innerHTML = full && ride.cfg.see ? face(seats[i]) : '';
    });
  }
  function sit(id, seat, seen) {
    var i = seat;
    if (i === undefined) { i = 0; while (seats[i]) i++; }
    seats[i] = id; known[i] = seen;
  }
  function flash(i) {
    var w = wins()[i];
    w.classList.remove('flash'); void w.offsetWidth; w.classList.add('flash');
  }

  // ---------- the ride ----------
  function clear(r) {
    ride = r || null; seats = []; known = [];
    $('stage').className = '';
    $('bus').innerHTML = busSvg();
    $('folk').innerHTML = '';
  }
  function walker(html, cls) {
    var d = document.createElement('div');
    d.className = 'walker ' + cls;
    d.innerHTML = html;
    $('folk').appendChild(d);
    void d.offsetWidth; // so the first position is painted before it moves
    return d;
  }
  function sneak(who) {
    var d = walker('<span class="animal">' + who + '</span>', 'sneak');
    setTimeout(function () { d.remove(); }, 1100);
  }

  /* Plays all stops of a ride, up to the moment the lights go out.
   * wait(ms) is a promise; it never resolves once the player has left.
   * door (party, pairs): the only door this player sees. What happens at the other one is
   * just a "?" behind the bus. undefined = sees everything, -1 = sees nothing.
   * stop.seat / stop.door / ride.sneak exist only in party rides (party-rules.js). */
  async function run(wait, hop, door) {
    var st = $('stage'), scroll = 0;
    function sees(stop, id) { return door === undefined || stop.door[id] === door; }
    st.style.setProperty('--hop', hop * 0.55 + 'ms');
    for (var i = 0; i < ride.stops.length; i++) {
      var stop = ride.stops[i], sn = ride.sneak;
      // the next ones wait at the stop, which rolls in with the street
      scroll -= 260;
      st.classList.add('drive');
      $('town').style.transform = 'translateX(' + scroll + 'px)';
      await wait(950);
      st.classList.remove('drive');
      st.classList.add('open');
      await wait(300);
      if (sn && sn.stop === i && (door === undefined || sn.door === door)) sneak(sn.who);
      for (var j = 0; j < stop.off.length; j++) {
        var from = seats.indexOf(stop.off[j]), seenOff = sees(stop, stop.off[j]);
        seats[from] = null;
        // Someone who slips out through the other door still seems to be sitting there.
        if (seenOff) { drawSeats(); if (stop.seat) flash(from); }
        var a = walker(seenOff ? face(stop.off[j]) : '❔', seenOff ? 'indoor' : 'other');
        a.classList.add('leave');
        await wait(hop * 0.6);
        a.classList.add('gone');
        await wait(hop * 0.6);
        a.remove();
      }
      for (var k = 0; k < stop.on.length; k++) {
        var id = stop.on[k], seenOn = sees(stop, id), b = walker(seenOn ? face(id) : '❔', seenOn ? 'waiting' : 'other');
        await wait(hop * 0.6);
        b.classList.add('board');
        await wait(hop * 0.5);
        b.remove();
        sit(id, stop.seat && stop.seat[id], seenOn);
        if (seenOn) { drawSeats(); if (stop.seat) flash(seats.indexOf(id)); }
      }
      st.classList.remove('open');
      await wait(350);
      // The street jumps back unseen: it repeats every 780px.
      if (scroll <= -780) {
        scroll = 0;
        $('town').style.transition = 'none';
        $('town').style.transform = 'translateX(0)';
        void $('town').offsetWidth;
        $('town').style.transition = '';
      }
    }
  }
  async function lightsOut(wait) {
    var st = $('stage');
    st.classList.add('flicker');
    await wait(800);
    st.classList.remove('flicker');
    dark();
    await wait(300);
  }
  function dark() {
    $('stage').classList.add('dark');
    wins().forEach(function (w) { w.querySelector('b').innerHTML = ''; });
  }
  // How long run + lightsOut take, in ms.
  function time(r, hop) {
    return r.stops.reduce(function (ms, s) { return ms + 1600 + s.off.length * hop * 1.2 + s.on.length * hop * 1.1; }, 1100);
  }

  // ---------- the street ----------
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

  window.Bus = { svg: busSvg, town: town, face: face, label: label, wins: wins, clear: clear, run: run,
    lightsOut: lightsOut, dark: dark, time: time, seats: function () { return seats; } };
})();
