// Trends page for signed-in members. The analytics (data/analytics.json) and the
// game list live in the private repository, so they are only fetched with the
// member's own token; guests get a sign-in prompt and no content.
(function () {
  'use strict';

  var GH = window.PlannerGitHub;
  var DEFAULTS = { owner: 'Peasant-s-Bargain', repo: 'vp', path: 'data/planner.json', branch: '' };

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

  // ---- Market --------------------------------------------------------------

  function renderMarket(a) {
    $('intro').textContent = a.intro || '';
    var tiles = $('tiles');
    (a.stats || []).forEach(function (s) {
      tiles.appendChild(el('div', { class: 'card tile' }, [
        el('div', { class: 'value', text: s.value }),
        el('div', { class: 'label', text: s.label }),
        s.note ? el('div', { class: 'muted small', text: s.note }) : null
      ]));
    });

    var charts = $('charts');
    (a.charts || []).forEach(function (c) {
      var max = Math.max.apply(null, c.points.map(function (p) { return p[1]; }));
      var rows = c.points.map(function (p) {
        // Longest bar fills 80% of the row, so every value fits to its right.
        var pct = max ? (p[1] / max) * 80 : 0;
        var label = (c.approx ? '≈' : '') + fmt(p[1], c.unit);
        var val = el('span', { class: 'bar-val', text: label, style: 'left:' + pct + '%' });
        return el('div', { class: 'bar-row', title: p[0] + ': ' + label + (c.unit && c.unit.length > 2 ? ' ' + c.unit : '') }, [
          el('span', { class: 'muted', text: p[0] }),
          el('div', { class: 'bar-track' }, [el('div', { class: 'bar', style: 'width:' + pct + '%' }), val])
        ]);
      });
      charts.appendChild(el('div', { class: 'card' }, [
        el('h3', { text: c.title }),
        el('div', { class: 'bars', role: 'img', 'aria-label': c.title + ': ' + c.points.map(function (p) { return p[0] + ' ' + fmt(p[1], c.unit); }).join(', ') }, rows),
        el('p', { class: 'small', text: c.takeaway }),
        c.approx ? el('p', { class: 'muted small', text: '≈ rounded or estimated from public reports.' }) : null
      ]));
    });

    var cards = $('trend-cards');
    (a.trends || []).forEach(function (t) {
      cards.appendChild(el('div', { class: 'card' }, [
        el('h3', { text: t.title }),
        el('ul', null, t.points.map(function (p) { return el('li', { text: p }); }))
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
    var list = $('persona-list');
    (a.personas || []).forEach(function (p) {
      var strong = games.filter(function (g) { return fitOf(p, g) === 2; });
      var likely = games.filter(function (g) { return fitOf(p, g) === 1; });
      list.appendChild(el('div', { class: 'card persona' }, [
        el('h3', { text: p.emoji + ' ' + p.name }),
        el('div', { class: 'muted small', text: p.example }),
        el('div', { class: 'facts' }, [
          el('div', null, [el('b', { text: 'Wants: ' }), p.motivation]),
          el('div', null, [el('b', { text: 'Plays: ' }), p.session]),
          el('div', null, [el('b', { text: 'On: ' }), p.platform])
        ]),
        el('div', { class: 'lists' }, [
          el('div', null, [el('b', { text: 'Attracted by' }), el('ul', null, p.loves.map(function (x) { return el('li', { text: x }); }))]),
          el('div', null, [el('b', { text: 'Turned off by' }), el('ul', null, p.dislikes.map(function (x) { return el('li', { text: x }); }))])
        ]),
        el('b', { class: 'small', text: 'Our games they will like (guesstimate)' }),
        el('div', { class: 'games' }, strong.map(function (g) { return gameChip(g, false); })
          .concat(likely.slice(0, 6).map(function (g) { return gameChip(g, true); })))
      ]));
    });
  }

  function renderFit(a, games) {
    var personas = a.personas || [];
    var table = $('fit-table');
    table.appendChild(el('thead', null, [el('tr', null, [el('th', { text: 'Game' })].concat(
      personas.map(function (p) { return el('th', { title: p.name }, [p.emoji, el('br'), el('span', { class: 'small', text: p.name.replace(/^The /, '') })]); }),
      [el('th', { text: 'Reach' })]))]));
    var rows = games.map(function (g) {
      var fits = personas.map(function (p) { return fitOf(p, g); });
      return { g: g, fits: fits, reach: fits.reduce(function (s, f) { return s + f; }, 0) };
    }).sort(function (x, y) { return y.reach - x.reach || x.g.title.localeCompare(y.g.title); });
    table.appendChild(el('tbody', null, rows.map(function (r) {
      return el('tr', null, [el('td', null, [gameChip(r.g, false)])].concat(
        r.fits.map(function (f, i) {
          var p = personas[i];
          return el('td', { class: f === 2 ? 'strong' : f === 1 ? 'likely' : null,
            title: r.g.title + ', ' + p.name + ': ' + (f === 2 ? 'strong fit' : f === 1 ? 'likely fit' : 'weak fit'),
            text: f === 2 ? '●' : f === 1 ? '○' : '' });
        }),
        [el('td', { text: String(r.reach), title: 'Strong fit counts 2, likely fit 1' })]));
    })));
  }

  // ---- Mechanics ------------------------------------------------------------

  function renderMechanics(a, games) {
    var byId = {};
    games.forEach(function (g) { byId[g.id] = g; });
    var root = $('mech-list');
    (a.mechanicGroups || []).forEach(function (grp) {
      root.appendChild(el('div', { class: 'mech-group' }, [
        el('h3', { text: grp.title }),
        el('div', { class: 'mech-grid' }, grp.items.map(function (m) {
          var ours = (m.games || []).map(function (id) { return byId[id]; }).filter(Boolean);
          return el('div', { class: 'card mech' }, [
            el('h4', { text: m.name }),
            el('p', { text: m.what }),
            el('p', null, [el('b', { text: 'Why it works: ' }), m.why]),
            el('p', { class: 'risk' }, [el('b', { text: 'Watch out: ' }), m.risk]),
            el('p', { class: 'muted small', text: 'Seen in: ' + m.examples }),
            ours.length
              ? el('div', { class: 'games' }, [el('span', { class: 'small', text: 'In our games: ' })].concat(ours.map(function (g) { return gameChip(g, false); })))
              : el('p', { class: 'gap small', text: 'Not in our games yet.' })
          ]);
        }))
      ]));
    });
  }

  function renderSources(a) {
    var ul = $('source-list');
    (a.sources || []).forEach(function (s) {
      var url = safeUrl(s.url);
      ul.appendChild(el('li', null, [url ? el('a', { href: url, target: '_blank', rel: 'noopener', text: s.title }) : s.title]));
    });
    if (a.updated) $('updated').textContent = 'Last updated ' + a.updated + '.';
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
    Promise.all([analytics.load(), planner.load()]).then(function (res) {
      var a = res[0].data;
      if (!a) { gate('No trends yet', 'There is no analytics.json next to the planner data in ' + cfg.owner + '/' + cfg.repo + '.', false); return; }
      var games = ((res[1].data && res[1].data.games) || []).filter(function (g) { return g && g.id && g.title; });
      renderMarket(a);
      renderPersonas(a, games);
      renderFit(a, games);
      renderMechanics(a, games);
      renderSources(a);
      $('gate').hidden = true;
      $('content').hidden = false;
      $('tabs').hidden = false;
      if (location.hash) { var t = document.querySelector(location.hash); if (t) t.scrollIntoView(); }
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
