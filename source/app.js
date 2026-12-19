/* The running app: build timeline, light, camera, walls, and the person who lives here. */
BOOT.push(() => {
'use strict';
const T = THREE, K = KIT, H = HOME, D = PLAN, { clamp, lerp, smooth, out, back } = K;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- renderer ---------- */
const canvas = $('#stage');
let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { document.body.classList.add('no3d'); return; }
renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = T.NoToneMapping; renderer.info.autoReset = true;
const scene = new T.Scene(); scene.background = new T.Color(0xd5dcda); scene.add(H.root);
const cam = new T.PerspectiveCamera(28, 1, .08, 160);

/* soft surroundings for reflections */
{
  const s = new T.Scene(), g = new T.SphereGeometry(10, 32, 20), c = [], p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10, z = p.getZ(i) / 10, k = smooth((y + .2) / 1.2), w = Math.max(0, -z) ** 3 * smooth((y + .3) * 2) * 1.6; c.push(lerp(.34, .95, k) + w, lerp(.33, .98, k) + w * .97, lerp(.31, 1.02, k) + w * .9); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  for (const [x, y, z, w, h] of [[-5, 6, -4, 3, 3], [4, 7, 3, 4, 2]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(3.4, 3.3, 3.1), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, .03).texture; pm.dispose();
}

const sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(3072, 2048); sun.shadow.radius = 2; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; scene.add(sun, sun.target);
/* the shadow picture is wrapped as tightly as possible round the home, or round you when you stand inside */
const hull = []; for (const x of [-.3, 13.2]) for (const z of [-4.3, 24.4]) for (const y of [-.12, 3.05]) hull.push(new T.Vector3(x + K.OX, y, z + K.OZ));
const sv = new T.Vector3(), sm = new T.Matrix4(), sUp = new T.Vector3(0, 1, 0);
const aimSun = () => {
  const c = sun.shadow.camera, inn = insideK > .5; sun.target.position.set(inn ? man.x + K.OX : 0, 0, inn ? man.z + K.OZ : 0); sun.position.copy(sunDir).multiplyScalar(34).add(sun.target.position); sm.lookAt(sun.position, sun.target.position, sUp).invert();
  let a = 9e9, b = -9e9, d = 9e9, e = -9e9; if (inn) { a = d = -8.5; b = e = 8.5; } else for (const p of hull) { sv.copy(p).sub(sun.target.position).applyMatrix4(sm); a = Math.min(a, sv.x); b = Math.max(b, sv.x); d = Math.min(d, sv.y); e = Math.max(e, sv.y); }
  Object.assign(c, { left: a, right: b, bottom: d, top: e, near: 1, far: 70 }); c.updateProjectionMatrix(); sun.target.updateMatrixWorld();
}; const sunDir = new T.Vector3(0, 1, 0);
const sky = new T.HemisphereLight(0xdfe9ee, 0xb9a48c, 1); scene.add(sky);

/* the table the model stands on */
const table = new T.Mesh(new T.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .3 })); table.position.y = -.121; table.receiveShadow = true; scene.add(table);

/* ---------- the architect's linework, drawn on the table ---------- */
const ink = { uT: { value: 0 }, uInk: { value: new T.Color(0x22302b) }, uPen: { value: new T.Color(0x74867c) }, uA: { value: 1 } };
let lines;
{
  const src = PLAN_LINES, n = src.length, pos = new Float32Array(n * 18), t = new Float32Array(n * 6), kind = new Float32Array(n * 6), wd = [.022, .007, .013];
  src.forEach((l, i) => {
    const x0 = l[0] / 1e3, z0 = l[1] / 1e3, x1 = l[2] / 1e3, z1 = l[3] / 1e3, k = l[4], L = Math.hypot(x1 - x0, z1 - z0) || 1e-6, w = wd[k] / 2, nx = -(z1 - z0) / L * w, nz = (x1 - x0) / L * w;
    const near = Math.min(Math.hypot(x0 - 4.6, z0 - 9.5), Math.hypot(x1 - 4.6, z1 - 9.5)) / 17, t0 = [.0, .22, .46][k] + near * [.42, .42, .4][k], t1 = t0 + L * .035, flip = Math.hypot(x0 - 4.6, z0 - 9.5) > Math.hypot(x1 - 4.6, z1 - 9.5), a = flip ? t1 : t0, b = flip ? t0 : t1;
    const q = [[x0 + nx, z0 + nz, a], [x1 + nx, z1 + nz, b], [x1 - nx, z1 - nz, b], [x0 + nx, z0 + nz, a], [x1 - nx, z1 - nz, b], [x0 - nx, z0 - nz, a]];
    q.forEach((v, j) => { pos[i * 18 + j * 3] = v[0]; pos[i * 18 + j * 3 + 2] = v[1]; t[i * 6 + j] = v[2]; kind[i * 6 + j] = k; });
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aT', new T.BufferAttribute(t, 1)); g.setAttribute('aK', new T.BufferAttribute(kind, 1));
  lines = new T.Mesh(g, new T.ShaderMaterial({ uniforms: ink, side: T.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: 'attribute float aT,aK; varying float vT,vK; void main(){vT=aT;vK=aK;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uT,uA; uniform vec3 uInk,uPen; varying float vT,vK; void main(){ if(vT>uT) discard; float tip=1.-smoothstep(0.,.03,uT-vT); vec3 c=mix(vK<1.5&&vK>.5?uPen:uInk,vec3(.07,.42,.31),tip*step(uT,.999)); gl_FragColor=vec4(c,uA*(vK<1.5&&vK>.5?.62:1.)); }' }));
  lines.position.y = -.118; lines.frustumCulled = false; lines.renderOrder = 1; H.root.add(lines);
}

/* floors are laid piece by piece, outwards from a doorway */
const lay = {};
const layable = (name, mode, ax, az, R) => {
  const m = K.mat(name), u = lay[name] = { value: 0 }; m.userData.kind += 'lay' + name;
  m.userData.mods.push(s => {
    s.uniforms.uLay = u;
    s.vertexShader = 'varying vec2 vPl;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPl=position.xz;');
    s.fragmentShader = 'varying vec2 vPl; uniform float uLay;\nfloat jh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      ${mode === 'plank' ? 'float r=floor(-vPl.y/.2); float q=mod(r,6.); float o=q<.5?0.:q<1.5?.4:q<2.5?.8:q<3.5?.2:q<4.5?.6:1.; vec2 id=vec2(floor((vPl.x+o)/1.2),r); vec2 mid=vec2((id.x+.5)*1.2-o,-(r+.5)*.2);'
      : `vec2 id=floor(vPl/${mode}); vec2 mid=(id+.5)*${mode};`}
      float ord=min(distance(mid,vec2(${ax.toFixed(2)},${az.toFixed(2)}))/${R.toFixed(2)},.9)*.96+jh(id)*.08;
      float fresh=1.-smoothstep(0.,.07,uLay*1.12-ord); if(ord>uLay*1.12-.0001) discard;`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),fresh*.5);');
  });
};
layable('stone', '.8', 4.7, 9.5, 12); layable('planks', 'plank', 7.3, 18, 9); layable('bathTile', '.6', 7.4, 12, 10); layable('paver', '.3', 9.5, 2.2, 11);

/* ---------- picture: resolve, contact shade, tone ---------- */
const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
let rt, ao; const vs = 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const aoM = new T.ShaderMaterial({ vertexShader: vs, depthTest: false, depthWrite: false, uniforms: { tD: { value: null }, nf: { value: new T.Vector2() }, res: { value: new T.Vector2() }, pj: { value: new T.Vector2() } }, fragmentShader: `
  varying vec2 vUv; uniform sampler2D tD; uniform vec2 res,nf,pj;
  vec3 P(vec2 u){ float z=nf.x*nf.y/(nf.y-textureLod(tD,u,0.).r*(nf.y-nf.x)); return vec3((u*2.-1.)/pj*z,-z); }
  void main(){ float d=texture2D(tD,vUv).r; if(d>.99999){gl_FragColor=vec4(1.);return;}
    vec2 e=1./res; vec3 p=P(vUv), r=P(vUv+vec2(e.x,0.)), l=P(vUv-vec2(e.x,0.)), t=P(vUv+vec2(0.,e.y)), b=P(vUv-vec2(0.,e.y));
    vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l, dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b, n=normalize(cross(dx,dy));
    float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), s1=0., s2=0., z2=p.z*p.z; const float R=.5, R2=.14;
    for(int i=0;i<14;i++){ float f=(float(i)+.5)/14., g=a+float(i)*2.39996; vec2 c=vec2(cos(g),sin(g)); c.x*=res.y/res.x;
      vec3 v=P(vUv+c*f*R*pj.y*.5/-p.z)-p; float vv=dot(v,v), q=max(R*R-vv,0.); s1+=q*q*q*max((dot(v,n)-.012-z2*3e-5)/(vv+.004),0.);
      if(i<7){ f=(float(i)+.5)/7.; v=P(vUv+c*f*R2*pj.y*.5/-p.z)-p; vv=dot(v,v); q=max(R2*R2-vv,0.); s2+=q*q*q*max((dot(v,n)-.004-z2*1.2e-5)/(vv+.0006),0.); } }
    float A=max(0.,1.-s1*.62/pow(R,6.)*5./14.*R), B=max(0.,1.-s2*.5/pow(R2,6.)*5./7.*R2);
    gl_FragColor=vec4(A*mix(1.,B,.8)); }` });
const outM = new T.ShaderMaterial({ vertexShader: vs, depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tD: { value: null }, tA: { value: null }, res: { value: new T.Vector2() }, nf: { value: new T.Vector2() }, amt: { value: 1 }, tint: { value: new T.Vector3(.2, .12, .08) } }, fragmentShader: `
  varying vec2 vUv; uniform sampler2D tC,tD,tA; uniform vec2 res,nf; uniform float amt; uniform vec3 tint;
  float lz(float d){ return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); }
  vec3 tone(vec3 c){ float x=min(c.r,min(c.g,c.b)), o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<.76) return c; float n=1.-.0576/(p+.24-.76); c*=n/p; float g=1.-1./(.15*(p-n)+1.); return mix(c,vec3(n),g); }
  void main(){ vec3 c=texture2D(tC,vUv).rgb; float z=lz(texture2D(tD,vUv).r), s=0., w=0.; vec2 e=1./res;
    for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 u=vUv+(vec2(x,y)+.5)*e; float k=max(1e-3,1.-abs(lz(texture2D(tD,u).r)-z)*14./(1.+z*.05)); s+=texture2D(tA,u).r*k; w+=k; }
    float a=mix(1.,s/w,amt); c*=mix(tint*(1.-a)+a,vec3(1.),a); c=tone(c*1.1);
    c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; gl_FragColor=vec4(c,1.); }` });
let W = 1, Hh = 1, quality = Math.min(devicePixelRatio || 1, 2), useAO = true;
const resize = () => {
  W = innerWidth; Hh = innerHeight; renderer.setPixelRatio(quality); renderer.setSize(W, Hh, false);
  const w = Math.floor(W * quality), h = Math.floor(Hh * quality); rt?.depthTexture.dispose(); rt?.dispose(); ao?.dispose();
  rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: quality > 1.6 ? 2 : 4, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) });
  const k = quality > 1.1 ? .5 : .66, hw = Math.ceil(w * k), hh = Math.ceil(h * k); ao = new T.WebGLRenderTarget(hw, hh, { depthBuffer: false });
  aoM.uniforms.res.value.set(hw, hh); outM.uniforms.res.value.set(hw, hh); cam.aspect = W / Hh; cam.updateProjectionMatrix(); wake();
};
const draw = () => {
  renderer.setRenderTarget(rt); renderer.render(scene, cam);
  aoM.uniforms.tD.value = outM.uniforms.tD.value = rt.depthTexture; aoM.uniforms.nf.value.set(cam.near, cam.far); aoM.uniforms.pj.value.set(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5]);
  if (useAO) { quad.material = aoM; renderer.setRenderTarget(ao); renderer.render(qs, qc); }
  outM.uniforms.tC.value = rt.texture; outM.uniforms.tA.value = ao.texture; outM.uniforms.nf.value.set(cam.near, cam.far); outM.uniforms.amt.value = useAO ? lerp(1, .55, insideK) : 0;
  quad.material = outM; renderer.setRenderTarget(null); renderer.render(qs, qc);
};
/* The first time a computer opens this page, its graphics card has to prepare every material. Doing that in the
   background while the drawing is traced keeps the rest of the film from freezing. */
const warm = { ready: true, then: [],
  start() {
    if (!renderer.extensions.has('KHR_parallel_shader_compile')) return; this.ready = false;
    const sets = {}, plane = new T.Plane(new T.Vector3(0, -1, 0), 99), bit = new T.PlaneGeometry(.01, .01);
    scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => (sets[m.clippingPlanes?.length || 0] ??= new Set()).add(o)); });
    renderer.setRenderTarget(rt);
    for (const n in sets) { /* a tiny clipped square first, so the renderer prepares the cut versions too */
      const m = new T.MeshBasicMaterial({ clippingPlanes: Array(+n).fill(plane) }), q = new T.Mesh(bit, m), s = new T.Scene(); q.frustumCulled = false; s.add(q); renderer.render(s, cam);
      sets[n].forEach(o => renderer.compile(o, cam, scene));
    }
    const t0 = performance.now(), look = () => { if (performance.now() - t0 < 45000 && !renderer.info.programs.every(p => p.isReady())) return setTimeout(look, 60); this.ready = true; this.then.splice(0).forEach(f => f()); wake(); };
    setTimeout(look, 60);
  } };
let awake = 4; const wake = (n = 3) => { awake = Math.max(awake, n); };

/* ---------- state ---------- */
const S = window.STATE = { t: 0, play: 0, auto: true, view: 'model', hour: 15.5, hourSet: false, lamps: false, lampsSet: false, height: H.H, low: true, lang: 'en', sizes: null, moved: false };
const on = {}, val = {}; for (const k in H.keys) on[k] = val[k] = 0;
let shadowsDirty = true;

/* ---------- time of day ---------- */
const C = (...h) => h.map(x => new T.Color(x));
const keys = [ /* hour, background, sun colour, sun strength, sky colour, ground colour, sky strength, reflections */
  [6, ...C(0x4a5660, 0xff9a5c, 0x9fb0c4, 0x6c6258), 0, .55, .3], [7, ...C(0xd6c6ae, 0xffa765, 0xd8d6dc, 0xb09680), 2.1, .85, .55], [9.5, ...C(0xd9dcd3, 0xfff2e2, 0xe2ebf0, 0xb9a692), 3.2, 1.3, .8],
  [15, ...C(0xd9dcd3, 0xfff3e4, 0xe2ebf0, 0xb9a692), 3.2, 1.3, .8], [17.4, ...C(0xded0b8, 0xffbc84, 0xdcd9dc, 0xb09680), 2.9, .95, .6], [18.2, ...C(0xbcae9c, 0xff9558, 0xb9b8c6, 0x8a786c), 1.5, .7, .42], [18.6, ...C(0x566159, 0xff8a4a, 0x98a2ba, 0x66605f), .4, .46, .28],
  [19.1, ...C(0x26342f, 0x9db4d8, 0x7f94b4, 0x3c3a3e), .16, .34, .2], [20.5, ...C(0x121c18, 0xa8bce0, 0x6f86ab, 0x2c2c32), .2, .26, .14], [24, ...C(0x0f1714, 0xa8bce0, 0x6f86ab, 0x2c2c32), .2, .22, .12]];
const cA = new T.Color(), dayDay = new T.Color();
let lampK = 0, film = ''; const bg = new T.Color();
const light = () => {
  const h = clamp(S.hour, 6, 24); let i = 0; while (i < keys.length - 2 && h > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], k = clamp((h - a[0]) / (b[0] - a[0]));
  bg.copy(a[1]).lerp(b[1], k); sun.color.copy(a[2]).lerp(b[2], k); sky.color.copy(a[3]).lerp(b[3], k); sky.groundColor.copy(a[4]).lerp(b[4], k).lerp(cA.copy(sky.color).lerp(sky.groundColor, .35), insideK * .75);
  const indoors = insideK; sun.intensity = lerp(a[5], b[5], k); sky.intensity = lerp(a[6], b[6], k) * lerp(1, 1.02, indoors); const env = lerp(a[7], b[7], k) * lerp(1, .86, indoors);
  K.mats.forEach(m => { m.envMapIntensity = env * m.userData.env; });
  const f = clamp((h - 6.3) / 12.3), night = h > 18.75, el = Math.PI * f, v = night ? [-.55, 1.5, -.25] : [-.42 - .1 * Math.sin(el), Math.max(.09, Math.sin(el) * 1.25), Math.cos(el)];
  sunDir.set(...v).normalize(); aimSun(); K.light.uInK.value = insideK;
  table.material.opacity = lerp(.16, .34, clamp(sun.intensity / 3.4)); const L = bg.r * .3 + bg.g * .6 + bg.b * .1;
  { const css = '#' + bg.getHexString(); if (css !== film) document.body.style.setProperty('--film', film = css); const m = Math.min(bg.r, bg.g, bg.b), o = m < .04 ? Math.sqrt(m / 6.25) - m : .04; scene.background.setRGB((bg.r + o) / 1.1, (bg.g + o) / 1.1, (bg.b + o) / 1.1, T.LinearSRGBColorSpace); } /* undo the tone curve, so page and picture share one colour */
  const dark = L < .16;
  if (document.body.classList.contains('dark') !== dark) document.body.classList.toggle('dark', dark);
  ink.uInk.value.set(dark ? 0xdbe5de : 0x22302b); ink.uPen.value.set(dark ? 0x7f958a : 0x74867c);
  K.poche.value.set(0x43544c).lerp(cA.set(0x7f9389), dark ? .4 : 0);
  outM.uniforms.tint.value.set(.2, .13, .1);
  shadowsDirty = true;
};
const GLOW = { lamp: 6, strip: 3, globe: 2.4, shade: 2.4 }, glows = K.mats.filter(m => GLOW[m.userData.n]);
const lampsNow = dt => {
  const want = S.lamps ? 1 : 0; if (Math.abs(lampK - want) > .001) { lampK = dt ? lerp(lampK, want, 1 - Math.exp(-dt * 5)) : want; if (Math.abs(lampK - want) < .004) lampK = want; wake(); light(); }
  const day = clamp((sun.intensity - .4) / 3), g = lampK * lerp(1, .4, day), show = H.pieces.length && S.t > 25;
  K.light.uLampK.value = show ? g : 0; for (const m of glows) m.emissiveIntensity = show ? lampK * GLOW[m.userData.n] * lerp(1, .6, day) : 0;
};

/* ---------- build timeline ---------- */
const apply = () => {
  if (!warm.ready && S.t > 4.55) S.t = 4.55;
  const t = S.t; ink.uT.value = clamp(t / 4.3) * 1.35; ink.uA.value = 1; lines.visible = t < 9.4;
  for (const p of H.pieces) {
    const k = clamp((t - p.t) / p.d), g = p.g; let vis = k > 0;
    if (p.how === 'cut') vis = t > p.t;
    else if (p.how === 'slab') g.scale.y = Math.max(.02, out(k)), g.position.y = p.y0 - .12 * (1 - out(k));
    else if (p.how === 'lay') { lay[p.lay].value = k; }
    else if (p.how === 'rise') g.scale.y = Math.max(.001, out(k));
    else if (p.how === 'drop') { const e = back(k); g.position.y = p.y0 + (1 - out(k)) * .55; g.scale.setScalar(lerp(.82, 1, e)); }
    else if (p.how === 'grow') g.scale.setScalar(Math.max(.001, back(k)));
    else if (p.how === 'hang') { g.scale.y = Math.max(.001, out(k)); }
    else if (p.how === 'unroll') g.scale.z = Math.max(.001, out(k));
    g.visible = vis;
  }
  wallUp = out(clamp((t - 9) / 3.2)); shadowsDirty = true;
  if (!S.hourSet) { const h = lerp(15.5, 19.25, smooth(clamp((t - 25.8) / 3.6))); if (h !== S.hour) { S.hour = h; light(); } }
  if (!S.lampsSet) S.lamps = t > 26.6 || S.hour > 18.2;
  if (t < 27.4) { man.g.visible = false; man.in = false; man.stop(); } else if (!man.in) man.enter();
  ui.timeline(); wake();
};
let wallUp = 0;

/* ---------- wall heights ---------- */
const cut = { N: H.H, S: H.H, E: H.H, W: H.H, P: H.H };
const walls = dt => {
  const x = cam.position.x - view.x, z = cam.position.z - view.z, L = Math.hypot(x, z) || 1e-6, steep = cam.position.y / L > 5, inn = insideK > .5, near = { N: z / L < -.22, S: z / L > .22, W: x / L < -.22, E: x / L > .22, P: true };
  let moving = false;
  for (const g in cut) {
    const want = inn ? H.H : S.low && near[g] && !steep ? Math.min(S.height, g === 'P' ? 1.18 : 1.0) : S.height; let v = cut[g];
    v = dt && Math.abs(v - want) > .004 ? lerp(v, want, 1 - Math.exp(-dt * 6)) : want; if (v !== cut[g]) moving = true; cut[g] = v;
    const h = wallUp * (v > H.H - .01 ? H.H + .04 : v + .013); /* the 13 mm keeps the cut off counter and ledge tops */ if (Math.abs(K.cut[g].constant - h) > 1e-5) { K.cut[g].constant = h; shadowsDirty = true; }
    H.caps[g].position.y = h + .0006; H.caps[g].visible = wallUp > .002 && h < H.H + .01;
  }
  if (moving) wake();
};

/* ---------- camera ---------- */
const view = { az: -2, el: .9, r: 40, x: 0, y: 0, z: 0 }; let fly = null, insideK = 0, yaw = Math.PI, pitch = -.12;
const wide = () => W / Hh > 1.05;
const pts = list => list.map(p => new T.Vector3(p[0] + K.OX, p[1], p[2] + K.OZ)), box = pts([[0, -.1, -4.2], [0, 1.1, -4.2], [12.8, -.1, -4.2], [12.8, 1.1, -3.8], [13.1, 3, 6.4], [13.1, -.1, 24.3], [13.1, 3, 24.3], [0, -.1, 24.1], [0, 1.1, 24.1]]), boxPlan = pts([[-1.35, 0, -4.2], [0, 1.1, -5.4], [13.1, 1.1, 6.4], [13.1, 1.1, 24.3], [0, 1.1, 24.1]]);
const place = (c, v) => { const ce = Math.cos(v.el); c.position.set(v.x + v.r * ce * Math.sin(v.az), v.y + v.r * Math.sin(v.el), v.z + v.r * ce * Math.cos(v.az)); c.up.set(0, 1, 0); c.lookAt(v.x, v.y, v.z); c.updateMatrixWorld(); };
const probe = new T.PerspectiveCamera(), pv = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
const fit = (az, el, flat) => { /* frame the whole home between the controls */
  const v = { az, el, r: 44, x: 0, y: .3, z: 0 }, m = ui.margins(); probe.fov = 28; probe.aspect = W / Hh; probe.updateProjectionMatrix();
  const L = -1 + 2 * m.l / W, R = 1 - 2 * m.r / W, B = -1 + 2 * m.b / Hh, U = 1 - 2 * m.t / Hh;
  for (let i = 0; i < 14; i++) {
    place(probe, v); let a = 9, b = -9, c = 9, d = -9; for (const p of flat ? boxPlan : box) { pv.copy(p).project(probe); a = Math.min(a, pv.x); b = Math.max(b, pv.x); c = Math.min(c, pv.y); d = Math.max(d, pv.y); }
    const s = Math.max((b - a) / (R - L), (d - c) / (U - B)); v.r *= lerp(1, s, .85); const half = Math.tan(probe.fov * Math.PI / 360) * v.r; right.setFromMatrixColumn(probe.matrixWorld, 0); up.setFromMatrixColumn(probe.matrixWorld, 1);
    const dx = ((a + b) / 2 - (L + R) / 2) * half * probe.aspect * .8, dy = ((c + d) / 2 - (B + U) / 2) * half * .8; v.x += right.x * dx + up.x * dy; v.y += 0; v.z += right.z * dx + up.z * dy; if (el < 1.4) { v.x += 0; v.y += up.y * dy; }
  }
  return v;
};
const poses = () => ({ plan: fit(wide() ? -Math.PI / 2 : 0, 1.5695, true), model: fit(wide() ? -1.76 : -.42, wide() ? .93 : .98) });
let pose = null, bumpF = 1, close = false; /* surface relief stays the same size at every zoom */
const mix = (a, b, k) => { let d = (b.az - a.az) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return { az: a.az + d * k, el: lerp(a.el, b.el, k), r: lerp(a.r, b.r, k), x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) }; };
const flyTo = (to, d = 1.1) => { fly = { a: { ...view }, b: to, k: 0, d: calm ? .01 : d }; wake(); };
const qa = new T.Quaternion(), qb = new T.Quaternion(), eye = new T.Vector3(), eul = new T.Euler(0, 0, 0, 'YXZ');
const camera = dt => {
  if (!pose) pose = poses();
  if (S.auto && S.view === 'model' && !fly) Object.assign(view, mix(pose.plan, pose.model, smooth(clamp((S.t - 4.2) / 7))));
  if (fly) { fly.k = Math.min(1, fly.k + dt / fly.d); Object.assign(view, mix(fly.a, fly.b, smooth(fly.k))); if (fly.k >= 1) fly = null; wake(); }
  const want = S.view === 'inside' ? 1 : 0; if (Math.abs(insideK - want) > 1e-6) { insideK = calm ? want : want ? Math.min(1, insideK + dt / 1.5) : Math.max(0, insideK - dt / 1.1); wake(); light(); }
  place(cam, view); const k = smooth(insideK); let f = 28;
  if (k > 0) { qa.copy(cam.quaternion); eye.copy(cam.position); man.eye(pv); cam.position.lerp(pv, k); qb.setFromEuler(eul.set(pitch, yaw, 0)); cam.quaternion.copy(qa).slerp(qb, smooth(clamp(k * 1.3 - .1))); f = lerp(28, wide() ? 62 : 74, k); }
  const near = k > 0 ? .08 : Math.max(.2, view.r * .12); if (Math.abs(cam.fov - f) > .01 || Math.abs(cam.near - near) > .01) { cam.fov = f; cam.near = near; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
  const mpp = lerp(2 * view.r * .2493, 3.2, k) / (Hh * quality), bf = clamp(.0034 / mpp, .08, 1.4); if (Math.abs(bf - bumpF) > .02) { bumpF = bf; K.mats.forEach(m => { if (m.userData.bump) m.bumpScale = m.userData.bump * bf; }); }
  { const c = S.view !== 'inside' && S.t > 0 && view.r < pose.model.r * .74; if (c !== close) document.body.classList.toggle('close', close = c); }
  if (H.ceiling.g.visible !== insideK > .97) shadowsDirty = true; H.ceiling.g.visible = H.fittings.g.visible = insideK > .97; man.hide(insideK > .6); if (k > 0 && Math.hypot(sun.target.position.x - man.x - K.OX, sun.target.position.z - man.z - K.OZ) > 2.5) { aimSun(); shadowsDirty = true; }
};

/* ---------- finding a way round the furniture ---------- */
const cell = .07, X0 = -.3, Z0 = -4.4, NX = 192, NZ = 408, RAD = .17, grid = new Uint8Array(NX * NZ).fill(1);
{
  const each = (x0, x1, z0, z1, f) => { for (let j = Math.max(0, Math.floor((z0 - Z0) / cell)); j <= Math.min(NZ - 1, Math.ceil((z1 - Z0) / cell)); j++) for (let i = Math.max(0, Math.floor((x0 - X0) / cell)); i <= Math.min(NX - 1, Math.ceil((x1 - X0) / cell)); i++) f(j * NX + i, X0 + (i + .5) * cell, Z0 + (j + .5) * cell); };
  for (const k in D.rooms) { const p = D.rooms[k], xs = p.map(q => q[0]), zs = p.map(q => q[1]); each(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), (c, x, z) => { if (H.inPoly(p, x, z)) grid[c] = 0; }); }
  for (const n in D.openings) { const o = D.openings[n]; if (o[4] === 0 && n !== 'main' && n !== 'guest') each(o[0], o[1], o[2], o[3], (c, x, z) => { if (x > o[0] && x < o[1] && z > o[2] && z < o[3]) grid[c] = 0; }); }
  for (const n of ['main', 'guest']) { const o = D.openings[n]; H.rects.push([o[0], o[1], o[2], o[3]]); }
  for (const r of H.rects) each(r[0] - RAD, r[1] + RAD, r[2] - RAD, r[3] + RAD, (c, x, z) => { if (Math.hypot(Math.max(r[0] - x, 0, x - r[1]), Math.max(r[2] - z, 0, z - r[3])) < RAD) grid[c] = 1; });
  for (const q of H.circles) each(q[0] - q[2] - RAD, q[0] + q[2] + RAD, q[1] - q[2] - RAD, q[1] + q[2] + RAD, (c, x, z) => { if (Math.hypot(x - q[0], z - q[1]) < q[2] + RAD) grid[c] = 1; });
}
const ci = x => Math.floor((x - X0) / cell), cj = z => Math.floor((z - Z0) / cell), free = (x, z) => { const i = ci(x), j = cj(z); return i >= 0 && j >= 0 && i < NX && j < NZ && !grid[j * NX + i]; };
const nearest = (x, z) => { if (free(x, z)) return [x, z]; let b = null, bd = 1e9; const a = ci(x), c = cj(z); for (let j = Math.max(0, c - 26); j < Math.min(NZ, c + 27); j++) for (let i = Math.max(0, a - 26); i < Math.min(NX, a + 27); i++) if (!grid[j * NX + i] && reach[j * NX + i]) { const d = (i - a) ** 2 + (j - c) ** 2; if (d < bd) { bd = d; b = [X0 + (i + .5) * cell, Z0 + (j + .5) * cell]; } } return b; };
const reach = new Uint8Array(NX * NZ); { const q = [cj(8.9) * NX + ci(8.3)]; reach[q[0]] = 1; while (q.length) { const c = q.pop(), i = c % NX; for (const d of [1, -1, NX, -NX]) { const n = c + d; if (n < 0 || n >= NX * NZ || Math.abs(n % NX - i) > 1 || grid[n] || reach[n]) continue; reach[n] = 1; q.push(n); } } }
const clear = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / .03); for (let i = 1; i < n; i++) if (!free(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n))) return false; return true; };
const route = (a, b) => {
  const s = nearest(...a), e = nearest(...b); if (!s || !e) return null; const S0 = cj(s[1]) * NX + ci(s[0]), E0 = cj(e[1]) * NX + ci(e[0]), g = new Float64Array(NX * NZ).fill(1e9), shut = new Uint8Array(NX * NZ), from = new Int32Array(NX * NZ).fill(-1), open = [[0, S0]], ex = E0 % NX, ey = E0 / NX | 0; g[S0] = 0;
  while (open.length) { /* small binary heap */
    const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let i = 0; for (;;) { let l = 2 * i + 1; if (l >= open.length) break; if (l + 1 < open.length && open[l + 1][0] < open[l][0]) l++; if (open[l][0] >= open[i][0]) break;[open[l], open[i]] = [open[i], open[l]]; i = l; } }
    const c = top[1]; if (c === E0) break; if (shut[c]) continue; shut[c] = 1; const x = c % NX, y = c / NX | 0;
    for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dy) continue; const i = x + dx, j = y + dy; if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const n = j * NX + i; if (grid[n] || (dx && dy && (grid[y * NX + i] || grid[j * NX + x]))) continue; const ng = g[c] + (dx && dy ? 1.414 : 1); if (ng < g[n]) { g[n] = ng; from[n] = c; open.push([ng + Math.hypot(i - ex, j - ey), n]); let q = open.length - 1; while (q) { const p = (q - 1) >> 1; if (open[p][0] <= open[q][0]) break;[open[p], open[q]] = [open[q], open[p]]; q = p; } } }
  }
  if (from[E0] < 0 && E0 !== S0) return null; const raw = [e]; for (let c = from[E0]; c >= 0 && c !== S0; c = from[c]) raw.push([X0 + (c % NX + .5) * cell, Z0 + ((c / NX | 0) + .5) * cell]); raw.push(a); raw.reverse();
  const path = [raw[0]]; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !clear(raw[i], raw[j])) j--; path.push(raw[j]); i = j; } return path;
};

/* ---------- the person ---------- */
const man = (() => {
  const g = new T.Group(), body = new T.Group(); g.add(body); H.root.add(g); g.visible = false; const M = K.mat('person'), J = {};
  const cap = (r, l, y = 0) => { const m = new T.Mesh(new T.CapsuleGeometry(r, l, 6, 16), M); m.position.y = y; m.castShadow = true; m.receiveShadow = true; return m; }, joint = (p, x, y, z) => { const j = new T.Group(); j.position.set(x, y, z); p.add(j); return j; };
  const hips = joint(body, 0, .9, 0), chest = joint(hips, 0, .06, 0), torso = cap(.118, .3, .24); torso.scale.set(1.28, 1, .82); chest.add(torso); const pel = cap(.1, .05, .0); pel.scale.set(1.3, 1, .95); hips.add(pel);
  const neck = cap(.043, .06, .5); chest.add(neck); const head = new T.Mesh(new T.SphereGeometry(.1, 28, 22), M); head.scale.set(.88, 1.16, .98); head.position.set(0, .655, .012); head.castShadow = true; chest.add(head);
  for (const s of [-1, 1]) {
    const n = s < 0 ? 'R' : 'L', th = joint(hips, s * .085, -.03, 0); th.add(cap(.066, .3, -.2)); const kn = joint(th, 0, -.42, 0); kn.add(cap(.05, .3, -.2)); const ft = cap(.042, .13, 0); ft.rotation.x = Math.PI / 2; ft.position.set(0, -.415, .055); kn.add(ft); J['leg' + n] = th; J['knee' + n] = kn;
    const sh = joint(chest, s * .178, .395, 0); sh.add(cap(.043, .2, -.13)); sh.rotation.z = s * .09; const el = joint(sh, 0, -.28, 0); el.add(cap(.036, .19, -.12)); const ha = new T.Mesh(new T.SphereGeometry(.043, 14, 12), M); ha.scale.set(.75, 1.25, 1); ha.position.y = -.275; ha.castShadow = true; el.add(ha); J['arm' + n] = sh; J['el' + n] = el;
  }
  const stand = { y: .9, rx: 0, lean: 0, legL: 0, legR: 0, kneeL: .03, kneeR: .03, armL: .04, armR: .04, elL: -.18, elR: -.18 }, P = { ...stand };
  const POSE = { stand, sit: { y: .52, rx: 0, lean: -.1, legL: -1.5, legR: -1.46, kneeL: 1.45, kneeR: 1.5, armL: -.55, armR: -.5, elL: -.75, elR: -.8 }, chair: { y: .58, rx: 0, lean: .04, legL: -1.48, legR: -1.5, kneeL: 1.5, kneeR: 1.46, armL: -.75, armR: -.7, elL: -.9, elR: -.95 }, lie: { y: .0, rx: -Math.PI / 2, lean: 0, legL: -.05, legR: .04, kneeL: .12, kneeR: .02, armL: -.1, armR: .05, elL: -.5, elR: -.15 }, use: { ...stand, lean: .12, armL: -.95, armR: -1.05, elL: -.6, elR: -.5 }, rail: { ...stand, lean: .14, armL: -.75, armR: -.75, elL: -.75, elR: -.75, legL: -.06, legR: .08 }, wash: { ...stand, armL: -2.0, armR: -2.1, elL: -1.85, elR: -1.75 } };
  const me = { g, in: false, x: 4.3, z: 9.5, a: Math.PI / 2, cruise: 1.45, path: null, pose: 'stand', then: null, act: null, phase: 0, sp: 0, y: 0, moving: false, blend: 1 };
  let seat = null;
  me.eye = v => v.set(me.x + K.OX, me.act?.pose === 'lie' ? .95 : lerp(1.62, 1.16, seat && me.act?.pose !== 'lie' ? me.blend : 0), me.z + K.OZ);
  me.hide = h => { body.visible = !h; };
  me.stop = () => { me.path = null; me.then = null; };
  me.leave = () => { if (me.act) { if (me.act.on && !me.act.keep) on[me.act.on] = 0; me.act = null; me.pose = 'stand'; if (seat) { me.x = seat.sx; me.z = seat.sz; seat = null; me.blend = 1; } ui.said(null); } };
  me.enter = () => { me.in = true; me.leave(); me.x = 4.3; me.z = 9.5; me.a = Math.PI / 2; g.visible = true; me.born = calm ? 1 : 0; if (S.play <= 0 || S.view === 'inside') { me.x = 8.4; me.z = 8.4; me.a = 1; me.born = 1; } else setTimeout(() => { if (me.in && !me.path && !S.moved) me.go(8.6, 8.5); }, 350); };
  me.go = (x, z, then) => { if (!me.in) return false; me.leave(); const p = route([me.x, me.z], [x, z]); if (!p) return false; me.path = p.slice(1); let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); me.cruise = clamp(1.45 + (L - 4) * .09, 1.45, 2.5); me.then = then || null; ui.mark(p[p.length - 1]); wake(); return true; };
  me.perform = act => { me.act = act; if (act.face !== undefined) me.face = act.face; me.pose = act.pose || 'use'; if (act.seat) { seat = { x: act.seat[0], z: act.seat[1], sx: me.x, sz: me.z }; me.blend = 0; } if (act.on) on[act.on] = 1; ui.said(act); };
  const turn = (want, dt, sp = 9) => { let d = (want - me.a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; me.a += clamp(d, -sp * dt, sp * dt); return Math.abs(d); };
  me.step = (dt, key) => {
    if (!me.in) return; let vx = 0, vz = 0;
    if (me.born < 1) { me.born = Math.min(1, me.born + dt * 2.2); wake(); }
    if (key) { if (me.act) me.leave(); me.path = null; me.then = null; S.moved = true; vx = key[0]; vz = key[1]; }
    else if (me.path) { const p = me.path[0], dx = p[0] - me.x, dz = p[1] - me.z, L = Math.hypot(dx, dz); if (L < .05) { me.path.shift(); if (!me.path.length) { me.path = null; ui.mark(null); const f = me.then; me.then = null; if (f) me.perform(f); } } else { vx = dx / L; vz = dz / L; } }
    const go = vx || vz; me.sp = lerp(me.sp, go ? key ? 1.9 : me.cruise : 0, 1 - Math.exp(-dt * 10)); me.moving = !!go;
    if (go) {
      const s = Math.min(me.sp * dt, me.path ? Math.hypot(me.path[0][0] - me.x, me.path[0][1] - me.z) : 9); let nx = me.x + vx * s, nz = me.z + vz * s;
      if (key) { if (!free(me.x, me.z)) { const q = nearest(me.x, me.z); if (q) { me.x = q[0]; me.z = q[1]; } } if (free(nx, nz)) { me.x = nx; me.z = nz; } else if (free(nx, me.z)) me.x = nx; else if (free(me.x, nz)) me.z = nz; } else { me.x = nx; me.z = nz; }
      turn(Math.atan2(vx, vz), dt); me.phase += s * 4.6 / Math.max(1, me.sp / 1.7); if (S.view === 'inside' && me.path && !look.drag) { let d = (Math.atan2(-vx, -vz) - yaw) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; yaw += d * (1 - Math.exp(-dt * 2.4)); } wake();
    } else if (me.act && me.face !== undefined) { if (turn(me.face, dt, 7) > .01) wake(); }
    if (me.act?.seat && me.blend < 1) { me.blend = Math.min(1, me.blend + dt * 1.5); const k = smooth(me.blend); me.x = lerp(seat.sx, seat.x, k); me.z = lerp(seat.sz, seat.z, k); wake(); }
    const tg = POSE[me.pose], w = Math.min(1.2, me.sp / 1.45), sn = Math.sin(me.phase), k = 1 - Math.exp(-dt * 8); let far = 0;
    for (const q in P) { let v = tg[q]; if (w > .02 && me.pose === 'stand') { if (q === 'legL') v = sn * .52 * w; if (q === 'legR') v = -sn * .52 * w; if (q === 'kneeL') v = Math.max(0, Math.cos(me.phase)) * .85 * w + .05; if (q === 'kneeR') v = Math.max(0, -Math.cos(me.phase)) * .85 * w + .05; if (q === 'armL') v = -sn * .42 * w; if (q === 'armR') v = sn * .42 * w; if (q === 'elL' || q === 'elR') v = -.3 - .2 * w; if (q === 'lean') v = .05 * w; } const d = v - P[q]; if (Math.abs(d) > .002) far = 1; P[q] += d * (w > .02 ? 1 - Math.exp(-dt * 22) : k); }
    if (far) wake();
    const lift = me.act?.pose === 'lie' ? .62 * smooth(me.blend) : 0; g.position.set(me.x, lift, me.z); g.rotation.y = me.a; g.scale.setScalar(Math.max(.001, smooth(me.born)));
    hips.position.y = P.y + (me.pose === 'stand' ? -Math.abs(Math.cos(me.phase)) * .012 * w : 0); body.rotation.x = P.rx; chest.rotation.x = P.lean; for (const n of ['legL', 'legR', 'kneeL', 'kneeR', 'armL', 'armR', 'elL', 'elR']) J[n].rotation.x = P[n];
    if (far || go) shadowsDirty = true;
    /* a door opens when the way leads through it, and closes behind */
    for (const d in H.doors) {
      const q = H.doors[d], L = Math.hypot(me.x - q.x, me.z - q.z); let want = L < .5 && (me.moving || on[d]);
      if (!want && L < 1.5 && me.moving) { if (key) want = L < 1.2 && ((q.x - me.x) * vx + (q.z - me.z) * vz) / L > .55; else if (me.path) { let a = [me.x, me.z]; for (const b of me.path.slice(0, 3)) { const ex = b[0] - a[0], ez = b[1] - a[1], u = clamp(((q.x - a[0]) * ex + (q.z - a[1]) * ez) / (ex * ex + ez * ez || 1)); if (Math.hypot(q.x - a[0] - ex * u, q.z - a[1] - ez * u) < .34) { want = true; break; } a = b; } } }
      if (q.out && me.x > 4.95) want = false; if (want != on[d] && !held[d]) { on[d] = want ? 1 : 0; wake(); }
    }
  };
  return me;
})();
const held = {};

/* ---------- things you can use ---------- */
const flip = k => { on[k] = on[k] ? 0 : 1; if (H.doors[k]) held[k] = !!on[k]; wake(); };

/* small effects */
const fx = {};
{
  const root = H.root, water = new T.MeshStandardMaterial({ color: 0xcfe6ee, transparent: true, opacity: .55, roughness: .05, depthWrite: false });
  const stream = (x, z, y0, y1, r) => { const m = new T.Mesh(new T.CylinderGeometry(r, r * 1.15, 1, 10), water); m.position.set(x, (y0 + y1) / 2, z); m.scale.y = y1 - y0; m.visible = false; root.add(m); return m; };
  fx.taps = H.taps.map(([k, x, z, a, b]) => [k, stream(x, z, a, b, .007)]);
  const n = 240, p = new Float32Array(n * 6), r = K.rng(4); fx.drops = Array.from({ length: n }, () => [(r() - .5) * .24, (r() - .5) * .24, r(), .8 + r() * .5]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); fx.shower = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xbfd9e4, transparent: true, opacity: .6 })); fx.shower.frustumCulled = false; fx.shower.visible = false; root.add(fx.shower);
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); const tx = new T.CanvasTexture(c);
  fx.steam = Array.from({ length: 9 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0 })); s.userData.p = i / 9; s.visible = false; root.add(s); return s; });
  const px = 10.31, pz = 13.8, pot = new K.Piece(root, px, pz, .91); pot.lathe(px, pz, [[0, .915], [.085, .915], [.092, .925], [.092, 1.02], [.086, 1.02], [.086, .93], [0, .93]], 'brass'); pot.lathe(px, pz, [[0, .985], [.086, .985]], 'terra'); for (const a of [-1, 1]) pot.bar([px + a * .09, 1.0, pz], [px + a * .13, 1.0, pz], .03, .01, 'brass'); pot.done('hob'); pot.g.visible = false; fx.pot = pot.g; fx.at = [px, pz];
  /* television picture: hills at dusk, painted here */
  const tv = document.createElement('canvas'); tv.width = 640; tv.height = 360; const d = tv.getContext('2d'), s = d.createLinearGradient(0, 0, 0, 360); s.addColorStop(0, '#26405c'); s.addColorStop(.45, '#d98a58'); s.addColorStop(.62, '#f5c98c'); d.fillStyle = s; d.fillRect(0, 0, 640, 360); d.fillStyle = '#ffe7b8'; d.beginPath(); d.arc(430, 196, 26, 0, 7); d.fill();
  [['#a8604a', 220, 26, 5], ['#6d4140', 252, 34, 8], ['#33292f', 296, 30, 11]].forEach(([col, y, a, f], i) => { d.fillStyle = col; d.beginPath(); d.moveTo(0, 360); for (let x = 0; x <= 640; x += 8) d.lineTo(x, y + Math.sin(x / 640 * f + i * 2) * a * .6 + Math.sin(x / 640 * f * 2.3 + i) * a * .3); d.lineTo(640, 360); d.fill(); });
  const tt = new T.CanvasTexture(tv); tt.colorSpace = T.SRGBColorSpace; for (const k in H.screens) { const m = H.screens[k]; m.emissiveMap = tt; m.emissive.set(0xffffff); }
}
let clock = 0, washT = 0; const moved = {}, showers = H.showers.map(q => q[0]);
const effects = dt => {
  clock += dt; let live = false;
  for (const k in val) { const w = on[k], sp = H.keys[k]; if (Math.abs(val[k] - w) > .002) { val[k] = lerp(val[k], w, 1 - Math.exp(-dt * sp)); if (Math.abs(val[k] - w) <= .004) val[k] = w; live = true; if (H.moving[k]) shadowsDirty = true; } if (H.moving[k] && moved[k] !== val[k]) H.moving[k](moved[k] = val[k]); }
  K.mat('hob', 'P').emissiveIntensity = val.hob * 1.3; for (const k in H.screens) H.screens[k].emissiveIntensity = val[k] * (S.hour > 18.3 ? .8 : 1.25);
  for (const [k, m] of fx.taps) if (m.visible = val[k] > .3) live = true; fx.pot.visible = val.hob > .02; fx.pot.scale.setScalar(Math.max(.001, smooth(val.hob)));
  const sh = showers.findIndex(k => val[k] > .05), wet = sh < 0 ? 0 : val[showers[sh]]; if (sh >= 0) fx.shower.position.set(H.showers[sh][1], 0, H.showers[sh][2]);
  fx.shower.visible = sh >= 0; if (fx.shower.visible) { const a = fx.shower.geometry.attributes.position; fx.drops.forEach((d, i) => { const y = 2.1 - ((clock * d[3] * 2.6 + d[2] * 2.1) % 2.1); a.setXYZ(i * 2, d[0], y, d[1]); a.setXYZ(i * 2 + 1, d[0], Math.max(.01, y - .1), d[1]); }); a.needsUpdate = true; fx.shower.material.opacity = .55 * wet; live = true; }
  fx.steam.forEach(s => { const k = (s.userData.p + clock * .33) % 1; s.visible = val.hob > .4; if (s.visible) { s.position.set(fx.at[0] + Math.sin(k * 5 + s.userData.p * 9) * .03, 1.02 + k * .5, fx.at[1] + Math.cos(k * 4 + s.userData.p * 7) * .03); s.scale.setScalar(.07 + k * .2); s.material.opacity = Math.sin(k * Math.PI) * .42 * val.hob; live = true; } });
  if (on.washer) { washT += dt; H.drum.rotation.x = washT * 5; live = true; if (washT > 14) { on.washer = 0; washT = 0; } }
  if (live) wake();
};

/* ---------- pointing, dragging, keys ---------- */
const ray = new T.Raycaster(), nd = new T.Vector2(), ptr = new Map(), look = { drag: false }, keysDown = new Set();
const pick = (x, y) => {
  if (S.t < 27.4) return null; nd.set(x / W * 2 - 1, 1 - y / Hh * 2); ray.setFromCamera(nd, cam); const list = []; H.pieces.forEach(p => { if (p.g.visible) list.push(p.g); });
  for (const h of ray.intersectObjects(list, true)) { const c = h.object.userData.cut; if (c && h.point.y > c.constant + .002) continue; const id = h.object.userData.item; if (id === 'wall' && h.object.userData.cut && insideK < .5 && h.face && h.face.normal.y < .5 && h.face.normal.dot(ray.ray.direction) > 0) continue; if (h.object.material.transparent && !/slide|shower/.test(H.items[id]?.k)) continue; return { id, p: h.point.clone().sub(H.root.position), w: h.point }; }
  return null;
};
const hit = (x, y) => {
  const h = pick(x, y); if (!h) return; S.moved = true; wake();
  const act = H.items[h.id]?.act; if (act?.flip) return flip(act.flip); if (act?.lamps) return ui.lamps(); if (act) { const a = act(h.p); if (a) { man.go(a.at[0], a.at[1], a) || ui.flash('blocked'); return; } }
  if (h.id === 'wall' || h.p.y > .06) return; man.go(h.p.x, h.p.z) || ui.flash('blocked');
};
let press = null, pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) press = { x: e.clientX, y: e.clientY, go: 0, b: e.button, sh: e.shiftKey }; else { press && (press.go = 99); pinch = 0; } ui.tip(null); });
canvas.addEventListener('pointermove', e => {
  const o = ptr.get(e.pointerId); if (!o) { hover = [e.clientX, e.clientY]; wake(1); return; }
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); if (press) press.go += Math.abs(dx) + Math.abs(dy);
  if (press && press.go < 6) return; wake();
  if (S.view === 'inside') { look.drag = true; yaw += dx * .0042; pitch = clamp(pitch + dy * .0034, -1.1, .9); return; }
  release(); const pan = (a, b) => { const k = 2 * Math.tan(cam.fov * Math.PI / 360) * view.r / Hh; right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1); up.y = 0; up.normalize(); view.x = clamp(view.x - right.x * a * k + up.x * b * k, -8, 8); view.z = clamp(view.z - right.z * a * k + up.z * b * k, -15.5, 15.5); };
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], L = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.r = clamp(view.r * pinch / L, 4, 95); pinch = L; pan(dx / 2, dy / 2); }
  else if (press && (press.b === 2 || press.b === 1 || press.sh)) pan(dx, dy); else { view.az -= dx * .006; view.el = clamp(view.el + dy * .005, .16, 1.5695); if (S.view === 'plan' && view.el < 1.45) ui.view('model', true); }
});
const lift = e => { const was = ptr.delete(e.pointerId); pinch = 0; if (was && press && !ptr.size) { if (press.go < 6 && press.b === 0 && e.type === 'pointerup') hit(e.clientX, e.clientY); press = null; look.drag = false; } };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', () => { hover = null; ui.tip(null); }); canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); if (S.view === 'inside') return; release(); view.r = clamp(view.r * Math.exp(e.deltaY * .0011), 4, 95); wake(); }, { passive: false });
const release = () => { S.auto = false; fly = null; };
let hover = null;
const NAV = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (document.activeElement?.tagName === 'SELECT') return; const inp = /INPUT|DIALOG/.test(document.activeElement?.tagName) && e.code.startsWith('Arrow'); if (NAV[e.code] && !inp && !$('#about').open) { keysDown.add(e.code); e.preventDefault(); wake(); } if (e.code === 'Space' && !/BUTTON|INPUT/.test(document.activeElement?.tagName)) { e.preventDefault(); ui.toggle(); } });
addEventListener('keyup', e => keysDown.delete(e.code)); addEventListener('blur', () => keysDown.clear());
const keyDir = () => { if (!keysDown.size) return null; let a = 0, b = 0; keysDown.forEach(k => { a += NAV[k][0]; b += NAV[k][1]; }); if (!a && !b) return null; const y = S.view === 'inside' ? yaw : view.az, fx = -Math.sin(y), fz = -Math.cos(y), x = fx * b - fz * a, z = fz * b + fx * a, L = Math.hypot(x, z); return [x / L, z / L]; };

/* ---------- interface ---------- */
const ui = window.UI = (() => {
  const u = {}, t = k => TEXT[S.lang][k] ?? TEXT.en[k] ?? k; u.t = t;
  const tip = $('#tip'), say = $('#say'), bar = $('#scale'), seek = $('#seek'), head = $('#head'), staff = $('#staffRange'), hour = $('#hour'), marks = $('#labels'), pin = $('#pin'); let target = null, sayT = 0;
  H.stages.forEach(([id, a, b], i) => { const s = document.createElement('button'); s.className = 'seg'; s.type = 'button'; s.style.flexGrow = b - a; s.dataset.id = id; s.innerHTML = '<i></i><span></span>'; s.onclick = () => { S.play = 0; S.auto = S.view === 'model' ? S.auto : false; u.run(b); }; bar.append(s); });
  let aim = null; u.aim = () => aim; u.run = to => { if (calm) { S.t = to; apply(); u.buttons(); return; } aim = to; S.play = to > S.t ? 1 : -1; u.buttons(); wake(); }; u.arrived = () => { aim = null; };
  u.toggle = () => { aim = null; if (S.play) S.play = 0; else { if (S.t >= H.total - .01) { S.t = 0; if (S.view !== 'model') u.view('model', true); S.auto = true; S.hourSet = false; S.lampsSet = false; pose = null; } S.play = 1; } u.buttons(); wake(); };
  $('#play').onclick = u.toggle; $('#back').onclick = () => { aim = null; S.play = S.play < 0 ? 0 : -1; u.buttons(); wake(); };
  let late = null; seek.oninput = () => { aim = null; S.play = 0; S.t = +seek.value; if (!warm.ready) { if (late === null) warm.then.push(() => { if (!S.play && S.view === 'model') { S.t = late; apply(); u.buttons(); wake(9); } late = null; }); late = S.t; } apply(); u.buttons(); };
  u.buttons = () => { const p = $('#play'), playing = S.play > 0; p.dataset.s = playing ? 'pause' : S.t >= H.total - .01 ? 'again' : 'play'; p.setAttribute('aria-label', t(p.dataset.s)); p.title = t(p.dataset.s); $('#back').classList.toggle('on', S.play < 0); $('#back').setAttribute('aria-pressed', S.play < 0); };
  let lastStage = ''; u.timeline = () => { const k = S.t / H.total; head.style.insetInlineStart = k * 100 + '%'; if (document.activeElement !== seek || S.play) seek.value = S.t; const st = H.stages.find(s => S.t <= s[2] + 1e-4) || H.stages[6]; if (st[0] !== lastStage) { lastStage = st[0]; $$('.seg').forEach(s => s.classList.toggle('now', s.dataset.id === st[0])); seek.setAttribute('aria-valuetext', t(st[0])); $('#stageName').textContent = t(st[0]); } $('#stageName').textContent = t(st[0]); u.status(); u.sun(); u.lampState(); };
  u.sun = () => { if (document.activeElement !== hour || !S.hourSet) hour.value = S.hour; const k = (S.hour - 6) / 18, a = Math.PI * (1 - k), x = 60 + Math.cos(a) * 50, y = 56 - Math.sin(a) * 46; $('#disc').setAttribute('cx', S.lang === 'ar' ? 120 - x : x); $('#disc').setAttribute('cy', y); const m = Math.round(S.hour * 4) / 4 % 24; $('#clock').textContent = String(Math.floor(m)).padStart(2, '0') + ':' + String(m % 1 * 60).padStart(2, '0'); hour.setAttribute('aria-valuetext', $('#clock').textContent); };
  const dim = h => h > 18.2 || h < 6.6; hour.oninput = () => { const was = S.hour; S.hour = +hour.value; S.hourSet = true; if (!S.lampsSet || dim(was) !== dim(S.hour)) { S.lampsSet = true; S.lamps = dim(S.hour); } light(); u.sun(); u.lampState(); wake(); };
  u.lampState = () => { $('#lamps').setAttribute('aria-pressed', S.lamps); }; u.lamps = () => { S.lamps = !S.lamps; S.lampsSet = true; u.lampState(); wake(); }; $('#lamps').onclick = u.lamps;
  u.staff = () => { staff.value = S.height; $('#staffRead').textContent = S.height.toFixed(2) + ' ' + t('m'); $('#staffHead').style.bottom = (S.height / H.H * 100) + '%'; staff.setAttribute('aria-valuetext', S.height.toFixed(2) + ' ' + t('m')); };
  staff.oninput = () => { hFly = null; S.height = +staff.value; u.staff(); wake(); }; $('#low').onchange = e => { S.low = e.target.checked; wake(); };
  u.view = (v, soft) => {
    if (!warm.ready && v === 'inside') { warm.then.push(() => u.view(v)); return; }
    if (v === S.view && !soft) { if (v !== 'inside') { pose = poses(); flyTo(pose[v]); S.auto = false; } return; }
    if (v === 'inside' && S.t < H.total - .5) { S.play = 0; aim = null; S.t = H.total; apply(); u.buttons(); }
    const was = S.view; S.view = v; S.auto = false; $$('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); document.body.dataset.view = v; pose = poses();
    if (v === 'inside') { if (man.act) man.leave(); man.stop(); if (!S.moved || man.x < 4.75 && man.z > 8.6 && man.z < 10.2) stand('living'); else { yaw = man.a + Math.PI; pitch = -.1; } S.moved = true; }
    else if (!soft) flyTo(pose[v]); if (v === 'plan' && S.height > 1.2) heightTo(1.15); else if (v === 'model' && was === 'plan' && S.height < 1.2) heightTo(H.H); u.status(); wake();
  };
  let hFly = null; const heightTo = to => { hFly = [S.height, to, 0]; }; u.tick = dt => { if (hFly) { hFly[2] = Math.min(1, hFly[2] + dt / .9); S.height = lerp(hFly[0], hFly[1], smooth(hFly[2])); if (hFly[2] >= 1) hFly = null; u.staff(); wake(); } if (sayT && (sayT -= dt) <= 0) { sayT = 0; u.status(); } };
  $$('#views button').forEach(b => b.onclick = () => u.view(b.dataset.v)); $('#sizes').onclick = () => { S.sizes = !u.sizesOn(); u.sizesState(); wake(); }; u.sizesOn = () => S.sizes ?? (S.view === 'plan' || S.t < 15.4); u.sizesState = () => $('#sizes').setAttribute('aria-pressed', u.sizesOn());
  /* room labels: the biggest rooms win when there is no space for all */
  const rooms = [['terrace', 6.4, -1.4], ['living', 9.9, 8.8], ['majlis', 2.35, 3.9], ['master', 2.5, 21.9], ['dining', 6.5, 3.82], ['bed1', 10.1, 22.2], ['kitchen', 10.2, 12.3], ['bed3', 10.25, 16.6], ['salon', 10.5, 4.15], ['bed2', 6.4, 22.4], ['dressing', 2.5, 15.6], ['dining2', 7.36, 7.98], ['maid', 4.7, 12.65], ['store', 5.6, 15.3], ['reception', 3.35, 7.4], ['masterBath', 1.5, 18.2], ['bath1', 10.9, 19.1], ['bath2', 5.7, 19.1], ['guestWc', 1.4, 7.8], ['wc2', 4.65, 11.15], ['wash', 6.2, 11.2]].map(r => { const d = document.createElement('button'); d.type = 'button'; d.className = 'room'; d.tabIndex = -1; d.onclick = () => u.room(r[0]); marks.append(d); return [d, ...r, 0]; });
  const SPOT = { terrace: [11.3, 1.3, .9, 15], living: [8.75, 7.85, -1.5, 15], majlis: [2.35, 5.25, 0, 12], master: [3.35, 19.55, 2.65, 11], dining: [8, 5.75, .72, 11], bed1: [9, 20.55, -2.45, 11], kitchen: [8.95, 13.05, -1.25, 10], bed3: [9.3, 17.1, -.4, 10], salon: [9.3, 6.1, -.75, 10], bed2: [7.75, 20.75, 2.35, 10], dressing: [3.6, 16.4, .95, 9], dining2: [5.6, 9.5, -.8, 10], maid: [6.35, 12.35, 1.95, 8, -.25], store: [6.15, 15.6, 1.15, 7, -.16], reception: [4.2, 8.15, .7, 8, -.16], masterBath: [2.5, 18.7, .86, 7, -.32], bath1: [10.05, 18.6, -2.2, 7, -.32], bath2: [6.6, 18.6, 2.2, 7, -.32], guestWc: [1.75, 8.15, .5, 6, -.36], wc2: [5.2, 11.55, .57, 6, -.5], wash: [6.25, 11.6, 0, 6, -.2] };
  const stand = k => { const p = SPOT[k], q = nearest(p[0], p[1]); if (man.act) man.leave(); man.stop(); if (q) { man.x = q[0]; man.z = q[1]; } yaw = p[2]; man.a = yaw + Math.PI; pitch = p[4] ?? -.1; S.moved = true; };
  const pickRoom = $('#rooms'); u.room = k => { if (!SPOT[k]) return; if (S.t < H.total - .5) { S.play = 0; aim = null; S.t = H.total; apply(); u.buttons(); } if (S.view === 'inside') { const go = () => { stand(k); aimSun(); shadowsDirty = true; document.body.classList.remove('blink'); wake(); }; document.body.classList.add('blink'); setTimeout(go, calm ? 0 : 190); return; } const r = rooms.find(q => q[1] === k); S.auto = false; flyTo({ az: view.az, el: S.view === 'plan' ? view.el : .98, r: SPOT[k][3] * (wide() ? 1.25 : 1.8), x: r[2] + K.OX, y: .3, z: r[3] + K.OZ }, 1.3); };
  pickRoom.onchange = () => { const k = pickRoom.value; pickRoom.value = ''; pickRoom.blur(); u.room(k); };
  const dims = [['13.1', 6.55, -5.1], ['28.3', -.95, 9.95]].map(r => { const d = document.createElement('div'); d.className = 'dim'; marks.append(d); return [d, ...r]; });
  const proj = (x, y, z) => { pv.set(x + K.OX, y, z + K.OZ).project(cam); return [(pv.x + 1) * W / 2, (1 - pv.y) * Hh / 2, pv.z < 1]; };
  u.labels = () => {
    const a = u.sizesOn() && S.view !== 'inside' && S.t > 3.2, done = []; u.sizesState();
    for (const r of rooms) { const d = r[0]; let ok = a; if (a) { const q = proj(r[2], .02, r[3]); if (!r[4]) r[4] = d.offsetWidth; const w = r[4] / 2 + 3; ok = q[0] > w && q[0] < W - w && !done.some(p => Math.abs(p[0] - q[0]) < p[2] + w && Math.abs(p[1] - q[1]) < 30); if (ok) { done.push([q[0], q[1], w]); d.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-50%)`; } } d.style.opacity = ok ? 1 : 0; d.style.pointerEvents = ok && S.t > 27.4 ? 'auto' : 'none'; }
    const b = a && S.t > 3.6; dims.forEach(([d, , x, z]) => { d.style.opacity = b ? 1 : 0; if (b) { const q = proj(x, -.11, z); d.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-50%)`; } }); dimL.visible = b;
    if (target) { const q = proj(target[0], .02, target[1]); pin.style.opacity = S.view === 'inside' ? 0 : 1; pin.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; } else pin.style.opacity = 0;
  };
  u.mark = p => { target = p; };
  /* tag beside the pointer, like the item tags on the drawings */
  u.tip = h => { if (!h) { tip.hidden = true; canvas.style.cursor = S.view === 'inside' ? 'grab' : ''; return; } const it = H.items[h.id], n = it && TEXT.en['i_' + it.k] && t('i_' + it.k); if (!n) { tip.hidden = true; canvas.style.cursor = h.p.y < .06 ? 'pointer' : ''; return; } const f = it.act, q = f && (f.flip ? (/tv/.test(it.k) ? 'tv' : 'door') : f.lamps ? 'lamp' : f(h.p)?.key); tip.hidden = false; tip.children[0].textContent = n; tip.children[1].textContent = it.size ? it.size.join(' × ') + ' ' + t('cm') : ''; tip.children[2].textContent = q ? t('a_' + q) : ''; const w = tip.offsetWidth, x = clamp(hover[0] + 18, 8, W - w - 8); tip.style.transform = `translate(${x}px,${Math.max(8, hover[1] - tip.offsetHeight - 14)}px)`; canvas.style.cursor = q ? 'pointer' : ''; };
  const touch = matchMedia('(pointer: coarse)').matches;
  u.status = () => { if (sayT) return; let k; if (S.t < 27.4) { const st = H.stages.find(s => S.t <= s[2] + 1e-4) || H.stages[6]; k = t(!warm.ready && S.t > 4.5 ? 'warm' : 'd_' + st[0]); } else if (man.act) k = t('s_' + man.act.key); else k = t(S.view === 'inside' ? (touch ? 'h_inT' : 'h_in') : S.view === 'plan' ? (touch ? 'h_planT' : 'h_plan') : touch ? 'h_modelT' : 'h_model'); if (say.textContent !== k) say.textContent = k; };
  u.said = () => u.status(); u.flash = k => { say.textContent = t(k); sayT = 2.4; wake(); };
  u.lang = l => {
    S.lang = l; document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; $$('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); }); $$('[data-a]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.a)); }); $$('.seg').forEach(s => { s.querySelector('span').textContent = t(s.dataset.id); });
    rooms.forEach(r => { const m = D.area[r[1]]; r[0].innerHTML = `<b>${t('r_' + r[1])}</b>` + (m ? `<span>${m < 10 ? m.toFixed(1) : Math.round(m)} ${t('m2')}</span>` : ''); r[4] = 0; }); pickRoom.innerHTML = `<option value="">${t('goto')}</option>` + rooms.map(r => `<option value="${r[1]}">${t('r_' + r[1])}</option>`).join(''); dims.forEach(([d, v]) => { d.textContent = v + ' ' + t('m'); }); $('#lang').textContent = l === 'ar' ? 'English' : 'العربية'; $('#lang').lang = l === 'ar' ? 'en' : 'ar'; document.title = t('brand') + t('sep') + ' ' + t('home'); lastStage = ''; sayT = 0; u.timeline(); u.buttons(); u.staff(); wake();
  }; $('#lang').onclick = () => { u.lang(S.lang === 'ar' ? 'en' : 'ar'); pose = null; if (S.view !== 'inside') { pose = poses(); flyTo(pose[S.view]); } }; $('#info').onclick = () => $('#about').showModal(); $('#closeAbout').onclick = () => $('#about').close(); $('#about').onclick = e => { if (e.target === $('#about')) $('#about').close(); };
  u.margins = () => { const s = W < 760, low = Hh < 480, a = s ? 18 : 44, b = s ? 58 : 130, r = S.lang === 'ar'; return { l: r ? b : a, r: r ? a : b, t: low ? 70 : s ? 168 : 92, b: low ? 122 : s ? 236 : 160 }; };
  return u;
})();
/* two dimension lines on the table, measured from the drawing */
const dimL = (() => { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: 0xffffff }); m.color = ink.uPen.value; const b = (x0, x1, z0, z1) => { const q = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), m); q.position.set((x0 + x1) / 2, -.117, (z0 + z1) / 2); g.add(q); }, w = .011; b(0, 13.1, -5.1 - w, -5.1 + w); for (const x of [0, 13.1]) b(x - w, x + w, -5.3, -4.9); b(-.95 - w, -.95 + w, -4.2, 24.1); for (const z of [-4.2, 24.1]) b(-1.15, -.75, z - w, z + w); g.visible = false; H.root.add(g); return g; })();

/* ---------- loop ---------- */
let last = 0, slow = 0, fast = 0, frames = 0, tipAt = 0;
const frame = now => {
  requestAnimationFrame(frame); let dt = Math.min(.09, (now - last) / 1000 || .016); const real = now - last; last = now; step(dt, now, real);
};
const step = (dt, now = 0, real = 16) => {
  if (S.play) { const a = ui.aim(), sp = a !== null ? 3.2 : 1.3; S.t = clamp(S.t + S.play * dt * sp, 0, H.total); if (a !== null && (S.play > 0 ? S.t >= a : S.t <= a)) { S.t = a; S.play = 0; ui.arrived(); ui.buttons(); } if (S.t <= 0 || S.t >= H.total) { S.play = 0; ui.arrived(); ui.buttons(); } apply(); }
  const k = keyDir(); if (awake <= 0 && !k && !S.play) return; awake--;
  ui.tick(dt); man.step(dt, k); effects(dt); lampsNow(dt); camera(dt); walls(dt);
  if (hover && !ptr.size && now - tipAt > 60) { tipAt = now; const q = hover; ui.tip(pick(q[0], q[1])); }
  ui.labels(); ui.status(); if (shadowsDirty) { renderer.shadowMap.needsUpdate = true; shadowsDirty = false; } if (!APP.still) draw();
  if (real < 200 && frames++ > 30) { if (real > 34) slow++; else slow = Math.max(0, slow - .5); if (slow > 24) { slow = 0; if (quality > 1.25) quality = 1.25; else if (quality > 1) quality = 1; else if (sun.shadow.mapSize.x > 2048) { sun.shadow.mapSize.set(2048, 1536); sun.shadow.map?.dispose(); sun.shadow.map = null; shadowsDirty = true; } else if (useAO) useAO = false; else if (quality > .72) quality = .72; resize(); } }
};
addEventListener('resize', () => { resize(); pose = null; if (!S.auto && S.view !== 'inside') { pose = poses(); Object.assign(view, pose[S.view]); } });
window.APP = { stand: k => ui.room(k), nearest, S, on, val, view, cut, man, cam, scene, renderer, sun, sky, apply, light, step, draw, pick, route, free, grid, NX, NZ, X0, Z0, cell, reach, quality: () => quality, go: (v) => { for (let i = 0; i < 90; i++) step(.033); }, setYaw: (a, b) => { yaw = a; pitch = b; wake(); }, wake };
resize(); light(); ui.lang(/^ar/.test(navigator.language) ? 'ar' : 'en'); ui.staff(); $('#low').checked = true; document.body.dataset.view = 'model';
apply(); camera(0); draw(); warm.start(); K.bakeLight(D.rects, H.lamps, H.sky, () => { APP.lit = true; wake(); });
const begin = () => { if (calm) S.t = H.total; else S.play = 1; apply(); ui.buttons(); document.body.classList.add('ready'); requestAnimationFrame(frame); };
if (calm && !warm.ready) warm.then.push(begin); else begin();
});
