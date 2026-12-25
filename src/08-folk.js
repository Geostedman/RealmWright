// ---------- how each people builds: the shapes of houses, halls, towers and town walls ----------
// Peoples that only some moods have borrow the style nearest to theirs. Anyone else builds the plain way.
const FOLK_LIKE = [[/dwarf/, 'dwarf'], [/\belf|dryad|pixie/, 'elf'], [/tortoise|satyr/, 'halfling'], [/forgeborn|warforged|clockwork|construct|brass limbs/, 'gnome'], [/giant/, 'orc'], [/jackal|(fire|air|water|earth)-touched/, 'dragonkin']];
const FOLK_WALL = { elf: 'white', dwarf: 'stone', halfling: 'wall', gnome: 'wall', orc: 'wood', goblin: 'wood', dragonkin: 'stone' };
function folkStyle(folk) { if (!folk) return null; if (FOLK_WALL[folk]) return folk; const f = FOLK_LIKE.find(q => q[0].test(folk)); return f ? f[1] : null; }

const moved = (p, dx, dy) => p.map(q => [q[0] + dx, q[1] + dy]);
const spun = (p, a, m = polyMid(p)) => p.map(q => { const x = q[0] - m[0], y = q[1] - m[1]; return [m[0] + x * Math.cos(a) - y * Math.sin(a), m[1] + x * Math.sin(a) + y * Math.cos(a)]; });
const rounded = (p, t) => p.flatMap((q, i) => [p[(i + p.length - 1) % p.length], p[(i + 1) % p.length]].map(o => [lerp(q[0], o[0], t), lerp(q[1], o[1], t)]));
// a tusk or horn: leans out, then curves up to a point
function solidTusk(S, x, y, dx, dy, z, len, c) { const l = Math.hypot(dx, dy) || 1, ux = dx / l * len, uy = dy / l * len, a = Math.atan2(dy, dx), mid = ngon(x + ux * .42, y + uy * .42, len * .11, 3, a); solidRise(S, ngon(x, y, len * .16, 3, a), z, mid, z + len * .4, c, null); solidRise(S, mid, z + len * .4, mid.map(() => [x + ux * .46, y + uy * .46]), z + len, c, null); }
// the wall that faces most nearly south, for a door people will see: at(along, up) from the middle of its foot
function frontWall(p, cut) {             // cut: every other side is only a corner taken off
  p = wound(p); let best = null; for (let i = 0; i < p.length; i++) { if (cut && i % 2 === 0) continue; const a = p[i], b = p[(i + 1) % p.length], l = dist(a[0], a[1], b[0], b[1]); if (l < 1e-6) continue; const n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], v = n[1] * Math.sqrt(l); if (!best || v > best.v) best = { a, b, l, n, v }; }
  const { a, b, l, n } = best; return { l, n: [n[0], n[1], 0], at: (d, z, o = .0002) => [(a[0] + b[0]) / 2 + (b[0] - a[0]) / l * d + n[0] * o, (a[1] + b[1]) / 2 + (b[1] - a[1]) / l * d + n[1] * o, z] };
}
const roundOn = (S, W, d, z, r, c, n = 8) => solidFace(S, Array.from({ length: n }, (_, i) => W.at(d + Math.cos((i + .5) / n * 6.2832) * r, z + Math.sin((i + .5) / n * 6.2832) * r)), c, W.n);

// a roof over the outline p, from height z, about `up` high. k is a number from 0 to 1 that belongs to the building
function folkRoofs(S, p, z, up, c, st, k, big) {
  const small = f => big ? f() : tiny(f), smokes = (x, y, z) => { if (!big) S.smoke = [x, y, z + .0006, 1, 'home']; };   // where its chimney ends (09-plume.js)
  up *= { elf: 2, dwarf: 1.35, halfling: 1.35, gnome: 1.9, orc: 1.5, goblin: 1.4, dragonkin: 1.6 }[st]; const m = polyMid(p), size = Math.sqrt(Math.abs(polyArea(p))), at = (f, z0) => [m[0] + size * f, z0];
  if (st === 'elf') { const eave = shrink(p, 1.07, m), a = shrink(p, .56, m); solidRise(S, eave, z, a, z + up * .55, c, null); solidSpire(S, a, z + up * .55, z + up * 2, c); }
  else if (st === 'dwarf') {
    const a = shrink(p, .84, m); solidRise(S, shrink(p, 1.03, m), z, shrink(p, 1.03, m), z + up * .22, 'stone', 'stone'); solidRise(S, a, z + up * .22, shrink(p, .6, m), z + up * .75, c, c);
    if (big || k > .45) { const w = size * (big ? .15 : .24), q = slab(at(.17)[0], m[1] + size * .1, w, w, Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0])); small(() => solidBlock(S, q, z + up * .3, z + up * 1.5, 'stone', 'dark')); smokes(...polyMid(q), z + up * 1.5); }
  }
  else if (st === 'halfling') { const e = p.length === 4 ? rounded(p, .24) : p, s = [1.08, .84, .4], h = [0, .62, .95]; solidRise(S, shrink(e, s[0], m), z, shrink(e, s[1], m), z + up * h[1], c, c); small(() => solidRise(S, shrink(e, s[1], m), z + up * h[1], shrink(e, s[2], m), z + up * h[2], c, c)); if (k > .6 || big) { const x = m[0] + size * .16; small(() => solidBlock(S, ngon(x, m[1], size * .055, 5), z + up * .7, z + up * 1.3, 'red', 'dark')); smokes(x, m[1], z + up * 1.3); } }
  else if (st === 'gnome') {                       // a tall hat with a bent tip, and a chimney that gave up on straight
    const s = (k - .5) * size, a = moved(shrink(p, .42, m), s * .22, -size * .03), t = [m[0] + s * .85, m[1] - size * .08]; solidRise(S, shrink(p, 1.1, m), z, a, z + up * 1.05, c, null); solidRise(S, a, z + up * 1.05, a.map(() => t), z + up * 1.9, c, null);
    if (k > .55 || big) { const w = size * .11, x = m[0] - Math.sign(s || 1) * size * .22, y = m[1] + size * .16, q = slab(x, y, w, w), b = moved(q, s * .2, 0), d = moved(b, -s * .3, 0); small(() => { solidRise(S, q, z + up * .3, b, z + up * .9, 'stone', null); solidRise(S, b, z + up * .9, d, z + up * 1.5, 'stone', 'dark'); }); smokes(...polyMid(d), z + up * 1.5); }
    if (k < .1 || big) { const x = t[0], y = t[1]; small(() => solidBlock(S, ngon(x, y, size * .05, 6), z + up * 1.86, z + up * 2.05, 'glow')); }
  }
  else if (st === 'orc') {
    if (p.length === 4) solidRoof(S, shrink(p, 1.1, m), z * .8, z + up * 1.45, k > .6 ? c : 'cloth', 'wood'); else solidRise(S, shrink(p, 1.05, m), z * .9, shrink(p, .3, m), z + up * 1.4, c, 'cloth');
    if (big || k > .5) { const q = p.slice().sort((a, b) => b[1] - a[1]).slice(0, big ? 4 : 2); small(() => { for (const v of q) solidTusk(S, v[0], v[1], v[0] - m[0], v[1] - m[1], z * .7, big ? up * 1.6 : up * 1.25, 'white'); }); }
  }
  else if (st === 'goblin') {                      // whatever fits goes on top, at whatever angle
    let q = p, z0 = z, n = big ? 3 : k > .35 ? 2 : 1;
    for (let i = 0; i < n; i++) { const h = hash01(31 + i, Math.round(k * 9999), n), lid = shrink(q, 1.12), w = wound(lid), d = up * .3 * (h > .5 ? 1 : -1), top = w.map((v, j) => [v[0], v[1], z0 + up * .34 + (j < w.length / 2 ? d : -d)]), kind = ['wood', c, 'cloth', 'stone'][Math.floor(h * 4)]; for (let j = 0; j < w.length; j++) { const e = (j + 1) % w.length; solidFace(S, [[w[j][0], w[j][1], z0], [w[e][0], w[e][1], z0], top[e], top[j]], 'wood', [w[e][1] - w[j][1], w[j][0] - w[e][0], 0]); } if (w.length === 4) { solidFace(S, [top[0], top[1], top[2]], kind); solidFace(S, [top[0], top[2], top[3]], kind); } else solidFace(S, top.map(v => [v[0], v[1], z0 + up * .64]), kind, [0, 0, 1]); if (i < n - 1) { const x = (h - .5) * size * .22; q = moved(spun(shrink(q, .62), (h - .5) * .9), x, -Math.abs(x) * .5); solidBlock(S, q, z0 + up * .05, z0 + up * 1.15, 'wood', null, big); z0 += up * 1.15; } }
    if (k > .7 || big) { const x = m[0] + size * .2, y = m[1] + size * .05, w = size * .07, a = slab(x, y, w, w); small(() => solidRise(S, a, z + up * .3, moved(a, size * .06, 0), z + up * 1.5, 'dark', 'dark')); smokes(x + size * .06, y, z + up * 1.5); }
  }
  else if (st === 'dragonkin') {
    const s = [1.05, .8, .55]; solidBlock(S, shrink(p, s[0], m), z, z + up * .16, c); small(() => { solidBlock(S, shrink(p, s[1], m), z + up * .16, z + up * .62, 'stone'); solidBlock(S, shrink(p, s[1] * 1.05, m), z + up * .62, z + up * .72, c); }); solidRise(S, shrink(p, s[2] * 1.25, m), z + up * .16, shrink(p, s[2] * .72, m), z + up * 1.15, 'stone', c);
    if (big || k > .8) { const y = m[1]; small(() => solidSpire(S, ngon(m[0], y, size * .09, 6), z + up * 1.15, z + up * 1.75, 'glow')); }
    if (big || k < .3) for (const v of shrink(p, 1, m).sort((a, b) => b[1] - a[1]).slice(0, big ? 4 : 2)) small(() => solidTusk(S, v[0], v[1], v[0] - m[0], v[1] - m[1], z + up * .16, up * .8, c));
  }
}
const FOLK_TALL = { elf: 1.4, dwarf: .92, halfling: .62, gnome: 1.05, orc: .85, goblin: .8, dragonkin: .95 };
function folkHouse(S, b, h, size, k, roof, st, own) {
  const p = wound(b.p), m = polyMid(p), up = clamp(size * .3, .004, .01), wall = own || FOLK_WALL[st], folkRoof = (...a) => { S.eave = S.faces.length; folkRoofs(...a); };
  if (st === 'dwarf') { const t = shrink(p, .93, m); solidRise(S, p, 0, t, h, own || 'stone', null, true); return folkRoof(S, t, h, up, roof, st, k); }
  if (st === 'orc') { solidRise(S, p, 0, shrink(p, .92, m), h, 'wood', null, true); return folkRoof(S, shrink(p, .92, m), h, up, roof, st, k); }
  if (st === 'gnome') { const t = moved(shrink(p, 1.04, m), (k - .5) * size * .12, 0); solidRise(S, shrink(p, .9, m), 0, t, h, wall, null, true); return folkRoof(S, t, h, up, roof, st, k); }
  if (st === 'halfling') {
    const e = p.length === 4 ? rounded(p, .24) : p, W = frontWall(e, e !== p), r = Math.min(h * .4, W.l * .2); solidBlock(S, e, 0, h, wall, null); tiny(() => { roundOn(S, W, 0, r * 1.02, r, ['red', 'wood', 'shop'][Math.floor(k * 3)]); if (W.l > r * 6) for (const d of [-1, 1]) roundOn(S, W, d * W.l * .33, h * .55, r * .5, 'dark', 6); });
    return folkRoof(S, p, h, up, roof, st, k);
  }
  if (st === 'dragonkin') { solidRise(S, shrink(p, 1.02, m), 0, shrink(p, .9, m), h, wall, null, true); return folkRoof(S, shrink(p, .9, m), h, up, roof, st, k); }
  solidBlock(S, p, 0, h, wall, null, true); folkRoof(S, p, h, up, roof, st, k);
  if (st === 'elf' && k > .74) { const r = size * .15, x = m[0] + size * .22, y = m[1] + size * .12; solidRise(S, ngon(x, y, r, 6), 0, ngon(x, y, r * .75, 6), h + up * 3.4, 'white', null); solidSpire(S, ngon(x, y, r * 1.25, 6), h + up * 3.4, h + up * 6.4, roof); }
}
// the top of a round tower of radius r, from height z
function folkTop(S, x, y, r, z, c, st) {
  const out = (n, a0, f) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.2832; f(Math.cos(a), Math.sin(a)); } };
  if (st === 'elf') { solidRise(S, ngon(x, y, r * 1.35), z, ngon(x, y, r * .6), z + r * 1.5, c, null); solidSpire(S, ngon(x, y, r * .6), z + r * 1.5, z + r * 5, c); }
  else if (st === 'dwarf') { solidRise(S, slab(x, y, r * 2, r * 2), z - r * .5, slab(x, y, r * 2.7, r * 2.7), z, 'stone', null); solidBlock(S, slab(x, y, r * 2.7, r * 2.7), z, z + r * .8, 'stone'); solidRise(S, slab(x, y, r * 1.9, r * 1.9), z + r * .8, slab(x, y, r * 1.1, r * 1.1), z + r * 1.6, c, c); }
  else if (st === 'halfling') { const s = [1.25, 1.1, .75, .25], h = [0, .6, 1.15, 1.4]; for (let i = 0; i < 3; i++) solidRise(S, ngon(x, y, r * s[i]), z + r * h[i], ngon(x, y, r * s[i + 1]), z + r * h[i + 1], c, i === 2 ? c : null); }
  else if (st === 'gnome') { const a = ngon(x + r * .25, y, r * .6); solidRise(S, ngon(x, y, r * 1.35), z, a, z + r * 1.6, c, null); solidRise(S, a, z + r * 1.6, a.map(() => [x + r * 1.1, y]), z + r * 2.8, c, null); solidBlock(S, ngon(x + r * 1.1, y, r * .22, 6), z + r * 2.7, z + r * 3.1, 'glow'); }
  else if (st === 'orc') { solidBlock(S, ngon(x, y, r * 1.2), z, z + r * .35, 'wood'); solidSpire(S, ngon(x, y, r * .95), z + r * .35, z + r * 1.6, 'cloth'); out(4, .785, (a, b) => solidTusk(S, x + a * r, y + b * r, a, b, z, r * 1.8, 'white')); }
  else if (st === 'goblin') { const q = slab(x + r * .2, y, r * 2.5, r * 2.2, .4); solidBlock(S, q, z, z + r * 1.1, 'wood', 'wood'); const t = slab(x - r * .3, y, r * 1.6, r * 1.5, -.3); solidBlock(S, t, z + r * 1.1, z + r * 1.9, 'wood', null); solidRise(S, shrink(t, 1.2), z + r * 1.9, t.map(() => [x + r * .4, y]), z + r * 3, c, null); }
  else { solidBlock(S, ngon(x, y, r * 1.3), z, z + r * .3, c); solidRise(S, ngon(x, y, r * .8, 6), z + r * .3, ngon(x, y, r, 6), z + r * .8, 'stone', 'dark'); solidSpire(S, ngon(x, y, r * .6, 5), z + r * .8, z + r * 2.4, 'glow'); out(4, .785, (a, b) => solidTusk(S, x + a * r * 1.1, y + b * r * 1.1, a, b, z + r * .3, r * 1.3, c)); }
}
const FOLK_LEAN = { gnome: .16, goblin: .1 };
function folkTower(S, x, y, r, z0, z1, c, st) { const slim = st === 'elf' ? .72 : 1, l = (FOLK_LEAN[st] || 0) * r * 2; solidRise(S, ngon(x, y, r * (st === 'dwarf' || st === 'orc' || st === 'dragonkin' ? 1.15 : slim)), z0, ngon(x + l, y, r * slim), z1, FOLK_WALL[st], null); folkTop(S, x + l, y, r * slim, z1, c, st); }
// a stretch of town wall as a row of sharpened logs
function folkStakes(S, a, b, h, ragged) {
  const l = dist(a[0], a[1], b[0], b[1]), n = Math.max(2, Math.round(l / .007)), at = (t, z) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), z], p = [at(0, 0), at(1, 0)];
  for (let i = n; i > 0; i--) { const t = h * (1 + (hash01(41, Math.round(a[0] * 9999) + i, Math.round(a[1] * 9999)) - .5) * (ragged ? .7 : .16)); p.push(at(i / n, t * .8), at((i - .5) / n, t), at((i - 1) / n, t * .8)); }
  const o = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0]; S.base = slab((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l, .004, Math.atan2(b[1] - a[1], b[0] - a[0])); solidFace(S, p, 'wood', o); solidFace(S, p, 'wood', o.map(v => -v));
}
