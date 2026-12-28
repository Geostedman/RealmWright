// ---------- the boats in the harbor: where they lie, how they are built, and how high one stands on them ----------
// Rowing boats, fishing boats, traders with a cabin, and the big ships of the trading ports. They have real decks with a rail around them
// and a gangplank to the dock. The server's walking view reads the same numbers (09-yonboard.js), so feet meet what is drawn.
// l: half the length, b: half the width, deck: how high one stands, top: the top of the rail
const BOAT_MAKES = [{ l: .014, b: .0042, deck: .0012, top: .0035 }, { l: .022, b: .0062, deck: .0046, top: .0064 }, { l: .027, b: .0074, deck: .0068, top: .009 }, { l: .041, b: .0106, deck: .0102, top: .0124 }];
const BOAT_RIM = .0006, PLANK_W = .0026, BENCH_Z = .0025, SHIP_AFT = .0158, SHIP_STAIR = { long: .0085, in: .0046, out: .0084 };
const hullLean = (B, z) => .72 + .28 * z / B.top;    // the sides of the smaller boats lean out: how much narrower they are at height z
const boatMasts = B => B.kind === 1 ? [[.22, .03]] : B.kind === 2 ? [[-.12, .035], [.5, .029]] : B.kind === 3 ? [[-.52, .052], [-.04, .066], [.46, .054]] : [];
// how wide the hull is at u (miles before the middle of the boat), from the middle to one side
function boatWide(B, u) {
  const t = u / B.l; if (B.kind === 3) return t < -1.00001 || t > 1.00001 ? 0 : B.b * (t < -.3 ? .7 + (t + 1) * .43 : t < .3 ? 1 : Math.max(.02, 1 - ((t - .3) / .7) ** 1.9));
  const P = [[-.92, .62], [-.3, 1], [.35, .88], [1, 0]]; if (t < P[0][0] - 1e-5 || t > 1) return 0; for (let i = 1; i < 4; i++) if (t <= P[i][0]) return B.b * lerp(P[i - 1][1], P[i][1], (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return 0;
}
const boatEdge = B => { const r = B.kind === 3 ? Array.from({ length: 9 }, (_, i) => lerp(-1, 1, i / 8)) : [-.92, -.3, .35]; return [...r.map(t => [t * B.l, -boatWide(B, t * B.l)]), ...(B.kind === 3 ? [] : [[B.l, 0]]), ...r.slice().reverse().map(t => [t * B.l, boatWide(B, t * B.l)])]; };
const boatAt = (B, u, v) => [B.x + u * B.c - v * B.s, B.y + u * B.s + v * B.c], boatIn = (B, x, y) => { const dx = x - B.x, dy = y - B.y; return [dx * B.c + dy * B.s, dy * B.c - dx * B.s]; };
// ----- where they lie -----
// one boat beside a dock. D: { x, y, u, L, w, base } the dock, s: on which side, a: how far along, flip: stern first, load: what stands on the planks there
function boatBerth(C, D, s, a, kind, flip, h, load, near) {
  const M = BOAT_MAKES[kind], c = D.w * 1.12 + .0014 + M.b, posts = Math.max(2, Math.round(D.L / .021)), at = (k, e) => [D.x + D.u[0] * k - D.u[1] * e, D.y + D.u[1] * k + D.u[0] * e], ang = Math.atan2(D.u[1], D.u[0]) + (flip ? Math.PI : 0), way = flip ? -1 : 1;
  const B = { kind, ...M, h, c: Math.cos(ang), s: Math.sin(ang), a: ang, side: flip ? s : -s }, rim = boatEdge(B);
  const clear = k => k > .003 && k < D.L - .005 && !Array.from({ length: posts }, (_, i) => (i + 1) / posts * D.L - .0012).some(q => Math.abs(q - k) < PLANK_W + .0013) && !load.some(q => q[1] * s > 0 && Math.abs(q[0] - k) < PLANK_W + .0022) && !(D.lamp && k > D.L - .008);
  const fits = du => kind === 0 ? Math.abs(du) < .0005 : kind === 3 ? du > -.26 * M.l && du < .28 * M.l && Math.abs(du + .04 * M.l) > PLANK_W : Math.abs(du) < .3 * M.l && !boatMasts(B).some(m => Math.abs(du - m[0] * M.l) < PLANK_W + .001);
  for (let k = 0; k < 41; k++) {
    const m = a + (k + 1 >> 1) * (k % 2 ? .001 : -.001); if (m - M.l * (flip ? 1 : .92) < (D.w0 || -9) || m > D.L + M.l * .5) continue; [B.x, B.y] = at(m, s * c); if (near.some(o => dist(o.x, o.y, B.x, B.y) < (o.l + B.l) * .5 + .012 && rim.some(q => { const [u, v] = boatIn(o, ...boatAt(B, ...q)); return Math.abs(v) < o.b + .001 && Math.abs(u) < o.l + .001; }))) continue;
    if (rim.some(q => { const v = boatAt(B, ...q); return C.dry(...v) || C.piers.some(p => p !== D.p && segDist(...v, p.x, p.y, p.x2, p.y2) < .009) || C.bridges.some(b => segDist(...v, b[0], b[1], b[2], b[3]) < .016); })) continue;
    for (let j = 0; j < 31; j++) {                // the gangplank, between two posts and clear of the cargo
      const p = m + (j + 1 >> 1) * (j % 2 ? .0005 : -.0005) * way, du = (p - m) * way; if (kind === 0 ? j : !fits(du)) { if (kind === 0) break; continue; } if (!clear(p)) continue;
      const [c0, z0, z1] = [[D.w - .0012, .0002, -.0005], [D.w - .0024, .0002, .0006], [D.w - .0046, .0002, .0028], [.0006, .0002, .0062]][kind], lean = kind === 3 ? 1.02 : hullLean(B, M.deck), c1 = kind ? c - boatWide(B, du) * lean : c - M.b + .0014;
      B.gap = du; B.plank = { p: at(p, s * c0), q: at(p, s * c1), z0: .0042 + z0, z1: .0042 + z1, lip: kind ? .0018 : 0 }; return B;
    }
  } return null;
}
// every boat of a town, worked out once
function boatsOf(C, poi) {
  if (C.boats) return C.boats; const l = [], out = C.boats = { l, grid: new Map() }; if (poi.ruined) return out;
  const lay = (D, s, a, kinds, flip, h, load) => { for (const k of kinds) { const B = boatBerth(C, D, s, a, k, flip, h, load, l); if (B) { l.push(B); return; } } };
  C.piers.forEach((p, n) => {
    if (!p.ship) return; const L = dist(p.x, p.y, p.x2, p.y2), h = k => hash01(poi.seed + 77, n, k), town = poi.kind === 'capital' || poi.kind === 'city' ? .45 : .8, D = { p, x: p.x, y: p.y, u: [(p.x2 - p.x) / L, (p.y2 - p.y) / L], L, w: DOCK_W, lamp: h(9) < .5 && poi.kind !== 'village' }, k = h(4) < .25 ? 0 : h(4) < town ? 1 : 2;
    lay(D, p.ship, L * .62, [k, 1, 0].filter((v, i) => !i || v < k), h(3) < .5, h(4), dockLoad(poi.seed, n, L, DOCK_W));
  });
  const Y = C.port; if (Y) {
    const P = (a, c) => [Y.x + Y.u[0] * a - Y.u[1] * c, Y.y + Y.u[1] * a + Y.u[0] * c], h = (k, n = 0) => hash01(poi.seed + 91, k, n), dock = (c, a1, w, i) => { const q = P(.026, c), L = a1 - .026; return { x: q[0], y: q[1], u: Y.u, L, w, w0: .0008, lamp: hash01(poi.seed + 82, i, 9) < .5, load: dockLoad(poi.seed + 5, i, L, w) }; };
    // trade ships at the long docks: bow out, or bow in. Then the fishing fleet
    Y.docks.forEach((c, i) => { const D = dock(c, .15, .009, i); for (const s of [-1, 1]) { const n = i * 2 + (s > 0 ? 1 : 0); if (n && h(n, 1) < .16) continue; lay(D, s, .06 + h(n) * .012, [3], h(n, 2) < .5, h(n, 3), D.load); } });
    const D = dock(Y.fish, .125, .005, Y.docks.length); for (const s of [-1, 1]) for (const a of [.052, .1]) { const n = a * 1000 + s; if (h(n) < .12) continue; lay(D, s, a - .026 + h(n, 1) * .006, h(n, 3) < .3 ? [0] : [1, 0], h(n, 2) < .5, h(n, 3) < .3 ? .1 : .3, D.load); }
  }
  for (const B of l) { const r = B.l + .012; for (let i = Math.floor((B.x - r) / .06); i <= Math.floor((B.x + r) / .06); i++) for (let j = Math.floor((B.y - r) / .06); j <= Math.floor((B.y + r) / .06); j++) { const k = i + ',' + j; out.grid.has(k) ? out.grid.get(k).push(B) : out.grid.set(k, [B]); } }
  return out;
}
// cargo waiting on a dock: [how far along, how far from the middle, which]
const dockLoad = (seed, n, L, w) => [0, 1, 2].filter(i => hash01(seed + 77, n, 20 + i) < .55).map(i => [L * (.3 + i * .22), (hash01(seed + 77, n, 30 + i) < .5 ? -1 : 1) * w * .5, i]);
// ----- how high one stands -----
// on the boat itself, by its own directions: u ahead, v to the side. null: a mast, a rail, a cabin or the water
function boatFloor(B, u, v) {
  const t = u / B.l, bench = B.kind === 0 && [-.5, 0, .5].some(k => Math.abs(u - k * B.l) < .0011), k = B.kind === 3 ? 1 : hullLean(B, bench ? BENCH_Z : B.deck), w = boatWide(B, u / k) * k - BOAT_RIM; if (Math.abs(v) >= w || t < (B.kind === 3 ? -.75 : -.92 * k + BOAT_RIM / B.l)) return null; if (boatMasts(B).some(m => Math.hypot(u - m[0] * B.l, v) < .0011)) return null;
  if (B.kind === 0) return bench ? BENCH_Z : B.deck; if (B.kind === 1) return B.deck; if (B.kind === 2) return t < -.5 ? null : B.deck;
  const aft = -.5 * B.l, S = SHIP_STAIR, y = -v * B.side, on = y > S.in && y < S.out; if (u > aft - .0004 && u < aft + S.long && on) return lerp(SHIP_AFT, B.deck, clamp((u - aft) / S.long, 0, 1));
  if (u <= aft) return u > aft - .0007 && !on ? null : SHIP_AFT; if (t > .55 || u < aft + S.long && y > S.in - .0006 && y <= S.in || [-.12, .22].some(k => Math.abs(u - k * B.l) < .0031 && Math.abs(v) < .0026)) return null; return B.deck;
}
// on any boat or gangplank of the town: [how high, which boat], or null
function boatHigh(C, x, y) {
  const l = C.boats && C.boats.grid.get(Math.floor(x / .06) + ',' + Math.floor(y / .06)); if (!l) return null;
  for (const B of l) { const { p, q, z0, z1, lip } = B.plank, L = dist(p[0], p[1], q[0], q[1]), dx = x - p[0], dy = y - p[1], a = (dx * (q[0] - p[0]) + dy * (q[1] - p[1])) / L, c = (dy * (q[0] - p[0]) - dx * (q[1] - p[1])) / L; if (a >= 0 && a <= L + lip && Math.abs(c) < PLANK_W) return [lerp(z0, z1, Math.min(1, a / L)), B]; const z = boatFloor(B, ...boatIn(B, x, y)); if (z != null) return [z, B]; }
  return null;
}
// ----- how they look -----
function boatDraw(add, B, theme) {
  const { kind, l, b, deck, top, h } = B, at = (u, v) => boatAt(B, u, v), S = add(B.x, B.y, kind === 3 ? .09 : .05), rim = boatEdge(B), shape = k => rim.map(q => at(q[0] * k, q[1] * k)), turn = (n, z = 0) => [n[0] * B.c - n[1] * B.s, n[0] * B.s + n[1] * B.c, z]; S.g = [B.x, B.y];
  const block = (u0, u1, v0, v1, z0, z1, c, lid, Q = S) => solidBlock(Q, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(q => at(...q)), z0, z1, c, lid), span = (t0, t1, k = 1) => { const n = 5, r = Array.from({ length: n + 1 }, (_, i) => lerp(t0, t1, i / n) * l); return [...r.map(u => at(u * k, -boatWide(B, u) * k)), ...r.slice().reverse().map(u => at(u * k, boatWide(B, u) * k))]; };
  // a rail along the hull from t0 to t1, open where the gangplank comes aboard
  const rail = (t0, t1, z0, z1, k0, k1, c, open) => rim.forEach((A, i) => {
    const Z = rim[(i + 1) % rim.length], L = dist(...A, ...Z); if (L < 1e-6) return; let n = [(Z[1] - A[1]) / L, -(Z[0] - A[0]) / L]; if (n[0] * (A[0] + Z[0]) + n[1] * (A[1] + Z[1]) < 0) n = n.map(q => -q); const du = Z[0] - A[0];
    let runs = [[0, 1]]; const cut = (a, b2) => { runs = runs.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, b2), q]].filter(r => r[1] - r[0] > .01)); }, part = (a, e) => { const p = (a - A[0]) / du, q = (e - A[0]) / du; return [Math.min(p, q), Math.max(p, q)]; };
    if (Math.abs(du) > 1e-6) { cut(-9, part(t0 * l, t1 * l)[0]); cut(part(t0 * l, t1 * l)[1], 9); if (open && (A[1] + Z[1]) * B.side > 0) cut(...part(B.gap - PLANK_W - .0002, B.gap + PLANK_W + .0002)); } else if (A[0] < t0 * l || A[0] > t1 * l) return;
    for (const [p, q] of runs) {
      const e = (t, k, d) => at((A[0] + du * t) * k - n[0] * d, (A[1] + (Z[1] - A[1]) * t) * k - n[1] * d), o = [e(p, k0, 0), e(q, k0, 0), e(q, k1, 0), e(p, k1, 0)], j = [e(p, k0, BOAT_RIM), e(q, k0, BOAT_RIM), e(q, k1, BOAT_RIM), e(p, k1, BOAT_RIM)];
      solidFace(S, [[...o[0], z0], [...o[1], z0], [...o[2], z1], [...o[3], z1]], c, turn(n)); solidFace(S, [[...j[1], z0], [...j[0], z0], [...j[3], z1], [...j[2], z1]], 'wood', turn(n.map(v => -v))); solidFace(S, [[...o[3], z1], [...o[2], z1], [...j[2], z1], [...j[3], z1]], 'wood', [0, 0, 1]);
      for (const [f, m] of [[0, p], [1, q]]) if (m > .001 && m < .999) solidFace(S, [[...o[f], z0], [...j[f], z0], [...j[f ? 2 : 3], z1], [...o[f ? 2 : 3], z1]], 'wood', turn([(Z[0] - A[0]) / L, (Z[1] - A[1]) / L].map(v => f ? v : -v)));
    }
  });
  const mast = (u, z, H, w) => { const m = at(u, 0); solidBlock(S, slab(m[0], m[1], w, w, B.a), z, H, 'wood'); }, flag = (u, H, long) => tiny(() => { const f = [[0, H + long * .5], [0, H], [-long, H + long * .2]].map(q => [...at(u + q[0], 0), q[1]]); solidFace(S, f, 'red', turn([0, -1], .1)); solidFace(S, f, 'red', turn([0, 1], .1)); });
  // the gaps between the planks of a deck, from t0 to t1
  const seams = (t0, t1, z, k = 1) => tiny(() => { const gap = .0022, n = 12; for (let i = -Math.floor(b / gap); i <= b / gap; i++) { const v = i * gap; let a = null, e = null; for (let j = 0; j <= n; j++) { const t = lerp(t0, t1, j / n); if (boatWide(B, t * l) * k > Math.abs(v) + .0007) { if (a == null) a = t; e = t; } } if (a != null && e > a) solidFace(S, [at(a * l, v - .00011), at(e * l, v - .00011), at(e * l, v + .00011), at(a * l, v + .00011)].map(q => [...q, z + .00005]), 'dark', [0, 0, 1]); } });
  const fabric = f => { const n = S.faces.length; f(); for (const q of S.faces.slice(n)) if (q.c !== 'wood') q.stuff = 'cloth'; };       // so that sails are not drawn as walls in the streets
  if (kind < 3) {
    const k = hullLean(B, deck); solidRise(S, shape(.72), 0, shape(k), deck, 'wood', kind ? 'cloth' : 'wood'); rail(-1, 1, deck, top, k, 1, 'wood', kind > 0);
    if (!kind) { for (const t of [-.5, 0, .5]) { const e = hullLean(B, BENCH_Z), w = boatWide(B, t * l / e) * e; block(t * l - .0011, t * l + .0011, -w, w, BENCH_Z - .0005, BENCH_Z, 'wood'); } tiny(() => { for (const v of [-1, 1]) block(-l * .42, l * .42, v * b * .42 - .0002, v * b * .42 + .0002, BENCH_Z, BENCH_Z + .0004, 'wood'); }); }
    else seams(-.85, .8, deck, k);
    if (kind === 2) solidBlock(S, [[-l * .9, -b * .55], [-l * .5, -b * .8], [-l * .5, b * .8], [-l * .9, b * .55]].map(v => at(v[0], v[1])), deck, top + .0045, 'wood', 'red');
    for (const [t, H] of boatMasts(B)) { const u = t * l; mast(u, deck, top + H, .0013); const sail = [[u - .0006, top + H * .94], [u - .0006, top + H * .24], [u - l * .62, top + H * .28], [u - l * .3, top + H * .66]].map(q => [...at(q[0], 0), q[1]]); fabric(() => { solidFace(S, sail, 'white', turn([0, -1], .12)); solidFace(S, sail, 'white', turn([0, 1], .12)); flag(u, top + H, .006); }); }
  } else {
    const paint = h < .5 ? 'red' : 'dark', aft = -.5 * l, T = SHIP_STAIR, y = v => -v * B.side; solidRise(S, shape(.82), 0, shape(1), .0075, 'wood', null); solidRise(S, shape(1), .0075, shape(1.02), deck, paint, 'cloth'); rail(-.5, .56, deck, top, 1.02, 1.02, paint, true);
    solidBlock(S, span(-1, -.5, 1.01), deck, SHIP_AFT, 'wood', 'cloth'); solidBlock(S, span(-.99, -.76), SHIP_AFT, .0206, paint === 'red' ? 'red' : 'wood', 'cloth'); solidBlock(S, span(.56, .93), deck, .0138, 'wood', 'cloth'); rail(-.76, -.5, SHIP_AFT, SHIP_AFT + .002, 1.01, 1.01, 'wood');
    // the rail across the front of the stern deck, and the stairs up to it
    seams(-.5, .56, deck); seams(-.76, -.5, SHIP_AFT); seams(.56, .92, .0138); const w = boatWide(B, aft), strip = (v0, v1) => block(aft - .0006, aft, Math.min(y(v0), y(v1)), Math.max(y(v0), y(v1)), SHIP_AFT, SHIP_AFT + .002, 'wood'); strip(-w, T.in); if (w > T.out + .0003) strip(T.out, w);
    for (let i = 0; i < 5; i++) block(aft + T.long * i / 5, aft + T.long * (i + 1) / 5, Math.min(y(T.in), y(T.out)), Math.max(y(T.in), y(T.out)), deck, lerp(SHIP_AFT, deck, (i + .6) / 5), 'wood'); { const r = [[aft, SHIP_AFT + .002], [aft + T.long, deck + .0022], [aft + T.long, deck + .0017], [aft, SHIP_AFT + .0015]].map(q => [...at(q[0], y(T.in - .0003)), q[1]]); solidFace(S, r, 'wood', turn([0, 1], .1)); solidFace(S, r, 'wood', turn([0, -1], .1)); block(aft + T.long - .0004, aft + T.long + .0001, Math.min(y(T.in - .0005), y(T.in)), Math.max(y(T.in - .0005), y(T.in)), deck, deck + .0022, 'wood'); }
    tiny(() => { for (const t of [-.12, .22]) block(t * l - .003, t * l + .003, -.0025, .0025, deck, deck + .0014, 'dark'); for (const v of [-.45, 0, .45]) solidFace(S, [[v - .13, .0166], [v + .13, .0166], [v + .13, .0192], [v - .13, .0192]].map(q => [...at(-l * .997, q[0] * b), q[1]]), 'glow', turn([-1, 0])); });
    { const p = [[l * .9, .0128], [l * .9, .0146], [l * 1.36, .0208], [l * 1.36, .0202]].map(q => [...at(q[0], 0), q[1]]); solidFace(S, p, 'wood', turn([0, -1], .1)); solidFace(S, p, 'wood', turn([0, 1], .1)); }
    const cloth = theme === 'norse' ? 'red' : theme === 'pirate' && h > .8 ? 'dark' : 'white', furled = boatFurled(B), br = .55 * (h > .5 ? 1 : -1), bc = Math.cos(B.a + br), bs = Math.sin(B.a + br);
    boatMasts(B).forEach(([t, H], i) => {
      const m = at(t * l, 0), foot = i ? deck : SHIP_AFT; if (theme === 'steam' && i === 1) { solidBlock(S, ngon(m[0], m[1], .0036, 9), foot, .034, 'dark', null); solidBlock(S, ngon(m[0], m[1], .0038, 9), .028, .031, 'red', null); solidFace(S, ngon(m[0], m[1], .003, 9).map(q => [...q, .0342]), 'dark', [0, 0, 1]); return; } mast(t * l, foot, H, .0017);
      fabric(() => { for (const [z0, z1, w] of boatSails(i)) {
        const lo = H * z0 + .002, hi = H * z1, e = (v, d, z) => [m[0] + bc * d - bs * v, m[1] + bs * d + bc * v, z]; { const q = e(0, .0011, 0); solidBlock(S, slab(q[0], q[1], .001, w * 2.1, B.a + br), hi, hi + .0011, 'wood'); }
        if (furled) { const q = e(0, .0011, 0); solidBlock(S, slab(q[0], q[1], .0022, w * 1.8, B.a + br), hi - .0019, hi, cloth); continue; }
        for (const v of [-1, 1]) { const p = [e(0, .0042, lo), e(v * w, .0014, lo), e(v * w * .92, .0012, hi), e(0, .0018, hi)]; solidFace(S, p, cloth, [bc - bs * v * .2, bs + bc * v * .2, .12]); solidFace(S, p, cloth, [-bc + bs * v * .2, -bs - bc * v * .2, .12]); }
      } flag(t * l, H, .009); });
    });
  }
  for (const f of S.faces) if (f.c === 'cloth' && !f.stuff) f.stuff = 'wood';      // decks: pale on the map, so that a boat stands out from its dock, and planks underfoot
  // the gangplank, with slats to hold the foot
  { const { p, q, z0, z1, lip } = B.plank, Q = add((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, .02), L = dist(...p, ...q), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], e = (t, c, z) => [lerp(p[0], q[0], t) - d[1] * c, lerp(p[1], q[1], t) + d[0] * c, lerp(z0, z1, t) + z], W = PLANK_W, up = [-d[0] * (z1 - z0), -d[1] * (z1 - z0), L]; Q.g = [B.x, B.y];
    solidFace(Q, [e(0, -W, 0), e(1, -W, 0), e(1, W, 0), e(0, W, 0)], 'wood', up); for (const c of [-W, W]) solidFace(Q, [e(0, c, -.0003), e(1, c, -.0003), e(1, c, 0), e(0, c, 0)], 'wood', [-d[1] * c, d[0] * c, 0]); for (const t of [0, 1]) solidFace(Q, [e(t, -W, -.0003), e(t, W, -.0003), e(t, W, 0), e(t, -W, 0)], 'wood', [d[0] * (t ? 1 : -1), d[1] * (t ? 1 : -1), 0]);
    if (lip) solidFace(Q, [e(1, -W, 0), e(1 + lip / L, -W, 0), e(1 + lip / L, W, 0), e(1, W, 0)].map(v => [v[0], v[1], z1]), 'wood', [0, 0, 1]);
    if (kind) tiny(() => { const n = Math.round(L / .0016); for (let i = 1; i < n; i++) solidFace(Q, [e(i / n - .0002 / L, -W, .00006), e(i / n + .0002 / L, -W, .00006), e(i / n + .0002 / L, W, .00006), e(i / n - .0002 / L, W, .00006)], 'dark', up); }); }
}
const boatFurled = B => B.h * 7 % 1 < .3, boatSails = i => i ? [[.36, .64, .0145], [.69, .92, .0105]] : [[.6, .92, .0115]];   // the sail over the stern deck hangs higher, clear of whoever stands there
