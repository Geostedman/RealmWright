// ---------- what stands in the squares and parks of a town: the fountain or well, market stalls, and trees ----------
function treeSolid(S, x, y, k, kind, h, few) {    // k: height in miles. h: a number from 0 to 1 that belongs to the tree. few: fewer sides, for small ones
  const leaf = { leafy: 'L0', conifer: 'L1', palm: 'L2', leafgold: 'T0', leafred: 'T1', bloom: 'T2', snowpine: 'T3' }[kind] || 'L0', a = h * 6.28;
  if (kind === 'dead') { solidSpire(S, ngon(x, y, k * .09, 5), 0, k * .95, 'dark'); for (let i = 0; i < 4; i++) { const b = a + i * 1.7, l = k * .34, z = k * (.3 + i * .12), c = Math.cos(b), s = Math.sin(b); solidFace(S, [[x, y, z], [x + c * l, y + s * l, z + k * .26], [x, y, z + k * .09]], 'dark', [s, -c, 0]); solidFace(S, [[x, y, z], [x + c * l, y + s * l, z + k * .26], [x, y, z + k * .09]], 'dark', [-s, c, 0]); } return; }
  if (kind === 'palm') {
    const tx = x + Math.cos(a) * k * .16, ty = y + Math.sin(a) * k * .08; solidRise(S, ngon(x, y, k * .06, 5), 0, ngon(tx, ty, k * .04, 5), k * .8, 'wood', null);
    for (let i = 0; i < 7; i++) { const b = a + i * .898, c = Math.cos(b), s = Math.sin(b), w = k * .1, m = k * .28, e = k * .5; solidFace(S, [[tx, ty, k * .8], [tx + c * m - s * w, ty + s * m + c * w, k * .86], [tx + c * e, ty + s * e, k * .66], [tx + c * m + s * w, ty + s * m - c * w, k * .86]], leaf, [c * .35, s * .35, 1]); } return;
  }
  if (kind === 'cactus') { solidRise(S, ngon(x, y, k * .1, 6), 0, ngon(x, y, k * .085, 6), k * .82, 'L1', 'L1'); for (const d of [-1, 1]) { const c = Math.cos(a) * d, s = Math.sin(a) * d * .5, z = k * (d > 0 ? .3 : .42), q = slab(x + c * k * .17, y + s * k * .17, k * .2, k * .1, Math.atan2(s, c)), e = slab(x + c * k * .24, y + s * k * .24, k * .1, k * .1, Math.atan2(s, c)); solidBlock(S, q, z, z + k * .1, 'L1'); solidBlock(S, e, z + k * .1, z + k * .32, 'L1'); } return; }
  const soften = () => { for (const f of S.faces) if (f.c === leaf) f.soft = true; S.rim = k * .035; S.mid = [x, y, k * .6]; };   // inked around the outside only
  solidRise(S, ngon(x, y, k * .065, few ? 3 : 4), 0, ngon(x, y, k * .055, few ? 3 : 4), k * .34, 'wood', null);
  if (kind === 'conifer' || kind === 'snowpine') { for (const [z, r, t] of [[.2, .34, .74], [.48, .25, 1.12]]) solidSpire(S, ngon(x, y, k * r, few ? 5 : 6, a), k * z, k * t, leaf); if (few) soften(); return; }
  // a lumpy round crown
  const ring = (r, z) => [ngon(x, y, k * r, few ? 6 : 8, a).map((q, i) => { const w = 1 + .1 * Math.cos(i * 2.36 + h * 9); return [x + (q[0] - x) * w, y + (q[1] - y) * w]; }), k * z], tiers = few ? [ring(.24, .26), ring(.42, .56), ring(.2, .98)] : [ring(.2, .26), ring(.4, .46), ring(.36, .74), ring(.17, .98)], last = tiers.length - 2;
  for (let i = 0; i <= last; i++) solidRise(S, tiers[i][0], tiers[i][1], tiers[i + 1][0], tiers[i + 1][1], leaf, i === last ? leaf : null); soften();
}
// a market stall under striped cloth, turned by a
function stallSolid(add, px, py, a, k, own, first) {   // own: the town's colors. first: the stall that sells what the town lives from
  const Q = add(px, py, .012), at = (u, v) => [px + u * Math.cos(a) - v * Math.sin(a), py + u * Math.sin(a) + v * Math.cos(a)]; solidBlock(Q, slab(px, py, .0065, .0095, a), 0, .0032, 'wood'); for (const u of [-.004, .004]) for (const v of [-.0055, .0055]) { const c = at(u, v); solidBlock(Q, slab(c[0], c[1], .0007, .0007, a), 0, .0073, 'wood', null); }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const v0 = -.0065 + i * .00325, e = (u, v, z) => [...at(u, v), z]; solidFace(Q, [e(0, v0, .0102), e(0, v0 + .00325, .0102), e(s * .0052, v0 + .00325, .007), e(s * .0052, v0, .007)], own && (first || k % 3) ? (i + k) % 2 ? 'ob' + own.color : 'oa' + own.color : (i + k) % 2 ? 'white' : k % 3 ? 'red' : 'cloth'); }
  Q.mid = [px, py, .003]; Q.rim = .00022;
  // what is for sale: a shelf along the front that sticks out from under the cloth, and a basket at each corner
  const goods = [['red', 'T0', 'L0'], ['white', 'cloth', 'stone'], ['T0', 'wood', 'red'], ['L0', 'white', 'T1'], ['cloth', 'red', 'white']][first && own ? /wine|farm|spice/.test(own.trade) ? 0 : /lumber|horses|peat/.test(own.trade) ? 2 : 1 : k % 5], heap = (u, v, r, z, c) => { const q = at(u, v), n = Q.faces.length; solidRise(Q, ngon(q[0], q[1], r, 7), z, ngon(q[0], q[1], r * .55, 7), z + r * .8, c, c); for (let i = n; i < Q.faces.length; i++) Q.faces[i].soft = true; };
  { const q = at(-.0058, 0); solidBlock(Q, slab(q[0], q[1], .0021, .0098, a), 0, .0022, 'wood'); for (let i = 0; i < 5; i++) heap(-.0059, (i - 2) * .0019, .00085, .0022, goods[i % 3]); }
  for (const [u, v, i] of [[-.0026, -.0083, 0], [.0016, -.0083, 1], [-.0026, .0083, 2], [.0016, .0083, 0]]) { const q = at(u, v); solidBlock(Q, slab(q[0], q[1], .0031, .0027, a), 0, .0015, 'wood'); heap(u, v, .0012, .0015, goods[(i + (k >> 1)) % 3]); }
}
// where the stalls of a market square stand: x, y, which way they face, and their number
function squareStalls(C, poi) {
  const out = []; if (!C.fountain || !C.plaza || poi.ruined || poi.kind === 'village') return out; const [x, y] = C.fountain;
  for (let k = 0; k < 9; k++) { const a = k * .7 + 1, d = (C.snug ? .034 : .036) + hash01(poi.seed, k, 1) * (C.snug ? .009 : .012), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (!inPoly(C.plaza, px, py) || !C.dry(px, py) || C.bridges.some(b => segDist(px, py, b[0], b[1], b[2], b[3]) < .024) || C.buildings.some(b => dist(b.m[0], b.m[1], px, py) < .05 && (inPoly(b.p, px, py) || b.p.some((v, i) => { const w = b.p[(i + 1) % b.p.length]; return segDist(px, py, v[0], v[1], w[0], w[1]) < .008; })))) continue; out.push([px, py, a, k]); }
  return out;
}
const townTree = theme => theme === 'dark' ? 'dead' : theme === 'norse' ? 'conifer' : theme === 'pirate' || theme === 'desert' ? 'palm' : 'leafy';
function townGreens(C, poi, theme, T, add) {
  const cell = cellAt(poi.x, poi.y);
  for (const p of C.parks) {
    const m = polyMid(p), R = Math.sqrt(Math.abs(polyArea(p)));
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
      const x = m[0] + (i + hash01(8, i, j) * .7) * R * .13, y = m[1] + (j + hash01(9, i, j) * .7) * R * .13; if (hash01(poi.seed, i, j) >= .6 || !C.dry(x, y) || ownKeep(C, x, y, .012) || ![[.009, 0], [-.009, 0], [0, .009], [0, -.009]].every(o => inPoly(p, x + o[0], y + o[1]))) continue;
      const kind = seasonTree(townTree(theme), Math.floor(hash01(10, i, j) * 40), T, cell); if (kind) treeSolid(add(x, y, .02), x, y, .02 * (.8 + hash01(11, i, j) * .45), kind, hash01(12, i, j));
    }
  }
  // a row of trees down either side of the grand avenue
  if (C.avenue && !poi.ruined) { const gate = C.castle && C.castle.gate, off = C.wide - .008, set = []; for (const l of C.avenue) for (let k = 1, left = .03; k < l.length; k++) {
    const a = l[k - 1], b = l[k], n = dist(a[0], a[1], b[0], b[1]); if (n < 1e-6) continue; const u = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
    for (; left < n; left += .042) for (const d of [-off, off]) { const x = a[0] + u[0] * left - u[1] * d, y = a[1] + u[1] * left + u[0] * d; if (!C.dry(x, y) || ownKeep(C, x, y, .004) || C.front && dist(x, y, C.front[0], C.front[1]) < .05 || gate && dist(x, y, gate.x, gate.y) < .034 || C.plaza && inPoly(C.plaza, x, y) || set.some(q => dist(q[0], q[1], x, y) < .026) || C.avenue.some(m => m.some((v, i) => i && segDist(x, y, m[i - 1][0], m[i - 1][1], v[0], v[1]) < off - .002)) || C.bridges.some(q => segDist(x, y, q[0], q[1], q[2], q[3]) < q[4] / 2 + .009)) continue; set.push([x, y]); const h = hash01(31, Math.round(x * 9999), Math.round(y * 9999)), kind = seasonTree(townTree(theme), Math.floor(h * 40), T, cell); if (kind) treeSolid(add(x, y, .015), x, y, .015 * (.9 + h * .25), kind, h, true); }
    left -= n;
  } }
  for (const [x, y, k] of plazaTrees(C, poi)) { const h = hash01(33, Math.round(x * 9999), Math.round(y * 9999)), kind = seasonTree(townTree(theme), Math.floor(h * 40), T, cell); if (kind) treeSolid(add(x, y, .015), x, y, k, kind, h); }
  if (!C.fountain) return; let [x, y] = C.fountain;
  if (poi.kind === 'village') {                  // village greens are small: find the well a spot clear of houses and roads
    const lines = C.mains.concat(C.approach.map(a => a.pts)), clear = (px, py) => C.dry(px, py) && C.buildings.every(b => dist(b.m[0], b.m[1], px, py) > .09 || !inPoly(b.p, px, py) && b.p.every((v, i) => { const w = b.p[(i + 1) % b.p.length]; return segDist(px, py, v[0], v[1], w[0], w[1]) > .014; })) && lines.every(l => l.every((v, i) => !i || segDist(px, py, l[i - 1][0], l[i - 1][1], v[0], v[1]) > .022)) && C.bridges.every(b => segDist(px, py, b[0], b[1], b[2], b[3]) > .03);
    let k = 0; for (; k < 160; k++) { const a = k * 2.4, d = .013 * Math.sqrt(k), px = C.fountain[0] + Math.cos(a) * d, py = C.fountain[1] + Math.sin(a) * d; if (clear(px, py)) { x = px; y = py; break; } } if (k === 160) return;
  }
  const S = add(x, y, .03), ruined = poi.ruined, water = ruined ? 'dark' : 'water';
  if (poi.kind === 'village') {                  // a well with a little roof
    solidBlock(S, ngon(x, y, .0075, 9), 0, .0045, 'stone'); solidFace(S, ngon(x, y, .0055, 9).map(q => [q[0], q[1], .0052]), water, [0, 0, 1]); if (ruined) return;
    for (const d of [-.0068, .0068]) solidBlock(S, slab(x + d, y, .0014, .0014), .0045, .0135, 'wood'); solidRoof(S, slab(x, y, .0195, .012), .0135, .0195, 'R7', 'wood');
  } else {
    const big = poi.kind === 'capital' ? 1.3 : poi.kind === 'city' ? 1.1 : .95, n = (r, z) => ngon(x, y, r * big, 12).map(q => z == null ? q : [q[0], q[1], z * big]);
    solidBlock(S, n(.0165), 0, .0016 * big, 'stone'); solidRise(S, n(.0135), .0016 * big, n(.0142), .0062 * big, 'stone', 'stone'); solidFace(S, n(.0118, .007), water, [0, 0, 1]);
    if (ruined) solidBlock(S, ngon(x, y, .003 * big, 7), .0062 * big, .011 * big, 'stone');
    else {
      solidBlock(S, ngon(x, y, .0026 * big, 8), .007 * big, .0132 * big, 'stone', null); solidRise(S, ngon(x, y, .0026 * big, 8), .0132 * big, ngon(x, y, .0068 * big, 8), .0158 * big, 'stone', 'stone'); solidFace(S, ngon(x, y, .0054 * big, 8).map(q => [q[0], q[1], .0166 * big]), water, [0, 0, 1]);
      solidBlock(S, ngon(x, y, .0014 * big, 6), .0166 * big, .021 * big, 'stone', null); solidRise(S, ngon(x, y, .0014 * big, 6), .021 * big, ngon(x, y, .0034 * big, 6), .0228 * big, 'stone', water); solidSpire(S, ngon(x, y, .0013 * big, 5), .0228 * big, .0285 * big, 'water');
    }
    // market stalls under striped cloth
    tiny(() => { squareStalls(C, poi).forEach(([px, py, a, k], i) => stallSolid(add, px, py, a, k, C.own, !i)); });
  }
}

// ----- trees out in the country, one grove for each tile of the map. The flat map draws them at once; the tilted one keeps them -----
const TREE3D = new Set(['leafy', 'conifer', 'palm', 'dead', 'cactus', 'leafgold', 'leafred', 'bloom', 'snowpine']);
let grovesOn = true;                             // off where there is no graphics card to draw them tilted
// q: [y, kind, number, size on screen, x, .., hash], all inside or just around the tile whose corner is ox, oy
function groveSolids(list, ox, oy, s) { return list.map(q => { const S = solidOf(q[4] - ox, q[0] - oy), k = q[3] * 1.12 / s; S.r = k; treeSolid(S, S.x, S.y, k, q[1], (q[6] & 255) / 255, q[3] < 20); S.rim = 1 / s; return S; }); }
const groves = new Map();
function keepGrove(id, list, ox, oy, s) {        // the same trees give the same grove back, so turning the view costs nothing
  const inside = list.filter(q => q[4] >= ox && q[0] >= oy && q[4] < ox + TILE / s && q[0] < oy + TILE / s); if (!inside.length) return null; const sig = SEASON + inside.map(q => q[1] + q[4].toFixed(3) + q[0].toFixed(3) + q[3].toFixed(1)).sort().join();
  let G = groves.get(id); if (!G || G.sig !== sig) G = { sig, id: 'grove:' + id, x: ox, y: oy, r: TILE / s, list: [], n: inside.length, make: () => groveSolids(inside, ox, oy, s) }; groves.delete(id); groves.set(id, G); if (groves.size > 300) groves.delete(groves.keys().next().value); return G;
}
// the flat map stamps its trees: each shape is modelled once for the light and colors of the moment, then copied
const treeStamps = new Map(); let stampLight = '';
function treeStamp(kind, turn, k, dpr) {          // k: height in pixels
  const light = [INK.ink, INK.paper, solidColor('L0', null, {}), solidColor('L1', null, {}), SUN.dx, SUN.dy, SUN.dark, ...SUN.light].join(); if (light !== stampLight || treeStamps.size > 900) { treeStamps.clear(); stampLight = light; }
  const key = kind + turn + '/' + k + '/' + dpr; let t = treeStamps.get(key); if (t) return t; const S = solidOf(0, 0); S.r = k; treeSolid(S, 0, 0, k, kind, (turn + .5) / 8);
  const m = Math.ceil(k * 1.3 + S.h * Math.hypot(SUN.dx, SUN.dy)) + 3, make = () => { const c = document.createElement('canvas'); c.width = c.height = Math.round(m * 2 * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); g.translate(m, m); return [c, g]; };
  const [body, g] = make(), sun = SUN; SUN = { ...sun, dark: 0 }; drawSolids(g, [S], (x, y, z) => [x, y - z * SOLID_LEAN], [0, .53, .85], 150, {}); SUN = sun;
  let shade = null; if (sun.dark > .02) { const [c, h] = make(), L = sun.light; h.fillStyle = INK.dark ? '#000' : INK.ink; for (const f of S.faces) if (f.n[0] * L[0] + f.n[1] * L[1] + f.n[2] * L[2] > .001) { h.beginPath(); f.p.forEach((q, i) => { const x = q[0] + q[2] * sun.dx, y = q[1] + q[2] * sun.dy; i ? h.lineTo(x, y) : h.moveTo(x, y); }); h.closePath(); h.fill(); } shade = c; }
  treeStamps.set(key, t = { m, body, shade }); return t;
}
function groveFlat(g, list, X, Y, dpr) {
  const all = list.map(q => { const t = treeStamp(q[1], (q[6] & 255) >> 5, Math.round(q[3] * 1.12 / 2) * 2, dpr), snap = v => Math.round(v * dpr) / dpr; return [t, snap(X(q[4]) - t.m), snap(Y(q[0]) - t.m), q[0]]; }).sort((a, b) => a[3] - b[3]);
  if (SUN.dark > .02) {                          // all shadows on one sheet first, so none is darker where two meet
    const c = document.createElement('canvas'); c.width = c.height = Math.round(TILE * dpr); const h = c.getContext('2d'); h.scale(dpr, dpr); for (const [t, x, y] of all) if (t.shade) h.drawImage(t.shade, x, y, t.m * 2, t.m * 2);
    g.globalAlpha = shadowInk() * SUN.dark; g.drawImage(c, 0, 0, TILE, TILE); g.globalAlpha = 1;
  }
  for (const [t, x, y] of all) g.drawImage(t.body, x, y, t.m * 2, t.m * 2);
}
