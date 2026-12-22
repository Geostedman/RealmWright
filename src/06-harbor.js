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
function onSea(world, p) { const R = TOWN_KINDS[p.kind].r + CELL; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; if (world.T.water[cellAt(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R)] === 1) return true; } return false; }
const hasHarbor = (world, p) => !p.ruined && (lanesOf(world, p).length > 0 || p.port && p.kind !== 'village' && onSea(world, p));
const harborStamp = (world, p) => '|' + (hasHarbor(world, p) ? 'harbor' + lanesOf(world, p).map(l => l.to + ':' + Math.round(l.way[0]) + ',' + Math.round(l.way[1])) : '');

function addHarbor(world, poi, C) {
  const lanes = lanesOf(world, poi); if (!hasHarbor(world, poi) || !lanes.length && !C.piers.length) return; const theme = world.doc.params.theme, r = makeRng(poi.seed + hashStr('harbor')), who = person(theme, r, poi), size = harborSize(world, poi);
  const s = { id: 'x-harbor', harbor: size + 1, type: HARBOR_LABEL[size], purpose: lanes.length ? 'Passage across the water, and boats to charter or buy' : 'Boats to charter or buy', name: fillName(r.pick(L(size > 1 ? '{S} Harbor Office|The {A} Anchor|{S} & {N} Shipping|The {A} Tide Company' : '{S}\'s Boats|The {A} Oar|{F}\'s Landing|Rope & {N}')), theme, r, who), owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS), secret: r.pick(COMMON_SECRETS), wares: HARBOR_WARES.filter(w => w[2] <= size).map(w => [w[0], w[1]]), ...((poi.shopEdits || {})['x-harbor'] || {}) };
  if (s.gone) return;
  // in the building closest to a pier, preferring the piers that face the route
  const w = lanes.length ? lanes[0].way : [0, 0], l = Math.hypot(w[0], w[1]) || 1, u = [w[0] / l, w[1] / l], spots = C.piers.length ? C.piers.map(q => [q.x, q.y, (1 - (q.x * u[0] + q.y * u[1]) / (Math.hypot(q.x, q.y) || 1)) * C.R * .12]) : [[u[0] * C.R, u[1] * C.R, 0]];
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

// ----- shipyards: every city and capital on the sea has one, on a clear stretch of shore. Only plain houses make room -----
const YARD_WARES = [['Barrel of pitch', 2], ['Ship timber, one cartload', 8], ['Scrape and tar a hull', 30], ['Carved figurehead', 35], ['Patch a hole below the waterline', 45], ['New mast and rigging', 120]];
function addShipyard(world, poi, C, wet, river) {
  const e = (poi.shopEdits || {})['x-yard'] || {}; if (e.gone || poi.ruined || !poi.port || poi.kind !== 'city' && poi.kind !== 'capital' || !onSea(world, poi)) return;
  const R = C.R, T = world.T, at = (x, y) => shoreAt(T, poi.x + x, poi.y + y, .02), kept = poi.insides || {}, solid = [C.castle && C.castle.wall, C.castle && C.castle.keep, C.temple && C.temple.p, ...C.marks.map(k => k.p), ...C.parks].filter(Boolean); let best = null;
  const lines = [...C.approach.map(a => a.pts), ...(C.walled ? [] : C.mains), ...C.bridges.map(b => [[b[0], b[1]], [b[2], b[3]]])];
  for (let k = 0; k < 140; k++) {
    const a = k / 140 * 6.2832, c = Math.cos(a), s = Math.sin(a); let d = .08; while (d < R * 1.25 && !wet(c * d, s * d)) d += .01; if (d >= R * 1.25) continue; let x = c * d, y = s * d, u = null;
    for (let n = 0; n < 2; n++) { let gx = 0, gy = 0; for (let j = 0; j < 16; j++) { const p = Math.cos(j * Math.PI / 8), q = Math.sin(j * Math.PI / 8), v = at(x + p * .04, y + q * .04) < 0 ? 1 : -1; gx += p * v; gy += q * v; } const l = Math.hypot(gx, gy); if (l < 2) { u = null; break; } u = [gx / l, gy / l]; let m = -.04; while (m < .06 && !wet(x + u[0] * m, y + u[1] * m)) m += .003; if (m >= .06 || m <= -.04) { u = null; break; } x += u[0] * m; y += u[1] * m; }
    if (!u) continue; const P = (p, q) => [x + u[0] * p - u[1] * q, y + u[1] * p + u[0] * q], inside = (v, m) => { const dx = v[0] - x, dy = v[1] - y, p = dx * u[0] + dy * u[1], q = dy * u[0] - dx * u[1]; return p > -.066 - m && p < .05 + m && Math.abs(q) < .037 + m; };
    let ok = true; for (const q of [-.034, -.017, 0, .017, .034]) for (const p of [-.064, -.045, -.028, -.016]) ok = ok && !wet(...P(p, q)) && river(...P(p, q)) > .03; for (const q of [-.024, 0, .024]) for (const p of [.018, .035, .055]) ok = ok && wet(...P(p, q)) && river(...P(p, q)) > .03; if (!ok) continue;
    if (C.wall.some(w => inside([w[0], w[1]], .008) || inside([w[2], w[3]], .008)) || solid.some(p => p.some(v => inside(v, .006)) || inPoly(p, x - u[0] * .03, y - u[1] * .03)) || C.fountain && inside(C.fountain, .03)) continue;
    if (lines.some(l => l.some((v, i) => { if (!i) return false; const w = l[i - 1], n = Math.ceil(dist(v[0], v[1], w[0], w[1]) / .012) || 1; for (let j = 0; j <= n; j++) if (inside([lerp(w[0], v[0], j / n), lerp(w[1], v[1], j / n)], .012)) return true; return false; }))) continue;
    const houses = C.buildings.filter(b => dist(b.m[0], b.m[1], x, y) < .14 && (inside(b.m, .002) || b.p.some(v => inside(v, .002)))); if (houses.some(b => b.shop || b.home || kept[houseRef(b)])) continue;
    const piers = C.piers.filter(p => [0, .5, 1].some(t => inside([lerp(p.x, p.x2, t), lerp(p.y, p.y2, t)], .02))); if (piers.length && C.piers.length - piers.length < 2) continue;
    const cost = houses.length + piers.length * 5; if (!best || cost < best.cost) best = { cost, houses, piers, x, y, u };
  }
  if (!best) return; C.buildings = C.buildings.filter(b => !best.houses.includes(b)); C.piers = C.piers.filter(p => !best.piers.includes(p)); C.yard = { x: best.x, y: best.y, u: best.u };
  const theme = world.doc.params.theme, r = makeRng(poi.seed + hashStr('shipyard')), who = person(theme, r, poi), names = L(BOAT_NAMES[theme] || BOAT_NAMES.high), mid = [best.x - best.u[0] * .05, best.y - best.u[1] * .05];
  const s = { id: 'x-yard', yard: 1, type: 'Shipyard', purpose: 'Ships built to order, and damaged ones mended', name: fillName(r.pick(L('{S} & {N} Shipyard|The {A} Keel|{S}\'s Slipway|The {A} Hull')), theme, r, who), owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS), secret: r.pick(COMMON_SECRETS), wares: [...YARD_WARES, ...[1, 2, 4, 5].slice(0, poi.kind === 'capital' ? 4 : 3).map(i => [`Built to order: ${names[i].toLowerCase()}`, Math.round(BOATS[i][0] * .9)])], ...e };
  let b = null, bd = .16; for (const q of C.buildings) if (!q.shop && !q.home) { const d = dist(q.m[0], q.m[1], mid[0], mid[1]); if (d < bd && river((q.m[0] + mid[0]) / 2, (q.m[1] + mid[1]) / 2) > .01) { bd = d; b = q; } } if (b) b.shop = s; s.at = b ? b.m : mid; C.shops.unshift(s);
}

// ----- in the town's details -----
function harborHtml(s, poi) {
  if (!s.harbor) return ''; const size = s.harbor - 1, theme = world.doc.params.theme, coin = THEMES[theme].coin, names = L(BOAT_NAMES[theme] || BOAT_NAMES.high), num = n => n.toLocaleString('en');
  const ways = lanesOf(world, poi).map(l => ({ ...l, q: world.byId.get(l.to) })).filter(l => l.q);
  return `${ways.map(l => { const d = l.mi / PACE.sea, fare = Math.max(1, Math.round(d * 2)); return `<div class="job"><b>Crossing to ${esc(l.q.name)}</b><p class="note">${milesText(l.mi)}, ${timeText(d)} by ship.</p><p>${l.q.ruined ? 'No regular boats, as the town is in ruins. Charter one instead.' : `${num(fare)} ${coin} a head on deck${size > 1 ? `, ${num(fare * 4)} for a cabin` : ''}${size > 0 ? `, ${num(fare * 2)} for a horse` : ''}. ${['A boat goes when enough people turn up.', 'Boats leave every few days.', 'A boat leaves most days.', 'Boats leave every day.', 'Boats leave morning and evening.'][size]}`}</p><div class="acts"><button class="btn small" data-harbor="${l.to}">Show the other side</button></div></div>`; }).join('')}
  <table class="boats"><tr><th>Boat</th><th>Charter, a day</th><th>Buy</th></tr>${BOATS.slice(0, HARBOR_BOATS[size]).map((b, i) => `<tr><td>${esc(names[i])}<span class="note">${esc(b[2])}</span></td><td>${num(b[1])} ${coin}</td><td>${num(b[0])} ${coin}</td></tr>`).join('')}</table>`;
}
// at the top of a town: where its boats go
function seaHtml(poi) {
  if (!hasHarbor(world, poi) || !getCity(world, poi).shops.some(s => s.harbor)) return ''; const to = lanesOf(world, poi).map(l => world.byId.get(l.to)).filter(Boolean);
  return `<div class="acts"><button class="btn" data-harbor="${poi.id}">${svg('anchor', 18)}${to.length ? `Boats to ${esc(to.slice(0, 2).map(q => q.name).join(' and '))}${to.length > 2 ? ' and more' : ''}` : 'Boats for hire'}</button></div>`;
}
function harborClick(b) {
  if (!b.dataset.harbor) return false; const p = world.byId.get(b.dataset.harbor), s = p && getCity(world, p).shops.find(q => q.harbor);
  if (s) { openTown(p, s.id, true); map.flyTo(p.x + s.at[0], p.y + s.at[1], 1100); } else if (p) { openPoi(p); visit(p); } return true;
}
