/* The soap film, drawn the way a real one gets its colours: light bouncing off the front and the back of the film
 * meets again, and how thick the film is decides which colours survive. Thin film is silver, then straw, then purple,
 * thick film blue and green, and film about to burst is black. WebGL, with a small slow version for devices without it.
 *
 *   var f = Film.create();
 *   f.draw(size, view)   -> a canvas of size x size dots with the bubble in the middle, radius = size / 2 / Film.PAD
 *   view: { cam: [right, up, front], film: thickness per cell, rows, cols, time, top, low, glow (colours 0-1), ice 0-1, wob, pop: null or { pos, a } } */
(function (root) {
  'use strict';
  var PAD = 1.12, doc = root.document;
  var VERT = 'attribute vec2 a; varying vec2 p; void main(){ p = a * ' + PAD.toFixed(2) + '; gl_Position = vec4(a, 0., 1.); }';
  var FRAG = [
    'precision highp float; varying vec2 p; uniform sampler2D film; uniform mat3 cam; uniform vec3 top, low, glow, popD; uniform float t, wob, ice, popA, px;',
    'float rnd(vec3 q){ q = fract(q * .3183099 + vec3(.1,.2,.3)); q *= 17.; return fract(q.x * q.y * q.z * (q.x + q.y + q.z)); }',
    'float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);',
    ' return mix(mix(mix(rnd(i),rnd(i+vec3(1,0,0)),f.x),mix(rnd(i+vec3(0,1,0)),rnd(i+vec3(1,1,0)),f.x),f.y),mix(mix(rnd(i+vec3(0,0,1)),rnd(i+vec3(1,0,1)),f.x),mix(rnd(i+vec3(0,1,1)),rnd(i+vec3(1,1,1)),f.x),f.y),f.z); }',
    'float raw(vec3 n){ vec2 u = vec2(atan(n.x, n.z) / 6.2831853, acos(clamp(n.y,-1.,1.)) / 3.14159265); vec4 c = texture2D(film, u); return (c.r + c.g / 255.) * 2.; }',
    'float thick(vec3 n){ vec3 s = normalize(cross(n, vec3(.31,.95,.07))), q = cross(n, s); return raw(n) * .4 + .15 * (raw(normalize(n + s*.05)) + raw(normalize(n - s*.05)) + raw(normalize(n + q*.05)) + raw(normalize(n - q*.05))); }',
    // colour and cover of the film at n; face: how much it is turned towards us
    'vec4 skin(vec3 n, float face, float front){',
    ' vec3 q = n * 2.1 + vec3(0., t * .10, t * .03); float a = noise(q), b = noise(q * 2.3 + vec3(a * 2.6, t * .05, a)); float swirl = noise(n * 4.2 + vec3(b * 2.2, a * 3. + t * .12, b));',
    ' vec3 m = normalize(n + (vec3(a, b, swirl) - .5) * .10); float h = thick(m);',
    ' float d = h * 830. * (1. + (swirl - .5) * .34 * smoothstep(.12, .5, h)) * mix(1., .86 + .14 * face, .8);',
    ' vec3 c = sin(3.14159 * d / vec3(655., 545., 445.)); c *= c; float l = dot(c, vec3(.3, .5, .2)); c = clamp(mix(vec3(l), c, 1.55), 0., 1.25);',
    ' float rim = pow(1. - face, 2.4), dark = 1. - smoothstep(.10, .20, h), wet = smoothstep(.72, .86, h);',
    ' vec3 env = mix(low, top, n.y * .5 + .5); c = c * (.62 + .5 * env) + glow * .10; c = mix(c, c * 1.12 + .05, wet);',
    ' float cover = mix(.44, .96, rim) * mix(.72, 1., smoothstep(.15, .7, h));',
    ' c += wet * smoothstep(.80, .95, swirl) * .35; float edge = smoothstep(.10, .16, h) * (1. - smoothstep(.16, .24, h)); c = mix(c, vec3(1.), edge * .75); cover = max(cover, edge * .85);',
    ' c = mix(c, vec3(.03, .02, .09), dark); cover = mix(cover, .80, dark);',
    ' if (ice > 0.) { float r = abs(noise(n * 9. + b * 3.) - .5) * 2.; float fern = (1. - smoothstep(0., .16, r)) * smoothstep(.35, .8, a + rim * .5) * ice * (1. - dark); c = mix(c, vec3(.9, .97, 1.), fern * .7); cover = max(cover, fern * .6); }',
    ' if (popA > 0.) { float g = acos(clamp(dot(n, popD), -1., 1.)) - popA - (swirl - .5) * .16; if (g < 0.) return vec4(0.); float lip = 1. - smoothstep(0., .09, g); c = mix(c, vec3(1.), lip * .8); cover = max(cover, lip); }',
    ' return vec4(c, cover); }',
    'void main(){ float an = atan(p.y, p.x), r = length(p) / (1. + wob * (sin(an * 2. + t * 2.1) * .6 + sin(an * 3. - t * 2.9) * .4)); float aa = 1. - smoothstep(1. - px * 1.5, 1., r); if (aa <= 0.) { float g = exp(-(r - 1.) * 26.) * .28 * (popA > 0. ? 0. : 1.); gl_FragColor = vec4(mix(vec3(1.), glow, .5) * g, g * .5); return; }',
    ' vec2 e = p / max(length(p), .001) * min(r, 1.); float z = sqrt(max(0., 1. - r * r)); vec3 f = cam * vec3(e, z), b = cam * vec3(e, -z);',
    ' vec4 back = skin(b, z, 0.), fr = skin(f, z, 1.); back.a *= .42; vec3 col = back.rgb * back.a; float al = back.a;',
    ' col = fr.rgb * fr.a + col * (1. - fr.a); al = fr.a + al * (1. - fr.a);',
    // the light of the place: a bright window high up and its upside-down copy from the inside
    ' float on = step(.01, fr.a); vec2 w = e - vec2(-.44, .50); w = mat2(.77, .64, -.64, .77) * w; float bend = w.y + w.x * w.x * .9; float win = smoothstep(.30, .22, abs(w.x)) * smoothstep(.115, .07, abs(bend)); win *= .45 + .55 * smoothstep(.012, .03, abs(w.x));',
    ' vec2 v = e - vec2(.42, -.56); v = mat2(.8, .6, -.6, .8) * v; float win2 = smoothstep(.22, .12, abs(v.x)) * smoothstep(.06, .02, abs(v.y - v.x * v.x * .9)) * .45;',
    ' float spec = (win * .82 + win2) * on; float rl = smoothstep(.90, .985, r) * (.45 + .55 * smoothstep(-.4, .9, e.y)) * on; col += spec * mix(vec3(1.), top, .15) + rl * .45 * mix(vec3(1.), glow, .4); al = min(1., al + spec * .7 + rl * .3);',
    ' gl_FragColor = vec4(min(col, vec3(1.)) * aa, al * aa); }'
  ].join('\n');

  function create() {
    var cv = doc.createElement('canvas'), gl = null, u = {}, pix = null, lost = false, slow = null;
    try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); } catch (e) { /* none */ }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; }
    function setup() {
      var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      ['cam', 'top', 'low', 'glow', 'popD', 't', 'wob', 'ice', 'popA', 'px'].forEach(function (k) { u[k] = gl.getUniformLocation(pr, k); });
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    if (gl) { try { setup(); } catch (e) { if (root.console) root.console.warn('No Pop Intended: simple film', e); gl = null; } }
    if (gl) { cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; }); cv.addEventListener('webglcontextrestored', function () { try { setup(); lost = false; } catch (e) { /* the simple film goes on */ } }); }

    function draw(size, v) {
      if (!gl || lost) return simple(v);
      size = Math.round(size); if (cv.width !== size) { cv.width = cv.height = size; }
      var n = v.rows * v.cols, i; if (!pix) pix = new Uint8Array(n * 4);
      for (i = 0; i < n; i++) { var h = Math.min(0.9999, v.film[i] / 2) * 255, a = Math.floor(h); pix[i * 4] = a; pix[i * 4 + 1] = (h - a) * 255; pix[i * 4 + 3] = 255; }
      gl.viewport(0, 0, size, size); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, v.cols, v.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, pix);
      gl.uniformMatrix3fv(u.cam, false, v.cam[0].concat(v.cam[1], v.cam[2])); gl.uniform3fv(u.top, v.top); gl.uniform3fv(u.low, v.low); gl.uniform3fv(u.glow, v.glow);
      gl.uniform1f(u.t, v.time % 600); gl.uniform1f(u.wob, v.wob); gl.uniform1f(u.ice, v.ice); gl.uniform1f(u.popA, v.pop ? v.pop.a : 0); gl.uniform3fv(u.popD, v.pop ? v.pop.pos : [0, 1, 0]); gl.uniform1f(u.px, 2 * PAD / size);
      gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
    }
    // Without WebGL: the same colours, few dots, no swirls.
    function simple(v) {
      var S = 150, x, y; if (!slow) { slow = doc.createElement('canvas'); slow.width = slow.height = S; slow.img = slow.getContext('2d').createImageData(S, S); }
      var o = slow.img.data, c = v.cam, k = 0;
      function at(a, b, z) { var X = c[0][0] * a + c[1][0] * b + c[2][0] * z, Y = c[0][1] * a + c[1][1] * b + c[2][1] * z, Z = c[0][2] * a + c[1][2] * b + c[2][2] * z; if (v.pop && Math.acos(Math.max(-1, Math.min(1, X * v.pop.pos[0] + Y * v.pop.pos[1] + Z * v.pop.pos[2]))) < v.pop.a) return -1; return v.film[Math.min(v.rows - 1, Math.floor(Math.acos(Math.max(-1, Math.min(1, Y))) / Math.PI * v.rows)) * v.cols + (Math.floor((Math.atan2(X, Z) / 6.2832 + 1) * v.cols) % v.cols)]; }
      for (y = 0; y < S; y++) for (x = 0; x < S; x++, k += 4) {
        var a = ((x + 0.5) / S * 2 - 1) * PAD, b = (1 - (y + 0.5) / S * 2) * PAD, r = a * a + b * b; o[k + 3] = 0; if (r >= 1) continue;
        var z = Math.sqrt(1 - r), h = at(a, b, z); if (h < 0) continue; var d = h * 830 * 3.14159, dark = h < 0.14;
        [655, 545, 445].forEach(function (l, i) { var s = Math.sin(d / l); o[k + i] = dark ? 10 : 40 + 215 * s * s; }); o[k + 3] = dark ? 205 : 255 * (0.5 + 0.45 * Math.pow(1 - z, 2));
      }
      slow.getContext('2d').putImageData(slow.img, 0, 0); return slow;
    }
    return { draw: draw, webgl: function () { return !!gl && !lost; } };
  }
  root.Film = { create: create, PAD: PAD };
})(window);
