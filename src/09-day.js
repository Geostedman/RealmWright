// ---------- time of day: the light over the world, and the lamps people put against the dark ----------
const NOON = 12;
// the colour of daylight by the hour, and how the same hour looks on the slider
const SKY = [[0, [58, 70, 124], '#10131f'], [4.6, [58, 70, 124], '#1b2036'], [5.8, [150, 116, 146], '#a4532f'], [6.8, [255, 188, 140], '#f08c3a'], [8.2, [255, 236, 204], '#f6d04d'], [10, [255, 255, 255], '#5bb4e5'], [15, [255, 255, 255], '#4aa6de'], [16.8, [255, 234, 190], '#f6d04d'], [18.2, [255, 180, 118], '#f08c3a'], [19.4, [222, 118, 116], '#c8362e'], [20.6, [112, 90, 146], '#4a2438'], [22, [58, 70, 124], '#1b2036'], [24, [58, 70, 124], '#10131f']];
function skyAt(h) {
  h = clamp(h, 0, 24); let i = 1; while (i < SKY.length - 1 && SKY[i][0] < h) i++; const a = SKY[i - 1], b = SKY[i], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1);
  return a[1].map((c, k) => Math.round(lerp(c, b[1][k], t)));
}
const nightAt = h => Math.max(1 - smooth(4.8, 7, h), smooth(18, 20.6, h));
const clockText = h => { const m = Math.round(h * 4) * 15 % 1440, H = Math.floor(m / 60); return `${H % 12 || 12}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; };
const partOfDay = h => h < 5 || h >= 21 ? 'night' : h < 7.5 ? 'dawn' : h < 11.5 ? 'morning' : h < 13.5 ? 'midday' : h < 17 ? 'afternoon' : h < 19.5 ? 'sunset' : 'dusk';
const LAMPS = { camp: '255,150,60', lighthouse: '255,226,150', portal: '180,140,255', tower: '255,214,130', temple: '255,206,120', lair: '255,110,60' };

// Laid over the land and under the names. The dark is painted on a small canvas with holes of lamplight in it, then multiplied over the map
let dayCanvas = null;
function drawDaylight(v, g) {
  const h = v.time == null ? NOON : v.time, sky = skyAt(h); if (sky.every(c => c > 253)) return;
  const n = nightAt(h), q = .5, W = Math.ceil(v.w * q), H = Math.ceil(v.h * q), s = v.s, low = v.tilt > .01 ? Math.cos(v.tilt * Math.PI / 180) : 1;
  const c = dayCanvas = dayCanvas || document.createElement('canvas'); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const d = c.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.fillStyle = `rgb(${INK.dark ? sky.map(k => Math.round(lerp(k, 255, .35))) : sky})`; d.fillRect(0, 0, W, H); d.setTransform(q, 0, 0, q, 0, 0);
  const lamps = []; let beams = [];
  if (n > .02) {
    const lamp = (x, y, r, rgb, a) => { if (s > 60 && v.tilt > .01) { if (behindView(v, x, y)) return; r = Math.max(Math.min(r, 9), r * farOff(v, x, y)); } const p = v.toScreen(x, y); if (p[0] > -r && p[1] > -r && p[0] < v.w + r && p[1] < v.h + r) lamps.push([p[0], p[1], r, rgb, a * n]); };
    for (const t of v.world.doc.pois) {
      if (t.ruined || gone(t) || t.secret && v.viewer || veiled(t)) continue; const T = TOWN_KINDS[t.kind];
      if (T) {
        const R = T.r * s; lamp(t.x, t.y, Math.max([26, 20, 14, 9][T.rank], R * 1.5), '255,190,104', R > 120 ? lerp(.5, .16, clamp((s - 500) / 900, 0, 1)) : .8);   // close by, the windows and street lamps do it
        if (s > 300 && dist(t.x, t.y, v.x, v.y) * s < Math.max(v.w, v.h) + R * 1.5) { const C = cityIf(v, v.world, t) || NO_CITY; for (const k of C.shops) lamp(t.x + k.at[0], t.y + k.at[1], .055 * s, '255,196,110', lerp(.75, .42, clamp((s - 900) / 2500, 0, 1))); for (const k of C.marks) lamp(t.x + k.m[0], t.y + k.m[1], .1 * s, '255,196,110', .6); }
      } else if (LAMPS[t.kind] && s > .9) {
        const big = t.kind === 'lighthouse'; lamp(t.x, t.y, Math.max(big ? 16 : 9, (big ? .3 : .17) * s), LAMPS[t.kind], .95);
        if (big) { const up = s * (v.tilt > .01 ? Math.sin(v.tilt * Math.PI / 180) : SOLID_LEAN) * .14, p = v.toScreen(t.x, t.y), L = Math.max(46, Math.min(1.1 * s, 900)); if (p[0] > -L && p[1] > -L && p[0] < v.w + L && p[1] < v.h + L) beams.push([p[0], p[1] - (s > SOLID_SITE ? up : 0), L, h * 1.7 + t.seed % 63 / 10]); }
      }
    }
    d.globalCompositeOperation = 'lighter';
    const spot = (x, y, r, rgb, a, to) => { const f = to.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, `rgba(${rgb},${a})`); f.addColorStop(.45, `rgba(${rgb},${a * .5})`); f.addColorStop(1, `rgba(${rgb},0)`); to.save(); to.translate(x, y); to.scale(1, low); to.fillStyle = f; to.fillRect(-r, -r, r * 2, r * 2); to.restore(); };
    for (const l of lamps) spot(...l, d); beams.forEach(b => beam(d, b, .8 * n));
  }
  g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, v.w, v.h);
  g.globalCompositeOperation = 'screen'; beams.forEach(b => beam(g, b, .3 * n)); g.restore(); drawLamps(v, g, n, h);
  function beam(to, [x, y, L, a], k) {
    to.save(); to.translate(x, y); to.scale(1, low); const f = to.createRadialGradient(0, 0, 0, 0, 0, L); f.addColorStop(0, `rgba(255,234,170,${k})`); f.addColorStop(1, 'rgba(255,234,170,0)'); to.fillStyle = f;
    for (const t of [a, a + Math.PI]) { to.beginPath(); to.moveTo(0, 0); to.arc(0, 0, L, t - .13, t + .13); to.closePath(); to.fill(); } to.restore();
  }
}

// ----- the slider: drag the sun along the day -----
const dayHtml = () => `<div id="day" data-feat="time" role="group" aria-label="Time of day"><div class="sky" style="background:linear-gradient(90deg,${SKY.map(k => `${k[2]} ${(k[0] / 24 * 100).toFixed(1)}%`).join(',')})"></div><div class="orb" aria-hidden="true"><svg class="sun" viewBox="0 0 40 40" width="36" height="36" stroke-linecap="round"><g stroke-width="5.500" class="edge"><circle cx="20" cy="20" r="8"/>${rays()}</g><g stroke-width="2.600" class="fill"><circle cx="20" cy="20" r="8"/>${rays()}</g></svg><svg class="moon" viewBox="0 0 40 40" width="36" height="36" stroke-linejoin="round"><path d="M25 8a13 13 0 1 0 7 17A11 11 0 0 1 25 8z"/></svg></div><output></output><input type="range" min="0" max="24" step="0.25" value="12" aria-label="Time of day" title="Drag the sun to change the time of day. Double-click for noon."></div>`;
function rays() { return Array.from({ length: 8 }, (_, i) => { const a = i * .7854, c = Math.cos(a), s = Math.sin(a); return `<path d="M${(20 + c * 12.5).toFixed(1)} ${(20 + s * 12.5).toFixed(1)}L${(20 + c * 17).toFixed(1)} ${(20 + s * 17).toFixed(1)}"/>`; }).join(''); }
// show an hour on the map and the slider, without saving it
function showTime(h) {
  h = Number.isFinite(h) && feat('time') ? clamp(h, 0, 24) : NOON; if (map.time !== h) { map.time = h; map.timeT = performance.now(); map.dirty = true; }
  const b = $('#day'); if (!b) return; const i = $('input', b), t = `${clockText(h)}, ${partOfDay(h)}`; i.value = h; i.setAttribute('aria-valuetext', t);
  b.style.setProperty('--at', h / 24); b.classList.toggle('night', h < 5.5 || h > 20); $('output', b).textContent = clockText(h); almanacSay();
}
// the small button they are behind says how things stand
function almanacSay() {
  const e = $('#almanac .now'); if (!e) return; const S = SEASONS[SEASON], h = map ? map.time : NOON, l = [feat('seasons') && S && S.name, feat('weather') && (WEATHERS[SKYKEY] || {}).name, feat('time') && clockText(h)].filter(Boolean), night = h < 5.5 || h > 20; $('#almanac').hidden = !l.length;
  const t = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${night ? '<path d="M15 4a8.500 8.500 0 1 0 5 12A8 8 0 0 1 15 4z"/>' : S ? S.icon : ''}</svg>${l.map((q, i) => i ? q.toLowerCase() : q).join(', ')}`; if (e.dataset.t !== t) { e.dataset.t = t; e.innerHTML = t; }
}
function wireDay() {
  wireSky();
  const i = $('#day input'); if (!i) return; const set = h => { showTime(h); if (h === NOON) delete root.time; else root.time = h; if (!PLAYER) stash(); };
  $('#cal').addEventListener('change', e => { const k = e.target.value; if (k === 'summer') delete root.season; else root.season = k; showSeason(k); if (!PLAYER) stash(); });
  i.addEventListener('input', () => set(+i.value)); i.addEventListener('dblclick', () => set(NOON));
}
