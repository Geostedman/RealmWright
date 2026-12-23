// ---------- handouts: letters, wanted posters and treasure maps for the players to look at ----------
// root.handouts: [{ id, kind, title, body, sign, at: a place, who, folk, face, pay, piece, names, seed }], kept until deleted.
// handNow is the one on the players' screen. It lies over whatever else is there, and is sent as finished HTML
let handNow = null;
const HAND_KINDS = { letter: 'Letter', poster: 'Wanted poster', map: 'Treasure map' };
// {t} a town, {p} the place, {n} and {m} people, {f} whoever rules here, {d} which way and how far, {s} a shop
const HAND_LETTERS = {
  plea: ['A plea for help', 'To whoever still answers letters,\n\nWe are nine days without word from {p}. Two went to look, and then two more. It lies {d}. The council in {t} says to wait for spring. We will not last until spring.\n\nCome armed. Come soon. Do not come alone.', 'Yours in haste, {n}'],
  warning: ['A warning', 'You do not know me, and it is better that way.\n\nSomebody in {t} is asking about you by name. They paid in new coin and they left on the road to {p}. If you must go there, do not use the front door, and do not trust anyone called {m}.\n\nBurn this.', 'A friend'],
  secret: ['Secret orders', '{m},\n\nThe shipment reaches {p} on the night of the new moon. See that it arrives with every seal unbroken. If anyone from {t} takes an interest, make them lose it.\n\nWe do not write names down. You have just read one. Forget it.', 'By my hand, {n}'],
  last: ['Last words', 'If you are reading this, I was wrong about the door.\n\nWe came to {p} for the gold, and there is gold. There is also something that counts it. {m} went back for the lamp and I can still hear the counting, but not {m}.\n\nTell them in {t} that I was brave. Nobody else needs to know.', '{n}'],
  love: ['A love letter', 'My dearest {m},\n\nEvery evening I walk to the edge of {t} and look {c}, toward {p}, because that is where you said you would be. The baker thinks I am simple. The baker may be right.\n\nCome home. Or write and tell me not to wait, and I will pretend it never arrived.', 'Always, {n}'],
  summons: ['A summons', 'By order of {f}\n\nThe bearer and all companions are called to {t} without delay, to answer for what took place at {p}. Safe passage is promised on the way in.\n\nNo promise is made about the way out.', 'Sealed and witnessed, {n}'],
  deed: ['A deed', 'Let it be known that {p}, lying {d}, with its walls, its cellars and everything that lives in them, passes this day to whoever holds this paper.\n\nThe seller makes no claim about the noises. The seller will not be answering questions. The seller has moved to {t}, under another name.', 'Signed, {n}']
};
const HAND_CRIMES = L('For robbing the tax wagon outside {t}, twice in one week|For setting fire to the granary in {t} and selling tickets|For posing as the mayor of {t} and governing rather well|For breaking into {p} and letting something out|For the theft of a bell, a bishop and a boat|For cheating at cards against {f}|For selling {t} to a foreigner|For crimes too numerous to fit on this poster');
const HAND_BEASTS = L('For raids on every road near {t}|For the empty farms between here and {t}|For what was found at {p}|For the travelers who never reached {t}'), HAND_TERMS = L('Dead or alive|Alive, if possible|Alive. We have questions|Dead, please|Do not approach alone');
const HAND_RIDDLES = L('Forty paces from the crooked tree, where the ground sounds hollow.|Go in by the low door. The high one is for the other guests.|Dig where the shadow falls at noon, and stop when it stops being earth.|Three knew of it. Two are buried with it.|Count the stones. If there are seven, leave. If there are six, dig.|It is not under the X. It is under the man who drew it.');
const hoodPath = g => { g.fillStyle = '#4b3626'; g.beginPath(); g.moveTo(10, 118); g.bezierCurveTo(8, 84, 26, 78, 34, 66); g.bezierCurveTo(24, 20, 50, 6, 62, 4); g.bezierCurveTo(78, 8, 98, 24, 87, 66); g.bezierCurveTo(98, 80, 112, 84, 110, 118); g.closePath(); g.fill(); g.fillStyle = '#17100b'; g.beginPath(); g.ellipse(61, 52, 18, 25, 0, 0, 7); g.fill(); g.fillStyle = '#f0d9a0'; g.beginPath(); g.ellipse(54, 49, 3.6, 2, .25, 0, 7); g.ellipse(68, 49, 3.6, 2, -.25, 0, 7); g.fill(); };

// ----- made from the world -----
const handSpots = () => world.doc.pois.filter(q => !gone(q));
function handFill(h, keep) {   // the words, for this kind, place and seed
  const r = makeRng(h.seed), th = world.doc.params.theme, q = world.byId.get(h.at) || handSpots()[0], town = isTown(q.kind) ? q : nearestTown(world.doc, q.x, q.y) || q, spots = world.doc.pois.filter(o => PLACE_KINDS[o.kind] && !o.secret && !gone(o) && o !== q).sort((a, b) => dist(a.x, a.y, q.x, q.y) - dist(b.x, b.y, q.x, q.y)), place = isTown(q.kind) ? spots[r.int(0, Math.min(2, Math.max(0, spots.length - 1)))] || q : q;
  const n = person(th, r, town), m = person(th, r), k = landLord(town.x, town.y), rules = k >= 0 ? world.doc.nations[k].name : `the council of ${town.name}`, dx = place.x - town.x, dy = place.y - town.y, mi = Math.round(dist(place.x, place.y, town.x, town.y)), low = s => s.replace(/^The /, 'the ');
  const words = { t: town.name, p: place.name, n: n.name, m: m.name, f: rules, c: compass(dx, dy), d: mi ? `${mi} mile${mi > 1 ? 's' : ''} ${compass(dx, dy)} of ${town.name}` : `close to ${town.name}` }, put = s => s.replace(/\{(\w)\}/g, (_, w, i) => i && !/[.\n] ?$/.test(s.slice(0, i)) ? low(words[w]) : words[w]), out = { ...h, ...keep };
  if (h.kind === 'letter') { const l = HAND_LETTERS[h.type] || HAND_LETTERS.plea; Object.assign(out, { title: '', body: put(l[1]), sign: put(l[2]) }); }
  if (h.kind === 'poster') {
    const lv = (world.doc.party || { level: 3 }).level, boss = h.type === 'boss' && PLACE_KINDS[place.kind] && bossAt(place), who = boss ? { name: cap1(boss), folk: '' } : m;
    Object.assign(out, { title: who.name, folk: who.folk, face: hashStr(who.name + h.seed) >>> 0, terms: r.pick(HAND_TERMS), body: put(r.pick(boss ? HAND_BEASTS : HAND_CRIMES)), pay: `${((4 + lv) * r.int(4, 14) * 5).toLocaleString('en')} ${coinNow()}`, sign: `By order of ${low(rules)}. Apply in ${town.name}.` });
  }
  if (h.kind === 'map') Object.assign(out, { title: '', body: r.pick(HAND_RIDDLES), sign: '' }); return out;
}
function bossAt(q) { try { const n = genDungeon(world.doc, q, 0).depth, D = genDungeon(world.doc, q, n - 1); for (const o of D.rooms) for (const f of o.foes) if (f.lead) return f.n; } catch { /* no map for this one */ } return ''; }

// ----- the look. Parchment in every palette, sized by its own width so that it is the same in the preview and on a big screen -----
function tornEdge(seed, piece) {   // a ragged outline, in percent. piece 1 or 2: torn down the middle
  const r = makeRng(seed), l = [], j = a => (r() - .5) * a, x0 = 1, x1 = 99; for (let x = x0; x <= x1; x += 3.5) l.push([x, 1 + r() * 1.3]); for (let y = 2; y <= 98; y += 4) l.push([x1 - r() * .9, y]); for (let x = x1; x >= x0; x -= 3.5) l.push([x, 99 - r() * 1.3]); for (let y = 98; y >= 2; y -= 4) l.push([x0 + r() * .9, y]);
  if (!piece) return l.map(p => p.map(v => v.toFixed(1) + '%').join(' ')).join(','); const cut = [], q = makeRng(seed + 5); let c = 50; for (let y = 0; y <= 100; y += 2.5) { c = clamp(c + (q() - .5) * 5, 43, 57); cut.push([c + j(.4), y]); }
  const side = piece === 1 ? [[1, 1], ...cut, [1, 99]] : [[99, 1], ...cut, [99, 99]]; return side.map(p => p.map(v => v.toFixed(1) + '%').join(' ')).join(',');
}
const paras = t => esc(t || '').split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
function handHtml(h) {
  const clip = tornEdge(h.seed || 7, h.kind === 'map' ? +h.piece || 0 : 0), wrap = (c, html) => `<div class="hand ${c}"><div class="sheet" style="clip-path:polygon(${clip})">${html}</div></div>`;
  if (h.kind === 'letter') return wrap('letter', `${paras(h.body)}<p class="sign">${esc(h.sign)}</p><i class="wax"></i>`);
  if (h.kind === 'poster') return wrap('poster', `<h1>Wanted</h1><p class="terms">${esc(h.terms)}</p><img alt="" src="${posterFace(h)}"><h2>${esc(h.title)}</h2>${paras(h.body)}<p class="pay">Reward: <b>${esc(h.pay)}</b></p><p class="sign">${esc(h.sign)}</p>`);
  if (h.kind === 'map') return wrap('tmap', `<img alt="A hand-drawn map" src="${treasureMap(h)}">${h.body ? `<p class="riddle ${+h.piece === 2 ? 'right' : +h.piece ? 'left' : ''}">${esc(h.body)}</p>` : ''}`);
  return wrap('page', `<h2>${esc(h.title)}</h2>${paras(h.body)}`);
}
function posterFace(h) {
  const c = document.createElement('canvas'); c.width = c.height = 360; const g = c.getContext('2d'); g.fillStyle = '#dcc48e'; g.fillRect(0, 0, 360, 360); g.strokeStyle = '#7a5a34'; g.lineWidth = 1; g.globalAlpha = .4; g.beginPath(); for (let i = -360; i < 360; i += 9) { g.moveTo(i, 0); g.lineTo(i + 360, 360); } g.stroke(); g.globalAlpha = 1;
  if (h.folk) drawFace(g, 180, 186, 168, h.folk, h.face || 1); else { g.save(); g.scale(3, 3); hoodPath(g); g.restore(); } g.globalCompositeOperation = 'color'; g.globalAlpha = .55; g.fillStyle = '#9a7440'; g.fillRect(0, 0, 360, 360); return c.toDataURL();
}

// ----- the treasure map: the real coast, hills, woods, rivers and roads, drawn by an unsteady hand -----
const mapPics = new Map();
function treasureMap(h) {
  const q = world.byId.get(h.at) || handSpots()[0], key = [hereId(), q.id, q.x, q.y, h.seed, h.names !== false, world.landStamp, world.doc.params.seed].join('|'); if (mapPics.has(key)) return mapPics.get(key);
  const W = 1080, H = 760, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), r = makeRng(h.seed + 3), T = world.T, ink = '#3b2716', near = nearestTown(world.doc, q.x, q.y, q.id), nd = near ? dist(near.x, near.y, q.x, q.y) : 60, wide = clamp(nd * 2.7, 46, 420), s = W / wide, high = H / s;
  const cx = clamp((q.x + (near ? near.x : q.x)) / 2 + (r() - .5) * wide * .16, wide / 2, WW - wide / 2), cy = clamp((q.y + (near ? near.y : q.y)) / 2 + (r() - .5) * high * .16, high / 2, WH - high / 2), X = x => (x - cx) * s + W / 2, Y = y => (y - cy) * s + H / 2, wx = x => (x - W / 2) / s + cx, wy = y => (y - H / 2) / s + cy;
  g.fillStyle = '#ead6a4'; g.fillRect(0, 0, W, H); for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * H, R = r.range(30, 170), a = g.createRadialGradient(x, y, 0, x, y, R); a.addColorStop(0, `rgba(${r.chance(.5) ? '150,104,50' : '255,240,200'},.13)`); a.addColorStop(1, 'rgba(150,104,50,0)'); g.fillStyle = a; g.fillRect(x - R, y - R, R * 2, R * 2); }
  g.strokeStyle = g.fillStyle = ink; g.lineCap = g.lineJoin = 'round';
  // the coast, traced through a grid, with short strokes of water beside it
  const S = 8, gw = W / S + 1, gh = Math.ceil(H / S) + 1, v = new Float32Array(gw * gh); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) v[j * gw + i] = shoreAt(T, wx(i * S), wy(j * S), .02);
  g.globalAlpha = .13; g.fillStyle = '#4d7f86'; for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (v[j * gw + i] < 0) g.fillRect(i * S - S / 2, j * S - S / 2, S, S); g.globalAlpha = 1; g.fillStyle = ink;
  g.lineWidth = 3.4; g.beginPath(); for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
    const a = v[j * gw + i], b = v[j * gw + i + 1], d = v[(j + 1) * gw + i + 1], e = v[(j + 1) * gw + i], p = [], at = (m, n) => m / (m - n); if (a < 0 !== b < 0) p.push([i + at(a, b), j]); if (b < 0 !== d < 0) p.push([i + 1, j + at(b, d)]); if (d < 0 !== e < 0) p.push([i + 1 - at(d, e), j + 1]); if (e < 0 !== a < 0) p.push([i, j + 1 - at(e, a)]); for (let k = 0; k + 1 < p.length; k += 2) { g.moveTo(p[k][0] * S, p[k][1] * S); g.lineTo(p[k + 1][0] * S, p[k + 1][1] * S); }
  } g.stroke();
  const wet = (x, y) => v[clamp(Math.round(y / S), 0, gh - 1) * gw + clamp(Math.round(x / S), 0, gw - 1)] < 0; g.lineWidth = 1.6; g.globalAlpha = .55; g.beginPath(); for (let y = 14; y < H; y += 17) for (let x = 10 + (y % 34) / 2; x < W; x += 30) { const X0 = x + r() * 12; if (wet(X0, y) && wet(X0 + 16, y) && (!wet(X0 + 44, y) || !wet(X0 - 30, y) || !wet(X0, y + 34) || !wet(X0, y - 34) || r() < .07)) { g.moveTo(X0, y); g.quadraticCurveTo(X0 + 5, y - 4, X0 + 9, y); g.quadraticCurveTo(X0 + 13, y + 4, X0 + 17, y); } } g.stroke(); g.globalAlpha = 1;
  // rivers, found by looking for them
  if (T.riverGap && wide < 330) { g.globalAlpha = .7; for (let y = 4; y < H; y += 5) for (let x = 4; x < W; x += 5) if (!wet(x, y) && T.riverGap(wx(x), wy(y)) < 2.4 / s) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); } g.globalAlpha = 1; }
  const shake = (l, n = 3) => { g.beginPath(); l.forEach((p, i) => { const x = p[0] + (r() - .5) * n, y = p[1] + (r() - .5) * n; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  g.lineWidth = 2; g.setLineDash([9, 7]); for (const R of world.roads) { if (R.k === 'sea') continue; let l = []; for (let k = 0; k < R.x.length; k++) { const x = X(R.x[k]), y = Y(R.y[k]); if (x > -60 && y > -60 && x < W + 60 && y < H + 60) l.push([x, y]); else { if (l.length > 1) shake(l, 2); l = []; } } if (l.length > 1) shake(l, 2); } g.setLineDash([]);
  // keep clear of whatever has a name or the X on it
  const tx = X(q.x), ty = Y(q.y), towns = world.towns.filter(p => p !== q && !p.secret && X(p.x) > 40 && X(p.x) < W - 40 && Y(p.y) > 40 && Y(p.y) < H - 60).sort((a, b) => TOWN_KINDS[a.kind].rank - TOWN_KINDS[b.kind].rank).slice(0, 7), busy_ = [[tx, ty, 46], ...towns.map(p => [X(p.x), Y(p.y) + 8, 52]), [W - 105, 100, 84], [150, H - 50, 0]], free = (x, y, k) => !busy_.some(b => dist(b[0], b[1], x, y) < b[2] + k);
  for (let y = 34; y < H; y += 33) for (let x = 24; x < W; x += 36) {
    const px = x + (r() - .5) * 22, py = y + (r() - .5) * 16, roll = r(); if (wet(px, py) || wet(px, py - 16) || !free(px, py, 4)) continue; const i = cellAt(wx(px), wy(py)), rel = T.relief[i], b = T.biome[i]; g.lineWidth = 2.2;
    if (rel === 2 && roll < .8) { const k = r.range(15, 25); g.fillStyle = '#ead6a4'; g.beginPath(); g.moveTo(px - k * .8, py); g.lineTo(px - k * .1, py - k * 1.25); g.lineTo(px + k * .85, py); g.fill(); g.stroke(); g.fillStyle = ink; g.lineWidth = 1.3; for (let m = 0; m < 4; m++) { g.beginPath(); g.moveTo(px + k * (.05 + m * .16), py - k * (1 - m * .24)); g.lineTo(px + k * (.12 + m * .1), py - k * .06); g.stroke(); } }
    else if (rel === 1 && roll < .4) { g.beginPath(); g.moveTo(px - 13, py); g.quadraticCurveTo(px, py - 15, px + 13, py); g.stroke(); }
    else if ([B.FOREST, B.JUNGLE, B.SWAMP].includes(b) && roll < .62) { g.beginPath(); g.arc(px, py - 12, 7, 0, 7); g.moveTo(px, py - 5); g.lineTo(px, py + 2); g.stroke(); }
    else if (b === B.TAIGA && roll < .62) { g.beginPath(); g.moveTo(px - 7, py - 3); g.lineTo(px, py - 20); g.lineTo(px + 7, py - 3); g.closePath(); g.moveTo(px, py - 3); g.lineTo(px, py + 2); g.stroke(); }
    else if (b === B.DESERT && roll < .3) { g.lineWidth = 1.5; g.beginPath(); g.moveTo(px - 11, py); g.quadraticCurveTo(px - 3, py - 7, px + 11, py); g.stroke(); }
  }
  const font = (n, w = 600) => `${w} ${n}px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive`, label = (t, x, y, n) => { g.font = font(n); g.textAlign = 'center'; const m = g.measureText(t).width / 2; x = clamp(x, m + 22, W - m - 22); g.lineWidth = 7; g.strokeStyle = '#ead6a4'; g.strokeText(t, x, y); g.fillStyle = ink; g.fillText(t, x, y); g.strokeStyle = ink; };
  for (const p of towns) { const x = X(p.x), y = Y(p.y), n = p.kind === 'capital' || p.kind === 'city' ? 3 : 2; g.lineWidth = 2.2; for (let k = 0; k < n; k++) { const a = x + (k - (n - 1) / 2) * 15, t = k === 1 && n > 2 ? 7 : 0; g.fillStyle = '#ead6a4'; g.beginPath(); g.rect(a - 6.5, y - 9 - t, 13, 11 + t); g.moveTo(a - 9, y - 9 - t); g.lineTo(a, y - 19 - t); g.lineTo(a + 9, y - 9 - t); g.closePath(); g.fill(); g.stroke(); } if (h.names !== false) label(p.name, x, y + 27, 21); }
  // the way there, and the spot
  const red = '#a3211b'; if (near) { const x = X(near.x), y = Y(near.y), bend = (r() - .5) * .35, mx = (x + tx) / 2 - (ty - y) * bend, my = (y + ty) / 2 + (tx - x) * bend, L_ = dist(x, y, tx, ty), a0 = Math.min(.4, 44 / L_), a1 = 1 - Math.min(.4, 36 / L_); g.strokeStyle = red; g.lineWidth = 5; g.setLineDash([.1, 15]); g.beginPath(); for (let k = 0; k <= 40; k++) { const t = lerp(a0, a1, k / 40), u = 1 - t; g.lineTo(u * u * x + 2 * u * t * mx + t * t * tx, u * u * y + 2 * u * t * my + t * t * ty); } g.stroke(); g.setLineDash([]); }
  g.strokeStyle = red; g.lineWidth = 9; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(tx - 19, ty - 18 * k); g.quadraticCurveTo(tx + 3, ty + 2, tx + 20, ty + 19 * k); g.stroke(); } g.strokeStyle = ink;
  // a compass
  g.save(); g.translate(W - 105, 100); g.rotate((r() - .5) * .16); g.lineWidth = 2; g.fillStyle = ink; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.stroke(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(Math.sin(a) * 52, -Math.cos(a) * 52); g.lineTo(Math.sin(a + m * .785) * 13, -Math.cos(a + m * .785) * 13); g.lineTo(0, 0); g.closePath(); if (m > 0) g.fill(); g.stroke(); } } g.font = font(24, 700); g.textAlign = 'center'; g.fillText('N', 0, -58); g.restore();
  // folds, and darker toward the edges
  for (const [a, b, d, e] of [[W / 3, 0, W / 3, H], [W * 2 / 3, 0, W * 2 / 3, H], [0, H / 2, W, H / 2]]) { const k = a === d ? g.createLinearGradient(a - 9, 0, a + 9, 0) : g.createLinearGradient(0, b - 9, 0, b + 9); k.addColorStop(0, 'rgba(90,60,30,0)'); k.addColorStop(.48, 'rgba(90,60,30,.2)'); k.addColorStop(.54, 'rgba(255,246,220,.35)'); k.addColorStop(1, 'rgba(90,60,30,0)'); g.fillStyle = k; a === d ? g.fillRect(a - 9, 0, 18, H) : g.fillRect(0, b - 9, W, 18); }
  const e = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .62); e.addColorStop(0, 'rgba(92,56,22,0)'); e.addColorStop(1, 'rgba(92,56,22,.5)'); g.fillStyle = e; g.fillRect(0, 0, W, H);
  const url = c.toDataURL('image/jpeg', .9); if (mapPics.size > 12) mapPics.clear(); mapPics.set(key, url); return url;
}

// ----- on the players' screen -----
function handShow(h) {
  if (!pres || pres.closed) openPresenter(); if (!pres || pres.closed) return false; handNow = h; const d = pres.document; let e = d.querySelector('.handshow'); if (!e) { e = d.createElement('div'); e.className = 'handshow'; d.body.append(e); }
  e.innerHTML = handHtml(h); if (h.kind !== 'page') { tell('got', `were handed ${handName(h, true)}`, { key: 'hand|' + h.id }); stash(); } handChip(); return true;
}
function handHide() { handNow = null; if (pres && !pres.closed) { const e = pres.document.querySelector('.handshow'); if (e) e.remove(); } handChip(); }
// a reminder here for as long as the players are looking at something
function handChip() {
  if (handNow && (!pres || pres.closed)) handNow = null; let e = $('#handchip'); if (!handNow) { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.id = 'handchip'; document.body.append(e); }
  e.innerHTML = `<span>Players are looking at: <b>${esc(handNow.kind === 'page' ? handNow.title : handName(handNow))}</b></span><button class="btn small">Take it down</button>`; $('button', e).onclick = handHide;
}
function handName(h, plain) { const q = world.byId.get(h.at), p = q ? q.name : 'somewhere'; return h.kind === 'letter' ? `${plain ? 'a letter' : 'Letter'}: ${(HAND_LETTERS[h.type] || ['a letter'])[0].toLowerCase()}`.replace(/^a letter: /, '') : h.kind === 'poster' ? `${plain ? 'a wanted poster for ' : 'Wanted: '}${h.title}` : `${+h.piece ? plain ? 'half of a treasure map' : 'Half a treasure map' : plain ? 'a treasure map' : 'Treasure map'}${plain ? '' : ` to ${p.replace(/^The /, 'the ')}`}`; }

// ----- the window where they are made -----
function handDialog(start) {
  const d = $('#dlg'), saved = () => root.handouts || [], quick = { light: true, soft: true }, here = dun && !$('#dun').hidden ? (dun.poi.inside ? dun.poi.of.id : dun.poi.id) : map.sel || (partyHere() && (spotOf(root.trek.x, root.trek.y) || {}).id), first = () => { const at = start && start.at || world.byId.get(here) && here || (handSpots().find(q => PLACE_KINDS[q.kind] && !q.secret) || handSpots()[0]).id; return at; };
  let h = handFill({ kind: start && start.kind || 'letter', type: 'plea', at: first(), seed: (Math.random() * 1e9) | 0, piece: 0, names: true }), tim = 0; const th = world.doc.params.theme;
  const spots = handSpots().slice().sort((a, b) => a.name.localeCompare(b.name)), group = (t, l) => l.length ? `<optgroup label="${t}">${l.map(q => `<option value="${q.id}" ${q.id === h.at ? 'selected' : ''}>${esc(q.name)}${isTown(q.kind) ? '' : `, ${esc(kindLabel(th, q.kind).toLowerCase())}`}${q.secret ? ' (hidden)' : ''}</option>`).join('')}</optgroup>` : '', opts = (l, v) => l.map(([k, n]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${n}</option>`).join('');
  const look = () => { const b = $('.handlook', d); if (b) b.innerHTML = handHtml(h); }, keep = () => { if (h.id && saved().some(q => q.id === h.id && JSON.stringify(q) === JSON.stringify(h))) return; change(() => { if (!h.id) h.id = 'h' + root.nextId++; const l = saved().slice(), i = l.findIndex(q => q.id === h.id); i < 0 ? l.push({ ...h }) : l[i] = { ...h }; root.handouts = l.slice(-60); }, quick); };
  const draw = () => {
    const F = h.kind, l = saved(); d.innerHTML = `<form method="dialog" class="handform"><h2>Handouts</h2><div class="handcols"><div class="handfields">
    ${l.length ? `<label>Open a saved one<select name="saved"><option value="">${h.id ? 'Start a new one' : 'A new handout'}</option>${l.map(q => `<option value="${q.id}" ${q.id === h.id ? 'selected' : ''}>${esc(handName(q))}</option>`).join('')}</select></label>` : ''}
    <div class="seg" role="group" aria-label="Kind of handout">${Object.entries(HAND_KINDS).map(([k, n]) => `<button type="button" class="btn small" data-hk="${k}" aria-pressed="${k === F}">${n}</button>`).join('')}</div>
    <label>${F === 'map' ? 'X marks' : 'About'}<select name="at">${group('Towns', spots.filter(q => isTown(q.kind)))}${group('Places', spots.filter(q => !isTown(q.kind)))}</select></label>
    ${F === 'letter' ? `<label>Kind of letter<select name="type">${opts(Object.entries(HAND_LETTERS).map(([k, v]) => [k, v[0]]), h.type)}</select></label>` : ''}${F === 'poster' ? `<label>Who is wanted?<select name="type">${opts([['outlaw', 'An outlaw'], ['boss', 'Whoever leads at this place']], h.type)}</select></label><label>Name<input name="title" value="${esc(h.title)}" maxlength="60"></label><label>Terms<input name="terms" value="${esc(h.terms)}" maxlength="60"></label>` : ''}
    <label>${F === 'map' ? 'Words on the map' : F === 'poster' ? 'Wanted for' : 'The letter'}<textarea name="body" rows="${F === 'letter' ? 9 : 3}">${esc(h.body)}</textarea></label>
    ${F === 'poster' ? `<label>Reward<input name="pay" value="${esc(h.pay)}" maxlength="60"></label>` : ''}${F === 'map' ? `<label>How much of it?<select name="piece">${opts([[0, 'The whole map'], [1, 'Torn: the left half'], [2, 'Torn: the right half']], h.piece)}</select></label><label class="check"><input type="checkbox" name="names" ${h.names !== false ? 'checked' : ''}> Write the names of towns</label>` : `<label>Signed<input name="sign" value="${esc(h.sign)}" maxlength="120"></label>`}
    <button type="button" class="btn" data-hroll>${svg('dice', 18)}Suggest another</button></div><div class="handlook" aria-label="Preview"></div></div>
    <div class="end">${h.id ? '<button type="button" class="btn" data-hdel>Delete</button>' : ''}<button type="button" class="btn" data-hkeep>${h.id ? 'Save changes' : 'Keep for later'}</button>${feat('present') ? '<button type="button" class="btn solid" data-hshow>Show on players\' screen</button>' : ''}<button class="btn">Done</button></div></form>`;
    look(); const f = $('form', d), again = () => { h = handFill(h); draw(); };
    f.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); }; f.oninput = e => { const n = e.target.name; if (['title', 'terms', 'body', 'pay', 'sign'].includes(n)) { h[n] = e.target.value; clearTimeout(tim); tim = setTimeout(look, 120); } };
    f.onchange = e => { const t = e.target; if (t.name === 'saved') { const q = saved().find(o => o.id === t.value); h = q ? { ...q } : handFill({ ...h, id: undefined, seed: (Math.random() * 1e9) | 0 }); draw(); } if (t.name === 'at' || t.name === 'type') { h[t.name] = t.value; again(); $(`[name=${t.name}]`, d).focus(); } if (t.name === 'piece') { h.piece = +t.value; look(); } if (t.name === 'names') { h.names = t.checked; look(); } };
    f.onclick = e => { const b = e.target.closest('button'); if (!b) return; const D = b.dataset; if (D.hk) { h = handFill({ kind: D.hk, type: D.hk === 'letter' ? 'plea' : 'outlaw', at: h.at, seed: (Math.random() * 1e9) | 0, piece: 0, names: true }); draw(); } if ('hroll' in D) { h.seed = (Math.random() * 1e9) | 0; if (h.kind === 'letter') { const l = Object.keys(HAND_LETTERS); h.type = l[(l.indexOf(h.type) + 1) % l.length]; } again(); }
      if ('hkeep' in D) { keep(); draw(); } if ('hshow' in D) { keep(); if (handShow({ ...h })) d.close(); } if ('hdel' in D) { change(() => { root.handouts = saved().filter(q => q.id !== h.id); }, quick); if (handNow && handNow.id === h.id) handHide(); h = handFill({ ...h, id: undefined, seed: (Math.random() * 1e9) | 0 }); draw(); } };
  };
  draw(); d.showModal();
}
