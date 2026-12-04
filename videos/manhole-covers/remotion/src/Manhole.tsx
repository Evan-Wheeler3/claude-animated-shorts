// Why Manhole Covers Are Round (owner 2026-12-04: "just send it"). ONE street, two manholes side by side in the near lane:
// a SQUARE one (x -1.5) and a ROUND one (x +1.5). A worker drops the square lid through its own hole onto his buddy;
// then the round lid will not go in at any angle, seats any way it is dropped, and rolls away down the street.
// Every event is keyed to a word in voice/words.json (ev(...)), so the picture follows the voice take.
// Every frame is a pure function of t (the farm renders slices out of order). The camera never enters a wall or shaft.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import type {EffectComposer} from 'postprocessing';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, type Costume, type Expr, type FrontOpts, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import type {LensBlur} from '../../../../templates/bridge/lensblur';
import {untone} from '../../../../templates/bridge/shade';
import {Card, faceCards} from './kit/cards';
import {collar, dress, waistcoat} from './kit/costume';
import {lightRig, loadCaptionFont, makePost, refStyle, type Rig} from './kit/world';
import {hardHat} from './skycast';
import {burst, makeDust, type Dust, type Puff} from './dust';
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

// ---------------- timing: every beat hangs off a word ----------------
const lw = (line: string) => W.filter(w => w.line === line);
/** start (or end) of word i of a line (clamped, so a different split in words.json still lands near the right word) */
const ev = (line: string, i: number, end = false) => { const ws = lw(line); const w = ws[Math.max(0, Math.min(ws.length - 1, i < 0 ? ws.length + i : i))]; return end ? w.end : w.start; };
export const END = W[W.length - 1].end + 1.8;   // = audio/music.py DUR
export const MH_FRAMES = Math.ceil(END * FPS);

const T = {
  lift0: ev('L02', 3), lift1: ev('L02', 7, true), tip0: ev('L02', 9), tip1: ev('L02', -1, true),
  slip0: ev('L03', 1), drop: ev('L03', 3), bonk: 0, look: ev('L03', 8),
  diag0: ev('L04', 6), diag1: ev('L04', 8, true), side0: ev('L04', 10), side1: ev('L04', 12, true),
  ghost0: ev('L05', 0), ghost1: ev('L05', 10),
  pop: ev('L06', 8), ouch: ev('L06', 9),
  whip: ev('L07', 0) - .12, rTip0: ev('L07', 1), rTip1: ev('L07', -1, true),
  tips: ev('L08', 1), twists: ev('L08', 3), shoves: ev('L08', 5), every: ev('L08', 8), wont: ev('L08', 12),
  spin0: ev('L09', 1), spin1: ev('L09', -1, true),
  drop1: ev('L10', 4), drop2: ev('L10', 9),
  roll0: ev('L11', 7), end0: ev('L12', 0),
};
const SUN = new THREE.Vector3(-.55, .82, .08).normalize();   // high, down the street: the road and the far facades in sun
const G = 9.8, FALL_TO_HEAD = .84;                                      // the square lid falls .84 m onto the buddy's hard hat
T.bonk = T.drop + Math.sqrt(2 * FALL_TO_HEAD / G);

// ---------------- the street ----------------
const ROAD = -.15;                                       // asphalt top (the megakit's sidewalk tops are at 0, curbs at |z| = 3)
const SQ = V(-1.5, ROAD, 1.5), RD = V(1.5, ROAD, 1.5);   // hole centres, near lane
const SQ_H = .41, SQ_L = .9;                             // square hole half-side; lid side (diagonal of the hole 1.16 m > .9)
const RD_H = .42, RD_R = .46;                            // round hole radius; lid radius
const LID_T = .05, SHAFT = 2.6, FLOOR = ROAD - SHAFT;
const RIM = .5;                                          // iron frame half-size / radius

// ---------------- camera ----------------
type F = 'W' | 'R';                                       // world, or riding with the rolling lid (x only)
type Key = {t: number; f: F; p: number[]; l: number[]; fov: number; thru?: boolean};
const K = (t: number, f: F, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, f, p, l, fov, ...o});
const sq = (dx: number, dy: number, dz: number) => [SQ.x + dx, SQ.y + dy, SQ.z + dz];
const rd = (dx: number, dy: number, dz: number) => [RD.x + dx, RD.y + dy, RD.z + dz];
const KEYS: Key[] = [
  // L01: from the sidewalk, wide on the worker at the square manhole, pushing in
  K(0, 'W', sq(-3.3, 1.35, 3.9), sq(.2, .6, -.5), 40),
  K(ev('L01', -1, true) + .1, 'W', sq(-1.0, 1.35, 3.0), sq(0, .7, -.5), 40),
  // L02: lift and tip, medium
  K(T.tip1, 'W', sq(-.45, 1.35, 2.9), sq(0, .7, -.5), 40),
  // L03: up over the hole, tilting down to follow the lid in
  K(T.drop - .05, 'W', sq(-.1, 1.8, 1.9), sq(0, -.4, -.2), 42, {thru: true}),
  K(T.bonk + .35, 'W', sq(0, 1.95, .8), sq(0, -1.6, 0), 44),
  K(ev('L03', -1, true), 'W', sq(0, 1.85, .75), sq(0, -1.6, 0), 44),
  // L04: almost straight down on the hole; L05: round to the side to watch the ghost lid stand and slip
  K(T.diag0 - .3, 'W', sq(0, 2.35, .45), sq(0, 0, 0), 40),
  K(T.ghost0 + .2, 'W', sq(.2, 2.25, .55), sq(0, 0, 0), 40),
  K(ev('L05', -1, true), 'W', sq(1.0, 1.55, 1.5), sq(0, -.25, 0), 40),
  // L06: down at road level for the buddy's head
  K(T.pop - .25, 'W', sq(-.35, .4, 2.3), sq(0, .5, -.4), 40),
  K(ev('L06', -1, true) + .1, 'W', sq(.15, .4, 2.15), sq(0, .5, -.4), 40),
  // L07: whip right to the round manhole
  K(T.whip + .12, 'W', rd(.5, 1.3, 3.0), rd(0, .7, -.4), 40),
  // L08: around the worker as he fights the lid
  K(T.every, 'W', rd(-.7, 1.2, 2.8), rd(0, .65, -.3), 40, {thru: true}),
  K(ev('L08', -1, true), 'W', rd(.6, 1.25, 2.7), rd(0, .65, -.3), 40),
  // L09: straight down on the round hole
  K(T.spin0, 'W', rd(0, 2.35, .3), rd(0, 0, .05), 40),
  K(ev('L09', -1, true), 'W', rd(0, 2.25, .35), rd(0, 0, .05), 40),
  // L10: drops, three-quarter
  K(T.drop1 - .2, 'W', rd(1.2, 1.2, 2.7), rd(0, .55, -.3), 40),
  K(ev('L10', -1, true), 'W', rd(.9, 1.15, 2.6), rd(0, .55, -.3), 40),
  // L11-L12: alongside the rolling lid, then up and back down the street
  K(T.roll0 + .2, 'R', [-.5, .9, 2.9], [-.3, .55, -.3], 42),
  K(T.end0, 'R', [.6, .9, 3.0], [-.2, .55, -.3], 42),
  K(END, 'R', [2.8, 2.4, 3.9], [-.8, .5, -.6], 40),
];
type Run = {a: number; b: number};
const RUNS: Run[] = (() => { const r: Run[] = []; let a = 0; for (let i = 1; i < KEYS.length; i++) if (!KEYS[i].thru) { r.push({a, b: i}); a = i; } return r; })();
const WHIPS = [T.whip + .06];
const XFADES: [number, number][] = [];
const whipBlur = (t: number) => WHIPS.reduce((m, c) => Math.max(m, Math.max(0, 1 - Math.abs(t - c) / .16)), 0);
const FLASHES: [number, number][] = [[T.bonk, .35]];
const flashAt = (t: number) => FLASHES.reduce((m, [f, k]) => Math.max(m, t >= f && t < f + .25 ? k * (1 - (t - f) / .25) : 0), 0);
const SHAKES: [number, number, number][] = [[T.bonk, .7, .02], [T.drop1 + .3, .3, .006], [T.drop2 + .3, .3, .006]];
const shakeAt = (t: number) => SHAKES.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0);

// ---------------- the lids ----------------
const sqLidAt = (t: number) => {   // {p: centre, q: rotation}
  const p = SQ.clone(), e = new THREE.Euler(0, 0, 0, 'YXZ'); p.y = ROAD + LID_T / 2 + .005;
  if (t < T.lift0) return {p, e};
  const up = ss(T.lift0, T.lift1, t); p.y += .28 * up; p.z -= .1 * up;                                  // lifted off by its edge
  const tip = ss(T.tip0, T.tip1, t); e.x = -Math.PI / 2 * tip;                                       // tipped up on its far edge
  p.y = lerp(p.y, ROAD + SQ_L / 2, tip); p.z = lerp(p.z, SQ.z - SQ_H - .07, tip);
  if (t < T.slip0) return {p, e};
  const slip = ss(T.slip0, T.drop, t); e.y = Math.PI / 4 * slip; e.z = .06 * Math.sin((t - T.slip0) * 22) * (1 - slip);   // twists onto the diagonal
  p.z = lerp(SQ.z - SQ_H - .07, SQ.z, slip); p.y = ROAD + SQ_L / 2 - .02 * slip;
  if (t < T.drop) return {p, e};
  const k = t - T.drop, y0 = p.y;
  if (t < T.bonk) { p.y = y0 - .5 * G * k * k; return {p, e}; }
  const b = t - T.bonk;                                                                               // bonk: a small hop, then it slides off his hat to the floor
  if (b < .22) { p.y = y0 - FALL_TO_HEAD + .06 * Math.sin(Math.PI * b / .22); return {p, e}; }
  const k2 = b - .22, yf = FLOOR + .45 + .02; p.y = Math.max(yf, y0 - FALL_TO_HEAD - .5 * G * k2 * k2); p.x += .07 * ss(0, .3, k2); p.z -= .07 * ss(0, .3, k2); e.z = -.08 * ss(0, .3, k2); return {p, e};
};
const ROLL_V = 1.55;
const rollD = (t: number) => { const k = Math.max(0, t - T.roll0 - .35); return k < .6 ? .5 * ROLL_V / .6 * k * k : ROLL_V * (k - .3); };
const rdLidAt = (t: number) => {
  const p = RD.clone(), e = new THREE.Euler(0, 0, 0, 'YXZ'), seat = ROAD + LID_T / 2 + .005; p.y = seat;
  const wedged = ROAD + .188;                    // on edge across the hole: a .84 m chord of a .92 m disc sits .19 m above the rim
  // L07-L08: tipped up on edge and jammed into the hole every way he can think of
  const up = ss(T.rTip0, T.rTip1, t), back = ss(T.wont + .1, ev('L08', -1, true) + .25, t);
  if (up > 0 && back < 1) {
    const st = 1 - back;
    e.x = Math.PI / 2 * Math.min(up, st);                                                              // on edge, facing the camera
    p.y = lerp(seat, wedged, Math.min(up, st)) + .25 * Math.sin(Math.PI * up) * (1 - up);
    const tw = ss(T.twists, T.twists + .5, t) - ss(T.shoves - .1, T.shoves + .1, t);
    e.y = 1.2 * Math.sin(Math.PI * clamp01((t - T.twists) / (T.shoves - T.twists))) * (tw > 0 ? 1 : 0);
    e.z = .35 * Math.sin(clamp01((t - T.tips) / .9) * Math.PI * 2) * (t < T.twists ? 1 : 0);
    const sh = (t - T.shoves) % .32;                                                                    // shoves: jolts down, stopped by the rim
    if (t > T.shoves && t < T.every) p.y -= .03 * Math.max(0, 1 - sh / .12);
    if (t > T.every && t < T.wont) { const k = (t - T.every) * 3.2; e.y = .9 * Math.sin(k * 1.7); e.x = Math.PI / 2 - .35 * Math.sin(k * 1.1); e.z = .3 * Math.sin(k * 2.3); }
    p.z = lerp(p.z, RD.z - RD_H - .06, back);
    if (back > 0) { e.x = Math.PI / 2; p.y = lerp(p.y, ROAD + RD_R, back); }
    return {p, e};
  }
  // L09: stands on edge behind the hole (the camera looks straight down on the empty hole)
  if (t < T.drop1 - .9) { if (back >= 1) { e.x = Math.PI / 2; p.z = RD.z - RD_H - .06; p.y = ROAD + RD_R; } return {p, e}; }
  // L10: dropped flat from above, any way round, twice: it seats both times
  const drop = (t0: number, yaw: number) => { const lift = ss(t0 - .75, t0 - .15, t); const k = Math.max(0, t - t0);
    const h = .55 * lift; const y = Math.max(seat, seat + h - .5 * G * k * k); const landed = seat + h - .5 * G * k * k <= seat;
    const kk = landed ? k - Math.sqrt(2 * h / G) : 0, hop = landed ? .025 * Math.max(0, Math.sin(kk * 18)) * Math.exp(-kk * 9) : 0;
    return {y: y + hop, yaw: yaw * lift + (landed ? 0 : 2.5 * k), tilt: landed ? .04 * Math.sin(kk * 24) * Math.exp(-kk * 10) : .12 * lift * Math.sin(t * 5)}; };
  if (t < T.roll0) {
    const a = t < T.drop2 - .8 ? drop(T.drop1, 1.3) : drop(T.drop2, -2.1);
    if (t < T.drop1 - .15 && t > T.drop1 - .9) { const s = ss(T.drop1 - .9, T.drop1 - .5, t); p.z = lerp(RD.z - RD_H - .06, RD.z, s); e.x = Math.PI / 2 * (1 - s); p.y = lerp(ROAD + RD_R, a.y, s); e.y = a.yaw; return {p, e}; }
    p.y = a.y; e.y = a.yaw; e.z = a.tilt; return {p, e};
  }
  // L11-L12: up on edge beside the hole, then rolled away down the lane (+X)
  const st = ss(T.roll0 - .1, T.roll0 + .35, t); e.x = Math.PI / 2 * st; p.y = lerp(seat, ROAD + RD_R, st); p.x = lerp(RD.x, RD.x + .65, st);
  const d = rollD(t); p.x += d; e.y = 0; e.z = 0;
  return {p, e, roll: -d / RD_R};
};
const rollX = (t: number) => RD.x + .65 + rollD(t);

// ---------------- textures ----------------
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const grain = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number, seed: number) => { for (let i = 0; i < n; i++) { const v = rnd(i, seed) > .5 ? 255 : 0;
  g.fillStyle = `rgba(${v},${v},${v},${a * rnd(i, seed + 1)})`; g.fillRect(rnd(i, seed + 2) * w, rnd(i, seed + 3) * h, 1 + 3 * rnd(i, seed + 4), 1 + 3 * rnd(i, seed + 5)); } };
/** cast iron lid face: raised pattern, rim, lettering, rust and wear on the high spots */
const ironFace = (round: boolean) => canvasTex(1024, 1024, g => {
  g.fillStyle = '#4b4845'; g.fillRect(0, 0, 1024, 1024); grain(g, 1024, 1024, 9000, .09, 3);
  g.save(); if (round) { g.beginPath(); g.arc(512, 512, 500, 0, Math.PI * 2); g.clip(); }
  const raised = (path: () => void, lw: number) => { g.lineWidth = lw + 6; g.strokeStyle = '#2b2927'; path(); g.stroke(); g.lineWidth = lw; g.strokeStyle = '#7a756e'; path(); g.stroke(); };
  // rim band
  raised(() => { g.beginPath(); if (round) g.arc(512, 512, 470, 0, Math.PI * 2); else g.rect(34, 34, 956, 956); }, 16);
  // pattern: concentric rings + spokes (round) / a diamond grid (square)
  if (round) { for (const r of [380, 290, 200]) raised(() => { g.beginPath(); g.arc(512, 512, r, 0, Math.PI * 2); }, 12);
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; raised(() => { g.beginPath(); g.moveTo(512 + Math.cos(a) * 300, 512 + Math.sin(a) * 300); g.lineTo(512 + Math.cos(a) * 370, 512 + Math.sin(a) * 370); }, 10); } }
  else for (let i = -12; i <= 12; i++) { raised(() => { g.beginPath(); g.moveTo(90 + i * 80, 90); g.lineTo(90 + i * 80 + 840, 930); }, 9); raised(() => { g.beginPath(); g.moveTo(930 - i * 80, 90); g.lineTo(930 - i * 80 - 840, 930); }, 9); }
  g.fillStyle = '#4b4845'; if (round) { g.beginPath(); g.arc(512, 512, 150, 0, Math.PI * 2); g.fill(); } else g.fillRect(272, 432, 480, 160);
  g.font = 'bold 92px Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#2b2927'; g.fillText('SEWER', 515, 517); g.fillStyle = '#86817a'; g.fillText('SEWER', 512, 512);
  // pick holes
  for (const [x, y] of [[512 - 330, 512], [512 + 330, 512]]) { g.fillStyle = '#151413'; g.beginPath(); g.ellipse(x, y, 34, 16, 0, 0, Math.PI * 2); g.fill(); }
  // rust bloom in the low spots, polish on the high spots
  for (let i = 0; i < 70; i++) { const x = 100 + 824 * rnd(i, 7), y = 100 + 824 * rnd(i, 8), r = 20 + 70 * rnd(i, 9); const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${110 + 20 * rnd(i, 10) | 0},70,42,.16)`); gr.addColorStop(1, 'rgba(120,64,30,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.restore(); });
const ironSide = () => canvasTex(512, 64, g => { g.fillStyle = '#5a5651'; g.fillRect(0, 0, 512, 64); grain(g, 512, 64, 1500, .12, 11); g.fillStyle = 'rgba(140,80,40,.25)'; g.fillRect(0, 44, 512, 20); });
/** precast concrete rings / block wall with a damp tide line */
const shaftTex = (round: boolean) => { const t = canvasTex(512, 1024, g => {
  g.fillStyle = '#8a857c'; g.fillRect(0, 0, 512, 1024); grain(g, 512, 1024, 14000, .14, 21);
  g.strokeStyle = 'rgba(40,36,32,.55)'; g.lineWidth = 5;
  for (let y = 0; y < 1024; y += round ? 170 : 85) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
    if (!round) for (let x = (y / 85) % 2 ? 0 : 85; x < 512; x += 170) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 85); g.stroke(); } }
  const gr = g.createLinearGradient(0, 560, 0, 1024); gr.addColorStop(0, 'rgba(40,46,36,0)'); gr.addColorStop(.25, 'rgba(40,46,36,.55)'); gr.addColorStop(1, 'rgba(25,28,22,.85)'); g.fillStyle = gr; g.fillRect(0, 560, 512, 464);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(30,34,28,${.25 * rnd(i, 30)})`; const x = 512 * rnd(i, 31); g.fillRect(x, 0, 2 + 4 * rnd(i, 32), 300 + 600 * rnd(i, 33)); } });
  t.wrapS = THREE.RepeatWrapping; return t; };

/** asphalt: aggregate speckle, mottling, sealed cracks, oil stains (tiles every 5 m); bump = the same in grey */
const asphaltTex = (bump: boolean, base = '#5a5b5e') => { const t = canvasTex(1024, 1024, g => {
  g.fillStyle = bump ? '#808080' : base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 40; i++) { const x = 1024 * rnd(i, 40), y = 1024 * rnd(i, 41), r = 80 + 220 * rnd(i, 42), gr = g.createRadialGradient(x, y, 0, x, y, r), d = rnd(i, 43) > .5;
    gr.addColorStop(0, bump ? 'rgba(128,128,128,0)' : d ? 'rgba(20,20,22,.18)' : 'rgba(120,118,112,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) g.fillRect(x - r + ox, y - r + oy, 2 * r, 2 * r); }
  for (let i = 0; i < 60000; i++) { const v = rnd(i, 44), c = v > .75 ? 105 + 35 * rnd(i, 45) : v > .35 ? 28 : 78; g.fillStyle = `rgba(${c},${c},${c - 3},${.4 * rnd(i, 46)})`; const r = .8 + 1.6 * rnd(i, 47) ** 2; g.fillRect(1024 * rnd(i, 48), 1024 * rnd(i, 49), r, r); }
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 7; i++) { let x = 1024 * rnd(i, 50), y = 1024 * rnd(i, 51), a = rnd(i, 52) * 6.28; g.strokeStyle = bump ? 'rgba(40,40,40,.9)' : 'rgba(14,14,15,.85)'; g.lineWidth = 3 + 3 * rnd(i, 53);
    g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 40; k++) { a += (rnd(i * 50 + k, 54) - .5) * .9; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); } g.stroke();
    if (!bump) { g.strokeStyle = 'rgba(10,10,10,.35)'; g.lineWidth = 16; g.stroke(); } }
  if (!bump) for (let i = 0; i < 6; i++) { const x = 1024 * rnd(i, 60), y = 1024 * rnd(i, 61), r = 30 + 60 * rnd(i, 62), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(12,12,16,.4)'); gr.addColorStop(1, 'rgba(12,12,16,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; if (bump) t.colorSpace = THREE.NoColorSpace; return t; };
/** worn road paint: an alpha mask with scuffs */
const wornTex = () => { const t = canvasTex(256, 256, g => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${.7 * rnd(i, 70)})`; const r = 1 + 6 * rnd(i, 71) ** 3; g.fillRect(256 * rnd(i, 72), 256 * rnd(i, 73), r * 2, r); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t; };
/** sidewalk: 1.5 m concrete slabs, saw joints, gum spots and grime (tiles every 3 m) */
const slabTex = () => { const t = canvasTex(1024, 1024, g => {
  for (let j = 0; j < 4; j++) { const x = (j % 2) * 512, y = (j >> 1) * 512, c = 168 + 14 * rnd(j, 80); g.fillStyle = `rgb(${c},${c - 3},${c - 9})`; g.fillRect(x, y, 512, 512); }
  for (let i = 0; i < 50000; i++) { const v = rnd(i, 81) > .5 ? 255 : 40; g.fillStyle = `rgba(${v},${v},${v},${.08 * rnd(i, 82)})`; g.fillRect(1024 * rnd(i, 83), 1024 * rnd(i, 84), 2, 2); }
  for (let i = 0; i < 26; i++) { const x = 1024 * rnd(i, 85), y = 1024 * rnd(i, 86), r = 40 + 120 * rnd(i, 87), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(70,64,54,.16)'); gr.addColorStop(1, 'rgba(70,64,54,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(60,58,56,${.35 + .3 * rnd(i, 88)})`; g.beginPath(); g.arc(1024 * rnd(i, 89), 1024 * rnd(i, 90), 3 + 5 * rnd(i, 91), 0, 6.3); g.fill(); }
  g.strokeStyle = 'rgba(70,66,60,.9)'; g.lineWidth = 5; for (const v of [0, 512, 1024]) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, 1024); g.moveTo(0, v); g.lineTo(1024, v); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; for (const v of [4, 516]) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, 1024); g.moveTo(0, v); g.lineTo(1024, v); g.stroke(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** the megakit ships several materials without textures (flat yellow placeholders): give each a real surface */
const fixMats = (root: THREE.Object3D, brick: THREE.Material | null) => { root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return;
  const fix = (x: THREE.Material) => { const s = x as THREE.MeshStandardMaterial, n = s.name;
    if (n === 'MI_RedBrick_Pale' && brick) { const c = (brick as THREE.MeshStandardMaterial).clone(); c.color.set('#f3dfcf'); return c; }
    if (n.startsWith('MI_FakeInterior')) return new THREE.MeshStandardMaterial({name: n, color: '#2e2925', roughness: .9, emissive: '#6a4e30', emissiveIntensity: .12});
    if (n === 'MI_InteriorFloor') return new THREE.MeshStandardMaterial({name: n, color: '#5d4c3c', roughness: .9});
    if (n === 'MI_Glass') return new THREE.MeshStandardMaterial({name: n, color: '#26323c', roughness: .04, metalness: .85, transparent: true, opacity: .62});
    if (n === 'MI_Trim_MetalConcrete') return new THREE.MeshStandardMaterial({name: n, color: '#55585c', roughness: .55, metalness: .5});
    if (!s.map && s.color && s.color.r > .9 && s.color.g > .9 && s.color.b < .1) return new THREE.MeshStandardMaterial({name: n, color: '#8a8780', roughness: .85});
    if (s.metalness !== undefined && s.map) s.metalness = Math.min(s.metalness, .05);
    if (s.vertexColors) { s.vertexColors = false; s.needsUpdate = true; }   // COLOR_0 holds the kit's blend masks, not colour
    return x; };
  m.material = Array.isArray(m.material) ? m.material.map(fix) : fix(m.material); }); };

// ---------------- cast ----------------
const WORKER = refStyle({jacket: '#3d6fb6', pants: '#3b3f4a', boots: '#4a3424', hat: 'hair', hair: '#5a3a24', hairStyle: 'short', brows: '#3a2618', moustache: '#5a3a24', stache: 'walrus', build: 'stout', iris: '#4a3220', hand: true} as Outfit);
const WORK = dress(collar('#2f5a96'), waistcoat('#d6f03c', '#c9cfd6'), hardHat('#f2b51c'));
const BUDDY = refStyle({jacket: '#e07b2e', pants: '#3b3f4a', boots: '#4a3424', hat: 'hair', hair: '#1f1a17', hairStyle: 'short', brows: '#1f1a17', iris: '#3f6a9a', hand: true} as Outfit);
const BUD = dress(collar('#b85a1e'), waistcoat('#ff8c2a', '#c9cfd6'), hardHat('#f4f1ea'));
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; cur?: Expr; from?: Expr; at: number};
const blinkAt = (t: number) => (t % 3.1) < .12;
const act = (a: Actor, t: number, expr: Expr, opts: Partial<FrontOpts> = {}) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .12 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, costume: a.c, ...opts, look})); };
const handsTo = (hx: number, hy: number): FrontOpts['armPose'] => (side, S, g) => { const H: [number, number] = [g.tcx + hx * g.u + side * 14 * g.u, g.torsoBot + hy * g.u];
  return [S, [(S[0] + H[0]) / 2 + side * 14 * g.u, (S[1] + H[1]) / 2 + 8 * g.u], H]; };
const hipsOn: FrontOpts['armPose'] = (side, S, g) => [S, [S[0] + side * 34 * g.u, S[1] + .3 * g.HH], [g.tcx + side * 30 * g.u, g.torsoBot - 6 * g.u]];
const armsUp: FrontOpts['armPose'] = (side, S, g) => [S, [S[0] + side * 30 * g.u, S[1] - .35 * g.HH], [S[0] + side * 38 * g.u, S[1] - .85 * g.HH]];
const thumb: FrontOpts['armPose'] = (side, S, g) => side === 1 ? [S, [S[0] + 40 * g.u, S[1] + .05 * g.HH], [S[0] + 56 * g.u, S[1] - .3 * g.HH]] : null;
const scratch: FrontOpts['armPose'] = (side, S, g) => side === 1 ? [S, [S[0] + 44 * g.u, S[1] - .05 * g.HH], [g.tcx + 30 * g.u, S[1] - .62 * g.HH]] : null;

// ---------------- world ----------------
type World = {scene: THREE.Scene; rig: Rig; sky: THREE.Mesh; sqLid: THREE.Object3D; rdLid: THREE.Object3D; ghost: THREE.Object3D; diag: THREE.Mesh; side: THREE.Mesh; dia: THREE.Mesh;
  worker: Actor; buddy: Actor; stars: THREE.Object3D; dust: Dust; lamp: THREE.PointLight; cars: {o: THREE.Object3D; x0: number; v: number; z: number}[]};

const buildWorld = (lib: Record<string, THREE.Object3D>, renderer: THREE.WebGLRenderer, env: THREE.DataTexture): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env, {pal: 'day'});
  scene.children.filter(o => (o as THREE.Mesh).material instanceof THREE.ShaderMaterial).forEach(o => scene.remove(o));
  scene.fog = new THREE.Fog('#c9dbe9', 45, 190);
  const skyU: Record<string, THREE.IUniform> = {night: {value: 0}, rot: {value: 0}};
  for (const [k, c] of Object.entries({zen: '#2b67c0', hor: '#c9dbe9', nH: '#1d2240', nZ: '#070a1a', cW: '#ffffff', cB: '#8592a6'})) skyU[k] = {value: untone(c)};
  skyU.sunDir = {value: SUN.clone()};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false}));
  sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK); scene.add(sky);
  let brick: THREE.Material | null = null; lib['building-medium-2-001'].traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) for (const x of ([] as THREE.Material[]).concat(m.material)) if (x.name === 'MI_RedBrick') brick = x; });
  for (const o of Object.values(lib)) fixMats(o, brick);
  const add = (id: string, x: number, y: number, z: number, ry = 0, s = 1) => { const o = lib[id].clone(true); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };

  // ---- street (the megakit's street tiles have no textures, so it is built here): asphalt with the two holes cut out,
  // repair patches round the manholes, worn paint, granite-grey curbs, slab sidewalks out to the building line ----
  const worldUV = (g: THREE.BufferGeometry, s: number) => { const P = g.attributes.position, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { uv[2 * i] = P.getX(i) / s; uv[2 * i + 1] = P.getZ(i) / s; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
  const holes = (scale = 1) => { const h1 = new THREE.Path(), h2 = new THREE.Path(), a = SQ_H * scale;
    h1.moveTo(SQ.x - a, -(SQ.z - a)); h1.lineTo(SQ.x + a, -(SQ.z - a)); h1.lineTo(SQ.x + a, -(SQ.z + a)); h1.lineTo(SQ.x - a, -(SQ.z + a)); h1.lineTo(SQ.x - a, -(SQ.z - a));
    h2.absarc(RD.x, -RD.z, RD_H * scale, 0, Math.PI * 2, true); return [h1, h2]; };
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number, m: THREE.Material, s: number, cut = false) => { const sh = new THREE.Shape(); sh.moveTo(x0, -z0); sh.lineTo(x1, -z0); sh.lineTo(x1, -z1); sh.lineTo(x0, -z1); sh.lineTo(x0, -z0);
    if (cut) sh.holes.push(...holes()); const g = new THREE.ShapeGeometry(sh, 48); g.rotateX(-Math.PI / 2); worldUV(g, s); const o = new THREE.Mesh(g, m); o.position.y = y; scene.add(o); return o; };
  const asph = new THREE.MeshStandardMaterial({map: asphaltTex(false), bumpMap: asphaltTex(true), bumpScale: 1.2, roughness: .88});
  flat(-160, -3.5, -3, 3, ROAD, asph, 5); flat(3.5, 160, -3, 3, ROAD, asph, 5); flat(-3.5, 3.5, -3, 3, ROAD, asph, 5, true);
  const patchM = new THREE.MeshStandardMaterial({map: asphaltTex(false, '#47484b'), roughness: .8, polygonOffset: true, polygonOffsetFactor: -2});
  { const sh = new THREE.Shape(); sh.moveTo(-2.35, -.75); sh.lineTo(2.4, -.8); sh.lineTo(2.35, -2.25); sh.lineTo(-2.4, -2.2); sh.lineTo(-2.35, -.75); sh.holes.push(...holes());
    const g = new THREE.ShapeGeometry(sh, 48); g.rotateX(-Math.PI / 2); worldUV(g, 3); const o = new THREE.Mesh(g, patchM); o.position.y = ROAD + .002; scene.add(o); }
  const paint = (col: string) => new THREE.MeshStandardMaterial({color: col, roughness: .7, alphaMap: wornTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4});
  const white = paint('#e9e6dc'), yellow = paint('#e0b52a');
  for (const z of [-2.72, 2.72]) flat(-160, 160, z - .06, z + .06, ROAD + .003, white, 1.7);
  for (let x = -160; x < 160; x += 9) flat(x, x + 3, -.07, .07, ROAD + .003, yellow, 1.3);
  for (let i = 0; i < 9; i++) flat(26 + 0, 29, -2.6 + i * .6, -2.3 + i * .6, ROAD + .003, white, 1.1);   // a crosswalk down the street
  const slab = new THREE.MeshStandardMaterial({map: slabTex(), roughness: .92});
  for (const s of [-1, 1]) { flat(-160, 160, s > 0 ? 3.18 : -6.4, s > 0 ? 6.4 : -3.18, 0, slab, 3);
    const c = new THREE.Mesh(worldUV(new THREE.BoxGeometry(320, .15, .18), 2), slab); c.position.set(0, -.075, s * 3.09); scene.add(c); }

  // ---- buildings both sides, fronts on the sidewalk line ----
  const B = ['building-small-1', 'building-medium-2-001', 'building-large-2', 'building-medium-2-001', 'building-small-1', 'building-large-2'];
  for (const side of [-1, 1]) { let x = -110 + (side > 0 ? 7 : 0), i = side > 0 ? 3 : 0;
    while (x < 110) { const id = B[i++ % B.length], o = lib[id].clone(true); o.rotation.y = side > 0 ? Math.PI : 0; scene.add(o); o.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(o); o.position.set(x - b.min.x, 0, side < 0 ? -6.05 - b.max.z : 6.05 - b.min.z); x += b.max.x - b.min.x + .05; } }
  // ---- work site: cones, barriers, the crew's van; lamps, bollards, planters; parked cars ----
  for (const [x, z] of [[-3.4, .45], [-3.6, 2.75], [3.4, .35], [0, 2.75], [-.1, .3], [-6.2, 1.5], [13.5, .6]]) add('cone', x, ROAD, z, rnd(x * 7 + z, 1) * 3, 1.15);
  const van = add('van', -8.6, ROAD, -1.45, Math.PI / 2, 1.65); van.position.y = ROAD;
  for (let x = -96; x <= 96; x += 16) { add('light-square', x + 4, 0, -5.4, Math.PI, 9.5); add('light-square', x - 4, 0, 5.4, 0, 9.5); }
  for (let x = -60; x <= 60; x += 4.5) if (Math.abs(x - 2) > 7) { if (rnd(x, 3) > .45) add('prop-bollard', x, 0, -3.45); }
  for (let x = -48; x <= 48; x += 12) { add('prop-planter-single', x + 6, 0, -4.8); add('sidewalk-planter', x, 0, 4.9); }
  add('dumpster', 13, 0, -4.7, 0, 7); add('prop-drain', -6, ROAD + .002, 2.75); add('prop-acunit', 21, 3.2, -6.3, 0, 1);
  const PARK: [string, number, number][] = [['taxi', 15, -1.6], ['normalcar1', 21.5, -1.6], ['suv', -16, -1.6], ['normalcar1', -23, -1.6], ['taxi', -36, -1.6], ['suv', 34, -1.6], ['normalcar1', 48, 1.6], ['taxi', -44, 1.6]];
  for (const [id, x, z] of PARK) add(id, x, ROAD, z, z < 0 ? Math.PI / 2 : -Math.PI / 2);
  // a couple of cars passing far down the street (both directions)
  const cars = [{o: add('taxi', 0, ROAD, -1.5, Math.PI / 2), x0: -70, v: 7, z: -1.5}, {o: add('suv', 0, ROAD, -1.5, Math.PI / 2), x0: -120, v: 7.5, z: -1.5}];

  // ---- the two manholes: iron frames, shafts, lids ----
  const iron = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .6, metalness: .3, map: ironSide()});
  const frame = (round: boolean, c: THREE.Vector3) => { const s = new THREE.Shape(), h = new THREE.Path();
    if (round) { s.absarc(0, 0, RIM, 0, Math.PI * 2, false); h.absarc(0, 0, round ? RD_H : SQ_H, 0, Math.PI * 2, true); } else { s.moveTo(-RIM, -RIM); s.lineTo(RIM, -RIM); s.lineTo(RIM, RIM); s.lineTo(-RIM, RIM); h.moveTo(-SQ_H, -SQ_H); h.lineTo(-SQ_H, SQ_H); h.lineTo(SQ_H, SQ_H); h.lineTo(SQ_H, -SQ_H); }
    s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, {depth: .03, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 2, curveSegments: 48}); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: '#57524c', roughness: .55, metalness: .6})); m.position.set(c.x, ROAD - .025, c.z); scene.add(m);
    // shaft: inward-facing walls going down, a floor with a puddle, ladder rungs on the far wall
    const sm = new THREE.MeshStandardMaterial({map: shaftTex(round), roughness: .95, side: THREE.BackSide});
    const wall = round ? new THREE.Mesh(new THREE.CylinderGeometry(RD_H, RD_H, SHAFT, 40, 1, true), sm) : new THREE.Mesh(new THREE.BoxGeometry(2 * SQ_H, SHAFT, 2 * SQ_H), [sm, sm, new THREE.MeshBasicMaterial({visible: false}), sm, sm, sm]);
    wall.position.set(c.x, ROAD - SHAFT / 2, c.z); scene.add(wall);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({color: '#2c2f2a', roughness: .25, metalness: .1})); fl.rotation.x = -Math.PI / 2; fl.position.set(c.x, FLOOR + .002, c.z); scene.add(fl);
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.16, .014, 6, 16, Math.PI), new THREE.MeshStandardMaterial({color: '#8a4a26', roughness: .7, metalness: .5}));
      r.position.set(c.x, ROAD - .35 - i * .36, c.z - (round ? RD_H : SQ_H) + .01); r.rotation.x = -Math.PI / 2; scene.add(r); } };
  frame(false, SQ); frame(true, RD);
  const sqFace = new THREE.MeshStandardMaterial({map: ironFace(false), bumpMap: undefined, roughness: .5, metalness: .3, color: '#ffffff'});
  const sqLid = new THREE.Group(); sqLid.add(new THREE.Mesh(new THREE.BoxGeometry(SQ_L, LID_T, SQ_L), [iron, iron, sqFace, sqFace, iron, iron])); scene.add(sqLid);
  const rdFace = new THREE.MeshStandardMaterial({map: ironFace(true), roughness: .5, metalness: .3, color: '#ffffff'});
  const rdLid = new THREE.Group(); const rdm = new THREE.Mesh(new THREE.CylinderGeometry(RD_R, RD_R, LID_T, 64), [iron, rdFace, rdFace]); rdLid.add(rdm); scene.add(rdLid);
  // L05 ghost lid (the diagonal demonstration) and the measuring lines
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(SQ_L, SQ_L, LID_T), new THREE.MeshBasicMaterial({color: '#ffd23a', transparent: true, opacity: .45, depthWrite: false, toneMapped: false}));
  ghost.layers.set(NOINK); ghost.visible = false; scene.add(ghost);
  ghost.add(new THREE.LineSegments(new THREE.EdgesGeometry(ghost.geometry), new THREE.LineBasicMaterial({color: '#ffd23a', toneMapped: false})));
  const bar = (col: string) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, .012, .035), new THREE.MeshBasicMaterial({color: col, toneMapped: false, depthTest: false})); m.renderOrder = 8; m.layers.set(NOINK); m.visible = false; scene.add(m); return m; };
  const diag = bar('#ffd23a'), side = bar('#ffffff'), dia = bar('#ffd23a');
  // work lamp down the square shaft (so the buddy reads from above)
  const lamp = new THREE.PointLight('#ffd9a0', 3.2, 4.5, 1.4); lamp.position.set(SQ.x, FLOOR + 1.9, SQ.z + .25); scene.add(lamp);
  const lamp2 = new THREE.PointLight('#ffd9a0', 1.6, 3.5, 1.4); lamp2.position.set(RD.x, FLOOR + 1.6, RD.z); scene.add(lamp2);

  // ---- cast ----
  const mk = (p: number[], o: Outfit, c: Costume, seed: number): Actor => { const k = new Card(1.75, 1); k.light(); k.mesh.position.set(p[0], p[1], p[2]); scene.add(k.mesh); return {k, o, c, seed, at: -9}; };
  const worker = mk([SQ.x, ROAD, SQ.z - .95], WORKER, WORK, 7);
  const buddy = mk([SQ.x, FLOOR, SQ.z], BUDDY, BUD, 11); buddy.k.mesh.userData.fixed = true;
  // dizzy stars over the buddy's head
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .035 : .08; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const stars = new THREE.Group(); for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.ShapeGeometry(star), new THREE.MeshBasicMaterial({color: '#ffd23a', toneMapped: false, side: THREE.DoubleSide})); s.layers.set(NOINK); stars.add(s); }
  stars.visible = false; scene.add(stars);
  const dust = makeDust(300, '#e9e2d4', '#7d7466'); scene.add(dust.mesh);

  scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.layers.isEnabled(NOINK) && !(m.material instanceof THREE.ShaderMaterial) && !o.userData.card) { m.castShadow = true; m.receiveShadow = true; } });
  return {scene, rig, sky, sqLid, rdLid, ghost, diag, side, dia, worker, buddy, stars, dust, lamp, cars};
};

// ---------------- per-frame ----------------
const placeBar = (m: THREE.Mesh, c: THREE.Vector3, ang: number, len: number) => { m.visible = len > .01; m.position.set(c.x, ROAD + .02, c.z); m.rotation.set(0, ang, 0); m.scale.set(Math.max(.001, len), 1, 1); };
const setWorld = (w: World, t: number, cam: THREE.Vector3) => {
  const s = sqLidAt(t); w.sqLid.position.copy(s.p); w.sqLid.rotation.copy(s.e);
  const r = rdLidAt(t); w.rdLid.position.copy(r.p); w.rdLid.rotation.copy(r.e);
  if (r.roll) w.rdLid.children[0].rotation.y = -r.roll * 1; else w.rdLid.children[0].rotation.y = 0;   // rolling: spin about the disc's own axis
  // measurements: L04 the long diagonal then the short side; L09 a diameter sweeping round (always the same length)
  const L04 = t > T.diag0 - .1 && t < ev('L05', -1, true) + .2;
  placeBar(w.diag, SQ, Math.PI / 4, L04 ? 2 * SQ_H * Math.SQRT2 * ss(T.diag0, T.diag1, t) : 0);
  placeBar(w.side, V(SQ.x, ROAD, SQ.z + .0), 0, L04 ? 2 * SQ_H * ss(T.side0, T.side1, t) : 0);
  const L09 = t > T.spin0 - .1 && t < T.spin1 + .2; placeBar(w.dia, RD, (t - T.spin0) * 2.2, L09 ? 2 * RD_H * ss(T.spin0, T.spin0 + .4, t) : 0);
  // L05: a ghost lid stands on the diagonal and slips straight through
  w.ghost.visible = t > T.ghost0 && t < ev('L05', -1, true) + .1;
  if (w.ghost.visible) { const k = Math.max(0, t - T.ghost1); w.ghost.position.set(SQ.x, ROAD + SQ_L / 2 - .5 * G * .35 * k * k, SQ.z); w.ghost.rotation.set(0, -Math.PI / 4, 0);
    (w.ghost as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.opacity = .16 * ss(T.ghost0, T.ghost0 + .3, t); }
  // passing traffic
  for (const c of w.cars) { const x = c.x0 + c.v * t; c.o.position.set(x, ROAD, c.z); c.o.visible = Math.abs(x) > 12 && Math.abs(x) < 140; }
  // dust: the bonk, the round lid's landings
  const puffs: Puff[] = [];
  burst(puffs, t, T.bonk, 10, 8, V(SQ.x, FLOOR + 1.75, SQ.z), {size: .14, spread: .25, rise: .2, life: .9, stagger: .08});
  burst(puffs, t, T.drop1 + Math.sqrt(2 * .55 / G), 40, 14, RD.clone(), {size: .11, spread: .5, rise: .06, life: .9, stagger: .05});
  burst(puffs, t, T.drop2 + Math.sqrt(2 * .55 / G), 60, 14, RD.clone(), {size: .11, spread: .5, rise: .06, life: .9, stagger: .05});
  w.dust.set(puffs, cam, w.scene.fog as THREE.Fog, 1.2);
  w.lamp.intensity = t > T.slip0 - .5 && t < T.whip + .3 ? 3.2 : 1.2;
};
const setCast = (w: World, t: number, cam: THREE.Vector3) => {
  const {worker: a, buddy: b} = w;
  // the worker: square manhole until the whip, then the round one; walks behind the rolling lid at the end
  const atRound = t > T.whip + .06;
  if (!atRound) { a.k.mesh.position.set(SQ.x, ROAD, SQ.z - .95);
    const lifting = t > T.lift0 - .2 && t < T.slip0 + .15, slip = t > T.slip0 + .15 && t < T.bonk, after = t > T.bonk;
    act(a, t, lifting ? (t < T.lift1 ? 'strain' : 'determined') : slip ? 'shock' : after ? (t > T.ouch ? 'sheepish' : t > T.pop ? 'nervous' : 'panic') : 'whistle',
      {armPose: lifting ? handsTo(0, t < T.tip0 ? -10 : -40) : slip ? armsUp : after && t > T.pop ? scratch : hipsOn, armFront: lifting, look: after ? .2 : 0, talk: 0}); }
  else if (t < T.roll0 + .2) { a.k.mesh.position.set(RD.x - (t > T.drop1 - 1 ? .0 : 0), ROAD, RD.z - .95);
    const fight = t > T.rTip0 && t < T.wont, stuck = t > T.wont && t < T.drop1 - 1, dropping = t > T.drop1 - 1;
    act(a, t, fight ? (t > T.every ? 'strain' : t > T.shoves ? 'determined' : 'suspicious') : stuck ? 'suspicious' : dropping ? (t > T.drop2 + .3 ? 'smug' : 'content') : 'determined',
      {armPose: fight || (dropping && t < T.drop2 + .2) ? handsTo(0, -30) : stuck ? hipsOn : thumb, armFront: fight || dropping, look: stuck ? .3 : 0}); }
  else { const x = rollX(t) - .75; a.k.mesh.position.set(x, ROAD, RD.z - .55); const walking = rollD(t) > .05;
    act(a, t, t > T.end0 ? 'proud' : 'grin', {mode: walking ? 'march' : 'stand', phase: rollD(t) * 1.6, armPose: handsTo(40, -20), armFront: true, look: .4}); }
  // the buddy: down the square shaft, looking up; bonked; pops his head out at "So... ouch"
  // the buddy: down the square shaft, looking up; bonked; pops his head out at "So... ouch". His card turns to the camera
  // and leans back at most 25 degrees about his waist (more would push the card through the shaft walls)
  const pop = ss(T.pop - .25, T.pop + .15, t), sink = ss(T.whip, T.whip + .2, t), lift = 1.47 * pop * (1 - sink);
  const waist = V(SQ.x, FLOOR + .875 + lift, SQ.z + .1), dv = cam.clone().sub(waist), yaw = Math.atan2(dv.x, dv.z);
  const lean = THREE.MathUtils.clamp(Math.atan2(dv.y, Math.hypot(dv.x, dv.z)) - .15, 0, .44) * (1 - pop);
  b.k.mesh.rotation.set(-lean, yaw, 0, 'YXZ'); const off = V(0, .875, 0).applyEuler(b.k.mesh.rotation); b.k.mesh.position.copy(waist).sub(off);
  b.k.mesh.visible = t > T.slip0 - 1;
  act(b, t, t < T.drop ? 'whistle' : t < T.bonk ? 'shock' : t < T.pop ? 'dazed' : t < T.ouch ? 'dazed' : 'pained', {armPose: t < T.drop ? undefined : t < T.bonk ? armsUp : undefined, look: 0});
  // stars
  const dz = t > T.bonk && t < T.whip && !(t > T.diag0 - .4 && t < T.pop - .3); w.stars.visible = dz;
  if (dz) { const head = V(SQ.x, FLOOR + 1.75 + lift + .12, SQ.z + .1); w.stars.children.forEach((s, i) => { const a2 = t * 5 + i * Math.PI / 2; s.position.set(head.x + .28 * Math.cos(a2), head.y + .04 * Math.sin(a2 * 2), head.z + .2 * Math.sin(a2)); s.lookAt(cam); }); }
};

const frameM = (f: F, t: number) => f === 'R' ? new THREE.Matrix4().makeTranslation(rollX(t), RD.y, RD.z) : new THREE.Matrix4();
const keyWorld = (k: Key, t: number) => { const m = frameM(k.f, t); return {p: V(k.p[0], k.p[1], k.p[2]).applyMatrix4(m), l: V(k.l[0], k.l[1], k.l[2]).applyMatrix4(m), fov: k.fov}; };
const cr = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, s: number) => { const s2 = s * s, s3 = s2 * s, L = c.distanceTo(b);
  const m1 = c.clone().sub(a).multiplyScalar(L / Math.max(1e-6, L + b.distanceTo(a))), m2 = d.clone().sub(b).multiplyScalar(L / Math.max(1e-6, L + d.distanceTo(c)));
  return V(0, 0, 0).addScaledVector(b, 2 * s3 - 3 * s2 + 1).addScaledVector(m1, s3 - 2 * s2 + s).addScaledVector(c, -2 * s3 + 3 * s2).addScaledVector(m2, s3 - s2); };
const camAt = (t: number) => {
  const run = RUNS.find(r => t < KEYS[r.b].t) ?? RUNS[RUNS.length - 1];
  const ta = KEYS[run.a].t, tb = KEYS[run.b].t, tau = ta + smooth((t - ta) / (tb - ta)) * (tb - ta);
  let i = run.a; while (i < run.b - 1 && tau >= KEYS[i + 1].t) i++;
  const s = clamp01((tau - KEYS[i].t) / (KEYS[i + 1].t - KEYS[i].t));
  const g = (j: number) => keyWorld(KEYS[Math.max(run.a, Math.min(run.b, j))], t);
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
  return {p: cr(a.p, b.p, c.p, d.p, s), l: cr(a.l, b.l, c.l, d.l, s), fov: lerp(b.fov, c.fov, s)}; };

const captionAt = (t: number) => { const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .2); if (idx < 0) return '';
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 2) * 2;
  return W.slice(g, g + 2).filter(w => w.line === W[idx].line).map(w => w.word.replace(/^"|[.,!?:"]+$/g, '').replace(/"/g, '').replace(/\.\.\.$/, '')).join(' ').toUpperCase(); };

const IDS: [string, string][] = [
  ...['building-small-1', 'building-medium-2-001', 'building-large-2', 'prop-bollard', 'prop-planter-single', 'sidewalk-planter', 'prop-drain', 'prop-acunit'].map(id => [id, `downtown-city-megakit/${id}`] as [string, string]),
  ['cone', 'kenney-car-kit/cone'], ['van', 'kenney-car-kit/van'], ['construction-barrier', 'kenney-city-kit-roads/construction-barrier'], ['light-square', 'kenney-city-kit-roads/light-square'], ['dumpster', 'kenney-city-kit-roads/dumpster'],
  ['taxi', 'cars/taxi'], ['normalcar1', 'cars/normalcar1'], ['suv', 'cars/suv'],
];
let LIB: Record<string, THREE.Object3D> = {};
export type DebugCam = {t: number; p: number[]; l: number[]; fov: number};
export const ManholeShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
  const canvas = useRef<HTMLCanvasElement>(null), snap = useRef<HTMLCanvasElement>(null), frame0 = useCurrentFrame(), frame = cam ? Math.round(cam.t * FPS) : frame0, {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture} | null>(null), [handle] = useState(() => delayRender('assets', {timeoutInMilliseconds: 240000}));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(([id, p]) => ld.loadAsync(staticFile(`lib/${p}.glb`)).then(g => [id, g.scene] as const))), new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')),
      document.fonts.load('120px LilitaOneLocal').catch(() => null)])
      .then(([a, env]) => { LIB = Object.fromEntries(a); setSt({env}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; w?: World; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current, t = frame / FPS;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false);
      R.w = buildWorld(LIB, R.renderer, st.env); R.camera = new THREE.PerspectiveCamera(40, width / height, .03, 2000); R.camera.layers.enable(NOINK);
      const {composer, lens} = makePost(R.renderer, R.w.scene, R.camera, width, height); R.composer = composer; R.lens = lens; }
    const w = R.w!, camera = R.camera!;
    const renderAt = (c: {p: THREE.Vector3; l: THREE.Vector3; fov: number}, shake: number) => {
      const dist = c.p.distanceTo(c.l); c.l.add(V(Math.sin(t * 71) * shake * dist, Math.sin(t * 53 + 1) * shake * dist, 0));
      camera.fov = c.fov; camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.l); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      w.sky.position.copy(c.p); setWorld(w, t, c.p);
      const sun = w.rig.sun, ext = THREE.MathUtils.clamp(dist * 1.2, 6, 40);
      sun.target.position.copy(c.l); sun.position.copy(c.l).add(SUN.clone().multiplyScalar(60));
      Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 160}); sun.shadow.camera.updateProjectionMatrix();
      setCast(w, t, c.p);
      w.scene.updateMatrixWorld(true); faceCards(w.scene, camera);
      R.lens!.focus = dist; R.lens!.cInf = 2.4 * (1 - ss(6, 20, dist));
      R.composer!.render(); };
    setWorld(w, t, V(0, 0, 0)); w.scene.updateMatrixWorld(true);
    const fade = cam ? null : XFADES.find(([a, b]) => t >= a && t < b);
    if (fade && snap.current) { renderAt(camAt(fade[0] - .002), 0); const g = snap.current.getContext('2d')!; snap.current.width = width; snap.current.height = height; g.drawImage(canvas.current!, 0, 0, width, height);
      snap.current.style.opacity = String(1 - smooth((t - fade[0]) / (fade[1] - fade[0]))); } else if (snap.current) snap.current.style.opacity = '0';
    const c = cam ? keyWorld(K(t, 'W', cam.p, cam.l, cam.fov), t) : camAt(t);
    renderAt(c, cam ? 0 : shakeAt(t));
  }, [frame, width, height, st, cam]);
  const t = frame / FPS, cap = captionAt(t), sc = width / 1080, wb = whipBlur(t), fl = flashAt(t);
  return <AbsoluteFill style={{background: '#000'}}>
    <svg width="0" height="0" style={{position: 'absolute'}}><filter id="whip"><feGaussianBlur stdDeviation={`${(60 * wb * sc).toFixed(1)} ${(8 * wb * sc).toFixed(1)}`} /></filter></svg>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block', filter: wb > .02 ? 'url(#whip)' : undefined}} />
    <canvas ref={snap} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0}} />
    {fl > .01 && <AbsoluteFill style={{background: '#fff4d8', opacity: .85 * fl}} />}
    {cap && <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '29%'}}>
      <div style={{fontFamily: 'LilitaOneLocal, Arial Black, sans-serif', fontSize: 104 * sc, color: '#fff', WebkitTextStroke: `${14 * sc}px #111`, paintOrder: 'stroke fill',
        letterSpacing: 1 * sc, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 ${6 * sc}px 0 rgba(0,0,0,.35)`}}>{cap}</div></AbsoluteFill>}
  </AbsoluteFill>;
};
