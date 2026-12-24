// ---------- the weather over towns: chosen beside the season and the hour, and falling over the map once a town is close enough to walk in ----------
// Encounters outdoors keep their own weather, under View beside the encounter map
// "Changing with the place" moves on by itself every few minutes, one step at a time, by the climate, season, hour, height and sea where the party is
let SKYKEY = 'clear', skyShown = 'clear', skyLevel = 1;           // what the weather is, what is drawn right now, and how strongly while one gives way to the next
const SKY_AUTO = 'auto', SKY_FADE = 9000, skyHtml = () => `<label id="weather" data-feat="weather"><b>Weather</b><select aria-label="Weather in towns" title="The weather over towns. Come close to one to see it">${Object.entries(WEATHERS).map(([k, w]) => `<option value="${k}">${w.name}</option>`).join('')}${PLAYER ? '' : `<option value="${SKY_AUTO}">Changing with the place</option>`}</select></label>`;
const skyIsAuto = () => !!root && root.sky === SKY_AUTO && feat('weather');
function showSky(k, now = true) {
  const s = $('#weather select'), auto = k === SKY_AUTO; if (auto) k = root.skyIs; const was = SKYKEY; SKYKEY = WEATHERS[k] && feat('weather') ? k : 'clear';
  if (s) { const o = $(`option[value=${SKY_AUTO}]`, s); if (o) o.textContent = auto ? `Changing: ${WEATHERS[SKYKEY].name}` : 'Changing with the place'; s.value = auto && o ? SKY_AUTO : SKYKEY; if (auto && !PLAYER) s.title = skyWhy(); else s.title = 'The weather over towns. Come close to one to see it'; }
  if (now || matchMedia('(prefers-reduced-motion: reduce)').matches) { skyShown = SKYKEY; skyLevel = 1; } else if (was !== SKYKEY) skyFade(); if (SKYKEY !== 'clear') skyRun(); if (!PLAYER) skyTick();
}
// the old weather thins out before the new one comes
function skyFade() { clearInterval(skyFade.t); let t0 = performance.now(); skyFade.t = setInterval(() => { const d = performance.now() - t0; t0 += d; if (skyShown !== SKYKEY) { skyLevel -= d / SKY_FADE; if (skyLevel <= 0 || skyShown === 'clear') { skyLevel = 0; skyShown = SKYKEY; } } else { skyLevel = Math.min(1, skyLevel + d / SKY_FADE); if (skyLevel === 1) clearInterval(skyFade.t); } }, 120); }
function wireSky() { const s = $('#weather select'); if (s) s.addEventListener('change', () => { skyTo(s.value, true); if (!PLAYER) stash(); }); }
function skyTo(k, own) { if (k === 'clear') delete root.sky; else root.sky = k; if (k === SKY_AUTO) { skyTick.next = 0; root.skyIs = SKYKEY; } else delete root.skyIs; showSky(root.sky, !own || k !== SKY_AUTO); }

// ----- weather that changes by itself. Only the storyteller's copy decides; the others are told -----
// where it is worked out for: the encounter outdoors on the screen, or else the party, or else what the map shows
function skyPlace() { if (dun && dun.D && dun.D.field && !$('#dun').hidden) return [dun.poi.x, dun.poi.y]; const p = root.party; if (p && p.x != null) return [p.x, p.y]; return map.toWorld(map.w / 2, map.h / 2); }
function skyClimate() {
  const T = world.T, [x0, y0] = skyPlace(), x = clamp(x0, 0, WW - 1), y = clamp(y0, 0, WH - 1), i = cellAt(x, y), b = T.biome[i], hour = map.time == null ? NOON : map.time, S = SEASON, sand = b === B.DESERT || b === B.SAVANNA && world.doc.params.theme === 'desert', sea = nearWater(T, x, y, 2.5) ? 1 : 0, high = T.relief[i] === 2 ? 1 : T.relief[i] ? .45 : 0;
  const temp = T.temp[i] + { winter: -.16, spring: -.02, summer: .05, fall: -.05 }[S] - nightAt(hour) * (sand ? .14 : .06), wet = clamp(T.moist[i] + (b === B.SWAMP || b === B.JUNGLE ? .3 : b === B.DESERT ? -.4 : 0) + sea * .1 + { winter: 0, spring: .12, summer: -.06, fall: .1 }[S], .02, 1.2); return { temp, wet, sand, sea, high, hour, cold: snowAt(T, i) > .5 || temp < .27 };
}
// how likely each kind is there and then
function skyOdds(c) {
  const rain = c.wet * 3.4, noon = smooth(12, 16, c.hour) * (1 - smooth(19, 22, c.hour)), o = { clear: 3.4 - c.wet * 1.6, wind: .8 + c.sea * .9 + c.high * .9 + (SEASON === 'fall' ? .4 : 0) };
  if (c.cold) { o.snow = rain; o.blizzard = c.wet * (.35 + c.high * .9 + (SEASON === 'winter' ? .4 : 0)); } else { o.rain = rain * (c.sand ? .3 : 1); o.storm = rain * (c.sand ? .1 : .22 + (c.temp > .6 ? noon * .5 : 0) + c.sea * .12); } if (c.sand) o.sand = .8 + noon * .9; return o;
}
const skyWhy = () => { const c = skyClimate(); return `${[c.cold ? 'Cold' : c.temp > .72 ? 'Hot' : 'Mild', c.wet > .6 ? 'wet' : c.wet < .28 ? 'dry' : 'fairly dry', c.sea && 'by the sea', c.high && (c.high > .9 ? 'in the mountains' : 'in the hills')].filter(Boolean).join(', ')} here. It changes by itself every few minutes, and as the hours go by`; };
// it builds up and dies down in steps: a storm comes out of rain, and a blizzard out of snow or wind
const SKY_STEPS = { clear: L('wind|rain|snow|sand'), wind: L('clear|rain|storm|snow|blizzard|sand'), rain: L('clear|wind|storm|snow'), storm: L('rain|wind'), snow: L('clear|wind|blizzard|rain'), blizzard: L('snow|wind'), sand: L('wind|clear') };
function skyNext(rnd = Math.random) { const o = skyOdds(skyClimate()), fits = o[SKYKEY] > 0, l = (fits ? [...SKY_STEPS[SKYKEY], SKYKEY] : Object.keys(o)).filter(k => o[k] > 0); let n = rnd() * l.reduce((s, k) => s + o[k], 0); for (const k of l) if ((n -= o[k]) <= 0) return k; return l[0] || 'clear'; }
// a look every few seconds: every 4 to 9 minutes, or once two hours have gone by in the world, or as soon as it does not belong where they are now
function skyTick() {
  clearTimeout(skyTick.t); if (PLAYER || !skyIsAuto()) return; skyTick.t = setTimeout(skyTick, 5000); if (!world || !map || !map.world || building) return; const now = performance.now(), h = map.time == null ? NOON : map.time, gone = Math.abs(h - (skyTick.hour == null ? h : skyTick.hour)), odds = skyOdds(skyClimate());
  if (skyTick.hour == null) skyTick.hour = h; if (skyTick.next && now < skyTick.next && Math.min(gone, 24 - gone) < 2 && odds[SKYKEY] > 0) return; skyTick.next = now + (4 + Math.random() * 5) * 60000; skyTick.hour = h; const k = skyNext(); if (k === SKYKEY && root.skyIs === k) return; root.skyIs = k; showSky(SKY_AUTO, false); stash(); if (dun && !$('#dun').hidden) dunDraw();
}
// how much of it shows from this high up: none over the open world, all of it over the streets
const skyNear = () => map && map.s ? smooth(26, 60, map.s) : 0, skyBits = Array.from({ length: 620 }, (_, i) => [0, 1, 2, 3].map(k => hash01(907, i, k)));
function skyRun() { if (skyRun.on) return; skyRun.on = true; requestAnimationFrame(skyFrame); }
function skyFrame(t) {
  let c = $('#skyfall'); const K = WEATHERS[skyShown], near = skyNear() * skyLevel, hid = !$('#dun').hidden || near < .01 || document.hidden; if (SKYKEY === 'clear' && skyShown === 'clear') { skyRun.on = false; if (c) c.remove(); return; } requestAnimationFrame(skyFrame); if (hid || skyShown === 'clear') { if (c) c.hidden = true; return; }
  if (!c) { c = document.createElement('canvas'); c.id = 'skyfall'; c.setAttribute('aria-hidden', 'true'); $('#map').after(c); } const still = matchMedia('(prefers-reduced-motion: reduce)').matches, W = innerWidth, H = innerHeight, sig = [skyShown, W, H, INK.ink, near].join(); if (!c.hidden && (still && c.sig === sig || t - (c.at || 0) < (LITE ? 60 : 30))) return; c.sig = sig; c.at = t; c.hidden = false; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const g = c.getContext('2d'), dark = INK.dark, flat = !INK.ground, s = still ? 3 : t / 1000, wind = K.wind || 1, few = (LITE ? .5 : 1) * clamp(W * H / 9e5, .45, 1.4) * near, some = n => skyBits.slice(0, Math.round(skyBits.length * Math.min(1, n * few))), wrap = (v, m) => ((v % m) + m) % m; g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
  const wash = (col, a) => { g.globalAlpha = a * near; g.fillStyle = col; g.fillRect(0, 0, W, H); }; if (K.dim) wash(dark ? '#000' : '#26303c', K.dim * 1.2); if (K.white) wash(dark ? INK.ink : '#ffffff', K.white * .8); if (K.sand) wash(flat ? INK.ink : dark ? '#6b5a3a' : '#d6b273', (.26 + Math.sin(s * 1.1) * .05) * (flat ? .22 : 1));
  if (K.rain) { const lean = .1 + (wind - 1) * .22; g.strokeStyle = flat || dark ? INK.ink : '#3f5f82'; g.lineWidth = 1.5; g.globalAlpha = (flat ? .4 : .55) * near; g.beginPath(); for (const [a, b, q, p] of some(.42 * K.rain)) { const y = wrap(b * H + s * (620 + 260 * q), H + 60) - 30, x = wrap(a * W + p * 90 + y * lean * -1, W + 40) - 20, l = 15 + 15 * q; g.moveTo(x, y); g.lineTo(x + l * lean, y - l); } g.stroke(); g.lineWidth = 1.2; for (const [a, b, q, p] of some(.12 * K.rain)) { const f = (s * 1.4 + p) % 1, n = Math.floor(s * 1.4 + p) * .618; g.globalAlpha = Math.sin(f * Math.PI) * .45 * near; g.beginPath(); g.ellipse((a + n) % 1 * W, (b + n * q) % 1 * H, 2 + f * 8, 1 + f * 4.5, 0, 0, 7); g.stroke(); } }
  if (K.snow) { const blow = wind > 1.5 ? 210 : 9; g.fillStyle = dark ? INK.ink : '#ffffff'; g.strokeStyle = flat ? INK.ink : 'rgb(80 100 130)'; g.lineWidth = .8; for (const [a, b, q, p] of some(.42 * K.snow)) { g.globalAlpha = (.65 + .35 * q) * near; g.beginPath(); g.arc(wrap(a * W + s * blow * (.7 + .6 * q) + Math.sin(s * 1.2 + p * 6.3) * 12, W + 20) - 10, wrap(b * H + s * (38 + 45 * q) * (wind > 1.5 ? 2 : 1), H + 20) - 10, 1.6 + q * 2.2, 0, 7); g.fill(); g.stroke(); } }
  if (K.sand) { g.strokeStyle = flat || dark ? INK.ink : '#8d672a'; g.lineWidth = 1.4; g.globalAlpha = .4 * near; g.beginPath(); for (const [a, b, q, p] of some(.5)) { const x = wrap(a * W + s * (460 + 330 * q), W + 80) - 40, y = b * H + Math.sin(s * 2 + p * 6.3) * 9; g.moveTo(x - 10 - q * 24, y); g.lineTo(x, y); } g.stroke(); }
  if (K.wind) { g.strokeStyle = flat || dark ? INK.ink : '#ffffff'; g.lineWidth = 1.8; for (const [a, b, q, p] of some(.022 * wind)) { const f = (s * .4 + p) % 1, n = Math.floor(s * .4 + p) * .618, x = ((a + n) % 1 * 1.2 - .2) * W + f * 190, y = (b + n * q) % 1 * H, l = 60 + 70 * q; g.globalAlpha = Math.sin(f * Math.PI) * (flat ? .45 : .8) * near; g.beginPath(); g.moveTo(x - l, y + 5); g.bezierCurveTo(x - l * .6, y - 5, x - l * .3, y + 4, x, y); g.arc(x, y - 9, 9, Math.PI / 2, -Math.PI * .8, true); g.stroke(); } }
  g.globalAlpha = 1;
}
