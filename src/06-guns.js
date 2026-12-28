// ---------- more gun shops in swashbuckling worlds, from the thirteenth era of a world on (09-update.js) ----------
// Each takes a house nobody uses, with dice of its own, so that everything else in town stays as it is
const GUN_SHOPS = { town: 1, city: 2, capital: 3 }, isGunShop = s => /gunsmith|powder/i.test(s.type || '');
const GUNSMITH = shopRow(['Gunsmith', 'Pistols and muskets, made, mended and tried out in the yard', "{S}'s Firearms|The {A} Flintlock|The {A} Musket|Lock, Stock & {N}|{S} & {N}, Gunsmiths", 'Flintlock pistol=250|Rifled musket=500|Blunderbuss=400|Pocket pistol=220|Ten bullets=3']);
function gunShops(world, poi, C) {
  const theme = world.doc.params.theme; if (theme !== 'pirate' || poi.ruined) return; const many = GUN_SHOPS[poi.kind] || (hash01(83, poi.seed % 9973, 1) < .5 ? 1 : 0), near = (b, l) => l.reduce((m, q) => Math.min(m, dist(b.m[0], b.m[1], q[0], q[1])), 9);
  for (let k = 1; k <= many; k++) {
    const id = 'x-gun' + k, e = (poi.shopEdits || {})[id] || {}; if (e.gone || C.shops.some(s => s.id === id)) continue; const r = makeRng(poi.seed + hashStr(id)), have = C.shops.filter(s => isGunShop(s) && s.at).map(s => s.at), kept = poi.insides || {};
    let b = null, bd = 1e9; for (const q of C.buildings) { if (q.far || q.home || q.shop || kept[houseRef(q)]) continue; let d = 1e9; for (const l of C.mains) for (let i = 1; i < l.length; i++) d = Math.min(d, segDist(q.m[0], q.m[1], l[i - 1][0], l[i - 1][1], l[i][0], l[i][1])); d += Math.max(0, C.R * .5 - near(q, have)) + hash01(84 + k, Math.round(q.m[0] * 9999), Math.round(q.m[1] * 9999)) * C.R * .12; if (d < bd) { bd = d; b = q; } }
    if (!b) return; const who = person(theme, r, poi), s = { id, type: GUNSMITH.type, purpose: GUNSMITH.purpose, name: fillName(r.pick(GUNSMITH.names), theme, r, who), owner: who.name, folk: who.folk, trait: r.pick(COMMON_TRAITS), secret: r.pick(COMMON_SECRETS), wares: GUNSMITH.wares.map(w => [...w]), ...e }; b.shop = s; s.at = b.m; C.shops.push(s);
  }
}
