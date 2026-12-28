/* To Dye For: hands the rules, the look and the sounds to the frame in shared/mazekit/shell.js. */
(function () {
  'use strict';
  var R = window.Rules, T = window.Theme, A = window.Art, C = window.MazePaint.COLORS;
  var counted = null, counts = [];
  function count(g, p) { var k = g.paint.join(); if (counted !== k) { counted = k; counts = R.count(g); } return counts[p.i] || 0; }
  window.MazeKit.start({
    rules: R, theme: T, lead: true,
    pics: [
      ['Splash your colour', function (c) { A.at(c, 0, 4, 0.8, T.splat, C[1]); A.at(c, 0, -2, 0.55, T.bomb, C[1]); }],
      ['Set off a balloon to steal it', function (c) { A.at(c, -26, 4, 0.55, T.splat, C[1]); A.at(c, 26, 2, 0.55, T.bomb, C[0]); A.P(c, 'M-6 0 H4 M0 -5 L6 0 L0 5', null, '#fff', 4); }],
      ['Most colour wins', function (c) { [1, 1, 0, 1, 1, 2, 3, 1, 2].forEach(function (k, i) { A.R(c, -27 + i % 3 * 18, -27 + ((i / 3) | 0) * 18, 17, 17, 4, C[k]); }); }]
    ],
    bits: function (by) { return [C[by] || '#fff', C[by] || '#fff', '#fff']; }, chips: ['#fff3da', '#e8b866', '#c98f45'], fade: '255,240,208',
    rank: count, chip: count,
    line: function (g, p) { return '<span>🎈 ' + (p.max - p.live) + '</span><span>💦 ' + p.power + '</span><span>👟 ' + Math.round((p.speed - 3.5) / 0.35 + 1) + '</span>'; },
    say: { power: '💦 Bigger splash', bomb: '🎈 One more balloon', speed: '👟 Faster', steal: 'Stolen!', hit: 'Splat!', hurry: '10 seconds!', lost: 'Not enough colour!', invite: 'To Dye For! The most colour wins. Join my party:' },
    sounds: {
      drop: [['sine', 300, 520, 0.12, 0.16]], boom: [['sine', 700, 130, 0.18, 0.2], ['sine', 320, 900, 0.09, 0.1, 0.08], ['sine', 500, 1200, 0.07, 0.07, 0.15]], eat: [],
      perk: [['triangle', 523, 523, 0.07, 0.18], ['triangle', 784, 784, 0.07, 0.18, 0.07], ['triangle', 1047, 1047, 0.16, 0.18, 0.14]], ouch: [['sine', 900, 160, 0.3, 0.2], ['triangle', 240, 420, 0.3, 0.1, 0.2]], thud: [],
      hurry: [['square', 660, 660, 0.1, 0.06], ['square', 660, 660, 0.1, 0.06, 0.16], ['square', 880, 880, 0.24, 0.06, 0.32]], tick: [['triangle', 520, 520, 0.08, 0.16]], go: [['triangle', 880, 880, 0.28, 0.2]],
      win: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]], lose: [['triangle', 392, 370, 0.2, 0.18], ['triangle', 311, 260, 0.45, 0.18, 0.2]]
    }
  });
})();
