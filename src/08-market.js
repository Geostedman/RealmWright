// ---------- what fills the main square: poles with lanterns and little flags between the stalls, carts and barrels, benches, a tree or two, and banners on the castle ----------
// Only where the square was drawn closer (06-square.js), and always beside the paths of 08-plaza.js. It has its own dice, so nothing else in the town changes
const pathGap = (G, x, y) => { let m = 9; for (const [l, w] of G.paths) for (let i = 1; i < l.length; i++) m = Math.min(m, segDist(x, y, l[i - 1][0], l[i - 1][1], l[i][0], l[i][1]) - w); return m; };
// between the stalls, a little behind them
function plazaPoles(C, poi) {
  if (C.poles) return C.poles; const G = plazaGround(C, poi), out = []; if (!G) return out; const [fx, fy] = C.fountain, l = squareStalls(C, poi);
  for (let k = 0; k < 9; k++) for (const [o, r] of [[.09, .0455], [-.09, .0455], [.11, .0475], [-.11, .0475]]) { const a = k * .7 + 1.35 + o, x = fx + Cos(a) * r, y = fy + Sin(a) * r; if (!inPoly(C.plaza, x, y) || !clear2(C, x, y) || ownKeep(C, x, y) || pathGap(G, x, y) < .0008 || l.some(q => dist(q[0], q[1], x, y) < .0098)) continue; out.push([x, y, a, k]); break; } return C.poles = out;
}
// a tree or two on the grass, away from doors and paths
function plazaTrees(C, poi) {
  if (C.shade) return C.shade; const G = plazaGround(C, poi), out = []; if (!G) return out; const [fx, fy] = C.fountain, P = C.plaza, rim = (x, y) => P.reduce((m, a, i) => { const b = P[(i + 1) % P.length]; return Math.min(m, segDist(x, y, a[0], a[1], b[0], b[1])); }, 9);
  for (let i = 0; i < 90 && out.length < 2; i++) { const a = hash01(poi.seed + 78, i, 1) * 6.2832, d = .058 + hash01(poi.seed + 78, i, 2) * .06, x = fx + Cos(a) * d, y = fy + Sin(a) * d; if (!onLawn(G, x, y, .0025) || !inPoly(P, x, y) || rim(x, y) < .0085 || !clear2(C, x, y) || ownKeep(C, x, y, .004) || dist(x, y, ...walkStart(C)) < .014 || out.some(q => dist(q[0], q[1], x, y) < .06)) continue; out.push([x, y, .0125 + hash01(poi.seed + 78, i, 3) * .003]); } return C.shade = out;
}
// clear: is the spot free. put: takes [x, y, angle, half width, half depth, kind, 1]. crowd: people who stand there
function plazaThings(C, poi, theme, clear, all, put, out) {
  const G = plazaGround(C, poi); if (!G) return; const [fx, fy] = C.fountain, r = makeRng(poi.seed + hashStr('plaza props')), T = TALL, dark = DARK_MOOD.test(theme), at = (a, d, t = 0) => [fx + Cos(a) * d - Sin(a) * t, fy + Sin(a) * d + Cos(a) * t], soft = dark ? ['candles'] : theme === 'desert' ? ['urns', 'planter'] : ['planter', 'pots'], load = ['barrels', 'crates', 'stack', 'sacks'];
  const fits = (x, y, a, w, d, m = .0009) => { const c = Cos(a), s = Sin(a); for (const [p, q] of [[0, 0], [w, d], [-w, d], [w, -d], [-w, -d], [w, 0], [-w, 0]]) { const X = x + p * c - q * s, Y = y + p * s + q * c; if (!clear(X, Y) || !inPoly(C.plaza, X, Y) || pathGap(G, X, Y) < .0004) return false; } const R = Hypot(w, d); return !all.some(o => dist(o[0], o[1], x, y) < R + Math.max(o[3], o[4]) + m); };
  const go = (q, a, kind, m) => { const [w, d] = STUFF_OUT[kind].map(v => v * T); return fits(q[0], q[1], a, w, d, m) && (put([q[0], q[1], a, w, d, kind, 1]), true); };
  const poles = plazaPoles(C, poi); poles.forEach(([x, y, a]) => put([x, y, a + 1.5708, .15 * T, .15 * T, 'lanternpole', 1])); poles.forEach((p, i) => { const q = poles[(i + 1) % poles.length]; if (poles.length > 2 && dist(p[0], p[1], q[0], q[1]) < .064) out.lines.push([p[0], p[1], q[0], q[1], 2.6 * T, 1]); });
  // benches and flowers on the far side of the path that goes round, all looking at the fountain; carts with their loads stand among them
  let carts = 0; const spots = []; for (let i = 0; i < 26; i++) spots.push(i / 26 * 6.2832 + r() * .12); r.shuffle(spots).forEach((a, i) => {
    const kind = i % 3 === 0 ? 'bench' : i % 3 === 1 && carts < 4 ? r.pick(dark ? ['cart'] : ['cart', 'haycart']) : r.pick(soft); for (const d of [.066, .069, .072, .076, .08, .085]) { const face = a + 1.5708, turn = kind === 'bench' ? face : /cart/.test(kind) ? face + r.range(-.5, .5) : face; if (!go(at(a, d), turn, kind, .0014)) continue; if (/cart/.test(kind)) { carts++; for (const [s, k] of [[1, r.pick(load)], [-1, r.pick(load)]]) go(at(a, d + .001, s * .0082), face + r.range(-.4, .4), k, .0002); } break; }
  });
  // loads behind the stalls, and flowers at the foot of the poles
  for (const [x, y, a] of out.stalls) for (const s of [-1, 1]) for (const [u, v] of [[.0072, .0062], [.0076, .0072], [.0066, .0095]]) { const c = Cos(a), e = Sin(a), q = [x + u * c - v * s * e, y + u * e + v * s * c]; if (go(q, a + 1.5708, r.pick(load), .0001)) break; }
  poles.forEach(([x, y, a], i) => { for (const s of i % 2 ? [1, -1] : [-1, 1]) if (go([x - Sin(a) * s * .0032, y + Cos(a) * s * .0032], a + 1.5708, r.pick(i % 3 ? soft : load), -.0012)) break; });
  // people: by the fountain, and in the gaps between the stalls
  const group = (x, y, n) => { const t = r() * 6.28; if (![[0, 0], [.003, 0], [-.003, 0], [0, .003], [0, -.003]].every(o => clear(x + o[0], y + o[1])) || all.some(o => dist(o[0], o[1], x, y) < .0036 + Math.max(o[3], o[4]))) return; for (let k = 0; k < n; k++) { const b = t + k / n * 6.2832; out.talk.push([x + Cos(b) * T * .5, y + Sin(b) * T * .5, b + 3.1416]); } all.push([x, y, 0, .003, .003, '']); };
  for (let k = 0; k < 9; k++) { if (r() < .5) group(...at(k * .7 + 1.35 + r.range(-.1, .1), r.range(.0315, .034)), 2); if (r() < .55) group(...at(k * .7 + 1 + r.range(-.25, .25), r.range(.05, .054)), r.int(2, 3)); }
  for (const [x, y, a] of out.stalls) if (r() < .6) { const c = Cos(a), s = Sin(a), v = r.pick([-1, 1]) * r.range(.0036, .0046); out.talk.push([x - .0086 * c - v * s, y - .0086 * s + v * c, a]); }
  // tufts and flowers where nobody walks
  for (let i = 0; i < 150; i++) { const a = r() * 6.2832, d = r.range(.05, .13), [x, y] = at(a, d); if (onLawn(G, x, y, .0012) && freeAt(C, x, y)) out.bits.push([x, y, r() * 6.28, 0, 0, r() < .75 ? 'tuft' : 'weeds']); }
}
// a long cloth down a wall: x, y on the wall, turn: the way it faces
function bannerSolid(x, y, turn, z0, z1, wide, own, flip) {
  const S = solidOf(x, y + .00002), c = Cos(turn), s = Sin(turn), N = [c, s, .04], P = (u, z, out = .0009) => [x + c * out - s * u, y + s * out + c * u, z], w = wide / 2, a = (flip ? 'ob' : 'oa') + own.color, b = (flip ? 'oa' : 'ob') + own.color, tip = (z1 - z0) * .14; S.bits = true; S.over = [x, y]; S.r = z1 - z0; solidBlock(S, slab(x + c * .0009, y + s * .0009, wide * 1.25, .0007, turn + 1.5708), z1, z1 + .0008, 'beam');
  const n = 4, sway = t => .0009 + Sin(t * 4.5) * .0004; for (let i = 0; i < n; i++) { const t = i / n, q = (i + 1) / n, A = lerp(z1, z0 + tip, t), B = lerp(z1, z0 + tip, q); solidFace(S, [P(-w, B, sway(q)), P(w, B, sway(q)), P(w, A, sway(t)), P(-w, A, sway(t))], a, N); for (const e of [-1, 1]) solidFace(S, [P(e * w * .82, B, sway(q) + .0002), P(e * w * .94, B, sway(q) + .0002), P(e * w * .94, A, sway(t) + .0002), P(e * w * .82, A, sway(t) + .0002)], b, N); }
  for (const e of [-1, 1]) solidFace(S, [P(0, z0 + tip, sway(1)), P(e * w, z0 + tip, sway(1)), P(e * w, z0, sway(1))], a, N); const k = wide * .78; signOn(S, own.sign, (u, v) => P(u * k, z1 - (z1 - z0) * .34 + v * k, .0016), b, N); return S;
}
function castleBanners(C, poi, out) {
  const own = C.own, K = C.castle; if (!C.snug || !own || !K || poi.ruined) return; const mid = polyMid(K.wall), cloth = (p, q, d, z0, z1, w, th, flip) => { const l = dist(...p, ...q) || 1, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; let n = [u[1], -u[0]]; const m = [p[0] + u[0] * d, p[1] + u[1] * d]; if ((m[0] - mid[0]) * n[0] + (m[1] - mid[1]) * n[1] < 0) n = [-n[0], -n[1]]; out.push(bannerSolid(m[0] + n[0] * th, m[1] + n[1] * th, Atan2(n[1], n[0]), z0, z1, w, own, flip)); };
  const each = (p, q, gap, edge, fn) => { const l = dist(...p, ...q) - edge * 2, n = Math.floor(l / gap); for (let i = 0; i < n; i++) fn(edge + l * (i + .5) / n, i); }, keep = shrink(K.keep, .7); keep.forEach((p, i) => each(p, keep[(i + 1) % keep.length], .03, .011, (d, k) => cloth(p, keep[(i + 1) % keep.length], d, .03, .058, .0105, .0002, k % 2)));
  out.push(flagSolid(...polyMid(keep), .096, own, hash01(poi.seed, 95, 4) * 6.28, 2.3));
  if (/orc|goblin/.test(folkStyle(poi.folk) || '')) return; const G = K.gate; K.wall.forEach((p, i) => { const q = K.wall[(i + 1) % K.wall.length]; each(p, q, .042, .016, (d, k) => { const x = lerp(p[0], q[0], d / dist(...p, ...q)), y = lerp(p[1], q[1], d / dist(...p, ...q)); if (!G || dist(x, y, G.x, G.y) > .042) cloth(p, q, d, .009, .029, .0085, .0042, k % 2); }); });
  if (G) for (const e of [-1, 1]) { const o = [G.x - mid[0], G.y - mid[1]]; let n = [G.u[1], -G.u[0]]; if (n[0] * o[0] + n[1] * o[1] < 0) n = [-n[0], -n[1]]; out.push(bannerSolid(G.x + G.u[0] * .023 * e + n[0] * .0092, G.y + G.u[1] * .023 * e + n[1] * .0092, Atan2(n[1], n[0]), .012, .037, .009, own, 0)); }
}
