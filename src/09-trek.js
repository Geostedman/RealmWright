// ---------- the party on the map: travel day by day, and a world map the players uncover as they go ----------
// root.trek is where the party is: { x, y, realm, day, sday, pace, risk, sight, been, log, way }. There is one party for all realms.
//   day: days since the start, sday: day of the season, way: the journey they are on, or null
//   way.pts: [x, y, days from the start of the journey], way.at: days travelled so far, way.next: when something happens
// root.mist turns the unexplored map on. Each realm keeps what has been seen of it in doc.seen, and places only heard of in doc.rumors
ICONS.banner = 'M6 22V3 M6 4c5-3 8 3 14 0l-3 5 3 5c-6 3-9-3-14 0';
const SEASON_DAYS = 90, SEASON_ORDER = ['spring', 'summer', 'fall', 'winter'], RISKS = { none: ['Never', 0], few: ['Now and then', .05], some: ['Often', .12], many: ['Most days', .4] };
const SIGHTS = [15, 30, 60], HOME_SIGHT = 70;
const partyHere = () => feat('party') && root.trek && (root.trek.realm || '') === hereId() ? root.trek : null;
const partyOpen = () => !!$('#info .partybox') && !$('#info').hidden;
const seasonNow = () => SEASONS[root.season] ? root.season : 'summer', hourNow = () => Number.isFinite(root.time) ? root.time : NOON;

// ----- the calendar: a day on the move is eight hours, spread between eight in the morning and six in the evening -----
function calAfter(c, days) {
  let { day, sday, season, hour } = c; if (days > 0) {
    if (hour >= 18) { day++; sday++; hour = 8; } else if (hour < 8) hour = 8;
    const left = (18 - hour) / 10; if (days <= left + 1e-9) hour += days * 10; else { const t = days - left, n = Math.ceil(t - 1e-9); day += n; sday += n; hour = 8 + (t - n + 1) * 10; }
  }
  while (sday > SEASON_DAYS) { sday -= SEASON_DAYS; season = SEASON_ORDER[(SEASON_ORDER.indexOf(season) + 1) % 4]; }
  return { day, sday, season, hour: Math.min(18, Math.round(hour * 4) / 4) };
}
const calNow = t => ({ day: t.day, sday: t.sday, season: seasonNow(), hour: hourNow() });
function setCal(t, c, clock) {
  t.day = c.day; t.sday = c.sday; if (c.season === 'summer') delete root.season; else root.season = c.season; if (SEASON !== c.season) showSeason(c.season);
  if (clock) { if (c.hour === NOON) delete root.time; else root.time = c.hour; showTime(c.hour); }
}
const dayText = t => `Day ${t.sday} of ${seasonNow()}`;
function trekLog(t, text) { t.log = [...(t.log || []), { n: t.day, d: dayText(t), t: text }].slice(-80); tellTrek(text); }

// ----- where they are -----
const spotOf = (x, y) => { let b = null, bd = 1.2; for (const q of world.doc.pois) { if (gone(q)) continue; const d = dist(x, y, q.x, q.y); if (d < bd) { bd = d; b = q; } } return b; };
function whereText(t) {
  const q = spotOf(t.x, t.y); if (q) return `${isTown(q.kind) ? 'In' : 'At'} ${q.name}`; const n = nearestTown(world.doc, t.x, t.y); if (!n) return 'In the wilds';
  return `${milesText(dist(t.x, t.y, n.x, n.y))} ${compass(t.x - n.x, t.y - n.y)} of ${n.name}`;
}
function placeParty(x, y) {
  stopTrek(); change(() => {
    const t = root.trek = { day: 1, sday: 1, pace: 'foot', risk: 'some', sight: 30, been: {}, log: [], ...(root.trek || {}), x, y, realm: hereId(), way: null }; if (misty()) reveal([[x, y]], HOME_SIGHT); const q = spotOf(x, y); if (q) { if (isTown(q.kind) && !q.ruined) hearRumors(t, q); t.been = { ...t.been, [q.id]: 1 }; }
    if (!t.log.length) trekLog(t, q ? `The story begins in ${q.name}.` : 'The story begins.');
  }, { light: true, soft: true }); openParty();
}

// ----- the world the players have seen -----
const misty = () => feat('mist') && !!root.mist, seenCache = new WeakMap();
function seenOf(doc) { const s = doc.seen || '', c = seenCache.get(doc); if (c && c.s === s) return c.a; const a = readClaims(s); seenCache.set(doc, { s, a }); if (doc === world.doc) { mistVer++; mistBox = [0, 0, HW - 1, HH - 1]; } return a; }
const seenAt = (x, y, doc = world.doc) => seenOf(doc)[landCell(x, y)] === 1;
// for players: a place, or a spot, they have not found yet
const veiled = q => PLAYER && misty() && !seenAt(q.x, q.y);
function setSeen(doc, cells, v) {
  const a = seenOf(doc); let n = 0, x0 = HW, y0 = HH, x1 = 0, y1 = 0; for (const i of cells) if (a[i] !== v) { a[i] = v; n++; const x = i % HW, y = (i / HW) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (!n) return 0; const s = writeClaims(a); if (s) doc.seen = s; else delete doc.seen; seenCache.set(doc, { s: s || '', a }); mistVer++; mistBox = mistBox ? [Math.min(mistBox[0], x0), Math.min(mistBox[1], y0), Math.max(mistBox[2], x1), Math.max(mistBox[3], y1)] : [x0, y0, x1, y1]; if (map) map.dirty = true; return n;
}
const reveal = (pts, r) => setSeen(world.doc, cellsNear(pts, r), 1);
// places the party has been told about: on the grapevine, or because they took a job there
const heardOf = doc => new Set([...(doc.rumors || []), ...(doc.jobs || []).filter(j => j.state === 'taken' && j.at).map(j => j.at)]);
function hearRumors(t, p) {
  if (!misty()) return []; const known = heardOf(world.doc), n = { capital: 4, city: 3, town: 2, village: 1 }[p.kind] || 0;
  const l = world.doc.pois.filter(q => q !== p && !q.secret && !gone(q) && !known.has(q.id) && !seenAt(q.x, q.y)).map(q => ({ q, d: dist(q.x, q.y, p.x, p.y) })).filter(o => o.d < 420).sort((a, b) => a.d - b.d).slice(0, n).map(o => o.q);
  if (l.length) world.doc.rumors = [...(world.doc.rumors || []), ...l.map(q => q.id)]; return l;
}

// The unexplored part as a picture, two pixels to a cell each way: paper with faint clouds, and an uneven inked edge.
// Only the part that changed is drawn again
let mistVer = 0, mistBox = null, mistPic = null, mistNoise = null;
const MW = HW * 2, MH = HH * 2;
function cloudy() {
  if (mistNoise) return mistNoise; const rough = new Float32Array(MW * MH), cloud = new Float32Array(MW * MH);
  const at = (seed, x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash01(seed, i, j), hash01(seed, i + 1, j), a), lerp(hash01(seed, i, j + 1), hash01(seed, i + 1, j + 1), a), b); };
  for (let y = 0, k = 0; y < MH; y++) for (let x = 0; x < MW; x++, k++) { rough[k] = at(5, x / 9, y / 9) * .65 + at(6, x / 4.5, y / 4.5) * .35; cloud[k] = at(7, x / 46, y / 30) * .6 + at(8, x / 17, y / 11) * .4; }
  return mistNoise = { rough, cloud };
}
function mistSheet(doc) {
  const seen = seenOf(doc), ink = INK.ink + INK.paper; if (mistPic && mistPic.doc === doc && mistPic.ink === ink && mistPic.ver === mistVer) return mistPic;
  const same = mistPic && mistPic.doc === doc && mistPic.ink === ink && mistBox, c = mistPic ? mistPic.c : document.createElement('canvas'); if (!mistPic) { c.width = MW; c.height = MH; }
  const [x0, y0, x1, y1] = same ? [Math.max(0, mistBox[0] * 2 - 5), Math.max(0, mistBox[1] * 2 - 5), Math.min(MW - 1, mistBox[2] * 2 + 6), Math.min(MH - 1, mistBox[3] * 2 + 6)] : [0, 0, MW - 1, MH - 1], w = x1 - x0 + 1, h = y1 - y0 + 1;
  const g = c.getContext('2d', { willReadFrequently: true }), im = g.createImageData(w, h), P = rgbOf(INK.paper), I = rgbOf(INK.ink), N = cloudy();
  // how much of the ground around each corner is known, then halfway steps between
  const bw = HW + 2, bh = HH + 2, S = mistPic && same ? mistPic.soft : new Float32Array(bw * bh), get = (x, y) => seen[clamp(y, 0, HH - 1) * HW + clamp(x, 0, HW - 1)];
  const [bx0, by0, bx1, by1] = [Math.max(0, (x0 >> 1) - 1), Math.max(0, (y0 >> 1) - 1), Math.min(HW + 1, (x1 >> 1) + 2), Math.min(HH + 1, (y1 >> 1) + 2)];
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += get(x - 1 + i, y - 1 + j) * (i ? 1 : 2) * (j ? 1 : 2); S[y * bw + x] = s / 16; }
  for (let y = y0, o = 0; y <= y1; y++) for (let x = x0; x <= x1; x++, o += 4) {
    const fx = (x + .5) / 2 + .5, fy = (y + .5) / 2 + .5, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, t = fy - j, q = j * bw + i, v = lerp(lerp(S[q], S[q + 1], u), lerp(S[q + bw], S[q + bw + 1], u), t), k = y * MW + x;
    const a = 1 - smooth(.26, .72, v + (N.rough[k] - .5) * 2.6 * v * (1 - v)), tone = N.cloud[k] * .1 + 4 * a * (1 - a) * .5; for (let m = 0; m < 3; m++) im.data[o + m] = P[m] + (I[m] - P[m]) * tone; im.data[o + 3] = a * 255;
  }
  g.putImageData(im, x0, y0); mistBox = null; return mistPic = { doc, ink, ver: mistVer, c, soft: S };
}
// how well a spot is known, 0 to 1. In the tilted view the players' land lies flat until they find it, so no mountain gives itself away
function knownLand(doc) { const S = mistSheet(doc).soft, bw = HW + 2; return (x, y) => { const fx = clamp(x / HC, 0, HW - .01) + .5, fy = clamp(y / HC, 0, HH - .01) + .5, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, t = fy - j, q = j * bw + i; return smooth(.4, .8, lerp(lerp(S[q], S[q + 1], u), lerp(S[q + bw], S[q + bw + 1], u), t)); }; }
const mistStrength = () => PLAYER ? 1 : .55;   // the storyteller sees through it
function drawMist(v, g) {
  if (!misty()) return; const c = mistSheet(v.world.doc).c, a = v.toScreen(0, 0), s = v.s, W = v.w, H = v.h, k = MW / WW;
  // only the part in view: the whole picture would be far too big up close
  const x0 = Math.max(0, -a[0] / s), y0 = Math.max(0, -a[1] / s), x1 = Math.min(WW, (W - a[0]) / s), y1 = Math.min(WH, (H - a[1]) / s); if (x1 <= x0 || y1 <= y0) return;
  g.save(); g.globalAlpha = mistStrength(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, a[0] + x0 * s, a[1] + y0 * s, (x1 - x0) * s, (y1 - y0) * s); g.restore();
}
// places the players only know by name
function drawWhispers(v, g, boxes) {
  if (!misty() || !PLAYER) return; for (const q of v.world.doc.whispers || []) {
    if (seenAt(q.x, q.y)) continue; const p = v.toScreen(q.x, q.y, 0); if (p[0] < -120 || p[1] < -40 || p[0] > v.w + 120 || p[1] > v.h + 40) continue; const r = q.town ? 12 : 10, fs = q.town ? 15 : 13, w = v.measure(g, q.name, fs, 600), b = [p[0] - w / 2 - 3, p[1] - r - 2, p[0] + w / 2 + 3, p[1] + r + fs * 1.3];
    if (boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue; boxes.push(b);
    g.save(); g.globalAlpha = .75; g.strokeStyle = INK.ink; g.lineWidth = 1.8; g.setLineDash([3.5, 3.5]); g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.stroke(); g.restore();
    v.text(g, '?', p[0], p[1] + 1, { size: r * 1.5, weight: 700, hw: 0.1, alpha: .75 }); v.text(g, q.name, p[0], p[1] + r + fs * .75, { size: fs, weight: 600, style: 'italic', alpha: .75 });
  }
}

// ----- the party's banner: planted where they are, flying to the left so it never covers the place's own marker -----
function drawParty(v, g, hits) {
  const t = partyHere(); if (!t) return;
  if (t.way && !PLAYER) {   // the road ahead
    const l = t.way.pts, i = l.findIndex(p => p[2] > t.way.at); if (i > 0) for (const [c, w, d] of [[INK.paper, 6, []], [INK.mark || INK.ink, 2.8, [2, 7]]]) { g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; g.lineWidth = w; g.setLineDash(d); g.beginPath(); const a = v.toScreen(t.x, t.y); g.moveTo(a[0], a[1]); for (let k = i; k < l.length; k++) { const p = v.toScreen(l[k][0], l[k][1]); g.lineTo(p[0], p[1]); } g.stroke(); g.restore(); }
  }
  const [x, y] = v.toScreen(t.x, t.y); if (x < -60 || y < -20 || x > v.w + 60 || y > v.h + 80) return; const hot = v.hover === 'party', k = hot ? 1.15 : 1, H = 50 * k, W = 30 * k, D = 21 * k;
  g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round'; g.fillStyle = INK.ink; g.globalAlpha = .28; g.beginPath(); g.ellipse(0, 0, 8, 3.4, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  const flag = () => { g.beginPath(); g.moveTo(0, -H); g.bezierCurveTo(-W * .35, -H - 5, -W * .6, -H + 5, -W, -H); g.lineTo(-W * .74, -H + D / 2); g.lineTo(-W, -H + D); g.bezierCurveTo(-W * .6, -H + D + 5, -W * .35, -H + D - 5, 0, -H + D); g.closePath(); };
  g.strokeStyle = INK.paper; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -H - 4); g.stroke(); flag(); g.lineWidth = 6; g.stroke();
  g.strokeStyle = INK.ink; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -H - 4); g.stroke(); flag(); g.fillStyle = INK.ground ? '#2f6f9f' : INK.ink; g.fill(); g.lineWidth = 2; g.stroke();
  // a star on the cloth
  g.fillStyle = INK.ground ? '#fff' : INK.paper; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = (i % 2 ? 2.5 : 6) * k; g.lineTo(-W * .38 + Math.cos(a) * r, -H + D / 2 + Math.sin(a) * r); } g.closePath(); g.fill(); g.restore();
  if (!PLAYER) hits.push({ b: [x - W - 3, y - H - 6, x + 5, y - H + D + 5], party: true });
}

// ----- planning a journey -----
function sendParty(x, y, name, id) {
  const t = root.trek; if (!t) return placeParty(x, y); if (!partyHere()) return toast('The party is in another realm. Take them through a doorway first, or move them.'); stopTrek(); bindTripMapClick(); closeInfo(); endPick();
  const a = [t.x, t.y, (spotOf(t.x, t.y) || {}).name || 'The party'], b = [x, y, name || '']; if (dist(a[0], a[1], x, y) < .3) { openParty(); return toast('The party is already there'); }
  const routes = findRoutes(world, a, b); map.trip = { a, b, routes, sel: 0, lines: routes.length ? routes[0].lines : [[a, b]], go: true, id }; map.dirty = true; renderTripCard();
}
function pickGoal() { closeInfo(); pickSpot('Click where the party is going', (x, y) => { if (!okSpot(x, y)) return false; const h = map.hitAt(map.toScreen(x, y)), q = h && h.poi; setTimeout(() => q ? sendParty(q.x, q.y, q.name, q.id) : sendParty(x, y)); }); }
// one line for the whole route, with how many days it takes to reach each point
function wayPoints(r, a, b, ride) {
  const out = [[a[0], a[1], 0]]; let cur = a, days = 0; const T = world.T;
  const run = (pts, k) => { for (const p of pts) { const d = dist(cur[0], cur[1], p[0], p[1]); if (d < 1e-6) continue; const q = k === 'sea' ? null : segTravelDays(T, cur, p, k === 'road'); days += q ? ride ? q.ride : q.days : d / PACE.sea; cur = p; const l = out[out.length - 1], sea = k === 'sea' ? 1 : 0; if (dist(l[0], l[1], p[0], p[1]) < .4 && out.length > 1 && p !== pts[pts.length - 1] && !l[3] === !sea) continue; out.push([+p[0].toFixed(3), +p[1].toFixed(3), +days.toFixed(4), ...(sea ? [1] : [])]); } };
  const L = r.segs.filter(s => s.pts && s.pts.length > 1), ends = s => Math.min(dist(a[0], a[1], s.pts[0][0], s.pts[0][1]), dist(a[0], a[1], s.pts[s.pts.length - 1][0], s.pts[s.pts.length - 1][1])); if (L.length > 1 && ends(L[L.length - 1]) < ends(L[0])) L.reverse();
  for (const s of L) { const n = s.pts.length - 1, back = dist(cur[0], cur[1], s.pts[n][0], s.pts[n][1]) < dist(cur[0], cur[1], s.pts[0][0], s.pts[0][1]); run(back ? s.pts.slice().reverse() : s.pts, s.k); } run([[b[0], b[1]]], 'wild'); return out;
}
const nextTrouble = (t, at) => { const foe = whoHunts(t.x, t.y), p = (RISKS[t.risk] || RISKS.some)[1] * (foe ? foe.hard ? 1.8 : 1.3 : whoHelps(t.x, t.y) ? .7 : 1); return p ? at + .15 - Math.log(1 - Math.random()) / p : null; };
function setOff(o) {   // o.fare: what the sea crossings cost, once that is settled
  const M = map.trip, t = root.trek, r = M && M.routes[M.sel]; if (!r || !t) return; const ride = t.pace === 'ride', pts = wayPoints(r, M.a, M.b, ride), legs = feat('stash') && feat('ferries') ? seaLegs(pts) : [], fare = o && o.fare;
  if (legs.length && fare == null && !ownBoat()) return fareDialog(M.b[2] || 'the other side', legs, 'Pay and set off', c => setOff({ fare: c }), ['Already paid', () => setOff({ fare: 0 })]);
  snap(); if (fare) { payOut(fare, `passage to ${M.b[2] || 'the other side'}`, 'sea|' + t.day + '|' + (M.id || ''), M.a[2] && M.a[2] !== 'The party' ? M.a[2] : 'the harbor'); booksChanged(); }
  t.way = { id: M.id || null, name: M.b[2] || 'the spot they chose', pts, at: 0, met: [] }; t.way.next = nextTrouble(t, 0); trekLog(t, `Set off${M.a[2] && M.a[2] !== 'The party' ? ` from ${M.a[2]}` : ''} for ${t.way.name}.`); if (fare) toast(`The party pays ${money(fare)} for passage`); endPick(); travel(Infinity, true);
}

// ----- on the move -----
let trekRun = null;
const wayAt = (w, at) => { const l = w.pts; let i = 1; while (i < l.length - 1 && l[i][2] < at) i++; const a = l[i - 1], b = l[i], u = clamp((at - a[2]) / Math.max(1e-9, b[2] - a[2]), 0, 1); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), !!b[3]]; };
const wayEnd = w => w.pts[w.pts.length - 1][2];
const wayMiles = w => { const p = wayAt(w, w.at); let n = 0, l = p; for (const q of w.pts) if (q[2] > w.at) { n += dist(l[0], l[1], q[0], q[1]); l = q; } return n; };
// road encounters already on the map that lie on the way, each met once
function onTheWay(w, been = {}) {
  let best = null; if (!feat('roadside')) return best; for (const q of world.doc.pois) { if (!isRoad(q.kind) || w.met.includes(q.id) || been[q.id] || q.id === w.id) continue; for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i]; if (b[2] <= w.at || segDist(q.x, q.y, a[0], a[1], b[0], b[1]) > 1) continue; const L = dist(a[0], a[1], b[0], b[1]) || 1, u = clamp(((q.x - a[0]) * (b[0] - a[0]) + (q.y - a[1]) * (b[1] - a[1])) / (L * L), 0, 1), at = lerp(a[2], b[2], u); if (at >= w.at && (!best || at < best.at)) best = { q, at }; break; } } return best;
}
function travel(limit, fresh) {
  const t = partyHere(), w = t && t.way; if (!w || trekRun) return; if (!fresh) snap(); if (mistTool) setMistTool(null); closeInfo(); endPick();
  while (w.next != null && w.next < wayEnd(w) && wayAt(w, w.next)[2]) w.next += .25;   // nothing jumps out at sea
  const stops = [[wayEnd(w), 'there'], [w.at + limit, 'camp']], met = onTheWay(w, t.been); if (met) stops.push([met.at, 'place', met.q]); if (w.next != null && feat('roadside')) stops.push([Math.max(w.at, w.next), 'trouble']); stops.sort((a, b) => a[0] - b[0]);
  const [to, why, q] = stops[0], from = w.at, base = calNow(t), days = to - from, still = matchMedia('(prefers-reduced-motion: reduce)').matches, ms = still ? 0 : clamp(1200 + days * 260, 1200, 9000), R = trekRun = { t, root, ms: 0, last: [t.x, t.y], why, q, base, from };
  // keep the whole leg in sight
  const e = wayAt(w, to), mid = [(t.x + e[0]) / 2, (t.y + e[1]) / 2], out = [[t.x, t.y], e].some(p => { const s = map.toScreen(p[0], p[1]); return s[0] < 60 || s[1] < 90 || s[0] > map.w - 60 || s[1] > map.h - 120; }), span = Math.max(4, dist(t.x, t.y, e[0], e[1])); if (out) map.flyTo(mid[0], mid[1], Math.min(map.s, Math.min(map.w, map.h) * .6 / span));
  const h = $('#hint'), tell = () => { h.innerHTML = `<span><b>${dayText(t)}</b><br><span class="trip">${milesText(wayMiles(w))} to ${esc(w.name)}</span></span><button class="btn small">Stop here</button>`; h.hidden = false; $('button', h).onclick = () => stopTrek(true); }; tell();
  let clock = performance.now(), told = t.day; R.step = () => {
    if (root !== R.root || root.trek !== t || t.way !== w || hereId() !== (t.realm || '')) return stopTrek(); const now = performance.now(); R.ms += Math.min(200, now - clock); clock = now; const u = ms ? Math.min(1, R.ms / ms) : 1;
    moveAlong(R, lerp(from, to, u)); if (t.day !== told) { told = t.day; tell(); } if (u >= 1) { stopTrek(); arrive(t, w, why, q); }
  };
  R.timer = setInterval(R.step, 33); if (!ms) R.step();
}
function moveAlong(R, at) {
  const { t } = R, w = t.way, p = wayAt(w, at), pts = [R.last, ...w.pts.filter(q => q[2] > w.at && q[2] < at), p]; w.at = at; t.x = p[0]; t.y = p[1]; setCal(t, calAfter(R.base, at - R.from), false);
  if (misty()) { if (dist(p[0], p[1], R.last[0], R.last[1]) > 4 || at >= wayEnd(w)) { reveal(pts, t.sight || 30); R.last = p; } } map.dirty = true; presParty();
}
// halt: by hand, or because the leg is over
function stopTrek(byHand) {
  const R = trekRun; if (!R) return; trekRun = null; clearInterval(R.timer); $('#hint').hidden = true; if (root !== R.root || root.trek !== R.t) return; if (misty() && hereId() === (R.t.realm || '')) reveal([R.last, [R.t.x, R.t.y]], R.t.sight || 30);
  if (R.t.way) setCal(R.t, calAfter(R.base, R.t.way.at - R.from), true); stash(); presParty(); if (byHand) openParty();
}
function arrive(t, w, why, q) {
  if (why === 'camp') { openParty(); return; }
  if (why === 'place') { w.met.push(q.id); t.been = { ...t.been, [q.id]: 1 }; trekLog(t, `Came upon ${q.name}.`); stash(); openPoi(q); toast(`${dayText(t)}: the party comes upon ${q.name}`); return; }
  if (why === 'trouble') { w.next = nextTrouble(t, w.at); stash(); return trouble(t, w); }
  t.way = null; const p = w.id && world.byId.get(w.id); let said = `Arrived at ${w.name}.`; if (p) { t.x = p.x; t.y = p.y; if (isTown(p.kind)) said = `Arrived in ${p.name}.`; }
  const first = p && !(t.been || {})[p.id], heard = first && isTown(p.kind) && !p.ruined ? hearRumors(t, p) : [], jobs = p && feat('jobs') ? takenJobs().filter(j => j.at === p.id) : []; if (p) t.been = { ...(t.been || {}), [p.id]: 1 };
  trekLog(t, said + (heard.length ? ` Heard talk of ${heard.map(o => o.name).join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : '') + (jobs.length ? ` This is the place for the job “${jobs[0].title}”.` : '')); if (misty()) reveal([[t.x, t.y]], Math.max(t.sight || 30, p && isTown(p.kind) ? 45 : 0)); stash(); presParty(); openParty(); toast(`${dayText(t)}: ${said}`);
}
// something happens on the road. The storyteller decides whether it does
function trouble(t, w) {
  const road = world.roads.some(R => { if (R.k === 'sea') return false; for (let k = 1; k < R.x.length; k++) if (Math.abs(R.x[k] - t.x) < 12 && Math.abs(R.y[k] - t.y) < 12 && segDist(t.x, t.y, R.x[k - 1], R.y[k - 1], R.x[k], R.y[k]) < 1.5) return true; return false; });
  const kinds = road ? ['ambush', 'toll', 'beast', 'wagon', 'caravan', 'stranger'] : ['beast', 'beast', 'ambush', 'stranger'], th = world.doc.params.theme; let kind = kinds[Math.floor(Math.random() * kinds.length)];
  // somebody the party has wronged may be behind it, and somebody they helped may be close by
  const foe = whoHunts(t.x, t.y), friend = !foe && whoHelps(t.x, t.y); let sent = foe && Math.random() < (foe.hard ? .75 : .4) ? foe : null; if (sent) kind = 'ambush';
  const show = () => {
    const D = ROAD[kind], says = Array.isArray(D.desc) ? D.desc : L(D.desc); dialog(`<h2>${sent ? `Sent by ${esc(sent.name.replace(/^The /, 'the '))}` : esc(kindLabel(th, kind))}</h2><p class="note">${dayText(t)}, ${esc(whereText(t).replace(/^(In|At) /, m => m.toLowerCase()))}</p><p>${sent ? 'Armed people are waiting here. They know exactly who the party is, and what the party has done.' : esc(says[Math.floor(Math.random() * says.length)])}</p>${friend && /ambush|toll|beast/.test(kind) ? `<p>A patrol from ${esc(friend.replace(/^The /, 'the '))} is close by and would come to help.</p>` : ''}<p class="note">Only you see this until you use it.</p><div class="end"><button class="btn" value="skip">Skip it</button><button class="btn" value="other">Something else</button><button class="btn solid" value="use">Use this</button></div>`, (v, act) => {
      if (act === 'other') { sent = null; const l = kinds.filter(k => k !== kind); kind = l[Math.floor(Math.random() * l.length)]; setTimeout(show); return; }
      if (act === 'skip') { setTimeout(() => travel(Infinity)); return; }
      const q = addEncounter(kind, t.x, t.y, true); if (!q) return openParty(); if (sent) { q.sent = true; q.name = `Hunters from ${sent.name.replace(/^The /, 'the ')}`; q.desc = `They were sent after the party by ${sent.name.replace(/^The /, 'the ')}, and they were told not to come back alone.`; openPoi(q, true); toast(`${q.name} added, hidden from players for now`); } w.met.push(q.id); t.been = { ...t.been, [q.id]: 1 }; trekLog(t, sent ? `Ambush by ${q.name[0].toLowerCase() + q.name.slice(1)}.` : `${kindLabel(th, kind)}${q.name.includes(' near ') ? q.name.slice(q.name.indexOf(' near ')) : ''}.`); stash(); if (feat('maps')) openDungeon(q);
    }); const b = $('#dlg .solid'); if (b) b.focus();
  }; openParty(); show();
}
function camp() { const t = root.trek; change(() => { let { day, sday, season } = calNow(t); day++; sday++; setCal(t, calAfter({ day, sday, season, hour: 8 }, 0), true); for (const h of root.heroes || []) h.hp = h.max; trekLog(t, 'Rested for the night.'); }, { light: true, soft: true }); openParty(); toast(`${dayText(t)}: morning. Everyone is rested${(root.heroes || []).length ? ' and back to full health' : ''}`); }
// step through a doorway they are standing at
function throughGate(q) { const there = gateTwin(q); if (!there) return toast('That doorway leads nowhere now'); change(() => { const t = root.trek; t.x = there.x; t.y = there.y; t.realm = q.gate.to; t.way = null; trekLog(t, `Stepped through ${q.name}.`); }, { light: true, soft: true }); goRealm(q.gate.to); const then = () => { if (building) return setTimeout(then, 60); if (partyHere()) { if (misty()) reveal([[root.trek.x, root.trek.y]], HOME_SIGHT); stash(); openParty(); } }; setTimeout(then, 60); }

// ----- the party's panel -----
// who is in the party, wherever they are: this works before they are on the map too
function partyList() {
  if (!feat('heroes')) return ''; const hs = root.heroes || [];
  return `<h3>Adventurers</h3>${hs.map(h => `<div class="member ${h.hp <= 0 ? 'down' : ''}"><span class="hnum">${esc(initials(h.name))}</span><div><b>${esc(h.name)}</b>${h.about ? `<small>${esc(h.about)}</small>` : ''}<small>HP ${h.hp}/${h.max}, AC ${h.ac}${feat('stash') ? `, <span data-purse-of="${esc(h.id)}">${money(purseOf(h.id))}</span>` : ''}</small>${feat('stash') ? `<small data-carried-of="${esc(h.id)}">${esc(carriedText(h.id))}</small>` : ''}${savesHtml(h)}</div><button class="btn small" data-hero="${esc(h.id)}" aria-label="Edit ${esc(h.name)}">Edit</button></div>`).join('') || '<p>Add the players\' characters. They get a marker on every encounter map, and their hit points carry over.</p>'}<div class="acts"><button class="btn${hs.length ? ' small' : ' solid'}" data-hero="">${svg('plus', 18)}Add adventurer</button>${hs.some(h => h.hp < h.max || h.cond) ? '<button class="btn small" data-hero="rest">Heal everyone</button>' : ''}</div>`;
}
function openParty() {
  const t = root.trek, head = (sub) => `<div class="head partybox"><span class="badge">${svg('banner', 26)}</span><div><h2>The party</h2><p>${sub}</p></div><button class="btn icon bare" data-x aria-label="Close details">${svg('close')}</button></div>`; map.sel = map.selShop = null; const old = partyOpen() && $('#info .scroll').scrollTop; let e;
  if (!t || !feat('party')) {
    const c = world.towns.filter(q => !q.ruined && !q.secret).sort((a, b) => TOWN_KINDS[a.kind].rank - TOWN_KINDS[b.kind].rank)[0];
    e = panel(`${head(feat('party') ? 'Not on the map yet' : 'What they own and what they did')}<div class="scroll">${partyList()}${!feat('party') ? '' : `<h3>On the map</h3><p>Put the party on the map, then send them from place to place. The days pass as they travel, the seasons turn, and things can happen on the road.</p><div class="acts">${c ? `<button class="btn solid" data-p="home">Start in ${esc(c.name)}</button>` : ''}<button class="btn" data-p="spot">Choose a spot</button></div>`}${booksBar()}${fameList()}</div>`); e.dataset.home = c ? c.id : '';
  } else {
    const w = t.way, here = partyHere(), q = here && spotOf(t.x, t.y), sel = (k, l, v) => `<select data-pset="${k}">${l.map(([id, n]) => `<option value="${id}" ${String(id) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select>`, b = (k, icon, text, solid) => `<button class="btn${solid ? ' solid' : ''}" data-p="${k}">${icon ? svg(icon, 18) : ''}${text}</button>`;
    e = panel(`${head(`${dayText(t)}, ${clockText(hourNow())}`)}<div class="scroll">${here ? `<p><b>${esc(whereText(t))}</b>${t.day > 1 ? `, ${t.day - 1} day${t.day === 2 ? '' : 's'} into the story` : ''}.</p>` : `<p>They are in ${esc((docOf(root, t.realm) || {}).title || 'another realm')}.</p>`}
    ${!here ? `<div class="acts">${b('realm', 'portal', 'Go to that realm', 1)}</div>` : w ? `<p>On the way to <b>${esc(w.name)}</b>: ${milesText(wayMiles(w))} left, about ${timeText(wayEnd(w) - w.at)}.</p><div class="acts">${b('on', '', 'Travel on', 1)}${b('day', '', 'Travel one day')}${wayAt(w, w.at)[2] ? '' : b('drop', '', 'Change plans')}</div>${wayAt(w, w.at)[2] ? '<p class="note">They are at sea. They can change plans once they land.</p>' : ''}` : `<div class="acts">${b('send', 'measure', 'Travel somewhere', 1)}${q && PLACE_KINDS[q.kind] && canEnter() ? b('enter', 'dungeon', 'Open encounter map') : ''}${q && q.gate && feat('worlds') ? b('gate', 'portal', 'Take them through') : ''}${q ? b('see', 'search', `About ${esc(q.name)}`) : ''}</div>`}
    <div class="acts">${here ? b('find', 'search', 'Show on map') : ''}${b('camp', 'clock', 'Rest until morning')}</div>${booksBar()}${partyList()}
    <h3>How they travel</h3><div class="partyset"><label>Pace ${sel('pace', [['foot', 'On foot'], ['ride', 'Riding']], t.pace)}</label><label data-feat="roadside">Things happen on the road ${sel('risk', Object.entries(RISKS).map(([k, r]) => [k, r[0]]), t.risk)}</label></div>${w ? '<p class="note">A new pace counts from the next journey.</p>' : ''}
    <div data-feat="mist"><h3>Unexplored map</h3><label class="check"><input type="checkbox" data-pset="mist" ${root.mist ? 'checked' : ''}> Players see only what the party has explored</label>${root.mist ? `<p class="note">It clears as they travel. In each new town they hear of places nearby, which show as question marks.</p><div class="partyset"><label>How far they see ${sel('sight', SIGHTS.map(n => [n, n + ' miles']), t.sight)}</label></div>${here ? `<div class="acts"><button class="btn small" data-p="show" aria-pressed="${mistTool === 'show'}">Reveal brush</button><button class="btn small" data-p="hide" aria-pressed="${mistTool === 'hide'}">Cover brush</button><button class="btn small" data-p="cover">Cover everything again</button></div>` : ''}` : ''}</div>
    ${fameList()}${jobsBox('log')}${(t.log || []).length ? `<h3>Travel log</h3><ul class="treklog">${t.log.slice().reverse().map(l => `<li><b>${esc(l.d)}</b>${esc(l.t)}</li>`).join('')}</ul>` : ''}
    <div class="acts">${b('spot', 'move', 'Move without traveling')}${b('gone', 'trash', 'Take off the map')}</div></div>`);
    if (old) $('.scroll', e).scrollTop = old;
  }
  e.onclick = ev => {
    const x = ev.target.closest('button'); if (!x) return; if (x.hasAttribute('data-x')) return closeInfo(); if (jobClick(x)) return; if (x.dataset.hero != null) return x.dataset.hero === 'rest' ? heroRest() : heroEdit(x.dataset.hero); const k = x.dataset.p, q = t && partyHere() && spotOf(t.x, t.y);
    if (k === 'home') { const c = world.byId.get(e.dataset.home); if (c) placeParty(c.x, c.y); } if (k === 'spot') { closeInfo(); pickSpot('Click where the party should be', (x, y) => { if (!okSpot(x, y)) return false; const h = map.hitAt(map.toScreen(x, y)), q = h && h.poi; setTimeout(() => q ? placeParty(q.x, q.y) : placeParty(x, y)); }); }
    if (k === 'send') pickGoal(); if (k === 'on') travel(Infinity); if (k === 'day') travel(1); if (k === 'drop') { change(() => { t.way = null; }, { light: true, soft: true }); openParty(); } if (k === 'camp') camp(); if (k === 'realm') goRealm(t.realm || '');
    if (k === 'find') map.flyTo(t.x, t.y, clamp(map.s, 2, 14)); if (k === 'see' && q) openPoi(q); if (k === 'enter' && q) openDungeon(q); if (k === 'gate' && q) throughGate(q);
    if (k === 'show' || k === 'hide') setMistTool(mistTool === k ? null : k); if (k === 'cover') { change(d => { delete d.seen; delete d.rumors; reveal([[t.x, t.y]], HOME_SIGHT); }, { light: true, soft: true }); openParty(); toast('Covered again, except around the party'); }
    if (k === 'gone') { change(() => { delete root.trek; }, { light: true, soft: true }); closeInfo(); toast(`The party is off the map.${misty() ? ' Players still see only what was explored.' : ''} Undo brings them back.`); }
  };
  e.onchange = ev => {
    const k = ev.target.dataset.pset, v = ev.target.value; if (!k) return; change(() => {
      if (k === 'mist') { if (ev.target.checked) { root.mist = true; if (partyHere() && !world.doc.seen) { reveal([[t.x, t.y]], HOME_SIGHT); const q = spotOf(t.x, t.y); if (q && isTown(q.kind) && !q.ruined) hearRumors(t, q); } } else { delete root.mist; setMistTool(null); } } else t[k] = k === 'sight' ? +v : v; if (k === 'risk' && t.way) t.way.next = nextTrouble(t, t.way.at);
    }, { light: true, soft: true }); if (k === 'mist') openParty();
  };
}
// in the details of a town or place: what the party has to do with it
function trekActs(poi) {
  if (PLAYER || !feat('party')) return ''; const t = root.trek, here = partyHere(), at = here && dist(t.x, t.y, poi.x, poi.y) < .3, known = misty() && (seenAt(poi.x, poi.y) ? 2 : heardOf(world.doc).has(poi.id) ? 1 : 0);
  return `<div class="acts">${at ? `<button class="btn" data-do="party">${svg('banner', 18)}The party is here</button>${t.way ? '<button class="btn solid" data-do="on">Travel on</button>' : ''}` : `<button class="btn" data-do="send">${svg('banner', 18)}${t ? 'Send the party here' : 'Start the party here'}</button>`}${misty() && !known && !poi.secret ? `<button class="btn" data-do="tell">${svg('person', 18)}Tell the party of it</button>` : ''}</div>${misty() && known < 2 && !poi.secret ? `<p class="note">${known ? 'Players have heard of this place but not found it.' : 'Players do not know of this place yet.'}</p>` : ''}`;
}
function trekClick(k, poi) {
  if (k === 'party') { openParty(); return true; } if (k === 'on') { travel(Infinity); return true; } if (k === 'send') { root.trek && partyHere() ? sendParty(poi.x, poi.y, poi.name, poi.id) : root.trek ? sendParty(poi.x, poi.y) : placeParty(poi.x, poi.y); return true; }
  if (k === 'tell') { change(d => { d.rumors = [...(d.rumors || []), poi.id]; if (root.trek) trekLog(root.trek, `Heard talk of ${poi.name}.`); }, { light: true, soft: true }); openPoi(poi, true); toast('Players now see a question mark there'); return true; } return false;
}

// ----- uncovering by hand -----
let mistTool = null;
function setMistTool(k) {
  if (k === mistTool) return; if (k) { closeFactions(true); closeTerrain(true); endPick(); } mistTool = k; $$('#info [data-p=show], #info [data-p=hide]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === k)); document.body.classList.toggle('drawing', !!k); map.c.style.cursor = k ? 'crosshair' : ''; map.dirty = true; if (!k) { map.brush = null; return; }
  const size = () => clamp(30 / map.s, 8, 130), B = map.brush = {
    pts: null, down(w) { B.pts = [w]; map.dirty = true; }, move(w) { if (B.pts) { B.pts.push(w); map.dirty = true; } }, cancel() { B.pts = null; map.dirty = true; },
    up() { const pts = B.pts; B.pts = null; if (pts) change(d => setSeen(d, cellsNear(pts, size()), mistTool === 'show' ? 1 : 0), { light: true, soft: true }); },
    draw(v, g) {
      const R = size() * v.s; g.save(); g.lineCap = g.lineJoin = 'round'; if (B.pts) { const l = B.pts.map(p => v.toScreen(p[0], p[1])); g.beginPath(); l.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (l.length === 1) g.lineTo(l[0][0] + .1, l[0][1]); g.globalAlpha = .45; g.strokeStyle = mistTool === 'show' ? '#f4c95d' : INK.paper; g.lineWidth = R * 2; g.stroke(); }
      g.globalAlpha = 1; if (v.mouse) for (const [c, w] of [[INK.paper, 4], [INK.ink, 1.8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(v.mouse[0], v.mouse[1], R, 0, 7); g.stroke(); } g.restore();
    }
  };
}

// ----- what players get -----
// Everything here is the part that changes as the party moves. The players' screen is sent just this, many times a second
function partyFor(docs = allDocs().filter(d => !d.secret)) {
  const t = root.trek; return { mist: misty() || undefined, trek: t && docs.some(d => (d.realm || '') === (t.realm || '')) ? { x: t.x, y: t.y, realm: t.realm } : undefined, docs: docs.map(d => ({ realm: d.realm || '', seen: d.seen, whispers: whispersOf(d) })) };
}
function whispersOf(d) { if (!misty()) return undefined; const l = [...heardOf(d)].map(id => d.pois.find(q => q.id === id)).filter(q => q && !q.secret && !gone(q) && !seenAt(q.x, q.y, d)).map(q => ({ x: q.x, y: q.y, name: q.name, ...(isTown(q.kind) ? { town: 1 } : {}) })); return l.length ? l : undefined; }
// a player copy of one realm. In a file to keep, what has not been explored is really taken out. The live screen only covers it
function hideUnseen(d, doc, live) {
  delete d.trek; delete d.mist; delete d.rumors; if (!doc.realm) Object.assign(d, { mist: misty() || undefined, trek: partyFor().trek }); d.whispers = whispersOf(doc); if (!misty()) { delete d.seen; return; } if (live) return;
  const see = (x, y) => seenAt(x, y, doc); for (const j of d.jobs || []) { const q = j.at && d.pois.find(p => p.id === j.at); if (q && !see(q.x, q.y)) { j.at = null; delete j.ref; delete j.make; } }
  d.pois = d.pois.filter(q => see(q.x, q.y)); d.labels = d.labels.filter(l => see(l.x, l.y)); d.roads = d.roads.filter(r => r.pts.some(p => see(p[0], p[1])));
}
function presParty() {
  const R = pres && !pres.closed && pres.realmwright; if (!R || !R.setParty || !R.world) return; const p = partyFor(), l = presParty.last, same = l && l.w === R.world && l.mist === p.mist && JSON.stringify(l.trek) === JSON.stringify(p.trek) && l.docs.length === p.docs.length && p.docs.every((d, i) => d.seen === l.docs[i].seen && JSON.stringify(d.whispers) === JSON.stringify(l.docs[i].whispers)); if (same) return; presParty.last = { ...p, w: R.world }; R.setParty(JSON.parse(JSON.stringify(p)));
}
function takeParty(p) { root.mist = p.mist; root.trek = p.trek; for (const q of p.docs) { const d = docOf(root, q.realm); if (d && (d.realm || '') === q.realm) { if (d.seen !== q.seen) mistFrom(d, q.seen); d.whispers = q.whispers; } } map.dirty = true; }
// take over a new picture of what is known, noting which part changed so only that is drawn again
function mistFrom(d, s) { const a = seenOf(d), b = readClaims(s), on = [], off = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) (b[i] ? on : off).push(i); setSeen(d, on, 1); setSeen(d, off, 0); if (s) d.seen = s; else delete d.seen; seenCache.set(d, { s: s || '', a }); }
