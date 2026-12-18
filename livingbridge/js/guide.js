/* Living Bridge: picture guided start with the shared guide (../shared/guide.js).
 * Ravine 1 teaches grow, snip and cross by playing. Ravine 2 teaches steering.
 * Cells on the canvas have no element of their own, so #zone (inside #stage) is
 * moved over the cell the hand should point at.
 */
(function () {
  'use strict';
  var G = window.__lb;
  if (!window.GameGuide || !G) return;
  var zone = document.getElementById('zone');

  function at(key) {
    var r = key && G.cellRect(key);
    if (!r) return null;
    zone.style.left = r.left + 'px'; zone.style.top = r.top + 'px';
    zone.style.width = r.size + 'px'; zone.style.height = r.size + 'px';
    return '#zone';
  }
  function tips(wild) {
    var st = G.state(), out = [];
    if (!st) return out;
    for (var k in st.cells) if (st.cells[k].tip && !!st.cells[k].wild === wild) out.push(k);
    return out;
  }
  function level() { var m = G.mode(); return m && m.kind === 'level' ? m.idx : -1; }
  function far() { var st = G.state(), x = 0; if (!st) return 0; for (var k in st.cells) if (!st.cells[k].wild) x = Math.max(x, st.cells[k].x); return x; }
  function across() { var st = G.state(); return st && LB.bestPath(st, 1); }

  var first = window.GameGuide.create({
    key: 'livingBridge.guide.v1',
    blocked: function () { return G.screen() !== 'play' || level() !== 0 || G.crossing(); },
    steps: [
      { id: 'grow', target: '#growBtn', pic: '🌞 ➜ 🌱', text: 'Tap the sun: one day passes',
        sub: 'Your vine grows one step a day',
        progress: function () { return [G.state() ? G.state().day : 0, 3, '🌞']; },
        done: function (e) { return e.type === 'shoot'; },
        skipIf: function () { return tips(true).length > 0; } },
      { id: 'snip', target: function () { return at(tips(true)[0]) || '#growBtn'; },
        pic: '✂️ 🌿', text: 'A hungry shoot! Tap it twice',
        sub: 'Shoots eat the sun your bridge needs',
        done: function (e) { return e.type === 'snip'; },
        skipIf: function () { return !tips(true).length; } },
      { id: 'reach', target: '#growBtn', pic: '🌱 ➜ 🪨', text: 'Grow to the far cliff',
        sub: 'Snip any new shoot ✂️',
        progress: function () { return [far() + 1, G.state() ? G.state().lv.w : 6, '🌱']; },
        back: function () { return tips(true).length ? 'snip' : null; },
        check: function () { return !!across(); } },
      { id: 'rings', target: '#needs', pic: '🐞 ⇄ 🟫', text: 'Every 2 days old = 1 more ring',
        sub: 'The ladybird needs 1 ring. An extra ring and an early bell give ⭐⭐', button: 'OK ▶' },
      { id: 'cross', target: '#crossBtn', pic: '🔔 🐞', text: 'Ring the bell: let it cross!',
        done: function (e) { return e.type === 'cross'; } }
    ]
  });

  var second = window.GameGuide.create({
    key: 'livingBridge.guide2.v1',
    blocked: function () { return G.screen() !== 'play' || level() !== 1 || G.crossing(); },
    steps: [
      { id: 'steer', target: function () { return at(tips(false)[0]) || '#growBtn'; },
        pic: '👆🌱 ➜ 👆⬜', text: 'Tap the bud, then where it should grow',
        sub: 'Steer round the rock 🪨',
        done: function (e) { return e.type === 'steer'; } }
    ]
  });

  window.LBGuide = {
    event: function (type) { first.event(type); second.event(type); },
    level: function (mode) {
      if (!mode || mode.kind !== 'level') return;
      if (mode.idx === 0) first.auto(true);
      if (mode.idx === 1) second.auto(true);
    },
    again: function () { first.restart(); second.restart(); }
  };
})();
