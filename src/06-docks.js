// ---------- docks that meet the shore ----------
// Every dock comes down to the beach on a ramp. Where that starts and where it reaches the planks follows from the town, so nothing is stored.
// From era 14 on the docks themselves are looked at once more when everything else stands: square to the shore, and clear of houses, walls and one another
const DOCK_Z = .0042, DOCK_W = .0062;            // how high the planks lie, and half the width of a dock
// is something built here that a dock or its ramp would run into?
function dockHits(C, x, y, m = 0) {
  for (const b of C.buildings) if (Math.abs(b.m[0] - x) < .06 && Math.abs(b.m[1] - y) < .06 && inPoly(b.p, x, y)) return true;
  for (const p of [...C.marks.map(k => k.p), C.temple && C.temple.p, C.castle && C.castle.wall]) if (p && inPoly(p, x, y)) return true;
  return C.wall.some(w => segDist(x, y, w[0], w[1], w[2], w[3]) < .006 + m) || (C.towers || []).some(t => dist(x, y, t[0], t[1]) < .013 + m);
}
// where the ramp of a dock begins and where it ends, counted in miles from the dock's first plank. null: there is no dry ground to start from
function dockRamp(C, p) {
  if (p.w) return null; if (p.ramp !== undefined) return p.ramp; const L = dist(p.x, p.y, p.x2, p.y2), u = [(p.x2 - p.x) / L, (p.y2 - p.y) / L], at = (a, c) => [p.x + u[0] * a - u[1] * c, p.y + u[1] * a + u[0] * c], row = [-DOCK_W, 0, DOCK_W];
  const dry = a => row.every(c => C.dry(...at(a, c))), free = (a, b) => { for (let k = a; k <= b + 1e-9; k += .001) if (row.some(c => dockHits(C, ...at(k, c)))) return false; return true; };
  let shore = .022; while (shore > -.03 && !(dry(shore) && dry(shore - .003))) shore -= .001; if (shore <= -.03) return p.ramp = null;
  // as gentle as there is room for. Where a house stands too close, the ramp is short and reaches out over the water's edge
  const top = shore - .0015; for (const [out, long] of [[0, .014], [0, .012], [0, .01], [.002, .01], [0, .008], [.003, .008], [.0055, .008], [.0045, .0065], [.007, .0072]]) { const b = top + out, a = b - long; if (a < shore - .0005 && free(a, b) && dry(a)) return p.ramp = [a, b]; }
  return p.ramp = [top - .008, top];
}
// the same in the plan of the town: [foot, first plank]
function dockLand(C, p) { const r = dockRamp(C, p), L = dist(p.x, p.y, p.x2, p.y2) || 1, f = a => [p.x + (p.x2 - p.x) / L * a, p.y + (p.y2 - p.y) / L * a]; return r ? [f(r[0]), f(r[1])] : [[p.x, p.y], [p.x, p.y]]; }
// how high the planks or the ramp are here, or null
function dockHigh(C, x, y) {
  for (const p of C.piers) {
    if (Math.abs(x - p.x) > .14 || Math.abs(y - p.y) > .14) continue; const L = dist(p.x, p.y, p.x2, p.y2) || 1, dx = x - p.x, dy = y - p.y, a = (dx * (p.x2 - p.x) + dy * (p.y2 - p.y)) / L, c = (dy * (p.x2 - p.x) - dx * (p.y2 - p.y)) / L;
    if (Math.abs(c) > .0075 || a > L + .0075) continue; const r = dockRamp(C, p) || [0, 0]; if (a < r[0]) continue; return a >= r[1] ? DOCK_Z : DOCK_Z * (a - r[0]) / (r[1] - r[0]);
  } return null;
}
// ----- era 14: each dock is moved a little along the shore, turned or shortened, until it stands well. One that fits nowhere goes, as long as others are left -----
function squareDocks(C, wet, river) {
  const old = C.piers; if (!old.length) return; const Y = C.port, Q = C.yard, done = [], box = (o, x, y, back, out, w) => { if (!o) return false; const dx = x - o.x, dy = y - o.y, a = dx * o.u[0] + dy * o.u[1]; return a > -back && a < out && Math.abs(dy * o.u[0] - dx * o.u[1]) < w; };
  const edge = (x, y, u) => { let was = false; for (let a = -.05; a < .05; a += .0008) { const w = wet(x + u[0] * a, y + u[1] * a); if (w && was) return a; was = !w; } return null; };
  const stand = (p, shift, len) => {
    const L = dist(p.x, p.y, p.x2, p.y2); let u = [(p.x2 - p.x) / L, (p.y2 - p.y) / L], x = p.x - u[1] * shift, y = p.y + u[0] * shift;
    for (let k = 0; k < 3; k++) {              // to the water's edge, then turn to face straight out from it
      const e = edge(x, y, u); if (e == null) return null; x += u[0] * e; y += u[1] * e; if (k === 2) break; const l = edge(x + u[1] * .02, y - u[0] * .02, u), r = edge(x - u[1] * .02, y + u[0] * .02, u); if (l == null || r == null) return null;
      const tx = -u[1] * .04 + u[0] * (r - l), ty = u[0] * .04 + u[1] * (r - l), t = Hypot(tx, ty); u = [ty / t, -tx / t];
    }
    { const l = edge(x + u[1] * .02, y - u[0] * .02, u), r = edge(x - u[1] * .02, y + u[0] * .02, u); if (l == null || r == null || Math.abs(r - l) > .009) return null; }
    const at = (a, c) => [x + u[0] * a - u[1] * c, y + u[1] * a + u[0] * c], q = { x: x - u[0] * .012, y: y - u[1] * .012, x2: x + u[0] * len, y2: y + u[1] * len, ship: p.ship };
    for (let a = -.017; a <= len; a += .002) for (const c of [-.0075, 0, .0075]) { const v = at(a, c); if (dockHits(C, ...v, .003) || box(Y, ...v, .11, .2, Y && Y.w + .02) || box(Q, ...v, .07, .07, .045)) return null; if (a < -.004 && (wet(...v) || river(...v) < .03)) return null; }
    for (let a = .012; a <= len + .03; a += .01) for (const c of [-.026, 0, .026]) if (a > .025 || !c) { const v = at(a, c); if (!wet(...v) || river(...v) < .03) return null; }
    if (C.bridges.some(b => segDist(q.x2, q.y2, b[0], b[1], b[2], b[3]) < .05 || segDist(q.x, q.y, b[0], b[1], b[2], b[3]) < .03)) return null;
    if (done.some(o => dist(o.x, o.y, q.x, q.y) < .062 || dist(o.x2, o.y2, q.x2, q.y2) < .062 || segDist(q.x2, q.y2, o.x, o.y, o.x2, o.y2) < .055 || segDist(o.x2, o.y2, q.x, q.y, q.x2, q.y2) < .055)) return null; return q;
  };
  const lost = []; for (const p of old) { const len = Math.max(.045, dist(p.x, p.y, p.x2, p.y2) - .012); let q = null; for (const l of [len, .055, .042]) { if (l > len) continue; for (let k = 0; k < 13 && !q; k++) q = stand(p, (k + 1 >> 1) * (k % 2 ? .008 : -.008), l); if (q) break; } if (q) done.push(q); else lost.push(p); }
  if (!done.length) done.push(...lost.slice(0, 1)); C.piers = done;
}
