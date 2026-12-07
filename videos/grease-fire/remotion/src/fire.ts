// Fire particles for grease-fire (owner 2026-12-07: "good detail and particles"). One instanced billboard system per
// blend mode over an atlas of CC0 Kenney effect sprites (assets/library/fx) plus a generated soft dot / streak.
// Every particle is a pure function of time (seeded), so any frame renders on its own.
import * as THREE from 'three';
import {NOINK} from '../../../../templates/bridge/ink';

export const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
type V3 = THREE.Vector3;
/** one sprite: position, size (m), rotation, colour (HDR, may exceed 1 for glow), alpha, atlas cell, stretch (y/x) */
export type Spr = {x: number; y: number; z: number; s: number; r: number; c: number[]; a: number; f: number; st?: number};
/** atlas cells */
export const CELL = {flame0: 0, flame1: 1, fire0: 2, fire1: 3, blob0: 4, blob1: 5, dot: 6, streak: 7};
const ATLAS_SRC = ['fx/flame00.png', 'fx/flame01.png', 'fx/fire00.png', 'fx/fire01.png', 'fx/smoke02.png', 'fx/smoke05.png'];

export const loadAtlas = async (url: (p: string) => string) => {
  const imgs = await Promise.all(ATLAS_SRC.map(p => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url(p); })));
  const S = 256, c = document.createElement('canvas'); c.width = S * 8; c.height = S; const g = c.getContext('2d')!;
  imgs.forEach((im, i) => { const k = Math.min(S / im.width, S / im.height); const w = im.width * k, h = im.height * k;
    if (i >= 4) { // smoke cells: make them white (they're grey), keep the alpha
      const t = document.createElement('canvas'); t.width = S; t.height = S; const tg = t.getContext('2d')!; tg.drawImage(im, (S - w) / 2, (S - h) / 2, w, h);
      tg.globalCompositeOperation = 'source-atop'; tg.fillStyle = '#fff'; tg.fillRect(0, 0, S, S); g.drawImage(t, i * S, 0); }
    else g.drawImage(im, i * S + (S - w) / 2, (S - h) / 2, w, h); });
  // soft dot
  { const gr = g.createRadialGradient(6 * S + S / 2, S / 2, 0, 6 * S + S / 2, S / 2, S / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(6 * S, 0, S, S); }
  // streak (a vertical soft line)
  { const x0 = 7 * S; for (let y = 0; y < S; y++) { const v = Math.sin(Math.PI * y / S); const gr = g.createLinearGradient(x0, 0, x0 + S, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${v.toFixed(3)})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x0 + S * .35, y, S * .3, 1); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; return t;
};

export type Sprites = {mesh: THREE.Mesh; set: (list: Spr[], cam: V3) => void};
export const makeSprites = (atlas: THREE.Texture, max: number, additive: boolean, order = 6): Sprites => {
  const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3), aS = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), aC = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  g.setAttribute('iP', aP); g.setAttribute('iS', aS); g.setAttribute('iC', aC); g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({uniforms: {map: {value: atlas}}, transparent: true, depthWrite: false, depthTest: true,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false,
    vertexShader: `attribute vec3 iP; attribute vec4 iS; attribute vec4 iC; varying vec2 vUv; varying vec4 vC;
      void main(){ float c = cos(iS.z), s = sin(iS.z); vec2 p = position.xy * vec2(1.0, iC.w);
        vec2 q = vec2(c * p.x - s * p.y, s * p.x + c * p.y) * iS.x;
        vec4 mv = modelViewMatrix * vec4(iP, 1.0); mv.xy += q; gl_Position = projectionMatrix * mv;
        float cell = floor(iS.w + .01); vUv = vec2((uv.x + cell) / 8.0, uv.y); vC = vec4(iC.rgb, fract(iS.w) * 2.0); }`,
    fragmentShader: additive
      ? `uniform sampler2D map; varying vec2 vUv; varying vec4 vC; void main(){ vec4 t = texture2D(map, vUv); float a = t.a * vC.a; if (a < .002) discard; gl_FragColor = vec4(t.rgb * vC.rgb * a, a); }`
      : `uniform sampler2D map; varying vec2 vUv; varying vec4 vC; void main(){ vec4 t = texture2D(map, vUv); float a = t.a * vC.a; if (a < .003) discard; gl_FragColor = vec4(t.rgb * vC.rgb, a); }`});
  if (additive) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; }
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.layers.set(NOINK); mesh.renderOrder = order;
  const tmp: {d: number; q: Spr}[] = [];
  return {mesh, set: (list, cam) => {
    tmp.length = 0; for (const q of list) if (q.a > .002 && q.s > .0005) tmp.push({d: (q.x - cam.x) ** 2 + (q.y - cam.y) ** 2 + (q.z - cam.z) ** 2, q});
    if (!additive) tmp.sort((a, b) => b.d - a.d);
    const n = Math.min(max, tmp.length);
    for (let i = 0; i < n; i++) { const q = tmp[i].q; aP.setXYZ(i, q.x, q.y, q.z); aS.setXYZW(i, q.s, 0, q.r, q.f + Math.min(.495, Math.max(0, q.a) / 2)); aC.setXYZW(i, q.c[0], q.c[1], q.c[2], q.st ?? 1); }
    aP.needsUpdate = aS.needsUpdate = aC.needsUpdate = true; g.instanceCount = n; }};
};

// ---------------- colour ramps ----------------
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ramp = (stops: [number, number[]][], u: number) => { u = Math.max(0, Math.min(1, u)); let i = 0; while (i < stops.length - 2 && u > stops[i + 1][0]) i++;
  const [a, ca] = stops[i], [b, cb] = stops[i + 1], k = Math.max(0, Math.min(1, (u - a) / (b - a))); return [lerp(ca[0], cb[0], k), lerp(ca[1], cb[1], k), lerp(ca[2], cb[2], k)]; };
/** flame: white-hot base -> yellow -> orange -> deep red */
const FLAME: [number, number[]][] = [[0, [1.5, 1.15, .6]], [.2, [1.45, .78, .2]], [.5, [1.15, .36, .06]], [.8, [.5, .09, .02]], [1, [.14, .02, 0]]];
/** fireball: blinding white-yellow -> orange -> red-brown */
const BODY: [number, number[]][] = [[0, [1.25, .72, .16]], [.18, [1.1, .42, .07]], [.42, [.8, .2, .04]], [.68, [.3, .09, .04]], [1, [.09, .075, .07]]];
const BALL: [number, number[]][] = [[0, [2.0, 1.6, .9]], [.15, [1.8, 1.0, .3]], [.42, [1.3, .45, .08]], [.7, [.6, .13, .03]], [1, [.12, .03, .01]]];

/**
 * A pan fire: tongues of flame rising from a disc (centre c, radius R) to height H, plus a hot glowing core and embers.
 * on: 0..1 (0 = out), squash: 0..1 (a lid pressing down: flames flatten and die).
 */
export const panFire = (add: Spr[], t: number, on: number, c: V3, R: number, H: number, seed = 0) => {
  if (on <= .01) return;
  const N = 170;
  for (let i = 0; i < N; i++) {
    const L = .42 + .3 * rnd(i, seed + 1), ph = t / L + rnd(i, seed + 2), cyc = Math.floor(ph), u = ph - cyc, j = i * 13 + cyc;
    const a = rnd(j, seed + 3) * 6.283, rr = R * Math.sqrt(rnd(j, seed + 4)) * .9, h = H * on * (.45 + .75 * rnd(j, seed + 5));
    const pull = 1 - .55 * u, sway = (.03 * Math.sin(t * 5.3 + i * 1.7) + .015 * Math.sin(t * 13 + i)) * u * (.5 + on);
    const y = c.y + h * Math.pow(u, 1.15);
    const sz = (R * .65 + h * .45) * (1 - .5 * u) * (.6 + .5 * rnd(j, seed + 6)) * (.4 + .6 * on);
    const al = Math.min(1, u / .08) * Math.pow(1 - u, 1.2) * .22;
    add.push({x: c.x + Math.cos(a) * rr * pull + sway, y: y + sz * .3, z: c.z + Math.sin(a) * rr * pull, s: sz, r: .25 * Math.sin(t * 3 + i), c: ramp(FLAME, u * (1.05 - .25 * on) + .05), a: al, f: i % 2, st: 1.7});
  }
  // hot core at the oil surface
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + t * .7, rr = R * .55 * rnd(i, seed + 9), fl = .75 + .25 * Math.sin(t * 17 + i * 2.3);
    add.push({x: c.x + Math.cos(a) * rr, y: c.y + .02 + .03 * on, z: c.z + Math.sin(a) * rr, s: R * (.9 + .4 * rnd(i, seed + 8)) * (.5 + .5 * on), r: t * .5 + i, c: [1.3 * fl, .7 * fl, .18 * fl], a: .18 * on, f: CELL.fire0 + (i % 2)}); }
  // embers: tiny sparks riding the plume
  for (let i = 0; i < 46; i++) { const L = 1.1 + .9 * rnd(i, seed + 20), ph = t / L + rnd(i, seed + 21), cyc = Math.floor(ph), u = ph - cyc, j = i * 7 + cyc;
    const hh = (H * 1.8 + .4) * on * (.5 + .5 * rnd(j, seed + 22)) * u, wob = .08 * Math.sin(t * 4 + i) * u + (rnd(j, seed + 23) - .5) * .25 * u;
    const fl = .6 + .4 * Math.sin(t * 31 + i * 5);
    add.push({x: c.x + (rnd(j, seed + 24) - .5) * R * 1.4 + wob, y: c.y + .05 + hh, z: c.z + (rnd(j, seed + 25) - .5) * R * 1.4 + .3 * wob, s: .008 + .008 * rnd(j, 26), r: 0,
      c: [2.2 * fl, 1.0 * fl, .25 * fl], a: on * (1 - u) * Math.min(1, u * 8), f: CELL.dot}); }
};

/** gas burner ring: small blue flame tongues around a circle (radius r) at c; on 0..1 */
export const gasRing = (add: Spr[], t: number, on: number, c: V3, r: number) => {
  if (on <= .01) return;
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, fl = .8 + .2 * Math.sin(t * 29 + i * 3.1), h = .022 * on * fl;
    add.push({x: c.x + Math.cos(a) * r, y: c.y + h * .45, z: c.z + Math.sin(a) * r, s: .012 + .004 * fl, r: 0, c: [.35 * fl, .6 * fl, 2.6 * fl], a: .6 * on, f: CELL.flame0 + (i % 2), st: 1.6});
    add.push({x: c.x + Math.cos(a) * r, y: c.y + .002, z: c.z + Math.sin(a) * r, s: .008, r: 0, c: [.8, 1.0, 3.0], a: .5 * on, f: CELL.dot}); }
};

/**
 * The grease fireball. e = seconds since the water hit the oil (slow-motion already applied by the caller).
 * c = pan centre (oil surface), ceil = ceiling height. Pushes glowing flame puffs (add), burning oil droplets (add) and
 * dark smoke + white steam (norm).
 */
export const fireball = (add: Spr[], norm: Spr[], e: number, c: V3, ceil: number, seed = 0) => {
  if (e < 0 || e > 5) return;
  // 0 .. .1 s: the water flashes to steam: a white burst of steam and a jet of oil spatter
  for (let i = 0; i < 40; i++) { const k = e - .01 * (i % 5); if (k < 0 || k > .9) continue; const a = rnd(i, seed + 40) * 6.283, up = .6 + .4 * rnd(i, seed + 41);
    const d = 1.6 * (1 - Math.exp(-k * 6)) * (.3 + .7 * rnd(i, seed + 42)), u = k / .9;
    norm.push({x: c.x + Math.cos(a) * d * .45, y: c.y + d * up * 1.2, z: c.z + Math.sin(a) * d * .45, s: .08 + .5 * (1 - Math.exp(-k * 5)), r: a, c: [1, 1, 1], a: .22 * (1 - u) ** 2, f: CELL.blob0 + (i % 2)}); }
  // the column of fire: puffs launched up and out, slowed by drag, rising; they hit the ceiling and roll outward (mushroom)
  const N = 520, top = ceil - .1;
  for (let i = 0; i < N; i++) {
    const delay = .02 + .16 * rnd(i, seed + 1) ** 2, k = e - delay; if (k <= 0) continue;
    const life = 1.0 + 1.1 * rnd(i, seed + 2), u = k / life; if (u >= 1) continue;
    const az = rnd(i, seed + 3) * 6.283, el = .9 + .6 * rnd(i, seed + 4) ** .7, v = 4.2 + 3.8 * rnd(i, seed + 5);
    const hx = Math.cos(az) * Math.cos(el), hz = Math.sin(az) * Math.cos(el), vy = Math.sin(el);
    const dist = v / 2.6 * (1 - Math.exp(-2.6 * k));
    let x = c.x + hx * dist * .55, z = c.z + hz * dist * .55, y = c.y + vy * dist + .35 * k * k;
    if (y > top) { const over = y - top; y = top - .08 * rnd(i, seed + 6) - .05 * u; const hl = Math.hypot(hx, hz) + 1e-3; x += hx / hl * over * 1.25; z += hz / hl * over * 1.25; }
    const grow = 1 - Math.exp(-3 * k), sz = (.09 + .62 * grow) * (.55 + .8 * rnd(i, seed + 7));
    const al = Math.min(1, k / .04) * Math.pow(1 - u, 1.6) * .16;
    // body of the fireball: alpha-blended billows (so it has structure: hot yellow core, orange, red-brown edges, soot)
    norm.push({x, y, z, s: sz * 1.1, r: rnd(i, seed + 8) * 6.28 + k * (rnd(i, seed + 9) - .5) * 2, c: ramp(BODY, u * (.85 + .3 * rnd(i, seed + 10))), a: Math.min(1, k / .03) * (1 - u) ** 1.1 * .85, f: CELL.blob0 + (i % 2)});
    // glow on top (additive), stronger early
    if (i % 2 === 0) add.push({x, y: y + .02, z, s: sz * .75, r: k * 2 + i, c: ramp(BALL, u * 1.1 + .05), a: al * .5 * (1 - u), f: i % 4 === 0 ? CELL.flame0 : CELL.fire1, st: i % 4 === 0 ? 1.4 : 1});
  }
  // burning oil droplets on ballistic arcs (bright streaks)
  for (let i = 0; i < 300; i++) { const delay = .03 + .1 * rnd(i, seed + 30), k = e - delay; if (k <= 0) continue; const life = .7 + .8 * rnd(i, seed + 31), u = k / life; if (u >= 1) continue;
    const az = rnd(i, seed + 32) * 6.283, el = .35 + 1.1 * rnd(i, seed + 33), v = 2 + 4.2 * rnd(i, seed + 34);
    const vx = Math.cos(az) * Math.cos(el) * v, vz = Math.sin(az) * Math.cos(el) * v, vy = Math.sin(el) * v;
    const x = c.x + vx * k, z = c.z + vz * k, y = Math.max(.02, c.y + vy * k - 4.9 * k * k), sp = Math.atan2(vy - 9.8 * k, Math.hypot(vx, vz));
    const fl = .7 + .3 * Math.sin(k * 40 + i);
    add.push({x, y: Math.min(y, top), z, s: .01 + .012 * rnd(i, seed + 35), r: Math.PI / 2 - sp, c: [2.4 * fl, 1.1 * fl, .25 * fl], a: (1 - u) ** .8, f: CELL.streak, st: 3.5}); }
  // smoke: dark billows that rise and gather under the ceiling, slowly spreading
  for (let i = 0; i < 70; i++) { const k = e - .35 - .025 * i; if (k <= 0) continue; const u = Math.min(1, k / 4.2), az = rnd(i, seed + 50) * 6.283;
    const rise = Math.min(top - .15 - c.y, (top - c.y) * (1 - Math.exp(-k * 1.6)) * (.7 + .3 * rnd(i, seed + 51)));
    const spread = (.15 + 1.6 * (1 - Math.exp(-k * .7))) * (.3 + .7 * rnd(i, seed + 52)) * (rise > top - c.y - .3 ? 1 : .4);
    norm.push({x: c.x + Math.cos(az) * spread, y: c.y + rise - .1 * rnd(i, seed + 53), z: c.z + Math.sin(az) * spread * .7, s: .25 + .6 * (1 - Math.exp(-k)), r: az + k * .2,
      c: [.13, .11, .1], a: .55 * Math.min(1, k * 2) * (1 - u * .5), f: CELL.blob0 + (i % 2)}); }
};

/** thin smoke wisps (e.g. escaping a lid rim): n wisps from points around a ring */
export const wisps = (norm: Spr[], t: number, on: number, c: V3, r: number, seed = 0) => {
  if (on <= .01) return;
  for (let i = 0; i < 18; i++) { const L = 1.6 + rnd(i, seed + 1), ph = t / L + rnd(i, seed + 2), u = ph - Math.floor(ph), a = rnd(i, seed + 3) * 6.283;
    const y = c.y + .55 * u, x = c.x + Math.cos(a) * r + .05 * Math.sin(t * 2 + i) * u, z = c.z + Math.sin(a) * r;
    norm.push({x, y, z, s: .04 + .12 * u, r: a + u, c: [.75, .73, .72], a: on * .28 * Math.min(1, u * 6) * (1 - u), f: CELL.blob0 + (i % 2)}); }
};
