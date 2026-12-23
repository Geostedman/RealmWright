// ---------- fingers: for a storyteller on a tablet ----------
// press and hold does what a right-click does, and two fingers zoom an encounter as they already do the map
let touched = matchMedia('(pointer: coarse)').matches;
const byHand = t => touched ? t.replace(/Right-click(ing)?/g, (_, g) => g ? 'Pressing and holding' : 'Press and hold').replace(/right-click(ing)?/g, (_, g) => g ? 'pressing and holding' : 'press and hold') : t;
function touchStart() {
  const on = new Map(); let hold = null, from = null, two = null, eaten = false, fired = 0; const drop = () => { clearTimeout(hold); hold = null; }, canvas = e => e.target.tagName === 'CANVAS' && e.target.closest('#map, #dun .stage');
  const eat = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !canvas(e)) return; if (!touched) { touched = true; document.body.classList.add('touch'); } on.set(e.pointerId, [e.clientX, e.clientY]); drop(); const t = e.target;
    if (on.size === 1) { from = [e.clientX, e.clientY]; eaten = false; const at = { clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true }; if (!map.brush && !(dun && !$('#dun').hidden && (dun.fogTool || dun.aim))) hold = setTimeout(() => { hold = null; fired = performance.now(); eaten = !!t.closest('#dun'); t.dispatchEvent(new MouseEvent('contextmenu', at)); }, 480); return; }
    if (t.closest('#dun')) { eat(e); if (!eaten) { eaten = true; t.dispatchEvent(new PointerEvent('pointercancel', { pointerId: [...on.keys()][0], bubbles: true })); } two = null; }
  }, true);
  addEventListener('pointermove', e => {
    if (!on.has(e.pointerId)) return; on.set(e.pointerId, [e.clientX, e.clientY]); if (hold && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 9) drop(); if (!eaten) return; eat(e);
    if (on.size === 2 && dun && dun.img) { const [a, b] = [...on.values()], r = $('#dun .stage').getBoundingClientRect(), m = [(a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (two && two.d > 10) { const s = clamp(dun.s * d / two.d, .12, 4), k = s / dun.s; dun.x = m[0] - (two.m[0] - dun.x) * k; dun.y = m[1] - (two.m[1] - dun.y) * k; dun.s = s; dunDraw(); } two = { d, m }; }
  }, true);
  const up = e => { if (!e.isTrusted && e.type === 'pointercancel' || !on.delete(e.pointerId)) return; drop(); two = null; if (eaten) { eat(e); if (!on.size) eaten = false; } }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  // some tablets send a right-click of their own for the same press: one menu is enough
  addEventListener('contextmenu', e => { if (e.isTrusted && canvas(e) && (on.size || performance.now() - fired < 1200)) eat(e); }, true);
  if (touched) document.body.classList.add('touch');
}
