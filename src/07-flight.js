// ---------- stairs one can really walk: a flight as steep as in a house, in the same spot on both floors it joins ----------
// Until era 14 stairs were one square with a button. Now a flight takes four squares in a row, or two, a landing and two more round a corner, in a room both floors have.
// Its squares belong to no room (G is 0, D.hole is 1): nothing is put there, nobody is born there, and whoever does not know about flights takes them for something in the way.
// D.flights: [{ to: the other floor, dir: up or down, path: the squares from low to high, a: the square in front of the lowest step, b: the one behind the highest, on the floor above }]
// D.stairs keeps an entry with the end that is on this floor, so everything that asks for stairs still finds them
let flightsHere = () => eraOf(world && world.T) > 14;
const FLIGHT_D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
// every way a flight can lie, starting at (x, y). long: how many squares a straight one takes
function flightShapes(x, y, long) {
  const out = []; for (let d = 0; d < 4; d++) { const [a, b] = FLIGHT_D[d], line = Array.from({ length: long }, (_, i) => [x + a * i, y + b * i]); out.push({ path: line, a: [x - a, y - b], b: [x + a * long, y + b * long], d, e: d });
    for (const t of [1, 3]) { const e = (d + t) % 4, [p, q] = FLIGHT_D[e], c = [x + a * 2, y + b * 2]; out.push({ path: [[x, y], [x + a, y + b], c, [c[0] + p, c[1] + q], [c[0] + p * 2, c[1] + q * 2]], a: [x - a, y - b], b: [c[0] + p * 3, c[1] + q * 3], d, e }); } } return out;
}
const flightKey = (x, y) => y * 512 + x;
// A, B: the squares of the room below and of the one above, as sets of keys. busy: what has to stay free. ends: [the squares of each room beside them, below and above] so that no door is lost
function flightFind(A, B, g, { busy, long, far, sideA, sideB, from }) {
  const has = (S, c) => S.has(flightKey(...c)), list = []; for (const k of A) {
    const x = k % 512, y = (k / 512) | 0; if (!B.has(k) || busy.has(k)) continue; for (const f of flightShapes(x, y, long)) {
      if (!has(A, f.a) || !has(B, f.b) || !f.path.every(c => has(A, c) && has(B, c) && !busy.has(flightKey(...c)) && !(far && far(...c))) || has(new Set(f.path.map(c => flightKey(...c))), f.a)) continue;
      let v = g() * 1.6 - (f.path.length > long || f.d !== f.e ? .8 : 0); f.path.forEach((c, i) => { const [p, q] = FLIGHT_D[i < 2 || f.d === f.e ? f.d : f.e]; for (const s of f.d !== f.e && i === 2 ? [] : [1, -1]) { const n = [c[0] - q * s, c[1] + p * s], m = [c[0] - q * 2 * s, c[1] + p * 2 * s]; for (const S of [A, B]) v += !has(S, n) ? .9 : !has(S, m) ? -1.1 : 0; } });
      if (has(A, [f.a[0] - FLIGHT_D[f.d][0], f.a[1] - FLIGHT_D[f.d][1]])) v += .8; if (from) v += Math.min(6, Math.abs(f.a[0] - from[0]) + Math.abs(f.a[1] - from[1])) * .12; list.push([v, f]);
    }
  }
  list.sort((p, q) => q[0] - p[0]); for (const [, f] of list.slice(0, 160)) { const gone = new Set(f.path.map(c => flightKey(...c))); if (flightWhole(A, gone, f.a, sideA) && flightWhole(B, gone, f.b, sideB)) return f; } return null;
}
// is the rest of a room still in one piece, and does it still touch every other room it touched?
function flightWhole(S, gone, at, side) {
  const seen = new Set([flightKey(...at)]), q = [at]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of FLIGHT_D) { const k = flightKey(x + a, y + b); if (S.has(k) && !gone.has(k) && !seen.has(k)) { seen.add(k); q.push([x + a, y + b]); } } }
  return seen.size === S.size - gone.size && side.every(l => l.some(k => !gone.has(k)));
}
// for each room beside room n: the squares of room n that touch it
function flightSides(rooms, n, cellsAt) {
  const own = new Map(); rooms.forEach((o, i) => { for (const c of cellsAt(o)) own.set(flightKey(...c), i); }); const l = new Map(); for (const [x, y] of cellsAt(rooms[n])) for (const [a, b] of FLIGHT_D) { const o = own.get(flightKey(x + a, y + b)); if (o != null && o !== n) (l.get(o) || l.set(o, []).get(o)).push(flightKey(x, y)); } return [...l.values()];
}
// all flights of a building, or null where one does not fit. floors: the rooms of each floor. joins: [[lower, upper]...]
function flightPlan(floors, joins, base, { grand, entry, holes }) {
  const busy = floors.map(() => new Set()), out = [], cellsAt = o => o.cells || cellsOf(o); if (entry) for (const [x, y] of entry) for (let i = 0; i < 3; i++) busy[0].add(flightKey(x, y - i));
  const good = (o, n) => /k/.test(o.marks) ? 9 : (!n || o.marks.includes('c') ? 0 : /^(cell|vault|treasury|strong|locked|sealed|hidden|solitary|holding|forgotten|reliquary|flooded)/i.test(o.name) ? 9 : 2) + (/[bw]/.test(o.marks) ? 1 : 0) + (o.cells.length < 45 ? 4 : 0);
  // in the great buildings the main rooms first, then any other large enough. Never a yard, a cell or a vault
  const pairs = (lo, hi) => { if (!grand) return [[0, 0]]; const l = []; floors[lo].forEach((o, n) => floors[hi].forEach((q, m) => { const v = good(o, n) + good(q, m); if (v < 9) l.push([v, n, m]); })); return l.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).map(q => q.slice(1)); };
  for (const [lo, hi] of joins) {
    const g = makeRng(base + hi * 17 + 401), both = new Set([...busy[lo], ...busy[hi]]); let best = null; const near = grand && (() => { const s = new Set(); for (const i of [lo, hi]) for (const [x, y] of holes[i]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s.add(flightKey(x + a, y + b)); return (x, y) => s.has(flightKey(x, y)); })();
    for (const [n, m] of pairs(lo, hi)) { if (best) break; const set = o => new Set(cellsAt(o).map(c => flightKey(...c))), A = set(floors[lo][n]), B = set(floors[hi][m]); for (const s of out) for (const c of s.path) { if (s.lo === lo && s.n === n || s.hi === lo && s.m === n) A.delete(flightKey(...c)); if (s.lo === hi && s.n === m || s.hi === hi && s.m === m) B.delete(flightKey(...c)); }
      const f = flightFind(A, B, g, { busy: both, long: grand && Math.min(A.size, B.size) > 160 ? 5 : 4, far: near, sideA: flightSides(floors[lo], n, cellsAt), sideB: flightSides(floors[hi], m, cellsAt), from: entry && !lo ? entry[0] : null }); if (f) best = { ...f, lo, hi, n, m }; }
    if (!best) return null; out.push(best); for (const [i, c] of [[lo, best.a], [hi, best.b]]) busy[i].add(flightKey(...c)); for (const i of [lo, hi]) for (const c of best.path) busy[i].add(flightKey(...c));
  } return out;
}
// the squares of the flights leave their room
function flightCut(D, plan, level) {
  D.flights = plan.filter(f => f.lo === level || f.hi === level).map(f => ({ to: f.lo === level ? f.hi : f.lo, dir: f.lo === level ? 'up' : 'down', path: f.path, a: f.a, b: f.b, room: f.lo === level ? f.n : f.m }));
  const at = (x, y) => y * D.w + x, on = new Set(), of = new Map(); D.hole = D.hole || new Uint8Array(D.w * D.h); D.wells = D.wells || []; for (const f of D.flights) { const s = new Set(f.path.map(c => at(...c))); for (const c of f.path) { S(D, ...c, 0); D.own[at(...c)] = -1; D.hole[at(...c)] = 1; on.add(at(...c)); of.set(at(...c), f); } const o = D.rooms[f.room]; o.cells = o.cells.filter(c => !s.has(at(...c))); }
  D.flat = on; const low = D.low; D.low = (x, y, X, Y) => { const a = at(x, y), b = at(X, Y), f = of.get(a) || of.get(b); if (!f) return low ? low(x, y, X, Y) : false; if (X < 0 || Y < 0 || x < 0 || y < 0 || X >= D.w || Y >= D.h || x >= D.w || y >= D.h) return false; const ok = k => of.get(k) === f || D.own[k] === f.room; return ok(a) && ok(b); };
}
// a chest or a rug that came last may stand in a doorway or cut a room in two: it goes to another free square
function flightTidy(D) {
  const at = (x, y) => y * D.w + x, own = (x, y) => D.own[at(x, y)], full = new Map(); for (const i of D.items) if (!i.under && i.t !== 'trap' && i.t !== 'stairs') for (let y = 0; y < (i.h || 1); y++) for (let x = 0; x < (i.w || 1); x++) { const k = at(Math.round(i.x - ((i.w || 1) - 1) / 2) + x, Math.round(i.y - ((i.h || 1) - 1) / 2) + y); full.set(k, (full.get(k) || 0) + 1); }
  const doors = D.doors.flatMap(d => [[d.x, d.y], [d.x + (d.v ? 1 : 0), d.y + (d.v ? 0 : 1)]]).concat((D.flights || []).map(flightEnd)); for (const i of D.items) if (i.t === 'chest') {
    const me = own(i.x, i.y), o = D.rooms[me]; if (!o) continue; full.delete(at(i.x, i.y)); const gates = doors.filter(c => own(...c) === me), free = o.cells.filter(c => !full.has(at(...c))), split = c => { const s = gates.find(g => !full.has(at(...g))) || free[0]; if (!s || gates.some(g => g[0] === c[0] && g[1] === c[1])) return 99; const seen = new Set([at(...s)]), q = [s]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of FLIGHT_D) { const k = at(x + a, y + b); if (own(x + a, y + b) === me && !full.has(k) && !seen.has(k) && !(x + a === c[0] && y + b === c[1])) { seen.add(k); q.push([x + a, y + b]); } } } return free.length - 1 - seen.size; };
    if (split([i.x, i.y]) > 0) { const l = free.filter(c => !(o.mark && o.mark[0] === c[0] && o.mark[1] === c[1])).map(c => [split(c), dist(c[0], c[1], i.x, i.y), c]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]; if (l) [i.x, i.y] = l[2]; } full.set(at(i.x, i.y), 1); if (o.free) o.free = o.free.filter(c => c[0] !== i.x || c[1] !== i.y);
  }
}
// what lies on the squares of the stairs, even a corner of it, is not put there
const flightBare = D => D.items.filter(i => { const x0 = i.x + .5 - (i.w || 1) / 2, y0 = i.y + .5 - (i.h || 1) / 2; for (let y = Math.floor(y0 + .01); y < y0 + (i.h || 1) - .01; y++) for (let x = Math.floor(x0 + .01); x < x0 + (i.w || 1) - .01; x++) if (D.flat.has(y * D.w + x)) return false; return true; });
const flightEnd = f => f.dir === 'up' ? f.a : f.b;
// on the map: the steps, and an arrow that points up
function flightDraw(g, D, P) {
  for (const f of D.flights || []) {
    g.save(); g.fillStyle = INK.street || INK.paper; for (const [x, y] of f.path) g.fillRect(x * P, y * P, P, P); if (INK.ground) { g.globalAlpha = .55; g.fillStyle = stuff('wood'); for (const [x, y] of f.path) g.fillRect(x * P, y * P, P, P); g.globalAlpha = 1; } g.strokeStyle = INK.ink; g.lineCap = 'butt'; g.lineWidth = 1.5; const all = [f.a, ...f.path, f.b], turn = f.path.length === 5 && f.path[0][0] !== f.path[4][0] && f.path[0][1] !== f.path[4][1];
    f.path.forEach(([x, y], i) => { if (turn && i === 2) { g.strokeRect(x * P, y * P, P, P); return; } const n = all[i + 2], p = all[i], dx = Math.sign(n[0] - x || x - p[0]), dy = Math.sign(n[1] - y || y - p[1]); g.beginPath(); for (let k = 0; k <= 4; k++) { const u = k / 4; if (dx) { g.moveTo((x + u) * P, y * P); g.lineTo((x + u) * P, (y + 1) * P); } else { g.moveTo(x * P, (y + u) * P); g.lineTo((x + 1) * P, (y + u) * P); } } g.stroke(); });
    const l = f.path.map(c => [(c[0] + .5) * P, (c[1] + .5) * P]), e = l[l.length - 1], q = l[l.length - 2], t = Atan2(e[1] - q[1], e[0] - q[0]); g.lineWidth = 3; g.beginPath(); l.forEach((c, i) => g[i ? 'lineTo' : 'moveTo'](...c)); g.stroke(); g.fillStyle = INK.ink; g.beginPath(); g.moveTo(e[0] + Cos(t) * P * .34, e[1] + Sin(t) * P * .34); for (const s of [2.5, -2.5]) g.lineTo(e[0] + Cos(t + s) * P * .26, e[1] + Sin(t + s) * P * .26); g.closePath(); g.fill(); g.restore();
  }
  // houseWalls takes the squares of the stairs for the open: the outer wall beside them, and its windows
  const at = (x, y) => x < 0 || y < 0 || x >= D.w || y >= D.h ? -1 : y * D.w + x, flat = D.flat; if (!flat || !flat.size) return;
  g.save(); g.lineCap = 'square'; g.strokeStyle = INK.ink; g.lineWidth = 10; g.beginPath();
  for (const k of flat) { const x = k % D.w, y = Math.floor(k / D.w); for (const [a, b, l] of [[1, 0, [1, 0, 1, 1]], [-1, 0, [0, 0, 0, 1]], [0, 1, [0, 1, 1, 1]], [0, -1, [0, 0, 1, 0]]]) { const o = at(x + a, y + b); if (D.low(x, y, x + a, y + b) || o >= 0 && D.own[o] >= 0) continue; g.moveTo((x + l[0]) * P, (y + l[1]) * P); g.lineTo((x + l[2]) * P, (y + l[3]) * P); } }
  g.stroke(); g.lineCap = 'butt'; g.lineWidth = 4; g.strokeStyle = INK.ground ? INK.shallow || INK.sea : INK.paper; g.beginPath();
  for (const [x, y, v, s] of D.ruined ? [] : D.windows || []) { const X = x + (v ? s : 0), Y = y + (v ? 0 : s); if (!flat.has(at(X, Y)) && !flat.has(at(X - (v ? 1 : 0), Y - (v ? 0 : 1)))) continue; g.moveTo((X + (v ? 0 : .16)) * P, (Y + (v ? .16 : 0)) * P); g.lineTo((X + (v ? 0 : .84)) * P, (Y + (v ? .84 : 0)) * P); }
  g.stroke(); g.restore();
}
houseWalls = (before => function (g, D, P) { before(g, D, P); flightDraw(g, D, P); })(houseWalls);
