// ---------- soundscapes: every sound is made here, so there are no files to load ----------
// Each voice is given a place to play into and returns a function that is called often with a stretch of time to fill, or nothing
const SOUND_KEY = 'realmwright.sound';
const Sound = { on: false, vol: .6, scene: 'auto', drums: true, ctx: null, voices: new Map(), t: null };
const noiseOf = (c, soft) => { const k = soft ? 'soft' : 'hard'; c.noises = c.noises || {}; if (c.noises[k]) return c.noises[k]; const b = c.createBuffer(1, c.sampleRate * 5, c.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; d[i] = soft ? (v = (v + .02 * w) / 1.02) * 3.5 : w; } const n = c.sampleRate / 10 | 0; for (let i = 0; i < n; i++) d[i] = d[i] * i / n + d[d.length - n + i] * (1 - i / n); c.noises[k] = b; return b; };   // the end runs into the start, so the loop has no click
const hiss = (c, out, soft, chain) => { const s = c.createBufferSource(); s.buffer = noiseOf(c, soft); s.loop = true; s.loopEnd = 4.9; let n = s; for (const [type, f, q] of chain) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; n.connect(b); n = b; } const g = c.createGain(); n.connect(g); g.connect(out); s.start(0, Math.random() * 4); (out.live = out.live || []).push(s); return { s, g: g.gain, f: n.frequency }; };
const drift = (c, out, param, rate, much) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = rate; g.gain.value = much; o.connect(g); g.connect(param); o.start(); (out.live = out.live || []).push(o); };
// one short note: a tone that may slide, with a quick start and a fading end
const ping = (c, out, t, f0, f1, len, vol, type = 'sine', rise = .004) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02); };
const puff = (c, out, t, len, vol, type, f, q = 1, rise = .003) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseOf(c); b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 4, len + .05); };
const echo = (c, out, time, back) => { const i = c.createGain(), d = c.createDelay(1), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; d.delayTime.value = time; g.gain.value = back; i.connect(out); i.connect(d); d.connect(f); f.connect(g); g.connect(d); g.connect(out); return i; };
// calls fn at random moments, on average every `gap` seconds
const every = (gap, fn) => { let next = null; return (a, b) => { if (next == null) next = a + Math.random() * gap; while (next < b) { if (next >= a) fn(next); next += gap * (.35 + Math.random() * 1.3); } }; };
const all = (...l) => (a, b) => l.forEach(f => f(a, b));
const rnd = (a, b) => a + Math.random() * (b - a);
// people talking at once, too far off to make out: each speaker is a buzz shaped like changing vowels, in short runs of syllables
const talkers = (c, out, n, low) => all(...Array.from({ length: n }, (_, i) => {
  const pitch = (i % 2 ? rnd(165, 220) : rnd(88, 130)) * (low || 1), o = c.createOscillator(), g = c.createGain(), a = c.createBiquadFilter(), b = c.createBiquadFilter(), m = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), lp = c.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.value = pitch; a.type = b.type = 'bandpass'; a.Q.value = 5; b.Q.value = 8; g.gain.value = 0; m.gain.value = .5; lp.type = 'lowpass'; lp.frequency.value = 1700; if (pan.pan) pan.pan.value = rnd(-.8, .8);
  o.connect(a); o.connect(b); a.connect(g); b.connect(m); m.connect(g); g.connect(lp); lp.connect(pan); pan.connect(out); o.start(); (out.live = out.live || []).push(o); let next = null;
  return (t0, t1) => { if (next == null) next = t0 + rnd(0, 3); while (next < t1) { if (next < t0) next = t0; const say = 3 + Math.floor(Math.random() * 9), loud = rnd(.1, .22); for (let k = 0; k < say; k++) { const len = rnd(.1, .22), v = [[600, 1100], [400, 1900], [320, 2200], [480, 900], [350, 700]][Math.floor(Math.random() * 5)]; o.frequency.setTargetAtTime(pitch * rnd(.88, 1.16) * (1 - k / say * .12), next, .04); a.frequency.setTargetAtTime(v[0], next, .03); b.frequency.setTargetAtTime(v[1], next, .03); g.gain.setTargetAtTime(loud * rnd(.5, 1), next, .025); g.gain.setTargetAtTime(0, next + len * .7, .03); next += len; } next += rnd(.3, 3.5); } };
}));
const VOICES = {
  wind: (c, o) => { const h = hiss(c, o, true, [['bandpass', 420, .7]]); h.g.value = .8; drift(c, o, h.g, .09, .45); drift(c, o, h.f, .06, 190); drift(c, o, h.f, .17, 70); },
  gale: (c, o) => { const h = hiss(c, o, true, [['bandpass', 620, 1.1]]); h.g.value = 1.3; drift(c, o, h.g, .13, .7); drift(c, o, h.f, .11, 300); const w = hiss(c, o, false, [['bandpass', 950, 9]]); w.g.value = .06; drift(c, o, w.f, .14, 330); drift(c, o, w.g, .1, .05); },
  rain: (c, o) => { hiss(c, o, false, [['highpass', 900], ['lowpass', 7000]]).g.value = .085; hiss(c, o, true, [['lowpass', 500]]).g.value = .25; return every(.09, t => puff(c, o, t, .03, rnd(.02, .07), 'bandpass', rnd(1800, 5200), 6)); },
  thunder: (c, o) => every(17, t => { const far = Math.random(); for (let k = 0; k < 5; k++) puff(c, o, t + k * rnd(.15, .5), rnd(1.4, 3.2), (1 - far * .6) * rnd(.3, .8), 'lowpass', rnd(70, 180), .7, rnd(.02, .25)); }),
  sea: (c, o) => { const h = hiss(c, o, false, [['lowpass', 900]]); h.g.value = .11; drift(c, o, h.g, .11, .075); drift(c, o, h.f, .11, 420); const k = hiss(c, o, true, [['lowpass', 260]]); k.g.value = .5; drift(c, o, k.g, .083, .25); },
  stream: (c, o) => { const h = hiss(c, o, false, [['bandpass', 1100, .8]]); h.g.value = .07; drift(c, o, h.f, .7, 220); return every(.16, t => { const f = rnd(420, 1150); ping(c, o, t, f, f * rnd(1.2, 1.8), rnd(.04, .1), rnd(.012, .035)); }); },
  fire: (c, o) => { const h = hiss(c, o, true, [['lowpass', 380]]); h.g.value = .34; drift(c, o, h.g, .6, .09); return all(every(.13, t => puff(c, o, t, rnd(.008, .03), rnd(.05, .2), 'bandpass', rnd(1200, 4500), 2)), every(2.2, t => puff(c, o, t, .07, .35, 'bandpass', rnd(600, 1400), 1.5))); },
  drips: (c, o) => { const e = echo(c, o, .33, .42); return all(every(1.7, t => { const f = rnd(700, 1700); ping(c, e, t, f, f * 1.7, .07, rnd(.1, .3)); }), every(6, t => { const f = rnd(420, 700); for (let k = 0; k < 3; k++) ping(c, e, t + k * .16, f, f * 1.5, .09, .16); })); },
  deep: (c, o) => { const h = hiss(c, o, true, [['lowpass', 150]]); h.g.value = 1; drift(c, o, h.g, .05, .4); const e = echo(c, o, .45, .5); return every(19, t => { const f = rnd(52, 88); ping(c, e, t, f, f * .82, rnd(3, 5), .28, 'sine', 1.2); }); },
  chatter: (c, o) => talkers(c, o, 9),
  crowd: (c, o) => { hiss(c, o, false, [['bandpass', 640, .8]]).g.value = .022; return all(talkers(c, o, 13), every(9, t => { const f = rnd(320, 520); ping(c, o, t, f, f * 1.25, .35, .05, 'triangle', .05); })); },
  mugs: (c, o) => all(every(3.4, t => { const f = rnd(1700, 3100); for (const k of [1, 1.52, 2.31]) ping(c, o, t, f * k, f * k * .995, rnd(.12, .3), .035 / k); }), every(6, t => puff(c, o, t, .09, .2, 'lowpass', 240)), every(11, t => { for (let k = 0; k < 4; k++) puff(c, o, t + k * .4, .06, .1, 'lowpass', 400); })),
  hammer: (c, o) => { const e = echo(c, o, .17, .2); return every(7, t => { const n = 3 + Math.floor(Math.random() * 5); for (let k = 0; k < n; k++) { const a = t + k * .62, v = rnd(.09, .16); for (const m of [1, 2.76, 5.4]) ping(c, e, a, 860 * m, 855 * m, .5 / Math.sqrt(m), v / m); puff(c, e, a, .02, .15, 'highpass', 2500); } }); },
  hymn: (c, o) => { const e = echo(c, o, .52, .45); return all(every(7, t => { const r = [98, 110, 87.3, 130.8][Math.floor(Math.random() * 4)]; for (const k of [1, 1.5, 2, 3]) for (const d of [-.6, .6]) ping(c, e, t, r * k + d, r * k + d, 7, .05 / Math.sqrt(k), 'triangle', 2.4); }), every(26, t => { for (const [k, v] of [[1, .14], [2.4, .07], [3.9, .03]]) ping(c, e, t, 220 * k, 219 * k, 4, v); })); },
  birds: (c, o) => all(...[0, 1, 2].map(() => { const base = rnd(2200, 4300), kind = Math.random(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = rnd(-.9, .9); p.connect(o); return every(rnd(4, 8), t => { const n = 2 + Math.floor(Math.random() * 5); for (let k = 0; k < n; k++) { const f = base * rnd(.92, 1.1); ping(c, p, t + k * (kind < .5 ? .11 : .2), f, f * (kind < .5 ? 1.3 : .72), kind < .5 ? .07 : .14, rnd(.02, .055), 'sine', .012); } }); })),
  jungle: (c, o) => all(every(1.1, t => { const f = rnd(1300, 3600); for (let k = 0; k < 3; k++) ping(c, o, t + k * .09, f, f * rnd(.7, 1.4), .08, .03, 'triangle', .01); }), every(9, t => { for (let k = 0; k < 6; k++) ping(c, o, t + k * .19, 420 + k * 45, 640 + k * 45, .15, .07, 'triangle', .03); })),
  crickets: (c, o) => all(...[0, 1, 2].map(i => { const f = 3900 + i * 420; return every(1.1 + i * .3, t => { for (let k = 0; k < 4; k++) ping(c, o, t + k * .055, f, f, .04, .022, 'sine', .01); }); }), every(21, t => { for (const [d, l] of [[0, .3], [.55, .16], [.75, .5]]) ping(c, o, t + d, 390, 350, l, .09, 'sine', .06); })),
  frogs: (c, o) => every(1.3, t => { const f = rnd(110, 190); for (let k = 0; k < 7; k++) ping(c, o, t + k * .035, f, f * .8, .04, .09, 'square', .006); }),
  gulls: (c, o) => every(9, t => { const n = 2 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) ping(c, o, t + k * .42, rnd(1250, 1500), 820, .34, .045, 'triangle', .05); }),
  hum: (c, o) => { for (const f of [110, 164.8, 220.7]) { const s = c.createOscillator(), g = c.createGain(); s.frequency.value = f; g.gain.value = .05; s.connect(g); g.connect(o); s.start(); o.live = (o.live || []).concat(s); drift(c, o, g.gain, rnd(.07, .2), .035); } const e = echo(c, o, .4, .5); return every(3.5, t => { const f = [880, 1108.7, 1318.5, 1760][Math.floor(Math.random() * 4)]; ping(c, e, t, f, f, 1.6, .04, 'sine', .02); }); },
  works: (c, o) => { let next = null; return (a, b) => { if (next == null) next = a; while (next < b) { if (next >= a) { puff(c, o, next, .07, .22, 'lowpass', 500); puff(c, o, next + .45, .28, .06, 'highpass', 2600, 1, .05); ping(c, o, next + .9, 190, 120, .12, .14); } next += 1.35; } }; },
  drums: (c, o) => {
    // 2 bars of 8 at 104 beats a minute: d is the big drum, t the small one, r the rim. Every fourth time round there is a roll
    let next = null, n = 0; const beat = 60 / 104 / 2, bars = ['D..dD.d.', 'D.tdD.tt', 'D..dD.d.', 'DtdtDttt'], e = echo(c, o, .09, .18);
    const big = (t, v) => { ping(c, e, t, 118, 44, .55, .85 * v, 'sine', .003); puff(c, e, t, .05, .3 * v, 'lowpass', 900); }, small = (t, v) => { ping(c, e, t, 210, 105, .2, .4 * v, 'sine', .002); puff(c, e, t, .04, .16 * v, 'bandpass', 1500); };
    return (a, b) => { if (next == null) next = a + .1; while (next < b) { if (next >= a) { const k = bars[(n >> 3) % 4][n % 8]; if (k === 'D') big(next, 1); if (k === 'd') big(next, .55); if (k === 't') small(next, rnd(.7, 1)); if (n % 4 === 2) puff(c, e, next, .03, .05, 'highpass', 4000); } next += beat; n++; } };
  }
};
// how much to turn each voice up or down, so that they sit well together
const LEVEL = { chatter: 4, crowd: 2.6, birds: 3, crickets: 3, gulls: 3, jungle: 3, frogs: 2.4, mugs: 2.4, stream: 2.4, works: 2.4, thunder: 5, hammer: 1.3, hymn: 1.5, deep: .45, drips: 1.3, sea: .8 };
const SOUNDSCAPES = {
  tavern: ['Tavern', { chatter: 1, mugs: 1, fire: .7 }], market: ['Market or crowd', { crowd: 1, mugs: .3 }], smith: ['Smithy', { hammer: 1, fire: 1 }], works: ['Workshop', { works: 1, hammer: .3 }], temple: ['Temple', { hymn: 1 }], quiet: ['Quiet room', { fire: .8 }],
  dungeon: ['Dungeon', { drips: 1, deep: .8 }], cave: ['Cave', { drips: 1, deep: .6, stream: .35 }], forest: ['Forest', { birds: 1, wind: .3 }], jungle: ['Jungle', { jungle: 1, birds: .4 }], swamp: ['Swamp', { frogs: 1, crickets: .5 }], night: ['Night', { crickets: 1, wind: .2 }], plain: ['Open country', { wind: .5, birds: .5 }],
  desert: ['Desert or mountain wind', { wind: 1 }], blizzard: ['Blizzard', { gale: 1 }], rain: ['Rain', { rain: 1 }], storm: ['Thunderstorm', { rain: 1.3, thunder: 1, gale: .4 }], sea: ['Sea', { sea: 1, gulls: .7 }], river: ['River', { stream: 1, birds: .4 }], camp: ['Campfire at night', { fire: 1, crickets: .8 }], magic: ['Strange magic', { hum: 1, wind: .2 }]
};
const PLAN_SCENE = { tavern: 'tavern', cafe: 'tavern', guild: 'tavern', market: 'market', arena: 'market', stage: 'market', civic: 'market', castle: 'quiet', smith: 'smith', works: 'works', workshop: 'works', mill: 'works', still: 'works', ship: 'works', temple: 'temple', chapel: 'temple', shrine: 'temple', undertaker: 'temple', mystic: 'magic', crystals: 'magic', prison: 'dungeon' };
// the country round a spot, by day or night and in season
function landSound(x, y) {
  const T = world.T, b = T.biome[cellAt(x, y)], h = map.time, dark = h < 5.5 || h > 20.5, cold = SEASON === 'winter' || b === B.SNOW || b === B.TUNDRA, m = {};
  if (b === B.DESERT || T.relief[cellAt(x, y)] === 2 || cold) m.wind = cold ? .9 : .8; else m.wind = .3;
  if (b === B.SWAMP && !cold) m.frogs = .8; if (b === B.SPECIAL) m.hum = .6; if (dark && !cold && b !== B.DESERT) m.crickets = .8; else if (!dark && !cold) { if (b === B.JUNGLE) m.jungle = 1; else if (b === B.FOREST || b === B.TAIGA) m.birds = 1; else if (b === B.GRASS || b === B.SAVANNA) m.birds = .5; } return m;
}
// what should be heard now
// what the weather adds, and what it hushes
const skySound = (m, w) => { const add = (m, o) => { for (const q in o) m[q] = Math.max(m[q] || 0, o[q]); }; if (w !== 'clear') { delete m.birds; delete m.jungle; delete m.gulls; if (w !== 'wind') delete m.crickets; add(m, { wind: { wind: .9 }, rain: { rain: 1 }, storm: SOUNDSCAPES.storm[1], snow: { wind: .5 }, blizzard: { gale: 1 }, sand: { gale: .9 } }[w] || {}); } };
function soundMix() {
  const add = (m, o, k = 1) => { for (const q in o) m[q] = Math.max(m[q] || 0, o[q] * k); return m; }, here = dun && !$('#dun').hidden; let m = {};
  if (Sound.scene !== 'auto') m = { ...SOUNDSCAPES[Sound.scene][1] };
  else if (here) {
    const D = dun.D, p = dun.poi, wet = dun.img && dun.img.anim ? dun.img.anim.water.length : 0;
    if (D.house) { add(m, SOUNDSCAPES[D.cellar || D.ruined ? 'dungeon' : PLAN_SCENE[p.about && p.about.plan] || 'quiet'][1]); if (D.level && !D.cellar) for (const k in m) m[k] *= .45; }   // upstairs, the room below is muffled
    else if (D.field) { add(m, landSound(p.x, p.y)); if (p.kind === 'camp') m.fire = .8; if (p.kind === 'portal' || p.kind === 'stones') m.hum = .6; if (p.kind === 'wreck') add(m, { sea: 1, gulls: .5 }); else if (wet) m.stream = .7; }
    else { add(m, SOUNDSCAPES[p.kind === 'cave' || p.kind === 'mine' || p.kind === 'lair' ? 'cave' : 'dungeon'][1]); if (p.kind === 'temple') m.hymn = .5; if (p.kind === 'mine') m.hammer = .25; if (dun.img && dun.img.anim && dun.img.anim.fires.length) m.fire = .3; if (!wet) delete m.stream; }
    skySound(m, skyNow());
  } else {
    const [l, r] = map.inset, [x, y] = map.toWorld(l + (map.w - l - r) / 2, map.h / 2), T = world.T, sh = x > 0 && y > 0 && x < WW && y < WH ? shoreAt(T, x, y, .05) : -1, near = Math.min(1, .35 + map.s / 40); if (!veiled({ x, y })) { if (sh < 0) add(m, T.water[cellAt(clamp(x, 0, WW - 1), clamp(y, 0, WH - 1))] === 2 ? { stream: .3, wind: .3 } : { sea: 1, gulls: .2 }); else { add(m, landSound(x, y)); if (map.s > 12 && T.riverGap(x, y) < .4) m.stream = .6; if (map.s > 5 && nearWater(T, x, y, 1.2)) add(m, { sea: .5, gulls: .5 }); } }
    if (map.s > 45) { const q = world.towns.find(t => !t.ruined && dist(t.x, t.y, x, y) < TOWN_KINDS[t.kind].r * 1.15); if (q) { const k = [1, .85, .6, .35][TOWN_KINDS[q.kind].rank], late = map.time < 6 || map.time > 21; m.crowd = k * (late ? .2 : .8); if (!late) m.hammer = .22 * k; } } for (const k in m) m[k] *= near; skySound(m, skyNear() > .3 ? SKYKEY : 'clear');
  }
  if (here && Sound.drums && dun.init && feat('initiative')) { for (const k in m) m[k] *= .55; m.drums = 1; if (m.chatter) m.chatter *= .3; } return m;
}
const soundPlays = () => Sound.on && feat('sound') && !document.body.classList.contains('screen');
function soundTick() {
  const c = Sound.ctx; if (!c) return; const now = c.currentTime, m = soundPlays() ? soundMix() : {}; Sound.mix = m;
  for (const k in m) if (m[k] > 0 && !Sound.voices.has(k)) { const g = c.createGain(); g.gain.value = 0; g.connect(Sound.out); Sound.voices.set(k, { g, play: VOICES[k](c, g), at: now, want: 0 }); }
  for (const [k, v] of Sound.voices) {
    const w = (m[k] || 0) * (LEVEL[k] || 1); if (w !== v.want) { v.want = w; v.g.gain.cancelScheduledValues(now); v.g.gain.setTargetAtTime(w, now, w ? .9 : .5); v.off = w ? 0 : now + 3; }
    if (v.off && now > v.off) { (v.g.live || []).forEach(s => { try { s.stop(); } catch { /* already over */ } }); v.g.disconnect(); Sound.voices.delete(k); continue; }
    // a page in the background is woken only once a second, so stay a little ahead
    const to = now + 1.6; if (v.play && w && to > v.at) { v.play(Math.max(v.at, now), to); v.at = to; } else if (!w) v.at = Math.max(v.at, now);
  }
  if (!soundPlays() && !Sound.voices.size) { clearInterval(Sound.t); Sound.t = null; c.suspend(); }
}
function soundSync() {                           // must first be called from a click: browsers keep pages quiet until then
  soundButtons(); if (!soundPlays()) { soundTick(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) { Sound.on = false; soundButtons(); return toast('This browser cannot play the sounds'); }
  if (!Sound.ctx) { const c = Sound.ctx = new A(), l = c.createDynamicsCompressor(); l.threshold.value = -16; l.ratio.value = 6; Sound.out = c.createGain(); Sound.out.gain.value = Sound.vol; Sound.out.connect(l); l.connect(c.destination); }
  Sound.ctx.resume(); Sound.out.gain.setTargetAtTime(Sound.vol, Sound.ctx.currentTime, .08); if (!Sound.t) Sound.t = setInterval(soundTick, 250); soundTick();
}
function soundButtons() { for (const b of $$('.sound-btn')) { b.setAttribute('aria-pressed', soundPlays()); b.title = soundPlays() ? 'Sound is on' : 'Sound is off'; } }
function soundKeep() { if (MODE !== 'app') return; try { localStorage.setItem(SOUND_KEY, JSON.stringify({ on: Sound.on, vol: Sound.vol, drums: Sound.drums })); } catch { /* storage blocked */ } }
function soundDialog() {
  const d = $('#dlg'); d.innerHTML = `<form method="dialog" class="sounds"><h2>Sound</h2><p>Background sound that follows the map you are on. It plays from this window, not the players' screen.</p>
  <label class="check"><input type="checkbox" name="on" ${Sound.on ? 'checked' : ''}> Play sound</label><label>Volume<input type="range" name="vol" min="0" max="1" step=".05" value="${Sound.vol}"></label>
  <label>What to play<select name="scene"><option value="auto">Automatic: follow the map</option>${Object.entries(SOUNDSCAPES).map(([k, s]) => `<option value="${k}" ${k === Sound.scene ? 'selected' : ''}>${s[0]}</option>`).join('')}</select></label>
  <label class="check"><input type="checkbox" name="drums" ${Sound.drums ? 'checked' : ''}> Battle drums while initiative is running</label><div class="end"><button class="btn solid">Done</button></div></form>`;
  const f = $('form', d); f.oninput = e => { const n = e.target.name; if (n === 'on' || n === 'drums') Sound[n] = e.target.checked; if (n === 'vol') Sound.vol = +e.target.value; if (n === 'scene') { Sound.scene = e.target.value; if (!Sound.on) f.on.checked = Sound.on = true; } soundKeep(); soundSync(); }; d.showModal();
}
// sound left on last time comes back at the first click, which is as soon as a browser allows it
function soundStart() {
  try { const s = MODE === 'app' && JSON.parse(localStorage.getItem(SOUND_KEY)); if (s) { Sound.vol = clamp(+s.vol || 0, 0, 1); Sound.drums = s.drums !== false; Sound.on = !!s.on; } } catch { /* storage blocked */ }
  soundButtons(); if (Sound.on) addEventListener('pointerdown', () => soundSync(), { once: true });
}
