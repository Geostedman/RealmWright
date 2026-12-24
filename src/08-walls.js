// ---------- city and castle walls to walk on: stairs up, battlements, a way round the towers and over the gates ----------
// Since era 4 (09-update.js). Older worlds keep their plain walls until their storyteller takes the update.
// C.ramp: how high the walk on top is. C.stairs2: { s: [foot x, y, top x, y], w: how wide, n: steps, h: how high, gate: only a way in, nothing is drawn }
const RAMP_CITY = .022, RAMP_CASTLE = .032, RAMP_RISE = .00118, RAMP_STEP = .00165, RAMP_W = .005, RAMP_TOP = .0055;
const rampStakes = poi => /orc|goblin/.test(folkStyle(poi.folk) || '');   // a fence of stakes has a walk of planks behind it, a little lower
function wallWork(C, poi) {
  C.ramp = null; C.stairs2 = []; if (poi.ruined || !C.walled && !C.castle) return; const stakes = rampStakes(poi), low = stakes ? .004 : 0; C.ramp = { stakes, city: RAMP_CITY - low, castle: RAMP_CASTLE - low };
  // a flight along the wall from a to b, on the side of `mid`. fits: may something stand there?
  const flights = (a, b, mid, h, th, fits, keep) => {
    const l = dist(a[0], a[1], b[0], b[1]), n = Math.ceil(h / RAMP_RISE), long = n * RAMP_STEP + RAMP_TOP, out = []; if (l < long + .02) return out; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let v = [-u[1], u[0]]; if ((mid[0] - a[0]) * v[0] + (mid[1] - a[1]) * v[1] < 0) v = [-v[0], -v[1]]; const off = stakes ? .0098 + RAMP_W / 2 : th / 2 + RAMP_W / 2 - .0002, at = (t, c) => [a[0] + u[0] * t + v[0] * c, a[1] + u[1] * t + v[1] * c];
    for (let t = keep; t + long < l - keep; t += .008) for (const back of [0, 1]) {
      const foot = back ? t + long : t, top = back ? t : t + long, d = back ? -1 : 1; let ok = true; for (let q = -.008; q <= long + 1e-6 && ok; q += .004) for (const c of [0, .003, .0065]) if (!fits(...at(foot + q * d, off + c))) { ok = false; break; } if (ok) out.push({ s: [...at(foot, off), ...at(top, off)], w: RAMP_W, n, h });
    } return out;
  }, near = (q, o) => dist(q.s[0], q.s[1], o[0], o[1]);
  if (C.walled) {
    const runs = []; for (const w of C.wall) { const r = runs[runs.length - 1], a = Atan2(w[3] - w[1], w[2] - w[0]); if (r && dist(r[2], r[3], w[0], w[1]) < 1e-6 && Math.abs(r[4] - a) < .01) { r[2] = w[2]; r[3] = w[3]; } else runs.push([...w, a]); }
    const fits = (x, y) => freeAt(C, x, y) && !ownKeep(C, x, y), all = runs.flatMap(r => flights([r[0], r[1]], [r[2], r[3]], [0, 0], C.ramp.city, .009, fits, .02)).map(q => ({ q, d: Math.min(9, ...C.gates.map(g => near(q, g))) })).sort((a, b) => a.d - b.d), most = { capital: 14, city: 9 }[poi.kind] || 5; for (const { q } of all) if (C.stairs2.length < most && C.stairs2.every(o => near(o, q.s) > .42)) C.stairs2.push(q);
  }
  if (C.castle) {
    const W = C.castle.wall, G = C.castle.gate, keep = shrink(C.castle.keep, .7), mid = polyMid(keep), fits = (x, y) => inPoly(W, x, y) && !inPoly(keep, x, y) && keep.every((q, i) => { const o = keep[(i + 1) % keep.length]; return segDist(x, y, q[0], q[1], o[0], o[1]) > .012; }), l = [];
    W.forEach((q, i) => { const o = W[(i + 1) % W.length]; if (!G || G.k !== i) return l.push(...flights(q, o, mid, C.ramp.castle, .008, fits, .02)); const e = dist(...q, G.x + G.u[0], G.y + G.u[1]) < dist(...q, G.x - G.u[0], G.y - G.u[1]) ? 1 : -1; for (const [a, b] of [[q, [G.x + G.u[0] * .02 * e, G.y + G.u[1] * .02 * e]], [[G.x - G.u[0] * .02 * e, G.y - G.u[1] * .02 * e], o]]) l.push(...flights(a, b, mid, C.ramp.castle, .008, fits, .02)); });
    if (G) { l.sort((a, b) => near(a, [G.x, G.y]) - near(b, [G.x, G.y])); const a = l[0], b = a && l.find(q => near(q, a.s) > .12); if (a) C.stairs2.push(a); if (b) C.stairs2.push(b); C.stairs2.push({ s: [G.x - G.u[0] * .012, G.y - G.u[1] * .012, G.x + G.u[0] * .012, G.y + G.u[1] * .012], w: .02, gate: 1 }); }
  }
  C.floor = null;
}
// the top of one piece of wall: a breastwork with teeth on the outside, or planks behind a fence of stakes. in2: which way the town lies
function rampTop(C, S, x, y, l, th, a, h, mid, add) {
  const c = Cos(a), s = Sin(a), e = (mid[0] - x) * -s + (mid[1] - y) * c < 0 ? -1 : 1, P = (p, q) => [x + c * p - s * q * e, y + s * p + c * q * e], box = (T, p, q, w, d, z0, z1, k) => { const m = P(p, q); solidBlock(T, slab(m[0], m[1], w, d, a), z0, z1, k); };
  if (C.ramp.stakes) { const m = P(0, .0061), T = add(m[0], m[1], .05); T.follow = true; box(T, 0, .0061, l, .0075, h - .001, h, 'wood'); for (const p of [-.3, .3]) box(T, p * l, .0088, .001, .001, 0, h - .001, 'wood'); return; }
  S.follow = true; const edge = -th / 2 + .0006, k = S.faces[0].c; tiny(() => { box(S, 0, edge, l, .0012, h, h + .0017, k); const n = Math.max(1, Math.round(l / .0075)); for (let i = 0; i < n; i++) box(S, ((i + .5) / n - .5) * l, edge, l / n * .55, .0012, h + .0017, h + .0036, k); });
}
// stairs, walks round the towers, and the way over a gate
function rampSolids(C, poi, add) {
  const R = C.ramp; if (!R) return; const col = R.stakes ? 'wood' : folkStyle(poi.folk) === 'elf' ? 'white' : 'stone';
  for (const q of C.stairs2) if (!q.gate) {
    const [x0, y0, x1, y1] = q.s, S = add((x0 + x1) / 2, (y0 + y1) / 2, .05), a = Atan2(y1 - y0, x1 - x0), l = dist(x0, y0, x1, y1), at = d => [lerp(x0, x1, d / l), lerp(y0, y1, d / l)]; S.follow = true; for (let i = 0; i < q.n; i++) solidBlock(S, slab(...at((i + .5) * RAMP_STEP), RAMP_STEP * 1.02, q.w, a), 0, q.h * (i + 1) / q.n, col);
    // a landing at the top, with a low wall at its end so that nobody walks straight on
    solidBlock(S, slab(...at(l - RAMP_TOP / 2), RAMP_TOP, q.w, a), 0, q.h, col); solidBlock(S, slab(...at(l - .0005), .001, q.w, a), q.h, q.h + .0022, col);
  }
  const ring = (x, y, r, h) => {   // in four parts, so that on the flat map the tower stands inside it
    for (let k = 0; k < 4; k++) { const m = (k + .5) * 1.5708, S = add(x + Cos(m) * (r + .001), y + Sin(m) * (r + .001), .04); S.follow = true; for (let i = 0; i < 3; i++) { const P = (t, d) => { const a = (k + t / 3) * 1.5708; return [x + Cos(a) * d, y + Sin(a) * d]; }; solidBlock(S, [P(i, r * .9), P(i, r + .0055), P(i + 1, r + .0055), P(i + 1, r * .9)], h - .0018, h, col); } } }, over = (x, y, u, half, off, mid, h) => { let v = [-u[1], u[0]]; if ((mid[0] - x) * v[0] + (mid[1] - y) * v[1] < 0) v = [-v[0], -v[1]]; const X = x + v[0] * off, Y = y + v[1] * off, S = add(X, Y, .06); S.follow = true; solidBlock(S, slab(X, Y, half * 2, .0062, Atan2(u[1], u[0])), h - .0016, h, col); };
  if (C.walled) { for (const q of C.towers) ring(q[0], q[1], .011, R.city); for (const q of C.gates) { const l = dist(0, 0, q[0], q[1]) || 1, front = q === C.front, d = front ? .031 : .015, u = [-q[1] / l, q[0] / l]; for (const e of [-d, d]) ring(q[0] + u[0] * e, q[1] + u[1] * e, front ? .012 : .009, R.city); if (front) over(q[0], q[1], u, d, .0112, [0, 0], R.city); } }
  if (C.castle) { const G = C.castle.gate; for (const q of C.castle.wall) ring(q[0], q[1], .012, R.castle); if (G) { for (const e of [-.023, .023]) ring(G.x + G.u[0] * e, G.y + G.u[1] * e, .009, R.castle); over(G.x, G.y, G.u, .023, .0093, polyMid(C.castle.keep), R.castle); } }
}
