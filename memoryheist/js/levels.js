/*
 * Memory Heist: the vaults.
 *
 * Map legend: # wall, . floor, S entry/exit, L the real loot,
 * P a decoy pedestal (pressure plate: alarm), g a gem (optional bonus).
 * Coordinates are [x, y] with y down. Guards walk their path back and forth
 * ("pingpong") or round it ("loop"), tpt = ticks per tile (10 ticks = 1 s).
 * Lasers are on for `on` ticks out of every `period`. Cameras sweep between
 * two angles (0 = east, 90 = south) over `period` ticks.
 * Every vault is checked by tests/rules.test.js to have a silent way through.
 */
(function (root) {
  'use strict';
  var LEVELS = [
    {
      name: 'Pawn Shop',
      tip: 'One guard walks the back corridor. Watch where he turns, then slip past behind him.',
      peek: 5,
      map: [
        '#################',
        '#S..#...........#',
        '#...#.#######.#.#',
        '#.....#.....#.#.#',
        '###.###..L..#.#.#',
        '#.....#.....#.#.#',
        '#.###.###.###.#.#',
        '#.#.........#.#.#',
        '#.#.g.###...#.#.#',
        '#...........#.g.#',
        '#################'
      ],
      guards: [{ path: [[3, 7], [11, 7]], tpt: 5 }]
    },
    {
      name: 'Laser Hall',
      tip: 'Lasers blink on and off. Count the beat while the lights are on.',
      peek: 4,
      map: [
        '#################',
        '#S#.............#',
        '#.#.###########.#',
        '#.#.#.........#.#',
        '#...#.#######.#.#',
        '###.#.#..L..#.#.#',
        '#...#.#.....#...#',
        '#.###.###.###.#.#',
        '#.....#.......#.#',
        '#..g..#...g.....#',
        '#################'
      ],
      lasers: [
        { from: [3, 2], to: [3, 2], period: 20, on: 10 },
        { from: [9, 1], to: [9, 1], period: 24, on: 12, offset: 6 },
        { from: [15, 4], to: [15, 4], period: 16, on: 8, offset: 4 },
        { from: [7, 8], to: [13, 8], period: 30, on: 14, offset: 10 },
        { from: [1, 8], to: [5, 8], period: 26, on: 12 }
      ]
    },
    {
      name: 'Sculpture Gallery',
      tip: 'Cameras sweep the hall. The pillars hide you when you stand behind them.',
      peek: 4,
      map: [
        '#################',
        '#S..............#',
        '#.#.#.#.#.#.#.#.#',
        '#...............#',
        '#.#.#.#.#.#.#.#.#',
        '#.......L.......#',
        '#.#.#.#.#.#.#.#.#',
        '#...............#',
        '#.#.#.#.#.#.#.#.#',
        '#..g.........g..#',
        '#################'
      ],
      cameras: [
        { at: [8, 0], from: 50, to: 130, period: 50, range: 6 },
        { at: [16, 5], from: 140, to: 220, period: 40, range: 6 },
        { at: [0, 9], from: -80, to: 0, period: 60, range: 6 }
      ]
    },
    {
      name: 'Jewel Room',
      tip: 'Three pedestals, one real jewel. The other two are pressure plates.',
      peek: 3,
      map: [
        '#################',
        '#S......#.......#',
        '#.#####.#.#####.#',
        '#.#...#...#...#.#',
        '#.#.P.#####.L.#.#',
        '#.#...........#.#',
        '#.#####.P.#####.#',
        '#...............#',
        '#.#####.###.###.#',
        '#...g...#.....g.#',
        '#################'
      ],
      guards: [{ path: [[1, 7], [15, 7]], tpt: 4 }],
      lasers: [{ from: [8, 3], to: [8, 3], period: 20, on: 10 }]
    },
    {
      name: 'Night Shift',
      tip: 'Two guards now. Running is fast, but they hear it.',
      peek: 3,
      map: [
        '#################',
        '#S.....#.......P#',
        '#.###..#..###...#',
        '#.#.......#.....#',
        '#.#..###..#.##..#',
        '#....#L#........#',
        '####.#.#.####.#.#',
        '#......#....#.#.#',
        '#.####...##.#...#',
        '#....g....#...g.#',
        '#################'
      ],
      guards: [
        { path: [[1, 7], [6, 7], [6, 9], [1, 9]], mode: 'loop', tpt: 5 },
        { path: [[11, 3], [15, 3], [15, 9], [11, 9]], tpt: 4 }
      ],
      lasers: [{ from: [5, 2], to: [6, 2], period: 24, on: 12, offset: 6 }],
      cameras: [{ at: [7, 6], from: 110, to: 200, period: 40, range: 4 }]
    },
    {
      name: 'Clockwork Corridor',
      tip: 'Five beams, five rhythms. Find the gaps that line up.',
      peek: 3,
      map: [
        '#################',
        '#S..............#',
        '#.#############.#',
        '#.#...g.......#.#',
        '#.#.#########.#.#',
        '#.#.#...L...#.#.#',
        '#.#.#.......#.#.#',
        '#.#.###.#.###.#.#',
        '#.#.....#.....#.#',
        '#...#.......#...#',
        '#################'
      ],
      lasers: [
        { from: [5, 1], to: [5, 1], period: 18, on: 9 },
        { from: [10, 1], to: [10, 1], period: 22, on: 11, offset: 7 },
        { from: [15, 5], to: [15, 5], period: 16, on: 8, offset: 3 },
        { from: [1, 6], to: [1, 6], period: 20, on: 10, offset: 12 },
        { from: [5, 9], to: [11, 9], period: 28, on: 12, offset: 5 },
        { from: [9, 8], to: [13, 8], period: 24, on: 10, offset: 14 }
      ],
      cameras: [{ at: [8, 10], from: 230, to: 310, period: 50, range: 5 }]
    },
    {
      name: 'Crossfire',
      tip: 'Guards on loops and cameras overhead. Wait for both to look away.',
      peek: 3,
      map: [
        '#################',
        '#S....#...#.....#',
        '#.##..#.#.#..##.#',
        '#.#...........#.#',
        '#...#.##.##.#...#',
        '#.#.#...L...#.#.#',
        '#...#.##.##.#...#',
        '#.#...........#.#',
        '#.##..#.#.#..##.#',
        '#..g..#...#..g..#',
        '#################'
      ],
      guards: [
        { path: [[3, 3], [13, 3], [13, 7], [3, 7]], mode: 'loop', tpt: 5 },
        { path: [[5, 9], [5, 1]], tpt: 6, offset: 20 }
      ],
      cameras: [
        { at: [16, 1], from: 100, to: 170, period: 60, range: 6 },
        { at: [8, 10], from: 220, to: 320, period: 44, range: 4 }
      ]
    },
    {
      name: 'The Royal Vault',
      tip: 'Everything at once. Four pedestals, one crown.',
      peek: 3,
      map: [
        '#################',
        '#S....#.....#..P#',
        '#.###.#.###.#.#.#',
        '#.#.....#.....#.#',
        '#.#.###.#.###.#.#',
        '#...#P.....L#...#',
        '#.#.#.##.##.#.#.#',
        '#.#.....P.....#.#',
        '#.###.#####.###.#',
        '#..g..........gP#',
        '#################'
      ],
      guards: [
        { path: [[1, 9], [14, 9]], tpt: 4 },
        { path: [[3, 3], [7, 3], [7, 5], [10, 5]], tpt: 5, offset: 10 }
      ],
      lasers: [
        { from: [9, 3], to: [13, 3], period: 26, on: 12 },
        { from: [13, 1], to: [14, 1], period: 20, on: 8, offset: 5 }
      ],
      cameras: [
        { at: [8, 4], from: 20, to: 160, period: 70, range: 4 }
      ]
    }
  ];
  root.MH_LEVELS = LEVELS;
  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
