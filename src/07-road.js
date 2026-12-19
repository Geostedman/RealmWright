// ---------- things that happen on the road ----------
// Each kind is a small outdoor map with a road through it. fight: 'gang' or 'beast' puts the
// danger at the centre; the others have someone to talk to there instead.
const ROAD = {
  ambush: {
    label: 'Ambush', fight: 'gang', icon: 'M4 20L18 6 M14 4l6 0 0 6 M4 14l6 6 M20 20L14 14 M4 4l5 5', set: 'rubble|crate|rubble', centre: 'The ambush',
    desc: 'A tree lies across the road. The cuts on its trunk are fresh, and the birds have stopped singing.|A lone figure waves for help beside the road. The bushes behind them are holding their breath.|The road narrows between two banks here, and somebody has been waiting a while: there are apple cores everywhere.',
    twist: 'They were paid to stop one particular traveler, and the party fits the description.|Their leader is a deserter who would take a pardon over a purse.|They have not eaten in days and will run once two of them fall.|One of them is a captive, forced to play the bait.',
    ways: 'Spot the fresh cuts or the missing birdsong, and the party chooses where the fight starts.|They want goods, not graves. A bold bluff or a fair bribe can end it.|If they flee, their trail leads to a camp and what they took from the last travelers.'
  },
  toll: {
    label: 'Toll Blockade', fight: 'gang', icon: 'M3 8h18v4H3z M5 12v9 M19 12v9 M7 8l3 4 M12 8l3 4 M12 3v5', set: 'crate|barrel|brazier', centre: 'The barrier',
    desc: 'A pole bars the road. The people beside it wear matching sashes that were curtains until recently.|A painted board lists the prices: per head, per hoof, and per question.|Three carts wait at a barrier while a clerk counts coins very, very slowly.',
    twist: 'The toll is real, and the papers are in order. The money is not going where the papers say.|The real toll keepers are tied up in the ditch.|They are looking for somebody, and the toll is only an excuse to see every face.|Their captain owes a debt due tonight and has begun to panic.',
    ways: 'Paying works, but they will ask for more on the way back.|Good papers, a famous name or a confident lie gets the pole lifted.|The other travelers are angry too, and will join in if someone goes first.'
  },
  beast: {
    label: 'Monster Attack', fight: 'beast', icon: 'M4 4c1 7 2 12 5 16 M10 3c0 7 1 12 3 17 M17 4c-1 6-1 11 0 16', set: 'bones|rubble|crate', centre: 'The wreck of the cart',
    desc: 'A cart lies on its side with one wheel still turning. Something large is eating the horse.|Screams come from around the bend, then stop.|Deep claw marks cross the road, and the mud in them has not yet settled.',
    twist: 'It is guarding young in the ditch and will not chase anyone far.|It has been driven from its home by something worse.|It wears a broken collar. Someone will want it back.|A survivor is hiding under the cart and cannot keep quiet much longer.',
    ways: 'Food, fire or noise can drive it off without a fight.|The survivor knows the area and will owe the party a favour.|Tracks lead back to a lair, with the remains of other carts.'
  },
  wagon: {
    label: 'Broken-down Wagon', icon: 'M2 8h16v7H2z M18 11h4 M6 15a3 3 0 1 0 .1 0z M15 15a3 3 0 1 0 .1 0z M6 8V5 M14 8V5', set: 'crate|barrel|crate', centre: 'The stuck wagon',
    desc: 'A wagon sits axle-deep in the mud, and its owner is arguing with the mule.|One wheel has rolled into the ditch, and the rest of the wagon would like to follow it.|A family waits beside a broken cart with everything they own piled on the grass.',
    twist: 'Something in the cargo is knocking, politely, to be let out.|The axle was sawn through. Whoever did it is not far behind.|The owner is running from a marriage, a debt, or both.|The cargo belongs to someone the party knows.',
    ways: 'Strong backs or a clever lever get it moving again in an hour.|The owner offers a lift, a discount or gossip about the road ahead.|Looking under the canvas raises more questions than it answers.'
  },
  caravan: {
    label: 'Merchant Caravan', icon: 'M2 17V9c2-4 8-4 10 0v8z M13 17v-7c2-3 7-3 9 0v7z M6 17a2 2 0 1 0 .1 0z M17 17a2 2 0 1 0 .1 0z', set: 'crate|barrel|brazier', centre: 'The merchant\'s fire',
    desc: 'Painted wagons are drawn up beside the road, and somebody is frying onions.|A line of wagons has stopped for the night, with bells on every harness and guards on every corner.|A trader calls out prices before the party is even close enough to hear them.',
    twist: 'One of the guards is planning to rob it tonight.|The merchant is carrying a sealed letter and has begun to regret it.|The goods were stolen from the next town along the road.|They are one guard short, and nobody will say why.',
    ways: 'Trade here: ordinary goods at fair prices, and one odd thing at a suspicious one.|They will pay for company as far as the next town.|An evening at the fire is worth two good rumors and a bad song.'
  },
  bridge: {
    label: 'Washed-out Bridge', icon: 'M2 10c4-5 6-5 8-5 M22 10c-4-5-6-5-8-5 M2 10v5 M22 10v5 M6 7v5 M18 7v5 M2 20c3-3 5 2 8 0s5 2 12 0', set: 'rubble|crate|rubble', centre: 'The broken bridge',
    desc: 'The bridge is gone, except for the sign saying that it is safe.|Brown water roars where the middle of the bridge used to be.|Half a bridge reaches out over the river, and a crowd has gathered to disapprove of it.',
    twist: 'The supports were cut. Somebody wanted this road closed today.|Something living under the bridge is upset about its roof.|The ferryman downstream has doubled his price and looks very pleased.|A messenger is stranded on the far side, waving something urgent.',
    ways: 'Ropes, rafts or magic get people across. Horses and carts are harder.|There is a ford a few hours away, on land that belongs to someone.|Helping to mend the bridge earns the thanks of every town on the road.'
  },
  stranger: {
    label: 'Strange Traveler', icon: 'M12 3a3 3 0 1 0 .1 0z M7 21l2-11h6l2 11z M19 6v15', set: 'crate|rubble|rubble', centre: 'The stranger\'s fire',
    desc: 'Someone sits by a small fire at the roadside with exactly enough cups for everyone.|A figure walks towards the party, backwards, and greets them without turning round.|A very old person is sweeping the road, and has plainly swept a great deal of it.',
    twist: 'They have met the party before. The party has not met them yet.|They are gathering news for someone who means harm to the next town.|They are exactly what they appear to be, and find all the suspicion exhausting.|They have been dead for some time and would like to be told gently.',
    ways: 'They trade in answers: one true thing for one true thing.|Kindness earns a small charm that matters later.|Anyone who follows them finds that the road is longer than it was.'
  }
};
const ROAD_SPOTS = L('Crow Bend|the Old Milestone|Split Oak|the Low Ford|Widow\'s Rise|Three Stones|the Long Straight|Cutter\'s Hollow|the Leaning Sign|Halfway Hill');
const ROAD_AREAS = L('Tree line|Roadside ditch|High bank|Old milestone|The road ahead|Trampled verge');
const ROAD_SIGHTS = L('Wheel ruts are cut deep into the road here.|Fresh hoofprints leave the road and do not come back.|A milestone leans here. Someone has scratched out the distance.|The grass is pressed flat where people have been lying down.|Birds go quiet as you come close.|A boot stands upright with nobody near it.|There is a clear view of anyone coming.|A cooking fire here is still warm.');
const AMBUSHERS = { dark: 'Bandit', high: 'Bandit', steam: 'Highway Gang', magi: 'Scavenger', pirate: 'Cutthroat', norse: 'Raider', desert: 'Raider', shadow: 'Faceless', fey: 'Goblin' };
const isRoad = k => k in ROAD;
for (const [k, d] of Object.entries(ROAD)) {
  PLACE_KINDS[k] = { layout: 'field', icon: k }; FURNITURE[k] = L(d.set);
  for (const id of Object.keys(THEMES)) THEMES[id].places[k] = k === 'ambush' ? `${AMBUSHERS[id]} ${d.label}` : d.label;
}
FOLK.ambush = FOLK.toll = FOLK.camp; FOLK.beast = /spider|bear|wolf|troll|wyvern|dragon|giant|crab|serpent|worm|hydra|hound|beast|crocodile|constrictor|boar|panther|stalker|\broc\b|manticore|mammoth|ogre|linnorm|scorpion|jackal/i;

// where the road runs on the encounter map, as a height for each column
const roadY = (D, x) => D.h / 2 + Math.sin(x / 8 + D.road) * 1.7 - Math.sin(D.w / 16 + D.road) * 1.7;
function dressRoad(D, r) {
  const cx = D.w / 2, cy = D.h / 2, put = (t, x, y, o) => D.items.push({ t, x: Math.round(x), y: Math.round(y), rot: 0, ...o }), on = x => roadY(D, x) - .5;
  if (D.kind === 'ambush') { put('log', cx, on(cx), { big: 1 }); put('rubble', cx + 1, on(cx) - 4); put('rubble', cx - 2, on(cx) + 4); }
  if (D.kind === 'toll') { put('log', cx, on(cx), { big: 1 }); put('tent', cx + 2, on(cx) - 5); put('fire', cx - 1, on(cx) - 4); put('wagon', cx - 6, on(cx - 6)); put('wagon', cx - 11, on(cx - 11)); }
  if (D.kind === 'beast') { put('wagon', cx + 1, on(cx) + 1, { tip: 1 }); put('bones', cx - 2, on(cx)); put('crate', cx + 3, on(cx) + 3); put('crate', cx + 4, on(cx) - 2); }
  if (D.kind === 'wagon') { put('wagon', cx, on(cx) + 1, { tip: .5 }); put('crate', cx - 3, on(cx) + 3); put('barrel', cx - 2, on(cx) + 4); put('crate', cx + 3, on(cx) - 3); }
  if (D.kind === 'caravan') { put('fire', cx, on(cx) - 5); for (const d of [-7, 0, 7]) put('wagon', cx + d, on(cx + d)); put('tent', cx - 5, on(cx) - 6); put('tent', cx + 5, on(cx) - 6); }
  if (D.kind === 'stranger') { put('fire', cx, on(cx) - 4); put('tent', cx + 4, on(cx) - 5); }
  if (D.kind === 'bridge') { put('planks', cx - 3, on(cx - 3)); put('planks', cx + 3, on(cx + 3), { flip: 1 }); put('rubble', cx, on(cx) + 2); }
}
// the person at the heart of a meeting that is not a fight
function roadNpc(kind, theme, r) {
  const a = person(theme, r), want = { wagon: 'wants help with the wheel, and no questions about the cargo', caravan: 'wants to sell something before morning', bridge: 'wants to be on the other side by nightfall', stranger: 'wants company, and perhaps something else' }[kind];
  return want ? `${a.name}, ${a.folk}, who ${want}` : '';
}
function roadFacts(world, poi, near) {
  const d = ROAD[poi.kind], r = makeRng(poi.seed + 11 + (poi.reroll || 0) * 31);
  return { desc: r.pick(L(d.desc)), twist: r.pick(L(d.twist)), ways: L(d.ways), hooks: [], near };
}
