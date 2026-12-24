// ---------- world: settlements, realms, roads, dungeons and place names ----------
// `doc` is plain data that gets saved. `world` is doc + terrain + things derived from both.

const HW = GW / 2, HH = GH / 2, HC = CELL * 2;   // half-resolution grid for realms and naming

function newDoc(params, keep, land, era = ERA) {
  const p = { ...DEFAULT_PARAMS, ...params }, T = genTerrain(p, land), r = makeRng('people:' + p.seed + ':' + p.theme), theme = p.theme;
  const doc = { format: 'realmwright', version: 1, params: p, title: worldName(theme, makeRng('title:' + p.seed + p.theme)), pois: [], nations: [], roads: [], labels: [], party: { level: 3, size: 4 }, nextId: 1 }; if (land) doc.land = land; if (era > 1) doc.era = era; eraSet(T, doc);
  const used = new Set(), world = { doc, T };
  const given = (p.names || []).map(s => s.trim()).filter(Boolean);
  given.forEach(n => used.add(n));

  // ----- settlements -----
  const cand = [];
  for (let y = 4; y < GH - 4; y += 2) for (let x = 4; x < GW - 4; x += 2) {
    const i = y * GW + x; if (T.water[i]) continue;
    let s = [0, 0, -.9, -.45, -.1, .35, .25, -.05, .1, -.65, -.45, -1][T.biome[i]];
    if (T.relief[i] === 2) s -= .9; else if (T.relief[i] === 1) s -= .1;
    let coast = false, riv = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const j = i + dy * GW + dx; if (T.water[j] === 1) coast = true; if (!T.water[j]) riv = Math.max(riv, T.flow[j]);
    }
    if (coast) s += .45;
    s += Math.min(.55, Math.sqrt(riv) / 55) + r() * .55;
    cand.push([s, i, coast]);
  }
  cand.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const total = Math.round(lerp(8, 170, p.settlements / 100)), caps = clamp(p.kingdoms, 1, 14);
  const want = [['capital', Math.min(caps, total), 1400 / Math.sqrt(caps)], ['city', Math.round(total * .17), 190], ['town', Math.round(total * .3), 95], ['village', Math.round(total * .45), 42]];
  const towns = [];
  for (const [kind, n, gap0] of want) {
    let left = n;
    for (let gap = gap0; left > 0 && gap > 14; gap *= .7) for (const c of cand) {
      if (left <= 0) break;
      const [x, y] = cellPos(T, c[1]);
      let ok = true;
      for (const q of towns) if (dist(x, y, q.x, q.y) < (kind === 'capital' ? gap : Math.max(14, gap * (q.kind === kind ? 1 : .7)))) { ok = false; break; }
      if (!ok) continue;
      const pos = settle(T, x, y, TOWN_KINDS[kind].r, c[2]); if (!pos) continue;
      towns.push({ id: 'p' + doc.nextId++, kind, x: pos.x, y: pos.y, port: pos.port, seed: r.int(1, 2e9) });
      left--;
    }
  }
  for (const q of towns) q.name = given.length ? given.shift() : townName(theme, r, used);
  doc.pois.push(...towns);

  // ----- realms -----
  for (const q of towns) if (q.kind === 'capital') doc.nations.push({ id: doc.nations.length, name: nationName(theme, r, used), x: q.x, y: q.y });

  // ----- dungeons and other dangers -----
  const nD = Math.round(lerp(0, 190, p.dangers / 100));
  const spots = doc.pois.map(q => [q.x, q.y]);
  for (let k = 0, made = 0; made < nD && k < nD * 60; k++) {
    const x = r.range(20, WW - 20), y = r.range(20, WH - 20), i = cellAt(x, y);
    if (T.water[i] || shoreAt(T, x, y, .05) < .012 || T.riverGap(x, y) < .6) continue;
    const gap = k < nD * 30 ? 34 : 18;
    if (spots.some(s => dist(x, y, s[0], s[1]) < gap)) continue;
    const coast = nearWater(T, x, y, 3), rl = T.relief[i], b = T.biome[i];
    const kind = r.weighted([
      ['dungeon', 3], ['crypt', 2], ['ruin', 2.5], ['tower', 1.6], ['temple', b === B.JUNGLE || b === B.DESERT || b === B.SWAMP ? 4 : 1.2], ['camp', rl === 2 ? .3 : 2],
      ['cave', rl ? 4 : .8], ['mine', rl ? 4 : .1], ['lair', rl === 2 ? 4 : 1], ['stones', rl === 2 ? .2 : 1.2], ['battlefield', rl ? .1 : 1], ['wreck', coast ? 7 : 0], ['portal', b === B.SPECIAL ? 5 : .4]
    ]);
    spots.push([x, y]); made++;
    doc.pois.push({ id: 'p' + doc.nextId++, kind, x, y, seed: r.int(1, 2e9), name: placeName(theme, kind, r, used) });
  }

  // ----- roads, then names for the land itself -----
  if (keep) for (const q of keep) { q.id = 'p' + doc.nextId++; doc.pois.push(q); }
  buildRoads(world, r);
  nameLand(world, r, used);
  return finishWorld(world);
}

// Rebuild everything derivable after loading or editing a doc
function openDoc(doc, land = doc.land) { return finishWorld({ doc, T: genTerrain({ ...DEFAULT_PARAMS, ...doc.params }, land) }); }
function finishWorld(world) {
  if (!world.doc.realm) eraSet(world.T, world.doc);
  if (!world.doc.lit && !PLAYER) addLighthouses(world);
  if (!world.doc.ferried && !PLAYER) addSeaRoutes(world);
  refreshWorld(world);
  return world;
}
function refreshWorld(world) {
  const { doc, T } = world;
  world.byId = new Map(doc.pois.map(p => [p.id, p]));
  world.towns = doc.pois.filter(p => isTown(p.kind));
  world.cities = world.cities || new Map();
  world.roads = doc.roads.map(rd => roadLine(world, rd)); world.lanes = seaLanes(world);
  layTerritory(world);
}
function nationAt(world, x, y) {
  const i = clamp(Math.floor(y / HC), 0, HH - 1) * HW + clamp(Math.floor(x / HC), 0, HW - 1), n = world.realm[i];
  return n === 255 ? null : world.doc.nations[n];
}

function nearWater(T, x, y, r) {
  for (let k = 0; k < 8; k++) if (shoreAt(T, x + GRADS[k * 2] * r, y + GRADS[k * 2 + 1] * r, .2) < 0) return true;
  return false;
}
// Find good ground close to (x,y): on dry land, at the waterside when there is one
function settle(T, x, y, R, coast) {
  const dry = (a, b) => shoreAt(T, a, b, .02) > .001;
  if (coast) {
    let best = null;
    for (let k = 0; k < 16; k++) {
      const a = GRADS[(k % 8) * 2] + (k > 7 ? GRADS[((k + 4) % 8) * 2 + 1] * .41 : 0), b = GRADS[(k % 8) * 2 + 1] - (k > 7 ? GRADS[((k + 4) % 8) * 2] * .41 : 0);
      for (let d = .15; d < 14; d += .15) if (!dry(x + a * d, y + b * d)) {
        if (T.water[cellAt(x + a * d * 1.02, y + b * d * 1.02)] || shoreAt(T, x + a * (d + .6), y + b * (d + .6), .02) < 0) if (!best || d < best.d) best = { d, a, b };
        break;
      }
    }
    if (best) {
      const px = x + best.a * (best.d - R * .62), py = y + best.b * (best.d - R * .62);
      if (dry(px, py)) return { x: px, y: py, port: true };
    }
  }
  const nr = T.nearRiver(x, y, 7);
  if (nr && nr.R.w[nr.k] > .04) {
    const { R: V, k } = nr, dx = V.x[k] - V.x[k - 1], dy = V.y[k] - V.y[k - 1], l = dist(0, 0, dx, dy) || 1, off = V.w[k] / 2 + R * .22;
    const px = V.x[k] - dy / l * off, py = V.y[k] + dx / l * off;
    if (dry(px, py)) return { x: px, y: py };
  }
  return dry(x, y) ? { x, y } : null;
}

// ----- roads -----
// Roads are laid on the four-mile grid, but the coast drawn up close wiggles finer than that, and the road's
// own wobble can carry it out over a bay. Walk any wet stretch back uphill onto land, a little past the shore.
function keepDry(T, l) {
  const n = l.x.length, wet = (x, y) => shoreAt(T, x, y, .05) < .006, moved = new Uint8Array(n); let any = false;
  for (let i = 1; i < n - 1; i++) {                       // the ends sit in towns, which may be on the water
    let x = l.x[i], y = l.y[i]; if (!wet(x, y)) continue;
    for (let k = 0, go = 0; k < 40 && go < 6; k++) {
      const h = .25, gx = shoreAt(T, x + h, y, .05) - shoreAt(T, x - h, y, .05), gy = shoreAt(T, x, y + h, .05) - shoreAt(T, x, y - h, .05), m = Hypot(gx, gy) || 1;
      x += gx / m * .2; y += gy / m * .2; go += .2; if (!wet(x, y) && shoreAt(T, x, y, .05) > .02) break;
    }
    if (!wet(x, y)) { l.x[i] = x; l.y[i] = y; moved[i] = 1; any = true; }   // still wet after six miles: a real crossing, leave it
  }
  if (!any) return;
  // soften the kinks the nudges leave, without letting anything slide back into the water
  for (let pass = 0; pass < 2; pass++) for (let i = 1; i < n - 1; i++) {
    if (!moved[i - 1] && !moved[i] && !moved[i + 1]) continue;
    const x = (l.x[i - 1] + 2 * l.x[i] + l.x[i + 1]) / 4, y = (l.y[i - 1] + 2 * l.y[i] + l.y[i + 1]) / 4; if (!wet(x, y)) { l.x[i] = x; l.y[i] = y; }
  }
  for (let i = 1; i < n; i++) l.d[i] = l.d[i - 1] + dist(l.x[i], l.y[i], l.x[i - 1], l.y[i - 1]);
  l.len = l.d[n - 1]; l.box = [Math.min(...l.x), Math.min(...l.y), Math.max(...l.x), Math.max(...l.y)];
}
// The line a road is drawn along. Worked out once, then kept until the road, the land or the towns change.
function roadLine(world, rd) {
  const { T } = world, sea = rd.k === 'sea';
  const near = sea ? [] : world.towns.filter(q => rd.pts.some(p => Math.abs(p[0] - q.x) < 12 && Math.abs(p[1] - q.y) < 12));
  const key = rd.k + rd.pts.join(';') + '|' + near.map(q => [q.kind, q.x, q.y]).join(';'), C = T.roadLines || (T.roadLines = new Map());
  let l = C.get(key); if (l) return l;
  l = smoothLine(T, rd.pts, sea ? 4 : 5, sea ? 0 : 1.3); l.k = rd.k;
  if (!sea) { keepDry(T, l); l = switchbacks(T, l, near); }
  if (C.size > 600) C.clear();
  C.set(key, l); return l;
}
// Where a road would climb more steeply than carts can manage, it zigzags. Each leg crosses the slope at the
// angle that keeps to the steepest climb allowed. The result keeps the plain line too, for the map from far out.
// The land here is gentle by real measures (mountainsides rise about 5 to 10%), so the limits are set low to suit.
const CLIMB = { road: .022, trail: .028 };
function switchbacks(T, l, towns) {
  const n = l.x.length, most = CLIMB[l.k] || .1, UP = ELEV_FT / FT_PER_MI, out = { x: [], y: [], src: [] };
  const put = (x, y, s) => { out.x.push(x); out.y.push(y); out.src.push(s); };
  const pos = m => { let a = 0, b = n - 1; while (b - a > 1) { const c = (a + b) >> 1; l.d[c] <= m ? a = c : b = c; } const t = clamp((m - l.d[a]) / (l.d[b] - l.d[a] || 1), 0, 1); return [lerp(l.x[a], l.x[b], t), lerp(l.y[a], l.y[b], t), lerp(l.src[a], l.src[b], t)]; };
  const up = (x, y) => elevHere(T, x, y, eraOf(T) < 2), slope = (x, y, h) => [(up(x + h, y) - up(x - h, y)) / (2 * h) * UP, (up(x, y + h) - up(x, y - h)) / (2 * h) * UP];   // without the hills of open country, which came later: roads of old worlds stay as they were
  const clear = (x, y) => shoreAt(T, x, y, .05) > .012 && !towns.some(q => dist(x, y, q.x, q.y) < TOWN_KINDS[q.kind].r * 2 + .5);
  let k = 1, bends = 0; put(l.x[0], l.y[0], l.src[0]);
  const plainTo = m => { for (; k < n && l.d[k] <= m + 1e-9; k++) if (l.src[k] > out.src[out.src.length - 1]) put(l.x[k], l.y[k], l.src[k]); };
  for (let m = 0; m < l.len - .05;) {
    const L = Math.min(.9, l.len - m), p = pos(m), q = pos(m + L), vx = q[0] - p[0], vy = q[1] - p[1], D = Hypot(vx, vy);
    let legs = null;
    if (D > .4) {
      let gx = 0, gy = 0; for (const t of [.2, .5, .8]) { const g = slope(p[0] + vx * t, p[1] + vy * t, .3); gx += g[0] / 3; gy += g[1] / 3; }
      const G = Hypot(gx, gy), along = (gx * vx + gy * vy) / D;
      if (Math.abs(along) > most) {
        const f = along > 0 ? 1 : -1, ux = gx / G * f, uy = gy / G * f, c = clamp(most / G, .3, .42), s = Math.sqrt(1 - c * c);
        const up = vx * ux + vy * uy, side = -vx * uy + vy * ux, a = (up / c + side / s) / 2, b = (up / c - side / s) / 2;   // lengths of the two legs
        if (a > .12 && b > .12) {
          const A = [(ux * c - uy * s) * a, (uy * c + ux * s) * a], Z = [(ux * c + uy * s) * b, (uy * c - ux * s) * b];
          const h1 = [p[0] + A[0] / 2, p[1] + A[1] / 2], h2 = [h1[0] + Z[0], h1[1] + Z[1]], P = [p, h1, h2, q]; legs = [];
          // points partway along each leg keep the legs straight and round off the hairpins
          for (let i = 0; i < 3; i++) for (const t of i === 0 ? [.5, 1] : i === 1 ? [.26, .5, .74, 1] : [.5]) legs.push([lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t), lerp(p[2], q[2], (i + t) / 3)]);
          if (legs.some(w => !clear(w[0], w[1])) || P.some((w, i) => i && segmentCrossesRiver(T, P[i - 1][0], P[i - 1][1], w[0], w[1]))) legs = null;
        }
      }
    }
    if (legs) { if (p[2] > out.src[out.src.length - 1]) put(...p); for (const w of legs) put(...w); put(...q); while (k < n && l.d[k] <= m + L + 1e-9) k++; bends += 2; }
    else plainTo(m + L);
    m += L;
  }
  plainTo(l.len + 1); if (!bends) return l;
  // meet the end of the road exactly, where the next road joins on
  const e = out.x.length - 1; out.x[e] = l.x[n - 1]; out.y[e] = l.y[n - 1]; out.src[e] = l.src[n - 1];
  out.d = [0]; for (let i = 1; i <= e; i++) out.d.push(out.d[i - 1] + dist(out.x[i], out.y[i], out.x[i - 1], out.y[i - 1]));
  out.len = out.d[e]; out.box = [Math.min(...out.x), Math.min(...out.y), Math.max(...out.x), Math.max(...out.y)];
  out.k = l.k; out.plain = l; out.bends = bends; return out;
}
function buildRoads(world, r) {
  const { doc, T } = world, towns = doc.pois.filter(q => isTown(q.kind)), edges = [];
  const land = q => {
    const c = cellAt(q.x, q.y);
    for (const d of [0, 1, -1, GW, -GW, GW + 1, GW - 1, 1 - GW, -1 - GW]) if (T.land.id[c + d] >= 0) return T.land.id[c + d];
    return -1;
  };
  for (let i = 0; i < towns.length; i++) for (let j = i + 1; j < towns.length; j++) {
    const a = towns[i], b = towns[j], d = dist(a.x, a.y, b.x, b.y), same = land(a) === land(b);
    if (!same && !(a.port && b.port)) continue;
    edges.push({ a: i, b: j, d: same ? d : d * 1.6 + 60, same });
  }
  edges.sort((p, q) => p.d - q.d);
  const root = towns.map((_, i) => i), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  const links = [], deg = towns.map(() => 0);
  for (const e of edges) {
    const a = find(e.a), b = find(e.b);
    const extra = a === b && e.same && e.d < 260 && deg[e.a] < 3 && deg[e.b] < 3 && towns[e.a].kind !== 'village' && towns[e.b].kind !== 'village';
    if (a !== b || extra) { root[a] = b; links.push(e); deg[e.a]++; deg[e.b]++; }
  }
  world.roadEdges = new Set();
  // main roads first so that lesser ones join them
  const rank = e => Math.max(TOWN_KINDS[towns[e.a].kind].rank, TOWN_KINDS[towns[e.b].kind].rank);
  links.sort((p, q) => rank(p) - rank(q) || p.d - q.d);
  for (const e of links) layRoad(world, towns[e.a], towns[e.b], e.same ? (rank(e) <= 1 ? 'road' : 'trail') : 'sea');
}
// Cheapest path over the grid, reusing roads that exist. Adds only the new stretches.
let roadGrid = null;
// how high each square lies, with the hills of open country. Worlds made before those hills lay their roads without
function roadHeights(T) { const E = elevGridOf(T); if (eraOf(T) < 2) return E; if (T.roadHigh && T.roadHigh.E === E) return T.roadHigh; const H = Float32Array.from(E); for (let i = 0; i < H.length; i++) if (T.rollGrid[i] > .02) H[i] = Math.max(0, elevAt(T, (i % GW + .5) * CELL, (((i / GW) | 0) + .5) * CELL)); H.E = E; return T.roadHigh = H; }
function layRoad(world, a, b, kind) {
  const { doc, T } = world, s = cellAt(a.x, a.y), g = cellAt(b.x, b.y), sea = kind === 'sea';
  if (!world.roadEdges) {
    world.roadEdges = new Set();
    for (const rd of doc.roads) if (rd.k !== 'sea') for (let k = 1; k < rd.pts.length; k++) { const p = rd.pts[k - 1], q = rd.pts[k]; addEdge(world.roadEdges, cellAt(p[0], p[1]), cellAt(q[0], q[1])); }
  }
  if (s === g) return false;
  const ES = world.roadEdges, gx = g % GW, gy = (g / GW) | 0, E = sea ? null : roadHeights(T);
  // plain arrays for the whole grid, wiped by moving on to the next stamp. What a square costs by itself is worked out once
  const R = roadGrid || (roadGrid = { cost: new Float64Array(GW * GH), from: new Int32Array(GW * GH), seen: new Int32Array(GW * GH), shut: new Int32Array(GW * GH), n: 0 }), { cost, from, seen, shut } = R, now = ++R.n, heap = new Heap(4096), OLD = ES.at;
  const own = sea ? T.seaCost || (T.seaCost = new Float64Array(GW * GH)) : T.landCost || (T.landCost = new Float64Array(GW * GH)); cost[s] = 0; seen[s] = now;
  heap.push(0, s);
  let found = false, guard = 0;
  while (heap.n && guard++ < 260000) {
    const i = heap.pop(); if (shut[i] === now) continue; shut[i] = now;
    if (i === g) { found = true; break; }
    const x = i % GW, y = (i / GW) | 0, ci = cost[i];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = x + dx, Y = y + dy; if ((!dx && !dy) || X < 0 || Y < 0 || X >= GW || Y >= GH) continue;
      const j = Y * GW + X; if (shut[j] === now) continue;
      let c;
      if (sea) c = T.water[j] === 1 ? own[j] || (own[j] = 1.05 + .6 * T.wob(X / 14, Y / 14) * T.wob(X / 14, Y / 14) + (T.shore[j] > -.04 ? 1.5 : 0)) : (dist(x, y, s % GW, (s / GW) | 0) < 4 || dist(X, Y, gx, gy) < 4) ? 6 : 0;
      else if (T.water[j]) c = j === g ? 1 : 0;
      else {
        c = own[j] || (own[j] = (1.1 + .75 * T.wob(X / 9, Y / 9) + .35 * T.wob2(X / 3.3, Y / 3.3)) * [1, 2.2, 7][T.relief[j]] * [1, 1, 1.5, 1.2, 1.3, 1, 1.25, 1.8, 1, 1.3, 2.6, 1.7][T.biome[j]] + (T.flow[j] > 400 ? .8 : 0));
        const gr = Math.abs(E[j] - E[i]) * ELEV_FT / (CELL * FT_PER_MI * (dx && dy ? 1.4142 : 1)); c *= 1 + 9 * gr + 420 * gr * gr;   // a 5% climb costs 2.5 times as much as the flat
        if (OLD && OLD[i] && OLD[j] && ES.has(Math.min(i, j) * 4e5 + Math.max(i, j))) c *= .35;
      }
      if (!c) continue;
      const nc = ci + c * (dx && dy ? 1.4142 : 1);
      if (nc < (seen[j] === now ? cost[j] : 1e9)) { cost[j] = nc; seen[j] = now; from[j] = i; heap.push(nc + dist(X, Y, gx, gy) * (sea ? 1 : .1), j); }
    }
  }
  if (!found) return false;
  const cells = [g]; while (cells[cells.length - 1] !== s) cells.push(from[cells[cells.length - 1]]);
  cells.reverse();
  const at = new Map(); for (const q of doc.pois) if (isTown(q.kind)) at.set(cellAt(q.x, q.y), q);
  const pt = c => { const q = at.get(c); if (q) return [q.x, q.y, 1]; const p = cellPos(T, c); return [p[0], p[1], 0]; };
  if (sea) { doc.roads.push({ k: 'sea', pts: cells.filter((c, i) => i % 4 === 0 || i === cells.length - 1 || T.water[c] !== 1).map(pt) }); return true; }
  let run = [];
  const flush = () => { if (run.length > 1) doc.roads.push({ k: kind, pts: run.map(pt) }); run = []; };
  for (let k = 1; k < cells.length; k++) {
    const has = ES.has(Math.min(cells[k - 1], cells[k]) * 4e5 + Math.max(cells[k - 1], cells[k]));
    if (has) { flush(); continue; }
    if (!run.length) run.push(cells[k - 1]);
    run.push(cells[k]); addEdge(ES, cells[k - 1], cells[k]);
  }
  flush();
  return true;
}
const addEdge = (set, a, b) => { const at = set.at || (set.at = new Uint8Array(GW * GH)); at[a] = at[b] = 1; set.add(Math.min(a, b) * 4e5 + Math.max(a, b)); };

// ----- realms: each capital claims the land it can reach most easily -----
function claimLand(world) {
  const { doc, T } = world, N = HW * HH, own = new Uint8Array(N).fill(255), best = new Float32Array(N).fill(1e9), heap = new Heap(N);
  const full = i => ((i / HW) | 0) * 2 * GW + (i % HW) * 2;
  doc.nations.forEach((n, k) => { if (n.gone || n.x == null) return; const i = clamp(Math.floor(n.y / HC), 0, HH - 1) * HW + clamp(Math.floor(n.x / HC), 0, HW - 1); best[i] = 0; own[i] = k; heap.push(0, i); });
  while (heap.n) {
    const i = heap.pop(), ci = heap.topKey; if (ci > best[i] + 1e-3 || ci > 130) continue;
    const x = i % HW, y = (i / HW) | 0;
    for (let k = 0; k < 4; k++) {
      const X = x + [1, -1, 0, 0][k], Y = y + [0, 0, 1, -1][k]; if (X < 0 || Y < 0 || X >= HW || Y >= HH) continue;
      const j = Y * HW + X, f = full(j);
      const c = T.water[f] === 1 ? 2.2 : T.water[f] ? 1.5 : [1, 1.8, 4.5][T.relief[f]] + (T.flow[f] > 900 ? 2.5 : 0) + hash01(T.seed, X, Y) * .8;
      if (ci + c < best[j]) { best[j] = ci + c; own[j] = own[i]; heap.push(ci + c, j); }
    }
  }
  return own;
}
function traceBorders(world) {
  const { zones: realm, T } = world, sides = new Map(), next = new Map(), V = HW + 1;
  const wet = (x, y) => T.water[y * 2 * GW + x * 2] === 1;
  const link = (a, b, p, q) => { sides.set(Math.min(a, b) * 2e5 + Math.max(a, b), [p, q]); for (const [p, q] of [[a, b], [b, a]]) { if (!next.has(p)) next.set(p, []); next.get(p).push(q); } };
  for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const n = realm[y * HW + x];
    if (x + 1 < HW && realm[y * HW + x + 1] !== n && !wet(x, y) && !wet(x + 1, y)) link(y * V + x + 1, (y + 1) * V + x + 1, n, realm[y * HW + x + 1]);
    if (y + 1 < HH && realm[(y + 1) * HW + x] !== n && !wet(x, y) && !wet(x, y + 1)) link((y + 1) * V + x, (y + 1) * V + x + 1, n, realm[(y + 1) * HW + x]);
  }
  const used = new Set(), out = [], key = (a, b) => Math.min(a, b) * 2e5 + Math.max(a, b);
  const walk = (a, b) => {
    const pts = [a]; used.add(key(a, b));
    for (let p = a, c = b; ;) {
      pts.push(c);
      const ns = next.get(c); if (ns.length !== 2) break;
      const d = ns[0] === p ? ns[1] : ns[0]; if (used.has(key(c, d))) break;
      used.add(key(c, d)); p = c; c = d;
    }
    return pts;
  };
  const start = (only) => { for (const [a, ns] of next) if (!only || ns.length !== 2) for (const b of ns) if (!used.has(key(a, b))) out.push(walk(a, b)); };
  start(true); start(false);
  return out.filter(c => c.length > 3).map(c => {
    // average neighbours to lose the staircase, keep ends fixed so borders meet
    let p = c.map(v => [(v % V) * HC, Math.floor(v / V) * HC]);
    for (let k = 0; k < 3; k++) p = p.map((q, i) => i === 0 || i === p.length - 1 ? q : [(p[i - 1][0] + q[0] * 2 + p[i + 1][0]) / 4, (p[i - 1][1] + q[1] * 2 + p[i + 1][1]) / 4]);
    const l = smoothLine(T, p.filter((_, i) => i % 2 === 0 || i === p.length - 1), 5, 2); l.sides = sides.get(key(c[0], c[1])); return l;
  });
}

// ----- place names on the land -----
function nameLand(world, r, used) {
  const { doc, T } = world, theme = doc.params.theme;
  const f = i => ((i / HW) | 0) * 2 * GW + (i % HW) * 2;
  const add = (kind, name, x, y, size, ang) => doc.labels.push({ id: 'l' + doc.nextId++, kind, name, x, y, size, ang: ang || 0 });
  const areas = (kind, test, min, max, cap) => {
    const cs = components(HW, HH, test).list.filter(c => c.size >= min).sort((a, b) => b.size - a.size).slice(0, cap);
    for (const c of cs) { const o = orient(c.cells); add(kind, geoName(theme, kind, r, used), o.x, o.y, Math.min(max, o.len), o.ang); }
  };
  // realms
  const realm = claimLand(world);
  doc.nations.forEach((n, k) => {
    const cells = []; for (let i = 0; i < HW * HH; i++) if (realm[i] === k && T.water[f(i)] !== 1) cells.push(i);
    if (cells.length < 20) return;
    const o = orient(cells); add('nation', n.name, o.x, o.y, Math.min(620, o.len * .9), o.ang * .4);
  });
  areas('range', i => T.relief[f(i)] === 2, 70, 420, 9);
  areas('forest', i => T.biome[f(i)] === B.FOREST && T.relief[f(i)] < 2, 260, 300, 6);
  areas('taiga', i => T.biome[f(i)] === B.TAIGA && T.relief[f(i)] < 2, 300, 300, 4);
  areas('jungle', i => T.biome[f(i)] === B.JUNGLE && T.relief[f(i)] < 2, 220, 300, 4);
  areas('desert', i => T.biome[f(i)] === B.DESERT, 260, 360, 4);
  areas('swamp', i => T.biome[f(i)] === B.SWAMP, 60, 200, 4);
  areas('snow', i => T.biome[f(i)] === B.SNOW, 400, 360, 3);
  areas('savanna', i => T.biome[f(i)] === B.SAVANNA && !T.relief[f(i)], 500, 320, 3);
  areas('plain', i => T.biome[f(i)] === B.GRASS && !T.relief[f(i)], 600, 320, 5);
  areas('special', i => T.biome[f(i)] === B.SPECIAL, 70, 300, 5);
  areas('lake', i => T.water[f(i)] === 2, 10, 120, 8);
  // islands
  T.land.list.filter(c => c.size > 60 && c.size < 6000).sort((a, b) => b.size - a.size).slice(0, 10).forEach(c => {
    const o = orient(c.cells, GW, CELL); add('island', geoName(theme, 'island', r, used), o.x, o.y, Math.min(260, o.len), 0);
  });
  // seas: the points farthest from any land
  const d = new Float32Array(HW * HH);
  for (let i = 0; i < d.length; i++) { const x = i % HW, y = (i / HW) | 0; d[i] = T.water[f(i)] === 1 ? Math.min(1e3, x + 6, y + 6, HW - x + 5, HH - y + 5) : 0; }
  for (let i = 0; i < d.length; i++) { if (i % HW) d[i] = Math.min(d[i], d[i - 1] + 1); if (i >= HW) d[i] = Math.min(d[i], d[i - HW] + 1); }
  for (let i = d.length - 1; i >= 0; i--) { if (i % HW < HW - 1) d[i] = Math.min(d[i], d[i + 1] + 1); if (i < d.length - HW) d[i] = Math.min(d[i], d[i + HW] + 1); }
  const seas = [], ord = []; for (let i = 0; i < d.length; i += 3) if (d[i] > 11) ord.push(i);
  ord.sort((a, b) => d[b] - d[a] || a - b);
  for (const i of ord) {
    const x = (i % HW + .5) * HC, y = (((i / HW) | 0) + .5) * HC; if (seas.length >= 9) break;
    if (seas.some(s => Math.abs(s[0] - x) < 760 && Math.abs(s[1] - y) < 380)) continue;
    seas.push([x, y]); const big = d[i] > 22;
    add(big ? 'sea' : 'bay', geoName(theme, big ? 'sea' : 'bay', r, used), x, y, clamp(d[i] * HC * 1.9, 120, 480), 0);
  }
  T.rivers.slice(0, 14).forEach(R => {
    const k = Math.floor(R.x.length * .5), a = Math.max(0, k - 12), b = Math.min(R.x.length - 1, k + 12);
    let ang = Atan2(R.y[b] - R.y[a], R.x[b] - R.x[a]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
    add('river', geoName(theme, 'river', r, used), R.x[k], R.y[k], Math.min(130, R.len * .4), ang);
  });
}
// centre and main direction of a patch of cells, snapped to a cell inside it
function orient(cells, w = HW, c = HC) {
  let mx = 0, my = 0; for (const i of cells) { mx += i % w; my += (i / w) | 0; } mx /= cells.length; my /= cells.length;
  let xx = 0, yy = 0, xy = 0, bi = cells[0], bd = 1e9;
  for (const i of cells) { const x = i % w - mx, y = ((i / w) | 0) - my; xx += x * x; yy += y * y; xy += x * y; const d = x * x + y * y; if (d < bd) { bd = d; bi = i; } }
  xx /= cells.length; yy /= cells.length; xy /= cells.length;
  let ang = .5 * Atan2(2 * xy, xx - yy);
  const l = Math.sqrt(Math.max(0, (xx + yy) / 2 + Math.sqrt((xx - yy) * (xx - yy) / 4 + xy * xy)));
  ang = clamp(ang, -.6, .6);
  return { x: (bi % w + .5) * c, y: (((bi / w) | 0) + .5) * c, ang, len: Math.max(60, l * c * 2.6) };
}
