// ---------- seasons: fall, winter, spring and summer change the colors, the trees and how low the snow lies ----------
// snow: land colder than this is white, peaks: mountains get it sooner. sky: how the 3D snowline moves, as [warmth, height]
const SEASONS = {
  fall: { name: 'Fall', icon: '<path d="M6 18C4 9 10 4 20 4c1 10-4 16-14 14zM3 21c2-5 6-9 11-11"/>', snow: .19, peaks: .16, sky: [-.08, -.12], text: 'Leaves turn, and the high peaks get their first snow.' },
  winter: { name: 'Winter', icon: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9 4l3 3 3-3M9 20l3-3 3 3"/>', snow: .5, peaks: .22, sky: [-.34, -.5], text: 'Snow covers the north and comes far down the mountains.' },
  spring: { name: 'Spring', icon: '<circle cx="12" cy="12" r="2.500"/><path d="M12 9.500c-4-7 4-7 0 0zM12 14.500c-4 7 4 7 0 0zM9.500 12c-7-4-7 4 0 0zM14.500 12c7-4 7 4 0 0z"/>', snow: .24, peaks: .18, sky: [-.12, -.18], text: 'Trees blossom. Snow still holds on the mountains.' },
  summer: { name: 'Summer', icon: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M19 5l-1.700 1.700M6.700 17.300L5 19"/>', snow: 0, peaks: 0, sky: [.04, .14], text: 'Green lowlands. Snow only on the highest, coldest peaks.' }
};
let SEASON = 'summer';
GLYPHS.leafgold = GLYPHS.leafred = GLYPHS.bloom = GLYPHS.leafy; GLYPHS.snowpine = GLYPHS.conifer;
Object.assign(FILL_OF, { leafgold: ['turn', 0], leafred: ['turn', 1], bloom: ['turn', 2], snowpine: ['turn', 3] });

// how much snow lies here, 0 to 1. Summer leaves the land as the climate made it
function snowAt(T, i) { const S = SEASONS[SEASON]; if (!S.snow || T.water[i]) return 0; const at = S.snow + (T.relief[i] === 2 ? S.peaks : T.relief[i] ? S.peaks * .4 : 0); return 1 - smooth(at - .07, at + .05, T.temp[i]); }
// the tree that stands here at this time of year. Pines and palms keep their leaves
function seasonTree(k, v, T, i) {
  if (SEASON === 'summer' || k !== 'leafy' && k !== 'conifer') return k; const snow = snowAt(T, i) > .5; if (k === 'conifer') return snow ? 'snowpine' : k;
  if (T.temp[i] > .97) return k; if (SEASON === 'winter') return snow || v % 4 ? 'dead' : k;
  return SEASON === 'fall' ? ['leafgold', 'leafred', 'leafy', 'leafred', 'leafgold'][v % 5] : v % 5 < 2 ? 'bloom' : k;
}
// a palette dressed for the season: the same light and dark as before, leaning toward the season's hues
const seasonInks = new Map();
function seasonInk(base) {
  if (SEASON === 'summer') return base; const key = base.name + SEASON; if (seasonInks.has(key)) return seasonInks.get(key);
  const lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11, lean = (h, to, t) => { const a = rgbOf(h), b = rgbOf(to), k = lum(a) / Math.max(1, lum(b)); return '#' + a.map((c, i) => Math.round(clamp(lerp(c, b[i] * k, t), 0, 255)).toString(16).padStart(2, '0')).join(''); };
  const I = { ...base, name: key }; seasonInks.set(key, I); if (!base.ground) return I;
  // snow, tundra, pine forest, grassland, woodland, jungle, savanna, desert, swamp, strange land
  const [to, ground, leaf, woods, farm] = {
    fall: ['#d98a35', [0, .35, .12, .42, .62, .1, .3, 0, .4, .1], [.8, .1, .15], .62, .35],
    winter: ['#a9b4c0', [0, .4, .4, .62, .6, .25, .35, .12, .5, .25], [.5, .3, .15], .55, .6],
    spring: ['#8fd45c', [0, .3, .25, .5, .45, .2, .4, .05, .35, .1], [.45, .2, .2], .4, .45]
  }[SEASON];
  I.ground = base.ground.map((c, i) => lean(c, to, ground[i])); I.leaf = base.leaf.map((c, i) => lean(c, to, leaf[i])); I.woods = lean(base.woods, to, woods); I.farm = base.farm.map(c => lean(c, to, farm));
  I.turn = [lean(base.leaf[0], '#f0b429', .9), lean(base.leaf[0], '#d9532c', .9), mixCol(lean(base.leaf[0], '#ff9ec4', .95), base.dark ? base.leaf[0] : '#ffd9e8', .45), mixCol(base.ground[0], base.leaf[1], .22)];
  if (SEASON === 'winter') { I.rock = [mixCol(base.rock[0], base.ground[0], .2), mixCol(base.rock[1], base.ground[0], .5)]; I.sea = lean(base.sea, '#7f9fc0', .35); I.shallow = lean(base.shallow, '#b5cbe0', .4); I.river = lean(base.river, '#8fb0d0', .35); I.roofs = base.roofs.map(c => mixCol(c, base.ground[0], .3)); }
  return I;
}
// white over the land, thicker where it is colder. One pixel per terrain cell, like the ground itself
function snowSheet(T) {
  const c = document.createElement('canvas'); c.width = GW; c.height = GH; const g = c.getContext('2d'), im = g.createImageData(GW, GH), w = rgbOf(INK.ground[0]); let any = false;
  for (let i = 0; i < GW * GH; i++) { let q = i; if (T.water[i]) for (const j of [i - 1, i + 1, i - GW, i + GW]) if (j >= 0 && j < GW * GH && !T.water[j]) q = j; const a = snowAt(T, q) * .86; if (a > .01) any = true; for (let k = 0; k < 3; k++) im.data[i * 4 + k] = w[k]; im.data[i * 4 + 3] = a * 255; }
  g.putImageData(im, 0, 0); return any ? c : null;
}

// ----- the calendar -----
const calHtml = () => `<div id="cal" data-feat="seasons" role="radiogroup" aria-label="Season">${Object.entries(SEASONS).map(([k, S]) => `<label title="${S.name}. ${S.text}"><input type="radio" name="season" value="${k}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${S.icon}</svg>${S.name}</label>`).join('')}</div>`;
function showSeason(k) {
  if (!SEASONS[k] || !feat('seasons')) k = 'summer'; if (SEASON !== k) { SEASON = k; setInk(inkKey); } $$('#cal input').forEach(i => i.checked = i.value === k); almanacSay();
}
