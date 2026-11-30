// Can a penny off the Empire State Building kill you? (script v8, owner-approved 2026-11-30). 17 pictures on voice B, ~40 s.
// Opening = the pringles-can experiment: frame 0 = an extreme close-up of the tossed penny tumbling over the abyss, with
// "COULD THIS PENNY KILL SOMEONE?" in big type from frame 0; voice on frame 0. The last shot: the man (wish granted, money
// raining) flips another penny over the ledge and the camera pushes into it, so the replay loops.
// Style (owner): each myth is SHOWN first, tinted, "YOU'D THINK..." (imagined), then "But, <fact>" rewinds it to REALITY.
// The tower is our own stylised setback skyscraper (no logo, no trademarked look beyond the generic stepped silhouette).
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import type {EffectComposer} from 'postprocessing';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, INK, type Expr, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import type {LensBlur} from '../../../../templates/bridge/lensblur';
import {Card, faceCards} from './kit/cards';
import {CAPTION_BOTTOM, captionActive, captionCss, captionWord, lightRig, loadCaptionFont, makePost, place, refStyle, type Rig} from './kit/world';
import {type P} from './kit/acting';
import {explosion, loadFx, type Fx} from './kit/fx';
import {FPS, SHOTS, TOTAL, clamp01, lerp, shotAt, smooth, tw} from './story';
import words from '../../voice/words.json';

export const PENNY_FRAMES = TOTAL;
loadCaptionFont(staticFile('lib/fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
const T = (line: string, i = 0) => Math.round(tw(line, i) * FPS);
const A = (pic: number) => SHOTS.find(s => s.pic === pic)!.a;
const FONT = 'LilitaOneLocal, Arial Black, sans-serif';

const IDS = ['lib/cars/taxi', 'lib/cars/normalcar2', ...['penny', 'skyscraper', 'deck-section', 'city-building-a', 'city-building-b', 'city-building-c', 'city-building-d', 'street-segment', 'street-props', 'tower-base', 'dummy-head', 'banknote', 'concrete-chunks'].map(k => `pd/${k}`)];
type Lib = Record<string, THREE.Group>;
type Ctx = {L: Lib; fx: Fx; scene: THREE.Scene; camera: THREE.PerspectiveCamera; env: THREE.DataTexture; renderer: THREE.WebGLRenderer; look: number[]; dof: number};
type Upd = (f: number, l: number, u: number) => void;
const cam = (c: Ctx, p: number[], t: number[], fov = 40) => { c.look = t; c.camera.fov = fov; c.camera.updateProjectionMatrix(); c.camera.position.set(p[0], p[1], p[2]); c.camera.lookAt(t[0], t[1], t[2]); };
const pop = (f: number, f0: number) => f < f0 ? 0 : 1 + .35 * Math.exp(-6 * (f - f0) / FPS) * Math.cos(18 * (f - f0) / FPS) - Math.exp(-14 * (f - f0) / FPS);
const std = (c: string, rough = .75, metal = 0) => new THREE.MeshStandardMaterial({color: c, roughness: rough, metalness: metal});
const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], p: number[] = [0, 0, 0]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(p[0], p[1], p[2]); b.castShadow = b.receiveShadow = true; return b; };
const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const noInk = <O extends THREE.Object3D>(o: O) => { o.traverse(x => { x.layers.set(NOINK); }); return o; };

// ---------- printed / drawn things ----------
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d')!; draw(g); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return {t, g, cv}; };
const sheet = (wM: number, hM: number, px: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, stand = false) => {
  const w = Math.round(px), h = Math.round(px * hM / wM), ct = canvasTex(w, h, g => draw(g, w, h));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshStandardMaterial({map: ct.t, roughness: .85, transparent: true, alphaTest: .05, side: THREE.DoubleSide}));
  if (!stand) m.rotation.x = -Math.PI / 2; m.castShadow = false; m.receiveShadow = true;
  return Object.assign(m, {redraw: (fn: (g: CanvasRenderingContext2D, w: number, h: number) => void) => { ct.g.clearRect(0, 0, w, h); fn(ct.g, w, h); ct.t.needsUpdate = true; }});
};
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col: string, stroke = 0) => {
  g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (stroke) { g.lineWidth = stroke; g.strokeStyle = '#1a1a1a'; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); };
/** a box whose UVs are in metres / tile size, so one repeating facade texture fits every size */
const tiledBox = (w: number, h: number, d: number, TW: number, TH: number) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv as THREE.BufferAttribute;
  const span = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * span[f][0] / TW, uv.getY(i) * span[f][1] / TH); }
  return g; };
const repeatTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => { const ct = canvasTex(w, h, g => draw(g, w, h)); ct.t.wrapS = ct.t.wrapT = THREE.RepeatWrapping; return ct.t; };

// ---------- Codex models (videos/penny-drop/assets, served at pd/...) ----------
let LIB: Lib = {};
/** clone a node of a library model by name (e.g. one prop out of street-props), re-centred on x/z with its bottom at y = 0 */
const part = (id: string, name: string) => { const src = LIB[id].getObjectByName(name)!; const o = src.clone(true); o.position.set(0, 0, 0); o.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(o); o.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); const g = new THREE.Group(); g.add(o); return shadows(g); };
const shadows = <O extends THREE.Object3D>(o: O) => { o.traverse(x => { const m = x as THREE.Mesh; if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
const model = (id: string, p: number[] = [0, 0, 0], ry = 0, s = 1) => { const o = shadows(LIB[id].clone(true)); o.position.set(p[0], p[1], p[2]); o.rotation.y = ry; o.scale.setScalar(s); return o; };

// ---------- the penny (2.5 g, 19.05 mm x 1.52 mm, copper plated): Codex "penny", faces turned to +-Y ----------
const PR = .0095, PH = .00152;
const penny = () => { const g = new THREE.Group(), m = model('pd/penny'); m.rotation.x = Math.PI / 2; g.add(m); return g; };
/** a soft additive glint that keeps a far penny visible: call at(p, camPos) each frame */
const glintTex = repeatTex(64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(.25, 'rgba(255,190,110,.7)'); gr.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const glint = (c: Ctx, px = .022) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glintTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false})); s.layers.set(NOINK); c.scene.add(s);
  return (p: THREE.Vector3, on = 1) => { const d = c.camera.position.distanceTo(p); s.position.copy(p); s.scale.setScalar(d * px * Math.tan(c.camera.fov * Math.PI / 360) * on + 1e-5); s.visible = on > 0; }; };

// ---------- the tower: Codex "skyscraper" (1930s setback tower, deck at 320 m, lower roof at 300 m); centred on the origin ----------
const Y_DECK = 320, Z_PAR = 10, Y_LEDGE = 300, Z_LEDGE = 13;   // observation deck floor + its parapet line; the lower roof below it
/** the tower; deck = true swaps its plain deck for two detailed deck-section tiles along the +z front (the close-up shots) */
const tower = (s: THREE.Scene, deck = false) => { const g = model('pd/skyscraper'); s.add(g);
  if (deck) { for (const n of ['deck_parapet', 'deck_floor']) g.getObjectByName(n)!.visible = false;
    for (const x of [-6.5, 6.5]) { const d = model('pd/deck-section', [x, Y_DECK, Z_PAR - 2.75], Math.PI); d.scale.x = 26 / 24; s.add(d); } }
  return g; };
/** the city: Codex buildings a-d on a 70 m grid near the tower, plain blocks further out (fog) */
const CITY_TEX = ['#b98b6e', '#9aa6b2', '#c9bea6', '#8b6f5e', '#a9b4a0'].map(col => new THREE.MeshStandardMaterial({roughness: .85, map: repeatTex(128, 256, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h);
  for (let b = 0; b < 3; b++) for (let f = 0; f < 6; f++) { g.fillStyle = 'rgba(30,38,50,.75)'; g.fillRect(b * w / 3 + 8, f * h / 6 + 8, w / 3 - 16, h / 6 - 18); } })}));
const BLD = ['a', 'b', 'c', 'd'].map(k => `pd/city-building-${k}`);
const city = (s: THREE.Scene, R = 9, near = 4) => { const roof = std('#8a8a86', .9);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), std('#5d6064', .95)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  for (let gx = -R; gx <= R; gx++) for (let gz = -R; gz <= R; gz++) { if (gx === 0 && gz === 0) continue; const i = (gx + 20) * 50 + gz + 20, cx = gx * 70, cz = gz * 70;
    if (Math.max(Math.abs(gx), Math.abs(gz)) <= near) {   /* two Codex buildings per block, facing the avenues */
      for (let k = 0; k < 2; k++) { const id = BLD[Math.floor(rnd(i, 20 + k) * 4)], sc = .85 + rnd(i, 23 + k) * .35;
        s.add(model(id, [cx + (k ? 16 : -16), 0, cz + (rnd(i, 26 + k) - .5) * 18], Math.floor(rnd(i, 29 + k) * 4) * Math.PI / 2, sc)); }
      continue; }
    const n = 1 + Math.floor(rnd(i, 1) * 3);
    for (let k = 0; k < n; k++) { const w = 14 + rnd(i, 2 + k) * 22, d = 14 + rnd(i, 5 + k) * 22;
      const h = (12 + Math.pow(rnd(i, 8 + k), 2.2) * 150) * (k === 0 ? 1 : .7), m = CITY_TEX[Math.floor(rnd(i, 11 + k) * 5)];
      const b = new THREE.Mesh(tiledBox(w, h, d, 9, 18), [m, m, roof, roof, m, m]); b.position.set(cx + (rnd(i, 14 + k) - .5) * 24, h / 2, cz + (rnd(i, 17 + k) - .5) * 24); b.castShadow = b.receiveShadow = true; s.add(b); } } };
/** light + far fog for the tall views; the sun's small shadow box follows `at` */
const skyRig = (c: Ctx, far = 1600) => { const rig = lightRig(c.renderer, c.scene, c.env); c.scene.fog = new THREE.Fog('#b9d3e8', 260, far); return rig; };
const aimSun = (rig: Rig, at: number[]) => { rig.sun.target.position.set(at[0], at[1], at[2]); rig.sun.position.set(at[0] - 13, at[1] + 8, at[2] + 1.5); rig.sun.target.updateMatrixWorld(); };

// ---------- street level in front of the tower (podium face at z = 22): Codex street-segment, tower-base, street-props, buildings ----------
const Y_WALK = .15, Z_HIT = 25;
/** close-up surface detail laid over Codex's flat street (owner: "the street is a grey blob"): 6 x 6 m of sidewalk = 4 x 4 slabs,
 *  mottled concrete, aggregate specks, grooved joints, stains, gum spots, hairline cracks; and an alpha overlay of asphalt wear */
const walkTex = (() => { const N = 2048, ct = canvasTex(N, N, g => { const S = N / 4;
  g.fillStyle = '#c4beb2'; g.fillRect(0, 0, N, N);
  for (let sx = 0; sx < 4; sx++) for (let sz = 0; sz < 4; sz++) { const k = sx * 4 + sz, t = (rnd(k, 1) - .5) * 18;   /* each slab a slightly different tone */
    g.fillStyle = `rgb(${196 + t},${190 + t},${178 + t})`; g.fillRect(sx * S, sz * S, S, S); }
  for (let i = 0; i < 9000; i++) { const v = rnd(i, 2), r = 1 + rnd(i, 3) * 2.5; g.fillStyle = v < .5 ? `rgba(70,64,56,${.12 + rnd(i, 4) * .22})` : `rgba(255,252,244,${.15 + rnd(i, 4) * .25})`;
    g.beginPath(); g.arc(rnd(i, 5) * N, rnd(i, 6) * N, r, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { const x = rnd(i, 7) * N, y = rnd(i, 8) * N, r = 30 + rnd(i, 9) * 120, gr = g.createRadialGradient(x, y, 0, x, y, r);   /* stains */
    gr.addColorStop(0, `rgba(80,70,58,${.08 + rnd(i, 10) * .12})`); gr.addColorStop(1, 'rgba(80,70,58,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 40; i++) { const x = rnd(i, 11) * N, y = rnd(i, 12) * N, r = 5 + rnd(i, 13) * 9;   /* flattened gum */
    g.fillStyle = `rgba(${60 + rnd(i, 14) * 40},${58 + rnd(i, 14) * 30},${56},.8)`; g.beginPath(); g.ellipse(x, y, r, r * .8, rnd(i, 15) * 3, 0, 7); g.fill();
    g.strokeStyle = 'rgba(30,28,26,.6)'; g.lineWidth = 2; g.stroke(); }
  g.lineCap = 'round'; for (let i = 0; i < 9; i++) { let x = rnd(i, 16) * N, y = rnd(i, 17) * N, a = rnd(i, 18) * 6.28; g.strokeStyle = 'rgba(52,46,40,.75)';   /* hairline cracks */
    g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) { a += (rnd(i, 19 + j) - .5) * 1.1; x += Math.cos(a) * 34; y += Math.sin(a) * 34; g.lineWidth = 4 - j * .35; g.lineTo(x, y); } g.stroke(); }
  for (let k = 0; k <= 4; k++) { const v = k * S;   /* tooled joints: dark groove + light lip */
    g.fillStyle = '#6f685e'; g.fillRect(v - 7, 0, 14, N); g.fillRect(0, v - 7, N, 14); g.fillStyle = 'rgba(255,250,240,.55)'; g.fillRect(v + 7, 0, 4, N); g.fillRect(0, v + 7, N, 4);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(v - 30, 0, 23, N); g.fillRect(0, v - 30, N, 23); } });
  ct.t.wrapS = ct.t.wrapT = THREE.RepeatWrapping; ct.t.anisotropy = 16; return ct.t; })();
const roadTex = (() => { const N = 2048, ct = canvasTex(N, N, g => { g.clearRect(0, 0, N, N);   /* one 15 x 15 m tile: no visible repeat across the road */
  for (let i = 0; i < 26000; i++) { g.fillStyle = rnd(i, 1) < .5 ? `rgba(0,0,0,${.2 + rnd(i, 2) * .3})` : `rgba(200,200,205,${.14 + rnd(i, 2) * .22})`; g.fillRect(rnd(i, 3) * N, rnd(i, 4) * N, 2 + rnd(i, 5) * 2, 2 + rnd(i, 5) * 2); }
  for (let i = 0; i < 4; i++) { const cx = rnd(i, 6) * N, cy = rnd(i, 7) * N, R = 90 + rnd(i, 8) * 160; g.fillStyle = `rgba(18,18,20,${.35 + rnd(i, 9) * .25})`;   /* patches: irregular blobs */
    g.beginPath(); for (let k = 0; k < 9; k++) { const ang = k / 9 * 6.283, rr = R * (.65 + .5 * rnd(i, 10 + k)); g.lineTo(cx + Math.cos(ang) * rr * 1.4, cy + Math.sin(ang) * rr); } g.fill(); }
  g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 0; i < 9; i++) { let x = rnd(i, 30) * N, y = rnd(i, 31) * N, a = rnd(i, 32) * 6.28; const n = 4 + Math.floor(rnd(i, 33) * 9), L = 18 + rnd(i, 34) * 30;
    g.strokeStyle = `rgba(10,10,12,${.55 + rnd(i, 35) * .3})`; g.lineWidth = 3 + rnd(i, 36) * 4; g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < n; j++) { a += (rnd(i, 40 + j) - .5) * 1.2; x += Math.cos(a) * L; y += Math.sin(a) * L; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(0,0,0,${.05 + rnd(i, 60) * .08})`; const x = rnd(i, 61) * N, y = rnd(i, 62) * N, r = 40 + rnd(i, 63) * 120; g.beginPath(); g.ellipse(x, y, r * 1.8, r, 0, 0, 7); g.fill(); } });   /* oil / tyre wear */
  ct.t.wrapS = ct.t.wrapT = THREE.RepeatWrapping; return ct.t; })();
/** macro patch under the impact point (0.8 x 0.8 m, 2048 px): aggregate stones, pores, the slab joints at x = 0 and z = 25.12; edges fade out */
const macroTex = (() => { const N = 2048, ct = canvasTex(N, N, g => {
  g.fillStyle = 'rgb(196,190,178)'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 2500; i++) { const x = rnd(i, 1) * N, y = rnd(i, 2) * N, r = 18 + rnd(i, 3) * 60, t = (rnd(i, 4) - .5) * 26;   /* mottling */
    g.fillStyle = `rgba(${196 + t},${190 + t},${178 + t},.35)`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  for (let i = 0; i < 2600; i++) { const x = rnd(i, 5) * N, y = rnd(i, 6) * N, r = 3 + Math.pow(rnd(i, 7), 3) * 16, sh = 120 + rnd(i, 8) * 90, w = (rnd(i, 9) - .5) * 30;   /* aggregate */
    g.fillStyle = `rgb(${sh + w},${sh},${sh - w * .6})`; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + rnd(i, 10), rr = r * (.7 + .5 * rnd(i, 11 + k)); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill();
    g.strokeStyle = 'rgba(60,55,48,.35)'; g.lineWidth = 1.5; g.stroke(); }
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(50,45,40,${.4 + rnd(i, 12) * .4})`; g.beginPath(); g.arc(rnd(i, 13) * N, rnd(i, 14) * N, 1.5 + rnd(i, 15) * 3, 0, 7); g.fill(); }   /* pores */
  const joint = (vert: boolean, at: number) => { const W = 100; g.fillStyle = '#6f685e'; vert ? g.fillRect(at - W / 2, 0, W, N) : g.fillRect(0, at - W / 2, N, W);
    g.fillStyle = 'rgba(40,36,32,.55)'; vert ? g.fillRect(at - W / 6, 0, W / 3, N) : g.fillRect(0, at - W / 6, N, W / 3);
    g.fillStyle = 'rgba(255,250,240,.5)'; vert ? g.fillRect(at + W / 2, 0, 18, N) : g.fillRect(0, at + W / 2, N, 18); };
  joint(true, .5 * N); joint(false, .275 * N);   /* the slab joints of walkTex under the hit: x = 0 and z = 24.82 */
  const img = g.getImageData(0, 0, N, N), d = img.data;   /* soft square fade to transparent at the edges */
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const e = Math.min(x, y, N - 1 - x, N - 1 - y) / (N * .18); d[(y * N + x) * 4 + 3] = Math.round(255 * Math.min(1, e)); }
  g.putImageData(img, 0, 0); }); return ct.t; })();
const streetSkin = (s: THREE.Scene) => {
  const w = walkTex.clone(); w.repeat.set(120 / 6, 5.7 / 6); w.needsUpdate = true;
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(120, 5.7), new THREE.MeshStandardMaterial({map: w, roughness: .92})); walk.rotation.x = -Math.PI / 2; walk.position.set(0, Y_WALK + .003, 22.12 + 2.85); walk.receiveShadow = true; walk.layers.set(NOINK); s.add(walk);
  const far = new THREE.Mesh(walk.geometry, walk.material); far.rotation.x = -Math.PI / 2; far.position.set(0, Y_WALK + .003, 47.15); far.receiveShadow = true; far.layers.set(NOINK); s.add(far);
  const mac = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshStandardMaterial({map: macroTex, transparent: true, depthWrite: false, roughness: .9}));
  mac.rotation.x = -Math.PI / 2; mac.position.set(0, Y_WALK + .004, Z_HIT); mac.receiveShadow = true; mac.renderOrder = 1; mac.layers.set(NOINK); s.add(mac);
  const r = roadTex.clone(); r.repeat.set(120 / 15, 1); r.needsUpdate = true;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(120, 15), new THREE.MeshStandardMaterial({map: r, transparent: true, depthWrite: false, roughness: .95})); road.rotation.x = -Math.PI / 2;
  road.position.set(0, .092, 36); road.receiveShadow = true; road.renderOrder = 1; road.layers.set(NOINK); s.add(road); };
const street = (c: Ctx) => { const s = c.scene; const rig = lightRig(c.renderer, c.scene, c.env); c.scene.fog = new THREE.Fog('#b9d3e8', 60, 700); tower(s); city(s, 6, 3);
  for (let i = -5; i <= 5; i++) { s.add(model('pd/street-segment', [i * 12, 0, 29])); s.add(model('pd/street-segment', [i * 12, 0, 43], Math.PI)); }   /* sidewalk 22-28, road 28-44, far sidewalk 44-50 */
  streetSkin(s);
  for (const x of [-12, 12]) s.add(model('pd/tower-base', [x, 0, 22.12 - .75], Math.PI));
  ['d', 'a', 'c', 'd', 'a'].forEach((k, i) => { const d = {a: 24, b: 22, c: 28, d: 18.8}[k]!; s.add(model(`pd/city-building-${k}`, [-50 + i * 25, 0, 50.5 + d / 2])); });
  const pr = (n: string, x: number, z: number, ry = 0) => { const o = part('pd/street-props', n); o.position.set(x, Y_WALK, z); o.rotation.y = ry; s.add(o); };
  pr('hydrant', -2.6, 27.2); pr('lamp', 4.5, 27.4); pr('lamp', -16, 27.4); pr('trash-can', -5.2, 27.1); pr('newsstand', -10, 24.2, Math.PI / 2);
  const tx = place(c.L, 'lib/cars/taxi', 6, 0, 30.2, Math.PI / 2, 1.1); s.add(tx);
  const cr = place(c.L, 'lib/cars/normalcar2', -9, 0, 33.5, -Math.PI / 2, 1.1); s.add(cr);
  aimSun(rig, [0, 0, Z_HIT]); return rig; };

// ---------- cast ----------
const MAN = refStyle({jacket: '#e0703a', pants: '#3a4a6a', boots: '#2a2a2a', hat: 'hair', hair: '#4a3020', buttons: '#b05020'});
const GUARD = refStyle({jacket: '#26324f', pants: '#1d2233', boots: '#111111', hat: 'cap', cap: '#1a2238', buttons: '#e0bf4a'});
const WALKER = refStyle({jacket: '#3f8a6a', pants: '#2e2e36', boots: '#3a2a1a', hat: 'hair', hair: '#1e1a16', buttons: '#2a6a4a'});
const blinkAt = (t: number) => (t % 3.1) < .12;
type Actor = {k: Card; draw: (o: Outfit, opts: Parameters<typeof bodyFront>[2]) => void};
const actor = (c: Ctx, at: number[], h = 1.75, seed = 1, o: Outfit = MAN): Actor => { const k = new Card(h, 1.2); k.mesh.position.set(at[0], at[1], at[2]); c.scene.add(k.mesh);
  const a = {k, draw: (oo: Outfit, opts: Parameters<typeof bodyFront>[2]) => { k.draw((p: Pen) => bodyFront(p, oo, {mode: 'stand', seed, ...opts})); }}; a.draw(o, {}); return a; };
const act = (a: Actor, o: Outfit, t: number, expr: Expr, opts: Partial<Parameters<typeof bodyFront>[2]> = {}) => a.draw(o, {expr, blink: blinkAt(t + (a.k.mesh.position.x * 3)), ...opts});
type Arm = (side: -1 | 1, S: P, g: {u: number; HH: number; chin: number}) => P[] | null;
/** right hand (screen-right) up and out: the toss / the flip */
const toss = (k: number): Arm => (side, S, g) => side < 0 ? null : [S, [S[0] + lerp(18, 34, k) * g.u, S[1] + lerp(.3, -.2, k) * g.HH], [S[0] + lerp(26, 52, k) * g.u, S[1] + lerp(.5, -.62, k) * g.HH]] as P[];
const clasp: Arm = (side, S, g) => [S, [S[0] + side * 24 * g.u, S[1] + .5 * g.HH], [300 + side * 8 * g.u, g.chin + .5 * g.HH]] as P[];
const point: Arm = (side, S, g) => side < 0 ? [S, [S[0] - 40 * g.u, S[1] - .05 * g.HH], [S[0] - 80 * g.u, S[1] - .12 * g.HH]] as P[] : null;
const armsUp = (t: number): Arm => (side, S, g) => [S, [S[0] + side * 30 * g.u, S[1] - .35 * g.HH], [S[0] + side * (44 + 6 * Math.sin(t * 9 + side)) * g.u, S[1] - .95 * g.HH]] as P[];
const rubHead: Arm = (side, S, g) => side > 0 ? [S, [S[0] + 30 * g.u, S[1] - .2 * g.HH], [300 + 26 * g.u, g.chin - 1.05 * g.HH]] as P[] : null;

// ---------- the x-ray head: Codex "dummy-head" (gel / skull / jaw / stand nodes), top of the head at 1.6 m ----------
const xrayLab = (c: Ctx) => { const s = c.scene; lightRig(c.renderer, s, c.env, {night: true}); s.background = new THREE.Color('#0a1a33'); s.fog = null;
  const grid = new THREE.GridHelper(20, 40, '#2e78c8', '#1b4a80'); grid.position.y = 0; noInk(grid); s.add(grid);
  s.add(new THREE.AmbientLight('#9fc4ff', .6)); const key = new THREE.PointLight('#d8ecff', 14, 10, 1.6); key.position.set(.8, 2.6, 1.6); s.add(key); const rim = new THREE.PointLight('#4fa8ff', 14, 8, 1.6); rim.position.set(-1.2, 2, -1); s.add(rim);
  const head = model('pd/dummy-head', [0, 0, 0], Math.PI); s.add(head);   /* its face is -Z: turn it to the camera (+z) */
  const gel = head.getObjectByName('gel')!; gel.traverse(o => { const m = o as THREE.Mesh; o.layers.set(NOINK); if (!m.isMesh) return; m.castShadow = false;
    const mt = (m.material as THREE.MeshStandardMaterial).clone(); mt.transparent = true; mt.opacity = .12; mt.depthWrite = false; mt.color.set('#6fb8ff'); mt.roughness = .15; mt.emissive?.set('#000000'); m.material = mt; m.renderOrder = 3; });
  /* crack: a jagged polyline over the crown of the skull (centre ~ y 1.475, radii .076 / .101 / .088), revealed 0..1 */
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) { const a = -.95 + i * .136, zz = (i % 2 ? .014 : -.014) + (rnd(i, 4) - .5) * .012;
    pts.push(new THREE.Vector3(Math.sin(a) * .079, 1.475 + Math.cos(a) * .104, -.012 + zz)); }
  const segs = pts.slice(1).map((p, i) => { const q = pts[i], m = new THREE.Mesh(new THREE.BoxGeometry(.004, .004, 1), std('#1a1010', .9));
    m.scale.z = p.distanceTo(q); m.position.copy(p).add(q).multiplyScalar(.5); m.lookAt(p); m.layers.set(NOINK); s.add(m); m.visible = false; return m; });
  const crack = (k: number) => segs.forEach((m, i) => { m.visible = k > (i + .5) / segs.length; });
  const TOP = 1.6;
  return {head, crack, TOP}; };

// ---------- money: Codex "banknote" ----------
const money = (c: Ctx, at: number[], n = 160) => { const src = LIB['pd/banknote'].getObjectByProperty('isMesh', true) as THREE.Mesh;
  const bills = Array.from({length: n}, (_, i) => { const m = new THREE.Mesh(src.geometry, src.material); m.layers.set(NOINK); m.castShadow = true; c.scene.add(m); return {m, i}; });
  return (t: number) => bills.forEach(({m, i}) => { const st = rnd(i, 1) * 2.2, a = t - st; m.visible = a > 0; if (!m.visible) return;
    const x = at[0] + (rnd(i, 2) - .5) * 4 + .25 * Math.sin(a * 2.2 + i), z = at[2] + (rnd(i, 3) - .5) * 3 + .2 * Math.cos(a * 1.7 + i), y = Math.max(at[1] + .01 + i * .0004, at[1] + 4.5 - a * (1.1 + rnd(i, 4) * .6));
    m.position.set(x, y, z); const flat = y <= at[1] + .02 + i * .0004; m.rotation.set(flat ? 0 : a * (2 + rnd(i, 5) * 3) + i, flat ? rnd(i, 6) * 6 : Math.sin(a * 3 + i) * .9, flat ? 0 : a * 1.3 + i); }); };

// ---------- imagined disaster on the sidewalk: blasting crater + flying chunks; t = seconds since impact (can run backwards) ----------
const crash = (c: Ctx) => { const s = c.scene, P0 = new THREE.Vector3(0, Y_WALK, Z_HIT), bang = explosion(s, c.fx, .2);
  const decal = sheet(3.2, 3.2, 512, () => {}); decal.position.set(P0.x, Y_WALK + .004, P0.z); decal.renderOrder = 2; s.add(decal); noInk(decal);
  const drawCracks = (k: number) => decal.redraw((g, w, h) => { if (k <= 0) return; const r = w / 2;
    g.fillStyle = 'rgba(30,26,22,.9)'; g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, rr = r * .16 * Math.min(1, k * 2) * (.7 + .5 * rnd(i, 1)); g.lineTo(r + Math.cos(a) * rr, r + Math.sin(a) * rr); } g.fill();
    g.strokeStyle = '#2a2420'; g.lineCap = 'round'; for (let i = 0; i < 11; i++) { let x = r, y = r, a = i / 11 * 6.283 + rnd(i, 2); g.lineWidth = 7; g.beginPath(); g.moveTo(x, y);
      const L = r * .95 * Math.min(1, k) * (.5 + .5 * rnd(i, 3)); for (let j = 0; j < 7; j++) { a += (rnd(i, j + 4) - .5) * .9; x += Math.cos(a) * L / 7; y += Math.sin(a) * L / 7; g.lineTo(x, y); g.lineWidth = 7 - j; } g.stroke(); } });
  const CH = Array.from({length: 10}, (_, k) => LIB['pd/concrete-chunks'].getObjectByName(`chunk_${k}`)!.getObjectByProperty('isMesh', true) as THREE.Mesh);
  const chunks = Array.from({length: 26}, (_, i) => { const src = CH[i % 10], m = new THREE.Mesh(src.geometry, src.material); m.scale.setScalar(.8 + rnd(i, 1) * .9); m.castShadow = m.receiveShadow = true; s.add(m);
    const a = rnd(i, 3) * 6.283, v = 2.5 + rnd(i, 4) * 5; return {m, d: new THREE.Vector3(Math.cos(a) * v * .45, 3 + rnd(i, 5) * 6, Math.sin(a) * v * .45), sp: new THREE.Vector3(rnd(i, 6) * 9, rnd(i, 7) * 9, rnd(i, 8) * 9)}; });
  const coin = penny(), trail = new THREE.Mesh(new THREE.CylinderGeometry(.006, .03, 1, 12, 1, true), new THREE.MeshBasicMaterial({color: '#ffb050', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false}));
  trail.layers.set(NOINK); s.add(coin, trail);
  let lastK = -1;
  const at = (t: number, shatter: number) => { const pre = t < 0;
    coin.visible = true; if (pre) { const y = Y_WALK + .02 + (-t) * 120; coin.position.set(P0.x, y, P0.z); coin.rotation.set(t * 40, 0, t * 25); trail.visible = true; trail.scale.y = 6; trail.position.set(P0.x, y + 3, P0.z); }
    else { trail.visible = false; coin.position.set(P0.x, Y_WALK - .01, P0.z); coin.rotation.set(0, 0, 0); }
    bang([P0.x, P0.y + .2, P0.z], pre ? -1 : t);
    const k = pre ? 0 : smooth(t / .25) * .55 + .45 * smooth((t - shatter) / .3); if (Math.abs(k - lastK) > .004) { drawCracks(k); lastK = k; }
    chunks.forEach(({m, d, sp}, i) => { const e = t - (i < 10 ? 0 : shatter); m.visible = e > 0; if (!m.visible) return; const y = P0.y + .05 + d.y * e - 9.8 * e * e;
      m.position.set(P0.x + d.x * e, Math.max(Y_WALK + .04, y), P0.z + d.z * e); m.rotation.set(sp.x * e, sp.y * e, sp.z * e); }); };
  return at; };

// ---------- the 17 pictures ----------
const deck = (c: Ctx) => { const rig = skyRig(c); tower(c.scene, true); city(c.scene); aimSun(rig, [0, Y_DECK, Z_PAR]); return rig; };
const MAN_AT = [-.2, Y_DECK + .2, Z_PAR - .75], GUARD_AT = [.85, Y_DECK + .2, Z_PAR - 1.05];
/** the tossed penny: thrown out over the parapet, slow-motion at first */
const TOSS0 = new THREE.Vector3(MAN_AT[0] + .45, Y_DECK + 1.9, Z_PAR + .55);
const B: Record<number, (c: Ctx) => Upd> = {
  // 1 L01 "A man tosses a penny off the Empire State Building and makes a wish": frame 0 = the penny tumbling at its apex over
  //   the abyss (city 320 m below); the camera pulls back and swings round to the man at the parapet, who clasps his hands.
  1: c => { deck(c); const man = actor(c, MAN_AT, 1.75, 3, MAN), coin = penny(); c.scene.add(coin); const gl = glint(c, .018);
    return (f, l) => { const t = l / FPS, ts = t * .32, p = TOSS0.clone().add(new THREE.Vector3(.12 * ts, -4.9 * ts * ts, .9 * ts)); coin.position.copy(p); coin.rotation.set(t * 4.2, .4, t * 2.1);
      const wish = f >= T('L01', 10); act(man, MAN, t, wish ? 'smile_closed' : 'grin', {armFront: true, armPose: wish ? clasp : toss(smooth(t / .4) * (1 - smooth((t - .9) / .5)))});
      const k = smooth((t - .25) / 1.9), near = [p.x + .02, p.y + .1, p.z - .095], far = [2.6, Y_DECK + 2.3, Z_PAR + 4.6];
      const pos = [lerp(near[0], far[0], k), lerp(near[1], far[1], k), lerp(near[2], far[2], k)], tg = [lerp(p.x, MAN_AT[0] + .1, k), lerp(p.y, Y_DECK + 1.25, k), lerp(p.z, MAN_AT[2] + .4, k)];
      c.camera.near = lerp(.01, .1, k); c.dof = lerp(9, 3, k); cam(c, pos, tg, 40); gl(p, k * .9); }; },
  // 2 L01 "The guard yells, Stop! That could kill someone!": along the deck walkway; the guard runs in pointing, the man startles.
  2: c => { deck(c); const man = actor(c, MAN_AT, 1.75, 3, MAN), gd = actor(c, GUARD_AT, 1.82, 7, GUARD);
    return (f, l) => { const t = l / FPS, run = smooth(t / .6); gd.k.mesh.position.x = lerp(6.5, GUARD_AT[0], run);
      act(gd, GUARD, t, f >= T('L01', 17) ? 'shock' : 'stern', run < 1 ? {mode: 'march', phase: (t * 1.8) % 1, armFront: true, armPose: point} : {armFront: true, armPose: point});
      act(man, MAN, t, f >= T('L01', 17) + 4 ? 'nervous' : 'smile_closed', {armFront: true, armPose: clasp, look: f >= T('L01', 17) + 4 ? .6 : 0});
      c.dof = 3; cam(c, [.32 + .1 * Math.sin(t), Y_DECK + 1.95, Z_PAR - 3.35], [.32, Y_DECK + .75, Z_PAR + 2.2], 66); }; },
  // 3 L02 "But is that true? The penny falls": straight down the facade from above the parapet; the penny drops away, out past the ledge.
  3: c => { deck(c); const coin = penny(), gl = glint(c, .05); c.scene.add(coin);
    return (f, l) => { const t = l / FPS + .3, p = new THREE.Vector3(TOSS0.x, Y_DECK + 1.4 - 4.9 * t * t * .55, Z_PAR + 1.2 + 1.9 * t); coin.position.copy(p); coin.rotation.set(t * 7, 0, t * 5);
      c.dof = 0; cam(c, [TOSS0.x - .3, Y_DECK + 2.6, Z_PAR + .2], [TOSS0.x + .2, Y_DECK - 30, Z_PAR + 6], 52); gl(p, 1); }; },
  // 4 L02 "the wind pushes it against the building, onto a lower roof": side view; gusts stream up the wall and bend the penny back onto the ledge.
  4: c => { deck(c); const coin = penny(), gl = glint(c, .045); c.scene.add(coin); const gusts = windGusts(c);
    const land = T('L02', 21) + 6;
    return (f, l) => { const t = l / FPS, k = clamp01((f - A(4)) / Math.max(1, land - A(4))), e = smooth(k);
      const y = lerp(Y_DECK - 6, Y_LEDGE + PH / 2, e), z = lerp(Z_LEDGE + 2.2, Z_LEDGE - 1.6, smooth(clamp01(k * 1.25))), done = f >= land;
      if (!done) { coin.position.set(TOSS0.x, y, z); coin.rotation.set(t * 6, 0, t * 4); } else { const b = (f - land) / FPS; coin.position.set(TOSS0.x, Y_LEDGE + PH / 2 + Math.max(0, .05 * Math.sin(b * 12) * Math.exp(-b * 6)), Z_LEDGE - 1.6); coin.rotation.set(0, 0, Math.exp(-b * 5) * Math.sin(b * 25) * .4); }
      gusts(t, 1); c.dof = 2; cam(c, [TOSS0.x - 30, lerp(Y_DECK - 4, Y_LEDGE + 5, e), Z_LEDGE + 4], [TOSS0.x, lerp(Y_DECK - 7, Y_LEDGE + 2, e), Z_LEDGE - 1], 40); gl(coin.position, done ? .5 : 1); }; },
  // 5 L03 "But what if there was no wind?": the same view, the penny back in the air; on "no" the gusts die (NO WIND stamp in the overlay).
  5: c => { deck(c); const coin = penny(), gl = glint(c, .045); c.scene.add(coin); const gusts = windGusts(c);
    return (f, l) => { const t = l / FPS, off = smooth((f - T('L03', 5)) / 6); coin.position.set(TOSS0.x, Y_DECK - 4 - .3 * t, Z_LEDGE + 2.2); coin.rotation.set(t * 6, 0, t * 4);
      gusts(t + 3, 1 - off); c.dof = 2; cam(c, [TOSS0.x - 30, Y_DECK - 4, Z_LEDGE + 4], [TOSS0.x, Y_DECK - 7, Z_LEDGE - 1], 40); gl(coin.position, 1); }; },
  // 6 L03 "Then it falls all the way down. Over a thousand feet.": the whole tower; a glinting penny with a dotted trail drops to the street.
  6: c => { const rig = skyRig(c, 2600); tower(c.scene); city(c.scene); aimSun(rig, [0, 0, 30]); const gl = glint(c, .05);
    const dots = Array.from({length: 40}, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.9, 8, 6), new THREE.MeshBasicMaterial({color: '#ffcf6a', toneMapped: false})); m.layers.set(NOINK); c.scene.add(m); return m; });
    const end = T('L03', 17) + 8;
    return (f, l) => { const t = l / FPS, k = smooth(clamp01((f - A(6)) / Math.max(1, end - A(6)))), y = lerp(Y_DECK - 5, 1, k), p = new THREE.Vector3(TOSS0.x, y, Z_LEDGE + 2.2);
      dots.forEach((m, i) => { const yy = Y_DECK - 5 - i * 8; m.visible = yy > y; m.position.set(p.x, yy, p.z); });
      c.camera.far = 4000; c.camera.near = .5; c.dof = 0; cam(c, [380, 150 + 10 * t, 620], [0, 205, 0], 40); gl(p, 1); }; },
  // 7 L04 IMAGINED "it would slam into the sidewalk like a bullet and shatter the concrete": fiery streak, blast, crater; "shatter" heaves the slabs.
  7: c => { street(c); const at = crash(c), hit = T('L04', 8), sh = (T('L04', 16) - hit) / FPS;
    return (f, l) => { const t = (f - hit) / FPS; at(t, sh); const shake = t > 0 && t < .4 ? .04 * Math.sin(f * 3.1) * (1 - t / .4) : 0;
      c.dof = 3; cam(c, [2.6 + shake, 1.6 + shake, Z_HIT + 4.2], [0, .3, Z_HIT], 44); }; },
  // 8 L05 "But, the": REWIND of the imagined crash (chunks fly back in, crater heals, penny streaks back up).
  8: c => { street(c); const at = crash(c), hit = T('L04', 8), sh = (T('L04', 16) - hit) / FPS, t0 = (A(8) - hit) / FPS;
    return (f, l) => { const u = clamp01(l / Math.max(1, A(9) - A(8) - 2)), t = lerp(t0, -.25, smooth(u)); at(t, sh); c.dof = 3; cam(c, [2.6, 1.6, Z_HIT + 4.2], [0, .3, Z_HIT], 44); }; },
  // 9 L05 "terminal velocity of a penny is only about sixty-five miles an hour, because it's so light": falling beside the facade with the
  //   penny; the floors stream up; the speedometer (overlay) climbs and pins at 65.
  9: c => { const rig = skyRig(c); tower(c.scene); city(c.scene); const coin = penny(); c.scene.add(coin);
    return (f, l) => { const t = l / FPS, y = 200 - 29 * t, p = new THREE.Vector3(4, y, 16.65 + .75);   /* 0.75 m out from the shaft's face (z = 16.65) */ coin.position.copy(p); coin.rotation.set(t * 9, .3, t * 6.5); aimSun(rig, [p.x, p.y, p.z]);
      c.camera.near = .01; c.dof = 7; cam(c, [p.x + .1, p.y + .035, p.z - .12], [p.x, p.y, p.z], 40); }; },   /* between wall and penny, looking out at the city */
  // 10 L05 "The air pushes back as hard as gravity pulls": the penny in clear sky; a red arrow pulls down, a blue arrow pushes up, equal.
  10: c => { skyRig(c); c.scene.fog = null; const coin = penny(); c.scene.add(coin);
    const arrow = (col: string) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({color: col, toneMapped: false}); const sh = new THREE.Mesh(new THREE.CylinderGeometry(.0028, .0028, .03, 16), m); sh.position.y = .015;
      const hd = new THREE.Mesh(new THREE.ConeGeometry(.007, .014, 20), m); hd.position.y = .037; g.add(sh, hd); c.scene.add(g); return g; };
    const down = arrow('#e8402a'), up = arrow('#2f8cff'); down.rotation.z = Math.PI;
    return (f, l) => { const t = l / FPS, gp = smooth((f - T('L05', 25)) / 8), ap = smooth((f - T('L05', 19)) / 8), p = new THREE.Vector3(0, 1000, 0);
      coin.position.copy(p); coin.rotation.set(.5 + .15 * Math.sin(t * 3), t * .6, .2 * Math.sin(t * 2.3));
      down.position.set(p.x - .005, p.y - .014, p.z); down.scale.setScalar(Math.max(.001, gp)); up.position.set(p.x + .005, p.y + .014, p.z); up.scale.setScalar(Math.max(.001, ap));
      c.camera.near = .01; c.dof = 0; cam(c, [p.x, p.y + .012, p.z + .17], [p.x, p.y, p.z], 40); }; },
  // 11 L06 REALITY "So it hits the sidewalk... and doesn't even make a hole": a tiny tink, two hops, a wobble, flat. Slabs intact.
  11: c => { street(c); const coin = penny(); c.scene.add(coin); const hit = T('L06', 2);
    return (f, l) => { const t = (f - hit) / FPS, P0 = [0, Y_WALK + .005 + PH / 2, Z_HIT];   /* rests on the macro patch (y + .004) */
      if (t < 0) { coin.position.set(P0[0], P0[1] + (-t) * 29, P0[2]); coin.rotation.set(t * 30, 0, t * 20); }
      else { const h1 = .12, T1 = .31, h2 = .035, T2 = .17; let y = 0, x = 0;
        if (t < T1) { const s = t / T1; y = 4 * h1 * s * (1 - s); x = .05 * s; } else if (t < T1 + T2) { const s = (t - T1) / T2; y = 4 * h2 * s * (1 - s); x = .05 + .03 * s; } else x = .08;
        const settle = Math.max(0, t - T1 - T2), wob = settle > 0 ? Math.exp(-settle * 2.2) * .5 : 0;
        coin.position.set(P0[0] + x, P0[1] + y + (settle > 0 ? Math.sin(wob) * PR : 0), P0[2]); coin.rotation.set(settle > 0 ? wob * Math.cos(settle * 22) : t * 26, settle * 3, settle > 0 ? wob * Math.sin(settle * 22) : t * 11); }
      c.dof = 3; c.camera.near = .01; cam(c, [P0[0] + .16, P0[1] + .07, P0[2] + .2], [P0[0] + .06, P0[1] + .005, P0[2]], 40); }; },
  // 12 L07 "But what if it hits someone's head?": low on the sidewalk, a man walks along looking at his phone; up the tower, a glint is falling.
  12: c => { street(c); const w = actor(c, [-.6, Y_WALK, Z_HIT], 1.75, 11, WALKER), gl = glint(c, .03);
    return (f, l) => { const t = l / FPS; w.k.mesh.position.x = -1.2 + .9 * t; act(w, WALKER, t, 'neutral', {mode: 'stroll', phase: (t * 1.1) % 1, look: -.3});
      c.dof = 2; cam(c, [1.3, 1.0, Z_HIT + 3.3], [-.3, 2.7, Z_HIT - 1], 55); gl(new THREE.Vector3(-.2, 150 - 40 * t, Z_HIT), 1); }; },
  // 13 L07 IMAGINED "It would crack their skull, right?": x-ray of a dummy head; a blazing penny strikes the crown and the skull cracks on "crack".
  13: c => { const {head, crack, TOP} = xrayLab(c); void head; const coin = penny(), hit = T('L07', 9) - 2; c.scene.add(coin);
    const bang = explosion(c.scene, c.fx, .022);
    return (f, l) => { const t = (f - hit) / FPS; coin.position.set(0, t < 0 ? TOP + (-t) * 4 : TOP + .002, .01); coin.rotation.set(t < 0 ? t * 20 : .15, 0, 0); bang([0, TOP + .02, .02], t);
      crack(smooth(t / .35)); const sh = t > 0 && t < .3 ? .006 * Math.sin(f * 3) : 0; c.dof = 3; cam(c, [.42 + sh, 1.6, .85], [0, 1.43, 0], 32); }; },
  // 14 L08 REALITY "a penny would just bounce right off your head": street, the walker; the penny bonks his head and skitters off; "ow?", he rubs it.
  14: c => { street(c); const w = actor(c, [0, Y_WALK, Z_HIT], 1.75, 11, WALKER), coin = penny(); c.scene.add(coin); const hit = T('L08', 10) - 1;
    const HEAD = Y_WALK + 1.75 * .985;
    return (f, l) => { const t = (f - hit) / FPS, lt = l / FPS;
      if (t < 0) { coin.position.set(.02, HEAD + (-t) * 29, Z_HIT + .02); coin.rotation.set(t * 30, 0, t * 17); }
      else { const y = HEAD + 1.9 * t - 4.9 * t * t; coin.position.set(.02 + .55 * t, Math.max(Y_WALK + .005 + PH / 2, y), Z_HIT + .02 + .3 * t); coin.rotation.set(t * 24, 0, t * 9); }
      act(w, WALKER, lt, t < 0 ? 'neutral' : t < .5 ? 'shock' : 'dazed', {armFront: true, armPose: t > .35 ? rubHead : undefined, look: t < 0 ? -.3 : 0});
      c.dof = 4; cam(c, [.55, HEAD + .1, Z_HIT + 1.7], [.05, HEAD - .12, Z_HIT], 40); }; },
  // 15 L08 "it would take six pennies stacked together, hitting all at the same time": x-ray head; pennies stack 1..6 above the crown,
  //   then drop as one; the skull cracks.
  15: c => { const {crack, TOP} = xrayLab(c); const stack = Array.from({length: 6}, () => { const p = penny(); c.scene.add(p); return p; });
    const six = T('L08', 25), last = T('L08', 28), hit = T('L08', 30) + 3;
    return (f, l) => { void l; const t = (f - hit) / FPS;
      stack.forEach((p, i) => { const on = f >= lerp(six, last, i / 5); p.visible = on; const s = Math.max(.001, pop(f, lerp(six, last, i / 5)));
        p.scale.setScalar(s); const lift = t >= 0 ? 0 : t < -.15 ? .12 : .12 * (t / .15) * (t / .15); p.position.set(0, TOP + .002 + lift + i * PH * 1.02, .01); p.rotation.set(0, 0, 0); });
      crack(smooth(t / .3)); const sh = t > 0 && t < .3 ? .006 * Math.sin(f * 3) : 0; c.dof = 3; cam(c, [.42 + sh, 1.66, .9], [0, 1.56, 0], 34); }; },
  // 16 L09 "So the guard was wrong.": back on the deck; the guard, sheepish; the man grins at him.
  16: c => { deck(c); const man = actor(c, MAN_AT, 1.75, 3, MAN), gd = actor(c, GUARD_AT, 1.82, 7, GUARD);
    return (f, l) => { const t = l / FPS; act(gd, GUARD, t, f >= T('L09', 4) ? 'nervous' : 'stern', {look: -.5}); act(man, MAN, t, 'grin', {look: .5});
      c.dof = 3; cam(c, [.32 + .08 * t, Y_DECK + 1.95, Z_PAR - 3.35], [.32, Y_DECK + .75, Z_PAR + 2.2], 66); }; },
  // 17 L09 "And the man's wish? Granted.": the man looks up hopefully; on "Granted" money pours down; he laughs, arms up; then he flips
  //   ANOTHER penny over the parapet and the camera pushes into it (= frame 0, loop).
  17: c => { deck(c); const man = actor(c, MAN_AT, 1.75, 3, MAN), gd = actor(c, GUARD_AT, 1.82, 7, GUARD), cash = money(c, [MAN_AT[0], Y_DECK + .2, MAN_AT[2] + .2]);
    const coin = penny(); c.scene.add(coin); const g0 = T('L09', 9), flip = TOTAL - 22;
    return (f, l) => { const t = l / FPS, gt = (f - g0) / FPS; cash(gt + .1);
      const tossing = f >= flip, tk = smooth((f - flip) / 8);
      act(man, MAN, t, gt < 0 ? 'smile' : 'laugh', {armFront: true, armPose: tossing ? toss(tk) : gt < 0 ? clasp : armsUp(t), look: gt < 0 ? 0 : 0});
      act(gd, GUARD, t, gt < 0 ? 'stern' : 'shock', {look: -.6});
      const ft = (f - flip) / FPS; coin.visible = tossing; if (tossing) { const ts = ft * .32 - (TOTAL - flip) / FPS * .32; coin.position.copy(TOSS0.clone().add(new THREE.Vector3(.12 * ts, -4.9 * ts * ts, .9 * ts))); coin.rotation.set(ft * 4.2, .4, ft * 2.1); }
      const k = smooth((f - flip) / Math.max(1, TOTAL - 1 - flip)), p = coin.position, far = [2.6, Y_DECK + 2.3, Z_PAR + 4.6], near = [p.x + .02, p.y + .1, p.z - .095];
      const pos = tossing ? [lerp(far[0], near[0], k), lerp(far[1], near[1], k), lerp(far[2], near[2], k)] : [lerp(1.6, far[0], smooth(t / 3)), Y_DECK + lerp(1.7, 2.3, smooth(t / 3)), lerp(Z_PAR + 3.4, far[2], smooth(t / 3))];
      const tg = tossing ? [lerp(MAN_AT[0] + .1, p.x, k), lerp(Y_DECK + 1.25, p.y, k), lerp(MAN_AT[2] + .4, p.z, k)] : [MAN_AT[0] + .4, Y_DECK + 1.3, MAN_AT[2]];
      c.camera.near = tossing ? lerp(.1, .01, k) : .1; c.dof = tossing ? lerp(3, 9, k) : 3; cam(c, pos, tg, 40); }; },
};
/** rising wind: translucent curved arrows streaming up the wall and curling in toward it (in the x = TOSS0.x plane) */
const windTex = repeatTex(256, 512, (g, w, h) => { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 18; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * .75, h * .95); g.bezierCurveTo(w * .75, h * .5, w * .55, h * .25, w * .25, h * .12); g.stroke();
  g.beginPath(); g.moveTo(w * .25, h * .12); g.lineTo(w * .42, h * .08); g.moveTo(w * .25, h * .12); g.lineTo(w * .33, h * .25); g.stroke(); });
const windGusts = (c: Ctx) => { const ms = Array.from({length: 9}, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.2), new THREE.MeshBasicMaterial({map: windTex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide}));
    m.rotation.y = -Math.PI / 2; m.layers.set(NOINK); c.scene.add(m); return {m, i}; });
  return (t: number, on: number) => ms.forEach(({m, i}) => { const ph = (t * .45 + i / 9) % 1, y = Y_LEDGE - 2 + ph * 26, z = Z_LEDGE + .6 + (i % 3) * 1.1;
    m.position.set(TOSS0.x - .3 - (i % 2) * .2, y, z); (m.material as THREE.MeshBasicMaterial).opacity = on * .75 * Math.sin(ph * Math.PI); m.visible = on > .01; }); };
const placeholder = (c: Ctx): Upd => { deck(c); return () => cam(c, [3, Y_DECK + 2, Z_PAR + 6], [0, Y_DECK + 1, Z_PAR], 40); };

// ---------- overlays ----------
const captionAt = (t: number) => { // groups of <= 3 words within a line, shown while spoken; active = the word being said
  const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .25); if (idx < 0) return {words: [] as string[], active: -1};
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 3) * 3;
  const grp = W.slice(g, g + 3).filter(w => w.line === W[idx].line);
  const active = grp.findIndex(w => t >= w.start - .03 && t < w.end + .08);
  return {words: grp.map(w => w.word.replace(/\.\.\.|[.,!?:"]/g, '')), active};
};
const Label: React.FC<{s: string; bg: string; k: number; sc: number}> = ({s, bg, k, sc}) => <AbsoluteFill style={{alignItems: 'center', paddingTop: '13%'}}>
  <div style={{transform: `scale(${sc * k}) rotate(-3deg)`, transformOrigin: '50% 50%', fontFamily: FONT, fontSize: 92, color: '#fff', background: bg, padding: '6px 34px 12px', borderRadius: 18,
    WebkitTextStroke: '8px #111', paintOrder: 'stroke fill', border: '7px solid #111', boxShadow: '0 10px 0 rgba(0,0,0,.35)'}}>{s}</div></AbsoluteFill>;
const Speedo: React.FC<{v: number; pinned: number; sc: number}> = ({v, pinned, sc}) => { const a = -120 + 240 * Math.min(v, 200) / 200;
  const tick = (x: number) => { const r = (-120 + 240 * x / 200 - 90) * Math.PI / 180; return [200 + Math.cos(r) * 150, 200 + Math.sin(r) * 150, 200 + Math.cos(r) * 172, 200 + Math.sin(r) * 172]; };
  return <AbsoluteFill style={{alignItems: 'center', paddingTop: '9%'}}><div style={{transform: `scale(${sc})`, transformOrigin: '50% 0'}}><svg width={400} height={400} viewBox="0 0 400 400">
    <circle cx={200} cy={200} r={185} fill="#151820" stroke="#111" strokeWidth={10} /><circle cx={200} cy={200} r={176} fill="none" stroke="#f2f2f2" strokeWidth={4} />
    {[0, 25, 50, 75, 100, 125, 150, 175, 200].map(x => { const [x1, y1, x2, y2] = tick(x); return <line key={x} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#f2f2f2" strokeWidth={x % 50 ? 4 : 8} />; })}
    {[50, 100, 150].map(x => { const r = (-120 + 240 * x / 200 - 90) * Math.PI / 180; return <text key={x} x={200 + Math.cos(r) * 122} y={210 + Math.sin(r) * 122} fill="#f2f2f2" fontFamily={FONT} fontSize={30} textAnchor="middle">{x}</text>; })}
    <g transform={`rotate(${a} 200 200)`}><polygon points="194,200 206,200 201,52 199,52" fill="#ff4a2a" /></g><circle cx={200} cy={200} r={16} fill="#ff4a2a" stroke="#111" strokeWidth={4} />
    <text x={200} y={280} fill={pinned > 0 ? '#ffd23a' : '#f2f2f2'} fontFamily={FONT} fontSize={58} textAnchor="middle" stroke="#111" strokeWidth={3}>{Math.round(v)} MPH</text>
  </svg>{pinned > 0 && <div style={{transform: `scale(${pinned}) rotate(-6deg)`, marginTop: -6, fontFamily: FONT, fontSize: 58, color: '#fff', background: '#e8402a', border: '6px solid #111', borderRadius: 14, padding: '2px 22px 8px', textAlign: 'center', WebkitTextStroke: '6px #111', paintOrder: 'stroke fill'}}>TOP SPEED</div>}</div></AbsoluteFill>; };
const Tag: React.FC<{s: string; col: string; x: string; y: string; sc: number; k: number}> = ({s, col, x, y, sc, k}) => <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${sc * k})`,
  fontFamily: FONT, fontSize: 70, color: col, WebkitTextStroke: '9px #111', paintOrder: 'stroke fill'}}>{s}</div>;

export const PennyShort: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const [st, setSt] = useState<{lib: Lib; env: THREE.DataTexture; fx: Fx} | null>(null);
  const [handle] = useState(() => delayRender('assets'));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(id => ld.loadAsync(staticFile(`${id}.glb`)).then(g => [id, g.scene] as const))), new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')), loadFx(p => staticFile(`lib/${p}`)),
      document.fonts.load('120px LilitaOneLocal').catch(() => null)])
      .then(([a, env, fx]) => { LIB = Object.fromEntries(a); setSt({lib: LIB, env, fx}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; pic?: number; scene?: THREE.Scene; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur; upd?: Upd; ctx?: Ctx}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false); }
    const shot = shotAt(frame);
    if (R.pic !== shot.pic) {
      R.composer?.dispose();
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, width / height, .1, 3000); camera.layers.enable(NOINK);
      const ctx: Ctx = {L: st.lib, fx: st.fx, scene, camera, env: st.env, renderer: R.renderer, look: [0, 0, 0], dof: 0};
      R.upd = (B[shot.pic] ?? placeholder)(ctx);
      const {composer, lens} = makePost(R.renderer, scene, camera, width, height);
      Object.assign(R, {pic: shot.pic, scene, camera, composer, lens, ctx});
    }
    const local = frame - shot.a;
    R.upd!(frame, local, local / Math.max(1, shot.b - shot.a - 1)); R.camera!.updateProjectionMatrix();
    R.lens!.focus = R.camera!.position.distanceTo(new THREE.Vector3(...R.ctx!.look)); R.lens!.cInf = R.ctx!.dof;
    R.camera!.updateMatrixWorld(); R.scene!.updateMatrixWorld(true); faceCards(R.scene!, R.camera!);
    R.composer!.render();
  }, [frame, width, height, st]);
  const cap = captionAt(frame / FPS), capText = cap.words.join(' '), sc = width / 1080, pic = shotAt(frame).pic;
  const hook = frame < A(2);   // the on-screen question: full size from frame 0 (no fade-in), gone when picture 2 starts
  const imagined = pic === 7 || pic === 13, real = pic === 11 || pic === 14, rewind = pic === 8;
  const v = pic === 9 ? 65 * (1 - Math.exp(-Math.max(0, frame - A(9)) / FPS * 3.2 * 30 / Math.max(10, T('L05', 10) - A(9)))) : 0;
  const filt = imagined ? 'sepia(.55) saturate(1.7) hue-rotate(-28deg) contrast(1.08)' : rewind ? 'saturate(.4) contrast(1.2) brightness(1.05)' : 'none';
  return <AbsoluteFill style={{background: '#000'}}>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block', filter: filt}} />
    {imagined && <AbsoluteFill style={{boxShadow: 'inset 0 0 260px 60px rgba(200,30,20,.55)'}} />}
    {rewind && <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0 3px, transparent 3px 9px)'}}><div style={{position: 'absolute', left: '8%', top: '7%', fontFamily: FONT, fontSize: 96 * sc, color: '#fff', WebkitTextStroke: `${9 * sc}px #111`, paintOrder: 'stroke fill'}}>◀◀ REWIND</div></AbsoluteFill>}
    {imagined && <Label s="YOU'D THINK..." bg="#e8402a" k={pop(frame, shotAt(frame).a)} sc={sc} />}
    {real && <Label s="REALITY" bg="#2fae5a" k={pop(frame, shotAt(frame).a)} sc={sc} />}
    {pic === 5 && frame >= T('L03', 5) && <Label s="NO WIND" bg="#2f6fd0" k={pop(frame, T('L03', 5))} sc={sc} />}
    {pic === 6 && <Tag s="1,000+ FT" col="#ffd23a" x="28%" y="40%" sc={sc} k={pop(frame, A(6) + 4)} />}
    {pic === 9 && <Speedo v={v} pinned={frame >= T('L05', 10) ? pop(frame, T('L05', 10)) : 0} sc={sc} />}
    {pic === 10 && <><Tag s="AIR" col="#5fb0ff" x="64%" y="30%" sc={sc} k={pop(frame, T('L05', 19))} /><Tag s="GRAVITY" col="#ff6a4a" x="36%" y="68%" sc={sc} k={pop(frame, T('L05', 25))} /></>}
    {pic === 15 && frame >= T('L08', 25) && <Tag s={`×${Math.min(6, 1 + Math.floor((frame - T('L08', 25)) / Math.max(1, (T('L08', 28) - T('L08', 25)) / 5)))}`} col="#ffd23a" x="74%" y="30%" sc={sc} k={1} />}
    {hook && <AbsoluteFill style={{alignItems: 'center', paddingTop: '12%'}}><div style={{transform: `scale(${sc * (1 + .025 * Math.sin(frame * .3))})`, transformOrigin: '50% 0',
      fontFamily: FONT, fontSize: 104, lineHeight: 1.02, color: '#ffffff', WebkitTextStroke: '15px #111', paintOrder: 'stroke fill', textAlign: 'center', textShadow: '0 9px 0 rgba(0,0,0,.35)'}}>
      COULD THIS PENNY<br /><span style={{color: '#ffd23a'}}>KILL SOMEONE?</span></div></AbsoluteFill>}
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: CAPTION_BOTTOM}}><div style={{transform: `scale(${sc})`, transformOrigin: '50% 100%', display: 'flex', justifyContent: 'center', width: '100%'}}><div style={captionCss(capText)}>
      {cap.words.map((w, i) => <span key={i} style={i === cap.active ? {...captionWord, ...captionActive} : captionWord}>{w}</span>)}</div></div></AbsoluteFill>
  </AbsoluteFill>;
};
export {INK};
