// ---------- furniture for the maps inside buildings ----------
// Drawn around the middle of the thing. Things that stand against a wall have their back at the top before turning.
const PROP_MADE = { aisle: 'wood', booth: 'wood', counter: 'wood', stool: 'wood', rtable: 'wood', longtable: 'wood', keg: 'wood', wardrobe: 'wood', desk: 'wood', bench: 'wood', pew: 'wood', workbench: 'wood', stall: 'wood', mstall: 'cloth', hull: 'wood', stage: 'wood', coffin: 'wood', lectern: 'wood', board: 'pale', hearth: 'stone', oven: 'stone', forge: 'stone', anvil: 'stone', millstone: 'stone', golem: 'stone', strongbox: 'stone', gear: 'gold', still: 'gold', bell: 'gold', telescope: 'gold', candles: 'gold', cushions: 'cloth', rug: 'cloth', roll: 'cloth', dummy: 'cloth', sack: 'pale', rack: 'wood', cage: 'stone', globe: 'pale', pipes: 'stone', coil: 'pale', cannon: 'stone', web: 'pale', cauldron: 'stone', hook: 'pale', crystal: 'crystal', circle: 'pale', mirror: 'glass', plant: 'leaf', vines: 'leaf', pit: 'sand' };
Object.assign(PROP_STUFF, PROP_MADE); Object.assign(STUFF, { crystal: ['roofs', 3], glass: ['shallow'], leaf: ['leaf', 0], sand: ['farm', 0] });
const ring = (g, x, y, s, fill) => { g.beginPath(); g.arc(x, y, s, 0, 7); g.fillStyle = fill || INK.paper; g.fill(); g.strokeStyle = INK.ink; g.stroke(); };
const dot = (g, x, y, s) => { g.beginPath(); g.arc(x, y, s, 0, 7); g.fillStyle = INK.ink; g.fill(); };
const line = (g, ...p) => { g.strokeStyle = INK.ink; g.beginPath(); for (let i = 0; i < p.length; i += 4) { g.moveTo(p[i], p[i + 1]); g.lineTo(p[i + 2], p[i + 3]); } g.stroke(); };
const turned = (g, i) => g.rotate(i.rot * 1.5708);
Object.assign(PROPS, {
  counter(g, P, i) { const w = i.w * P; g.lineWidth = 2.2; box(g, -w / 2 + 2, -P * .24, w - 4, P * .48); g.lineWidth = 1; line(g, -w / 2 + 2, P * .1, w / 2 - 2, P * .1); for (let k = 0; k < i.w; k++) if ((k + i.v) % 3 === 0) ring(g, -w / 2 + (k + .5) * P, -P * .06, P * .09); },
  aisle(g, P, i) { const w = i.w * P; g.lineWidth = 2; box(g, -w / 2 + 3, -P * .24, w - 6, P * .48); g.lineWidth = 1; line(g, -w / 2 + 3, 0, w / 2 - 3, 0); for (let x = -w / 2 + P * .25; x < w / 2 - 4; x += P * .2) line(g, x, -P * .24, x, P * .24); },
  booth(g, P, i) { turned(g, i); const d = Math.min(i.w, i.h) * P; for (const s of [-1, 1]) { g.lineWidth = 2; box(g, s < 0 ? -P * 1.44 : P * .7, -d / 2 + 3, P * .74, d - 6, INK.ground ? '#a8483c' : INK.paper); box(g, s < 0 ? -P * 1.46 : P * 1.26, -d / 2 + 2, P * .2, d - 4); if (d > P * 1.5) { g.lineWidth = 1; line(g, s < 0 ? -P * 1.26 : P * .7, 0, s < 0 ? -P * .7 : P * 1.26, 0); } } g.lineWidth = 2; box(g, -P * .5, -d / 2 + 4, P, d - 10); g.lineWidth = 1; ring(g, -P * .24, -d * .18, P * .08); ring(g, P * .2, d * .12, P * .08); ring(g, 0, -d * .02, P * .05, INK.ground ? '#f2b632' : INK.paper); },
  stool(g, P) { g.lineWidth = 1.6; ring(g, 0, -P * .12, P * .15); },
  rtable(g, P) { g.lineWidth = 1.5; for (const a of [.6, 2.2, 3.8, 5.3]) ring(g, Math.cos(a) * P * .48, Math.sin(a) * P * .48, P * .13); g.lineWidth = 2; ring(g, 0, 0, P * .36); g.lineWidth = 1; ring(g, -P * .1, -P * .06, P * .07); ring(g, P * .12, P * .08, P * .06); },
  longtable(g, P, i) { const w = i.w * P; g.lineWidth = 1.5; for (let k = 0; k < i.w * 2; k++) for (const s of [-1, 1]) ring(g, -w / 2 + (k + .5) * P / 2, s * P * .42, P * .11); g.lineWidth = 2; box(g, -w / 2 + 3, -P * .28, w - 6, P * .56); g.lineWidth = 1; line(g, -w / 2 + 3, 0, w / 2 - 3, 0); },
  keg(g, P, i) { turned(g, i); g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, P * .32, P * .42, 0, 0, 7); g.fillStyle = INK.paper; g.fill(); g.stroke(); g.lineWidth = 1.2; line(g, -P * .28, -P * .18, P * .28, -P * .18, -P * .28, P * .18, P * .28, P * .18); dot(g, 0, P * .42, P * .06); },
  wardrobe(g, P, i) { turned(g, i); g.lineWidth = 2; box(g, -P * .42, -P * .46, P * .84, P * .5); g.lineWidth = 1.2; line(g, 0, -P * .46, 0, P * .04); dot(g, -P * .07, P * .0, 1.8); dot(g, P * .07, P * .0, 1.8); },
  desk(g, P, i) { turned(g, i); g.lineWidth = 1.6; ring(g, 0, P * .3, P * .15); g.lineWidth = 2; box(g, -P * .44, -P * .4, P * .88, P * .52); g.lineWidth = 1; g.strokeRect(-P * .2, -P * .28, P * .26, P * .3); line(g, P * .18, -P * .25, P * .3, -P * .05); },
  bench(g, P, i) { turned(g, i); g.lineWidth = 2; box(g, -P * .44, -P * .36, P * .88, P * .28); },
  pew(g, P, i) { const w = i.w * P; if (i.rot && i.w * i.h === 1) g.rotate(i.rot * Math.PI / 2); g.lineWidth = 2; box(g, -w / 2 + 3, -P * .2, w - 6, P * .34); g.lineWidth = 1.2; line(g, -w / 2 + 3, P * .03, w / 2 - 3, P * .03); },
  workbench(g, P, i) { turned(g, i); g.lineWidth = 2.2; box(g, -P * .46, -P * .42, P * .92, P * .56); g.lineWidth = 1.5; line(g, -P * .3, -P * .3, -P * .08, -P * .02, P * .1, -P * .05, P * .32, -P * .05, P * .1, -P * .28, P * .1, -P * .05); dot(g, -P * .3, -P * .3, 2.6); },
  stall(g, P, i) { turned(g, i); if (longOf(i) > 1) { g.scale(1, 1.96); } g.lineWidth = 3; line(g, -P * .5, -P * .5, -P * .5, P * .5, P * .5, -P * .5, P * .5, P * .5); g.lineWidth = 1.2; for (let k = 0; k < 7; k++) line(g, (hash01(7, k, i.x) - .5) * P * .8, -P * .2 + hash01(8, k, i.y) * P * .5, (hash01(9, k, i.x) - .5) * P * .8, -P * .2 + hash01(10, k, i.y) * P * .5); g.lineWidth = 1.6; box(g, -P * .4, -P * .46, P * .8, P * .18); },
  mstall(g, P, i) { const w = i.w * P; g.lineWidth = 2; box(g, -w / 2 + 2, -P * .46, w - 4, P * .92); const n = 8, k = (w - 4) / n; if (i.cloth && INK.ground) { g.fillStyle = '#fbf6e9'; g.fillRect(-w / 2 + 2, -P * .46, w - 4, P * .62); } g.fillStyle = i.cloth && INK.ground ? i.cloth : INK.ink; g.globalAlpha = INK.ground ? i.cloth ? .85 : .28 : .8; for (let q = i.v % 2; q < n; q += 2) g.fillRect(-w / 2 + 2 + q * k, -P * .46, k, P * .62); g.globalAlpha = 1; g.lineWidth = 1.3; line(g, -w / 2 + 2, P * .16, w / 2 - 2, P * .16); for (let q = 0; q < 5; q++) ring(g, -w / 2 + (q + .7) * w / 5.6, P * .3, P * .08); },
  hull(g, P, i) { const w = i.w * P / 2, h = i.h * P / 2; g.lineWidth = 3; g.fillStyle = INK.paper; g.strokeStyle = INK.ink; g.beginPath(); g.moveTo(0, -h); g.quadraticCurveTo(w * 1.3, -h * .3, w * .7, h * .9); g.lineTo(-w * .7, h * .9); g.quadraticCurveTo(-w * 1.3, -h * .3, 0, -h); g.closePath(); g.fill(); g.stroke(); g.save(); g.clip(); g.lineWidth = 2; for (let y = -h * .7; y < h; y += P * .6) line(g, -w, y, w, y); g.restore(); g.lineWidth = 3; line(g, 0, -h, 0, h * .9); },
  stage(g, P, i) { const w = i.w * P, h = i.h * P; g.lineWidth = 2.6; box(g, -w / 2 + 2, -h / 2 + 2, w - 4, h - 6); g.lineWidth = 1; for (let y = -h / 2 + P * .4; y < h / 2 - 6; y += P * .35) line(g, -w / 2 + 2, y, w / 2 - 2, y); g.lineWidth = 2; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) ring(g, s * (w / 2 - P * .14), -h / 2 + P * (.25 + k * .4), P * .12); },
  coffin(g, P, i) { turned(g, i); if (longOf(i) > 1) g.scale(1.25, 1.9); g.lineWidth = 2; g.fillStyle = INK.paper; g.strokeStyle = INK.ink; g.beginPath(); for (const q of [[-.14, -.46], [.14, -.46], [.28, -.2], [.16, .46], [-.16, .46], [-.28, -.2]]) g.lineTo(q[0] * P, q[1] * P); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 1.6; line(g, 0, -P * .34, 0, P * .1, -P * .1, -P * .2, P * .1, -P * .2); },
  lectern(g, P) { g.lineWidth = 2.2; box(g, -P * .34, -P * .24, P * .68, P * .48); g.lineWidth = 1.2; line(g, 0, -P * .24, 0, P * .24, -P * .24, -P * .1, -P * .08, -P * .1, P * .08, -P * .1, P * .24, -P * .1, -P * .24, P * .04, -P * .08, P * .04, P * .08, P * .04, P * .24, P * .04); },
  board(g, P, i) { turned(g, i); g.lineWidth = 2; box(g, -P * .46, -P * .48, P * .92, P * .3); g.lineWidth = 1; for (const x of [-.3, -.02, .22]) g.strokeRect(x * P, -P * .42, P * .18, P * .17); },
  hearth(g, P, i) { turned(g, i); g.lineWidth = 2.4; box(g, -P * .5, -P * .5, P, P * .62); box(g, -P * .3, -P * .36, P * .6, P * .48, INK.ink); g.fillStyle = stuff('gold'); g.beginPath(); g.moveTo(-P * .2, P * .08); g.quadraticCurveTo(-P * .2, -P * .12, 0, -P * .28); g.quadraticCurveTo(P * .02, -P * .08, P * .12, -P * .16); g.quadraticCurveTo(P * .24, 0, P * .18, P * .08); g.closePath(); g.fill(); },
  oven(g, P, i) { turned(g, i); g.lineWidth = 2.2; box(g, -P * .46, -P * .5, P * .92, P * .72); g.beginPath(); g.arc(0, P * .02, P * .24, Math.PI, 0); g.closePath(); g.fillStyle = INK.ink; g.fill(); g.lineWidth = 1.2; ring(g, -P * .22, -P * .34, P * .09); ring(g, P * .22, -P * .34, P * .09); },
  forge(g, P, i) { turned(g, i); g.lineWidth = 2.6; box(g, -P * .5, -P * .5, P, P * .86); g.lineWidth = 1.6; ring(g, 0, -P * .08, P * .28, INK.ink); for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(Math.cos(k * 1.05) * P * .14, -P * .08 + Math.sin(k * 1.05) * P * .14, P * .06, 0, 7); g.fillStyle = stuff('gold'); g.fill(); } },
  anvil(g, P, i) { g.rotate(i.v * .4); g.lineWidth = 2; g.fillStyle = INK.ground ? INK.paper : INK.ink; g.strokeStyle = INK.ink; g.beginPath(); for (const q of [[-.4, -.14], [.2, -.14], [.42, 0], [.2, .14], [-.4, .14]]) g.lineTo(q[0] * P, q[1] * P); g.closePath(); g.fill(); g.stroke(); },
  millstone(g, P) { g.lineWidth = 3; ring(g, 0, 0, P * 1.2); g.lineWidth = 1.4; for (let k = 0; k < 10; k++) { const a = k * .6283; line(g, Math.cos(a) * P * .3, Math.sin(a) * P * .3, Math.cos(a + .3) * P * 1.1, Math.sin(a + .3) * P * 1.1); } g.lineWidth = 2; ring(g, 0, 0, P * .26, INK.ink); },
  golem(g, P) { g.lineWidth = 2; box(g, -P * .46, -P * .12, P * .18, P * .34); box(g, P * .28, -P * .12, P * .18, P * .34); box(g, -P * .3, -P * .22, P * .6, P * .46); box(g, -P * .14, -P * .3, P * .28, P * .28); dot(g, -P * .05, -P * .16, 2); dot(g, P * .06, -P * .16, 2); },
  strongbox(g, P, i) { turned(g, i); g.lineWidth = 2.6; box(g, -P * .4, -P * .46, P * .8, P * .6); g.lineWidth = 1.6; ring(g, 0, -P * .16, P * .14); line(g, 0, -P * .28, 0, -P * .04, -P * .12, -P * .16, P * .12, -P * .16); },
  gear(g, P, i) { const s = P * (.3 + i.v * .04); g.lineWidth = 1.8; g.fillStyle = INK.paper; g.strokeStyle = INK.ink; g.beginPath(); for (let k = 0; k < 32; k++) { const a = k * .19635, q = k % 4 < 2 ? s * 1.22 : s * .92; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke(); ring(g, 0, 0, s * .35); },
  still(g, P, i) { turned(g, i); g.lineWidth = 2; ring(g, -P * .12, -P * .1, P * .32); ring(g, -P * .12, -P * .1, P * .12); g.beginPath(); g.moveTo(P * .04, -P * .1); g.bezierCurveTo(P * .5, -P * .5, P * .2, P * .2, P * .42, P * .24); g.stroke(); ring(g, P * .36, P * .32, P * .1); },
  bell(g, P) { g.lineWidth = 2.4; ring(g, 0, 0, P * .42); g.lineWidth = 1.4; ring(g, 0, 0, P * .28); dot(g, 0, 0, P * .09); line(g, -P * .5, 0, P * .5, 0); },
  telescope(g, P) { g.rotate(-.7); g.lineWidth = 2; line(g, 0, 0, -P * .2, P * .46, 0, 0, P * .2, P * .46); box(g, -P * .5, -P * .14, P * .5, P * .28); box(g, 0, -P * .1, P * .46, P * .2); },
  candles(g, P) { g.lineWidth = 1.6; for (const q of [[-.2, .08, .1], [.02, -.14, .12], [.22, .1, .09]]) { ring(g, q[0] * P, q[1] * P, q[2] * P); dot(g, q[0] * P, q[1] * P, 2); } },
  cushions(g, P, i) { g.lineWidth = 1.8; for (const q of [[-.24, -.1, .2], [.22, .14, -.3], [.16, -.28, .5]]) { g.save(); g.translate(q[0] * P, q[1] * P); g.rotate(q[2] + i.v); box(g, -P * .17, -P * .17, P * .34, P * .34); dot(g, 0, 0, 1.8); g.restore(); } },
  rug(g, P, i) { const w = i.w * P, h = i.h * P; g.globalAlpha = INK.ground ? .75 : 1; g.lineWidth = 2; box(g, -w / 2, -h / 2, w, h); g.globalAlpha = 1; g.lineWidth = 1.2; g.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10); g.beginPath(); g.moveTo(0, -h / 2 + 9); g.lineTo(w / 2 - 9, 0); g.lineTo(0, h / 2 - 9); g.lineTo(-w / 2 + 9, 0); g.closePath(); g.stroke(); for (let y = -h / 2 + 3; y < h / 2; y += 6) line(g, -w / 2 - 5, y, -w / 2, y, w / 2, y, w / 2 + 5, y); },
  roll(g, P, i) { turned(g, i); g.lineWidth = 1.8; for (const x of [-.3, 0, .3]) { box(g, (x - .12) * P, -P * .46, P * .24, P * .56); ring(g, x * P, P * .1, P * .12); dot(g, x * P, P * .1, 1.8); } },
  dummy(g, P) { g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, P * .34, P * .18, 0, 0, 7); g.fillStyle = INK.paper; g.fill(); g.strokeStyle = INK.ink; g.stroke(); ring(g, 0, 0, P * .13); },
  sack(g, P, i) { g.lineWidth = 1.9; for (const q of i.v % 2 ? [[-.16, -.1, .2], [.17, .02, .22]] : [[-.17, .1, .2], [.14, .14, .19], [0, -.16, .2]]) { ring(g, q[0] * P, q[1] * P, q[2] * P); line(g, (q[0] - .06) * P, (q[1] - .05) * P, (q[0] + .06) * P, (q[1] + .04) * P); } },
  rack(g, P, i) { turned(g, i); g.lineWidth = 2; box(g, -P * .46, -P * .48, P * .92, P * .16); g.lineWidth = 2.2; for (const x of [-.32, 0, .32]) { line(g, x * P, -P * .4, x * P, P * .22, (x - .08) * P, -P * .2, (x + .08) * P, -P * .2); } },
  cage(g, P, i) { turned(g, i); g.lineWidth = 2; box(g, -P * .42, -P * .42, P * .84, P * .84); g.lineWidth = 1.5; for (let k = -2; k <= 2; k++) line(g, k * P * .16, -P * .42, k * P * .16, P * .42); if (i.v % 2) { ring(g, 0, 0, P * .13); dot(g, -P * .04, -P * .03, 1.6); dot(g, P * .04, -P * .03, 1.6); } },
  globe(g, P) { g.lineWidth = 2; ring(g, 0, 0, P * .3); g.lineWidth = 1.1; g.beginPath(); g.ellipse(0, 0, P * .12, P * .3, .4, 0, 7); g.stroke(); line(g, -P * .28, -P * .08, P * .28, P * .1); },
  pipes(g, P, i) { turned(g, i); g.lineWidth = 1.8; for (const y of [-.42, -.22]) box(g, -P * .5, y * P, P, P * .13); box(g, -P * .2, -P * .48, P * .12, P * .46); g.lineWidth = 1.6; ring(g, P * .2, -P * .1, P * .15); line(g, P * .2, -P * .1, P * .28, -P * .18); },
  coil(g, P) { g.lineWidth = 1.7; ring(g, 0, 0, P * .36); for (const s of [.27, .18]) ring(g, 0, 0, P * s); g.beginPath(); g.moveTo(P * .34, P * .1); g.quadraticCurveTo(P * .5, P * .3, P * .3, P * .44); g.stroke(); },
  cannon(g, P, i) { turned(g, i); g.lineWidth = 2; for (const x of [-.34, .22]) box(g, x * P, P * .02, P * .12, P * .3, INK.ink); box(g, -P * .16, -P * .46, P * .32, P * .8); g.lineWidth = 1.4; line(g, -P * .16, -P * .3, P * .16, -P * .3, -P * .16, P * .12, P * .16, P * .12); dot(g, 0, -P * .46, P * .07); },
  web(g, P, i) { turned(g, i); g.translate(-P * .5, -P * .5); g.lineWidth = 1.1; g.strokeStyle = INK.ink; for (let k = 0; k < 4; k++) { const a = k * .5236; line(g, 0, 0, Math.cos(a) * P * .95, Math.sin(a) * P * .95); } for (const s of [.3, .55, .8]) { g.beginPath(); for (let k = 0; k < 4; k++) { const a = k * .5236, x = Math.cos(a) * P * s, y = Math.sin(a) * P * s; k ? g.quadraticCurveTo(Math.cos(a - .26) * P * s * .88, Math.sin(a - .26) * P * s * .88, x, y) : g.moveTo(x, y); } g.stroke(); } },
  cauldron(g, P) { g.lineWidth = 2.6; ring(g, 0, 0, P * .36); g.lineWidth = 1.5; ring(g, 0, 0, P * .27, INK.leaf ? INK.leaf[0] : INK.paper); for (const q of [[-.08, .04, .06], [.1, -.06, .08], [.04, .13, .04]]) ring(g, q[0] * P, q[1] * P, q[2] * P); },
  hook(g, P, i) { turned(g, i); g.lineWidth = 2; line(g, -P * .48, -P * .4, P * .48, -P * .4); for (const x of [-.25, .22]) { g.beginPath(); g.ellipse(x * P, -P * .06, P * .13, P * .28, 0, 0, 7); g.fillStyle = INK.paper; g.fill(); g.stroke(); line(g, x * P, -P * .2, x * P, P * .06); } },
  crystal(g, P, i) { g.rotate(i.v * .3 - .4); g.lineWidth = 1.8; g.strokeStyle = INK.ink; for (const q of [[-.2, .1, .7], [.2, .12, .65], [0, -.04, 1]]) { const x = q[0] * P, y = q[1] * P, s = q[2] * P * .42; g.fillStyle = INK.paper; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * .42, y - s * .3); g.lineTo(x + s * .3, y + s * .8); g.lineTo(x - s * .3, y + s * .8); g.lineTo(x - s * .42, y - s * .3); g.closePath(); g.fill(); g.stroke(); line(g, x, y - s, x, y + s * .7); } },
  circle(g, P, i) { const s = Math.min(i.w || 1, i.h || 1) * P * .46; g.lineWidth = 2; g.strokeStyle = INK.mark || INK.ink; for (const k of [1, .84]) { g.beginPath(); g.arc(0, 0, s * k, 0, 7); g.stroke(); } g.beginPath(); for (let k = 0; k <= 8; k++) { const a = k * 2.35619 - 1.5708; g.lineTo(Math.cos(a) * s * .84, Math.sin(a) * s * .84); } g.stroke(); },
  mirror(g, P, i) { turned(g, i); g.lineWidth = 2.2; box(g, -P * .4, -P * .48, P * .8, P * .2); g.lineWidth = 1.2; line(g, -P * .2, -P * .3, -P * .08, -P * .46, P * .04, -P * .3, P * .16, -P * .46); },
  plant(g, P, i) { g.lineWidth = 1.6; g.strokeStyle = INK.ink; g.fillStyle = INK.paper; for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * 1.047 + i.v * .3); g.beginPath(); g.ellipse(0, -P * .25, P * .1, P * .2, 0, 0, 7); g.fill(); g.stroke(); g.restore(); } ring(g, 0, 0, P * .13, stuff('wood')); },
  vines(g, P, i) { turned(g, i); g.lineWidth = 1.8; g.strokeStyle = INK.ink; g.beginPath(); g.moveTo(-P * .5, -P * .42); g.bezierCurveTo(-P * .2, -P * .1, P * .1, -P * .6, P * .5, -P * .3); g.moveTo(-P * .1, -P * .36); g.quadraticCurveTo(-P * .2, 0, P * .05, P * .2); g.stroke(); g.lineWidth = 1.2; for (const q of [[-.34, -.26], [-.12, -.12], [.12, -.38], [.34, -.3], [-.06, .12], [.06, .22]]) { g.beginPath(); g.ellipse(q[0] * P, q[1] * P, P * .1, P * .06, q[0] * 3, 0, 7); g.fillStyle = INK.paper; g.fill(); g.stroke(); } },
  pit(g, P, i) { g.lineWidth = 5; g.beginPath(); g.ellipse(0, 0, i.w * P / 2, i.h * P / 2, 0, 0, 7); g.fillStyle = INK.paper; g.globalAlpha = .8; g.fill(); g.globalAlpha = 1; g.strokeStyle = INK.ink; g.stroke(); g.lineWidth = 1.4; g.beginPath(); g.ellipse(0, 0, i.w * P / 2 - 7, i.h * P / 2 - 7, 0, 0, 7); g.stroke(); g.globalAlpha = .4; for (let k = 0; k < 60; k++) { const a = hash01(71, k, 1) * 6.283, s = Math.sqrt(hash01(72, k, 1)) * .88; dot(g, Math.cos(a) * s * i.w * P / 2, Math.sin(a) * s * i.h * P / 2, 1.3); } g.globalAlpha = 1; }
});

// ---------- chamber event storytelling props ----------
Object.assign(PROP_STUFF, { column: 'stone', dais: 'stone', banner: 'cloth', barricade: 'wood', bedroll: 'cloth', plinth: 'stone', chalk: 'pale', tracks: 'pale', torch: 'gold', glowshroom: 'leaf' });
Object.assign(PROPS, {
  column(g, P) { g.lineWidth = 2.2; box(g, -P * .36, -P * .36, P * .72, P * .72); g.beginPath(); g.arc(0, 0, P * .26, 0, 7); g.lineWidth = 2; g.stroke(); },
  dais(g, P, i) {
    const w = (i.w || 3) * P, h = (i.h || 2) * P;
    g.lineWidth = 2.2; box(g, -w / 2, -h / 2, w, h);
    g.lineWidth = 1.4; g.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12);
    g.lineWidth = 1;
    line(g, -w / 2, -h / 2, -w / 2 + 6, -h / 2 + 6, w / 2, -h / 2, w / 2 - 6, -h / 2 + 6, -w / 2, h / 2, -w / 2 + 6, h / 2 - 6, w / 2, h / 2, w / 2 - 6, h / 2 - 6);
  },
  banner(g, P, i) {
    turned(g, i); g.lineWidth = 2; g.strokeStyle = INK.ink;
    g.beginPath(); g.moveTo(-P * .36, -P * .38); g.lineTo(P * .36, -P * .38); g.stroke();
    g.beginPath(); g.moveTo(-P * .24, -P * .38); g.lineTo(P * .24, -P * .38); g.lineTo(P * .24, P * .26); g.lineTo(0, P * .06); g.lineTo(-P * .24, P * .26); g.closePath();
    g.fillStyle = INK.paper; g.fill(); g.stroke();
    g.lineWidth = 1.2; line(g, 0, -P * .28, 0, -P * .02, -P * .11, -P * .15, P * .11, -P * .15);
  },
  barricade(g, P, i) {
    g.rotate(i.rot * 1.5708 + .25); g.lineWidth = 2;
    box(g, -P * .44, -P * .18, P * .88, P * .26);
    g.lineWidth = 1.5;
    line(g, -P * .38, -P * .18, -P * .24, -P * .36, 0, -P * .18, .08 * P, -P * .38, P * .34, -P * .18, P * .24, -P * .35);
    g.lineWidth = 1.1; line(g, -P * .44, -P * .05, P * .44, -P * .05);
  },
  bedroll(g, P, i) {
    turned(g, i); g.lineWidth = 1.8;
    box(g, -P * .24, -P * .4, P * .48, P * .8);
    g.lineWidth = 1.3; g.beginPath(); g.ellipse(0, -P * .28, P * .22, P * .1, 0, 0, 7); g.fillStyle = INK.paper; g.fill(); g.stroke();
    line(g, -P * .24, -P * .1, P * .24, -P * .1);
  },
  plinth(g, P) {
    g.lineWidth = 2; box(g, -P * .32, -P * .32, P * .64, P * .64);
    g.lineWidth = 1.3; g.strokeRect(-P * .2, -P * .2, P * .4, P * .4);
    dot(g, 0, 0, P * .07);
  },
  chalk(g, P) {
    g.save(); g.strokeStyle = INK.ink; g.globalAlpha = .58; g.lineWidth = 1.3; g.setLineDash([3, 3]);
    g.strokeRect(-P * .34, -P * .28, P * .36, P * .26);
    g.strokeRect(P * .02, -P * .12, P * .3, P * .32);
    line(g, -P * .16, -P * .02, -P * .16, P * .26, -P * .16, P * .26, P * .02, P * .1);
    g.setLineDash([]); g.restore();
  },
  tracks(g, P, i) {
    g.save(); g.rotate(i.rot * 1.5708); g.fillStyle = INK.ink; g.globalAlpha = .48;
    for (const [x, y] of [[-.26, -.12], [-.06, .1], [.14, -.1], [.32, .12]]) {
      g.beginPath(); g.ellipse(x * P, y * P, P * .09, P * .05, 0, 0, 7); g.fill();
    }
    g.restore();
  },
  torch(g, P) {
    g.lineWidth = 1.8; g.strokeStyle = INK.ink;
    ring(g, 0, 0, P * .17, INK.paper);
    dot(g, 0, 0, P * .07);
  },
  glowshroom(g, P, i) {
    // a clump of three mushrooms with pale caps; the glow itself is drawn live
    g.rotate((i.v || 0) * 1.3); g.lineWidth = 1.5; g.strokeStyle = INK.ink;
    for (const [x, y, s] of [[-.2, .12, .8], [.16, .06, 1], [-.02, -.2, .65]]) {
      const X = x * P * 1.25, Y = y * P * 1.25, w = P * .25 * s;
      g.fillStyle = INK.paper; g.beginPath(); g.rect(X - w * .22, Y - w * .1, w * .44, w * .9); g.fill(); g.stroke();
      g.fillStyle = glowCap(); g.beginPath(); g.ellipse(X, Y - w * .1, w, w * .62, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      dot(g, X - w * .35, Y - w * .38, P * .022); dot(g, X + w * .3, Y - w * .32, P * .018);
    }
  }
});
