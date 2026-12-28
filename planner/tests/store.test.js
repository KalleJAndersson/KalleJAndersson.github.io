// Run with: node tests/store.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const S = require('../js/store.js');
const GH = require('../js/github.js');

const dataDir = path.join(__dirname, '..', 'data');
const seedFile = ['planner.json', 'seed.json'].find(f => fs.existsSync(path.join(dataDir, f)));
if (!seedFile) {
  // The Pages copy has no data of its own (it reads the seed from the arcade); the full tests run in vp.
  console.log('ok - no data file next to this copy, store tests run in Peasant-s-Bargain/vp');
  process.exit(0);
}
const seed = JSON.parse(fs.readFileSync(path.join(dataDir, seedFile), 'utf8'));
// planner.json keeps ranking in the order games were added; the public seed.json has the
// automatic order. The move tests below start from the added order either way.
if (seedFile === 'planner.json') assert.deepStrictEqual(seed.ranking, seed.games.map(g => g.id));
seed.ranking = seed.games.map(g => g.id);
const N = seed.games.length;
// The real data file holds the team's own ratings; rating tests start without them.
const unrated = S.normalize(seed);
unrated.games.forEach(g => { g.ratings = {}; });   // grows as new games are added
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('seed file has the original nine games (and any newer ones) with valid categories and statuses', () => {
  assert.ok(N >= 9);
  seed.games.forEach(g => {
    assert.ok(/^https:\/\/kallejandersson\.github\.io\/[a-z0-9-]+\/$/.test(g.url), g.url);
    g.categories.forEach(c => assert.ok(seed.categories.includes(c), c));
    assert.ok(seed.statuses.includes(g.status));
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(g.releaseDate), g.id + ' needs a release date');
    assert.ok(g.mobile === 'yes' || g.mobile === 'no', g.id + ' needs mobile: "yes" or "no"');
  });
  assert.strictEqual(new Set(seed.games.map(g => g.id)).size, N);
});

test('mobile tag: yes, no or not checked; editable and filterable', () => {
  assert.strictEqual(S.cleanMobile('yes'), 'yes');
  assert.strictEqual(S.cleanMobile(true), 'yes');
  assert.strictEqual(S.cleanMobile(false), 'no');
  ['', null, undefined, 'maybe'].forEach(x => assert.strictEqual(S.cleanMobile(x), ''));
  let d = S.addGame({ title: 'Phone Fun', mobile: 'yes' }, 'a', '2027-01-03T09:00:00Z').apply(seed);
  d = S.addGame({ title: 'Unchecked' }, 'a', '2027-01-03T09:00:00Z').apply(d);
  assert.strictEqual(S.findGame(d, 'phone-fun').mobile, 'yes');
  assert.strictEqual(S.findGame(d, 'unchecked').mobile, '');
  d = S.editGame('phone-fun', { mobile: 'no' }).apply(d);
  assert.strictEqual(S.findGame(d, 'phone-fun').mobile, 'no');
  const yes = S.query(d, { mobile: 'yes' }).map(g => g.id);
  const no = S.query(d, { mobile: 'no' }).map(g => g.id);
  assert.ok(no.includes('phone-fun') && !yes.includes('phone-fun') && !yes.includes('unchecked') && !no.includes('unchecked'));
  assert.strictEqual(yes.length + no.length + 1, d.games.length);
});

test('release dates: default to the day added, editable, validated, sortable', () => {
  assert.strictEqual(S.cleanDate('2026-12-15'), '2026-12-15');
  assert.strictEqual(S.cleanDate(' 2026-02-28 '), '2026-02-28');
  ['2026-02-30', '2026-13-01', '15/12/2026', '', null, 't'].forEach(x => assert.strictEqual(S.cleanDate(x), ''));
  let d = S.addGame({ title: 'Dated' }, 'a', '2027-01-03T09:00:00Z').apply(seed);
  assert.strictEqual(S.findGame(d, 'dated').releaseDate, '2027-01-03');
  d = S.addGame({ title: 'Chosen', releaseDate: '2026-11-01' }, 'a', '2027-01-03T09:00:00Z').apply(d);
  assert.strictEqual(S.findGame(d, 'chosen').releaseDate, '2026-11-01');
  d = S.addGame({ title: 'Unknown', releaseDate: '' }, 'a', '2027-01-03T09:00:00Z').apply(d);
  assert.strictEqual(S.findGame(d, 'unknown').releaseDate, '');
  d = S.editGame('chosen', { releaseDate: '2026-10-31' }).apply(d);
  assert.strictEqual(S.findGame(d, 'chosen').releaseDate, '2026-10-31');
  d = S.editGame('chosen', { releaseDate: 'nonsense' }).apply(d);
  assert.strictEqual(S.findGame(d, 'chosen').releaseDate, '');
  const order = S.query(d, {}, 'released').map(g => g.id);
  assert.strictEqual(order[0], 'dated');
  assert.deepStrictEqual(order.slice(-2).sort(), ['chosen', 'unknown']);
});

test('ranking: move above, move to place, new and removed games', () => {
  assert.deepStrictEqual(seed.ranking, seed.games.map(g => g.id));
  let d = S.moveGame('fossiljakt', 'the-peasants-bargain').apply(seed);
  assert.strictEqual(S.rankOf(d, 'fossiljakt'), 1);
  assert.strictEqual(S.rankOf(d, 'the-peasants-bargain'), 2);
  d = S.moveGame('fossiljakt', null).apply(d);
  assert.strictEqual(S.rankOf(d, 'fossiljakt'), N);
  d = S.moveTo('udda-ut', 2).apply(d);
  assert.strictEqual(d.ranking[1], 'udda-ut');
  d = S.moveTo('udda-ut', 99).apply(d);
  assert.strictEqual(d.ranking[N - 1], 'udda-ut');
  d = S.addGame({ title: 'New one' }, 'a', 't').apply(d);
  assert.strictEqual(d.ranking[d.ranking.length - 1], 'new-one');
  d = S.removeGame('fleece-to-fortune', 'Too slow to start', '2026-12-20T10:00:00Z').apply(d);
  assert.ok(!d.ranking.includes('fleece-to-fortune'));
  const gone = d.removedGames.find(g => g.id === 'fleece-to-fortune');
  assert.ok(gone && gone.removedReason === 'Too slow to start' && gone.removedAt === '2026-12-20', 'kept with its reason');
  assert.strictEqual(d.ranking.length, d.games.length);
  assert.deepStrictEqual(S.query(d, {}).map(g => g.id), d.ranking);
});

test('ranking: two friends reordering at once both take effect', () => {
  const a = S.moveGame('udda-ut', 'the-peasants-bargain');   // Anna: Udda Ut to the top
  const b = S.moveGame('fleece-to-fortune', null);              // Bo: Fleece to Fortune last
  const d = b.apply(a.apply(seed));
  assert.strictEqual(d.ranking[0], 'udda-ut');
  assert.strictEqual(d.ranking[N - 1], 'fleece-to-fortune');
  assert.strictEqual(new Set(d.ranking).size, N);
});

test('ranking: set automatically from ratings and plays', () => {
  const base = S.normalize({ games: [
    { id: 'old', title: 'Old' }, { id: 'loved', title: 'Loved' }, { id: 'played', title: 'Played' },
    { id: 'meh', title: 'Meh' }, { id: 'fluke', title: 'Fluke' }
  ] });
  base.games[1].ratings = { a: { score: 5 }, b: { score: 5 }, c: { score: 4 } };
  base.games[3].ratings = { a: { score: 1 } };
  base.games[4].guestRatings = { v1: { name: 'x', score: 5 }, v2: { name: 'y', score: 1, hidden: true } };
  const played = S.mostPlayed({ games: { played: { total: [60] }, loved: { total: [2] } } }, base.games.map(g => g.id));
  const rows = S.rankScores(base, played);
  assert.deepStrictEqual(rows.map(r => r.id), ['played', 'loved', 'fluke', 'old', 'meh'], 'the most played game, then the best rated');
  assert.strictEqual(rows.find(r => r.id === 'fluke').votes, 1, 'hidden guest ratings do not count');
  assert.strictEqual(rows.find(r => r.id === 'played').playsPart, 1);
  assert.strictEqual(rows.find(r => r.id === 'old').playsPart, 0);
  const d = S.autoRank(base, played);
  assert.deepStrictEqual(d.ranking, rows.map(r => r.id));
  assert.strictEqual(S.rankOf(d, 'meh'), 5);
  assert.deepStrictEqual(S.query(d, {}, 'rank').map(g => g.id), d.ranking);
  // Before the plays arrive, ratings alone decide and ties keep the added order.
  assert.deepStrictEqual(S.autoRank(base, null).ranking, ['loved', 'fluke', 'old', 'played', 'meh']);
  // Every real game gets exactly one place.
  const real = S.autoRank(seed, null).ranking;
  assert.strictEqual(new Set(real).size, N);
});

test('priority: set, filter and sort', () => {
  let d = S.editGame('mazejogger', { priority: 'Must have' }).apply(seed);
  d = S.editGame('udda-ut', { priority: 'Low' }).apply(d);
  d = S.editGame('fleece-to-fortune', { priority: 'High' }).apply(d);
  assert.deepStrictEqual(S.query(d, {}, 'priority').slice(0, 3).map(g => g.id), ['mazejogger', 'fleece-to-fortune', 'udda-ut']);
  assert.deepStrictEqual(S.query(d, { priority: 'High' }).map(g => g.id), ['fleece-to-fortune']);
  const added = S.addGame({ title: 'X', priority: 'Medium' }, 'a', 't').apply(d);
  assert.strictEqual(S.findGame(added, 'x').priority, 'Medium');
});

test('ops do not mutate their input', () => {
  const before = JSON.stringify(seed);
  S.rate('udda-ut', 'anna', 4, 't').apply(seed);
  assert.strictEqual(JSON.stringify(seed), before);
});

test('rating, re-rating and clearing', () => {
  let d = S.rate('udda-ut', 'anna', 4, 't1').apply(unrated);
  d = S.rate('udda-ut', 'bo', 2, 't1').apply(d);
  assert.strictEqual(S.average(S.findGame(d, 'udda-ut')), 3);
  d = S.rate('udda-ut', 'anna', 5, 't2').apply(d);
  assert.strictEqual(S.average(S.findGame(d, 'udda-ut')), 3.5);
  d = S.rate('udda-ut', 'anna', 0, 't3').apply(d);
  assert.deepStrictEqual(Object.keys(S.findGame(d, 'udda-ut').ratings), ['bo']);
  assert.throws(() => S.rate('udda-ut', 'x', 9, 't').apply(d), /1 to 5/);
});

test('two friends saving at once both keep their change (ops replay on latest data)', () => {
  const a = S.rate('fossiljakt', 'anna', 5, 't');
  const b = S.addComment('fossiljakt', 'bo', 'Love the sounds', 't', 'c1');
  const afterA = a.apply(seed);           // Anna saves first
  const afterB = b.apply(afterA);         // Bo's op is replayed on Anna's version
  const g = S.findGame(afterB, 'fossiljakt');
  assert.strictEqual(g.ratings.anna.score, 5);
  assert.strictEqual(g.comments[0].text, 'Love the sounds');
});

test('comment status: todo by default, anyone can mark done, notes reply to a comment', () => {
  let d = S.addComment('fleece-to-fortune', 'anna', 'Add sound', 't1', 'c1').apply(seed);
  let c = S.findGame(d, 'fleece-to-fortune').comments.find(x => x.id === 'c1');
  assert.strictEqual(c.status, 'todo');
  assert.strictEqual(S.openComments(S.findGame(d, 'fleece-to-fortune')), 1);
  assert.ok(S.query(d, { openComments: true }).some(g => g.id === 'fleece-to-fortune'));
  d = S.setCommentStatus('fleece-to-fortune', 'c1', 'done', 'Claude', 't2').apply(d);
  d = S.addComment('fleece-to-fortune', 'Claude', 'Added sound effects', 't2', 'c2', { status: 'note', replyTo: 'c1' }).apply(d);
  const g = S.findGame(d, 'fleece-to-fortune');
  c = g.comments.find(x => x.id === 'c1');
  assert.deepStrictEqual([c.status, c.statusBy, c.statusAt], ['done', 'Claude', 't2']);
  const n = g.comments.find(x => x.id === 'c2');
  assert.deepStrictEqual([n.status, n.replyTo], ['note', 'c1']);
  assert.deepStrictEqual(S.commentCounts(g), { todo: 0, done: 1, note: 1 });
  assert.ok(!S.query(d, { openComments: true }).some(x => x.id === 'fleece-to-fortune'));
  // Unknown status or missing replyTo target are cleaned up.
  d = S.addComment('fleece-to-fortune', 'bo', 'x', 't3', 'c3', { status: 'weird', replyTo: 'nope' }).apply(d);
  const c3 = S.findGame(d, 'fleece-to-fortune').comments.find(x => x.id === 'c3');
  assert.strictEqual(c3.status, 'todo');
  assert.ok(!('replyTo' in c3));
  assert.throws(() => S.setCommentStatus('fleece-to-fortune', 'gone', 'done', 'a', 't').apply(d), /deleted/);
  // Old comments without a status count as not implemented.
  assert.strictEqual(S.normalize({ games: [{ id: 'x', title: 'X', comments: [{ id: 'o', text: 'hi' }] }] }).games[0].comments[0].status, 'todo');
});

test('comments: only the author can delete', () => {
  let d = S.addComment('fleece-to-fortune', 'anna', '  hi  ', 't', 'c1').apply(seed);
  assert.strictEqual(S.findGame(d, 'fleece-to-fortune').comments[0].text, 'hi');
  assert.throws(() => S.removeComment('fleece-to-fortune', 'c1', 'bo').apply(d), /own comments/);
  d = S.removeComment('fleece-to-fortune', 'c1', 'anna').apply(d);
  assert.strictEqual(S.findGame(d, 'fleece-to-fortune').comments.length, 0);
  assert.throws(() => S.addComment('fleece-to-fortune', 'a', '   ', 't', 'c2').apply(d), /empty/);
});

test('categories: tag, rename everywhere, delete everywhere', () => {
  let d = S.addCategory('Horror').apply(seed);
  d = S.setCategory('mazejogger', 'Horror', true).apply(d);
  d = S.setCategory('mazejogger', 'Horror', true).apply(d); // no duplicates
  assert.deepStrictEqual(S.findGame(d, 'mazejogger').categories.filter(c => c === 'Horror'), ['Horror']);
  d = S.renameCategory('Horror', 'Spooky').apply(d);
  assert.ok(S.findGame(d, 'mazejogger').categories.includes('Spooky'));
  assert.throws(() => S.renameCategory('Spooky', 'Puzzle').apply(d), /already exists/);
  d = S.removeCategory('Spooky').apply(d);
  assert.ok(!d.categories.includes('Spooky'));
  assert.ok(!S.findGame(d, 'mazejogger').categories.includes('Spooky'));
  assert.throws(() => S.setCategory('mazejogger', 'Nope', true).apply(d), /no longer exists/);
});

test('add, edit and remove games; ids stay unique', () => {
  let d = S.addGame({ title: 'Fossiljakt', categories: ['Cozy', 'Bogus'] }, 'anna', 't').apply(seed);
  const added = d.games[d.games.length - 1];
  assert.strictEqual(added.id, 'fossiljakt-2');
  assert.deepStrictEqual(added.categories, ['Cozy']);
  assert.strictEqual(added.status, 'Idea');
  d = S.editGame('fossiljakt-2', { title: 'Fossiljakt 2', status: 'Prototype' }).apply(d);
  assert.strictEqual(S.findGame(d, 'fossiljakt-2').title, 'Fossiljakt 2');
  d = S.editGame('fossiljakt-2', { thumbnail: 'https://example.com/a.jpg' }).apply(d);
  assert.strictEqual(S.findGame(d, 'fossiljakt-2').thumbnail, 'https://example.com/a.jpg');
  d = S.editGame('fossiljakt-2', { thumbnail: '' }).apply(d);
  assert.ok(!('thumbnail' in S.findGame(d, 'fossiljakt-2')));
  assert.throws(() => S.editGame('fossiljakt-2', { title: ' ' }).apply(d), /title/);
  d = S.removeGame('fossiljakt-2').apply(d);
  assert.ok(!(d.removedGames || []).some(function (g) { return g.id === 'fossiljakt-2'; }), 'no reason: plain delete');
  assert.strictEqual(d.games.length, N);
  assert.throws(() => S.rate('fossiljakt-2', 'a', 3, 't').apply(d), /removed/);
  assert.throws(() => S.addGame({ title: '' }, 'a', 't').apply(d), /title/);
});

test('query filters and sorts', () => {
  let d = S.rate('udda-ut', 'anna', 5, 't').apply(unrated);
  d = S.rate('fleece-to-fortune', 'anna', 3, 't').apply(d);
  const byRating = S.query(d, {}, 'rating').map(g => g.id);
  assert.deepStrictEqual(byRating.slice(0, 2), ['udda-ut', 'fleece-to-fortune']);
  assert.deepStrictEqual(S.query(d, { category: 'Party' }).map(g => g.id).sort(),
    seed.games.filter(g => g.categories.includes('Party')).map(g => g.id).sort());
  assert.strictEqual(S.query(d, { onlyUnratedBy: 'anna' }).length, N - 2);
  assert.deepStrictEqual(S.query(d, { text: 'dermo' }).map(g => g.id).slice(0, 1), ['find-dermot']);
  const titles = S.query(d, {}, 'title').map(g => g.title);
  assert.deepStrictEqual(titles, titles.slice().sort((a, b) => a.localeCompare(b)));
  assert.ok(titles.indexOf('BIOSTACK') < titles.indexOf('Odd Duck Out'));
});

test('normalize fills in a missing or broken file', () => {
  const d = S.normalize(null);
  assert.deepStrictEqual(d.games, []);
  const d2 = S.addGame({ title: 'First' }, 'a', 't').apply(null);
  assert.strictEqual(d2.games[0].id, 'first');
});

test('base64 round-trips Swedish characters and emoji', () => {
  global.btoa = global.btoa || (s => Buffer.from(s, 'binary').toString('base64'));
  global.atob = global.atob || (s => Buffer.from(s, 'base64').toString('binary'));
  const text = 'Åsa tyckte Fossiljakt var mysig 🦕 – fem stjärnor!';
  assert.strictEqual(GH.fromBase64(GH.toBase64(text)), text);
  assert.strictEqual(Buffer.from(GH.toBase64(text), 'base64').toString('utf8'), text);
});

test('guest posts: separate average, members can hide and show them', () => {
  const d0 = S.normalize(seed);
  const id = d0.games[0].id;
  d0.games[0].ratings = { a: { score: 2, at: 'x' } };
  d0.games[0].guestRatings = { v1abcdefgh: { name: 'Ann', score: 5, at: 'x' }, v2abcdefgh: { name: 'Bo', score: 3, at: 'x' } };
  d0.games[0].guestComments = [{ id: 'g1', cid: 'v1abcdefgh', name: 'Ann', text: 'Fun!', at: 'x' }];
  let g = S.findGame(S.normalize(d0), id);
  assert.strictEqual(S.average(g), 2, 'guest ratings never count in the team average');
  assert.strictEqual(S.guestAverage(g), 4);
  assert.strictEqual(S.guestComments(g).length, 1);
  let d = S.hideGuestPost(id, 'rating', 'v1abcdefgh', true, 'kalle', 'now').apply(d0);
  d = S.hideGuestPost(id, 'comment', 'g1', true, 'kalle', 'now').apply(d);
  g = S.findGame(d, id);
  assert.strictEqual(S.guestAverage(g), 3);
  assert.strictEqual(S.guestComments(g).length, 0);
  assert.strictEqual(S.guestComments(g, true)[0].hiddenBy, 'kalle');
  d = S.hideGuestPost(id, 'comment', 'g1', false, 'kalle', 'now').apply(d);
  assert.strictEqual(S.guestComments(S.findGame(d, id)).length, 1);
  assert.ok(!('hiddenBy' in S.guestComments(S.findGame(d, id))[0]));
  assert.throws(() => S.hideGuestPost(id, 'comment', 'nope', true, 'k', 'n').apply(d), /gone/);
  // The mailbox keeps them: withPosts puts them in the games, and a change is made in its file.
  const posts = { games: { [id]: { ratings: d0.games[0].guestRatings, comments: d0.games[0].guestComments } } };
  g = S.findGame(S.withPosts(S.normalize(seed), posts), id);
  assert.strictEqual(S.guestAverage(g), 4);
  const next = S.hideGuestPost(id, 'rating', 'v1abcdefgh', true, 'kalle', 'now').applyPosts(posts);
  assert.strictEqual(next.games[id].ratings.v1abcdefgh.hiddenBy, 'kalle');
  assert.ok(!posts.games[id].ratings.v1abcdefgh.hidden, 'not in what was given');
  assert.throws(() => S.hideGuestPost(id, 'comment', 'nope', true, 'k', 'n').applyPosts(posts), /gone/);
  assert.strictEqual(S.guestAverage(S.findGame(S.withPosts(d0, null), id)), 4, 'nothing arrived: what was there stays');
  assert.strictEqual(S.guestAverage(S.findGame(S.normalize(seed), id)), null);
});

test('most played: every game starts at 3, played pings add one, ties share a place', () => {
  const plays = { games: { b: { total: [4, 9, 1] }, c: { total: [1, 0, 1] }, gone: { total: [50, 0, 0] }, d: { total: ['x'] } } };
  const r = S.mostPlayed(plays, ['a', 'b', 'c', 'd', 'e']);
  assert.deepStrictEqual(r.map(g => [g.place, g.id, g.plays]),
    [[1, 'b', 7], [2, 'c', 4], [3, 'a', 3], [3, 'd', 3], [3, 'e', 3]]);
  assert.strictEqual(S.mostPlayed(null, ['a'])[0].plays, S.PLAYS_START);
});

test('most played: hidden games are left out and the places close up', () => {
  const plays = { games: { 'catch-jack': { total: [9, 0, 0] }, b: { total: [4, 0, 0] } } };
  const all = S.mostPlayed(plays, ['a', 'catch-jack', 'b', 'c']);
  assert.strictEqual(all[0].id, 'catch-jack', 'still counted for the ranking');
  assert.deepStrictEqual(S.mostPlayedShown(all).map(g => [g.place, g.id]), [[1, 'b'], [2, 'a'], [2, 'c']]);
  assert.deepStrictEqual(S.mostPlayedShown(S.mostPlayed(null, ['bokstavsmasken', 'tiokompisarna', 'a'])).map(g => g.id), ['a'], 'the small kids\' games are off the list');
  assert.deepStrictEqual(S.mostPlayedShown(null), []);
});

test('player names: 14 characters, given names stay whole and are mended when cut', () => {
  assert.strictEqual(S.playerName('The Sleepy Player'), 'The Sleepy Player');
  assert.strictEqual(S.playerName('The Sleepy Pla'), 'The Sleepy Player');
  assert.strictEqual(S.playerName('The Friendly P'), 'The Friendly Player');
  assert.strictEqual(S.playerName('The Icy Player'), 'The Icy Player');
  assert.strictEqual(S.playerName('The Cool P'), 'The Cool P', 'short enough, so not cut');
  assert.strictEqual(S.playerName(' <b>Kalle  Å</b> the great one'), 'bKalle Åb the');
  assert.ok(S.isGivenName('The Sleepy Player') && !S.isGivenName('Kalle'));
});

test('a new name goes to every board that still has the old one', () => {
  const e = (name, best) => JSON.stringify({ name, best, today: 0, day: '2026-12-23' });
  const r = S.scoresToRename({
    'lb.sent.scoops': e('The Sleepy Player', 50), 'lb.sent.jamjar': e('Kalle', 9), 'lb.sent.brook': e('Old', 0),
    'lb.sent.hanoi': e('Old', 4), 'lb.sent.alchemist.finish': e('Old', 9999000), 'lb.sent.bad': '{'
  }, 'Kalle');
  assert.deepStrictEqual(r.map(x => [x.game, x.sent.best]), [['alchemist', 9999000], ['scoops', 50]],
    'not: already renamed, no score, or a race score of the old kind');
});

test('player: the link back from a game, and the favourites on the way there', () => {
  const P = require('../js/player.js'), pack = o => '#vb=' + Buffer.from(JSON.stringify(o)).toString('base64url');
  const msg = { type: 'vb-player', name: 'Åsa ★', cid: 'visitor001', sent: {}, last: { quilt: 5 } };
  assert.deepStrictEqual(P.unpack(pack(msg)), msg);
  ['', '#vb=', '#vb=%%', '#vb=abc', pack(null), pack({ type: 'other' }), '#friend=ABCD1234'].forEach(h => assert.strictEqual(P.unpack(h), null, h));
  assert.strictEqual(P.favTail({ at: 36, ids: ['quilt', 'no-pop', 'BAD one'] }), '.f10-quilt~no-pop');
  assert.strictEqual(P.favTail({ at: 0, ids: [] }), '');
});
test('player: the link tag and what a game\'s answer changes', () => {
  const P = require('../js/player.js');
  assert.strictEqual(P.tag({ cid: 'visitor001', name: 'Åsa', renamed: true }), '#vp.visitor001.1.c57361');
  assert.ok(S.isGivenName(P.randomName()));
  const e = (name, best) => JSON.stringify({ name, best, today: 0, day: '2026-12-23' });
  const me = { cid: 'visitor001', name: 'The Shy Player', renamed: false, sent: {} };
  // A player the games already know keeps their name, id and scores.
  let r = P.merge(me, { cid: 'oldplayer1', name: 'KalleKing', sent: { 'lb.sent.scoops': e('KalleKing', 50), 'planner.token': '"x"', 'lb.sent.bad': '{' } });
  assert.deepStrictEqual([r.cid, r.name, r.tell, Object.keys(r.sent)], ['oldplayer1', 'KalleKing', '', ['lb.sent.scoops']]);
  // A name changed here wins over the game's older one, which is told about it.
  const renamed = { cid: 'oldplayer1', name: 'Kalle', renamed: true, sent: { 'lb.sent.scoops': e('Kalle', 50) } };
  r = P.merge(renamed, { cid: 'oldplayer1', name: 'KalleKing', sent: { 'lb.sent.scoops': e('KalleKing', 50), 'lb.sent.jamjar': e('KalleKing', 9) } });
  assert.deepStrictEqual([r.name, r.tell, r.renamed, Object.keys(r.sent)], ['Kalle', 'Kalle', true, ['lb.sent.jamjar']]);
  // Once the game has it, later changes in a game count again.
  r = P.merge(renamed, { cid: 'oldplayer1', name: 'Kalle', sent: {} });
  assert.deepStrictEqual([r.name, r.tell, r.renamed], ['Kalle', '', false]);
  r = P.merge(me, { cid: 'x', name: '' });
  assert.deepStrictEqual([r.cid, r.name], ['visitor001', 'The Shy Player']);
});

test('shelves: lists of games, removed games are skipped', () => {
  const d = S.normalize({ games: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' }],
    shelves: [{ id: 'quick', label: 'Quick', icon: 'x', games: ['c', 'gone', 'a'] }, { id: 'broken' }, null, { id: 'big', category: 'Big' }] });
  d.games[1].categories = ['Big'];
  assert.deepStrictEqual(S.shelfGames(d, 'big').map(g => g.id), ['b'], 'a shelf can follow a category');
  assert.deepStrictEqual(d.shelves.map(s => s.id), ['quick', 'big']);
  assert.deepStrictEqual(S.shelfGames(d, 'quick').map(g => g.id), ['c', 'a']);
  assert.deepStrictEqual(S.shelfGames(d, 'none'), []);
  assert.deepStrictEqual(S.normalize({}).shelves, []);
});

test('others are playing: newest first, never the asker, only games that fit', () => {
  const now = Date.parse('2026-12-26T10:00:00Z'), at = min => now / 1000 - min * 60, me = S.playerTag('mine'), a = S.playerTag('ann'), b = S.playerTag('bob');
  assert.ok(me !== a && a !== b);
  const ids = ['a', 'b', 'c', 'e', 'f', 'cat', 'pc', 'catch-jack', 'never'];
  const d = S.normalize({ games: ids.map(id => ({ id, title: id, url: 'https://x.y/' + id, categories: id === 'cat' ? ['Party'] : [], mobile: id === 'pc' ? 'no' : 'yes' })) });
  const plays = { games: { a: { last: [[me, at(1)], [a, at(20)]] }, b: { last: [[a, at(5)]] }, c: { last: [[me, at(2)]] }, e: { last: [[b, at(29)], [a, at(40)]] },
    f: { last: [[b, at(31)]] }, cat: { last: [[a, at(1)]] }, pc: { last: [[a, at(1)]] }, 'catch-jack': { last: [[a, at(1)]] } } };
  const others = S.othersPlaying(plays, ids, 'mine', now);
  assert.deepStrictEqual(others.filter(o => !['cat', 'pc', 'catch-jack'].includes(o.id)), [{ id: 'b', ago: 5 }, { id: 'a', ago: 20 }, { id: 'e', ago: 29 }, { id: 'f', ago: 31 }]);
  let row = S.othersRow(d, others, plays);
  assert.deepStrictEqual(row.games.map(g => g.id), ['b', 'a', 'e', 'f']);
  assert.strictEqual(row.live, false, 'one is older than half an hour');
  assert.strictEqual(S.othersRow(d, S.othersPlaying(plays, ids, 'someone', now), plays).live, true, 'c is played too');
  // Too few: filled with the games of the latest days, and then it is not "right now".
  d.lately = ['pc', 'b', 'c', 'gone', 'f', 'e'];
  row = S.othersRow(d, [{ id: 'b', ago: 1 }], null, S.findGame(d, 'c'));
  assert.deepStrictEqual([row.games.map(g => g.id).join(), row.live], ['b,f,e', false]);
  assert.deepStrictEqual(S.othersRow(S.normalize({}), [], null), { games: [], live: false });
  // An older plays.json without `last`.
  assert.deepStrictEqual(S.othersPlaying({ games: { a: { total: [3] } } }, ids, 'mine', now), []);
  assert.deepStrictEqual(S.latelyPlayed(d, { games: { a: { days: { '2026-12-25': [9, 0, 0] } }, b: { days: { '2026-12-26': [1, 0, 0] } }, c: { days: { '2026-12-26': [4, 0, 0] } }, e: { days: { '2026-12-26': [0, 1, 0] } } } }), ['c', 'b', 'a']);
  assert.strictEqual(S.swedishDay(new Date('2026-12-23T22:59:00Z')), '2026-12-23');
  assert.strictEqual(S.swedishDay(new Date('2026-12-23T23:00:00Z')), '2026-12-24');
  assert.strictEqual(S.swedishDay(new Date('2027-07-01T22:00:00Z')), '2027-07-02', 'summer time');
});

test('games can be sorted on most played, those off that list last', () => {
  const d = S.normalize({ games: ['a', 'catch-jack', 'b', 'c'].map(id => ({ id, title: id })) });
  const played = S.mostPlayed({ games: { 'catch-jack': { total: [9] }, b: { total: [5] }, c: { total: [7] } } }, d.games.map(g => g.id));
  assert.deepStrictEqual(S.query(d, {}, 'played', played).map(g => g.id), ['c', 'b', 'a', 'catch-jack']);
  assert.deepStrictEqual(S.query(d, {}, 'played', null).map(g => g.id), d.ranking, 'plays not known yet');
});

test('continue playing: the latest games first, only ones on the list', () => {
  const url = f => 'https://kallejandersson.github.io/' + f + '/';
  const d = S.normalize({ games: ['a', 'b', 'c'].map(id => ({ id: 'id-' + id, title: id, url: url(id) })) });
  assert.deepStrictEqual(S.recentGames(d, { a: 5, c: 9, gone: 99 }).map(g => g.id), ['id-c', 'id-a']);
  assert.deepStrictEqual(S.recentGames(d, { a: 5, c: 9 }, 1).map(g => g.id), ['id-c']);
  assert.deepStrictEqual(S.recentGames(d, {}), []);
});

test('own arcade: every game with a world board can be picked', () => {
  const d = { games: [{ id: 'a', url: 'https://kallejandersson.github.io/a/' }, { id: 'squeaky-peek-party', url: 'https://kallejandersson.github.io/peekparty/' }, { id: 'c', url: 'https://example.com/' }] };
  assert.deepStrictEqual(S.hallGames(d).map(g => g.id), ['a']);
});

test('daily challenges before the turns began: streaks are always there', () => {
  const ids = Array.from({ length: 20 }, (_, i) => 'g' + i);
  const d = S.normalize({ games: ids.map(id => ({ id, title: id, mobile: id === 'g3' ? 'no' : 'yes', url: 'https://kallejandersson.github.io/' + id + '/' })),
    shelves: [{ id: 'daily', games: ids.concat('gone') }] });
  const row = (day, days) => S.challenges(d, day, days).map(c => c.game.id + (c.done ? '+' : ''));
  const plain = row('2026-12-24', {});
  assert.strictEqual(plain.length, 6);
  assert.notDeepStrictEqual(plain, row('2026-12-25', {}), 'new ones the next day');
  assert.deepStrictEqual(plain, S.dailySix(d, '2026-12-24'));
  const other = ids.find(id => !plain.includes(id) && id !== 'g3');
  // A streak game leads, and finishing it moves nothing.
  const before = row('2026-12-24', { [other]: ['2026-12-23'] });
  assert.strictEqual(before[0], other);
  assert.strictEqual(before.length, 6);
  assert.deepStrictEqual(row('2026-12-24', { [other]: ['2026-12-24', '2026-12-23'] }), [other + '+'].concat(before.slice(1)));
  // Finishing a picked one only adds the tick. One from outside the six gives no point and is not shown,
  // but one of the six that a streak game pushed out is.
  assert.deepStrictEqual(row('2026-12-24', { [plain[2]]: ['2026-12-24'] }), plain.map((x, i) => i === 2 ? x + '+' : x));
  assert.deepStrictEqual(row('2026-12-24', { [other]: ['2026-12-24'] }), plain);
  assert.deepStrictEqual(row('2026-12-24', { [other]: ['2026-12-23'], [plain[5]]: ['2026-12-24'] }), before.concat(plain[5] + '+'));
  assert.deepStrictEqual(row('2026-12-24', { [other]: ['2026-12-20'] }), plain, 'an old day is no streak');
});

test('daily challenges: six a day, and a game stays away for at least three days', () => {
  // Made-up games: the public copies of this page have this test but not the list. The real one: seed.test.js.
  const names = Array.from({ length: 52 }, (_, i) => 'game-' + i);
  const real = S.normalize({ games: names.map(id => ({ id, title: id, mobile: 'yes', url: 'https://kallejandersson.github.io/' + id + '/' })), shelves: [{ id: 'daily', games: names }] });
  const six = i => S.dailySix(real, S.addDays('2026-12-30', i));
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const now = six(i);
    assert.strictEqual(new Set(now).size, 6, 'six on day ' + i);
    for (let n = 1; n <= 3; n++) assert.deepStrictEqual(now.filter(id => six(i - n).includes(id)), [], 'day ' + i + ' and ' + n + ' before');
    now.forEach(id => seen.add(id));
  }
  assert.strictEqual(seen.size, S.shelfGames(real, 'daily').filter(g => g.mobile !== 'no').length, 'every game gets its day');
  // A streak brings nothing back, and a finished one gets its tick.
  const day = '2027-01-10', ids = S.dailySix(real, day), folder = id => new URL(S.findGame(real, id).url).pathname.split('/')[1];
  const days = { [folder(S.dailySix(real, '2027-01-09')[0])]: ['2027-01-09'], [folder(ids[1])]: [day] };
  assert.deepStrictEqual(S.challenges(real, day, days).map(c => [c.game.id, c.done]), ids.map((id, i) => [id, i === 1]));
  // A new game on the shelf brings no other one back early, and desktop games are never picked.
  const more = JSON.parse(JSON.stringify(real)), daily = more.shelves.find(s => s.id === 'daily');
  for (let i = 0; i < 9; i++) { more.games.push(Object.assign({}, S.findGame(real, daily.games[0]), { id: 'new' + i, mobile: i ? 'yes' : 'no' })); daily.games.unshift('new' + i); }
  for (let i = 3; i < 60; i++) {
    const now = S.dailySix(more, S.addDays('2026-12-30', i));
    assert.ok(!now.includes('new0'));
    for (let n = 1; n <= 3; n++) assert.deepStrictEqual(now.filter(id => six(i - n).includes(id)), []);
  }
});

test('what the games tell about plays and dailies', () => {
  const P = require('../js/player.js'), now = Date.now();
  const have = { 'mb.last.a': '100', 'mb.daily.a': '2026-12-23' };
  assert.deepStrictEqual(P.marks(have, { last: { a: 50, b: 7, c: 'x', d: now + 9e9, 'bad key!': 3 }, daily: { a: '2026-12-24,2026-12-23', b: 'nope' } }),
    { 'mb.last.b': '7', 'mb.daily.a': '2026-12-24,2026-12-23' });
  assert.deepStrictEqual(P.marks({}, { week: { week: '2026-12-21', done: ['2026-12-25 scoops', '<b>', 5] } }), { 'mb.week': '{"week":"2026-12-21","done":["2026-12-25 scoops"]}' });
  assert.deepStrictEqual(P.marks({}, { week: { week: 'x', done: [] } }), {});
  assert.deepStrictEqual(P.marks(have, {}), {}, 'an older game page says nothing');
  assert.deepStrictEqual(P.marks({}, { care: { '2026-12-21': { n: 4, fed: '2026-12-28', pet: '2026-12-28', hat: 'knit' }, '2026-12-28': { n: 'x', fed: '<b>', hat: 7 }, bad: {} } }),
    { 'mb.care': '{"2026-12-21":{"n":4,"fed":"2026-12-28","hat":"knit"},"2026-12-28":{"n":0,"fed":"","hat":""}}' });
  assert.deepStrictEqual(P.marks({ 'planner.first': '["b"]' }, { first: ['a', '<x>'], stars: { a: [3, 90], b: 'x' }, kinds: { a: 'star', b: 5 } }),
    { 'planner.first': '["a","b"]', 'planner.stars': '{"a":[3,90]}', 'planner.kinds': '{"a":"star"}' });
  assert.deepStrictEqual(P.history({
    'mb.last.a': '1e15', 'mb.daily.a': '2026-12-24,2026-12-23', 'lb.name': 'x', 'lb.sent.bad': '{',
    'lb.sent.a': '{"best":3,"today":0,"day":"2026-12-22"}', 'lb.sent.b': '{"best":3,"today":8,"day":"2026-12-22"}', 'lb.sent.r.finish': '{"best":3,"day":"2026-12-21"}'
  }), { last: { a: 1e15, b: Date.parse('2026-12-22'), r: Date.parse('2026-12-21') }, days: { a: ['2026-12-24', '2026-12-23'], b: ['2026-12-22'] } });
});

test('player statistics: the Hall of Fame list with more about each player', function () {
  var scores = { games: {
    a: { best: [{ c: 'v1', n: 'Ann', s: 9, at: '2026-12-20T10:00:00.000Z' }, { c: 'seedX', n: 'X', s: 5, at: '2026-12-18T10:00:00.000Z' }] },
    b: { best: [{ c: 'v1', n: 'Anna', s: 2, at: '2026-12-22T10:00:00.000Z' }] }
  }, bonus: { v1: { n: 2, name: 'Anna' }, v2: { n: 1, name: 'Bo' } } };
  var r = S.playerStats(scores, ['a', 'b']);
  assert.deepStrictEqual(r.map(function (p) { return [p.place, p.name, p.points, p.games, p.wins, p.podiums, p.challenges, p.lastBest, p.seeded]; }), [
    [1, 'Anna', 5, 2, 2, 2, 2, '2026-12-22T10:00:00.000Z', false],
    [2, 'X', 1, 1, 0, 1, 0, '2026-12-18T10:00:00.000Z', true],
    [2, 'Bo', 1, 0, 0, 0, 1, '', false]
  ]);
  assert.deepStrictEqual(S.playerRanking(scores, ['a', 'b']).map(function (p) { return [p.place, p.name, p.points]; }), [[1, 'Anna', 5], [2, 'X', 1], [2, 'Bo', 1]]);
  assert.strictEqual(S.playerRanking(scores, ['a', 'b'])[0].seeded, undefined);
});

test('what a place gives: as many as there are players up to 20, then slowly more, and always 1 for the last', function () {
  // The same numbers as in the site's shared/tests/trophies.test.js.
  assert.deepStrictEqual([[1, 1], [1, 2], [2, 2], [3, 14], [1, 20], [20, 20], [1, 21], [21, 21], [1, 100], [50, 100], [100, 100], [1, 1000], [1000, 1000], [1, 1e5], [5e4, 1e5], [1e5, 1e5]]
    .map(function (x) { return S.boardPoints(x[0], x[1]); }), [1, 2, 1, 12, 20, 1, 20, 1, 32, 16, 1, 48, 1, 81, 41, 1]);
  for (var of = 1; of <= 20; of++) for (var place = 1; place <= of; place++) assert.strictEqual(S.boardPoints(place, of), of - place + 1);
});

test('your own points: by visitor id, or by name from a list without ids', function () {
  var scores = { games: { a: { best: [{ c: 'p1', n: 'Anna', s: 9 }, { c: 'p2', n: 'The Sleepy Pla', s: 5 }] } }, bonus: { p2: { n: 2, name: 'x' } } };
  assert.deepStrictEqual(S.playerStanding(scores, ['a'], 'p2'), { points: 3, games: 1, place: 1, boards: { a: { place: 2, of: 2, by: 'Anna', top: 'Anna', beat: 9, best: 9 } }, most: 3 });
  assert.strictEqual(JSON.stringify(S.playerRanking(scores, ['a']).concat(S.playerStats(scores, ['a']))).indexOf('boards'), -1, 'places are only for the player');
  assert.deepStrictEqual(S.playerStanding(scores, ['a'], 'new'), { points: 0, games: 0, place: 0, most: 0 });
  assert.strictEqual(S.playerStanding(Object.assign({ tops: { p2: 40 } }, scores), ['a'], 'p2').most, 40, 'points went down');
  assert.strictEqual(JSON.stringify(S.playerStats(scores, ['a'])).indexOf('p2'), -1, 'no visitor ids');
  var list = S.playerRanking(scores, ['a']), name = 'The Sleepy Player';
  assert.deepStrictEqual(S.standingByName(list, name, true), { points: 3, games: 1, place: 1 });
  assert.deepStrictEqual(S.standingByName(list, name, false), { points: 0, games: 0, place: 0 }, 'a new player who got a taken name');
  assert.strictEqual(S.standingByName(list.concat(list), name, true), null, 'two with the name');
  assert.strictEqual(S.standingByName(null, name, true), null, 'not loaded yet');
});

test('a title per category: the best real player, none for Party, and nobody loses one to the alphabet', function () {
  var e = function (c, s, at) { return { c: c, n: c.toUpperCase(), s: s, at: at || '2026-12-20' }; };
  var scores = { games: { a: { best: [e('zoe', 9, '2026-12-18'), e('seedx', 8), e('ann', 5)] }, b: { best: [e('ann', 9, '2026-12-19'), e('seedx', 8), e('zoe', 5, '2026-12-17')] },
    c: { best: [e('seedx', 9), e('ann', 1)] }, d: { best: [e('seedx', 9)] } }, bonus: { ann: { n: 50, name: 'ANN' } } };
  var planner = { categories: ['Sports', 'Words', 'Empty', 'Party', 'Best on desktop'], games: [{ id: 'a', categories: ['Sports', 'Party'] }, { id: 'b', categories: ['Sports'] }, { id: 'c', categories: ['Words'] }, { id: 'd', categories: ['Empty'] }] };
  assert.deepStrictEqual(S.titles(scores, planner, 'ann'), [
    { category: 'Sports', name: 'ZOE', points: 4, you: 4 }, // equal, but Zoe was there first
    { category: 'Words', name: 'ANN', points: 1, you: 1, mine: true },
    { category: 'Empty', name: '', points: 0, you: 0 }]);
  scores.hiddenPlayers = ['zoe'];
  assert.strictEqual(S.titles(scores, planner)[0].name, 'ANN');
  assert.deepStrictEqual(S.titles(null, null), []);
  var N = require('../js/titles.js');
  assert.strictEqual(N.name('Puzzle'), 'Puzzler of the Arcade');
  assert.strictEqual(N.name('Zoo'), 'Zoo Champion of the Arcade');
});

test('someone beat your score: told once, until it is taken back or hidden', function () {
  var b = function (place, by, top) { return place === 1 ? { place: 1 } : { place: place, by: by, top: top || by }; };
  var one = S.passed(null, 'me', { a: b(1), b: b(3, 'Bo'), c: b(2, 'Cy') });
  assert.deepStrictEqual(one, { cid: 'me', places: { a: 1, b: 3, c: 2 }, lost: {} }, 'a first visit only looks');
  var two = S.passed(one, 'me', { a: b(3, 'Di', 'Ed'), b: b(4, 'Fy', 'Ed'), c: b(1), d: b(9, 'Bo') });
  assert.deepStrictEqual(two.lost, { a: { was: 1, by: 'Ed' }, b: { was: 3, by: 'Fy' } });
  assert.deepStrictEqual(S.passed(two, 'me', { a: b(2, 'Ed'), b: b(3, 'Fy') }).lost, { a: { was: 1, by: 'Ed' } }, 'still not first; third again');
  delete two.lost.a; // hidden by the player
  assert.deepStrictEqual(Object.keys(S.passed(two, 'me', { a: b(3, 'Di', 'Ed'), b: b(4, 'Fy') }).lost), ['b']);
  assert.deepStrictEqual(S.passed(two, 'me', { a: b(4, 'Gu', 'Ed') }).lost, { a: { was: 3, by: 'Gu' } }, 'passed again');
  assert.deepStrictEqual(S.passed(two, 'other', { a: b(4, 'Gu') }).lost, {}, 'another player on this browser');
});

test('the first big game: well ranked, quick, for one player on a phone, another one other days', function () {
  var g = function (id, o) { return Object.assign({ id: id, url: 'https://kallejandersson.github.io/' + id + '/', mobile: 'yes', categories: [] }, o); };
  var d = { games: [g('party', { categories: ['Party'] }), g('desk', { mobile: 'no' }), g('kid'), g('slow'), g('a'), g('b'), g('c')], shelves: [{ id: 'kids', games: ['kid'] }, { id: 'quick', games: ['party', 'desk', 'kid', 'a', 'b', 'c'] }] };
  d.ranking = d.games.map(function (x) { return x.id; });
  var seen = {};
  for (var i = 0; i < 60; i++) seen[S.firstGame(d, S.addDays('2026-12-25', i)).id] = true;
  assert.deepStrictEqual(Object.keys(seen).sort(), ['a', 'b', 'c']);
  d.shelves = [];
  assert.ok(S.firstGame(d, '2026-12-25'), 'no shelves: any good one');
  assert.strictEqual(S.firstGame({ games: [], ranking: [], shelves: [] }, '2026-12-25'), null);
});

test('played and not played: from this browser, or a score from another phone', function () {
  const d = { categories: ['Puzzle'], games: ['a', 'b', 'c'].map(id => ({ id: id, title: id, url: 'https://kallejandersson.github.io/' + id + '/', categories: ['Puzzle'] })) };
  const mine = S.playedGames(d, { a: 5, gone: 9 }, { c: { place: 2, of: 3 } });
  assert.deepStrictEqual(Object.keys(mine).map(k => [k, mine[k].place, mine[k].last]), [['a', 0, 5], ['c', 2, 0]]);
  assert.deepStrictEqual(S.query(d, { played: 'yes', mine: mine }, 'title').map(g => g.id), ['a', 'c']);
  assert.deepStrictEqual(S.query(d, { played: 'no', mine: mine, category: 'Puzzle' }, 'title').map(g => g.id), ['b']);
  const at = (what, places) => S.query(d, { played: what, mine: S.playedGames(d, { a: 5 }, places) }, 'title').map(g => g.id);
  assert.deepStrictEqual(at('first', { b: { place: 1, of: 9 }, c: { place: 2, of: 9 } }), ['b']);
  assert.deepStrictEqual(at('top5', { b: { place: 5, of: 9 }, c: { place: 6, of: 9 } }), ['b']);
  assert.strictEqual(S.query(d, { played: 'no' }).length, 3);
  assert.strictEqual(S.query(d, { played: '', mine: mine }).length, 3);
});

test('almost there, lost your crown, stars left and not for a while: which games, and what to do', function () {
  const now = Date.parse('2026-12-25T12:00:00Z'), days = n => now - n * 864e5;
  const d = { categories: [], games: 'abcdefg'.split('').map(id => ({ id: id, title: id, url: 'https://kallejandersson.github.io/' + id + '/', categories: [] })) };
  const boards = { a: { place: 2, of: 9, by: 'Anna', top: 'Anna', beat: 1200, best: 1200 }, b: { place: 6, of: 9, by: 'Bo', top: 'Cia', beat: 30, best: 90 }, c: { place: 1, of: 9 }, e: { place: 3, of: 9, by: 'Bo', top: 'Cia' } };
  const mine = S.playedGames(d, { a: days(1), c: days(15), d: days(30), e: days(13), f: days(22) }, boards, { first: ['b', 'c', 'd'], stars: { a: [5, 90], c: [90, 90], g: [1, 90] }, liked: {} });
  const some = what => d.games.map(g => g.id).filter(id => S.playedAs(what, mine[id], now)).join('');
  assert.deepStrictEqual(S.PLAYED.map(p => p.key + ' ' + some(p.key)), ['yes abcdef', 'no g', 'first c', 'top5 ace', 'almost ab', 'lost b', 'stars a', 'long cd']);
  const show = n => S.scoreText('points', n), why = (what, id, f) => S.playedWhy(what, mine[id], f || show, now);
  assert.strictEqual(why('almost', 'a'), 'Beat Anna (1,200 points) to be #1');
  assert.strictEqual(why('almost', 'b'), 'Beat Bo (30 points) to get into the top 5');
  assert.strictEqual(why('almost', 'b', () => ''), 'Pass Bo to get into the top 5', 'a score nobody can read here');
  assert.strictEqual(why('lost', 'b'), 'Beat Cia (90 points) to take it back');
  assert.strictEqual(S.playedWhy('lost', { place: 2, top: 'Cia' }, show), 'Cia is #1 now', 'an older mailbox');
  assert.strictEqual(why('stars', 'a'), '5 of 90 ⭐');
  assert.strictEqual(why('long', 'd'), 'Last played 4 weeks ago');
  assert.strictEqual(why('yes', 'a') + why('no', 'g'), '');
});

test('surprise me: a game not played yet, for this screen, and any game when all are played', function () {
  const g = (id, mobile) => ({ id: id, title: id, mobile: mobile || 'yes', url: 'https://kallejandersson.github.io/' + id + '/', categories: [] });
  const d = { games: [g('a'), g('b'), g('c', 'no'), g('d')] };
  const all = o => Array.from(new Set([0, .3, .6, .99].map(r => S.surprise(d, Object.assign({ random: () => r }, o)).id))).sort().join('');
  assert.strictEqual(all({ mine: { a: {} }, not: 'd' }), 'bc');
  assert.strictEqual(all({ mine: { a: {} }, phone: true }), 'bd');
  assert.strictEqual(all({ mine: { a: {}, b: {}, c: {}, d: {} }, phone: true }), 'abd');
  assert.strictEqual(S.surprise({ games: [] }, {}), null);
});

test('without internet only the saved games are left', function () {
  var d = { categories: ['x'], games: [{ id: 'q', url: 'https://kallejandersson.github.io/quilt/' }, { id: 'z', url: 'https://example.com/z/' }] };
  assert.deepStrictEqual(S.onlySaved(d, ['quilt']).games.map(function (g) { return g.id; }), ['q']);
  assert.deepStrictEqual(S.onlySaved(d, []).games, []);
  assert.strictEqual(d.games.length, 2);
});

console.log(passed + ' tests passed');
