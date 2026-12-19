/* The shell of apartment 21: floors, walls, doors, windows, terrace edge. Positions come from plan.js, which was read from
   the drawing. Metres; x to the right of the sheet, z down the sheet. Heights are assumed. */
BOOT.push(() => {
'use strict';
const T = THREE, K = KIT, D = PLAN, TOP = D.H + .02;
const H = window.HOME = { pieces: [], moving: {}, items: {}, keys: {}, doors: {}, screens: {}, taps: [], showers: [], lamps: [], H: D.H, rects: [], circles: [] };
const root = H.root = new T.Group(); root.position.set(K.OX, 0, K.OZ);
const E = H.E = Math.PI / 2, S = H.S = 0, W = H.W = -Math.PI / 2, N = H.N = Math.PI; /* the way a piece faces: +x, +z, -x, -z */
const P = H.P = (x = 0, z = 0, y = 0, g = '') => new K.Piece(root, x, z, y).by(g);
/* a piece drawn around its own back edge, then set down at x, z and turned */
H.at = (x, z, rot = 0, g = '', y = 0) => { const p = new K.Piece(root).by(g); p.g.position.set(x, y, z); p.g.rotation.y = rot; p.rot = rot; return p; };
const put = H.put = (p, t, d, how, item, shadow) => { p.done(item, shadow); p.t = t; p.d = d; p.how = how; p.y0 = p.g.position.y; H.pieces.push(p); return p; };
const wave = H.wave = (a, b, z) => a + (b - a) * K.clamp((z + 4.2) / 28.4); /* the build runs from the terrace to the bedrooms */
const block = H.block = (x0, x1, z0, z1) => H.rects.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]);
const key = H.key = (k, sp = 5) => { H.keys[k] = sp; return k; };
const item = H.item = (id, k, act, size) => { H.items[id] = { k, act, size }; return id; };
const flipper = H.flipper = k => ({ flip: k });
H.use = (k, x, z, face, say, pose = 'use') => () => ({ at: [x, z], face, pose, on: k, key: say });

H.stages = [['drawing', 0, 4.6], ['floors', 4.6, 9], ['walls', 9, 12.6], ['openings', 12.6, 15.6], ['fitted', 15.6, 20], ['furniture', 20, 25.6], ['lights', 25.6, 30]]; H.total = 30;
const inPoly = H.inPoly = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
K.outdoor = (x, z) => !inPoly(D.footprint, x, z);
H.roomAt = (x, z) => { for (const k in D.rooms) if (inPoly(D.rooms[k], x, z)) return k; return null; };

/* ---------- floors ---------- */
H.slab = [[0, 0], [0, -3.8], [4.4, -3.8], [4.4, -4.2], [8.2, -4.2], [8.2, -3.8], [12.8, -3.8], [12.8, -3.5], [12.6, -3.5], [12.6, .7], [12.5, .7], [12.5, 2.25], [8.55, 2.25], [8.55, 1.05], [4.65, 1.05], [4.65, .05], [0, .05]];
{
  const p = P(); p.ext(D.footprint, -.12, -.004, 'slab'); p.ext(H.slab, -.12, -.005, 'slab'); put(p, 4.6, .9, 'slab', 'floor');
  const lay = (names, mat, y, t, d) => { const f = P(); names.forEach(n => f.flat(typeof n === 'string' ? D.rooms[n] : n, y, mat)); put(f, t, d, 'lay', 'floor', false).lay = mat; };
  const gap = n => { const o = D.openings[n]; return [[o[0], o[2]], [o[1], o[2]], [o[1], o[3]], [o[0], o[3]]]; };
  lay(['majlis', 'reception', 'dining', 'salon', 'living', 'corridor', 'wash', ...['archMajlis', 'diningSlide', 'dining', 'main', 'guest', 'terraceDoor'].map(gap)], 'stone', 0, 5.2, 3.6);
  lay(['lobby', 'dressing', 'master', 'bed1', 'bed2', 'bed3', ...['master', 'bed1', 'bed2', 'bed3'].map(gap)], 'planks', .0004, 5.2, 3.6);
  lay(['guestWc', 'wc2', 'maid', 'kitchen', 'store', 'masterBath', 'bath1', 'bath2', ...['guestWc', 'wc2', 'maid', 'kitchen', 'store', 'masterBath', 'bath1', 'bath2'].map(gap)], 'bathTile', .0008, 5.4, 3.4);
  lay(['terrace'], 'paver', .0002, 5, 3.2);
}

/* ---------- walls ---------- */
H.caps = {};
for (const g of 'NSEWP') {
  const p = P(0, 0, 0, g); D.walls[g].forEach(pts => p.ext(pts, 0, TOP, 'wall'));
  for (const n in D.openings) { const o = D.openings[n]; if (o[6] !== g) continue; p.box(o[0], o[1], o[5], TOP, o[2], o[3], 'wall', { sharp: 1 }); if (o[4] > 0) p.box(o[0], o[1], 0, o[4], o[2], o[3], 'wall', { sharp: 1 }); }
  put(p, 9, 3.2, 'cut', 'wall');
  const grp = new T.Group(), m = new T.MeshBasicMaterial({ color: 0xffffff }); m.color = K.poche.value;
  D.walls[g].forEach(pts => grp.add(new T.Mesh(new T.ShapeGeometry(new T.Shape(pts.map(q => new T.Vector2(q[0], -q[1])))).rotateX(-Math.PI / 2), m))); root.add(grp); H.caps[g] = grp;
}
{ /* paint and tile on the room side of every wall, and the skirting */
  const coat = { majlis: 'sage', bed1: 'clay', bed3: 'sky', guestWc: 'tileW', wc2: 'tileW', masterBath: 'tileW', bath1: 'tileW', bath2: 'tileW' }, wet = new Set(['guestWc', 'wc2', 'masterBath', 'bath1', 'bath2', 'kitchen', 'store']), skin = {}, skirt = {};
  for (const [r, ax, az, bx, bz, y0, y1, g, nx, nz] of D.faces) {
    const L = Math.hypot(bx - ax, bz - az), a = Math.atan2(-(bz - az), bx - ax), strip = (p, w, lo, hi, mat) => p.add(new T.BoxGeometry(L, hi - lo, w), mat, { at: [(ax + bx) / 2 + nx * w / 2, (lo + hi) / 2, (az + bz) / 2 + nz * w / 2], rot: [0, a, 0] });
    if (coat[r]) strip(skin[g] ??= P(0, 0, 0, g), .006, y0, y1 >= D.H ? TOP : y1, coat[r]);
    if (!wet.has(r) && y0 === 0 && L > .06) strip(skirt[g] ??= P(0, 0, 0, g), .014, 0, .09, 'skirt');
  }
  for (const g in skin) put(skin[g], 9, 3.2, 'cut', 'wall', false); for (const g in skirt) put(skirt[g], 14.4, .9, 'rise', 'wall', false);
}
for (const r of D.rects) H.rects.push(r);

/* ---------- windows ---------- */
/* one opening: u runs along it, v across it, positive to the outside */
const across = o => { const g = o[6], flat = g === 'N' || g === 'S' || (g === 'P' && o[1] - o[0] > o[3] - o[2]), s = g === 'N' || g === 'W' ? -1 : 1, m = flat ? (o[2] + o[3]) / 2 : (o[0] + o[1]) / 2; return { flat, s, m, a: flat ? o[0] : o[2], b: flat ? o[1] : o[3], half: (flat ? o[3] - o[2] : o[1] - o[0]) / 2,
  box(p, u0, u1, y0, y1, v0, v1, mat, opt) { const c = m + s * v0, d = m + s * v1, lo = Math.min(c, d), hi = Math.max(c, d); return flat ? p.box(u0, u1, y0, y1, lo, hi, mat, opt) : p.box(lo, hi, y0, y1, u0, u1, mat, opt); }, pt: (u, v) => flat ? [u, m + s * v] : [m + s * v, u] }; };
H.sky = [];
const sharp = { sharp: 1 };
const drape = (p, q, u0, u1, v, y0, y1, mat) => { const n = Math.max(10, Math.round((u1 - u0) / .016)), a = [], b = []; for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, w = Math.sin(i * .95) * .028; a.push(q.pt(u, v + w)); b.unshift(q.pt(u, v + w + .012)); } p.ext([...a, ...b], y0, y1, mat); };
const win = (n, curtain, low) => {
  const o = D.openings[n], g = o[6], q = across(o), { a, b } = q, y0 = o[4], y1 = o[5], c = q.pt((a + b) / 2, 0), t = wave(12.8, 14.4, c[1]), p = P(c[0], c[1], y0, g), f = .05, mid = (a + b) / 2;
  q.box(p, a, b, y0, y0 + f, -.04, .05, 'metal', sharp); q.box(p, a, b, y1 - f, y1, -.04, .05, 'metal', sharp); q.box(p, a, a + f, y0, y1, -.04, .05, 'metal', sharp); q.box(p, b - f, b, y0, y1, -.04, .05, 'metal', sharp);
  if (b - a > .8) for (const [s, e, v] of [[a + f, mid + .025, -.012], [mid - .025, b - f, .022]]) { q.box(p, s, s + .045, y0 + f, y1 - f, v - .014, v + .014, 'metal', sharp); q.box(p, e - .045, e, y0 + f, y1 - f, v - .014, v + .014, 'metal', sharp); q.box(p, s, e, y0 + f, y0 + f + .045, v - .0135, v + .0135, 'metal', sharp); q.box(p, s, e, y1 - f - .045, y1 - f, v - .0135, v + .0135, 'metal', sharp); q.box(p, s + .03, e - .03, y0 + f + .03, y1 - f - .03, v - .003, v + .003, 'glass', sharp); }
  else q.box(p, a + f, b - f, y0 + f, y1 - f, -.003, .003, 'frost', sharp);
  q.box(p, a - .03, b + .03, y0 - .03, y0, -q.half - .025, -.04, 'marble', { r: .003 }); put(p, t, 1.2, 'rise', item('win_' + n, 'window', null, [Math.round((b - a) * 100)]));
  const i0 = q.pt(a + f, -q.half), i1 = q.pt(b - f, -q.half), dir = q.pt(0, -1), z0 = q.pt(0, 0); H.sky.push([...i0, ...i1, dir[0] - z0[0], dir[1] - z0[1], 1]);
  if (curtain) { const y = low ? y0 - .06 : .02, e = .34, h = 2.72, r = P(c[0], c[1], h, g), v = -q.half - .085; for (const [s, k] of [[a - .16, a - .16 + e], [b + .16 - e, b + .16]]) drape(r, q, s, k, v, y, h, curtain); q.box(r, a - .22, b + .22, h - .005, h + .02, v - .03, v + .03, 'brass', { r: .004 }); put(r, wave(21, 24.6, c[1]), 1, 'hang', 'curtain'); }
};
win('wMajlis', 'drapeG', true); win('wDining', 'drape'); win('wSalon', 'drape', true); win('wLiving', 'drape', true); win('wKitchen'); win('wBed3', 'drape', true); win('wBath1'); win('wBed1', 'drape'); win('wBed2', 'drape'); win('wMaster', 'drape'); win('wMaid'); win('wGuest');

/* ---------- doors: hinge, closed and open directions as drawn ---------- */
const door = (n, hx, hz, shut, open, L, big) => {
  const o = D.openings[n], g = o[6], q = across(o), { a, b, half } = q, c = q.pt((a + b) / 2, 0), leaf = big ? 'walnut' : 'oak', p = P(c[0], c[1], 0, g), v = half + .012, j = .055;
  q.box(p, a, a + j, 0, 2.2, -v, v, leaf, { r: .003, along: 'y' }); q.box(p, b - j, b, 0, 2.2, -v, v, leaf, { r: .003, along: 'y' }); q.box(p, a, b, 2.125, 2.2, -v, v, leaf, { r: .003 });
  const X = hx - open[0] * .035, Z = hz - open[1] * .035, d = p.part(X, 0, Z); d.box(X, X + L, .008, 2.12, Z - .022, Z + .022, leaf, { along: 'y', r: .003 });
  if (big) { for (let i = 1; i < 5; i++) d.box(X + .08, X + L - .08, i * .42 - .006, i * .42 + .006, Z - .0245, Z + .0245, 'brass', sharp); for (const s of [-1, 1]) d.box(X + L - .1, X + L - .075, .75, 1.45, Z + s * .05 - .01, Z + s * .05 + .01, 'brass', { r: .004 }); }
  else for (const s of [-1, 1]) { d.box(X + L - .17, X + L - .05, 1.02, 1.04, Z + s * .05 - .008, Z + s * .05 + .008, 'brass', { r: .004 }); d.box(X + L - .07, X + L - .05, 1.02, 1.04, Z + s * .035 - .02, Z + s * .035 + .02, 'brass', { r: .004 }); }
  const ang = w => Math.atan2(-w[1], w[0]), r0 = ang(shut); let r1 = ang(open) - r0; r1 = Math.atan2(Math.sin(r1), Math.cos(r1)); const k = key('door_' + n, 4.5); H.moving[k] = t => { d.g.rotation.y = r0 + r1 * t * .97; }; H.moving[k](0);
  H.doors[k] = { x: c[0], z: c[1], out: !!big }; put(p, wave(12.8, 14.4, c[1]), 1.2, 'rise', item(k, big || 'door', flipper(k)));
};
const Xp = [1, 0], Xn = [-1, 0], Zp = [0, 1], Zn = [0, -1];
door('guest', 4.3, 8.4, Xn, Zn, .98, 'guestEntry'); door('main', 4.7, 9.98, Zn, Xp, .97, 'entry'); door('dining', 4.7, 5.73, Zn, Xp, .87); door('guestWc', 2, 8.18, Zn, Xn, .77); door('wc2', 5.45, 11.58, Zn, Xn, .77);
door('kitchen', 8.4, 11.61, Zp, Xp, .87); door('maid', 6.65, 12.21, Zp, Xn, .77); door('store', 6.45, 14.81, Zp, Xn, .77); door('master', 6.2, 17.01, Zp, Xn, .87); door('bed3', 8.4, 17.98, Zn, Xp, .87);
door('masterBath', 2.7, 18.68, Zn, Xn, .77); door('bath2', 6.8, 18.61, Zp, Xn, .77); door('bath1', 9.85, 18.61, Zp, Xp, .77); door('bed1', 8.4, 18.87, Zp, Xp, .86); door('bed2', 7.98, 20.1, Xn, Zp, .87);
{ /* glass doors that slide: to the terrace, and between dining and living */
  const leafs = (p, x0, x1, z, y1, mat, f = .05) => { p.box(x0, x1, .015, .015 + f * 1.5, z - .018, z + .018, 'metal', sharp); p.box(x0, x1, y1 - f, y1, z - .018, z + .018, 'metal', sharp); p.box(x0, x0 + f, .015, y1, z - .0185, z + .0185, 'metal', sharp); p.box(x1 - f, x1, .015, y1, z - .0185, z + .0185, 'metal', sharp); p.box(x0 + .03, x1 - .03, .06, y1 - .03, z - .004, z + .004, mat, sharp); };
  let p = P(9.5, 2.3, 0, 'N'); p.box(8.6, 10.4, 2.35, 2.4, 2.24, 2.38, 'metal', sharp); p.box(8.6, 10.4, 0, .014, 2.24, 2.38, 'metal', sharp); p.box(8.6, 8.64, 0, 2.4, 2.24, 2.38, 'metal', sharp); p.box(10.36, 10.4, 0, 2.4, 2.24, 2.38, 'metal', sharp); leafs(p, 9.48, 10.37, 2.275, 2.35, 'glass');
  const a = p.part(8.63, 0, 2.335); leafs(a, 8.63, 9.55, 2.335, 2.35, 'glass'); a.box(8.66, 8.675, .95, 1.25, 2.355, 2.385, 'brass', { r: .004 });
  let k = key('door_terrace', 3.6); H.moving[k] = t => { a.g.position.x = 8.63 - 9.5 + t * .8; }; H.doors[k] = { x: 9.02, z: 2.3 }; put(p, 13, 1.2, 'rise', item(k, 'slide', flipper(k), [180])); H.sky.push([8.66, 2.4, 10.34, 2.4, 0, 1, 1.4]);
  p = P(6.2, 6.13, 0, 'P'); p.box(4.75, 8.2, 2.36, 2.43, 6.1, 6.19, 'metal', sharp); const b = p.part(5.3, 0, 6.125), c = p.part(6.18, 0, 6.168); leafs(b, 5.3, 6.22, 6.125, 2.36, 'frost'); leafs(c, 6.18, 7.1, 6.168, 2.36, 'frost'); for (const [q, x0, z] of [[b, 5.3, 6.125], [c, 6.18, 6.168]]) for (let i = 1; i < 4; i++) q.box(x0 + .03, x0 + .89, i * .59 - .008, i * .59 + .008, z - .012, z + .012, 'metal', sharp);
  k = key('door_diningSlide', 3.6); H.moving[k] = t => { b.g.position.x = 5.3 - 6.2 - t * .58; c.g.position.x = 6.18 - 6.2 + t * .78; }; H.doors[k] = { x: 6.2, z: 6.3 }; put(p, 13.6, 1.2, 'rise', item(k, 'slide', flipper(k), [180]));
  block(9.5, 10.4, 2.2, 2.4);
}

/* ---------- terrace edge ---------- */
{
  const p = P(), h = 1.05, c = .05; for (const [a, b, d, e] of [[0, .2, -3.8, 0], [.2, 4.4, -3.8, -3.6], [4.4, 4.6, -4.2, -3.6], [8, 8.2, -4.2, -3.6], [8.2, 12.8, -3.8, -3.6], [12.4, 12.6, -3.6, .7], [12.6, 12.8, -3.6, -3.5], [12.3, 12.5, .7, 2.2]]) { p.box(a, b, -.1, h, d, e, 'parapet', sharp); p.box(a - .02, b + .02, h, h + c, d - .02, e + .02, 'quartz', { r: .004 }); block(a, b, d, e); }
  put(p, 12.9, 1.2, 'rise', 'rail'); const r = P(); r.box(4.6, 8, .06, 1.04, -4.183, -4.167, 'glass', sharp); r.box(4.6, 8, 1.04, 1.09, -4.205, -4.145, 'brass', { r: .006 }); r.box(4.6, 8, 0, .06, -4.2, -4.15, 'metal', sharp); put(r, 13.6, 1.1, 'rise', 'rail'); block(4.6, 8, -4.2, -4.15);
  item('rail', 'rail', p => { const z = K.clamp(p.z, -3.2, 1.6), x = K.clamp(p.x, .6, 12); if (p.x < .6 && p.z > -3.4) return { at: [.54, K.clamp(p.z, -3.2, -.5)], face: W, pose: 'rail', key: 'rail' }; if (p.x > 11.9 && p.z > -3.4) return { at: [p.z < .5 ? 12.04 : 11.94, z], face: E, pose: 'rail', key: 'rail' }; return { at: [x, x > 4.8 && x < 7.8 ? -3.84 : -3.28], face: N, pose: 'rail', key: 'rail' }; });
}
});
