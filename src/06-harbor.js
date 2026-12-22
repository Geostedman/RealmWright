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
