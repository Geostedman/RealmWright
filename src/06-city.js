// ---------- cities: wards, walls, gates, streets, houses, docks ----------
// Everything is in miles relative to the settlement centre.

function clipHalf(poly, px, py, nx, ny) {       // keep the side the normal points to
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = (a[0] - px) * nx + (a[1] - py) * ny, db = (b[0] - px) * nx + (b[1] - py) * ny;
    if (da >= 0) out.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
function polyArea(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function polyMid(p) { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [x / p.length, y / p.length]; }
// move each edge inwards by gap(i)
function inset(poly, gap) {
  let out = poly;
  for (let i = 0; i < poly.length && out.length > 2; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy);
    if (l < 1e-9) continue;
    const nx = -dy / l, ny = dx / l, g = typeof gap === 'function' ? gap(i) : gap;
    out = clipHalf(out, a[0] + nx * g, a[1] + ny * g, nx, ny);
  }
  return out.length > 2 ? out : null;
}
function inPoly(p, x, y) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}

function getCity(world, poi) {
  const key = poi.id; let c = world.cities.get(key); const stamp = cityStamp(poi) + harborStamp(world, poi) + (wantsAdv(world, poi) ? 'adv' : '');
  if (!c || c.stamp !== stamp) { const w = cityWork(world, poi, stamp); let r; do r = w.it.next(); while (!r.done); c = r.value; c.stamp = stamp; world.cities.set(key, c); world.cities.delete('part ' + key); }
  return c;
}
// a town half laid out, so the work can be spread over several frames and taken up again by whoever needs the town first
function cityWork(world, poi, stamp) { const key = 'part ' + poi.id; let w = world.cities.get(key); if (!w || w.stamp !== stamp) world.cities.set(key, w = { stamp, it: genCity(world, poi) }); return w; }
// the same as getCity, in steps
function* growCity(world, poi) {
  for (;;) {
    const c = world.cities.get(poi.id), stamp = cityStamp(poi) + harborStamp(world, poi) + (wantsAdv(world, poi) ? 'adv' : ''); if (c && c.stamp === stamp) return c;
    const r = cityWork(world, poi, stamp).it.next(); if (r.done) { r.value.stamp = stamp; world.cities.set(poi.id, r.value); world.cities.delete('part ' + poi.id); } yield;
  }
}
// a town if it is laid out already. If not, a few milliseconds of work on it, and the view asks again next frame
function cityIf(v, world, poi) {
  const c = world.cities.get(poi.id), stamp = cityStamp(poi) + harborStamp(world, poi) + (wantsAdv(world, poi) ? 'adv' : ''); if (c && c.stamp === stamp) return c;
  const now = performance.now(); if (now - (cityIf.t || -99) > 14) cityIf.t = now; v.dirty = true; if (now - cityIf.t > 6) return null;
  const it = growCity(world, poi); let r; do r = it.next(); while (!r.done && performance.now() - cityIf.t < 6); return r.done ? r.value : null;
}
const NO_CITY = { marks: [], homes: [], shops: [] };
const cityStamp = p => [p.x, p.y, p.kind, p.seed, p.ruined ? 1 : 0, (p.extraShops || []).length, (p.extraShops || []).filter(s => s.guild).map(s => s.id + s.name + s.type), p.guildMark, p.shopCount, JSON.stringify(p.shopEdits || 0), p.streets, JSON.stringify(p.markNames || 0), JSON.stringify(p.homes || 0), p.folk].join();

function* genCity(world, poi) {
  const T = world.T, K = TOWN_KINDS[poi.kind], R = K.r, theme = world.doc.params.theme; let r = makeRng(poi.seed);
  const village = poi.kind === 'village', walled = !village && (poi.kind !== 'town' || r.chance(.6));
  const wet = (x, y) => shoreNear(T, x += poi.x, y += poi.y, .02, .01, sampleGrid(T.shore, x, y)) < .00012;   // exact near the water's edge, which is all that counts here
  const river = T.riverGap(poi.x, poi.y) < R * 2 + 1.5 ? (x, y) => T.riverEdge(poi.x + x, poi.y + y) : () => 99;
  const C = { R, walled, buildings: [], farms: [], mains: [], gates: [], wall: [], bridges: [], piers: [], plaza: null, approach: [], castle: null, parks: [], marks: [], dry: (x, y) => !wet(x, y) && river(x, y) > .012 };

  // where roads cross the edge of town
  const ring = R * 1.3, cross = [];
  for (const rd of world.roads) {
    if (rd.k === 'sea' || poi.x < rd.box[0] - 3 || poi.x > rd.box[2] + 3 || poi.y < rd.box[1] - 3 || poi.y > rd.box[3] + 3) continue;
    for (let k = 1; k < rd.x.length; k++) {
      const a = dist(rd.x[k - 1], rd.y[k - 1], poi.x, poi.y), b = dist(rd.x[k], rd.y[k], poi.x, poi.y);
      if ((a < ring) !== (b < ring)) { const t = (ring - a) / (b - a); cross.push([lerp(rd.x[k - 1], rd.x[k], t) - poi.x, lerp(rd.y[k - 1], rd.y[k], t) - poi.y, rd.k, (rd.x[k] - rd.x[k - 1]) * (b < a ? 1 : -1), (rd.y[k] - rd.y[k - 1]) * (b < a ? 1 : -1)]); }
    }
  }

  // wards: points turned into Voronoi cells. How the points are set out decides the street plan
  const plan = C.plan = streetPlan(poi, theme), square = plan === 'grid' || plan === 'row';
  const { pts, nIn } = wardPoints(plan, poi.kind, K, R, r, cross), nAll = pts.length, a0 = r() * 6.283;
  const box = R * 3, cell = i => {
    let p = [[-box, -box], [box, -box], [box, box], [-box, box]];
    for (let j = 0; j < pts.length; j++) if (j !== i) { const mx = (pts[i][0] + pts[j][0]) / 2, my = (pts[i][1] + pts[j][1]) / 2; p = clipHalf(p, mx, my, pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); }
    return p;
  };
  yield; if (plan === 'old') for (let i = 0; i < Math.min(nIn, 8); i++) { const m = polyMid(cell(i)); pts[i] = m; }
  const cells = pts.map((_, i) => cell(i));
  // merge near-identical corners so neighbouring wards share vertices
  const V = [], vid = p => { for (let k = 0; k < V.length; k++) if (Math.abs(V[k][0] - p[0]) + Math.abs(V[k][1] - p[1]) < R * .012) return k; V.push(p); return V.length - 1; };
  const wards = cells.map(p => { const ids = []; for (const q of p) { const v = vid(q); if (ids[ids.length - 1] !== v && ids[0] !== v) ids.push(v); } return ids; });

  // outline of the inner wards
  const edges = new Map(); for (let i = 0; i < nIn; i++) wards[i].forEach((v, k) => edges.set(v + ',' + wards[i][(k + 1) % wards[i].length], i));
  const nxt = new Map(); for (const e of edges.keys()) { const [a, b] = e.split(','); if (!edges.has(b + ',' + a)) nxt.set(+a, +b); }
  let loop = []; const seen = new Set();
  for (const s of nxt.keys()) { if (seen.has(s)) continue; const l = []; let v = s; while (v != null && !seen.has(v)) { seen.add(v); l.push(v); v = nxt.get(v); } if (l.length > loop.length) loop = l; }
  C.outline = loop.map(v => V[v]);

  // gates face the roads; a place with no road still gets two ways out
  const dryGate = v => !wet(V[v][0] * 1.06, V[v][1] * 1.06) && river(V[v][0], V[v][1]) > .02;
  const want = cross.length ? cross : [0, 1].map(k => { const a = a0 + k * 2.7; return [Cos(a) * ring, Sin(a) * ring, 'trail']; });
  // since era 9 not squeezed into a corner of the wall: a straight piece where a street arrives, on the side the road comes from
  const meets = new Map(), nook = new Map(); if (eraOf(T) > 8) {
    for (const e of edges.keys()) for (const [a, b] of [e.split(',').map(Number)]) { for (const [p, q] of [[a, b], [b, a]]) { if (!meets.has(p)) meets.set(p, new Set()); meets.get(p).add(q); } }
    loop.forEach((v, i) => { const a = V[loop[(i + loop.length - 1) % loop.length]], b = V[v], c = V[loop[(i + 1) % loop.length]], u = [b[0] - a[0], b[1] - a[1]], w = [c[0] - b[0], c[1] - b[1]], l = (Hypot(...u) || 1) * (Hypot(...w) || 1); nook.set(v, R * (1.1 * Math.min(1, (1 - (u[0] * w[0] + u[1] * w[1]) / l) * 1.6) + (meets.get(v).size < 3 ? .3 : 0))); });
  }
  const awry = (v, c) => { if (!nook.size) return 0; const p = V[v]; return nook.get(v) + ((c[0] - p[0]) * p[0] + (c[1] - p[1]) * p[1] < 0 ? R : 0); };
  const gateV = new Map(), onRoad = new Set(), spots = eraOf(T) > 12 ? gateSpots(C, { V, loop, wards, edges }, want, dryGate) : null;   // 06-gates.js
  for (const c of want) {
    let b = -1, bd = 1e9; for (const v of loop) if (dryGate(v)) { const d = dist(V[v][0], V[v][1], c[0], c[1]) + awry(v, c); if (d < bd) { bd = d; b = v; } } if (spots) b = spots.has(c) ? spots.get(c) : -1;
    if (b < 0) continue;
    if (!gateV.has(b)) gateV.set(b, C.gates.length), C.gates.push(V[b]); if (c[2] === 'road') onRoad.add(b);
    if (cross.length) {
      const e = V[b], d = dist(c[0], c[1], e[0], e[1]) * .5, l = dist(0, 0, c[3], c[4]) || 1, m = [c[0] + c[3] / l * d, c[1] + c[4] / l * d], pts = [];
      for (let q = 0; q <= 8; q++) { const t = q / 8, u = 1 - t; pts.push([u * u * c[0] + 2 * u * t * m[0] + t * t * e[0], u * u * c[1] + 2 * u * t * m[1] + t * t * e[1]]); }
      C.approach.push({ pts: spots ? gateRoad(C, c, e) : pts, k: c[2] });
    }
  }

  yield;
  // main streets: shortest way along ward edges from each gate to the square
  const adj = new Map(), ekey = (a, b) => a < b ? a + ',' + b : b + ',' + a;
  for (const e of edges.keys()) { const [a, b] = e.split(',').map(Number); if (!adj.has(a)) adj.set(a, new Set()); if (!adj.has(b)) adj.set(b, new Set()); adj.get(a).add(b); adj.get(b).add(a); }
  const main = new Set(), goal = new Set(wards[0]);
  for (const g of gateV.keys()) {
    const D = new Map([[g, 0]]), P = new Map(), open = new Set([g]); let end = null;
    while (open.size) {
      let u = null, ud = 1e9; for (const v of open) if (D.get(v) < ud) { ud = D.get(v); u = v; }
      open.delete(u); if (goal.has(u)) { end = u; break; }
      for (const v of adj.get(u) || []) {
        const mx = (V[u][0] + V[v][0]) / 2, my = (V[u][1] + V[v][1]) / 2, d = ud + dist(V[u][0], V[u][1], V[v][0], V[v][1]) * (main.has(ekey(u, v)) ? .6 : 1) * (wet(mx, my) || wet(V[v][0], V[v][1]) ? 30 : 1);
        if (d < (D.has(v) ? D.get(v) : 1e9)) { D.set(v, d); P.set(v, u); open.add(v); }
      }
    }
    if (end == null) continue;
    const path = [end]; while (path[path.length - 1] !== g) path.push(P.get(path[path.length - 1]));
    for (let k = 1; k < path.length; k++) main.add(ekey(path[k - 1], path[k]));
    C.mains.push([polyMid(wards[0].map(v => V[v])), ...path.map(v => V[v])]);   // all the way into the square
  }

  // bridges where main streets cross the river
  const spanWater = (line, wide) => { for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1], line[k]], n = Math.max(2, Math.ceil(dist(a[0], a[1], b[0], b[1]) / .012)); let s = -1;
    for (let q = 0; q <= n; q++) {
      const x = lerp(a[0], b[0], q / n), y = lerp(a[1], b[1], q / n), over = river(x, y) < .008 && !wet(x, y);
      if (over && s < 0) s = q;
      if ((!over || q === n) && s >= 0) { const e0 = Math.max(0, s - 1) / n, e1 = Math.min(n, q + (over ? 0 : 0)) / n; C.bridges.push([lerp(a[0], b[0], e0), lerp(a[1], b[1], e0), lerp(a[0], b[0], e1), lerp(a[1], b[1], e1), 0, wide]); s = -1; }
    }
  } };

  const solid = p => { for (const q of p) if (wet(q[0], q[1]) || river(q[0], q[1]) < .006) return false; const m = polyMid(p); return !wet(m[0], m[1]) && river(m[0], m[1]) > .008; };
  { const m = polyMid(wards[0].map(v => V[v])); for (let k = 0; k < 24 && !C.fountain; k++) { const a = k * 2.4, d = k * .004, q = [m[0] + Cos(a) * d, m[1] + Sin(a) * d]; if (!wet(q[0], q[1]) && river(q[0], q[1]) > .04) C.fountain = q; } }
  const wMain = .016, wSide = square || plan === 'ring' ? .009 : .0065, wWall = walled ? .02 : .008;
  const onLoop = new Set(loop);
  const special = {};
  if (poi.kind === 'capital' || poi.kind === 'city') {
    const rim = []; for (let i = Math.floor(nIn * .4); i < nIn; i++) if (solid(inset(wards[i].map(v => V[v]), R * .03) || [[0, 0]]) && wards[i].some(v => onLoop.has(v))) rim.push(i);
    if (spots) { const clear = rim.filter(i => !wards[i].some(v => gateV.has(v))); if (clear.length) rim.splice(0, 99, ...clear); }   // no castle on top of a gate
    // the roomiest, roundest of them makes the best castle yard
    const round = i => { const p = wards[i].map(v => V[v]); let l = 0; p.forEach((q, k) => { const w = p[(k + 1) % p.length]; l += dist(q[0], q[1], w[0], w[1]); }); return Math.abs(polyArea(p)) / (l * l); };
    if (rim.length) special[rim.sort((a, b) => round(b) - round(a))[0]] = 'castle';
  }
  if (!village) { const i = 1 + r.int(0, 2); if (!special[i]) special[i] = 'temple'; }
  // the other big buildings: civic ones near the square, soldiers and cells near the wall
  const marks = {}, few = r.chance(.5); for (const k of { village: ['chapel'], town: ['civic', few ? 'market' : 'barracks'], city: ['civic', 'market', 'barracks', 'guild', 'academy', few ? 'arena' : 'prison'], capital: ['civic', 'market', 'barracks', 'guild', 'academy', 'arena', 'prison'] }[poi.kind]) {
    const order = []; for (let i = 1; i < nIn; i++) order.push([(k === 'civic' || k === 'market' ? i : k === 'barracks' || k === 'prison' ? nIn - i : 0) + r() * nIn * .5, i]); order.sort((a, b) => a[0] - b[0]);
    const at = order.find(o => { if (special[o[1]] || marks[o[1]]) return false; const b = inset(wards[o[1]].map(v => V[v]), .02); return b && solid(b) && Math.abs(polyArea(b)) > .004; }); if (at) marks[at[1]] = k;
  }
  if (poi.kind !== 'town' && !village) for (let k = 0; k < 2; k++) { const i = r.int(5, nIn - 1); if (!special[i] && !marks[i]) special[i] = 'park'; }

  // the grand avenue: from the front gate, the one across town from the castle, through the square and up to the castle's own gate
  const grand = new Set(), wGrand = poi.kind === 'capital' ? .03 : .026, inWard = new Set(); if (walled && (poi.kind === 'capital' || poi.kind === 'city')) {
    const D = new Map([...goal].map(v => [v, 0])), P = new Map(), open = new Set(goal), rim = (a, b) => nxt.get(a) === b || nxt.get(b) === a;
    while (open.size) {
      let u = null, ud = 1e9; for (const v of open) if (D.get(v) < ud) { ud = D.get(v); u = v; } open.delete(u);
      for (const v of adj.get(u) || []) {
        const A = V[u], Z = V[v]; let soak = 0, sea = wet(Z[0], Z[1]); for (let q = 1; q < 8; q++) { const x = lerp(A[0], Z[0], q / 8), y = lerp(A[1], Z[1], q / 8); if (river(x, y) < .012) soak++; if (wet(x, y)) sea = true; }
        const d = ud + dist(A[0], A[1], Z[0], Z[1]) * (main.has(ekey(u, v)) ? .75 : 1) * (sea ? 40 : 1) * (1 + soak * .5) * (rim(u, v) ? 2 : 1); if (d < (D.has(v) ? D.get(v) : 1e9)) { D.set(v, d); P.set(v, u); open.add(v); }
      }
    }
    const back = v => { const l = [v]; while (P.has(l[l.length - 1])) l.push(P.get(l[l.length - 1])); return l; }, pave = l => { for (let k = 1; k < l.length; k++) grand.add(ekey(l[k - 1], l[k])); };
    const yard = Object.keys(special).map(Number).find(i => special[i] === 'castle' && solid(inset(wards[i].map(v => V[v]), wGrand) || [[0, 0]])), at = yard === undefined ? null : polyMid(wards[yard].map(v => V[v])), al = at ? dist(0, 0, at[0], at[1]) || 1 : 1;
    let front = null, fc = 1e9; for (const g of gateV.keys()) { const d = D.has(g) ? D.get(g) : 1e9; if (d > R * 9) continue; const p = V[g], c = (at ? (p[0] * at[0] + p[1] * at[1]) / al / (dist(0, 0, p[0], p[1]) || 1) : 0) + d / R * .3 - (onRoad.has(g) ? .8 : 0); if (c < fc) { fc = c; front = g; } }
    const mid = polyMid(wards[0].map(v => V[v])), legs = [];
    if (front !== null) { const l = back(front); pave(l); legs.push(l.map(v => V[v])); C.front = V[front]; }
    if (at) {                                        // up to the middle of the castle's side that is easiest to reach
      let to = null; wards[yard].forEach((a, k) => { const b = wards[yard][(k + 1) % wards[yard].length]; if (rim(a, b)) return; const l = dist(V[a][0], V[a][1], V[b][0], V[b][1]); if (l < .13) return; for (const [u, v] of [[a, b], [b, a]]) if (D.has(u) && D.get(u) < R * 9 && P.get(u) !== v) { const c = D.get(u) + l / 2; if (!to || c < to.c) to = { c, u, v }; } });
      if (to) { const l = back(to.u); pave([to.v, ...l]); C.drive = [(V[to.u][0] + V[to.v][0]) / 2, (V[to.u][1] + V[to.v][1]) / 2]; legs.push([C.drive, ...l.map(v => V[v])]); }
    }
    // each half runs a little way into the square, towards the fountain
    C.avenue = legs.map(l => { const e = l[l.length - 1], f = C.fountain || mid, d = dist(e[0], e[1], f[0], f[1]); return d > .11 ? [...l, [lerp(f[0], e[0], Math.max(.08 / d, .55)), lerp(f[1], e[1], Math.max(.08 / d, .55))]] : l; }); C.wide = wGrand; for (const l of legs) { const line = [mid, ...l.slice().reverse()]; C.mains.unshift(line); spanWater(line, wGrand * 1.7); }
    for (let i = 0; i < nIn; i++) if (wards[i].some((v, k) => grand.has(ekey(v, wards[i][(k + 1) % wards[i].length])))) inWard.add(i);
  }
  for (const line of C.mains.slice(C.avenue ? C.avenue.length : 0).concat(C.approach.map(a => a.pts))) spanWater(line);

  let heart = null; const dense = { capital: .026, city: .026, town: .027, village: .03 }[poi.kind];
  const split = (p, min, loose) => {
    const a = Math.abs(polyArea(p));
    if (a < min * min * r.range(.8, 2.2) || p.length < 3) {
      if (a < min * min * .18 || r.chance(loose)) return;
      const q = lotFor(p, r.range(.0006, .0022)); if (!q || Math.abs(polyArea(q)) < min * min * .14 || !solid(q)) return;
      C.buildings.push({ p: q, m: polyMid(q) }); return;
    }
    let bi = 0, bl = 0; for (let i = 0; i < p.length; i++) { const b = p[(i + 1) % p.length], l = dist(p[i][0], p[i][1], b[0], b[1]); if (l > bl) { bl = l; bi = i; } }
    const A = p[bi], Bq = p[(bi + 1) % p.length], t = square ? r.range(.46, .54) : r.range(.4, .6), dx = (Bq[0] - A[0]) / bl, dy = (Bq[1] - A[1]) / bl, w = square ? 0 : r.range(-.05, .05);
    const x = lerp(A[0], Bq[0], t), y = lerp(A[1], Bq[1], t), nx = dx - dy * w, ny = dy + dx * w, g = a > min * min * 14 ? .0035 : 0;
    split(clipHalf(p, x + dx * g, y + dy * g, nx, ny), min, loose); split(clipHalf(p, x - dx * g, y - dy * g, -nx, -ny), min, loose);
  };
  const layWard = (i, wide) => {
    const ids = wards[i], poly = ids.map(v => V[v]); if (poly.length < 3) return;
    const gap = k => { const a = ids[k], b = ids[(k + 1) % ids.length]; return wide && grand.has(ekey(a, b)) ? wGrand : main.has(ekey(a, b)) ? wMain : nxt.get(a) === b ? wWall : wSide; };
    const block = inset(poly, gap); if (!block) return;
    if (i === 0) { heart = poly; C.plaza = inset(poly, wSide * .5) || poly; if (village) { const q = inset(poly, R * .12); if (q) split(q, dense, .6); } else { for (let k = 0; k < poly.length; k++) if (!main.has(ekey(ids[k], ids[(k + 1) % ids.length])) && r.chance(.6)) ringRow(poly, k, r, C, solid); } return; }
    if (special[i] === 'castle' && solid(block)) { const keep = inset(block, R * .035); if (keep) { C.castle = { wall: block, keep: inset(keep, R * .02) || keep, m: polyMid(block) }; return; } }
    if (special[i] === 'park') { C.parks.push(block); return; }
    if (special[i] === 'temple') { const m = polyMid(block), s = Math.min(.06, Math.sqrt(Math.abs(polyArea(block))) * .17), a = longSide(block), ca = Cos(a) * s, sa = Sin(a) * s; const at = (u, v) => [m[0] + u * ca - v * sa, m[1] + u * sa + v * ca];
      const cr = [at(-.45, -1), at(.45, -1), at(.45, -.4), at(1, -.4), at(1, .4), at(.45, .4), at(.45, 1.7), at(-.45, 1.7), at(-.45, .4), at(-1, .4), at(-1, -.4), at(-.45, -.4)];
      if (solid(cr)) { C.temple = { p: cr, m }; const rows = []; for (let k = 0; k < block.length; k++) rows.push(k); for (const k of rows) ringRow(block, k, r, C, solid, 1); return; } }
    if (marks[i]) { const rest = landmarkIn(C, block, marks[i], village, r, solid); for (const q of rest) split(q, dense, village ? .5 : .08); return; }
    split(block, dense * (i < nIn * .35 ? 1.12 : r.range(.85, 1.15)), village ? .62 : poi.kind === 'town' ? .12 : .05);
  };
  // blocks beside the avenue are laid out twice: the first time only keeps the dice in step, so that the rest of town stays as it was. `before`: the houses as they would be without it
  const before = [];
  for (let i = 0; i < nIn; i++) {
    if (i % 4 === 0) yield; const n = C.buildings.length; if (!inWard.has(i)) { layWard(i); before.push(...C.buildings.slice(n)); continue; } const was = [n, C.marks.length, C.parks.length, C.temple, C.castle], dice = r, twin = r.twin();
    layWard(i); before.push(...C.buildings.slice(n)); C.buildings.length = was[0]; C.marks.length = was[1]; C.parks.length = was[2]; C.temple = was[3]; C.castle = was[4]; r = twin; layWard(i, true); r = dice;
  }
  if (C.avenue) {
    const lines = C.mains.slice(0, C.avenue.length); C.buildings = C.buildings.filter(b => !lines.some(l => l.some((v, k) => k && (segDist(b.m[0], b.m[1], l[k - 1][0], l[k - 1][1], v[0], v[1]) < .06 && (segHits(b.p, l[k - 1], v) || b.p.some(q => segDist(q[0], q[1], l[k - 1][0], l[k - 1][1], v[0], v[1]) < wGrand - .003))))));
    // a house with a saved inside is known by its place: the one that stands there now, or nearest to it, takes that over
    const have = new Set(C.buildings.map(houseRef)); for (const key of Object.keys(poi.insides || {})) if (key[0] === 'b' && !have.has(key)) { const [x, y] = key.slice(2).split(',').map(Number); let to = null, td = .06; for (const b of C.buildings) if (!poi.insides[houseRef(b)]) { const d = dist(b.m[0], b.m[1], x, y); if (d < td) { td = d; to = b; } } if (to) to.m = [x, y]; }
    if (C.castle && C.drive) {                       // the castle's gate, in the wall across from the avenue
      const W = C.castle.wall; let best = null; W.forEach((a, k) => { const b = W[(k + 1) % W.length], l = dist(a[0], a[1], b[0], b[1]); if (l < .09) return; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], t = clamp((C.drive[0] - a[0]) * u[0] + (C.drive[1] - a[1]) * u[1], .045, l - .045), x = a[0] + u[0] * t, y = a[1] + u[1] * t, d = dist(x, y, C.drive[0], C.drive[1]); if (!best || d < best.d) best = { x, y, u, d, k }; });
      if (best) { C.castle.gate = best; C.avenue[C.avenue.length - 1].unshift([best.x, best.y]); }
    }
  }
  yield;
  // fields and outlying cottages
  const bio = T.biome[cellAt(poi.x, poi.y)], farmable = ![B.SNOW, B.DESERT, B.SWAMP, B.SPECIAL].includes(bio) && T.relief[cellAt(poi.x, poi.y)] < 2;
  for (let i = nIn; i < Math.min(nAll, Math.round(nIn * 1.9) + 4); i++) {
    let poly = wards[i].map(v => V[v]); for (let k = 0; k < 14 && poly.length > 2; k++) { const a = k / 14 * 6.2832, c = Cos(a), q = Sin(a); poly = clipHalf(poly, c * R * 1.62, q * R * 1.62, -c, -q); } if (poly.length < 3 || Math.abs(polyArea(poly)) < R * R * .03) continue;
    const b = inset(poly, R * .03); if (!b) continue;
    if (farmable && r.chance(.75)) {
      const cut = (p, n) => { if (n === 0) { const q = inset(p, .006); if (q && solid(q) && !C.approach.some(s => s.pts.some((v, k) => k && segHits(q, s.pts[k - 1], v)))) C.farms.push({ p: q, a: r() * 3.14, t: r.int(0, 3) }); return; }
        let bi = 0, bl = 0; p.forEach((v, k) => { const w = p[(k + 1) % p.length], l = dist(v[0], v[1], w[0], w[1]); if (l > bl) { bl = l; bi = k; } }); if (!bl) return;
        const A = p[bi], Z = p[(bi + 1) % p.length], nx = (Z[0] - A[0]) / bl, ny = (Z[1] - A[1]) / bl, x = (A[0] + Z[0]) / 2, y = (A[1] + Z[1]) / 2; cut(clipHalf(p, x, y, nx, ny), n - 1); cut(clipHalf(p, x, y, -nx, -ny), n - 1); };
      cut(b, village ? 1 : 2);
    }
    for (let k = 0; k < (village ? 1 : 3); k++) { const m = polyMid(b), a = r() * 3.14, s = .012 * r.range(.8, 1.3), x = m[0] + r.range(-.12, .12) * R, y = m[1] + r.range(-.12, .12) * R, q = [[-1, -.65], [1, -.65], [1, .65], [-1, .65]].map(c => [x + (c[0] * Cos(a) - c[1] * Sin(a)) * s, y + (c[0] * Sin(a) + c[1] * Cos(a)) * s]); if (solid(q) && r.chance(.6) && !C.approach.concat(C.mains.map(m => ({ pts: m }))).some(a => a.pts.some((v, i) => i && segDist(x, y, a.pts[i - 1][0], a.pts[i - 1][1], v[0], v[1]) < s * 1.2 + .014))) C.buildings.push({ p: q, m: [x, y], far: 1 }); }
  }
  yield;
  // wall, left open where it would stand in water
  if (walled) for (let k = 0; k < loop.length; k++) {
    const a = V[loop[k]], b = V[loop[(k + 1) % loop.length]], n = Math.max(1, Math.round(dist(a[0], a[1], b[0], b[1]) / .04));
    for (let q = 0; q < n; q++) { const x0 = lerp(a[0], b[0], q / n), y0 = lerp(a[1], b[1], q / n), x1 = lerp(a[0], b[0], (q + 1) / n), y1 = lerp(a[1], b[1], (q + 1) / n); if (!wet(x0, y0) && !wet(x1, y1) && river((x0 + x1) / 2, (y0 + y1) / 2) > .012) C.wall.push([x0, y0, x1, y1]); }
  }
  if (eraOf(T) > 12) gateSet(C); for (const G of C.gates) if (G === C.front || G.out) for (const w of C.wall) for (const e of [0, 2]) if (dist(w[e], w[e + 1], G[0], G[1]) < .001) { const o = 2 - e, l = dist(w[0], w[1], w[2], w[3]), t = Math.min(.9, (gateFace(C, G).d - .003) / l); w[e] = lerp(w[e], w[o], t); w[e + 1] = lerp(w[e + 1], w[o + 1], t); }   // the front gate stands open, and since era 13 every gate
  C.towers = walled ? C.outline.filter((p, i) => !gateV.has(loop[i]) && !wet(p[0], p[1]) && river(p[0], p[1]) > .02) : [];
  // docks
  if (poi.port) {
    let last = -9;
    for (let k = 0; k < 90; k++) {
      const a = k / 90 * 6.283, cx = Cos(a), sy = Sin(a); let d = .08; while (d < R * 1.15 && !wet(cx * d, sy * d)) d += .01;
      if (d >= R * 1.15 || !wet(cx * (d + .1), sy * (d + .1)) || (k - last) * d * .07 < .07) continue;
      last = k; const l = r.range(.05, .09); C.piers.push({ x: cx * (d - .012), y: sy * (d - .012), x2: cx * (d + l), y2: sy * (d + l), ship: r.chance(.55) ? r.pick([-1, 1]) : 0 });
    }
    { const d = setDocks(C, poi, T, wet, river); C.piers = d.length ? d : setDocks(C, poi, T, wet, river, true).slice(0, 2); }
  }
  if (!C.marks.length && !C.temple) {   // a cramped village turns its biggest house into the meeting house
    const b = C.buildings.filter(q => !q.far && q.p.length === 4).sort((a, c) => Math.abs(polyArea(c.p)) - Math.abs(polyArea(a.p)))[0];
    if (b) { const p = b.p, at = v => [0, 1].map(i => lerp(lerp(p[0][i], p[1][i], (v[0] + 1) / 2), lerp(p[3][i], p[2][i], (v[0] + 1) / 2), (v[1] + 1) / 2)); C.buildings.splice(C.buildings.indexOf(b), 1); C.marks.push({ kind: village ? 'chapel' : 'civic', p: FOOTPRINT[village ? 'chapel' : 'civic'][0].map(at), m: polyMid(p) }); }
  }
  nameLandmarks(C, world.doc, poi);
  yield;
  // shops take the buildings nearest the main streets
  const all = townShops(world.doc, poi), shops = all.filter(s => !s.spot), pool = C.avenue ? before.concat(C.buildings.filter(b => b.far)) : C.buildings, score = b => { let d = 1e9; for (const l of C.avenue ? C.mains.slice(C.avenue.length) : C.mains) for (let k = 1; k < l.length; k++) d = Math.min(d, segDist(b.m[0], b.m[1], l[k - 1][0], l[k - 1][1], l[k][0], l[k][1])); return d + dist(0, 0, b.m[0], b.m[1]) * .05; };
  const front = pool.filter(b => !b.far).map(b => ({ b, s: score(b) })).sort((a, b) => a.s - b.s).slice(0, Math.max(60, shops.length * 5)).map(x => x.b);
  r.shuffle(front); const gapMin = R * .09, taken = [];
  for (const s of shops) {
    let k = front.findIndex(b => !b.shop && taken.every(t => dist(t.m[0], t.m[1], b.m[0], b.m[1]) > gapMin)); if (k < 0) k = front.findIndex(b => !b.shop);
    if (k < 0) { s.at = [r.range(-.4, .4) * R, r.range(-.4, .4) * R]; continue; }
    front[k].shop = s; taken.push(front[k]); s.at = front[k].m;
  }
  // a shop whose house gave way to the avenue moves into the nearest one left
  if (C.avenue) { const live = new Set(C.buildings), out = taken.filter(b => !live.has(b)); for (const b of out) rehouse(C, b.shop, b.m, poi.insides || {}, river); }
  // the square is drawn closer before anybody is given a house
  if (eraOf(T) > 2 && heart && !village && !poi.ruined) closeSquare(C, poi, heart, wSide, solid);
  const nigh = (q, s) => { const d = dist(q.m[0], q.m[1], s[0], s[1]); return q.was ? Math.min(d, dist(q.was[0], q.was[1], s[0], s[1])) : d; };
  // houses the storyteller named or gave a resident
  C.homes = (poi.homes || []).map(h => { let b = null, bd = 1e9; for (const q of C.buildings) if (!q.shop && !q.home) { const d = nigh(q, h.spot); if (d < bd) { bd = d; b = q; } } const v = { ...h, at: b ? b.m : h.spot }; if (b) b.home = v; return v; });
  // shops the storyteller put in a particular building, last so that nobody else has to move
  for (const s of all) if (s.spot) { let b = null, bd = 1e9; for (const q of C.buildings) if (!q.shop && !q.home) { const d = nigh(q, s.spot); if (d < bd) { bd = d; b = q; } } if (b) { b.shop = s; s.at = b.m; } else s.at = s.spot; }
  C.shops = all; addHarbor(world, poi, C); addAdvHall(world, poi, C); if (eraOf(T) > 7) gateStable(world, poi, C); if (eraOf(T) > 12) gunShops(world, poi, C);
  for (const b of pool) b.t = r(); { const n = makeRng(poi.seed + 7001); for (const b of C.buildings) if (b.t === undefined) b.t = n(); }
  for (const b of C.buildings) { if (!b.shop && b.t < .035 && !village) b.deco = 1; }
  yield; if (T.riverGap(poi.x, poi.y) < R * 1.4) joinBanks(C, poi, wet, river, [...edges.keys()].map(e => e.split(',').map(Number)).filter(e => e[0] < e[1] && edges.has(e[1] + ',' + e[0])).map(e => [V[e[0]], V[e[1]]]));
  // both ends reach a little way onto the bank, and a crossing found twice is one bridge
  const spans = []; for (const b of C.bridges) {
    const l = dist(b[0], b[1], b[2], b[3]); if (l < .004) continue; const u = [(b[2] - b[0]) / l, (b[3] - b[1]) / l], m = b[4] ? 0 : .014, q = [b[0] - u[0] * m, b[1] - u[1] * m, b[2] + u[0] * m, b[3] + u[1] * m, b[5] || .027];
    if (!spans.some(o => Math.min(dist(o[0], o[1], q[0], q[1]) + dist(o[2], o[3], q[2], q[3]), dist(o[0], o[1], q[2], q[3]) + dist(o[2], o[3], q[0], q[1])) < .05)) spans.push(q);
  }
  C.bridges = spans; yield; squareBridges(C, wet, river, poi.insides || {}); yield; addPort(world, poi, C, wet, river); yield; addShipyard(world, poi, C, wet, river); yield; portRoad(poi, C, wet, river); yield; yield* narrowStreets(C, poi); if (eraOf(T) > 9) yield* spaceOut(C, poi); yield; if (eraOf(T) > 13) squareDocks(C, wet, river); C.hill = eraOf(T) > 1 ? townHill(world, C, poi, river) : null; yield; yield* placeOwn(world, poi, C, river); if (eraOf(T) > 3) wallWork(C, poi); C.trades = eraOf(T) > 4; return C;
}
// a stable by the front gate, where journeys begin. A town that has one already moves it there, and whoever was in that house takes the old one
const GATE_STABLE = 'x-stable', isStable = s => /stable/i.test(s.type);
function gateStable(world, poi, C) {
  const g = C.front || C.gates[0]; if (poi.ruined || !g) return; const e = (poi.shopEdits || {})[GATE_STABLE] || {}, had = C.shops.find(s => isStable(s) && !s.spot), old = had && C.buildings.find(b => b.shop === had);
  if (C.shops.some(s => isStable(s) && s.spot) || !had && e.gone) return; let b = null, bd = .3; for (const q of C.buildings) { if (q.far || q.home || q.shop && (!old || q.shop.spot || q.shop.guild)) continue; const d = dist(q.m[0], q.m[1], g[0], g[1]) + (q.shop && q.shop !== had ? .02 : 0); if (d < bd) { bd = d; b = q; } }
  if (!b || b === old) return; const out = b.shop; let s = had; if (!s) { if (out) return; const theme = world.doc.params.theme, K = THEMES[theme].allShops.find(isStable), r = makeRng(poi.seed + hashStr(GATE_STABLE)); if (!K) return; const who = person(theme, r, poi); s = { id: GATE_STABLE, type: K.type, purpose: K.purpose, name: fillName(r.pick(K.names), theme, r, who), owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS), secret: r.pick(COMMON_SECRETS), wares: K.wares.map(w => [...w]), ...e }; C.shops.push(s); }
  if (old) { if (out) { old.shop = out; out.at = old.m; } else delete old.shop; } else if (out) return; b.shop = s; s.at = b.m; C.stable = b;
}
// turns each dock to face straight out from the shore where it stands, and drops those in a river mouth, across a wall,
// in water too narrow for a boat, or too close to the next one. Tight: a cramped port makes do with a short dock
function setDocks(C, poi, T, wet, river, tight) {
  const out = [], at = (x, y) => shoreAt(T, poi.x + x, poi.y + y, .02), good = (x, y, gap) => wet(x, y) && river(x, y) > gap;
  for (const p of C.piers) {
    const len = (dist(p.x, p.y, p.x2, p.y2) - .012) * (tight ? .5 : 1), h = tight ? .02 : .035; let x = p.x, y = p.y, u = null;
    // walk to the water's edge along the slope of the shore, twice, so that the direction settles
    for (let k = 0; k < 2; k++) {
      let gx = 0, gy = 0; for (let a = 0; a < 16; a++) { const c = Cos(a * Math.PI / 8), s = Sin(a * Math.PI / 8), v = at(x + c * h, y + s * h) < 0 ? 1 : -1; gx += c * v; gy += s * v; } const l = Hypot(gx, gy); if (l < 2) { u = null; break; } u = [gx / l, gy / l];
      let d = -.04; while (d < .06 && !wet(x + u[0] * d, y + u[1] * d)) d += .003; if (d >= .06 || d <= -.04) { u = null; break; } x += u[0] * d; y += u[1] * d;
    }
    if (!u) continue; const q = { x: x - u[0] * .012, y: y - u[1] * .012, x2: x + u[0] * len, y2: y + u[1] * len, ship: p.ship }, side = [-u[1], u[0]];
    if (wet(q.x - u[0] * .01, q.y - u[1] * .01) || river(q.x, q.y) < (tight ? .025 : .045)) continue; if (tight) q.ship = 0;
    let ok = true; for (let d = .012; d <= len + (tight ? .01 : .03) && ok; d += .012) for (const w of tight ? [0] : [-.026, 0, .026]) if (d > .025 || !w) ok = ok && good(x + u[0] * d + side[0] * w, y + u[1] * d + side[1] * w, .03);
    if (!ok || C.wall.some(w => segDist(w[0], w[1], q.x, q.y, q.x2, q.y2) < .014 || segDist(w[2], w[3], q.x, q.y, q.x2, q.y2) < .014)) continue;
    if (out.some(o => dist(o.x, o.y, q.x, q.y) < .062 || dist(o.x2, o.y2, q.x2, q.y2) < .062 || segDist(q.x2, q.y2, o.x, o.y, o.x2, o.y2) < .05 || segDist(o.x2, o.y2, q.x, q.y, q.x2, q.y2) < .05)) continue; out.push(q);
  }
  return out;
}
// when a river cuts a town in two, bridges join the parts: along streets where they cross the water, or else straight over
// at the narrowest spot. Runs last and only ever takes away plain houses, so no shop or landmark moves
function joinBanks(C, poi, wet, river, streets) {
  const R = C.R, g = R / 26, N = 60, half = N / 2, own = new Int16Array(N * N).fill(-1), water = (x, y) => river(x, y) < .008 || wet(x, y), at = i => [(i % N - half + .5) * g, (Math.floor(i / N) - half + .5) * g];
  const cellOf = (x, y) => { const a = Math.floor(x / g) + half, b = Math.floor(y / g) + half; return a < 0 || b < 0 || a >= N || b >= N ? -1 : b * N + a; };
  for (let i = 0; i < N * N; i++) { const [x, y] = at(i); if (inPoly(C.outline, x, y)) own[i] = water(x, y) ? -3 : -2; }
  // the separate pieces of dry town, and how many houses each has
  const size = []; for (let i = 0; i < N * N; i++) if (own[i] === -2) { const id = size.length, st = [i]; own[i] = id; while (st.length) { const c = st.pop(), a = c % N; for (const n of [a ? c - 1 : -1, a < N - 1 ? c + 1 : -1, c - N, c + N]) if (n >= 0 && n < N * N && own[n] === -2) { own[n] = id; st.push(n); } } size.push(0); }
  const part = (x, y) => { let b = -1, bd = g * 2.6; const c = cellOf(x, y); if (c >= 0 && own[c] >= 0) return own[c]; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const k = cellOf(x + dx * g, y + dy * g); if (k >= 0 && own[k] >= 0) { const q = at(k), d = dist(x, y, q[0], q[1]); if (d < bd) { bd = d; b = own[k]; } } } return b; };
  const near = C.buildings.filter(b => !b.far); for (const b of near) { const k = part(b.m[0], b.m[1]); if (k >= 0) size[k]++; }
  const big = size.map((n, k) => [n, k]).filter(q => q[0] >= Math.max(4, near.length * .012)).map(q => q[1]); if (big.length < 2) return; const isBig = new Set(big);
  // every way over: [x, y, x2, y2, length of water, part, part, on a street]
  const ways = [], cross = (a, b, street) => {
    const L = dist(a[0], a[1], b[0], b[1]), n = Math.max(4, Math.ceil(L / .008)); let s = -1;
    for (let q = 0; q <= n; q++) {
      const x = lerp(a[0], b[0], q / n), y = lerp(a[1], b[1], q / n), over = water(x, y); if (over && s < 0) s = q; if (over || s < 0) continue;
      const len = (q - s) / n * L; if (s > 0 && len < .55) { const u = .012 / L, e0 = Math.max(0, (s - 1) / n - u), e1 = Math.min(1, q / n + u), p = [lerp(a[0], b[0], e0), lerp(a[1], b[1], e0), lerp(a[0], b[0], e1), lerp(a[1], b[1], e1)], f = part(p[0], p[1]), t = part(p[2], p[3]); if (f !== t && isBig.has(f) && isBig.has(t)) ways.push([...p, len, f, t, street]); } s = -1; if (!street) return;
    }
  };
  for (const e of streets) cross(e[0], e[1], true);
  for (let i = 0; i < N * N; i++) if (own[i] >= 0 && isBig.has(own[i]) && [i - 1, i + 1, i - N, i + N].some(n => own[n] === -3)) { const p = at(i); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + .13; cross(p, [p[0] + Cos(a) * .6, p[1] + Sin(a) * .6], false); } }
  const hits = (w, b, pad) => { const m = b.m, d = segDist(m[0], m[1], w[0], w[1], w[2], w[3]); return d < (b.far2 || .06) && (d < pad || segHits(b.p, [w[0], w[1]], [w[2], w[3]]) || b.p.some(v => segDist(v[0], v[1], w[0], w[1], w[2], w[3]) < pad)); };
  const kept = C.buildings.filter(b => b.shop || b.home).concat(C.marks.filter(k => k.p).map(k => ({ p: k.p, m: k.m, far2: 1 }))), cost = w => w[4] * (w[7] ? 1 : 1.5) + (w[7] ? 0 : .02) + dist((w[0] + w[2]) / 2, (w[1] + w[3]) / 2, 0, 0) / R * .09, done = C.bridges.slice().map(b => [...b, 0, part(b[0], b[1]), part(b[2], b[3])]).filter(b => b[5] !== b[6]);
  ways.forEach(w => w.push(cost(w))); ways.sort((a, b) => a[8] - b[8]);
  const root = size.map((_, k) => k), top = k => { while (root[k] !== k) k = root[k]; return k; }; for (const b of done) if (b[5] >= 0 && b[6] >= 0) root[top(b[5])] = top(b[6]);
  const lay = w => { if (kept.some(b => hits(w, b, .013))) return false; C.bridges.push([w[0], w[1], w[2], w[3], .027]); done.push(w); C.buildings = C.buildings.filter(b => b.shop || b.home || !hits(w, b, .015)); return true; };
  for (const w of ways) if (top(w[5]) !== top(w[6]) && lay(w)) root[top(w[5])] = top(w[6]);
  C.cutOff = new Set(big.map(top)).size - 1;   // parts no bridge could reach
  // bigger towns have a few more, well apart and not much longer than the shortest
  const want = { capital: 4, city: 3, town: 2, village: 1 }[poi.kind], best = ways.length ? ways[0][8] : 0;
  for (const w of ways) { if (done.length >= want || w[8] > best * 2 + .03) break; const x = (w[0] + w[2]) / 2, y = (w[1] + w[3]) / 2; if (done.every(b => dist(x, y, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2) > R * .38)) lay(w); }
}
// turns each bridge to go straight over the water, the shortest way at that spot, and bends the streets to meet it.
// It never touches a shop or landmark: where one is in the way, the bridge takes the next best line or stays as it was
function squareBridges(C, wet, river, kept) {
  // the middle of the river near a point, so that the shortest way over goes to the far bank and not back to the same one
  const midstream = (x, y) => { let v = river(x, y); for (let n = 0, h = .012; n < 60 && h > .001; n++) { let to = null; for (let k = 0; k < 12; k++) { const px = x + Cos(k * .5236) * h, py = y + Sin(k * .5236) * h, u = river(px, py); if (u < v - h * .25 && !wet(px, py)) { v = u; to = [px, py]; } } if (to) [x, y] = to; else h /= 2; } return [x, y]; };
  const old = C.bridges, out = [], fixed = C.buildings.filter(b => b.shop || b.home).map(b => b.p).concat(C.marks.filter(k => k.p).map(k => k.p), C.temple ? [C.temple.p] : [], C.castle ? [C.castle.wall] : []);
  const touches = (p, w, pad) => segHits(p, [w[0], w[1]], [w[2], w[3]]) || inPoly(p, w[0], w[1]) || inPoly(p, w[2], w[3]) || p.some(v => segDist(v[0], v[1], w[0], w[1], w[2], w[3]) < pad);
  for (const b of old) {
    const W = b[4], [x0, y0] = midstream((b[0] + b[2]) / 2, (b[1] + b[3]) / 2), l0 = dist(b[0], b[1], b[2], b[3]), a0 = Atan2(b[3] - b[1], b[2] - b[0]); let best = b, bc = 1e9, bk = 0, free = 1e9, fk = 0;
    const look = (x, y, slid) => {
      if (river(x, y) >= .003) return;
      for (let k = -17; k <= 18; k++) {
        const a = a0 + k * Math.PI / 36, ux = Cos(a), uy = Sin(a), bank = s => { for (let d = 0; d < Math.max(.3, l0 * .75); d += .003) { const px = x + ux * s * d, py = y + uy * s * d; if (wet(px, py)) return -1; if (river(px, py) >= .003) return d + .014; } return -1; }, f = bank(-1), e = f < 0 ? -1 : bank(1); if (e < 0) continue;
        const w = [x - ux * f, y - uy * f, x + ux * e, y + uy * e, W], c = f + e + Math.abs(k) * .0002 + slid; if (!slid && c < free) { free = c; fk = k; }
        if (c >= bc || [[w[0], w[1]], [w[2], w[3]]].some(q => wet(q[0], q[1]) || C.fountain && dist(q[0], q[1], C.fountain[0], C.fountain[1]) < .045)) continue;
        if (fixed.some(p => touches(p, w, W / 2 + .0015)) || C.wall.some(q => segDist(q[0], q[1], w[0], w[1], w[2], w[3]) < .02 || segDist(q[2], q[3], w[0], w[1], w[2], w[3]) < .02)) continue; best = w; bc = c; bk = k;
      }
    };
    look(x0, y0, 0);
    // something in the way of the straight line: try a little up or down the bank
    if (free < 1e9 && (bc > 1e8 || Math.min(Math.abs(bk - fk), 36 - Math.abs(bk - fk)) > 1)) { const a = a0 + fk * Math.PI / 36; for (const d of [.03, -.03, .06, -.06, .09, -.09, .12, -.12]) look(x0 - Sin(a) * d, y0 + Cos(a) * d, Math.abs(d) * .06); }
    const mx = (best[0] + best[2]) / 2, my = (best[1] + best[3]) / 2, twin = out.find(o => dist(mx, my, (o[0] + o[2]) / 2, (o[1] + o[3]) / 2) < .15 || segHits([[o[0], o[1]], [o[2], o[3]], [o[2], o[3]]], [best[0], best[1]], [best[2], best[3]])); if (!twin) out.push(best);
  }
  C.bridges = out; C.buildings = C.buildings.filter(q => q.shop || q.home || !out.some(w => dist(q.m[0], q.m[1], (w[0] + w[2]) / 2, (w[1] + w[3]) / 2) < .5 && touches(q.p, w, w[4] / 2 - .0015)));
  // how much of the way from a to b is water, and that way bent aside to stay on the bank
  const soak = (a, b) => { let n = 0; for (let k = 1; k < 24; k++) if (river(lerp(a[0], b[0], k / 24), lerp(a[1], b[1], k / 24)) < .004) n++; return n; };
  const ashore = l => l.flatMap((b, i) => {
    if (!i || !soak(l[i - 1], b)) return [b]; const a = l[i - 1], n = Math.max(2, Math.ceil(dist(a[0], a[1], b[0], b[1]) / .03)), way = [];
    for (let k = 1; k < n; k++) { let x = lerp(a[0], b[0], k / n), y = lerp(a[1], b[1], k / n); for (let j = 0; j < 40 && river(x, y) < .02; j++) { const gx = river(x + .004, y) - river(x - .004, y), gy = river(x, y + .004) - river(x, y - .004), g = Hypot(gx, gy); if (g < 1e-6) break; x += gx / g * .008; y += gy / g * .008; } way.push([x, y]); }
    return [...way, b];
  });
  // streets stop at the near end and go on from the other
  const split = (pts, street) => {                // a street whose end is in the river stops at the bridge instead
    if (street && river(...pts[0]) < 0) pts = pts.slice().reverse();
    const dry = pts.filter((q, k) => !k || k === pts.length - 1 || river(q[0], q[1]) > 0), l = [[dry[0]]];
    for (let k = 1; k < dry.length; k++) {
      const c = dry[k]; for (let n = 0; n < 3; n++) {      // over the bridge that keeps it driest, if one is near
        const a = l[l.length - 1].at(-1), wetness = soak(a, c), far = dist(a[0], a[1], c[0], c[1]); if (!wetness) break; let pick = null, pc = wetness * far;
        for (const w of out) for (const e of [[[w[0], w[1]], [w[2], w[3]]], [[w[2], w[3]], [w[0], w[1]]]]) { const d0 = dist(a[0], a[1], e[0][0], e[0][1]), d1 = dist(e[1][0], e[1][1], c[0], c[1]), v = soak(a, e[0]) * d0 + soak(e[1], c) * d1 + Math.max(0, d0 + d1 - far) * 2; if (v < pc) { pc = v; pick = e; } }
        if (!pick) break; l[l.length - 1].push(pick[0]); l.push([pick[1]]);
      } if (!street || k < dry.length - 1 || river(...c) > 0) l[l.length - 1].push(c);
    }
    return l.filter(q => q.length > 1).map(ashore);
  };
  if (C.avenue) {                                    // houses where the avenue now turns to meet its bridge make way, and shops there move next door
    C.avenue = C.avenue.flatMap(m => split(m));
    // it comes straight off each end of a bridge, past any corner close by, and only then turns
    const free = (a, b) => !soak(a, b) && !wet((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) && !fixed.some(q => touches(q, [...a, ...b], C.wide - .01));
    for (const l of C.avenue) for (const w of out) for (const [a, b] of [[0, 2], [2, 0]]) for (const back of [false, true]) {
      if (back) l.reverse(); const at = l[0], n = dist(w[0], w[1], w[2], w[3]), u = [(w[a] - w[b]) / n, (w[a + 1] - w[b + 1]) / n], p = [w[a] + u[0] * .036, w[a + 1] + u[1] * .036];
      if (l.length > 1 && dist(at[0], at[1], w[a], w[a + 1]) < .002) {
        const ahead = v => { const d = dist(v[0], v[1], p[0], p[1]); return d > .02 && (v[0] - p[0]) * u[0] + (v[1] - p[1]) * u[1] > d * -.2; };
        while (l.length > 2 && dist(at[0], at[1], l[1][0], l[1][1]) < .11 && (free(p, l[2]) && ahead(l[2]) || free(at, l[2]) && !ahead(l[1]))) l.splice(1, 1);
        if (ahead(l[1]) && free(at, p) && free(p, l[1])) l.splice(1, 0, p);
      }
      if (back) l.reverse();
    }
    const gone = C.buildings.filter(b => !b.home && !kept[houseRef(b)] && C.avenue.some(l => l.some((v, k) => k && segDist(b.m[0], b.m[1], l[k - 1][0], l[k - 1][1], v[0], v[1]) < .06 && (segHits(b.p, l[k - 1], v) || b.p.some(q => segDist(q[0], q[1], l[k - 1][0], l[k - 1][1], v[0], v[1]) < C.wide - .007)))));
    C.buildings = C.buildings.filter(b => !gone.includes(b)); for (const b of gone) if (b.shop) rehouse(C, b.shop, b.m, kept, river);
  }
  C.mains = C.mains.flatMap(m => split(m, true)); C.approach = C.approach.flatMap(a => split(a.pts).map(pts => ({ ...a, pts })));
}
const longSide = p => { let b = 0, a = 0; p.forEach((v, k) => { const w = p[(k + 1) % p.length], l = dist(v[0], v[1], w[0], w[1]); if (l > b) { b = l; a = Atan2(w[1] - v[1], w[0] - v[0]); } }); return a; };

// ----- street plans -----
const STREETS = { old: 'Winding old streets', grid: 'Grid', ring: 'Rings around the square', mixed: 'Old heart, newer grid', row: 'One long street' };
function streetPlan(poi, theme) {
  if (STREETS[poi.streets]) return poi.streets; const r = makeRng(poi.seed + 404), neat = theme === 'steam' || theme === 'magi' ? 2 : 1;
  return r.weighted(poi.kind === 'village' ? [['old', 3], ['row', 4], ['grid', 1]] : [['old', 2.5], ['grid', 3 * neat], ['ring', 2], ['mixed', 2.5]]);
}
// the first nIn points are inside the town, nearest the square first; the rest become fields
function wardPoints(plan, kind, K, R, r, cross) {
  const a0 = r() * 6.283, reach = R * .93, sort = l => l.sort((a, b) => a[2] - b[2]);
  const spiral = (n, rho, k = n) => Array.from({ length: n }, (_, i) => { const a = a0 + i * 2.39996 + r.range(-.25, .25), d = rho * Math.sqrt((i + .15) / k) * r.range(.94, 1.06); return [Cos(a) * d, Sin(a) * d]; });
  // straight plans line up with the road that comes in
  const ang = cross.length ? Atan2(cross[0][4], cross[0][3]) : a0, ca = Cos(ang), sa = Sin(ang), turn = (x, y) => [x * ca - y * sa, x * sa + y * ca];
  if (plan === 'grid' || plan === 'row') {
    const [nx, ny] = plan === 'row' ? [{ village: 5, town: 7, city: 9, capital: 11 }[kind], { village: 1, town: 3, city: 3, capital: 3 }[kind]] : { village: [3, 3], town: r.pick([[5, 3], [3, 3]]), city: r.pick([[5, 5], [7, 3]]), capital: r.pick([[7, 5], [7, 7]]) }[kind];
    const W = plan === 'row' ? reach * 1.02 : reach * Math.sqrt(nx / ny) * .84, H = plan === 'row' ? Math.max(reach * .34, W * ny / nx * .8) : reach * Math.sqrt(ny / nx) * .84, sx = 2 * W / nx, sy = 2 * H / ny, hx = nx >> 1, hy = ny >> 1;
    // uneven rows and columns, so no two grids look alike
    const line = (n, s) => { const o = [0]; for (let k = 1; k <= n + 3; k++) { o[k] = o[k - 1] + s * (k <= n ? r.range(.84, 1.16) : 1.2); } const b = [0]; for (let k = 1; k <= n + 3; k++) b[k] = b[k - 1] - s * (k <= n ? r.range(.84, 1.16) : 1.2); return k => k < 0 ? b[-k] : o[k]; };
    const gx = line(hx, sx), lane = plan === 'row' && kind === 'village', gl = line(hy, sy), gy = lane ? j => (j + .5) * sy * .62 : gl, inn = [], outr = [], drop = kind === 'village' || plan === 'row' ? 0 : r.int(0, 2), bite = new Set(r.shuffle([[-1, -1], [1, -1], [1, 1], [-1, 1]]).slice(0, drop).map(q => q.join()));
    for (let j = -hy - 2; j <= hy + 2; j++) for (let i = -hx - 2; i <= hx + 2; i++) { const p = turn(gx(i), gy(j)); p.push(dist(gx(i), gy(j), 0, 0)); const corner = Math.abs(i) === hx && Math.abs(j) === hy && bite.has([Math.sign(i), Math.sign(j)].join()); (Math.abs(i) <= hx && (lane ? j === 0 || j === -1 : Math.abs(j) <= hy) && !corner ? inn : outr).push(p); }
    return { pts: sort(inn).concat(sort(outr)).map(p => [p[0], p[1]]), nIn: inn.length };
  }
  if (plan === 'ring') {
    const rings = { village: [5], town: [r.pick([6, 7]), 0], city: [6, 12, 0], capital: [7, 14, 0] }[kind], pts = [[0, 0]], n = rings.length, step = reach / (n + .45); let m = 5, nIn = 1;
    for (let k = 1; k <= n + 2; k++) { m = k <= n ? rings[k - 1] || m : m; for (let q = 0; q < m; q++) { const a = a0 + (q + (k === 2 && rings[1] ? .5 : 0)) / m * 6.28318, d = step * k * (k > n ? 1.08 : 1); pts.push([Cos(a) * d, Sin(a) * d]); } if (k <= n) nIn += m; }
    return { pts, nIn };
  }
  if (plan === 'mixed') {
    const n = K.inner, core = Math.max(4, Math.round(n * .38)), rho = reach * Math.sqrt(core / n), st = Math.sqrt(3.1416 * reach * reach / n) * .98, pts = spiral(core, rho), l = [];
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const x = (i + .5) * st, y = (j + .5) * st, d = dist(x, y, 0, 0); if (d > rho + st * .42 && d < R * 2.5) l.push([...turn(x, y), d]); }
    return { pts: pts.concat(sort(l).map(p => [p[0], p[1]])), nIn: n };
  }
  return { pts: spiral(Math.round(K.inner * 2.5) + 8, reach, K.inner), nIn: K.inner };
}
// A house on an odd-shaped plot: use the plot itself if it is nearly square-cornered, or else the
// best rectangle along its longest side. This keeps slivers and triangles off the map.
function lotFor(p, gap) {
  const q = inset(p, gap); if (!q) return null; const a = longSide(q), c = Cos(a), s = Sin(a), l = q.map(v => [v[0] * c + v[1] * s, -v[0] * s + v[1] * c]);
  const y0 = Math.min(...l.map(v => v[1])), y1 = Math.max(...l.map(v => v[1])), span = y => { let lo = 1e9, hi = -1e9; l.forEach((u, k) => { const w = l[(k + 1) % l.length]; if ((u[1] - y) * (w[1] - y) <= 0 && u[1] !== w[1]) { const x = u[0] + (w[0] - u[0]) * (y - u[1]) / (w[1] - u[1]); lo = Math.min(lo, x); hi = Math.max(hi, x); } }); return [lo, hi]; };
  const h = y1 - y0; let best = null; for (let k = 0; k < 8; k++) for (let m = k + 3; m <= 10; m++) { const b = y0 + h * (k / 10 + .002), t = y0 + h * (m / 10 - .002), u = span(b), v = span(t), lo = Math.max(u[0], v[0]), hi = Math.min(u[1], v[1]), ar = (hi - lo) * (t - b); if (hi > lo && (!best || ar > best[0])) best = [ar, lo, hi, b, t]; }
  if (!best) return null; if (q.length === 4 && best[0] > Math.abs(polyArea(q)) * .8) return q;
  const [, lo, hi, b, t] = best; if (Math.min(hi - lo, t - b) < Math.max(hi - lo, t - b) * .28) return null;
  return [[lo, b], [hi, b], [hi, t], [lo, t]].map(v => [v[0] * c - v[1] * s, v[0] * s + v[1] * c]);
}

// ----- the big buildings -----
// Footprints in a box from -1 to 1; a second outline is an open courtyard
const O8 = n => Array.from({ length: n }, (_, k) => [Cos(k / n * 6.28318), Sin(k / n * 6.28318)]);
const FOOTPRINT = {
  chapel: [[[-1, -.6], [.5, -.6], [.5, -1], [1, -1], [1, 1], [.5, 1], [.5, .6], [-1, .6]]],
  civic: [[[-1, -.7], [-.35, -.7], [-.35, -1], [.35, -1], [.35, -.7], [1, -.7], [1, .8], [-1, .8]]],
  market: [[[-1, -.8], [1, -.8], [1, .8], [-1, .8]], [[-.72, -.4], [.72, -.4], [.72, .4], [-.72, .4]]],
  barracks: [[[-1, -1], [1, -1], [1, 1], [.55, 1], [.55, -.4], [-.55, -.4], [-.55, 1], [-1, 1]]],
  guild: [[[-1, -1], [1, -1], [1, -.2], [.4, -.2], [.4, 1], [-.4, 1], [-.4, -.2], [-1, -.2]]],
  academy: [[[-1, -1], [1, -1], [1, 1], [-1, 1]], [[-.55, -.5], [.55, -.5], [.55, .5], [-.55, .5]]],
  arena: [O8(20), O8(20).map(v => [v[0] * .55, v[1] * .55])],
  prison: [[[-1, -1], [-.5, -1], [-.5, -.8], [.5, -.8], [.5, -1], [1, -1], [1, 1], [.5, 1], [.5, .8], [-.5, .8], [-.5, 1], [-1, 1]]]
};
// cut a ward down to a plot for the landmark; returns what is left for ordinary houses
function landmarkIn(C, block, kind, village, r, solid) {
  const rest = [], big = village ? .022 : kind === 'arena' ? .046 : .05, target = big * big * 7; let p = block;
  for (let k = 0; k < 6 && Math.abs(polyArea(p)) > target * 1.5; k++) {
    let bi = 0, bl = 0; p.forEach((v, i) => { const w = p[(i + 1) % p.length], l = dist(v[0], v[1], w[0], w[1]); if (l > bl) { bl = l; bi = i; } });
    const A = p[bi], Z = p[(bi + 1) % p.length], nx = (Z[0] - A[0]) / bl, ny = (Z[1] - A[1]) / bl, x = (A[0] + Z[0]) / 2, y = (A[1] + Z[1]) / 2, g = .0035, u = clipHalf(p, x + nx * g, y + ny * g, nx, ny), v = clipHalf(p, x - nx * g, y - ny * g, -nx, -ny);
    if (u.length < 3 || v.length < 3) break; const first = r.chance(.5); p = first ? u : v; rest.push(first ? v : u);
  }
  const lot = lotFor(p, .006); if (!lot) return [...rest, p];
  const m = polyMid(lot), ax = [lot[1][0] - lot[0][0], lot[1][1] - lot[0][1]], ay = [lot[3][0] - lot[0][0], lot[3][1] - lot[0][1]], lx = dist(0, 0, ...ax), ly = dist(0, 0, ...ay);
  let w = Math.min(big, lx * .45), h = Math.min(big * .8, ly * .45); if (kind === 'arena') w = h = Math.min(w, h); if (Math.min(w, h) < .009) return [...rest, p];
  const at = v => [m[0] + ax[0] / lx * v[0] * w + ay[0] / ly * v[1] * h, m[1] + ax[1] / lx * v[0] * w + ay[1] / ly * v[1] * h], shape = FOOTPRINT[kind].map(q => q.map(at));
  if (!solid(shape[0])) return [...rest, p]; C.marks.push({ kind, p: shape[0], court: shape[1], m }); return rest;
}
function nameLandmarks(C, doc, poi) {
  if (C.castle) C.marks.unshift({ kind: 'castle', p: C.castle.wall, m: C.castle.m, own: 1 }); if (C.temple) C.marks.unshift({ kind: 'temple', p: C.temple.p, m: C.temple.m, own: 1 });
  for (const k of C.marks) { const d = LANDMARKS[k.kind], r = makeRng(poi.seed + hashStr(k.kind)), who = person(doc.params.theme, r, poi), boss = person(doc.params.theme, r, poi); k.id = 'm-' + k.kind; k.label = d.label; k.what = d.what; k.name = (poi.markNames || {})[k.kind] || fillName(r.pick(L(d[doc.params.theme])), doc.params.theme, r, who); if (k.kind === 'guild' && !poi.quietHall) k.guild = poi.guildMark || LONE + poi.id; k.keeper = `${boss.name}, ${boss.folk}`; k.role = d.role; }
}
// a row of buildings along one edge, facing a square
function ringRow(poly, k, r, C, solid, thin) {
  const a = poly[k], b = poly[(k + 1) % poly.length], l = dist(a[0], a[1], b[0], b[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, nx = -dy, ny = dx, w = thin ? .018 : .022;
  for (let d = .03; d + w < l - .03; ) { const bw = r.range(.016, .03); if (r.chance(.85)) { const p = [[d, .006], [d + bw, .006], [d + bw, .006 + w], [d, .006 + w]].map(q => [a[0] + dx * q[0] + nx * q[1], a[1] + dy * q[0] + ny * q[1]]); if (solid(p)) C.buildings.push({ p, m: polyMid(p) }); } d += bw + .003; }
}
function segHits(poly, a, b) {
  if (inPoly(poly, a[0], a[1]) || inPoly(poly, b[0], b[1])) return true;
  for (let k = 1; k < 12; k++) if (inPoly(poly, lerp(a[0], b[0], k / 12), lerp(a[1], b[1], k / 12))) return true;
  return false;
}
