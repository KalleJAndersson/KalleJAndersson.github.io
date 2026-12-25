/* Sock Line: the garden on a washing day. One picture, used by the start screen and behind the game. */
(function () {
  'use strict';
  function cloud(x, y, k, a) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')" fill="#fff" opacity="' + a + '"><ellipse cx="0" cy="6" rx="58" ry="14"/><circle cx="-24" cy="-3" r="19"/><circle cx="2" cy="-14" r="25"/><circle cx="28" cy="-3" r="19"/></g>'; }
  function tree(x, y, k) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M-6 0L-5-50H5L6 0Z" fill="#8a5a34"/><g fill="#3f9450"><circle cx="-22" cy="-52" r="23"/><circle cx="22" cy="-52" r="23"/><circle cx="0" cy="-72" r="31"/></g><g fill="#63b957"><circle cx="-22" cy="-57" r="19"/><circle cx="21" cy="-57" r="18"/><circle cx="-2" cy="-78" r="26"/></g><g fill="#96d86e"><ellipse cx="-11" cy="-90" rx="13" ry="8" transform="rotate(-24 -11 -90)"/><ellipse cx="-28" cy="-65" rx="8" ry="5"/></g></g>'; }
  function flower(x, y, c) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 0V-16" stroke="#3f8f3f" stroke-width="3"/><g fill="' + c + '"><circle cx="0" cy="-25" r="5"/><circle cx="-6" cy="-20" r="5"/><circle cx="6" cy="-20" r="5"/><circle cx="-4" cy="-14" r="5"/><circle cx="4" cy="-14" r="5"/></g><circle cx="0" cy="-19" r="4" fill="#ffd23f"/></g>'; }
  var i, fence = '', flowers = '';
  for (i = 0; i < 28; i++) fence += '<path d="M' + (i * 38 - 40) + ' 470v-70l12-13 12 13v70z" fill="#fffaf0" stroke="#dccbb0" stroke-width="2"/>';
  for (i = 0; i < 34; i++) flowers += flower((i * 97) % 1000, 560 + (i * 61) % 330, ['#fff', '#ffb3cf', '#ffe27a', '#c9b4ff', '#ff9d8f'][i % 5]);
  var house = '<g transform="translate(330 452)"><rect x="-78" y="-104" width="156" height="106" fill="#fff0d6"/><path d="M-96-100L0-176L96-100Z" fill="#e8605f"/><path d="M-96-100L0-176L96-100L80-100L0-162L-80-100Z" fill="#c4474a"/><rect x="38" y="-172" width="20" height="44" fill="#c98d6a"/><rect x="-18" y="-58" width="36" height="60" rx="18" fill="#3fb8ad"/><circle cx="9" cy="-24" r="3" fill="#ffe27a"/><g fill="#9bdcf2" stroke="#fff" stroke-width="5"><rect x="-62" y="-72" width="32" height="32" rx="4"/><rect x="30" y="-72" width="32" height="32" rx="4"/></g></g>';
  var garden = '<svg viewBox="0 0 1000 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5cb8ea"/><stop offset=".55" stop-color="#d5f2fb"/></linearGradient><linearGradient id="ggrass" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#9ade6a"/><stop offset="1" stop-color="#4fa64a"/></linearGradient></defs>' +
    '<rect width="1000" height="900" fill="url(#gsky)"/>' + cloud(150, 90, 1, 0.95) + cloud(520, 60, 0.8, 0.8) + cloud(830, 150, 1.1, 0.9) +
    '<path d="M0 420Q170 300 360 400T720 380T1000 400V900H0Z" fill="#a8dfa0"/><path d="M0 452Q240 380 480 440T1000 430V900H0Z" fill="#84cc78"/>' +
    house + tree(200, 462, 1.05) + tree(640, 466, 1.25) + tree(900, 462, 1) + tree(60, 462, 0.9) + fence + '<path d="M-10 418H1010M-10 446H1010" stroke="#efe0c6" stroke-width="8"/>' +
    '<rect y="466" width="1000" height="440" fill="url(#ggrass)"/>' + flowers + '</svg>';
  window.Garden = garden;
  ['title', 'intro'].forEach(function (id) { var d = document.createElement('div'); d.className = 'garden'; d.innerHTML = garden.replace(/gsky/g, 'gsky' + id).replace(/ggrass/g, 'ggrass' + id); document.getElementById(id).prepend(d); });
  var sky = document.createElement('div'); sky.className = 'garden far'; sky.innerHTML = garden.replace(/gsky/g, 'gskyp').replace(/ggrass/g, 'ggrassp'); document.getElementById('sky').prepend(sky);
  var yard = document.createElement('div'); yard.id = 'yard'; yard.className = 'garden'; yard.innerHTML = garden; document.body.prepend(yard);   // wide windows
})();
