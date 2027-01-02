// ---------- what makes a house of a box: window frames, shutters, timber, corner stones, eaves, doors and chimneys ----------
// Every map shows these. How much: 0 all of it, for walking past. 1 flat pieces without ink lines, for the streets further on.
// 2 the same with lines, for the flat and the tilted map
Object.assign(BITS, { pgreen: ['#5f7f55', 'wood'], pblue: ['#527a9c', 'wood'], pred: ['#a04a3e', 'wood'], pteal: ['#4f8d86', 'wood'], pviolet: ['#6a5686', 'wood'], pochre: ['#c08f45', 'wood'], ppale: ['#e2d6bc', 'wood'], pdark: ['#4d3a2c', 'wood'], pane: ['#466a7a', 'plain'], panedim: ['#3d5c6a', 'plain'], quoin: ['#b9ae99', 'stone'], footing: ['#8d877d', 'stone'], brickred: ['#9a5b47', 'stone'] });
// for each mood: how many houses are timbered, how many have shutters, and the colors these are painted in
const TRIM_MOOD = { high: [.5, .65, 'pgreen|pblue|pred|pochre'], norse: [.8, .35, 'pred|pdark|pochre'], dark: [.7, .5, 'pdark|pviolet|pdark'], shadow: [.65, .45, 'pviolet|pdark|pteal'], fey: [.6, .7, 'pteal|pgreen|pviolet'], pirate: [.35, .8, 'pblue|pteal|ppale|pred'], desert: [0, .4, 'pblue|pteal|pochre'], steam: [.1, .25, 'pdark|pred'], magi: [.05, .45, 'pviolet|pblue|pteal'] };
// peoples with their own way of building: [how many houses get timber, shutters, corner stones, what frames and beams are made of, paint for doors and shutters]
const TRIM_FOLK = { dwarf: [0, 0, 1, 'quoin', 'pdark', 'pdark|pred|pochre'], orc: [1, 0, 0, 'pdark', 'pdark', 'pred|pdark'], goblin: [.35, .6, 0, 'plank', 'pdark', 'pgreen|pochre|pred|plank'], gnome: [.45, .85, 0, 'ppale', 'beam', 'pteal|pred|pochre|pviolet'], halfling: [0, 0, 0, 'ppale', 'beam', 'pgreen|pred|pochre|pblue'], dragonkin: [0, 0, 1, 'brass', 'pdark', 'pred|pdark'] };
// one wall to draw on: s along it, z up, o out from it. Walls that lean have another line at their top, h up
function trimWall(S, { a, e, A, E, u, n, l, h }, much) {
  const flat = !A, out = much ? .6 : 1, W = { bend: null }, at = W.at = (s, z, o) => { if (W.bend) { const [x, y, c, d] = W.bend, p = s - x, q = z - y; s = x + p * c - q * d; z = y + p * d + q * c; } o *= out; if (flat) return [a[0] + u[0] * s + n[0] * o, a[1] + u[1] * s + n[1] * o, z]; const t = s / l, k = z / h, x0 = a[0] + (e[0] - a[0]) * t, y0 = a[1] + (e[1] - a[1]) * t; return [x0 + (A[0] + (E[0] - A[0]) * t - x0) * k + n[0] * o, y0 + (A[1] + (E[1] - A[1]) * t - y0) * k + n[1] * o, z]; };
  const face = W.face = (p, c, m, soft) => S.faces.push(much === 2 ? { p, c, n: m, over: 1 } : { p, c, n: m, ...(soft || much ? { soft: 1 } : {}) });
  // a flat piece with these corners, from o0 to o1 out. Only its front has ink lines
  W.poly = (l, o0, o1, c, bare) => { face(l.map(q => at(q[0], q[1], o1)), c, [n[0], n[1], 0], bare); if (much || o1 - o0 < .0002) return; l.forEach((q, i) => { const r = l[(i + 1) % l.length], d = Hypot(r[0] - q[0], r[1] - q[1]) || 1, x = (r[1] - q[1]) / d, z = -(r[0] - q[0]) / d; face([at(...q, o0), at(...r, o0), at(...r, o1), at(...q, o1)], c, [u[0] * x, u[1] * x, z], 1); }); };
  W.box = (s0, s1, z0, z1, o1, c, bare, o0 = 0) => W.poly([[s0, z0], [s1, z0], [s1, z1], [s0, z1]], o0, o1, c, bare);
  W.round = (s, z, r, o0, o1, c, k = 14, bare) => W.poly(Array.from({ length: k }, (_, i) => [s + Cos((i + .5) / k * 6.2832) * r, z + Sin((i + .5) / k * 6.2832) * r]), o0, o1, c, bare);
  return W;
}
function trimWindow(W, s, z0, z1, frame, shut, lit, much, one) {
  const w = .0011, f = much ? .0003 : .00034; W.box(s - w - f, s + w + f, z0 - .0002, z1 + .00036, .00024, frame); W.box(s - w, s + w, z0, z1, much ? .00042 : .00027, lit ? 'pane' : 'panedim', 1, .00026); const sides = one ? [one] : [-1, 1];
  if (much) { if (much === 2) W.box(s - .00012, s + .00012, z0, z1, .0005, frame, 1); if (shut) for (const e of sides) { const x = s + e * (w + .00036 + .00058); W.box(x - .00056, x + .00056, z0 - .0001, z1 + .00022, .00024, shut); } return; }
  W.box(s - .00012, s + .00012, z0, z1, .0003, frame, 1, .00029); W.box(s - w, s + w, (z0 + z1) / 2 + .0002, (z0 + z1) / 2 + .00042, .0003, frame, 1, .00029); W.box(s - w - .00055, s + w + .00055, z0 - .00046, z0 - .00014, .0006, frame);
  if (shut) for (const e of sides) { const x = s + e * (w + .00036 + .00058); W.box(x - .00056, x + .00056, z0 - .0001, z1 + .00022, .0004, shut); W.box(x - .0004, x + .0004, z0 + .0002, (z0 + z1) / 2 - .00006, .00043, shut, 0, .00042); W.box(x - .0004, x + .0004, (z0 + z1) / 2 + .00014, z1 - .00008, .00043, shut, 0, .00042); }
}
function trimDoor(W, s, h, z, frame, c, much) {
  const w = .00138, top = Math.min(.0055, h * .72); W.box(s - w - .0005, s + w + .0005, z, top + .0005, .00026, frame); if (much) return W.box(s - w, s + w, z, top, .00042, c, 1);
  for (const k of [-1, 0, 1]) W.box(s + k * w * .667 - w * .325, s + k * w * .667 + w * .325, z, top, .00031, c, 0, .0003); for (const q of [.24, .74]) W.box(s - w * .94, s + w * .94, z + (top - z) * q, z + (top - z) * q + .00034, .00038, 'iron', 1, .00031); W.box(s + w * .6, s + w * .78, z + (top - z) * .47, z + (top - z) * .47 + .0003, .00052, 'brass', 1);
}
// where the walls of a house really stand. For each front: its line on the ground, its line at the top if it leans, and how high it is
const trimHue = b => hash01(22, Math.round(b.m[0] * 9999), Math.round(b.m[1] * 9999));
function trimWalls(C, b, st, h) {
  const F = frontsOf(C, b); if (b.t === undefined || !/^(dwarf|orc|gnome|dragonkin|halfling)$/.test(st || '')) return F.map(f => ({ a: f[0], e: f[1], u: f[2], n: f[3], l: f[4], room: f[5], h, f }));
  const p = wound(b.p), m = polyMid(p), size = Math.sqrt(Math.abs(polyArea(p))), k = trimHue(b), [low, up, move] = { dwarf: [1, .93, 0], orc: [1, .92, 0], gnome: [.9, 1.04, (k - .5) * size * .12], dragonkin: [1.02, .9, 0], halfling: [1, 1, 0] }[st], on = (q, t, x) => [m[0] + (q[0] - m[0]) * t + x, m[1] + (q[1] - m[1]) * t];
  return F.map(f => { let a = f[0], e = f[1]; if (st === 'halfling' && p.length === 4) { const c = (q, r) => [lerp(q[0], r[0], .24), lerp(q[1], r[1], .24)]; [a, e] = [c(a, e), c(e, a)]; } const a0 = on(a, low, 0), e0 = on(e, low, 0), l = dist(...a0, ...e0); return { a: a0, e: e0, ...(low === up && !move ? {} : { A: on(a, up, move), E: on(e, up, move) }), u: f[2], n: f[3], l, room: f[5], h, f }; });
}
// how high the roof stands over the walls, and how steep it is on each side
const roofUp = b => clamp(Math.sqrt(Math.abs(polyArea(b.p))) * .3, .004, .01);
function trimSolid(C, b, poi, theme, much = 0, south) {
  const st = folkStyle(poi.folk), mark = b.t === undefined; if (poi.ruined) return null; const S = Object.assign(solidOf(...b.m), { late: lateOpen(b) }), H = q => hash01(q, Math.round(b.m[0] * 9999), Math.round(b.m[1] * 9999)), O = TRIM_FOLK[st], M = O ? [O[0], O[1], O[5]] : TRIM_MOOD[theme] || TRIM_MOOD.high, stony = /^(barracks|prison|arena)$/.test(b.kind || ''), cute = st === 'halfling' && !mark, rough = st === 'goblin' && !mark;
  const trade = mark ? '' : tradeLook(C, b), stuffs = !st && TRADE_WALL[trade], h = mark ? MARK_H[b.kind] || (b === C.temple ? MARK_H.temple : .026) : houseTall(b, st), top = st === 'orc' && !mark ? h * .8 : h, timber = !mark && !stuffs && (!st || O) && H(61) < (!st && C.own && C.own.timber != null ? C.own.timber : M[0]), cols = L(M[2]), shut = !stony && !mark && H(62) < M[1] ? cols[Math.floor(H(63) * cols.length)] : '', wood = O ? O[4] : theme === 'norse' || H(64) < .6 ? 'beam' : 'pdark', frame = mark ? 'quoin' : O ? O[3] : timber ? wood : H(65) < .55 ? 'ppale' : 'beam', dc = shut || (H(66) < .5 && st !== 'orc' ? 'plank' : cols[Math.floor(H(67) * cols.length)]), z = curbOf(C, b) ? CURB_Z : 0, stones = !timber && stuffs !== 'wood' && (mark || stuffs || O && O[2] || H(68) < .55) && !cute && !rough; S.bits = true;
  S.wall = h; const Q = trimWalls(C, b, st, h), best = b.shop && Q.reduce((m, f) => f.room > m.room ? f : m, Q[0]);
  Q.forEach((f, i) => {
    const { a, u, n: N, l, room } = f; if (room < .0026 || l < .003 || south && N[1] < .2) return; const W = trimWall(S, f, much), n = Math.min(8, Math.floor(l / .0065)), dk = n >> 1, d = cute ? l / 2 : n ? l * (dk + .5) / n : -1, awning = f === best && h >= .0064 && !st && tradeHangs(C, b), sells = trade && f === best && !cute, seed = k => hash01(5, Math.round(a[0] * 9999) + k, Math.round(a[1] * 9999));
    if (cute) {                                  // a round door in the middle, and round windows
      const R = Math.min(h * .4, l * .2), y = R * 1.02; if (much < 2) for (const [s0, s1] of [[-.0002, d - R * 1.2], [d + R * 1.2, l + .0002]]) if (s1 - s0 > .0006) W.box(s0, s1, 0, z + .0006, .0002, 'footing');
      if (R < .0007) return; W.round(d, y, R * 1.2, 0, .00028, frame, much ? 10 : 16); W.round(d, y, R, .00028, much ? .0005 : .00034, dc, much ? 10 : 16); if (!much) { for (const e of [-.5, 0, .5]) { const q = R * Math.sqrt(1 - e * e) * .93; W.box(d + e * R - .00004, d + e * R + .00004, y - q, y + q, .00036, 'pdark', 1, .00035); } W.round(d, y, R * .13, .00034, .0007, 'brass', 8); W.box(d - R, d + R, 0, z + .00025, .0009, 'slab'); }
      if (l > R * 6) for (const e of l * .165 > R * 1.9 + .0004 ? [-1, -.5, .5, 1] : [-1, 1]) { const s = d + e * l * .33, r = R * .5, y1 = h * .55; W.round(s, y1, r * 1.35, 0, .00028, frame, much ? 8 : 14); W.round(s, y1, r, .00028, much ? .0005 : .00032, seed(e + 3) < .7 ? 'pane' : 'panedim', much ? 8 : 14, 1); if (!much) { W.box(s - .00009, s + .00009, y1 - r * .97, y1 + r * .97, .00036, frame, 1, .00033); W.box(s - r * .97, s + r * .97, y1 - .00009, y1 + .00009, .00036, frame, 1, .00033); if (seed(e + 9) < .6 && y1 - r * 1.35 > .0009) { W.box(s - r * 1.3, s + r * 1.3, y1 - r * 1.35 - .0005, y1 - r * 1.35, .0007, 'plank'); for (let k = 0; k < 4; k++) W.round(s + r * (k * .7 - 1.05), y1 - r * 1.35 + .0001, .00026, .0002, .0006, ['pink', 'gold', 'crimson', 'pale'][(k + i) % 4], 6, 1); } } } return;
    }
    // a footing of stone, open at the door
    if (much < 2) for (const [s0, s1] of n ? [[-.0002, d - .0019], [d + .0019, l + .0002]] : [[-.0002, l + .0002]]) if (s1 - s0 > .0006) W.box(s0, s1, 0, z + .00095, .0002, 'footing');
    const low = Math.min(.0026, h * .4), high = Math.min(.0046, h * .72), rows = []; if (mark) for (let r = .0082; r < h - .0042 && rows.length < 4; r += .0066) rows.push([r, r + .0029]); else if (top > .0089) rows.push([.0067, Math.min(.0086, top - .0011)]);
    const crook = (s, y, k) => { if (rough) { const t = (seed(k + 60) - .5) * .2; W.bend = [s, y, Cos(t), -Sin(t)]; } }, one = rough ? seed(80) < .5 ? 1 : -1 : 0;
    for (let k = 0; k < n; k++) {
      const s = l * (k + .5) / n; if (k === dk) trimDoor(W, s, h, z, frame, dc, much); else if (sells && h > .0062) tradeBay(W, trade, s, z, frame, much, seed); else { crook(s, (low + high) / 2, k); trimWindow(W, s, low, high, frame, shut, seed(k) < .7, much, one); W.bend = null; }
      for (const [r0, r1] of rows) if (!(awning && Math.abs(s - d) < .0068 && r0 < .009) && (mark || k === dk || seed(k + 20) < .8)) { crook(s, (r0 + r1) / 2, k + 9); trimWindow(W, s, r0, r1, frame, shut, seed(k + 40 + r0 * 1e4) < .55, much, one); W.bend = null; }
      if (!much && k === dk && O && !mark) {     // a step, and what a people hangs over its door
        const y = Math.min(.0055, h * .72) + .0005; W.box(s - .0019, s + .0019, 0, z + .0003, .0011, 'slab');
        if (st === 'dwarf') W.poly([[s - .0024, y], [s + .0024, y], [s + .0018, y + .0007], [s - .0018, y + .0007]], 0, .0005, 'quoin'); if (st === 'orc') for (const e of [-1, 1]) W.poly([[s + e * .002, y * .42], [s + e * .0025, y * .46], [s + e * .0024, y * .74], [s + e * .0016, y * .93], [s + e * .002, y * .72]], 0, .0005, 'bone'); if (st === 'dragonkin') W.poly([[s - .0009, y + .0001], [s, y - .0004], [s + .0009, y + .0001], [s, y + .0011]], 0, .0005, 'brass'); if (st === 'gnome') W.round(s, y + .0004, .0005, 0, .0005, 'brass', 8);
      }
    }
    if (rough && !much) for (let k = 0; k < Math.min(5, Math.ceil(l / .004)); k++) {   // boards nailed over the holes
      const s = l * seed(k + 90), y = lerp(.0012, h - .0008, seed(k + 100)), t = (seed(k + 110) - .5) * 1.1; if (Array.from({ length: n }, (_, q) => l * (q + .5) / n).some(q => Math.abs(q - s) < .0033) || s < .0016 || s > l - .0016) continue; W.bend = [s, y, Cos(t), -Sin(t)]; for (const e of [-1, 1]) W.box(s - .0012, s + .0012, y + e * .00032 - .00026, y + e * .00032 + .00026, .00022, e > 0 ? 'plank' : 'beam'); W.bend = null;
    }
    if (sells && d > 0) tradeFront(W, trade, f, top, d, z, much);
    const mid = top > .0074 ? .0059 : 0;
    if (timber) {                                // posts, beams, and struts in the corners
      const o = .00016, t = .00036, edge = i => i <= 0 || i >= n; W.box(-.0001, l + .0001, top - .0011, top - .00045, o + .00004, wood); if (mid) for (const [s0, s1] of awning && d >= 0 ? [[0, d - .005], [d + .005, l]] : [[0, l]]) if (s1 - s0 > .001) W.box(s0, s1, mid - .0002, mid + .0004, o + .00004, wood);
      for (let k = 0; k <= Math.max(1, n); k++) { const s = l * k / Math.max(1, n), g = edge(k) ? t * 1.35 : t, s0 = clamp(s - g, 0, l - g * 2), up = !(awning && Math.abs(s - d) < .0052); W.box(s0, s0 + g * 2, z + .00095, up ? top - .0011 : Math.min(top, .0062), o, wood); }
      if (st === 'orc') { if (!much) for (let k = 0; k <= Math.max(1, n); k++) { const s = clamp(l * k / Math.max(1, n), t * 1.35, l - t * 1.35); W.box(s - t * 1.6, s + t * 1.6, top - .0016, top - .0011, o + .0002, 'rope'); } return; }
      const strut = (s0, z0, s1, z1) => { const q = .00032, d = Hypot(s1 - s0, z1 - z0), x = -(z1 - z0) / d * q, y = (s1 - s0) / d * q; W.poly([[s0 - x, z0 - y], [s1 - x, z1 - y], [s1 + x, z1 + y], [s0 + x, z0 + y]], 0, o - .00004, wood); }, tip = mid || top - .0011; if (l > .006) for (const [s, e] of [[.0006, 1], [l - .0006, -1]]) { strut(s, tip - .0017, s + e * .0015, tip - .0002); if (mid && !rows.length && top - mid > .0022) strut(s, mid + .0006, s + e * Math.min(l / Math.max(1, n) - .001, .0045), top - .0013); }
      if (mid && !rows.length && n > 2 && top - mid > .0022) for (let k = 1; k < n - 1; k++) { if (awning && Math.abs(l * (k + .5) / n - d) < .0052) continue; const s0 = l * k / n + .0005, s1 = l * (k + 1) / n - .0005; strut(s0, mid + .0006, s1, top - .0013); if (k % 2) strut(s0, top - .0013, s1, mid + .0006); }
    } else if (stones) for (const e of [0, 1]) { const k2 = much ? 1 : Math.max(3, Math.round((h - .001) / (st ? .0021 : .0016))), g = (h - z - .00095) / k2, big = st === 'dwarf' ? 1.35 : 1; for (let k = 0; k < k2; k++) { const w = (much ? .0011 : k % 2 ? .0009 : .0015) * big, s = e ? l - w : 0; W.box(s, s + w, z + .00095 + g * k + .00004, z + .00095 + g * (k + 1) - .00004, .00018 * big, 'quoin'); } }
    if (!mark && !much && (st === 'dwarf' || st === 'dragonkin') && h > .0068) W.box(0, l, Math.min(.0061, h - .0009), Math.min(.0061, h - .0009) + .0005, .00022, st === 'dwarf' ? 'footing' : 'pred');
    if (mark) { W.box(-.0005, l + .0005, h - .0013, h - .0004, .0005, 'quoin'); W.box(-.0008, l + .0008, h - .0004, h + .0002, .0009, 'quoin'); if (rows.length) W.box(0, l, .0066, .0071, .0003, 'quoin'); return; }
    if (st || much) return;
    // a little roof over the door
    if (!b.shop && n && H(70 + i) < .45 && room > .0075 && h > .0076) { const w = .0027, o = .0021, z1 = .0071, z0 = .0062, c = 'R' + Math.floor(trimHue(b) * 64), m = [N[0] * .4, N[1] * .4, .9]; W.face([W.at(d - w, z1, .0001), W.at(d + w, z1, .0001), W.at(d + w, z0, o), W.at(d - w, z0, o)], c, m); W.box(d - w, d + w, z0 - .0004, z0, o, wood, 0, o - .0002); for (const e of [-1, 1]) { W.box(d + e * (w - .0004) - .00018, d + e * (w - .0004) + .00018, z0 - .0004, z0 - .0001, o - .0002, wood, 1); const x = d + e * (w - .0004); for (const y of [-.00018, .00018]) W.face([W.at(x + y, .0046, .0001), W.at(x + y, .0051, .0001), W.at(x + y, z0 - .0002, o - .0004), W.at(x + y, z0 - .0004, o - .0007)], wood, [u[0] * Math.sign(y), u[1] * Math.sign(y), 0]); W.face([W.at(x - .00018, .0046, .0001), W.at(x + .00018, .0046, .0001), W.at(x + .00018, z0 - .0004, o - .0007), W.at(x - .00018, z0 - .0004, o - .0007)], wood, [N[0] * .6, N[1] * .6, -.7], 1); } }
  });
  return stilted(C, b, poi, raised(S, liftOf(C, poi)), much);
}
// the roof comes out over the walls, and gable ends get boards along the slope. Seen from further off than the rest
function eaveSolid(C, b, poi, theme) {
  if (poi.ruined || b.t === undefined || folkStyle(poi.folk) || theme === 'desert' && hash01(69, Math.round(b.m[0] * 9999), 1) < .6) return null; const S = solidOf(...b.m), F = frontsOf(C, b), h = houseTall(b), up = roofUp(b), roof = b.shop ? 'shop' : 'R' + Math.floor(hash01(22, Math.round(b.m[0] * 9999), Math.round(b.m[1] * 9999)) * 64), four = F.length === 4, hip = b.t > .5, long = four ? F[0][4] > F[1][4] ? 0 : 1 : -1, wood = 'beam'; S.bits = true; S.wall = h;
  F.forEach((f, i) => {
    const [, , , n, l, room] = f, W = trimWall(S, { a: f[0], u: f[2], n: f[3], l, h }), gable = four && !hip && i % 2 !== long, o = Math.min(.0011, room * .28); if (o < .0004) return;
    if (gable) { for (const e of [0, 1]) { const s0 = e ? l : 0, s1 = l / 2, q = .0007; W.poly([[s0, h - q], [s1, h + up - q], [s1, h + up + .0002], [s0, h + .0002]], 0, .0004, wood); } return; }
    const run = four ? i % 2 === long ? F[(i + 1) % 4][4] / 2 : l && F[(i + 1) % 4][4] * .22 : Math.sqrt(Math.abs(polyArea(b.p))) * .35, k = Math.min(1.1, up / Math.max(.003, run)), low = h - o * k, e = hip || !four ? o * .9 : .0004, t = .0003;
    const r = .0008, g = hip || !four ? r : 0; W.face([W.at(g, h + r * k + .00014, -r), W.at(l - g, h + r * k + .00014, -r), W.at(l + e, low, o), W.at(-e, low, o)], roof, [n[0] * k, n[1] * k, 1]); W.box(-e, l + e, low - t, low, o, wood, 0, o - .0001); W.face([W.at(-e, low - t, o), W.at(l + e, low - t, o), W.at(l, h - t - .0002, 0), W.at(0, h - t - .0002, 0)], 'pdark', [0, 0, -1], 1);
  });
  const c = chimneyAt(C, b, poi, theme); if (c) { const [x, y, a, z] = c; solidBlock(S, slab(x, y, .0027, .0023, a), z - .0002, z + .0004, 'footing'); solidBlock(S, ngon(x, y, .0005, 7), z + .0004, z + .0013, 'clay'); }
  return S.faces.length ? raised(S, liftOf(C, poi)) : null;
}
// where a house has its chimney: [x, y, which way, how high]
function chimneyAt(C, b, poi, theme) {
  const kind = tradeLook(C, b); if (kind && !TRADE_CHIMNEY.has(kind)) return null; if (poi.ruined || b.t === undefined || folkStyle(poi.folk) || theme === 'desert' || b.deco || b.p.length !== 4 || hash01(71, Math.round(b.m[0] * 9999), 2) > .62) return null; const p = wound(b.p), h = houseTall(b), up = roofUp(b), o = dist(...p[0], ...p[1]) > dist(...p[1], ...p[2]) ? 0 : 1, q = i => p[(o + i) % 4], m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m1 = m(q(0), q(3)), m2 = m(q(1), q(2)), e = hash01(72, Math.round(b.m[0] * 9999), 3) < .5 ? .3 : .7;
  return [lerp(m1[0], m2[0], e), lerp(m1[1], m2[1], e), Math.atan2(m2[1] - m1[1], m2[0] - m1[0]), h + up + .0021];
}
function chimneySolid(C, b, poi, theme) { const c = chimneyAt(C, b, poi, theme); if (!c) return null; const S = solidOf(b.m[0], b.m[1] + .00002); S.r = .04; S.bits = true; S.over = b.m; solidBlock(S, slab(c[0], c[1], .0022, .0018, c[2]), c[3] - .0062, c[3], 'brickred'); S.smoke = [c[0], c[1], c[3] + .0013, 1, 'home']; return S; }
