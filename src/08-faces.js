// ---------- townsfolk markers: a small portrait that changes with the person's race ----------
const SKINS = L('#f0c9a0|#e0ab7c|#c58a5c|#9a643f|#6f452c'), HAIRS = L('#3a2a20|#6e4526|#a9662d|#d8b25c|#8d8a86|#b8482f'), COATS = L('#7d4b3a|#44688a|#8a6d2f|#6a4c7d|#4d7a5a|#a2553f|#55606e');
// the first match wins. size: of the head. ears: elf, small, wide (goblin), up (fox and jackal), fin. top: what is on the head. more: anything else on the face
const FACES = [
  [/used to be a dwarf/, { skin: '#b9bcc0', size: .92, beard: 1, hair: '#8f949c' }], [/shadow elf/, { skin: '#9a90b5', ears: 'elf', hair: '#e8e6ee' }], [/half-elf/, { ears: 'small' }], [/\belf\b/, { ears: 'elf', hair: ['#e6cf8a', '#cfd6d8', '#8a5a2e', '#5c7f5a'] }],
  [/dwarf/, { size: .96, beard: 1, hair: ['#a9562a', '#6e4526', '#8d8a86', '#3a2a20', '#c98b3c'] }], [/halfling/, { size: .82, top: 'curls', hair: ['#6e4526', '#a9662d', '#3a2a20'] }], [/gnome/, { size: .8, top: 'hat', beard: .5, hair: '#e9e4d8' }],
  [/orc/, { skin: ['#7f9a58', '#6b8a5a', '#8b9468'], size: 1.08, top: 'knot', more: 'tusks', ears: 'small', hair: '#2d2622' }], [/goblin/, { skin: ['#93ab45', '#7e9a3c', '#a9b053'], size: .82, ears: 'wide', top: 'bald', more: 'grin' }], [/dragonkin/, { skin: ['#b5543f', '#b98a3e', '#5f7f92', '#6f8f5a'], top: 'horns', more: 'snout' }],
  [/forgeborn|warforged|clockwork|construct/, { skin: ['#c39a4e', '#a8adb0', '#b8794a'], top: 'crest', more: 'metal' }], [/brass limbs/, { coat: '#c79a45' }], [/half-giant/, { size: 1.22, beard: .6 }], [/grave-touched|revenant/, { skin: '#c3cdb8', more: 'hollow', hair: '#4b4a48' }], [/^shade/, { skin: '#4a4658', top: 'hood', more: 'glow' }], [/faded|lost human/, { skin: '#cfd0d2', hair: '#9a9ca3', coat: '#8b8e96' }],
  [/crystal/, { skin: '#a9d3dc', top: 'shards' }], [/star-touched/, { skin: '#b7a6d8', top: 'star', hair: '#4b3f7a' }], [/tortoise/, { skin: '#8fa65c', top: 'bald', more: 'shell' }], [/sea-born|seal/, { skin: '#86b3b5', ears: 'fin', hair: '#2f5f6b' }], [/jackal/, { skin: '#c59a5e', ears: 'up', top: 'bald', more: 'muzzle' }], [/fox/, { skin: '#d4783a', ears: 'up', top: 'bald', more: 'muzzle' }],
  [/fire-touched/, { skin: '#c9694a', top: 'flame' }], [/air-touched/, { skin: '#c3d6e6', top: 'wind' }], [/water-touched/, { skin: '#5fa3bd', top: 'waves' }], [/earth-touched/, { skin: '#9a7f64', top: 'rocks' }], [/satyr/, { top: 'curled', beard: .45, ears: 'small', hair: '#6e4526' }], [/pixie/, { size: .7, ears: 'elf', more: 'wings', hair: ['#d98ab0', '#8ac0d9', '#e6cf8a'] }], [/dryad/, { skin: '#a98a5e', top: 'leaves' }]
];
const faceMix = new Map();
function faceOf(folk, seed) {
  const k = folk + '|' + seed; let v = faceMix.get(k); if (v) return v;
  const q = (FACES.find(f => f[0].test(folk)) || [0, {}])[1], pick = (l, n) => Array.isArray(l) ? l[(seed >>> n) % l.length] : l;
  v = { size: 1, top: 'hair', ...q, skin: pick(q.skin || SKINS, 3), hair: pick(q.hair || HAIRS, 7), coat: pick(q.coat || COATS, 11), cut: (seed >>> 15) % 3 }; if (faceMix.size > 900) faceMix.clear(); faceMix.set(k, v); return v;
}
// drawn inside a marker of radius r. Line-art palettes get the same shapes in ink
function drawFace(g, x, y, r, folk, seed) {
  const f = faceOf(folk || 'human', seed >>> 0), col = !!INK.ground, ink = col ? '#2a211b' : INK.ink, C = c => col ? c : INK.paper, H = c => col ? c : INK.ink, R = .43 * f.size, cy = .02 + (1 - f.size) * .22;
  g.save(); g.beginPath(); g.arc(x, y, r - 1, 0, 7); g.clip(); g.translate(x, y); g.scale(r, r); g.lineWidth = .07; g.strokeStyle = ink; g.lineJoin = g.lineCap = 'round';
  const poly = (p, c) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0] * R, cy + q[1] * R) : g.moveTo(q[0] * R, cy + q[1] * R)); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); }, blob = (a, b, w, h, c, line = 1) => { g.beginPath(); g.ellipse(a * R, cy + b * R, w * R, h * R, 0, 0, 7); g.fillStyle = c; g.fill(); if (line) g.stroke(); }, both = p => { for (const s of [-1, 1]) p(s); };
  // behind the head
  if (f.more === 'wings') both(s => blob(s * 1.5, .5, .75, 1.15, col ? '#d9ecf2' : INK.paper));
  if (f.more === 'shell') { g.beginPath(); g.arc(0, .55, .82, Math.PI, 0); g.fillStyle = C('#6e6a3a'); g.fill(); g.stroke(); }
  if (f.top === 'hood') blob(0, .1, 1.45, 1.6, C('#2b2836'));
  if (f.top === 'shards') both(s => { poly([[s * .15, -.6], [s * .35, -1.75], [s * .75, -.5]], C('#6fc0d6')); poly([[s * .55, -.4], [s * 1.15, -1.2], [s * 1, 0]], C('#8fd3e2')); });
  if (f.top === 'flame') poly([[-1.02, .1], [-1.1, -.9], [-.55, -.7], [-.3, -1.7], [.15, -1], [.6, -1.5], [.75, -.75], [1.15, -.8], [1.02, .1]], C('#f0a03c'));
  if (f.top === 'wind') poly([[-1.02, .15], [-1.7, -.3], [-1.15, -.45], [-1.75, -1.05], [-.9, -.95], [-1.1, -1.55], [-.1, -1.2], [.7, -1.1], [1.05, -.5], [1.02, .1]], C('#eef5fb'));
  if (f.top === 'waves') poly([[-1.05, .75], [-1.35, .2], [-1.1, -.5], [-.7, -1.15], [.1, -1.6], [.75, -1.4], [.95, -.95], [.5, -1.05], [1.1, -.45], [1.35, .2], [1.05, .75]], C('#3f8fc4'));
  if (f.top === 'rocks') poly([[-1.05, .1], [-1.2, -.6], [-.75, -.75], [-.7, -1.25], [-.1, -1.2], [0, -1.5], [.55, -1.4], [.65, -.95], [1.15, -.8], [1.05, .1]], C('#7d776e'));
  if (f.top === 'leaves') for (const [a, b] of [[-.95, -.15], [.95, -.15], [-.75, -.75], [.75, -.75], [0, -1.05]]) blob(a, b, .5, .42, C('#5f8f4a'));
  if (f.top === 'hair' && f.cut === 1) blob(0, .25, 1.22, 1.25, H(f.hair));
  if (f.top === 'horns') both(s => poly([[s * .45, -.65], [s * 1.25, -1.55], [s * .95, -.2]], C('#e8dcc0')));
  // shoulders
  g.beginPath(); g.ellipse(0, 1.02, .72 * Math.min(1.1, f.size + .06), .46, 0, 0, 7); g.fillStyle = C(f.coat); g.fill(); g.stroke();
  // ears
  if (f.ears === 'elf') both(s => poly([[s * .8, -.25], [s * 1.75, -.75], [s * .85, .35]], C(f.skin)));
  if (f.ears === 'small') both(s => poly([[s * .85, -.2], [s * 1.35, -.4], [s * .88, .3]], C(f.skin)));
  if (f.ears === 'wide') both(s => poly([[s * .75, -.4], [s * 2.1, -.45], [s * .85, .45]], C(f.skin)));
  if (f.ears === 'up') both(s => poly([[s * .15, -.75], [s * .75, -1.8], [s * 1, -.2]], C(f.skin)));
  if (f.ears === 'fin') both(s => poly([[s * .85, -.4], [s * 1.6, -.6], [s * 1.35, 0], [s * 1.6, .4], [s * .85, .3]], C('#5f9aa3')));
  // head
  if (f.more === 'metal') { g.beginPath(); g.rect(-R * .95, cy - R * .95, R * 1.9, R * 1.95); g.fillStyle = C(f.skin); g.fill(); g.stroke(); } else blob(0, 0, 1, 1.05, C(f.skin));
  if (f.beard) { const b = f.beard; g.beginPath(); g.moveTo(-R * .98, cy + R * .1); g.quadraticCurveTo(-R * .9, cy + R * (.9 + b), 0, cy + R * (1 + b * .75)); g.quadraticCurveTo(R * .9, cy + R * (.9 + b), R * .98, cy + R * .1); g.quadraticCurveTo(0, cy + R * .75, -R * .98, cy + R * .1); g.fillStyle = C(f.hair); g.fill(); g.stroke(); }
  // hair and hats
  const cap = low => { g.beginPath(); g.arc(0, cy, R * 1.08, Math.PI * (1 + low), Math.PI * (2 - low)); g.quadraticCurveTo(0, cy - R * (f.cut === 2 ? .15 : .75), -Math.cos(Math.PI * low) * R * 1.08, cy - Math.sin(Math.PI * low) * R * 1.08); g.closePath(); g.fillStyle = H(f.hair); g.fill(); g.stroke(); };
  if (f.top === 'hair' || f.top === 'star' || f.top === 'curled') cap(.06);
  if (f.top === 'curls') for (const [a, b] of [[-.85, -.45], [-.45, -.9], [.05, -1.02], [.5, -.88], [.88, -.4]]) blob(a, b, .4, .38, H(f.hair));
  if (f.top === 'hat') poly([[-1.2, -.35], [.3, -2.1], [1.2, -.35]], C(L('#b8432f|#3f6f9a|#7a4f97')[f.cut]));
  if (f.top === 'knot') { blob(0, -1.25, .32, .36, H(f.hair)); cap(.2); }
  if (f.top === 'crest') { poly([[-.18, -.3], [-.18, -1.25], [.18, -1.25], [.18, -.3]], C('#dcd6c4')); poly([[-.98, -.42], [-.12, -.2], [-.12, -.42], [-.98, -.68]], C('#6b6f74')); poly([[.98, -.42], [.12, -.2], [.12, -.42], [.98, -.68]], C('#6b6f74')); poly([[-1.05, .5], [1.05, .5], [.9, 1.12], [-.9, 1.12]], C(f.skin)); }
  if (f.top === 'star') poly([[0, -1.95], [.18, -1.5], [.6, -1.45], [.28, -1.2], [.38, -.75], [0, -1], [-.38, -.75], [-.28, -1.2], [-.6, -1.45], [-.18, -1.5]], C('#f4d76a'));
  if (f.top === 'curled') both(s => { g.beginPath(); g.arc(s * R * .95, cy - R * .6, R * .42, 0, 7); g.fillStyle = C('#d9c39a'); g.fill(); g.stroke(); g.beginPath(); g.arc(s * R * .95, cy - R * .6, R * .14, 0, 7); g.stroke(); });
  // face
  if (f.more === 'muzzle') { blob(0, .5, .5, .42, C('#f1e4cc')); blob(0, .28, .17, .13, ink, 0); }
  if (f.more === 'snout') { blob(0, .5, .62, .4, C(f.skin)); both(s => blob(s * .22, .42, .08, .08, ink, 0)); }
  const eye = f.more === 'glow' ? (col ? '#e9e27a' : INK.paper) : f.more === 'metal' && col ? '#4fc6ea' : ink; if (f.more === 'glow' && !col) blob(0, 0, 1, 1.05, INK.ink); if (f.more === 'hollow') both(s => blob(s * .38, -.02, .24, .22, col ? '#7f8a78' : INK.paper, 0)); both(s => blob(s * .38, 0, f.more === 'glow' ? .19 : .13, f.more === 'glow' ? .15 : .16, eye, 0));
  if (f.more === 'tusks') both(s => poly([[s * .2, .62], [s * .33, .2], [s * .48, .6]], C('#f4ecd6')));
  if (f.more === 'grin') { g.beginPath(); g.arc(0, cy + R * .3, R * .4, .25, Math.PI - .25); g.stroke(); }
  g.restore();
}
