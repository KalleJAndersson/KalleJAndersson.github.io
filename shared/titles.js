/* 👑 "Puzzler of the Arcade": the title of whoever has the best scores in a category right now. This is only what the
 * titles are called; who holds them is worked out by S.titles in the arcade's js/store.js and by the mailbox (GET /ranking).
 * A category without a line here gets "<Category> Champion". Party has no title (Kalle, 25 Dec 2026).
 * Change it only in Peasant-s-Bargain/vp, js/titles.js: a workflow copies it to shared/ and planner/js/ on the games' site. */
(function (root) {
  'use strict';
  var NAMES = {
    'Idle / incremental': ['⏳', 'Idler'], 'Puzzle': ['🧩', 'Puzzler'], 'Simulation': ['🏘️', 'Tycoon'], 'Skill / action': ['🎯', 'Ace'],
    'Cozy': ['🧸', 'Cozy Soul'], 'Strategy': ['♟️', 'Mastermind'], 'Stupid': ['🤪', 'Goofball'], 'Sports': ['🏅', 'Sportsman'],
    'Racing': ['🏁', 'Racer'], 'Words': ['🔤', 'Wordsmith'], 'Maths': ['🧮', 'Maths Whiz'], 'Memory': ['🐘', 'Memory Master'],
    'Cards & dice': ['🃏', 'Card Shark'], 'Merge & match': ['🧲', 'Matchmaker'], 'Cooking': ['🍳', 'Chef'], 'Building': ['🔨', 'Builder'],
    'Search & find': ['🔍', 'Detective'], 'Endless': ['🚀', 'High Scorer']
  };
  function of(category) { return NAMES[category] || ['👑', category + ' Champion']; }
  var api = { NAMES: NAMES, icon: function (c) { return of(c)[0]; }, short: function (c) { return of(c)[1]; }, name: function (c) { return of(c)[1] + ' of the Arcade'; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Titles = api;
})(this);
