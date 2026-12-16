/* Draws socks as inline SVG. Every sock is generated from its look, so there are no image files. */
(function (root) {
  'use strict';
  var uid = 0;
  var hex = {};
  SL.COLORS.forEach(function (c) { hex[c.id] = c.hex; });
  SL.ACCENTS.forEach(function (a) { hex[a.id] = a.hex; });
  var TOPS = { knee: 4, crew: 24, ankle: 44 };

  function patternDef(id, kind, col) {
    switch (kind) {
      case 'stripes': return '<pattern id="' + id + '" width="10" height="10" patternUnits="userSpaceOnUse"><rect y="1" width="10" height="4" fill="' + col + '"/></pattern>';
      case 'dots': return '<pattern id="' + id + '" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.2" fill="' + col + '"/></pattern>';
      case 'zigzag': return '<pattern id="' + id + '" width="12" height="10" patternUnits="userSpaceOnUse"><polyline points="0,7 3,3 6,7 9,3 12,7" fill="none" stroke="' + col + '" stroke-width="2.2" stroke-linejoin="round"/></pattern>';
      case 'hearts': return '<pattern id="' + id + '" width="14" height="13" patternUnits="userSpaceOnUse"><path d="M7 10 C1 6 3 1.5 7 4.5 C11 1.5 13 6 7 10Z" fill="' + col + '"/></pattern>';
      case 'argyle': return '<pattern id="' + id + '" width="16" height="18" patternUnits="userSpaceOnUse"><polygon points="8,0 16,9 8,18 0,9" fill="' + col + '" opacity=".6"/><path d="M0 0 L16 18 M16 0 L0 18" stroke="' + col + '" stroke-width=".8"/></pattern>';
      default: return '';
    }
  }

  /** Returns an SVG string for a sock. `flip` mirrors it (left sock of a pair). */
  function sockSVG(look, opts) {
    opts = opts || {};
    var id = 'sk' + (uid++);
    var top = TOPS[look.length], base = hex[look.color], acc = hex[look.accent];
    var shape = 'M18 ' + top + ' H42 V64 Q42 70 48 71 L50 71.5 Q58 73 58 82 Q58 92 48 92 H24 Q12 92 12 80 Q12 72 18 64 Z';
    // Cropped to the sock, so it can hang by its cuff. CSS sizes it by length.
    var s = '<svg class="sock ' + look.length + '" viewBox="11 ' + (top - 1) + ' 49 ' + (95 - top) + '" xmlns="http://www.w3.org/2000/svg"' +
      (opts.flip ? ' style="transform:scaleX(-1)"' : '') + '><defs>' +
      '<clipPath id="' + id + 'c"><path d="' + shape + '"/></clipPath>' +
      patternDef(id + 'p', look.pattern, acc) + '</defs>' +
      '<path d="' + shape + '" fill="' + base + '"/>' +
      '<g clip-path="url(#' + id + 'c)">';
    if (look.pattern !== 'plain') s += '<rect x="0" y="' + (top + 8) + '" width="60" height="100" fill="url(#' + id + 'p)"/>';
    // heel, toe and cuff in the accent colour
    s += '<circle cx="14" cy="88" r="10" fill="' + acc + '"/>' +
      '<circle cx="58" cy="86" r="9" fill="' + acc + '"/>' +
      '<rect x="0" y="' + top + '" width="60" height="8" fill="' + acc + '"/>';
    for (var x = 21; x < 42; x += 4) s += '<rect x="' + x + '" y="' + top + '" width="1.4" height="8" fill="rgba(0,0,0,.13)"/>';
    s += '<path d="M24 ' + (top + 10) + ' V60" stroke="rgba(255,255,255,.25)" stroke-width="3" stroke-linecap="round"/>';
    s += '</g><path d="' + shape + '" fill="none" stroke="rgba(40,30,60,.35)" stroke-width="1.6"/></svg>';
    return s;
  }

  // The back of every card: the same rolled-up sock bundle, so you can't tell them apart.
  var BACK = '<svg class="bundle" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">' +
    '<ellipse cx="40" cy="68" rx="26" ry="5" fill="rgba(60,30,10,.25)"/>' +
    '<circle cx="40" cy="40" r="27" fill="#f1e6d2"/>' +
    '<path d="M16 34 Q40 22 64 34 Q66 40 64 46 Q40 34 16 46 Q14 40 16 34Z" fill="#e4d4b8"/>' +
    '<path d="M14 40 Q40 28 66 40" stroke="#d2bf9e" stroke-width="2" fill="none"/>' +
    '<path d="M18 52 Q40 44 62 52" stroke="#dccaa9" stroke-width="2" fill="none"/>' +
    '<path d="M22 24 Q40 16 58 24" stroke="#dccaa9" stroke-width="2" fill="none"/>' +
    '<circle cx="31" cy="30" r="6" fill="rgba(255,255,255,.45)"/></svg>';

  root.SOCKS = { svg: sockSVG, back: BACK };
})(this);
