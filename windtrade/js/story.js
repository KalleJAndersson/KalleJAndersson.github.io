/*
 * Words for The Wind Trade: the story, tavern chatter, crash and ending.
 */
(function (root) {
  'use strict';

  root.WindStory = {
    intro: [
      'Haarlem, the winter of 1636. The bulbs are asleep under the frost, but in the back rooms of the taverns people are already trading them.',
      'They meet in "colleges": a table, a jug of wine, a slate of prices. Nobody hands over a bulb. They sign promises to deliver one in spring. The Dutch call it the <i>windhandel</i>, the wind trade.',
      'You start with a window box and twenty guilders. Grow your garden, take a seat at the college, and wager on where the prices go when the auction bell rings.',
      'The fever is rising. Prices will climb higher than anyone thinks possible. And one morning, nobody will turn up to buy.',
      '<b>Bank your winnings and retire in time.</b> Or bet that the wind will fall.'
    ],
    // Tavern chatter by fever level (0 calm … 4 delirium).
    chatter: [
      ['Quiet evening. The innkeeper polishes a jug.', 'A carpenter asks what a "Switsers" is.', 'Somebody\'s cousin made forty guilders on Goudas.'],
      ['The baker sold his oven for a pound of Switsers.', 'A weaver is learning the names of bulbs.', 'Prices are up again. Nobody is surprised.'],
      ['A chimney sweep just bought an Admiral. On paper.', 'The slate is full. They are chalking prices on the door.', '"Bulbs only go up," says a man in a borrowed coat.'],
      ['One Viceroy for a cart of wheat, four oxen, two tons of butter and a silver cup!', 'Strangers come from Amsterdam just to sit at our table.', 'A sailor ate a bulb thinking it was an onion. The owner wept.'],
      ['Nobody has seen an actual bulb in weeks.', 'A Semper Augustus for a canal house in Amsterdam. Sold!', 'The innkeeper has stopped taking coins. Only promises now.']
    ],
    crash: [
      'February 1637. The bell rings in Haarlem and, for the first time, nobody bids.',
      'Prices fall by nine tenths before noon. Buyers who signed promises cannot pay them, and will not.'
    ],
    retire: [
      'You fold your ledger, finish your wine and walk out into the cold. Behind you, the college is still shouting prices.',
      'Somewhere in the countryside there is a small house with a garden, and you can afford it.'
    ],
    ending: [
      'In the Hortus, under glass, a tulip opens that is so dark red it looks black.',
      'Everyone said it could not be grown. Collectors in Paris, London and Constantinople send letters. You do not sell it.',
      'Some flowers are not for trading. The wind trade is over. The garden goes on.'
    ],
    winTitle: 'The Black Tulip'
  };
})(this);
