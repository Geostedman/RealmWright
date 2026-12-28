// ---------- on the flat map: bars that make up a cell, its gate, chains, trophies and heaps of ore ----------
// Loaded after 08-art.js and before 08-props.js, whose helpers are only used while drawing. Where they stand: 07-clutter.js
Object.assign(PROP_STUFF, { ore: 'stone', trophy: 'pale' });
PROPS.bars = (before => (g, P, i) => {
  if (!(i.v > 15)) return before(g, P, i); const up = i.rot % 2, n = up ? i.h || 1 : i.w || 1, A = (i.v - 16) % 3, B = Math.floor((i.v - 16) / 3), cut = [0, .5, -.5], a = -n / 2 + cut[A], b = n / 2 - cut[B];
  g.save(); if (up) g.rotate(1.5708); g.lineCap = 'round'; g.strokeStyle = INK.paper; g.lineWidth = 7; line(g, a * P, 0, b * P, 0); g.strokeStyle = INK.ink; g.lineWidth = 2; line(g, a * P, -P * .05, b * P, -P * .05, a * P, P * .05, b * P, P * .05); for (let k = 0, m = Math.max(1, Math.round((b - a) * 4)); k <= m; k++) dot(g, (a + (b - a) * k / m) * P, 0, P * .085); g.restore();
})(PROPS.bars);
Object.assign(PROPS, {
  cellgate(g, P, i) { g.save(); if (i.rot % 2) g.rotate(1.5708); const s = i.v & 1 ? 1 : -1, w = (i.v & 2 ? 1 : -1) * (i.rot % 2 ? -1 : 1), X = s * P * .46, x = X - s * P * .34, y = w * P * .78; for (const q of [-.5, .5]) dot(g, q * P * .94, 0, P * .1); g.lineCap = 'round'; g.lineWidth = 2.6; line(g, X, 0, x, y); for (let k = 1; k < 5; k++) dot(g, lerp(X, x, k / 4), lerp(0, y, k / 4), P * .06); g.restore(); },
  chain(g, P, i) { turned(g, i); g.lineWidth = 1.6; for (const s of [-1, 1]) { dot(g, s * P * .2, -P * .44, P * .06); for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(s * P * (.2 + (k % 2) * .03), -P * (.34 - k * .12), P * .035, P * .07, k % 2 ? .5 : -.3, 0, 7); g.stroke(); } g.beginPath(); g.arc(s * P * .2, P * .14, P * .09, 0, 7); g.stroke(); } },
  trophy(g, P, i) { turned(g, i); g.lineWidth = 1.8; g.fillStyle = INK.paper; g.strokeStyle = INK.ink; g.beginPath(); g.ellipse(0, -P * .32, P * .14, P * .17, 0, 0, 7); g.fill(); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * P * .12, -P * .4); g.quadraticCurveTo(s * P * .42, -P * .42, s * P * .38, -P * .14); g.stroke(); dot(g, s * P * .05, -P * .32, 1.8); } },
  ore(g, P, i) { PROPS.rubble(g, P * 1.25, i); g.fillStyle = stuff('gold'); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc((hash01(5, i.x + k, i.y) - .5) * P * .6, (hash01(6, i.x + k, i.y) - .5) * P * .6, P * .055, 0, 7); g.fill(); g.lineWidth = 1; g.stroke(); } }
});
