// ---------- guilds: one organisation with a hall in as many towns as you like ----------
// doc.guilds holds { id, name, kind, what, notes, secret }. Each hall is one of its town's extra shops, marked with the
// guild's id, or the town's own big guildhall when that already had the guild's name (poi.guildMark).
// [name, kind of building, what it does, services with prices]
const GUILDS = {
  adventurers: ['The Adventurers\' Guild', 'Adventurers\' guild', 'Jobs for the brave, bounties, maps and a warm bunk', 'Yearly membership=20|Post a job on the board=5|Bunk for a night=1|Local map with warnings=8|Turn in a bounty=0'],
  mages: ['The Mages\' Guild', 'Mages\' guild', 'Study, spellcasting for hire and the safe keeping of odd things', 'Identify an item=25|Copy a spell=50|Cast a simple spell=30|An hour in the library=2|Lift a small curse=120'],
  warriors: ['The Warriors\' Guild', 'Warriors\' guild', 'Training, sparring and swords for hire', 'A day of training=5|Hired guard, per day=4|Armor repair=10|Entry to the sparring ring=1|Weapon drill manual=15'],
  thieves: ['The Thieves\' Guild', 'Thieves\' guild', 'Locks, whispers and things that fell off a cart', 'Lockpicks=25|Buy a rumor=10|Protection, per month=15|Forged papers=60|Sell something, no questions=0'],
  merchants: ['The Merchants\' Guild', 'Merchants\' guild', 'Trade licences, loans and caravans', 'Trade licence=30|Place with a caravan=5|Letter of credit=10|Secure storage, per week=2'],
  healers: ['The Healers\' Guild', 'Healers\' guild', 'Care for the sick, medicine and training for midwives', 'Treat a wound=5|Healing potion=50|Cure a disease=40|Bed for the sick, per night=1|Care for the poor=0'],
  rangers: ['The Rangers\' Guild', 'Rangers\' guild', 'Guides, trackers and news from the wild roads', 'Guide, per day=3|Track someone=12|Road report=0|Field rations, one week=3'],
  artificers: ['The Artificers\' Guild', 'Artificers\' guild', 'Inventions, repairs and patents, some of them safe', 'Repair a device=15|Commission a gadget=80|Register a patent=25|Safety goggles=3'],
  bards: ['The Bards\' Guild', 'Bards\' guild', 'Songs, news and performers for hire', 'Hire a performer=6|Commission a ballad=20|Spread a story=10|Music lesson=2'],
  assassins: ['The Assassins\' Guild', 'Assassins\' guild', 'Quiet work, under strict rules', 'Ask for a contract=0|Buy out a contract=500|Vial of sleeping draught=40'],
  crafts: ['The Crafters\' Guild', 'Crafters\' guild', 'Standards, apprenticeships and fair prices', 'Apprenticeship=10|Quality seal=5|Hire a craftsperson, per day=2'],
  other: ['', 'Guild', 'Members help each other, for a fee', 'Yearly membership=10|Ask for help=2']
};
// the guildhall a city comes with belongs to nobody on the list, but it still has work to offer. It counts as a guild with one
// hall, under the id 'hall:' and the town, until it is made into a proper one
const LONE = 'hall:', LONE_KIND = [[/engineer|clock|artific/i, 'artificers'], [/smith|undertak|candle|craft/i, 'crafts'], [/hunt|rang/i, 'rangers'], [/caravan|merchant/i, 'merchants'], [/mage|wizard/i, 'mages'], [/warrior|fight|shield/i, 'warriors'], [/trick|thie/i, 'thieves'], [/heal/i, 'healers'], [/bard/i, 'bards'], [/assass/i, 'assassins']];
function loneGuild(id) {
  const p = world.byId.get(id.slice(LONE.length)), k = p && isTown(p.kind) && getCity(world, p).marks.find(q => q.kind === 'guild'); if (!k) return undefined;
  const kind = (LONE_KIND.find(q => q[0].test(k.name)) || [0, 'adventurers'])[1]; return { id, lone: p.id, name: k.name, kind, what: GUILDS[kind][2] };
}
// every capital has a hall of the adventurers' guild, unless one of its halls is that already. Worked out, not saved, under the id 'adv:'.
// Kept as an ordinary guild once the storyteller gives it halls elsewhere
const ADV = 'adv:', ADV_HALL = 'x-advhall', ADV_GUILD = { id: ADV, lone: 'all', name: GUILDS.adventurers[0], kind: 'adventurers', what: GUILDS.adventurers[2] };
const guildWares = kind => GUILDS[kind][3].split('|').map(w => { const [n, c] = w.split('='); return [n, +c]; });
function wantsAdv(world, p) {
  if (p.kind !== 'capital' || p.ruined || p.noAdv) return false; const own = new Set((world.doc.guilds || []).filter(g => g.kind === 'adventurers').map(g => g.id));
  return !own.has(p.guildMark) && !(p.extraShops || []).some(s => own.has(s.guild) && !((p.shopEdits || {})[s.id] || {}).gone);
}
function addAdvHall(world, p, C) {
  if (!wantsAdv(world, p) || C.marks.some(k => k.kind === 'guild' && /adventur/i.test(k.name))) return; const e = (p.shopEdits || {})[ADV_HALL] || {}; if (e.gone) return;
  const r = makeRng(p.seed + hashStr(ADV)), who = person(world.doc.params.theme, r, p), spot = hallSpot(p, C, r), b = C.buildings.find(q => q.m === spot);
  const s = { id: ADV_HALL, guild: ADV, name: ADV_GUILD.name, type: GUILDS.adventurers[1], purpose: ADV_GUILD.what, owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS), secret: r.pick(COMMON_SECRETS), wares: guildWares('adventurers'), ...e, at: spot || [0, 0] };
  if (b) b.shop = s; C.shops.unshift(s);
}
// a good-sized building, not too far from the middle of town
function hallSpot(p, C, r) {
  const R = TOWN_KINDS[p.kind].r, taken = (p.extraShops || []).filter(s => s.guild && s.spot).map(s => s.spot); let best = -1e9, spot = null;
  for (const b of C.buildings) { if (b.shop || b.home || b.far || taken.some(t => dist(t[0], t[1], b.m[0], b.m[1]) < R * .12)) continue; let a = 0; b.p.forEach((v, i) => { const w = b.p[(i + 1) % b.p.length]; a += v[0] * w[1] - w[0] * v[1]; }); const s = Math.sqrt(Math.abs(a) / 2) / R * 5 - dist(0, 0, b.m[0], b.m[1]) / R + r() * .35; if (s > best) { best = s; spot = b.m; } }
  return spot;
}
const guildById = id => id === ADV ? ADV_GUILD : id && id.startsWith(LONE) ? loneGuild(id) : (world.doc.guilds || []).find(g => g.id === id);
const sameName = (a, b) => [a, b].map(s => s.toLowerCase().replace(/^the /, '').replace(/[^a-z0-9]/g, '')).reduce((x, y) => x === y);
// a guild's hall in a town: the id of the building it is in, or null
function hallOf(p, gid) {
  if (gid === ADV) return wantsAdv(world, p) && getCity(world, p).shops.some(s => s.id === ADV_HALL) ? ADV_HALL : null;
  if (gid.startsWith(LONE)) return gid === LONE + p.id && !p.guildMark ? 'm-guild' : null;
  if (p.guildMark === gid) return 'm-guild'; const s = (p.extraShops || []).find(q => q.guild === gid && !((p.shopEdits || {})[q.id] || {}).gone); return s ? s.id : null;
}
const hallsOf = gid => world.towns.filter(p => hallOf(p, gid)).sort((a, b) => TOWN_KINDS[a.kind].rank - TOWN_KINDS[b.kind].rank || a.name.localeCompare(b.name));
const guildFacts = g => ({ guild: g.id, name: g.name, type: GUILDS[g.kind][1], purpose: g.what });
function closeHall(p, gid) {
  if (p.guildMark === gid) { delete p.guildMark; p.markNames = { ...(p.markNames || {}), guild: 'The Guildhall' }; }
  const bye = (p.extraShops || []).filter(s => s.guild === gid); if (!bye.length) return; p.extraShops = p.extraShops.filter(s => s.guild !== gid);
  if (p.shopEdits) { p.shopEdits = { ...p.shopEdits }; bye.forEach(s => delete p.shopEdits[s.id]); }
}
function foundHall(d, p, g, spot) {
  closeHall(p, g.id); const C = getCity(world, p), big = C.marks.find(k => k.kind === 'guild');
  if (!spot && big && !p.guildMark && sameName(big.name, g.name)) { p.guildMark = g.id; p.markNames = { ...(p.markNames || {}), guild: g.name }; if (d.jobs) d.jobs = d.jobs.map(j => j.guild === LONE + p.id ? { ...j, guild: g.id } : j); return; }
  const r = makeRng(p.seed + hashStr(g.id + g.name)), who = person(d.params.theme, r, p);
  if (!spot && g.kind === 'adventurers') { const s = C.shops.find(q => q.id === ADV_HALL); if (s) spot = s.at; }   // takes over the hall that was there
  spot = spot || hallSpot(p, C, r) || [0, 0];
  (p.extraShops = p.extraShops || []).push({ id: 'x' + d.nextId++, ...guildFacts(g), owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS), secret: r.pick(COMMON_SECRETS), wares: GUILDS[g.kind][3].split('|').map(w => { const [n, c] = w.split('='); return [n, +c]; }), spot: [spot[0], spot[1]] });
}
// after a guild is edited, every hall follows, except where the storyteller changed that hall by hand
function tellHalls(d, g, was) {
  const now = guildFacts(g), old = guildFacts(was), wares = GUILDS[g.kind][3].split('|').map(w => { const [n, c] = w.split('='); return [n, +c]; });
  for (const p of d.pois) {
    if (p.guildMark === g.id && (p.markNames || {}).guild === was.name) p.markNames = { ...p.markNames, guild: g.name };
    for (const s of p.extraShops || []) if (s.guild === g.id) { Object.assign(s, now); if (g.kind !== was.kind) s.wares = wares; const e = (p.shopEdits || {})[s.id]; if (e) { const q = { ...e }; for (const k of ['name', 'type', 'purpose']) if (q[k] === old[k]) delete q[k]; p.shopEdits = { ...p.shopEdits, [s.id]: q }; } }
  }
}
// a natural spread: every capital and big city, then a share of each smaller size of town, those with the fewest guilds first,
// so that the smaller places each have their own blend.
// load counts the guilds each town already has, keep holds towns that must stay
const BIG_CITY = 24000, GUILD_SHARE = [1, 1, .5, .2, .05], guildTier = p => p.kind === 'capital' ? 0 : p.kind === 'city' ? townFacts(world, p).pop >= BIG_CITY ? 1 : 2 : TOWN_KINDS[p.kind].rank + 1;
function mixTowns(load, keep = new Set()) {
  const r = makeRng((Math.random() * 1e9) | 0), ids = new Set(keep), all = world.towns.filter(p => !p.ruined).map(p => [p, guildTier(p)]);
  GUILD_SHARE.forEach((share, tier) => {
    const l = all.filter(q => q[1] === tier).map(q => q[0]), want = Math.round(l.length * share * (share < 1 ? r.range(.75, 1.25) : 1)) - l.filter(p => ids.has(p.id)).length;
    l.filter(p => !ids.has(p.id)).map(p => [(load.get(p.id) || 0) + r() * 1.6, p.id]).sort((a, b) => a[0] - b[0]).slice(0, Math.max(0, want)).forEach(q => ids.add(q[1]));
  });
  return ids;
}
const guildLoad = but => new Map(world.towns.map(p => [p.id, (world.doc.guilds || []).filter(g => g.id !== but && hallOf(p, g.id)).length]));
// spread every guild afresh. Halls somebody changed by hand, or where the party has a job, stay where they are
function mixGuilds() {
  dialog(`<h2>Mix the guilds</h2><p>Every guild gets a hall in each capital and big city. Smaller cities, towns and villages get fewer, each with its own blend. Halls you edited, and halls the party is working for, stay where they are. Undo brings the old halls back.</p>${dlgEnd('Mix them')}`, () => busy(() => {
    change(d => {
      const load = new Map(), more = id => load.set(id, (load.get(id) || 0) + 1);
      const fixed = (p, g) => { const h = hallOf(p, g.id); return h && ((p.shopEdits || {})[h] || (p.insides || {})[h] || (d.jobs || []).some(j => j.guild === g.id && j.town === p.id && (j.state === 'open' || j.state === 'taken'))); };
      const plan = d.guilds.map(g => [g, new Set(world.towns.filter(p => fixed(p, g)).map(p => p.id))]); plan.forEach(q => q[1].forEach(more));
      for (const [g, keep] of plan) {
        const ids = mixTowns(load, keep); ids.forEach(id => { if (!keep.has(id)) more(id); });
        for (const p of world.towns) { const has = hallOf(p, g.id); if (ids.has(p.id) && !has) foundHall(d, p, g); if (!ids.has(p.id) && has) closeHall(p, g.id); }
      }
    });
    closeInfo(); guildsChanged(); toast('The guilds have new halls');
  }, 'Opening guild halls'));
}
// at: { poi, spot } when the guild starts from one building
function editGuild(g, at, lone) {   // lone: a city's own guildhall that is to have more halls
  const isNew = !g, have = new Set((world.doc.guilds || []).map(q => q.kind)), first = Object.keys(GUILDS).find(k => !have.has(k)) || 'other'; g = g || (lone ? { kind: lone.kind, name: lone.name, what: lone.what, notes: '' } : null) || { kind: first, name: GUILDS[first][0], what: GUILDS[first][2], notes: '' };
  const towns = world.towns.filter(p => !p.ruined), start = isNew && !at && mixTowns(guildLoad(), new Set(lone ? hallsOf(lone.id).map(p => p.id) : [])), ticked = p => isNew ? at ? p === at.poi : start.has(p.id) : !!hallOf(p, g.id);
  const group = k => { const l = towns.filter(p => p.kind === k).sort((a, b) => a.name.localeCompare(b.name)); return l.length ? `<b>${TOWN_KINDS[k].label}</b>${l.map(p => `<label class="check"><input type="checkbox" name="hall" value="${p.id}" data-rank="${TOWN_KINDS[k].rank}" ${ticked(p) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('')}` : ''; };
  const d = dialog(`<h2>${isNew ? 'Add a guild' : 'Edit guild'}</h2><label>Kind of guild<select name="kind">${Object.entries(GUILDS).map(([k, v]) => `<option value="${k}" ${k === g.kind ? 'selected' : ''}>${k === 'other' ? 'Something else' : v[1]}</option>`).join('')}</select></label>
  <label>Name<input name="name" value="${esc(g.name)}" required maxlength="80"></label><label>What it does<input name="what" value="${esc(g.what)}" maxlength="160"></label><label>Storyteller notes<textarea name="notes" rows="2" placeholder="Never included in player copies">${esc(g.notes)}</textarea></label>
  <fieldset class="halls"><legend>Towns with a hall <span class="note" data-count></span></legend><div class="acts"><button type="button" class="btn small" data-mix>${svg('dice', 16)}Good mix</button><button type="button" class="btn small" data-all="1">Capitals and cities</button><button type="button" class="btn small" data-all="9">Everywhere</button><button type="button" class="btn small" data-all="-1">None</button></div><div class="hall-list">${Object.keys(TOWN_KINDS).sort((a, b) => TOWN_KINDS[a].rank - TOWN_KINDS[b].rank).map(group).join('')}</div></fieldset>
  <label class="check"><input type="checkbox" name="secret" ${g.secret ? 'checked' : ''}> Hide this guild and its halls from players</label>${dlgEnd(isNew ? 'Add guild' : 'Save changes')}`, v => {
    if (!v.name.trim()) return false; const ids = new Set($$('[name=hall]:checked', d).map(e => e.value)), was = { ...g }, next = { ...g, kind: v.kind, name: v.name.trim(), what: v.what.trim().replace(/\.$/, '') || GUILDS[v.kind][2], notes: v.notes.trim(), secret: !!v.secret };
    const go = () => { change(doc => {
      if (isNew) next.id = 'g' + doc.nextId++; doc.guilds = isNew ? [...(doc.guilds || []), next] : doc.guilds.map(q => q.id === next.id ? next : q); if (!isNew) tellHalls(doc, next, was);
      if (lone && lone.id === ADV && doc.jobs) doc.jobs = doc.jobs.map(j => j.guild === ADV && ids.has(j.town) ? { ...j, guild: next.id } : j);
      for (const p of towns) { const has = hallOf(p, next.id), want = ids.has(p.id); if (want && !has) foundHall(doc, p, next, at && p === at.poi ? at.spot : null); if (!want && has) closeHall(p, next.id); }
    });
    guildsChanged(); jobsChanged(); if (at) { const s = hallOf(at.poi, next.id); if (s) return openHall(at.poi, next.id); } openGuild(next.id); toast(`${next.name} has ${ids.size} hall${ids.size === 1 ? '' : 's'}`); };
    ids.size > 5 ? busy(go, 'Opening guild halls') : go();   // laying out many towns takes a moment
  });
  const count = () => { $('[data-count]', d).textContent = `${$$('[name=hall]:checked', d).length} of ${towns.length}`; }; count(); d.onchange = e => {
    if (e.target.name === 'kind') { const n = $('[name=name]', d), w = $('[name=what]', d), k = GUILDS[e.target.value], stock = i => q => !q || Object.values(GUILDS).some(x => x[i] === q); if (stock(0)(n.value)) n.value = k[0]; if (stock(2)(w.value)) w.value = k[2]; } count();
  };
  $('[data-mix]', d).onclick = () => { const ids = mixTowns(guildLoad(g.id)); $$('[name=hall]', d).forEach(e => { e.checked = ids.has(e.value); }); count(); };
  $$('[data-all]', d).forEach(b => b.onclick = () => { $$('[name=hall]', d).forEach(e => { e.checked = +e.dataset.rank <= +b.dataset.all; }); count(); });
}
// one building, or anywhere in one town: which guild is it?
function addHall(poi, spot) {
  const l = (world.doc.guilds || []).filter(g => !hallOf(poi, g.id)); if (!l.length) return editGuild(null, { poi, spot });
  dialog(`<h2>Guild hall in ${esc(poi.name)}</h2><label>Which guild?<select name="g">${l.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join('')}<option value="">A new guild</option></select></label>${dlgEnd('Open a hall')}`, v => {
    if (!v.g) { setTimeout(() => editGuild(null, { poi, spot }), 0); return; } const g = guildById(v.g); change(d => foundHall(d, poi, g, spot)); guildsChanged(); openHall(poi, g.id); toast(`${g.name} now has a hall in ${poi.name}`);
  });
}
function openHall(p, gid) { const ref = hallOf(p, gid); ref === 'm-guild' ? openTown(p, null, true, ref) : openTown(p, ref, true); }
function guildsChanged() { if ($('#forge') && !$('#forge').hidden && !facs && !terr) { const e = $('#forge .guilds'); if (e) e.outerHTML = guildsHtml(); } }
function openGuild(gid) {
  const g = guildById(gid); if (!g) return; map.sel = map.selShop = null; const halls = hallsOf(gid);
  const e = panel(`<div class="head"><span class="badge">${svg('person', 26)}</span><div><h2>${esc(g.name)}</h2><p>${esc(GUILDS[g.kind][1])}</p></div><button class="btn icon bare" data-x aria-label="Close details">${svg('close')}</button></div><div class="scroll">${g.secret && !PLAYER ? `<span class="tag">${svg('hide', 14)} Hidden from players</span>` : ''}<p>${esc(g.what)}.</p>${PLAYER || !g.notes ? '' : `<h3>Storyteller notes</h3><p class="notes">${esc(g.notes)}</p>`}
  ${fameBox('g:' + gid)}${jobsBox('guild|' + gid)}<h3>Halls</h3>${halls.length ? `<div class="facs">${halls.map(p => `<button data-hall="${gid}" data-town="${p.id}"><b>${esc(p.name)}</b><span>${esc(TOWN_KINDS[p.kind].label)}</span></button>`).join('')}</div>` : '<p class="note">No halls yet. Choose Edit to pick towns.</p>'}
  ${PLAYER ? '' : g.lone ? `<div class="acts"><button class="btn" data-g="grow">${svg('plus', 18)}Give it halls in other towns</button></div>` : `<div class="acts"><button class="btn" data-g="edit">${svg('edit', 18)}Edit</button><button class="btn" data-g="del">${svg('trash', 18)}Delete</button></div>`}</div>`);
  e.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if (b.hasAttribute('data-x')) return closeInfo(); if (guildClick(b)) return; if (b.dataset.g === 'edit') editGuild(g); if (b.dataset.g === 'grow') editGuild(null, null, g);
    if (b.dataset.g === 'del') { change(d => { d.pois.forEach(p => closeHall(p, gid)); d.guilds = d.guilds.filter(q => q.id !== gid); if (d.jobs) d.jobs = d.jobs.filter(j => j.guild !== gid); }); guildsChanged(); closeInfo(); toast(`${g.name} and its halls are gone. Undo brings them back.`); } };
}
// in a hall's details: the guild it belongs to, and where else it is
function guildLinks(gid, poi) {
  const g = feat('guilds') && gid && guildById(gid); if (!g) return ''; const l = hallsOf(gid).filter(p => p !== poi);
  return `<p>${l.length ? `Also has a hall in ${l.slice(0, 4).map(p => `<button class="btn small" data-hall="${gid}" data-town="${p.id}">${esc(p.name)}</button>`).join(' ')}${l.length > 4 ? ` and ${l.length - 4} more` : ''}.` : 'This is its only hall.'}</p><div class="acts"><button class="btn small" data-guild="${gid}">About the guild</button></div>${jobsBox(`hall|${gid}|${poi.id}`)}`;
}
function guildClick(b) {
  if (jobClick(b)) return true;
  if (b.dataset.guild) { openGuild(b.dataset.guild); return true; }
  if (b.dataset.hall) { const p = world.byId.get(b.dataset.town), ref = p && hallOf(p, b.dataset.hall); if (ref) { openHall(p, b.dataset.hall); const s = siteOf(world, p, ref); if (s) map.flyTo(s.x, s.y, 900); } return true; }
  if (b.dataset.mixguilds != null) { mixGuilds(); return true; }
  if (b.dataset.newguild != null) { editGuild(null); return true; } return false;
}
// saying exactly which capitals have a hall means laying out every one of them, so the list does not
const shownGuilds = () => [...(world.towns.some(p => wantsAdv(world, p)) ? [ADV_GUILD] : []), ...(world.doc.guilds || [])];
const guildsHtml = () => `<div class="guilds" data-feat="guilds"><h3>Guilds</h3><p class="note">A guild can have halls in many towns.</p>${shownGuilds().length ? `<div class="facs">${shownGuilds().map(g => { const n = g.id === ADV ? 0 : hallsOf(g.id).length; return `<button data-guild="${g.id}"><b>${esc(g.name)}</b><span>${g.id === ADV ? 'In capitals' : `${n} hall${n === 1 ? '' : 's'}`}</span></button>`; }).join('')}</div>` : ''}<button class="btn wide" data-newguild>${svg('plus', 18)}Add a guild</button>${(world.doc.guilds || []).length > 1 ? `<button class="btn wide" data-mixguilds>${svg('dice', 18)}Mix guilds between towns</button>` : ''}${jobsBox('log')}</div>`;
// for player copies: a hidden guild leaves no trace, and nobody gets the notes
function hideGuilds(d) {
  if (!d.guilds) return; for (const g of d.guilds) if (g.secret) for (const p of d.pois) { if (g.kind === 'adventurers' && (p.guildMark === g.id || (p.extraShops || []).some(s => s.guild === g.id))) p.noAdv = true; for (const s of p.extraShops || []) if (s.guild === g.id && p.insides) delete p.insides[s.id]; if (p.guildMark === g.id) p.quietHall = true; closeHall(p, g.id); }
  d.guilds = d.guilds.filter(g => !g.secret); d.guilds.forEach(g => { delete g.notes; });
}
