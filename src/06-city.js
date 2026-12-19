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
  const key = poi.id; let c = world.cities.get(key);
  if (!c || c.stamp !== cityStamp(poi)) { c = genCity(world, poi); c.stamp = cityStamp(poi); world.cities.set(key, c); }
  return c;
}
const cityStamp = p => [p.x, p.y, p.kind, p.seed, p.ruined ? 1 : 0, (p.extraShops || []).length, p.shopCount, JSON.stringify(p.shopEdits || 0)].join();

function genCity(world, poi) {
  const T = world.T, K = TOWN_KINDS[poi.kind], R = K.r, r = makeRng(poi.seed), theme = world.doc.params.theme;
  const village = poi.kind === 'village', walled = !village && (poi.kind !== 'town' || r.chance(.6));
  const wet = (x, y) => shoreAt(T, poi.x + x, poi.y + y, .02) < .00012;
  const river = T.riverGap(poi.x, poi.y) < R * 2 ? (x, y) => T.riverGap(poi.x + x, poi.y + y) : () => 99;
  const C = { R, walled, buildings: [], farms: [], mains: [], gates: [], wall: [], bridges: [], piers: [], plaza: null, approach: [], castle: null, parks: [] };

  // where roads cross the edge of town
  const ring = R * 1.3, cross = [];
  for (const rd of world.roads) {
    if (rd.k === 'sea' || poi.x < rd.box[0] - 3 || poi.x > rd.box[2] + 3 || poi.y < rd.box[1] - 3 || poi.y > rd.box[3] + 3) continue;
    for (let k = 1; k < rd.x.length; k++) {
      const a = dist(rd.x[k - 1], rd.y[k - 1], poi.x, poi.y), b = dist(rd.x[k], rd.y[k], poi.x, poi.y);
      if ((a < ring) !== (b < ring)) { const t = (ring - a) / (b - a); cross.push([lerp(rd.x[k - 1], rd.x[k], t) - poi.x, lerp(rd.y[k - 1], rd.y[k], t) - poi.y, rd.k, (rd.x[k] - rd.x[k - 1]) * (b < a ? 1 : -1), (rd.y[k] - rd.y[k - 1]) * (b < a ? 1 : -1)]); }
    }
  }

  // wards: a spiral of points turned into Voronoi cells
  const nIn = K.inner, nAll = Math.round(nIn * 2.5) + 8, pts = [], a0 = r() * 6.283;
  for (let i = 0; i < nAll; i++) {
    const a = a0 + i * 2.39996 + r.range(-.25, .25), d = R * .93 * Math.sqrt((i + .15) / nIn) * r.range(.94, 1.06);
    pts.push([Math.cos(a) * d, Math.sin(a) * d]);
  }
  const box = R * 2.4, cell = i => {
    let p = [[-box, -box], [box, -box], [box, box], [-box, box]];
    for (let j = 0; j < pts.length; j++) if (j !== i) { const mx = (pts[i][0] + pts[j][0]) / 2, my = (pts[i][1] + pts[j][1]) / 2; p = clipHalf(p, mx, my, pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); }
    return p;
  };
  for (let i = 0; i < Math.min(nIn, 8); i++) { const m = polyMid(cell(i)); pts[i] = m; }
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
  const want = cross.length ? cross : [0, 1].map(k => { const a = a0 + k * 2.7; return [Math.cos(a) * ring, Math.sin(a) * ring, 'trail']; });
  const gateV = new Map();
  for (const c of want) {
    let b = -1, bd = 1e9; for (const v of loop) if (dryGate(v)) { const d = dist(V[v][0], V[v][1], c[0], c[1]); if (d < bd) { bd = d; b = v; } }
    if (b < 0) continue;
    if (!gateV.has(b)) gateV.set(b, C.gates.length), C.gates.push(V[b]);
    if (cross.length) {
      const e = V[b], d = dist(c[0], c[1], e[0], e[1]) * .5, l = dist(0, 0, c[3], c[4]) || 1, m = [c[0] + c[3] / l * d, c[1] + c[4] / l * d], pts = [];
      for (let q = 0; q <= 8; q++) { const t = q / 8, u = 1 - t; pts.push([u * u * c[0] + 2 * u * t * m[0] + t * t * e[0], u * u * c[1] + 2 * u * t * m[1] + t * t * e[1]]); }
      C.approach.push({ pts, k: c[2] });
    }
  }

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
  for (const line of C.mains.concat(C.approach.map(a => a.pts))) for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1], line[k]], n = Math.max(2, Math.ceil(dist(a[0], a[1], b[0], b[1]) / .012)); let s = -1;
    for (let q = 0; q <= n; q++) {
      const x = lerp(a[0], b[0], q / n), y = lerp(a[1], b[1], q / n), over = river(x, y) < .008 && !wet(x, y);
      if (over && s < 0) s = q;
      if ((!over || q === n) && s >= 0) { const e0 = Math.max(0, s - 1) / n, e1 = Math.min(n, q + (over ? 0 : 0)) / n; C.bridges.push([lerp(a[0], b[0], e0), lerp(a[1], b[1], e0), lerp(a[0], b[0], e1), lerp(a[1], b[1], e1)]); s = -1; }
    }
  }

  const solid = p => { for (const q of p) if (wet(q[0], q[1]) || river(q[0], q[1]) < .006) return false; const m = polyMid(p); return !wet(m[0], m[1]) && river(m[0], m[1]) > .008; };
  { const m = polyMid(wards[0].map(v => V[v])); for (let k = 0; k < 24 && !C.fountain; k++) { const a = k * 2.4, d = k * .004, q = [m[0] + Math.cos(a) * d, m[1] + Math.sin(a) * d]; if (!wet(q[0], q[1]) && river(q[0], q[1]) > .04) C.fountain = q; } }
  const wMain = .016, wSide = .0065, wWall = walled ? .02 : .008;
  const onLoop = new Set(loop);
  const special = {};
  if (poi.kind === 'capital' || poi.kind === 'city') {
    const rim = []; for (let i = Math.floor(nIn * .4); i < nIn; i++) if (solid(inset(wards[i].map(v => V[v]), R * .03) || [[0, 0]]) && wards[i].some(v => onLoop.has(v))) rim.push(i);
    // the roomiest, roundest of them makes the best castle yard
    const round = i => { const p = wards[i].map(v => V[v]); let l = 0; p.forEach((q, k) => { const w = p[(k + 1) % p.length]; l += dist(q[0], q[1], w[0], w[1]); }); return Math.abs(polyArea(p)) / (l * l); };
    if (rim.length) special[rim.sort((a, b) => round(b) - round(a))[0]] = 'castle';
  }
  if (!village) { const i = 1 + r.int(0, 2); if (!special[i]) special[i] = 'temple'; }
  if (poi.kind !== 'town' && !village) for (let k = 0; k < 2; k++) { const i = r.int(5, nIn - 1); if (!special[i]) special[i] = 'park'; }

  const dense = { capital: .026, city: .026, town: .027, village: .03 }[poi.kind];
  const split = (p, min, loose) => {
    const a = Math.abs(polyArea(p));
    if (a < min * min * r.range(.8, 2.2) || p.length < 3) {
      if (a < min * min * .18 || r.chance(loose)) return;
      const q = inset(p, r.range(.0006, .0022)); if (!q || Math.abs(polyArea(q)) < min * min * .14 || !solid(q)) return;
      C.buildings.push({ p: q, m: polyMid(q) }); return;
    }
    let bi = 0, bl = 0; for (let i = 0; i < p.length; i++) { const b = p[(i + 1) % p.length], l = dist(p[i][0], p[i][1], b[0], b[1]); if (l > bl) { bl = l; bi = i; } }
    const A = p[bi], Bq = p[(bi + 1) % p.length], t = r.range(.38, .62), dx = (Bq[0] - A[0]) / bl, dy = (Bq[1] - A[1]) / bl, w = r.range(-.12, .12);
    const x = lerp(A[0], Bq[0], t), y = lerp(A[1], Bq[1], t), nx = dx - dy * w, ny = dy + dx * w, g = a > min * min * 14 ? .0035 : 0;
    split(clipHalf(p, x + dx * g, y + dy * g, nx, ny), min, loose); split(clipHalf(p, x - dx * g, y - dy * g, -nx, -ny), min, loose);
  };
  for (let i = 0; i < nIn; i++) {
    const ids = wards[i], poly = ids.map(v => V[v]); if (poly.length < 3) continue;
    const gap = k => { const a = ids[k], b = ids[(k + 1) % ids.length]; return main.has(ekey(a, b)) ? wMain : nxt.get(a) === b ? wWall : wSide; };
    const block = inset(poly, gap); if (!block) continue;
    if (i === 0) { C.plaza = inset(poly, wSide * .5) || poly; if (village) { const q = inset(poly, R * .12); if (q) split(q, dense, .6); } else { for (let k = 0; k < poly.length; k++) if (!main.has(ekey(ids[k], ids[(k + 1) % ids.length])) && r.chance(.6)) ringRow(poly, k, r, C, solid); } continue; }
    if (special[i] === 'castle' && solid(block)) { const keep = inset(block, R * .035); if (keep) { C.castle = { wall: block, keep: inset(keep, R * .02) || keep, m: polyMid(block) }; continue; } }
    if (special[i] === 'park') { C.parks.push(block); continue; }
    if (special[i] === 'temple') { const m = polyMid(block), s = Math.sqrt(Math.abs(polyArea(block))) * .17, a = r() * 3.14, ca = Math.cos(a) * s, sa = Math.sin(a) * s; const at = (u, v) => [m[0] + u * ca - v * sa, m[1] + u * sa + v * ca];
      const cr = [at(-.45, -1), at(.45, -1), at(.45, -.4), at(1, -.4), at(1, .4), at(.45, .4), at(.45, 1.7), at(-.45, 1.7), at(-.45, .4), at(-1, .4), at(-1, -.4), at(-.45, -.4)];
      if (solid(cr)) { C.temple = { p: cr, m }; const rows = []; for (let k = 0; k < block.length; k++) rows.push(k); for (const k of rows) ringRow(block, k, r, C, solid, 1); continue; } }
    split(block, dense * (i < nIn * .35 ? 1.12 : r.range(.85, 1.15)), village ? .62 : poi.kind === 'town' ? .12 : .05);
  }
  // fields and outlying cottages
  const bio = T.biome[cellAt(poi.x, poi.y)], farmable = ![B.SNOW, B.DESERT, B.SWAMP, B.SPECIAL].includes(bio) && T.relief[cellAt(poi.x, poi.y)] < 2;
  for (let i = nIn; i < Math.min(nAll, Math.round(nIn * 1.9) + 4); i++) {
    let poly = wards[i].map(v => V[v]); for (let k = 0; k < 14 && poly.length > 2; k++) { const a = k / 14 * 6.2832, c = Math.cos(a), q = Math.sin(a); poly = clipHalf(poly, c * R * 1.62, q * R * 1.62, -c, -q); } if (poly.length < 3 || Math.abs(polyArea(poly)) < R * R * .03) continue;
    const b = inset(poly, R * .03); if (!b) continue;
    if (farmable && r.chance(.75)) {
      const cut = (p, n) => { if (n === 0) { const q = inset(p, .006); if (q && solid(q) && !C.approach.some(s => s.pts.some((v, k) => k && segHits(q, s.pts[k - 1], v)))) C.farms.push({ p: q, a: r() * 3.14, t: r.int(0, 3) }); return; }
        let bi = 0, bl = 0; p.forEach((v, k) => { const w = p[(k + 1) % p.length], l = dist(v[0], v[1], w[0], w[1]); if (l > bl) { bl = l; bi = k; } }); if (!bl) return;
        const A = p[bi], Z = p[(bi + 1) % p.length], nx = (Z[0] - A[0]) / bl, ny = (Z[1] - A[1]) / bl, x = (A[0] + Z[0]) / 2, y = (A[1] + Z[1]) / 2; cut(clipHalf(p, x, y, nx, ny), n - 1); cut(clipHalf(p, x, y, -nx, -ny), n - 1); };
      cut(b, village ? 1 : 2);
    }
    for (let k = 0; k < (village ? 1 : 3); k++) { const m = polyMid(b), a = r() * 3.14, s = .012 * r.range(.8, 1.3), x = m[0] + r.range(-.12, .12) * R, y = m[1] + r.range(-.12, .12) * R, q = [[-1, -.65], [1, -.65], [1, .65], [-1, .65]].map(c => [x + (c[0] * Math.cos(a) - c[1] * Math.sin(a)) * s, y + (c[0] * Math.sin(a) + c[1] * Math.cos(a)) * s]); if (solid(q) && r.chance(.6)) C.buildings.push({ p: q, m: [x, y], far: 1 }); }
  }
  // wall, left open where it would stand in water
  if (walled) for (let k = 0; k < loop.length; k++) {
    const a = V[loop[k]], b = V[loop[(k + 1) % loop.length]], n = Math.max(1, Math.round(dist(a[0], a[1], b[0], b[1]) / .04));
    for (let q = 0; q < n; q++) { const x0 = lerp(a[0], b[0], q / n), y0 = lerp(a[1], b[1], q / n), x1 = lerp(a[0], b[0], (q + 1) / n), y1 = lerp(a[1], b[1], (q + 1) / n); if (!wet(x0, y0) && !wet(x1, y1) && river((x0 + x1) / 2, (y0 + y1) / 2) > .012) C.wall.push([x0, y0, x1, y1]); }
  }
  C.towers = walled ? C.outline.filter((p, i) => !gateV.has(loop[i]) && !wet(p[0], p[1]) && river(p[0], p[1]) > .02) : [];
  // docks
  if (poi.port) {
    let last = -9;
    for (let k = 0; k < 90; k++) {
      const a = k / 90 * 6.283, cx = Math.cos(a), sy = Math.sin(a); let d = .08; while (d < R * 1.15 && !wet(cx * d, sy * d)) d += .01;
      if (d >= R * 1.15 || !wet(cx * (d + .1), sy * (d + .1)) || (k - last) * d * .07 < .07) continue;
      last = k; const l = r.range(.05, .09); C.piers.push({ x: cx * (d - .012), y: sy * (d - .012), x2: cx * (d + l), y2: sy * (d + l), ship: r.chance(.55) ? r.pick([-1, 1]) : 0 });
    }
  }
  // shops take the buildings nearest the main streets
  const all = townShops(world.doc, poi), shops = all.filter(s => !s.spot), score = b => { let d = 1e9; for (const l of C.mains) for (let k = 1; k < l.length; k++) d = Math.min(d, segDist(b.m[0], b.m[1], l[k - 1][0], l[k - 1][1], l[k][0], l[k][1])); return d + dist(0, 0, b.m[0], b.m[1]) * .05; };
  const front = C.buildings.filter(b => !b.far).map(b => ({ b, s: score(b) })).sort((a, b) => a.s - b.s).slice(0, Math.max(60, shops.length * 5)).map(x => x.b);
  r.shuffle(front); const gapMin = R * .09, taken = [];
  for (const s of shops) {
    let k = front.findIndex(b => !b.shop && taken.every(t => dist(t.m[0], t.m[1], b.m[0], b.m[1]) > gapMin)); if (k < 0) k = front.findIndex(b => !b.shop);
    if (k < 0) { s.at = [r.range(-.4, .4) * R, r.range(-.4, .4) * R]; continue; }
    front[k].shop = s; taken.push(front[k]); s.at = front[k].m;
  }
  // shops the storyteller put in a particular building, last so that nobody else has to move
  for (const s of all) if (s.spot) { let b = null, bd = 1e9; for (const q of C.buildings) if (!q.shop) { const d = dist(q.m[0], q.m[1], s.spot[0], s.spot[1]); if (d < bd) { bd = d; b = q; } } if (b) { b.shop = s; s.at = b.m; } else s.at = s.spot; }
  C.shops = all;
  for (const b of C.buildings) { b.t = r(); if (!b.shop && b.t < .035 && !village) b.deco = 1; }
  return C;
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
