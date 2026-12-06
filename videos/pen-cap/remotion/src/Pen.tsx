// Pen cap (script v4, owner-approved 2026-12-06). ONE family kitchen; "you" sit at the round table, the kid sits across.
// Cold open: the kid chewing your pen, the cap's hole in macro. Rewind; he steals the pen, chews, the cap slips off and he
// swallows it. X-ray: a solid cap plugs his windpipe (no air, face goes blue); rewind to the real cap: air streams through
// the hole. Mom's Heimlich shoots the cap out into your coffee; he's fine, and grabs the pen again.
// Every event hangs off a word in voice/words.json (ev()); every frame is a pure function of t.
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
import {lightRig, loadCaptionFont, makePost, place, type Rig} from './kit/world';
import {KID, KID_C, KIDC, MOM, MOM_C, type XrayFx} from './cast';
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
export const PC_FRAMES = Math.ceil(END * FPS);
const RW = .45;
const T = {
  save: ev('L01', 8),
  rw: ev('L02', 0) - .05, steal: ev('L02', 3), chew: ev('L02', 8), slip: ev('L02', 15), swallow: ev('L02', 19),
  l3: ev('L03', 0) - .1, solid: ev('L03', 4), plug: ev('L03', 7), noair: ev('L03', 13),
  l4: ev('L04', 0) - .05, air: ev('L04', 5), through: ev('L04', 8),
  l5: ev('L05', 0), help: ev('L05', 7), out: ev('L05', -1),
  l6: ev('L06', 0), saved: ev('L06', 5), life: ev('L06', -1),
};
const RW2 = .4;                                             // the second rewind (solid cap -> the real cap)
const COLD = (t: number) => t < T.rw;                       // the cold open (before the first rewind)
const rew1 = (t: number) => t >= T.rw && t < T.rw + RW ? 1 - Math.abs((t - T.rw) / RW - .5) * 2 : 0;
const rew2 = (t: number) => t >= T.l4 && t < T.l4 + RW2 ? 1 - Math.abs((t - T.l4) / RW2 - .5) * 2 : 0;
const FOG0 = new THREE.Fog("#ffffff", 100, 200);
const FLY = .6;                                             // cap: mouth -> your coffee

// ---------------- the set ----------------
const TABLE_Y = .757;                                       // round table top
const KID0 = V(0, .3, -.7);                                 // the kid's seat across the table
const MOM_FROM = V(2.4, 0, -1.9), MOM_AT = V(.42, 0, -1.02);
const MUG = V(.3, TABLE_Y, .36);                            // your coffee (near the camera)
const PEN_TABLE = {tip: V(-.06, TABLE_Y + .008, .3), axis: V(1, 0, .12).normalize()};      // your pen, on your papers
const PEN_KID = {tip: V(-.42, TABLE_Y + .008, -.36), axis: V(1, 0, -.6).normalize()};       // dropped on his side

// ---------------- camera ----------------
type Key = {t: number; p: number[]; l: number[]; fov: number; thru?: boolean};
const K = (t: number, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, p, l, fov, ...o});
const HY = 1.12;                                             // the kid's face height (seated)
const KEYS: Key[] = [
  // L01: frame 0 macro on the cap's hole, his face behind; pull back to your seat on "save your life"
  K(0, [.03, HY - .06, -.08], [0, HY - .1, -.5], 40),
  K(T.save - .3, [-.06, HY, .3], [0, HY - .08, -.7], 42, {thru: true}),
  K(ev('L01', -1, true) + .05, [.05, 1.18, .72], [0, HY - .12, -.7], 44),
  // L02: (rewind) the table from your seat; push in over the table as he chews; close on the gulp
  K(T.rw + RW + .1, [.1, 1.22, .95], [0, .9, -.45], 46),
  K(T.chew, [.05, 1.12, .45], [0, HY - .1, -.7], 42, {thru: true}),
  K(T.swallow + .1, [0, 1.06, .1], [0, HY - .08, -.72], 40),
  // L03: down into the x-ray (neck + chest), hold; L04 the same frame
  K(T.solid, [0, 1.1, .8], [0, 1.0, -.7], 42),
  K(ev('L04', -1, true), [0, 1.08, .66], [0, .99, -.7], 40),
  // L05: pull back wide: Mom runs in behind him; the cap flies at you
  K(T.help, [.3, 1.32, 1.35], [.1, 1.0, -.8], 50),
  K(T.out + FLY + .1, [.3, 1.22, 1.05], [.1, .9, -.3], 46),
  // L06: creep in on the kid
  K(END, [.05, 1.16, .6], [0, HY - .04, -.72], 42),
];
type Run = {a: number; b: number};
const RUNS: Run[] = (() => { const r: Run[] = []; let a = 0; for (let i = 1; i < KEYS.length; i++) if (!KEYS[i].thru) { r.push({a, b: i}); a = i; } return r; })();
const KICKS: [number, number, number][] = [[T.swallow, .25, .012], [T.out, .3, .016], [T.out + FLY, .25, .01]];
const shakeAt = (t: number) => KICKS.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0);

// ---------------- textures ----------------
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** warm oak planks */
const floorTex = (bump = false) => canvasTex(1024, 1024, g => { const n = 8, h = 1024 / n;
  for (let r = 0; r < n; r++) { const off = (r % 2) * 512 + 180 * rnd(r, 3); for (let s = -1; s < 3; s++) { const x0 = off + s * 512;
    const base = bump ? 140 + 30 * rnd(r * 7 + s, 1) : 0; g.fillStyle = bump ? `rgb(${base},${base},${base})` : `hsl(${28 + 6 * rnd(r * 7 + s, 1)},${42 + 10 * rnd(r * 7 + s, 2)}%,${40 + 9 * rnd(r * 7 + s, 4)}%)`; g.fillRect(x0, r * h, 512, h);
    for (let i = 0; i < 30; i++) { g.strokeStyle = bump ? 'rgba(60,60,60,.3)' : `rgba(60,32,14,${.1 + .12 * rnd(i, r + s)})`; g.lineWidth = 1 + 2 * rnd(i, 5); const y = r * h + h * rnd(i, r * 3 + s + 9);
      g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + 170, y + 6 * (rnd(i, 6) - .5), x0 + 340, y - 6 * (rnd(i, 7) - .5), x0 + 512, y); g.stroke(); }
    g.fillStyle = bump ? '#202020' : 'rgba(40,20,8,.75)'; g.fillRect(x0, r * h, 3, h); } g.fillStyle = bump ? '#202020' : 'rgba(40,20,8,.75)'; g.fillRect(0, r * h, 1024, 3); } }, !bump);
/** soft cream wallpaper with a sage stripe and tiny flowers */
const wallTex = () => canvasTex(512, 512, g => { g.fillStyle = '#efe4cf'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(140,165,130,.35)'; for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 26, 512);
  for (let i = 0; i < 90; i++) { const x = 512 * rnd(i, 1), y = 512 * rnd(i, 2); g.fillStyle = `rgba(${200 + 40 * rnd(i, 3) | 0},120,110,.5)`; for (let p = 0; p < 5; p++) { const a = p * 1.26; g.beginPath(); g.arc(x + 4 * Math.cos(a), y + 4 * Math.sin(a), 2.6, 0, 6.3); g.fill(); } }
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${.03 * rnd(i, 5)})`; g.fillRect(512 * rnd(i, 6), 512 * rnd(i, 7), 2, 2); } });
/** homework: lined paper with scribbles */
const paperTex = () => canvasTex(512, 660, g => { g.fillStyle = '#fbf9f2'; g.fillRect(0, 0, 512, 660); g.strokeStyle = 'rgba(80,130,220,.45)'; g.lineWidth = 2;
  for (let y = 70; y < 660; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } g.strokeStyle = 'rgba(220,60,60,.6)'; g.beginPath(); g.moveTo(60, 0); g.lineTo(60, 660); g.stroke();
  g.strokeStyle = 'rgba(30,50,140,.8)'; g.lineWidth = 3; for (let l = 0; l < 12; l++) { const y = 92 + l * 30; g.beginPath(); let x = 80; g.moveTo(x, y); while (x < 420 + 60 * rnd(l, 1)) { x += 10 + 14 * rnd(x, l); g.lineTo(x, y - 6 * rnd(x, l + 3)); } g.stroke(); } });
/** a kid's crayon drawing (fridge) */
const drawingTex = (seed: number) => canvasTex(256, 320, g => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 256, 320); g.lineWidth = 7; g.lineCap = 'round';
  g.strokeStyle = '#3aa34a'; g.beginPath(); g.moveTo(0, 260); g.lineTo(256, 250); g.stroke(); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(200, 60, 30, 0, 6.3); g.fill();
  g.strokeStyle = ['#e2453c', '#3f6ad8', '#9a4ad8'][seed % 3]; g.beginPath(); g.rect(50 + 20 * seed, 150, 90, 90); g.moveTo(40 + 20 * seed, 150); g.lineTo(95 + 20 * seed, 95); g.lineTo(150 + 20 * seed, 150); g.stroke();
  g.strokeStyle = '#222'; g.lineWidth = 4; g.beginPath(); g.arc(70, 230, 12, 0, 6.3); g.moveTo(70, 242); g.lineTo(70, 280); g.stroke(); });
const skyTex = () => canvasTex(256, 256, g => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#8fc4f2'); gr.addColorStop(.7, '#d9ecfa'); gr.addColorStop(1, '#9cc48a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(256 * rnd(i, 1), 40 + 80 * rnd(i, 2), 30, 12, 0, 0, 6.3); g.fill(); } });

// ---------------- the pen (3D, cartoon scale 1.6x so it reads next to big cartoon heads) ----------------
const PS = 2.6, PL = .14 * PS, CAPL = .052 * PS, PR = .0042 * PS;
const makePen = () => {
  const clear = new THREE.MeshPhysicalMaterial({color: '#e8f1f8', roughness: .12, metalness: 0, transmission: .0, transparent: true, opacity: .55, clearcoat: 1});
  const blueM = new THREE.MeshStandardMaterial({color: '#2f6fe0', roughness: .35});
  const inkM = new THREE.MeshStandardMaterial({color: '#1f4fb8', roughness: .4});
  const whiteM = new THREE.MeshStandardMaterial({color: '#f4f1ea', roughness: .5});
  const brass = new THREE.MeshStandardMaterial({color: '#c9a24a', roughness: .3, metalness: .8});
  // barrel: writing tip at y=0, back end at y=PL (axis +y)
  const barrel = new THREE.Group();
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, PL * .86, 6), clear); hex.position.y = PL * .14 + PL * .43; barrel.add(hex);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(PR * .3, PR * .3, PL * .84, 8), inkM); tube.position.y = PL * .57; barrel.add(tube);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(PR * .95, PL * .14, 12), whiteM); cone.rotation.x = Math.PI; cone.position.y = PL * .07; barrel.add(cone);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(PR * .22, 8, 6), brass); ball.position.y = 0; barrel.add(ball);
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(PR * .9, PR * .8, PL * .05, 12), blueM); plug.position.y = PL + PL * .02; barrel.add(plug);
  // cap (a real ballpoint cap): a tapered cone, open end at y=CAPL, a rounded nose at y=0 with the hole in its tip, a long clip
  const cap = new THREE.Group(), capM = new THREE.MeshStandardMaterial({color: '#1f4fd0', roughness: .32, side: THREE.DoubleSide});
  const prof = [[PR * .42, 0], [PR * .62, CAPL * .03], [PR * .78, CAPL * .09], [PR * .86, CAPL * .16], [PR * 1.02, CAPL * .5], [PR * 1.22, CAPL * .97], [PR * 1.26, CAPL]].map(([r, y]) => new THREE.Vector2(r, y));
  cap.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 24), capM));
  const hole = new THREE.Mesh(new THREE.CircleGeometry(PR * .42, 20), new THREE.MeshBasicMaterial({color: '#05060c'})); hole.rotation.x = Math.PI / 2; hole.position.y = CAPL * .012; cap.add(hole);
  const clipS = new THREE.Mesh(new THREE.BoxGeometry(PR * .8, CAPL * .74, PR * .28), capM); clipS.position.set(0, CAPL * .55, PR * 1.62); clipS.rotation.x = -.03; cap.add(clipS);
  const clipR = new THREE.Mesh(new THREE.BoxGeometry(PR * .8, PR * .5, PR * .75), capM); clipR.position.set(0, CAPL * .92, PR * 1.4); cap.add(clipR);
  const clipB = new THREE.Mesh(new THREE.SphereGeometry(PR * .38, 10, 8), capM); clipB.position.set(0, CAPL * .2, PR * 1.6); cap.add(clipB);
  return {barrel, cap, hole};
};
const yAxis = V(0, 1, 0);
const orient = (o: THREE.Object3D, pos: THREE.Vector3, axis: THREE.Vector3, roll = 0) => { o.position.copy(pos); o.quaternion.setFromUnitVectors(yAxis, axis.clone().normalize()); if (roll) o.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(yAxis, roll)); };

// ---------------- cast ----------------
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; cur?: Expr; from?: Expr; at: number};
const blinkAt = (t: number) => (t % 3.4) < .12;
const act = (a: Actor, t: number, expr: Expr, opts: Partial<FrontOpts> = {}, extra?: Costume) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .1 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, costume: extra ? dress(a.c, extra) : a.c, ...opts, look})); };
type ArmFn = NonNullable<FrontOpts['armPose']>;
/** right hand (screen-left for the viewer is side -1) up at the mouth */
const toMouth = (k: number, jit = 0): ArmFn => (side, S, g) => side === 1
  ? [S, [S[0] + lerp(26, 30, k) * g.u, S[1] + lerp(.3, .05, k) * g.HH], [lerp(S[0] + 30 * g.u, g.tcx + 18 * g.u, k), lerp(S[1] + .55 * g.HH, g.chin - (.18 - .03 * jit) * g.HH, k)]] : null;
/** reaching out over the table (toward the viewer: the hand drops low and forward) */
const reach = (k: number): ArmFn => (side, S, g) => side === 1 ? [S, [S[0] + lerp(26, 60, k) * g.u, S[1] + .25 * g.HH], [S[0] + lerp(30, 95, k) * g.u, S[1] + lerp(.55, .45, k) * g.HH]] : null;
const handsOnTable: ArmFn = (side, S, g) => [S, [S[0] + side * 22 * g.u, S[1] + .3 * g.HH], [S[0] + side * 26 * g.u, S[1] + .55 * g.HH]];
const clutch = (k: number): ArmFn => (side, S, g) => [S, [S[0] + side * 30 * g.u, S[1] + .2 * g.HH], [lerp(S[0] + side * 26 * g.u, g.tcx + side * 10 * g.u, k), lerp(S[1] + .55 * g.HH, g.chin + .12 * g.HH, k)]];
/** Mom: arms around him from behind (hands meet at his belly height) */
const hug = (k: number, sq: number): ArmFn => (side, S, g) => [S, [S[0] + side * (40 - 10 * sq) * g.u, S[1] + .3 * g.HH], [lerp(S[0] + side * 30 * g.u, g.tcx + side * (12 - 6 * sq) * g.u, k), lerp(S[1] + .55 * g.HH, g.torsoBot - .25 * g.HH, k)]];

// ---------------- world ----------------
type World = {scene: THREE.Scene; rig: Rig; kid: Actor; mom: Actor; barrel: THREE.Group; cap: THREE.Group; hole: THREE.Mesh; lamp: THREE.PointLight; coffee: THREE.Mesh; dust: Dust};

const buildWorld = (renderer: THREE.WebGLRenderer, env: THREE.DataTexture, LIB: Record<string, THREE.Object3D>): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env, {pal: 'day'});
  scene.fog = null; scene.background = new THREE.Color('#d9ecfa');
  const add = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); scene.add(o); return o; };
  const lib = (id: string, x: number, y: number, z: number, ry = 0, s = .55) => { if (!LIB[id]) return null; const o = place(LIB, id, x, y, z, ry, s); scene.add(o); return o; };

  // ---- room: floor, walls, ceiling (x -3..3, z -3.4..3, 2.6 high) ----
  const fm = floorTex(), fb = floorTex(true); for (const t of [fm, fb]) t.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6.4), new THREE.MeshStandardMaterial({map: fm, bumpMap: fb, bumpScale: 1.2, roughness: .55}));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -.2; floor.receiveShadow = true; scene.add(floor);
  const wt = wallTex(); wt.repeat.set(4, 2); const wallM = new THREE.MeshStandardMaterial({map: wt, roughness: .9});
  const wall = (w: number, x: number, z: number, ry: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.6), wallM); m.position.set(x, 1.3, z); m.rotation.y = ry; m.receiveShadow = true; m.userData.noCast = true; scene.add(m);
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, .12, .02), new THREE.MeshStandardMaterial({color: '#f7f3ea', roughness: .6})); base.position.set(x, .06, z); base.rotation.y = ry; base.translateZ(.01); scene.add(base); };
  wall(6, 0, -3.4, 0); wall(6.4, -3, -.2, Math.PI / 2); wall(6.4, 3, -.2, -Math.PI / 2); wall(6, 0, 3, Math.PI);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6, 6.4), new THREE.MeshStandardMaterial({color: '#f6f1e6', roughness: 1})); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 2.6, -.2); ceil.userData.noCast = true; scene.add(ceil);
  // window on the left wall with daylight behind it + curtains
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), new THREE.MeshBasicMaterial({map: skyTex(), toneMapped: false})); sky.position.set(-3.08, 1.45, -1.3); sky.rotation.y = Math.PI / 2; sky.layers.set(NOINK); scene.add(sky);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .95), new THREE.MeshBasicMaterial({color: '#000', colorWrite: false})); hole.position.set(-2.995, 1.45, -1.3); hole.rotation.y = Math.PI / 2; hole.renderOrder = -2; scene.add(hole);
  lib('window-large1', -2.99, .98, -1.3, Math.PI / 2); lib('curtains-double', -2.85, .3, -1.3, Math.PI / 2, .52);
  // kitchen along the back wall: counters, sink, oven, fridge; upper cabinets; drawings on the fridge
  const zc = -3.4 + .32;
  lib('kitchen-2drawers', -1.65, 0, zc); lib('kitchen-sink', -1.1, 0, zc); lib('kitchen-3drawers', -.55, 0, zc); lib('kitchen-oven', 0, 0, zc); lib('kitchen-1drawers', .55, 0, zc); lib('kitchen-2drawers', 1.1, 0, zc);
  lib('kitchen-fridge', 1.85, 0, zc - .05, 0, .55);
  for (const x of [-1.65, -1.1, -.55, .55, 1.1]) lib('kitchen-cabinetsmall', x, 1.45, -3.4 + .3);
  const dm = [0, 1, 2].map(drawingTex);
  for (const [i, x, y] of [[0, 1.68, 1.25], [1, 2.0, 1.05], [2, 1.75, .8]]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(.2, .25), new THREE.MeshStandardMaterial({map: dm[i], roughness: .9})); d.position.set(x, y, zc + .38); d.rotation.z = .08 * (rnd(i, 3) - .5); scene.add(d); }
  // a clock, framed pictures, plants, a ceiling lamp, a rug, a fruit bowl on the counter
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .04, 28), new THREE.MeshStandardMaterial({color: '#fbf8f0', roughness: .5})); clock.rotation.x = Math.PI / 2; clock.position.set(-.3, 2.05, -3.38); scene.add(clock);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.17, .02, 8, 28), new THREE.MeshStandardMaterial({color: '#c0392b', roughness: .4})); rim.position.set(-.3, 2.05, -3.36); scene.add(rim);
  for (const a of [0, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(.012, a ? .12 : .08, .01), new THREE.MeshStandardMaterial({color: '#222'})); h.position.set(-.3, 2.05, -3.355); h.rotation.z = a ? .9 : -2.2; h.translateY(a ? .05 : .035); scene.add(h); }
  for (const [x, z, ry] of [[2.98, -.8, -Math.PI / 2], [2.98, .4, -Math.PI / 2]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.5, .4, .03), new THREE.MeshStandardMaterial({color: '#6b4a2e', roughness: .6})); f.position.set(x, 1.6, z); f.rotation.y = ry; scene.add(f);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(.42, .32), new THREE.MeshStandardMaterial({map: skyTex(), roughness: .8})); pic.position.set(x - .02, 1.6, z); pic.rotation.y = ry; scene.add(pic); }
  lib('houseplant-8', -2.55, 0, -2.8, 0, .6); lib('houseplant-3', 2.6, 0, -2.6, 0, .7); lib('houseplant-2', -1.4, .9, zc, 0, .7);
  lib('light-ceiling2', 0, 2.6 - 1.012 * .55, 0, 0, .55);
  lib('carpet-round', 0, .002, 0, 0, .7);
  lib('door-2', 2.98, 0, -2.2, -Math.PI / 2, .52);
  // ---- table + chairs ----
  lib('table-roundsmall', 0, 0, 0, 0, .66);
  lib('chair-1', 0, 0, -.82, 0, .52); lib('chair-1', .95, 0, .1, -Math.PI / 2, .52);
  { const bo = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .3), new THREE.MeshStandardMaterial({color: '#3f6ad8', roughness: .8})); bo.position.set(0, .46 + .07, -.84); scene.add(bo); }   // booster cushion
  // your side: homework papers, a notebook, the coffee mug
  const pm = new THREE.MeshStandardMaterial({map: paperTex(), roughness: .95});
  for (const [x, z, r] of [[-.05, .36, .1], [.12, .3, -.18]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.21, .28), pm); p.rotation.set(-Math.PI / 2, 0, r); p.position.set(x, TABLE_Y + .002 + .001 * x, z); p.receiveShadow = true; scene.add(p); }
  const mug = new THREE.Group(); const mugM = new THREE.MeshStandardMaterial({color: '#e8574a', roughness: .35});
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(.045, .04, .1, 24, 1, true), mugM); cup.position.y = .05; mug.add(cup);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(.04, 24), mugM); bot.rotation.x = -Math.PI / 2; bot.position.y = .002; mug.add(bot);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.026, .008, 8, 16, Math.PI), mugM); handle.rotation.z = -Math.PI / 2; handle.position.set(.045, .05, 0); mug.add(handle);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(.042, 24), new THREE.MeshStandardMaterial({color: '#3b2112', roughness: .08})); coffee.rotation.x = -Math.PI / 2; coffee.position.y = .085; mug.add(coffee);
  mug.position.copy(MUG); mug.rotation.y = -.5; scene.add(mug);
  lib('book-5', -.35, TABLE_Y, .15, .4, 1); lib('plate-2', -.25, TABLE_Y, -.35, 0, .6);
  // ---- light: daylight from the window (left), a warm ceiling lamp ----
  rig.sun.position.set(-9, 6, -2.5); rig.sun.intensity = 2.6; rig.sun.color.set('#fff1dc'); rig.hemi.intensity = 1.1; rig.fill.intensity = .7; scene.environmentIntensity = .45;
  const lamp = new THREE.PointLight('#ffd9a0', 5, 7, 1.3); lamp.position.set(0, 2.0, 0); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.002; lamp.shadow.radius = 5; scene.add(lamp);

  // ---- pen ----
  const pen = makePen(); scene.add(pen.barrel, pen.cap);
  // ---- cast ----
  const mk = (p: THREE.Vector3, o: Outfit, c: Costume, seed: number, h: number, res = 1): Actor => { const k = new Card(h, res); k.light(); k.mesh.position.copy(p); scene.add(k.mesh); return {k, o, c, seed, at: -9}; };
  const kid = mk(KID0, KID, {}, 5, 1.3, 1.4), mom = mk(MOM_FROM, MOM, MOM_C, 9, 1.68);
  act(kid, 0, 'neutral', {mode: 'sit'}, KID_C({a: 0, hole: 1, flow: 0, t: 0, capY: 0, cap: false})); act(mom, 0, 'neutral');
  for (const a of [kid, mom]) { a.cur = undefined; a.from = undefined; }
  const dust = makeDust(200, '#6b4a2e', '#2a1a10'); scene.add(dust.mesh);
  scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.layers.isEnabled(NOINK) && !o.userData.card) { m.castShadow = !o.userData.noCast && m !== floor; m.receiveShadow = true; } });
  return {scene, rig, kid, mom, barrel: pen.barrel, cap: pen.cap, hole: pen.hole, lamp, coffee, dust};
};

// ---------------- per frame ----------------
/** card point (design units) -> world */
const cardPt = (m: THREE.Object3D, x: number, y: number, fwd = .02) => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize(), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  return {p: m.position.clone().addScaledVector(R, (x - 300) / 600 * sc.x).addScaledVector(U, (975 - y) / 1000 * sc.y).addScaledVector(F, fwd), R, U, F}; };

/** what the kid is doing at t */
const kidState = (t: number) => {
  if (COLD(t)) return {ph: 'chew' as const, k: 1};
  if (t < T.rw + RW) return {ph: 'rewind' as const, k: 1 - smooth((t - T.rw) / RW)};
  if (t < T.steal) return {ph: 'sit' as const, k: 0};
  if (t < T.steal + .35) return {ph: 'grab' as const, k: (t - T.steal) / .35};
  if (t < T.swallow) return {ph: 'chew' as const, k: ss(T.steal + .35, T.chew, t)};
  if (t < T.l5 + .2) return {ph: 'choke' as const, k: 0};
  if (t < T.out + .1) return {ph: 'help' as const, k: 0};
  if (t < T.life - .3) return {ph: 'fine' as const, k: 0};
  return {ph: 'again' as const, k: ss(T.life - .3, T.life + .3, t)};
};

const setCast = (w: World, t: number) => {
  const {kid, mom} = w, s = kidState(t);
  // ---- x-ray + face ----
  const xa = ss(T.l3, T.l3 + .35, t) * (1 - ss(T.l5, T.l5 + .4, t));
  const hole = t < T.l4 + RW2 / 2 ? 0 : 1;                 // L03 shows the SOLID cap; after the rewind, the real one
  const flow = t < T.plug ? 1 : t < T.l4 + RW2 / 2 ? 1 - ss(T.plug, T.plug + .4, t) : ss(T.air - .2, T.air + .2, t);
  const capIn = clamp01((t - T.swallow) / .3);
  const blueF = t > T.plug && t < T.l4 + RW2 / 2 ? ss(T.plug, T.noair, t) : t >= T.l4 + RW2 / 2 ? 1 - ss(T.air, T.through + .3, t) : 0;
  const fx: XrayFx = {a: xa, hole, flow, t, capY: capIn, cap: t > T.swallow && t < T.out};
  let ex: Expr = 'neutral', o: Partial<FrontOpts> = {mode: 'sit'}, lift = 0;
  const jit = Math.abs(Math.sin(t * 11));
  switch (s.ph) {
    case 'chew': ex = COLD(t) && t > T.save - .2 ? 'grin' : 'smile_closed'; o = {mode: 'sit', armPose: toMouth(s.k, jit), talk: .25 * jit}; break;
    case 'rewind': ex = 'smile_closed'; o = {mode: 'sit', armPose: toMouth(s.k)}; break;
    case 'sit': ex = 'neutral'; o = {mode: 'sit', armPose: handsOnTable, look: .3}; break;
    case 'grab': ex = 'grin'; o = {mode: 'sit', armPose: reach(Math.sin(Math.PI * s.k))}; break;
    case 'choke': { const pre = t < T.swallow + .5; ex = pre ? 'shock' : t < T.l4 + RW2 / 2 && t > T.plug ? 'strain' : 'pained';
      o = {mode: 'sit', armPose: clutch(ss(T.swallow + .1, T.swallow + .5, t))}; lift = pre ? .03 * Math.sin(Math.PI * clamp01((t - T.swallow) / .3)) : 0; break; }
    case 'help': { const sq = t > T.out - .25 ? Math.sin(Math.PI * clamp01((t - T.out + .25) / .35)) : 0; ex = sq > .1 ? 'shock' : 'pained'; o = {mode: 'sit', armPose: clutch(1)}; lift = .07 * sq; break; }
    case 'fine': ex = t < T.out + .6 ? 'relief_open' : 'grin'; o = {mode: 'sit', armPose: handsOnTable}; break;
    case 'again': ex = 'smile_closed'; o = {mode: 'sit', armPose: s.k < .5 ? reach(Math.sin(Math.PI * s.k)) : toMouth((s.k - .5) * 2, jit), talk: .2 * jit}; break;
  }
  kid.k.mesh.position.copy(KID0).add(V(0, lift, 0));
  act(kid, t, ex, o, KID_C(fx, blueF));
  // ---- Mom: runs in on L05, Heimlich from behind ----
  const mk = ss(T.l5 - .1, T.help - .1, t), here = t > T.l5 - .2;
  mom.k.mesh.visible = here; mom.k.mesh.position.copy(MOM_FROM).lerp(MOM_AT, mk);
  const sq = t > T.out - .25 && t < T.out + .1 ? Math.sin(Math.PI * clamp01((t - T.out + .25) / .35)) : 0;
  if (here) act(mom, t, mk < .95 ? 'nervous' : sq > .1 ? 'strain' : t > T.out + .3 ? 'relief_open' : 'stern',
    mk < .95 ? {mode: 'march', phase: t * 9, look: -.6} : {armPose: hug(ss(T.help - .1, T.help + .2, t), sq), look: -.2});
};

/** the pen + cap: on your papers, in his hand, in his mouth, the cap popping off, swallowed, shot into your coffee */
const setPen = (w: World, t: number, cam: THREE.Vector3) => {
  const km = w.kid.k.mesh, s = kidState(t);
  const hand = cardPt(km, KIDC.hand[0], KIDC.hand[1], .04), mouth = cardPt(km, KIDC.mouth[0], KIDC.mouth[1], .03);
  // axis = writing tip -> back end. The cap sits on the tip end; its nose (the hole) is .012*PS beyond the tip.
  const NOSE = .012 * PS, jit = .005 * Math.sin(t * 22);
  // SHOW: held up in front of his face, the cap pointing at you (the hole faces the camera)
  const showAxis = hand.F.clone().multiplyScalar(-.95).addScaledVector(hand.U, -.2).addScaledVector(hand.R, .24).normalize();
  const SHOW = {tip: mouth.p.clone().addScaledVector(mouth.F, .26).addScaledVector(mouth.U, -.015).addScaledVector(showAxis, NOSE), axis: showAxis};
  // CHEW: the cap's nose between his teeth, the pen sticking out toward you, down and to his side, like a cigar
  const chewAxis = hand.F.clone().multiplyScalar(.75).addScaledVector(hand.U, -.38).addScaledVector(hand.R, .5).normalize();
  const capIn = mouth.p.clone().addScaledVector(mouth.F, -.012).addScaledVector(mouth.U, jit);       // where the nose sits
  const M = {tip: capIn.clone().addScaledVector(chewAxis, NOSE), axis: chewAxis};
  const H = {tip: hand.p.clone().addScaledVector(hand.U, .03).addScaledVector(chewAxis, -PL * .55), axis: chewAxis};
  let tip = PEN_TABLE.tip.clone(), axis = PEN_TABLE.axis.clone();
  const mix = (a: {tip: THREE.Vector3; axis: THREE.Vector3}, b: {tip: THREE.Vector3; axis: THREE.Vector3}, k: number) => { tip = a.tip.clone().lerp(b.tip, k); axis = a.axis.clone().lerp(b.axis, k).normalize(); };
  // the cap comes off: he pulls the pen away and the cap stays in his teeth (T.slip), then it's gulped down (T.swallow)
  const pull = ss(T.slip, T.slip + .25, t);
  switch (s.ph) {
    case 'chew': if (COLD(t)) mix(SHOW, M, ss(T.save - .25, T.save + .2, t)); else mix(H, M, s.k);
      if (!COLD(t) && pull > 0) tip.addScaledVector(axis, .12 * pull).addScaledVector(V(0, -1, 0), .03 * pull); break;
    case 'rewind': mix(PEN_TABLE, M, s.k); break;
    case 'sit': break;
    case 'grab': { const a = PEN_TABLE.tip.clone().add(V(0, .12 * Math.sin(Math.PI * s.k), 0)); mix({tip: a, axis: PEN_TABLE.axis}, H, smooth(s.k)); break; }
    default: { // after the swallow he stares at the capless pen, then drops it on his side of the table; picks it up again at the end
      const held = {tip: M.tip.clone().addScaledVector(chewAxis, .12).add(V(0, -.03, 0)), axis: chewAxis};
      const dk = ss(T.swallow + .35, T.swallow + .65, t); mix(held, PEN_KID, dk); if (dk > 0 && dk < 1) tip.y += .06 * Math.sin(Math.PI * dk);
      if (s.ph === 'again') { const g = s.k; if (g < .5) mix(PEN_KID, H, smooth(g * 2)); else mix(H, M, smooth((g - .5) * 2)); } }
  }
  orient(w.barrel, tip, axis);
  // the cap: on the pen; after T.slip it stays in his teeth; gulped at T.swallow (slides in, gone); shot out into your coffee
  const capAt = (nose: THREE.Vector3, a: THREE.Vector3) => orient(w.cap, nose, a);
  w.cap.visible = true; w.cap.scale.setScalar(1);
  const capOnPen = () => capAt(tip.clone().addScaledVector(axis, -NOSE), axis);
  if (COLD(t) || s.ph === 'rewind' || s.ph === 'sit' || s.ph === 'grab' || t < T.slip) capOnPen();
  else if (t < T.swallow) capAt(capIn, chewAxis);
  else if (t < T.swallow + .22) { const k = (t - T.swallow) / .22; capAt(capIn.clone().addScaledVector(chewAxis, -CAPL * 1.1 * k), chewAxis); }
  else if (t < T.out) w.cap.visible = false;
  else if (t < T.out + FLY) { const k = (t - T.out) / FLY, a = mouth.p.clone(), b = MUG.clone().add(V(0, .09, 0)), p = a.lerp(b, k).add(V(0, .35 * Math.sin(Math.PI * k), 0));
    orient(w.cap, p, V(Math.sin(t * 25), Math.cos(t * 25), .3).normalize()); }
  else w.cap.visible = false;
  // the hole is gone while L03 shows the solid cap (it's in his windpipe then, but keep it consistent)
  w.hole.visible = !(t > T.l3 && t < T.l4 + RW2 / 2);
  // coffee splash
  const P: Puff[] = []; burst(P, t, T.out + FLY, 700, 10, MUG.clone().add(V(0, .1, 0)), {size: .035, spread: .08, rise: .35, life: .5});
  w.dust.set(P, cam, FOG0, 1);
  (w.coffee.material as THREE.MeshStandardMaterial).color.set(t > T.out + FLY && t < T.out + FLY + .4 ? '#5a3a22' : '#3b2112');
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

const IDS = ['window-large1', 'curtains-double', 'kitchen-2drawers', 'kitchen-sink', 'kitchen-3drawers', 'kitchen-oven', 'kitchen-1drawers', 'kitchen-fridge', 'kitchen-cabinetsmall',
  'houseplant-8', 'houseplant-3', 'houseplant-2', 'light-ceiling2', 'carpet-round', 'door-2', 'table-roundsmall', 'chair-1', 'plate-2'].map(id => [id, `ultimate-house-interior/${id}`] as [string, string])
  .concat([['book-5', 'fantasy-props-megakit/book-5']]);
let LIB: Record<string, THREE.Object3D> = {};
export type DebugCam = {t: number; p: number[]; l: number[]; fov: number};
export const PenShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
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
      R.w = buildWorld(R.renderer, st.env, LIB); R.camera = new THREE.PerspectiveCamera(40, width / height, .01, 200); R.camera.layers.enable(NOINK);
      const {composer, lens} = makePost(R.renderer, R.w.scene, R.camera, width, height); R.composer = composer; R.lens = lens; }
    const w = R.w!, camera = R.camera!;
    const c = cam ? keyWorld(K(t, cam.p, cam.l, cam.fov)) : camAt(t), shake = cam ? 0 : shakeAt(t);
    const dist = c.p.distanceTo(c.l); c.l.add(V(Math.sin(t * 71) * shake * dist, Math.sin(t * 53 + 1) * shake * dist, 0));
    camera.fov = c.fov; camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.l); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const sun = w.rig.sun; sun.target.position.set(0, .8, -.5);
    setCast(w, t); w.scene.updateMatrixWorld(true); faceCards(w.scene, camera); w.scene.updateMatrixWorld(true);
    setPen(w, t, c.p);
    R.lens!.focus = dist; R.lens!.cInf = dist < .6 ? 7 : 3.0 * (1 - ss(2, 5, dist));
    R.composer!.render();
  }, [frame, width, height, st, cam]);
  const t = frame / FPS, cap = captionAt(t), sc = width / 1080, rew = Math.max(rew1(t), rew2(t));
  return <AbsoluteFill style={{background: '#000'}}>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block', filter: rew > .01 ? `saturate(${(1 - .5 * rew).toFixed(2)}) contrast(${(1 + .2 * rew).toFixed(2)})` : undefined}} />
    {rew > .01 && <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.08) 0 3px, rgba(0,0,0,0) 3px 9px)', opacity: rew}} />}
    {rew > .01 && <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'flex-start', padding: `${90 * sc}px ${70 * sc}px`}}>
      <div style={{fontFamily: 'LilitaOneLocal, Arial Black, sans-serif', fontSize: 90 * sc, color: '#fff', opacity: rew, WebkitTextStroke: `${10 * sc}px #111`, paintOrder: 'stroke fill'}}>◀◀</div></AbsoluteFill>}
    {cap && <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '29%'}}>
      <div style={{fontFamily: 'LilitaOneLocal, Arial Black, sans-serif', fontSize: 104 * sc, color: '#fff', WebkitTextStroke: `${14 * sc}px #111`, paintOrder: 'stroke fill',
        letterSpacing: 1 * sc, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 ${6 * sc}px 0 rgba(0,0,0,.35)`}}>{cap}</div></AbsoluteFill>}
  </AbsoluteFill>;
};
