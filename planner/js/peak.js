// "Hold the hill" (Herre på täppan, Kalle, 28 Dec 2026): in a game with a hill one player holds it until someone beats their
// score, and the longer they hold it, the more points it gives. The mailbox counts (worker/peak.js, where the rules are); this draws the
// part of the arcade page, #peak in index.html, and explains it. Not King of the Hill, the knockout match in "Play with friends".
// A game gets a hill with the shelf "peak" in its game.json and Mailbox.peak(score) when a round is over.
//
// js/app.js starts it with what it needs from the page and calls draw(list): `peaks` from GET /ranking.
window.HoldTheHill = function (app) {
  'use strict';
  var el = app.el, DAY = 864e5, HOUR = 36e5;
  // Where the holder stands after 0, 1, ... 7 days: up a winding path, in a drawing of 360 x 230.
  var PATH = [[34, 206], [92, 192], [150, 182], [222, 174], [258, 144], [206, 112], [146, 98], [180, 50]];

  function hill(steps, days, held) {
    var road = 'M' + PATH[0].join(' ') + ' L' + PATH.slice(1).map(function (p) { return p.join(' '); }).join(' L');
    var gone = 'M' + PATH.slice(0, days + 1).map(function (p) { return p.join(' '); }).join(' L');
    return '<svg viewBox="0 0 360 230" aria-hidden="true">' +
      '<path fill="#bfe8ff" d="M0 0h360v230H0z"/><circle cx="318" cy="40" r="20" fill="#ffd95a"/>' +
      '<g fill="#fff"><ellipse cx="62" cy="48" rx="30" ry="11"/><ellipse cx="82" cy="40" rx="19" ry="11"/><ellipse cx="286" cy="88" rx="24" ry="8"/></g>' +
      '<path fill="#a5d98a" d="M0 190Q60 140 130 170T300 150 360 172V230H0z"/>' +
      '<path fill="#5fb457" d="M0 230V214Q70 196 104 130 134 66 184 60 238 62 266 124 292 188 360 208V230z"/>' +
      '<path fill="#7cc96b" d="M104 130Q134 66 184 60 238 62 266 124 236 92 184 86 136 92 104 130z"/>' +
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="#f3e2b3" stroke-width="13" d="' + road + '"/>' +
      (days ? '<path stroke="#ffb21a" stroke-width="7" d="' + gone + '"/>' : '') + '</g>' +
      '<path d="M206 62V14" stroke="#5a3a1c" stroke-width="4" stroke-linecap="round"/><path d="M208 15l34 10-34 11z" fill="' + (held ? '#e8318a' : '#fff') + '" stroke="#2a2470" stroke-width="1.500"/>' +
      steps.map(function (n, i) {
        var p = PATH[i + 1], on = i < days, last = i === steps.length - 1, r = last ? 16 : 12;
        return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="' + (on ? '#ffb21a' : last ? '#fff36b' : '#fff') + '" stroke="#2a2470" stroke-width="2"/>' +
          '<text x="' + p[0] + '" y="' + (p[1] + (last ? 6 : 5)) + '" text-anchor="middle" font-family="Verdana,Tahoma,sans-serif" font-weight="bold" font-size="' + (last ? 17 : 14) + '" fill="#2a2470">' + n + '</text>';
      }).join('') + '</svg>';
  }
  // "5 h", "40 min"
  function wait(ms) { return ms >= HOUR ? Math.round(ms / HOUR) + ' h' : Math.max(1, Math.ceil(ms / 6e4)) + ' min'; }
  function pts(n) { return app.plural(n, 'point', 'points'); }

  function card(p, g, id) {
    var held = !!p.name, name = held ? app.playerName(p.name) : '', top = p.steps[p.steps.length - 1], full = p.steps.length;
    // Between two answers from the mailbox the clock goes on here.
    var gone = held ? Math.max(0, Date.now() - Date.parse(p.at)) : 0, days = held ? Math.min(full - 1, Math.floor(gone / DAY)) : 0;
    var got = days ? p.steps[days - 1] : 0, next = p.steps[days] - got, left = wait(DAY - gone % DAY), was = p.was;
    var picture = el('div', { class: 'peak-pic', role: 'img', 'aria-label': held ? name + ' has held the hill for ' + app.plural(days, 'day', 'days') : 'An empty hill' });
    picture.innerHTML = hill(p.steps, days, held); // our own drawing, with nothing but numbers in it
    if (held) {
      var at = PATH[days];
      picture.appendChild(el('span', { class: 'peak-who', style: 'left:' + at[0] / 3.6 + '%;top:' + at[1] / 2.3 + '%' }, [app.petEl(p.pic) || el('i', { text: name.replace(/^The /, '').charAt(0) || '?' })]));
    }
    var news = !was ? '' : was.mine && !p.mine ? (was.full ? 'You held it to the end and got ' + pts(was.points) + '!' : name + ' took it from you!' + (was.points ? ' You keep your ' + pts(was.points) + '.' : ''))
      : !held && was.full ? app.playerName(was.name) + ' held it for ' + full + ' days and got ' + pts(was.points) + '.' : '';
    return el('div', { class: 'peak-card' + (p.mine ? ' mine' : '') }, [
      picture,
      el('div', { class: 'peak-side' }, [
        el('h2', { id: id, text: '⛰️ Hold the hill' }),
        news ? el('p', { class: 'peak-news', text: news }) : null,
        el('div', { class: 'peak-now' }, [
          el('a', { class: 'peak-game', href: app.safeUrl(g.url), target: '_blank', rel: 'noopener', tabindex: '-1', 'aria-hidden': 'true' }, [app.pic(g, {})]),
          el('div', {}, [
            el('p', { class: 'peak-king' }, p.mine ? [el('b', { text: 'You hold the hill' }), ' in ' + g.title + '!'] : held ? [el('b', { text: name }), ' holds the hill in ' + g.title] : [el('b', { text: 'Nobody holds the hill' }), ' in ' + g.title]),
            el('p', { class: 'peak-score' }, held ? [p.mine ? 'Your score: ' : 'Score to beat: ', el('b', { text: p.score.toLocaleString('en') })] : ['Finish a round and it is yours!']),
            held ? el('p', { class: 'peak-worth', text: (got ? pts(got) + ' so far. ' : '') + '+' + next + ' in ' + left }) : null
          ])
        ]),
        el('ul', { class: 'peak-how' }, [
          ['👑', 'Beat the score and the hill is yours, until someone beats you.'],
          ['⏳', 'The longer you hold it, the more it is worth: ' + pts(p.steps[0]) + ' after one day, ' + top + ' after ' + full + ' days.'],
          ['🚩', 'You keep the points you got. After ' + full + ' days the hill is empty again, for anyone to take.']
        ].map(function (l) { return el('li', {}, [el('span', { 'aria-hidden': 'true', text: l[0] }), el('span', { text: l[1] })]); })),
        el('a', { class: 'btn primary play peak-play', href: app.safeUrl(g.url), target: '_blank', rel: 'noopener', 'aria-label': (p.mine ? 'Raise your score in ' : 'Take the hill in ') + g.title }, [app.playIc(), p.mine ? 'Raise your score' : 'Take the hill'])
      ])
    ]);
  }

  // list: null with an older mailbox, or without internet. Then nothing shows.
  function draw(list, d) {
    var root = app.root, rows = (Array.isArray(list) ? list : []).map(function (p) { return { p: p, g: app.findGame(d, p.id) }; })
      .filter(function (x) { return x.g && app.safeUrl(x.g.url) && Array.isArray(x.p.steps) && x.p.steps.length === PATH.length - 1; });
    root.hidden = !rows.length || !app.ready();
    if (root.hidden) return;
    var key = JSON.stringify([rows.map(function (x) { return x.p; }), Math.floor(Date.now() / 6e4)]); // the waiting time goes on
    if (root.getAttribute('data-key') === key) return;
    root.setAttribute('data-key', key);
    var focus = root.contains(document.activeElement);
    root.textContent = '';
    rows.forEach(function (x, i) { root.appendChild(card(x.p, x.g, i ? null : 'peak-title')); });
    if (focus) { var b = root.querySelector('.peak-play'); if (b) b.focus(); }
  }
  return { draw: draw };
};
