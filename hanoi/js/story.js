/*
 * Sixty-Four Golden Discs: the legend, the chronicle lines and the
 * "that is more than..." comparisons shown as the count grows.
 */
(function (root) {
  'use strict';

  var LEGEND = [
    'In a great temple, so the story goes, there is a brass plate with three diamond needles, each as long as a hand.',
    'When the world began, sixty-four discs of pure gold were stacked on the first needle, the biggest at the bottom.',
    'Day and night the monks move them, one disc at a time, never a bigger disc on a smaller one, carrying the tower to the last needle.',
    'When the last disc settles, the story says, the old world ends.',
    'Nobody is in a hurry. Put the kettle on.'
  ];

  var ABOUT = 'The puzzle was invented by the French mathematician Édouard Lucas in 1883, and the temple legend came in the box with it. The fewest moves that finish a tower of n discs is 2ⁿ − 1, so 64 discs take 18,446,744,073,709,551,615 moves. At one move a second, that is about 585 billion years.';

  // Lines for a disc's very first move. {n} is the disc, {m} the moves so far.
  var DISC_LINES = {
    1: 'The smallest disc, light as a petal, takes its first step.',
    2: 'Disc 2 moves. The rule is simple: never a bigger disc on a smaller one.',
    3: 'Disc 3 moves. Three discs take seven moves. The novices are delighted.',
    4: 'Disc 4 moves. Every new disc waits exactly as long as all the discs before it.',
    5: 'Disc 5 moves. The kettle has only just boiled.',
    8: 'Disc 8 moves. The smallest disc has already moved 64 times.',
    10: 'Disc 10 moves after 512 moves, more than there are days in a year.',
    12: 'Disc 12 moves. A cat has started to watch from the steps.',
    16: 'Disc 16 moves. The monks hum while they work.',
    18: 'Disc 18 moves after 131,072 moves, more than the seconds in a day.',
    20: 'Disc 20 moves. Over half a million moves, and the tower barely looks different.',
    24: 'Disc 24 moves. The village below can hear the bells now.',
    25: 'Disc 25 moves after 16.8 million moves, more than there are people in Sweden.',
    27: 'Disc 27 moves after 67 million moves, more than a heart beats in a year.',
    30: 'Disc 30 moves. Half a billion moves. Someone made soup for everyone.',
    33: 'Disc 33 moves after 4.3 billion moves, more than a heart beats in a whole life.',
    34: 'Disc 34 moves after 8.6 billion moves, more than there are people on Earth.',
    39: 'Disc 39 moves after 275 billion moves, more than the stars in our galaxy.',
    40: 'Disc 40 moves. Snow on the mountain, warm tea inside.',
    43: 'Disc 43 moves after 4.4 trillion moves, more than all the trees on Earth.',
    46: 'Disc 46 moves after 35 trillion moves, about as many as the cells in your body.',
    48: 'Disc 48 moves. The pilgrims write songs about this tower.',
    50: 'Disc 50 moves. A quadrillion moves, give or take. The cat is unimpressed.',
    52: 'Disc 52 moves. The middle needle has held more gold than any king ever owned.',
    56: 'Disc 56 moves after 36 quadrillion moves, more than all the ants on Earth.',
    60: 'Disc 60 moves after 576 quadrillion moves, more than the seconds since the Big Bang.',
    62: 'Disc 62 moves. The old monks smile. They know how this ends.',
    63: 'Disc 63 moves. Only the great base disc is still where the world began.',
    64: 'The great base disc moves at last. Now everything above it must follow it home, one more time.'
  };

  function discLine(n) {
    return DISC_LINES[n] || ('Disc ' + n + ' moves for the first time. It will move again after ' + 'twice as many moves.');
  }

  var ENDING = [
    'The last small disc settles on the last needle.',
    'There is no thunderclap. Only one long bell, and the sun coming up over the mountain.',
    'The world has ended, the monks agree, in the nicest possible way: a new one has begun.',
    'Somebody pours the tea. Somebody else carries the discs back to the first needle.'
  ];

  // Small things the monks say now and then, picked at random.
  var CHATTER = [
    'Small disc left, small disc left, then a bigger one.',
    'No rush. The tower has been waiting since the beginning of the world.',
    'The cat is sitting on the third needle again.',
    'More tea, anyone?',
    'I counted to a million once. Then I lost count.',
    'Lift, step, place. Breathe.',
    'Never a bigger disc on a smaller one. That is the whole rule.',
    'The bells sound different in the snow.',
    'A pilgrim brought dumplings. Best day of the year.',
    'Who moved the big disc? Oh. It was me.'
  ];

  root.HanoiStory = { LEGEND: LEGEND, ABOUT: ABOUT, discLine: discLine, ENDING: ENDING, CHATTER: CHATTER };
})(this);
