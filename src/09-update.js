// ---------- older worlds: see what has changed since they were made, take it on, and go back if it does not suit ----------
// `era` says by which rules a world is drawn. A world without one stays exactly as it was, until its storyteller takes the update.
// 5: shops are built for what they sell (08-trades.js), and chimneys smoke (09-plume.js). 4: stairs lead up city and castle walls, which can be walked on (08-walls.js). 3: every town has a landmark, a trade and colors of its own (06-own.js)
// 2: towns stand on hills that follow the land, the ground rises behind the coast, and roads mind the hills of open country
const ERA = 5, eraOf = T => T && T.base && T.base.era || 1, eraSet = (T, doc) => { const e = doc.era || 1; if (T.base && (T.base.era || 1) !== e) { T.base.era = e; T.elevGrid = T.rollGrid = null; T.roadLines = T.landCost = null; } };
let upd = null;                                  // while a preview is on: the world as it is, the updated one, and which of them the map shows
const UPD_LATER = 'realmwright.update.later', updId = () => hashStr([root.params.seed, root.params.theme, root.title, ERA].join('|')) + '';
const updCan = () => !PLAYER && (root.era || 1) < ERA;
// roads on land laid again between the same towns. Sea routes stay. The other realms share the roads of the main world
function updRoads(world) {
  const d = world.doc, sea = d.roads.filter(r => r.k === 'sea'); d.roads = []; world.roadEdges = null; buildRoads(world); d.roads = [...d.roads.filter(r => r.k !== 'sea'), ...sea]; world.roadEdges = null; for (const q of realmsOf(d)) q.roads = JSON.parse(JSON.stringify(d.roads)); refreshWorld(world);
}
const landRoads = w => w.roads.filter(r => r.k !== 'sea'), roadMiles = w => Math.round(landRoads(w).reduce((n, r) => n + r.len, 0));
// places at the roadside that no longer have a road
const updStray = w => { const on = (q, W) => landRoads(W).some(r => { for (let i = 1; i < r.x.length; i++) if (segDist(q.x, q.y, r.x[i - 1], r.y[i - 1], r.x[i], r.y[i]) < 1.2) return true; return false; }); return upd ? upd.old.doc.pois.filter(q => isRoad(q.kind) && on(q, upd.old) && !on(q, w)) : []; };
function updDialog() {
  if (upd) return; const old = root.older;
  if (!updCan()) return void dialog(`<h2>World updates</h2><p>This world is up to date.</p>${old ? `<p>It was updated${old.day ? ` on ${esc(old.day)}` : ''}. If something looks wrong since then, you can go back. Places, people and notes you added afterwards stay. The land, the roads and the look of the towns return to how they were.</p>` : ''}<div class="end"><button type="button" class="btn" data-cancel>Close</button>${old ? '<button class="btn solid" value="ok">Go back to before</button>' : ''}</div>`, () => { updRevert(); });
  const flat = (root.era || 1) < 2, plain = (root.era || 1) < 3; dialog(`<h2>This world can be updated</h2><p>It was made with an earlier version of Realmwright. You can look at the changes on your own map first. Nothing is changed until you accept, and players see nothing of the preview.</p><ul>${flat ? '<li><b>Towns on hills.</b> Castles on the high ground, streets that climb, and harbors down by the water.</li><li><b>Coasts that rise.</b> The ground climbs behind the shore.</li><li><b>Roads laid again.</b> They go around the hills. Every town stays where it is.</li>' : ''}${(root.era || 1) < 4 ? `<li><b>Walls to walk on.</b> Stairs lead up the walls of cities and castles, with battlements, and a way round the towers and over the gates. Players can walk in through the gate of a castle.</li>` : ''}<li><b>Shops built for what they sell.</b> A forge open to the street, a bank with columns, a barn for horses, a distillery with copper pots, and a sign by every door. Each shop stays where it is.</li><li><b>Smoke from the chimneys.</b> In the streets and on the tilted map, most of it morning and evening.</li>${plain ? `<li><b>Towns of their own.</b> Each has a landmark, a way of building, colors, a trade and a stall that sells it. One merchant in each market makes room for that stall.</li><li><b>Hillsides put to use.</b> Stairs where streets are steep, walls that hold the ground, lookouts, and a lift in some towns.</li><li><b>Customs.</b> A yearly festival, a favorite dish and a song.</li>` : ''}</ul>
  ${flat ? '<label class="check"><input type="checkbox" name="roads" checked> Lay the roads again too</label>' : ''}<div class="acts"><button type="button" class="btn small" id="upd-copy">${svg('save', 16)}Save a copy as it is now</button></div>${dlgEnd('Show me the changes')}`, v => { updStart(!!v.roads); });
  $('#upd-copy').onclick = save;
}
function updStart(roads) {
  if (building) return; const c = $('#updask'); if (c) c.remove(); closeInfo(); closeTerrain(true); closeFactions(true); if (partyOpen()) closeInfo(); if (!$('#dun').hidden) closeDungeon();
  busy(() => {
    const at = hereId(), doc = JSON.parse(JSON.stringify(root)); delete doc.older; doc.era = ERA; const main = openDoc(doc); if (roads) updRoads(main); const there = docOf(doc, at), next = there === doc ? main : finishWorld({ doc: there, T: main.T });
    upd = { old: world, next, doc, roads, on: true, was: roadMiles(world), now: roadMiles(next) }; upd.stray = roads ? updStray(next) : []; updSee(true);
    const e = document.createElement('section'); e.id = 'update'; e.setAttribute('role', 'region'); e.setAttribute('aria-label', 'Preview of the update'); document.body.append(e); document.body.classList.add('updating'); e.onclick = ev => { const b = ev.target.closest('[data-u]'); if (!b) return; const k = b.dataset.u; if (k === 'before' || k === 'after') { updSee(k === 'after'); updBar(); } if (k === 'town') updTown(); if (k === 'no') updEnd(false); if (k === 'yes') updEnd(true); }; updBar();
  }, 'Drawing the updated world');
}
function updBar() {
  const n = upd.stray.length; $('#update').innerHTML = `<p><b>${upd.on ? 'After the update' : 'As it is now'}</b> ${upd.roads ? `${upd.on ? upd.now : upd.was} miles of road.${n ? ` ${n} roadside place${n > 1 ? 's' : ''} would no longer be on a road.` : ''}` : 'Roads stay as they are.'}</p>
  <div class="acts"><button class="btn" data-u="before" aria-pressed="${!upd.on}">Before</button><button class="btn" data-u="after" aria-pressed="${upd.on}">After</button><button class="btn" data-u="town">${svg('capital', 18)}Look at a town</button><span class="gap"></span><button class="btn" data-u="no">Leave it as it was</button><button class="btn solid" data-u="yes">Accept the update</button></div>`;
}
// only the map's picture changes. `world` and `root` stay the real ones, so what players do meanwhile is kept, and nobody else sees the preview
function updSee(on) { upd.on = on; map.setWorld(on ? upd.next : world, true); map.invalidate(); }
function updTown() { const l = world.towns.filter(q => !q.ruined).sort((a, b) => TOWN_KINDS[a.kind].rank - TOWN_KINDS[b.kind].rank).slice(0, 8); if (!l.length) return; upd.t = ((upd.t == null ? -1 : upd.t) + 1) % l.length; const q = l[upd.t]; if (map.tilt < 50) map.setTilt(TILT_MAX, true); map.flyTo(q.x, q.y, 260 / TOWN_KINDS[q.kind].r); }
function updEnd(take) {
  const U = upd; if (!U || building) return; upd = null; $('#update').remove(); document.body.classList.remove('updating');
  if (!take) { map.setWorld(world, true); map.invalidate(); return toast('Nothing was changed'); }
  // what happened while the preview was open, such as players walking about, is in root and not in the copy
  snap(); const older = { era: root.era || 1, day: new Date().toLocaleDateString(), ...(U.roads ? { roads: root.roads, realms: realmsOf(root).map(q => [q.realm, q.roads]) } : {}) }; if (U.roads) { root.roads = U.doc.roads; for (const q of realmsOf(root)) q.roads = docOf(U.doc, q.realm).roads; } root.era = ERA; root.older = older; updLoad(); toast('The world is up to date. You can go back under More, World updates');
}
function updRevert() { const o = root.older; if (!o) return; snap(); if (o.roads) { root.roads = o.roads; for (const [id, roads] of o.realms || []) { const q = realmsOf(root).find(d => d.realm === id); if (q) q.roads = roads; } } if (o.era > 1) root.era = o.era; else delete root.era; delete root.older; updLoad(); toast('The world is as it was before the update'); }
function updLoad() { const at = hereId(); busy(() => { world = openDoc(root); const there = docOf(root, at); if (there !== root) world = finishWorld({ doc: there, T: world.T }); show(true); stash(); }, 'Drawing the world'); }
// a card, once for each older world. It can be found under More at any time
function updAsk() {
  const e = $('#updask'); if (e) e.remove(); if (!world || !updCan() || upd || MODE === 'player' || EMBED && EMBED.online && EMBED.online.role !== 'host') return; try { if ((localStorage.getItem(UPD_LATER) || '').split(' ').includes(updId())) return; } catch { /* storage blocked: ask */ }
  const c = document.createElement('section'); c.id = 'updask'; c.setAttribute('role', 'region'); c.setAttribute('aria-label', 'World update'); c.innerHTML = `<p><b>This world can be updated.</b> ${(root.era || 1) > 3 ? 'Shops built for what they sell: an open forge, a bank with columns, a barn for horses, a sign by every door, and smoke from the chimneys.' : (root.era || 1) > 2 ? 'Stairs up city and castle walls, so that players can walk along the top, shops built for what they sell, and smoke from the chimneys.' : `${(root.era || 1) < 2 ? 'Towns on hills, rising coasts, better roads, and a' : 'A'} landmark, a trade, colors and customs for every town, a livelier main square, more around the big buildings, walls to walk on, shops built for what they sell, and smoke from the chimneys.`} Look first, and go back whenever you like.</p><div class="end"><button class="btn" data-u="later">Not now</button><button class="btn solid" data-u="look">See the changes</button></div>`; document.body.append(c);
  c.onclick = v => { const b = v.target.closest('[data-u]'); if (!b) return; try { localStorage.setItem(UPD_LATER, [...(localStorage.getItem(UPD_LATER) || '').split(' ').filter(Boolean).slice(-40), updId()].join(' ')); } catch { /* storage blocked: it asks again next time */ } c.remove(); if (b.dataset.u === 'look') updDialog(); };
}
