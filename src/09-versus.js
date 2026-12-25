// ---------- the opening of a fight: who stands against whom, across the whole screen ----------
// Shown when initiative starts: here, on the players' second window, and on players' phones in an online room.
// Foes the players cannot see are never named.
// foes of one kind stand together, however many groups they act in
const versusKinds = l => { const m = new Map(); for (const o of l) { const q = m.get(o.name); q ? q.n += o.n : m.set(o.name, { ...o }); } return [...m.values()]; };
function versusCast() {
  const I = dun && dun.init; if (!I) return null; const f = dun.fog, lit = id => { const t = dun.tokens.find(q => q.id === id); return !!t && !t.dead && (!f || !!f[Math.floor(t.y) * dun.D.w + Math.floor(t.x)]); };
  const us = I.list.filter(e => e.hero).map(e => { const t = dun.tokens.find(q => q.id === e.ids[0]); return { name: e.name, hero: t && t.hero, n: 1 }; }), them = I.list.filter(e => !e.hero).map(e => ({ name: e.name.replace(/ ×\d+$/, ''), n: e.ids.filter(lit).length })).filter(e => e.n); return { us, them: versusKinds(them) };
}
// a face for the banner. The online version draws the 3D figures instead
function versusFace(o, foe) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), h = o.hero && (root.heroes || []).find(q => q.id === o.hero), said = `${o.name} ${h && h.about || ''}`.toLowerCase(), folk = (said.match(/dragonborn|tortoise|forgeborn|warforged|brass limbs|half-giant|seal-blooded|sea-born|jackal-folk|fox-folk|fire-touched|air-touched|water-touched|earth-touched|crystal-blooded|star-touched|grave-touched|shadow elf|faded human|pixie|dryad|halfling|half-elf|half-orc|dwarf|elf|gnome|goblin|orc|tiefling|satyr|firbolg|troll|skeleton/) || [''])[0]; c.width = c.height = 220;
  if (!foe || folk || /bandit|cultist|raider|pirate|thug|robber|knight|captain|guard|witch|mage|hunter|engineer/.test(said)) { g.fillStyle = INK.paper; g.beginPath(); g.arc(110, 110, 100, 0, 7); g.fill(); drawFace(g, 110, 110, 100, folk || 'human', hashStr(o.name)); } else { g.fillStyle = '#f1e4c8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 120px Palatino,Georgia,serif'; g.fillText(initials(o.name), 110, 116); } return c.toDataURL();
}
// into: where it is put. Gives back a promise for the moment it starts to leave. A tap sends it away early
function versusShow(cast, into, pics) {
  const D = into.ownerDocument, old = into.querySelector('.versus'), e = D.createElement('div'), foes = cast.them.length ? cast.them : [{ name: 'Something unseen', n: 1, dark: 1 }]; if (old) old.remove(); const side = (l, k, foe) => { const some = l.slice(0, l.length > 4 ? 3 : 4), more = l.length - some.length; return `<div class="vside ${k}"><ul>${some.map((o, i) => `<li style="--i:${i}">${o.dark ? '<b class="vq">?</b>' : `<img alt="" src="${pics && pics.get(o) || versusFace(o, foe)}">`}<span>${esc(cap1(o.name))}${o.n > 1 ? ` ×${o.n}` : ''}</span></li>`).join('')}${more > 0 ? `<li style="--i:4"><b class="vq">+${more}</b><span>more</span></li>` : ''}</ul></div>`; };
  e.className = 'versus'; e.setAttribute('role', 'status'); e.innerHTML = `${side(cast.us, 'us', false)}${side(foes, 'them', true)}<strong class="vs" aria-label="against"><span>VS</span></strong>`; into.append(e);
  return new Promise(done => { let over = false; const leave = () => { if (over) return; over = true; e.classList.add('bye'); done(); setTimeout(() => e.remove(), 420); }; e.addEventListener('pointerdown', ev => { ev.preventDefault(); leave(); }); setTimeout(leave, 2700); });
}
function versusStart() {
  const cast = feat('versus') && versusCast(); if (!cast || !cast.us.length) return; const pics = typeof stagePics === 'function' ? stagePics(cast) : null, go = versusShow(cast, document.body, pics); if (typeof stageIntro === 'function') go.then(stageIntro);
  if (pres && !pres.closed) { const s = pres.document.getElementById('screen'); if (s) versusShow(cast, s, pics); }
}
