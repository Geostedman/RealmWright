// ---------- a first visit: make a world, add the party, take a short tour, then a list of things to try ----------
const GUIDE_KEY = 'realmwright.guide';
let guide = null;                                // { done: a set of step names, open, saved } while the list is showing
// [name, what to do, how, the button's action, is it done?, the feature it needs]
const GUIDE = [
  ['town', 'Look inside a town', 'Click a town for its people and shops. Double-click to walk its streets.', () => { const c = guideTown(); if (c) { map.flyTo(c.x, c.y, clamp(map.s, 3, 14)); openPoi(c); } }, () => { const q = !$('#info').hidden && map.sel && world.byId.get(map.sel); return !!q && isTown(q.kind); }],
  ['shape', 'Change the land', 'Move a slider and watch the world redraw.', () => toggleForge(true), () => !$('#forge').hidden],
  ['heroes', 'Add your adventurers', 'They live under Party, where you can edit them any time.', () => { openParty(); heroEdit(null); }, () => !!(root.heroes || []).length, 'heroes'],
  ['trek', 'Put the party on the map', 'Then send them from place to place, and the days pass.', () => openParty(), () => !!root.trek, 'party'],
  ['map', 'Open an encounter map', 'Pick a dungeon or ruin, then press its encounter map button.', () => { const t = root.trek || guideTown() || { x: 0, y: 0 }, q = world.doc.pois.filter(p => PLACE_KINDS[p.kind] && !p.secret && !gone(p)).sort((a, b) => dist(a.x, a.y, t.x, t.y) - dist(b.x, b.y, t.x, t.y))[0]; if (q) { map.flyTo(q.x, q.y, clamp(map.s, 4, 14)); openPoi(q); } }, () => !!dun && !$('#dun').hidden, 'maps'],
  ['save', 'Save your world', 'You get a file to keep, or to open on another computer.', () => $('#b-save').click(), () => guide.saved]
];
const guideTown = () => world.towns.filter(q => !q.ruined && !q.secret).sort((a, b) => TOWN_KINDS[a.kind].rank - TOWN_KINDS[b.kind].rank)[0], guideSteps = () => GUIDE.filter(s => !s[5] || feat(s[5]));
function guideRead() { try { return JSON.parse(localStorage.getItem(GUIDE_KEY)) || {}; } catch { return {}; } }
function guideKeep(off) { try { localStorage.setItem(GUIDE_KEY, JSON.stringify(off ? { off: true } : { done: [...guide.done] })); } catch { /* storage blocked: it shows again next time */ } }
// carry on with the list if it was started and not finished. again: start it over, from Settings
function guideStart(again) {
  if (MODE !== 'app' || guide && !again) return; const was = again ? {} : guideRead(); if (was.off) return;
  guide = { done: new Set(was.done || []), open: innerWidth > 760, saved: false }; guideKeep(); let e = $('#guide'); if (!e) { e = document.createElement('section'); e.id = 'guide'; e.setAttribute('aria-label', 'Getting started'); document.body.append(e); e.addEventListener('click', guideClick); $('#b-save').addEventListener('click', () => { if (guide) guide.saved = true; }); }
  clearInterval(guideStart.t); guideStart.t = setInterval(guideTick, 600); guideDraw();
}
function guideTick() {
  if (!guide || building || !world) return; let news = false; for (const s of guideSteps()) if (!guide.done.has(s[0]) && s[4]()) { guide.done.add(s[0]); news = true; }
  if (!news) return; guideKeep(); if (guideSteps().every(s => guide.done.has(s[0]))) { guideStop(); toast('That is everything to get you going. Have a good game!'); } else guideDraw();
}
function guideStop() { clearInterval(guideStart.t); guideKeep(true); guide = null; const e = $('#guide'); if (e) e.innerHTML = ''; }
function guideDraw() {
  const l = guideSteps(), n = l.filter(s => guide.done.has(s[0])).length, next = l.find(s => !guide.done.has(s[0]));
  $('#guide').innerHTML = guide.open ? `<div class="pop"><div class="row"><h2>Getting started</h2><button class="btn icon bare" data-g="fold" aria-label="Fold away">${svg('minus', 18)}</button></div><ol>${l.map(s => { const d = guide.done.has(s[0]); return `<li class="${d ? 'done' : ''}"><button data-g="${s[0]}"><i aria-hidden="true">${d ? '✓' : ''}</i><span><b>${s[1]}</b>${s === next ? `<small>${byHand(s[2])}</small>` : ''}${d ? '<span class="sr">, done</span>' : ''}</span></button></li>`; }).join('')}</ol><button class="link" data-g="off">Hide this list</button></div>` : `<button class="btn" data-g="fold" aria-expanded="false">Getting started: ${n} of ${l.length}</button>`;
}
function guideClick(e) {
  const b = e.target.closest('[data-g]'); if (!b || !guide) return; const k = b.dataset.g; if (k === 'fold') { guide.open = !guide.open; return guideDraw(); } if (k === 'off') { guideStop(); return toast('Hidden. "Show me around" in Settings brings it back.'); }
  const s = GUIDE.find(q => q[0] === k); if (!s || building) return; if (innerWidth <= 760) { guide.open = false; guideDraw(); } s[3]();
}
// step 1: the world
function welcome() {
  let theme = 'high', made = false; const d = dialog(`<div class="welcome"><p class="step">Step 1 of 3</p><h2>Welcome to Realmwright</h2><p>Let's make a world for your table. What kind of story will you tell? You can change all of this later.</p><div class="moods" role="radiogroup" aria-label="Mood">${Object.values(THEMES).filter(t => !t.mirror).map(t => `<button type="button" role="radio" aria-checked="${t.id === theme}" data-mood="${t.id}"><canvas width="112" height="64" data-art="${t.id}" aria-hidden="true"></canvas><b>${t.name}</b></button>`).join('')}</div><p class="note" role="status">${esc(THEMES[theme].tag)}.</p><label>Name your world<input name="title" maxlength="60" placeholder="Leave empty and one is made up" autocomplete="off"></label></div><div class="end"><button type="button" class="btn" data-file>Open a saved world</button><span class="gap"></span><button type="button" class="btn" data-cancel>Just look around</button><button class="btn solid" value="ok">Make my world</button></div>`, v => {
    const title = v.title.trim(); made = true; busy(() => { world = newDoc({ ...DEFAULT_PARAMS, ...moodLand(theme), theme, seed: SEEDS[Math.random() * SEEDS.length | 0] + ' ' + (Math.random() * 1e6 | 0) }); root = world.doc; if (title) { root.title = title; root.titled = true; } undoStack.length = 0; $('#b-undo').disabled = true; show(); map.home(); stash(); setTimeout(welcomeParty, 60); });
  });
  $$('[data-art]', d).forEach(moodArt); $('.moods', d).onclick = e => { const b = e.target.closest('[data-mood]'); if (!b) return; theme = b.dataset.mood; $$('[data-mood]', d).forEach(q => q.setAttribute('aria-checked', q === b)); $('[role=status]', d).textContent = THEMES[theme].tag + '.'; };
  $('[data-file]', d).onclick = () => { d.close(); $('#file').click(); }; d.addEventListener('close', () => { if (!made) { stash(); guideStart(); } }, { once: true });
}
// step 2: the party
function welcomeParty() {
  if (!feat('heroes')) return tourStart(guideStart); let n = 0; const row = () => { n++; return `<fieldset class="newcomer"><legend>Adventurer ${n}</legend><label class="grow">Name<input name="name${n}" maxlength="40" autocomplete="off"></label><label class="grow">What they are<input name="about${n}" maxlength="60" placeholder="Dwarf cleric, level 3" autocomplete="off"></label><label>Armor class<input name="ac${n}" type="number" min="1" max="40" value="14"></label><label>Hit points<input name="max${n}" type="number" min="1" max="999" value="24"></label></fieldset>`; };
  const d = dialog(`<div class="welcome"><p class="step">Step 2 of 3</p><h2>Who is in the party?</h2><p>Add the players' characters, or skip this and do it later under Party.</p><div class="newcomers">${row()}${row()}</div><button type="button" class="btn small" data-more>${svg('plus', 16)}One more</button></div><div class="end"><button type="button" class="btn" data-cancel>Skip</button><button class="btn solid" value="ok">Continue</button></div>`, v => {
    const l = []; for (let i = 1; i <= n; i++) { const name = v['name' + i].trim(); if (!name) continue; const max = clamp(parseInt(v['max' + i]) || 1, 1, 999); l.push({ id: 'h' + Date.now().toString(36) + i, name, about: v['about' + i].trim() || undefined, ac: clamp(parseInt(v['ac' + i]) || 10, 1, 40), max, hp: max }); }
    if (l.length) change(() => { root.heroes = [...(root.heroes || []), ...l]; }, { light: true, soft: true });
  });
  $('[data-more]', d).onclick = () => { $('.newcomers', d).insertAdjacentHTML('beforeend', row()); $(`[name=name${n}]`, d).focus(); if (n >= 8) $('[data-more]', d).hidden = true; }; $('[name=name1]', d).focus();
  d.addEventListener('close', () => tourStart(guideStart), { once: true });
}
// step 3: a tour that points at the real thing. [title, words, what to point at, what to do first, the feature it needs]
const TOUR = [
  ['This is your world', 'Drag to move around, and scroll or pinch to zoom. Go all the way in and you can walk the streets of every town.', null, () => { closeInfo(); toggleForge(false); map.home(); }],
  ['Towns and places', 'Click a place to see who lives there, what it sells and what is wrong. Double-click to go in. Right-click the map to add something of your own.', '#info', () => { const c = guideTown(); if (c) openPoi(c); }],
  ['The party', 'Your adventurers live here. Edit them, see what they own, put them on the map and send them traveling. The days pass as they go.', '#b-party', () => closeInfo(), 'heroes'],
  ['Encounter maps', 'Dungeons, ruins and even shops have a battle map inside, with your party and the enemies as markers. Click a place like this one and press the encounter map button.', '#info', () => GUIDE.find(s => s[0] === 'map')[3](), 'maps'],
  ['Change anything', 'Under More, Shape world has the land, the moods, the factions and more. Undo is always there if you change your mind.', '#m-more', () => { closeInfo(); map.home(); }],
  ['Keep it and share it', 'Under Players, Share makes a copy for your players, without your secrets. Under More, Save gives you a file with everything in it.', '#m-players, #m-more', () => closeInfo()]
];
let tour = null;
function tourStart(then) {
  if (tour || MODE !== 'app') return; tour = { at: 0, then, list: TOUR.filter(s => !s[4] || feat(s[4])) }; const e = document.createElement('div'); e.id = 'tour'; e.innerHTML = '<div class="ring" aria-hidden="true"></div><section class="pop" role="dialog" aria-modal="true" aria-labelledby="tour-t" tabindex="-1"></section>'; document.body.append(e);
  e.addEventListener('click', ev => { const b = ev.target.closest('[data-t]'); if (b) b.dataset.t === 'end' ? tourEnd() : tourGo(tour.at + +b.dataset.t); }); e.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Escape') return tourEnd(); if (ev.key === 'Tab') { const l = $$('button', e), i = l.indexOf(document.activeElement), k = i + (ev.shiftKey ? -1 : 1); ev.preventDefault(); l[(k + l.length) % l.length].focus(); } });
  addEventListener('resize', tourPlace); clearInterval(tourStart.t); tourStart.t = setInterval(tourPlace, 300); tourGo(0);
}
function tourGo(i) {
  if (i >= tour.list.length) return tourEnd(); tour.at = Math.max(0, i); const s = tour.list[tour.at], n = tour.list.length; if (s[3]) s[3]();
  $('#tour .pop').innerHTML = `<p class="step">${tour.at + 1} of ${n}</p><h2 id="tour-t">${s[0]}</h2><p>${byHand(s[1])}</p><div class="end"><button class="btn" data-t="end">${tour.at === n - 1 ? 'Close' : 'Skip the tour'}</button><span class="gap"></span>${tour.at ? '<button class="btn" data-t="-1">Back</button>' : ''}<button class="btn solid" data-t="1">${tour.at === n - 1 ? 'Start playing' : 'Next'}</button></div>`; tourPlace(); $('#tour [data-t="1"]').focus();
}
// keep the words beside what they are about, and always on the screen
function tourPlace() {
  if (!tour) return; const s = tour.list[tour.at], card = $('#tour .pop'), ring = $('#tour .ring'), l = s[2] ? $$(s[2]).map(e => e.getBoundingClientRect()).filter(r => r.width && r.height) : [], W = innerWidth, H = innerHeight, w = card.offsetWidth, h = card.offsetHeight, G = 16;
  if (!l.length) { ring.style.cssText = `left:${W / 2}px;top:${H / 2}px;width:0;height:0;border:0`; card.style.left = (W - w) / 2 + 'px'; card.style.top = (H - h) / 2 + 'px'; return; }
  const x0 = Math.min(...l.map(r => r.left)) - 5, y0 = Math.min(...l.map(r => r.top)) - 5, x1 = Math.max(...l.map(r => r.right)) + 5, y1 = Math.max(...l.map(r => r.bottom)) + 5; ring.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`;
  const below = y1 + G + h < H, above = y0 - G - h > 0, left = x0 - G - w > 0, right = x1 + G + w < W, tall = y1 - y0 > H * .4; let x = clamp((x0 + x1 - w) / 2, 10, Math.max(10, W - w - 10)), y;
  if ((tall || !below && !above) && (left || right)) { x = left ? x0 - G - w : x1 + G; y = clamp((y0 + y1 - h) / 2, 10, Math.max(10, H - h - 10)); } else y = below ? y1 + G : above ? y0 - G - h : y0 > H * .3 ? 10 : H - h - 10; card.style.left = x + 'px'; card.style.top = y + 'px';
}
function tourEnd() { const then = tour.then; tour = null; clearInterval(tourStart.t); removeEventListener('resize', tourPlace); $('#tour').remove(); closeInfo(); map.home(); map.c.focus({ preventScroll: true }); if (then) then(); }
