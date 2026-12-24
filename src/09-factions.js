// ---------- factions: who owns what, who is fighting whom ----------
// Land starts out divided by distance from each capital (claimLand). What the storyteller paints is kept in
// doc.claims, one value per 8-mile cell: 0 as it was, 1 nobody's, k + 2 faction k. doc.ties holds 'ally' or 'war' for "a-b".
// world.realm is the owner of each cell; world.zones is the same with no man's land cut out as WAR_ZONE.

const WAR_ZONE = 254, FACTION_COLORS = L('#c0392b|#2e6fb0|#3d9150|#d9962b|#7d4fa8|#1f9a96|#c2528b|#7a5a3a|#5b6bd0|#8a9a2e|#d96a3a|#4a7c8c|#a03a5c|#5a8f7a|#8f7a2a|#6a5a7a');
const factionColor = (n, k) => n.color || FACTION_COLORS[k % FACTION_COLORS.length];
const tieKey = (a, b) => Math.min(a, b) + '-' + Math.max(a, b), tieOf = (doc, a, b) => a === b ? 'same' : (doc.ties || {})[tieKey(a, b)] || 'neutral';
const landCell = (x, y) => clamp(Math.floor(y / HC), 0, HH - 1) * HW + clamp(Math.floor(x / HC), 0, HW - 1);
const readClaims = s => { const a = new Uint8Array(HW * HH); let i = 0; if (s) for (const q of s.split(',')) { const [n, v] = q.split('.').map(t => parseInt(t, 36)); a.fill(v, i, i += n); } return a; };
const writeClaims = a => { const l = []; for (let i = 0; i < a.length;) { let j = i; while (j < a.length && a[j] === a[i]) j++; l.push((j - i).toString(36) + '.' + a[i].toString(36)); i = j; } return l.length < 2 && !a[0] ? undefined : l.join(); };

function layTerritory(world) {
  const { doc, T } = world, N = HW * HH, home = doc.nations.map(n => n.gone || n.x == null ? '-' : n.x + '/' + n.y).join(), stamp = [home, doc.claims, JSON.stringify(doc.ties || 0)].join('|'), paint = stamp + JSON.stringify(doc.nations.map(n => n.color || 0));
  if (world.paintStamp !== paint) { world.paintStamp = paint; world.tint = null; } if (world.landStamp === stamp) return; world.landStamp = stamp;
  if (world.homeStamp !== home) { world.homeStamp = home; world.unpainted = claimLand(world); }
  const own = world.realm = world.unpainted.slice(), painted = doc.claims ? readClaims(doc.claims) : null; if (painted) for (let i = 0; i < N; i++) if (painted[i]) { const k = painted[i] - 2; own[i] = k < 0 || !doc.nations[k] || doc.nations[k].gone ? 255 : k; }
  // where two enemies meet, neither holds the ground
  const wet = i => T.water[((i / HW) | 0) * 2 * GW + (i % HW) * 2] === 1, zones = world.zones = own.slice(); world.fights = new Map();
  if (Object.values(doc.ties || {}).includes('war')) {
    const ring = []; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y < 7.5) ring.push([x, y]);
    const safe = new Set(); for (const p of world.towns) if (p.kind === 'capital') { const c = landCell(p.x, p.y); for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y < 6) safe.add(c + y * HW + x); }
    for (let i = 0; i < N; i++) {
      const a = own[i]; if (a === 255 || wet(i) || safe.has(i)) continue; const x = i % HW, y = (i / HW) | 0;
      for (const [dx, dy] of ring) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= HW || Y >= HH) continue; const j = Y * HW + X, b = own[j]; if (b !== a && b !== 255 && !wet(j) && tieOf(doc, a, b) === 'war') { zones[i] = WAR_ZONE; world.fights.set(i, [a, b]); break; } }
    }
  }
  // where the words "No man's land" can go: the middle of each front first, then further along it
  const groups = new Map(); for (const [i, f] of world.fights) { const k = tieKey(...f); groups.has(k) ? groups.get(k).push(i) : groups.set(k, [i]); }
  world.fronts = [...groups.values()].filter(c => c.length > 24).map(c => {
    const xs = c.map(i => i % HW), ys = c.map(i => (i / HW) | 0), wide = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys), l = c.slice().sort((a, b) => wide ? a % HW - b % HW : a - b);
    return [.5, .35, .65, .2, .8].map(q => { const m = l[Math.floor(q * l.length)], o = orient(c.filter(i => dist(i % HW, (i / HW) | 0, m % HW, (m / HW) | 0) < 9)); return { x: o.x, y: o.y, ang: o.ang }; });
  });
  // squares spread over each faction's land, where its name could go when there is little room
  world.seats = doc.nations.map(() => []); for (let y = 3; y < HH; y += 5) for (let x = 3; x < HW; x += 5) { const i = y * HW + x, k = zones[i]; if (k < WAR_ZONE && !wet(i) && world.seats[k]) world.seats[k].push([(x + .5) * HC, (y + .5) * HC]); }
  world.borders = traceBorders(world); world.tint = null;
}
const fightAt = (world, x, y) => world.fights.get(landCell(x, y)) || null;

// each faction's color, strongest along its borders. One pixel per cell, stretched smoothly
function tintFor(world) {
  if (world.tint) return world.tint; const { doc, T, zones } = world, N = HW * HH, c = document.createElement('canvas'); c.width = HW; c.height = HH;
  const g = c.getContext('2d'), im = g.createImageData(HW, HH), far = new Uint8Array(N).fill(9), q = [], wet = i => T.water[((i / HW) | 0) * 2 * GW + (i % HW) * 2] === 1, cols = doc.nations.map((n, k) => rgbOf(factionColor(n, k))), next = i => { const x = i % HW; return [x ? i - 1 : -1, x < HW - 1 ? i + 1 : -1, i - HW, i + HW].filter(j => j >= 0 && j < N); };
  for (let i = 0; i < N; i++) if (!wet(i) && next(i).some(j => !wet(j) && zones[j] !== zones[i])) { far[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const i = q[h]; if (far[i] < 7) for (const j of next(i)) if (far[j] > far[i] + 1 && zones[j] === zones[i] && !wet(j)) { far[j] = far[i] + 1; q.push(j); } }
  for (let i = 0; i < N; i++) { const z = zones[i]; if (z === 255 || wet(i)) continue; const v = z === WAR_ZONE ? [58, 40, 36] : cols[z]; for (let k = 0; k < 3; k++) im.data[i * 4 + k] = v[k]; im.data[i * 4 + 3] = z === WAR_ZONE ? 105 : lerp(112, 36, Math.min(1, far[i] / 6)); }
  g.putImageData(im, 0, 0); return world.tint = c;
}
function drawTint(v, g) {
  const W = v.world, d = W.doc, s = v.s, fade = 1 - smooth(30, 90, s); if (!feat('factions') || !v.show.tint && !facs || fade <= 0 || !(INK.ground || d.ties || d.claims || facs)) return;
  const a = v.toScreen(0, 0); g.save(); g.globalAlpha = fade * (INK.ground ? .85 : .7); g.imageSmoothingEnabled = true; g.drawImage(tintFor(W), a[0], a[1], WW * s, WH * s); g.restore();
}
// on the map tiles: dots between neighbors, a faint line between allies, a toothed front line beside no man's land
function drawBorders(world, g, s, X, Y, seg, curve) {
  for (const R of world.borders) {
    const [a0, b0] = R.sides || [], war = a0 === WAR_ZONE || b0 === WAR_ZONE, ally = !war && a0 < WAR_ZONE && b0 < WAR_ZONE && tieOf(world.doc, a0, b0) === 'ally', w = clamp(1.5 + s * .25, 1.8, 3.4); g.strokeStyle = war && INK.mark || INK.ink;
    seg(R, 30, (a, b) => {
      if (war) {
        g.setLineDash([]); g.globalAlpha = .95; g.lineWidth = w * .8; curve(R, a, b); g.stroke(); if (s < .3) return; const gap = 13, len = clamp(4 + s, 5, 11); g.lineWidth = w * .75; g.beginPath();
        for (let k = Math.max(1, a); k <= b; k++) for (let m = Math.ceil(R.d[k - 1] * s / gap); m * gap < R.d[k] * s; m++) { const t = (m * gap / s - R.d[k - 1]) / (R.d[k] - R.d[k - 1] || 1), x = lerp(R.x[k - 1], R.x[k], t), y = lerp(R.y[k - 1], R.y[k], t), dx = R.x[k] - R.x[k - 1], dy = R.y[k] - R.y[k - 1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, side = world.zones[landCell(x + nx * 7, y + ny * 7)] === WAR_ZONE ? 1 : -1; g.moveTo(X(x), Y(y)); g.lineTo(X(x) + nx * side * len, Y(y) + ny * side * len); }
        g.stroke();
      } else { g.globalAlpha = ally ? .38 : .8; g.setLineDash(ally ? [5, 7] : [.1, w * 2.6]); g.lineWidth = ally ? w * .6 : w; g.lineDashOffset = R.d[a] * s; curve(R, a, b); g.stroke(); }
    });
  }
  g.setLineDash([]); g.globalAlpha = 1;
}
// zoomed far out, a faction's name goes on two short lines wherever its land has the most room
function squeezeName(v, g, l, boxes, hits) {
  const k = v.world.doc.nations.findIndex((n, i) => !n.gone && factionLabel(v.world.doc, i) === l), seats = k < 0 ? [] : v.world.seats[k]; if (!seats.length) return;
  const words = l.name.toUpperCase().split(' '), fs = clamp(l.size * v.s * .11, 10.5, 15), wide = t => v.measure(g, t, fs, 700) + t.length * fs * .06; let lines = [words.join(' ')], w = wide(lines[0]);
  for (let i = 1; i < words.length; i++) { const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')], m = Math.max(...two.map(wide)); if (m < w) { w = m; lines = two; } }
  const h = lines.length * fs * 1.15, left = v.inset[0], right = v.w - v.inset[1]; let best = null, low = 1e9;
  for (const q of [[l.x, l.y], ...seats]) {
    const p = v.toScreen(q[0], q[1]), b = [p[0] - w / 2 - 2, p[1] - h / 2, p[0] + w / 2 + 2, p[1] + h / 2]; if (b[0] < left || b[2] > right || b[1] < 0 || b[3] > v.h) continue;
    let bad = dist(q[0], q[1], l.x, l.y) * v.s * .4; for (const o of boxes) { const x = Math.min(b[2], o[2]) - Math.max(b[0], o[0]), y = Math.min(b[3], o[3]) - Math.max(b[1], o[1]); if (x > 0 && y > 0) bad += 120 + x * y; } if (bad < low) { low = bad; best = { p, b }; }
  }
  if (!best) return; boxes.push(best.b); hits.unshift({ b: best.b, label: l }); lines.forEach((t, i) => v.text(g, t, best.p[0], best.p[1] + (i - (lines.length - 1) / 2) * fs * 1.15, { size: fs, weight: 700, space: fs * .06, hw: 4, alpha: .92 }));
}
// diagonal strokes over no man's land
function hatchFronts(world, g, s, ox, oy, span, X, Y) {
  if (!world.fights.size || s > 60) return; const every = Math.max(1, Math.round(1.4 / s)), per = Math.max(1, Math.round(s * HC / 14)); g.strokeStyle = INK.ink; g.lineWidth = 1; g.globalAlpha = .34 * (1 - smooth(30, 60, s)); g.beginPath();
  for (let y = Math.max(0, Math.floor(oy / HC) - 1); y <= Math.min(HH - 1, (oy + span) / HC + 1); y++) for (let x = Math.max(0, Math.floor(ox / HC) - 1); x <= Math.min(HW - 1, (ox + span) / HC + 1); x++) {
    if (world.zones[y * HW + x] !== WAR_ZONE || (x + y) % every) continue;
    for (let k = 0; k < per; k++) { const t = (k + .5) / per * 2, u = t <= 1 ? [0, t, t, 0] : [t - 1, 1, 1, t - 1]; g.moveTo(X((x + u[0]) * HC), Y((y + u[1]) * HC)); g.lineTo(X((x + u[2]) * HC), Y((y + u[3]) * HC)); }
  }
  g.stroke(); g.globalAlpha = 1;
}

// ----- changing things -----
const factionLabel = (doc, k) => doc.labels.find(l => l.kind === 'nation' && (l.nat === k || l.nat == null && l.name === doc.nations[k].name));
// after land changes hands: names sit on land their faction still holds, and vanish with the last of it
function settleLabels(doc) {
  refreshWorld(world); const held = doc.nations.map(() => []); for (let i = 0; i < HW * HH; i++) if (world.zones[i] < WAR_ZONE && world.T.water[((i / HW) | 0) * 2 * GW + (i % HW) * 2] !== 1) held[world.zones[i]].push(i);
  doc.nations.forEach((n, k) => {
    const l = factionLabel(doc, k); if (n.gone || held[k].length < 6) { if (l) { doc.labels = doc.labels.filter(q => q !== l); n.unseen = true; } return; }
    if (l && world.zones[landCell(l.x, l.y)] === k || !l && !n.unseen) return; const o = orient(held[k]), at = { nat: k, x: o.x, y: o.y, size: Math.min(620, o.len * .9), ang: o.ang * .4 }; delete n.unseen;
    if (l) Object.assign(l, at); else doc.labels.push({ id: 'l' + doc.nextId++, kind: 'nation', name: n.name, ...at });
  });
}
function setLand(doc, cells, value) { const a = readClaims(doc.claims); for (const i of cells) a[i] = value; doc.claims = writeClaims(a); settleLabels(doc); }
function cellsNear(pts, r) {
  const out = new Set(), R = r / HC, add = (x, y) => { const cx = x / HC, cy = y / HC; out.add(landCell(x, y)); for (let j = Math.max(0, Math.floor(cy - R)); j <= Math.min(HH - 1, cy + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(HW - 1, cx + R); i++) if (dist(i + .5, j + .5, cx, cy) <= R) out.add(j * HW + i); };
  pts.forEach((p, k) => { if (!k) return add(p[0], p[1]); const q = pts[k - 1], n = Math.ceil(dist(p[0], p[1], q[0], q[1]) / Math.max(4, r / 2)); for (let m = 1; m <= n; m++) add(lerp(q[0], p[0], m / n), lerp(q[1], p[1], m / n)); }); return out;
}
function cellsInside(pts) { const out = []; const ys = pts.map(p => p[1]), xs = pts.map(p => p[0]); for (let j = Math.max(0, Math.floor(Math.min(...ys) / HC)); j <= Math.min(HH - 1, Math.max(...ys) / HC); j++) for (let i = Math.max(0, Math.floor(Math.min(...xs) / HC)); i <= Math.min(HW - 1, Math.max(...xs) / HC); i++) if (inPoly(pts, (i + .5) * HC, (j + .5) * HC)) out.push(j * HW + i); return out; }

// ----- the factions panel. `facs` is null unless it is open -----
let facs = null;
function openFactions(k) { closeTerrain(true); if (k == null || k === 255) k = world.doc.nations.findIndex(n => !n.gone); facs = { sel: k, tool: 'move', size: facs ? facs.size : 60 }; closeInfo(); endPick(); drawForge(); toggleForge(true); setTool('move'); }
function closeFactions(quiet) { if (!facs) return; facs = null; map.brush = null; document.body.classList.remove('drawing'); map.c.style.cursor = ''; map.dirty = true; if (!quiet) drawForge(); }
const TOOLS = [['move', 'Move map', 'move'], ['brush', 'Brush', 'edit'], ['outline', 'Outline', 'outline'], ['erase', 'Unclaim', 'trash']];
const TOOL_HELP = { move: 'Pick Brush or Outline, then draw on the map.', brush: 'Drag over the map to claim land. Scroll to zoom as usual.', outline: 'Draw around an area. Everything inside becomes theirs.', erase: 'Drag over land that should belong to nobody.' };
function drawFactions() {
  const d = world.doc, live = d.nations.map((n, k) => [n, k]).filter(q => !q[0].gone); if (!live.some(q => q[1] === facs.sel)) facs.sel = live.length ? live[0][1] : -1;
  const k = facs.sel, n = d.nations[k], towns = new Map(); for (const p of world.towns) { const i = world.realm[landCell(p.x, p.y)]; towns.set(i, (towns.get(i) || 0) + 1); }
  const old = $('#forge .scroll'), top = old && $('#forge [data-fac]') ? old.scrollTop : 0;
  $('#forge').innerHTML = `<div class="head"><h2>Factions</h2><button class="btn icon bare" data-x aria-label="Close panel">${svg('close')}</button></div><div class="scroll">
  <button class="btn small" data-fac="back">${svg('undo', 16)}Back to Shape world</button>
  <div class="facs" role="radiogroup" aria-label="Faction">${live.map(([q, i]) => `<button role="radio" aria-checked="${i === k}" data-fac="pick" data-k="${i}"><i style="background:${factionColor(q, i)}"></i><b>${esc(q.name)}</b><span>${towns.get(i) || 0} town${towns.get(i) === 1 ? '' : 's'}</span></button>`).join('')}</div>
  <button class="btn wide" data-fac="add">${svg('plus', 18)}Add a faction</button>
  ${n ? `<h3>${esc(n.name)}</h3><label>Name<input data-facs="name" value="${esc(n.name)}" maxlength="80"></label><label class="check"><input type="color" data-facs="color" value="${factionColor(n, k)}"> Color on the map</label>
  <h3>Draw territory</h3><div class="tools" role="radiogroup" aria-label="Drawing tool">${TOOLS.map(t => `<button class="btn" role="radio" aria-checked="${facs.tool === t[0]}" data-fac="tool" data-k="${t[0]}">${svg(t[2], 16)}${t[1]}</button>`).join('')}</div><p class="note" id="tool-help">${TOOL_HELP[facs.tool]}</p>
  <div class="sl"><label for="fac-size">Brush size</label><input type="range" id="fac-size" data-facs="size" min="12" max="200" value="${facs.size}" aria-describedby="fac-ends"><div class="ends" id="fac-ends"><span>Fine</span><span>Broad</span></div></div>
  <h3>Relations</h3>${live.length < 2 ? '<p class="note">Add another faction to set relations.</p>' : `<div class="ties">${live.filter(q => q[1] !== k).map(([q, i]) => `<label><span><i style="background:${factionColor(q, i)}"></i>${esc(q.name)}</span><select data-tie="${i}">${[['ally', 'Allied'], ['neutral', 'Neutral'], ['war', 'At war']].map(t => `<option value="${t[0]}" ${tieOf(d, k, i) === t[0] ? 'selected' : ''}>${t[1]}</option>`).join('')}</select></label>`).join('')}</div><p class="note">Where enemies share a border, a no man's land opens up between them. Towns caught in it are on the front line.</p>`}
  ${fameBox('f' + k)}<button class="btn wide" data-fac="del">${svg('trash', 18)}Remove this faction</button>` : '<p>Nobody claims any land here yet.</p>'}
  ${d.claims ? `<button class="btn wide" data-fac="reset">${svg('undo', 18)}Clear all drawn territory</button>` : ''}</div>`;
  $('#forge .scroll').scrollTop = top; map.dirty = true;
}
function setTool(t) {
  facs.tool = t; document.body.classList.toggle('drawing', t !== 'move'); $$('#forge [data-fac=tool]').forEach(b => b.setAttribute('aria-checked', b.dataset.k === t)); const h = $('#tool-help'); if (h) h.textContent = TOOL_HELP[t]; map.c.style.cursor = t === 'move' ? '' : 'crosshair'; map.dirty = true; if (t === 'move') { map.brush = null; return; }
  const bar = $('#forge .tools'), box = $('#forge .scroll'); if (bar && innerWidth <= 760) box.scrollTop += bar.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
  const B = map.brush = {
    pts: null, down(w) { B.pts = [w]; map.dirty = true; }, move(w) { if (B.pts) { B.pts.push(w); map.dirty = true; } }, cancel() { B.pts = null; map.dirty = true; },
    up() { const pts = B.pts; B.pts = null; if (!pts || facs.sel < 0) return; const loop = facs.tool === 'outline', cells = loop ? pts.length > 2 ? cellsInside(pts) : [] : cellsNear(pts, facs.size); if (loop && !cells.length) return toast('Draw around an area to claim it'); change(d => setLand(d, cells, facs.tool === 'erase' ? 1 : facs.sel + 2)); drawFactions(); },
    draw(v, g) {
      const n = v.world.doc.nations[facs.sel], col = facs.tool === 'erase' ? INK.paper : n ? factionColor(n, facs.sel) : INK.ink, R = facs.size * v.s; g.save(); g.lineCap = g.lineJoin = 'round';
      if (B.pts) { const l = B.pts.map(p => v.toScreen(p[0], p[1])); g.beginPath(); l.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (l.length === 1) g.lineTo(l[0][0] + .1, l[0][1]); if (facs.tool === 'outline') { g.closePath(); g.globalAlpha = .35; g.fillStyle = col; g.fill(); g.globalAlpha = 1; g.strokeStyle = INK.ink; g.lineWidth = 2; g.setLineDash([6, 6]); } else { g.globalAlpha = .5; g.strokeStyle = col; g.lineWidth = R * 2; } g.stroke(); }
      g.globalAlpha = 1; g.setLineDash([]); if (v.mouse && facs.tool !== 'outline') for (const [c, w] of [[INK.paper, 4], [INK.ink, 1.8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(v.mouse[0], v.mouse[1], R, 0, 7); g.stroke(); } g.restore();
    }
  };
}
function facClick(b) {
  const a = b.dataset.fac, k = facs && facs.sel; if (!a) return false;
  if (a === 'open') openFactions(); if (a === 'back') closeFactions();
  if (a === 'pick') { facs.sel = +b.dataset.k; drawFactions(); const l = factionLabel(world.doc, facs.sel); if (l && map.brush == null) map.flyTo(l.x, l.y, Math.min(map.w, map.h) / Math.max(350, l.size * 1.3)); }
  if (a === 'tool') setTool(b.dataset.k);
  if (a === 'add') { change(d => { const r = makeRng((Math.random() * 1e9) | 0), n = { id: d.nations.length, name: nationName(d.params.theme, r, new Set(d.nations.map(q => q.name))), unseen: true }; d.nations.push(n); facs.sel = n.id; }, { light: true }); drawFactions(); setTool('brush'); toast('Now draw its territory on the map'); }
  if (a === 'del') { const name = world.doc.nations[k].name; change(d => { const l = factionLabel(d, k); d.labels = d.labels.filter(q => q !== l); d.nations[k].gone = true; d.ties = Object.fromEntries(Object.entries(d.ties || {}).filter(q => !q[0].split('-').includes(String(k)))); const c = readClaims(d.claims); d.claims = writeClaims(c.map(v => v === k + 2 ? 0 : v)); settleLabels(d); }); drawFactions(); toast(`${name} removed. Undo brings it back.`); }
  if (a === 'reset') { change(d => { delete d.claims; settleLabels(d); }); drawFactions(); toast('Borders are back where they started. Undo brings the drawing back.'); }
  return true;
}
function facChange(t) {
  if (!facs) return false; const k = facs.sel, v = t.value;
  if (t.dataset.tie != null) { const o = +t.dataset.tie; change(d => { const q = { ...(d.ties || {}) }; if (v === 'neutral') delete q[tieKey(k, o)]; else q[tieKey(k, o)] = v; d.ties = q; settleLabels(d); }); toast(`${world.doc.nations[k].name} and ${world.doc.nations[o].name} are now ${{ ally: 'allies', neutral: 'neutral', war: 'at war' }[v]}${v === 'war' && ![...world.fights.values()].some(f => tieKey(...f) === tieKey(k, o)) ? '. They share no border on land, so there is no front line yet.' : ''}`); return true; }
  const f = t.dataset.facs; if (!f) return false; if (f === 'size') facs.size = +v;
  if (f === 'name' && v.trim()) { change(d => { const l = factionLabel(d, k); d.nations[k].name = v.trim(); if (l) { l.name = v.trim(); l.nat = k; } }, { light: true }); drawFactions(); }
  if (f === 'color') { change(d => { d.nations[k].color = v; }, { light: true }); drawFactions(); } return true;
}
const factionsHtml = () => `<div data-feat="factions"><h3>Factions</h3><p class="note">Draw who owns what, and who is allied or at war.</p><button class="btn wide" data-fac="open">${svg('war', 18)}Edit factions and borders</button></div>`;
// for the details panels: a place caught between two enemies
function frontHtml(poi) { const f = feat('factions') && fightAt(world, poi.x, poi.y); return f ? `<p class="front">${svg('war', 18)}<span>${isTown(poi.kind) ? 'On the front line' : 'In no man\'s land'} between ${esc(world.doc.nations[f[0]].name)} and ${esc(world.doc.nations[f[1]].name)}.</span></p>` : ''; }
const crossesFront = lines => world.fights.size > 0 && lines.some(l => l.some((p, i) => { const q = l[Math.max(0, i - 1)], n = Math.ceil(dist(p[0], p[1], q[0], q[1]) / 5) || 1; for (let k = 1; k <= n; k++) if (fightAt(world, lerp(q[0], p[0], k / n), lerp(q[1], p[1], k / n))) return true; return false; }));

// ----- giving a town to another people or faction, with a warning first -----
function convertTown(poi) {
  const d = world.doc, theme = d.params.theme, now = world.realm[landCell(poi.x, poi.y)], live = d.nations.map((n, k) => [k, n]).filter(q => !q[1].gone), word = TOWN_KINDS[poi.kind].label.toLowerCase();
  dialog(`<h2>Change ${esc(poi.name)}</h2><label>Who lives here?<select name="folk"><option value="">A mix of peoples</option>${racesFor(theme).map(([id, adj]) => `<option value="${esc(id)}" ${folkNow(poi.folk) === id ? 'selected' : ''}>${esc(adj)} ${word}</option>`).join('')}</select></label>
  <label data-feat="factions">Which faction holds it?<select name="nat">${live.map(([k, n]) => `<option value="${k}" ${k === now ? 'selected' : ''}>${esc(n.name)}</option>`).join('')}<option value="255" ${now === 255 ? 'selected' : ''}>Nobody</option></select></label>
  <label class="check"><input type="checkbox" name="rename"> Give it a new name in their style</label><label class="check"><input type="checkbox" name="streets"> Lay out the streets in their style</label>${dlgEnd('Continue')}`, v => {
    const folk = v.folk !== (folkNow(poi.folk) || ''), nat = +v.nat !== now, streets = v.streets && v.folk && RACES[v.folk]; if (!folk && !nat && !v.rename && !streets) { toast('Nothing to change'); return; }
    const r = makeRng((Math.random() * 1e9) | 0), name = v.rename ? raceTownName(theme, v.folk, r, new Set(d.pois.map(p => p.name))) : '';
    setTimeout(() => confirmConvert(poi, { folk, to: v.folk, nat, k: +v.nat, name, streets: streets && streets.streets }));
  });
}
function confirmConvert(poi, o) {
  const d = world.doc, word = TOWN_KINDS[poi.kind].label.toLowerCase(), race = o.to && raceOf(o.to), n = poi.ruined ? 0 : getCity(world, poi).shops.length, reach = { capital: 90, city: 64, town: 40, village: 24 }[poi.kind], into = o.folk ? race ? `a${/^[AEIOU]/.test(race.adj) ? 'n' : ''} ${race.adj.toLowerCase()} ${word}` : `a mixed ${word}` : '', holder = o.k === 255 ? '' : d.nations[o.k].name;
  const title = into ? `Turn ${poi.name} into ${into}?` : o.nat ? holder ? `Hand ${poi.name} to ${holder}?` : `Take ${poi.name} out of every faction?` : `Change ${poi.name}?`;
  const l = []; if (into) l.push(`${n ? `The owners of its ${n} shops` : 'Its leading people'}, its spokesperson and the keepers of its big buildings are replaced${race ? ` with ${race.many}, for the most part` : ''}. Some shops and buildings change name with them.`, 'Owners and names you typed in yourself stay, and so do residents you added.');
  if (o.nat) l.push(holder ? `The land within about ${reach} miles goes to ${holder}, which moves the border.` : `The land within about ${reach} miles no longer belongs to anyone.`); if (o.name) l.push(`Its name becomes ${o.name}.`); if (o.streets) l.push('The streets are laid out again, so shops and named buildings move to new spots.');
  dialog(`<h2>${esc(title)}</h2><div class="warnbox"><b>This will change the town</b><ul>${l.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div><p class="note">Undo brings everything back.</p>${dlgEnd(into ? 'Convert town' : 'Change town')}`, () => {
    change(doc => { if (o.folk) { if (o.to) poi.folk = o.to; else delete poi.folk; } if (o.name) poi.name = o.name; if (o.streets) poi.streets = o.streets; if (o.nat) setLand(doc, cellsNear([[poi.x, poi.y]], reach), o.k === 255 ? 1 : o.k + 2); });
    openTown(poi, null, true); if (facs) drawFactions(); toast(`${poi.name} has changed`);
  });
}
