// ---------- painting the land itself ----------
// What the storyteller paints is kept in root.land = { c, r }. c holds one code per terrain cell (see landCode in
// 02-terrain.js), packed like the faction claims. r is a list of drawn rivers, each a flat list of x, y in miles,
// from source to mouth. Every realm shares the same land, so painting is done in the main world.

const PAINTS = [
  ['Shape', [['land', 'Land'], ['water', 'Water'], ['river', 'River']]],
  ['Height', [['peak', 'Mountains'], ['hill', 'Hills'], ['flat', 'Flat']]],
  ['What grows there', [['b5', 'Grassland'], ['b6', 'Woodland'], ['b4', 'Pine forest'], ['b7', 'Jungle'], ['b8', 'Savanna'], ['b9', 'Desert'], ['b10', 'Swamp'], ['b3', 'Tundra'], ['b2', 'Snow'], ['b11', 'Strange land']]]
];
const PAINT_HELP = {
  move: 'Pick something to paint, then drag over the map.', land: 'Raises dry land out of the sea, or fills in a lake.', water: 'Paint from the coast for a bay, or inland for a lake.', river: 'Draw from where the river starts to where it ends. It joins the sea, a lake or another river if one is close.',
  peak: 'Raises mountains and keeps what grows between them. Works at sea too.', hill: 'Raises low hills.', flat: 'Levels mountains and hills.', clear: 'Wipes off paint and drawn rivers, back to how the world was made.'
};
const PAINT_ART = { land: ['tuft', 'leafy', 'tuft'], water: ['wave', 'wave', 'wave'], peak: ['peak', 'peak'], hill: ['hill', 'hill'], flat: ['tuft', 'tuft', 'tuft'], b5: ['tuft', 'tuft', 'leafy'], b6: ['leafy', 'leafy', 'leafy'], b4: ['conifer', 'conifer', 'conifer'], b7: ['palm', 'leafy', 'palm'], b8: ['tuft', 'palm', 'tuft'], b9: ['dune', 'cactus', 'dune'], b10: ['reed', 'marsh', 'reed'], b3: ['rock', 'tuft', 'rock'], b2: ['drift', 'ice', 'drift'] };
const paintColor = t => { const G = INK.ground; if (t === 'water' || t === 'river') return G ? INK.sea : INK.ink; if (!G) return INK.mark || INK.ink; return t === 'peak' ? INK.rock[1] : t === 'hill' ? INK.rock[0] : t[0] === 'b' ? G[+t.slice(1) - 2] : G[3]; };

// ----- the panel. `terr` is null unless it is open -----
let terr = null;
const terrainHtml = () => `<button class="btn wide" data-feat="paint" data-ter="open">${svg('edit', 18)}Paint terrain</button>`;
function openTerrain() { closeFactions(true); terr = { tool: 'move', size: terr ? terr.size : 60 }; clearTimeout(setParam.t); pend = null; closeInfo(); endPick(); drawForge(); toggleForge(true); $('#forge .scroll').scrollTop = 0; setPaint('move'); }
function closeTerrain(quiet) { if (!terr) return; terr = null; map.brush = null; document.body.classList.remove('drawing'); map.c.style.cursor = ''; map.dirty = true; if (!quiet) drawForge(); }
function drawTerrain() {
  const old = $('#forge .scroll'), top = old && $('#forge [data-ter]') ? old.scrollTop : 0, b = (t, n) => `<button role="radio" aria-checked="${terr.tool === t}" data-ter="tool" data-k="${t}"><canvas width="96" height="56" data-paint="${t}"></canvas><b>${n}</b></button>`;
  $('#forge').innerHTML = `<div class="head"><h2>Paint terrain</h2><button class="btn icon bare" data-x aria-label="Close panel">${svg('close')}</button></div><div class="scroll">
  <button class="btn small" data-ter="back">${svg('undo', 16)}Back to Shape world</button>
  <div class="tools two"><button class="btn" role="radio" aria-checked="${terr.tool === 'move'}" data-ter="tool" data-k="move">${svg('move', 16)}Move map</button><button class="btn" role="radio" aria-checked="${terr.tool === 'clear'}" data-ter="tool" data-k="clear">${svg('undo', 16)}Put back</button></div><p class="note" id="paint-help" aria-live="polite"></p>
  <div class="sl"><label for="ter-size">Brush size</label><input type="range" id="ter-size" data-tsize min="12" max="200" value="${terr.size}" aria-describedby="ter-ends"><div class="ends" id="ter-ends"><span>Fine</span><span>Broad</span></div></div>
  ${PAINTS.map(([h, l]) => `<h3>${h}</h3><div class="paints" role="radiogroup" aria-label="${h}">${l.map(q => b(q[0], q[1])).join('')}</div>`).join('')}
  ${root.land ? `<button class="btn wide" data-ter="reset">${svg('trash', 18)}Clear all painted terrain</button>` : ''}</div>`;
  $$('#forge [data-paint]').forEach(paintArt); $('#forge .scroll').scrollTop = top; markPaint();
}
function paintArt(c) {
  const g = c.getContext('2d'), t = c.dataset.paint, G = INK.ground; if (t === 'river') { g.fillStyle = G ? G[3] : INK.paper; g.fillRect(0, 0, 96, 56); for (const [w, col] of [[11, INK.ink], [7, G ? INK.sea : INK.paper]]) { g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.beginPath(); g.moveTo(4, 8); g.bezierCurveTo(50, 0, 30, 50, 92, 46); g.stroke(); } return; }
  if (G) { g.fillStyle = paintColor(t); g.fillRect(0, 0, 96, 56); } const set = t === 'b11' ? SPECIAL_GLYPHS[root.params.theme].slice(0, 3) : PAINT_ART[t]; if (!set) return;
  set.forEach((k, i) => { const n = set.length, z = { peak: 44, hill: 40, wave: 24, tuft: 20, marsh: 26, rock: 22, sand: 24, drift: 30 }[k] || 34; g.save(); g.translate(96 * (i + .5) / n, 48 - (i % 2) * 5); GLYPHS[k](pen(g, z, 1.7), makeRng(i * 7 + 3), false); g.restore(); });
}
function markPaint() { const t = terr.tool; $$('#forge [data-ter=tool]').forEach(b => b.setAttribute('aria-checked', b.dataset.k === t)); const h = $('#paint-help'); if (h) h.textContent = PAINT_HELP[t] || 'Covers the ground, and levels any mountains under it.'; }
function setPaint(t) {
  terr.tool = t; markPaint(); document.body.classList.toggle('drawing', t !== 'move'); map.c.style.cursor = t === 'move' ? '' : 'crosshair'; map.dirty = true; if (t === 'move') { map.brush = null; return; }
  const B = map.brush = {
    pts: null, down(w) { if (building) return; B.pts = [w]; map.dirty = true; }, move(w) { if (B.pts) { B.pts.push(w); map.dirty = true; } }, cancel() { B.pts = null; map.dirty = true; },
    up() { const pts = B.pts; if (!pts) return; B.held = pts; B.pts = null; const tool = terr.tool, size = terr.size; map.dirty = true; building = true; requestAnimationFrame(() => setTimeout(() => { building = false; try { strokeLand(tool, size, pts); } catch (e) { console.error(e); toast('Something went wrong: ' + e.message); } finally { B.held = null; map.dirty = true; } })); },
    draw(v, g) {
      const t = terr.tool, line = t === 'river', R = terr.size * v.s, col = t === 'clear' ? INK.paper : paintColor(t), pts = B.pts || B.held; g.save(); g.lineCap = g.lineJoin = 'round';
      if (pts) { const l = pts.map(p => v.toScreen(p[0], p[1])); g.beginPath(); l.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (l.length === 1) g.lineTo(l[0][0] + .1, l[0][1]); g.globalAlpha = line ? 1 : .55; g.strokeStyle = col; g.lineWidth = line ? 4 : R * 2; g.stroke(); }
      g.globalAlpha = 1; if (v.mouse) for (const [c, w] of [[INK.paper, 4], [INK.ink, 1.8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(v.mouse[0], v.mouse[1], line ? 5 : R, 0, 7); g.stroke(); } g.restore();
    }
  };
}
function terClick(b) {
  const a = b.dataset.ter; if (!a) return false;
  if (a === 'open') openTerrain(); if (a === 'back') closeTerrain(); if (a === 'tool') setPaint(b.dataset.k);
  if (a === 'reset') putLand(undefined, null, null, 'The land is back as it was made. Undo brings the painting back.'); return true;
}

// ----- one stroke -----
// terrain cells under the brush. The rim is ragged, so coasts and woods don't come out as perfect circles
function brushCells(T, pts, r, crisp) {
  const out = new Set(), R = r / CELL, add = (x, y) => { const cx = x / CELL, cy = y / CELL; for (let j = Math.max(0, Math.floor(cy - R)); j <= Math.min(GH - 1, cy + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(GW - 1, cx + R); i++) { const d = dist(i + .5, j + .5, cx, cy); if (d <= (crisp ? R : R * clamp(.86 + .3 * T.detail(i / 9, j / 9) + .14 * T.detail(i / 3, j / 3), .6, 1))) out.add(j * GW + i); } out.add(cellAt(x, y)); };
  pts.forEach((p, k) => { if (!k) return add(p[0], p[1]); const q = pts[k - 1], n = Math.max(1, Math.ceil(dist(p[0], p[1], q[0], q[1]) / Math.max(CELL, r / 3))); for (let m = 1; m <= n; m++) add(lerp(q[0], p[0], m / n), lerp(q[1], p[1], m / n)); }); return out;
}
function strokeLand(tool, size, pts) {
  const T = world.T, was = root.land || {}, inside = p => p[0] > 0 && p[1] > 0 && p[0] < WW && p[1] < WH;
  if (tool === 'river') { const r = riverFrom(T, pts.filter(inside)); if (!r) return toast('Draw a longer line over land to make a river'); return putLand({ ...was, r: [...(was.r || []), r] }, new Set(), tool); }
  const cells = brushCells(T, pts, size, tool === 'clear'), a = readLand(was.c); let n = 0;
  for (const i of cells) {
    const c = a[i], wet = !!T.water[i]; let v = c;
    if (tool === 'clear') v = 0; else if (tool === 'water') v = wet ? c : 1; else if (tool === 'land') v = wet ? landCode(1, 0) : c;
    else { const rel = c > 1 ? (c - 2) / 11 | 0 : 0, b = c > 1 ? (c - 2) % 11 : 0; v = tool === 'peak' ? landCode(3, b) : tool === 'hill' ? landCode(2, b) : tool === 'flat' ? wet ? c : landCode(1, b) : landCode(T.relief[i] === 1 && !wet ? rel : 1, +tool.slice(1) - 1); }
    if (v !== c) { a[i] = v; n++; }
  }
  let r = was.r; if (tool === 'clear' && r) r = r.filter(l => { for (let k = 0; k < l.length; k += 2) if (cells.has(cellAt(l[k], l[k + 1]))) return false; return true; });
  if (!n && (r || []).length === (was.r || []).length) return toast({ clear: 'Nothing is painted there', water: 'That is already water', land: 'That is already land. Pick what grows there, or a height.', flat: 'That is already water' }[tool] || 'Nothing to change there');
  putLand({ c: writeClaims(a), r }, cells, tool);
}
// a drawn line, thinned out and joined to the water at its lower end
function riverFrom(T, pts) {
  let l = []; for (const p of pts) if (!l.length || dist(p[0], p[1], l.at(-1)[0], l.at(-1)[1]) > 7) l.push(p); const wet = p => T.water[cellAt(p[0], p[1])];
  if (l.length > 1 && wet(l[0]) && !wet(l.at(-1))) l.reverse(); while (l.length && wet(l[0])) l.shift(); const k = l.findIndex(p => wet(p) === 1); if (k >= 0) l = l.slice(0, k + 1);
  if (l.length < 3) return null; const end = l.at(-1);
  if (!wet(end)) { let best = null, bd = 34; const near = T.nearRiver(end[0], end[1], 24); if (near) { best = [near.R.x[near.k], near.R.y[near.k]]; bd = dist(end[0], end[1], ...best); } const c = cellAt(end[0], end[1]); for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const X = c % GW + x, Y = (c / GW | 0) + y; if (X < 0 || Y < 0 || X >= GW || Y >= GH || !T.water[Y * GW + X]) continue; const q = [(X + .5) * CELL, (Y + .5) * CELL], d = dist(end[0], end[1], q[0], q[1]); if (d < bd) { bd = d; best = q; } } if (best && bd > 1) l.push(best); }
  return l.flatMap(p => [+p[0].toFixed(1), +p[1].toFixed(1)]);
}

// ----- putting it on the map: the terrain is worked out first, so the storyteller can be asked before a town floods -----
function putLand(land, cells, tool, note) {
  if (land && !land.c && !(land.r || []).length) land = undefined; if (land) land = JSON.parse(JSON.stringify(land));
  const old = world.T, T = finishTerrain(old.base, land), lost = [], seen = new Set();
  for (const d of allDocs()) for (const p of d.pois) if (p.kind !== 'wreck' && shoreAt(T, p.x, p.y, .05) < 0 && shoreAt(old, p.x, p.y, .05) >= 0) { lost.push([d, p]); seen.add(p.name); }
  const go = () => {
    change(() => {
      if (land) root.land = land; else delete root.land; for (const [d, p] of lost) d.pois = d.pois.filter(q => q !== p); world.T = T; world.landStamp = world.homeStamp = null; world.cities.clear();
      for (const d of allDocs()) { mendRoads(d, old, T); mendLabels(d, T); if (tool) nameStroke(d, T, cells, tool); } world.roadEdges = null; settleLabels(root);
    }, {}); if (terr) drawTerrain(); if (note) toast(note); else if (lost.length) toast(`${lost.length === 1 ? lost[0][1].name + ' is' : lost.length + ' places are'} gone. Undo brings ${lost.length === 1 ? 'it' : 'them'} back.`);
  };
  if (!lost.length) return go(); const names = [...seen];
  dialog(`<h2>${names.length === 1 ? `Flood ${esc(names[0])}?` : `Flood ${names.length} places?`}</h2><div class="warnbox"><b>The water would cover ${names.length === 1 ? 'this place' : 'these places'}</b><ul>${names.slice(0, 8).map(n => `<li>${esc(n)}</li>`).join('')}${names.length > 8 ? `<li>and ${names.length - 8} more</li>` : ''}</ul></div><p class="note">${names.length === 1 ? 'It is' : 'They are'} removed from the world. Undo brings everything back.</p>${dlgEnd('Flood and remove')}`, go);
}
// roads go around new water where they can, and stop at the shore where they can't. Sea routes go around new land
function mendRoads(doc, old, T) {
  const wet = p => !!T.water[cellAt(p[0], p[1])], news = (p, sea) => { const i = cellAt(p[0], p[1]); return sea ? old.water[i] === 1 && T.water[i] !== 1 : !old.water[i] && T.water[i]; }, keep = [], gaps = [];
  for (const rd of doc.roads) {
    const P = rd.pts, n = P.length, sea = rd.k === 'sea'; let hit = false; for (let k = 0; k < n && !hit; k++) { const q = P[Math.min(n - 1, k + 1)]; for (let m = 0; m < 4 && !hit; m++) hit = news([lerp(P[k][0], q[0], m / 4), lerp(P[k][1], q[1], m / 4)], sea); } if (!hit) { keep.push(rd); continue; }
    if (sea) { gaps.push([P[0], P[n - 1], 'sea']); continue; }
    let run = [], last = null; const flush = () => { if (run.length > 1) keep.push({ ...rd, pts: run }); run = []; };
    for (const p of P) { if (wet(p)) { flush(); continue; } if (!run.length && last) gaps.push([last, p, rd.k]); run.push(p); last = p; } flush();
  }
  if (keep.length === doc.roads.length && !gaps.length) return; doc.roads = keep; const w = { doc, T }, isle = p => T.land.id[cellAt(p[0], p[1])];
  for (const [a, b, k] of gaps) if (k === 'sea' ? [a, b].every(p => doc.pois.some(q => dist(q.x, q.y, p[0], p[1]) < 1)) : isle(a) === isle(b)) layRoad(w, { x: a[0], y: a[1] }, { x: b[0], y: b[1] }, k);
}
// names of things that are no longer there
const LABEL_ON = { range: (T, i) => T.relief[i] === 2, forest: (T, i) => T.biome[i] === B.FOREST, taiga: (T, i) => T.biome[i] === B.TAIGA, jungle: (T, i) => T.biome[i] === B.JUNGLE, desert: (T, i) => T.biome[i] === B.DESERT, swamp: (T, i) => T.biome[i] === B.SWAMP, snow: (T, i) => T.biome[i] === B.SNOW, savanna: (T, i) => T.biome[i] === B.SAVANNA, plain: (T, i) => T.biome[i] === B.GRASS, special: (T, i) => T.biome[i] === B.SPECIAL, lake: (T, i) => T.water[i] === 2, sea: (T, i) => T.water[i] === 1, bay: (T, i) => T.water[i] === 1, island: (T, i) => T.water[i] !== 1 };
function mendLabels(doc, T) { doc.labels = doc.labels.filter(l => l.kind === 'river' ? T.nearRiver(l.x, l.y, 8) : !LABEL_ON[l.kind] || LABEL_ON[l.kind](T, cellAt(l.x, l.y))); }
// something big and new gets a name, unless it joins something that has one
function nameStroke(doc, T, cells, tool) {
  const theme = doc.params.theme, used = new Set([...doc.labels, ...doc.pois].map(q => q.name)), r = makeRng(`stroke:${doc.nextId}:${theme}`), put = (kind, x, y, size, ang) => doc.labels.push({ id: 'l' + doc.nextId++, kind, name: geoName(theme, kind, r, used), x, y, size, ang: ang || 0 });
  if (tool === 'river') { const R = T.rivers.find(q => q.drawn === (root.land.r || []).length - 1); if (!R || R.len < 70) return; const k = R.x.length >> 1, a = Math.max(0, k - 12), b = Math.min(R.x.length - 1, k + 12); let g = Math.atan2(R.y[b] - R.y[a], R.x[b] - R.x[a]); if (g > Math.PI / 2) g -= Math.PI; if (g < -Math.PI / 2) g += Math.PI; return put('river', R.x[k], R.y[k], Math.min(130, R.len * .4), g); }
  const kind = { peak: 'range', water: 'lake', land: 'island', b5: 'plain', b6: 'forest', b4: 'taiga', b7: 'jungle', b8: 'savanna', b9: 'desert', b10: 'swamp', b2: 'snow', b11: 'special' }[tool]; if (!kind) return;
  const [min, most] = { range: [60, 420], lake: [10, 120], island: [25, 260], plain: [450, 320], savanna: [400, 320], snow: [250, 360], swamp: [60, 200], special: [70, 300] }[kind] || [160, 300], f = i => ((i / HW) | 0) * 2 * GW + (i % HW) * 2, half = new Set([...cells].map(i => ((i / GW) >> 1) * HW + ((i % GW) >> 1)));
  const own = components(HW, HH, i => LABEL_ON[kind](T, f(i))), big = own.list.filter(c => c.size >= min && (kind !== 'island' || c.size < 1500) && c.cells.some(i => half.has(i))).sort((a, b) => b.size - a.size)[0]; if (!big) return;
  const at = l => own.id[landCell(l.x, l.y)]; if (doc.labels.some(l => l.kind === kind && at(l) === big.id)) return; const o = orient(big.cells); put(kind, o.x, o.y, Math.min(most, o.len), kind === 'island' || kind === 'lake' ? 0 : o.ang);
}
