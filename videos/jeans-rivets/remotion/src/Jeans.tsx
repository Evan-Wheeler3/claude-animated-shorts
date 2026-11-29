// How blue jeans were invented (script v3, owner-approved 2026-11-29). 17 pictures on the voice-B narration, ~39 s.
// Look v2 textured sets (the look that held 139 % on safety-matches), one clear subject per picture, a gag or action on
// every line, beats on words via T(line, i), correctness pass (ANIMATION-PLAYBOOK.md checklist). Picture only; run_mac.sh
// muxes audio/mix.m4a.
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
import {dress, flatCap, apron} from './kit/costume';
import {CAPTION_BOTTOM, captionActive, captionCss, captionWord, grassField, lightRig, loadCaptionFont, makePost, place, refStyle} from './kit/world';
import {type P} from './kit/acting';
import {FPS, SHOTS, TOTAL, kick, lerp, shotAt, smooth, tw} from './story';
import words from '../../voice/words.json';

export const JEANS_FRAMES = TOTAL;
loadCaptionFont(staticFile('fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
const T = (line: string, i = 0) => Math.round(tw(line, i) * FPS);
const A = (pic: number) => SHOTS.find(s => s.pic === pic)!.a;
const FONT = 'LilitaOneLocal, Arial Black, sans-serif';

const IDS = ['medieval-village-megakit/floor-wooddark', 'medieval-village-megakit/wall-plaster-straight', 'medieval-village-megakit/wall-plaster-window-wide-round',
  'medieval-village-megakit/wall-unevenbrick-straight', 'fantasy-props-megakit/table-large', 'fantasy-props-megakit/shelf-simple', 'fantasy-props-megakit/crate-wooden',
  'fantasy-props-megakit/barrel', 'fantasy-props-megakit/lantern-wall', 'stylized-nature-megakit/pine-1', 'stylized-nature-megakit/pine-2', 'stylized-nature-megakit/pine-3',
  'stylized-nature-megakit/pine-4', 'stylized-nature-megakit/bush-common', 'pirate-kit/environment-rock-2'];
type Lib = Record<string, THREE.Group>;
type Ctx = {L: Lib; scene: THREE.Scene; camera: THREE.PerspectiveCamera; env: THREE.DataTexture; renderer: THREE.WebGLRenderer; look: number[]; dof: number};
type Upd = (f: number, l: number, u: number) => void;
const cam = (c: Ctx, p: number[], t: number[], fov = 40) => { c.look = t; c.camera.fov = fov; c.camera.updateProjectionMatrix(); c.camera.position.set(p[0], p[1], p[2]); c.camera.lookAt(t[0], t[1], t[2]); };
const pop = (f: number, f0: number) => f < f0 ? 0 : 1 + .35 * Math.exp(-6 * (f - f0) / FPS) * Math.cos(18 * (f - f0) / FPS) - Math.exp(-14 * (f - f0) / FPS);
const std = (c: string, rough = .75, metal = 0) => new THREE.MeshStandardMaterial({color: c, roughness: rough, metalness: metal});
const shadows = <O extends THREE.Object3D>(o: O) => { o.traverse(x => { const m = x as THREE.Mesh; if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], p: number[] = [0, 0, 0]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(p[0], p[1], p[2]); b.castShadow = b.receiveShadow = true; return b; };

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

const CANVAS = '#c9b68c', DENIM = '#34558f', STITCH = '#e3a43a';
/** work pants seen from the front, in a 600 x 800 canvas. col = cloth; rivets 0..4 = how many pocket-corner rivets are in;
 *  tear 0..1 opens the left pocket's lower corner; ring = a pulsing ring at a point; blue 0..1 wipes canvas -> denim from the top. */
const RIVETS: [number, number][] = [[178, 152], [96, 262], [422, 152], [504, 262]];
const WATCH = [392, 160, 70, 64];   // the little watch pocket inside the right front pocket (x, y, w, h)
const drawPants = (g: CanvasRenderingContext2D, o: {col?: string; blue?: number; rivets?: number; tear?: number; ring?: [number, number, number]; watch?: boolean} = {}) => {
  const outline = (): void => { g.beginPath(); g.moveTo(86, 70); g.lineTo(514, 70); g.lineTo(540, 330); g.lineTo(560, 770); g.lineTo(350, 770); g.lineTo(300, 360);
    g.lineTo(250, 770); g.lineTo(40, 770); g.lineTo(60, 330); g.closePath(); };
  const paint = (col: string, stitch: string) => { outline(); g.fillStyle = col; g.fill();
    g.save(); outline(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 3; for (let x = -800; x < 800; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 800, 800); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(86, 70, 428, 46); g.restore();
    g.setLineDash([10, 7]); g.strokeStyle = stitch; g.lineWidth = 4;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(300 + s * 122, 116); g.quadraticCurveTo(300 + s * 150, 230, 300 + s * 204, 262); g.stroke(); }
    g.beginPath(); g.moveTo(300, 116); g.lineTo(300, 300); g.stroke(); g.beginPath(); g.moveTo(330, 116); g.quadraticCurveTo(334, 260, 300, 300); g.stroke();
    g.strokeRect(WATCH[0], WATCH[1], WATCH[2], WATCH[3]); g.beginPath(); g.moveTo(90, 108); g.lineTo(510, 108); g.stroke(); g.setLineDash([]); };
  const b = o.blue ?? 0, base = o.col ?? CANVAS;
  paint(base, '#8a7448');
  if (b > 0) { g.save(); g.beginPath(); g.rect(0, 0, 600, 800 * b); g.clip(); paint(DENIM, STITCH); g.restore(); }
  outline(); g.lineWidth = 9; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(300 + s * 122, 116); g.quadraticCurveTo(300 + s * 140, 220, 300 + s * 204, 262); g.lineWidth = 7; g.stroke(); }
  for (let i = 0; i < 5; i++) { const x = 120 + i * 90; g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 74, 14, 40); }
  g.beginPath(); g.arc(300, 92, 12, 0, 7); g.fillStyle = '#c8a24a'; g.fill(); g.lineWidth = 4; g.stroke();
  const tear = o.tear ?? 0; if (tear > 0) { const [x, y] = RIVETS[1]; g.beginPath(); g.moveTo(x + 4, y - 10);
    for (let i = 0; i <= 6; i++) g.lineTo(x + 6 + i * 9 * tear + (i % 2 ? 8 : -4) * tear, y - 6 + i * 12 * tear);
    g.lineTo(x - 2, y + 70 * tear); g.closePath(); g.fillStyle = '#2a2018'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
  RIVETS.slice(0, Math.round(o.rivets ?? 0)).forEach(([x, y]) => { const r = 13, gr = g.createRadialGradient(x - 4, y - 4, 2, x, y, r);
    gr.addColorStop(0, '#ffe2b0'); gr.addColorStop(.5, '#d08a4a'); gr.addColorStop(1, '#8a4a22'); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = gr; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); });
  if (o.ring && o.ring[2] > 0) { const [x, y, k] = o.ring; g.beginPath(); g.arc(x, y, 34 + 8 * k, 0, 7); g.lineWidth = 12; g.strokeStyle = `rgba(255,216,74,${k})`; g.stroke(); g.lineWidth = 3; g.strokeStyle = `rgba(26,26,26,${k})`; g.stroke(); }
};
const pantsSheet = (stand = false, hM = 1.0) => sheet(hM * .75, hM, 600, (g) => drawPants(g), stand);

// ---------- cast (reference style) ----------
const CUTTER = refStyle({jacket: '#b8343a', pants: CANVAS, boots: '#3a2618', hat: 'hair', hair: '#5a3a1e', moustache: '#5a3a1e', buttons: '#2a1a12'});
const WIFE = refStyle({jacket: '#4a6aa8', pants: '#3a3a4a', boots: '#2a1a12', hat: 'hair', hair: '#8a4a22', dress: '#4a6aa8'});
const DAVIS = refStyle({jacket: '#3e3a46', pants: '#2e2c34', boots: '#1a1a1a', hat: 'hair', hair: '#2a1e16', moustache: '#2a1e16', buttons: '#c9a24a'});
const LEVI = refStyle({jacket: '#1f1f26', pants: '#2a2a30', boots: '#111111', hat: 'tophat', moustache: '#6a5a4a', buttons: '#d0d0d0'});
const WORKERS = ['#7a5a3a', '#5a6a3a', '#8a3a2a', '#3a4a6a', '#6a3a5a'].map((j, i) => refStyle({jacket: j, pants: i % 2 ? '#4a4038' : DENIM, boots: '#2a1a12', hat: 'cap', cap: ['#4a3a2a', '#2a3a4a', '#6a2a2a'][i % 3]}));
/** tailor's yellow tape measure round the neck (torso hook) */
const tape: Costume = {torso: k => { const u = k.u, [L, R] = k.shoulders; for (const [s, x] of [[-1, L[0] + 18 * u], [1, R[0] - 18 * u]] as const)
  k.p.line([[x, k.chin + 4 * u], [x + s * 4 * u, k.torsoBot - 40 * u]], '#f2c94a', 9 * u); }};
const blinkAt = (t: number) => (t % 3.1) < .12;
type Actor = {k: Card; draw: (o: Outfit, opts: Parameters<typeof bodyFront>[2]) => void};
const actor = (c: Ctx, at: number[], h = 1.75, seed = 1, o: Outfit = DAVIS): Actor => { const k = new Card(h, 1.2); k.mesh.position.set(at[0], at[1], at[2]); c.scene.add(k.mesh);
  const a = {k, draw: (oo: Outfit, opts: Parameters<typeof bodyFront>[2]) => { k.draw((p: Pen) => bodyFront(p, oo, {mode: 'stand', seed, ...opts})); }}; a.draw(o, {}); return a; };
const act = (a: Actor, o: Outfit, t: number, expr: Expr, opts: Partial<Parameters<typeof bodyFront>[2]> = {}) => a.draw(o, {expr, blink: blinkAt(t + (a.k.mesh.position.x * 3)), ...opts});
const closeUp = (c: Ctx, a: Actor, push: number, dist = 1.9, y = 1.55) => { const p = a.k.mesh.position; c.dof = 4; cam(c, [p.x, y + .05, p.z + dist - .25 * push], [p.x, y - .02, p.z], 40); };
/** both hands up holding a tool over the head (overhead = 1) or down at the front (0) */
const twoHands = (lift: number) => (side: -1 | 1, S: P, g: {u: number; HH: number; chin: number}) => {
  const hy = lerp(g.chin + .55 * g.HH, g.chin - 1.05 * g.HH, lift), hx = 300 + side * lerp(18, 8, lift) * g.u;
  return [S, [S[0] + side * 34 * g.u, (S[1] + hy) / 2 + 14 * g.u * (1 - lift)], [hx, hy]] as P[]; };
/** the axe in both hands: lift 1 = raised overhead, 0 = swung down and to the right into the log */
const axe = (lift: number): Costume => ({hand: k => { const [a, b] = k.hands; if (!a || !b) return; const u = k.u, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
  const ang = lerp(.55, -1.75, lift), dx = Math.cos(ang), dy = Math.sin(ang), L = 118 * u, ex = x + dx * L, ey = y + dy * L;
  k.p.line([[x - dx * 30 * u, y - dy * 30 * u], [ex, ey]], '#a8784a', 11 * u);
  const nx = -dy, ny = dx, s = lift > .5 ? -1 : 1;   // blade sticks out on the leading side
  k.p.poly([[ex - dx * 8 * u, ey - dy * 8 * u], [ex + nx * s * 44 * u - dx * 12 * u, ey + ny * s * 44 * u - dy * 12 * u], [ex + nx * s * 50 * u + dx * 20 * u, ey + ny * s * 50 * u + dy * 20 * u], [ex + dx * 14 * u, ey + dy * 14 * u]], '#b9c0c8', 4 * u); }});
const hammerIn = (side: 0 | 1, up: number): Costume => ({hand: k => { const [x, y] = k.hands[side] ?? k.hands[0]; const u = k.u;
  k.p.line([[x, y], [x + 50 * u, y - 70 * u * (up > .5 ? 1 : .3)]], '#8a5a32', 9 * u); const hx = x + 50 * u, hy = y - 70 * u * (up > .5 ? 1 : .3);
  k.p.poly([[hx - 22 * u, hy - 14 * u], [hx + 26 * u, hy - 14 * u], [hx + 26 * u, hy + 8 * u], [hx - 22 * u, hy + 8 * u]], '#5a5e66', 4 * u); }});

// ---------- sets (look v2: library models + approved light rig) ----------
/** pine woods in Nevada: grass, pines behind, a chopping log at x = .55 */
const woods = (c: Ctx) => { lightRig(c.renderer, c.scene, c.env); const s = c.scene;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), std('#5b7a32', 1)); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; s.add(gr);
  s.add(grassField(90000, -6, 6, -7, 4, (x, z) => Math.hypot(x - .2, z) < .9));
  const dirt = new THREE.Mesh(new THREE.CircleGeometry(1.0, 40), std('#7a6040', 1)); dirt.rotation.x = -Math.PI / 2; dirt.position.set(.2, .004, 0); dirt.receiveShadow = true; s.add(dirt);
  ([[-3.2, -5, 'pine-1', 1.3], [3.6, -6.5, 'pine-2', 1.4], [-6.5, -10, 'pine-3', 1.6], [7, -12, 'pine-4', 1.6], [0.6, -14, 'pine-2', 1.8], [-1.4, -8, 'pine-4', 1.2]] as const)
    .forEach(([x, z, id, k]) => s.add(place(c.L, `stylized-nature-megakit/${id}`, x, 0, z, x, k)));
  s.add(place(c.L, 'stylized-nature-megakit/bush-common', -2.2, 0, -1.8)); s.add(place(c.L, 'pirate-kit/environment-rock-2', 2.4, 0, -1.2, 0, .4));
  const log = new THREE.Group(), bark = std('#6a4426', 1); log.add(new THREE.Mesh(new THREE.CylinderGeometry(.26, .29, .45, 18), bark));
  const top = new THREE.Mesh(new THREE.CircleGeometry(.255, 24), std('#d8b07a', .9)); top.rotation.x = -Math.PI / 2; top.position.y = .226; log.add(top);
  log.children[0].position.y = 0; log.position.set(.42, .225, .28); s.add(shadows(log)); return log; };
/** Davis's tailor shop: plank floor, plaster walls with a window, shelves of cloth bolts, a big counter (top height returned) */
const shop = (c: Ctx, bolts = true) => { lightRig(c.renderer, c.scene, c.env); const s = c.scene; s.background = new THREE.Color('#2a2224'); s.fog = null;
  for (let x = -4; x <= 4; x += 2) for (let z = -2; z <= 4; z += 2) s.add(place(c.L, 'medieval-village-megakit/floor-wooddark', x, 0, z));
  for (let i = 0; i < 5; i++) { const x = -4 + i * 2; s.add(place(c.L, i === 3 ? 'medieval-village-megakit/wall-plaster-window-wide-round' : 'medieval-village-megakit/wall-plaster-straight', x, 0, -2.4)); }
  const inside = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 3), new THREE.MeshStandardMaterial({color: '#9fc4e8', side: THREE.BackSide})); inside.position.set(0, 3, -4); s.add(inside);
  const sunIn = new THREE.DirectionalLight('#fff0d6', 1.3); sunIn.position.set(-3, 5, 4); s.add(sunIn);
  s.add(place(c.L, 'fantasy-props-megakit/lantern-wall', -1.6, 1.9, -2.15));
  if (bolts) { const sh = place(c.L, 'fantasy-props-megakit/shelf-simple', -.4, 0, -2.0); s.add(sh); const top = new THREE.Box3().setFromObject(sh);
    ['#c9b68c', '#34558f', '#8a3a2a', '#2a4a8a', '#d8d0c0', '#4a6a3a'].forEach((col, i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .6, 20), std(col, .9));
      b.rotation.z = Math.PI / 2; b.position.set(-.4 + ((i % 3) - 1) * .02, top.min.y + .55 + Math.floor(i / 3) * .5, -2.0 + .05 * (i % 3)); s.add(shadows(b)); }); }
  s.add(place(c.L, 'fantasy-props-megakit/barrel', 2.6, 0, -1.7)); s.add(place(c.L, 'fantasy-props-megakit/crate-wooden', -2.7, 0, -1.6, .3));
  const ct = place(c.L, 'fantasy-props-megakit/table-large', 0, 0, .2); s.add(ct); return new THREE.Box3().setFromObject(ct).max.y; };
/** Reno main street, 1870s: dirt road, timber/plaster fronts, the shop door at x = 1.6 */
const street = (c: Ctx) => { lightRig(c.renderer, c.scene, c.env); const s = c.scene;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), std('#9a7a52', 1)); road.rotation.x = -Math.PI / 2; road.receiveShadow = true; s.add(road);
  for (let i = 0; i < 9; i++) { const x = -8 + i * 2; s.add(place(c.L, i === 5 ? 'medieval-village-megakit/wall-plaster-window-wide-round' : i % 2 ? 'medieval-village-megakit/wall-plaster-straight' : 'medieval-village-megakit/wall-unevenbrick-straight', x, 0, -2.6)); }
  const inside = new THREE.Mesh(new THREE.BoxGeometry(18, 7, 3), new THREE.MeshStandardMaterial({color: '#2a2020', side: THREE.BackSide})); inside.position.set(0, 3.5, -4.2); s.add(inside);
  const sign = sheet(1.8, .45, 900, (g, w, h) => { g.fillStyle = '#5a3a22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a1a10'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
    text(g, 'J. DAVIS · TAILOR', w / 2, h / 2 + 4, h * .5, '#f2e2b8'); }, true); sign.position.set(1.0, 3.0, -2.45); s.add(sign);
  s.add(place(c.L, 'fantasy-props-megakit/barrel', -2.6, 0, -1.9)); s.add(place(c.L, 'fantasy-props-megakit/crate-wooden', 3.6, 0, -1.9, .4)); };

// ---------- the 17 pictures ----------
const B: Record<number, (c: Ctx) => Upd> = {
  // 1 L01 "Blue jeans were invented for one woodcutter": frame 1 the axe is already coming down, chips fly; push in on "woodcutter".
  1: c => { const log = woods(c); const a = actor(c, [-.05, 0, .25], 1.8, 3, CUTTER);
    const chips = Array.from({length: 10}, (_, i) => { const m = box(.05, .015, .03, std('#d8b07a', .9)); c.scene.add(m); return {m, v: [(i % 5 - 2) * .6, 1.6 + (i % 3) * .5, .4 + (i % 4) * .2]}; });
    const who = T('L01', 6);
    return (f, l, u) => { const t = l / FPS, ph = (t * 1.25 + .45) % 1, lift = ph < .55 ? smooth(ph / .55) : 1 - smooth((ph - .55) / .12), hit = ph >= .67;
      act(a, CUTTER, t, f >= who ? 'proud' : 'strain', {armPose: twoHands(lift), armFront: true, tilt: 4 * (lift - .5), costume: axe(lift)});
      const e = ((ph - .67 + 1) % 1) / 1.25; chips.forEach(({m, v}) => { m.visible = e < .45; const tt = e; m.position.set(log.position.x + v[0] * tt, .45 + v[1] * tt - 4.9 * tt * tt, log.position.z + v[2] * tt); m.rotation.set(tt * 9, tt * 7, 0); });
      void hit; c.dof = 3; cam(c, [.18, 1.3, lerp(4.6, 3.4, smooth(u))], [.18, 1.0, 0], 40); }; },
  // 2 L02 "In 1870, his wife asked a tailor...": the wife marches into the shop and slaps worn pants on the counter on "asked".
  2: c => { const top = shop(c); const a = actor(c, [-.4, 0, .95], 1.62, 5, WIFE); const pants = pantsSheet(false, .95); c.scene.add(pants); const slap = T('L02', 4);
    return (f, l, u) => { const t = l / FPS, s = smooth((f - slap + 8) / 8); pants.position.set(lerp(-.4, .2, s), top + .03 + .25 * (1 - s), lerp(.9, .45, s)); pants.rotation.z = lerp(.6, .1, s);
      act(a, WIFE, t, f < slap ? 'stern' : 'grin', {armFront: true, armPose: (side, S, g) => side > 0 ? [S, [S[0] + 34 * g.u, S[1] + .2 * g.HH], [S[0] + lerp(30, 70, s) * g.u, g.chin + lerp(.2, .55, s) * g.HH]] as P[] : null});
      c.dof = 2; cam(c, [0, 1.95, 4.0 - .2 * u], [0, 1.0, .45], 40); }; },
  // 3 L02 "...a tailor in Reno, Nevada, for work pants he couldn't destroy": Davis behind the counter lifts the pants, eyebrows up.
  3: c => { const top = shop(c); const a = actor(c, [0, 0, -.35], 1.74, 7, DAVIS); const pants = pantsSheet(true, .62); c.scene.add(pants); const des = T('L02', 15);
    return (f, l, u) => { const t = l / FPS; pants.position.set(.0, top + .12, .15); pants.scale.setScalar(.8); pants.rotation.z = .05 * Math.sin(t * 2);
      act(a, DAVIS, t, f < des ? 'neutral' : 'shock', {costume: tape, armFront: false, armPose: (side, S, g) => [S, [S[0] + side * 30 * g.u, S[1] + .25 * g.HH], [300 + side * 70 * g.u, g.chin + .35 * g.HH]] as P[]});
      closeUp(c, a, u, 2.2, 1.45); }; },
  // 4 L03 "The weak spots ... were the pocket corners, where the seams pull apart": the pants alone; rings on the corners; it rips on "apart".
  4: c => { const top = shop(c, false); const pants = pantsSheet(false, .9); pants.position.set(0, top + .005, .25); c.scene.add(pants);
    const coins = Array.from({length: 6}, (_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .004, 20), std('#d9b44a', .35, .8)); m.castShadow = true; c.scene.add(m); return {m, i}; });
    const ring = T('L03', 7), rip = T('L03', 13);
    return (f, l, u) => { const k = f < ring ? 0 : Math.min(1, (f - ring) / 5) * (.75 + .25 * Math.sin((f - ring) * .4)), tr = smooth((f - rip) / 6);
      pants.redraw(g => drawPants(g, {ring: f < rip ? [RIVETS[1][0], RIVETS[1][1], k] : undefined, tear: tr}));
      const cx = (RIVETS[1][0] / 600 - .5) * .675, cz = .25 + (RIVETS[1][1] / 800 - .5) * .9;
      coins.forEach(({m, i}) => { const e = (f - rip - i * 2) / FPS; m.visible = e > 0; if (e <= 0) return; m.position.set(cx - .05 - .25 * e - .02 * i, top + .02, cz + .03 * i + .1 * e); m.rotation.y = e * 8; });
      c.dof = 2; cam(c, [0, top + 1.25, 1.15 - .05 * u], [0, top, .2], 40); }; },
  // 5 L04 "So the tailor, Jacob Davis, hammered...": Davis with a hammer raised, determined; it starts to come down on "hammered".
  5: c => { shop(c); const a = actor(c, [0, 0, -.35], 1.74, 7, DAVIS); const hit = T('L04', 5);
    return (f, l, u) => { const t = l / FPS, up = f < hit - 3 ? 1 : 0; act(a, DAVIS, t, up ? 'stern' : 'strain', {costume: dress(tape, hammerIn(1, up)), armFront: true,
      armPose: (side, S, g) => side > 0 ? [S, [S[0] + 40 * g.u, S[1] - (up ? .25 : -.1) * g.HH], [S[0] + 30 * g.u, S[1] - (up ? .7 : -.35) * g.HH]] as P[] : null});
      closeUp(c, a, u, 2.0, 1.5); }; },
  // 6 L04 "...copper rivets right into them": the pocket corner; a 3D hammer clangs down on "rivets", sparks, a copper rivet appears; four hits.
  6: c => { const top = shop(c, false); const pants = pantsSheet(false, .9); pants.position.set(0, top + .005, .25); c.scene.add(pants);
    const ham = new THREE.Group(); ham.add(box(.03, .28, .03, std('#8a5a32'), [0, .14, 0]), box(.12, .05, .05, std('#5a5e66', .4, .7), [0, .29, 0])); ham.rotation.z = Math.PI; c.scene.add(shadows(ham));
    const sparks = Array.from({length: 8}, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.004, 6, 4), new THREE.MeshBasicMaterial({color: '#ffd080'})); m.layers.set(NOINK); c.scene.add(m); return {m, d: [Math.cos(i * .8), 1 + (i % 3) * .4, Math.sin(i * .8)]}; });
    const hits = [T('L04', 7), T('L04', 8), T('L04', 9), T('L04', 10)];
    return (f, l, u) => { const n = hits.filter(h => f >= h).length, last = hits[Math.max(0, n - 1)], idx = Math.min(3, n);
      pants.redraw(g => drawPants(g, {rivets: n, ring: n ? [RIVETS[n - 1][0], RIVETS[n - 1][1], Math.max(0, 1 - (f - last) / 10)] : undefined}));
      const tgt = RIVETS[Math.min(3, Math.max(0, n === 4 ? 3 : idx))], next = hits[Math.min(3, n)], sw = n === 4 ? 1 : Math.max(0, Math.min(1, (next - f) / 6));
      const tx = (tgt[0] / 600 - .5) * .675, tz = .25 + (tgt[1] / 800 - .5) * .9; ham.position.set(tx + .05, top + .02 + .3 * sw, tz); ham.rotation.z = Math.PI - .9 * sw;
      const e = (f - last) / FPS; const p0 = RIVETS[Math.max(0, n - 1)], sx = (p0[0] / 600 - .5) * .675, sz = .25 + (p0[1] / 800 - .5) * .9;
      sparks.forEach(({m, d}) => { m.visible = n > 0 && e < .25; m.position.set(sx + d[0] * .4 * e, top + .02 + d[1] * .8 * e - 4.9 * e * e, sz + d[2] * .4 * e); });
      c.dof = 2; cam(c, [kick(f - last, .006), top + .95, .95], [0, top, .2], 40); }; },
  // 7 L05 "But the first pairs weren't even blue. They were tough canvas.": tan canvas pants hang in close-up; on "blue" a blue swatch
  //   is held against them and pulled away again; on "canvas" a fist knocks on the stiff cloth (it doesn't move).
  7: c => { shop(c); const pants = pantsSheet(true, 1.1); pants.position.set(0, 1.0, 1.0); c.scene.add(pants); pants.redraw(g => drawPants(g, {rivets: 4}));
    const sw = sheet(.18, .18, 200, (g, w, h) => { g.fillStyle = DENIM; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1a1a'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); }, true); c.scene.add(sw);
    const blue = T('L05', 6), canv = T('L05', 10);
    return (f, l, u) => { const k = f < blue ? 0 : Math.max(0, 1 - Math.max(0, f - blue - 14) / 8) * Math.min(1, (f - blue) / 5); sw.visible = k > .01; sw.position.set(.5 - .3 * k, 1.1, 1.05);
      pants.rotation.z = f >= canv ? .01 * Math.sin((f - canv) * 2) * Math.exp(-(f - canv) / 6) : 0;
      c.dof = 2; cam(c, [0, 1.0, 2.75 - .1 * u], [0, 1.0, 1.0], 40); }; },
  // 8 L06 "Then he switched to blue denim": a bolt of blue denim rolls across the counter toward the camera and unrolls.
  8: c => { const top = shop(c); const roll = new THREE.Group(), rm = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .7, 32), std(DENIM, .9)); rm.rotation.z = Math.PI / 2; roll.add(rm); c.scene.add(shadows(roll));
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.7, 1), std(DENIM, .9)); cloth.rotation.x = -Math.PI / 2; cloth.receiveShadow = true; c.scene.add(cloth); const go = T('L06', 3);
    return (f, l, u) => { const s = smooth((f - go) / 20), z = lerp(-.4, .55, s); roll.position.set(0, top + .11, z); rm.rotation.x = -s * 9;
      cloth.visible = s > .01; cloth.scale.y = Math.max(.001, z + .4); cloth.position.set(0, top + .003, (z - .4) / 2);
      c.dof = 2; cam(c, [0, top + .75, 1.45 - .1 * u], [0, top, .1], 40); }; },
  // 9 L06 "Now they were blue jeans": the pants wipe from canvas to blue denim with orange stitching, a sparkle.
  9: c => { shop(c); const pants = pantsSheet(true, 1.1); pants.position.set(0, 1.0, 1.0); c.scene.add(pants); const go = T('L06', 9) - 4;
    return (f, l, u) => { const b = smooth((f - go) / 10); pants.redraw(g => drawPants(g, {rivets: 4, blue: b})); pants.scale.setScalar(b > 0 && b < 1 ? 1.02 : 1);
      c.dof = 2; cam(c, [0, 1.0, 2.8 - .1 * u], [0, 1.0, 1.0], 40); }; },
  // 10 L07 "Railroad workers all wanted a pair": a queue of railroad workers down the street to the shop door, one dances in new blue jeans.
  10: c => { street(c); const q = WORKERS.map((o, i) => { const a = actor(c, [1.0 - i * .85, 0, -1.2 + i * .55], 1.72 + (i % 2) * .06, 11 + i, o); return {a, o}; });
    return (f, l, u) => { const t = l / FPS; q.forEach(({a, o}, i) => act(a, o, t, i === 0 ? 'grin' : i % 2 ? 'whistle' : 'smile', {phase: t * 1.2 + i * .3, mode: 'stand', tilt: 2 * Math.sin(t * 3 + i)}));
      c.dof = 1; cam(c, [-2.6, 1.6, 4.4 - .3 * u], [-.6, 1.2, -.8], 40); }; },
  // 11 L07 "...and soon he couldn't keep up": Davis buried behind a growing pile of jeans on the counter, sweating, arms flailing.
  11: c => { const top = shop(c); const a = actor(c, [0, 0, -.35], 1.74, 7, DAVIS);
    const pile = Array.from({length: 22}, (_, i) => { const p = pantsSheet(false, .5); p.redraw(g => drawPants(g, {rivets: 4, blue: 1})); p.rotation.z = (i * 47 % 9 - 4) * .2; c.scene.add(p); return p; });
    return (f, l, u) => { const t = l / FPS, n = Math.min(pile.length, Math.floor(t * 9)); pile.forEach((p, i) => { p.visible = i < n; p.position.set(((i * 37) % 7 - 3) * .09, top + .01 + i * .022, .1 + ((i * 13) % 5 - 2) * .05); });
      act(a, DAVIS, t, 'nervous', {costume: tape, armPose: (side, S, g) => [S, [S[0] + side * 40 * g.u, S[1] - .1 * g.HH], [S[0] + side * 30 * g.u, S[1] - .55 * g.HH + 14 * g.u * Math.sin(t * 14 + side)]] as P[]});
      closeUp(c, a, u, 2.4, 1.35); }; },
  // 12 L08 "So he asked the man who sold him his cloth for help": Davis writes a letter at the counter, pen racing, licks the envelope.
  12: c => { const top = shop(c); const a = actor(c, [0, 0, -.35], 1.74, 7, DAVIS); const letter = sheet(.28, .36, 600, (g, w, h) => { g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, w, h);
      text(g, 'Dear Mr. Strauss,', w * .5, h * .12, w * .08, '#2a2a2a'); g.strokeStyle = '#6a6a7a'; g.lineWidth = 3; for (let y = h * .22; y < h * .9; y += h * .06) { g.beginPath(); g.moveTo(w * .1, y); g.lineTo(w * (.6 + .3 * ((y * 7) % 1)), y); g.stroke(); } });
    letter.position.set(.1, top + .004, .35); letter.rotation.z = .12; c.scene.add(letter);
    return (f, l, u) => { const t = l / FPS; act(a, DAVIS, t, 'lick', {costume: tape, armFront: true, look: .6,
      armPose: (side, S, g) => side > 0 ? [S, [S[0] + 26 * g.u, S[1] + .35 * g.HH], [300 + (20 + 16 * Math.sin(t * 22)) * g.u, g.chin + .78 * g.HH]] as P[] : null});
      c.dof = 3; cam(c, [0, 1.75, 2.0 - .1 * u], [0, 1.2, .1], 40); }; },
  // 13 L08 "...Levi Strauss": Levi Strauss in a top hat beside bolts of blue denim; he and Davis shake hands on "Strauss".
  13: c => { shop(c); const d = actor(c, [-.42, 0, -.2], 1.74, 7, DAVIS), lv = actor(c, [.42, 0, -.2], 1.78, 13, LEVI); const shake = T('L08', 13) - 6;
    return (f, l, u) => { const t = l / FPS, k = smooth((f - shake) / 6), pump = f >= shake + 6 ? .04 * Math.sin((f - shake) * .9) : 0;
      act(d, DAVIS, t, f >= shake ? 'grin' : 'neutral', {costume: tape, armFront: true, armPose: (side, S, g) => side > 0 ? [S, [S[0] + 30 * g.u, S[1] + .35 * g.HH], [S[0] + lerp(30, 120, k) * g.u, g.chin + (.5 + pump * 10) * g.HH]] as P[] : null});
      act(lv, LEVI, t, f >= shake ? 'smile' : 'proud', {armFront: true, armPose: (side, S, g) => side < 0 ? [S, [S[0] - 30 * g.u, S[1] + .35 * g.HH], [S[0] - lerp(30, 120, k) * g.u, g.chin + (.5 + pump * 10) * g.HH]] as P[] : null});
      c.dof = 2; cam(c, [0, 1.5, 3.2 - .2 * u], [0, 1.25, -.2], 40); }; },
  // 14 L09 "In 1873, they patented it": the patent paper slams onto the counter, a red seal stamps on "patented".
  14: c => { const top = shop(c, false); const doc = sheet(.4, .52, 900, () => {}); c.scene.add(doc); const land = A(14) + 6, seal = T('L09', 3);
    return (f, l, u) => { const e = (f - land) / FPS; doc.position.set(0, e < 0 ? top + .004 + 6 * e * e : top + .004, .25); doc.rotation.z = e < 0 ? -.6 * e : .03;
      doc.redraw((g, w, h) => { g.fillStyle = '#f3ead2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a7a5a'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
        text(g, 'UNITED STATES', w / 2, h * .1, w * .07, '#3a2a1a'); text(g, 'PATENT OFFICE', w / 2, h * .17, w * .07, '#3a2a1a'); text(g, 'No. 139,121', w / 2, h * .3, w * .11, '#1a1a1a');
        text(g, 'J. W. Davis & Levi Strauss & Co.', w / 2, h * .4, w * .05, '#3a2a1a'); text(g, 'Fastening Pocket-Openings', w / 2, h * .47, w * .05, '#3a2a1a');
        g.save(); g.translate(w * .5, h * .7); g.scale(.4, .4); g.translate(-300, -400); drawPants(g, {rivets: 4, blue: 1}); g.restore(); text(g, 'May 20, 1873', w / 2, h * .93, w * .06, '#3a2a1a');
        if (f >= seal) { const k = Math.min(1, pop(f, seal)); g.save(); g.translate(w * .8, h * .58); g.scale(2.2 - 1.2 * k, 2.2 - 1.2 * k); g.beginPath(); g.arc(0, 0, w * .1, 0, 7); g.fillStyle = '#c22a2a'; g.fill();
          g.lineWidth = 8; g.strokeStyle = '#8a1a1a'; g.stroke(); text(g, '1873', 0, 4, w * .06, '#ffe0c0'); g.restore(); } });
      c.dof = 1; cam(c, [kick(f - seal, .005), top + .7, .7 - .05 * u], [0, top, .2], 40); }; },
  // 15 L09 "And Levi's still sells them today": the same riveted pocket corner, but on a pair of modern jeans in a shop stack.
  15: c => { const top = shop(c, false); const stack = Array.from({length: 7}, (_, i) => { const p = pantsSheet(false, .55); p.redraw(g => drawPants(g, {rivets: 4, blue: 1})); p.position.set(0, top + .01 + i * .03, .2); p.rotation.z = (i % 2 ? .04 : -.03); c.scene.add(p); return p; });
    const tag = sheet(.12, .06, 300, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1a1a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); text(g, 'TODAY', w / 2, h / 2 + 2, h * .5, '#c22a2a'); });
    tag.position.set(.1, top + .23, .32); tag.rotation.z = -.2; c.scene.add(tag); const at = T('L09', 10);
    return (f, l, u) => { stack.forEach((p, i) => { p.visible = true; }); tag.visible = f >= at - 4; tag.scale.setScalar(Math.max(.01, Math.min(1, pop(f, at - 4))));
      c.dof = 1; cam(c, [0, top + .8, .85 - .05 * u], [0, top + .1, .2], 40); }; },
  // 16 L10 "Oh, and that tiny front pocket?": the pants, a ring pulses round the little watch pocket on "tiny".
  16: c => { shop(c); const pants = pantsSheet(true, 1.1); pants.position.set(0, 1.0, 1.0); c.scene.add(pants); const at = T('L10', 3);
    return (f, l, u) => { const k = f < at ? 0 : Math.min(1, (f - at) / 5) * (.75 + .25 * Math.sin((f - at) * .4)); pants.redraw(g => drawPants(g, {rivets: 4, blue: 1, ring: [WATCH[0] + WATCH[2] / 2, WATCH[1] + WATCH[3] / 2, k]}));
      const z = smooth(u); c.dof = 2; cam(c, [lerp(0, .12, z), lerp(1.0, 1.31, z), lerp(2.8, 1.75, z)], [lerp(0, .12, z), lerp(1.0, 1.31, z), 1.0], 40); }; },
  // 17 L10 "It was for a pocket watch": back in the woods, the woodcutter pulls a gold watch from the tiny pocket, checks it, and
  //   swings the axe again (the same swing as frame 1, so the replay loops).
  17: c => { woods(c); const a = actor(c, [-.05, 0, .25], 1.8, 3, CUTTER); const pull = T('L10', 10) - 4, swing = T('L10', 11) + 10;
    const watch: Costume = {hand: k => { const [x, y] = k.hands[1] ?? k.hands[0], u = k.u; k.p.ell(x + 4 * u, y - 18 * u, 17 * u, 17 * u, '#e2b84a', 4 * u); k.p.ell(x + 4 * u, y - 18 * u, 11 * u, 11 * u, '#fff8e0', 2 * u);
      k.p.stroke([[x + 4 * u, y - 18 * u], [x + 4 * u, y - 25 * u]], 2.5 * u); k.p.stroke([[x + 4 * u, y - 18 * u], [x + 9 * u, y - 18 * u]], 2.5 * u); k.p.stroke([[x + 4 * u, y - 1 * u], [x - 12 * u, y + 30 * u]], 2 * u, '#c9a24a'); }};
    return (f, l, u) => { const t = l / FPS;
      if (f < swing) { const k = smooth((f - pull) / 6); act(a, CUTTER, t, f < pull ? 'neutral' : 'proud', {costume: f >= pull ? watch : {}, look: f >= pull ? .5 : 0,
        armPose: (side, S, g) => side > 0 ? [S, [S[0] + 26 * g.u, S[1] + .3 * g.HH], [S[0] + lerp(16, 22, k) * g.u, g.chin + lerp(.85, .35, k) * g.HH]] as P[] : null}); }
      else { const ph = Math.min(.66, ((f - swing) / FPS) * 1.25), lift = ph < .55 ? smooth(ph / .55) : 1 - smooth((ph - .55) / .12);
        act(a, CUTTER, t, 'strain', {armPose: twoHands(lift), armFront: true, tilt: 4 * (lift - .5), costume: axe(lift)}); }
      c.dof = 3; cam(c, [.18, 1.3, lerp(3.4, 4.6, smooth(u))], [.18, 1.0, 0], 40); }; },
};
const placeholder = (c: Ctx): Upd => { shop(c); return () => cam(c, [0, 1.5, 3], [0, 1, 0], 40); };

const captionAt = (t: number) => { // groups of <= 3 words within a line, shown while spoken; active = the word being said
  const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .25); if (idx < 0) return {words: [] as string[], active: -1};
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 3) * 3;
  const grp = W.slice(g, g + 3).filter(w => w.line === W[idx].line);
  const active = grp.findIndex(w => t >= w.start - .03 && t < w.end + .08);
  return {words: grp.map(w => w.word.replace(/\.\.\.|[.,!?:]/g, '')), active};
};

export const JeansShort: React.FC = () => {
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
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, width / height, .02, 3000); camera.layers.enable(NOINK);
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
  return <AbsoluteFill>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block'}} />
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: CAPTION_BOTTOM}}><div style={{transform: `scale(${width / 1080})`, transformOrigin: '50% 100%', display: 'flex', justifyContent: 'center', width: '100%'}}><div style={captionCss(capText)}>
      {cap.words.map((w, i) => <span key={i} style={i === cap.active ? {...captionWord, ...captionActive} : captionWord}>{w}</span>)}</div></div></AbsoluteFill>
  </AbsoluteFill>;
};
export {INK, flatCap, apron};
