// ---------- the harbor: plank docks on posts, and the boats tied up at them ----------
function dockSolids(C, poi, add) {
  const ruined = poi.ruined, z = .0042;
  C.piers.forEach((p, n) => {
    const L = dist(p.x, p.y, p.x2, p.y2); if (L < .01) return; const w = p.w || .0062, u = [(p.x2 - p.x) / L, (p.y2 - p.y) / L], v = [-u[1], u[0]], P = (a, c) => [p.x + u[0] * a + v[0] * c, p.y + u[1] * a + v[1] * c], quad = (a0, a1, c0, c1) => [P(a0, c0), P(a1, c0), P(a1, c1), P(a0, c1)];
    const S = (a, c, r) => { const q = P(a, c), Q = add(q[0], q[1], r); Q.g = [p.x2, p.y2]; return Q; }, h = k => hash01(poi.seed + 77, n, k), planks = Math.max(4, Math.round(L / .0065)), gone = a => ruined && hash01(poi.seed + 78, n, Math.floor(a / .013)) < .4;
    // the deck, in lengths so that nearer things can stand in front of it
    for (let i = 0, len = 4; i < planks; i += len) {
      const a0 = i / planks * L, a1 = Math.min(1, (i + len) / planks) * L; if (gone(a0)) continue; const Q = S((a0 + a1) / 2, 0, .02); solidBlock(Q, quad(a0, a1, -w, w), z - .0012, z, 'wood');
      tiny(() => { for (let k = 1; k < len && i + k < planks; k++) { const a = (i + k) / planks * L; solidFace(Q, quad(a - .0002, a + .0002, -w, w).map(q => [q[0], q[1], z + .00005]), 'dark', [0, 0, 1]); } });
    }
    const posts = Math.max(2, Math.round(L / .021)); for (let i = 1; i <= posts; i++) for (const c of [-1, 1]) { const a = i / posts * L - .0012; solidBlock(S(a, c * w * 1.12, .01), quad(a - .0011, a + .0011, c * w * 1.12 - .0011, c * w * 1.12 + .0011), 0, ruined ? z * (.4 + h(i) * .9) : z + (i === posts ? .0042 : .0018), 'wood'); }
    if (ruined) return;
    // cargo waiting on the planks, and a lamp at the end of the busier ones
    tiny(() => { for (let i = 0; i < 3; i++) if (h(20 + i) < .55) { const a = L * (.3 + i * .22), c = (h(30 + i) < .5 ? -1 : 1) * w * .5, q = P(a, c), Q = S(a, c, .01); if (h(40 + i) < .5) solidBlock(Q, ngon(q[0], q[1], .0016, 7), z, z + .0036, 'red', 'wood'); else solidBlock(Q, slab(q[0], q[1], .0034, .0034, h(50 + i)), z, z + .003, 'cloth'); }
      if (h(9) < .5 && poi.kind !== 'village') { const q = P(L - .003, 0), Q = S(L - .003, 0, .01); solidBlock(Q, slab(q[0], q[1], .0009, .0009), z, z + .0095, 'dark'); solidBlock(Q, slab(q[0], q[1], .0026, .0026), z + .0095, z + .0125, 'glow', 'dark'); } });
    if (p.ship) { const q = P(L * .62, p.ship * .0165); boatSolid(add, q[0], q[1], Math.atan2(u[1], u[0]) + (h(3) < .5 ? Math.PI : 0), h(4), poi.kind); }
  });
}
// a rowing boat, a fishing boat with one sail, or a trader with two masts
function boatSolid(add, x, y, a, h, town) {
  const big = town === 'capital' || town === 'city' ? .45 : .8, kind = h < .25 ? 0 : h < big ? 1 : 2, l = [.014, .022, .027][kind], b = [.0042, .0062, .0074][kind], top = [.0035, .0062, .0088][kind], c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c];
  const S = add(x, y, .05), shape = (k, d = 0) => [[-l * .92 * k + d, -b * .62 * k], [-l * .3 + d, -b * k], [l * .35 + d, -b * .88 * k], [l * (k > .9 ? 1 : k), 0], [l * .35 + d, b * .88 * k], [-l * .3 + d, b * k], [-l * .92 * k + d, b * .62 * k]].map(q => at(q[0], q[1])); S.g = [x, y];
  solidRise(S, shape(.72), 0, shape(1), top, 'wood', 'wood'); solidFace(S, shape(.78).map(q => [...q, top + .0003]), kind ? 'cloth' : 'dark', [0, 0, 1]);
  if (!kind) { tiny(() => { for (const u of [-.35, .2]) solidFace(S, [at(l * u - .001, -b * .8), at(l * u + .001, -b * .8), at(l * u + .001, b * .8), at(l * u - .001, b * .8)].map(q => [...q, top + .0006]), 'wood', [0, 0, 1]); }); return; }
  if (kind === 2) { const q = [[-l * .9, -b * .55], [-l * .5, -b * .8], [-l * .5, b * .8], [-l * .9, b * .55]].map(v => at(v[0], v[1])); solidBlock(S, q, top, top + .0045, 'wood', 'red'); }
  const mast = (u, H) => {
    const m = at(u, 0); solidBlock(S, slab(m[0], m[1], .0013, .0013, a), top, top + H, 'wood');
    const sail = [[u - .0006, top + H * .94], [u - .0006, top + H * .24], [u - l * .62, top + H * .28], [u - l * .3, top + H * .66]].map(q => [...at(q[0], 0), q[1]]); solidFace(S, sail, 'white', [s, -c, .12]); solidFace(S, sail, 'white', [-s, c, .12]);
    tiny(() => { const f = [[u, top + H + .003], [u, top + H], [u - .006, top + H + .0012]].map(q => [...at(q[0], 0), q[1]]); solidFace(S, f, 'red', [s, -c, .1]); solidFace(S, f, 'red', [-s, c, .1]); });
  };
  if (kind === 1) mast(l * .22, .03); else { mast(-l * .12, .035); mast(l * .5, .029); }
}
// a shipyard: a hull half built on its slipway, with staging, a crane, timber and a shed
function yardSolids(C, poi, add) {
  const Y = C.yard; if (!Y) return; const u = Y.u, ang = Math.atan2(u[1], u[0]), P = (a, c) => [Y.x + u[0] * a - u[1] * c, Y.y + u[1] * a + u[0] * c], S = (a, c, r, level) => { const q = P(a, c), Q = add(q[0], q[1], r || .03); if (level) Q.g = P(-.01, 0); return Q; };
  const box = (Q, a, c, w, d, z0, z1, col, lid) => { const q = P(a, c); solidBlock(Q, slab(q[0], q[1], w, d, ang), z0, z1, col, lid); }, face = (Q, l, col, n) => solidFace(Q, l.map(q => [...P(q[0], q[1]), q[2]]), col, n && [u[0] * n[0] - u[1] * n[1], u[1] * n[0] + u[0] * n[1], n[2]]);
  // the slipway runs down into the water
  const slip = a => .0034 * clamp((.024 - a) / .07, 0, 1); for (let i = 0; i < 6; i++) { const a0 = -.05 + i * .0125, a1 = a0 + .0125, Q = S((a0 + a1) / 2, 0, .05, 1); face(Q, [[a0, -.012, slip(a0)], [a1, -.012, slip(a1)], [a1, .012, slip(a1)], [a0, .012, slip(a0)]], 'wood', [0, 0, 1]); Q.y -= .02; }
  // the hull: planked to the waterline, bare ribs above
  const l = .023, b = .0088, m = -.022, H = S(m, 0, .05, 1), prof = t => t < -.3 ? .66 + (t + .95) * .52 : t < .35 ? 1 - (t + .3) * .1 : Math.max(.02, .935 * (1 - ((t - .35) / .65) ** 1.7)), hull = k => { const o = []; for (const t of [-.95, -.6, -.3, .05, .35, .65, .85]) o.push([t, -prof(t)]); o.push([1, 0]); for (const t of [.85, .65, .35, .05, -.3, -.6, -.95]) o.push([t, prof(t)]); return o.map(q => P(m + q[0] * l * k, q[1] * b * k)); };
  solidRise(H, hull(.7), .004, hull(.97), .0098, 'wood', null); solidFace(H, hull(.9).map(q => [...q, .0099]), 'dark', [0, 0, 1]);
  for (const t of [-.8, -.55, -.3, -.05, .2, .45, .68]) { for (const s of [-1, 1]) box(H, m + t * l, s * prof(t) * b * .95, .0013, .0013, .0095, .0172 - (t > -.4 && t < .3 ? .0012 : 0), 'cloth'); tiny(() => box(H, m + t * l, 0, .001, prof(t) * b * 1.7, .0098, .0106, 'cloth')); }
  box(H, m + l * .99, 0, .0016, .0016, .006, .0205, 'wood'); box(H, m - l * .93, 0, .0016, .0016, .006, .0185, 'wood');
  // staging along both sides
  for (const s of [-1, 1]) { const Q = S(m, s * .0135, .03, 1); for (const a of [-.015, 0, .015]) box(Q, m + a, s * .0135, .0011, .0011, 0, .0135, 'wood'); box(Q, m, s * .0135, .034, .0034, .0098, .0106, 'wood'); }
  // the crane, its arm out over the hull
  { const a = -.006, c = .025, Q = S(a, c, .04), t = [[a, c - .0008, .029], [a, c + .0008, .031], [a - .012, c - .02, .0372], [a - .012, c - .02, .0358]]; box(Q, a, c, .0062, .0062, 0, .0035, 'stone'); box(Q, a, c, .0021, .0021, .0035, .031, 'wood'); face(Q, t, 'wood', [.86, -.5, .1]); face(Q, t, 'wood', [-.86, .5, .1]);
    const h = [[a - .0123, c - .02, .036], [a - .0117, c - .02, .036], [a - .0117, c - .02, .024], [a - .0123, c - .02, .024]]; face(Q, h, 'dark', [0, 1, .1]); face(Q, h, 'dark', [0, -1, .1]); box(Q, a - .012, c - .02, .006, .0016, .0222, .024, 'cloth'); }
  // timber, in stacks
  for (const [a, c] of [[-.052, .024], [-.036, .028]]) { const Q = S(a, c, .02); [[0, 3], [1, 2], [2, 1]].forEach(([z, n]) => { for (let i = 0; i < n; i++) box(Q, a, c + (i - (n - 1) / 2) * .0027, .0125, .0024, z * .0023, z * .0023 + .0022, z % 2 ? 'cloth' : 'wood'); }); }
  // a shed, open at the sides
  { const a = -.046, c = -.026, Q = S(a, c, .04); for (const i of [-1, 1]) for (const j of [-1, 1]) box(Q, a + i * .0125, c + j * .0062, .0014, .0014, 0, .0098, 'wood'); box(Q, a - .003, c, .01, .0036, 0, .0034, 'wood'); const q = P(a, c); solidRoof(Q, slab(q[0], q[1], .03, .0165, ang), .0098, .0165, 'R5', 'wood'); }
}
// the trading port: a stone quay, long docks with big ships, a jetty for the fishing boats, and a market behind
function portSolids(C, poi, theme, add) {
  const Y = C.port; if (!Y) return; const u = Y.u, ang = Math.atan2(u[1], u[0]), P = (a, c) => [Y.x + u[0] * a - u[1] * c, Y.y + u[1] * a + u[0] * c], z = .0042, h = (k, n = 0) => hash01(poi.seed + 91, k, n);
  const S = (a, c, r, sea) => { const q = P(a, c), Q = add(q[0], q[1], r || .03); if (sea) Q.g = P(.05, 0); return Q; }, box = (Q, a, c, w, d, z0, z1, col, lid) => { const q = P(a, c); solidBlock(Q, slab(q[0], q[1], w, d, ang), z0, z1, col, lid); }, face = (Q, l, col, n) => solidFace(Q, l.map(q => [...P(q[0], q[1]), q[2]]), col, n && [u[0] * n[0] - u[1] * n[1], u[1] * n[0] + u[0] * n[1], n[2]]);
  const parts = Math.round(Y.w * 2 / .024), step = Y.w * 2 / parts; for (let i = 0; i < parts; i++) for (const a of [-.016, .012]) { const c = -Y.w + (i + .5) * step, Q = S(a, c, .05, 1); box(Q, a, c, .028, step, 0, z, 'stone'); Q.y -= .012; if (a > 0) tiny(() => box(Q, a + .0115, c, .0018, .0018, z, z + .0022, 'dark')); }
  const pier = (c, a1, w) => { const p = P(.026, c), q = P(a1, c); return { x: p[0], y: p[1], x2: q[0], y2: q[1], w, ship: 0 }; }; dockSolids({ piers: [...Y.docks.map(c => pier(c, .15, .009)), pier(Y.fish, .125, .005)] }, { seed: poi.seed + 5, kind: poi.kind }, add);
  // trade ships at the long docks: bow out, or bow in
  Y.docks.forEach((c, i) => { for (const s of [-1, 1]) { const n = i * 2 + (s > 0 ? 1 : 0), q = P(.086 + h(n) * .012, c + s * .0215); if (n && h(n, 1) < .16) continue; tradeShip(add, q[0], q[1], ang + (h(n, 2) < .5 ? Math.PI : 0), h(n, 3), theme); } });
  // the fishing fleet
  for (const s of [-1, 1]) for (const a of [.052, .1]) { const n = a * 1000 + s; if (h(n) < .12) continue; const q = P(a + h(n, 1) * .006, Y.fish + s * .0125); boatSolid(add, q[0], q[1], ang + (h(n, 2) < .5 ? Math.PI : 0), h(n, 3) < .3 ? .1 : .3, 'fleet'); }
  // cranes, and cargo set down on the quay
  const crane = (a, c, da, dc) => { const Q = S(a, c, .05), t = [[a, c, .031], [a, c, .0335], [a + da, c + dc, .041], [a + da, c + dc, .0392]], l = Math.hypot(da, dc), n = [-dc / l, da / l]; box(Q, a, c, .0075, .0075, z, z + .0035, 'stone'); box(Q, a, c, .0024, .0024, z + .0035, .0335, 'wood'); face(Q, t, 'wood', [n[0], n[1], .1]); face(Q, t, 'wood', [-n[0], -n[1], .1]); const r = [[a + da, c + dc - .0003, .0395], [a + da, c + dc + .0003, .0395], [a + da, c + dc + .0003, .022], [a + da, c + dc - .0003, .022]]; face(Q, r, 'dark', [1, 0, .1]); face(Q, r, 'dark', [-1, 0, .1]); box(Q, a + da, c + dc, .0055, .0055, .0165, .022, 'cloth'); };
  Y.docks.forEach((c, i) => crane(.014, c + (i ? 1 : -1) * .013, .024, (i ? 1 : -1) * .007));
  for (let i = 0; i < Y.w * 210; i++) { const a = -.024 + h(i, 10) * .03, c = (h(i, 11) - .5) * Y.w * 1.85; if (Y.docks.some(d => Math.abs(d - c) < .017)) continue; const Q = S(a, c, .012), q = P(a, c); if (h(i, 12) < .4) { solidBlock(Q, ngon(q[0], q[1], .0021, 7), z, z + .0046, 'red', 'wood'); if (h(i, 13) < .5) { const v = P(a + .0045, c + .001); solidBlock(Q, ngon(v[0], v[1], .0021, 7), z, z + .0046, 'wood', 'cloth'); } } else { box(Q, a, c, .0052, .0052, z, z + .0046, h(i, 14) < .5 ? 'cloth' : 'wood'); if (h(i, 13) < .5) box(Q, a, c, .0036, .0036, z + .0046, z + .008, 'wood'); } }
  // two warehouses, with the market stalls between them
  for (const s of [-1, 1]) { const c = s * (Y.w - .018), Q = S(-.071, c, .06), q = P(-.071, c), p = slab(q[0], q[1], .054, .027, ang); solidBlock(Q, p, 0, .0135, 'wall', null, true); solidRoof(Q, p, .0135, .0245, s < 0 ? 'R11' : 'R29', 'wall'); }
  const wide = Y.w - .043, cols = Math.max(2, Math.round(wide * 2 / .019) + 1); for (let i = 0; i < cols; i++) for (const [j, a] of [-.052, -.072, -.093].entries()) { if (h(i, 20 + j) < .1) continue; const q = P(a, lerp(-wide, wide, i / (cols - 1))); stallSolid(add, q[0], q[1], ang + (j % 2 ? 0 : Math.PI), i + j, C.own); }
}
// a seagoing trader: high stern, three masts of square sails. Steamships carry a funnel in place of the middle mast
function tradeShip(add, x, y, a, h, theme) {
  const l = .041, b = .0106, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c], S = add(x, y, .09); S.g = [x, y];
  const prof = t => t < -.3 ? .7 + (t + 1) * .43 : t < .3 ? 1 : Math.max(.02, 1 - ((t - .3) / .7) ** 1.9), shape = (t0, t1, k = 1, d = 0) => { const ts = []; for (let i = 0; i <= 8; i++) ts.push(lerp(t0, t1, i / 8)); return [...ts.map(t => at(t * l * k + d, -prof(t) * b * k)), ...ts.slice().reverse().map(t => at(t * l * k + d, prof(t) * b * k))]; };
  solidRise(S, shape(-.96, .97, .82), 0, shape(-1, 1), .0075, 'wood', null); solidRise(S, shape(-1, 1), .0075, shape(-1, 1, 1.02), .0102, h < .5 ? 'red' : 'dark', 'cloth');
  solidBlock(S, shape(-1, -.5, 1.01), .0102, .0158, 'wood', 'cloth'); solidBlock(S, shape(-.99, -.76, 1), .0158, .0206, h < .5 ? 'red' : 'wood', 'cloth'); solidBlock(S, shape(.56, .93, 1), .0102, .0138, 'wood', 'cloth');
  tiny(() => { for (const t of [-.12, .22]) { const q = at(t * l, 0); solidBlock(S, slab(q[0], q[1], .006, .005, a), .0102, .0116, 'dark'); } for (const v of [-.45, 0, .45]) { const p = [[v - .13, .0166], [v + .13, .0166], [v + .13, .0192], [v - .13, .0192]].map(q => [...at(-l * .997, q[0] * b), q[1]]); solidFace(S, p, 'glow', [-c, -s, 0]); } });
  { const p = [[l * .9, .0128], [l * .9, .0146], [l * 1.36, .0208], [l * 1.36, .0202]].map(q => [...at(q[0], 0), q[1]]); solidFace(S, p, 'wood', [s, -c, .1]); solidFace(S, p, 'wood', [-s, c, .1]); }
  const cloth = theme === 'norse' ? 'red' : theme === 'pirate' && h > .8 ? 'dark' : 'white', furled = h * 7 % 1 < .3, br = .55 * (h > .5 ? 1 : -1), bc = Math.cos(a + br), bs = Math.sin(a + br);
  for (const [i, [t, H]] of [[-.52, .052], [-.04, .066], [.46, .054]].entries()) {
    const m = at(t * l, 0), foot = i === 0 ? .0158 : .0102;
    if (theme === 'steam' && i === 1) { solidBlock(S, ngon(m[0], m[1], .0036, 9), foot, .034, 'dark', null); solidBlock(S, ngon(m[0], m[1], .0038, 9), .028, .031, 'red', null); solidFace(S, ngon(m[0], m[1], .003, 9).map(q => [...q, .0342]), 'dark', [0, 0, 1]); continue; }
    solidBlock(S, slab(m[0], m[1], .0017, .0017, a), foot, H, 'wood');
    for (const [z0, z1, w] of [[.36, .64, .0145], [.69, .92, .0105]]) {
      const lo = H * z0 + .002, hi = H * z1, e = (v, d, z) => [m[0] + bc * d - bs * v, m[1] + bs * d + bc * v, z]; { const q = e(0, .0011, 0); solidBlock(S, slab(q[0], q[1], .001, w * 2.1, a + br), hi, hi + .0011, 'wood'); }
      if (furled) { const q = e(0, .0011, 0); solidBlock(S, slab(q[0], q[1], .0022, w * 1.8, a + br), hi - .0019, hi, cloth); continue; }
      for (const v of [-1, 1]) { const p = [e(0, .0042, lo), e(v * w, .0014, lo), e(v * w * .92, .0012, hi), e(0, .0018, hi)]; solidFace(S, p, cloth, [bc - bs * v * .2, bs + bc * v * .2, .12]); solidFace(S, p, cloth, [-bc + bs * v * .2, -bs - bc * v * .2, .12]); }
    }
    tiny(() => { const f = [[0, H + .0045], [0, H], [-.009, H + .002]].map(q => [...at(t * l + q[0], 0), q[1]]); solidFace(S, f, 'red', [s, -c, .1]); solidFace(S, f, 'red', [-s, c, .1]); });
  }
}
