// ---------- things in dungeons that make sense: furniture along the walls, stores in heaps, and bars only where they lock somebody in ----------
// The old rules (furnish and stageEvents in 07-dungeon.js) threw things anywhere into a room. Here they are taken out again, and every room gets what its name promises.
// Only in worlds of era 12 and later. It has dice of its own and comes after everything else, so rooms, foes, treasure, traps and lights are those of era 11
let tidyHere = () => eraOf(world && world.T) > 11;
const TIDY_OUT = /^(table|barrel|crate|bars|rubble|tomb|urn|statue|tree|altar|throne|pool|shelf|bed|spike|shroom|bones|cart|nest|rack|barricade|plinth|tracks|chalk|vines|banner|pillar|dais)$/;
// what can be stepped on, or hangs on the wall. Everything else is in the way, for somebody on a phone at least
const TIDY_FLAT = /^(bones|bedroll|chain|trophy|tracks|chalk|vines|banner|web|circle|dais|trap|stairs|cellgate)$/;
// up, right, down, left: which wall something has its back to, as in `rot`
const TIDY_WAY = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// what a room by this name has. The first that fits counts. c: the tools of tidyRoom, below
const TIDY_ROOMS = [
  [/cell block/i, c => { c.prison(3) || c.some('chain', 3); c.wall('rack'); }],
  [/guardian hall/i, c => { c.row('statue', 4, 3); c.row('tomb', 2, 3); }],
  [/guard|gatehouse/i, c => { if (c.kind === 'dungeon') c.prison(1); c.row('rack', 2, 2); c.table('rtable'); c.kind === 'ruin' ? c.heap('rubble', 3) : c.row('bed', 2, 3); c.stash(['barrel', 'crate'], 2); }],
  [/torture/i, c => { c.prison(1); c.some('chain', 2); c.wall('workbench'); c.wall('cage', 1); c.wall('bones', 1); }],
  [/armoury/i, c => { c.row('rack', 4, 2); c.wall('workbench'); c.wall('dummy', 1); c.stash(['crate'], 2); }],
  [/powder/i, c => { c.stash(['barrel'], 5); c.stash(['barrel', 'crate'], 3); }],
  [/store|cellar|larder/i, c => { if (c.kind === 'lair') { c.heap('bones', 4); c.heap('bones', 2); return; } c.stash(['crate', 'crate', 'barrel', 'sack'], 5); c.stash(['barrel', 'barrel', 'sack'], 4); c.row('shelf', 2, 1); }],
  [/barracks|servants/i, c => { c.row('bed', 4, 2); c.table('rtable'); c.wall(/barracks/i.test(c.o.name) ? 'rack' : 'wardrobe'); c.stash(['crate', 'sack'], 2); }],
  [/faithful/i, c => { c.row('bed', 3, 3); c.wall('lectern'); c.wall('bench'); }],
  [/great hall|mess$/i, c => { c.table('longtable'); if (c.o.cells.length > 80) c.table('longtable'); if (!c.cave) { c.some('banner', 2); c.wall('bench'); } c.stash(['barrel', 'sack', 'barrel'], 3); }],
  [/kitchen/i, c => { c.wall('oven'); c.table('longtable') || c.table('table'); c.row('shelf', 2, 1); c.stash(['barrel', 'sack', 'sack'], 3); }],
  [/office|foreman/i, c => { c.desk(); c.wall('cabinet'); c.wall('shelf'); c.stash(['crate'], 1); }],
  [/flooded|underground pool|deep pool/i, c => { c.heap('rubble', 2); c.cave ? c.heap('spike', 2) : c.stash(['barrel', 'crate'], 2); }],
  [/collapsed|blocked stair/i, c => { c.heap('rubble', 6); c.heap('rubble', 4); if (c.kind === 'mine') c.wall('cart'); else c.stash(['crate', 'barrel'], 2); }],
  [/trophy room/i, c => { c.some('trophy', 3); c.wall('statue'); c.wall('rack'); c.wall('bench'); }],
  [/ossuary|bone pit|bone heap|trophy ledge/i, c => { c.heap('bones', 5); c.heap('bones', 4); if (c.kind === 'crypt') { c.heap('bones', 3); c.row('urn', 2, 2); } }],
  [/urns/i, c => { c.row('urn', 5, 2); c.row('urn', 4, 2); c.wall('bench'); }],
  [/embalming/i, c => { c.row('workbench', 2, 2); c.row('shelf', 2, 1); c.stash(['urn', 'urn', 'urn'], 3); }],
  [/robbed tomb/i, c => { c.row('tomb', 2, 3); c.heap('rubble', 3); c.wall('bones', 1); }],
  [/family vault|sarcophagus/i, c => { c.row('tomb', 4, 3); c.row('tomb', 3, 3); c.row('urn', 2, 2); }],
  [/chapel|mourners|choir|narthex/i, c => { c.chapel(); if (c.kind === 'ruin') c.heap('rubble', 4); }],
  [/antechamber/i, c => { c.row('statue', 2, 4); c.wall('bench'); c.row('urn', 2, 2); }],
  [/roofless|burnt|claw-marked|gnawed/i, c => { c.heap('rubble', 5); c.heap('rubble', 3); if (c.kind === 'ruin' && /roofless/i.test(c.o.name)) c.open('tree'); if (c.kind === 'lair') c.wall('bones', 1); }],
  [/overgrown/i, c => { c.open('tree'); c.open('tree'); c.some('vines', 3); c.heap('rubble', 3); c.wall('bench'); }],
  [/library/i, c => { c.row('bookcase', 4, 1); c.row('bookcase', 3, 1); c.desk(); if (c.kind === 'ruin') c.heap('rubble', 3); }],
  [/solar|bedchamber/i, c => { c.row('bed', 1, 3); c.wall('wardrobe'); c.desk(); if (c.kind === 'ruin') c.heap('rubble', 2); else c.wall('bench'); }],
  [/well room/i, c => { c.open('pool'); c.stash(['barrel', 'barrel'], 2); c.heap('rubble', 3); }],
  [/scavenger|old camp|muddy den/i, c => { c.some('bedroll', 2, 1); c.wall('bones', 1); if (c.kind !== 'cave' && c.kind !== 'lair') c.stash(['sack', 'crate', 'sack'], 3); }],
  [/pillars/i, c => { c.pillars(); c.row('statue', 2, 4); }],
  [/visions/i, c => { c.row('statue', 3, 3); c.wall('bench'); }],
  [/sacristy/i, c => { c.row('wardrobe', 2, 1); c.wall('shelf'); c.wall('desk'); }],
  [/scriptorium/i, c => { c.row('desk', 3, 2); c.row('bookcase', 3, 1); c.wall('lectern'); }],
  [/idol|shrine|offering/i, c => { c.wall('altar', -1); c.row('statue', 2, 3); c.row('urn', 3, 2); }],
  [/ritual|summoning/i, c => { c.wall('lectern'); c.wall('bookcase'); }],
  [/workshop/i, c => { c.row('workbench', 2, 2); c.row('shelf', 2, 1); c.wall('anvil'); c.stash(['crate', 'crate'], 2); }],
  [/observatory/i, c => { c.open('telescope'); c.desk(); c.wall('globe'); c.row('bookcase', 2, 1); }],
  [/menagerie/i, c => { c.row('cage', 4, 2); c.stash(['sack', 'sack', 'barrel'], 3); }],
  [/treasury/i, c => { c.row('shelf', 2, 1); c.stash(['strongbox', 'crate'], 2); c.wall('statue'); }],
  [/laboratory/i, c => { c.row('workbench', 2, 2); c.wall('still'); c.row('shelf', 2, 1); c.wall('cauldron', 1); }],
  [/fungus/i, c => { c.heap('shroom', 5); c.heap('shroom', 4); c.heap('shroom', 3); }],
  [/bat roost/i, c => { c.heap('spike', 3); c.wall('bones', 1); }],
  [/egg|^nest$/i, c => { c.heap('nest', 3); c.heap('nest', 2); c.wall('bones', 1); }],
  [/sleeping|moulting/i, c => { c.heap('nest', 1); c.wall('bones', 1); c.heap('spike', 2); }],
  [/lift head/i, c => { c.wall('cart'); c.wall('coil', 1); c.stash(['crate', 'crate', 'barrel'], 3); }],
  [/ore face|seam/i, c => { c.heap('ore', 4); c.wall('cart'); c.heap('ore', 2); }],
  [/cart junction/i, c => { c.wall('cart'); c.wall('cart'); c.heap('ore', 2); }],
  [/gallery$/i, c => { if (c.kind === 'mine') { c.stash(['crate', 'barrel'], 2); c.heap('rubble', 2); } else c.row('statue', 4, 3); }],
  [/quiet corner/i, c => { c.cave ? c.heap('spike', 2) : c.wall('bench', 1); }],
  // no room with a trade: a little of what the place is made of
  [/./, c => ({
    dungeon: () => { c.stash(['crate', 'barrel', 'crate'], c.r.int(2, 3)); c.wall('bench'); }, crypt: () => { c.row('urn', 3, 2); c.row('statue', 2, 3); }, ruin: () => { c.heap('rubble', 4); c.stash(['barrel', 'crate'], 2); }, temple: () => { c.row('statue', 2, 4); c.wall('bench'); },
    tower: () => { c.wall('bench'); c.stash(['crate', 'barrel'], 2); }, mine: () => { c.stash(['crate', 'barrel', 'crate'], 3); c.heap('rubble', 2); }, lair: () => { c.heap('bones', 2); c.heap('spike', 2); }
  }[c.kind] || (() => { c.heap('spike', 3); c.heap(c.r.chance(.5) ? 'spike' : 'rubble', 2); }))()]
];

function tidyUp(D, poi, kind) {
  if (D.field || D.house) return; D.tidy = 1; const r = makeRng(hashStr(`tidy:${poi.seed}:${poi.reroll || 0}:${D.level}`)), at = (x, y) => y * D.w + x, own = new Int16Array(D.w * D.h).fill(-1), M = D.tidyShut = new Set();
  D.rooms.forEach((o, k) => { for (const c of o.cells) own[at(...c)] = k; }); const kOf = i => own[at(Math.round(i.x), Math.round(i.y))];
  // the seat, altar or tomb of the last chamber stays, and rows of pillars that really are rows
  const head = new Set(D.items.filter(i => { const o = D.rooms[kOf(i)]; return o && o.boss && o.w && (/^(throne|altar|tomb)$/.test(i.t) && i.x === Math.floor(o.cx) && i.y === Math.floor(o.y + 1) || i.t === 'dais'); })), rows = new Map();
  for (const i of D.items) if (i.t === 'pillar') { const k = kOf(i), o = D.rooms[k]; if (o && o.w && (i.x - o.x - 1) % (D.roomy ? 3 : 2) === 0 && (i.y === o.y + 1 || i.y === o.y + o.h - 2)) rows.set(k, [...(rows.get(k) || []), i]); }
  const pillars = new Set([...rows.values()].filter(l => l.length > 3).flat()), lit = new Map();
  D.items = D.items.filter(i => { if (i.t === 'brazier') { const k = kOf(i), n = (lit.get(k) || 0) + 1; lit.set(k, n); return n < 3; } return !TIDY_OUT.test(i.t) || head.has(i) || pillars.has(i); });
  const used = new Set(), solid = new Set(), clear = new Set(), near = [[1, 0], [-1, 0], [0, 1], [0, -1]], floor = (x, y) => G(D, x, y) > 0, take = i => { for (const [x, y] of tidyCells(i)) { used.add(at(x, y)); if (!TIDY_FLAT.test(i.t)) solid.add(at(x, y)); } };
  // squares that stay free: by doors and stairs, where rooms open into each other, on traps, in front of chests, and where the storyteller's mark is
  for (const d of D.doors) for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) if (Math.abs(a) + Math.abs(b) < 3) clear.add(at(d.x + a, d.y + b));
  for (const s of D.stairs) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) clear.add(at(s.x + a, s.y + b));
  for (const i of D.items) { if (i.t === 'trap') clear.add(at(i.x, i.y)); if (i.t === 'chest') for (const [a, b] of near) if (!floor(i.x - a, i.y - b)) clear.add(at(i.x + a, i.y + b)); }
  D.rooms.forEach((o, k) => { for (const [x, y] of o.cells) if (near.some(([a, b]) => floor(x + a, y + b) && own[at(x + a, y + b)] !== k)) clear.add(at(x, y)); for (const m of [o.mark, ...(o.marks || [])]) if (m) clear.add(at(...m)); });
  D.items.forEach(take); const drop = i => { D.items.splice(D.items.indexOf(i), 1); used.delete(at(i.x, i.y)); solid.delete(at(i.x, i.y)); };
  // what already stood there may close something off: a pillar in a corner, or mushrooms all around a chest
  for (const i of D.items.filter(i => i.t === 'chest')) if (near.every(([a, b]) => !floor(i.x + a, i.y + b) || solid.has(at(i.x + a, i.y + b)))) { const q = D.items.find(q => /^(glowshroom|crystal|brazier|torch|candles)$/.test(q.t) && Math.abs(q.x - i.x) + Math.abs(q.y - i.y) === 1); if (q) drop(q); }
  for (const i of D.items.filter(i => i.t === 'pillar')) if (!tidyRound(D, solid, [[i.x, i.y]])) drop(i);
  D.rooms.forEach((o, k) => tidyRoom(D, { o, k, r, kind, at, own, used, solid, clear, floor, take, shut: M, cave: !!D.cave }));
  // last of all, walk through it. Whatever small thing still keeps somebody from a corner of it goes
  const start = D.stairs.find(q => q.dir === 'in') || D.stairs[0]; for (let n = 0; start && n < 9; n++) {
    const seen = new Uint8Array(D.w * D.h), q = [at(start.x, start.y)]; seen[q[0]] = 1; while (q.length) { const i = q.pop(); for (const j of [i + 1, i - 1, i + D.w, i - D.w]) if (D.cell[j] > 0 && !seen[j] && !solid.has(j)) { seen[j] = 1; q.push(j); } }
    const i = D.items.find(i => /^(glowshroom|crystal|brazier|torch|candles|spike|rubble|shroom|ore|nest|urn|crate|barrel|sack|bench)$/.test(i.t) && near.some(([a, b]) => seen[at(i.x + a, i.y + b)]) && near.some(([a, b]) => { const j = at(i.x + a, i.y + b); return D.cell[j] > 0 && !seen[j] && !solid.has(j) || D.items.some(q => q.t === 'chest' && at(q.x, q.y) === j && !near.some(([e, f]) => seen[j + e + f * D.w])); })); if (!i) break; drop(i);
  }
}
// can everybody still walk around these squares? The free ones next to them have to hang together right there
function tidyRound(D, solid, l) {
  const id = (x, y) => y * D.w + x, P = new Set(l.map(q => id(...q))), N = new Set(), A = []; for (const [x, y] of l) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const i = id(x + a, y + b); if (P.has(i) || !(G(D, x + a, y + b) > 0) || solid.has(i)) continue; N.add(i); if (!a || !b) A.push(i); }
  if (!A.length) return false; const seen = new Set([A[0]]), q = [A[0]]; while (q.length) { const i = q.pop(); for (const j of [i + 1, i - 1, i + D.w, i - D.w]) if (N.has(j) && !seen.has(j)) { seen.add(j); q.push(j); } } return A.every(i => seen.has(i));
}
// the squares a thing covers. Its x and y are the middle of them
const tidyCells = i => { const w = i.w || 1, h = i.h || 1, x = Math.round(i.x - (w - 1) / 2), y = Math.round(i.y - (h - 1) / 2), l = []; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) l.push([x + a, y + b]); return l; };

function tidyRoom(D, c) {
  const { o, k, r, at, own, used, solid, clear, floor, take } = c, mid = (x, y) => dist(x + .5, y + .5, o.cx, o.cy), far = (x, y) => D.doors.length ? Math.min(6, ...D.doors.map(d => dist(x, y, d.x, d.y))) : 4; let left = clamp(Math.round(o.cells.length / 8), 3, 13);
  const bare = (x, y) => own[at(x, y)] === k && G(D, x, y) === 1 && !used.has(at(x, y)) && !clear.has(at(x, y)) && mid(x, y) > 1.6, wall = (x, y, R) => !floor(x + TIDY_WAY[R][0], y + TIDY_WAY[R][1]), sides = (x, y) => [0, 1, 2, 3].filter(R => wall(x, y, R)), lone = (x, y) => { for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (used.has(at(x + a, y + b))) return false; return true; };
  const round = l => tidyRound(D, solid, l);
  const put = (t, x, y, more) => { const i = { t, x, y, rot: 0, v: r.int(0, 3), room: k, ...more }, l = tidyCells(i); if (!l.every(q => bare(...q)) || !TIDY_FLAT.test(t) && !round(l)) return null; take(i); D.items.push(i); left -= t === 'rubble' || t === 'bones' ? .5 : 1; return i; };
  // with its back, or its head end, to wall R. Beds, tombs and carts reach two squares into the room, a cart with its handles toward it
  const LONG = /^(bed|tomb|coffin|cart)$/, back = (t, x, y, R) => { if (!LONG.test(t)) return put(t, x, y, { rot: R }); const [a, b] = TIDY_WAY[R]; return put(t, x - a / 2, y - b / 2, { rot: t === 'cart' ? (R + 2) % 4 : R, w: R % 2 ? 2 : 1, h: R % 2 ? 1 : 2 }); };
  const spots = score => o.cells.filter(q => bare(...q)).map(q => ({ x: q[0], y: q[1], s: sides(...q) })).filter(q => q.s.length).map(q => ({ ...q, n: score(q) + r() })).sort((a, b) => b.n - a.n), spotIn = (x, y) => (far(x, y) - 3) * .3 + (lone(x, y) ? 1.5 : 0);
  // a stretch of free squares along one wall
  const runs = () => { const out = []; for (let R = 0; R < 4; R++) { const l = new Set(o.cells.filter(q => bare(...q) && wall(...q, R)).map(q => at(...q))), step = R % 2 ? D.w : 1; for (const i of l) if (!l.has(i - step)) { const run = []; for (let j = i; l.has(j); j += step) run.push([j % D.w, (j / D.w) | 0]); out.push({ R, run }); } } return out; };

  // corner: 1 in a corner, -1 in the middle of a wall
  c.wall = (t, corner = 0) => { if (left <= 0) return null; for (const q of spots(q => spotIn(q.x, q.y) + corner * (q.s.length > 1 ? 2 : 0)).slice(0, 12)) { const i = back(t, q.x, q.y, r.pick(q.s)); if (i) return i; } return null; };
  c.some = (t, n, corner) => { for (let i = 0; i < n; i++) c.wall(t, corner); };
  // n things side by side along one wall, so many squares apart, in the middle of it
  c.row = (t, n, step) => {
    n = Math.min(n, Math.floor(left)); if (n < 1) return 0; const fit = q => Math.min(n, Math.floor((q.run.length - 1) / step) + 1), l = runs().map(q => ({ ...q, n: fit(q) * 2 + r() * 1.6 })).sort((a, b) => b.n - a.n); let got = 0;
    for (const q of l.slice(0, 3)) { const m = fit(q), from = Math.floor((q.run.length - 1 - (m - 1) * step) / 2); for (let i = 0; i < m; i++) if (back(t, ...q.run[from + i * step], q.R)) got++; if (got) break; } return got;
  };
  // stores: a heap that begins in a corner and grows along the walls
  c.stash = (types, n) => {
    if (left <= 0) return; for (const q of spots(q => spotIn(q.x, q.y) + (q.s.length > 1 ? 2.5 : 0)).slice(0, 8)) { if (!put(types[0], q.x, q.y, { rot: q.s[0] })) continue; const l = [[q.x, q.y]]; for (let i = 1; i < n && left > 0; i++) { const next = l.flatMap(([x, y]) => TIDY_WAY.map(([a, b]) => [x + a, y + b])).filter(p => bare(...p)).map(p => [p, sides(...p).length * 2 + l.filter(e => Math.abs(e[0] - p[0]) + Math.abs(e[1] - p[1]) === 1).length + r()]).filter(p => p[1] > 2).sort((a, b) => b[1] - a[1]); const p = next.find(p => put(types[i % types.length], ...p[0], { rot: sides(...p[0])[0] || 0 })); if (!p) break; l.push(p[0]); } return; }
  };
  // what has fallen or grown there: thickest at the wall
  c.heap = (t, n) => { if (left <= 0) return; const q = spots(q => spotIn(q.x, q.y) + (q.s.length > 1 ? 2 : 0)).find(q => put(t, q.x, q.y, { rot: r.int(0, 3) })); if (!q) return; const l = o.cells.filter(p => bare(...p)).map(p => [p, dist(...p, q.x, q.y) - sides(...p).length * .7 + r() * .5]).filter(p => p[1] < 2.4).sort((a, b) => a[1] - b[1]); for (const [p] of l) { if (--n < 1 || left <= 0) return; put(t, ...p, { rot: r.int(0, 3) }); } };
  // alone in the open, with a square of air on every side
  c.open = (t, w = 1) => { if (left <= 0) return null; const ok = (x, y) => { for (let b = -1; b < 2; b++) for (let a = -1; a <= w; a++) { const i = at(x + a, y + b); if (own[i] !== k || used.has(i) || G(D, x + a, y + b) !== 1) return false; } return true; }, l = o.cells.filter(q => ok(...q)).map(q => [q, -Math.abs(mid(q[0] + (w - 1) / 2, q[1]) - 2.6) + r()]).sort((a, b) => b[1] - a[1]); for (const [q] of l.slice(0, 20)) { const i = put(t, q[0] + (w - 1) / 2, q[1], { w, h: 1 }); if (i) return i; } return null; };
  c.table = t => c.open(t, t === 'longtable' ? 3 : 1);
  c.desk = () => { const i = c.wall('desk'); if (i) { const [a, b] = TIDY_WAY[i.rot]; put('stool', i.x - a, i.y - b, { rot: i.rot }); } };
  c.pillars = () => { if (!o.w || o.round || o.h < 6 || D.items.some(i => i.t === 'pillar' && own[at(i.x, i.y)] === k)) return; const was = left; for (let x = o.x + 1; x < o.x + o.w - 1; x += 3) for (const y of [o.y + 1, o.y + o.h - 2]) put('pillar', x, y); left = was; };
  // an altar in the middle of a wall, and benches in front of it with a way between them
  c.chapel = () => {
    if (!o.w || o.round || o.h < 7) { c.wall('altar', -1); c.row('bench', 2, 2); return; } const x = Math.floor(o.cx), up = bare(x, o.y) && back('altar', x, o.y, 0); if (!up) { c.wall('altar', -1); c.row('bench', 2, 2); return; }
    const wide = Math.min(3, Math.floor((o.w - 3) / 2)); if (wide > 1) for (let y = o.y + 3; y < o.y + o.h - 2 && y < o.y + 8; y += 2) for (const s of [-1, 1]) { const X = x + s * (1 + (wide - 1) / 2), l = Array.from({ length: wide }, (_, i) => [X - (wide - 1) / 2 + i, y]); if (l.every(q => own[at(...q)] === k && G(D, ...q) === 1 && !used.has(at(...q)) && !clear.has(at(...q))) && round(l)) { const i = { t: 'pew', x: X, y, w: wide, h: 1, rot: 0, v: 0, room: k }; take(i); D.items.push(i); } }
  };
  c.prison = n => tidyPrison(D, c, n, round);

  const boss = o.boss && D.items.find(i => /^(throne|altar|tomb)$/.test(i.t) && own[at(Math.round(i.x), Math.round(i.y))] === k);
  if (boss) {   // fires and banners on both sides of whoever rules here
    const l = D.items.filter(i => i.t === 'brazier' && own[at(i.x, i.y)] === k); if (l.length === 2 && l.every((i, n) => { const x = boss.x + (n ? 2 : -2); return own[at(x, boss.y)] === k && !clear.has(at(x, boss.y)) && G(D, x, boss.y) === 1 && !D.items.some(q => q !== i && q.t !== 'dais' && q.x === x && q.y === boss.y); })) l.forEach((i, n) => { used.delete(at(i.x, i.y)); solid.delete(at(i.x, i.y)); i.x = boss.x + (n ? 2 : -2); i.y = boss.y; take(i); });
    for (const s of [-1, 1]) put('banner', boss.x + s, o.y, { rot: 0 }); c.row(D.kind === 'crypt' ? 'tomb' : 'statue', 2, 3); if (D.kind === 'ruin') c.heap('rubble', 3);
  } else if (o.boss) { if (c.kind === 'tower') { c.wall('throne', -1); c.some('banner', 2); c.row('bookcase', 2, 1); } else { if (c.kind === 'lair') c.heap('nest', 2); c.heap('bones', 4); c.heap(c.kind === 'mine' ? 'ore' : 'spike', 3); } }
  else TIDY_ROOMS.find(q => q[0].test(o.name || ' '))[1](c);
  // somebody who can hammer has put up cover, facing the door
  if (o.foes && o.foes.length && !o.boss && !/^(cave|lair|temple)$/.test(c.kind) && (/guard|barrack|gatehouse/i.test(o.name) || r.chance(.3))) { const l = D.doors.flatMap(d => { const s = d.v ? [[3, 1], [3, -1], [-3, 1], [-3, -1]] : [[1, 3], [-1, 3], [1, -3], [-1, -3]]; return s.map(([a, b]) => [d.x + a, d.y + b, d.v ? 1 : 0]); }).filter(([x, y]) => bare(x, y) && lone(x, y)); if (l.length) { const q = r.pick(l); put('barricade', q[0], q[1], { rot: q[2] }); } }
  // and what the notes on the room tell of
  const s = o.sight || '', was = left; left = 9; if (/chalk/i.test(s)) c.wall('chalk'); else if (/teeth/i.test(s)) c.wall('bones', 1); else if (/roots/i.test(s)) c.some('vines', 2); else if (/footprints/i.test(s)) tidyPrints(D, c); left = was;
}
// footprints from a door into the room, one after the other
function tidyPrints(D, { k, own, at, used }) {
  for (const d of D.doors) for (const R of d.v ? [1, 3] : [2, 0]) { const [a, b] = TIDY_WAY[R], l = [1, 2, 3].map(n => [d.x + a * n, d.y + b * n]); if (!l.every(q => own[at(...q)] === k && !used.has(at(...q)))) continue; for (const q of l) { used.add(at(...q)); D.items.push({ t: 'tracks', x: q[0], y: q[1], rot: [3, 0, 1, 2][R], v: 0, room: k }); } return; }
}

// ----- cells: a row of them along one wall, or a single one in a corner -----
// Bars stand in the middle of their squares, in pieces of up to three. v: 16 + a + 3 * b, where a is about the left or upper end and b about the other:
// 0 it ends at the edge of its square, 1 in the middle of it (a corner), 2 half a square further on (where it meets the front). rot: 0 from left to right, 1 up and down.
// Every cell has a gate that stands open. cellgate: rot as for bars, v: 1 when it is hinged at the far end, and 2 when it swings right or down
function tidyPrison(D, c, want, round) {
  const { o, k, r, at, own, used, clear, take, shut } = c; if (D.cave || !o.w && D.layout !== 'tower') return 0; if (!o.w) return 0; const pillar = i => i.t === 'pillar' && own[at(i.x, i.y)] === k, posts = new Set(D.items.filter(pillar).map(i => at(i.x, i.y))), chests = new Set(D.items.filter(i => i.t === 'chest').map(i => at(i.x, i.y))), all = [];
  for (let R = 0; R < 4; R++) {
    const L = R % 2 ? o.h : o.w, deep = R % 2 ? o.w : o.h; if (deep < 7) continue; const xy = (u, v) => R === 0 ? [o.x + u, o.y + v] : R === 2 ? [o.x + u, o.y + o.h - 1 - v] : R === 3 ? [o.x + v, o.y + u] : [o.x + o.w - 1 - v, o.y + u], here = (u, v) => own[at(...xy(u, v))] === k;
    const free = (u, v) => { const i = at(...xy(u, v)); return here(u, v) && G(D, ...xy(u, v)) === 1 && (!clear.has(i) || v < 2 && [...chests].some(e => Math.abs(e % D.w - i % D.w) + Math.abs(((e / D.w) | 0) - ((i / D.w) | 0)) === 1)) && (!used.has(i) || posts.has(i) || v < 2 && chests.has(i)); };
    // in a round room the bars run from wall to wall, and what lies behind them is one cell
    if (o.round) { let a = -1, b = -1, ok = true; for (let u = 0; u < L; u++) { if (here(u, 2)) { if (a < 0) a = u; b = u; } for (let v = 0; v < 3; v++) if (here(u, v) && (!free(u, v) || v < 2 && !here(u, 2))) ok = false; } if (ok && b - a > 2) all.push({ R, xy, from: a, l: [[a, b]], shutL: 1, shutR: 1, n: r() }); continue; }
    let a = 0; for (let u = 0; u <= L; u++) { if (u < L && [0, 1, 2].every(v => free(u, v)) && (!used.has(at(...xy(u, 3))) || posts.has(at(...xy(u, 3))))) continue; const len = u - a, wl = a === 0 ? 1 : 0, wr = u === L ? 1 : 0;
      for (let n = want; n > 0; n--) { const need = (2 - (wl || wr ? 1 : 0)) + n * 2 + n - 1; if (len < need) continue; const both = wl && wr && len - (n * 3 - 1) <= n && len >= n * 3 - 1, left = wl && (!wr || r.chance(.5)), l = []; let at0 = both || left ? a + (left || both ? 0 : 1) : wr ? u - (n * 3 - 1) : a + 1 + ((len - need) >> 1), more = both ? len - (n * 3 - 1) : 0; for (let i = 0; i < n; i++) { const w = 2 + (more-- > 0 ? 1 : 0); l.push([at0, at0 + w - 1]); at0 += w + 1; } all.push({ R, xy, l, shutL: l[0][0] === 0, shutR: l[n - 1][1] === L - 1, n: n * 3 + (wl || wr ? 1 : 0) + r() }); break; } a = u + 1; }
  }
  for (const q of all.sort((a, b) => b.n - a.n)) {
    const { R, xy, l } = q, first = l[0][0] - (q.shutL ? 0 : 1), last = l[l.length - 1][1] + (q.shutR ? 0 : 1), foot = []; for (let u = first; u <= last; u++) for (let v = 0; v < 3; v++) if (own[at(...xy(u, v))] === k) foot.push(xy(u, v));
    const gates = l.map(([a, b]) => b - a > 1 ? (a + b) >> 1 : a + r.int(0, 1)).map((g, i) => [g, ...(l[i][1] - l[i][0] === 1 ? [l[i][0] + l[i][1] - g] : [])].find(g => !chests.has(at(...xy(g, 1))))); if (gates.some(g => g == null)) continue;
    const drop = D.items.filter(i => pillar(i) && [0, 1, 2, 3].some(v => { for (let u = 0; u < (R % 2 ? o.h : o.w); u++) if (at(...xy(u, v)) === at(i.x, i.y)) return true; return false; })); for (const i of drop) { used.delete(at(i.x, i.y)); c.solid.delete(at(i.x, i.y)); }
    if (!round(foot)) { drop.forEach(take); continue; } D.items = D.items.filter(i => !drop.includes(i)); const flip = R === 1 || R === 2, line = R % 2 ? 1 : 0;
    // u runs from left to right or downwards, so the ends along the front are never turned round. The sides begin at the wall, which may lie below or on the right
    const bars = (p, q, turned, a, b) => { const x = Math.min(p[0], q[0]), y = Math.min(p[1], q[1]), w = Math.abs(p[0] - q[0]) + 1, h = Math.abs(p[1] - q[1]) + 1, i = { t: 'bars', x: x + (w - 1) / 2, y: y + (h - 1) / 2, w, h, rot: turned, v: 16 + a + 3 * b, room: k }; take(i); D.items.push(i); };
    for (const u of [...(q.shutL ? [] : [first]), ...l.slice(0, -1).map(e => e[1] + 1), ...(q.shutR ? [] : [last])]) bars(xy(u, 0), xy(u, 1), 1 - line, flip ? 2 : 0, flip ? 0 : 2);
    for (let u = first; u <= last; u++) { if (gates.includes(u)) { const [x, y] = xy(u, 2), i = { t: 'cellgate', x, y, rot: line, v: r.int(0, 1) + (R === 0 || R === 3 ? 2 : 0), room: k }; take(i); D.items.push(i); clear.add(at(...xy(u, 3))); clear.add(at(...xy(u, 4))); continue; } let e = u; while (e < last && e - u < 2 && !gates.includes(e + 1)) e++; bars(xy(u, 2), xy(e, 2), line, u === first && !q.shutL ? 1 : 0, e === last && !q.shutR ? 1 : 0); u = e; }
    // somewhere to sleep, and what is left of whoever was here before
    l.forEach(([a, b], n) => { const cells = []; for (let u = a; u <= b; u++) for (let v = 0; v < 2; v++) { const p = xy(u, v), i = at(...p); if (own[i] !== k) continue; shut.add(i); if (!used.has(i) && !(u === gates[n] && v === 1)) cells.push([p, v, !G(D, p[0] + TIDY_WAY[R][0], p[1] + TIDY_WAY[R][1])]); used.add(i); } for (const t of r.shuffle(['bedroll', 'chain', r.chance(.5) ? 'bones' : 'bedroll']).slice(0, r.int(1, 2) + (b - a > 3 ? 1 : 0))) { const j = cells.findIndex(e => e[2]); if (j < 0) break; const [p] = cells.splice(j, 1)[0]; D.items.push({ t, x: p[0], y: p[1], rot: R, v: r.int(0, 3), room: k }); } });
    return l.length;
  }
  return 0;
}
// nobody begins a fight standing in a crate, or locked in with the bones
function tidyBlock(D, blocked) { if (!D.tidy) return; for (const i of D.items) if (!TIDY_FLAT.test(i.t) || i.t === 'cellgate') for (const c of tidyCells(i)) blocked.add(c.join()); for (const i of D.tidyShut) blocked.add([i % D.w, (i / D.w) | 0].join()); }
// is this square under something that covers more than one?
const tidyUnder = (D, x, y) => !!D.tidy && D.items.some(i => (i.w || 1) * (i.h || 1) > 1 && i.t !== 'dais' && i.t !== 'circle' && tidyCells(i).some(c => c[0] === x && c[1] === y));
