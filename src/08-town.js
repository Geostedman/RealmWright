// ---------- what makes a town more than houses on stones: sidewalks, carts, wells, awnings, flower boxes and washing over the lanes ----------
// The flat map draws them from above, and the server's walking view puts them in the streets. They come from the town's seed, so everybody sees the same ones
const TALL = .0046, CURB_Z = .00042;             // how tall a person is, and how high a sidewalk, in miles
const segLen = (x, y, q) => segDist(x, y, q[0], q[1], q[2], q[3]);
// everything solid in a town, sorted into squares so that only what is close has to be looked at
function townFloor(C) {
  if (C.floor) return C.floor; const Z = .06, cells = new Map(), put = (l, t, r, b, what) => { for (let i = Math.floor(l / Z); i <= Math.floor(r / Z); i++) for (let j = Math.floor(t / Z); j <= Math.floor(b / Z); j++) { const k = i + ',' + j; cells.has(k) ? cells.get(k).push(what) : cells.set(k, [what]); } };
  const poly = p => { if (!p || p.length < 3) return; const xs = p.map(v => v[0]), ys = p.map(v => v[1]); put(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), { p }); }, line = (q, w, k) => put(Math.min(q[0], q[2]) - w, Math.min(q[1], q[3]) - w, Math.max(q[0], q[2]) + w, Math.max(q[1], q[3]) + w, { q, w, k });
  for (const b of C.buildings) poly(b.p); for (const k of C.marks) poly(k.p); if (C.temple) poly(C.temple.p); if (C.castle) poly(C.castle.wall); for (const w of C.wall) line(w, .005, 'wall');
  for (const b of C.bridges) line(b, (b[4] || .024) / 2, 'deck'); for (const p of C.piers) line([...dockLand(C, p)[0], p.x2, p.y2], .007, 'deck');
  if (C.port) { const Y = C.port, P = (a, c) => [Y.x + Y.u[0] * a - Y.u[1] * c, Y.y + Y.u[1] * a + Y.u[0] * c]; line([...P(-.002, -Y.w + .02), ...P(-.002, Y.w - .02)], .026, 'deck'); for (const c of Y.docks) line([...P(.02, c), ...P(.148, c)], .008, 'deck'); line([...P(.02, Y.fish), ...P(.1235, Y.fish)], .0048, 'deck'); }
  if (C.fountain && C.R > .4) line([...C.fountain, ...C.fountain], .0155 * (C.R > 1 ? 1.3 : 1.1), 'wall'); for (const [x, y, u, v, w] of ownBlocks(C)) line([x, y, u, v], w, 'wall'); for (const q of C.stairs2 || []) if (!q.gate) line(q.s, q.w / 2 + .0006, 'wall'); return C.floor = { Z, cells };
}
function freeAt(C, x, y) {
  if (Hypot(x, y) > C.R * 1.5) return false; const F = townFloor(C), l = F.cells.get(Math.floor(x / F.Z) + ',' + Math.floor(y / F.Z)) || []; let deck = false;
  for (const o of l) { if (o.p) { if (inPoly(o.p, x, y)) return false; } else if (segLen(x, y, o.q) < o.w) { if (o.k === 'wall') return false; deck = true; } } return deck || C.dry(x, y);
}
// the closest open ground, looking outwards
function freeNear(C, x, y) { for (let k = 0; k < 400; k++) { const a = k * 2.4, d = Math.sqrt(k) * .004, q = [x + Cos(a) * d, y + Sin(a) * d]; if (freeAt(C, ...q)) return q; } return [x, y]; }
const walkStart = C => C.begin || (C.begin = freeNear(C, ...(C.fountain ? [C.fountain[0], C.fountain[1] + .034] : C.mains[0] ? C.mains[0][0] : [0, 0])));
function builtAt(C, x, y) { const F = townFloor(C); for (const o of F.cells.get(Math.floor(x / F.Z) + ',' + Math.floor(y / F.Z)) || []) if (o.p ? inPoly(o.p, x, y) : o.k === 'wall' && segLen(x, y, o.q) < o.w) return true; return false; }
const BITS = {   // name: [color, what it is made of]
  plank: ['#9a6f45', 'wood'], beam: ['#6f4c30', 'wood'], hoop: ['#5d6066', 'metal'], iron: ['#474b52', 'metal'], brass: ['#c2954a', 'metal'], copper: ['#b06b42', 'metal'], sack: ['#c9b083', 'cloth'], hay: ['#d9b85a', 'hair'], clay: ['#b9683f', 'plaster'], pale: ['#e6dcc4', 'plaster'], coal: ['#2b2a2d', 'stone'], slab: ['#8f8b84', 'stone'], moss: ['#6d7a55', 'stone'], bone: ['#e4dcc6', 'plain'], green: ['#5f8a45', 'leaf'], deep: ['#3f6640', 'leaf'], pink: ['#d9728f', 'leaf'], gold: ['#e8b93e', 'leaf'], blue: ['#4a78a8', 'cloth'], crimson: ['#a8433c', 'cloth'], violet: ['#6f5596', 'cloth'], fur: ['#8a6b4c', 'hair'], rope: ['#bfa06a', 'hair'], fish: ['#8fa5b0', 'scales'], cap: ['#c25a48', 'plain'], stalk: ['#e8dcc0', 'plain'], gem: ['#8f7be0', 'plain'], teal: ['#5fc0b8', 'plain']
};
const bitColor = (c, k) => { const b = BITS[c][0]; if (!INK.ground) { const [r, g, e] = rgbOf(b); return mixCol(INK.paper, INK.ink, .06 + (1 - (r * .3 + g * .6 + e * .1) / 255) * .5 + (1 - k) * .2); } return mixCol(b, INK.dark ? '#000000' : INK.ink, (1 - k) * .62); };
// Every thing: [half its width, half its depth, how to make it]. Sizes in body heights, a along the wall, c away from it
const keg = (o, a, c, z = 0, r = .2) => { o.r(a, c, r * .88, z, z + .08, 'plank', 9); o.r(a, c, r, z + .08, z + .42, 'plank', 9); o.r(a, c, r * .88, z + .42, z + .5, 'plank', 9); o.r(a, c, r * 1.05, z + .11, z + .15, 'hoop', 9); o.r(a, c, r * 1.05, z + .35, z + .39, 'hoop', 9); };
const crate = (o, a, c, s, z = 0, k = 'plank') => { o.b(a, c, s, s, z, z + s, k); o.b(a, c, s * 1.06, s * 1.06, z, z + s * .14, 'beam'); o.b(a, c, s * 1.06, s * 1.06, z + s * .86, z + s, 'beam'); };
const post = (o, h, glow, k = 'beam') => { o.r(0, 0, .12, 0, .1, 'slab', 7); o.r(0, 0, .045, .1, h, k, 6); o.b(0, 0, .2, .2, h, h + .04, k); o.b(0, 0, .15, .15, h + .04, h + .26, glow); o.s(0, 0, .17, h + .26, h + .42, k); };
const blooms = (o, a, c, r, z, ks) => { o.r(a, c, r, z, z + r * .7, 'green', 7); for (let i = 0; i < 5; i++) o.r(a + Cos(i * 1.3) * r * .62, c + Sin(i * 1.3) * r * .62, r * .26, z + r * .5, z + r * (.85 + i % 2 * .2), ks[i % ks.length], 5); };
const wheel = (o, a, c, r) => { o.w(a, c, r, .06, 'beam', 10); o.w(a, c, r * .8, .068, 'plank', 10); o.w(a, c, r * .25, .1, 'hoop', 6); };
const cart = (o, load) => { for (const s of [-1, 1]) wheel(o, .05, s * .36, .26); o.b(.05, 0, 1.05, .58, .34, .42, 'plank'); for (const s of [-1, 1]) { o.b(.05, s * .28, 1.05, .05, .42, .62, 'plank'); o.b(-.72, s * .2, .55, .05, .34, .4, 'beam'); } o.b(.56, 0, .05, .58, .42, .62, 'plank'); load(o); };
const goods = (o, ks) => { for (const s of [-.6, .6]) for (const c of [.06, .36]) o.b(s, c, .06, .06, 0, .4, 'beam'); o.b(0, .21, 1.4, .46, .4, .46, 'plank'); ks.forEach((k, i) => { const a = -.5 + i * .5; o.b(a, .21, .4, .34, .46, .53, 'beam'); for (let j = 0; j < 4; j++) o.r(a - .1 + j % 2 * .2, .13 + (j >> 1) * .16, .08, .53, .63, k, 6); }); };
const rack = (o, ks) => { for (const s of [-.6, .6]) o.b(s, 0, .06, .06, 0, 1.1, 'beam'); o.b(0, 0, 1.3, .05, 1.05, 1.11, 'beam'); ks.forEach((k, i) => o.b(-.38 + i * .38, 0, .3, .07, .42 + i % 2 * .1, 1.06, k)); };
const STUFF_OUT = {
  lanternpole: [.15, .15, o => { o.r(0, 0, .13, 0, .1, 'slab', 7); o.r(0, 0, .045, .1, 2.62, 'beam', 6); o.b(0, 0, .74, .045, 2.12, 2.17, 'beam'); for (const e of [-.31, .31]) { o.b(e, 0, .02, .02, 2.02, 2.12, 'iron'); o.s(e, 0, .085, 1.96, 2.04, 'iron'); o.b(e, 0, .1, .1, 1.79, 1.96, 'glow'); o.b(e, 0, .12, .12, 1.76, 1.79, 'iron'); } o.r(0, 0, .07, 2.62, 2.7, 'brass', 6); }],
  barrels: [.5, .26, o => { keg(o, -.22, 0); keg(o, .24, .03); }], stack: [.5, .28, o => { keg(o, -.24, 0); keg(o, .24, 0); keg(o, 0, 0, .5, .18); }],
  crates: [.55, .3, o => { crate(o, -.25, 0, .46); crate(o, .28, .02, .38); crate(o, -.2, 0, .32, .46); }], sacks: [.5, .28, o => { for (const [a, c, r, z] of [[-.25, 0, .22, 0], [.22, .02, .2, 0], [0, -.02, .19, .28]]) { o.r(a, c, r, z, z + .24, 'sack', 7); o.r(a, c, r * .55, z + .24, z + .34, 'sack', 6); } }],
  bench: [.62, .2, o => { for (const s of [-.45, .45]) o.b(s, 0, .09, .3, 0, .26, 'beam'); o.b(0, 0, 1.15, .34, .26, .32, 'plank'); o.b(0, -.15, 1.15, .05, .42, .6, 'plank'); }], cart: [.95, .42, o => cart(o, o => { for (const a of [-.2, .2]) crate(o, a, 0, .34, .42); })], haycart: [.95, .42, o => cart(o, o => { o.b(.05, 0, .92, .48, .42, .72, 'hay'); o.b(.05, 0, .6, .34, .72, .88, 'hay'); })],
  hay: [.45, .28, o => { o.b(0, 0, .8, .46, 0, .36, 'hay'); o.b(.05, 0, .6, .4, .36, .66, 'hay'); }], logs: [.6, .26, o => { for (let z = 0; z < 4; z++) for (let i = 0; i < 6 - z; i++) o.b((i - (5 - z) / 2) * .19, 0, .17, .42, z * .16, z * .16 + .15, (i + z) % 3 ? 'plank' : 'beam'); }],
  trough: [.6, .24, o => { o.b(0, 0, 1.1, .4, 0, .3, 'slab'); o.b(0, 0, .94, .26, .3, .31, 'water'); }], pots: [.5, .2, o => { for (const [a, r, k] of [[-.3, .14, 'pink'], [.02, .17, 'gold'], [.34, .13, 'crimson']]) { o.r(a, 0, r, 0, r * 1.5, 'clay', 8); blooms(o, a, 0, r * 1.15, r * 1.5, [k, 'pale']); } }],
  planter: [.65, .22, o => { o.b(0, 0, 1.2, .36, 0, .32, 'plank'); for (const a of [-.38, 0, .38]) blooms(o, a, 0, .2, .32, ['pink', 'gold', 'blue']); }], board: [.5, .14, o => { for (const s of [-.4, .4]) o.b(s, 0, .07, .07, 0, 1.15, 'beam'); o.b(0, 0, .9, .06, .5, 1.05, 'plank'); for (const [a, z] of [[-.22, .7], [.08, .62], [.28, .78]]) o.b(a, .04, .18, .02, z, z + .2, 'pale'); }],
  lamp: [.14, .14, o => post(o, 1.35, 'glow')], gaslamp: [.14, .14, o => post(o, 1.5, 'glow', 'iron')], runelamp: [.14, .14, o => { o.r(0, 0, .13, 0, .12, 'slab', 6); o.r(0, 0, .06, .12, 1.1, 'pale', 6); o.s(0, 0, .13, 1.16, 1.5, 'rift'); }], banner: [.2, .14, o => { o.r(0, 0, .1, 0, .08, 'slab', 7); o.r(0, 0, .035, .08, 1.7, 'beam', 5); o.b(0, .055, .4, .03, .85, 1.62, 'crimson'); o.b(0, .062, .14, .035, 1.1, 1.36, 'gold'); }],
  table: [.72, .3, o => goods(o, ['gold', 'cap', 'green'])], cloths: [.72, .16, o => rack(o, ['blue', 'crimson', 'gold'])],
  // dark places
  coffin: [.32, .3, o => { o.b(-.08, 0, .34, .2, 0, 1.05, 'beam'); o.b(-.08, .03, .26, .18, .06, .98, 'plank'); o.b(-.08, .13, .04, .02, .55, .85, 'iron'); o.b(-.08, .13, .16, .02, .7, .75, 'iron'); }], candles: [.35, .2, o => { o.b(0, 0, .6, .3, 0, .2, 'slab'); for (const [a, h] of [[-.2, .2], [-.04, .32], [.1, .16], [.22, .25]]) { o.r(a, 0, .045, .2, .2 + h, 'pale', 6); o.r(a, 0, .02, .2 + h, .27 + h, 'glow', 4); } }],
  cage: [.3, .28, o => { o.b(0, 0, .5, .5, 0, .06, 'iron'); for (const a of [-.22, -.07, .07, .22]) for (const c of [-.22, .22]) o.b(a, c, .03, .03, .06, .9, 'iron'); for (const c of [-.07, .07]) for (const a of [-.22, .22]) o.b(a, c, .03, .03, .06, .9, 'iron'); o.b(0, 0, .5, .5, .9, .96, 'iron'); o.r(0, 0, .1, .06, .2, 'bone', 6); }], graves: [.55, .18, o => { for (const [a, h] of [[-.32, .6], [.04, .45], [.36, .66]]) { o.b(a, 0, .26, .1, 0, h, 'moss'); o.b(a, 0, .16, .09, h, h + .08, 'moss'); } }], wreck: [.75, .4, o => { wheel(o, -.3, .3, .26); o.b(.1, 0, 1, .5, .1, .18, 'beam'); o.b(.5, 0, .05, .5, .18, .42, 'plank'); o.b(-.1, .22, .7, .05, .18, .36, 'plank'); }],
  // steam and magic
  pipes: [.42, .2, o => { for (const [a, h, k] of [[-.26, 1.5, 'copper'], [0, 1.15, 'brass'], [.26, 1.35, 'copper']]) { o.r(a, 0, .08, 0, h, k, 8); o.r(a, 0, .11, h * .5, h * .5 + .08, 'iron', 8); o.r(a, 0, .11, h, h + .07, 'iron', 8); } o.b(0, 0, .6, .07, .3, .38, 'brass'); }], boiler: [.4, .34, o => { o.r(0, 0, .32, .08, .95, 'copper', 11); o.r(0, 0, .34, .2, .26, 'iron', 11); o.r(0, 0, .34, .78, .84, 'iron', 11); o.r(0, 0, .22, .95, 1.08, 'copper', 10); o.r(0, 0, .08, 1.08, 1.6, 'iron', 7); o.b(0, .3, .2, .06, .34, .54, 'glow'); }], coal: [.45, .28, o => { o.r(0, 0, .38, 0, .16, 'coal', 8); o.r(.03, 0, .26, .16, .32, 'coal', 7); o.r(-.02, 0, .13, .32, .44, 'coal', 6); o.b(.3, .1, .05, .05, 0, .8, 'beam'); }], gears: [.45, .22, o => { for (const [a, r, z] of [[-.16, .26, 0], [.2, .2, 0], [-.14, .18, .1]]) { o.r(a, 0, r, z, z + .09, z ? 'brass' : 'copper', 12); o.r(a, 0, r * .3, z + .09, z + .13, 'iron', 6); } }],
  crystals: [.4, .26, o => { o.b(0, 0, .66, .4, 0, .12, 'slab'); for (const [a, c, r, h, k] of [[-.18, 0, .11, .7, 'rift'], [.06, .04, .14, 1, 'gem'], [.24, -.02, .08, .5, 'teal']]) { o.r(a, c, r, .12, h * .7, k, 5); o.s(a, c, r, h * .7, h, k); } }], orb: [.24, .24, o => { o.r(0, 0, .2, 0, .14, 'slab', 8); o.r(0, 0, .1, .14, .6, 'pale', 8); o.r(0, 0, .17, .6, .66, 'brass', 8); o.r(0, 0, .1, .66, .72, 'rift', 8); o.r(0, 0, .15, .72, .88, 'rift', 9); o.r(0, 0, .1, .88, .95, 'rift', 8); }],
  // by the sea
  ropes: [.45, .28, o => { for (const [a, r, z] of [[-.16, .24, 0], [-.16, .2, .1], [-.16, .23, .19], [.26, .16, 0], [.26, .15, .1]]) o.r(a, 0, r, z, z + .1, 'rope', 11); }], fish: [.72, .3, o => goods(o, ['fish', 'fish', 'cap'])], nets: [.72, .16, o => rack(o, ['rope', 'blue', 'rope'])], anchor: [.4, .16, o => { o.b(0, 0, .09, .09, .1, .95, 'iron'); o.b(0, 0, .5, .08, .78, .86, 'iron'); o.b(0, 0, .62, .1, .04, .15, 'iron'); for (const s of [-.3, .3]) o.b(s, 0, .09, .1, .1, .34, 'iron'); o.r(0, 0, .09, .95, 1.05, 'iron', 7); }],
  // the north
  furs: [.72, .16, o => rack(o, ['fur', 'pale', 'fur'])], runestone: [.3, .2, o => { o.b(0, 0, .5, .26, 0, .7, 'slab'); o.b(.02, 0, .4, .22, .7, 1.1, 'slab'); o.b(.02, 0, .24, .18, 1.1, 1.24, 'slab'); for (const z of [.3, .55, .8]) o.b(.02, .13, .18, .012, z, z + .1, 'crimson'); }], sled: [.75, .3, o => { for (const s of [-.2, .2]) o.b(0, s, 1.3, .06, 0, .08, 'beam'); o.b(.05, 0, 1.1, .5, .14, .2, 'plank'); o.b(.25, 0, .5, .4, .2, .44, 'fur'); o.r(-.2, 0, .14, .2, .5, 'sack', 7); }], brazier: [.22, .22, o => { for (const a of [.5, 2.6, 4.7]) o.b(Cos(a) * .12, Sin(a) * .12, .04, .04, 0, .5, 'iron'); o.r(0, 0, .2, .5, .62, 'iron', 8); o.r(0, 0, .14, .62, .68, 'coal', 7); o.s(0, 0, .11, .66, .95, 'glow'); }],
  // the desert
  urns: [.5, .22, o => { for (const [a, k, s] of [[-.28, 'clay', 1], [.04, 'pale', 1.2], [.34, 'clay', .8]]) { o.r(a, 0, .1 * s, 0, .08 * s, k, 9); o.r(a, 0, .17 * s, .08 * s, .38 * s, k, 9); o.r(a, 0, .08 * s, .38 * s, .5 * s, k, 8); o.r(a, 0, .11 * s, .5 * s, .54 * s, k, 8); } }], rugs: [.55, .26, o => { for (const [a, k] of [[-.32, 'crimson'], [-.1, 'violet'], [.12, 'gold'], [.34, 'blue']]) o.r(a, -.05, .09, 0, .95 - Math.abs(a) * .4, k, 8); }], cushions: [.6, .32, o => { o.b(0, 0, 1.1, .56, 0, .03, 'crimson'); o.b(-.3, 0, .32, .32, .03, .15, 'violet'); o.b(.28, .02, .32, .32, .03, .15, 'gold'); o.r(0, 0, .12, .03, .2, 'brass', 8); }], spices: [.72, .3, o => goods(o, ['gold', 'crimson', 'clay'])],
  // the fey
  shrooms: [.4, .26, o => { for (const [a, c, h, r] of [[-.2, 0, .75, .24], [.16, .05, .45, .18], [.3, -.06, .26, .11]]) { o.r(a, c, r * .32, 0, h, 'stalk', 7); o.r(a, c, r, h, h + r * .35, 'cap', 9); o.r(a, c, r * .66, h + r * .35, h + r * .65, 'cap', 8); } }], stump: [.36, .3, o => { o.r(0, 0, .28, 0, .4, 'beam', 9); o.r(0, 0, .22, .4, .42, 'pale', 9); o.r(.26, .08, .1, 0, .14, 'cap', 7); blooms(o, -.22, .12, .12, 0, ['blue', 'pale']); }], glowpod: [.2, .2, o => { o.r(0, 0, .05, 0, .9, 'deep', 6); o.r(0, 0, .16, .06, .1, 'green', 6); o.r(0, 0, .12, .9, .98, 'deep', 7); o.r(0, 0, .13, .98, 1.16, 'glow', 7); o.s(0, 0, .14, 1.16, 1.34, 'deep'); }],
  rubble: [.45, .28, o => { for (const [a, c, s] of [[-.2, 0, .34], [.16, .05, .26], [.02, -.08, .4], [.34, 0, .16]]) o.b(a, c, s, s * .8, 0, s * .7, 'slab'); }]
};
// what stands about in each mood. The first is the lamp of the place
const STREET_MOOD = {
  dark: 'lamp|coffin|candles|cage|graves|wreck|barrels|crates|sacks|logs|table', high: 'lamp|pots|planter|bench|banner|barrels|cart|haycart|table|cloths|board|pots', steam: 'gaslamp|pipes|boiler|coal|gears|crates|barrels|pipes|cart|board|table', magi: 'runelamp|crystals|orb|planter|crates|bench|crystals|banner|table|cloths', pirate: 'lamp|ropes|fish|nets|anchor|stack|barrels|crates|cart|ropes|table', norse: 'brazier|logs|furs|runestone|sled|stack|hay|logs|barrels|table|trough', desert: 'brazier|urns|rugs|cushions|spices|cloths|urns|sacks|crates|cart|trough', shadow: 'lamp|candles|cage|coffin|graves|crates|sacks|wreck|barrels|cloths', fey: 'glowpod|shrooms|stump|planter|pots|shrooms|crystals|bench|barrels|table'
};
const DARK_MOOD = /^(dark|shadow)$/;

// Everything along the house fronts of one town: [x, y, angle of the wall, half width, half depth, what it is]
const thingsKey = (C, poi) => [poi.id, C.stamp, world.doc.params.theme, SEASON, festNow(C.own) ? 'fest' : ''].join('|');
function streetThings(C, poi) { if (C.things && C.things.key === thingsKey(C, poi)) return C.things; for (const _ of thingsWork(C, poi)); return C.things; }
// trees, lamps, stalls and the fountain, which stand there already
function postsOf(C, poi) { const l = []; for (const q of citySolids(C, poi, world.doc.params.theme, world.T)) { if (q.r === .03 && C.fountain && dist(q.x, q.y, ...C.fountain) < .18 && q.h > .015) l.push([q.x, q.y, poi.kind === 'village' ? .0085 : .0155 * (poi.kind === 'capital' ? 1.3 : 1.1)]); else if (q.r === .012) l.push([q.x, q.y, .0062]); else if (q.mid) l.push([q.x, q.y, .0018]); } return l; }
function* thingsWork(C, poi) {
  const theme = world.doc.params.theme, key = thingsKey(C, poi); C.noCurb = poi.kind === 'village'; C.broken = !!poi.ruined; C.posts = postsOf(C, poi); C.walls = C.walls || wallGrid(C); yield; townFloor(C); yield; const r = makeRng(poi.seed + hashStr('street things')), kinds = poi.ruined ? ['rubble', 'rubble', 'graves', 'wreck'] : ownKinds(C, streetKinds(theme)), wides = ownWide(C, L(WIDE_OUT[theme] || WIDE_OUT.high)), out = { key, l: [], grid: new Map(), talk: [], stalls: [], lines: [], bits: [] }, small = L(theme === 'desert' ? 'stones' : theme === 'steam' ? 'stones|weeds|leaves' : SEASON === 'fall' ? 'leaves|leaves|tuft|weeds' : 'tuft|weeds|tuft|stones'); const T = TALL, most = C.own ? 6600 : 6000, home = walkStart(C), all = out.l;
  const clear = (x, y) => freeAt(C, x, y) && !ownKeep(C, x, y) && !C.bridges.some(b => segLen(x, y, b) < .02) && !(C.gates || []).some(g => dist(x, y, g[0], g[1]) < .03) && dist(x, y, ...home) > .014 && !(C.posts || []).some(p => dist(p[0], p[1], x, y) < p[2] + .004);
  const keep = it => { all.push(it); const R = Hypot(it[3], it[4]) + .001; for (let x = Math.floor((it[0] - R) / .02); x <= Math.floor((it[0] + R) / .02); x++) for (let y = Math.floor((it[1] - R) / .02); y <= Math.floor((it[1] + R) / .02); y++) { const k = x + ',' + y; out.grid.has(k) ? out.grid.get(k).push(it) : out.grid.set(k, [it]); } }, apart = (x, y, d) => !all.some(o => dist(o[0], o[1], x, y) < d + o[3]);
  // the middle of the main square belongs to people and the market. Carts keep to its edge
  const inner = (x, y) => !!C.plaza && poi.kind !== 'village' && inPoly(C.plaza, x, y) && C.plaza.every((q, i) => { const w = C.plaza[(i + 1) % C.plaza.length]; return segDist(x, y, q[0], q[1], w[0], w[1]) > .016; }), calm = L(DARK_MOOD.test(theme) ? 'candles|graves|bench' : theme === 'desert' ? 'cushions|bench|urns' : 'bench|planter|bench|planter|pots');
  // the market square: somebody behind every stall, somebody looking at the goods, their crates beside it, and people in groups
  if (C.plaza && !poi.ruined && C.fountain && poi.kind !== 'village') {
    const [fx, fy] = C.fountain; for (const q of C.solids || []) if (q.r === .012) { const a = Atan2(q.y - fy, q.x - fx), c = Cos(a), s = Sin(a), at = (u, v) => [q.x + u * c - v * s, q.y + u * s + v * c]; out.stalls.push([q.x, q.y, a]); out.talk.push([...at(.0051, r.range(-.001, .001)), a + 3.1416, 1]); if (r() < .75) out.talk.push([...at(-.0078, r.range(-.003, .003)), a]); if (r() < .3) out.talk.push([...at(-.0082, r.range(.0048, .006)), a - .3]); const k = r.pick(['crates', 'barrels', 'sacks']), p = at(.001, r() < .5 ? .0112 : -.0112); if (clear2(C, ...p)) keep([...p, a + 1.5708, STUFF_OUT[k][0] * T, STUFF_OUT[k][1] * T, k]); }
    const lawn = plazaGround(C, poi); if (lawn) plazaThings(C, poi, theme, clear, all, keep, out); yield;
    for (let i = 0; i < 70; i++) { const a = r() * 6.2832, d = lawn ? r.range(.05, .12) : r.range(.05, .17), x = fx + Cos(a) * d, y = fy + Sin(a) * d; if (![[0, 0], [.009, 0], [-.009, 0], [0, .009], [0, -.009]].every(o => clear(x + o[0], y + o[1])) || !apart(x, y, lawn ? .012 : .021) || lawn && i % 5 > 1 && pathGap(lawn, x, y) < .004) continue; if (i % 5 < 2) { const n = r.int(2, 3), t = r() * 6.28; for (let k = 0; k < n; k++) { const b = t + k / n * 6.2832; out.talk.push([x + Cos(b) * T * .5, y + Sin(b) * T * .5, b + 3.1416]); } all.push([x, y, 0, .003, .003, '']); } else { const k = r.pick(inner(x, y) ? calm : wides), [hw, hd] = STUFF_OUT[k]; keep([x, y, r() * 6.28, hw * T, hd * T, k, 1]); } }
  }
  yield* grandThings(C, poi, theme, clear, all, keep, out);
  const near = new Map(), spot = o => { for (let i = Math.floor((o[0] - .008) / .016); i <= Math.floor((o[0] + .008) / .016); i++) for (let j = Math.floor((o[1] - .008) / .016); j <= Math.floor((o[1] + .008) / .016); j++) { const k = i + ',' + j; near.has(k) ? near.get(k).push(o) : near.set(k, [o]); } }; all.forEach(spot);
  const taken = (x, y, W) => (near.get(Math.floor(x / .016) + ',' + Math.floor(y / .016)) || []).some(o => dist(o[0], o[1], x, y) < W + Math.max(o[3], o[4]) + .0004), open = (x, y) => freeAt(C, x, y) && !postAt(C, x, y) && !thingIn(out, x, y, .0008), quiet = (x, y) => dist(x, y, ...home) > .014 && !ownKeep(C, x, y) && !(C.gates || []).some(g => dist(x, y, g[0], g[1]) < .03) && !C.bridges.some(b => segLen(x, y, b) < .02);
  // along the house fronts, on both sides of the door. In a narrow lane only slim things, so there is always a way past them
  let lamp = 0, turn = 0; for (const b of r.shuffle(C.buildings.filter(b => b.p.length > 2 && !(poi.ruined && b.t < .4)))) { if (all.length >= most) break; if (++turn % 60 === 0) yield; for (const [p, , u, n, l, room] of frontsOf(C, b)) {
    if (l < .009 || room < .0072 || !quiet(p[0] + u[0] * l / 2, p[1] + u[1] * l / 2)) continue; const door = doorAt(l), at = (s, d) => [p[0] + u[0] * s + n[0] * d, p[1] + u[1] * s + n[1] * d], bare = poi.ruined ? .72 : b.shop ? .2 : .4; for (let k = r.int(0, 3); k > 0; k--) { const e = r.range(.02, .98) * l, d = r() < .6 ? curbDeep(room) + .0004 : .0003, q = at(e, d); if (freeAt(C, ...q)) out.bits.push([q[0], q[1], r() * 6.28, 0, 0, r.pick(small)]); }
    for (const [from, to] of door == null ? [[.0008, l - .0008]] : [[.0008, door - .0025], [door + .0025, l - .0008]]) for (let s = from + r() * .003; s < to - .0012;) {
      if (r() < bare) { s += r.range(.003, .009); continue; } const talk = !poi.ruined && r() < .1; let kind = '', W = .6 * T, D = .4 * T; if (!talk) { for (let k = 0; k < 4 && !kind; k++) { const o = !k && lamp % 5 === 0 && !poi.ruined ? kinds[0] : r.pick(kinds.slice(poi.ruined ? 0 : 1)), [w, d] = STUFF_OUT[o]; if (w * 2 * T <= to - s && d * 2 * T + .0058 <= room) { kind = o; W = w * T; D = d * T; } } if (!kind) { s += .003; continue; } lamp++; } else if (W * 2 > to - s || D * 2 + .0058 > room) { s += .003; continue; }
      const c = at(s + W, D + .0004), next = s + W * 2 + .0006 + r() * .0045; if (taken(c[0], c[1], Math.max(W, D) * .8) || !freeAt(C, ...at(s + W * .1, D * .2 + .0004)) || !freeAt(C, ...at(s + W * 1.9, D * .2 + .0004)) || ![-1, 0, 1].every(e => open(...at(s + W + W * e, D * 2 + .001)) && open(...at(s + W + W * e, D * 2 + .0046)))) { s = next; continue; }
      if (talk) { const z = at(s + W, D + .0012), g = .42 * T; out.talk.push([z[0] - u[0] * g, z[1] - u[1] * g, Atan2(u[1], u[0])], [z[0] + u[0] * g, z[1] + u[1] * g, Atan2(-u[1], -u[0])]); const o = [c[0], c[1], 0, W, D, '']; all.push(o); spot(o); } else { const o = [c[0], c[1], Atan2(n[1], n[0]) - 1.5708, W, D, kind]; keep(o); spot(o); } s = next;
    }
    // washing or little flags to the house across
    if (!poi.ruined && room < .021 && r() < .16) { const s = l * r.range(.2, .8); let k = room - .001; while (k < room + .004 && !builtAt(C, ...at(s, k))) k += .0003; const e = at(s, k + .0004), b2 = C.buildings.find(q => dist(q.m[0], q.m[1], ...e) < .04 && inPoly(q.p, ...e)); if (b2 && b2 !== b) { const z = Math.min(houseLow(b), houseLow(b2), .0095) - .0004; if (z > TALL * 1.5) out.lines.push([...at(s, 0), ...at(s, k), z, r() < .3 ? 1 : 0]); } }
  } }
  yield;
  // a bed of flowers round the trees of the avenue, and bigger things out in the wide streets
  const green = (x, y) => C.parks.some(q => inPoly(q, x, y)); if (poi.kind !== 'village' && !poi.ruined) { for (const q of C.posts || []) if (q[2] === .0018 && !green(q[0], q[1])) keep([q[0], q[1], 0, .37 * T, .37 * T, DARK_MOOD.test(theme) || theme === 'desert' || SEASON === 'winter' ? 'deadbed' : 'treebed']); }
  if (!poi.ruined) for (const m of C.mains) for (let i = 1, left = .02; i < m.length; i++) { const a = m[i - 1], b = m[i], d = dist(a[0], a[1], b[0], b[1]) || 1e-9, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; for (; left < d; left += r.range(.016, .034)) for (const side of [-1, 1]) {
    if (r() < .35) continue; const kind = r.pick(wides), [hw, hd] = STUFF_OUT[kind], W = hw * T, D = hd * T, off = side * r.range(.0085, .013), x = a[0] + u[0] * left - u[1] * off, y = a[1] + u[1] * left + u[0] * off, R = Math.max(W, D); if (inner(x, y) || !quiet(x, y) || taken(x, y, R) || !apart(x, y, R + .003) || (C.posts || []).some(q => dist(q[0], q[1], x, y) < q[2] + R + .005) || ![[0, 0], ...O8(8).map(o => [o[0] * (R + .0042), o[1] * (R + .0042)])].every(o => open(x + o[0], y + o[1]))) continue;
    const o = [x, y, Atan2(u[1], u[0]) + (side > 0 ? 3.1416 : 0) + r.range(-.08, .08), W, D, kind, 1]; keep(o); spot(o);
  } left -= d; }
  out.l = all.filter(o => o[5]); C.things = out;
}
const clear2 = (C, x, y) => [[0, 0], [.002, 0], [-.002, 0], [0, .002], [0, -.002]].every(o => freeAt(C, x + o[0], y + o[1]));
// lamps, trees and the fountain, sorted into squares
function postAt(C, x, y) {
  const l = C.posts; if (!l || !l.length) return false; let G = C.postGrid; if (!G || G.of !== l || G.n !== l.length) { G = C.postGrid = { of: l, n: l.length, m: new Map() }; for (const p of l) for (let i = Math.floor((p[0] - p[2]) / .02); i <= Math.floor((p[0] + p[2]) / .02); i++) for (let j = Math.floor((p[1] - p[2]) / .02); j <= Math.floor((p[1] + p[2]) / .02); j++) { const k = i + ',' + j; G.m.has(k) ? G.m.get(k).push(p) : G.m.set(k, [p]); } }
  const q = G.m.get(Math.floor(x / .02) + ',' + Math.floor(y / .02)); return !!q && q.some(p => dist(p[0], p[1], x, y) < p[2]);
}
// is something standing there? m: how much room a body needs beside it
const thingAt = (C, x, y, m) => !!C.things && thingIn(C.things, x, y, m);
function thingIn(th, x, y, m = .0007) { const l = th.grid.get(Math.floor(x / .02) + ',' + Math.floor(y / .02)); if (!l) return false; for (const [X, Y, a, w, d] of l) { const dx = x - X, dy = y - Y, c = Cos(a), s = Sin(a); if (Math.abs(dx * c + dy * s) < w + m && Math.abs(dy * c - dx * s) < d + m) return true; } return false; }
function thingSolid([x, y, a, , , kind], tone, big = 1) {
    const T = TALL * big, S = solidOf(x, y), c = Cos(a), s = Sin(a), P = (p, q) => [x + (p * c - q * s) * T, y + (p * s + q * c) * T]; S.bits = true; S.tone = tone;
    STUFF_OUT[kind][2]({ w: (p, q, r, d, k, n) => {   // a disc on its edge, standing on the ground
      const at = (i, e) => { const v = P(p + Cos(i / n * 6.2832) * r, q + e * d / 2); return [v[0], v[1], (.26 + Sin(i / n * 6.2832) * r) * T]; }; for (const e of [-1, 1]) solidFace(S, Array.from({ length: n }, (_, i) => at(i, e)), k, [-s * e, c * e, 0]); for (let i = 0; i < n; i++) { const b = (i + .5) / n * 6.2832; solidFace(S, [at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1)], k, [Cos(b) * c, Cos(b) * s, Sin(b)]); }
    }, b: (p, q, w, d, z0, z1, k) => { const v = P(p, q); solidBlock(S, slab(v[0], v[1], w * T, d * T, a), z0 * T, z1 * T, k); }, r: (p, q, r, z0, z1, k, n = 8) => { const v = P(p, q); solidBlock(S, ngon(v[0], v[1], r * T, n), z0 * T, z1 * T, k); }, s: (p, q, r, z0, z1, k) => { const v = P(p, q); solidSpire(S, ngon(v[0], v[1], r * T, 6), z0 * T, z1 * T, k); }, t: (p, q, r0, z0, r1, z1, k, n = 9) => { const v = P(p, q); solidRise(S, ngon(v[0], v[1], r0 * T, n), z0 * T, ngon(v[0], v[1], r1 * T, n), z1 * T, k, k); } }); return S;
}

Object.assign(BITS, { flag: ['#cfc4b0', 'flag'], kerb: ['#e6dfcf', 'flag'], boards: ['#96714d', 'floor'], beamed: ['#6f4c30', 'wood'], sandy: ['#d2b88a', 'flag'], sandkerb: ['#e6d3aa', 'flag'], mossy: ['#8d9a78', 'flag'], mosskerb: ['#b5bd9b', 'flag'], gloomy: ['#7d7a80', 'flag'], gloomkerb: ['#9a969c', 'flag'], soil: ['#6b5138', 'stone'], bush: ['#527a3d', 'leaf'] });
// [what the walk is laid with, its edge, 1 when it is planks across the way]
const CURB_MOOD = { pirate: ['boards', 'beamed', 1], norse: ['boards', 'beamed', 1], desert: ['sandy', 'sandkerb'], fey: ['mossy', 'mosskerb'], dark: ['gloomy', 'gloomkerb'], shadow: ['gloomy', 'gloomkerb'] };
Object.assign(STUFF_OUT, {
  baskets: [.5, .22, o => { for (const [a, r, k] of [[-.3, .17, 'gold'], [.04, .19, 'green'], [.36, .14, 'cap']]) { o.r(a, 0, r * .8, 0, .08, 'rope', 9); o.r(a, 0, r, .08, .24, 'rope', 9); for (let i = 0; i < 5; i++) o.r(a + Cos(i * 1.26) * r * .5, Sin(i * 1.26) * r * .5, .06, .22, .31, k, 6); } }],
  churns: [.36, .17, o => { for (const a of [-.18, .18]) { o.r(a, 0, .14, 0, .36, 'iron', 9); o.r(a, 0, .09, .36, .46, 'iron', 9); o.r(a, 0, .11, .46, .52, 'hoop', 9); } }],
  bucket: [.3, .15, o => { o.r(-.12, 0, .1, 0, .06, 'plank', 9); o.r(-.12, 0, .13, .06, .26, 'plank', 9); o.r(-.12, 0, .135, .17, .2, 'hoop', 9); o.b(.16, -.06, .04, .04, .1, .95, 'beam'); o.b(.16, -.06, .22, .09, 0, .12, 'hay'); }],
  ladder: [.28, .12, o => { for (const s of [-.16, .16]) o.b(s, -.03, .05, .05, 0, 1.5, 'plank'); for (let i = 0; i < 6; i++) o.b(0, -.03, .3, .035, .18 + i * .23, .22 + i * .23, 'beam'); }],
  bushes: [.55, .2, o => { for (const [a, r, h] of [[-.32, .19, .34], [.02, .2, .44], [.34, .17, .3]]) { o.r(a, 0, r, 0, h * .6, 'bush', 7); o.r(a, 0, r * .72, h * .6, h, 'bush', 7); } }],
  chairs: [.62, .27, o => { o.r(0, 0, .05, 0, .4, 'beam', 6); o.r(0, 0, .25, .4, .45, 'plank', 10); o.r(.06, .05, .05, .45, .56, 'clay', 7); o.r(-.09, -.03, .05, .45, .54, 'clay', 7); for (const s of [-.45, .45]) { o.r(s, 0, .14, .22, .27, 'plank', 8); for (const e of [-.07, .07]) o.b(s + e, 0, .04, .16, 0, .22, 'beam'); } }],
  hitch: [.6, .1, o => { for (const s of [-.5, .5]) o.b(s, 0, .09, .09, 0, .62, 'beam'); o.b(0, 0, 1.1, .06, .48, .55, 'plank'); }],
  grind: [.36, .24, o => { for (const s of [-.24, .24]) o.b(s, 0, .06, .32, 0, .36, 'beam'); o.b(0, 0, .52, .06, .3, .35, 'plank'); o.w(0, 0, .22, .1, 'slab', 12); }],
  barrow: [.62, .44, o => { for (const s of [-1, 1]) wheel(o, -.1, s * .32, .24); o.b(0, 0, 1.05, .56, .32, .4, 'plank'); for (const s of [-.48, .48]) for (const e of [-.24, .24]) o.b(s, e, .05, .05, .4, 1.28, 'beam'); for (let i = 0; i < 5; i++) o.b(-.44 + i * .22, 0, .22, .74, 1.28 + (i % 2 ? .004 : 0), 1.34, i % 2 ? 'pale' : 'crimson'); for (let i = 0; i < 5; i++) for (const e of [-.36, .36]) o.b(-.44 + i * .22, e, .22, .02, 1.16, 1.28, i % 2 ? 'pale' : 'crimson'); ['gold', 'green', 'cap', 'clay'].forEach((k, i) => { for (let j = 0; j < 4; j++) o.r(-.36 + i * .24 + (j % 2) * .09 - .04, -.1 + (j >> 1) * .2, .06, .4, .5, k, 6); }); }],
  well: [.42, .42, o => { o.r(0, 0, .4, 0, .34, 'slab', 11); o.r(0, 0, .3, .34, .345, 'water', 11); for (const s of [-.34, .34]) o.b(s, 0, .07, .07, .34, 1.15, 'beam'); o.b(0, 0, .74, .05, .9, .96, 'plank'); o.b(0, 0, .02, .02, .6, .9, 'rope'); o.r(0, 0, .08, .48, .62, 'plank', 8); o.s(0, 0, .56, 1.15, 1.5, 'cap'); }],
  statue: [.32, .32, o => { o.b(0, 0, .62, .62, 0, .12, 'slab'); o.b(0, 0, .46, .46, .12, .6, 'slab'); o.b(0, 0, .54, .54, .6, .67, 'slab'); o.r(0, 0, .17, .67, 1.05, 'moss', 8); o.r(0, 0, .12, 1.05, 1.36, 'moss', 8); o.r(0, 0, .16, 1.3, 1.42, 'moss', 8); o.r(0, 0, .085, 1.42, 1.6, 'moss', 8); o.b(.2, 0, .04, .04, .9, 1.75, 'moss'); }],
  signpost: [.16, .16, o => { o.r(0, 0, .13, 0, .1, 'slab', 7); o.b(0, 0, .07, .07, .1, 1.5, 'beam'); o.b(.2, 0, .46, .05, 1.24, 1.38, 'plank'); o.b(-.18, 0, .42, .05, 1.04, 1.17, 'plank'); }],
  treebed: [.36, .36, o => { for (const s of [-.33, .33]) { o.b(s, 0, .08, .74, 0, .15, 'slab'); o.b(0, s, .58, .08, 0, .15, 'slab'); } o.b(0, 0, .58, .58, 0, .09, 'soil'); for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; o.r(Cos(a) * .24, Sin(a) * .24, .06, .09, .2, ['pink', 'pale', 'gold'][i % 3], 5); } }],
  // small growth and litter that nobody bumps into
  tuft: [.1, .1, o => { for (const [a, c, h, t] of [[-.08, 0, .16, .05], [.02, .05, .22, .06], [.1, -.02, .14, .05], [-.01, -.07, .12, .05]]) o.s(a, c, t, 0, h, 'green'); }], weeds: [.1, .1, o => { for (const [a, c, h] of [[-.05, 0, .14], [.05, .03, .1]]) o.s(a, c, .05, 0, h, 'deep'); o.r(.12, .02, .035, .1, .15, 'gold', 5); o.b(.12, .02, .012, .012, 0, .1, 'deep'); }], stones: [.1, .1, o => { for (const [a, c, s] of [[-.07, 0, .06], [.05, .06, .045], [.08, -.05, .035]]) o.r(a, c, s, 0, s * .9, 'slab', 6); }], leaves: [.1, .1, o => { for (let i = 0; i < 6; i++) o.r(Cos(i * 2.4) * .05 * (i + 1), Sin(i * 2.4) * .05 * (i + 1), .035, 0, .012, i % 3 ? 'clay' : 'gold', 5); }],
  deadbed: [.36, .36, o => { for (const s of [-.33, .33]) { o.b(s, 0, .08, .74, 0, .15, 'slab'); o.b(0, s, .58, .08, 0, .15, 'slab'); } o.b(0, 0, .58, .58, 0, .09, 'soil'); }]
});
const COMMON_OUT = 'baskets|churns|bucket|ladder|hitch|grind', WARM_OUT = 'bushes|chairs|bushes|planter|pots';
const streetKinds = theme => L(STREET_MOOD[theme] || STREET_MOOD.high).concat(L(COMMON_OUT), DARK_MOOD.test(theme) || theme === 'desert' ? [] : L(WARM_OUT)), WIDE_OUT = { high: 'barrow|well|statue|bench|cart|signpost|barrow|planter|haycart', dark: 'statue|wreck|cage|signpost|well', shadow: 'statue|wreck|candles|signpost|well' };

// ----- the front of a house: how much room there is before each side of it -----
const curbGrid = C => { if (C.curbGrid) return C.curbGrid; const G = C.curbGrid = new Map(); for (const b of [...C.buildings, ...C.marks.filter(k => k.p && !k.own), ...C.temple ? [C.temple] : []]) { const xs = b.p.map(q => q[0]), ys = b.p.map(q => q[1]); for (let i = Math.floor((Math.min(...xs) - .006) / .04); i <= Math.floor((Math.max(...xs) + .006) / .04); i++) for (let j = Math.floor((Math.min(...ys) - .006) / .04); j <= Math.floor((Math.max(...ys) + .006) / .04); j++) { const k = i + ',' + j; G.has(k) ? G.get(k).push(b) : G.set(k, [b]); } } return G; };
const housesAt = (C, x, y) => curbGrid(C).get(Math.floor(x / .04) + ',' + Math.floor(y / .04)) || [];
function frontsOf(C, b) {                        // [a, b, along, outward, length, room]
  const M = C.fronts = C.fronts || new Map(); let l = M.get(b); if (l) return l; const p = wound(b.p), G = C.walls = C.walls || wallGrid(C);
  l = p.map((a, i) => { const e = p[(i + 1) % p.length], d = dist(a[0], a[1], e[0], e[1]) || 1e-9, u = [(e[0] - a[0]) / d, (e[1] - a[1]) / d], n = [u[1], -u[0]]; let room = .05; for (const t of [.12, .5, .88]) { const x = a[0] + u[0] * d * t, y = a[1] + u[1] * d * t; room = roomAhead(G, x + n[0] * .0002, y + n[1] * .0002, n, room); for (let k = .002; k < Math.min(room, .02); k += .003) if (!C.dry(x + n[0] * k, y + n[1] * k)) room = k - .002; } return [a, e, u, n, d, room]; }); M.set(b, l); return l;
}
// the outline of the walk around a house. Narrow alleys are paved from wall to wall
const curbDeep = g => g < .0055 ? g / 2 + .0003 : Math.min(.0042, g * .28);
function curbOf(C, b) {
  const M = C.curbs = C.curbs || new Map(); let v = M.get(b); if (v !== undefined) return v; const F = frontsOf(C, b), N = F.length, D = F.map(f => curbDeep(f[5])), h = hash01(41, Math.round(b.m[0] * 9999), Math.round(b.m[1] * 9999));
  if (b.far || C.noCurb || C.broken && h < .55) { M.set(b, null); return null; }
  const q = F.map((f, i) => { const g = F[(i + N - 1) % N], c = g[2][0] * f[2][1] - g[2][1] * f[2][0], A = f[0]; if (Math.abs(c) < .2) return [A[0] + f[3][0] * D[i], A[1] + f[3][1] * D[i]]; const o = D[(i + N - 1) % N], d = D[i], t = (d - o * (g[3][0] * f[3][0] + g[3][1] * f[3][1])) / (g[2][0] * f[3][0] + g[2][1] * f[3][1]); return [A[0] + g[3][0] * o + g[2][0] * clamp(t, -.009, .009), A[1] + g[3][1] * o + g[2][1] * clamp(t, -.009, .009)]; });
  v = { q, F, D, z: CURB_Z + h * .00003 }; M.set(b, v); return v;
}
function curbAt(C, x, y) { for (const b of housesAt(C, x, y)) { const v = curbOf(C, b); if (v && inPoly(v.q, x, y)) return CURB_Z; } return 0; }
// ----- on the walls: a step and an awning at the door, flowers under the windows, and washing over the lanes -----
// How high the walls of a house are. The first is the height towns were laid out with: what stands in the streets turns on it, so it stays.
// The second is how high they are built. A room inside is .0082 high, so even the smallest house must be well over the head of somebody at its door
const houseLow = b => clamp(Math.sqrt(Math.abs(polyArea(b.p))) * .34, .0045, .011) * (.8 + hash01(22, Math.round(b.m[0] * 9999), Math.round(b.m[1] * 9999)) * .5);
const houseTall = (b, st) => { const h = houseLow(b), k = st ? FOLK_TALL[st] : 1; return Math.max(h * k, .0073 + (h - .0036) * .62 * k); };
const doorAt = l => { const n = Math.min(8, Math.floor(l / .0065)); return n < 1 ? null : l * (((n >> 1) + .5) / n); };
function wallSolid(C, b, poi, theme, above) {   // above: seen on the flat map, where only the walls to the south show
  const S = solidOf(...b.m), h = houseTall(b), T = TALL, z = curbOf(C, b) ? CURB_Z : 0, dark = DARK_MOOD.test(theme), plain = !folkStyle(poi.folk); S.bits = true; S.wall = h; let done = 0;
  const cloth = C.own ? 'oa' + C.own.color : { pirate: 'blue', desert: 'violet', magi: 'violet', fey: 'teal', norse: 'blue', dark: 'iron', shadow: 'violet' }[theme] || ['crimson', 'blue', 'green'][Math.floor(hash01(43, Math.round(b.m[0] * 9999), 1) * 3)], F = frontsOf(C, b), best = F.reduce((m, f) => f[5] > m[5] ? f : m, F[0]);
  F.forEach((f, i) => {
    const [a, , u, n, l, room] = f, d = doorAt(l); if (d == null || room < .006 || above && n[1] < .2) return; const ang = Atan2(u[1], u[0]), P = (s, o) => [a[0] + u[0] * s + n[0] * o, a[1] + u[1] * s + n[1] * o], box = (s, o, w, e, z0, z1, c) => solidBlock(S, slab(...P(s, o), w, e, ang), z0, z1, c);
    if (plain && !above) box(d, .0005, .0036, .0011, 0, z + .0003, 'slab');
    if (!plain || h < .0064) return; const top = Math.min(h - .0004, .0078);
    if (b.shop && f === best && tradeHangs(C, b)) {                  // the awning, in stripes, on two rods
      const w = Math.min(.0095, l * .5), k = 6, low = top - .0011, out = .0034; for (let j = 0; j < k; j++) { const s0 = d - w / 2 + w * j / k, s1 = s0 + w / k, p = [[...P(s0, .0001), top], [...P(s1, .0001), top], [...P(s1, out), low], [...P(s0, out), low]], c = j % 2 ? 'pale' : cloth; S.faces.push({ p, c, n: [n[0] * .3, n[1] * .3, .95] }, { p: [[...P(s0, out), low], [...P(s1, out), low], [...P(s1, out), low - .00055], [...P(s0, out), low - .00055]], c, n: [n[0], n[1], 0] }); } done = 1;
    }
    if (dark || theme === 'steam') return; const N2 = Math.min(8, Math.floor(l / .0065)); for (let j = 0; j < N2; j++) { if (j === N2 >> 1 || hash01(44, Math.round(a[0] * 9999) + j, Math.round(a[1] * 9999)) > .34) continue; const s = l * (j + .5) / N2; box(s, .0004, .0029, .0007, .00195, .0025, 'plank'); for (let q = 0; q < 4; q++) { const c = P(s - .00105 + q * .0007, .00045); solidBlock(S, ngon(c[0], c[1], .00036, 5), .0025, .0029 + (q % 2) * .00016, q % 2 ? 'bush' : ['pink', 'gold', 'crimson'][(j + i) % 3]); } }
  }); return S.faces.length ? raised(S, liftOf(C, poi)) : null;
}
function lineSolid(C, [x, y, u, v, z, k], theme) {   // from wall to wall: washing, or little flags
  if (C.fest) k = 1; const S = solidOf((x + u) / 2, (y + v) / 2), l = dist(x, y, u, v), a = Atan2(v - y, u - x), n = Math.max(4, Math.floor(l / .0017)), sag = t => z - Sin(t * Math.PI) * .0005; S.bits = S.follow = true; const at = t => [lerp(x, u, t), lerp(y, v, t)];
  for (let i = 0; i < 6; i++) { const p = at(i / 6), q = at((i + 1) / 6), e = [-Sin(a) * .00004, Cos(a) * .00004]; S.faces.push({ p: [[p[0] - e[0], p[1] - e[1], sag(i / 6)], [q[0] - e[0], q[1] - e[1], sag((i + 1) / 6)], [q[0] + e[0], q[1] + e[1], sag((i + 1) / 6)], [p[0] + e[0], p[1] + e[1], sag(i / 6)]], c: 'rope', n: [0, 0, 1] }); }
  const cols = DARK_MOOD.test(theme) && !(k && C.own) ? ['pale', 'iron', 'violet'] : k ? C.own ? ['oa' + C.own.color, 'ob' + C.own.color] : ['crimson', 'gold', 'blue', 'green'] : ['pale', 'blue', 'pale', 'crimson', 'sack']; for (let i = 0; i < n - 1; i++) { const t = (i + 1) / n, q = at(t), h = hash01(45, Math.round(x * 9999) + i, Math.round(y * 9999)), Z = sag(t); if (k) { const w = .0005, c = Cos(a) * w, s = Sin(a) * w; S.faces.push({ p: [[q[0] - c, q[1] - s, Z], [q[0] + c, q[1] + s, Z], [q[0], q[1], Z - .0011]], c: cols[i % cols.length], n: C.own ? [-Sin(a) * .5, Cos(a) * .5, .85] : [-Sin(a), Cos(a), 0] }); } else if (h > .2) solidBlock(S, slab(q[0], q[1], .0011, .00006, a), Z - .0009 - h * .0007, Z, cols[Math.floor(h * 97) % cols.length]); }
  return S;
}


// ----- the flat map: the same streets from above -----
let bitInk = null; const bitCols = new Map(), bitLit = (c, k) => { if (bitInk !== INK) { bitInk = INK; bitCols.clear(); } const q = Math.round(k * 25), id = c + q; let v = bitCols.get(id); if (!v) bitCols.set(id, v = bitColor(c, q / 25)); return v; };
// cobbles, painted once for each set of colors and repeated. Each stone keeps its place, however the map is cut into tiles
const COBBLE = .064; let cobbles = null;
function cobbleTile() {
  if (cobbles && cobbles.ink === INK) return cobbles.c; const N = 384, M = 16, u = N / M, c = document.createElement('canvas'), g = c.getContext('2d'), h = (k, x, y) => hash01(k, (x + M) % M, (y + M) % M), at = (x, y) => [(x + .22 + .56 * h(71, x, y)) * u, (y + .22 + .56 * h(72, x, y)) * u]; c.width = c.height = N; g.lineJoin = 'round';
  for (let y = -1; y <= M; y++) for (let x = -1; x <= M; x++) {   // each stone is what lies closest to its own middle
    const m = at(x, y); let p = [[m[0] - 2 * u, m[1] - 2 * u], [m[0] + 2 * u, m[1] - 2 * u], [m[0] + 2 * u, m[1] + 2 * u], [m[0] - 2 * u, m[1] + 2 * u]]; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (i || j) { const q = at(x + i, y + j); p = clipHalf(p, (m[0] + q[0]) / 2, (m[1] + q[1]) / 2, m[0] - q[0], m[1] - q[1]); }
    if (p.length < 3) continue; g.beginPath(); shrink(p, .9, m).forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); const t = h(73, x, y); g.globalAlpha = t * (INK.ground ? .1 : .05); g.fillStyle = INK.ink; g.fill(); g.globalAlpha = INK.ground ? .34 : .26; g.strokeStyle = INK.ink; g.lineWidth = 1.5; g.stroke();
  } cobbles = { ink: INK, c }; return c;
}
// the ground of a town: cobbles, grass in the parks, and a sidewalk with its stone edge round every house
function* townGround(g, C, poi, cx, cy, s) {
  if (s < 400) return; const theme = world.doc.params.theme, way = INK.street || INK.paper, poly = p => { p.forEach((q, i) => i ? g.lineTo(cx + q[0] * s, cy + q[1] * s) : g.moveTo(cx + q[0] * s, cy + q[1] * s)); g.closePath(); }, near = (m, r) => { const x = cx + m[0] * s, y = cy + m[1] * s, d = r * s; return x > -d && y > -d && x < TILE + d && y < TILE + d; };
  C.noCurb = poi.kind === 'village'; C.broken = !!poi.ruined; g.save(); g.lineJoin = g.lineCap = 'round';
  // only on dry ground: squares of the tile, tried one by one
  const Q = 6, dry = new Path2D(); let any = false; for (let y = 0; y < TILE; y += Q) for (let x = 0; x < TILE; x += Q) { const a = (x + Q / 2 - cx) / s, b = (y + Q / 2 - cy) / s; if (Hypot(a, b) < C.R * 1.35 && C.dry(a, b)) { dry.rect(x, y, Q, Q); any = true; } } if (!any) return g.restore(); yield; const tile = cobbleTile(); yield; C.walls = C.walls || wallGrid(C); curbGrid(C); yield;
  if (C.outline && C.outline.length > 2) {
    g.save(); g.clip(dry); g.beginPath(); poly(C.outline); g.clip(); g.fillStyle = way; g.fillRect(0, 0, TILE, TILE); const k = COBBLE * s / 384, p = g.createPattern(tile, 'repeat'); p.setTransform(new DOMMatrix([k, 0, 0, k, cx, cy])); g.globalAlpha = clamp((s - 400) / 900, .35, 1); g.fillStyle = p; g.fillRect(0, 0, TILE, TILE); g.globalAlpha = 1;
    for (const q of C.parks) { g.beginPath(); poly(q); g.fillStyle = INK.leaf ? mixCol(INK.leaf[0], way, .45) : INK.woods; g.fill(); g.strokeStyle = INK.ink; g.lineWidth = clamp(s / 900, .7, 2); g.globalAlpha = .7; g.stroke(); g.globalAlpha = 1; } g.restore();
  }
  yield* plazaPaint(g, C, poi, cx, cy, s, way); yield; const walks = [], [walk, edge, planks] = CURB_MOOD[theme] || ['flag', 'kerb']; for (const b of [...C.buildings, ...C.marks.filter(k => k.p && !k.own), ...C.temple ? [C.temple] : []]) if (near(b.m, b.p.length > 4 ? .16 : .045) && !(poi.ruined && b.t < .4)) { const v = curbOf(C, b); if (v && walks.push(v) % 40 === 0) yield; }
  if (walks.length) {
    g.save(); g.clip(dry); const lw = clamp(s / 1300, .6, 2.2), kw = .0005 * s, all = new Path2D(); for (const v of walks) { v.q.forEach((q, i) => i ? all.lineTo(cx + q[0] * s, cy + q[1] * s) : all.moveTo(cx + q[0] * s, cy + q[1] * s)); all.closePath(); }
    g.strokeStyle = INK.ink; g.lineWidth = kw * 2 + lw * 2; g.stroke(all); g.strokeStyle = bitLit(edge, 1); g.lineWidth = kw * 2; g.stroke(all); g.fillStyle = bitLit(walk, 1); g.fill(all, 'nonzero');
    if (s > 1500) { g.beginPath(); for (const v of walks) v.F.forEach((f, i) => { const [a, , u, n, l] = f, d = v.D[i]; if (d < .001) return; const step = planks ? .0011 : .0034, N = Math.max(1, Math.round(l / step)); for (let k = 0; k <= N; k++) { const x = a[0] + u[0] * l * k / N, y = a[1] + u[1] * l * k / N; g.moveTo(cx + x * s, cy + y * s); g.lineTo(cx + (x + n[0] * d) * s, cy + (y + n[1] * d) * s); } if (!planks && d > .0024) { g.moveTo(cx + (a[0] + n[0] * d / 2) * s, cy + (a[1] + n[1] * d / 2) * s); g.lineTo(cx + (a[0] + u[0] * l + n[0] * d / 2) * s, cy + (a[1] + u[1] * l + n[1] * d / 2) * s); } }); g.strokeStyle = INK.ink; g.globalAlpha = .26; g.lineWidth = lw * .8; g.stroke(); }
    g.restore();
  } g.restore();
}
// what stands in the streets of one tile, as models: the big things first, the rest from closer by
const BIG_OUT = new Set(L('cart|haycart|barrow|well|statue|treebed|deadbed|wreck|board|table|cloths|fish|spices|furs|nets|boiler|crystals|sled|planter|stack|logs|crates|runestone|rugs|cushions|graves|brazier'));
// what stands behind a big building goes on the page before it, however far south its own middle is
function behindBig(C, poi, theme, S) {
  if (!S) return; const l = C.bigs && C.bigs.key === hillVer ? C.bigs.l : (C.bigs = { key: hillVer, l: C.marks.filter(k => k.p).map(k => ({ p: k.p, x0: Math.min(...k.p.map(v => v[0])), x1: Math.max(...k.p.map(v => v[0])), y0: Math.min(...k.p.map(v => v[1])), y1: Math.max(...k.p.map(v => v[1])), y: Math.min(...citySolids(C, poi, theme, world.T).filter(B => B.h > .025 && inPoly(k.p, B.x, B.y)).map(B => B.y), 9) })).filter(k => k.y < 9) }).l;
  for (const k of l) { if (S.y <= k.y || S.x < k.x0 || S.x > k.x1 || S.y > k.y1 || S.y < k.y0) continue; let low = -9; k.p.forEach((a, i) => { const b = k.p[(i + 1) % k.p.length]; if ((a[0] <= S.x) !== (b[0] <= S.x)) low = Math.max(low, a[1] + (b[1] - a[1]) * (S.x - a[0]) / (b[0] - a[0])); }); if (low > S.y) { S.y = k.y - .0001; S.r = Math.max(S.r || .1, k.y1 - k.y0 + .1); } }
}
function* townClutter(C, poi, cx, cy, s) {
  const out = []; if (s < 800) return out; if (!C.things || C.things.key !== thingsKey(C, poi)) yield* thingsWork(C, poi); const th = C.things, theme = world.doc.params.theme, near = (x, y, r) => { const X = cx + x * s, Y = cy + y * s, d = r * s; return X > -d && Y > -d && X < TILE + d && Y < TILE + d; }, all = s > 1600; let n = 0;
  for (const q of th.l) if ((all || BIG_OUT.has(q[5])) && near(q[0], q[1], .009)) { out.push(thingSolid(q, null, q[6] ? s < 1600 ? 2 : s < 3000 ? 1.6 : 1.2 : 1)); if (++n % 30 === 0) yield; } if (s > 3000) for (const q of th.bits) if (near(q[0], q[1], .003)) out.push(thingSolid(q));
  if (all) for (const q of th.lines) if (near(q[0], q[1], .03)) out.push(lineSolid(C, q, theme)); for (const S of out) behindBig(C, poi, theme, S); for (const b of C.buildings) if ((all || b.shop) && b.t !== undefined && !poi.ruined && near(b.m[0], b.m[1], .045)) { const S = wallSolid(C, b, poi, theme, true); if (++n % 30 === 0) yield; if (S) { S.y += .00001; S.r = .04; out.push(S); } } return out;
}

// ----- the tilted map: the same things in blocks, so only those in view are made. They are worked out a little each frame -----
const OUT_FROM = 1200, OUT_BLOCK = .12;
function townOut(v, C, poi) {
  const key = thingsKey(C, poi); if (C.out && C.out.key === key) return C.out.l;
  if (!C.things || C.things.key !== key) {
    if (!C.outWork || C.outWork.key !== key) C.outWork = { key, it: thingsWork(C, poi) };
    const t = performance.now(); let done = false; while (!done && performance.now() - t < 5) done = C.outWork.it.next().done; if (!done) { v.dirty = true; return []; } C.outWork = null;
  }
  const th = C.things, theme = world.doc.params.theme, M = new Map(), l = [], put = (near, x, y, make) => {
    const i = Math.floor(x / OUT_BLOCK), j = Math.floor(y / OUT_BLOCK), id = [poi.id, 'out', near, i, j].join('|'); let c = M.get(id);
    if (!c) { M.set(id, c = { id, x: poi.x, y: poi.y, folk: poi.folk, C, m: [(i + .5) * OUT_BLOCK, (j + .5) * OUT_BLOCK], r: OUT_BLOCK, from: near === 2 ? DRESS_FROM : near ? 2200 : OUT_FROM, fine: near ? 2600 : 1500, todo: [], made: null, list() { if (!this.made) this.made = this.todo.map(f => f()).filter(Boolean); return this.made; } }); l.push(c); } c.todo.push(make);
  };
  for (const q of th.l) put(BIG_OUT.has(q[5]) ? 0 : 1, q[0], q[1], () => thingSolid(q, null, q[6] ? 1.3 : 1));
  for (const q of th.lines) put(1, q[0], q[1], () => lineSolid(C, q, theme));
  if (!poi.ruined) for (const b of C.buildings) if (b.t !== undefined) put(b.shop ? 0 : 1, b.m[0], b.m[1], () => wallSolid(C, b, poi, theme));
  if (!poi.ruined) for (const S of citySolids(C, poi, theme, world.T)) if (S.house) put(2, S.x, S.y, () => trimSolid(C, S.house, poi, theme, 2));
  C.out = { key, l }; return l;
}
