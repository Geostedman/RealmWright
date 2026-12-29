// ---------- map: tiles drawn on demand, labels and markers on top ----------
const TILE = 384, S0 = .22, ZMAX = 15, SMAX = 5200;

// Color palettes wash the land by climate and the sea by depth: one pixel per terrain cell, stretched smoothly
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function washFor(world) {
  const T = world.T; if (T.wash && T.wash.ink === INK) return T.wash; const N = GW * GH, ground = INK.ground.map(rgbOf), rock = INK.rock.map(rgbOf), deep = rgbOf(INK.sea), shallow = rgbOf(INK.shallow);
  const image = px => { const c = document.createElement('canvas'); c.width = GW; c.height = GH; const g = c.getContext('2d'), im = g.createImageData(GW, GH); for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) im.data[i * 4 + k] = px[i * 3 + k]; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return c; };
  // distance to the other side of the coast, in cells, remembering the nearest land
  const from = new Int32Array(N).fill(-1), far = new Uint16Array(N), q = new Int32Array(N); let a = 0, b = 0;
  for (let i = 0; i < N; i++) if (!T.water[i]) { from[i] = i; q[b++] = i; }
  while (a < b) { const i = q[a++], x = i % GW; for (const j of [x ? i - 1 : -1, x < GW - 1 ? i + 1 : -1, i - GW, i + GW]) if (j >= 0 && j < N && from[j] < 0) { from[j] = from[i]; far[j] = far[i] + 1; q[b++] = j; } }
  let px = new Float32Array(N * 3); const sea = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const l = from[i] < 0 ? i : from[i], c = ground[Math.max(0, T.biome[l] - 2)], r = T.relief[l], m = r ? .55 : 0, t = from[i] < 0 ? 1 : smooth(0, 9, far[i]);
    for (let k = 0; k < 3; k++) { px[i * 3 + k] = r ? lerp(c[k], rock[r - 1][k], m) : c[k]; sea[i * 3 + k] = lerp(shallow[k], deep[k], t); }
  }
  for (let n = 0; n < 2; n++) { const o = px.slice(); for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const i = (y * GW + x) * 3; for (let k = 0; k < 3; k++) { let s = 0; for (const d of [0, -3, 3, -GW * 3, GW * 3, -GW * 3 - 3, -GW * 3 + 3, GW * 3 - 3, GW * 3 + 3]) s += px[i + d + k]; o[i + k] = s / 9; } } px = o; }
  return T.wash = { ink: INK, land: image(px), sea: image(sea), snow: snowSheet(T) };
}

// Woods as a soft-edged region: 1 deep inside, 0 outside, .5 at the edge of the trees
const isWood = b => b === B.FOREST || b === B.TAIGA || b === B.JUNGLE;
function woodsOf(T) {
  if (T.woods) return T.woods; const N = GW * GH; let w = new Float32Array(N); for (let i = 0; i < N; i++) w[i] = isWood(T.biome[i]) && T.relief[i] < 2 ? 1 : 0;
  const o = w.slice();                            // average over land only, so woods reach right down to the shore
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= GW || Y >= GH || T.water[Y * GW + X]) continue; s += w[Y * GW + X]; n++; } o[y * GW + x] = n ? s / n : 0; }
  return T.woods = o;
}
const woodAt = (T, x, y) => { const v = sampleGrid(woodsOf(T), x, y); return v < .06 || v > .97 ? v : v + .3 * T.detail(x / 5.3 + 40, y / 5.3) + .15 * T.detail(x / 1.9, y / 1.9 + 40) + .06 * T.detail(x / .5, y / .5); };

// Elevation field shared by contour lines and elevation queries:
// whole-map continuous topography that slopes smoothly down to sea level at coasts/lakes,
// carves drainage valleys along rivers (so contours V upstream), and rises into sweeping
// macro-scale mountain massifs with main divides, radiating ribs, and eroded ravines.
function mtnDepthOf(T) {
  if (T.mtnDepth) return T.mtnDepth;
  const N = GW * GH, d = new Int16Array(N).fill(-1), q = new Int32Array(N); let a = 0, b = 0;
  for (let i = 0; i < N; i++) if (T.relief[i] !== 2) { d[i] = 0; q[b++] = i; }
  while (a < b) {
    const i = q[a++], x = i % GW, nd = d[i] + 1;
    for (const j of [x ? i - 1 : -1, x < GW - 1 ? i + 1 : -1, i - GW, i + GW]) if (j >= 0 && j < N && d[j] < 0) { d[j] = nd; q[b++] = j; }
  }
  const f = new Float32Array(N);
  for (let i = 0; i < N; i++) f[i] = d[i] * .095;
  return T.mtnDepth = blur(blur(f, GW, GH, 2), GW, GH, 2);
}
// How big a symbolic mountain icon is drawn when zoomed out: small on the edge of a range,
// grand deep inside a thick range, with its own variation so neighbours along a spine differ.
function peakBig(T, x, y, p) {
  const core = smooth(0, .95, sampleGrid(mtnDepthOf(T), x, y));
  const rug = clamp((sampleGrid(T.rel, x, y) - 1) / 1.2, 0, 1);
  const mass = .62 * core + .38 * rug;
  let vary = .74 + .52 * p;
  if (p > .88) vary += .55 * (p - .88) / .12 * (.35 + .65 * core);   // a few standout summits, mostly in the heart of a range
  return clamp((.56 + 1.42 * mass) * vary, .45, 2.5);
}
// Cached whole-map macro elevation grid (GW x GH, 4 miles/cell): sea-level coastal ramp,
// hills, broad mountain massifs, and drainage valleys carved along rivers.
function elevGridOf(T) {
  if (T.elevGrid) return T.elevGrid;
  const N = GW * GH;
  // 1. Distance in cells from any ocean or lake, for a smooth coastal slope down to 0
  const dw = new Int16Array(N).fill(-1), q = new Int32Array(N); let a = 0, b = 0;
  for (let i = 0; i < N; i++) if (T.water[i]) { dw[i] = 0; q[b++] = i; }
  while (a < b) {
    const i = q[a++], x = i % GW, nd = dw[i] + 1;
    for (const j of [x ? i - 1 : -1, x < GW - 1 ? i + 1 : -1, i - GW, i + GW]) if (j >= 0 && j < N && dw[j] < 0) { dw[j] = nd; q[b++] = j; }
  }
  const coastF = new Float32Array(N);
  for (let i = 0; i < N; i++) coastF[i] = dw[i] < 0 ? 1 : smooth(0, 3.2, dw[i]);
  const coast = blur(coastF, GW, GH, 1);

  // 2. Broad, smooth mountain massif dome so thick ranges climb steadily across 20-50 miles
  const mtnMass = blur(blur(mtnDepthOf(T), GW, GH, 4), GW, GH, 4);
  const raw = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (T.water[i]) { raw[i] = 0; continue; }
    const h = Math.max(0, T.h[i]), rel = Math.max(0, T.rel[i]);
    const hillUp = smooth(.45, 1.0, rel) * .30;
    const mtnUp = Math.max(0, rel - .82) * .68 + mtnMass[i] * 1.25;
    raw[i] = (h * .55 + rel * .20 + hillUp + mtnUp) * coast[i];
  }
  let base = blur(raw, GW, GH, 1);

  // 3. Macro river valley carving: 2-pass chamfer distance from drawn rivers so valley walls slope down to rivers
  const dRiv = new Float32Array(N).fill(99), rStr = new Float32Array(N);
  for (const R of T.rivers) {
    const st = clamp(.35 + .22 * Math.log1p(R.size), .35, 1.0);
    for (let k = 0; k < R.x.length; k++) {
      const gx = clamp(Math.floor(R.x[k] / CELL), 0, GW - 1), gy = clamp(Math.floor(R.y[k] / CELL), 0, GH - 1);
      const idx = gy * GW + gx;
      dRiv[idx] = 0; if (st > rStr[idx]) rStr[idx] = st;
    }
    if (R.cells) for (const idx of R.cells) { dRiv[idx] = 0; if (st > rStr[idx]) rStr[idx] = st; }
  }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x; let d = dRiv[i], s = rStr[i];
    if (x > 0 && dRiv[i - 1] + 1 < d) { d = dRiv[i - 1] + 1; s = rStr[i - 1]; }
    if (y > 0 && dRiv[i - GW] + 1 < d) { d = dRiv[i - GW] + 1; s = rStr[i - GW]; }
    if (x > 0 && y > 0 && dRiv[i - GW - 1] + 1.414 < d) { d = dRiv[i - GW - 1] + 1.414; s = rStr[i - GW - 1]; }
    if (x < GW - 1 && y > 0 && dRiv[i - GW + 1] + 1.414 < d) { d = dRiv[i - GW + 1] + 1.414; s = rStr[i - GW + 1]; }
    dRiv[i] = d; rStr[i] = s;
  }
  for (let y = GH - 1; y >= 0; y--) for (let x = GW - 1; x >= 0; x--) {
    const i = y * GW + x; let d = dRiv[i], s = rStr[i];
    if (x < GW - 1 && dRiv[i + 1] + 1 < d) { d = dRiv[i + 1] + 1; s = rStr[i + 1]; }
    if (y < GH - 1 && dRiv[i + GW] + 1 < d) { d = dRiv[i + GW] + 1; s = rStr[i + GW]; }
    if (x < GW - 1 && y < GH - 1 && dRiv[i + GW + 1] + 1.414 < d) { d = dRiv[i + GW + 1] + 1.414; s = rStr[i + GW + 1]; }
    if (x > 0 && y < GH - 1 && dRiv[i + GW - 1] + 1.414 < d) { d = dRiv[i + GW - 1] + 1.414; s = rStr[i + GW - 1]; }
    dRiv[i] = d; rStr[i] = s;
  }
  // How hilly the open country is, cell by cell: rolling downs, some plains that stay level, higher hills where the map draws hills.
  // Nothing on shores and river banks, nor under the mountains, which have ridges of their own.
  // This only goes into elevAt. Roads are laid out from the grid below, so it must not go in there: old worlds would get other roads
  const roll = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (T.water[i] || T.relief[i] === 2) continue; const x = i % GW, y = (i / GW) | 0;
    const kind = T.relief[i] === 1 ? .21 : lerp(.035, .15, smooth(-.34, .3, T.wob(x / 17 + 60.3, y / 17 - 41.7)));
    roll[i] = kind * (T.biome[i] === B.SWAMP ? .2 : 1) * (dw[i] < 0 ? 1 : eraOf(T) > 1 ? smooth(0, 2.4, dw[i]) * (1 + .7 * smooth(8, 2, dw[i])) : smooth(0, 5, dw[i])) * smooth(0, 4.5, dRiv[i]);
  }
  T.rollGrid = blur(roll, GW, GH, 1);
  // Carve smooth V-shaped valleys around rivers + subtle headwater creek depressions from T.flow
  for (let i = 0; i < N; i++) {
    if (T.water[i]) { base[i] = 0; continue; }
    let carve = 0;
    const d = dRiv[i];
    if (d < 8) {
      const s = rStr[i], vw = lerp(2.8, 6.8, s), u = clamp(d / vw, 0, 1);
      carve = lerp(.24, .48, s) * (1 - u) * (1 - u);
    }
    const fl = T.flow[i];
    if (fl > 25) carve = Math.max(carve, clamp((Math.log(fl) - 3.2) * .045, 0, .18));
    base[i] *= (1 - carve);
  }
  // Keep river thalwegs monotonically non-increasing downstream so rivers never run uphill
  for (const R of T.rivers) {
    if (!R.cells || R.cells.length < 2) continue;
    let hi = base[R.cells[0]];
    for (let k = 1; k < R.cells.length; k++) {
      const c = R.cells[k];
      if (T.water[c]) { base[c] = 0; hi = 0; continue; }
      if (base[c] > hi) base[c] = hi; else hi = base[c];
    }
  }
  base = blur(base, GW, GH, 1);
  for (let i = 0; i < N; i++) if (T.water[i]) base[i] = 0;
  return T.elevGrid = base;
}
// Exact sub-cell spatial buckets of river segments (pad = 5.5 mi > 5.0 mi trough radius -> zero seams)
const RIV_BS = 20, RIV_PAD = 4.0, RIV_TROUGH = 3.4;
function riverBucketsOf(T) {
  if (T.rivBkt) return T.rivBkt;
  const bw = Math.ceil(WW / RIV_BS), map = new Map();
  T.rivers.forEach((R, ri) => {
    for (let k = 1; k < R.x.length; k++) {
      const x0 = Math.floor((Math.min(R.x[k - 1], R.x[k]) - RIV_PAD) / RIV_BS);
      const x1 = Math.floor((Math.max(R.x[k - 1], R.x[k]) + RIV_PAD) / RIV_BS);
      const y0 = Math.floor((Math.min(R.y[k - 1], R.y[k]) - RIV_PAD) / RIV_BS);
      const y1 = Math.floor((Math.max(R.y[k - 1], R.y[k]) + RIV_PAD) / RIV_BS);
      for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) {
        const key = by * bw + bx; let b = map.get(key);
        if (!b) map.set(key, b = []);
        b.push(ri, k);
      }
    }
  });
  return T.rivBkt = { bw, map };
}
function elevAt(T, wx, wy, bare) {
  const v0 = sampleGrid(elevGridOf(T), wx, wy);
  if (v0 <= 1e-4) return 0;
  const rel = Math.max(0, sampleGrid(T.rel, wx, wy));
  const mtn = smooth(.42, 1.30, rel), hiMtn = smooth(.82, 1.60, rel);
  const coastFade = smooth(0, .06, v0);
  // Multi-scale domain warp bends divides, ribs, and ravines into sweeping alpine curves
  const jx = wx + 6.2 * T.wob(wx / 24, wy / 24) + 1.9 * T.detail(wx / 8.5, wy / 8.5) + .55 * T.wob2(wx / 3.6, wy / 3.6);
  const jy = wy + 6.2 * T.wob2(wx / 24, wy / 24) + 1.9 * T.detail(wx / 8.5 + 19, wy / 8.5 - 11) + .55 * T.wob(wx / 3.6 - 13, wy / 3.6 + 29);
  let v = v0;
  if (mtn > .005) {
    // 1. Macro main divides & grand summits (~28 mi wavelength -> a few major alpine massifs per range)
    if (hiMtn > .005) {
      const nM = T.detail(jx / 28 + 3.1, jy / 28 - 7.4);
      v += hiMtn * .52 * (1 - Math.sqrt(nM * nM + .03)) * coastFade;
    }
    // 2. Radiating flank ribs & glacial valleys (~11 mi) + eroded ravines (~4.8 mi) + fine rocky gullies (~2.1 mi)
    // Kept sub-critical on slopes so contours sweep in long parallel bands, bow out on ribs, and V uphill into ravines
    const nR = T.wob(jx / 11 - 11.2, jy / 11 + 5.7);
    const nG = T.detail(jx / 4.8 + 23, jy / 4.8 - 17);
    const nC = T.wob2(jx / 2.1 - 7.3, jy / 2.1 + 13.9);
    const rib = (.56 - Math.sqrt(nR * nR + .028)) * .21;
    const gully = (Math.sqrt(nG * nG + .022) - .56) * .082;
    const crag = (Math.sqrt(nC * nC + .035) - .55) * .026;
    v += mtn * (rib + gully + crag) * Math.min(1, v0 * 1.4) * coastFade;
  }
  // Hills away from the mountains: long swells, rounded hills on them, and small folds
  const roll = bare ? 0 : sampleGrid(T.rollGrid, wx, wy);
  if (roll > .001) {
    const ax = wx + 4 * T.wob(wx / 24, wy / 24), ay = wy + 4 * T.wob2(wx / 24, wy / 24), big = smooth(-.42, .5, T.detail(ax / 19 - 31.4, ay / 19 + 12.9)), hill = smooth(-.3, .55, T.wob(ax / 8.2 + 44.1, ay / 8.2 - 27.3));
    v += roll * (.55 * big + .5 * hill * (.35 + .65 * big) + .08 * T.wob2(ax / 4.2 + 8.8, ay / 4.2 - 35.2)) * coastFade;
  }
  // Gentle broad undulation on plains/lowlands + subtle micro character
  const nF = T.wob2(wx / 3.4, wy / 3.4);
  v += (.004 + .007 * mtn) * nF * Math.min(1, v0 * 2.5) * coastFade;
  if (v <= 0) return 0;
  // Smooth sub-cell river V-trough so contours bend & V cleanly upstream right on drawn rivers
  const { bw, map } = riverBucketsOf(T);
  const b = map.get(Math.floor(wy / RIV_BS) * bw + Math.floor(wx / RIV_BS));
  if (b) {
    let best = RIV_TROUGH, bestS = 0;
    for (let j = 0; j < b.length; j += 2) {
      const R = T.rivers[b[j]], k = b[j + 1];
      const d = segDist(wx, wy, R.x[k - 1], R.y[k - 1], R.x[k], R.y[k]) - R.w[k] * .5;
      if (d < best) { best = d; bestS = R.size; }
    }
    if (best < RIV_TROUGH) {
      const dPos = Math.max(0, best);
      const u = clamp((Math.sqrt(dPos * dPos + .36) - .6) / (RIV_TROUGH - .6), 0, 1);
      const rwNorm = clamp(Math.log1p(bestS) / 3.2, 0, 1);
      const t = (1 - u) * (1 - u);
      v *= 1 - (.08 + .06 * rwNorm) * t;
    }
  }
  return Math.max(0, v);
}

// Plants keep their place while you zoom. Each step in may halve the spacing: every old plant stays
// and new ones fill the gaps. Where the step is held instead, the plants simply grow.
const PLANT_STEP = [0, 1, 2, 3, 3, 4, 5, 6, 7, 8, 9, 10, 11, 11, 11, 11], PLANT_PX = 11.5, plantStep = z => PLANT_STEP[clamp(z, 0, 15)];
const plantGap = z => PLANT_PX / S0 / 2 ** plantStep(z);   // miles between plants
// Far out a tree is a symbol. As towns come into view it shrinks to fit the houses, and from there on it grows with them
const PLANT_TALL = { 7: 23, 8: 20, 9: 17, 10: 14, 11: 15, 12: 22, 13: 42, 14: 80, 15: 150 };
const plantSize = (gap, z) => PLANT_TALL[z] || clamp(gap * (gap < 14 ? 1.22 : 1), 13, 150);
function plantIn(seed, step, i, j) {               // the one plant in this square, as [x, y, chance, hash]
  const st = PLANT_PX / S0;
  for (let l = 0; l <= step; l++) {                // the oldest plant standing in the square wins
    const d = step - l, I = i >> d, J = j >> d, g = st / 2 ** l, x = (I + .1 + .8 * hash01(seed + l * 5, I, J)) * g, y = (J + .1 + .8 * hash01(seed + l * 5 + 1, I, J)) * g, G2 = st / 2 ** step;
    if (Math.floor(x / G2) !== i || Math.floor(y / G2) !== j) continue;
    return [x, y, hash01(seed + l * 5 + 2, I, J), hash3(seed + l * 5 + 3, I, J)];
  }
  return null;
}

// Fill an n by n grid, M points of margin, from a function that is smooth over 'fine' miles. Close up, that is many points apart:
// work out every 2nd, 4th or 8th and curve between them. The coarse points sit on the same places in every tile, so tiles still meet
function smoothField(n, M, h, fine, fn) {
  let k = 8; while (k > 1 && k * h > fine) k >>= 1; const A = new Float32Array(n * n);
  if (k === 1) { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) A[j * n + i] = fn(i - M, j - M); return A; }
  const lo = Math.floor(-M / k) - 1, m = Math.floor((n - 1 - M) / k) + 3 - lo, C = new Float32Array(m * m), R = new Float32Array(m * n), W = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) C[j * m + i] = fn((i + lo) * k, (j + lo) * k);
  for (let q = 0; q < k; q++) { const t = q / k, u = t * t, v = u * t; W.push([(-v + 2 * u - t) / 2, (3 * v - 5 * u + 2) / 2, (-3 * v + 4 * u + t) / 2, (v - u) / 2]); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const c = Math.floor((i - M) / k), w = W[i - M - c * k], o = j * m + c - lo; R[j * n + i] = w[0] * C[o - 1] + w[1] * C[o] + w[2] * C[o + 1] + w[3] * C[o + 2]; }
  for (let j = 0; j < n; j++) { const c = Math.floor((j - M) / k), w = W[j - M - c * k], o = (c - lo) * n; for (let i = 0; i < n; i++) A[j * n + i] = w[0] * R[o - n + i] + w[1] * R[o + i] + w[2] * R[o + n + i] + w[3] * R[o + 2 * n + i]; }
  return A;
}
// Painted in steps: each `yield` is a place to stop until the next frame
function* paintTile(world, z, tx, ty, dpr, mode3d, turn = 0) {
  const c = document.createElement('canvas'); c.width = c.height = Math.round(TILE * dpr);
  const g = c.getContext('2d'), s = S0 * 2 ** z, T = world.T, ox = tx * TILE / s, oy = ty * TILE / s, span = TILE / s;
  g.scale(dpr, dpr); g.fillStyle = INK.paper; g.fillRect(0, 0, TILE, TILE); g.lineCap = g.lineJoin = 'round';
  if (ox > WW || oy > WH || ox + span < 0 || oy + span < 0) { g.fillStyle = INK.sea; g.fillRect(0, 0, TILE, TILE); return c; }
  const X = x => (x - ox) * s, Y = y => (y - oy) * s;
  const wash = INK.ground && washFor(world), spread = c => { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low'; g.drawImage(c, X(0), Y(0), WW * s, WH * s); };

  // the streets of towns in view take a while to lay out, so do them one at a time
  for (const q of world.towns) { const K = TOWN_KINDS[q.kind], m = K.r * 2.4 + 200 / s; if (s <= 60 && K.r * s <= 16 || q.x < ox - m || q.y < oy - m || q.x > ox + span + m || q.y > oy + span + m) continue; const C = yield* growCity(world, q); if (s > SOLID_TOWN && !C.solids) { citySolids(C, q, world.doc.params.theme, T); yield; } }

  // --- shoreline field on a 4px lattice with a margin for the ripple lines
  const Q = 4, M = 7, n = TILE / Q + 1 + M * 2, F = new Float32Array(n * n); let anyW = false, anyL = false;
  const calm = smoothField(n, M, Q / s, .12, (i, j) => sampleGrid(T.shore, ox + i * Q / s, oy + j * Q / s));
  yield; for (let j = 0; j < n; j++, j % 40 || (yield)) for (let i = 0; i < n; i++) { const wx = ox + (i - M) * Q / s, wy = oy + (j - M) * Q / s; const out = wx < 0 || wy < 0 || wx > WW || wy > WH; const v = out ? (world.doc.params.landmass === 'inland' ? sampleGrid(T.shore, wx, wy) : -.05) : shoreNear(T, wx, wy, 5 / s, Q / s, calm[j * n + i]); F[j * n + i] = v; if (v < 0) anyW = true; else anyL = true; }
  const iso = (A, lev, below, fn) => {          // marching squares on the visible part
    for (let j = M; j < n - M - 1; j++) for (let i = M; i < n - M - 1; i++) {
      const a = A[j * n + i] - lev, b = A[j * n + i + 1] - lev, d = A[(j + 1) * n + i] - lev, e = A[(j + 1) * n + i + 1] - lev;
      const k = (a < 0 ? 1 : 0) | (b < 0 ? 2 : 0) | (e < 0 ? 4 : 0) | (d < 0 ? 8 : 0); if (k === 0 || (k === 15 && !below)) continue;
      const x = (i - M) * Q, y = (j - M) * Q; if (k === 15) { below.rect(x, y, Q, Q); continue; }
      const p = [[x, y, a], [x + Q, y, b], [x + Q, y + Q, e], [x, y + Q, d]], poly = [], cut = [];
      for (let q = 0; q < 4; q++) { const u = p[q], v = p[(q + 1) % 4]; if (u[2] < 0) poly.push(u); if ((u[2] < 0) !== (v[2] < 0)) { const t = u[2] / (u[2] - v[2]), m = [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; poly.push(m); cut.push(m); } }
      if (below) { poly.forEach((m, q) => q ? below.lineTo(m[0], m[1]) : below.moveTo(m[0], m[1])); below.closePath(); }
      if (fn) for (let q = 0; q + 1 < cut.length; q += 2) fn(cut[q], cut[q + 1]);
    }
  };
  const linesOf = (A, lev) => { const p = new Path2D(); iso(A, lev, null, (a, b) => { p.moveTo(a[0], a[1]); p.lineTo(b[0], b[1]); }); return p; };

  yield; if (wash && anyL) spread(wash.land);
  // --- woods: a toned patch with a drawn edge, so they read as woods at any zoom
  if (anyL) {
    const W = smoothField(n, M, Q / s, .045, (i, j) => .5 - woodAt(T, ox + i * Q / s, oy + j * Q / s)), any = W.some(v => v < 0);
    if (any) { const p = new Path2D(); iso(W, 0, p, null); g.fillStyle = INK.woods; g.globalAlpha = wash ? .6 : 1; g.fill(p); g.globalAlpha = wash ? .5 : .4; g.strokeStyle = INK.ink; g.lineWidth = s < 2 ? .7 : 1.1; if (s > 1.2) g.stroke(linesOf(W, 0)); g.globalAlpha = 1; }
    if (s > 60) for (const q of world.towns) { const m = TOWN_KINDS[q.kind].r * 1.4; if (q.x < ox - m || q.y < oy - m || q.x > ox + span + m || q.y > oy + span + m) continue; const A = getCity(world, q); for (const o of [A.outline, A.port && A.port.ground]) { if (!o) continue; g.beginPath(); o.forEach((p, i) => i ? g.lineTo(X(q.x + p[0]), Y(q.y + p[1])) : g.moveTo(X(q.x + p[0]), Y(q.y + p[1]))); g.closePath(); g.fillStyle = INK.street || INK.paper; g.fill(); } }
    if (wash && wash.snow) spread(wash.snow);
  }

  yield;
  // --- whole-map topographic contour lines: take over early from symbolic mountain icons,
  // with smooth octave fade-in of intermediate intervals as you zoom deeper
  if (!mode3d && s > 5.5 && anyL) {
    const hills = world.towns.filter(q => { const R = TOWN_KINDS[q.kind].r, m = R * 1.7; return R * s > 16 && q.x + m > ox && q.y + m > oy && q.x - m < ox + span && q.y - m < oy + span; }).map(q => [q, getCity(world, q)]); yield;
    const E = smoothField(n, M, Q / s, .09, (i, j) => { const x = ox + i * Q / s, y = oy + j * Q / s; let e = elevAt(T, x, y); for (const [q, C] of hills) e += hillOnly(C, x - q.x, y - q.y) * HILL_LINE; return e; });
    let lo = 1e9, hi = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const idx = j * n + i, v = F[idx] <= 0 ? 0 : Math.max(0, E[idx]);
      E[idx] = v; if (v < lo) lo = v; if (v > hi) hi = v;
    }
    g.strokeStyle = INK.ink;
    const a = smooth(5.5, 6.8, s) * .48;
    const u = clamp(Math.log2(s / 6), 0, 5), oct = Math.floor(u), sub = smooth(.15, .85, u - oct);
    yield; const step = .05 / 2 ** oct;                 // half-step: 250ft at s=6 -> 125ft at s=12 -> 62.5ft at s=24 -> 31ft at s=48 -> 15.5ft at s=96
    const k0 = Math.max(1, Math.floor(lo / step)), lines = [];
    // one walk over the squares, sorting each piece of line to the height it belongs to
    for (let j = M; j < n - M - 1; j++, j % 24 || (yield)) for (let i = M; i < n - M - 1; i++) {
      const o = j * n + i, a = E[o], b = E[o + 1], d = E[o + n], e = E[o + n + 1], top = Math.max(a, b, d, e), x = (i - M) * Q, y = (j - M) * Q;
      for (let k = Math.max(k0, Math.floor(Math.min(a, b, d, e) / step)); k * step <= top; k++) {
        const l = k * step, p = [[x, y, a - l], [x + Q, y, b - l], [x + Q, y + Q, e - l], [x, y + Q, d - l]], cut = [];
        for (let q = 0; q < 4; q++) { const u = p[q], v = p[(q + 1) % 4]; if ((u[2] < 0) !== (v[2] < 0)) { const t = u[2] / (u[2] - v[2]); cut.push(u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t); } }
        if (!cut.length) continue; const P = lines[k] || (lines[k] = new Path2D()); for (let q = 0; q + 3 < cut.length; q += 4) { P.moveTo(cut[q], cut[q + 1]); P.lineTo(cut[q + 2], cut[q + 3]); }
      }
    }
    for (let k = k0, l = k * step; l < hi; k++, l += step) {
      if (k & 1) {
        if (sub < .02) continue;
        g.globalAlpha = a * .52 * sub; g.lineWidth = .65;
      } else if ((k & 7) === 0) {
        g.globalAlpha = a; g.lineWidth = 1.25;
      } else {
        g.globalAlpha = a * .58; g.lineWidth = .7;
      }
      if (lines[k]) g.stroke(lines[k]);
    }
    g.globalAlpha = 1;
  }

  const roads = s > 14 ? world.roads : world.roads.map(R => R.plain || R);   // switchbacks only show up close
  const seg = (R, pad, fn) => {                  // visit runs of a polyline that touch this tile
    const m = pad / s; if (R.box[0] > ox + span + m || R.box[2] < ox - m || R.box[1] > oy + span + m || R.box[3] < oy - m) return; let st = -1;
    for (let k = 1; k <= R.x.length; k++) {
      const vis = k < R.x.length && !(Math.max(R.x[k], R.x[k - 1]) < ox - m || Math.min(R.x[k], R.x[k - 1]) > ox + span + m || Math.max(R.y[k], R.y[k - 1]) < oy - m || Math.min(R.y[k], R.y[k - 1]) > oy + span + m);
      if (vis && st < 0) st = k - 1; if (!vis && st >= 0) { fn(st, k - 1); st = -1; }
    }
  };
  const curve = (R, a, b) => { g.beginPath(); g.moveTo(X(R.x[a]), Y(R.y[a])); for (let k = a + 1; k < b; k++) g.quadraticCurveTo(X(R.x[k]), Y(R.y[k]), X((R.x[k] + R.x[k + 1]) / 2), Y((R.y[k] + R.y[k + 1]) / 2)); g.lineTo(X(R.x[b]), Y(R.y[b])); };
  // the piece of a river's curve around points a to b; pieces always lie on the same curve, so they join up
  const bend = (R, a, b, last) => { a = Math.max(1, a); g.beginPath(); if (a === 1) g.moveTo(X(R.x[0]), Y(R.y[0])); else g.moveTo(X((R.x[a - 1] + R.x[a]) / 2), Y((R.y[a - 1] + R.y[a]) / 2)); for (let k = a; k <= b; k++) { const z = k === last - 1; g.quadraticCurveTo(X(R.x[k]), Y(R.y[k]), X(z ? R.x[last] : (R.x[k] + R.x[k + 1]) / 2), Y(z ? R.y[last] : (R.y[k] + R.y[k + 1]) / 2)); } };
  // --- rivers: banks first, water after the sea so mouths stay open
  const minFlow = s < .4 ? 3.2 : s < .9 ? 1.9 : s < 2 ? 1.2 : 0, rivers = T.rivers.filter(R => R.size > minFlow);
  const rw = (R, k) => Math.max(R.w[k] * s, clamp((.35 + R.w[k] * 7) * (.75 + Math.log2(1 + s) * .28), .6, 4));
  // near its mouth a river takes on the color of the sea it is about to join
  const mouthOf = R => { const n = R.x.length - 1; let k = n; while (k > 0 && shoreAt(T, R.x[k], R.y[k]) < 0) k--; if (k === n || !k) return null; let c = INK.sea; if (wash) { const x = clamp(Math.floor(R.x[k + 1] / WW * wash.sea.width), 0, wash.sea.width - 1), y = clamp(Math.floor(R.y[k + 1] / WH * wash.sea.height), 0, wash.sea.height - 1), id = x + ',' + y, kept = wash.mouths || (wash.mouths = new Map()); c = kept.get(id); if (!c) { const d = wash.sea.getContext('2d').getImageData(x, y, 1, 1).data; kept.set(id, c = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('')); } } return { d: R.d[k], c, l: clamp(R.w[k] * 14, 60 / s, 9) }; };
  const riverPass = (inner, sea) => { for (const R of rivers) { let mouth; seg(R, 20 + s * 2.5, (a, b) => { if (mouth === undefined) mouth = inner && !sea ? mouthOf(R) : null; const last = R.x.length - 1; a = Math.max(0, a - 1); b = Math.min(last, b + 1); for (let k = a - a % 4; k < b; k += 4) {
    const e = k + 4, w = rw(R, Math.min(R.x.length - 1, k + 2)); if (inner && w < 3) continue; g.lineWidth = inner ? w - 2.4 : w; g.strokeStyle = sea || (inner ? INK.river : INK.ink);
    if (!mouth || R.d[Math.min(last, e)] < mouth.d - mouth.l) { bend(R, k - 1, Math.min(last - 1, e - 1), last); g.stroke(); continue; }
    // the color runs along the river, one bend at a time
    for (let i = Math.max(1, k); i < Math.min(last, e); i++) {
      const col = d => mixCol(INK.river, mouth.c, smooth(mouth.d - mouth.l, mouth.d, d)), o = i === 1 ? 0 : .5, z = i === last - 1 ? 1 : .5, mid = (A, f) => f === 0 ? A[0] : lerp(A[i - 1], A[i], f), end = A => lerp(A[i], A[i + 1], z);
      const x0 = X(mid(R.x, o)), y0 = Y(mid(R.y, o)), x1 = X(end(R.x)), y1 = Y(end(R.y)), d0 = mid(R.d, o), d1 = end(R.d);
      if (Math.hypot(x1 - x0, y1 - y0) < 1) g.strokeStyle = col(d1); else { const G = g.createLinearGradient(x0, y0, x1, y1); for (let f = 0; f <= 8; f++) G.addColorStop(f / 8, col(lerp(d0, d1, f / 8))); g.strokeStyle = G; }
      bend(R, i, i, last); g.stroke();
    }
  } }); } };
  yield; if (anyL) riverPass(false);
  let seaShape = null;

  // --- sea, ripples, coast
  if (anyW) {
    const sea = new Path2D(), D = new Float32Array(n * n).fill(1e3); g.fillStyle = INK.sea;
    if (!anyL) { if (wash) spread(wash.sea); else g.fillRect(0, 0, TILE, TILE); } else {
      iso(F, 0, sea, null); g.fill(sea); if (wash) { g.save(); g.clip(sea); spread(wash.sea); g.restore(); }
      for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i, v = F[q]; if (v >= 0) { D[q] = -2; continue; } for (const o of [1, -1, n, -n]) if (F[q + o] >= 0) D[q] = Math.min(D[q], Q * v / (v - F[q + o])); }
      for (let q = n + 1; q < n * n - n - 1; q++) if (D[q] > 0) D[q] = Math.min(D[q], Math.max(0, D[q - 1]) + Q, Math.max(0, D[q - n]) + Q, Math.max(0, D[q - n - 1]) + Q * 1.41, Math.max(0, D[q - n + 1]) + Q * 1.41);
      for (let q = n * n - n - 2; q > n; q--) if (D[q] > 0) D[q] = Math.min(D[q], Math.max(0, D[q + 1]) + Q, Math.max(0, D[q + n]) + Q, Math.max(0, D[q + n + 1]) + Q * 1.41, Math.max(0, D[q + n - 1]) + Q * 1.41);
      g.strokeStyle = INK.ink; [[6, .5, .9], [11.5, .3, .8], [18, .16, .8]].forEach(q => { g.globalAlpha = q[1]; g.lineWidth = q[2]; g.stroke(linesOf(D, q[0])); }); g.globalAlpha = 1;
      g.lineWidth = s < 1 ? 1.5 : 2; g.stroke(linesOf(F, 0)); seaShape = sea;
    }
    yield;
    // a few ships, serpents and wave marks at sea
    const gp = 92, px = gp / s;
    for (let j = Math.floor((oy - px) / px); j <= (oy + span + px) / px; j++) for (let i = Math.floor((ox - px) / px); i <= (ox + span + px) / px; i++) {
      const h = hash01(z * 131 + 7, i, j), x = (i + .2 + .6 * hash01(z + 900, i, j)) * px, y = (j + .2 + .6 * hash01(z + 901, i, j)) * px; if (h > .62 || x < 0 || y < 0 || x > WW || y > WH) continue;
      let deep = true; for (const o of [[0, 0], [26, 0], [-26, 0], [0, 22], [0, -26]]) if (shoreAt(T, x + o[0] / s, y + o[1] / s, 6 / s) > -.008) { deep = false; break; } if (!deep) continue;
      const open = T.water[cellAt(x, y)] === 1, k = open && h < .035 && s < 60 ? 'ship' : open && h < .055 && s < 12 ? 'serpent' : open && h < .065 && s < 12 ? 'whirl' : 'wave'; g.globalAlpha = k === 'wave' ? .45 : .9; stamp(g, glyph(k, i & 3, k === 'wave' ? 15 : 30, dpr), X(x), Y(y)); g.globalAlpha = 1;
    }
  }
  if (!anyL) { drawRoads(true); if (s > 60) for (const q of world.towns) if (q.port && q.x > ox - 3 && q.y > oy - 3 && q.x < ox + span + 3 && q.y < oy + span + 3) yield* drawCity(g, world, q, X(q.x), Y(q.y), s, dpr, mode3d); if (!mode3d) { yield* drawBridgesFlat(g, world, s, ox, oy, span); yield* drawSitesFlat(g, world, s, ox, oy, span); } return c; }
  yield; riverPass(true);
  // past the shore it is all sea: the same water as around it, over the ripples and the coast line
  if (seaShape && rivers.some(R => R.box[0] < ox + span + 1 && R.box[2] > ox - 1 && R.box[1] < oy + span + 1 && R.box[3] > oy - 1)) {
    let water = INK.sea; if (wash) { water = g.createPattern(wash.sea, 'no-repeat'); water.setTransform(new DOMMatrix([WW * s / wash.sea.width, 0, 0, WH * s / wash.sea.height, X(0), Y(0)])); }
    g.save(); g.clip(seaShape); riverPass(true, water); g.restore();
  }

  yield;
  // --- trees, hills, mountains: jittered grid, drawn back to front
  const list = [], fights = world.fights.size > 0, theme = world.doc.params.theme, old = world.doc.params.age > 62, tseed = T.seed ^ (z * 7919);
  const towns = world.towns.filter(q => { const m = TOWN_KINDS[q.kind].r * 1.4 + 40 / s; return q.x > ox - m && q.y > oy - m && q.x < ox + span + m && q.y < oy + span + m; });
  const sites = s > SOLID_SITE ? world.doc.pois.filter(q => hasSite(q) && q.x > ox - 1 && q.y > oy - 1 && q.x < ox + span + 1 && q.y < oy + span + 1) : [];
  const yards = s > SOLID_SITE ? towns.filter(q => q.port).map(q => { const Y = getCity(world, q).yard; return Y && [q.x + Y.x - Y.u[0] * .02, q.y + Y.y - Y.u[1] * .02, .1]; }).concat(towns.filter(q => q.port).map(q => { const Y = getCity(world, q).port; return Y && [q.x + Y.x - Y.u[0] * .05, q.y + Y.y - Y.u[1] * .05, Y.w + .06]; })).filter(Boolean) : [];
  const built = (x, y) => yards.some(q => dist(x, y, q[0], q[1]) < q[2]) || towns.some(q => dist(x, y, q.x, q.y) < Math.max(TOWN_KINDS[q.kind].r * 1.18, 8 / s)) || sites.some(q => dist(x, y, q.x, q.y) < SITE_R * 1.25);
  // Roads, cottages and fields that plants and hills must keep clear of, sorted into 48px squares
  const BK = 48, blocks = new Map(), fields = [];
  const block = (x0, y0, x1, y1, r) => { for (let j = Math.max(-5, Math.floor((Math.min(y0, y1) - r) / BK)); j <= Math.min(13, Math.floor((Math.max(y0, y1) + r) / BK)); j++) for (let i = Math.max(-5, Math.floor((Math.min(x0, x1) - r) / BK)); i <= Math.min(13, Math.floor((Math.max(x0, x1) + r) / BK)); i++) { const k = j * 64 + i, l = blocks.get(k); l ? l.push([x0, y0, x1, y1, r]) : blocks.set(k, [[x0, y0, x1, y1, r]]); } };
  const roadW = k => s > 14 ? Math.max(k === 'road' ? 4.6 : 3.2, (k === 'road' ? .024 : .015) * s) : 4;
  if (s > 2) {
    for (const R of roads) if (R.k !== 'sea') seg(R, 200 + (s > 14 ? s * 2 : 0), (a, b) => {
      a = Math.max(0, a - 2); b = Math.min(R.x.length - 1, b + 2); const w = roadW(R.k) / 2, n = s > 14 ? 6 : 1; let px = X(R.x[a]), py = Y(R.y[a]);
      for (let k = a + 1; k <= b; k++) {           // follow the same rounded curve that is drawn
        const sx = px, sy = py, cx = X(R.x[k]), cy = Y(R.y[k]), ex = k < b ? (cx + X(R.x[k + 1])) / 2 : cx, ey = k < b ? (cy + Y(R.y[k + 1])) / 2 : cy;
        for (let q = 1; q <= n; q++) { const t = q / n, u = 1 - t, x = u * u * sx + 2 * u * t * cx + t * t * ex, y = u * u * sy + 2 * u * t * cy + t * t * ey; block(px, py, x, y, w); px = x; py = y; }
      }
    });
    for (const q of world.towns) {
      const K = TOWN_KINDS[q.kind], m = K.r * 2.4 + 200 / s; if (K.r * s <= 16 || q.x < ox - m || q.y < oy - m || q.x > ox + span + m || q.y > oy + span + m) continue; const C = getCity(world, q);
      for (const a of C.approach) for (let k = 1; k < a.pts.length; k++) block(X(q.x + a.pts[k - 1][0]), Y(q.y + a.pts[k - 1][1]), X(q.x + a.pts[k][0]), Y(q.y + a.pts[k][1]), roadW(a.k) / 2);
      for (const b of C.buildings) if (b.far || dist(0, 0, b.m[0], b.m[1]) > K.r * .8) for (let k = 0; k < b.p.length; k++) { const u = b.p[k], v = b.p[(k + 1) % b.p.length]; block(X(q.x + u[0]), Y(q.y + u[1]), X(q.x + v[0]), Y(q.y + v[1]), 2); }
      for (const f of C.farms) { const p = f.p.map(v => [X(q.x + v[0]), Y(q.y + v[1])]); fields.push(p); for (let k = 0; k < p.length; k++) { const v = p[(k + 1) % p.length]; block(p[k][0], p[k][1], v[0], v[1], 1); } }
    }
  }
  yield;
  // does a drawing of this size, standing here, touch any of them?
  const clash = (wx, wy, sz, wide) => {
    const x = X(wx), y = Y(wy), r = sz * wide;
    for (const py of [y - r * .6, y - sz * .5, y - sz * .9 + r * .4]) { const l = blocks.get(Math.floor(py / BK) * 64 + Math.floor(x / BK)); for (const dx of [0, -BK, BK]) { const m = dx ? blocks.get(Math.floor(py / BK) * 64 + Math.floor((x + dx) / BK)) : l; if (m) for (const b of m) if (segDist(x, py, b[0], b[1], b[2], b[3]) < b[4] + r) return true; } }
    return fields.some(p => inPoly(p, x, y)) || (s > 30 && built(wx, wy - sz * .9 / s));
  };
  const scatter = (gp, pad, salt, fn) => { const st = gp / s, m = pad / s; for (let j = Math.floor((oy - m) / st); j <= (oy + span + m) / st; j++) for (let i = Math.floor((ox - m) / st); i <= (ox + span + m) / st; i++) { const x = (i + .5 + (hash01(salt, i, j) - .5) * .8) * st, y = (j + .5 + (hash01(salt + 1, i, j) - .5) * .8) * st; if (x < 0 || y < 0 || x >= WW || y >= WH) continue; fn(x, y, hash01(salt + 2, i, j), hash3(salt + 3, i, j)); } };
  const fuzzy = (x, y, h) => cellAt(x + ((h & 255) / 255 - .5) * 7, y + (((h >> 8) & 255) / 255 - .5) * 7);
  const land = (x, y, m) => shoreAt(T, x, y, 6 / s) > (m || .002);
  const bankW = s < .9 ? .12 : s < 3 ? .06 : 0;
  if (!mode3d && s < 6.5) {
    const fade = 1 - smooth(5.2, 6.5, s), mg = Math.max(26, 3.2 * s), msalt = s > 26 / 3.2 ? T.seed + 50 : tseed + 50;
    // far out, painted heights are drawn smaller and closer together, so that a short stroke still shows
    const mine = i => s < 1 && T.paint && T.paint[i] > 23, few = k => { const q = k * .5; if (s < 1 && T.paint) scatter(q, q * 2.2, tseed + 55, (x, y, p, h) => { const i = cellAt(x, y), r = T.relief[i]; if (!mine(i) || !r || !land(x, y, .006) || r === 1 && p > .7) return; list.push([y, r === 2 ? 'peak' : 'hill', h & 3, r === 2 ? k * (.85 + p * .3) : k * .62, x, fade]); }); }; few(mg);
    scatter(mg, mg * 4.4, msalt, (x, y, p, h) => { const i = cellAt(x, y); if (T.relief[i] !== 2 || mine(i) || !land(x, y, .006)) return; const big = peakBig(T, x, y, p); if (s > 3 && clash(x, y, mg * 1.15 * big, .2)) return; list.push([y, 'peak', h & 3, mg * 1.15 * big, x, fade]); });
    const hg = Math.max(20, 1.9 * s); scatter(hg, hg * 1.5, (s > 20 / 1.9 ? T.seed : tseed) + 60, (x, y, p, h) => { const i = cellAt(x, y); if (T.relief[i] !== 1 || mine(i) || p > .62 || !land(x, y, .006) || built(x, y) || clash(x, y, hg * .5, .7)) return; list.push([y, 'hill', h & 3, hg * .95, x, fade]); });
  }
  const step = plantStep(z), gap = plantGap(z), tz = plantSize(gap * s, z), pm = tz * (1.4 + (s > SOLID_SITE && !mode3d ? Math.hypot(SUN.dx, SUN.dy) * 1.2 : 0)) / s, roomy = gap * s > 14 ? 1.5 : 1;   // roomy: bigger plants, so show a larger share of them
  for (let J = Math.floor((oy - pm) / gap); J <= (oy + span + pm) / gap; J++, J % 8 || (yield)) for (let I = Math.floor((ox - pm) / gap); I <= (ox + span + pm) / gap; I++) {
    const q = plantIn(T.seed + 70, step, I, J) || [(I + .5) * gap, (J + .5) * gap, hash01(T.seed + 69, I, J), hash3(T.seed + 68, I, J)], [x, y, p, h] = q; if (x < 0 || y < 0 || x >= WW || y >= WH) continue;
    const c = cellAt(x, y), i = fuzzy(x, y, h), r = T.relief[c]; let b = T.biome[i]; if (T.water[i]) b = T.biome[c]; if (b < 2) continue; let k = null, sz = tz; const v = h >>> 5;
    const wood = woodAt(T, x, y);
    if (wood > .53) {
      if (!isWood(b)) b = isWood(T.biome[c]) ? T.biome[c] : T.temp[c] < .44 ? B.TAIGA : B.FOREST; const trees = (TREE_GLYPHS[theme] || {})[b];
      if (p < (b === B.JUNGLE ? .95 : .86) * (r ? .75 : 1)) k = trees ? trees[v % trees.length] : b === B.TAIGA ? 'conifer' : b === B.JUNGLE ? (v % 5 < 2 ? 'palm' : 'leafy') : v % 6 ? 'leafy' : 'conifer';
    } else if (r === 2 && s < 6.5) continue;
    else if (b === B.DESERT && r !== 2) { if (p < .09 * roomy) { k = 'dune'; sz *= 1.4; } else if (p < .42) { k = 'sand'; sz *= .8; } else if (p < .44) k = 'cactus'; }
    else if (b === B.SWAMP) { if (p < .2 * roomy) k = 'reed'; else if (p < .5) { k = 'marsh'; sz *= .9; } else if (p < .55) k = 'dead'; }
    else if (b === B.SAVANNA) { if (p < .03 * roomy) k = v % 3 ? 'leafy' : 'palm'; else if (p < .2 * roomy) { k = 'tuft'; sz *= .8; } }
    else if (b === B.TUNDRA) { if (p < .06 * roomy) { k = 'tuft'; sz *= .6; } else if (p < .1 * roomy) { k = 'rock'; sz *= .6; } }
    else if (b === B.SNOW) { if (p < .1 * roomy) { k = 'drift'; sz *= 1.2; } else if (p < .11 * roomy) k = 'ice'; }
    else if (b === B.SPECIAL) { if (p < .4) { k = SPECIAL_GLYPHS[theme][v % 3]; if (p < .02) k = SPECIAL_GLYPHS[theme].at(-1); sz *= 1.12; } }
    else if (p < .008 * roomy) k = 'leafy'; else if (p < .1 * roomy) { k = 'tuft'; sz *= .6; }   // open grass
    if (!k && r === 2 && p > .95) k = 'rock';
    if (fights && world.fights.has(landCell(x, y))) { if (k === 'leafy' || k === 'conifer' || k === 'palm') { if (v % 3) k = 'dead'; } else if (p < .09 * roomy) { k = v % 5 ? 'stakes' : 'skull'; sz = tz * .8; } }
    k = seasonTree(k, v, T, i); if (!k && !INK.ground && p > .5 && p < .56 && snowAt(T, i) > .6) { k = 'drift'; sz *= .9; }
    if (!k || !land(x, y, Math.min(.004, .03 / s)) || built(x, y)) continue; if ((s > 14 ? T.riverEdge(x, y) : T.riverGap(x, y, bankW)) < 5 / s) continue;
    sz *= .85 + (h >>> 24) / 255 * .3; if (s > 2 && clash(x, y, k === 'tuft' || k === 'rock' || k === 'dune' || k === 'marsh' || k === 'drift' ? sz * .5 : sz, k === 'tuft' ? .4 : k === 'dune' || k === 'marsh' || k === 'drift' || k === 'rock' ? .8 : .34)) continue;
    list.push([y, k, v % 4, sz, x, 1, v]);
  }
  yield;
  // close up, trees are models
  let trees = null; if (s > SOLID_SITE && (!mode3d || grovesOn)) { trees = list.filter(q => TREE3D.has(q[1])); const rest = list.filter(q => !TREE3D.has(q[1])); list.length = 0; list.push(...rest); }
  const tc = Math.cos(turn), ts = Math.sin(turn), upright = (gl, x, y) => { if (!turn) return stamp(g, gl, x, y); g.save(); g.translate(x, y); g.rotate(-turn); stamp(g, gl, 0, 0); g.restore(); };
  list.sort((a, b) => (a[0] - b[0]) * tc + (a[4] - b[4]) * ts); let nth = 0; for (const q of list) { if (q[5] <= 0) continue; if (++nth % 250 === 0) { g.globalAlpha = 1; yield; } g.globalAlpha = q[5]; upright(glyph(q[1], q[2], q[3], dpr, old && q[1] === 'peak'), X(q[4]), Y(q[0])); } g.globalAlpha = 1;
  if (trees && trees.length) { if (mode3d) c.grove = keepGrove(z + '/' + tx + '/' + ty, trees, ox, oy, s); else groveFlat(g, trees, X, Y, dpr); }

  yield;
  // --- borders, roads, towns
  if (feat('factions')) hatchFronts(world, g, s, ox, oy, span, X, Y); if (s < 120 && feat('factions')) drawBorders(world, g, s, X, Y, seg, curve);
  drawRoads(false);
  // under a modelled bridge there is water, not road
  if (s > SOLID_TOWN) for (const B of bridgesIn(world, ox, oy, span)) { const h = B.l / 2 + 1 / s, w = .034, c = [[-h, -w], [h, -w], [h, w], [-h, w]].map(q => [X(B.x + B.u[0] * q[0] - B.u[1] * q[1]), Y(B.y + B.u[1] * q[0] + B.u[0] * q[1])]); g.save(); g.beginPath(); c.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.clip(); riverPass(true); g.restore(); }
  for (const q of towns) if (TOWN_KINDS[q.kind].r * s > 16) yield* drawCity(g, world, q, X(q.x), Y(q.y), s, dpr, mode3d);
  if (!mode3d) { yield* drawBridgesFlat(g, world, s, ox, oy, span); yield* drawSitesFlat(g, world, s, ox, oy, span); }
  return c;

  function drawRoads(seaOnly) {
    if (s < .34) return;
    for (const pass of s > 14 ? [0, 1] : [0]) for (const R of roads) {
      const sea = R.k === 'sea'; if (sea && !feat('ferries')) continue; if ((seaOnly && !sea) || (R.k === 'trail' && s < .75)) continue; if (sea && pass) continue;
      seg(R, 30 + (s > 14 ? s * 2 : 0), (a0, b0) => {
        a0 = Math.max(0, a0 - 2); b0 = Math.min(R.x.length - 1, b0 + 2);   // start well outside, so the curve is the same in every tile
        // leave the last stretch into a town to the town itself
        const near = s > 12 ? world.towns.filter(q => q.x > ox - 6 && q.x < ox + span + 6 && q.y > oy - 6 && q.y < oy + span + 6) : []; let st = -1; const put = (a, b) => {
          if (sea) { g.strokeStyle = INK.ink; g.globalAlpha = .7; g.lineWidth = 1.7; g.setLineDash([4, 6]); g.lineDashOffset = R.d[a] * s; curve(R, a, b); if (s > 14 && anyL) { if (seaShape) { g.save(); g.clip(seaShape); g.stroke(); g.restore(); } } else g.stroke(); g.setLineDash([]); g.globalAlpha = 1; return; }   // close up, ships stop at the shore
          const major = R.k === 'road';
          if (s > 14) { const w = Math.max(major ? 4.6 : 3.2, (major ? .024 : .015) * s); g.strokeStyle = pass ? INK.paper : INK.ink; g.lineWidth = pass ? w - 2 : w; curve(R, a, b); g.stroke(); }
          else { g.strokeStyle = INK.paper; g.lineWidth = 4; curve(R, a, b); g.globalAlpha = .7; g.stroke(); g.globalAlpha = 1; g.strokeStyle = INK.ink; g.lineWidth = major ? 1.7 : 1.1; g.setLineDash(major ? [7, 4] : [3, 4]); g.lineDashOffset = R.d[a] * s; curve(R, a, b); g.stroke(); g.setLineDash([]); }
        };
        if (!near.length || sea) return put(a0, b0);
        for (let k = a0; k <= b0 + 1; k++) { const hid = k > b0 || near.some(q => dist(R.x[k], R.y[k], q.x, q.y) < TOWN_KINDS[q.kind].r * 1.3); if (!hid && st < 0) st = k; if (hid && st >= 0) { cutTo(R, st, k - 1, near, put); st = -1; } }
      });
    }
  }
  function cutTo(R, a, b, near, put) {           // extend the run exactly to the town's ring
    const P = { x: [], y: [], d: [] }, push = (x, y, d) => { P.x.push(x); P.y.push(y); P.d.push(d); };
    const meet = (i, o) => { if (o < 0 || o >= R.x.length) return; for (const q of near) { const r = TOWN_KINDS[q.kind].r * 1.3, u = dist(R.x[i], R.y[i], q.x, q.y), v = dist(R.x[o], R.y[o], q.x, q.y); if (v < r && u >= r) { const t = (r - u) / (v - u); push(lerp(R.x[i], R.x[o], t), lerp(R.y[i], R.y[o], t), lerp(R.d[i], R.d[o], t)); return; } } };
    meet(a, a - 1); for (let k = a; k <= b; k++) push(R.x[k], R.y[k], R.d[k]); meet(b, b + 1);
    if (P.x.length > 1) { const keep = [R.x, R.y, R.d]; R.x = P.x; R.y = P.y; R.d = P.d; put(0, P.x.length - 1); [R.x, R.y, R.d] = keep; }
  }
}

function* drawCity(g, world, poi, cx, cy, s, dpr, mode3d) {
  const C = getCity(world, poi), reach = C.R * 2.4 * s; if (cx + reach < 0 || cy + reach < 0 || cx - reach > TILE || cy - reach > TILE) return;
  const poly = p => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(cx + q[0] * s, cy + q[1] * s) : g.moveTo(cx + q[0] * s, cy + q[1] * s)); g.closePath(); };
  const vis = (m, r) => { const x = cx + m[0] * s, y = cy + m[1] * s; return x > -r && y > -r && x < TILE + r && y < TILE + r; };
  const ruined = poi.ruined, theme = world.doc.params.theme; g.save(); g.lineJoin = 'round'; g.strokeStyle = INK.ink;
  // fields
  for (const f of C.farms) { const m = polyMid(f.p); if (!vis(m, .6 * s)) continue; poly(f.p); g.fillStyle = INK.farm ? INK.farm[Math.floor(hash01(21, Math.round(m[0] * 999), Math.round(m[1] * 999)) * INK.farm.length)] : INK.paper; g.fill(); g.lineWidth = s > 120 ? 1.2 : .8; g.globalAlpha = .75; g.stroke(); if (f.t && s > 34 && !ruined) { g.save(); g.clip(); g.globalAlpha = .42; g.lineWidth = .9; const st = Math.max(5, .011 * s), L2 = .42 * s * Math.max(1, C.R), ca = Math.cos(f.a), sa = Math.sin(f.a), mx = cx + m[0] * s, my = cy + m[1] * s; if (f.t === 2) g.setLineDash([2, 4]); g.beginPath(); const lim = Math.min(L2, 2600); for (let o = -lim; o < lim; o += st) { const px = mx - sa * o, py = my + ca * o; if (Math.abs((TILE / 2 - px) * -sa + (TILE / 2 - py) * ca) > TILE) continue; g.moveTo(px - ca * lim, py - sa * lim); g.lineTo(px + ca * lim, py + sa * lim); } g.stroke(); g.setLineDash([]); g.restore(); } g.globalAlpha = 1; }
  // approach roads
  const ways = C.walled ? C.approach : C.approach.concat(C.mains.map(m => ({ pts: m, k: 'trail' })));
  for (const pass of [0, 1]) for (const a of ways) { g.lineCap = pass ? 'round' : 'butt'; const w = Math.max(a.k === 'road' ? 4.6 : 3.2, (a.k === 'road' ? .024 : .015) * s); g.strokeStyle = pass ? INK.paper : INK.ink; g.lineWidth = pass ? w - 2 : w; g.beginPath(); a.pts.forEach((q, i) => i ? g.lineTo(cx + q[0] * s, cy + q[1] * s) : g.moveTo(cx + q[0] * s, cy + q[1] * s)); g.stroke(); }
  yield* townGround(g, C, poi, cx, cy, s); if (!mode3d) hillShade(g, C, cx, cy, s);
  if (C.avenue && s > 40 && s < 400) { g.lineCap = 'round'; for (const pass of [0, 1]) { const w = (C.wide - .012) * 2 * s; g.strokeStyle = pass ? INK.paper : INK.ink; g.globalAlpha = pass ? 1 : .8; g.lineWidth = pass ? w : w + clamp(s / 110, 1, 5); for (const l of C.avenue) { g.beginPath(); l.forEach((q, i) => i ? g.lineTo(cx + q[0] * s, cy + q[1] * s) : g.moveTo(cx + q[0] * s, cy + q[1] * s)); g.stroke(); } } g.globalAlpha = 1; }
  g.strokeStyle = INK.ink;
  if (s <= SOLID_TOWN) for (const b of C.bridges) { const w = Math.max(3, (b[4] || .024) * s); for (const p of [[INK.ink, w], [INK.paper, w - Math.max(1.6, .004 * s)]]) { g.strokeStyle = p[0]; g.lineWidth = p[1]; g.lineCap = 'butt'; g.beginPath(); g.moveTo(cx + b[0] * s, cy + b[1] * s); g.lineTo(cx + b[2] * s, cy + b[3] * s); g.stroke(); } if (s > 250) { g.strokeStyle = INK.ink; g.lineWidth = 1; const l = dist(b[0], b[1], b[2], b[3]), k = Math.round(l / .006), dx = (b[2] - b[0]) / l, dy = (b[3] - b[1]) / l; g.beginPath(); for (let i = 1; i < k; i++) { const x = cx + lerp(b[0], b[2], i / k) * s, y = cy + lerp(b[1], b[3], i / k) * s; g.moveTo(x + dy * w * .4, y - dx * w * .4); g.lineTo(x - dy * w * .4, y + dx * w * .4); } g.stroke(); } }
  g.strokeStyle = INK.ink; g.lineCap = 'round';
  // the trading port: paved ground behind the quay, and from afar the long docks as well
  if (C.port) { const Y = C.port, P = (a, c) => [Y.x + Y.u[0] * a - Y.u[1] * c, Y.y + Y.u[1] * a + Y.u[0] * c], box = (a0, a1, c0, c1) => { poly([P(a0, c0), P(a1, c0), P(a1, c1), P(a0, c1)]); g.fillStyle = INK.paper; g.fill(); g.stroke(); }; if (s <= SOLID_TOWN) { g.lineWidth = .8; box(-.03, .026, -Y.w, Y.w); for (const c of Y.docks) box(.026, .15, c - .009, c + .009); box(.026, .125, Y.fish - .005, Y.fish + .005); } }
  // piers and moored ships
  if (s > 60 && s <= SOLID_TOWN) for (const p of C.piers) { if (!vis([p.x, p.y], .2 * s)) continue; const w = Math.max(2.4, .011 * s); for (const q of [[INK.ink, w], [INK.paper, w - Math.max(1.2, .003 * s)]]) { g.strokeStyle = q[0]; g.lineWidth = q[1]; g.lineCap = 'butt'; g.beginPath(); g.moveTo(cx + p.x * s, cy + p.y * s); g.lineTo(cx + p.x2 * s, cy + p.y2 * s); g.stroke(); } g.lineCap = 'round'; g.strokeStyle = INK.ink;
    if (p.ship && s > 160) { const a = Math.atan2(p.y2 - p.y, p.x2 - p.x), l = .026 * s; g.save(); g.translate(cx + lerp(p.x, p.x2, .62) * s - Math.sin(a) * .017 * s * p.ship, cy + lerp(p.y, p.y2, .62) * s + Math.cos(a) * .017 * s * p.ship); g.rotate(a); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-l, -l * .3); g.quadraticCurveTo(l * .3, -l * .42, l, 0); g.quadraticCurveTo(l * .3, l * .42, -l, l * .3); g.closePath(); g.fillStyle = INK.paper; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-l * .1, -l * .3); g.lineTo(-l * .1, l * .3); g.moveTo(l * .4, -l * .2); g.lineTo(l * .4, l * .2); g.stroke(); g.restore(); } }
  // parks
  if (s <= SOLID_TOWN) for (const p of C.parks) { const m = polyMid(p); if (!vis(m, .4 * s)) continue; if (s > 90) { const k = Math.max(9, .02 * s), R = Math.sqrt(Math.abs(polyArea(p))); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const x = m[0] + (i + hash01(8, i, j) * .7) * R * .13, y = m[1] + (j + hash01(9, i, j) * .7) * R * .13; if (hash01(poi.seed, i, j) < .6 && C.dry(x, y) && [[0, 0], [-.3, -.4], [.3, -.4], [0, -.9]].every(o => inPoly(p, x + o[0] * Math.min(k, 90) / s, y + o[1] * Math.min(k, 90) / s))) stamp(g, glyph(seasonTree(townTree(theme), Math.floor(hash01(10, i, j) * 40), world.T, cellAt(poi.x, poi.y)), (i + j) & 3, Math.min(k, 90), dpr), cx + x * s, cy + y * s); } } }
  // houses: solid blocks from afar, roofs close up
  const model = s > SOLID_TOWN, far = s < 260, batch = new Path2D(); g.lineWidth = clamp(s / 420, .7, 2);
  for (const b of C.buildings) {
    if (!vis(b.m, .05 * s)) continue;
    if (ruined && b.t < .4) { if (s > 200) { g.globalAlpha = .5; g.setLineDash([3, 4]); poly(b.p); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; } continue; }
    if (model) continue;
    if (far) { b.p.forEach((q, i) => i ? batch.lineTo(cx + q[0] * s, cy + q[1] * s) : batch.moveTo(cx + q[0] * s, cy + q[1] * s)); batch.closePath(); continue; }
    if (s > 420) { const o = .0022 * s; g.fillStyle = INK.ink; g.beginPath(); b.p.forEach((q, i) => i ? g.lineTo(cx + q[0] * s + o, cy + q[1] * s + o) : g.moveTo(cx + q[0] * s + o, cy + q[1] * s + o)); g.closePath(); g.globalAlpha = .85; g.fill(); g.globalAlpha = 1; }
    poly(b.p); g.fillStyle = b.shop ? INK.shop || INK.sea : INK.roofs ? raceRoof(poi, INK.roofs[Math.floor(hash01(22, Math.round(b.m[0] * 9999), Math.round(b.m[1] * 9999)) * INK.roofs.length)]) : INK.paper; g.fill(); g.lineWidth = clamp(s / (b.shop ? 300 : 420), .7, 3); g.stroke(); if (ruined) { g.lineWidth *= .7; g.beginPath(); g.moveTo(cx + b.p[0][0] * s, cy + b.p[0][1] * s); g.lineTo(cx + b.m[0] * s, cy + b.m[1] * s); g.lineTo(cx + b.p[2][0] * s, cy + b.p[2][1] * s); g.stroke(); continue; }
    roof(b);
    if (b.deco && s > 500) { const k = { steam: 'stack', magi: 'shard', norse: null, dark: null }[theme]; if (k) stamp(g, glyph(k, 1, clamp(.018 * s, 10, 70), dpr), cx + b.m[0] * s, cy + (b.m[1] + .004) * s); }
  }
  if (far && !model) { g.fillStyle = INK.roofs ? raceRoof(poi, INK.roofs[0]) : INK.ink; g.globalAlpha = ruined ? .45 : INK.roofs ? 1 : .88; g.fill(batch); if (INK.roofs && s > 110) { g.lineWidth = .6; g.stroke(batch); } g.globalAlpha = 1; }
  // the big buildings, then temple, castle and square
  if (!model) for (const k of C.marks) if (!k.own && vis(k.m, .12 * s)) {
    poly(k.p); if (s > 260) { g.save(); g.translate(.003 * s, .003 * s); g.fillStyle = INK.ink; g.globalAlpha = .8; g.fill(); g.restore(); } g.fillStyle = INK.paper; g.fill(); g.lineWidth = clamp(s / 170, 1.4, 4); if (ruined) g.setLineDash([6, 4]); g.stroke(); g.setLineDash([]);
    if (k.court) { poly(k.court); g.fillStyle = INK.street || INK.sea; g.fill(); g.lineWidth = clamp(s / 320, 1, 2.5); g.stroke(); }
    else if (s > 200) { g.lineWidth = 1.1; g.globalAlpha = .7; g.save(); poly(k.p); g.clip(); g.beginPath(); for (const v of k.p) { g.moveTo(cx + k.m[0] * s, cy + k.m[1] * s); g.lineTo(cx + v[0] * s, cy + v[1] * s); } if (k.kind === 'barracks' || k.kind === 'guild') { g.beginPath(); k.p.forEach((v, i) => { const x = cx + lerp(v[0], k.m[0], .12) * s, y = cy + lerp(v[1], k.m[1], .12) * s; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); } g.stroke(); g.restore(); g.globalAlpha = 1; }
  }
  if (!model && C.temple && vis(C.temple.m, .3 * s)) { poly(C.temple.p); g.fillStyle = INK.paper; g.fill(); g.lineWidth = clamp(s / 160, 1.4, 4); g.stroke(); if (s > 200) { const q = C.temple.p, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = (a, b) => { g.moveTo(cx + a[0] * s, cy + a[1] * s); g.lineTo(cx + b[0] * s, cy + b[1] * s); }; g.lineWidth = 1.2; g.beginPath(); l(mid(q[0], q[1]), mid(q[6], q[7])); l(mid(q[3], q[4]), mid(q[9], q[10])); g.stroke(); } }
  if (!model && C.castle && vis(C.castle.m, .5 * s)) {
    const K = C.castle; poly(K.wall); g.fillStyle = INK.paper; g.fill(); g.lineWidth = clamp(.009 * s, 2, 12); g.stroke(); if (s > 250) { g.strokeStyle = INK.paper; g.lineWidth *= .4; g.stroke(); g.strokeStyle = INK.ink; }
    for (const q of K.wall) tower(q, .013); if (K.gate) { const G = K.gate; g.strokeStyle = INK.paper; g.lineCap = 'butt'; g.lineWidth = clamp(.009 * s, 2, 12) + 2; g.beginPath(); g.moveTo(cx + (G.x - G.u[0] * .02) * s, cy + (G.y - G.u[1] * .02) * s); g.lineTo(cx + (G.x + G.u[0] * .02) * s, cy + (G.y + G.u[1] * .02) * s); g.stroke(); g.strokeStyle = INK.ink; for (const d of [-.023, .023]) tower([G.x + G.u[0] * d, G.y + G.u[1] * d], .009); } poly(K.keep); g.fillStyle = INK.paper; g.fill(); g.lineWidth = clamp(s / 130, 1.5, 5); g.stroke(); if (s > 200) { g.lineWidth = 1.2; g.beginPath(); const m = polyMid(K.keep); for (const q of K.keep) { g.moveTo(cx + m[0] * s, cy + m[1] * s); g.lineTo(cx + q[0] * s, cy + q[1] * s); } g.stroke(); } for (const q of K.keep) tower(q, .009);
  }
  // wall, towers, gates
  if (C.walled && !model) {
    const w = clamp(.011 * s, 1.8, 16), p = new Path2D(); for (const q of C.wall) { p.moveTo(cx + q[0] * s, cy + q[1] * s); p.lineTo(cx + q[2] * s, cy + q[3] * s); }
    g.lineCap = 'round'; g.lineWidth = w; if (ruined) g.setLineDash([w * 2.5, w * 2]); g.stroke(p); if (w > 5) { g.strokeStyle = INK.paper; g.lineWidth = w * .45; g.stroke(p); g.strokeStyle = INK.ink; } g.setLineDash([]);
    for (const q of C.towers) tower(q, .012);
    for (const q of C.gates) { const G = gateFace(C, q), a = Math.atan2(G.out[1], G.out[0]), k = Math.max(5, (q === C.front ? .056 : q.out ? .044 : .034) * s); g.save(); g.translate(cx + q[0] * s, cy + q[1] * s); g.rotate(a); g.fillStyle = INK.paper; g.fillRect(-k * .42, -k * .34, k * .84, k * .68); g.lineWidth = clamp(s / 200, 1.2, 4); for (const y of [-.5, .5]) { g.beginPath(); g.arc(0, y * k, k * .3, 0, 7); g.fillStyle = INK.paper; g.fill(); g.stroke(); } g.restore(); }
  }
  g.restore();
  if (model && !mode3d) { const extra = yield* townClutter(C, poi, cx, cy, s), all = citySolids(C, poi, theme, world.T); yield* drawSolidsFlat(g, extra.length ? all.concat(extra) : all, cx, cy, s, poi); }
  function tower(q, r) { const k = Math.max(2.2, r * s); g.beginPath(); g.arc(cx + q[0] * s, cy + q[1] * s, k, 0, 7); g.fillStyle = INK.paper; g.fill(); g.lineWidth = clamp(s / 200, 1.2, 4); g.stroke(); }
  function roof(b) {
    const p = b.p, pt = (q) => [cx + q[0] * s, cy + q[1] * s]; g.lineWidth = clamp(s / 800, .6, 1.4); g.beginPath();
    if (p.length !== 4) { const m = pt(b.m); for (const q of p) { const z = pt(q); g.moveTo(m[0], m[1]); g.lineTo(z[0], z[1]); } g.stroke(); return; }
    const o = dist(p[0][0], p[0][1], p[1][0], p[1][1]) > dist(p[1][0], p[1][1], p[2][0], p[2][1]) ? 0 : 1, A = p[o], Bq = p[(o + 1) % 4], E = p[(o + 2) % 4], F = p[(o + 3) % 4], l = (a, c, t) => [lerp(a[0], c[0], t), lerp(a[1], c[1], t)];
    const m1 = l(A, F, .5), m2 = l(Bq, E, .5), hip = b.t > .5 ? .22 : 0, r1 = pt(l(m1, m2, hip)), r2 = pt(l(m1, m2, 1 - hip)); g.moveTo(r1[0], r1[1]); g.lineTo(r2[0], r2[1]);
    if (hip) for (const q of [[A, r1], [F, r1], [Bq, r2], [E, r2]]) { const z = pt(q[0]); g.moveTo(z[0], z[1]); g.lineTo(q[1][0], q[1][1]); } g.stroke();
    if (s > 560) { g.globalAlpha = .55; g.beginPath(); const n = Math.round(clamp(dist(A[0], A[1], Bq[0], Bq[1]) * s / 5, 3, 16)); for (let k = 1; k < n; k++) { const t = k / n, a = pt(l(F, E, t)), c = pt(l(m1, m2, clamp(t, hip, 1 - hip))); g.moveTo(a[0], a[1]); g.lineTo(lerp(a[0], c[0], .8), lerp(a[1], c[1], .8)); } g.stroke(); g.globalAlpha = 1; }
  }
}

// ---------- 3D elevation relief renderer (WebGL heightfield + shader contours & ridgelines + 2D fallback) ----------
const TILT_DEFAULT = 36, TILT_MAX = 56;
class Tilt3D {
  constructor() {
    this.texC = document.createElement('canvas');
    this.texG = this.texC.getContext('2d');
    this.glC = document.createElement('canvas');
    this.gl = null;
    this.prog = null;
    this.cache = null;
    this.mesh = null;
    this.initGL();
  }
  initGL() {
    const gl = this.glC.getContext('webgl', { alpha: false, antialias: !LITE, depth: true, stencil: true, preserveDrawingBuffer: true });
    if (!gl) return;
    const hasDeriv = !!gl.getExtension('OES_standard_derivatives');
    const anisoExt = gl.getExtension('EXT_texture_filter_anisotropic')
      || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic')
      || gl.getExtension('MOZ_EXT_texture_filter_anisotropic');
    this.anisoExt = anisoExt;
    this.maxAniso = anisoExt ? Math.min(LITE ? 2 : 8, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4) : 0;

    const vsSrc = `
      attribute vec4 a_pos;
      attribute vec2 a_uv;
      attribute vec3 a_norm;
      attribute float a_clim;
      attribute float a_up;
      uniform vec2 u_hill;    // how many pixels a mile up is, and how high the middle of the view lies
      uniform vec4 u_view;
      uniform vec2 u_tilt;
      uniform float u_lift;
      uniform vec2 u_turn;
      uniform vec3 u_move;
      varying vec2 v_uv;
      varying vec3 v_norm;
      varying float v_elev;
      varying float v_up;
      varying float v_ridge;
      varying float v_depth;
      varying float v_clim;
      void main() {
        float F = u_view.z;
        float z = (a_pos.z + u_lift * (1.0 - exp(-a_pos.z / 0.32))) * u_view.w + (a_up - u_hill.y) * u_hill.x;
        vec2 g = a_pos.xy * u_move.z + u_move.xy;
        vec2 q = vec2(g.x * u_turn.x - g.y * u_turn.y, g.x * u_turn.y + g.y * u_turn.x);
        float depth = max(F * 0.14, F - q.y * u_tilt.x - z * u_tilt.y);
        float xc = q.x;
        float yc = q.y * u_tilt.y - z * u_tilt.x;
        float nearZ = F * 0.12;
        float farZ = F * 8.0;
        float a = (farZ + nearZ) / (farZ - nearZ);
        float b = (-2.0 * farZ * nearZ) / (farZ - nearZ);
        gl_Position = vec4(xc * F / (u_view.x * 0.5), -yc * F / (u_view.y * 0.5), a * depth + b, depth);
        v_uv = a_uv;
        v_norm = a_norm;
        v_elev = a_pos.z; v_up = a_pos.z + a_up * ${HILL_LINE.toFixed(3)};
        v_ridge = a_pos.w;
        v_depth = depth;
        v_clim = a_clim;
      }
    `;
    const fsSrc = (hasDeriv ? '#extension GL_OES_standard_derivatives : enable\n' : '') + `
      precision mediump float;
      uniform sampler2D u_tex;
      uniform float u_tiltFrac;
      uniform vec2 u_season;
      uniform vec3 u_sun;
      uniform float u_focal;
      uniform vec3 u_sea;
      uniform vec3 u_ink;
      uniform vec3 u_paper;
      uniform vec4 u_contour; // x: step, y: subFade, z: elevFadeLo (+10 for line-art themes), w: darkMode
      uniform vec3 u_stone;   // palette-harmonised mountain stone
      varying vec2 v_uv;
      varying vec3 v_norm;
      varying float v_elev; varying float v_up;
      varying float v_ridge;
      varying float v_depth;
      varying float v_clim;

      float contourBand(float v, float stepSz, float wLo, float wHi) {
        float c = v / stepSz;
        float d = abs(fract(c - 0.5) - 0.5);
        #ifdef GL_OES_standard_derivatives
          float fw = max(fwidth(c), 1e-4);
          // Anti-aliased ~1px screen-space line, fading smoothly if contours crowd on extreme cliffs
          float line = 1.0 - smoothstep(wLo, wHi, d / fw);
          float crowd = smoothstep(0.68, 0.24, fw);
          return line * crowd;
        #else
          return 1.0 - smoothstep(0.03, 0.08, d);
        #endif
      }

      void main() {
        vec4 tex = texture2D(u_tex, clamp(v_uv, 0.001, 0.999));
        vec3 n = normalize(v_norm);
        // Warm sunlight for classic cartographic hillshading
        vec3 L = normalize(u_sun);
        float ndl = dot(n, L);
        float delta = ndl - 0.55;
        float slope = clamp(1.0 - n.z, 0.0, 1.0);
        float isDark = u_contour.w;
        float isColor = u_contour.z > 5.0 ? 0.0 : 1.0;
        float elevLo = mod(u_contour.z, 5.0);
        vec3 col = tex.rgb;
        float lumT = dot(tex.rgb, vec3(0.30, 0.59, 0.11));

        // 0. Palette-matched mountain stone: the 2D map washes mountain ground toward grey rock;
        // in 3D, elevated ground takes on the theme's own stone tone, keeping the map's painted detail as luminance.
        float mtn = smoothstep(0.55, 1.45, v_elev) * isColor * u_tiltFrac;
        if (mtn > 0.003) {
          float lumS = max(0.08, dot(u_stone, vec3(0.30, 0.59, 0.11)));
          vec3 stone = u_stone * clamp(lumT / lumS, 0.55, 1.35);
          col = mix(col, stone, mtn * 0.82);
        }

        // 1. Directional slope hillshading that keeps the local palette hue (multiply), with a soft lit lift
        float lit = max(0.0, delta) * u_tiltFrac;
        float shd = max(0.0, -delta) * u_tiltFrac;
        col *= 1.0 - shd * (isDark > 0.5 ? 0.42 : 0.40);
        col = mix(col, u_ink, shd * 0.08);
        vec3 litCol = isDark > 0.5 ? mix(col * 1.35, u_ink, 0.18) : col * 1.16 + u_paper * 0.05;
        col = mix(col, litCol, clamp(lit * 1.1, 0.0, 0.6));

        // 2. Snowcaps: the snowline falls as the climate gets colder (north / high latitude) and rises in the warm south
        float cold = clamp((0.60 - v_clim - u_season.x) / 0.62, 0.0, 1.0);
        float snowLine = mix(2.75, 0.72, cold * cold * (3.0 - 2.0 * cold) * 0.5 + cold * 0.5) + u_season.y;
        // snow clings to crests and gentler upper slopes, and breaks on very steep cliff faces
        snowLine += smoothstep(0.30, 0.75, slope) * 0.22;
        snowLine -= smoothstep(0.3, 0.9, v_ridge) * 0.10;
        float snow = smoothstep(snowLine - 0.16, snowLine + 0.20, v_elev) * u_tiltFrac * smoothstep(0.35, 0.7, v_elev);
        if (snow > 0.003) {
          vec3 snowCol = isDark > 0.5 ? mix(u_ink, vec3(1.0), 0.55) : isColor > 0.5 ? mix(u_paper, vec3(1.0, 0.995, 0.975), 0.62) : mix(u_paper, vec3(1.0), 0.5);
          snowCol *= 1.0 - shd * 0.30;
          snowCol = mix(snowCol, u_ink, shd * 0.06);
          col = mix(col, snowCol, snow * 0.93);
        }

        // 3. Pixel-sharp topographic contour lines (major + octave-blended minor), kept visible across snow
        float elevMask = smoothstep(elevLo, elevLo * 2.6, v_up) * u_tiltFrac;
        if (elevMask > 0.005) {
          float stepSz = u_contour.x;
          float subFade = u_contour.y;
          float maj = contourBand(v_up, stepSz * 4.0, 0.72, 1.65);
          float med = contourBand(v_up, stepSz * 2.0, 0.52, 1.38);
          float fin = subFade > 0.02 ? contourBand(v_up, stepSz, 0.46, 1.28) * subFade : 0.0;
          float cAlpha = max(maj * 0.46, max(med * 0.25, fin * 0.16)) * elevMask;
          cAlpha *= (0.72 + 0.42 * smoothstep(0.02, 0.22, slope));
          cAlpha *= 1.0 - snow * 0.30;
          col = mix(col, u_ink, clamp(cAlpha, 0.0, 0.56));
        }

        // 4. Crisp ridgeline highlights in the palette's own light tone (no chalky white wash), hidden under snow
        float ridgeCore = smoothstep(0.26, 0.76, v_ridge) * smoothstep(0.22, 0.65, v_elev) * u_tiltFrac * (1.0 - snow * 0.85);
        if (ridgeCore > 0.005) {
          vec3 crestCol = isDark > 0.5 ? mix(col * 1.3, u_ink, 0.30) : mix(col * 1.22, u_paper, 0.30);
          float litSide = smoothstep(-0.18, 0.24, delta);
          float hiStrength = ridgeCore * (0.30 + 0.32 * litSide);
          col = mix(col, crestCol, clamp(hiStrength, 0.0, 0.62));
          float leeEdge = ridgeCore * smoothstep(0.06, -0.22, delta) * smoothstep(0.45, 1.15, v_elev);
          col = mix(col, u_ink, clamp(leeEdge * 0.24, 0.0, 0.28));
        }

        // Very subtle distance haze near the far horizon
        float haze = smoothstep(1.45, 3.2, v_depth / u_focal) * 0.13 * u_tiltFrac;
        col = mix(col, u_sea * 0.35 + vec3(0.65) * tex.rgb, haze);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc), fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return;
    const p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
    this.gl = gl;
    this.prog = p;
    this.loc = {
      pos: gl.getAttribLocation(p, 'a_pos'),
      uv: gl.getAttribLocation(p, 'a_uv'),
      norm: gl.getAttribLocation(p, 'a_norm'),
      view: gl.getUniformLocation(p, 'u_view'),
      tilt: gl.getUniformLocation(p, 'u_tilt'),
      lift: gl.getUniformLocation(p, 'u_lift'),
      tiltFrac: gl.getUniformLocation(p, 'u_tiltFrac'),
      turn: gl.getUniformLocation(p, 'u_turn'),
      season: gl.getUniformLocation(p, 'u_season'),
      move: gl.getUniformLocation(p, 'u_move'),
      sun: gl.getUniformLocation(p, 'u_sun'),
      focal: gl.getUniformLocation(p, 'u_focal'),
      sea: gl.getUniformLocation(p, 'u_sea'),
      ink: gl.getUniformLocation(p, 'u_ink'),
      paper: gl.getUniformLocation(p, 'u_paper'),
      contour: gl.getUniformLocation(p, 'u_contour'),
      tex: gl.getUniformLocation(p, 'u_tex'),
      clim: gl.getAttribLocation(p, 'a_clim'), up: gl.getAttribLocation(p, 'a_up'), hill: gl.getUniformLocation(p, 'u_hill'),
      stone: gl.getUniformLocation(p, 'u_stone'),
    };
    this.vbo = gl.createBuffer();
    this.ibo = gl.createBuffer();
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (this.anisoExt && this.maxAniso > 1) {
      gl.texParameterf(gl.TEXTURE_2D, this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, this.maxAniso);
    }
    this.maxCorners = gl.getExtension('OES_element_index_uint') || gl.UNSIGNED_INT && 'createVertexArray' in gl ? 150000 : 65000;   // turning needs more ground than resting, and it must not get coarser for it
    this.NX = this.NY = this.idxCount = 0; this.verts = new Float32Array(0); this.elevBuf = this.verts; this.land = new Map();
  }
  // the triangles between so many corners
  gridOf(NX, NY) {
    if (NX === this.NX && NY === this.NY) return; const gl = this.gl, big = NX * NY > 65535, idx = new (big ? Uint32Array : Uint16Array)((NX - 1) * (NY - 1) * 6); this.idxType = big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; this.NX = NX; this.NY = NY; let o = 0;
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, c = a + NX; idx[o++] = a; idx[o++] = c; idx[o++] = a + 1; idx[o++] = a + 1; idx[o++] = c; idx[o++] = c + 1; }
    this.idxCount = o; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    if (this.verts.length < NX * NY * 11) { this.verts = new Float32Array(NX * NY * 11); this.upBuf = new Float32Array(NX * NY); this.elevBuf = new Float32Array(NX * NY); this.rawBuf = new Float32Array(NX * NY); }   // x,y,elev,ridge, u,v, climate temp, nx,ny,nz, up the hill of a town
  }
  // The corners of the ground lie at fixed places in the land, a power of two miles apart. Were they tied to the window, every height between
  // them would come out a little different after each turn or drag, and the contour lines would jump about
  snapGround(v, b) {
    const s = v.s, least = this.least = Math.max(8, Math.sqrt(v.w * v.h) / 115) * (LITE ? 1.6 : 1); let step = this.step || 0; if (!(step * s >= least * .9 && step * s <= least * 2.2)) step = 2 ** Math.ceil(Math.log2(least / s));
    for (;; step *= 2) { const i0 = Math.floor((v.x + b.uMin / s) / step), j0 = Math.floor((v.y + b.vMin / s) / step), nx = Math.ceil((Math.ceil((v.x + b.uMax / s) / step) - i0 + 1) / 16) * 16, ny = Math.ceil((Math.ceil((v.y + b.vMax / s) / step) - j0 + 1) / 16) * 16; if (nx * ny > this.maxCorners) continue;
      this.step = step; this.i0 = i0; this.j0 = j0; this.gridOf(nx, ny); b.uMin = (i0 * step - v.x) * s; b.vMin = (j0 * step - v.y) * s; b.uMax = b.uMin + (nx - 1) * step * s; b.vMax = b.vMin + (ny - 1) * step * s; return; }
  }
  // heights and warmth at 32 by 32 corners, kept for the next time they are in sight
  landAt(v, ci, cj) {
    const T = v.world.T, step = this.step, L = this.land; if (L.T !== T || L.ver !== v.ver) { L.clear(); L.T = T; L.ver = v.ver; } const key = step + '|' + ci + '|' + cj; let q = L.get(key); if (q) return q; if (L.size > 700) L.clear(); q = new Float32Array(2048);
    for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const x = (ci * 32 + i) * step, y = (cj * 32 + j) * step, k = j * 32 + i; q[k] = x >= 0 && x <= WW && y >= 0 && y <= WH ? elevAt(T, x, y) : 0; q[k + 1024] = T.temp ? sampleGrid(T.temp, clamp(x, 0, WW), clamp(y, 0, WH)) : 1 - clamp(y / WH, 0, 1); }
    L.set(key, q); return q;
  }
  // let go of the graphics card's memory, before starting again with other settings
  free() { const x = this.gl && this.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
  boundsFor(v, deg, extra) {
    const rad = deg * Math.PI / 180, st = Math.sin(rad), ct = Math.cos(rad), F = v.tiltFocal();
    const unproj = (px, py) => {
      const sx = px - v.w / 2, sy = py - v.h / 2;
      const denom = Math.max(F * 0.14, F * ct + sy * st);
      return [(sx * F * ct) / denom, (sy * F) / denom];
    };
    const tl = unproj(-40, -30), tr = unproj(v.w + 40, -30), bl = unproj(-40, v.h + 30), br = unproj(v.w + 40, v.h + 30);
    const botPad = Math.max(110, v.elevScale() * (3.4 + v.lowLift()) * st / Math.max(0.35, ct)) + (v.s > HILL_FROM ? Math.min(.13 * v.s, .16 * v.h) : 0);
    // the ground in sight, turned to face the way the view does; while turning, a little extra either side
    const see = [[tl[0] - 50, tl[1] - 50], [tr[0] + 50, tr[1] - 50], [bl[0] - 50, bl[1] + botPad], [br[0] + 50, br[1] + botPad]], us = [], vs = [];
    for (const d of extra ? [-extra, 0, extra] : [0]) { const c = Math.cos(v.turn + d), s = Math.sin(v.turn + d); for (const q of see) { us.push(q[0] * c + q[1] * s); vs.push(q[1] * c - q[0] * s); } }
    return { uMin: Math.min(...us), uMax: Math.max(...us), vMin: Math.min(...vs), vMax: Math.max(...vs) };
  }
  renderSurface(v, b, A, paint) {     // A: the view the ground was built for. Without paint, only draws missing tiles
    const uSpan = b.uMax - b.uMin, vSpan = b.vMax - b.vMin;
    // Power-of-two texture dimensions enable mipmaps + anisotropic filtering in WebGL1
    const pow2 = n => { let p = 512; while (p < n && p < 2048) p <<= 1; return p; };
    const maxTex = this.gl ? Math.min(LITE ? 1024 : 2048, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) || 2048) : 1400;
    const tw = this.gl ? Math.min(maxTex, pow2(uSpan * Math.min(v.dpr, 1.5))) : Math.max(64, Math.min(1400, Math.round(uSpan)));
    const th = this.gl ? Math.min(maxTex, pow2(vSpan * Math.min(v.dpr, 1.5))) : Math.max(64, Math.min(1400, Math.round(vSpan)));
    if (paint && (this.texC.width !== tw || this.texC.height !== th)) { this.texC.width = tw; this.texC.height = th; }
    const sx = tw / uSpan, sy = th / vSpan;
    const g = this.texG, s = A.s;
    if (paint) { g.setTransform(sx, 0, 0, sy, 0, 0); g.fillStyle = INK.sea; g.fillRect(0, 0, uSpan, vSpan); }
    // no finer tiles than this picture has room for, but never crossing the line where houses change from flat shapes to models
    const zs = clamp(Math.ceil(Math.log2(s / S0) - .38), 0, ZMAX), room = Math.min(1, Math.max(sx, sy) / v.dpr); let z = clamp(Math.ceil(Math.log2(s * room / S0) - .38), 0, zs);
    for (const line of [SOLID_TOWN, SOLID_SITE]) if (S0 * 2 ** zs > line) while (S0 * 2 ** z <= line) z++;
    // Coarser tiles have bolder lines and bigger signs. Turning needs more ground, so room for a moment gets scarce: stay with the tiles in use, or the whole land seems to jump
    const Z = this.level; if (Z && Z.zs === zs && Z.world === v.world && z < Z.z && z > Z.z - 2) z = Z.z; if (paint) this.level = { zs, z, world: v.world };
    const ts = S0 * 2 ** z, k = s / ts, size = TILE * k;
    const lx0 = clamp(A.x + b.uMin / s, 0, WW), ly0 = clamp(A.y + b.vMin / s, 0, WH);
    const lx1 = clamp(A.x + b.uMax / s, 0, WW), ly1 = clamp(A.y + b.vMax / s, 0, WH);
    const maxTX = Math.floor(WW * ts / TILE), maxTY = Math.floor(WH * ts / TILE);
    const x0 = clamp(Math.floor(lx0 * ts / TILE), 0, maxTX), y0 = clamp(Math.floor(ly0 * ts / TILE), 0, maxTY);
    const x1 = clamp(Math.floor(lx1 * ts / TILE), 0, maxTX), y1 = clamp(Math.floor(ly1 * ts / TILE), 0, maxTY);
    // near its own size a tile looks the same with quick smoothing, at a tenth of the cost. Shrunk further it needs the careful kind
    g.imageSmoothingQuality = k * Math.min(sx, sy) / v.dpr > .55 ? 'low' : 'high';
    const need = []; v.tick = (v.tick || 0) + 1; grovesOn = !!this.gl; this.groves = [];
    const toTex = (wx, wy) => [(wx - A.x) * s - b.uMin, (wy - A.y) * s - b.vMin];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const key = '3d/' + z + '/' + x + '/' + y, t = v.tiles.get(key), a = toTex(x * TILE / ts, y * TILE / ts);
      const px = Math.round(a[0] * sx) / sx, py = Math.round(a[1] * sy) / sy, qx = Math.round((a[0] + size) * sx) / sx, qy = Math.round((a[1] + size) * sy) / sy;   // whole pixels, or the sea shows in the seams
      if (!t || t.ver !== v.ver || t.face !== v.face) need.push([dist(a[0] + size / 2, a[1] + size / 2, -b.uMin, -b.vMin), x, y, key]);
      if (t) { t.used = v.tick; if (t.c.grove) this.groves.push(t.c.grove); } if (!paint) continue;
      if (t) { g.drawImage(t.c, px, py, qx - px, qy - py); continue; }
      let done = false; for (let u = 1; u <= 6 && z - u >= 0 && !done; u++) { const p = v.tiles.get('3d/' + (z - u) + '/' + (x >> u) + '/' + (y >> u)); if (p) { p.used = v.tick; const f = 2 ** u, q = p.c.width / f; g.drawImage(p.c, (x - ((x >> u) << u)) * q, (y - ((y >> u) << u)) * q, q, q, px, py, qx - px, qy - py); done = true; } }
      for (let j = 0; j < 4; j++) { const p = v.tiles.get('3d/' + (z + 1) + '/' + (x * 2 + (j & 1)) + '/' + (y * 2 + (j >> 1))); if (p) { p.used = v.tick; g.drawImage(p.c, px + (j & 1) * size / 2, py + (j >> 1) * size / 2, size / 2 + .5, size / 2 + .5); } }
    }
    need.sort((a, b) => a[0] - b[0]); const fresh = q => { const t = v.tiles.get(q[3]); return !!t && t.ver === v.ver && t.face === v.face; };
    // a little of the painting each frame, less while the view is moving so it keeps gliding
    this.made = (paint ? 0 : this.made || 0) + workTiles(v, '3d|' + v.ver + '|' + v.face, need, this.moving(v) ? 5 : 12, fresh, q => paintTile(v.world, z, q[1], q[2], v.dpr, true, v.face), (q, c) => v.tiles.set(q[3], { c, ver: v.ver, face: v.face, used: v.tick, z }));
    this.left = need.reduce((n, q) => n + !fresh(q), 0); this.fresh = need.length > 0; v.pending = this.fresh;
    if (v.tiles.size > 260) { const old = [...v.tiles].filter(t => t[1].z > 1 && t[1].used < v.tick).sort((a, b) => a[1].used - b[1].used).slice(0, v.tiles.size - 210); old.forEach(t => v.tiles.delete(t[0])); }
    if (!paint) return;
    // Paper edge frame & faction tint draped directly onto the 3D terrain surface
    const a0 = toTex(0, 0), a1 = toTex(WW, WH);
    if (a0[0] > 0 || a0[1] > 0 || a1[0] < uSpan || a1[1] < vSpan) {
      g.fillStyle = INK.sea;
      if (a0[1] > 0) g.fillRect(0, 0, uSpan, a0[1]);
      if (a1[1] < vSpan) g.fillRect(0, a1[1], uSpan, vSpan - a1[1]);
      if (a0[0] > 0) g.fillRect(0, 0, a0[0], vSpan);
      if (a1[0] < uSpan) g.fillRect(a1[0], 0, uSpan - a1[0], vSpan);
      g.strokeStyle = INK.ink; g.lineJoin = 'miter';
      g.lineWidth = 3; g.strokeRect(a0[0] - 5, a0[1] - 5, a1[0] - a0[0] + 10, a1[1] - a0[1] + 10);
      g.lineWidth = 1; g.strokeRect(a0[0], a0[1], a1[0] - a0[0], a1[1] - a0[1]);
      g.lineJoin = 'round';
    }
    drawTint({ world: v.world, s, show: v.show, toScreen: toTex }, g);
    drawMist({ world: v.world, s, w: uSpan, h: vSpan, toScreen: toTex }, g);
  }
  buildMesh(v, b) {
    this.snapGround(v, b); const NX = this.NX, NY = this.NY, s = v.s, hScale = v.elevScale(), low = v.lowLift() / .32;
    const uSpan = b.uMax - b.uMin, vSpan = b.vMax - b.vMin;
    const du = uSpan / (NX - 1), dv = vSpan / (NY - 1);
    const E = this.elevBuf, V = this.verts, i0 = this.i0, j0 = this.j0, known = PLAYER && misty() ? knownLand(v.world.doc) : null;
    for (let cj = j0 >> 5; cj <= (j0 + NY - 1) >> 5; cj++) for (let ci = i0 >> 5; ci <= (i0 + NX - 1) >> 5; ci++) {
      const q = this.landAt(v, ci, cj), jx = Math.min(NY, cj * 32 + 32 - j0), ix = Math.min(NX, ci * 32 + 32 - i0);
      for (let j = Math.max(0, cj * 32 - j0); j < jx; j++) for (let i = Math.max(0, ci * 32 - i0); i < ix; i++) { const k = ((j + j0) & 31) * 32 + ((i + i0) & 31), n = j * NX + i; E[n] = q[k] * (known && q[k] ? known((i + i0) * this.step, (j + j0) * this.step) : 1); V[n * 11 + 6] = q[k + 1024]; }
    }
    // the hills that towns stand on
    const Up = this.upBuf; Up.fill(0); let hilly = false; if (s > HILL_FROM) for (const [q, C] of hillTowns(v.world)) { const R = C.hill.R, st = this.step, a0 = Math.max(0, Math.ceil((q.x - R) / st) - i0), a1 = Math.min(NX - 1, Math.floor((q.x + R) / st) - i0), b0 = Math.max(0, Math.ceil((q.y - R) / st) - j0), b1 = Math.min(NY - 1, Math.floor((q.y + R) / st) - j0); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const h = hillAt(C, (i + i0) * st - q.x, (j + j0) * st - q.y); if (h > Up[j * NX + i]) { Up[j * NX + i] = h; hilly = true; } } }
    // Right after the corners came closer together, the new ones still lie on the lines between the old ones, and take their own height as the view comes nearer
    const own = smooth(1.1, 1.75, this.step * s / this.least); if (own < 1) { const F = this.rawBuf; F.set(E.subarray(0, NX * NY)); for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const a = (i + i0) & 1, c = (j + j0) & 1, n = j * NX + i; if (a || c) E[n] = lerp(a && c ? (F[n + 1 - NX] + F[n - 1 + NX]) / 2 : a ? (F[n - 1] + F[n + 1]) / 2 : (F[n - NX] + F[n + NX]) / 2, F[n], own); } }
    // Compute smooth vertex normals + 4-axis directional ridgeline curvature
    let o = 0;
    const inv2du = 1 / (2 * du), inv2dv = 1 / (2 * dv);
    const cellMi = Math.max(.4, ((du + dv) * .5) / s);
    // Scale ridge sensitivity gracefully with world-space grid spacing so crests read cleanly at all zooms
    const ridgeRef = clamp(.012 + .0045 * Math.sqrt(cellMi), .016, .085);
    for (let j = 0; j < NY; j++) {
      const py = b.vMin + j * dv, tv = j / (NY - 1);
      const jm = j > 0 ? j - 1 : 0, jp = j < NY - 1 ? j + 1 : NY - 1;
      for (let i = 0; i < NX; i++) {
        const px = b.uMin + i * du, tu = i / (NX - 1);
        const im = i > 0 ? i - 1 : 0, ip = i < NX - 1 ? i + 1 : NX - 1;
        const e = E[j * NX + i];
        const eL = E[j * NX + im], eR = E[j * NX + ip], eU = E[jm * NX + i], eD = E[jp * NX + i];
        const eUL = E[jm * NX + im], eUR = E[jm * NX + ip], eDL = E[jp * NX + im], eDR = E[jp * NX + ip];
        const dzdu = (eR - eL) * hScale * inv2du * (i === 0 || i === NX - 1 ? 2 : 1);
        const dzdv = (eD - eU) * hScale * inv2dv * (j === 0 || j === NY - 1 ? 2 : 1);
        const up = 1 + low * Math.exp(-e / .32), hu = hilly ? (Up[j * NX + ip] - Up[j * NX + im]) * s * inv2du * 1.6 : 0, hv = hilly ? (Up[jp * NX + i] - Up[jm * NX + i]) * s * inv2dv * 1.6 : 0, nx = -dzdu * up - hu, ny = -dzdv * up - hv, nz = 1;
        const nl = Math.hypot(nx, ny, nz) || 1;
        // Max 1D directional convexity detects sharp mountain divides & radiating flank ribs
        let ridge = 0;
        if (e > .18) {
          const c1 = e - .5 * (eL + eR), c2 = e - .5 * (eU + eD);
          const c3 = (e - .5 * (eUL + eDR)) * .88, c4 = (e - .5 * (eUR + eDL)) * .88;
          const curv = Math.max(0, c1, c2, c3, c4);
          ridge = clamp(curv / (ridgeRef + .05 * e), 0, 1);
        }
        V[o++] = px; V[o++] = py; V[o++] = e; V[o++] = ridge;
        V[o++] = tu; V[o++] = tv;
        o++;                                     // how warm it is there: already in
        V[o++] = nx / nl; V[o++] = ny / nl; V[o++] = nz / nl; V[o++] = Up[j * NX + i];
      }
    }
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, V.subarray(0, o), gl.DYNAMIC_DRAW);
  }
  // nothing on screen has changed and tiles are still on the way: draw some, without repainting the view
  waiting(v) {
    const m = this.mesh, c = this.cache; if (!this.fresh || !this.left || !m || !c || m.world !== v.world || m.ver !== v.ver || m.hills !== hillTowns(v.world) || c.ink !== INK || c.face !== v.face || this.made && performance.now() - this.paintedAt > this.wait) return false;
    this.renderSurface(v, m.b, m, false); return true;
  }
  // is the view being moved right now?
  moving(v) { return !!(v._tilting || v.turnTo != null || v.tiltTo != null || v.vel || v.anim || v.zoomTo || v.c.classList.contains('drag')); }
  // ground made with room to spare for moving is a little soft: make it again, sharp, once the view rests
  soft(v, now) { return !!(this.mesh && this.mesh.loose && now - this.movedAt > 220 && !this.moving(v)); }
  render(v) {
    const reqB = this.boundsFor(v, v.tilt), now = performance.now(), here = [v.x, v.y, v.s, v.tilt, v.turn].join(); if (here !== this.here) { this.here = here; this.movedAt = now; }
    // the unexplored part grows smaller as the party moves: show that a few times a second
    if (misty()) seenOf(v.world.doc); const mist = misty() ? mistVer : -1, was = this.cache, late = !!was && was.mist !== mist, stale = late && now - this.paintedAt > 260; if (late && !stale) v.dirty = true;
    let m = this.mesh; const r = m ? v.s / m.s : 1, inA = (k, at, from) => (k / v.s + at - from) * m.s;
    const fits = m && (this.gl || m.x === v.x && m.y === v.y && m.s === v.s) && m.world === v.world && m.ver === v.ver && m.hills === hillTowns(v.world) && !(stale && PLAYER) && r > .87 && r < 1.15 && !this.soft(v, now)
      // the ground reaches well past the edges, so a few pixels short is fine. Without that, rounding alone made it again every time
      && inA(reqB.uMin, v.x, m.x) >= m.b.uMin - 8 && inA(reqB.uMax, v.x, m.x) <= m.b.uMax + 8 && inA(reqB.vMin, v.y, m.y) >= m.b.vMin - 8 && inA(reqB.vMax, v.y, m.y) <= m.b.vMax + 8;
    if (!fits) {
      const go = this.moving(v), needDeg = Math.max(v.tilt, v.tiltTo || 0, v._tilting ? TILT_MAX : 40), b = this.boundsFor(v, clamp(needDeg, v.tilt, TILT_MAX), v._tilting || v.turnTo != null ? .13 : 0);
      if (go) { const pu = (b.uMax - b.uMin) * .09, pv = (b.vMax - b.vMin) * .09; b.uMin -= pu; b.uMax += pu; b.vMin -= pv; b.vMax += pv; }
      if (this.gl) this.buildMesh(v, b);
      m = this.mesh = { world: v.world, ver: v.ver, hills: hillTowns(v.world), x: v.x, y: v.y, s: v.s, b, loose: go };
    }
    const b = m.b, c = this.cache, same = fits && !stale && c && c.ink === INK && c.tint === v.show.tint && c.face === v.face;
    // handing the picture to the graphics card is slow, so show new tiles a few times a second rather than after each one
    if (!same || this.fresh && this.made && (!this.left || now - this.paintedAt > this.wait)) {
      this.renderSurface(v, b, m, true); this.paintedAt = performance.now();
      if (this.gl) {
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.texC);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      this.cache = { ink: INK, tint: v.show.tint, face: v.face, mist }; this.wait = clamp((performance.now() - now) * 3, 250, 900);
    } else if (this.fresh) this.renderSurface(v, b, m, false);
    else v.pending = false;
    const g = v.g, d = v.dpr;
    if (this.gl) {
      const gl = this.gl, pw = Math.round(v.w * d), ph = Math.round(v.h * d);
      if (this.glC.width !== pw || this.glC.height !== ph) { this.glC.width = pw; this.glC.height = ph; }
      gl.viewport(0, 0, pw, ph);
      const sea = rgbOf(INK.sea), ink = rgbOf(INK.ink), pap = rgbOf(INK.paper);
      gl.clearColor(sea[0] / 255, sea[1] / 255, sea[2] / 255, 1);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.useProgram(this.prog);
      const rad = v.tilt * Math.PI / 180;
      // Zoom-adaptive octave contour interval: clean & bold from far out, progressively finer zoomed in
      const uOct = clamp(Math.log2(Math.max(v.s, .3) / .55), 0, 7.5);
      const oct = Math.floor(uOct), subFade = smooth(.15, .85, uOct - oct);
      const stepSz = .18 / 2 ** oct;
      const elevFadeLo = lerp(.14, .018, clamp(uOct / 4.5, 0, 1));
      gl.uniform4f(this.loc.view, v.w, v.h, v.tiltFocal(), v.elevScale());
      gl.uniform2f(this.loc.tilt, Math.sin(rad), Math.cos(rad)); gl.uniform1f(this.loc.lift, v.lowLift());
      gl.uniform3f(this.loc.move, (m.x - v.x) * v.s, (m.y - v.y) * v.s, v.s / m.s);
      gl.uniform3f(this.loc.sun, ...sunAt(v.time).hills);
      gl.uniform2f(this.loc.season, ...SEASONS[SEASON].sky);
      gl.uniform2f(this.loc.turn, Math.cos(v.turn), Math.sin(v.turn));
      gl.uniform1f(this.loc.tiltFrac, clamp(v.tilt / 30, 0, 1));
      gl.uniform1f(this.loc.focal, v.tiltFocal());
      gl.uniform3f(this.loc.sea, sea[0] / 255, sea[1] / 255, sea[2] / 255);
      gl.uniform3f(this.loc.ink, ink[0] / 255, ink[1] / 255, ink[2] / 255);
      gl.uniform3f(this.loc.paper, pap[0] / 255, pap[1] / 255, pap[2] / 255);
      gl.uniform4f(this.loc.contour, stepSz, subFade, elevFadeLo + (INK.ground ? 0 : 10), INK.dark ? 1 : 0);
      // palette stone: mostly the theme's own mountain rock, warmed toward its sandy ground tone and a touch of ink
      let stone = rgbOf(INK.paper).map(c => c / 255);
      if (INK.ground) { const rk = rgbOf(INK.rock[1]), gd = rgbOf(INK.ground[7] || INK.ground[3]), ik = rgbOf(INK.ink); stone = rk.map((c, k) => (c * .42 + gd[k] * .5 + ik[k] * .08) / 255); }
      gl.uniform3f(this.loc.stone, stone[0], stone[1], stone[2]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.uniform1i(this.loc.tex, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.enableVertexAttribArray(this.loc.pos);
      gl.vertexAttribPointer(this.loc.pos, 4, gl.FLOAT, false, 44, 0);
      gl.enableVertexAttribArray(this.loc.up); gl.vertexAttribPointer(this.loc.up, 1, gl.FLOAT, false, 44, 40); gl.uniform2f(this.loc.hill, v.s, v.hillFrom());
      gl.enableVertexAttribArray(this.loc.uv);
      gl.vertexAttribPointer(this.loc.uv, 2, gl.FLOAT, false, 44, 16);
      gl.enableVertexAttribArray(this.loc.norm);
      gl.vertexAttribPointer(this.loc.norm, 3, gl.FLOAT, false, 44, 28);
      gl.enableVertexAttribArray(this.loc.clim);
      gl.vertexAttribPointer(this.loc.clim, 1, gl.FLOAT, false, 44, 24);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
      gl.drawElements(gl.TRIANGLES, this.idxCount, this.idxType, 0);
      drawSolidsGL(this, v);
      g.setTransform(d, 0, 0, d, 0, 0);
      g.drawImage(this.glC, 0, 0, v.w, v.h);
    } else {
      // Clean 2D canvas perspective fallback if WebGL is unavailable
      g.setTransform(d, 0, 0, d, 0, 0);
      g.fillStyle = INK.sea; g.fillRect(0, 0, v.w, v.h);
      const strips = 96, rad = v.tilt * Math.PI / 180, st = Math.sin(rad), ct = Math.cos(rad), F = v.tiltFocal();
      const uSpan = b.uMax - b.uMin, vSpan = b.vMax - b.vMin;
      for (let i = 0; i < strips; i++) {
        const y0 = (i / strips) * v.h, y1 = ((i + 1) / strips) * v.h + 1, ym = (y0 + y1) * .5 - v.h * .5;
        const denom = Math.max(F * 0.14, F * ct + ym * st), vv = (ym * F) / denom;
        const tv = clamp((vv - b.vMin) / vSpan, 0, 1);
        const halfU = (v.w * .5 * F * ct) / denom;
        const tu0 = clamp((-halfU - b.uMin) / uSpan, 0, 1), tu1 = clamp((halfU - b.uMin) / uSpan, 0, 1);
        const sx = tu0 * this.texC.width, sw = Math.max(1, (tu1 - tu0) * this.texC.width);
        const sy = tv * this.texC.height, sh = Math.max(1, this.texC.height / strips);
        g.drawImage(this.texC, sx, sy, sw, sh, 0, y0, v.w, y1 - y0);
      }
    }
  }
}

// ---------- the view ----------
class MapView {
  constructor(el) {
    this.el = el; this.c = document.createElement('canvas'); this.c.className = 'map'; this.c.tabIndex = 0; this.c.setAttribute('aria-label', 'World map. Drag to move, scroll to zoom, arrow keys to pan, plus and minus to zoom.'); el.appendChild(this.c); this.g = this.c.getContext('2d');
    this.x = WW / 2; this.y = WH / 2; this.s = .4; this.tilt = 0; this.tiltTo = null; this.turn = 0; this.turnTo = null; this.face = 0; this.turnT = 0; this.t3d = null; this.tiles = new Map(); this.ver = 0; this.hits = []; this.sel = null; this.hover = null; this.show = { towns: true, places: true, labels: true, realms: true, tint: true }; this.mode = null; this.on = {};
    this.bind(); new ResizeObserver(() => this.resize()).observe(el); this.resize(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  setWorld(w, keepView) { this.world = w; this.sel = null; this.invalidate(true); if (!keepView) this.home(); this.dirty = true; }
  invalidate(hard) { this.ver++; if (hard) this.tiles.clear(); this.dirty = true; }
  resize() { const r = this.el.getBoundingClientRect(); this.w = Math.max(50, r.width); this.h = Math.max(50, r.height); const was = this.dpr; this.dpr = clamp(Math.round(sharp() * 4) / 4, 1, 2); if (was && was !== this.dpr) this.invalidate(); this.c.width = this.w * this.dpr; this.c.height = this.h * this.dpr; this.dirty = true; if (this.autoHome) this.home(); }
  get smin() { const [l, r] = this.inset; return Math.min((this.w - l - r) / WW, this.h / WH) * .75; }
  get inset() { return this.pad ? this.pad() : [0, 0]; }  // panels covering left and right edges
  home() { const [l, r] = this.inset; const w = this.w - l - r; this.s = Math.min(w / WW, (this.h - 96) / WH) * .97; this.x = WW / 2 - (l - r) / 2 / this.s; this.y = WH / 2 - 26 / this.s; this.anim = null; this.dirty = true; this.autoHome = true; this.setTurn(0, true); }
  tiltFocal() { return Math.max(this.w, this.h) * 1.15; }
  elevScale() { return clamp(26 * Math.pow(this.s, .35), 18, 96); }
  // On the tilted map low ground rises more steeply than it should, or hills beside mountains would look level. Off before the houses of a town stand up
  lowLift() { return .5 * (1 - smooth(14, 34, this.s)); }
  rise(e) { return (e + this.lowLift() * (1 - Math.exp(-e / .32))) * this.elevScale(); }
  setTilt(deg, animate) {
    const t = feat('view3d') ? clamp(deg, 0, TILT_MAX) : 0;
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) { this.tiltTo = t; }
    else { this.tilt = t; this.tiltTo = null; }
    if (!t && this.turn) this.setTurn(0, animate);   // the flat map always has north at the top
    this.dirty = true;
    this.on.tilt && this.on.tilt(this.tilt, this.tiltTo);
  }
  // which way the 3D view faces, in radians clockwise
  setTurn(a, animate) {
    a = Math.atan2(Math.sin(a), Math.cos(a)); if (this.t3d && !this.t3d.gl) a = 0; this.turnT = performance.now();
    if (animate && this.tilt > .01 && Math.abs(a - this.turn) > .001 && !matchMedia('(prefers-reduced-motion: reduce)').matches) this.turnTo = a; else { this.turn = a; this.turnTo = null; }
    this.dirty = true; this.on.turn && this.on.turn(this.turn);
  }
  spin(u, v, back) { if (!this.turn) return [u, v]; const c = Math.cos(this.turn), s = back ? -Math.sin(this.turn) : Math.sin(this.turn); return [u * c - v * s, u * s + v * c]; }
  lean(a) { if (this.tilt <= .01 || !this.turn) return a; a += this.turn; return Math.atan(Math.tan(a)); }   // angle for writing that follows the land, never upside down
  toggleTilt() { const cur = this.tiltTo != null ? this.tiltTo : this.tilt; this.setTilt(cur > 1 ? 0 : TILT_DEFAULT, true); }
  // the hill of a town, in pixels up from where the middle of the view stands: the view rides over it, so what it looks at stays in the middle
  hillFrom() { if (!(this.s > HILL_FROM) || !this.world || !this.t3d || !this.t3d.gl) return 0; const K = this.hillK, l = hillTowns(this.world); if (K && K.x === this.x && K.y === this.y && K.l === l) return K.up; this.hillK = { x: this.x, y: this.y, l, up: hillUp(this.world, this.x, this.y) }; return this.hillK.up; }
  hillPx(x, y) { return this.s > HILL_FROM && this.world && this.t3d && this.t3d.gl ? (hillUp(this.world, x, y) - this.hillFrom()) * this.s : 0; }
  toScreen(x, y, elev, hill) {
    let u = (x - this.x) * this.s, v = (y - this.y) * this.s;
    if (this.tilt <= .01) return [u + this.w / 2, v + this.h / 2]; [u, v] = this.spin(u, v);
    const e = elev !== undefined ? elev : (this.world && x >= 0 && x <= WW && y >= 0 && y <= WH ? elevAt(this.world.T, x, y) : 0);
    const z = this.rise(e) + (hill !== undefined ? hill : this.hillPx(x, y)), rad = this.tilt * Math.PI / 180, st = Math.sin(rad), ct = Math.cos(rad), F = this.tiltFocal();
    const depth = Math.max(F * .14, F - v * st - z * ct), yc = v * ct - z * st;
    return [this.w / 2 + (u * F) / depth, this.h / 2 + (yc * F) / depth];
  }
  toWorld(px, py) {
    if (this.tilt <= .01) return [(px - this.w / 2) / this.s + this.x, (py - this.h / 2) / this.s + this.y];
    const sx = px - this.w / 2, sy = py - this.h / 2, rad = this.tilt * Math.PI / 180, st = Math.sin(rad), ct = Math.cos(rad), F = this.tiltFocal();
    const denom = Math.max(F * .14, F * ct + sy * st);
    let q = this.spin(sx * F * ct / denom, sy * F / denom, true), at = [this.x + q[0] / this.s, this.y + q[1] / this.s]; if (!(this.s > HILL_FROM)) return at;
    // on the hill of a town: guess, see how high it is there, and guess again
    for (let i = 0; i < 5; i++) { const z = this.hillPx(at[0], at[1]); if (!z && !i) break; const g = (sy * F - sy * z * ct + F * z * st) / denom, d = Math.max(F * .14, F - g * st - z * ct); q = this.spin(sx * d / F, g, true); at = [this.x + q[0] / this.s, this.y + q[1] / this.s]; } return at;
  }
  limit() { this.s = clamp(this.s, this.smin, SMAX); const mx = this.w * .55 / this.s, my = this.h * .4 / this.s; this.x = clamp(this.x, Math.min(WW / 2, -mx + this.w / 2 / this.s), Math.max(WW / 2, WW + mx - this.w / 2 / this.s)); this.y = clamp(this.y, Math.min(WH / 2, -my + this.h / 2 / this.s), Math.max(WH / 2, WH + my - this.h / 2 / this.s)); }
  zoomAt(px, py, f) { const b = this.zoomTo ? this.zoomTo.s : this.s; this.autoHome = false; this.anim = null; this.zoomTo = { s: clamp(b * f, this.smin, SMAX), px, py }; }
  flyTo(x, y, s) {
    this.autoHome = false; this.zoomTo = null; const [l, r] = this.inset; s = clamp(s, this.smin, SMAX); const o = this.spin((l - r) / 2 / s, 0, true); x -= o[0]; y -= o[1];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.x = x; this.y = y; this.s = s; this.dirty = true; return; }
    // van Wijk & Nuij smooth zooming: pull back, glide across, dive in
    const d = dist(x, y, this.x, this.y), w0 = this.w / this.s, w1 = this.w / s, q = 1.35, A = { x0: this.x, y0: this.y, x1: x, y1: y, s1: s, w0, t: 0 };
    if (d < w0 * 1e-4 + 1e-9) { A.S = Math.abs(Math.log(w1 / w0)) / q || .01; const dir = w1 > w0 ? 1 : -1; A.at = v => [0, w0 * Math.exp(dir * q * v)]; }
    else {
      const b0 = (w1 * w1 - w0 * w0 + q ** 4 * d * d) / (2 * w0 * q * q * d), b1 = (w1 * w1 - w0 * w0 - q ** 4 * d * d) / (2 * w1 * q * q * d), r0 = -Math.asinh(b0), r1 = -Math.asinh(b1);
      A.S = (r1 - r0) / q; A.at = v => [(w0 / (q * q) * (Math.cosh(r0) * Math.tanh(q * v + r0) - Math.sinh(r0))) / d, w0 * Math.cosh(r0) / Math.cosh(q * v + r0)];
    }
    A.T = clamp(A.S * .26, .35, 2.6); this.anim = A;
  }
  bind() {
    const c = this.c, pts = new Map(); let moved = 0, last = null, pinch = 0, twist = 0, tilting = null;
    const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
    c.addEventListener('auxclick', e => { if (e.button === 1) e.preventDefault(); });
    c.addEventListener('contextmenu', e => { if (!this.on.menu) return; e.preventDefault(); pts.clear(); if (this.brush) this.brush.cancel(); c.classList.remove('drag'); this.vel = null; const p = pos(e), w = this.toWorld(p[0], p[1]); this.on.menu(w[0], w[1], e.clientX, e.clientY); });
    c.addEventListener('pointerdown', e => {
      if (e.button === 1 || !e.button && e.shiftKey && !this.brush && !this.mode) {
        e.preventDefault(); c.setPointerCapture(e.pointerId);
        const p = pos(e); tilting = { id: e.pointerId, y0: p[1], tilt0: this.tilt, x0: p[0], turn0: this.turn, on: false };
        this._tilting = true; this.vel = null; this.anim = null; this.zoomTo = null; this.tiltTo = null; this.turnTo = null;
        c.classList.add('tilting'); return;
      }
      if (e.button) return;
      c.setPointerCapture(e.pointerId); pts.set(e.pointerId, pos(e)); moved = 0; last = pos(e); this.vel = null; this.anim = null; this.zoomTo = null; pinch = 0; if (this.brush) pts.size === 1 ? this.brush.down(this.toWorld(last[0], last[1])) : this.brush.cancel();
    });
    c.addEventListener('pointermove', e => {
      const p = pos(e);
      if (tilting && e.pointerId === tilting.id) {
        const deg = tilting.tilt0 + (tilting.y0 - p[1]) * .28; this.setTilt(this.turn ? Math.max(3, deg) : deg, false);
        // sideways turns the view, once there is a tilt to turn and the drag clearly means it
        if (this.tilt < 3) { tilting.x0 = p[0]; tilting.turn0 = this.turn; } else if (tilting.on || Math.abs(p[0] - tilting.x0) > 14) { if (!tilting.on) { tilting.on = true; tilting.x0 = p[0]; } this.setTurn(tilting.turn0 - (p[0] - tilting.x0) * .0065); }
        return;
      }
      if (!pts.has(e.pointerId)) { this.mouse = p; this.dirtyHover = true; if (this.trip && this.mode || this.brush) this.dirty = true; return; } pts.set(e.pointerId, p); if (this.brush && pts.size === 1) { this.mouse = p; this.brush.move(this.toWorld(p[0], p[1])); return; }
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = dist(a[0], a[1], b[0], b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pinch) { const w = this.toWorld(last[0], last[1]); this.s = clamp(this.s * d / pinch, this.smin, SMAX); const ta = Math.atan2(b[1] - a[1], b[0] - a[0]); if (this.tilt > .01) this.setTurn(this.turn + ta - twist); const w2 = this.toWorld(m[0], m[1]); this.x += w[0] - w2[0]; this.y += w[1] - w2[1]; } twist = Math.atan2(b[1] - a[1], b[0] - a[0]); pinch = d; last = m; moved = 99; this.autoHome = false; this.dirty = true; return; }
      const dx = p[0] - last[0], dy = p[1] - last[1]; moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 4) {
        if (this.tilt > .01) { const w0 = this.toWorld(last[0], last[1]), w1 = this.toWorld(p[0], p[1]); this.x += w0[0] - w1[0]; this.y += w0[1] - w1[1]; this.vel = [(w1[0] - w0[0]) * this.s, (w1[1] - w0[1]) * this.s, performance.now()]; }
        else { this.x -= dx / this.s; this.y -= dy / this.s; this.vel = [dx, dy, performance.now()]; }
        this.autoHome = false; c.classList.add('drag'); this.dirty = true;
      } last = p;
    });
    const up = e => {
      if (tilting && e.pointerId === tilting.id) {
        tilting = null; this._tilting = false; c.classList.remove('tilting');
        if (this.tilt <= 3) this.setTilt(0, !!this.turn);
        return;
      }
      if (!pts.delete(e.pointerId)) return; if (this.brush) { if (e.type === 'pointerup') this.brush.up(); else this.brush.cancel(); moved = 99; this.vel = null; } c.classList.remove('drag'); pinch = 0; if (pts.size) { last = [...pts.values()][0]; return; } if (e.type === 'pointerup' && moved <= 4) { this.vel = null; this.click(pos(e)); } else if (this.vel && performance.now() - this.vel[2] > 60) this.vel = null;
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', () => { this.mouse = null; this.hover = null; this.dirty = true; });
    c.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); this.zoomAt(p[0], p[1], Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * .0026)); }, { passive: false });
    // double-click a town or place to go to it; anywhere else just zooms in
    const goTo = h => { this.last = null; return !this.mode && !this.brush && h && h.poi && this.on.goto && this.on.goto(h); };
    c.addEventListener('dblclick', e => { const p = pos(e), h = this.hitAt(p) || this.last && performance.now() - this.last.t < 700 && this.last.h; if (this.mode || goTo(h)) return; if (!h || h.poi) this.zoomAt(p[0], p[1], 2.4); });
    // the first click opens a panel, which may land under the pointer and catch the second
    addEventListener('pointerdown', e => { const l = this.last; if (!l || e.target === c || e.button || performance.now() - l.t > 450) return; const p = pos(e); if (dist(p[0], p[1], l.p[0], l.p[1]) < 8 && goTo(l.h)) { e.preventDefault(); e.stopPropagation(); addEventListener('click', q => { q.preventDefault(); q.stopPropagation(); }, { capture: true, once: true }); } }, true);
    c.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k && e.shiftKey) { if (k[1]) this.setTilt((this.tiltTo != null ? this.tiltTo : this.tilt) - k[1] * 8, true); else if (this.tilt > .01) this.setTurn((this.turnTo != null ? this.turnTo : this.turn) + k[0] * .2618, true); e.preventDefault(); } else if (k) { this.autoHome = false; const o = this.tilt > .01 ? this.spin(k[0], k[1], true) : k; this.x += o[0] * 90 / this.s; this.y += o[1] * 90 / this.s; this.dirty = true; e.preventDefault(); } else if (e.key === '+' || e.key === '=') this.zoomAt(this.w / 2, this.h / 2, 1.6); else if (e.key === '-') this.zoomAt(this.w / 2, this.h / 2, 1 / 1.6); else if (e.key === '0') this.home(); });
  }
  hitAt(p) { for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i]; if (p[0] >= h.b[0] && p[0] <= h.b[2] && p[1] >= h.b[1] && p[1] <= h.b[3]) return h; } return null; }
  click(p) { const w = this.toWorld(p[0], p[1]); if (this.mode) { this.on.place && this.on.place(w[0], w[1]); return; } const h = this.hitAt(p) || this.houseAt(w); this.last = h && h.poi ? { h, p, t: performance.now() } : null; this.on.pick && this.on.pick(h); }
  buildingAt(w) { if (this.s < 160) return null; for (const q of this.world.towns) { if (dist(q.x, q.y, w[0], w[1]) > TOWN_KINDS[q.kind].r * 1.6) continue; for (const b of getCity(this.world, q).buildings) if (inPoly(b.p, w[0] - q.x, w[1] - q.y)) return { poi: q, b }; } return null; }
  houseAt(w) { if (this.s < 160) return null; for (const q of this.world.towns) { if (q.secret && this.viewer || veiled(q) || dist(q.x, q.y, w[0], w[1]) > TOWN_KINDS[q.kind].r * 1.6) continue; const C = getCity(this.world, q); for (const k of C.marks) if (inPoly(k.p, w[0] - q.x, w[1] - q.y)) return { poi: q, mark: k }; if (this.s >= 260) for (const b of C.buildings) if ((b.shop || b.home) && inPoly(b.p, w[0] - q.x, w[1] - q.y)) return b.shop ? { poi: q, shop: b.shop } : { poi: q, home: b.home }; } return null; }

  loop(now) {
    requestAnimationFrame(this.loop); const dt = Math.min(.05, (now - (this.t0 || now)) / 1000); this.t0 = now; if (!this.world) return;
    if (this.anim) {
      const a = this.anim; a.t = Math.min(1, a.t + dt / a.T); const [u, w] = a.at(a.S * smooth(0, 1, a.t)); this.s = this.w / w; this.x = lerp(a.x0, a.x1, u); this.y = lerp(a.y0, a.y1, u);
      if (a.t >= 1) { this.x = a.x1; this.y = a.y1; this.s = a.s1; this.anim = null; } this.dirty = true;
    }
    if (this.tiltTo != null) { const k = 1 - Math.exp(-dt * 12); this.tilt = lerp(this.tilt, this.tiltTo, k); if (Math.abs(this.tilt - this.tiltTo) < .08) { this.tilt = this.tiltTo; this.tiltTo = null; } this.on.tilt && this.on.tilt(this.tilt, this.tiltTo); this.dirty = true; }
    if (this.turnTo != null) { let d = this.turnTo - this.turn; d = Math.atan2(Math.sin(d), Math.cos(d)); this.turn += d * (1 - Math.exp(-dt * (this.tiltTo === 0 ? 26 : 12))); if (Math.abs(d) < .004) { this.turn = this.turnTo; this.turnTo = null; } this.turnT = now; this.on.turn && this.on.turn(this.turn); this.dirty = true; }
    if (this.tilt <= .01 && this.turn) { this.turn = 0; this.turnTo = null; this.on.turn && this.on.turn(0); this.dirty = true; }
    if (this.hour !== this.time && now - (this.timeT || 0) > 140) { this.hour = this.time; this.dirty = true; }   // move the shadows on the flat map when the slider rests
    if (this.t3d && this.tilt > .01 && this.t3d.soft(this, now)) this.dirty = true;
    // once the view stops turning, stand the trees up again
    if (this.tilt > .01 && this.turnTo == null && !this._tilting && now - this.turnT > 160) { const f = Math.round(this.turn * 24) / 24; if (f !== this.face) { this.face = f; this.dirty = true; } }
    if (this.zoomTo) { const z = this.zoomTo, w = this.toWorld(z.px, z.py), k = 1 - Math.exp(-dt * 16); this.s = Math.exp(lerp(Math.log(this.s), Math.log(z.s), k)); if (Math.abs(this.s / z.s - 1) < .003) { this.s = z.s; this.zoomTo = null; } const w2 = this.toWorld(z.px, z.py); this.x += w[0] - w2[0]; this.y += w[1] - w2[1]; this.dirty = true; }
    if (this.vel && !this.c.classList.contains('drag')) { this.x -= this.vel[0] / this.s; this.y -= this.vel[1] / this.s; const f = Math.exp(-dt * 7); this.vel[0] *= f; this.vel[1] *= f; if (Math.abs(this.vel[0]) + Math.abs(this.vel[1]) < .4) this.vel = null; this.dirty = true; }
    if (this.dirtyHover && this.mouse) { this.dirtyHover = false; const h = this.hitAt(this.mouse) || this.houseAt(this.toWorld(this.mouse[0], this.mouse[1])), id = h && (h.party ? 'party' : h.memo ? h.memo.id : h.home ? h.poi.id + h.home.id : h.mark ? h.poi.id + h.mark.id : h.shop ? h.shop.id : h.poi ? h.poi.id : h.label && h.label.id); if (id !== this.hover) { this.hover = id; this.dirty = true; } this.c.style.cursor = this.mode || this.brush ? 'crosshair' : h && (h.poi || h.party || h.memo || (h.label && !this.viewer)) ? 'pointer' : ''; }
    const busy = this.dirty || this.pending; watchPace(now - (this.lastAt || now), busy && this.wasBusy); this.wasBusy = this.dirty; this.lastAt = now; if (busy) return this.draw(); plumeStep(this, now);
    // nothing else to do: measure how long new places take to play, then show their clocks together
    if (this.unclocked && this.unclocked.length) { const t0 = performance.now(); while (this.unclocked.length && performance.now() - t0 < 6) placeClocks(this.world.doc, this.unclocked.pop()); if (!this.unclocked.length) this.dirty = true; }
  }
  // paint some missing tiles of the flat map. Says whether it is worth showing the map again: when all are done, or a few times a second
  flatWork(ms) {
    const { z, d, sun, need } = this.want, fresh = q => { const t = this.tiles.get(q[3]); return !!t && t.ver === this.ver && t.sun === sun; }; SUN = sunAt(this.hour); if (this.want.ver !== this.ver) return true;
    this.made += workTiles(this, 'flat|' + this.ver + '|' + sun, need, ms, fresh, q => paintTile(this.world, z, q[1], q[2], d), (q, c) => this.tiles.set(q[3], { c, ver: this.ver, sun, used: this.tick, z }));
    return this.made > 0 && (need.every(fresh) || performance.now() - this.shownAt > 110);
  }
  draw() {
    if (!this.dirty && this.tilt <= .01 && this.pending && !this.flatWork(12)) return;
    if (!this.dirty && this.tilt > .01 && this.t3d && this.t3d.waiting(this)) return;
    this.dirty = false; this.limit();
    if (this.tilt > .01) { if (!this.t3d) this.t3d = new Tilt3D(); this.t3d.render(this); if (!this.t3d.gl) drawSolidsTilted(this); plumeDraw(this, this.g, performance.now()); this.overlay(this.g, true); return; }
    const g = this.g, d = this.dpr, s = this.s; g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = INK.sea; g.fillRect(0, 0, this.w, this.h);
    const z = clamp(Math.ceil(Math.log2(s / S0) - .38), 0, ZMAX), ts = S0 * 2 ** z, k = s / ts, size = TILE * k, [lx, ly] = this.toWorld(0, 0), x0 = Math.floor(lx * ts / TILE), y0 = Math.floor(ly * ts / TILE), x1 = Math.floor((lx + this.w / s) * ts / TILE), y1 = Math.floor((ly + this.h / s) * ts / TILE);
    const need = []; this.tick = (this.tick || 0) + 1; g.imageSmoothingQuality = 'high'; SUN = sunAt(this.hour); const sun = ts > SOLID_SITE ? SUN.id : '';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const key = z + '/' + x + '/' + y, t = this.tiles.get(key), a = this.toScreen(x * TILE / ts, y * TILE / ts), px = Math.round(a[0] * d) / d, py = Math.round(a[1] * d) / d, qx = Math.round((a[0] + size) * d) / d, qy = Math.round((a[1] + size) * d) / d;
      if (!t || t.ver !== this.ver || t.sun !== sun) need.push([dist(a[0] + size / 2, a[1] + size / 2, this.w / 2, this.h / 2), x, y, key]);
      if (t) { t.used = this.tick; g.drawImage(t.c, px, py, qx - px, qy - py); continue; }
      let done = false; for (let u = 1; u <= 6 && z - u >= 0 && !done; u++) { const p = this.tiles.get((z - u) + '/' + (x >> u) + '/' + (y >> u)); if (p) { p.used = this.tick; const f = 2 ** u, q = p.c.width / f; g.drawImage(p.c, (x - ((x >> u) << u)) * q, (y - ((y >> u) << u)) * q, q, q, px, py, qx - px, qy - py); done = true; } }
      for (let j = 0; j < 4; j++) { const p = this.tiles.get((z + 1) + '/' + (x * 2 + (j & 1)) + '/' + (y * 2 + (j >> 1))); if (p) { p.used = this.tick; g.drawImage(p.c, px + (j & 1) * size / 2, py + (j >> 1) * size / 2, size / 2 + .5, size / 2 + .5); } }
    }
    need.sort((a, b) => a[0] - b[0]); this.want = { z, d, sun, need, ver: this.ver }; this.pending = need.length > 0; this.made = 0; this.shownAt = performance.now();
    if (this.tiles.size > 170) { const old = [...this.tiles].filter(t => t[1].z > 1 && t[1].used < this.tick).sort((a, b) => a[1].used - b[1].used).slice(0, this.tiles.size - 140); old.forEach(t => this.tiles.delete(t[0])); }
    this.overlay(g); if (this.pending) this.flatWork(this.anim || this.zoomTo || this.vel || this.c.classList.contains('drag') ? 5 : 10);
  }
  // text with a paper-coloured halo
  text(g, str, x, y, o) { g.font = `${o.style || ''} ${o.weight || 600} ${o.size}px ${SERIF}`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = (o.space || 0) + 'px'; g.lineJoin = 'round'; g.globalAlpha = o.alpha || 1; g.strokeStyle = o.halo || INK.paper; g.lineWidth = o.hw || 4; g.strokeText(str, x, y); g.fillStyle = o.color || INK.ink; g.fillText(str, x, y); g.globalAlpha = 1; if ('letterSpacing' in g) g.letterSpacing = '0px'; }
  overlay(g, skipSurface) {
    const W = this.world, s = this.s, boxes = [], hits = []; const free = b => { for (const q of boxes) if (b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) return false; return true; };
    const onScreen = (p, m) => p[0] > -m && p[1] > -m && p[0] < this.w + m && p[1] < this.h + m; const jobs = [];
    const hidden = q => gone(q) || (isTown(q.kind) ? !this.show.towns : !this.show.places);
    // the edge of the paper
    if (!skipSurface) {
      const a = this.toScreen(0, 0), b = this.toScreen(WW, WH), c = v => clamp(v, -20, 1e4); if (a[0] > 0 || a[1] > 0 || b[0] < this.w || b[1] < this.h) {
        g.fillStyle = INK.sea; const x0 = c(a[0]), y0 = c(a[1]), x1 = c(b[0]), y1 = c(b[1]); g.fillRect(0, 0, this.w, y0); g.fillRect(0, y1, this.w, this.h); g.fillRect(0, 0, x0, this.h); g.fillRect(x1, 0, this.w, this.h);
        g.strokeStyle = INK.ink; g.lineJoin = 'miter'; g.lineWidth = 3; g.strokeRect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10); g.lineWidth = 1; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.lineJoin = 'round'; }
      drawTint(this, g); drawMist(this, g);
    }
    drawDaylight(this, g);
    // markers, most important first
    const minS = { capital: 0, city: .3, town: .62, village: 1.5 }, cand = [];
    for (const q of W.doc.pois) { if (hidden(q) && q.id !== this.sel || veiled(q)) continue; const p = this.toScreen(q.x, q.y); if (!onScreen(p, 140)) continue; const T = TOWN_KINDS[q.kind], rank = q.id === this.sel ? -2 : q.user ? (T ? T.rank : 2.5) - .5 : T ? T.rank : 2.5; if (q.id !== this.sel && !q.user && s < (T ? minS[q.kind] : .95)) continue; cand.push({ q, p, T, rank }); }
    cand.sort((a, b) => a.rank - b.rank || a.q.seed - b.q.seed);
    this.unclocked = [];
    for (const { q, p, T } of cand) {
      const hot = q.id === this.sel || q.id === this.hover;
      if (T && T.r * s > 42) { // the town itself is drawn: only its name floats above it
        const R = T.r * s, fs = clamp(13 + R * .03, 15, 30), y = p[1] - R * 1.12 - fs * .8, w = this.measure(g, q.name, fs, 700) + 8; if (R > this.h * 1.1) continue; const b = [p[0] - w / 2, y - fs * .7, p[0] + w / 2, y + fs * .7]; boxes.push(b); hits.push({ b, poi: q }); jobs.push(() => { this.text(g, q.name, p[0], y, { size: fs, weight: 700, hw: 5 }); if (hot) underline(b); }); continue;
      }
      if (!T && s > 230 && feat('models')) {
        const fs = 14, y = p[1] + SITE_R * s * (this.tilt > .01 ? .75 : .9) + fs, w = this.measure(g, q.name, fs, 700) + 8, b = [p[0] - w / 2, y - fs * .7, p[0] + w / 2, y + fs * .7]; boxes.push(b);
        hits.push({ b: [p[0] - SITE_R * s, p[1] - .13 * s, p[0] + SITE_R * s, y - fs * .7], poi: q }, { b, poi: q }); jobs.push(() => { this.text(g, q.name + (q.secret ? ' (secret)' : ''), p[0], y, { size: fs, weight: 700, hw: 5 }); if (hot) underline(b); }); continue;
      }
      const sz = T ? [30, 25, 21, 16][T.rank] : 21, fs = T ? [17, 15, 13.5, 12.5][T.rank] : 12.5, top = T ? sz * .72 : sz * 1.4, ib = [p[0] - sz / 2 - 1, p[1] - top, p[0] + sz / 2 + 1, p[1] + (T ? sz * .35 : 1)];
      if (!hot && !free(ib)) continue; const ly = T ? p[1] + sz * .3 + fs * .62 : p[1] + fs * .75, w = this.measure(g, q.name, fs, T && T.rank < 2 ? 700 : 600), lb = [p[0] - w / 2 - 3, ly - fs * .6, p[0] + w / 2 + 3, ly + fs * .6], wantName = hot || s > (T ? minS[q.kind] : 2.2); const nm = wantName && (hot || free(lb)); boxes.push(ib); if (nm) boxes.push(lb);
      // how long it takes to play; measuring a new place takes a moment, so spread that over frames
      let n = 0; if (PLACE_KINDS[q.kind] && feat('clocks')) { if (hot || lengthKnown(W.doc, q)) n = placeClocks(W.doc, q); else this.unclocked.push(q); }
      const cy = nm ? ly + fs * .6 + 7 : p[1] + 9, cb = [p[0] - n * 6.5 - 1, cy - 7, p[0] + n * 6.5 + 1, cy + 7];
      if (n && (hot || free(cb))) { boxes.push(cb); hits.push({ b: cb, poi: q }); jobs.push(() => drawClocks(g, n, p[0], cy)); }
      hits.push({ b: nm ? [Math.min(ib[0], lb[0]), ib[1], Math.max(ib[2], lb[2]), lb[3]] : ib, poi: q });
      jobs.push(() => { drawMarker(g, q.kind, p[0], p[1], hot ? sz * 1.2 : sz, { hot, secret: q.secret, ruined: q.ruined }); if (nm) this.text(g, q.name + (q.secret ? ' (secret)' : ''), p[0], ly, { size: fs, weight: T && T.rank < 2 ? 700 : 600, style: T ? '' : 'italic' }); });
    }
    const underline = b => { g.strokeStyle = INK.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(b[0], b[3]); g.lineTo(b[2], b[3]); g.stroke(); };
    // names of the big buildings
    if (s > 210 && this.show.towns && feat('signs')) for (const q of W.towns) { if (q.secret && this.viewer || veiled(q) || !onScreen(this.toScreen(q.x, q.y), TOWN_KINDS[q.kind].r * s * 1.5)) continue; for (const k of (cityIf(this, W, q) || NO_CITY).marks) {
      const a = this.toScreen(q.x + k.m[0], q.y + k.m[1]); if (!onScreen(a, 90)) continue; const hot = this.hover === q.id + k.id || this.selShop === q.id + k.id, fs = s > 500 ? 15 : 13, w = this.measure(g, k.name, fs, 700);
      // under the building, or over it if something is in the way; a castle is big enough to write on
      let y0 = 1e9, y1 = -1e9; for (const v of k.p) { y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]); } const up = (y0 - k.m[1]) * s - fs * .8, dn = (y1 - k.m[1]) * s + fs * .8, at = d => [a[0] - w / 2 - 4, a[1] + d - fs * .7, a[0] + w / 2 + 4, a[1] + d + fs * .7];
      const b = (k.kind === 'castle' ? [0, dn, up] : [dn, up, 0]).map(at).find(free) || (hot ? at(dn) : null); if (!b) continue; a[1] = (b[1] + b[3]) / 2; boxes.push(b); hits.push({ b, poi: q, mark: k }); jobs.push(() => { this.text(g, k.name, a[0], a[1], { size: fs, weight: 700, hw: 5 }); if (hot) underline(b); }); } }
    // the name of the landmark, at its foot
    if (s > 150 && this.show.towns && feat('signs')) for (const q of W.towns) { if (q.secret && this.viewer || veiled(q) || !onScreen(this.toScreen(q.x, q.y), TOWN_KINDS[q.kind].r * s * 1.5)) continue; const M = (cityIf(this, W, q) || NO_CITY).landmark; if (!M) continue; const a = this.toScreen(q.x + M.x, q.y + M.y), fs = s > 500 ? 15 : 13, w = this.measure(g, M.name, fs, 700), y = a[1] + M.foot * s * .7 + fs, b = [a[0] - w / 2 - 4, y - fs * .7, a[0] + w / 2 + 4, y + fs * .7]; if (!onScreen(a, 90) || !free(b)) continue; boxes.push(b); hits.push({ b, poi: q }); jobs.push(() => this.text(g, M.name, a[0], y, { size: fs, weight: 700, style: 'italic', hw: 5 })); }
    // houses with a name or a resident
    if (s > 420 && this.show.towns && feat('signs')) for (const q of W.towns) { if (!q.homes || !q.homes.length || q.secret && this.viewer || veiled(q)) continue; for (const h of (cityIf(this, W, q) || NO_CITY).homes) {
      const a = this.toScreen(q.x + h.at[0], q.y + h.at[1]); if (!onScreen(a, 90)) continue; const hot = this.hover === q.id + h.id || this.selShop === q.id + h.id, t = homeTitle(h), w = this.measure(g, t, 13, 600), b = [a[0] - w / 2 - 3, a[1] + .012 * s, a[0] + w / 2 + 3, a[1] + .012 * s + 17]; if (!hot && !free(b)) continue;
      boxes.push(b); hits.push({ b, poi: q, home: h }); jobs.push(() => { this.text(g, t, a[0], b[1] + 8, { size: 13, weight: 600, style: 'italic' }); if (hot) underline(b); }); } }
    // shops
    if (s > 420 && feat('signs')) for (const q of W.towns) { const T = TOWN_KINDS[q.kind], p = this.toScreen(q.x, q.y); if (!onScreen(p, T.r * s * 1.5) || !this.show.towns || q.ruined || veiled(q)) continue; for (const sh of (cityIf(this, W, q) || NO_CITY).shops) { const a = this.toScreen(q.x + sh.at[0], q.y + sh.at[1]); if (!onScreen(a, 60)) continue; const hot = this.hover === sh.id || this.selShop === q.id + sh.id, fs = 13, w = this.measure(g, sh.name, fs, 600), ib = [a[0] - 11, a[1] - 11, a[0] + 11, a[1] + 11]; if (!hot && !free(ib)) continue; const lb = [a[0] - w / 2 - 3, a[1] + 12, a[0] + w / 2 + 3, a[1] + 28], nm = hot || (s > 700 && free(lb)); boxes.push(ib); if (nm) boxes.push(lb); hits.push({ b: ib, poi: q, shop: sh }); if (nm) hits.push({ b: lb, poi: q, shop: sh });
      jobs.push(() => { g.beginPath(); g.arc(a[0], a[1], 11, 0, 7); g.fillStyle = hot ? INK.paper : INK.ink; g.fill(); g.lineWidth = 2; g.strokeStyle = hot ? INK.ink : INK.paper; g.stroke(); g.save(); g.translate(a[0] - 7, a[1] - 7); g.scale(14 / 24, 14 / 24); g.lineWidth = 2.6; g.strokeStyle = hot ? INK.ink : INK.paper; g.stroke(icon2d(sh.harbor ? 'anchor' : 'shop')); g.restore(); if (nm) this.text(g, sh.name, a[0], a[1] + 20, { size: fs, weight: 600 }); }); } }
    if (this.show.labels && feat('factions') && s > .9 && s < 40) for (const F of W.fronts) for (const f of F) {
      if (veiled(f)) continue; const p = this.toScreen(f.x, f.y), t = 'No man\'s land', fs = clamp(9 + s * 2.2, 12, 24), w = this.measure(g, t, fs, 700); if (!onScreen(p, w)) continue; const bs = []; for (let k = -2; k <= 2; k++) { const x = p[0] + Math.cos(this.lean(f.ang)) * k * w / 5, y = p[1] + Math.sin(this.lean(f.ang)) * k * w / 5; bs.push([x - w / 10, y - fs * .6, x + w / 10, y + fs * .6]); }
      if (!bs.every(free)) continue; boxes.push(...bs); g.save(); g.translate(p[0], p[1]); g.rotate(this.lean(f.ang)); this.text(g, t, 0, 0, { size: fs, weight: 700, style: 'italic', hw: 5 }); g.restore(); break;
    }
    // names of realms, seas, ranges...
    if (this.show.labels) for (const l of W.doc.labels.slice().sort((a, b) => (b.kind === 'nation') - (a.kind === 'nation'))) {
      const nat = l.kind === 'nation'; if (nat && !this.show.realms || veiled(l)) continue; if (nat && l.size * s < 340) { squeezeName(this, g, l, boxes, hits); continue; } const p = this.toScreen(l.x, l.y), len = l.size * s; if (!onScreen(p, len / 2) || len < (nat ? 90 : 62) || len > Math.max(this.w, 700) * (nat ? 1 : 1.5)) continue;
      const wet = l.kind === 'sea' || l.kind === 'bay' || l.kind === 'lake' || l.kind === 'river', str = nat ? l.name.toUpperCase() : l.name; let fs = nat ? clamp(len * .052, 11, 34) : clamp(len * .085, 11, 26), space = nat ? fs * .22 : wet ? fs * .06 : fs * .1; let w = this.measure(g, str, fs, nat ? 700 : 500) + space * str.length; if (w > len * 1.35) { const k = len * 1.35 / w; fs *= k; space *= k; w *= k; } if (fs < 9.5) continue;
      const la = this.lean(l.ang), ca = Math.cos(la), sa = Math.sin(la), off = l.kind === 'river' ? -fs * .8 : l.kind === 'range' ? fs * .2 : 0; const bs = []; let ok = true; for (let k = 0, n = Math.ceil(w / 34); k <= n; k++) { const u = (k / n - .5) * w, b = [p[0] + ca * u - 10, p[1] + sa * u + off - fs * .6, p[0] + ca * u + 10, p[1] + sa * u + off + fs * .6]; if (!free(b)) { ok = false; break; } bs.push(b); } if (!ok && l.id !== this.hover) continue; boxes.push(...bs); bs.forEach(b => hits.unshift({ b, label: l }));
      g.save(); g.translate(p[0], p[1]); g.rotate(la); this.text(g, str, 0, off, { size: fs, weight: nat ? 700 : 500, style: nat ? '' : 'italic', space, halo: l.kind === 'sea' || l.kind === 'bay' ? INK.sea : INK.paper, hw: 5, alpha: nat ? .82 : .92 }); g.restore();
    }
    drawWhispers(this, g, boxes); for (let i = jobs.length - 1; i >= 0; i--) jobs[i]();
    drawJobMarks(this, g); if (!this.viewer) drawMemos(this, g, hits); drawMeasure(this, g); drawParty(this, g, hits); if (this.brush) this.brush.draw(this, g);
    this.hits = hits; this.scaleBar(g);
  }
  measure(g, t, fs, w) { const k = t + '|' + w; this.mw = this.mw || new Map(); let v = this.mw.get(k); if (!v) { g.font = `${w} 20px ${SERIF}`; v = g.measureText(t).width / 20; this.mw.set(k, v); } return v * fs; }
  scaleBar(g) { const want = 110 / this.s, p = 10 ** Math.floor(Math.log10(want)), m = [1, 2, 5, 10].map(k => k * p).filter(v => v <= want).pop(), w = m * this.s, x = this.inset[0] + 18, y = this.h - 18, t = m >= 1 ? `${m} mile${m > 1 ? 's' : ''}` : `${Math.round(m * 5280 / 10) * 10} feet`; for (const q of [[INK.paper, 6], [INK.ink, 2]]) { g.strokeStyle = q[0]; g.lineWidth = q[1]; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y - 6); g.stroke(); } this.text(g, t, x + w / 2, y - 12, { size: 13, weight: 600 }); }
}
