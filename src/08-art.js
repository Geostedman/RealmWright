// ---------- art: every drawing is a few wobbly ink strokes ----------
const INKS = {
  white: { name: 'Ink on white', ink: '#141414', paper: '#ffffff', sea: '#e9eaea', soft: '#8b8b8b', river: '#e9eaea', woods: '#ededeb', ui: ['#ffffff', '#efefee', '#5c5c5c'] },
  parchment: { name: 'Parchment', ink: '#2a1d10', paper: '#f5ead0', sea: '#e3d3ac', soft: '#93805c', river: '#e3d3ac', woods: '#e8d9b4', ui: ['#fbf3e0', '#efe2c4', '#6b573a'] },
  night: { name: 'Chalk on slate', ink: '#eceae4', paper: '#23262a', sea: '#14161a', soft: '#83878c', river: '#14161a', woods: '#30353a', ui: ['#23262a', '#32363b', '#b0b3b5'], dark: true },
  // Full color. ground lists: snow, tundra, pine forest, grassland, woodland, jungle, savanna, desert, swamp, strange land.
  // rock colors hills then peaks; leaf colors round trees, pines, palms; ui is panel, hover and quiet text
  storybook: { name: 'Storybook', ink: '#2b2620', paper: '#fffaf0', sea: '#8ec5d6', shallow: '#bfe3e3', river: '#8ec5d6', ground: L('#f7f7f2|#d9dcc4|#b4cda0|#cfe0a0|#b5d48f|#9fcb84|#e6d995|#f2dfa8|#b3c49a|#d9c3df'), rock: L('#dccb9c|#cbbfae'), leaf: L('#7fb069|#5f9a74|#8bbf5f'), street: '#efe3c8', farm: L('#f0d98a|#c9d98a|#e3c27a'), roofs: L('#d9755a|#c9614b|#e09a5f|#b8705c'), shop: '#f3c64f', mark: '#b23a2e', woods: '#93bf78', ui: ['#fffaf0', '#f1e6cf', '#6a5d4b'] },
  harvest: { name: 'Harvest gold', ink: '#33200f', paper: '#fdf3dc', sea: '#9fb8ad', shallow: '#c9d3bb', river: '#9fb8ad', ground: L('#f6efe0|#dccfa8|#c4b57a|#ead08a|#e3b873|#c9b368|#edc98a|#f3dca6|#bfae80|#d9a796'), rock: L('#d9b483|#c4a68c'), leaf: L('#d98a3d|#a98a3f|#c7a23f'), street: '#f0dfbb', farm: L('#f2c14e|#dfa640|#cfb35a'), roofs: L('#a8482c|#8f3d2a|#bf6a35|#96573a'), shop: '#f7d774', mark: '#8c2f1b', woods: '#cf9a52', ui: ['#fdf3dc', '#f0dfbb', '#6e5336'] },
  tropics: { name: 'Coral seas', ink: '#12333a', paper: '#fffdf2', sea: '#5fc4c6', shallow: '#a9ead9', river: '#5fc4c6', ground: L('#f4fbf7|#d8e6cf|#a5d6ac|#cdeaa0|#a8dc93|#86cf8e|#f0e09a|#fbe6b0|#a3cfa8|#f6bfae'), rock: L('#e8cf9f|#cdbfa6'), leaf: L('#4fb07a|#3f9c85|#63bf63'), street: '#fbeccb', farm: L('#f7dc7c|#b9e084|#f5c987'), roofs: L('#f0825f|#e8664f|#f4a65e|#3fa5a5'), shop: '#ffd34d', mark: '#c2402f', woods: '#74c288', ui: ['#fffdf2', '#e6f3e6', '#3f6266'] },
  frost: { name: 'Frostfall', ink: '#1b2a3d', paper: '#f7fbff', sea: '#93b3cf', shallow: '#c8deec', river: '#93b3cf', ground: L('#ffffff|#e0eaf0|#bfd3d6|#d3e2dc|#c3d8d3|#b6d1c9|#dfe3d4|#e8e6da|#b9cad0|#cfcdea'), rock: L('#cfdae3|#b4c3d3'), leaf: L('#8fb5b0|#6d98a3|#9cc0ae'), street: '#e6edf2', farm: L('#dfe3cf|#cddbd6|#e6dfcb'), roofs: L('#5f7f9e|#7a94ad|#8a6f7d|#4f6d8a'), shop: '#f2cf7b', mark: '#26486e', woods: '#a5c4c0', ui: ['#f7fbff', '#e2ebf3', '#4b5f75'] },
  brass: { name: 'Brass and soot', ink: '#2a211b', paper: '#f3e7d0', sea: '#8fa39b', shallow: '#b8bfae', river: '#8fa39b', ground: L('#ece6d8|#cfc6ae|#a9ad8c|#cdc196|#b7b183|#a5aa7a|#d9bf8c|#e2c99a|#a8a284|#c9a27e'), rock: L('#bfa684|#a8998a'), leaf: L('#8c9460|#73815f|#98994f'), street: '#d8c8ab', farm: L('#d8b45f|#b9ac6b|#c99a58'), roofs: L('#8a5a3a|#6f6a66|#a8703e|#5d6b69'), shop: '#e0a83a', mark: '#7a3b14', woods: '#979d6c', ui: ['#f3e7d0', '#e2d2b4', '#64513d'] },
  grim: { name: 'Grim moor', ink: '#17161a', paper: '#e4e0da', sea: '#7d8790', shallow: '#a0a6a8', river: '#7d8790', ground: L('#dfdfe0|#b9b7ae|#8f9a8c|#b1b09a|#98a08a|#8b9a80|#b8ad90|#c6b99c|#8f947f|#a78f9c'), rock: L('#a59e94|#8f8c90'), leaf: L('#748068|#5f7067|#7b8460'), street: '#c5beb3', farm: L('#b5a878|#a3a582|#a8956e'), roofs: L('#5c4a4a|#4b4f58|#6d4340|#57524a'), shop: '#c9a24a', mark: '#7c1c1c', woods: '#7f8a74', ui: ['#e4e0da', '#d1cbc2', '#4f4a4a'] },
  dusk: { name: 'Arcane dusk', ink: '#2a2540', paper: '#f4f1f8', sea: '#8fa5c4', shallow: '#bccbdd', river: '#8fa5c4', ground: L('#f5f4f8|#d3d6dc|#a9bcb4|#c3cfb4|#aec3ae|#9dbba8|#d8cfae|#e6d8bb|#a9b8ae|#cbbbd6'), rock: L('#c9bfd2|#b3a9c0'), leaf: L('#7fa391|#6a8d93|#9a8db5'), street: '#dcd6e0', farm: L('#dccf9c|#c0cda6|#d0bccb'), roofs: L('#6f6594|#5d7394|#8a6a8c|#64808a'), shop: '#e5bd62', mark: '#7a2f7c', woods: '#9cb3a3', ui: ['#f4f1f8', '#e3ddec', '#5b5470'] },
  arcane: { name: 'Arcane night', ink: '#f0eaff', paper: '#241b3d', sea: '#121638', shallow: '#1f2b5c', river: '#1f3f78', ground: L('#4d5a86|#3a4468|#24505a|#34506a|#2b5660|#235a58|#4a4468|#574a6c|#30455a|#6a2f7a'), rock: L('#4b3f74|#5a4a8c'), leaf: L('#2f7f80|#2a6a86|#3a8a74'), street: '#33274f', farm: L('#4a4a7a|#3a5a72|#5a4378'), roofs: L('#7a3f9c|#4c4fa8|#9a3f86|#2f6f9c'), shop: '#b8872a', mark: '#ff9df0', woods: '#22545f', ui: ['#241b3d', '#382b5c', '#bdb2da'], dark: true },
  ember: { name: 'Ember waste', ink: '#fbe6d2', paper: '#2b1a17', sea: '#160f12', shallow: '#3d1d1a', river: '#8a2f17', ground: L('#6a5a56|#4f4340|#3d4038|#524436|#46442f|#3f4630|#66482f|#744d30|#3c3a30|#7a2a1c'), rock: L('#5a3a30|#6e3a2a'), leaf: L('#5e5a34|#4c5440|#6a5a2e'), street: '#402a24', farm: L('#6e4a26|#5c4a2c|#7a4426'), roofs: L('#9a3a22|#7a2f24|#b0552a|#5e3a3a'), shop: '#b8791f', mark: '#ffb454', woods: '#3a3a26', ui: ['#2b1a17', '#45291f', '#d2b29c'], dark: true },
  gloom: { name: 'Gloom', ink: '#e4e3ea', paper: '#2a2a33', sea: '#15161d', shallow: '#22242e', river: '#171a24', ground: L('#6a6c76|#565964|#3b434a|#4a4d52|#41484a|#3d4745|#55524f|#5d5751|#3a403f|#4b3d52'), rock: L('#4a4a56|#5b5b68'), leaf: L('#4b5556|#3f4a52|#555a4c'), street: '#383843', farm: L('#50504f|#474c4b|#585049'), roofs: L('#5c5a6c|#6b5560|#4a5868|#655f58'), shop: '#8d7a4a', mark: '#b9b4dc', woods: '#343c41', ui: ['#2a2a33', '#3d3d49', '#b3b2bf'], dark: true },
  wilds: { name: 'Wild bloom', ink: '#33204a', paper: '#fffaff', sea: '#7fb8ea', shallow: '#b4e3f2', river: '#7fb8ea', ground: L('#fdf4ff|#dff1ee|#9fdcc2|#bdeb9f|#92dd9c|#7ad9a4|#f3e48f|#fbd3b0|#8fd0b4|#f0a8e0'), rock: L('#d9c2ee|#bda4e0'), leaf: L('#ff9ecb|#4fbf9a|#ffc766'), street: '#fde9f4', farm: L('#ffe08a|#d8f09a|#ffc4d8'), roofs: L('#e8629c|#8f6be0|#f59245|#37b3a4'), shop: '#ffe14d', mark: '#c2267f', woods: '#74cf95', ui: ['#fffaff', '#f3e3fa', '#6d5489'] }
};
const FILL_OF = { hill: ['rock', 0], rock: ['rock', 1], peak: ['rock', 1], leafy: ['leaf', 0], conifer: ['leaf', 1], palm: ['leaf', 2], cactus: ['leaf', 1] };
const inkFill = name => { const f = FILL_OF[name], a = f && INK[f[0]]; return a ? a[f[1]] : INK.paper; };
let INK = INKS.white;

// pen: strokes in a unit box, x -0.5..0.5 and y 0 (ground) up to -1, filled with paper
function pen(c, s, lw, body = INK.paper) {
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK.ink; c.lineWidth = lw;
  const P = {
    path(pts, close, fill) { c.beginPath(); pts.forEach((p, i) => i ? (p.length > 2 ? c.quadraticCurveTo(p[0] * s, p[1] * s, p[2] * s, p[3] * s) : c.lineTo(p[0] * s, p[1] * s)) : c.moveTo(p[0] * s, p[1] * s)); if (close) c.closePath(); if (fill) { c.fillStyle = fill === true ? body : fill; c.fill(); } c.stroke(); },
    circ(x, y, r, fill) { c.beginPath(); c.arc(x * s, y * s, r * s, 0, 7); if (fill) { c.fillStyle = fill === true ? body : fill; c.fill(); } c.stroke(); },
    thin(k) { c.lineWidth = lw * k; }
  };
  return P;
}
const GLYPHS = {
  peak(P, r, old) {
    const t = r.range(-.08, .08), h = old ? .62 : 1, l = [-.5, 0], a = [-.28 + t * .5, -.42 * h + r.range(-.04, .04)], b = [t, -h * r.range(.82, 1)], c = [.24 + t * .5, -.46 * h + r.range(-.04, .04)], d = [.5, 0];
    if (old) P.path([l, [-.2 + t, -h * 1.25, t + .06, -h * .9], [.3, -h * .75, .5, 0]], false, true);
    else P.path([l, a, [a[0] + .07, a[1] - .02], b, [t + .07, b[1] + .14], c, d], false, true);
    P.thin(.65);
    for (let k = 0; k < 4; k++) { const y = b[1] * (1 - k * .2) + .1, x = t + .05 + k * .045; P.path([[x, y], [x + .04 + k * .035, y * .55]]); }
    if (!old) P.path([[t - .01, b[1] + .05], [t - .06, b[1] * .72], [t + .01, b[1] * .6], [t - .05, b[1] * .42]]);
  },
  hill(P, r) { P.path([[-.5, 0], [-.3, -.55, .02, -.5], [.32, -.48, .5, 0]], false, true); P.thin(.6); P.path([[.16, -.36], [.3, -.26, .34, -.08]]); P.path([[.04, -.36], [.15, -.26, .17, -.12]]); },
  conifer(P, r) { P.path([[0, 0], [0, -.2]]); const w = r.range(.2, .26); P.path([[0, -1], [w * .75, -.6], [w * .4, -.6], [w * 1.2, -.18], [-w * 1.2, -.18], [-w * .4, -.6], [-w * .75, -.6]], true, true); P.thin(.6); P.path([[.03, -.5], [w * .7, -.28]]); },
  leafy(P, r) { P.path([[0, 0], [0, -.35]]); const w = .3; P.path([[-w * .7, -.32], [-w * 1.5, -.5, -w * .85, -.68], [-w * .6, -1, 0, -.95], [w * .8, -1, w * .9, -.66], [w * 1.5, -.46, w * .6, -.32], [0, -.2, -w * .7, -.32]], true, true); P.thin(.6); P.path([[w * .2, -.45], [w * .7, -.5, w * .6, -.66]]); },
  palm(P, r) { const t = r.range(-.12, .12); P.path([[0, 0], [t * .2, -.4, t, -.72]]); for (const q of [[-.36, -.6], [-.24, -.95], [.2, -1], [.38, -.64], [.1, -.5]]) P.path([[t, -.72], [(q[0] + t) / 2, q[1] - .08, q[0] + t, q[1]]]); },
  dead(P, r) { const t = r.range(-.08, .08); P.path([[0, 0], [t, -.5], [t - .04, -.95]]); P.path([[t, -.45], [-.22, -.72], [-.3, -.7]]); P.path([[t, -.55], [.2, -.82]]); P.path([[-.12, -.6], [-.14, -.82]]); },
  cactus(P, r) { P.path([[-.06, 0], [-.06, -.8], [0, -.92, .06, -.8], [.06, 0]], false, true); P.path([[-.06, -.35], [-.24, -.35], [-.24, -.6]]); P.path([[.06, -.45], [.22, -.45], [.22, -.7]]); },
  dune(P, r) { P.path([[-.5, 0], [-.2, -.34, .05, -.3], [.2, -.1, .5, 0]]); P.thin(.6); P.path([[.05, -.3], [-.02, -.12, .1, -.02]]); },
  tuft(P, r) { P.path([[-.12, 0], [-.18, -.35]]); P.path([[0, 0], [0, -.45]]); P.path([[.12, 0], [.2, -.32]]); },
  reed(P, r) { P.path([[-.35, 0], [.35, 0]]); P.path([[-.15, 0], [-.18, -.55]]); P.path([[.02, 0], [.02, -.75]]); P.path([[.17, 0], [.22, -.5]]); P.circ(.02, -.72, .035, INK.ink); },
  sand(P, r) { for (let k = 0; k < 5; k++) P.circ(r.range(-.42, .42), r.range(-.5, 0), .018, INK.ink); },
  marsh(P, r) { P.thin(.8); P.path([[-.42, 0], [.1, 0]]); P.path([[-.05, -.2], [.42, -.2]]); P.path([[-.3, -.38], [.05, -.38]]); },
  drift(P, r) { P.thin(.7); P.path([[-.4, 0], [-.1, -.2, .12, -.04], [.25, -.12, .4, 0]]); },
  rock(P, r) { P.path([[-.36, 0], [-.3, -.3], [-.05, -.46], [.24, -.34], [.38, 0]], true, true); P.thin(.6); P.path([[.02, -.4], [.08, -.16], [.2, -.08]]); },
  shroom(P, r) { P.path([[-.07, 0], [-.05, -.45], [.05, -.45], [.07, 0]], false, true); P.path([[-.36, -.42], [-.3, -.9, 0, -.9], [.3, -.9, .36, -.42], [0, -.32, -.36, -.42]], true, true); P.circ(-.1, -.65, .05); P.circ(.13, -.58, .04); },
  shard(P, r) { P.path([[-.1, 0], [-.18, -.5], [-.02, -1], [.12, -.55], [.1, 0]], true, true); P.path([[.1, 0], [.18, -.4], [.32, -.55], [.32, -.1], [.24, 0]], true, true); P.path([[-.1, 0], [-.32, -.36], [-.36, -.1], [-.28, 0]], true, true); P.thin(.6); P.path([[-.02, -1], [0, -.5], [0, 0]]); },
  stack(P, r) { P.path([[-.3, 0], [-.3, -.26], [.3, -.26], [.3, 0]], true, true); P.path([[-.14, -.26], [-.1, -.7], [.04, -.7], [.08, -.26]], false, true); P.path([[-.14, -.7], [.08, -.7]]); P.thin(.7); P.path([[-.02, -.76], [-.16, -.86, 0, -.9], [.2, -.9, .16, -1]]); },
  stakes(P, r) { P.path([[-.4, 0], [-.12, -.5]]); P.path([[-.12, 0], [-.38, -.5]]); P.path([[.12, 0], [.4, -.5]]); P.path([[.38, 0], [.14, -.5]]); P.thin(.8); P.path([[-.5, -.28], [.5, -.24]]); },
  ribs(P, r) { P.path([[-.45, 0], [.45, 0]]); for (let k = 0; k < 4; k++) { const x = -.3 + k * .2; P.path([[x, 0], [x - .12, -.5, x + .1, -.62]]); } },
  ice(P, r) { P.path([[-.3, 0], [-.16, -.7], [-.02, 0]], false, true); P.path([[-.08, 0], [.1, -1], [.3, 0]], false, true); P.thin(.6); P.path([[.1, -.8], [.14, -.2]]); },
  skull(P, r) { P.path([[-.22, -.2], [-.34, -.7, 0, -.72], [.34, -.7, .22, -.2], [.12, -.16], [.12, 0], [-.12, 0], [-.12, -.16]], true, true); P.circ(-.1, -.4, .06, INK.ink); P.circ(.1, -.4, .06, INK.ink); },
  ship(P, r) { P.path([[-.42, -.2], [.42, -.2], [.28, 0], [-.28, 0]], true, true); P.path([[0, -.2], [0, -.95]]); P.path([[.04, -.88], [.36, -.6, .04, -.32]], true, true); P.path([[-.04, -.8], [-.3, -.55, -.04, -.34]], true, true); P.path([[0, -.95], [-.14, -.9], [0, -.85]]); },
  serpent(P, r) { P.path([[-.5, 0], [-.4, -.5, -.26, 0]], false, true); P.path([[-.16, 0], [-.04, -.6, .1, 0]], false, true); P.path([[.2, 0], [.2, -.8, .34, -.85], [.5, -.86, .48, -.7], [.36, -.68], [.34, -.4, .34, 0]], false, true); P.circ(.38, -.77, .02, INK.ink); },
  whirl(P, r) { P.thin(.8); P.path([[-.4, -.2], [-.3, -.5, .05, -.45], [.4, -.4, .3, -.2], [.2, 0, -.05, -.05], [-.25, -.1, -.15, -.25], [0, -.35, .1, -.25]]); },
  wave(P, r) { P.thin(.8); P.path([[-.4, 0], [-.25, -.2, -.1, 0], [.05, -.2, .2, 0], [.3, -.12, .4, 0]]); }
};
const SPECIAL_GLYPHS = { dark: ['dead', 'dead', 'dead', 'skull'], high: ['shroom', 'shroom', 'leafy'], steam: ['stack', 'rock', 'stack'], magi: ['shard', 'shard', 'rock'], pirate: ['ribs', 'skull', 'palm'], norse: ['ice', 'ice', 'rock'], desert: ['shard', 'shard', 'rock', 'ribs'], shadow: ['dead', 'rock', 'dead', 'skull'], fey: ['shroom', 'shroom', 'shard'] };
const TREE_GLYPHS = { dark: { [B.FOREST]: ['leafy', 'dead', 'conifer'] }, norse: { [B.FOREST]: ['conifer', 'leafy'] }, pirate: { [B.FOREST]: ['leafy', 'palm'] }, desert: { [B.FOREST]: ['palm', 'leafy'], [B.JUNGLE]: ['palm'] }, shadow: { [B.FOREST]: ['dead', 'dead', 'conifer'], [B.JUNGLE]: ['dead'], [B.TAIGA]: ['conifer', 'dead'] }, fey: { [B.FOREST]: ['leafy', 'shroom', 'leafy'], [B.JUNGLE]: ['shroom', 'palm', 'leafy'], [B.TAIGA]: ['conifer', 'conifer', 'shroom'] } };

const spriteCache = new Map();
function glyph(name, variant, size, dpr, old) {
  const q = size < 24 ? Math.round(size) : size < 80 ? Math.round(size / 3) * 3 : Math.round(size / 12) * 12, key = name + variant + '/' + q + '/' + dpr + INK.name + (old ? 'o' : '');
  let s = spriteCache.get(key); if (s) return s;
  if (spriteCache.size > 900) spriteCache.clear();
  const c = document.createElement('canvas'), pad = 3; c.width = Math.ceil((q * 1.15 + pad * 2) * dpr); c.height = Math.ceil((q * 1.3 + pad * 2) * dpr);
  const g = c.getContext('2d'); g.scale(dpr, dpr); g.translate(q * .575 + pad, q * 1.25 + pad);
  GLYPHS[name](pen(g, q, clamp(q * .055, .75, 2.6), inkFill(name)), makeRng(hashStr(name) + variant * 977), old);
  s = { c, w: c.width / dpr, h: c.height / dpr, ox: q * .575 + pad, oy: q * 1.25 + pad }; spriteCache.set(key, s); return s;
}
const stamp = (ctx, s, x, y) => ctx.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h);

// Icons share one 24x24 grid, used both on the map and in the panels
const ICONS = {
  more: 'M4.5 12a.6.6 0 1 0 1.2 0 .6.6 0 1 0-1.2 0z M11.4 12a.6.6 0 1 0 1.2 0 .6.6 0 1 0-1.2 0z M18.3 12a.6.6 0 1 0 1.2 0 .6.6 0 1 0-1.2 0z',
  capital: 'M3 21V9l2.5 1.5V6L8 7.5V4l4-2 4 2v3.500L18.500 6v4.500L21 9v12h-6v-5a3 3 0 0 0-6 0v5z', city: 'M3 21V10h3V7h2v3h2V5l2-2 2 2v5h2V7h2v3h3v11h-6v-4a3 3 0 0 0-6 0v4z', town: 'M2 21v-8l5-4 5 4 5-7 5 7v8z M6 21v-4h2v4 M16 21v-4h2v4', village: 'M4 21v-8l8-7 8 7v8z M10 21v-5h4v5',
  dungeon: 'M5 21V11a7 7 0 0 1 14 0v10z M9 21V8 M12 21V7 M15 21V8 M5 14h14', crypt: 'M8 2h8l3 6-3 14H8L5 8z M12 6v8 M9.500 9h5', cave: 'M2 21c1-9 4-16 10-16s9 7 10 16z M8 21c0-5 1-8 4-8s4 3 4 8', ruin: 'M3 21h18 M5 21V8h3v13 M11 21v-9l3 2v7 M17 21V5h3v16 M4 8h5 M16 5h5',
  lighthouse: 'M8 21l1-12h6l1 12z M9 9V5h6v4 M9 5l3-3 3 3 M2 4l4 2 M22 4l-4 2 M8.500 15h7',
  tower: 'M7 21l1-11H6V4h2.500v2h2V4h3v2h2V4H18v6h-2l1 11z M11 15h2v3h-2z', temple: 'M2 9l10-6 10 6z M4 20h16 M6 9v11 M10 9v11 M14 9v11 M18 9v11', mine: 'M4 20L15 9 M6 6c5-3 11 0 13 7 M13 7l4 4', lair: 'M4 4c1 7 2 12 5 16 M10 3c0 7 1 12 3 17 M17 4c-1 6-1 11 0 16', camp: 'M2 20L12 4l10 16z M12 4v0 M9 20l3-6 3 6 M12 4l-2-2 M12 4l2-2',
  stones: 'M3 21V9l4-1v13z M10 21V5h4v16z M17 21v-11l4-1v12z M8 5h8', wreck: 'M2 14l19-4-3 8-12 3z M10 12L7 3 M8 5l8 3-5 3', battlefield: 'M4 3l14 15 M20 3L6 18 M3 15l6 6 M21 15l-6 6', portal: 'M12 2a7 10 0 1 0 0 20 7 10 0 1 0 0-20z M12 6a4 6 0 1 0 1 12 M12 9a2 3 0 1 0 1 5',
  custom: 'M12 2l3 7 7 .6-5.300 4.700L18.300 22 12 18l-6.300 4 1.600-7.700L2 9.600 9 9z', anchor: 'M12 8v14 M12 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M8 12h8 M4 14c0 5 4 8 8 8s8-3 8-8', shop: 'M3 9l2-6h14l2 6z M5 9v12h14V9 M9 21v-7h6v7 M3 9c0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0',
  war: 'M4 3l14 15 M20 3L6 18 M3 15l6 6 M21 15l-6 6', outline: 'M5 8l6-5 8 4 1 8-7 6-8-4z', search: 'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14z M15 15l6 6', plus: 'M12 4v16 M4 12h16', gear: 'M10.300 3h3.400l.5 2.600 1.900 1.100 2.500-.9 1.700 2.900-2 1.800v2.200l2 1.800-1.700 2.900-2.500-.9-1.900 1.100-.5 2.600h-3.400l-.5-2.600-1.900-1.100-2.500.9-1.700-2.900 2-1.800v-2.200l-2-1.800 1.700-2.900 2.500.9 1.900-1.100z M12 8.800a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 1 0 0-5.600z', minus: 'M4 12h16', save: 'M12 3v12 M7 10l5 5 5-5 M4 20h16', open: 'M3 20V5h6l2 3h10v12z M3 11h18', share: 'M12 15V3 M7 8l5-5 5 5 M5 12v9h14v-9', close: 'M5 5l14 14 M19 5L5 19', dice: 'M4 4h16v16H4z M8 8h.01 M16 8h.01 M12 12h.01 M8 16h.01 M16 16h.01', edit: 'M4 20l1-5L16 4l4 4L9 19z M13 7l4 4', trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14 M10 11v6 M14 11v6', move: 'M12 2v20 M2 12h20 M9 5l3-3 3 3 M9 19l3 3 3-3 M5 9l-3 3 3 3 M19 9l3 3-3 3', eye: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0z M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z', hide: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0z M4 20L20 4', undo: 'M8 5L3 10l5 5 M3 10h11a6 6 0 0 1 0 12h-3', globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z M2 12h20 M12 2c-6 6-6 14 0 20 M12 2c6 6 6 14 0 20', layers: 'M12 3l10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5', image: 'M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M15.500 8h.01', sliders: 'M4 7h9 M17 7h3 M15 5v4 M4 17h3 M11 17h9 M9 15v4', print: 'M6 9V3h12v6 M4 9h16v8h-3 M7 17H4V9 M7 14h10v7H7z', down: 'M6 9l6 6 6-6'
};
ICONS.palette = 'M12 3a9 9 0 1 0 0 18c2 0 2-1.500 1.500-2.500-.8-1.500.2-3 2-3H18a3 3 0 0 0 3-3C21 7 17 3 12 3z M7.500 12h.01 M9.500 8h.01 M14.500 8h.01';
ICONS.measure = 'M3 17L17 3l4 4L7 21z M7 13l2 2 M10 10l3 3 M13 7l2 2';
ICONS.memo = 'M4 3h16v12l-6 6H4z M20 15h-6v6 M8 8h8 M8 12h5';
ICONS.person = 'M12 3a4 4 0 1 0 .1 0z M4 21c0-6 3-8 8-8s8 2 8 8';
ICONS.crate = 'M3 10h18v10H3z M3 10c0-4 2-6 5-6h8c3 0 5 2 5 6 M10 10v5h4v-5';
ICONS.sound = 'M4 9h4l5-5v16l-5-5H4z M16 9c2 2 2 4 0 6 M18.500 6c4 4 4 8 0 12';
ICONS.clock = 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z M12 6v6l4 3';
for (const k in ROAD) ICONS[k] = ROAD[k].icon;
// the mood chooses the set for places and towns (see 08-icons.js); everything else is shared
let iconSet = {}, iconPath = {}; const icon2d = k => iconPath[k] || (iconPath[k] = new Path2D(iconOf(k)));
const iconOf = k => iconSet[k] || ICONS[k] || ICONS.custom, useIcons = theme => { iconSet = ICON_SETS[theme] || {}; iconPath = {}; };
const svg = (k, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${iconOf(k)}"/></svg>`;

// a row of n small clocks centred on x
function drawClocks(c, n, x, y, d = 11) {
  const step = d + 2; c.save(); c.lineCap = c.lineJoin = 'round'; c.translate(x - (n * step - 2) / 2, y - d / 2);
  for (let i = 0; i < n; i++) {
    c.save(); c.translate(i * step, 0); c.scale(d / 24, d / 24); const p = icon2d('clock');
    c.strokeStyle = INK.paper; c.lineWidth = 9; c.stroke(p); c.fillStyle = INK.paper; c.fill(p); c.strokeStyle = INK.ink; c.lineWidth = 2.8; c.stroke(p); c.restore();
  }
  c.restore();
}
function drawMarker(c, kind, x, y, sz, o = {}) {
  const town = isTown(kind); c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round';
  if (town) {
    c.translate(-sz / 2, -sz * .7); c.scale(sz / 24, sz / 24); const p = icon2d(kind);
    c.strokeStyle = INK.paper; c.lineWidth = 7; c.stroke(p); c.fillStyle = o.hot ? INK.ink : INK.paper; c.fill(p); c.strokeStyle = INK.ink; c.lineWidth = 2; c.stroke(p);
    if (o.ruined) { c.lineWidth = 6; c.strokeStyle = INK.paper; c.stroke(new Path2D('M3 3l18 18 M21 3L3 21')); c.lineWidth = 2.6; c.strokeStyle = INK.ink; c.stroke(new Path2D('M3 3l18 18 M21 3L3 21')); }
  } else {
    // a teardrop pin whose tip touches the spot
    const r = sz / 2; c.beginPath(); c.arc(0, -r * 1.55, r, Math.PI * .82, Math.PI * .18); c.quadraticCurveTo(r * .35, -r * .5, 0, 0); c.quadraticCurveTo(-r * .35, -r * .5, -r * .81, -r * .96); c.closePath();
    c.strokeStyle = INK.paper; c.lineWidth = 4; c.stroke(); c.fillStyle = o.hot ? INK.paper : INK.mark || INK.ink; c.fill(); c.strokeStyle = INK.ink; c.lineWidth = 1.6; c.stroke();
    if (o.secret) { c.setLineDash([2, 3]); c.strokeStyle = INK.paper; c.lineWidth = 1.6; c.stroke(); c.setLineDash([]); }
    const k = sz * .62 / 24; c.translate(-12 * k, -r * 1.55 - 12 * k); c.scale(k, k); c.strokeStyle = o.hot ? INK.ink : INK.paper; c.lineWidth = 2.4; c.stroke(icon2d(kind));
  }
  c.restore();
}

// ---------- encounter map drawing ----------
const CELLPX = 34;
// in the color palettes, what each thing on an encounter map is made of
const STUFF = { wood: ['farm', 2], stone: ['rock', 1], pale: ['rock', 0], cloth: ['roofs', 0], gold: ['shop'] };
const PROP_STUFF = { table: 'wood', barrel: 'wood', crate: 'wood', shelf: 'wood', cart: 'wood', wagon: 'wood', log: 'wood', planks: 'wood', mast: 'wood', nest: 'wood', brazier: 'gold', fire: 'gold', chest: 'gold', rubble: 'stone', tomb: 'stone', statue: 'stone', altar: 'stone', menhir: 'stone', stairs: 'pale', urn: 'cloth', throne: 'cloth', bed: 'cloth', tent: 'cloth', shroom: 'cloth' };
const stuff = k => { const q = INK.ground && STUFF[k]; return q ? q.length > 1 ? INK[q[0]][q[1]] : INK[q[0]] : INK.paper; };
// props fill themselves with paper, so swap the paper while one is drawn
function madeOf(k, draw) { const was = INK; INK = { ...was, paper: stuff(k) }; try { draw(); } finally { INK = was; } }
function drawDungeon(D, opt) {
  const P = CELLPX, pad = P, c = document.createElement('canvas'); c.width = D.w * P + pad * 2; c.height = D.h * P + pad * 2;
  const g = c.getContext('2d'), r = makeRng(D.w * 31 + D.rooms.length * 7 + D.level); g.fillStyle = INK.paper; g.fillRect(0, 0, c.width, c.height); g.translate(pad, pad); g.lineCap = g.lineJoin = 'round';
  const liveAnim = !!opt.liveAnim;
  const anim = { water: [], grass: [], trees: [], fires: [], motes: [], chests: [], traps: [], lights: [], glows: [], dark: darknessOf(D) };
  if (D.house && !D.cellar) houseGround(g, D, P, opt);
  const floor = !INK.ground ? INK.paper : D.field ? INK.ground[opt.ground || 0] : D.cave ? INK.rock[0] : INK.street;
  const shape = new Path2D();
  if (D.field) shape.rect(0, 0, D.w * P, D.h * P);
  else if (D.cave) caveLoops(D).forEach(l => { l.forEach((p, i) => i ? shape.lineTo(p[0] * P, p[1] * P) : shape.moveTo(p[0] * P, p[1] * P)); shape.closePath(); });
  else D.shapes.forEach(s => { if (s.r) shape.rect(s.r[0] * P, s.r[1] * P, s.r[2] * P, s.r[3] * P); else { shape.moveTo((s.c[0] + s.c[2]) * P, s.c[1] * P); shape.arc(s.c[0] * P, s.c[1] * P, s.c[2] * P, 0, 7); } });

  if (!D.field && (!D.house || D.cellar)) {
    // hatching in the rock around every open space
    g.strokeStyle = INK.ink; g.lineWidth = 1.5;
    const tower = D.layout === 'tower', T0 = tower && D.shapes[0].c;
    for (let y = -1; y <= D.h; y++) for (let x = -1; x <= D.w; x++) {
      if (tower) { const d = dist(x + .5, y + .5, T0[0], T0[1]); if (d < T0[2] - .6 || d > T0[2] + 1.3) continue; }
      else { if (G(D, x, y)) continue; let n = false; for (let dy = -1; dy <= 1 && !n; dy++) for (let dx = -1; dx <= 1; dx++) if (G(D, x + dx, y + dy)) { n = true; break; } if (!n) continue; }
      for (const q of [[.25, .25], [.75, .3], [.3, .78], [.78, .75]]) {
        const a = r() * 3.14, cx = (x + q[0] + r.range(-.08, .08)) * P, cy = (y + q[1] + r.range(-.08, .08)) * P, ca = Math.cos(a), sa = Math.sin(a), h = P * r.range(.24, .33);
        g.beginPath(); g.ellipse(cx, cy, h * .95, h * .8, a, 0, 7); g.fillStyle = stuff('stone'); g.fill();
        g.beginPath(); for (let k = -1; k <= 1; k++) { const o = k * P * .13, w = h * r.range(.8, 1.05); g.moveTo(cx - sa * o - ca * w, cy + ca * o - sa * w); g.lineTo(cx - sa * o + ca * w, cy + ca * o + sa * w); } g.stroke();
      }
    }
    g.strokeStyle = INK.ink; g.lineWidth = 9; g.stroke(shape);
  }
  g.fillStyle = floor; g.fill(shape, D.cave ? 'evenodd' : 'nonzero');
  g.save(); g.clip(shape, D.cave ? 'evenodd' : 'nonzero');
  if (D.house) houseFloors(g, D, P);
  wetCells(D, g, P, r, anim, liveAnim);
  if (D.road != null) { drawRoad(g, D, P); if (onRiver(D.kind) === 'bridge') drawDeck(g, D, P); }
  if (opt.grid !== false) { g.strokeStyle = INK.ink; g.globalAlpha = .32; g.lineWidth = 1; g.setLineDash([2, 4]); g.beginPath(); for (let x = 1; x < D.w; x++) { g.moveTo(x * P, 0); g.lineTo(x * P, D.h * P); } for (let y = 1; y < D.h; y++) { g.moveTo(0, y * P); g.lineTo(D.w * P, y * P); } g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
  if (D.field) {
    for (let k = 0; k < 200; k++) {
      const x = r() * D.w, y = r() * D.h, gx = x | 0, gy = y | 0;
      if (G(D, gx, gy) === 1 && (D.road == null || Math.abs(y - roadY(D, x)) > 1.9)) {
        const nearW = G(D, gx + 1, gy) === 3 || G(D, gx - 1, gy) === 3 || G(D, gx, gy + 1) === 3 || G(D, gx, gy - 1) === 3;
        anim.grass.push({ x, y, kind: k % 3, phase: r() * 6.283, h: nearW ? 1.28 : r.range(.85, 1.15), reed: nearW });
      }
    }
    if (!liveAnim) drawAnimGrass(g, anim.grass, P, 0);
  }
  g.restore();
  if (D.inner) { g.fillStyle = INK.ink; for (const q of D.inner) g.fillRect(q[0] * P - .5, q[1] * P - .5, P + 1, P + 1); g.lineWidth = 9; g.strokeStyle = INK.ink; g.beginPath(); g.arc(D.shapes[0].c[0] * P, D.shapes[0].c[1] * P, D.shapes[0].c[2] * P, 0, 7); g.stroke(); }
  if (D.gate) {                                   // a path up to the door, through the stone around the tower
    const [x, y, dx, dy] = D.gate; g.save(); g.translate((x + .5 + dx * .5) * P, (y + .5 + dy * .5) * P); g.save(); g.rotate(Math.atan2(dy, dx)); g.fillStyle = INK.street || INK.paper; g.fillRect(P * .08, -P * .62, P * 1.42, P * 1.24); g.strokeStyle = INK.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(P * .1, -P * .62); g.lineTo(P * 1.5, -P * .62); g.moveTo(P * .1, P * .62); g.lineTo(P * 1.5, P * .62); g.stroke(); g.restore();
    g.font = `italic 700 ${P * .5}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = INK.paper; const X = dx * P * 2.35, Y = dy * P * 1.95; g.strokeText('Way in', X, Y); g.fillStyle = INK.ink; g.fillText('Way in', X, Y); g.restore();
  }
  if (D.ship) madeOf('wood', () => shipwreck(g, D.ship, P));
  if (D.house) houseWalls(g, D, P);
  for (const d of D.doors) drawDoor(g, d.t === 'secret' && !opt.gm ? { ...d, t: 'wall' } : d, P);
  if (D.field) { g.save(); g.beginPath(); g.rect(0, 0, D.w * P, D.h * P); g.clip(); }
  const order = { tree: 2, tent: 1, banner: 1, rug: -1, circle: -1, pit: -2, dais: -2, chalk: -2, tracks: -2 };
  const FIRE_T = new Set(['fire', 'brazier', 'torch', 'hearth', 'forge', 'candles']);
  D.items.slice().sort((a, b) => (order[a.t] || 0) - (order[b.t] || 0) || a.y - b.y).forEach(i => {
    if (i.gm && !opt.gm || i.t === 'trap' && !feat('traps') || i.t === 'chest' && !feat('treasure')) return;
    if (FIRE_T.has(i.t)) anim.fires.push({ x: i.x + .5, y: i.y + .5, big: i.t === 'fire' || i.t === 'hearth' || i.t === 'forge', phase: hash01(19, i.x, i.y) * 6.283 });
    const lr = LIGHT_REACH[i.t]; if (lr) { const L = { x: i.x + .5, y: i.y + .5, r: lr, cool: !FIRE_T.has(i.t), kind: i.t, phase: hash01(29, i.x, i.y) * 6.283 }; anim.lights.push(L); if (L.cool) anim.glows.push(L); }
    if (i.t === 'chest') {
      anim.chests.push(i);
      if (liveAnim) return;
    }
    if (i.t === 'trap') {
      anim.traps.push(i);
      if (liveAnim) return;
    }
    if (i.t === 'tree') {
      const tr = makeRng(i.x * 13 + i.y * 7), s = P * tr.range(.75, 1.15);
      anim.trees.push({ x: i.x + .5, y: i.y + .5, s, seed: i.x * 13 + i.y * 7, phase: hash01(23, i.x, i.y) * 6.283 });
      // Grounded soft shadow & trunk base stays anchored on the static canvas
      g.save(); g.translate((i.x + .5) * P, (i.y + .5) * P);
      g.fillStyle = INK.ink; g.globalAlpha = .14; g.beginPath(); g.ellipse(s * .14, s * .18, s * .92, s * .72, 0, 0, 7); g.fill();
      g.globalAlpha = 1; g.fillStyle = stuff('wood'); g.strokeStyle = INK.ink; g.lineWidth = 1.6;
      g.beginPath(); g.arc(0, 0, P * .14, 0, 7); g.fill(); g.stroke();
      g.restore();
      if (liveAnim) return;
      g.save(); g.translate((i.x + .5) * P, (i.y + .5) * P); drawTreeCanopy(g, s, i.x * 13 + i.y * 7, 0); g.restore();
      return;
    }
    g.save(); g.translate((i.x + .5) * P, (i.y + .5) * P); madeOf(PROPS[i.t] ? PROP_STUFF[i.t] : 'stone', () => (PROPS[i.t] || PROPS.rubble)(g, P, i, r)); g.restore();
  });
  if (D.field) { g.restore(); g.strokeStyle = INK.ink; g.lineWidth = 5; g.strokeRect(0, 0, D.w * P, D.h * P); }
  // Ambient drifting motes (outdoor fireflies/pollen or indoor dust/spores)
  const moteN = D.field ? 18 : 12;
  for (let k = 0; k < moteN; k++) {
    const rm = D.rooms[k % D.rooms.length];
    const c0 = rm && rm.cells.length ? rm.cells[Math.floor(hash01(81, k, D.w) * rm.cells.length)] : [D.w / 2, D.h / 2];
    anim.motes.push({ x: c0[0] + hash01(82, k, D.h), y: c0[1] + hash01(83, k, D.w), phase: hash01(84, k, 3) * 6.283, r: hash01(85, k, 7) });
  }
  for (const s of D.stairs) if (s.dir === 'in') anim.lights.push({ x: s.x + .5, y: s.y + .5, r: 3.4, day: true, phase: 0 });   // daylight spills in at the way in
  if (!liveAnim) { drawAnimFires(g, anim.fires, P, 0); drawGlows(g, anim.glows, P, 0); if (anim.dark) { g.save(); g.translate(-pad, -pad); drawLighting(g, D, { P, pad, anim }, 0); g.restore(); } }
  const img = { c, pad, P, anim, opt };
  if (!liveAnim || !anim.dark) drawKeys(g, D, P, opt);
  return img;
}
function drawKeys(g, D, P, opt) {
  const r = makeRng(D.w * 31 + D.rooms.length * 7 + D.level);
  if (opt.keys !== false) for (const o of D.rooms) {
    const x = o.cx * P, y = o.cy * P; g.font = `700 ${P * .62}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.beginPath(); g.arc(x, y, P * .48, 0, 7); g.fillStyle = INK.paper; g.fill(); g.lineWidth = 2; g.strokeStyle = INK.ink; g.stroke(); g.fillStyle = INK.ink; g.fillText(o.n, x, y + 1);
    if (opt.gm && !opt.hideMarks) for (const m of [...(o.mark ? [o.mark] : []), ...(o.marks || [])]) { const X = (m[0] + .5) * P, Y = (m[1] + .5) * P; g.beginPath(); g.arc(X, Y, P * .46, 0, 7); g.fillStyle = INK.ink; g.fill(); g.strokeStyle = INK.paper; g.lineWidth = 2; g.stroke(); g.save(); g.translate(X, Y + P * .27); g.strokeStyle = INK.ink; const q = pen(g, P * .78, 1.2); GLYPHS.skull(q, r); g.restore(); }
  }
}
const SERIF = '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';
function wetCells(D, g, P, r, anim, liveAnim) {
  g.fillStyle = INK.sea;
  const vertical = !!onRiver(D.kind);
  for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) if (G(D, x, y) === 3) {
    g.beginPath(); g.arc((x + .5) * P, (y + .5) * P, P * .82, 0, 7); g.fill();
    if (anim) {
      const bank = G(D, x + 1, y) !== 3 || G(D, x - 1, y) !== 3 || G(D, x, y + 1) !== 3 || G(D, x, y - 1) !== 3;
      if (hash01(5, x, y) < .62 || bank) anim.water.push({ x, y, bank, vertical, phase: hash01(9, x, y) });
    }
  }
  if (!liveAnim && anim) drawAnimWater(g, anim.water, P, 0);
}
// outline of the cave cells as smooth closed curves
function caveLoops(D) {
  const nx = new Map(), add = (a, b) => { const k = a[0] + ',' + a[1]; if (!nx.has(k)) nx.set(k, []); nx.get(k).push(b); };
  for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) if (G(D, x, y)) { if (!G(D, x, y - 1)) add([x, y], [x + 1, y]); if (!G(D, x + 1, y)) add([x + 1, y], [x + 1, y + 1]); if (!G(D, x, y + 1)) add([x + 1, y + 1], [x, y + 1]); if (!G(D, x - 1, y)) add([x, y + 1], [x, y]); }
  const loops = [];
  for (const [k] of nx) while (nx.get(k).length) { const s = k.split(',').map(Number), l = [s]; let c = nx.get(k).pop(); while (c[0] !== s[0] || c[1] !== s[1]) { l.push(c); const q = nx.get(c[0] + ',' + c[1]); if (!q || !q.length) break; c = q.pop(); } loops.push(l); }
  return loops.map(l => { let p = l.map(q => [q[0] + (hash01(3, q[0], q[1]) - .5) * .34, q[1] + (hash01(4, q[0], q[1]) - .5) * .34]); for (let k = 0; k < 2; k++) { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }); p = o; } return p; });
}
function drawDoor(g, d, P) {
  g.save(); g.translate((d.x + .5) * P, (d.y + .5) * P); if (!d.v) g.rotate(Math.PI / 2); g.translate(d.side ? P * .5 : -P * .5, 0);
  g.strokeStyle = INK.ink; g.lineWidth = 2.2; g.fillStyle = INK.paper; const b = (x, y, w, h, f) => { g.fillStyle = f || INK.paper; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); };
  if (d.t === 'wall') { g.lineWidth = 4.5; g.beginPath(); g.moveTo(0, -P * .5); g.lineTo(0, P * .5); g.stroke(); }
  else if (d.t === 'secret') { g.font = `700 ${P * .62}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (!d.v) g.rotate(-Math.PI / 2); g.fillStyle = INK.paper; g.beginPath(); g.arc(0, 0, P * .34, 0, 7); g.fill(); g.fillStyle = INK.ink; g.fillText('S', 0, 1); g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, P * .34, 0, 7); g.stroke(); }
  else if (d.t === 'gate') { for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(0, k * P * .19, 2.4, 0, 7); g.fillStyle = INK.ink; g.fill(); } g.beginPath(); g.moveTo(0, -P * .45); g.lineTo(0, P * .45); g.stroke(); }
  else if (d.t === 'open') { b(-P * .1, -P * .5, P * .2, P * .14, INK.ink); b(-P * .1, P * .36, P * .2, P * .14, INK.ink); }
  else { b(-P * .1, -P * .5, P * .2, P * .12, INK.ink); b(-P * .1, P * .38, P * .2, P * .12, INK.ink); b(-P * .13, -P * .34, P * .26, P * .68, stuff('wood')); if (d.t === 'locked') { g.beginPath(); g.arc(0, 0, P * .07, 0, 7); g.fillStyle = INK.ink; g.fill(); } }
  g.restore();
}
function shipwreck(g, s, P) {
  g.save(); g.translate(s.x * P, s.y * P); g.rotate(s.a); g.strokeStyle = INK.ink; g.fillStyle = INK.paper; g.lineWidth = 5; const l = 8.5 * P, w = 2.7 * P;
  g.beginPath(); g.moveTo(-l, -w * .6); g.quadraticCurveTo(l * .2, -w * 1.35, l, 0); g.quadraticCurveTo(l * .2, w * 1.35, -l, w * .6); g.closePath(); g.fill(); g.stroke();
  g.lineWidth = 1.2; g.save(); g.clip(); g.globalAlpha = .6; for (let y = -w; y < w; y += P * .34) { g.beginPath(); g.moveTo(-l, y); g.lineTo(l, y); g.stroke(); } g.restore();
  g.fillStyle = INK.sea; g.lineWidth = 3; g.beginPath(); g.moveTo(-P * 2, -w * .8); g.lineTo(-P, -w * .2); g.lineTo(-P * 1.6, w * .1); g.lineTo(-P * .3, w * .55); g.lineTo(P, w * .2); g.lineTo(P * .5, -w * .3); g.lineTo(P * 1.3, -w * .9); g.closePath(); g.fill(); g.stroke();
  for (const x of [-5.5, 4.5]) { g.beginPath(); g.arc(x * P, 0, P * .4, 0, 7); g.fillStyle = INK.paper; g.fill(); g.stroke(); } g.restore();
}
function drawRoad(g, D, P) {
  const rv = onRiver(D.kind), gaps = rv === 'broken' || rv === 'ford' ? [[0, D.w / 2 - 2.2], [D.w / 2 + 2.2, D.w]] : [[0, D.w]]; g.save(); g.lineCap = 'butt';
  for (const [a, b] of gaps) {
    const line = o => { g.beginPath(); for (let x = a; x <= b + .01; x += .5) { const y = roadY(D, x) + o + (o ? (hash01(31, x * 2, o * 4) - .5) * .16 : 0); x === a ? g.moveTo(x * P, y * P) : g.lineTo(x * P, y * P); } g.stroke(); };
    g.strokeStyle = INK.street || INK.paper; g.lineWidth = 3 * P; line(0); g.strokeStyle = INK.ink; g.lineWidth = 2.4; line(-1.5); line(1.5); g.globalAlpha = .4; g.lineWidth = 1.6; g.setLineDash([14, 9]); line(-.5); line(.5); g.setLineDash([]); g.globalAlpha = 1;
  }
  g.restore();
}
// a standing wooden bridge carrying the road over the river
function drawDeck(g, D, P) {
  const cx = D.w / 2, a = cx - 2.8, b = cx + 2.8, y = roadY(D, cx), w = 1.7;
  g.save(); g.translate(0, y * P); g.lineJoin = 'round';
  g.fillStyle = INK.ink; g.globalAlpha = .22; g.fillRect(a * P + 4, -w * P + 6, (b - a) * P, w * 2 * P); g.globalAlpha = 1;
  g.fillStyle = stuff('wood'); g.strokeStyle = INK.ink; g.lineWidth = 2.4; g.fillRect(a * P, -w * P, (b - a) * P, w * 2 * P); g.strokeRect(a * P, -w * P, (b - a) * P, w * 2 * P);
  g.lineWidth = 1.1; g.globalAlpha = .7; g.beginPath(); for (let x = a + .45; x < b; x += .45) { g.moveTo(x * P, -w * P); g.lineTo(x * P, w * P); } g.stroke(); g.globalAlpha = 1;
  g.lineWidth = 2.6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(a * P, s * (w - .18) * P); g.lineTo(b * P, s * (w - .18) * P); g.stroke(); for (let x = a; x <= b + .01; x += (b - a) / 4) { g.beginPath(); g.arc(x * P, s * (w - .18) * P, P * .12, 0, 7); g.fillStyle = stuff('wood'); g.fill(); g.stroke(); } }
  g.restore();
}
const longOf = i => Math.max(i.w || 1, i.h || 1), box = (g, x, y, w, h, f) => { g.fillStyle = f || INK.paper; g.fillRect(x, y, w, h); g.strokeStyle = INK.ink; g.strokeRect(x, y, w, h); };
const PROPS = {
  pillar(g, P) { g.beginPath(); g.arc(0, 0, P * .28, 0, 7); g.fillStyle = INK.ink; g.fill(); },
  table(g, P, i) { g.rotate(i.rot * 1.571); g.lineWidth = 2; box(g, -P * .42, -P * .26, P * .84, P * .52); g.lineWidth = 1; g.beginPath(); g.moveTo(-P * .42, 0); g.lineTo(P * .42, 0); g.stroke(); },
  barrel(g, P) { g.lineWidth = 2; g.strokeStyle = INK.ink; g.fillStyle = INK.paper; for (const q of [[-.14, .08, .22], [.18, -.1, .19]]) { g.beginPath(); g.arc(q[0] * P, q[1] * P, q[2] * P, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(q[0] * P, q[1] * P, q[2] * P * .5, 0, 7); g.stroke(); } },
  crate(g, P, i) { g.rotate(i.v * .2 - .3); g.lineWidth = 2; box(g, -P * .3, -P * .3, P * .6, P * .6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-P * .3, -P * .3); g.lineTo(P * .3, P * .3); g.moveTo(P * .3, -P * .3); g.lineTo(-P * .3, P * .3); g.stroke(); },
  brazier(g, P) { g.lineWidth = 2; g.strokeStyle = INK.ink; g.beginPath(); g.arc(0, 0, P * .28, 0, 7); g.fillStyle = INK.paper; g.fill(); g.stroke(); g.lineWidth = 1.4; for (let k = 0; k < 8; k++) { const a = k * .785; g.beginPath(); g.moveTo(Math.cos(a) * P * .07, Math.sin(a) * P * .07); g.lineTo(Math.cos(a) * P * .2, Math.sin(a) * P * .2); g.stroke(); } },
  fire(g, P, i) {
    // a fire pit: bed of ash, a ring of rough stones, logs laid crosswise; the flames are drawn live
    const r = makeRng(((i && i.x) || 0) * 31 + ((i && i.y) || 0) * 17 + 5), R = P * .62;
    g.fillStyle = INK.ink; g.globalAlpha = .16; g.beginPath(); g.ellipse(P * .05, P * .08, R * 1.25, R * 1.1, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    g.fillStyle = INK.ground ? '#5b5450' : INK.paper; g.beginPath(); g.arc(0, 0, R * .78, 0, 7); g.fill();
    g.fillStyle = INK.ink; g.globalAlpha = .35; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc((r() - .5) * R, (r() - .5) * R, P * .025, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.lineWidth = 1.6; g.strokeStyle = INK.ink;
    const n = 9;
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.283 + r() * .25, d = R * (.92 + r() * .08), s = P * (.13 + r() * .05), x = Math.cos(a) * d, y = Math.sin(a) * d;
      g.fillStyle = stuff('stone'); g.beginPath();
      for (let q = 0; q < 6; q++) { const b = q / 6 * 6.283 + a, e = s * (.75 + r() * .4); q ? g.lineTo(x + Math.cos(b) * e, y + Math.sin(b) * e * .85) : g.moveTo(x + Math.cos(b) * e, y + Math.sin(b) * e * .85); }
      g.closePath(); g.fill(); g.stroke();
    }
    g.fillStyle = stuff('wood'); g.lineWidth = 1.5;
    for (const [a, l] of [[.5, .62], [2.3, .58], [4.1, .6]]) {
      g.save(); g.rotate(a + r() * .3); g.beginPath(); g.roundRect ? g.roundRect(-P * l / 2, -P * .065, P * l, P * .13, P * .06) : g.rect(-P * l / 2, -P * .065, P * l, P * .13); g.fill(); g.stroke();
      g.beginPath(); g.arc(P * l / 2 - P * .03, 0, P * .04, 0, 7); g.stroke(); g.restore();
    }
  },
  bars(g, P) { g.lineWidth = 2; g.strokeStyle = INK.ink; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * P * .17, -P * .32); g.lineTo(k * P * .17, P * .32); g.stroke(); } g.beginPath(); g.moveTo(-P * .42, -P * .32); g.lineTo(P * .42, -P * .32); g.moveTo(-P * .42, P * .32); g.lineTo(P * .42, P * .32); g.stroke(); },
  rubble(g, P, i) { g.lineWidth = 1.6; g.strokeStyle = INK.ink; g.fillStyle = INK.paper; const r = makeRng(i.x * 71 + i.y); for (let k = 0; k < 6; k++) { const x = r.range(-.34, .34) * P, y = r.range(-.34, .34) * P, s = r.range(.05, .15) * P; g.beginPath(); g.moveTo(x - s, y + s * .6); g.lineTo(x - s * .4, y - s); g.lineTo(x + s, y - s * .3); g.lineTo(x + s * .6, y + s); g.closePath(); g.fill(); g.stroke(); } },
  tomb(g, P, i) { g.rotate(i.rot % 2 * 1.571); g.lineWidth = 2; const l = longOf(i) * P; box(g, -P * .3, -l / 2 + P * .06, P * .6, l - P * .12); g.lineWidth = 1.3; g.strokeRect(-P * .2, -l / 2 + P * .15, P * .4, l - P * .3); g.beginPath(); g.moveTo(0, -P * .24); g.lineTo(0, P * .16); g.moveTo(-P * .1, -P * .12); g.lineTo(P * .1, -P * .12); g.stroke(); },
  urn(g, P) { PROPS.barrel(g, P * .8); },
  statue(g, P) { g.lineWidth = 2; box(g, -P * .3, -P * .3, P * .6, P * .6); g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * .6283 - 1.571, s = (k % 2 ? .1 : .23) * P; g.lineTo(Math.cos(a) * s, Math.sin(a) * s); } g.closePath(); g.fillStyle = INK.ink; g.fill(); },
  altar(g, P) { g.lineWidth = 2.4; box(g, -P * .62, -P * .34, P * 1.24, P * .68); g.lineWidth = 1.3; g.beginPath(); g.arc(0, 0, P * .19, 0, 7); g.stroke(); for (const x of [-.44, .44]) { g.beginPath(); g.arc(x * P, 0, P * .07, 0, 7); g.fillStyle = INK.ink; g.fill(); } },
  throne(g, P) { g.lineWidth = 2.4; box(g, -P * .46, -P * .36, P * .92, P * .8); box(g, -P * .46, -P * .46, P * .92, P * .2, INK.ink); box(g, -P * .24, -P * .08, P * .48, P * .4); },
  pool(g, P) { g.lineWidth = 2; g.strokeStyle = INK.ink; g.beginPath(); g.ellipse(0, 0, P * .45, P * .34, 0, 0, 7); g.fillStyle = INK.sea; g.fill(); g.stroke(); g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, P * .26, P * .18, 0, 0, 7); g.stroke(); },
  shelf(g, P, i) { g.rotate(i.rot * 1.571); g.lineWidth = 2; box(g, -P * .45, -P * .2, P * .9, P * .34); g.lineWidth = 1.1; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(k * P * .12, -P * .2); g.lineTo(k * P * .12, P * .14); g.stroke(); } },
  bed(g, P, i) { g.rotate(i.rot * 1.571); g.lineWidth = 2; const l = longOf(i) * P, t = -l / 2, w = l > P ? .38 : .26; box(g, -P * w, t + P * .06, P * w * 2, l - P * .12); g.lineWidth = 1.2; g.strokeRect(-P * w * .7, t + P * .12, P * w * 1.4, P * (l > P ? .26 : .18)); g.beginPath(); g.moveTo(-P * w, t + P * (l > P ? .52 : .4)); g.lineTo(P * w, t + P * (l > P ? .52 : .4)); g.stroke(); },
  spike(g, P, i) { g.lineWidth = 1.8; g.strokeStyle = INK.ink; g.fillStyle = INK.paper; for (const q of [[-.14, .1, .2], [.18, -.06, .15]]) { g.beginPath(); for (let k = 0; k < 7; k++) { const a = k * .9, s = q[2] * P * (k % 2 ? 1 : .8); g.lineTo(q[0] * P + Math.cos(a) * s, q[1] * P + Math.sin(a) * s); } g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(q[0] * P, q[1] * P, 2, 0, 7); g.stroke(); } },
  shroom(g, P) { g.translate(0, P * .35); GLYPHS.shroom(pen(g, P * .75, 1.6), makeRng(1)); },
  bones(g, P, i) { g.rotate(i.rot * .8); g.strokeStyle = INK.ink; g.lineWidth = 2; for (const a of [-.5, .55]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-P * .3, 0); g.lineTo(P * .3, 0); g.stroke(); for (const x of [-.3, .3]) for (const y of [-.05, .05]) { g.beginPath(); g.arc(x * P, y * P, 1.8, 0, 7); g.stroke(); } g.restore(); } },
  nest(g, P) { g.strokeStyle = INK.ink; g.lineWidth = 1.5; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(0, 0, P * (.42 - k * .06), P * (.36 - k * .05), k * .5, 0, 7); g.stroke(); } g.fillStyle = INK.paper; for (const q of [[-.1, 0], [.1, -.06], [.03, .12]]) { g.beginPath(); g.ellipse(q[0] * P, q[1] * P, P * .08, P * .11, .3, 0, 7); g.fill(); g.stroke(); } },
  cart(g, P, i) { g.rotate(i.rot * 1.571 + (longOf(i) > 1 ? 1.571 : 0)); if (longOf(i) > 1) g.scale(1.9, 1.45); g.lineWidth = 2; box(g, -P * .36, -P * .24, P * .72, P * .48); g.fillStyle = INK.ink; for (const x of [-.22, .22]) for (const y of [-.31, .24]) g.fillRect(x * P - 4, y * P, 8, P * .08); },
  wagon(g, P, i) { g.rotate((i.tip || 0) * .9); g.lineWidth = 2.4; g.fillStyle = INK.ink; for (const x of [-.75, .75]) for (const y of [-.82, .68]) g.fillRect((x - .26) * P, y * P, P * .52, P * .14); box(g, -P * 1.25, -P * .66, P * 2.5, P * 1.32); g.lineWidth = 1.4; g.beginPath(); for (const x of [-.75, -.25, .25, .75]) { g.moveTo(x * P, -P * .66); g.quadraticCurveTo((x + .12) * P, 0, x * P, P * .66); } g.moveTo(P * 1.25, -P * .16); g.lineTo(P * 1.9, -P * .1); g.moveTo(P * 1.25, P * .16); g.lineTo(P * 1.9, P * .1); g.stroke(); },
  log(g, P) { g.rotate(1.45); g.lineWidth = 2.6; box(g, -P * 2.1, -P * .24, P * 4.2, P * .48); g.beginPath(); g.ellipse(P * 2.1, 0, P * .12, P * .24, 0, 0, 7); g.fillStyle = INK.paper; g.fill(); g.stroke(); g.lineWidth = 1.5; g.beginPath(); for (const [x, y] of [[-1.5, -.8], [-.6, .85], [.5, -.75], [1.2, .7]]) { g.moveTo(x * P, Math.sign(y) * P * .24); g.lineTo((x - .3) * P, y * P); } g.moveTo(-P * 1.7, 0); g.lineTo(P * 1.5, P * .04); g.stroke(); },
  planks(g, P, i) { if (i.flip) g.scale(-1, 1); g.lineWidth = 2; for (let k = 0; k < 5; k++) box(g, (-.9 + k * .44) * P, -P * (1.4 - (k === 4 ? .5 : 0)), P * .36, P * (2.8 - (k % 2) * .25 - (k === 4 ? 1 : 0))); },
  mast(g, P, i) { g.rotate(i.rot * .7 + .3); g.lineWidth = 2; box(g, -P * 1.2, -P * .1, P * 2.4, P * .2); },
  tent(g, P, i) { const s = P * (i.big ? 1.7 : 1.2); g.rotate(i.rot * 1.571); g.lineWidth = 2.4; box(g, -s * .6, -s * .45, s * 1.2, s * .9); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-s * .6, 0); g.lineTo(s * .6, 0); for (let k = -2; k <= 2; k++) { g.moveTo(k * s * .22, 0); g.lineTo(k * s * .25, s * .4); } g.stroke(); },
  menhir(g, P, i) { g.rotate(i.x * .7 + i.y); g.lineWidth = 2.6; g.strokeStyle = INK.ink; g.fillStyle = INK.paper; g.beginPath(); g.moveTo(-P * .4, P * .2); g.lineTo(-P * .34, -P * .2); g.lineTo(P * .3, -P * .26); g.lineTo(P * .42, P * .16); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-P * .1, -P * .12); g.lineTo(P * .06, P * .1); g.lineTo(P * .16, -P * .08); g.stroke(); },
  gateway(g, P) { g.strokeStyle = INK.ink; for (let k = 5; k > 0; k--) { g.lineWidth = k % 2 ? 2.5 : 1.2; g.beginPath(); g.ellipse(0, 0, P * .36 * k, P * .3 * k, k * .4, 0, 7); g.fillStyle = INK.paper; g.fill(); g.stroke(); } },
  tree(g, P, i) { const r = makeRng(i.x * 13 + i.y * 7), s = P * r.range(.75, 1.15); g.strokeStyle = INK.ink; g.fillStyle = inkFill('leafy'); g.lineWidth = 2.2; g.beginPath(); for (let k = 0; k <= 9; k++) { const a = k / 9 * 6.283, b = (k - .5) / 9 * 6.283; if (!k) g.moveTo(s, 0); else g.quadraticCurveTo(Math.cos(b) * s * 1.32, Math.sin(b) * s * 1.32, Math.cos(a) * s, Math.sin(a) * s); } g.fill(); g.stroke(); g.lineWidth = 1.3; g.beginPath(); g.arc(s * .1, s * .1, s * .55, .2, 1.6); g.stroke(); g.beginPath(); g.arc(-s * .1, -s * .1, s * .3, 3.4, 4.8); g.stroke(); },
  chest(g, P, i) {
    const s = i && i.big ? 1.18 : 1, w = P * .72 * s, h = P * .5 * s;
    g.lineWidth = 2.2;
    if (i && i.opened) {
      // Open lid folded behind + gleaming treasure coins inside
      box(g, -w / 2, -h * .92, w, h * .46);
      box(g, -w / 2, -h * .42, w, h * .92, INK.ground ? INK.shop || '#e0b84c' : INK.paper);
      g.lineWidth = 1.3; g.strokeStyle = INK.ink;
      for (const [cx, cy] of [[-.2, -.08], [.05, .04], [.22, -.1], [-.08, .18], [.16, .2]]) {
        g.beginPath(); g.arc(cx * w, cy * h, P * .075, 0, 7); g.fillStyle = INK.ground ? '#f6d860' : INK.paper; g.fill(); g.stroke();
      }
      return;
    }
    box(g, -w / 2, -h / 2, w, h);
    // Iron bands & lid seam
    g.lineWidth = 1.5; g.strokeStyle = INK.ink;
    g.beginPath();
    g.moveTo(-w / 2, -h * .08); g.lineTo(w / 2, -h * .08);
    g.moveTo(-w * .28, -h / 2); g.lineTo(-w * .28, h / 2);
    g.moveTo(w * .28, -h / 2); g.lineTo(w * .28, h / 2);
    g.stroke();
    // Heavy clasp / lockplate
    box(g, -P * .09 * s, -P * .12 * s, P * .18 * s, P * .22 * s, INK.ink);
    g.fillStyle = INK.paper; g.beginPath(); g.arc(0, -P * .01 * s, P * .035 * s, 0, 7); g.fill();
  },
  trap(g, P, i) {
    const col = INK.mark || INK.ink, kind = (i && i.trapKind) || 'dart';
    g.save();
    if (i && i.disarmed) g.globalAlpha = .42;
    g.strokeStyle = col; g.lineWidth = 1.9;
    if (kind === 'pit') {
      g.setLineDash([4, 3]); g.strokeRect(-P * .42, -P * .42, P * .84, P * .84); g.setLineDash([]);
      g.lineWidth = 1.3; g.beginPath();
      for (const q of [-.24, 0, .24]) { g.moveTo(q * P, -P * .38); g.lineTo(q * P, P * .38); }
      g.moveTo(-P * .34, -P * .12); g.lineTo(P * .34, P * .12); g.stroke();
    } else if (kind === 'tripwire') {
      g.beginPath(); g.moveTo(-P * .44, P * .22); g.lineTo(P * .44, -P * .22); g.stroke();
      for (const [px, py] of [[-.44, .22], [.44, -.22]]) { g.beginPath(); g.arc(px * P, py * P, P * .08, 0, 7); g.fillStyle = col; g.fill(); }
      g.lineWidth = 1.3; g.beginPath(); g.arc(0, 0, P * .16, 0, 7); g.stroke();
    } else if (kind === 'glyph') {
      g.beginPath(); g.arc(0, 0, P * .38, 0, 7); g.stroke();
      g.lineWidth = 1.3; g.beginPath();
      for (let k = 0; k < 6; k++) { const a = k * 1.0472; k ? g.lineTo(Math.cos(a) * P * .32, Math.sin(a) * P * .32) : g.moveTo(Math.cos(a) * P * .32, Math.sin(a) * P * .32); }
      g.closePath(); g.stroke();
    } else {
      g.setLineDash([4, 3]); g.strokeRect(-P * .38, -P * .38, P * .76, P * .76); g.setLineDash([]);
      g.beginPath(); g.moveTo(-P * .2, -P * .2); g.lineTo(P * .2, P * .2); g.moveTo(P * .2, -P * .2); g.lineTo(-P * .2, P * .2); g.stroke();
    }
    if (i && i.disarmed) {
      g.globalAlpha = .85; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-P * .44, P * .44); g.lineTo(P * .44, -P * .44); g.stroke();
    }
    g.restore();
  },
  stairs(g, P, i) { g.lineWidth = 2; box(g, -P * .5, -P * .5, P, P); for (let k = 0; k < 6; k++) { const y = -P * .42 + k * P * .17, w = P * (i.dir === 'down' ? .45 - k * .065 : .12 + k * .065); g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke(); } if (i.dir === 'in') { g.font = `italic 700 ${P * .5}px ${SERIF}`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = INK.paper; g.strokeText('Way in', 0, i.above ? -P * .62 : P * 1.02); g.fillStyle = INK.ink; g.fillText('Way in', 0, i.above ? -P * .62 : P * 1.02); } }
};

// ---------- 5-frame stepped ambient encounter animations & interactive enemy tokens ----------
const ANIM_FRAMES = 5;
let ANIM_WIND = 1;   // how hard the wind blows on outdoor maps: grass and trees lean and sway more
// ---------- weather on outdoor maps ----------
const WEATHERS = { clear: { name: 'Clear' }, wind: { name: 'Windy', wind: 2.2 }, rain: { name: 'Rain', rain: 1, dim: .08 }, storm: { name: 'Rainstorm', rain: 1.9, wind: 2.5, dim: .2 }, snow: { name: 'Snow', snow: 1, white: .1 }, blizzard: { name: 'Blizzard', snow: 2.2, wind: 2.7, white: .2 }, sand: { name: 'Sandstorm', sand: 1, wind: 2.8 } };
// everything moves a whole number of map widths or heights per cycle, so the loop has no seam
function drawWeather(g, D, img, frame, kind) {
  const W = WEATHERS[kind]; if (!W || kind === 'clear') return;
  const P = img.P, w = D.w * P, h = D.h * P, u = frame / ANIM_FRAMES % 1, line = !INK.ground;
  if (!img.wx) { const r = makeRng(D.w * 7 + D.h * 13); img.wx = Array.from({ length: 900 }, () => ({ x: r() * w, y: r() * h, s: r(), ph: r() })); }
  g.save(); g.translate(img.pad, img.pad); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineCap = 'round';
  if (W.dim) { g.fillStyle = INK.dark ? '#000' : '#26303c'; g.globalAlpha = W.dim; g.fillRect(0, 0, w, h); }
  if (W.white) { g.fillStyle = INK.dark ? INK.ink : '#ffffff'; g.globalAlpha = W.white * (line ? .6 : 1); g.fillRect(0, 0, w, h); }
  const n = (k) => Math.round(img.wx.length * k), wind = W.wind || 1;
  if (W.rain) {
    const slant = .12 + (wind - 1) * .25, len = P * (.45 + W.rain * .12);
    g.strokeStyle = line ? INK.ink : INK.dark ? '#c9d6e6' : '#4f6f8f'; g.lineWidth = 1.1;
    g.beginPath();
    for (const p of img.wx.slice(0, n(.32 * W.rain))) {
      const y = (p.y + u * h * 3) % h, x = ((p.x + y * slant) % w + w) % w;
      g.moveTo(x, y); g.lineTo(x - len * slant, y - len);
    }
    g.globalAlpha = line ? .35 : .5; g.stroke();
    // little splashes coming and going
    g.lineWidth = 1;
    for (const p of img.wx.slice(0, n(.08 * W.rain))) {
      const k = (u * 4 + p.ph) % 1; g.globalAlpha = Math.sin(k * Math.PI) * (line ? .3 : .45);
      g.beginPath(); g.ellipse(p.y % w, p.x % h, P * (.08 + k * .16), P * (.04 + k * .08), 0, 0, 7); g.stroke();
    }
  }
  if (W.snow) {
    const drift = wind > 1.5 ? 2 : 0;
    for (const p of img.wx.slice(0, n(.3 * W.snow))) {
      const y = (p.y + u * h * (wind > 1.5 ? 2 : 1)) % h, x = ((p.x + u * w * drift + Math.sin(u * 6.283 * 2 + p.ph * 6.283) * P * .5) % w + w) % w, s = P * (.04 + p.s * .06);
      g.globalAlpha = .85; g.beginPath(); g.arc(x, y, s, 0, 7);
      if (line) { g.fillStyle = INK.paper; g.fill(); g.strokeStyle = INK.ink; g.lineWidth = .8; g.globalAlpha = .5; g.stroke(); } else { g.fillStyle = INK.dark ? INK.ink : '#ffffff'; g.fill(); }
    }
  }
  if (W.sand) {
    // a tan haze that thickens and thins, with grit streaming across
    const thick = .3 + Math.sin(u * 6.283 * 2) * .06;
    g.fillStyle = INK.dark ? '#6b5a3a' : line ? INK.ink : '#d6b273'; g.globalAlpha = line ? thick * .22 : thick; g.fillRect(0, 0, w, h);
    g.strokeStyle = INK.dark ? '#c9b48a' : line ? INK.ink : '#a8823f'; g.lineWidth = 1.2; g.globalAlpha = line ? .3 : .45; g.beginPath();
    for (const p of img.wx.slice(0, n(.45))) { const x = (p.x + u * w * 3) % w, y = p.y + Math.sin(u * 6.283 * 3 + p.ph * 6.283) * P * .3, L = P * (.3 + p.s * .5); g.moveTo(x - L, y); g.lineTo(x, y + L * .08); }
    g.stroke();
    g.fillStyle = INK.dark ? '#e0cfa6' : line ? INK.ink : '#8a6a33';
    for (const p of img.wx.slice(450, 450 + n(.25))) { const x = (p.y * 1.7 + u * w * 4) % w, y = (p.x * .6) % h; g.globalAlpha = .5; g.beginPath(); g.arc(x, y, P * .03, 0, 7); g.fill(); }
  }
  if (W.wind) {
    // gusts: curling streaks blowing across, fading in and out
    g.strokeStyle = INK.dark ? INK.ink : line ? INK.ink : '#ffffff'; g.lineWidth = 1.5;
    for (const p of img.wx.slice(0, n(.02 * wind))) {
      const x = (p.x + u * w * 2) % w, y = p.y, L = P * (1.6 + p.s * 1.8), k = (u * 2 + p.ph) % 1;
      g.globalAlpha = Math.sin(k * Math.PI) * (line ? .4 : .6);
      g.beginPath(); g.moveTo(x - L, y); g.bezierCurveTo(x - L * .5, y - P * .25, x - L * .3, y + P * .2, x, y); g.arc(x, y - P * .12, P * .12, Math.PI / 2, -Math.PI * 1.3, true); g.stroke();
    }
  }
  g.restore();
}
function drawAnimWater(g, water, P, frame) {
  if (!water || !water.length) return;
  const f = ((frame % ANIM_FRAMES) + ANIM_FRAMES) % ANIM_FRAMES;
  const shift = (f / ANIM_FRAMES);
  g.save();
  g.lineCap = 'round';
  for (const w of water) {
    const ph = (shift + w.phase) % 1;
    const X = w.x * P, Y = w.y * P;
    // Flowing current wavelets
    g.strokeStyle = INK.ink;
    g.lineWidth = 1.35;
    g.globalAlpha = .48 + Math.sin(ph * 6.283) * .16;
    if (w.vertical) {
      const oy = Math.sin(ph * 6.283) * P * .2;
      g.beginPath();
      g.moveTo(X + P * .32, Y + P * .15 + oy);
      g.quadraticCurveTo(X + P * .18, Y + P * .36 + oy, X + P * .32, Y + P * .58 + oy);
      g.moveTo(X + P * .66, Y + P * .28 + oy * .8);
      g.quadraticCurveTo(X + P * .78, Y + P * .48 + oy * .8, X + P * .66, Y + P * .68 + oy * .8);
      g.stroke();
    } else {
      const ox = Math.sin(ph * 6.283) * P * .2;
      g.beginPath();
      g.moveTo(X + P * .12 + ox, Y + P * .48);
      g.quadraticCurveTo(X + P * .3 + ox, Y + P * .34, X + P * .46 + ox, Y + P * .48);
      g.quadraticCurveTo(X + P * .62 + ox, Y + P * .34, X + P * .78 + ox, Y + P * .48);
      g.stroke();
    }
    // Soft highlight shimmer / bank foam ripple
    const shine = w.bank ? .42 : Math.max(0, Math.sin(ph * 6.283)) * .35;
    if (shine > .02) {
      g.strokeStyle = INK.paper;
      g.lineWidth = 1.2;
      g.globalAlpha = shine;
      const sx = X + P * (.5 + Math.sin(ph * 6.283) * .22), sy = Y + P * (.25 + (w.phase * .5));
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + (w.vertical ? 0 : P * .26), sy + (w.vertical ? P * .26 : 0));
      g.stroke();
    }
  }
  g.restore();
}

function drawAnimGrass(g, grass, P, frame) {
  if (!grass || !grass.length) return;
  const f = ((frame % ANIM_FRAMES) + ANIM_FRAMES) % ANIM_FRAMES;
  const t = (f / ANIM_FRAMES) * 6.283;
  g.save();
  g.strokeStyle = INK.ink;
  g.lineCap = 'round';
  for (const b of grass) {
    const sway = (Math.sin(t * (ANIM_WIND > 1 ? 2 : 1) + b.x * .38 + b.y * .16 + b.phase) * P * .16 + (ANIM_WIND - 1) * P * .1) * ANIM_WIND;
    const bx = b.x * P, by = b.y * P, h = P * .3 * b.h;
    g.lineWidth = b.reed ? 1.45 : 1.15;
    g.globalAlpha = b.reed ? .68 : .52;
    g.beginPath();
    // 3 hand-inked grass blades swaying together in the breeze
    g.moveTo(bx - P * .07, by);
    g.quadraticCurveTo(bx - P * .1 + sway * .5, by - h * .55, bx - P * .14 + sway, by - h * .85);
    g.moveTo(bx, by);
    g.quadraticCurveTo(bx + sway * .55, by - h * .6, bx + sway * 1.15, by - h);
    g.moveTo(bx + P * .07, by);
    g.quadraticCurveTo(bx + P * .1 + sway * .5, by - h * .5, bx + P * .15 + sway * .95, by - h * .78);
    g.stroke();
  }
  g.restore();
}

function drawTreeCanopy(g, s, seed, swayRad) {
  g.save();
  g.rotate(swayRad);
  g.strokeStyle = INK.ink; g.fillStyle = inkFill('leafy'); g.lineWidth = 2.2;
  g.beginPath();
  for (let k = 0; k <= 9; k++) {
    const a = k / 9 * 6.283, b = (k - .5) / 9 * 6.283;
    const bump = 1.28 + Math.sin(seed + k * 2.1) * .06;
    if (!k) g.moveTo(s, 0);
    else g.quadraticCurveTo(Math.cos(b) * s * bump, Math.sin(b) * s * bump, Math.cos(a) * s, Math.sin(a) * s);
  }
  g.fill(); g.stroke();
  g.lineWidth = 1.3;
  g.beginPath(); g.arc(s * .1, s * .1, s * .55, .2, 1.6); g.stroke();
  g.beginPath(); g.arc(-s * .1, -s * .1, s * .3, 3.4, 4.8); g.stroke();
  g.restore();
}

function drawAnimTrees(g, trees, P, frame) {
  if (!trees || !trees.length) return;
  const f = ((frame % ANIM_FRAMES) + ANIM_FRAMES) % ANIM_FRAMES;
  const t = (f / ANIM_FRAMES) * 6.283;
  for (const tr of trees) {
    const w = Math.sin(t * (ANIM_WIND > 1 ? 2 : 1) + tr.x * .28 + tr.y * .14 + tr.phase) * ANIM_WIND * .8 + (ANIM_WIND - 1) * .5;
    const dx = w * P * .1, dy = Math.cos(t + tr.phase) * P * .04;
    g.save();
    g.translate(tr.x * P + dx, tr.y * P + dy);
    drawTreeCanopy(g, tr.s, tr.seed, w * .085);
    g.restore();
  }
}

function drawAnimFires(g, fires, P, frame) {
  if (!fires || !fires.length) return;
  const f = ((frame % ANIM_FRAMES) + ANIM_FRAMES) % ANIM_FRAMES;
  const t = (f / ANIM_FRAMES) * 6.283;
  g.save();
  for (const fl of fires) {
    const pulse = Math.sin(t + fl.phase), pulse2 = Math.cos(t * 2 + fl.phase);
    const x = fl.x * P, y = fl.y * P, rad = P * (fl.big ? 1.85 : 1.15) * (1 + pulse * .12);
    // Warm flickering radial glow halo
    const grd = g.createRadialGradient(x, y, P * .08, x, y, rad);
    if (INK.ground) {
      grd.addColorStop(0, 'rgba(255, 196, 72, 0.42)');
      grd.addColorStop(.55, 'rgba(242, 132, 42, 0.16)');
      grd.addColorStop(1, 'rgba(242, 132, 42, 0)');
    } else {
      grd.addColorStop(0, 'rgba(180, 130, 50, 0.22)');
      grd.addColorStop(1, 'rgba(180, 130, 50, 0)');
    }
    g.fillStyle = grd;
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    // layered flames: a dark-orange outer tongue, a gold middle and a pale core, each swaying on its own
    const fs = P * (fl.big ? .36 : .2), line = !INK.ground;
    const layers = fl.big ? [[1, '#e0582a'], [.74, '#f4a236'], [.44, '#ffe58a']] : [[1, '#f4a236'], [.55, '#ffe58a']];
    const tongue = (cx, sc, col, k, outline) => {
      const s = fs * sc, lean = Math.sin(t * 2 + fl.phase + k * 1.3) * s * .32 + (ANIM_WIND - 1) * s * .5, h = s * (1.2 + Math.sin(t * 3 + fl.phase * 2 + k * 1.7) * .16);
      g.beginPath(); g.moveTo(cx - s * .55, y + s * .25);
      g.bezierCurveTo(cx - s * .7, y - s * .25, cx - s * .2 + lean * .5, y - h * .6, cx + lean, y - h);
      g.bezierCurveTo(cx + s * .2 + lean * .5, y - h * .55, cx + s * .7, y - s * .2, cx + s * .55, y + s * .25);
      g.closePath(); g.fillStyle = line ? (k ? INK.paper : INK.paper) : col; g.fill();
      if (outline) { g.strokeStyle = INK.ink; g.lineWidth = 1.4; g.stroke(); } else if (line) { g.strokeStyle = INK.ink; g.lineWidth = .9; g.stroke(); }
    };
    if (fl.big) { tongue(x - fs * .42, .55, layers[0][1], 3, true); tongue(x + fs * .45, .5, layers[0][1], 4, true); }
    layers.forEach(([sc, col], k) => tongue(x, sc, col, k, k === 0));
    // smoke curling up and away from the big fires
    if (fl.big) for (let k = 0; k < 3; k++) {
      const u = (f / ANIM_FRAMES + k / 3 + fl.phase / 6.283) % 1, sx = x + Math.sin(u * 5 + fl.phase) * fs * .5 + u * fs * 2.2 * (ANIM_WIND - .6), sy = y - fs * 1.3 - u * P * 1.6;
      g.globalAlpha = Math.sin(u * Math.PI) * (line ? .22 : .28); g.fillStyle = line ? INK.ink : '#9a9592';
      g.beginPath(); g.arc(sx, sy, P * (.1 + u * .22), 0, 7); g.fill(); g.globalAlpha = 1;
    }
    // Tiny rising ember spark
    const ey = ((f + fl.phase * 3) % ANIM_FRAMES) / ANIM_FRAMES;
    g.fillStyle = INK.ground ? '#ffde73' : INK.ink;
    g.globalAlpha = Math.sin(ey * Math.PI) * .9;
    g.beginPath(); g.arc(x + Math.sin(fl.phase + ey * 5) * fs * .65, y - fs * (.8 + ey * 1.4), P * .045, 0, 7); g.fill();
    g.globalAlpha = 1;
  }
  g.restore();
}

function drawAnimMotes(g, motes, D, P, frame) {
  if (!motes || !motes.length) return;
  const f = ((frame % ANIM_FRAMES) + ANIM_FRAMES) % ANIM_FRAMES;
  const t = (f / ANIM_FRAMES) * 6.283;
  g.save();
  for (const m of motes) {
    const a = .22 + .42 * (.5 + .5 * Math.sin(t + m.phase));
    const mx = (m.x + Math.sin(t + m.phase) * .28) * P;
    const my = (m.y + Math.cos(t + m.phase * 1.3) * .22) * P;
    g.globalAlpha = a;
    g.fillStyle = D.field && INK.ground ? '#fff4a8' : INK.ink;
    g.beginPath(); g.arc(mx, my, P * (D.field ? .07 : .045), 0, 7); g.fill();
  }
  g.restore();
}

// ---------- lighting: the dark between the lights ----------
const LIGHT_REACH = { torch: 2.8, candles: 2, brazier: 3.4, fire: 4.2, hearth: 4, forge: 4, glowshroom: 2.4, crystal: 2.6, gateway: 3.6 };
// how dark a place is with no light at all: caves darkest, towers have windows, ruins are open to the sky
function darknessOf(D) {
  if (D.field || (D.house && !D.cellar) || D.kind === 'ruin') return 0;
  return D.cave ? .7 : D.layout === 'tower' ? .42 : .6;
}
const glowCap = () => INK.ground ? (INK.glow || '#8ff0d4') : INK.paper;
// the darkness for one animation frame, kept small and stretched, which also blurs it softly
function lightFrame(D, img, frame) {
  frame = Math.round(frame * 4) / 4 % ANIM_FRAMES;   // 20 steps a cycle, each drawn once
  const a = img.anim, key = INK.ink + INK.paper;
  if (!a.lf || a.lf.key !== key) a.lf = { key, frames: [] };
  if (a.lf.frames[frame * 4]) return a.lf.frames[frame * 4];
  const S = 8, P = img.P, off = img.pad / P, c = document.createElement('canvas'); c.width = Math.ceil((D.w + off * 2) * S); c.height = Math.ceil((D.h + off * 2) * S);
  const g = c.getContext('2d'), t = frame / ANIM_FRAMES * 6.283, line = !INK.ground;
  g.fillStyle = INK.dark ? '#000' : line ? INK.ink : '#0d0b1c'; g.globalAlpha = a.dark * (INK.dark ? .62 : line ? .55 : 1);
  // only the floor and the rock just around it go dark, not the blank page beyond
  for (let y = -1; y <= D.h; y++) for (let x = -1; x <= D.w; x++) { let near = false; for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) if (G(D, x + dx, y + dy)) { near = true; break; } if (near) g.fillRect((x + off) * S, (y + off) * S, S, S); }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-out';
  for (const L of a.lights) {
    const wob = L.day ? 1 : L.cool ? 1 + Math.sin(t + L.phase) * .06 : 1 + Math.sin(t * 2 + L.phase) * .07 + Math.sin(t * 3 + L.phase * 2) * .04;
    const x = (L.x + off) * S, y = (L.y + off) * S, rad = L.r * S * wob;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(.45, 'rgba(0,0,0,.85)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  return a.lf.frames[frame * 4] = c;
}
function drawLighting(g, D, img, frame) {
  if (!img.anim.dark) return;
  const c = lightFrame(D, img, frame), P = img.P, off = img.pad / P;
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(c, 0, 0, c.width, c.height, 0, 0, c.width / 8 * P, c.height / 8 * P); g.restore();
  void off;
}
// soft coloured glow and drifting spores around mushrooms, crystals and portals
function drawGlows(g, glows, P, frame) {
  if (!glows || !glows.length) return;
  const t = frame / ANIM_FRAMES * 6.283;
  g.save();
  for (const L of glows) {
    const x = L.x * P, y = L.y * P, pulse = .5 + .5 * Math.sin(t + L.phase), rad = P * (1.5 + pulse * .35) * (L.kind === 'gateway' ? 1.6 : 1);
    if (INK.ground) {
      const rgb = L.kind === 'glowshroom' ? '110, 240, 205' : '190, 140, 255';
      const grd = g.createRadialGradient(x, y, P * .05, x, y, rad);
      grd.addColorStop(0, `rgba(${rgb}, ${.55 + pulse * .25})`); grd.addColorStop(.5, `rgba(${rgb}, .22)`); grd.addColorStop(1, `rgba(${rgb}, 0)`);
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
    // two spores floating up and fading
    for (let k = 0; k < 2; k++) {
      const u = ((frame + k * 2.5 + L.phase) % ANIM_FRAMES) / ANIM_FRAMES;
      g.globalAlpha = Math.sin(u * Math.PI) * .8; g.fillStyle = INK.ground ? (L.kind === 'glowshroom' ? '#d6fff2' : '#efe0ff') : INK.ink;
      g.beginPath(); g.arc(x + Math.sin(L.phase * 3 + k * 2 + u * 4) * P * .3, y - P * (.15 + u * .7), P * .04, 0, 7); g.fill();
      g.globalAlpha = 1;
    }
  }
  g.restore();
}

function drawDungeonAnim(g, D, img, frame, opt) {
  const P = img.P, a = img.anim;
  if (!a) return;
  g.save();
  g.translate(img.pad, img.pad);
  g.lineCap = g.lineJoin = 'round';
  if (D.field) { g.save(); g.beginPath(); g.rect(0, 0, D.w * P, D.h * P); g.clip(); }
  drawAnimWater(g, a.water, P, frame);
  if (D.field) drawAnimGrass(g, a.grass, P, frame);
  // Live interactive traps (Storyteller view) & chests
  if (opt.gm) {
    for (const tr of a.traps) {
      g.save(); g.translate((tr.x + .5) * P, (tr.y + .5) * P);
      PROPS.trap(g, P, tr);
      g.restore();
    }
  }
  for (const ch of a.chests) {
    g.save(); g.translate((ch.x + .5) * P, (ch.y + .5) * P);
    madeOf('gold', () => PROPS.chest(g, P, ch));
    // Subtle 5-frame treasure glint on closed chests
    const glint = Math.pow(Math.max(0, Math.sin(frame / ANIM_FRAMES * 6.283 + ch.x + ch.y)), 6);
    if (!ch.opened && glint > .05) {
      g.globalAlpha = glint; g.strokeStyle = INK.ground ? '#fff6b8' : INK.ink; g.lineWidth = 1.6;
      const gx = P * .26, gy = -P * .22, s = P * .12;
      g.beginPath(); g.moveTo(gx - s, gy); g.lineTo(gx + s, gy); g.moveTo(gx, gy - s); g.lineTo(gx, gy + s); g.stroke();
    }
    g.restore();
  }
  if (a.dark && opt.light !== false) { g.save(); g.translate(-img.pad, -img.pad); drawLighting(g, D, img, frame); g.restore(); }
  drawGlows(g, a.glows, P, frame);
  drawAnimFires(g, a.fires, P, frame);
  if (D.field) drawAnimTrees(g, a.trees, P, frame);
  drawAnimMotes(g, a.motes, D, P, frame);
  if (D.field) g.restore();
  if (a.dark) drawKeys(g, D, P, img.opt);
  g.restore();
}

function drawDungeonTokens(g, D, img, tokens, opt) {
  const bars = !opt || opt.bars !== false;       // health bars, unless the storyteller keeps them from players
  if (!tokens || !tokens.length) return;
  const P = img.P, hoverId = opt && opt.hoverId, dragId = opt && opt.dragId;
  g.save();
  g.translate(img.pad, img.pad);
  g.lineCap = g.lineJoin = 'round';
  const accent = INK.ground ? '#9e2a2b' : INK.ink;
  const bossCol = INK.ground ? '#7b1e26' : INK.ink;
  for (const tok of tokens) {
    const x = tok.x * P, y = tok.y * P;
    const isBoss = tok.role === 'boss';
    const npc = tok.role === 'npc', r = P * (isBoss ? .52 : npc ? .43 : .44);
    const active = tok.id === hoverId || tok.id === dragId || opt && opt.held === tok.id, hero = tok.role === 'hero', picked = opt && opt.sel && opt.sel.has(tok.id);
    g.save(); if (tok.veil) g.globalAlpha = .5;
    if (tok.dead) g.globalAlpha = .48;
    // Soft tabletop drop shadow
    g.fillStyle = 'rgba(0,0,0,0.26)';
    g.beginPath(); g.arc(x + 2, y + 3, r, 0, 7); g.fill();
    // Hover / drag halo
    if (active) {
      g.strokeStyle = INK.ground ? '#f4c95d' : INK.ink;
      g.lineWidth = 4;
      g.beginPath(); g.arc(x, y, r + 4, 0, 7); g.stroke();
    }
    if (opt && opt.turn && opt.turn.has(tok.id)) { g.save(); g.strokeStyle = '#f4c95d'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.stroke(); g.strokeStyle = INK.ink; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r + 8, 0, 7); g.stroke(); g.restore(); }
    if (picked) { g.save(); g.strokeStyle = INK.ground ? '#f4c95d' : INK.ink; g.lineWidth = 3; g.setLineDash([5, 4]); g.beginPath(); g.arc(x, y, r + 7, 0, 7); g.stroke(); g.restore(); }
    // Token body
    g.fillStyle = hero ? (INK.ground ? '#2d6f94' : INK.paper) : npc ? (INK.ground ? '#a9b57c' : INK.paper) : isBoss ? bossCol : accent;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = INK.paper; g.lineWidth = 2.4; g.stroke();
    g.strokeStyle = INK.ink; g.lineWidth = 1.6;
    g.beginPath(); g.arc(x, y, r + 1.2, 0, 7); g.stroke();
    if (isBoss) {
      // Boss double-ring + crisp mini crown
      g.strokeStyle = INK.paper; g.lineWidth = 1.3;
      g.beginPath(); g.arc(x, y, r - 4, 0, 7); g.stroke();
      const cy = y - r - 3;
      g.fillStyle = INK.ground ? '#f4c95d' : INK.paper;
      g.strokeStyle = INK.ink; g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x - 7, cy + 3); g.lineTo(x - 8, cy - 4); g.lineTo(x - 3, cy); g.lineTo(x, cy - 6);
      g.lineTo(x + 3, cy); g.lineTo(x + 8, cy - 4); g.lineTo(x + 7, cy + 3); g.closePath();
      g.fill(); g.stroke();
    } else if (tok.role === 'ranged') {
      // Small ranged pip at top
      g.fillStyle = INK.paper; g.strokeStyle = INK.ink; g.lineWidth = 1.2;
      g.beginPath(); g.arc(x, y - r + 1, 3.2, 0, 7); g.fill(); g.stroke();
    }
    if (hero) { g.strokeStyle = INK.ink; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, r - 4, 0, 7); g.stroke(); }
    // Crisp monogram + number
    g.fillStyle = hero && !INK.ground ? INK.ink : INK.paper;
    g.font = `700 ${Math.round(P * (tok.short.length > 2 ? .32 : .37))}px ${SERIF}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(tok.short, x, y + 1);
    if (npc) {                                    // townsfolk are a portrait, so nobody mistakes them for a foe
      drawFace(g, x, y, r, tok.folk, tok.face);
      if (tok.named && opt && opt.names) { g.font = `700 ${Math.round(P * .27)}px ${SERIF}`; g.textBaseline = 'top'; g.lineWidth = 3.5; g.strokeStyle = INK.paper; const n = tok.name.split(' ')[0], ny = y + r + (bars && tok.hp < tok.maxHp && !tok.dead ? 9 : 3); g.strokeText(n, x, ny); g.fillStyle = INK.ink; g.fillText(n, x, ny); g.textBaseline = 'middle'; }
    }
    // the adventurer's name under their marker
    if (hero && tok.name) {
      g.font = `700 ${Math.round(P * .3)}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'top';
      const ny = y + r + (bars && tok.hp < tok.maxHp && !tok.dead ? 9 : 3), label = tok.name.length > 16 ? tok.name.slice(0, 15) + '…' : tok.name;
      g.lineWidth = 3.5; g.strokeStyle = INK.paper; g.lineJoin = 'round'; g.strokeText(label, x, ny); g.fillStyle = INK.ink; g.fillText(label, x, ny); g.textBaseline = 'middle';
    }
    // Mini HP bar if damaged and alive
    if (bars && !tok.dead && tok.hp < tok.maxHp && tok.maxHp > 0) {
      const bw = r * 1.5, bh = 4, bx = x - bw / 2, by = y + r + 3;
      g.fillStyle = INK.ink; g.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      g.fillStyle = '#4caf50'; g.fillRect(bx, by, bw * clamp(tok.hp / tok.maxHp, 0, 1), bh);
    }
    // Defeated inked X
    if (tok.dead) {
      g.globalAlpha = .92;
      g.strokeStyle = INK.paper; g.lineWidth = 4.2;
      g.beginPath(); g.moveTo(x - r * .55, y - r * .55); g.lineTo(x + r * .55, y + r * .55); g.moveTo(x + r * .55, y - r * .55); g.lineTo(x - r * .55, y + r * .55); g.stroke();
      g.strokeStyle = INK.ink; g.lineWidth = 2.2; g.stroke();
    }
    g.restore();
  }
  for (const tok of tokens) if (tok.cond && !tok.dead) drawConds(g, tok, tok.x * P, tok.y * P, P * (tok.role === 'boss' ? .52 : tok.role === 'npc' ? .43 : .44), P);
  g.restore();
}
