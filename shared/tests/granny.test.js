/* Grandma on visit (node shared/tests/granny.test.js). */
'use strict';
var test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
var W = require('../granny.js'), G = require('../../quilt/js/grandma.js');

test('every line fits a speech bubble, and no name is left out', function () {
  Object.keys(W.LINES).forEach(function (place) {
    Object.keys(W.LINES[place]).forEach(function (kind) {
      assert.equal(W.LINES[place][kind].length, 2, place + '.' + kind + ': nice and grumpy');
      W.LINES[place][kind].forEach(function (list) {
        assert.ok(list.length);
        list.forEach(function (l) {
          assert.ok(!/[{}]/.test(G.fill(l, 'Kim')), l);
          if (kind !== 'cat') assert.ok(l.length <= 90, l);
        });
      });
    });
  });
});

test('the 5 points of her cat are told upstairs in the cabin and nowhere else', function () {
  W.LINES.cabin.cat.forEach(function (list) { list.forEach(function (l) { assert.match(l, /5 points/); assert.match(l, /to the end/); assert.match(l, /[Oo]nce a day/); }); });
  Object.keys(W.LINES).forEach(function (place) {
    Object.keys(W.LINES[place]).forEach(function (kind) {
      if (place + kind !== 'cabincat') assert.doesNotMatch(JSON.stringify(W.LINES[place][kind]), /point/i, place + '.' + kind);
    });
  });
});

test('a page with Grandma loads her face and lines first', function () {
  var site = path.join(__dirname, '..', '..');
  ['cabin.html', 'cattower/index.html', 'jamjar/index.html', 'sockline/index.html', 'spiceshelf/index.html'].forEach(function (f) {
    var s = fs.readFileSync(path.join(site, f), 'utf8'), a = s.indexOf('quilt/js/lines.js'), b = s.indexOf('quilt/js/grandma.js'), c = s.indexOf('shared/granny.js');
    assert.ok(a > 0 && a < b && b < c, f);
  });
});

test('she speaks as the player chose in the quilt game, and never the same twice in a row', function () {
  G.temper(5); assert.ok(W.LINES.cabin.cat[1].length && /only say|say it once/.test(W.say('cabin', 'cat')));
  G.temper(1); var was = '';
  for (var i = 0; i < 40; i++) { var l = W.say('spice', 'win').slice(-12); assert.notEqual(l, was); was = l; }
});
