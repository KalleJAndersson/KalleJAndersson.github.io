/*
 * The Sand Reckoner: letters to King Gelon and small beach moments.
 * Archimedes really did address "The Sand Reckoner" to Gelon, son of King
 * Hieron II of Syracuse. The letters here are written for the game.
 */
(function (root) {
  'use strict';

  var INTRO = {
    title: 'To Gelon, son of Hieron',
    text: 'There are some, King Gelon, who think the number of the sand is infinite. ' +
      'Others say it is not infinite, but that no number has yet been named that is big enough. ' +
      'I will show you that both are wrong. Give me a quiet beach, a few helpers and some time, ' +
      'and I will count it. Start small: scoop a handful and count the grains.'
  };

  // One letter for each sphere, in order (same order as SandRules.SPHERES).
  var LETTERS = [
    'A poppy seed is full. I counted it myself, twice, while the children laughed at me. ' +
      'It holds no more than a myriad grains. From now on we count in poppy seeds, which is much faster.',
    'Forty poppy seeds in a row make one finger-breadth. A ball that wide holds about ten units of the second order. ' +
      'The hourglass maker has offered to help. He says he has always wondered.',
    'The children built a sandcastle around a ball as tall as a man. I told them how many grains were in it. ' +
      'They did not believe me, so I wrote it in the sand. Now they believe me.',
    'A ball as wide as the stadion where the runners race. The whole beach would fit inside. ' +
      'A donkey has joined us. He does not count, but he carries, which is nearly as good.',
    'Imagine a sphere a hundred stadia wide, sire, with your palace somewhere near the middle. ' +
      'All of it sand. The harbour masters have started placing bets on my numbers.',
    'All of Sicily, and the sea around it, filled to the brim. Etna would be buried. ' +
      'My screw lifts sand up from the shore all day long. People come to watch it turn.',
    'The whole Earth. Eratosthenes writes from Alexandria that he has measured it with a stick and a shadow. ' +
      'I made my sphere ten times bigger than his answer, just to be safe. Still, I have a name for the number.',
    'Out past the Moon. I sat up late and watched it swim inside my imaginary sphere like a pearl in a bowl of sand. ' +
      'My orders of numbers climb like the steps of a temple.',
    'The cosmos as most astronomers draw it, with the Sun on its rim. Fewer than a thousand units of the seventh order. ' +
      'The fishermen have stopped laughing. One of them asked if the stars count too.',
    'They do. Aristarchus of Samos says the fixed stars are so far away that our whole cosmos is a dot beside them. ' +
      'I am now halfway there. The nights are long and the counting is good.',
    'It is done, King Gelon. If the whole of Aristarchus\' universe were packed with sand, the grains would be fewer than ' +
      'a thousand myriad units of the eighth order. In your numbers: a one with sixty-three zeros. ' +
      'The sand is not infinite. It only needed names. Now, shall we count it again?'
  ];

  var ORDER_LINES = [
    '',
    '',
    'A myriad myriad is now a single unit: the unit of the second order. The counting can go on.',
    'Myriad myriads of second-order units make one unit of the third order.',
    'The fourth order. Bigger numbers than any merchant has ever needed.',
    'The fifth order. Conon would have loved this.',
    'The sixth order. The scribes are running out of papyrus, but not out of names.',
    'The seventh order. Enough for the whole cosmos of the astronomers.',
    'The eighth order, the last Archimedes needs. Enough to count the sand of the whole universe.'
  ];

  // Little things that happen on the beach, shown now and then.
  var MOMENTS = [
    'A crab walks sideways across your sums.',
    'The tide comes in, the tide goes out.',
    'A child brings you a shell with a spiral on it. You measure it.',
    'Someone is grilling fish further down the beach. It smells wonderful.',
    'A gull steals a fig. Nobody minds.',
    'The wind smooths the sand like a clean wax tablet.',
    'A fishing boat comes home. The sail is patched in three colours.',
    'You draw a circle in the sand. Then another one around it.',
    'The donkey is asleep in the shade. He has earned it.',
    'Warm sand, cool water, a sum that comes out even.',
    'The hourglass maker hums while he works.',
    'A cat from the harbour sits on your best diagram.'
  ];

  root.SandStory = { INTRO: INTRO, LETTERS: LETTERS, ORDER_LINES: ORDER_LINES, MOMENTS: MOMENTS };
})(this);
