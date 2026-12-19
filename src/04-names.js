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
function person(theme, r) {
  const t = THEMES[theme], given = r.pick(t.given), sur = r.pick(t.sur1) + r.pick(t.sur2);
  return { given, sur, name: given + ' ' + sur, folk: r.pick(t.folk) };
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
    const s = pickType(i), who = person(theme, r); counts[s.type] = (counts[s.type] || 0) + 1;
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
function randomShop(doc, type, r) {
  const theme = doc.params.theme, t = THEMES[theme], s = t.allShops.find(x => x.type === type) || r.pick(t.allShops), who = person(theme, r);
  return { type: s.type, purpose: s.purpose, name: fillName(r.pick(s.names), theme, r, who), owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS), secret: r.pick(COMMON_SECRETS), wares: s.wares };
}

// ----- flavour for the side panel -----
function townFacts(world, poi) {
  const theme = world.doc.params.theme, t = THEMES[theme], r = makeRng(poi.seed + 11), k = TOWN_KINDS[poi.kind];
  const ruler = person(theme, r), trades = r.some(t.trade, 2);
  const i = cellAt(poi.x, poi.y), T = world.T;
  const b = T.biome[i];
  const setting = poi.port ? 'on the shore' : T.relief[i] === 2 ? 'high in the mountains' : T.riverGap(poi.x, poi.y) < 1 ? 'on the river' :
    ['', '', 'in the snow', 'on the tundra', 'among the pines', 'in open grassland', 'at the edge of the woods', 'in the jungle', 'on the savanna', 'in the desert', 'beside the marsh', 'close to the ' + t.special][b] || 'on the coast';
  const pop = poi.pop || Math.round(r.range(k.pop[0], k.pop[1]) / 10) * 10;
  return {
    pop, ruler: r.pick(t.gov), speaker: ruler.name, speakerFolk: ruler.folk, trades,
    desc: `A ${{ capital: 'great capital', city: 'busy city', town: 'market town', village: 'small village' }[poi.kind]} ${setting}. ${r.pick(t.mood)} It is known for ${trades[0]} and ${trades[1]}.`,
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
  return { desc: r.pick(L(PLACE_DESC[poi.kind] || PLACE_DESC.custom)), hooks: poi.kind === 'custom' ? [] : [r.pick(rumours)], near };
}
function nearestTown(doc, x, y, skip) {
  let b = null, bd = 1e9;
  for (const q of doc.pois) if (isTown(q.kind) && q.id !== skip && !q.secret) { const d = dist(x, y, q.x, q.y); if (d < bd) { bd = d; b = q; } }
  return b;
}
