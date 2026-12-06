// Lightning + armour (script v4, owner-approved 2026-12-05). ONE battlefield at night in a thunderstorm; the knight stands at
// the origin with his sword up. Frame 0 is the payoff mid-strike (opening experiment, SHOTLIST v3), then a rewind, the
// strike properly, the soldiers around him drop, the explanation (cut-away: current over the shell, body untouched), and
// the button: a cannonball. Every event hangs off a word in voice/words.json (ev()); every frame is a pure function of t.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import type {EffectComposer} from 'postprocessing';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, type Costume, type Expr, type FrontOpts, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import type {LensBlur} from '../../../../templates/bridge/lensblur';
import {Card, faceCards} from './kit/cards';
import {dress} from './kit/costume';
import {grassField, lightRig, loadCaptionFont, makePost, place, type Rig} from './kit/world';
import {armor, HANDC, KNIGHT, soldier, SOLDIER_C, sword} from './cast';
import {belt} from './kit/costume';
import {burst, makeDust, type Dust, type Puff} from './dust';
import words from '../../voice/words.json';

export const FPS = 30;
loadCaptionFont(staticFile('lib/fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const ss = (a: number, b: number, t: number) => smooth((t - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------- timing ----------------
const lw = (line: string) => W.filter(w => w.line === line);
const ev = (line: string, i: number, end = false) => { const ws = lw(line); const w = ws[Math.max(0, Math.min(ws.length - 1, i < 0 ? ws.length + i : i))]; return end ? w.end : w.start; };
export const END = W[W.length - 1].end + 1.8;   // = audio/music.py DUR
export const LA_FRAMES = Math.ceil(END * FPS);
const RW = .45;                                            // rewind length
const T = {
  claim: ev('L01', -1),                                    // "invincible"
  rw: ev('L02', 0) - .05,                                  // the rewind starts on "This"
  charge: ev('L02', 5), s1: ev('L02', -1),                 // raises the sword on "charge"; struck on "lightning"
  drop: ev('L03', 7),                                      // the soldiers topple on "dropped"
  knight: ev('L04', 1), thirty: ev('L04', 6), still: ev('L04', 11),
  metal: ev('L05', 0), danger: ev('L05', -1),
  l6: ev('L06', 0) - .1, s2: ev('L06', 9), you: ev('L06', -1),
  l7: ev('L07', 0), ground: ev('L07', -1),
  l8: ev('L08', 0), fuse: ev('L08', 5), boom: ev('L08', -1, true) + .35,
  l9: ev('L09', 0), part: ev('L09', -1),
};
const FLIGHT = .85;                                        // cannonball hit -> lands
const KNIGHT0 = V(0, 0, 0), LAND = V(3.6, 0, -2.6);
const CANNON = V(-2.7, 0, -5.2);
const MOON = new THREE.Vector3(-.45, .75, -.5).normalize();

/** a strike at s0: bolt (leader .12 s before, full .25 s with re-strokes), flash, glow on the armour, smoke */
const strike = (t: number, s0: number, slow = 1) => { const k = (t - s0) / slow;
  const bolt = k < -.12 ? 0 : k < 0 ? .35 * (1 + k / .12) : k < .32 ? (rnd(Math.floor(k * 30), 3) > .25 ? 1 : .35) : Math.max(0, 1 - (k - .32) / .12);
  const flash = k < 0 ? 0 : Math.exp(-k * 7) * (k < .2 && rnd(Math.floor(k * 30), 5) < .3 ? .6 : 1);
  const glow = k < 0 ? 0 : Math.exp(-k * 1.1);
  return {k, bolt, flash, glow, after: k > 0}; };
/** story state: what the knight/soldiers are doing at t. The cold open runs at story time `tau` (0 = mid-strike);
 *  the rewind plays the cold open backwards to tau = -.6 (sword down, soldiers up), then the main timeline */
const coldTau = (t: number) => t < T.rw ? t : t < T.rw + RW ? lerp(T.rw, -.6, smooth((t - T.rw) / RW)) : null;

// ---------------- camera ----------------
type Key = {t: number; p: number[]; l: number[]; fov: number; thru?: boolean};
const K = (t: number, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, p, l, fov, ...o});
const KEYS: Key[] = [
  // L01: frame 0 mid-strike, low and close on his face, the bolt on the raised sword above; swoop back to reveal the fallen soldiers
  K(0, [.4, 1.3, 2.35], [.08, 1.75, 0], 50),
  K(1.15, [.75, 1.4, 2.9], [.0, 1.6, 0], 48, {thru: true}),
  K(T.claim, [2.2, 2.6, 6.2], [0, .9, -.3], 46),
  // L02: rewind; a low dolly along the line of soldiers to the knight; under his raised sword for the strike
  K(T.rw + RW + .1, [-3.6, 1.1, 3.4], [-1.2, 1.15, 0], 44),
  K(T.charge + .2, [-1.4, 1.05, 2.8], [0, 1.45, 0], 42, {thru: true}),
  K(T.s1 - .05, [.7, .95, 2.6], [.1, 1.75, 0], 50),
  // L03: ride the ground ripple out across the soldiers at knee height
  K(T.drop - .2, [1.8, .75, 3.6], [-1.0, .55, -.6], 46, {thru: true}),
  K(ev('L03', -1, true) + .1, [3.9, 1.0, 2.0], [-.2, .45, -1.2], 46),
  // L04: back to him, medium close, creeping in
  K(T.thirty, [.35, 1.5, 2.3], [0, 1.35, 0], 36),
  K(ev('L04', -1, true), [.25, 1.52, 1.7], [0, 1.42, 0], 34),
  // L05: macro on the plates, then up to his face looking at the sky
  K(ev('L05', 3), [.25, 1.15, 1.35], [0, 1.1, 0], 36),
  K(T.danger, [.12, 1.45, 1.25], [0, 1.55, 0], 36),
  // L06: the cut-away replay, full figure + sword
  K(T.s2 - .3, [-1.0, 1.5, 3.0], [0, 1.75, 0], 48),
  K(ev('L06', -1, true), [-.7, 1.35, 2.5], [0, 1.25, 0], 46),
  // L07: track down with the current to his boots, the ground glow
  K(T.ground, [-.45, .85, 2.9], [0, .55, 0], 50),
  // L08: crane up to a heroic low angle (the cannon in the background, frame left)
  K(T.fuse, [-.3, .5, 2.6], [-.65, 1.35, -1.4], 52),
  K(T.boom, [-.25, .52, 2.45], [-.62, 1.4, -1.4], 52),
  // L09: to where he landed: legs out of the mud
  K(T.l9 - .05, [4.75, 1.15, -.05], [LAND.x + .15, .4, LAND.z], 42),
  K(END, [4.55, 1.05, -.45], [LAND.x + .1, .45, LAND.z], 40),
];
type Run = {a: number; b: number};
const RUNS: Run[] = (() => { const r: Run[] = []; let a = 0; for (let i = 1; i < KEYS.length; i++) if (!KEYS[i].thru) { r.push({a, b: i}); a = i; } return r; })();
const WHIPS: number[] = [T.l9 - .3];
const whipBlur = (t: number) => WHIPS.reduce((m, c) => Math.max(m, Math.max(0, 1 - Math.abs(t - c) / .16)), 0);
const KICKS: [number, number, number][] = [[0, .3, .02], [T.s1, .35, .022], [T.boom, .4, .03], [T.boom + FLIGHT, .3, .012]];
const shakeAt = (t: number) => KICKS.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0);

// ---------------- textures ----------------
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** trampled mud and wet grass: dark loam, boot prints, grass tufts, wet sheen patches. One canvas = 6 m */
const mudTex = (bump = false) => canvasTex(1024, 1024, g => {
  g.fillStyle = bump ? '#808080' : '#3b3124'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) { const x = 1024 * rnd(i, 1), y = 1024 * rnd(i, 2), r = 8 + 60 * rnd(i, 3), gr = g.createRadialGradient(x, y, 0, x, y, r);
    const c = bump ? (rnd(i, 4) > .5 ? '170,170,170' : '70,70,70') : rnd(i, 4) > .55 ? '74,86,44' : rnd(i, 4) > .3 ? '58,46,32' : '30,24,18';
    gr.addColorStop(0, `rgba(${c},.55)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 160; i++) { const x = 1024 * rnd(i, 6), y = 1024 * rnd(i, 7), a = rnd(i, 8) * 6.28; g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = bump ? 'rgba(30,30,30,.6)' : 'rgba(20,15,10,.45)'; g.beginPath(); g.ellipse(0, 0, 14, 7, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(22, 0, 8, 6, 0, 0, 6.3); g.fill(); g.restore(); }   // boot prints
  if (!bump) for (let i = 0; i < 2400; i++) { const x = 1024 * rnd(i, 9), y = 1024 * rnd(i, 10); g.strokeStyle = `rgba(${90 + 60 * rnd(i, 11) | 0},${110 + 50 * rnd(i, 12) | 0},50,.5)`; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4 * (rnd(i, 13) - .5), y - 6 - 8 * rnd(i, 14)); g.stroke(); }
}, !bump);
const roughTex = () => canvasTex(512, 512, g => { g.fillStyle = '#e0e0e0'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { const x = 512 * rnd(i, 21), y = 512 * rnd(i, 22), r = 10 + 50 * rnd(i, 23), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(20,20,20,.95)'); gr.addColorStop(.7, 'rgba(40,40,40,.6)'); gr.addColorStop(1, 'rgba(224,224,224,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }, false);
const canvasCloth = (col: string, stripe: string) => canvasTex(512, 512, g => { g.fillStyle = col; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${.07 * rnd(i, 3)})`; g.fillRect(512 * rnd(i, 1), 512 * rnd(i, 2), 3, 1); }
  g.fillStyle = stripe; for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 40, 512); });
const barkTex = () => canvasTex(256, 512, g => { g.fillStyle = '#5a4430'; g.fillRect(0, 0, 256, 512); for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(${30 + 40 * rnd(i, 1) | 0},${22 + 25 * rnd(i, 2) | 0},14,.6)`; g.lineWidth = 1 + 3 * rnd(i, 3);
  const x = 256 * rnd(i, 4); g.beginPath(); g.moveTo(x, 512 * rnd(i, 5)); g.lineTo(x + 6 * (rnd(i, 6) - .5), 512 * rnd(i, 5) + 40 + 90 * rnd(i, 7)); g.stroke(); } });

// ---------------- storm sky ----------------
const STORM_VS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const STORM_FS = `uniform float flash, time; uniform vec3 fdir; varying vec3 vP;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++){ s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }
  void main(){ vec3 d = normalize(vP); float el = max(d.y, 0.);
    vec2 uv = d.xz / (d.y + .18) * .7 + vec2(time * .02, time * .006);
    float b = fbm(uv), det = fbm(uv * 3.1 + 4.);
    float den = clamp(b * 1.3 + det * .35 - .25, 0., 1.);
    vec3 base = mix(vec3(.05, .06, .10), vec3(.015, .018, .035), smoothstep(0., .6, el));
    vec3 cl = mix(vec3(.10, .11, .16), vec3(.20, .21, .28), det) * (.6 + .6 * den);
    vec3 col = mix(base, cl, smoothstep(.15, .7, den) * smoothstep(-.05, .12, d.y));
    col *= .55;
    // lightning lights the clouds from inside, strongest toward the bolt
    float fd = pow(max(dot(d, normalize(fdir)), 0.), 3.);
    col += flash * (vec3(.55, .55, .8) * den * (.35 + 1.4 * fd) + vec3(.25, .25, .4) * fd);
    col = mix(col, vec3(.07, .08, .12), smoothstep(.08, -.02, d.y));
    gl_FragColor = vec4(col, 1.); }`;

// ---------------- the bolt ----------------
/** jagged branching path from the cloud base down to `to` (seeded); returns tube meshes (bright core + violet halo) */
const makeBolt = (seed: number, to: THREE.Vector3, height = 26, spread = 4) => {
  const g = new THREE.Group(); const core = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, toneMapped: false, depthWrite: false, fog: false});
  const halo = new THREE.MeshBasicMaterial({color: '#b9a4ff', transparent: true, opacity: .35, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
  const branch = (a: THREE.Vector3, b: THREE.Vector3, n: number, r: number, s: number, depth: number) => {
    const pts: THREE.Vector3[] = [a.clone()]; const L = a.distanceTo(b);
    for (let i = 1; i < n; i++) { const k = i / n; pts.push(a.clone().lerp(b, k).add(V((rnd(i, s) - .5) * L * .06 * Math.min(1, (1 - k) * 14), (rnd(i, s + 1) - .5) * L * .015, (rnd(i, s + 2) - .5) * L * .06 * Math.min(1, (1 - k) * 14)))); }
    pts.push(b.clone());
    for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i], p1 = pts[i + 1], len = p0.distanceTo(p1), mid = p0.clone().add(p1).multiplyScalar(.5), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), p1.clone().sub(p0).normalize());
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len + r, 5, 1, true), core); c.position.copy(mid); c.quaternion.copy(q); g.add(c);
      const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 2.6, r * 2.6, len + r, 6, 1, true), halo); h.position.copy(mid); h.quaternion.copy(q); g.add(h);
      if (depth < 2 && rnd(i, s + 7) > .62 && i > 0) { const dir = V((rnd(i, s + 8) - .5) * 2, -.6 - rnd(i, s + 9), (rnd(i, s + 10) - .5) * 2).normalize(); branch(p0, p0.clone().addScaledVector(dir, len * (2 + 3 * rnd(i, s + 11))), 6, r * .5, s + 31 * i, depth + 1); } } };
  branch(to.clone().add(V((rnd(seed, 1) - .5) * spread, height, (rnd(seed, 2) - .5) * spread)), to, 34, .03, seed, 0);
  g.layers.set(NOINK); g.traverse(o => o.layers.set(NOINK)); g.renderOrder = 6; g.frustumCulled = false;
  return {g, core, halo}; };

// ---------------- cast ----------------
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; cur?: Expr; from?: Expr; at: number};
const blinkAt = (t: number) => (t % 3.4) < .12;
const act = (a: Actor, t: number, expr: Expr, opts: Partial<FrontOpts> = {}, extra?: Costume) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .1 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, costume: extra ? dress(a.c, extra) : a.c, ...opts, look})); };
/** sword arm: raised (k=1) straight up, or held low at the side (k=0) */
const swordArm = (k: number, other: FrontOpts['armPose'] | null = null): FrontOpts['armPose'] => (side, S, g) => side === 1
  ? [S, [S[0] + lerp(30, 22, k) * g.u, S[1] + lerp(.32, -.32, k) * g.HH], [S[0] + lerp(40, 24, k) * g.u, S[1] + lerp(.62, -.78, k) * g.HH]]
  : other ? other(side, S, g) : null;
const hipsOn: FrontOpts['armPose'] = (side, S, g) => [S, [S[0] + side * 34 * g.u, S[1] + .3 * g.HH], [g.tcx + side * 30 * g.u, g.torsoBot - 6 * g.u]];
const patDown = (t: number): FrontOpts['armPose'] => (side, S, g) => { const k = Math.sin(t * 9 + side * 1.7); return [S, [S[0] + side * 26 * g.u, S[1] + .25 * g.HH], [g.tcx + side * (10 + 12 * k) * g.u, (g.chin + g.torsoBot) / 2 + (.05 + .15 * k) * (g.torsoBot - g.chin)]]; };
const pointSelf: FrontOpts['armPose'] = (side, S, g) => side === -1 ? [S, [S[0] - 20 * g.u, S[1] + .32 * g.HH], [g.tcx - 4 * g.u, g.chin + .3 * (g.torsoBot - g.chin)]] : null;
const flail = (t: number): FrontOpts['armPose'] => (side, S, g) => { const k = Math.sin(t * 22 + side); return [S, [S[0] + side * 40 * g.u, S[1] - (.1 + .2 * k) * g.HH], [S[0] + side * 70 * g.u, S[1] - (.4 + .3 * k) * g.HH]]; };
const spearUp: FrontOpts['armPose'] = (side, S, g) => side === 1 ? [S, [S[0] + 26 * g.u, S[1] + .3 * g.HH], [S[0] + 30 * g.u, S[1] + .55 * g.HH]] : null;

// soldiers: two loose ranks behind and beside the knight (all shorter than the raised sword)
const SOLD: [number, number][] = [[-1.5, -.8], [-2.6, -.2], [-1.0, -1.9], [1.4, -1.1], [2.4, -.4], [2.0, -2.2], [-3.4, -1.5], [.3, -2.4], [3.3, -1.6]];

// ---------------- world ----------------
type World = {scene: THREE.Scene; rig: Rig; sky: THREE.Mesh; skyU: Record<string, THREE.IUniform>; knight: Actor; sold: Actor[];
  bolts: {s: number; b: ReturnType<typeof makeBolt>; slow: number}[]; far: {t: number; b: ReturnType<typeof makeBolt>}[];
  tipLamp: THREE.PointLight; muzzle: THREE.Mesh; boomLamp: THREE.PointLight; blade: THREE.Mesh; bladeGlow: THREE.Mesh; swZap: number; ripple: THREE.Mesh; rain: THREE.InstancedMesh; ball: THREE.Mesh; helmet: THREE.Group; fuse: THREE.PointLight; torches: THREE.PointLight[];
  dust: Dust; smoke: Dust; puffs: Puff[]; mud: Puff[]};

const RAIN = 2600;
const buildWorld = (renderer: THREE.WebGLRenderer, env: THREE.DataTexture, LIB: Record<string, THREE.Object3D>): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env, {night: true});
  scene.fog = new THREE.Fog('#121725', 14, 75);
  const skyU: Record<string, THREE.IUniform> = {flash: {value: 0}, time: {value: 0}, fdir: {value: V(0, 1, 0)}};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({uniforms: skyU, vertexShader: STORM_VS, fragmentShader: STORM_FS, side: THREE.BackSide, depthWrite: false, fog: false}));
  sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK); scene.add(sky);
  const add = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); scene.add(o); return o; };

  // ---- ground: mud + wet sheen (puddles via a roughness map), grass, rocks ----
  const mm = mudTex(), mb = mudTex(true), rough = roughTex(); for (const t of [mm, mb]) t.repeat.set(36, 36); rough.repeat.set(22, 22);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshStandardMaterial({map: mm, bumpMap: mb, bumpScale: 2, roughnessMap: rough, roughness: 1, metalness: .05}));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const puddleM = new THREE.MeshStandardMaterial({color: '#1a1d26', roughness: .04, metalness: .3});
  for (const [x, z, r] of [[.9, 1.2, .55], [-1.9, 1.6, .7], [2.8, .9, .45], [-.6, -1.2, .4], [3.9, -1.0, .6], [-3.0, .4, .5]]) { const p = new THREE.Mesh(new THREE.CircleGeometry(r, 28), puddleM); p.rotation.x = -Math.PI / 2; p.scale.set(1, .6 + .4 * rnd(x, 1), 1); p.position.set(x, .006, z); p.receiveShadow = true; scene.add(p); }
  const grass = grassField(9000, -14, 14, -12, 6, (x, z) => Math.hypot(x, z) < 1.2 || (Math.abs(x - LAND.x) < 1 && Math.abs(z - LAND.z) < 1)); (grass.material as THREE.MeshStandardMaterial).color.set('#7d8a6a'); scene.add(grass);
  const lib = (id: string, x: number, z: number, ry = 0, s = 1) => { if (LIB[id]) scene.add(place(LIB, id, x, 0, z, ry, s)); };
  lib('rock2', -4.2, 1.2, .5, 1.2); lib('rock1', 7.2, 2.8, 1.4, 1.0); lib('rock3', -9.5, 2.5, 2, 1.6); lib('rock1', 6.4, -4.5, .3, 1.3);
  for (let i = 0; i < 14; i++) lib(['pine1', 'pine2', 'pine3'][i % 3], -30 + 60 * rnd(i, 41), -24 - 14 * rnd(i, 42), rnd(i, 43) * 6, 1.4 + .8 * rnd(i, 44));
  lib('dead1', 6.5, -7, .8, .9); lib('dead2', -8.5, -6, 2.2, 1.0);

  // ---- the camp behind: tents, a palisade, a banner pole (lower than the sword), spears and shields on the ground ----
  const tentM = [new THREE.MeshStandardMaterial({map: canvasCloth('#d9ceb2', '#b4382f'), roughness: .95}), new THREE.MeshStandardMaterial({map: canvasCloth('#cfc6aa', '#2f5a8a'), roughness: .95})];
  for (const [x, z, s, m] of [[-6, -10, 1.3, 0], [-2.5, -12, 1.6, 1], [2.5, -11, 1.4, 0], [6.5, -10.5, 1.2, 1], [10, -13, 1.5, 0], [-10, -12.5, 1.4, 1]]) {
    const tent = new THREE.Group(); const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 1.4, 16, 1, true), tentM[m]); wall.position.y = .7; tent.add(wall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.6, 16), tentM[m]); roof.position.y = 2.2; tent.add(roof);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .8), new THREE.MeshStandardMaterial({color: '#5a4430'})); pole.position.y = 3.3; tent.add(pole);
    tent.scale.setScalar(s); add(tent, x, 0, z); }
  const logM = new THREE.MeshStandardMaterial({map: barkTex(), roughness: .9});
  for (let x = -22; x <= 22; x += .38) { const h = 2.8 + .5 * rnd(x, 51); const log = new THREE.Mesh(new THREE.CylinderGeometry(.17, .19, h, 8), logM); log.position.set(x, h / 2, -15.5 + .2 * rnd(x, 52)); scene.add(log);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.17, .4, 8), logM); tip.position.set(x, h + .2, log.position.z); scene.add(tip); }
  const banner = new THREE.Group(); const bp = new THREE.Mesh(new THREE.CylinderGeometry(.035, .04, 2.5, 8), logM); bp.position.y = 1.25; banner.add(bp);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(.75, 1.0, 8, 4), new THREE.MeshStandardMaterial({map: canvasCloth('#a82a2a', '#e0b23c'), side: THREE.DoubleSide, roughness: .9}));
  flag.position.set(.4, 1.95, 0); banner.add(flag); add(banner, -1.95, 0, -2.6);
  const ironM = new THREE.MeshStandardMaterial({color: '#3a3d42', roughness: .35, metalness: .8});
  const woodM = new THREE.MeshStandardMaterial({color: '#6b4a2e', roughness: .8});
  for (let i = 0; i < 7; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 2.2, 6), woodM); sp.rotation.z = Math.PI / 2; sp.rotation.y = rnd(i, 61) * 3; sp.position.set(-4 + 8 * rnd(i, 62), .03, -.5 + 3 * rnd(i, 63)); if (Math.hypot(sp.position.x, sp.position.z) > 1) scene.add(sp); }
  const shieldM = [new THREE.MeshStandardMaterial({color: '#8a2a2a', roughness: .7}), new THREE.MeshStandardMaterial({color: '#2f4f7a', roughness: .7})];
  for (let i = 0; i < 5; i++) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .04, 20), shieldM[i % 2]); sh.position.set(-3.5 + 7 * rnd(i, 71), .03, .4 + 2.2 * rnd(i, 72)); sh.rotation.z = .1 * rnd(i, 73); if (Math.hypot(sh.position.x, sh.position.z) > 1.1) scene.add(sh);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), ironM); boss.position.copy(sh.position).add(V(0, .03, 0)); scene.add(boss); }
  // torches by the tents (warm light against the blue storm)
  const torches: THREE.PointLight[] = [];
  for (const [x, z] of [[-4.2, -8.2], [4.4, -8.6]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, 1.8, 6), woodM); p.position.set(x, .9, z); scene.add(p);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), new THREE.MeshBasicMaterial({color: '#ffb347', toneMapped: false})); fl.scale.y = 1.6; fl.position.set(x, 1.95, z); fl.layers.set(NOINK); scene.add(fl);
    const L = new THREE.PointLight('#ff9a3c', 6, 9, 1.4); L.position.set(x, 2.1, z); scene.add(L); torches.push(L); }

  // ---- the cannon on a field carriage, aimed at the knight ----
  const cannon = new THREE.Group();
  const pts = [[0, .2], [.06, .22], [.14, .19], [1.5, .14], [1.56, .17], [1.64, .17], [1.67, .13]].map(([y, r]) => new THREE.Vector2(r, y));
  const tube = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), ironM); tube.rotation.z = -Math.PI / 2 + .05; tube.position.set(-.6, .72, 0); cannon.add(tube);
  const car = new THREE.Mesh(new THREE.BoxGeometry(1.4, .22, .42), woodM); car.position.set(-.3, .5, 0); car.rotation.z = -.25; cannon.add(car);
  for (const dz of [-.32, .32]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.42, .05, 8, 20), woodM); w.position.set(0, .45, dz); cannon.add(w);
    for (let s = 0; s < 6; s++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.04, .8, .04), woodM); sp.position.set(0, .45, dz); sp.rotation.z = s * Math.PI / 6; cannon.add(sp); } }
  cannon.position.copy(CANNON); cannon.rotation.y = -Math.atan2(-CANNON.z, -CANNON.x); cannon.scale.setScalar(1.35); scene.add(cannon);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(.45, 14, 10), new THREE.MeshBasicMaterial({color: '#ffd27a', transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending}));
  muzzle.position.copy(CANNON).add(V(-CANNON.x, 0, -CANNON.z).normalize().multiplyScalar(1.3)).add(V(0, .95, 0)); muzzle.layers.set(NOINK); scene.add(muzzle);
  const boomLamp = new THREE.PointLight('#ffb060', 0, 14, 1.2); boomLamp.position.copy(muzzle.position); scene.add(boomLamp);
  const fuse = new THREE.PointLight('#ffb050', 0, 3, 1.5); fuse.position.copy(CANNON).add(V(0, 1.0, 0)); scene.add(fuse);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), ironM); ball.visible = false; scene.add(ball);
  // the helmet that rolls off when he lands
  const helmet = new THREE.Group(); const dome = new THREE.Mesh(new THREE.SphereGeometry(.17, 18, 12, 0, Math.PI * 2, 0, Math.PI * .6), new THREE.MeshStandardMaterial({color: '#c3cad3', roughness: .3, metalness: .85}));
  helmet.add(dome); const plume = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshStandardMaterial({color: '#5a2a26', roughness: .9})); plume.scale.set(1, .6, 2); plume.position.set(0, .16, -.06); helmet.add(plume);
  helmet.visible = false; scene.add(helmet);

  // ---- lightning: the strikes on the sword tip (cold open, main, slow replay) and distant bolts ----
  const bolts = [{s: 0, b: makeBolt(3, V(0, 0, 0)), slow: 1}, {s: T.s1, b: makeBolt(11, V(0, 0, 0)), slow: 1}, {s: T.s2, b: makeBolt(17, V(0, 0, 0)), slow: 3.5}];
  for (const b of bolts) scene.add(b.b.g);
  const far = [1.6, 4.8, 9.6, 13.2, 19.8, 24.5, 29.1].map((t, i) => { const b = makeBolt(40 + i, V(-30 + 60 * rnd(i, 81), 0, -40 - 25 * rnd(i, 82)), 45, 10); scene.add(b.g); return {t, b}; });
  const tipLamp = new THREE.PointLight('#cfd6ff', 0, 18, 1.2); scene.add(tipLamp);
  const ripple = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 64), new THREE.MeshBasicMaterial({color: '#a9c4ff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending}));
  ripple.rotation.x = -Math.PI / 2; ripple.position.y = .02; ripple.layers.set(NOINK); scene.add(ripple);

  // ---- the sword: a flat inked plane in the knight's card plane, pivot at the grip ----
  const SL = 1.2, bc = document.createElement('canvas'); bc.width = 96; bc.height = 1024; { const g = bc.getContext('2d')!, X = 48;
    const blade = [[X - 11, 900], [X - 11, 90], [X, 18], [X + 11, 90], [X + 11, 900]];
    g.lineJoin = 'round'; g.beginPath(); blade.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
    const gr = g.createLinearGradient(X - 11, 0, X + 11, 0); gr.addColorStop(0, '#f4f7fb'); gr.addColorStop(.5, '#cdd4dc'); gr.addColorStop(1, '#8e98a4'); g.fillStyle = gr; g.fill(); g.lineWidth = 6; g.strokeStyle = '#141414'; g.stroke();
    g.strokeStyle = 'rgba(80,90,105,.8)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X, 100); g.lineTo(X, 880); g.stroke();
    g.fillStyle = '#c9a24a'; g.strokeStyle = '#141414'; g.lineWidth = 5; g.beginPath(); g.roundRect(4, 896, 88, 20, 8); g.fill(); g.stroke();   // cross-guard
    g.fillStyle = '#3a2618'; g.beginPath(); g.roundRect(37, 916, 22, 80, 6); g.fill(); g.stroke(); g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(X, 1004, 13, 0, 6.3); g.fill(); g.stroke(); }
  const btex = new THREE.CanvasTexture(bc); btex.colorSpace = THREE.SRGBColorSpace; btex.anisotropy = 8;
  const bgeo = new THREE.PlaneGeometry(SL * 96 / 1024, SL); bgeo.translate(0, SL / 2 - SL * (1024 - 950) / 1024, 0);   // origin at the grip (canvas y 950)
  const blade = new THREE.Mesh(bgeo, new THREE.MeshBasicMaterial({map: btex, alphaTest: .5, toneMapped: false, side: THREE.DoubleSide}));
  blade.layers.set(NOINK); blade.renderOrder = 4; scene.add(blade);
  const gc = document.createElement('canvas'); gc.width = 64; gc.height = 4; { const g = gc.getContext('2d')!, gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 4); }
  const bladeGlow = new THREE.Mesh(new THREE.PlaneGeometry(.11, SL * .92).translate(0, SL * .5, 0), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(gc), color: '#b8c8ff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending}));
  bladeGlow.layers.set(NOINK); bladeGlow.renderOrder = 5; scene.add(bladeGlow);
  // ---- rain ----
  const rg = new THREE.PlaneGeometry(.008, .42); const rain = new THREE.InstancedMesh(rg, new THREE.MeshBasicMaterial({color: '#c9d6ee', transparent: true, opacity: .32, depthWrite: false, toneMapped: false}), RAIN);
  rain.layers.set(NOINK); rain.frustumCulled = false; scene.add(rain);

  // ---- cast ----
  const mk = (p: THREE.Vector3, o: Outfit, c: Costume, seed: number, h = 1.75): Actor => { const k = new Card(h, 1); k.light(); k.mesh.position.copy(p); scene.add(k.mesh); return {k, o, c, seed, at: -9}; };
  const knight = mk(KNIGHT0, KNIGHT, {}, 7, 1.8);
  const sold = SOLD.map(([x, z], i) => mk(V(x, 0, z), soldier(i), SOLDIER_C(i), 20 + i, 1.65 + .1 * rnd(i, 91)));
  act(knight, 0, 'stern', {}, armor({t: 0})); sold.forEach((s, i) => act(s, 0, 'stern', {}, belt('#3a2618', '#9aa0a6')));
  for (const a of [knight, ...sold]) { a.cur = undefined; a.from = undefined; }   // frame 0 starts on its own expression, no blend from the sizing pass
  const dust = makeDust(500, '#b9a58a', '#4a3e30'); scene.add(dust.mesh);
  const smoke = makeDust(500, '#6f737c', '#24262c'); scene.add(smoke.mesh);
  scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.layers.isEnabled(NOINK) && !(m.material instanceof THREE.ShaderMaterial) && !o.userData.card) { m.castShadow = m !== ground; m.receiveShadow = true; } });
  return {scene, rig, sky, skyU, knight, sold, bolts, far, tipLamp, muzzle, boomLamp, blade, bladeGlow, swZap: 0, ripple, rain, ball, helmet, fuse, torches, dust, smoke, puffs: [], mud: []};
};

// ---------------- per frame ----------------
/** current strike state per t (cold open by tau, then the main strike, then the slow replay) */
const strikes = (t: number) => { const tau = coldTau(t);
  const a = tau !== null ? strike(tau, 0) : strike(-9, 0);
  const b = t > T.rw + RW ? strike(t, T.s1) : strike(-9, 0);
  const c = t > T.l6 ? strike(t, T.s2, 3.5) : strike(-9, 0);
  return {a, b, c}; };
const flashAt = (t: number) => { const {a, b, c} = strikes(t); return Math.max(a.flash, b.flash, .5 * c.flash); };

const setWorld = (w: World, t: number, cam: THREE.Vector3) => {
  const {a, b, c} = strikes(t), tau = coldTau(t);
  const fl = Math.max(a.flash, b.flash, .6 * c.flash);
  const farF = w.far.reduce((m, f) => { const k = t - f.t; const v = k < 0 || k > .35 ? 0 : (rnd(Math.floor(k * 30), 9) > .3 ? 1 : .3) * (1 - k / .35); f.b.core.opacity = v; f.b.halo.opacity = .35 * v; f.b.g.visible = v > .01; return Math.max(m, v); }, 0);
  w.skyU.flash.value = Math.max(fl * .8, farF * .6); w.skyU.time.value = t; w.skyU.fdir.value.set(0, 1, 0);
  // moonlight (cold rim from behind-left) + lightning (white, from overhead) on top
  w.rig.sun.color.set(fl > .05 ? '#e9ecff' : '#9fb3e6'); w.rig.sun.intensity = 1.3 + 5 * fl + 2.0 * farF;
  w.rig.hemi.intensity = .55 + .8 * fl; w.rig.hemi.color.set('#8ea4d8'); w.rig.fill.intensity = .55;
  w.scene.environmentIntensity = .12 + .3 * fl;
  for (const [i, s] of [a, b, c].entries()) { const bo = w.bolts[i]; bo.b.core.opacity = s.bolt; bo.b.halo.opacity = .08 * s.bolt; bo.b.g.visible = s.bolt > .01; }
  w.tipLamp.intensity = 60 * Math.max(a.bolt, b.bolt, c.bolt) + 25 * fl;
  // the ground ripple: after each strike, and again when the L07 current reaches the ground
  const rip = Math.max(...[a, b].map(s => s.k > 0 && s.k < .7 ? 1 - s.k / .7 : 0)), rk = Math.max(...[a, b].map(s => s.k > 0 && s.k < .7 ? s.k / .7 : 0));
  const g7 = t > T.ground - .2 && t < T.ground + .8 ? (t - T.ground + .2) / 1 : -1;
  const rr = g7 >= 0 ? g7 : rk, ro = g7 >= 0 ? 1 - g7 : rip;
  w.ripple.scale.setScalar(.3 + 6 * rr); (w.ripple.material as THREE.MeshBasicMaterial).opacity = .8 * ro;
  // torches flicker
  w.torches.forEach((L, i) => { L.intensity = 5 + 1.5 * Math.sin(t * 17 + i * 3) + Math.sin(t * 29 + i); });
  // the cannon: fuse fizz, then the ball
  w.fuse.intensity = t > T.fuse && t < T.boom ? 3 + 2 * Math.sin(t * 40) : t > T.boom - .25 && t < T.boom ? 0 : 0;
  const shot = T.boom - .22; const bk = (t - shot) / .22;
  const mf = t > shot && t < shot + .25 ? 1 - (t - shot) / .25 : 0; (w.muzzle.material as THREE.MeshBasicMaterial).opacity = mf; w.muzzle.scale.setScalar(.6 + 1.2 * (1 - mf)); w.boomLamp.intensity = 40 * mf;
  w.ball.visible = bk > 0 && bk < 1; if (w.ball.visible) w.ball.position.copy(w.muzzle.position).lerp(V(0, 1.15, 0), bk);
  // rain: streaks falling through a box around the camera, slanted by the wind
  const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(cam.x, cam.z), .12)), sc = V(1, 1, 1);
  for (let i = 0; i < RAIN; i++) { const x = cam.x + (rnd(i, 1) - .5) * 14, z = cam.z + (rnd(i, 2) - .5) * 14 - 3, H = 9, y = cam.y + 4.5 - ((t * 11 + rnd(i, 3) * H) % H);
    m.compose(V(x + (4.5 - (cam.y + 4.5 - y)) * .12, y, z), q, sc); w.rain.setMatrixAt(i, m); }
  w.rain.instanceMatrix.needsUpdate = true; (w.rain.material as THREE.MeshBasicMaterial).opacity = .22 + .3 * fl;
  // smoke off the knight after each strike; steam at the ground ripple; mud on the landing; cannon smoke
  const P: Puff[] = [];
  const smokeFrom = (s0: number, s1: number, seed: number) => { for (let k = 0; k < 18; k++) { const te = s0 + .05 + k * .16; if (te > s1) break; burst(P, t, te, seed + k * 7, 2, V(.05 + .15 * Math.sin(k), 1.3 + .4 * rnd(k, seed), 0), {size: .5, spread: .25, rise: 1.4, life: 2.0}); } };
  if (tau !== null && tau > -.2) smokeFrom(-.4, Math.min(tau, 2.5), 100);
  if (t > T.s1) smokeFrom(T.s1, Math.min(T.l6, T.s1 + 4), 300);
  burst(P, t, T.s1 + .02, 500, 16, V(0, 0, 0), {size: .35, spread: 1.6, rise: .35, life: 1.2});
  burst(P, t, T.ground, 520, 14, V(0, 0, 0), {size: .32, spread: 1.4, rise: .3, life: 1.2});
  burst(P, t, T.boom, 540, 10, V(0, 1.2, 0), {size: .4, spread: .4, rise: .5, life: 1.5});            // the hit
  burst(P, t, shot, 560, 14, CANNON.clone().add(V(.9, .8, .9)), {size: .6, spread: .6, rise: .8, life: 2.0});   // muzzle smoke
  w.smoke.set(P.map(q => ({...q, alpha: q.alpha * .55})), cam, w.scene.fog as THREE.Fog, .3 + fl);
  const M: Puff[] = []; burst(M, t, T.boom + FLIGHT, 600, 16, LAND.clone(), {size: .16, spread: .7, rise: .35, life: .8});
  w.dust.set(M, cam, w.scene.fog as THREE.Fog, .6 + fl);
};

/** the knight's position: launched by the cannonball on a parabola, then planted feet-first, waist-deep in the mud at LAND */
const knightAt = (t: number) => { const k = (t - T.boom) / FLIGHT; if (k <= 0) return {p: KNIGHT0.clone(), roll: 0, flying: false, landed: false};
  if (k >= 1) { const h = t - T.boom - FLIGHT, sink = -.72 * ss(0, .12, h); return {p: LAND.clone().add(V(0, sink + .08 * Math.sin(h * 14) * Math.exp(-h * 5), 0)), roll: .25 * Math.sin(h * 10) * Math.exp(-h * 4), flying: false, landed: true}; }
  return {p: KNIGHT0.clone().lerp(LAND, k).add(V(0, 4.2 * k * (1 - k) * 4 + .95 * k, 0)), roll: Math.PI * 2 * k, flying: true, landed: false}; };

const setCast = (w: World, t: number) => {
  const {knight: kn, sold} = w; const {a, b, c} = strikes(t), tau = coldTau(t);
  // ---- the knight ----
  const ka = knightAt(t); kn.k.mesh.position.copy(ka.p); kn.k.mesh.userData.roll = ka.roll;
  let ex: Expr = 'stern', o: Partial<FrontOpts> = {}, raise = 0, zap = 0, front = 1, ghost = 0, heart = 0, scorch = 0, swZap = 0, swordOn = true, helm = true;
  if (tau !== null) {                                                // cold open (and its rewind)
    raise = tau > -.45 ? 1 : ss(-.6, -.45, tau); zap = a.glow; swZap = a.bolt; scorch = tau > .2 ? 1 : 0;
    ex = tau < 0 ? 'stern' : tau < T.claim - .25 ? 'shock' : 'grin'; o = {armPose: swordArm(raise, hipsOn)};
  } else if (t < T.knight) {                                         // L02-L03: ready, charge (sword up), struck, frozen stiff
    raise = ss(T.charge - .1, T.charge + .3, t); zap = b.glow; swZap = b.bolt; scorch = t > T.s1 + .1 ? 1 : 0;
    ex = t < T.charge ? 'stern' : t < T.s1 ? 'proud' : 'shock'; o = {armPose: swordArm(raise, hipsOn), talk: t > T.charge && t < T.s1 - .2 ? .6 + .4 * Math.abs(Math.sin(t * 13)) : 0};
  } else if (t < T.l6) {                                             // L04-L05: still standing; pats down; nervous look up
    scorch = 1; zap = b.glow * .6;
    ex = t < T.still ? 'dazed' : t < T.metal ? 'relief' : t < T.danger - .4 ? 'neutral' : 'nervous';
    o = {armPose: t > T.still && t < T.metal ? patDown(t) : swordArm(0, hipsOn), look: t > T.danger - .4 ? -.5 : 0};
  } else if (t < T.l8) {                                             // L06-L07: cut-away replay
    ghost = ss(T.l6, T.l6 + .4, t) * (1 - ss(ev('L07', -1, true) + .1, ev('L07', -1, true) + .5, t)); heart = ghost;
    raise = 1 - ss(T.ground - .2, T.ground + .4, t); zap = Math.max(c.glow, t > T.l7 ? 1 - ss(T.ground, T.ground + .6, t) : 0); swZap = c.bolt;
    front = t < T.l7 ? clamp01((t - T.s2) / 1.2) : clamp01(.4 + .6 * (t - T.l7) / Math.max(.2, T.ground - T.l7)); scorch = .6;
    ex = t < T.s2 ? 'stern' : t < T.you - .2 ? 'relief' : 'proud';
    o = {armPose: t > T.you - .3 && t < T.l7 ? swordArm(raise, pointSelf) : swordArm(raise, hipsOn)};
  } else {                                                           // L08: heroic pose; the cannonball; L09 stuck in the mud
    scorch = .4; ex = t < T.boom ? 'proud' : ka.landed && t > T.boom + FLIGHT + .35 ? 'dazed' : 'shock';
    o = ka.flying ? {armPose: flail(t), mode: 'fall'} : ka.landed ? {armPose: t < T.boom + FLIGHT + .5 ? flail(t * .6) : undefined} : {armPose: swordArm(0, hipsOn)};
    swordOn = t < T.boom; helm = !ka.landed;
  }
  HANDC.on = swordOn; w.swZap = swZap;
  const kc = dress(armor({zap, front, ghost, heart, scorch, t, helmet: helm}), ...(swordOn ? [sword(1, raise > .5 ? .08 : 2.6 - 2.52 * raise)] : []));
  act(kn, t, ex, o, kc);
  // the helmet rolls off after the landing
  const hk = t - (T.boom + FLIGHT); w.helmet.visible = hk > 0; if (hk > 0) { const r = 1 - Math.exp(-hk * 2.2); w.helmet.position.set(LAND.x + .25 + .75 * r, .1, LAND.z + .3 + 1.0 * r); w.helmet.rotation.set(0, 0, -r * 7 + .2 * Math.sin(hk * 9) * Math.exp(-hk * 2)); }
  // ---- soldiers ----
  sold.forEach((s, i) => {
    let roll = 0, xr = 0, sx: Expr = 'stern', so: Partial<FrontOpts> = {armPose: spearUp};
    const side = SOLD[i][0] < 0 ? -1 : 1;
    if (tau !== null) { const k = ss(.12 + .05 * i, .45 + .05 * i, tau); roll = side * 1.5 * k; xr = tau >= -.01 && tau < .3 ? 1 : 0; sx = tau < -.01 ? 'stern' : k > .5 ? 'dazed' : 'shock'; }
    else if (t > T.s1) { const k = ss(T.drop + .07 * i, T.drop + .07 * i + .35, t); roll = side * 1.5 * k; xr = t - T.s1 < .22 ? 1 : 0; sx = k > .5 ? 'dazed' : 'shock'; so = {armPose: k > .1 ? undefined : spearUp}; }
    s.k.mesh.userData.roll = roll; s.k.mesh.position.y = Math.abs(roll) > .1 ? .05 : 0;
    act(s, t, sx, {...so, look: side * -.5}, dress(SOLDIER_C(i, xr)));
  });
};

const keyWorld = (k: Key) => ({p: V(k.p[0], k.p[1], k.p[2]), l: V(k.l[0], k.l[1], k.l[2]), fov: k.fov});
const cr = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, s: number) => { const s2 = s * s, s3 = s2 * s, L = c.distanceTo(b);
  const m1 = c.clone().sub(a).multiplyScalar(L / Math.max(1e-6, L + b.distanceTo(a))), m2 = d.clone().sub(b).multiplyScalar(L / Math.max(1e-6, L + d.distanceTo(c)));
  return V(0, 0, 0).addScaledVector(b, 2 * s3 - 3 * s2 + 1).addScaledVector(m1, s3 - 2 * s2 + s).addScaledVector(c, -2 * s3 + 3 * s2).addScaledVector(m2, s3 - s2); };
const camAt = (t: number) => {
  const run = RUNS.find(r => t < KEYS[r.b].t) ?? RUNS[RUNS.length - 1];
  const ta = KEYS[run.a].t, tb = KEYS[run.b].t, tau = ta + smooth((t - ta) / (tb - ta)) * (tb - ta);
  let i = run.a; while (i < run.b - 1 && tau >= KEYS[i + 1].t) i++;
  const s = clamp01((tau - KEYS[i].t) / (KEYS[i + 1].t - KEYS[i].t));
  const g = (j: number) => keyWorld(KEYS[Math.max(run.a, Math.min(run.b, j))]);
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
  return {p: cr(a.p, b.p, c.p, d.p, s), l: cr(a.l, b.l, c.l, d.l, s), fov: lerp(b.fov, c.fov, s)}; };
const captionAt = (t: number) => { const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .2); if (idx < 0) return '';
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 2) * 2;
  return W.slice(g, g + 2).filter(w => w.line === W[idx].line).map(w => w.word.replace(/^"|[.,!?:"]+$/g, '').replace(/"/g, '').replace(/\.\.\.$/, '')).join(' ').toUpperCase(); };

const IDS: [string, string][] = [['rock1', 'stylized-nature-megakit/rock-medium-1'], ['rock2', 'stylized-nature-megakit/rock-medium-2'], ['rock3', 'stylized-nature-megakit/rock-medium-3'],
  ['pine1', 'stylized-nature-megakit/pine-1'], ['pine2', 'stylized-nature-megakit/pine-2'], ['pine3', 'stylized-nature-megakit/pine-3'],
  ['dead1', 'stylized-nature-megakit/deadtree-1'], ['dead2', 'stylized-nature-megakit/deadtree-2']];
let LIB: Record<string, THREE.Object3D> = {};
export type DebugCam = {t: number; p: number[]; l: number[]; fov: number};
export const ArmorShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
  const canvas = useRef<HTMLCanvasElement>(null), frame0 = useCurrentFrame(), frame = cam ? Math.round(cam.t * FPS) : frame0, {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture} | null>(null), [handle] = useState(() => delayRender('assets', {timeoutInMilliseconds: 240000}));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(([id, p]) => ld.loadAsync(staticFile(`lib/${p}.glb`)).then(g => [id, g.scene] as const).catch(() => [id, null] as const))),
      new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')), document.fonts.load('120px LilitaOneLocal').catch(() => null)])
      .then(([lib, env]) => { LIB = Object.fromEntries(lib.filter(([, g]) => g)) as Record<string, THREE.Object3D>; setSt({env}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; w?: World; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current, t = frame / FPS;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false);
      R.w = buildWorld(R.renderer, st.env, LIB); R.camera = new THREE.PerspectiveCamera(40, width / height, .03, 2000); R.camera.layers.enable(NOINK);
      const {composer, lens} = makePost(R.renderer, R.w.scene, R.camera, width, height); R.composer = composer; R.lens = lens; }
    const w = R.w!, camera = R.camera!;
    const c = cam ? keyWorld(K(t, cam.p, cam.l, cam.fov)) : camAt(t), shake = cam ? 0 : shakeAt(t);
    const dist = c.p.distanceTo(c.l); c.l.add(V(Math.sin(t * 71) * shake * dist, Math.sin(t * 53 + 1) * shake * dist, 0));
    camera.fov = c.fov; camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.l); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    w.sky.position.copy(c.p); setWorld(w, t, c.p);
    const sun = w.rig.sun, ext = THREE.MathUtils.clamp(dist * 1.3, 7, 30);
    sun.target.position.copy(c.l); sun.position.copy(c.l).add(MOON.clone().multiplyScalar(40));
    Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 120}); sun.shadow.camera.updateProjectionMatrix();
    setCast(w, t); w.scene.updateMatrixWorld(true); faceCards(w.scene, camera); w.scene.updateMatrixWorld(true);
    // the sword plane at the drawn hand, in the knight's card plane; the bolts end exactly on its tip
    { const m = w.knight.k.mesh, sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize(), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
      const hand = m.position.clone().addScaledVector(R, (HANDC.x - 300) / 600 * sc.x).addScaledVector(U, (975 - HANDC.y) / 1000 * sc.y).addScaledVector(F, .015);
      const q = m.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HANDC.ang));
      w.blade.visible = w.bladeGlow.visible = HANDC.on; w.blade.position.copy(hand); w.blade.quaternion.copy(q); w.bladeGlow.position.copy(hand).addScaledVector(F, .01); w.bladeGlow.quaternion.copy(q);
      (w.bladeGlow.material as THREE.MeshBasicMaterial).opacity = .9 * w.swZap;
      const tip = hand.clone().addScaledVector(V(0, 1, 0).applyQuaternion(q), 1.2 * (1 - 74 / 1024) - .02);
      for (const b of w.bolts) b.b.g.position.copy(tip); w.tipLamp.position.copy(tip); }
    R.lens!.focus = dist; R.lens!.cInf = 2.0 * (1 - ss(5, 16, dist));
    R.composer!.render();
  }, [frame, width, height, st, cam]);
  const t = frame / FPS, cap = captionAt(t), sc = width / 1080, wb = whipBlur(t), fl = flashAt(t);
  const rew = coldTau(t) !== null && t >= T.rw ? 1 - Math.abs((t - T.rw) / RW - .5) * 2 : 0;   // rewind: scan lines + a cool tint
  return <AbsoluteFill style={{background: '#000'}}>
    <svg width="0" height="0" style={{position: 'absolute'}}><filter id="whip"><feGaussianBlur stdDeviation={`${(60 * wb * sc).toFixed(1)} ${(8 * wb * sc).toFixed(1)}`} /></filter></svg>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block', filter: [wb > .02 ? 'url(#whip)' : '', rew > .01 ? `saturate(${(1 - .5 * rew).toFixed(2)}) contrast(${(1 + .2 * rew).toFixed(2)})` : ''].join(' ') || undefined}} />
    {fl > .01 && <AbsoluteFill style={{background: '#eef0ff', opacity: .12 * fl, mixBlendMode: 'screen'}} />}
    {rew > .01 && <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.08) 0 3px, rgba(0,0,0,0) 3px 9px)', opacity: rew}} />}
    {rew > .01 && <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'flex-start', padding: `${90 * sc}px ${70 * sc}px`}}>
      <div style={{fontFamily: 'LilitaOneLocal, Arial Black, sans-serif', fontSize: 90 * sc, color: '#fff', opacity: rew, WebkitTextStroke: `${10 * sc}px #111`, paintOrder: 'stroke fill'}}>◀◀</div></AbsoluteFill>}
    {cap && <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '29%'}}>
      <div style={{fontFamily: 'LilitaOneLocal, Arial Black, sans-serif', fontSize: 104 * sc, color: '#fff', WebkitTextStroke: `${14 * sc}px #111`, paintOrder: 'stroke fill',
        letterSpacing: 1 * sc, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 ${6 * sc}px 0 rgba(0,0,0,.35)`}}>{cap}</div></AbsoluteFill>}
  </AbsoluteFill>;
};
