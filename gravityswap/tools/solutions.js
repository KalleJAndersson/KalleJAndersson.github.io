/* Known-good bridges for every island. The tests run them and tools/sim.js prints how close
   each comes to breaking. Each entry is a list of [material, x1, y1, x2, y2, ...] paths. */
'use strict';
var GS = require('../js/rules.js');
var truss = GS.trussPaths;
function ropes(mat, pin, nodes) { return nodes.map(function (n) { return [mat, pin[0], pin[1], n[0], n[1]]; }); }
module.exports = {
  hop: [['plank', 260, 400, 340, 400]],
  prop: [['plank', 220, 400, 300, 400, 380, 400], ['rod', 220, 480, 300, 400, 380, 480]],
  truss: truss(180, 420, 400, 80, 3),
  rope: [['plank', 160, 400, 240, 400, 300, 400, 360, 400, 440, 400]]
    .concat(ropes('rope', [220, 200], [[240, 400], [300, 400]]), ropes('rope', [380, 200], [[360, 400]]))
    .concat(ropes('rope', [220, 600], [[240, 400], [300, 400]]), ropes('rope', [380, 600], [[360, 400]])),
  sidewind: [['plank', 180, 380, 260, 380, 340, 380, 420, 380], ['rod', 180, 460, 260, 380], ['rod', 420, 460, 340, 380]],
  ram: truss(140, 460, 400, 80, 4).concat([['rod', 140, 320, 220, 400], ['rod', 460, 320, 380, 400]]),
  double: truss(140, 460, 400, 80, 4),
  steps: [['plank', 140, 440, 220, 440, 300, 400, 380, 380, 460, 360], ['rod', 140, 520, 220, 440, 280, 480, 300, 400, 320, 480, 380, 380, 460, 440]],
  spin: truss(140, 460, 400, 80, 4).concat([['rod', 140, 320, 220, 400], ['rod', 460, 320, 380, 400]]),
  great: truss(100, 260, 400, 80, 2).concat([['plank', 260, 400, 340, 400], ['rod', 260, 480, 260, 400], ['rod', 340, 480, 340, 400], ['rod', 260, 480, 340, 400]], truss(340, 500, 400, 80, 2))
};
