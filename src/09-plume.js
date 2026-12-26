// ---------- smoke from the chimneys, painted like clouds: round puffs with one ink line around the plume, lit from the side the sun is on ----------
// Where a chimney ends is kept in the `smoke` of its model: [x, y, how high, how much, what kind] (08-trim.js, 08-trades.js)
// Homes light their fires morning and evening, and more of them when it is cold. A forge, an oven or a kitchen smokes all day
const SMOKE = { far: .4, rise: .0165, drift: .011, life: 13 }, SMOKE_WIND = [.82, .57];
// four puffs in a square, in the way of the clouds in 09-vista.js, but without the line around them: every puff is put down in ink first, a little bigger, and
// then all of them in color, so one line runs around the whole plume. red is ink, green and blue how light it is with the sun on the left and on the right
function smokeSheet() {
  const N = 256, make = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; }, sheet = make(N * 2), g = sheet.getContext('2d'), layer = make(N), L2 = layer.getContext('2d');
  for (let n = 0; n < 4; n++) {
    const r = makeRng(2210 + n * 7), m = 5 + n % 3, puffs = [[128, 132, 62]]; for (let i = 0; i < m; i++) { const a = i / m * 6.2832 + r() * .5; puffs.push([128 + Math.cos(a) * (42 + r() * 12), 130 + Math.sin(a) * (36 + r() * 12), 30 + r() * 17]); }
    const body = (g, dx = 0, dy = 0, k = 1, grow = 0) => { g.beginPath(); for (const [x, y, R] of puffs) { g.moveTo(x + dx * R + R * k + grow, y + dy * R); g.arc(x + dx * R, y + dy * R, R * k + grow, 0, 6.2832); } };
    for (const part of [0, 1, 2]) {
      const g2 = L2; g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalCompositeOperation = 'source-over'; g2.clearRect(0, 0, N, N); g2.save(); const tone = v => part === 1 ? `rgb(0,${Math.round(v * 255)},0)` : `rgb(0,0,${Math.round(v * 255)})`;
      if (part) { const s = part === 1 ? -1 : 1; body(g2); g2.clip(); g2.fillStyle = tone(.02); g2.fillRect(0, 0, N, N); g2.fillStyle = tone(.5); body(g2, s * .2, -.22, .95); g2.fill(); g2.fillStyle = tone(1); body(g2, s * .36, -.4, .68); g2.fill(); }
      else { body(g2); g2.clip(); g2.strokeStyle = 'rgb(255,0,0)'; g2.lineCap = 'round'; for (const [x, y, R, from, to] of [[92 + r() * 14, 168, 44, -2.7, -.5], [160 + r() * 14, 160 + r() * 12, 38, -2.3, -.35]]) for (let q = 0; q < 16; q++) { const a = lerp(from, to, q / 16); g2.lineWidth = Math.max(.7, Math.sin((q + .5) / 16 * Math.PI) * 6); g2.beginPath(); g2.arc(x, y, R, a, a + (to - from) / 16 + .02); g2.stroke(); } }
      g2.restore(); g.globalCompositeOperation = 'lighter'; g.drawImage(layer, n % 2 * N, (n >> 1) * N);
    }
  } return sheet;
}
// every chimney of a town, once. Only in worlds that have the shops of era 5, so that an older one looks as it did. [x, y, how high, how much, kind, a number of its own]
function smokeSpots(C, poi, theme) { if (!C.trades) return []; const L = citySolids(C, poi, theme, world.T); if (C.smokes && C.smokes.L === L && C.smokes.hill === C.hill) return C.smokes.l; const l = L.filter(q => q.smoke).map(q => { const [x, y, z, much, kind] = q.smoke, h = z + liftOf(C, poi), up = hillLift(C, q); return [x, y, h + (up ? up(x, y, h) : 0), much, kind || '', hash01(74, Math.round(x * 9999), Math.round(y * 9999))]; }); C.smokes = { L, hill: C.hill, l }; return l; }
// how many of the homes have a fire going
const smokeHomes = hour => clamp(.22 + (SEASON === 'winter' ? .4 : SEASON === 'fall' ? .12 : 0) + .4 * Math.max(0, 1 - Math.abs(hour - 7.5) / 2.5, 1 - Math.abs(hour - 19) / 3.5), 0, .9);
// the puffs of one chimney at a moment, oldest first: where, how big, turned how far, mirrored or not, which of the four, how solid, and its age
function smokePuffs([x, y, z, much, , own], t, n, wind) {
  const l = [], m = Math.sqrt(much); for (let i = 0; i < n; i++) {
    const a = t / SMOKE.life + i / n + own * 7, u = a % 1, id = Math.floor(a) * 8 + i, h = hash01(75, id, Math.floor(own * 9999)), g = hash01(76, id, Math.floor(own * 9999));
    const size = (.0008 + .0052 * u ** .8) * (.78 + h * .44) * m, go = SMOKE.drift * wind * u ** 1.5 * m, sway = Math.sin(t * .5 + u * 5 + own * 9) * .0009 * u;
    l.push({ x: x + SMOKE_WIND[0] * go - SMOKE_WIND[1] * sway, y: y + SMOKE_WIND[1] * go + SMOKE_WIND[0] * sway, z: z + size * .3 + SMOKE.rise * u ** .85 * m / (.6 + wind * .4), size, turn: (g - .5) * .9 + Math.sin(t * .2 + h * 9) * .1, flip: h > .5 ? 1 : 0, cell: Math.floor(g * 3.99), a: smooth(0, .05, u) * (1 - smooth(.5, 1, u)), u });
  } return l.sort((a, b) => b.u - a.u);
}

// ----- on the tilted map. It goes on between the houses and the names, and the evening darkens it with the rest -----
const PLUME_FROM = 1500, plumeStill = matchMedia('(prefers-reduced-motion: reduce)').matches, plumeInks = new Map(); let plumeSheet = null;
// the four puffs in the colors of the map: [in ink, in color with the light on one side, and on the other]
function plumeArt(right, kind) {
  const key = [INK.ink, INK.paper, INK.sea, right, kind].join(); let A = plumeInks.get(key); if (A) return A; if (plumeInks.size > 24) plumeInks.clear();
  if (!plumeSheet) { const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 256; g.imageSmoothingQuality = 'high'; g.drawImage(smokeSheet(), 0, 0, 256, 256); plumeSheet = g.getImageData(0, 0, 256, 256).data; }
  const tint = c => kind === 'odd' ? mixCol(c, '#7fd08a', .42) : kind === 'dark' ? mixCol(c, '#4a4038', .16) : c, lit = rgbOf(tint(INK.ground && !INK.dark ? '#fffaf2' : INK.dark && INK.ground ? mixCol(INK.paper, INK.ink, .62) : INK.paper)), half = rgbOf(tint(INK.ground && !INK.dark ? '#e9dcd0' : mixCol(INK.paper, INK.ink, INK.ground ? .48 : .06))), dim = rgbOf(tint(INK.ground && !INK.dark ? '#cbbfc4' : mixCol(INK.paper, INK.ink, INK.ground ? .36 : .12))), ink = rgbOf(INK.ground && INK.dark ? INK.sea : INK.ink), P = plumeSheet;
  const make = side => { const c = document.createElement('canvas'), g = c.getContext('2d'), d = g.createImageData(256, 256), D = d.data; c.width = c.height = 256; for (let i = 0; i < P.length; i += 4) { if (!P[i + 3]) continue; const v = side < 0 ? 0 : lerp(P[i + 1], P[i + 2], side) / 255, r = side < 0 ? 1 : P[i] / 255, a = smooth(.2, .3, v), b = smooth(.62, .74, v); for (let k = 0; k < 3; k++) D[i + k] = lerp(lerp(lerp(dim[k], half[k], a), lit[k], b), ink[k], r); D[i + 3] = P[i + 3]; } g.putImageData(d, 0, 0); return c; };
  plumeInks.set(key, A = [make(-1), make(right), make(1 - right)]); return A;
}
// the towns that stand on the map now with their chimneys, and whether there is any smoke to show
function plumeTowns(v) {
  if (!feat('smoke')) return []; const s = v.s, W = v.world, kept = v.t3d && v.t3d.gl && v.t3d.sol && v.t3d.sol.kept; if (!kept || !(s > PLUME_FROM) || !(v.tilt > .01) || eraOf(W.T) < 5) return [];
  return W.towns.filter(q => !q.ruined && !(q.secret && v.viewer) && !veiled(q) && !gone(q) && kept.has(q.id) && dist(q.x, q.y, v.x, v.y) * s < Math.max(v.w * 3, v.h * 4) + TOWN_KINDS[q.kind].r * s * 2);
}
function plumeDraw(v, g, now) {
  const l = plumeTowns(v); v.plumes = 0; if (!l.length) return; const s = v.s, T = v.world.T, put = tiltedAt(v), es = v.elevScale(), base = v.hillFrom(), rad = v.tilt * Math.PI / 180, st = Math.sin(rad), ct = Math.cos(rad), F = v.tiltFocal(), show = smooth(PLUME_FROM, PLUME_FROM * 1.5, s), hour = v.time == null ? NOON : v.time, share = smokeHomes(hour), all = [];
  for (const q of l) { const C = getCity(v.world, q); for (const c of smokeSpots(C, q, v.world.doc.params.theme)) {
    if (c[4] === 'home' && c[5] > share) continue; const x = q.x + c[0], y = q.y + c[1], e = elevAt(T, x, y), p = put(x, y, e * es + (c[2] - base) * s); if (p[0] < -80 || p[0] > v.w + 80 || p[1] < -40 || p[1] > v.h + 160) continue; all.push([p[1], q, c, Math.hypot(p[0] - v.w / 2, p[1] - v.h / 2), e * es]); } }
  if (!all.length) return; const most = LITE ? 14 : 40, few = all.length > most ? all.sort((a, b) => a[3] - b[3]).slice(0, most) : all; few.sort((a, b) => a[0] - b[0]); v.plumes = few.length;
  const S = sunAt(hour), sx = -S.dx * Math.cos(v.turn) + S.dy * Math.sin(v.turn), right = Math.round((.5 + .5 * clamp(sx * 1.4, -1, 1)) * 4) / 4, t = plumeStill || !feat('anim') ? 40 : now / 1000, wind = 1 + ((WEATHERS[skyShown] || {}).wind || 1) * .2 * skyLevel, n = LITE ? 9 : 11;
  g.save(); g.imageSmoothingEnabled = true; const M = g.getTransform();
  for (const [, q, c, , e] of few) {
    const A = plumeArt(right, c[4] === 'odd' ? 'odd' : c[3] > 1.5 ? 'dark' : ''), puffs = smokePuffs(c, t, n, wind).map(o => { const X = q.x + o.x, Y = q.y + o.y, up = e + (o.z - base) * s, b = v.spin((X - v.x) * s, (Y - v.y) * s)[1], k = F / Math.max(F * .14, F - b * st - up * ct); return [put(X, Y, up), o.size * s * k, o]; });
    for (const ink of [1, 0]) for (const [p, r0, o] of puffs) { const r = ink ? r0 * 1.03 + 1.1 : r0, co = Math.cos(o.turn), si = Math.sin(o.turn), f = o.flip ? -1 : 1; g.globalAlpha = (ink ? o.a * o.a : o.a) * show * .94; g.setTransform(M.a * co * f, M.a * si * f, -M.a * si, M.a * co, M.a * p[0] + M.e, M.a * p[1] + M.f); g.drawImage(A[ink ? 0 : 1 + o.flip], (o.cell & 1) * 128, (o.cell >> 1) * 128, 128, 128, -r, -r, r * 2, r * 2); }
  }
  g.restore();
}
// between two drawings of the map only the smoke moves: the picture of the land and houses is still there, and the smoke and the names go over it again
function plumeStep(v, now) {
  if (!v.plumes || plumeStill || !(v.tilt > .01) || !feat('anim') || v.plumeCost > 45) return; if (now - (v.plumeAt || 0) < Math.max(LITE ? 120 : 66, (v.plumeCost || 0) * 7) || !$('#dun').hidden || skyFrame.off && skyFrame.off()) return;
  const t0 = performance.now(), g = v.g, d = v.dpr; v.plumeAt = now; g.setTransform(d, 0, 0, d, 0, 0); g.drawImage(v.t3d.glC, 0, 0, v.w, v.h); plumeDraw(v, g, now); v.overlay(g, true); v.plumeCost = lerp(v.plumeCost || 0, performance.now() - t0, .2);
}
