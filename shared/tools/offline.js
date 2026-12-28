// Writes shared/offline.json: which files each game needs to work without internet, with a version that changes
// when any of them does. shared/offline.js reads it. The planner-thumbnails workflow runs this after every push to
// main, so a new or changed game needs nothing. By hand: node shared/tools/offline.js
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const SITE = path.resolve(__dirname, '..', '..');

function walk(dir, skip) {
  return fs.readdirSync(path.join(SITE, dir), { withFileTypes: true }).reduce((out, f) => {
    const p = dir + '/' + f.name;
    if (f.isDirectory()) return /^(tests|tools|docs|node_modules)$/.test(f.name) ? out : out.concat(walk(p, skip));
    return /\.(md|txt)$/.test(f.name) || f.name[0] === '.' || f.name === 'game.json' || (skip || []).includes(p) ? out : out.concat(p);
  }, []);
}
function entry(files) {
  files = Array.from(new Set(files)).filter(f => fs.existsSync(path.join(SITE, f))).sort();
  const h = crypto.createHash('sha1');
  let bytes = 0;
  files.forEach(f => { const b = fs.readFileSync(path.join(SITE, f)); bytes += b.length; h.update(f + '\0').update(b); });
  // The page itself is kept under the address players open: "quilt/", not "quilt/index.html".
  return { v: h.digest('hex').slice(0, 10), kb: Math.ceil(bytes / 1024), files: files.map(f => f.replace(/(^|\/)index\.html$/, '$1')) };
}

// Not in the arcade (Kalle, 25 Dec 2026) but still played by link: they keep themselves on the phone like the
// rest, and offline.html leaves them out of its list.
const UNLISTED = ['bokstavsmasken', 'catchjack', 'tiokompisarna'];

function build() {
  const games = {};
  fs.readdirSync(SITE, { withFileTypes: true }).forEach(d => {
    const page = path.join(SITE, d.name, 'index.html');
    if (!d.isDirectory() || /^[._]/.test(d.name) || !fs.existsSync(page)) return;
    const html = fs.readFileSync(page, 'utf8');
    if (/<html[^>]* data-secret/.test(html)) return; // a page that must not show up
    if (!/shared\/mailbox\.js/.test(html)) return; // not a game in the arcade
    if (/peerjs/.test(html)) return; // needs other phones, so it needs internet
    const own = walk(d.name);
    // Files borrowed from another game: <script src="../quilt/js/grandma.js">
    const lent = [];
    own.filter(f => f.endsWith('.html')).forEach(f => {
      const text = fs.readFileSync(path.join(SITE, f), 'utf8');
      for (const m of text.matchAll(/(?:src|href)="\.\.\/(?!shared\/|js\/)([^"?#]+\.(?:js|css|png|jpg|svg|woff2))/g)) lent.push(m[1]);
    });
    const name = ((/<title>([^<]*)<\/title>/i.exec(html) || [])[1] || d.name).split(/ [·–] |: | \(/)[0].trim()
      .replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'");
    games[d.name] = Object.assign({ name }, UNLISTED.includes(d.name) ? { unlisted: true } : {}, entry(own.concat(lent, ['planner/thumbs/' + d.name + '.jpg', 'planner/thumbs/icons/' + d.name + '.png'])));
  });
  const shared = entry(walk('shared', ['shared/offline.json']).concat(walk('js').filter(f => /quickstart/.test(f)),
    ['quilt/js/lines.js', 'quilt/js/grandma.js', 'back.html', 'offline.html', 'trophies.html', 'cabin.html', 'room.html', 'squads.html', 'hill.html', 'duel.html', 'planner/js/push.js', 'planner/icons/vb-32.png', 'planner/icons/vb-180.png', 'planner/icons/vb-192.png']));
  return { shared, games };
}

module.exports = { build };
if (require.main === module) {
  const data = build(), n = Object.keys(data.games).length;
  fs.writeFileSync(path.join(SITE, 'shared', 'offline.json'), JSON.stringify(data) + '\n');
  console.log(n + ' games, ' + Math.round((data.shared.kb + Object.values(data.games).reduce((t, g) => t + g.kb, 0)) / 1024) + ' MB in all');
}
