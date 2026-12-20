/*
 * Squeaky Peek Party: photos on the device.
 * A picked photo is shrunk on the phone itself (longest side 960 px) and saved
 * again as a JPEG. That drops the camera's hidden data (GPS place, date, phone
 * model) and keeps it small enough to send to friends. It lives in this page's
 * memory, never on a server. Only the host's own prepared photos are also kept
 * on the host's phone (store.js).
 */
(function (root) {
  'use strict';
  var MAX_SIDE = 960;

  // File from <input type=file> -> Promise of a JPEG data URL.
  function load(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type || 'image/')) { reject(new Error('not an image')); return; }
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, MAX_SIDE / Math.max(w, h));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        var g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var out = c.toDataURL('image/jpeg', 0.8);
        if (out.length > 1400000) out = c.toDataURL('image/jpeg', 0.6);
        resolve(out);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('could not read')); };
      img.src = url;
    });
  }

  // Data URL -> Promise of an <img>.
  function image(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }

  // The photo fitted into the 3:4 window: the whole photo in the middle, and a
  // blurry, darker copy of itself filling the gaps. Returns a canvas.
  function windowPicture(img, aspect) {
    var W = 600, H = Math.round(W * aspect), c = document.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d'), iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    var small = document.createElement('canvas'); small.width = 24; small.height = Math.round(24 * aspect);
    var sg = small.getContext('2d'), cover = Math.max(small.width / iw, small.height / ih);
    sg.drawImage(img, (small.width - iw * cover) / 2, (small.height - ih * cover) / 2, iw * cover, ih * cover);
    g.imageSmoothingEnabled = true;
    g.drawImage(small, 0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, W, H);
    var fit = Math.min(W / iw, H / ih), dw = iw * fit, dh = ih * fit;
    g.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    return c;
  }

  // Title picture: a little holiday snap behind a grimy window with one clean swipe.
  function drawHomeArt(canvas) {
    var k = Math.min(3, window.devicePixelRatio || 1), w = 170, h = Math.round(w * 4 / 3);
    canvas.width = w * k; canvas.height = h * k;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    var g = canvas.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    var sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#5ec2f2'); sky.addColorStop(0.55, '#bfe9ff'); sky.addColorStop(0.56, '#2f8fc8'); sky.addColorStop(0.72, '#5fb7e0'); sky.addColorStop(0.73, '#f6d58f'); sky.addColorStop(1, '#e9b970');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffe066'; g.beginPath(); g.arc(w * 0.75, h * 0.18, 16, 0, 7); g.fill();
    g.fillStyle = '#fff'; [[0.25, 0.14], [0.4, 0.22]].forEach(function (c) { g.beginPath(); g.arc(w * c[0], h * c[1], 10, 0, 7); g.arc(w * c[0] + 12, h * c[1] - 4, 12, 0, 7); g.arc(w * c[0] + 24, h * c[1], 9, 0, 7); g.fill(); });
    g.fillStyle = '#ff6f91'; g.fillRect(w * 0.2, h * 0.62, 4, 40);                          // umbrella
    g.beginPath(); g.moveTo(w * 0.2 - 30, h * 0.64); g.quadraticCurveTo(w * 0.2 + 2, h * 0.5, w * 0.2 + 34, h * 0.64); g.fill();
    g.fillStyle = '#2b3a4a'; g.beginPath(); g.arc(w * 0.62, h * 0.7, 8, 0, 7); g.fill();       // a friend waving
    g.fillRect(w * 0.62 - 6, h * 0.72, 12, 26);
    g.fillRect(w * 0.62 + 5, h * 0.66, 4, 16);
    // grime with one clean diagonal swipe
    g.save();
    g.fillStyle = 'rgba(222,230,234,.9)';
    g.beginPath(); g.rect(0, 0, w, h);
    g.moveTo(-10, h * 0.5); g.lineTo(w * 0.1, h * 0.3); g.lineTo(w + 10, h * 0.55); g.lineTo(w * 0.9, h * 0.84); g.closePath();
    g.fill('evenodd');
    g.fillStyle = 'rgba(140,105,70,.5)';
    [[0.2, 0.2, 14], [0.8, 0.35, 10], [0.3, 0.9, 16], [0.75, 0.9, 9]].forEach(function (b) { g.beginPath(); g.arc(w * b[0], h * b[1], b[2], 0, 7); g.fill(); });
    g.restore();
    g.font = '30px sans-serif'; g.textAlign = 'center'; g.fillText('❓', w * 0.82, h * 0.16);
    g.save(); g.translate(w * 0.9, h * 0.72); g.rotate(-0.6);                                 // the squeegee
    g.fillStyle = '#2b2b2b'; g.fillRect(-22, -3, 44, 6); g.fillStyle = '#f2c14e'; g.fillRect(-19, -11, 38, 8); g.fillStyle = '#e4572e'; g.fillRect(-4, -34, 8, 23);
    g.restore();
  }

  root.PPhoto = { load: load, image: image, windowPicture: windowPicture, drawHomeArt: drawHomeArt, MAX_SIDE: MAX_SIDE };
})(typeof self !== 'undefined' ? self : this);
