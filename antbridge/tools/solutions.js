/* Known-good bridges for every level. The tests run them and the balance script prints
   how close each one comes to breaking. Each entry is a list of [material, x1, y1, x2, y2, ...] paths. */
'use strict';
function warren(x0, x1, y, depth, panels, top, under, tieL, tieR) {
  // a road of `panels` twigs from x0 to x1 at height y, with a zig-zag of `under` below it
  var out = [], w = (x1 - x0) / panels, deck = [top], i;
  for (i = 0; i <= panels; i++) deck.push(x0 + w * i, y);
  out.push(deck);
  var zig = [under, x0, y];
  for (i = 0; i < panels; i++) zig.push(x0 + w * (i + 0.5), y + depth, x0 + w * (i + 1), y);
  out.push(zig);
  var chord = [under];
  for (i = 0; i < panels; i++) chord.push(x0 + w * (i + 0.5), y + depth);
  if (chord.length > 3) out.push(chord);
  if (tieL) out.push([under, tieL[0], tieL[1], x0 + w * 0.5, y + depth]);
  if (tieR) out.push([under, x1 - w * 0.5, y + depth, tieR[0], tieR[1]]);
  return out;
}
module.exports = {
  crack: [['twig', 440, 360, 520, 360]],
  puddle: [['twig', 400, 340, 480, 340, 560, 340], ['needle', 400, 420, 480, 340, 560, 420]],
  gutter: warren(360, 600, 320, 80, 3, 'twig', 'needle', [360, 400], [600, 400]),
  pebble: [].concat(
    warren(300, 460, 320, 80, 2, 'twig', 'needle', [300, 400], [460, 420]),
    [['twig', 460, 320, 500, 320], ['needle', 460, 420, 460, 320], ['needle', 500, 420, 500, 320], ['needle', 460, 420, 500, 320]],
    warren(500, 660, 320, 80, 2, 'twig', 'needle', [500, 420], [660, 400])),
  stem: [['twig', 320, 360, 400, 360, 480, 360, 560, 360, 640, 360],
    ['silk', 360, 180, 400, 360], ['silk', 360, 180, 480, 360], ['silk', 600, 180, 480, 360], ['silk', 600, 180, 560, 360]],
  cargo: warren(300, 620, 340, 80, 4, 'twig', 'needle', [300, 420], [620, 420]).concat([['=twig', 340, 420, 380, 340], ['=twig', 580, 420, 540, 340], ['=twig', 300, 340, 340, 420], ['=twig', 620, 340, 580, 420]]),
  uphill: [['twig', 340, 400, 420, 380, 500, 360, 580, 340, 620, 320],
    ['needle', 340, 460, 420, 380, 460, 440, 500, 360, 540, 420, 580, 340, 620, 400],
    ['needle', 340, 460, 400, 450, 460, 440, 540, 420, 620, 400], ['needle', 400, 450, 420, 380]],
  beetle: warren(360, 600, 340, 80, 3, 'twig', 'needle', [360, 420], [600, 420]).concat([['silk', 480, 160, 440, 340], ['silk', 480, 160, 520, 340]]),
  downspout: [['twig', 260, 360, 340, 360, 420, 360, 480, 360, 540, 360, 620, 360, 700, 360],
    ['needle', 260, 440, 340, 360], ['needle', 700, 440, 620, 360],
    ['silk', 400, 160, 340, 360], ['silk', 400, 160, 420, 360], ['silk', 400, 160, 480, 360],
    ['silk', 560, 160, 480, 360], ['silk', 560, 160, 540, 360], ['silk', 560, 160, 620, 360]],
  canyon: [].concat(
    warren(200, 440, 340, 80, 3, 'twig', 'needle', [200, 420], null),
    [['twig', 440, 340, 480, 340, 520, 340], ['needle', 400, 420, 460, 420], ['needle', 500, 420, 560, 420],
     ['needle', 460, 420, 440, 340], ['needle', 460, 420, 480, 340], ['needle', 500, 420, 480, 340], ['needle', 500, 420, 520, 340], ['=twig', 460, 420, 440, 340], ['=twig', 500, 420, 520, 340]],
    [['=twig', 200, 340, 240, 420], ['=twig', 240, 420, 280, 340]],
    warren(520, 760, 340, 80, 3, 'twig', 'needle', null, [760, 420]),
    [['=twig', 760, 340, 720, 420], ['=twig', 720, 420, 680, 340]])
};
