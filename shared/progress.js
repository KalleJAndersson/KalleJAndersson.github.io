/* A player's progress in all games, packed so it can move to another phone (progress.html).
 *
 * Every game saves in localStorage on this address. pack() gathers what belongs to the games,
 * unpack() puts it back. Only names on the list below are ever read or written: other pages on this
 * address save here too, the planner's and toastmaster's GitHub tokens among them, and those must
 * never leave the phone.
 *
 * NEW GAME: nothing to do when its keys start with the folder name ("mygame.v1") and it has a game.json. Otherwise add the
 * start of the key to OTHER; shared/tests/progress.test.js says so when one is missing. */
(function (root) {
  'use strict';

  // Shared parts, and games whose keys do not start with their folder name.
  var OTHER = ('lb mb daily clock smart action play race pp ' +
    'alembicWorks alembicWorks2 biostack cc thimblecroft dayforknight doorsandsnores drawbridgeRush pleat ferryTales findDermot fj gridkeeper goldenDiscs jj ' +
    'daedalus lamplight-point riverTurtle lamplighter mj mh picnicpack queensGarden rewild peasantsBargain beforeTheTide sandReckoner ' +
    'livingBridge fleeceToFortune meridian sp uddaut manytomorrows').split(' ');
  // Every game folder (written by shared/tools/games.js).
  var GAMES = ('afterhours airmoose alchemist alembictwo allinonebasket antbridge axequestions backseatgrandma bankholiday bearminimum ' +
    'beatthegrumps bellycurling body-sim bokstavsmasken boobreakfast brassdismissed bridges bubblesqueak burrow caferegulars ' +
    'catchjack cattower chillhill congatulations cottoncandy croft crumbsafterdark dayforknight doorsandsnores drawbridge ' +
    'drawtheline dumplings dustbunny fauxpaws ferrytales find-dermot find-dermot-2 fishinafish flapjacks fossiljakt ' +
    'gnomeadvantage goingup gravytrain greaseglory gridbalancer halfway handsfull hanoi hedgehogpinball hedgelight ' +
    'highdrama iceroad icetomeetyou jamjar kernelpanic knockitoff labyrinth lighthouse littlebigbang livingbridge ' +
    'lootbehold loppis loshu marketscales mazerunner memoryheist milkywash molesindisguise moomeetsquack nightbus ' +
    'nopopintended nothingbutnest oddmachine oneplank outtolaunch paradice passwordvault pebblelane peekparty picnic ' +
    'pizzalanded poppost puttitthere queensgarden quilt recyclingsorter rewilding rice-chessboard royalflush sandcastle ' +
    'sandreckoner saycheese scoops sheepfarmer shorething sinkingship sleepwalkinn slothinahurry sneezerocket sockline ' +
    'sofasogood soupdelivery spiceshelf squeakypeek steppingstones theseus tiokompisarna todyefor tomorrows trickle ' +
    'twistandpurl udda-ut whoflops yeetteeth').split(' ');
  var KNOWN = {};
  OTHER.concat(GAMES).forEach(function (n) { KNOWN[n] = true; });

  // Does this key belong to the games? "cc.best", "burrow-v1", "passwordvault-save-v1".
  function ours(key) {
    if (/token|secret|github/i.test(key)) return false;
    var parts = String(key).split(/([.-])/), start = '';
    for (var i = 0; i < parts.length; i += 2) {
      start += (i ? parts[i - 1] : '') + parts[i];
      if (KNOWN[start]) return true;
    }
    return false;
  }

  // storage: localStorage or anything like it. Returns { key: text }.
  function gather(storage) {
    var out = {};
    for (var i = 0; i < storage.length; i++) { var k = storage.key(i); if (ours(k)) out[k] = storage.getItem(k); }
    return out;
  }
  // Another player's progress is about to come in: { was, to } (visitor ids), or null. A player who still has the name they were
  // given, or has the same name, is taken for the same person on a second device, who keeps what they played here.
  function newPlayer(storage, data) {
    var was = storage.getItem('mb.cid'), to = data['mb.cid'], name = storage.getItem('lb.name') || '', next = data['lb.name'] || '';
    return was && to && was !== to && name && !/^The [A-Z][a-z]{1,7} Player$/.test(name) && name.toLowerCase() !== next.toLowerCase() ? { was: was, to: to } : null;
  }
  // With another player the games that are not in `data` must not go on under the new name (28 Dec 2026): they are put away in
  // "vb.aside.<visitor id>", and come back with that player.
  var ASIDE = 'vb.aside.';
  function restore(storage, data) {
    var old = gather(storage), done = [], change = newPlayer(storage, data), kept = {}, away = change && ASIDE + change.was, back = ASIDE + data['mb.cid'], had = {};
    [away, back].forEach(function (k) { if (k) had[k] = storage.getItem(k); });
    try {
      if (change) {
        Object.keys(old).forEach(function (k) { if (typeof data[k] !== 'string') { kept[k] = old[k]; storage.removeItem(k); } });
        storage.setItem(away, JSON.stringify(kept));
      }
      if (had[back]) {
        var theirs = JSON.parse(had[back]);
        storage.removeItem(back);
        Object.keys(theirs).forEach(function (k) { if (ours(k) && storage.getItem(k) === null) { done.push(k); storage.setItem(k, theirs[k]); } });
      }
      Object.keys(data).forEach(function (k) {
        if (ours(k) && typeof data[k] === 'string') { done.push(k); storage.setItem(k, data[k]); }
      });
    } catch (e) { // no room: put everything back as it was
      done.forEach(function (k) { storage.removeItem(k); });
      Object.keys(had).forEach(function (k) { storage.removeItem(k); });
      Object.keys(old).forEach(function (k) { storage.setItem(k, old[k]); });
      Object.keys(had).forEach(function (k) { if (had[k] !== null) storage.setItem(k, had[k]); });
      throw e;
    }
  }
  // How many games it holds: those that were played since the games note that.
  function games(data) {
    var seen = {};
    Object.keys(data).forEach(function (k) { var m = /^mb\.(?:last|seen)\.(.+)$/.exec(k); if (m && KNOWN[m[1]]) seen[m[1]] = 1; });
    return Object.keys(seen).length;
  }

  // ---------- packing: JSON, gzip where the browser can, base64 ----------
  function through(bytes, stream) { return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function pack(data) {
    var bytes = new TextEncoder().encode(JSON.stringify(data)), zip = typeof CompressionStream !== 'undefined';
    return (zip ? through(bytes, new CompressionStream('gzip')) : Promise.resolve(bytes)).then(function (b) {
      var s = '';
      for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
      return { z: zip ? 'gzip' : '', data: btoa(s) };
    });
  }
  function unpack(p) {
    return Promise.resolve().then(function () {
      var bin = atob(p.data), b = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
      if (p.z !== 'gzip') return b;
      if (typeof DecompressionStream === 'undefined') throw new Error('This browser is too old to open it. Update the phone or try another browser.');
      return through(b, new DecompressionStream('gzip'));
    }).then(function (b) {
      var d = JSON.parse(new TextDecoder().decode(b)), out = {};
      Object.keys(d).forEach(function (k) { if (ours(k) && typeof d[k] === 'string') out[k] = d[k]; });
      return out;
    });
  }

  var api = { ours: ours, gather: gather, restore: restore, newPlayer: newPlayer, games: games, pack: pack, unpack: unpack, GAMES: GAMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Progress = api;
})(this);
