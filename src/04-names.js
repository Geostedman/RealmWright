// ---------- names, people, shops and descriptions ----------

function townName(theme, r, used) {
  const t = THEMES[theme];
  for (let k = 0; k < 60; k++) {
    const a = r.pick(t.town1), b = r.pick(t.town2);
    let n = a.endsWith(' ') ? a + cap1(b) : a + (a[a.length - 1].toLowerCase() === b[0] && k < 40 ? null : b);
    if (n.endsWith('null')) continue;
    const pre = r();
    if (a.endsWith(' ')) { /* "Upper Port Strand" reads badly */ } else if (pre < .05) n = 'New ' + n; else if (pre < .09) n = 'Upper ' + n; else if (pre < .12) n = 'Old ' + n;
    if (!used || !used.has(n)) { if (used) used.add(n); return n; }
  }
  return r.pick(t.town1).trim() + ' ' + cap1(r.pick(t.town2));
}
// someone from this mood, or from the people a town belongs to
function person(theme, r, poi) {
  const t = THEMES[theme], R = poi && poi.folk ? raceOf(poi.folk) : {}, given = r.pick(R.given || t.given), sur = r.pick(R.sur1 || t.sur1) + r.pick(R.sur2 || t.sur2);
  return { given, sur, name: given + ' ' + sur, folk: r.pick(R.one ? [...Array(7).fill(R.one), t.folk[poi.seed % t.folk.length]] : t.folk) };
}
function fillName(pattern, theme, r, who) {
  const t = THEMES[theme]; let last = '';
  const other = () => { let n; do n = r.pick(t.noun); while (n === last); last = n; return n; };
  return pattern.replace(/\{(\w)\}/g, (_, k) => k === 'S' ? who.sur : k === 'F' ? who.given : k === 'A' ? r.pick(t.adj) : other());
}
function geoName(theme, kind, r, used) {
  const t = THEMES[theme];
  const nouns = {
    sea: 'Sea|Sea|Ocean|Deep|Gulf|Waters', bay: 'Bay|Sound|Gulf', range: 'Mountains|Peaks|Range|Spines|Teeth|Heights', forest: 'Forest|Woods|Wilds|Thicket', jungle: 'Jungle|Tangle|Canopy',
    taiga: 'Pines|Firwood|Forest', desert: 'Desert|Sands|Waste|Dunes', swamp: 'Marsh|Fen|Mire|Bog', snow: 'Ice|Snows|White', plain: 'Plains|Downs|Fields|Steppe', savanna: 'Savanna|Plains|Veldt',
    lake: 'Lake|Lake|Mere|Water', river: 'River|River|Run|Water', island: 'Isle|Island|Isle', land: 'Lands'
  }[kind];
  for (let k = 0; k < 40; k++) {
    let n, word = '';
    if (kind === 'special') n = r.pick(t.strangeGeo).replace('{a}', r.pick(t.geo)).replace('{n}', r.pick(t.noun));
    else {
      const w = r.pick(L(nouns)), base = r.chance(.6) ? r.pick(t.geo) : r.pick(t.town1).trim(); word = '#' + base;
      if (kind === 'lake' && w === 'Lake' || kind === 'island' && w === 'Isle') n = r.chance(.5) ? `${w} ${r.pick(t.town1).trim()}${r.pick(t.town2)}` : `${base} ${w}`;
      else n = (r.chance(.55) ? 'The ' : '') + base + ' ' + w;
    }
    if (!used.has(n) && (k > 25 || !used.has(word))) { used.add(n); if (word) used.add(word); return n; }
  }
  return 'Unnamed';
}
function worldName(theme, r) {
  const t = THEMES[theme];
  return r.pick(t.world).replace('{b}', () => r.pick(t.wb)).replace('{b2}', () => cap1(r.pick(t.wb))).replace('{a}', () => r.pick(t.adj));
}
function nationName(theme, r, used) {
  const t = THEMES[theme];
  for (let k = 0; ; k++) {
    const n = r.pick(t.nation).replace('{T}', r.pick(t.town1).trim() + r.pick(t.town2));
    if (!used.has(n) || k > 30) { used.add(n); return n; }
  }
}
function placeName(theme, kind, r, used) {
  const t = THEMES[theme], label = kindLabel(theme, kind).replace(/^Old /, '');
  if (isRoad(kind)) return `${label} at ${r.pick(ROAD_SPOTS)}`;
  for (let k = 0; ; k++) {
    const who = person(theme, r);
    const n = r.pick([
      () => `The ${r.pick(t.geo)} ${label}`, () => `${label} of the ${r.pick(t.adj)} ${r.pick(t.noun)}`,
      () => `${who.sur}'s ${label}`, () => `The ${label} at ${r.pick(t.town1).trim()}${r.pick(t.town2)}`, () => `${label} of ${who.given} the ${r.pick(t.adj)}`
    ])();
    if ((!used.has(n) && !/(\b\w+\b)'s? .*\b\1\b/.test(n)) || k > 30) { used.add(n); return n; }
  }
}

// ----- shops -----
// Shops are rebuilt from the town's seed; storyteller changes live in poi.shopEdits / poi.extraShops.
function townShops(doc, poi) {
  const theme = doc.params.theme, t = THEMES[theme], r = makeRng(poi.seed + 77), out = [];
  const n = poi.shopCount != null ? poi.shopCount : Math.max(2, Math.round(TOWN_KINDS[poi.kind].shops * r.range(.8, 1.2)));
  const common = t.allShops.filter(s => !t.shops.includes(s)), used = new Set(), counts = {};
  const pickType = i => {
    if (i === 0) return common[0];
    for (let k = 0; k < 30; k++) {
      const s = r.chance(.45) ? r.pick(t.shops) : r.pick(common);
      if ((counts[s.type] || 0) < 1 + Math.floor(n / 14)) return s;
    }
    return r.pick(common);
  };
  for (let i = 0; i < n; i++) {
    const s = pickType(i), who = person(theme, r, poi); counts[s.type] = (counts[s.type] || 0) + 1;
    let name; for (let k = 0; k < 12; k++) { name = fillName(r.pick(s.names), theme, r, who); if (!used.has(name)) break; }
    used.add(name);
    out.push({
      id: 's' + i, type: s.type, purpose: s.purpose, name, owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS),
      secret: r.pick(COMMON_SECRETS), wares: s.wares.map(w => [w[0], w[1] < 3 ? w[1] : Math.max(1, Math.round(w[1] * r.range(.8, 1.25)))])
    });
  }
  (poi.extraShops || []).forEach(s => out.push({ ...s }));
  const ed = poi.shopEdits || {};
  return out.map(s => ed[s.id] ? { ...s, ...ed[s.id] } : s).filter(s => !s.gone);
}
function randomShop(doc, type, r, poi) {
  const theme = doc.params.theme, t = THEMES[theme], s = t.allShops.find(x => x.type === type) || r.pick(t.allShops), who = person(theme, r, poi);
  return { type: s.type, purpose: s.purpose, name: fillName(r.pick(s.names), theme, r, who), owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS), secret: r.pick(COMMON_SECRETS), wares: s.wares };
}

// ----- big buildings in town -----
// {S} family name, {F} given name, {A} adjective, {N} noun
const LANDMARKS = {
  castle: { label: 'Castle', role: 'Steward', what: 'Seat of the ruler, with the garrison and the treasury', dark: '{S} Keep|The {A} Castle', high: '{S} Castle|The {A} Citadel', steam: '{S} Palace|The Governor\'s Palace', magi: '{S} Spire|The {A} Citadel', pirate: 'Fort {S}|The Governor\'s Fort', norse: '{S} Stronghold|The High Hall', desert: 'The Palace of {S}|The {A} Palace', shadow: 'The Empty Throne|{S} Keep', fey: 'The Bower of {F}|The {A} Palace' },
  temple: { label: 'Temple', role: 'Head priest', what: 'Worship, healing, burials and discreet advice', dark: 'Cathedral of the {A} {N}|Our Lady of the {N}', high: 'Temple of the {A} {N}|Sanctuary of the {N}', steam: 'Church of the {A} {N}|{S} Memorial Church', magi: 'Temple of the {A} {N}|The {A} Sanctum', pirate: 'Church of the {A} {N}|Chapel of the Drowned', norse: 'Temple of the {A} {N}|Hall of the Old Gods', desert: 'Temple of the {A} {N}|House of the Sun', shadow: 'The Silent Cathedral|Shrine of the Last {N}', fey: 'The Moon Temple|Grove of the {N}' },
  chapel: { label: 'Meeting house', role: 'Keeper', what: 'Village meetings, weddings, prayers and arguments', dark: 'Chapel of the {N}|The Mourning House', high: 'Chapel of the {N}|The Village Hall', steam: '{S} Chapel|The Workers\' Hall', magi: 'Shrine of the {N}|The Commons Dome', pirate: 'Sailors\' Chapel|The Long House', norse: 'The Longhouse|Shrine of the {N}', desert: 'The Shaded Court|Shrine of the {N}', shadow: 'The Mourning House|The {A} Chapel', fey: 'The Hollow Tree|The Story Circle' },
  civic: { label: 'Town hall', role: 'Clerk', what: 'Law, taxes, permits and the town records', dark: 'The Magistrate\'s Hall|The Black Court', high: 'The Town Hall|{S} Hall', steam: 'The City Exchange|{S} Hall', magi: 'The Concord Hall|The Council Dome', pirate: 'The Customs House|The Harbor Office', norse: 'The Thing Hall|The Lawspeaker\'s Hall', desert: 'The Water Court|The Vizier\'s Hall', shadow: 'The Hall of Names|The Grey Court', fey: 'The Riddle Court|The Toadstool Hall' },
  market: { label: 'Market hall', role: 'Market warden', what: 'Covered stalls, weights and measures, and pickpockets', dark: 'The Shambles|{S} Market', high: 'The Cloth Hall|{S} Market', steam: 'The Iron Arcade|{S} Arcade', magi: 'The Prism Market|{S} Bazaar', pirate: 'The Salt Market|The Plunder Market', norse: 'The Fur Market|{S} Market', desert: 'The Grand Bazaar|The {S} Bazaar', shadow: 'The Whisper Market|The Dusk Market', fey: 'The Goblin Market|The Midnight Market' },
  barracks: { label: 'Barracks', role: 'Captain', what: 'The town guard, its armory and a few holding cells', dark: 'The Watch House|{S} Barracks', high: 'The Guard Barracks|{S} Barracks', steam: 'The Constabulary|{S} Barracks', magi: 'The Warden Post|{S} Barracks', pirate: 'The Marine Barracks|{S} Barracks', norse: 'The Shield Hall|{S} Barracks', desert: 'The Scimitar Guard|{S} Barracks', shadow: 'The Last Watch|The Hollow Guard', fey: 'The Thorn Guard|The Wasp Barracks' },
  guild: { label: 'Guildhall', role: 'Guildmaster', what: 'Craft guilds, contracts and work for strangers', dark: 'The Undertakers\' Guild|The Guild of the {N}', high: 'The Adventurers\' Guild|The Guild of the {N}', steam: 'The Engineers\' Guild|The Clockmakers\' Guild', magi: 'The Artificers\' Guild|The Guild of the {N}', pirate: 'The Captains\' Guild|The Navigators\' Guild', norse: 'The Smiths\' Guild|The Hunters\' Guild', desert: 'The Caravan Masters\' Guild|The Guild of the {N}', shadow: 'The Ferrymen\'s Guild|The Candle Guild', fey: 'The Tricksters\' Guild|The Guild of the {N}' },
  academy: { label: 'Academy', role: 'Dean', what: 'Books, scholars and things that should stay locked away', dark: 'The Forbidden Archive|{S} Asylum', high: '{S} Academy|The Wizards\' College', steam: '{S} Polytechnic|The Royal Institute', magi: '{S} Arcanum|The {A} Academy', pirate: 'The Chart House|{S} Nautical College', norse: 'The Skalds\' Hall|The Rune School', desert: 'The House of Stars|{S} Library', shadow: 'The Library of Lost Books|The {A} Archive', fey: 'The School of Mischief|The {A} Library' },
  arena: { label: 'Arena', role: 'Master of games', what: 'Duels, games, plays and public announcements', dark: 'The Blood Pit|The {A} Theater', high: 'The Grand Arena|The {A} Theater', steam: 'The Velodrome|The {S} Opera', magi: 'The Dueling Dome|The Illusion Theater', pirate: 'The Fighting Pit|The {S} Playhouse', norse: 'The Proving Ring|The Wrestling Pit', desert: 'The Chariot Ring|The {A} Theater', shadow: 'The Phantom Theater|The {A} Stage', fey: 'The Dancing Green|The Tourney Ring' },
  prison: { label: 'Prison', role: 'Warden', what: 'Thieves, debtors and at least one innocent', dark: 'The Weeping Gaol|{S} Gaol', high: 'The Stone Cells|{S} Prison', steam: '{S} Penitentiary|The Ironworks Prison', magi: 'The Null Vault|{S} Containment', pirate: 'The Brig|{S} Gaol', norse: 'The Oathbreakers\' Pit|The Cold Cells', desert: 'The Dry Well|{S} Prison', shadow: 'The Forgetting Cells|The Cage of Echoes', fey: 'The Dance Without End|The Thorn Cage' }
};

// ----- flavour for the side panel -----
function townFacts(world, poi) {
  const theme = world.doc.params.theme, t = THEMES[theme], r = makeRng(poi.seed + 11), k = TOWN_KINDS[poi.kind];
  const R = poi.folk ? raceOf(poi.folk) : {}, ruler = person(theme, r, poi), trades = r.some(t.trade, 2);
  const i = cellAt(poi.x, poi.y), T = world.T;
  const b = T.biome[i];
  const setting = poi.port ? 'on the shore' : T.relief[i] === 2 ? 'high in the mountains' : T.riverGap(poi.x, poi.y) < 1 ? 'on the river' :
    ['', '', 'in the snow', 'on the tundra', 'among the pines', 'in open grassland', 'at the edge of the woods', 'in the jungle', 'on the savanna', 'in the desert', 'beside the marsh', 'close to the ' + t.special][b] || 'on the coast';
  const pop = poi.pop || Math.round(r.range(k.pop[0], k.pop[1]) / 10) * 10;
  return {
    pop, ruler: r.pick(R.gov || t.gov), speaker: ruler.name, speakerFolk: ruler.folk, trades,
    desc: `A ${{ capital: 'great capital', city: 'busy city', town: 'market town', village: 'small village' }[poi.kind]} ${setting}. ${r.pick(t.mood)}${R.look ? ' ' + R.look : ''} It is known for ${trades[0]} and ${trades[1]}.`,
    hooks: r.some(COMMON_HOOKS, poi.kind === 'village' ? 1 : 2)
  };
}
const PLACE_DESC = {
  dungeon: 'Built to keep something in, and only partly successful.|Its upper halls were looted long ago. Nobody has come back from the lower ones.|The front door is open, which worries people more than if it were shut.',
  crypt: 'The seals on the inner door have been broken from the inside.|Offerings still appear at the threshold, though no one admits to leaving them.|The names on the stones have been scratched out, all but one.',
  cave: 'Warm air breathes out of the entrance, then back in.|Locals mark the safe path with white pebbles. Lately the pebbles have moved.|Something has dragged heavy things inside, many times.',
  ruin: 'Walls still stand, the roof does not, and lights have been seen at night.|Half of it fell in a single evening. Accounts differ as to why.|Scavengers have picked over the rooms they dared to enter.',
  tower: 'It leans, and has leaned the same amount for two hundred years.|The top window is lit. There is no stair that reaches it, people say.|The owner stopped answering letters in spring.',
  temple: 'The altar faces the wrong way, and that was no accident.|Its god has few worshippers left, and they are very keen.|Pilgrims used to come here. The road is overgrown now.',
  mine: 'Work stopped the day they broke through into something hollow.|The last shift left their tools in a neat row and walked into the dark.|There is still plenty down there worth digging for.',
  lair: 'Bones, scales and bent shields litter the approach.|The livestock nearby went first. Then the herders.|Its owner sleeps by day, or so everyone hopes.',
  camp: 'Cooking smoke, rough laughter and a lookout who is not looking.|They arrived a month ago and have started charging a toll.|Well hidden, unless you follow the smell.',
  stones: 'Birds will not land here.|Compasses drift and dreams come easily.|On one night each year, people come and wait. They will not say for what.',
  wreck: 'The cargo is gone. The passengers did not go with it.|She lies on her side, and something has nested in the hold.|The log book stops in the middle of a word.',
  battlefield: 'Rusted blades come up with every thaw.|Both sides claim to have won. Neither has buried its dead.|At dusk, a drum can still be heard.',
  portal: 'The air tastes of metal and there is a hum just under hearing.|Things have come out. Nothing sent in has returned.|It opens wider each month, by about the width of a hand.',
  custom: 'A place of note.'
};
function placeFacts(world, poi) {
  if (isRoad(poi.kind)) return roadFacts(world, poi, nearestTown(world.doc, poi.x, poi.y, poi.id));
  const r = makeRng(poi.seed + 11), theme = world.doc.params.theme;
  const near = nearestTown(world.doc, poi.x, poi.y, poi.id), who = person(theme, r);
  const rumours = [
    `${who.name} of ${near ? near.name : 'a nearby camp'} will pay for proof of what is inside.`,
    `A previous party got as far as the second room. Their map is for sale${near ? ' in ' + near.name : ''}.`,
    `It is said that ${an(r.pick(THEMES[theme].noun).toLowerCase())} of pure ${theme === 'magi' ? 'crystal' : 'gold'} lies at the bottom.`,
    `${who.name} went in last month and is now oddly cheerful about it.`,
    `Whoever rules there has started sending polite letters to ${near ? near.name : 'travellers'}.`
  ];
  return { desc: r.pick(L(PLACE_DESC[poi.kind] || PLACE_DESC.custom)), hooks: poi.kind === 'custom' || poi.kind === 'lighthouse' ? [] : [r.pick(rumours)], near };
}
function nearestTown(doc, x, y, skip) {
  let b = null, bd = 1e9;
  for (const q of doc.pois) if (isTown(q.kind) && q.id !== skip && !q.secret) { const d = dist(x, y, q.x, q.y); if (d < bd) { bd = d; b = q; } }
  return b;
}
