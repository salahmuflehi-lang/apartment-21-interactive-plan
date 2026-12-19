/* Shapes, textures and materials. Everything is drawn here in code; nothing is downloaded. */
BOOT.push(() => {
'use strict';
const T = THREE;
const K = window.KIT = {};

/* ---------- small maths ---------- */
K.clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
K.lerp = (a, b, t) => a + (b - a) * t;
K.smooth = t => { t = K.clamp(t); return t * t * (3 - 2 * t); };
K.out = t => 1 - Math.pow(1 - K.clamp(t), 3);
K.back = t => { t = K.clamp(t) - 1; return 1 + 2.2 * t * t * t + 1.2 * t * t; };
K.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- tileable noise ---------- */
const N = 256;
const field = (fx, fy, oct, seed) => {
  const out = new Float32Array(N * N); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) {
    const gx = fx << o, gy = fy << o; if (gx > N || gy > N) break;
    const r = K.rng(seed + o * 101), g = new Float32Array(gx * gy).map(() => r());
    for (let y = 0; y < N; y++) {
      const v = y / N * gy, y0 = v | 0, ty = K.smooth(v - y0), a = (y0 % gy) * gx, b = ((y0 + 1) % gy) * gx;
      for (let x = 0; x < N; x++) {
        const u = x / N * gx, x0 = u | 0, tx = K.smooth(u - x0), x1 = (x0 + 1) % gx;
        out[y * N + x] += amp * K.lerp(K.lerp(g[a + x0], g[a + x1], tx), K.lerp(g[b + x0], g[b + x1], tx), ty);
      }
    }
    sum += amp; amp *= .5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
};
const at = (f, u, v) => {
  u *= N; v *= N; let x = Math.floor(u), y = Math.floor(v); const a = u - x, b = v - y; x &= 255; y &= 255;
  const r = y << 8, s = ((y + 1) & 255) << 8, x1 = (x + 1) & 255, p = f[r + x], q = f[s + x], e = p + (f[r + x1] - p) * a;
  return e + (q + (f[s + x1] - q) * a - e) * b;
};
const cloud = field(4, 4, 6, 7), fine = field(32, 32, 4, 21), grain = field(2, 64, 3, 33), slow = field(3, 8, 4, 55), brush = field(2, 128, 2, 77);

/* ---------- textures: one canvas = w × h metres ---------- */
const texCache = {};
const tex = (name, px, py, w, h, fn, colour = true) => {
  if (texCache[name]) return texCache[name];
  const c = document.createElement('canvas'); c.width = px; c.height = py;
  const g = c.getContext('2d'), im = g.createImageData(px, py), d = im.data;
  for (let y = 0, i = 0; y < py; y++) for (let x = 0; x < px; x++, i += 4) {
    const r = fn((x + .5) / px, 1 - (y + .5) / py);
    if (r.length) { d[i] = r[0]; d[i + 1] = r[1]; d[i + 2] = r[2]; } else d[i] = d[i + 1] = d[i + 2] = r * 255;
    d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / w, 1 / h); t.anisotropy = 8;
  if (colour) t.colorSpace = T.SRGBColorSpace;
  return texCache[name] = t;
};
const num = v => ({ valueOf: () => v });
const grey = v => [v * 255, v * 255, v * 255];

/* the ceramic plank floor: 120 × 20 cm modules, laid across the room as on the floor sheet */
K.PLANK = { w: 1.2, d: .2, off: [0, .4, .8, .2, .6, 1.0] };
const plankR = K.rng(5), tones = Array.from({ length: 64 }, () => [plankR(), plankR(), plankR()]);
/* one sheet of grain is painted once, then every plank takes its own piece of it */
const planks = bump => {
  const key = bump ? 'planksB' : 'planks'; if (texCache[key]) return texCache[key];
  const gw = 1024, gh = 340, sheet = document.createElement('canvas'); sheet.width = gw; sheet.height = gh; const s = sheet.getContext('2d');
  if (!bump) { const im = s.createImageData(gw, gh), d = im.data; for (let y = 0, i = 0; y < gh; y++) for (let x = 0; x < gw; x++, i += 4) { const u = x / gw, v = y / gh, g = at(grain, u, v * 2 + (at(slow, u * .7, v * .5) - .5) * .22), l = 235 * (.93 + (g - .5) * .5 + (at(slow, u * .8, v * 2 + .4) - .5) * .2); d[i] = d[i + 1] = d[i + 2] = l; d[i + 3] = 255; } s.putImageData(im, 0, 0); }
  const W = bump ? 1024 : 2048, HH = bump ? 512 : 1024, c = document.createElement('canvas'); c.width = W; c.height = HH; const g = c.getContext('2d'), pw = W / 4, ph = HH / 12;
  for (let row = 0; row < 12; row++) for (let col = 0; col < 5; col++) { /* canvas rows run down, plan rows run up */
    const t = tones[(row * 5 + (col % 4) * 11) % 64], x = (col - K.PLANK.off[row % 6] / 1.2) * pw, y = HH - (row + 1) * ph, f = t[1] > .5 ? -1 : 1;
    if (bump) { g.fillStyle = '#e6e6e6'; g.fillRect(x, y, pw, ph); } else {
      g.save(); g.translate(x + pw / 2, y + ph / 2); g.scale(f, t[2] > .5 ? -1 : 1); g.drawImage(sheet, Math.floor(t[0] * (gw - 512)), Math.floor(t[1] * (gh - 86)), 512, 85, -pw / 2, -ph / 2, pw, ph); g.restore();
      const l = .86 + t[0] * .2; g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${196 * l | 0},${(167 + t[2] * 5) * l | 0},${(132 + t[2] * 7) * l | 0})`; g.fillRect(x, y, pw, ph); g.globalCompositeOperation = 'source-over'; }
    g.fillStyle = bump ? '#101010' : 'rgba(58,40,24,.62)'; const w = W / 4.8 * .0034; g.fillRect(x, y, pw, w); g.fillRect(x, y, w, ph);
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 4.8, 1 / 2.4); t.anisotropy = 8; if (!bump) t.colorSpace = T.SRGBColorSpace; return texCache[key] = t;
};
const wood = (r, gr, b, dr, dg, db, fq, warp) => (u, v) => {
  const w = at(slow, v * .5, u * .5) - .5, s = Math.abs(Math.sin((u * fq + w * warp) * Math.PI)), k = K.clamp(s * .55 + (at(grain, v, u * 2) - .5) * 1.1 + .25);
  return [K.lerp(r, dr, k), K.lerp(gr, dg, k), K.lerp(b, db, k)];
};
const tile = (n, gap, size, amt) => (u, v) => {
  const fx = u * n % 1, fy = v * n % 1, e = Math.min(fx, 1 - fx, fy, 1 - fy) * size / n, id = (Math.floor(u * n) * 7 + Math.floor(v * n) * 13) % 64;
  return { e: K.smooth((e - gap * .5) / (gap * .6)), c: at(cloud, u * .5 + tones[id][0], v * .5 + tones[id][1]), t: tones[id][2], amt };
};
const t60 = tile(2, .004, 1.2), t30 = tile(4, .006, 1.2);

const MAPS = {
  plaster: () => tex('plaster', 320, 320, 3, 3, (u, v) => grey(.95 + (at(cloud, u, v) - .5) * .085 + (at(fine, u * 2, v * 2) - .5) * .03)),
  plasterB: () => tex('plasterB', 320, 320, 1.5, 1.5, (u, v) => num(at(fine, u, v) * .6 + at(cloud, u * 2, v * 2) * .4), false),
  planks: () => planks(false),
  planksB: () => planks(true),
  t60: () => tex('t60', 384, 384, 1.2, 1.2, (u, v) => { const k = t60(u, v), l = .9 + (k.c - .5) * .22 + k.t * .03; return grey(K.lerp(.72, l, k.e)); }),
  t60B: () => tex('t60B', 384, 384, 1.2, 1.2, (u, v) => num(t60(u, v).e), false),
  t30: () => tex('t30', 384, 384, 1.2, 1.2, (u, v) => { const k = t30(u, v), l = .78 + (k.c - .5) * .5 + k.t * .12; return k.e < .5 ? [196, 168, 150] : [212 * l, 140 * l, 108 * l]; }),
  t30B: () => tex('t30B', 384, 384, 1.2, 1.2, (u, v) => num(t30(u, v).e), false),
  ribB: () => tex('ribB', 64, 512, .5, .5, (u, v) => num(.5 + .5 * Math.sin(v * 50 * Math.PI)), false),
  black: () => tex('black', 320, 320, .9, .9, wood(30, 24, 23, 62, 50, 46, 7, 2.2)),
  oak: () => tex('oak', 384, 384, .8, .8, wood(196, 152, 104, 168, 122, 78, 8, 1.8)),
  walnut: () => tex('walnut', 320, 320, .9, .9, wood(104, 76, 58, 78, 55, 42, 7, 1.6)),
  carved: () => tex('carved', 256, 256, .4, .4, wood(142, 86, 46, 94, 52, 26, 5, 5)),
  marble: () => tex('marble', 384, 384, 1.1, 1.1, (u, v) => {
    const w = at(cloud, u, v) - .5, r = Math.abs(at(slow, u + w * .5, v + w * .7) - .5) * 2, vein = Math.pow(1 - r, 14), f = at(cloud, u * 2 + .3, v * 2);
    const l = .95 - vein * .34 - (f - .5) * .1; return [l * 246, l * 247, l * 248];
  }),
  weave: () => tex('weave', 256, 256, .16, .16, (u, v) => num(.5 + .25 * Math.sin(u * 64 * Math.PI) * Math.sin(v * 64 * Math.PI) + (at(fine, u, v) - .5) * .7), false),
  cloth: () => tex('cloth', 256, 256, .8, .8, (u, v) => grey(.88 + (at(fine, u * 2, v * 2) - .5) * .22 + (at(cloud, u, v) - .5) * .14)),
  crease: () => tex('crease', 320, 320, 1.6, 1.6, (u, v) => num(at(cloud, u + at(slow, v, u) * .3, v)), false),
  hide: () => tex('hide', 256, 256, .25, .25, (u, v) => num(at(fine, u, v)), false),
  rug: () => tex('rug', 256, 256, .5, .5, (u, v) => { const r = .5 + .5 * Math.sin(v * 34 * Math.PI + (at(cloud, u * 2, v) - .5) * 4); return grey(.8 + r * .16 + (at(fine, u, v) - .5) * .12); }),
  rugB: () => tex('rugB', 256, 256, .5, .5, (u, v) => num(.5 + .5 * Math.sin(v * 34 * Math.PI + (at(cloud, u * 2, v) - .5) * 4) * .8 + (at(fine, u, v) - .5) * .4), false),
  stone: () => tex('stone', 768, 768, 2.4, 2.4, (u, v) => { /* 80 cm polished slabs */
    const X = Math.floor(u * 3), Y = Math.floor(v * 3), id = (X * 5 + Y * 11 + 3) % 64, fx = u * 3 % 1, fy = v * 3 % 1, e = Math.min(fx, 1 - fx, fy, 1 - fy) * .8, a = fx * .8 * (tones[id][0] > .5 ? 1 : -1) + tones[id][1] * 3, b = fy * .8 + tones[id][2] * 3;
    const w = at(cloud, a * .4, b * .4) - .5, r = Math.abs(at(slow, a * .5 + w * .6, b * .22 + w * .8) - .5) * 2, vein = Math.pow(1 - r, 12) * .5, l = .965 + (tones[id][0] - .5) * .03 - vein * .16 + w * .07; return e < .0022 ? [176, 166, 150] : [l * 238, l * 230, l * 216 - vein * 6]; }),
  paver: () => tex('paver', 512, 512, 1.2, 1.2, (u, v) => { const k = t30(u, v), l = .88 + (k.c - .5) * .24 + (k.t - .5) * .1 + (at(fine, u * 3, v * 3) - .5) * .1; return k.e < .5 ? [142, 136, 124] : [206 * l, 196 * l, 178 * l]; }),
  tileW: () => tex('tileW', 384, 384, 1.2, 1.2, (u, v) => { const fx = u % 1, fy = v * 2 % 1, e = Math.min(Math.min(fx, 1 - fx) * 1.2, Math.min(fy, 1 - fy) * .6), w = at(cloud, u + Math.floor(v * 2) * .37, v) - .5, vein = Math.pow(1 - Math.abs(at(slow, u + w * .4, v * .7 + w) - .5) * 2, 12); return e < .002 ? [178, 170, 156] : [236 - vein * 26 + w * 12, 230 - vein * 28 + w * 12, 219 - vein * 30 + w * 12]; }),
  sadu: () => { /* bands of Sadu weaving: red, black, undyed wool */
    if (texCache.sadu) return texCache.sadu; const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d'), R = '#6f1d19', B = '#1d1a19', W = '#e9dfca', O = '#a9642a';
    const band = (y, h, f, d) => { g.fillStyle = f; g.fillRect(0, y, 256, h); d && d(y, h); }, tri = (y, h, n, f, up) => { g.fillStyle = f; const w = 256 / n; for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(i * w, up ? y + h : y); g.lineTo(i * w + w, up ? y + h : y); g.lineTo(i * w + w / 2, up ? y : y + h); g.fill(); } }, dia = (y, h, n, f, f2) => { const w = 256 / n; for (let i = 0; i < n; i++) for (const [k, q] of [[1, f], [.5, f2]]) { g.fillStyle = q; g.beginPath(); g.moveTo(i * w + w / 2, y + h / 2 - h / 2 * k); g.lineTo(i * w + w / 2 + w / 2 * k, y + h / 2); g.lineTo(i * w + w / 2, y + h / 2 + h / 2 * k); g.lineTo(i * w + w / 2 - w / 2 * k, y + h / 2); g.fill(); } };
    const half = y => { band(y, 120, R); band(y + 120, 14, W); band(y + 134, 54, B, (a, h) => tri(a, h, 4, W, true)); band(y + 188, 14, O); band(y + 202, 92, R, (a, h) => dia(a + 6, h - 12, 4, B, W)); band(y + 294, 14, O); band(y + 308, 54, B, (a, h) => tri(a, h, 4, W, false)); band(y + 362, 14, W); band(y + 376, 136, R, (a, h) => { g.fillStyle = B; for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 11, a + h / 2 - 5, 10, 10); }); }; half(0); half(512);
    g.globalAlpha = .1; for (let y = 0; y < 1024; y += 3) { g.fillStyle = y % 2 ? '#000' : '#fff'; g.fillRect(0, y, 256, 1); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / .5, 1 / 2); t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace; return texCache.sadu = t; },
  steel: () => tex('steel', 256, 256, .6, .6, (u, v) => grey(.82 + (at(brush, u, v) - .5) * .055))
};

/* ---------- materials ---------- */
/* Colours follow the specification book: RAL 060 80 05 walls, Palazzo 145 kitchen, RAL 9005 wardrobe, and so on. */
const DEF = {
  wall:     { c: 0xe3dbd0, map: 'plaster', b: 'plasterB', bs: .6, r: .93 },
  wallBath: { c: 0xded5c5, map: 'plaster', b: 'plasterB', bs: .6, r: .9 },
  rustWall: { c: 0x9d5433, map: 'plaster', b: 'plasterB', bs: 1, r: .95 },
  ceiling:  { c: 0xefeeea, r: .95 },
  skirt:    { c: 0xddd5ca, r: .7 },
  slab:     { c: 0xc3c6c2, map: 'plaster', r: .95 },
  planks:   { c: 0xffffff, map: 'planks', b: 'planksB', bs: 1.2, r: .52, e: .6 },
  bathTile: { c: 0xdcd4c6, map: 't60', b: 't60B', bs: .8, r: .5 },
  cotto:    { c: 0xd8cfc4, map: 't30', b: 't30B', bs: 1.2, r: .8 },
  ribTile:  { c: 0xddd5c9, map: 'plaster', b: 'ribB', bs: 2, r: .5 },
  quartz:   { c: 0xf3f1ec, map: 'plaster', r: .28 },
  paint:    { c: 0xc5b49f, r: .5 },
  shadow:   { c: 0x1a1817, r: .9 },
  steel:    { c: 0xb9bbbb, map: 'steel', r: .36, m: .72 },
  chrome:   { c: 0xd8dadb, r: .14, m: 1 },
  blackwood:{ c: 0xffffff, map: 'black', r: .48 },
  ribbed:   { c: 0x17181a, r: .42 },
  ink:      { c: 0x16171a, r: .42 },
  metal:    { c: 0x1b1c1e, r: .38, m: .6 },
  oak:      { c: 0xffffff, map: 'oak', r: .55 },
  walnut:   { c: 0xffffff, map: 'walnut', r: .55 },
  carved:   { c: 0xffffff, map: 'carved', r: .42 },
  marble:   { c: 0xffffff, map: 'marble', r: .16 },
  lacquer:  { c: 0x0d0d0f, r: .08 },
  cognac:   { c: 0x98583a, b: 'hide', bs: .6, r: .5 },
  bronze:   { c: 0x3c2c22, r: .4, m: .7 },
  sofa:     { c: 0xaba398, map: 'cloth', b: 'weave', bs: 1.4, r: .95 },
  charcoal: { c: 0x3b3b3d, map: 'cloth', b: 'weave', bs: 1.4, r: .95 },
  linen:    { c: 0xf1efea, map: 'cloth', b: 'crease', bs: 3.2, r: .92 },
  throw:    { c: 0x5a3626, map: 'cloth', b: 'weave', bs: 2, r: .95 },
  rug:      { c: 0xe9e1d3, map: 'rug', b: 'rugB', bs: 5, r: 1 },
  ceramic:  { c: 0xf7f7f5, r: .12 },
  white:    { c: 0xf2f2ef, r: .35 },
  mirror:   { c: 0xe8eeee, r: .04, m: 1, e: 1.4 },
  glassDark:{ c: 0x0b0c0e, r: .06 },
  rust:     { c: 0x914b2e, r: .55, m: .1 },
  rattan:   { c: 0x8a4c2a, r: .7 },
  leaf:     { c: 0x5f7450, r: .8, side: 2 },
  paper:    { c: 0xe8e2d6, r: .9 },
  person:   { c: 0xfbfaf6, r: .62 },
  stone:    { c: 0xffffff, map: 'stone', r: .24, e: .75 },
  paver:    { c: 0xffffff, map: 'paver', b: 't30B', bs: 1, r: .85 },
  tileW:    { c: 0xffffff, map: 'tileW', r: .3 },
  sage:     { c: 0x8d9a83, map: 'plaster', b: 'plasterB', bs: .6, r: .93 },
  clay:     { c: 0xd3b7a0, map: 'plaster', b: 'plasterB', bs: .6, r: .93 },
  sky:      { c: 0xb3c0c4, map: 'plaster', b: 'plasterB', bs: .6, r: .93 },
  parapet:  { c: 0xdcd4c4, map: 'plaster', b: 'plasterB', bs: 1, r: .95 },
  velvet:   { c: 0x24574a, map: 'cloth', b: 'weave', bs: .6, r: .8 },
  velvetD:  { c: 0x17392f, map: 'cloth', b: 'weave', bs: .6, r: .85 },
  brass:    { c: 0xb58d4a, r: .3, m: .9 },
  boucle:   { c: 0xe6dfd2, map: 'cloth', b: 'weave', bs: 2.6, r: 1 },
  taupe:    { c: 0x9b8b79, map: 'cloth', b: 'weave', bs: 1.4, r: .95 },
  ochre:    { c: 0xb9803a, map: 'cloth', b: 'weave', bs: 1.4, r: .95 },
  blue:     { c: 0x4d6676, map: 'cloth', b: 'weave', bs: 1.6, r: .95 },
  terra:    { c: 0xa4583d, map: 'cloth', b: 'weave', bs: 1.6, r: .95 },
  drape:    { c: 0xd9cfbe, map: 'cloth', b: 'weave', bs: 1, r: 1, side: 2 },
  drapeG:   { c: 0x2f5a4c, map: 'cloth', b: 'weave', bs: 1, r: 1, side: 2 },
  sadu:     { c: 0xffffff, map: 'sadu', b: 'rugB', bs: 2, r: 1 },
  cabinet:  { c: 0x7d8a78, r: .5 },
  cabinetW: { c: 0xebe6db, r: .5 },
  soil:     { c: 0x3a2e24, r: 1 },
  green:    { c: 0x4c6b3f, r: .65, side: 2 },
  green2:   { c: 0x6f8a52, r: .65, side: 2 },
  globe:    { c: 0xfff6e6, r: .4, glow: 0xffd9a0 },
  shade:    { c: 0xeadfca, r: .9, glow: 0xffcf94 },
  glass:    { c: 0x6d7c7c, r: .03, o: .11, e: 1.6 },
  frost:    { c: 0xe4eeee, r: .05, o: .2, e: 1.4 },
  screen:   { c: 0x08090b, r: .12, glow: 0x000000 },
  lamp:     { c: 0xfff4e2, r: .6, glow: 0xffd9a0 },
  strip:    { c: 0xffffff, r: .6, glow: 0xffe0b4 },
  hob:      { c: 0x2a0f08, r: .3, glow: 0xff4a12 },
  fridgeIn: { c: 0xe9eef0, r: .5, glow: 0xdfeaf0 }
};

/* walls and tall pieces are cut by a level plane per side of the home, like a section through a model */
K.cut = {}; for (const g of 'NSEWP') K.cut[g] = new T.Plane(new T.Vector3(0, -1, 0), 0);
K.poche = { value: new T.Color(0x2c3a3b) };
K.mats = [];
const mats = {};
K.mat = (name, g = '', tag = '') => {
  const key = name + g + tag; if (mats[key]) return mats[key];
  const d = DEF[name]; if (!d) throw new Error('material ' + name);
  const m = new T.MeshStandardMaterial({ color: d.c, roughness: d.r ?? .8, metalness: d.m ?? 0 });
  if (d.map) m.map = MAPS[d.map]();
  if (d.b) { m.bumpMap = MAPS[d.b](); m.bumpScale = d.bs; }
  if (d.o) { m.transparent = true; m.opacity = d.o; m.depthWrite = false; }
  if (d.glow !== undefined) { m.emissive.set(d.glow); m.emissiveIntensity = 0; }
  if (d.side) m.side = d.side;
  m.userData.env = d.e ?? 1; m.userData.bump = d.b ? d.bs : 0; m.name = key; m.userData.n = name;
  m.defines.JB_FIELD = ''; m.userData.mods = []; m.userData.kind = '';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, K.light); m.userData.mods.forEach(f => f(s)); };
  m.customProgramCacheKey = () => m.userData.kind;
  if (g) {
    m.clippingPlanes = [K.cut[g]]; m.clipShadows = true; m.side = T.DoubleSide; m.shadowSide = T.BackSide;
    if (!d.o) { m.userData.kind = 'cap'; m.userData.mods.push(s => { s.uniforms.uCap = K.poche; s.fragmentShader = 'uniform vec3 uCap;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif(!gl_FrontFacing) gl_FragColor=vec4(uCap,1.);'); }); }
  }
  K.mats.push(m);
  return mats[key] = m;
};

/* ---------- light that knows the rooms ----------
   One picture of the floor plan holds the lamp light and the daylight that reach every spot, worked out once from the
   real walls and windows. Each surface reads it, so thirty lamps cost no more than one and light never leaks through a wall. */
const F = K.F = { x0: -.6, z0: -4.5, w: 14, d: 29.2, cell: .05 }; F.nx = Math.round(F.w / F.cell); F.nz = Math.round(F.d / F.cell);
K.OX = -6.5; K.OZ = -10;
const half = T.DataUtils.toHalfFloat, blank = () => { const t = new T.DataTexture(new Uint16Array(F.nx * F.nz * 4).fill(half(0)), F.nx, F.nz, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; };
K.light = { uField: { value: blank() }, uBounce: { value: blank() }, uLampK: { value: 0 }, uInK: { value: 0 }, uLampC: { value: new T.Color(0xffdab0) } };
K.bakeLight = (rects, lamps, windows, done) => {
  const { nx, nz, cell, x0, z0 } = F, n = nx * nz, solid = new Uint8Array(n), V = new Float32Array(n * 3), D = new Float32Array(n), B = new Float32Array(n), seen = new Int32Array(n), hits = new Float32Array(n), jobs = []; let stamp = 0;
  const ix = x => Math.floor((x - x0) / cell), iz = z => Math.floor((z - z0) / cell);
  for (const r of rects) for (let j = Math.max(0, iz(r[2] + .01)); j <= Math.min(nz - 1, iz(r[3] - .01)); j++) for (let i = Math.max(0, ix(r[0] + .01)); i <= Math.min(nx - 1, ix(r[1] - .01)); i++) solid[j * nx + i] = 1;
  /* everything a point can see, as a list of cells */
  const sweep = (x, z, R, a0, a1, hit) => { stamp++; const step = cell * .8, N = Math.ceil((a1 - a0) * R / (cell * .8)), m = R / step; for (let k = 0; k < N; k++) { const a = a0 + (a1 - a0) * (k + .5) / N, dx = Math.cos(a) * step / cell, dz = Math.sin(a) * step / cell; let u = (x - x0) / cell, v = (z - z0) / cell; for (let q = 0; q < m; q++) { u += dx; v += dz; const i = u | 0, j = v | 0; if (i < 0 || j < 0 || i >= nx || j >= nz) break; const c = j * nx + i; if (solid[c]) break; if (seen[c] !== stamp) { seen[c] = stamp; hit(c, i, j); } } } };
  for (const l of lamps) jobs.push(() => { const [x, z, y, I, R] = l, h = Math.max(.35, Math.abs(y - .75)), low = y < 1.6; for (const [ox, oz] of [[-.07, -.04], [.07, .04], [-.04, .07], [.04, -.07]]) sweep(x + ox, z + oz, R, 0, Math.PI * 2, (c, i, j) => { const dx = x - (x0 + (i + .5) * cell), dz = z - (z0 + (j + .5) * cell), r2 = dx * dx + dz * dz, d2 = r2 + h * h, d = Math.sqrt(d2), k = I * .25 / d2 * (low ? 1 : Math.pow(h / d, .7)) * Math.pow(Math.max(0, 1 - r2 / (R * R)), 1.5); V[c * 3] += k * dx / d; V[c * 3 + 1] += k * h / d; V[c * 3 + 2] += k * dz / d; }); });
  for (const w of windows) jobs.push(() => { const [a, b, c, d, nxw, nzw, g] = w, A = Math.atan2(nzw, nxw), m = Math.max(3, Math.round(Math.hypot(c - a, d - b) / .28)); for (let s = 0; s < m; s++) { const t = (s + .5) / m, X = a + (c - a) * t + nxw * .16, Z = b + (d - b) * t + nzw * .16; sweep(X, Z, 7.5, A - 1.45, A + 1.45, (q, i, j) => { const dx = x0 + (i + .5) * cell - X, dz = z0 + (j + .5) * cell - Z, r = Math.hypot(dx, dz) || .01; D[q] += g * 1.9 / m * Math.hypot(c - a, d - b) * Math.max(0, (dx * nxw + dz * nzw) / r) / (r * r + 1.6) * Math.min(1, (7.5 - r) / 2); }); } });
  jobs.push(() => { /* light that has bounced: spread on a coarse copy of the plan, stopped by the walls */
    const M = 3, mx = Math.ceil(nx / M), mz = Math.ceil(nz / M), N = mx * mz, open = new Uint8Array(N); let L = new Float32Array(N), P = new Float32Array(N), L2 = new Float32Array(N), P2 = new Float32Array(N); const sL = new Float32Array(N), sP = new Float32Array(N);
    for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) { let k = 0, l = 0, p = 0, w = 0; for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) { const X = i * M + a, Z = j * M + b; if (X >= nx || Z >= nz) continue; const c = Z * nx + X; if (solid[c]) w++; else { k++; l += V[c * 3 + 1]; p += D[c]; } } const q = j * mx + i; open[q] = w < 4 ? 1 : 0; if (k) { sL[q] = l / k; sP[q] = p / k; } }
    for (let it = 0; it < 70; it++) { for (let j = 1; j < mz - 1; j++) for (let i = 1; i < mx - 1; i++) { const q = j * mx + i; if (!open[q]) continue; let a = 0, b = 0, w = 0; for (const o of [q - 1, q + 1, q - mx, q + mx]) if (open[o]) { a += L[o]; b += P[o]; w++; } if (!w) w = 1; L2[q] = a / w * .965 + sL[q] * .05; P2[q] = b / w * .972 + sP[q] * .045; } [L, L2] = [L2, L]; [P, P2] = [P2, P]; }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const u = Math.max(0, Math.min(mx - 1.001, (i + .5) / M - .5)), v = Math.max(0, Math.min(mz - 1.001, (j + .5) / M - .5)), a = u | 0, b = v | 0, fu = u - a, fv = v - b; let l = 0, p = 0, w = 0; for (const [q, g] of [[b * mx + a, (1 - fu) * (1 - fv)], [b * mx + a + 1, fu * (1 - fv)], [b * mx + mx + a, (1 - fu) * fv], [b * mx + mx + a + 1, fu * fv]]) if (open[q]) { l += L[q] * g; p += P[q] * g; w += g; } const c = j * nx + i; if (w > .001) { B[c] = l / w; hits[c] = p / w; } } });
  jobs.push(() => { /* carry the light two cells into every wall, so corners do not go black */
    const f = new Uint16Array(n * 4), g = new Uint16Array(n * 4), out = K.outdoor; const put = (c, a) => { f[c * 4] = half(V[a * 3]); f[c * 4 + 1] = half(V[a * 3 + 1]); f[c * 4 + 2] = half(V[a * 3 + 2]); f[c * 4 + 3] = half(0); g[c * 4] = half(B[a]); const o = out(x0 + (a % nx + .5) * cell, z0 + ((a / nx | 0) + .5) * cell); g[c * 4 + 1] = half(o ? 1 : Math.min(1.5, .46 + D[a] * .75 + hits[a] * 1.15)); };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = j * nx + i; if (!solid[c]) { put(c, c); continue; } let best = -1, bd = 9; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const X = i + a, Z = j + b; if (X < 0 || Z < 0 || X >= nx || Z >= nz || solid[Z * nx + X]) continue; const e = a * a + b * b; if (e < bd) { bd = e; best = Z * nx + X; } } if (best >= 0) put(c, best); else g[c * 4 + 1] = half(.7); }
    for (const [u, d] of [[K.light.uField, f], [K.light.uBounce, g]]) { u.value.image.data.set(d); u.value.needsUpdate = true; } done && done(); });
  const run = () => { const t = performance.now(); while (jobs.length && performance.now() - t < 10) jobs.shift()(); if (jobs.length) setTimeout(run, 4); }; run();
};
T.ShaderChunk.lights_pars_begin += `
#ifdef JB_FIELD
uniform sampler2D uField, uBounce; uniform float uLampK, uInK; uniform vec3 uLampC;
#endif
`;
T.ShaderChunk.lights_fragment_end = `
#ifdef JB_FIELD
{
  mat3 jR = mat3( viewMatrix ); vec3 jw = ( geometryPosition - viewMatrix[3].xyz ) * jR, jn = geometryNormal * jR;
  vec2 ju = ( jw.xz + jn.xz * .07 - vec2( ${(K.OX + F.x0).toFixed(3)}, ${(K.OZ + F.z0).toFixed(3)} ) ) / vec2( ${F.w.toFixed(3)}, ${F.d.toFixed(3)} );
  vec4 jb = texture2D( uBounce, ju ); float jd = mix( mix( 1., jb.g, .3 ), jb.g, uInK );
  irradiance *= jd; iblIrradiance *= jd; radiance *= mix( 1., jd, .8 );
  if ( uLampK > .001 ) {
    vec3 jv = texture2D( uField, ju ).rgb; float jl = length( jv ); float jy = mix( 1., mix( .72, 1.18, smoothstep( .2, 2.3, jw.y ) ), 1. - abs( jn.y ) );
    irradiance += uLampC * ( jb.r * uLampK * 3.6 * jy );
    if ( jl > .0005 ) { IncidentLight jL; jL.color = uLampC * ( jl * uLampK * 4.1 * jy ); jL.direction = ( viewMatrix * vec4( jv / jl, 0. ) ).xyz; jL.visible = true; RE_Direct( jL, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
  }
}
#endif
` + T.ShaderChunk.lights_fragment_end;

/* ---------- geometry ---------- */
const V = new T.Vector3(), Nn = new T.Vector3();
K.round = (w, h, d, r = .006, k = 1, puff = 0) => {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const s = puff ? 2 * k + 9 : 2 * k + 1, g = new T.BoxGeometry(1, 1, 1, s, s, s).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal;
  const bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r, half = .5 / s;
  for (let i = 0; i < p.count; i++) {
    V.fromBufferAttribute(p, i);
    if (!puff) {
      Nn.set(V.x - Math.sign(V.x) * half, V.y - Math.sign(V.y) * half, V.z - Math.sign(V.z) * half).normalize();
      p.setXYZ(i, bx * Math.sign(V.x) + Nn.x * r, by * Math.sign(V.y) + Nn.y * r, bz * Math.sign(V.z) + Nn.z * r);
      n.setXYZ(i, Nn.x, Nn.y, Nn.z);
    } else {
      const X = V.x * w, Y = V.y * h, Z = V.z * d, cx = K.clamp(X, -bx, bx), cy = K.clamp(Y, -by, by), cz = K.clamp(Z, -bz, bz);
      Nn.set(X - cx, Y - cy, Z - cz); const L = Nn.length() || 1; Nn.multiplyScalar(1 / L);
      let x = cx + Nn.x * r, y = cy + Nn.y * r, z = cz + Nn.z * r;
      if (L > 1e-6 || 1) y += Math.sign(y) * puff * Math.max(0, 1 - Math.pow(2 * x / w, 2)) * Math.max(0, 1 - Math.pow(2 * z / d, 2));
      p.setXYZ(i, x, y, z);
    }
  }
  if (puff) { g.deleteAttribute('normal'); weld(g); }
  return g;
};
const rounds = {}, roundNew = K.round; K.round = (...a) => (rounds[a.join()] ??= roundNew(...a)).clone();
/* smooth normals on a triangle soup */
const weld = g => {
  const p = g.attributes.position, key = {}, acc = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), id = new Int32Array(p.count);
  for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 2e3) + ',' + Math.round(p.getY(i) * 2e3) + ',' + Math.round(p.getZ(i) * 2e3); id[i] = key[k] ?? (key[k] = acc.push(new T.Vector3()) - 1); }
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    c.sub(b); a.sub(b); c.cross(a); for (let j = 0; j < 3; j++) acc[id[i + j]].add(c);
  }
  const n = new Float32Array(p.count * 3); acc.forEach(v => v.normalize());
  for (let i = 0; i < p.count; i++) acc[id[i]].toArray(n, i * 3);
  g.setAttribute('normal', new T.BufferAttribute(n, 3));
};
K.weld = weld;
/* lay textures at real size; grain runs along the chosen axis */
const unwrap = (g, along) => {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    let nx = 0, ny = 0, nz = 0; for (let j = 0; j < 3; j++) { nx += n.getX(i + j); ny += n.getY(i + j); nz += n.getZ(i + j); }
    nx = Math.abs(nx); ny = Math.abs(ny); nz = Math.abs(nz);
    for (let j = i; j < i + 3; j++) {
      const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      let u, v; if (ny >= nx && ny >= nz) { u = x; v = -z; if (along === 'x') { u = -z; v = x; } } else if (nx >= nz) { u = z; v = y; if (along === 'z' || along === 'x') { u = y; v = z; } } else { u = x; v = y; if (along === 'x' || along === 'z') { u = y; v = x; } }
      uv[j * 2] = u; uv[j * 2 + 1] = v;
    }
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
};
const merge = list => {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const out = new T.BufferGeometry();
  for (const [name, s] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const a = new Float32Array(n * s); let o = 0;
    for (const g of list) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new T.BufferAttribute(a, s));
  }
  return out;
};
const M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P3 = new T.Vector3(), S3 = new T.Vector3(1, 1, 1);

const protos = {};
/* A piece is one thing in the home (a wall, a sofa). It collects shapes in plan metres and becomes a few meshes. */
K.Piece = class {
  constructor(parent, px = 0, pz = 0, py = 0) { this.g = new T.Group(); this.g.position.set(px, py, pz); parent.add(this.g); this.o = [px, py, pz]; this.b = new Map(); this.parts = []; this.cutBy = ''; }
  by(g) { this.cutBy = g; return this; }
  part(x, y, z) { const p = new K.Piece(this.g, 0, 0); p.g.position.set(x - this.o[0], y - this.o[1], z - this.o[2]); p.o = [x, y, z]; p.cutBy = this.cutBy; this.parts.push(p); return p; }
  add(geo, mat, { at = [0, 0, 0], rot = [0, 0, 0], along, uv = true } = {}) {
    if (geo.index) geo = geo.toNonIndexed();
    M4.compose(P3.set(...at), Q.setFromEuler(E.set(...rot)), S3); geo.applyMatrix4(M4);
    if (uv) unwrap(geo, along);
    geo.translate(-this.o[0], -this.o[1], -this.o[2]);
    const m = typeof mat === 'string' ? K.mat(mat, this.cutBy) : mat;
    if (!this.b.has(m)) this.b.set(m, []); this.b.get(m).push(geo); return this;
  }
  box(x0, x1, y0, y1, z0, z1, mat, o = {}) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    return this.add(o.sharp ? new T.BoxGeometry(w, h, d) : K.round(w, h, d, o.r ?? .004, o.k ?? 1, o.puff), mat, { at: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], rot: o.rot, along: o.along });
  }
  cyl(x, z, y0, y1, r0, r1, mat, o = {}) { return this.add(new T.CylinderGeometry(r1, r0, y1 - y0, o.seg ?? 28, 1, !!o.open), mat, { at: [x, (y0 + y1) / 2, z], along: o.along }); }
  lathe(x, z, pts, mat, seg = 40) { return this.add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg), mat, { at: [x, 0, z] }); }
  /* plan polygon raised from y0 to y1 */
  ext(pts, y0, y1, mat, o = {}) {
    const s = pts instanceof T.Shape ? pts : new T.Shape(pts.map(p => new T.Vector2(p[0], -p[1]))), b = o.bevel ?? 0;
    return this.add(new T.ExtrudeGeometry(s, { depth: y1 - y0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 18 }), mat, { at: [0, y0 + b, 0], rot: [-Math.PI / 2, 0, 0], along: o.along });
  }
  flat(pts, y, mat) { return this.add(new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], -p[1])))), mat, { at: [0, y, 0], rot: [-Math.PI / 2, 0, 0] }); }
  tube(pts, r, mat, o = {}) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), !!o.closed, 'catmullrom', o.tension ?? .5), o.n ?? 32, r, o.seg ?? 8, !!o.closed), mat); }
  bar(a, b, w, h, mat, o = {}) { /* a straight member between two points */
    const A = new T.Vector3(...a), B = new T.Vector3(...b), L = A.distanceTo(B), dir = B.clone().sub(A).normalize();
    const g = o.round ? new T.CylinderGeometry(w / 2, w / 2, L, 10).rotateX(Math.PI / 2) : new T.BoxGeometry(w, h, L);
    const side = new T.Vector3(0, 1, 0).cross(dir); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); const up = dir.clone().cross(side);
    g.applyMatrix4(new T.Matrix4().makeBasis(side, up, dir)); g.translate(...A.add(B).multiplyScalar(.5).toArray());
    return this.add(g, mat);
  }
  /* repeated furniture: the shape is made once and shared */
  stamp(name, build) { const key = name + this.cutBy; if (!protos[key]) { const q = new K.Piece(new T.Group()).by(this.cutBy); build(q); protos[key] = [...q.b].map(([m, l]) => [m, merge(l)]); } this.like = protos[key]; return this; }
  done(item, shadow = true) {
    this.meshes = [];
    for (const [m, geo] of [...[...this.b].map(([m, l]) => [m, merge(l)]), ...(this.like || [])]) {
      const mesh = new T.Mesh(geo, m); mesh.castShadow = shadow && !m.transparent; mesh.receiveShadow = true; mesh.userData.item = item; mesh.userData.cut = m.clippingPlanes?.[0];
      if (m.transparent) mesh.renderOrder = 5;
      this.g.add(mesh); this.meshes.push(mesh);
    }
    this.b.clear(); this.parts.forEach(p => p.done(item, shadow)); return this;
  }
};
});
