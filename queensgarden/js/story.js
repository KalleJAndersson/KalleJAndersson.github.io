/* The Queen's Garden: the legend, the head gardener's lines and tips. */
(function (root) {
  'use strict';

  var LEGEND = [
    'In 1848 a chess player called Max Bezzel asked readers of a German chess paper a simple question: can you put eight queens on a chessboard so that no queen can take another?',
    'The great mathematician Carl Friedrich Gauss wrote letters about it. Franz Nauck published the full list in 1850: there are exactly ninety-two ways, and if you count turns and mirror images as the same, twelve.',
    'In this garden the queens are fountains. Her Majesty loves fountains and hates wet slippers, so no fountain may stand where another one’s spray can reach it: not in its row, not in its column, not along a diagonal.'
  ];

  var INTRO = [
    'Good morning! I’m Agnes, head gardener. Her Majesty wants fountains, lots of them.',
    'Each fountain splashes along its row, its column and both diagonals. No fountain may stand in another one’s spray.',
    'Tap a square to place a fountain, tap it again to take it away. Drag across squares to lay pebbles where you think nothing goes.'
  ];

  var CHAPTER_INTRO = {
    court: 'The Fountain Court is all open lawn. Every row gets one fountain, every column too.',
    roses: 'The Rose Beds are different. One fountain per row, per column and per coloured bed, and no two fountains may touch, not even at a corner. The spray is gentle here: diagonals are fine as long as they don’t touch.',
    hedges: 'In the Yew Hedges the spray stops at a hedge. That means more fountains fit than rows. I’ll tell you how many I want.'
  };

  var CHATTER = [
    'The roses like a bit of mist. Not too much.',
    'Her Majesty walked the court this morning. Dry slippers. Very pleased.',
    'Pebbles are free. Lay them down wherever you are sure.',
    'If a row only has one dry square left, that’s where its fountain goes.',
    'I’ve been clipping that peacock for eleven years.',
    'Look at a small bed first. Fewer squares, fewer choices.',
    'The robin is after the seeds again. Let it have one.',
    'Gauss himself thought about this garden, you know. Well, about the chessboard.',
    'A fountain in a corner only splashes three ways. Handy.',
    'Two beds that fit in the same two rows will use up both of those rows.',
    'Tea at four. Fountains after.',
    'Ninety-two ways to fill the Queen’s own lawn. She wants a drawing of every one.'
  ];

  var SOLVED = [
    'Lovely. Not a drop out of place.',
    'Listen to that. Every fountain singing on its own.',
    'Her Majesty will want to walk here tonight.',
    'Bone dry paths. Well done.',
    'That’s a garden you could have tea in.',
    'The bees have noticed already.'
  ];

  var HINTS = {
    splash: 'These two splash each other. I’d move this one.',
    wrong: 'This one is dry for now, but it can’t stay. It blocks the last fountain somewhere.',
    stuck: 'With this one here, the rest won’t fit. Try it somewhere else.',
    only: 'Look at this row: only one dry square left. That’s where it goes.',
    reveal: 'If I were you, I’d put one here.',
    done: 'It’s finished already!'
  };

  var BOOK = 'The Queen wants a drawing of every way to fill her own eight-by-eight lawn. Each new answer goes in the book. Answers that are turns or mirror images of each other share a page.';

  root.QueensStory = {
    LEGEND: LEGEND,
    INTRO: INTRO,
    CHAPTER_INTRO: CHAPTER_INTRO,
    CHATTER: CHATTER,
    SOLVED: SOLVED,
    HINTS: HINTS,
    BOOK: BOOK
  };
})(this);
