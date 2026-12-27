// Trends page for signed-in members. The analytics (data/analytics.json), the
// play counts from the games (data/plays.json), the players' scores (data/scores.json),
// the wishes for the future (data/wishes.json), what counts as a normal score (data/limits.json) and the game list live in the private repository, so they are only fetched with the
// member's own token; guests get a sign-in prompt and no content.
(function () {
  'use strict';

  var GH = window.PlannerGitHub;
  var S = window.PlannerStore;
  var DEFAULTS = { owner: 'Peasant-s-Bargain', repo: 'vp', path: 'data/planner.json', branch: '' };
  var TABS = ['overview', 'plays', 'players', 'check', 'market', 'personas', 'fit', 'mechanics', 'money', 'wishes'];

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
  var QUIT_FROM = 5; // plays before a game can be in the "most often quit" chart
  // data/plays.json, described in worker/guest-mailbox.js: { games: { <id>: { total: [played, finished, new players], days: { <YYYY-MM-DD>: [p, f, n] } } } }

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

  // Mobile or desktop, time played and quitting have been counted since 26 Dec 2026, by games that say which device they are on.
  function total(pair) { return pair ? (pair[0] || 0) + (pair[1] || 0) : 0; }
  function addPairs(list) { return list.reduce(function (t, p) { return p ? [t[0] + (p[0] || 0), t[1] + (p[1] || 0)] : t; }, [0, 0]); }
  // [70, 30]: how many percent on mobile and on desktop. By time played; by plays when no time has come in. null: nothing counted.
  function deviceShare(secs, dev) {
    var by = total(secs) ? secs : dev, all = total(by);
    if (!all) return null;
    var m = Math.round(by[0] / all * 100);
    return [m, 100 - m];
  }
  // How many percent of the plays had no finished round. null: nothing counted, or a game that never tells of a finished round.
  function quitShare(g) {
    var n = total(g.dev);
    if (!n || !(g.total && g.total[1])) return null;
    return Math.round((1 - Math.min(1, (g.done || 0) / n)) * 100);
  }
  function duration(secs) {
    if (!secs) return '–';
    if (secs < 60) return Math.round(secs) + ' s';
    var m = Math.round(secs / 60);
    return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  }
  function tile(value, label) {
    return el('div', { class: 'card tile' }, [el('div', { class: 'value', text: value }), el('div', { class: 'label', text: label })]);
  }
  function deviceCell(o) {
    var s = o && deviceShare(o.secs, o.dev), secs = (o && o.secs) || [0, 0], dev = (o && o.dev) || [0, 0];
    if (!s) return el('td', { text: '–' });
    return el('td', { class: 'dev', title: 'Mobile: ' + duration(secs[0]) + ', ' + dev[0] + ' plays. Desktop: ' + duration(secs[1]) + ', ' + dev[1] + ' plays.' }, [
      el('span', { text: s[0] + '/' + s[1] }),
      el('span', { class: 'dev-bar', 'aria-hidden': 'true' }, s.map(function (n, i) {
        return n ? el('i', { class: i ? 'desk' : 'mob', style: 'flex:' + n }) : null;
      }))
    ]);
  }
  function legend() {
    return el('p', { class: 'dev-legend small' }, [el('i', { class: 'mob' }), 'Mobile (phones and tablets)', el('i', { class: 'desk' }), 'Desktop']);
  }
  // 24 columns, one per hour of the day in Sweden.
  function hoursCard(hours) {
    var rows = [], h, max = 0, best = 0;
    for (h = 0; h < 24; h++) { rows.push(hours[h] || [0, 0]); if (total(rows[h]) > max) { max = total(rows[h]); best = h; } }
    var clock = function (n) { return (n < 10 ? '0' : '') + n % 24 + ':00'; };
    return el('div', { class: 'card' }, [
      el('h4', { text: 'Time of day (plays per hour, Swedish time)' }),
      legend(),
      el('div', { class: 'hours' }, rows.map(function (r, n) {
        var text = clock(n) + '–' + clock((n + 1) % 24) + ': ' + total(r) + ' plays (' + r[0] + ' mobile, ' + r[1] + ' desktop)';
        return el('div', { class: 'hour', title: text, role: 'img', 'aria-label': text }, [
          el('div', { class: 'hour-col' }, [
            r[1] ? el('i', { class: 'desk', style: 'height:' + r[1] / max * 100 + '%' }) : null,
            r[0] ? el('i', { class: 'mob', style: 'height:' + r[0] / max * 100 + '%' }) : null
          ]),
          el('span', { class: 'muted', text: n % 6 ? '' : (n < 10 ? '0' : '') + n })
        ]);
      })),
      el('p', { class: 'small takeaway', text: 'Busiest hour: ' + clock(best) + ' to ' + clock((best + 1) % 24) + ', with ' + max + ' plays.' })
    ]);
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
      tiles.appendChild(tile(t[0].toLocaleString('en-US'), t[1]));
    });
    var all = Object.keys(plays.games).map(function (id) { return plays.games[id]; });
    var secs = addPairs(all.map(function (g) { return g.secs; })), dev = addPairs(all.map(function (g) { return g.dev; }));
    var share = deviceShare(secs, dev);
    if (share) {
      tiles.appendChild(tile(share[0] + '/' + share[1], '% mobile / desktop'));
      tiles.appendChild(tile(duration(total(dev) ? total(secs) / total(dev) : 0), 'Average time per play'));
    } else root.appendChild(el('p', { class: 'card muted', text: 'Mobile and desktop, time played, quitting and time of day are not counted yet. They start when the new mailbox code is in place.' }));

    var points = [];
    for (var i = 13; i >= 0; i--) {
      var day = isoDay(now - i * 864e5), n = 0;
      Object.keys(plays.games).forEach(function (id) { var r = (plays.games[id].days || {})[day]; n += r ? r[0] : 0; });
      points.push([day.slice(5), n]);
    }
    var charts = el('div', { class: 'topic-grid' }, [chartCard({ title: 'Plays per day, all games (last 14 days)', points: points, takeaway: 'Days are in UTC. A visitor counts once per game every 10 minutes.' })]);
    root.appendChild(charts);
    if (plays.hours) charts.appendChild(hoursCard(plays.hours));

    var byId = {};
    games.forEach(function (g) { byId[g.id] = g; });
    var quit = Object.keys(plays.games).filter(function (id) { return byId[id] && total(plays.games[id].dev) >= QUIT_FROM && quitShare(plays.games[id]) > 0; })
      .map(function (id) { return [byId[id].title, quitShare(plays.games[id])]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10);
    if (quit.length) {
      var card = chartCard({ title: 'Most often quit before a round is finished', unit: '%', points: quit, takeaway: 'Share of plays without a finished round, for games with at least ' + QUIT_FROM + ' plays.' });
      card.classList.add('named-bars');
      charts.appendChild(card);
    }
    var ids = Object.keys(plays.games).filter(function (id) { return byId[id]; }).sort(function (a, b) {
      return month[b][0] - month[a][0] || plays.games[b].total[0] - plays.games[a].total[0] || byId[a].title.localeCompare(byId[b].title);
    });
    var table = el('table', { class: 'fit plays' }, [
      el('thead', null, [el('tr', null, [['Game'], ['Mobile/desktop', 'Percent of the time played on phones and tablets, and on computers'], ['7 days', 'Plays'], ['30 days', 'Plays'], ['All time', 'Plays'],
        ['Time per play', 'Average time played'], ['Quit', 'Plays without a finished round. – for games that never tell of a finished round'],
        ['Rounds per play', 'Rounds finished per play (all time)'], ['New players', 'First play on a device (all time)']].map(function (h) {
        return el('th', { text: h[0], title: h[1] });
      }))]),
      el('tbody', null, ids.map(function (id) {
        var g = plays.games[id], t = g.total || [0, 0, 0], q = quitShare(g);
        return el('tr', null, [
          el('td', null, [gameChip(byId[id], false)]),
          deviceCell(g),
          el('td', { text: String(week[id][0]) }),
          el('td', { text: String(month[id][0]) }),
          el('td', { text: String(t[0]) }),
          el('td', { text: duration(total(g.dev) ? total(g.secs) / total(g.dev) : 0) }),
          el('td', { text: q === null ? '–' : q + '%' }),
          el('td', { text: t[0] ? (t[1] / t[0]).toFixed(1) : '–' }),
          el('td', { text: String(t[2]) })
        ]);
      }))
    ]);
    root.appendChild(el('h3', { class: 'sub', text: 'Per game' }));
    if (share) root.appendChild(legend());
    root.appendChild(el('div', { class: 'table-wrap' }, [table]));
    var none = games.filter(function (g) { return !plays.games[g.id]; });
    if (none.length) root.appendChild(el('p', { class: 'muted small', text: 'No plays yet: ' + none.map(function (g) { return g.title; }).join(', ') + '.' }));
    if (plays.updated) root.appendChild(el('p', { class: 'muted small', text: 'Last play counted ' + plays.updated.replace('T', ' ').slice(0, 16) + ' UTC.' }));
  }

  // ---- Players: everyone on the world boards, ranked as in the Hall of Fame ---
  // scores: data/scores.json, null when it could not be read. plays.players has what each player's games counted, by S.playerKey.

  function renderPlayers(scores, games, plays) {
    var root = $('players-body');
    var players = S.playerStats(scores, games.map(function (g) { return g.id; }));
    if (!players.length) {
      root.appendChild(el('p', { class: 'card muted', text: scores ? 'No players on a world board yet.' : 'Could not load the players. Reload the page to try again.' }));
      return;
    }
    var from = new Date(Date.now() - 7 * 864e5).toISOString();
    var real = players.filter(function (p) { return !p.seeded; });
    var counted = (plays && plays.players) || {}, keys = Object.keys(counted);
    // Each player's oldest best score: the game may not know that they played before, such as in another browser.
    var first = {};
    Object.keys((scores && scores.games) || {}).forEach(function (id) {
      (scores.games[id].best || []).forEach(function (e) {
        var k = S.playerKey(e.c), day = e.at ? S.swedishDay(new Date(e.at)) : '';
        if (day && (!first[k] || day < first[k])) first[k] = day;
      });
    });
    var came = keys.filter(function (k) { return cameBack(counted[k], first[k]); }).length;
    [[real.length, 'Players'], [real.filter(function (p) { return p.lastBest >= from; }).length, 'With a new best score, last 7 days']].forEach(function (t) {
      $('players-tiles').appendChild(tile(t[0].toLocaleString('en-US'), t[1]));
    });
    if (keys.length) {
      $('players-tiles').appendChild(tile(Math.round(came / keys.length * 100) + '%', 'Came back another day (' + came + ' of ' + keys.length + ')'));
      var time = keys.reduce(function (n, k) { return n + total(counted[k].secs); }, 0), days = keys.reduce(function (n, k) { return n + counted[k].days; }, 0);
      $('players-tiles').appendChild(tile(duration(days ? time / days : 0), 'Average time per player and day'));
    }
    if (plays && plays.visits) root.appendChild(visitsCard(plays.visits));
    var heads = [['Player'], ['Mobile/desktop', 'Percent of the time played on phones and tablets, and on computers'], ['Time played', 'Since 26 Dec 2026'],
      ['Days', 'Different days played, since 26 Dec 2026'], ['Last played'], ['Points', 'The same points as in the Hall of Fame'], ['Games', 'Games with a score on the world board'],
      ['Wins', 'Games where the player is number one'], ['Top 3', 'Games where the player is first, second or third'],
      ['Challenges', 'Points from finished daily challenges, included in Points'], ['Badges', 'Points from badges, medals, creatures, weekly cups, King of the Hill and squad battles, included in Points'], ['Latest best score', 'When the player last set a new best score']];
    var ranked = {};
    players.forEach(function (p) { ranked[p.key] = 1; });
    var others = keys.filter(function (k) { return !ranked[k]; }).map(function (k) { return counted[k]; });
    if (keys.length) root.appendChild(legend());
    root.appendChild(el('div', { class: 'table-wrap' }, [el('table', { class: 'fit players' }, [
      el('thead', null, [el('tr', null, heads.map(function (h) { return el('th', { text: h[0], title: h[1] }); }))]),
      el('tbody', null, players.map(function (p) {
        return el('tr', null, [
          el('td', null, [el('span', { class: 'muted', text: '#' + p.place + ' ' }), el('b', { text: S.playerName(p.name) || 'No name' }),
            p.seeded ? el('span', { class: 'muted small', text: ' (made up)' }) : null])
        ].concat(playedCells(counted[p.key]), [
          el('td', null, [el('b', { text: String(p.points) })]),
          el('td', { text: String(p.games) }),
          el('td', { text: String(p.wins) }),
          el('td', { text: String(p.podiums) }),
          el('td', { text: String(p.challenges) }),
          el('td', { text: String(p.awards) }),
          el('td', { text: p.lastBest && !p.seeded ? S.swedishDay(new Date(p.lastBest)) : '–' })
        ]));
      }).concat(others.length ? [el('tr', null, [el('td', { class: 'muted', text: others.length + (others.length === 1 ? ' player' : ' players') + ' without a score' })]
        .concat(playedCells(sumPlayers(others)), heads.slice(5).map(function () { return el('td', { text: '–' }); })))] : []))
    ])]));
  }

  function cameBack(c, firstScore) { return !!c.old || c.days > 1 || (!!firstScore && firstScore < c.since); }
  function playedCells(c) {
    return [deviceCell(c), el('td', { text: duration(c && total(c.secs)) }), el('td', { text: c && c.days ? String(c.days) : '–' }), el('td', { text: (c && c.last) || '–' })];
  }
  function sumPlayers(list) {
    return {
      secs: addPairs(list.map(function (c) { return c.secs; })), dev: addPairs(list.map(function (c) { return c.dev; })),
      days: list.reduce(function (n, c) { return n + c.days; }, 0), last: list.map(function (c) { return c.last; }).sort().pop()
    };
  }
  // visits: { day: [players, of them back from an earlier day] }
  function visitsCard(visits) {
    var points = [], back = 0, all = 0, today = S.swedishDay(new Date());
    for (var i = 13; i >= 0; i--) {
      var day = S.addDays(today, -i), v = visits[day] || [0, 0];
      points.push([day.slice(5), v[0]]);
      all += v[0]; back += v[1];
    }
    return chartCard({ title: 'Players per day (last 14 days)', points: points, takeaway: all ? Math.round(back / all * 100) + '% of them had played on an earlier day.' : 'Nobody in these days.' });
  }

  // ---- Score check ------------------------------------------------------------
  // Scores the mailbox held back (scores.held), for a member to say yes or no to. ctx: { scores, limits, games, plays, file }.

  function renderCheck(ctx) {
    var root = $('check-list'), held = S.heldScores(ctx.scores), titles = {}, tab = document.querySelector('[data-tab="check"]');
    ctx.games.forEach(function (g) { titles[g.id] = g.title; });
    root.textContent = '';
    tab.textContent = '✋ Score check' + (held.waiting.length ? ' (' + held.waiting.length + ')' : '');
    if (!ctx.scores) { root.appendChild(el('p', { class: 'muted', text: 'Could not load the scores. Reload the page to try again.' })); return; }
    if (!held.waiting.length) root.appendChild(el('p', { class: 'muted', text: 'Nothing is waiting.' }));
    var not = held.waiting.filter(S.impossible);
    held.waiting.forEach(function (h) { if (not.indexOf(h) < 0) root.appendChild(heldCard(h, ctx, titles, false)); });
    if (not.length) {
      var all = el('button', { class: 'btn', type: 'button', text: 'No to all of these' });
      all.addEventListener('click', function () {
        all.disabled = true;
        saveCheck(ctx, 'Score check: no to ' + not.length + ' that can not be real', function (d) {
          return S.refuseHeld(d, not.map(function (h) { return h.key; }), '', new Date().toISOString());
        }, function () { all.disabled = false; });
      });
      root.appendChild(el('details', null, [el('summary', { text: 'Not possible in the game (' + not.length + ')' }), el('div', { class: 'held-buttons' }, [all]),
        el('div', { class: 'wishes' }, not.map(function (h) { return heldCard(h, ctx, titles, false); }))]));
    }
    if (held.turnedDown.length) root.appendChild(el('details', null, [el('summary', { text: 'Said no to (' + held.turnedDown.length + ')' }),
      el('div', { class: 'wishes' }, held.turnedDown.map(function (h) { return heldCard(h, ctx, titles, true); }))]));
  }
  function saveCheck(ctx, message, apply, failed) {
    $('check-error').hidden = true;
    ctx.file.commitOp({ message: message, apply: apply }, function (d) { return d; }).then(function (res) { ctx.scores = res.data; renderCheck(ctx); }, function (err) {
      failed();
      $('check-error').textContent = 'Not saved: ' + (err.message || 'GitHub did not answer.');
      $('check-error').hidden = false;
    });
  }
  function heldCard(h, ctx, titles, down) {
    var limit = (ctx.limits || {})[h.game], board = ((ctx.scores.games || {})[h.game] || {}).best || [];
    var best = board.filter(function (e) { return !e.hidden && !/^seed/.test(e.c); }).reduce(function (m, e) { return Math.max(m, e.s); }, 0);
    var p = ((ctx.plays && ctx.plays.players) || {})[S.playerKey(h.c)], yes = el('button', { class: 'btn primary', type: 'button', text: h.parts.every(function (x) { return x.on === 'hill'; }) ? 'Yes, give the points' : 'Yes, put it on the board' }), no = down ? null : el('button', { class: 'btn', type: 'button', text: h.parts.every(function (x) { return x.on === 'hill'; }) ? 'No points' : 'No, keep it off' });
    var answer = function (ok) {
      yes.disabled = true; if (no) no.disabled = true;
      saveCheck(ctx, 'Score check: ' + (ok ? 'yes' : 'no') + ' to ' + h.n + (h.game ? ' in ' + h.game : ''),
        function (d) { return S.decideHeld(d, h.key, ok, h.at, '', new Date().toISOString()); },
        function () { yes.disabled = false; if (no) no.disabled = false; });
    };
    yes.addEventListener('click', function () { answer(true); });
    if (no) no.addEventListener('click', function () { answer(false); });
    return el('article', { class: 'card wish held' }, [
      el('h3', { text: (S.playerName(h.n) || 'No name') + (h.game ? ' · ' + (titles[h.game] || h.game) : '') })
    ].concat(h.parts.map(function (part) {
      var w = S.heldWords(part, limit, best);
      return el('p', null, [w.where + ': ', el('b', { text: w.score }), '. ' + (part.hard ? 'Not possible. ' : '') + w.why]);
    }), [
      el('p', { class: 'muted small', text: h.at.replace('T', ' ').slice(0, 16) + ' UTC · ' + (p ? 'Has played ' + duration(total(p.secs)) + ' in all games, on ' + p.days + (p.days === 1 ? ' day' : ' days') : 'No time played has been counted') }),
      el('div', { class: 'held-buttons' }, [yes, no])
    ]));
  }

  // ---- Wishes ---------------------------------------------------------------
  // Ideas to build later, in the order of data/wishes.json. Wishes with a "group" lie folded together above the others.

  function wishCard(w) {
    return el('article', { class: 'card wish' }, [
      el('h3', { text: (w.icon ? w.icon + ' ' : '') + w.title }),
      el('p', { text: w.text }),
      w.why ? el('p', null, [el('b', { text: 'Why: ' }), w.why]) : null,
      w.added ? el('p', { class: 'muted small', text: 'Added ' + w.added }) : null
    ]);
  }
  function renderWishes(data) {
    var root = $('wish-list'), wishes = (data && data.wishes) || [], groups = [];
    if (!wishes.length) { root.appendChild(el('p', { class: 'muted', text: 'No wishes yet.' })); return; }
    wishes.forEach(function (w) { if (w.group && groups.indexOf(w.group) < 0) groups.push(w.group); });
    groups.forEach(function (name) {
      var list = wishes.filter(function (w) { return w.group === name; });
      root.appendChild(el('details', null, [el('summary', { text: name + ' (' + list.length + ')' }), el('div', { class: 'wishes' }, list.map(wishCard))]));
    });
    wishes.forEach(function (w) { if (!w.group) root.appendChild(wishCard(w)); });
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
    // They and the scores come from the mailbox, whose address is in the planner.
    var plannerLoad = planner.load(), scoresFile = null;
    var stats = function (name) {
      return plannerLoad.then(function (p) { return new GH.StatsFile(p.data && p.data.guestApi, name, new GH.GitHubFile(Object.assign({ path: dir + name + '.json' }, opts))); });
    };
    var none = function () { return { data: null }; };
    var playsLoad = stats('plays').then(function (f) { return f.load(); }).catch(none);
    var scoresLoad = stats('scores').then(function (f) { scoresFile = f; return f.load(); }).catch(none);
    var limitsLoad = new GH.GitHubFile(Object.assign({ path: dir + 'limits.json' }, opts)).load().catch(function () { return { data: null }; });
    var wishesLoad = new GH.GitHubFile(Object.assign({ path: dir + 'wishes.json' }, opts)).load().catch(function () { return { data: null }; });
    Promise.all([analytics.load(), plannerLoad, playsLoad, scoresLoad, wishesLoad, limitsLoad]).then(function (res) {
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
      renderPlayers(res[3].data, games, res[2].data);
      renderWishes(res[4].data);
      renderCheck({ scores: res[3].data, limits: res[5].data && res[5].data.games, games: games, plays: res[2].data, file: scoresFile });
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
