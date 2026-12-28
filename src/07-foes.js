// ---------- simple stat blocks for whatever is in the room ----------
// whoever leads a gang. A captain does not become a "captain leader", but the first among the captains
function leaderName(n) { return /captain|chief|champion|warlord|\b(lord|king|queen|jarl|boss)\b/i.test(n) ? 'First ' + n[0].toLowerCase() + n.slice(1) : n + ' leader'; }
// Every creature is a body type plus a challenge rating (CR). The rating sets the numbers; the
// type sets its shape, attacks and one special ability. Nothing random, so a block never changes
// unless the party's level does.

const XP = { .25: 50, .5: 100, 1: 200, 2: 450, 3: 700, 4: 1100, 5: 1800, 6: 2300, 7: 2900, 8: 3900, 9: 5000, 10: 5900, 11: 7200, 12: 8400, 13: 10000, 14: 11500, 15: 13000, 16: 15000, 17: 18000, 18: 20000, 19: 22000, 20: 25000 };
const CR_ROWS = { .25: [12, 12, 4, 5], .5: [13, 20, 4, 7], 1: [13, 30, 4, 10], 2: [13, 48, 5, 15], 3: [14, 65, 5, 21], 4: [14, 80, 6, 27], 5: [15, 95, 7, 33], 6: [15, 110, 7, 38], 7: [15, 125, 7, 44], 8: [16, 140, 7, 50], 9: [16, 152, 8, 55], 10: [17, 165, 9, 60] };
const crRow = cr => CR_ROWS[cr] || [17 + Math.floor((cr - 10) / 4), 165 + (cr - 10) * 15, 9 + Math.floor((cr - 10) / 3), 60 + (cr - 10) * 6];   // armor, hit points, to hit, damage a round

// match, size and type, speed, [str dex con int wis cha], main ability, armor change, attacks [name, kind, reach, die, damage], special
// In a special: {dc} is a saving throw, {big} a heavy roll of damage, {small} a light one
const BODIES = [
  [/swarm$|pack$|flock$/i, 'Medium swarm of beasts', '30 ft.', [8, 14, 11, 2, 12, 4], 1, 0, [['Bites', 'melee', 5, 4, 'piercing']], ['Swarm', 'Can share a space with other creatures and fit through tiny gaps. Takes half damage from weapons, and deals half damage once below half its hit points.']],
  [/dragon|linnorm/i, 'Huge dragon', '40 ft., fly 80 ft.', [20, 10, 20, 15, 13, 18], 0, 2, [['Bite', 'melee', 10, 10, 'piercing'], ['Claw', 'melee', 5, 6, 'slashing']], ['Breath (recharge 5-6)', 'Everyone in a 60-ft. cone makes a DC {dc} Dexterity save, taking {big} {el} damage, or half on a success.']],
  [/wyvern|manticore|\broc\b/i, 'Large monstrosity', '20 ft., fly 80 ft.', [18, 12, 16, 5, 12, 7], 0, 0, [['Bite', 'melee', 10, 8, 'piercing'], ['Talons', 'melee', 5, 6, 'slashing']], ['Dive', 'If it flies at least 30 ft. straight at a target and hits, the target makes a DC {dc} Strength save or is knocked prone.']],
  [/scorpion/i, 'Large beast', '40 ft.', [16, 13, 15, 1, 9, 3], 0, 2, [['Claw', 'melee', 5, 8, 'bludgeoning'], ['Sting', 'melee', 5, 6, 'piercing']], ['Venom', 'A creature hit by the sting makes a DC {dc} Constitution save or takes {small} poison damage and is poisoned until the end of its next turn.']],
  [/sphinx/i, 'Large monstrosity', '40 ft., fly 60 ft.', [18, 12, 17, 17, 18, 18], 0, 2, [['Claw', 'melee', 5, 8, 'slashing']], ['Riddle (recharge 5-6)', 'One creature that can hear it makes a DC {dc} Intelligence save or takes {big} psychic damage and is stunned until the end of its next turn. Anyone who answers the riddle aloud ends the effect for everyone.']],
  [/djinn/i, 'Large elemental', '30 ft., fly 90 ft.', [20, 15, 20, 15, 16, 20], 0, 1, [['Scimitar', 'melee', 5, 10, 'slashing'], ['Gust', 'ranged', 90, 8, 'thunder']], ['Whirlwind (recharge 5-6)', 'Each creature within 15 ft. makes a DC {dc} Strength save, or takes {big} bludgeoning damage and is thrown 20 ft.']],
  [/kraken|serpent|constrictor|hydra|worm/i, 'Huge monstrosity', '30 ft., swim 40 ft.', [20, 10, 18, 4, 11, 6], 0, 0, [['Bite', 'melee', 10, 10, 'piercing']], ['Crush', 'A creature it bites makes a DC {dc} Strength save or is grappled. It takes {small} bludgeoning damage at the start of each of its turns until it breaks free with the same save.']],
  [/shark|crocodile/i, 'Large beast', '20 ft., swim 50 ft.', [18, 12, 15, 2, 10, 5], 0, 0, [['Bite', 'melee', 5, 10, 'piercing']], ['Drag under', 'A creature it bites makes a DC {dc} Strength save or is grappled and pulled 10 ft.']],
  [/crab/i, 'Medium beast', '30 ft., swim 30 ft.', [14, 12, 13, 1, 9, 3], 0, 2, [['Claw', 'melee', 5, 6, 'bludgeoning']], ['Grab', 'A creature hit by the claw is grappled (DC {dc} Strength or Dexterity check to escape). It can hold two at once.']],
  [/spider/i, 'Large beast', '30 ft., climb 30 ft.', [12, 16, 13, 2, 11, 4], 1, 0, [['Bite', 'melee', 5, 8, 'piercing']], ['Web (recharge 5-6)', 'One creature within 30 ft. makes a DC {dc} Dexterity save or is restrained until it breaks free with a Strength check against the same DC.']],
  [/leech|spell eater/i, 'Medium aberration', '30 ft., climb 30 ft.', [14, 14, 15, 6, 12, 8], 0, 0, [['Lamprey bite', 'melee', 5, 8, 'necrotic']], ['Drain', 'It regains hit points equal to half the damage its bite deals. A spellcaster it bites also makes a DC {dc} Constitution save or loses concentration.']],
  [/elder thing/i, 'Huge aberration', '30 ft., climb 30 ft.', [20, 12, 19, 18, 16, 17], 0, 0, [['Tentacle', 'melee', 15, 10, 'bludgeoning']], ['Wrong to look at', 'Each creature that first sees it makes a DC {dc} Wisdom save or is frightened for 1 minute. It repeats the save at the end of each of its turns.']],
  [/stalker/i, 'Medium aberration', '40 ft., climb 30 ft.', [14, 17, 14, 7, 14, 6], 1, 0, [['Claw', 'melee', 5, 8, 'slashing']], ['Ambush', 'It is hard to see while still (DC {dc} Perception). Its first hit on a surprised creature deals an extra {small} damage.']],
  [/troll/i, 'Large giant', '30 ft.', [18, 12, 19, 7, 9, 7], 0, 0, [['Claw', 'melee', 5, 6, 'slashing'], ['Bite', 'melee', 5, 6, 'piercing']], ['Regrow', 'Regains {heal} hit points at the start of its turn, unless it took fire or acid damage since its last one.']],
  [/giant$|ogre|jotun|amalgam/i, 'Huge giant', '40 ft.', [20, 9, 18, 7, 10, 8], 0, 0, [['Great club', 'melee', 10, 10, 'bludgeoning'], ['Thrown rock', 'ranged', 60, 10, 'bludgeoning']], ['Sweep (recharge 5-6)', 'Each creature within 10 ft. makes a DC {dc} Strength save, or takes {small} bludgeoning damage and is knocked prone.']],
  [/mammoth|\bboar\b|minotaur/i, 'Large beast', '40 ft.', [18, 11, 16, 4, 12, 7], 0, 0, [['Gore', 'melee', 5, 8, 'piercing']], ['Charge', 'If it moves at least 20 ft. straight and hits, the target takes an extra {small} damage and makes a DC {dc} Strength save or is knocked prone.']],
  [/wolf|hound|panther|bear/i, 'Large beast', '40 ft.', [17, 14, 15, 3, 13, 6], 0, 0, [['Bite', 'melee', 5, 6, 'piercing']], ['Pack hunter', 'Has advantage on an attack if an ally is within 5 ft. of the target. A creature it bites makes a DC {dc} Strength save or is knocked prone.']],
  [/mephit|sprite/i, 'Small elemental', '30 ft., fly 30 ft.', [7, 15, 12, 9, 11, 12], 1, 0, [['Touch', 'melee', 5, 4, '{el}']], ['Burst', 'When it drops to 0 hit points, each creature within 5 ft. makes a DC {dc} Dexterity save or takes {tiny} {el} damage.']],
  [/elemental/i, 'Large elemental', '40 ft., fly 30 ft.', [18, 16, 17, 6, 10, 6], 0, 0, [['Slam', 'melee', 5, 8, '{el}']], ['Formless', 'Moves through gaps an inch wide. A creature that ends its turn in its space takes {small} {el} damage.']],
  [/demon/i, 'Huge fiend', '40 ft., fly 60 ft.', [20, 15, 20, 18, 17, 20], 0, 0, [['Great blade', 'melee', 10, 10, 'slashing'], ['Fire lash', 'melee', 20, 6, 'fire']], ['Hellfire (recharge 5-6)', 'Everyone within 20 ft. of a point it can see makes a DC {dc} Dexterity save, taking {big} fire damage, or half on a success.']],
  [/intelligence|Governor/i, 'Large construct', '0 ft., hover 30 ft.', [12, 12, 18, 22, 16, 16], 3, 1, [['Arc of current', 'ranged', 90, 8, 'lightning']], ['Override (recharge 5-6)', 'One creature it can see makes a DC {dc} Wisdom save or uses its next action as the machine chooses. A construct has disadvantage on the save.']],
  [/drone/i, 'Small construct', '0 ft., fly 40 ft.', [8, 15, 12, 6, 10, 3], 1, 0, [['Spark bolt', 'ranged', 60, 6, 'lightning']], ['Glitch', 'If it rolls a 1 to hit, it attacks the nearest creature instead, friend or foe.']],
  [/golem|automaton|construct|armour|engine$|walker|sentinel|guardian|gargoyle/i, 'Large construct', '30 ft.', [19, 9, 17, 4, 10, 2], 0, 2, [['Slam', 'melee', 5, 8, 'bludgeoning']], ['Made, not born', 'Immune to poison, charm, fear and exhaustion. It needs no air, food or sleep, and never tires of a chase.']],
  [/ghost|banshee|shade$/i, 'Medium undead', '0 ft., fly 40 ft.', [7, 14, 12, 11, 12, 18], 5, -1, [['Cold touch', 'melee', 5, 8, 'necrotic']], ['Wail (once a day)', 'Each living creature within 30 ft. makes a DC {dc} Wisdom save or takes {big} psychic damage. The spirit can also pass through walls and takes half damage from ordinary weapons.']],
  [/vampire|lich/i, 'Medium undead', '30 ft., climb 30 ft.', [16, 16, 17, 18, 15, 18], 5, 0, [['Draining touch', 'melee', 5, 8, 'necrotic'], ['Dark bolt', 'ranged', 90, 8, 'necrotic']], ['Command the weak (recharge 5-6)', 'One creature within 30 ft. that can see it makes a DC {dc} Wisdom save or is charmed for 1 minute. It repeats the save each time it takes damage.']],
  [/ghoul|corpse|dead$|drowned sailor/i, 'Medium undead', '30 ft.', [15, 9, 15, 5, 8, 5], 0, -1, [['Claws', 'melee', 5, 6, 'slashing']], ['Will not stay down', 'The first time it would drop to 0 hit points it makes a DC 12 Constitution save, and has 1 hit point instead on a success. Fire or radiant damage prevents this.']],
  [/skeleton/i, 'Medium undead', '30 ft.', [11, 14, 14, 6, 8, 5], 1, 0, [['Old sword', 'melee', 5, 6, 'slashing'], ['Shortbow', 'ranged', 80, 6, 'piercing']], ['Bones', 'Takes double damage from bludgeoning weapons. Immune to poison and exhaustion.']],
  [/wight|draugr|headless|drowned admiral|mummy|dead charioteer|cursed/i, 'Medium undead', '30 ft.', [17, 12, 16, 10, 13, 15], 0, 1, [['Grave-cold blade', 'melee', 5, 8, 'slashing']], ['Life drain', 'A creature it hits makes a DC {dc} Constitution save, or cannot regain hit points until the end of its next turn.']],
  [/archmage|archfey|witch|hag|siren/i, 'Medium humanoid', '30 ft.', [10, 14, 13, 17, 14, 17], 3, -1, [['Hex bolt', 'ranged', 90, 8, 'force'], ['Dagger', 'melee', 5, 4, 'piercing']], ['Beguile (recharge 5-6)', 'One creature within 60 ft. makes a DC {dc} Wisdom save or cannot attack until the end of its next turn.']],
  [/inventor|engineer/i, 'Medium humanoid', '30 ft.', [10, 14, 13, 17, 12, 10], 3, 0, [['Rivet gun', 'ranged', 60, 8, 'piercing'], ['Heavy wrench', 'melee', 5, 6, 'bludgeoning']], ['Thrown device (recharge 5-6)', 'Each creature within 10 ft. of a point within 40 ft. makes a DC {dc} Dexterity save or takes {big} fire damage, or half on a success.']],
  [/mirror double/i, 'Medium aberration', '30 ft.', [12, 15, 13, 12, 12, 14], 1, 0, [['Borrowed blade', 'melee', 5, 8, 'slashing']], ['Stolen face', 'It looks like one of the party. Telling the two apart takes a DC {dc} Insight check.']],
  [/\bgoblin|kobold/i, 'Small humanoid', '30 ft.', [8, 15, 11, 10, 9, 8], 1, 0, [['Crooked blade', 'melee', 5, 6, 'slashing'], ['Shortbow', 'ranged', 80, 6, 'piercing']], ['Slip away', 'Can move out of reach without being attacked, and can hide after it attacks if there is cover.']],
  [/gunner|hunter|pirate$|deckhand|marine/i, 'Medium humanoid', '30 ft.', [12, 15, 13, 10, 12, 10], 1, 0, [['Cutlass', 'melee', 5, 6, 'slashing'], ['Ranged weapon', 'ranged', 80, 8, 'piercing']], ['Take aim', 'If it does not move on its turn, its first ranged hit deals an extra {tiny} damage.']],
  [/berserk|\borc\b|raider|jarl|champion/i, 'Medium humanoid', '30 ft.', [17, 12, 16, 9, 11, 10], 0, 0, [['Great axe', 'melee', 5, 12, 'slashing'], ['Throwing axe', 'ranged', 30, 6, 'slashing']], ['Reckless', 'Can attack with advantage on its turn. If it does, attacks against it also have advantage until its next turn.']],
  [/knight|captain|valkyrie/i, 'Medium humanoid', '30 ft.', [17, 12, 15, 11, 12, 14], 0, 2, [['Longsword', 'melee', 5, 8, 'slashing'], ['Javelin', 'ranged', 30, 6, 'piercing']], ['Give orders', 'Once a turn, one ally within 30 ft. that can hear it adds 1d4 to an attack roll.']],
  [/cultist/i, 'Medium humanoid', '30 ft.', [11, 13, 11, 10, 11, 12], 1, 0, [['Ritual knife', 'melee', 5, 6, 'slashing']], ['Devotion', 'Has advantage on saves against being charmed or frightened.']],
  [/./, 'Medium humanoid', '30 ft.', [12, 14, 12, 10, 10, 10], 1, 0, [['Short blade', 'melee', 5, 6, 'piercing'], ['Light crossbow', 'ranged', 80, 8, 'piercing']], ['Gang up', 'Deals an extra {tiny} damage once a turn if an ally is within 5 ft. of the target.']]
];
const FOE_ELEMENTS = [[/shadow/i, 'necrotic'], [/mischief|fairy/i, 'psychic'], [/sandstorm|dust/i, 'bludgeoning'], [/storm|spark/i, 'lightning'], [/leyline|reactor/i, 'force'], [/bone/i, 'necrotic'], [/linnorm|frost|rime|ice/i, 'cold'], [/smog/i, 'poison'], [/./, 'fire']];
const ABILITIES = ['Str', 'Dex', 'Con', 'Int', 'Wis', 'Cha'], modOf = v => Math.floor((v - 10) / 2), signed = v => (v < 0 ? '−' + -v : '+' + v), crText = c => ({ .25: '1/4', .5: '1/2' }[c] || String(c));

// how dangerous one creature should be. Ordinary ones go by their tier, since stronger parties
// already meet more of them; whoever is in charge keeps pace with the party
function foeRating(f, party) {
  const L = clamp(party.level, 1, 20), usual = [0, L < 3 ? .25 : .5, 2, 5, 7, 10][f.t];
  if (!f.lead) return usual;
  if (f.lead === 'gang') return { .25: .5, .5: 1 }[usual] || usual + 1;
  return f.lead === 'road' ? Math.max(usual, Math.round(L * .7), 1) : L;
}
function statBlock(f, party) {
  const cr = foeRating(f, party), [ac, hp, hit, dmg] = crRow(cr), B = BODIES.find(b => b[0].test(f.n.replace(/^First | leader$/, ''))), prof = cr < 1 ? 2 : 2 + Math.floor((cr - 1) / 4), main = hit - prof, el = FOE_ELEMENTS.find(q => q[0].test(f.n))[1];
  const size = /\bpup\b|rusted/i.test(f.n) ? B[1].replace('Large', 'Medium') : cr < 1 ? B[1].replace(/Huge|Large/, 'Medium') : cr < 4 ? B[1].replace('Huge', 'Large') : B[1];
  const made = /brass|clockwork|iron /i.test(f.n) ? 'construct' : /^bone /i.test(f.n) ? 'undead' : '', kind = made ? size.split(' ')[0] + ' ' + made : size;
  const score = B[3].map((v, i) => i === B[4] ? 10 + main * 2 + v % 2 : v + (i === 2 ? Math.floor(cr / 4) : 0)), con = modOf(score[2]);
  const die = { Small: 6, Medium: 8, Large: 10, Huge: 12 }[size.split(' ')[0]], n = Math.max(1, Math.round(hp / ((die + 1) / 2 + con))), flat = n * con;
  const roll = (avg, d, plus = 0) => { const k = Math.max(1, Math.round((avg - plus) / ((d + 1) / 2))); return `${Math.max(1, Math.floor(k * (d + 1) / 2) + plus)} (${k}d${d}${plus ? (plus < 0 ? ' − ' : ' + ') + Math.abs(plus) : ''})`; };
  const times = cr < 2 ? 1 : cr < 11 ? 2 : 3, dc = 8 + prof + main, fill = s => s.replace('{dc}', dc).replace('{big}', roll(dmg * 1.1, 6)).replace('{small}', roll(dmg * .3, 6)).replace('{tiny}', roll(dmg * .2, 4)).replace('{heal}', Math.max(3, Math.round(hp * .08))).replace(/\{el\}/g, el);
  return {
    name: f.n, kind, cr: crText(cr), xp: XP[cr], ac: ac + B[5], hp: Math.max(1, Math.floor(n * (die + 1) / 2) + flat), dice: `${n}d${die}${flat ? (flat < 0 ? ' − ' : ' + ') + Math.abs(flat) : ''}`, speed: B[2], init: signed(modOf(score[1])),
    scores: score.map((v, i) => [ABILITIES[i], v, signed(modOf(v))]), see: 10 + modOf(score[4]), times,
    attacks: B[6].map(a => ({ name: a[0], how: a[1] === 'melee' ? `melee, reach ${a[2]} ft.` : `ranged, up to ${a[2]} ft.`, hit: signed(hit), dmg: roll(dmg / times, a[3], main), type: fill(a[4]) })),
    special: { name: B[7][0], text: fill(B[7][1]) }
  };
}
// people on the road who are not looking for a fight
const PEOPLE_STATS = {
  plain: { kind: 'Medium humanoid', cr: '0', xp: 10, ac: 10, hp: 4, dice: '1d8', speed: '30 ft.', init: '+0', scores: ABILITIES.map(a => [a, 10, '+0']), see: 10, times: 1, attacks: [{ name: 'Walking stick', how: 'melee, reach 5 ft.', hit: '+2', dmg: '2 (1d4)', type: 'bludgeoning' }], special: { name: 'Not a fighter', text: 'Hides or runs if a fight breaks out.' } }
};
function roadPeople(kind, who, party) {
  const name = who.split(',')[0], t = clamp(Math.ceil(party.level / 4), 1, 5);
  if (kind === 'stranger') return [{ c: 1, b: { ...statBlock({ n: 'witch', t: Math.min(5, t + 1) }, party), name } }];
  const out = [{ c: 1, b: { ...PEOPLE_STATS.plain, name } }];
  if (kind === 'caravan') out.push({ c: Math.max(2, party.size), b: { ...statBlock({ n: 'guard captain', t }, party), name: 'caravan guard' } });
  return out;
}
