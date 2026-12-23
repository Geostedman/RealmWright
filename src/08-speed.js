// ---------- speed: long work in small slices, and lighter drawing on computers that struggle ----------
// Drawing detail: 'auto' starts in full and switches to lighter if the map cannot keep up, which is remembered as 'auto-lite'
const SPEED_KEY = 'realmwright.speed';
let SPEED = 'auto', LITE = false;
function readSpeed() { try { const s = localStorage.getItem(SPEED_KEY); if (['full', 'lite', 'auto-lite'].includes(s)) SPEED = s; } catch { /* storage blocked */ } LITE = SPEED === 'lite' || SPEED === 'auto-lite'; }
function setSpeed(s) {
  SPEED = s; try { s === 'auto' ? localStorage.removeItem(SPEED_KEY) : localStorage.setItem(SPEED_KEY, s); } catch { /* storage blocked: it still holds until the page closes */ }
  const was = LITE; LITE = s === 'lite' || s === 'auto-lite'; pace.length = 0; if (was === LITE || !map) return;
  if (map.t3d) { map.t3d.free(); map.t3d = null; } map.tiles.clear(); map.resize(); map.invalidate(true); if (dun && !$('#dun').hidden) { fitDungeon(); startDunAnim(); }
}
const sharp = () => LITE ? 1 : window.devicePixelRatio || 1;

// Frame times while the map is moving, against what this screen does at rest. A screen that only ever shows 30 frames a second is not slow
const pace = [], calm = []; const middle = l => l.slice().sort((a, b) => a - b)[l.length >> 1];
function watchPace(ms, drew) {
  if (SPEED !== 'auto' || document.hidden || ms > 400) return; const l = drew ? pace : calm; l.push(ms); if (l.length > 60) l.shift();
  if (!drew || pace.length < 60 || calm.length < 20) return; const m = middle(pace); if (m > 30 && m > middle(calm) * 1.6) { setSpeed('auto-lite'); if (!PLAYER) toast('Switched to lighter drawing to keep the map smooth. You can change this in Settings.'); } else pace.length = 30;
}

// Paint missing tiles for up to `ms` milliseconds, picking up where the last frame left off. Says how many were finished.
// need: [distance, x, y, key], nearest first. fresh: is this one done? make: starts one. put: keeps one
function workTiles(v, tag, need, ms, fresh, make, put) {
  const t0 = performance.now(); let made = 0, n = 0; if (v.job && (v.job.tag !== tag || !need.some(q => q[3] === v.job.q[3]))) v.job = null;
  while (v.job || n < need.length) {
    if (!v.job) { const q = need[n++]; if (fresh(q)) continue; v.job = { tag, q, it: make(q) }; }
    let r; try { r = v.job.it.next(); } catch (e) { v.job = null; throw e; }
    if (r.done) { put(v.job.q, r.value); v.job = null; made++; } if (performance.now() - t0 > ms) break;
  }
  return made;
}
