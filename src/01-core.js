// ---------- core: deterministic randomness, noise, small helpers ----------
// The generators must give the same world on every computer, so terrain code
// uses only + - * / and sqrt (exact in every browser), never sin/pow/exp.
// Towns and dungeons may use Sin, Cos, Atan2 and Hypot from 01-exact.js, but not Math's own.

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dist = (ax, ay, bx, by) => Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
const L = s => s.split('|');

function mix32(h) {
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
function hashStr(s) {
  let h = 2166136261;
  s = String(s);
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return mix32(h);
}
const hash3 = (seed, x, y) => mix32(seed ^ Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul((y | 0) + 0x3c6ef, 0x165667b1));
const hash01 = (seed, x, y) => hash3(seed, x, y) / 4294967296;

function makeRng(seed) {
  let a = (typeof seed === 'number' ? seed : hashStr(seed)) | 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.twin = () => makeRng(a);                      // another that will throw the same numbers from here on
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.range = (lo, hi) => lo + r() * (hi - lo);
  r.chance = p => r() < p;
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.shuffle = arr => {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  };
  // pick n different entries
  r.some = (arr, n) => r.shuffle(arr.slice()).slice(0, n);
  r.weighted = pairs => {
    let tot = 0; for (const p of pairs) tot += p[1];
    let v = r() * tot;
    for (const p of pairs) { v -= p[1]; if (v < 0) return p[0]; }
    return pairs[pairs.length - 1][0];
  };
  return r;
}

// Gradient noise, roughly -1..1
const GRADS = [1, 0, -1, 0, 0, 1, 0, -1, .7071, .7071, -.7071, .7071, .7071, -.7071, -.7071, -.7071];
function makeNoise(seed) {
  const r = makeRng(seed), p = new Uint8Array(512), base = [];
  for (let i = 0; i < 256; i++) base.push(i);
  r.shuffle(base);
  for (let i = 0; i < 512; i++) p[i] = base[i & 255];
  const n = (x, y) => {
    const xf = Math.floor(x), yf = Math.floor(y), X = xf & 255, Y = yf & 255;
    x -= xf; y -= yf;
    const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10);
    const a = p[X] + Y, b = p[X + 1] + Y;
    const g = (h, gx, gy) => { h = (h & 7) << 1; return GRADS[h] * gx + GRADS[h + 1] * gy; };
    const n00 = g(p[a], x, y), n10 = g(p[b], x - 1, y), n01 = g(p[a + 1], x, y - 1), n11 = g(p[b + 1], x - 1, y - 1);
    const l1 = n00 + u * (n10 - n00), l2 = n01 + u * (n11 - n01);
    return (l1 + v * (l2 - l1)) * 1.5;
  };
  n.fbm = (x, y, oct) => {
    let s = 0, a = .5;
    for (let i = 0; i < oct; i++) { s += a * n(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; }
    return s;
  };
  n.ridge = (x, y, oct) => {
    let s = 0, a = .5;
    for (let i = 0; i < oct; i++) { const v = 1 - Math.abs(n(x, y)); s += a * v * v; x = x * 2.03 + 5.3; y = y * 2.03 + 11.9; a *= .5; }
    return s;
  };
  return n;
}

// Binary min-heap over typed arrays: fast enough for flood fills of the whole map
class Heap {
  constructor(cap) { this.k = new Float64Array(cap); this.v = new Int32Array(cap); this.n = 0; }
  push(key, val) {
    if (this.n === this.k.length) {
      const k = new Float64Array(this.n * 2), v = new Int32Array(this.n * 2);
      k.set(this.k); v.set(this.v); this.k = k; this.v = v;
    }
    let i = this.n++;
    const K = this.k, V = this.v;
    while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= key) break; K[i] = K[p]; V[i] = V[p]; i = p; }
    K[i] = key; V[i] = val;
  }
  pop() {
    const K = this.k, V = this.v, top = V[0];
    this.topKey = K[0];
    const key = K[--this.n], val = V[this.n], n = this.n;
    let i = 0;
    for (;;) {
      let c = 2 * i + 1; if (c >= n) break;
      if (c + 1 < n && K[c + 1] < K[c]) c++;
      if (K[c] >= key) break;
      K[i] = K[c]; V[i] = V[c]; i = c;
    }
    K[i] = key; V[i] = val;
    return top;
  }
}

// Label connected groups of cells. test(i) says which cells belong.
function components(w, h, test) {
  const id = new Int32Array(w * h).fill(-1), list = [], st = [];
  for (let s = 0; s < w * h; s++) {
    if (id[s] >= 0 || !test(s)) continue;
    const c = { id: list.length, size: 0, edge: false, cells: [] };
    id[s] = c.id; st.push(s);
    while (st.length) {
      const i = st.pop(), x = i % w, y = (i / w) | 0;
      c.cells.push(i); c.size++;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) c.edge = true;
      if (x > 0 && id[i - 1] < 0 && test(i - 1)) { id[i - 1] = c.id; st.push(i - 1); }
      if (x < w - 1 && id[i + 1] < 0 && test(i + 1)) { id[i + 1] = c.id; st.push(i + 1); }
      if (y > 0 && id[i - w] < 0 && test(i - w)) { id[i - w] = c.id; st.push(i - w); }
      if (y < h - 1 && id[i + w] < 0 && test(i + w)) { id[i + w] = c.id; st.push(i + w); }
    }
    list.push(c);
  }
  return { id, list };
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
  return dist(px, py, ax + dx * t, ay + dy * t);
}
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const an = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
