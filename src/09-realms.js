// ---------- mirror realms: other worlds laid over this one ----------
// The main world is `root`. Each mirror is a whole doc of its own in root.realms, with the same land,
// the same roads and a counterpart (same id, other name) for every town and place.
// Everything else about a mirror is ordinary, so it can be edited, searched and measured like the main world.

const REALM_KINDS = {
  shadow: { title: 'The Sunless Vale', ink: 'gloom', what: 'A cold, dim echo. Many towns stand in ruins and the dead are restless', names: L('Pale {n}|Hollow {n}|Dim {n}|Lost {n}|Cold {n}|Last {n}|{n} Below|{n}-in-Shade|{n} Unlit|Silent {n}') },
  fey: { title: 'The Wildwood Court', ink: 'wilds', what: 'A bright, overgrown echo. Towns are smaller, stranger and better at parties', names: L('Merry {n}|Wild {n}|Sweet {n}|Little {n}|Silver {n}|{n}-in-Bloom|{n}-under-Leaf|{n}-by-Moonlight|{n} Twice|Barefoot {n}') }
};
let root = null;
const realmsOf = doc => doc.realms || [], allDocs = () => [root, ...realmsOf(root)], docOf = (doc, id) => realmsOf(doc).find(q => q.realm === id) || doc, hereId = () => world.doc.realm || '', otherDocs = () => allDocs().filter(q => q !== world.doc);

function makeMirror(base, o) {
  const theme = o.theme, K = REALM_KINDS[theme], r = makeRng(`mirror:${base.params.seed}:${theme}:${o.realm}:${o.roll || 0}`), used = new Set(), copy = v => JSON.parse(JSON.stringify(v));
  const d = { format: base.format, version: base.version, params: { ...base.params, theme, names: [] }, title: o.title, realm: o.realm, secret: !!o.secret, roll: o.roll || 0, ink: o.ink || (K ? K.ink : base.ink), party: copy(base.party || { level: 3, size: 4 }), nextId: o.realm.slice(1) * 100000, pois: [], roads: copy(base.roads), labels: [], lit: true };
  const smaller = { city: 'town', town: 'village' };
  for (const p of base.pois) {
    if (p.gate || isRoad(p.kind)) continue; const town = isTown(p.kind), q = { id: p.id, kind: p.kind, x: p.x, y: p.y, seed: p.seed }, roll = r(), word = K && r.pick(K.names); if (p.port) q.port = true; if (p.folk) q.folk = p.folk;
    if (town) { q.streets = streetPlan(p, base.params.theme); if (p.ruined || theme === 'shadow' && p.kind !== 'capital' && roll < .35) q.ruined = true; if (theme === 'fey' && roll < .5 && smaller[p.kind]) q.kind = smaller[p.kind]; }
    q.name = town || p.kind === 'custom' ? (K ? word.replace('{n}', () => p.name) : town ? townName(theme, r, used) : `${p.name} (${o.title})`) : placeName(theme, p.kind, r, used); used.add(q.name); d.pois.push(q);
  }
  if (base.claims) d.claims = base.claims; if (base.ties) d.ties = { ...base.ties };
  d.nations = base.nations.map(n => ({ ...n, name: nationName(theme, r, used) }));
  d.labels = base.labels.map(l => { const n = l.kind === 'nation' ? base.nations.findIndex(q => q.name === l.name) : -1; return { ...l, name: n >= 0 ? d.nations[n].name : l.kind === 'nation' ? nationName(theme, r, used) : geoName(theme, l.kind, r, used) }; });
  return d;
}
// make a mirror afresh, keeping what the storyteller added to it
function remakeMirror(base, old, more) {
  const d = makeMirror(base, { ...old, theme: old.params.theme, ...more }); d.pois.push(...old.pois.filter(p => p.user)); if (old.memos) d.memos = old.memos; if (old.seen) d.seen = old.seen; if (old.rumors) d.rumors = old.rumors; if (old.guilds) d.guilds = old.guilds; d.nextId = Math.max(d.nextId, old.nextId); return d;
}
// after the main world is rebuilt: new mirrors, and doorways that still lead to each other. `ids` maps old place ids to new
function carryRealms(prev, next, ids) {
  if (!realmsOf(prev).length) return; next.realms = prev.realms.map(q => remakeMirror(next, q));
  for (const d of next.realms) for (const p of d.pois) if (p.gate && !p.gate.to && ids.has(p.gate.id)) p.gate = { ...p.gate, id: ids.get(p.gate.id) };
}

// ----- moving between them. The view stays exactly where it is -----
function goRealm(id, at) {
  if (building) return; clearTimeout(setParam.t); pend = null; endPick(); closeFactions(true); closeTerrain(true); if (!$('#dun').hidden) closeDungeon(); const doc = docOf(root, id);
  busy(() => { world = finishWorld({ doc, T: world.T }); setInk(doc.ink || 'white'); show(true); const p = at && world.byId.get(at); if (p) openPoi(p, true); }, `Crossing into ${doc.title}`);
}
function drawRealms() {
  const e = $('#realms'), l = allDocs(); e.hidden = l.length < 2 || !feat('worlds'); document.body.classList.toggle('has-realms', !e.hidden); if (e.hidden) return;
  e.innerHTML = l.map(d => `<button aria-pressed="${d === world.doc}" data-realm="${d.realm || ''}">${d.secret && !PLAYER ? svg('hide', 15) : ''}<span>${esc(d.title)}</span></button>`).join('');
  e.onclick = ev => { const b = ev.target.closest('button'); if (b && b.dataset.realm !== hereId()) goRealm(b.dataset.realm); };
}
// in the details panel: the way through a doorway, and this place's counterparts
function crossHtml(poi) {
  if (!feat('worlds')) return '';
  const g = poi.gate, there = g && otherDocs().find(d => (d.realm || '') === g.to), out = there && there.pois.some(p => p.id === g.id) ? `<button class="btn solid wide" data-cross="${g.to}" data-at="${g.id}">${svg('portal', 18)}Step through to ${esc(there.title)}</button>` : '';
  const twins = poi.gate || poi.user && world.doc.realm ? [] : otherDocs().map(d => [d, d.pois.find(p => p.id === poi.id && !(d.realm && p.user))]).filter(q => q[1]);
  return out + (twins.length ? `<h3>In other realms</h3><div class="acts">${twins.map(([d, p]) => `<button class="btn small" data-cross="${d.realm || ''}" data-at="${p.id}">${svg('portal', 15)}${esc(p.name)}, ${esc(d.title)}</button>`).join('')}</div>` : '');
}

// ----- adding, hiding and removing realms -----
function addRealm(then) {
  const kinds = [...Object.keys(REALM_KINDS).map(k => [k, REALM_KINDS[k].title, REALM_KINDS[k].what]), ...Object.values(THEMES).filter(t => !t.mirror).map(t => [t.id, t.name, t.tag])], taken = new Set(allDocs().map(d => d.title)), nameFor = k => { const K = REALM_KINDS[k], n = K ? K.title : `The ${THEMES[k].name} Mirror`; return taken.has(n) ? n + ' Beyond' : n; };
  const first = ['shadow', 'fey'].find(k => !allDocs().some(d => d.params.theme === k)) || 'shadow';
  const d = dialog(`<h2>Add a realm</h2><p>Another world laid over this one. It keeps the same coasts, mountains and roads, and every town has a counterpart there.</p>
  <label>What kind of place is it?<select name="theme"><optgroup label="Otherworlds">${kinds.slice(0, 2).map(k => `<option value="${k[0]}" ${k[0] === first ? 'selected' : ''}>${k[1].replace('The ', '')}</option>`).join('')}</optgroup><optgroup label="This world in another mood">${kinds.slice(2).map(k => `<option value="${k[0]}">${k[1]}</option>`).join('')}</optgroup></select></label><p class="note" data-what></p>
  <label>Name<input name="title" required maxlength="60"></label><label class="check"><input type="checkbox" name="secret" checked> Keep it out of player copies for now</label>${dlgEnd('Add realm')}`, v => {
    if (!v.title.trim()) return false; let id = '';
    change(() => { id = 'r' + (1 + Math.max(0, ...realmsOf(root).map(q => +q.realm.slice(1)))); root.realms = [...realmsOf(root), makeMirror(root, { realm: id, theme: v.theme, title: v.title.trim(), secret: !!v.secret })]; }, { light: true, soft: true });
    then ? then(id) : goRealm(id);
  });
  const pick = () => { const k = $('[name=theme]', d).value; $('[data-what]', d).textContent = kinds.find(q => q[0] === k)[2] + '.'; $('[name=title]', d).value = nameFor(k); }; $('[name=theme]', d).onchange = pick; pick();
}
const realmListHtml = () => `<div data-feat="worlds"><h3>Other realms</h3><p class="note">The Sunless Vale, the Wildwood Court or any other mirror of this world, on the same land.</p>${realmsOf(root).map(d => `<button class="btn wide" data-realm="${d.realm}">${svg('portal', 18)}Go to ${esc(d.title)}</button>`).join('')}<button class="btn wide" data-realm-do="add">${svg('plus', 18)}Add a realm</button></div>`;
function drawRealmPanel() {
  const d = world.doc, t = THEMES[d.params.theme];
  $('#forge').innerHTML = `<div class="head"><h2>${esc(d.title)}</h2><button class="btn icon bare" data-x aria-label="Close panel">${svg('close')}</button></div><div class="scroll"><p>${esc((REALM_KINDS[t.id] || {}).what || t.tag)}.</p><p class="note">This is a mirror of ${esc(root.title)}. To change the shape of the land, go back there.</p>
  <button class="btn solid wide" data-realm="">${svg('globe', 18)}Back to ${esc(root.title)}</button>
  ${factionsHtml()}<h3>Players</h3><p class="note">${d.secret ? 'Player copies leave this realm out.' : 'Player copies include this realm.'}</p><button class="btn wide" data-realm-do="secret">${svg(d.secret ? 'eye' : 'hide', 18)}${d.secret ? 'Reveal to players' : 'Hide from players'}</button>
  <h3>This realm</h3><p class="note">Making it again gives every place a new name and picks up towns added to ${esc(root.title)}. It keeps places and notes you added here, but not your edits to the rest.</p><button class="btn wide" data-realm-do="again">${svg('dice', 18)}Make it again</button><button class="btn wide" data-realm-do="del">${svg('trash', 18)}Remove this realm</button></div>`;
}
function realmClick(b) {
  const k = b.dataset.realmDo, id = hereId(), here = world.doc; if (b.dataset.realm != null) { goRealm(b.dataset.realm); return true; } if (!k) return false;
  if (k === 'add') addRealm();
  if (k === 'secret') { change(() => { here.secret = !here.secret; }, { light: true, soft: true }); drawRealmPanel(); drawRealms(); toast(here.secret ? 'Hidden: player copies will leave it out' : 'Revealed to players'); }
  if (k === 'again') { change(() => { root.realms = root.realms.map(q => q === here ? remakeMirror(root, here, { roll: here.roll + 1 }) : q); }, { light: true, soft: true }); goRealm(id); }
  if (k === 'del') { change(() => { root.realms = root.realms.filter(q => q !== here); for (const d of allDocs()) d.pois = d.pois.filter(p => !(p.gate && p.gate.to === id)); }, { light: true, soft: true }); goRealm(''); toast(`${here.title} removed. Undo brings it back.`); }
  return true;
}

// ----- doorways: a matching portal at the same spot in two realms -----
function addGate(x, y) {
  const make = to => {
    const there = docOf(root, to), here = world.doc, seed = (Math.random() * 2e9) | 0;
    dialog(`<h2>Open a doorway</h2><p>This puts a matching doorway at the same spot in ${esc(here.title)} and ${esc(there.title)}.</p><label>Name here<input name="a" required maxlength="80" value="${esc('Doorway to ' + there.title)}"></label><label>Name on the other side<input name="b" required maxlength="80" value="${esc('Doorway to ' + here.title)}"></label><label class="check"><input type="checkbox" name="secret" checked> Hidden from players</label>${dlgEnd('Open doorway')}`, v => {
      if (!v.a.trim() || !v.b.trim()) return false; let p;
      change(() => { const a = 'p' + here.nextId++, b = 'p' + there.nextId++, q = { kind: 'portal', x, y, seed, user: true }; if (v.secret) q.secret = true; here.pois.push(p = { ...q, id: a, name: v.a.trim(), gate: { to, id: b } }); there.pois.push({ ...q, id: b, name: v.b.trim(), gate: { to: hereId(), id: a } }); }, { light: true });
      openPlace(p); toast('The doorway is open on both sides');
    });
  };
  const l = otherDocs(); if (!l.length) return addRealm(id => { drawForge(); drawRealms(); make(id); }); if (l.length === 1) return make(l[0].realm || '');
  dialog(`<h2>Open a doorway</h2><label>Where does it lead?<select name="to">${l.map(d => `<option value="${d.realm || ''}">${esc(d.title)}</option>`).join('')}</select></label>${dlgEnd('Next')}`, v => { setTimeout(() => make(v.to)); });
}
const gateTwin = p => { const d = p.gate && allDocs().find(q => (q.realm || '') === p.gate.to); return d && d.pois.find(q => q.id === p.gate.id); };
function dropPoi(poi) { change(d => { const t = gateTwin(poi); for (const q of allDocs()) if (q === d || t) q.pois = q.pois.filter(p => q === d ? p.id !== poi.id : p !== t); }); }

// what players get: only revealed realms, and nothing there that would give away a place hidden in the main world
function playerRealms(doc, dungeons, dangers, live) {
  const bye = new Set(doc.pois.filter(p => p.secret).map(p => p.id));
  return realmsOf(doc).filter(q => !q.secret).map(q => playerDoc({ ...q, pois: q.pois.map(p => !p.user && bye.has(p.id) ? { ...p, secret: true } : p) }, dungeons, dangers, live));
}
