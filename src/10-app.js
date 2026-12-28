// ---------- app: panels, editing, saving, sharing ----------
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const KEY = 'realmwright.autosave', APP_JS = $('#app-js').textContent;   // kept before the page is built, for share files
const EMBED = (() => { const e = document.getElementById('realm-data'); try { return e && e.textContent.trim() ? JSON.parse(e.textContent) : null; } catch { return null; } })();
const MODE = EMBED ? EMBED.mode : 'app';                  // app | gm (shared, editable) | player (shared, read only)
const PLAYER = MODE === 'player'; OFF = EMBED ? knownOff(EMBED.off) : readOff();   // a shared copy brings its own settings
let world, map, undoStack = [], dirtyDoc = false, building = false;

const SLIDERS = [
  ['water', 'Sea level', 'Mostly land', 'Mostly ocean'], ['age', 'World age', 'Young, jagged', 'Ancient, worn'], ['mountains', 'Mountains', 'Flat', 'Towering'], ['temperature', 'Temperature', 'Frozen', 'Scorching'],
  ['wetness', 'Wetness', 'Arid', 'Drenched'], ['rivers', 'Rivers', 'None', 'Everywhere'], ['strange', 'Strangeness', 'Ordinary', 'Deeply odd']
];
const PEOPLE = [['settlements', 'Settlements', 'Wilderness', 'Crowded', 0, 100], ['kingdoms', 'Factions', '1', '14', 1, 14], ['dangers', 'Dungeons and dangers', 'Safe', 'Perilous', 0, 100]];
const SHAPES = [['continents', 'Continents'], ['pangaea', 'One great land'], ['twin', 'Two rivals'], ['islands', 'Archipelago'], ['inland', 'Inland sea']];
const SEEDS = L('Aldermoor|Wintersun|Old Copper|Nine Keys|Saltglass|Hearthfall|Mothwing|Grey Harbour|Lanternfish|Thornapple|Quiet Giant|Emberlight|Paper Moon|Foxglove|Long Division|Seventh Bell');

// a button that opens a small list below it. It closes by itself: see the pointerdown and Escape handlers
const dropMenu = (name, icon, inner, id = '') => `<details class="drop"${id ? ` id="${id}"` : ''}><summary class="btn" aria-label="${name}">${svg(icon)}<span>${name}</span></summary><div class="drop-in">${inner}</div></details>`, dropsShut = but => { let n = 0; for (const d of $$('details.drop[open]')) if (!but || !d.contains(but)) { d.open = false; n++; } return n; };
const colorsHtml = () => `${[['Line art', k => !INKS[k].ground], ['Full color', k => INKS[k].ground]].map(([t, f]) => `<fieldset><legend>${t}</legend>${Object.keys(INKS).filter(f).map(k => { const v = INKS[k], w = v.ground ? [v.sea, v.ground[3], v.leaf[1], v.rock[1], v.mark] : [v.sea, v.paper, v.ink]; return `<label><input type="radio" name="inkstyle" value="${k}"><span>${v.name}</span><i aria-hidden="true">${w.map(c => `<b style="background:${c}"></b>`).join('')}</i></label>`; }).join('')}</fieldset>`).join('')}`;
function build() {
  document.body.className = 'ink mode-' + MODE;
  document.body.innerHTML = `
  <div id="map"></div>
  <header id="top">
    ${PLAYER ? `<h1 class="title"></h1>` : `<input id="title" class="title" aria-label="World name" spellcheck="false" maxlength="60">`}
    <div class="find" data-feat="search"><label>${svg('search', 18)}<input id="find" type="search" placeholder="Find a place" aria-label="Find a place" autocomplete="off"></label><ul id="found" hidden></ul></div>
    ${PLAYER ? '' : `<button class="btn" id="b-add" data-feat="adding">${svg('plus')}<span>Add place</span></button><button class="btn icon" id="b-undo" title="Undo last change" aria-label="Undo last change" disabled>${svg('undo')}</button><button class="btn" id="b-party" title="The party: where they are, and where they go next">${svg('banner')}<span>Party</span></button>
    <span class="gap"></span>${dropMenu('Players', 'person', `<div id="p-room"></div><button class="btn" id="b-present" data-feat="present" aria-pressed="false" title="Open a second window that shows only what players see. Put it on the other screen.">${svg('eye')}<span>Players' screen</span></button><button class="btn" id="b-share">${svg('share')}<span>Share a copy</span></button>`, 'm-players')}
    ${dropMenu('More', 'more', `<button class="btn" id="b-world" aria-expanded="false" aria-controls="forge">${svg('sliders')}<span>Shape world</span></button><hr><button class="btn" id="b-save">${svg('save')}<span>Save to a file</span></button><button class="btn" id="b-open">${svg('open')}<span>Open a file</span></button><button class="btn" id="b-png">${svg('image')}<span>Save picture</span></button><hr><button class="btn sound-btn" id="b-sound" data-feat="sound" aria-pressed="false" aria-haspopup="dialog">${svg('sound')}<span>Sound</span></button><button class="btn" id="b-plan" aria-haspopup="dialog">${svg('checks')}<span>Tonight's plan</span></button><button class="btn" id="b-set" aria-haspopup="dialog">${svg('gear')}<span>Settings</span></button><button class="btn" id="b-upd" aria-haspopup="dialog">${svg('globe')}<span>World updates</span></button>`, 'm-more')}`}
  </header>
  ${PLAYER ? '' : `<aside id="forge" class="panel left" aria-label="Shape the world" hidden></aside>`}
  <aside id="info" class="panel right" aria-label="Details" hidden></aside>
  <div id="tools"><button class="btn icon" id="z-in" aria-label="Zoom in" title="Zoom in">${svg('plus')}</button><button class="btn icon" id="z-out" aria-label="Zoom out" title="Zoom out">${svg('minus')}</button><button class="btn icon" id="z-home" aria-label="Show whole world" title="Show whole world">${svg('globe')}</button><button class="btn icon tilt-btn" id="b-tilt" data-feat="view3d" aria-label="Toggle 3D elevation tilt" aria-pressed="false" title="Toggle 3D tilt · Middle-drag or Shift-drag: up and down to tilt, sideways to turn"><span class="tilt-lbl">3D</span><span class="tilt-deg" aria-hidden="true"></span></button><button class="btn icon" id="b-north" hidden aria-label="Face north again" title="Face north again"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l4 10H8z" fill="currentColor"/><path d="M8 12l4 10 4-10"/></svg></button><button class="btn icon" id="b-layers" aria-label="Choose what to show" title="Choose what to show" aria-expanded="false">${svg('layers')}</button>${PLAYER ? `<button class="btn icon sound-btn" id="b-sound" data-feat="sound" aria-label="Sound" aria-pressed="false" aria-haspopup="dialog">${svg('sound')}</button>` : ''}<button class="btn icon" id="b-full" hidden></button>${PLAYER ? `<button class="btn icon" id="b-png" aria-label="Save this view as a picture" title="Save this view as a picture">${svg('image')}</button>` : ''}
    <div id="layers" class="pop" hidden>${[['towns', 'Towns and cities'], ['places', 'Dungeons and landmarks'], ['labels', 'Place names'], ['realms', 'Faction names'], ['tint', 'Faction colors']].map(l => `<label ${FEATURE.get(l[0])[3] ? `data-feat="${FEATURE.get(l[0])[3]}"` : ''}><input type="checkbox" data-layer="${l[0]}" checked> ${l[1]}</label>`).join('')}${PLAYER ? '' : `<div id="colors">${colorsHtml()}</div>`}</div>
    ${PLAYER ? `<button class="btn icon" id="b-colors" aria-label="Map colors" title="Map colors" aria-expanded="false" aria-controls="colors">${svg('palette')}</button><div id="colors" class="pop" hidden>${colorsHtml()}</div>` : ''}</div>
  <div id="almanac"><details class="drop"><summary class="btn" aria-label="Season, weather and time"><span class="now"></span></summary><div class="drop-in">${calHtml()}${skyHtml()}${dayHtml()}</div></details></div><div id="realms" role="group" aria-label="Realm" hidden></div>
  <div id="hint" role="status" hidden></div><div id="toast" role="status" aria-live="polite"></div>
  <div id="busy" hidden><div><svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS.globe}"/></svg><p>Raising mountains</p></div></div>
  <div id="menu" class="pop" role="menu" aria-label="Add encounter" hidden></div><dialog id="dlg"></dialog><section id="dun" hidden aria-label="Encounter map"></section><input type="file" id="file" accept=".realm,.json,.html" hidden>`;
}

// ---------- start ----------
function start() {
  build();
  readSpeed(); map = new MapView($('#map')); map.viewer = PLAYER; wearFeatures();
  map.pad = () => innerWidth < 760 ? [0, 0] : [$('#forge') && !$('#forge').hidden ? 340 : 0, !$('#info').hidden ? 380 : 0];
  // double-click: into the streets of a town, or right up to a building. Already close enough? Then just zoom in
  map.on.goto = h => {
    const q = h.poi, in_ = h.shop ? h.shop.at : h.home ? h.home.at : h.mark ? h.mark.m : null, before = map.s;
    if (in_) { if (before > 1000) return false; map.flyTo(q.x + in_[0], q.y + in_[1], 1200); return true; }
    if (before > (isTown(q.kind) ? 90 / TOWN_KINDS[q.kind].r : 900)) return false; isTown(q.kind) ? visit(q) : map.flyTo(q.x, q.y, 1100); return true;
  };
  map.on.pick = h => { if (upd) return; if (h && h.party) openParty(); else if (h && h.memo) { if (!PLAYER) editMemo(h.memo); } else if (h && h.home) openTown(h.poi, null, true, h.home.id); else if (h && h.mark) openTown(h.poi, null, true, h.mark.id); else if (h && h.shop) openTown(h.poi, h.shop.id); else if (h && h.poi) openPoi(h.poi); else if (h && h.label && !PLAYER) { if (h.label.kind === 'nation') { const k = world.doc.nations.findIndex((n, i) => factionLabel(world.doc, i) === h.label); k < 0 ? renameLabel(h.label) : openFactions(k); } else renameLabel(h.label); } else closeInfo(); };
  if (!PLAYER) map.on.menu = (...a) => upd || mapMenu(...a);
  map.on.place = (x, y) => placeAt && placeAt(x, y);
  wire();
  let doc = EMBED && EMBED.doc, fresh = false;
  if (!doc && MODE === 'app') { try { doc = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage blocked */ } }
  if (doc) setInk(doc.ink || 'white'); else fresh = true;
  busy(() => { world = fresh ? newDoc({ ...DEFAULT_PARAMS }) : openDoc(doc); root = world.doc; show(); if (fresh && MODE !== 'app') toggleForge(innerWidth > 900); map.home(); if (MODE === 'app') fresh ? welcome() : guideRead().done && guideStart(); });
}
function show(keepView) {
  showTime(root.time); showSeason(root.season); showSky(root.sky);
  useIcons(world.doc.params.theme); map.setWorld(world, keepView); syncTitle(); drawRealms(); if (!PLAYER) { drawForge(); updAsk(); } closeInfo();
}
function syncTitle() { const t = $('.title'); if (PLAYER) t.textContent = world.doc.title; else t.value = world.doc.title; document.title = world.doc.title + (PLAYER ? '' : ' · Realmwright'); }
function busy(fn, msg) {
  if (building) return; building = true; $('#busy p').textContent = msg || 'Raising mountains'; $('#busy').hidden = false;
  // two frames so the message is on screen before the heavy work begins
  const go = () => { try { fn(); } catch (e) { console.error(e); toast('Something went wrong: ' + e.message); } finally { building = false; $('#busy').hidden = true; } };
  setTimeout(go, 40);
}
function toast(t) { const e = $('#toast'); e.textContent = byHand(t); e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3600); }

// ---------- changes, undo, autosave ----------
const edited = () => { const d = world.doc; return !!(d.touched || root.pack || root.tale || root.handouts || root.session || d.fame || d.folk || root.trek || root.mist || d.guilds && d.guilds.length || root.land || d.claims || d.ties || realmsOf(root).length || (d.memos && d.memos.length) || d.pois.some(p => p.user || p.desc || p.notes || p.shopEdits || p.clocks || p.plan || p.streets || p.markNames || p.homes || p.folk || p.insides || p.extras || p.extraShops)); };
function snap() { undoStack.push({ s: JSON.stringify(root), at: hereId() }); if (undoStack.length > 25) undoStack.shift(); $('#b-undo').disabled = false; }
function change(fn, opt = {}) {
  snap();
  fn(world.doc); if (!opt.soft) world.doc.touched = true; refreshWorld(world); if (!opt.light) map.invalidate(); map.dirty = true; stash();
}
function undo() {
  if (upd) return; const u = undoStack.pop(), was = partyOpen(); if (!u) return; $('#b-undo').disabled = !undoStack.length; const next = JSON.parse(u.s), doc = docOf(next, u.at), aged = (next.era || 1) !== (root.era || 1), land = !aged && JSON.stringify(next.params) === JSON.stringify(root.params), same = land && (doc.realm || '') === hereId() && JSON.stringify(doc.params) === JSON.stringify(world.doc.params), sel = map.sel, dug = land && JSON.stringify(next.land || 0) !== JSON.stringify(root.land || 0); if (root.fights) next.fights = root.fights; root = next;
  if (dug) { world.T = finishTerrain(world.T.base, next.land); world.landStamp = world.homeStamp = null; }
  if (same) { world.doc = doc; if (!$('#forge').hidden) drawForge(); drawRealms(); world.cities.clear(); world.roadEdges = null; refreshWorld(world); guildsChanged(); map.invalidate(); syncTitle(); setInk(doc.ink || 'white'); const p = world.byId.get(sel); p ? openPoi(p, true) : closeInfo(); if (!$('#dun').hidden) { const q = dun.poi.inside ? world.byId.get(dun.poi.of.id) && siteOf(world, world.byId.get(dun.poi.of.id), dun.poi.ref) : world.byId.get(dun.poi.id); q ? openDungeon(q, dun.level) : closeDungeon(); } if (!p && was) openParty(); booksChanged(); stash(); toast('Undone'); }
  else busy(() => { world = land ? finishWorld({ doc, T: world.T }) : openDoc(doc, next.land); setInk(doc.ink || 'white'); show(true); stash(); toast('Undone'); });
}
function stash() { dirtyDoc = true; clearTimeout(presSend.t); presSend.t = setTimeout(presSend, 1200); clearTimeout(stash.t); stash.t = setTimeout(() => { if (MODE !== 'app') return; try { localStorage.setItem(KEY, JSON.stringify(root)); } catch { /* storage full or blocked: Save still works */ } }, 500); }
let inkKey = 'white';
function setInk(k) {
  inkKey = INKS[k] ? k : 'white'; INK = seasonInk(INKS[inkKey]); const b = document.body.style; b.setProperty('--ink', INK.ink); ['--paper', '--shade', '--mute'].forEach((v, i) => b.setProperty(v, INK.ui[i])); b.colorScheme = INK.dark ? 'dark' : 'light'; $$('[name=inkstyle]').forEach(r => r.checked = r.value === k); if (map) map.invalidate(true); }

// ---------- world shaping panel ----------
function drawForge() {
  if (facs) return drawFactions(); if (terr && !world.doc.realm) return drawTerrain(); if (world.doc.realm) return drawRealmPanel();
  const p = world.doc.params, sl = (id, label, a, b, lo = 0, hi = 100) => `<div class="sl"><label for="s-${id}">${label}</label><input type="range" id="s-${id}" data-p="${id}" min="${lo}" max="${hi}" value="${p[id]}" aria-describedby="e-${id}"><div class="ends" id="e-${id}"><span>${a}</span><span>${b}</span></div></div>`;
  $('#forge').innerHTML = `<div class="head"><h2>Shape world</h2><button class="btn icon bare" data-x aria-label="Close panel">${svg('close')}</button></div><div class="scroll">
  <h3>Mood</h3><div class="moods" role="radiogroup" aria-label="Mood">${Object.values(THEMES).filter(t => !t.mirror).map(t => `<button role="radio" aria-checked="${t.id === p.theme}" data-theme="${t.id}"><canvas width="112" height="64" data-art="${t.id}"></canvas><b>${t.name}</b></button>`).join('')}</div><p class="note" id="mood-tag">${esc(THEMES[p.theme].tag)}.</p><button class="btn small" id="b-suit" hidden>Match the land to this mood</button>
  <h3>Land</h3><div class="sl"><label for="s-shape">Shape of the land</label><select id="s-shape">${SHAPES.map(s => `<option value="${s[0]}" ${s[0] === p.landmass ? 'selected' : ''}>${s[1]}</option>`).join('')}</select></div>${SLIDERS.map(s => sl(...s)).join('')}${terrainHtml()}<p class="note" data-feat="paint">Draw land, water, rivers, mountains and forests on the map by hand.</p>
  <h3>People and peril</h3>${PEOPLE.map(s => sl(...s)).join('')}
  <h3>Town names</h3><label for="s-names" class="note">One per line, biggest places first. Any left over are made up for you.</label><textarea id="s-names" rows="5" placeholder="Greywater&#10;Saint Orla&#10;Low Harrow">${esc((p.names || []).join('\n'))}</textarea>
  <h3>Seed</h3><div class="row"><input id="s-seed" value="${esc(p.seed)}" aria-label="World seed" maxlength="60" spellcheck="false"><button class="btn icon" id="b-dice" title="Roll a new seed" aria-label="Roll a new seed">${svg('dice')}</button></div><p class="note">The same seed and sliders always make the same world.</p>${factionsHtml()}${guildsHtml()}${realmListHtml()}</div>
  <div class="foot"><p class="note warn" id="stale" hidden>You have edited this world. Rebuilding keeps the places you added and redoes everything else, including borders you drew. Painted terrain stays unless you change the seed or the shape of the land. Undo brings it back.</p><button class="btn solid wide" id="b-build">New random world</button></div>`;
  $$('[data-art]').forEach(moodArt);
  forgeState();
}
function moodArt(c) {
  const g = c.getContext('2d'), id = c.dataset.art, old = INK; INK = { ...INKS.white }; const set = { dark: ['peak', 'dead', 'skull', 'dead'], high: ['leafy', 'shroom', 'peak', 'leafy'], steam: ['stack', 'hill', 'stack', 'rock'], magi: ['shard', 'peak', 'shard', 'rock'], pirate: ['palm', 'wave', 'ship', 'wave'], norse: ['conifer', 'peak', 'ice', 'conifer'], desert: ['dune', 'palm', 'cactus', 'dune'] }[id];
  set.forEach((k, i) => { const sz = { peak: 50, ship: 46, hill: 40, wave: 22 }[k] || 36; g.save(); g.translate(18 + i * 26, 56 - (i % 2) * 4); GLYPHS[k](pen(g, sz, 1.7), makeRng(i * 7 + id.length), false); g.restore(); }); INK = old;
}
let pend = null;
// each mood has land settings that suit it. They are applied along with the mood as long as nobody has moved the sliders
const LAND = ['landmass', ...SLIDERS.map(s => s[0])], moodLand = theme => Object.fromEntries(LAND.map(k => [k, { ...DEFAULT_PARAMS, ...THEMES[theme].land }[k]])), sameLand = (p, q) => LAND.every(k => p[k] === q[k]);
function setMood(theme) {
  const now = { ...world.doc.params, ...pend }, free = sameLand(now, DEFAULT_PARAMS) || sameLand(now, moodLand(now.theme));
  if (free && !edited()) pend = { ...now, ...moodLand(theme) }; setParam('theme', theme); $('#mood-tag').textContent = THEMES[theme].tag + '.'; syncLand();
}
function suitLand() { const now = { ...world.doc.params, ...pend }; pend = { ...now, ...moodLand(now.theme) }; setParam('theme', now.theme); syncLand(); }
function syncLand() { for (const s of SLIDERS) $('#s-' + s[0]).value = pend[s[0]]; $('#s-shape').value = pend.landmass; }
function forgeState() { const st = !!pend, ed = edited(), now = { ...world.doc.params, ...pend }; $('#b-suit').hidden = !THEMES[now.theme].land || sameLand(now, moodLand(now.theme)); $('#stale').hidden = !(st && ed); $('#b-build').innerHTML = st ? 'Rebuild world' : `${svg('dice')} New random world`; }
function setParam(k, v) {
  pend = { ...(pend || world.doc.params), [k]: v }; forgeState();
  clearTimeout(setParam.t); if (!edited()) setParam.t = setTimeout(rebuild, k === 'names' || k === 'seed' ? 700 : 260);
}
function rebuild() {
  if (!pend) return; if (building) { setParam.t = setTimeout(rebuild, 200); return; } const params = pend, geo = k => ['seed', 'landmass', ...SLIDERS.map(s => s[0])].includes(k), moved = Object.keys(params).some(k => geo(k) && params[k] !== world.doc.params[k]);
  const focus = document.activeElement && document.activeElement.id, top = $('#forge .scroll').scrollTop;
  busy(() => {
    pend = null; const prev = world.doc, keep = prev.pois.filter(p => p.user).map(p => ({ ...p })), was = keep.map(p => p.id); snap();
    const sameSpot = params.seed === prev.params.seed && params.landmass === prev.params.landmass; world = newDoc(params, keep, sameSpot ? prev.land : undefined); root = world.doc; world.doc.ink = prev.ink; world.doc.party = prev.party; if (prev.heroes) world.doc.heroes = prev.heroes; if (prev.pack) world.doc.pack = prev.pack; if (prev.memos) { world.doc.memos = prev.memos; world.doc.nextId = Math.max(world.doc.nextId, prev.nextId); } if (prev.guilds) { world.doc.guilds = prev.guilds; world.doc.nextId = Math.max(world.doc.nextId, prev.nextId); } if (prev.titled) { world.doc.title = prev.title; world.doc.titled = true; }
    // the party stays where it was if the land did; on new land they start over
    if (prev.mist) root.mist = true; if (!moved) { if (prev.trek) { root.trek = { ...prev.trek, way: null, been: {} }; if (prev.season) root.season = prev.season; if (prev.sky) root.sky = prev.sky; if (prev.skyIs) root.skyIs = prev.skyIs; if (prev.time != null) root.time = prev.time; } if (prev.seen) root.seen = prev.seen; } carryRealms(prev, root, new Map(was.map((id, i) => [id, keep[i].id]))); if (moved) for (const d of realmsOf(root)) { delete d.seen; delete d.rumors; }
    show(!moved); if (moved) map.home(); stash(); $('#forge .scroll').scrollTop = top; const f = focus && document.getElementById(focus); if (f && $('#forge').contains(f)) f.focus();
  }, moved ? 'Raising mountains' : 'Founding towns');
}
function toggleForge(on) { const f = $('#forge'); if (!f) return; if (facs && (on === false || on === undefined && !f.hidden)) closeFactions(); if (terr && (on === false || on === undefined && !f.hidden)) closeTerrain(); f.hidden = on === undefined ? !f.hidden : !on; $('#b-world').setAttribute('aria-expanded', !f.hidden); document.body.classList.toggle('forge-open', !f.hidden); if (map.autoHome) map.home(); map.dirty = true; }

// ---------- details panel ----------
function panel(html) { if (innerWidth < 760) toggleForge(false); const e = $('#info'); e.innerHTML = html; e.hidden = false; document.body.classList.add('info-open'); const s = $('.scroll', e); if (s) s.scrollTop = 0; map.dirty = true; return e; }
function closeInfo() { if (mistTool) setMistTool(null); $('#info').hidden = true; document.body.classList.remove('info-open'); map.sel = null; map.selShop = null; map.dirty = true; }
function select(poi) { if (mistTool) setMistTool(null); map.sel = poi.id; map.selShop = null; map.dirty = true; }
const openPoi = (poi, still) => isTown(poi.kind) ? openTown(poi, null, still) : openPlace(poi);
const headHtml = (poi, sub) => `<div class="head"><span class="badge">${svg(isTown(poi.kind) ? poi.kind : (PLACE_KINDS[poi.kind] || { icon: poi.kind === 'lighthouse' ? 'lighthouse' : 'custom' }).icon, 26)}</span><div><h2>${esc(poi.name)}</h2><p>${sub}</p></div><button class="btn icon bare" data-x aria-label="Close details">${svg('close')}</button></div>`;
const tags = poi => (poi.secret ? `<span class="tag">${svg('hide', 14)} Hidden from players</span>` : '') + (poi.ruined ? '<span class="tag">In ruins</span>' : '');
const editBar = poi => PLAYER ? '' : `<div class="acts"><button class="btn" data-do="edit">${svg('edit', 18)}Edit</button><button class="btn" data-do="move">${svg('move', 18)}Move</button><button class="btn" data-do="secret">${svg(poi.secret ? 'eye' : 'hide', 18)}${poi.secret ? 'Reveal' : 'Hide'}</button><button class="btn" data-do="del">${svg('trash', 18)}Delete</button></div>`;
const notesHtml = poi => PLAYER || !poi.notes ? '' : `<h3>Storyteller notes</h3><p class="notes">${esc(poi.notes)}</p>`;

function openTown(poi, shopId, still, markId) {
  const f = townFacts(world, poi), nat = nationAt(world, poi.x, poi.y), city = getCity(world, poi), shops = city.shops, marks = city.marks, homes = city.homes; select(poi);
  const e = panel(`${headHtml(poi, `${esc(townKind(poi))}${nat && feat('factions') ? ' in ' + esc(nat.name) : ''}`)}<div class="scroll">${tags(poi)}${frontHtml(poi)}<p>${esc(poi.desc || f.desc)}</p>
  <dl><div><dt>People</dt><dd>${poi.ruined ? 'Few, if any' : f.pop.toLocaleString('en')}</dd></div><div><dt>Ruled by</dt><dd>${esc(cap1(f.ruler))}</dd></div><div><dt>Speaks for the town</dt><dd>${esc(f.speaker)}, ${esc(f.speakerFolk)} ${chatBtn(poi, 'speaker')}</dd></div></dl>
  <div class="acts"><button class="btn solid" data-do="visit">${svg('search', 18)}Zoom to streets</button>${PLAYER ? '' : `<button class="btn" data-do="convert">${svg('person', 18)}${feat('factions') ? 'People and faction' : 'Its people'}</button>`}</div>${trekActs(poi)}${folkBox(poi)}${fameHere(poi)}${seaHtml(poi)}${jobsBox('here|' + poi.id)}${crossHtml(poi)}${notesHtml(poi)}${ownHtml(poi)}
  ${PLAYER || !feat('hooks') ? '' : `<h3>What is going on</h3><ul class="hooks">${f.hooks.map(h => `<li>${esc(h)}</li>`).join('')}</ul>`}
  ${marks.length ? `<h3>Big buildings</h3><div class="shops">${marks.map(k => `<details data-mark="${k.id}" ${k.id === markId ? 'open' : ''}><summary><b>${esc(k.name)}</b><span>${esc(k.label)}</span></summary><p>${esc(k.what)}.</p>${poi.ruined ? '' : `<p>${esc(k.role)}: <b>${esc(k.keeper.split(', ')[0])}</b>, ${esc(k.keeper.split(', ')[1])}.</p>`}${guildLinks(k.guild, poi)}${k.kind === 'market' && !poi.ruined ? stallList(poi, marketShop(k)) + shopInvite(marketShop(k)) : ''}<div class="acts">${enterBtn(k.id)}${k.kind === 'market' && !poi.ruined ? talkBtn(marketShop(k)) : ''}${chatBtn(poi, k.id)}<button class="btn small" data-mgo="${k.id}">Show on map</button>${PLAYER ? '' : `<button class="btn small" data-mname="${k.id}">Rename</button>`}</div></details>`).join('')}</div>` : ''}
  ${homesHtml(homes, markId, poi)}
  ${poi.ruined ? '' : `<div class="h3row"><h3>Shops and services</h3>${PLAYER ? '' : `<button class="btn small" data-do="addshop">${svg('plus', 16)}Add shop</button><button class="btn small" data-do="addhall" data-feat="guilds">${svg('plus', 16)}Guild hall</button>`}</div><div class="shops">${shops.map(s => `<details data-shop="${s.id}" ${s.id === shopId ? 'open' : ''}><summary><b>${esc(s.name)}</b><span>${esc(s.type)}</span></summary><p>${esc(s.purpose)}.</p><p>Run by <b>${esc(s.owner)}</b>${s.folk ? `, ${esc(s.folk)}` : ''}${s.trait ? `, who ${esc(s.trait)}` : ''}.</p>${harborHtml(s, poi)}${isMarket(s) ? stallList(poi, s) : ''}${shopInvite(s)}${PLAYER || !s.secret ? '' : `<p class="secret"><b>Secret:</b> ${esc(s.secret)}</p>`}${guildLinks(s.guild, poi)}<div class="acts">${enterBtn(s.id)}${talkBtn(s)}${chatBtn(poi, s.id)}<button class="btn small" data-go="${s.id}">Show on map</button>${PLAYER ? '' : `<button class="btn small" data-edit="${s.id}">Edit</button>`}</div></details>`).join('')}</div>`}
  ${editBar(poi)}</div>`);
  if (markId) { map.selShop = poi.id + markId; const d = $(`[data-mark="${markId}"]`, e); if (d) d.scrollIntoView({ block: 'center' }); }
  if (shopId) { map.selShop = poi.id + shopId; const d = $(`[data-shop="${shopId}"]`, e); if (d) d.scrollIntoView({ block: 'center' }); }
  e.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return; if (common(b, poi)) return;
    if (b.dataset.talk) { const s = findShop(poi, b.dataset.talk); if (s) openShop(poi, s); return; }
    if (b.dataset.in) return enterSite(poi, b.dataset.in); if (b.dataset.do === 'own') return ownEdit(poi); if (b.dataset.do === 'landmark') { const M = city.landmark; return void (M && map.flyTo(poi.x + M.x, poi.y + M.y, 1100)); } if (b.dataset.do === 'visit') visit(poi); if (b.dataset.do === 'convert') convertTown(poi); if (b.dataset.do === 'addshop') editShop(poi, null); if (b.dataset.do === 'addhall') addHall(poi); if (b.dataset.edit) editShop(poi, shops.find(s => s.id === b.dataset.edit));
    if (b.dataset.mgo) { const k = marks.find(q => q.id === b.dataset.mgo); map.selShop = poi.id + k.id; map.flyTo(poi.x + k.m[0], poi.y + k.m[1], 1100); }
    if (b.dataset.mname) renameMark(poi, marks.find(q => q.id === b.dataset.mname)); if (homeClicks(b, poi, homes)) return;
    if (b.dataset.go) { const s = shops.find(q => q.id === b.dataset.go); map.selShop = poi.id + s.id; map.flyTo(poi.x + s.at[0], poi.y + s.at[1], 1500); }
  };
}
const visit = poi => map.flyTo(poi.x, poi.y, Math.min(map.w - map.inset[0] - map.inset[1], map.h - 90) / (TOWN_KINDS[poi.kind].r * 2.75));
const clocksHtml = poi => { const n = feat('clocks') && placeClocks(world.doc, poi); return n ? `<p class="clocks" title="${LENGTHS[n]}"><span role="img" aria-label="Length ${n} of 5">${svg('clock', 17).repeat(n)}</span>${LENGTHS[n]}</p>` : ''; };
function openPlace(poi) {
  const f = placeFacts(world, poi), inside = !!PLACE_KINDS[poi.kind] && canEnter(), hooks = !PLAYER && feat('hooks'); select(poi);
  const e = panel(`${headHtml(poi, kindLabel(world.doc.params.theme, poi.kind) + (f.near ? `, ${Math.max(1, Math.round(dist(poi.x, poi.y, f.near.x, f.near.y)))} miles from ${esc(f.near.name)}` : ''))}<div class="scroll">${tags(poi)}${frontHtml(poi)}${clocksHtml(poi)}<p>${esc(poi.desc || f.desc)}</p>
  ${poi.kind === 'lighthouse' && !poi.ruined ? keeperHtml(poi) : ''}<div class="acts"><button class="btn small" data-do="look">${svg('search', 16)}Zoom to it</button>${PLAYER || !feat('handouts') ? '' : `<button class="btn small" data-hand="${poi.id}">${svg('scroll', 16)}Treasure map to here</button>`}</div>${trekActs(poi)}
  ${inside ? `<button class="preview" data-do="enter"><canvas></canvas><span>${svg('search', 18)}Open encounter map</span></button>` : ''}${jobsBox('here|' + poi.id)}${crossHtml(poi)}${notesHtml(poi)}${f.twist && hooks ? `<h3>What is really going on</h3><p>${esc(f.twist)}</p><h3>Ways it could go</h3><ul class="hooks">${f.ways.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}${f.hooks.length && hooks ? `<h3>Rumour</h3><ul class="hooks"><li>${esc(f.hooks[0])}</li></ul>` : ''}${editBar(poi)}</div>`);
  if (inside) { const d = drawDungeon(genDungeon(world.doc, poi, 0), { gm: false, keys: false, ground: groundOf(poi) }).c, c = $('.preview canvas', e); c.width = 680; c.height = Math.round(680 * d.height / d.width); c.getContext('2d').drawImage(d, 0, 0, c.width, c.height); }
  e.onclick = ev => { const b = ev.target.closest('button'); if (!b || common(b, poi)) return; if (b.dataset.do === 'enter') openDungeon(poi); if (b.dataset.do === 'look') map.flyTo(poi.x, poi.y, 1100);
    if (b.dataset.ask) askKeeper(poi, b.dataset.ask, $('.keeper', e)); if (b.dataset.job) { const q = world.byId.get(b.dataset.job); if (q) { map.flyTo(q.x, q.y, 1100); openPoi(q); } } };
}
function common(b, poi) {
  if (b.hasAttribute('data-x')) { closeInfo(); return true; } if (guildClick(b) || harborClick(b)) return true; if (b.dataset.cross != null) { goRealm(b.dataset.cross, b.dataset.at); return true; } const k = b.dataset.do;
  if (trekClick(k, poi)) return true;
  if (k === 'edit') { editPlace(poi); return true; }
  if (k === 'secret') { toggleSecret(poi); return true; }
  if (k === 'del') { dropPoi(poi); closeInfo(); toast(`${poi.name} removed. Undo brings it back.`); return true; }
  if (k === 'move') { pickSpot(`Click where ${poi.name} should go`, (x, y) => { if (!okSpot(x, y)) return false; change(() => { poi.x = x; poi.y = y; poi.port = isTown(poi.kind) && nearWater(world.T, x, y, TOWN_KINDS[poi.kind].r * .9); }); openPoi(poi, true); }); return true; }
  return false;
}

// ---------- adding and editing places ----------
let placeAt = null;
function pickSpot(msg, fn) { stopTrek(); endPick(); map.mode = 'place'; map.c.style.cursor = 'crosshair'; const h = $('#hint'); h.innerHTML = `${esc(msg)} <button class="btn small">Cancel</button>`; h.hidden = false; $('button', h).onclick = endPick; placeAt = (x, y) => { if (fn(x, y) !== false) endPick(); }; }
function endPick() { map.mode = null; map.trip = null; map.dirty = true; placeAt = null; $('#hint').hidden = true; map.c.style.cursor = ''; }
function okSpot(x, y) { if (x < 0 || y < 0 || x > WW || y > WH) { toast('That is off the edge of the world'); return false; } return true; }
const kindOptions = sel => { const th = world.doc.params.theme; return `<optgroup label="Settlements">${Object.keys(TOWN_KINDS).map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${TOWN_KINDS[k].label}</option>`).join('')}</optgroup><optgroup label="With an encounter map">${Object.keys(PLACE_KINDS).filter(k => !isRoad(k) && (k === sel || !goneKind(k))).map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${kindLabel(th, k)}</option>`).join('')}</optgroup>${feat('roadside') || isRoad(sel) ? `<optgroup label="On the road">${Object.keys(ROAD).map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${kindLabel(th, k)}</option>`).join('')}</optgroup>` : ''}<optgroup label="Marker only"><option value="custom" ${sel === 'custom' ? 'selected' : ''}>Landmark</option>${feat('lighthouses') || sel === 'lighthouse' ? `<option value="lighthouse" ${sel === 'lighthouse' ? 'selected' : ''}>Lighthouse</option>` : ''}</optgroup>`; };
function dialog(html, onOk) {
  const d = $('#dlg'); d.innerHTML = `<form method="dialog">${html}</form>`; d.showModal(); const f = $('form', d);
  f.onsubmit = e => { e.preventDefault(); if (onOk(Object.fromEntries(new FormData(f)), e.submitter && e.submitter.value) !== false) d.close(); }; $$('[data-cancel]', d).forEach(b => b.onclick = () => d.close()); return d;
}
const dlgEnd = ok => `<div class="end"><button type="button" class="btn" data-cancel>Cancel</button><button class="btn solid" value="ok">${ok}</button></div>`;
const suggest = k => { const r = makeRng((Math.random() * 1e9) | 0), th = world.doc.params.theme, used = new Set(world.doc.pois.map(p => p.name)); return isTown(k) ? townName(th, r, used) : k === 'custom' ? geoName(th, 'land', r, used).replace(/ Lands$/, ' ' + r.pick(L('Rock|Stone|Oak|Falls|Monument|Crossing'))) : placeName(th, k, r, used); };
function placeForm(p, isNew) {
  const wet = isNew && shoreAt(world.T, p.x, p.y, .05) < 0;
  return `<h2>${isNew ? 'Add a place' : 'Edit place'}</h2><label>What is it?<select name="kind">${kindOptions(p.kind)}</select></label><label>Name<span class="row"><input name="name" value="${esc(p.name)}" required maxlength="80"><button type="button" class="btn icon" data-roll aria-label="Suggest another name" title="Suggest another name">${svg('dice')}</button></span></label>
  <label>Description<textarea name="desc" rows="3" placeholder="Leave empty to have one written for you">${esc(p.desc)}</textarea></label><label>Storyteller notes<textarea name="notes" rows="3" placeholder="Never included in player copies">${esc(p.notes)}</textarea></label>
  <label class="town">Street plan<select name="streets"><option value="">Surprise me</option>${Object.entries(STREETS).map(([k, v]) => `<option value="${k}" ${p.streets === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
  <label class="place">How long to play<select name="clocks"><option value="0">Work it out from the encounter map</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${p.clocks === n ? 'selected' : ''}>${n} of 5: ${LENGTHS[n]}</option>`).join('')}</select></label>
  <label class="check"><input type="checkbox" name="secret" ${p.secret ? 'checked' : ''}> Hide from players for now</label><label class="check town"><input type="checkbox" name="ruined" ${p.ruined ? 'checked' : ''}> In ruins</label>${isNew && !wet ? `<label class="check town"><input type="checkbox" name="road" checked> Build a road to the nearest town</label>` : ''}${wet ? '<p class="note">This spot is at sea.</p>' : ''}`;
}
function wireForm(d) { const k = $('[name=kind]', d), n = $('[name=name]', d), sync = () => { $$('.town', d).forEach(e => e.hidden = !isTown(k.value)); $('.place', d).hidden = !PLACE_KINDS[k.value]; }; let auto = n.value; sync(); k.onchange = () => { sync(); if (n.value === auto) n.value = auto = suggest(k.value); }; $('[data-roll]', d).onclick = () => n.value = auto = suggest(k.value); }
function createShop(poi, type, spot) {
  const s = { ...randomShop(world.doc, type || null, makeRng((Math.random() * 1e9) | 0), poi), id: 'x' + world.doc.nextId++, spot: [spot[0], spot[1]] };
  change(() => (poi.extraShops = poi.extraShops || []).push(s)); openTown(poi, s.id, true); toast(`${s.name} is open for business`);
}
function addEncounter(kind, x, y, exact) {
  // a click close to a road means on the road
  let bd = exact ? 0 : 26 / map.s, at = null; for (const R of world.roads) if (R.k !== 'sea') for (let k = 1; k < R.x.length; k++) { const ax = R.x[k - 1], ay = R.y[k - 1], dx = R.x[k] - ax, dy = R.y[k] - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = dist(x, y, ax + dx * t, ay + dy * t); if (d < bd) { bd = d; at = [ax + dx * t, ay + dy * t]; } }
  if (at) [x, y] = at; if (shoreAt(world.T, x, y, .05) < 0) return toast('That spot is in the water');
  const near = nearestTown(world.doc, x, y), used = new Set(world.doc.pois.map(p => p.name)); let name = `${kindLabel(world.doc.params.theme, kind)}${near ? ' near ' + near.name : ''}`; for (let k = 0; used.has(name) && k < 12; k++) name = suggest(kind);
  // hidden from players to begin with, or the surprise is spoiled
  const q = { id: 'p' + world.doc.nextId++, kind, x, y, name, desc: '', notes: '', secret: true, clocks: 0, seed: (Math.random() * 2e9) | 0, plan: { floors: 1, size: 'small', busy: 1, want: { floors: 0, clocks: 0, size: 'small' } }, user: true };
  change(d => d.pois.push(q)); openPoi(q, true); toast(`${name} added, hidden from players for now`); return q;
}
function addPlace() { closeInfo(); pickSpot('Click the map where the new place should go', placeAtSpot); }
function placeAtSpot(x, y) {
    if (!okSpot(x, y)) return false; const p = { x, y, kind: 'village', name: suggest('village'), desc: '', notes: '' };
    wireForm(dialog(placeForm(p, true) + dlgEnd('Add to map'), v => {
      const q = { id: 'p' + world.doc.nextId++, kind: v.kind, x, y, name: v.name.trim() || 'Unnamed', desc: v.desc.trim(), notes: v.notes.trim(), secret: !!v.secret, clocks: +v.clocks || 0, seed: (Math.random() * 2e9) | 0, user: true }; if (isTown(v.kind)) { q.streets = v.streets || ''; q.ruined = !!v.ruined; q.port = nearWater(world.T, x, y, TOWN_KINDS[v.kind].r * .9); }
      let road = null; const near = isTown(v.kind) && v.road && nearestTown(world.doc, x, y);
      change(d => { d.pois.push(q); if (near) { world.roadEdges = null; road = layRoad(world, q, near, TOWN_KINDS[v.kind].rank < 2 ? 'road' : 'trail'); } }); openPoi(q); toast(near && !road ? `${q.name} added. No land route to ${near.name} for a road.` : `${q.name} is on the map`);
    }));
}
function editPlace(p) {
  wireForm(dialog(placeForm(p) + dlgEnd('Save changes'), v => { change(() => { Object.assign(p, { kind: v.kind, name: v.name.trim() || p.name, desc: v.desc.trim(), notes: v.notes.trim(), secret: !!v.secret, clocks: +v.clocks || 0, streets: v.streets || '', ruined: isTown(v.kind) && !!v.ruined }); }); openPoi(p, true); }));
}
function editShop(poi, s) {
  const isNew = !s, r = makeRng((Math.random() * 1e9) | 0), types = THEMES[world.doc.params.theme].allShops; s = s || randomShop(world.doc, null, r, poi);
  const d = dialog(`<h2>${isNew ? 'Add a shop' : 'Edit shop'}</h2>${isNew ? `<label>Kind of shop<span class="row"><select name="type">${types.map(t => `<option ${t.type === s.type ? 'selected' : ''}>${t.type}</option>`).join('')}</select><button type="button" class="btn icon" data-roll aria-label="Roll another" title="Roll another">${svg('dice')}</button></span></label>` : `<label>Kind of shop<input name="type" value="${esc(s.type)}" required></label>`}
  <label>Name<input name="name" value="${esc(s.name)}" required maxlength="80"></label><label>What it does<input name="purpose" value="${esc(s.purpose)}"></label><label>Owner<input name="owner" value="${esc(s.owner)}" required></label><label>Secret<textarea name="secret" rows="2">${esc(s.secret)}</textarea></label>
  <div class="end">${isNew ? '' : '<button class="btn" value="del">Close this shop</button>'}<span class="gap"></span><button type="button" class="btn" data-cancel>Cancel</button><button class="btn solid" value="ok">${isNew ? 'Add shop' : 'Save changes'}</button></div>`, (v, act) => {
    const val = { type: v.type.trim(), name: v.name.trim(), purpose: v.purpose.trim().replace(/\.$/, ''), owner: v.owner.trim(), secret: v.secret.trim() }; let id = s.id;
    change(() => { if (isNew) { id = 'x' + world.doc.nextId++; (poi.extraShops = poi.extraShops || []).push({ ...s, ...val, id }); } else { poi.shopEdits = { ...(poi.shopEdits || {}), [s.id]: act === 'del' ? { gone: true } : { ...((poi.shopEdits || {})[s.id] || {}), ...val } }; } }); openTown(poi, act === 'del' ? null : id, true);
  });
  if (isNew) { const fill = t => { s = randomShop(world.doc, t, r, poi); for (const k of ['name', 'purpose', 'owner', 'secret']) $(`[name=${k}]`, d).value = s[k]; $('[name=type]', d).value = s.type; }; $('[name=type]', d).onchange = e => fill(e.target.value); $('[data-roll]', d).onclick = () => fill($('[name=type]', d).value); }
}
function renameLabel(l) {
  dialog(`<h2>Rename</h2><label>Name on the map<input name="name" value="${esc(l.name)}" required maxlength="80"></label><div class="end"><button class="btn" value="del">Remove name</button><span class="gap"></span><button type="button" class="btn" data-cancel>Cancel</button><button class="btn solid" value="ok">Save</button></div>`, (v, act) => change(d => { if (act === 'del') d.labels = d.labels.filter(q => q.id !== l.id); else { if (l.kind === 'nation') { const n = d.nations.find(q => q.name === l.name); if (n) n.name = v.name.trim(); } l.name = v.name.trim() || l.name; } }, { light: true }));
}

// ---------- encounter maps ----------
let dun = null;
const statHtml = (b, c, id) => !feat('stats') ? id ? `<p><button class="btn small" data-rm="${id}">Remove ${esc(b.name)}</button></p>` : '' : `<details class="stat"><summary><b>${esc(cap1(b.name))}${c > 1 ? ` <i>×${c}</i>` : ''}</b><span>AC ${b.ac}, HP ${b.hp}</span></summary>
  <p class="kind">${esc(b.kind)}, challenge ${b.cr} (${b.xp.toLocaleString('en')} XP${c > 1 ? ' each' : ''})</p>
  <p><b>Armor class</b> ${b.ac}</p><p><b>Hit points</b> ${b.hp} (${b.dice})</p><p><b>Speed</b> ${b.speed}</p><p><b>Initiative</b> ${b.init}, <b>passive Perception</b> ${b.see}</p>
  <div class="abil">${b.scores.map(q => `<div><b>${q[0]}</b>${q[1]}<span>${q[2]}</span></div>`).join('')}</div>
  ${b.times > 1 ? `<p><b>Attacks ${b.times === 2 ? 'twice' : 'three times'}</b> each turn, in any mix.</p>` : ''}${b.attacks.map(a => `<p><b>${esc(a.name)}</b> (${a.how}): ${a.hit} to hit, ${a.dmg} ${a.type} damage.</p>`).join('')}
  <p><b>${esc(b.special.name)}:</b> ${esc(b.special.text)}</p>${id ? `<p><button class="btn small" data-rm="${id}">Remove</button></p>` : ''}</details>`;
// one slow, smooth cycle every few seconds, drawn about 30 times a second
const DUN_CYCLE = 4200;
let dunAnimTimer = null;
function stopDunAnim() { if (dunAnimTimer) { cancelAnimationFrame(dunAnimTimer); dunAnimTimer = null; } }
function startDunAnim() {
  stopDunAnim();
  if (!dun || !dun.anim || $('#dun').hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let last = 0;
  const tick = now => {
    if (!dun || !dun.anim || $('#dun').hidden) return stopDunAnim();
    dunAnimTimer = requestAnimationFrame(tick);
    if (now - last < (LITE ? 62 : 33)) return; last = now;
    dun.frame = now % DUN_CYCLE / DUN_CYCLE * ANIM_FRAMES;
    dunDraw();
  };
  dunAnimTimer = requestAnimationFrame(tick);
}
// what the sky can do here: blizzards only where it is cold enough to snow hard, sandstorms only in dry, sandy country
function weatherFor(poi) {
  const T = world.T, i = cellAt(poi.x, poi.y), b = T.biome[i], t = (T.temp ? T.temp[i] : .5) + (SEASON === 'winter' ? -.12 : 0), desert = world.doc.params.theme === 'desert';
  const snowy = snowAt(T, i) > .5, cold = snowy || b === B.SNOW || b === B.TUNDRA || b === B.TAIGA || t < .3, hot = !snowy && (b === B.DESERT || b === B.JUNGLE || b === B.SAVANNA || t > .85);
  const sandy = b === B.DESERT || desert && b === B.SAVANNA;
  return ['clear', 'wind', 'rain', 'storm', ...(hot ? [] : ['snow']), ...(cold ? ['blizzard'] : []), ...(sandy ? ['sand'] : [])];
}
// from: the floor the party was on, so they arrive by the stairs between the two, or stay put when it is the same floor
// the panel beside an encounter map shows one of these at a time
let dunTab = 'rooms';
const dunTabs = D => `<div class="tabs" role="tablist" aria-label="Beside the map">${[['rooms', D.field ? 'Places' : 'Rooms'], ['party', 'Party'], ['fight', 'Fight']].map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === dunTab}">${n}</button>`).join('')}</div>`;
function setDunTab(k) { dunTab = k; const e = $('#dun aside'); if (!e) return; e.dataset.tab = k; e.scrollTop = 0; $$('[data-tab]', e).forEach(b => b.setAttribute('aria-selected', b.dataset.tab === k)); }
// a room picked on the map is shown in the panel, but never in the place of a fight that is going on
function seeRoom(i, smooth) { const li = $(`#dun li[data-r="${i}"]`); if (!li) return; if (dunTab !== 'rooms') { if (dun.init) return; setDunTab('rooms'); } li.scrollIntoView({ block: 'nearest', ...(smooth ? { behavior: 'smooth' } : {}) }); }
function openDungeon(poi, level = 0, from = null) {
  if (!feat('maps')) return; stopDunAnim(); const stood = dun && dun.tokens && from === level ? new Map(dun.tokens.filter(t => t.role === 'hero').map(t => [t.hero, t])) : null;
  const el = $('#dun'), D = genDungeon(world.doc, poi, level), gm = !PLAYER && !(dun && dun.gm === false), grid = feat('grid') && !(dun && dun.grid === false);
  const showEnemies = !PLAYER && !(dun && dun.showEnemies === false), anim = feat('anim') && !(dun && dun.anim === false), light = feat('light') && !(dun && dun.light === false), weather = D.field && (WEATHERS[poi.weather] || poi.weather === SKY_AUTO) ? poi.weather : 'clear', skies = D.field ? [...weatherFor(poi), SKY_AUTO] : [];
  const party = world.doc.party || { level: 3, size: 4 }; level = D.level; if (!dun || dun.poi.id !== poi.id) dunTab = 'rooms';
  // everyone is placed first and only then left out, so the rest stand where they always do
  const all = spawnEnemyTokens(D, party); all.push(...spawnPeople(D, all)); const tokens = all.filter(t => t.role === 'npc' ? feat('folk') && (!t.stall || feat('markets')) : feat('foes')); foeLoad(poi, level, tokens); tokens.push(...heroTokens(D, tokens, from).map(t => { const o = stood && stood.get(t.hero); return o ? { ...t, x: o.x, y: o.y } : t; }));
  dun = { poi, D, gm, grid, showEnemies, anim, light, fogTool: null, fogVer: 0, sel: new Set(), box: null, frame: 0, tokens, hoverTok: null, dragTok: null, level, x: 0, y: 0, s: 1, hot: -1 };
  dun.shop = shopInside(poi); dun.board = hallBoard(poi, D); fogLoad(); if (!dun.fog && feat('fog') && gm && !PLAYER && pres && !pres.closed) fogStart();
  if (dun.fog && fogWalk && !PLAYER && from != null && from !== level && tokens.filter(t => t.role === 'hero' && fogSee(Math.floor(t.x), Math.floor(t.y))).length) fogSave();   // the party looks around as it comes off the stairs
  const names = D.names ? i => D.names[i] : D.layout === 'tower' ? i => 'Floor ' + (i + 1) : i => 'Level ' + (i + 1);
  el.innerHTML = `<header class="${D.depth > 2 ? 'tight' : ''}"><button class="btn" data-d="close">${svg('close')}<span>Back to map</span></button><div><h2>${esc(poi.name)}</h2><p>${esc(poi.inside ? `${poi.about.label} in ${poi.of.name}` : kindLabel(world.doc.params.theme, poi.kind))}. One square is 5 feet.</p></div>${clocksHtml(poi)}
  ${D.depth > 1 ? `<div class="seg" role="group" aria-label="Level">${Array.from({ length: D.depth }, (_, i) => `<button class="btn" data-l="${i}" aria-pressed="${i === level}">${names(i)}</button>`).join('')}</div>` : ''}<span class="gap"></span>
  ${PLAYER ? '' : `<button class="btn" data-d="present" data-feat="present" aria-pressed="${!!(pres && !pres.closed)}" title="Open a second window that shows only what players see. Put it on the other screen.">${svg('eye')}<span>Players' screen</span></button>`}
  ${dropMenu('View', 'layers', `<label class="check" data-feat="grid"><input type="checkbox" data-d="grid" ${grid ? 'checked' : ''}> Grid</label><label class="check" data-feat="anim"><input type="checkbox" data-d="anim" ${anim ? 'checked' : ''}> Animate</label>${darknessOf(D) ? `<label class="check" data-feat="light" title="Darken the map between torches and glowing things"><input type="checkbox" data-d="light" ${light ? 'checked' : ''}> Lighting</label>` : ''}${D.field && (!PLAYER || weather !== 'clear') ? `<label class="check" data-feat="weather">Weather <select data-d="weather" ${PLAYER ? 'disabled' : ''}>${skies.concat(skies.includes(weather) ? [] : [weather]).map(k => `<option value="${k}" ${k === weather ? 'selected' : ''}>${k === SKY_AUTO ? 'Same as in towns' : WEATHERS[k].name}</option>`).join('')}</select></label>` : ''}${PLAYER ? '' : `<label class="check" ${feat('foes') || feat('folk') && D.house ? '' : 'hidden'} title="${D.house ? 'Show markers for everyone in the building' : 'Automatically place draggable tokens where enemies spawn'}"><input type="checkbox" data-d="enemies" ${showEnemies ? 'checked' : ''}> ${D.house ? 'People' : 'Enemy markers'}</label><hr><label class="check" data-feat="maps" title="Off hides how hurt everyone is on the players' screens. You still see it"><input type="checkbox" data-d="hpbars" ${feat('hpbars') ? 'checked' : ''}> Players see HP bars</label><label class="check" title="Off shows you the map as players see it"><input type="checkbox" data-d="gm" ${gm ? 'checked' : ''}> Storyteller view</label>`}`)}
  ${dropMenu('More', 'more', `${PLAYER ? '' : `${gm && tokens.some(t => t.role !== 'hero') ? `<button class="btn" data-d="respawn" ${showEnemies ? '' : 'hidden'}>${svg('undo')}<span>Put everyone back</span></button>` : ''}<button class="btn" data-d="reroll" aria-haspopup="dialog">${svg('dice')}<span>New layout</span></button>`}<button class="btn" data-d="png">${svg('image')}<span>Save picture</span></button><button class="btn sound-btn" data-d="sound" data-feat="sound" aria-pressed="false" aria-haspopup="dialog">${svg('sound')}<span>Sound</span></button>${PLAYER ? '' : `<button class="btn" data-d="set" aria-haspopup="dialog">${svg('gear')}<span>Settings</span></button>`}`)}</header>
  <div class="body"><div class="stage"><canvas aria-label="Encounter map"></canvas><div class="dun-tip" hidden></div></div>${gm ? `<aside data-tab="${dunTab}">${dunTabs(D)}${dun.shop ? `<div class="shopbar"><button class="btn small solid" data-d="shop">${svg('person', 16)}${dun.shop.s.merchants ? 'Everything in this market' : `What ${esc(dun.shop.s.owner.split(' ')[0])} sells`}</button></div>` : ''}${booksBar()}${fogBar()}${heroesHtml()}<div class="initiative" data-feat="initiative">${initHtml()}</div><div class="areas" data-feat="spells">${areaHtml()}</div><div class="party" ${D.house && !D.trouble && !D.rooms.some(o => o.foes.length) ? 'hidden' : ''}><label>Party level <input type="number" min="1" max="20" value="${party.level}" data-d="plevel"></label><label>Players <input type="number" min="1" max="10" value="${party.size}" data-d="psize"></label></div>${D.house ? `<div class="plot"><p><b>What is going on:</b> ${D.trouble ? `${esc(D.trouble)}.${D.troubleOn !== level ? ` Look ${D.names[D.troubleOn] === 'Cellar' ? 'in the cellar' : D.troubleOn ? 'upstairs' : 'on the ground floor'}.` : ''}` : `${esc(D.scene)}.</p><p><button class="btn small" data-d="trouble" aria-haspopup="dialog">Add trouble</button>`}</p></div>` : ''}${dun.board ? `<div class="quests">${jobsBox(`hall|${dun.board.guild}|${dun.board.town}`)}</div>` : ''}<ol>${D.rooms.map((o, i) => `<li data-r="${i}"><h3><span>${o.n}</span>${esc(o.name)}${o.threat ? `<em>${o.threat}</em>` : ''}</h3>${o.eventTags && o.eventTags.length ? `<div class="etags">${o.eventTags.filter(t => t !== 'Trapped' || feat('traps')).map(t => `<span class="etag">${esc(t)}</span>`).join('')}</div>` : ''}<p>${esc(o.sight)}</p>${o.foes.length ? `<p><b>Encounter:</b> ${o.foes.map(f => f.c === 1 ? (f.lead ? cap1(f.n) : '1 ' + esc(f.n)) : f.c + ' ' + esc(plural(f.n, f.c))).join(', with ')}.</p>` : ''}${o.npc ? `<p><b>Who is here:</b> ${esc(o.npc)}.</p>` : ''}${(o.folks || []).map((q, i) => `<p><b>${i ? 'Also' : 'Who is'} here:</b> ${esc(q.text)}.</p>`).join('')}${o.secret ? `<p><b>Secret:</b> ${esc(o.secret)}</p>` : ''}${[...(o.npc ? roadPeople(poi.kind, o.npc, party) : []), ...(o.folks || []).filter(q => q.b), ...o.foes.map(f => ({ c: f.c, b: statBlock(f, party), id: f.id }))].map(q => statHtml(q.b, q.c, q.id)).join('')}${(feat('traps') ? [...(o.trap ? [o.trap] : []), ...(o.moreTraps || [])] : []).map(t => `<p><b>Trap:</b> ${esc(t.name)}.</p><div class="trap"><p><b>To spot it:</b> DC ${t.spot} Perception check</p><p><b>To avoid it:</b> DC ${t.dc} ${t.save} saving throw</p><p><b>On a fail:</b> ${esc(t.fail)}</p>${t.id ? `<button class="btn small" data-rm="${t.id}">Remove</button>` : ''}</div>`).join('')}${o.loot && feat('treasure') ? `<p><b>${D.house && !D.ruined ? 'Kept here' : 'Treasure'}:</b> ${esc(o.loot)}.</p>` : ''}${(feat('treasure') && o.moreLoot || []).map(q => `<p><b>Treasure:</b> ${esc(q.text)}. <button class="btn small" data-rm="${q.id}">Remove</button></p>`).join('')}${lootBtn(i)}</li>`).join('')}</ol></aside>` : ''}</div>`;
  el.hidden = false; paintDungeon(); if (gm) { for (const c of dun.img.anim.chests || []) if (c.room != null && isLooted(c.room)) c.opened = true; tellVisit(poi); } fitDungeon(); startDunAnim(); soundButtons();
  // the bar above can change height by itself, and the map must keep the size that clicks are measured by
  new ResizeObserver(() => { const c = $('#dun .stage canvas'); if (c && !el.hidden && dun && dun.img && (Math.abs(c.height - c.clientHeight * dun.d) > 2 || Math.abs(c.width - c.clientWidth * dun.d) > 2)) fitDungeon(); }).observe($('.stage', el));
  $('[data-d=close]', el).focus({ preventScroll: true });
}
// ---------- what has become of the enemies and townsfolk on each floor ----------
// Kept with the world, by place and floor: only those hurt, beaten or moved, as [name, damage, beaten, x, y].
// A new layout starts afresh. It is not part of undo, or every nudge of a marker would use up a step
const fightKey = p => hereId() + '|' + p.id, fightPlan = p => `${p.reroll || 0}|${JSON.stringify(p.plan || 0)}${roomyHere() ? '|roomy' : ''}${tidyHere() ? '|tidy' : ''}`;
function foeLoad(poi, level, tokens) {
  const f = !PLAYER && root.fights && root.fights[fightKey(poi)], l = f && f.k === fightPlan(poi) && f.l[level]; if (!l) return;
  for (const t of tokens) { const q = l[t.id]; if (!q || q[0] !== t.name) continue; t.hp = clamp(t.maxHp - q[1], 0, t.maxHp); t.dead = !!q[2]; t.x = q[3]; t.y = q[4]; if (q[5]) t.cond = q[5].map(c => ({ ...c })); }
}
function foeSave() {
  if (PLAYER || !dun) return; const p = dun.poi, k = fightKey(p), l = {}, all = root.fights || {}, was = all[k];
  for (const t of dun.tokens) if (t.role !== 'hero' && (t.dead || t.hp < t.maxHp || t.x !== t.spawnX || t.y !== t.spawnY || t.cond && t.cond.length)) l[t.id] = [t.name, t.maxHp - t.hp, t.dead ? 1 : 0, +t.x.toFixed(2), +t.y.toFixed(2), ...(t.cond && t.cond.length ? [t.cond.map(c => ({ ...c }))] : [])];
  const f = was && was.k === fightPlan(p) ? was : { k: fightPlan(p), l: {} }, here = new Set(dun.tokens.map(t => t.id));
  if (!feat('foes') || !feat('folk') || !feat('markets')) for (const [id, q] of Object.entries(f.l[dun.level] || {})) if (!here.has(id)) l[id] = q;   // keep what befell those switched off in the settings
  if (Object.keys(l).length) f.l[dun.level] = l; else delete f.l[dun.level];
  if (Object.keys(f.l).length) all[k] = f; else if (was) delete all[k]; if (was || all[k]) { root.fights = all; stash(); } deedCheck();
}
const groundOf = p => clamp(world.T.biome[cellAt(p.x, p.y)] - B.SNOW, 0, 9);   // which palette ground an outdoor map stands on
function paintDungeon() { dun.pimg = null; dun.img = drawDungeon(dun.D, { gm: dun.gm, grid: dun.grid, ground: groundOf(dun.poi), liveAnim: true, hideMarks: dun.showEnemies || !feat('foes'), keys: dun.gm }); }   // room numbers are for the storyteller's notes
function fitDungeon() { const st = $('#dun .stage'), c = $('canvas', st), d = sharp(), r = st.getBoundingClientRect(); c.width = r.width * d; c.height = r.height * d; dun.d = d; dun.s = Math.min(r.width / dun.img.c.width, r.height / dun.img.c.height) * .97; dun.x = (r.width - dun.img.c.width * dun.s) / 2; dun.y = (r.height - dun.img.c.height * dun.s) / 2; dunDraw(); }
const skyNow = () => dun.D.field && feat('weather') && (dun.poi.weather === SKY_AUTO ? SKYKEY : dun.poi.weather) || 'clear';
function dunDraw() {
  const c = $('#dun canvas'); if (!c || !dun || !dun.img) return;
  const g = c.getContext('2d'), k = dun.d;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = INK.paper; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(k * dun.s, 0, 0, k * dun.s, k * dun.x, k * dun.y); g.imageSmoothingQuality = 'high';
  // the map under everything is large and is shrunk to fit, which is slow. Once the view rests, keep it at the size shown
  const at = [dun.x, dun.y, dun.s, k, c.width, c.height].join(), B = dun.base;
  if (B && B.at === at && B.img === dun.img) { if (!B.c) { B.c = document.createElement('canvas'); B.c.width = c.width; B.c.height = c.height; const h = B.c.getContext('2d'); h.fillStyle = INK.paper; h.fillRect(0, 0, c.width, c.height); h.setTransform(g.getTransform()); h.imageSmoothingQuality = 'high'; h.drawImage(dun.img.c, 0, 0); } g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(B.c, 0, 0); g.restore(); }
  else { dun.base = { at, img: dun.img, c: null }; g.drawImage(dun.img.c, 0, 0); }
  const wk = skyNow(); ANIM_WIND = (WEATHERS[wk] && WEATHERS[wk].wind) || 1;
  drawDungeonAnim(g, dun.D, dun.img, dun.frame, { gm: dun.gm, light: dun.light });
  drawWeather(g, dun.D, dun.img, dun.frame, wk);
  if (dun.hot >= 0) { const o = dun.D.rooms[dun.hot], P = dun.img.P; if (o) { g.strokeStyle = INK.ink; g.lineWidth = 5; g.beginPath(); g.arc(o.cx * P + dun.img.pad, o.cy * P + dun.img.pad, P * .8, 0, 7); g.stroke(); } }
  drawBoardMark(g, dun.img); drawFog(g); drawAreas(g, dun.img);
  if (dun.focus != null && dun.D.rooms[dun.focus]) { const b = roomBox(dun.D.rooms[dun.focus]), P = dun.img.P, p = dun.img.pad; g.save(); g.strokeStyle = INK.ink; g.lineWidth = 3 / Math.max(.4, dun.s); g.setLineDash([12, 8]); g.strokeRect(p + (b[0] - .6) * P, p + (b[1] - .6) * P, (b[2] - b[0] + 1.2) * P, (b[3] - b[1] + 1.2) * P); g.restore(); }
  drawPresenter();
  const vt = visTokens(); if (vt.length) drawDungeonTokens(g, dun.D, dun.img, vt, { hoverId: dun.hoverTok && dun.hoverTok.id, dragId: dun.dragTok && dun.dragTok.id, held: dun.held, names: dun.gm, bars: dun.gm || feat('hpbars'), sel: dun.sel, turn: turnIds() }); drawKeeperMark(g, dun.img, vt); drawCasts(g, dun.img, false, true);
  if (dun.held && dun.hoverCell && G(dun.D, ...dun.hoverCell)) { const P = dun.img.P, p = dun.img.pad, [x, y] = dun.hoverCell; g.save(); g.fillStyle = 'rgba(244,201,93,.35)'; g.strokeStyle = INK.ink; g.lineWidth = 2; g.fillRect(p + x * P, p + y * P, P, P); g.strokeRect(p + x * P, p + y * P, P, P); g.restore(); }
  if (dun.grid) drawRulers(g, dun.D, dun.img, k, dun.s, dun.x, dun.y, dun.hoverCell);
  initPanel();
  if (dun.box) { const P = dun.img.P, p = dun.img.pad, b = dun.box; g.save(); g.strokeStyle = INK.ink; g.lineWidth = 2 / Math.max(.4, dun.s); g.setLineDash([8, 6]); g.fillStyle = 'rgba(244,201,93,.14)'; const x = p + Math.min(b[0], b[2]) * P, y = p + Math.min(b[1], b[3]) * P, w = Math.abs(b[2] - b[0]) * P, h = Math.abs(b[3] - b[1]) * P; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); g.restore(); }
}
// ---------- fog of war: players see only what the storyteller has revealed ----------
// Saved on the place, one map per level, as hex digits of 4 cells each. A new layout starts with no fog.
const fogKey = () => dun.level + ':' + dun.D.w + 'x' + dun.D.h + ':' + dun.D.rooms.length;
function fogLoad() {
  const f = feat('fog') && dun.poi.fog ? dun.poi.fog[fogKey()] : null, D = dun.D; dun.fog = dun.fogA = null; dun.fogVer++;
  if (f == null) return; const a = dun.fog = new Uint8Array(D.w * D.h);
  for (let i = 0; i < a.length; i++) a[i] = parseInt(f[i >> 2] || '0', 16) >> (i & 3) & 1;
}
function fogSave() {
  const a = dun.fog; let s = ''; if (a) for (let i = 0; i < a.length; i += 4) s += (a[i] | (a[i + 1] || 0) << 1 | (a[i + 2] || 0) << 2 | (a[i + 3] || 0) << 3).toString(16);
  const p = dun.poi, k = fogKey(); change(() => { if (a) p.fog = { ...(p.fog || {}), [k]: s }; else if (p.fog) { delete p.fog[k]; if (!Object.keys(p.fog).length) delete p.fog; }
    // a building's own record is kept on its town
    const town = p.inside && world.byId.get(p.of.id); if (town) { const all = { ...(town.insides || {}) }, { fog, ...mine } = all[p.key] || {}; if (p.fog) mine.fog = p.fog; if (Object.keys(mine).length) all[p.key] = mine; else delete all[p.key]; if (Object.keys(all).length) town.insides = all; else delete town.insides; } }, { light: true, soft: true });
}
// a room and the walls around it
function fogRoom(i, on) {
  const D = dun.D, o = D.rooms[i]; if (!o || !dun.fog) return;
  for (const c of o.cells) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = c[0] + dx, y = c[1] + dy; if (x >= 0 && y >= 0 && x < D.w && y < D.h) dun.fog[y * D.w + x] = on ? 1 : 0; }
  dun.fogVer++;
}
function fogBrush(gx, gy, on) {
  const D = dun.D, r = 1.6; let hit = false;
  for (let y = Math.floor(gy - r); y <= gy + r; y++) for (let x = Math.floor(gx - r); x <= gx + r; x++) if (x >= 0 && y >= 0 && x < D.w && y < D.h && dist(x + .5, y + .5, gx, gy) <= r && dun.fog[y * D.w + x] !== (on ? 1 : 0)) { dun.fog[y * D.w + x] = on ? 1 : 0; hit = true; }
  if (hit) { dun.fogVer++; dunDraw(); }
}
// fog over everything but the way in
function fogStart() { const D = dun.D; dun.fog = new Uint8Array(D.w * D.h); const s = D.stairs.find(q => q.dir === 'in'), at = s ? roomAt(D, s.x, s.y) : -1; fogRoom(at >= 0 ? at : 0, true); if (fogWalk) for (const t of dun.tokens) if (t.role === 'hero') fogSee(Math.floor(t.x), Math.floor(t.y)); dun.fogA = null; dun.fogVer++; fogSave(); }
function fogBar() {
  const on = !!dun.fog, t = dun.fogTool;
  return `<div class="fogbar" data-feat="fog"><label class="check"><input type="checkbox" data-d="fog" ${on ? 'checked' : ''}> Fog of war</label>${on ? `<label class="check"><input type="checkbox" data-d="fogwalk" ${fogWalk ? 'checked' : ''}> Adventurers clear it as they move</label><p>Players see only what is revealed. You can also ${byHand('right-click')} a room, or drag with a brush.</p><div class="row"><div class="seg" role="group" aria-label="Fog brush"><button class="btn small" data-d="fogshow" aria-pressed="${t === 'show'}">Reveal brush</button><button class="btn small" data-d="foghide" aria-pressed="${t === 'hide'}">Cover brush</button></div><button class="btn small" data-d="fogall">Show all</button><button class="btn small" data-d="fognone">Cover all</button></div>` : ''}</div>`;
}
function fogRedraw() { const b = $('#dun .fogbar'); if (b) b.outerHTML = fogBar(); $('#dun canvas').style.cursor = dun.fogTool ? 'crosshair' : ''; dunDraw(); }
// ----- adventurers clear the fog as they walk: whatever they can see, up to walls and shut doors -----
let fogWalk = true;
// edges between squares that sight, or feet, cannot cross. Doors stop sight unless they stand open or are barred gates
function fogEdges() {
  const D = dun.D; if (D.edges) return D.edges; const doors = new Map(); for (const d of D.doors) doors.set(d.v ? `v${d.x + (d.side ? 1 : 0)},${d.y}` : `h${d.x},${d.y + (d.side ? 1 : 0)}`, d.t);
  // from a square to the one beside it: 0 blocked, 1 clear, 4 a rail or a low wall to look over, 2 a shut door, 3 a secret one, which nobody sees through by standing near
  return D.edges = (x, y, X, Y) => { if (!G(D, X, Y) && !(D.hole && D.low(x, y, X, Y))) return 0; const t = doors.get(x !== X ? `v${Math.max(x, X)},${y}` : `h${x},${Math.max(y, Y)}`); if (t) return t === 'open' || t === 'gate' ? 1 : t === 'secret' ? 3 : 2; if (D.low && D.low(x, y, X, Y)) return 4; return D.house && D.own[y * D.w + x] !== D.own[Y * D.w + X] && G(D, x, y) ? 0 : 1; };
}
function fogSee(cx, cy, wait = 0) {              // show what can be seen from one square. True if any of it was hidden
  const D = dun.D, f = dun.fog; if (!f || !G(D, cx, cy)) return false; const step = fogEdges(), R = D.grand ? 34 : D.field || D.house ? 12 : 9, rays = D.grand ? 900 : 360, now = performance.now(); let hit = false; if (!dun.fogWait) dun.fogWait = new Float64Array(D.w * D.h);
  const show = (x, y) => { if (x < 0 || y < 0 || x >= D.w || y >= D.h) return; const i = y * D.w + x; if (f[i]) return; f[i] = 1; hit = true; dun.fogWait[i] = now + wait + dist(x, y, cx, cy) * 45; };
  // someone right at a door looks through it
  const go = (x, y, X, Y) => { const v = step(x, y, X, Y); return v === 1 || v === 4 || v === 2 && (x === cx && y === cy || X === cx && Y === cy); }; show(cx, cy);
  for (let k = 0; k < rays; k++) {
    const a = k * 2 * Math.PI / rays, dx = Math.cos(a) * .2, dy = Math.sin(a) * .2; let x = cx, y = cy, px = cx + .5, py = cy + .5;
    for (let n = 0; n < R * 5; n++) {
      px += dx; py += dy; const X = Math.floor(px), Y = Math.floor(py); if (X === x && Y === y) continue;
      const open = X === x || Y === y ? go(x, y, X, Y) : go(x, y, X, y) && go(X, y, X, Y) || go(x, y, x, Y) && go(x, Y, X, Y);
      if (!open) { if (!G(D, X, Y)) show(X, Y); break; } show(X, Y); x = X; y = Y;
    }
  }
  if (D.grand) for (const [x, y] of D.rooms[D.own[cy * D.w + cx]].cells) show(x, y);   // whoever steps into a hall sees the whole of it
  if (hit) dun.fogVer++; return hit;
}
// the squares walked from one to another, or null when the way round is long or there is none
function walkPath(a, b) {
  const D = dun.D, step = fogEdges(), most = (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])) * 1.6 + 5, id = (x, y) => y * D.w + x, from = new Map([[id(...a), -1]]); let edge = [a];
  for (let n = 0; n <= most && edge.length; n++) { const next = []; for (const [x, y] of edge) { if (x === b[0] && y === b[1]) { const l = []; for (let i = id(x, y); i >= 0; i = from.get(i)) l.push([i % D.w, (i / D.w) | 0]); return l.reverse(); } for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; const s = step(x, y, X, Y); if (s && s !== 4 && !from.has(id(X, Y))) { from.set(id(X, Y), id(x, y)); next.push([X, Y]); } } } edge = next; }
  return null;
}
// an adventurer has come to a square. landed: they were set down there, so they see from it however they got in
function fogFollow(at, x, y, landed) {
  if (!dun.fog || !fogWalk || PLAYER || !G(dun.D, x, y)) return at; const way = at && G(dun.D, ...at) ? walkPath(at, [x, y]) : null; if (!way && !landed) return at;
  let hit = false; (way || [[x, y]]).forEach((c, i) => { if (fogSee(c[0], c[1], i * 60)) hit = true; }); if (hit) dun.fogTrod = true; return [x, y];
}
function fogKeep() { if (dun.fogTrod) { dun.fogTrod = false; fogSave(); } }
// how covered each square looks now, on its way to shown or hidden. Hiding is quicker than showing
function fogStep() {
  const f = dun.fog, n = f.length, now = performance.now(); if (!dun.fogA || dun.fogA.length !== n) { dun.fogA = Float32Array.from(f); dun.fogSeen = dun.fogVer; dun.fogStamp = (dun.fogStamp || 0) + 1; dun.fogBusy = false; return; }
  if (dun.fogSeen !== dun.fogVer) { dun.fogSeen = dun.fogVer; if (!dun.fogBusy) dun.fogAt = now; dun.fogBusy = true; } if (!dun.fogBusy) return;
  const A = dun.fogA, W = dun.fogWait, dt = Math.min(100, now - dun.fogAt), still = matchMedia('(prefers-reduced-motion: reduce)').matches; if (dt < 1 && !still) return; dun.fogAt = now; let busy = false;
  for (let i = 0; i < n; i++) if (A[i] !== f[i]) { if (still) A[i] = f[i]; else if (!f[i]) A[i] = Math.max(0, A[i] - dt / 250); else if (!W || now >= W[i]) A[i] = Math.min(1, A[i] + dt / 700); if (A[i] !== f[i]) busy = true; }
  dun.fogBusy = busy; dun.fogStamp++;
}
const fogClear = t => { const i = Math.floor(t.y) * dun.D.w + Math.floor(t.x); return !!dun.fog[i] && (!dun.fogA || dun.fogA[i] > .6); };   // nobody shows before the fog over them has thinned
// soft-edged cover, rebuilt only while the fog changes; the storyteller sees through it
function fogLayer() {
  fogStep(); if (dun.fogBusy && !dun.fogRaf && !dunAnimTimer) { const d = dun; d.fogRaf = requestAnimationFrame(() => { d.fogRaf = 0; if (dun === d && !$('#dun').hidden) dunDraw(); }); }
  const ink = INK.ink + INK.paper; if (dun.fogImg && dun.fogImg.ver === dun.fogStamp && dun.fogImg.ink === ink) return dun.fogImg.c;
  const D = dun.D, img = dun.img, P = img.P, off = img.pad / P, S = 4, A = dun.fogA, sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  let L = dun.fogImg; if (!L || L.ink !== ink || L.c.width !== img.c.width || L.c.height !== img.c.height) {
    L = dun.fogImg = { ink, c: sheet(img.c.width, img.c.height), tex: sheet(img.c.width, img.c.height), m: sheet(Math.ceil((D.w + off * 2) * S), Math.ceil((D.h + off * 2) * S)) };
    const g = L.tex.getContext('2d'), c = L.tex; g.fillStyle = INK.paper; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = INK.ink; g.globalAlpha = .16; g.lineWidth = 1.2; g.beginPath(); for (let k = -c.height; k < c.width; k += 9) { g.moveTo(k, 0); g.lineTo(k + c.height, c.height); } g.stroke();
  }
  const m = L.m, q = m.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.fillStyle = '#000'; q.fillRect(0, 0, m.width, m.height);
  q.globalCompositeOperation = 'destination-out'; for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) { const v = A[y * D.w + x]; if (v > 0) { q.globalAlpha = v * v * (3 - 2 * v); q.beginPath(); q.arc((x + off + .5) * S, (y + off + .5) * S, S * .78, 0, 7); q.fill(); } }
  const g = L.c.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(L.tex, 0, 0); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, m.width, m.height, 0, 0, m.width / S * P, m.height / S * P);
  L.ver = dun.fogStamp; return L.c;
}
// players see nothing under the fog; the storyteller sees through a heavy veil so the map can still be run
// ---------- the adventurers: kept on the world, so their hit points carry from one encounter to the next ----------
// up to two letters for a marker: 'Brakka' gives BR, 'Ilsa Vane' gives IV
const initials = n => { const w = n.trim().split(/\s+/).filter(Boolean); return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : (w[0] || '?').slice(0, 2)).toUpperCase(); };
const visTokens = () => dun && dun.tokens ? dun.tokens.filter(t => t.role === 'hero' || dun.showEnemies && dun.gm || t.role === 'npc' && (npcSeen(t) || t.veil && dun.gm && !PLAYER)) : [];
// players see townsfolk wherever there is no fog
const npcSeen = t => !t.veil && (PLAYER || dun.showEnemies) && (!dun.fog || fogClear(t));
// the floor a flight of stairs leads to. Towers climb as the numbers rise, dungeons go down
const stairTo = (D, s) => s.dir === 'in' ? null : s.to != null ? s.to : D.level + ((s.dir === 'up') === (D.layout === 'tower') ? 1 : -1);
function heroTokens(D, taken, from) {
  const hs = root.heroes || []; if (!hs.length || !feat('heroes')) return [];
  // they start by the way in, or at the start of the road, filling the nearest free squares
  const by = from != null && from !== D.level && (D.stairs.find(q => stairTo(D, q) === from) || D.stairs.find(q => q.dir !== 'in' && stairTo(D, q) > D.level === from > D.level)), s = by || D.stairs.find(q => q.dir === 'in'), o = D.rooms[0], up = D.stairs[0], start = s ? [s.x, s.y] : D.entry ? D.entry : up ? [up.x, up.y] : D.road != null ? [1, Math.floor(roadY(D, 1))] : [Math.floor(o.cx), Math.floor(o.cy)];
  const room = D.house && new Set(D.rooms.flatMap(o => o.free || o.cells).map(c => c.join())), used = new Set(taken.map(t => Math.floor(t.x) + ',' + Math.floor(t.y))), seen = new Set([start.join()]), q = [start], spots = [];
  while (q.length && spots.length < hs.length) { const [x, y] = q.shift(); if (G(D, x, y) === 1 && (!room || room.has(x + ',' + y)) && !used.has(x + ',' + y) && !(s && x === s.x && y === s.y) && !D.items.some(i => i.t !== 'rug' && (LONG_T.test(i.t) ? Math.abs(i.x - x) < (i.w || 1) / 2 && Math.abs(i.y - y) < (i.h || 1) / 2 : i.x === x && i.y === y))) spots.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + dx) + ',' + (y + dy); if (!seen.has(k) && G(D, x + dx, y + dy)) { seen.add(k); q.push([x + dx, y + dy]); } } }
  return hs.map((h, i) => { const c = spots[i] || start; return { id: 'hero_' + h.id, hero: h.id, role: 'hero', name: h.name, short: initials(h.name), num: 0, x: c[0] + .5, y: c[1] + .5, spawnX: c[0] + .5, spawnY: c[1] + .5, hp: h.hp, maxHp: h.max, ac: h.ac, dead: h.hp <= 0, cond: (h.cond || []).map(c => ({ ...c })) }; });
}
// copy adventurers' hit points back onto the world, so they are saved
function heroSave(list) {
  const hs = list.filter(t => t.role === 'hero'); if (!hs.length) return;
  change(() => { for (const t of hs) { const h = (root.heroes || []).find(q => q.id === t.hero); if (h) { h.hp = t.dead && t.hp > 0 ? 0 : t.hp; if (t.cond && t.cond.length) h.cond = t.cond.map(c => ({ ...c })); else delete h.cond; if (h.hp > 0) delete h.saves; } } }, { light: true, soft: true }); heroPanel(); initPanel();
}
function heroesHtml() {
  const hs = root.heroes || [];
  return `<div class="heroes" data-feat="heroes"><h3>Adventurers</h3>${hs.length ? hs.map((h, i) => `<div class="hero ${h.hp <= 0 ? 'down' : ''}"><span class="hnum">${esc(initials(h.name))}</span><b>${esc(h.name)}</b><span>AC ${h.ac}</span><span>HP ${h.hp}/${h.max}</span><button class="btn small" data-hedit="${h.id}" aria-label="Edit ${esc(h.name)}">Edit</button></div>${savesHtml(h)}`).join('') : '<p>Add the party to put their markers on the map. Their hit points carry over between encounters.</p>'}<div class="row"><button class="btn small" data-d="hadd">Add adventurer</button>${hs.length ? '<button class="btn small" data-d="hrest">Long rest</button>' : ''}</div></div>`;
}
function heroPanel() { const e = $('#dun .heroes'); if (e) e.outerHTML = heroesHtml(); }
// after the party changes: keep markers where they stand, add newcomers by the way in, drop those who left
function heroRefresh() {
  if (partyOpen()) openParty(); if (!dun || $('#dun').hidden) return; const old = new Map(dun.tokens.filter(t => t.role === 'hero').map(t => [t.hero, t])), enemies = dun.tokens.filter(t => t.role !== 'hero');
  const fresh = heroTokens(dun.D, enemies).map(t => { const o = old.get(t.hero); return o ? { ...t, x: o.x, y: o.y } : t; });
  dun.tokens = [...enemies, ...fresh]; heroPanel(); dunDraw();
}
const heroRest = () => { change(() => { for (const h of root.heroes || []) { h.hp = h.max; delete h.cond; delete h.saves; } }, { light: true, soft: true }); heroRefresh(); toast('The party is rested and back to full health'); };
function heroEdit(id, called, then) {       // called and then: a suggested name, and what to do with a newcomer's id
  const h = id && (root.heroes || []).find(q => q.id === id), n = (root.heroes || []).length;
  dialog(`<h2>${h ? 'Edit adventurer' : 'Add adventurer'}</h2><label>Name<input name="name" value="${esc(h ? h.name : called || '')}" required maxlength="40" placeholder="Who are they?"></label><label>What they are<input name="about" value="${esc(h && h.about || '')}" maxlength="60" placeholder="Such as: dwarf cleric, level 3"></label><div class="row"><label>Armour class<input name="ac" type="number" min="1" max="40" value="${h ? h.ac : 14}" required></label><label>Most hit points<input name="max" type="number" min="1" max="999" value="${h ? h.max : 24}" required></label>${h ? `<label>Hit points now<input name="hp" type="number" min="0" max="999" value="${h.hp}" required></label>` : ''}</div>${h ? '' : '<p class="note">Their marker shows their initials, with their name underneath.</p>'}<div class="end">${h ? '<button type="button" class="btn" data-del>Remove from party</button><span class="gap"></span>' : ''}<button type="button" class="btn" data-cancel>Cancel</button><button class="btn solid" value="ok">${h ? 'Save' : 'Add'}</button></div>`, v => {
    const ac = clamp(parseInt(v.ac) || 10, 1, 40), max = clamp(parseInt(v.max) || 1, 1, 999), name = v.name.trim() || 'Adventurer', about = v.about.trim() || undefined, made = 'h' + Date.now().toString(36);
    change(() => { root.heroes = root.heroes || []; if (h) Object.assign(h, { name, about, ac, max, hp: clamp(parseInt(v.hp) || 0, 0, max) }), h.hp > 0 && delete h.saves; else root.heroes.push({ id: made, name, about, ac, max, hp: max }); }, { light: true, soft: true });
    heroRefresh(); if (!h && then) then(made);
  });
  const d = $('#dlg [data-del]'); if (d) d.onclick = () => { $('#dlg').close(); change(() => { const own = purseOf(h.id); if (own) { setPurse('', purseOf('') + own); setPurse(h.id, 0); } if (root.pack) for (const [, k] of byCarrier().filter(g => g.id === h.id).flatMap(g => g.list).reverse()) giveItem(k, '', Infinity); root.heroes = root.heroes.filter(q => q !== h); }, { light: true, soft: true }); heroRefresh(); };
}
// type an amount; damage first, so pressing Enter deals it
function hpDialog(list, then) {
  const names = list.length > 1 ? `${list.length} markers: ${list.slice(0, 6).map(t => esc(t.name) + (t.num ? ' #' + t.num : '')).join(', ')}${list.length > 6 ? '…' : ''}` : esc(list[0].name) + ` (${list[0].hp}/${list[0].maxHp} HP)`;
  dialog(`<h2>Damage or heal</h2><p>${names}</p><label>How much<input name="n" type="number" min="0" max="999" required autofocus inputmode="numeric"></label>${list.length > 1 ? '<label class="check"><input type="checkbox" name="half"> Half damage, because they made their saving throw</label>' : ''}<div class="end"><button class="btn solid" value="dmg" style="order:9">Damage</button><button type="button" class="btn" data-cancel>Cancel</button><button class="btn" value="heal">Heal</button></div>`, (v, which) => {
    const n = clamp(parseInt(v.n) || 0, 0, 999), half = v.half ? Math.floor(n / 2) : n, hits = [], downed = which === 'heal' || !half ? [] : list.filter(t => t.role === 'hero' && t.dead).map(t => heroBy(t.hero)).filter(Boolean);
    for (const t of list) {
      if (which === 'heal') { t.hp = Math.min(t.maxHp, t.hp + n); if (t.hp > 0) t.dead = false; }
      else { t.hp = Math.max(0, t.hp - half); if (t.hp === 0) t.dead = true; hits.push([t, half]); }
    }
    soundAct(which === 'heal' ? 'heal' : 'hit'); if (hits.some(([t]) => t.dead)) setTimeout(() => soundAct('fall'), 260);
    const held = [condHurt(hits), savesHurt(downed)].filter(Boolean).join('. ');
    heroSave(list); foeSave(); dunDraw();
    toast(`${which === 'heal' ? 'Healed' : 'Dealt'} ${which === 'heal' ? n : half} ${list.length > 1 ? `to ${list.length} markers` : ''}`.trim() + (held ? '. ' + held : '')); if (then) then(); areaPanel();
  });
}
// ---------- grid names, so a player can say "move me to G6" ----------
const colName = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
const cellName = (x, y) => colName(x) + (y + 1);
// letters along the top and numbers down the left, pinned to the screen edges
function drawRulers(g, D, img, k, s, ox, oy, hot) {
  const c = g.canvas, W = c.width, H = c.height, P = img.P, cell = P * s * k, T = Math.round(22 * k);
  const at = (i, o) => k * (o + (img.pad + (i + .5) * P) * s), step = Math.max(1, Math.ceil((D.w > 26 ? 25 : 17) * k / cell)), stepY = Math.max(1, Math.ceil(16 * k / cell));
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = INK.paper; g.globalAlpha = .9; g.fillRect(0, 0, W, T); g.fillRect(0, 0, T, H); g.globalAlpha = 1;
  g.strokeStyle = INK.ink; g.lineWidth = k; g.beginPath(); g.moveTo(T, T); g.lineTo(W, T); g.moveTo(T, T); g.lineTo(T, H); g.stroke();
  g.font = `700 ${Math.round(Math.min(13 * k, cell * .55 + 6 * k))}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < D.w; i += step) { const x = at(i, ox); if (x < T || x > W) continue; const on = hot && hot[0] === i; if (on) { g.fillStyle = '#f4c95d'; g.fillRect(x - cell / 2, 0, cell, T); } g.fillStyle = INK.ink; g.fillText(colName(i), x, T / 2 + k); }
  for (let j = 0; j < D.h; j += stepY) { const y = at(j, oy); if (y < T || y > H) continue; const on = hot && hot[1] === j; if (on) { g.fillStyle = '#f4c95d'; g.fillRect(0, y - cell / 2, T, cell); } g.fillStyle = INK.ink; g.fillText(String(j + 1), T / 2, y + k); }
  if (hot) { g.fillStyle = INK.ink; g.font = `700 ${Math.round(10 * k)}px ${SERIF}`; g.fillText(cellName(hot[0], hot[1]), T / 2, T / 2 + k); }
  g.restore();
}
// ---------- initiative: who acts when ----------
// same kind of foe in the same room acts together, as most tables run it
const d20 = () => 1 + Math.floor(Math.random() * 20);
const initAlive = e => e.ids.some(id => { const t = dun.tokens.find(q => q.id === id); return t && (!t.dead || isDying(t)); });
const turnIds = () => { const I = dun && dun.init; if (!I || !I.list[I.turn] || !feat('initiative')) return null; return new Set(I.list[I.turn].ids); };
function initSort(keep) { const I = dun.init; I.list.sort((a, b) => b.roll - a.roll || b.bonus - a.bonus || (a.hero ? -1 : 1)); if (keep) I.turn = Math.max(0, I.list.indexOf(keep)); }
function initStart() {
  const hs = dun.tokens.filter(t => t.role === 'hero'), f = dun.fog, fo = dun.focus != null ? dun.D.rooms[dun.focus] : null;
  const scopes = [...(fo ? [['room', `Enemies in ${esc(fo.name)}`]] : []), ...(f ? [['seen', 'Enemies the players can see']] : []), ['all', 'Every enemy on this level']];
  dialog(`<h2>Roll initiative</h2>${hs.length ? `<p>Type each adventurer's roll, or leave it empty to roll a d20 for them.</p><div class="row">${hs.map(t => `<label>${esc(t.name)}<input name="h_${t.hero}" type="number" min="-10" max="60" inputmode="numeric"></label>`).join('')}</div>` : '<p>Add adventurers to put them in the turn order too.</p>'}<label>Who is fighting<select name="scope">${scopes.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label><p class="note">Enemies roll a d20 plus their initiative bonus. Foes of the same kind in the same room act together.</p>${dlgEnd('Start combat')}`, v => {
    const fights = t => !t.dead && (v.scope === 'all' || v.scope === 'room' ? (v.scope === 'all' || t.room === dun.focus) : f[Math.floor(t.y) * dun.D.w + Math.floor(t.x)]);
    const groups = new Map(); for (const t of dun.tokens) if (t.role !== 'hero' && t.role !== 'npc' && fights(t)) { const g = groups.get(t.group) || groups.set(t.group, { name: t.name, ids: [], bonus: t.init }).get(t.group); g.ids.push(t.id); }
    const list = [...hs.map(t => { const n = parseInt(v['h_' + t.hero]); return { key: t.id, name: t.name, ids: [t.id], hero: true, bonus: 0, roll: isNaN(n) ? d20() : n }; }),
      ...[...groups.entries()].map(([k, g]) => ({ key: k, name: g.ids.length > 1 ? `${g.name} ×${g.ids.length}` : g.name, ids: g.ids, bonus: g.bonus, roll: d20() + g.bonus }))];
    if (!list.length) { toast('Nobody to put in the turn order yet'); return; }
    setDunTab('fight'); dun.init = { list, turn: 0, round: 1, no: 1 + Math.floor(Math.random() * 1e6) }; initSort(); if (!initAlive(dun.init.list[0])) initStep(1, true); initPanel(true); dunDraw(); setTimeout(versusStart, 60);
  });
}
function initStep(d, quiet) {
  const I = dun.init; if (!I) return; const n = I.list.length;
  if (d < 0) { const p = (I.past || []).pop(); if (p) { I.turn = Math.min(p.turn, n - 1); I.round = p.round; roundBack(p.back); condKeep(dun.tokens); return; } }
  const step = { turn: I.turn, round: I.round, back: [] };
  for (let i = 0; i < n; i++) { const was = I.turn; I.turn = (I.turn + d + n) % n; if (d > 0) step.back.push(...roundPass(I.list[I.turn].key)); if (d > 0 && I.turn <= was) I.round++; if (d < 0 && I.turn > was) I.round = Math.max(1, I.round - 1); if (initAlive(I.list[I.turn])) break; }
  if (d > 0) { (I.past || (I.past = [])).push(step); if (I.past.length > 60) I.past.shift(); if (step.back.length) condKeep(dun.tokens); }
  if (!quiet) { initPanel(true); dunDraw(); }
}
function initHtml() {
  const I = dun && dun.init;
  if (!I) return `<h3>Initiative</h3><p>Roll for the enemies and type in the party's rolls, then step through the turns.</p><button class="btn small" data-d="istart">Roll initiative</button>`;
  return `<h3>Initiative <span class="round">Round ${I.round}</span></h3><ol>${I.list.map((e, i) => { const ts = e.ids.map(id => dun.tokens.find(q => q.id === id)).filter(Boolean), hp = ts.reduce((s, t) => s + t.hp, 0), max = ts.reduce((s, t) => s + t.maxHp, 0), out = !initAlive(e);
    return `<li class="${i === I.turn ? 'now' : ''} ${out ? 'out' : ''} ${e.hero ? 'pc' : ''}"><button class="iroll" data-iroll="${i}" title="Change this roll">${e.roll}</button><button class="iname" data-iturn="${i}" title="Make it their turn">${esc(e.name)}${!e.hero && ts[0] && ts[0].room != null ? ` <small>room ${ts[0].room + 1}</small>` : ''}</button><span>${hp}/${max}</span>${feat('conditions') ? ts.filter(t => !t.dead && condText(t)).map(t => `<button class="icond" data-icond="${t.id}" title="Change conditions">${ts.length > 1 ? '#' + t.num + ': ' : ''}${esc(condText(t))}</button>`).join('') : ''}${e.hero && ts[0] ? savesHtml(heroBy(ts[0].hero)) : ''}</li>`; }).join('')}</ol><div class="row"><button class="btn small" data-d="iprev">Back</button><button class="btn small solid" data-d="inext">Next turn</button><button class="btn small" data-d="iend">End combat</button></div><p class="note">Press N for the next turn.</p>`;
}
function initPanel(force) { const e = $('#dun .initiative'); if (!e) return; const h = initHtml(); if (force || h !== initPanel.last) { initPanel.last = h; e.innerHTML = h; } }
// the turn order on the players' screen, leaving out foes they have not seen
function drawInitStrip(g, k) {
  const I = dun && dun.init; if (!I || !feat('initiative')) return; const f = dun.fog, D = dun.D;
  const seen = e => e.hero || !f || e.ids.some(id => { const t = dun.tokens.find(q => q.id === id); return t && f[Math.floor(t.y) * D.w + Math.floor(t.x)]; });
  const rows = I.list.map((e, i) => ({ e, i })).filter(r => seen(r.e)); if (!rows.length) return;
  const c = g.canvas, lh = 26 * k, w = 230 * k, pad = 10 * k, h = pad * 2 + lh * (rows.length + 1), x = c.width - w - 12 * k, y = 34 * k;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .93; g.fillStyle = INK.paper; g.fillRect(x, y, w, h); g.globalAlpha = 1; g.strokeStyle = INK.ink; g.lineWidth = 2 * k; g.strokeRect(x, y, w, h);
  g.fillStyle = INK.ink; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `700 ${Math.round(15 * k)}px ${SERIF}`; g.fillText(`Initiative · Round ${I.round}`, x + pad, y + pad + lh / 2);
  rows.forEach(({ e, i }, n) => {
    const ry = y + pad + lh * (n + 1), now = i === I.turn, out = !initAlive(e);
    if (now) { g.fillStyle = '#f4c95d'; g.fillRect(x + 3 * k, ry + 2 * k, w - 6 * k, lh - 4 * k); }
    g.globalAlpha = out ? .45 : 1; g.fillStyle = e.hero ? (INK.ground ? '#2d6f94' : INK.ink) : (INK.ground ? '#9e2a2b' : INK.ink);
    g.font = `${now ? 700 : 400} ${Math.round(14 * k)}px ${SERIF}`; let name = e.name; while (g.measureText(name).width > w - 64 * k && name.length > 3) name = name.slice(0, -2) + '…';
    g.fillText((now ? '▶ ' : '') + name, x + pad, ry + lh / 2); g.fillStyle = INK.ink; g.textAlign = 'right'; g.fillText(String(e.roll), x + w - pad, ry + lh / 2); g.textAlign = 'left';
    if (out) { g.strokeStyle = INK.ink; g.lineWidth = 1.2 * k; g.beginPath(); g.moveTo(x + pad, ry + lh / 2); g.lineTo(x + pad + g.measureText(name).width, ry + lh / 2); g.stroke(); }
    g.globalAlpha = 1;
  });
  g.restore();
}
// the cells a room covers, as [left, top, right, bottom]
function roomBox(o) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const c of o.cells) { x0 = Math.min(x0, c[0]); y0 = Math.min(y0, c[1]); x1 = Math.max(x1, c[0] + 1); y1 = Math.max(y1, c[1] + 1); } return [x0, y0, x1, y1]; }
// double-click a room: both screens close in on it; again (or on empty ground) to see everything
function focusRoom2(i) {
  const D = dun.D, o = D.rooms[i];
  if (i < 0 || !o || dun.focus === i) { dun.focus = null; toast(pres && !pres.closed ? "Players' screen shows everything revealed again" : 'Showing the whole map'); fitDungeon(); return; }
  dun.focus = i; dun.hot = i; $$('#dun li[data-r]').forEach((l, k) => l.classList.toggle('on', k === i));
  seeRoom(i, true);
  const b = roomBox(o), P = dun.img.P, r = $('#dun .stage').getBoundingClientRect(), bw = (b[2] - b[0] + 3) * P, bh = (b[3] - b[1] + 3) * P;
  dun.s = clamp(Math.min(r.width / bw, r.height / bh), .3, 3); dun.x = r.width / 2 - ((b[0] + b[2]) / 2 * P + dun.img.pad) * dun.s; dun.y = r.height / 2 - ((b[1] + b[3]) / 2 * P + dun.img.pad) * dun.s;
  toast(`Focused on ${o.n}. ${o.name}${pres && !pres.closed ? ", on the players' screen too" : ''}. Double-click it again to see everything.`); dunDraw();
}
function drawFog(g, forPicture, players) {
  if (!dun.fog) return; if (forPicture && dun.gm) return;
  g.save(); g.globalAlpha = players || !dun.gm ? 1 : .74; g.drawImage(fogLayer(), 0, 0); g.restore();
}
// ---------- players' screen: a second window showing only what players may see, kept in step live ----------
let pres = null, presDoc = '';
// The players' screen is a player copy of the whole world running in a second window. It follows this window:
// the same view of the map, the same realm, every change, and encounters drawn into it live.
function openPresenter() {
  if (pres && !pres.closed) { pres.focus(); return; }
  pres = open('', 'realmwright-players', 'popup=yes,width=1280,height=800');
  if (!pres) { toast('The browser blocked the second window. Allow pop-ups for this page, then try again.'); return; }
  const first = playerDoc(root, true, true, true); presDoc = presKey(first);
  const html = shareHtml(first, 'player').replace('</head>', `<style>body.screen>*:not(#map):not(#screen):not(.handshow){display:none!important}#screen{position:fixed;inset:0;z-index:50;background:var(--paper,#fff)}#screen canvas{display:block;width:100vw;height:100vh}</style></head>`);
  const d = pres.document; d.open(); d.write(html); d.close();
  d.body.classList.add('screen');
  const sc = d.createElement('div'); sc.id = 'screen'; sc.hidden = true; sc.innerHTML = '<canvas></canvas>'; d.body.append(sc);
  const hint = d.createElement('small'); hint.textContent = "Drag this window to the players' screen. Press F for full screen."; hint.style.cssText = 'position:fixed;left:0;right:0;bottom:10px;text-align:center;font:14px Georgia,serif;opacity:.7;z-index:60'; d.body.append(hint); setTimeout(() => hint.remove(), 7000);
  const full = () => { d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen().catch(() => {}); };
  d.addEventListener('keydown', e => { if (e.key === 'f' || e.key === 'F') full(); }); sc.addEventListener('dblclick', full);
  pres.addEventListener('resize', () => { if (dun) dun.pv = null; presView.last = ''; drawPresenter(); });
  pres.addEventListener('pagehide', () => setTimeout(presButton, 50));
  if (dun) { dun.pv = null; if (!dun.fog && feat('fog') && dun.gm && !$('#dun').hidden) { fogStart(); fogRedraw(); toast("Fog of war is on, so the players' screen shows only the entrance. Reveal more as they explore."); } } presView.last = ''; presButton();
  clearInterval(presView.t); presView.t = setInterval(presView, 120);
}
// keep the players' map looking at the same place, in the same realm and colours
function presView() {
  if (!pres || pres.closed) { clearInterval(presView.t); presButton(); return; }
  const R = pres.realmwright; if (!R || !R.world || !R.map) return;
  const here = hereId(), there = R.world.doc.realm || '';
  if (here !== there && (!here || (R.root.realms || []).some(d => d.realm === here))) { R.goRealm(here); presView.last = ''; return; }
  const m = map, [l, r] = m.inset, vw = Math.max(50, m.w - l - r), c = m.toWorld(l + vw / 2, m.h / 2), pm = R.map, s = m.s * pm.w / vw;
  const key = [c[0].toFixed(2), c[1].toFixed(2), s.toFixed(4), INK.ink, map.time, SEASON, SKYKEY].join();
  if (key !== presView.last) { presView.last = key; pm.anim = null; pm.zoomTo = null; pm.autoHome = false; pm.x = c[0]; pm.y = c[1]; pm.s = s; pm.limit(); pm.dirty = true; R.setTime(map.time); R.setSeason(SEASON); R.setSky(SKYKEY); const day = pres.document.getElementById('almanac'); if (day) day.hidden = true; }
  presParty(); if (!dunAnimTimer) drawPresenter();
}
// what is worth loading the world again for. The clock and the party's travels are sent on their own
const presKey = d => JSON.stringify(d, (k, v) => ['time', 'season', 'sky', 'skyIs', 'trek', 'mist', 'seen', 'whispers', 'cond', 'fame'].includes(k) ? undefined : v);
// after an edit, send the players' copy of the world again (only when what players see has changed)
function presSend() {
  if (!pres || pres.closed || !pres.realmwright) return;
  const d = playerDoc(root, true, true, true), s = presKey(d); if (s === presDoc) return; presDoc = s;
  pres.realmwright.load(JSON.parse(JSON.stringify(d)), hereId()); presView.last = '';
}
function presButton() { for (const b of $$('#dun [data-d=present], #b-present')) b.setAttribute('aria-pressed', !!(pres && !pres.closed)); handChip(); }
function drawPresenter() {
  if (!pres || pres.closed) return;
  const d = pres.document, sc = d.getElementById('screen'), c = sc && sc.querySelector('canvas'); if (!c) return;
  const on = !!(dun && dun.img && !$('#dun').hidden); sc.hidden = !on; sc.style.background = INK.paper;
  d.title = "Players' view · " + (on ? dun.poi.name : world.doc.title); if (!on) return;
  const W = pres.innerWidth, H = pres.innerHeight, k = pres.devicePixelRatio || 1;
  if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = INK.paper; g.fillRect(0, 0, c.width, c.height);
  if (!on) return;
  const D = dun.D;
  if (!dun.pimg) dun.pimg = drawDungeon(D, { gm: false, grid: feat('grid'), ground: groundOf(dun.poi), liveAnim: true, hideMarks: true, keys: false });
  const img = dun.pimg, P = img.P, f = dun.fog;
  // frame what has been revealed, or the whole map without fog
  let x0 = 0, y0 = 0, x1 = D.w, y1 = D.h;
  const fo = dun.focus != null && D.rooms[dun.focus];
  if (fo) { const b = roomBox(fo); [x0, y0, x1, y1] = [b[0] - 1.5, b[1] - 1.5, b[2] + 1.5, b[3] + 1.5]; }
  else if (f) { x0 = D.w; y0 = D.h; x1 = 0; y1 = 0; for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) if (f[y * D.w + x]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); } if (x1 <= x0) return; x0 -= 1.5; y0 -= 1.5; x1 += 1.5; y1 += 1.5; }
  const bw = (x1 - x0) * P, bh = (y1 - y0) * P, s = Math.min(W / bw, H / bh, 2.2 * Math.min(W, H) / 800) * .96;
  const want = { s, x: W / 2 - ((x0 + x1) / 2 * P + img.pad) * s, y: H / 2 - ((y0 + y1) / 2 * P + img.pad) * s };
  // glide to a new framing while animating, jump when still
  const v = dun.pv && dunAnimTimer ? dun.pv : want, m = .1; v.s += (want.s - v.s) * m; v.x += (want.x - v.x) * m; v.y += (want.y - v.y) * m; dun.pv = v;
  g.setTransform(k * v.s, 0, 0, k * v.s, k * v.x, k * v.y); g.imageSmoothingQuality = 'high';
  g.drawImage(img.c, 0, 0); drawBoardMark(g, img);
  const wk = skyNow(); ANIM_WIND = (WEATHERS[wk] && WEATHERS[wk].wind) || 1;
  drawDungeonAnim(g, D, img, dun.frame, { gm: false, light: dun.light });
  drawWeather(g, D, img, dun.frame, wk);
  drawAreas(g, img, true); drawFog(g, false, true);
  // enemy markers only where the players can see
  // the party is always shown; enemy markers only where the players can see
  if (dun.tokens) { const seen = dun.tokens.filter(t => t.role === 'hero' || t.role === 'npc' && npcSeen(t) || t.role !== 'npc' && f && dun.showEnemies && fogClear(t)); if (seen.length) drawDungeonTokens(g, D, img, seen, { turn: turnIds(), bars: feat('hpbars') }); drawKeeperMark(g, img, seen); } drawCasts(g, img, true, true);
  if (feat('grid')) drawRulers(g, D, img, k, v.s, v.x, v.y);
  drawInitStrip(g, k);
}
addEventListener('pagehide', () => { if (pres && !pres.closed) pres.close(); });
function closeDungeon() { stopDunAnim(); $('#dun').hidden = true; $('#dun').innerHTML = ''; if (partyOpen()) openParty(); drawPresenter(); map.c.focus({ preventScroll: true }); }
function exportDungeonPng() {
  const out = document.createElement('canvas'); out.width = dun.img.c.width; out.height = dun.img.c.height;
  const g = out.getContext('2d'); g.drawImage(dun.img.c, 0, 0);
  drawDungeonAnim(g, dun.D, dun.img, dun.frame, { gm: dun.gm, light: dun.light });
  drawWeather(g, dun.D, dun.img, dun.frame, skyNow());
  drawFog(g, true);
  const vt = visTokens(); if (vt.length) drawDungeonTokens(g, dun.D, dun.img, vt, {});
  out.toBlob(q => download(q, fileName(dun.poi.name + (dun.D.depth > 1 ? ' level ' + (dun.level + 1) : '')) + '.png'));
}
function newLayout(p, done) {
  const field = PLACE_KINDS[p.kind].layout === 'field', was = (p.plan && p.plan.want) || {}, opt = (v, label, sel) => `<option value="${v}" ${String(v) === String(sel || '') ? 'selected' : ''}>${label}</option>`;
  dialog(`<h2>New layout</h2>${field ? '<p class="note">This place is outdoors, so it has a single floor.</p>' : `<label>Floors<select name="floors">${opt('', 'Any', was.floors)}${[1, 2, 3, 4, 5].map(n => opt(n, n, was.floors)).join('')}</select></label>`}
  <label>How long to play<select name="clocks">${opt('', 'Any', was.clocks)}${[1, 2, 3, 4, 5].map(n => opt(n, `${n} of 5: ${LENGTHS[n]}`, was.clocks)).join('')}</select></label>
  <label>${field ? 'Size' : 'Size of each floor'}<select name="size">${opt('', 'Any', was.size)}${Object.keys(SIZES).map(k => opt(k, SIZES[k], was.size)).join('')}</select></label>
  <p class="note">This replaces the current map, monsters and treasure. Undo brings them back.</p>${dlgEnd('Draw new layout')}`, v => {
    const want = { floors: +v.floors || 0, clocks: +v.clocks || 0, size: v.size || '' }, b = planLayout(world.doc, p, want);
    change(() => { p.reroll = b.reroll; p.plan = b.plan; delete p.extras; delete p.fog; if (want.clocks) p.clocks = 0; }, { light: true }); openPlace(p); done();
    if (b.off) toast(`The closest fit for those settings is ${b.clocks} of 5 clocks`);
  });
}
function dunGridPos(e) {
  const r = $('#dun .stage').getBoundingClientRect(), P = dun.img.P;
  return { gx: ((e.clientX - r.left - dun.x) / dun.s - dun.img.pad) / P, gy: ((e.clientY - r.top - dun.y) / dun.s - dun.img.pad) / P, sx: e.clientX - r.left, sy: e.clientY - r.top };
}
function hitDunToken(gx, gy) {
  // the nearest marker, with some room for error when the map is small on screen. Adventurers win a close call
  if (!dun || !dun.tokens) return null; const slack = Math.min(.75, 15 / (dun.s * dun.img.P)); let best = null, bd = 1e9;
  for (const t of visTokens()) { const d = dist(gx, gy, t.x, t.y), v = d - (t.role === 'hero' ? .12 : 0); if (d <= Math.max(t.role === 'boss' ? .58 : .5, slack) && v < bd) { bd = v; best = t; } }
  return best;
}
function hitDunProp(list, gx, gy) {
  if (!list) return null;
  for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; if (dist(gx, gy, p.x + .5, p.y + .5) <= .55) return p; }
  return null;
}
function wireDungeon() {
  const el = $('#dun'); let drag = null, tokDrag = null, fogDrag = false, lastTap = null, told = false;
  const SHAKE = 7;                                // a press that moves less than this is a tap: touchpads wobble
  const hold = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch {} };
  const redo = l => { const k = dun; openDungeon(k.poi, l, k.level); };
  const mark = () => $$('li[data-r]', el).forEach((l, i) => l.classList.toggle('on', i === dun.hot));
  const focusRoom = idx => { if (idx < 0 || idx >= dun.D.rooms.length) return; dun.hot = idx; mark(); seeRoom(idx, true); };
  const showTip = (text, sx, sy) => {
    const tip = $('.dun-tip', el); if (!tip) return;
    if (!text) { tip.hidden = true; return; }
    tip.textContent = byHand(text); tip.hidden = false;
    tip.style.left = Math.max(10, Math.min(sx + 14, $('.stage', el).clientWidth - tip.offsetWidth - 10)) + 'px';
    tip.style.top = Math.max(10, sy - tip.offsetHeight - 10) + 'px';
  };
  el.addEventListener('click', e => {
    const jb = e.target.closest('[data-jobdo]'); if (jb) { jobClick(jb); return; } const rm = e.target.closest('[data-rm]'); if (rm) return dropExtra(rm.dataset.rm); if (e.target.closest('.stat')) return; const b = e.target.closest('button'), li = e.target.closest('li[data-r]');
    if (li) { dun.hot = +li.dataset.r; const o = dun.D.rooms[dun.hot], P = dun.img.P, r = $('.stage', el).getBoundingClientRect(); dun.s = Math.max(dun.s, .9); dun.x = r.width / 2 - (o.cx * P + dun.img.pad) * dun.s; dun.y = r.height / 2 - (o.cy * P + dun.img.pad) * dun.s; mark(); dunDraw(); return; }
    if (!b) return; if (b.dataset.tab) return setDunTab(b.dataset.tab); if (b.dataset.l) redo(+b.dataset.l); const k = b.dataset.d;
    if (k === 'close') closeDungeon(); if (b.closest('.areas')) return areaClick(b); if (b.dataset.icond) { const t = dun.tokens.find(q => q.id === b.dataset.icond); if (t) condDialog([t]); return; }
    if (k === 'shop' && dun.shop) openShop(dun.shop.town, dun.shop.s);
    if (k === 'trouble') newInside(dun.poi, s => openDungeon(s), true);
    if (k === 'reroll') dun.poi.inside ? newInside(dun.poi, s => openDungeon(s)) : newLayout(dun.poi, () => openDungeon(dun.poi));
    if (k === 'png') exportDungeonPng();
    if (k === 'present') openPresenter(); if (k === 'set') openSettings(); if (k === 'sound') soundDialog();
    if (k === 'fogshow' || k === 'foghide') { const t = k === 'fogshow' ? 'show' : 'hide'; dun.fogTool = dun.fogTool === t ? null : t; fogRedraw(); }
    if ((k === 'fogall' || k === 'fognone') && dun.fog) { dun.fog.fill(k === 'fogall' ? 1 : 0); dun.fogVer++; fogSave(); fogRedraw(); }
    if (k === 'hadd') heroEdit(null);
    if (k === 'istart') initStart();
    if (k === 'inext' || k === 'iprev') initStep(k === 'inext' ? 1 : -1);
    if (k === 'iend') { dun.init = null; initPanel(true); dunDraw(); }
    if (b.dataset.iturn != null && dun.init) { dun.init.turn = +b.dataset.iturn; initPanel(true); dunDraw(); }
    if (b.dataset.iroll != null && dun.init) { const e = dun.init.list[+b.dataset.iroll]; dialog(`<h2>Initiative for ${esc(e.name)}</h2><label>Roll<input name="n" type="number" min="-10" max="60" value="${e.roll}" required autofocus></label>${dlgEnd('Save')}`, v => { const cur = dun.init.list[dun.init.turn]; e.roll = parseInt(v.n) || 0; initSort(cur); initPanel(true); dunDraw(); }); }
    if (k === 'hrest') heroRest();
    if (b.dataset.hedit) heroEdit(b.dataset.hedit);
    if (k === 'respawn' && dun && dun.tokens) { for (const t of dun.tokens) { if (t.role === 'hero') continue; t.x = t.spawnX; t.y = t.spawnY; t.dead = false; t.hp = t.maxHp; delete t.cond; } dun.areas = []; areaPanel(); foeSave(); dunDraw(); toast('Everyone but the adventurers is back where they started'); }
  });
  el.addEventListener('change', e => {
    const k = e.target.dataset.d; if (e.target.dataset.area) return areaInput(e);
    if (k === 'grid') { dun.grid = e.target.checked; paintDungeon(); dunDraw(); }
    if (k === 'fogwalk') { fogWalk = e.target.checked; return; }
    if (k === 'fog') { if (e.target.checked) fogStart(); else { dun.fog = null; dun.fogTool = null; dun.fogVer++; fogSave(); } fogRedraw(); return; }
    if (k === 'weather') { const p = dun.poi, v = e.target.value; change(() => { if (v === 'clear') delete p.weather; else p.weather = v; }, { light: true, soft: true }); dunDraw(); return; }
    if (k === 'light') { dun.light = e.target.checked; dunDraw(); }
    if (k === 'anim') { dun.anim = e.target.checked; dun.anim ? startDunAnim() : stopDunAnim(); dunDraw(); }
    if (k === 'enemies') { dun.showEnemies = e.target.checked; paintDungeon(); dunDraw(); const rb = $('[data-d=respawn]', el); if (rb) rb.hidden = !dun.showEnemies; }
    if (k === 'hpbars') { setFeature('hpbars', e.target.checked); return; }
    if (k === 'gm') { dun.gm = e.target.checked; redo(dun.level); }
    if (k === 'plevel' || k === 'psize') { const v = clamp(parseInt(e.target.value) || 1, 1, k === 'plevel' ? 20 : 10), par = { level: 3, size: 4, ...(world.doc.party || {}) }; par[k === 'plevel' ? 'level' : 'size'] = v; change(() => allDocs().forEach(d => d.party = { ...par }), { light: true, soft: true }); redo(dun.level); }
  });
  el.addEventListener('wheel', e => { if (!e.target.closest('.stage')) return; e.preventDefault(); if (tokDrag) return;   // a second finger on the touchpad
    const r = $('.stage', el).getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = clamp(dun.s * Math.exp(-clamp(e.deltaY, -200, 200) * .002), .12, 4), k = s / dun.s; dun.x = x - (x - dun.x) * k; dun.y = y - (y - dun.y) * k; dun.s = s; dunDraw(); }, { passive: false });
  el.addEventListener('contextmenu', e => {
    if (e.target.tagName !== 'CANVAS' || !dun.gm) return;
    e.preventDefault(); drag = null; tokDrag = null; dun.dragTok = null; dun.held = null; dun.box = null; if (dun.aim) { dun.sel.clear(); return aimStop(); }
    const { gx, gy } = dunGridPos(e), tok = hitDunToken(gx, gy);
    if (tok) {
      if (tok.room != null) focusRoom(tok.room);
      // right-clicking one of a selection acts on the whole selection
      if (!dun.sel.has(tok.id)) { dun.sel.clear(); }
      const list = dun.sel.size > 1 ? dun.tokens.filter(t => dun.sel.has(t.id)) : [tok], many = list.length > 1, hero = !many && tok.role === 'hero';
      dunDraw();
      const title = many ? `${list.length} markers selected` : esc(tok.name) + (tok.num ? ' #' + tok.num : '') + ' (' + tok.hp + '/' + tok.maxHp + ' HP)';
      showMenu(e.clientX, e.clientY, many ? 'Markers' : hero ? 'Adventurer' : tok.role === 'npc' ? 'Townsfolk' : 'Enemy marker', '<b>' + title + '</b>' + (!many && sellerOf(tok) ? '<button role="menuitem" data-a="shop">See what they sell</button>' : '') + (!many && tok.role === 'npc' && canChat() ? '<button role="menuitem" data-a="chat">Talk to them</button>' : '') + '<button role="menuitem" data-a="hp">Damage or heal…</button>' + (feat('conditions') ? '<button role="menuitem" data-a="cond">Conditions…</button>' : '') + '<button role="menuitem" data-a="dead">' + (list.every(t => t.dead) ? (hero ? 'Back on their feet' : 'Revive') : (hero ? 'Mark as down' : 'Mark defeated')) + '</button>' + (hero ? '<button role="menuitem" data-a="edit">Edit adventurer</button>' : list.some(t => t.role !== 'hero') ? '<button role="menuitem" data-a="reset">Reset to spawn</button>' : ''), b => {
        const a = b.dataset.a;
        if (a === 'shop') return openShop(dun.shop.town, sellerOf(tok) || dun.shop.s);
        if (a === 'chat') { const w = whoToken(tok); if (w) talkDialog(w); return; } if (a === 'hp') return hpDialog(list);
        if (a === 'cond') return condDialog(list); if (a === 'edit') return heroEdit(tok.hero);
        if (a === 'dead') { const up = list.every(t => t.dead); for (const t of list) { t.dead = !up; if (up && t.hp === 0) t.hp = t.role === 'hero' ? 1 : t.maxHp; } heroSave(list); }
        if (a === 'reset') for (const t of list) if (t.role !== 'hero') { t.x = t.spawnX; t.y = t.spawnY; t.hp = t.maxHp; t.dead = false; delete t.cond; }
        foeSave(); dunDraw();
      });
      return;
    }
    roomMenu(Math.floor(gx), Math.floor(gy), e.clientX, e.clientY);
  });
  el.addEventListener('dblclick', e => {
    if (e.target.tagName !== 'CANVAS' || dun.fogTool || dun.aim || !$('#menu').hidden) return;
    const { gx, gy } = dunGridPos(e); if (hitDunToken(gx, gy)) return;
    const x = Math.floor(gx), y = Math.floor(gy), i = G(dun.D, x, y) ? roomAt(dun.D, x, y) : -1; focusRoom2(i);
  });
  el.addEventListener('pointerdown', e => {
    if (e.target.tagName !== 'CANVAS' || e.button) return;
    const { gx, gy } = dunGridPos(e), tok = hitDunToken(gx, gy); hold(e.target, e); if (dun.aim) { aimDown(gx, gy); return; }
    // a fog brush paints over everything except adventurers, who can still be moved
    if (dun.fogTool && dun.fog && dun.gm && !(tok && tok.role === 'hero')) { fogDrag = true; fogBrush(gx, gy, dun.fogTool === 'show'); return; }
    if (tok) { tokDrag = { tok, x0: e.clientX, y0: e.clientY, far: 0, ox: tok.x - gx, oy: tok.y - gy, multi: e.shiftKey || e.ctrlKey || e.metaKey, tap: lastTap && lastTap.tok === tok && performance.now() - lastTap.t < 600 }; dun.dragTok = tok; tokDrag.at = [Math.floor(tok.x), Math.floor(tok.y)]; showTip(null); dunDraw(); return; }
    if (e.shiftKey || e.ctrlKey || e.metaKey) { dun.box = [gx, gy, gx, gy]; return; }
    drag = [e.clientX, e.clientY, 0, e.clientX, e.clientY];
  });
  el.addEventListener('pointermove', e => {
    if (dun && dun.aim) { if (e.target.tagName === 'CANVAS') { const { gx, gy } = dunGridPos(e); showTip(null); aimTo(gx, gy); } return; }
    if (dun && dun.box) { const { gx, gy } = dunGridPos(e); dun.box[2] = gx; dun.box[3] = gy; dunDraw(); return; }
    if (fogDrag) { const { gx, gy } = dunGridPos(e); fogBrush(gx, gy, dun.fogTool === 'show'); return; }
    if (tokDrag) {
      if (!e.buttons && e.pointerType === 'mouse') return letGo(e);   // the release was missed
      const { gx, gy } = dunGridPos(e); tokDrag.far = Math.max(tokDrag.far, dist(e.clientX, e.clientY, tokDrag.x0, tokDrag.y0));
      if (tokDrag.far < SHAKE) return;
      tokDrag.tok.x = clamp(gx + tokDrag.ox, .4, dun.D.w - .4);
      tokDrag.tok.y = clamp(gy + tokDrag.oy, .4, dun.D.h - .4);
      if (tokDrag.tok.role === 'hero') { const x = Math.floor(tokDrag.tok.x), y = Math.floor(tokDrag.tok.y), a = tokDrag.at; if (x !== a[0] || y !== a[1]) tokDrag.at = fogFollow(a, x, y); }
      dunDraw(); return;
    }
    if (drag) { dun.x += e.clientX - drag[0]; dun.y += e.clientY - drag[1]; drag = [e.clientX, e.clientY, Math.max(drag[2], dist(e.clientX, e.clientY, drag[3], drag[4])), drag[3], drag[4]]; showTip(null); dunDraw(); return; }
    if (e.target.tagName === 'CANVAS' && dun && dun.img) {
      const { gx, gy, sx, sy } = dunGridPos(e), tok = hitDunToken(gx, gy), prevHover = dun.hoverTok;
      dun.hoverTok = tok;
      { const cx = Math.floor(gx), cy = Math.floor(gy), on = cx >= 0 && cy >= 0 && cx < dun.D.w && cy < dun.D.h ? [cx, cy] : null; if (String(on) !== String(dun.hoverCell)) { dun.hoverCell = on; if ((dun.grid || dun.held) && !dunAnimTimer) dunDraw(); } }
      if (tok && tok.role === 'npc') { e.target.style.cursor = 'pointer'; showTip(sellerOf(tok) ? (dun.gm ? tok.note + ' — Tap to talk and see what they sell. Drag to move.' : tok.stall ? 'Tap to see what ' + tok.name + ' sells' : dun.shop.s.merchants ? 'Tap to ask who sells what' : 'Tap to talk to the shopkeeper') : dun.gm ? tok.note + ` — ${canChat() ? 'Tap to talk. Drag to move.' : 'Drag to move, or tap and then tap a square.'}` : null, sx, sy); if (prevHover !== tok) dunDraw(); return; }
      if (tok) { e.target.style.cursor = 'pointer'; showTip(tok.name + (tok.num ? ' #' + tok.num : '') + ' • ' + cellName(Math.floor(tok.x), Math.floor(tok.y)) + ' • AC ' + tok.ac + ' • HP ' + tok.hp + '/' + tok.maxHp + (condText(tok) ? ' • ' + condText(tok) : '') + (tok.dead ? (tok.role === 'hero' ? ' (Down)' : ' (Defeated)') : '') + (tok.role === 'hero' ? ' — Drag to move, or tap and then tap a square. Right-click for more.' : ' — Drag to move. Click to mark defeated. Shift-click to select several.'), sx, sy); if (prevHover !== tok) dunDraw(); return; }
      const ch = hitDunProp(dun.img.anim && dun.img.anim.chests, gx, gy);
      if (ch) { e.target.style.cursor = 'pointer'; const rm = ch.room != null ? dun.D.rooms[ch.room] : null; showTip('Treasure chest (' + (ch.opened ? 'Open' : 'Closed') + ')' + (rm && rm.loot ? ': ' + rm.loot : '') + ' — Click to ' + (ch.opened ? 'close' : 'open'), sx, sy); if (prevHover) dunDraw(); return; }
      const tr = dun.gm ? hitDunProp(dun.img.anim && dun.img.anim.traps, gx, gy) : null;
      if (tr) { e.target.style.cursor = 'pointer'; const rm = tr.room != null ? dun.D.rooms[tr.room] : null; showTip('Trap (' + (tr.disarmed ? 'Disarmed' : 'Armed') + ')' + (rm && rm.trap ? ': ' + rm.trap.name : '') + ' — Click to toggle', sx, sy); if (prevHover) dunDraw(); return; }
      if (onBoard(gx, gy)) { e.target.style.cursor = 'pointer'; showTip('Quest board — Click to read the jobs', sx, sy); if (prevHover) dunDraw(); return; }
      e.target.style.cursor = 'grab'; showTip(null); if (prevHover) dunDraw();
    }
  });
  // let go of a marker: a tap picks it up or selects it, a drag drops it on the square
  const letGo = e => {
    const td = tokDrag, t = td.tok; tokDrag = null; dun.dragTok = null;
    if (td.far < SHAKE) {
      if (e.type === 'pointercancel') { dunDraw(); return; }
      if (td.multi) { dun.held = dun.hit = null; dun.sel.has(t.id) ? dun.sel.delete(t.id) : dun.sel.add(t.id); if (dun.sel.size) toast(`${dun.sel.size} selected. Right-click one of them to act on them all.`); }
      else if (dun.sel.size) dun.sel.clear();
      else if (sellerOf(t) && !dun.held) { showTip(null); dunDraw(); openShop(dun.shop.town, sellerOf(t)); return; }
      else if (t.role === 'npc' && canChat() && dun.gm && !dun.held && !t.dead) { showTip(null); dunDraw(); const w = whoToken(t); if (w) talkDialog(w); return; }
      else if (t.role === 'hero' || t.role === 'npc') { dun.held = dun.held === t.id ? null : t.id; if (dun.held && !told) { told = true; toast('Now tap a square to move them there'); } }
      else { t.dead = !t.dead; dun.held = null; lastTap = { tok: t, t: performance.now() }; }
      if (t.room != null) focusRoom(t.room);
    } else {
      if (td.tap && t.role !== 'hero' && t.role !== 'npc') t.dead = !t.dead;   // tap, then hold and drag: the tap was only the start of the drag
      dun.held = null; const cx = Math.floor(t.x), cy = Math.floor(t.y); if (dun.grid && G(dun.D, cx, cy) > 0) { t.x = cx + .5; t.y = cy + .5; }
      if (t.role === 'hero' && e.type !== 'pointercancel') fogFollow(td.at, cx, cy, true);
    }
    if (t.role !== 'hero') foeSave(); else fogKeep(); dunDraw();
  };
  // the system can take a press away part-way through: finish it tidily
  const lost = e => { if (tokDrag) letGo({ type: 'pointercancel' }); if (fogDrag) { fogDrag = false; fogSave(); } if (dun && dun.box) { dun.box = null; dunDraw(); } drag = null; };
  el.addEventListener('pointercancel', lost); el.addEventListener('lostpointercapture', lost);
  el.addEventListener('pointerup', e => {
    if (dun && dun.aim) { if (e.target.tagName === 'CANVAS' && !e.button) { const { gx, gy } = dunGridPos(e); aimUp(gx, gy, e.clientX, e.clientY); } return; }
    if (dun && dun.box) { const b = dun.box, [x0, x1] = [Math.min(b[0], b[2]), Math.max(b[0], b[2])], [y0, y1] = [Math.min(b[1], b[3]), Math.max(b[1], b[3])]; for (const t of visTokens()) if (t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1) dun.sel.add(t.id); dun.box = null; if (dun.sel.size) toast(`${dun.sel.size} selected. Right-click one of them to act on them all.`); dunDraw(); return; }
    if (fogDrag) { fogDrag = false; fogSave(); return; }
    if (tokDrag) return letGo(e);
    if (drag && drag[2] < SHAKE) {
      const { gx, gy } = dunGridPos(e), x = Math.floor(gx), y = Math.floor(gy);
      if (dun.held) { const t = dun.tokens.find(q => q.id === dun.held); dun.held = null; drag = null; if (t && G(dun.D, x, y) > 0) { const was = [Math.floor(t.x), Math.floor(t.y)]; t.x = x + .5; t.y = y + .5; if (t.role !== 'hero') foeSave(); else { fogFollow(was, x, y, true); fogKeep(); } } dunDraw(); return; }
      const st = dun.D.stairs.find(q => q.x === x && q.y === y && q.dir !== 'in');
      drag = null; if (dun.sel.size) { dun.sel.clear(); dunDraw(); }
      if (st) { redo(stairTo(dun.D, st)); return; }
      if (onBoard(gx, gy)) { readBoard(); return; }
      const ch = hitDunProp(dun.img.anim && dun.img.anim.chests, gx, gy);
      if (ch) { if (!ch.opened && ch.room != null && dun.gm && askLoot(ch.room)) { ch.opened = true; focusRoom(ch.room); dunDraw(); return; } ch.opened = !ch.opened; const rm = ch.room != null ? dun.D.rooms[ch.room] : null; if (ch.room != null) focusRoom(ch.room); toast(ch.opened ? (rm && rm.loot ? 'Opened chest: ' + rm.loot : 'Chest opened') : 'Chest closed'); dunDraw(); return; }
      const tr = dun.gm ? hitDunProp(dun.img.anim && dun.img.anim.traps, gx, gy) : null;
      if (tr) { tr.disarmed = !tr.disarmed; if (tr.room != null) focusRoom(tr.room); toast(tr.disarmed ? 'Trap disarmed / sprung' : 'Trap re-armed'); dunDraw(); return; }
      dun.hot = dun.D.rooms.findIndex(o => o.cells.some(c => c[0] === x && c[1] === y));
      mark(); seeRoom(dun.hot, true); dunDraw();
    }
    drag = null;
  });
}

// ---------- files ----------
const fileName = s => s.replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'world';
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
function save() { download(new Blob([JSON.stringify(root)], { type: 'application/json' }), fileName(root.title) + '.realm'); dirtyDoc = false; toast('Saved to your downloads folder'); }
function openText(t) {
  let doc; try { if (/^\s*</.test(t)) { const h = new DOMParser().parseFromString(t, 'text/html').getElementById('realm-data'), d = h && JSON.parse(h.textContent); if (d && d.mode === 'player') return toast('That is a player copy, which leaves things out. Open a storyteller copy or a .realm file.'); doc = d && d.doc; } else doc = JSON.parse(t); } catch { doc = null; }
  if (!doc || doc.format !== 'realmwright' || !Array.isArray(doc.pois) || !doc.params || !THEMES[doc.params.theme]) return toast('That file is not a Realmwright world');
  busy(() => { snap(); pend = null; if (doc.realms) doc.realms = doc.realms.filter(q => q && Array.isArray(q.pois) && q.params && THEMES[q.params.theme]); world = openDoc(root = doc); setInk(doc.ink || 'white'); show(); stash(); toast(`Opened ${doc.title}`); }, 'Unrolling the map');
}
// The player copy really lacks the hidden things: they are removed, not just not shown
function playerDoc(doc, dungeons, dangers = true, live) {
  const d = JSON.parse(JSON.stringify({ ...doc, realms: undefined })); hideUnseen(d, doc, live); const bye = d.pois.filter(p => p.secret && isTown(p.kind)); d.pois = d.pois.filter(p => !p.secret && (dangers || !PLACE_KINDS[p.kind])); const strip = s => { const h = hintOf(s.secret); if (h) s.hint = h; delete s.secret; return s; };
  for (const p of d.pois) { delete p.notes; delete p.user; delete p.extras; delete p.quests; if (p.insides) for (const q of Object.values(p.insides)) { delete q.extras; delete q.quests; if (q.plan) delete q.plan.trouble; } if (p.homes) p.homes.forEach(h => { if (h.who) strip(h.who); }); if (p.extraShops) p.extraShops.forEach(strip); if (p.shopEdits) Object.values(p.shopEdits).forEach(strip); }
  // a road ending in empty wilderness would give a hidden town away
  d.roads = d.roads.filter(r => !bye.some(p => [r.pts[0], r.pts[r.pts.length - 1]].some(q => dist(q[0], q[1], p.x, p.y) < .01)));
  d.params = { ...d.params, names: [] }; delete d.party; delete d.older; delete d.memos; delete d.fights; hideJobs(d, doc.party && doc.party.level); hideLedger(d); hideGuilds(d); const rs = playerRealms(doc, dungeons, dangers, live); if (rs.length) d.realms = rs; if (!dungeons) d.noDungeons = true; return d;
}
function shareHtml(doc, mode) {
  const css = $('#app-css').textContent, js = APP_JS, data = JSON.stringify({ mode, doc, off: OFF.size ? [...OFF] : undefined }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${esc(doc.title)}</title>\n<style id="app-css">${css}</style>\n</head>\n<body>\n<script type="application/json" id="realm-data">${data}</` + `script>\n<script id="app-js">${js}</` + `script>\n</body>\n</html>\n`;
}
function share() {
  const hid = allDocs().reduce((n, d) => n + d.pois.filter(p => p.secret).length, 0), dark = realmsOf(root).filter(d => d.secret);
  dialog(`<h2>Share this world</h2><p>You get one file. Send it to anyone: it opens in any web browser, with no install and no internet needed.</p>
  <label class="card"><input type="radio" name="who" value="player" checked><span><b>For players</b>Look around only. Leaves out your notes, secrets, rumours and ${hid ? `the ${hid} hidden place${hid > 1 ? 's' : ''}` : 'any hidden places'}${dark.length ? `. Also leaves out ${esc(dark.map(d => d.title).join(' and '))}` : ''}.</span></label><label class="check sub"><input type="checkbox" name="places" checked> Show dungeons and other dangers on the map</label><label class="check sub"><input type="checkbox" name="dun"> Let players open encounter maps, without monsters, traps or treasure marked</label>
  <label class="card"><input type="radio" name="who" value="gm"><span><b>For another storyteller</b>Everything, with all the editing tools built in.</span></label>${dlgEnd('Create file')}`, v => {
    const pl = v.who === 'player', doc = pl ? playerDoc(root, !!v.dun, !!v.places) : root; download(new Blob([shareHtml(doc, v.who)], { type: 'text/html' }), `${fileName(root.title)} (${pl ? 'player map' : 'storyteller'}).html`); toast('Share file is in your downloads folder');
  });
}

// ---------- search and wiring ----------
function find(q) {
  const ul = $('#found'); q = q.trim().toLowerCase(); if (!q) { ul.hidden = true; return; }
  const score = n => { n = n.toLowerCase(); const i = n.indexOf(q); return i < 0 ? 99 : i === 0 ? 0 : n[i - 1] === ' ' ? 1 : 2; }; const th = world.doc.params.theme;
  const res = [...world.doc.pois.filter(p => !gone(p) && !veiled(p)).map(p => ({ n: p.name, s: score(p.name) + (isTown(p.kind) ? TOWN_KINDS[p.kind].rank * .1 : .5), k: kindLabel(th, p.kind), p })), ...world.doc.labels.filter(l => (l.kind !== 'nation' || feat('factions')) && !veiled(l)).map(l => ({ n: l.name, s: score(l.name) + .3, k: { nation: 'Faction', range: 'Mountains', sea: 'Sea', bay: 'Sea', river: 'River', lake: 'Lake', island: 'Island' }[l.kind] || 'Region', l })), ...(feat('guilds') && world.doc.guilds || []).map(g => ({ n: g.name, s: score(g.name), k: 'Guild', g }))].filter(r => r.s < 90).sort((a, b) => a.s - b.s).slice(0, 9);
  ul.innerHTML = res.length ? res.map((r, i) => `<li><button data-i="${i}"><b>${esc(r.n)}</b><span>${esc(r.k)}</span></button></li>`).join('') : '<li class="none">Nothing by that name</li>'; ul.hidden = false;
  ul.onclick = e => { const b = e.target.closest('button'); if (!b) return; const r = res[+b.dataset.i]; ul.hidden = true; $('#find').value = ''; if (r.g) return openGuild(r.g.id); if (r.p) { openPoi(r.p); isTown(r.p.kind) ? visit(r.p) : map.flyTo(r.p.x, r.p.y, 14); } else map.flyTo(r.l.x, r.l.y, Math.min(map.w, map.h) * .7 / r.l.size); };
}
function wire() {
  wireDay(); touchStart();
  const on = (q, ev, fn) => { const e = $(q); if (e) e.addEventListener(ev, fn); };
  on('#z-in', 'click', () => map.zoomAt(map.w / 2 + (map.inset[0] - map.inset[1]) / 2, map.h / 2, 2)); on('#z-out', 'click', () => map.zoomAt(map.w / 2 + (map.inset[0] - map.inset[1]) / 2, map.h / 2, .5)); on('#z-home', 'click', () => { closeInfo(); map.home(); });
  on('#b-tilt', 'click', () => map.toggleTilt()); on('#b-sound', 'click', soundDialog); soundStart();
  on('#b-north', 'click', () => { map.setTurn(0, true); map.c.focus(); });
  map.on.turn = a => { const b = $('#b-north'); if (b) { b.hidden = Math.abs(a) < .02; b.firstElementChild.style.transform = `rotate(${a}rad)`; } };
  map.on.tilt = (deg, target) => {
    const b = $('#b-tilt'); if (!b) return;
    const active = (target != null ? target : deg) > .5;
    b.setAttribute('aria-pressed', active ? 'true' : 'false');
    const r = Math.round(deg);
    const d = $('.tilt-deg', b); if (d) d.textContent = r > 0 ? r + '°' : '';
    b.classList.toggle('has-deg', r > 0);
  };
  const pops = [['#b-layers', '#layers'], ['#b-colors', '#colors']].filter(q => $(q[0])), popUp = id => pops.forEach(([b, p]) => { const show = p === id && $(p).hidden; $(p).hidden = !show; $(b).setAttribute('aria-expanded', show); });
  pops.forEach(([b, p]) => on(b, 'click', () => popUp(p)));
  on('#layers', 'change', e => { if (e.target.dataset.layer) setFeature(e.target.dataset.layer, e.target.checked); });
  on('#colors', 'change', e => { world.doc.ink = e.target.value; setInk(e.target.value); if (!$('#dun').hidden) { paintDungeon(); dunDraw(); } const p = world.byId.get(map.sel); if (p && !$('#info').hidden) openPoi(p, true); if (!PLAYER) stash(); });
  on('#b-png', 'click', () => { map.c.toBlob(b => download(b, fileName(world.doc.title) + ' map.png')); });
  on('#find', 'input', e => find(e.target.value)); on('#find', 'keydown', e => { if (e.key === 'Enter') { const b = $('#found button'); if (b) b.click(); } if (e.key === 'Escape') { e.target.value = ''; find(''); } });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.find')) $('#found').hidden = true; if (!e.target.closest('#tools')) popUp(null); if (!e.target.closest('#menu')) $('#menu').hidden = true; dropsShut(e.target); });
  document.addEventListener('click', e => { if (e.target.closest('.drop-in button')) dropsShut(); });
  document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('.drop') && d.open) d.classList.toggle('to-right', d.getBoundingClientRect().right < 270); }, true);
  wireDungeon(); addEventListener('resize', () => { if (!$('#dun').hidden) fitDungeon(); });
  addEventListener('keydown', e => { if ((e.key === 'n' || e.key === 'N') && dun && dun.init && feat('initiative') && !$('#dun').hidden && !$('#dlg').open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { initStep(1); return; }
  if (e.key === 'Escape' && !$('#dlg').open && dropsShut()) return;
  if (e.key === 'Escape' && !$('#dlg').open) { if (!$('#dun').hidden) { if (dun && dun.aim) { dun.sel.clear(); aimStop(); } else if (dun && (dun.held || dun.sel && dun.sel.size)) { dun.held = null; dun.sel.clear(); dunDraw(); } else closeDungeon(); } else if (map.brush) { map.brush.cancel(); mistTool ? setMistTool(null) : terr ? setPaint('move') : setTool('move'); } else if (map.mode || map.trip) endPick(); else if (!$('#info').hidden) closeInfo(); } if ((e.ctrlKey || e.metaKey) && !PLAYER) { if (e.key === 's') { e.preventDefault(); save(); } if (e.key === 'z' && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); undo(); } } });
  if (PLAYER) return;
  on('#b-world', 'click', () => toggleForge()); on('#b-add', 'click', addPlace); on('#b-party', 'click', () => partyOpen() ? closeInfo() : openParty()); on('#b-undo', 'click', undo); on('#b-save', 'click', save); on('#b-upd', 'click', updDialog); on('#b-share', 'click', share); on('#b-present', 'click', openPresenter); on('#b-plan', 'click', planOpen); on('#b-set', 'click', openSettings); on('#b-open', 'click', () => $('#file').click());
  on('#file', 'change', e => { const f = e.target.files[0]; if (f) f.text().then(openText); e.target.value = ''; });
  addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) f.text().then(openText); });
  on('#title', 'change', e => change(d => { d.title = e.target.value.trim() || d.title; d.titled = true; syncTitle(); drawRealms(); if (d.realm) drawForge(); }, { light: true, soft: true }));
  const F = $('#forge'); F.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (guildClick(b) || realmClick(b) || facClick(b) || terClick(b)) return; if (b.hasAttribute('data-x')) toggleForge(false); if (b.id === 'b-suit') suitLand(); if (b.dataset.theme) { setMood(b.dataset.theme); $$('[data-theme]', F).forEach(q => q.setAttribute('aria-checked', q === b)); } const roll = () => { const r = Math.random; return SEEDS[(r() * SEEDS.length) | 0] + ' ' + ((r() * 900 + 100) | 0); }; if (b.id === 'b-dice') { const s = roll(); $('#s-seed').value = s; setParam('seed', s); } if (b.id === 'b-build') { clearTimeout(setParam.t); if (!pend) { if (edited() && !b.dataset.sure) { b.dataset.sure = 1; $('#stale').hidden = false; b.textContent = 'Yes, make a new world'; return; } pend = { ...world.doc.params, seed: roll() }; } rebuild(); } });
  F.addEventListener('input', e => { if (terr && e.target.dataset.tsize != null) { terr.size = +e.target.value; map.dirty = true; } if (e.target.dataset.facs === 'size') facChange(e.target); });
  F.addEventListener('change', e => { const t = e.target; if (facChange(t) || t.dataset.tsize != null) return; if (t.dataset.p) setParam(t.dataset.p, +t.value); if (t.id === 's-shape') setParam('landmass', t.value); if (t.id === 's-seed') setParam('seed', t.value.trim() || 'Aldermoor'); if (t.id === 's-names') setParam('names', t.value.split('\n').map(s => s.trim()).filter(Boolean)); });
  if (MODE === 'gm') addEventListener('beforeunload', e => { if (dirtyDoc) e.preventDefault(); });
}
// the players' screen loads each new version of the world through this, staying in the same realm and view
function loadShared(doc, realm) {
  busy(() => { const v = map && { x: map.x, y: map.y, s: map.s }; setInk(doc.ink || 'white'); world = openDoc(doc); root = world.doc; const there = realm && docOf(root, realm); if (there && there !== root) { world = finishWorld({ doc: there, T: world.T }); setInk(there.ink || 'white'); } show(true); if (v) Object.assign(map, v); map.dirty = true; }, 'Updating the map');
}
window.realmwright = { load: loadShared, setParty: takeParty, partyFor, placeParty, sendParty, setOff, travel, openParty, setMist: on => change(() => { on ? root.mist = true : delete root.mist; }, { light: true, soft: true }), roadBridges, setTime: h => showTime(h), setSeason: k => showSeason(k), setSky: k => showSky(k, false), skyNext, skyOdds, skyClimate, setFeatures: l => setFeatures(knownOff(l)), feat, get world() { return world; }, get map() { return map; }, get root() { return root; }, get dun() { return dun; }, goRealm, finishTerrain, genDungeon, siteOf, shoreAt, lootParse, recapText, soulOf, whoIs, talkDialog, handFill, handHtml, handDialog, handShow, handHide, journalDialog, stashDialog, openShop, findShop, fameAdd, fameAt, whoHunts, boardOf, trouble, tell, Sound, VOICES, SOUNDSCAPES, soundMix, elevHere, routeNet, INSIDE_PLANS, planOf, getCity, openDungeon, playerDoc, shareHtml };   // for tinkering in the browser console
start(); setTimeout(boostAsk, 2500);
