// ---------- solid buildings: every house, wall, tower and landmark as a small shaded model ----------
// A solid is a list of flat faces in miles, relative to its town or place: x east, y south, z up.
// The flat map draws them leaning straight up the page; the 3D view draws the same faces in perspective.

const mixCol = (a, b, t) => { const p = rgbOf(a), q = rgbOf(b); return '#' + p.map((c, i) => Math.round(lerp(c, q[i], t)).toString(16).padStart(2, '0')).join(''); };
// The sun over the models: which way shadows fall (radians, east is 0 and north is -1.57) and how long, in heights, by the hour.
// It swings a little ahead of the real one, so that at noon there is still a shadow to see
const SUN_PATH = [[5, -3.1, 3], [7, -2.75, 1.9], [9, -2, 1.1], [10.5, -1.3, .85], [12, -.45, .75], [15, -.2, 1.05], [17, -.05, 1.8], [19.5, .05, 3]];
const suns = new Map();
function sunAt(h) {
  h = Math.round((h == null ? 12 : h) * 4) / 4; let S = suns.get(h); if (S) return S;
  const t = clamp(h, 5, 19.5); let i = 1; while (i < SUN_PATH.length - 1 && SUN_PATH[i][0] < t) i++; const a = SUN_PATH[i - 1], b = SUN_PATH[i], u = (t - a[0]) / (b[0] - a[0]), day = smooth(5.2, 6.4, h) * (1 - smooth(18.4, 19.8, h)), moon = Math.max(1 - smooth(4.2, 5.2, h), smooth(19.8, 20.8, h));
  const ang = day > 0 ? lerp(a[1], b[1], u) : -.8, len = day > 0 ? lerp(a[2], b[2], u) : .8, dx = Math.cos(ang) * len, dy = Math.sin(ang) * len, l = Math.hypot(dx, dy, 1), L = [-dx / l, -dy / l, 1 / l].map((c, k) => lerp([-.52, .24, .82][k], c, day)), n = Math.hypot(...L);
  S = { dx, dy, dark: Math.max(day, moon * .5), light: L.map(c => c / n) }; S.id = [dx, dy, S.dark, ...S.light].map(c => c.toFixed(2)).join();
  // hills keep the mapmaker's light from the north-west, except early in the day, when it comes from the north-east
  const e = lerp(.62, -.62, h < 6 ? 1 - smooth(4, 6, h) : smooth(7, 11.5, h)); S.hills = [e, -Math.sqrt(.698 - e * e), .55];
  suns.set(h, S); return S;
}
let SUN = sunAt(12);                             // the light the flat map is being drawn in
const litBy = (n, L) => clamp(.58 + .42 * (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]), .3, 1);
const shadowInk = () => !feat('shadows') ? 0 : (INK.dark ? .3 : INK.ground ? .27 : .15);
const SOLID_LEAN = .62;                          // how far up the page a mile of height goes on the flat map
let SOLID_TOWN = 150, SOLID_SITE = 60;           // tile scale at which models take over from flat shapes

const solidOf = (x, y) => ({ x, y, sort: y, faces: [], base: null, h: 0 });
const DRESS_FROM = 1400;                         // the scale from which houses show their shutters and beams
let TINY = false;                                // while set, new faces are details too small to draw from far off
const tiny = f => { const was = TINY; TINY = true; f(); TINY = was; };
function solidFace(S, pts, c, n, win) {
  if (!n) {
    const [a, b, d] = pts, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[2] < 0) n = n.map(q => -q);
  }
  const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map(q => q / l);
  S.faces.push({ p: pts, c, n, win, tiny: TINY });
  for (const q of pts) S.h = Math.max(S.h, q[2]);
}
const wound = p => polyArea(p) < 0 ? p.slice().reverse() : p;
// sides from one outline up to another with the same corners, and a lid. A tiny top makes a spire
function solidRise(S, p0, z0, p1, z1, c, lid, win) {
  if (polyArea(p0) < 0) { p0 = p0.slice().reverse(); p1 = p1.slice().reverse(); } if (!S.base) S.base = p0;
  const n = p0.length, order = p0.map((_, i) => i).sort((a, b) => p0[a][1] + p0[(a + 1) % n][1] - p0[b][1] - p0[(b + 1) % n][1]);
  for (const i of order) {
    const j = (i + 1) % n, a = p0[i], b = p0[j], A = p1[i], B = p1[j], l = dist(a[0], a[1], b[0], b[1]); if (l < 1e-6) continue;
    const ox = (b[1] - a[1]) / l, oy = -(b[0] - a[0]) / l, run = ((a[0] + b[0] - A[0] - B[0]) * ox + (a[1] + b[1] - A[1] - B[1]) * oy) / 2;
    const top = dist(A[0], A[1], B[0], B[1]) < 1e-6 ? [[A[0], A[1], z1]] : [[B[0], B[1], z1], [A[0], A[1], z1]];
    solidFace(S, [[a[0], a[1], z0], [b[0], b[1], z0], ...top], c, [ox * (z1 - z0), oy * (z1 - z0), run], win);
  }
  if (lid) solidFace(S, p1.map(q => [q[0], q[1], z1]), lid, [0, 0, 1]);
}
const solidBlock = (S, p, z0, z1, c, lid, win) => solidRise(S, p, z0, p, z1, c, lid === undefined ? c : lid, win);
const shrink = (p, k, m = polyMid(p)) => p.map(q => [lerp(m[0], q[0], k), lerp(m[1], q[1], k)]);
const ngon = (x, y, r, n = 8, a0 = .39) => Array.from({ length: n }, (_, i) => [x + Math.cos(a0 + i / n * 6.2832) * r, y + Math.sin(a0 + i / n * 6.2832) * r]);
const slab = (x, y, w, d, a = 0) => [[-w, -d], [w, -d], [w, d], [-w, d]].map(q => [x + (q[0] * Math.cos(a) - q[1] * Math.sin(a)) / 2, y + (q[0] * Math.sin(a) + q[1] * Math.cos(a)) / 2]);
const solidSpire = (S, p, z0, z1, c) => { const m = polyMid(p); solidRise(S, p, z0, p.map(() => m), z1, c, null); };
// a ridged roof over four corners, with sloped ends if hip > 0
function solidRoof(S, p, z0, z1, c, wall, hip) {
  p = wound(p); if (!S.base) S.base = p; if (p.length !== 4) return solidRise(S, p, z0, shrink(p, .3), z1, c, c);
  const o = dist(p[0][0], p[0][1], p[1][0], p[1][1]) > dist(p[1][0], p[1][1], p[2][0], p[2][1]) ? 0 : 1, [A, B1, E, F] = [0, 1, 2, 3].map(i => p[(o + i) % 4]), l = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const m1 = l(A, F, .5), m2 = l(B1, E, .5), r1 = [...l(m1, m2, hip || 0), z1], r2 = [...l(m1, m2, 1 - (hip || 0)), z1], g = q => [q[0], q[1], z0];
  const ends = [[F, A, r1], [B1, E, r2]], sides = [[A, B1, r2, r1], [E, F, r1, r2]];
  for (const e of ends) { const dx = e[1][0] - e[0][0], dy = e[1][1] - e[0][1]; hip ? solidFace(S, [g(e[0]), g(e[1]), e[2]], c) : solidFace(S, [g(e[0]), g(e[1]), e[2]], wall, [dy, -dx, 0]); }
  for (const q of sides) solidFace(S, [g(q[0]), g(q[1]), q[2], q[3]], c);
}
// something flat on a wall that faces south: a door, a cave mouth, a glowing gate
const solidSign = (S, x0, x1, y, z0, z1, c) => solidFace(S, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], c, [0, 1, 0]);
const solidArch = (S, x, w, y, z0, h, c) => { const p = [[x - w / 2, y, z0], [x + w / 2, y, z0]]; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI; p.push([x + Math.cos(a) * w / 2, y, z0 + h * .6 + Math.sin(a) * h * .4]); } solidFace(S, p, c, [0, 1, 0]); };

// colours are names until drawn, so one model suits every palette
let solidInk = null, solidCols = new Map();
const unlit = c => c === 'dark' || c === 'glow' || c === 'rift';
function solidColor(c, k, poi) {              // without k: the color before light and shade
  if (solidInk !== INK) { solidInk = INK; solidCols.clear(); }
  if (k != null) k = Math.round(k * 50) / 50; const key = c + '|' + k + '|' + (c[0] === 'R' && poi ? (poi.folk || '') + roofHue(poi) : ''); let v = solidCols.get(key); if (v) return v;
  const col = !!INK.ground; let b;
  if (c === 'dark') b = mixCol(INK.ink, INK.paper, INK.dark ? .15 : .08);
  else if (c === 'gone') b = mixCol(INK.ink, INK.paper, INK.dark ? .25 : .62);
  else if (c === 'glow') b = col ? '#ffd873' : INK.dark ? INK.ink : INK.paper;
  else if (c === 'rift') b = col ? '#a98be0' : INK.sea;
  else if (!col) b = c === 'water' ? INK.sea : c === 'red' || c[0] === 'R' ? mixCol(INK.paper, INK.ink, .22) : INK.paper;
  else if (c[0] === 'R') b = raceRoof(poi || {}, INK.roofs[+c.slice(1) % INK.roofs.length]);
  else if (/^[LT]\d$/.test(c)) b = ((c[0] === 'T' ? INK.turn : INK.leaf) || INK.leaf)[+c[1]] || INK.leaf[0];
  else b = { water: INK.sea, wall: mixCol(INK.paper, INK.street || INK.paper, .55), stone: mixCol(INK.rock[1], INK.paper, .35), rock: mixCol(INK.rock[1], INK.ink, .12), wood: INK.dark ? '#7a5a40' : '#b08358', cloth: mixCol(INK.farm[0], INK.paper, .3), red: INK.mark || INK.roofs[0], white: INK.dark ? '#d8d4c8' : INK.paper, shop: INK.shop || INK.roofs[0] }[c] || (/^o(wn|[ab]\d)/.test(c) && BITS[c] ? INK.dark ? mixCol(BITS[c][0], INK.paper, .5) : BITS[c][0] : INK.paper);
  v = k == null || unlit(c) ? b : INK.dark && !col ? mixCol(b, INK.ink, (k - .3) * .3) : mixCol(b, INK.dark ? '#000000' : INK.ink, (1 - k) * (col ? .62 : .42));
  solidCols.set(key, v); return v;
}
// a place on a wall with these four corners, u along and v up
const onWall = (a, b, B, A, u, v) => [0, 1, 2].map(i => lerp(lerp(a[i], b[i], u), lerp(A[i], B[i], u), v));
// a house with its windows, shutters and beams, which go behind the edge of its roof
function dressed(S) { if (S.full) return S.full; const t = S.dress(), F = S.faces; return S.full = t ? [...F.slice(0, S.eave).map(f => ({ ...f, win: 0 })), ...t.faces, ...F.slice(S.eave)] : F; }
// at(x, y, z, S) gives the place on screen; eye is the direction to the viewer
function drawSolids(...a) { for (const _ of solidSteps(...a)); }
// flat: [cx, cy, s] on the untilted map, where the sums are simple enough to do without `at`
function* solidSteps(g, list, at, eye, s, poi, flat) {
  if (!list.length) return; const FX = flat ? flat[0] : 0, FY = flat ? flat[1] : 0; let nth = 0; list.sort((a, b) => (a.x - b.x) * eye[0] + (a.y - b.y) * eye[1]);
  g.save(); g.lineJoin = g.lineCap = 'round'; g.setLineDash([]);
  const path = (p, S) => { g.beginPath(); if (flat) { for (let i = 0; i < p.length; i++) { const v = p[i], x = FX + v[0] * s, y = FY + (v[1] - (v[2] || 0) * SOLID_LEAN) * s; i ? g.lineTo(x, y) : g.moveTo(x, y); } return g.closePath(); } for (let i = 0; i < p.length; i++) { const q = at(p[i][0], p[i][1], p[i][2] || 0, S); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.closePath(); };
  // shadows: every face the sun can see, pressed flat on the ground away from it. All in one path, so none is darker where two meet.
  // Left open: filling closes them, and closePath looks through the whole path every time
  const L = SUN.light, fine = s > 600; g.beginPath();
  if (SUN.dark > .02) for (const S of list) { if (++nth % 60 === 0) yield; for (const f of S.faces) {
    if (f.tiny && !fine || f.n[0] * L[0] + f.n[1] * L[1] + f.n[2] * L[2] <= .001) continue;
    if (flat) {
      const p = f.p, n = p.length, dx = SUN.dx, dy = SUN.dy; let a = 0, u = p[n - 1], ux = u[0] + u[2] * dx, uy = u[1] + u[2] * dy; for (let i = 0; i < n; i++) { const v = p[i], vx = v[0] + v[2] * dx, vy = v[1] + v[2] * dy; a += ux * vy - vx * uy; ux = vx; uy = vy; }
      for (let i = 0; i < n; i++) { const v = p[a < 0 ? n - 1 - i : i], x = FX + (v[0] + v[2] * dx) * s, y = FY + (v[1] + v[2] * dy) * s; i ? g.lineTo(x, y) : g.moveTo(x, y); } continue;
    }
    const p = f.p.map(q => at(q[0] + q[2] * SUN.dx, q[1] + q[2] * SUN.dy, 0, S)); let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }
    if (a < 0) p.reverse(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]));
  } }
  g.fillStyle = INK.dark ? '#000' : INK.ink; g.globalAlpha = shadowInk() * SUN.dark; g.fill(); g.globalAlpha = 1; g.strokeStyle = INK.ink; const lw = clamp(s / 620, .55, 2);
  for (const S of list) { if (++nth % 25 === 0) yield; let round = false; for (const f of S.dress && s > DRESS_FROM ? dressed(S) : S.faces) {
    // rounded things: one line around the whole, then the faces without lines between them
    if (f.soft && !round) { round = true; g.beginPath(); for (const q of S.faces) if (q.soft && q.n[0] * eye[0] + q.n[1] * eye[1] + q.n[2] * eye[2] > .001) { q.p.forEach((v, i) => { const w = at(v[0], v[1], v[2] || 0, S); i ? g.lineTo(w[0], w[1]) : g.moveTo(w[0], w[1]); }); g.closePath(); } g.lineWidth = lw * 2.2; g.stroke(); }
    if (f.tiny && !fine || f.n[0] * eye[0] + f.n[1] * eye[1] + f.n[2] * eye[2] <= .001) continue;
    path(f.p, S); if (f.ink !== INK || f.sun !== SUN || f.folk !== (poi && poi.folk)) { f.ink = INK; f.sun = SUN; f.folk = poi && poi.folk; f.col = (S.bits || f.over) && BITS[f.c] ? bitLit(f.c, litBy(f.n, L)) : solidColor(f.c, litBy(f.n, L), poi); } g.fillStyle = f.col; g.fill(); if (f.soft) { g.strokeStyle = f.col; g.lineWidth = .7; g.stroke(); g.strokeStyle = INK.ink; continue; } if (f.over && s < DRESS_FROM * 3) continue; g.lineWidth = S.bits || f.over ? lw * .4 : lw; g.stroke();
    if (f.win && s > 700 && f.n[1] > .25) {       // windows, and a door in the longest wall
      const [a, b, , d] = f.p, l = dist(a[0], a[1], b[0], b[1]), n = Math.min(8, Math.floor(l / .0065)), z0 = a[2], h = (d ? d[2] : z0) - z0; if (n < 1 || h <= 0) continue; const w = .0011 / l, [, , B2, D2] = f.p;
      for (let i = 0; i < n; i++) { const t = (i + .5) / n, door = i === (n >> 1), e = (u, z) => onWall(a, b, B2, D2, u, z / h); const [z1, z2] = door ? [0, Math.min(.0055, h * .72)] : [Math.min(.0026, h * .4), Math.min(.0046, h * .72)]; path([e(t - w, z1), e(t + w, z1), e(t + w, z2), e(t - w, z2)], S); g.fillStyle = door ? solidColor('wood', .5) : INK.ground ? mixCol(INK.ink, INK.sea, .35) : INK.ink; g.fill(); }
    }
  } }
  g.restore();
}

// ----- towns -----
const MARK_H = { castle: .05, civic: .03, market: .02, barracks: .026, prison: .034, guild: .028, academy: .03, arena: .034, chapel: .022, temple: .034 };
function citySolids(C, poi, theme, T) {
  const fest = festNow(C.own); if (C.solids && C.season === SEASON && !C.fest === !fest) return C.solids; C.season = SEASON; if (!C.fest !== !fest) C.floor = null; C.fest = fest; const out = C.solids = [], add = (x, y, r) => { const S = solidOf(x, y); S.r = r || .05; out.push(S); return S; }, hue = (m, k = 22) => hash01(k, Math.round(m[0] * 9999), Math.round(m[1] * 9999)), ruined = poi.ruined, st = ruined ? null : folkStyle(poi.folk), wall1 = ruined ? 'wall' : wallName(C), lift = liftOf(C, poi);
  const tower = (q, r, h, cone) => { const S = add(q[0], q[1], r + h), p = ngon(q[0], q[1], r); if (st) return cone ? folkTower(S, q[0], q[1], r, 0, h, 'R0', st) : void (solidBlock(S, p, 0, h, FOLK_WALL[st]), folkTop(S, q[0], q[1], r * .8, h, 'R0', st)); solidBlock(S, p, 0, ruined ? h * (.4 + hue(q) * .5) : h, 'stone'); if (!ruined) { if (cone) solidSpire(S, ngon(q[0], q[1], r * 1.2), h, h + r * 2.1, 'R0'); else solidBlock(S, ngon(q[0], q[1], r * 1.2), h, h + r * .5, 'stone'); } };
  const wall = (a, b, th, h, mid) => { const l = dist(a[0], a[1], b[0], b[1]); if (l < 1e-5) return; const n = Math.max(1, Math.round(l / .035)), ang = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), k = hue([x, y]); if (ruined && k < .35) continue; if (st === 'orc' || st === 'goblin') { const f = d => [lerp(a[0], b[0], d), lerp(a[1], b[1], d)]; folkStakes(add(x, y, .05), f(i / n), f((i + 1) / n), h * 1.15, st === 'goblin'); if (C.ramp) rampTop(C, null, x, y, l / n + .001, th, ang, th > .0085 ? C.ramp.city : C.ramp.castle, mid, add); continue; } const S = add(x, y, .05); solidBlock(S, slab(x, y, l / n + .001, th, ang), 0, ruined ? h * k : h, st === 'elf' ? 'white' : 'stone'); if (C.ramp) rampTop(C, S, x, y, l / n + .001, th, ang, h, mid, add); } };
  // two towers with a room over the way between them. u: along the wall
  const gatehouse = (x, y, u, half, r, h) => { for (const d of [-half, half]) tower([x + u[0] * d, y + u[1] * d], r, h, true); if (!ruined) solidBlock(add(x, y, .05), slab(x, y, half * 2, r * 1.3, Math.atan2(u[1], u[0])), h * .55, h * .82, 'stone'); };
  for (const b of C.buildings) {
    if (ruined && b.t < .4) continue; const S = add(b.m[0], b.m[1], .04), k = hue(b.m), size = Math.sqrt(Math.abs(polyArea(b.p))), h = houseTall(b, st), roof = b.shop ? 'shop' : 'R' + Math.floor(k * 64);
    const kind = ruined ? '' : tradeLook(C, b), wallT = TRADE_WALL[kind] || wall1; if (!st) solidBlock(S, b.p, 0, ruined ? h * .7 : h, wallT, ruined ? 'gone' : null, !ruined); if (ruined) continue; S.house = b; S.eave = S.faces.length;
    if (st) folkHouse(S, b, h, size, k, roof, st, C.own && k * 7 % 1 < .4 ? wall1 : ''); else solidRoof(S, b.p, h, h + clamp(size * .3, .004, .01), roof, wallT, b.t > .5 ? .22 : 0); raised(S, lift);
    if (b.deco && theme === 'steam') { const x = b.m[0] + size * .15, y = b.m[1]; solidBlock(S, slab(x, y, .004, .004), h, h + .022, 'stone', 'dark'); }
    for (const top of [chimneySolid(C, b, poi, theme), kind && tradeTop(C, b, poi, theme, S.h - lift)]) if (top) out.push(raised(top, lift));
    if (b.deco && theme === 'magi') solidSpire(S, ngon(b.m[0], b.m[1], .004, 5), h + .004, h + .026, 'rift');
  }
  const H = k => (MARK_H[k] || .026) * (ruined ? .55 : 1);
  for (const k of C.marks) if (!k.own) {
    const S = add(k.m[0], k.m[1], .16), h = H(k.kind), i = Math.floor(hue(k.m) * 64); solidBlock(S, k.p, 0, h, k.kind === 'barracks' || k.kind === 'prison' || k.kind === 'arena' ? 'stone' : st ? FOLK_WALL[st] : wall1, 'stone', !ruined); if (ruined) continue; S.house = k; S.eave = S.faces.length;
    if (k.court) { solidFace(S, k.court.map(q => [q[0], q[1], h + .0008]), 'cloth', [0, 0, 1]); continue; }
    if (st && k.kind !== 'prison') { folkRoofs(S, k.p, h, .014, 'R' + i, st, hue(k.m), true); if (k.kind === 'academy' || k.kind === 'chapel' || k.kind === 'civic') { const r = k.kind === 'chapel' ? .006 : .009; folkTower(S, k.m[0], k.m[1], r, h, h + (k.kind === 'chapel' ? .026 : .036), 'R' + i, st); } continue; }
    if (k.kind === 'academy') { let r = Math.sqrt(Math.abs(polyArea(k.p))) * .36; solidBlock(S, ngon(k.m[0], k.m[1], r, 12), h, h + .008, 'wall'); for (let j = 0; j < 4; j++) { const a = j / 4 * 1.571, b = (j + 1) / 4 * 1.571; solidRise(S, ngon(k.m[0], k.m[1], r * Math.cos(a), 12), h + .008 + r * .8 * Math.sin(a), ngon(k.m[0], k.m[1], Math.max(.0005, r * Math.cos(b)), 12), h + .008 + r * .8 * Math.sin(b), 'R' + i, null); } }
    else if (k.kind === 'chapel') { solidRoof(S, k.p, h, h + .012, 'R' + i, 'wall'); const p = slab(k.m[0], k.m[1], .008, .008); solidBlock(S, p, h, h + .022, 'wall'); solidSpire(S, p, h + .022, h + .042, 'R' + i); }
    else if (k.kind !== 'prison') { k.p.length === 4 ? solidRoof(S, k.p, h, h + .014, 'R' + i, 'wall', .25) : solidRise(S, k.p, h, shrink(k.p, .55, k.m), h + .012, 'R' + i, 'R' + i); if (k.kind === 'civic') { const p = slab(k.m[0], k.m[1], .013, .013); solidBlock(S, p, h, h + .034, 'wall'); solidSpire(S, p, h + .034, h + .052, 'R' + i); } }
  }
  if (C.temple) { const S = add(C.temple.m[0], C.temple.m[1], .2), h = H('temple'), m = polyMid(C.temple.p); solidBlock(S, C.temple.p, 0, h, st ? FOLK_WALL[st] : wall1, ruined ? 'gone' : 'R1', !ruined); if (!ruined) { S.house = C.temple; S.eave = S.faces.length; } if (st) { folkRoofs(S, C.temple.p, h, .016, 'R1', st, .6, true); folkTower(S, m[0], m[1], .014, h, h + .044, 'R1', st); } else if (!ruined) { solidRise(S, C.temple.p, h, shrink(C.temple.p, .5, m), h + .012, 'R1', 'R1'); const p = ngon(m[0], m[1], .014); solidBlock(S, p, h, h + .036, 'wall'); solidSpire(S, ngon(m[0], m[1], .016), h + .036, h + .08, 'R1'); } }
  if (C.castle) {
    const K = { wall: C.castle.wall, keep: shrink(C.castle.keep, .7) }, m = polyMid(K.keep); const G = C.castle.gate; K.wall.forEach((q, i) => { const to = K.wall[(i + 1) % K.wall.length]; if (!G || G.k !== i) return wall(q, to, .008, .032, m); wall(q, [G.x - G.u[0] * .02, G.y - G.u[1] * .02], .008, .032, m); wall([G.x + G.u[0] * .02, G.y + G.u[1] * .02], to, .008, .032, m); gatehouse(G.x, G.y, G.u, .023, .009, .04); }); for (const q of K.wall) tower(q, .012, .046, true);
    const S = add(m[0], m[1], .2); solidBlock(S, K.keep, 0, ruined ? .03 : .062, 'stone', ruined ? 'gone' : 'stone', !ruined); if (!ruined) { const p = shrink(K.keep, .55); solidBlock(S, p, .062, .078, 'wall', null); solidRise(S, p, .078, shrink(p, .3), .1, 'R0', 'R0'); }
    for (const q of K.keep) tower(q, .009, .074, true);
  }
  if (C.walled) {
    for (const q of C.wall) wall([q[0], q[1]], [q[2], q[3]], .009, .022, [0, 0]); for (const q of C.towers) tower(q, .011, .032, true);
    for (const q of C.gates) { const G = gateFace(C, q), o = G.out; if (G.big) { gatehouse(q[0], q[1], [-o[1], o[0]], G.d, G.r, G.h); continue; } for (const d of [-G.d, G.d]) tower([q[0] - o[1] * d, q[1] + o[0] * d], G.r, G.h, false); }
  }
  for (const S of out) if (S.house) { const b = S.house; S.dress = () => trimSolid(C, b, poi, theme, 2, true); }
  if (C.ramp) rampSolids(C, poi, add); C.timber = timberSpan(poi); for (const b of C.bridges) bridgeSolids(add, b, poi);
  townGreens(C, poi, theme, T, add); dockSolids(C, poi, add); for (const B of boatsOf(C, poi).l) boatDraw(add, B, theme); yardSolids(C, poi, add); portSolids(C, poi, theme, add); ownSolids(C, poi, out);
  return out;
}
// a bridge: in towns a humped stone one on arches, with pointed piers to part the water, low walls and lamps. Villages make do with timber
const timberSpan = poi => poi.kind === 'village' || /orc|goblin/.test(!poi.ruined && folkStyle(poi.folk) || '');
// how high the deck is, so far along a bridge of this length. Both ends come down to the bank
function spanHigh(L, a, timber) {
  const t = clamp(a / L, 0, 1); if (!timber) return .0005 + (clamp(.008 + L * .055, .01, .019) - .0005) * Math.sin(t * Math.PI) ** .9;
  const s = clamp(Math.min(t, 1 - t) * L / Math.min(.024, L * .38), 0, 1); return .0005 + (Math.min(.007, .0025 + L * .06) - .0005) * s * s * (3 - 2 * s);
}
const RAIL_UP = .0028;                          // the railings of bridges come up to the elbow, so people can lean on them
function bridgeSolids(add, b, poi) {
  const L = dist(b[0], b[1], b[2], b[3]), W = b[4] || .027, u = [(b[2] - b[0]) / L, (b[3] - b[1]) / L], v = [-u[1], u[0]], P = (a, c) => [b[0] + u[0] * a + v[0] * c, b[1] + u[1] * a + v[1] * c], P3 = (a, c, z) => [...P(a, c), z], quad = (a0, a1, c0, c1) => [P(a0, c0), P(a1, c0), P(a1, c1), P(a0, c1)], S = (a, c, r = .05) => { const p = P(a, c), Q = add(p[0], p[1], r); Q.g = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; return Q; };
  const bank = Math.min(.014, L * .2), broken = (a, k) => poi.ruined && Math.abs(a / L - .5) < k;
  if (timberSpan(poi)) {
    const n = Math.max(3, Math.round(L / .0062)), Z = a => spanHigh(L, a, true), w = W * .4, posts = Math.max(2, Math.round((L - bank * 2) / .024) + 1);
    for (let i = 0; i < n; i++) { const a0 = i / n * L, a1 = (i + .9) / n * L; if (broken(a0, .16)) continue; const Q = S((a0 + a1) / 2, 0); Q.base = quad(a0, a1, -w, w); const z0 = Z(a0), z1 = Z(a1), low = z => Math.max(0, z - .0016), side = (p, q, zp, zq, n) => solidFace(Q, [[...p, low(zp)], [...q, low(zq)], [...q, zq], [...p, zp]], 'wood', n), [A, B, C2, D] = Q.base;
      solidFace(Q, [P3(a0, -w, z0), P3(a1, -w, z1), P3(a1, w, z1), P3(a0, w, z0)], 'wood', [-u[0] * (z1 - z0), -u[1] * (z1 - z0), a1 - a0]); side(A, B, z0, z1, [-v[0], -v[1], 0]); side(D, C2, z0, z1, [v[0], v[1], 0]); side(A, D, z0, z0, [-u[0], -u[1], 0]); side(B, C2, z1, z1, [u[0], u[1], 0]); }
    for (const c of [-w, w]) for (let i = 0; i < posts; i++) {
      const a = bank + i / (posts - 1) * (L - bank * 2), next = bank + (i + 1) / (posts - 1) * (L - bank * 2), o = c * 1.12; if (broken(a, .12)) continue; const Q = S(a, o * 1.05); solidBlock(Q, quad(a - .0012, a + .0012, o - .0012, o + .0012), 0, Z(a) + RAIL_UP + .0008, 'wood');
      if (i < posts - 1 && !broken(next, .12)) {   // the handrail follows the deck, piece by piece
        const Q = S((a + next) / 2, o * 1.05), m = Math.abs(Z(a) - Z(next)) > 1e-5 ? 4 : 1; Q.base = quad(a, next, o - .0007, o + .0007);
        for (let k = 0; k < m; k++) { const p = lerp(a, next, k / m), q = lerp(a, next, (k + 1) / m), h = .0009, zp = Z(p) + RAIL_UP - h, zq = Z(q) + RAIL_UP - h; for (const e of [-1, 1]) { const c = o + e * .0007; solidFace(Q, [P3(p, c, zp), P3(q, c, zq), P3(q, c, zq + h), P3(p, c, zp + h)], 'wood', [v[0] * e, v[1] * e, 0]); } solidFace(Q, [P3(p, o - .0007, zp + h), P3(q, o - .0007, zq + h), P3(q, o + .0007, zq + h), P3(p, o + .0007, zp + h)], 'wood', [0, 0, 1]); }
      }
    } return;
  }
  const over = L - bank * 2, n = clamp(Math.round(over / .042), 1, 12), one = over / n, Z = a => spanHigh(L, a), w = W / 2, th = .0028, rail = RAIL_UP, grand = poi.kind === 'capital';
  const cuts = [0, bank / 2, bank]; for (let i = 0; i < n; i++) for (let k = 1; k <= 3; k++) cuts.push(bank + (i + k / 3) * one); cuts.push(L - bank / 2, L);
  for (let i = 1; i < cuts.length; i++) {
    const a0 = cuts[i - 1], a1 = cuts[i], mid = (a0 + a1) / 2; if (a1 - a0 < 1e-6 || broken(mid, .13)) continue; const z0 = Z(a0), z1 = Z(a1);
    solidFace(S(mid, 0), [P3(a0, -w, z0), P3(a1, -w, z1), P3(a1, w, z1), P3(a0, w, z0)], 'wall', [0, 0, 1]);
  }
  // each side, one arch at a time, with its wall along the top
  for (const side of [-1, 1]) {
    const o = w * side, i0 = (w - th) * side, out = [v[0] * side, v[1] * side, 0], back = out.map(c => -c), part = (a0, a1, arch) => {
      const mid = (a0 + a1) / 2; if (broken(mid, .2)) return; const Q = S(mid, o * 1.02), m = arch ? 6 : 1, xs = Array.from({ length: m + 1 }, (_, k) => lerp(a0, a1, k / m)); Q.base = quad(a0, a1, i0, o);
      solidFace(Q, [...xs.map(a => P3(a, i0, Z(a))), ...xs.slice().reverse().map(a => P3(a, i0, Z(a) + rail))], 'stone', back);
      solidFace(Q, [P3(a0, o, 0), P3(a1, o, 0), ...xs.slice().reverse().map(a => P3(a, o, Z(a) + rail))], 'stone', out);
      if (arch) { const r = (a1 - a0) * .39, h = Math.max(.003, Math.min(Z(a0), Z(a1), Z(mid)) * .9 + (Z(mid) - Math.min(Z(a0), Z(a1))) * .5), p = []; for (let k = 0; k <= 10; k++) { const t = k / 10 * Math.PI; p.push(P3(mid + Math.cos(t) * r, o + side * .0003, Math.sin(t) * h)); } solidFace(Q, p, 'dark', out); }
      for (let k = 0; k < m; k++) solidFace(Q, [P3(xs[k], i0, Z(xs[k]) + rail), P3(xs[k + 1], i0, Z(xs[k + 1]) + rail), P3(xs[k + 1], o, Z(xs[k + 1]) + rail), P3(xs[k], o, Z(xs[k]) + rail)], 'stone', [0, 0, 1]);
    };
    part(0, bank, false); for (let i = 0; i < n; i++) part(bank + i * one, bank + (i + 1) * one, true); part(L - bank, L, false);
    for (let i = 1; i < n; i++) { const a = bank + i * one, h = Z(a) * .72, p = [P(a - .0045, o), P(a, o + side * .009), P(a + .0045, o)], Q = S(a, o * 1.3); solidRise(Q, p, 0, p, h, 'stone', null); solidRise(Q, p, h, p.map(() => P(a, o)), h + .0035, 'stone', null); }
    for (const a of [.0025, L - .0025, ...(grand && n > 2 ? [L / 2] : [])]) { if (broken(a, .2)) continue; const Q = S(a, o * 1.25), z = Z(a) + rail + .004, p = quad(a - .003, a + .003, o - .003, o + .003); solidBlock(Q, p, 0, z, 'stone'); if (poi.ruined) continue; if (grand) { solidBlock(Q, quad(a - .0015, a + .0015, o - .0015, o + .0015), z, z + .004, 'glow', null); solidSpire(Q, quad(a - .0024, a + .0024, o - .0024, o + .0024), z + .004, z + .0075, 'dark'); } else solidSpire(Q, p, z, z + .003, 'stone'); }
  }
}

// ----- where roads meet rivers out in the country. Each: its middle, and b, the bank-to-bank line around it -----
const roadSpans = new WeakMap();
function roadBridges(world) {
  const T = world.T; let M = roadSpans.get(world.roads); if (M && M.T === T) return M.list; const list = []; M = { T, list }; roadSpans.set(world.roads, M);
  for (const R of world.roads) if (R.k !== 'sea') {
    const n = R.x.length - 1; let start = null, last = null, wetAt = null;
    for (let k = 1; k <= n; k++) {                 // along the same rounded curve that is drawn
      const e = k === n, ax = k === 1 ? R.x[0] : (R.x[k - 1] + R.x[k]) / 2, ay = k === 1 ? R.y[0] : (R.y[k - 1] + R.y[k]) / 2, ex = e ? R.x[k] : (R.x[k] + R.x[k + 1]) / 2, ey = e ? R.y[k] : (R.y[k] + R.y[k + 1]) / 2, l = dist(ax, ay, R.x[k], R.y[k]) + dist(R.x[k], R.y[k], ex, ey);
      const at = t => { const u = 1 - t; return [u * u * ax + 2 * u * t * R.x[k] + t * t * ex, u * u * ay + 2 * u * t * R.y[k] + t * t * ey]; };
      let t = 0; while (t < 1 && l > 1e-9) {       // long steps while the river is far, short ones at the bank
        const p = at(t), d = T.riverEdge(p[0], p[1]); if (d < 0 && !wetAt) { start = last || p; wetAt = p; } else if (d >= 0 && wetAt) { spanOver(world, list, R, start, p); wetAt = null; } last = p; t += clamp(Math.abs(d) * .7, .004, 1) / l;
      }
    }
  }
  return list;
}
function spanOver(world, list, R, a, b) {
  const l = dist(a[0], a[1], b[0], b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (l < .003 || l > .7 || shoreAt(world.T, x, y) < 0) return;
  if (world.towns.some(q => dist(x, y, q.x, q.y) < TOWN_KINDS[q.kind].r * 1.3)) return;       // towns build their own
  const same = list.find(o => dist(o.x, o.y, x, y) < .05); if (same) { if (R.k === 'road') same.k = 'road'; return; }
  const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], h = l / 2 + .014; list.push({ id: 'span:' + x.toFixed(3) + ',' + y.toFixed(3), kind: 'span', k: R.k, x, y, l, u, b: [-u[0] * h, -u[1] * h, u[0] * h, u[1] * h] });
}
// a crossing encounter happens on the bridge that is there, so it needs no camp of its own; a washed-out one breaks it
const atBridge = (world, q) => onRiver(q.kind) && roadBridges(world).some(B => dist(B.x, B.y, q.x, q.y) < .3);
function roadBridgeSolids(world, B) {
  const ruined = world.doc.pois.some(q => onRiver(q.kind) === 'broken' && !gone(q) && dist(B.x, B.y, q.x, q.y) < .3), key = B.k + ruined; if (B.key === key) return B.solids;
  const out = []; bridgeSolids((x, y, r) => { const S = solidOf(x, y); S.r = r; out.push(S); return S; }, [...B.b, B.k === 'road' ? .027 : .02], { kind: B.k === 'road' ? 'town' : 'village', ruined }); B.key = key; return B.solids = out;
}

// ----- lone places. Each fills a circle about a tenth of a mile across the middle -----
const SITE_R = .11, siteCache = new Map();
const hasSite = q => !isTown(q.kind) && !gone(q);
function siteSolids(q, theme) {
  const key = [q.kind, q.seed, theme, q.ruined ? 1 : 0].join(); let out = siteCache.get(key); if (out) return out; out = [];
  const r = makeRng('site:' + q.seed), fx = r.chance(.5) ? 1 : -1, add = (x, y) => { const S = solidOf(x, y); out.push(S); return S; };
  const house = (x, y, w, d, h, a = 0) => { const S = add(x, y), p = slab(x, y, w, d, a); solidBlock(S, p, 0, h, 'wall', null, true); solidRoof(S, p, h, h + d * .5, 'R' + r.int(0, 60), 'wall'); return S; };
  const block = (x, y, w, d, h, c = 'stone', a = 0) => { const S = add(x, y); solidBlock(S, slab(x, y, w, d, a), 0, h, c); return S; };
  const tent = (x, y, w, d, h) => { const S = add(x, y), p = slab(x, y, w, d, r.range(-.25, .25)); solidRoof(S, p, 0, h, r.pick(['cloth', 'cloth', 'red']), 'cloth'); };
  const stake = (x, y, h) => solidSpire(add(x, y), ngon(x, y, .0035, 4), 0, h, 'wood');
  const banner = (x, y, h) => { const S = add(x, y); solidBlock(S, slab(x, y, .002, .002), 0, h, 'wood'); solidFace(S, [[x, y, h], [x + .022, y, h - .006], [x, y, h - .015]], 'red', [0, 1, 0]); };
  const mound = (x, y, R, h) => { const S = add(x, y), n = 9, p = ngon(x, y, R, n, r() * 6).map(v => { const k = r.range(.86, 1.12); return [x + (v[0] - x) * k, y + (v[1] - y) * k * .8]; }); solidRise(S, p, 0, shrink(p, .74), h * .55, 'rock', null); solidRise(S, shrink(p, .74), h * .55, shrink(p, .34), h, 'rock', 'rock'); return S; };
  const mouth = (S, x, y, w, h) => { solidBlock(S, slab(x, y, w * 1.4, .02), 0, h * 1.25, 'rock'); solidArch(S, x, w, y + .0101, 0, h, 'dark'); };
  const light = (x, y) => {
    const S = add(x, y); solidRise(S, ngon(x, y, .045, 10), 0, ngon(x, y, .036, 10), .012, 'rock', 'rock');
    for (let i = 0; i < 5; i++) { const w = k => lerp(.024, .015, k / 5); solidRise(S, ngon(x, y, w(i), 10), .012 + i * .023, ngon(x, y, w(i + 1), 10), .035 + i * .023, i % 2 ? 'white' : 'red', null); }
    solidBlock(S, ngon(x, y, .022, 10), .127, .132, 'stone'); solidBlock(S, ngon(x, y, .012, 8), .132, .15, 'glow'); solidSpire(S, ngon(x, y, .017, 8), .15, .172, 'red'); solidArch(S, x, .01, y + .0245, .012, .02, 'dark');
  };
  const K = {
    lighthouse() { light(0, 0); house(fx * .065, .02, .05, .032, .017); block(fx * .065, .052, .035, .004, .006, 'wood'); },
    tower() {
      if (theme === 'pirate') { light(0, 0); return; }
      const S = add(0, 0), w = .03; if (theme === 'desert') { solidRise(S, slab(0, 0, .045, .045), 0, slab(0, 0, .026, .026), .15, 'stone', null); solidSpire(S, slab(0, 0, .026, .026), .15, .172, 'glow'); return; }
      solidRise(S, ngon(0, 0, w * 1.15), 0, ngon(0, 0, w * .9), .125, 'stone', null, true); solidBlock(S, ngon(0, 0, w * 1.2), .125, .142, 'wall', 'stone', true); solidSpire(S, ngon(0, 0, w * 1.3), .142, .2, 'R' + r.int(0, 60)); solidArch(S, 0, .014, w * 1.08, 0, .024, 'dark');
      house(fx * .06, .015, .045, .03, .016);
    },
    dungeon() { const S = add(0, 0); solidBlock(S, slab(0, 0, .11, .07), 0, .046, 'stone'); solidBlock(S, slab(0, -.008, .06, .04), .046, .068, 'stone'); solidArch(S, 0, .026, .0352, 0, .034, 'dark'); for (const x of [-.056, .056]) for (const y of [-.034, .036]) { const Q = add(x, y); solidBlock(Q, ngon(x, y, .014), 0, .062, 'stone'); solidBlock(Q, ngon(x, y, .017), .062, .07, 'stone'); } banner(fx * .03, .06, .045); },
    crypt() {
      if (theme === 'desert') { const S = add(0, 0), p = slab(0, 0, .15, .15, .12); solidSpire(S, p, 0, .1, 'cloth'); block(0, .085, .03, .018, .016); return; }
      const S = add(0, -.01); solidBlock(S, slab(0, -.01, .085, .062), 0, .008, 'stone'); const p = slab(0, -.012, .064, .046); solidBlock(S, p, .008, .036, 'stone', null); solidRoof(S, slab(0, -.012, .072, .05), .036, .054, 'rock', 'stone'); solidArch(S, 0, .016, .0112, .008, .02, 'dark');
      for (let i = 0; i < 9; i++) { const x = (i % 5 - 2) * .034 + r.range(-.006, .006), y = i < 5 ? .055 : .08; block(x, y, .009, .003, r.range(.009, .014)); }
    },
    ruin() { const w = .075, d = .055, bit = (x, y, l, a) => { if (r.chance(.82)) block(x, y, l, .008, r.range(.008, .045), 'stone', a); }; for (let i = -3; i <= 3; i++) { bit(i * .0225, -d, .0225, 0); if (i) bit(i * .0225, d, .0225, 0); } for (let i = -2; i <= 2; i++) { bit(-w, i * .022, .022, 1.571); bit(w, i * .022, .022, 1.571); } const S = add(-fx * w, -d); solidBlock(S, ngon(-fx * w, -d, .02), 0, .06, 'stone', 'dark'); for (let i = 0; i < 6; i++) block(r.range(-.05, .05), r.range(-.03, .035), .01, .008, .005, 'rock', r() * 3); },
    temple() {
      const S = add(0, 0); solidBlock(S, slab(0, 0, .14, .1), 0, .006, 'stone'); solidBlock(S, slab(0, 0, .125, .085), .006, .012, 'stone'); const col = (x, y) => solidBlock(S, ngon(x, y, .0045, 6), .012, .05, 'white', null);
      for (let i = -2; i <= 2; i++) col(i * .025, -.034); solidBlock(S, slab(0, 0, .085, .046), .012, .05, 'wall', null); solidArch(S, 0, .018, .0232, .012, .028, 'dark'); for (const y of [-.017, 0, .017]) { col(-.052, y); col(.052, y); } for (let i = -2; i <= 2; i++) col(i * .025, .034);
      solidBlock(S, slab(0, 0, .122, .082), .05, .055, 'stone', null); solidRoof(S, slab(0, 0, .122, .082), .055, .08, 'R' + r.int(0, 60), 'white');
    },
    cave() { const S = mound(0, -.015, .085, .062); mouth(S, 0, .055, .034, .03); for (let i = 0; i < 4; i++) { const x = r.range(-.09, .09); solidSpire(add(x, .075), ngon(x, .075, r.range(.005, .01), 5), 0, r.range(.008, .02), 'rock'); } },
    lair() { const S = mound(0, -.01, .09, .075); mouth(S, 0, .062, .046, .036); for (const x of [-.05, -.035, .035, .05]) solidSpire(add(x, .082), ngon(x, .082, .005, 5), 0, .026, 'white'); block(fx * .075, .07, .016, .008, .004, 'white', .5); },
    mine() { const S = mound(-fx * .02, -.02, .08, .06), x = -fx * .02; mouth(S, x, .046, .028, .026); solidSign(S, x - .019, x - .014, .0565, 0, .032, 'wood'); solidSign(S, x + .014, x + .019, .0565, 0, .032, 'wood'); solidSign(S, x - .022, x + .022, .057, .028, .034, 'wood'); house(fx * .072, .03, .044, .03, .018); const c = add(x, .078); solidRise(c, slab(x, .078, .014, .01), .002, slab(x, .078, .02, .014), .013, 'wood', 'dark'); },
    camp() { tent(-.055, -.02, .05, .036, .03); tent(.05, -.03, .055, .04, .034); tent(fx * .06, .045, .042, .032, .026); const S = add(-fx * .005, .025); solidBlock(S, ngon(-fx * .005, .025, .009, 7), 0, .003, 'rock'); solidSpire(S, ngon(-fx * .005, .025, .006, 5), .003, .018, 'glow'); banner(-fx * .035, .055, .05); for (let i = 0; i < 9; i++) stake(-.09 + i * .0225, -.07 - Math.sin(i / 8 * 3.14) * .012, r.range(.02, .028)); },
    stones() { const n = 9; for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = Math.cos(a) * .072, y = Math.sin(a) * .055; block(x, y, .016, .01, r.range(.026, .045), 'stone', a + 1.57); } const S = add(0, 0); for (const x of [-.015, .015]) solidBlock(S, slab(x, 0, .01, .012), 0, .042, 'stone'); solidBlock(S, slab(0, 0, .05, .014), .042, .051, 'stone'); block(0, .022, .03, .014, .008); },
    wreck() { const S = add(0, 0), p = [[-.085, 0], [-.05, -.028], [.05, -.03], [.075, -.014], [.075, .014], [.05, .03], [-.05, .028]].map(v => [v[0] * fx, v[1]]); solidRise(S, shrink(p, .72), 0, p, .03, 'wood', 'dark'); solidBlock(S, slab(fx * .056, 0, .032, .044), .03, .046, 'wood'); solidBlock(S, slab(-fx * .01, 0, .005, .005), .03, .105, 'wood'); solidFace(S, [[-fx * .01, .003, .1], [-fx * .01, .003, .055], [-fx * .05, .003, .058]], 'cloth', [0, 1, 0]); for (let i = 0; i < 4; i++) block(r.range(-.08, .08), .055 + r.range(0, .02), .02, .004, .003, 'wood', r() * 3); },
    battlefield() { for (let i = 0; i < 5; i++) block(-.07 + i * .02, -.03, .02, .008, r.range(.008, .024)); for (let i = 0; i < 12; i++) stake(r.range(-.09, .09), r.range(-.01, .075), r.range(.012, .024)); banner(-fx * .04, .01, .05); banner(fx * .055, .04, .042); block(fx * .02, .045, .026, .014, .01, 'wood', .4); },
    portal() { const S = add(0, 0); solidBlock(S, ngon(0, 0, .062, 10), 0, .007, 'stone'); solidBlock(S, ngon(0, 0, .048, 10), .007, .014, 'stone'); solidArch(S, 0, .044, 0, .014, .078, 'rift'); for (const x of [-.028, .028]) { solidBlock(S, slab(x, 0, .012, .014), .014, .08, 'stone'); } solidBlock(S, slab(0, 0, .074, .016), .08, .092, 'stone'); for (const x of [-.07, .07]) solidSpire(add(x, .035), ngon(x, .035, .008, 5), 0, .034, 'rift'); },
    custom() { const S = add(0, 0); solidBlock(S, slab(0, 0, .06, .06), 0, .007, 'stone'); solidBlock(S, slab(0, 0, .042, .042), .007, .014, 'stone'); solidRise(S, slab(0, 0, .022, .022), .014, slab(0, 0, .013, .013), .09, 'stone', null); solidSpire(S, slab(0, 0, .013, .013), .09, .104, 'glow'); },
    road() { const S = add(fx * .02, .01), x = fx * .02; for (const w of [-.016, .016]) solidBlock(S, slab(x + w, .02, .009, .003), 0, .009, 'wood'); solidBlock(S, slab(x, .01, .05, .024), .005, .014, 'wood'); solidRoof(S, slab(x, .01, .044, .024), .014, .032, 'cloth', 'cloth'); tent(-fx * .055, -.02, .04, .03, .024); for (let i = 0; i < 4; i++) block(-fx * .03 + i * .011, .05, .009, .008, .008, 'wood', r() * 2); }
  };
  (K[q.kind] || (isRoad(q.kind) ? K.road : K.custom))();
  if (siteCache.size > 500) siteCache.clear(); siteCache.set(key, out); return out;
}

// ----- the flat map -----
function* drawSolidsFlat(g, list, cx, cy, s, poi) {
  const vis = list.filter(S => { const x = cx + S.x * s, y = cy + S.y * s, m = ((S.r || .1) + S.h * Math.hypot(SUN.dx, SUN.dy)) * s, up = (S.h * SOLID_LEAN) * s; return x > -m && x < TILE + m && y > -m && y - up < TILE + m; });
  yield* solidSteps(g, vis, (x, y, z) => [cx + x * s, cy + (y - z * SOLID_LEAN) * s], [0, .53, .85], s, poi, [cx, cy]);
}
function* drawSitesFlat(g, world, s, ox, oy, span) {
  if (s <= SOLID_SITE) return; const m = .3, theme = world.doc.params.theme;
  const here = world.doc.pois.filter(q => hasSite(q) && !atBridge(world, q) && q.x > ox - m && q.y > oy - m && q.x < ox + span + m && q.y < oy + span + m).sort((a, b) => a.y - b.y);
  for (const q of here) yield* drawSolidsFlat(g, siteSolids(q, theme).slice(), (q.x - ox) * s, (q.y - oy) * s, s, q);
}
function* drawBridgesFlat(g, world, s, ox, oy, span) { if (s > SOLID_TOWN) for (const B of bridgesIn(world, ox, oy, span)) yield* drawSolidsFlat(g, roadBridgeSolids(world, B).slice(), (B.x - ox) * s, (B.y - oy) * s, s, {}); }
const bridgesIn = (world, ox, oy, span) => roadBridges(world).filter(B => { const m = B.l / 2 + .1; return B.x > ox - m && B.y > oy - m && B.x < ox + span + m && B.y < oy + span + m; });
// ----- the tilted map: the same models, standing up off the hills -----
const tiltedAt = v => { const s = v.s, rad = v.tilt * Math.PI / 180, st = Math.sin(rad), ct = Math.cos(rad), F = v.tiltFocal(); return (x, y, up) => { const [a, b] = v.spin((x - v.x) * s, (y - v.y) * s), d = Math.max(F * .14, F - b * st - up * ct), c = b * ct - up * st; return [v.w / 2 + a * F / d, v.h / 2 + c * F / d]; }; };
// the towns and places in sight, far to near, each with a way to get its models
function tiltedPlaces(v, page) {
  const s = v.s, ts = S0 * 2 ** clamp(Math.ceil(Math.log2(s / S0) - .38), 0, ZMAX), W = v.world, T = W.T, es = v.elevScale(), theme = W.doc.params.theme, put = tiltedAt(v), all = []; if (ts <= SOLID_SITE) return all;
  const seen = (q, m) => { if (q.secret && v.viewer || veiled(q) || dist(q.x, q.y, v.x, v.y) * s > Math.max(v.w * 3, v.h * 4) + m) return false; const p = put(q.x, q.y, elevAt(T, q.x, q.y) * es + v.hillPx(q.x, q.y)); return p[0] > -m && p[1] > -m && p[0] < v.w + m && p[1] < v.h + m * 1.5; };
  if (ts > SOLID_TOWN) for (const q of W.towns) if (seen(q, TOWN_KINDS[q.kind].r * s * 2) && (page || cityIf(v, W, q))) {
    const kept = v.t3d && v.t3d.sol && v.t3d.sol.kept, houses = () => citySolids(getCity(W, q), q, theme, T); let out = [];
    // carts and the rest join in once the houses stand
    if (s > OUT_FROM && (page || kept)) { if (page || kept.has(q.id)) { out = townOut(v, getCity(W, q), q).filter(c => s > c.from && seen({ x: q.x + c.m[0], y: q.y + c.m[1] }, c.r * s)); } else v.dirty = true; }
    if (page) all.push([q, () => out.length ? houses().concat(...out.map(c => c.list())) : houses()]); else { all.push([q, houses]); for (const c of out) all.push([c, () => c.list()]); }
  }
  for (const q of W.doc.pois) if (hasSite(q) && !atBridge(W, q) && seen(q, .3 * s)) all.push([q, () => siteSolids(q, theme)]);
  if (ts > SOLID_TOWN) for (const B of roadBridges(W)) if (seen(B, .4 * s)) all.push([B, () => roadBridgeSolids(W, B)]);
  if (v.t3d && v.t3d.gl) for (const G of v.t3d.groves || []) if (seen({ x: G.x + G.r / 2, y: G.y + G.r / 2 }, G.r * s * .75 + 60)) all.push([G, () => G.list]);
  return all.sort((a, b) => a[0].y - b[0].y);
}
// without a graphics card: the slower way, on the page
function drawSolidsTilted(v) {
  SUN = sunAt(v.time); const s = v.s, T = v.world.T, rad = v.tilt * Math.PI / 180, es = v.elevScale(), put = tiltedAt(v); v.g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  for (const [q, f] of tiltedPlaces(v, true)) {
    const lift = new Map(), show = f().filter(S => { const e = elevAt(T, q.x + (S.g ? S.g[0] : S.x), q.y + (S.g ? S.g[1] : S.y)) * es, p = put(q.x + S.x, q.y + S.y, e), m = ((S.r || .1) * 1.6 + S.h) * s; lift.set(S, e); return p[0] > -m && p[1] > -m && p[0] < v.w + m && p[1] < v.h + m; });
    drawSolids(v.g, show, (x, y, z, S) => put(q.x + x, q.y + y, lift.get(S) + z * s), [0, Math.sin(rad), Math.cos(rad)], s, q);
  }
}

// ----- the same models on the graphics card, sharing the depth of the terrain so hills hide what is behind them -----
function cutPoly(p) {                            // corners in threes; copes with dented outlines
  const flat = Math.abs(p[0][2] - p[2][2]) < 1e-9 && Math.abs(p[1][2] - p[2][2]) < 1e-9;
  if (p.length < 5 || !flat) return p.slice(2).map((_, i) => [p[0], p[i + 1], p[i + 2]]);
  const id = polyArea(p) < 0 ? p.slice().reverse() : p.slice(), out = [], side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = 0; id.length > 3 && guard < 400; guard++) {
    let cut = -1; for (let i = 0; i < id.length && cut < 0; i++) { const a = id[(i + id.length - 1) % id.length], b = id[i], c = id[(i + 1) % id.length]; if (side(a, b, c) <= 0) continue; if (!id.some(q => q !== a && q !== b && q !== c && side(a, b, q) >= 0 && side(b, c, q) >= 0 && side(c, a, q) >= 0)) cut = i; }
    if (cut < 0) cut = 0; out.push([id[(cut + id.length - 1) % id.length], id[cut], id[(cut + 1) % id.length]]); id.splice(cut, 1);
  }
  out.push(id); return out;
}
function solidProgram(t3) {
  if (t3.sol !== undefined) return t3.sol; const gl = t3.gl; t3.sol = null;
  const vs = `attribute vec4 a_pos; attribute vec4 a_col; attribute vec4 a_nrm; attribute float a_up; uniform float u_from; uniform vec3 u_sun; uniform vec4 u_tone; uniform vec2 u_much; uniform vec4 u_shade; uniform vec4 u_view; uniform vec4 u_tilt; uniform vec3 u_off; uniform vec2 u_turn; varying vec4 v_col;
    void main() { float F = u_view.z; vec4 a = a_pos; if (u_shade.w > 0.0) { a.xy += u_shade.xy * a.z; a.z = 0.0; } vec2 w = a.xy * u_off.z + u_off.xy, p = vec2(w.x * u_turn.x - w.y * u_turn.y, w.x * u_turn.y + w.y * u_turn.x); float z = a.w * u_view.w + (a.z + a_up - u_from) * u_off.z;
      float depth = max(F * 0.14, F - p.y * u_tilt.x - z * u_tilt.y), yc = p.y * u_tilt.y - z * u_tilt.x, n = F * 0.12, f = F * 8.0, zd = depth - u_tilt.z;
      float zn = ((f + n) / (f - n)) + (-2.0 * f * n) / (f - n) / zd; gl_Position = vec4(p.x * F / (u_view.x * 0.5), -yc * F / (u_view.y * 0.5), zn * depth, depth); 
      float k = clamp(0.58 + 0.42 * dot(a_nrm.xyz, u_sun), 0.3, 1.0); v_col = vec4(mix(a_col.rgb, u_tone.rgb, a_nrm.w > 0.5 ? clamp(u_much.x + u_much.y * k, 0.0, 1.0) : 0.0), 1.0); if (u_shade.w > 0.0) v_col = vec4(u_tone.rgb, u_shade.z); }`;
  const fs = 'precision mediump float; varying vec4 v_col; void main() { gl_FragColor = v_col; }';
  const make = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null; };
  const a = make(gl.VERTEX_SHADER, vs), b = make(gl.FRAGMENT_SHADER, fs); if (!a || !b) return null;
  const p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  return t3.sol = { p, pos: gl.getAttribLocation(p, 'a_pos'), col: gl.getAttribLocation(p, 'a_col'), view: gl.getUniformLocation(p, 'u_view'), tilt: gl.getUniformLocation(p, 'u_tilt'), off: gl.getUniformLocation(p, 'u_off'), turn: gl.getUniformLocation(p, 'u_turn'), nrm: gl.getAttribLocation(p, 'a_nrm'), up: gl.getAttribLocation(p, 'a_up'), from: gl.getUniformLocation(p, 'u_from'), sun: gl.getUniformLocation(p, 'u_sun'), tone: gl.getUniformLocation(p, 'u_tone'), much: gl.getUniformLocation(p, 'u_much'), shade: gl.getUniformLocation(p, 'u_shade'), kept: new Map() };
}
// one town's or place's models as corner lists: faces, ink lines, then windows. Each corner is place and ground height, color, and the way its face looks
// corners on their way to the graphics card: where, how high the ground is, the colour, and which way the face looks, and how far up the hill of a town. 28 bytes each
class Corners {
  constructor() { this.n = 0; this.room(512); }
  room(k) { const raw = new ArrayBuffer(k * 28), U = new Uint8Array(raw); if (this.U) U.set(this.U); this.U = U; this.F = new Float32Array(raw); this.I = new Int8Array(raw); this.max = k; }
  add(p, e, c, m, up) {
    if (this.n === this.max) this.room(this.max * 2); const o = this.n * 7, k = this.n++ * 28, { F, U, I } = this;
    F[o] = p[0]; F[o + 1] = p[1]; F[o + 2] = p[2]; F[o + 3] = e; U[k + 16] = c[0]; U[k + 17] = c[1]; U[k + 18] = c[2]; U[k + 19] = 255; I[k + 20] = m[0]; I[k + 21] = m[1]; I[k + 22] = m[2]; I[k + 23] = m[3]; F[o + 6] = up;
  }
  get data() { return this.U.subarray(0, this.n * 28); }
}
function solidBuffers(t3, list, q, T) {
  const gl = t3.gl, P = t3.sol, key = q.id, near = q.C ? [q, q.C] : hillBy(world, q.x, q.y, q.r || .3), hill = near && near[1]; let B = P.kept.get(key);
  if (B && B.list === list && B.ink === INK && B.T === T && B.x === q.x && B.y === q.y && B.folk === q.folk && B.hill === hill) { P.kept.delete(key); P.kept.set(key, B); B.at = P.frame; return B; }
  if (B) { for (const k of B.parts) gl.deleteBuffer(k.b); P.kept.delete(key); }
  // let go of what was seen longest ago, by number and by how much room it takes, but never of what is on screen now
  for (let all = P.kept.size > 1 ? [...P.kept.values()].reduce((n, b) => n + b.corners, 0) : 0; P.kept.size > 600 || all > 4e6;) { const [k, old] = P.kept.entries().next().value; if (old.at === P.frame) break; all -= old.corners; for (const o of old.parts) gl.deleteBuffer(o.b); P.kept.delete(k); }
  const face = new Corners(), line = new Corners(), win = new Corners(), rim = new Corners(), none = [0, 0, 0, 0], ink = rgbOf(INK.ink), dark = rgbOf(INK.ground ? mixCol(INK.ink, INK.sea, .35) : INK.ink), wood = rgbOf(solidColor('wood', .5)), cols = new Map(), base = c => { let v = cols.get(c); if (!v) cols.set(c, v = rgbOf(solidColor(c, null, q))); return v; };
  for (const S of q.make ? q.make() : list) {    // a grove is modelled only for this, and not kept
    const e = elevAt(T, q.x + (S.g ? S.g[0] : S.x), q.y + (S.g ? S.g[1] : S.y)), up = near && hillLift(near[1], S, q.x - near[0].x, q.y - near[0].y), put = (A, p, c, n) => A.add(p, e, c, n, up ? up(p[0], p[1], p[2]) : 0);
    for (const f of S.faces) {
      if (f.over) { const c = rgbOf(BITS[f.c] ? bitLit(f.c, 1) : solidColor(f.c, null, q)), nn = [...f.n.map(v => Math.round(v * 127)), 127]; for (const t of cutPoly(f.p)) for (const v of t) put(win, v, c, nn); continue; }
      const bit = S.bits && BITS[f.c], c = bit ? rgbOf(bitLit(f.c, 1)) : base(f.c), edge = S.bits ? c.map((k, i) => lerp(k, ink[i], .6)) : ink, nn = [...f.n.map(v => Math.round(v * 127)), unlit(f.c) ? 0 : 127]; for (const t of f.cut || (f.cut = cutPoly(f.p))) for (const v of t) put(face, v, c, nn);
      if (f.soft) { for (const t of f.cut) for (const p of t) { const m = S.mid, d = Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]) || 1, k = 1 + S.rim / d; put(rim, p.map((c, i) => m[i] + (c - m[i]) * k), ink, none); } continue; }   // a slightly bigger shape in ink, set just behind, shows as an outline
      for (let i = 0; i < f.p.length; i++) { put(line, f.p[i], edge, none); put(line, f.p[(i + 1) % f.p.length], edge, none); }
      if (f.win) { const [a, b, , d] = f.p, l = dist(a[0], a[1], b[0], b[1]), n = Math.min(8, Math.floor(l / .0065)), z0 = a[2], h = (d ? d[2] : z0) - z0; if (n < 1 || h <= 0) continue; const w = .0011 / l, o = .00012, [, , B2, D2] = f.p;
        for (let i = 0; i < n; i++) { const t = (i + .5) / n, door = i === (n >> 1), at = (u, z) => { const p = onWall(a, b, B2, D2, u, z / h); return [p[0] + f.n[0] * o, p[1] + f.n[1] * o, p[2]]; }, [z1, z2] = door ? [0, Math.min(.0055, h * .72)] : [Math.min(.0026, h * .4), Math.min(.0046, h * .72)], k = [at(t - w, z1), at(t + w, z1), at(t + w, z2), at(t - w, z2)]; for (const j of [0, 1, 2, 0, 2, 3]) put(win, k[j], door ? wood : dark, none); } }
    }
  }
  B = { at: P.frame, list, ink: INK, T, x: q.x, y: q.y, folk: q.folk, hill, corners: face.n + line.n + win.n + rim.n, parts: [face, line, win, rim].map(A => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, A.data, gl.STATIC_DRAW); return { b, n: A.n }; }) };
  P.kept.set(key, B); return B;
}
function drawSolidsGL(t3, v) {
  const P = solidProgram(t3); if (!P) return; const gl = t3.gl, show = tiltedPlaces(v); if (!show.length) return;
  const rad = v.tilt * Math.PI / 180; gl.useProgram(P.p); gl.uniform4f(P.view, v.w, v.h, v.tiltFocal(), v.elevScale()); gl.uniform2f(P.turn, Math.cos(v.turn), Math.sin(v.turn));
  const sun = sunAt(v.time), col = !!INK.ground, tone = rgbOf(INK.dark && col ? '#000000' : INK.ink).map(c => c / 255), much = INK.dark && !col ? [-.09, .3] : col ? [.62, -.62] : [.42, -.42];
  gl.uniform3f(P.sun, ...sun.light); gl.uniform2f(P.much, ...much);
  gl.uniform1f(P.from, v.hillFrom()); for (const a of [P.pos, P.col, P.nrm, P.up]) gl.enableVertexAttribArray(a);
  // new models are made a few at a time, nearest first, and the rest join in over the next frames
  P.frame = (P.frame || 0) + 1; for (const [q] of show) { const B = P.kept.get(q.id); if (B) { P.kept.delete(q.id); P.kept.set(q.id, B); B.at = P.frame; } }   // everything in sight is spoken for before room is made for something new, or a large town throws out its own houses and flickers
  const t0 = performance.now(), sets = []; for (let i = show.length - 1; i >= 0; i--) { const [q, f] = show[i]; if (!P.kept.has(q.id) && performance.now() - t0 > 8) { v.dirty = true; continue; } sets.push([q, solidBuffers(t3, f(), q, v.world.T)]); } sets.reverse();
  // each layer sits a hair nearer than the last: ground, shadows, faces, then the ink on their edges
  const pass = (i, lift) => {
    gl.uniform4f(P.tilt, Math.sin(rad), Math.cos(rad), lift, 0);
    for (const [q, B] of sets) { const k = B.parts[i]; if (!k.n || i === 1 && q.fine > v.s) continue; gl.uniform3f(P.off, (q.x - v.x) * v.s, (q.y - v.y) * v.s, v.s); gl.bindBuffer(gl.ARRAY_BUFFER, k.b); gl.vertexAttribPointer(P.pos, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(P.col, 4, gl.UNSIGNED_BYTE, true, 28, 16); gl.vertexAttribPointer(P.nrm, 4, gl.BYTE, true, 28, 20); gl.vertexAttribPointer(P.up, 1, gl.FLOAT, false, 28, 24); gl.drawArrays(i === 1 ? gl.LINES : gl.TRIANGLES, 0, k.n); }
  };
  if (sun.dark > .02) {                          // the same faces pressed flat, away from the sun. The stencil lets each spot darken only once
    const dim = INK.dark ? [0, 0, 0] : tone; gl.uniform4f(P.tone, ...dim, 1); gl.uniform4f(P.shade, sun.dx, sun.dy, shadowInk() * sun.dark, 1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    pass(0, 3 + .03 * v.s); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
  }
  gl.uniform4f(P.tone, ...tone, 1); gl.uniform4f(P.shade, 0, 0, 0, 0); pass(3, -3); pass(0, 5); pass(1, 6.5); if (v.s >= 500) pass(2, 6);
  gl.disableVertexAttribArray(P.nrm); gl.disableVertexAttribArray(P.up);
}
