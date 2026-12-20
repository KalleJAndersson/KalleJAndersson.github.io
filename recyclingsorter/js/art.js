/* Sorted!: placeholder art. Every item is a small inline SVG (viewBox 0 0 64 64), so there are no image files. */
(function (root) {
  'use strict';

  var O = ' stroke="#2b2b2b" stroke-width="2" stroke-linejoin="round"';

  function bottle(body, label, cap, opts) {
    opts = opts || {};
    var w = opts.w || 20, x = 32 - w / 2;
    return '<rect x="27" y="4" width="10" height="7" rx="2" fill="' + cap + '"' + O + '/>' +
      '<path d="M28 11h8v6c0 2 ' + (w / 2 - 4) + ' 4 ' + (w / 2 - 4) + ' 9v32a4 4 0 0 1-4 4H' + (x + 4) +
      'a4 4 0 0 1-4-4V26c0-5 ' + (w / 2 - 4) + '-7 ' + (w / 2 - 4) + '-9z" fill="' + body + '"' + O + '/>' +
      (label ? '<rect x="' + (x + 1) + '" y="32" width="' + (w - 2) + '" height="12" fill="' + label + '"/>' : '') +
      (opts.mark ? '<circle cx="32" cy="38" r="4.5" fill="#fff" stroke="#d6463f" stroke-width="2"/><path d="M30 38h4M32 36v4" stroke="#d6463f" stroke-width="1.6"/>' : '');
  }

  var SVG = {
    newspaper: '<path d="M10 12h40v42H14a4 4 0 0 1-4-4z" fill="#f4f1e8"' + O + '/><path d="M50 20h4v30a4 4 0 0 1-4 4" fill="#e2ddcf"' + O + '/>' +
      '<rect x="15" y="17" width="30" height="7" fill="#555"/><path d="M15 30h13M15 35h13M15 40h13M15 45h13M32 30h13M32 35h13M32 40h13M32 45h13" stroke="#999" stroke-width="2"/>',
    box: '<path d="M8 22l24-10 24 10v26L32 58 8 48z" fill="#c89a5e"' + O + '/><path d="M8 22l24 10 24-10M32 32v26" fill="none"' + O + '/><path d="M20 17l24 10" stroke="#e3c08d" stroke-width="4"/>',
    pizzabox: '<path d="M6 26h52v20H6z" fill="#d9b27a"' + O + '/><path d="M6 26l8-10h36l8 10z" fill="#e8c792"' + O + '/>' +
      '<circle cx="32" cy="36" r="6" fill="#e05a2b" opacity=".85"/><ellipse cx="20" cy="40" rx="6" ry="3" fill="#b07a2a" opacity=".55"/><ellipse cx="46" cy="33" rx="5" ry="3" fill="#b07a2a" opacity=".55"/>',
    milk: '<path d="M18 22l6-12h16l6 12v34H18z" fill="#f6f6f2"' + O + '/><path d="M18 22h28" stroke="#2b2b2b" stroke-width="2"/>' +
      '<rect x="18" y="30" width="28" height="14" fill="#3f7fc4"/><path d="M24 37c4-4 8 4 12 0s6 2 8 0" stroke="#fff" stroke-width="2" fill="none"/>',
    juice: '<path d="M18 22l6-12h16l6 12v34H18z" fill="#ffd24a"' + O + '/><path d="M18 22h28" stroke="#2b2b2b" stroke-width="2"/>' +
      '<circle cx="32" cy="40" r="7" fill="#f08a1e"/><rect x="33" y="5" width="8" height="8" rx="2" fill="#2f9ad6"' + O + '/>',
    carton: '<path d="M18 22l6-12h16l6 12v34H18z" fill="#ffd24a"' + O + '/><path d="M18 22h28" stroke="#2b2b2b" stroke-width="2"/><circle cx="32" cy="40" r="7" fill="#f08a1e"/>',
    cap: '<rect x="20" y="24" width="24" height="16" rx="4" fill="#2f9ad6"' + O + '/><path d="M24 26v12M28 26v12M32 26v12M36 26v12M40 26v12" stroke="#1f6fa0" stroke-width="1.5"/>',
    shampoo: '<rect x="27" y="4" width="10" height="9" rx="2" fill="#7d58c2"' + O + '/><rect x="18" y="13" width="28" height="45" rx="8" fill="#c9a6f2"' + O + '/><rect x="22" y="26" width="20" height="16" rx="3" fill="#fff"/>',
    pet: bottle('#bfe6f2', '#e24b3c', '#e24b3c', { mark: true }),
    bag: '<path d="M14 22h36l-3 34H17z" fill="#eef1f4"' + O + '/><path d="M22 22c0-10 6-12 10-12s10 2 10 12" fill="none"' + O + '/><path d="M20 34l24 6M22 44l20 4" stroke="#c9ced6" stroke-width="2"/>',
    yogurt: '<path d="M14 18h36l-5 38H19z" fill="#fff"' + O + '/><rect x="12" y="12" width="40" height="7" rx="2" fill="#d9e3ea"' + O + '/><path d="M20 30h24" stroke="#e66" stroke-width="5"/>',
    toothbrush: '<rect x="29" y="18" width="6" height="42" rx="3" fill="#4ab3e8"' + O + '/><rect x="26" y="4" width="12" height="16" rx="3" fill="#fff"' + O + '/><path d="M29 6v12M32 6v12M35 6v12" stroke="#7fd0ff" stroke-width="2"/>',
    diaper: '<path d="M8 18h48l-6 18c-3 10-10 18-18 18s-15-8-18-18z" fill="#fff"' + O + '/><path d="M8 18l12 8h24l12-8" fill="#bfe1f7"' + O + '/><circle cx="32" cy="38" r="5" fill="#ffd24a"/>',
    mug: '<path d="M14 18h28v30a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z" fill="#e7a46d"' + O + '/><path d="M42 24h6a6 6 0 0 1 0 14h-6" fill="none" stroke="#2b2b2b" stroke-width="3"/>' +
      '<path d="M22 18l4 10-3 8 5 10" fill="none" stroke="#2b2b2b" stroke-width="2"/>',
    jar: '<rect x="16" y="6" width="32" height="10" rx="2" fill="#b9c2cc"' + O + '/><path d="M18 16h28v36a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z" fill="#d8f0ee" opacity=".95"' + O + '/>' +
      '<rect x="20" y="28" width="24" height="26" rx="3" fill="#b82a4a" opacity=".85"/>',
    jarglass: '<path d="M18 14h28v38a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z" fill="#d8f0ee" opacity=".95"' + O + '/><path d="M24 22v26" stroke="#fff" stroke-width="3"/>',
    lid: '<ellipse cx="32" cy="34" rx="20" ry="8" fill="#b9c2cc"' + O + '/><ellipse cx="32" cy="31" rx="20" ry="8" fill="#d5dbe2"' + O + '/>',
    wine: '<rect x="28" y="2" width="8" height="8" fill="#6b1d2e"' + O + '/><path d="M28 10h8v12c0 3 8 6 8 12v22a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V34c0-6 8-9 8-12z" fill="#2f6b3a"' + O + '/><rect x="21" y="38" width="22" height="12" fill="#efe3c4"/>',
    clearbottle: bottle('#e6f7f5', '#9ad1e8', '#8a96a3', { w: 18 }),
    drinkglass: '<path d="M16 10h32l-4 46H20z" fill="#e6f7f5" opacity=".9"' + O + '/><path d="M18 26h28" stroke="#9fd7e0" stroke-width="2"/><path d="M22 14l2 38" stroke="#fff" stroke-width="3"/>',
    can: '<rect x="18" y="8" width="28" height="48" rx="5" fill="#d33b3b"' + O + '/><path d="M18 14h28M18 50h28" stroke="#b9c2cc" stroke-width="4"/>' +
      '<circle cx="32" cy="32" r="5" fill="#fff" stroke="#d6463f" stroke-width="2"/><path d="M30 32h4M32 30v4" stroke="#d6463f" stroke-width="1.6"/>',
    tincan: '<rect x="14" y="14" width="36" height="40" rx="3" fill="#c3ccd5"' + O + '/><rect x="14" y="24" width="36" height="20" fill="#3aa36b"/><path d="M14 18h36M14 50h36" stroke="#8a96a3" stroke-width="2"/>',
    foil: '<path d="M6 28h52l-6 18H12z" fill="#d5dbe2"' + O + '/><path d="M12 30l4 14M20 30l2 14M28 30v14M36 30v14M44 30l-2 14M52 30l-4 14" stroke="#9aa5b1" stroke-width="1.5"/>',
    apple: '<path d="M24 10c8 4 16 4 16 0v8c-4 6-4 26 0 32v6c0 4-16 4-16 0v-6c4-6 4-26 0-32z" fill="#f6efc7"' + O + '/><path d="M24 10c-6 0-8 6-6 8M40 10c6 0 8 6 6 8M24 56c-6 0-8-6-6-8M40 56c6 0 8-6 6-8" fill="#d33b3b" stroke="#2b2b2b" stroke-width="2"/>' +
      '<path d="M32 10V3" stroke="#6b4a2b" stroke-width="3"/>',
    banana: '<path d="M10 20c10 28 34 34 46 26-14 2-30-6-38-28z" fill="#f2d23c"' + O + '/><path d="M18 18l-6-6" stroke="#6b4a2b" stroke-width="4"/><path d="M28 40l-8 14M40 46l2 12" stroke="#2b2b2b" stroke-width="2" fill="none"/>' +
      '<path d="M28 40c-4 8-6 12-10 14M40 46c0 6 4 10 2 12" fill="#e8c22c" stroke="#2b2b2b" stroke-width="2"/>',
    teabag: '<rect x="16" y="22" width="30" height="32" rx="4" fill="#d9c49a"' + O + '/><path d="M31 22V8" stroke="#888" stroke-width="1.5"/><rect x="25" y="4" width="12" height="8" fill="#5a9a46"' + O + '/><circle cx="31" cy="38" r="8" fill="#a4783f" opacity=".6"/>',
    tshirt: '<path d="M20 8l-14 8 6 12 6-3v31h28V25l6 3 6-12-14-8c-2 5-6 8-12 8s-10-3-12-8z" fill="#4ab3e8"' + O + '/><circle cx="26" cy="40" r="3" fill="#2b2b2b"/><circle cx="40" cy="48" r="2" fill="#2b2b2b"/>',
    sock: '<path d="M22 6h18v30l10 10c4 4 2 12-6 12-4 0-8-2-12-6l-10-10z" fill="#e66"' + O + '/><path d="M22 14h18M22 20h18" stroke="#fff" stroke-width="3"/><circle cx="42" cy="50" r="3" fill="#2b2b2b"/>',
    jeans: '<path d="M16 6h32l4 52H38l-6-32-6 32H12z" fill="#3c5fa0"' + O + '/><path d="M16 12h32" stroke="#2b2b2b" stroke-width="2"/><ellipse cx="22" cy="44" rx="4" ry="3" fill="#d7e3f5"/>',
    fries: '<path d="M16 20h32l-6 38H22z" fill="#f4f1e8"' + O + '/><path d="M20 20l-2-14M28 20l1-16M35 20l-1-14M42 20l3-12" stroke="#f2c23c" stroke-width="5"/>' +
      '<ellipse cx="28" cy="40" rx="6" ry="4" fill="#b07a2a" opacity=".55"/><ellipse cx="38" cy="50" rx="4" ry="3" fill="#b07a2a" opacity=".55"/>',
    ketchup: '<rect x="25" y="2" width="14" height="10" rx="2" fill="#fff"' + O + '/><path d="M20 12h24v40a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6z" fill="#d33b3b"' + O + '/><rect x="23" y="26" width="18" height="14" rx="2" fill="#fff"/>',
    battery: '<rect x="18" y="12" width="28" height="44" rx="4" fill="#2b2b2b"' + O + '/><rect x="27" y="6" width="10" height="6" fill="#c3ccd5"' + O + '/><rect x="18" y="12" width="28" height="14" fill="#f2a21f"/><path d="M28 40h8M32 36v8" stroke="#fff" stroke-width="2.5"/>',
    phone: '<rect x="18" y="4" width="28" height="56" rx="5" fill="#3a3a3a"' + O + '/><rect x="21" y="10" width="22" height="40" fill="#6ec3e8"/><path d="M24 14l14 30" stroke="#fff" stroke-width="2"/><circle cx="32" cy="55" r="2" fill="#888"/>',
    bulb: '<circle cx="32" cy="24" r="16" fill="#fff6c2"' + O + '/><rect x="24" y="40" width="16" height="14" rx="2" fill="#c3ccd5"' + O + '/><path d="M24 45h16M24 50h16" stroke="#8a96a3" stroke-width="1.5"/><path d="M28 28l4-8 4 8" fill="none" stroke="#e8a21f" stroke-width="2"/>',
    toy: '<rect x="8" y="22" width="40" height="22" rx="6" fill="#f08a1e"' + O + '/><rect x="16" y="12" width="22" height="14" rx="3" fill="#ffd24a"' + O + '/><circle cx="18" cy="46" r="6" fill="#333"/><circle cx="40" cy="46" r="6" fill="#333"/>' +
      '<rect x="46" y="26" width="12" height="16" rx="2" fill="#2b2b2b"' + O + '/><rect x="46" y="26" width="12" height="5" fill="#f2a21f"/>',
    toybody: '<rect x="10" y="22" width="44" height="22" rx="6" fill="#f08a1e"' + O + '/><rect x="18" y="12" width="24" height="14" rx="3" fill="#ffd24a"' + O + '/><circle cx="20" cy="46" r="6" fill="#333"/><circle cx="44" cy="46" r="6" fill="#333"/>'
  };

  // brown smudges for dirty items that still need a rinse
  var DIRT = '<g class="dirt"><ellipse cx="24" cy="46" rx="7" ry="4" fill="#7a5a2e" opacity=".7"/><ellipse cx="40" cy="22" rx="5" ry="3" fill="#7a5a2e" opacity=".6"/><circle cx="36" cy="50" r="3" fill="#7a5a2e" opacity=".7"/></g>';

  function itemSvg(type, dirty) {
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' + (SVG[type] || '<circle cx="32" cy="32" r="20" fill="#ccc"/>') + (dirty ? DIRT : '') + '</svg>';
  }

  // a simple wheelie bin in the bin's colour
  // 20 Dec: friendly bins with a face and a lid that opens (CSS: .bin.hot / .bin.ok .lid)
  function binSvg(color) {
    return '<svg viewBox="0 -8 64 72" aria-hidden="true">' +
      '<path d="M12 20h40l-4 36H16z" fill="' + color + '" stroke="#1b1b1b" stroke-width="2"/>' +
      '<path d="M14 22h36l-.6 5H14.6z" fill="rgba(0,0,0,.18)"/>' +
      '<path d="M18 24l3 29" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-linecap="round"/>' +
      '<g class="face"><ellipse cx="25" cy="34" rx="4" ry="5" fill="#fff" stroke="#1b1b1b" stroke-width="1.5"/>' +
      '<ellipse cx="39" cy="34" rx="4" ry="5" fill="#fff" stroke="#1b1b1b" stroke-width="1.5"/>' +
      '<circle class="pupil" cx="26" cy="35" r="2.2" fill="#1b1b1b"/><circle class="pupil" cx="40" cy="35" r="2.2" fill="#1b1b1b"/>' +
      '<path class="smile" d="M25 44q7 6 14 0" fill="none" stroke="#1b1b1b" stroke-width="2" stroke-linecap="round"/>' +
      '<path class="frown" d="M25 47q7-5 14 0" fill="none" stroke="#1b1b1b" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="19" cy="42" r="2.5" fill="#ff8a8a" opacity=".55"/><circle cx="45" cy="42" r="2.5" fill="#ff8a8a" opacity=".55"/></g>' +
      '<g class="lid"><path d="M8 14h48l-3 6H11z" fill="' + color + '" stroke="#1b1b1b" stroke-width="2"/>' +
      '<rect x="26" y="9" width="12" height="5" rx="2" fill="' + color + '" stroke="#1b1b1b" stroke-width="2"/></g>' +
      '<circle cx="18" cy="58" r="4" fill="#222"/><circle cx="46" cy="58" r="4" fill="#222"/></svg>';
  }

  var api = { SVG: SVG, itemSvg: itemSvg, binSvg: binSvg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RSArt = api;
})(this);
