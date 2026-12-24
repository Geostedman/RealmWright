// ---------- right-click tools: travel, notes, residents, additions to encounter rooms ----------

// ----- how far is it? -----
// Miles in a day of travel. Roads follow the lines on the map; the rest is cross country.
const PACE = { road: 24, wild: 16, sea: 48 };
// Elevation in feet, from the same whole-map field the contour lines are drawn from. One elevation unit is 5,000 ft.
// Sea and lakes are 0 ft.
const ELEV_FT = 5000, FT_PER_MI = 5280;
const elevHere = (T, x, y, bare) => sampleGrid(T.shore, x, y) < .002 ? 0 : elevAt(T, x, y, bare);   // bare: without the hills of open country
const feetText = f => `${(Math.round(f / 10) * 10).toLocaleString('en-US')} ft`;

// Slope-aware travel-time multiplier (relative to flat = 1.0).
// g is signed rise/run (e.g. 0.10 = 10% uphill, -0.05 = 5% downhill).
function gradeFactor(g, isRoad) {
  if (g >= 0) return isRoad
    ? Math.exp(3.0 * g) + 18 * Math.max(0, g - .08) ** 2
    : Math.exp(4.2 * g) + 55 * Math.max(0, g - .07) ** 2;
  const ag = -g;
  return isRoad
    ? (ag <= .05 ? 1 - .8 * ag : .96 + 1.8 * (ag - .05) + 14 * Math.max(0, ag - .09) ** 2)
    : (ag <= .05 ? 1 - 1.0 * ag : .95 + 3.0 * (ag - .05) + 40 * Math.max(0, ag - .08) ** 2);
}
const wildRelief = (T, x, y) => [1, 1.15, 1.35][T.relief[cellAt(x, y)]] || 1;

function segTravelDays(T, a, b, isRoad) {
  const d = dist(a[0], a[1], b[0], b[1]);
  if (d < 1e-6) return { days: 0, ride: 0 };
  const n = clamp(Math.ceil(d / 1.5), 1, 160), ds = d / n, base = ds / PACE[isRoad ? 'road' : 'wild'];
  let e0 = elevHere(T, a[0], a[1]), days = 0, ride = 0;
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), e1 = elevHere(T, x, y);
    const g = (e1 - e0) * ELEV_FT / (ds * FT_PER_MI);
    const rel = isRoad ? 1 : wildRelief(T, lerp(a[0], b[0], (i - .5) / n), lerp(a[1], b[1], (i - .5) / n));
    const dt = base * gradeFactor(g, isRoad) * rel;
    days += dt;
    // Horses can't gallop up/down sheer cliffs; steep grades (>13%) reduce riding advantage
    const rideMul = Math.abs(g) > .13 ? 1.08 : Math.abs(g) > .085 ? 1.25 : 1.5;
    ride += dt / rideMul;
    e0 = e1;
  }
  return { days, ride };
}

function polyTravelDays(T, pts, kind) {
  let mi = 0, days = 0, ride = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    mi += d;
    if (kind === 'sea') { const t = d / PACE.sea; days += t; ride += t; }
    else { const s = segTravelDays(T, pts[i - 1], pts[i], kind === 'road'); days += s.days; ride += s.ride; }
  }
  return { mi, days, ride };
}

// days on foot across a segment (elevation + grade + relief aware)
function wildDays(T, a, b) { return segTravelDays(T, a, b, false).days; }

const routeNets = new WeakMap();
function routeNet(world) {
  let N = routeNets.get(world.roads); if (N) return N;
  const T = world.T, ids = new Map(), at = [], adj = [];
  const node = p => { const k = Math.round(p[0] * 20) + ',' + Math.round(p[1] * 20); let i = ids.get(k); if (i == null) { ids.set(k, i = at.length); at.push([p[0], p[1]]); adj.push([]); } return i; };
  world.doc.roads.forEach((rd, n) => {
    const R = world.roads[n], isSea = rd.k === 'sea', ix = []; for (let q = 0; q < R.src.length; q++) while (ix.length <= R.src[q] + 1e-6) ix.push(q);   // where each laid point falls on the drawn line
    for (let k = 1; k < rd.pts.length; k++) {
      const a = node(rd.pts[k - 1]), b = node(rd.pts[k]), i = ix[k - 1], j = ix[k], mi = R.d[j] - R.d[i];
      const e = { R, i, j, mi, k: isSea ? 'sea' : 'road' };
      let dFwd = mi / PACE.sea, dRev = dFwd;
      if (!isSea) {
        dFwd = 0; dRev = 0;
        let ePrev = elevHere(T, R.x[i], R.y[i]);
        for (let m = i + 1; m <= j; m++) {
          const ds = Math.max(1e-4, dist(R.x[m - 1], R.y[m - 1], R.x[m], R.y[m]));
          const eCur = elevHere(T, R.x[m], R.y[m]);
          const g = (eCur - ePrev) * ELEV_FT / (ds * FT_PER_MI);
          dFwd += (ds / PACE.road) * gradeFactor(g, true);
          dRev += (ds / PACE.road) * gradeFactor(-g, true);
          ePrev = eCur;
        }
      }
      adj[a].push({ to: b, e, days: dFwd, rev: false });
      adj[b].push({ to: a, e, days: dRev, rev: true });
    }
  });
  routeNets.set(world.roads, N = { at, adj }); return N;
}

function crossesWater(T, a, b) {
  const n = clamp(Math.ceil(dist(a[0], a[1], b[0], b[1]) / 1.5), 2, 400);
  for (let k = 1; k < n; k++) if (shoreAt(T, lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), .05) < 0) return true;
  return false;
}

// 2D segment intersection test (proper or touching)
function segsCross(ax, ay, bx, by, cx, cy, dx, dy) {
  if (Math.max(ax, bx) < Math.min(cx, dx) || Math.max(cx, dx) < Math.min(ax, bx) ||
      Math.max(ay, by) < Math.min(cy, dy) || Math.max(cy, dy) < Math.min(ay, by)) return false;
  const o1 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const o2 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
  if ((o1 > 0 && o2 > 0) || (o1 < 0 && o2 < 0)) return false;
  const o3 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
  const o4 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
  if ((o3 > 0 && o4 > 0) || (o3 < 0 && o4 < 0)) return false;
  return true;
}

// Fast check whether a segment crosses any river using riverBucketsOf(T)
function segmentCrossesRiver(T, ax, ay, bx, by) {
  if (!T.rivers || !T.rivers.length) return false;
  const { bw, map: rmap } = riverBucketsOf(T);
  const x0 = Math.floor(Math.min(ax, bx) / RIV_BS), x1 = Math.floor(Math.max(ax, bx) / RIV_BS);
  const y0 = Math.floor(Math.min(ay, by) / RIV_BS), y1 = Math.floor(Math.max(ay, by) / RIV_BS);
  for (let by0 = y0; by0 <= y1; by0++) for (let bx0 = x0; bx0 <= x1; bx0++) {
    const b = rmap.get(by0 * bw + bx0); if (!b) continue;
    for (let j = 0; j < b.length; j += 2) {
      const R = T.rivers[b[j]], k = b[j + 1];
      if (segsCross(ax, ay, bx, by, R.x[k - 1], R.y[k - 1], R.x[k], R.y[k])) return true;
    }
  }
  return false;
}

// Count distinct unbridged river crossings along off-road ('wild') segments only.
function countWildRiverCrossings(T, segs) {
  if (!T.rivers || !T.rivers.length) return 0;
  const { bw, map: rmap } = riverBucketsOf(T), hits = [];
  for (const s of segs) {
    if (s.k !== 'wild') continue;
    const pts = s.pts;
    for (let i = 1; i < pts.length; i++) {
      const ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1];
      const x0 = Math.floor(Math.min(ax, bx) / RIV_BS), x1 = Math.floor(Math.max(ax, bx) / RIV_BS);
      const y0 = Math.floor(Math.min(ay, by) / RIV_BS), y1 = Math.floor(Math.max(ay, by) / RIV_BS);
      for (let by0 = y0; by0 <= y1; by0++) for (let bx0 = x0; bx0 <= x1; bx0++) {
        const b = rmap.get(by0 * bw + bx0); if (!b) continue;
        for (let j = 0; j < b.length; j += 2) {
          const ri = b[j], k = b[j + 1], R = T.rivers[ri];
          if (!segsCross(ax, ay, bx, by, R.x[k - 1], R.y[k - 1], R.x[k], R.y[k])) continue;
          const mx = (ax + bx) * .5, my = (ay + by) * .5;
          if (!hits.some(h => h.ri === ri && dist(h.x, h.y, mx, my) < 3.5)) hits.push({ ri, x: mx, y: my });
        }
      }
    }
  }
  return hits.length;
}

// Fast adaptive-resolution A* terrain router over elevAt(T, x, y) + water/river avoidance.
function findWildPath(T, a, b, opts = {}) {
  const D = dist(a[0], a[1], b[0], b[1]);
  if (D < .4) return crossesWater(T, a, b) ? null : [a, b];
  const slopeBias = opts.slopeBias ?? 1, elevBias = opts.elevBias ?? 0, riverPenalty = opts.riverPenalty ?? 0;

  // Rotated corridor grid aligned with a -> b
  const ux = (b[0] - a[0]) / D, uy = (b[1] - a[1]) / D, vx = -uy, vy = ux;
  let step = clamp(D / 56, .35, 3.5);
  const padBack = clamp(D * .25, step * 4, 48), padSide = clamp(D * .52, step * 9, 112);
  let nx = Math.ceil((D + 2 * padBack) / step) + 1;
  let ny = Math.ceil((2 * padSide) / step) + 1;
  if (nx * ny > 3600) {
    step *= Math.sqrt((nx * ny) / 3600);
    nx = Math.ceil((D + 2 * padBack) / step) + 1;
    ny = Math.ceil((2 * padSide) / step) + 1;
  }
  const ox = a[0] - ux * padBack - vx * padSide, oy = a[1] - uy * padBack - vy * padSide;
  const si = clamp(Math.round(padBack / step), 0, nx - 1), sj = clamp(Math.round(padSide / step), 0, ny - 1);
  const gi = clamp(Math.round((padBack + D) / step), 0, nx - 1), gj = sj;
  const startId = sj * nx + si, goalId = gj * nx + gi, N = nx * ny;
  if (startId === goalId) return crossesWater(T, a, b) ? null : [a, b];

  const coord = id => {
    if (id === startId) return [a[0], a[1]];
    if (id === goalId) return [b[0], b[1]];
    const i = id % nx, j = (id / nx) | 0;
    return [ox + i * step * ux + j * step * vx, oy + i * step * uy + j * step * vy];
  };

  // Lazy elevation & passability cache (-2 = uncomputed, -1 = impassable water/oob)
  const eCache = new Float32Array(N).fill(-2), rCache = new Float32Array(N);
  const evalNode = id => {
    let e = eCache[id];
    if (e > -1.5) return e;
    const [x, y] = coord(id);
    if (x < 0 || y < 0 || x > WW || y > WH) return eCache[id] = -1;
    if (id !== startId && id !== goalId && shoreAt(T, x, y, .08) < 0) return eCache[id] = -1;
    e = elevHere(T, x, y);
    eCache[id] = e;
    rCache[id] = wildRelief(T, x, y);
    return e;
  };
  evalNode(startId); evalNode(goalId);

  const gScore = new Float64Array(N).fill(Infinity);
  const parent = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const heap = new Heap(Math.min(N * 4, 8192));
  gScore[startId] = 0;
  heap.push(D / PACE.wild * .92, startId);

  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const maxPop = Math.min(N, 3200);
  let popped = 0, found = false;

  while (heap.n && popped < maxPop) {
    const id = heap.pop();
    if (closed[id]) continue;
    closed[id] = 1; popped++;
    if (id === goalId) { found = true; break; }
    const ci = id % nx, cj = (id / nx) | 0;
    const [x0, y0] = coord(id), e0 = eCache[id], baseG = gScore[id];

    for (let d = 0; d < 8; d++) {
      const ni = ci + dirs[d][0], nj = cj + dirs[d][1];
      if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
      const nid = nj * nx + ni;
      if (closed[nid]) continue;
      const e1 = evalNode(nid);
      if (e1 < 0) continue;
      const [x1, y1] = coord(nid);
      const ds = dist(x0, y0, x1, y1);
      if (ds > 2.0 && shoreAt(T, (x0 + x1) * .5, (y0 + y1) * .5, .08) < 0) continue;
      const gr = (e1 - e0) * ELEV_FT / (ds * FT_PER_MI), ag = Math.abs(gr);
      const rel = (rCache[id] + rCache[nid]) * .5;
      let c = (ds / PACE.wild) * gradeFactor(gr, false) * rel;
      if (slopeBias > 0 && ag > .055) {
        c += slopeBias * (ds / PACE.wild) * (160 * (ag - .055) ** 2 + (ag > .10 ? 450 * (ag - .10) ** 2 : 0));
      }
      if (elevBias > 0) {
        const em = (e0 + e1) * .5;
        if (em > .6) c += elevBias * (ds / PACE.wild) * (em - .6) * .45;
      }
      if (riverPenalty > 0 && segmentCrossesRiver(T, x0, y0, x1, y1)) c += riverPenalty;
      const ng = baseG + c;
      if (ng < gScore[nid]) {
        gScore[nid] = ng;
        parent[nid] = id;
        const h = dist(x1, y1, b[0], b[1]) / PACE.wild * .92;
        heap.push(ng + h, nid);
      }
    }
  }

  if (!found) return crossesWater(T, a, b) ? null : [a, b];

  const raw = [];
  for (let cur = goalId; cur >= 0; cur = parent[cur]) raw.push(coord(cur));
  raw.reverse();
  raw[0] = [a[0], a[1]]; raw[raw.length - 1] = [b[0], b[1]];
  return smoothWildPath(T, raw, step, slopeBias, elevBias, riverPenalty);
}

// Cost-aware shortcutting + gentle corner rounding so routes look natural without cutting across cliffs or water
function smoothWildPath(T, pts, step, slopeBias, elevBias, riverPenalty) {
  if (pts.length <= 2) return pts;
  const edgeCost = (p, q) => {
    const d = dist(p[0], p[1], q[0], q[1]);
    if (d < 1e-5) return 0;
    const n = clamp(Math.ceil(d / Math.min(step, 1.2)), 1, 24), ds = d / n;
    let e0 = elevHere(T, p[0], p[1]), tot = 0;
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = lerp(p[0], q[0], t), y = lerp(p[1], q[1], t);
      if (i < n && shoreAt(T, x, y, .08) < 0) return Infinity;
      const e1 = elevHere(T, x, y), gr = (e1 - e0) * ELEV_FT / (ds * FT_PER_MI), ag = Math.abs(gr);
      tot += (ds / PACE.wild) * gradeFactor(gr, false) * wildRelief(T, lerp(p[0], q[0], (i - .5) / n), lerp(p[1], q[1], (i - .5) / n));
      if (slopeBias > 0 && ag > .055) tot += slopeBias * (ds / PACE.wild) * (160 * (ag - .055) ** 2 + (ag > .10 ? 450 * (ag - .10) ** 2 : 0));
      if (elevBias > 0) { const em = (e0 + e1) * .5; if (em > .6) tot += elevBias * (ds / PACE.wild) * (em - .6) * .45; }
      e0 = e1;
    }
    if (riverPenalty > 0 && segmentCrossesRiver(T, p[0], p[1], q[0], q[1])) tot += riverPenalty;
    return tot;
  };

  // Precompute prefix costs along raw path
  const segC = new Float64Array(pts.length - 1);
  for (let i = 0; i < segC.length; i++) segC[i] = edgeCost(pts[i], pts[i + 1]);

  // 1. Cost-aware string-pulling (window up to 8 hops)
  const pulled = [pts[0]];
  let i = 0;
  while (i < pts.length - 1) {
    let bestJ = i + 1;
    const lim = Math.min(pts.length - 1, i + (slopeBias >= 3 ? 5 : 8));
    let runC = segC[i];
    for (let j = i + 2; j <= lim; j++) {
      runC += segC[j - 1];
      const sc = edgeCost(pts[i], pts[j]);
      if (sc <= runC * 1.03) bestJ = j;
    }
    pulled.push(pts[bestJ]);
    i = bestJ;
  }

  // 2. One light Laplacian rounding pass (accept only dry, non-degrading nudges)
  const out = pulled.map(p => [p[0], p[1]]);
  for (let k = 1; k < out.length - 1; k++) {
    const prev = out[k - 1], cur = out[k], next = out[k + 1];
    const cand = [prev[0] * .22 + cur[0] * .56 + next[0] * .22, prev[1] * .22 + cur[1] * .56 + next[1] * .22];
    if (shoreAt(T, cand[0], cand[1], .08) < 0) continue;
    const oldC = edgeCost(prev, cur) + edgeCost(cur, next);
    const newC = edgeCost(prev, cand) + edgeCost(cand, next);
    if (newC <= oldC * 1.02) out[k] = cand;
  }
  return out;
}

// Road + sea Dijkstra route with elevation-adjusted edge days and slope-aware off-road connectors
function findRoadCandidate(world, a, b) {
  const T = world.T, straight = dist(a[0], a[1], b[0], b[1]);
  const { at, adj } = routeNet(world), n = at.length;
  if (!n || straight < 1.5) return null;
  const near = p => {
    const l = at.map((q, i) => [dist(p[0], p[1], q[0], q[1]), i]).sort((x, y) => x[0] - y[0]).slice(0, 10);
    return l.filter(q => q[0] < 120 && (q[0] < 1 || !crossesWater(T, p, at[q[1]])));
  };
  const nearA = near(a), nearB = near(b);
  if (!nearA.length || !nearB.length) return null;
  const cost = new Float64Array(n).fill(Infinity), from = new Array(n), off = new Map(nearB.map(q => [q[1], q[0]]));
  const heap = new Heap(Math.max(4096, n * 12)), done = new Uint8Array(n);
  for (const [d, i] of nearA) { cost[i] = wildDays(T, a, at[i]); from[i] = { hop: d }; heap.push(cost[i], i); }
  let end = -1, best = Infinity;
  while (heap.n) {
    const i = heap.pop(); if (done[i]) continue; done[i] = 1; if (cost[i] >= best) break;
    if (off.has(i)) { const c = cost[i] + wildDays(T, at[i], b); if (c < best) { best = c; end = i; } }
    for (const { to, e, days, rev } of adj[i]) {
      const c = cost[i] + days;
      if (c < cost[to]) { cost[to] = c; from[to] = { prev: i, e, rev }; heap.push(c, to); }
    }
  }
  if (end < 0) return null;

  // Reconstruct ordered segments from a -> b
  const revSegs = [];
  let startNode = end, usedNet = false;
  for (let i = end; ;) {
    const f = from[i];
    if (!f.e) { startNode = i; break; }
    usedNet = true;
    const pts = [];
    if (f.rev) for (let k = f.e.j; k >= f.e.i; k--) pts.push([f.e.R.x[k], f.e.R.y[k]]);
    else for (let k = f.e.i; k <= f.e.j; k++) pts.push([f.e.R.x[k], f.e.R.y[k]]);
    revSegs.push({ k: f.e.k, pts });
    i = f.prev;
  }
  if (!usedNet) return null;
  revSegs.reverse();

  const segs = [];
  const dA = dist(a[0], a[1], at[startNode][0], at[startNode][1]);
  if (dA > .05) {
    const connA = dA > 1.8 ? (findWildPath(T, a, at[startNode], { slopeBias: 2.0, elevBias: .25, riverPenalty: .3 }) || [a, at[startNode]]) : [a, at[startNode]];
    segs.push({ k: 'wild', pts: connA });
  }
  for (const s of revSegs) segs.push(s);
  const dB = dist(at[end][0], at[end][1], b[0], b[1]);
  if (dB > .05) {
    const connB = dB > 1.8 ? (findWildPath(T, at[end], b, { slopeBias: 2.0, elevBias: .25, riverPenalty: .3 }) || [at[end], b]) : [at[end], b];
    segs.push({ k: 'wild', pts: connB });
  }
  return { id: 'road', segs };
}

// Compute elevation profile + sustained grade along ordered segments
function elevChange(T, lines, a, b) {
  const L = orderLines(lines, a, b);
  let len = 0;
  for (const l of L) for (let i = 1; i < l.length; i++) len += dist(l[i - 1][0], l[i - 1][1], l[i][0], l[i][1]);
  const ds = Math.max(.1, len / 3000), sm = [];
  for (const l of L) for (let i = 1; i < l.length; i++) {
    const p = l[i - 1], q = l[i], n = Math.max(1, Math.ceil(dist(p[0], p[1], q[0], q[1]) / ds));
    for (let k = sm.length ? 1 : 0; k <= n; k++) sm.push(elevHere(T, lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)));
  }
  if (!sm.length) sm.push(elevHere(T, a[0], a[1]));
  // smooth over ~0.3 mile so light roughness in the contour field is not counted as climbing
  const w = Math.max(1, Math.round(.15 / ds));
  const prof = sm.map((_, i) => { let t = 0, c = 0; for (let k = Math.max(0, i - w); k <= Math.min(sm.length - 1, i + w); k++) { t += sm[k]; c++; } return t / c; });
  prof[0] = sm[0]; prof[prof.length - 1] = sm[sm.length - 1];
  let up = 0, down = 0, hi = prof[0], lo = prof[0], maxGrade = 0, sustainedGrade = 0;
  const gw = Math.max(1, Math.round(.5 / ds));
  for (let i = 1; i < prof.length; i++) {
    const d = prof[i] - prof[i - 1];
    if (d > 0) up += d; else down -= d;
    if (prof[i] > hi) hi = prof[i];
    if (prof[i] < lo) lo = prof[i];
    const g = Math.abs(d) * ELEV_FT / (ds * FT_PER_MI);
    if (g > maxGrade) maxGrade = g;
    if (i >= gw) {
      const sg = Math.abs(prof[i] - prof[i - gw]) * ELEV_FT / (gw * ds * FT_PER_MI);
      if (sg > sustainedGrade) sustainedGrade = sg;
    }
  }
  if (prof.length > 1 && prof.length <= gw) {
    sustainedGrade = Math.abs(prof[prof.length - 1] - prof[0]) * ELEV_FT / (Math.max(.05, len) * FT_PER_MI);
  }
  return { start: prof[0] * ELEV_FT, end: prof[prof.length - 1] * ELEV_FT, up: up * ELEV_FT, down: down * ELEV_FT, hi: hi * ELEV_FT, lo: lo * ELEV_FT, maxGrade, sustainedGrade };
}

function analyzeRoute(T, cand, a, b, straight) {
  let road = 0, wild = 0, sea = 0, days = 0, ride = 0;
  const lines = [];
  for (const s of cand.segs) {
    if (!s.pts || s.pts.length < 2) continue;
    const t = polyTravelDays(T, s.pts, s.k);
    if (s.k === 'road') road += t.mi;
    else if (s.k === 'sea') sea += t.mi;
    else wild += t.mi;
    days += t.days; ride += t.ride;
    lines.push(s.pts);
  }
  const miles = road + wild + sea;
  const elev = elevChange(T, lines, a, b);
  const riverCrossings = countWildRiverCrossings(T, cand.segs);
  const front = crossesFront(lines);

  // Condition & hazard callouts
  const tags = [];
  const climbLevel = elev.sustainedGrade >= .115 ? 2 : elev.sustainedGrade >= .070 ? 1 : 0;
  if (climbLevel === 2) tags.push({ text: 'Climbing needed', tone: 'warn' });
  else if (climbLevel === 1) tags.push({ text: 'Steep climb', tone: 'caution' });
  if (riverCrossings === 1) tags.push({ text: '1 river crossing', tone: 'caution' });
  else if (riverCrossings > 1) tags.push({ text: `${riverCrossings} river crossings`, tone: 'caution' });
  if (elev.hi >= 7500 && (elev.hi - Math.min(elev.start, elev.end)) >= 1500) tags.push({ text: 'High pass', tone: 'info' });
  if (sea >= .1) tags.push({ text: 'Sea crossing', tone: 'info' });
  if (front) tags.push({ text: "No man's land", tone: 'warn' });

  let label = 'Direct overland';
  if (cand.id === 'road') label = sea >= .1 ? (road >= .1 ? 'By road & ship' : 'By ship') : 'Via roads';
  else if (cand.id === 'gentle') label = 'Easiest grade';

  return { id: cand.id, label, straight, miles, road, wild, sea, days, ride, segs: cand.segs, lines, elev, riverCrossings, climbLevel, front, tags };
}

// Evenly sample N points along a route's polylines for geometric comparison
function sampleRoutePts(r, count = 14) {
  const flat = [];
  for (const l of r.lines) for (const p of l) if (!flat.length || dist(flat[flat.length - 1][0], flat[flat.length - 1][1], p[0], p[1]) > 1e-4) flat.push(p);
  if (flat.length <= 2) return flat;
  const acc = [0];
  for (let i = 1; i < flat.length; i++) acc.push(acc[i - 1] + dist(flat[i - 1][0], flat[i - 1][1], flat[i][0], flat[i][1]));
  const tot = acc[acc.length - 1] || 1, out = [];
  for (let k = 0; k < count; k++) {
    const target = (k / (count - 1)) * tot;
    let j = 1; while (j < acc.length - 1 && acc[j] < target) j++;
    const seg = Math.max(1e-6, acc[j] - acc[j - 1]), u = clamp((target - acc[j - 1]) / seg, 0, 1);
    out.push([lerp(flat[j - 1][0], flat[j][0], u), lerp(flat[j - 1][1], flat[j][1], u)]);
  }
  return out;
}

function routeSeparation(r1, r2) {
  const p1 = sampleRoutePts(r1), p2 = sampleRoutePts(r2);
  let mx = 0;
  for (const p of p1) { let m = Infinity; for (const q of p2) { const d = dist(p[0], p[1], q[0], q[1]); if (d < m) m = d; } if (m > mx) mx = m; }
  for (const q of p2) { let m = Infinity; for (const p of p1) { const d = dist(p[0], p[1], q[0], q[1]); if (d < m) m = d; } if (m > mx) mx = m; }
  return mx;
}

function findRoutes(world, a, b) {
  const T = world.T, straight = dist(a[0], a[1], b[0], b[1]);
  const cands = [];
  const roadCand = findRoadCandidate(world, a, b);
  if (roadCand) cands.push(analyzeRoute(T, roadCand, a, b, straight));

  const gentlePts = findWildPath(T, a, b, { slopeBias: 8.5, elevBias: 1.6, riverPenalty: .65 });
  if (gentlePts) cands.push(analyzeRoute(T, { id: 'gentle', segs: [{ k: 'wild', pts: gentlePts }] }, a, b, straight));

  const directPts = straight <= 4 && !crossesWater(T, a, b)
    ? [a, b]
    : findWildPath(T, a, b, { slopeBias: .15, elevBias: 0, riverPenalty: 0 });
  if (directPts) cands.push(analyzeRoute(T, { id: 'direct', segs: [{ k: 'wild', pts: directPts }] }, a, b, straight));

  if (!cands.length) return [];

  // Deduplicate near-identical routes (preferring road > gentle > direct when equal)
  const sepThresh = Math.max(1.2, straight * .065);
  const uniq = [];
  for (const r of cands) {
    const dupIdx = uniq.findIndex(u =>
      routeSeparation(u, r) < sepThresh &&
      u.riverCrossings === r.riverCrossings &&
      u.climbLevel === r.climbLevel &&
      Math.abs(u.days - r.days) / Math.max(1e-4, Math.min(u.days, r.days)) < .07
    );
    if (dupIdx < 0) uniq.push(r);
    else if (r.days < uniq[dupIdx].days * .98 && uniq[dupIdx].id !== 'road') uniq[dupIdx] = r;
  }

  // Prune strictly dominated routes (worse time, longer distance, more/equal climb & hazards)
  const kept = uniq.filter((r, i) => !uniq.some((o, j) => {
    if (i === j) return false;
    if (r.id === 'road' && o.id !== 'road' && r.days <= o.days * 1.35) return false;
    return o.days <= r.days * .96 &&
      o.miles <= r.miles * 1.02 &&
      o.elev.up <= r.elev.up + 120 &&
      o.climbLevel <= r.climbLevel &&
      o.riverCrossings <= r.riverCrossings &&
      (!o.front || r.front);
  }));

  kept.sort((x, y) => x.days - y.days);
  // Clean contextual labels
  const wildKept = kept.filter(r => r.id !== 'road'), roadKept = kept.find(r => r.id === 'road');
  if (wildKept.length === 1) {
    wildKept[0].label = roadKept && wildKept[0].miles < roadKept.miles * .95 ? 'Direct overland' : 'Cross country';
  } else if (wildKept.length === 2) {
    const g = wildKept.find(r => r.id === 'gentle'), d = wildKept.find(r => r.id === 'direct');
    if (g && d) { g.label = 'Easiest grade'; d.label = 'Direct overland'; }
  }
  return kept.slice(0, 3);
}

function findRoute(world, a, b) {
  const routes = findRoutes(world, a, b);
  return routes[0] || { straight: dist(a[0], a[1], b[0], b[1]), road: 0, wild: 0, sea: 0, lines: [], segs: [], days: Infinity };
}

const milesText = m => m < .2 ? `${Math.max(10, Math.round(m * 528) * 10)} feet` : m < 10 ? `${+m.toFixed(1)} mile${m.toFixed(1) === '1.0' ? '' : 's'}` : `${Math.round(m)} miles`;
// a day of travel is eight hours
function timeText(days) { const h = days * 8, many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`; return h < 1 ? many(Math.max(1, Math.round(h * 60)), 'minute') : h < 7.75 ? many(Math.round(h * 2) / 2, 'hour') : many(days < 10 ? Math.round(days * 2) / 2 : Math.round(days), 'day'); }

function orderLines(lines, a, b) {
  const L = lines.filter(l => l.length > 1);
  if (!L.length) return [[a, b]];
  // If first segment is much closer to b than a (legacy reversed order), reverse list
  const first = L[0], last = L[L.length - 1];
  const dStartFirst = Math.min(dist(a[0], a[1], first[0][0], first[0][1]), dist(a[0], a[1], first[first.length - 1][0], first[first.length - 1][1]));
  const dStartLast = Math.min(dist(a[0], a[1], last[0][0], last[0][1]), dist(a[0], a[1], last[last.length - 1][0], last[last.length - 1][1]));
  const seq = dStartLast < dStartFirst ? L.slice().reverse() : L;
  const out = []; let cur = a;
  for (const l of seq) {
    const o = dist(cur[0], cur[1], l[l.length - 1][0], l[l.length - 1][1]) < dist(cur[0], cur[1], l[0][0], l[0][1]) ? l.slice().reverse() : l;
    if (dist(cur[0], cur[1], o[0][0], o[0][1]) > .01) out.push([cur, o[0]]);
    out.push(o); cur = o[o.length - 1];
  }
  if (dist(cur[0], cur[1], b[0], b[1]) > .01) out.push([cur, b]);
  return out;
}

function elevText(e) {
  const r = f => Math.round(f / 10) * 10;
  if (r(e.up) < 20 && r(e.down) < 20) return `<b>Elevation:</b> ${r(e.hi) < 10 ? 'at sea level the whole way' : `level, about ${feetText(e.start)}`}.`;
  return `<b>Elevation:</b> ${feetText(e.start)} → ${feetText(e.end)} · Climb ${feetText(e.up)}, descent ${feetText(e.down)}${r(e.hi) > Math.max(r(e.start), r(e.end)) + 10 ? `, high ${feetText(e.hi)}` : ''}.`;
}

// Render the multi-route travel card and wire selection
let tripClickBound = false;
function bindTripMapClick() {
  if (tripClickBound || !map || !map.c) return;
  tripClickBound = true;
  let down = null;
  map.c.addEventListener('pointerdown', e => { if (!e.button) down = [e.clientX, e.clientY]; });
  map.c.addEventListener('pointerup', e => {
    if (!down || !map.trip || !map.trip.routes || map.trip.routes.length < 2 || map.mode) { down = null; return; }
    const moved = Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]);
    down = null;
    if (moved > 4) return;
    const rect = map.c.getBoundingClientRect(), px = e.clientX - rect.left, py = e.clientY - rect.top;
    let bestIdx = -1, bestD = 12;
    map.trip.routes.forEach((r, idx) => {
      if (idx === map.trip.sel) return;
      for (const l of r.lines) for (let i = 1; i < l.length; i++) {
        const p0 = map.toScreen(l[i - 1][0], l[i - 1][1]), p1 = map.toScreen(l[i][0], l[i][1]);
        const d = segDist(px, py, p0[0], p0[1], p1[0], p1[1]);
        if (d < bestD) { bestD = d; bestIdx = idx; }
      }
    });
    if (bestIdx >= 0) selectTripRoute(bestIdx);
  });
}

function selectTripRoute(idx) {
  if (!map.trip || !map.trip.routes || !map.trip.routes[idx]) return;
  map.trip.sel = idx;
  map.trip.lines = map.trip.routes[idx].lines;
  map.dirty = true;
  renderTripCard();
}

function renderTripCard() {
  const M = map.trip; if (!M) return;
  const h = $('#hint'), a = M.a, b = M.b, routes = M.routes || [];
  if (!routes.length) {
    const straight = dist(a[0], a[1], b[0], b[1]);
    h.innerHTML = `<span class="trip"><b>${esc(a[2] || 'Start')} to ${esc(b[2] || 'end')}</b><br>${milesText(straight)} in a straight line. There is no way there by land or by a known ship route.<br>${elevText(elevChange(world.T, [[a, b]], a, b))}</span>${M.go ? '<button class="btn small" data-jump>Move them anyway</button>' : ''}<button class="btn small" data-done>Done</button>`;
    h.hidden = false; $('[data-done]', h).onclick = endPick; if (M.go) $('[data-jump]', h).onclick = () => { endPick(); placeParty(b[0], b[1]); };
    return;
  }
  const sel = routes[M.sel] || routes[0];
  const bits = ['road', 'wild', 'sea'].filter(k => sel[k] >= .1).map(k => `${milesText(sel[k])} ${{ road: 'by road', wild: 'cross country', sea: 'by ship' }[k]}`);
  const optsHtml = routes.map((r, i) => {
    const tagsHtml = r.tags.length
      ? `<span class="route-tags">${r.tags.map(t => `<span class="rtag ${t.tone}">${esc(t.text)}</span>`).join('')}</span>`
      : '';
    const climbStr = Math.round(r.elev.up / 10) * 10 >= 20 ? ` · ↑ ${feetText(r.elev.up)} ↓ ${feetText(r.elev.down)}` : ' · Level';
    return `<button type="button" class="route-opt" data-ri="${i}" aria-pressed="${i === M.sel}">
      <span class="route-top"><b>${esc(r.label)}</b><span class="route-stat"><b>${timeText(r.days)}</b> · ${milesText(r.miles)}</span></span>
      <span class="route-sub">Riding: ${timeText(r.ride)}${climbStr}</span>
      ${tagsHtml}
    </button>`;
  }).join('');
  h.innerHTML = `<div class="trip-wrap">
    <div class="trip-head">
      <div><b>${esc(a[2] || 'Start')} to ${esc(b[2] || 'end')}</b> <span class="trip-straight">(${milesText(sel.straight)} straight)</span></div>
      ${M.go ? `<button type="button" class="btn small solid" data-setoff>Set out ${root.trek.pace === 'ride' ? 'riding' : 'on foot'}</button>` : ''}<button type="button" class="btn small" data-done>${M.go ? 'Cancel' : 'Done'}</button>
    </div>
    <div class="trip-routes">${optsHtml}</div>
    <div class="trip-foot">${bits.length > 1 || sel.road || sel.sea ? `<span><b>Route:</b> ${bits.join(', ')}.</span> ` : ''}${elevText(sel.elev)}</div>
  </div>`;
  h.hidden = false;
  $('[data-done]', h).onclick = endPick; if (M.go) $('[data-setoff]', h).onclick = setOff;
  $$('.route-opt', h).forEach(btn => { btn.onclick = () => selectTripRoute(+btn.dataset.ri); });
}

function measureFrom(x, y, name) {
  bindTripMapClick();
  const snap = (x, y) => { const h = map.hitAt(map.toScreen(x, y)), p = h && h.poi && !h.shop && !h.mark && !h.home && h.poi; return p ? [p.x, p.y, p.name] : [x, y, '']; }, a = name ? [x, y, name] : [x, y, ''];
  closeInfo(); pickSpot('', (x1, y1) => {
    measureLive(a, null);
    if (!okSpot(x1, y1)) return false;
    const b = snap(x1, y1), routes = findRoutes(world, a, b);
    // after the picking mode has ended, leave the route on the map until it is dismissed
    setTimeout(() => {
      map.trip = { a, b, routes, sel: 0, lines: routes.length ? routes[0].lines : [[a, b]] };
      map.dirty = true;
      renderTripCard();
    });
  });
  map.trip = { a }; map.dirty = true; measureLive(a, null);
}

// while picking the end, the hint follows the pointer with the straight-line distance and elevation change
function measureLive(a, m) {
  const h = $('#hint'), key = m ? m[0].toFixed(3) + ',' + m[1].toFixed(3) : '';
  if (h.dataset.live === key && $('span.trip', h)) return; h.dataset.live = key;
  let t = `Measuring from ${esc(a[2] || 'here')}: click where the journey ends`;
  if (m && dist(a[0], a[1], m[0], m[1]) > .002) t += `<br><span class="trip">${milesText(dist(a[0], a[1], m[0], m[1]))} in a straight line. ${elevText(elevChange(world.T, [[a, m]], a, m))}</span>`;
  h.innerHTML = `<span>${t}</span> <button class="btn small">Cancel</button>`; $('button', h).onclick = endPick;
}

function drawMeasure(v, g) {
  const M = v.trip; if (!M) return;
  if (!M.b && v.mode && M.a) measureLive(M.a, v.mouse ? v.toWorld(v.mouse[0], v.mouse[1]) : null);
  g.save(); g.lineCap = g.lineJoin = 'round';

  const strokeLines = (lines, color, width, dash, alpha = 1) => {
    g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash);
    for (const l of lines) {
      g.beginPath();
      l.forEach((q, i) => { const p = v.toScreen(q[0], q[1]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); });
      g.stroke();
    }
  };

  if (M.routes && M.routes.length) {
    // 1. Draw unselected alternate routes faintly underneath
    M.routes.forEach((r, idx) => {
      if (idx === M.sel) return;
      strokeLines(r.lines, INK.paper, 5.5, [], .65);
      strokeLines(r.lines, INK.ink, 2.2, [5, 6], .42);
    });
    // 2. Draw selected route prominently on top (solid for road, dashed for wild, dotted for sea)
    const active = M.routes[M.sel] || M.routes[0];
    strokeLines(active.lines, INK.paper, 8.5, [], 1);
    for (const s of active.segs) {
      const dash = s.k === 'road' ? [] : s.k === 'sea' ? [3, 6] : [10, 7];
      strokeLines([s.pts], INK.mark || INK.ink, 3.6, dash, 1);
    }
  } else {
    const lines = M.lines || (v.mouse ? [[M.a, v.toWorld(v.mouse[0], v.mouse[1])]] : []);
    strokeLines(lines, INK.paper, 8, [], 1);
    strokeLines(lines, INK.mark || INK.ink, 3.4, [9, 8], 1);
  }

  g.globalAlpha = 1; g.setLineDash([]);
  for (const q of [M.a, M.b]) if (q) {
    const p = v.toScreen(q[0], q[1]);
    g.beginPath(); g.arc(p[0], p[1], 6, 0, 7); g.fillStyle = INK.paper; g.fill();
    g.lineWidth = 3; g.strokeStyle = INK.ink; g.stroke();
  }
  g.restore();
}

// ----- the storyteller's own notes, pinned to the map -----
function editMemo(m, x, y) {
  dialog(`<h2>${m ? 'Edit note' : 'Add a note'}</h2><label>Note<textarea name="text" rows="4" maxlength="2000" required>${esc(m ? m.text : '')}</textarea></label><p class="note">Only you see this. Notes are left out of player copies.</p><div class="end">${m ? '<button class="btn" value="del" formnovalidate>Remove note</button>' : ''}<span class="gap"></span><button type="button" class="btn" data-cancel>Cancel</button><button class="btn solid" value="ok">${m ? 'Save' : 'Add note'}</button></div>`, (v, act) => {
    const text = v.text.trim(); if (act === 'del') return dropMemo(m); if (!text) return false;
    change(d => { d.memos = d.memos || []; if (m) d.memos.find(q => q.id === m.id).text = text; else d.memos.push({ id: 'n' + d.nextId++, x, y, text }); }, { light: true });
  });
}
function dropMemo(m) { change(d => { d.memos = d.memos.filter(q => q.id !== m.id); }, { light: true }); toast('Note removed. Undo brings it back.'); }
function drawMemos(v, g, hits) {
  if (!feat('notes')) return;
  for (const m of v.world.doc.memos || []) {
    const p = v.toScreen(m.x, m.y); if (p[0] < -150 || p[1] < -40 || p[0] > v.w + 150 || p[1] > v.h + 40) continue; const hot = v.hover === m.id, k = hot ? 24 : 20, x = p[0] - k / 2, y = p[1] - k, f = k * .34;
    g.save(); g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + k, y); g.lineTo(x + k, y + k - f); g.lineTo(x + k - f, y + k); g.lineTo(x, y + k); g.closePath(); g.strokeStyle = INK.paper; g.lineWidth = 5; g.stroke(); g.fillStyle = INK.shop || INK.paper; g.fill(); g.strokeStyle = INK.ink; g.lineWidth = 2; g.stroke();
    g.lineWidth = 1.5; g.beginPath(); for (const q of [.3, .52, .74]) { g.moveTo(x + k * .2, y + k * q); g.lineTo(x + k * (q > .7 ? .5 : .8), y + k * q); } g.moveTo(x + k, y + k - f); g.lineTo(x + k - f, y + k - f); g.lineTo(x + k - f, y + k); g.stroke(); g.restore();
    hits.push({ b: [x - 3, y - 3, x + k + 3, y + k + 3], memo: m }); if (hot || v.s > 6) { const t = m.text.split('\n')[0], s = t.length > 34 ? t.slice(0, 32).trim() + '…' : t; v.text(g, s, p[0], p[1] + 10, { size: 13, weight: 600, style: 'italic' }); }
  }
}

// ----- houses with a name, or with somebody in them -----
const JOBS = L('a midwife|a retired soldier|a laundress|a cartwright|a widowed clerk|a street musician|a rat catcher|a seamstress|a night watchman|a schoolteacher|a gravedigger|a pastry cook|a candle maker|an out-of-work actor|a ferry hand|a tax collector|a herb gatherer|a letter writer|a roofer|a gambler between wins');
const homeTitle = h => h.name || (h.who ? `${h.who.name.split(' ').pop()} house` : 'House');
function makeResident(poi) { const r = makeRng((Math.random() * 1e9) | 0), p = person(world.doc.params.theme, r, poi); return { name: p.name, folk: p.folk, job: r.pick(JOBS), trait: r.pick(COMMON_TRAITS), secret: r.pick(COMMON_SECRETS) }; }
function putHome(poi, h, spot, more) {
  let id = h && h.id; change(() => { poi.homes = poi.homes || []; if (h) Object.assign(poi.homes.find(q => q.id === id), more); else poi.homes.push({ id: id = 'h' + world.doc.nextId++, spot: [spot[0], spot[1]], ...more }); }); openTown(poi, null, true, id);
}
function nameHome(poi, h, spot) {
  const spare = h && h.who;
  dialog(`<h2>Name this building</h2><label>Name on the map<input name="name" value="${esc(h ? h.name || '' : '')}" maxlength="80" placeholder="The old mill" ${spare ? '' : 'required'}></label>${spare ? '<p class="note">Leave it empty to use the resident\'s family name.</p>' : ''}${dlgEnd('Save')}`, v => { const name = v.name.trim(); if (!name && !spare) return false; putHome(poi, h, spot, { name }); });
}
function moveIn(poi, h, spot) { const who = makeResident(poi), w = !h && !poi.ruined && siteOf(world, poi, houseRef({ m: spot })).about.who; if (w) Object.assign(who, { name: w.name, folk: w.folk, trait: w.does, job: w.work }); putHome(poi, h, spot, { who }); toast(`${who.name} lives here`); }
function dropHome(poi, h) { change(() => { poi.homes = poi.homes.filter(q => q.id !== h.id); }); openTown(poi, null, true); }
function homesHtml(homes, openId, poi) {
  return homes.length ? `<h3>Homes and other buildings</h3><div class="shops">${homes.map(h => `<details data-mark="${h.id}" ${h.id === openId ? 'open' : ''}><summary><b>${esc(homeTitle(h))}</b><span>${h.who ? 'Home' : 'Building'}</span></summary>${h.who ? `<p><b>${esc(h.who.name)}</b>, ${esc(h.who.folk)}, is ${esc(h.who.job)} who ${esc(h.who.trait)}.</p>${PLAYER || !h.who.secret ? '' : `<p class="secret"><b>Secret:</b> ${esc(h.who.secret)}</p>`}` : PLAYER ? '' : '<p>Nobody has been introduced here yet.</p>'}<div class="acts">${enterBtn(h.id)}${h.who ? chatBtn(poi, h.id) : ''}<button class="btn small" data-hgo="${h.id}">Show on map</button>${PLAYER ? '' : `<button class="btn small" data-hname="${h.id}">Rename</button><button class="btn small" data-hwho="${h.id}">${h.who ? 'Someone else' : 'Who lives here?'}</button><button class="btn small" data-hdel="${h.id}">Remove</button>`}</div></details>`).join('')}</div>` : '';
}
function homeClicks(b, poi, homes) {
  const d = b.dataset, h = homes.find(q => q.id === (d.hgo || d.hname || d.hwho || d.hdel)); if (!h) return false;
  if (d.hgo) { map.selShop = poi.id + h.id; map.flyTo(poi.x + h.at[0], poi.y + h.at[1], 1500); } if (d.hname) nameHome(poi, h); if (d.hwho) moveIn(poi, h); if (d.hdel) dropHome(poi, h); return true;
}

// ----- adding to a room on an encounter map -----
// Saved on the place as extras: { level: [{ id, room, t: 'foe' | 'trap' | 'loot', x, y, ... }] }
const DAY_EASY = [0, 25, 50, 75, 125, 250, 300, 350, 450, 550, 600, 800, 1000, 1100, 1250, 1400, 1600, 2000, 2100, 2400, 2800], DAY_DEADLY = [0, 100, 200, 400, 500, 1100, 1400, 1700, 2100, 2400, 2800, 3600, 4500, 5100, 5700, 6400, 7200, 8800, 9500, 10900, 12700];
function threatOf(foes, party) {
  let xp = 0, n = 0; for (const f of foes) { xp += XP[foeRating(f, party)] * f.c; n += f.c; } const V = clamp(party.level, 1, 20), each = xp * (n < 2 ? 1 : n < 3 ? 1.5 : n < 7 ? 2 : n < 11 ? 2.5 : n < 15 ? 3 : 4) / party.size;
  return each >= DAY_DEADLY[V] ? 'Deadly' : each >= DAY_EASY[V] * 3 ? 'Hard' : each >= DAY_EASY[V] * 1.7 ? 'Fair' : 'Easy';
}
function addExtras(D, doc, poi) {
  const list = (poi.extras || {})[D.level], party = doc.party || { level: 3, size: 4 }; if (!list) return;
  for (const q of list) {
    const o = D.rooms[q.room]; if (!o) continue; const c = G(D, q.x, q.y) ? [q.x, q.y] : o.cells[0] || [Math.floor(o.cx), Math.floor(o.cy)];
    if (q.t === 'foe') { o.foes.push({ n: q.n, t: q.tier, c: q.c, lead: q.lead ? 'boss' : 0, id: q.id }); (o.marks = o.marks || []).push(c); o.threat = threatOf(o.foes, party); }
    if (q.t === 'trap') { (o.moreTraps = o.moreTraps || []).push({ ...trapFor(q.name, 10 + hashStr(q.id) % 4 + Math.floor(party.level / 4), party.level), id: q.id }); D.items.push({ t: 'trap', gm: 1, x: c[0], y: c[1], rot: 0, v: 0, room: q.room, trapKind: trapKindOf(q.name) }); }
    if (q.t === 'loot') { (o.moreLoot = o.moreLoot || []).push({ text: q.text, id: q.id }); D.items.push({ t: 'chest', x: c[0], y: c[1], rot: 0, v: 0, room: q.room }); }
  }
}
function roomAt(D, x, y) { let i = D.rooms.findIndex(o => o.cells.some(c => c[0] === x && c[1] === y)), bd = 1e9; if (i < 0 && G(D, x, y)) D.rooms.forEach((o, k) => { const d = dist(x + .5, y + .5, o.cx, o.cy); if (d < bd) { bd = d; i = k; } }); return i; }
// change the encounter without losing the spot being looked at
function changeRoom(fn) {
  const k = dun; let poi = k.poi; if (poi.inside) poi = editSite(poi, fn); else { change(() => fn(poi), { light: true }); if (!$('#info').hidden) openPlace(poi); }
  openDungeon(poi, k.level, k.level); Object.assign(dun, { x: k.x, y: k.y, s: k.s, hot: k.hot }); dunDraw(); const li = $(`#dun li[data-r="${k.hot}"]`); if (li) { li.classList.add('on'); seeRoom(k.hot); }
}
function addToRoom(q) { const l = dun.level; changeRoom(p => { p.extras = { ...(p.extras || {}) }; p.extras[l] = [...(p.extras[l] || []), { ...q, id: 'e' + world.doc.nextId++ }]; }); }
function dropExtra(id) { const l = dun.level; changeRoom(p => { if (id.startsWith('q:')) { p.quests = p.quests.filter(q => 'q:' + q.job !== id); return; } p.extras = { ...p.extras, [l]: p.extras[l].filter(q => q.id !== id) }; }); toast('Removed. Undo brings it back.'); }
function roomMenu(x, y, sx, sy) {
  const D = dun.D, i = roomAt(D, x, y); if (i < 0) return; const o = D.rooms[i], field = D.layout === 'field', at = { room: i, x, y }; dun.hot = i; $$('#dun li[data-r]').forEach((l, k) => l.classList.toggle('on', k === i)); dunDraw();
  const fogged = dun.fog && o.cells.some(c => !dun.fog[c[1] * D.w + c[0]]);
  showMenu(sx, sy, 'Add to this room', `<b>${esc(o.name)}</b>${dun.fog ? `<button role="menuitem" data-a="fog">${svg('eye', 18)}${fogged ? 'Reveal this room' : 'Cover this room'}</button>` : ''}<button role="menuitem" data-a="foe">${svg('battlefield', 18)}Add monster</button>${feat('traps') ? `<button role="menuitem" data-a="trap">${svg('close', 18)}Add trap</button>` : ''}${feat('treasure') ? `<button role="menuitem" data-a="loot">${svg('crate', 18)}Add treasure</button>` : ''}`, b => {
    const th = THEMES[world.doc.params.theme], party = world.doc.party || { level: 3, size: 4 }, pick = l => l[Math.floor(Math.random() * l.length)];
    if (b.dataset.a === 'fog') { fogRoom(i, fogged); fogSave(); dunDraw(); return; }
    if (b.dataset.a === 'foe') {
      const mon = th.mon.slice().sort((p, q) => p.t - q.t || p.n.localeCompare(q.n)), usual = clamp(Math.ceil(party.level / 4), 1, 5), def = pick(mon.filter(m => m.t === usual));
      dialog(`<h2>Add monster</h2><label>Monster<select name="n">${mon.map(m => `<option value="${esc(m.n)}" ${m === def ? 'selected' : ''}>${esc(cap1(m.n))} (challenge ${crText(foeRating({ t: m.t }, party))})</option>`).join('')}</select></label><label>How many<input type="number" name="c" min="1" max="20" value="1" required></label><label class="check"><input type="checkbox" name="lead"> This is the boss: match its strength to the party's level</label>${dlgEnd('Add to room')}`, v => { const m = mon.find(q => q.n === v.n); addToRoom({ ...at, t: 'foe', n: m.n, tier: m.t, c: clamp(parseInt(v.c) || 1, 1, 20), lead: v.lead ? 1 : 0 }); });
    }
    if (b.dataset.a === 'trap') { const l = field ? [...FIELD_TRAPS, ...TRAPS] : [...TRAPS, ...FIELD_TRAPS], def = pick(field ? FIELD_TRAPS : TRAPS); dialog(`<h2>Add trap</h2><label>Trap<select name="n">${l.map(t => `<option ${t === def ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>${dlgEnd('Add to room')}`, v => addToRoom({ ...at, t: 'trap', name: v.n })); }
    if (b.dataset.a === 'loot') {
      const roll = () => { const g = Math.round((8 + Math.random() * 22) * (1 + party.level * 1.4)); return cap1(pick(TREASURE).replace('{g}', g).replace('{c}', th.coin)); };
      const d = dialog(`<h2>Add treasure</h2><label>Treasure<span class="row"><input name="text" value="${esc(roll())}" required maxlength="160"><button type="button" class="btn icon" data-roll aria-label="Suggest something else" title="Suggest something else">${svg('dice')}</button></span></label>${dlgEnd('Add to room')}`, v => { if (!v.text.trim()) return false; addToRoom({ ...at, t: 'loot', text: v.text.trim().replace(/\.$/, '') }); });
      $('[data-roll]', d).onclick = () => { $('[name=text]', d).value = roll(); };
    }
  });
}

// ----- the menus on a right click (or a long press) -----
function showMenu(sx, sy, label, html, pick) {
  const m = $('#menu'); m.setAttribute('aria-label', label); m.innerHTML = html; m.hidden = false; m.scrollTop = 0; m.style.left = Math.max(8, Math.min(sx, innerWidth - m.offsetWidth - 8)) + 'px'; m.style.top = Math.max(8, Math.min(sy, innerHeight - m.offsetHeight - 8)) + 'px'; $('button', m).focus({ preventScroll: true });
  m.onclick = e => { const b = e.target.closest('button'); if (!b) return; m.hidden = true; pick(b); };
  m.onkeydown = e => { const bs = $$('button', m), i = bs.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); bs[(i + d + bs.length) % bs.length].focus(); } if (e.key === 'Escape') { e.stopPropagation(); m.hidden = true; if ($('#dun').hidden) map.c.focus({ preventScroll: true }); } };
}
function mapMenu(x, y, sx, sy) {
  if (!feat('menu') || map.mode || !okSpot(x, y)) return; const th = world.doc.params.theme, item = (k, icon, text, need) => need && !feat(need) ? '' : `<button role="menuitem" data-a="${k}">${svg(icon, 18)}${text}</button>`;
  const r = map.c.getBoundingClientRect(), top = map.hitAt([sx - r.left, sy - r.top]), under = (top && !top.label ? top : map.houseAt([x, y])) || {}, p = under.poi;
  const spot = item('note', 'memo', 'Add note here', 'notes') + item('measure', 'measure', 'Measure distance from here', 'measure') + item('party', 'banner', partyHere() ? 'Send the party here' : 'Put the party here', 'party') + item('gate', 'portal', 'Open a doorway to another realm', 'worlds') + (feat('worlds') ? otherDocs() : []).map(d => `<button role="menuitem" data-realm="${d.realm || ''}">${svg('portal', 18)}See this spot in ${esc(d.title)}</button>`).join('');
  // show a menu; `acts` holds what each choice does, and notes and measuring work everywhere
  const menu = (label, title, html, acts) => showMenu(sx, sy, label, `<b>${esc(title)}</b>${html}`, b => { const a = b.dataset.a; if (b.dataset.realm != null) goRealm(b.dataset.realm, p && p.id); else if (acts[a]) acts[a](); else if (a === 'party') { const [X, Y] = p ? [p.x, p.y] : [x, y]; partyHere() ? p ? sendParty(X, Y, p.name, p.id) : sendParty(X, Y) : placeParty(X, Y); } else if (a === 'gate') addGate(x, y); else if (a === 'note') editMemo(null, x, y); else if (a === 'measure') measureFrom(x, y); else if (acts.other) acts.other(b); });
  const held = top && top.label && top.label.kind === 'nation' ? world.doc.nations.findIndex((n, k) => factionLabel(world.doc, k) === top.label) : world.realm[landCell(x, y)];
  if (under.party) return menu('The party', 'The party', item('see', 'search', 'Show details') + item('go', 'measure', 'Travel somewhere') + (root.trek.way ? item('on', 'banner', 'Travel on') : ''), { see: openParty, go: pickGoal, on: () => travel(Infinity) });
  if (under.memo) return menu('Note', 'Your note', item('edit', 'edit', 'Read or edit note') + item('del', 'trash', 'Remove note') + item('measure', 'measure', 'Measure distance from here', 'measure'), { edit: () => editMemo(under.memo), del: () => dropMemo(under.memo) });
  if (under.shop) return menu('Shop', under.shop.name, `${item('open', 'shop', 'Show details')}${item('in', 'dungeon', 'Look inside', 'maps')}${item('edit', 'edit', under.shop.guild ? 'Edit this hall' : 'Edit shop')}${under.shop.guild ? item('guild', 'person', 'About the guild', 'guilds') : ''}<hr>${spot}`, { guild: () => openGuild(under.shop.guild), in: () => enterSite(p, under.shop.id), open: () => openTown(p, under.shop.id, true), edit: () => editShop(p, under.shop) });
  if (under.mark) return menu('Building', under.mark.name, `${item('open', 'city', 'Show details')}${item('in', 'dungeon', 'Look inside', 'maps')}${item('name', 'edit', 'Rename')}${under.mark.guild ? item('guild', 'person', 'About the guild', 'guilds') : ''}<hr>${spot}`, { guild: () => openGuild(under.mark.guild), in: () => enterSite(p, under.mark.id), open: () => openTown(p, null, true, under.mark.id), name: () => renameMark(p, under.mark) });
  if (under.home) { const h = under.home; return menu('Building', homeTitle(h), `${item('open', 'village', 'Show details')}${item('in', 'dungeon', 'Look inside', 'maps')}${item('name', 'edit', h.name ? 'Rename' : 'Name this building')}${item('who', 'person', h.who ? 'Someone else lives here' : 'Who lives here?')}${item('del', 'trash', 'Make it an ordinary house')}<hr>${spot}`, { in: () => enterSite(p, h.id), open: () => openTown(p, null, true, h.id), name: () => nameHome(p, h), who: () => moveIn(p, h), del: () => dropHome(p, h) }); }
  if (p) return menu('Place', p.name, `${item('open', 'search', 'Show details')}${PLACE_KINDS[p.kind] ? item('enter', 'dungeon', 'Open encounter map', 'maps') : isTown(p.kind) ? item('visit', 'town', 'Zoom to streets') + item('convert', 'person', feat('factions') ? 'Change its people or faction' : 'Change its people') : ''}${item('secret', p.secret ? 'eye' : 'hide', p.secret ? 'Reveal to players' : 'Hide from players')}${item('edit', 'edit', 'Edit')}<hr>${spot}`, { open: () => openPoi(p, true), enter: () => { openPlace(p); openDungeon(p); }, visit: () => { openTown(p, null, true); visit(p); }, secret: () => toggleSecret(p), edit: () => editPlace(p), convert: () => convertTown(p), measure: () => measureFrom(p.x, p.y, p.name) });
  const hit = map.buildingAt([x, y]), town = hit && !hit.poi.ruined ? hit.poi : null;
  if (town) return menu('Building', 'This building', `${item('in', 'dungeon', 'Look inside', 'maps')}${item('who', 'person', 'Who lives here?')}${item('name', 'edit', 'Name this building')}${item('guild', 'person', 'Open a guild hall here', 'guilds')}${spot}<hr><b>Create shop</b><button role="menuitem" data-t="">${svg('dice', 18)}Surprise me</button>${THEMES[th].allShops.map(s => s.type).sort((a, b) => a.localeCompare(b)).map(t => `<button role="menuitem" data-t="${esc(t)}">${svg('shop', 18)}${esc(t)}</button>`).join('')}`, { in: () => enterSite(town, houseRef(hit.b)), who: () => moveIn(town, null, hit.b.m), name: () => nameHome(town, null, hit.b.m), guild: () => addHall(town, hit.b.m), other: b => createShop(town, b.dataset.t, hit.b.m) });
  const wet = riverNear(x, y), enc = k => `<button role="menuitem" data-k="${k}">${svg(k, 18)}${esc(kindLabel(th, k))}</button>`, ks = Object.keys(ROAD).filter(k => !onRiver(k));
  menu('Map', 'This spot', `${spot}${wet && feat('roadside') ? `<hr><b>At the river</b>${Object.keys(ROAD).filter(onRiver).map(enc).join('')}` : ''}${feat('roadside') ? `<hr><b>Add encounter</b>${ks.map(enc).join('')}<button role="menuitem" data-k="any">${svg('dice', 18)}Surprise me</button>` : ''}<hr>${feat('adding') ? `<button role="menuitem" data-k="place">${svg('plus', 18)}Add another kind of place</button>` : ''}${item('factions', 'war', 'Edit factions and borders', 'factions')}`, { factions: () => openFactions(held), other: b => { const k = b.dataset.k; if (k === 'place') return placeAtSpot(x, y); const pick = k === 'any' ? ks[Math.floor(Math.random() * ks.length)] : k; onRiver(pick) && wet ? addEncounter(pick, wet[0], wet[1], true) : addEncounter(pick, x, y); } });
}
// the closest point on a river to a right-click, if there is one within reach at this zoom
function riverNear(x, y) {
  const tol = clamp(30 / map.s, 2, 40); let best = null, bd = tol;
  for (const R of world.T.rivers || []) { if (R.box && (x < R.box[0] - tol || x > R.box[2] + tol || y < R.box[1] - tol || y > R.box[3] + tol)) continue; for (let k = 0; k < R.x.length; k++) { const d = dist(x, y, R.x[k], R.y[k]); if (d < bd) { bd = d; best = [R.x[k], R.y[k]]; } } }
  return best;
}
// ----- inside buildings. Changes are kept on the town, under the building they belong to -----
function editSite(site, fn) { const town = world.byId.get(site.of.id); change(() => { const all = { ...(town.insides || {}) }, mine = { ...(all[site.key] || {}) }; fn(mine); all[site.key] = mine; town.insides = all; }, { light: true }); return siteOf(world, town, site.ref); }
const canEnter = () => feat('maps') && !(PLAYER && world.doc.noDungeons);
function enterSite(poi, ref) { const s = canEnter() && siteOf(world, poi, ref); if (s) openDungeon(s); }
const enterBtn = ref => canEnter() ? `<button class="btn small solid" data-in="${ref}">${svg('dungeon', 15)}Look inside</button>` : '';
function newInside(site, done, add) {
  const was = site.plan || {}, opt = (v, label, sel) => `<option value="${v}" ${String(v) === String(sel == null ? '' : sel) ? 'selected' : ''}>${esc(label)}</option>`;
  const ruin = site.of.ruined, sel = add ? 'any' : !ruin && was.trouble === 'none' ? '' : was.trouble;
  dialog(`<h2>${add ? 'Add trouble' : 'New layout'}</h2><label>What is going on?<select name="trouble">${add ? '' : ruin ? opt('', 'Surprise me', sel) + opt('none', 'Nobody is here, all is quiet', sel) : opt('', 'An ordinary day, no fighting', sel)}<optgroup label="Trouble, with a fight">${ruin ? '' : opt('any', 'Surprise me', sel)}${troublesFor(site).map((t, i) => opt(i, t[0], sel)).join('')}</optgroup></select></label>
  <label>Floors<select name="floors">${opt('', 'Any', was.floors)}${opt(1, 'Ground floor only', was.floors)}${opt(2, 'Up to two', was.floors)}${opt(3, 'As many as it can have', was.floors)}</select></label><label>Size<select name="size">${opt('', 'Usual for this town', was.size)}${opt('small', 'Small', was.size)}${opt('large', 'Large', was.size)}</select></label>
  <label class="check"><input type="checkbox" name="same" ${add ? 'checked' : ''}> Keep the rooms as they are, where possible</label><p class="note">${add ? 'If you keep the rooms, anything you added to the map stays too.' : 'This replaces anything you added to the map. Undo brings it back.'}</p>${dlgEnd(add ? 'Add trouble' : 'Draw new layout')}`, v => {
    const plan = {}; if (v.trouble) plan.trouble = v.trouble; if (v.floors) plan.floors = +v.floors; const t = v.trouble && troublesFor(site)[v.trouble]; if (t && FLOOR_OF[t[2]]) { plan.need = t[2]; if (plan.floors === 1) plan.floors = 2; } if (v.size) plan.size = v.size; done(editSite(site, m => { if (!v.same) { m.reroll = (m.reroll || 0) + 1; delete m.fog; } m.plan = plan; if (!add || !v.same) delete m.extras; }));
  });
}

function renameMark(poi, k) {
  dialog(`<h2>Rename</h2><label>Name of the ${esc(k.label.toLowerCase())}<input name="name" value="${esc(k.name)}" maxlength="80"></label><p class="note">Leave it empty to go back to the made-up name.</p>${dlgEnd('Save')}`, v => { change(() => { const n = { ...(poi.markNames || {}) }; if (v.name.trim()) n[k.kind] = v.name.trim(); else delete n[k.kind]; poi.markNames = n; }); openTown(poi, null, true, k.id); });
}
function toggleSecret(poi) { change(() => { poi.secret = !poi.secret; const t = gateTwin(poi); if (t) t.secret = poi.secret; }); openPoi(poi, true); toast(poi.secret ? 'Hidden: player copies will leave it out' : 'Revealed to players'); }
