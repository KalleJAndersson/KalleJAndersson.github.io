/* Kernel Panic: hands the rules, the look and the sounds to the frame in shared/mazekit/shell.js. */
(function () {
  'use strict';
  var R = window.Rules, T = window.Theme, A = window.Art, P = window.MazePaint;
  var ICON = { power: '💥', bomb: '🌽', speed: '👟' };
  window.MazeKit.start({
    rules: R, theme: T, birds: true, lead: false,
    pics: [
      ['Pop your friends', function (c) { A.at(c, -14, 4, 0.72, T.bomb, '#3d8bff'); T.pop(c, 24, -16, 9, 0); T.pop(c, 32, 10, 8, 1); T.pop(c, 14, 24, 7, 0); }],
      ['Hide in popcorn', function (c) { P.guy(c, 0, -6, 54, { look: '🐰', color: '#3d8bff', face: 0 }, 0); A.at(c, -22, 28, 0.5, T.soft, 0); A.at(c, 22, 28, 0.5, T.soft, 1); }],
      ['Eat it, get stronger', function (c) { A.at(c, -18, 8, 0.6, T.soft, 1); c.font = '900 30px sans-serif'; c.textAlign = 'center'; c.fillText('💥', 26, 14); }]
    ],
    bits: function () { return ['#fff8e2', '#ffedb8', '#ffc94a']; }, chips: ['#5bd6cc', '#35b9b4', '#ffe14d'],
    rank: function (g, p) { return p.out ? 0 : 1; },
    chip: function () { return ''; },
    line: function (g, p) {
      var next = R.PERKS[Math.floor(p.ate / R.FEED) % 3];
      return '<span>🌽 ' + (p.max - p.live) + '</span><span>💥 ' + p.power + '</span><span class="bar"><i style="width:' + (p.ate % R.FEED) / R.FEED * 100 + '%"></i><b>🍿 → ' + ICON[next] + '</b></span>';
    },
    say: { power: '💥 Bigger pop', bomb: '🌽 One more cob', speed: '👟 Faster', steal: 'Chain!', hurry: 'Cups coming down!', lost: 'Popped!', invite: 'Kernel Panic! Pop the corn, not yourself. Join my party:' },
    sounds: {
      drop: [['sine', 520, 260, 0.12, 0.16]], boom: [['square', 150, 45, 0.22, 0.12], ['triangle', 900, 300, 0.06, 0.12, 0.03], ['triangle', 1200, 500, 0.05, 0.1, 0.09], ['triangle', 1000, 380, 0.05, 0.1, 0.15]], eat: [['triangle', 420, 640, 0.05, 0.12]],
      perk: [['triangle', 523, 523, 0.07, 0.18], ['triangle', 784, 784, 0.07, 0.18, 0.07], ['triangle', 1047, 1047, 0.16, 0.18, 0.14]], ouch: [['sawtooth', 700, 120, 0.35, 0.1], ['triangle', 900, 200, 0.35, 0.16]], thud: [['sine', 130, 50, 0.16, 0.3]],
      hurry: [['square', 440, 440, 0.1, 0.07], ['square', 440, 440, 0.1, 0.07, 0.16], ['square', 660, 660, 0.24, 0.07, 0.32]], tick: [['triangle', 520, 520, 0.08, 0.16]], go: [['triangle', 880, 880, 0.28, 0.2]],
      win: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]], lose: [['triangle', 392, 370, 0.2, 0.18], ['triangle', 311, 260, 0.45, 0.18, 0.2]]
    }
  });
})();
