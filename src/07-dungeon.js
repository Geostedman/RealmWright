// ---------- dungeons: layouts and what lives in them ----------
// Grid cells are 5 ft. cell: 0 rock, 1 floor, 2 corridor, 3 water (walkable, drawn wet)

const ROOM_KINDS = {
  dungeon: L('Guard post|Cell block|Armoury|Torture chamber|Store room|Barracks|Great hall|Warden\'s office|Kitchen|Flooded room|Collapsed hall|Trophy room'),
  crypt: L('Antechamber|Ossuary|Hall of urns|Embalming room|Family vault|Chapel of rest|Sarcophagus chamber|Mourners\' hall|Robbed tomb|Guardian hall|Bone pit'),
  ruin: L('Broken gatehouse|Roofless hall|Overgrown court|Library of rot|Servants\' rooms|Cellar|Burnt gallery|Old solar|Well room|Scavenger nest|Chapel ruin'),
  temple: L('Narthex|Hall of pillars|Pool of visions|Cells of the faithful|Sacristy|Scriptorium|Idol chamber|Offering hall|Choir|Hidden shrine|Ritual floor'),
  tower: L('Entry hall|Guard room|Kitchen|Library|Workshop|Bedchamber|Observatory|Menagerie|Summoning floor|Treasury|Laboratory'),
  cave: L('Dripping cavern|Fungus garden|Narrow squeeze|Bone heap|Underground pool|Echoing vault|Crystal pocket|Bat roost|Muddy den|Ledge above the dark'),
  mine: L('Lift head|Ore face|Cart junction|Powder store|Collapsed drift|Miners\' mess|Flooded shaft|Timbered gallery|Foreman\'s nook|Strange seam'),
  lair: L('Gnawed threshold|Larder|Nest|Moulting ground|Trophy ledge|Deep pool|Claw-marked hall|Egg chamber|Hoard cave|Sleeping hollow'),
  field: L('Approach|Lookout|Centre|Hidden hollow|Far side|High ground|Trampled clearing')
};
const ROOM_SIGHTS = L('Scratch marks count the days along one wall.|The dust here has been swept recently.|A cold draught comes from a crack in the floor.|Someone has drawn a rough map of this level in chalk. It is wrong.|The floor slopes gently towards one corner.|Every object in the room has been turned to face the wall.|It smells of vinegar and old smoke.|Water drips in an almost musical rhythm.|A half-eaten meal is still warm.|Names are carved here, and the last is fresh.|The ceiling is lower than it should be.|A broken lantern still flickers now and then.|Footprints lead in. None lead out.|Faint voices can be heard from the next room, until you listen.|A neat pile of teeth sits in an alcove.|Thick roots have pushed through the stonework.');
const FIELD_SIGHTS = L('The grass is pressed flat in a wide circle.|Birds go quiet as you come close.|Footprints lead in. None lead out.|Someone has hung small bells in the branches.|A cooking fire here is still warm.|The wind drops, though the trees keep moving.|A boot stands upright with nobody near it.|Old rope marks scar the tallest tree.|There is a clear view of anyone coming.|A shallow grave has been dug and left empty.');
const FIELD_TRAPS = L('Snare loop under the leaves|Covered pit with sharpened stakes|Tripwire tied to a string of tin cups|Deadfall log on a frayed rope|Net hidden in the branches|Bear trap under loose earth');
// who belongs where, matched against monster names
const FOLK = {
  crypt: /skelet|corpse|ghoul|wight|dead|draugr|vampire|lich|banshee|ghost|bone|drowned|barrow|robber|crew|leech|rat|mummy|scarab/i,
  camp: /bandit|cultist|raider|pirate|thug|scavenger|goblin|orc|hobgoblin|cutthroat|marine|berserker|robber|gunner|engineer|hunter|knight|deckhand|rogue|witch|jarl|chieftain|captain|admiral/i,
  battlefield: /skelet|corpse|ghoul|dead|draugr|ghost|crow|golem|automaton|construct|knight|rider|wolf|valkyrie|crew|drowned/i,
  lair: /spider|bear|wolf|troll|wyvern|dragon|giant|crab|serpent|worm|hydra|kraken|linnorm|hound|rat|eater|stalker|beast|thing|crocodile|constrictor|leech|jotun|scorpion/i
};
const TRAPS = L('Pit under a false floor, 10 ft deep|Darts from the wall when the third tile is pressed|Swinging blade at neck height|Net drop that rings a bell|Sleeping gas from the keyhole|Door that locks behind the last person in|Tripwire tied to a stack of shields|Floor that tips towards a spiked trench|Glyph that shouts for the guards|Ceiling that lowers, slowly');
// what each trap asks for, and what happens to whoever fails. {d} is damage for the party's level
const TRAP_ROLLS = {
  'Snare loop under the leaves': ['Dexterity', 'hoisted up by one leg until cut down'],
  'Covered pit with sharpened stakes': ['Dexterity', 'falls in and takes {d} piercing damage'],
  'Tripwire tied to a string of tin cups': ['Dexterity', 'every creature nearby hears it'],
  'Deadfall log on a frayed rope': ['Dexterity', 'takes {d} bludgeoning damage and is knocked flat'],
  'Net hidden in the branches': ['Dexterity', 'tangled in the net until cut free'],
  'Bear trap under loose earth': ['Dexterity', 'takes {d} piercing damage and is stuck until it is pried open'],
  'Pit under a false floor, 10 ft deep': ['Dexterity', 'falls in and takes 1d6 bludgeoning damage'],
  'Darts from the wall when the third tile is pressed': ['Dexterity', 'takes {d} piercing damage'],
  'Swinging blade at neck height': ['Dexterity', 'takes {d} slashing damage'],
  'Net drop that rings a bell': ['Dexterity', 'tangled in the net, and the bell warns the next room'],
  'Sleeping gas from the keyhole': ['Constitution', 'falls asleep for 1 minute, or until hurt or shaken awake'],
  'Door that locks behind the last person in': ['Dexterity', 'the door shuts and the party is locked in until someone picks or breaks the lock'],
  'Tripwire tied to a stack of shields': ['Dexterity', 'the crash warns the next room'],
  'Floor that tips towards a spiked trench': ['Dexterity', 'slides in and takes {d} piercing damage'],
  'Glyph that shouts for the guards': ['Wisdom', 'the glyph shouts, and the next room comes running'],
  'Ceiling that lowers, slowly': ['Strength', 'cannot hold it up, and takes {d} bludgeoning damage each round until out of the room']
};
const TREASURE = L('a purse of {g} {c}|{g} {c} under a loose stone|a jewelled comb worth {g} {c}|two healing potions|a fine dagger that hums near danger|a sealed letter that names a traitor|a key that fits nothing here|a map to another site nearby|a cloak that stays dry|a ring worth {g} {c}|a book of spells with three pages missing|a silver idol worth {g} {c}|a locked strongbox holding {g} {c}|boots that leave no prints');
const BOSS_TREASURE = L('a hoard of {G} {c} and gems|a blade with a name and a temper|a crown that two kingdoms would fight over|{G} {c}, and the deed to a castle|a staff that remembers its last owner|a chest of {G} {c} with a very polite curse');
const FURNITURE = { dungeon: L('table|barrel|crate|brazier|bars|rubble'), crypt: L('tomb|tomb|urn|brazier|statue|rubble'), ruin: L('rubble|rubble|table|barrel|statue|tree'), temple: L('pillar|pillar|altar|brazier|statue|pool'), tower: L('table|shelf|shelf|bed|brazier|crate'), cave: L('spike|spike|rubble|shroom|bones'), mine: L('crate|cart|rubble|barrel|spike'), lair: L('bones|bones|spike|rubble|nest'), camp: L('tent|tent|fire|crate|barrel'), stones: L('menhir|menhir|rubble|tree'), wreck: L('crate|barrel|rubble|mast'), battlefield: L('bones|rubble|cart|tree|spike'), portal: L('menhir|spike|rubble|brazier') };

function genDungeon(doc, poi, level) {
  if (poi.inside) return genInside(doc, poi, level);
  const kind = PLACE_KINDS[poi.kind] ? poi.kind : 'stones', layout = PLACE_KINDS[kind].layout, base = hashStr(poi.seed + ':' + (poi.reroll || 0));
  const meta = makeRng(base), plan = poi.plan || {}, depth = layout === 'field' ? 1 : plan.floors || (layout === 'tower' ? meta.int(3, 5) : meta.int(1, 3));
  level = clamp(level || 0, 0, depth - 1);
  const r = makeRng(base + level * 7919 + 1);
  const D = { kind, layout, depth, level, size: plan.size || 'medium', busy: plan.busy == null ? 1 : plan.busy, roomy: roomyHere(), rooms: [], doors: [], items: [], shapes: [], stairs: [] };
  ({ rooms: layRooms, cave: layCave, tower: layTower, field: layField })[layout](D, r, level);
  furnish(D, r, kind);
  stock(D, doc, poi, r, kind); addExtras(D, doc, poi); addQuests(D, doc, poi);
  stageEvents(D, r, kind); lightUp(D, kind); if (tidyHere()) tidyUp(D, poi, kind); if (eraOf(world && world.T) > 6) stretchOut(D);
  // whatever lives nearby, the one in the middle of a troll bridge is the troll
  if (kind === 'trollbridge') for (const o of D.rooms) if (o.boss || o.name === ROAD.trollbridge.centre) for (const f of o.foes) { f.n = 'bridge troll'; f.c = 1; }
  return D;
}
const bySize = (D, small, medium, large) => D.size === 'small' ? small : D.size === 'large' ? large : medium;
const G = (D, x, y) => x < 0 || y < 0 || x >= D.w || y >= D.h ? 0 : D.cell[y * D.w + x];
const S = (D, x, y, v) => { if (x >= 0 && y >= 0 && x < D.w && y < D.h) D.cell[y * D.w + x] = v; };

function layRooms(D, r) {
  [D.w, D.h] = D.roomy ? bySize(D, [48, 37], [72, 52], [98, 70]) : bySize(D, [32, 25], [46, 34], [64, 46]); D.cell = new Uint8Array(D.w * D.h); D.own = new Int16Array(D.w * D.h).fill(-1);
  const want = r.int(...bySize(D, [5, 6], [9, 13], [17, 21]));
  for (let k = 0; k < bySize(D, 500, 500, 1500) && D.rooms.length < want; k++) {
    const round = r.chance(.16); const more = D.roomy ? 3 : 0, gap = D.roomy ? 4 : 2; let w = r.int(4 + more, 10 + more), h = r.int(4 + more, 8 + more); if (round) w = h = r.pick(D.roomy ? [9, 11, 11] : [5, 7, 9]);
    const x = r.int(2, D.w - w - 3), y = r.int(2, D.h - h - 3);
    if (D.rooms.some(o => x < o.x + o.w + gap && x + w + gap > o.x && y < o.y + o.h + gap && y + h + gap > o.y)) continue;
    const id = D.rooms.length, room = { x, y, w, h, round, cells: [], cx: x + w / 2, cy: y + h / 2 };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (round && dist(i + .5, j + .5, w / 2, h / 2) > w / 2 - .1) continue;
      S(D, x + i, y + j, 1); D.own[(y + j) * D.w + x + i] = id; room.cells.push([x + i, y + j]);
    }
    D.rooms.push(room); D.shapes.push(round ? { c: [room.cx, room.cy, w / 2] } : { r: [x, y, w, h] });
  }
  const n = D.rooms.length, es = [], root = D.rooms.map((_, i) => i), find = i => root[i] === i ? i : find(root[i]);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) es.push([dist(D.rooms[i].cx, D.rooms[i].cy, D.rooms[j].cx, D.rooms[j].cy), i, j]);
  es.sort((a, b) => a[0] - b[0]); D.links = D.rooms.map(() => []);
  for (const [d, i, j] of es) { const a = find(i), b = find(j); if (a !== b || (d < (D.roomy ? 21 : 15) && r.chance(.22))) { root[a] = b; if (dig(D, r, i, j)) { D.links[i].push(j); D.links[j].push(i); } } }
  if (D.roomy) wideHalls(D);
  const deg1 = D.doors.filter(d => d.t === 'door'); deg1.forEach(d => { const v = r(); if (v < .1) d.t = 'locked'; else if (v < .18) d.t = 'secret'; else if (v < .25) d.t = 'gate'; else if (v < .4) d.t = 'open'; });
  orderRooms(D, r, true);
}
// carve a corridor that prefers straight lines and existing passages
function dig(D, r, a, b) {
  const A = D.rooms[a], Z = D.rooms[b], W = D.w, N = W * D.h;
  const s = Math.floor(A.cy) * W + Math.floor(A.cx), g = Math.floor(Z.cy) * W + Math.floor(Z.cx);
  const cost = new Float64Array(N * 4).fill(1e9), from = new Int32Array(N * 4).fill(-1), hp = new Heap(2000); let end = -1;
  for (let d = 0; d < 4; d++) { cost[s * 4 + d] = 0; hp.push(0, s * 4 + d); }
  while (hp.n) {
    const st = hp.pop(), i = st >> 2, d = st & 3, x = i % W, y = (i / W) | 0; if (hp.topKey > cost[st]) continue;
    if (i === g) { end = st; break; }
    for (let e = 0; e < 4; e++) {
      const X = x + [1, 0, -1, 0][e], Y = y + [0, 1, 0, -1][e]; if (X < 1 || Y < 1 || X >= W - 1 || Y >= D.h - 1 || ((e + 2) & 3) === d && i !== s) continue;
      const j = Y * W + X, o = D.own[j];
      let c = o === a || o === b ? .3 : o >= 0 ? 14 : D.cell[j] === 2 ? .5 : 1;
      if (o < 0 && D.cell[j] !== 2) for (let q = 0; q < 4; q++) { const oo = D.own[j + [1, W, -1, -W][q]]; if (oo >= 0) c += 1.2; }
      if (e !== d) c += D.own[i] >= 0 ? .4 : 1.6;
      // leaving or entering a room diagonally looks odd: go straight through walls
      if ((D.own[i] >= 0) !== (o >= 0) && e !== d) c += 6;
      if (cost[st] + c < cost[j * 4 + e]) { cost[j * 4 + e] = cost[st] + c; from[j * 4 + e] = st; hp.push(cost[st] + c, j * 4 + e); }
    }
  }
  if (end < 0) return false;
  const path = []; for (let st = end; st >= 0; st = from[st]) path.push(st >> 2); path.reverse();
  for (let k = 0; k < path.length; k++) {
    const i = path[k]; if (!D.cell[i]) { D.cell[i] = 2; D.shapes.push({ r: [i % W, (i / W) | 0, 1, 1] }); }
    if (k) { const p = path[k - 1], inA = D.own[p] >= 0, inB = D.own[i] >= 0; if (inA !== inB) { const c = inA ? i : p, q = inA ? p : i, x = c % W, y = (c / W) | 0, v = Math.abs(c - q) === 1; if (!D.doors.some(o => Math.abs(o.x - x) + Math.abs(o.y - y) < 2 && o.room === D.own[q])) D.doors.push({ x, y, v, t: 'door', side: q > c ? 1 : 0, room: D.own[q] }); } }
  }
  return true;
}
// number rooms by distance from the entrance; the last one belongs to the boss
function orderRooms(D, r, addStairs) {
  const edge = D.rooms.map((o, i) => [Math.min(o.cx, o.cy, D.w - o.cx, D.h - o.cy), i]).sort((a, b) => a[0] - b[0]), s = edge[0][1];
  const depth = new Map([[s, 0]]), q = [s]; while (q.length) { const i = q.shift(); for (const j of D.links[i]) if (!depth.has(j)) { depth.set(j, depth.get(i) + 1); q.push(j); } }
  const ord = D.rooms.map((_, i) => i).sort((a, b) => (depth.has(a) ? depth.get(a) : 99) - (depth.has(b) ? depth.get(b) : 99) || a - b);
  const map = new Map(ord.map((o, k) => [o, k])); D.doors.forEach(d => d.room = map.get(d.room));
  D.rooms = ord.map(i => D.rooms[i]);
  if (addStairs) placeStairs(D, r);
}
function placeStairs(D, r) {
  const put = (room, dir) => { const free = room.cells.filter(c => !near(D, c[0], c[1], 1.5)); const c = free.length ? r.pick(free) : room.cells[0]; D.stairs.push({ x: c[0], y: c[1], dir }); D.items.push({ t: 'stairs', dir, x: c[0], y: c[1], above: !G(D, c[0], c[1] + 1) }); };
  put(D.rooms[0], D.level === 0 ? 'in' : 'up'); if (D.level < D.depth - 1) put(D.rooms[D.rooms.length - 1], 'down');
}
const near = (D, x, y, d) => D.items.some(i => Math.abs(i.x - x) < d && Math.abs(i.y - y) < d) || D.doors.some(i => Math.abs(i.x - x) + Math.abs(i.y - y) < 2);

function layCave(D, r) {
  [D.w, D.h] = bySize(D, [32, 25], [46, 34], [64, 46]); let W = D.w, H = D.h; const area = W * H / 1564; let c;
  for (let tries = 0; tries < 30; tries++) {
    c = new Uint8Array(W * H);
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) c[y * W + x] = r.chance(.56) ? 1 : 0;
    for (let k = 0; k < 5; k++) { const n = new Uint8Array(W * H); for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += c[(y + dy) * W + x + dx]; n[y * W + x] = s >= 5 ? 1 : 0; } c = n; }
    const cs = components(W, H, i => c[i] === 1).list.sort((a, b) => b.size - a.size); if (!cs.length) continue;
    const keep = cs.filter(q => q.size > 18).slice(0, bySize(D, 4, 6, 11)); c = new Uint8Array(W * H); keep.forEach(q => q.cells.forEach(i => c[i] = 1));
    // join the separate caverns with winding tunnels
    for (let k = 1; k < keep.length; k++) {
      let best = [1e9]; for (const i of keep[k].cells) for (let m = 0; m < k; m++) for (let q = 0; q < keep[m].cells.length; q += 2) { const j = keep[m].cells[q], d = dist(i % W, (i / W) | 0, j % W, (j / W) | 0); if (d < best[0]) best = [d, i, j]; }
      let x = best[1] % W, y = (best[1] / W) | 0; const X = best[2] % W, Y = (best[2] / W) | 0;
      while (x !== X || y !== Y) { if (y === Y || (x !== X && r.chance(.5))) x += Math.sign(X - x); else y += Math.sign(Y - y); c[y * W + x] = 1; if (r.chance(.6) && x > 2) c[y * W + x - 1] = 1; if (r.chance(.4) && y > 2) c[(y - 1) * W + x] = 1; }
    }
    const tot = c.reduce((a, b) => a + b, 0); if (tot > 420 * area && tot < 980 * area) break;
  }
  if (D.roomy) { c = wideCave(D, c); W = D.w; H = D.h; }
  D.cell = c; D.cave = true;
  // numbered areas: points spread as far apart as possible
  const open = []; for (let i = 0; i < W * H; i++) if (c[i]) { const x = i % W, y = (i / W) | 0; let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += c[(y + dy) * W + x + dx]; if (s >= 8) open.push([x, y]); }
  const pts = [open.reduce((a, b) => b[0] + b[1] * .3 < a[0] + a[1] * .3 ? b : a)], n = r.int(...bySize(D, [4, 5], [6, 9], [11, 14]));
  while (pts.length < n) { let b = null, bd = -1; for (const o of open) { const d = Math.min(...pts.map(p => dist(p[0], p[1], o[0], o[1]))); if (d > bd) { bd = d; b = o; } } if (bd < (D.roomy ? 7 : 5)) break; pts.push(b); }
  D.rooms = pts.map(p => ({ cx: p[0] + .5, cy: p[1] + .5, cells: [] }));
  for (let i = 0; i < W * H; i++) if (c[i]) { const x = i % W, y = (i / W) | 0; let b = 0, bd = 1e9; pts.forEach((p, k) => { const d = dist(p[0], p[1], x, y); if (d < bd) { bd = d; b = k; } }); D.rooms[b].cells.push([x, y]); }
  D.rooms.slice(1).sort((a, b) => dist(a.cx, a.cy, pts[0][0], pts[0][1]) - dist(b.cx, b.cy, pts[0][0], pts[0][1])).forEach((o, i) => D.rooms[i + 1] = o);
  if (r.chance(.7)) { const o = r.pick(D.rooms.slice(1)); o.cells.filter(q => dist(q[0], q[1], o.cx, o.cy) < r.range(1.6, 3.4)).forEach(q => S(D, q[0], q[1], 3)); o.wet = true; }
  placeStairs(D, r);
}

function layTower(D, r, level) {
  const R = D.roomy ? bySize(D, 11 - level * .4, 15 - level * .7, 19 - level * .7) : bySize(D, 8 - level * .4, 11 - level * .7, 14 - level * .7), c = D.roomy ? bySize(D, 14, 18, 22) : bySize(D, 11, 14, 17), gap = D.roomy ? bySize(D, [3, 4], [4, 7], [5, 8]) : bySize(D, [2, 3], [3, 5], [3, 6]); D.w = D.h = c * 2; D.cell = new Uint8Array(D.w * D.h);
  D.shapes.push({ c: [c, c, R] });
  for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) if (dist(x + .5, y + .5, c, c) < R - .25) S(D, x, y, 1);
  const top = level === D.depth - 1, vert = r.chance(.5), split = top && D.size !== 'large' ? 0 : r.int(...bySize(D, [1, 1], [1, 2], [2, 2])), off = r.int(-2, 2), wall = c + off;
  const side = (x, y) => { const u = vert ? x : y, v = vert ? y : x; if (!split) return 0; if (u === wall) return -1; if (u < wall) return 0; if (split === 2) { if (v === c) return -1; return v < c ? 1 : 2; } return 1; };
  const rooms = Array.from({ length: split + 1 }, () => ({ cells: [] })); D.inner = [];
  for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) if (G(D, x, y)) { const s = side(x, y); if (s < 0) { S(D, x, y, 0); D.inner.push([x, y]); } else rooms[s].cells.push([x, y]); }
  const open = (u, v) => { const x = vert ? u : v, y = vert ? v : u; S(D, x, y, 2); D.inner = D.inner.filter(q => q[0] !== x || q[1] !== y); return [x, y]; };
  if (split) { const p = open(wall, c - r.int(...gap)); D.doors.push({ x: p[0], y: p[1], v: vert, t: 'door', side: 1, room: 1 }); }
  if (split === 2) { const p = open(wall + r.int(...gap), c); D.doors.push({ x: p[0], y: p[1], v: !vert, t: 'door', side: 1, room: 2 }); }
  for (const o of rooms) { const m = o.cells.reduce((a, q) => [a[0] + q[0], a[1] + q[1]], [0, 0]); o.cx = m[0] / o.cells.length + .5; o.cy = m[1] / o.cells.length + .5; }
  D.rooms = rooms;
  const a = rooms[0], b = rooms[rooms.length - 1], far = (o, s) => o.cells.filter(q => dist(q[0] + .5, q[1] + .5, c, c) < R - 1.6 && !near(D, q[0], q[1], 3)).sort((p, q) => s * (p[1] - q[1]))[0] || o.cells[0];
  if (level) { const down = far(a, level % 2 ? 1 : -1); D.items.push({ t: 'stairs', dir: 'down', x: down[0], y: down[1] }); D.stairs.push({ x: down[0], y: down[1], dir: 'down' }); }
  else {
    // the ground floor has a door in the outer wall, on whichever side the first room reaches: south if it can, or else west or north
    const [dx, dy] = !split || vert && off > 0 ? [0, 1] : vert ? [-1, 0] : [0, -1]; let x = dx ? 0 : c - 1, y = dx ? c - 1 : dy > 0 ? D.h - 1 : 0; while (!G(D, x, y)) { x -= dx; y -= dy; }   // in from outside, to the first floor square
    D.doors.push({ x, y, v: !!dx, t: 'door', side: dy > 0 ? 1 : 0, room: -1 }); D.stairs.push({ x, y, dir: 'in' }); D.gate = [x, y, dx, dy];
  }
  if (!top) { const up = far(b, level % 2 ? -1 : 1); D.items.push({ t: 'stairs', dir: 'up', x: up[0], y: up[1] }); D.stairs.push({ x: up[0], y: up[1], dir: 'up' }); }
}

function layField(D, r) {
  [D.w, D.h] = D.roomy ? bySize(D, [38, 28], [50, 36], [68, 46]) : bySize(D, [30, 22], [40, 28], [56, 38]); D.cell = new Uint8Array(D.w * D.h).fill(1); D.field = true; const cx = D.w / 2, cy = D.h / 2, sx = v => Math.round(v * D.w / 40), sy = v => Math.round(v * D.h / 28);
  if (D.kind === 'wreck') { const sea = r.range(.3, .5); for (let x = 0; x < D.w; x++) { const e = Math.round(D.h * (1 - sea * .7) + Sin(x / 6 + r() * .2) * 2); for (let y = e; y < D.h; y++) S(D, x, y, 3); } D.ship = { x: cx, y: cy + 1, a: r.range(-.4, .4) }; }
  else if (isRoad(D.kind)) {
    D.road = r() * 6.283; if (onRiver(D.kind)) { let x = cx - 2; for (let y = 0; y < D.h; y++) { for (let k = 0; k < 4; k++) S(D, Math.round(x) + k, y, 3); if (Math.abs(y - cy) > 4) x = clamp(x + r.int(-1, 1), cx - 5, cx + 2); else x = cx - 2; } }
    dressRoad(D, r);
  } else if (r.chance(.6)) { let y = r.int(4, D.h - 5); for (let x = 0; x < D.w; x++) { for (let k = 0; k < 3; k++) if (dist(x, y + k, cx, cy) > 6) S(D, x, y + k, 3); y = clamp(y + r.int(-1, 1), 2, D.h - 5); } }
  if (D.kind === 'stones' || D.kind === 'portal') { const n = r.int(7, 11); for (let k = 0; k < n; k++) { const a = k / n * 6.283; D.items.push({ t: 'menhir', x: Math.round(cx + Cos(a) * 5.5), y: Math.round(cy + Sin(a) * 5.5) }); } D.items.push({ t: D.kind === 'portal' ? 'gateway' : 'altar', x: cx, y: cy }); }
  if (D.kind === 'camp') { D.items.push({ t: 'fire', x: cx, y: cy }); const n = r.int(4, 6); for (let k = 0; k < n; k++) { const a = k / n * 6.283 + r() * .3; D.items.push({ t: 'tent', x: Math.round(cx + Cos(a) * 6), y: Math.round(cy + Sin(a) * 5), big: k === 0 }); } }
  for (let k = 0; k < bySize(D, 34, 60, 115); k++) { const x = r.int(0, D.w - 1), y = r.int(0, D.h - 1); if ((D.road == null ? dist(x, y, cx, cy) > (D.roomy ? 11 : 8) : Math.abs(y + .5 - roadY(D, x)) > (D.kind === 'ambush' ? 3.2 : 4.5) + (D.roomy ? 1 : 0) && dist(x, y, cx, cy) > (D.roomy ? 7 : 5)) && G(D, x, y) === 1 && !near(D, x, y, 1.6)) D.items.push({ t: r.chance(.8) ? 'tree' : 'rubble', x, y }); }
  const pts = [[sx(5), cy], [cx, cy], [sx(r.int(26, 34)), sy(r.int(4, 8))], [sx(r.int(28, 35)), sy(r.int(18, 23))], [sx(13), sy(5)], [sx(13), sy(23)]].slice(0, r.int(...bySize(D, [2, 3], [3, 4], [5, 6])));
  D.rooms = pts.map(p => ({ cx: p[0] + .5, cy: p[1] + 2, cells: [] })); for (let y = 1; y < D.h - 1; y++) for (let x = 1; x < D.w - 1; x++) { const o = D.rooms.find(q => dist(q.cx, q.cy, x, y) < 5.5); if (o && G(D, x, y) === 1) o.cells.push([x, y]); }
  // the centre is where the trouble is
  const c = D.rooms.splice(1, 1)[0]; D.rooms.push(c);
}

function furnish(D, r, kind) {
  const set = FURNITURE[kind];
  D.rooms.forEach((o, k) => {
    if (k === D.rooms.length - 1 && D.layout === 'rooms') { o.boss = true; D.items.push({ t: kind === 'crypt' ? 'tomb' : kind === 'temple' ? 'altar' : 'throne', x: Math.floor(o.cx), y: Math.floor(o.y + 1) }); }
    if (D.layout === 'rooms' && !o.round && o.w >= 7 && o.h >= 6 && r.chance(.5)) for (let x = o.x + 1; x < o.x + o.w - 1; x += D.roomy ? 3 : 2) for (const y of [o.y + 1, o.y + o.h - 2]) if (!near(D, x, y, 1)) D.items.push({ t: 'pillar', x, y });
    const n = Math.min(6, Math.round(o.cells.length / ((D.field ? 22 : 13) * (D.roomy ? 1.7 : 1))) + r.int(0, 1));
    for (let q = 0, tries = 0; q < n && tries < 40; tries++) {
      const c = r.pick(o.cells); if (!c || near(D, c[0], c[1], 1.1) || dist(c[0] + .5, c[1] + .5, o.cx, o.cy) < 1.3 || G(D, c[0], c[1]) !== 1) continue;
      D.items.push({ t: r.pick(set), x: c[0], y: c[1], rot: r.int(0, 3) }); q++;
    }
  });
  D.items.forEach(i => { if (i.rot == null) i.rot = 0; i.v = r.int(0, 3); });
}

// spare names for the biggest maps
const MORE_ROOMS = L('Side passage|Empty chamber|Long gallery|Low chamber|Old camp|Crossing|Sunken floor|Quiet corner|Blocked stair|Forgotten store');
const MORE_AREAS = L('Old path|Thicket|Rocky rise|Quiet corner');

const trapFor = (name, dc, level) => { const [save, fail] = TRAP_ROLLS[name]; return { name, spot: dc, save, dc: dc + 1, fail: fail.replace('{d}', level < 5 ? '1d10' : level < 11 ? '2d10' : '4d10') }; };
function stock(D, doc, poi, r, kind) {
  const theme = doc.params.theme, t = THEMES[theme], party = doc.party || { level: 3, size: 4 }, hab = D.layout === 'cave' ? 'c' : D.layout === 'field' ? 'w' : 'u';
  // names and places come from the seed; only the numbers follow the party's level
  const field = D.layout === 'field', names = r.shuffle((ROAD[kind] ? ROAD_AREAS : ROOM_KINDS[field ? 'field' : kind] || ROOM_KINDS.dungeon).slice()).filter(n => field ? !/Approach|Centre/.test(n) : !(D.cave && /pool|flooded/i.test(n))), sights = r.shuffle((ROAD[kind] ? ROAD_SIGHTS : field ? FIELD_SIGHTS : ROOM_SIGHTS).slice()), prizes = { a: r.shuffle(TREASURE.slice()), b: r.shuffle(BOSS_TREASURE.slice()) };
  if (D.rooms.length > names.length && D.size === 'large') names.push(...r.shuffle((field ? MORE_AREAS : MORE_ROOMS).slice()));
  const road = ROAD[kind], wild = t.mon.filter(m => m.h.includes(hab)), folk = road && FOLK[kind] ? wild.filter(m => FOLK[kind].test(m.n)) : [], pool = folk.length ? folk : wild, tier = clamp(Math.ceil(party.level / 4), 1, 5), last = D.level === D.depth - 1 || D.layout === 'field';
  const gold = () => Math.round(r.range(8, 30) * (1 + party.level * 1.4)) , monster = (tt, roll) => { for (let d = 0; d < 5; d++) { let c = pool.filter(m => m.t === clamp(tt - d, 1, 5)); const own = FOLK[kind] ? c.filter(m => FOLK[kind].test(m.n)) : []; if (own.length) c = own; if (c.length) return c[Math.floor(roll * c.length)]; } return pool[0]; };
  const loot = (list, k) => list[k % list.length].replace('{g}', gold()).replace('{G}', Math.round(gold() * 14 / 10) * 10).replace('{c}', t.coin);
  const spot = o => { for (let k = 0; k < 30; k++) { const c = r.pick(o.cells); if (c && !near(D, c[0], c[1], 1) && dist(c[0] + .5, c[1] + .5, o.cx, o.cy) > 1.2 && G(D, c[0], c[1])) return c; } return o.cells[0] || [Math.floor(o.cx), Math.floor(o.cy)]; };
  D.rooms.forEach((o, k) => {
    o.n = k + 1; const boss = k === D.rooms.length - 1 && last; o.boss = boss;
    o.name = boss && D.layout !== 'field' ? r.pick(['The inner sanctum', 'The last chamber', 'The seat of power', 'The bottom of it all']) : k === 0 && D.level === 0 && D.layout !== 'field' ? 'Entrance' : field ? (k === 0 ? (road ? 'The road in' : 'Approach') : boss ? (road ? road.centre : 'Centre') : names[k % names.length]) : o.wet ? (kind === 'mine' ? 'Flooded shaft' : 'Underground pool') : names[k % names.length];
    if (/Flooded room|Pool of visions/.test(o.name)) o.cells.forEach(c => { if (!o.w || dist(c[0] + .5, c[1] + .5, o.cx, o.cy) < Math.min(o.w, o.h) * .42) S(D, c[0], c[1], 3); });
    o.sight = sights[k % sights.length]; o.foes = [];
    const roll = r(), r1 = r(), r2 = r(), trapRoll = r(), lootRoll = r(), trap = r.pick(field ? FIELD_TRAPS : TRAPS), dc = 10 + r.int(0, 3) + Math.floor(party.level / 4);
    if (road && !road.fight && boss) o.npc = roadNpc(kind, theme, r);
    else if (road && road.fight === 'gang' && boss) { const m = monster(tier, r1); o.foes.push({ n: leaderName(m.n), c: 1, lead: 'gang', t: m.t }, { n: m.n, t: m.t, c: Math.max(2, Math.round(party.size * (.7 + r2 * .5))) }); o.threat = 'Hard'; }
    else if (boss) { const m = monster(Math.min(5, road ? tier : tier + 1), r1), g = monster(Math.max(1, tier - 1), r2); o.foes.push({ n: m.n, c: 1, lead: road ? 'road' : 'boss', t: m.t }); if (g !== m) o.foes.push({ n: g.n, t: g.t, c: Math.max(1, Math.round(party.size * .7)) }); o.threat = road ? 'Hard' : 'Deadly'; }
    else if (roll < .55 * D.busy * (road && !road.fight ? .4 : 1) && !(k === 0 && roll > .25 * D.busy)) {
      const tt = clamp(tier + (r2 < .3 ? -1 : 0), 1, 5), m = monster(tt, r1), step = (party.level - (m.t - 1) * 4) / 4, n = clamp(Math.round(party.size * (.35 + .6 * step) * (.7 + r2 * .6)), 1, 8);
      o.foes.push({ n: m.n, c: n, t: m.t }); const load = n / party.size / (.35 + .6 * step); o.threat = load > 1.1 ? 'Hard' : load > .75 ? 'Fair' : 'Easy';
    }
    const isLootRoom = LOOT_ROOM_RE.test(o.name);
    if (trapRoll < Math.min(.6, .2 * D.busy) && k && (!road || road.fight === 'gang')) { const c = spot(o); o.trap = trapFor(trap, dc, party.level); D.items.push({ t: 'trap', gm: 1, x: c[0], y: c[1], rot: 0, v: 0, room: k, trapKind: trapKindOf(trap) }); }
    if (boss || isLootRoom || lootRoll < .42) {
      const c = chestSpot(D, o, r), big = !!(boss || /treasury|hoard|vault|reliquary/i.test(o.name));
      o.loot = loot((boss || /treasury|hoard|vault/i.test(o.name)) && !road ? prizes.b : prizes.a, k + D.level * 3);
      D.items.push({ t: 'chest', x: c[0], y: c[1], rot: 0, v: 0, room: k, big });
      if (/treasury|hoard|vault/i.test(o.name) && o.cells.length >= 16) {
        const c2 = chestSpot(D, o, r);
        if (c2 && (c2[0] !== c[0] || c2[1] !== c[1])) D.items.push({ t: 'chest', x: c2[0], y: c2[1], rot: 0, v: 1, room: k });
      }
    } else loot(prizes.a, k);
    if (o.foes.length) { const c = spot(o); o.mark = c; }
  });
}

const LOOT_ROOM_RE = /treasury|hoard|vault|trophy|offering|reliquary|armoury|strongbox|store\s*room|powder\s*store/i;
function trapKindOf(name) {
  if (/pit|trench|floor/i.test(name)) return 'pit';
  if (/tripwire|snare|bell|net|rope|cup|shield/i.test(name)) return 'tripwire';
  if (/dart|blade|bear/i.test(name)) return 'dart';
  return 'glyph';
}
const nearCell = (D, x, y, d) => D.items.some(i => Math.abs(i.x - x) < d && Math.abs(i.y - y) < d) || D.doors.some(i => Math.abs(i.x - x) + Math.abs(i.y - y) < 2) || D.stairs.some(i => Math.abs(i.x - x) + Math.abs(i.y - y) < 2) || tidyUnder(D, x, y);
function chestSpot(D, o, r) {
  const dry = o.cells.filter(c => G(D, c[0], c[1]) === 1 && !nearCell(D, c[0], c[1], 1));
  const pool = dry.length ? dry : o.cells.filter(c => G(D, c[0], c[1]) === 1 && !D.items.some(i => i.x === c[0] && i.y === c[1]));
  if (!pool.length) return o.cells[0] || [Math.floor(o.cx), Math.floor(o.cy)];
  // Prefer alcove/wall-adjacent floor tiles away from room number badge
  const scored = pool.map(c => {
    let wall = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!G(D, c[0] + dx, c[1] + dy)) wall++;
    const cd = dist(c[0] + .5, c[1] + .5, o.cx, o.cy);
    return { c, score: (D.field ? 0 : wall * 2.2) + (cd > 1.15 ? 2 : -2) + r() * .8 };
  }).sort((a, b) => b.score - a.score);
  return scored[0].c;
}
function eventSpot(D, o, r, prefer) {
  const dry = o.cells.filter(c => G(D, c[0], c[1]) === 1 && !nearCell(D, c[0], c[1], 1));
  if (!dry.length) return null;
  const scored = dry.map(c => {
    let wall = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!G(D, c[0] + dx, c[1] + dy)) wall++;
    const cd = dist(c[0] + .5, c[1] + .5, o.cx, o.cy);
    let sc = r() * 1.1 + (cd > 1.1 ? 1.5 : -2.5);
    if (prefer === 'wall') sc += wall * 2.4;
    else if (prefer === 'center') sc += Math.max(0, 3 - Math.abs(cd - 1.6));
    else if (prefer === 'door') {
      const dd = D.doors.length ? Math.min(...D.doors.map(d => dist(c[0], c[1], d.x, d.y))) : 4;
      sc += dd >= 1.8 && dd <= 4 ? 3 : 0;
    }
    return { c, sc };
  }).sort((a, b) => b.sc - a.sc);
  return scored[0].c;
}
// Draw out each chamber's event visually with hand-inked storytelling props & guaranteed loot chests
function stageEvents(D, r, kind) {
  const addProp = (o, k, t, prefer, extra) => {
    const c = eventSpot(D, o, r, prefer);
    if (!c) return null;
    const item = { t, x: c[0], y: c[1], rot: r.int(0, 3), v: r.int(0, 3), room: k, ...(extra || {}) };
    D.items.push(item);
    return item;
  };
  D.rooms.forEach((o, k) => {
    const tags = [], name = o.name || '', sight = o.sight || '';
    const hasLoot = !!(o.loot || (o.moreLoot && o.moreLoot.length) || LOOT_ROOM_RE.test(name));
    // 1. Guarantee every loot/treasure room has at least one visible treasure chest
    if (hasLoot) {
      tags.push('Treasure');
      const hasChest = D.items.some(i => i.t === 'chest' && (i.room === k || o.cells.some(c => c[0] === i.x && c[1] === i.y)));
      if (!hasChest) {
        const c = chestSpot(D, o, r);
        D.items.push({ t: 'chest', x: c[0], y: c[1], rot: 0, v: 0, room: k, big: !!(o.boss || /treasury|hoard|vault|reliquary/i.test(name)) });
      }
    }
    // 2. Boss / climax staging: dais, banners, flanking braziers or campfire
    if (o.boss) {
      tags.push(D.field ? 'Climax' : 'Boss lair');
      if (!D.field && !D.house) {
        const focal = D.items.find(i => (i.t === 'throne' || i.t === 'altar' || i.t === 'tomb') && o.cells.some(c => c[0] === i.x && c[1] === i.y));
        const dx = focal ? focal.x : Math.floor(o.cx), dy = focal ? focal.y : Math.floor(o.cy);
        if (o.cells.length >= 12) D.items.push({ t: 'dais', x: dx, y: dy, w: 3, h: 2, rot: 0, v: 0, room: k });
        addProp(o, k, 'brazier', 'center');
        addProp(o, k, 'brazier', 'center');
        addProp(o, k, 'banner', 'wall');
      } else if (D.field) {
        if (!D.items.some(i => i.t === 'fire' && dist(i.x, i.y, o.cx, o.cy) < 5)) addProp(o, k, 'fire', 'center');
        addProp(o, k, 'banner', 'center');
        if (o.foes.length) addProp(o, k, 'barricade', 'door');
      }
    }
    // 3. Shrines / rituals / crypts / temples
    if (/shrine|ritual|chapel|idol|summon|observatory|offering|sarcophagus|pool of visions|portal|stones/i.test(name) || (!o.boss && (kind === 'temple' || kind === 'stones' || kind === 'portal') && r.chance(.45))) {
      tags.push('Ritual');
      if (o.cells.length >= 14 && !D.items.some(i => i.t === 'circle' && o.cells.some(c => c[0] === i.x && c[1] === i.y))) {
        addProp(o, k, 'circle', 'center', { w: 2, h: 2 });
      }
      addProp(o, k, 'plinth', 'wall');
      if (!D.field) addProp(o, k, 'brazier', 'wall');
    }
    // 4. Guards, ambushes, camps & occupied combat chambers
    if (o.foes.length && !o.boss) {
      tags.push(/guard|barrack|watch|gate|lookout|ambush/i.test(name) ? 'Guard post' : 'Enemies');
      if (!D.house || D.ruined) addProp(o, k, 'barricade', 'door');
      if (/guard|barrack|armoury|watch|camp|mess|approach|lookout/i.test(name)) {
        addProp(o, k, D.field ? 'fire' : 'brazier', 'center');
        addProp(o, k, D.field ? 'bedroll' : 'rack', 'wall');
      }
    }
    // 5. Traps badge
    if (o.trap || (o.moreTraps && o.moreTraps.length)) tags.push('Trapped');
    // 6. Sight-driven storytelling clues right on the map
    if (/chalk|map/i.test(sight)) addProp(o, k, 'chalk', 'center');
    else if (/footprints/i.test(sight)) addProp(o, k, 'tracks', 'door');
    else if (/cooking fire|still warm|lantern/i.test(sight)) addProp(o, k, D.field ? 'fire' : 'brazier', 'center');
    else if (/teeth|grave|bone/i.test(sight)) addProp(o, k, 'bones', 'wall');
    else if (/roots/i.test(sight)) addProp(o, k, 'vines', 'wall');
    // 7. Ambient flickering wall torches in indoor chambers so encounters feel alive
    if (!D.field && !D.house && (k === 0 || o.boss || o.foes.length || r.chance(.45))) {
      if (!D.items.some(i => (i.t === 'brazier' || i.t === 'fire' || i.t === 'torch') && o.cells.some(c => c[0] === i.x && c[1] === i.y))) {
        addProp(o, k, 'torch', 'wall');
      }
    }
    o.eventTags = [...new Set(tags)];
  });
}

// ---------- light sources: torches in halls, glowing mushrooms and crystals in caves ----------
// Uses its own dice, so the rest of the map comes out the same as before.
const LIGHT_T = new Set(['fire', 'brazier', 'torch', 'hearth', 'forge', 'candles', 'glowshroom', 'crystal', 'gateway']);
function lightUp(D, kind) {
  if (D.field || (D.house && !D.cellar) || kind === 'ruin') return;
  const r = makeRng(hashStr('lights:' + kind + ':' + D.w + 'x' + D.h + ':' + D.level + ':' + D.rooms.length));
  const has = (o, set) => D.items.some(i => set.has(i.t) && o.cells.some(c => c[0] === i.x && c[1] === i.y));
  const put = (o, k, t, prefer) => { const c = eventSpot(D, o, r, prefer); if (c) D.items.push({ t, x: c[0], y: c[1], rot: 0, v: r.int(0, 3), room: k }); };
  D.rooms.forEach((o, k) => {
    if (D.cave && kind !== 'mine') {
      // caves glow: clumps of luminous mushrooms along the walls, crystals in some hollows
      const crystals = /crystal/i.test(o.name || ''), n = crystals ? 1 : clamp(Math.round(o.cells.length / 34), 1, 4);
      if (kind !== 'lair' || r.chance(.6)) for (let q = 0; q < n; q++) if (r.chance(.8)) put(o, k, 'glowshroom', 'wall');
      if (crystals) for (let q = 0; q < 3; q++) put(o, k, 'crystal', 'wall');
      else if (r.chance(.28)) put(o, k, 'crystal', 'wall');
    } else if (D.cave) {
      // mines are worked by people, so they keep torches lit
      if (!has(o, LIGHT_T)) for (let q = clamp(Math.round(o.cells.length / 110), 1, 2); q > 0; q--) put(o, k, 'torch', 'wall');
      if (r.chance(.3)) put(o, k, 'glowshroom', 'wall');
    } else if (!has(o, LIGHT_T) && r.chance(.72)) put(o, k, kind === 'crypt' && r.chance(.55) ? 'candles' : 'torch', 'wall');
  });
  if (D.cave) return;
  // sconces now and then along the corridors
  const inRoom = new Set(); for (const o of D.rooms) for (const c of o.cells) inRoom.add(c[0] + ',' + c[1]);
  const spots = [];
  for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) {
    if (G(D, x, y) !== 1 || inRoom.has(x + ',' + y) || D.items.some(i => i.x === x && i.y === y) || D.doors.some(d => Math.abs(d.x - x) + Math.abs(d.y - y) < 2)) continue;
    if (!G(D, x + 1, y) + !G(D, x - 1, y) + !G(D, x, y + 1) + !G(D, x, y - 1) >= 2) spots.push([x, y]);
  }
  const lit = [];
  for (const c of r.shuffle(spots)) if (!lit.some(q => Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) < 9) && r.chance(.7)) { lit.push(c); D.items.push({ t: 'torch', x: c[0], y: c[1], rot: 0, v: 0 }); }
}

// Smart tactical enemy spawn tokens for every chamber that has enemies
const RANGED_FOE_RE = /arch|bow|mage|witch|priest|cultist|gunner|wizard|shaman|caster|sling|dart|sniper|warlock|sorcer|necromanc|seer|alchem/i;
function foeShortCode(name) {
  const words = name.replace(/[^a-z0-9 ]/gi, '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 'E';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}
function spawnEnemyTokens(D, party) {
  const tokens = [], taken = new Set(), blocked = new Set();
  const key = (x, y) => x + ',' + y;
  const BLOCK_T = new Set(['pillar', 'column', 'chest', 'altar', 'throne', 'tomb', 'tree', 'fire', 'brazier', 'stairs', 'trap', 'menhir', 'gateway', 'statue', 'tent', 'wagon', 'log', 'barricade', 'plinth', 'forge', 'anvil', 'counter', 'bed', 'wardrobe']);
  for (const i of D.items) { const long = LONG_T.test(i.t) && longOf(i) > 1; if (BLOCK_T.has(i.t)) blocked.add(key(i.x, i.y)); if (long) for (const e of [-.5, .5]) blocked.add(key(i.x + (i.w > 1 ? e : 0), i.y + (i.h > 1 ? e : 0))); }
  tidyBlock(D, blocked);
  D.rooms.forEach((o, roomIdx) => {
    if (!o.foes || !o.foes.length) return;
    const r = makeRng(hashStr((o.name || '') + ':' + roomIdx + ':' + D.w + ':' + D.level));
    const dry = o.cells.filter(c => (G(D, c[0], c[1]) === 1 || G(D, c[0], c[1]) === 2) && !blocked.has(key(c[0], c[1])));
    const fallback = o.cells.filter(c => G(D, c[0], c[1]) > 0);
    const doors = D.doors.filter(d => d.room === roomIdx || dist(d.x, d.y, o.cx, o.cy) < 7);
    const cover = D.items.filter(i => (i.t === 'barricade' || i.t === 'pillar' || i.t === 'table' || i.t === 'crate' || i.t === 'rubble') && o.cells.some(c => c[0] === i.x && c[1] === i.y));
    const focal = D.items.find(i => (i.t === 'throne' || i.t === 'altar' || i.t === 'tomb' || i.t === 'dais') && o.cells.some(c => c[0] === Math.floor(i.x) && c[1] === Math.floor(i.y)));
    o.foes.forEach((f, fi) => {
      const b = statBlock(f, party);
      const isBoss = !!(f.lead === 'boss' || f.lead === 'gang' || f.lead === 'road' || (o.boss && fi === 0 && f.c === 1));
      const isRanged = !isBoss && (RANGED_FOE_RE.test(f.n) || b.attacks.some(a => /ranged/i.test(a.how)));
      const role = isBoss ? 'boss' : isRanged ? 'ranged' : 'melee';
      const code = foeShortCode(f.n);
      const count = clamp(f.c || 1, 1, 16);
      for (let m = 0; m < count; m++) {
        const pool = dry.filter(c => !taken.has(key(c[0], c[1])));
        const cand = pool.length ? pool : fallback.filter(c => !taken.has(key(c[0], c[1])));
        let chosen = null;
        if (cand.length) {
          chosen = cand.map(c => {
            const cx = c[0] + .5, cy = c[1] + .5;
            const dDoor = doors.length ? Math.min(...doors.map(d => dist(cx, cy, d.x + .5, d.y + .5))) : 4;
            const dCenter = dist(cx, cy, o.cx, o.cy);
            const dFocal = focal ? dist(cx, cy, focal.x + .5, focal.y + .5) : dCenter;
            const dCover = cover.length ? Math.min(...cover.map(v => dist(cx, cy, v.x + .5, v.y + .5))) : 3;
            let sc = r() * .9;
            if (dCenter < .75) sc -= 1.5;
            if (role === 'boss') sc += (focal ? Math.max(0, 4 - dFocal) * 2.2 : dDoor * .9) + (dCenter < 2.5 ? 1.5 : 0);
            else if (role === 'ranged') sc += dDoor * .7 + (dCover <= 1.8 ? 2.4 : 0);
            else sc += (doors.length ? Math.max(0, 5 - Math.abs(dDoor - 2.6)) * .9 : Math.max(0, 4 - dCenter) * .7);
            return { c, sc };
          }).sort((a, b) => b.sc - a.sc)[0].c;
        } else {
          chosen = [Math.floor(o.cx), Math.floor(o.cy)];
        }
        taken.add(key(chosen[0], chosen[1]));
        tokens.push({
          id: 'tok_' + roomIdx + '_' + fi + '_' + m, group: roomIdx + '_' + fi, init: parseInt(b.init.replace('−', '-')) || 0,
          room: roomIdx,
          roomName: o.name,
          name: cap1(f.n),
          short: count > 1 ? code + (m + 1) : code,
          num: count > 1 ? m + 1 : 0,
          role,
          x: chosen[0] + .5,
          y: chosen[1] + .5,
          spawnX: chosen[0] + .5,
          spawnY: chosen[1] + .5,
          hp: b.hp,
          maxHp: b.hp,
          ac: b.ac,
          dead: false
        });
      }
    });
  });
  return tokens;
}
const plural = (n, c) => c === 1 ? n : /swarm$|pack$|flock$|crew$/.test(n) ? n + 's' : /(s|x|ch|sh)$/.test(n) ? n + 'es' : /man$/.test(n) ? n.replace(/man$/, 'men') : /wolf$/.test(n) ? n.replace(/wolf$/, 'wolves') : /thief$/.test(n) ? n.replace(/f$/, 'ves') : n + 's';

// ---------- how long a place takes to play, as 1-5 clocks ----------
const LENGTHS = ['', 'A quick stop, about an hour', 'Half an evening, about 2 hours', 'A full evening, 3 to 4 hours', 'A long one, about 2 evenings', 'An expedition, 3 evenings or more'];
const lengthCache = new Map();
const lengthKey = (doc, poi) => [poi.seed, poi.reroll || 0, poi.kind, doc.params.theme, JSON.stringify(poi.plan || 0), JSON.stringify(poi.extras || 0), JSON.stringify(poi.quests || 0)].join();
const lengthKnown = (doc, poi) => !!poi.clocks || lengthCache.has(lengthKey(doc, poi));
function placeClocks(doc, poi) {
  if (!PLACE_KINDS[poi.kind]) return 0;
  if (poi.clocks) return poi.clocks;             // the storyteller's own estimate wins
  const key = lengthKey(doc, poi);
  if (!lengthCache.has(key)) {
    // minutes at the table: looking around, fighting, and fiddling with traps
    let min = 0, depth = 1;
    for (let l = 0; l < depth; l++) {
      const D = genDungeon(doc, poi, l); depth = D.depth;
      for (const o of D.rooms) min += 5 + (o.foes.length ? (o.boss ? 45 : 25) : o.npc ? 20 : 0) + (o.trap ? 10 : 0) + (o.moreTraps ? o.moreTraps.length * 10 : 0);
    }
    lengthCache.set(key, min <= 75 ? 1 : min <= 150 ? 2 : min <= 270 ? 3 : min <= 480 ? 4 : 5);
  }
  return lengthCache.get(key);
}

// ---------- a new layout to order ----------
const SIZES = { small: 'Small', medium: 'Medium', large: 'Large' };
// Average rooms on a floor, used to guess which settings are worth trying first
const AVG_ROOMS = { rooms: { small: 5.5, medium: 10.5, large: 18 }, cave: { small: 4.5, medium: 7.5, large: 12.5 }, tower: { small: 1.6, medium: 2.1, large: 3 }, field: { small: 2.5, medium: 3.5, large: 5.5 } };
// want: { floors, clocks, size }, where 0 or '' means any. Floors and size are always met; the
// length is met by choosing whatever was left open, then by having more or fewer fights and traps.
// Returns the settings for the new layout and the length it really came to.
function planLayout(doc, poi, want) {
  const layout = PLACE_KINDS[poi.kind].layout, r = makeRng((Math.random() * 2e9) | 0), avg = AVG_ROOMS[layout];
  const floors = layout === 'field' ? [1] : want.floors ? [want.floors] : want.clocks ? [1, 2, 3, 4, 5] : [0], sizes = want.size ? [want.size] : Object.keys(SIZES);
  const aim = [0, 60, 112, 205, 365, 600][want.clocks || 0], tries = [];
  for (const f of floors) for (const size of sizes) for (const busy of want.clocks ? [0, .35, .65, 1, 1.35, 1.8, 3] : [1]) {
    const min = f * avg[size] * (5 + 25 * Math.min(1, .55 * busy) + 10 * Math.min(.6, .2 * busy)) + 25;
    tries.push({ plan: { floors: f, size, busy, want }, score: want.clocks ? (want.clocks === 5 && min > aim ? .15 : 1) * Math.abs(Math.log(min / aim)) + Math.abs(busy - 1) * .3 + r() * .2 : r() });   // 5 clocks has no upper limit
  }
  tries.sort((a, b) => a.score - b.score);
  let best = null; const stop = performance.now() + 1500;
  for (let k = 0; k < 40 && (!best || performance.now() < stop); k++) {
    const q = { ...poi, extras: undefined, clocks: 0, plan: tries[k % Math.min(tries.length, 14)].plan, reroll: (poi.reroll || 0) + 1 + k }, n = placeClocks(doc, q), off = want.clocks ? Math.abs(n - want.clocks) : 0;
    if (!best || off < best.off) best = { off, clocks: n, plan: q.plan, reroll: q.reroll }; if (!off) break;
  }
  return best;
}
