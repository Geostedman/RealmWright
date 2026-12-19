// ---------- right-click tools: travel, notes, residents, additions to encounter rooms ----------

// ----- how far is it? -----
// Miles in a day of travel. Roads follow the lines on the map; the rest is cross country.
const PACE = { road: 24, wild: 16, sea: 48 };
const routeNets = new WeakMap();
function routeNet(world) {
  let N = routeNets.get(world.roads); if (N) return N;
  const ids = new Map(), at = [], adj = [], node = p => { const k = Math.round(p[0] * 20) + ',' + Math.round(p[1] * 20); let i = ids.get(k); if (i == null) { ids.set(k, i = at.length); at.push([p[0], p[1]]); adj.push([]); } return i; };
  world.doc.roads.forEach((rd, n) => {
    const R = world.roads[n], sub = rd.k === 'sea' ? 4 : 5;
    for (let k = 1; k < rd.pts.length; k++) { const a = node(rd.pts[k - 1]), b = node(rd.pts[k]), i = (k - 1) * sub, j = k * sub, e = { R, i, j, mi: R.d[j] - R.d[i], k: rd.k === 'sea' ? 'sea' : 'road' }; adj[a].push({ to: b, e }); adj[b].push({ to: a, e }); }
  });
  routeNets.set(world.roads, N = { at, adj }); return N;
}
function crossesWater(T, a, b) { const n = clamp(Math.ceil(dist(a[0], a[1], b[0], b[1]) / 1.5), 2, 400); for (let k = 1; k < n; k++) if (shoreAt(T, lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), .05) < 0) return true; return false; }
// days on foot straight across the land: hills are slow and mountains slower
function wildDays(T, a, b) { const d = dist(a[0], a[1], b[0], b[1]), n = clamp(Math.ceil(d / 4), 1, 200); let k = 0; for (let i = 0; i < n; i++) k += [1, 1.4, 2.5][T.relief[cellAt(lerp(a[0], b[0], (i + .5) / n), lerp(a[1], b[1], (i + .5) / n))]] || 1; return d / PACE.wild * k / n; }
function findRoute(world, a, b) {
  const T = world.T, straight = dist(a[0], a[1], b[0], b[1]), out = { straight, road: 0, wild: 0, sea: 0, lines: [], days: Infinity }, { at, adj } = routeNet(world), n = at.length;
  if (!crossesWater(T, a, b)) Object.assign(out, { wild: straight, days: wildDays(T, a, b), lines: [[a, b]] });
  if (!n || straight < 1.5) return out;
  // step on to the road at one of the closest points, and off again at the other end
  const near = p => { const l = at.map((q, i) => [dist(p[0], p[1], q[0], q[1]), i]).sort((x, y) => x[0] - y[0]).slice(0, 10); return l.filter(q => q[0] < 120 && (q[0] < 1 || !crossesWater(T, p, at[q[1]]))); };
  const cost = new Float64Array(n).fill(Infinity), from = new Array(n), off = new Map(near(b).map(q => [q[1], q[0]])), heap = new Heap(Math.max(4096, n * 12)), done = new Uint8Array(n);
  for (const [d, i] of near(a)) { cost[i] = wildDays(T, a, at[i]); from[i] = { hop: d }; heap.push(cost[i], i); }
  let end = -1, best = out.days;
  while (heap.n) {
    const i = heap.pop(); if (done[i]) continue; done[i] = 1; if (cost[i] >= best) break;
    if (off.has(i)) { const c = cost[i] + wildDays(T, at[i], b); if (c < best) { best = c; end = i; } }
    for (const { to, e } of adj[i]) { const c = cost[i] + e.mi / PACE[e.k]; if (c < cost[to]) { cost[to] = c; from[to] = { prev: i, e }; heap.push(c, to); } }
  }
  if (end < 0) return out;
  const r = { straight, road: 0, wild: off.get(end), sea: 0, lines: [[at[end], b]], days: best };
  for (let i = end; ;) { const f = from[i]; if (!f.e) { r.wild += f.hop; r.lines.push([a, at[i]]); break; } r[f.e.k] += f.e.mi; const l = []; for (let k = f.e.i; k <= f.e.j; k++) l.push([f.e.R.x[k], f.e.R.y[k]]); r.lines.push(l); i = f.prev; }
  return r;
}
const milesText = m => m < .2 ? `${Math.max(10, Math.round(m * 528) * 10)} feet` : m < 10 ? `${+m.toFixed(1)} mile${m.toFixed(1) === '1.0' ? '' : 's'}` : `${Math.round(m)} miles`;
// a day of travel is eight hours
function timeText(days) { const h = days * 8, many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`; return h < 1 ? many(Math.max(1, Math.round(h * 60)), 'minute') : h < 7.75 ? many(Math.round(h * 2) / 2, 'hour') : many(days < 10 ? Math.round(days * 2) / 2 : Math.round(days), 'day'); }
function measureFrom(x, y, name) {
  const snap = (x, y) => { const h = map.hitAt(map.toScreen(x, y)), p = h && h.poi && !h.shop && !h.mark && !h.home && h.poi; return p ? [p.x, p.y, p.name] : [x, y, '']; }, a = name ? [x, y, name] : [x, y, ''];
  closeInfo(); pickSpot(`Measuring from ${a[2] || 'here'}: click where the journey ends`, (x1, y1) => {
    if (!okSpot(x1, y1)) return false; const b = snap(x1, y1), r = findRoute(world, a, b), ok = isFinite(r.days), bits = ['road', 'wild', 'sea'].filter(k => r[k] >= .1).map(k => `${milesText(r[k])} ${{ road: 'by road', wild: 'cross country', sea: 'by ship' }[k]}`);
    const sail = r.sea / PACE.sea, ride = (r.days - sail) / 1.5 + sail, go = ok ? `<b>On foot:</b> ${timeText(r.days)}. <b>Riding:</b> ${timeText(ride)}.<br>${r.road || r.sea ? `Route: ${bits.join(', ')}. ` : ''}${milesText(r.straight)} in a straight line.${crossesFront(r.lines) ? '<br><b>Warning:</b> this route crosses no man\'s land.' : ''}` : `${milesText(r.straight)} in a straight line. There is no way there by land or by a known ship route.`;
    // after the picking mode has ended, leave the route on the map until it is dismissed
    setTimeout(() => { map.trip = { a, b, lines: ok ? r.lines : [[a, b]] }; map.dirty = true; const h = $('#hint'); h.innerHTML = `<span class="trip"><b>${esc(a[2] || 'Start')} to ${esc(b[2] || 'end')}</b><br>${go}</span><button class="btn small">Done</button>`; h.hidden = false; $('button', h).onclick = endPick; });
  });
  map.trip = { a }; map.dirty = true;
}
function drawMeasure(v, g) {
  const M = v.trip; if (!M) return; const lines = M.lines || (v.mouse ? [[M.a, v.toWorld(v.mouse[0], v.mouse[1])]] : []);
  g.save(); g.lineCap = g.lineJoin = 'round';
  for (const [c, w, d] of [[INK.paper, 8, []], [INK.mark || INK.ink, 3.4, [9, 8]]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(d); for (const l of lines) { g.beginPath(); l.forEach((q, i) => { const p = v.toScreen(q[0], q[1]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); } }
  g.setLineDash([]); for (const q of [M.a, M.b]) if (q) { const p = v.toScreen(q[0], q[1]); g.beginPath(); g.arc(p[0], p[1], 6, 0, 7); g.fillStyle = INK.paper; g.fill(); g.lineWidth = 3; g.strokeStyle = INK.ink; g.stroke(); } g.restore();
}

// ----- the storyteller's own notes, pinned to the map -----
function editMemo(m, x, y) {
  dialog(`<h2>${m ? 'Edit note' : 'Add a note'}</h2><label>Note<textarea name="text" rows="4" maxlength="2000" required>${esc(m ? m.text : '')}</textarea></label><p class="note">Only you see this. Notes are left out of player copies.</p><div class="end">${m ? '<button class="btn" value="del" formnovalidate>Remove note</button>' : ''}<span class="gap"></span><button type="button" class="btn" data-cancel>Cancel</button><button class="btn solid" value="ok">${m ? 'Save' : 'Add note'}</button></div>`, (v, act) => {
    const text = v.text.trim(); if (act === 'del') return dropMemo(m); if (!text) return false;
    change(d => { d.memos = d.memos || []; if (m) d.memos.find(q => q.id === m.id).text = text; else d.memos.push({ id: 'n' + d.nextId++, x, y, text }); }, { light: true });
  });
}
function dropMemo(m) { change(d => { d.memos = d.memos.filter(q => q.id !== m.id); }, { light: true }); toast('Note removed. Undo brings it back.'); }
function drawMemos(v, g, hits) {
  for (const m of v.world.doc.memos || []) {
    const p = v.toScreen(m.x, m.y); if (p[0] < -150 || p[1] < -40 || p[0] > v.w + 150 || p[1] > v.h + 40) continue; const hot = v.hover === m.id, k = hot ? 24 : 20, x = p[0] - k / 2, y = p[1] - k, f = k * .34;
    g.save(); g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + k, y); g.lineTo(x + k, y + k - f); g.lineTo(x + k - f, y + k); g.lineTo(x, y + k); g.closePath(); g.strokeStyle = INK.paper; g.lineWidth = 5; g.stroke(); g.fillStyle = INK.shop || INK.paper; g.fill(); g.strokeStyle = INK.ink; g.lineWidth = 2; g.stroke();
    g.lineWidth = 1.5; g.beginPath(); for (const q of [.3, .52, .74]) { g.moveTo(x + k * .2, y + k * q); g.lineTo(x + k * (q > .7 ? .5 : .8), y + k * q); } g.moveTo(x + k, y + k - f); g.lineTo(x + k - f, y + k - f); g.lineTo(x + k - f, y + k); g.stroke(); g.restore();
    hits.push({ b: [x - 3, y - 3, x + k + 3, y + k + 3], memo: m }); if (hot || v.s > 6) { const t = m.text.split('\n')[0], s = t.length > 34 ? t.slice(0, 32).trim() + '…' : t; v.text(g, s, p[0], p[1] + 10, { size: 13, weight: 600, style: 'italic' }); }
  }
}

// ----- houses with a name, or with somebody in them -----
const JOBS = L('a midwife|a retired soldier|a laundress|a cartwright|a widowed clerk|a street musician|a rat catcher|a seamstress|a night watchman|a schoolteacher|a gravedigger|a pastry cook|a candle maker|an out-of-work actor|a ferry hand|a tax collector|a herb gatherer|a letter writer|a roofer|a gambler between wins');
const homeTitle = h => h.name || (h.who ? `${h.who.name.split(' ').pop()} house` : 'House');
function makeResident(poi) { const r = makeRng((Math.random() * 1e9) | 0), p = person(world.doc.params.theme, r, poi); return { name: p.name, folk: p.folk, job: r.pick(JOBS), trait: r.pick(COMMON_TRAITS), secret: r.pick(COMMON_SECRETS) }; }
function putHome(poi, h, spot, more) {
  let id = h && h.id; change(() => { poi.homes = poi.homes || []; if (h) Object.assign(poi.homes.find(q => q.id === id), more); else poi.homes.push({ id: id = 'h' + world.doc.nextId++, spot: [spot[0], spot[1]], ...more }); }); openTown(poi, null, true, id);
}
function nameHome(poi, h, spot) {
  const spare = h && h.who;
  dialog(`<h2>Name this building</h2><label>Name on the map<input name="name" value="${esc(h ? h.name || '' : '')}" maxlength="80" placeholder="The old mill" ${spare ? '' : 'required'}></label>${spare ? '<p class="note">Leave it empty to use the resident\'s family name.</p>' : ''}${dlgEnd('Save')}`, v => { const name = v.name.trim(); if (!name && !spare) return false; putHome(poi, h, spot, { name }); });
}
function moveIn(poi, h, spot) { const who = makeResident(poi), w = !h && !poi.ruined && siteOf(world, poi, houseRef({ m: spot })).about.who; if (w) Object.assign(who, { name: w.name, folk: w.folk, trait: w.does, job: w.work }); putHome(poi, h, spot, { who }); toast(`${who.name} lives here`); }
function dropHome(poi, h) { change(() => { poi.homes = poi.homes.filter(q => q.id !== h.id); }); openTown(poi, null, true); }
function homesHtml(homes, openId) {
  return homes.length ? `<h3>Homes and other buildings</h3><div class="shops">${homes.map(h => `<details data-mark="${h.id}" ${h.id === openId ? 'open' : ''}><summary><b>${esc(homeTitle(h))}</b><span>${h.who ? 'Home' : 'Building'}</span></summary>${h.who ? `<p><b>${esc(h.who.name)}</b>, ${esc(h.who.folk)}, is ${esc(h.who.job)} who ${esc(h.who.trait)}.</p>${PLAYER || !h.who.secret ? '' : `<p class="secret"><b>Secret:</b> ${esc(h.who.secret)}</p>`}` : PLAYER ? '' : '<p>Nobody has been introduced here yet.</p>'}<div class="acts">${enterBtn(h.id)}<button class="btn small" data-hgo="${h.id}">Show on map</button>${PLAYER ? '' : `<button class="btn small" data-hname="${h.id}">Rename</button><button class="btn small" data-hwho="${h.id}">${h.who ? 'Someone else' : 'Who lives here?'}</button><button class="btn small" data-hdel="${h.id}">Remove</button>`}</div></details>`).join('')}</div>` : '';
}
function homeClicks(b, poi, homes) {
  const d = b.dataset, h = homes.find(q => q.id === (d.hgo || d.hname || d.hwho || d.hdel)); if (!h) return false;
  if (d.hgo) { map.selShop = poi.id + h.id; map.flyTo(poi.x + h.at[0], poi.y + h.at[1], 1500); } if (d.hname) nameHome(poi, h); if (d.hwho) moveIn(poi, h); if (d.hdel) dropHome(poi, h); return true;
}

// ----- adding to a room on an encounter map -----
// Saved on the place as extras: { level: [{ id, room, t: 'foe' | 'trap' | 'loot', x, y, ... }] }
const DAY_EASY = [0, 25, 50, 75, 125, 250, 300, 350, 450, 550, 600, 800, 1000, 1100, 1250, 1400, 1600, 2000, 2100, 2400, 2800], DAY_DEADLY = [0, 100, 200, 400, 500, 1100, 1400, 1700, 2100, 2400, 2800, 3600, 4500, 5100, 5700, 6400, 7200, 8800, 9500, 10900, 12700];
function threatOf(foes, party) {
  let xp = 0, n = 0; for (const f of foes) { xp += XP[foeRating(f, party)] * f.c; n += f.c; } const V = clamp(party.level, 1, 20), each = xp * (n < 2 ? 1 : n < 3 ? 1.5 : n < 7 ? 2 : n < 11 ? 2.5 : n < 15 ? 3 : 4) / party.size;
  return each >= DAY_DEADLY[V] ? 'Deadly' : each >= DAY_EASY[V] * 3 ? 'Hard' : each >= DAY_EASY[V] * 1.7 ? 'Fair' : 'Easy';
}
function addExtras(D, doc, poi) {
  const list = (poi.extras || {})[D.level], party = doc.party || { level: 3, size: 4 }; if (!list) return;
  for (const q of list) {
    const o = D.rooms[q.room]; if (!o) continue; const c = G(D, q.x, q.y) ? [q.x, q.y] : o.cells[0] || [Math.floor(o.cx), Math.floor(o.cy)];
    if (q.t === 'foe') { o.foes.push({ n: q.n, t: q.tier, c: q.c, lead: q.lead ? 'boss' : 0, id: q.id }); (o.marks = o.marks || []).push(c); o.threat = threatOf(o.foes, party); }
    if (q.t === 'trap') { (o.moreTraps = o.moreTraps || []).push({ ...trapFor(q.name, 10 + hashStr(q.id) % 4 + Math.floor(party.level / 4), party.level), id: q.id }); D.items.push({ t: 'trap', gm: 1, x: c[0], y: c[1], rot: 0, v: 0 }); }
    if (q.t === 'loot') { (o.moreLoot = o.moreLoot || []).push({ text: q.text, id: q.id }); D.items.push({ t: 'chest', x: c[0], y: c[1], rot: 0, v: 0 }); }
  }
}
function roomAt(D, x, y) { let i = D.rooms.findIndex(o => o.cells.some(c => c[0] === x && c[1] === y)), bd = 1e9; if (i < 0 && G(D, x, y)) D.rooms.forEach((o, k) => { const d = dist(x + .5, y + .5, o.cx, o.cy); if (d < bd) { bd = d; i = k; } }); return i; }
// change the encounter without losing the spot being looked at
function changeRoom(fn) {
  const k = dun; let poi = k.poi; if (poi.inside) poi = editSite(poi, fn); else { change(() => fn(poi), { light: true }); if (!$('#info').hidden) openPlace(poi); }
  openDungeon(poi, k.level); Object.assign(dun, { x: k.x, y: k.y, s: k.s, hot: k.hot }); dunDraw(); const li = $(`#dun li[data-r="${k.hot}"]`); if (li) { li.classList.add('on'); li.scrollIntoView({ block: 'nearest' }); }
}
function addToRoom(q) { const l = dun.level; changeRoom(p => { p.extras = { ...(p.extras || {}) }; p.extras[l] = [...(p.extras[l] || []), { ...q, id: 'e' + world.doc.nextId++ }]; }); }
function dropExtra(id) { const l = dun.level; changeRoom(p => { p.extras = { ...p.extras, [l]: p.extras[l].filter(q => q.id !== id) }; }); toast('Removed. Undo brings it back.'); }
function roomMenu(x, y, sx, sy) {
  const D = dun.D, i = roomAt(D, x, y); if (i < 0) return; const o = D.rooms[i], field = D.layout === 'field', at = { room: i, x, y }; dun.hot = i; $$('#dun li[data-r]').forEach((l, k) => l.classList.toggle('on', k === i)); dunDraw();
  showMenu(sx, sy, 'Add to this room', `<b>${esc(o.name)}</b><button role="menuitem" data-a="foe">${svg('battlefield', 18)}Add monster</button><button role="menuitem" data-a="trap">${svg('close', 18)}Add trap</button><button role="menuitem" data-a="loot">${svg('crate', 18)}Add treasure</button>`, b => {
    const th = THEMES[world.doc.params.theme], party = world.doc.party || { level: 3, size: 4 }, pick = l => l[Math.floor(Math.random() * l.length)];
    if (b.dataset.a === 'foe') {
      const mon = th.mon.slice().sort((p, q) => p.t - q.t || p.n.localeCompare(q.n)), usual = clamp(Math.ceil(party.level / 4), 1, 5), def = pick(mon.filter(m => m.t === usual));
      dialog(`<h2>Add monster</h2><label>Monster<select name="n">${mon.map(m => `<option value="${esc(m.n)}" ${m === def ? 'selected' : ''}>${esc(cap1(m.n))} (challenge ${crText(foeRating({ t: m.t }, party))})</option>`).join('')}</select></label><label>How many<input type="number" name="c" min="1" max="20" value="1" required></label><label class="check"><input type="checkbox" name="lead"> This is the boss: match its strength to the party's level</label>${dlgEnd('Add to room')}`, v => { const m = mon.find(q => q.n === v.n); addToRoom({ ...at, t: 'foe', n: m.n, tier: m.t, c: clamp(parseInt(v.c) || 1, 1, 20), lead: v.lead ? 1 : 0 }); });
    }
    if (b.dataset.a === 'trap') { const l = field ? [...FIELD_TRAPS, ...TRAPS] : [...TRAPS, ...FIELD_TRAPS], def = pick(field ? FIELD_TRAPS : TRAPS); dialog(`<h2>Add trap</h2><label>Trap<select name="n">${l.map(t => `<option ${t === def ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>${dlgEnd('Add to room')}`, v => addToRoom({ ...at, t: 'trap', name: v.n })); }
    if (b.dataset.a === 'loot') {
      const roll = () => { const g = Math.round((8 + Math.random() * 22) * (1 + party.level * 1.4)); return cap1(pick(TREASURE).replace('{g}', g).replace('{c}', th.coin)); };
      const d = dialog(`<h2>Add treasure</h2><label>Treasure<span class="row"><input name="text" value="${esc(roll())}" required maxlength="160"><button type="button" class="btn icon" data-roll aria-label="Suggest something else" title="Suggest something else">${svg('dice')}</button></span></label>${dlgEnd('Add to room')}`, v => { if (!v.text.trim()) return false; addToRoom({ ...at, t: 'loot', text: v.text.trim().replace(/\.$/, '') }); });
      $('[data-roll]', d).onclick = () => { $('[name=text]', d).value = roll(); };
    }
  });
}

// ----- the menus on a right click (or a long press) -----
function showMenu(sx, sy, label, html, pick) {
  const m = $('#menu'); m.setAttribute('aria-label', label); m.innerHTML = html; m.hidden = false; m.scrollTop = 0; m.style.left = Math.max(8, Math.min(sx, innerWidth - m.offsetWidth - 8)) + 'px'; m.style.top = Math.max(8, Math.min(sy, innerHeight - m.offsetHeight - 8)) + 'px'; $('button', m).focus({ preventScroll: true });
  m.onclick = e => { const b = e.target.closest('button'); if (!b) return; m.hidden = true; pick(b); };
  m.onkeydown = e => { const bs = $$('button', m), i = bs.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); bs[(i + d + bs.length) % bs.length].focus(); } if (e.key === 'Escape') { e.stopPropagation(); m.hidden = true; if ($('#dun').hidden) map.c.focus({ preventScroll: true }); } };
}
function mapMenu(x, y, sx, sy) {
  if (map.mode || !okSpot(x, y)) return; const th = world.doc.params.theme, item = (k, icon, text) => `<button role="menuitem" data-a="${k}">${svg(icon, 18)}${text}</button>`;
  const r = map.c.getBoundingClientRect(), top = map.hitAt([sx - r.left, sy - r.top]), under = (top && !top.label ? top : map.houseAt([x, y])) || {}, p = under.poi;
  const spot = item('note', 'memo', 'Add note here') + item('measure', 'measure', 'Measure distance from here') + item('gate', 'portal', 'Open a doorway to another realm') + otherDocs().map(d => `<button role="menuitem" data-realm="${d.realm || ''}">${svg('portal', 18)}See this spot in ${esc(d.title)}</button>`).join('');
  // show a menu; `acts` holds what each choice does, and notes and measuring work everywhere
  const menu = (label, title, html, acts) => showMenu(sx, sy, label, `<b>${esc(title)}</b>${html}`, b => { const a = b.dataset.a; if (b.dataset.realm != null) goRealm(b.dataset.realm, p && p.id); else if (acts[a]) acts[a](); else if (a === 'gate') addGate(x, y); else if (a === 'note') editMemo(null, x, y); else if (a === 'measure') measureFrom(x, y); else if (acts.other) acts.other(b); });
  const held = top && top.label && top.label.kind === 'nation' ? world.doc.nations.findIndex((n, k) => factionLabel(world.doc, k) === top.label) : world.realm[landCell(x, y)];
  if (under.memo) return menu('Note', 'Your note', item('edit', 'edit', 'Read or edit note') + item('del', 'trash', 'Remove note') + item('measure', 'measure', 'Measure distance from here'), { edit: () => editMemo(under.memo), del: () => dropMemo(under.memo) });
  if (under.shop) return menu('Shop', under.shop.name, `${item('open', 'shop', 'Show details')}${item('in', 'dungeon', 'Look inside')}${item('edit', 'edit', 'Edit shop')}<hr>${spot}`, { in: () => enterSite(p, under.shop.id), open: () => openTown(p, under.shop.id, true), edit: () => editShop(p, under.shop) });
  if (under.mark) return menu('Building', under.mark.name, `${item('open', 'city', 'Show details')}${item('in', 'dungeon', 'Look inside')}${item('name', 'edit', 'Rename')}<hr>${spot}`, { in: () => enterSite(p, under.mark.id), open: () => openTown(p, null, true, under.mark.id), name: () => renameMark(p, under.mark) });
  if (under.home) { const h = under.home; return menu('Building', homeTitle(h), `${item('open', 'village', 'Show details')}${item('in', 'dungeon', 'Look inside')}${item('name', 'edit', h.name ? 'Rename' : 'Name this building')}${item('who', 'person', h.who ? 'Someone else lives here' : 'Who lives here?')}${item('del', 'trash', 'Make it an ordinary house')}<hr>${spot}`, { in: () => enterSite(p, h.id), open: () => openTown(p, null, true, h.id), name: () => nameHome(p, h), who: () => moveIn(p, h), del: () => dropHome(p, h) }); }
  if (p) return menu('Place', p.name, `${item('open', 'search', 'Show details')}${PLACE_KINDS[p.kind] ? item('enter', 'dungeon', 'Open encounter map') : isTown(p.kind) ? item('visit', 'town', 'Zoom to streets') + item('convert', 'person', 'Change its people or faction') : ''}${item('secret', p.secret ? 'eye' : 'hide', p.secret ? 'Reveal to players' : 'Hide from players')}${item('edit', 'edit', 'Edit')}<hr>${spot}`, { open: () => openPoi(p, true), enter: () => { openPlace(p); openDungeon(p); }, visit: () => { openTown(p, null, true); visit(p); }, secret: () => toggleSecret(p), edit: () => editPlace(p), convert: () => convertTown(p), measure: () => measureFrom(p.x, p.y, p.name) });
  const hit = map.buildingAt([x, y]), town = hit && !hit.poi.ruined ? hit.poi : null;
  if (town) return menu('Building', 'This building', `${item('in', 'dungeon', 'Look inside')}${item('who', 'person', 'Who lives here?')}${item('name', 'edit', 'Name this building')}${spot}<hr><b>Create shop</b><button role="menuitem" data-t="">${svg('dice', 18)}Surprise me</button>${THEMES[th].allShops.map(s => s.type).sort((a, b) => a.localeCompare(b)).map(t => `<button role="menuitem" data-t="${esc(t)}">${svg('shop', 18)}${esc(t)}</button>`).join('')}`, { in: () => enterSite(town, houseRef(hit.b)), who: () => moveIn(town, null, hit.b.m), name: () => nameHome(town, null, hit.b.m), other: b => createShop(town, b.dataset.t, hit.b.m) });
  menu('Map', 'This spot', `${spot}<hr><b>Add encounter</b>${Object.keys(ROAD).map(k => `<button role="menuitem" data-k="${k}">${svg(k, 18)}${esc(kindLabel(th, k))}</button>`).join('')}<button role="menuitem" data-k="any">${svg('dice', 18)}Surprise me</button><hr><button role="menuitem" data-k="place">${svg('plus', 18)}Add another kind of place</button>${item('factions', 'war', 'Edit factions and borders')}`, { factions: () => openFactions(held), other: b => { const k = b.dataset.k, ks = Object.keys(ROAD); k === 'place' ? placeAtSpot(x, y) : addEncounter(k === 'any' ? ks[Math.floor(Math.random() * ks.length)] : k, x, y); } });
}
// ----- inside buildings. Changes are kept on the town, under the building they belong to -----
function editSite(site, fn) { const town = world.byId.get(site.of.id); change(() => { const all = { ...(town.insides || {}) }, mine = { ...(all[site.key] || {}) }; fn(mine); all[site.key] = mine; town.insides = all; }, { light: true }); return siteOf(world, town, site.ref); }
const canEnter = () => !(PLAYER && world.doc.noDungeons);
function enterSite(poi, ref) { const s = siteOf(world, poi, ref); if (s) openDungeon(s); }
const enterBtn = ref => canEnter() ? `<button class="btn small solid" data-in="${ref}">${svg('dungeon', 15)}Look inside</button>` : '';
function newInside(site, done, add) {
  const was = site.plan || {}, opt = (v, label, sel) => `<option value="${v}" ${String(v) === String(sel == null ? '' : sel) ? 'selected' : ''}>${esc(label)}</option>`;
  const ruin = site.of.ruined, sel = add ? 'any' : !ruin && was.trouble === 'none' ? '' : was.trouble;
  dialog(`<h2>${add ? 'Add trouble' : 'New layout'}</h2><label>What is going on?<select name="trouble">${add ? '' : ruin ? opt('', 'Surprise me', sel) + opt('none', 'Nobody is here, all is quiet', sel) : opt('', 'An ordinary day, no fighting', sel)}<optgroup label="Trouble, with a fight">${ruin ? '' : opt('any', 'Surprise me', sel)}${troublesFor(site).map((t, i) => opt(i, t[0], sel)).join('')}</optgroup></select></label>
  <label>Floors<select name="floors">${opt('', 'Any', was.floors)}${opt(1, 'Ground floor only', was.floors)}${opt(2, 'Up to two', was.floors)}${opt(3, 'As many as it can have', was.floors)}</select></label><label>Size<select name="size">${opt('', 'Usual for this town', was.size)}${opt('small', 'Small', was.size)}${opt('large', 'Large', was.size)}</select></label>
  <label class="check"><input type="checkbox" name="same" ${add ? 'checked' : ''}> Keep the rooms as they are, where possible</label><p class="note">${add ? 'If you keep the rooms, anything you added to the map stays too.' : 'This replaces anything you added to the map. Undo brings it back.'}</p>${dlgEnd(add ? 'Add trouble' : 'Draw new layout')}`, v => {
    const plan = {}; if (v.trouble) plan.trouble = v.trouble; if (v.floors) plan.floors = +v.floors; const t = v.trouble && troublesFor(site)[v.trouble]; if (t && FLOOR_OF[t[2]]) { plan.need = t[2]; if (plan.floors === 1) plan.floors = 2; } if (v.size) plan.size = v.size; done(editSite(site, m => { if (!v.same) m.reroll = (m.reroll || 0) + 1; m.plan = plan; if (!add || !v.same) delete m.extras; }));
  });
}

function renameMark(poi, k) {
  dialog(`<h2>Rename</h2><label>Name of the ${esc(k.label.toLowerCase())}<input name="name" value="${esc(k.name)}" maxlength="80"></label><p class="note">Leave it empty to go back to the made-up name.</p>${dlgEnd('Save')}`, v => { change(() => { const n = { ...(poi.markNames || {}) }; if (v.name.trim()) n[k.kind] = v.name.trim(); else delete n[k.kind]; poi.markNames = n; }); openTown(poi, null, true, k.id); });
}
function toggleSecret(poi) { change(() => { poi.secret = !poi.secret; const t = gateTwin(poi); if (t) t.secret = poi.secret; }); openPoi(poi, true); toast(poi.secret ? 'Hidden: player copies will leave it out' : 'Revealed to players'); }
