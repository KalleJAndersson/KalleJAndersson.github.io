/* Before the Tide: guided first castle, with the shared picture guide (../shared/guide.js).
 * No rules screen: a new player lands on the sand and a hand shows the loop by playing it.
 * Tower on the damp sand, dig a moat, pile a wall, let the tide in. Pat and shells are
 * shown on the last card. game.js reports what happens through TideGuide.event().
 *
 * Spots on the beach have no element of their own, so #zoneA (inside #guideZones, laid
 * over the canvas) is moved to the area the hand should point at.
 */
(function () {
  'use strict';
  var R = window.SandRules, G = window.__tide;
  if (!window.GameGuide || !G) return;

  var zone = document.getElementById('zoneA');
  function st() { return G.state(); }
  function firstTower() { var t = st().towers; return t.length ? t[0] : null; }
  // place #zoneA over beach cells x0..x1, y0..y1 (grid units) and return its selector
  function area(x0, y0, x1, y1) {
    x0 = Math.max(1, x0); x1 = Math.min(R.W - 1, x1); y0 = Math.max(1, y0); y1 = Math.min(R.H - 2, y1);
    var cs = G.CS;
    zone.style.left = x0 * cs + 'px'; zone.style.top = y0 * cs + 'px';
    zone.style.width = (x1 - x0) * cs + 'px'; zone.style.height = (y1 - y0) * cs + 'px';
    return '#zoneA';
  }
  // where the sea is right now, along the middle of the beach
  function waterline() {
    var s = st(), x = 48, y = R.H - 1;
    while (y > 0 && s.flooded[y * R.W + x]) y--;
    return y;
  }
  function useTool(name, pic, label) {
    return function () {
      if (G.tool() === name) return null;
      return { sel: '.tool[data-tool="' + name + '"]', pic: pic, text: 'Pick ' + label };
    };
  }
  var building = function () { return st().phase !== 'build'; };

  var STEPS = [
    { id: 'tower',
      target: function () { return area(30, 25, 66, Math.min(38, waterline() - 6)); },
      route: useTool('tower', '🪣 👆', 'the bucket'),
      pic: '👆 ➜ 🏰', text: 'Tap the darker, damp sand',
      sub: 'Your bucket makes a tower',
      done: function (e) { return e.type === 'tower'; },
      skipIf: function () { return st().towers.length > 0 || building(); } },

    { id: 'dig',
      target: function () {
        var t = firstTower(), y = t ? Math.min(t.y + 9, waterline() - 3) : 40, x = t ? t.x : 48;
        return area(x - 13, y - 1.5, x + 13, y + 2);
      },
      route: useTool('dig', '⛏️ 👆', 'the spade'),
      pic: '👆 ↔ 🌊', text: 'Drag here to dig a moat',
      sub: 'Moats calm the waves. The sand goes in your bucket.',
      progress: function () { return [G.dug() * 10, 40, '🪣']; },
      check: function () { return G.dug() * 10 >= 40; },
      skipIf: building },

    { id: 'wall',
      target: function () {
        var t = firstTower(), y = t ? t.y + 4.5 : 36, x = t ? t.x : 48;
        return area(x - 11, y - 1.5, x + 11, y + 1.5);
      },
      route: useTool('build', '🏰 👆', 'Pile'),
      pic: '👆 ↔ 🧱', text: 'Drag here to build a wall',
      sub: 'It keeps the sea away from your tower',
      progress: function () { return [G.piled() * 10, 50, '🏰']; },
      check: function () { return G.piled() * 10 >= 50; },
      skipIf: building },

    { id: 'tide', target: '#mainBtn',
      pic: '🏰 ➜ 🌊', text: 'Let the tide come in!',
      sub: 'No rush. You can build more first.',
      done: function (e) { return e.type === 'tide'; },
      skipIf: building },

    { id: 'end', card: true,
      pic: '🌊 🏰 🌊',
      text: 'Will your castle hold?',
      sub: '<span class="g-strip"><span>🖐 Pat walls firm</span><span>🐚 Tap shells</span><span>⏩ Speed</span></span>' +
        '<div style="margin-top:6px">At sunset you get a postcard 📮</div>',
      button: 'Watch ▶' }
  ];

  var guide = window.GameGuide.create({
    key: 'beforeTheTide.guide.v1',
    steps: STEPS,
    blocked: function () { return G.screen() !== 'play'; }
  });
  window.TideGuide = guide;
})();
