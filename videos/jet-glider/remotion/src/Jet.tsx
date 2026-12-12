// This Jet Ran Out of Fuel at 41,000 Feet (script v3, owner-approved 2026-12-12: "Build it"). Told as SCENES, not facts
// (owner 2026-12-12): frame 0 = the captain's face in the amber flash, the fuel needle on E, the engines winding down;
// the stick is planted in L01-L02 and pays off in L12 (pounds, not kilograms). Danger by ~8 s (both engines out), the
// screens go black (a silent beat), the gag (the glider pilot vs a hundred tons), the turn (race day on the runway), the
// big action after a silent beat (the nose wheel snaps; sparks), the payoff (racers hose the nose), the reveal on the
// object (the cut-away tank draining to half), then one beat after.
// Owner rules (STYLE-LOCK 6): anime layer on lit cards + textured sets; no subject blurry; long impact frames; layered
// impact SFX; a silent beat before the big action; characters well lit; props never over faces; the camera never clips.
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
import {lightRig, loadCaptionFont, makePost, type Rig} from './kit/world';
import {CAPTAIN, CAPTAIN_C, COPILOT, COPILOT_C, CROWD, DAD, DAD_C, MECHANIC, MECHANIC_C, RACER, RACER2, RACER2_C, RACER_C} from './cast';
import {CELL, loadAtlas, makeSprites, type Spr, type Sprites} from './fire';
import {CP, JET, TANK, fuse, makeBike, makeClipboard, makeExtinguisher, makeGlider, makeHotDog, makeJet, makeStick, type Jet} from './props';
import {COCKPIT, KX, RW, SKYP, STRIP, SX, XRAY, XX, CX, buildSets, type Lib, type Sets} from './sets';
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
export const JET_FRAMES = Math.ceil(END * FPS);
export const T = {
  l1: ev('L01', 0), because: ev('L01', 10), stick1: ev('L01', 13), l1e: ev('L01', -1, true),
  l2: ev('L02', 0), mech: ev('L02', 8), poking: ev('L02', 14), wing: ev('L02', 20), math: ev('L02', 21), plenty1: ev('L02', 25), pilots: ev('L02', 28), plenty2: ev('L02', 33), l2e: ev('L02', -1, true),
  l3: ev('L03', 0), ding: ev('L03', 7), left: ev('L03', 10), quiet: ev('L03', 13), right: ev('L03', 16), l3e: ev('L03', -1, true),
  l4: ev('L04', 0), capt4: ev('L04', 6), and4: ev('L04', 12), black: ev('L04', 16), l4e: ev('L04', -1, true),
  l5: ev('L05', 0), gliders: ev('L05', 5), bad: ev('L05', 8), tons: ev('L05', 15), l5e: ev('L05', -1, true),
  l6: ev('L06', 0), know: ev('L06', 5), land: ev('L06', 11), force: ev('L06', 16), l6e: ev('L06', -1, true),
  l7: ev('L07', 0), base: ev('L07', 7), racetrack: ev('L07', 11), today: ev('L07', 15), raceday: ev('L07', 18), l7e: ev('L07', -1, true),
  l8: ev('L08', 0), dad: ev('L08', 4), eating: ev('L08', 9), comes: ev('L08', 13), silently: ev('L08', 19), sideways: ev('L08', 20), l8e: ev('L08', -1, true),
  l9: ev('L09', 0), because9: ev('L09', 1), plane9: ev('L09', 8), drops: ev('L09', 11), brick: ev('L09', 14), l9e: ev('L09', -1, true),
  l10: ev('L10', 0), snaps: ev('L10', 3), drags: ev('L10', 6), sparks: ev('L10', 14), and10: ev('L10', 15), stops: ev('L10', 18), crowd: ev('L10', 23), l10e: ev('L10', -1, true),
  l11: ev('L11', 0), racers: ev('L11', 2), hose: ev('L11', 11), l11e: ev('L11', -1, true),
  l12: ev('L12', 0), he12: ev('L12', 6), pounds: ev('L12', 11), this12: ev('L12', 12), kilos: ev('L12', 16), they12: ev('L12', 17), half: ev('L12', 21), thought: ev('L12', 25), l12e: ev('L12', -1, true),
  l13: ev('L13', 0), and13: ev('L13', 2), years: ev('L13', 9), l13e: ev('L13', -1, true),
};
const SNAP = T.snaps + .05, STOP = T.stops + .2, MAIN_TD = SNAP - 1.1;
const ENG_L = T.quiet - .3, ENG_R = T.right + .05;           // the left (captain's side = +x) engine quits, then the right
const RAT_T = T.black + .4;

// ---------------- places ----------------
type Loc = 'gate' | 'strip' | 'sky' | 'cockpit' | 'xray';
const locOf = (p: V3): Loc => p.x < KX + 1500 ? 'sky' : p.x > SX - 1500 ? 'strip' : Math.abs(p.x - CX) < 50 ? 'cockpit' : Math.abs(p.x - XX) < 50 ? 'xray' : 'gate';
const GLIDE0 = T.l5 - .05, GLIDE1 = T.bad - .05;            // the sailplane cutaway (summer day)
const END_DAY = T.and13 - .05;                               // the jet flying again (day)
const dayK = (t: number) => (t >= GLIDE0 && t < GLIDE1) || t >= END_DAY ? 1 : 0;

// the landing path (strip local; the jet heads -z toward the crowd). y = main-gear height.
const NOSE_STOP = RW.stopZ - 28;                              // nose tip z at rest
const Z_STOP = NOSE_STOP + JET.nose + 1.2;                    // jet origin (main gear) z at rest
const V_TD = 72;                                              // touchdown speed (m/s, compressed)
const Z_TD = Z_STOP + V_TD * (STOP - MAIN_TD) / 2;
const APP0 = T.land - .1;                                     // the approach begins (L06 "land there")
const jetPath = (t: number) => {
  // ground roll: constant deceleration from V_TD to 0 between MAIN_TD and STOP
  if (t >= MAIN_TD) { const d = Math.min(t, STOP) - MAIN_TD, T0 = STOP - MAIN_TD, z = Z_TD - (V_TD * d - V_TD / T0 * d * d / 2); return {p: V(8, 0, z), v: V_TD * (1 - d / T0)}; }
  // the slip: from L08 "comes" (y 120) down to the touchdown; before that, a long straight glide from far out
  const tc = T.comes, zc = Z_TD + 85 * (MAIN_TD - tc);
  if (t >= tc) { const k = (t - tc) / (MAIN_TD - tc), z = lerp(zc, Z_TD, k), y = 120 * Math.pow(1 - k, 1.35); return {p: V(8 + 10 * Math.sin(k * 3) * (1 - k), y, z), v: 85}; }
  const k = clamp01((t - APP0) / (tc - APP0)); return {p: V(lerp(300, 8, k), lerp(420, 120, k), lerp(zc + 2200, zc, k)), v: 120}; };
const slipK = (t: number) => ss(T.comes - .5, T.comes + .8, t) * (1 - ss(MAIN_TD - 1.6, MAIN_TD - .4, t));
const nosePitch = (t: number) => t < SNAP ? -.035 * (1 - ss(MAIN_TD, SNAP, t)) : .1 * ss(SNAP, SNAP + .25, t);   // + = nose down

// ---------------- cast helpers ----------------
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; h: number; cur?: Expr; from?: Expr; at: number};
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
const armUp = (side0: -1 | 1, t: number): ArmFn => (side, S, g) => side === side0 ? [S, [S[0] + side * 30 * g.u, S[1] - .3 * g.HH], [S[0] + side * (36 + 4 * Math.sin(t * 9)) * g.u, S[1] - .8 * g.HH]] : armsDown(side, S, g);
const thumbsUp = (side0: -1 | 1): ArmFn => (side, S, g) => side === side0 ? [S, [S[0] + side * 34 * g.u, S[1] + .3 * g.HH], [S[0] + side * 30 * g.u, S[1] - .1 * g.HH]] : armsDown(side, S, g);
const flail = (t: number): ArmFn => (side, S, g) => [S, [S[0] + side * 34 * g.u, S[1] - .05 * g.HH], [S[0] + side * (50 + 10 * Math.sin(t * 13 + side)) * g.u, S[1] - (.35 + .1 * Math.sin(t * 11 + side)) * g.HH]];

// ---------------- world ----------------
type World = {scene: THREE.Scene; rig: Rig; sets: Sets; jet: Jet; glider: THREE.Group;
  cap: Actor; fo: Actor; mech: Actor; dad: Actor; r1: Actor; r2: Actor; crowd: Actor[]; capG: Actor;
  stick: THREE.Group; clip: THREE.Group; clip2: THREE.Group; dog: THREE.Group; ext: THREE.Group[]; bikes: THREE.Group[];
  norm: Sprites; add: Sprites; face: THREE.DirectionalLight; glow: THREE.PointLight; amber: THREE.PointLight};
const CAP_SEAT = V(CX + CP.seatX, .16, CP.seatZ + .1), FO_SEAT = V(CX - CP.seatX, .16, CP.seatZ + .1);
// gate: the mechanic under the left (+x) wing, outboard of the engine; the pilots under the nose
const MECH_P = V(11.2, 0, -2.6), CAP_GATE = V(2.2, 0, 15.5), FO_GATE = V(-.4, 0, 15.2);
// strip (local -> world): the dad near the start line, the crowd behind him, kids on bikes, the racers' pits
const sp = (x: number, z: number) => V(SX + x, 0, z);
const DAD_P = sp(1.5, -10), KIDS = [sp(6, -4.5), sp(9.5, -6), sp(-1.5, -5.2)];
const CROWD_P = [sp(-4, -13.5), sp(-8, -11), sp(-12, -14), sp(-2, -16.5), sp(-14.5, -9.5), sp(-9.5, -17)];
const R1_0 = sp(-20, -4), R2_0 = sp(-15, -7);
const buildWorld = (renderer: THREE.WebGLRenderer, env: THREE.DataTexture, atlas: THREE.Texture, lib: Lib): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env, {night: true}); scene.environmentIntensity = .32;
  const sets = buildSets(scene, lib);
  const jet = makeJet(); jet.body.position.z = -JET.mainZ; jet.g.rotation.order = 'YXZ'; scene.add(jet.g);
  const glider = makeGlider(); glider.position.copy(SKYP).add(V(0, 0, 400)); scene.add(glider);
  const norm = makeSprites(atlas, 4000, false, 5), add = makeSprites(atlas, 4000, true, 6); scene.add(norm.mesh, add.mesh);
  const mk = (p: V3, o: Outfit, c: Costume, seed: number, h: number): Actor => { const k = new Card(h, 1.2); k.light({emissive: .3}); k.mesh.position.copy(p); scene.add(k.mesh); return {k, o, c, seed, h, at: -9}; };
  const cap = mk(CAP_SEAT, CAPTAIN, CAPTAIN_C, 7, 1.86), fo = mk(FO_SEAT, COPILOT, COPILOT_C, 19, 1.8), mech = mk(MECH_P, MECHANIC, MECHANIC_C, 23, 1.74), dad = mk(DAD_P, DAD, DAD_C, 31, 1.78);
  const capG = mk(glider.position.clone(), CAPTAIN, CAPTAIN_C, 7, 1.86);
  const r1 = mk(R1_0, RACER, RACER_C, 41, 1.8), r2 = mk(R2_0, RACER2, RACER2_C, 43, 1.76);
  const crowd = [...CROWD_P.map((p, i) => mk(p, CROWD[i % 4].o, CROWD[i % 4].c, 50 + i, 1.65 + .15 * rnd(i, 1))), ...KIDS.map((p, i) => mk(p, CROWD[4 + (i % 2)].o, CROWD[4 + (i % 2)].c, 70 + i, 1.25))];
  for (const a of [cap, fo, mech, dad, capG, r1, r2, ...crowd]) { act(a, 0, 'neutral'); a.cur = undefined; a.from = undefined; }
  const stick = makeStick(2.5), clip = makeClipboard(), clip2 = makeClipboard(), dog = makeHotDog(); scene.add(stick, clip, clip2, dog);
  const ext = [makeExtinguisher(), makeExtinguisher()]; scene.add(...ext);
  const bikes = KIDS.map((p, i) => { const b = makeBike(['#2a8ad8', '#e8402a', '#3aa85a'][i]); b.position.copy(p).add(V(0, 0, .05)); b.rotation.y = .3 + i; scene.add(b); return b; });
  scene.add(rig.sun.target);
  const face = new THREE.DirectionalLight('#fff4e6', 1.1); face.name = 'faceLight'; scene.add(face, face.target);
  const glow = new THREE.PointLight('#9fc8ff', 0, 3, 1.5); glow.position.copy(COCKPIT).add(V(0, 1.1, CP.panelZ - .2)); scene.add(glow);
  const amber = new THREE.PointLight('#ffb21a', 0, 3, 1.5); amber.position.copy(COCKPIT).add(V(0, 1.45, CP.panelZ - .3)); scene.add(amber);
  const fixed = new Set<THREE.BufferGeometry>();
  scene.traverse(o => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; const n = g?.attributes?.normal; if (!g || !n || fixed.has(g)) return; fixed.add(g);
    for (let k = 0; k < n.count; k++) { const x = n.getX(k), y = n.getY(k), z = n.getZ(k); if (!Number.isFinite(x + y + z) || x * x + y * y + z * z < 1e-8) n.setXYZ(k, 0, 1, 0); }
    n.needsUpdate = true; });
  return {scene, rig, sets, jet, glider, cap, fo, mech, dad, r1, r2, crowd, capG, stick, clip, clip2, dog, ext, bikes, norm, add, face, glow, amber};
};

// ---------------- card geometry helpers ----------------
const toDesign = (m: THREE.Object3D, w: V3): P2 => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize();
  const wp = V(0, 0, 0); m.getWorldPosition(wp); const d = w.clone().sub(wp); return [300 + d.dot(R) / sc.x * 600, 975 - d.dot(U) / sc.y * 1000]; };
const viewDesign = (m: THREE.Object3D, w: V3, cam: V3): P2 => { const wp = m.getWorldPosition(V(0, 0, 0)), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  const d = w.clone().sub(cam), den = d.dot(F); let p = w; if (Math.abs(den) > 1e-6) { const s = wp.clone().sub(cam).dot(F) / den; if (s > 0) p = cam.clone().addScaledVector(d, s); } return toDesign(m, p); };
const cardPt = (m: THREE.Object3D, x: number, y: number, fwd = .02) => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize(), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  const wp = V(0, 0, 0); m.getWorldPosition(wp); return {p: wp.addScaledVector(R, (x - 300) / 600 * sc.x).addScaledVector(U, (975 - y) / 1000 * sc.y).addScaledVector(F, fwd), R, U, F}; };
const heroH = (h: number) => h * 2.27 / 1.9;
const headOf = (base: V3, h: number) => base.clone().add(V(0, .745 * heroH(h), 0));
const seatHead = (base: V3, h: number) => base.clone().add(V(0, .43 * heroH(h), 0));   // a seated card's head (measured)

// ---------------- light + sky ----------------
const PAL = {
  dusk: {hor: '#f6c49a', zen: '#2a5aa8', sun: '#ffb070', sunD: V(-.55, .16, .82), below: '#8a8a6a', fog: '#e8c0a0'},
  day: {hor: '#cfe4f6', zen: '#3a7ad0', sun: '#fff0d8', sunD: V(-.4, .62, .68), below: '#8a9a7a', fog: '#cfe0ee'},
  gate: {hor: '#f8d4a8', zen: '#4a7ac0', sun: '#ffc080', sunD: V(-.62, .26, .74), below: '#8a8a7a', fog: '#e8d0b8'},
};
const setLook = (w: World, t: number, camP: V3, look: V3) => {
  const loc = locOf(camP), S = w.sets, R = w.rig, day = dayK(t);
  S.gate.visible = loc === 'gate'; S.strip.visible = loc === 'strip'; S.xray.visible = loc === 'xray'; S.cockpitG.visible = loc === 'cockpit'; S.sky.visible = loc !== 'xray';
  const pal = loc === 'gate' ? PAL.gate : day ? PAL.day : PAL.dusk;
  const U = S.skyU; (U.hor.value as THREE.Color).set(pal.hor); (U.zen.value as THREE.Color).set(pal.zen); (U.sunCol.value as THREE.Color).set(pal.sun); (U.below.value as THREE.Color).set(pal.below); (U.sunDir.value as V3).copy(pal.sunD);
  U.time.value = t; U.sea.value = loc === 'sky' || loc === 'cockpit' ? 1 : 0; U.drift.value = t * (day ? .05 : .09); U.clouds.value = loc === 'sky' ? .6 : 1;
  S.sky.position.copy(camP);
  const tgt = look.clone(); if (tgt.distanceTo(camP) > 40) tgt.copy(camP).add(look.clone().sub(camP).normalize().multiplyScalar(25));
  const sunD = pal.sunD.clone().normalize(); sunD.y = Math.max(sunD.y, .35); sunD.normalize();
  R.sun.color.set(pal.sun); R.sun.intensity = loc === 'xray' ? 1.2 : loc === 'cockpit' ? 1.6 : 4.0;
  R.fill.color.set('#a8c0ff'); R.fill.intensity = .4;
  R.hemi.color.set(pal.hor); R.hemi.groundColor.set(loc === 'sky' ? '#e8dcd0' : '#c8b8a0'); R.hemi.intensity = loc === 'cockpit' ? .35 : 1.1;
  w.scene.environmentIntensity = loc === 'cockpit' ? .25 : .55;
  w.scene.fog = loc === 'strip' || loc === 'gate' ? new THREE.Fog(pal.fog, 200 + 4 * camP.y, 2600 + 12 * camP.y) : null;
  w.scene.background = new THREE.Color(loc === 'xray' ? '#0d2a52' : pal.hor);
  // shadow box: bigger round the jet
  const big = loc === 'strip' || loc === 'gate' || loc === 'sky'; Object.assign(R.sun.shadow.camera, big ? {left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200} : {left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 40}); R.sun.shadow.camera.updateProjectionMatrix();
  R.sun.target.position.copy(tgt); R.sun.position.copy(tgt).addScaledVector(sunD, big ? 90 : 20); R.sun.target.updateMatrixWorld();
  const fwd = look.clone().sub(camP).normalize();
  w.face.position.copy(camP).addScaledVector(fwd, -4).add(V(0, 2.5, 0)); w.face.target.position.copy(camP).addScaledVector(fwd, 6); w.face.target.updateMatrixWorld();
  // the cockpit: screens light the faces blue until they go black; the amber caution flashes from the ding
  const power = t < T.black ? 1 : 0, blink = Math.floor((t - T.ding) * 4) % 2 === 0, alertOn = t > T.ding - .05 && t < T.l5;
  S.cockpit.setPower(power); S.cockpit.setAlert(alertOn, blink || t > T.black);
  w.glow.intensity = loc === 'cockpit' ? 2.2 * power : 0; w.amber.intensity = loc === 'cockpit' && alertOn && (blink || t > T.black) ? 1.6 : 0;
  w.face.intensity = loc === 'cockpit' ? (t > T.black ? .55 : .9) : loc === 'xray' ? .5 : .95;
  w.face.color.set(loc === 'cockpit' && t > T.black ? '#ffcf9a' : '#fff4e6');
  // the start tree on the strip: amber stages, then green at the launch
  S.tree.lamps.forEach((l, i) => (l.material as THREE.MeshBasicMaterial).color.set(t > T.racetrack - .5 + i * .12 && t < T.l8 ? (i < 3 ? '#ffb21a' : i === 3 ? '#3aff4a' : '#302010') : '#302010'));
  S.flags.forEach((f, i) => { f.rotation.z = .25 * Math.sin(t * 3 + i * .7); });
  // the tank: fuel the pilots thought (high) drains to half on "half"
  S.tank.setFuel(lerp(.82, .4, ss(T.half - .3, T.half + .5, t)));
};

// ---------------- the jet per frame ----------------
const engOn = (side: 1 | -1, t: number) => t < (side === 1 ? ENG_L : ENG_R);
const fanSpeed = (side: 1 | -1, t: number) => { const t0 = side === 1 ? ENG_L : ENG_R; return t < t0 ? 40 : 40 * Math.exp(-(t - t0) * 1.4) + 3; };
const fanAngle = (side: 1 | -1, t: number) => { const t0 = side === 1 ? ENG_L : ENG_R; return t < t0 ? t * 40 : t0 * 40 + (40 / 1.4) * (1 - Math.exp(-(t - t0) * 1.4)) + 3 * (t - t0); };
const setJet = (w: World, t: number, loc: Loc) => {
  const J = w.jet, g = J.g; g.visible = loc === 'gate' || loc === 'strip' || (loc === 'sky' && !dayK(t)) || (loc === 'sky' && t >= END_DAY);
  J.fans.forEach((f, i) => { f.rotation.z = -fanAngle(i === 0 ? 1 : -1, t); });
  J.beacon.forEach(b => { b.visible = Math.floor(t * 1.2) % 2 === 0; });
  J.rat.visible = t > RAT_T && t < END_DAY; J.rat.rotation.x = -(1 - ss(RAT_T, RAT_T + .6, t)) * Math.PI / 2; J.ratProp.rotation.z = t * 25;
  J.noseGear.rotation.x = 0; g.rotation.set(0, 0, 0);
  if (loc === 'gate') { g.position.set(0, 0, 0); J.gear(true); return; }
  if (loc === 'sky') { g.position.copy(SKYP); J.gear(false);
    if (t >= END_DAY) { g.rotation.set(-.06, 0, -.25 * ss(END_DAY, END_DAY + 2, t)); }
    else g.rotation.set(t > ENG_R ? .03 : 0, 0, .02 * Math.sin(t * .6)); return; }
  // strip: the approach + slip + touchdown + the slide
  const P = jetPath(t), sk = slipK(t); g.position.copy(STRIP).add(P.p); J.gear(t > APP0 + 3);
  g.rotation.set(nosePitch(t) + (t < MAIN_TD ? -.04 : 0), Math.PI + .42 * sk, -.2 * sk);
  // the nose gear folds back on the snap (rotation about its top hinge)
  J.noseGear.rotation.x = -1.35 * ss(SNAP - .02, SNAP + .18, t); J.noseGear.visible = t < SNAP + .3;
};
/** world position of a point given in the jet's body frame */
const jetPt = (w: World, p: V3) => { w.jet.body.updateMatrixWorld(true); return w.jet.body.localToWorld(p.clone()); };

// ---------------- per frame: the cast ----------------
const setCast = (w: World, t: number, loc: Loc) => {
  const vis = (a: Actor, on: boolean) => { a.k.mesh.visible = on; };
  const inCock = loc === 'cockpit', atGate = loc === 'gate', onStrip = loc === 'strip';
  // the pilots: seated in the cockpit; at the gate (L02) under the nose; on the strip after (L13) by the nose
  vis(w.cap, inCock || atGate || (onStrip && t > T.l12)); vis(w.fo, inCock || atGate || (onStrip && t > T.l12));
  if (inCock) { w.cap.k.mesh.position.copy(CAP_SEAT); w.fo.k.mesh.position.copy(FO_SEAT); }
  else if (atGate) { w.cap.k.mesh.position.copy(CAP_GATE); w.fo.k.mesh.position.copy(FO_GATE); }
  else { w.cap.k.mesh.position.copy(sp(12.5, NOSE_STOP + 2)); w.fo.k.mesh.position.copy(sp(15, NOSE_STOP + 3)); }
  vis(w.capG, loc === 'sky' && t >= GLIDE0 && t < GLIDE1); w.capG.k.mesh.position.copy(w.glider.position).add(V(0, -.55, -.05));
  vis(w.mech, atGate); w.mech.k.mesh.position.copy(MECH_P);
  vis(w.dad, onStrip); vis(w.r1, onStrip); vis(w.r2, onStrip); w.crowd.forEach(c => vis(c, onStrip));
  // the racers run in on L11 to the nose, then spray
  const run = ss(T.l11 - .2, T.hose - .1, t), noseZ = NOSE_STOP;
  w.r1.k.mesh.position.copy(R1_0.clone().lerp(sp(3.6, noseZ + 1.2), run)); w.r2.k.mesh.position.copy(R2_0.clone().lerp(sp(5.2, noseZ - 2.6), run));
  // the crowd: they back away (a little) as the nose slides in, then edge closer
  w.crowd.forEach((c, i) => { const base = i < CROWD_P.length ? CROWD_P[i] : KIDS[i - CROWD_P.length]; c.k.mesh.position.copy(base).add(V(0, 0, -1.2 * ss(STOP - 1.5, STOP, t) * (1 - ss(T.l12, T.l13, t)))); });
  w.dad.k.mesh.position.copy(DAD_P).add(V(0, 0, -1.4 * ss(STOP - 1.4, STOP - .2, t)));
};
const drawCast = (w: World, t: number, cam: V3, loc: Loc) => {
  const talk = (a: number, b: number) => t > a && t < b ? .45 + .45 * Math.sin(t * 15) : 0;
  const sit = {mode: 'sit' as const};
  // the captain
  if (w.cap.k.mesh.visible) { const a = w.cap, m = a.k.mesh;
    if (loc === 'cockpit') { const ex: Expr = t < T.ding ? 'determined' : t < T.l4 ? 'worried' : t < T.black ? 'stern' : t < T.l6 ? 'determined' : t < T.know ? 'determined' : 'relief';
      const yk = V(CX + CP.seatX, .8, CP.seatZ + .6); act(a, t, ex, {...sit, armPose: handsTo(viewDesign(m, yk.clone().add(V(-.12, 0, 0)), cam), viewDesign(m, yk.clone().add(V(.12, 0, 0)), cam)), armFront: true, look: t > T.l4 && t < T.capt4 ? .4 : t > T.capt4 && t < T.l5 ? 0 : -.2}); }
    else if (loc === 'gate') act(a, t, t < T.plenty2 ? 'neutral' : 'smile_closed', {armPose: armsDown, look: .35});
    else act(a, t, t < T.l13 ? 'dazed' : 'relief', {armPose: armsDown, look: -.2}); }
  if (w.capG.k.mesh.visible) act(w.capG, t, 'delighted', {...sit, armPose: armUp(1, t), look: .1});
  // the co-pilot
  if (w.fo.k.mesh.visible) { const a = w.fo, m = a.k.mesh;
    if (loc === 'cockpit') { const pointing = t > T.l6 && t < T.l7;
      const ex: Expr = t < T.ding ? 'content' : t < T.l4 ? 'shock' : t < T.black ? 'worried' : t < T.l6 ? 'panic' : 'determined';
      const yk = V(CX - CP.seatX, .8, CP.seatZ + .6);
      act(a, t, ex, {...sit, armPose: pointing ? armUp(-1, t) : handsTo(viewDesign(m, yk.clone().add(V(-.12, 0, 0)), cam), viewDesign(m, yk.clone().add(V(.12, 0, 0)), cam)), armFront: true,
        look: t > T.l4 && t < T.capt4 ? -.45 : pointing ? .1 : .15, talk: talk(T.know - .05, T.l6e)}); }
    else if (loc === 'gate') { const cp = w.clip2.position; act(a, t, t < T.plenty2 ? 'suspicious' : 'smile_closed', {armPose: handsTo(viewDesign(m, cp.clone().add(V(.1, 0, 0)), cam), viewDesign(m, cp.clone().add(V(-.1, 0, 0)), cam)), armFront: true, look: .1}); }
    else act(a, t, t < T.l13 ? 'dazed' : 'relief', {armPose: armsDown, look: -.2}); }
  // the mechanic: the stick up into the wing; the math; the thumbs up; (L12) the smug look, then sheepish
  if (w.mech.k.mesh.visible) { const a = w.mech, m = a.k.mesh;
    if (t < T.math - .1 || (t > T.l12 - .1 && t < T.he12)) { const sb = w.stick.position, top = sb.clone().add(V(0, t > T.l12 - .1 ? .9 : 1.2, 0));
      act(a, t, t > T.l12 - .1 ? 'smug' : t < T.mech ? 'neutral' : 'determined', {armPose: handsTo(viewDesign(m, sb.clone().add(V(0, .55, 0)), cam), viewDesign(m, top, cam)), armFront: true, look: t > T.l12 - .1 ? .1 : -.25}); }
    else if (t < T.plenty1 - .05) { const cp = w.clip.position; act(a, t, 'suspicious', {armPose: handsTo(viewDesign(m, cp.clone().add(V(.1, 0, 0)), cam), viewDesign(m, cp.clone().add(V(-.1, 0, 0)), cam)), armFront: true, look: .15}); }
    else act(a, t, t > T.thought - .2 ? 'sheepish' : 'proud', {armPose: t > T.l12 ? armsDown : thumbsUp(1), look: 0}); }
  // the dad: eating the hot dog, then the jet
  if (w.dad.k.mesh.visible) { const a = w.dad, m = a.k.mesh, dp = w.dog.position;
    const ex: Expr = t < T.silently ? 'content' : t < STOP ? 'shock' : t < T.l11 ? 'dazed' : t < T.l13 ? 'nervous' : 'relief';
    act(a, t, ex, {armPose: t < STOP + .5 ? handsTo(viewDesign(m, dp.clone().add(V(.06, 0, 0)), cam), t < T.silently ? viewDesign(m, dp.clone().add(V(-.06, 0, 0)), cam) : null) : armsDown, armFront: true, look: t < T.comes ? .2 : -.1,
      talk: t > T.eating && t < T.comes ? .3 + .3 * Math.sin(t * 9) : 0}); }
  // the racers: running with extinguishers, then spraying
  for (const [a, e, i] of [[w.r1, w.ext[0], 0], [w.r2, w.ext[1], 1]] as [Actor, THREE.Group, number][]) if (a.k.mesh.visible) { const m = a.k.mesh, running = t > T.l11 - .2 && t < T.hose - .1;
    act(a, t, t < T.l11 ? 'shock' : running ? 'determined' : 'strain', {mode: running ? 'march' : 'stand', phase: t * 3 + i, armPose: handsTo(viewDesign(m, e.position.clone().add(V(0, .5, 0)), cam), viewDesign(m, e.position.clone().add(V(0, .3, .1)), cam)), armFront: true, look: i ? .3 : -.3}); }
  // the crowd + kids (react: point, then shock)
  w.crowd.forEach((c, i) => { if (!c.k.mesh.visible) return; const ex: Expr = t < T.comes ? (i % 2 ? 'content' : 'smile') : t < STOP ? (i % 3 ? 'shock' : 'panic') : t < T.l12 ? 'dazed' : 'delighted';
    act(c, t, ex, {armPose: t > T.comes && t < STOP && i % 2 ? armUp((i % 4 ? 1 : -1) as -1 | 1, t) : t > T.l13 ? armUp(1, t + i) : armsDown, look: (rnd(i, 3) - .5) * .5}); });
};

// ---------------- per frame: props + sprites ----------------
const setProps = (w: World, t: number, camera: THREE.PerspectiveCamera, loc: Loc) => {
  const cam = camera.position, norm: Spr[] = [], add: Spr[] = [];
  // the stick: up into the wing (L01 end-L02); held in the mechanic's hands in L12
  const mm = w.mech.k.mesh; w.stick.visible = loc === 'gate' && (t < T.math - .1 || (t > T.l12 - .1 && t < T.he12));
  if (w.stick.visible) { const push = t < T.l2 ? .25 : 1 - .25 * Math.max(0, Math.sin((t - T.poking) * 3)) * (t > T.poking && t < T.wing + .5 ? 1 : 0);
    w.stick.position.copy(cardPt(mm, 520, 975, .22).p).add(V(0, t > T.l12 - .1 ? .05 : .35 + push * .55, 0)); }
  w.clip.visible = loc === 'gate' && t > T.math - .1 && t < T.plenty1 - .05; if (w.clip.visible) { w.clip.position.copy(cardPt(mm, 300, 560, .16).p); w.clip.rotation.set(-.5, 0, 0); w.clip.lookAt(cam); w.clip.rotateX(-.4); }
  const fm = w.fo.k.mesh; w.clip2.visible = loc === 'gate' && w.fo.k.mesh.visible; if (w.clip2.visible) { w.clip2.position.copy(cardPt(fm, 300, 560, .16).p); w.clip2.lookAt(cam); w.clip2.rotateX(-.4); }
  // the hot dog in the dad's hands (bites taken: shorter); dropped on the stop
  const dm = w.dad.k.mesh; w.dog.visible = loc === 'strip' && t < T.l11;
  if (w.dog.visible) { if (t < STOP) { const lift = t > T.eating && t < T.comes ? ss(T.eating, T.eating + .3, t) * (1 - ss(T.comes - .3, T.comes, t)) : 0; w.dog.position.copy(cardPt(dm, 300, 560 - 150 * lift, .18).p); w.dog.rotation.set(0, 0, .1); }
    else { const k = clamp01((t - STOP) / .5); w.dog.position.copy(cardPt(dm, 300, 560, .18).p).add(V(0, -1.0 * k * k, .2 * k)); w.dog.position.y = Math.max(.05, w.dog.position.y); w.dog.rotation.set(k * 4, 0, k * 2); } }
  // extinguishers carried + sprayed
  w.ext.forEach((e, i) => { const a = i ? w.r2 : w.r1; e.visible = a.k.mesh.visible && t > T.l10; if (!e.visible) return; e.position.copy(cardPt(a.k.mesh, 300, 640, .2).p).add(V(0, -.35, 0)); e.lookAt(sp(8, NOSE_STOP + 6).setY(e.position.y)); });
  w.bikes.forEach(b => { b.visible = loc === 'strip'; });
  // ---- the jet's particles
  const J = w.jet;
  if (loc === 'sky' && w.jet.g.visible && t < END_DAY) {
    // contrails off both engines, at cruise (a white trail streaming back; it detaches once an engine quits)
    J.exhaust.forEach((e0, i) => { const side = i === 0 ? 1 : -1, tOff = side === 1 ? ENG_L : ENG_R; const e = jetPt(w, e0.clone().add(V(0, 0, -JET.mainZ)));
      for (let k = 0; k < 140; k++) { const d = k * 2.4 + ((t * 120) % 2.4), emit = t - d / 120; if (emit > tOff) continue; const p = e.clone().add(V((rnd(k, i) - .5) * .4 * (1 + d / 40), (rnd(k, i + 3) - .5) * .3 * (1 + d / 40), -d));
        norm.push({x: p.x, y: p.y, z: p.z, s: .9 + d / 18, r: k, c: [1, .97, .94], a: .42 * (1 - d / 340) * clamp01(d / 6), f: CELL.blob0 + (k % 2)}); }
      // heat shimmer + a faint glow in the nozzle while running
      if (engOn(side, t)) for (let k = 0; k < 10; k++) { const ph = (t * 3 + rnd(k, i)) % 1, p = e.clone().add(V((rnd(k, 5) - .5) * .8, (rnd(k, 6) - .5) * .8, -.5 - 6 * ph)); add.push({x: p.x, y: p.y, z: p.z, s: .5, r: 0, c: [1.4, .9, .5], a: .15 * (1 - ph), f: CELL.blob0}); } });
    // sparse wind streaks past the jet (speed)
    for (let k = 0; k < 40; k++) { const ph = ((t * 2.4 + rnd(k, 9)) % 1), p = SKYP.clone().add(V((rnd(k, 10) - .5) * 60, (rnd(k, 11) - .5) * 30, 60 - 160 * ph)); add.push({x: p.x, y: p.y, z: p.z, s: .25, r: 0, c: [1, 1, 1], a: .25 * Math.sin(Math.PI * ph), f: CELL.streak, st: 8}); }
  }
  if (loc === 'strip') {
    // the touchdown: tyre smoke puffs from the main gear
    if (t > MAIN_TD && t < MAIN_TD + 1.4) for (const s of [1, -1]) for (let k = 0; k < 16; k++) { const a0 = t - MAIN_TD, p = jetPt(w, V(s * JET.mainX, .4, JET.mainZ + 1)).add(V((rnd(k, 1) - .5) * 2, a0 * 2 * rnd(k, 2), 8 * a0 * rnd(k, 3)));
      norm.push({x: p.x, y: p.y, z: p.z, s: .8 + 2.5 * a0, r: k, c: [.9, .9, .92], a: .45 * (1 - a0 / 1.4), f: CELL.blob0 + (k % 2)}); }
    // the nose drags: a fountain of sparks streaming back from the contact point + grinding dust
    if (t > SNAP && t < STOP + .3) { const fade = 1 - ss(STOP - .4, STOP + .3, t), contact = jetPt(w, V(0, fuse(20.5).c - fuse(20.5).r + .05, 20.5)); contact.y = Math.max(.05, contact.y);
      for (let k = 0; k < 260; k++) { const ph = (t * 4 + rnd(k, 4)) % 1, sp0 = 6 + 10 * rnd(k, 5); const p = contact.clone().add(V((rnd(k, 6) - .5) * 3.5 * ph, 2.2 * ph * rnd(k, 7) * (1 + rnd(k, 8)) - 2 * ph * ph, sp0 * ph));
        if (p.y > 0) add.push({x: p.x, y: p.y, z: p.z, s: .05 + .05 * rnd(k, 9), r: 0, c: [3, 1.8, .6], a: fade * (1 - ph), f: CELL.dot}); }
      for (let k = 0; k < 30; k++) { const ph = (t * 1.5 + rnd(k, 11)) % 1, p = contact.clone().add(V((rnd(k, 12) - .5) * 4, .3 + 2 * ph, 10 * ph)); norm.push({x: p.x, y: p.y, z: p.z, s: 1 + 3 * ph, r: k, c: [.7, .68, .66], a: .4 * fade * (1 - ph), f: CELL.blob0 + (k % 2)}); } }
    // after the stop: smoke curling up off the nose; the racers' extinguisher clouds
    if (t > STOP) { const n = sp(8, NOSE_STOP + 4).setY(1.5), k0 = 1 - ss(T.hose + 1.2, T.l12, t);
      for (let k = 0; k < 30; k++) { const ph = (t * .4 + rnd(k, 13)) % 1, p = n.clone().add(V((rnd(k, 14) - .5) * 3 + ph * 2, 4 * ph, (rnd(k, 15) - .5) * 3)); norm.push({x: p.x, y: p.y, z: p.z, s: 1 + 3 * ph, r: k, c: [.45, .44, .44], a: .35 * k0 * (1 - ph), f: CELL.blob0 + (k % 2)}); } }
    if (t > T.hose - .1 && t < T.l12 + .2) w.ext.forEach((e, i) => { const nz = e.position.clone().add(V(0, .3, 0)), tgt = sp(8, NOSE_STOP + 5).setY(1.4 + .4 * i);
      for (let k = 0; k < 60; k++) { const ph = (t * 2.2 + rnd(k, 16 + i)) % 1, p = nz.clone().lerp(tgt, ph).add(V((rnd(k, 17) - .5) * ph * 1.5, (rnd(k, 18) - .5) * ph * 1.2, (rnd(k, 19) - .5) * ph * 1.5));
        norm.push({x: p.x, y: p.y, z: p.z, s: .15 + .9 * ph, r: k, c: [1, 1, 1], a: .55 * (1 - ph * .6), f: CELL.blob0 + (k % 2)}); } });
    // the drag racers launching (L07): burnout smoke + the two cars shooting off
    const launch = T.racetrack + .2; w.sets.racers.slice(0, 2).forEach((c, i) => { const k = Math.max(0, t - launch); c.position.z = -6 + 9 * k * k; c.visible = c.position.z < 900;
      if (t > T.racetrack - .6 && t < T.l8) for (let j = 0; j < 20; j++) { const ph = (t * 2 + rnd(j, 20 + i)) % 1, p = sp(c.position.x, Math.min(c.position.z, 30) - 1.5 - 5 * ph).add(V((rnd(j, 21) - .5) * 2, .3 + 1.6 * ph, 0)); norm.push({x: p.x, y: p.y, z: p.z, s: .6 + 2 * ph, r: j, c: [.92, .92, .94], a: .45 * (1 - ph), f: CELL.blob0 + (j % 2)}); } });
  }
  w.norm.set(norm, cam); w.add.set(add, cam);
};

// ---------------- camera ----------------
type Anchor = 'jet' | 'nose' | 'glider';
type Key = {t: number; p: number[]; l: number[]; fov: number; thru?: boolean; a?: Anchor; f?: number[]};
const K = (t: number, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, p, l, fov, ...o});
const anchorAt = (a: Anchor | undefined, t: number) => { if (!a) return V(0, 0, 0); if (a === 'glider') return SKYP.clone().add(V(0, 0, 400));
  const P = jetPath(t); const p = STRIP.clone().add(P.p); if (a === 'nose') p.add(V(0, 0, -JET.nose - 1.2)); return p; };
type Shot = {at: number; keys: [number, number[], number[], number, Partial<Key>?][]};
const a3 = (a: V3, x: number, y: number, z: number) => [a.x + x, a.y + y, a.z + z];
const CAPH = seatHead(CAP_SEAT, 1.86), FOH = seatHead(FO_SEAT, 1.8), MECHH = headOf(MECH_P, 1.74), DADH = headOf(DAD_P, 1.78);
const SK = SKYP, ENGL = V(KX + JET.eng, JET.engY, 5.6 - JET.mainZ), NOSE_REST = sp(8, NOSE_STOP);
const SHOTS: Shot[] = [
  // L01 frame 0: the captain's face filling the frame in the amber flash, the panel glow on him; we creep in
  {at: 0, keys: [[0, a3(CAPH, -.3, .08, .86), a3(CAPH, -.02, -.06, 0), 52, {f: CAPH.toArray()}], [1, a3(CAPH, -.24, .06, .74), a3(CAPH, -.02, -.06, 0), 48]]},
  // "Because of a stick": low under the wing, the mechanic, the stick rising into the wing above him
  {at: T.because - .05, keys: [[0, a3(MECHH, -.9, -.55, 1.9), a3(MECHH, .15, .5, 0), 48, {f: MECHH.toArray()}], [1, a3(MECHH, -.8, -.6, 1.65), a3(MECHH, .15, .6, 0), 46]]},
  // L02 "The fuel gauge was broken": the dead fuel screen (centre lower)
  {at: T.l2 - .05, keys: [[0, [CX + .12, 1.2, CP.panelZ - .42], [CX, .9, CP.panelZ], 46, {f: [CX, .9, CP.panelZ]}], [1, [CX + .1, 1.16, CP.panelZ - .34], [CX, .9, CP.panelZ], 44]]},
  // "a mechanic checked the tank by poking a stick up into the wing": wide under the wing, the engine beside him
  {at: T.mech - .05, keys: [[0, [MECH_P.x + 4.6, 1.0, MECH_P.z + 7.4], a3(MECH_P, -.3, 2.2, 0), 46, {f: MECHH.toArray()}], [1, [MECH_P.x + 3.9, .95, MECH_P.z + 6.4], a3(MECH_P, -.3, 2.4, 0), 44]]},
  // "He did the math. Plenty of fuel.": the mechanic close, the clipboard, then the thumbs up
  {at: T.math - .05, keys: [[0, a3(MECHH, -.15, -.15, 1.9), a3(MECHH, 0, -.3, 0), 40, {f: MECHH.toArray()}], [1, a3(MECHH, -.12, -.12, 1.6), a3(MECHH, 0, -.28, 0), 38]]},
  // "The pilots did it again. Plenty of fuel.": the two pilots under the nose
  {at: T.pilots - .05, keys: [[0, [.9, 1.55, 8.6], [.9, 1.35, 15.4], 44, {f: [.9, 1.6, 15.4]}], [1, [.9, 1.55, 9.6], [.9, 1.4, 15.4], 42]]},
  // L03 "Forty-one thousand feet later": the jet over the cloud sea at dusk, tracking alongside from the -x side, a bit ahead
  {at: T.l3 - .05, keys: [[0, a3(SK, -46, 6, 30), a3(SK, 0, 3, 2), 34], [1, a3(SK, -40, 4, 18), a3(SK, 0, 3, 0), 34]]},
  // "the cockpit goes ding": the two pilots from the panel, the amber flash
  {at: T.ding - .1, keys: [[0, [CX - 1.3, 1.38, CP.panelZ - .2], [CX + .25, 1.0, CP.seatZ], 60, {f: [CX - .2, 1.1, CP.seatZ]}], [1, [CX - 1.25, 1.36, CP.panelZ - .28], [CX + .25, 1.0, CP.seatZ], 58]]},
  // "Then the left engine goes quiet": the +x engine close, its fan spinning down, the contrail cutting off
  {at: T.left - .1, keys: [[0, [ENGL.x + 2.6, ENGL.y + .9, ENGL.z + 15], [ENGL.x, ENGL.y, ENGL.z - 1], 34, {f: ENGL.toArray()}], [1, [ENGL.x + 2.2, ENGL.y + .7, ENGL.z + 12.5], [ENGL.x, ENGL.y, ENGL.z - 1], 32]]},
  // "Then the right": head-on, both intakes, the second fan winds down
  {at: T.right - .25, keys: [[0, [KX - JET.eng - 2.6, JET.engY + .9, ENGL.z + 15], [KX - JET.eng, JET.engY, ENGL.z - 1], 34, {f: [KX - JET.eng, JET.engY, ENGL.z]}], [1, [KX - JET.eng - 2.2, JET.engY + .7, ENGL.z + 12.5], [KX - JET.eng, JET.engY, ENGL.z - 1], 32]]},
  // L04 "The co-pilot looks at the captain"
  {at: T.l4 - .05, keys: [[0, a3(FOH, .3, .08, .86), a3(FOH, .02, -.06, 0), 52, {f: FOH.toArray()}], [1, a3(FOH, .24, .06, .74), a3(FOH, .02, -.06, 0), 48]]},
  // "The captain looks at the screens"
  {at: T.capt4 - .05, keys: [[0, a3(CAPH, -.3, .08, .86), a3(CAPH, -.02, -.06, 0), 52, {f: CAPH.toArray()}], [1, a3(CAPH, -.24, .06, .74), a3(CAPH, -.02, -.06, 0), 48]]},
  // "And the screens go black": over their shoulders onto the panel (all six screens), they snap off
  {at: T.and4 - .05, keys: [[0, [CX, 1.75, CP.seatZ - .75], [CX, 1.0, CP.panelZ], 56, {f: [CX, 1.0, CP.panelZ]}], [1, [CX, 1.7, CP.seatZ - .6], [CX, 1.0, CP.panelZ], 54]]},
  // ... and their two faces in the dark (the silent beat)
  {at: T.black + .45, keys: [[0, [CX - 1.3, 1.34, CP.panelZ - .22], [CX + .25, 1.0, CP.seatZ], 58, {f: [CX - .2, 1.1, CP.seatZ]}], [1, [CX - 1.26, 1.32, CP.panelZ - .3], [CX + .25, 1.0, CP.seatZ], 56]]},
  // L05 "Good news: the captain flies gliders on weekends": the sailplane in a summer sky, him waving
  {at: GLIDE0, keys: [[0, [SK.x - 4.5, 1.2, SK.z + 404.5], [SK.x, .2, SK.z + 399.5], 44, {f: [SK.x, .3, SK.z + 400]}], [1, [SK.x - 3.8, 1.0, SK.z + 403.8], [SK.x, .2, SK.z + 399.5], 42]]},
  // "Bad news: this glider weighs a hundred tons": the jet gliding silent, from below + ahead, the RAT spinning
  {at: GLIDE1, keys: [[0, a3(SK, 28, -12, 48), a3(SK, 0, 2, 0), 42], [1, a3(SK, 24, -9, 40), a3(SK, 0, 2, 0), 42]]},
  // L06 "Then the co-pilot says, 'I know a runway...'": him close, pointing out the window
  {at: T.l6 - .05, keys: [[0, a3(FOH, .32, .1, .88), a3(FOH, -.02, .08, 0), 56, {f: FOH.toArray()}], [1, a3(FOH, .26, .08, .76), a3(FOH, -.02, .08, 0), 52]]},
  // "I used to land there in the air force": high over the prairie, the jet gliding down toward a distant runway
  {at: T.land - .05, keys: [[0, [-28, 40, 105], [0, -260, -1200], 44, {a: 'jet'}], [1, [-24, 34, 92], [0, -300, -1200], 44, {a: 'jet'}]]},
  // L07 "the base closed years ago": the old base from above: hangars, the dead tower, the runway
  {at: T.l7 - .05, keys: [[0, [SX + 220, 120, -160], [SX + 60, 0, 120], 44], [1, [SX + 180, 90, -130], [SX + 40, 0, 110], 44]]},
  // "It's a racetrack now": low beside the drag lanes, the cars launching
  {at: T.racetrack - .05, keys: [[0, [SX - 10.5, .6, -16], [SX - 18, 1, 4], 44, {f: [SX - 18, 1, -6]}], [1, [SX - 10, .6, -14], [SX - 18, 1, 20], 44]]},
  // "And today is race day": the crowd, campers, flags, kids on bikes
  {at: T.today - .05, keys: [[0, [SX + 10, 3.2, 8], [SX - 8, 1.2, -14], 50, {f: [SX - 4, 1.4, -12]}], [1, [SX + 9, 3, 6], [SX - 8, 1.2, -14], 48]]},
  // L08 "So picture you're a dad at the drag strip, eating a hot dog": the dad close
  {at: T.l8 - .05, keys: [[0, a3(DADH, .25, -.1, -1.7), a3(DADH, 0, -.25, 0), 40, {f: DADH.toArray()}], [1, a3(DADH, .2, -.1, -1.45), a3(DADH, 0, -.25, 0), 38]]},
  // "and a jet comes at you. Silently.": low in front of him, looking up the runway past him: the jet growing behind
  {at: T.comes - .05, keys: [[0, a3(DADH, .5, -.85, -3.3), a3(DADH, 1.4, 2.4, 60), 50, {f: DADH.toArray()}], [1, a3(DADH, .45, -.9, -3.0), a3(DADH, 1.6, 3.4, 60), 48]]},
  // "Sideways.": the jet head-on in the slip, filling the frame
  {at: T.sideways - .05, keys: [[0, [-8, 6, -95], [0, 2, 0], 40, {a: 'jet'}], [1, [-8, 5, -80], [0, 2, 0], 40, {a: 'jet'}]]},
  // L09 "because they're way too high, and a plane flying sideways drops like a brick": the side view, dropping
  {at: T.l9 - .05, keys: [[0, [-120, 8, -30], [0, 0, 0], 34, {a: 'jet'}], [1, [-110, 6, -36], [0, -6, 0], 34, {a: 'jet'}]]},
  // L10 "The nose wheel snaps": low on the runway at the nose gear as it touches + folds
  {at: T.l10 - .05, keys: [[0, [-9, .9, -16], [0, 1.5, -4], 46, {a: 'nose', f: [0, 1.2, 0]}], [1, [-8.5, .7, -14], [0, 1.0, -2], 46, {a: 'nose'}]]},
  // "the nose drags down the runway in a shower of sparks": tracking with the nose, low, sparks streaming at us
  {at: T.drags - .05, keys: [[0, [-7, 1.1, 10], [0, .6, -2], 48, {a: 'nose', f: [0, .6, 0]}], [1, [-7.5, 1.3, 8], [0, .8, -3], 48, {a: 'nose'}]]},
  // "and the jet stops just short of the crowd": from among the kids + the dad, the nose sliding to a stop at us
  {at: T.and10 - .05, keys: [[0, [SX + 4.2, 1.2, -14.5], [SX + 8, 2.4, NOSE_STOP + 2], 50, {f: [SX + 7, 2, NOSE_STOP]}], [1, [SX + 4.2, 1.15, -14], [SX + 8, 2.2, NOSE_STOP + 2], 48]]},
  // L11 "Then the racers run over with their own fire extinguishers": the racers running in past the nose
  {at: T.l11 - .05, keys: [[0, [SX + 1, 1.5, NOSE_STOP - 9], [SX + 5, 1.4, NOSE_STOP + 1], 50, {f: [SX + 3, 1.4, NOSE_STOP - 1]}], [1, [SX + 1.5, 1.5, NOSE_STOP - 8], [SX + 5, 1.4, NOSE_STOP + 1], 48]]},
  // "and hose down the nose": the spray clouds over the scraped nose
  {at: T.hose - .1, keys: [[0, [SX - 2.5, 2.2, NOSE_STOP - 6], [SX + 6, 1.8, NOSE_STOP + 3], 50, {f: [SX + 4.5, 1.6, NOSE_STOP]}], [1, [SX - 2, 2.1, NOSE_STOP - 5.4], [SX + 6, 1.8, NOSE_STOP + 3], 48]]},
  // L12 "And that mechanic with the stick?": back at the gate, him close with the stick, smug
  {at: T.l12 - .05, keys: [[0, a3(MECHH, -.35, -.05, 2.9), a3(MECHH, .15, -.2, 0), 44, {f: MECHH.toArray()}], [1, a3(MECHH, -.3, -.05, 2.5), a3(MECHH, .15, -.2, 0), 42]]},
  // "He did the math in pounds. This jet ran on kilograms. They took off with half the fuel they thought.": the cut-away tank
  {at: T.he12 - .05, keys: [[0, [XX + .3, 1.9, 7.6], [XX, .3, 0], 54, {f: [XX, .45, 0]}], [1, [XX + .25, 1.8, 7.0], [XX, .3, 0], 54]]},
  // "...they thought.": the mechanic, sheepish
  {at: T.thought - .15, keys: [[0, a3(MECHH, -.2, -.1, 1.7), a3(MECHH, 0, -.12, 0), 38, {f: MECHH.toArray()}], [1, a3(MECHH, -.18, -.1, 1.5), a3(MECHH, 0, -.12, 0), 36]]},
  // L13 "Nobody died.": the pilots by the nose with the crowd around, cheering
  {at: T.l13 - .05, keys: [[0, [SX + 6.5, 1.7, NOSE_STOP - 9.5], [SX + 12, 1.5, NOSE_STOP + 3], 50, {f: [SX + 13, 1.6, NOSE_STOP + 2.5]}], [1, [SX + 6.8, 1.75, NOSE_STOP - 8.6], [SX + 12, 1.5, NOSE_STOP + 3], 48]]},
  // "And that jet flew for another twenty-five years.": the jet flying again in a bright sky, banking away
  {at: END_DAY, keys: [[0, a3(SK, -42, 10, 62), a3(SK, 0, 3, 2), 38], [1, a3(SK, -58, 2, 18), a3(SK, 0, 4, 0), 40]]},
];
const KEYS: Key[] = SHOTS.flatMap((sh, i) => { const nx = i + 1 < SHOTS.length ? SHOTS[i + 1].at - .002 : END + 1;
  return sh.keys.map(([t, p, l, fov, o], j) => K(j === 0 ? sh.at : t === 1 ? nx : t, p, l, fov, {...o})); });
const KICKS: [number, number, number][] = [[T.black, .3, .01], [MAIN_TD, .3, .015], [SNAP, .8, .035], [STOP, .5, .02], [T.ding, .15, .005]];
const shakeAt = (t: number) => KICKS.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0) + (t > SNAP && t < STOP ? .006 : 0);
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
const NUMW: Record<string, number> = {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, forty: 40};
const bare = (s: string) => s.toLowerCase().replace(/[^a-z-]/g, '');
const isNum = (s: string) => { const b = bare(s); return b.length > 0 && b.split('-').every(p => p in NUMW); };
type Tok = {text: string; start: number; end: number; line: string};
const TOKS0: Tok[] = W.map(w => ({text: isNum(w.word) ? String(bare(w.word).split('-').reduce((m, p) => m + NUMW[p], 0)) : w.word.replace(/^"|[.,!?:"]+$/g, '').replace(/"/g, '').toUpperCase(), start: w.start, end: w.end, line: w.line}));
// "41 THOUSAND" -> "41,000"
const TOKS: Tok[] = TOKS0.reduce((m: Tok[], tk) => { const pv = m[m.length - 1]; if (pv && tk.text === 'THOUSAND' && /^\d+$/.test(pv.text)) { pv.text = pv.text + ',000'; pv.end = tk.end; } else m.push({...tk}); return m; }, []);
const GROUPS: Tok[][] = (() => { const gs: Tok[][] = []; let g: Tok[] = []; const flush = () => { if (g.length) gs.push(g); g = []; };
  TOKS.forEach((tk, i) => { if (i && TOKS[i - 1].line !== tk.line) flush(); g.push(tk); if (g.length === 2) flush(); }); flush(); return gs; })();
const captionAt = (t: number) => { const g = GROUPS.find((gr, i) => t >= gr[0].start - .05 && t < Math.min(gr[gr.length - 1].end + .2, GROUPS[i + 1]?.[0].start ?? 1e9)); return g ? g.map(x => x.text).join(' ') : ''; };

// ---------------- the anime overlay ----------------
const IMPACTS: Impact[] = [{t: T.black, p: V(CX, 1.0, CP.panelZ), big: .8}, {t: SNAP, p: V(0, 0, 0), big: 1}, {t: STOP, p: NOSE_REST.clone().setY(1.5), big: .5}];
type Label = {a: number; b: number; text: string; x: number; y: number; size: number; col: string; rot: number};
const LABELS: Label[] = [
  {a: T.l3 - .05, b: T.ding - .1, text: '41,000 FT', x: .5, y: .17, size: 140, col: '#ffffff', rot: -.04},
  {a: T.l2 - .05, b: T.mech - .05, text: 'BROKEN', x: .5, y: .2, size: 150, col: '#ff5a3a', rot: .06},
  {a: T.tons - .1, b: T.l6 - .05, text: '100 TONS', x: .5, y: .2, size: 160, col: '#ffd23a', rot: -.06},
  {a: T.raceday - .05, b: T.l8 - .05, text: 'RACE DAY', x: .5, y: .17, size: 160, col: '#ffd23a', rot: -.05},
  {a: T.pounds - .05, b: T.this12 - .05, text: 'POUNDS', x: .5, y: .18, size: 150, col: '#ffffff', rot: -.04},
  {a: T.kilos - .05, b: T.they12 - .05, text: 'KILOGRAMS', x: .5, y: .18, size: 140, col: '#ffd23a', rot: .04},
  {a: T.half - .05, b: T.thought - .15, text: 'HALF', x: .5, y: .18, size: 170, col: '#ff5a3a', rot: -.05},
  {a: T.years - .3, b: END + 1, text: '25 MORE YEARS', x: .5, y: .2, size: 120, col: '#ffffff', rot: -.03},
];
type SfxW = {t: number; d: number; text: string; x: number; y: number; size: number; rot: number; col: string};
const SFXW: SfxW[] = [
  {t: T.ding, d: .9, text: 'DING!', x: .68, y: .22, size: 150, rot: .12, col: '#ffb21a'},
  {t: T.quiet - .1, d: 1.0, text: 'whrrr...', x: .32, y: .24, size: 110, rot: -.1, col: '#ffffff'},
  {t: SNAP + .47, d: 1.0, text: 'KRRNCH!!', x: .5, y: .15, size: 150, rot: -.1, col: '#ffffff'},
  {t: T.sparks - .3, d: 1.2, text: 'SKREEEE', x: .5, y: .2, size: 130, rot: .08, col: '#ffd23a'},
  {t: T.hose - .05, d: 1.0, text: 'FSSSHH!', x: .5, y: .2, size: 140, rot: -.08, col: '#cfeaff'},
];
const ROLLS: [number, number, number][] = [[T.sideways - .05, T.l9 - .05, .1], [T.drags - .05, T.and10 - .05, -.08], [T.black + .45, GLIDE0, .05]];
const rollAt = (t: number) => { for (const [a, b, r] of ROLLS) if (t >= a && t < b) return r; return 0; };
const drawLabel = (g: CanvasRenderingContext2D, Wd: number, Hd: number, text: string, x: number, y: number, size: number, col: string, rot: number, pop: number) => {
  const sc = Wd / 1080; g.save(); g.translate(x * Wd, y * Hd); g.rotate(rot); g.scale(pop, pop);
  g.font = `${size * sc}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 26 * sc; g.strokeStyle = '#111'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
const arrow = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w: number, col: string) => { const a = Math.atan2(y1 - y0, x1 - x0);
  g.save(); g.strokeStyle = '#111'; g.lineWidth = w + 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.fillStyle = col; g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); g.moveTo(x1 + Math.cos(a) * w * 1.6, y1 + Math.sin(a) * w * 1.6); g.lineTo(x1 + Math.cos(a + 2.4) * w * 2.2, y1 + Math.sin(a + 2.4) * w * 2.2); g.lineTo(x1 + Math.cos(a - 2.4) * w * 2.2, y1 + Math.sin(a - 2.4) * w * 2.2); g.closePath(); g.fill(); g.stroke(); g.restore(); };
/** the fuel gauge inset (frame 0): a round dial, the needle falling to E, the low-fuel light blinking */
const drawGauge = (g: CanvasRenderingContext2D, Wd: number, Hd: number, t: number, a: number) => { const sc = Wd / 1080, x = Wd * .24, y = Hd * .2, r = 150 * sc;
  g.save(); g.globalAlpha = a; g.fillStyle = '#16181c'; g.strokeStyle = '#111'; g.lineWidth = 16 * sc; g.beginPath(); g.arc(x, y, r + 14 * sc, 0, 6.3); g.fill(); g.stroke();
  g.strokeStyle = '#e8e8e2'; g.lineWidth = 5 * sc; g.beginPath(); g.arc(x, y, r * .82, Math.PI * .8, Math.PI * 2.2); g.stroke();
  g.fillStyle = '#e8e8e2'; g.font = `${54 * sc}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('E', x + Math.cos(Math.PI * .8) * r * .56, y + Math.sin(Math.PI * .8) * r * .56); g.fillText('F', x + Math.cos(Math.PI * 2.2) * r * .56, y + Math.sin(Math.PI * 2.2) * r * .56);
  g.fillStyle = '#ff3a2a'; g.beginPath(); g.arc(x, y, r * .82, Math.PI * .8, Math.PI * .98); g.lineTo(x, y); g.fill();
  const ang = Math.PI * (.8 + .22 * (1 - ss(0, 1.2, t)) + .015 * Math.sin(t * 30)); g.strokeStyle = '#ffb21a'; g.lineWidth = 10 * sc; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * r * .78, y + Math.sin(ang) * r * .78); g.stroke();
  g.fillStyle = '#d8d8d2'; g.beginPath(); g.arc(x, y, 14 * sc, 0, 6.3); g.fill();
  if (Math.floor(t * 4) % 2 === 0) { g.fillStyle = '#ffb21a'; g.font = `${40 * sc}px ${FONT}`; g.fillText('FUEL', x, y + r * .48); }
  g.fillStyle = '#ffffff'; g.font = `${34 * sc}px ${FONT}`; g.fillText('FUEL', x, y - r * .4); g.restore(); };
/** a cartoon brick dropping (L09 "drops like a brick") */
const drawBrick = (g: CanvasRenderingContext2D, Wd: number, Hd: number, k: number) => { const sc = Wd / 1080, x = Wd * .78, y = Hd * (.12 + .5 * k * k), w = 190 * sc, h = 90 * sc;
  g.save(); g.translate(x, y); g.rotate(.3 * k); g.fillStyle = '#c0502a'; g.strokeStyle = '#111'; g.lineWidth = 10 * sc; g.fillRect(-w / 2, -h / 2, w, h); g.strokeRect(-w / 2, -h / 2, w, h);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4 * sc; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.moveTo(0, -h / 2); g.lineTo(0, 0); g.moveTo(-w / 4, 0); g.lineTo(-w / 4, h / 2); g.moveTo(w / 4, 0); g.lineTo(w / 4, h / 2); g.stroke();
  g.strokeStyle = '#ffffff'; g.lineWidth = 6 * sc; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 50 * sc, -h / 2 - 30 * sc); g.lineTo(i * 50 * sc, -h / 2 - 120 * sc); g.stroke(); } g.restore(); };
const drawOverlay = (g: CanvasRenderingContext2D, Wd: number, Hd: number, t: number, camera: THREE.PerspectiveCamera, w: World) => {
  g.clearRect(0, 0, Wd, Hd);
  const scr = (p: V3) => { const q = p.clone().project(camera); return [(q.x * .5 + .5) * Wd, (-q.y * .5 + .5) * Hd, q.z] as const; };
  const sc = Wd / 1080;
  // frame 0: focus lines on the captain + the fuel gauge falling to E
  if (t < T.because - .05) { drawFocusLines(g, Wd, Hd, Wd * .5, Hd * .42, .5, t); drawGauge(g, Wd, Hd, t, 1); }
  // "Because of a stick": a ring + arrow on the stick
  if (t > T.stick1 - .1 && t < T.l2 - .05) { const top = scr(w.stick.position.clone().add(V(0, 1.6, 0))); arrow(g, top[0] + 230 * sc, top[1] + 120 * sc, top[0] + 50 * sc, top[1] + 20 * sc, 18 * sc, '#ffd23a'); }
  // "Plenty of fuel": sparkle focus lines on the thumbs up
  if (t > T.plenty1 - .05 && t < T.pilots - .05) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .4, .35, t);
  if (t > T.ding - .1 && t < T.left - .1) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .4, .45, t);
  // the screens go black: focus lines in the dark
  if (t > T.black + .45 && t < GLIDE0) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .42, .6, t);
  // "Sideways": speed lines + arrows showing the air hitting its side (L09)
  if (t > T.sideways - .05 && t < T.l9 - .05) { const [x, y] = scr(w.jet.g.position.clone().add(V(0, 4, 0))); drawSpeedLines(g, Wd, Hd, x, y, .55, t, '#ffffff', .3); }
  if (t > T.because9 - .05 && t < T.l10 - .05) { const k = ss(T.because9 - .05, T.because9 + .3, t); g.save(); g.globalAlpha = k;
    for (let i = 0; i < 4; i++) { const y = Hd * (.36 + i * .07), x0 = Wd * .05, ph = ((t * 1.6 + i * .25) % 1); arrow(g, x0 + ph * 60 * sc, y, x0 + 220 * sc + ph * 60 * sc, y, 14 * sc, '#7fe0ff'); }
    g.restore(); if (t > T.drops - .1) drawBrick(g, Wd, Hd, clamp01((t - T.drops + .1) / 1.4)); }
  // the slide: speed lines toward the nose
  if (t > T.drags - .05 && t < T.and10 - .05) { const [x, y] = scr(w.jet.g.position.clone()); drawSpeedLines(g, Wd, Hd, x, y, .4, t * .5, '#ffffff', .25); }
  if (t > STOP + .3 && t < T.l11 - .05) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .38, .6, t);
  // L12: the tank: a dashed line where they thought the fuel was; arrows on the stick
  if (t > T.he12 - .05 && t < T.thought - .15) { const yT = TANK.h * .82 * .98 + .01, a = scr(V(XX - TANK.w / 2, yT, TANK.d / 2)), b = scr(V(XX + TANK.w / 2, yT, TANK.d / 2)), kk = ss(T.half - .2, T.half + .3, t);
    g.save(); g.setLineDash([24 * sc, 16 * sc]); g.strokeStyle = `rgba(255,255,255,${.3 + .7 * kk})`; g.lineWidth = 8 * sc; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.restore();
    if (kk > .5) { g.save(); g.font = `${54 * sc}px ${FONT}`; g.fillStyle = '#ffffff'; g.strokeStyle = '#111'; g.lineWidth = 10 * sc; g.textAlign = 'left'; g.strokeText('THOUGHT', b[0] - 300 * sc, b[1] - 40 * sc); g.fillText('THOUGHT', b[0] - 300 * sc, b[1] - 40 * sc); g.restore(); }
    if (t > T.kilos - .05 && t < T.they12 - .05) { const p = scr(V(XX - .3, .2, TANK.d / 2)); g.save(); g.strokeStyle = '#ff3a2a'; g.lineWidth = 14 * sc; g.beginPath(); g.moveTo(Wd * .3, Hd * .13); g.lineTo(Wd * .7, Hd * .23); g.stroke(); g.restore(); void p; } }
  for (const S of SFXW) { const k = (t - S.t) / S.d; if (k < 0 || k > 1) continue; drawSfx(g, Wd, S.text, S.x * Wd, S.y * Hd, S.size, S.rot, k, FONT, S.col, Math.floor(S.t * 7 + 3)); }
  const ip = impactPhase(t, IMPACTS); if (ip) { const p = ip.im.t === SNAP ? jetPt(w, V(0, 1, 18)) : ip.im.p; const [x, y] = scr(p); drawImpact(g, Wd, Hd, x, y, ip.f, ip.im.big, Math.floor(ip.im.t * 10)); }
  for (const L of LABELS) if (t >= L.a && t < L.b) { const k = (t - L.a) * 30, pop = k < 4 ? 1.8 - .8 * (k / 4) : 1 + .02 * Math.sin(t * 9); drawLabel(g, Wd, Hd, L.text, L.x, L.y, L.size, L.col, L.rot, pop); }
};

const LIB_IDS = ['kenney-car-kit/cone', 'kenney-car-kit/race', 'kenney-car-kit/race-future', 'kenney-car-kit/sedan-sports', 'kenney-car-kit/van', 'kenney-car-kit/truck', 'cars/sportscar', 'cars/sportscar2', 'cars/normalcar1', 'cars/normalcar2', 'cars/suv', 'cars/taxi'];
export type DebugCam = {t: number; p?: number[]; l?: number[]; fov?: number; nolens?: boolean; probe?: boolean; off?: string[]};
export const JetShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
  const canvas = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null), frame0 = useCurrentFrame(), frame = cam ? Math.round(cam.t * FPS) : frame0, {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture; atlas: THREE.Texture; lib: Lib} | null>(null), [handle] = useState(() => delayRender('assets', {timeoutInMilliseconds: 240000}));
  useLayoutEffect(() => { const gl = new GLTFLoader();
    Promise.all([new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')), loadAtlas(p => staticFile(`lib/${p}`)), Promise.all(LIB_IDS.map(id => gl.loadAsync(staticFile(`lib/${id}.glb`)).then(g => [id, g.scene] as const).catch(() => [id, new THREE.Group()] as const))), document.fonts.load(`120px ${FONT}`).catch(() => null)])
      .then(([env, atlas, libs]) => { setSt({env, atlas, lib: Object.fromEntries(libs)}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; w?: World; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur; ao?: {enabled: boolean}}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current, t = frame / FPS;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false);
      R.w = buildWorld(R.renderer, st.env, st.atlas, st.lib); R.camera = new THREE.PerspectiveCamera(40, width / height, .005, 6000); R.camera.layers.enable(NOINK);
      const {composer, lens, ao} = makePost(R.renderer, R.w.scene, R.camera, width, height); R.composer = composer; R.lens = lens; R.ao = ao; }
    if (R.ao) R.ao.enabled = !cam?.off?.includes('ao');
    const w = R.w!, camera = R.camera!;
    const c = cam?.p ? {p: V(cam.p[0], cam.p[1], cam.p[2]), l: V(cam.l![0], cam.l![1], cam.l![2]), fov: cam.fov ?? 40, f: null as V3 | null} : camAt(t), shake = cam?.p ? 0 : shakeAt(t);
    const dist = c.p.distanceTo(c.l); c.l.add(V(Math.sin(t * 71) * shake * dist, Math.sin(t * 53 + 1) * shake * dist, 0));
    camera.fov = c.fov; camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.l); const roll = cam?.p ? 0 : rollAt(t); if (roll) camera.rotateZ(roll);
    camera.near = dist < 1 ? .004 : .03; camera.far = locOf(c.p) === 'strip' || locOf(c.p) === 'sky' ? 6000 : 800; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const loc = locOf(c.p);
    setLook(w, t, c.p, c.l); setJet(w, t, loc);
    setCast(w, t, loc); w.scene.updateMatrixWorld(true); faceCards(w.scene, camera); w.scene.updateMatrixWorld(true);
    w.scene.traverse(o => { if (o.userData.shadow) (o.userData.shadow as THREE.Object3D).visible = o.visible && o !== w.capG.k.mesh && !(loc === 'cockpit' && (o === w.cap.k.mesh || o === w.fo.k.mesh)); });
    setProps(w, t, camera, loc); w.scene.updateMatrixWorld(true); drawCast(w, t, c.p, loc); w.scene.updateMatrixWorld(true);
    const fd = c.f ? c.p.distanceTo(c.f) : dist; R.lens!.focus = fd; R.lens!.cInf = cam?.nolens ? 0 : (fd < .8 ? 3 : 2.4 * (1 - ss(2, 8, fd)));
    if (cam?.off) { const off = cam.off; w.norm.mesh.visible = !off.includes('norm'); w.add.mesh.visible = !off.includes('add'); w.scene.traverse(o => { if (o.name && off.includes(o.name)) o.visible = false; }); }
    R.composer!.render();
    const og = over.current?.getContext('2d'); if (og) drawOverlay(og, width, height, t, camera, w);
    if (cam?.probe) { const el = document.getElementById('probe'); if (el) { const r = (v: V3) => v.toArray().map(x => +x.toFixed(2)), cm = w.cap.k.mesh;
      el.innerText = 'c=' + JSON.stringify({p: r(c.p), l: r(c.l), loc, cap: r(cm.position), capSc: r(cm.scale), capHead: r(cardPt(cm, 300, 230).p), jet: r(w.jet.g.position)}); } }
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
void lerp; void makeBike; void COCKPIT; void XRAY;
