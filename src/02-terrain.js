// ---------- terrain: plates, mountains, sea level, climate, rivers ----------
const GW = 800, GH = 500, CELL = 4;              // simulation grid, miles per cell
const WW = GW * CELL, WH = GH * CELL;            // world size in miles
const B = { OCEAN: 0, LAKE: 1, SNOW: 2, TUNDRA: 3, TAIGA: 4, GRASS: 5, FOREST: 6, JUNGLE: 7, SAVANNA: 8, DESERT: 9, SWAMP: 10, SPECIAL: 11 };
const BIOME_NAMES = ['Ocean', 'Lake', 'Snowfield', 'Tundra', 'Pine forest', 'Grassland', 'Woodland', 'Jungle', 'Savanna', 'Desert', 'Swamp', 'Strange land'];

const DEFAULT_PARAMS = {
  seed: 'Aldermoor', theme: 'high', landmass: 'continents',
  water: 60, age: 45, temperature: 50, wetness: 50, mountains: 45, rivers: 50,
  strange: 30, settlements: 45, kingdoms: 6, dangers: 45, names: []
};

function landShape(kind, u, v, r) {
  const d2 = u * u + v * v;
  switch (kind) {
    case 'pangaea': return .75 - 1.5 * d2;
    case 'twin': {
      const a = (u + .52) * (u + .52) * 3.4 + (v - r.a) * (v - r.a) * .9, b = (u - .52) * (u - .52) * 3.4 + (v - r.b) * (v - r.b) * .9;
      return .75 - 1.5 * Math.min(a, b);
    }
    case 'inland': return 1.5 * d2 - .35;
    default: return 0;
  }
}

// What has been painted on each cell: 0 as it was made, 1 water, otherwise land with a height (0 as it was, 1 flat, 2 hills,
// 3 mountains) and something growing there (0 whatever suits the climate, else a biome number less one)
const landCode = (height, cover) => 2 + height * 11 + cover;
const readLand = s => { const a = new Uint8Array(GW * GH); let i = 0; if (s) for (const q of s.split(',')) { const [n, v] = q.split('.').map(t => parseInt(t, 36)); a.fill(v, i, i += n); } return a; };

function genTerrain(p, land) {
  const N = GW * GH, seed = hashStr('terrain:' + p.seed);
  const n1 = makeNoise(seed + 1), n2 = makeNoise(seed + 2), n3 = makeNoise(seed + 3), n4 = makeNoise(seed + 4), n5 = makeNoise(seed + 5);
  const rng = makeRng(seed + 9);
  const age = p.age / 100;
  let h = new Float32Array(N);
  const rug = new Float32Array(N);

  // Tectonic plates: random centres drifting in random directions
  const plates = [];
  for (let i = 0; i < 15; i++) plates.push({ x: rng() * WW, y: rng() * WH, vx: rng() * 2 - 1, vy: rng() * 2 - 1 });
  const shapeR = { a: rng() * .6 - .3, b: rng() * .6 - .3 };
  const freq = { continents: 1 / 900, pangaea: 1 / 700, twin: 1 / 620, islands: 1 / 330, inland: 1 / 650 }[p.landmass] || 1 / 900;
  const shapeW = { continents: 0, pangaea: 1, twin: 1, islands: 0, inland: 1 }[p.landmass] || 0;

  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x, wx = x * CELL, wy = y * CELL;
    const qx = wx + 130 * n2(wx / 420, wy / 420) + 40 * n2(wx / 110, wy / 110);
    const qy = wy + 130 * n3(wx / 420, wy / 420) + 40 * n3(wx / 110, wy / 110);
    let e = n1.fbm(qx * freq + 3.7, qy * freq + 8.1, 7) * 1.15;
    if (shapeW) e = e * .75 + landShape(p.landmass, wx / WW * 2 - 1, wy / WH * 2 - 1, shapeR) * .8;
    if (p.landmass !== 'inland') {
      const ex = wx + (qx - wx) * 1.5, ey = wy + (qy - wy) * 1.5, edge = Math.min(ex, WW - ex, ey, WH - ey), rim = Math.min(wx, WW - wx, wy, WH - wy);
      e -= (1 - smooth(-40, 400, edge)) * .8 + (1 - smooth(20, 130, rim)) * 1.4;
    }
    let d1 = 1e9, d2 = 1e9, a = null, b = null;
    for (const q of plates) {
      const d = (qx - q.x) * (qx - q.x) + (qy - q.y) * (qy - q.y);
      if (d < d1) { d2 = d1; b = a; d1 = d; a = q; } else if (d < d2) { d2 = d; b = q; }
    }
    d1 = Math.sqrt(d1); d2 = Math.sqrt(d2);
    const len = dist(a.x, a.y, b.x, b.y) || 1;
    const push = ((a.vx - b.vx) * (b.x - a.x) + (a.vy - b.vy) * (b.y - a.y)) / len;
    const near = clamp(1 - (d2 - d1) / 190, 0, 1);
    const belt = near * near * clamp(push + .35, 0, 1.4);
    const ridge = n4.ridge(wx / 150, wy / 150, 4);
    const old = smooth(.1, .5, n5.fbm(wx / 480, wy / 480, 3));
    rug[i] = belt * (.35 + ridge) + old * ridge * .55 + .12 * ridge;
    h[i] = e + belt * .22;
  }

  // Old worlds are worn down: blend height towards a blurred copy
  if (age > .3) {
    const k = (age - .3) * 1.1, t = blur(h, GW, GH, 2), rt = blur(rug, GW, GH, 3);
    for (let i = 0; i < N; i++) { h[i] = lerp(h[i], t[i], k); rug[i] = lerp(rug[i], rt[i], k); }
  }

  // Sea level is whatever height leaves the requested share of the map under water
  const sea = percentile(h, lerp(.22, .9, p.water / 100));
  for (let i = 0; i < N; i++) h[i] -= sea;

  const water = new Uint8Array(N);               // 1 ocean, 2 lake
  const neg = components(GW, GH, i => h[i] < 0);
  for (const c of neg.list) {
    const v = c.size < 8 ? 0 : (c.edge || c.size > 900) ? 1 : 2;
    for (const i of c.cells) { water[i] = v; if (!v) h[i] = .02; }
  }

  // Hills and mountains, again by share of land so the slider is predictable
  const landR = [];
  for (let i = 0; i < N; i += 3) if (!water[i]) landR.push(rug[i]);
  const mt = p.mountains / 100;
  const mFrac = lerp(.005, .34, mt * mt * .5 + mt * .5) * lerp(1.25, .65, age), hFrac = mFrac + lerp(.05, .22, mt) * lerp(.7, 1.4, age);
  landR.sort((a, b) => b - a);
  const mT = landR[Math.floor(landR.length * mFrac)] || 1, hT = Math.min(mT * .98, landR[Math.floor(landR.length * Math.min(.8, hFrac))] || .9);
  const relief = new Uint8Array(N), rel = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    rel[i] = rug[i] / mT;
    if (!water[i]) relief[i] = rug[i] >= mT ? 2 : rug[i] >= hT ? 1 : 0;
  }

  // Climate
  const temp = new Float32Array(N), moist = new Float32Array(N);
  for (let y = 0; y < GH; y++) {
    const lat = y / GH, dir = ((lat * 4) | 0) % 2 ? -1 : 1;  // alternating prevailing winds
    let carry = .6;
    for (let k = 0; k < GW; k++) {
      const x = dir > 0 ? k : GW - 1 - k, i = y * GW + x;
      if (water[i]) carry += (1 - carry) * .045;
      else { const drop = carry * (.006 + (relief[i] === 2 ? .06 : relief[i] === 1 ? .018 : 0)); carry -= drop; carry = Math.max(.12, carry + .0012); }
      moist[i] = carry;
    }
  }
  const mb = blur(blur(moist, GW, GH, 5), GW, GH, 5);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x;
    temp[i] = 1.02 - Math.abs(y / GH - .7) * 1.4 + (p.temperature - 50) / 100 * .95 + .16 * n3.fbm(x / 60, y / 60, 3) - (relief[i] === 2 ? .16 : relief[i] === 1 ? .04 : 0);
    moist[i] = mb[i] * .62 + .1 + .55 * n2.fbm(x / 55 + 40, y / 55, 4) + (p.wetness - 50) / 100 * .95;
  }

  const src = water.slice(), { z, fill, order, down } = floodInland(seed, src, h, rel);
  const lakeDepth = lerp(.3, .07, p.wetness / 100);
  const lk = components(GW, GH, i => !water[i] && fill[i] - z[i] > lakeDepth);
  for (const c of lk.list) if (c.size >= 5) for (const i of c.cells) water[i] = 2;
  return finishTerrain({ seed, p, h, rel, relief, water, src, temp, moist, order, down, n5 }, land);
}

// Rivers: flood inward from the water so every land cell knows its way to the sea
function floodInland(seed, water, h, rel) {
  const N = GW * GH, z = new Float32Array(N), down = new Int32Array(N).fill(-1), order = new Int32Array(N), done = new Uint8Array(N);
  for (let i = 0; i < N; i++) z[i] = water[i] ? -1 : Math.max(.001, h[i]) + Math.min(1.6, rel[i]) * .55 + .05 * hash01(seed, i, 7);
  const heap = new Heap(N), fill = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const x = i % GW, y = (i / GW) | 0;
    if (water[i] || x === 0 || y === 0 || x === GW - 1 || y === GH - 1) { heap.push(z[i], i); done[i] = 1; fill[i] = z[i]; }
  }
  let on = 0;
  while (heap.n) {
    const i = heap.pop(), x = i % GW, y = (i / GW) | 0;
    order[on++] = i;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = x + dx, Y = y + dy; if ((!dx && !dy) || X < 0 || Y < 0 || X >= GW || Y >= GH) continue;
      const j = Y * GW + X; if (done[j]) continue;
      done[j] = 1; down[j] = i; fill[j] = Math.max(z[j], fill[i]);
      heap.push(fill[j] + hash01(seed + 3, X, Y) * .006, j);   // the small random delay makes rivers wander across flats
    }
  }
  return { z, fill, order, down };
}

// The second half: what has been painted goes on top, then rivers, coasts and what grows where. `base` is never changed
function finishTerrain(base, land) {
  const N = GW * GH, { seed, p, temp, moist, n5 } = base, paint = land && land.c ? readLand(land.c) : null; let { h, rel, relief, water, order, down } = base;
  if (paint) {
    h = h.slice(); rel = rel.slice(); relief = relief.slice(); water = water.slice(); const src = base.src.slice(), bump = makeNoise(seed + 31);
    for (let i = 0; i < N; i++) {
      const c = paint[i]; if (!c) continue; if (c === 1) { if (!water[i]) water[i] = 3; src[i] = 1; h[i] = -.05; relief[i] = 0; rel[i] = Math.min(rel[i], .2); continue; }
      const up = (c - 2) / 11 | 0, was = water[i], x = i % GW, y = (i / GW) | 0; water[i] = src[i] = 0; if (was) { h[i] = .04; if (!up) { relief[i] = 0; rel[i] = .15; } }
      if (up) { relief[i] = up - 1; const n = bump.fbm(x / 7, y / 7, 3); rel[i] = up === 3 ? 1.35 + n * .7 : up === 2 ? .72 + n * .2 : .2; }
    }
    // painted water is part of the sea if it touches the sea, and otherwise a lake
    const wet = components(GW, GH, i => water[i] > 0); for (const c of wet.list) { if (!c.cells.some(i => water[i] === 3)) continue; const v = c.size > 900 || c.cells.some(i => water[i] === 1) ? 1 : 2; for (const i of c.cells) { water[i] = v; if (v === 1) src[i] = 1; } }
    // strokes that only change what grows there leave the rivers' paths alone, so those are kept from last time
    let k1 = 7, k2 = 11; for (let i = 0; i < N; i++) { const c = paint[i], v = c < 2 ? c : 2 + ((c - 2) / 11 | 0); if (v) { k1 = Math.imul(k1 ^ i * 8 + v, 16777619); k2 = Math.imul(k2 + i * 8 + v, 2654435761) ^ k2 >>> 13; } } const key = k1 + '/' + k2;
    if (!base.kept || base.kept.key !== key) base.kept = { key, ...floodInland(seed, src, h, rel), z: null, fill: null }; ({ order, down } = base.kept);
  }
  const flow = new Float32Array(N);
  for (let k = N - 1; k >= 0; k--) {
    const i = order[k];
    flow[i] += water[i] ? .3 : clamp(.15 + moist[i], .05, 1.3);
    if (down[i] >= 0) flow[down[i]] += flow[i];
  }
  // Runoff for tracing rivers: mountains shed far more water than plains (rain, snowmelt), hills a little more,
  // so streams gather into rivers while still up in the ranges instead of only out on the plains
  const rflow = new Float32Array(N);
  for (let k = N - 1; k >= 0; k--) {
    const i = order[k];
    rflow[i] += water[i] ? .3 : clamp(.15 + moist[i], .05, 1.3) * (relief[i] === 2 ? RW_MTN : relief[i] === 1 ? RW_HILL : 1);
    if (down[i] >= 0) rflow[down[i]] += rflow[i];
  }

  // Signed shore field: negative is water. Kept away from zero inland so that
  // fine coast detail added while zooming never opens stray puddles.
  const shore = new Float32Array(N);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x, w = !!water[i];
    let mixed = false;
    for (let dy = -1; dy <= 1 && !mixed; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = clamp(x + dx, 0, GW - 1), Y = clamp(y + dy, 0, GH - 1);
      if (!!water[Y * GW + X] !== w) { mixed = true; break; }
    }
    const m = Math.min(.05, Math.abs(h[i]));
    shore[i] = w ? -(mixed ? Math.max(.012, m) : .045) : (mixed ? Math.max(.012, m) : .045);
  }

  // Biomes
  const biome = new Uint8Array(N), sp = lerp(.75, .12, p.strange / 100);
  for (let i = 0; i < N; i++) {
    if (water[i]) { biome[i] = water[i] === 1 ? B.OCEAN : B.LAKE; continue; }
    const t = temp[i], m = moist[i], x = i % GW, y = (i / GW) | 0;
    let b; const over = paint ? paint[i] : 0, cover = over > 1 ? (over - 2) % 11 : 0; if (cover) { biome[i] = cover + 1; continue; } const relief = base.relief;
    if (t < .16) b = B.SNOW;
    else if (t < .28) b = B.TUNDRA;
    else if (t < .44) b = m > .36 ? B.TAIGA : B.GRASS;
    else if (t < .74) b = m > .78 && !relief[i] ? B.SWAMP : m > .5 ? B.FOREST : m > .2 ? B.GRASS : B.DESERT;
    else b = m > .84 && !relief[i] ? B.SWAMP : m > .62 ? B.JUNGLE : m > .33 ? B.SAVANNA : B.DESERT;
    if (p.strange > 2 && n5.fbm(x / 34 + 90, y / 34 + 30, 4) > sp * .62) b = B.SPECIAL;
    biome[i] = b;
  }

  const T = { base, paint, seed, p, h, rel, relief, water, temp, moist, flow, down, biome, shore };
  T.detail = makeNoise(seed + 21); T.wob = makeNoise(seed + 22); T.wob2 = makeNoise(seed + 23);
  T.land = components(GW, GH, i => water[i] !== 1);
  traceRivers(T, order, lerp(1500, 130, Math.sqrt(p.rivers / 100)), p.rivers, land && land.r, rflow);
  return T;
}

function percentile(a, q) {
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i < a.length; i++) { if (a[i] < lo) lo = a[i]; if (a[i] > hi) hi = a[i]; }
  const bins = new Uint32Array(4096), k = 4095 / (hi - lo);
  for (let i = 0; i < a.length; i++) bins[((a[i] - lo) * k) | 0]++;
  let c = 0; const want = q * a.length;
  for (let b = 0; b < 4096; b++) { c += bins[b]; if (c >= want) return lo + (b + 1) / k; }
  return hi;
}

function blur(src, w, h, r) {
  const t = new Float32Array(src.length), o = new Float32Array(src.length), k = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    let s = 0; const q = y * w;
    for (let x = -r; x <= r; x++) s += src[q + clamp(x, 0, w - 1)];
    for (let x = 0; x < w; x++) { t[q + x] = s * k; s += src[q + Math.min(w - 1, x + r + 1)] - src[q + Math.max(0, x - r)]; }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += t[clamp(y, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) { o[y * w + x] = s * k; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; }
  }
  return o;
}

// Jittered position of a grid cell, shared by rivers and roads so they line up
function cellPos(T, i) {
  const x = i % GW, y = (i / GW) | 0;
  return [(x + .5 + (hash01(T.seed, x, y) - .5) * .6) * CELL, (y + .5 + (hash01(T.seed + 5, x, y) - .5) * .6) * CELL];
}

const RW_MTN = 6, RW_HILL = 2;   // how much more runoff a mountain / hill cell sheds than a plain cell, for river tracing

// How much runoff a cell needs before a river can start there. Landmasses with mountains start their rivers up in the
// ranges: mountain cells need little runoff, foothills more, plains a lot, so stray plain-fed streams rarely become rivers.
// Landmasses with only hills start theirs on the hills, and flat landmasses keep the plain rule.
function riverStarts(T, rflow, thr) {
  const N = GW * GH, { water, relief } = T, need = new Float32Array(N);
  const lm = new Int32Array(N).fill(-1), comps = [];
  for (let s = 0; s < N; s++) {
    if (water[s] === 1 || lm[s] >= 0) continue;
    const id = comps.length, q = [s]; lm[s] = id; let mtn = 0, hill = 0, lc = 0;
    while (q.length) {
      const i = q.pop(), x = i % GW;
      if (!water[i]) { lc++; if (relief[i] === 2) mtn++; else if (relief[i] === 1) hill++; }
      for (const j of [x ? i - 1 : -1, x < GW - 1 ? i + 1 : -1, i - GW, i + GW]) if (j >= 0 && j < N && lm[j] < 0 && water[j] !== 1) { lm[j] = id; q.push(j); }
    }
    comps.push({ mtn, hill, land: lc, mf: [], hf: [] });
  }
  for (let i = 0; i < N; i++) if (!water[i] && lm[i] >= 0) { const c = comps[lm[i]]; if (relief[i] === 2) c.mf.push(rflow[i]); else if (relief[i] === 1) c.hf.push(rflow[i]); }
  // a start level that lets about a small share of these cells begin a stream, kept within sensible bounds
  const level = (arr, share, lo, hi) => { if (!arr.length) return hi; arr.sort((a, b) => a - b); return clamp(arr[Math.floor((1 - share) * (arr.length - 1))], lo, hi); };
  const share = .012 * Math.sqrt(clamp(T.p.rivers, 1, 100) / 50);   // the Rivers slider still sets how many streams start
  // plains hold back more the more mountainous the landmass is; where mountains are scarce, plain-fed rivers still form
  const rules = comps.map(c => {
    if (c.mtn >= 15) { const tp = lerp(1.3, 4, smooth(.012, .06, c.mtn / Math.max(1, c.land))); return [level(c.mf, share, thr * .04, thr * .3), thr * Math.min(1, tp * .5), thr * tp]; }
    if (c.hill >= 15) { const hm = level(c.hf, share, thr * .05, thr * .4); return [hm * .6, hm, thr * 1.8]; }
    return [thr, thr, thr];
  });
  for (let i = 0; i < N; i++) { const r = lm[i] >= 0 ? rules[lm[i]] : null; need[i] = r ? r[2 - relief[i]] : thr; }
  return need;
}

// A river that starts below the high ground follows its main feeder upstream to where its water comes from: into the
// mountains if any drain to it, else up onto the hills, else to the crest of the ridge it drains. Headwater creeks stay thin.
function extendHeadwaters(T, rflow) {
  const N = GW * GH, { water, relief, down } = T;
  const ups = new Array(N);
  for (let i = 0; i < N; i++) if (down[i] >= 0) (ups[down[i]] || (ups[down[i]] = [])).push(i);
  // highest kind of ground (2 mountain, 1 hill) found upstream of each cell, itself included
  const best = new Int8Array(N), stack = [];
  for (let i = 0; i < N; i++) if (down[i] < 0) stack.push([i, 0]);
  const post = [];
  while (stack.length) { const t = stack[stack.length - 1], u = ups[t[0]]; if (u && t[1] < u.length) stack.push([u[t[1]++], 0]); else { post.push(t[0]); stack.pop(); } }
  for (const i of post) { let b = water[i] ? 0 : relief[i]; const u = ups[i]; if (u) for (const k of u) if (best[k] > b) b = best[k]; best[i] = b; }
  for (const R of T.rivers) {
    if (!R.cells || R.drawn !== undefined) continue;
    let i = R.cells[0];
    if (water[i] || relief[i] === 2) continue;
    const want = best[i];                       // 2: climb to the mountains, 1: to the hills, 0: to the ridge crest
    if (want < relief[i]) continue;
    const add = [];
    for (let steps = 0; steps < 400 && ups[i]; steps++) {
      let b = -1;
      for (const u of ups[i]) { if (water[u]) continue; if (b < 0 || best[u] > best[b] || best[u] === best[b] && (relief[u] > relief[b] || relief[u] === relief[b] && rflow[u] > rflow[b])) b = u; }
      if (b < 0) break;
      i = b; add.push(i);
      if (want > 0 && relief[i] === want) break;
    }
    // don't add a stub of a cell or two on the way nowhere
    if (!add.length || want > 0 && relief[i] !== want && add.length < 3) continue;
    add.reverse();
    const cells = add.concat(R.cells), pts = cells.map(c => cellPos(T, c)).concat(R.tail), line = smoothLine(T, pts, 6, 2.2);
    const w0 = R.w[0], nOld = R.x.length;
    // old samples sit sub samples per cell apart, so look the old width up by its sample index
    const sub = (nOld - 1) / Math.max(1, R.cells.length - 1 + R.tail.length);
    line.w = line.src.map(t => t >= add.length ? R.w[Math.min(nOld - 1, Math.round((t - add.length) * sub))] : w0 * lerp(.45, 1, t / add.length));
    R.x = line.x; R.y = line.y; R.src = line.src; R.d = line.d; R.len = line.len; R.box = line.box; R.w = line.w; R.cells = cells;
  }
}

// The line of a river through these points. Where it ends in water, or starts in a lake, the coast as drawn is wavier than the
// squares and can lie further off, which would leave that end on dry land: then the line carries on to the nearest open water
function riverLine(T, pts, last, first) {
  const wet = (x, y) => shoreAt(T, x, y, .02) < -.0005, reach = (x, y) => {
    if (!wet(x, y)) for (let d = .1; d < 9; d += .1) for (let k = 0; k < 48; k++) { const c = Cos(k * Math.PI / 24), s = Sin(k * Math.PI / 24); if (wet(x + c * d, y + s * d) && wet(x + c * (d + .15), y + s * (d + .15)) && wet(x + c * (d + .3), y + s * (d + .3))) return [[x + c * (d + .3), y + s * (d + .3), 1]]; }   // the 1 keeps this point from wandering
    return [];
  };
  let line = smoothLine(T, pts, 6, 2.2); const n = line.x.length - 1, tail = T.water[last] ? reach(line.x[n], line.y[n]) : [], lead = first !== undefined && T.water[first] ? reach(line.x[0], line.y[0]) : [];
  if (tail.length || lead.length) line = smoothLine(T, [...lead, ...pts, ...tail], 6, 2.2); if (lead.length) line.src = line.src.map(v => Math.max(0, v - 1)); line.tail = tail; return line;
}

function traceRivers(T, order, thr, amount, drawn, rflow) {
  const { flow, water, down } = T, seen = new Uint8Array(GW * GH), need = riverStarts(T, rflow, thr);
  T.rivers = [];
  if (amount >= 1) for (let k = order.length - 1; k >= 0; k--) {
    let i = order[k];
    if (seen[i] || water[i] || rflow[i] < need[i]) continue;
    const cells = [];
    let size = 0;
    for (;;) {
      cells.push(i);
      if (!water[i]) size = Math.max(size, flow[i]);
      const stop = seen[i] || water[i] && (down[i] < 0 || water[down[i]]);   // a pond of a single square does not end a river
      if (!water[i]) seen[i] = 1;
      if (stop || down[i] < 0) break;
      i = down[i];
    }
    if (cells.length < 5) continue;
    // a river that drains a lake starts in it
    { const c = cells[0], x = c % GW, y = (c / GW) | 0; let lake = -1; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = (y + dy) * GW + x + dx; if (x + dx >= 0 && x + dx < GW && j >= 0 && j < GW * GH && water[j] && down[j] === c && flow[j] > flow[c] * .4 && (lake < 0 || flow[j] > flow[lake])) lake = j; } if (lake >= 0) cells.unshift(lake); }
    if (water[i] && down[i] >= 0) cells.push(down[i]);
    const pts = cells.map(c => cellPos(T, c));
    const line = riverLine(T, pts, cells[cells.length - 1], cells[0]);
    line.w = line.src.map(t => { const a = Math.min(cells.length - 1, Math.floor(t)), b = Math.min(cells.length - 1, a + 1); return riverWidth(lerp(flow[cells[a]], flow[cells[b]], Math.min(1, t - a)) / thr); });
    // at the outlet the next cell may hold a whole lake's flow: never widen past the last land cell
    const cap = riverWidth(size / thr);
    line.w = line.w.map(w => Math.min(w, cap));
    // ease the jump in width where a tributary joins
    line.w = line.w.map((_, k) => { let s = 0, c = 0; for (let q = Math.max(0, k - 14); q <= Math.min(line.w.length - 1, k + 14); q++) { s += line.w[q]; c++; } return s / c; });
    line.size = size / thr; line.cells = cells;
    T.rivers.push(line);
  }
  // rivers the storyteller drew, from the first dry point down to the sea
  (drawn || []).forEach((l, n) => {
    const pts = []; for (let k = 0; k + 1 < l.length; k += 2) { const w = water[cellAt(l[k], l[k + 1])]; if (w && !pts.length) continue; pts.push([l[k], l[k + 1]]); if (w === 1) break; } if (pts.length < 3) return;
    const line = riverLine(T, pts, cellAt(...pts[pts.length - 1])), size = clamp(1.5 + line.len / 22, 3.3, 16); line.w = line.d.map(d => riverWidth(lerp(.6, size, d / line.len))); line.size = size; line.cells = pts.map(q => cellAt(q[0], q[1])); line.drawn = n; T.rivers.push(line);
  });
  extendHeadwaters(T, rflow);
  T.rivers.sort((a, b) => b.size * b.len - a.size * a.len);
  // bucket river segments for quick distance queries
  const bs = 16, bw = Math.ceil(WW / bs), buckets = new Map();
  T.rivers.forEach((R, ri) => {
    for (let k = 1; k < R.x.length; k++) {
      const x0 = Math.floor((Math.min(R.x[k - 1], R.x[k]) - 1) / bs), x1 = Math.floor((Math.max(R.x[k - 1], R.x[k]) + 1) / bs);
      const y0 = Math.floor((Math.min(R.y[k - 1], R.y[k]) - 1) / bs), y1 = Math.floor((Math.max(R.y[k - 1], R.y[k]) + 1) / bs);
      for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) {
        const key = by * bw + bx; let b = buckets.get(key);
        if (!b) buckets.set(key, b = []);
        b.push(ri, k);
      }
    }
  });
  // distance from (x,y) to the nearest bank, only exact when closer than 1 mile
  T.riverGap = (x, y, minW) => {
    const b = buckets.get(Math.floor(y / bs) * bw + Math.floor(x / bs)); let best = 99;
    if (b) for (let j = 0; j < b.length; j += 2) {
      const R = T.rivers[b[j]], k = b[j + 1];
      if (minW && R.w[k] < minW) continue;
      const d = segDist(x, y, R.x[k - 1], R.y[k - 1], R.x[k], R.y[k]) - R.w[k] / 2;
      if (d < best) best = d;
    }
    return best;
  };
  // the same, but measured to the rounded curve that is drawn: towns need this, corners differ a lot up close
  const bends = new Map(), none = [], close = new Map(); let lastKey = NaN, lastOnes = none;
  const bend = (ri, k) => {
    const id = ri * 1e5 + k; let c = bends.get(id); if (c) return c; const R = T.rivers[ri], n = R.x.length - 1;
    c = []; const ax = k === 1 ? R.x[0] : (R.x[k - 1] + R.x[k]) / 2, ay = k === 1 ? R.y[0] : (R.y[k - 1] + R.y[k]) / 2, ex = k === n - 1 ? R.x[n] : (R.x[k] + R.x[k + 1]) / 2, ey = k === n - 1 ? R.y[n] : (R.y[k] + R.y[k + 1]) / 2;
    for (let q = 0; q <= 10; q++) { const t = q / 10, u = 1 - t; c.push(u * u * ax + 2 * u * t * R.x[k] + t * t * ex, u * u * ay + 2 * u * t * R.y[k] + t * t * ey); }
    c.w = R.w[Math.min(n, k - k % 4 + 2)] / 2; c.r = Math.max(dist(ax, ay, R.x[k], R.y[k]), dist(ex, ey, R.x[k], R.y[k])); c.x = R.x[k]; c.y = R.y[k]; bends.set(id, c); return c;
  };
  T.riverEdge = (x, y) => {
    // half-mile squares, each with only the bends that can be the nearest to somewhere in it
    const fx = Math.floor(x * 2), fy = Math.floor(y * 2), key = (fy + 5000) * 1e5 + fx + 5000; let l = lastOnes;
    if (key !== lastKey) {
      l = close.get(key); if (!l) { const b = buckets.get(Math.floor(y / bs) * bw + Math.floor(x / bs)), all = new Set(); if (b) for (let j = 0; j < b.length; j += 2) { const n = T.rivers[b[j]].x.length - 1; if (n >= 2) for (let k = Math.max(1, b[j + 1] - 1); k <= Math.min(n - 1, b[j + 1]); k++) all.add(bend(b[j], k)); } 
        const mx = fx / 2 + .25, my = fy / 2 + .25; let far = 1e9; l = [...all]; for (const c of l) for (let q = 0; q < c.length; q += 2) far = Math.min(far, dist(mx, my, c[q], c[q + 1]) - c.w);
        l = l.filter(c => dist(mx, my, c.x, c.y) - c.r - c.w <= far + .708); close.set(key, l = l.length ? l : none); }
      lastKey = key; lastOnes = l;
    }
    let best = 99;
    for (let j = 0; j < l.length; j++) {
      const c = l[j]; if (dist(x, y, c.x, c.y) - c.r - c.w > best) continue;
      for (let q = 2; q < c.length; q += 2) best = Math.min(best, segDist(x, y, c[q - 2], c[q - 1], c[q], c[q + 1]) - c.w);
    }
    return best;
  };
  T.nearRiver = (x, y, r) => {
    let best = null, bd = r;
    for (const R of T.rivers) {
      if (x < R.box[0] - r || x > R.box[2] + r || y < R.box[1] - r || y > R.box[3] + r) continue;
      for (let k = 1; k < R.x.length; k++) { const d = dist(x, y, R.x[k], R.y[k]); if (d < bd) { bd = d; best = { R, k }; } }
    }
    return best;
  };
}
const riverWidth = f => .03 + .035 * Math.sqrt(Math.max(0, f));

// Smooth curve through points, then wander it with position-based noise: two
// lines meeting at a point stay joined because the wander depends only on place.
// pts may carry a third value 1 = keep this point exactly where it is.
function smoothLine(T, pts, sub, amp) {
  const x = [], y = [], src = [], len = [0], n = pts.length;
  const at = i => pts[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let k = 0; k < sub || (i === n - 2 && k === sub); k++) {
      const t = k / sub, t2 = t * t, t3 = t2 * t;
      let px = .5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3);
      let py = .5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3);
      const f = amp * (1 - lerp(b[2] || 0, c[2] || 0, t));
      if (f > 0) {
        const ox = T.wob(px / 5, py / 5) * .55 + T.wob(px / 1.9, py / 1.9) * .25, oy = T.wob2(px / 5, py / 5) * .55 + T.wob2(px / 1.9, py / 1.9) * .25;
        px += ox * f; py += oy * f;
      }
      if (x.length) len.push(len[len.length - 1] + dist(px, py, x[x.length - 1], y[y.length - 1]));
      x.push(px); y.push(py); src.push(i + t);
    }
  }
  const box = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
  return { x, y, src, d: len, len: len[len.length - 1], box };
}

// Smooth (quadratic B-spline) sampling of a grid
function sampleGrid(g, x, y) {
  const fx = x / CELL - .5, fy = y / CELL - .5, ix = Math.floor(fx + .5), iy = Math.floor(fy + .5), tx = fx - ix, ty = fy - iy;
  const ax = .5 * (.5 - tx) * (.5 - tx), cx = .5 * (.5 + tx) * (.5 + tx), bx = 1 - ax - cx;
  const ay = .5 * (.5 - ty) * (.5 - ty), cy = .5 * (.5 + ty) * (.5 + ty), by = 1 - ay - cy;
  const x0 = clamp(ix - 1, 0, GW - 1), x1 = clamp(ix, 0, GW - 1), x2 = clamp(ix + 1, 0, GW - 1);
  const r0 = clamp(iy - 1, 0, GH - 1) * GW, r1 = clamp(iy, 0, GH - 1) * GW, r2 = clamp(iy + 1, 0, GH - 1) * GW;
  return ay * (ax * g[r0 + x0] + bx * g[r0 + x1] + cx * g[r0 + x2]) + by * (ax * g[r1 + x0] + bx * g[r1 + x1] + cx * g[r1 + x2]) + cy * (ax * g[r2 + x0] + bx * g[r2 + x1] + cx * g[r2 + x2]);
}

// >0 land, <0 water. minWave = smallest coast wiggle worth computing, in miles
function shoreAt(T, x, y, minWave) {
  let v = sampleGrid(T.shore, x, y);
  if (v > .03 || v < -.03) return v;
  let w = 11, a = .016;
  while (w > minWave) { v += a * T.detail(x / w + w * 7.3, y / w); w *= .5; a *= .52; }
  return v;
}
// The same, for drawing the coast on a grid with points h miles apart: stops adding waves once they cannot bring the shore any nearer
function shoreNear(T, x, y, minWave, h, v) {      // v: the smooth shore here, before any waves
  if (v > .03 || v < -.03) return v;
  let w = 11, a = .016; const near = .05 * h;
  while (w > minWave) { if (Math.abs(v) > a * 3.2 + near) return v; v += a * T.detail(x / w + w * 7.3, y / w); w *= .5; a *= .52; }
  return v;
}
const cellAt = (x, y) => clamp(Math.floor(y / CELL), 0, GH - 1) * GW + clamp(Math.floor(x / CELL), 0, GW - 1);
