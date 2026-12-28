// ---------- roomier encounter maps: larger rooms, halls three squares wide, wider caves and towers, and fewer things in the way ----------
// They were drawn for looking down on. For walking through them in 3D, a hall one square wide is a crack in the wall. The sizes are in 07-dungeon.js, wherever it asks for D.roomy.
// Only in worlds of era 11 and later, so that no storyteller finds another dungeon where they had prepared one
let roomyHere = () => eraOf(world && world.T) > 10;
// a hall takes the squares beside it, but none that touches a room: there it narrows to the door, and nobody gets past the door
function wideHalls(D) {
  const W = D.w, room = i => [1, -1, W, -W].some(d => D.own[i + d] >= 0), halls = []; D.cell.forEach((c, i) => { if (c === 2) halls.push(i); });
  for (const i of halls) for (const d of [1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W]) { const j = i + d, x = j % W, y = (j / W) | 0; if (x < 1 || y < 1 || x > W - 2 || y > D.h - 2 || D.cell[j] || room(j)) continue; D.cell[j] = 2; D.shapes.push({ r: [x, y, 1, 1] }); }
}
// the same cave, half as large again, and nowhere so narrow that only one fits through
function wideCave(D, c) {
  const k = 1.4, w = D.w, W = D.w = Math.round(D.w * k), H = D.h = Math.round(D.h * k), n = new Uint8Array(W * H), inside = (x, y) => x > 1 && y > 1 && x < W - 2 && y < H - 2; for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) n[y * W + x] = c[Math.floor(y / k) * w + Math.floor(x / k)] || 0;
  const was = n.slice(), on = (x, y) => was[y * W + x]; for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) if (on(x, y) && ![1, -1].some(a => [1, -1].some(b => on(x + a, y) && on(x, y + b) && on(x + a, y + b)))) for (const [a, b] of [[1, 0], [0, 1], [1, 1]]) if (inside(x + a, y + b)) n[(y + b) * W + x + a] = 1;
  return n;
}
