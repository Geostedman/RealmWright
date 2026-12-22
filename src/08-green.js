// ---------- what stands in the squares and parks of a town: the fountain or well, market stalls, and trees ----------
function treeSolid(S, x, y, k, kind, h) {         // k: height in miles. h: a number from 0 to 1 that belongs to the tree
  const leaf = { leafy: 'L0', conifer: 'L1', palm: 'L2', leafgold: 'T0', leafred: 'T1', bloom: 'T2', snowpine: 'T3' }[kind] || 'L0', a = h * 6.28;
  if (kind === 'dead') { solidSpire(S, ngon(x, y, k * .09, 5), 0, k * .95, 'dark'); for (let i = 0; i < 4; i++) { const b = a + i * 1.7, l = k * .34, z = k * (.3 + i * .12), c = Math.cos(b), s = Math.sin(b); solidFace(S, [[x, y, z], [x + c * l, y + s * l, z + k * .26], [x, y, z + k * .09]], 'dark', [s, -c, 0]); solidFace(S, [[x, y, z], [x + c * l, y + s * l, z + k * .26], [x, y, z + k * .09]], 'dark', [-s, c, 0]); } return; }
  if (kind === 'palm') {
    const tx = x + Math.cos(a) * k * .16, ty = y + Math.sin(a) * k * .08; solidRise(S, ngon(x, y, k * .06, 5), 0, ngon(tx, ty, k * .04, 5), k * .8, 'wood', null);
    for (let i = 0; i < 7; i++) { const b = a + i * .898, c = Math.cos(b), s = Math.sin(b), w = k * .1, m = k * .28, e = k * .5; solidFace(S, [[tx, ty, k * .8], [tx + c * m - s * w, ty + s * m + c * w, k * .86], [tx + c * e, ty + s * e, k * .66], [tx + c * m + s * w, ty + s * m - c * w, k * .86]], leaf, [c * .35, s * .35, 1]); } return;
  }
  solidRise(S, ngon(x, y, k * .07, 5), 0, ngon(x, y, k * .055, 5), k * .34, 'wood', null);
  if (kind === 'conifer' || kind === 'snowpine') { for (const [z, r, t] of [[.2, .34, .72], [.46, .25, 1.08]]) solidSpire(S, ngon(x, y, k * r, 7, a), k * z, k * t, leaf); return; }
  const ring = (r, z) => [ngon(x, y, k * r, 7, a), k * z], tiers = [ring(.2, .26), ring(.4, .46), ring(.36, .74), ring(.16, .96)]; for (let i = 0; i < 3; i++) solidRise(S, tiers[i][0], tiers[i][1], tiers[i + 1][0], tiers[i + 1][1], leaf, i === 2 ? leaf : null);
}
const townTree = theme => theme === 'dark' ? 'dead' : theme === 'norse' ? 'conifer' : theme === 'pirate' || theme === 'desert' ? 'palm' : 'leafy';
function townGreens(C, poi, theme, T, add) {
  const cell = cellAt(poi.x, poi.y);
  for (const p of C.parks) {
    const m = polyMid(p), R = Math.sqrt(Math.abs(polyArea(p)));
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
      const x = m[0] + (i + hash01(8, i, j) * .7) * R * .13, y = m[1] + (j + hash01(9, i, j) * .7) * R * .13; if (hash01(poi.seed, i, j) >= .6 || !C.dry(x, y) || ![[.009, 0], [-.009, 0], [0, .009], [0, -.009]].every(o => inPoly(p, x + o[0], y + o[1]))) continue;
      const kind = seasonTree(townTree(theme), Math.floor(hash01(10, i, j) * 40), T, cell); if (kind) treeSolid(add(x, y, .02), x, y, .02 * (.8 + hash01(11, i, j) * .45), kind, hash01(12, i, j));
    }
  }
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
    if (!ruined && C.plaza) tiny(() => { for (let k = 0; k < 9; k++) {
      const a = k * .7 + 1, d = .036 + hash01(poi.seed, k, 1) * .012, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (!inPoly(C.plaza, px, py) || !C.dry(px, py) || C.bridges.some(b => segDist(px, py, b[0], b[1], b[2], b[3]) < .024) || C.buildings.some(b => dist(b.m[0], b.m[1], px, py) < .05 && (inPoly(b.p, px, py) || b.p.some((v, i) => { const w = b.p[(i + 1) % b.p.length]; return segDist(px, py, v[0], v[1], w[0], w[1]) < .008; })))) continue;
      const Q = add(px, py, .012), at = (u, v) => [px + u * Math.cos(a) - v * Math.sin(a), py + u * Math.sin(a) + v * Math.cos(a)]; solidBlock(Q, slab(px, py, .0065, .0095, a), 0, .0032, 'wood'); for (const u of [-.004, .004]) for (const v of [-.0055, .0055]) { const c = at(u, v); solidBlock(Q, slab(c[0], c[1], .0007, .0007, a), .0032, .0072, 'wood', null); }
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const v0 = -.0065 + i * .00325, e = (u, v, z) => [...at(u, v), z]; solidFace(Q, [e(0, v0, .0102), e(0, v0 + .00325, .0102), e(s * .0052, v0 + .00325, .007), e(s * .0052, v0, .007)], (i + k) % 2 ? 'white' : k % 3 ? 'red' : 'cloth'); }
    } });
  }
}
