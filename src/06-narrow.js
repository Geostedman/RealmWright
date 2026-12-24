// ---------- how wide the streets are ----------
// Houses are never moved, because what is inside them is kept by where they stand. They grow a little toward the street instead
const WALL_Z = .06;
// every wall of a town, sorted into squares, four numbers each (where it starts, and how far it goes): houses, big buildings, town walls, and bridges and docks, which must stay open
function wallGrid(C) {
  const G = new Map(), put = (a, b) => { const u = b[0] - a[0], v = b[1] - a[1]; for (let i = Math.floor(Math.min(a[0], b[0]) / WALL_Z); i <= Math.floor(Math.max(a[0], b[0]) / WALL_Z); i++) for (let j = Math.floor(Math.min(a[1], b[1]) / WALL_Z); j <= Math.floor(Math.max(a[1], b[1]) / WALL_Z); j++) { const k = i * 4096 + j, l = G.get(k); l ? l.push(a[0], a[1], u, v) : G.set(k, [a[0], a[1], u, v]); } }, poly = p => { if (p) p.forEach((v, i) => put(v, p[(i + 1) % p.length])); };
  for (const b of C.buildings) poly(b.p); for (const k of C.marks) poly(k.p); if (C.temple) poly(C.temple.p); if (C.castle) poly(C.castle.wall); for (const w of C.wall) put([w[0], w[1]], [w[2], w[3]]);
  for (const [a, b, c, d, w = .027] of C.bridges.concat(C.piers.map(p => [p.x, p.y, p.x2, p.y2, .014]))) { const l = dist(a, b, c, d) || 1, x = -(d - b) / l * w / 2, y = (c - a) / l * w / 2; poly([[a + x, b + y], [c + x, d + y], [c - x, d - y], [a - x, b - y]]); }
  return G;
}
// how far it is from here to the next wall, looking along n
function roomAhead(G, x, y, n, most) {
  let far = most; const N = n[0], M = n[1], X = x + N * most, Y = y + M * most, i1 = Math.floor(Math.max(x, X) / WALL_Z), j0 = Math.floor(Math.min(y, Y) / WALL_Z), j1 = Math.floor(Math.max(y, Y) / WALL_Z);
  for (let i = Math.floor(Math.min(x, X) / WALL_Z); i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const l = G.get(i * 4096 + j); if (!l) continue; for (let k = 0; k < l.length; k += 4) {
      const u = l[k + 2], v = l[k + 3], c = N * v - M * u; if (c < 1e-12 && c > -1e-12) continue; const p = l[k] - x, q = l[k + 1] - y, t = (p * v - q * u) / c; if (!(t >= 0 && t < far)) continue; const s = (p * M - q * N) / c; if (s >= 0 && s <= 1) far = t;
    }
  } return far;
}
// the sides of a house, all pushed out by their own distance
function pushOut(p, by) {
  const n = p.length, w = polyArea(p) < 0 ? -1 : 1, N = p.map((a, i) => { const b = p[(i + 1) % n], l = dist(a[0], a[1], b[0], b[1]) || 1e-9; return [(b[1] - a[1]) / l * w, -(b[0] - a[0]) / l * w]; });
  return p.map((a, i) => { const j = (i + n - 1) % n, A = N[j], B = N[i], c = A[0] * B[1] - A[1] * B[0]; if (Math.abs(c) < .2) return [a[0] + B[0] * Math.min(by[i], by[j]), a[1] + B[1] * Math.min(by[i], by[j])]; return [a[0] + (by[j] * B[1] - by[i] * A[1]) / c, a[1] + (by[i] * A[0] - by[j] * B[0]) / c]; });
}
function* narrowStreets(C, poi) {
  if (poi.ruined) return; const G = wallGrid(C), out = new Map(), inBox = (Y, back, side, x, y) => { if (!Y) return false; const p = x - Y.x, q = y - Y.y; return p * Y.u[0] + q * Y.u[1] > -back && Math.abs(q * Y.u[0] - p * Y.u[1]) < (Y.w || .037) + side; }, shut = (x, y) => !C.dry(x, y) || C.plaza && inPoly(C.plaza, x, y) || C.parks.some(p => inPoly(p, x, y)) || inBox(C.port, .1, .02, x, y) || inBox(C.yard, .08, .012, x, y) || C.gates.some(g => dist(g[0], g[1], x, y) < .06); let i = 0;
  for (const b of C.buildings) {
    if (b.far || b.p.length < 3) continue; if (++i % 200 === 0) yield; const n = b.p.length, w = polyArea(b.p) < 0 ? -1 : 1; let any = 0;
    const by = b.p.map((a, k) => { const e = b.p[(k + 1) % n], l = dist(a[0], a[1], e[0], e[1]); if (l < .004) return 0; const N = [(e[1] - a[1]) / l * w, -(e[0] - a[0]) / l * w]; let room = .07; for (const t of [.04, .35, .65, .96]) { room = Math.min(room, roomAhead(G, lerp(a[0], e[0], t) + N[0] * .0002, lerp(a[1], e[1], t) + N[1] * .0002, N, room)); if (room < .0088) return 0; } if (room >= .07) return 0;
      const d = Math.min(.0055, .0006 + (room - .0088) * .16); for (const t of [0, .5, 1]) if (shut(lerp(a[0], e[0], t) + N[0] * (d + .004), lerp(a[1], e[1], t) + N[1] * (d + .004))) return 0; any = 1; return d; });
    if (any) out.set(b, pushOut(b.p, by));
  }
  yield;
  // nobody grows into a neighbour, or closes the way between them
  const was = new Map(); for (const [b, p] of out) { was.set(b, b.p); b.p = p; } for (let turn = 0; turn < 3; turn++) { const H = wallGrid(C); let n = 0; for (const [b, old] of was) { if (b.p === old) continue; const w = polyArea(b.p) < 0 ? -1 : 1; let bad = false; b.p.forEach((a, k) => { if (bad) return; const e = b.p[(k + 1) % b.p.length], l = dist(a[0], a[1], e[0], e[1]) || 1e-9, u = [(e[0] - a[0]) / l, (e[1] - a[1]) / l], N = [u[1] * w, -u[0] * w], o = [a[0] + N[0] * .0004 - u[0] * .0004, a[1] + N[1] * .0004 - u[1] * .0004]; bad = roomAhead(H, ...o, u, l + .0008) < l + .0008; }); if (bad) { b.p = old; n++; } } if (!n) break; yield; }
  if (C.avenue) C.wide -= .005;
}
