/*
 * Pixel-art look (20 Dec, Kalle: "pixelart").
 * 1. Every emoji on the page is redrawn as a tiny low-res sprite and blown up with
 *    image-rendering: pixelated, so icons match the pixel fonts.
 * 2. PixelPot wraps the cauldron canvas: the scene is drawn at full size off screen,
 *    shrunk 3x and snapped to a small palette with hard edges.
 * No dependencies. Turn off with ?pixel=0.
 */
(function (root) {
  'use strict';
  var on = !/[?&]pixel=0/.test(location.search);
  root.PIXEL_ON = on;
  if (!on) return;
  document.documentElement.classList.add('pixel');

  // 16-colour palette (warm lab tones), every drawn pixel snaps to the nearest one
  var PAL = ['#140c1c', '#442434', '#30346d', '#4e4a4e', '#854c30', '#346524', '#d04648', '#757161',
    '#597dce', '#d27d2c', '#8595a1', '#6daa2c', '#d2aa99', '#6dc2ca', '#dad45e', '#deeed6']
    .map(function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; });
  function snap(d) {
    for (var i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 110) { d[i + 3] = 0; continue; }
      var best = 0, bd = 1e9;
      for (var k = 0; k < PAL.length; k++) {
        var p = PAL[k], dr = d[i] - p[0], dg = d[i + 1] - p[1], db = d[i + 2] - p[2];
        var dd = dr * dr * 3 + dg * dg * 4 + db * db * 2;
        if (dd < bd) { bd = dd; best = k; }
      }
      d[i] = PAL[best][0]; d[i + 1] = PAL[best][1]; d[i + 2] = PAL[best][2]; d[i + 3] = 255;
    }
  }

  // ---- emoji sprites
  var cache = {}, SIZE = 16;
  function sprite(e) {
    if (cache[e]) return cache[e];
    var big = document.createElement('canvas'); big.width = big.height = 64;
    var bg = big.getContext('2d');
    bg.font = '54px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    bg.textAlign = 'center'; bg.textBaseline = 'middle';
    bg.fillText(e, 32, 36);
    var c = document.createElement('canvas'); c.width = c.height = SIZE;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.drawImage(big, 0, 0, SIZE, SIZE);
    var img = g.getImageData(0, 0, SIZE, SIZE);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) d[i + 3] = d[i + 3] < 110 ? 0 : 255;  // hard edges, keep the emoji's own colours
    g.putImageData(img, 0, 0);
    return (cache[e] = c.toDataURL());
  }
  var EMOJI = /(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]{2})(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, TITLE: 1, CANVAS: 1, OPTION: 1 };
  function fixText(node) {
    var t = node.nodeValue;
    if (!t || !EMOJI.test(t)) return;
    EMOJI.lastIndex = 0;
    var p = node.parentNode;
    if (!p || SKIP[p.nodeName] || (p.closest && p.closest('[data-nopixel]'))) return;
    var frag = document.createDocumentFragment(), last = 0, m;
    while ((m = EMOJI.exec(t))) {
      if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
      var im = document.createElement('img');
      im.className = 'px-emoji'; im.alt = m[0]; im.src = sprite(m[0]); im.draggable = false;
      frag.appendChild(im);
      last = m.index + m[0].length;
    }
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    p.replaceChild(frag, node);
  }
  function walk(el) {
    if (el.nodeType === 3) return fixText(el);
    if (el.nodeType !== 1 || SKIP[el.nodeName]) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(fixText);
  }
  function start() {
    walk(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'characterData') fixText(m.target);
        else m.addedNodes.forEach(walk);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  // ---- the cauldron
  root.PixelPot = function (canvas, k) {
    var big = document.createElement('canvas');
    big.width = canvas.width; big.height = canvas.height;
    canvas.width = Math.round(big.width / k); canvas.height = Math.round(big.height / k);
    var out = canvas.getContext('2d');
    return {
      canvas: big,
      blit: function () {
        out.clearRect(0, 0, canvas.width, canvas.height);
        out.imageSmoothingEnabled = true;
        out.drawImage(big, 0, 0, canvas.width, canvas.height);
        var img = out.getImageData(0, 0, canvas.width, canvas.height);
        snap(img.data);
        out.putImageData(img, 0, 0);
      }
    };
  };
})(this);
