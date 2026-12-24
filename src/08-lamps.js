// ---------- lamplight in the windows of a town at night, on the flat and the tilted map ----------
// Drawn over the dark, so it has to know by itself which windows are in sight. Most glow in the evening, few after midnight, some again before dawn. Taverns stay up
const LAMP_FROM = 900, lampBook = new WeakMap(), LATE_OPEN = /tavern|inn|pub|alehouse|taproom|gaming|bathhouse/i;
// how brightly a window is lit at this hour, from 0 to 1. a belongs to the house, w to the window
function lampAt(h, a, w, late) {
  const t = h < 12 ? h + 24 : h, on = 17.7 + w * 1.4, bed = 21.3 + a * 3.1 + (w - .5) * .5, owl = late || a * 7.3 % 1 > .93, wake = 28.5 + (a * 3.7 % 1) * 2, soft = (x, y) => clamp((x - y) * 5, 0, 1);
  return Math.max(Math.min(soft(t, on), owl ? w < (late ? .85 : .4) ? 1 : soft(bed, t) : soft(bed, t)), (a * 5.1 % 1) < .5 && w < .6 ? soft(t, wake) : 0) * soft(30.9, t);
}
// Every window is one of 36: eight kinds of house (the last stays up all night) and the taverns, with four kinds of window each. The streets in 3D use the same ones
const LAMP_HOUSE = [.071, .214, .357, .5, .643, .786, .929, .41], lateOpen = b => b.shop ? LATE_OPEN.test(`${b.shop.type || ''} ${b.shop.name || ''}`) : false;
const lampHouse = (x, y) => { const a = hash01(31, Math.round(x * 9999), Math.round(y * 9999)); return a > .93 ? 7 : Math.floor(a / .93 * 7); };
// which kind a window is: by its place along the wall and its height, so that it is the same from near, from far and on the maps
function lampWindow(f) { let x = 0, y = 0, z = 0; for (const p of f.p) { x += p[0]; y += p[1]; z += p[2]; } const n = f.p.length, [u, v] = f.n; return Math.floor(hash01(77, Math.round((y * u - x * v) / n * 4000), Math.round(z / n * 4000)) * 4); }
// the houses of a town in squares, so that one finds what stands near
function lampTown(C, poi, theme) {
  const key = (poi.folk || '') + '|' + theme; let B = lampBook.get(C); if (B && B.key === key) return B; const Z = .03, cells = new Map(), st = folkStyle(poi.folk), l = [...C.buildings, ...C.marks.filter(k => k.p), ...C.temple ? [C.temple] : []].map(b => { const mark = b.t === undefined, x = b.p.map(p => p[0]), y = b.p.map(p => p[1]); return { b, x0: Math.min(...x), y0: Math.min(...y), x1: Math.max(...x), y1: Math.max(...y), top: mark ? MARK_H[b.kind] || (b === C.temple ? MARK_H.temple : .026) : houseTall(b, st) + roofUp(b) * .55, a: LAMP_HOUSE[lampHouse(b.m[0], b.m[1])], late: lateOpen(b), panes: null, seen: '' }; });
  for (const o of l) for (let i = Math.floor(o.x0 / Z); i <= Math.floor(o.x1 / Z); i++) for (let j = Math.floor(o.y0 / Z); j <= Math.floor(o.y1 / Z); j++) { const k = i + ',' + j; cells.has(k) ? cells.get(k).push(o) : cells.set(k, [o]); }
  lampBook.set(C, B = { key, l, high: Math.max(.01, ...l.map(o => o.top)), near: (x, y) => cells.get(Math.floor(x / Z) + ',' + Math.floor(y / Z)) }); return B;
}
// is this spot on a wall in sight? dx, dy: how far the way to the eye goes over the ground for each mile up
function lampSeen(B, own, p, n, dx, dy) {
  const d = Hypot(dx, dy), dz = .0014 / Math.max(.3, d); for (let k = 1, z = p[2] + dz; z < B.high; z = p[2] + dz * ++k) { const x = p[0] + n[0] * .0004 + dx * dz * k, y = p[1] + n[1] * .0004 + dy * dz * k; for (const o of B.near(x, y) || []) if (o.top > z && x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1 && (o !== own || k > 2) && inPoly(o.b.p, x, y)) return false; } return true;
}
// on the tilted map, places close to the viewer or behind them have no spot on the screen
const behindView = (v, x, y) => v.tilt > .01 && v.tiltFocal() * .75 < v.spin((x - v.x) * v.s, (y - v.y) * v.s)[1] * Math.sin(v.tilt * Math.PI / 180);
// how much smaller things look over there on the tilted map
const farOff = (v, x, y) => { const F = v.tiltFocal(); return F / Math.max(F * .14, F - v.spin((x - v.x) * v.s, (y - v.y) * v.s)[1] * Math.sin(v.tilt * Math.PI / 180)); };
// a window on the slope its house stands on
function paneUp(C, S, p) { const up = hillLift(C, S), b = up ? hillAt(C, S.x, S.y) : 0; return up ? p.map(q => [q[0], q[1], q[2] + up(q[0], q[1], q[2]) - b]) : p; }
function drawLamps(v, g, n, h) {
  const s = v.s; if (s < LAMP_FROM || n < .03) return; const t0 = performance.now(), tilt = v.tilt > .01 ? v.tilt * Math.PI / 180 : 0, theme = v.world.doc.params.theme, steep = tilt ? Math.sin(tilt) / Math.max(.2, Math.cos(tilt)) : SOLID_LEAN, [dx, dy] = tilt ? v.spin(0, steep, true) : [0, steep], way = [dx, dy].map(k => Math.round(k * 9)).join(), px = .0022 * s, rows = [0, 1, 2].map(() => ({ n: 0, p: new Path2D(), bars: px > 6 ? new Path2D() : null })), much = Math.min(1, n * 1.7), E = .01; let more = false;
  for (const t of v.world.doc.pois) {
    if (!TOWN_KINDS[t.kind] || t.ruined || gone(t) || t.secret && v.viewer || veiled(t) || !v.show.towns || dist(t.x, t.y, v.x, v.y) * s > Math.max(v.w, v.h) * (tilt ? 1.4 : .75) + TOWN_KINDS[t.kind].r * s * 1.5) continue; const C = cityIf(v, v.world, t); if (!C) { more = true; continue; }
    const B = lampTown(C, t, theme), T = v.world.T, ground = tilt ? v.elevScale() : 1; if (B.T !== T) { B.T = T; for (const o of B.l) o.up = null; }
    for (const o of B.l) {
      const X = o.x0, Y = o.y0; if (tilt && behindView(v, t.x + X, t.y + Y)) continue; if (tilt && o.up == null) o.up = elevAt(T, t.x + o.b.m[0], t.y + o.b.m[1]); const hill = tilt ? v.hillPx(t.x + o.b.m[0], t.y + o.b.m[1]) : 0;
      const m = tilt ? v.toScreen(t.x + X, t.y + Y, o.up, hill) : v.toScreen(t.x + X, t.y + Y), wide = Math.max(o.x1 - X, o.y1 - Y) * s * 1.6 + 30; if (m[0] < -wide || m[1] < -wide || m[0] > v.w + wide || m[1] > v.h + wide) continue; if ((!o.panes || o.seen !== way) && performance.now() - t0 > 5) { more = true; continue; }
      if (!o.panes) { const S = trimSolid(C, o.b, t, theme, 2); o.panes = S ? S.faces.filter(f => f.c === 'pane').map(f => ({ p: f.p, q: paneUp(C, S, f.p), n: f.n, w: (lampWindow(f) + .5) / 4, m: [0, 1, 2].map(k => f.p.reduce((q, p) => q + p[k], 0) / f.p.length) })) : []; o.seen = ''; }
      if (o.seen !== way) { o.seen = way; o.vis = o.panes.filter(f => f.n[0] * dx + f.n[1] * dy > .12 && lampSeen(B, o, f.m, f.n, dx, dy)); }
      if (!o.vis.length) continue; const [ox, oy] = m; let ax = s, ay = 0, bx = 0, by = s, cx = 0, cy = -SOLID_LEAN * s;
      if (tilt) { const a = v.toScreen(t.x + X + E, t.y + Y, o.up, hill), b = v.toScreen(t.x + X, t.y + Y + E, o.up, hill), c = v.toScreen(t.x + X, t.y + Y, o.up, hill + E * s); ax = (a[0] - ox) / E; ay = (a[1] - oy) / E; bx = (b[0] - ox) / E; by = (b[1] - oy) / E; cx = (c[0] - ox) / E; cy = (c[1] - oy) / E; }
      for (const f of o.vis) {
        const k = lampAt(h, o.a, f.w, o.late) * much; if (k <= .05) continue; const R = rows[Math.min(2, Math.floor(k * 3))], P = tilt ? f.q : f.p, x = p => ox + (p[0] - X) * ax + (p[1] - Y) * bx + p[2] * cx, y = p => oy + (p[0] - X) * ay + (p[1] - Y) * by + p[2] * cy; R.n++; for (let i = 0; i < P.length; i++) i ? R.p.lineTo(x(P[i]), y(P[i])) : R.p.moveTo(x(P[i]), y(P[i])); R.p.closePath();
        if (R.bars && P.length === 4) { const l = P.map(p => [x(p), y(p)]); for (const [a, b, c, d] of [[0, 1, 2, 3], [0, 3, 1, 2]]) { R.bars.moveTo((l[a][0] + l[b][0]) / 2, (l[a][1] + l[b][1]) / 2); R.bars.lineTo((l[c][0] + l[d][0]) / 2, (l[c][1] + l[d][1]) / 2); } }
      }
    }
  }
  g.save(); g.lineJoin = 'round'; rows.forEach((R, i) => { if (!R.n) return; const a = [.3, .62, 1][i]; g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(255,150,50,${(px > 3 ? .16 : .26) * a})`; g.lineWidth = clamp(px * 1.1, 2, 26); g.stroke(R.p); if (px > 3) { g.lineWidth *= .5; g.stroke(R.p); } g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(255,205,110,${.95 * a})`; g.fill(R.p); if (R.bars) { g.strokeStyle = 'rgba(92,52,24,.8)'; g.lineWidth = px * .11; g.stroke(R.bars); } }); g.restore(); if (more) v.dirty = true;
}
