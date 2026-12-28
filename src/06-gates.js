// ---------- where the gates of a town go, from the thirteenth era of a world on (09-update.js) ----------
// The corners of the wards are the only places where a street meets the wall, and most of those are bends. So a gate takes the best of them,
// and the bend is cut off: a straight piece of wall with a corner on each side, and the gate in the middle of it.
// how the wall turns around place i of the outline: below 0 for a bend that points into the town. Small steps in the wall are looked past
function gateBend(line, i, reach) {
  const n = line.length, far = d => { let k = i, s = 0; do { const a = line[k]; k = (k + d + n) % n; s += dist(a[0], a[1], line[k][0], line[k][1]); } while (s < reach && k !== i); return line[k]; };
  const a = far(-1), b = line[i], c = far(1), u = [b[0] - a[0], b[1] - a[1]], w = [c[0] - b[0], c[1] - b[1]]; return Atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1]);
}
// do two pieces of line cross?
function gateCross(a, b, c, d) { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; }
// N: { V, loop, wards, edges, nIn }, want: where roads come in. Returns which corner each of them gets, and changes N where a bend is cut off
function gateSpots(C, N, want, dry) {
  const { V, loop, wards, edges } = N, R = C.R, line = C.outline, n = loop.length, side = polyArea(line) < 0 ? -1 : 1, meets = new Map(), out = new Map(), taken = new Set();
  for (const e of edges.keys()) { const [a, b] = e.split(',').map(Number); for (const [p, q] of [[a, b], [b, a]]) { if (!meets.has(p)) meets.set(p, new Set()); meets.get(p).add(q); } }
  const len = i => dist(...line[i], ...line[(i + 1) % n]), cuts = (p, c) => line.some((a, k) => { const b = line[(k + 1) % n]; return a !== p && b !== p && gateCross(p, c, a, b); });
  const worth = loop.map((v, i) => { const t = gateBend(line, i, R * .12) * side, bend = 1 - Cos(t); return R * ((t < 0 ? 1.5 : .8) * bend + (meets.get(v).size < 3 ? 2.6 : 0) + (Math.min(len(i), len((i + n - 1) % n)) < R * .1 ? .45 : 0)); });
  for (const c of want) {
    let best = -1, low = 1e9; loop.forEach((v, i) => { if (!dry(v)) return; const p = V[v]; let d = dist(p[0], p[1], c[0], c[1]) + worth[i]; if (d >= low) return; if (!taken.has(v)) for (const q of taken) if (dist(p[0], p[1], ...V[q]) < R * .5) d += R; if (d < low && cuts(p, c)) d += R * 1.2; if (d < low) { low = d; best = v; } });
    if (best >= 0) { out.set(c, best); taken.add(best); }
  }
  for (const v of taken) {
    const i = loop.indexOf(v), m = loop.length, a = loop[(i + m - 1) % m], c = loop[(i + 1) % m], p = V[v], A = V[a], Z = V[c], la = dist(...A, ...p), lc = dist(...Z, ...p); if (Math.abs(gateBend(C.outline, i, 1e-9)) < .2) continue;
    const da = Math.min(Math.max(R * .11, .05), la * .42), dc = Math.min(Math.max(R * .11, .05), lc * .42), b1 = [lerp(p[0], A[0], da / la), lerp(p[1], A[1], da / la)], b2 = [lerp(p[0], Z[0], dc / lc), lerp(p[1], Z[1], dc / lc)], k1 = V.push(b1) - 1, k2 = V.push(b2) - 1;
    for (const [x, y, k] of [[a, v, k1], [v, c, k2]]) { const w = edges.get(x + ',' + y); if (w == null) continue; edges.delete(x + ',' + y); edges.set(x + ',' + k, w); edges.set(k + ',' + y, w); for (const W of wards) for (let q = 0; q < W.length; q++) { const s = W[q], t = W[(q + 1) % W.length]; if (s === x && t === y || s === y && t === x) { W.splice(q + 1, 0, k); break; } } }
    p[0] = (b1[0] + b2[0]) / 2; p[1] = (b1[1] + b2[1]) / 2; loop.splice(i, 1, k1, v, k2); C.outline.splice(i, 1, b1, p, b2);
  }
  return out;
}
// the last stretch of a road: on from where it was going, and straight in through the gate
function gateRoad(C, c, p) {
  const n = C.outline.length, i = C.outline.indexOf(p), a = C.outline[(i + n - 1) % n], b = C.outline[(i + 1) % n], l = dist(...a, ...b) || 1, side = polyArea(C.outline) < 0 ? -1 : 1, N = [(b[1] - a[1]) / l * side, (a[0] - b[0]) / l * side], d = dist(c[0], c[1], p[0], p[1]), lc = dist(0, 0, c[3], c[4]) || 1, A = [c[0] + c[3] / lc * d * .3, c[1] + c[4] / lc * d * .3], B = [p[0] + N[0] * d * .5, p[1] + N[1] * d * .5], out = [];
  for (let q = 0; q <= 8; q++) { const t = q / 8, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; out.push([0, 1].map(e => k[0] * c[e] + k[1] * A[e] + k[2] * B[e] + k[3] * p[e])); }
  if (!out.some((q, i) => i && i < 8 && C.outline.some((v, k) => gateCross(out[i - 1], q, v, C.outline[(k + 1) % n])))) return out;
  // a corner of the town is in the way: around it, a little outside the wall
  const a0 = Atan2(c[1], c[0]), turn = (Atan2(p[1] + N[1] * d * .1, p[0] + N[0] * d * .1) - a0 + 9.42478) % 6.28319 - 3.14159, wall = t => { let m = 0; for (let k = -2; k <= 2; k++) { const e = [Cos(t + k * .09) * 99, Sin(t + k * .09) * 99]; C.outline.forEach((v, i) => { const w = C.outline[(i + 1) % n], z = [w[0] - v[0], w[1] - v[1]], D = e[0] * z[1] - e[1] * z[0]; if (Math.abs(D) < 1e-9) return; const g = (v[0] * z[1] - v[1] * z[0]) / D, h = (v[0] * e[1] - v[1] * e[0]) / D; if (g > 0 && h >= 0 && h <= 1) m = Math.max(m, g * 99); }); } return m; };
  const way = [[c[0], c[1]]], steps = Math.max(3, Math.ceil(Math.abs(turn) / .16)); for (let q = 1; q < steps; q++) { const t = a0 + turn * q / steps, r = wall(t) + C.R * .11; way.push([Cos(t) * r, Sin(t) * r]); } way.push([p[0] + N[0] * C.R * .11, p[1] + N[1] * C.R * .11]);
  for (let q = 0; q < 2; q++) for (let k = 1; k < way.length - 1; k++) way[k] = [0, 1].map(e => Math.abs(way[k][e]) > 0 ? way[k - 1][e] * .2 + way[k][e] * .6 + way[k + 1][e] * .2 : 0); way.push([p[0], p[1]]); return way;
}
// how a gate stands: [which way is out, how far its towers are from the middle, how thick and how high they are]. Older worlds have it turned to the
// middle of the town whatever the wall does, and only their front gate is open
const gateFace = (C, q) => { const l = dist(0, 0, q[0], q[1]) || 1, big = q === C.front; return { out: q.out || [q[0] / l, q[1] / l], big: big || !!q.out, d: big ? .031 : q.out ? .023 : .015, r: big ? .012 : q.out ? .01 : .009, h: big ? .044 : q.out ? .041 : .038 }; };
function gateSet(C) {
  const L = C.outline, n = L.length, side = polyArea(L) < 0 ? -1 : 1; for (const q of C.gates) { const i = L.indexOf(q); if (i < 0) continue; const a = L[(i + n - 1) % n], b = L[(i + 1) % n], l = dist(...a, ...b) || 1; q.out = [(b[1] - a[1]) / l * side, (a[0] - b[0]) / l * side]; }
}
