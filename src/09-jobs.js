// ---------- jobs: every guild hall has a board of work at real places on the map ----------
// Boards are made up from the hall, the guild and the places nearby, so they need no saving. doc.jobs holds only the jobs
// somebody touched: { id, guild, town, title, say, pay, catch, at, ref, state }, where at is a place's id, ref a building
// in it, and state is open, taken, done or gone. poi.jobRound counts how often a hall's board was replaced.
// after an @: what the job puts at the place while the party has it. @who: somebody to find, @item: a thing to find, @foe: a beast. Inside a
// building also @crowd:3 for several people, and @foe:gang, @foe:strange, @foe:made or @foe:beast for who makes the trouble
// {p} the place, {t} another town, {b} a building in town, {n} somebody's name
const JOB_LINES = {
  adventurers: { like: '', place: L('Explore {p}: Nobody has a map of {p} worth trusting. Go and look, and come back with one.|Bring back proof from {p}: A member swears there is treasure at {p}. Settle the bet, and keep what you can carry.|Find {n}: {n} set out for {p} and is overdue. Bring them home, or at least bring news.@who hurt, hungry and very glad to see anyone'), trip: L('Escort {n} to {t}: {n} has to reach our hall in {t} and does not travel well alone.'), town: L('Noises at {b}: Something is moving about at {b} after dark. Find out what, politely.@foe:strange') },
  mages: { like: 'tower|portal|stones|crypt|temple', place: L('Study the magic at {p}: Our instruments all point toward {p}. Take notes, touch nothing, and count your fingers after.|Recover a book from {p}: A volume we lent out long ago has turned up at {p}. The fines alone are worth the trip.@item the overdue library book the guild asked for|Quiet the wards at {p}: Old spells at {p} are coming loose. Set these four chalk marks, then leave quickly.'), trip: L('Carry a sealed box to {t}: Our hall in {t} expects this box. Do not open it, tilt it or answer it.'), town: L('Examine a curio at {b}: Something at {b} hums at night. Learn whether it is magic or plumbing.@item the curio, which hums back if anyone hums at it') },
  warriors: { like: 'camp|lair|battlefield|dungeon', place: L('Clear out {p}: Whatever holds {p} has been raiding travelers. Make it stop.|Win back our banner at {p}: We lost a banner at {p}, and our pride with it. Bring it home.@item the guild\'s lost banner, folded and only a little burnt|Scout {p}: Count who is at {p}, see how they are armed, and come back alive to tell us.'), trip: L('Guard the pay chest to {t}: Wages for our hall in {t}. Everyone knows the date, so expect company.'), town: L('Stand guard at {b}: Trouble is expected at {b}. Look large and stay sober.@foe:gang') },
  thieves: { like: 'crypt|dungeon|tower|wreck', place: L('Lift a trinket from {p}: There is a small, ugly statue at {p}. A buyer wants it, and does not want to be asked why.@item the small, ugly statue the guild has a buyer for|Empty the stash at {p}: An old partner hid our savings at {p} and then forgot us. Remind them.@item the guild\'s hidden savings, in a bag marked TURNIPS|Learn the way into {p}: Find us a second way into {p}. The front door is for guests.'), trip: L('Take a letter to {t}: Put this in the right hand at our hall in {t}. The wrong hand has a ring on it.'), town: L('Return something to {b}: This was taken from {b} by mistake. Put it back before anyone notices.@who on watch since the theft, and checking every bag') },
  merchants: { like: 'mine|wreck|camp|cave', place: L('Recover lost goods from {p}: A shipment of ours ended up at {p}. We are paid by the crate, and so are you.@item the guild\'s lost shipment, still sealed|See if {p} is worth the money: We may invest in {p}. Find out what lives there first.|Bargain at {p}: Someone at {p} is holding our driver. Offer coin first, please.@who the guild\'s driver, held here until somebody pays'), trip: L('Bring a wagon to {t}: Fine goods for our hall in {t}. They count the bottles on arrival.'), town: L('Check the books at {b}: The numbers from {b} are too good. Have a quiet look around.@item a second set of account books, with the real numbers in them') },
  healers: { like: 'temple|crypt|battlefield|cave', place: L('Gather herbs near {p}: Silverleaf grows only around {p}. Bring a basket, and something sharp.|Find the source of the fever at {p}: Everyone who fell ill had passed {p}. Find out what they touched.|Tend the wounded at {p}: There are people at {p} who cannot walk home. Bring bandages and a stretcher.@who badly hurt and unable to walk home'), trip: L('Rush medicine to {t}: Our hall in {t} has run out, and this will spoil within the week.'), town: L('Visit the sick at {b}: Three people at {b} woke with the same dream and the same cough.@crowd:3 patient, pale, coughing and still half in the dream') },
  rangers: { like: 'lair|cave|camp|stones', place: L('Track a beast to {p}: The trail leads to {p}. Drive it off if you can. End it if you must.@foe|Mark a safe path to {p}: Travelers keep getting lost near {p}. Blaze a trail they can follow.|Watch {p} for a night: The animals have all left {p}. Sit up there one night and tell us why.'), trip: L('Guide {n} to {t}: {n} is bound for {t} and cannot tell north from lunch.'), town: L('Catch what got loose at {b}: It is small, fast and somewhere inside {b}. Bring gloves.@foe:beast') },
  artificers: { like: 'mine|ruin|tower|portal', place: L('Salvage parts from {p}: There is old machinery at {p}. Bring back anything with teeth on it.|Test a device at {p}: Switch this on at {p}, stand well back, and write down the color.|Repair the works at {p}: Something at {p} is still running after all these years. Stop it, gently.'), trip: L('Deliver a prototype to {t}: Our hall in {t} is waiting. Keep it upright, and dry, and calm.'), town: L('Fix the trouble at {b}: We installed something at {b} last month. It has opinions now.@foe:made') },
  bards: { like: 'stones|ruin|battlefield|temple', place: L('Learn the true story of {p}: The song about {p} has a verse missing. Find out how it ends.|Fetch an instrument from {p}: A famous fiddle was left at {p}. It plays by itself, so follow the sound.@item the famous fiddle, humming to itself|Witness {p}: We need someone to see {p} with their own eyes and describe it well.'), trip: L('Bring {n} to {t}: {n} sings in {t} in a few days and is hiding from an admirer.'), town: L('Fill the room at {b}: There is a performance at {b}, and nobody is coming. Fix that.@who tuning up for an empty room') },
  assassins: { like: 'camp|lair|tower|dungeon', place: L('A message for {p}: Leave this black feather where the leader at {p} sleeps. Nothing more.|End the trouble at {p}: The one who commands {p} has broken our rules. You may choose the hour.|Get our member out of {p}: One of ours is held at {p}. No noise and no witnesses, if possible.@who a member of the guild, locked up and keeping quiet'), trip: L('Carry a contract to {t}: Our hall in {t} must read this, then burn it. Watch them burn it.'), town: L('Watch {b}: Note who visits {b}, and when. Do nothing else.@who a regular visitor, passing notes and watching the door') },
  crafts: { like: 'mine|cave|ruin|wreck', place: L('Fetch materials from {p}: The best stone and timber come from {p}. So do the worst stories.|Recover a master\'s tools from {p}: They were left behind at {p} in a hurry. We would like them back.@item the master\'s tools, wrapped in oiled cloth|Survey {p}: Tell us whether {p} can be rebuilt, and what is living in it.'), trip: L('Deliver a masterpiece to {t}: It is for our hall in {t}. One scratch and it is yours to pay for.'), town: L('Inspect the work at {b}: Someone at {b} is using our seal on shoddy goods. Find out who.@who hiding a copied seal and hoping nobody asks') },
  other: { like: '', place: L('Look into {p}: Members are worried about {p}. Go and see whether they should be.|Fetch something from {p}: One of ours left a box at {p}. They would rather not go back.@item the box a guild member left behind'), trip: L('Take word to {t}: Our hall in {t} needs to hear this from a person, not a letter.'), town: L('Help out at {b}: They are friends of ours at {b}, and they are short of hands.@who rushed off their feet and very glad of the help') }
};
// jobs about something new: [kind of place, job, where the missing person is found]. The place goes on the map when the party
// takes the job, and is an ordinary place from then on. {h} is the town that posted it, {n} the missing person
const JOB_NEW = {
  raid: ['camp', 'Rescue {n}: {n} was carried off on the way to {h}. An armed band is camped out there somewhere. Bring {n} back alive.', 'tied up, unharmed and extremely annoyed'],
  ambush: ['ambush', 'Stop the ambushes near {h}: Three carts were robbed this week at the same bend in the road. Go and be the fourth, but better armed.'],
  toll: ['toll', 'Clear the road to {h}: Somebody has put a barrier across the road and is charging whatever they like. Have it gone by the next market day.'],
  hunt: ['lair', 'Hunt the beast near {h}: Something large has taken nine sheep and one very brave dog. Follow the tracks to its den and end it.'],
  lost: ['cave', 'Find {n}: {n} went to look at a cave outside {h} and has not come back. Take rope, and food for one more.', 'hurt, hungry and very glad to see anyone'],
  cart: ['beast', 'Look for {n}\'s cart: {n} should have reached {h} two days ago. A horse came back alone, with claw marks on the saddle.', 'hiding under the cart and afraid to breathe'],
  relic: ['ruin', 'Search the ruin near {h}: A storm brought down a hillside, and there are old walls behind it. Get there before everyone else does.'],
  unrest: ['crypt', 'Quiet the graves near {h}: People hear digging at night, and it is coming from below. Find the crypt and see that everyone in it stays put.'],
  mine: ['mine', 'Dig out {n}: The mine outside {h} has gone silent, and {n} was on the last shift. Whatever they dug into is still down there.', 'trapped behind a rockfall, and tapping on the wall'],
  stones: ['stones', 'Lights at the stones near {h}: Old stones are glowing, and something has come to stand among them. Send it back or move it on.']
};
const NEW_FOR = { adventurers: 'raid|lost|hunt|relic', mages: 'stones|relic|lost', warriors: 'raid|ambush|toll|hunt', thieves: 'toll|relic|raid', merchants: 'ambush|toll|cart|mine', healers: 'unrest|cart|lost', rangers: 'hunt|lost|cart', artificers: 'mine|relic|stones', bards: 'raid|stones|lost', assassins: 'raid|ambush|relic', crafts: 'mine|ambush|cart', other: 'ambush|hunt|lost' };
const JOB_ROAD = L('Deal with the trouble on the road: {p}. Our people travel that road, so make it safe again.|Reopen the road: {p} is keeping our members at home. Settle it with words or without.');
const JOB_CATCH = L('The guild already sent someone, and has not mentioned it.|A rival guild has been hired to do the same thing.|The person who posted this does not want it to succeed.|The reward is real, but it belongs to somebody else.|The guildmaster has a personal reason for asking.|It is a test: someone is watching how the party behaves.|The danger is smaller than they say, and the prize is larger.|Someone there would pay double for the party to walk away.|The job is easy. Getting home again is not.|What they ask for is not what they really want.');
const JOB_EXTRA = L('and a favor owed|and free membership for a year|and a bed at any of our halls|and first pick of the next job|and a letter of introduction');
const jobList = () => world.doc.jobs || [], takenJobs = () => jobList().filter(j => j.state === 'taken'), jobPlace = j => j.at && world.byId.get(j.at);

// what hangs on a hall's board now: the storyteller's own jobs first, then made-up ones nobody has touched
function boardOf(p, gid) {
  const g = guildById(gid), mine = jobList().filter(j => j.guild === gid && j.town === p.id), open = mine.filter(j => j.state === 'open'); if (!g || p.ruined || !standing('g:' + gid)) return open; const fair = FAME_PAY[standing('g:' + gid)];
  const round = (p.jobRound || {})[gid] || 0, r = makeRng(p.seed + hashStr(gid + ':' + round)), set = JOB_LINES[g.kind], like = L(set.like), theme = world.doc.params.theme, coin = THEMES[theme].coin, catches = r.some(JOB_CATCH, 6), lv = world.doc.payLevel || (world.doc.party || { level: 3 }).level, out = [];
  const add = (whole, at, ref, words, far) => {
    const [line, more] = whole.split('@');
    const n = out.length, who = person(theme, r), put = s => s.replace(/\{(\w)\}/g, (_, k, i) => { const w = k === 'n' ? who.name : words[k]; return i && !/[.:] $/.test(s.slice(0, i)) ? w.replace(/^The /, 'the ') : w; }), [title, say] = line.split(/: (.*)/s), base = (2 + lv) * r.int(2, 5) * 5 * (far > 120 ? 1.5 : ref ? .5 : 1), extra = r.chance(.35) ? ' ' + r.pick(JOB_EXTRA) : '';
    out.push({ id: [gid, p.id, round, n].join('/'), guild: gid, town: p.id, title: put(title), say: cap1(put(say)), pay: `${Math.max(5, Math.round(base * fair / 5) * 5)} ${coin}${extra}`, catch: catches[n], at, ref, ...(more ? { add: jobAdd(more, who, theme, lv, p.seed + n) } : {}), state: 'open' });
  };
  // places within a few days' travel. The guild's favorite sorts of place feel nearer, and so does a kind not used yet
  const near = world.doc.pois.filter(q => PLACE_KINDS[q.kind] && !q.secret).map(q => ({ q, d: dist(q.x, q.y, p.x, p.y) })).filter(o => o.d < 380).map(o => ({ ...o, w: o.d * r.range(.4, 1.6) - (like.includes(o.q.kind) ? 110 : 0) })).sort((a, b) => a.w - b.w), kinds = new Set(), lines = r.shuffle(set.place.slice());
  for (let k = 0; k < 3 && near.length; k++) { let i = near.findIndex(o => !kinds.has(o.q.kind)); if (i < 0) i = 0; const { q, d } = near.splice(i, 1)[0]; kinds.add(q.kind); add(isRoad(q.kind) ? r.pick(JOB_ROAD) : lines[k % lines.length], q.id, null, { p: q.name }, d); }
  const other = world.towns.filter(q => q !== p && !q.secret && !q.ruined && hallOf(q, gid)).map(q => ({ q, d: dist(q.x, q.y, p.x, p.y) })).sort((a, b) => a.d - b.d).slice(0, 4);
  if (other.length) { const o = r.pick(other); add(r.pick(set.trip), o.q.id, null, { t: o.q.name }, o.d); }
  const C = getCity(world, p), spots = [...C.marks.filter(k => k.kind !== 'guild'), ...C.shops.filter(s => !s.guild && !s.harbor && !s.yard && !s.quay)]; if (spots.length) { const b = r.pick(spots); add(r.pick(set.town), p.id, b.id, { b: b.name }, 0); }
  // and one or two about something new. These have their own random numbers, so the jobs above stay as they were
  const r2 = makeRng(p.seed + hashStr(gid + ':new:' + round)); for (const [n, key] of r2.some(L(NEW_FOR[g.kind] || NEW_FOR.other), (p.kind === 'capital' || p.kind === 'city' ? 2 : 1) + (standing('g:' + gid) > 3 ? 1 : 0)).entries()) {
    const [kind, line, found] = JOB_NEW[key], who = person(theme, r2, p), [title, say] = line.replace(/\{n\}/g, who.name).replace(/\{h\}/g, p.name).split(/: (.*)/s);
    out.push({ id: [gid, p.id, round, 'n' + n].join('/'), guild: gid, town: p.id, title, say, pay: `${Math.round((2 + lv) * r2.int(3, 6) * fair) * 5} ${coin}${r2.chance(.35) ? ' ' + r2.pick(JOB_EXTRA) : ''}`, catch: r2.pick(JOB_CATCH), at: null, make: { kind }, ...(found ? { add: jobAdd('who ' + found, who) } : {}), state: 'open' });
  }
  const had = new Set(mine.map(j => j.id)), busyAt = new Set(mine.filter(j => j.state === 'taken').map(j => j.at + (j.ref || ''))); return [...open, ...out.filter(j => !had.has(j.id) && !(j.at ? gone(world.byId.get(j.at)) : j.make && goneKind(j.make.kind)) && (!j.at || !busyAt.has(j.at + (j.ref || ''))))];
}
function jobWhere(j, from) {
  const q = jobPlace(j); if (!q) return ''; if (j.ref) return `In ${q.name}`; if (!from || from === q) return q.name; const d = Math.max(1, Math.round(dist(q.x, q.y, from.x, from.y))), n = PLACE_KINDS[q.kind] ? placeClocks(world.doc, q) : 0;
  return `About ${d} mile${d > 1 ? 's' : ''} ${compass(q.x - from.x, q.y - from.y)}${n ? `. ${LENGTHS[n]}` : ''}`;
}
function jobHtml(j, from, full, plain = PLAYER) {   // plain: as players see it
  const q = jobPlace(j), b = (act, text, solid) => `<button class="btn small${solid ? ' solid' : ''}" type="button" data-jobdo="${act}" data-id="${esc(j.id)}">${text}</button>`, g = guildById(j.guild), t = world.byId.get(j.town);
  return `<div class="job"><b>${esc(j.title)}</b>${full && g ? `<p class="note">${esc(g.name)}${t ? `, ${esc(t.name)}` : ''}</p>` : j.from ? `<p class="note">For ${esc(j.from)}${t ? `, ${esc(t.name)}` : ''}</p>` : ''}<p>${esc(j.say)}</p><p class="note">${q ? esc(jobWhere(j, from)) + '. ' : j.make && j.state === 'open' ? 'Within a few days of here. ' : ''}${j.pay ? `Pays ${esc(j.pay)}.` : ''}</p>${plain || !j.catch ? '' : `<p class="secret"><b>The catch:</b> ${esc(j.catch)}</p>`}${plain ? '' : questNote(j)}${plain || !j.make || q || j.state !== 'open' ? '' : `<p class="note">Taking this job puts a new encounter on the map.</p>`}<div class="acts">${q ? b('go', 'Show on map') : ''}${j.ref && canEnter() ? b('in', 'Look inside') : ''}${plain ? '' : j.state === 'taken' ? b('done', 'Mark as done', 1) + b('back', 'Give it up') : b('take', 'Party takes it', 1) + b('edit', 'Edit') + b('gone', 'Remove')}</div></div>`;
}
// each list redraws itself in place. key: 'hall|guild|town' or 'seen|guild|town' (the same as players see it), 'guild|guild', 'here|place' or 'log'
function jobsBox(key) {
  if (!feat('jobs')) return '';
  const [what, a, b] = key.split('|'); let html = '';
  if (what === 'hall' || what === 'seen') {
    const plain = PLAYER || what === 'seen';
    const p = world.byId.get(b), l = boardOf(p, a), mine = takenJobs().filter(j => j.guild === a && j.town === b);
    html = `<h4>Job board</h4>${mine.map(j => `<p class="tag">${svg('person', 14)} The party has this job</p>${jobHtml(j, p, false, plain)}`).join('')}${l.map(j => jobHtml(j, p, false, plain)).join('') || (mine.length ? '' : `<p class="note">${standing('g:' + a) ? 'Nothing on the board right now.' : 'This guild will not give the party any work.'}</p>`)}${plain ? '' : `<div class="acts"><button class="btn small" data-jobdo="more" data-id="${a}|${b}">${svg('dice', 16)}New jobs</button><button class="btn small" data-jobdo="write" data-id="${a}|${b}">${svg('plus', 16)}Write a job</button></div>`}`;
  }
  if (what === 'guild') { const l = takenJobs().filter(j => j.guild === a), n = jobList().filter(j => j.guild === a && j.state === 'done').length; html = `${l.length ? `<h3>The party's jobs</h3>${l.map(j => jobHtml(j, world.byId.get(j.town))).join('')}` : ''}${n ? `<p class="note">Jobs finished for this guild: ${n}.</p>` : ''}<p class="note">Each hall has its own job board. Pick a hall to see it.</p>`; }
  if (what === 'here') { const l = takenJobs().filter(j => j.at === a); html = l.length ? `<h3>The party's jobs here</h3>${l.map(j => jobHtml(j, null, true)).join('')}` : ''; }
  if (what === 'log') { const l = takenJobs(); html = l.length ? `<h3>Jobs the party has taken</h3>${l.map(j => jobHtml(j, world.byId.get(j.town), true)).join('')}` : ''; }
  return `<div class="jobs" data-jobs="${esc(key)}">${html}</div>`;
}
function jobsChanged() { for (const e of $$('[data-jobs]')) e.outerHTML = jobsBox(e.dataset.jobs); map.dirty = true; }
function findJob(id) { const j = jobList().find(q => q.id === id); if (j) return j; const [g, t] = id.split('/'), p = world.byId.get(t); return p && boardOf(p, g).find(q => q.id === id); }
// a made-up job is only written down once something happens to it
function setJob(j, with_, also) { change(d => { if (also) also(); const l = d.jobs = (d.jobs || []).slice(), i = l.findIndex(q => q.id === j.id), n = { ...j, ...with_ }; i < 0 ? l.push(n) : l[i] = n; putQuest(d, n); }, { light: true }); jobsChanged(); }
function jobClick(b) {
  const a = b.dataset.jobdo; if (!a) return false; const id = b.dataset.id;
  if (a === 'more') { const [g, t] = id.split('|'), p = world.byId.get(t); change(() => { p.jobRound = { ...(p.jobRound || {}), [g]: ((p.jobRound || {})[g] || 0) + 1 }; }, { light: true }); jobsChanged(); return true; }
  if (a === 'write') { const [g, t] = id.split('|'); editJob({ guild: g, town: t, title: '', say: '', pay: '', catch: '', state: 'open' }); return true; }
  const j = findJob(id); if (!j) return true; const q = jobPlace(j); if ($('#dlg').open) $('#dlg').close();
  if (a === 'go' && q && !$('#dun').hidden) closeDungeon();
  if (a === 'go' && q) { if (j.ref) { const s = siteOf(world, q, j.ref); if (s) { map.flyTo(s.x, s.y, 1100); j.ref[0] === 'm' ? openTown(q, null, true, j.ref) : openTown(q, j.ref, true); } } else { openPoi(q); isTown(q.kind) ? visit(q) : map.flyTo(q.x, q.y, 14); } }
  if (a === 'in' && q) enterSite(q, j.ref); if (a === 'edit') editJob(j);
  if (a === 'take' && j.make && !q) { takeNew(j); return true; }
  if (a === 'take') { setJob(j, { state: 'taken' }); toast(q ? `Job taken. ${q.name} is marked on the map${questSpot(j) ? `, and ${questName(j.add)} is there now` : ''}` : 'Job taken'); } if (a === 'back') setJob(j, { state: j.from ? 'gone' : 'open' }, () => jobDropped(j)); if (a === 'gone') { setJob(j, { state: 'gone' }); toast('Job removed. Undo brings it back.'); }
  if (a === 'done') finishJob(j); return true;
}
function finishJob(j) { setJob(j, { state: 'done' }, () => jobPaid(j)); booksChanged(); toast(j.pay ? `Job done. The party earns ${j.pay}` : 'Job done'); }
function editJob(j) {
  const p = world.byId.get(j.town), isNew = !j.id, l = world.doc.pois.filter(q => q !== p && (PLACE_KINDS[q.kind] || isTown(q.kind) || q.kind === 'custom' || q.kind === 'lighthouse')).map(q => ({ q, d: dist(q.x, q.y, p.x, p.y) })).sort((a, b) => a.d - b.d), opt = (v, t) => `<option value="${v}" ${v === (j.at || '') ? 'selected' : ''}>${esc(t)}</option>`;
  dialog(`<h2>${isNew ? 'Write a job' : 'Edit job'}</h2><label>Job<input name="title" value="${esc(j.title)}" required maxlength="100"></label><label>What they ask<textarea name="say" rows="3">${esc(j.say)}</textarea></label><label>Where<select name="at">${opt('', 'Nowhere in particular')}<optgroup label="A new encounter, made when the party takes the job">${NEW_KINDS.map(k => `<option value="new:${k}" ${j.make && !jobPlace(j) && j.make.kind === k ? 'selected' : ''}>New: ${esc(kindLabel(world.doc.params.theme, k).toLowerCase())}</option>`).join('')}</optgroup><optgroup label="On the map already">${opt(p.id, p.name + ' (here)')}${l.map(o => opt(o.q.id, `${o.q.name}, ${kindLabel(world.doc.params.theme, o.q.kind).toLowerCase()}, ${Math.max(1, Math.round(o.d))} mi${o.q.secret ? ' (hidden)' : ''}`)).join('')}</optgroup></select></label><label>Reward<input name="pay" value="${esc(j.pay)}" maxlength="120"></label><label>The catch<textarea name="catch" rows="2" placeholder="Only you see this">${esc(j.catch)}</textarea></label><p class="note">Players do not see a job at a hidden place until you reveal the place.</p>${dlgEnd(isNew ? 'Put it on the board' : 'Save changes')}`, v => {
    if (!v.title.trim()) return false; const n = { ...j, title: v.title.trim(), say: v.say.trim(), pay: v.pay.trim().replace(/\.$/, ''), catch: v.catch.trim(), at: v.at && !v.at.startsWith('new:') ? v.at : null }; if (n.at !== j.at) n.ref = null;
    if (v.at.startsWith('new:')) n.make = { ...(j.make || {}), kind: v.at.slice(4) }; else if (!n.at || n.at !== j.at) delete n.make; if (isNew) n.id = 'j' + world.doc.nextId++; setJob(n, {});
  });
}
// an exclamation mark on the map wherever the party has work to do
function drawJobMarks(v, g) {
  if (!feat('jobs')) return; const seen = new Set(); for (const j of takenJobs()) {
    const q = jobPlace(j); if (!q || gone(q) || q.secret && v.viewer || veiled(q) || seen.has(q.id + (j.ref || ''))) continue; seen.add(q.id + (j.ref || '')); let x = q.x, y = q.y, up = isTown(q.kind) ? 20 : 30;
    if (j.ref && v.s > 200) { const s = siteOf(v.world, q, j.ref); if (s) { x = s.x; y = s.y; } } const p = v.toScreen(x, y), X = p[0] + 15, Y = p[1] - up; if (X < -20 || Y < -20 || X > v.w + 20 || Y > v.h + 20) continue;
    g.save(); g.beginPath(); g.arc(X, Y, 10, 0, 7); g.fillStyle = '#f2b632'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#1d1a16'; g.stroke(); g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(X, Y - 5); g.lineTo(X, Y + 1); g.moveTo(X, Y + 5.2); g.lineTo(X, Y + 5.3); g.stroke(); g.restore();
  }
}
// for player copies: no catches, and nothing about hidden guilds, halls or places. Runs before the hidden guilds are dropped
function hideJobs(d, level) {
  const hid = new Set((d.guilds || []).filter(g => g.secret).map(g => g.id)), on = new Set(d.pois.map(p => p.id)); if (level) d.payLevel = level; if (!d.jobs) return;
  d.jobs = d.jobs.filter(j => !hid.has(j.guild) && on.has(j.town)).map(j => j.state === 'gone' || j.at && !on.has(j.at) ? { id: j.id, guild: j.guild, town: j.town, state: 'gone' } : (({ catch: _, add: _2, ...k }) => k)(j));
}
// ----- the board inside a hall -----
// which guild's hall is this building? null if it is not one
function guildInside(site) {
  if (!site.inside || site.of.ruined || PLAYER && !world.byId.get(site.of.id)) return null; const C = getCity(world, site.of), k = C.marks.find(q => q.id === site.ref) || C.shops.find(q => q.id === site.ref); return k && k.guild && guildById(k.guild) ? k.guild : null;
}
function hallBoard(site, D) {
  const guild = D.level || !feat('jobs') ? null : guildInside(site); if (!guild) return null; const it = D.items.find(i => i.t === 'board'), o = D.rooms[0];
  return { guild, town: site.of.id, x: it ? it.x + .5 : o.cx, y: it ? it.y + .5 : o.cy - 1 };
}
const onBoard = (gx, gy) => dun.board && dist(gx, gy, dun.board.x, dun.board.y) < .85;
// at the table the storyteller has the list beside the map. Without that list, the board opens as players see it
function readBoard() {
  const b = dun.board, e = $('#dun .quests'); if (e) { setDunTab('rooms'); e.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  const d = $('#dlg'); d.innerHTML = `<form method="dialog"><h2>${esc(guildById(b.guild).name)}</h2>${jobsBox(`seen|${b.guild}|${b.town}`)}<div class="end"><button class="btn solid">Close</button></div></form>`; d.onclick = ev => { const q = ev.target.closest('[data-jobdo]'); if (q) jobClick(q); }; d.showModal();
}
function drawBoardMark(g, img) {
  const b = dun.board; if (!b) return; const P = img.P, X = b.x * P + img.pad + P * .42, Y = b.y * P + img.pad - P * .62, r = P * .34;
  g.save(); g.beginPath(); g.arc(X, Y, r, 0, 7); g.fillStyle = '#f2b632'; g.fill(); g.lineWidth = P * .07; g.strokeStyle = '#1d1a16'; g.stroke(); g.lineWidth = P * .1; g.lineCap = 'round'; g.beginPath(); g.moveTo(X, Y - r * .5); g.lineTo(X, Y + r * .1); g.moveTo(X, Y + r * .52); g.lineTo(X, Y + r * .53); g.stroke(); g.restore();
}
// ----- jobs that bring their own encounter -----
const NEW_KINDS = [...new Set(Object.values(JOB_NEW).map(q => q[0]))];
// somewhere on dry land a day or two from the hall, clear of other places. Trouble on the road goes on a road if there is one
function newSpot(p, kind) {
  const T = world.T, dry = (x, y) => x > 12 && y > 12 && x < WW - 12 && y < WH - 12 && shoreAt(T, x, y, .05) > 0, clear = (x, y, d) => world.doc.pois.every(q => dist(q.x, q.y, x, y) > d);
  if (isRoad(kind)) {
    const l = []; for (const R of world.roads) if (R.k !== 'sea') for (let k = 0; k < R.x.length; k++) { const x = R.x[k], y = R.y[k], d = dist(x, y, p.x, p.y); if (d > 8 && d < 60 && dry(x, y) && clear(x, y, 5)) l.push([x, y]); }
    if (l.length) return l[Math.floor(Math.random() * l.length)];
  }
  // first try to stay on the same side of any water, then settle for anything dry
  for (const [far, gap, walk] of [[45, 7, 1], [80, 5, 1], [140, 4, 0], [400, 2, 0]]) for (let k = 0; k < 150; k++) {
    const a = Math.random() * Math.PI * 2, d = 10 + Math.random() * (far - 10), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (!dry(x, y) || !clear(x, y, gap)) continue;
    let ok = true; if (walk) for (let i = 2; i < 20 && ok; i++) ok = shoreAt(T, lerp(p.x, x, i / 20), lerp(p.y, y, i / 20), .05) > 0; if (ok) return [x, y];
  }
  return null;
}
// the place and the job change together, so one Undo takes both back
function takeNew(j) {
  const kind = j.make.kind, p = world.byId.get(j.town), at = p && newSpot(p, kind); if (!at) { toast('There is no room near this town for a new encounter'); return; }
  const used = new Set(world.doc.pois.map(q => q.name)); let name = isRoad(kind) ? `${kindLabel(world.doc.params.theme, kind)} near ${p.name}` : suggest(kind); for (let k = 0; used.has(name) && k < 12; k++) name = suggest(kind);
  change(d => {
    const q = { id: 'p' + d.nextId++, kind, x: at[0], y: at[1], name, desc: '', notes: `Made for the job "${j.title}".`, secret: false, clocks: 0, seed: (Math.random() * 2e9) | 0, plan: { floors: 1, size: 'small', busy: 1, want: { floors: 0, clocks: 0, size: 'small' } }, user: true, };
    d.pois.push(q); const l = d.jobs = (d.jobs || []).slice(), i = l.findIndex(o => o.id === j.id), n = { ...j, at: q.id, ref: null, state: 'taken' }; i < 0 ? l.push(n) : l[i] = n; putQuest(d, n);
  }); jobsChanged(); toast(`Job taken. ${name} is new on the map`);
}
// ----- what a job puts at its place -----
// Kept on the place as poi.quests: [{ job, who | item | foe }] for as long as the party has the job
function jobAdd(more, who, theme, lv, seed) {
  const [, k, what, text] = more.match(/^(\w+)(?::(\w+))? ?(.*)$/); if (k === 'who') return { who: { name: who.name, folk: who.folk, found: text } }; if (k === 'item') return { item: text };
  if (k === 'crowd') { const [, job, found] = text.match(/^(.+?), (.*)$/); return { crowd: { job, c: +what, found } }; }
  const all = THEMES[theme].mon, made = all.filter(m => /construct|golem|automaton|armour|drone|clockwork|sprite|mephit/i.test(m.n)), some = !what ? all.filter(m => FOLK.lair.test(m.n)) : what === 'made' && made.length ? made : all.filter(m => TROUBLE_WHO[what === 'made' ? 'strange' : what].test(m.n)), big = some.length ? some : all, tier = clamp(Math.ceil(lv / 4), 1, 5), near = Math.min(...big.map(m => Math.abs(m.t - tier))), l = big.filter(m => Math.abs(m.t - tier) === near); return l.length ? { foe: { n: l[seed % l.length].n, t: l[seed % l.length].t, ...(what === 'gang' ? { gang: true } : {}) } } : {};
}
const questName = q => q.who ? q.who.name : q.crowd ? `${q.crowd.c} ${plural(q.crowd.job, q.crowd.c)}` : q.foe ? q.foe.gang ? `a gang of ${plural(q.foe.n, 2)}` : `the ${q.foe.n}` : q.item || 'something';
// where a job can put something: a place with an encounter map, or a building in a town
function questSpot(j) { const p = jobPlace(j), a = j.add; if (!p || !a) return null; if (j.ref) return a.who || a.item || a.foe || a.crowd ? siteOf(world, p, j.ref) : null; return PLACE_KINDS[p.kind] && (a.who || a.item || a.foe) ? p : null; }
function putQuest(d, j) {
  for (const p of d.pois) if (p.quests && p.quests.some(q => q.job === j.id)) { p.quests = p.quests.filter(q => q.job !== j.id); if (!p.quests.length) delete p.quests; }
  for (const p of d.pois) for (const [key, s] of Object.entries(p.insides || {})) if (s.quests && s.quests.some(q => q.job === j.id)) {
    const { quests, ...rest } = s, left = quests.filter(q => q.job !== j.id), all = { ...p.insides }; if (left.length) all[key] = { ...rest, quests: left }; else if (Object.keys(rest).length) all[key] = rest; else delete all[key]; if (Object.keys(all).length) p.insides = all; else delete p.insides;
  }
  const p = j.state === 'taken' && questSpot(j) && d.pois.find(q => q.id === j.at), more = p && { job: j.id, ...j.add }; if (!p) return;
  if (!j.ref) { p.quests = [...(p.quests || []), more]; return; } const key = siteOf(world, p, j.ref).key, s = (p.insides || {})[key] || {}; p.insides = { ...(p.insides || {}), [key]: { ...s, quests: [...(s.quests || []), more] } };
}
// in the last room of an outdoor map, and on the deepest floor somewhere past the entrance anywhere else
function addQuests(D, doc, poi) {
  if (poi.quests && D.house) { houseQuests(D, doc, poi); return; }
  if (!poi.quests || D.level !== D.depth - 1 || !D.rooms.length) return; const n = D.rooms.length;
  poi.quests.forEach((q, i) => {
    const k = D.layout === 'field' ? n - 1 : n < 2 ? 0 : 1 + ((n >> 1) - 1 + i + n - 1) % (n - 1), o = D.rooms[k], id = 'q:' + q.job, r = makeRng(poi.seed + hashStr(q.job)); o.quests = [...(o.quests || []), q.job];
    if (q.who) (o.folks = o.folks || []).push({ text: `${q.who.name}, ${q.who.folk}, ${q.who.found}`, who: 'guest', name: q.who.name, folk: q.who.folk, c: 1, b: { ...PEOPLE_STATS.plain, name: q.who.name } });
    if (q.item) { const c = chestSpot(D, o, r) || o.cells[0]; (o.moreLoot = o.moreLoot || []).push({ text: q.item, id }); D.items.push({ t: 'chest', x: c[0], y: c[1], rot: 0, v: 0, room: k }); }
    if (q.foe) { const l = o.cells.filter(c => G(D, c[0], c[1]) === 1); o.foes.push({ n: q.foe.n, t: q.foe.t, c: 1, lead: 'road', id }); (o.marks = o.marks || []).push(l.length ? r.pick(l) : o.cells[0]); o.threat = threatOf(o.foes, doc.party || { level: 3, size: 4 }); }
  });
}
// inside a building: people and gangs are in the main room, things are in a back room, and whatever is loose has gone to the cellar if there is one
function houseQuests(D, doc, site) {
  const party = doc.party || { level: 3, size: 4 }, low = Math.max(0, D.names.indexOf('Cellar')), back = i => D.rooms.length < 2 ? 0 : 1 + (hashStr(site.quests[i].job) >>> 0) % (D.rooms.length - 1);
  site.quests.forEach((q, i) => {
    const loose = q.foe && !q.foe.gang; if (D.level !== (loose ? low : 0)) return;
    const k = q.item || loose && !low ? back(i) : 0, o = D.rooms[k], id = 'q:' + q.job, r = makeRng(site.seed + hashStr(q.job)), room = o.free && o.free.length ? o.free : o.cells; o.quests = [...(o.quests || []), q.job];
    if (q.who) o.folks.push({ text: `${q.who.name}, ${q.who.folk}, ${q.who.found}`, who: 'guest', name: q.who.name, folk: q.who.folk, c: 1 });
    if (q.crowd) o.folks.push({ text: `${q.crowd.c} ${plural(q.crowd.job, q.crowd.c)}, ${q.crowd.found}`, who: 'crowd', job: q.crowd.job, c: q.crowd.c });
    if (q.item) { const c = chestSpot(D, { ...o, cells: room }, r); (o.moreLoot = o.moreLoot || []).push({ text: q.item, id }); D.items.push({ t: 'chest', x: c[0], y: c[1], rot: 0, v: 0, room: k }); }
    if (q.foe) { o.foes.push({ n: q.foe.n, t: q.foe.t, c: q.foe.gang ? Math.max(2, Math.round(party.size * .7)) : 1, id }); (o.marks = o.marks || []).push(r.pick(room)); o.threat = threatOf(o.foes, party); }
  });
}
// tells the storyteller which room to look in
function questNote(j) {
  const s = questSpot(j); if (!s) return ''; if (j.state !== 'taken') return `<p class="note">Taking this job puts ${esc(questName(j.add))} there.</p>`;
  if (!(s.quests || []).some(q => q.job === j.id)) return ''; const depth = genDungeon(world.doc, s, 0).depth;
  for (let l = depth - 1; l >= 0; l--) { const D = genDungeon(world.doc, s, l), o = D.rooms.find(o => (o.quests || []).includes(j.id)); if (o) return `<p class="secret"><b>To be found:</b> ${esc(questName(j.add))}, in room ${o.n}${depth < 2 ? '' : D.names ? l ? D.names[l] === 'Cellar' ? ' in the cellar' : ' upstairs' : ' on the ground floor' : ` on ${D.layout === 'tower' ? 'floor' : 'level'} ${l + 1}`}.</p>`; }
  return '';
}
function spawnGuests(D, taken) {
  const out = []; D.rooms.forEach((o, k) => (o.folks || []).forEach((f, i) => {
    const free = o.cells.filter(c => G(D, c[0], c[1]) > 0 && !D.items.some(q => /^(chest|trap|stairs)$/.test(q.t) && q.x === c[0] && q.y === c[1])), dry = free.filter(c => G(D, c[0], c[1]) !== 3), from = c => Math.min(3, ...[...taken, ...out].map(t => dist(t.x, t.y, c[0] + .5, c[1] + .5))), c = (dry.length ? dry : free.length ? free : [[Math.floor(o.cx), Math.floor(o.cy)]]).map(c => [from(c) - dist(c[0] + .5, c[1] + .5, o.cx, o.cy) * .15, c]).sort((a, b) => b[0] - a[0])[0][1];
    out.push({ id: `npc_guest_${k}_${i}`, group: `npc_guest_${k}_${i}`, init: 0, room: k, name: f.name, named: true, folk: f.folk, face: hashStr(f.name), note: cap1(f.text), role: 'npc', short: '', num: 0, x: c[0] + .5, y: c[1] + .5, spawnX: c[0] + .5, spawnY: c[1] + .5, hp: f.b.hp, maxHp: f.b.hp, ac: f.b.ac, dead: false });
  })); return out;
}
