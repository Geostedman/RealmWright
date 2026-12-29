// ---------- the party's ledger: what they own, what people think of them, and what they did ----------
// root.pack: { gold, items: [{ n: name, q: how many, note, worth }] }. One purse for every realm
// root.sold: what they bought from each shop, as [how many, on which day], so the last one is really gone. Shops restock in time
// root.looted: treasure already taken, by map, floor and room
// doc.fame: a score for each faction ('f' + number) and guild ('g:' + id). doc.fameWhy: the last few reasons
// doc.deeds: bosses beaten and townsfolk killed that have been counted already
// root.tale: the journal, [{ s: session, d: day, k: kind, t: text, w: who or where, g: gold, key }]. root.session: which session it is now
// root.recaps: "last time on" texts the storyteller has changed, by session
const packOf = () => root.pack || { gold: 0, items: [] }, coinNow = () => THEMES[world.doc.params.theme].coin, money = n => `${Math.round(n).toLocaleString('en')} ${coinNow()}`;
const packIn = () => { const p = root.pack = root.pack || { gold: 0, items: [] }; p.items = p.items || []; return p; };
// ----- whose money: the shared pool (''), one adventurer (their id), or everybody in even shares ('all') -----
// The pool is pack.gold, and each adventurer's own money is in pack.purses. Loot, pay and sales go to whoever is picked, or the pool
const pursers = () => feat('heroes') ? root.heroes || [] : [], purseOf = id => id ? (packOf().purses || {})[id] || 0 : packOf().gold;
const allGold = () => packOf().gold + pursers().reduce((s, h) => s + purseOf(h.id), 0);
let poolName = () => 'The party pool';
const payer = () => { const w = packOf().payer || '', hs = pursers(); return w === 'all' && hs.length || hs.some(h => h.id === w) ? w : ''; };
const evenly = n => { const hs = pursers(), b = Math.floor(n / hs.length), x = n - b * hs.length; return hs.map((h, i) => [h.id, b + (i < x ? 1 : 0)]); };
const setPurse = (id, n) => { const p = packIn(); n = clamp(Math.round(n) || 0, 0, 99999999); if (id) p.purses = { ...(p.purses || {}), [id]: n }; else p.gold = n; };
const shortBy = c => payer() === 'all' ? evenly(c).reduce((s, [id, n]) => s + Math.max(0, n - purseOf(id)), 0) : Math.max(0, c - purseOf(payer()));
const moveGold = n => { for (const [id, v] of payer() === 'all' ? evenly(Math.abs(n)) : [[payer(), Math.abs(n)]]) setPurse(id, purseOf(id) + (n < 0 ? -v : v)); };   // inside a change; minus takes it away
const payerName = () => payer() === 'all' ? 'Everyone' : payer() ? pursers().find(h => h.id === payer()).name : pursers().length ? poolName() : 'The party';
const shortText = c => { const who = payer(), n = money(shortBy(c)); return who === 'all' ? `Some of them cannot pay their share. ${n} is missing.` : `${payerName()} ${pursers().length ? 'is' : 'are'} ${n} short.`.replace('The party are', 'They are'); };
const purseOptions = (sel, all) => [['', `${cap1(poolName().slice(4))}, ${money(purseOf(''))}`], ...pursers().map(h => [h.id, `${h.name}, ${money(purseOf(h.id))}`]), ...(all ? [['all', 'Everyone, an even share']] : [])].map(([v, t]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`).join('');
const payerPick = () => pursers().length ? `<label>Whose money?<select name="who">${purseOptions(payer(), true)}</select></label>` : '';
function setPayer(v) { if (v === payer()) return; packIn().payer = v; stash(); }
const andList = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
const itemName = i => i.q > 1 ? `${i.n} ×${i.q}` : i.n;
// An item's who is the adventurer who carries it. Without one it is shared, and so is anything whose carrier has left
const carrier = i => i.who && pursers().some(h => h.id === i.who) ? i.who : '', carried = id => packOf().items.filter(i => carrier(i) === id), carriedText = id => { const l = carried(id); return l.length ? `Carries ${l.map(itemName).join(', ')}` : 'Carries nothing of note'; };
const byCarrier = () => [['', 'Shared'], ...pursers().map(h => [h.id, h.name])].map(([id, name]) => ({ id, name, list: packOf().items.map((i, k) => [i, k]).filter(([i]) => carrier(i) === id) })).filter(g => g.list.length);
function giveItem(k, who, q) {   // inside a change
  const p = packIn(), i = p.items[k]; if (!i || carrier(i) === who) return; q = Math.min(q, i.q); i.q -= q; if (i.q < 1) p.items.splice(k, 1); packAdd(i.n, q, i.note, i.worth, who);
}
function packAdd(n, q = 1, note = '', worth = 0, who = '') {
  const p = packIn(), had = p.items.find(i => i.n.toLowerCase() === n.toLowerCase() && (i.worth || 0) === (worth || 0) && carrier(i) === who); if (had) had.q += q; else p.items.push({ n, q, note, worth, ...(who ? { who } : {}) });
}
// "a silver idol worth 40 gold" is a thing, "a purse of 40 gold" is money, and "500 gold, and the deed to a castle" is both
const COUNTS = { two: 2, three: 3, four: 4, five: 5, six: 6 };
function lootParse(text) {
  const out = { gold: 0, items: [] }, tidy = s => cap1(s.trim().replace(/^(an?|the|some|his|her|their) /i, '').replace(/[.,;]+$/, '')), coins = [...new Set(Object.values(THEMES).map(t => t.coin))].join('|');
  const thing = (s, worth) => { const m = s.trim().match(/^(two|three|four|five|six|\d+) (.+)$/i), n = m ? COUNTS[m[1].toLowerCase()] || +m[1] : 1; s = tidy(m ? n > 1 ? m[2].replace(/^(.*[^s])s$/, '$1') : m[2] : s); if (s) out.items.push({ n: s, q: Math.max(1, n), worth: worth || 0 }); };
  const num = s => +s.replace(/,/g, ''), worth = text.match(new RegExp(`^(.*?),? worth ([\\d,]+) (?:${coins})(.*)$`, 'i')); if (worth) { thing(worth[1] + worth[3], num(worth[2])); return out; }
  const m = text.match(new RegExp(`([\\d,]+) (?:${coins})`, 'i')); if (!m) { thing(text); return out; }
  out.gold = num(m[1]); const rest = text.slice(m.index + m[0].length), more = rest.match(/^,? (?:and|with) (?:the |a |an )?(.+)$/i); if (more) thing(more[1].replace(/^very polite curse$/i, 'chest with a very polite curse')); return out;
}
const lootText = l => andList([...(l.gold ? [money(l.gold)] : []), ...l.items.map(itemName)]);
function gain(l, why) {   // inside a change
  if (!feat('stash')) return; packIn().gold += l.gold; for (const i of l.items) packAdd(i.n, i.q, i.note || '', i.worth); tell('got', `gained ${lootText(l)}${why ? ' ' + why : ''}`, { g: l.gold, w: andList(l.items.map(itemName)) });
}
// ----- treasure on an encounter map -----
const roomLoot = o => [...(o.loot ? [o.loot] : []), ...(o.moreLoot || []).map(q => q.text)], lootKey = i => fightKey(dun.poi) + '|' + hashStr(fightPlan(dun.poi)) + '|' + dun.level + '|' + i;
const isLooted = i => !!(root.looted || {})[lootKey(i)];
function lootBtn(i) { const o = dun.D.rooms[i]; return !feat('stash') || !feat('treasure') || !roomLoot(o).length ? '' : isLooted(i) ? '<p class="note" data-lootroom>The party has taken this treasure.</p>' : `<button class="btn small" data-loot="${i}" data-lootroom>Party takes it</button>`; }
function takeLoot(i) {
  const o = dun.D.rooms[i], l = { gold: 0, items: [] }; if (!o || isLooted(i)) return; for (const t of roomLoot(o)) { const q = lootParse(t); l.gold += q.gold; l.items.push(...q.items); }
  change(() => { root.looted = { ...(root.looted || {}), [lootKey(i)]: 1 }; gain(l, `at ${dun.poi.name}`); }, { light: true, soft: true });
  const e = $(`#dun li[data-r="${i}"] [data-lootroom]`); if (e) e.outerHTML = lootBtn(i); for (const c of dun.img.anim.chests || []) if (c.room === i) c.opened = true; dunDraw(); booksChanged(); toast(`The party takes ${lootText(l)}`);
}
function askLoot(i) {
  const o = dun.D.rooms[i], l = o ? roomLoot(o) : []; if (!l.length || isLooted(i) || !feat('stash') || !dun.gm) return false;
  dialog(`<h2>Treasure</h2><p>${l.map(t => esc(cap1(t)) + '.').join('<br>')}</p><div class="end"><button type="button" class="btn" data-cancel>Leave it there</button><button class="btn solid" value="ok">Party takes it</button></div>`, () => { setTimeout(() => takeLoot(i)); }); return true;
}

// ----- the stash window -----
const shareCount = () => (root.heroes || []).length || (world.doc.party || { size: 4 }).size;
function stashDialog() {
  let said = '', addFor = ''; const whoOptions = (sel, pre = '', no) => [['', 'Shared'], ...pursers().map(h => [h.id, h.name])].filter(([v]) => v !== no).map(([v, t]) => `<option value="${pre}${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const carryOptions = i => { const c = carrier(i); return whoOptions(c) + (i.q > 1 ? `<optgroup label="Move just one to">${whoOptions(null, '1:', c)}</optgroup>` : ''); };
  const d = $('#dlg'), draw = () => {
    const box = $('.ledger .scrollbox', d), top = box ? box.scrollTop : 0; setTimeout(() => { const b = $('.ledger .scrollbox', d); if (b && top) b.scrollTop = top; });
    const p = packOf(), n = shareCount(), hs = pursers(), total = p.items.reduce((s, i) => s + (i.worth || 0) * i.q, 0);
    d.innerHTML = `<form method="dialog" class="ledger"><h2>Party stash</h2><div class="row"><label>${hs.length ? 'Party pool' : 'Money'}, in ${esc(coinNow())}<input name="gold" type="number" min="0" max="99999999" value="${p.gold}"></label><p class="note">${n > 1 && p.gold >= n ? `Shared between ${n}, that is ${Math.floor(p.gold / n).toLocaleString('en')} each.` : hs.length ? 'Loot and pay go here first.' : 'What they find, earn and spend is counted here.'}</p></div>
    ${hs.length ? `<fieldset class="purses"><legend>Each adventurer's own</legend>${hs.map(h => `<label><span>${esc(h.name)}</span><input type="number" min="0" max="99999999" data-purse="${esc(h.id)}" value="${purseOf(h.id)}"></label>`).join('')}<div class="acts"><button type="button" class="btn small" data-share="out" ${p.gold < hs.length ? 'disabled' : ''}>Share the pool out evenly</button><button type="button" class="btn small" data-share="in" ${allGold() > p.gold ? '' : 'disabled'}>Put it all in the pool</button></div><div class="handover"><label>Hand over<input type="number" name="amount" min="1" max="99999999"></label><label>From<select name="from">${purseOptions('')}</select></label><label>To<select name="to">${purseOptions(hs[0].id)}</select></label><button type="button" class="btn small" data-hand-over>Move</button></div><p class="note" data-said role="status">${esc(said)}</p></fieldset>` : ''}
    <div class="scrollbox" tabindex="0" role="region" aria-label="What they own">${p.items.length ? `<table>${byCarrier().map(c => `${hs.length ? `<tr><th colspan="3">${esc(c.name)}</th></tr>` : ''}${c.list.map(([i, k]) => `<tr><td>${esc(i.n)}${i.q > 1 ? ` <b>×${i.q}</b>` : ''}${i.note ? `<small>${esc(i.note)}</small>` : ''}${hs.length ? `<select data-carry="${k}" aria-label="Who carries ${esc(i.n)}">${carryOptions(i)}</select>` : ''}</td><td><input type="number" min="0" max="9999999" data-worth="${k}" value="${i.worth || ''}" placeholder="Worth" aria-label="What one ${esc(i.n)} is worth"></td><td><button type="button" class="btn small" data-use="${k}">${i.q > 1 ? 'Use one' : 'Remove'}</button></td></tr>`).join('')}`).join('')}</table>` : '<p class="note">Nothing yet. Open chests, finish jobs or go shopping to fill it.</p>'}</div>${total ? `<p class="note">Goods worth about ${money(total)}. Shops pay around half.</p>` : ''}
    <fieldset class="additem"><legend>Add something</legend><input name="n" placeholder="What is it?" aria-label="What is it?" maxlength="80"><input name="q" type="number" min="1" max="999" value="1" aria-label="How many"><input name="worth" type="number" min="0" placeholder="Worth" aria-label="What one is worth">${hs.length ? `<select name="who" aria-label="Who carries it">${whoOptions(addFor)}</select>` : ''}<button type="button" class="btn small" data-additem>Add</button></fieldset>
    <div class="end">${feat('present') && feat('handouts') ? '<button type="button" class="btn" data-showpack>Show on players\' screen</button>' : ''}<button class="btn solid">Done</button></div></form>`;
    const f = $('form', d), add = () => { const v = f.elements, n = v.n.value.trim(); if (!n) return v.n.focus(); addFor = v.who ? v.who.value : ''; change(() => packAdd(n, clamp(parseInt(v.q.value) || 1, 1, 999), '', Math.max(0, parseInt(v.worth.value) || 0), addFor), { light: true, soft: true }); draw(); $('[name=n]', d).focus(); booksChanged(); };
    f.elements.gold.onchange = e => { change(() => { packIn().gold = clamp(parseInt(e.target.value) || 0, 0, 99999999); }, { light: true, soft: true }); booksChanged(); draw(); };
    f.onchange = e => { const u = e.target.dataset.purse; if (u) { change(() => setPurse(u, parseInt(e.target.value)), { light: true, soft: true }); booksChanged(); said = ''; return draw(); } const m = e.target.dataset.carry; if (m != null) { const v = e.target.value, one = v.startsWith('1:'); change(() => giveItem(+m, one ? v.slice(2) : v, one ? 1 : Infinity), { light: true, soft: true }); booksChanged(); return draw(); } const k = e.target.dataset.worth; if (k == null) return; change(() => { packIn().items[+k].worth = clamp(parseInt(e.target.value) || 0, 0, 9999999); }, { light: true, soft: true }); draw(); };
    f.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); e.target.name === 'amount' ? handOver() : e.target.name === 'gold' || e.target.dataset.purse || e.target.dataset.worth != null ? e.target.blur() : add(); } };
    const handOver = () => {
      const v = f.elements, n = parseInt(v.amount.value) || 0, a = v.from.value, b = v.to.value, name = id => id ? hs.find(h => h.id === id).name : 'the party pool'; if (n < 1) return v.amount.focus(); const tell = t => { said = t; $('[data-said]', f).textContent = t; };
      if (a === b) return tell('Pick two different purses.'); if (n > purseOf(a)) return tell(`There is only ${money(purseOf(a))} there.`); change(() => { setPurse(a, purseOf(a) - n); setPurse(b, purseOf(b) + n); }, { light: true, soft: true }); said = `Moved ${money(n)} from ${name(a)} to ${name(b)}.`; booksChanged(); draw();
    };
    const share = out => { change(() => { if (out) { const n = Math.floor(p.gold / hs.length); for (const h of hs) setPurse(h.id, purseOf(h.id) + n); setPurse('', packOf().gold - n * hs.length); said = `${money(n)} each.`; } else { setPurse('', allGold()); for (const h of hs) setPurse(h.id, 0); said = 'All of it is in the pool.'; } }, { light: true, soft: true }); booksChanged(); draw(); };
    f.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.share) return share(b.dataset.share === 'out'); if ('handOver' in b.dataset) return handOver(); if (b.dataset.use != null) { change(() => { const l = packIn().items, i = l[+b.dataset.use]; if (--i.q < 1) l.splice(+b.dataset.use, 1); }, { light: true, soft: true }); booksChanged(); draw(); } if ('additem' in b.dataset) add(); if ('showpack' in b.dataset) { handShow({ kind: 'page', title: 'What the party carries', body: hs.length ? [`Party pool: ${andList([money(packOf().gold), ...carried('').map(itemName)])}`, ...hs.map(h => `${h.name}: ${andList([money(purseOf(h.id)), ...carried(h.id).map(itemName)])}`)].join('\n') : [money(packOf().gold), ...packOf().items.map(itemName)].join('\n') }); d.close(); } };
  };
  draw(); d.showModal();
}

// ----- buying and selling. The shop window itself is in 09-shops.js -----
const dayNow = () => (root.trek || {}).day || 0, soldKey = (poi, s, w) => [hereId(), (s.hails || poi).id, s.id, w.name].join('|');
const soldCount = k => { const q = (root.sold || {})[k]; return q && dayNow() - q[1] < 14 ? q[0] : 0; };
const wareLeft = (poi, s, w) => w.left ? Math.max(0, w.left - soldCount(soldKey(poi, s, w))) : Infinity;
const SERVED = ['supper', 'drink', 'rooms', 'hot', 'body', 'bank'], SERVICE = /\bper (day|night|week|month|hundred|head|mile|crate|cartload)\b|\bread\b|\btuning\b|\brepair|for tonight|\bfuneral|mourners|\bdrawn\b|\bmending\b|\bmended\b|\btar a hull|\bpatch a hole|grave guard|appraisal|\bticket\b|table for|porters|dealt with|written for you|question answered|omen explained/i;
// more of what is done for somebody, and so never lies in a bag: work on what they have, a place to sit, words, treatments, and what a guild does
const SERVED_NOT = /^(rope|scroll)\b/i, SERVED_TOO = /^(anchor$|curtained alcove|lantern hire|fire bowl|late special|armou?r polish and straps|horseshoes and fitting|re-shoeing|silver a weapon|sharpen and mend|knife sharpened|engraving|hidden (pocket|drawer)|curtains, made to fit|letter written|certified copy|contract drawn|patent filed|register a patent|expedited stamp|search of records|copy a spell|cast a simple spell|lift a small curse|identify an item|item identified|enchantment removed|minor enchantment|weapon rune|name rune|bind rune|runestone raised|carving lesson|music lesson|wand safety lesson|a day of training|an hour in the library|private feast|bed for the|private room|private booth|corner booth|reservation|seat |bench to sleep|feast seat|bath and laundry|night of sanctuary|night vigil|burial|embalming|blessing|healing prayer|lesser curse|curse (lifted|removed|applied|detected)|the dead spoken|dead relative|question for the dead|name of your killer|card reading|lucky number|bad news|s[eé]ance|bones cast|dream read|doom |weather for the week|wind forecast|rune cast on|leeching|bone setting|teeth pulled|amputation|fever broken|treat a wound|cure a disease|care for|gossip|rumou?r|buy a rumor|news |road report|who owes whom|where the guards drink|saga, one|a tale|your deeds sung|insult|praise poem|eulogy|quiet weeping|full lament|procession|somebody to remember|grief taken|forgetting|name remembered|boast witnessed|tour with|potion tasting|drinking contest|snake dance|letter-writer|board game, borrowed|water pipe for|place with|passage|hire |hired |guide, per|track someone|commission|spread a story|post a job|ask for|turn in|buy out|protection|apprenticeship|membership|yearly membership|warranty|storm insurance|core tune-up|oil and tune-up|recharge|removal|cover-up|swallow, for luck|crew mark|sweetheart|sea serpent, full|tattoo that|map, hidden ink|glow tattoo|colou?r-changing irises|memory (stored|checked)|return of a pawned|message to the living|ship renamed|barnacles|hull patch|wagon repair|tower clock|automaton|debt bought|forgiveness|promise|introduction|society introduction|a round for the house|no questions$|sell a memory|sell something|blood taken|trophy (bought|mounted))/i;
const isService = (w, shelf) => SERVICE.test(w.name) && !SERVED_NOT.test(w.name) || SERVED_TOO.test(w.name) || SERVED.some(k => SHELVES[k][0] === shelf);
function buyWare(poi, s, w, shelf, cost) {   // says what happened
  if (shortBy(cost)) return shortText(cost); if (wareLeft(poi, s, w) < 1) return 'That was the last one.'; const only = isService(w, shelf);
  change(() => {
    moveGold(-cost); if (w.left) { const k = soldKey(poi, s, w); root.sold = { ...(root.sold || {}), [k]: [soldCount(k) + 1, dayNow()] }; } if (!only) packAdd(w.name, 1, w.note, w.cost, payer() === 'all' || isBoat(w.name) ? '' : payer());
    tell('paid', '', { key: 'buy|' + poi.id + '|' + s.id, g: -cost, w: w.name, at: `${s.name} in ${poi.name}` });
  }, { light: true, soft: true }); booksChanged(); soundAct('coins'); return `${only ? 'Paid for' : 'Bought'} ${w.name}${cost ? ` for ${money(cost)}` : ''}.`;
}
// what a shop gives for it, or 0 where they do not want it (09-shopsell.js)
const sellPrice = (i, mul, s) => { const k = s ? buyRate(s, i) : .5; return k && i.worth && !(i.bites && i.q < 2) ? Math.max(1, Math.round(i.worth * k / mul)) : 0; };
function sellWare(poi, s, k, mul) {
  const i = packOf().items[k]; if (!i) return ''; const n = sellPrice(i, mul, s); if (!n) return ''; change(() => { const p = packIn(), q = p.items[k]; moveGold(n); if (--q.q < 1) p.items.splice(k, 1); tell('got', `sold ${i.n} for ${money(n)}`, { g: n }); }, { light: true, soft: true }); booksChanged(); soundAct('coins'); return `Sold ${i.n} for ${money(n)}.`;
}

// ---------- reputation ----------
const FAME_WORDS = ['Hated', 'Distrusted', 'Neutral', 'Liked', 'Honored'], FAME_PRICE = [1.5, 1.2, 1, .9, .8], FAME_PAY = [.6, .85, 1, 1.15, 1.3];
const fameAt = key => feat('fame') && (world.doc.fame || {})[key] || 0, fameLevel = v => v <= -6 ? 0 : v <= -2 ? 1 : v < 3 ? 2 : v < 7 ? 3 : 4, standing = key => fameLevel(fameAt(key));
const landLord = (x, y) => { const k = world.realm[landCell(x, y)], n = k < WAR_ZONE && world.doc.nations[k]; return feat('factions') && n && !n.gone ? k : -1; };
const fameName = key => key[0] === 'f' ? (world.doc.nations[+key.slice(1)] || {}).name : (guildById(key.slice(2)) || {}).name;
// inside a change. A faction's friends and enemies hear of it too
function fameAdd(key, n, why, quiet) {
  if (!feat('fame') || !n) return; const d = world.doc, f = d.fame = { ...(d.fame || {}) }; f[key] = (f[key] || 0) + n; if (!f[key]) delete f[key];
  const w = d.fameWhy = { ...(d.fameWhy || {}) }; w[key] = [...(w[key] || []), { n, t: why }].slice(-6);
  if (quiet || key[0] !== 'f' || Math.abs(n) < 2) return; const k = +key.slice(1); d.nations.forEach((q, i) => { if (q.gone || i === k) return; const tie = tieOf(d, k, i); if (tie === 'war') fameAdd('f' + i, -Math.sign(n), n > 0 ? `They helped ${d.nations[k].name}` : `They hurt ${d.nations[k].name}`, true); if (tie === 'ally') fameAdd('f' + i, Math.sign(n), n > 0 ? `They helped our friends, ${d.nations[k].name}` : `They hurt our friends, ${d.nations[k].name}`, true); });
}
const shopFame = (poi, s) => { if (!feat('fame')) return 2; if (s.guild && guildById(s.guild)) return standing('g:' + s.guild); const k = landLord(poi.x, poi.y); return k < 0 ? 2 : standing('f' + k); };
const FAME_SAYS = [['Prices are half as high again', 'they may send people after the party'], ['Prices are a fifth higher', 'they may send people after the party'], ['Ordinary prices'], ['Prices are a tenth lower', 'their patrols help on the road'], ['Prices are a fifth lower', 'their patrols help on the road']], GUILD_SAYS = ['No work for the party, and high prices', 'Poorer pay and higher prices', 'Ordinary pay and prices', 'Better pay and lower prices', 'The best jobs, the best pay and the lowest prices'];
function fameBox(key, head) {
  if (PLAYER || !feat('fame') || key[0] === 'f' && !feat('factions') || !fameName(key)) return ''; const v = fameAt(key), l = fameLevel(v), why = ((world.doc.fameWhy || {})[key] || []).slice().reverse().slice(0, 4);
  return `<div class="famebox" data-famebox="${esc(key)}" data-head="${esc(head || '')}"><h3>${esc(head || 'What they think of the party')}</h3><div class="famerow"><b>${FAME_WORDS[l]}</b><span class="famebar" role="img" aria-label="${v} on a scale from minus 10 to 10"><i style="left:${50 + clamp(v, -10, 10) * 4.6}%"></i></span><button class="btn small" data-fame="${esc(key)}" data-n="-1" aria-label="Think less of the party">−</button><button class="btn small" data-fame="${esc(key)}" data-n="1" aria-label="Think better of the party">+</button></div><p class="note">${key[0] === 'f' ? andList(FAME_SAYS[l]) : GUILD_SAYS[l]}.</p>${why.length ? `<ul class="why">${why.map(q => `<li><b>${q.n > 0 ? '+' : '−'}${Math.abs(q.n)}</b> ${esc(q.t)}</li>`).join('')}</ul>` : ''}</div>`;
}
const fameHere = poi => { const k = landLord(poi.x, poi.y); return k < 0 || poi.ruined || !isTown(poi.kind) ? '' : fameBox('f' + k, `What ${world.doc.nations[k].name.replace(/^The /, 'the ')} thinks of the party`); };
function fameList() {
  if (!feat('fame')) return ''; const l = Object.entries(world.doc.fame || {}).filter(([k, v]) => v && fameName(k)).sort((a, b) => b[1] - a[1]);
  return `<h3>Reputation</h3>${l.length ? `<ul class="why">${l.map(([k, v]) => `<li><b>${FAME_WORDS[fameLevel(v)]}</b> ${esc(fameName(k))}</li>`).join('')}</ul>` : '<p class="note">Nobody has an opinion yet. Jobs done, beasts slain and townsfolk helped or harmed change that.</p>'}`;
}
// who would send people after them, out here? The faction whose land it is, or a guild with a hall close by
function whoHunts(x, y) {
  if (!feat('fame')) return null; const k = landLord(x, y); if (k >= 0 && standing('f' + k) < 2) return { name: world.doc.nations[k].name, hard: standing('f' + k) === 0 };
  for (const g of world.doc.guilds || []) if (standing('g:' + g.id) === 0 && hallsOf(g.id).some(p => dist(p.x, p.y, x, y) < 150)) return { name: g.name, hard: true }; return null;
}
const whoHelps = (x, y) => { const k = landLord(x, y); return k >= 0 && standing('f' + k) > 2 ? world.doc.nations[k].name : ''; };
// when a job is over, inside the change that says so
function jobPaid(j) {
  const m = (j.pay || '').match(/([\d,]+)/), more = (j.pay || '').match(/ and (.+)$/), g = guildById(j.guild), t = world.byId.get(j.town), l = { gold: m ? +m[1].replace(/,/g, '') : 0, items: [] };
  if (more) l.items.push({ n: cap1(more[1].replace(/^an? /, '')), q: 1, worth: 0, note: `From ${g ? g.name : j.from || 'a job'}` }); else if (!m && j.pay) l.items.push({ n: cap1(j.pay.replace(/^an? /, '')), q: 1, worth: 0, note: `From ${j.from || (g ? g.name : 'a job')}` });
  tell('did', `finished the job “${j.title}”${g ? ` for ${g.name.replace(/^The /, 'the ')}` : j.from ? ` for ${j.from}` : ''}`); if (l.gold || l.items.length) gain(l, 'as payment');
  if (g) fameAdd('g:' + g.id, 2, `Finished “${j.title}”`); const k = t ? landLord(t.x, t.y) : -1; if (k >= 0) fameAdd('f' + k, 1, `Helped people in ${t.name}`);
}
function jobDropped(j) { if (guildById(j.guild)) fameAdd('g:' + j.guild, -1, `Gave up on “${j.title}”`); tell('did', `gave up on the job “${j.title}”`); }
// bosses beaten and townsfolk killed count once each. Bringing them back takes it away again
function deedCheck() {
  if (PLAYER || !dun || !feat('fame') && !feat('tale')) return; const p = dun.poi, d = world.doc, at = p.inside ? world.byId.get(p.of.id) : p, was = d.deeds || {}, k = at ? landLord(at.x, at.y) : -1; let said = '';
  for (const t of dun.tokens) {
    const boss = t.role === 'boss' && !p.inside; if (!boss && !(t.role === 'npc' && p.inside)) continue; const key = [p.id, hashStr(fightPlan(p)), dun.level, t.id].join('|'); if (!!was[key] === !!t.dead) continue;
    const all = d.deeds = { ...(d.deeds || {}) }, n = (boss ? 1 : -3) * (t.dead ? 1 : -1), who = t.named ? t.name : an(t.name.toLowerCase()); if (t.dead) { all[key] = 1; tell('did', boss && p.sent ? `beat the ${p.name[0].toLowerCase() + p.name.slice(1)}` : boss ? `defeated the ${t.name.replace(/^the /i, '')} at ${p.name}` : `killed ${who} at ${p.name}`, { key }); } else { delete all[key]; untell(key); }
    if (k >= 0 && !p.sent) { fameAdd('f' + k, n, t.dead ? boss ? `Dealt with ${p.name}` : `Killed ${who} in ${at.name}` : `${cap1(who)} is alive after all`); if (feat('fame')) said = `${d.nations[k].name} will ${t.dead ? 'hear' : 'think no more'} of this`; }
  }
  if (said) { stash(); toast(said); }
}

// ---------- the session journal ----------
const sessionNow = () => root.session || 1, taleOf = n => (root.tale || []).filter(q => q.s === n);
function tell(k, t, more = {}) {
  if (PLAYER || !feat('tale')) return; const l = root.tale = (root.tale || []).slice(-600), s = sessionNow(), had = more.key && l.find(q => q.key === more.key && q.s === s);
  if (had) { if (k === 'paid') { l[l.indexOf(had)] = { ...had, g: had.g + more.g, w: had.w + ', ' + more.w }; } return; } l.push({ s, d: root.trek ? dayText(root.trek) : '', k, t, ...more });
}
function untell(key) { if (root.tale) root.tale = root.tale.filter(q => q.key !== key); }
// lines of the travel log go in as well
function tellTrek(text) { const m = text.match(/^(?:Arrived (?:in|at)|Came upon|Stepped through|The story begins in) (.+?)\.(?: |$)/), road = /^(Set off|Rested|The story begins\.)/.test(text); tell(m ? 'went' : road ? 'road' : 'peril', text.replace(/\.$/, ''), m ? { w: m[1] } : road ? {} : { w: text.replace(/\.$/, '') }); }
// going into a place counts when the party is there, or when the players are watching
function tellVisit(poi) {
  if (PLAYER || !feat('tale')) return; const at = poi.inside ? world.byId.get(poi.of.id) : poi, t = partyHere(); if (!at || !(t && dist(t.x, t.y, at.x, at.y) < 1.2 || pres && !pres.closed)) return; const n = (root.tale || []).length;
  tell(isRoad(poi.kind) ? 'road' : 'went', poi.inside ? `Visited ${poi.name} in ${at.name}` : `Explored ${poi.name}`, { key: 'in|' + poi.id, w: poi.inside ? `${poi.name} in ${at.name}` : poi.name }); if ((root.tale || []).length !== n) stash();
}
const tally = w => { const m = new Map(); for (const n of w.split(', ')) m.set(n, (m.get(n) || 0) + 1); return [...m].map(([n, c]) => c > 1 ? `${n} ×${c}` : n).join(', '); };
const taleText = q => q.k === 'paid' ? `Spent ${money(-q.g)} at ${q.at}: ${tally(q.w)}` : q.k === 'met' ? `Met ${q.w}` : cap1(q.t);
function recapText(n) {
  const l = taleOf(n); if (!l.length) return ''; const r = makeRng(hashStr(root.title + '|' + n)), of = k => l.filter(q => q.k === k), uniq = a => [...new Set(a)], out = [`Last time on ${root.title}…`], low = s => s.replace(/^The /, 'the ');
  const places = uniq(of('went').map(q => low(q.w))), days = uniq(l.map(q => q.d).filter(Boolean)), p = [];
  if (places.length === 1) p.push(`${r.pick(['Our story took us to', 'The party found themselves at', 'It all happened at'])} ${places[0]}.`);
  else if (places.length) p.push(`${r.pick(['The party began at', 'The party started out at', 'The party set out from'])} ${places[0]}, ${places.length > 2 ? `passed through ${andList(places.slice(1, -1).slice(0, 5))}, ` : ''}and ${r.pick(['came at last to', 'ended up at', 'made their way to'])} ${places[places.length - 1]}.`);
  if (days.length > 1) p.push(`It took them from ${days[0].replace('Day', 'day')} to ${days[days.length - 1].replace('Day', 'day')}.`);
  const road = uniq(of('peril').map(q => q.w)); if (road.length) p.push(`${r.pick(['Trouble found them on the way', 'The road was not kind', 'They did not travel in peace'])}: ${andList(road.map(s => /^(A|An|The) /.test(s) ? s[0].toLowerCase() + s.slice(1) : an(s[0].toLowerCase() + s.slice(1))).slice(0, 4))}.`); if (p.length) out.push(p.join(' '));
  const q2 = [], met = uniq(of('met').map(q => q.w)); if (met.length) q2.push(`They met ${andList(met.slice(0, 5))}${met.length > 5 ? ', among others' : ''}.`); for (const h of of('heard').slice(-3)) q2.push(cap1(h.t) + '.'); if (q2.length) out.push(q2.join(' '));
  const did = of('did').map(q => q.t); if (did.length) out.push(`${r.pick(['They', 'Along the way they', 'Before the night was over, they'])} ${andList(did.slice(-6))}.`);
  const got = l.reduce((s, q) => s + Math.max(0, q.g || 0), 0), paid = l.reduce((s, q) => s - Math.min(0, q.g || 0), 0), things = uniq(of('got').map(q => q.w).filter(Boolean)), g = []; if (got) g.push(`earned ${money(got)}`); if (things.length) g.push(`came away with ${andList(things.slice(0, 5).map(s => s[0].toLowerCase() + s.slice(1)))}`); if (paid) g.push(`spent ${money(paid)}`); if (g.length) out.push(`They ${andList(g)}.`);
  for (const q of of('note')) out.push(q.t); const end = []; if (n === sessionNow() || n === sessionNow() - 1) { const jobs = feat('jobs') ? takenJobs() : []; if (jobs.length) end.push(`Still waiting to be done: ${andList(jobs.slice(0, 3).map(j => `“${j.title}”`))}.`); if (partyHere()) end.push(`When we left them, the party was ${whereText(root.trek).replace(/^(In|At) /, m => m.toLowerCase())}.`); }
  end.push(r.pick(['And now, the story goes on.', 'What happens next is up to you.', 'And that is where we begin tonight.'])); out.push(end.join(' ')); return out.join('\n\n');
}
function journalDialog(n) {
  const d = $('#dlg'); n = n || (taleOf(sessionNow()).length || sessionNow() < 2 ? sessionNow() : sessionNow() - 1);
  const draw = () => {
    const l = (root.tale || []).map((q, i) => [q, i]).filter(q => q[0].s === n), text = (root.recaps || {})[n] || recapText(n); let day = null;
    d.innerHTML = `<form method="dialog" class="ledger journal"><h2>Session journal</h2><div class="row"><label>Session<select name="s">${Array.from({ length: sessionNow() }, (_, i) => sessionNow() - i).map(i => `<option value="${i}" ${i === n ? 'selected' : ''}>Session ${i}${i === sessionNow() ? ' (now)' : ''}</option>`).join('')}</select></label>${taleOf(sessionNow()).length ? '<button type="button" class="btn small" data-next>Start the next session</button>' : ''}</div>
    <div class="scrollbox" tabindex="0" role="region" aria-label="What happened">${l.length ? `<ul class="tale">${l.map(([q, i]) => { const h = q.d && q.d !== day ? `<li class="day">${esc(q.d)}</li>` : ''; day = q.d || day; return `${h}<li><span>${esc(taleText(q))}</span><button type="button" class="btn icon bare small" data-untell="${i}" aria-label="Remove this line" title="Remove this line">${svg('close', 14)}</button></li>`; }).join('')}</ul>` : '<p class="note">Nothing yet. Journeys, visits, people met, jobs, treasure and shopping are written here as you play.</p>'}</div>
    <div class="row"><input name="note" placeholder="Add a line of your own" aria-label="Add a line of your own" maxlength="300"><button type="button" class="btn small" data-note>Add</button></div>
    ${l.length ? `<label>Last time on…<textarea name="recap" rows="8">${esc(text)}</textarea></label>` : ''}<p class="note said" role="status" hidden></p>
    <div class="end">${l.length ? `${(root.recaps || {})[n] ? '<button type="button" class="btn" data-again>Write it again</button>' : ''}<button type="button" class="btn" data-copy>Copy</button>${feat('present') && feat('handouts') ? '<button type="button" class="btn" data-showtale>Show on players\' screen</button>' : ''}` : ''}<button class="btn solid">Done</button></div></form>`;
    const f = $('form', d), quick = { light: true, soft: true }, add = () => { const t = f.elements.note.value.trim(); if (!t) return f.elements.note.focus(); change(() => { root.tale = [...(root.tale || []), { s: n, d: n === sessionNow() && root.trek ? dayText(root.trek) : '', k: 'note', t }]; if (root.recaps) delete root.recaps[n]; }, quick); draw(); $('[name=note]', d).focus(); const b = $('.scrollbox', d); b.scrollTop = b.scrollHeight; };
    f.elements.s.onchange = e => { n = +e.target.value; draw(); }; f.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); add(); } };
    if (f.elements.recap) f.elements.recap.onchange = e => change(() => { const t = e.target.value.trim(); root.recaps = { ...(root.recaps || {}), [n]: t }; if (!t || t === recapText(n)) delete root.recaps[n]; }, quick);
    f.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const D = b.dataset; if ('note' in D) add(); if (D.untell != null) { change(() => { root.tale = root.tale.filter((_, i) => i !== +D.untell); }, quick); draw(); } if ('again' in D) { change(() => { delete root.recaps[n]; }, quick); draw(); }
      if ('next' in D) { change(() => { root.session = sessionNow() + 1; }, quick); draw(); const s = $('.said', d); s.hidden = false; s.textContent = `Session ${sessionNow()} has begun. This is what to read out from session ${n}.`; }
      if ('copy' in D) { const t = f.elements.recap; t.select(); const ok = () => { const s = $('.said', d); s.hidden = false; s.textContent = 'Copied.'; }; navigator.clipboard ? navigator.clipboard.writeText(t.value).then(ok, () => { document.execCommand('copy'); ok(); }) : (document.execCommand('copy'), ok()); }
      if ('showtale' in D) { const t = f.elements.recap.value.trim().split(/\n+/); handShow({ kind: 'page', title: t[0], body: t.slice(1).join('\n\n') }); d.close(); }
    };
  };
  draw(); d.showModal();
}

// ----- the way in to all of it: a row of buttons in the party's panel and beside an encounter map -----
const anyBooks = () => ['stash', 'tale', 'handouts', 'fame'].some(feat);
function booksBar() { return PLAYER || !anyBooks() ? '' : `<div class="books">${feat('stash') ? `<button class="btn small" data-book="stash">${svg('bag', 16)}Stash: ${esc(money(allGold()))}</button>` : ''}${feat('tale') ? `<button class="btn small" data-book="tale">${svg('book', 16)}Journal</button>` : ''}${feat('handouts') ? `<button class="btn small" data-book="hand">${svg('scroll', 16)}Handouts</button>` : ''}</div>`; }
function booksChanged() { for (const e of $$('[data-carried-of]')) e.textContent = carriedText(e.dataset.carriedOf); for (const e of $$('[data-purse-of]')) e.textContent = money(purseOf(e.dataset.purseOf)); for (const e of $$('.books')) e.outerHTML = booksBar(); }
function ledgerClick(b) {
  const D = b.dataset; if (D.book) { D.book === 'stash' ? stashDialog() : D.book === 'tale' ? journalDialog() : handDialog(); return true; } if (D.hand) { handDialog({ at: D.hand, kind: D.kind || 'map' }); return true; }
  if (D.fame) { const n = +D.n; change(() => fameAdd(D.fame, n, n > 0 ? 'You raised it' : 'You lowered it', true), { light: true, soft: true }); for (const e of $$('[data-famebox]')) if (e.dataset.famebox === D.fame) e.outerHTML = fameBox(D.fame, e.dataset.head); return true; }
  if (D.loot != null) { takeLoot(+D.loot); return true; } if (D.chat) { const [id, ref] = D.chat.split('|'), p = world.byId.get(id), w = p && whoIs(p, ref); if (w) talkDialog(w); return true; } return false;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-book],[data-hand],[data-fame],[data-loot],[data-chat]'); if (b && !PLAYER) ledgerClick(b); });
// for player copies: the score that sets prices and pay, and nothing else
function hideLedger(d) {
  for (const k of ['pack', 'sold', 'looted', 'fameWhy', 'deeds', 'tale', 'session', 'recaps', 'handouts', 'folk', 'checklist', 'troupe', 'placed']) delete d[k]; if (!d.fame) return; const hid = new Set((d.guilds || []).filter(g => g.secret).map(g => 'g:' + g.id)); d.fame = Object.fromEntries(Object.entries(d.fame).filter(q => !hid.has(q[0]))); if (!feat('fame')) delete d.fame;
}
ICONS.bag = 'M8 8c-5 4-6 13-2 13h12c4 0 3-9-2-13z M8 8L6 3h12l-2 5z';
ICONS.book = 'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1z M12 6v14';
ICONS.scroll = 'M6 3h12v15a3 3 0 0 1-3 3H6a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3z M12 8h3 M12 12h3';
