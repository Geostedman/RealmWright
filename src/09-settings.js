// ---------- settings: one window that turns features on and off ----------
// Turning something off only hides it. Nothing is taken out of the world, so turning it on again brings everything back.
// The choice is kept in this browser for every world, and goes along in share files and to the players' screen
// [heading, switches, the tab it is under]
const FEATURES = [
  ['On the map', [
    ['towns', 'Towns and cities', 'Their markers and names'],
    ['places', 'Dungeons and landmarks', 'Their markers and names'],
    ['labels', 'Place names', 'Seas, mountains, rivers and lands'],
    ['clocks', 'Play-length clocks', 'How long a dungeon takes to play'],
    ['lighthouses', 'Lighthouses', 'And their keepers'],
    ['roadside', 'Road encounters', 'Ambushes, tolls, caravans and bridges'],
    ['ferries', 'Boats and crossings', 'Sea lanes, and boats for hire']
  ], 'Map'],
  ['Factions and realms', [
    ['factions', 'Factions', 'Borders, war fronts and the faction editor'],
    ['realms', 'Faction names', 'Written across their land', 'factions'],
    ['tint', 'Faction colors', 'Washed over their land', 'factions'],
    ['worlds', 'Other realms and doorways', 'Off returns you to the main world']
  ], 'Map'],
  ['The party\'s journey', [
    ['party', 'Travel', 'The party\'s banner, their journeys and the days that pass'],
    ['mist', 'Unexplored map', 'Players see only where the party has been', 'party']
  ], 'Map'],
  ['In the streets', [
    ['signs', 'Names on the streets', 'Shops, big buildings and homes'],
    ['smoke', 'Chimney smoke', 'Over towns whose world has it']
  ], 'Towns'],
  ['Shops and people', [
    ['shopping', 'Shopping', 'What each shop sells, and for how much'],
    ['markets', 'Market merchants', 'The stalls in market halls and ports', 'shopping'],
    ['guilds', 'Guilds', 'The guild list, and what links their halls'],
    ['jobs', 'Job boards', 'Jobs, and their marks on the map', 'guilds'],
    ['talk', 'Talk to anyone', 'A rumor, a want and a secret for all townsfolk']
  ], 'Towns'],
  ['Fights', [
    ['initiative', 'Initiative', 'The turn order', 'maps'],
    ['versus', 'Fight opening', 'A banner with both sides when initiative starts', 'initiative'],
    ['hpbars', 'Health bars for players', 'Off hides everyone\'s HP on their screens', 'maps'],
    ['spells', 'Spell areas', 'Circles and cones that select everyone inside', 'maps'],
    ['casts', 'Spell effects', 'Fire, frost and light when a spell is cast', 'spells'],
    ['conditions', 'Conditions', 'Poisoned, prone and so on, with rounds left', 'maps'],
    ['saves', 'Death saves', 'Three successes or three failures at 0 hit points', 'heroes']
  ], 'Encounters'],
  ['The encounter map', [
    ['maps', 'Encounter maps', 'Going into dungeons and buildings'],
    ['heroes', 'Adventurers', 'The party list and their markers', 'maps'],
    ['foes', 'Enemy markers', 'Enemies you can move and damage', 'maps'],
    ['folk', 'Townsfolk markers', 'Shopkeepers, guests and regulars', 'maps'],
    ['fog', 'Fog of war', 'Off shows players the whole map', 'maps'],
    ['traps', 'Traps', 'On the map and in the notes', 'maps'],
    ['treasure', 'Treasure', 'Chests, and what they hold', 'maps'],
    ['stats', 'Stat blocks', 'For monsters and guards', 'maps'],
    ['grid', 'Grid', 'Squares, and names such as G6', 'maps']
  ], 'Encounters'],
  ['What the party keeps', [
    ['stash', 'Party stash', 'Money and goods, which shops and jobs really use'],
    ['fame', 'Reputation', 'What factions and guilds think of the party'],
    ['tale', 'Session journal', 'What happened, and a recap for next time'],
    ['handouts', 'Handouts', 'Letters, wanted posters and treasure maps']
  ], 'Story'],
  ['Ideas for the storyteller', [
    ['hooks', 'Plot hooks and rumors', 'Story ideas in the details panels']
  ], 'Story'],
  ['Drawing', [
    ['view3d', '3D view', 'Tilting and turning the map'],
    ['models', '3D buildings and trees', 'Off draws flat shapes, which is quicker'],
    ['shadows', 'Shadows', 'Under buildings and trees'],
    ['anim', 'Animation', 'Moving water, grass and flames', 'maps']
  ], 'Looks and sound'],
  ['Light and weather', [
    ['time', 'Time of day', 'Off keeps it at noon'],
    ['seasons', 'Seasons', 'Off keeps it summer'],
    ['weather', 'Weather', 'Rain, snow, wind and sand'],
    ['light', 'Lighting', 'Darkness between the torches', 'maps']
  ], 'Looks and sound'],
  ['Sound', [
    ['sound', 'Sound', 'Background sound that follows the map']
  ], 'Looks and sound'],
  ['Storyteller tools', [
    ['menu', 'Right-click menu', 'On the world map'],
    ['notes', 'Notes on the map', 'The ones only you see'],
    ['measure', 'Measuring journeys', 'Distance and travel time'],
    ['adding', 'Adding places', 'The Add place button'],
    ['paint', 'Painting terrain', 'Under Shape world'],
    ['search', 'Search', 'The Find a place box'],
    ['present', 'Players\' screen', 'The second window for players']
  ], 'Tools']
];
const FEATURE = new Map(FEATURES.flatMap(g => g[1]).map(f => [f[0], f])), LAYERS = ['towns', 'places', 'labels', 'realms', 'tint'], OFF_KEY = 'realmwright.settings';
let OFF = new Set();
// one more switch under a heading. Turning it only needs another look at the screen, nothing is opened again
const SOFT = new Set(['hpbars', 'smoke']), featureAdd = (heading, ...f) => { FEATURES.find(g => g[0] === heading)[1].push(f); FEATURE.set(f[0], f); SOFT.add(f[0]); };
// what cannot be off right now, because the world needs it
let featHeld = () => false;
// is this feature on? One that belongs to another needs that one too
const feat = id => featHeld(id) || !OFF.has(id) && (!FEATURE.get(id)[3] || feat(FEATURE.get(id)[3]));
const knownOff = l => new Set((Array.isArray(l) ? l : []).filter(id => FEATURE.has(id)));
function readOff() { try { return knownOff(JSON.parse(localStorage.getItem(OFF_KEY))); } catch { return new Set(); } }
function keepOff() { if (MODE !== 'app') return; try { OFF.size ? localStorage.setItem(OFF_KEY, JSON.stringify([...OFF])) : localStorage.removeItem(OFF_KEY); } catch { /* storage blocked: it still holds until the page closes */ } }
// kinds of place that can be switched off
const goneKind = k => k === 'lighthouse' && !feat('lighthouses') || isRoad(k) && !feat('roadside'), gone = q => goneKind(q.kind) || !!q.gate && !feat('worlds');

// the parts that hold still: anything marked data-feat is hidden while its feature is off
function wearFeatures() {
  let e = document.getElementById('feat-css'); if (!e) { e = document.createElement('style'); e.id = 'feat-css'; document.head.append(e); }
  e.textContent = [...FEATURE.keys()].filter(id => !feat(id)).map(id => `[data-feat~="${id}"]{display:none!important}`).join('');
  [SOLID_TOWN, SOLID_SITE] = feat('models') ? [150, 60] : [Infinity, Infinity];
  for (const k of LAYERS) map.show[k] = feat(k); $$('#layers [data-layer]').forEach(i => i.checked = map.show[i.dataset.layer]); const party = $('#b-party'); if (party) party.hidden = !feat('party') && !feat('heroes') && !anyBooks();
}
// switch to another set of features, and bring everything on screen into line
function setFeatures(next) {
  const was = new Set([...FEATURE.keys()].filter(feat)); OFF = next; keepOff();
  const turned = [...FEATURE.keys()].filter(id => feat(id) !== was.has(id)); if (!turned.length) return; const hit = (...l) => l.some(id => turned.includes(id));
  wearFeatures(); showSky(root.sky); map.dirty = true; if (pres && !pres.closed && pres.realmwright) { pres.realmwright.setFeatures([...OFF]); presView.last = ''; }
  if (hit('hpbars')) $$('#dun [data-d=hpbars]').forEach(i => { i.checked = feat('hpbars'); });
  if (turned.every(id => LAYERS.includes(id) || SOFT.has(id))) { if (dun && !$('#dun').hidden) dunDraw(); return; }
  if (!feat('view3d') && map.tilt) map.setTilt(0, true); if (!feat('present') && pres && !pres.closed) pres.close();
  if (!feat('measure') && map.trip) endPick(); if (!feat('factions') && facs) closeFactions(); if (!feat('paint') && terr) closeTerrain();
  if (!feat('party')) { stopTrek(); if (mistTool) setMistTool(null); } if (!feat('handouts') && handNow) handHide(); if (partyOpen() && hit('party', 'heroes', 'stash', 'fame', 'tale', 'handouts')) feat('party') || feat('heroes') || anyBooks() ? openParty() : closeInfo(); if (!feat('mist') && mistTool) setMistTool(null); if (hit('mist')) { map.invalidate(); if (map.t3d) map.t3d.mesh = null; }
  if (hit('sound')) soundSync(); if (hit('time')) showTime(root.time); if (hit('seasons')) showSeason(root.season);
  if (hit('models', 'shadows', 'factions', 'ferries', 'lighthouses', 'roadside', 'worlds')) map.invalidate(true);
  if (hit('worlds')) { if (!feat('worlds') && hereId()) goRealm(''); drawRealms(); }
  if (!$('#info').hidden) { const q = world.byId.get(map.sel); if (q ? gone(q) : !feat('guilds')) closeInfo(); else if (q) openPoi(q, true); }
  for (const k of ['grid', 'anim', 'light']) if (dun && hit(k)) dun[k] = true;
  if ($('#dun').hidden) return; if (!feat('maps')) return closeDungeon();
  const o = dun; openDungeon(o.poi, o.level, o.level); Object.assign(dun, { x: o.x, y: o.y, s: o.s, init: o.init, focus: o.focus, areas: o.areas }); initPanel(true); areaPanel(); dunDraw();
}
const setFeature = (id, on) => { const n = new Set(OFF); on ? n.delete(id) : n.add(id); setFeatures(n); };

let setTab = '';
// what belongs to another one of the same group comes right after it
const setOrder = l => { const has = id => l.some(f => f[0] === id), kids = id => l.filter(f => f[3] === id).flatMap(f => [f, ...kids(f[0])]); return l.filter(f => !f[3] || !has(f[3])).flatMap(f => [f, ...kids(f[0])]); };
function openSettings() {
  const d = $('#dlg'), tabs = [...new Set(FEATURES.map(g => g[2]))], LOOKS = 'Looks and sound'; if (!tabs.includes(setTab)) setTab = tabs[0];
  d.innerHTML = `<form method="dialog" class="settings"><h2>Settings</h2><input type="search" name="look" placeholder="Search all settings" aria-label="Search all settings" autocomplete="off"><div class="settabs" role="tablist">${tabs.map(t => `<button type="button" role="tab" class="btn" data-tab="${t}">${t}<i></i></button>`).join('')}</div>
  <div class="setlist"><label class="detail">Drawing detail<select name="speed"><option value="auto">Automatic: lighter if this computer struggles</option><option value="full">Full detail</option><option value="lite">Lighter, for older computers</option></select></label>${boostPhone() ? '' : `<p class="note boostline">Hardware acceleration is ${boostState()}.${boostState() === 'on' ? '' : ' <button type="button" class="btn small" data-boost>Show me how to turn it on</button>'}</p>`}
  <div class="setcols">${FEATURES.map(([t, l, tab]) => `<fieldset data-in="${tab}"><legend>${t}</legend>${setOrder(l).map(([id, name, what, needs]) => `<label class="check${needs && l.some(f => f[0] === needs) ? ' under' : ''}"><input type="checkbox" value="${id}"><span><b>${name}</b><small>${what}</small></span></label>`).join('')}</fieldset>`).join('')}</div><p class="note" data-none role="status"></p><p class="note" data-intro>What you turn off is only hidden. Turn it on again and everything is back. This holds for all your worlds, the players' screen and the files you share.</p></div>
  <div class="end"><button type="button" class="btn" data-all>Turn everything on</button>${MODE === 'app' ? '<button type="button" class="btn" data-keys>Keyboard shortcuts</button><button type="button" class="btn" data-guide>Show me around</button>' : ''}<button class="btn solid">Done</button></div></form>`;
  const sync = () => { $('[name=speed]', d).value = SPEED === 'auto-lite' ? 'auto' : SPEED; $$('.setlist input', d).forEach(i => { const needs = FEATURE.get(i.value)[3]; i.checked = featHeld(i.value) || !OFF.has(i.value); i.disabled = featHeld(i.value) || !!needs && !feat(needs); i.parentNode.title = featHeld(i.value) ? 'The game needs this while it runs the world' : needs && !feat(needs) ? `Needs ${FEATURE.get(needs)[1]}` : ''; }); for (const b of $$('.settabs button', d)) { const n = FEATURES.filter(g => g[2] === b.dataset.tab).flatMap(g => g[1]).filter(f => OFF.has(f[0]) && !featHeld(f[0])).length; $('i', b).textContent = n ? `${n} off` : ''; } $('[data-all]', d).disabled = !OFF.size; };
  // every word typed has to be in the name, the explanation or the heading of a setting
  const look = $('[name=look]', d), find = () => {
    const words = look.value.toLowerCase().split(/\s+/).filter(Boolean), has = t => words.every(w => t.toLowerCase().includes(w)); let n = 0;
    for (const f of $$('.setlist fieldset', d)) { let some = 0; for (const l of $$('label', f)) { l.hidden = !has(f.dataset.in + ' ' + $('legend', f).textContent + ' ' + l.textContent); if (!l.hidden) some++; } f.hidden = !some || !words.length && f.dataset.in !== setTab; n += some; }
    const s = $('.detail', d), h = $('.boostline', d); s.hidden = words.length ? !has(s.textContent) : setTab !== LOOKS; if (!s.hidden) n++; if (h) h.hidden = words.length ? !has(h.textContent) : setTab !== LOOKS; $('[data-intro]', d).hidden = !!words.length; $('[data-none]', d).textContent = n ? '' : `No setting has "${look.value.trim()}" in it.`;
    for (const b of $$('.settabs button', d)) b.setAttribute('aria-selected', String(!words.length && b.dataset.tab === setTab)); $('.setlist', d).scrollTop = 0;
  };
  $('.settabs', d).onclick = e => { const b = e.target.closest('button'); if (!b) return; setTab = b.dataset.tab; look.value = ''; find(); };
  look.oninput = find; look.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); if (e.key === 'Escape' && look.value) { e.preventDefault(); look.value = ''; find(); } };
  $('form', d).onchange = e => { if (e.target === look) return; if (e.target.name === 'speed') return setSpeed(e.target.value); setFeature(e.target.value, e.target.checked); sync(); };
  $('[data-all]', d).onclick = () => { setFeatures(new Set()); sync(); $('.end .solid', d).focus(); };
  const g = $('[data-guide]', d); if (g) g.onclick = () => { d.close(); tourStart(() => guideStart(true)); };
  const kb = $('[data-keys]', d); if (kb) kb.onclick = () => { d.close(); keysOpen(); };
  const b = $('[data-boost]', d); if (b) b.onclick = () => boostAsk(true);
  sync(); find(); d.showModal();
}
