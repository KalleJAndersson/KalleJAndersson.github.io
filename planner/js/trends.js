// Trends page for signed-in members. The analytics (data/analytics.json), the
// play counts from the games (data/plays.json), the players' scores (data/scores.json) and the game list live in the private repository, so they are only fetched with the
// member's own token; guests get a sign-in prompt and no content.
(function () {
  'use strict';

  var GH = window.PlannerGitHub;
  var S = window.PlannerStore;
  var DEFAULTS = { owner: 'Peasant-s-Bargain', repo: 'vp', path: 'data/planner.json', branch: '' };
  var TABS = ['overview', 'plays', 'players', 'market', 'personas', 'fit', 'mechanics', 'money'];

  function $(id) { return document.getElementById(id); }

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (attrs[k] == null) return;
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  function list(items, cls) {
    return el('ul', { class: cls || null }, (items || []).map(function (x) { return el('li', { text: x }); }));
  }

  function loadConfig() {
    var cfg = {};
    try { cfg = JSON.parse(localStorage.getItem('planner.config') || '{}'); } catch (e) { cfg = {}; }
    if (/^kallejandersson$/i.test(cfg.owner || '') && (cfg.repo || DEFAULTS.repo) === 'vp') cfg.owner = DEFAULTS.owner;
    return {
      owner: cfg.owner || DEFAULTS.owner,
      repo: cfg.repo || DEFAULTS.repo,
      path: cfg.path || DEFAULTS.path,
      branch: cfg.branch || DEFAULTS.branch
    };
  }

  function gate(title, text, showLink) {
    $('gate-title').textContent = title;
    $('gate-text').textContent = text;
    $('gate-link').hidden = !showLink;
  }

  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : null; }

  function fmt(v, unit) {
    var s = v >= 1000 ? v.toLocaleString('en-US') : String(v);
    if (unit === '$B') return '$' + s + 'B';
    if (unit === 'M') return s + 'M';
    if (unit === '%') return s + '%';
    return s;
  }

  function summary(id, points) {
    var box = $(id);
    box.appendChild(el('b', { text: 'In short' }));
    box.appendChild(list(points));
  }

  // ---- Tabs ---------------------------------------------------------------

  function showTab(name) {
    if (TABS.indexOf(name) === -1) name = 'overview';
    TABS.forEach(function (t) {
      $('pane-' + t).hidden = t !== name;
      document.querySelector('[data-tab="' + t + '"]').setAttribute('aria-selected', t === name ? 'true' : 'false');
    });
    window.scrollTo(0, 0);
  }

  // ---- Persona pictures ---------------------------------------------------
  // A small drawn portrait from a few colours and a hair style, so personas
  // get faces without any image files.

  function color(c, fallback) { return /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : fallback; }

  var avatarCount = 0;
  function avatarSvg(av, label) {
    av = av || {};
    var skin = color(av.skin, '#f1c7a5'), hair = color(av.hair, '#5a4030');
    var shirt = color(av.shirt, '#2f6f5e'), bg = color(av.bg, '#ece8e0');
    var clip = 'avclip' + (++avatarCount);
    var cap = '<path d="M37,52 Q36,27 60,27 Q84,27 83,52 Q78,38 60,37 Q42,38 37,52Z" fill="' + hair + '"/>';
    var back = '', front = '';
    switch (av.style) {
      case 'long': back = '<rect x="35" y="40" width="50" height="50" rx="16" fill="' + hair + '"/>'; front = cap; break;
      case 'bob': back = '<rect x="35" y="40" width="50" height="34" rx="14" fill="' + hair + '"/>'; front = cap; break;
      case 'bun': front = '<circle cx="60" cy="25" r="10" fill="' + hair + '"/>' + cap; break;
      case 'curly':
        front = [[40, 46], [44, 36], [52, 30], [60, 28], [68, 30], [76, 36], [80, 46]].map(function (p) {
          return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="9" fill="' + hair + '"/>';
        }).join(''); break;
      case 'cap':
        front = '<path d="M36,47 Q36,24 60,24 Q84,24 84,47Z" fill="' + hair + '"/>' +
          '<rect x="58" y="43" width="34" height="6" rx="3" fill="' + hair + '"/>'; break;
      default: front = cap;
    }
    var face =
      '<circle cx="52" cy="54" r="2.4" fill="#2a2522"/><circle cx="68" cy="54" r="2.4" fill="#2a2522"/>' +
      '<circle cx="47" cy="61" r="3.5" fill="#e88a8a" opacity=".35"/><circle cx="73" cy="61" r="3.5" fill="#e88a8a" opacity=".35"/>' +
      '<path d="M53,63 Q60,69 67,63" stroke="#2a2522" stroke-width="2" fill="none" stroke-linecap="round"/>';
    var beard = av.beard ? '<path d="M39,56 Q41,80 60,82 Q79,80 81,56 Q76,68 60,69 Q44,68 39,56Z" fill="' + hair + '"/>' +
      '<path d="M53,65 Q60,70 67,65" stroke="#2a2522" stroke-width="2" fill="none" stroke-linecap="round"/>' : '';
    var glasses = av.glasses ? '<g stroke="#2a2522" stroke-width="1.8" fill="none"><circle cx="52" cy="54" r="6.5"/><circle cx="68" cy="54" r="6.5"/><path d="M58.5,54 L61.5,54"/></g>' : '';
    return '<svg viewBox="0 0 120 120" role="img" aria-label="' + String(label || '').replace(/[<>&"]/g, '') + '">' +
      '<clipPath id="' + clip + '"><circle cx="60" cy="60" r="60"/></clipPath>' +
      '<circle cx="60" cy="60" r="60" fill="' + bg + '"/><g clip-path="url(#' + clip + ')">' +
      back +
      '<ellipse cx="60" cy="122" rx="40" ry="32" fill="' + shirt + '"/>' +
      '<rect x="54" y="70" width="12" height="16" rx="5" fill="' + skin + '"/>' +
      '<circle cx="38" cy="56" r="4.5" fill="' + skin + '"/><circle cx="82" cy="56" r="4.5" fill="' + skin + '"/>' +
      '<circle cx="60" cy="54" r="22" fill="' + skin + '"/>' +
      face + beard + glasses + front + '</g></svg>';
  }

  function avatar(p) {
    var span = el('span');
    span.innerHTML = avatarSvg(p.avatar, p.name);
    return span.firstChild;
  }

  // ---- Overview -----------------------------------------------------------

  function renderOverview(a) {
    $('intro').textContent = a.intro || '';
    var s = a.summary || {};
    var cards = [
      { tab: 'market', title: '📊 Market 2021–2026', points: s.market, more: 'See charts and trends' },
      { tab: 'personas', title: '🧑 Player personas', points: s.personas, more: 'Meet the ' + (a.personas || []).length + ' players', faces: true },
      { tab: 'fit', title: '🎯 Game fit', points: s.fit, more: 'See the table' },
      { tab: 'mechanics', title: '🧰 Gamification toolbox', points: s.mechanics, more: 'Browse the tools' },
      { tab: 'money', title: '💰 Microtransactions and ads', points: s.monetisation, more: 'See ideas per game' }
    ];
    var root = $('overview-cards');
    cards.forEach(function (c) {
      root.appendChild(el('a', { class: 'card ov-card', href: '#' + c.tab }, [
        el('h3', { text: c.title }),
        c.faces ? el('div', { class: 'ov-faces' }, (a.personas || []).map(avatar)) : null,
        list((c.points || []).slice(0, 3)),
        el('span', { class: 'more', text: c.more + ' →' })
      ]));
    });
    var ul = $('source-list');
    (a.sources || []).forEach(function (src) {
      var url = safeUrl(src.url);
      ul.appendChild(el('li', null, [url ? el('a', { href: url, target: '_blank', rel: 'noopener', text: src.title }) : src.title]));
    });
    if (a.updated) $('updated').textContent = 'Last updated ' + a.updated + '.';
  }

  // ---- Market -------------------------------------------------------------

  function chartCard(c) {
    var max = Math.max.apply(null, c.points.map(function (p) { return p[1]; }));
    var rows = c.points.map(function (p) {
      // Longest bar fills 80% of the row, so every value fits to its right.
      var pct = max ? (p[1] / max) * 80 : 0;
      var label = (c.approx ? '≈' : '') + fmt(p[1], c.unit);
      return el('div', { class: 'bar-row', title: p[0] + ': ' + label }, [
        el('span', { class: 'muted', text: p[0] }),
        el('div', { class: 'bar-track' }, [
          el('div', { class: 'bar', style: 'width:' + pct + '%' }),
          el('span', { class: 'bar-val', text: label, style: 'left:' + pct + '%' })
        ])
      ]);
    });
    return el('div', { class: 'card' }, [
      el('h4', { text: c.title }),
      el('div', { class: 'bars', role: 'img', 'aria-label': c.title + ': ' + c.points.map(function (p) { return p[0] + ' ' + fmt(p[1], c.unit); }).join(', ') }, rows),
      el('p', { class: 'small takeaway', text: c.takeaway }),
      c.approx ? el('p', { class: 'muted small', text: '≈ rounded or estimated from public reports.' }) : null
    ]);
  }

  function renderMarket(a) {
    summary('sum-market', (a.summary || {}).market);
    var tiles = $('tiles');
    (a.stats || []).forEach(function (s) {
      tiles.appendChild(el('div', { class: 'card tile' }, [
        el('div', { class: 'value', text: s.value }),
        el('div', { class: 'label', text: s.label }),
        s.note ? el('div', { class: 'muted small', text: s.note }) : null
      ]));
    });
    var root = $('topics');
    (a.topics || []).forEach(function (t) {
      var charts = (a.charts || []).filter(function (c) { return c.topic === t.id; });
      var notes = (a.trends || []).filter(function (x) { return x.topic === t.id; });
      root.appendChild(el('div', { class: 'topic' }, [
        el('h3', { text: t.emoji + ' ' + t.title }),
        el('div', { class: 'topic-grid' }, notes.map(function (n) {
          return el('div', { class: 'card' }, [el('h4', { text: n.title }), list(n.points, 'points')]);
        }).concat(charts.map(chartCard)))
      ]));
    });
  }

  // ---- Personas and game fit ----------------------------------------------

  // Strong fit = hand-picked. Likely fit = the game's categories score 3 or
  // more with the persona's weights, so games added later are placed too.
  function fitOf(persona, game) {
    if ((persona.picks || []).indexOf(game.id) !== -1) return 2;
    var w = persona.categoryWeights || {};
    var score = (game.categories || []).reduce(function (s, c) { return s + (w[c] || 0); }, 0);
    return score >= 3 ? 1 : 0;
  }

  function gameChip(g, likely) {
    var url = safeUrl(g.url);
    return el(url ? 'a' : 'span', { class: 'gchip' + (likely ? ' likely' : ''), href: url, target: url ? '_blank' : null, rel: url ? 'noopener' : null, text: g.title });
  }

  function renderPersonas(a, games) {
    summary('sum-personas', (a.summary || {}).personas);
    var root = $('persona-list');
    (a.personas || []).forEach(function (p) {
      var strong = games.filter(function (g) { return fitOf(p, g) === 2; });
      var likely = games.filter(function (g) { return fitOf(p, g) === 1; });
      root.appendChild(el('div', { class: 'card persona' }, [
        el('div', { class: 'head' }, [
          avatar(p),
          el('div', null, [
            el('h3', { text: p.name }),
            p.tagline ? el('div', { class: 'quote', text: '“' + p.tagline + '”' }) : null,
            el('div', { class: 'muted small', text: p.example })
          ])
        ]),
        el('div', { class: 'body' }, [
          el('dl', { class: 'facts' }, [
            el('dt', { text: 'Wants' }), el('dd', { text: p.motivation }),
            el('dt', { text: 'Plays' }), el('dd', { text: p.session }),
            el('dt', { text: 'On' }), el('dd', { text: p.platform })
          ]),
          el('div', { class: 'lists' }, [
            el('div', null, [el('b', { text: 'Draws them in' }), list(p.loves, 'yes')]),
            el('div', null, [el('b', { text: 'Drives them away' }), list(p.dislikes, 'no')])
          ]),
          el('b', { class: 'small', text: 'Our games they will like (guesstimate)' }),
          el('div', { class: 'games' }, strong.map(function (g) { return gameChip(g, false); })
            .concat(likely.slice(0, 4).map(function (g) { return gameChip(g, true); })))
        ])
      ]));
    });
  }

  function renderFit(a, games) {
    summary('sum-fit', (a.summary || {}).fit);
    var personas = a.personas || [];
    var table = $('fit-table');
    table.appendChild(el('thead', null, [el('tr', null, [el('th', { text: 'Game' })].concat(
      personas.map(function (p) { return el('th', { title: p.name }, [avatar(p), p.name.replace(/^The /, '')]); }),
      [el('th', { text: 'Reach', title: 'Strong fit counts 2, likely fit 1' })]))]));
    var rows = games.map(function (g) {
      var fits = personas.map(function (p) { return fitOf(p, g); });
      return { g: g, fits: fits, reach: fits.reduce(function (s, f) { return s + f; }, 0) };
    }).sort(function (x, y) { return y.reach - x.reach || x.g.title.localeCompare(y.g.title); });
    table.appendChild(el('tbody', null, rows.map(function (r) {
      return el('tr', null, [el('td', null, [gameChip(r.g, false)])].concat(
        r.fits.map(function (f, i) {
          return el('td', { class: f === 2 ? 'strong' : f === 1 ? 'likely' : null,
            title: r.g.title + ', ' + personas[i].name + ': ' + (f === 2 ? 'strong fit' : f === 1 ? 'likely fit' : 'weak fit'),
            text: f === 2 ? '●' : f === 1 ? '○' : '' });
        }),
        [el('td', { text: String(r.reach) })]));
    })));
  }

  // ---- Mechanics ------------------------------------------------------------

  function renderMechanics(a, games) {
    summary('sum-mechanics', (a.summary || {}).mechanics);
    var gm = a.gameMechanics || {};
    var byTool = $('mech-list'), byGame = $('mech-games');
    // Which games use / could add each tool, from the per-game lists.
    var uses = {}, could = {};
    games.forEach(function (g) {
      var m = gm[g.id];
      if (!m) return;
      (m.uses || []).forEach(function (n) { (uses[n] = uses[n] || []).push(g); });
      (m.ideas || []).forEach(function (i) { (could[i.mechanic] = could[i.mechanic] || []).push(g); });
    });

    (a.mechanicGroups || []).forEach(function (grp) {
      byTool.appendChild(el('div', { class: 'mech-group' }, [
        el('h3', { text: grp.title }),
        el('div', { class: 'mech-grid' }, grp.items.map(function (m) {
          var ours = uses[m.name] || [], next = could[m.name] || [];
          return el('details', { class: 'card mech' }, [
            el('summary', null, [
              el('div', { class: 'name' }, [m.name, ours.length
                ? el('span', { class: 'tag', text: 'In ' + ours.length + ' of our games' })
                : el('span', { class: 'tag gap', text: 'Gap' })]),
              el('div', { class: 'what', text: m.what })
            ]),
            el('div', { class: 'more' }, [
              el('p', null, [el('b', { text: '✅ Why it works: ' }), m.why]),
              el('p', { class: 'risk' }, [el('b', { text: '⚠️ Watch out: ' }), m.risk]),
              el('p', { class: 'muted small', text: 'Seen in: ' + m.examples }),
              ours.length ? el('p', { class: 'small' }, [el('b', { text: 'Used in' })]) : null,
              ours.length ? el('div', { class: 'games' }, ours.map(function (g) { return gameChip(g, false); })) : null,
              next.length ? el('p', { class: 'small' }, [el('b', { text: '💡 Could be added to' })]) : null,
              next.length ? el('div', { class: 'games' }, next.map(function (g) { return gameChip(g, true); })) : null
            ])
          ]);
        }))
      ]));
    });

    var list = games.filter(function (g) { return gm[g.id]; })
      .sort(function (x, y) { return x.title.localeCompare(y.title); });
    var missing = games.filter(function (g) { return !gm[g.id]; });
    byGame.appendChild(el('div', { class: 'game-mech-grid' }, list.map(function (g) {
      var m = gm[g.id];
      return el('div', { class: 'card game-mech' }, [
        el('h4', null, [gameChip(g, false)]),
        el('div', { class: 'small' }, [el('b', { text: 'Uses now' })]),
        el('div', { class: 'games' }, (m.uses || []).length
          ? m.uses.map(function (n) { return el('span', { class: 'mchip', text: n }); })
          : [el('span', { class: 'muted small', text: 'None of the listed tools yet' })]),
        el('div', { class: 'small idea-head' }, [el('b', { text: '💡 Simple tools to add' })]),
        el('ul', { class: 'ideas' }, (m.ideas || []).map(function (i) {
          return el('li', null, [el('b', { text: i.mechanic + ': ' }), i.idea]);
        }))
      ]);
    })));
    if (missing.length) byGame.appendChild(el('p', { class: 'muted small', text: 'Not reviewed yet: ' + missing.map(function (g) { return g.title; }).join(', ') + '.' }));

    var buttons = document.querySelectorAll('.mech-view button');
    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(buttons, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        byTool.hidden = b.dataset.view !== 'tool';
        byGame.hidden = b.dataset.view !== 'game';
      });
    });
  }

  // ---- Money: microtransactions and ads ----------------------------------

  var AD_TAGS = { good: '📺 Ads fit', careful: '🤏 Rewarded ads only', no: '🚫 No ads' };

  function renderMoney(a, games) {
    summary('sum-money', (a.summary || {}).monetisation);
    (a.monetisationModels || []).forEach(function (m) {
      $('money-models').appendChild(el('div', { class: 'card mech-card' }, [
        el('h4', { text: m.name }),
        el('p', { class: 'small', text: m.what }),
        el('p', { class: 'small' }, [el('b', { text: 'Fits: ' }), m.fit]),
        el('p', { class: 'small risk' }, [el('b', { text: '⚠️ ' }), m.risk])
      ]));
    });
    var mon = a.monetisation || {};
    var list = games.filter(function (g) { return mon[g.id]; }).sort(function (x, y) { return x.title.localeCompare(y.title); });
    var cards = list.map(function (g) {
      var m = mon[g.id];
      var card = el('div', { class: 'card game-mech' }, [
        el('h4', null, [gameChip(g, false), ' ', el('span', { class: 'adtag ad-' + m.ads, text: AD_TAGS[m.ads] || m.ads })]),
        el('div', { class: 'small' }, [el('b', { text: '💎 Could sell' })]),
        el('ul', { class: 'ideas' }, m.items.map(function (x) { return el('li', { text: x }); })),
        el('p', { class: 'small' }, [el('b', { text: 'Why players pay: ' }), m.why]),
        el('p', { class: 'small muted' }, [el('b', { text: 'Ads: ' }), m.adIdea])
      ]);
      card.dataset.ads = m.ads;
      return card;
    });
    cards.forEach(function (c) { $('money-games').appendChild(c); });
    var legend = a.adsLegend || {};
    $('ads-legend').textContent = Object.keys(AD_TAGS).map(function (k) { return AD_TAGS[k] + ': ' + (legend[k] || ''); }).join('  ·  ');
    var filter = $('ads-filter');
    var opts = [['', 'All ' + cards.length]].concat(Object.keys(AD_TAGS).map(function (k) {
      return [k, AD_TAGS[k] + ' ' + cards.filter(function (c) { return c.dataset.ads === k; }).length];
    }));
    opts.forEach(function (o, i) {
      var b = el('button', { type: 'button', class: 'btn', 'aria-pressed': i === 0 ? 'true' : 'false', text: o[1] });
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(filter.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        cards.forEach(function (c) { c.hidden = !!o[0] && c.dataset.ads !== o[0]; });
      });
      filter.appendChild(b);
    });
  }

  // ---- Plays: counts sent by the games through the guest mailbox -----------
  // data/plays.json: { games: { <id>: { total: [played, finished, new players], days: { <YYYY-MM-DD>: [p, f, n] } } } }

  function isoDay(ms) { return new Date(ms).toISOString().slice(0, 10); }

  // Sums each game's counts over the last `days` days (UTC), today included.
  function playTotals(plays, days, nowMs) {
    var from = isoDay(nowMs - (days - 1) * 864e5), out = {};
    Object.keys((plays && plays.games) || {}).forEach(function (id) {
      var t = [0, 0, 0], d = plays.games[id].days || {};
      Object.keys(d).forEach(function (k) { if (k >= from) for (var i = 0; i < 3; i++) t[i] += d[k][i] || 0; });
      out[id] = t;
    });
    return out;
  }

  function renderPlays(plays, games) {
    var now = Date.now();
    var root = $('plays-body');
    if (!plays || !plays.games || !Object.keys(plays.games).length) {
      root.appendChild(el('p', { class: 'card muted', text: 'No plays counted yet. The games send a ping when someone starts playing and when a round ends; counts show here a few seconds later.' }));
      return;
    }
    var week = playTotals(plays, 7, now), month = playTotals(plays, 30, now);
    var sum = function (o, i) { return Object.keys(o).reduce(function (s, k) { return s + o[k][i]; }, 0); };
    var tiles = $('plays-tiles');
    [[sum(week, 0), 'Plays, last 7 days'], [sum(month, 0), 'Plays, last 30 days'],
      [sum(month, 1), 'Rounds finished, 30 days'], [sum(month, 2), 'New players, 30 days']].forEach(function (t) {
      tiles.appendChild(el('div', { class: 'card tile' }, [
        el('div', { class: 'value', text: t[0].toLocaleString('en-US') }),
        el('div', { class: 'label', text: t[1] })
      ]));
    });

    var points = [];
    for (var i = 13; i >= 0; i--) {
      var day = isoDay(now - i * 864e5), n = 0;
      Object.keys(plays.games).forEach(function (id) { var r = (plays.games[id].days || {})[day]; n += r ? r[0] : 0; });
      points.push([day.slice(5), n]);
    }
    root.appendChild(chartCard({ title: 'Plays per day, all games (last 14 days)', points: points, takeaway: 'Days are in UTC. A visitor counts once per game every 10 minutes.' }));

    var byId = {};
    games.forEach(function (g) { byId[g.id] = g; });
    var ids = Object.keys(plays.games).filter(function (id) { return byId[id]; }).sort(function (a, b) {
      return month[b][0] - month[a][0] || plays.games[b].total[0] - plays.games[a].total[0] || byId[a].title.localeCompare(byId[b].title);
    });
    var pct = function (f, p) { return p ? Math.round(Math.min(1, f / p) * 100) + '%' : '–'; };
    var table = el('table', { class: 'fit plays' }, [
      el('thead', null, [el('tr', null, ['Game', '7 days', '30 days', 'All time', 'Finished', 'New players'].map(function (h, i) {
        return el('th', { text: h, title: i === 4 ? 'Rounds finished per play (all time)' : i === 5 ? 'First play on a device (all time)' : null });
      }))]),
      el('tbody', null, ids.map(function (id) {
        var t = plays.games[id].total || [0, 0, 0];
        return el('tr', null, [
          el('td', null, [gameChip(byId[id], false)]),
          el('td', { text: String(week[id][0]) }),
          el('td', { text: String(month[id][0]) }),
          el('td', { text: String(t[0]) }),
          el('td', { text: pct(t[1], t[0]) }),
          el('td', { text: String(t[2]) })
        ]);
      }))
    ]);
    root.appendChild(el('h3', { class: 'sub', text: 'Per game' }));
    root.appendChild(el('div', { class: 'table-wrap' }, [table]));
    var none = games.filter(function (g) { return !plays.games[g.id]; });
    if (none.length) root.appendChild(el('p', { class: 'muted small', text: 'No plays yet: ' + none.map(function (g) { return g.title; }).join(', ') + '.' }));
    if (plays.updated) root.appendChild(el('p', { class: 'muted small', text: 'Last play counted ' + plays.updated.replace('T', ' ').slice(0, 16) + ' UTC.' }));
  }

  // ---- Players: everyone on the world boards, ranked as in the Hall of Fame ---
  // scores: data/scores.json, null when it could not be read.

  function renderPlayers(scores, games) {
    var root = $('players-body');
    var players = S.playerStats(scores, games.map(function (g) { return g.id; }));
    if (!players.length) {
      root.appendChild(el('p', { class: 'card muted', text: scores ? 'No players on a world board yet.' : 'Could not load the players. Reload the page to try again.' }));
      return;
    }
    var from = new Date(Date.now() - 7 * 864e5).toISOString();
    var real = players.filter(function (p) { return !p.seeded; });
    [[real.length, 'Players'], [real.filter(function (p) { return p.lastBest >= from; }).length, 'With a new best score, last 7 days']].forEach(function (t) {
      $('players-tiles').appendChild(el('div', { class: 'card tile' }, [
        el('div', { class: 'value', text: t[0].toLocaleString('en-US') }),
        el('div', { class: 'label', text: t[1] })
      ]));
    });
    var heads = [['Player'], ['Points', 'The same points as in the Hall of Fame'], ['Games', 'Games with a score on the world board'],
      ['Wins', 'Games where the player is number one'], ['Top 3', 'Games where the player is first, second or third'],
      ['Challenges', 'Points from finished daily challenges, included in Points'], ['Badges', 'Points from badges, medals, creatures and weekly cups, included in Points'], ['Latest best score', 'When the player last set a new best score']];
    root.appendChild(el('div', { class: 'table-wrap' }, [el('table', { class: 'fit players' }, [
      el('thead', null, [el('tr', null, heads.map(function (h) { return el('th', { text: h[0], title: h[1] }); }))]),
      el('tbody', null, players.map(function (p) {
        return el('tr', null, [
          el('td', null, [el('span', { class: 'muted', text: '#' + p.place + ' ' }), el('b', { text: S.playerName(p.name) || 'No name' }),
            p.seeded ? el('span', { class: 'muted small', text: ' (made up)' }) : null]),
          el('td', null, [el('b', { text: String(p.points) })]),
          el('td', { text: String(p.games) }),
          el('td', { text: String(p.wins) }),
          el('td', { text: String(p.podiums) }),
          el('td', { text: String(p.challenges) }),
          el('td', { text: String(p.awards) }),
          el('td', { text: p.lastBest && !p.seeded ? S.swedishDay(new Date(p.lastBest)) : '–' })
        ]);
      }))
    ])]));
  }

  // ---- Start ----------------------------------------------------------------

  function start() {
    var token = localStorage.getItem('planner.token');
    if (!token) {
      gate('Members only', 'The trends page is for signed-in planner members. Sign in on the planner with your GitHub token, then come back.', true);
      return;
    }
    var cfg = loadConfig();
    var dir = cfg.path.indexOf('/') === -1 ? '' : cfg.path.replace(/\/[^/]*$/, '/');
    var opts = { token: token, owner: cfg.owner, repo: cfg.repo, branch: cfg.branch };
    var planner = new GH.GitHubFile(Object.assign({ path: cfg.path }, opts));
    var analytics = new GH.GitHubFile(Object.assign({ path: dir + 'analytics.json' }, opts));
    // Play counts are optional: the page still works before the first game has sent any.
    var plays = new GH.GitHubFile(Object.assign({ path: dir + 'plays.json' }, opts));
    var playsLoad = plays.load().catch(function () { return { data: null }; });
    var scoresLoad = new GH.GitHubFile(Object.assign({ path: dir + 'scores.json' }, opts)).load().catch(function () { return { data: null }; });
    Promise.all([analytics.load(), planner.load(), playsLoad, scoresLoad]).then(function (res) {
      var a = res[0].data;
      if (!a) { gate('No trends yet', 'There is no analytics.json next to the planner data in ' + cfg.owner + '/' + cfg.repo + '.', false); return; }
      var games = ((res[1].data && res[1].data.games) || []).filter(function (g) { return g && g.id && g.title; });
      renderOverview(a);
      renderMarket(a);
      renderPersonas(a, games);
      renderFit(a, games);
      renderMechanics(a, games);
      renderMoney(a, games);
      renderPlays(res[2].data, games);
      renderPlayers(res[3].data, games);
      $('gate').hidden = true;
      $('content').hidden = false;
      window.addEventListener('hashchange', function () { showTab(location.hash.slice(1)); });
      showTab(location.hash.slice(1));
    }, function (err) {
      if (err.status === 401 || err.status === 403 || err.status === 404) {
        gate('Members only', 'Your saved token can\'t read ' + cfg.owner + '/' + cfg.repo + '. Sign in again on the planner.', true);
      } else {
        gate('Could not load', err.message || 'GitHub did not answer. Try again in a minute.', false);
      }
    });
  }

  start();
})();
