// Grease fire (script v2, owner-approved 2026-12-07). ONE home kitchen at night. A pan of oil is on fire; the cook throws a
// cup of water: slow-motion fireball to the ceiling. Rewind: the water hangs in the air; the camera dives to the pan and
// the world turns into a blueprint (Blueprint.tsx): water sinks under the oil, flashes to steam (x1,700), the steam blasts
// the burning oil into a mist that all ignites; back out into the kitchen as the fireball erupts. Rewind again: heat off,
// lid on, the flames choke out.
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
import {GUY, GUY_C, GUYC} from './cast';
import {fireball, gasRing, loadAtlas, makeSprites, panFire, wisps, type Spr, type Sprites} from './fire';
import {Blueprint} from './Blueprint';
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
export const GF_FRAMES = Math.ceil(END * FPS);
export const T = {
  water1: ev('L01', 6),
  watch: ev('L02', 0), cup: ev('L02', 2), hit: ev('L02', 7) - .22, explodes: ev('L02', 7),
  rw1: ev('L03', 0) - .1,
  bpIn: ev('L03', 2) - .3, heavier: ev('L03', 4), oil3: ev('L03', 6), sinks: ev('L03', 9), bottom: ev('L03', 13),
  l4: ev('L04', 0), six: ev('L04', 4), degrees: ev('L04', 6), boils: ev('L04', 10), steam4: ev('L04', 12), seventeen: ev('L04', 14), bigger: ev('L04', 17),
  l5: ev('L05', 0), blasts: ev('L05', 2), rips: ev('L05', 5), mist: ev('L05', 11), droplets: ev('L05', 14), all: ev('L05', 17), ctch: ev('L05', 18), once: ev('L05', 21),
  rw2: ev('L06', 0) - .1, turn: ev('L06', 1), off: ev('L06', 2), heat: ev('L06', 4), and6: ev('L06', 5), slide: ev('L06', 6), lid: ev('L06', 8), on6: ev('L06', 9),
  noair: ev('L06', 10), nofire: ev('L06', 12),
  l7: ev('L07', 0), leave: ev('L07', 1), cools: ev('L07', 6),
};
const RW = .5;
export const rew1 = (t: number) => t >= T.rw1 && t < T.rw1 + RW ? 1 - Math.abs((t - T.rw1) / RW - .5) * 2 : 0;
export const rew2 = (t: number) => t >= T.rw2 && t < T.rw2 + RW ? 1 - Math.abs((t - T.rw2) / RW - .5) * 2 : 0;
/** blueprint visibility */
export const bpAt = (t: number) => ss(T.bpIn, T.bpIn + .45, t) * (1 - ss(T.ctch - .1, T.ctch + .25, t));
const THROW = .5, FLIGHT = .3;          // wind-up + swing, then the water's flight into the pan
const SLOW = .38;                        // slow-motion speed of the fireball
const slowE = (d: number) => d < .1 ? d : .1 + (d - .1) * SLOW;
/** "story time": the clock of the live action (the throw/fireball timeline), rewound and frozen by the edit */
const sTime = (t: number) => {
  const frozen = T.hit - .12;                       // the water hangs above the pan
  if (t < T.rw1) return t;
  if (t < T.rw1 + RW) return lerp(T.rw1, frozen, smooth((t - T.rw1) / RW));
  if (t < T.ctch) return frozen;
  const s2 = T.hit + .1 + (t - T.ctch);             // the fireball again, coming out of the blueprint
  if (t < T.rw2) return s2;
  const pre = T.hit - THROW - FLIGHT - .2;          // rewound to before the throw: glass in hand, the pan burning
  if (t < T.rw2 + RW) return lerp(T.hit + .1 + (T.rw2 - T.ctch), pre, smooth((t - T.rw2) / RW));
  return pre;
};
const FIX = (t: number) => t >= T.rw2 + RW;

// ---------------- the set ----------------
const COUNTER_Y = .894;
const STOVE_Z = -3.4 + .31, STOVE_FRONT = STOVE_Z + .31;
const PAN = V(-.13, COUNTER_Y + .012, STOVE_Z + .16);        // pan base centre (on the front-left grate)
const PAN_R = .13, PAN_H = .05, OIL = V(PAN.x, PAN.y + .014, PAN.z);
const KNOB = V(-.19, .8, STOVE_FRONT + .02);
const GUY0 = V(-.76, 0, -2.52);
const LID0 = V(-.47, COUNTER_Y, -2.98);
const GLASS_DOWN = V(-1.0, COUNTER_Y, -3.12);
const CEIL = 2.6;
const ALARM = V(-.35, CEIL - .02, -2.25);
const FOG0 = new THREE.Fog('#000', 100, 200);

// ---------------- camera ----------------
type Key = {t: number; p: number[]; l: number[]; fov: number; thru?: boolean};
const K = (t: number, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, p, l, fov, ...o});
const P = (dx: number, dy: number, dz: number) => [PAN.x + dx, PAN.y + dy, PAN.z + dz];
const WIDE_P = [.32, 1.34, -.62], WIDE_L = [-.22, 1.6, -2.95];
const KEYS: Key[] = [
  // L01: frame 0 inside the flames; ease back to show the pan, the stove, and the cook lifting the glass
  K(0, P(.1, .26, .72), P(0, .2, 0), 40),
  K(T.water1 - .3, P(.42, .4, 1.25), P(-.2, .16, 0), 46, {thru: true}),
  // L02: medium on the cook as he winds up; wide (floor to ceiling) for the fireball
  K(T.cup, [-.04, 1.5, -.62], [-.4, 1.2, -2.85], 50),
  K(T.hit + .15, WIDE_P, WIDE_L, 56),
  K(T.rw1, [.34, 1.32, -.55], [-.22, 1.64, -2.95], 58),
  // L03: (rewind) the water hangs above the pan; dive down to a side view of the pan -> blueprint
  K(T.rw1 + RW + .05, [-.02, 1.45, -.85], [-.38, 1.12, -2.9], 48),
  K(T.bpIn + .2, P(0, .035, .62), P(0, .03, 0), 32),
  K(T.ctch - .05, P(0, .036, .58), P(0, .03, 0), 32),
  // L05 end: out of the blueprint, pull back to see the fireball hit the ceiling
  K(T.ctch + 1.0, WIDE_P, WIDE_L, 57),
  K(T.rw2, [.36, 1.3, -.5], [-.22, 1.66, -2.95], 59),
  // L06: (rewind) the burning pan; down to the knob; the lid slides on
  K(T.rw2 + RW + .05, [-.02, 1.45, -.85], [-.38, 1.12, -2.9], 48),
  K(T.heat + .1, [.02, 1.12, -2.08], [-.2, .86, -2.82], 42),
  K(T.on6 + .2, [.06, 1.3, -2.0], [-.16, .98, -2.92], 42),
  K(T.nofire + .3, [.08, 1.27, -1.92], [-.15, .98, -2.93], 40),
  // L07: ease out to the cook leaning on the counter
  K(END, [-.1, 1.45, -1.2], [-.38, 1.08, -2.9], 50),
];
type Run = {a: number; b: number};
const RUNS: Run[] = (() => { const r: Run[] = []; let a = 0; for (let i = 1; i < KEYS.length; i++) if (!KEYS[i].thru) { r.push({a, b: i}); a = i; } return r; })();
const KICKS: [number, number, number][] = [[T.hit + .05, .7, .022], [T.ctch, .7, .02]];
const shakeAt = (t: number) => KICKS.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0);

// ---------------- textures ----------------
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** checkerboard floor tiles (cream + sage) with grout and wear */
const floorTex = (bump = false) => canvasTex(1024, 1024, g => { const n = 8, s = 1024 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = rnd(i * 9 + j, 1);
    g.fillStyle = bump ? `rgb(${190 + 20 * v},${190 + 20 * v},${190 + 20 * v})` : (i + j) % 2 ? `hsl(${150 + 6 * v},${18 + 6 * v}%,${46 + 5 * v}%)` : `hsl(${42 + 5 * v},${40 + 8 * v}%,${86 + 4 * v}%)`;
    g.fillRect(i * s, j * s, s, s);
    if (!bump) for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(0,0,0,${.035 * rnd(k, i + j * 7)})`; g.fillRect(i * s + s * rnd(k, 2 + i), j * s + s * rnd(k, 3 + j), 3 + 6 * rnd(k, 4), 2); } }
  g.fillStyle = bump ? '#303030' : 'rgba(70,64,56,.9)'; for (let i = 0; i <= n; i++) { g.fillRect(i * s - 3, 0, 6, 1024); g.fillRect(0, i * s - 3, 1024, 6); } }, !bump);
/** white subway tiles (backsplash) */
const tileTex = (bump = false) => canvasTex(512, 512, g => { g.fillStyle = bump ? '#202020' : '#b9b4aa'; g.fillRect(0, 0, 512, 512); const w = 128, h = 64;
  for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { const x = c * w + (r % 2) * 64, v = rnd(r * 9 + c, 1);
    if (bump) { const gr = g.createLinearGradient(0, r * h, 0, r * h + h); gr.addColorStop(0, '#9a9a9a'); gr.addColorStop(.15, '#e0e0e0'); gr.addColorStop(.85, '#e0e0e0'); gr.addColorStop(1, '#9a9a9a'); g.fillStyle = gr; }
    else g.fillStyle = `hsl(${40 + 10 * v},${12 + 6 * v}%,${92 + 4 * v}%)`;
    g.fillRect(x + 3, r * h + 3, w - 6, h - 6); } });
/** warm painted plaster */
const wallTex = () => canvasTex(512, 512, g => { g.fillStyle = '#d9b98a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd(i, 3) > .5 ? 255 : 0},${rnd(i, 3) > .5 ? 240 : 0},${rnd(i, 3) > .5 ? 220 : 0},${.04 * rnd(i, 5)})`; g.fillRect(512 * rnd(i, 6), 512 * rnd(i, 7), 3, 3); } });
/** a night sky for the window */
const nightTex = () => canvasTex(256, 256, g => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0b1230'); gr.addColorStop(.75, '#1d2b5a'); gr.addColorStop(1, '#3b3b5e'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,240,${.3 + .7 * rnd(i, 2)})`; g.fillRect(256 * rnd(i, 3), 180 * rnd(i, 4), 1.5, 1.5); }
  g.fillStyle = '#f4f0dc'; g.beginPath(); g.arc(190, 60, 18, 0, 6.3); g.fill(); g.fillStyle = '#1a2552'; g.beginPath(); g.arc(198, 55, 16, 0, 6.3); g.fill();
  g.fillStyle = '#0d1424'; for (let i = 0; i < 9; i++) { const x = i * 30 + 10 * rnd(i, 7), h = 30 + 50 * rnd(i, 8); g.fillRect(x, 256 - h, 26, h); g.fillStyle = 'rgba(255,214,120,.8)'; for (let k = 0; k < 4; k++) if (rnd(i * 4 + k, 9) > .5) g.fillRect(x + 5 + 10 * (k % 2), 256 - h + 8 + 14 * Math.floor(k / 2), 5, 6); g.fillStyle = '#0d1424'; } });
/** brushed stainless */
const steelTex = () => canvasTex(256, 256, g => { g.fillStyle = '#9da2a8'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${.06 * rnd(i, 1)})`; g.fillRect(0, 256 * rnd(i, 2), 256, 1); g.fillStyle = `rgba(0,0,0,${.05 * rnd(i, 3)})`; g.fillRect(0, 256 * rnd(i, 4), 256, 1); } });
/** wood grain (cutting board, shelf) */
const woodTex = () => canvasTex(256, 256, g => { g.fillStyle = '#b07a46'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(90,50,20,${.15 + .2 * rnd(i, 1)})`; g.lineWidth = 1 + 2 * rnd(i, 2); const y = 256 * rnd(i, 3); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 8 * (rnd(i, 4) - .5), 170, y - 8 * (rnd(i, 5) - .5), 256, y); g.stroke(); } });
/** a phone screen (a recipe video) */
const phoneTex = () => canvasTex(128, 256, g => { g.fillStyle = '#111'; g.fillRect(0, 0, 128, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ff9a3c'); gr.addColorStop(1, '#c4322a'); g.fillStyle = gr; g.fillRect(8, 30, 112, 70);
  g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) g.fillRect(10, 112 + i * 18, 60 + 40 * rnd(i, 1), 7); g.beginPath(); g.moveTo(54, 52); g.lineTo(54, 78); g.lineTo(76, 65); g.fill(); });

// ---------------- props ----------------
const lathe = (pts: number[][], seg = 40) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const makeStove = () => {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({map: steelTex(), color: '#d6d9de', metalness: .75, roughness: .32});
  const black = new THREE.MeshStandardMaterial({color: '#141416', roughness: .12, metalness: .2}), iron = new THREE.MeshStandardMaterial({color: '#1c1c1e', roughness: .7, metalness: .4});
  const w = .556, d = .6, h = COUNTER_Y - .02;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steel); body.position.y = h / 2; g.add(body);
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, .02, d), black); top.position.y = h + .01; g.add(top);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, .12, .05), steel); back.position.set(0, h + .08, -d / 2 + .025); g.add(back);
  // oven door: glass window + handle, a control strip with 4 knobs
  const door = new THREE.Mesh(new THREE.BoxGeometry(w - .04, .5, .012), steel); door.position.set(0, .38, d / 2 + .006); g.add(door);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(w - .14, .26), new THREE.MeshStandardMaterial({color: '#0b0b0d', roughness: .05, metalness: .3})); win.position.set(0, .4, d / 2 + .013); g.add(win);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, w - .1, 12), steel); hb.rotation.z = Math.PI / 2; hb.position.set(0, .66, d / 2 + .04); g.add(hb);
  for (const x of [-(w - .1) / 2, (w - .1) / 2]) { const st = new THREE.Mesh(new THREE.BoxGeometry(.015, .015, .035), steel); st.position.set(x, .66, d / 2 + .02); g.add(st); }
  const strip = new THREE.Mesh(new THREE.BoxGeometry(w, .1, .012), black); strip.position.set(0, .8, d / 2 + .006); g.add(strip);
  const knobs: THREE.Group[] = [];
  for (const x of [-.19, -.07, .07, .19]) { const k = new THREE.Group(); const kb = new THREE.Mesh(new THREE.CylinderGeometry(.02, .022, .025, 20), steel); kb.rotation.x = Math.PI / 2; kb.position.z = .0125; k.add(kb);
    const mark = new THREE.Mesh(new THREE.BoxGeometry(.004, .016, .003), new THREE.MeshBasicMaterial({color: '#e8572a'})); mark.position.set(0, .01, .026); k.add(mark);
    k.position.set(x, .8, d / 2 + .012); g.add(k); knobs.push(k); }
  // four gas burners with cast-iron grates
  for (const [x, z, r] of [[-.13, .16, .075], [.13, .16, .06], [-.13, -.13, .06], [.13, -.13, .075]]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * .5, r * .55, .012, 24), iron); cap.position.set(x, h + .026, z); g.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.45, .005, 6, 28), iron); ring.rotation.x = Math.PI / 2; ring.position.set(x, h + .038, z); g.add(ring);
    for (let i = 0; i < 4; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(r * 1.4, .008, .008), iron); const a = i * Math.PI / 2 + Math.PI / 4;
      bar.position.set(x + Math.cos(a) * r * .9, h + .036, z + Math.sin(a) * r * .9); bar.rotation.y = -a; g.add(bar); } }
  g.position.set(0, 0, STOVE_Z);
  return {g, knob: knobs[0]};
};
const makePan = () => {
  const g = new THREE.Group(), out = new THREE.MeshStandardMaterial({color: '#2b2b30', roughness: .38, metalness: .55, side: THREE.DoubleSide});
  g.add(new THREE.Mesh(lathe([[0, 0], [PAN_R * .82, 0], [PAN_R * .9, .004], [PAN_R * .97, PAN_H * .5], [PAN_R, PAN_H], [PAN_R * .97, PAN_H], [PAN_R * .94, PAN_H * .55], [PAN_R * .86, .008], [0, .008]]), out));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(PAN_R * .985, .003, 6, 40), new THREE.MeshStandardMaterial({color: '#8a8d92', metalness: .8, roughness: .3})); rim.rotation.x = Math.PI / 2; rim.position.y = PAN_H; g.add(rim);
  // handle toward the front-left (toward the cook)
  const hm = new THREE.MeshStandardMaterial({color: '#151517', roughness: .6}); const hd = V(-.62, 0, .78).normalize();
  const handle = new THREE.Mesh(new THREE.BoxGeometry(.022, .014, .2), hm); handle.position.set(hd.x * (PAN_R + .1), PAN_H * .85 + .012, hd.z * (PAN_R + .1)); handle.rotation.y = Math.atan2(hd.x, hd.z); handle.rotation.x = -.18; g.add(handle);
  const oil = new THREE.Mesh(new THREE.CircleGeometry(PAN_R * .9, 40), new THREE.MeshStandardMaterial({color: '#c98a1e', roughness: .04, metalness: .1, emissive: '#ff6a10', emissiveIntensity: 0}));
  oil.rotation.x = -Math.PI / 2; oil.position.y = OIL.y - PAN.y; g.add(oil);
  g.position.copy(PAN);
  return {g, oil};
};
const makeLid = () => { const g = new THREE.Group();
  const glass = new THREE.Mesh(lathe([[0, .035], [PAN_R * .4, .03], [PAN_R * .8, .016], [PAN_R * 1.02, 0]], 40), new THREE.MeshPhysicalMaterial({color: '#cfd8dc', roughness: .05, metalness: 0, transparent: true, opacity: .45, clearcoat: 1, side: THREE.DoubleSide}));
  g.add(glass);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(PAN_R * 1.02, .005, 8, 40), new THREE.MeshStandardMaterial({color: '#b9bcc0', metalness: .85, roughness: .25})); rim.rotation.x = Math.PI / 2; g.add(rim);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(.012, .016, .022, 16), new THREE.MeshStandardMaterial({color: '#151517', roughness: .5})); knob.position.y = .045; g.add(knob);
  return g; };
const makeGlass = () => { const g = new THREE.Group();
  g.add(new THREE.Mesh(lathe([[0, 0], [.032, 0], [.036, .11], [.034, .11], [.03, .004], [0, .004]], 28), new THREE.MeshPhysicalMaterial({color: '#e8f2f6', roughness: .04, transparent: true, opacity: .32, clearcoat: 1, side: THREE.DoubleSide})));
  const water = new THREE.Mesh(new THREE.CylinderGeometry(.033, .03, .075, 24), new THREE.MeshStandardMaterial({color: '#9fd4ff', roughness: .05, transparent: true, opacity: .6})); water.position.y = .042; g.add(water);
  return {g, water}; };

// ---------------- cast ----------------
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; cur?: Expr; from?: Expr; at: number};
const blinkAt = (t: number) => (t % 3.4) < .12;
const act = (a: Actor, t: number, expr: Expr, opts: Partial<FrontOpts> = {}) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .08 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, costume: a.c, ...opts, look})); };
type ArmFn = NonNullable<FrontOpts['armPose']>;
const R1 = (f: (S: [number, number], g: Parameters<ArmFn>[2]) => [number, number][]): ArmFn => (side, S, g) => side === 1 ? f(S as [number, number], g) : null;
/** glass held low at his side, then raised to the chest (k) */
const holdGlass = (k: number) => R1((S, g) => [S, [S[0] + lerp(12, 28, k) * g.u, S[1] + lerp(.34, .34, k) * g.HH], [S[0] + lerp(18, 44, k) * g.u, S[1] + lerp(.66, .3, k) * g.HH]]);
/** the throw: cock back (0..0.4), then swing out toward the pan (0.4..1) */
const throwArm = (k: number) => R1((S, g) => { const a = smooth(k / .4), b = smooth((k - .4) / .6);
  const hx = lerp(lerp(44, 24, a), 112, b), hy = lerp(lerp(.3, .12, a), .26, b); return [S, [S[0] + lerp(28, 62, b) * g.u, S[1] + lerp(.34, .2, b) * g.HH], [S[0] + hx * g.u, S[1] + hy * g.HH]]; });
/** both arms up in front of the face */
const shield = (k: number): ArmFn => (side, S, g) => [S, [S[0] + side * lerp(22, 30, k) * g.u, S[1] + lerp(.34, .32, k) * g.HH], [lerp(S[0] + side * 20 * g.u, g.tcx + side * 16 * g.u, k), lerp(S[1] + .62 * g.HH, g.chin - .3 * g.HH, k)]];
const reachDown = (k: number) => R1((S, g) => [S, [S[0] + lerp(14, 40, k) * g.u, S[1] + .36 * g.HH], [S[0] + lerp(20, 92, k) * g.u, S[1] + lerp(.66, .7, k) * g.HH]]);
const carry = (x: number, y: number) => R1((S, g) => [S, [S[0] + lerp(30, 60, x) * g.u, S[1] + .3 * g.HH], [S[0] + lerp(50, 110, x) * g.u, S[1] + lerp(.62, .22, y) * g.HH]]);
const lean: ArmFn = (side, S, g) => [S, [S[0] + side * 30 * g.u, S[1] + .36 * g.HH], [S[0] + side * 44 * g.u, S[1] + .72 * g.HH]];

// ---------------- world ----------------
type World = {scene: THREE.Scene; rig: Rig; guy: Actor; knob: THREE.Group; oil: THREE.Mesh; lid: THREE.Group; glass: THREE.Group; gWater: THREE.Mesh; water: THREE.Group;
  add: Sprites; norm: Sprites; fireL: THREE.PointLight; ballL: THREE.PointLight; alarmLed: THREE.MeshBasicMaterial; hood: THREE.SpotLight};

const buildWorld = (renderer: THREE.WebGLRenderer, env: THREE.DataTexture, LIB: Record<string, THREE.Object3D>, atlas: THREE.Texture): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env, {night: true});
  scene.fog = null; scene.background = new THREE.Color('#0d0d14');
  const lib = (id: string, x: number, y: number, z: number, ry = 0, s = .55) => { if (!LIB[id]) return null; const o = place(LIB, id, x, y, z, ry, s); scene.add(o); return o; };

  // ---- room: x -2.4..2.4, z -3.4..1.2, 2.6 high ----
  const fm = floorTex(), fb = floorTex(true); for (const t of [fm, fb]) t.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.6), new THREE.MeshStandardMaterial({map: fm, bumpMap: fb, bumpScale: .8, roughness: .3}));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -1.1; floor.receiveShadow = true; scene.add(floor);
  const wt = wallTex(); wt.repeat.set(3, 2); const wallM = new THREE.MeshStandardMaterial({map: wt, roughness: .9});
  const wall = (w: number, x: number, z: number, ry: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, CEIL), wallM); m.position.set(x, CEIL / 2, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); };
  wall(4.8, 0, -3.4, 0); wall(4.6, -2.4, -1.1, Math.PI / 2); wall(4.6, 2.4, -1.1, -Math.PI / 2); wall(4.8, 0, 1.2, Math.PI);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.6), new THREE.MeshStandardMaterial({color: '#efe8dc', roughness: 1})); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, CEIL, -1.1); ceil.receiveShadow = true; scene.add(ceil);
  // subway-tile backsplash between the counter and the upper cabinets
  const tt = tileTex(), tb = tileTex(true); for (const t of [tt, tb]) t.repeat.set(9, 2.6);
  const bs = new THREE.Mesh(new THREE.PlaneGeometry(4.0, .62), new THREE.MeshStandardMaterial({map: tt, bumpMap: tb, bumpScale: .6, roughness: .18})); bs.position.set(-.2, COUNTER_Y + .31, -3.395); bs.receiveShadow = true; scene.add(bs);
  // window (left wall) with the night outside
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), new THREE.MeshBasicMaterial({map: nightTex(), toneMapped: false})); sky.position.set(-2.47, 1.5, -1.6); sky.rotation.y = Math.PI / 2; sky.layers.set(NOINK); scene.add(sky);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .95), new THREE.MeshBasicMaterial({color: '#000', colorWrite: false})); hole.position.set(-2.395, 1.5, -1.6); hole.rotation.y = Math.PI / 2; hole.renderOrder = -2; scene.add(hole);
  lib('window-large1', -2.39, 1.03, -1.6, Math.PI / 2); lib('curtains-double', -2.25, .35, -1.6, Math.PI / 2, .52);
  // counters along the back wall; the stove in the middle; upper cabinets; the fridge
  const zc = STOVE_Z;
  lib('kitchen-2drawers', -1.668, 0, zc); lib('kitchen-sink', -1.112, 0, zc); lib('kitchen-2drawers', -.556, 0, zc); lib('kitchen-3drawers', .556, 0, zc); lib('kitchen-1drawers', 1.112, 0, zc);
  lib('kitchen-fridge', 1.85, 0, zc - .05, 0, .55);
  for (const x of [-1.668, -1.112, -.556, .556, 1.112]) lib('kitchen-cabinetsmall', x, 1.5, -3.4 + .3);
  const stove = makeStove(); scene.add(stove.g);
  // range hood + chimney
  const hm = new THREE.MeshStandardMaterial({map: steelTex(), color: '#d6d9de', metalness: .75, roughness: .3});
  const hood = new THREE.Mesh(new THREE.BoxGeometry(.6, .12, .5), hm); hood.position.set(0, 1.62, -3.4 + .25); scene.add(hood);
  const hoodSkirt = new THREE.Mesh(new THREE.CylinderGeometry(.18, .3, .22, 4, 1, true), hm); hoodSkirt.rotation.y = Math.PI / 4; hoodSkirt.scale.set(1.3, 1, 1); hoodSkirt.position.set(0, 1.79, -3.4 + .25); scene.add(hoodSkirt);
  const chim = new THREE.Mesh(new THREE.BoxGeometry(.24, CEIL - 1.9, .24), hm); chim.position.set(0, (CEIL + 1.9) / 2, -3.4 + .14); scene.add(chim);
  const hoodLamp = new THREE.Mesh(new THREE.PlaneGeometry(.1, .04), new THREE.MeshBasicMaterial({color: '#ffe7b8'})); hoodLamp.rotation.x = Math.PI / 2; hoodLamp.position.set(-.12, 1.559, -3.12); scene.add(hoodLamp);
  // counter dressing: cutting board with veggies, knife block, oil bottle, paper towels, the phone, salt + pepper, a fruit bowl
  const wood = new THREE.MeshStandardMaterial({map: woodTex(), roughness: .6});
  const board = new THREE.Mesh(new THREE.BoxGeometry(.34, .02, .22), wood); board.position.set(-1.05, COUNTER_Y + .01, -3.05); board.rotation.y = .12; scene.add(board);
  for (let i = 0; i < 9; i++) { const v = new THREE.Mesh(new THREE.SphereGeometry(.012 + .006 * rnd(i, 1), 8, 6), new THREE.MeshStandardMaterial({color: i % 3 ? '#e8742a' : '#5aa040', roughness: .6})); v.scale.y = .6; v.position.set(-1.1 + .1 * rnd(i, 2), COUNTER_Y + .027, -3.08 + .1 * rnd(i, 3)); scene.add(v); }
  const kb = new THREE.Mesh(new THREE.BoxGeometry(.1, .2, .14), wood); kb.position.set(-1.45, COUNTER_Y + .1, -3.22); kb.rotation.x = -.25; scene.add(kb);
  for (let i = 0; i < 4; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .09, 8), new THREE.MeshStandardMaterial({color: '#1a1a1a', roughness: .5})); h.position.set(-1.47 + .02 * i, COUNTER_Y + .24, -3.25 + .01 * i); h.rotation.x = -.25; scene.add(h); }
  const bottle = new THREE.Group(); { const bm = new THREE.MeshPhysicalMaterial({color: '#e8b234', roughness: .05, transparent: true, opacity: .75, clearcoat: 1});
    bottle.add(new THREE.Mesh(lathe([[0, 0], [.03, 0], [.032, .16], [.014, .2], [.012, .24], [0, .24]], 20), bm)); const cap = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .02, 12), new THREE.MeshStandardMaterial({color: '#2f7a3a'})); cap.position.y = .25; bottle.add(cap); }
  bottle.position.set(.36, COUNTER_Y, -3.2); scene.add(bottle);
  const towel = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .26, 20), new THREE.MeshStandardMaterial({color: '#f6f3ec', roughness: .95})); towel.position.set(.72, COUNTER_Y + .13, -3.25); scene.add(towel);
  const phone = new THREE.Mesh(new THREE.BoxGeometry(.075, .008, .15), new THREE.MeshStandardMaterial({color: '#111', roughness: .3})); phone.position.set(-.82, COUNTER_Y + .004, -2.98); phone.rotation.y = .4; scene.add(phone);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.068, .14), new THREE.MeshBasicMaterial({map: phoneTex(), toneMapped: false})); scr.rotation.set(-Math.PI / 2, 0, .4); scr.position.set(-.82, COUNTER_Y + .0085, -2.98); scr.layers.set(NOINK); scene.add(scr);
  for (const [x, c] of [[.48, '#f4f4f0'], [.53, '#2a2a2a']] as const) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.018, .02, .08, 12), new THREE.MeshStandardMaterial({color: c, roughness: .4})); s.position.set(x, COUNTER_Y + .04, -3.05); scene.add(s); }
  lib('houseplant-2', 1.2, COUNTER_Y, -3.15, 0, .6); lib('houseplant-8', -2.0, 0, -2.75, 0, .6);
  lib('table-roundsmall', .9, 0, -.6, 0, .66); lib('chair-1', 1.4, 0, -.5, -Math.PI / 2, .52);
  lib('door-2', 2.38, 0, -2.0, -Math.PI / 2, .52);
  // smoke alarm on the ceiling
  const al = new THREE.Mesh(new THREE.CylinderGeometry(.07, .075, .03, 28), new THREE.MeshStandardMaterial({color: '#f4f2ec', roughness: .6})); al.position.copy(ALARM); scene.add(al);
  const alarmLed = new THREE.MeshBasicMaterial({color: '#401010'}); const led = new THREE.Mesh(new THREE.SphereGeometry(.007, 8, 6), alarmLed); led.position.copy(ALARM).add(V(.03, -.016, .02)); scene.add(led);
  // ---- the pan, the lid, the glass of water, the thrown water ----
  const pan = makePan(); scene.add(pan.g);
  const lid = makeLid(); scene.add(lid);
  const gl = makeGlass(); scene.add(gl.g);
  const water = new THREE.Group(); { const wm = new THREE.MeshStandardMaterial({color: '#bfe3ff', roughness: .03, metalness: .1, transparent: true, opacity: .72, emissive: '#3a6a90', emissiveIntensity: .25});
    const blob = new THREE.Mesh(new THREE.SphereGeometry(.035, 20, 14), wm); blob.name = 'blob'; water.add(blob);
    for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.005 + .007 * rnd(i, 1), 8, 6), wm); d.userData.i = i; water.add(d); } }
  scene.add(water);
  // ---- light: night. Moonlight through the window, the hood lamp, a dim lamp from the hall; the fire is the key ----
  rig.sun.position.set(-8, 5, -1.5); rig.sun.intensity = .55; rig.sun.color.set('#7f98d8'); rig.hemi.intensity = .5; rig.hemi.color.set('#8090c0'); rig.hemi.groundColor.set('#2a2220'); rig.fill.intensity = .15; scene.environmentIntensity = .22;
  const hoodL = new THREE.SpotLight('#ffd9a0', 1.6, 3, .9, .6, 1.5); hoodL.position.set(-.1, 1.55, -3.1); hoodL.target.position.set(-.1, .8, -3.0); hoodL.castShadow = true; hoodL.shadow.mapSize.set(1024, 1024); scene.add(hoodL, hoodL.target);
  const hall = new THREE.PointLight('#ffcf9a', 1.2, 6, 1.6); hall.position.set(1.6, 2.1, .4); scene.add(hall);
  const fireL = new THREE.PointLight('#ff8a2a', 0, 6, 1.6); fireL.castShadow = true; fireL.shadow.mapSize.set(1024, 1024); fireL.shadow.bias = -.003; fireL.shadow.radius = 4; scene.add(fireL);
  const ballL = new THREE.PointLight('#ffa040', 0, 10, 1.3); scene.add(ballL);
  // ---- particles ----
  const norm = makeSprites(atlas, 1600, false, 5), add = makeSprites(atlas, 4000, true, 6); scene.add(norm.mesh, add.mesh);
  // ---- cast ----
  const k = new Card(1.75, 1.2); k.light(); k.mesh.position.copy(GUY0); scene.add(k.mesh);
  const guy: Actor = {k, o: GUY, c: GUY_C, seed: 7, at: -9};
  act(guy, 0, 'neutral'); guy.cur = undefined; guy.from = undefined;
  scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.layers.isEnabled(NOINK) && !o.userData.card && !(m.material as THREE.Material).transparent) { m.castShadow = m !== floor; m.receiveShadow = true; } });
  return {scene, rig, guy, knob: stove.knob, oil: pan.oil, lid, glass: gl.g, gWater: gl.water, water, add, norm, fireL, ballL, alarmLed, hood: hoodL};
};

// ---------------- per frame ----------------
/** card point (design units) -> world */
const cardPt = (m: THREE.Object3D, x: number, y: number, fwd = .02) => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize(), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  return {p: m.position.clone().addScaledVector(R, (x - 300) / 600 * sc.x).addScaledVector(U, (975 - y) / 1000 * sc.y).addScaledVector(F, fwd), R, U, F}; };

/** live-action state from story time s */
const live = (s: number) => {
  const t0 = T.hit - THROW - FLIGHT;                  // the throw starts
  const throwK = clamp01((s - t0) / THROW);            // arm swing
  const flight = s < t0 + THROW ? -1 : clamp01((s - t0 - THROW) / FLIGHT);
  const e = s >= T.hit ? slowE(s - T.hit) : -1;
  return {t0, throwK, flight, e, raise: ss(T.water1 - .1, T.water1 + .35, s)};
};

const setCast = (w: World, t: number) => {
  const s = sTime(t), L = live(s), g = w.guy;
  let ex: Expr = 'nervous', o: Partial<FrontOpts> = {}, back = 0;
  if (!FIX(t)) {
    if (L.e > .05) { const k = ss(0, .25, L.e); ex = 'shock'; o = {armPose: shield(k), look: .4}; back = .12 * k; }
    else if (L.throwK > 0) { ex = 'strain'; o = {armPose: throwArm(L.throwK), look: .6}; }
    else { ex = L.raise > .5 ? 'smile' : 'nervous'; o = {armPose: holdGlass(L.raise), look: .7}; }
  } else {
    const putK = ss(T.rw2 + RW + .1, T.turn - .1, t), reach = ss(T.turn - .15, T.off + .1, t) * (1 - ss(T.heat, T.and6, t));
    const lidK = ss(T.and6 - .1, T.on6, t), done = t > T.on6 + .2;
    if (t > T.l7 - .2) { ex = t > T.leave ? 'relief_open' : 'relief'; o = {armPose: lean, look: .5}; }
    else if (lidK > 0 && !done) { ex = 'strain'; o = {armPose: carry(lidK, Math.sin(Math.PI * lidK) * .6 + lidK * .5), look: .7}; }
    else if (done) { ex = t > T.nofire ? 'relief' : 'nervous'; o = {armPose: carry(1, .5), look: .7}; }
    else if (reach > 0) { ex = 'nervous'; o = {armPose: reachDown(reach), look: .7}; }
    else { ex = 'nervous'; o = {armPose: holdGlass(1 - putK), look: .7}; }
  }
  g.k.mesh.position.copy(GUY0).add(V(-back, 0, -back * .3));
  act(g, t, ex, o);
};

const setProps = (w: World, t: number, cam: THREE.Vector3) => {
  const s = sTime(t), L = live(s), km = w.guy.k.mesh;
  const hand = cardPt(km, GUYC.hand[0], GUYC.hand[1], .06);
  const add: Spr[] = [], norm: Spr[] = [];
  // ---- glass ----
  const fix = FIX(t), putK = fix ? ss(T.rw2 + RW + .1, T.turn - .1, t) : 0;
  const tilt = !fix && L.throwK > .4 ? smooth((L.throwK - .4) / .6) * 1.9 : 0;
  w.glass.position.copy(hand.p).add(V(0, -.05, 0)).lerp(GLASS_DOWN, putK); w.glass.rotation.set(0, 0, -tilt);
  w.gWater.visible = fix || L.flight < 0;
  // ---- the thrown water: a blob + droplets arcing from the glass into the pan ----
  w.water.visible = !fix && L.flight >= 0 && L.flight < 1;
  if (w.water.visible) { const k = L.flight, a = hand.p.clone().add(V(.04, .02, 0)), b = OIL.clone().add(V(0, .01, 0));
    const p = a.clone().lerp(b, k).add(V(0, .16 * Math.sin(Math.PI * k), 0)); w.water.position.copy(p);
    const vel = b.clone().sub(a).add(V(0, .16 * Math.PI * Math.cos(Math.PI * k), 0)).normalize();
    w.water.children.forEach(c => { if (c.name === 'blob') { c.position.set(0, 0, 0); c.quaternion.setFromUnitVectors(V(0, 1, 0), vel); c.scale.set(1, 1.6, 1); return; }
      const i = c.userData.i as number, back = .03 + .12 * rnd(i, 2) * (.3 + k); c.position.copy(vel).multiplyScalar(-back).add(V((rnd(i, 3) - .5) * .05, (rnd(i, 4) - .5) * .05, (rnd(i, 5) - .5) * .05)); }); }
  // ---- fire state ----
  const fixFire = fix ? 1 - ss(T.on6 - .12, T.on6 + .25, t) : 1;
  const flare = !fix && L.e >= 0 ? 1 + .5 * Math.exp(-L.e * 1.2) : 1;
  const on = fixFire;
  panFire(add, t, Math.min(1.4, on * flare), OIL, PAN_R * .88, .52, 0);
  const burner = fix ? 1 - ss(T.off, T.heat + .2, t) : 1;
  gasRing(add, t, burner, V(PAN.x, COUNTER_Y + .002, PAN.z), .052);
  if (!fix && L.e >= 0) fireball(add, norm, L.e, OIL, CEIL, 3);
  // smoke from the burning pan always rising to the hood
  for (let i = 0; i < 26; i++) { const Lf = 2.4 + rnd(i, 1), ph = t / Lf + rnd(i, 2), u = ph - Math.floor(ph), a = rnd(i * 3 + Math.floor(ph), 3) * 6.28;
    norm.push({x: OIL.x + Math.cos(a) * .06 + .12 * u * Math.sin(t * .6 + i), y: OIL.y + .35 + .6 * u, z: OIL.z + Math.sin(a) * .06, s: .1 + .35 * u, r: a + u, c: [.16, .14, .13], a: on * .3 * Math.min(1, u * 5) * (1 - u), f: 4 + (i % 2)}); }
  // the lid: from the counter, lifted over and onto the pan; then wisps escape its rim
  const lidK = fix ? ss(T.and6 - .1, T.on6, t) : 0, liftY = .22 * Math.sin(Math.PI * Math.min(1, lidK * 1.15));
  const lidOn = OIL.clone().add(V(0, PAN_H - .012, 0)), lp = LID0.clone().lerp(lidOn, smooth(lidK)).add(V(0, liftY, 0));
  w.lid.position.copy(lp); w.lid.rotation.set(.5 * Math.sin(Math.PI * lidK), 0, -.25 * Math.sin(Math.PI * lidK));
  if (fix) wisps(norm, t, ss(T.on6 + .1, T.on6 + .5, t) * (1 - .6 * ss(T.cools, END, t)), lidOn, PAN_R * .95, 2);
  // the knob turns off
  w.knob.rotation.z = fix ? -1.6 * ss(T.off - .05, T.heat, t) : 0;
  // oil glow, lights, alarm
  (w.oil.material as THREE.MeshStandardMaterial).emissiveIntensity = .45 * on;
  const fl = .8 + .12 * Math.sin(t * 23) + .08 * Math.sin(t * 37 + 1);
  w.fireL.position.copy(OIL).add(V(0, .3, .12)); w.fireL.intensity = 2.6 * on * fl * Math.min(1.5, flare);
  const be = !fix && L.e >= 0 ? L.e : -1;
  w.ballL.position.copy(OIL).add(V(0, .4 + Math.min(1.2, be * 2.5), .2)); w.ballL.intensity = be >= 0 ? 14 * Math.exp(-be * 1.1) * (.85 + .15 * Math.sin(t * 29)) * Math.min(1, be * 10) : 0;
  const alarm = (!fix && be > .3) || (fix && t < T.nofire);
  w.alarmLed.color.set(alarm && Math.floor(t * 4) % 2 === 0 ? '#ff2a2a' : '#401010');
  w.add.set(add, cam); w.norm.set(norm, cam);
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
// captions: two words at a time; numbers said as words are shown as numerals
const CAPW = (() => { const out: Word[] = []; for (let i = 0; i < W.length; i++) { const w = W[i], n = W[i + 1], m = W[i + 2];
  if (/^six$/i.test(w.word) && n && /^hundred/i.test(n.word)) { out.push({...w, word: '600°', end: n.end}); i++; if (m && /^degrees/i.test(m.word)) { out[out.length - 1].end = m.end; i++; } continue; }
  if (/^seventeen$/i.test(w.word) && n && /^hundred/i.test(n.word)) { out.push({...w, word: '1,700', end: n.end}); i++; continue; }
  out.push(w); } return out; })();
const captionAt = (t: number) => { const idx = CAPW.findIndex(w => t >= w.start - .05 && t < w.end + .2); if (idx < 0) return '';
  const first = CAPW.findIndex(w => w.line === CAPW[idx].line), g = first + Math.floor((idx - first) / 2) * 2;
  return CAPW.slice(g, g + 2).filter(w => w.line === CAPW[idx].line).map(w => w.word.replace(/^"|[.,!?:"]+$/g, '').replace(/"/g, '')).join(' ').toUpperCase(); };

const IDS = ['window-large1', 'curtains-double', 'kitchen-2drawers', 'kitchen-sink', 'kitchen-3drawers', 'kitchen-1drawers', 'kitchen-fridge', 'kitchen-cabinetsmall',
  'houseplant-8', 'houseplant-2', 'table-roundsmall', 'chair-1', 'door-2'].map(id => [id, `ultimate-house-interior/${id}`] as [string, string]);
let LIB: Record<string, THREE.Object3D> = {};
export type DebugCam = {t: number; p: number[]; l: number[]; fov: number};
export const GreaseShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
  const canvas = useRef<HTMLCanvasElement>(null), frame0 = useCurrentFrame(), frame = cam ? Math.round(cam.t * FPS) : frame0, {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture; atlas: THREE.Texture} | null>(null), [handle] = useState(() => delayRender('assets', {timeoutInMilliseconds: 240000}));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(([id, p]) => ld.loadAsync(staticFile(`lib/${p}.glb`)).then(g => [id, g.scene] as const).catch(() => [id, null] as const))),
      new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')), loadAtlas(p => staticFile(`lib/${p}`)), document.fonts.load('120px LilitaOneLocal').catch(() => null)])
      .then(([lib, env, atlas]) => { LIB = Object.fromEntries(lib.filter(([, g]) => g)) as Record<string, THREE.Object3D>; setSt({env, atlas}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; w?: World; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current, t = frame / FPS;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false);
      R.w = buildWorld(R.renderer, st.env, LIB, st.atlas); R.camera = new THREE.PerspectiveCamera(40, width / height, .01, 200); R.camera.layers.enable(NOINK);
      const {composer, lens} = makePost(R.renderer, R.w.scene, R.camera, width, height); R.composer = composer; R.lens = lens; }
    const w = R.w!, camera = R.camera!;
    const c = cam ? keyWorld(K(t, cam.p, cam.l, cam.fov)) : camAt(t), shake = cam ? 0 : shakeAt(t);
    const dist = c.p.distanceTo(c.l); c.l.add(V(Math.sin(t * 71) * shake * dist, Math.sin(t * 53 + 1) * shake * dist, 0));
    camera.fov = c.fov; camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.l); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    setCast(w, t); w.scene.updateMatrixWorld(true); faceCards(w.scene, camera); w.scene.updateMatrixWorld(true);
    setProps(w, t, c.p);
    R.lens!.focus = dist; R.lens!.cInf = dist < .8 ? 6 : 3.0 * (1 - ss(2, 5, dist));
    R.composer!.render();
  }, [frame, width, height, st, cam]);
  const t = frame / FPS, cap = captionAt(t), sc = width / 1080, rew = Math.max(rew1(t), rew2(t)), bp = bpAt(t);
  return <AbsoluteFill style={{background: '#000'}}>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block', filter: rew > .01 ? `saturate(${(1 - .5 * rew).toFixed(2)}) contrast(${(1 + .2 * rew).toFixed(2)})` : undefined}} />
    {bp > .001 && <Blueprint t={t} a={bp} T={T} w={width} h={height} />}
    {rew > .01 && <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.08) 0 3px, rgba(0,0,0,0) 3px 9px)', opacity: rew}} />}
    {rew > .01 && <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'flex-start', padding: `${90 * sc}px ${70 * sc}px`}}>
      <div style={{fontFamily: 'LilitaOneLocal, Arial Black, sans-serif', fontSize: 90 * sc, color: '#fff', opacity: rew, WebkitTextStroke: `${10 * sc}px #111`, paintOrder: 'stroke fill'}}>◀◀</div></AbsoluteFill>}
    {cap && <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '29%'}}>
      <div style={{fontFamily: 'LilitaOneLocal, Arial Black, sans-serif', fontSize: 104 * sc, color: '#fff', WebkitTextStroke: `${14 * sc}px #111`, paintOrder: 'stroke fill',
        letterSpacing: 1 * sc, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 ${6 * sc}px 0 rgba(0,0,0,.35)`}}>{cap}</div></AbsoluteFill>}
  </AbsoluteFill>;
};
