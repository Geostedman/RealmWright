// ---------- death saves: an adventurer at 0 hit points, with three successes and three failures to tick off ----------
// Kept with the adventurer as saves: [successes, failures], until they are back on their feet
const savesOf = h => h && h.hp <= 0 && feat('saves') ? h.saves || [0, 0] : null, heroBy = id => (root.heroes || []).find(h => h.id === id);
const savesSay = s => s[1] > 2 ? 'Dead' : s[0] > 2 ? 'Stable' : '';
// still rolling: they keep their turn in the order, to make the next save
const isDying = t => { const s = t.role === 'hero' && t.dead && savesOf(heroBy(t.hero)); return !!s && !savesSay(s); };
function savesSet(h, k, n) {
  const s = (h.saves || [0, 0]).slice(); s[k] = s[k] === n ? n - 1 : n; change(() => { s[0] || s[1] ? h.saves = s : delete h.saves; }, { light: true, soft: true });
  const say = savesSay(s); if (say) toast(say === 'Dead' ? `${h.name} has died` : `${h.name} is stable`); savesShow();
}
function savesShow() { if (dun && !$('#dun').hidden) { heroPanel(); initPanel(true); dunDraw(); } if (partyOpen()) openParty(); }
// a hit while they are down is a failed save. Says so, or nothing
function savesHurt(l) {
  const out = []; for (const h of l) { const s = savesOf(h); if (!s || savesSay(s) === 'Dead') continue; h.saves = [s[0] > 2 ? 0 : s[0], (s[0] > 2 ? 0 : s[1]) + 1]; out.push(`${h.name} ${h.saves[1] > 2 ? 'has died' : 'fails a death save'}`); } return out.join('. ');
}
function savesHtml(h) {
  const s = savesOf(h); if (!s) return ''; const row = (k, name, mark) => `<span class="pips" role="group" aria-label="${name}">${[1, 2, 3].map(n => `<button type="button" class="${s[k] >= n ? 'on' : ''}" data-save="${esc(h.id)}|${k}|${n}" aria-pressed="${s[k] >= n}" aria-label="${name} ${n}, ${esc(h.name)}" title="${name}">${s[k] >= n ? mark : ''}</button>`).join('')}</span>`;
  return `<div class="saves"><small>${savesSay(s) || 'Death saves'}</small>${row(0, 'Success', '✓')}${row(1, 'Failure', '✕')}</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-save]'); if (!b || PLAYER) return; const [id, k, n] = b.dataset.save.split('|'), h = heroBy(id); if (h) savesSet(h, +k, +n); });
