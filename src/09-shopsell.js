// ---------- who buys what: a merchant takes the kind of things they deal in, and only a few take nearly anything ----------
featureAdd('Shops and people', 'choosy', 'Merchants are choosy', 'They buy only what they deal in. General stores, markets and fences take almost anything, for less', 'shopping');
// shelves (09-shops.js) with things worth buying back. Nobody buys half a stew
const SELL_SORTS = new Set(L('weapon|armour|bows|powder|steelwear|jewel|gems|treasure|potion|remedy|herbs|poison|book|map|scroll|focus|crystal|trinket|charm|clothes|cloth|wardrobe|gadget|music|tool|burglar|tack|mount|sea|gear|camp|pets')), SELL_NEVER = /\binn\b|tavern|mead hall|tea room|coffee|noodle|bak(er|ery)|butcher|fishmong|temple|shrine|chapel|tattoo|barber|undertak|mourn|water|perfum|rum|distill|brew/i, SELL_ANY = /general|pawn|fence|salvage|curio|relic|bazaar|market|merchants.*guild|thieves.*guild/i;
const SELL_ALSO = { jewel: 'gems treasure', gems: 'jewel', bank: 'jewel gems treasure', book: 'map scroll', scroll: 'trinket focus', trinket: 'focus charm', weapon: 'armour bows steelwear', armour: 'weapon steelwear', clothes: 'wardrobe', sea: 'map' };
// loot is not on any shelf, so its words say what it is
const SELL_WORDS = [['weapon', /sword|dagger|\baxe|\bmace\b|hammer|spear|halberd|rapier|scimitar|sabre|saber|cutlass|flail|morningstar|\bpike\b|\blance\b|\bclub\b|staff\b|\bwhip\b|knife|blade|trident|glaive|sickle|\bmaul\b|harpoon/], ['bows', /\bbow\b|longbow|shortbow|crossbow|arrow|\bbolts\b|\bsling\b|javelin|quiver/], ['powder', /pistol|musket|rifle|blunderbuss|bullet|\bbomb\b|grenade|powder horn/], ['armour', /armou?r|\bmail\b|\bplate\b|shield|helm|breastplate|chain shirt|gauntlet|buckler|bulletproof|cuirass/], ['jewel', /\brings?\b|necklace|amulet|brooch|bracelet|crown|tiara|locket|pendant|earring|signet|goblet|chalice|\bsilver\b|\bgold(en)?\b|candlestick/], ['gems', /\bgems?\b|rub(y|ies)|emerald|diamond|sapphire|pearl|opal|onyx|agate|amethyst|topaz|garnet|\bjade\b|moonstone/], ['treasure', /idol|statue|relic|mask|\burn\b|tapestry|painting|portrait|\bcoins\b|figurine|ivory|\bcup\b|music box|clock/], ['potion', /potion|draught|elixir|philt|nectar|tonic|antidote|salve/], ['scroll', /scroll|\bwand\b|spell/], ['focus', /\borb\b|\bwand\b|\brod\b/], ['trinket', /\b(cloak|boots|ring|gloves|belt|amulet|stone|lamp) of\b|\+\d|magic/], ['book', /book|tome|journal|grimoire|diary|ledger/], ['map', /\bmap\b|\bchart\b|compass|spyglass/], ['clothes', /cloak|boots|\bhat\b|gown|shirt|\brobe|\bcoat\b|gloves|\bsilk\b|\bfurs?\b|\bpelt/], ['music', /\blute\b|flute|\bdrum\b|\bharp\b|fiddle|\blyre\b|\bhorn\b|pipes/], ['burglar', /lockpick|thieves|skeleton key/]];
let sellShelf = null;
function sellSorts(name) {
  const mood = world && root.params.theme, t = plainWord(name), k = name.toLowerCase(); if (!sellShelf || sellShelf.mood !== mood) { sellShelf = { mood, m: new Map() }; for (const s in SHELVES) for (const w of L(SHELVES[s][1])) { const n = wareOf(w).name.toLowerCase(), l = sellShelf.m.get(n); l ? l.push(s) : sellShelf.m.set(n, [s]); } }
  return new Set([...(sellShelf.m.get(k) || []), ...SELL_WORDS.filter(q => q[1].test(t) || q[1].test(k)).map(q => q[0])]);
}
// a small place without any of those: one shopkeeper there takes everything, or nobody would
const sellLone = new WeakMap();
function sellOnly(s) {
  if (sellLone.has(s)) return sellLone.get(s); let C = null; for (const c of world.cities.values()) if (c && c.shops && c.shops.includes(s)) { C = c; break; } if (!C) return false;
  const none = !C.shops.some(sellBig) && !C.marks.some(k => k.kind === 'market'), l = C.shops.filter(q => !q.guild), one = none && (l.find(q => /smith/i.test(q.type)) || l.find(q => sellDeals(q).size) || l[0]); for (const q of C.shops) sellLone.set(q, q === one); return s === one;
}
const sellBig = s => !!s.merchants || !!s.quay || /^cast:/.test(s.id || '') || !s.stall && SELL_ANY.test(s.type || ''), sellAny = s => sellBig(s) || sellOnly(s);
function sellDeals(s) {   // what sort of things they deal in
  const l = (s.stall ? s.shelves || '' : s.harbor || s.yard ? 'sea' : SELL_NEVER.test(s.type || '') ? '' : SHELF_FOR.find(q => q[0].test(s.type || ''))[1]).split(' '); return new Set(l.concat(l.flatMap(k => (SELL_ALSO[k] || '').split(' '))).filter(k => SELL_SORTS.has(k)));
}
const buysHere = s => !feat('choosy') || sellAny(s) || sellDeals(s).size > 0;
// how much of its worth they pay: half for what they deal in, about a third for anything else, or nothing
function buyRate(s, i) { if (!feat('choosy')) return .5; const d = sellDeals(s); for (const k of sellSorts(i.n)) if (d.has(k)) return .5; return sellAny(s) ? .35 : 0; }
const sellSays = s => !feat('choosy') ? '' : `<p class="note">${sellAny(s) ? 'Buys almost anything for a third of its worth, and pays half for what is sold here too.' : 'Buys what is sold here too, for half of its worth.'}</p>`;
const sellLeft = l => l.length ? `<p class="note">Not for them: ${esc(andList(l))}. A general store, a market or a fence takes almost anything.</p>` : '';
