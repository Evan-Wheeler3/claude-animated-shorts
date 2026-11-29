// Why are Pringles shaped like this? (script v1, owner-approved 2026-11-29). 17 pictures on the voice-B narration, ~37 s.
// Experiment (LEARNING-LOG item 12): the OPENING only. Frame 0 = a saddle chip already spinning over an open can, with
// "WHY ARE PRINGLES THIS SHAPE?" in big type from frame 0; the voice starts on frame 0; the last shot ends on the same
// spinning chip so the replay loops. Body format = jeans-rivets (look v2 sets, one subject per picture, beats on words).
// Cans are plain red tubes with our own "POTATO CRISPS" label: no brand logo or mascot.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import type {EffectComposer} from 'postprocessing';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, INK, type Costume, type Expr, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import type {LensBlur} from '../../../../templates/bridge/lensblur';
import {Card, faceCards} from './kit/cards';
import {dress} from './kit/costume';
import {CAPTION_BOTTOM, captionActive, captionCss, captionWord, grassField, lightRig, loadCaptionFont, makePost, place, refStyle} from './kit/world';
import {type P} from './kit/acting';
import {FPS, SHOTS, TOTAL, kick, lerp, shotAt, smooth, tw} from './story';
import words from '../../voice/words.json';

export const PRINGLES_FRAMES = TOTAL;
loadCaptionFont(staticFile('fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
const T = (line: string, i = 0) => Math.round(tw(line, i) * FPS);
const A = (pic: number) => SHOTS.find(s => s.pic === pic)!.a;
const FONT = 'LilitaOneLocal, Arial Black, sans-serif';

const IDS = ['medieval-village-megakit/floor-wooddark', 'medieval-village-megakit/wall-plaster-straight', 'medieval-village-megakit/wall-plaster-window-wide-round',
  'fantasy-props-megakit/table-large', 'fantasy-props-megakit/shelf-small-bottles', 'fantasy-props-megakit/bookcase-2', 'fantasy-props-megakit/lantern-wall',
  'stylized-nature-megakit/pine-1', 'stylized-nature-megakit/pine-2', 'stylized-nature-megakit/pine-3', 'stylized-nature-megakit/pine-4', 'stylized-nature-megakit/bush-common'];
type Lib = Record<string, THREE.Group>;
type Ctx = {L: Lib; scene: THREE.Scene; camera: THREE.PerspectiveCamera; env: THREE.DataTexture; renderer: THREE.WebGLRenderer; look: number[]; dof: number};
type Upd = (f: number, l: number, u: number) => void;
const cam = (c: Ctx, p: number[], t: number[], fov = 40) => { c.look = t; c.camera.fov = fov; c.camera.updateProjectionMatrix(); c.camera.position.set(p[0], p[1], p[2]); c.camera.lookAt(t[0], t[1], t[2]); };
const pop = (f: number, f0: number) => f < f0 ? 0 : 1 + .35 * Math.exp(-6 * (f - f0) / FPS) * Math.cos(18 * (f - f0) / FPS) - Math.exp(-14 * (f - f0) / FPS);
const std = (c: string, rough = .75, metal = 0) => new THREE.MeshStandardMaterial({color: c, roughness: rough, metalness: metal});
const shadows = <O extends THREE.Object3D>(o: O) => { o.traverse(x => { const m = x as THREE.Mesh; if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], p: number[] = [0, 0, 0]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(p[0], p[1], p[2]); b.castShadow = b.receiveShadow = true; return b; };
const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- printed / drawn things ----------
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d')!; draw(g); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return {t, g, cv}; };
/** a drawn sheet, lying flat (y up) or standing (stand = true); redraw() repaints it */
const sheet = (wM: number, hM: number, px: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, stand = false) => {
  const w = Math.round(px), h = Math.round(px * hM / wM), ct = canvasTex(w, h, g => draw(g, w, h));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshStandardMaterial({map: ct.t, roughness: .85, transparent: true, alphaTest: .05, side: THREE.DoubleSide}));
  if (!stand) m.rotation.x = -Math.PI / 2; m.castShadow = true; m.receiveShadow = true;
  return Object.assign(m, {redraw: (fn: (g: CanvasRenderingContext2D, w: number, h: number) => void) => { ct.g.clearRect(0, 0, w, h); fn(ct.g, w, h); ct.t.needsUpdate = true; }});
};
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col: string, stroke = 0) => {
  g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (stroke) { g.lineWidth = stroke; g.strokeStyle = '#1a1a1a'; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); };

// ---------- the chip: a saddle (hyperbolic paraboloid) on an oval, 6.8 x 4.8 cm ----------
const CA = .034, CB = .024, CH = .0085, CHIP = '#f0c052';
/** chip surface, or a wedge of it (th0..th1, used for broken bag-chip shards); y = CH (x^2 - z^2) on the unit oval */
const chipGeo = (th0 = 0, th1 = Math.PI * 2, R = 10, S = 44) => { const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const r = i / R, th = th0 + (th1 - th0) * j / S, x = r * Math.cos(th), z = r * Math.sin(th), rr = r * (1 + .035 * Math.sin(th * 7));
    pos.push(CA * rr * Math.cos(th), CH * (x * x - z * z), CB * rr * Math.sin(th)); uv.push((x + 1) / 2, (z + 1) / 2); }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g; };
let chipTexC: THREE.Texture | null = null;
const chipTex = () => chipTexC ??= canvasTex(256, 256, g => { g.fillStyle = CHIP; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { g.beginPath(); g.ellipse(rnd(i, 1) * 256, rnd(i, 2) * 256, 2 + 5 * rnd(i, 3), 2 + 4 * rnd(i, 4), rnd(i, 5) * 3, 0, 7);
    g.fillStyle = i % 3 ? 'rgba(200,130,40,.45)' : 'rgba(255,236,160,.6)'; g.fill(); } }).t;
const chipMat = (col = CHIP) => new THREE.MeshStandardMaterial({map: chipTex(), color: '#ffffff', roughness: .55, side: THREE.DoubleSide, ...(col !== CHIP ? {color: col} : {})});
const chip = (k = 1) => { const m = new THREE.Mesh(chipGeo(), chipMat()); m.scale.setScalar(k); m.castShadow = m.receiveShadow = true; return m; };

// ---------- the can: a red tube, 7.6 cm x 23 cm, origin at its base ----------
const CAN_R = .038, CAN_H = .23, RED = '#c8202a';
let labelC: THREE.Texture | null = null;
const label = () => labelC ??= canvasTex(1024, 640, g => { g.fillStyle = RED; g.fillRect(0, 0, 1024, 640);
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, 1024, 26); g.fillRect(0, 614, 1024, 26);
  g.beginPath(); g.ellipse(512, 250, 250, 165, 0, 0, 7); g.fillStyle = '#fff6e6'; g.fill(); g.lineWidth = 12; g.strokeStyle = '#1a1a1a'; g.stroke();
  text(g, 'POTATO', 512, 200, 104, RED); text(g, 'CRISPS', 512, 305, 104, RED);
  g.beginPath(); g.ellipse(512, 470, 70, 40, 0, 0, 7); g.fillStyle = CHIP; g.fill(); g.lineWidth = 7; g.stroke();
  g.fillStyle = '#f2c94a'; g.fillRect(0, 540, 1024, 64); text(g, 'ORIGINAL', 512, 574, 50, '#8a1418'); }).t;
type Can = THREE.Group & {lid: THREE.Mesh; top: THREE.Mesh};
const makeCan = (lidOn = true): Can => { const g = new THREE.Group() as Can;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(CAN_R, CAN_R, CAN_H, 48, 1, true), new THREE.MeshStandardMaterial({map: label(), roughness: .45}));
  body.rotation.y = Math.PI; body.position.y = CAN_H / 2; g.add(body);   // u = .5 of the label (its centre) faces +z
  const foil = new THREE.Mesh(new THREE.CylinderGeometry(CAN_R * .97, CAN_R * .97, CAN_H, 32, 1, true), new THREE.MeshStandardMaterial({color: '#c9ccd2', roughness: .3, metalness: .7, side: THREE.BackSide}));
  foil.position.y = CAN_H / 2; g.add(foil);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(CAN_R, CAN_R, .006, 48), std('#b8bcc4', .35, .8)); base.position.y = .003; g.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(CAN_R, .0025, 8, 48), std('#c8ccd4', .3, .8)); rim.rotation.x = Math.PI / 2; rim.position.y = CAN_H; g.add(rim);
  const top = chip(1.05); top.position.y = CAN_H - .012; top.rotation.y = .4; g.add(top);   // the top chip, seen when the lid is off
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(CAN_R + .003, CAN_R + .003, .014, 48), new THREE.MeshStandardMaterial({color: '#f3f1ee', roughness: .35, transparent: true, opacity: .9}));
  lid.position.y = CAN_H + .006; lid.visible = lidOn; g.add(lid);
  Object.assign(g, {lid, top}); return shadows(g); };

// ---------- the bag: a foil chip bag, 20 x 28 cm, puffed like a pillow, crimped seams top and bottom ----------
const BAG_W = .2, BAG_H = .28, CRIMP = .022;
const bagTex = () => canvasTex(512, 720, g => { const gr = g.createLinearGradient(0, 0, 512, 0);
  gr.addColorStop(0, '#d9a41c'); gr.addColorStop(.45, '#f6cf3a'); gr.addColorStop(.6, '#ffe27a'); gr.addColorStop(1, '#d9a41c'); g.fillStyle = gr; g.fillRect(0, 0, 512, 720);
  const cy = CRIMP / BAG_H * 720; g.fillStyle = '#c99418'; g.fillRect(0, 0, 512, cy); g.fillRect(0, 720 - cy, 512, cy);
  g.strokeStyle = 'rgba(90,60,0,.55)'; g.lineWidth = 3; for (let x = 4; x < 512; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, cy); g.moveTo(x, 720 - cy); g.lineTo(x, 720); g.stroke(); }
  g.fillStyle = '#c8202a'; g.beginPath(); g.moveTo(0, 210); g.lineTo(512, 180); g.lineTo(512, 360); g.lineTo(0, 390); g.closePath(); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 222); g.lineTo(512, 192); g.moveTo(0, 378); g.lineTo(512, 348); g.stroke();
  text(g, 'POTATO', 256, 140, 58, '#8a1418'); text(g, 'CHIPS', 256, 285, 128, '#ffffff', 14);
  for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(150 + i * 106, 500 + (i % 2) * 20, 52, 32, -.3 + i * .3, 0, 7); g.fillStyle = CHIP; g.fill(); g.lineWidth = 5; g.strokeStyle = '#7a5410'; g.stroke(); }
  text(g, 'NET WT 4 OZ', 256, 620, 30, '#7a5410'); }).t;
type Bag = THREE.Group & {set: (puff: number, xray?: number) => void};
/** the bag, origin at its bottom centre. set(puff 0..1, xray 0..1): puff = how full of air; xray = see-through (shows what's inside) */
const makeBag = (): Bag => { const g = new THREE.Group() as Bag, nx = 30, ny = 44, tex = bagTex();
  const mats = [0, 1].map(i => new THREE.MeshStandardMaterial({map: i ? null : tex, color: i ? '#d9a41c' : '#ffffff', roughness: .32, metalness: .35, side: THREE.DoubleSide, transparent: true}));   // back: plain foil
  const faces = [1, -1].map((s, i) => { const geo = new THREE.PlaneGeometry(BAG_W, BAG_H, nx, ny); const m = new THREE.Mesh(geo, mats[i]); if (s < 0) m.rotation.y = Math.PI; m.position.y = BAG_H / 2; m.castShadow = m.receiveShadow = true; g.add(m);
    return {geo, base: Float32Array.from(geo.attributes.position.array as Float32Array), s}; });
  g.set = (puff, xray = 0) => { for (const {geo, base} of faces) { const pa = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pa.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], ax = Math.abs(2 * x / BAG_W), ay = Math.abs(y) / (BAG_H / 2 - CRIMP);
        const body = ay >= 1 ? 0 : Math.sqrt(Math.max(0, 1 - Math.pow(ax, 4))) * Math.pow(Math.max(0, 1 - Math.pow(ay, 3)), .6), wr = (1 - puff) * .004 * Math.sin(x * 260 + y * 90) * Math.sin(y * 140 - x * 50);
        pa.setXYZ(i, x * (1 - .05 * puff * body), y, (.042 * puff + .006) * body + wr * body); }
      pa.needsUpdate = true; geo.computeVertexNormals(); }
    mats.forEach(m => { m.opacity = 1 - .72 * xray; m.depthWrite = xray < .05; }); };
  g.set(1); return g; };

// ---------- cast (reference style) ----------
const BAUR = refStyle({jacket: '#eef2f4', pants: '#3a3a48', boots: '#1a1a1a', hat: 'hair', hair: '#4a3424', buttons: '#9aa0a8'});
const OLD_BAUR = refStyle({jacket: '#7a5a3a', pants: '#3a3a48', boots: '#1a1a1a', hat: 'hair', hair: '#cfcfd4', buttons: '#e0c890'});
const LIEPA = refStyle({jacket: '#eef2f4', pants: '#2e3440', boots: '#1a1a1a', hat: 'hair', hair: '#1e1a18', moustache: '#1e1a18', buttons: '#9aa0a8'});
const KIDS = [['#2a2a34', '#6a4a2a'], ['#3a3040', '#2a1e16'], ['#24303a', '#b08a5a']].map(([j, h]) => refStyle({jacket: j, pants: '#24242a', boots: '#111111', hat: 'hair', hair: h, buttons: '#888888'}));
/** round glasses on the eyes (ref faces: eyes 15u either side of centre, on the head centre line) */
const glasses: Costume = {head: k => { const u = k.u, y = k.hc; for (const s of [-1, 1]) k.p.ell(300 + s * 15 * u, y, 10.5 * u, 9.5 * u, null, 3.2 * u); k.p.stroke([[300 - 5 * u, y - u], [300 + 5 * u, y - u]], 3 * u); }};
/** a thing drawn in one hand (side 1 = right) */
const inHand = (side: 0 | 1, draw: (p: Pen, x: number, y: number, u: number) => void): Costume => ({hand: k => { const h = k.hands[side] ?? k.hands[0]; if (h) draw(k.p, h[0], h[1], k.u); }});
const chipDraw = (bite = 0) => (p: Pen, x: number, y: number, u: number) => { if (bite) p.ell(x, y - 8 * u, 15 * u, 9 * u, CHIP, 3 * u, 200, 340); else p.ell(x, y - 8 * u, 15 * u, 9 * u, CHIP, 3 * u); };
/** the can held upright in front of the chest by both hands (drawn between the hands) */
const canHug: Costume = {hand: k => { const [a, b] = k.hands; if (!a || !b) return; const u = k.u, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, w = 22 * u, h = 62 * u;
  k.p.poly([[x - w, y - h * .65], [x + w, y - h * .65], [x + w, y + h * .35], [x - w, y + h * .35]], RED, 4 * u);
  k.p.ell(x, y - h * .2, w * .78, 13 * u, '#fff6e6', 3 * u); k.p.ell(x, y - h * .65, w, 5 * u, '#f3f1ee', 3 * u); }};
const boxHold: Costume = {hand: k => { const [a, b] = k.hands; if (!a || !b) return; const u = k.u, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
  k.p.poly([[x - 58 * u, y - 48 * u], [x + 58 * u, y - 48 * u], [x + 58 * u, y + 14 * u], [x - 58 * u, y + 14 * u]], '#b8864a', 4 * u);
  k.p.ell(x - 30 * u, y - 52 * u, 8 * u, 14 * u, '#5ad07a', 3 * u); k.p.poly([[x + 6 * u, y - 70 * u], [x + 36 * u, y - 70 * u], [x + 36 * u, y - 48 * u], [x + 6 * u, y - 48 * u]], '#f4ecd8', 3 * u); }};
const shaker = (up: boolean): Costume => inHand(1, (p, x, y, u) => { const d = up ? -14 : 0; p.poly([[x - 9 * u, y - 34 * u + d * u], [x + 9 * u, y - 34 * u + d * u], [x + 11 * u, y + 4 * u + d * u], [x - 11 * u, y + 4 * u + d * u]], '#e8e8ec', 3 * u);
  p.ell(x, y - 36 * u + d * u, 9 * u, 4 * u, '#b8bcc4', 2.5 * u); });
const blinkAt = (t: number) => (t % 3.1) < .12;
type Actor = {k: Card; draw: (o: Outfit, opts: Parameters<typeof bodyFront>[2]) => void};
const actor = (c: Ctx, at: number[], h = 1.75, seed = 1, o: Outfit = BAUR): Actor => { const k = new Card(h, 1.2); k.mesh.position.set(at[0], at[1], at[2]); c.scene.add(k.mesh);
  const a = {k, draw: (oo: Outfit, opts: Parameters<typeof bodyFront>[2]) => { k.draw((p: Pen) => bodyFront(p, oo, {mode: 'stand', seed, ...opts})); }}; a.draw(o, {}); return a; };
const act = (a: Actor, o: Outfit, t: number, expr: Expr, opts: Partial<Parameters<typeof bodyFront>[2]> = {}) => a.draw(o, {expr, blink: blinkAt(t + (a.k.mesh.position.x * 3)), ...opts});
const closeUp = (c: Ctx, a: Actor, push: number, dist = 1.9, y = 1.55) => { const p = a.k.mesh.position; c.dof = 4; cam(c, [p.x, y + .05, p.z + dist - .25 * push], [p.x, y - .02, p.z], 40); };
/** both hands together in front of the chest at height k (0 = waist, 1 = chin) */
const hold = (k = .5, spread = 26) => (side: -1 | 1, S: P, g: {u: number; HH: number; chin: number}) =>
  [S, [S[0] + side * 30 * g.u, S[1] + .4 * g.HH], [300 + side * spread * g.u, g.chin + lerp(.95, .15, k) * g.HH]] as P[];

// ---------- sets (look v2: library models + approved light rig) ----------
/** a 1950s food lab: plank floor, plaster walls with a window, bottle shelf + bookcase, a big bench (top height returned) */
const lab = (c: Ctx, o: {beakers?: boolean; year?: boolean} = {}) => { lightRig(c.renderer, c.scene, c.env); const s = c.scene; s.background = new THREE.Color('#2a2224'); s.fog = null;
  for (let x = -4; x <= 4; x += 2) for (let z = -2; z <= 4; z += 2) s.add(place(c.L, 'medieval-village-megakit/floor-wooddark', x, 0, z));
  for (let i = 0; i < 5; i++) { const x = -4 + i * 2; s.add(place(c.L, i === 1 ? 'medieval-village-megakit/wall-plaster-window-wide-round' : 'medieval-village-megakit/wall-plaster-straight', x, 0, -2.4)); }
  const inside = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 3), new THREE.MeshStandardMaterial({color: '#9fc4e8', side: THREE.BackSide})); inside.position.set(0, 3, -4); s.add(inside);
  const sunIn = new THREE.DirectionalLight('#fff0d6', 1.3); sunIn.position.set(-3, 5, 4); s.add(sunIn);
  s.add(place(c.L, 'fantasy-props-megakit/shelf-small-bottles', .9, 0, -2.0)); s.add(place(c.L, 'fantasy-props-megakit/bookcase-2', 2.4, 0, -2.0));
  s.add(place(c.L, 'fantasy-props-megakit/lantern-wall', -.6, 1.9, -2.15));
  if (o.year) { const cal = sheet(.42, .52, 500, (g, w, h) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8202a'; g.fillRect(0, 0, w, h * .26);
      text(g, 'CALENDAR', w / 2, h * .13, w * .12, '#ffffff'); text(g, '1956', w / 2, h * .55, w * .34, '#1a1a1a');
      g.strokeStyle = '#9a9a9a'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w * .1, h * (.75 + i * .045)); g.lineTo(w * .9, h * (.75 + i * .045)); g.stroke(); }
      g.strokeStyle = '#1a1a1a'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); }, true);
    cal.position.set(.75, 1.75, -2.25); s.add(cal); }
  const ct = place(c.L, 'fantasy-props-megakit/table-large', 0, 0, .2); s.add(ct); const top = new THREE.Box3().setFromObject(ct).max.y;
  if (o.beakers) { ([[-.55, -.05, '#5ad07a', .16], [-.42, .1, '#f2c94a', .11], [.6, 0, '#6aa8e8', .14]] as const).forEach(([x, z, col, h]) => {
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, h, 24, 1, true), new THREE.MeshStandardMaterial({color: '#e8f4ff', roughness: .08, transparent: true, opacity: .35, side: THREE.DoubleSide}));
    gl.position.set(x, top + h / 2, z); s.add(gl);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(.043, .048, h * .55, 24), new THREE.MeshStandardMaterial({color: col, roughness: .2, emissive: col, emissiveIntensity: .15}));
    liq.position.set(x, top + h * .28, z); s.add(liq); }); }
  return top; };
/** a 1968 grocery aisle: tiled floor, cream wall, three long shelves of red cans */
const store = (c: Ctx) => { lightRig(c.renderer, c.scene, c.env); const s = c.scene; s.background = new THREE.Color('#2a2224'); s.fog = null;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), std('#d8d2c2', .6)); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 6), std('#e8dcc0', .9)); wall.position.set(0, 3, -1.9); wall.receiveShadow = true; s.add(wall);
  const sunIn = new THREE.DirectionalLight('#fff4e0', 1.6); sunIn.position.set(-2, 5, 5); sunIn.castShadow = true; s.add(sunIn);
  const wood = std('#8a5a32', .8), can = makeCan(); const n = 18;
  [.32, .78, 1.24].forEach(y => { s.add(box(3.6, .03, .42, wood, [0, y, -1.6])); s.add(box(3.6, .07, .02, std('#c8202a', .6), [0, y - .02, -1.385]));
    for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) { const k = can.clone(true); k.position.set(-1.7 + i * .2, y + .015, -1.5 - r * .12 + (r ? 0 : .0)); s.add(k); } });
  for (const x of [-1.83, 1.83]) s.add(box(.04, 1.5, .44, wood, [x, .75, -1.6]));
  return can; };
/** a quiet cemetery lawn: grass, pines, a grey headstone at the origin ("FRED BAUR 1918 - 2008") */
const grave = (c: Ctx) => { lightRig(c.renderer, c.scene, c.env); const s = c.scene;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), std('#5b7a32', 1)); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; s.add(gr);
  s.add(grassField(90000, -5, 5, -6, 4, (x, z) => Math.abs(x) < .4 && z > -.15 && z < .25));
  ([[-3.2, -5, 'pine-1', 1.3], [3.6, -6.5, 'pine-2', 1.4], [-6.5, -10, 'pine-3', 1.6], [7, -12, 'pine-4', 1.6], [.6, -14, 'pine-2', 1.8]] as const)
    .forEach(([x, z, id, k]) => s.add(place(c.L, `stylized-nature-megakit/${id}`, x, 0, z, x, k)));
  s.add(place(c.L, 'stylized-nature-megakit/bush-common', -1.6, 0, -1.2)); s.add(place(c.L, 'stylized-nature-megakit/bush-common', 1.7, 0, -1.4, 1));
  const stone = std('#9a9da4', .95); const hs = new THREE.Group(); hs.add(box(.62, .7, .14, stone, [0, .35, 0]));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.31, .31, .14, 32, 1, false, -Math.PI / 2, Math.PI), stone); cap.rotation.x = Math.PI / 2; cap.position.set(0, .7, 0); cap.castShadow = true; hs.add(cap);
  hs.add(box(.8, .08, .3, stone, [0, .04, 0]));
  const face = sheet(.52, .6, 520, (g, w, h) => { text(g, 'FRED', w / 2, h * .22, w * .2, '#3a3c42'); text(g, 'BAUR', w / 2, h * .44, w * .2, '#3a3c42'); text(g, '1918 - 2008', w / 2, h * .7, w * .12, '#3a3c42'); }, true);
  face.position.set(0, .48, .072); hs.add(face); hs.position.set(0, 0, -.1); s.add(shadows(hs)); return hs; };

// ---------- the 17 pictures ----------
const B: Record<number, (c: Ctx) => Upd> = {
  // 1 L01 "Why is every Pringle shaped like a saddle?": frame 0 = a chip already spinning over an open can (the hook text is the
  //   HTML overlay below); on "saddle" it stops edge-on so the saddle curve reads, then pops.
  1: c => { const top = lab(c); const can = makeCan(false); can.position.set(0, top, .3); c.scene.add(can); const ch = chip(1.6); c.scene.add(ch); const sad = T('L01', 7);
    return (f, l) => { const t = l / FPS, y = top + CAN_H + .07 + .006 * Math.sin(t * 3); const spin = f < sad - 4 ? .8 + t * 3.2 : lerp(.8 + (sad - 4) / FPS * 3.2, Math.ceil(((sad - 4) / FPS * 3.2 + .8) / Math.PI) * Math.PI, smooth((f - sad + 4) / 6));
      ch.position.set(0, y, .3); ch.rotation.set(.38, spin, 0); ch.scale.setScalar(1.6 * (f >= sad ? pop(f, sad) : 1));
      c.dof = 7; cam(c, [0, y + .035, .3 + .3], [0, y - .01, .3], 40); }; },
  // 2 L02 "In 1956, a chemist named Fred Baur": Fred in a lab coat behind his bench, beakers bubbling, a 1956 calendar; he grins on "Fred".
  2: c => { const top = lab(c, {beakers: true, year: true}); const a = actor(c, [0, 0, -.35], 1.76, 7, BAUR); const nm = T('L02', 5);
    const bub = Array.from({length: 8}, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.008, 8, 6), std('#c8ffd8', .2)); c.scene.add(m); return {m, i}; });
    return (f, l, u) => { const t = l / FPS; act(a, BAUR, t, f < nm ? 'neutral' : 'grin', {costume: dress(glasses, inHand(1, (p, x, y, uu) => { p.poly([[x - 10 * uu, y - 40 * uu], [x + 10 * uu, y - 40 * uu], [x + 16 * uu, y], [x - 16 * uu, y]], '#e8f4ff', 3 * uu); p.poly([[x - 13 * uu, y - 16 * uu], [x + 13 * uu, y - 16 * uu], [x + 16 * uu, y], [x - 16 * uu, y]], '#5ad07a'); })),
      armFront: true, armPose: (side, S, g) => side > 0 ? [S, [S[0] + 40 * g.u, S[1] + .3 * g.HH], [S[0] + 46 * g.u, g.chin + .1 * g.HH + 6 * g.u * Math.sin(t * 6)]] as P[] : null});
      bub.forEach(({m, i}) => { const e = (t * .9 + i / 8) % 1; m.position.set(-.55 + .01 * Math.sin(i * 3 + t * 5), top + .1 + .12 * e, -.05); m.scale.setScalar(1 - e * .5); });
      c.dof = 2; cam(c, [0, 1.6, 3.0 - .2 * u], [0, 1.25, -.2], 40); }; },
  // 3 L02 "...was told to fix potato chips": a memo slams onto the bench; "FIX POTATO CHIPS!" gets a red underline on "fix".
  3: c => { const top = lab(c); const memo = sheet(.3, .38, 700, () => {}); c.scene.add(memo); const land = A(3) + 5, fix = T('L02', 10);
    return (f, l, u) => { const e = (f - land) / FPS; memo.position.set(0, e < 0 ? top + .004 + 5 * e * e : top + .004, .3); memo.rotation.z = e < 0 ? -.8 * e : .04;
      memo.redraw((g, w, h) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1a1a'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
        text(g, 'MEMO', w / 2, h * .12, w * .14, '#1a1a1a'); text(g, 'TO: FRED BAUR', w / 2, h * .27, w * .085, '#3a3a3a');
        text(g, 'FIX', w / 2, h * .5, w * .2, '#c8202a', 10); text(g, 'POTATO CHIPS!', w / 2, h * .68, w * .13, '#c8202a', 8);
        if (f >= fix) { const k = smooth((f - fix) / 6); g.strokeStyle = '#c8202a'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * .12, h * .79); g.lineTo(w * (.12 + .76 * k), h * .79 + 6 * Math.sin(k * 9)); g.stroke(); } });
      c.dof = 1; cam(c, [kick(f - land, .006), top + .62, .62 - .03 * u], [0, top, .28], 40); }; },
  // 4 L03 "Bags were half air": a puffed foil chip bag stands on the bench; on "half" it goes see-through: the chips only fill
  //   the bottom half, the rest is air (a dashed line marks the top of the chips).
  4: c => { const top = lab(c); const bag = makeBag(); bag.position.set(0, top, .3); bag.rotation.y = -.35; c.scene.add(bag); const half = T('L03', 2);
    const inside = Array.from({length: 26}, (_, i) => { const m = new THREE.Mesh(chipGeo(rnd(i, 1) * 6, rnd(i, 1) * 6 + 2 + rnd(i, 2) * 3, 6, 14), chipMat()); m.position.set((rnd(i, 3) - .5) * .11, .03 + rnd(i, 4) * .08, (rnd(i, 5) - .5) * .03);
      m.rotation.set(rnd(i, 6) * 3, rnd(i, 7) * 6, rnd(i, 8) * 3); m.scale.setScalar(1.3); bag.add(m); return m; });
    const line = sheet(.17, .02, 400, (g, w, h) => { g.setLineDash([22, 14]); g.strokeStyle = '#ffffff'; g.lineWidth = h * .45; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); }, true);
    line.position.set(0, .125, .05); bag.add(line);
    return (f, l, u) => { const x = smooth((f - half) / 6); bag.set(1 - .03 * Math.sin(l * .3), x); inside.forEach(m => { m.visible = x > .02; }); line.visible = x > .5;
      c.dof = 3; cam(c, [.05, top + .22, .3 + .62 - .04 * u], [0, top + .14, .3], 40); }; },
  // 5 L03 "...and the chips came out broken, greasy, and stale": shards pour from the bag; on "greasy" they go shiny and drip;
  //   on "stale" they go grey and three flies arrive.
  5: c => { const top = lab(c); const bag = makeBag(); bag.set(.55); bag.rotation.set(0, -.2, -1.35); bag.position.set(-.3, top + .03, .22); c.scene.add(bag);
    const shards = Array.from({length: 14}, (_, i) => { const a = rnd(i, 1) * 6.28, m = new THREE.Mesh(chipGeo(a, a + .9 + rnd(i, 2) * 1.2, 6, 14), chipMat()); m.castShadow = true; c.scene.add(m); return {m, i}; });
    const drops = Array.from({length: 6}, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.006, 10, 8), new THREE.MeshStandardMaterial({color: '#f2c94a', roughness: .05, metalness: .2})); c.scene.add(m); return {m, i}; });
    const flies = Array.from({length: 3}, () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(.007, 8, 6), std('#1a1a1a', .5)));
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(.008, 10), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .8, side: THREE.DoubleSide})); w.position.set(s * .007, .006, 0); w.rotation.x = -1.2; g.add(w); }
      c.scene.add(g); return g; });
    const out = A(5), gr = T('L03', 10), st = T('L03', 12);
    return (f, l, u) => { const t = l / FPS, greasy = smooth((f - gr) / 5), stale = smooth((f - st) / 6);
      shards.forEach(({m, i}) => { const e = Math.max(0, Math.min(1, (f - out - i * 1.5) / 9)), tx = (rnd(i, 3) - .35) * .34, tz = .25 + (rnd(i, 4) - .5) * .22;
        m.visible = f >= out + i * 1.5; m.position.set(lerp(-.12, tx, e), top + .006 + .08 * (1 - e) * (1 - e), lerp(.25, tz, e)); m.rotation.set(rnd(i, 5) * .4, rnd(i, 6) * 6 + e * 3, 0); m.scale.setScalar(1.5);
        const mt = m.material as THREE.MeshStandardMaterial; mt.roughness = lerp(.55, .08, greasy); mt.color.set('#ffffff').lerp(new THREE.Color('#a8a488'), stale); });
      drops.forEach(({m, i}) => { m.visible = f >= gr + i; m.position.set((rnd(i, 7) - .3) * .3, top + .004, .25 + (rnd(i, 8) - .5) * .2); m.scale.set(1.4, .35, 1.4); });
      flies.forEach((fl, i) => { fl.visible = f >= st; const a = t * 7 + i * 2.1; fl.position.set(.06 + .12 * Math.cos(a), top + .09 + .03 * Math.sin(a * 1.7), .25 + .08 * Math.sin(a)); fl.rotation.y = -a; });
      c.dof = 2; cam(c, [0, top + .5, .25 + .55 - .04 * u], [0, top + .02, .25], 40); }; },
  // 6 L04 "So he made chips out of potato dough": a rolling pin flattens a lump of potato dough on the bench.
  6: c => { const top = lab(c); const dough = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48), std('#f0d79a', .7)); dough.castShadow = dough.receiveShadow = true; c.scene.add(dough);
    const pin = new THREE.Group(); const wood = std('#c89a62', .6); const body = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .26, 24), wood); body.rotation.z = Math.PI / 2; pin.add(body);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .1, 12), wood); h.rotation.z = Math.PI / 2; h.position.x = s * .17; pin.add(h); } c.scene.add(shadows(pin));
    const dg = T('L04', 7);
    return (f, l, u) => { const t = l / FPS, flat = smooth(t / 1.6), r = lerp(.05, .1, flat), h = lerp(.035, .007, flat), zz = Math.sin(t * 7) * r * .8;
      dough.scale.set(r, h, r * 1.15); dough.position.set(0, top + h / 2, .25);
      pin.position.set(0, top + h + .03, .25 + zz); pin.children[0].rotation.x = -zz / .03;
      c.dof = 2; cam(c, [0, top + .55, .25 + .72 - .05 * u], [0, top + .02, .22], 40); void dg; }; },
  // 7 L04 "...every one the exact same curve, so they stack": identical chips drop one by one onto a neat stack; the last lands on "stack".
  7: c => { const top = lab(c); const N = 12, st = T('L04', 16), a0 = A(7) + 3, step = Math.max(1, (st - a0) / (N - 1));
    const cs = Array.from({length: N}, () => { const m = chip(1.4); c.scene.add(m); return m; });
    return (f, l, u) => { cs.forEach((m, i) => { const land = a0 + i * step, e = (f - land) / FPS; m.visible = f >= land - 6; const y = top + .03 + i * .0055;
        m.position.set(0, e < 0 ? y + 8 * e * e : y, .28); m.rotation.set(0, .5, 0); });
      c.dof = 3; cam(c, [kick(f - st, .004), top + .14, .28 + .36 - .03 * u], [0, top + .06, .28], 40); }; },
  // 8 L05 "Then he stacked them in a tube": an open red can; chips zip down into it one after another; the lid snaps on on "tube".
  8: c => { const top = lab(c); const can = makeCan(false); can.position.set(0, top, .3); c.scene.add(can); const tube = T('L05', 6), a0 = A(8);
    const cs = Array.from({length: 9}, () => { const m = chip(1.05); c.scene.add(m); return m; });
    return (f, l, u) => { cs.forEach((m, i) => { const go = a0 + 2 + i * Math.max(1, (tube - a0 - 6) / 9), e = (f - go) / 5; m.visible = e > 0 && e < 1;
        m.position.set(0, top + CAN_H + .25 - .27 * Math.min(1, e), .3); m.rotation.set(0, .4, 0); });
      const k = smooth((f - tube) / 4); can.lid.visible = f >= tube - 4; can.lid.position.y = CAN_H + .006 + .08 * (1 - k);
      c.dof = 3; cam(c, [kick(f - tube, .004), top + .36, .3 + .48 - .04 * u], [0, top + .15, .3], 40); }; },
  // 9 L05 "No air, no broken chips": the can is shaken hard; on "chips" the lid flips off and the top chip is perfect.
  9: c => { const top = lab(c); const can = makeCan(true); c.scene.add(can); const open = T('L05', 11) - 4;
    const spark = Array.from({length: 4}, (_, i) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.008), new THREE.MeshBasicMaterial({color: '#fff4b0'})); m.layers.set(NOINK); c.scene.add(m); return {m, i}; });
    return (f, l, u) => { const sh = f < open ? 1 : Math.max(0, 1 - (f - open) / 4); can.position.set(.03 * Math.sin(f * 1.9) * sh, top + .01 * Math.abs(Math.sin(f * 1.3)) * sh, .3); can.rotation.set(0, 0, .35 * Math.sin(f * 1.3) * sh);
      const e = (f - open) / FPS; can.lid.position.set(e > 0 ? .25 * e : 0, CAN_H + .006 + (e > 0 ? .5 * e - 2 * e * e : 0), 0); can.lid.rotation.z = e > 0 ? -e * 8 : 0; can.lid.visible = e < .35;
      spark.forEach(({m, i}) => { m.visible = e > .1; const a = i * 1.57 + e * 2; m.position.set(Math.cos(a) * .045, top + CAN_H + .02 + .01 * Math.sin(e * 9 + i), .3 + Math.sin(a) * .045); m.scale.setScalar(.6 + .5 * Math.abs(Math.sin(e * 10 + i))); });
      c.dof = 3; cam(c, [0, top + .5, .3 + .34 - .03 * u], [0, top + .19, .3], 40); }; },
  // 10 L06 "One problem: they tasted terrible": Fred bites a chip, smiling; on "terrible" his face drops.
  10: c => { lab(c, {beakers: true}); const a = actor(c, [0, 0, -.35], 1.76, 7, BAUR); const bite = T('L06', 3), bad = T('L06', 4);
    return (f, l, u) => { const t = l / FPS, toMouth = f >= bite - 8; act(a, BAUR, t, f < bad ? (f < bite ? 'smile' : 'lick') : 'pained', {costume: dress(glasses, inHand(1, chipDraw(f >= bite ? 1 : 0))), armFront: true,
      tilt: f >= bad ? 3 * Math.sin((f - bad) * .7) * Math.exp(-(f - bad) / 12) : 0,
      armPose: (side, S, g) => side > 0 ? [S, [S[0] + 34 * g.u, S[1] + .35 * g.HH], [toMouth ? 300 + 22 * g.u : S[0] + 40 * g.u, toMouth ? g.chin - .15 * g.HH : g.chin + .4 * g.HH]] as P[] : null});
      closeUp(c, a, u, 1.9, 1.5); }; },
  // 11 L06 "He got taken off the project": Fred carries a box of his things out of the lab, glum.
  11: c => { lab(c, {beakers: true}); const a = actor(c, [.3, 0, -.1], 1.76, 7, BAUR); const go = T('L06', 6);
    return (f, l, u) => { const t = l / FPS, w = Math.max(0, (f - go) / FPS); a.k.mesh.position.set(.35 - .4 * w, .02 * Math.abs(Math.sin(w * 9)), -.1);
      act(a, BAUR, t, 'exhausted', {costume: dress(glasses, boxHold), armFront: true, armPose: hold(.35, 34), tilt: -2 + 2 * Math.sin(w * 9)});
      c.dof = 2; cam(c, [0, 1.55, 3.0 - .1 * u], [0, 1.2, -.2], 40); }; },
  // 12 L07 "Another chemist fixed the taste": a new chemist shakes seasoning onto a bowl of chips, tastes one on "taste": delighted.
  12: c => { const top = lab(c, {beakers: true}); const a = actor(c, [0, 0, -.35], 1.74, 21, LIEPA); const tst = T('L07', 4);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.13, .08, .07, 32, 1, true), new THREE.MeshStandardMaterial({color: '#f4f0e8', roughness: .4, side: THREE.DoubleSide})); bowl.position.set(0, top + .035, .3); c.scene.add(shadows(bowl));
    for (let i = 0; i < 9; i++) { const m = chip(1); m.position.set((rnd(i, 1) - .5) * .12, top + .05 + rnd(i, 2) * .02, .3 + (rnd(i, 3) - .5) * .1); m.rotation.set(rnd(i, 4), rnd(i, 5) * 6, rnd(i, 6) * .5); c.scene.add(m); }
    const salt = Array.from({length: 24}, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.003, 6, 4), new THREE.MeshBasicMaterial({color: '#ffffff'})); m.layers.set(NOINK); c.scene.add(m); return {m, i}; });
    return (f, l, u) => { const t = l / FPS, shaking = f < tst - 4;
      act(a, LIEPA, t, shaking ? 'neutral' : 'laugh', {costume: shaking ? shaker(Math.sin(t * 18) > 0) : inHand(1, chipDraw(1)), armFront: true,
        armPose: (side, S, g) => side > 0 ? (shaking ? [S, [S[0] + 38 * g.u, S[1] + .3 * g.HH], [300 + 20 * g.u, g.chin + (.55 + .05 * Math.sin(t * 18)) * g.HH]] as P[] : [S, [S[0] + 40 * g.u, S[1] - .1 * g.HH], [S[0] + 30 * g.u, S[1] - .6 * g.HH]] as P[]) : (shaking ? null : [S, [S[0] - 40 * g.u, S[1] - .1 * g.HH], [S[0] - 30 * g.u, S[1] - .6 * g.HH]] as P[])});
      salt.forEach(({m, i}) => { const e = (t * 1.6 + i / 24) % 1; m.visible = shaking; m.position.set((rnd(i, 7) - .5) * .06, top + .55 - .45 * e, .3 + (rnd(i, 8) - .5) * .04); });
      c.dof = 2; cam(c, [0, 1.45, 2.4 - .15 * u], [0, 1.15, -.1], 40); }; },
  // 13 L07 "...and in 1968, Pringles went on sale": a grocery aisle of red cans, a 1968 sign; a NEW! starburst pops on "sale".
  13: c => { store(c); const sale = T('L07', 11);
    const sign = sheet(.9, .34, 900, (g, w, h) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1a1a'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); text(g, 'NEW FOR 1968', w / 2, h / 2 + 4, h * .36, '#c8202a'); }, true);
    sign.position.set(0, 1.62, -1.6); c.scene.add(sign);
    const star = sheet(.34, .34, 400, (g, w, h) => { g.beginPath(); for (let i = 0; i < 24; i++) { const r = (i % 2 ? .36 : .5) * w, a = i * Math.PI / 12; g.lineTo(w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)); } g.closePath();
      g.fillStyle = '#f2c94a'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#1a1a1a'; g.stroke(); text(g, 'NEW!', w / 2, h / 2 + 4, w * .26, '#c8202a'); }, true);
    star.position.set(.3, 1.0, -1.25); c.scene.add(star);
    return (f, l, u) => { star.visible = f >= sale - 3; star.scale.setScalar(Math.max(.01, pop(f, sale - 3))); star.rotation.z = .15 * Math.sin(l * .2);
      c.dof = 1; cam(c, [lerp(-.35, .25, smooth(u)), 1.1, 1.75], [lerp(-.2, .2, smooth(u)), 1.0, -1.5], 40); }; },
  // 14 L08 "But Fred was so proud of that can": Fred, now grey-haired, hugs a can, beaming; it bounces on "proud".
  14: c => { lab(c); const a = actor(c, [0, 0, -.35], 1.74, 7, OLD_BAUR); const pr = T('L08', 4);
    return (f, l, u) => { const t = l / FPS, b = f >= pr ? .06 * Math.sin((f - pr) * .5) * Math.exp(-(f - pr) / 14) : 0;
      act(a, OLD_BAUR, t, f < pr ? 'smile' : 'proud', {costume: dress(glasses, canHug), armFront: true, armPose: hold(.55 + b, 22), tilt: 3 * Math.sin(t * 2.2)});
      closeUp(c, a, u, 2.0, 1.45); }; },
  // 15 L08 "...he asked to be buried in one": the can on the bench with his note: "WHEN I GO, BURY ME IN THIS. - FRED".
  15: c => { const top = lab(c); const can = makeCan(true); can.position.set(-.06, top, .3); can.rotation.y = .25; c.scene.add(can); const land = A(15) + 4, bur = T('L08', 12);
    const note = sheet(.15, .12, 500, (g, w, h) => { g.fillStyle = '#fff3a8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1a1a'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
      text(g, 'WHEN I GO,', w / 2, h * .2, w * .1, '#2a2a2a'); text(g, 'BURY ME', w / 2, h * .44, w * .15, '#c8202a'); text(g, 'IN THIS.', w / 2, h * .66, w * .15, '#c8202a'); text(g, '- FRED', w * .72, h * .87, w * .08, '#2a2a2a'); }, true);
    c.scene.add(note);
    return (f, l, u) => { const k = smooth((f - land) / 5); note.position.set(.075, top + .07 + .15 * (1 - k), .3 + CAN_R + .005); note.rotation.set(-.12, 0, lerp(.6, -.08, k)); note.scale.setScalar(f >= bur ? 1 + .06 * Math.max(0, pop(f, bur) - .8) : 1);
      c.dof = 3; cam(c, [kick(f - land, .003) + .02, top + .2, .3 + .62 - .05 * u], [.02, top + .11, .3], 40); }; },
  // 16 L09 "And when he died, his kids put some of his ashes in a Pringles can": his three grown kids at the headstone; the middle one
  //   holds the can and sets it down at the stone on "can"; they smile.
  16: c => { grave(c); const ks = KIDS.map((o, i) => ({o, a: actor(c, [[-.6, .6, 1.0][i], 0, [.7, .7, .35][i]], [1.72, 1.66, 1.7][i], 31 + i, o)}));
    const can = makeCan(true); can.position.set(-.2, 0, .14); c.scene.add(can); const put = T('L09', 14);
    return (f, l, u) => { const t = l / FPS; can.visible = f >= put; ks.forEach(({o, a}, i) => act(a, o, t, f >= put + 4 ? 'smile_closed' : 'neutral',
      i === 0 && f < put ? {costume: canHug, armFront: true, armPose: hold(.5, 22)} : {}));
      c.dof = 1; cam(c, [.1, 1.3, 4.9 - .25 * u], [.1, .8, .2], 40); }; },
  // 17 L09 "Original flavor.": the can at the headstone; a ring on its ORIGINAL band on "Original"; then the lid pops, a chip floats
  //   up spinning and the camera rises to it: the same picture as frame 0, so the replay loops.
  17: c => { const hs = grave(c); void hs; const can = makeCan(true); can.position.set(.12, 0, .14); can.rotation.y = -.2; c.scene.add(can); const ch = chip(1.6); c.scene.add(ch);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(CAN_R + .012, .004, 8, 48), new THREE.MeshBasicMaterial({color: '#ffd84a', transparent: true})); ring.layers.set(NOINK); ring.rotation.x = Math.PI / 2; ring.position.set(.12, CAN_H * .1, .14); c.scene.add(ring);
    const org = T('L09', 15), up = T('L09', 16) + 8;
    return (f, l, u) => { const t = l / FPS, k = f < org ? 0 : Math.min(1, (f - org) / 5) * (.75 + .25 * Math.sin((f - org) * .4));
      ring.visible = k > 0 && f < up; (ring.material as THREE.MeshBasicMaterial).opacity = k;
      const e = (f - up) / FPS; can.lid.visible = e < .4; can.lid.position.set(e > 0 ? .2 * e : 0, CAN_H + .006 + (e > 0 ? .45 * e - 1.8 * e * e : 0), 0); can.lid.rotation.z = e > 0 ? -e * 7 : 0;
      const r = smooth(e / .6), y = lerp(CAN_H - .01, CAN_H + .07, r) + .006 * Math.sin(t * 3); ch.visible = e > 0; ch.position.set(.12, y, .14); ch.rotation.set(.38 * r, .8 + t * 3.2, 0); can.top.visible = e <= 0;
      const z = smooth(e / .7); c.dof = lerp(3, 7, z); cam(c, [lerp(.12, .12, z), lerp(.32, CAN_H + .105, z), lerp(.14 + .55, .14 + .3, z)], [.12, lerp(.14, CAN_H + .06, z), .14], 40); void u; }; },
};
const placeholder = (c: Ctx): Upd => { lab(c); return () => cam(c, [0, 1.5, 3], [0, 1, 0], 40); };

const captionAt = (t: number) => { // groups of <= 3 words within a line, shown while spoken; active = the word being said
  const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .25); if (idx < 0) return {words: [] as string[], active: -1};
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 3) * 3;
  const grp = W.slice(g, g + 3).filter(w => w.line === W[idx].line);
  const active = grp.findIndex(w => t >= w.start - .03 && t < w.end + .08);
  return {words: grp.map(w => w.word.replace(/\.\.\.|[.,!?:]/g, '')), active};
};

export const PringlesShort: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const [st, setSt] = useState<{lib: Lib; env: THREE.DataTexture} | null>(null);
  const [handle] = useState(() => delayRender('assets'));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(id => ld.loadAsync(staticFile(`${id}.glb`)).then(g => [id, g.scene] as const))), new RGBELoader().loadAsync(staticFile('meadow_2.hdr')),
      document.fonts.load('120px LilitaOneLocal').catch(() => null)])
      .then(([a, env]) => { setSt({lib: Object.fromEntries(a), env}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; pic?: number; scene?: THREE.Scene; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur; upd?: Upd; ctx?: Ctx}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false); }
    const shot = shotAt(frame);
    if (R.pic !== shot.pic) {
      R.composer?.dispose();
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, width / height, .01, 3000); camera.layers.enable(NOINK);
      const ctx: Ctx = {L: st.lib, scene, camera, env: st.env, renderer: R.renderer, look: [0, 0, 0], dof: 0};
      R.upd = (B[shot.pic] ?? placeholder)(ctx);
      const {composer, lens} = makePost(R.renderer, scene, camera, width, height);
      Object.assign(R, {pic: shot.pic, scene, camera, composer, lens, ctx});
    }
    const local = frame - shot.a;
    R.upd!(frame, local, local / Math.max(1, shot.b - shot.a - 1));
    R.lens!.focus = R.camera!.position.distanceTo(new THREE.Vector3(...R.ctx!.look)); R.lens!.cInf = R.ctx!.dof;
    R.camera!.updateMatrixWorld(); R.scene!.updateMatrixWorld(true); faceCards(R.scene!, R.camera!);
    R.composer!.render();
  }, [frame, width, height, st]);
  const cap = captionAt(frame / FPS), capText = cap.words.join(' ');
  const hook = frame < A(2);   // the on-screen question: full size from frame 0 (no fade-in), gone when picture 2 starts
  return <AbsoluteFill>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block'}} />
    {hook && <AbsoluteFill style={{alignItems: 'center', paddingTop: '12%'}}><div style={{transform: `scale(${width / 1080 * (1 + .025 * Math.sin(frame * .3))})`, transformOrigin: '50% 0',
      fontFamily: FONT, fontSize: 108, lineHeight: 1.02, color: '#ffffff', WebkitTextStroke: '15px #111', paintOrder: 'stroke fill', textAlign: 'center', textShadow: '0 9px 0 rgba(0,0,0,.35)'}}>
      WHY ARE PRINGLES<br /><span style={{color: '#ffd23a'}}>THIS SHAPE?</span></div></AbsoluteFill>}
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: CAPTION_BOTTOM}}><div style={{transform: `scale(${width / 1080})`, transformOrigin: '50% 100%', display: 'flex', justifyContent: 'center', width: '100%'}}><div style={captionCss(capText)}>
      {cap.words.map((w, i) => <span key={i} style={i === cap.active ? {...captionWord, ...captionActive} : captionWord}>{w}</span>)}</div></div></AbsoluteFill>
  </AbsoluteFill>;
};
export {INK};
