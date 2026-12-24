/* Made by tools/make-levels.js. See rules.js for the fields. */
var LEVELS = [
  {left:['banana'],stock:{grapes:5},clues:[{l:['banana'],r:['grapes','grapes'],t:0}],w:{banana:6,grapes:3}},
  {left:['pine','pine'],stock:{berry:5},clues:[{l:['pine'],r:['berry','berry'],t:0}],w:{pine:8,berry:4}},
  {left:['melon'],stock:{berry:5},clues:[{l:['melon'],r:['pear','pear'],t:0},{l:['pear'],r:['berry','berry'],t:0}],w:{melon:8,pear:4,berry:2}},
  {left:['pine'],stock:{apple:5},clues:[{l:['pine'],r:['melon','apple'],t:0},{l:['melon'],r:['apple','apple'],t:0}],w:{pine:6,melon:4,apple:2}},
  {left:['melon'],stock:{lemon:5,berry:5},clues:[{l:['melon'],r:['banana','lemon'],t:0},{l:['banana'],r:['berry','berry'],t:0}],w:{melon:7,banana:4,lemon:3,berry:2}},
  {left:['apple'],stock:{grapes:5},clues:[{l:['apple','apple'],r:['pine'],t:0},{l:['pine'],r:['grapes','grapes','grapes','grapes'],t:0}],w:{apple:4,pine:8,grapes:2}},
  {left:['melon'],stock:{pear:5},clues:[{l:['melon'],r:['pear','apple'],t:0},{l:['pear','pear'],r:['apple'],t:0}],w:{melon:6,pear:2,apple:4}},
  {left:['berry'],stock:{w1:2,w2:2,w5:2},clues:[{l:['grapes'],r:['w5'],t:0},{l:['grapes','grapes'],r:['berry','w1'],t:0}],w:{grapes:5,berry:9}},
  {left:['grapes'],stock:{w1:2,w2:2,w5:2},clues:[{l:['grapes','grapes'],r:['lemon','w5'],t:0},{l:['lemon'],r:['grapes','w2'],t:0}],w:{lemon:9,grapes:7}},
  {left:['melon','melon'],stock:{w1:2,w2:2,w5:2},clues:[{l:['grapes'],r:['w5'],t:0},{l:['grapes'],r:['melon','w1'],t:0}],w:{melon:4,grapes:5}},
  {left:['lemon','melon'],stock:{w1:2,w2:2,w5:2},clues:[{l:['pine','pine'],r:['melon','w2','w5'],t:0},{l:['melon'],r:['pine','w1'],t:0},{l:['lemon'],r:['w5'],t:0}],w:{lemon:5,pine:8,melon:9}},
  {left:['apple','berry'],stock:{w1:2,w2:2,w5:2},clues:[{l:['apple'],r:['w2','w5'],t:0},{l:['melon','melon','melon'],r:['apple','w2'],t:0},{l:['apple','melon'],r:['berry','w2'],t:0}],w:{apple:7,berry:8,melon:3}},
  {left:['apple'],stock:{w1:2,w2:2,w5:2},clues:[{l:['lemon'],r:['w5'],t:0},{l:['apple'],r:['banana','w5'],t:0},{l:['lemon','lemon'],r:['banana','w1','w5'],t:0}],w:{apple:9,banana:4,lemon:5}},
  {left:['berry','pine'],stock:{w1:2,w2:2,w5:2},clues:[{l:['berry'],r:['grapes','w1','w2'],t:0},{l:['berry'],r:['w1','w2','w5'],t:0},{l:['grapes','grapes','grapes'],r:['berry','pine'],t:0}],w:{berry:8,pine:7,grapes:5}},
  {left:['banana'],stock:{w1:2,w2:2,w5:2},clues:[{l:['banana','melon'],r:['w1','w5','w5'],t:0},{l:['pear','pear'],r:['banana','melon','w5'],t:0},{l:['pear'],r:['melon','w1'],t:0}],w:{melon:7,banana:4,pear:8}},
  {left:['melon','melon'],stock:{w1:2,w2:2,w5:2},clues:[{l:['melon','melon'],r:['w2'],t:-1},{l:['melon','melon'],r:['w5'],t:1}],w:{melon:2}},
  {left:['banana','banana'],stock:{w1:2,w2:2,w5:2},clues:[{l:['banana'],r:['w2','w5'],t:1},{l:['banana'],r:['w5'],t:-1}],w:{banana:6}},
  {left:['berry','berry'],stock:{w1:2,w2:2,w5:2},clues:[{l:['berry'],r:['w5'],t:1},{l:['berry','berry'],r:['w2','w5'],t:-1}],w:{berry:4}},
  {left:['banana','banana'],stock:{w1:2,w2:2,w5:2},clues:[{l:['banana'],r:['w2','w2'],t:1},{l:['banana','banana'],r:['w5'],t:-1}],w:{banana:3}},
  {left:['apple'],stock:{w1:2,w2:2,w5:2},clues:[{l:['apple','berry'],r:['w2','w5','w5'],t:1},{l:['apple','apple'],r:['berry','w1'],t:0},{l:['apple'],r:['w1','w2'],t:-1}],w:{apple:4,berry:7}},
  {left:['berry'],stock:{w1:2,w2:2,w5:2},clues:[{l:['berry'],r:['pear','w2'],t:1},{l:['pear'],r:['berry'],t:1},{l:['berry','pear','pear'],r:['w2','w5'],t:0}],w:{pear:2,berry:3}},
  {left:['lemon'],stock:{w1:2,w2:2,w5:2},clues:[{l:['pear','pear'],r:['lemon','w1'],t:0},{l:['pear','pear','pear'],r:['w5'],t:-1},{l:['pear','pear'],r:['w5'],t:1}],w:{pear:2,lemon:3}},
  {left:['apple'],stock:{w1:2,w2:2,w5:2},clues:[{l:['apple','banana','banana'],r:['w5'],t:-1},{l:['banana','banana','banana'],r:['apple','w1','w1'],t:0},{l:['apple','banana'],r:['w2','w2','w5'],t:1}],w:{banana:2,apple:4}},
  {left:['pear'],stock:{w1:2,w2:2,w5:2},clues:[{l:['pear','pear'],r:['grapes','w1','w5'],t:1},{l:['pear','pear'],r:['w5'],t:-1},{l:['grapes'],r:['w2'],t:0}],w:{pear:3,grapes:2}},
  {left:['lemon','melon'],stock:{berry:5,grapes:5},clues:[{l:['melon','melon'],r:['berry','grapes'],t:0},{l:['grapes','melon','melon'],r:['berry','berry','lemon'],t:0},{l:['berry','berry','melon'],r:['grapes','grapes'],t:0}],w:{berry:3,lemon:7,grapes:5,melon:4}},
  {left:['berry'],stock:{lemon:5,banana:5,melon:5},clues:[{l:['berry','melon'],r:['banana','banana'],t:0},{l:['lemon'],r:['berry','melon','melon'],t:0},{l:['lemon','melon'],r:['banana','berry'],t:0}],w:{lemon:7,banana:3,melon:1,berry:5}},
  {left:['grapes','lemon'],stock:{melon:5,banana:5},clues:[{l:['banana','lemon'],r:['melon','melon'],t:0},{l:['melon'],r:['banana','banana','grapes'],t:0},{l:['banana'],r:['grapes','grapes'],t:0}],w:{grapes:1,melon:5,lemon:8,banana:2}},
  {left:['pear','pear'],stock:{grapes:5,lemon:5,melon:5},clues:[{l:['grapes'],r:['melon','melon','melon'],t:0},{l:['lemon'],r:['melon','pear'],t:0},{l:['grapes','grapes'],r:['lemon','pear'],t:0}],w:{grapes:6,pear:5,lemon:7,melon:2}},
  {left:['grapes','pear'],stock:{melon:5,pine:5},clues:[{l:['grapes','pine','pine'],r:['melon'],t:0},{l:['melon','pine','pine'],r:['grapes','grapes'],t:0},{l:['pear'],r:['grapes','grapes','pine'],t:0}],w:{pear:9,grapes:4,melon:6,pine:1}},
  {left:['apple','lemon'],stock:{grapes:5,melon:5},clues:[{l:['grapes','grapes'],r:['lemon','melon'],t:0},{l:['apple','melon'],r:['lemon','lemon'],t:0},{l:['lemon','lemon','melon'],r:['apple','apple'],t:0}],w:{apple:8,grapes:5,melon:4,lemon:6}}
];
// Only in expert mode, numbered on from LEVELS.
var EXTRA_LEVELS = [
  {left:['lemon'],stock:{w1:2,w2:2,w5:2},clues:[{l:['apple'],r:['w5'],t:1},{l:['berry'],r:['w2'],t:0},{l:['lemon'],r:['berry','w5'],t:-1},{l:['apple','berry','berry'],r:['lemon'],t:0}],w:{lemon:8,banana:9,apple:4,berry:2}},
  {left:['berry','lemon'],stock:{w1:2,w2:2,w5:2},clues:[{l:['apple','apple'],r:['berry','lemon'],t:0},{l:['apple','grapes'],r:['lemon'],t:0},{l:['apple'],r:['berry','w2'],t:-1},{l:['berry','grapes','lemon'],r:['w2','w5','w5'],t:1}],w:{berry:1,grapes:3,lemon:7,apple:4}},
  {left:['lemon','lemon'],stock:{w1:2,w2:2,w5:2},clues:[{l:['lemon','pear','pine'],r:['apple','w2'],t:0},{l:['lemon'],r:['pear'],t:-1},{l:['apple'],r:['pear','w1','w2'],t:0},{l:['lemon','pear','pear'],r:['apple','pine','w1'],t:-1}],w:{pear:2,pine:1,apple:5,lemon:4}},
  {left:['lemon'],stock:{melon:5,berry:5,banana:5,grapes:5},clues:[{l:['banana','berry'],r:['grapes'],t:0},{l:['grapes','melon'],r:['berry','berry','berry'],t:0},{l:['melon'],r:['berry','lemon'],t:0},{l:['banana','berry','grapes'],r:['lemon','lemon','lemon'],t:0}],w:{melon:9,berry:5,lemon:4,banana:1,grapes:6}},
  {left:['grapes','grapes'],stock:{melon:5,berry:5,banana:5,pine:5},clues:[{l:['banana','melon','melon'],r:['pine','pine'],t:0},{l:['banana','berry'],r:['melon','melon','pine'],t:0},{l:['berry','berry','grapes'],r:['banana','banana','melon'],t:0},{l:['berry','melon'],r:['banana'],t:0}],w:{grapes:9,melon:3,berry:5,banana:8,pine:7}},
  {left:['pine'],stock:{berry:5,banana:5,grapes:5,apple:5},clues:[{l:['banana','berry'],r:['apple'],t:0},{l:['banana'],r:['grapes','grapes'],t:0},{l:['apple','banana','berry'],r:['grapes','pine','pine'],t:0},{l:['berry','pine'],r:['banana'],t:0}],w:{berry:1,banana:8,grapes:4,apple:9,pine:7}}
];
if (typeof module !== 'undefined') { module.exports = LEVELS; LEVELS.EXTRA = EXTRA_LEVELS; }
