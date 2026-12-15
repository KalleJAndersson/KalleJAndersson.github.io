/* Cargo Knots: level definitions.
 * nodes: [id, name, x, y, type]   type: port | junction | depot (inland rail terminal)
 * edges: [a, b, days, kind, {cap, toll, name}]   kind: sea | strait | canal | rail
 * ships: [cargo, from, to, deadline, startDay]
 * events: {at:[a,b], type:'block'|'cap', cap, from, to, reveal, title, text}
 * par: cost of the benchmark player (tools/solve.js prints it; tests check it).
 * All places and ships are invented.
 */
(function (root) {
  'use strict';
  var LEVELS = [
    {
      id: 'maiden', name: 'Maiden Voyage', par: 120,
      brief: 'Two ships of toys and coffee for Brine. The forecast is clear. Check the plan, then press Sail.',
      tip: 'Each ship already has the quickest route. The panel shows when it will arrive and whether that beats the deadline.',
      nodes: [['alder', 'Alder', 120, 300, 'port'], ['nb', 'North Buoy', 480, 160], ['sb', 'South Buoy', 480, 450], ['brine', 'Brine', 840, 300, 'port']],
      edges: [['alder', 'nb', 3], ['nb', 'brine', 3], ['alder', 'sb', 4], ['sb', 'brine', 4]],
      ships: [['Toys', 'alder', 'brine', 7], ['Coffee', 'alder', 'brine', 9]]
    },
    {
      id: 'storm', name: 'Storm Warning', par: 152,
      brief: 'A gale will close the north passage for a few days. Medicine cannot wait. Furniture can.',
      tip: 'Click a ship, then click the buoys to draw a new route. Click a stop already on the route to cut back to it.',
      nodes: [['alder', 'Alder', 120, 300, 'port'], ['nb', 'North Buoy', 480, 160], ['sb', 'South Buoy', 480, 450], ['brine', 'Brine', 840, 300, 'port']],
      edges: [['alder', 'nb', 3], ['nb', 'brine', 3, 'sea', { name: 'North Passage' }], ['alder', 'sb', 4], ['sb', 'brine', 4]],
      ships: [['Medicine', 'alder', 'brine', 8], ['Furniture', 'alder', 'brine', 12]],
      events: [{ at: ['nb', 'brine'], type: 'block', from: 1, to: 6, title: 'Gale in the North Passage', text: 'No ship may enter days 1 to 6.' }]
    },
    {
      id: 'kessel', name: 'The Kessel Canal', par: 398,
      brief: 'The Kessel Canal saves six days on the long way round the cape, but only one ship may enter it each day.',
      tip: 'Ships that reach a busy lane queue up. The one that has waited longest goes first.',
      nodes: [['wes', 'Westhaven', 90, 300, 'port'], ['kw', 'Kessel West', 400, 300], ['ke', 'Kessel East', 560, 300], ['eas', 'Easterly', 880, 300, 'port'],
        ['cape', 'Cape Gannet', 330, 520], ['horn', 'Horn Light', 650, 530]],
      edges: [['wes', 'kw', 3], ['kw', 'ke', 1, 'canal', { name: 'Kessel Canal' }], ['ke', 'eas', 3], ['wes', 'cape', 4], ['cape', 'horn', 5], ['horn', 'eas', 4]],
      ships: [['Bananas', 'wes', 'eas', 7], ['Laptops', 'wes', 'eas', 8], ['Sneakers', 'wes', 'eas', 10], ['Timber', 'wes', 'eas', 13]]
    },
    {
      id: 'wedged', name: 'Wedged', par: 371,
      brief: 'The freighter Longhaul has run aground sideways in the Kessel Canal. Salvage crews say day 11 at the earliest.',
      tip: 'Waiting costs a little each day. Sailing round the cape costs more fuel. Being late costs the most.',
      nodes: [['wes', 'Westhaven', 90, 300, 'port'], ['kw', 'Kessel West', 400, 300], ['ke', 'Kessel East', 560, 300], ['eas', 'Easterly', 880, 300, 'port'],
        ['cape', 'Cape Gannet', 330, 520], ['horn', 'Horn Light', 650, 530]],
      edges: [['wes', 'kw', 3], ['kw', 'ke', 1, 'canal', { name: 'Kessel Canal' }], ['ke', 'eas', 3], ['wes', 'cape', 4], ['cape', 'horn', 5], ['horn', 'eas', 4]],
      ships: [['Chips', 'wes', 'eas', 13], ['Paint', 'wes', 'eas', 16], ['Bricks', 'wes', 'eas', 18]],
      events: [{ at: ['kw', 'ke'], type: 'block', from: 2, to: 10, title: 'Longhaul aground in the Kessel Canal', text: 'Canal closed days 2 to 10.' }]
    },
    {
      id: 'twocuts', name: 'Two Shortcuts', par: 559,
      brief: 'Peak season. Six ships, one canal, one strait, and every buyer wants their goods yesterday.',
      tip: 'The Sella Strait lets two ships in per day. Spread the fleet across the knots.',
      nodes: [['wes', 'Westhaven', 80, 320, 'port'], ['kw', 'Kessel West', 380, 300], ['ke', 'Kessel East', 530, 300], ['eas', 'Easterly', 880, 320, 'port'],
        ['sn', 'Sella North', 320, 110], ['ss', 'Sella South', 620, 100], ['cape', 'Cape Gannet', 320, 530], ['horn', 'Horn Light', 640, 535]],
      edges: [['wes', 'kw', 3], ['kw', 'ke', 1, 'canal', { name: 'Kessel Canal' }], ['ke', 'eas', 3],
        ['wes', 'sn', 3], ['sn', 'ss', 3, 'strait', { name: 'Sella Strait' }], ['ss', 'eas', 3],
        ['wes', 'cape', 4], ['cape', 'horn', 5], ['horn', 'eas', 4]],
      ships: [['Vaccines', 'wes', 'eas', 7], ['Phones', 'wes', 'eas', 8], ['Batteries', 'wes', 'eas', 9], ['Tea', 'wes', 'eas', 9], ['Toys', 'wes', 'eas', 10], ['Gravel', 'wes', 'eas', 13]]
    },
    {
      id: 'lowwater', name: 'Low Water', par: 530,
      brief: 'A drought has dropped the lake that feeds the Ostra Locks. Fewer ships fit through, and there is traffic both ways.',
      tip: 'Lane capacity is shared by both directions. The locks normally take two ships a day.',
      nodes: [['pac', 'Port Arca', 90, 200, 'port'], ['lw', 'Lock West', 380, 290], ['le', 'Lock East', 560, 290], ['qua', 'Quay Vela', 870, 180, 'port'],
        ['sou', 'Sunder', 120, 470, 'port'], ['mar', 'Marrow', 860, 470, 'port'], ['ice', 'Ice Gate', 480, 60], ['deep', 'Deep South', 480, 560]],
      edges: [['pac', 'lw', 2], ['sou', 'lw', 2], ['lw', 'le', 2, 'canal', { cap: 2, toll: 20, name: 'Ostra Locks' }], ['le', 'qua', 2], ['le', 'mar', 2],
        ['pac', 'ice', 5], ['ice', 'qua', 5], ['sou', 'deep', 5], ['deep', 'mar', 5]],
      ships: [['Grain', 'pac', 'qua', 7], ['Steel', 'sou', 'mar', 7], ['Wine', 'qua', 'pac', 10], ['Cars', 'mar', 'sou', 8], ['Cotton', 'pac', 'mar', 9], ['Tyres', 'qua', 'sou', 11]],
      events: [{ at: ['lw', 'le'], type: 'cap', cap: 1, from: 0, to: 30, title: 'Drought at the Ostra Locks', text: 'Only one ship a day through the locks.' }]
    },
    {
      id: 'news', name: 'Breaking News', par: 560,
      brief: 'Four ships set out for Easterly. The canal is clear and the forecast is calm. Nothing can go wrong.',
      tip: 'When news breaks the voyage pauses. Ships at sea must reach their next stop before they can turn.',
      nodes: [['wes', 'Westhaven', 80, 300, 'port'], ['fork', 'Fork Rock', 250, 300], ['kw', 'Kessel West', 420, 300], ['ke', 'Kessel East', 560, 300], ['eas', 'Easterly', 880, 300, 'port'],
        ['cape', 'Cape Gannet', 340, 520], ['horn', 'Horn Light', 660, 530]],
      edges: [['wes', 'fork', 2], ['fork', 'kw', 1], ['kw', 'ke', 2, 'canal', { name: 'Kessel Canal' }], ['ke', 'eas', 3],
        ['fork', 'cape', 3], ['cape', 'horn', 5], ['horn', 'eas', 4]],
      ships: [['Insulin', 'wes', 'eas', 15], ['Microchips', 'wes', 'eas', 16], ['Sofas', 'wes', 'eas', 24], ['Flour', 'wes', 'eas', 25]],
      events: [{ at: ['kw', 'ke'], type: 'block', from: 3, to: 17, reveal: 2,
        title: 'BREAKING: Megaship wedged in the Kessel Canal', text: 'The 400 m Atlas Crown is stuck sideways. Canal closed days 3 to 17.' }]
    },
    {
      id: 'railbridge', name: 'Land Bridge', par: 523,
      brief: 'Some cargo goes inland to Corva Depot. Both ports have rail links, but each track takes one train a day.',
      tip: 'Rail lanes are fast but take one train a day. Pick which port each ship unloads at.',
      nodes: [['wes', 'Westhaven', 80, 320, 'port'], ['kw', 'Kessel West', 360, 330], ['ke', 'Kessel East', 500, 330], ['nor', 'Norby', 760, 130, 'port'], ['eas', 'Easterly', 820, 470, 'port'],
        ['corva', 'Corva Depot', 900, 290, 'depot'], ['sn', 'Sella North', 300, 120], ['ss', 'Sella South', 540, 110]],
      edges: [['wes', 'kw', 3], ['kw', 'ke', 1, 'canal', { name: 'Kessel Canal' }], ['ke', 'nor', 3], ['ke', 'eas', 3],
        ['wes', 'sn', 3], ['sn', 'ss', 3, 'strait', { name: 'Sella Strait' }], ['ss', 'nor', 2], ['nor', 'eas', 4],
        ['nor', 'corva', 2, 'rail'], ['eas', 'corva', 1, 'rail']],
      ships: [['Engines', 'wes', 'corva', 10], ['Solar panels', 'wes', 'corva', 9], ['Fridges', 'wes', 'corva', 11], ['Fish', 'wes', 'eas', 8], ['Paper', 'wes', 'nor', 9]],
      events: [{ at: ['eas', 'corva'], type: 'block', from: 7, to: 9, title: 'Signal fault on the Easterly line', text: 'No trains days 7 to 9.' }]
    },
    {
      id: 'crossing', name: 'Crossroads', par: 458,
      brief: 'Ships cross the Mira Strait from four directions. A storm will narrow it, and the harbour pilots are on strike.',
      tip: 'Plan the earliest deadlines first, then fit the rest around them.',
      nodes: [['nw', 'Ferrin', 90, 110, 'port'], ['sw', 'Lowmoor', 90, 500, 'port'], ['ne', 'Halse', 870, 110, 'port'], ['se', 'Dunmar', 870, 500, 'port'],
        ['mw', 'Mira West', 400, 300], ['me', 'Mira East', 560, 300], ['top', 'Polar Route', 480, 40], ['bot', 'Trade Wind', 480, 570]],
      edges: [['nw', 'mw', 3], ['sw', 'mw', 3], ['me', 'ne', 3], ['me', 'se', 3], ['mw', 'me', 1, 'strait', { name: 'Mira Strait' }],
        ['nw', 'top', 4], ['top', 'ne', 4], ['sw', 'bot', 4], ['bot', 'se', 4], ['nw', 'sw', 3], ['ne', 'se', 3]],
      ships: [['Medicine', 'nw', 'se', 7], ['Copper', 'sw', 'ne', 8], ['Rice', 'ne', 'sw', 9], ['Tablets', 'se', 'nw', 10], ['Lumber', 'nw', 'ne', 9], ['Olive oil', 'sw', 'se', 9]],
      events: [{ at: ['mw', 'me'], type: 'cap', cap: 1, from: 3, to: 5, title: 'Squall over the Mira Strait', text: 'One ship a day, days 3 to 5.' },
        { at: ['nw', 'sw'], type: 'block', from: 0, to: 4, title: 'Pilot strike on the coastal lane', text: 'Ferrin to Lowmoor closed days 0 to 4.' }]
    },
    {
      id: 'perfect', name: 'The Perfect Storm', par: 849,
      brief: 'Year-end rush. Seven ships, two knots, a drought and a typhoon season. Something will break.',
      tip: 'Keep a little slack in every plan. The news never waits for a convenient moment.',
      nodes: [['wes', 'Westhaven', 70, 330, 'port'], ['fork', 'Fork Rock', 220, 330], ['kw', 'Kessel West', 390, 330], ['ke', 'Kessel East', 530, 330],
        ['eas', 'Easterly', 860, 420, 'port'], ['nor', 'Norby', 800, 120, 'port'], ['corva', 'Corva Depot', 920, 260, 'depot'],
        ['sn', 'Sella North', 290, 120], ['ss', 'Sella South', 560, 100], ['cape', 'Cape Gannet', 330, 545], ['horn', 'Horn Light', 650, 550]],
      edges: [['wes', 'fork', 2], ['fork', 'kw', 1], ['kw', 'ke', 1, 'canal', { cap: 2, name: 'Kessel Canal' }], ['ke', 'eas', 3], ['ke', 'nor', 3],
        ['fork', 'sn', 2], ['sn', 'ss', 3, 'strait', { name: 'Sella Strait' }], ['ss', 'nor', 2],
        ['fork', 'cape', 3], ['cape', 'horn', 5], ['horn', 'eas', 3], ['nor', 'eas', 4],
        ['nor', 'corva', 2, 'rail'], ['eas', 'corva', 1, 'rail']],
      ships: [['Vaccines', 'wes', 'eas', 8], ['Chips', 'wes', 'nor', 11], ['Turbines', 'wes', 'corva', 11], ['Grain', 'wes', 'eas', 9],
        ['Shoes', 'wes', 'nor', 12], ['Toys', 'wes', 'corva', 13], ['Coal', 'wes', 'eas', 20]],
      events: [{ at: ['kw', 'ke'], type: 'cap', cap: 1, from: 0, to: 40, title: 'Low water in the Kessel Canal', text: 'One ship a day.' },
        { at: ['sn', 'ss'], type: 'block', from: 4, to: 9, reveal: 3, title: 'BREAKING: Typhoon closes the Sella Strait', text: 'No ships may enter days 4 to 9.' }]
    }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  else root.CK_LEVELS = LEVELS;
})(this);
