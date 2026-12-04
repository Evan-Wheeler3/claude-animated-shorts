// Why Pirates Wore Eye Patches (script v1, owner-approved 2026-12-04). ONE ship: the sunny deck and the dark hold under
// it, joined by one hatch at the origin. The pirate jumps down twice: without the patch he is blind in the dark; with it he
// flips the patch to his dark-adapted eye and sees everything. Every event hangs off a word in voice/words.json (ev()).
// Every frame is a pure function of t. The camera passes between deck and hold only through the hatch opening.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import type {EffectComposer} from 'postprocessing';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, type Costume, type Expr, type FrontOpts, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import type {LensBlur} from '../../../../templates/bridge/lensblur';
import {untone} from '../../../../templates/bridge/shade';
import {Card, faceCards} from './kit/cards';
import {dress} from './kit/costume';
import {lightRig, loadCaptionFont, makePost, type Rig} from './kit/world';
import {cutlass, patch, PIRATE, PIRATE_C, RIVAL, RIVAL_C} from './cast';
import {SKY_FS, SKY_VS} from './sky';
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
export const EP_FRAMES = Math.ceil(END * FPS);
const T = {
  reveal: ev('L01', 8), pocket: ev('L02', 0), squint: ev('L02', 7),
  walk1: ev('L02', -1, true) - .3, jump1: ev('L03', 1), blind: ev('L03', 8),
  eyes: ev('L04', 2), fumble: ev('L05', 5), fight: ev('L05', 9),
  back: ev('L06', 0) - .1, puton: ev('L06', 5), covered: ev('L07', 5), already: ev('L07', 8),
  jump2: ev('L08', 0), flip0: ev('L08', 4), flip1: ev('L08', 10, true), see: ev('L08', 14),
  sun: ev('L09', 4), dark: ev('L09', 9),
  book: ev('L10', 0) - .1, stamp: ev('L10', -1),
  deck3: ev('L11', 0) - .1, hiding: ev('L12', 3), spare: ev('L12', -1),
};
const JUMP = .75;                                         // hatch edge -> hold floor
const HOLD = -2.4;                                        // hold floor
const P0 = V(-1.55, 0, .25);                              // the pirate's spot on deck
const BARREL = V(1.55, HOLD, -1.05), RIV0 = V(2.75, HOLD, -1.75);
const BOOK = V(2.4, 0, 1.25);
const SUN = new THREE.Vector3(-.5, .78, .38).normalize();
// where we are: deck (0) or hold (1) per time; and how well the pirate sees in the hold
const inHold = (t: number) => (t > T.jump1 + .35 && t < T.back) || (t > T.jump2 + .35 && t < T.book);
/** 0 = blind (just out of the sun), 1 = dark-adapted eye */
const adapted = (t: number) => t > T.jump2 ? ss(T.see - .35, T.see + .15, t) : 0;

// ---------------- camera ----------------
type Key = {t: number; p: number[]; l: number[]; fov: number; thru?: boolean};
const K = (t: number, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, p, l, fov, ...o});
const pv = (dx: number, dy: number, dz: number) => [P0.x + dx, P0.y + dy, P0.z + dz];
const KEYS: Key[] = [
  // L01: close on the pirate on deck; he lifts the patch: a good eye
  K(0, pv(.55, 1.5, 2.3), pv(0, 1.32, 0), 34),
  K(ev('L01', -1, true), pv(.3, 1.52, 1.45), pv(0, 1.45, 0), 32),
  // L02: back and up: blazing sun, the deck, the open hatch
  K(T.squint, pv(4.6, 2.6, 2.0), pv(.9, .7, -.3), 40),
  K(T.jump1 - .1, [1.4, 2.7, 1.6], [-.1, .1, .1], 40, {thru: true}),
  // L03: over the hatch and down through it with him
  K(T.jump1 + .35, [.12, 1.1, .3], [0, -1.6, -.05], 44, {thru: true}),
  K(T.jump1 + .8, [-.05, -.75, .3], [.6, -1.7, -.2], 46, {thru: true}),
  K(T.blind, [-1.9, -1.2, 1.7], [.4, -1.55, -.1], 40),
  // L04-L05: groping in the dark, toward the barrel and the rival
  K(T.fumble - .3, [-.9, -1.3, 1.6], [1.0, -1.65, -.6], 40, {thru: true}),
  K(ev('L05', -1, true), [-.5, -1.25, 2.05], [.25, -2.0, -.7], 50),
  // L06: whip back up to the deck (same spot, patch on)
  K(T.back + .32, pv(.5, 1.45, 2.0), pv(0, 1.3, 0), 36),
  // L07: in on the patch
  K(T.covered - .1, pv(.12, 1.52, .95), pv(0, 1.5, 0), 30),
  K(ev('L07', -1, true), pv(.08, 1.53, .82), pv(0, 1.5, 0), 30),
  // L08: down the hatch again, the flip close, then the hold opens up
  K(T.jump2 - .35, pv(1.6, 2.0, 2.4), pv(.6, .6, 0), 40, {thru: true}),
  K(T.jump2 + .1, [1.2, 2.6, 1.4], [-.2, .2, .1], 40, {thru: true}),
  K(T.jump2 + .45, [.12, 1.1, .3], [0, -1.6, -.05], 44, {thru: true}),
  K(T.jump2 + .9, [-.05, -.75, .35], [.4, -1.6, -.1], 44, {thru: true}),
  K(T.flip0, [.35, -1.0, 1.25], [.0, -.95, 0], 34),
  K(T.see - .1, [.3, -.98, 1.15], [.0, -.95, 0], 34),
  K(ev('L08', -1, true) + .2, [-1.5, -1.15, 2.0], [.9, -1.6, -.6], 46),
  // L09: the rival bolts; he grins
  K(ev('L09', -1, true), [-1.0, -1.15, 2.0], [1.4, -1.6, -.5], 44),
  // L10: whip up to the log book on deck; the stamp
  K(T.book + .32, [BOOK.x + .02, 2.1, BOOK.z + .7], [BOOK.x - .07, .9, BOOK.z], 40),
  K(ev('L10', -1, true), [BOOK.x - .03, 1.95, BOOK.z + .6], [BOOK.x - .08, .9, BOOK.z], 40),
  // L11-L12: back on the pirate; the patch comes up
  K(T.deck3 + .3, pv(.4, 1.5, 1.9), pv(0, 1.35, 0), 34),
  K(T.hiding, pv(.15, 1.52, 1.05), pv(0, 1.48, 0), 30),
  K(END, pv(.12, 1.52, .95), pv(0, 1.48, 0), 30),
];
type Run = {a: number; b: number};
const RUNS: Run[] = (() => { const r: Run[] = []; let a = 0; for (let i = 1; i < KEYS.length; i++) if (!KEYS[i].thru) { r.push({a, b: i}); a = i; } return r; })();
const WHIPS = [T.back + .16, T.book + .16, T.deck3 + .16];
const whipBlur = (t: number) => WHIPS.reduce((m, c) => Math.max(m, Math.max(0, 1 - Math.abs(t - c) / .16)), 0);
const FLASHES: [number, number][] = [];
const flashAt = (t: number) => FLASHES.reduce((m, [f, k]) => Math.max(m, t >= f && t < f + .25 ? k * (1 - (t - f) / .25) : 0), 0);
const SHAKES: [number, number, number][] = [[T.jump1 + JUMP, .4, .01], [T.fumble + .35, .5, .016], [T.jump2 + JUMP, .4, .01], [T.stamp, .35, .012]];
const shakeAt = (t: number) => SHAKES.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0);

// ---------------- textures ----------------
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** planks along U: boards `bw` px wide with staggered butt joints, grain, knots, pitch seams, nail heads. One canvas = 2 m x 2 m */
const planks = (base: [number, number, number], bw: number, seam: string, seed: number, bump = false) => canvasTex(1024, 1024, g => {
  const rows = Math.round(1024 / bw);
  for (let r = 0; r < rows; r++) { const y = r * bw; let x = -Math.floor(rnd(r, seed) * 700);
    while (x < 1024) { const len = 500 + 500 * rnd(r * 7 + x, seed + 1), v = .82 + .3 * rnd(r * 13 + x, seed + 2);
      const [R, G, B] = bump ? [128, 128, 128] : base.map(c => Math.round(c * v));
      g.fillStyle = `rgb(${R},${G},${B})`; g.fillRect(x, y, len, bw);
      for (let i = 0; i < 26; i++) { const yy = y + bw * rnd(i + r * 31 + x, seed + 3); g.strokeStyle = bump ? `rgba(90,90,90,${.25 * rnd(i, seed)})` : `rgba(${R * .7 | 0},${G * .68 | 0},${B * .62 | 0},${.35 * rnd(i + x, seed + 4)})`;
        g.lineWidth = .8 + 1.6 * rnd(i, seed + 5); g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + len * .3, yy + 3 * Math.sin(i), x + len * .6, yy - 3 * Math.cos(i), x + len, yy + 2 * Math.sin(i * 3)); g.stroke(); }
      if (rnd(r * 3 + x, seed + 6) > .6) { const kx = x + len * rnd(r + x, seed + 7), ky = y + bw * (.3 + .4 * rnd(r, seed + 8)); g.fillStyle = bump ? 'rgba(60,60,60,.6)' : `rgba(${R * .45 | 0},${G * .4 | 0},${B * .35 | 0},.75)`; g.beginPath(); g.ellipse(kx, ky, 9, 5, 0, 0, 6.3); g.fill(); }
      g.fillStyle = bump ? '#202020' : seam; g.fillRect(x, y, 3, bw);   // butt joint
      for (const ny of [y + bw * .25, y + bw * .75]) for (const nx of [x + 12, x + len - 12]) { g.fillStyle = bump ? '#c0c0c0' : 'rgba(40,34,30,.85)'; g.beginPath(); g.arc(nx, ny, 3.2, 0, 6.3); g.fill(); }
      x += len; }
    g.fillStyle = bump ? '#101010' : seam; g.fillRect(0, y, 1024, 4); }   // pitch seam
  if (!bump) for (let i = 0; i < 30; i++) { const x = 1024 * rnd(i, seed + 9), y = 1024 * rnd(i, seed + 10), r = 60 + 160 * rnd(i, seed + 11), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rnd(i, 12) > .5 ? '255,250,235' : '40,30,20'},.10)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
}, !bump);
const ropeTex = () => canvasTex(256, 64, g => { g.fillStyle = '#a8865a'; g.fillRect(0, 0, 256, 64); g.strokeStyle = 'rgba(70,50,30,.6)'; g.lineWidth = 5; for (let x = -64; x < 256; x += 16) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 40, 0); g.stroke(); } });
const canvasCloth = () => canvasTex(512, 512, g => { g.fillStyle = '#e9dfc8'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(120,100,70,${.06 * rnd(i, 3)})`; g.fillRect(512 * rnd(i, 1), 512 * rnd(i, 2), 3, 1); }
  g.strokeStyle = 'rgba(150,130,100,.5)'; g.lineWidth = 2; for (let x = 0; x < 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } });
/** water: soft wave normals that scroll */
const waveNormal = () => canvasTex(512, 512, g => { const im = g.createImageData(512, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { let nx = 0, ny = 0; for (let k = 0; k < 6; k++) { const a = rnd(k, 1) * 6.28, f = (k + 1) * 2, ph = rnd(k, 2) * 6.28, d = (Math.cos(a) * x + Math.sin(a) * y) / 512 * 6.28 * f;
      const s = Math.cos(d + ph) / (k + 1); nx += Math.cos(a) * s; ny += Math.sin(a) * s; }
    const i = (y * 512 + x) * 4; im.data[i] = 128 + 40 * nx; im.data[i + 1] = 128 + 40 * ny; im.data[i + 2] = 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); }, false);
/** the captain's log: two blank-ish pages (old ruled lines, a faded date), and the stamp when it lands */
const drawLog = (g: CanvasRenderingContext2D, stamp: number) => {
  g.fillStyle = '#e8d9b0'; g.fillRect(0, 0, 1024, 640); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(120,90,40,${.07 * rnd(i, 5)})`; g.fillRect(1024 * rnd(i, 6), 640 * rnd(i, 7), 3, 3); }
  const gr = g.createRadialGradient(512, 320, 200, 512, 320, 640); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(110,70,20,.35)'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 640);
  g.fillStyle = 'rgba(60,40,20,.35)'; g.fillRect(508, 0, 8, 640);
  g.strokeStyle = 'rgba(90,110,140,.25)'; g.lineWidth = 2; for (let y = 110; y < 600; y += 44) { g.beginPath(); g.moveTo(40, y); g.lineTo(480, y); g.moveTo(544, y); g.lineTo(984, y); g.stroke(); }
  g.fillStyle = 'rgba(50,35,20,.75)'; g.font = 'italic 40px Georgia, serif'; g.fillText('Ship’s Log', 60, 80); g.font = 'italic 30px Georgia, serif'; g.fillText('Eye patches — why?', 70, 150); g.fillText('...', 70, 196);
  if (stamp > 0) { g.save(); g.translate(512, 360); g.rotate(-.18); const s = 1 + 1.4 * (1 - stamp); g.scale(s, s); g.globalAlpha = Math.min(1, stamp * 1.5);
    g.strokeStyle = '#c0282a'; g.lineWidth = 10; g.strokeRect(-205, -62, 410, 124); g.fillStyle = '#c0282a'; g.font = 'bold 82px LilitaOneLocal, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PLAUSIBLE', 0, 6);
    for (let i = 0; i < 260; i++) { g.fillStyle = '#e8d9b0'; g.fillRect(-200 + 400 * rnd(i, 8), -60 + 120 * rnd(i, 9), 3 + 4 * rnd(i, 10), 2 + 3 * rnd(i, 11)); } g.restore(); } };

// ---------------- cast ----------------
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; cur?: Expr; from?: Expr; at: number};
const blinkAt = (t: number) => (t % 3.4) < .12;
const act = (a: Actor, t: number, expr: Expr, opts: Partial<FrontOpts> = {}, extra?: Costume) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .1 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, costume: extra ? dress(a.c, extra) : a.c, ...opts, look})); };
const handsTo = (hx: number, hy: number): FrontOpts['armPose'] => (side, S, g) => { const H: [number, number] = [g.tcx + hx * g.u + side * 14 * g.u, g.torsoBot + hy * g.u];
  return [S, [(S[0] + H[0]) / 2 + side * 14 * g.u, (S[1] + H[1]) / 2 + 8 * g.u], H]; };
const hipsOn: FrontOpts['armPose'] = (side, S, g) => [S, [S[0] + side * 34 * g.u, S[1] + .3 * g.HH], [g.tcx + side * 30 * g.u, g.torsoBot - 6 * g.u]];
const armsUp: FrontOpts['armPose'] = (side, S, g) => [S, [S[0] + side * 30 * g.u, S[1] - .35 * g.HH], [S[0] + side * 38 * g.u, S[1] - .85 * g.HH]];
const grope = (t: number): FrontOpts['armPose'] => (side, S, g) => { const k = Math.sin(t * 5 + side); return [S, [S[0] + side * 44 * g.u, S[1] + (.05 + .06 * k) * g.HH], [S[0] + side * 80 * g.u, S[1] + (-.02 + .1 * k) * g.HH]]; };
const toEye = (side: number): FrontOpts['armPose'] => (s, S, g) => s === side ? [S, [S[0] + s * 40 * g.u, S[1] + .02 * g.HH], [g.tcx + s * 22 * g.u, S[1] - .72 * g.HH]] : null;
const brandish: FrontOpts['armPose'] = (side, S, g) => side === 1 ? [S, [S[0] + 42 * g.u, S[1] - .1 * g.HH], [S[0] + 70 * g.u, S[1] - .32 * g.HH]] : [S, [S[0] - 34 * g.u, S[1] + .3 * g.HH], [g.tcx - 30 * g.u, g.torsoBot - 6 * g.u]];

// ---------------- world ----------------
type World = {scene: THREE.Scene; rig: Rig; sky: THREE.Mesh; env: number; pirate: Actor; rival: Actor; glints: THREE.Object3D; beam: THREE.Mesh; waveN: THREE.Texture;
  log: {tex: THREE.CanvasTexture; c: HTMLCanvasElement; last: string}; holdLamp: THREE.PointLight; seeLamp: THREE.PointLight; deckLights: THREE.Object3D[]};

const buildWorld = (renderer: THREE.WebGLRenderer, env: THREE.DataTexture): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env, {pal: 'day'});
  scene.children.filter(o => (o as THREE.Mesh).material instanceof THREE.ShaderMaterial).forEach(o => scene.remove(o));
  scene.fog = new THREE.Fog('#cfe2f0', 60, 420);
  const skyU: Record<string, THREE.IUniform> = {night: {value: 0}, rot: {value: 0}};
  for (const [k, c] of Object.entries({zen: '#2a6cc8', hor: '#cfe2f0', nH: '#1d2240', nZ: '#070a1a', cW: '#ffffff', cB: '#8592a6'})) skyU[k] = {value: untone(c)};
  skyU.sunDir = {value: SUN.clone()};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false}));
  sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK); scene.add(sky);
  const add = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); scene.add(o); return o; };
  const uvW = (g: THREE.BufferGeometry, s: number, plane: 'xz' | 'xy' | 'zy' = 'xz') => { const P = g.attributes.position, uv = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); const [a, b] = plane === 'xz' ? [x, z] : plane === 'xy' ? [x, y] : [z, y]; uv[2 * i] = a / s; uv[2 * i + 1] = b / s; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };

  // ---- materials ----
  const deckM = new THREE.MeshStandardMaterial({map: planks([196, 160, 116], 64, '#2a1f17', 1), bumpMap: planks([0, 0, 0], 64, '', 1, true), bumpScale: 1.5, roughness: .85});
  const holdM = new THREE.MeshStandardMaterial({map: planks([150, 112, 76], 72, '#21170f', 2), roughness: .9, side: THREE.DoubleSide});
  const hullM = new THREE.MeshStandardMaterial({map: planks([92, 62, 40], 56, '#170f0a', 3), roughness: .8, side: THREE.DoubleSide});
  const railM = new THREE.MeshStandardMaterial({map: planks([120, 82, 52], 80, '#1d140d', 4), roughness: .7});
  const beamM = new THREE.MeshStandardMaterial({map: planks([110, 76, 48], 120, '#1d140d', 5), roughness: .8});
  const ironM = new THREE.MeshStandardMaterial({color: '#2c2b2a', roughness: .45, metalness: .7});
  const ropeM = new THREE.MeshStandardMaterial({map: ropeTex(), roughness: .9});

  // ---- the deck: one outline (square stern at x -10, the bow comes to a point at x 13), the hatch cut out ----
  const OUT: [number, number][] = [];
  for (let i = 0; i <= 20; i++) { const x = -10 + 17 * i / 20; OUT.push([x, 2.6 - .25 * Math.pow(Math.max(0, -x - 6) / 4, 2)]); }
  for (let i = 1; i <= 14; i++) { const a = i / 14; OUT.push([7 + 6 * a, 2.6 * Math.cos(a * Math.PI / 2) ** .8]); }
  const outline = [...OUT, ...OUT.slice(0, -1).reverse().map(([x, z]) => [x, -z] as [number, number])];
  const HX = .58, HZ = .58;                                                               // hatch half-size
  const deckShape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  const hole = new THREE.Path(); hole.moveTo(-HX, HZ); hole.lineTo(HX, HZ); hole.lineTo(HX, -HZ); hole.lineTo(-HX, -HZ); hole.lineTo(-HX, HZ); deckShape.holes.push(hole);
  const deckG = new THREE.ShapeGeometry(deckShape, 24); deckG.rotateX(-Math.PI / 2); uvW(deckG, 2);
  add(new THREE.Mesh(deckG, deckM));
  const under = new THREE.Mesh(deckG.clone(), holdM); under.rotation.x = 0; under.scale.y = -1; under.position.y = -.14; scene.add(under);   // the hold's ceiling
  // deck thickness at the hatch (so the opening has an edge) + the hatch coaming
  for (const [w, d, x, z] of [[2 * HX + .2, .1, 0, HZ + .05], [2 * HX + .2, .1, 0, -HZ - .05], [.1, 2 * HZ, HX + .05, 0], [.1, 2 * HZ, -HX - .05, 0]]) {
    const c = new THREE.Mesh(uvW(new THREE.BoxGeometry(w, .32, d), 1, 'xy'), railM); c.position.set(x, .02, z); scene.add(c); }
  // the hatch cover, propped open against the coaming
  const cover = new THREE.Mesh(uvW(new THREE.BoxGeometry(2 * HX + .1, .06, 2 * HZ + .1), 1), railM); cover.position.set(0, .62, -HZ - .12); cover.rotation.x = -1.42; scene.add(cover);
  // bulwarks: posts + planking along the outline, a cap rail; hull sides down to the sea
  const ring = outline.concat([outline[0]]);
  for (let i = 0; i < ring.length - 1; i++) { const [x0, z0] = ring[i], [x1, z1] = ring[i + 1], len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
    if (len < .01) continue;
    const wall = new THREE.Mesh(uvW(new THREE.BoxGeometry(len + .02, .95, .09), 2, 'xy'), hullM); wall.position.set((x0 + x1) / 2, .47, (z0 + z1) / 2); wall.rotation.y = -ang; scene.add(wall);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len + .04, .07, .2), railM); cap.position.set((x0 + x1) / 2, .97, (z0 + z1) / 2); cap.rotation.y = -ang; scene.add(cap);
    const side = new THREE.Mesh(uvW(new THREE.PlaneGeometry(len + .02, 3.0), 2, 'xy'), hullM); side.position.set((x0 + x1) / 2, -1.5, (z0 + z1) / 2); side.rotation.y = -ang; scene.add(side);
    for (let s = 0; s < len; s += 1.25) { const post = new THREE.Mesh(new THREE.BoxGeometry(.12, .95, .14), railM); post.position.set(x0 + (x1 - x0) * s / len, .47, z0 + (z1 - z0) * s / len); post.rotation.y = -ang; scene.add(post); } }
  // the hull bottom inside the hold (closes it off) and a dark stripe of wales outside at the waterline
  // ---- mast, yard, furled sail, shrouds ----
  const mast = add(new THREE.Mesh(new THREE.CylinderGeometry(.16, .24, 16, 20), new THREE.MeshStandardMaterial({map: planks([150, 108, 70], 256, '#2a1d14', 6), roughness: .7})), -3.6, 8, 0);
  const yard = add(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 7.5, 12), mast.material), -3.6, 11.5, 0); yard.rotation.x = Math.PI / 2;
  const sail = add(new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, 7.2, 16), new THREE.MeshStandardMaterial({map: canvasCloth(), roughness: .95})), -3.6, 11.2, 0); sail.rotation.x = Math.PI / 2;
  const rope = (a: THREE.Vector3, b: THREE.Vector3, r = .02) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6), ropeM); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); scene.add(m); };
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) rope(V(-3.6, 13.5, 0), V(-4.8 + i * .8, .97, s * 2.55));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) rope(V(-4.8, 1.6 + i * 1.2, s * (2.55 - i * .2)), V(-2.4, 1.6 + i * 1.2, s * (2.55 - i * .2)), .015);   // ratlines
  rope(V(-3.6, 15.5, 0), V(12.8, 1.2, 0)); rope(V(-3.6, 15.5, 0), V(-9.8, 1.2, 0));
  // ---- deck dressing: cannons at the rail, barrels, crates, coiled rope, a bucket, the log book on a barrel ----
  const barrelGeo = (() => { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 12; i++) { const y = i / 12; pts.push(new THREE.Vector2(.28 + .06 * Math.sin(Math.PI * y), y * .86)); } return new THREE.LatheGeometry(pts, 24); })();
  const staveM = new THREE.MeshStandardMaterial({map: (() => { const t = planks([160, 112, 66], 128, '#2a1c12', 7); t.repeat.set(1, 1); return t; })(), roughness: .8});
  const barrel = (x: number, z: number, ry = 0, y = 0) => { const g = new THREE.Group(); g.add(new THREE.Mesh(barrelGeo, staveM));
    for (const h of [.1, .3, .56, .76]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.28 + .06 * Math.sin(Math.PI * h / .86) + .005, .012, 6, 32), ironM); r.rotation.x = Math.PI / 2; r.position.y = h; g.add(r); }
    const lid = new THREE.Mesh(new THREE.CircleGeometry(.29, 24), railM); lid.rotation.x = -Math.PI / 2; lid.position.y = .855; g.add(lid);
    g.rotation.y = ry; g.position.set(x, y, z); scene.add(g); return g; };
  const crate = (x: number, y: number, z: number, s = .7, ry = 0) => { const m = new THREE.Mesh(uvW(new THREE.BoxGeometry(s, s, s), 1.2, 'xy'), railM); m.position.set(x, y + s / 2, z); m.rotation.y = ry; scene.add(m);
    for (const d of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(s + .02, .07, .05), beamM); b.position.set(x, y + s / 2 + d * s * .32, z + s / 2 + .01); b.rotation.y = 0; scene.add(b); } return m; };
  const cannon = (x: number, z: number, s: number) => { const g = new THREE.Group();
    const pts = [[0, .17], [.05, .19], [.12, .16], [1.3, .12], [1.35, .14], [1.42, .14], [1.45, .11]].map(([y, r]) => new THREE.Vector2(r, y));
    const tube = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), ironM); tube.rotation.z = -Math.PI / 2; tube.position.set(-.35, .5, 0); g.add(tube);
    const car = new THREE.Mesh(new THREE.BoxGeometry(1.0, .3, .5), railM); car.position.set(.05, .25, 0); g.add(car);
    for (const dx of [-.3, .35]) for (const dz of [-.27, .27]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .07, 16), beamM); w.rotation.x = Math.PI / 2; w.position.set(dx, .13, dz); g.add(w); }
    g.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; g.position.set(x, 0, z); scene.add(g); };
  for (const x of [-7.5, 2.5, 5.6]) for (const s of [-1, 1]) cannon(x, s * 1.95, s);
  barrel(-2.9, -1.9); barrel(-2.3, -2.05, 1); barrel(-2.6, -1.4, 2); barrel(BOOK.x, BOOK.z, .4); barrel(BOOK.x + .65, BOOK.z + .15, 1.4);
  crate(4.0, 0, -1.8, .75, .2); crate(4.0, .75, -1.8, .6, .6); crate(-5.6, 0, 1.9, .7, .3);
  for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.32 - i * .04, .035, 8, 28), ropeM); r.rotation.x = Math.PI / 2; r.position.set(1.4, .04 + i * .06, 1.9); scene.add(r); }
  // ---- the log book on the barrel ----
  const logC = document.createElement('canvas'); logC.width = 1024; logC.height = 640; const logT = new THREE.CanvasTexture(logC); logT.colorSpace = THREE.SRGBColorSpace; logT.anisotropy = 8;
  const book = new THREE.Group(); const cov = new THREE.Mesh(new THREE.BoxGeometry(.66, .03, .44), new THREE.MeshStandardMaterial({color: '#5a2a1a', roughness: .7})); book.add(cov);
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(.62, .4), new THREE.MeshStandardMaterial({map: logT, roughness: .9})); pg.rotation.x = -Math.PI / 2; pg.position.y = .017; book.add(pg);
  book.position.set(BOOK.x, .885, BOOK.z); book.rotation.y = .12; scene.add(book);
  // ---- the hold: walls, floor, beams, cargo, a lantern (unlit), the light beam down the hatch ----
  const hold = new THREE.Group(); scene.add(hold);
  const hw = (w: number, h: number, x: number, y: number, z: number, ry: number) => { const m = new THREE.Mesh(uvW(new THREE.PlaneGeometry(w, h), 2, 'xy'), holdM); m.position.set(x, y, z); m.rotation.y = ry; hold.add(m); };
  hw(12, 2.3, 0, -1.25, -2.3, 0); hw(12, 2.3, 0, -1.25, 2.3, Math.PI); hw(4.6, 2.3, -6, -1.25, 0, Math.PI / 2); hw(4.6, 2.3, 6, -1.25, 0, -Math.PI / 2);
  const fl = new THREE.Mesh(uvW(new THREE.PlaneGeometry(12, 4.6), 2), holdM); fl.rotation.x = -Math.PI / 2; fl.position.y = HOLD; hold.add(fl);
  for (let x = -5.5; x <= 5.5; x += 1.25) if (Math.abs(x) > .8) { const b = new THREE.Mesh(new THREE.BoxGeometry(.2, .22, 4.6), beamM); b.position.set(x, -.27, 0); hold.add(b); }
  for (const z of [-2.15, 2.15]) for (let x = -5.5; x <= 5.5; x += 1.25) { const k = new THREE.Mesh(new THREE.BoxGeometry(.18, 2.2, .14), beamM); k.position.set(x, -1.3, z); hold.add(k); }   // frames
  // ladder from the hatch down (on the -X side)
  for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(.06, 2.6, .07), beamM); rail.position.set(-.42, -1.2, s * .28); rail.rotation.z = -.22; hold.add(rail); }
  for (let i = 0; i < 7; i++) { const y = -2.25 + i * .33, r = new THREE.Mesh(new THREE.BoxGeometry(.05, .04, .56), beamM); r.position.set(-.42 - (y + 1.2) * Math.tan(.22) , y, 0); hold.add(r); }
  barrel(BARREL.x, BARREL.z, .3, HOLD);
  for (const [x, z, y] of [[3.8, -1.6, HOLD], [4.4, -1.1, HOLD], [4.1, -1.35, HOLD + .86], [-3.4, 1.5, HOLD], [-2.8, 1.75, HOLD], [-4.8, -1.4, HOLD]]) barrel(x, z, rnd(x, 3) * 3, y);
  crate(4.6, HOLD, .9, .8, .3); crate(4.6, HOLD + .8, .9, .6, .8); crate(-4.3, HOLD, .3, .75, .1); crate(2.2, HOLD, 1.75, .7, .5);
  const sacks = new THREE.MeshStandardMaterial({color: '#b59a6c', roughness: 1}); for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.3, 14, 10), sacks); s.scale.set(1, .6, .8); s.position.set(-1.9 + i * .5, HOLD + .17, -1.8 + .1 * (i % 2)); hold.add(s); }
  const lantern = new THREE.Group(); const lb = new THREE.Mesh(new THREE.CylinderGeometry(.1, .12, .26, 8), new THREE.MeshStandardMaterial({color: '#f3d9a0', emissive: '#000', roughness: .3, transparent: true, opacity: .8})); lantern.add(lb);
  const lc = new THREE.Mesh(new THREE.ConeGeometry(.13, .1, 8), ironM); lc.position.y = .18; lantern.add(lc); lantern.position.set(2.6, -.7, .4); hold.add(lantern);
  const beamMat = new THREE.MeshBasicMaterial({color: '#fff1cc', transparent: true, opacity: .12, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false});
  const beamG = new THREE.BoxGeometry(2 * HX, 2.4, 2 * HZ); beamG.translate(0, -1.2, 0);
  const beam = new THREE.Mesh(beamG, beamMat); beam.layers.set(NOINK); beam.position.set(0, -.05, 0); beam.rotation.z = -Math.atan2(SUN.x, SUN.y) * .6; beam.rotation.x = Math.atan2(SUN.z, SUN.y) * .6; scene.add(beam);
  const holdLamp = new THREE.PointLight('#ffe4b0', 0, 6, 1.3); holdLamp.position.set(0, -1.0, 0); scene.add(holdLamp);
  const seeLamp = new THREE.PointLight('#9db8ff', 0, 12, 1.0); seeLamp.position.set(.5, -.6, .8); scene.add(seeLamp);
  // ---- the sea ----
  const waveN = waveNormal(); waveN.repeat.set(60, 60);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({color: '#1f5f86', roughness: .12, metalness: .1, normalMap: waveN, normalScale: new THREE.Vector2(.6, .6)}));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -2.75; scene.add(sea);
  // ---- cast ----
  const mk = (p: THREE.Vector3, o: Outfit, c: Costume, seed: number): Actor => { const k = new Card(1.75, 1); k.light(); k.mesh.position.copy(p); scene.add(k.mesh); return {k, o, c, seed, at: -9}; };
  const pirate = mk(P0, PIRATE, PIRATE_C(), 7), rival = mk(RIV0, RIVAL, RIVAL_C, 13);
  const glints = new THREE.Group(); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), new THREE.MeshBasicMaterial({color: '#fff6c8', toneMapped: false})); e.position.x = s * .075; e.layers.set(NOINK); glints.add(e); } scene.add(glints);
  scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.layers.isEnabled(NOINK) && !(m.material instanceof THREE.ShaderMaterial) && !o.userData.card) { m.castShadow = m !== sea && m !== under; m.receiveShadow = true; } });
  for (const m of [deckM, holdM, hullM, railM, beamM]) m.shadowSide = THREE.DoubleSide;   // flat one-sided boards must still block the sun
  return {scene, rig, sky, env: scene.environmentIntensity, pirate, rival, glints, beam, waveN, log: {tex: logT, c: logC, last: ''}, holdLamp, seeLamp, deckLights: []};
};

// ---------------- per frame ----------------
const jumpPos = (t: number, t0: number) => { const k = clamp01((t - t0) / JUMP);   // up .35 m off the deck edge, then down through the hatch
  return V(0, Math.max(HOLD, 2.662 * k - 5.062 * k * k), lerp(P0.z, .05, smooth(Math.min(1, k * 2.8)))); };
const pirateAt = (t: number): THREE.Vector3 => {
  if (t < T.walk1) return P0.clone();
  if (t < T.jump1) return V(lerp(P0.x, -.85, ss(T.walk1, T.jump1, t)), 0, P0.z);
  if (t < T.jump1 + JUMP) return jumpPos(t, T.jump1).setX(lerp(-.85, 0, ss(T.jump1, T.jump1 + .35, t)));
  if (t < T.back) { const k = ss(T.blind + .2, T.fumble + .2, t); return V(lerp(0, BARREL.x - .5, k), HOLD, lerp(.05, BARREL.z + .35, k)); }   // shuffles toward the barrel
  if (t < T.jump2) return V(lerp(P0.x, -.85, ss(T.jump2 - .45, T.jump2, t)), 0, P0.z);
  if (t < T.jump2 + JUMP) return jumpPos(t, T.jump2).setX(lerp(-.85, 0, ss(T.jump2, T.jump2 + .35, t)));
  if (t < T.book) return V(lerp(0, .5, ss(T.sun, T.dark + .4, t)), HOLD, .05);
  return P0.clone(); };
const setWorld = (w: World, t: number, cam: THREE.Vector3) => {
  const camIn = cam.y < -.15;
  // light: on deck full sun; in the hold the sky light fades out (blind), then comes back cool and soft (adapted eye)
  const a = adapted(t), dark = camIn ? 1 : 0;
  w.scene.environmentIntensity = dark ? lerp(0, .22, a) : w.env;
  w.rig.hemi.intensity = dark ? lerp(.14, .55, a) : .35; w.rig.hemi.color.set(dark ? '#9fb6ff' : '#cfe0ff');
  w.rig.fill.intensity = dark ? lerp(0, .25, a) : .35;
  w.seeLamp.intensity = dark ? 9 * a : 0; w.holdLamp.intensity = 0;
  (w.beam.material as THREE.MeshBasicMaterial).opacity = dark ? lerp(.07, 0, a) : 0;
  w.waveN.offset.set(t * .012, t * .007);
  // rival's eyes glint in the dark (blind phase only)
  const rv = w.rival.k.mesh.position; w.glints.position.set(rv.x - .02, rv.y + 1.47, rv.z + .05); w.glints.visible = camIn && a < .5 && t > T.eyes - .2;
  w.glints.lookAt(cam); w.glints.scale.y = (t % 2.7) < .1 ? .1 : 1;
  // the log and its stamp
  const sk = ss(T.stamp - .02, T.stamp + .12, t), key = sk.toFixed(2); if (key !== w.log.last) { w.log.last = key; drawLog(w.log.c.getContext('2d')!, sk); w.log.tex.needsUpdate = true; }
};
const setCast = (w: World, t: number) => {
  const {pirate: p, rival: r} = w;
  const pos = pirateAt(t); p.k.mesh.position.copy(pos);
  const hold1 = t > T.jump1 && t < T.back, hold2 = t > T.jump2 && t < T.book;
  // the patch: over his right eye (screen-left, -1) on deck; L01 lifted to show a good eye; L02 pocketed; L06 back on;
  // L08 flipped across to the other eye; L09 back and forth; L12 lifted on "hiding", a wink on "spare"
  let pc: Costume | undefined;
  if (t < T.pocket) pc = patch(-1, ss(T.reveal - .1, T.reveal + .35, t));
  else if (t < T.back) pc = t < T.pocket + .4 ? patch(-1, 1) : undefined;
  else if (t < T.flip0) pc = patch(-1, 1 - ss(T.puton - .2, T.puton + .25, t), t > T.covered && t < ev('L07', -1, true) + .2 ? ss(T.covered, T.covered + .3, t) : 0);
  else if (t < T.book) pc = patch(Math.max(-1, Math.min(1, -1 + 2 * ss(T.flip0, T.flip0 + .55, t) - 2 * ss(T.sun - .25, T.sun + .1, t) + 2 * ss(T.dark - .25, T.dark + .1, t))));
  else pc = patch(-1, t > T.deck3 ? ss(T.hiding - .1, T.hiding + .35, t) : 0);
  // expressions and poses
  let ex: Expr = 'smug', o: Partial<FrontOpts> = {armPose: hipsOn};
  if (t < T.pocket) { ex = t > T.reveal + .2 ? 'smug' : 'content'; o = {armPose: t > T.reveal - .3 ? toEye(-1) : hipsOn, armFront: true}; }
  else if (t < T.jump1) { ex = t > T.squint ? 'suspicious' : 'grin'; o = {armPose: t > T.squint ? toEye(1) : hipsOn, armFront: true}; }
  else if (hold1) { const tripped = t > T.fumble + .1; ex = t < T.jump1 + JUMP ? 'determined' : tripped ? (t > T.fight ? 'pained' : 'shock') : 'panic'; o = {armPose: t < T.jump1 + JUMP ? armsUp : grope(t), look: Math.sin(t * 2.3) * .7}; }
  else if (t < T.jump2) { ex = t > T.covered ? 'smug' : 'grin'; o = {armPose: t > T.puton - .3 && t < T.puton + .5 ? toEye(-1) : hipsOn, armFront: true}; }
  else if (hold2) { ex = t < T.flip0 ? 'determined' : t < T.see ? 'suspicious' : 'grin'; o = {armPose: t > T.flip0 - .1 && t < T.flip1 ? toEye(1) : t > T.see ? brandish : armsUp, armFront: true, look: t > T.see ? .5 : 0}; }
  else { ex = t > T.spare - .05 ? 'wink' : t > T.hiding ? 'smug' : 'content'; o = {armPose: t > T.hiding - .3 ? toEye(-1) : hipsOn, armFront: true}; }
  p.k.mesh.userData.roll = hold1 && t > T.fumble + .1 ? 1.45 * ss(T.fumble + .1, T.fumble + .5, t) : 0;
  if (hold1 && t > T.fumble + .1) p.k.mesh.position.y = HOLD + .05;
  act(p, t, ex, o, dress(...[pc, hold2 && t > T.see ? cutlass(1) : undefined].filter(Boolean) as Costume[]));
  // the rival: lurks in the dark, laughs at the trip; seen (adapted), he bolts behind the crates
  const flee = hold2 ? ss(T.see + .3, T.dark, t) : 0; r.k.mesh.position.set(lerp(RIV0.x, 5.2, flee), HOLD, lerp(RIV0.z, -.2, flee));
  r.k.mesh.visible = hold1 || hold2;
  if (r.k.mesh.visible) act(r, t, hold1 ? (t > T.fumble + .2 ? 'mock' : 'smug') : t > T.see ? 'shock' : 'smug', {armPose: hold1 && t > T.fumble + .2 ? hipsOn : undefined, talk: hold1 && t > T.fumble + .2 ? .4 + .5 * Math.abs(Math.sin(t * 14)) : 0, look: -.4, mode: flee > .02 && flee < .98 ? 'march' : 'stand', phase: t * 9});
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

export type DebugCam = {t: number; p: number[]; l: number[]; fov: number};
export const PatchShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
  const canvas = useRef<HTMLCanvasElement>(null), frame0 = useCurrentFrame(), frame = cam ? Math.round(cam.t * FPS) : frame0, {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture} | null>(null), [handle] = useState(() => delayRender('assets', {timeoutInMilliseconds: 240000}));
  useLayoutEffect(() => { Promise.all([new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')), document.fonts.load('120px LilitaOneLocal').catch(() => null)])
    .then(([env]) => { setSt({env}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; w?: World; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current, t = frame / FPS;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false);
      R.w = buildWorld(R.renderer, st.env); R.camera = new THREE.PerspectiveCamera(40, width / height, .03, 2000); R.camera.layers.enable(NOINK);
      const {composer, lens} = makePost(R.renderer, R.w.scene, R.camera, width, height); R.composer = composer; R.lens = lens; }
    const w = R.w!, camera = R.camera!;
    const c = cam ? keyWorld(K(t, cam.p, cam.l, cam.fov)) : camAt(t), shake = cam ? 0 : shakeAt(t);
    const dist = c.p.distanceTo(c.l); c.l.add(V(Math.sin(t * 71) * shake * dist, Math.sin(t * 53 + 1) * shake * dist, 0));
    camera.fov = c.fov; camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.l); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    w.sky.position.copy(c.p); setWorld(w, t, c.p);
    const sun = w.rig.sun, ext = THREE.MathUtils.clamp(dist * 1.3, 7, 30);
    sun.target.position.copy(c.l); sun.position.copy(c.l).add(SUN.clone().multiplyScalar(40));
    Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 120}); sun.shadow.camera.updateProjectionMatrix();
    setCast(w, t); w.scene.updateMatrixWorld(true); faceCards(w.scene, camera);
    R.lens!.focus = dist; R.lens!.cInf = 2.0 * (1 - ss(5, 16, dist));
    R.composer!.render();
  }, [frame, width, height, st, cam]);
  const t = frame / FPS, cap = captionAt(t), sc = width / 1080, wb = whipBlur(t), fl = flashAt(t);
  // the adapted eye's view: cooler and a little desaturated
  const camY = (cam ? cam.p[1] : camAt(t).p.y), cool = camY < -.15 ? adapted(t) : 0, blind = camY < -.15 ? 1 - adapted(t) : 0;
  return <AbsoluteFill style={{background: '#000'}}>
    <svg width="0" height="0" style={{position: 'absolute'}}><filter id="whip"><feGaussianBlur stdDeviation={`${(8 * wb * sc).toFixed(1)} ${(60 * wb * sc).toFixed(1)}`} /></filter></svg>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block', filter: [wb > .02 ? 'url(#whip)' : '', cool > .01 ? `saturate(${(1 - .45 * cool).toFixed(2)})` : '', blind > .01 ? `brightness(${(1 - .2 * blind).toFixed(2)}) contrast(${(1 + .25 * blind).toFixed(2)})` : ''].join(' ') || undefined}} />
    {blind > .01 && <AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 50% at 50% 45%, rgba(0,0,0,0) 40%, rgba(0,0,0,.85) 100%)', opacity: blind}} />}
    {cool > .01 && <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(60,90,160,0) 45%, rgba(10,20,50,.55) 100%)', opacity: cool}} />}
    {fl > .01 && <AbsoluteFill style={{background: '#fff4d8', opacity: .85 * fl}} />}
    {cap && <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '29%'}}>
      <div style={{fontFamily: 'LilitaOneLocal, Arial Black, sans-serif', fontSize: 104 * sc, color: '#fff', WebkitTextStroke: `${14 * sc}px #111`, paintOrder: 'stroke fill',
        letterSpacing: 1 * sc, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 ${6 * sc}px 0 rgba(0,0,0,.35)`}}>{cap}</div></AbsoluteFill>}
  </AbsoluteFill>;
};
