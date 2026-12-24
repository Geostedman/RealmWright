// ---------- the same towns in every browser ----------
// Browsers round the last digit of sines and angles in their own way, and a street plan can turn on that digit.
// Chrome rounds them perfectly (checked 2026-12-23), so where a browser does not, these work out the perfectly rounded answer.
// Generators use Sin, Cos, Atan2 and Hypot. Pictures can go on using Math
const Hypot = (a, b) => {                         // the steps Chrome takes, one by one
  a = Math.abs(a); b = Math.abs(b); const m = Math.max(a, b); if (!(m > 0 && m < Infinity)) return m; const p = a / m, q = b / m, s = p * p, d = q * q, t = s + d; return Math.sqrt(t) * m;
};
const [Sin, Cos, Atan2] = (() => {
  // numbers as a sum of two, good to some thirty digits
  let H = 0, W = 0; const cut = 134217729;
  const mul = (a, b) => { const p = a * b, u = cut * a, ah = u - (u - a), al = a - ah, v = cut * b, bh = v - (v - b), bl = b - bh; H = p; W = ((ah * bh - p) + ah * bl + al * bh) + al * bl; };
  const add = (a, b) => { const s = a + b, t = s - a; H = s; W = (a - (s - t)) + (b - t); };
  const part = n => { const h = 1 / n; mul(h, n); return [h, ((1 - H) - W) / n]; }, F = []; let f = 1; for (let i = 1; i < 24; i++) { f *= i; F[i] = part(f); }
  const series = (h, l, odd) => {                 // the usual series of sine or cosine, up to an eighth of a turn
    mul(h, h); const w = W + 2 * h * l; add(H, w); const z = H, zl = W; let k = odd ? 13 : 12, a = F[k][0] - z * (F[k + 2][0] - z * (F[k + 4][0] - z * (F[k + 6][0] - z * (F[k + 8][0] - z * F[k + 10][0])))), b = F[k][1];
    for (k -= 2; k > 0; k -= 2) { mul(a, z); const e = W + a * zl + b * z, p = H; add(F[k][0], -p); const s = H, r = W + F[k][1] - e; add(s, r); a = H; b = W; }
    if (!odd) { mul(a, z); const e = W + a * zl + b * z, p = H; add(1, -p); const s = H; add(s, W - e); return; }
    mul(a, h); const e = W + a * l + b * h, p = H; add(p, e);
  };
  const P = [1.5707963267948966, 6.123233995736766e-17, -1.4973849048591833e-33], wave = (x, turn) => {   // leaves the answer in H and W
    const n = Math.round(x / P[0]); let h = x, l = 0; if (n) { mul(n, P[0]); const p = H, e = W; add(x, -p); const s = H, r = W; mul(n, P[1]); const p2 = H, e2 = W + n * P[2]; add(s, -e); const s2 = H, r2 = W + r; add(s2, -p2); const s3 = H; add(s3, W + r2 - e2); h = H; l = W; }
    const q = ((n + turn) % 4 + 4) % 4; series(h, l, q % 2 === 0); if (q > 1) { H = -H; W = -W; }
  };
  const near = x => Math.abs(x) < 1e6 && Math.abs(x) > 1e-7, sin = x => near(x) ? (wave(x, 0), H) : Math.sin(x), cos = x => near(x) ? (wave(x, 1), H) : Math.cos(x);
  const atan2 = (y, x) => { const a = Math.atan2(y, x); if (!y || !x || !near(a) || !isFinite(x + y)) return a; wave(a, 0); const s = H, sl = W; wave(a, 1); const c = H, cl = W; mul(y, c); const p = H, pl = W + y * cl; mul(x, s); return a + ((p - H) + (pl - W - x * sl)) / (x * c + y * s); };
  // does this browser get them all right already? Then its own are quicker
  const own = (mine, its) => { for (let i = 1; i < 1500; i++) { const a = ((i * .6180339887498949) % 1 - .5) * (i % 2 ? 7 : 40), b = ((i * .7548776662466927) % 1 - .5) * 9; if (mine(a, b) !== its(a, b)) return mine; } return its; };
  return [own(sin, Math.sin), own(cos, Math.cos), own(atan2, Math.atan2)];
})();
