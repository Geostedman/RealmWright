// ---------- towns on hills: how high the ground under a town lies ----------
// Only what is drawn. Streets, houses and roads are laid out as if everything were level, so older worlds keep their towns as they were.
// Heights are kept at the corners of a grid. Between them the ground is flat triangles, the same ones the street view draws, so feet and doorsteps meet it
const HILL_N = 128, HILL_TOP = { capital: .19, city: .145, town: .08, village: .032 }, HILL_FROM = 40, HILL_LINE = .25;   // miles up, the scale from which it shows, and how much of it the contour lines count
let hillVer = 0;                                 // goes up whenever a town has been laid out, so the tilted map makes its ground again
// What kind of ground a town has, read from the land it was built on. lay: one hill with the castle on it, steps cut into a hillside, a spur running down
// from higher ground, two hills, a hollow with a high rim, a river valley, everything rising to one side, or small knolls. much: how high. up: which way the land rises
function hillLay(world, poi, C, coast, wetAll, river) {
  const T = world.T, here = elevAt(T, poi.x, poi.y), R = C.R; let gx = 0, gy = 0, ring = 0, lo = 9, hi = 0, hills = 0, peaks = 0, n = 0;
  for (const r of [3, 6]) for (let k = 0; k < 12; k++) { const c = Cos(k * .5236), s = Sin(k * .5236), x = clamp(poi.x + c * r, 0, WW - .01), y = clamp(poi.y + s * r, 0, WH - .01), e = elevAt(T, x, y), l = T.relief[cellAt(x, y)]; gx += c * e; gy += s * e; ring += e; lo = Math.min(lo, e); hi = Math.max(hi, e); n++; if (l === 1) hills++; if (l === 2) peaks++; }
  ring /= n; const g = Hypot(gx, gy), h = hash01(poi.seed, 71, 3), of = l => l[Math.floor(h * l.length)], rough = clamp((hi - lo) / .16, 0, 1), wild = peaks > 1 ? 2 : hills + peaks > 4 || rough > .8 ? 1 : 0, swamp = T.biome[cellAt(poi.x, poi.y)] === B.SWAMP;
  const up = g > .02 ? [gx / g, gy / g] : null, much = (swamp ? .16 : [.34, .8, 1.15][wild] + .22 * rough) + (coast && !swamp ? .22 : 0); let split = false; for (let k = 0; k < 24 && !split; k++) split = river(Cos(k * .2618) * R * .55, Sin(k * .2618) * R * .55) < .01;
  const lay = swamp ? 'knolls' : split || river(0, 0) < R * .3 ? 'valley' : wetAll > .42 ? 'crown' : coast ? of(wild ? ['terrace', 'slope', 'ridge', 'crown', 'twin'] : ['slope', 'crown', 'knolls', 'slope', 'twin']) : wild === 2 ? here > ring ? of(['ridge', 'crown']) : of(['slope', 'terrace', 'ridge']) : wild ? here > ring + .012 ? of(['crown', 'twin']) : here < ring - .02 ? 'hollow' : of(['twin', 'ridge', 'knolls', 'terrace']) : of(['knolls', 'crown', 'slope']);
  return { lay, much: Math.min(1.3, much), up };
}
// river: how far it is to the nearest river bank
function townHill(world, C, poi, river) {
  const N = HILL_N, n = N + 1, R = C.R * 1.7, d = 2 * R / N, H = new Float32Array(n * n), wet = new Uint8Array(n * n), far = new Float32Array(n * n), at = k => k * d - R, all = f => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) f(j * n + i, at(i), at(j)); };
  // water, bridges, docks and the quay stay where they are
  const Y = C.port, raw = new Uint8Array(n * n); all((k, x, y) => { raw[k] = !C.dry(x, y) ? 1 : 0; wet[k] = river(x, y) < d * 1.1 || C.bridges.some(b => segLen(x, y, b) < d * 1.2 + .022) || C.piers.some(p => segDist(x, y, p.x, p.y, p.x2, p.y2) < d * 1.2 + .01) ? 1 : 0; if (Y) { const a = (x - Y.x) * Y.u[0] + (y - Y.y) * Y.u[1], c = (y - Y.y) * Y.u[0] - (x - Y.x) * Y.u[1]; if (a > -.12 - d && a < .24 && Math.abs(c) < Y.w + .03 + d) wet[k] = 1; } });
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (raw[j * n + i]) for (let b = Math.max(0, j - 1); b <= Math.min(N, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(N, i + 1); a++) wet[b * n + a] = 1;
  // go over the grid both ways: nothing may lie higher than its neighbours by more than this
  const ease = (F, step) => { for (let r = 0; r < 2; r++) { for (let k = 0; k < n * n; k++) { const i = k % n; if (i) F[k] = Math.min(F[k], F[k - 1] + step); if (k >= n) { F[k] = Math.min(F[k], F[k - n] + step); if (i) F[k] = Math.min(F[k], F[k - n - 1] + step * 1.414); if (i < N) F[k] = Math.min(F[k], F[k - n + 1] + step * 1.414); } } for (let k = n * n - 1; k >= 0; k--) { const i = k % n; if (i < N) F[k] = Math.min(F[k], F[k + 1] + step); if (k < n * N) { F[k] = Math.min(F[k], F[k + n] + step); if (i < N) F[k] = Math.min(F[k], F[k + n + 1] + step * 1.414); if (i) F[k] = Math.min(F[k], F[k + n - 1] + step * 1.414); } } } };
  let sea = 0, round = 0; all((k, x, y) => { far[k] = wet[k] ? 0 : 9; if (Hypot(x, y) < C.R * 1.3) { round++; if (raw[k] && river(x, y) > .012) sea++; } }); ease(far, d); const coast = sea > n * n * .02, { lay, much, up } = hillLay(world, poi, C, coast, sea / round, river), top = HILL_TOP[poi.kind] * much * (.85 + .3 * hash01(poi.seed, 73, 1));
  // the high point: the castle, or the temple, or else some way from the water
  const turn = hash01(poi.seed, 74, 2) * 6.2832, castle = C.castle ? polyMid(C.castle.keep) : null; let P = castle || C.temple && C.temple.m; if (!P) { let best = -1; all((k, x, y) => { if (Hypot(x, y) > C.R * .55) return; const v = Math.min(far[k], C.R * .6) + .3 * (x * Cos(turn) + y * Sin(turn)); if (v > best) { best = v; P = [x, y]; } }); }
  // up from the water where there is any, else the way the land around rises
  let U = up || [Cos(turn), Sin(turn)]; if (coast) { let x = 0, y = 0; all((k, a, b) => { if (raw[k] && Hypot(a, b) < C.R * 1.5) { x -= a; y -= b; } }); const l = Hypot(x, y); if (l > 1) U = [x / l, y / l]; } const V = [-U[1], U[0]], r0 = C.R * 1.12, bump = (x, y, a, b, r) => 1 - smooth(0, r, Hypot(x - a, y - b)), swell = (x, y, f, q) => Sin(x * f / C.R + q * 6.3) * Cos(y * f / C.R + q * 11.1);
  const q = hash01(poi.seed, 75, 9), other = C.temple && castle && dist(...C.temple.m, ...P) > C.R * .4 ? C.temple.m : [P[0] - U[0] * C.R * .85 + V[0] * C.R * (q - .5), P[1] - U[1] * C.R * .85 + V[1] * C.R * (q - .5)];
  // the lie of the land here, as the map has it, from 0 at its lowest to 1 at its highest. A town on nearly level ground gets less of it
  const m = 20, E = new Float32Array((m + 1) * (m + 1)); let lo = 9, hi = 0; for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) { const x = (i / m * 2 - 1) * R, y = (j / m * 2 - 1) * R, X = poi.x + x, Y2 = poi.y + y, e = E[j * (m + 1) + i] = X > 0 && Y2 > 0 && X < WW && Y2 < WH ? elevAt(world.T, X, Y2) : 0; if (Hypot(x, y) < C.R * 1.2) { lo = Math.min(lo, e); hi = Math.max(hi, e); } }
  const own = .65 * smooth(.002, .02, hi - lo), lie = (x, y) => { const u = clamp((x + R) / R / 2 * m, 0, m - .001), v = clamp((y + R) / R / 2 * m, 0, m - .001), i = Math.floor(u), j = Math.floor(v), k = j * (m + 1) + i; return clamp((lerp(lerp(E[k], E[k + 1], u - i), lerp(E[k + m + 1], E[k + m + 2], u - i), v - j) - lo) / Math.max(1e-6, hi - lo), 0, 1.15); };
  const form = {
    crown: (x, y) => bump(x, y, ...P, r0),
    terrace: (x, y) => { const v = bump(x, y, ...P, r0) * 4, f = Math.floor(v); return (f + smooth(.3, 1, v - f)) / 4; },
    ridge: (x, y) => { const a = (x - P[0]) * U[0] + (y - P[1]) * U[1], b = (x - P[0]) * V[0] + (y - P[1]) * V[1]; return (1 - smooth(0, C.R * .75, Math.abs(b + Sin(a / C.R * 2.4 + q * 6) * C.R * .16))) * (1 - .55 * smooth(0, C.R * 1.4, Math.abs(a))); },
    twin: (x, y) => Math.max(bump(x, y, ...P, C.R * .72), .8 * bump(x, y, ...other, C.R * .62)),
    hollow: (x, y) => .95 * smooth(C.R * .12, C.R * .95, Hypot(x + U[0] * C.R * .15, y + U[1] * C.R * .15)) * (.7 + .3 * Sin(Atan2(y, x) * 2 + q * 6)) + (castle ? .8 * bump(x, y, ...P, C.R * .5) : 0),
    valley: (x, y) => { let f = river(x, y); if (coast) f = Math.min(f, far[Math.round((y + R) / d) * n + Math.round((x + R) / d)]); return smooth(0, C.R * .8, f) * (.72 + .28 * Sin(x * 3 / C.R + y * 2 / C.R + q * 6)); },
    slope: (x, y) => .95 * smooth(-C.R * .9, C.R * .95, x * U[0] + y * U[1]),
    knolls: (x, y) => .5 + .42 * swell(x, y, 5.2, q) + (castle ? .4 * bump(x, y, ...P, C.R * .5) : 0)
  }[lay], land = (x, y) => top * (lerp(Math.min(1, form(x, y)), lie(x, y), own) + (coast ? .3 : .06) + .05 * swell(x, y, 8, q + .3));
  // level places: the market square and the castle yard
  const level = [], mid = C.fountain || C.plaza && polyMid(C.plaza); if (mid) level.push([mid[0], mid[1], .05, .17, land(...mid)]); if (castle) { const w = Math.max(...C.castle.wall.map(p => dist(p[0], p[1], ...castle))); level.push([...castle, w + .01, w + .13, land(...castle)]); }
  all((k, x, y) => { if (wet[k]) return; let h = land(x, y); for (const [a, b, r, s, z] of level) h = lerp(z, h, smooth(r, s, Hypot(x - a, y - b))); H[k] = Math.max(0, h) * (1 - smooth(1.05, 1.67, Hypot(x, y) / C.R)); });
  ease(H, d * (lay === 'terrace' ? .19 : .155)); const F = new Float32Array(n * n); for (let r = 0; r < 3; r++) { F.set(H); for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const k = j * n + i; if (!wet[k]) H[k] = (F[k] * 4 + (F[k - 1] + F[k + 1] + F[k - n] + F[k + n]) * 2 + F[k - n - 1] + F[k - n + 1] + F[k + n - 1] + F[k + n + 1]) / 16; } }
  let most = 0; for (let k = 0; k < n * n; k++) most = Math.max(most, H[k]); hillVer++; return { H, R, d, n, lay, coast, most };
}
// how high the ground is there, in miles, measured from the middle of the town
function hillAt(C, x, y) {
  const G = C.hill; if (!G) return 0; const u = (x + G.R) / G.d, v = (y + G.R) / G.d, i = Math.floor(u), j = Math.floor(v); if (!(i >= 0 && j >= 0 && i < G.n - 1 && j < G.n - 1)) return 0;
  const f = u - i, g = v - j, k = j * G.n + i, H = G.H, b = H[k + 1], c = H[k + G.n]; return f + g <= 1 ? H[k] + (b - H[k]) * f + (c - H[k]) * g : H[k + G.n + 1] + (c - H[k + G.n + 1]) * (1 - f) + (b - H[k + G.n + 1]) * (1 - g);
}
// the same for the map, where a town ends with its hill: what lies further out is the land of the map itself
const hillOnly = (C, x, y) => C.hill && Math.abs(x) < C.hill.R && Math.abs(y) < C.hill.R ? hillAt(C, x, y) : 0;
// how far up each corner of a model goes. A house stands level from the eaves up while its foot follows the street, and long or low things lie along the ground
function hillLift(C, S, ox = 0, oy = 0) {
  if (!C || !C.hill || !C.hill.most) return null; const up = (x, y) => hillAt(C, x + ox, y + oy); if (S.stamp) return null; let top = S.wall || 0, wide = 0;
  if (S.over) { const b = up(...S.over); return () => b; }
  if (!top) for (const f of S.house ? S.faces.slice(0, S.eave) : S.faces) for (const p of f.p) { top = Math.max(top, p[2] || 0); if (!S.house) wide = Math.max(wide, Math.abs(p[0] - S.x), Math.abs(p[1] - S.y)); }
  if (S.follow || S.g || wide > .03 || top < .0016) return up; const base = up(S.x, S.y); return (x, y, z) => z >= top ? base : lerp(up(x, y), base, z > 0 ? z / top : 0);
}
// the towns of a world that are laid out, with their hills
function hillTowns(W) {
  const K = W.hills; if (K && K.ver === hillVer && K.towns === W.towns && K.n === W.towns.length) return K.l;
  const l = []; for (const q of W.towns) { const C = W.cities.get(q.id); if (C && C.hill && C.hill.most) l.push([q, C]); } W.hills = { ver: hillVer, towns: W.towns, n: W.towns.length, l }; return l;
}
const hillBy = (W, x, y, r) => { for (const e of hillTowns(W)) if (Math.abs(x - e[0].x) < e[1].hill.R + r && Math.abs(y - e[0].y) < e[1].hill.R + r) return e; return null; };
function hillUp(W, x, y) { const e = hillBy(W, x, y, 0); return e ? hillAt(e[1], x - e[0].x, y - e[0].y) : 0; }
// light and shade on the slopes, for the flat map. x, y: where the middle of the town is on this tile
function hillShade(g, C, x, y, s) {
  if (!C.hill || !C.hill.most || s < 60) return; const n = 48, q = TILE / n, c = document.createElement('canvas'); c.width = c.height = n + 2; const a = c.getContext('2d'), I = a.createImageData(n + 2, n + 2), dark = rgbOf(INK.ink), e = .02; let any = false;
  for (let j = 0; j < n + 2; j++) for (let i = 0; i < n + 2; i++) { const u = ((i - .5) * q - x) / s, v = ((j - .5) * q - y) / s, k = ((hillOnly(C, u + e, v) - hillOnly(C, u - e, v)) + (hillOnly(C, u, v + e) - hillOnly(C, u, v - e))) / (2 * e) * .707, o = (j * (n + 2) + i) * 4, w = clamp(Math.abs(k) * 1.5, 0, .15); if (w < .004) continue; any = true; const lit = k > 0; for (let t = 0; t < 3; t++) I.data[o + t] = lit ? 255 : dark[t]; I.data[o + 3] = (lit ? w * 1.1 : w) * 255; }
  if (!any) return; a.putImageData(I, 0, 0); g.save(); g.imageSmoothingEnabled = true; g.drawImage(c, -q, -q, (n + 2) * q, (n + 2) * q); g.restore();
}
