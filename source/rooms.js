/* Loose furniture, plants, lamps, televisions, pictures and the ceiling. Sofas, beds, tables, desks and chairs stand where
   the drawing puts them; rugs, curtains, pictures, lamps, plants and tableware are added to make it feel lived in. */
BOOT.push(() => {
'use strict';
const T = THREE, K = KIT, H = HOME, { P, at, put, item, key, flipper, block, wave, E, S, W, N } = H, sharp = { sharp: 1 };
const when = z => wave(20.2, 23.8, z); let serial = 0; const id = k => k + '_' + (++serial);
/* from a piece's own measure to the plan */
const out = (x, z, rot) => (lx, lz) => [x + lx * Math.cos(rot) + lz * Math.sin(rot), z - lx * Math.sin(rot) + lz * Math.cos(rot)];
/* sit or lie: the nearest place to the click */
const places = (list, say, pose) => q => { let b = null, d = 1e9; for (const s of list) { const e = Math.hypot(q.x - s.seat[0], q.z - s.seat[1]); if (e < d) { d = e; b = s; } } return { at: b.at, face: b.face, seat: b.seat, pose, key: say }; };
const cm = (...v) => v.map(x => Math.round(x * 100));
const solid = (o, x0, x1, z0, z1) => { const a = o(x0, z0), b = o(x1, z1); block(a[0], b[0], a[1], b[1]); };

/* ---------- seating ---------- */
const sofa = (x, z, rot, w, d, n, mat, { pillow = [], arm = .15, legs = 'brass' } = {}) => {
  const p = at(x, z, rot).stamp(['sofa', w, d, n, mat, pillow].join(), q => {
    const iw = (w - 2 * arm) / n; q.box(-w / 2 + .01, w / 2 - .01, .11, .3, .03, d - .03, mat, { r: .03, k: 2 }); q.box(-w / 2, w / 2, .11, .76, 0, .19, mat, { r: .06, k: 3 });
    for (const s of [-1, 1]) { q.box(s > 0 ? w / 2 - arm : -w / 2, s > 0 ? w / 2 : -w / 2 + arm, .11, .58, .02, d - .01, mat, { r: .055, k: 3 }); for (const c of [.08, d - .09]) q.cyl(s * (w / 2 - .09), c, 0, .12, .012, .018, legs, { seg: 12 }); }
    for (let i = 0; i < n; i++) { const u = -w / 2 + arm + i * iw; q.box(u + .004, u + iw - .004, .27, .44, .17, d, mat, { r: .045, k: 3, puff: .014 }); q.add(K.round(iw - .02, .38, .16, .06, 3), mat, { at: [u + iw / 2, .61, .25], rot: [-.14, 0, 0] }); }
    pillow.forEach((m, i) => { const s = i ? 1 : -1; q.add(K.round(.4, .4, .12, .05, 3), m, { at: [s * (w / 2 - arm - .2), .62, .39], rot: [-.3, s * -.22, s * .06] }); });
  });
  const o = out(x, z, rot), iw = (w - 2 * arm) / n, list = Array.from({ length: n }, (_, i) => { const u = -w / 2 + arm + (i + .5) * iw; return { seat: o(u, .45), at: o(u, d + .27), face: rot }; });
  put(p, when(z), 1, 'drop', item(id('sofa'), n > 1 ? 'sofa' : 'armchair', places(list, 'sofa', 'sit'), cm(w, d))); solid(o, -w / 2, w / 2, 0, d);
};
const chair = (x, z, rot, kind, mat, t, act) => {
  const p = at(x, z, rot).stamp(kind + mat, q => {
    if (kind === 'stool') { q.box(-.21, .21, .08, .46, -.21, .21, mat, { r: .12, k: 4 }); q.cyl(0, 0, 0, .1, .15, .15, 'brass'); return; }
    if (kind === 'tub') { const a = []; for (let i = 0; i <= 24; i++) { const g = Math.PI * (-.12 + 1.24 * i / 24); a.push([-Math.cos(g) * .29, -Math.sin(g) * .29 + .03]); } const b = a.map(([u, v]) => [u * .8, (v - .03) * .8 + .03]).reverse(); q.ext([...a, ...b], .3, .78, mat, { bevel: .02 }); q.cyl(0, .02, .3, .47, .235, .24, mat, { seg: 36 }); }
    else { q.box(-.235, .235, .4, .48, -.22, .23, mat, { r: .03, k: 3, puff: .01 }); q.add(K.round(.46, .4, .055, .025, 3), mat, { at: [0, .7, -.225], rot: [-.13, 0, 0] }); }
    for (const s of [-1, 1]) for (const c of [-1, 1]) q.bar([s * .19, .41, c * .17], [s * .215, 0, c * .2], .03, .03, kind === 'tub' ? 'metal' : 'walnut', { round: 1 });
  });
  const o = out(x, z, rot), it = act || { seat: [x, z], at: o(kind === 'stool' ? .5 : .52, -.1), face: rot }; H.circles.push([x, z, .23]);
  put(p, t ?? when(z) + .5, .8, 'drop', item(id('chair'), kind === 'stool' ? 'stool' : 'chair', places([it], 'chair', 'chair'))); return it;
};

/* ---------- beds, bedside tables, desks, low cabinets ---------- */
const bed = (x, z, rot, w, l, { head, cover = 'throw', sides = [-1, 1] }) => {
  const p = at(x, z, rot).stamp(['bed', w, l, cover].join(), q => {
    q.box(-w / 2, w / 2, .08, .3, .01, l, 'oak', { r: .01, along: 'x' }); q.box(-w / 2 + .02, w / 2 - .02, .28, .5, .03, l - .03, 'white', { r: .05, k: 3 }); q.box(-w / 2 - .02, w / 2 + .02, .3, .55, .62, l + .015, 'linen', { r: .06, k: 3, puff: .018 }); q.box(-w / 2 - .01, w / 2 + .01, .47, .575, .52, .78, 'linen', { r: .035, k: 3 });
    q.box(-w / 2 - .032, w / 2 + .032, .33, .575, l - .62, l - .12, cover, { r: .05, k: 3, puff: .016 }); const n = w > 1.3 ? 2 : 1, pw = Math.min(.68, w / n - .1); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * w / n; q.add(K.round(pw, .4, .14, .065, 3), 'linen', { at: [u, .63, .17], rot: [-.5, 0, 0] }); q.add(K.round(pw * .8, .34, .12, .055, 3), cover, { at: [u, .66, .31], rot: [-.55, 0, 0] }); }
  });
  const o = out(x, z, rot); if (head) { const h = head / 2, n = Math.round(head / .2); p.box(-h, h, .1, 1.08, -.1, -.03, 'walnut', { r: .004, along: 'x' }); for (let i = 0; i < n; i++) p.box(-h + i * head / n + .004, -h + (i + 1) * head / n - .004, .34, 1.1, -.05, 0, 'taupe', { r: .024, k: 2 }); }
  put(p, when(z) + .2, 1, 'drop', item(id('bed'), 'bed', places(sides.map(s => ({ seat: o(w > 1.3 ? s * w / 4 : 0, .98), at: o(s * (w / 2 + .34), 1.05), face: rot })), 'bed', 'lie'), cm(w, l))); solid(o, -w / 2, w / 2, -.1, l);
};
/* pale rooms throw more light back than dark green or wood ones, so each room is trimmed by eye */
const TRIM = { living: .74, salon: .85, bed1: .72, bed2: .68, master: .78, bed3: .9, majlis: 1.4, dining: 1.15, kitchen: 1.15, dressing: 1.7, terrace: 1.6 };
const lamps = (x, z, y, I, R) => H.lamps.push([x, z, y, I * (TRIM[H.roomAt(x, z)] || 1), R]);
const lampItem = item('lamp', 'lamp', { lamps: 1 });
const tableLamp = (x, z, y, t, I = .55, R = 2.8, body = 'ceramic') => { const q = at(x, z, 0, '', y).stamp('lamp' + body, s => { s.lathe(0, 0, [[0, 0], [.065, 0], [.075, .04], [.06, .12], [.025, .17], [.012, .19], [.012, .25], [0, .25]], body, 28); s.add(new T.CylinderGeometry(.095, .135, .17, 32, 1, true), 'shade', { at: [0, .31, 0] }); s.add(new T.CircleGeometry(.094, 28), 'shade', { at: [0, .394, 0], rot: [-E, 0, 0] }); }); put(q, t, .6, 'grow', lampItem); lamps(x, z, y + .3, I, R); };
const nightstand = (x, z, rot) => { const p = at(x, z, rot).stamp('night', q => { q.box(-.2, .2, .12, .46, 0, .4, 'walnut', { r: .006, along: 'x' }); q.box(-.185, .185, .16, .42, .398, .41, 'walnut', { r: .003, along: 'x' }); q.box(-.05, .05, .285, .297, .41, .425, 'brass', { r: .003 }); for (const s of [-1, 1]) for (const c of [.04, .36]) q.cyl(s * .16, c, 0, .13, .01, .014, 'brass', { seg: 10 }); }), o = out(x, z, rot); put(p, when(z) + .4, .8, 'drop', item('night', 'night', null, [40, 40])); solid(o, -.2, .2, 0, .4); const c = o(0, .2); tableLamp(c[0], c[1], .46, when(z) + 1.1); };
const desk = (x, z, rot, w, d, seat) => { const p = at(x, z, rot); p.box(-w / 2, w / 2, .715, .75, 0, d, 'oak', { r: .006, along: 'x' }); p.box(-w / 2 + .02, w / 2 - .02, .6, .715, .02, d - .03, 'oak', { r: .004, along: 'x' }); p.box(-.002, .002, .61, .705, d - .032, d - .028, 'shadow', sharp); for (const s of [-1, 1]) for (const c of [.05, d - .06]) p.bar([s * (w / 2 - .05), .6, c], [s * (w / 2 - .04), 0, c], .035, .035, 'oak', { round: 1 });
  p.box(-.16, .16, .75, .766, d * .42, d * .42 + .22, 'steel', { r: .004 }); p.add(K.round(.32, .21, .008, .003), 'steel', { at: [0, .86, d * .42 - .03], rot: [-.28, 0, 0] }); p.add(new T.PlaneGeometry(.3, .19), 'glassDark', { at: [0, .86, d * .42 - .0245], rot: [-.28, 0, 0] }); for (let i = 0; i < 3; i++) p.box(w / 2 - .3, w / 2 - .1, .75 + i * .03, .778 + i * .03, .06 + i * .01, .22, ['terra', 'paper', 'blue'][i], { r: .003 });
  const o = out(x, z, rot); put(p, when(z) + .3, .9, 'drop', item(id('desk'), 'desk', places([seat], 'desk', 'chair'), cm(w, d))); solid(o, -w / 2, w / 2, 0, d); const c = o(-w / 2 + .15, .14); tableLamp(c[0], c[1], .75, when(z) + 1.2, .4, 2.2, 'brass'); };
/* a television is its own screen, so one can play while the others are off */
const tv = (n, x, z, rot, w, y, t) => { const h = w * .5625, k = key('tv_' + n, 6), p = at(x, z, rot, '', y); p.box(-w / 2, w / 2, .06, .06 + h, -.02, .015, 'metal', { r: .006 }); p.box(-.16, .16, 0, .012, -.08, .1, 'metal', { r: .004 }); p.box(-.03, .03, .01, .1, -.015, .005, 'metal', sharp); const g = new T.PlaneGeometry(w - .016, h - .016), uv = g.attributes.uv.clone(); g.translate(0, .06 + h / 2, .0165); const m = new T.Mesh(g, H.screens[k] = K.mat('screen', '', n)); g.setAttribute('uv', uv); p.g.add(m); item(k, 'tv', flipper(k), [Math.round(w * 100)]); m.userData.item = k; put(p, t, .7, 'grow', k); p.meshes.push(m); };
const unit = (x, z, rot, w, d, h, mat = 'walnut') => { const p = at(x, z, rot), n = Math.max(2, Math.round(w / .55)), m = w / n; p.box(-w / 2, w / 2, .1, h, 0, d - .02, mat, { r: .02, k: 2, along: 'x' }); for (let i = 0; i < n; i++) p.box(-w / 2 + i * m + .012, -w / 2 + (i + 1) * m - .012, .13, h - .03, d - .022, d - .004, mat, { r: .004, along: 'x' }); p.box(-w / 2 + .06, w / 2 - .06, 0, .1, .05, d - .08, 'metal', sharp); put(p, when(z) + .1, .9, 'drop', item(id('unit'), 'unit', null, cm(w, d))); solid(out(x, z, rot), -w / 2, w / 2, 0, d); };
const sideTable = (x, z, r, t, lamp) => { const p = at(x, z).stamp('side' + r, q => { q.cyl(0, 0, .49, .515, r, r, 'marble', { seg: 48 }); q.cyl(0, 0, .02, .49, .018, .018, 'brass', { seg: 16 }); q.cyl(0, 0, 0, .02, r * .62, r * .6, 'brass', { seg: 40 }); }); put(p, t, .8, 'drop', item('side', 'side', null)); H.circles.push([x, z, r]); if (lamp) tableLamp(x, z, .515, t + .6, .6, 3.2); };

/* ---------- plants ---------- */
const plant = (x, z, kind, t, y = 0, s = 1) => { const p = at(x, z, serial * 1.7, '', y).stamp('plant' + kind + s, q => {
  const r = K.rng(kind.length * 13), big = kind === 'olive', H0 = (big ? 1.5 : .8) * s, pr = (big ? .19 : .13) * s, ph = (big ? .36 : .22) * s; q.lathe(0, 0, [[0, 0], [pr * .8, 0], [pr, ph * .5], [pr * .96, ph], [pr * .88, ph], [pr * .86, ph * .86], [0, ph * .86]], big ? 'ceramic' : 'rattan', 32); q.cyl(0, 0, ph * .84, ph * .87, pr * .87, pr * .87, 'soil', { seg: 24 });
  if (big) q.tube([[0, ph * .8, 0], [.02, H0 * .45, .02], [-.03, H0 * .7, 0], [.02, H0 * .95, .02]], .014, 'walnut', { n: 14, seg: 6 });
  for (let i = 0, n = big ? 70 : 26; i < n; i++) { const a = i * 2.4 + r() * .5, u = big ? .42 + .58 * Math.sqrt(r()) : 0, L = (big ? .17 + r() * .07 : .42 + r() * .28) * s, w = (big ? .055 : .05) * s, g = new T.PlaneGeometry(w, L, 2, 5), v = g.attributes.position, lean = big ? .7 + r() * .8 : .25 + r() * .55; for (let j = 0; j < v.count; j++) { const h = v.getY(j) / L + .5, k = Math.sin(Math.PI * Math.min(1, h * .92 + .06)); v.setXYZ(j, v.getX(j) * k, h * L, Math.abs(v.getX(j)) * .35 + h * h * L * .45); } g.computeVertexNormals(); const R = big ? (.05 + .2 * Math.sin(Math.PI * (u - .3) / .75) * r()) * s : .03 * s; g.applyMatrix4(new T.Matrix4().makeRotationX(lean)); g.applyMatrix4(new T.Matrix4().makeRotationY(a)); q.add(g, i % 3 ? 'green' : 'green2', { at: [Math.sin(a) * R, big ? u * H0 : ph * .84, Math.cos(a) * R] }); } });
  put(p, t, 1, 'grow', item('plant', 'plant', null)); if (!y) H.circles.push([x, z, .2 * s]); };

/* ---------- rugs and pictures ---------- */
item('rug', 'rug', null);
const rug = (x0, x1, z0, z1, mat, border) => { const p = P((x0 + x1) / 2, (z0 + z1) / 2); if (border) { p.box(x0, x1, .001, .009, z0, z1, border, { r: .003 }); p.box(x0 + .07, x1 - .07, .004, .012, z0 + .07, z1 - .07, mat, { r: .003 }); } else p.box(x0, x1, .001, .011, z0, z1, mat, { r: .003 }); put(p, when((z0 + z1) / 2) - .3, 1, 'unroll', 'rug'); };
const picture = (x, z, rot, g, w, h, y, kind) => { const p = at(x, z, rot, g, y); p.box(-w / 2, w / 2, -h / 2, h / 2, .006, .03, 'brass', { r: .003 }); p.box(-w / 2 + .012, w / 2 - .012, -h / 2 + .012, h / 2 - .012, .028, .033, kind === 'sadu' ? 'sadu' : 'paper', sharp);
  if (kind !== 'sadu') { const c = kind === 'b' ? ['blue', 'ochre', 'taupe'] : kind === 'c' ? ['velvet', 'terra', 'linen'] : ['terra', 'ochre', 'velvet'], disc = (r, u, v, m, e) => p.add(new T.CircleGeometry(r * h, 48), m, { at: [u * w, v * h, .0335 + e] }); disc(.19, .12, .14, c[0], .001); p.add(new T.CircleGeometry(.3 * h, 48, 0, Math.PI), c[1], { at: [-.1 * w, -.3 * h, .0335] }); p.add(new T.CircleGeometry(.17 * h, 48, 0, Math.PI), c[2], { at: [.2 * w, -.3 * h, .0355] }); p.box(-w * .4, w * .4, -.31 * h, -.3 * h, .033, .036, 'charcoal', sharp); }
  put(p, when(z) + 1.4, .8, 'grow', item('picture', 'picture', null)); };

/* ---------- majlis ---------- */
{
  const v = 'velvet', pl = ['sadu', 'ochre']; rug(1.15, 3.55, 1.15, 5.35, 'sadu');
  sofa(1.575, .2, S, 1.35, .77, 2, v, { pillow: ['sadu'] }); sofa(3.1, .2, S, 1.4, .77, 2, v, { pillow: ['sadu'] });
  sofa(.2, 1.595, E, 1.41, .77, 2, v, { pillow: ['ochre'] }); sofa(.2, 3.305, E, 2.01, .77, 3, v, { pillow: pl }); sofa(4.5, 1.595, W, 1.41, .77, 2, v, { pillow: ['ochre'] }); sofa(4.5, 3.305, W, 2.01, .77, 3, v, { pillow: pl });
  plant(.6, .55, 'olive', when(.5) + .8, 0, 1.05); plant(4.1, .55, 'olive', when(.5) + .9, 0, 1); sideTable(.48, 4.57, .24, when(4.5) + .3, 1); sideTable(4.21, 4.57, .24, when(4.5) + .4, 1);
  const p = P(2.4, 2.34), b = .36; p.box(2.05, 2.75, b, b + .035, 1.74, 2.94, 'marble', { r: .006 }); for (const x of [2.1, 2.7]) for (const z of [1.8, 2.88]) p.box(x - .014, x + .014, 0, b, z - .014, z + .014, 'brass', sharp); p.box(2.1, 2.7, .12, .14, 1.8, 2.88, 'walnut', { r: .004 });
  p.cyl(2.4, 2.2, b + .035, b + .05, .17, .175, 'brass', { seg: 48 }); /* dallah and cups on a tray */
  p.lathe(2.36, 2.16, [[0, b + .05], [.05, b + .05], [.058, b + .09], [.035, b + .16], [.028, b + .2], [.04, b + .23], [.036, b + .245], [.012, b + .275], [.008, b + .31], [0, b + .315]], 'brass', 32); p.bar([2.31, b + .19, 2.16], [2.25, b + .235, 2.16], .016, .012, 'brass'); p.tube([[2.4, b + .21, 2.16], [2.44, b + .19, 2.16], [2.435, b + .12, 2.16], [2.41, b + .1, 2.16]], .006, 'brass', { n: 14 });
  for (const [x, z] of [[2.46, 2.24], [2.42, 2.3], [2.35, 2.29]]) p.lathe(x, z, [[0, b + .052], [.014, b + .052], [.026, b + .09], [.023, b + .09], [.012, b + .058], [0, b + .058]], 'ceramic', 20); p.lathe(2.42, 2.64, [[0, b + .036], [.05, b + .036], [.12, b + .075], [.115, b + .08], [.045, b + .046], [0, b + .046]], 'walnut'); const r = K.rng(5); for (let i = 0; i < 16; i++) p.add(new T.SphereGeometry(.018, 10, 8), 'cognac', { at: [2.42 + (r() - .5) * .12, b + .06 + r() * .02, 2.64 + (r() - .5) * .12] });
  put(p, when(2.3) + .3, .9, 'drop', item('coffee', 'coffee', null, [70, 120])); block(2.05, 2.75, 1.74, 2.94);
  unit(1.995, 6.2, N, 2.2, .44, .46); tv('majlis', 1.995, 5.98, N, 1.33, .46, when(6) + .9); picture(.206, 3.3, E, 'W', .95, 1.25, 1.75, 'sadu'); picture(4.494, 3.1, W, 'P', .95, 1.25, 1.75, 'sadu');
}
/* ---------- dining ---------- */
{
  rug(5.0, 8.0, 1.95, 5.6, 'rug', 'taupe'); const p = P(6.505, 3.82), s = new T.Shape(), x0 = 5.98, x1 = 7.03, y0 = -5.02, y1 = -2.62, r = .18; s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -E, 0); s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, E); s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, E, Math.PI); s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5);
  p.ext(s, .715, .755, 'walnut', { bevel: .008, along: 'z' }); for (const z of [3.2, 4.44]) { p.cyl(6.505, z, .02, .715, .12, .085, 'walnut', { seg: 40 }); p.cyl(6.505, z, 0, .025, .27, .26, 'walnut', { seg: 48 }); }
  p.lathe(6.505, 3.82, [[0, .756], [.07, .756], [.1, .8], [.085, .9], [.04, .96], [.05, .985], [.042, .985], [.03, .955], [0, .95]], 'ceramic'); for (let i = 0; i < 9; i++) { const a = i * 2.4, h = .2 + (i % 4) * .05; p.tube([[6.505, .95, 3.82], [6.505 + Math.cos(a) * .05, .95 + h * .6, 3.82 + Math.sin(a) * .05], [6.505 + Math.cos(a) * .15, .95 + h, 3.82 + Math.sin(a) * .15]], .004, 'leaf', { n: 8, seg: 5 }); for (let j = 0; j < 3; j++) p.add(new T.SphereGeometry(.018, 8, 6), 'green2', { at: [6.505 + Math.cos(a) * (.09 + j * .03), .95 + h * (.75 + j * .12), 3.82 + Math.sin(a) * (.09 + j * .03)] }); }
  const seats = []; for (const z of [3.1, 3.82, 4.52]) { seats.push(chair(5.66, z, E, 'dining', 'ochre')); seats.push(chair(7.36, z, W, 'dining', 'ochre')); for (const x of [6.2, 6.81]) p.cyl(x, z, .755, .765, .135, .14, 'ceramic', { seg: 40 }); } seats.push(chair(6.505, 2.32, S, 'dining', 'ochre'), chair(6.505, 5.32, N, 'dining', 'ochre')); for (const z of [2.84, 4.8]) p.cyl(6.505, z, .755, .765, .135, .14, 'ceramic', { seg: 40 });
  put(p, when(3.8), 1, 'drop', item('table', 'table', places(seats, 'chair', 'chair'), [105, 240])); block(5.98, 7.03, 2.62, 5.02); picture(4.706, 2.9, E, 'P', 1.5, 1.05, 1.6, 'a');
}
/* ---------- second living room ---------- */
{
  unit(8.6, 4.425, E, 2.2, .44, .46); tv('salon', 8.83, 4.435, E, 1.33, .46, when(4.4) + .9);
  { const q = P(10.78, 4.25); q.cyl(10.78, 4.25, .001, .012, 1.28, 1.28, 'rug', { seg: 72 }); put(q, when(4.2) - .3, 1, 'grow', 'rug'); }
  /* the curved corner sofa: straight, three wedges round the corner, straight */
  const cx = 10.75, cz = 4.1, m = 'boucle', p = P(11.3, 3.2), arc = (r0, r1, a0, a1) => { const n = Math.max(3, Math.round((a1 - a0) * 12)), a = [], b = []; for (let i = 0; i <= n; i++) { const g = a0 + (a1 - a0) * i / n; a.push([cx + Math.sin(g) * r1, cz - Math.cos(g) * r1]); b.unshift([cx + Math.sin(g) * r0, cz - Math.cos(g) * r0]); } return [...a, ...b]; }, f = { bevel: .025 }, g3 = E / 3;
  p.box(9.97, 10.75, .1, .3, 2.45, 3.12, m, { r: .02 }); p.ext(arc(.97, 1.62, 0, E), .1, .3, m); p.box(11.72, 12.37, .1, .3, 4.1, 4.85, m, { r: .02 }); p.box(9.97, 10.75, .1, .74, 2.42, 2.6, m, { r: .05, k: 3 }); p.ext(arc(1.48, 1.65, 0, E), .1, .74, m, f); p.box(12.22, 12.39, .1, .74, 4.1, 4.85, m, { r: .05, k: 3 });
  p.box(9.97, 10.1, .1, .56, 2.44, 3.14, m, { r: .05, k: 3 }); p.box(11.7, 12.38, .1, .56, 4.72, 4.85, m, { r: .05, k: 3 }); p.box(10.1, 10.745, .28, .45, 2.58, 3.15, m, { r: .045, k: 3, puff: .012 }); p.box(11.68, 12.24, .28, .45, 4.105, 4.72, m, { r: .045, k: 3, puff: .012 });
  for (let i = 0; i < 3; i++) p.ext(arc(.94, 1.5, i * g3 + .006, (i + 1) * g3 - .006), .28, .455, m, { bevel: .03 }); for (const [x, z, r, c] of [[10.32, 2.72, 0, 'terra'], [11.75, 2.98, -.72, 'ochre'], [12.1, 4.48, -E, 'terra']]) p.add(K.round(.42, .42, .12, .05, 3), c, { at: [x, .64, z], rot: [-.25, r, 0], });
  const list = [{ seat: [10.42, 2.87], at: [10.42, 3.43], face: S }, ...[.5, 1.5, 2.5].map(i => { const g = i * g3, q = r => [cx + Math.sin(g) * r, cz - Math.cos(g) * r]; return { seat: q(1.2), at: q(.66), face: -g }; }), { seat: [11.95, 4.42], at: [11.4, 4.42], face: W }]; put(p, when(3.2), 1.1, 'drop', item('corner', 'corner', places(list, 'sofa', 'sit'), [240, 245]));
  block(9.97, 10.75, 2.4, 3.12); block(11.7, 12.4, 4.1, 4.85); for (let i = 0; i < 7; i++) { const g = (i + .5) / 7 * E; H.circles.push([cx + Math.sin(g) * 1.31, cz - Math.cos(g) * 1.31, .34]); }
  const q = P(10.78, 4.18); q.cyl(10.78, 4.18, .33, .37, .405, .405, 'walnut', { seg: 60, along: 'x' }); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; q.cyl(10.78 + Math.cos(a) * .3, 4.18 + Math.sin(a) * .3, 0, .33, .018, .018, 'walnut', { seg: 8 }); } q.box(10.62, 10.86, .37, .395, 4.02, 4.18, 'paper', { r: .003 }); q.box(10.64, 10.85, .395, .415, 4.03, 4.17, 'blue', { r: .003 }); q.lathe(10.93, 4.3, [[0, .37], [.04, .37], [.06, .41], [.05, .47], [.044, .47], [.05, .415], [0, .385]], 'ceramic', 28); put(q, when(4.2) + .3, .9, 'drop', item('round', 'coffee', null, [81])); H.circles.push([10.78, 4.18, .405]);
  sofa(10.825, 6.04, N, 1.65, .76, 2, m, { pillow: ['terra', 'ochre'] }); unit(12.3, 5.51, W, 1, .4, .72); plant(12.1, 5.75, 'fern', when(5.6) + 1, .72, .8); tableLamp(12.1, 5.2, .72, when(5.4) + 1.1, .6, 3.2);
  const s = P(11.6, 6.3, 0, 'P'); for (let i = 0; i < 12; i++) s.add(new T.BoxGeometry(.024, H.H + .02, .2), 'walnut', { at: [10.91 + i * .123, (H.H + .02) / 2, 6.3], rot: [0, .6, 0], along: 'y' }); s.box(10.82, 12.35, 0, .03, 6.2, 6.4, 'walnut', { r: .003, along: 'x' }); put(s, 16.4, 1.3, 'rise', item('screen', 'screen', null, [150])); block(10.82, 12.4, 6.2, 6.4);
}
/* ---------- living and the round table ---------- */
{
  const m = 'taupe'; rug(9.0, 11.95, 7.45, 9.35, 'rug', 'charcoal'); sofa(11.27, 6.6, S, 1.62, .71, 2, m, { pillow: ['blue', 'linen'] }); sofa(12.8, 8.3, W, 1.62, .73, 2, m, { pillow: ['blue', 'linen'] }); sofa(11.27, 10.2, N, 1.62, .71, 2, m, { pillow: ['blue', 'linen'] }); sofa(9.965, 10.2, N, .89, .71, 1, 'blue'); sofa(9.025, 10.2, N, .89, .71, 1, 'blue');
  sideTable(10.11, 6.95, .24, when(7) + .4, 1); sideTable(12.43, 6.95, .24, when(7) + .5, 1); sideTable(12.43, 9.73, .24, when(9.7) + .5, 1);
  const x = 7.36, z = 7.98, p = P(x, z); p.cyl(x, z, .715, .75, .565, .565, 'marble', { seg: 72 }); p.cyl(x, z, .02, .715, .16, .06, 'metal', { seg: 40 }); p.cyl(x, z, 0, .025, .3, .29, 'metal', { seg: 48 }); p.lathe(x, z, [[0, .75], [.06, .75], [.15, .8], [.155, .81], [.14, .805], [.05, .765], [0, .765]], 'walnut'); for (const [a, b, c] of [[.04, .03, 'ochre'], [-.05, .01, 'terra'], [0, -.05, 'leaf'], [.01, .02, 'ochre']]) p.add(new T.SphereGeometry(.038, 14, 10), c, { at: [x + a, .815, z + b] });
  const seats = [0, 1, 2, 3, 4].map(i => { const a = -E + .62 + i * Math.PI * 2 / 5, cx = x + Math.cos(a) * .8, cz = z + Math.sin(a) * .8; return chair(cx, cz, Math.atan2(x - cx, z - cz), 'tub', 'velvet', undefined, { seat: [cx, cz], at: [x + Math.cos(a) * 1.35, z + Math.sin(a) * 1.35], face: Math.atan2(x - cx, z - cz) }); }); put(p, when(z) - .1, 1, 'drop', item('table2', 'table', places(seats, 'chair', 'chair'), [113])); H.circles.push([x, z, .565]); plant(5.08, 7.0, 'olive', when(7) + .9, 0, 1.1);
  picture(4.706, 7.6, E, 'P', 1.1, .8, 1.6, 'c');
}
rug(7.06, 7.94, 11, 17.4, 'sadu'); picture(8.194, 15.6, W, 'P', .7, .95, 1.65, 'b'); picture(8.194, 13.6, W, 'P', .7, .95, 1.65, 'c');
/* ---------- bedrooms ---------- */
bed(3.65, 13.45, E, .9, 1.8, { cover: 'ochre', sides: [1] });
{ bed(.3, 21.9, E, 2, 1.9, { head: 2.8, cover: 'velvet' }); nightstand(.3, 20.7, E); nightstand(.3, 23.1, E); rug(1.2, 2.95, 20.55, 23.25, 'rug', 'taupe'); unit(4.2, 21.85, W, 1.9, .4, .78); tv('master', 3.99, 22.1, W, .9, .78, when(22) + .9); chair(3.62, 21.2, E, 'stool', 'boucle'); const c = chair(3.35, 23.35, E, 'dining', 'taupe'); desk(4.2, 23.35, W, 1.05, .6, c); picture(.206, 21.9, E, 'W', 1.3, .7, 1.75, 'c'); plant(.55, 19.45, 'olive', when(19.4) + 1, 0, .95); }
{ bed(4.5, 22.5, E, 1.6, 1.9, { head: 2.4, cover: 'blue' }); nightstand(4.5, 21.5, E); nightstand(4.5, 23.5, E); rug(5.3, 7.1, 21.35, 23.65, 'rug', 'blue'); unit(8.2, 22.15, W, 1.7, .4, .78); tv('bed2', 7.99, 22.3, W, .9, .78, when(22.4) + .9); chair(7.62, 21.6, E, 'stool', 'ochre'); const c = chair(7.35, 23.45, E, 'dining', 'blue'); desk(8.2, 23.45, W, .86, .6, c); picture(4.406, 22.5, E, 'P', 1.2, .65, 1.75, 'b'); }
{ bed(11, 23.8, N, 1.6, 1.9, { head: 2.4, cover: 'terra' }); nightstand(10, 23.8, N); nightstand(12, 23.8, N); rug(9.85, 12.15, 21.3, 23.1, 'rug', 'terra'); unit(11.55, 20.1, S, 1.7, .4, .78); tv('bed1', 11.3, 20.31, S, .9, .78, when(20.4) + .9); chair(12.05, 20.72, N, 'stool', 'boucle'); const c = chair(10.25, 20.98, N, 'dining', 'terra'); desk(10.25, 20.1, S, .88, .6, c); picture(11, 23.894, N, 'S', 1.2, .65, 1.75, 'a'); }
{ bed(8.85, 14.4, S, .9, 2, { cover: 'blue', sides: [1] }); bed(11.7, 14.4, S, 1, 2, { cover: 'ochre', sides: [-1] }); const c = chair(10.3, 15.17, N, 'dining', 'blue'); desk(10.3, 14.4, S, 1.2, .5, c); rug(9.45, 11.05, 15.5, 17.2, 'rug', 'blue'); picture(8.85, 14.406, S, 'P', .5, .65, 1.6, 'b'); picture(11.7, 14.406, S, 'P', .5, .65, 1.6, 'a'); }

/* ---------- terrace: planters along the edge, the one thing here the drawing does not show ---------- */
{ const p = P(), r = K.rng(77); for (const [a, b, c, d] of [[.25, .6, -3.1, -1.1], [1.1, 3.6, -3.55, -3.2], [9.1, 11.6, -3.55, -3.2], [12, 12.35, -2.6, -.4]]) { p.box(a, b, 0, .48, c, d, 'quartz', { r: .008 }); p.box(a + .03, b - .03, .44, .485, c + .03, d - .03, 'soil', sharp); block(a, b, c, d); const n = Math.round((b - a) * (d - c) * 62); for (let i = 0; i < n; i++) { const x = a + .06 + r() * (b - a - .12), z = c + .06 + r() * (d - c - .12); for (let j = 0; j < 4; j++) { const L = .3 + r() * .34, g = new T.PlaneGeometry(.018, L, 1, 3), v = g.attributes.position, A = r() * 6.28, le = .15 + r() * .5; for (let q = 0; q < v.count; q++) { const h = v.getY(q) / L + .5; v.setXYZ(q, v.getX(q) * (1 - h * .85), h * L, h * h * L * le); } g.computeVertexNormals(); g.applyMatrix4(new T.Matrix4().makeRotationY(A)); p.add(g, j % 2 ? 'green2' : 'leaf', { at: [x, .48, z] }); } } } put(p, 20.2, 1, 'rise', item('planter', 'planter', null)); }

/* ---------- ceiling and its fittings: they appear only when you stand inside ---------- */
{
  const c = H.ceiling = P(); c.flat(PLAN.footprint, H.H, 'ceiling'); c.b.forEach((l, m) => { m.side = T.DoubleSide; }); c.done('ceiling'); /* it casts a shadow, so inside the sun only comes in through the windows */ const q = H.fittings = P();
  const down = (x, z, I = .55, R = 3.4) => { q.cyl(x, z, H.H - .012, H.H - .001, .052, .052, 'white', { seg: 24 }); q.cyl(x, z, H.H - .016, H.H - .01, .036, .036, 'lamp', { seg: 20 }); lamps(x, z, H.H - .05, I, R); };
  const globe = (x, z, y, r) => { q.add(new T.SphereGeometry(r, 28, 18), 'globe', { at: [x, y, z] }); q.cyl(x, z, y + r - .004, H.H, .004, .004, 'brass', { seg: 6 }); q.cyl(x, z, y + r - .01, y + r + .04, .02, .014, 'brass', { seg: 14 }); };
  for (const [x, z] of [[1.15, 1.3], [3.55, 1.3], [1.15, 4.9], [3.55, 4.9]]) down(x, z, .6, 3.8); { q.add(new T.TorusGeometry(.5, .022, 12, 72), 'brass', { at: [2.35, 2.3, 2.7], rot: [E, 0, 0] }); q.add(new T.TorusGeometry(.5, .014, 10, 72), 'strip', { at: [2.35, 2.276, 2.7], rot: [E, 0, 0] }); for (let i = 0; i < 3; i++) { const a = i * 2.094; q.bar([2.35 + Math.cos(a) * .5, 2.3, 2.7 + Math.sin(a) * .5], [2.35, H.H, 2.7], .006, .006, 'brass', { round: 1 }); } lamps(2.35, 2.7, 2.28, 1.2, 4.6); }
  down(3.3, 7.4, .7); down(1.55, 7.35, .45, 2.4); down(.95, 7.95, .3, 2); for (const z of [3.1, 3.82, 4.54]) globe(6.505, z, 1.75, .1); lamps(6.505, 3.2, 1.75, .6, 4); lamps(6.505, 4.45, 1.75, .6, 4); for (const [x, z] of [[5.3, 1.9], [7.8, 1.9], [5.3, 5.5], [7.8, 5.5]]) down(x, z, .4);
  down(9.6, 3.0); down(9.6, 5.5); down(11.2, 4.1, .7); globe(7.36, 7.98, 1.85, .16); lamps(7.36, 7.98, 1.85, .95, 4.4); for (const [x, z] of [[5.6, 7.2], [5.6, 9.3], [9.3, 7.4], [9.3, 9.2], [11.1, 8.3]]) down(x, z, .55, 3.8);
  for (const z of [10.9, 13, 15.1, 17.2, 19.2]) down(7.5, z, .5); down(6.2, 11.3, .45, 2.4); down(4.65, 11.3, .4, 2.2); for (const [x, z] of [[9.4, 12.3], [10.6, 12.3], [11.6, 12.3]]) down(x, z, .6, 3.6); for (const [x, z] of [[9, 10.75], [11.5, 10.75], [9.2, 13.85], [11.8, 13.85]]) lamps(x, z, 1.48, .16, 1.6);
  down(5.2, 12.6, .55); down(3.1, 12.8, .35, 2); down(5.7, 15.3, .55, 2.8); down(1.7, 15.6, .6); down(3.4, 15.6, .6); down(4.9, 17.5, .5); down(3.5, 18, .5); down(1.75, 18.1, .5, 2.6); down(.65, 18.1, .35, 2.2); down(2.5, 20.1, .5); down(2.7, 22.6, .35); down(5.8, 19.1, .45, 2.4); down(4.8, 19.1, .3, 2); down(10.7, 19.1, .45, 2.4); down(11.9, 19.1, .3, 2); down(9.4, 16.3, .5); down(11.4, 16.6, .5); down(6.6, 21.4, .45); down(9, 19.3, .5); down(10, 21.4, .45);
  q.done('ceiling', false); H.ceiling.g.visible = q.g.visible = false;
}
/* wall lights on the terrace */
for (const [x, z] of [[.95, 0], [3.65, 0], [5.25, 1], [7.85, 1]]) { const p = P(x, z, 1.9, 'N'); p.box(x - .04, x + .04, 1.78, 2.02, z - .07, z - .004, 'metal', { r: .004 }); p.box(x - .025, x + .025, 1.77, 1.782, z - .062, z - .012, 'lamp', sharp); p.box(x - .025, x + .025, 2.018, 2.03, z - .062, z - .012, 'lamp', sharp); put(p, 19.4, .7, 'grow', lampItem); lamps(x, z - .12, 1.9, .5, 4); }
});
