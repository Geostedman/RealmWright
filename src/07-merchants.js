// ---------- the merchants of a marketplace ----------
// Every market hall and port market has its own set of them, each with a stall, a trade and goods that no other stall there
// sells. Like shop stock they are worked out from the town and never saved. The warden knows them all.
// Each trade: [who, stall sign, what they sell, shelves, cloth color, own goods, what they call out, moods it belongs to]
const STALL_TRADES = [
  ['Greengrocer', 'Greens', 'fruit and vegetables', 'produce', '#5f9a4c', 'Prize marrow, not for eating=6|Strawberries, first of the year=2|Bitter greens, a bunch=1|Pumpkin, enormous=2|Bruised fruit, half price=1', 'Picked this morning. By somebody else, but this morning.'],
  ['Fish seller', 'Catch', 'fish, fresh or salted', 'fish', '#4f8fb5', 'Eel, still arguing=1|Crab, one claw=1|Fish heads for soup=1|Something with too many eyes=3', 'If it blinks at you, it is fresh.'],
  ['Meat seller', 'Cuts', 'meat, pies and sausages', 'meat', '#b5483c', 'Blood pudding=1|Marrow bones for a dog=1|Haunch of venison=6|Mystery sausage=1~Do not ask', 'I never name them. It makes this part easier.'],
  ['Baker', 'Loaves', 'bread and sweet things', 'bread cakes', '#d9a441', 'Loaf shaped like the ruler=2|Yesterday\'s buns, a sack=1|Braided feast bread=3', 'Warm on this side, cheap on that side.'],
  ['Spice seller', 'Spices', 'spices and dry goods', 'spices', '#d0702c', 'Secret blend, no list=4|Pepper that bites back=6|Pinch of saffron=8|Nose-clearing powder=1', 'Smell first, pay after, sneeze over there.'],
  ['Provisioner', 'Provisions', 'food that keeps on the road', 'provisions', '#8d7448', 'Hard cheese, a wheel older than you=5|Travel cake, brick-shaped=1|Pickled everything, a jar=1', 'It will outlast the road, and possibly you.'],
  ['Cloth merchant', 'Cloth', 'cloth by the bolt', 'cloth', '#7c5aa6', 'Bolt of midnight blue=14|Remnants, a bundle=1|Ribbon, by the yard=1|Flag nobody has claimed=4', 'Feel that. Now feel the price. Both are soft.'],
  ['Clothes seller', 'Clothes', 'clothes, some of them new', 'clothes', '#c0628a', 'Coat with a letter in the lining=7|Boots, one careful owner=2|Hat, loud=3|Wedding shirt, unused=5', 'The stain is part of the pattern.'],
  ['Household goods', 'Pots and Pans', 'pots, soap and lamps', 'home light', '#9b8f7f', 'Pot that never quite comes clean=1|Broom, sturdy=1|Mousetrap, clever=1|Set of cups, five of six=2', 'Everything you forgot you needed.'],
  ['Tool seller', 'Tools', 'tools and ironwork', 'tool iron', '#6c7a86', 'Knife sharpened while you wait=1|Box of odd keys=2|Hinges, squeaky=1', 'Sharp, blunt and heavy. Those are the three shelves.'],
  ['Blade seller', 'Blades', 'second-hand weapons', 'weapon', '#8a3f3f', 'Sword with somebody\'s name on it=12~1d8 slashing|Dagger, matched pair=5~1d4 piercing each|Scabbard, needs a sword=3', 'Every one of these has a story. Most of them end badly.'],
  ['Herb seller', 'Herbs', 'herbs and simple cures', 'herbs remedy', '#4c8a6c', 'Tea for bad dreams=2|Poultice, smells terrible=2|Nettle ointment=1|Lucky clover, probably=1', 'Tell me where it hurts, and how much you can spend.'],
  ['Book peddler', 'Pages', 'books, paper and maps', 'book paper map', '#80603e', 'Diary, lock intact=4|Almanac, last year\'s=1|Love poems, returned=1|Map with a hole in the best part=3', 'Reading is free for the first page.'],
  ['Charm seller', 'Charms', 'charms and good luck', 'charm', '#8f4f9e', 'Charm against pickpockets=2|Luck, used once=3|Blue bead for a baby=1|Curse, returned to sender=9', 'You walked under a ladder on the way here. I am only mentioning it.'],
  ['Jewel seller', 'Shinies', 'rings and finery', 'jewel', '#c9a227', 'Ring that fits nobody=8|Glass ruby, honest about it=2|Locket with a stranger inside=6', 'Look with your eyes, please. The guard looks with his.'],
  ['Animal dealer', 'Beasts', 'small animals in cages', 'pets', '#7a9a3a', 'Goat, opinionated=3|Three-legged cat, best in the box=1|Hen, lays when she likes=1|Box of crickets=1', 'That one likes you. That one bites. That one does both.'],
  ['Curio dealer', 'Curiosities', 'old things from older places', 'treasure', '#5d6b9a', 'Key found in a fish=3|Tooth, very large=5|Stone head, looks like you=9', 'Found it. Dug it up. Won it. Those are the only three answers.'],
  ['Hot food seller', 'Kitchen', 'hot food in your hand', 'hot supper', '#c2562e', 'Something on a stick=1|Dumplings, six=1|Fried dough with honey=1|Chili dare, no refunds=2~Constitution save to look calm', 'Eat it while it is hot. Do not look at it while it is hot.'],
  ['Scent seller', 'Scents', 'perfume, oils and soap', 'scent', '#b57fa8', 'Perfume called Regret=7|Soap shaped like a swan=1|Bottle of sea air=2', 'One drop. No, one. Oh dear.'],
  ['Instrument seller', 'Tunes', 'instruments and songs', 'music', '#3f8c8c', 'Whistle, very annoying=1|Song about this market=1|Drum with a dent=2', 'If you play that tune, you have to buy it.'],
  ['Wine and ale seller', 'Barrels', 'drink by the cup or barrel', 'drink', '#7d3550', 'Cup of whatever is open=1|Plum wine, home-made=2|Empty barrel=1', 'Taste it. Taste it again. Now we are friends.'],
  ['Saddler', 'Leather', 'tack and leather', 'tack', '#8b5a34', 'Belt, long enough for an ogre=3|Dog collar, spiked=2|Saddlebag with a false bottom=6', 'If it creaks, it is quality.'],
  // each mood has a trade or two of its own
  ['Grave goods seller', 'Comforts', 'candles, veils and holy things', 'grave holy', '#4c4c58', 'Garlic, by the string=1|Bell to hang on a door=2|Letter to the dead, delivered=4', 'Buy before you need it. Everyone wishes they had.', 'dark shadow'],
  ['Small magics seller', 'Wonders', 'small magics that mostly work', 'trinket', '#4a78c4', 'Spark in a jar=5|Coin that lands on its edge=6|Bean, do not plant=8', 'It works. I will not say how often.', 'high fey magi'],
  ['Gadget seller', 'Gears', 'gadgets and spare parts', 'gadget', '#a8743a', 'Wind-up mouse=2|Self-stirring spoon=4|Bag of parts, no instructions=2', 'Wind it, stand back, enjoy.', 'steam'],
  ['Crystal seller', 'Glow', 'crystals and rune chalk', 'crystal', '#3fa7b5', 'Crystal that hums off key=3|Rune, slightly wrong=2|Night light, floating=5', 'Do not let the two on the left touch.', 'magi'],
  ['Ship\'s dealer', 'Salvage', 'rope, sail and salvage', 'sea', '#3d6f8f', 'Bottle with a message in it=3|Figurehead, sad=12|Net, mended twice=2', 'It all came off a ship. The ship no longer minds.', 'pirate'],
  ['Trapper', 'Furs', 'furs and winter gear', 'camp', '#7b6a58', 'Wolf pelt=6|Fur hood=3|Antler comb=1|Bear grease, a tub=1', 'Winter is coming. It is always coming.', 'norse'],
  ['Lamp and rug seller', 'Treasures', 'rugs, lamps and brass', 'odd', '#b8433a', 'Rug, small, stays on the ground=8|Brass lamp, tarnished=5|Water pipe=4|Tea set, brass=6', 'For you, a special price. For everyone, a special price.', 'desert'],
  ['Goblin trader', 'Bargains', 'things that should not have a price', 'odd', '#6f9a2f', 'Your own lost button=1|Wish, small and crooked=20|Laugh, second-hand=2|Pebble, very important=3', 'We take coin. Or the color of your eyes. Coin is easier.', 'fey shadow']
];
// under the market, for those who know to go down there
const UNDER_TRADES = [
  ['Fence', 'Finds', 'things that fell off a cart', 'burglar', '#3c3c44', 'Ring, engraved to somebody else=9|Crate, do not open here=15', 'You did not see me. I did not see you. Lovely to meet you.'],
  ['Poison seller', 'Tonics', 'bottles without labels', 'poison', '#47613a', 'Antidote, in case=30~Ends one poison|Bottle marked NOT WINE=8', 'Gloves on, please.'],
  ['Dealer in secrets', 'Whispers', 'odd things and other people\'s secrets', 'odd', '#55406b', 'Where the guards drink=2|Who owes whom=10|Password, good until dawn=6', 'Questions cost extra. That was one.']
];
const MARKET_TALK = L('Every stall here pays me for its spot. Tell me what you need, and I will point.|Welcome. Watch your purse. If you lose it, tell me, and we will both be sad.|No shoving, no spells, no haggling before noon. What are you after?|I know every stall, every price and every lie. Who are you looking for?');
// a town that lives from something sells it: that stall comes first and takes the place of one like it
function ownStall(theme, poi, ref, out) {
  const o = world && !poi.ruined ? ownOf(world, poi) : null; if (!o) return out; const [type, sign, sells, shelves, , goods, say] = OWN_TRADES[o.trade][4], r = makeRng(poi.seed + hashStr(ref + '|own stall')), who = person(theme, r, poi), like = out.findIndex(m => m.shelves.split(' ').some(k => shelves.split(' ').includes(k))); out.splice(like < 0 ? out.length - 1 : like, 1);
  out.unshift({ id: ref + '~own', stall: 1, name: `${who.given}'s ${sign}`, type, sells, shelves, cloth: OWN_COLORS[o.color][0], goods, say, owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS), wares: [], heap: OWN_TRADES[o.trade][5] }); return out;
}
const isMarket = s => !!s && (s.id === 'm-market' || s.id === 'x-market');
function merchantsOf(theme, poi, ref, quay, under) {
  const r = makeRng(poi.seed + hashStr(ref + (under ? '|under' : '|stalls'))), out = [], shelves = new Set(), names = new Set(), want = under ? { capital: 3, city: 2 }[poi.kind] || 1 : { capital: 14, city: 11, town: 8 }[poi.kind] || 6;
  const take = q => { if (!q || out.length >= want || q[3].split(' ').some(k => shelves.has(k))) return; q[3].split(' ').forEach(k => shelves.add(k)); let who = person(theme, r, poi); for (let i = 0; i < 9 && names.has(who.given); i++) who = person(theme, r, poi); names.add(who.given); out.push({ id: `${ref}~${under ? 'u' : ''}${out.length}`, stall: 1, name: `${who.given}'s ${q[1]}`, type: q[0], sells: q[2], shelves: q[3], cloth: q[4], goods: q[5], say: q[6], owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS), wares: [] }); };
  if (under) { r.shuffle(UNDER_TRADES.slice()).forEach(take); return out; }
  const by = n => STALL_TRADES.find(q => q[0] === n), own = STALL_TRADES.filter(q => q[7] && q[7].split(' ').includes(theme));
  if (quay) ['Fish seller', 'Ship\'s dealer', 'Spice seller'].forEach(n => take(by(n))); else { take(by('Greengrocer')); take(by(r.pick(['Fish seller', 'Meat seller', 'Baker']))); }
  if (own.length) take(r.pick(own)); r.shuffle(STALL_TRADES.filter(q => !q[7])).forEach(take); return ownStall(theme, poi, ref, r.shuffle(out));
}
