// ---------- talk to anyone: every townsperson has a rumor, a want and a secret ----------
// Made up from the person and the town, so they are the same on every visit. Rumors and wants mostly lead to real places.
// doc.folk keeps only those the party has dealt with: { "town|who": { n: name, j: work, S: what they said, r: told, w: agreed to help, s: found out } }
// {p} a place, {t} another town, {n} somebody else, {h} this town. Wants are written like the jobs in 09-jobs.js
const FOLK_HELLO = L('Do I know you? No. Then sit, before my break is over.|You are not from here. Your boots are too good, or too bad.|If this is about the goat, I have already apologized.|Finally, somebody new. Everyone here has heard all my stories.|Keep your voice down. Or do not. I am past caring.|You have the look of people who fix things. Or break them.|I will talk, but I am going to keep working while I do.|Is it still raining out there? It is always raining when I ask.|Whatever they told you about me, it was only the once.|Buy me something warm and I will tell you anything.|Oh, thank goodness. I thought you were my brother-in-law.|Make it quick. No, take your time. I am not busy at all.');
const FOLK_RUMOR = {
  place: L('My cousin went to {p} and came home rich. He will not say how, and he will not go near a mirror.|There are lights at {p} again. Three nights now, and always the same number of them.|They say whoever holds {p} has been buying rope. A great deal of rope.|A peddler swears the door at {p} was open last week, with fresh footprints going in and none coming out.|Nobody hunts near {p} any more. The animals left first, and we took the hint.|The old song about {p} is not a song. It is directions.|Somebody is paying good coin for anything brought out of {p}. They do not ask how you got it.|I heard singing from {p}. Nice voice. No words I ever learned.'),
  town: L('In {t} they are hiring guards and will not say what for.|The bridge toll in {t} is a swindle. Ask for the old price and watch them blush.|A stranger came through on the way to {t} with a cage under a cloth. The cloth was moving.|They say half the council in {t} has the same tailor, the same debt and the same dream.'),
  loose: L('The well tasted of iron last week. Everyone who drank from it slept until noon.|Somebody is leaving flowers on every doorstep but one.|The night watch has a new member. None of the others remember hiring them.|There is a coin going around with a face nobody knows. It always comes back to you.')
};
const FOLK_TRUTH = L('True, every word.|True, as far as it goes. The worst part is missing.|Half true. The danger is real, but it is not what they think.|Half true. It happened, but years ago.|They believe it, but somebody made it up to keep people away.|True, and they are sorry they mentioned it.');
const FOLK_WANT = {
  place: L('Bring back what I left at {p}: I dropped my grandmother\'s ring at {p}, running. I was right to run. I would still like the ring.@item a plain gold ring, worn thin|Find out what happened to {n}: {n} went to {p} on a dare, and it was my dare. Please look.@who scared, hungry and swearing never to take a dare again|Put flowers at {p}: Somebody I loved is at {p}. I am too old for the walk. Leave these where the light falls.|Fetch a stone from {p}: I need one stone from {p}, about so big. Do not ask, and do not let it get wet.@item a grey stone, about so big, and faintly warm|See if the road past {p} is safe: My daughter comes home that way next week. Go and look at {p}, and tell me she will be fine.|Bring me proof about {p}: I said there is a monster at {p} and they laughed. Bring me a claw, a tooth, anything.'),
  town: L('Take a letter to {t}: {n} in {t} should have had this ten years ago. Put it in their hand, not under the door.|Settle a debt in {t}: I owe {n} in {t} more than coin. Take them this box and say I remembered.|Bring news from {t}: My son went to work in {t} and stopped writing. Ask for {n}. Tell him the dog is well.|Find me a buyer in {t}: I have one good thing left to sell. {n} in {t} will know what it is worth.')
};
const FOLK_THANKS = L('a jar of honey and a hug|a coat that was made for somebody taller|a lucky coin with a hole in it|a recipe nobody else has|a small knife, very sharp|a promise, and they keep their promises');
const FOLK_SECRET = {
  place: L('Knows a way into {p} that nobody guards.|Hid something at {p} years ago and is afraid to go back for it.|Sells food to whoever lives at {p}, and is paid in very old coins.|Was the only one to come home from {p}, and has never told anyone why.|Is not from {h} at all. They walked out of {p} one morning with no memory.'),
  hidden: L('Has been to {p}, which is on nobody\'s map, and can point to it.|Keeps a sketch of the way to {p} sewn into a coat.')
};
const FOLK_WORK = L('a carter|a washerwoman|a rat catcher|a lamplighter|a street cook|a retired soldier|a fishmonger\'s helper|a midwife|a chimney sweep|a gravedigger|a rope maker|a night watchman|a peddler|a dog walker|a letter carrier|a roof mender|a street musician|a gambler down on their luck|a student who should be in class|a pilgrim passing through');
const canChat = () => feat('talk') && !PLAYER;

// who is this? Shopkeepers, the heads of big buildings, people at home, or somebody in the street ("st" and a number)
function whoIs(p, ref) {
  const key = p.id + '|' + ref, th = world.doc.params.theme; if (ref.startsWith('st')) { const r = makeRng(p.seed + hashStr(key)), who = person(th, r, p); return { key, town: p, name: who.name, folk: who.folk, job: r.pick(FOLK_WORK), trait: r.pick(COMMON_TRAITS) }; }
  if (ref === 'speaker') { const f = townFacts(world, p); return { key, town: p, name: f.speaker, folk: f.speakerFolk, job: `speaks for ${p.name}` }; }
  const C = getCity(world, p), s = C.shops.find(q => q.id === ref); if (s) return { key, town: p, name: s.owner, folk: s.folk, job: `runs ${s.name}`, trait: s.trait, secret: s.secret };
  const k = C.marks.find(q => q.id === ref); if (k) { const [name, folk] = k.keeper.split(', '); return { key, town: p, name, folk, job: `${k.role.toLowerCase()} at ${k.name}` }; }
  const h = C.homes.find(q => q.id === ref); return h && h.who ? { key: `${key}|${hashStr(h.who.name)}`, town: p, ...h.who } : null;
}
// the person behind a marker on an encounter map
function whoToken(t) {
  const p = dun.poi, town = p.inside ? world.byId.get(p.of.id) : nearestTown(world.doc, p.x, p.y); if (!town) return null;
  if (p.inside) { const s = sellerOf(t); if (t.keeper || s && !t.stall) { const w = whoIs(town, p.ref); if (w) return { ...w, tok: t.id }; } if (s) return { key: town.id + '|' + s.id, town, name: s.owner, folk: s.folk, job: `sells ${s.sells} at ${s.name}`, tok: t.id }; }
  const key = `${town.id}|${p.inside ? p.ref : p.id}|${dun.level}|${t.named ? t.name : t.id}`, r = makeRng(hashStr(key) + town.seed), who = t.named ? t : person(world.doc.params.theme, r, town);
  return { key, town, name: who.name, folk: t.folk || who.folk, job: t.named ? t.note.replace(/^.*?, .*?, /, '') : `${an(t.name.toLowerCase())} at ${p.name}`, trait: r.pick(COMMON_TRAITS), tok: t.id };
}
// what they have to say
function soulOf(w) {
  const { town, key } = w, r = makeRng(hashStr('soul' + key) + town.seed), th = world.doc.params.theme, near = (ok, far) => world.doc.pois.filter(q => q !== town && !gone(q) && ok(q)).map(q => ({ q, d: dist(q.x, q.y, town.x, town.y) * (.5 + hash01(hashStr(key), hashStr(q.id) % 9973, 3)) })).filter(o => o.d < far).sort((a, b) => a.d - b.d).map(o => o.q);
  const spots = near(q => PLACE_KINDS[q.kind] && !isRoad(q.kind) && !q.secret, 240), towns = near(q => isTown(q.kind) && !q.secret && !q.ruined, 420), hid = near(q => PLACE_KINDS[q.kind] && !isRoad(q.kind) && q.secret, 160), other = person(th, r).name, low = s => s.replace(/^The /, 'the ');
  const put = (s, q) => s.replace(/\{(\w)\}/g, (_, k, i) => { const v = k === 'h' ? town.name : k === 'n' ? other : q ? q.name : ''; return i && !/[.:] $/.test(s.slice(0, i)) ? low(v) : v; });
  const a = r(), b = r(), c = r(), rumor = {}, want = {}, secret = {}, [s1, s2, s3] = [spots[0], spots[r.int(0, Math.min(2, Math.max(0, spots.length - 1)))], spots[1] || spots[0]];
  const place = a < .62 && s1, trip = !place && a < .85 && towns[0]; rumor.at = place ? s1.id : trip ? towns[0].id : null; rumor.text = put(r.pick(FOLK_RUMOR[place ? 'place' : trip ? 'town' : 'loose']), place || trip); rumor.truth = r.pick(FOLK_TRUTH);
  const go = b < .66 && s2 || towns[Math.min(1, towns.length - 1)] || s2, far = go && isTown(go.kind), lv = (world.doc.party || { level: 3 }).level, pay = r.chance(.35) ? r.pick(FOLK_THANKS) : `${(2 + lv) * r.int(2, 6)} ${coinNow()}`;
  if (go) { const [line, add] = r.pick(FOLK_WANT[far ? 'town' : 'place']).split('@'), [title, say] = put(line, go).split(/: (.*)/s); Object.assign(want, { at: go.id, title, text: say, pay, add: add ? jobAdd(add, { name: other, folk: r.pick(THEMES[th].folk) }) : null }); }
  if (w.secret) secret.text = w.secret; else if (hid[0] && c < .5) { secret.text = put(r.pick(FOLK_SECRET.hidden), hid[0]); secret.at = hid[0].id; secret.hidden = 1; } else if (s3 && c < .8) { secret.text = put(r.pick(FOLK_SECRET.place), s3); secret.at = s3.id; } else secret.text = r.pick(COMMON_SECRETS);
  return { hello: r.pick(FOLK_HELLO), rumor, want, secret };
}
const folkJob = key => jobList().find(j => j.id === 'folk/' + key);
function talkDialog(w) {
  if (!canChat()) return; const d = $('#dlg'), S = ((world.doc.folk || {})[w.key] || {}).S || soulOf(w), quick = { light: true, soft: true }, where = id => { const q = id && world.byId.get(id); return q ? `${Math.max(1, Math.round(dist(q.x, q.y, w.town.x, w.town.y)))} miles ${compass(q.x - w.town.x, q.y - w.town.y)} of ${w.town.name}` : ''; };
  const know = more => change(doc => { const was = (doc.folk || {})[w.key]; doc.folk = { ...(doc.folk || {}), [w.key]: { ...(was || {}), S, n: w.name, j: w.job || '', ...more } }; tell('met', '', { key: 'met|' + w.key, w: `${w.name}${w.job ? `, ${/^(runs|sells|speaks) /.test(w.job) ? 'who ' : ''}${w.job}` : ''}${(w.job || '').includes(w.town.name) || / at /.test(w.job || '') ? '' : ` in ${w.town.name}`}` });
    if (more.r) { const q = S.rumor.at && world.byId.get(S.rumor.at); tell('heard', `they heard talk of ${q ? q.name.replace(/^The /, 'the ') : 'odd things in ' + w.town.name}`, { key: 'heard|' + w.key }); if (q && misty() && !heardOf(doc).has(q.id) && !seenAt(q.x, q.y)) doc.rumors = [...(doc.rumors || []), q.id]; }
    if (more.s) { tell('did', `learned a secret about ${w.name}`, { key: 'secret|' + w.key }); const q = S.secret.hidden && world.byId.get(S.secret.at); if (q && q.secret) q.secret = false; }
  }, S.secret.hidden && more.s ? { soft: true } : quick);
  const draw = () => {
    const k = (world.doc.folk || {})[w.key] || {}, j = folkJob(w.key), on = j && j.state, map_ = id => id ? `<button type="button" class="btn small" data-t="go" data-id="${id}">Show on map</button>` : '', job = w.job ? /^(runs|sells|speaks) /.test(w.job) ? `, who ${w.job}` : `, ${w.job}` : '';
    d.innerHTML = `<form method="dialog" class="ledger talk"><div class="talkhead"><canvas width="112" height="112" aria-hidden="true"></canvas><div><h2>${esc(w.name)}</h2><p>${esc(cap1(w.folk || ''))}${esc(job)}.${w.trait ? ` ${esc(w.name.split(' ')[0])} ${esc(w.trait)}.` : ''}</p></div></div><p class="say">“${esc(S.hello)}”</p>
    <section><h3>A rumor</h3><p>“${esc(S.rumor.text)}”</p><p class="secret"><b>Only you know:</b> ${esc(S.rumor.truth)}${S.rumor.at ? ` ${esc(cap1(where(S.rumor.at)))}.` : ''}</p><div class="acts">${k.r ? '<span class="tag">The party has heard this</span>' : `<button type="button" class="btn small solid" data-t="r">Tell the party</button>`}${map_(S.rumor.at)}</div></section>
    ${S.want.at ? `<section><h3>A want: ${esc(S.want.title.replace(/^./, c => c.toLowerCase()))}</h3><p>“${esc(S.want.text)}”</p><p class="note">${esc(cap1(where(S.want.at)))}. Offers ${esc(S.want.pay)}.</p><div class="acts">${on === 'taken' ? '<span class="tag">The party is on it</span><button type="button" class="btn small solid" data-t="done">Mark as done</button>' : on === 'done' ? '<span class="tag">Done, with thanks</span>' : feat('jobs') ? '<button type="button" class="btn small solid" data-t="w">Party agrees to help</button>' : ''}${map_(S.want.at)}</div></section>` : ''}
    <section><h3>A secret</h3><p class="secret">${esc(S.secret.text)}${S.secret.at ? ` ${esc(cap1(where(S.secret.at)))}.` : ''}</p><div class="acts">${k.s ? '<span class="tag">The party knows</span>' : `<button type="button" class="btn small" data-t="s">${S.secret.hidden ? 'They find out, and it goes on the map' : 'They find out'}</button>`}${map_(S.secret.at)}</div></section>
    <div class="end">${typeof castBtns === 'function' ? castBtns(w) : ''}${w.tok ? '<button type="button" class="btn" data-t="move">Move them</button>' : ''}${w.tok && sellerOf(dun.tokens.find(t => t.id === w.tok)) ? '<button type="button" class="btn" data-t="shop">See what they sell</button>' : ''}<button class="btn solid">Done</button></div></form>`;
    const c = $('canvas', d), t = w.tok && dun.tokens.find(q => q.id === w.tok); drawFace(c.getContext('2d'), 56, 56, 54, w.folk, t && t.face || (w.face != null ? w.face : hashStr(w.name))); $('.talk', d).onclick = act;
  };
  const act = e => {
    const b = e.target.closest('[data-t]'); if (!b) return; const a = b.dataset.t; if (a === 'r') { know({ r: 1 }); draw(); } if (a === 's') { know({ s: 1 }); draw(); }
    if (a === 'w') { const W = S.want; know({ w: 1 }); setJob({ id: 'folk/' + w.key, guild: '', town: w.town.id, from: w.name, title: W.title, say: W.text, pay: W.pay, catch: '', at: W.at, ref: null, ...(W.add ? { add: W.add } : {}), state: 'taken' }, {}); draw(); }
    if (a === 'done') { finishJob(folkJob(w.key)); draw(); }
    if (a === 'move') { d.close(); dun.held = w.tok; dunDraw(); toast('Now tap a square to move them there'); } if (a === 'shop') { d.close(); openShop(dun.shop.town, sellerOf(dun.tokens.find(t => t.id === w.tok))); }
    if (a === 'go') { const q = world.byId.get(b.dataset.id); d.close(); if (!$('#dun').hidden) closeDungeon(); openPoi(q); isTown(q.kind) ? visit(q) : map.flyTo(q.x, q.y, 14); }
  };
  draw(); if (!d.open) d.showModal();
}
const chatBtn = (poi, ref, text = 'Talk to them') => canChat() && !poi.ruined ? `<button class="btn small" data-chat="${esc(poi.id)}|${esc(ref)}">${svg('person', 15)}${text}</button>` : '';
// in a town's details: somebody new, and everyone the party has met there
function folkBox(poi) {
  if (!canChat() || poi.ruined) return ''; const had = Object.entries(world.doc.folk || {}).filter(([k]) => k.startsWith(poi.id + '|')).map(([k, v]) => [k.slice(poi.id.length + 1), v]), n = had.filter(q => q[0].startsWith('st')).length;
  return `<div class="acts">${chatBtn(poi, 'st' + (n + 1 + hashStr(poi.id) % 90), 'Meet someone in the street')}</div>${had.length ? `<h3>People the party has met here</h3><ul class="why">${had.map(([ref, v]) => `<li><b>${esc(v.n)}</b> ${esc(v.j)} ${ref.includes('|') || !whoIs(poi, ref) ? '' : chatBtn(poi, ref, 'Talk again')}</li>`).join('')}</ul>` : ''}`;
}
