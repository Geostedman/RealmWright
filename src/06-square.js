// ---------- the main square, drawn closer ----------
// Since era 3 the houses round the square stand further in, and there are houses on every side, so that the open floor is about a third smaller.
// poly: the ward of the square. gap: how wide the lane round it is. solid: may a house stand here? Shops and homes move along with their house
const ROW_DEEP = .022;
function closeSquare(C, poi, poly, gap, solid) {
  const n = poly.length, mid = polyMid(poly), r = makeRng(poi.seed + hashStr('square')), f = C.fountain || mid, keep = poi.insides || {};
  const E = poly.map((a, k) => { const b = poly[(k + 1) % n], l = dist(a[0], a[1], b[0], b[1]) || 1e-9, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = [-u[1], u[0]]; return { a, u, n: N, l, s: p => (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1], d: p => (p[0] - a[0]) * N[0] + (p[1] - a[1]) * N[1], row: [] }; });
  for (const b of C.buildings) if (!b.far && inPoly(poly, b.m[0], b.m[1])) { let e = null; for (const q of E) { const s = q.s(b.m); if (s > 0 && s < q.l && (!e || q.d(b.m) < e.d(b.m))) e = q; } if (e && Math.abs(e.d(b.m) - .017) < .004) e.row.push(b); }
  for (const e of E) { e.was = e.row.length ? .006 + ROW_DEEP : gap * .5; e.most = Math.max(e.was, e.d(f) - .07); }
  const size = more => { const q = inset(poly, k => Math.min(E[k].was + more, E[k].most)); return q ? Math.abs(polyArea(q)) : 0; }, full = size(0); if (!full) return;
  let lo = 0, hi = .06; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (size(m) > full * .59) lo = m; else hi = m; } for (const e of E) e.at = Math.min(e.was + lo, e.most);
  const front = inset(poly, k => E[k].at); if (!front) return; const ways = C.mains.map((l, i) => [l, C.avenue && i < C.avenue.length ? C.wide - .003 : .0125]), mine = new Set(E.flatMap(e => e.row)), gone = new Set(); let fresh = [];
  const others = C.buildings.filter(b => !mine.has(b) && dist(b.m[0], b.m[1], ...mid) < .4), inWay = (p, q) => { const m = polyMid(p); return inPoly(q, ...m) || p.some(v => inPoly(q, v[0], v[1])) || q.some(v => inPoly(p, v[0], v[1])); };
  const clear = p => solid(p) && !C.bridges.some(b => segHits(p, [b[0], b[1]], [b[2], b[3]]) || p.some(v => segDist(v[0], v[1], b[0], b[1], b[2], b[3]) < .022)) && !ways.some(([l, w]) => l.some((v, i) => i && (segHits(p, l[i - 1], v) || p.some(q => segDist(q[0], q[1], l[i - 1][0], l[i - 1][1], v[0], v[1]) < w)))) && !others.some(b => inWay(p, b.p)) && !C.marks.some(k => k.p && inWay(p, k.p)) && !fresh.some(b => inWay(p, b.p));
  for (const e of E) {
    const on = front.filter(v => Math.abs(e.d(v) - e.at) < 1e-6).map(e.s); if (on.length < 2) continue; const from = Math.min(...on) + .005, to = Math.max(...on) - .005, deep = Math.min(ROW_DEEP, e.at - .004), box = (s, w, d, t) => [[s, d - t], [s + w, d - t], [s + w, d], [s, d]].map(q => [e.a[0] + e.u[0] * q[0] + e.n[0] * q[1], e.a[1] + e.u[1] * q[0] + e.n[1] * q[1]]), taken = [];
    // those that stood here step forward, side by side as they were
    let end = from; for (const b of e.row.map(b => ({ b, s: Math.min(...b.p.map(e.s)), w: Math.max(...b.p.map(e.s)) - Math.min(...b.p.map(e.s)) })).sort((a, c) => a.s - c.s)) {
      const s = Math.max(end, Math.min(b.s, to - b.w)), p = box(s, b.w, e.at, ROW_DEEP); if (s + b.w > to + 1e-9 || !clear(p)) { if (b.b.shop || keep[houseRef(b.b)]) fresh = fresh.filter(q => q.shop || !inWay(q.p, b.b.p) || gone.add(q) && false), fresh.push(b.b), taken.push([b.s - .003, b.s + b.w + .003]); else gone.add(b.b); continue; }
      const ref = houseRef(b.b); b.b.p = p; b.b.was = b.b.m; if (!keep[ref]) b.b.m = polyMid(p); if (b.b.shop) b.b.shop.at = b.b.m; fresh.push(b.b); taken.push([s, s + b.w]); end = s + b.w + .003;
    }
    // new neighbors in the gaps, with a passage to the lane behind every few houses
    if (deep < .009) continue; let row = r.int(0, 2); for (let s = from; s < to - .014;) {
      const hit = taken.find(t => s < t[1] + .0025 && s + .015 > t[0] - .0025); if (hit) { s = hit[1] + .003; row++; continue; } if (row > 3) { s += .011; row = 0; continue; } const next = Math.min(to, ...taken.filter(t => t[0] > s).map(t => t[0] - .003)); let w = r.range(.016, .029); if (next - s - w < .015) w = Math.min(.031, next - s);
      const b = { p: box(s, w, e.at - r() * .0012, Math.max(.009, deep - r() * .003)), t: r() }; if (w >= .0145 && clear(b.p)) { b.m = polyMid(b.p); fresh.push(b); s += w + .0028; row++; } else s += .004;
    }
  }
  C.buildings = C.buildings.filter(b => !gone.has(b)).concat(fresh.filter(b => !mine.has(b))); C.plaza = front; C.snug = 1;
}
