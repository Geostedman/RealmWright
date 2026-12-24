// ---------- harbor offices: book passage, charter a boat or buy one ----------
// Every town at the end of a marked sea route has one, down by the water, and so do other towns on the sea.
// Nothing is saved: the office is worked out from the town and the routes, like the ordinary shops.
// Sizes of boat, small to large: [price, charter for a day, what it carries]
const BOATS = [[50, 1, '4 people, close to shore'], [250, 3, '8 people'], [900, 8, '12 people and a cart'], [3000, 15, '20 people with horses'], [10000, 40, '40 people and cargo'], [25000, 90, '80 people, armed'], [40000, 150, '100 people, in style']];
const BOAT_NAMES = {
  dark: 'Leaky rowboat|Eel boat|Black skiff|Coffin barge|Merchant cog|Plague ship, scrubbed|The late duke\'s galleon', high: 'Rowing boat|Fishing boat|Sailing boat|Keelboat|Merchant ship|War galley|Elven swanship',
  steam: 'Rowing boat|Steam dinghy|Paddle launch|River steamer|Cargo steamer|Ironclad|Luxury liner', magi: 'Oarless skiff|Rune trawler|Crystal sloop|Levitating barge|Storm-sail trader|Spellgun frigate|Skyship, seaworthy',
  pirate: 'Jolly boat|Fishing smack|Sloop|Schooner|Merchantman|Brigantine, armed|Galleon, no questions', norse: 'Oak rowboat|Faering|Small karve|Knarr|Trading knarr|Longship|Dragonship',
  desert: 'Reed boat|Pearl diver\'s boat|Small dhow|River barge|Trading dhow|War dhow|Vizier\'s pleasure barge', shadow: 'Hollow rowboat|Net boat, no nets|Grey skiff|Funeral barge|Silent trader|Ghost galley|The ship that came back',
  fey: 'Walnut boat|Lily-pad punt|Leaf-sail skiff|Swan-drawn barge|Petal trader|Thorn galley|Moonlight barque'
};
// what else an office sells, from the smallest harbor up: [service, price, smallest size of town that has it]
const HARBOR_WARES = [['Sea rations, one week', 4, 0], ['Fishing nets and tackle', 3, 0], ['Hire a sailor, per day', 1, 1], ['Berth for your own boat, per week', 3, 1], ['Hire a captain, per day', 5, 2], ['Sea chart of the coast', 25, 2], ['Hull repairs, per day', 20, 2], ['Full crew, per day', 18, 3], ['Navigator for the open sea, per day', 8, 3], ['Armed escort ship, per day', 95, 4], ['Insurance against sea monsters', 60, 4]];
// 0 village, 1 town, 2 smaller city, 3 big city, 4 capital
const harborSize = (world, p) => p.kind === 'capital' ? 4 : p.kind === 'city' ? townFacts(world, p).pop >= BIG_CITY ? 3 : 2 : p.kind === 'town' ? 1 : 0;
const HARBOR_BOATS = [2, 3, 4, 6, 7], HARBOR_LABEL = ['Boat hire', 'Boat hire', 'Harbor office', 'Harbor office', 'Grand harbor office'];

// which towns the marked sea routes join: town id -> [{ to, mi, way }], where way points out to sea
function seaLanes(world) {
  const out = new Map(), at = p => { let b = null, bd = 4; for (const q of world.towns) { const d = dist(q.x, q.y, p[0], p[1]); if (d < bd) { bd = d; b = q; } } return b; };
  world.doc.roads.forEach((rd, i) => {
    if (rd.k !== 'sea') return; const P = rd.pts, a = at(P[0]), b = at(P[P.length - 1]); if (!a || !b || a === b) return; const mi = world.roads[i].len, mid = P[P.length >> 1];
    for (const [p, q, l] of [[a, b, P], [b, a, P.slice().reverse()]]) { const way = l.find(v => dist(v[0], v[1], p.x, p.y) > 3) || mid, L = out.get(p.id) || [], had = L.find(o => o.to === q.id); if (had) { if (mi < had.mi) had.mi = mi; } else L.push({ to: q.id, mi, way: [way[0] - p.x, way[1] - p.y] }); out.set(p.id, L); }
  });
  return out;
}
const lanesOf = (world, p) => (world.lanes && world.lanes.get(p.id)) || [];
function onSea(world, p) { const R = TOWN_KINDS[p.kind].r + CELL; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; if (world.T.water[cellAt(p.x + Cos(a) * R, p.y + Sin(a) * R)] === 1) return true; } return false; }
const hasHarbor = (world, p) => !p.ruined && (lanesOf(world, p).length > 0 || p.port && p.kind !== 'village' && onSea(world, p));
const harborStamp = (world, p) => (o => o ? '|own' + o.key : '')(ownOf(world, p)) + '|' + (hasHarbor(world, p) ? 'harbor' + lanesOf(world, p).map(l => l.to + ':' + Math.round(l.way[0]) + ',' + Math.round(l.way[1])) : '');

function addHarbor(world, poi, C) {
  const lanes = lanesOf(world, poi); if (!hasHarbor(world, poi) || !lanes.length && !C.piers.length) return; const theme = world.doc.params.theme, r = makeRng(poi.seed + hashStr('harbor')), who = person(theme, r, poi), size = harborSize(world, poi);
  const s = { id: 'x-harbor', harbor: size + 1, type: HARBOR_LABEL[size], purpose: lanes.length ? 'Passage across the water, and boats to charter or buy' : 'Boats to charter or buy', name: fillName(r.pick(L(size > 1 ? '{S} Harbor Office|The {A} Anchor|{S} & {N} Shipping|The {A} Tide Company' : '{S}\'s Boats|The {A} Oar|{F}\'s Landing|Rope & {N}')), theme, r, who), owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS), secret: r.pick(COMMON_SECRETS), wares: HARBOR_WARES.filter(w => w[2] <= size).map(w => [w[0], w[1]]), ...((poi.shopEdits || {})['x-harbor'] || {}) };
  if (s.gone) return;
  // in the building closest to a pier, preferring the piers that face the route
  const w = lanes.length ? lanes[0].way : [0, 0], l = Hypot(w[0], w[1]) || 1, u = [w[0] / l, w[1] / l], spots = C.piers.length ? C.piers.map(q => [q.x, q.y, (1 - (q.x * u[0] + q.y * u[1]) / (Hypot(q.x, q.y) || 1)) * C.R * .12]) : [[u[0] * C.R, u[1] * C.R, 0]];
  let b = null, bd = 1e9, spot = spots[0]; for (const q of C.buildings) if (!q.shop && !q.home) for (const v of spots) { const d = dist(q.m[0], q.m[1], v[0], v[1]) + v[2]; if (d < bd) { bd = d; b = q; spot = v; } }
  if (b) b.shop = s; s.at = b ? b.m : [spot[0], spot[1]]; C.shops.unshift(s);
}

// ----- more sea routes: first between the cities of different lands, then long runs along a coast, then the towns. Added once to each world, old or new -----
const PORT_ROUTES = { capital: 5, city: 4, town: 2 };
function addSeaRoutes(world) {
  const { doc, T } = world; doc.ferried = true; const ports = doc.pois.filter(p => PORT_ROUTES[p.kind] && p.port && !p.ruined && onSea(world, p)); if (ports.length < 2) return;
  // which stretch of sea each port lies on, so no ship looks for a way that isn't there
  const sea = new Int16Array(GW * GH), st = []; let n = 0; for (let i = 0; i < sea.length; i++) if (T.water[i] === 1 && !sea[i]) { sea[i] = ++n; st.push(i); while (st.length) { const c = st.pop(), x = c % GW; for (const j of [x ? c - 1 : -1, x < GW - 1 ? c + 1 : -1, c - GW, c + GW]) if (j >= 0 && j < sea.length && T.water[j] === 1 && !sea[j]) { sea[j] = n; st.push(j); } } }
  const seas = ports.map(p => { const s = new Set(), c = cellAt(p.x, p.y), cx = c % GW, cy = (c / GW) | 0; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const X = cx + x, Y = cy + y; if (X >= 0 && Y >= 0 && X < GW && Y < GH && sea[Y * GW + X]) s.add(sea[Y * GW + X]); } return s; });
  const isle = ports.map(p => { const c = cellAt(p.x, p.y); for (const d of [0, 1, -1, GW, -GW, GW + 1, GW - 1, 1 - GW, -1 - GW]) if (T.land.id[c + d] >= 0) return T.land.id[c + d]; return -1; });
  const deg = ports.map(() => 0), ways = [], at = q => ports.findIndex(p => dist(p.x, p.y, q[0], q[1]) < 4), known = (a, b) => ways.some(w => w[0] === a && w[1] === b || w[0] === b && w[1] === a);
  for (const rd of doc.roads) if (rd.k === 'sea') { const a = at(rd.pts[0]), b = at(rd.pts[rd.pts.length - 1]); if (a >= 0) deg[a]++; if (b >= 0) deg[b]++; if (a >= 0 && b >= 0) ways.push([a, b, dist(ports[a].x, ports[a].y, ports[b].x, ports[b].y)]); }
  const pairs = []; for (let a = 0; a < ports.length; a++) for (let b = a + 1; b < ports.length; b++) { const d = dist(ports[a].x, ports[a].y, ports[b].x, ports[b].y), over = isle[a] !== isle[b], small = (ports[a].kind === 'town') + (ports[b].kind === 'town'); if (d > (over ? 40 : 220) && d < 1100 && [...seas[a]].some(s => seas[b].has(s))) pairs.push([a, b, d, d * (over ? 1 : 1.8) * (1 + small * .5)]); }
  pairs.sort((p, q) => p[3] - q[3]); const most = clamp(Math.round(ports.length * .9), 1, 16); let made = 0, tries = 0; const edges = world.roadEdges;
  for (const [a, b, d] of pairs) {
    if (made >= most || tries >= 30) break; if (deg[a] >= PORT_ROUTES[ports[a].kind] || deg[b] >= PORT_ROUTES[ports[b].kind] || known(a, b)) continue;
    // no need for a direct ship where changing at a port on the way is about as short
    if (ways.some(w => { const via = w[0] === a ? w[1] : w[1] === a ? w[0] : -1; if (via < 0) return false; const o = ways.find(v => v[0] === via && v[1] === b || v[1] === via && v[0] === b); return o && w[2] + o[2] < d * 1.2; })) continue;
    tries++; if (!layRoad(world, ports[a], ports[b], 'sea')) continue; const P = doc.roads[doc.roads.length - 1].pts; let l = 0; for (let k = 1; k < P.length; k++) l += dist(P[k][0], P[k][1], P[k - 1][0], P[k - 1][1]);
    if (l > d * 2.4 + 60) { doc.roads.pop(); continue; } deg[a]++; deg[b]++; ways.push([a, b, d]); made++;
  }
  world.roadEdges = edges;
}

// ----- the trading port: every city and capital on the sea has a wide quay with big docks and a market, and a shipyard beside it -----
// The port wants the town's own waterfront, close to the market and the square and away from the castle, and only settles for a
// shore outside the walls when there is no room within. The shipyard wants to be next to the port. Plain houses and small docks make
// room, and an ordinary shop moves to a house nearby. Homes, houses with something inside and shops put somewhere by hand stay
const hasPort = (world, p) => !p.ruined && p.port && (p.kind === 'city' || p.kind === 'capital') && onSea(world, p);
// o: half its width, how far it reaches back and out, where the shore must have turned to land and to water, room either side, extra cost of a spot
function clearShore(world, poi, C, wet, river, o) {
  const R = C.R, T = world.T, at = (x, y) => shoreAt(T, poi.x + x, poi.y + y, .02), kept = poi.insides || {}, solid = [C.castle && C.castle.wall, C.castle && C.castle.keep, C.temple && C.temple.p, C.port && C.port.edge, ...C.marks.map(k => k.p), ...C.parks].filter(Boolean), stalls = C.marks.find(k => k.kind === 'market'); let best = null;
  const lines = [...C.approach.map(a => a.pts), ...(C.walled ? [] : C.mains), ...C.bridges.map(b => [[b[0], b[1]], [b[2], b[3]]])], h = Math.max(.04, o.w * .8), span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
  const cs = span(-o.w * .93, o.w * .93, Math.max(4, Math.round(o.w / .012))), dry = span(-o.back, -o.land, 4), deep = span(o.sea, o.out, Math.max(2, Math.round((o.out - o.sea) / .02))), cw = span(-o.w + o.side, o.w - o.side, Math.max(2, Math.round(o.w / .016)));
  for (let k = 0; k < 140; k++) {
    const a = k / 140 * 6.2832, c = Cos(a), s = Sin(a); let d = .08; while (d < R * 1.35 && !wet(c * d, s * d)) d += .01; if (d >= R * 1.35) continue; let x = c * d, y = s * d, u = null;
    for (let n = 0; n < 2; n++) { let gx = 0, gy = 0; for (let j = 0; j < 16; j++) { const p = Cos(j * Math.PI / 8), q = Sin(j * Math.PI / 8), v = at(x + p * h, y + q * h) < 0 ? 1 : -1; gx += p * v; gy += q * v; } const l = Hypot(gx, gy); if (l < 2) { u = null; break; } u = [gx / l, gy / l]; let m = -.06; while (m < .06 && !wet(x + u[0] * m, y + u[1] * m)) m += .003; if (m >= .06 || m <= -.06) { u = null; break; } x += u[0] * m; y += u[1] * m; }
    if (!u) continue; const P = (p, q) => [x + u[0] * p - u[1] * q, y + u[1] * p + u[0] * q], inside = (v, m) => { const dx = v[0] - x, dy = v[1] - y, p = dx * u[0] + dy * u[1], q = dy * u[0] - dx * u[1]; return p > -o.back - m && p < o.out + m && Math.abs(q) < o.w + m; };
    if (!cs.every(q => dry.every(p => { const v = P(p, q); return !wet(...v) && river(...v) > .03; })) || !cw.every(q => deep.every(p => { const v = P(p, q); return wet(...v) && river(...v) > .03; }))) continue;
    if (C.wall.some(w => inside([w[0], w[1]], .008) || inside([w[2], w[3]], .008)) || solid.some(p => p.some(v => inside(v, .006)) || [[-.3, -.9], [-.3, 0], [-.3, .9], [-.95, -.9], [-.95, .9]].some(q => inPoly(p, ...P(q[0] * o.back, q[1] * o.w)))) || C.fountain && inside(C.fountain, .03)) continue;
    if (lines.some(l => l.some((v, i) => { if (!i) return false; const w = l[i - 1], n = Math.ceil(dist(v[0], v[1], w[0], w[1]) / .012) || 1; for (let j = 0; j <= n; j++) if (inside([lerp(w[0], v[0], j / n), lerp(w[1], v[1], j / n)], .012)) return true; return false; }))) continue;
    const reach = Hypot(o.w, Math.max(o.back, o.out)) + .08, houses = C.buildings.filter(b => dist(b.m[0], b.m[1], x, y) < reach && (inside(b.m, .002) || b.p.some(v => inside(v, .002)))); if (houses.some(b => b.home || kept[houseRef(b)] || b.shop && b.shop.spot)) continue;
    const piers = C.piers.filter(p => [0, .5, 1].some(t => inside([lerp(p.x, p.x2, t), lerp(p.y, p.y2, t)], .02))); if (o.spare && piers.length && C.piers.length - piers.length < o.spare) continue;
    const door = P(-o.back, 0), away = inPoly(C.outline, ...door) ? 0 : 1 + Math.min(...C.outline.map((v, i, l) => { const w = l[(i + 1) % l.length]; return segDist(door[0], door[1], v[0], v[1], w[0], w[1]); })) * 2;
    const cost = houses.length * .12 + houses.filter(b => b.shop).length * 1.5 + piers.length * o.pier * .5 + away * (o.near ? 12 : 45) + dist(x, y, 0, 0) / R * 12 + (stalls && !o.near ? dist(x, y, stalls.m[0], stalls.m[1]) / R * 10 : 0) + (C.castle ? Math.max(0, .42 - dist(x, y, C.castle.m[0], C.castle.m[1])) * 50 : 0) + (o.near ? dist(x, y, o.near.x, o.near.y) * 160 : 0); if (!best || cost < best.cost) best = { cost, houses, piers, x, y, u, P, inside };
  }
  if (best) { C.buildings = C.buildings.filter(b => !best.houses.includes(b)); for (const b of best.houses) if (b.shop) rehouse(C, b.shop, b.m, kept, river); C.piers = C.piers.filter(p => !best.piers.includes(p)); C.farms = C.farms.filter(f => !best.inside(polyMid(f.p), .02) && !f.p.some(v => best.inside(v, .004))); }
  return best;
}
// a shop moves into the nearest plain house on the same bank
function rehouse(C, s, at, kept, river) {
  let b = null, bd = 1e9; for (const q of C.buildings) if (!q.shop && !q.home && !q.far) { let d = dist(q.m[0], q.m[1], at[0], at[1]); if (d >= bd) continue; if (river((q.m[0] + at[0]) / 2, (q.m[1] + at[1]) / 2) < .02) d += .5; if (d < bd && !kept[houseRef(q)]) { bd = d; b = q; } }
  if (b) { b.shop = s; s.at = b.m; }
}
const portShop = (id, s, theme, r, who) => ({ id, owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS), secret: r.pick(COMMON_SECRETS), ...s });
// docks and fish: how far along the quay each long dock and the fishing jetty stand
const PORT_PLANS = [{ w: .095, docks: [-.055, .018], fish: .074 }, { w: .061, docks: [-.022], fish: .034 }];
const PORT_WARES = [['Fresh catch of the day', 1], ['Barrel of salted fish', 4], ['Lamp oil, one cask', 3], ['Foreign cloth, one bolt', 12], ['Tea or spice, one chest', 30], ['Cask of far-off wine', 18], ['Parrot, monkey or stranger pet', 15], ['Space in a ship\'s hold, per crate', 5], ['Porters for a day', 2]];
function addPort(world, poi, C, wet, river) {
  const e = (poi.shopEdits || {})['x-market'] || {}; if (e.gone || !hasPort(world, poi)) return; let b = null, plan = null;
  for (const p of PORT_PLANS) { b = clearShore(world, poi, C, wet, river, { w: p.w, back: .108, out: .165, land: .036, sea: .036, side: .008, pier: 1.5 }); if (b) { plan = p; break; } } if (!b) return;
  const { P } = b, edge = []; [[-.108, -1], [.165, -1], [.165, 1], [-.108, 1]].forEach((q, i, l) => { const n = l[(i + 1) % 4]; for (let k = 0; k < 14; k++) edge.push(P(lerp(q[0], n[0], k / 14), lerp(q[1], n[1], k / 14) * plan.w)); });
  C.port = { x: b.x, y: b.y, u: b.u, ...plan, edge, ground: [[-.106, -plan.w], [0, -plan.w], [0, plan.w], [-.106, plan.w]].map(q => P(q[0], q[1])) };
  const theme = world.doc.params.theme, r = makeRng(poi.seed + hashStr('port market')), who = person(theme, r, poi);
  C.shops.unshift({ ...portShop('x-market', { quay: 1, type: 'Port market', purpose: 'Cargo straight off the ships, and the morning\'s catch', name: fillName(r.pick(L('{S}\'s Wharf|The {A} Quay|{S} & {N} Wharf|The Long Quay Market')), theme, r, who), wares: PORT_WARES }, theme, r, who), ...e, at: P(-.071, 0) });
  const kept = poi.insides || {}, office = C.shops.find(s => s.harbor); if (office) { const was = C.buildings.find(q => q.shop === office); if (was) delete was.shop; rehouse(C, office, P(-.12, plan.w * .5), kept, river); if (was && !C.buildings.some(q => q.shop === office)) was.shop = office; }
  // a street through the houses, from the back of the quay to the nearest main street
  const from = P(-.1, 0); if (!inPoly(C.outline, ...from)) return; const ways = [], stay = C.buildings.filter(q => q.home || q.shop && q.shop.spot || kept[houseRef(q)]), big = [C.castle && C.castle.wall, C.temple && C.temple.p, ...C.marks.map(q => q.p)].filter(Boolean);
  for (const l of C.mains) for (let i = 1; i < l.length; i++) for (let k = 0; k <= 6; k++) { const v = [lerp(l[i - 1][0], l[i][0], k / 6), lerp(l[i - 1][1], l[i][1], k / 6)], d = dist(v[0], v[1], from[0], from[1]); if (d < .6 && (v[0] - b.x) * b.u[0] + (v[1] - b.y) * b.u[1] < -.1) ways.push([d, v]); }
  const way = ways.sort((p, q) => p[0] - q[0]).find(([d, v]) => { const n = Math.ceil(d / .015); for (let j = 0; j <= n; j++) { const x = lerp(from[0], v[0], j / n), y = lerp(from[1], v[1], j / n); if (wet(x, y) || river(x, y) < .02 || big.some(q => inPoly(q, x, y)) || stay.some(q => dist(q.m[0], q.m[1], x, y) < .025)) return false; } return true; }), to = way && way[1];
  if (!to) return; const gone = C.buildings.filter(q => [q.m, ...q.p].some(v => segDist(v[0], v[1], from[0], from[1], to[0], to[1]) < .0085)); C.buildings = C.buildings.filter(q => !gone.includes(q)); for (const q of gone) if (q.shop) rehouse(C, q.shop, q.m, kept, river);
}
// a road from a port outside the town to the nearest gate or country road, or through a new harbor gate in the wall
function portRoad(poi, C, wet, river) {
  const Y = C.port; if (!Y) return; const P = (a, c) => [Y.x + Y.u[0] * a - Y.u[1] * c, Y.y + Y.u[1] * a + Y.u[0] * c], from = P(-.104, 0); if (inPoly(C.outline, ...from)) return;
  const kept = poi.insides || {}, port = v => { const x = v[0] - Y.x, y = v[1] - Y.y; return x * Y.u[0] + y * Y.u[1] > -.1 && Math.abs(y * Y.u[0] - x * Y.u[1]) < Y.w + .02; }, fixed = C.buildings.filter(b => b.shop || b.home || kept[houseRef(b)]);
  const clear = (a, b, gate) => { const n = Math.ceil(dist(a[0], a[1], b[0], b[1]) / .012) || 1; for (let i = 1; i <= n; i++) { const v = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], left = dist(v[0], v[1], b[0], b[1]); if (wet(...v) || river(...v) < .03 || port(v) || C.yard && dist(v[0], v[1], C.yard.x, C.yard.y) < .08 || fixed.some(q => dist(q.m[0], q.m[1], v[0], v[1]) < .035)) return false; if (!(gate && left < .03) && (inPoly(C.outline, ...v) || C.wall.some(w => segDist(v[0], v[1], w[0], w[1], w[2], w[3]) < .014))) return false; } return true; };
  const ends = [...C.gates.map(q => [q, 1]), ...C.approach.flatMap(a => a.pts.map(q => [q, 0]))].filter(q => !inPoly(C.outline, ...q[0]) || q[1]); let best = null, bd = 1.3;
  for (const m of [null, [-.24, 0], [-.2, .2], [-.2, -.2], [-.34, .34], [-.34, -.34], [-.16, .4], [-.16, -.4]]) { const w = m && P(m[0], m[1]); if (w && !clear(from, w)) continue; for (const [q, gate] of ends) { const a = w || from, d = (w ? dist(from[0], from[1], w[0], w[1]) : 0) + dist(a[0], a[1], q[0], q[1]); if (d < bd && clear(a, q, gate)) { bd = d; best = w ? [from, w, q] : [from, q]; } } }
  // walls often have no gate on the sea side: open one where the way is short
  let cut = null; for (const w of C.wall) { const m = [(w[0] + w[2]) / 2, (w[1] + w[3]) / 2], l = dist(w[0], w[1], w[2], w[3]), d = dist(from[0], from[1], m[0], m[1]); if (l < .025 || d > Math.min(.9, bd * .75)) continue; if (Math.abs((w[2] - w[0]) * (m[0] - from[0]) + (w[3] - w[1]) * (m[1] - from[1])) / l / d > .75 || C.wall.some(o => o !== w && segDist(o[0], o[1], from[0], from[1], m[0], m[1]) < .012) || !clear(from, m, 1)) continue; bd = d / .75; best = [from, m]; cut = w; }
  if (cut) { C.wall = C.wall.filter(w => w !== cut); for (const q of [[cut[0], cut[1]], [cut[2], cut[3]]]) if (!C.towers.some(t => dist(t[0], t[1], q[0], q[1]) < .02)) C.towers.push(q); const [a, b] = best, l = dist(a[0], a[1], b[0], b[1]); best = [a, [b[0] + (b[0] - a[0]) / l * .012, b[1] + (b[1] - a[1]) / l * .012]]; }
  if (!best) return; if (best.length === 3) { const [a, m, b] = best; best = Array.from({ length: 9 }, (_, i) => { const t = i / 8, v = 1 - t; return [0, 1].map(k => v * v * a[k] + 2 * v * t * m[k] + t * t * b[k]); }); if (!best.every((q, i) => !i || clear(best[i - 1], q, i === 8))) best = [a, m, b]; }
  C.approach.push({ pts: best, k: 'road' }); C.buildings = C.buildings.filter(b => fixed.includes(b) || !best.some((q, i) => i && segDist(b.m[0], b.m[1], best[i - 1][0], best[i - 1][1], q[0], q[1]) < .03));
}
const YARD_WARES = [['Barrel of pitch', 2], ['Ship timber, one cartload', 8], ['Scrape and tar a hull', 30], ['Carved figurehead', 35], ['Patch a hole below the waterline', 45], ['New mast and rigging', 120]];
function addShipyard(world, poi, C, wet, river) {
  const e = (poi.shopEdits || {})['x-yard'] || {}; if (e.gone || !hasPort(world, poi)) return;
  const best = clearShore(world, poi, C, wet, river, { w: .037, back: .066, out: .055, land: .016, sea: .018, side: .013, pier: 2, spare: C.port ? 0 : 2, near: C.port }); if (!best) return; C.yard = { x: best.x, y: best.y, u: best.u };
  const theme = world.doc.params.theme, r = makeRng(poi.seed + hashStr('shipyard')), who = person(theme, r, poi), names = L(BOAT_NAMES[theme] || BOAT_NAMES.high), mid = best.P(-.05, 0);
  const s = { ...portShop('x-yard', { yard: 1, type: 'Shipyard', purpose: 'Ships built to order, and damaged ones mended', name: fillName(r.pick(L('{S} & {N} Shipyard|The {A} Keel|{S}\'s Slipway|The {A} Hull')), theme, r, who), wares: [...YARD_WARES, ...[1, 2, 4, 5].slice(0, poi.kind === 'capital' ? 4 : 3).map(i => [`Built to order: ${names[i].toLowerCase()}`, Math.round(BOATS[i][0] * .9)])] }, theme, r, who), ...e };
  let b = null, bd = .16; for (const q of C.buildings) if (!q.shop && !q.home) { const d = dist(q.m[0], q.m[1], mid[0], mid[1]); if (d < bd && river((q.m[0] + mid[0]) / 2, (q.m[1] + mid[1]) / 2) > .01) { bd = d; b = q; } } if (b) b.shop = s; s.at = b ? b.m : mid; C.shops.unshift(s);
}

// ----- in the town's details -----
function harborHtml(s, poi) {
  if (!s.harbor || !feat('ferries')) return ''; const size = s.harbor - 1, theme = world.doc.params.theme, coin = THEMES[theme].coin, names = L(BOAT_NAMES[theme] || BOAT_NAMES.high), mul = FAME_PRICE[shopFame(poi, s)], num = n => Math.max(1, Math.round(n * mul)).toLocaleString('en'), pays = !PLAYER && feat('stash'), btn = (k, x, text, label) => pays ? `<button class="btn small" data-sea="${k}|${poi.id}|${x}" aria-label="${esc(label)}">${text}</button>` : '';
  const ways = lanesOf(world, poi).map(l => ({ ...l, q: world.byId.get(l.to) })).filter(l => l.q);
  return `${ways.map(l => { const d = l.mi / PACE.sea, fare = seaFare(l.mi); return `<div class="job"><b>Crossing to ${esc(l.q.name)}</b><p class="note">${milesText(l.mi)}, ${timeText(d)} by ship.</p><p>${l.q.ruined ? 'No regular boats, as the town is in ruins. Charter one instead.' : `${num(fare)} ${coin} a head on deck${size > 1 ? `, ${num(fare * 4)} for a cabin` : ''}${size > 0 ? `, ${num(fare * 2)} for a horse` : ''}. ${['A boat goes when enough people turn up.', 'Boats leave every few days.', 'A boat leaves most days.', 'Boats leave every day.', 'Boats leave morning and evening.'][size]}`}</p><div class="acts">${l.q.ruined ? '' : btn('sail', l.to, 'Pay for passage', `Pay for passage to ${l.q.name}`)}<button class="btn small" data-harbor="${l.to}">Show the other side</button></div></div>`; }).join('')}
  <table class="boats"><tr><th>Boat</th><th>Charter, a day</th><th>Buy</th></tr>${BOATS.slice(0, HARBOR_BOATS[size]).map((b, i) => `<tr><td>${esc(names[i])}<span class="note">${esc(b[2])}</span></td><td>${num(b[1])} ${coin}${btn('hire', i, 'Charter', `Charter ${names[i]}`)}</td><td>${num(b[0])} ${coin}${btn('buy', i, 'Buy', `Buy ${names[i]}`)}</td></tr>`).join('')}</table>`;
}
// at the top of a town: where its boats go
function seaHtml(poi) {
  if (!feat('ferries') || !hasHarbor(world, poi) || !getCity(world, poi).shops.some(s => s.harbor)) return ''; const to = lanesOf(world, poi).map(l => world.byId.get(l.to)).filter(Boolean);
  return `<div class="acts"><button class="btn" data-harbor="${poi.id}">${svg('anchor', 18)}${to.length ? `Boats to ${esc(to.slice(0, 2).map(q => q.name).join(' and '))}${to.length > 2 ? ' and more' : ''}` : 'Boats for hire'}</button></div>`;
}
// ----- paying for it from the party's stash -----
const seaFare = mi => Math.max(1, Math.round(mi / PACE.sea * 2));   // a head, on deck
let boatSet = null; const isBoat = n => (boatSet = boatSet || new Set(Object.values(BOAT_NAMES).flatMap(l => L(l.toLowerCase())))).has(n.toLowerCase().replace(/^built to order: /, '')), ownBoat = () => packOf().items.find(i => isBoat(i.n));
// takes the money and writes it in the journal. Call it inside a change
function payOut(cost, what, key, at) { moveGold(-cost); tell('paid', '', { key: 'buy|' + key, g: -cost, w: what, at }); }
// a window that adds up the price as it is filled in. pay(cost) runs once they can afford it
function payDialog(title, fields, sum, ok, pay, other) {
  const d = dialog(`<h2>${title}</h2>${fields}${payerPick()}<p class="found" data-sum role="status"></p><div class="end"><button type="button" class="btn" data-cancel>Cancel</button>${other ? `<button type="button" class="btn" data-other>${other[0]}</button>` : ''}<button class="btn solid" value="ok">${ok}</button></div>`, v => { const c = sum(v); if (shortBy(c)) return false; setTimeout(() => pay(c, v)); });
  const f = $('form', d), show = () => { if (f.elements.who) setPayer(f.elements.who.value); const c = sum(Object.fromEntries(new FormData(f))), short = shortBy(c); $('[data-sum]', f).textContent = `Total: ${money(c)}. ${short ? shortText(c) : payer() === 'all' ? 'Everyone can pay their share.' : `${payerName()} has ${money(purseOf(payer()))}.`}`; $('[value=ok]', f).disabled = short > 0; };
  f.oninput = show; show(); if (other) $('[data-other]', f).onclick = () => { d.close(); other[1](); };
}
// legs: [{ mi, mul, size }], one for each crossing
function fareDialog(name, legs, ok, pay, other) {
  const size = Math.min(...legs.map(l => l.size)), n = shareCount(), ride = root.trek && root.trek.pace === 'ride', num = (v, hi) => clamp(parseInt(v) || 0, 0, hi), each = k => legs.reduce((s, l) => s + Math.max(1, Math.round(seaFare(l.mi) * k * l.mul)), 0);
  payDialog(`Passage to ${esc(name)}`, `<label>Travelers<input name="heads" type="number" min="1" max="999" value="${n}" required></label>${size > 1 ? `<label>Where they sleep<select name="bed"><option value="1">On deck, ${money(each(1))} each</option><option value="4">In a cabin, ${money(each(4))} each</option></select></label>` : `<p class="note">On deck, ${money(each(1))} each.</p>`}${size > 0 ? `<label>Horses, ${money(each(2))} each<input name="horses" type="number" min="0" max="999" value="${ride ? n : 0}"></label>` : ''}`,
    v => Math.max(1, num(v.heads, 999)) * each(+v.bed || 1) + num(v.horses, 999) * each(2), ok, pay, other);
}
// the crossings on a planned journey, port to port, with what each port thinks of the party. pts: as wayPoints gives them
function seaLegs(pts) {
  const port = p => world.towns.find(q => lanesOf(world, q).length && dist(q.x, q.y, p[0], p[1]) < 4), runs = []; let run = null;
  pts.forEach((p, i) => { if (!p[3]) { run = null; return; } if (!run) runs.push(run = [pts[i - 1] || p]); run.push(p); const q = port(p); if (q && q !== port(run[0]) && pts[i + 1] && pts[i + 1][3] && !(port(pts[i + 1]) === q)) runs.push(run = [p]); });
  return runs.filter(l => l.length > 1).map(l => {
    const a = port(l[0]), b = port(l[l.length - 1]), lane = a && b && lanesOf(world, a).find(o => o.to === b.id), sh = a && getCity(world, a).shops.find(q => q.harbor);
    return { mi: lane ? lane.mi : l.reduce((n, p, i) => i ? n + dist(p[0], p[1], l[i - 1][0], l[i - 1][1]) : 0, 0), mul: sh ? FAME_PRICE[shopFame(a, sh)] : 1, size: sh ? sh.harbor - 1 : 0 };
  });
}
// the marked route itself, when the party is standing in the port it leaves from
function setSail(p, q, fare) {
  const ends = (rd, u, v) => dist(rd.pts[0][0], rd.pts[0][1], u.x, u.y) < 4 && dist(rd.pts[rd.pts.length - 1][0], rd.pts[rd.pts.length - 1][1], v.x, v.y) < 4, rds = world.doc.roads.map((rd, i) => [rd, world.roads[i].len]).filter(([rd]) => rd.k === 'sea' && (ends(rd, p, q) || ends(rd, q, p))).sort((a, b) => a[1] - b[1]); if (!rds.length) return;
  map.trip = { a: [p.x, p.y, p.name], b: [q.x, q.y, q.name], routes: [{ segs: [{ k: 'sea', pts: rds[0][0].pts }] }], sel: 0, lines: [rds[0][0].pts], go: true, id: q.id }; setOff({ fare });
}
function seaClick(b) {
  const [k, id, x] = b.dataset.sea.split('|'), p = world.byId.get(id), s = p && getCity(world, p).shops.find(q => q.harbor); if (!s) return; const theme = world.doc.params.theme, mul = FAME_PRICE[shopFame(p, s)], key = p.id + '|' + s.id, at = `${s.name} in ${p.name}`;
  const pay = (cost, what, extra) => { change(() => { payOut(cost, what, key, at); if (extra) extra(); }, { light: true, soft: true }); booksChanged(); };
  if (k === 'sail') {
    const q = world.byId.get(x), lane = lanesOf(world, p).find(l => l.to === x); if (!q || !lane) return; const t = root.trek, here = feat('party') && partyHere() && !t.way && dist(t.x, t.y, p.x, p.y) < .3;
    return fareDialog(q.name, [{ mi: lane.mi, mul, size: s.harbor - 1 }], here ? 'Pay and set sail' : 'Pay', c => { if (here) return setSail(p, q, c); pay(c, `passage to ${q.name}`); toast(`Paid ${money(c)} for passage to ${q.name}`); });
  }
  const B = BOATS[+x], name = L(BOAT_NAMES[theme] || BOAT_NAMES.high)[+x], cost = n => Math.max(1, Math.round(n * mul));
  if (k === 'hire') return payDialog(`Charter: ${esc(name)}`, `<p class="note">Room for ${esc(B[2])}. ${money(cost(B[1]))} a day.</p><label>How many days?<input name="days" type="number" min="1" max="999" value="${Math.max(1, ...lanesOf(world, p).map(l => Math.ceil(l.mi / PACE.sea)))}" required></label>`, v => cost(B[1]) * clamp(parseInt(v.days) || 1, 1, 999), 'Pay', (c, v) => { const n = clamp(parseInt(v.days) || 1, 1, 999); pay(c, `${name} for ${n} day${n > 1 ? 's' : ''}`); toast(`Chartered: ${name}, ${n} day${n > 1 ? 's' : ''}, for ${money(c)}`); });
  payDialog(`Buy: ${esc(name)}`, `<p class="note">Room for ${esc(B[2])}.</p>`, () => cost(B[0]), 'Buy it', c => { pay(c, name, () => packAdd(name, 1, `Carries ${B[2]}`, B[0])); toast(`Bought: ${name}, for ${money(c)}. It is in the stash.`); });
}
function harborClick(b) {
  if (b.dataset.sea) { seaClick(b); return true; }
  if (!b.dataset.harbor) return false; const p = world.byId.get(b.dataset.harbor), s = p && getCity(world, p).shops.find(q => q.harbor);
  if (s) { openTown(p, s.id, true); map.flyTo(p.x + s.at[0], p.y + s.at[1], 1100); } else if (p) { openPoi(p); visit(p); } return true;
}
