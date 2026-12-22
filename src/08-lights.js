// ---------- lighthouses, and the keepers who know what is going on nearby ----------
for (const t of Object.values(THEMES)) t.places.lighthouse = 'Lighthouse';
PLACE_DESC.lighthouse = 'The lamp has not gone out in living memory, and the keeper means to keep it so.|Ships steer by it. So do smugglers, storms and one very old whale.|A striped tower, a cold cottage, and a kettle that is always on.|Gulls own the roof. The keeper has stopped arguing.';

// Added once to each world, old or new. Taking one away is final: the mark on the world stops them coming back
function addLighthouses(world) {
  const { doc, T } = world; doc.lit = true;
  const r = makeRng('lights:' + doc.params.seed + ':' + doc.params.theme + ':' + (doc.realm || '')), used = new Set(doc.pois.map(p => p.name)), ports = doc.pois.filter(p => p.port), made = [], shore = [];
  for (let y = 5; y < GH - 5; y++) for (let x = 5; x < GW - 5; x++) { const i = y * GW + x; if (!T.water[i] && (T.water[i - 1] === 1 || T.water[i + 1] === 1 || T.water[i - GW] === 1 || T.water[i + GW] === 1)) shore.push(i); }
  if (!shore.length) return; const want = clamp(Math.round(shore.length / 260), 2, 14), at = (x, y) => shoreAt(T, x, y, .05);
  for (let k = 0; k < want * 60 && made.length < want; k++) {
    let i = r.pick(shore), [x, y] = cellPos(T, i);
    // the first few watch over harbours, the rest stand on lonely coasts
    if (made.length < want / 2 && ports.length && k < want * 30) { const p = r.pick(ports); let bd = 1e9; for (let q = 0; q < 200; q++) { const j = r.pick(shore), c = cellPos(T, j), d = dist(c[0], c[1], p.x, p.y); if (d > 5 && d < bd) { bd = d; [x, y] = c; } } if (bd > 40) continue; }
    // walk to the edge of the land
    for (let n = 0; n < 160; n++) { const v = at(x, y), off = Math.abs(v - .0009); if (off < .0003) break; const h = .25, gx = at(x + h, y) - at(x - h, y), gy = at(x, y + h) - at(x, y - h), m = Math.hypot(gx, gy) || 1, d = (v > .0009 ? -1 : 1) * clamp(off * 12, .015, .2); x += gx / m * d; y += gy / m * d; }
    const v = at(x, y); if (!(v > .0004 && v < .0016) || T.riverGap(x, y) < .4 || x < 10 || y < 10 || x > WW - 10 || y > WH - 10) continue;
    if ([[.1, 0], [-.1, 0], [0, .09]].some(o => at(x + o[0], y + o[1]) < .00008)) continue;     // room for the cottage
    if (made.some(q => dist(q.x, q.y, x, y) < 90) || doc.pois.some(q => dist(q.x, q.y, x, y) < (isTown(q.kind) ? TOWN_KINDS[q.kind].r * 2.4 + .6 : 6))) continue;
    const q = { id: 'p' + doc.nextId++, kind: 'lighthouse', x, y, seed: r.int(1, 2e9), name: placeName(doc.params.theme, 'lighthouse', r, used) }; made.push(q); doc.pois.push(q);
  }
}

// ----- the keeper -----
const KEEPER_WAYS = L('counts the waves under their breath|has not slept a whole night in years|talks to the lamp as if it were a dog|knits while talking and never looks down|keeps a spyglass within reach|smells of lamp oil and strong tea|laughs at their own jokes, late|was a sailor until the second shipwreck');
const KEEPER_HELLO = L('Mind the step, it is wet. It is always wet. Tea?|A visitor! Sit down before the wind takes you.|You are not the supply boat. Never mind, come in.|I saw you coming an hour ago. You walk like someone looking for work.');
const KEEPER_SEA = L('Lights under the water, three nights running. They move against the tide.|A ship goes by each new moon with no crew on deck. It always waves back.|Something big scratched its back on my rocks last winter. I kept the scale.|The fog came in from the land last week. Fog does not do that.|A bottle washed up with a map in it. Half a map. The wet half.|I count the fishing boats out and I count them home. Lately I count one extra.');
const KEEPER_SELF = L('My family has kept this lamp for five generations. I am the first who can cook.|I came for one winter. That was twenty-six years ago.|I lost a bet. I would lose it again.|The last keeper left a note that said "do not answer the third knock". So I do not.|I like people well enough, a few at a time and some way off.');
const QUEST_LINES = {
  dungeon: 'People went down into {p} to get rich. I still hold their mail.', crypt: 'Someone has been opening {p} from the inside.', cave: 'The tide takes things into {p}. This month it took a fishing boy, and he may be alive.', ruin: 'There is a lamp burning in {p}. I know lamps. That one needs no oil.',
  tower: 'We used to signal each other, {p} and I. Last week it signalled "help", then "never mind".', temple: 'The bell at {p} rings before every wreck. I would like to know who rings it.', mine: 'They broke into something at {p} and stopped sending ore. Now they send nothing.', lair: 'Whatever sleeps in {p} flew past my window. My window is high up.',
  camp: 'The crowd at {p} have been lighting false beacons to wreck ships. Put them out, please.', stones: 'My compass points at {p} now. It used to point north.', wreck: 'She ran aground at {p} with my lamp in plain sight. Find out why.', battlefield: 'I can see fires at {p} on still nights. Nobody has fought there for years.', portal: 'My beam bends when it passes {p}. Light should not bend.', custom: 'Travellers ask me about {p}. I would like to have an answer for once.', road: 'The carter who brings my oil will not pass {p} any more. Clear it and I can keep the lamp lit.'
};
const compass = (dx, dy) => ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][(Math.round(Math.atan2(dy, dx) / .7854) + 8) % 8];
function keeperOf(world, poi) {
  const r = makeRng(poi.seed + 77), who = person(world.doc.params.theme, r);
  return { name: who.name, folk: who.folk, way: r.pick(KEEPER_WAYS), hello: r.pick(KEEPER_HELLO), sea: r.pick(KEEPER_SEA), self: r.pick(KEEPER_SELF) };
}
// up to three jobs at real places nearby, nearest first, with a mix of kinds. They change if the places on the map do
function keeperQuests(world, poi) {
  const coin = THEMES[world.doc.params.theme].coin, lv = (world.doc.party || { level: 3 }).level;
  return world.doc.pois.filter(q => q !== poi && !gone(q) && !q.secret && !isTown(q.kind) && q.kind !== 'lighthouse').map(q => ({ q, d: dist(q.x, q.y, poi.x, poi.y) })).filter(o => o.d < 220).sort((a, b) => a.d - b.d).map((o, i, l) => ({ ...o, again: l.findIndex(k => k.q.kind === o.q.kind) !== i })).sort((a, b) => a.again - b.again || a.d - b.d).slice(0, 3).map(({ q, d }) => {
    const r = makeRng(q.seed + poi.seed), line = QUEST_LINES[isRoad(q.kind) ? 'road' : q.kind] || QUEST_LINES.custom;
    return { id: q.id, name: q.name, say: line.replace('{p}', () => q.name), where: `About ${Math.max(1, Math.round(d))} mile${Math.round(d) > 1 ? 's' : ''} ${compass(q.x - poi.x, q.y - poi.y)}`, pay: r.pick([`${(2 + lv) * r.int(2, 6) * 5} ${coin}`, `${(2 + lv) * r.int(2, 5) * 5} ${coin} and a warm bed`, 'a spyglass that sees through fog', 'a lantern that never blows out', 'a favour from every captain on this coast']) };
  });
}
const keeperHtml = poi => { const k = keeperOf(world, poi); return `<h3>The keeper</h3><p><b>${esc(k.name)}</b>, ${esc(k.folk)}, ${esc(k.way)}.</p><div class="keeper" aria-live="polite"><p>“${esc(k.hello)}”</p></div><div class="acts"><button class="btn solid small" data-ask="work">Any work nearby?</button><button class="btn small" data-ask="sea">Seen anything odd?</button><button class="btn small" data-ask="self">Why live out here?</button></div>`; };
function askKeeper(poi, what, box) {
  const k = keeperOf(world, poi); if (what !== 'work') { box.innerHTML = `<p>“${esc(k[what])}”</p>`; return; }
  const jobs = keeperQuests(world, poi);
  box.innerHTML = jobs.length ? jobs.map(j => `<div class="job"><b>${esc(j.name)}</b><p>“${esc(j.say)}”</p><p class="note">${esc(j.where)}. Pays ${esc(j.pay)}.</p><button class="btn small" data-job="${j.id}">Show on map</button></div>`).join('') : '<p>“Not a thing. Quiet coast, quiet year. I do not trust it.”</p>';
}
