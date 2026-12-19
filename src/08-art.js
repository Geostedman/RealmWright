// ---------- art: every drawing is a few wobbly ink strokes ----------
const INKS = {
  white: { name: 'Ink on white', ink: '#141414', paper: '#ffffff', sea: '#e9eaea', soft: '#8b8b8b', river: '#e9eaea' },
  parchment: { name: 'Parchment', ink: '#2a1d10', paper: '#f5ead0', sea: '#e3d3ac', soft: '#93805c', river: '#e3d3ac' },
  night: { name: 'Chalk on slate', ink: '#eceae4', paper: '#23262a', sea: '#14161a', soft: '#83878c', river: '#14161a' }
};
let INK = INKS.white;

// pen: strokes in a unit box, x -0.5..0.5 and y 0 (ground) up to -1, filled with paper
function pen(c, s, lw) {
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK.ink; c.lineWidth = lw;
  const P = {
    path(pts, close, fill) { c.beginPath(); pts.forEach((p, i) => i ? (p.length > 2 ? c.quadraticCurveTo(p[0] * s, p[1] * s, p[2] * s, p[3] * s) : c.lineTo(p[0] * s, p[1] * s)) : c.moveTo(p[0] * s, p[1] * s)); if (close) c.closePath(); if (fill) { c.fillStyle = fill === true ? INK.paper : fill; c.fill(); } c.stroke(); },
    circ(x, y, r, fill) { c.beginPath(); c.arc(x * s, y * s, r * s, 0, 7); if (fill) { c.fillStyle = fill === true ? INK.paper : fill; c.fill(); } c.stroke(); },
    thin(k) { c.lineWidth = lw * k; }
  };
  return P;
}
const GLYPHS = {
  peak(P, r, old) {
    const t = r.range(-.08, .08), h = old ? .62 : 1, l = [-.5, 0], a = [-.28 + t * .5, -.42 * h + r.range(-.04, .04)], b = [t, -h * r.range(.82, 1)], c = [.24 + t * .5, -.46 * h + r.range(-.04, .04)], d = [.5, 0];
    if (old) P.path([l, [-.2 + t, -h * 1.25, t + .06, -h * .9], [.3, -h * .75, .5, 0]], false, true);
    else P.path([l, a, [a[0] + .07, a[1] - .02], b, [t + .07, b[1] + .14], c, d], false, true);
    P.thin(.65);
    for (let k = 0; k < 4; k++) { const y = b[1] * (1 - k * .2) + .1, x = t + .05 + k * .045; P.path([[x, y], [x + .04 + k * .035, y * .55]]); }
    if (!old) P.path([[t - .01, b[1] + .05], [t - .06, b[1] * .72], [t + .01, b[1] * .6], [t - .05, b[1] * .42]]);
  },
  hill(P, r) { P.path([[-.5, 0], [-.3, -.55, .02, -.5], [.32, -.48, .5, 0]], false, true); P.thin(.6); P.path([[.16, -.36], [.3, -.26, .34, -.08]]); P.path([[.04, -.36], [.15, -.26, .17, -.12]]); },
  conifer(P, r) { P.path([[0, 0], [0, -.2]]); const w = r.range(.2, .26); P.path([[0, -1], [w * .75, -.6], [w * .4, -.6], [w * 1.2, -.18], [-w * 1.2, -.18], [-w * .4, -.6], [-w * .75, -.6]], true, true); P.thin(.6); P.path([[.03, -.5], [w * .7, -.28]]); },
  leafy(P, r) { P.path([[0, 0], [0, -.35]]); const w = .3; P.path([[-w * .7, -.32], [-w * 1.5, -.5, -w * .85, -.68], [-w * .6, -1, 0, -.95], [w * .8, -1, w * .9, -.66], [w * 1.5, -.46, w * .6, -.32], [0, -.2, -w * .7, -.32]], true, true); P.thin(.6); P.path([[w * .2, -.45], [w * .7, -.5, w * .6, -.66]]); },
  palm(P, r) { const t = r.range(-.12, .12); P.path([[0, 0], [t * .2, -.4, t, -.72]]); for (const q of [[-.36, -.6], [-.24, -.95], [.2, -1], [.38, -.64], [.1, -.5]]) P.path([[t, -.72], [(q[0] + t) / 2, q[1] - .08, q[0] + t, q[1]]]); },
  dead(P, r) { const t = r.range(-.08, .08); P.path([[0, 0], [t, -.5], [t - .04, -.95]]); P.path([[t, -.45], [-.22, -.72], [-.3, -.7]]); P.path([[t, -.55], [.2, -.82]]); P.path([[-.12, -.6], [-.14, -.82]]); },
  cactus(P, r) { P.path([[-.06, 0], [-.06, -.8], [0, -.92, .06, -.8], [.06, 0]], false, true); P.path([[-.06, -.35], [-.24, -.35], [-.24, -.6]]); P.path([[.06, -.45], [.22, -.45], [.22, -.7]]); },
  dune(P, r) { P.path([[-.5, 0], [-.2, -.34, .05, -.3], [.2, -.1, .5, 0]]); P.thin(.6); P.path([[.05, -.3], [-.02, -.12, .1, -.02]]); },
  tuft(P, r) { P.path([[-.12, 0], [-.18, -.35]]); P.path([[0, 0], [0, -.45]]); P.path([[.12, 0], [.2, -.32]]); },
  reed(P, r) { P.path([[-.35, 0], [.35, 0]]); P.path([[-.15, 0], [-.18, -.55]]); P.path([[.02, 0], [.02, -.75]]); P.path([[.17, 0], [.22, -.5]]); P.circ(.02, -.72, .035, INK.ink); },
  drift(P, r) { P.thin(.7); P.path([[-.4, 0], [-.1, -.2, .12, -.04], [.25, -.12, .4, 0]]); },
  rock(P, r) { P.path([[-.36, 0], [-.3, -.3], [-.05, -.46], [.24, -.34], [.38, 0]], true, true); P.thin(.6); P.path([[.02, -.4], [.08, -.16], [.2, -.08]]); },
  shroom(P, r) { P.path([[-.07, 0], [-.05, -.45], [.05, -.45], [.07, 0]], false, true); P.path([[-.36, -.42], [-.3, -.9, 0, -.9], [.3, -.9, .36, -.42], [0, -.32, -.36, -.42]], true, true); P.circ(-.1, -.65, .05); P.circ(.13, -.58, .04); },
  shard(P, r) { P.path([[-.1, 0], [-.18, -.5], [-.02, -1], [.12, -.55], [.1, 0]], true, true); P.path([[.1, 0], [.18, -.4], [.32, -.55], [.32, -.1], [.24, 0]], true, true); P.path([[-.1, 0], [-.32, -.36], [-.36, -.1], [-.28, 0]], true, true); P.thin(.6); P.path([[-.02, -1], [0, -.5], [0, 0]]); },
  stack(P, r) { P.path([[-.3, 0], [-.3, -.26], [.3, -.26], [.3, 0]], true, true); P.path([[-.14, -.26], [-.1, -.7], [.04, -.7], [.08, -.26]], false, true); P.path([[-.14, -.7], [.08, -.7]]); P.thin(.7); P.path([[-.02, -.76], [-.16, -.86, 0, -.9], [.2, -.9, .16, -1]]); },
  ribs(P, r) { P.path([[-.45, 0], [.45, 0]]); for (let k = 0; k < 4; k++) { const x = -.3 + k * .2; P.path([[x, 0], [x - .12, -.5, x + .1, -.62]]); } },
  ice(P, r) { P.path([[-.3, 0], [-.16, -.7], [-.02, 0]], false, true); P.path([[-.08, 0], [.1, -1], [.3, 0]], false, true); P.thin(.6); P.path([[.1, -.8], [.14, -.2]]); },
  skull(P, r) { P.path([[-.22, -.2], [-.34, -.7, 0, -.72], [.34, -.7, .22, -.2], [.12, -.16], [.12, 0], [-.12, 0], [-.12, -.16]], true, true); P.circ(-.1, -.4, .06, INK.ink); P.circ(.1, -.4, .06, INK.ink); },
  ship(P, r) { P.path([[-.42, -.2], [.42, -.2], [.28, 0], [-.28, 0]], true, true); P.path([[0, -.2], [0, -.95]]); P.path([[.04, -.88], [.36, -.6, .04, -.32]], true, true); P.path([[-.04, -.8], [-.3, -.55, -.04, -.34]], true, true); P.path([[0, -.95], [-.14, -.9], [0, -.85]]); },
  serpent(P, r) { P.path([[-.5, 0], [-.4, -.5, -.26, 0]], false, true); P.path([[-.16, 0], [-.04, -.6, .1, 0]], false, true); P.path([[.2, 0], [.2, -.8, .34, -.85], [.5, -.86, .48, -.7], [.36, -.68], [.34, -.4, .34, 0]], false, true); P.circ(.38, -.77, .02, INK.ink); },
  whirl(P, r) { P.thin(.8); P.path([[-.4, -.2], [-.3, -.5, .05, -.45], [.4, -.4, .3, -.2], [.2, 0, -.05, -.05], [-.25, -.1, -.15, -.25], [0, -.35, .1, -.25]]); },
  wave(P, r) { P.thin(.8); P.path([[-.4, 0], [-.25, -.2, -.1, 0], [.05, -.2, .2, 0], [.3, -.12, .4, 0]]); }
};
const SPECIAL_GLYPHS = { dark: ['dead', 'dead', 'dead', 'skull'], high: ['shroom', 'shroom', 'leafy'], steam: ['stack', 'rock', 'stack'], magi: ['shard', 'shard', 'rock'], pirate: ['ribs', 'skull', 'palm'], norse: ['ice', 'ice', 'rock'] };
const TREE_GLYPHS = { dark: { [B.FOREST]: ['leafy', 'dead', 'conifer'] }, norse: { [B.FOREST]: ['conifer', 'leafy'] }, pirate: { [B.FOREST]: ['leafy', 'palm'] } };

const spriteCache = new Map();
function glyph(name, variant, size, dpr, old) {
  const q = size < 24 ? Math.round(size) : size < 80 ? Math.round(size / 3) * 3 : Math.round(size / 12) * 12, key = name + variant + '/' + q + '/' + dpr + INK.name + (old ? 'o' : '');
  let s = spriteCache.get(key); if (s) return s;
  if (spriteCache.size > 900) spriteCache.clear();
  const c = document.createElement('canvas'), pad = 3; c.width = Math.ceil((q * 1.15 + pad * 2) * dpr); c.height = Math.ceil((q * 1.3 + pad * 2) * dpr);
  const g = c.getContext('2d'); g.scale(dpr, dpr); g.translate(q * .575 + pad, q * 1.25 + pad);
  GLYPHS[name](pen(g, q, clamp(q * .055, .75, 2.6)), makeRng(hashStr(name) + variant * 977), old);
  s = { c, w: c.width / dpr, h: c.height / dpr, ox: q * .575 + pad, oy: q * 1.25 + pad }; spriteCache.set(key, s); return s;
}
const stamp = (ctx, s, x, y) => ctx.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h);

// Icons share one 24x24 grid, used both on the map and in the panels
const ICONS = {
  capital: 'M3 21V9l2.5 1.5V6L8 7.5V4l4-2 4 2v3.500L18.500 6v4.500L21 9v12h-6v-5a3 3 0 0 0-6 0v5z', city: 'M3 21V10h3V7h2v3h2V5l2-2 2 2v5h2V7h2v3h3v11h-6v-4a3 3 0 0 0-6 0v4z', town: 'M2 21v-8l5-4 5 4 5-7 5 7v8z M6 21v-4h2v4 M16 21v-4h2v4', village: 'M4 21v-8l8-7 8 7v8z M10 21v-5h4v5',
  dungeon: 'M5 21V11a7 7 0 0 1 14 0v10z M9 21V8 M12 21V7 M15 21V8 M5 14h14', crypt: 'M8 2h8l3 6-3 14H8L5 8z M12 6v8 M9.500 9h5', cave: 'M2 21c1-9 4-16 10-16s9 7 10 16z M8 21c0-5 1-8 4-8s4 3 4 8', ruin: 'M3 21h18 M5 21V8h3v13 M11 21v-9l3 2v7 M17 21V5h3v16 M4 8h5 M16 5h5',
  tower: 'M7 21l1-11H6V4h2.500v2h2V4h3v2h2V4H18v6h-2l1 11z M11 15h2v3h-2z', temple: 'M2 9l10-6 10 6z M4 20h16 M6 9v11 M10 9v11 M14 9v11 M18 9v11', mine: 'M4 20L15 9 M6 6c5-3 11 0 13 7 M13 7l4 4', lair: 'M4 4c1 7 2 12 5 16 M10 3c0 7 1 12 3 17 M17 4c-1 6-1 11 0 16', camp: 'M2 20L12 4l10 16z M12 4v0 M9 20l3-6 3 6 M12 4l-2-2 M12 4l2-2',
  stones: 'M3 21V9l4-1v13z M10 21V5h4v16z M17 21v-11l4-1v12z M8 5h8', wreck: 'M2 14l19-4-3 8-12 3z M10 12L7 3 M8 5l8 3-5 3', battlefield: 'M4 3l14 15 M20 3L6 18 M3 15l6 6 M21 15l-6 6', portal: 'M12 2a7 10 0 1 0 0 20 7 10 0 1 0 0-20z M12 6a4 6 0 1 0 1 12 M12 9a2 3 0 1 0 1 5',
  custom: 'M12 2l3 7 7 .6-5.300 4.700L18.300 22 12 18l-6.300 4 1.600-7.700L2 9.600 9 9z', shop: 'M3 9l2-6h14l2 6z M5 9v12h14V9 M9 21v-7h6v7 M3 9c0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0',
  search: 'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14z M15 15l6 6', plus: 'M12 4v16 M4 12h16', minus: 'M4 12h16', save: 'M12 3v12 M7 10l5 5 5-5 M4 20h16', open: 'M3 20V5h6l2 3h10v12z M3 11h18', share: 'M12 15V3 M7 8l5-5 5 5 M5 12v9h14v-9', close: 'M5 5l14 14 M19 5L5 19', dice: 'M4 4h16v16H4z M8 8h.01 M16 8h.01 M12 12h.01 M8 16h.01 M16 16h.01', edit: 'M4 20l1-5L16 4l4 4L9 19z M13 7l4 4', trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14 M10 11v6 M14 11v6', move: 'M12 2v20 M2 12h20 M9 5l3-3 3 3 M9 19l3 3 3-3 M5 9l-3 3 3 3 M19 9l3 3-3 3', eye: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0z M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z', hide: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0z M4 20L20 4', undo: 'M8 5L3 10l5 5 M3 10h11a6 6 0 0 1 0 12h-3', globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z M2 12h20 M12 2c-6 6-6 14 0 20 M12 2c6 6 6 14 0 20', layers: 'M12 3l10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5', image: 'M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M15.500 8h.01', sliders: 'M4 7h9 M17 7h3 M15 5v4 M4 17h3 M11 17h9 M9 15v4', print: 'M6 9V3h12v6 M4 9h16v8h-3 M7 17H4V9 M7 14h10v7H7z', down: 'M6 9l6 6 6-6'
};
ICONS.clock = 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z M12 6v6l4 3';
const iconPath = {}; const icon2d = k => iconPath[k] || (iconPath[k] = new Path2D(ICONS[k] || ICONS.custom));
const svg = (k, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[k] || ICONS.custom}"/></svg>`;

// a row of n small clocks centred on x
function drawClocks(c, n, x, y, d = 11) {
  const step = d + 2; c.save(); c.lineCap = c.lineJoin = 'round'; c.translate(x - (n * step - 2) / 2, y - d / 2);
  for (let i = 0; i < n; i++) {
    c.save(); c.translate(i * step, 0); c.scale(d / 24, d / 24); const p = icon2d('clock');
    c.strokeStyle = INK.paper; c.lineWidth = 9; c.stroke(p); c.fillStyle = INK.paper; c.fill(p); c.strokeStyle = INK.ink; c.lineWidth = 2.8; c.stroke(p); c.restore();
  }
  c.restore();
}
function drawMarker(c, kind, x, y, sz, o = {}) {
  const town = isTown(kind); c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round';
  if (town) {
    c.translate(-sz / 2, -sz * .7); c.scale(sz / 24, sz / 24); const p = icon2d(kind);
    c.strokeStyle = INK.paper; c.lineWidth = 7; c.stroke(p); c.fillStyle = o.hot ? INK.ink : INK.paper; c.fill(p); c.strokeStyle = INK.ink; c.lineWidth = 2; c.stroke(p);
    if (o.ruined) { c.lineWidth = 6; c.strokeStyle = INK.paper; c.stroke(new Path2D('M3 3l18 18 M21 3L3 21')); c.lineWidth = 2.6; c.strokeStyle = INK.ink; c.stroke(new Path2D('M3 3l18 18 M21 3L3 21')); }
  } else {
    // a teardrop pin whose tip touches the spot
    const r = sz / 2; c.beginPath(); c.arc(0, -r * 1.55, r, Math.PI * .82, Math.PI * .18); c.quadraticCurveTo(r * .35, -r * .5, 0, 0); c.quadraticCurveTo(-r * .35, -r * .5, -r * .81, -r * .96); c.closePath();
    c.strokeStyle = INK.paper; c.lineWidth = 4; c.stroke(); c.fillStyle = o.hot ? INK.paper : INK.ink; c.fill(); c.strokeStyle = INK.ink; c.lineWidth = 1.6; c.stroke();
    if (o.secret) { c.setLineDash([2, 3]); c.strokeStyle = INK.paper; c.lineWidth = 1.6; c.stroke(); c.setLineDash([]); }
    const k = sz * .62 / 24; c.translate(-12 * k, -r * 1.55 - 12 * k); c.scale(k, k); c.strokeStyle = o.hot ? INK.ink : INK.paper; c.lineWidth = 2.4; c.stroke(icon2d(kind));
  }
  c.restore();
}

// ---------- encounter map drawing ----------
const CELLPX = 34;
function drawDungeon(D, opt) {
  const P = CELLPX, pad = P, c = document.createElement('canvas'); c.width = D.w * P + pad * 2; c.height = D.h * P + pad * 2;
  const g = c.getContext('2d'), r = makeRng(D.w * 31 + D.rooms.length * 7 + D.level); g.fillStyle = INK.paper; g.fillRect(0, 0, c.width, c.height); g.translate(pad, pad); g.lineCap = g.lineJoin = 'round';
  const shape = new Path2D();
  if (D.field) shape.rect(0, 0, D.w * P, D.h * P);
  else if (D.cave) caveLoops(D).forEach(l => { l.forEach((p, i) => i ? shape.lineTo(p[0] * P, p[1] * P) : shape.moveTo(p[0] * P, p[1] * P)); shape.closePath(); });
  else D.shapes.forEach(s => { if (s.r) shape.rect(s.r[0] * P, s.r[1] * P, s.r[2] * P, s.r[3] * P); else { shape.moveTo((s.c[0] + s.c[2]) * P, s.c[1] * P); shape.arc(s.c[0] * P, s.c[1] * P, s.c[2] * P, 0, 7); } });

  if (!D.field) {
    // hatching in the rock around every open space
    g.strokeStyle = INK.ink; g.lineWidth = 1.5;
    const tower = D.layout === 'tower', T0 = tower && D.shapes[0].c;
    for (let y = -1; y <= D.h; y++) for (let x = -1; x <= D.w; x++) {
      if (tower) { const d = dist(x + .5, y + .5, T0[0], T0[1]); if (d < T0[2] - .6 || d > T0[2] + 1.3) continue; }
      else { if (G(D, x, y)) continue; let n = false; for (let dy = -1; dy <= 1 && !n; dy++) for (let dx = -1; dx <= 1; dx++) if (G(D, x + dx, y + dy)) { n = true; break; } if (!n) continue; }
      for (const q of [[.25, .25], [.75, .3], [.3, .78], [.78, .75]]) {
        const a = r() * 3.14, cx = (x + q[0] + r.range(-.08, .08)) * P, cy = (y + q[1] + r.range(-.08, .08)) * P, ca = Math.cos(a), sa = Math.sin(a), h = P * r.range(.24, .33);
        g.beginPath(); g.ellipse(cx, cy, h * .95, h * .8, a, 0, 7); g.fillStyle = INK.paper; g.fill();
        g.beginPath(); for (let k = -1; k <= 1; k++) { const o = k * P * .13, w = h * r.range(.8, 1.05); g.moveTo(cx - sa * o - ca * w, cy + ca * o - sa * w); g.lineTo(cx - sa * o + ca * w, cy + ca * o + sa * w); } g.stroke();
      }
    }
    g.strokeStyle = INK.ink; g.lineWidth = 9; g.stroke(shape); g.fillStyle = INK.paper; g.fill(shape, D.cave ? 'evenodd' : 'nonzero');
  }
  g.save(); g.clip(shape, D.cave ? 'evenodd' : 'nonzero');
  wetCells(D, g, P, r);
  if (opt.grid !== false) { g.strokeStyle = INK.ink; g.globalAlpha = .32; g.lineWidth = 1; g.setLineDash([2, 4]); g.beginPath(); for (let x = 1; x < D.w; x++) { g.moveTo(x * P, 0); g.lineTo(x * P, D.h * P); } for (let y = 1; y < D.h; y++) { g.moveTo(0, y * P); g.lineTo(D.w * P, y * P); } g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
  if (D.field) for (let k = 0; k < 170; k++) { const x = r() * D.w, y = r() * D.h; if (G(D, x | 0, y | 0) === 1) stamp(g, glyph('tuft', k % 3, 13, 1), x * P, y * P); }
  g.restore();
  if (D.inner) { g.fillStyle = INK.ink; for (const q of D.inner) g.fillRect(q[0] * P - .5, q[1] * P - .5, P + 1, P + 1); g.lineWidth = 9; g.strokeStyle = INK.ink; g.beginPath(); g.arc(D.shapes[0].c[0] * P, D.shapes[0].c[1] * P, D.shapes[0].c[2] * P, 0, 7); g.stroke(); }
  if (D.ship) shipwreck(g, D.ship, P);
  for (const d of D.doors) drawDoor(g, d.t === 'secret' && !opt.gm ? { ...d, t: 'wall' } : d, P);   // players see plain wall
  if (D.field) { g.save(); g.beginPath(); g.rect(0, 0, D.w * P, D.h * P); g.clip(); }
  const order = { tree: 2, tent: 1 }; D.items.slice().sort((a, b) => (order[a.t] || 0) - (order[b.t] || 0) || a.y - b.y).forEach(i => { if (i.gm && !opt.gm) return; if (i.t === 'chest' && !opt.gm) return; g.save(); g.translate((i.x + .5) * P, (i.y + .5) * P); (PROPS[i.t] || PROPS.rubble)(g, P, i, r); g.restore(); });
  if (D.field) { g.restore(); g.strokeStyle = INK.ink; g.lineWidth = 5; g.strokeRect(0, 0, D.w * P, D.h * P); }
  if (opt.keys !== false) for (const o of D.rooms) {
    const x = o.cx * P, y = o.cy * P; g.font = `700 ${P * .62}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.beginPath(); g.arc(x, y, P * .48, 0, 7); g.fillStyle = INK.paper; g.fill(); g.lineWidth = 2; g.strokeStyle = INK.ink; g.stroke(); g.fillStyle = INK.ink; g.fillText(o.n, x, y + 1);
    if (opt.gm && o.mark) { const X = (o.mark[0] + .5) * P, Y = (o.mark[1] + .5) * P; g.beginPath(); g.arc(X, Y, P * .46, 0, 7); g.fillStyle = INK.ink; g.fill(); g.strokeStyle = INK.paper; g.lineWidth = 2; g.stroke(); g.save(); g.translate(X, Y + P * .27); g.strokeStyle = INK.ink; const q = pen(g, P * .78, 1.2); GLYPHS.skull(q, r); g.restore(); }
  }
  return { c, pad, P };
}
const SERIF = '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';
function wetCells(D, g, P, r) {
  g.fillStyle = INK.sea; for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) if (G(D, x, y) === 3) { g.beginPath(); g.arc((x + .5) * P, (y + .5) * P, P * .82, 0, 7); g.fill(); }
  g.strokeStyle = INK.ink; g.lineWidth = 1.3; for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) if (G(D, x, y) === 3 && hash01(5, x, y) < .4) { g.save(); g.globalAlpha = .6; g.beginPath(); const X = (x + .2) * P, Y = (y + .5) * P; g.moveTo(X, Y); g.quadraticCurveTo(X + P * .18, Y - P * .16, X + P * .34, Y); g.quadraticCurveTo(X + P * .5, Y - P * .16, X + P * .66, Y); g.stroke(); g.restore(); }
}
// outline of the cave cells as smooth closed curves
function caveLoops(D) {
  const nx = new Map(), add = (a, b) => { const k = a[0] + ',' + a[1]; if (!nx.has(k)) nx.set(k, []); nx.get(k).push(b); };
  for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) if (G(D, x, y)) { if (!G(D, x, y - 1)) add([x, y], [x + 1, y]); if (!G(D, x + 1, y)) add([x + 1, y], [x + 1, y + 1]); if (!G(D, x, y + 1)) add([x + 1, y + 1], [x, y + 1]); if (!G(D, x - 1, y)) add([x, y + 1], [x, y]); }
  const loops = [];
  for (const [k] of nx) while (nx.get(k).length) { const s = k.split(',').map(Number), l = [s]; let c = nx.get(k).pop(); while (c[0] !== s[0] || c[1] !== s[1]) { l.push(c); const q = nx.get(c[0] + ',' + c[1]); if (!q || !q.length) break; c = q.pop(); } loops.push(l); }
  return loops.map(l => { let p = l.map(q => [q[0] + (hash01(3, q[0], q[1]) - .5) * .34, q[1] + (hash01(4, q[0], q[1]) - .5) * .34]); for (let k = 0; k < 2; k++) { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }); p = o; } return p; });
}
function drawDoor(g, d, P) {
  g.save(); g.translate((d.x + .5) * P, (d.y + .5) * P); if (!d.v) g.rotate(Math.PI / 2); g.translate(d.side ? P * .5 : -P * .5, 0);
  g.strokeStyle = INK.ink; g.lineWidth = 2.2; g.fillStyle = INK.paper; const b = (x, y, w, h, f) => { g.fillStyle = f || INK.paper; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); };
  if (d.t === 'wall') { g.lineWidth = 4.5; g.beginPath(); g.moveTo(0, -P * .5); g.lineTo(0, P * .5); g.stroke(); }
  else if (d.t === 'secret') { g.font = `700 ${P * .62}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (!d.v) g.rotate(-Math.PI / 2); g.fillStyle = INK.paper; g.beginPath(); g.arc(0, 0, P * .34, 0, 7); g.fill(); g.fillStyle = INK.ink; g.fillText('S', 0, 1); g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, P * .34, 0, 7); g.stroke(); }
  else if (d.t === 'gate') { for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(0, k * P * .19, 2.4, 0, 7); g.fillStyle = INK.ink; g.fill(); } g.beginPath(); g.moveTo(0, -P * .45); g.lineTo(0, P * .45); g.stroke(); }
  else if (d.t === 'open') { b(-P * .1, -P * .5, P * .2, P * .14, INK.ink); b(-P * .1, P * .36, P * .2, P * .14, INK.ink); }
  else { b(-P * .1, -P * .5, P * .2, P * .12, INK.ink); b(-P * .1, P * .38, P * .2, P * .12, INK.ink); b(-P * .13, -P * .34, P * .26, P * .68); if (d.t === 'locked') { g.beginPath(); g.arc(0, 0, P * .07, 0, 7); g.fillStyle = INK.ink; g.fill(); } }
  g.restore();
}
function shipwreck(g, s, P) {
  g.save(); g.translate(s.x * P, s.y * P); g.rotate(s.a); g.strokeStyle = INK.ink; g.fillStyle = INK.paper; g.lineWidth = 5; const l = 8.5 * P, w = 2.7 * P;
  g.beginPath(); g.moveTo(-l, -w * .6); g.quadraticCurveTo(l * .2, -w * 1.35, l, 0); g.quadraticCurveTo(l * .2, w * 1.35, -l, w * .6); g.closePath(); g.fill(); g.stroke();
  g.lineWidth = 1.2; g.save(); g.clip(); g.globalAlpha = .6; for (let y = -w; y < w; y += P * .34) { g.beginPath(); g.moveTo(-l, y); g.lineTo(l, y); g.stroke(); } g.restore();
  g.fillStyle = INK.sea; g.lineWidth = 3; g.beginPath(); g.moveTo(-P * 2, -w * .8); g.lineTo(-P, -w * .2); g.lineTo(-P * 1.6, w * .1); g.lineTo(-P * .3, w * .55); g.lineTo(P, w * .2); g.lineTo(P * .5, -w * .3); g.lineTo(P * 1.3, -w * .9); g.closePath(); g.fill(); g.stroke();
  for (const x of [-5.5, 4.5]) { g.beginPath(); g.arc(x * P, 0, P * .4, 0, 7); g.fillStyle = INK.paper; g.fill(); g.stroke(); } g.restore();
}
const box = (g, x, y, w, h, f) => { g.fillStyle = f || INK.paper; g.fillRect(x, y, w, h); g.strokeStyle = INK.ink; g.strokeRect(x, y, w, h); };
const PROPS = {
  pillar(g, P) { g.beginPath(); g.arc(0, 0, P * .28, 0, 7); g.fillStyle = INK.ink; g.fill(); },
  table(g, P, i) { g.rotate(i.rot * 1.571); g.lineWidth = 2; box(g, -P * .42, -P * .26, P * .84, P * .52); g.lineWidth = 1; g.beginPath(); g.moveTo(-P * .42, 0); g.lineTo(P * .42, 0); g.stroke(); },
  barrel(g, P) { g.lineWidth = 2; g.strokeStyle = INK.ink; g.fillStyle = INK.paper; for (const q of [[-.14, .08, .22], [.18, -.1, .19]]) { g.beginPath(); g.arc(q[0] * P, q[1] * P, q[2] * P, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(q[0] * P, q[1] * P, q[2] * P * .5, 0, 7); g.stroke(); } },
  crate(g, P, i) { g.rotate(i.v * .2 - .3); g.lineWidth = 2; box(g, -P * .3, -P * .3, P * .6, P * .6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-P * .3, -P * .3); g.lineTo(P * .3, P * .3); g.moveTo(P * .3, -P * .3); g.lineTo(-P * .3, P * .3); g.stroke(); },
  brazier(g, P) { g.lineWidth = 2; g.strokeStyle = INK.ink; g.beginPath(); g.arc(0, 0, P * .28, 0, 7); g.fillStyle = INK.paper; g.fill(); g.stroke(); g.lineWidth = 1.4; for (let k = 0; k < 8; k++) { const a = k * .785; g.beginPath(); g.moveTo(Math.cos(a) * P * .07, Math.sin(a) * P * .07); g.lineTo(Math.cos(a) * P * .2, Math.sin(a) * P * .2); g.stroke(); } },
  fire(g, P) { PROPS.brazier(g, P * 1.8); },
  bars(g, P) { g.lineWidth = 2; g.strokeStyle = INK.ink; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * P * .17, -P * .32); g.lineTo(k * P * .17, P * .32); g.stroke(); } g.beginPath(); g.moveTo(-P * .42, -P * .32); g.lineTo(P * .42, -P * .32); g.moveTo(-P * .42, P * .32); g.lineTo(P * .42, P * .32); g.stroke(); },
  rubble(g, P, i) { g.lineWidth = 1.6; g.strokeStyle = INK.ink; g.fillStyle = INK.paper; const r = makeRng(i.x * 71 + i.y); for (let k = 0; k < 6; k++) { const x = r.range(-.34, .34) * P, y = r.range(-.34, .34) * P, s = r.range(.05, .15) * P; g.beginPath(); g.moveTo(x - s, y + s * .6); g.lineTo(x - s * .4, y - s); g.lineTo(x + s, y - s * .3); g.lineTo(x + s * .6, y + s); g.closePath(); g.fill(); g.stroke(); } },
  tomb(g, P, i) { g.rotate(i.rot % 2 * 1.571); g.lineWidth = 2; box(g, -P * .28, -P * .44, P * .56, P * .88); g.lineWidth = 1.3; g.strokeRect(-P * .19, -P * .35, P * .38, P * .7); g.beginPath(); g.moveTo(0, -P * .24); g.lineTo(0, P * .16); g.moveTo(-P * .1, -P * .12); g.lineTo(P * .1, -P * .12); g.stroke(); },
  urn(g, P) { PROPS.barrel(g, P * .8); },
  statue(g, P) { g.lineWidth = 2; box(g, -P * .3, -P * .3, P * .6, P * .6); g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * .6283 - 1.571, s = (k % 2 ? .1 : .23) * P; g.lineTo(Math.cos(a) * s, Math.sin(a) * s); } g.closePath(); g.fillStyle = INK.ink; g.fill(); },
  altar(g, P) { g.lineWidth = 2.4; box(g, -P * .62, -P * .34, P * 1.24, P * .68); g.lineWidth = 1.3; g.beginPath(); g.arc(0, 0, P * .19, 0, 7); g.stroke(); for (const x of [-.44, .44]) { g.beginPath(); g.arc(x * P, 0, P * .07, 0, 7); g.fillStyle = INK.ink; g.fill(); } },
  throne(g, P) { g.lineWidth = 2.4; box(g, -P * .46, -P * .36, P * .92, P * .8); box(g, -P * .46, -P * .46, P * .92, P * .2, INK.ink); box(g, -P * .24, -P * .08, P * .48, P * .4); },
  pool(g, P) { g.lineWidth = 2; g.strokeStyle = INK.ink; g.beginPath(); g.ellipse(0, 0, P * .45, P * .34, 0, 0, 7); g.fillStyle = INK.sea; g.fill(); g.stroke(); g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, P * .26, P * .18, 0, 0, 7); g.stroke(); },
  shelf(g, P, i) { g.rotate(i.rot * 1.571); g.lineWidth = 2; box(g, -P * .45, -P * .2, P * .9, P * .34); g.lineWidth = 1.1; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(k * P * .12, -P * .2); g.lineTo(k * P * .12, P * .14); g.stroke(); } },
  bed(g, P, i) { g.rotate(i.rot * 1.571); g.lineWidth = 2; box(g, -P * .26, -P * .44, P * .52, P * .88); g.lineWidth = 1.2; g.strokeRect(-P * .18, -P * .38, P * .36, P * .18); g.beginPath(); g.moveTo(-P * .26, -P * .1); g.lineTo(P * .26, -P * .1); g.stroke(); },
  spike(g, P, i) { g.lineWidth = 1.8; g.strokeStyle = INK.ink; g.fillStyle = INK.paper; for (const q of [[-.14, .1, .2], [.18, -.06, .15]]) { g.beginPath(); for (let k = 0; k < 7; k++) { const a = k * .9, s = q[2] * P * (k % 2 ? 1 : .8); g.lineTo(q[0] * P + Math.cos(a) * s, q[1] * P + Math.sin(a) * s); } g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(q[0] * P, q[1] * P, 2, 0, 7); g.stroke(); } },
  shroom(g, P) { g.translate(0, P * .35); GLYPHS.shroom(pen(g, P * .75, 1.6), makeRng(1)); },
  bones(g, P, i) { g.rotate(i.rot * .8); g.strokeStyle = INK.ink; g.lineWidth = 2; for (const a of [-.5, .55]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-P * .3, 0); g.lineTo(P * .3, 0); g.stroke(); for (const x of [-.3, .3]) for (const y of [-.05, .05]) { g.beginPath(); g.arc(x * P, y * P, 1.8, 0, 7); g.stroke(); } g.restore(); } },
  nest(g, P) { g.strokeStyle = INK.ink; g.lineWidth = 1.5; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(0, 0, P * (.42 - k * .06), P * (.36 - k * .05), k * .5, 0, 7); g.stroke(); } g.fillStyle = INK.paper; for (const q of [[-.1, 0], [.1, -.06], [.03, .12]]) { g.beginPath(); g.ellipse(q[0] * P, q[1] * P, P * .08, P * .11, .3, 0, 7); g.fill(); g.stroke(); } },
  cart(g, P, i) { g.rotate(i.rot * 1.571); g.lineWidth = 2; box(g, -P * .36, -P * .24, P * .72, P * .48); g.fillStyle = INK.ink; for (const x of [-.22, .22]) for (const y of [-.31, .24]) g.fillRect(x * P - 4, y * P, 8, P * .08); },
  mast(g, P, i) { g.rotate(i.rot * .7 + .3); g.lineWidth = 2; box(g, -P * 1.2, -P * .1, P * 2.4, P * .2); },
  tent(g, P, i) { const s = P * (i.big ? 1.7 : 1.2); g.rotate(i.rot * 1.571); g.lineWidth = 2.4; box(g, -s * .6, -s * .45, s * 1.2, s * .9); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-s * .6, 0); g.lineTo(s * .6, 0); for (let k = -2; k <= 2; k++) { g.moveTo(k * s * .22, 0); g.lineTo(k * s * .25, s * .4); } g.stroke(); },
  menhir(g, P, i) { g.rotate(i.x * .7 + i.y); g.lineWidth = 2.6; g.strokeStyle = INK.ink; g.fillStyle = INK.paper; g.beginPath(); g.moveTo(-P * .4, P * .2); g.lineTo(-P * .34, -P * .2); g.lineTo(P * .3, -P * .26); g.lineTo(P * .42, P * .16); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-P * .1, -P * .12); g.lineTo(P * .06, P * .1); g.lineTo(P * .16, -P * .08); g.stroke(); },
  gateway(g, P) { g.strokeStyle = INK.ink; for (let k = 5; k > 0; k--) { g.lineWidth = k % 2 ? 2.5 : 1.2; g.beginPath(); g.ellipse(0, 0, P * .36 * k, P * .3 * k, k * .4, 0, 7); g.fillStyle = INK.paper; g.fill(); g.stroke(); } },
  tree(g, P, i) { const r = makeRng(i.x * 13 + i.y * 7), s = P * r.range(.75, 1.15); g.strokeStyle = INK.ink; g.fillStyle = INK.paper; g.lineWidth = 2.2; g.beginPath(); for (let k = 0; k <= 9; k++) { const a = k / 9 * 6.283, b = (k - .5) / 9 * 6.283; if (!k) g.moveTo(s, 0); else g.quadraticCurveTo(Math.cos(b) * s * 1.32, Math.sin(b) * s * 1.32, Math.cos(a) * s, Math.sin(a) * s); } g.fill(); g.stroke(); g.lineWidth = 1.3; g.beginPath(); g.arc(s * .1, s * .1, s * .55, .2, 1.6); g.stroke(); g.beginPath(); g.arc(-s * .1, -s * .1, s * .3, 3.4, 4.8); g.stroke(); },
  chest(g, P) { g.lineWidth = 2.2; box(g, -P * .34, -P * .24, P * .68, P * .48); g.beginPath(); g.moveTo(-P * .34, -P * .04); g.lineTo(P * .34, -P * .04); g.stroke(); box(g, -P * .07, -P * .1, P * .14, P * .16, INK.ink); },
  trap(g, P) { g.strokeStyle = INK.ink; g.lineWidth = 2; g.setLineDash([4, 3]); g.strokeRect(-P * .4, -P * .4, P * .8, P * .8); g.setLineDash([]); g.beginPath(); g.moveTo(-P * .22, -P * .22); g.lineTo(P * .22, P * .22); g.moveTo(P * .22, -P * .22); g.lineTo(-P * .22, P * .22); g.stroke(); },
  stairs(g, P, i) { g.lineWidth = 2; box(g, -P * .5, -P * .5, P, P); for (let k = 0; k < 6; k++) { const y = -P * .42 + k * P * .17, w = P * (i.dir === 'down' ? .45 - k * .065 : .12 + k * .065); g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke(); } if (i.dir === 'in') { g.font = `italic 700 ${P * .5}px ${SERIF}`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = INK.paper; g.strokeText('Way in', 0, i.above ? -P * .62 : P * 1.02); g.fillStyle = INK.ink; g.fillText('Way in', 0, i.above ? -P * .62 : P * 1.02); } }
};
