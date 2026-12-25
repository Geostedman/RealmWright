// ---------- peoples a town can belong to ----------
// one: what one of them is called. adj: "Dwarven city". town: a name in their own style. streets: the plan they like.
// gov: who rules. look: a line for the town's description. roof: color their roofs lean towards
const RACES = {
  human: { one: 'human', adj: 'Human', many: 'humans', streets: 'mixed', roof: '#b5654a', look: 'Most people here are human, with opinions to match.' },
  elf: {
    one: 'elf', adj: 'Elven', many: 'elves', streets: 'ring', roof: '#5f9a7c', look: 'This is an elven town: slender roofs, hanging gardens and doors with no locks.',
    given: L('Aelith|Caelum|Faelar|Ilyana|Lethariel|Sylvar|Thalion|Nimriel|Elowen|Vaeril|Saelihn|Arannis|Miriel|Theren|Quelenna|Ivellios|Naivara|Laucian'), sur1: L('Moon|Star|Silver|Dawn|Leaf|Wind|Night|Sun|Dew|Willow'), sur2: L('whisper|petal|brook|song|glade|bough|weaver|strider|light|shade'),
    town: [L('Aelin|Syl|Thala|Ellor|Faen|Lorien|Mira|Vael|Caer|Ithil'), L('thas|lune|dor|wen|riel|anor|thil|mere|essa|vale')], gov: L('an elven council of nine who never hurry|an elven queen older than the walls|the keeper of the oldest tree')
  },
  dwarf: {
    one: 'dwarf', adj: 'Dwarven', many: 'dwarves', streets: 'grid', roof: '#6f7480', look: 'This is a dwarven town: squared stone, deep cellars and forges that never go cold.',
    given: L('Thrain|Helja|Borin|Dagna|Gimrik|Hilda|Orsik|Kathra|Rurik|Torbera|Brottor|Audhild|Durgan|Vistra|Harbek|Gunnloda|Morgran|Eldeth'), sur1: L('Iron|Stone|Copper|Deep|Anvil|Gold|Battle|Coal|Granite|Axe'), sur2: L('beard|fist|helm|forge|delver|brow|hammer|shield|vein|hold'),
    town: [L('Khaz|Dun|Bar|Kar|Thor|Grim|Mor|Dol|Bal|Zar'), L('dum|gar|rim|hold|duin|grund|barak|modan|dal|kazad')], gov: L('a dwarven thane with a very long memory|the council of forgemasters|a queen under the mountain')
  },
  halfling: {
    one: 'halfling', adj: 'Halfling', many: 'halflings', streets: 'old', roof: '#a9a045', look: 'This is a halfling town: round doors, low ceilings and supper at any hour.',
    given: L('Milo|Rosie|Perrin|Lavinia|Corrin|Verna|Osborn|Merla|Wellby|Bree|Lindal|Nedda|Roscoe|Seraphina|Cade|Cora'), sur1: L('Good|Tea|Apple|Under|Butter|Thistle|Honey|High|Barley|Tall'), sur2: L('barrel|leaf|bough|bottom|hill|foot|pot|topple|gallon|field'),
    town: [L('Butter|Apple|Barrow|Little |Honey|Goose|Mug|Tuck|Barley|Pie'), L('bury|ton|well|down|bottom|field|nook|hill|borough|wick')], gov: L('a mayor re-elected for the pies|the eldest aunt of the largest family|a committee that meets over breakfast')
  },
  gnome: {
    one: 'gnome', adj: 'Gnomish', many: 'gnomes', streets: 'mixed', roof: '#8c62ab', look: 'This is a gnomish town: crooked chimneys, small bangs and signs warning of both.',
    given: L('Fizwick|Ellywick|Boddynock|Nissa|Zook|Roywyn|Dimble|Loopmottin|Gimble|Orla|Wrenn|Bimpnottin|Alston|Caramip|Seebo|Tana'), sur1: L('Spark|Tinker|Fiddle|Cog|Whistle|Bright|Nim|Sprocket|Fuddle|Glitter'), sur2: L('wick|bolt|spring|button|fuse|pocket|nozzle|gear|whistle|top'),
    town: [L('Fizz|Sprock|Tink|Gizmo|Nim|Wobble|Click|Bright|Copper|Pop'), L('burrow|ville|wick|works|ton|bottle|hollow|gate|dell|spring')], gov: L('whichever inventor last won the prize|a mechanical mayor that is wound up each morning|a panel of nine experts with ten opinions')
  },
  orc: {
    one: 'orc', adj: 'Orcish', many: 'orcs', streets: 'ring', roof: '#7a5a3e', look: 'This is an orcish town: palisades, drums, and a ring in the middle where arguments are settled.',
    given: L('Grosh|Baggi|Thokk|Ovak|Dench|Emen|Krusk|Myev|Ront|Sutha|Holg|Vola|Shump|Yevelda|Imsh|Neega'), sur1: L('Skull|Blood|Iron|Bone|Storm|War|Ash|Grim|Tusk|Red'), sur2: L('splitter|tusk|hide|fang|axe|roar|jaw|drum|eye|born'),
    town: [L('Grak|Mok|Urz|Gor|Thrak|Bur|Zug|Drak|Nar|Kro'), L('gash|mar|thul|kar|dush|gul|mog|rok|zag|tuk')], gov: L('a warchief who has not lost yet|an old shaman everyone obeys|the winner of the spring wrestling')
  },
  goblin: {
    one: 'goblin', adj: 'Goblin', many: 'goblins', streets: 'old', roof: '#6d8a3a', look: 'This is a goblin town: shacks on top of shacks, and everything is for sale, including your hat.',
    given: L('Snik|Pogga|Blix|Mizza|Rakkle|Nub|Fidget|Zilla|Grubb|Yek|Skab|Trixa|Wort|Ikki|Bogo|Splug'), sur1: L('Mud|Rat|Snag|Toad|Rust|Wart|Crook|Nick|Soot|Muck'), sur2: L('nose|finger|tooth|pocket|toes|ear|snatch|belly|gob|knife'),
    town: [L('Snag|Muck|Grub|Nix|Squee|Rag|Wort|Bog|Scab|Skitter'), L('heap|hole|warren|pit|stink|dump|nest|shack|mire|den')], gov: L('a boss on a very tall chair|three goblins in a royal robe|nobody for longer than a week')
  },
  dragonkin: {
    one: 'dragonkin', adj: 'Dragonkin', many: 'dragonkin', streets: 'grid', roof: '#b8473a', look: 'This is a dragonkin town: broad steps, bronze gates and braziers kept burning for the ancestors.',
    given: L('Arjhan|Akra|Balasar|Biri|Donaar|Harann|Ghesh|Kava|Heskan|Korinn|Medrash|Mishann|Nadarr|Sora|Rhogar|Thava'), sur1: L('Flame|Scale|Storm|Bronze|Ember|Claw|Gold|Horn|Wing|Ash'), sur2: L('heart|born|guard|crest|breath|ward|sworn|talon|fall|spine'),
    town: [L('Drax|Arkh|Vor|Rhaz|Tiam|Khes|Zor|Bala|Ash|Myr'), L('ath|aris|grath|ondra|ix|oth|anor|eshar|gon|una')], gov: L('a clan council sworn to an absent dragon|a champion bound by forty oaths|the eldest of the bronze line')
  }
};
// the usual peoples, plus any that only this mood has
function racesFor(theme) {
  const l = Object.entries(RACES).map(([id, q]) => [id, q.adj]); for (const f of new Set(THEMES[theme].folk)) if (!RACES[f] && !/^human |^someone/.test(f)) l.push([f, cap1(f)]); return l;
}
// what a people used to be called, in worlds from before
const FOLK_NOW = { 'clockwork citizen': 'forgeborn', construct: 'forgeborn', warforged: 'forgeborn' }, folkNow = id => FOLK_NOW[id] || id;
const raceOf = id => (id = folkNow(id), RACES[id]) || { one: id, adj: cap1(id), many: /s$|forged$|born$|folk$/.test(id) ? id : `${id} folk`, look: `Most people here are ${id}.` };
const townKind = poi => poi.folk ? `${raceOf(poi.folk).adj} ${TOWN_KINDS[poi.kind].label.toLowerCase()}` : TOWN_KINDS[poi.kind].label;
function raceTownName(theme, id, r, used) { const q = RACES[id]; if (!q || !q.town) return townName(theme, r, used); for (let k = 0; ; k++) { const n = r.pick(q.town[0]) + r.pick(q.town[1]), m = n.replace(/ (.)/, (_, c) => ' ' + c.toUpperCase()); if (!used.has(m) || k > 40) return m; } }
const roofMix = new Map();
function raceRoof(poi, color) {
  const q = RACES[poi.folk], own = roofHue(poi); if (!q && own < 0) return color; const k = color + poi.folk + own; let v = roofMix.get(k); if (v) return v;
  const a = rgbOf(color), b = rgbOf(q ? q.roof : color), o = own < 0 ? null : rgbOf(OWN_COLORS[own][2]); v = '#' + a.map((c, i) => { c = lerp(c, b[i], INK.dark ? .4 : .65); return Math.round(o ? lerp(c, o[i], INK.dark ? .3 : .55) : c).toString(16).padStart(2, '0'); }).join(''); roofMix.set(k, v); return v;
}
