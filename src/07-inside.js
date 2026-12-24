// ---------- inside the buildings of a town ----------
// Every shop, big building and house opens as a small encounter map. The plan comes from the kind of
// building, the furniture and finds from the mood and the people who live there.
// A "site" stands in for a place: { inside, of: the town, ref: 's3' | 'm-temple' | 'h12' | 'b:x,y' }.
// What the storyteller changes is kept on the town as insides: { ref: { reroll, plan, extras } }.

// size: squares, before the town's own scale. g: ground floor, u: upstairs, d: cellar. Rooms are "Name/floor/furniture".
// The first room of each floor is the one all the others open from; # makes it a corridor.
// floors: w wood, s stone, t tile, d dirt, g grass. Furniture is "thing*how many".
const INSIDE = {
  tavern: { size: [15, 12], g: 'Common room/w/bar,booth*2,hearth,rtable*5,keg*2|Kitchen/s/oven,table,shelf*2,sack*2|Pantry/w/barrel*3,crate*2,sack', u: '#Landing/w/|Guest room/w/bed,wardrobe|Guest room/w/bed,table|Guest room/w/bed*2|Best room/w/bed,desk,rug,wardrobe', d: 'Beer cellar/s/keg*5,barrel*3,crate*2|Old tunnel/d/rubble*2,crate' },
  cafe: { size: [13, 10], g: 'Front room/t/counter,rtable*7,plant*2|Kitchen/s/oven,table*2,shelf,sack|Private booth/w/rtable,rug,shelf', u: 'Owner\'s rooms/w/bed,wardrobe,desk,rug|Store/w/crate*3,sack*2' },
  bakery: { size: [12, 10], g: 'Shop/t/counter,shelf*2,rtable|Bakehouse/s/oven*2,table*2,sack*2|Flour store/w/sack*5,barrel', u: 'Family room/w/table,hearth,rug|Bedroom/w/bed*2,wardrobe' },
  butcher: { size: [12, 9], g: 'Shop/t/counter,table*3,hook*3,barrel*2|Cutting room/s/table*2,hook*4|Smokehouse/s/hook*4,hearth', d: 'Cold cellar/s/hook*4,barrel*3,crate|Drain/s/rubble*2' },
  smith: { size: [13, 11], g: 'Forge floor/s/counter,forge,anvil*3,workbench*2,rack*4,barrel,dummy*2|Finished goods store/s/rack*4,crate|Coal store/d/rubble*2,sack*2,crate', u: 'Family room/w/table,hearth,rug|Bedroom/w/bed*2,wardrobe', d: 'Strongroom/s/rack*3,crate*2|Old vault/s/rubble,crate' },
  workshop: { size: [13, 10], g: 'Showroom/w/counter,shelf*3,table*3,aisle*2|Workshop/w/workbench*3,crate,table,barrel|Store/w/crate*4,shelf', u: 'Living room/w/table,hearth,rug|Bedroom/w/bed,wardrobe,desk' },
  works: { size: [16, 12], g: 'Work floor/s/golem*3,workbench*3,gear*2,crate*2|Office/w/desk,shelf*2|Parts store/s/crate*4,gear,shelf', d: 'Scrap cellar/s/gear*3,rubble*3,golem' },
  potions: { size: [12, 10], g: 'Shop/t/counter,aisle*3,shelf*4,plant|Still room/s/cauldron*2,workbench,shelf*2|Treatment room/w/bed*2,table,shelf', u: 'Study/w/desk,shelf*3,rug|Bedroom/w/bed,wardrobe', d: 'Ingredient cellar/s/shelf*3,barrel*2,crate|Locked store/s/shelf*2,cauldron' },
  still: { size: [15, 11], g: 'Still room/s/still*2,keg*3,barrel*3|Tasting bar/w/bar,rtable*3|Office/w/desk,shelf', d: 'Barrel cellar/s/keg*7,barrel*4|Hidden dock/s/crate*3,rubble' },
  crystals: { size: [14, 11], g: 'Cutting floor/t/crystal*5,workbench*4,crate,gear|Trade counter/t/counter,shelf*2|Strongroom/s/crystal*2,crate*2', d: 'Charging vault/s/crystal*5,gear*2|Waste store/s/rubble*3,crystal' },
  stable: { size: [17, 12], g: 'Stable hall/d/stall*8,sack*2,cart|Tack room/w/rack*2,shelf,table|Hay store/d/sack*5,crate', u: 'Loft/w/sack*4,bed*2,crate|Groom\'s room/w/bed,table' },
  pets: { size: [13, 10], g: 'Shop/w/counter,cage*6,aisle*2,shelf,plant|Back room/s/cage*6,sack*2|Quarantine/s/cage*2,table', u: 'Owner\'s rooms/w/bed,wardrobe,cage,rug|Nursery/w/cage*3,hearth' },
  books: { size: [13, 11], g: 'Reading room/w/counter,aisle*3,shelf*5,rtable*2|Copying room/w/desk*4,shelf|Locked stacks/w/shelf*6', u: 'Study/w/desk,shelf*3,rug,globe|Bedroom/w/bed,wardrobe', d: 'Archive/s/shelf*6,crate*2|Sealed room/s/shelf*2,lectern' },
  bank: { size: [13, 10], g: 'Front hall/t/counter,rtable*3,plant*2,bench*3,strongbox|Office/w/desk,shelf*2,rug|Strongroom/s/strongbox*4,shelf', u: 'Parlour/w/rtable,hearth,rug,shelf|Bedroom/w/bed,wardrobe', d: 'Vault/s/strongbox*5,crate|Guard room/s/rack,table' },
  cloth: { size: [12, 10], g: 'Shop/w/counter,rug,aisle*2,roll*3,dummy*3|Sewing room/w/workbench*2,table*2,roll*2|Fitting room/w/mirror*2,bench,rug', u: 'Family room/w/table,hearth|Bedroom/w/bed*2,wardrobe' },
  mystic: { size: [11, 9], g: 'Parlour/w/rtable*2,rug,shelf*2,mirror,candles*2|Back room/w/altar,candles*3,shelf,urn*2|Bedroom/w/bed,wardrobe', d: 'Circle room/s/circle,candles*4,shelf|Bone store/s/bones*2,urn*3' },
  undertaker: { size: [13, 10], g: 'Viewing room/w/coffin,bench*4,candles*2,plant|Workshop/w/coffin*2,workbench*2,crate|Preparation room/s/table*2,shelf*2,barrel', u: 'Family room/w/table,hearth,rug|Bedroom/w/bed*2,wardrobe', d: 'Cold room/s/coffin*5,candles|Old crypt/s/tomb*2,bones' },
  ship: { size: [18, 13], g: 'Slipway/w/hull,barrel*2,crate*3,workbench|Chandlery/w/counter,shelf*2,coil*2|Pattern loft/w/desk,roll*2,shelf', u: 'Office/w/desk,shelf*2,globe|Bunks/w/bed*3,crate' },
  powder: { size: [14, 11], g: 'Warehouse/s/crate*7,barrel*5|Counter/w/counter,shelf|Locked store/s/crate*4,strongbox,rack', d: 'Hidden cellar/s/crate*5,barrel*2|Smugglers\' tunnel/d/rubble*2,crate' },
  inkden: { size: [10, 9], g: 'Parlour/w/bed*2,table*2,mirror,shelf|Back room/w/table,shelf*2,crate', u: 'Bedroom/w/bed,wardrobe,rug|Store/w/crate*2' },
  stage: { size: [15, 12], g: 'Hall/w/stage,bench*8,keg|Dressing room/w/mirror*2,wardrobe*2,rug|Props store/w/crate*3,dummy*2,throne' },
  guild: { size: [17, 13], g: 'Guild hall/w/hearth,longtable*3,board,keg,rug|Guildmaster\'s office/w/desk,shelf*2,rug|Trophy room/w/statue*2,rack*2,bones|Kitchen/s/oven,table,barrel', u: '#Gallery/w/|Bunk room/w/bed*4|Map room/w/table*2,globe,shelf|Archive/w/shelf*4,desk|Training loft/w/dummy*3,rack', d: 'Vault/s/strongbox*4,shelf|Practice cellar/s/dummy*2,rack*2' },
  general: { size: [13, 10], g: 'Shop/w/counter,aisle*4,shelf*4,crate*2,barrel*2|Store room/w/crate*4,sack*2,barrel|Office/w/desk,shelf', u: 'Family room/w/table,hearth,rug|Bedroom/w/bed*2,wardrobe', d: 'Cellar/s/barrel*2,crate*3,sack*2|Walled-off corner/d/rubble*2' },
  shrine: { size: [12, 13], g: 'Prayer hall/s/altar,pew*6,candles*2|Vestry/w/wardrobe,desk,shelf|Healer\'s cell/s/bed*2,table', d: 'Crypt/s/tomb*4,candles*2|Sealed vault/s/tomb,urn*2,statue' },
  house: { size: [10, 8], g: 'Living room/w/hearth,table,rug,shelf|Kitchen/s/oven,table,barrel', u: 'Bedroom/w/bed,wardrobe,rug|Small bedroom/w/bed,crate', d: 'Root cellar/d/sack*3,barrel*2,shelf' },
  mill: { size: [13, 11], g: 'Grinding floor/w/millstone,sack*6,gear|Grain store/w/sack*6,crate|Miller\'s room/w/bed,table,hearth', u: 'Upper floor/w/gear*2,sack*4|Bin loft/w/sack*4,crate' },
  castle: { size: [23, 17], g: 'Great hall/s/throne,longtable*4,hearth*2,statue*2,rug|Guard room/s/rack*2,table,bed*2|Kitchen/s/oven*2,table*2,barrel*2|Chapel/s/altar,pew*2,candles*2|Armory/s/rack*5,dummy|Steward\'s office/w/desk,shelf*2,rug', u: '#Long gallery/s/|Ruler\'s chamber/w/bed,wardrobe,rug,hearth|Council room/w/longtable,shelf,globe|Library/w/shelf*6,desk|Guest chamber/w/bed,table,rug|Treasury/s/strongbox*4,statue', d: '#Cell passage/s/|Cell/s/bed|Cell/s/bed,bones|Gaoler\'s room/s/table,rack|Wine cellar/s/keg*4,barrel*2|Forgotten cell/s/bones*2,rubble' },
  temple: { size: [18, 19], g: 'Nave/s/altar,pew*10,candles*4,statue*2|Vestry/w/wardrobe*2,desk|Side chapel/s/altar,candles*2,bench|Infirmary/s/bed*4,table|Library/w/shelf*4,desk', d: 'Undercroft/s/tomb*5,candles*2,statue|Reliquary/s/strongbox*2,altar|Bone room/s/bones*3,urn*3' },
  chapel: { size: [13, 13], g: 'Meeting hall/w/lectern,pew*8,hearth|Back room/w/table,shelf,barrel|Bell room/s/bell,crate', d: 'Storm cellar/d/barrel*3,bench*2,sack*2' },
  civic: { size: [19, 14], g: 'Public hall/t/counter,bench*5,board,statue*2|Clerks\' office/w/desk*4,shelf*2|Court room/w/lectern,pew*4,desk|Records room/w/shelf*6|Tax office/w/desk,strongbox*2', u: '#Upper hall/w/|Council chamber/w/longtable*2,rug,statue|Ruler\'s office/w/desk,shelf*2,rug,globe|Map room/w/table*2,shelf*2|Clerk\'s bedroom/w/bed,wardrobe', d: 'Deep archive/s/shelf*8,crate*2|Holding cell/s/bed*2' },
  market: { size: [22, 16], g: 'Market floor/s/mstall*9,crate*3,barrel*3|Weights office/w/desk,shelf,strongbox|Cold store/s/barrel*3,hook*3,crate*2|Porters\' room/w/table,bench*2', d: 'Under-market/s/mstall*3,crate*4|Sealed arch/d/rubble*3' },
  barracks: { size: [20, 15], g: 'Muster hall/s/longtable*2,rack*3,dummy*3,board|Armory/s/rack*6|Captain\'s office/w/desk,shelf,bed|Mess kitchen/s/oven,table*2,barrel*2|Holding cell/s/bed*2', u: '#Corridor/w/|Bunk room/w/bed*6|Bunk room/w/bed*6|Sergeants\' room/w/bed*2,table|Washroom/s/barrel*3,bench' },
  academy: { size: [21, 16], g: 'Lecture hall/w/lectern,pew*10,globe,board|Library/w/shelf*8,desk*2|Laboratory/s/cauldron,workbench*3,shelf*2|Dean\'s office/w/desk,shelf*2,rug|Specimen room/s/cage*3,shelf*2,bones', u: '#Corridor/w/|Dormitory/w/bed*5|Dormitory/w/bed*5|Observatory/w/telescope,desk,globe|Study/w/desk*3,shelf', d: 'Restricted stacks/s/shelf*8|Summoning room/s/circle,candles*4' },
  arena: { size: [25, 19], g: 'The ring/d/pit,bench*10|Fighters\' room/s/bench*3,rack*2,dummy|Beast pens/d/cage*5,bones|Betting office/w/counter,strongbox|Surgeon/s/bed*2,table', d: 'Tunnels/s/crate*3,rack|Deep pens/d/cage*4,bones*2' },
  prison: { size: [19, 17], g: '#Cell row/s/|Guard room/s/table,rack*2,bench|Warden\'s office/w/desk,shelf,strongbox|Cell/s/bed,barrel|Cell/s/bed|Cell/s/bed,bones|Cell/s/bed,barrel', d: '#Lower cells/s/|Solitary/s/bones|Interrogation room/s/table,rack,brazier|Flooded cell/s/rubble|Cell/s/bed' }
};
// which plan a kind of shop uses; the first match wins, and anything unknown is a general store
const INSIDE_FOR = [
  [/distill|brewer|rum\b/i, 'still'], [/stable|camel|livery/i, 'stable'], [/\binn\b|tavern|mead|\bpub\b|alehouse/i, 'tavern'], [/tea room|coffee|noodle|restaurant|cafe/i, 'cafe'], [/baker/i, 'bakery'], [/butcher|fish/i, 'butcher'],
  [/crystal/i, 'crystals'], [/golem|rune mechanic|clockwork|foundry/i, 'works'], [/shipw|shipb|airship|skyship|ferry|boat/i, 'ship'], [/smith|monster hunter|armou?r|weapon/i, 'smith'], [/potion|apothec|heal|poison|perfum|implant|blood|herb/i, 'potions'],
  [/familiar|pets|menagerie/i, 'pets'], [/book|scribe|patent|chart|archive|name dealer|librar/i, 'books'], [/money|jewel|pawn|bank|favor/i, 'bank'], [/tailor|furrier|carpet|\bhat\b|cloth/i, 'cloth'], [/undertak|tomb|mourner|coffin/i, 'undertaker'],
  [/fortune|seer|voodoo|enchant|relic|spell|mirror|dream/i, 'mystic'], [/tattoo|barber/i, 'inkden'], [/powder|fence|warehouse|smuggl/i, 'powder'], [/guild/i, 'guild'], [/skald|theat|playhouse|music hall/i, 'stage'], [/temple|shrine|church|chapel/i, 'shrine'],
  [/\bmill\b/i, 'mill'], [/carpent|tinker|clock|prosthet|wand|rune|music box|fletch|workshop/i, 'workshop']
];
const planOf = (text, other) => (INSIDE_FOR.find(q => q[0].test(text)) || [0, other])[1];

// ----- what the mood and the people add. rooms get one or two of these -----
const MOOD_DECOR = { dark: 'candles|coffin|candles|bones', high: 'plant|rug|candles|shelf', steam: 'gear|pipes|gear|pipes', magi: 'crystal|pipes|crystal|plant', pirate: 'coil|barrel|crate|cannon', norse: 'rug|keg|rack|hearth', desert: 'rug|urn|cushions|brazier', shadow: 'mirror|candles|web|web', fey: 'shroom|plant|vines|vines' };
const FOLK_DECOR = { elf: 'plant|vines|plant', dwarf: 'anvil|keg|statue', halfling: 'sack|plant|barrel', gnome: 'gear|workbench|gear', orc: 'rack|bones|rug', goblin: 'rubble|crate|bones', dragonkin: 'brazier|statue|brazier' };
const MOOD_SIGHTS = {
  dark: 'Salt has been poured along every windowsill.|A row of black candles has burned down to stubs.|Somebody has nailed the shutters closed from the inside.|Crows scratch at the roof and will not be shooed away.',
  high: 'A small charm over the door chimes when strangers come in.|Bunches of drying herbs hang from the beams.|A cat watches from the highest shelf and misses nothing.|A framed quest notice hangs here, marked "Done, mostly".',
  steam: 'A pipe in the wall knocks in a regular pattern.|Everything wears a thin coat of soot, except one drawer handle.|A brass gauge on the wall creeps towards the red.|Gaslight hisses, dims and recovers.',
  magi: 'A rune lamp follows whoever is talking.|Dust hangs in the air here and never lands.|The ward on the door is three years out of date.|A hum in the floor makes teeth itch.',
  pirate: 'A ship\'s bell hangs here, with the name filed off.|The floor slopes like a deck in a light swell.|Sand, rope ends and one gold tooth lie under the furniture.|A parrot repeats half of somebody\'s secret.',
  norse: 'Shields hang along the beams, each with a story and a dent.|A draught brings in snow under the door.|The doorposts are carved with a very long argument.|Furs are piled so deep that something could sleep in them.',
  desert: 'A carved screen throws patterns across the floor.|A jug of water stands by the door, free to anyone.|Sand has been swept into a neat spiral.|The room is cool, dim and smells of cardamom.',
  shadow: 'The shadows in here point the wrong way.|Every clock has stopped at a different hour.|There is dust on everything but the mirror.|The room is the exact opposite of warm.',
  fey: 'The furniture grew here, and is still growing.|Every chair has been set for a guest of a different size.|A moth the size of a hand reads over people\'s shoulders.|The door was blue on the way in.'
};
const FOLK_SIGHTS = {
  elf: 'The beams are living wood, and have been trained, not cut.|There is no lock on the door, and everyone knows why.', dwarf: 'The stonework is older and better than the rest of the street.|Family names are cut into the hearthstone, nine deep.', halfling: 'The door handles are at waist height, and the beams are at eye level.|There is food on every flat surface.', gnome: 'A small machine in the corner does something, slowly.|A sign reads "Do not", and nothing more.',
  orc: 'A painted circle on the floor is for settling arguments.|Tusks over the door count three generations of owners.', goblin: 'Nothing in here was bought, and nothing matches.|There are three ways out, and two of them are hidden.', dragonkin: 'A brazier burns for the ancestors and must not go out.|The doors are broad enough for wings nobody has.'
};
const INSIDE_SIGHTS = L('A floorboard creaks in the same place every time.|There is a fresh scrape where something heavy was dragged.|Voices carry badly through this wall, or very well through that one.|Somebody left in a hurry and did not finish their drink.|A window here opens onto an easy climb down.|One shelf is much cleaner than the others.|A trapdoor shape shows under the dust, but it is only a stain.|The furniture has been moved to keep the door in view.|A ledger lies open, and the last page is torn out.|A child\'s drawing shows the building with one room too many.|The lamp here is never lit, says everyone, quickly.|Two sets of muddy footprints, and one set goes nowhere.');
const RUIN_SIGHTS = L('The roof has gone, and grass grows between the boards.|Everything worth taking was taken long ago.|The walls are black with old smoke.|Half the floor has fallen in.|Someone has camped here, and not long ago.|A name is scratched into the plaster, over and over.');

// ----- an ordinary day: something to talk about, with nobody to fight -----
const SCENES = {
  any: 'Business is slow, and everyone has time to talk|Two neighbours are arguing over a fence and want a stranger to settle it|A delivery is late, and somebody could be paid to find out why|The place is being cleaned from top to bottom before an important visit|A birthday is being celebrated, and strangers are handed cake|Somebody has lost a ring and is checking under everything',
  tavern: 'A storyteller has the whole room listening, and keeps getting one detail wrong|A drinking contest needs one more challenger|Every room is taken, unless somebody agrees to share|A wedding party has run out of food and is sending out for more', cafe: 'Two regulars have played the same board game for nine days, and bets are open|A new dish is on the menu, and the cook wants honest opinions',
  bakery: 'Forty loaves are due by noon, and the apprentice has not turned up|A cake has been ordered for somebody whose name nobody can read', butcher: 'There is a queue to the door and a rumour about the price of meat|A prize catch is on show, and three people claim it',
  smith: 'A customer wants an old family blade mended, and the smith says it is not that old|An apprentice is making a first sword, and it is not going well', workshop: 'A half-finished commission is the talk of the street, and nobody will say who ordered it|A clever new design needs somebody brave to try it',
  works: 'A new machine is being shown off, and it nearly works|The workers are asking for better pay, politely so far', potions: 'A patient needs a herb that only grows outside the walls|Two labels have been swapped, and everyone is being very careful',
  still: 'A new batch is ready, and tasters are wanted|A judge is due from the brewers\' fair, and nerves are showing', crystals: 'A buyer is haggling over a stone that hums when the owner lies|A rare stone is being cut today, and the room is holding its breath',
  stable: 'A mare is about to foal, and extra hands are welcome|A fine animal has been left here for weeks, and nobody has come for it', pets: 'Something small has escaped, and it is very fast|A child is trying to choose a pet, and has been for two hours',
  books: 'A scholar will pay for a book that is out on loan to somebody difficult|A letter needs reading aloud, and the person it is for is nervous', bank: 'An old debt has been paid off by a stranger, and the family wants to know why|A valuable piece is being appraised, and the news will not be good',
  cloth: 'A costume is needed by tonight, and the customer cannot decide|An official is being fitted, and talks far too freely', mystic: 'Everyone has been given the same fortune this week|A widow has come with one question and is afraid to ask it',
  undertaker: 'A family is here to say goodbye, and one mourner is a stranger to them all|The plans for a very grand funeral keep changing', ship: 'A new vessel needs a name before it is launched|A captain is hiring, and will not say where the voyage is going',
  powder: 'The stock is being counted, and the numbers do not match|A buyer wants something moved quietly and pays well', inkden: 'A sailor wants a name covered up, and the story is worth hearing|A customer has fainted and is being fanned with a menu', stage: 'A rehearsal is under way, and the lead has lost their voice|The audience is split over last night\'s ending',
  guild: 'New jobs have gone up on the board, and one has been there for years|A new member is being sworn in, and the toasts are long', castle: 'Petitioners are waiting to be heard, and the line is not moving|A feast is being prepared, and the seating plan is a disaster',
  temple: 'A service is about to begin, and the choir is one voice short|Pilgrims have arrived with a gift that nobody knows how to refuse', shrine: 'A quiet blessing is being said for somebody setting out today|The candles have been paid for by someone who will not give their name', chapel: 'The whole village is here to vote on something small and has been for hours|A harvest supper needs tables moved and gossip shared',
  civic: 'A queue of people all need the same stamp, and the clerk has lost it|A public hearing about a bridge has become a hearing about everything', market: 'It is the busiest hour, and a juggler is making it worse|A merchant is selling something at a price that makes the others nervous',
  barracks: 'Recruits are drilling, badly|It is pay day, and the dice are out', academy: 'An exam is being held, and one student has a very good excuse|A visiting lecturer is drawing a crowd and a few hecklers', arena: 'It is a training day, and anyone may watch|Tickets for the next show are on sale, and there are two lines',
  prison: 'It is visiting hour, and one prisoner has no visitor again|A prisoner says they are innocent, and the warden is starting to agree', mill: 'Farmers are waiting for their flour and trading news|The wheel has stopped, and everyone has a theory', house: 'Dinner is nearly ready, and there is enough for guests|The family is packing for a journey they have put off twice|A child is proud of something found by the river'
};
const VISITORS = { tavern: 3, cafe: 3, guild: 3, market: 3, temple: 3, stage: 3, castle: 3, civic: 3, academy: 3, arena: 3, chapel: 3, house: 0, mill: 1, prison: 1 };
const VISIT_WHY = L('is passing the time|is waiting for a friend who is late|is here to collect an order|is looking for work|has news from the next town and wants to share it|is trying not to be noticed|would like to buy somebody a drink or a pie|has a small favour to ask|is complaining about the price|is here most days and knows everybody|is new in town and lost|is hoping somebody will ask about their hat');

// ----- trouble, for when the storyteller wants a fight: [text, who, where]. who is gang, beast or strange. where is hub, back, low (the cellar) or high (upstairs) -----
const TROUBLES = {
  any: [['A gang has come for its protection money, and tonight the price has gone up', 'gang', 'hub'], ['Burglars are already inside, and they were told the place would be empty', 'gang', 'back'], ['Something has moved in below and is picking off whoever goes down for supplies', 'beast', 'low'], ['One of the people here is not who they say they are, and has friends close by', 'gang', 'hub'], ['A delivery arrived this morning, and the thing inside has just woken up', 'strange', 'back']],
  tavern: [['A card game has gone wrong, and the losers brought friends', 'gang', 'hub'], ['A guest upstairs has been dead for two days, and will not lie still', 'strange', 'high']],
  smith: [['Raiders want the finished weapons, and mean to test them on the way out', 'gang', 'hub'], ['The last thing forged here moves on its own', 'strange', 'back']],
  potions: [['A bad batch has boiled over, and what climbed out of it is hungry', 'strange', 'back']],
  works: [['A machine has misread its orders and locked the doors', 'strange', 'hub']], crystals: [['A cracked crystal is letting something through', 'strange', 'hub']],
  stable: [['Something has got in among the animals, and the doors are barred from outside', 'beast', 'hub']], pets: [['Every cage is open, and the biggest one was never on the price list', 'beast', 'back']],
  books: [['A book that should have stayed shut has been read aloud', 'strange', 'back']], bank: [['It is a robbery, and they have already taken hostages', 'gang', 'hub']],
  undertaker: [['This week\'s customers have started to sit up', 'strange', 'back']], mystic: [['The last question was answered by something that has not left', 'strange', 'hub']],
  powder: [['Smugglers have come early for their goods and want no witnesses', 'gang', 'back']], guild: [['A rival company has come to settle a contract with knives', 'gang', 'hub']],
  castle: [['Assassins came in with the kitchen deliveries', 'gang', 'hub'], ['A prisoner nobody remembers has broken out of the lowest cell', 'strange', 'low']],
  temple: [['The dead below have stopped resting', 'strange', 'low'], ['Robbers are after the relic, and one of them wears the robes', 'gang', 'back']], shrine: [['The dead below have stopped resting', 'strange', 'low']],
  barracks: [['Half the guard has been bought, and tonight they find out which half', 'gang', 'hub']], academy: [['A student\'s project has got loose and is marking its own work', 'strange', 'back']],
  arena: [['The beast for the main event has broken its chain', 'beast', 'hub']], prison: [['The prisoners have the keys, and somebody gave them up willingly', 'gang', 'hub']],
  market: [['Pickpockets have cornered a guard, and the crowd is turning into a riot', 'gang', 'hub']], civic: [['Armed men are burning the records, starting with one name', 'gang', 'back']]
};
const RUIN_TROUBLES = [['Something has made its nest in here', 'beast', 'hub'], ['The people who died here have not gone', 'strange', 'hub'], ['Looters have claimed the place and do not share', 'gang', 'hub']];
const TROUBLE_WHO = {
  gang: /bandit|cultist|raider|pirate$|deckhand|thug|scavenger|goblin|robber|cutthroat|marine|berserker|gunner|engineer|hunter|knight|captain/i,
  beast: /rat|spider|snake|constrictor|hound|moth|pixie|scarab|scorpion|crab|wolf|bear|panther|boar|leech|stalker|jackal/i,
  strange: /corpse|skelet|dead|ghoul|shade|construct|golem|automaton|armour|double|mephit|draugr|drowned|mummy|wight|sprite|drone|hag|guardian/i
};
const FLOOR_OF = { low: 'Cellar', high: 'Upstairs' };
const INSIDE_PLANS = Object.keys(INSIDE);
const troublesFor = site => site.of.ruined ? RUIN_TROUBLES : [...(TROUBLES[site.about.plan] || []), ...TROUBLES.any].filter(q => !FLOOR_OF[q[2]] || INSIDE[site.about.plan][q[2] === 'low' ? 'd' : 'u']);
const GUARDED = { castle: 'guard', barracks: 'guard', prison: 'guard', bank: 'guard', civic: 'guard', arena: 'fighter' };

// ----- finding the building -----
const hintOf = s => /cellar|beneath|basement|underground/i.test(s || '') ? 'low' : /upstairs|attic|loft/i.test(s || '') ? 'high' : '';
function siteOf(world, poi, ref) {
  const C = getCity(world, poi), theme = world.doc.params.theme; let key = ref, a = null, name = '', at = [0, 0];
  if (ref[0] === 's') { const s = C.shops.find(q => q.id === ref); if (s) { name = s.name; at = s.at; a = { plan: planOf(s.type, 'general'), label: s.type, who: { name: s.owner, folk: s.folk, does: s.trait, job: 'runs the place' }, secret: s.secret, hint: s.hint }; } }
  if (ref[0] === 'x') { const s = C.shops.find(q => q.id === ref); if (s) { name = s.name; at = s.at; a = { plan: s.harbor || s.yard ? 'ship' : s.quay ? 'market' : s.guild ? 'guild' : planOf(s.type, 'general'), label: s.type, who: { name: s.owner, folk: s.folk, does: s.trait, job: 'runs the place' }, secret: s.secret, hint: s.hint }; } }
  if (ref[0] === 'm') { const k = C.marks.find(q => q.id === ref); if (k) { const w = k.keeper.split(', '); name = k.name; at = k.m; a = { plan: INSIDE[k.kind] ? k.kind : 'civic', label: k.label, who: { name: w[0], folk: w[1], job: `is the ${k.role.toLowerCase()} here` } }; } }
  if (ref[0] === 'h') { const h = C.homes.find(q => q.id === ref); if (h) { name = homeTitle(h); at = h.at; key = houseRef({ m: at }); /* the same house as before anyone was named in it */ a = { plan: planOf(h.name || '', 'house'), label: h.who ? 'Home' : 'Building', who: h.who && { name: h.who.name, folk: h.who.folk, does: h.who.trait, job: `is ${h.who.job}` }, secret: h.who && h.who.secret, hint: h.who && h.who.hint }; } }
  if (ref[0] === 'b') { const r = makeRng(poi.seed + hashStr(ref)), w = person(theme, r, poi), job = r.pick(JOBS); at = ref.slice(2).split(',').map(Number); name = `${w.sur} house`; a = { plan: 'house', label: 'Ordinary house', who: { name: w.name, folk: w.folk, does: r.pick(COMMON_TRAITS), work: job, job: `is ${job}` } }; }
  if (!a) return null; if (poi.ruined) a.who = null;
  return { ...((poi.insides || {})[key] || {}), inside: true, of: poi, ref, key, id: poi.id + '/' + ref, kind: 'inside', name, about: a, seed: poi.seed + hashStr(key), x: poi.x + at[0], y: poi.y + at[1] };
}
const houseRef = b => `b:${b.m[0].toFixed(3)},${b.m[1].toFixed(3)}`;

// ----- the plan: rooms on every floor, then furniture on the one being looked at -----
function splitEven(total, n, r) { const w = Array.from({ length: n }, () => r.range(.8, 1.25)), sum = w.reduce((a, b) => a + b, 0), out = []; let acc = 0, used = 0; w.forEach((v, i) => { acc += v; const to = i === n - 1 ? total : Math.round(total * acc / sum); out.push(to - used); used = to; }); return out; }
function floorPlan(list, W, H, r, low) {
  const rooms = list.map(t => { const [name, floor, set] = t.split('/'); return { name: name.replace('#', ''), hall: name[0] === '#', floor, set: set ? set.split(',') : [] }; }), n = rooms.length - 1, hub = rooms[0], rest = rooms.slice(1), put = (o, x, y, w, h) => Object.assign(o, { x, y, w, h });
  if (hub.hall) {
    const up = low !== 0 && W >= H, long = up ? W : H, cross = up ? H : W, half = Math.ceil(n / 2), c0 = Math.floor((cross - 2) / 2);
    const lay = (l, from, size) => { let p = 0; splitEven(long, l.length, r).forEach((v, i) => { up ? put(l[i], p, from, v, size) : put(l[i], from, p, size, v); p += v; }); };
    up ? put(hub, 0, c0, W, 2) : put(hub, c0, 0, 2, H); lay(rest.slice(0, half), 0, c0); if (n > half) lay(rest.slice(half), c0 + 2, cross - c0 - 2);
  } else {
    const back = clamp(Math.round(H * r.range(.3, .4)), 3, 6), side = clamp(Math.round(W * r.range(.28, .36)), 3, 7), beside = n > 3 ? Math.floor(n / 2) : n && n < 3 && r.chance(.4) ? n : 0, behind = n - beside, top = behind ? back : 0, wide = beside ? side : 0;
    put(hub, 0, top, W - wide, H - top); let p = 0; if (behind) splitEven(W, behind, r).forEach((v, i) => { put(rest[i], p, 0, v, back); p += v; });
    p = top; if (beside) splitEven(H - top, beside, r).forEach((v, i) => { put(rest[behind + i], W - wide, p, wide, v); p += v; });
  }
  if (r.chance(.5)) rooms.forEach(o => { o.x = W - o.x - o.w; }); return rooms;
}
function genInside(doc, site, level) {
  const A = INSIDE[site.about.plan] || INSIDE.general, base = hashStr(site.seed + ':' + (site.reroll || 0)), meta = makeRng(base + 5), plan = site.plan || {}, poi = site.of, theme = doc.params.theme, party = doc.party || { level: 3, size: 4 }, hint = site.about.hint || hintOf(site.about.secret), asked = plan.trouble != null && troublesFor(site)[plan.trouble], need = plan.need || asked && asked[2], deep = need === 'low';
  const k = { small: .82, large: 1.22 }[plan.size] || { village: .9, town: 1, city: 1.05, capital: 1.1 }[poi.kind] || 1, [W, H] = A.size.map(v => Math.max(8, Math.round(v * k * meta.range(.94, 1.1)))), upper = meta() < .65, lower = meta() < .5;
  const floors = [['Ground floor', A.g, 0, 0, W, H]]; if (A.u && (upper || need === 'high' || hint === 'high' || plan.floors === 3)) floors.push(['Upstairs', A.u, 0, 0, W, H]);
  if (A.d && (lower || deep || hint === 'low' || plan.floors === 3 || floors.length < 2 && plan.floors === 2)) { const w = Math.max(8, Math.round(W * .74)), h = Math.max(7, Math.round(H * .74)); floors.push(['Cellar', A.d, Math.floor((W - w) / 2), Math.floor((H - h) / 2), w, h]); }
  if (plan.floors === 1) floors.length = 1; if (plan.floors === 2 && floors.length > 2) floors.splice(deep ? 1 : 2, 1);
  level = clamp(level || 0, 0, floors.length - 1);
  const O = 2, all = floors.map((f, i) => floorPlan(f[1].split('|'), f[4], f[5], makeRng(base + i * 131 + 9), i).map(o => ({ ...o, x: o.x + f[2] + O, y: o.y + f[3] + O }))), f = floors[level], rooms = all[level], r = makeRng(base + level * 7919 + 1);
  const D = { kind: 'inside', house: true, layout: 'house', names: floors.map(q => q[0]), depth: floors.length, level, cellar: f[0] === 'Cellar', ruined: !!poi.ruined, big: W * H > 300, w: W + O * 2, h: H + O * 2, rooms, doors: [], items: [], shapes: [], stairs: [], size: plan.size || 'medium' };
  D.cell = new Uint8Array(D.w * D.h); D.own = new Int16Array(D.w * D.h).fill(-1); D.windows = [];
  rooms.forEach((o, i) => { o.cells = []; o.foes = []; o.folks = []; o.n = i + 1; for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) { S(D, x, y, 1); D.own[y * D.w + x] = i; o.cells.push([x, y]); } D.shapes.push({ r: [o.x, o.y, o.w, o.h] }); });
  // doors: from the main room outwards, until every room can be reached
  const own = (x, y) => x < 0 || y < 0 || x >= D.w || y >= D.h ? -1 : D.own[y * D.w + x], joined = new Set([0]), keep = new Set(), hold = (x, y) => keep.add(y * D.w + x);
  const door = (x, y, v, t, i) => { D.doors.push({ x, y, v, side: 1, t, room: i }); hold(x, y); hold(x + (v ? 1 : 0), y + (v ? 0 : 1)); };
  const border = (a, b) => { const l = []; for (const [x, y] of rooms[a].cells) { if (own(x + 1, y) === b) l.push([x, y, true]); if (own(x - 1, y) === b) l.push([x - 1, y, true]); if (own(x, y + 1) === b) l.push([x, y, false]); if (own(x, y - 1) === b) l.push([x, y - 1, false]); } return l; };
  for (let more = true; more && joined.size < rooms.length;) { more = false; for (const a of [...joined]) for (let b = 1; b < rooms.length; b++) if (!joined.has(b)) { const l = border(a, b); if (!l.length) continue; const m = l.length > 2 ? l.slice(1, -1) : l, q = r.pick(m), nm = rooms[b].name; door(q[0], q[1], q[2], /^(cell|holding|forgotten cell|solitary|flooded cell)/i.test(nm) ? 'gate' : /vault|strong|treasury|armory|locked|sealed|restricted/i.test(nm) ? 'locked' : /walled|hidden|smuggler|tunnel/i.test(nm) ? 'secret' : r.chance(.18) ? 'open' : 'door', b); joined.add(b); more = true; } }
  if (!level) { const o = rooms[0], x = o.x + Math.floor(o.w / 2) - (o.hall ? 1 : r.int(0, 1)), y = o.y + o.h - 1; for (let q = 0; q < (D.big || o.hall ? 2 : 1); q++) { door(x + q, y, false, 'door', -1); } D.entry = [x, y]; hold(x, y - 1); const back = rooms.slice(1).find(q => q.y === O && !/vault|strong|cell|locked|stacks|treasury/i.test(q.name)); if (back && r.chance(.55)) door(back.x + Math.floor(back.w / 2), O - 1, false, 'door', -1); }
  // stairs sit in the same square on both floors they join, when the rooms allow it
  const stair = i => { const g = makeRng(base + i * 17), edge = fl => all[fl][0].cells || cellsOf(all[fl][0]), B = new Set(edge(i).map(c => c.join())), rim = (fl, c) => { const o = all[fl][0]; return c[0] === o.x || c[0] === o.x + o.w - 1 || c[1] === o.y; }, mid = fl => { const o = all[fl][0]; return Math.abs(c2(o.x, o.w)); }, ok = edge(0).filter(c => rim(0, c) && c[1] < all[0][0].y + all[0][0].h - 1); const both = ok.filter(c => B.has(c.join())); return both.length ? [g.pick(both)] : [g.pick(ok), g.pick(edge(i))]; };
  const c2 = (x, w) => x + w / 2, addStair = (c, dir, to) => { let q = c; if (keep.has(q[1] * D.w + q[0]) || D.stairs.some(s => s.x === q[0] && s.y === q[1])) q = rooms[0].cells.filter(p => !keep.has(p[1] * D.w + p[0]) && !D.stairs.some(s => Math.abs(s.x - p[0]) + Math.abs(s.y - p[1]) < 2)).sort((a, b) => dist(a[0], a[1], c[0], c[1]) - dist(b[0], b[1], c[0], c[1]))[0] || c; D.stairs.push({ x: q[0], y: q[1], dir, to }); D.items.push({ t: 'stairs', x: q[0], y: q[1], dir, rot: 0, v: 0 }); hold(q[0], q[1]); };
  if (!level) floors.forEach((q, i) => { if (i) addStair(stair(i)[0], q[0] === 'Cellar' ? 'down' : 'up', i); }); else addStair(stair(level).at(-1), D.cellar ? 'up' : 'down', 0);
  fitOut(D, r, keep, theme, poi); stockInside(D, doc, site, party, makeRng(base + level * 271 + 3), makeRng(base + 77));
  if (!D.trouble && !D.ruined) fillRooms(D, site, makeRng(base + level * 977 + 13));
  D.folkPool = RACES[poi.folk] || poi.folk ? [...Array(7).fill(raceOf(poi.folk).one), THEMES[theme].folk[poi.seed % THEMES[theme].folk.length]] : THEMES[theme].folk; D.seed = base + level; addExtras(D, doc, site); addQuests(D, doc, site); return D;
}
const cellsOf = o => { const l = []; for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) l.push([x, y]); return l; };

// where each thing stands: w against a wall, c in the open, f facing the door at the far end, rows in lines, u on the floor under the rest
const STANDS = { aisle: 'c', crystal: 'c', bar: 'f', counter: 'f', altar: 'f', throne: 'f', stage: 'f', lectern: 'f', rtable: 'c', table: 'c', longtable: 'c', pit: 'm', hull: 'm', circle: 'm', pew: 'rows', mstall: 'c', rug: 'u', anvil: 'c', golem: 'c', cauldron: 'c', millstone: 'm', dummy: 'c', coffin: 'c', tomb: 'c', statue: 'w', cart: 'c', rubble: 'c', bones: 'c', telescope: 'm', bell: 'm', still: 'w', booth: 'b' };
const WIDE = { aisle: [3, 1], longtable: [3, 1], mstall: [2, 1], hull: [3, 6], pit: [9, 7], millstone: [3, 3], circle: [3, 3], stage: [5, 2], cannon: [1, 1] };
function fitOut(D, r, keep, theme, poi) {
  const W = D.w, used = new Set(), at = (x, y) => y * W + x, mood = L(MOOD_DECOR[theme] || 'plant'), own = FOLK_DECOR[poi.folk] ? L(FOLK_DECOR[poi.folk]) : null;
  D.rooms.forEach((o, i) => {
    const inside = (x, y) => x >= o.x && y >= o.y && x < o.x + o.w && y < o.y + o.h, open = (x, y) => inside(x, y) && !used.has(at(x, y)), gates = o.cells.filter(c => keep.has(at(c[0], c[1])));
    const mid = [Math.floor(o.x + o.w / 2), Math.floor(o.y + o.h / 2)]; let lab = mid;
    const reach = () => { const s = gates[0] || o.cells.find(c => open(c[0], c[1])); if (!s) return false; const seen = new Set([at(...s)]), st = [s]; while (st.length) { const [x, y] = st.pop(); for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (open(X, Y) && !seen.has(at(X, Y))) { seen.add(at(X, Y)); st.push([X, Y]); } } return gates.every(c => seen.has(at(c[0], c[1]))) && o.cells.filter(c => open(c[0], c[1])).length - seen.size <= Math.max(0, o.slack || 0); };
    const put = (t, x, y, w, h, rot, more) => { const l = []; for (let Y = y; Y < y + h; Y++) for (let X = x; X < x + w; X++) { if (!open(X, Y) || keep.has(at(X, Y))) return false; l.push(at(X, Y)); } l.forEach(v => used.add(v)); if (!reach()) { l.forEach(v => used.delete(v)); return false; } D.items.push({ t, x: x + (w - 1) / 2, y: y + (h - 1) / 2, w, h, rot: rot || 0, v: r.int(0, 3), ...more }); return true; };
    const turn = (x, y) => y === o.y ? 0 : x === o.x + o.w - 1 ? 1 : y === o.y + o.h - 1 ? 2 : 3, lone = (x, y, w, h) => { for (let Y = y - 1; Y <= y + h; Y++) for (let X = x - 1; X <= x + w; X++) if (inside(X, Y) && used.has(at(X, Y))) return false; return true; };
    const place = t => {
      const how = STANDS[t] || 'w', [w, h] = WIDE[t] || [1, 1];
      // booths stand in a row along a wall, with a clear way in. Small rooms get narrow ones
      if (how === 'b') {
        const rb = o.rb = o.rb || makeRng(hashStr(['booth', poi.id, o.x, o.y, o.w, o.h].join())), all = []; for (const deep of [2, 1]) { const l = []; for (let k = 0; k < 4; k++) { const side = k % 2, bw = side ? deep : 3, bh = side ? 3 : deep; for (let q = 0; q <= (side ? o.h : o.w) - 3; q++) { const x = k === 1 ? o.x + o.w - deep : k === 3 ? o.x : o.x + q, y = k === 0 ? o.y : k === 2 ? o.y + o.h - deep : o.y + q; l.push({ k, x, y, bw, bh, way: [side ? k === 1 ? x - 1 : x + bw : x + 1, side ? y + 1 : k === 0 ? y + bh : y - 1] }); } } rb.shuffle(l); if (o.booth) { const b = o.booth, next = c => c.k === b.k && Math.abs(c.x - b.x) + Math.abs(c.y - b.y) === 3; l.sort((a, b) => next(b) - next(a)); } all.push(...l); }
        for (const c of all) { if (!open(...c.way) || !put(t, c.x, c.y, c.bw, c.bh, c.k, { way: c.way })) continue; const f = at(...c.way); if (!keep.has(f)) { keep.add(f); gates.push(c.way); } o.booth = c; return; } return;
      }
      if (how === 'u') { const w2 = Math.min(o.w - 2, r.int(2, 4)), h2 = Math.min(o.h - 2, r.int(2, 3)); if (w2 > 0 && h2 > 0) D.items.push({ t, x: mid[0], y: mid[1], w: w2, h: h2, rot: 0, v: r.int(0, 3), under: 1 }); return; }
      if (how === 'f') {
        if (t === 'counter' || t === 'bar') { const y = o.y + (o.h > 4 ? 1 : 0), left = r.chance(.5), n = Math.min(8, o.w - 2); for (let len = n; len > 1; len--) for (const x of left ? [o.x, o.x + 1, o.x + 2] : [o.x + o.w - len, o.x + o.w - len - 1, o.x + o.w - len - 2]) if (x >= o.x && put('counter', x, y, len, 1, 0)) { if (t === 'bar') for (let q = x; q < x + len; q += 2) if (inside(q, y + 1)) D.items.push({ t: 'stool', x: q, y: y + 1, rot: 0, v: 0 }); o.staff = [x + (len >> 1), Math.max(o.y, y - 1)]; return; } return place('table'); }
        const x = Math.floor(o.x + (o.w - w) / 2); for (const d of [0, 1, -1, 2, -2, 3]) if (put(t, x + d, o.y + (h > 1 || o.h < 5 ? 0 : 1), w, h, 0)) return; return;
      }
      if (how === 'm') { const W2 = t === 'pit' ? Math.min(13, o.w - 4) : w, H2 = t === 'pit' ? Math.min(10, o.h - 4) : h; if (t === 'pit' && W2 > 3 && H2 > 3) { D.items.push({ t, x: o.x + (o.w - 1) / 2, y: o.y + (o.h - 1) / 2, w: W2, h: H2, rot: 0, v: 0, under: 1 }); o.pit = [W2, H2]; return; } for (const d of [0, 1, -1]) for (const e of [0, 1, -1]) if (put(t, Math.floor(o.x + (o.w - w) / 2) + d, Math.floor(o.y + (o.h - h) / 2) + e, w, h, 0)) return; return; }
      const spots = r.shuffle(o.cells.slice());
      if (how === 'c') { for (const tight of [false, true]) for (const [x, y] of spots) { const X = x + w - 1, Y = y + h - 1; if (!inside(X, Y) || (!tight && (x === o.x || y === o.y || X === o.x + o.w - 1 || Y === o.y + o.h - 1)) || !lone(x, y, w, h)) continue; if (Math.abs(x - mid[0]) < 1 && y === mid[1]) continue; if (put(t, x, y, w, h, w > 1 ? 0 : r.int(0, 1))) return; } return; }
      for (const [x, y] of spots) if ((x === o.x || y === o.y || x === o.x + o.w - 1 || y === o.y + o.h - 1) && !(o.pit && y > o.y + 1 && y < o.y + o.h - 2 && 0) && put(t, x, y, 1, 1, turn(x, y))) return;
    };
    for (const q of o.set) {
      const [t, n] = q.split('*'); let c = Math.max(1, Math.round((+n || 1) * (n ? clamp(o.cells.length / 55, .6, 1.6) : 1))); if (/^(cell|solitary)/i.test(o.name)) c = 1;
      if (t === 'pew') { const lane = mid[0], len = Math.min(5, Math.floor((o.w - 4) / 2)); if (len > 0) for (let y = o.y + 4; y < o.y + o.h - 2 && c > 0; y += 2) for (const x of [lane - len - (o.w % 2 ? 0 : 1), lane + 1]) if (put('pew', x, y, len, 1, 0)) c--; continue; }
      if (o.pit && t === 'bench') { for (let x = o.x + 1; x < o.x + o.w - 2; x += 3) for (const y of [o.y, o.y + o.h - 1]) put('pew', x, y, 2, 1, 0); continue; }
      while (c-- > 0) place(t);
    }
    if (!o.hall && o.cells.length > 11 && !/^cell/i.test(o.name)) { const extra = r.chance(.85) ? r.pick(mood) : null, mine = own && r.chance(.6) ? r.pick(own) : null; for (const t of [extra, mine]) if (t && !(t === 'circle' && o.cells.length < 40) && !(t === 'rug' && o.set.includes('rug')) && !(t === 'hearth' && o.set.some(q => /hearth|oven|forge/.test(q)))) place(t); }
    if (D.ruined) { D.items = D.items.filter(it => !(inside(Math.round(it.x), Math.round(it.y)) && it.t !== 'stairs' && r.chance(.5))); for (let q = 0; q < Math.ceil(o.cells.length / 14); q++) place('rubble'); }
    const blocked = new Set(); for (const it of D.items) if (!it.under) for (let Y = 0; Y < (it.h || 1); Y++) for (let X = 0; X < (it.w || 1); X++) blocked.add(at(Math.round(it.x - ((it.w || 1) - 1) / 2) + X, Math.round(it.y - ((it.h || 1) - 1) / 2) + Y));
    o.free = o.cells.filter(c => !blocked.has(at(c[0], c[1]))); const tidy = o.free.filter(c => !keep.has(at(c[0], c[1]))); lab = (tidy.length ? tidy : o.free.length ? o.free : o.cells).slice().sort((a, b) => dist(a[0], a[1], ...mid) - dist(b[0], b[1], ...mid))[0]; o.cx = lab[0] + .5; o.cy = lab[1] + .5; o.lab = lab;
  });
  // windows on the outer walls, away from the doors
  if (!D.cellar) for (const o of D.rooms) if (!/cell|vault|strong|treasury|tunnel/i.test(o.name)) for (const [x, y] of o.cells) for (const [dx, dy, v, s] of [[1, 0, 1, 1], [-1, 0, 1, 0], [0, 1, 0, 1], [0, -1, 0, 0]]) if (!G(D, x + dx, y + dy) && (v ? y : x) % 3 === 1 && !D.doors.some(d => Math.abs(d.x - x) + Math.abs(d.y - y) < 2) && r.chance(.75)) D.windows.push([x, y, v, s]);
}

// who and what is in there. `w` is shared by all floors, so each of them agrees on what is going on
function stockInside(D, doc, site, party, r, w) {
  const theme = doc.params.theme, t = THEMES[theme], poi = site.of, a = site.about, tier = clamp(Math.ceil(party.level / 4), 1, 5), ruin = poi.ruined, list = troublesFor(site), roll = w(), which = w(), want = (site.plan || {}).trouble, pickAny = l => l[Math.floor(which * l.length)];
  const tr = want === 'none' ? null : want != null && list[want] ? list[want] : want === 'any' || ruin && roll < .85 ? pickAny(list.filter(q => !FLOOR_OF[q[2]] || D.names.includes(FLOOR_OF[q[2]]))) : null, sights = r.shuffle(L(MOOD_SIGHTS[theme] || '').slice()), plain = r.shuffle((ruin ? RUIN_SIGHTS : INSIDE_SIGHTS).slice()), folk = FOLK_SIGHTS[poi.folk] && !ruin ? r.pick(L(FOLK_SIGHTS[poi.folk])) : '', R1 = w(), R2 = w();
  const free = o => { const l = (o.free || o.cells).filter(c => dist(c[0], c[1], o.lab[0], o.lab[1]) > 1 && !(o.mark && o.mark[0] === c[0] && o.mark[1] === c[1]) && !D.items.some(i => i.t === 'trap' && i.x === c[0] && i.y === c[1])); return l.length ? r.pick(l) : o.lab; }, gold = () => Math.round(r.range(8, 30) * (1 + party.level * 1.1));
  D.rooms.forEach((o, i) => { o.sight = folk && i === Math.min(1, D.rooms.length - 1) ? folk : (i + D.level) % 2 || ruin ? plain[(i + D.level * 3) % plain.length] : sights[((i >> 1) + D.level) % sights.length] || plain[i % plain.length]; });
  const hub = D.rooms[0], safe = { ...PEOPLE_STATS.plain, attacks: [{ ...PEOPLE_STATS.plain.attacks[0], name: 'Whatever is to hand' }] };
  if (!D.level && a.who) { hub.folks.push({ text: `${a.who.name}${a.who.folk ? ', ' + a.who.folk : ''}, who ${a.who.job}${a.who.does ? ' and ' + a.who.does : ''}`, who: 'keeper', name: a.who.name, folk: a.who.folk, c: 1, b: tr && { ...safe, name: a.who.name } }); if (GUARDED[a.plan]) { const c = Math.max(2, Math.round(party.size * (D.big ? .8 : .5))); hub.folks.push({ text: `${c} ${GUARDED[a.plan]}s on duty`, who: 'guard', job: GUARDED[a.plan], c, b: tr && { ...statBlock({ n: 'guard captain', t: tier }, party), name: GUARDED[a.plan] } }); } }
  // the merchants of a market, each at a stall of their own
  if (isMarket({ id: site.ref }) && !ruin && (!D.level || /^under-market/i.test(hub.name))) {
    const stalls = D.items.filter(i => i.t === 'mstall' && i.x >= hub.x && i.y >= hub.y && i.x < hub.x + hub.w && i.y < hub.y + hub.h);
    merchantsOf(theme, poi, site.ref, site.ref === 'x-market', D.level > 0).forEach((m, i) => { const s = stalls[i]; if (s) s.cloth = m.cloth; hub.folks.push({ text: `${m.owner}, ${m.folk}, who sells ${m.sells}`, who: 'merchant', name: m.owner, folk: m.folk, c: 1, stall: m.id, at: s && [s.x, s.y - 1], b: tr && { ...safe, name: m.owner } }); });
  }
  if (!tr) D.scene = ruin ? 'Nobody is here, and it is quiet' : pickAny([...L(SCENES[a.plan] || ''), ...L(SCENES[a.plan] || ''), ...L(SCENES[a.plan === 'house' ? 'house' : 'any'])].filter(Boolean));
  if (!tr && !ruin && !D.level) { const g = makeRng(site.seed + 4242 + (site.reroll || 0)), n = VISITORS[a.plan] == null ? 2 : VISITORS[a.plan], why = g.shuffle(VISIT_WHY.slice()); for (let i = 0; i < n; i++) { const p = person(theme, g, poi); hub.folks.push({ text: `${p.name}, ${p.folk}, who ${why[i]}`, who: 'visitor', name: p.name, folk: p.folk, c: 1 }); } }
  if (a.secret) { const lv = FLOOR_OF[a.hint || hintOf(a.secret)], here = lv && D.names.includes(lv) ? D.names[D.level] === lv : !D.level; if (here) D.rooms[lv ? 0 : D.rooms.length - 1].secret = a.secret; }
  if (tr) {
    const [text, who, where] = tr, lv = Math.max(0, D.names.indexOf(FLOOR_OF[where])); D.trouble = text; D.troubleOn = lv;
    if (D.level === lv) {
      const o = where === 'hub' || D.rooms.length < 2 ? hub : where === 'low' ? D.rooms[0] : D.rooms[1 + Math.floor(R2 * (D.rooms.length - 1))], fit = t.mon.filter(m => TROUBLE_WHO[who].test(m.n)), near = fit.filter(m => m.t <= tier).sort((p, q) => q.t - p.t), best = near.filter(m => m.t === near[0].t), pool = best.length ? best : fit.length ? fit : t.mon.filter(m => m.t === 1), m = pool[Math.floor(R1 * pool.length)];
      if (who === 'gang') o.foes.push({ n: m.n + ' leader', c: 1, lead: 'gang', t: m.t }); const alone = /swarm|pack|golem|construct|bear|boar|hag|guardian/i.test(m.n); o.foes.push({ n: m.n, t: m.t, c: Math.max(1, Math.round(party.size * (alone ? .4 : .7) * (m.t < tier ? 1.4 : 1))) }); o.threat = threatOf(o.foes, party); o.mark = free(o);
    }
  }
  const goods = D.rooms.filter(o => /vault|strong|office|store|treasury|cellar|stacks|reliquary|locked|chamber|bedroom|best room/i.test(o.name) || ruin), o = goods.length && r.chance(D.level ? .7 : .55) ? r.pick(goods) : null;
  if (o) { const c = free(o), rk = D.rooms.indexOf(o); o.loot = r.pick([`a cash box holding ${gold()} ${t.coin}`, `${gold()} ${t.coin} in a sock`, r.pick(TREASURE).replace('{g}', gold()).replace('{c}', t.coin)]); D.items.push({ t: 'chest', x: c[0], y: c[1], rot: 0, v: 0, room: rk, big: /vault|treasury|reliquary/i.test(o.name) }); }
  D.rooms.forEach((rm, rk) => { if (/vault|treasury|reliquary|strongroom/i.test(rm.name) && !rm.loot) { const c = free(rm); rm.loot = r.pick(TREASURE).replace('{g}', gold()).replace('{c}', t.coin); D.items.push({ t: 'chest', x: c[0], y: c[1], rot: 0, v: 0, room: rk, big: true }); } });
  const risky = D.rooms.filter(q => /vault|strong|treasury|locked|sealed|tunnel|hidden|restricted/i.test(q.name)); if ((tr || ruin) && risky.length && r.chance(.6)) { const q = r.pick(risky), c = free(q), rk = D.rooms.indexOf(q), tn = r.pick(TRAPS.filter(n => !/trench|Pit under|Ceiling/.test(n))); q.trap = trapFor(tn, 10 + r.int(0, 3) + Math.floor(party.level / 4), party.level); D.items.push({ t: 'trap', gm: 1, x: c[0], y: c[1], rot: 0, v: 0, room: rk, trapKind: trapKindOf(tn) }); }
  stageEvents(D, r, 'dungeon');
}

// ----- everybody else: the people who fill each building on an ordinary day, and what they are doing -----
const CROWD = { tavern: 'patron*6 eating and drinking|server*1 carrying plates', cafe: 'patron*4 having something hot', bakery: 'customer*2 in the queue', butcher: 'customer*2 in the queue', smith: 'apprentice*1 working the bellows', workshop: 'customer*1 looking around', works: 'worker*3 at the machines', potions: 'customer*1 reading labels', still: 'worker*2 watching the still', crystals: 'cutter*2 at work', stable: 'stable hand*2 with the animals', pets: 'customer*1 making friends with something', books: 'reader*2 with their heads down', bank: 'customer*2 waiting', cloth: 'customer*1 comparing two colors', undertaker: 'mourner*2 speaking quietly', ship: 'shipwright*3 at work on the hull', powder: 'porter*2 moving stock', stage: 'player*2 rehearsing|listener*5 in the seats', guild: 'member*4 at the tables', general: 'customer*2 browsing', shrine: 'worshipper*3 in prayer', house: 'family member*2 at home', mill: 'farmer*2 waiting for flour', castle: 'courtier*4 waiting to be heard|servant*2 clearing up', temple: 'worshipper*7 in prayer|acolyte*2 lighting candles', chapel: 'villager*5 on the benches', civic: 'petitioner*4 in the queue', market: 'shopper*6 looking for a bargain', barracks: 'recruit*4 between drills', academy: 'student*6 taking notes', arena: 'fighter*2 training|spectator*5 watching' };
const ROOM_CROWD = [[/kitchen|bakehouse/i, 'cook*1 busy at the oven'], [/guest room|best room|guest chamber/i, 'guest*1 resting', .6], [/^cell$|^solitary|^holding|^flooded cell/i, 'prisoner*1 sitting against the wall', .65], [/infirmary|treatment|surgeon|healer/i, 'patient*2 being looked after'], [/dormitory/i, 'student*2 meant to be studying'], [/bunk/i, 'sleeper*2 off duty'], [/guard room|gaoler/i, 'guard*2 playing cards'], [/office|study|copying|records/i, 'clerk*1 writing', .6], [/work floor|workshop|sewing|cutting room|still room|laborator|grinding/i, 'worker*1 at work'], [/library/i, 'reader*2 looking something up'], [/fighters|dressing/i, 'performer*2 getting ready'], [/chapel|vestry/i, 'acolyte*1 tidying up', .7], [/porters/i, 'porter*2 on a break'], [/chandlery|tasting|counter/i, 'customer*1 choosing', .7], [/family room|living room/i, 'family member*1 at home', .6]];
function fillRooms(D, site, r) {
  D.rooms.forEach((o, i) => {
    const own = i || D.level ? ROOM_CROWD.find(q => q[0].test(o.name)) : null, list = !i && !D.level ? CROWD[site.about.plan] : own && r() < (own[2] || 1) ? own[1] : ''; if (!list) return;
    let room = Math.max(1, Math.floor((o.free || o.cells).length / 5) - o.folks.reduce((n, q) => n + (q.c || 1), 0));
    for (const q of list.split('|')) { const [, job, n, doing] = q.match(/^(.+)\*(\d+) (.+)$/), c = Math.min(room, n < 2 ? 1 : Math.max(1, Math.round(n * r.range(.7, 1.25)))); if (c < 1) continue; room -= c; o.folks.push({ text: `${c === 1 ? (/^[aeiou]/i.test(job) ? 'an ' : 'a ') + job : c + ' ' + plural(job, c)}, ${doing}`, who: 'crowd', job, c }); }
  });
}
// a marker for each of them: owners behind the counter, guards by the doors, everyone else near a seat
function spawnPeople(D, taken) {
  if (!D.house) return spawnGuests(D, taken); const out = [], r = makeRng(D.seed + 31), rf = makeRng(D.seed + 57), key = (x, y) => x + ',' + y, used = new Set(taken.map(t => key(Math.floor(t.x), Math.floor(t.y)))), SEAT = /^(rtable|table|longtable|pew|bench|stool|desk|workbench|mstall|bed|oven)$/;
  for (const i of D.items) if (/^(chest|trap|stairs)$/.test(i.t)) used.add(key(i.x, i.y));
  D.rooms.forEach((o, k) => {
    const inside = i => i.x >= o.x && i.y >= o.y && i.x < o.x + o.w && i.y < o.y + o.h, seats = D.items.filter(i => SEAT.test(i.t) && inside(i)), stools = seats.filter(i => i.t === 'stool').map(i => [i.x, i.y]), near = (c, i) => Math.max(Math.max(0, Math.abs(c[0] - i.x) - ((i.w || 1) - 1) / 2), Math.max(0, Math.abs(c[1] - i.y) - ((i.h || 1) - 1) / 2)), doors = D.doors.filter(d => o.cells.some(c => c[0] === d.x && c[1] === d.y)), corner = (c, i) => /table/.test(i.t) && Math.abs(c[0] - i.x) > ((i.w || 1) - 1) / 2 && Math.abs(c[1] - i.y) > ((i.h || 1) - 1) / 2, bar = stools.length ? D.items.find(i => i.t === 'counter' && inside(i)) : null, atBar = c => bar && c[1] === bar.y + 1 && Math.abs(c[0] - bar.x) <= ((bar.w || 1) - 1) / 2;
    (o.folks || []).forEach((f, fi) => {
      if (!f.who) return; const name = f.name || cap1(f.job), n = f.c || 1;
      for (let m = 0; m < n; m++) {
        const cand = [...(o.free || o.cells), ...(f.who === 'crowd' || f.who === 'visitor' ? stools : [])].filter(c => !used.has(key(c[0], c[1]))); if (!cand.length) return;
        const score = c => {
          if (f.who === 'merchant' && f.at) return -dist(c[0], c[1], f.at[0], f.at[1]); let v = r() * 1.5; const door = doors.length ? Math.min(...doors.map(d => dist(c[0], c[1], d.x, d.y))) : 9; if (out.some(t => t.room === k && dist(t.x - .5, t.y - .5, c[0], c[1]) < 1.2)) v -= 1;
          if (f.who === 'keeper') return v - 3 * (o.staff ? dist(c[0], c[1], o.staff[0], o.staff[1]) : dist(c[0], c[1], o.lab[0], o.lab[1])); if (f.who === 'guard') return v - Math.abs(door - 1.5) * 1.5;
          if (door < 2) v -= 3; return v + (seats.some(i => near(c, i) <= 1 && !corner(c, i)) ? 2.5 : atBar(c) ? 2.2 : 0);
        };
        const c = cand.map(c => [score(c), c]).sort((a, b) => b[0] - a[0])[0][1]; used.add(key(c[0], c[1]));
        const folk = f.folk || rf.pick(D.folkPool), b = f.who === 'guard' && f.b, hp = b ? b.hp : 4; out.push({ id: `npc_${k}_${fi}_${m}`, group: `npc_${k}_${fi}`, init: 0, room: k, name, named: !!f.name, folk, face: hashStr(D.seed + name + fi + '.' + m), note: f.name ? cap1(f.text) : `${name}, ${folk}, ${f.who === 'guard' ? 'on duty' : f.text.split(', ').slice(1).join(', ')}`, role: 'npc', keeper: f.who === 'keeper', stall: f.stall, short: '', num: n > 1 ? m + 1 : 0, x: c[0] + .5, y: c[1] + .5, spawnX: c[0] + .5, spawnY: c[1] + .5, hp, maxHp: hp, ac: b ? b.ac : f.who === 'guard' ? 14 : 10, dead: false });
      }
    });
  });
  return out;
}

// ----- drawing: floors, then walls with their windows. Doors and furniture use the same code as everywhere else -----
const FLOOR_STUFF = { w: 'wood', s: 'stone', t: 'pale', d: null, g: null };
function houseGround(g, D, P, opt) {
  g.fillStyle = INK.ground ? INK.ground[opt.ground || 0] : INK.paper; g.fillRect(-P, -P, (D.w + 2) * P, (D.h + 2) * P); if (!D.level) { const e = D.entry, y = (e[1] + 1) * P; g.fillStyle = INK.street || INK.paper; g.fillRect(-P, (D.h - .4) * P, (D.w + 2) * P, 2 * P); g.fillRect((e[0] - .3) * P, y, (D.big ? 2.6 : 1.6) * P, (D.h - .3) * P - y); g.strokeStyle = INK.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(-P, (D.h - .4) * P); g.lineTo((e[0] - .3) * P, (D.h - .4) * P); g.moveTo((e[0] + (D.big ? 2.3 : 1.3)) * P, (D.h - .4) * P); g.lineTo((D.w + 1) * P, (D.h - .4) * P); g.stroke(); }
  for (let k = 0; k < 46; k++) { const x = hash01(41, k, D.w) * (D.w + 1), y = hash01(42, k, D.h) * (D.h - .8); if (!G(D, Math.round(x - .5), Math.round(y - .4)) && !G(D, Math.floor(x), Math.floor(y)) && !(D.entry && Math.abs(x - D.entry[0] - .5) < 2 && y > D.entry[1])) stamp(g, glyph('tuft', k % 3, 13, 1), x * P, y * P); }
}
function houseFloors(g, D, P) {
  for (const o of D.rooms) {
    g.save(); g.beginPath(); g.rect(o.x * P, o.y * P, o.w * P, o.h * P); g.clip(); const m = FLOOR_STUFF[o.floor]; g.fillStyle = INK.street || INK.paper; g.fillRect(o.x * P, o.y * P, o.w * P, o.h * P); if (m && INK.ground) { g.globalAlpha = o.floor === 'w' ? .5 : .75; g.fillStyle = stuff(m); g.fillRect(o.x * P, o.y * P, o.w * P, o.h * P); }
    g.strokeStyle = INK.ink; g.lineWidth = 1; g.globalAlpha = .22; g.beginPath(); const X0 = o.x * P, Y0 = o.y * P, X1 = X0 + o.w * P, Y1 = Y0 + o.h * P;
    if (o.floor === 'w') for (let y = Y0, k = 0; y < Y1; y += P / 3, k++) { g.moveTo(X0, y); g.lineTo(X1, y); for (let x = X0 + hash01(51, k, o.x) * P * 3; x < X1; x += P * 3) { g.moveTo(x, y); g.lineTo(x, y + P / 3); } }
    if (o.floor === 's') for (let y = Y0, k = 0; y < Y1; y += P / 2, k++) { g.moveTo(X0, y); g.lineTo(X1, y); for (let x = X0 + (k % 2) * P * .5; x < X1; x += P) { g.moveTo(x, y); g.lineTo(x, y + P / 2); } }
    g.stroke(); if (o.floor === 't') { g.fillStyle = INK.ink; g.globalAlpha = .09; for (let y = 0; y < o.h * 2; y++) for (let x = y % 2; x < o.w * 2; x += 2) g.fillRect(X0 + x * P / 2, Y0 + y * P / 2, P / 2, P / 2); }
    if (o.floor === 'd') { g.fillStyle = INK.ink; g.globalAlpha = .3; for (let k = 0; k < o.cells.length * 2; k++) g.fillRect(X0 + hash01(52, k, o.x) * o.w * P, Y0 + hash01(53, k, o.y) * o.h * P, 2, 1.5); } g.restore();
  }
}
function houseWalls(g, D, P) {
  const own = (x, y) => x < 0 || y < 0 || x >= D.w || y >= D.h ? -1 : D.own[y * D.w + x], gone = new Set(D.doors.map(d => [d.x, d.y, d.v ? 1 : 0].join())); g.save(); g.lineCap = 'square'; g.strokeStyle = INK.ink;
  for (const out of [0, 1]) { g.lineWidth = out ? 10 : 6; g.beginPath(); for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) for (const v of [1, 0]) { const a = own(x, y), b = v ? own(x + 1, y) : own(x, y + 1); if (a === b || (a < 0 || b < 0 ? 1 : 0) !== out || gone.has([x, y, v].join()) || D.ruined && out && hash01(61, x * 3 + v, y) < .16) continue; if (v) { g.moveTo((x + 1) * P, y * P); g.lineTo((x + 1) * P, (y + 1) * P); } else { g.moveTo(x * P, (y + 1) * P); g.lineTo((x + 1) * P, (y + 1) * P); } } g.stroke(); }
  if (!D.ruined) { g.lineCap = 'butt'; g.strokeStyle = INK.ground ? INK.shallow || INK.sea : INK.paper; g.lineWidth = 4; g.beginPath(); for (const [x, y, v, s] of D.windows) { const X = (x + (v ? s : 0)) * P, Y = (y + (v ? 0 : s)) * P; if (v) { g.moveTo(X, Y + P * .16); g.lineTo(X, Y + P * .84); } else { g.moveTo(X + P * .16, Y); g.lineTo(X + P * .84, Y); } } g.stroke(); }
  if (D.entry) { const d = D.entry, x = (d[0] + (D.doors.some(q => q.room === -1 && q.x === d[0] + 1 && q.y === d[1]) ? 1 : .5)) * P, y = (d[1] + 1.62) * P; g.font = `italic 700 ${P * .5}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.strokeStyle = INK.street || INK.paper; g.lineJoin = 'round'; g.strokeText('Way in', x, y); g.fillStyle = INK.ink; g.fillText('Way in', x, y); }
  g.restore();
}
