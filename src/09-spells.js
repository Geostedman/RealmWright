// ---------- spell areas: a circle, cone, line or square on the grid that picks out everyone inside ----------
// Sizes are in feet, and a square is 5 feet. An area is [shape, size, colour, rounds it stays or 0 for a moment, 1 when it comes from the caster or 2 when it also counts for them, 1 when it goes along with whoever it is around]
const AREA_SHAPES = { circle: 'Circle', cone: 'Cone', line: 'Line', square: 'Square' };
const AREA_COLORS = { fire: '#d9541e', cold: '#3f86bf', storm: '#d9a400', poison: '#5f9a3a', arcane: '#7a5ac0', dark: '#4b4652', light: '#d8b04a', plain: '#8a7d6a' };
const SPELLS = {
  'Fireball': ['circle', 20, 'fire', 0], 'Burning hands': ['cone', 15, 'fire', 0, 1], 'Lightning bolt': ['line', 100, 'storm', 0, 1], 'Cone of cold': ['cone', 60, 'cold', 0, 1], 'Thunderwave': ['square', 15, 'storm', 0, 1], 'Shatter': ['circle', 10, 'arcane', 0],
  'Ice storm': ['circle', 20, 'cold', 0], 'Dragon\'s breath, 30 ft': ['cone', 30, 'fire', 0, 1], 'Dragon\'s breath, 60 ft': ['cone', 60, 'fire', 0, 1], 'Sleep': ['circle', 20, 'arcane', 0], 'Bless or cure, 30 ft': ['circle', 30, 'light', 0, 2],
  'Web': ['square', 20, 'plain', 600], 'Fog cloud': ['circle', 20, 'cold', 600], 'Darkness': ['circle', 15, 'dark', 100], 'Stinking cloud': ['circle', 20, 'poison', 10], 'Cloudkill': ['circle', 20, 'poison', 100], 'Moonbeam': ['circle', 5, 'light', 10], 'Spirit guardians': ['circle', 15, 'light', 100, 1, 1], 'Wall of fire': ['line', 60, 'fire', 10], 'Entangle': ['square', 20, 'poison', 10], 'Silence': ['circle', 20, 'arcane', 100]
};
let areaPick = { shape: 'circle', ft: 20, color: 'fire', left: 0, name: '' }, areaWalls = true;
const areaDirs = s => s === 'cone' || s === 'line', areaTurns = a => areaDirs(a.shape) || !!a.at && a.shape === 'square';   // a square from a caster lies beside them, on the side they choose
// where an area may start: circles and even squares on a corner of the grid, cones and lines in the middle of a square, as if cast by whoever stands there
function areaSnap(a, gx, gy) {
  const mid = areaDirs(a.shape) || a.at || a.shape === 'square' && Math.round(a.ft / 5) % 2; a.x = mid ? Math.floor(gx) + .5 : Math.round(gx); a.y = mid ? Math.floor(gy) + .5 : Math.round(gy);
  a.from = [Math.floor(gx), Math.floor(gy)]; a.x = clamp(a.x, 0, dun.D.w); a.y = clamp(a.y, 0, dun.D.h); a.cells = null;
}
const areaReach = a => a.ft / 5 + (areaDirs(a.shape) || a.at && a.shape === 'circle' ? .5 : 0);   // a cone, or a ring around the caster, is measured from the edge of their square
function areaHas(a, x, y) {
  const dx = x - a.x, dy = y - a.y, R = areaReach(a), e = .01;
  if (a.shape === 'circle') return Math.hypot(dx, dy) <= R + e; if (a.shape === 'square') return Math.max(Math.abs(dx), Math.abs(dy)) <= R / 2 + e;
  const u = dx * Math.cos(a.a) + dy * Math.sin(a.a), v = Math.abs(dy * Math.cos(a.a) - dx * Math.sin(a.a)); if (u < .3 || u > R + e) return false;
  return a.shape === 'cone' ? v <= Math.max(u / 2, .3) + e : v <= .5 + e;
}
// nothing solid between two squares: walls and shut doors stop a spell
function areaClear(a, X, Y) {
  const [x0, y0] = a.from, step = fogEdges(), n = Math.max(1, Math.ceil(Math.hypot(X - x0, Y - y0) * 5)); let x = x0, y = y0; const go = (p, q, P, Q) => step(p, q, P, Q) === 1;
  for (let k = 1; k <= n; k++) {
    const nx = Math.floor(lerp(x0, X, k / n) + .5), ny = Math.floor(lerp(y0, Y, k / n) + .5); if (nx === x && ny === y) continue;
    if (nx === x || ny === y ? !go(x, y, nx, ny) : !(go(x, y, nx, y) && go(nx, y, nx, ny) || go(x, y, x, ny) && go(x, ny, nx, ny))) return false; x = nx; y = ny;
  }
  return true;
}
// an area that goes along with somebody moves when they do. While they are down it stays where they fell
const areaGoes = a => !!a.name && !!SPELLS[a.name] && !!SPELLS[a.name][5], areaHolder = a => a.on && dun.tokens ? dun.tokens.find(t => t.id === a.on) : null;
function areaFollow(a) {
  const t = areaHolder(a); if (!t || t.dead) return; const x = Math.floor(t.x), y = Math.floor(t.y); if (x === a.from[0] && y === a.from[1] || !(G(dun.D, x, y) > 0)) return;
  a.from = [x, y]; a.at = [x + .5, y + .5]; [a.x, a.y] = a.at; a.cells = null;
}
// the squares an area covers
function areaCells(a) {
  areaFollow(a);
  if (a.cells) return a.cells; const D = dun.D, R = areaReach(a) + 1, s = a.cells = new Set(), solid = a.walls && G(D, ...a.from);
  for (let y = Math.max(0, Math.floor(a.y - R)); y < Math.min(D.h, a.y + R); y++) for (let x = Math.max(0, Math.floor(a.x - R)); x < Math.min(D.w, a.x + R); x++) if (G(D, x, y) && areaHas(a, x + .5, y + .5) && (!solid || areaClear(a, x, y))) s.add(y * D.w + x);
  return s;
}
const areaTokens = a => { const s = areaCells(a), W = dun.D.w; return visTokens().filter(t => !t.dead && t.id !== a.spare && s.has(Math.floor(t.y) * W + Math.floor(t.x))); };
const areaName = a => a.name || `${a.ft} ft ${AREA_SHAPES[a.shape].toLowerCase()}`;
function drawAreas(g, img, players) {
  if (!feat('spells')) return; const P = img.P, W = dun.D.w, f = players && dun.fog, l = (dun.areas || []).concat(dun.aim && dun.aim.x != null ? [dun.aim] : []); if (!l.length) return;
  g.save(); g.translate(img.pad, img.pad); g.lineJoin = 'round';
  for (const a of l) {
    areaFollow(a); const c = INK.ground ? AREA_COLORS[a.color] : INK.ink, R = areaReach(a) * P, x = a.x * P, y = a.y * P;
    g.fillStyle = c; g.globalAlpha = INK.ground ? .34 : .2; g.beginPath(); for (const i of areaCells(a)) if (!f || f[i]) g.rect(i % W * P, Math.floor(i / W) * P, P, P); g.fill();
    if (f && !f[a.from[1] * W + a.from[0]]) continue;       // players do not learn where something unseen began
    const path = () => { g.beginPath(); if (a.shape === 'circle') g.arc(x, y, R, 0, 7); else if (a.shape === 'square') g.rect(x - R / 2, y - R / 2, R, R);
      else { const p = a.shape === 'cone' ? [[0, 0], [R, -R / 2], [R, R / 2]] : [[P * .5, -P / 2], [R, -P / 2], [R, P / 2], [P * .5, P / 2]], C = Math.cos(a.a), S = Math.sin(a.a); p.forEach(([u, v], i) => { const X = x + u * C - v * S, Y = y + u * S + v * C; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); } };
    g.globalAlpha = 1; g.setLineDash([]); path(); g.strokeStyle = INK.paper; g.lineWidth = 6; g.stroke(); g.strokeStyle = c; g.lineWidth = 3; if (a === dun.aim) g.setLineDash([10, 7]); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.arc(x, y, 4, 0, 7); g.fillStyle = c; g.fill();
    if (a.left && a !== dun.aim) { g.font = `700 ${Math.round(P * .34)}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = INK.paper; g.lineWidth = 4; const t = `${areaName(a)}${dun.init ? `, ${a.left} round${a.left === 1 ? '' : 's'}` : ''}`, ty = y - (a.shape === 'circle' ? R : a.shape === 'square' ? R / 2 : P * .5) + P * .05; g.strokeText(t, x, ty); g.fillStyle = INK.ink; g.fillText(t, x, ty); }
  }
  g.restore(); drawCasts(g, img, players, false);
}
// ----- aiming: circles and squares land where you click; cones and lines start there and then turn to the pointer -----
function aimStart() {
  const c = areaCaster(), own = areaPick.name && SPELLS[areaPick.name] ? SPELLS[areaPick.name][4] : areaDirs(areaPick.shape) && c && c.picked ? 1 : 0, from = own && c;
  dun.aim = { ...areaPick, walls: areaWalls, a: 0, x: null, by: c && c.t.id, picked: !!c && c.picked }; dun.held = null; dun.sel.clear(); dun.fogTool = null; const b = $('#dun .fogbar'); if (b) b.outerHTML = fogBar(); areaPanel(); $('#dun canvas').style.cursor = 'crosshair'; if (from) aimFrom(dun.aim, c.t, own); toast(!from ? areaDirs(areaPick.shape) ? `Click ${areaPick.name && !own ? 'where it starts' : 'whoever casts it'}, then click to choose the direction` : 'Click the map to put it down' : `${areaName(dun.aim)} from ${c.t.name || c.t.short}. ${areaTurns(dun.aim) ? 'Click to choose the direction' : 'Click the map to cast it'}`); dunDraw(); }
// who casts: the character picked on the map, or else whoever's turn it is. Those an area has just hit are selected too, and are not casting
function areaCaster() {
  const ok = id => visTokens().find(t => t.id === id && !t.dead && G(dun.D, Math.floor(t.x), Math.floor(t.y)) > 0), a = dun.aim, one = dun.sel.size === 1 && [...dun.sel][0], turn = turnIds();
  const t = a ? ok(a.by) : ok(dun.held) || one && one !== dun.hit && ok(one); if (t) return { t, picked: a ? a.picked : true };
  const u = turn && turn.size === 1 && ok([...turn][0]); return u ? { t: u, picked: false } : null;
}
// start an area at its caster, facing the nearest of the other side until the pointer says otherwise
function aimFrom(a, t, own) {
  const side = q => q.role === 'hero' || q.role === 'npc', foe = visTokens().filter(q => !q.dead && side(q) !== side(t)).sort((p, q) => dist(p.x, p.y, t.x, t.y) - dist(q.x, q.y, t.x, t.y))[0];
  a.from = [Math.floor(t.x), Math.floor(t.y)]; a.at = [a.from[0] + .5, a.from[1] + .5]; [a.x, a.y] = a.at; a.set = a.aimed = true; a.cells = null; if (own !== 2) a.spare = t.id;
  if (areaTurns(a)) aimTurn(a, ...(foe ? [foe.x, foe.y] : [a.x + 1, a.y])); dun.sel.clear(); for (const q of areaTokens(a)) dun.sel.add(q.id);
}
function aimTurn(a, gx, gy) {
  const [x, y] = a.at || [a.x, a.y]; if (Math.hypot(gx - x, gy - y) <= .4) return; a.a = Math.atan2(gy - y, gx - x); a.cells = null; a.aimed = true;
  if (a.shape === 'square') { const k = Math.round(a.a / Math.PI * 4) * Math.PI / 4, far = a.ft / 10 + .5; a.x = x + Math.round(Math.cos(k)) * far; a.y = y + Math.round(Math.sin(k)) * far; }
}
function aimStop() { if (!dun || !dun.aim) return; dun.aim = null; $('#dun canvas').style.cursor = ''; areaPanel(); dunDraw(); }
function aimTo(gx, gy) {
  const a = dun.aim; if (!a.set) { areaSnap(a, gx, gy); if (areaDirs(a.shape)) a.cells = new Set([a.from[1] * dun.D.w + a.from[0]].filter(() => G(dun.D, ...a.from))); }
  else if (areaTurns(a)) aimTurn(a, gx, gy);
  if (!areaTurns(a) || a.aimed) { dun.sel.clear(); for (const t of areaTokens(a)) dun.sel.add(t.id); }
  dunDraw();
}
function aimDown(gx, gy) { const a = dun.aim; if (areaTurns(a)) { if (!a.set) { aimTo(gx, gy); a.set = true; a.a = 0; a.cells = new Set(); a.pressed = true; } else { a.pressed = false; aimTo(gx, gy); } } else aimTo(gx, gy); }
function aimUp(gx, gy, sx, sy) {
  const a = dun.aim; if (areaTurns(a) && !a.aimed) return dunDraw(); if (a.pressed && Math.hypot(gx - a.x, gy - a.y) < .8) return; aimTo(gx, gy);
  const n = turnNow(), c = areaCaster(), src = c && !a.at && !a.id && (Math.abs(c.t.x - a.x) > 1 || Math.abs(c.t.y - a.y) > 1) ? [c.t.x, c.t.y] : null, area = { id: a.id || 'a' + Date.now().toString(36), src, open: src && (c.t.role === 'hero' || c.t.role === 'npc' || dun.showEnemies) ? 1 : 0, shape: a.shape, ft: a.ft, color: a.color, left: a.left, name: a.name, walls: a.walls, x: a.x, y: a.y, a: a.a, from: a.from, at: a.at, spare: a.spare, by: n }, on = areaGoes(a) && visTokens().find(t => !t.dead && Math.floor(t.x) === a.from[0] && Math.floor(t.y) === a.from[1]); if (on) { area.on = area.spare = on.id; area.at = [a.from[0] + .5, a.from[1] + .5]; [area.x, area.y] = area.at; } dun.aim = null; $('#dun canvas').style.cursor = ''; castStart(area.id, true, castLook(area)); (dun.areas || (dun.areas = [])).push(area); areaChoose(area); areaMenu(area, sx, sy);
}
function areaChoose(a) { dun.sel.clear(); const l = areaTokens(a); for (const t of l) dun.sel.add(t.id); dun.hit = l.length === 1 ? l[0].id : null; areaPanel(); dunDraw(); return l; }
function areaDrop(a) { dun.areas = dun.areas.filter(q => q !== a); dun.sel.clear(); areaPanel(); dunDraw(); }
function areaMenu(a, sx, sy) {
  $('#toast').classList.remove('on'); const l = areaChoose(a), n = l.length, it = (k, t) => `<button role="menuitem" data-a="${k}">${t}</button>`;
  showMenu(sx, sy, areaName(a), `<b>${esc(areaName(a))}: ${n ? `${n} inside` : 'nobody inside'}</b>` + (areaHolder(a) ? `<span>Goes along with ${esc(areaHolder(a).name || areaHolder(a).short)}</span>` : '') + (n ? it('hp', 'Damage or heal…') + (feat('conditions') ? it('cond', 'Conditions…') : '') : '') + (areaTurns(a) ? it('turn', 'Turn it') : it('move', 'Move it')) + it('drop', 'Take it away'), b => {
    const k = b.dataset.a; if (k === 'hp') hpDialog(l, () => { if (!a.left) areaDrop(a); }); if (k === 'cond') condDialog(l); if (k === 'drop') areaDrop(a);
    if (k === 'move' || k === 'turn') { dun.areas = dun.areas.filter(q => q !== a); dun.aim = { ...a, on: null, cells: null, set: k === 'turn', aimed: k === 'turn', pressed: false }; areaPanel(); $('#dun canvas').style.cursor = 'crosshair'; dunDraw(); }
  });
}
function areaHtml() {
  const p = areaPick, on = dun && dun.aim, l = dun && dun.areas || [];
  return `<h3>Spells and areas</h3><p>Pick a spell or a shape, then put it on the map. In a fight, a spell starts as soon as you pick it: from the character you clicked, or whoever's turn it is, if it comes from its caster. Everyone inside is selected, ready for damage.</p>
  <label>Spell<select data-area="spell"><option value="">My own area</option>${Object.keys(SPELLS).map(k => `<option ${k === p.name ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
  <div class="row"><label>Shape<select data-area="shape">${Object.entries(AREA_SHAPES).map(([k, n]) => `<option value="${k}" ${k === p.shape ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>${{ circle: 'Radius', square: 'Side' }[p.shape] || 'Length'}, ft<input data-area="ft" type="number" min="5" max="300" step="5" value="${p.ft}"></label><label>Rounds it stays<input data-area="left" type="number" min="0" max="999" value="${p.left}" title="0 for an area that is over at once"></label></div>
  <label class="check"><input type="checkbox" data-area="walls" ${areaWalls ? 'checked' : ''}> Walls and shut doors stop it</label>
  <button class="btn small ${on ? '' : 'solid'}" data-d="${on ? 'aimstop' : 'aim'}">${on ? 'Cancel' : 'Put it on the map'}</button>${l.length ? `<ul>${l.map(a => `<li><i style="background:${AREA_COLORS[a.color]}"></i><button class="iname" data-aopen="${a.id}">${esc(areaName(a))}</button><span>${areaTokens(a).length} inside${a.left ? `, ${a.left} round${a.left === 1 ? '' : 's'}` : ''}</span><button class="btn small" data-adrop="${a.id}" aria-label="Take away ${esc(areaName(a))}">Remove</button></li>`).join('')}</ul>` : ''}`;
}
function areaPanel() { const e = $('#dun .areas'); if (e) e.innerHTML = areaHtml(); }
function areaInput(e) {
  const k = e.target.dataset.area, v = e.target.value; if (k === 'walls') areaWalls = e.target.checked;
  else if (k === 'spell') { const s = SPELLS[v]; areaPick = s ? { shape: s[0], ft: s[1], color: s[2], left: s[3], name: v } : { ...areaPick, name: '', color: 'arcane' }; }
  else { if (k === 'shape') areaPick = { ...areaPick, shape: v }; if (k === 'ft') areaPick = { ...areaPick, ft: clamp(Math.round((parseInt(v) || 5) / 5) * 5, 5, 300) }; if (k === 'left') areaPick = { ...areaPick, left: clamp(parseInt(v) || 0, 0, 999) }; if (k !== 'left') areaPick.name = ''; }
  if (dun.aim || k === 'spell' && SPELLS[v] && (dun.init || areaCaster())) aimStart(); else areaPanel();
}
function areaClick(b) {
  const k = b.dataset.d, id = b.dataset.aopen || b.dataset.adrop, a = id && (dun.areas || []).find(q => q.id === id); if (k === 'aim') aimStart(); if (k === 'aimstop') { dun.sel.clear(); aimStop(); }
  if (a && b.dataset.adrop) areaDrop(a); else if (a) { const r = b.getBoundingClientRect(); areaMenu(a, r.left, r.bottom); }
}

// ---------- conditions: what ails or helps a marker, for a number of rounds or until taken off ----------
// Kept on the marker as { k, left, by }: left is rounds to go or null, by is whose turn it was when it began.
// A round has passed each time that turn comes round again
const CONDITIONS = {
  blinded: ['Blinded', '#4b4652', 'M2 12c5-7 15-7 20 0-5 7-15 7-20 0z M4 20L20 4', 'Cannot see. Attacks against them have advantage, and their own have disadvantage'],
  charmed: ['Charmed', '#c2517f', 'M12 20C2 13 3 5 8 5c2 0 4 2 4 4 0-2 2-4 4-4 5 0 6 8-4 15z', 'Cannot attack whoever charmed them'],
  concentrating: ['Concentrating', '#3f86bf', 'M12 3a9 9 0 1 0 .1 0z M12 9a3 3 0 1 0 .1 0z', 'Holding a spell. Damage may break it'],
  deafened: ['Deafened', '#6d6a75', 'M7 10a5 5 0 0 1 10 0c0 4-4 4-4 8 0 3-4 3-4 0 M3 21L21 3', 'Cannot hear'],
  exhausted: ['Exhausted', '#8a7d6a', 'M4 5h9l-9 9h9 M14 13h6l-6 7h6', 'Worn out: worse at everything'],
  frightened: ['Frightened', '#7a5ac0', 'M12 3v11 M12 19v.1', 'Disadvantage while they can see what they fear, and cannot move closer to it'],
  grappled: ['Grappled', '#9a6a2f', 'M6 21V9 M10 21V5 M14 21V5 M18 21V9 M6 15h12', 'Speed is 0'],
  incapacitated: ['Incapacitated', '#6d6a75', 'M4 12h16 M8 7l8 10 M16 7L8 17', 'Cannot take actions or reactions'],
  invisible: ['Invisible', '#7fa7b8', 'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M6 6l2 2 M16 16l2 2 M18 6l-2 2 M8 16l-2 2', 'Cannot be seen. Attacks against them have disadvantage'],
  paralyzed: ['Paralyzed', '#c79400', 'M14 2L6 13h6l-2 9 8-12h-6z', 'Cannot move or act. Hits from close by are critical hits'],
  petrified: ['Petrified', '#7d7f80', 'M5 20l-2-8 6-8 8 2 4 8-4 6z M9 4l2 8 10 2 M11 12l-6 8', 'Turned to stone'],
  poisoned: ['Poisoned', '#5f9a3a', 'M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z', 'Disadvantage on attacks and ability checks'],
  prone: ['Prone', '#9a6a2f', 'M12 4v11 M7 11l5 5 5-5 M4 21h16', 'On the ground. Close attacks have advantage, distant ones disadvantage'],
  restrained: ['Restrained', '#8a5a3c', 'M4 4l16 16 M20 4L4 20 M12 2v20 M2 12h20', 'Speed is 0. Attacks against them have advantage, and their own have disadvantage'],
  stunned: ['Stunned', '#c79400', 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z', 'Cannot move or act. Attacks against them have advantage'],
  unconscious: ['Unconscious', '#39434f', 'M3 10c5 6 13 6 18 0 M6 14l-2 3 M12 15v4 M18 14l2 3', 'Asleep or knocked out'],
  burning: ['Burning', '#d9541e', 'M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 2 3 3 3 1-3 0-6 0-9z', 'Takes fire damage each turn until put out'],
  blessed: ['Blessed', '#d8a93a', 'M12 3v18 M5 9h14', 'Adds a d4 to attacks and saving throws'],
  cursed: ['Cursed', '#6b3f8f', 'M12 3a8 8 0 0 0-5 14v4h10v-4a8 8 0 0 0-5-14z M9 11v.1 M15 11v.1 M12 15v.1', 'Under a hex or a curse']
};
const condOf = k => CONDITIONS[k] || [k, '#4b4652', 'M4 12h16 M12 4v16', ''], condPaths = {}, condPath = k => condPaths[k] || (condPaths[k] = new Path2D(condOf(k)[2]));
const condText = t => feat('conditions') && t.cond && t.cond.length ? t.cond.map(c => condOf(c.k)[0] + (c.left != null ? ` (${c.left})` : '')).join(', ') : '';
const turnNow = () => { const I = dun.init; return I && I.list[I.turn] ? I.list[I.turn].key : null; };
function condPut(t, k, left) { t.cond = (t.cond || []).filter(c => c.k !== k); t.cond.push({ k, left, by: turnNow() }); }
function condKeep(list) { heroSave(list); foeSave(); areaPanel(); initPanel(true); dunDraw(); }
// small round badges over the top of a marker, with the rounds left on them
function drawConds(g, t, x, y, r, P) {
  const l = t.cond; if (!l || !l.length || !feat('conditions')) return; const q = P * .185, n = l.length, most = 5; g.save(); g.lineCap = g.lineJoin = 'round';
  l.slice(0, most).forEach((c, i) => {
    const a = -Math.PI / 2 + (i - (Math.min(n, most) - 1) / 2) * .86, X = x + Math.cos(a) * (r + q * .55), Y = y + Math.sin(a) * (r + q * .55), more = i === most - 1 && n > most, C = condOf(c.k);
    g.beginPath(); g.arc(X, Y, q, 0, 7); g.fillStyle = more ? INK.ink : INK.ground ? C[1] : INK.paper; g.fill(); g.strokeStyle = INK.ground ? '#fff' : INK.ink; g.lineWidth = 1.8; g.stroke();
    if (more) { g.fillStyle = INK.paper; g.font = `700 ${Math.round(q * 1.1)}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+' + (n - most + 1), X, Y + 1); return; }
    g.save(); const k = q * 1.3 / 24; g.translate(X - 12 * k, Y - 12 * k); g.scale(k, k); g.lineWidth = 2.6; g.strokeStyle = INK.ground ? '#fff' : INK.ink; g.stroke(condPath(c.k)); g.restore();
    if (c.left != null) { g.font = `700 ${Math.round(P * .24)}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const nx = X + Math.cos(a) * q * 1.75, ny = Y + Math.sin(a) * q * 1.75; g.strokeStyle = INK.paper; g.lineWidth = 3.5; g.strokeText(c.left, nx, ny); g.fillStyle = INK.ink; g.fillText(c.left, nx, ny); }
  });
  g.restore();
}
function condDialog(list) {
  const has = k => list.every(t => (t.cond || []).some(c => c.k === k)), some = k => list.some(t => (t.cond || []).some(c => c.k === k)), own = [...new Set(list.flatMap(t => (t.cond || []).map(c => c.k)).filter(k => !CONDITIONS[k]))], left = k => { const l = list.flatMap(t => (t.cond || []).filter(c => c.k === k && c.left != null).map(c => c.left)); return l.length ? ` <small>${Math.max(...l)} round${Math.max(...l) === 1 ? '' : 's'}</small>` : ''; };
  const who = list.length > 1 ? `${list.length} markers` : esc(list[0].name) + (list[0].num ? ' #' + list[0].num : ''), keys = [...Object.keys(CONDITIONS), ...own];
  dialog(`<h2>Conditions</h2><p>${who}</p><div class="conds">${keys.map(k => { const C = condOf(k); return `<label class="check" title="${esc(C[3])}"><input type="checkbox" name="c_${esc(k)}" ${has(k) ? 'checked' : ''}><i style="background:${C[1]}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${C[2]}"/></svg></i><span>${esc(C[0])}${left(k)}${!has(k) && some(k) ? ' <small>some</small>' : ''}</span></label>`; }).join('')}</div>
  <div class="row"><label>Something else<input name="own" maxlength="24" placeholder="On fire, marked, flying"></label><label>Rounds for new ones<input name="n" type="number" min="1" max="999" inputmode="numeric" placeholder="Until removed"></label></div><p class="note">Rounds count down as you step through initiative.</p>${dlgEnd('Save')}`, v => {
    const n = parseInt(v.n), rounds = n > 0 ? Math.min(n, 999) : null, mine = v.own.trim(), was = new Map(keys.map(k => [k, has(k)]));
    for (const k of keys) { const on = !!v['c_' + k]; if (on === was.get(k)) continue; for (const t of list) on ? condPut(t, k, rounds) : t.cond = (t.cond || []).filter(c => c.k !== k); }
    if (mine) { const k = Object.keys(CONDITIONS).find(q => condOf(q)[0].toLowerCase() === mine.toLowerCase()) || mine; for (const t of list) condPut(t, k, rounds); }
    condKeep(list);
  });
}
// the turn has come to `key`: whatever began on that turn has one round less to go. Returns what to put back if the storyteller steps back
function roundPass(key) {
  const I = dun.init, mine = by => (I.list.some(e => e.key === by) ? by : I.list[0].key) === key, back = [], ended = [];
  for (const t of dun.tokens) for (const c of [...(t.cond || [])]) if (c.left != null && mine(c.by)) { back.push([t, c, c.left]); if (--c.left <= 0) { t.cond = t.cond.filter(q => q !== c); if (!t.dead) ended.push(`${condOf(c.k)[0]} on ${t.name}${t.num ? ' #' + t.num : ''}`); } }
  for (const a of [...(dun.areas || [])]) if (a.left && mine(a.by)) { back.push([null, a, a.left]); if (--a.left <= 0) { dun.areas = dun.areas.filter(q => q !== a); ended.push(areaName(a)); } }
  if (ended.length) toast(`Over now: ${ended.slice(0, 4).join(', ')}${ended.length > 4 ? ` and ${ended.length - 4} more` : ''}`); return back;
}
function roundBack(l) { for (const [t, c, left] of l || []) { c.left = left; if (t) { if (dun.tokens.includes(t) && !(t.cond || []).some(q => q.k === c.k)) (t.cond || (t.cond = [])).push(c); } else if (!(dun.areas || []).includes(c)) (dun.areas || (dun.areas = [])).push(c); } }
// damage may break a held spell
function condHurt(hits) {
  const l = hits.filter(([t, n]) => n > 0 && (t.cond || []).some(c => c.k === 'concentrating')); if (!l.length || !feat('conditions')) return ''; const out = l.filter(([t]) => t.dead), up = l.filter(([t]) => !t.dead); for (const [t] of out) t.cond = t.cond.filter(c => c.k !== 'concentrating');
  return [...up.map(([t, n]) => `${t.name}: Constitution save, DC ${Math.max(10, Math.floor(n / 2))}, to keep concentrating`), ...out.map(([t]) => `${t.name} stops concentrating`)].join('. ');
}
