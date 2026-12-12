// Why he cut cracks into a brand-new sidewalk (script v1, owner-approved 2026-12-12: "Go for it"). Built to LEARNING-LOG
// obs 20 (the boot-slits analysis): a 2 s hook with a face + an action on frame 0 (the worker's deadpan stare over the
// saw biting the fresh slab, dust + sparks, VRRRM!), a face in every shot of the first 15 s, the danger by ~10-13 s
// (the neighbour's slab strains, then splits: the big anime impact), a generous payoff (the mocker trips on his own
// crack and the worker catches him), the mechanism shown on the object (the X-ray cut-away: grooves, the crack hiding
// under the line; a paper-towel inset), end one beat after the answer.
// Owner rules (STYLE-LOCK 6): anime layer on lit cards + textured sets; no subject blurry; long impact frames; layered
// impact SFX; a silent beat before the big action; characters well lit; props never over faces.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import type {EffectComposer} from 'postprocessing';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, type Costume, type Expr, type FrontOpts, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import type {LensBlur} from '../../../../templates/bridge/lensblur';
import {Card, faceCards} from './kit/cards';
import {lightRig, loadCaptionFont, makePost, type Rig} from './kit/world';
import {NEIGHBOR, NEIGHBOR_C, NEIGHBOR_W, WORKER, WORKER_C} from './cast';
import {CELL, loadAtlas, makeSprites, type Spr, type Sprites} from './fire';
import {SAW_HANDLE, SLAB_T, SLAB_W, makeBag, makeMug, makeSaw} from './props';
import {GROOVES_X, NB0, NB_CRACK_X, VX, XRAY, buildSets, type Sets} from './sets';
import {drawFocusLines, drawImpact, drawSfx, drawSpeedLines, impactLook, impactPhase, type Impact} from './anime';
import words from '../../voice/words.json';

export const FPS = 30;
const FONT = 'LilitaOneLocal';
loadCaptionFont(staticFile('lib/fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
type V3 = THREE.Vector3;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const ss = (a: number, b: number, t: number) => smooth((t - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------- timing ----------------
const lw = (line: string) => W.filter(w => w.line === line);
const ev = (line: string, i: number, end = false) => { const ws = lw(line); const w = ws[Math.max(0, Math.min(ws.length - 1, i < 0 ? ws.length + i : i))]; return end ? w.end : w.start; };
export const END = W[W.length - 1].end + 1.6;   // = audio/music.py DUR
export const SW_FRAMES = Math.ceil(END * FPS);
export const T = {
  l1: ev('L01', 0), purpose: ev('L01', 7), l1e: ev('L01', -1, true),
  l2: ev('L02', 0), laughed: ev('L02', 2), poured: ev('L02', 4), smooth2: ev('L02', 7), glass: ev('L02', 9), wasnt: ev('L02', 11), anything: ev('L02', 13), l2e: ev('L02', -1, true),
  l3: ev('L03', 0), shrinks: ev('L03', 2), dries: ev('L03', 5), and3: ev('L03', 6), tears: ev('L03', 11), apart: ev('L03', 13), l3e: ev('L03', -1, true),
  l4: ev('L04', 0), split: ev('L04', 4), middle: ev('L04', 8), l4e: ev('L04', -1, true),
  l5: ev('L05', 0), frost: ev('L05', 3), water: ev('L05', 4), froze: ev('L05', 8), shoved: ev('L05', 10), up: ev('L05', 13), l5e: ev('L05', -1, true),
  l6: ev('L06', 0), caught6: ev('L06', 7), toe: ev('L06', 9), flying: ev('L06', 12), l6e: ev('L06', -1, true),
  l7: ev('L07', 0), caught7: ev('L07', 2), l7e: ev('L07', -1, true),
  l8: ev('L08', 0), each: ev('L08', 4), thinnest: ev('L08', 9), like: ev('L08', 12), towel: ev('L08', 18), so8: ev('L08', 19), only: ev('L08', 24), line8: ev('L08', -1), l8e: ev('L08', -1, true),
  l9: ev('L09', 0), those: ev('L09', 6), cracks9: ev('L09', 10), someone: ev('L09', 11), l9e: ev('L09', -1, true),
};
const SPLIT = T.split, TOE = T.toe, FLY = T.flying, CATCH = T.caught7;
const WINTER0 = T.l5 - .05, WINTER1 = T.frost + .9;
const HEAVE0 = T.shoved, HEAVE1 = T.up + .15;

// ---------------- places ----------------
/** the saw cuts each groove from the lawn side (z = +0.95) toward the road (z = -0.95): the blade's z along a groove */
const CUTS: {x: number; a: number; b: number}[] = [
  {x: GROOVES_X[1], a: -1.3, b: T.l2 + .2},                     // frame 0: already biting, ~30 % across
  {x: GROOVES_X[2], a: T.l2 + .6, b: T.wasnt},
  {x: GROOVES_X[3], a: T.wasnt + .2, b: T.l3 + 1.2},
  {x: GROOVES_X[0], a: T.l3 + 1.4, b: T.l4},
];
const BLADE_Z0 = .95, BLADE_Z1 = -.95;
const cutK = (c: typeof CUTS[0], t: number) => clamp01((t - c.a) / (c.b - c.a));
const bladeAt = (t: number) => { let c = CUTS[0]; for (const q of CUTS) if (t >= q.a - .5) c = q; const k = cutK(c, t); return {x: c.x, z: lerp(BLADE_Z0, BLADE_Z1, k), on: k > 0 && k < 1, k}; };
const grooveK = (i: number, t: number) => { const c = CUTS.find(q => q.x === GROOVES_X[i]); if (!c) return 0; const z = lerp(BLADE_Z0, BLADE_Z1, cutK(c, t)); return clamp01((SLAB_W / 2 - z) / SLAB_W); };
const WK_H = 1.82, NB_H = 1.72;
/** the worker stands behind the handlebars; after the cutting (L04-) he rests on his own slab near the lot line */
const WK_REST = V(.65, 0, .25);
/** the neighbour: on his slab near the line with his mug (L02-L04); walks in with groceries along his slab (L06) */
const NB_MUG = V(-2.3, 0, .15);
const NB_WALK0 = V(-6.4, 0, .1);
const TRIP = V(NB_CRACK_X - .18, 0, .1);
const LAND = V(-.12, 0, .2);
const nbWalk = (t: number) => { if (t < TOE) { const k = ss(T.l6 - .3, TOE, t); return NB_WALK0.clone().lerp(TRIP, k); }
  const k = clamp01((t - TOE) / (CATCH - TOE + .05)), p = TRIP.clone().lerp(LAND, 1 - Math.pow(1 - k, 1.6)); p.y = Math.sin(Math.PI * Math.min(1, k)) * .55 + .1 * k; return p; };
const heroH = (h: number) => h * 2.27 / 1.9;   // card scale: measured 2.27 m for a 1.9 m card
const headOf = (base: V3, h: number) => base.clone().add(V(0, .745 * heroH(h), 0));

// ---------------- cast helpers ----------------
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; cur?: Expr; from?: Expr; at: number};
type P2 = [number, number];
type ArmFn = NonNullable<FrontOpts['armPose']>;
const blinkAt = (t: number) => (t % 3.4) < .12;
const act = (a: Actor, t: number, expr: Expr, opts: Partial<FrontOpts> = {}) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .05 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, costume: a.c, ...opts, look})); };
const armsDown: ArmFn = (side, S, g) => [S, [S[0] + side * 14 * g.u, S[1] + .36 * g.HH], [S[0] + side * 18 * g.u, S[1] + .72 * g.HH]];
const handsTo = (R: P2 | null, L: P2 | null): ArmFn => (side, S, g) => { const H = side === 1 ? R : L; if (!H) return armsDown(side, S, g);
  const m: P2 = [(S[0] + H[0]) / 2 + side * 16 * g.u, (S[1] + H[1]) / 2 + 8 * g.u]; return [S, m, H]; };
const flail = (t: number): ArmFn => (side, S, g) => [S, [S[0] + side * 34 * g.u, S[1] - .05 * g.HH], [S[0] + side * (50 + 10 * Math.sin(t * 13 + side)) * g.u, S[1] - (.35 + .1 * Math.sin(t * 11 + side)) * g.HH]];

// ---------------- world ----------------
type World = {scene: THREE.Scene; rig: Rig; sets: Sets; wk: Actor; nb: Actor; saw: ReturnType<typeof makeSaw>; mug: THREE.Group; bag: THREE.Group; oranges: THREE.Mesh[];
  norm: Sprites; add: Sprites; face: THREE.DirectionalLight};
const buildWorld = (renderer: THREE.WebGLRenderer, env: THREE.DataTexture, atlas: THREE.Texture): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env, {night: true}); scene.environmentIntensity = .32;
  const sets = buildSets(scene);
  const saw = makeSaw(); saw.g.rotation.y = Math.PI / 2; scene.add(saw.g);
  const mug = makeMug(); scene.add(mug); const bag = makeBag(); scene.add(bag);
  const oranges = Array.from({length: 4}, () => { const o = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), new THREE.MeshStandardMaterial({color: '#f08a1c', roughness: .5})); o.castShadow = true; scene.add(o); return o; });
  const norm = makeSprites(atlas, 3000, false, 5), add = makeSprites(atlas, 3000, true, 6); scene.add(norm.mesh, add.mesh);
  const mk = (p: V3, o: Outfit, c: Costume, seed: number, h: number): Actor => { const k = new Card(h, 1.2); k.light({emissive: .3}); k.mesh.position.copy(p); scene.add(k.mesh); return {k, o, c, seed, at: -9}; };
  const wk = mk(WK_REST, WORKER, WORKER_C, 7, WK_H), nb = mk(NB_MUG, NEIGHBOR, NEIGHBOR_C, 19, NB_H);
  for (const a of [wk, nb]) { act(a, 0, 'neutral'); a.cur = undefined; a.from = undefined; }
  scene.add(rig.sun.target);
  const face = new THREE.DirectionalLight('#fff4e6', 1.1); face.name = 'faceLight'; scene.add(face, face.target);
  const fixed = new Set<THREE.BufferGeometry>();
  scene.traverse(o => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; const n = g?.attributes?.normal; if (!g || !n || fixed.has(g)) return; fixed.add(g);
    for (let k = 0; k < n.count; k++) { const x = n.getX(k), y = n.getY(k), z = n.getZ(k); if (!Number.isFinite(x + y + z) || x * x + y * y + z * z < 1e-8) n.setXYZ(k, 0, 1, 0); }
    n.needsUpdate = true; });
  return {scene, rig, sets, wk, nb, saw, mug, bag, oranges, norm, add, face};
};

// ---------------- card geometry helpers ----------------
const toDesign = (m: THREE.Object3D, w: V3): P2 => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize();
  const wp = V(0, 0, 0); m.getWorldPosition(wp); const d = w.clone().sub(wp); return [300 + d.dot(R) / sc.x * 600, 975 - d.dot(U) / sc.y * 1000]; };
const viewDesign = (m: THREE.Object3D, w: V3, cam: V3): P2 => { const wp = m.getWorldPosition(V(0, 0, 0)), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  const d = w.clone().sub(cam), den = d.dot(F); let p = w; if (Math.abs(den) > 1e-6) { const s = wp.clone().sub(cam).dot(F) / den; if (s > 0) p = cam.clone().addScaledVector(d, s); } return toDesign(m, p); };
const cardPt = (m: THREE.Object3D, x: number, y: number, fwd = .02) => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize(), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  const wp = V(0, 0, 0); m.getWorldPosition(wp); return {p: wp.addScaledVector(R, (x - 300) / 600 * sc.x).addScaledVector(U, (975 - y) / 1000 * sc.y).addScaledVector(F, fwd), R, U, F}; };

// ---------------- light ----------------
type Loc = 'street' | 'xray';
const locOf = (p: V3): Loc => p.x < -200 ? 'xray' : 'street';
const winterK = (t: number) => ss(WINTER0, WINTER1, t);
const setLook = (w: World, t: number, camP: V3, look: V3) => {
  const loc = locOf(camP), S = w.sets, R = w.rig, wk = winterK(t);
  S.street.visible = loc === 'street'; S.xray.visible = loc === 'xray'; S.sky.visible = loc === 'street';
  S.skyU.time.value = t; S.sky.position.copy(camP); S.setWinter(wk);
  const tgt = look.clone(); if (tgt.distanceTo(camP) > 30) tgt.copy(camP).add(look.clone().sub(camP).normalize().multiplyScalar(12));
  const sunD = V(-.55, .62, -.56).normalize();          // morning sun over the road, lighting the house fronts + faces
  R.sun.color.set(wk > .5 ? '#e8eef8' : '#ffe9c8'); R.sun.intensity = loc === 'street' ? lerp(4.2, 2.6, wk) : 1.2;
  R.fill.color.set('#a8c0ff'); R.fill.intensity = .35;
  R.hemi.color.set(wk > .5 ? '#dce6f2' : '#cfe0ff'); R.hemi.groundColor.set('#6b5a40'); R.hemi.intensity = loc === 'street' ? lerp(.4, .55, wk) : .5;
  w.scene.environmentIntensity = loc === 'street' ? .32 : .25;
  w.scene.fog = loc === 'street' ? new THREE.Fog(wk > .5 ? '#d4dce4' : '#c4d8ea', 35, 160) : null;
  w.scene.background = new THREE.Color(loc === 'xray' ? '#0d2a52' : '#9cc4e8');
  R.sun.target.position.copy(tgt); R.sun.position.copy(tgt).addScaledVector(sunD, 30); R.sun.target.updateMatrixWorld();
  const fwd = look.clone().sub(camP).normalize();
  w.face.position.copy(camP).addScaledVector(fwd, -4).add(V(0, 2.5, 0)); w.face.target.position.copy(camP).addScaledVector(fwd, 6); w.face.target.updateMatrixWorld();
  w.face.intensity = loc === 'street' ? .9 : 0;
  // the slabs: the worker's grooves grow as the saw passes; the neighbour's crack (strain in L03, the split in L04); frost + heave
  S.grooves.forEach((g, i) => g.set(grooveK(i, t)));
  S.joints.forEach(j => j.set(t > T.l9 - .1 ? 1 : ss(T.only, T.only + .8, t) * (t > T.l8 ? 1 : 0)));
  S.nbCrack.set(ss(SPLIT - .02, SPLIT + .22, t));
  S.iceCrack.visible = t > T.froze - .2; S.iceCrack.scale.set(1, 1 + 2 * ss(T.froze - .2, T.froze + .4, t), 1);
  const heave = ss(HEAVE0, HEAVE1, t); S.nbB.rotation.z = -heave * .016;     // the crack edge (its -x end) lifts ~5 cm
  S.iceCrack.position.y = SLAB_T + .004 + heave * .04;
  // the cut-away: shrink, then cracks (L08 = grooved section, cracks under the grooves)
  const sh = ss(T.l8 + .3, T.thinnest, t); S.secSlab.scale.x = 1 - .015 * sh; S.secGrooves.visible = true;
  S.secCrackA.set(0); S.secCrackB.forEach(c => c.set(ss(T.so8 - .05, T.only + .3, t)));
};

// ---------------- per frame: the cast ----------------
const setCast = (w: World, t: number) => {
  const {wk, nb} = w, b = bladeAt(t), cutting = t < T.l4;
  // the worker: behind the saw handlebars while cutting; then on his own slab near the line
  if (cutting) wk.k.mesh.position.set(b.x, 0, b.z + 1.35); else wk.k.mesh.position.copy(WK_REST);
  if (t > T.l6 && t < CATCH + .1) { const k = ss(FLY - .25, CATCH - .1, t); wk.k.mesh.position.copy(WK_REST.clone().lerp(V(.45, 0, .2), k)); }
  // the neighbour: with his mug on his slab (L02-L04); off screen in L05; walking in with groceries + the trip (L06-L07)
  nb.c = t > WINTER0 ? NEIGHBOR_W : NEIGHBOR_C;
  nb.k.mesh.visible = !(t > T.l5 - .05 && t < T.l6 - .3);
  if (t < T.l6 - .3) nb.k.mesh.position.copy(NB_MUG); else if (t < CATCH) nb.k.mesh.position.copy(nbWalk(t)); else nb.k.mesh.position.copy(LAND).add(V(0, .12, 0));
};
const drawCast = (w: World, t: number, cam: V3) => {
  const {wk, nb} = w, wm = wk.k.mesh, nm = nb.k.mesh, talk = (a: number, b: number) => t > a && t < b ? .45 + .45 * Math.sin(t * 15) : 0;
  // worker
  if (t < T.l4) { const sp = w.saw.g, hl = sp.localToWorld(SAW_HANDLE.clone().add(V(0, 0, .22))), hr = sp.localToWorld(SAW_HANDLE.clone().add(V(0, 0, -.22)));
    act(wk, t, t < T.purpose + .4 ? 'neutral' : t > T.laughed && t < T.l3 ? 'suspicious' : 'determined', {armPose: handsTo(viewDesign(wm, hr, cam), viewDesign(wm, hl, cam)), armFront: true, look: t < T.l2 ? 0 : .3}); }
  else if (t > FLY - .3 && t < T.l8) { const col = cardPt(nm, 300, 330, .05).p; act(wk, t, t < CATCH ? 'determined' : 'neutral', {armPose: handsTo(t > CATCH - .15 ? viewDesign(wm, col, cam) : null, null), armFront: true, look: -.4}); }
  else if (t >= T.l9 - .1) act(wk, t, 'smile_closed', {armPose: armsDown, look: -.2});
  else act(wk, t, 'neutral', {armPose: armsDown, look: -.3});
  // neighbour
  if (t < T.l5 - .05) { const sip = t > T.split - .5 && t < T.split + 1.2, mp = w.mug.position;
    const ex: Expr = t < T.laughed ? 'smug' : t < T.l3 ? 'laugh' : t < T.split ? (t < T.l4 ? 'smug' : 'sip') : 'shock';
    act(nb, t, ex, {armPose: handsTo(null, viewDesign(nm, mp, cam)), armFront: true, look: t < T.l3 ? .45 : -.1, talk: ex === 'laugh' ? .3 + .3 * Math.sin(t * 18) : 0}); void sip; }
  else if (t < TOE) { const bp = w.bag.position; act(nb, t, 'content', {mode: 'stroll', phase: t * 2.3, armPose: handsTo(viewDesign(nm, bp.clone().add(V(.13, .2, 0)), cam), viewDesign(nm, bp.clone().add(V(-.13, .2, 0)), cam)), armFront: true, look: .3}); }
  else if (t < CATCH) act(nb, t, 'panic', {mode: 'fall', armPose: flail(t), tilt: -.9 * ss(TOE, FLY, t)});
  else act(nb, t, t < T.l8 ? 'sheepish' : 'relief', {mode: 'fall', armPose: flail(t * .3), tilt: -.75 + .1 * Math.sin(t * 3), talk: talk(-1, -1)});
};

// ---------------- per frame: props + sprites ----------------
const setProps = (w: World, t: number, camera: THREE.PerspectiveCamera) => {
  const cam = camera.position, norm: Spr[] = [], add: Spr[] = [], loc = locOf(cam);
  // the saw: on the groove being cut (blade spinning); parked on the verge after
  const b = bladeAt(t), sg = w.saw.g; if (t < T.l4) { sg.visible = true; sg.position.set(b.x, SLAB_T - .07, b.z); } else { sg.visible = loc === 'street'; sg.position.set(2.6, 0, -1.2); sg.rotation.y = Math.PI * .4; }
  if (t < T.l4) sg.rotation.y = Math.PI / 2;
  w.saw.blade.rotation.z = t < T.l4 ? -t * 60 : 0;
  // dust + sparks at the blade while it bites (a plume blown back over the slab)
  if (b.on && t < T.l4 && loc === 'street') { const bp = V(b.x, SLAB_T, b.z - .2);
    for (let i = 0; i < 40; i++) { const ph = ((t * 1.1 + rnd(i, 1)) % 1); const p = bp.clone().add(V(-.15 - 1.3 * ph * (.5 + .5 * rnd(i, 2)), .03 + .5 * ph * (.3 + .7 * rnd(i, 3)), .1 + (rnd(i, 4) - .5) * .4 * ph));
      norm.push({x: p.x, y: p.y, z: p.z, s: .04 + .3 * ph, r: i + t, c: [.92, .9, .86], a: .3 * (1 - ph) * (ph > .04 ? 1 : ph / .04), f: CELL.blob0 + (i % 2)}); }
    for (let i = 0; i < 26; i++) { const ph = ((t * 3 + rnd(i, 5)) % 1); const p = bp.clone().add(V((rnd(i, 6) - .5) * .35 * ph, .02 + .25 * ph - .3 * ph * ph, -.3 * ph - .5 * ph * rnd(i, 7)));
      add.push({x: p.x, y: p.y, z: p.z, s: .012, r: 0, c: [2.4, 1.4, .5], a: 1 - ph, f: CELL.dot}); } }
  // the mug in the neighbour's left hand (screen right); dropped on the split
  const nm = w.nb.k.mesh; w.mug.visible = t < T.l5 - .05 && loc === 'street';
  if (w.mug.visible) { const lift = t > T.split - .5 && t < T.split - .02 ? ss(T.split - .5, T.split - .15, t) : 0; const a = cardPt(nm, 470, 600 - 260 * lift, .12).p; w.mug.position.copy(a); w.mug.rotation.z = -.2 * lift; }
  // groceries: carried (L06); flung on the trip; the oranges arc out and bounce
  w.bag.visible = t > T.l6 - .3 && loc === 'street' && t < T.l9 + 99;
  if (t < TOE) { const a = cardPt(nm, 300, 640, .16).p; w.bag.position.copy(a).add(V(0, -.2, 0)); w.bag.rotation.set(0, 0, 0); }
  else { const k = clamp01((t - TOE) / 1.1), p0 = cardPt(nm, 300, 640, .16).p; void p0; const start = TRIP.clone().add(V(.1, .75, .1)); const p = start.clone().lerp(LAND.clone().add(V(.8, 0, .55)), k); p.y = .75 + 1.2 * k - 1.95 * k * k; if (p.y < 0) p.y = 0;
    w.bag.position.copy(p); w.bag.rotation.set(0, 0, -1.4 * k); }
  w.oranges.forEach((o, i) => { const k0 = t - TOE - .05 * i; o.visible = k0 > 0 && loc === 'street'; if (!o.visible) return;
    const vx = .9 + .5 * rnd(i, 1), vz = (rnd(i, 2) - .5) * 1.2, vy = 2.2 + .8 * rnd(i, 3); let x = TRIP.x + .1 + vx * k0, y = .85 + vy * k0 - 4.9 * k0 * k0, z = TRIP.z + .1 + vz * k0;
    if (y < .045) { const tl = (vy + Math.sqrt(vy * vy + 4 * 4.9 * .8)) / 9.8; const k1 = k0 - tl; y = .045 + Math.max(0, .6 * vy * .3 * k1 - 4.9 * k1 * k1); x = TRIP.x + .1 + vx * (tl + .5 * Math.min(k1, 1.4)); z = TRIP.z + .1 + vz * (tl + .5 * Math.min(k1, 1.4)); }
    o.position.set(x, Math.max(.045, y), z); o.rotation.set(k0 * 9, k0 * 5, 0); });
  // the frost arriving: sparkles drifting; the ice in the crack crunching up on the heave
  if (loc === 'street' && t > WINTER0 && t < T.l6) { for (let i = 0; i < 50; i++) { const p = V(-6 + 12 * rnd(i, 1), .05 + 1.5 * ((rnd(i, 2) + t * .1) % 1), -1 + 3 * rnd(i, 3)); add.push({x: p.x, y: p.y, z: p.z, s: .01, r: 0, c: [1.4, 1.6, 1.9], a: .5 * winterK(t), f: CELL.dot}); } }
  { const k = t - HEAVE0; if (k > 0 && k < 1.2 && loc === 'street') for (let i = 0; i < 30; i++) { const kk = k * (.7 + .5 * rnd(i, 4)); const p = V(NB_CRACK_X + (rnd(i, 5) - .5) * .2, SLAB_T + .02 + .4 * kk - .6 * kk * kk, -.7 + 1.4 * rnd(i, 6));
      if (p.y > 0) add.push({x: p.x, y: p.y, z: p.z, s: .012, r: 0, c: [1.5, 1.7, 2], a: 1 - k / 1.2, f: CELL.dot}); } }
  // the water creeping into the crack (L05)
  if (loc === 'street' && t > T.water - .2 && t < T.froze + .3) { for (let i = 0; i < 40; i++) { const z = -.7 + 1.4 * rnd(i, 7), ph = ((t * .9 + rnd(i, 8)) % 1); add.push({x: NB_CRACK_X + .01 * Math.sin(z * 30), y: SLAB_T + .004, z: z + .05 * ph, s: .012, r: 0, c: [.6, .9, 1.4], a: .7 * (1 - ph), f: CELL.dot}); } }
  // the split: concrete chips + a dust puff along the crack
  { const k = t - SPLIT; if (k > 0 && k < 1.2 && loc === 'street') for (let i = 0; i < 40; i++) { const kk = k * (.6 + .6 * rnd(i, 1)); const z = -.72 + 1.44 * rnd(i, 2);
      norm.push({x: NB_CRACK_X + (rnd(i, 3) - .5) * .1, y: SLAB_T + .05 + .35 * kk, z, s: .06 + .3 * kk, r: i, c: [.85, .83, .8], a: .5 * (1 - k / 1.2), f: CELL.blob0 + (i % 2)}); } }
  w.norm.set(norm, cam); w.add.set(add, cam);
};

// ---------------- camera ----------------
type Anchor = 'saw' | 'nb';
type Key = {t: number; p: number[]; l: number[]; fov: number; thru?: boolean; a?: Anchor; f?: number[]};
const K = (t: number, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, p, l, fov, ...o});
const anchorAt = (a: Anchor | undefined, t: number) => { if (!a) return V(0, 0, 0); if (a === 'saw') { const b = bladeAt(t); return V(b.x, 0, b.z); } return nbWalk(Math.min(t, CATCH)).setY(0); };
type Shot = {at: number; keys: [number, number[], number[], number, Partial<Key>?][]};
const a3 = (a: V3, x: number, y: number, z: number) => [a.x + x, a.y + y, a.z + z];
const NB_HEAD = headOf(NB_MUG, NB_H), WK_HEAD = headOf(WK_REST, WK_H), CRACK = V(NB_CRACK_X, SLAB_T, 0);
const SHOTS: Shot[] = [
  // L01 frame 0: low in front of the saw (road side), the blade + dust in the bottom of frame, the worker's deadpan face
  // filling the top; we creep back with the saw as it comes toward us
  {at: 0, keys: [[0, [-.3, .3, -1.35], [.05, .75, .55], 55, {a: 'saw', f: [0, 1.6, 1.35]}], [1, [-.32, .36, -1.6], [.05, .78, .55], 56, {a: 'saw', f: [0, 1.6, 1.35]}]]},
  // L02 "His neighbor laughed": the neighbour on his own gleaming slab, mug up, laughing; a whip-pan feel
  {at: T.l2 - .05, keys: [[0, a3(NB_MUG, .5, 1.5, -3.0), a3(NB_MUG, 0, 1.45, 0), 34, {f: NB_HEAD.toArray()}], [1, a3(NB_MUG, .4, 1.45, -2.6), a3(NB_MUG, 0, 1.45, 0), 32]]},
  // "smooth as glass": skimming low along his glossy slab toward him, the sun glinting on it
  {at: T.smooth2 - .3, keys: [[0, [NB0 + .7, .22, -.25], a3(NB_MUG, 0, 1.0, 0), 34, {f: NB_HEAD.toArray()}], [1, [NB0 + 1.9, .2, -.2], a3(NB_MUG, 0, 1.05, 0), 32]]},
  // "and he wasn't cutting anything": the two-shot across the lot line: his smooth slab vs the worker's grooves
  {at: T.wasnt - .05, keys: [[0, [-.35, 2.4, -9.4], [-.35, .9, .3], 40, {f: [-.35, 1.2, .3]}], [1, [-.35, 2.3, -8.6], [-.35, .9, .3], 40]]},
  // L03 "But concrete shrinks as it dries": low on the neighbour's slab, him sipping on it (the strain overlay over the slab)
  {at: T.l3 - .05, keys: [[0, [-3.7, .95, -4.0], [-2.85, .75, .1], 40, {f: [-2.6, 1.0, .15]}], [1, [-3.6, .9, -3.6], [-2.85, .75, .1], 38]]},
  // "And a slab that can't shrink tears itself apart": push down onto the strain line (it flashes, holds)
  {at: T.and3 - .05, keys: [[0, a3(CRACK, .9, 1.1, -1.9), a3(CRACK, 0, 0, .1), 40, {f: CRACK.toArray()}], [1, a3(CRACK, .55, .85, -1.3), a3(CRACK, 0, 0, .1), 38]]},
  // L04 "Three weeks later": the neighbour sipping on his slab, the crack-to-be between us
  {at: T.l4 - .05, keys: [[0, [-2.75, .6, -2.9], [-2.65, 1.0, .1], 44, {f: NB_HEAD.toArray()}], [1, [-2.75, .55, -2.6], [-2.65, 1.02, .1], 42]]},
  // SPLIT: the crack rips across between us and him (impact frames held), then his face
  {at: SPLIT - .02, keys: [[0, [-2.85, .75, -3.0], [-2.8, .85, .1], 46, {f: CRACK.toArray()}], [1, [-2.85, .75, -3.0], [-2.8, .85, .1], 46]]},
  {at: T.middle - .05, keys: [[0, a3(NB_HEAD, .1, -.05, -1.25), a3(NB_HEAD, 0, -.12, 0), 34, {f: NB_HEAD.toArray()}], [1, a3(NB_HEAD, .08, -.05, -1.05), a3(NB_HEAD, 0, -.12, 0), 32]]},
  // L05 "Then came the frost": the wide of both yards going white (time-lapse)
  {at: T.l5 - .05, keys: [[0, [-1.5, 2.6, -7.5], [-1.5, 1.2, 3], 40, {f: [-1.5, 1, 1]}], [1, [-1.6, 2.5, -6.8], [-1.6, 1.1, 3], 40]]},
  // "Water got into the crack, froze, and shoved one edge up": macro low on the crack
  {at: T.water - .05, keys: [[0, a3(CRACK, .55, .22, -1.05), a3(CRACK, 0, .02, .05), 36, {f: CRACK.toArray()}], [1, a3(CRACK, .45, .2, -.9), a3(CRACK, 0, .03, .05), 34]]},
  // L06 "The neighbor stepped out with his groceries": tracking alongside him on his slab
  {at: T.l6 - .05, keys: [[0, [.6, 1.25, -2.8], [-.1, 1.05, .1], 40, {a: 'nb', f: [0, 1.3, 0]}], [1, [.4, 1.2, -2.5], [-.2, 1.0, .1], 38, {a: 'nb', f: [0, 1.3, 0]}]]},
  // "caught his toe": low on the heaved lip, his foot hitting it (Dutch)
  {at: TOE - .12, keys: [[0, a3(CRACK, .3, .25, -1.25), a3(CRACK, -.15, .35, .1), 40, {f: CRACK.toArray()}], [1, a3(CRACK, .3, .27, -1.2), a3(CRACK, 0, .55, .1), 42]]},
  // "and went flying": the side wide, slow-mo, oranges in the air, the worker waiting at right
  {at: FLY - .08, keys: [[0, [-1.4, 1.1, -4.6], [-1.6, 1.0, .2], 40, {f: [-1.6, 1.0, .2]}], [1, [-1.2, 1.15, -4.3], [-1.0, 1.0, .2], 40]]},
  // L07 "The worker caught him.": the two-shot, the catch (impact), deadpan
  {at: T.l7 - .05, keys: [[0, [.3, 1.35, -2.8], [.15, 1.1, .2], 40, {f: [.2, 1.3, .2]}], [1, [.3, 1.35, -2.55], [.15, 1.12, .2], 38]]},
  // L08 the cut-away: the section with its grooves; push to a groove; the crack forms under it
  {at: T.l8 - .05, keys: [[0, [VX + .45, .45, 4.0], [VX + .45, .2, 0], 40, {f: [VX + .45, .2, 0]}], [1, [VX + .7, .42, 3.0], [VX + .7, .2, 0], 38]]},
  {at: T.thinnest - .1, keys: [[0, [VX + .9, .4, 1.25], [VX + .9, .3, 0], 38, {f: [VX + .9, .3, 0]}], [1, [VX + .9, .38, 1.1], [VX + .9, .3, 0], 36]]},
  {at: T.so8 - .05, keys: [[0, [VX + .9, .35, 2.2], [VX + .9, .2, 0], 40, {f: [VX + .9, .2, 0]}], [1, [VX + .9, .32, 1.6], [VX + .9, .2, 0], 38]]},
  // L09 "Look down on your next walk": both of them on the cut sidewalk in the frost; then straight down onto a line
  {at: T.l9 - .05, keys: [[0, [1.2, 1.5, -3.0], [.9, 1.0, .2], 40, {f: [.6, 1.2, .2]}], [1, [1.3, 1.6, -2.6], [1.1, .7, .3], 40]]},
  {at: T.those - .05, keys: [[0, [GROOVES_X[0] + .05, 1.4, -.6], [GROOVES_X[0], SLAB_T, .05], 40, {f: [GROOVES_X[0], SLAB_T, 0]}], [1, [GROOVES_X[0] + .02, .55, -.15], [GROOVES_X[0], SLAB_T, .05], 36]]},
];
const KEYS: Key[] = SHOTS.flatMap((sh, i) => { const nx = i + 1 < SHOTS.length ? SHOTS[i + 1].at - .002 : END + 1;
  return sh.keys.map(([t, p, l, fov, o], j) => K(j === 0 ? sh.at : t === 1 ? nx : t, p, l, fov, {...o})); });
const KICKS: [number, number, number][] = [[SPLIT, .5, .03], [T.tears, .3, .012], [HEAVE0, .3, .012], [TOE, .3, .02], [CATCH, .4, .02]];
const shakeAt = (t: number) => KICKS.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0) + (t < T.l4 && bladeAt(t).on ? .0025 : 0);
const keyWorld = (k: Key, t: number) => { const o = anchorAt(k.a, t); return {p: V(k.p[0], k.p[1], k.p[2]).add(o), l: V(k.l[0], k.l[1], k.l[2]).add(o), fov: k.fov, f: k.f ? V(k.f[0], k.f[1], k.f[2]).add(o) : null}; };
const cr = (a: V3, b: V3, c: V3, d: V3, s: number) => { const s2 = s * s, s3 = s2 * s, L = c.distanceTo(b);
  const m1 = c.clone().sub(a).multiplyScalar(L / Math.max(1e-6, L + b.distanceTo(a))), m2 = d.clone().sub(b).multiplyScalar(L / Math.max(1e-6, L + d.distanceTo(c)));
  return V(0, 0, 0).addScaledVector(b, 2 * s3 - 3 * s2 + 1).addScaledVector(m1, s3 - 2 * s2 + s).addScaledVector(c, -2 * s3 + 3 * s2).addScaledVector(m2, s3 - s2); };
export const camAt = (t: number) => {
  const keys = KEYS, runs: {a: number; b: number}[] = []; { let a = 0; for (let i = 1; i < keys.length; i++) if (!keys[i].thru) { runs.push({a, b: i}); a = i; } }
  const run = runs.find(r => t < keys[r.b].t) ?? runs[runs.length - 1];
  const ta = keys[run.a].t, tb = keys[run.b].t, tau = ta + smooth((t - ta) / (tb - ta)) * (tb - ta);
  let i = run.a; while (i < run.b - 1 && tau >= keys[i + 1].t) i++;
  const s = clamp01((tau - keys[i].t) / (keys[i + 1].t - keys[i].t));
  const g = (j: number) => keyWorld(keys[Math.max(run.a, Math.min(run.b, j))], t);
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
  const f = keyWorld(keys[run.a], t).f;
  return {p: cr(a.p, b.p, c.p, d.p, s), l: cr(a.l, b.l, c.l, d.l, s), fov: lerp(b.fov, c.fov, s), f}; };

// ---------------- captions (number words shown as digits) ----------------
const NUMW: Record<string, number> = {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10};
const bare = (s: string) => s.toLowerCase().replace(/[^a-z-]/g, '');
const isNum = (s: string) => { const b = bare(s); return b.length > 0 && b.split('-').every(p => p in NUMW); };
type Tok = {text: string; start: number; end: number; line: string};
const TOKS: Tok[] = W.map(w => ({text: isNum(w.word) ? String(bare(w.word).split('-').reduce((m, p) => m + NUMW[p], 0)) : w.word.replace(/^"|[.,!?:"]+$/g, '').replace(/"/g, '').toUpperCase(), start: w.start, end: w.end, line: w.line}));
const GROUPS: Tok[][] = (() => { const gs: Tok[][] = []; let g: Tok[] = []; const flush = () => { if (g.length) gs.push(g); g = []; };
  TOKS.forEach((tk, i) => { if (i && TOKS[i - 1].line !== tk.line) flush(); g.push(tk); if (g.length === 2) flush(); }); flush(); return gs; })();
const captionAt = (t: number) => { const g = GROUPS.find((gr, i) => t >= gr[0].start - .05 && t < Math.min(gr[gr.length - 1].end + .2, GROUPS[i + 1]?.[0].start ?? 1e9)); return g ? g.map(x => x.text).join(' ') : ''; };

// ---------------- the anime overlay ----------------
const IMPACTS: Impact[] = [{t: SPLIT, p: CRACK.clone(), big: 1}, {t: TOE, p: CRACK.clone().add(V(0, .1, 0)), big: .5}, {t: CATCH, p: V(.1, 1.4, .2), big: .8}];
type Label = {a: number; b: number; text: string; x: number; y: number; size: number; col: string; rot: number};
const LABELS: Label[] = [
  {a: T.l4 - .02, b: SPLIT - .05, text: '3 WEEKS LATER', x: .5, y: .17, size: 130, col: '#ffffff', rot: -.04},
  {a: T.thinnest - .05, b: T.like - .05, text: 'THINNEST', x: .5, y: .2, size: 150, col: '#ffd23a', rot: -.05},
];
type SfxW = {t: number; d: number; text: string; x: number; y: number; size: number; rot: number; col: string; p?: V3};
const SFXW: SfxW[] = [
  {t: 0, d: 1.2, text: 'VRRRMM!', x: .7, y: .58, size: 140, rot: -.14, col: '#ffd23a'},
  {t: T.laughed, d: 1.0, text: 'HA HA!', x: .72, y: .2, size: 130, rot: .12, col: '#ffffff'},
  {t: SPLIT + .47, d: 1.0, text: 'KRAK!!', x: .62, y: .62, size: 170, rot: -.12, col: '#ffffff'},
  {t: HEAVE0 + .05, d: .8, text: 'CRUNCH', x: .5, y: .22, size: 130, rot: .1, col: '#cfeaff'},
  {t: CATCH + .27, d: .8, text: 'GRAB!', x: .3, y: .22, size: 140, rot: -.1, col: '#ffd23a'},
];
const ROLLS: [number, number, number][] = [[T.and3 - .05, T.l4 - .05, -.08], [TOE - .12, T.l7 - .05, .16], [SPLIT - .02, T.middle - .05, .1]];
const rollAt = (t: number) => { for (const [a, b, r] of ROLLS) if (t >= a && t < b) return r; return 0; };
const drawLabel = (g: CanvasRenderingContext2D, W: number, H: number, text: string, x: number, y: number, size: number, col: string, rot: number, pop: number) => {
  const sc = W / 1080; g.save(); g.translate(x * W, y * H); g.rotate(rot); g.scale(pop, pop);
  g.font = `${size * sc}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 26 * sc; g.strokeStyle = '#111'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
const arrow = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w: number, col: string) => { const a = Math.atan2(y1 - y0, x1 - x0);
  g.save(); g.strokeStyle = '#111'; g.lineWidth = w + 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.fillStyle = col; g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); g.moveTo(x1 + Math.cos(a) * w * 1.6, y1 + Math.sin(a) * w * 1.6); g.lineTo(x1 + Math.cos(a + 2.4) * w * 2.2, y1 + Math.sin(a + 2.4) * w * 2.2); g.lineTo(x1 + Math.cos(a - 2.4) * w * 2.2, y1 + Math.sin(a - 2.4) * w * 2.2); g.closePath(); g.fill(); g.stroke(); g.restore(); };
/** the paper towel inset (L08): a sheet hanging off a roll tears cleanly along its row of holes */
const drawTowel = (g: CanvasRenderingContext2D, Wd: number, Hd: number, a: number, k: number) => {
  const sc = Wd / 1080, cx = Wd * .5, cy = Hd * .42, w = 520 * sc, h = 560 * sc; g.save(); g.globalAlpha = a; g.translate(cx, cy); g.rotate(-.04);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#111'; g.lineWidth = 14 * sc; g.fillRect(-w / 2 - 30 * sc, -h / 2 - 30 * sc, w + 60 * sc, h + 60 * sc); g.strokeRect(-w / 2 - 30 * sc, -h / 2 - 30 * sc, w + 60 * sc, h + 60 * sc);
  // the roll at the top
  g.fillStyle = '#e8e4da'; g.beginPath(); g.ellipse(0, -h / 2 + 30 * sc, w * .5, 40 * sc, 0, 0, 6.3); g.fill(); g.lineWidth = 6 * sc; g.stroke();
  const py = -h / 2 + 200 * sc, drop = 120 * sc * k * k;
  const sheet = (y0: number, y1: number, dy: number, rot: number) => { g.save(); g.translate(0, dy); g.rotate(rot); g.fillStyle = '#fbfaf6'; g.fillRect(-w * .42, y0, w * .84, y1 - y0); g.strokeStyle = '#111'; g.lineWidth = 6 * sc; g.strokeRect(-w * .42, y0, w * .84, y1 - y0);
    g.strokeStyle = 'rgba(120,140,170,.35)'; g.lineWidth = 3 * sc; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-w * .38, y0 + 30 * sc + i * 34 * sc); g.lineTo(w * .38, y0 + 30 * sc + i * 34 * sc); g.stroke(); } g.restore(); };
  sheet(-h / 2 + 60 * sc, py, 0, 0); sheet(py, h / 2 - 20 * sc, drop, .12 * k);
  // the row of holes (the perforation), red-highlighted
  g.fillStyle = '#ff5a3a'; for (let i = 0; i < 14; i++) { const x = -w * .4 + i * w * .8 / 13; g.beginPath(); g.ellipse(x, py + drop * .5 * (x / w + .5), 7 * sc, 5 * sc, 0, 0, 6.3); g.fill(); }
  g.restore(); };
const drawOverlay = (g: CanvasRenderingContext2D, Wd: number, Hd: number, t: number, camera: THREE.PerspectiveCamera, w: World) => {
  g.clearRect(0, 0, Wd, Hd);
  const scr = (p: V3) => { const q = p.clone().project(camera); return [(q.x * .5 + .5) * Wd, (-q.y * .5 + .5) * Hd, q.z] as const; };
  const sc = Wd / 1080;
  // frame 0: speed lines streaming off the blade toward the face
  if (t < T.l1e + .3) { const b = bladeAt(t), [x, y] = scr(V(b.x, SLAB_T, b.z)); drawSpeedLines(g, Wd, Hd, x, y, .5 * (1 - ss(T.l1e - .4, T.l1e + .3, t)), t, '#ffffff', .3); }
  if (t > T.laughed && t < T.smooth2 - .3) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .32, .55, t);
  // L03: the shrink: arrows pulling the neighbour's slab in from both ends; a red strain line at the crack-to-be
  if (t > T.shrinks - .1 && t < T.l4 - .05) { const k = ss(T.shrinks - .1, T.shrinks + .3, t), pulse = .6 + .4 * Math.sin(t * 14);
    const L0 = scr(V(NB0 + .3, SLAB_T + .02, 0)), L1 = scr(V(NB_CRACK_X - .6, SLAB_T + .02, 0)), R0 = scr(V(-.3, SLAB_T + .02, 0)), R1 = scr(V(NB_CRACK_X + .6, SLAB_T + .02, 0));
    g.save(); g.globalAlpha = k; if (L0[2] < 1) arrow(g, L0[0], L0[1], L0[0] + (L1[0] - L0[0]) * .45, L0[1] + (L1[1] - L0[1]) * .45, 18 * sc, '#7fe0ff'); if (R0[2] < 1) arrow(g, R0[0], R0[1], R0[0] + (R1[0] - R0[0]) * .45, R0[1] + (R1[1] - R0[1]) * .45, 18 * sc, '#7fe0ff');
    const a = scr(V(NB_CRACK_X, SLAB_T + .01, -SLAB_W / 2)), b = scr(V(NB_CRACK_X, SLAB_T + .01, SLAB_W / 2)), flash = t > T.tears && t < T.tears + .25;
    g.strokeStyle = flash ? '#ffffff' : `rgba(255,70,50,${pulse})`; g.lineWidth = (flash ? 16 : 9) * sc; g.shadowColor = '#ff3a2a'; g.shadowBlur = 24 * sc; g.beginPath();
    for (let i = 0; i <= 12; i++) { const f = i / 12; const x = a[0] + (b[0] - a[0]) * f + (i % 2 ? 1 : -1) * 10 * sc, y = a[1] + (b[1] - a[1]) * f; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore(); }
  // the split: focus lines on his face after
  if (t > T.middle - .05 && t < T.l5 - .05) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .36, .7, t);
  // "went flying": speed lines streaming behind him
  if (t > FLY - .08 && t < CATCH) { const [x, y] = scr(w.nb.k.mesh.position.clone().add(V(0, 1, 0))); drawSpeedLines(g, Wd, Hd, x, y, .6, t * .3, '#ffffff', .25); }
  // L08: arrows pulling the section in; the paper towel inset; the crack hiding under the groove
  if (t > T.l8 && t < T.thinnest - .1) { const k = ss(T.l8, T.l8 + .4, t); const a0 = scr(V(VX - 1.75, .2, .32)), a1 = scr(V(VX - 1.1, .2, .32)), b0 = scr(V(VX + 1.75, .2, .32)), b1 = scr(V(VX + 1.1, .2, .32));
    g.save(); g.globalAlpha = k; arrow(g, a0[0], a0[1], a1[0], a1[1], 18 * sc, '#7fe0ff'); arrow(g, b0[0], b0[1], b1[0], b1[1], 18 * sc, '#7fe0ff'); g.restore(); }
  if (t > T.thinnest - .1 && t < T.like) { const [x, y] = scr(V(VX + .9, .3, .32)); g.save(); g.strokeStyle = '#ffd23a'; g.lineWidth = 10 * sc; g.beginPath(); g.arc(x, y, 90 * sc * (1.3 - .3 * ss(T.thinnest - .1, T.thinnest + .2, t)), 0, 6.3); g.stroke(); g.restore(); }
  if (t > T.like - .05 && t < T.so8 - .05) drawTowel(g, Wd, Hd, ss(T.like - .05, T.like + .15, t) * (1 - ss(T.so8 - .25, T.so8 - .05, t)), ss(T.towel - .3, T.towel + .4, t));
  if (t > T.only - .05 && t < T.l9 - .05) { const [x, y] = scr(V(VX + .9, .18, .32)); arrow(g, x + 200 * sc, y - 160 * sc, x + 40 * sc, y - 20 * sc, 16 * sc, '#ffd23a'); }
  // L09: a ring round the hairline crack sitting in the groove
  if (t > T.cracks9 - .1) { const [x, y] = scr(V(GROOVES_X[0], SLAB_T, .05)), k = ss(T.cracks9 - .1, T.cracks9 + .25, t); g.save(); g.strokeStyle = '#ffd23a'; g.lineWidth = 10 * sc; g.globalAlpha = k; g.beginPath(); g.ellipse(x, y, 110 * sc * (1.5 - .5 * k), 300 * sc * (1.5 - .5 * k), 0, 0, 6.3); g.stroke(); g.restore(); }
  // manga sound words
  for (const S of SFXW) { const k = (t - S.t) / S.d; if (k < 0 || k > 1) continue; let x = S.x * Wd, y = S.y * Hd;
    if (S.p) { const q = scr(S.p); x = Math.min(Wd * .78, Math.max(Wd * .22, q[0] + S.x * Wd)); y = Math.min(Hd * .8, Math.max(Hd * .18, q[1] + S.y * Hd)); }
    drawSfx(g, Wd, S.text, x, y, S.size, S.rot, k, FONT, S.col, Math.floor(S.t * 7 + 3)); }
  const ip = impactPhase(t, IMPACTS); if (ip) { const [x, y] = scr(ip.im.p); drawImpact(g, Wd, Hd, x, y, ip.f, ip.im.big, Math.floor(ip.im.t * 10)); }
  for (const L of LABELS) if (t >= L.a && t < L.b) { const k = (t - L.a) * 30, pop = k < 4 ? 1.8 - .8 * (k / 4) : 1 + .02 * Math.sin(t * 9); drawLabel(g, Wd, Hd, L.text, L.x, L.y, L.size, L.col, L.rot, pop); }
};

export type DebugCam = {t: number; p?: number[]; l?: number[]; fov?: number; nolens?: boolean; probe?: boolean; off?: string[]};
export const SidewalkShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
  const canvas = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null), frame0 = useCurrentFrame(), frame = cam ? Math.round(cam.t * FPS) : frame0, {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture; atlas: THREE.Texture} | null>(null), [handle] = useState(() => delayRender('assets', {timeoutInMilliseconds: 240000}));
  useLayoutEffect(() => { Promise.all([new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')), loadAtlas(p => staticFile(`lib/${p}`)), document.fonts.load(`120px ${FONT}`).catch(() => null)])
      .then(([env, atlas]) => { setSt({env, atlas}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; w?: World; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur; ao?: {enabled: boolean}}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current, t = frame / FPS;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false);
      R.w = buildWorld(R.renderer, st.env, st.atlas); R.camera = new THREE.PerspectiveCamera(40, width / height, .005, 2000); R.camera.layers.enable(NOINK);
      const {composer, lens, ao} = makePost(R.renderer, R.w.scene, R.camera, width, height); R.composer = composer; R.lens = lens; R.ao = ao; }
    if (R.ao) R.ao.enabled = !cam?.off?.includes('ao');
    const w = R.w!, camera = R.camera!;
    const c = cam?.p ? {p: V(cam.p[0], cam.p[1], cam.p[2]), l: V(cam.l![0], cam.l![1], cam.l![2]), fov: cam.fov ?? 40, f: null as V3 | null} : camAt(t), shake = cam?.p ? 0 : shakeAt(t);
    const dist = c.p.distanceTo(c.l); c.l.add(V(Math.sin(t * 71) * shake * dist, Math.sin(t * 53 + 1) * shake * dist, 0));
    camera.fov = c.fov; camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.l); const roll = cam?.p ? 0 : rollAt(t); if (roll) camera.rotateZ(roll);
    camera.near = dist < 1 ? .004 : .03; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    setLook(w, t, c.p, c.l);
    setCast(w, t); w.scene.updateMatrixWorld(true); faceCards(w.scene, camera); w.scene.updateMatrixWorld(true);
    w.scene.traverse(o => { if (o.userData.shadow) (o.userData.shadow as THREE.Object3D).visible = o.visible; });
    setProps(w, t, camera); w.scene.updateMatrixWorld(true); drawCast(w, t, c.p); w.scene.updateMatrixWorld(true);
    const fd = c.f ? c.p.distanceTo(c.f) : dist; R.lens!.focus = fd; R.lens!.cInf = cam?.nolens ? 0 : (fd < .8 ? 3 : 2.4 * (1 - ss(2, 8, fd)));
    if (cam?.off) { const off = cam.off; w.norm.mesh.visible = !off.includes('norm'); w.add.mesh.visible = !off.includes('add'); w.scene.traverse(o => { if (o.name && off.includes(o.name)) o.visible = false; }); }
    R.composer!.render();
    const og = over.current?.getContext('2d'); if (og) drawOverlay(og, width, height, t, camera, w);
    if (cam?.probe) { const el = document.getElementById('probe'); if (el) { const r = (v: V3) => v.toArray().map(x => +x.toFixed(2)), wm = w.wk.k.mesh, nm = w.nb.k.mesh;
      el.innerText = 'c=' + JSON.stringify({p: r(c.p), l: r(c.l), wk: r(wm.position), wsc: r(wm.scale), wkHead: r(cardPt(wm, 300, 230).p), nb: r(nm.position), nbHead: r(cardPt(nm, 300, 230).p), saw: r(w.saw.g.position)}); } }
  }, [frame, width, height, st, cam]);
  const t = frame / FPS, cap = captionAt(t), sc = width / 1080, ip = impactPhase(t, IMPACTS), L = ip ? impactLook(ip.f, ip.im.big) : null;
  const jx = L ? (rnd(ip!.f, 3) - .5) * 40 * sc * ip!.im.big : 0, jy = L ? (rnd(ip!.f, 4) - .5) * 40 * sc * ip!.im.big : 0;
  return <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
   <AbsoluteFill style={{transform: L ? `translate(${jx}px, ${jy}px) scale(${L.zoom})` : 'none'}}>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block', filter: L ? L.filter : 'none'}} />
    {L?.tint && <AbsoluteFill style={{background: L.tint, mixBlendMode: 'multiply'}} />}
    <canvas ref={over} width={width} height={height} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />
   </AbsoluteFill>
    {cam?.probe && <div id="probe" style={{position: 'absolute', top: 60, left: 20, right: 20, color: '#0f0', fontSize: 40, fontFamily: 'monospace', wordBreak: 'break-all'}} />}
    {cap && !ip && <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '29%'}}>
      <div style={{fontFamily: `${FONT}, Arial Black, sans-serif`, fontSize: 104 * sc, color: '#fff', WebkitTextStroke: `${14 * sc}px #111`, paintOrder: 'stroke fill',
        letterSpacing: 1 * sc, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 ${6 * sc}px 0 rgba(0,0,0,.35)`}}>{cap}</div></AbsoluteFill>}
  </AbsoluteFill>;
};
void XRAY; void lerp; void heroH;
