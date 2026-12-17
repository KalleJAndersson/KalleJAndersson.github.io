/* The River Turtle: the legend, chapter openings, turtle sayings and tips. */
(function (root) {
  'use strict';

  var LEGEND = [
    'Long ago, in the time of Emperor Yu, the river Luo would not stay in its bed. Every spring it rose over the rice fields, carried off the bridges and climbed the steps of the tea houses.',
    'The people brought offerings to the river, but the water only rose higher. Then one evening an old turtle climbed out onto the bank.',
    'On its shell were dots in a little square of three by three: one to nine, white dots for odd numbers and black dots for even. Every row, every column and both long diagonals added up to fifteen.',
    'The wise people of the valley understood. The river wanted balance. When the numbers were right, the water calmed down and went home.',
    'The turtle is still here, and the river still floods. Help it set the stones on its shell right, one square at a time, and watch the valley come back to life.'
  ];

  var HOW_TO = [
    'Put every stone from the tray onto the shell. Every row, every column and both long diagonals must add up to the same number.',
    'Tap a stone, then tap a cell. Or drag it. Tap a placed stone to pick it up again, and drop it on another one to swap them.',
    'The little numbers around the shell are the sums so far. They turn green when a line is right.',
    'Faded stones were placed by the turtle and cannot move.',
    'Stars: one for solving, one for no hints, one for placing stones without too much shuffling.'
  ];

  var CHAPTER_INTRO = [
    'The bank is still under water. The turtle sits on the last dry stone and blinks at you. "Fifteen," it says, "is a good number for a small square."',
    'Ripples run between some of the cells now. A ripple points like an arrow at the smaller stone: the stone on the wide side is bigger. Some shells use other stones than 1 to 9, and on a few the sum is hidden. Add up all the stones and share them out over the rows.',
    'The tea pickers come back to the hills, and the shells get bigger: four by four, sixteen stones, and every line must make 34. Tip: the four corners together also make 34, and so do the four middle cells.',
    'Lanterns go up in the town. Some cells now carry a dot, like the turtle\'s own shell: a white dot means an odd stone, a black dot an even stone.',
    'At the temple every clue comes back at once, and some sums are hidden. Take your time. The turtle is in no hurry at all.'
  ];

  var TIPS = {
    hidden: 'This shell hides its sum. Add up all the stones in the tray and on the shell, then divide by the number of rows.',
    gt: 'A ripple points at the smaller stone, like the arrow > in maths.',
    parity: 'White dot: an odd stone. Black dot: an even stone.',
    four: 'Four by four: the corners add up to the magic sum, and so do the four middle cells.'
  };

  var TURTLE = [
    'The river is never in a hurry, and still it reaches the sea.',
    'Five sits in the middle. It always has.',
    'Opposite stones across the middle always make ten. Have you noticed?',
    'I am older than the bridge, and the bridge is very old.',
    'Odd numbers stand on the edges, even ones in the corners. On the small shell, anyway.',
    'A cup of tea first. Then the numbers.',
    'Every shell has exactly one answer. I checked.',
    'If a line will not add up, look at the line that crosses it.',
    'The koi think I am a rock. I let them.',
    'Slow is a speed too.',
    'Count the dots on my back some day. Forty-five, all together.',
    'In the big shells, the four corners make the magic sum together. Try it.',
    'The rain is just the river visiting the sky.',
    'The ferryman says hello. He always says hello.',
    'You came back. The tea pickers left you a basket.'
  ];

  var TURTLE_GIFT = [
    'The turtle stretches its neck and nudges a smooth stone towards you. A hint, for later.',
    'The turtle blinks slowly. You feel a little wiser. (+1 hint)',
    'A small gift from an old friend: one hint, kept in your pocket.'
  ];

  var SOLVED = [
    'The water sighs and slips back a little.',
    'A fish jumps. The shell glows for a moment.',
    'Somewhere a bell rings, very softly.',
    'The turtle nods, which for a turtle is a lot.',
    'The current calms. Someone on the bank starts singing.',
    'A heron lands on the dry mud and looks pleased.'
  ];


  /* One challenge per chapter: who asks, the twist, and what happens after. */
  var CHALLENGES = [
    { title: 'The rising water', who: '🧑‍🌾 Old Mei, the ferrywoman',
      ask: 'The river is rising again! The last dry stone will be under water in two minutes. Balance this shell before the water reaches it.',
      rule: '⏱ 2 minutes',
      done: 'The water stops at Mei\'s toes and slips back. She laughs and ties up her ferry. "Now the farmers can cross to the terraces."' },
    { title: 'The farmer\'s count', who: '👨‍🌾 Farmer Bao',
      ask: 'I carry every stone up the terraces by hand, so do not make me carry one twice. Set this shell with no extra shuffling.',
      rule: '👣 Moves at most the par',
      done: 'Bao counts the stones, then counts them again, and smiles. Water runs down the terraces in neat little steps. The tea pickers can reach the hills again.' },
    { title: 'Before the tea cools', who: '🍵 Auntie Lan of the tea house',
      ask: 'I have just poured the first tea of the year. Solve this big shell before it goes cold. Five minutes, no more.',
      rule: '⏱ 5 minutes',
      done: 'The tea is still warm when the last stone clicks into place. Lan pours you a cup and sends you to the town, where the lanterns are dark.' },
    { title: 'The lantern festival', who: '🏮 Little Jun, the lantern boy',
      ask: 'The festival starts tonight, but the turtle is fast asleep and cannot help. Solve this shell alone, with no hints and no extra moves.',
      rule: '🚫 No hints · 👣 moves at most the par',
      done: 'The lanterns light up one by one, yin and yang, white and black. Jun points up the hill: the temple doors have opened.' },
    { title: 'The turtle\'s own shell', who: '🐢 The turtle',
      ask: 'This is my own shell, the oldest one. The sum is hidden and I will not help you. Take ten minutes, like I did, the first time.',
      rule: '🚫 No hints · ⏱ 10 minutes · sum hidden',
      done: 'The turtle looks at its shell for a long time. "Balanced," it says at last. The whole valley rings with bells, and the river lies down in its bed for good.' }
  ];

  var CHALLENGE_FAIL = {
    time: 'The time ran out. Take a breath and try again: the shell is the same, and now you know it a little.',
    moves: 'That was more moves than the par. Try again, and think before you set a stone.',
    hints: 'This challenge has to be solved without hints.'
  };

  root.LoShuStory = {
    LEGEND: LEGEND, HOW_TO: HOW_TO, CHAPTER_INTRO: CHAPTER_INTRO, TIPS: TIPS,
    TURTLE: TURTLE, TURTLE_GIFT: TURTLE_GIFT, SOLVED: SOLVED, CHALLENGES: CHALLENGES, CHALLENGE_FAIL: CHALLENGE_FAIL
  };
})(this);
