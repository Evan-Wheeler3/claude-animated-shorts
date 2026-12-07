// Boot slits (script v2, owner-approved 2026-12-07). ONE fishing boat deck at night in the rain, one continuous camera.
// L01-L02: frame 0 macro on a brand-new gum sole, the knife mid-slit; the sailor on a crate cuts slit after slit; the
// crew laughs under the mast lantern. L03-L04: crane up to the boat at sea, down over the soaked deck (a deckhand
// slips), out over the rail to the black water. L05-L07: the storm: the boat rolls, the crew grab the shrouds, the
// sailor walks straight across, the first mate slides to the rail and the sailor catches him by the collar.
// L08-L10: down to his boots -> blueprint (SoleBlueprint.tsx): slits open, smooth sole floats, slits squeegee, grip,
// the sole becomes a tire. L11: a wet street, a car tire with the same slits, and his old boot on the curb beside it.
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
import {lightRig, loadCaptionFont, makePost, place, type Rig} from './kit/world';
import {CREW, CREW_C, HANDS, MATE, MATE_C, SAILOR, SAILOR_C} from './cast';
import {CELL, loadAtlas, makeSprites, type Spr, type Sprites} from './fire';
import {SoleBlueprint} from './SoleBlueprint';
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
export const BS_FRAMES = Math.ceil(END * FPS);
export const T = {
  knife: ev('L01', 3), boots1: ev('L01', 7), purpose: ev('L01', 9),
  l2: ev('L02', 0), soles: ev('L02', 8, true), crew: ev('L02', 10), laughed: ev('L02', 11), ruined: ev('L02', 15), boots2: ev('L02', 20),
  l3: ev('L03', 0), ship: ev('L03', 5), deck3: ev('L03', 7), soaked: ev('L03', 10), slid: ev('L03', 14), day: ev('L03', 18),
  l4: ev('L04', 0), wet: ev('L04', 2), slip4: ev('L04', 5), over: ev('L04', 9), rail4: ev('L04', 11),
  l5: ev('L05', 0), storm: ev('L05', 2), rolled: ev('L05', 6), grabbed: ev('L05', 11), ropes: ev('L05', 14),
  l6: ev('L06', 0), walked: ev('L06', 2), straight: ev('L06', 3), across: ev('L06', 4), it6: ev('L06', 5, true),
  l7: ev('L07', 0), not: ev('L07', 4), slid7: ev('L07', 6), rail7: ev('L07', 9), caught: ev('L07', 13), collar: ev('L07', 17),
  l8: ev('L08', 0), watch: ev('L08', 0), every: ev('L08', 3), lands: ev('L08', 6), slits8: ev('L08', 8), open: ev('L08', 10),
  l9: ev('L09', 0), smooth: ev('L09', 1), floats: ev('L09', 3), water9: ev('L09', 9), puck: ev('L09', 12), ice: ev('L09', 14),
  each: ev('L09', 15), squeegee: ev('L09', 20), wipes: ev('L09', 22), away: ev('L09', 25), rubber: ev('L09', 28), grips: ev('L09', 29), deck9: ev('L09', 31),
  l10: ev('L10', 0), later: ev('L10', 1), slits10: ev('L10', 6), tires10: ev('L10', 8),
  l11: ev('L11', 0), car: ev('L11', 3), tires11: ev('L11', 4), those: ev('L11', 5), tread: ev('L11', 10), started: ev('L11', 11), his: ev('L11', 13), bootsEnd: ev('L11', 14),
};
/** the blueprint: in on "Every" (L08), out to the street at the start of L11 */
export const bpAt = (t: number) => ss(T.every - .25, T.every + .2, t) * (1 - ss(T.l11 - .35, T.l11 + .1, t));
const ROAD = (t: number) => t >= T.l11 - .12;
/** storm strength 0..1 */
const stormAt = (t: number) => ss(T.storm - .3, T.storm + .6, t);
/** the boat's roll (rad, + = port/left side down... + rotates +x up, so the -x (screen-left) rail goes down) */
const rollAt = (t: number) => { const calm = .035 * Math.sin(t * 1.1) + .012 * Math.sin(t * 2.3 + 1);
  const st = stormAt(t), big = .2 * Math.sin((t - T.storm) * 1.25 - .3) + .03 * Math.sin(t * 2.7);
  // L07: a big roll to port while the mate slides to the left rail
  const port = .1 * ss(T.not - .4, T.slid7, t) * (1 - ss(T.caught + .3, T.l8 + .4, t));
  return calm * (1 - st) + st * (big * (1 - ss(T.not - .6, T.not, t)) + port + .06 * Math.sin(t * 1.3)); };
const pitchAt = (t: number) => .015 * Math.sin(t * .9 + 2) + stormAt(t) * .045 * Math.sin(t * 1.05 + 1);
const heaveAt = (t: number) => .06 * Math.sin(t * .8) + stormAt(t) * .25 * Math.sin(t * 1.05);

// ---------------- the set (boat-local metres; deck at y = 0, bow toward -z) ----------------
const BEAM = 2.5;                 // half-width of the deck to the inside of the bulwark
const RAIL_H = 1.0;
const DECK_Z0 = -9.2, DECK_Z1 = 4.2;
const PIVOT_Y = -1.5;             // roll axis = the waterline
const WATER_Y = -1.45;            // sea level relative to the deck (world: deck rides on the heave)
const MAST = V(0, 0, -3.9), MAST_H = 7.5;
const CRATE = V(.95, 0, .55);
const SAIL_SIT = V(.95, 0, .72);
const SAIL_A = V(1.45, 0, -1.6), SAIL_B = V(-1.3, 0, -2.3);     // L06 walk
const MATE0 = V(-.25, 0, -3.15), MATE_S = V(-.5, 0, -4.4), MATE_R = V(-1.95, 0, -1.95);
const CREW0 = [V(-.95, 0, -2.55), V(-1.55, 0, -1.75)];
const CREW_S = [V(1.85, 0, -3.25), V(1.95, 0, -4.6)];          // storm: holding the shrouds
const SLIP0 = V(-1.6, 0, -1.4);                                     // L03: the deckhand who slips
// the street (L11): its own place, far from the sea
const STREET = V(0, 0, 420);

// ---------------- camera (boat-local keys; {road} keys are relative to STREET) ----------------
type Key = {t: number; p: number[]; l: number[]; fov: number; thru?: boolean; road?: boolean; boot?: boolean};
const K = (t: number, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, p, l, fov, ...o});
/** where the held boot is (boat-local), set in buildWorld from the seated pose; {boot} keys are offsets from it */
const BOOT_L = V(SAIL_SIT.x, .75, SAIL_SIT.z + .14);
/** shots: each starts with a hard cut at .at and moves through its keys until the next shot's cut */
type Shot = {at: number; road?: boolean; keys: [number, number[], number[], number, Partial<Key>?][]};
const SB = (x: number, y: number, z: number) => [SAIL_B.x + x, y, SAIL_B.z + z];
const SHOTS: Shot[] = [
  // L01: the sailor on his fish box, boot in one hand, knife in the other (lit by his deck lamp); slow push
  {at: 0, keys: [[0, [.25, .45, 1.6], [0, .32, 0], 40, {boot: true}], [1, [.15, .35, 1.25], [0, .27, 0], 38, {boot: true}]]},
  // "On purpose": cut to the macro: the blade going through the brand-new sole, cut after cut
  {at: T.purpose - .05, keys: [[0, [.07, .05, .56], [0, 0, 0], 34, {boot: true}], [1, [-.04, .02, .44], [0, -.01, 0], 31, {boot: true}]]},
  // "The crew laughed": the first mate and two deckhands under the mast lantern
  {at: T.crew - .12, keys: [[0, [.35, 1.55, .95], [-.85, 1.1, -2.45], 48], [1, [.2, 1.45, .45], [-.85, 1.1, -2.5], 45]]},
  // "He had just ruined...": back to him, pleased with himself
  {at: T.ruined - .05, keys: [[0, [2.3, 1.45, 3.7], [.93, .65, .72], 34], [1, [2.0, 1.3, 3.1], [.93, .65, .72], 32]]},
  // L03: "But he worked on a ship": high and wide, the boat alone at sea in the rain
  {at: T.l3 - .05, keys: [[0, [3.6, 5.8, 8.0], [0, .3, -2.5], 50], [1, [2.6, 4.6, 6.2], [-.1, .2, -3.2], 54]]},
  // "The deck was always soaked": low over the glossy planks; a deckhand slips. L04: up and over the rail to the sea
  {at: T.deck3 - .1, keys: [[0, [-.7, .7, 1.9], [-1.55, .75, -1.4], 44], [1, [-.5, .85, 1.9], [-1.45, .55, -1.2], 48]]},
  // L04: "On a wet deck, one slip...": low by the port rail, the sea heaving beyond; rise up over the rail and look down the hull
  {at: T.l4 - .05, keys: [[0, [-6.5, 3.4, 2.6], [-2.2, .3, -1.4], 46], [1, [-5.6, 2.3, 2.0], [-2.5, -.6, -1.2], 50]]},
  // L05: the storm hits (lightning): high wide over the deck as it rolls
  {at: T.storm - .05, keys: [[0, [.7, 3.3, 4.2], [-.2, .9, -3.4], 54], [1, [.9, 2.9, 3.4], [-.1, .9, -3.3], 52]]},
  // "the whole crew grabbed for the ropes": the deckhands clinging to the starboard shrouds
  {at: T.grabbed - .1, keys: [[0, [-.6, 1.6, -2.2], [1.9, 1.3, -3.6], 50], [1, [-.4, 1.55, -2.45], [1.9, 1.25, -3.6], 47]]},
  // L06: track the sailor walking straight across the rolling deck
  {at: T.l6 - .05, keys: [[0, [SAIL_A.x + .9, 1.5, SAIL_A.z + 2.6], [SAIL_A.x - .2, .95, SAIL_A.z - .4], 46], [T.it6 + .2, [SAIL_B.x + 1.6, 1.55, SAIL_B.z + 2.7], [SAIL_B.x - .1, .9, SAIL_B.z - .2], 46], [1, [SAIL_B.x + 1.5, 1.55, SAIL_B.z + 2.6], [SAIL_B.x - .2, .9, SAIL_B.z - .25], 45]]},
  // L07: "The first mate did not": he loses his feet and slides for the port rail
  {at: T.not - .05, keys: [[0, [.2, 1.5, .2], [-.5, .8, -4.4], 50], [T.rail7, [.3, 1.5, .1], [-1.5, .8, -2.4], 50, {thru: true}], [1, [.3, 1.5, 0], [-1.65, .8, -2.2], 48]]},
  // the catch: push in on the sailor holding him by the collar
  {at: T.caught - .15, keys: [[0, [.3, 1.6, .6], [-1.85, .82, -2.1], 50], [1, [.2, 1.55, .4], [-1.85, .82, -2.1], 48]]},
  // L08: "Watch his boots": down low on his boots -> the blueprint takes over
  {at: T.watch - .05, keys: [[0, SB(.35, .32, 1.05), SB(0, .16, 0), 38], [1, SB(.25, .26, .8), SB(0, .14, 0), 36]]},
  // L11 (the street): a parked car in the rain, front wheel turned out; the tread; his old boot on the sidewalk
  {at: T.l11 - .12, road: true, keys: [[0, [3.5, .95, 4.2], [1.6, .45, 1.6], 44], [1, [2.95, .72, 3.3], [1.65, .38, 1.65], 40]]},
  {at: T.those - .05, road: true, keys: [[0, [2.45, .3, 2.75], [1.78, .25, 1.8], 30], [1, [2.35, .29, 2.6], [1.78, .25, 1.8], 27]]},
  {at: T.started - .05, road: true, keys: [[0, [3.6, .85, 3.6], [2.05, .25, 1.85], 36], [1, [3.3, .72, 3.3], [2.05, .25, 1.85], 34]]},
];
/** shots -> keys: a key time of 1 means "the next cut"; each shot starts and ends on a non-thru key */
const KEYS: Key[] = SHOTS.flatMap((sh, i) => { const nx = i + 1 < SHOTS.length ? SHOTS[i + 1].at - .002 : END + 1;
  return sh.keys.map(([t, p, l, fov, o], j) => K(j === 0 ? sh.at : t === 1 ? nx : t, p, l, fov, {road: sh.road, ...o})); });
const KICKS: [number, number, number][] = [[T.storm, .6, .015], [T.slid7 + .3, .5, .01]];
const shakeAt = (t: number) => KICKS.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0);

// ---------------- textures ----------------
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** deck planks along z (one canvas = 1.2 m x 2.4 m): weathered teak/grey, caulked seams, nail heads, scuffs */
const plankTex = (kind: 'col' | 'bump' | 'rough') => canvasTex(512, 1024, g => {
  const n = 6, w = 512 / n;
  g.fillStyle = kind === 'col' ? '#6d5a44' : kind === 'bump' ? '#c0c0c0' : '#808080'; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < n; i++) { const v = rnd(i, 1), y0 = 1024 * rnd(i, 2);
    if (kind === 'col') { g.fillStyle = `hsl(${28 + 8 * v},${22 + 10 * v}%,${30 + 10 * v}%)`; g.fillRect(i * w, 0, w, 1024);
      for (let k = 0; k < 70; k++) { g.strokeStyle = `rgba(${rnd(k, i) > .5 ? '40,28,18' : '150,130,100'},${.08 + .12 * rnd(k, i + 3)})`; g.lineWidth = 1 + 2 * rnd(k, i + 4); const x = i * w + w * rnd(k, i + 5);
        g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6 * (rnd(k, 7) - .5), 340, x - 6 * (rnd(k, 8) - .5), 680, x, 1024); g.stroke(); } }
    if (kind === 'rough') { for (let k = 0; k < 14; k++) { const x = i * w + w * rnd(k, 31 + i), y = 1024 * rnd(k, 32 + i), r = 20 + 70 * rnd(k, 33 + i), gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(10,10,10,.8)'); gr.addColorStop(1, 'rgba(10,10,10,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }   // puddles: glossy patches
    // butt joint across the plank + nails
    g.fillStyle = kind === 'col' ? 'rgba(20,14,10,.9)' : kind === 'bump' ? '#202020' : '#e0e0e0'; g.fillRect(i * w, y0, w, 4);
    if (kind !== 'rough') { g.fillStyle = kind === 'col' ? 'rgba(30,30,34,.9)' : '#505050'; for (const dy of [-14, 14]) for (const dx of [.25, .75]) { g.beginPath(); g.arc(i * w + w * dx, y0 + dy, 3, 0, 6.3); g.fill(); } } }
  // caulked seams
  g.fillStyle = kind === 'col' ? '#15110e' : kind === 'bump' ? '#101010' : '#f0f0f0'; for (let i = 0; i <= n; i++) g.fillRect(i * w - 3, 0, 6, 1024);
}, kind === 'col');
/** painted hull / bulwark planking (dark green, chipped) */
const paintTex = (col: string, bump = false) => canvasTex(512, 512, g => { g.fillStyle = bump ? '#a0a0a0' : col; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { g.fillStyle = bump ? '#303030' : 'rgba(0,0,0,.35)'; g.fillRect(0, i * 64, 512, 3); }
  for (let i = 0; i < 260; i++) { const x = 512 * rnd(i, 1), y = 512 * rnd(i, 2); g.fillStyle = bump ? 'rgba(40,40,40,.6)' : `rgba(${rnd(i, 3) > .5 ? '160,120,80' : '20,20,20'},${.15 + .25 * rnd(i, 4)})`;
    g.beginPath(); g.ellipse(x, y, 2 + 7 * rnd(i, 5), 1 + 3 * rnd(i, 6), rnd(i, 7) * 3, 0, 6.3); g.fill(); } }, !bump);
const woodTex = (base = '#8a5a32') => canvasTex(256, 256, g => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(50,28,12,${.15 + .2 * rnd(i, 1)})`; g.lineWidth = 1 + 2 * rnd(i, 2); const y = 256 * rnd(i, 3); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 8 * (rnd(i, 4) - .5), 170, y - 8 * (rnd(i, 5) - .5), 256, y); g.stroke(); } });
/** wet asphalt (street): dark aggregate + glossy puddle mask */
const asphaltTex = (kind: 'col' | 'rough') => canvasTex(1024, 1024, g => { g.fillStyle = kind === 'col' ? '#2c2c30' : '#9a9a9a'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 26000; i++) { const v = rnd(i, 1); g.fillStyle = kind === 'col' ? `rgba(${v > .5 ? '120,118,112' : '10,10,12'},${.25 * rnd(i, 2)})` : `rgba(${v > .5 ? '255,255,255' : '40,40,40'},${.2 * rnd(i, 2)})`; g.fillRect(1024 * rnd(i, 3), 1024 * rnd(i, 4), 2, 2); }
  if (kind === 'rough') for (let i = 0; i < 18; i++) { const x = 1024 * rnd(i, 5), y = 1024 * rnd(i, 6), r = 60 + 160 * rnd(i, 7), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(.7, 'rgba(0,0,0,.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
}, kind === 'col');
const rubberTex = () => canvasTex(256, 256, g => { g.fillStyle = '#c58a4e'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd(i, 1) > .5 ? '255,230,190' : '90,50,20'},${.08 * rnd(i, 2)})`; g.fillRect(256 * rnd(i, 3), 256 * rnd(i, 4), 2, 2); } });

// ---------------- the storm sky + the sea ----------------
const STORM_VS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const STORM_FS = `uniform float flash, time, storm; uniform vec3 fdir; varying vec3 vP;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++){ s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }
  void main(){ vec3 d = normalize(vP); float el = max(d.y, 0.);
    vec2 uv = d.xz / max(d.y + .18, .05) * .7 + vec2(time * (.02 + .05 * storm), time * .01);
    float b = fbm(uv), det = fbm(uv * 3.1 + 4.);
    float den = clamp(b * 1.3 + det * .35 - .25 + .2 * storm, 0., 1.);
    vec3 base = mix(vec3(.07, .09, .15), vec3(.02, .025, .05), smoothstep(0., .6, el));
    vec3 cl = mix(vec3(.12, .13, .19), vec3(.24, .25, .33), det) * (.6 + .6 * den);
    vec3 col = mix(base, cl, smoothstep(.15, .7, den) * smoothstep(-.05, .12, d.y));
    // a moon glow behind the clouds (before the storm)
    float mg = pow(max(dot(d, normalize(vec3(-.5, .45, -.75))), 0.), 40.) * (1. - storm);
    col += vec3(.5, .55, .7) * mg * (1. - .7 * den);
    col *= .6;
    float fd = pow(max(dot(d, normalize(fdir)), 0.), 3.);
    col += flash * (vec3(.55, .55, .8) * den * (.35 + 1.4 * fd) + vec3(.25, .25, .4) * fd);
    col = mix(col, vec3(.06, .07, .1) + flash * vec3(.1, .1, .15), smoothstep(.08, -.02, d.y));
    gl_FragColor = vec4(col, 1.); }`;
const SEA_VS = `uniform float time, storm; varying vec3 vW; varying float vH; varying vec3 vN;
  vec3 wave(vec2 p, vec2 dir, float L, float A, float sp){ float k = 6.2832 / L, f = k * dot(dir, p) - sp * time; return vec3(A * sin(f), k * A * dir * cos(f)); }
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vec2 p = w.xz; float a = .35 + 1.0 * storm;
    vec3 s = wave(p, normalize(vec2(1., .3)), 13., .32 * a, 1.6) + wave(p, normalize(vec2(-.4, 1.)), 7., .16 * a, 2.2) + wave(p, normalize(vec2(.7, -.6)), 4.1, .08 * a, 2.9) + wave(p, normalize(vec2(.2, .9)), 2.3, .035 * a, 3.8);
    w.y += s.x; vH = s.x / max(.2, .55 * a); vN = normalize(vec3(-s.y, 1., -s.z)); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SEA_FS = `uniform float flash, storm, time; uniform vec3 camP, lampP; varying vec3 vW; varying float vH; varying vec3 vN;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main(){ vec3 V = normalize(camP - vW);
    vec3 N = normalize(vN + vec3(n(vW.xz * 3. + time) - .5, 0., n(vW.zx * 3. - time) - .5) * .25);
    float fr = pow(1. - max(dot(N, V), 0.), 4.);
    vec3 deep = vec3(.012, .03, .045), sky = vec3(.09, .11, .17) + flash * vec3(.5, .5, .7);
    vec3 col = mix(deep, sky, .15 + .85 * fr);
    // the lantern's glint
    vec3 L = normalize(lampP - vW), H = normalize(L + V); col += vec3(1., .7, .35) * pow(max(dot(N, H), 0.), 90.) * 2.5 / (1. + .002 * dot(lampP - vW, lampP - vW));
    // foam on the crests (more in the storm)
    float fo = smoothstep(.55 - .25 * storm, 1., vH + .35 * n(vW.xz * 1.7 + time * .3)) * (.25 + .75 * storm);
    col = mix(col, vec3(.55, .6, .68) * (.35 + .65 * flash + .3), fo * .7);
    float d = length(vW.xz - camP.xz); col = mix(col, vec3(.05, .06, .09) + flash * vec3(.12, .12, .18), smoothstep(40., 260., d));
    gl_FragColor = vec4(col, 1.); }`;

// ---------------- lightning ----------------
const makeBolt = (seed: number, to: THREE.Vector3, height = 60, spread = 10) => {
  const g = new THREE.Group(); const core = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, toneMapped: false, depthWrite: false, fog: false});
  const halo = new THREE.MeshBasicMaterial({color: '#b9a4ff', transparent: true, opacity: .35, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
  const branch = (a: THREE.Vector3, b: THREE.Vector3, n: number, r: number, s: number, depth: number) => {
    const pts: THREE.Vector3[] = [a.clone()]; const L = a.distanceTo(b);
    for (let i = 1; i < n; i++) { const k = i / n; pts.push(a.clone().lerp(b, k).add(V((rnd(i, s) - .5) * L * .07, (rnd(i, s + 1) - .5) * L * .015, (rnd(i, s + 2) - .5) * L * .07))); }
    pts.push(b.clone());
    for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i], p1 = pts[i + 1], len = p0.distanceTo(p1), mid = p0.clone().add(p1).multiplyScalar(.5), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), p1.clone().sub(p0).normalize());
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len + r, 5, 1, true), core); c.position.copy(mid); c.quaternion.copy(q); g.add(c);
      const hh = new THREE.Mesh(new THREE.CylinderGeometry(r * 3, r * 3, len + r, 6, 1, true), halo); hh.position.copy(mid); hh.quaternion.copy(q); g.add(hh);
      if (depth < 2 && rnd(i, s + 7) > .62 && i > 0) { const dir = V((rnd(i, s + 8) - .5) * 2, -.6 - rnd(i, s + 9), (rnd(i, s + 10) - .5) * 2).normalize(); branch(p0, p0.clone().addScaledVector(dir, len * (2 + 3 * rnd(i, s + 11))), 6, r * .5, s + 31 * i, depth + 1); } } };
  branch(to.clone().add(V((rnd(seed, 1) - .5) * spread, height, (rnd(seed, 2) - .5) * spread)), to, 30, .12, seed, 0);
  g.traverse(o => o.layers.set(NOINK)); g.renderOrder = -1; g.frustumCulled = false;
  return {g, core, halo}; };
/** lightning strikes (world times): the big one on "storm", then two more */
const STRIKES = () => [T.storm - .05, T.grabbed - .2, T.slid7 + .15];
const strikeK = (t: number, t0: number) => { const k = t - t0; return k < 0 || k > .45 ? 0 : (rnd(Math.floor(k * 30), 9) > .3 ? 1 : .35) * (1 - k / .45); };

// ---------------- props ----------------
const lathe = (pts: number[][], seg = 40) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
/** the hero boot: tan gum-rubber sole (bottom at y = 0, toe toward +z), glossy black rubber upper. Slits are separate
 *  meshes on the bottom face, revealed left -> right as they are cut. */
const SOLE_L = .29, SOLE_D = .024;
const halfW = (z: number) => { const k = (z + SOLE_L / 2) / SOLE_L;       // 0 heel .. 1 toe
  return k < .05 ? .03 + .3 * k : k < .3 ? .045 : k < .45 ? lerp(.045, .039, (k - .3) / .15) : k < .75 ? lerp(.039, .056, (k - .45) / .3) : k < .95 ? .056 - .01 * ((k - .75) / .2) : .046 * Math.sqrt(Math.max(0, (1 - k) / .05)); };
const soleShape = (s = 1) => { const sh = new THREE.Shape(), N = 40; const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= N; i++) { const z = -SOLE_L / 2 + SOLE_L * i / N; pts.push(new THREE.Vector2(halfW(z) * s, z * s)); }
  for (let i = N; i >= 0; i--) { const z = -SOLE_L / 2 + SOLE_L * i / N; pts.push(new THREE.Vector2(-halfW(z) * s, z * s)); }
  sh.setFromPoints(pts); return sh; };
export const SLIT_Z = Array.from({length: 9}, (_, i) => lerp(-.105, .118, i / 8));
const makeBoot = () => {
  const g = new THREE.Group();
  const gum = new THREE.MeshPhysicalMaterial({map: rubberTex(), color: '#ffffff', roughness: .55, clearcoat: .3, clearcoatRoughness: .4});
  const blk = new THREE.MeshPhysicalMaterial({color: '#111214', roughness: .32, metalness: 0, clearcoat: 1, clearcoatRoughness: .12});
  const sg = new THREE.ExtrudeGeometry(soleShape(), {depth: SOLE_D, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 3, curveSegments: 8});
  sg.rotateX(Math.PI / 2); sg.translate(0, SOLE_D + .004, 0);   // shape y -> +z (toe), extrusion -> down; bottom at y = 0
  const sole = new THREE.Mesh(sg, gum); g.add(sole);
  // the welt line + the upper: a foot (toe box) and a shaft
  const fg = new THREE.ExtrudeGeometry(soleShape(.93), {depth: .085, bevelEnabled: true, bevelThickness: .03, bevelSize: .02, bevelSegments: 5, curveSegments: 10});
  fg.rotateX(Math.PI / 2); fg.translate(0, SOLE_D + .085 + .02, 0); const foot = new THREE.Mesh(fg, blk); g.add(foot);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.058, .062, .27, 28, 1, true), blk); shaft.scale.set(.92, 1, 1.12); shaft.position.set(0, SOLE_D + .21, -.075); g.add(shaft);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.058, .006, 8, 28), blk); rim.rotation.x = Math.PI / 2; rim.scale.set(.92, 1.12, 1); rim.position.set(0, SOLE_D + .345, -.075); g.add(rim);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(.056, 24), new THREE.MeshStandardMaterial({color: '#2a1e18', roughness: .9})); inner.rotation.x = -Math.PI / 2; inner.scale.set(.92, 1.12, 1); inner.position.set(0, SOLE_D + .335, -.075); g.add(inner);
  const heel = new THREE.Mesh(new THREE.BoxGeometry(.075, .008, .07), gum); heel.position.set(0, .002, -.1); g.add(heel);
  // slits: a dark cut with a lighter lip; scale.x = the cut length so far
  const slitM = new THREE.MeshBasicMaterial({color: '#1d130b'}), lipM = new THREE.MeshStandardMaterial({color: '#e2ad72', roughness: .6});
  const slits = SLIT_Z.map((z, i) => { const s = new THREE.Group(); const cut = new THREE.Mesh(new THREE.BoxGeometry(1, .006, .0032), slitM); cut.position.set(.5, 0, 0); s.add(cut);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(1, .0015, .0016), lipM); lip.position.set(.5, -.0005, .0026); s.add(lip);
    s.position.set(-halfW(z) + .003, -.0016, z); s.rotation.y = (i % 2 ? 1 : -1) * .06; s.scale.x = 0; g.add(s); return s; });
  return {g, slits};
};
/** a sailor's knife: steel blade (tip at the origin, along +x), wooden handle */
const makeKnife = () => { const g = new THREE.Group();
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.05, .016, .1, .018); sh.lineTo(.1, -.006); sh.quadraticCurveTo(.05, -.006, 0, 0);
  const bl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth: .002, bevelEnabled: false}), new THREE.MeshStandardMaterial({color: '#d7dbe0', metalness: .9, roughness: .22})); bl.position.z = -.001; g.add(bl);
  const hd = new THREE.Mesh(new THREE.BoxGeometry(.1, .022, .016), new THREE.MeshStandardMaterial({map: woodTex('#6a3f22'), roughness: .6})); hd.position.set(.152, .006, 0); g.add(hd);
  const bol = new THREE.Mesh(new THREE.BoxGeometry(.008, .028, .02), new THREE.MeshStandardMaterial({color: '#b8904a', metalness: .8, roughness: .3})); bol.position.set(.102, .006, 0); g.add(bol);
  return g; };
/** a car tire with a modern tread: blocks with thin zig-zag sipes (the payoff). Axis along x, radius ~.33 m */
const makeTire = () => { const g = new THREE.Group(), R = .33, Wd = .21;
  const rub = new THREE.MeshStandardMaterial({color: '#1b1b1d', roughness: .55, metalness: 0});
  const side = new THREE.Mesh(lathe([[.2, -Wd / 2], [.29, -Wd / 2 - .012], [R - .02, -Wd / 2 + .005], [R - .025, Wd / 2 - .005], [.29, Wd / 2 + .012], [.2, Wd / 2]], 64), rub); side.rotation.z = Math.PI / 2; g.add(side);
  // tread blocks: 3 ribs x 40 around, each with a sipe cut
  const blockG = new THREE.BoxGeometry(.055, .016, .042), sipeG = new THREE.BoxGeometry(.05, .004, .0028);
  const sipeM = new THREE.MeshBasicMaterial({color: '#050506'});
  for (let i = 0; i < 40; i++) for (let j = -1; j <= 1; j++) { const a = (i + (j === 0 ? .5 : 0)) / 40 * Math.PI * 2;
    const b = new THREE.Group(); b.position.set(j * .066, Math.cos(a) * (R - .014), Math.sin(a) * (R - .014)); b.rotation.x = a - Math.PI / 2 + Math.PI / 2; b.lookAt(V(j * .066, 0, 0)); b.rotateX(Math.PI / 2);
    const blk = new THREE.Mesh(blockG, rub); b.add(blk);
    for (const dz of [-.008, .009]) { const sp = new THREE.Mesh(sipeG, sipeM); sp.position.set(0, .007, dz); sp.rotation.y = (j + (dz > 0 ? 1 : 0)) % 2 ? .12 : -.12; b.add(sp); }
    g.add(b); }
  const rim = new THREE.Mesh(lathe([[0, -.09], [.2, -.09], [.205, -.07], [.2, .085], [.15, .1], [0, .1]], 48), new THREE.MeshStandardMaterial({color: '#b9bec4', metalness: .85, roughness: .28})); rim.rotation.z = Math.PI / 2; g.add(rim);
  for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.012, .16, .035), new THREE.MeshStandardMaterial({color: '#a7acb3', metalness: .85, roughness: .3})); sp.position.set(.1, .08, 0); const h = new THREE.Group(); h.add(sp); h.rotation.x = i * Math.PI * 2 / 5; g.add(h); }
  return g; };

// ---------------- cast ----------------
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; cur?: Expr; from?: Expr; at: number};
const blinkAt = (t: number) => (t % 3.4) < .12;
const act = (a: Actor, t: number, expr: Expr, opts: Partial<FrontOpts> = {}) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .08 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, costume: a.c, ...opts, look})); };
type ArmFn = NonNullable<FrontOpts['armPose']>;
type P2 = [number, number];
const hipsOn: ArmFn = (side, S, g) => [S, [S[0] + side * 34 * g.u, S[1] + .3 * g.HH], [g.tcx + side * 30 * g.u, g.torsoBot - 6 * g.u]];
const laughArms = (t: number): ArmFn => (side, S, g) => side === -1 ? [S, [S[0] - 26 * g.u, S[1] + .32 * g.HH], [g.tcx - 8 * g.u, g.torsoBot - (10 + 6 * Math.sin(t * 14)) * g.u]]
  : [S, [S[0] + 30 * g.u, S[1] + .1 * g.HH], [S[0] + 42 * g.u, S[1] - (.12 + .04 * Math.sin(t * 14)) * g.HH]];
const pointAt = (dir: 1 | -1, t: number): ArmFn => (side, S, g) => side === dir ? [S, [S[0] + side * 40 * g.u, S[1] + .02 * g.HH], [S[0] + side * 82 * g.u, S[1] + (.05 + .03 * Math.sin(t * 12)) * g.HH]] : [S, [S[0] + side * 24 * g.u, S[1] + .34 * g.HH], [g.tcx + side * 14 * g.u, g.torsoBot - 4 * g.u]];
/** both hands up on a rope at design point R (in the card's design units) */
const onRope = (R: P2): ArmFn => (side, S, g) => { const H: P2 = [R[0] + side * 6 * g.u, R[1] + (side > 0 ? 18 : -6) * g.u]; return [S, [(S[0] + H[0]) / 2 + side * 14 * g.u, (S[1] + H[1]) / 2 + 6 * g.u], H]; };
const balance = (t: number): ArmFn => (side, S, g) => { const k = Math.sin(t * 5 + side); return [S, [S[0] + side * 42 * g.u, S[1] + (.02 + .08 * k) * g.HH], [S[0] + side * 78 * g.u, S[1] + (-.08 + .14 * k) * g.HH]]; };
const flail = (t: number): ArmFn => (side, S, g) => { const k = Math.sin(t * 20 + side); return [S, [S[0] + side * 40 * g.u, S[1] - (.1 + .2 * k) * g.HH], [S[0] + side * 70 * g.u, S[1] - (.4 + .3 * k) * g.HH]]; };
/** the held boot + knife (L01-L04): written by the sailor's armPose, read by the 3D props */
const HOLD = {bd: [300, 600] as P2, mPerU: .002, tip: [0, 0, 0] as number[]};
/** knife tip in boot-sole coordinates (x across the sole, z along it, lift) at time t */
const cutAt = (t: number) => {
  const span = T.soles + .05 - (-.25), dur = span / SLIT_Z.length, k = (t + .25) / dur, i = Math.floor(k), f = k - i;
  const done = SLIT_Z.map((_, j) => j < i ? 1 : j > i ? 0 : clamp01(f / .78));
  if (i >= SLIT_Z.length) { const z = SLIT_Z[SLIT_Z.length - 1]; return {x: halfW(z) * .6, z: z + .03, lift: .03, done: SLIT_Z.map(() => 1), cutting: false}; }
  const z = SLIT_Z[Math.max(0, i)], hw = halfW(z) - .004;
  if (f < .78) return {x: lerp(-hw, hw, smooth(f / .78)), z, lift: 0, done, cutting: true};
  const zn = SLIT_Z[Math.min(SLIT_Z.length - 1, i + 1)], r = smooth((f - .78) / .22);
  return {x: lerp(hw, -(halfW(zn) - .004), r), z: lerp(z, zn, r), lift: .02 * Math.sin(Math.PI * r), done, cutting: false}; };
const holdBoot = (t: number): ArmFn => (side, S, g) => {
  const bd: P2 = [g.tcx - 4 * g.u, g.torsoBot - .62 * (g.torsoBot - g.chin)]; HOLD.bd = bd; const m = HOLD.mPerU;
  if (side === -1) return [S, [S[0] - 22 * g.u, S[1] + .4 * g.HH], [bd[0] - .03 / m, bd[1] + .13 / m]];          // holding the heel
  const c = cutAt(t), tip: P2 = [bd[0] + c.x / m, bd[1] - c.z / m];
  return [S, [S[0] + 30 * g.u, S[1] + .36 * g.HH], [tip[0] + .15 / m, tip[1] + .004 / m]]; };
/** reach to a design point (the collar) */
const grab = (H: P2, k: number): ArmFn => (side, S, g) => side === -1 ? [S, [lerp(S[0] - 20 * g.u, (S[0] + H[0]) / 2, k), lerp(S[1] + .34 * g.HH, (S[1] + H[1]) / 2 - 10 * g.u, k)], [lerp(S[0] - 26 * g.u, H[0], k), lerp(S[1] + .62 * g.HH, H[1], k)]]
  : [S, [S[0] + 34 * g.u, S[1] + .12 * g.HH], [S[0] + 60 * g.u, S[1] + .05 * g.HH]];

// ---------------- world ----------------
type World = {scene: THREE.Scene; rig: Rig; ship: THREE.Group; sky: THREE.Mesh; skyU: Record<string, THREE.IUniform>; sea: THREE.Mesh; seaU: Record<string, THREE.IUniform>;
  sailor: Actor; mate: Actor; crew: Actor[]; boot: ReturnType<typeof makeBoot>; knife: THREE.Group; rain: THREE.InstancedMesh; bolts: {t: number; b: ReturnType<typeof makeBolt>}[];
  lantern: THREE.PointLight; lampGlass: THREE.MeshBasicMaterial; norm: Sprites; add: Sprites; crates: THREE.Object3D[]; street: THREE.Group; tire: THREE.Group; oldBoot: ReturnType<typeof makeBoot>; streetL: THREE.SpotLight; ropes: THREE.Vector3[][]};

const buildWorld = (renderer: THREE.WebGLRenderer, env: THREE.DataTexture, LIB: Record<string, THREE.Object3D>, atlas: THREE.Texture): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env, {night: true}); scene.fog = null;
  const ship = new THREE.Group(); scene.add(ship);
  const lib = (parent: THREE.Object3D, id: string, x: number, y: number, z: number, ry = 0, s = 1) => { if (!LIB[id]) return null; const o = place(LIB, id, x, y, z, ry, s); parent.add(o); return o; };
  // ---- sky + sea ----
  const skyU: Record<string, THREE.IUniform> = {flash: {value: 0}, time: {value: 0}, storm: {value: 0}, fdir: {value: V(0, 1, 0)}};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({uniforms: skyU, vertexShader: STORM_VS, fragmentShader: STORM_FS, side: THREE.BackSide, depthWrite: false}));
  sky.renderOrder = -2; sky.frustumCulled = false; sky.layers.set(NOINK); scene.add(sky);
  const seaU: Record<string, THREE.IUniform> = {flash: {value: 0}, time: {value: 0}, storm: {value: 0}, camP: {value: V(0, 0, 0)}, lampP: {value: V(0, 0, 0)}};
  const seaG = new THREE.PlaneGeometry(560, 560, 280, 280); seaG.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(seaG, new THREE.ShaderMaterial({uniforms: seaU, vertexShader: SEA_VS, fragmentShader: SEA_FS})); sea.position.y = WATER_Y; sea.frustumCulled = false; sea.layers.set(NOINK); scene.add(sea);
  // ---- the deck ----
  const dc = plankTex('col'), db = plankTex('bump'), dr = plankTex('rough'); for (const t of [dc, db, dr]) t.repeat.set(2 * BEAM / 1.2, (DECK_Z1 - DECK_Z0) / 2.4);
  const deckM = new THREE.MeshPhysicalMaterial({map: dc, bumpMap: db, bumpScale: 1.2, roughnessMap: dr, roughness: .55, clearcoat: 1, clearcoatRoughness: .06, color: '#c8c0b8'});
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(2 * BEAM, DECK_Z1 - DECK_Z0), deckM); deck.rotation.x = -Math.PI / 2; deck.position.z = (DECK_Z0 + DECK_Z1) / 2; deck.receiveShadow = true; ship.add(deck);
  // bulwarks (inside face + cap rail + stanchions) and the hull outside, down into the sea
  const bwc = paintTex('#2f4a3c'), bwb = paintTex('#2f4a3c', true); bwc.repeat.set(6, 1); bwb.repeat.set(6, 1);
  const bwM = new THREE.MeshStandardMaterial({map: bwc, bumpMap: bwb, bumpScale: .6, roughness: .35, metalness: .05});
  const hullC = paintTex('#1c2a24'); hullC.repeat.set(8, 2); const hullM = new THREE.MeshStandardMaterial({map: hullC, roughness: .3});
  const capM = new THREE.MeshPhysicalMaterial({map: woodTex('#7a5232'), roughness: .35, clearcoat: .8});
  const L = DECK_Z1 - DECK_Z0, zc = (DECK_Z0 + DECK_Z1) / 2;
  for (const s of [-1, 1]) {
    const inner = new THREE.Mesh(new THREE.BoxGeometry(.08, RAIL_H - .06, L), bwM); inner.position.set(s * (BEAM + .04), (RAIL_H - .06) / 2, zc); ship.add(inner);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(.2, .07, L + .1), capM); cap.position.set(s * (BEAM + .06), RAIL_H - .03, zc); ship.add(cap);
    const hull = new THREE.Mesh(new THREE.PlaneGeometry(L, RAIL_H + 2.6), hullM); hull.rotation.y = s * Math.PI / 2; hull.position.set(s * (BEAM + .16), RAIL_H - (RAIL_H + 2.6) / 2, zc); ship.add(hull);
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(L, .14), new THREE.MeshStandardMaterial({color: '#a8342a', roughness: .4})); stripe.rotation.y = s * Math.PI / 2; stripe.position.set(s * (BEAM + .165), -.25, zc); ship.add(stripe);
    for (let z = DECK_Z0 + .3; z < DECK_Z1; z += 1.1) { const st = new THREE.Mesh(new THREE.BoxGeometry(.1, RAIL_H - .07, .1), capM); st.position.set(s * (BEAM - .02), (RAIL_H - .07) / 2, z); ship.add(st); }
    // scuppers: dark slots at deck level where the water runs out
    for (let z = DECK_Z0 + .8; z < DECK_Z1; z += 2.2) { const sc = new THREE.Mesh(new THREE.PlaneGeometry(.3, .06), new THREE.MeshBasicMaterial({color: '#050605'})); sc.rotation.y = -s * Math.PI / 2; sc.position.set(s * (BEAM - .001), .04, z); ship.add(sc); }
  }
  // stern rail behind the camera's start (z = DECK_Z1)
  { const sb = new THREE.Mesh(new THREE.BoxGeometry(2 * BEAM + .2, RAIL_H, .08), bwM); sb.position.set(0, RAIL_H / 2, DECK_Z1); ship.add(sb);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2 * BEAM + .3, .07, .2), capM); cap.position.set(0, RAIL_H - .03, DECK_Z1); ship.add(cap); }
  // wheelhouse forward (z -9.2 .. -6.6) with warm lit windows and a door
  const whM = new THREE.MeshStandardMaterial({map: paintTex('#d9d2c2'), roughness: .45});
  const wh = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.3, 2.6), whM); wh.position.set(0, 1.15, -7.9); ship.add(wh);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.3, .12, 2.9), new THREE.MeshStandardMaterial({color: '#3a3f44', roughness: .35})); roof.position.set(0, 2.36, -7.9); ship.add(roof);
  const winM = new THREE.MeshBasicMaterial({color: '#ffc979', toneMapped: false});
  for (const x of [-1.0, 0, 1.0]) { const wn = new THREE.Mesh(new THREE.PlaneGeometry(.62, .5), winM); wn.position.set(x, 1.7, -6.59); ship.add(wn);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(.7, .58, .04), new THREE.MeshStandardMaterial({color: '#2a2e33', roughness: .4})); fr.position.set(x, 1.7, -6.61); ship.add(fr); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(.7, 1.7, .05), new THREE.MeshStandardMaterial({color: '#3c5a4c', roughness: .4})); door.position.set(1.05, .85, -6.58); ship.add(door);
  const whL = new THREE.PointLight('#ffbf70', 4, 6, 1.6); whL.position.set(0, 1.6, -6.0); ship.add(whL);
  // mast + boom + shrouds + the lantern
  const mastM = new THREE.MeshStandardMaterial({map: woodTex('#9a6c40'), roughness: .5});
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, MAST_H, 18), mastM); mast.position.set(MAST.x, MAST_H / 2, MAST.z); ship.add(mast);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, 4.2, 12), mastM); boom.rotation.x = Math.PI / 2 - .12; boom.position.set(0, 3.0, MAST.z + 2.0); ship.add(boom);
  const ropeM = new THREE.MeshStandardMaterial({color: '#b49a72', roughness: .8});
  const ropes: THREE.Vector3[][] = [];
  const line = (a: THREE.Vector3, b: THREE.Vector3, r = .012) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6), ropeM); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); ship.add(m); };
  const top = V(MAST.x, MAST_H - .3, MAST.z);
  for (const s of [-1, 1]) for (const dz of [-1.0, .65]) { const b = V(s * (BEAM + .05), RAIL_H, MAST.z + dz); line(top, b); ropes.push([top, b]); }
  line(top, V(0, RAIL_H, DECK_Z1)); line(top, V(0, 2.4, -6.6));
  const lampP = V(MAST.x + .18, 2.55, MAST.z + .14);
  const lampGlass = new THREE.MeshBasicMaterial({color: '#ffd59a', toneMapped: false});
  const lg = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, .18, 16), lampGlass); lg.position.copy(lampP); ship.add(lg);
  const lcap = new THREE.Mesh(new THREE.ConeGeometry(.1, .08, 16), new THREE.MeshStandardMaterial({color: '#2a2a2a', metalness: .6, roughness: .4})); lcap.position.copy(lampP).add(V(0, .13, 0)); ship.add(lcap);
  const lantern = new THREE.PointLight('#ffb866', 9, 9, 1.5); lantern.position.copy(lampP).add(V(0, -.05, .08)); lantern.castShadow = true; lantern.shadow.mapSize.set(2048, 2048); lantern.shadow.bias = -.002; lantern.shadow.radius = 5; ship.add(lantern);
  // hatch cover amidships, winch, bollards, life ring, nets, crates, barrels, rope coils, fish boxes
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(1.2, .32, 1.2), new THREE.MeshStandardMaterial({map: woodTex('#6e4a2c'), roughness: .45})); hatch.position.set(.5, .16, -.4); ship.add(hatch);
  const tarp = new THREE.Mesh(new THREE.BoxGeometry(1.26, .03, 1.26), new THREE.MeshPhysicalMaterial({color: '#3d5a6e', roughness: .4, clearcoat: .7})); tarp.position.set(.5, .33, -.4); ship.add(tarp);
  const winch = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .55, 18), new THREE.MeshStandardMaterial({color: '#8a2c24', metalness: .4, roughness: .45})); winch.rotation.z = Math.PI / 2; winch.position.set(.0, .35, -5.4); ship.add(winch);
  for (const [x, z] of [[-2.15, .6], [2.15, -5.2], [-2.15, -5.6], [2.15, 2.6]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.1, .12, .32, 14), new THREE.MeshStandardMaterial({color: '#2b2b2e', metalness: .5, roughness: .4})); b.position.set(x, .16, z); ship.add(b); }
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(.3, .06, 10, 28), new THREE.MeshStandardMaterial({color: '#e8e2d6', roughness: .5})); ring.position.set(BEAM - .02, .62, 1.4); ring.rotation.y = Math.PI / 2; ship.add(ring);
    for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.TorusGeometry(.3, .062, 10, 6, Math.PI / 4), new THREE.MeshStandardMaterial({color: '#c83a2c', roughness: .5})); st.position.copy(ring.position); st.rotation.set(0, Math.PI / 2, i * Math.PI / 2 + Math.PI / 8); ship.add(st); } }
  const crates: THREE.Object3D[] = [];
  // his seat: a low fish box right behind the card
  { const seat = new THREE.Mesh(new THREE.BoxGeometry(.56, .2, .42), new THREE.MeshStandardMaterial({map: woodTex('#7a5a3a'), roughness: .6})); seat.position.set(SAIL_SIT.x, .1, SAIL_SIT.z - .2); seat.rotation.y = .1; ship.add(seat); crates.push(seat); }
  for (const [id, x, z, ry, s] of [['fantasy/crate-wooden', -2.0, 3.75, .4, .7], ['fantasy/crate-wooden', -1.35, 3.85, -.2, .6], ['pirate/prop-barrel', -1.9, 1.55, 0, .9], ['pirate/prop-barrel', -1.65, 2.05, 1, .85],
    ['fantasy/barrel', 1.95, -5.8, 0, .7], ['fantasy/crate-metal', -1.9, -6.0, .3, .6], ['fantasy/rope-1', -2.0, -1.0, 0, .9], ['fantasy/rope-2', 2.0, -.6, 1, .9], ['fantasy/bucket-wooden-1', .2, 1.0, 0, .7],
    ['pirate/prop-bucket-fishes', -1.1, 2.6, .5, .8], ['fantasy/rope-3', .4, -5.0, 0, .9]] as [string, number, number, number, number][]) { const o = lib(ship, id, x, 0, z, ry, s); if (o && /crate|barrel/.test(id)) crates.push(o); }
  // a fishing net heap + fish boxes (simple shapes)
  for (let i = 0; i < 3; i++) { const fb = new THREE.Mesh(new THREE.BoxGeometry(.6, .22, .4), new THREE.MeshStandardMaterial({color: ['#3a78a8', '#c8a23a', '#3a78a8'][i], roughness: .5})); fb.position.set(-1.8 + .05 * i, .11 + .22 * i, 3.1 - .1 * i); fb.rotation.y = .1 * i; ship.add(fb); }
  { const net = new THREE.Mesh(new THREE.SphereGeometry(.55, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({color: '#5a4a3a', roughness: .95, wireframe: false})); net.scale.set(1.2, .3, .9); net.position.set(-.8, 0, -5.9); ship.add(net); }
  // his hurricane lamp on the deck in front of him: the key light on his face and the sole he is cutting
  const WL = V(.3, 0, 1.3), lampM = new THREE.MeshStandardMaterial({color: '#2b2d30', metalness: .7, roughness: .35});
  { const base = new THREE.Mesh(new THREE.CylinderGeometry(.07, .075, .05, 20), lampM); base.position.set(WL.x, .025, WL.z); ship.add(base);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(.06, 20, 14), new THREE.MeshBasicMaterial({color: '#ffcf8a', toneMapped: false})); gl.scale.set(1, 1.25, 1); gl.position.set(WL.x, .13, WL.z); ship.add(gl);
    for (const a of [0, 1.57, 3.14, 4.71]) { const wr = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .16, 5), lampM); wr.position.set(WL.x + .065 * Math.cos(a), .13, WL.z + .065 * Math.sin(a)); ship.add(wr); }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(.075, .06, 20), lampM); cap.position.set(WL.x, .24, WL.z); ship.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.05, .005, 6, 20, Math.PI), lampM); ring.position.set(WL.x, .29, WL.z); ship.add(ring); }
  const workL = new THREE.PointLight('#ffb35c', 3.2, 3.5, 1.6); workL.position.set(WL.x, .16, WL.z + .05); ship.add(workL); workL.name = 'workL';
  // ---- the hero boot (held), the knife ----
  const boot = makeBoot(); scene.add(boot.g);
  const knife = makeKnife(); scene.add(knife);
  // ---- lights: storm night. A cold moon rim from behind, the lantern is the key, the wheelhouse glow ----
  rig.sun.position.set(-6, 9, -12); rig.sun.intensity = .7; rig.sun.color.set('#8aa2e0'); rig.hemi.intensity = .45; rig.hemi.color.set('#8090c0'); rig.hemi.groundColor.set('#2a2622'); rig.fill.intensity = .25; scene.environmentIntensity = .25;
  // ---- particles + rain ----
  const norm = makeSprites(atlas, 2400, false, 5), add = makeSprites(atlas, 1500, true, 6); scene.add(norm.mesh, add.mesh);
  const rg = new THREE.PlaneGeometry(.007, .38); const rain = new THREE.InstancedMesh(rg, new THREE.MeshBasicMaterial({color: '#cfdcf2', transparent: true, opacity: .3, depthWrite: false, toneMapped: false}), RAIN);
  rain.layers.set(NOINK); rain.frustumCulled = false; scene.add(rain);
  const bolts = STRIKES().map((t, i) => { const b = makeBolt(7 + i * 13, V([-60, 70, -30][i], -2, [-140, -170, -120][i])); scene.add(b.g); return {t, b}; });
  // ---- the street (L11) ----
  const street = new THREE.Group(); street.position.copy(STREET); scene.add(street);
  { const ac = asphaltTex('col'), ar = asphaltTex('rough'); ac.repeat.set(4, 4); ar.repeat.set(4, 4);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshPhysicalMaterial({map: ac, roughnessMap: ar, roughness: .7, clearcoat: 1, clearcoatRoughness: .05, color: '#ffffff'})); road.rotation.x = -Math.PI / 2; road.receiveShadow = true; street.add(road);
    for (let z = -10; z < 10; z += 3) { const dash = new THREE.Mesh(new THREE.PlaneGeometry(.12, 1.6), new THREE.MeshStandardMaterial({color: '#e8e0c8', roughness: .4})); dash.rotation.x = -Math.PI / 2; dash.position.set(-2.4, .003, z); street.add(dash); }
    const curb = new THREE.Mesh(new THREE.BoxGeometry(.18, .14, 24), new THREE.MeshStandardMaterial({color: '#9a9690', roughness: .7})); curb.position.set(2.0, .07, 0); street.add(curb);
    const walk = new THREE.Mesh(new THREE.BoxGeometry(3, .14, 24), new THREE.MeshPhysicalMaterial({color: '#77736c', roughness: .5, clearcoat: .6})); walk.position.set(3.59, .07, 0); street.add(walk);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 4.5, 12), new THREE.MeshStandardMaterial({color: '#2c2f33', metalness: .6, roughness: .4})); pole.position.set(2.6, 2.25, -2.2); street.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, .08, .08), pole.material); arm.position.set(2.05, 4.45, -2.2); street.add(arm);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.4, .1, .22), new THREE.MeshBasicMaterial({color: '#ffe0a8', toneMapped: false})); head.position.set(1.5, 4.38, -2.2); street.add(head);
    // houses across the sidewalk: dark shapes with a few lit windows
    for (let i = 0; i < 4; i++) { const hb = new THREE.Mesh(new THREE.BoxGeometry(4.5, 4 + 2 * rnd(i, 1), 4), new THREE.MeshStandardMaterial({color: ['#4a3c34', '#38404a', '#4a4438', '#3a3230'][i], roughness: .8})); hb.position.set(7.5, 2.5, -9 + i * 5); street.add(hb);
      for (let k = 0; k < 2; k++) { const wn = new THREE.Mesh(new THREE.PlaneGeometry(.8, .9), new THREE.MeshBasicMaterial({color: rnd(i * 2 + k, 3) > .4 ? '#ffcf86' : '#20242c', toneMapped: false})); wn.rotation.y = -Math.PI / 2; wn.position.set(5.24, 1.6 + 1.6 * k, -9 + i * 5 + (k ? .8 : -.8)); street.add(wn); } } }
  const streetL = new THREE.SpotLight('#ffd8a0', 0, 14, .9, .5, 1.4); streetL.position.set(1.5, 4.3, -2.2); streetL.target.position.set(1.9, 0, 1.8); streetL.castShadow = true; streetL.shadow.mapSize.set(1024, 1024); street.add(streetL, streetL.target);
  const car = lib(street, 'cars/normalcar1', .95, 0, .4, 0, 1);
  const tire = makeTire();
  if (car) { const wheel = car.getObjectByName('NormalCar1_FrontLeftWheel_Cube.007') ?? car.children.find(c => /FrontLeft/.test(c.name)); scene.updateMatrixWorld(true);
    if (wheel) { const b = new THREE.Box3().setFromObject(wheel), c = b.getCenter(V(0, 0, 0)), sz = b.getSize(V(0, 0, 0)); wheel.visible = false; const sc = sz.y / .66;
      tire.scale.setScalar(sc); street.worldToLocal(c); tire.position.copy(c); } }
  else tire.position.set(1.0, .33, 1.2);
  tire.rotation.y = .45; street.add(tire);
  { const kick = new THREE.PointLight('#ffd6a0', 2.5, 3.2, 1.6); kick.position.set(2.7, .7, 2.7); street.add(kick); }
  const oldBoot = makeBoot(); street.add(oldBoot.g); oldBoot.g.position.set(1.62, .14, 1.35); oldBoot.g.rotation.set(0, -.5, 0);
  oldBoot.slits.forEach((s, i) => { s.scale.x = 2 * halfW(SLIT_Z[i]) - .006; });
  // the boot on the curb lies on its side so the slit sole faces the camera
  oldBoot.g.rotation.set(0, -.9, Math.PI / 2 - .15); oldBoot.g.position.set(2.45, .14 + .058, 2.1);
  // ---- cast ----
  const mk = (p: THREE.Vector3, o: Outfit, c: Costume, seed: number, h = 1.75): Actor => { const k = new Card(h, 1.2); k.light(); k.mesh.position.copy(p); ship.add(k.mesh); return {k, o, c, seed, at: -9}; };
  const sailor = mk(SAIL_SIT, SAILOR, SAILOR_C, 7, 1.78), mate = mk(MATE0, MATE, MATE_C, 13, 1.72), crew = CREW0.map((p, i) => mk(p, CREW[i], CREW_C[i], 21 + i * 5, i ? 1.7 : 1.8));
  for (const a of [sailor, mate, ...crew]) { act(a, 0, 'neutral'); a.cur = undefined; a.from = undefined; }
  HOLD.mPerU = sailor.k.mesh.scale.y / 1000;
  act(sailor, 0, 'neutral', {mode: 'sit', armPose: holdBoot(0), armFront: true}); sailor.cur = undefined; sailor.from = undefined;
  BOOT_L.set(SAIL_SIT.x + (HOLD.bd[0] - 300) * HOLD.mPerU, (975 - HOLD.bd[1]) * HOLD.mPerU, SAIL_SIT.z + .14);
  // degenerate triangles (the sole's pointed toe, lathe axes) give NaN / zero normals -> NaN pixels -> the blur passes black out the frame
  const fixed = new Set<THREE.BufferGeometry>();
  scene.traverse(o => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; const n = g?.attributes?.normal; if (!g || !n || fixed.has(g)) return; fixed.add(g);
    for (let k = 0; k < n.count; k++) { const x = n.getX(k), y = n.getY(k), z = n.getZ(k); if (!Number.isFinite(x + y + z) || x * x + y * y + z * z < 1e-8) n.setXYZ(k, 0, 1, 0); }
    n.needsUpdate = true; });
  scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.layers.isEnabled(NOINK) && !(m.material instanceof THREE.ShaderMaterial) && !o.userData.card && !(m.material as THREE.Material).transparent) { m.castShadow = m !== deck; m.receiveShadow = true; } });
  return {scene, rig, ship, sky, skyU, sea, seaU, sailor, mate, crew, boot, knife, rain, bolts, lantern, lampGlass, norm, add, crates, street, tire, oldBoot, streetL, ropes};
};
const RAIN = 2200;

// ---------------- per frame ----------------
/** card point (design units) -> world */
const cardPt = (m: THREE.Object3D, x: number, y: number, fwd = .02) => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize(), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  const wp = V(0, 0, 0); m.getWorldPosition(wp);
  return {p: wp.addScaledVector(R, (x - 300) / 600 * sc.x).addScaledVector(U, (975 - y) / 1000 * sc.y).addScaledVector(F, fwd), R, U, F}; };
/** world point -> card design units */
const toDesign = (m: THREE.Object3D, w: THREE.Vector3): P2 => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize();
  const wp = V(0, 0, 0); m.getWorldPosition(wp); const d = w.clone().sub(wp); return [300 + d.dot(R) / sc.x * 600, 975 - d.dot(U) / sc.y * 1000]; };

/** boat pose at t: roll about the waterline, pitch, heave. f scales roll/pitch (the camera rides with only part of it) */
const shipMatrix = (t: number, f = 1) => { const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitchAt(t) * f, 0, rollAt(t) * f));
  const piv = V(0, PIVOT_Y, 0); m.compose(V(0, heaveAt(t) * f, 0).add(piv), q, V(1, 1, 1)); return m.multiply(new THREE.Matrix4().makeTranslation(0, -PIVOT_Y, 0)); };

const setCast = (w: World, t: number) => {
  const st = stormAt(t), {sailor: s, mate: m, crew} = w;
  // ---- positions (boat-local) ----
  const walkK = ss(T.walked - .35, T.it6 + .1, t);
  const sailP = t < T.l5 - .3 ? SAIL_SIT : t < T.walked - .35 ? SAIL_A : SAIL_A.clone().lerp(SAIL_B, walkK);
  s.k.mesh.position.copy(sailP);
  const slideK = ss(T.slid7 - .15, T.rail7 + .1, t);
  const mateP = t < T.l5 - .3 ? MATE0 : t < T.slid7 - .15 ? MATE_S : MATE_S.clone().lerp(MATE_R, slideK);
  m.k.mesh.position.copy(mateP);
  m.k.mesh.userData.roll = t > T.not + .05 && t < T.l8 + 1 ? .6 * ss(T.not + .05, T.slid7, t) * (1 - .45 * ss(T.caught - .2, T.collar, t)) : 0;
  crew.forEach((c, i) => { let p = t < T.l5 - .3 ? CREW0[i] : CREW_S[i];
    if (i === 0 && t > T.deck3 - .4 && t < T.l5 - .3) p = SLIP0.clone().add(V(.5 * ss(T.deck3 - .4, T.slid, t), 0, -.2 * ss(T.deck3 - .4, T.slid, t)));
    c.k.mesh.position.copy(p);
    c.k.mesh.userData.roll = i === 0 && t > T.slid - .05 && t < T.l5 - .3 ? .95 * ss(T.slid - .05, T.slid + .2, t) * (1 - ss(T.day + .3, T.l4 + .2, t)) : 0; });
  w.sailor.k.mesh.userData.roll = 0;
  // crew in the storm lean against the roll a little
  if (st > 0) crew.forEach((c, i) => { c.k.mesh.userData.roll = (c.k.mesh.userData.roll || 0) + .25 * rollAt(t); });
};

const drawCast = (w: World, t: number) => {
  const st = stormAt(t), {sailor: s, mate: m, crew} = w;
  // ---- the sailor ----
  if (t < T.l5 - .3) {
    const ex: Expr = t < T.crew ? 'determined' : t < T.l3 ? 'smug' : 'content';
    act(s, t, ex, {mode: 'sit', armPose: holdBoot(t), armFront: true, look: t < T.crew ? -.35 : .2});
  } else if (t < T.walked - .35) act(s, t, 'determined', {armPose: balance(t * .4), look: -.3});
  else if (t < T.slid7) { const ph = (t - T.walked) * 1.6; act(s, t, 'determined', {mode: 'march', phase: ph, lift: 40, look: -.5}); }
  else { const col = cardPt(m.k.mesh, 300, (HANDS.mate?.chin ?? 380) + 30, .05).p, H = toDesign(s.k.mesh, col);
    const k = ss(T.caught - .3, T.caught + .05, t); act(s, t, t > T.collar ? 'proud' : 'strain', {armPose: grab(H, k), look: -.6}); }
  // ---- the first mate ----
  if (t < T.l5 - .3) act(m, t, t > T.crew - .2 && t < T.l3 + 1 ? 'laugh' : 'mock', {armPose: t > T.crew - .2 && t < T.l3 + 1 ? laughArms(t) : hipsOn, look: .5, talk: t > T.crew && t < T.ruined + .6 ? .5 + .5 * Math.sin(t * 16) : 0});
  else if (t < T.not + .05) act(m, t, t > T.walked ? 'suspicious' : 'worried', {armPose: balance(t), look: -.3});
  else act(m, t, t > T.collar + .2 ? 'sheepish' : 'panic', {mode: t < T.caught ? 'fall' : 'stand', armPose: t < T.caught ? flail(t) : flail(t * .3), look: .3});
  // ---- the crew: laugh (L02), the slip (L03), the ropes (L05+) ----
  crew.forEach((c, i) => {
    if (t < T.l5 - .3) {
      if (i === 0 && t > T.deck3 - .4) { const down = t > T.slid - .05; act(c, t, down ? 'dazed' : 'neutral', down ? {mode: 'fall', armPose: flail(t * .5)} : {mode: 'stroll', phase: (t - T.deck3) * 1.4}); return; }
      act(c, t, t > T.crew - .1 && t < T.l3 + .8 ? 'laugh' : 'grin', {armPose: t > T.crew - .1 && t < T.l3 + .8 ? (i ? pointAt(1, t) : laughArms(t + 1)) : undefined, look: i ? .6 : .3});
    } else {
      // both hands on the nearest shroud at ~1.7 m
      const r = w.ropes[i === 0 ? 3 : 2]; const a = r[0], b = r[1]; const kk = (1.75 - b.y) / (a.y - b.y); const lp = b.clone().lerp(a, kk);
      const wp = w.ship.localToWorld(lp.clone()); const H = toDesign(c.k.mesh, wp);
      act(c, t, st > .5 ? (i ? 'panic' : 'strain') : 'worried', {armPose: onRope(H), look: i ? .5 : -.4});
    } });
};

/** the boot + knife at the sailor's hands (L01-L04) */
const setProps = (w: World, t: number, cam: THREE.Vector3) => {
  const s = w.sailor.k.mesh, holding = t < T.l5 - .3;
  w.boot.g.visible = w.knife.visible = holding;
  if (holding) { const bd = HOLD.bd, F = cardPt(s, bd[0], bd[1], .14); const c = cutAt(t);
    // boot axes: x -> R, -y (sole normal) -> F, z (toe) -> U; sole bottom centre at the design point
    const basis = new THREE.Matrix4().makeBasis(F.R, F.F.clone().negate(), F.U); w.boot.g.quaternion.setFromRotationMatrix(basis); w.boot.g.position.copy(F.p);
    w.boot.slits.forEach((sl, i) => { sl.scale.x = Math.max(.0001, c.done[i] * (2 * halfW(SLIT_Z[i]) - .006)); });
    // knife: tip on the sole at (c.x, c.z), lifted off between slits; blade along +R, flat to the camera
    const tip = F.p.clone().addScaledVector(F.R, c.x).addScaledVector(F.U, c.z).addScaledVector(F.F, .004 + c.lift);
    w.knife.position.copy(tip); w.knife.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.R, F.U, F.F)); w.knife.rotateZ(c.cutting ? -.18 : -.35); }
  // rubber shavings at the knife while cutting
  const norm: Spr[] = [], add: Spr[] = [];
  if (holding && t < T.soles + .2) { const c = cutAt(t); if (c.cutting) { const kp = w.knife.position; for (let i = 0; i < 6; i++) { const ph = (t * 3 + rnd(i, 1)) % 1;
    norm.push({x: kp.x + .02 * ph * (rnd(i, 2) - .5), y: kp.y - .03 * ph * ph, z: kp.z + .02 * ph, s: .006, r: rnd(i, 3) * 6, c: [.8, .55, .32], a: (1 - ph) * .9, f: CELL.dot}); } } }
  // ---- weather ----
  const st = stormAt(t), road = ROAD(t);
  // rain: streaks falling through a box around the camera, slanted by the wind
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(cam.x, cam.z), .1 + .35 * st)), sc = V(1, 1, 1);
  const RN = Math.round(RAIN * (road ? .5 : .45 + .55 * st));
  for (let i = 0; i < RAIN; i++) { if (i >= RN) { m4.makeScale(0, 0, 0); w.rain.setMatrixAt(i, m4); continue; }
    const x = cam.x + (rnd(i, 1) - .5) * 9, z = cam.z + (rnd(i, 2) - .5) * 9 - 2.5, H = 7, y = cam.y + 3.5 - ((t * (10 + 4 * st) + rnd(i, 3) * H) % H);
    m4.compose(V(x + (3.5 - (cam.y + 3.5 - y)) * (.1 + .35 * st), y, z), q, sc); w.rain.setMatrixAt(i, m4); }
  w.rain.instanceMatrix.needsUpdate = true;
  // rain splashes on the deck / street: tiny crowns, each a short pop
  const deckSplash = (n: number, around: THREE.Vector3, toWorld: (p: THREE.Vector3) => THREE.Vector3) => { for (let i = 0; i < n; i++) { const per = .35 + .3 * rnd(i, 5), ph = (t / per + rnd(i, 6)), k = ph - Math.floor(ph), cyc = Math.floor(ph);
    if (k > .3) continue; const lp = V(around.x + (rnd(i * 7 + cyc, 7) - .5) * 4.5, .01, around.z + (rnd(i * 5 + cyc, 8) - .5) * 5);
    if (!road && Math.abs(lp.x) > BEAM - .05) continue; const p = toWorld(lp); const u = k / .3;
    norm.push({x: p.x, y: p.y + .012 * Math.sin(Math.PI * u), z: p.z, s: .02 + .04 * u, r: 0, c: [.8, .85, .95], a: .45 * (1 - u), f: CELL.dot, st: .35}); } };
  const camLocal = road ? w.street.worldToLocal(cam.clone()) : w.ship.worldToLocal(cam.clone());
  const around = V(camLocal.x, 0, camLocal.z - 2);
  deckSplash(road ? 260 : 220 + Math.round(200 * st), around, p => road ? w.street.localToWorld(p) : w.ship.localToWorld(p));
  // spray over the windward rail in the storm (from the sea, blowing across)
  if (st > 0 && !road) for (let i = 0; i < 90; i++) { const per = 1.6 + rnd(i, 1), ph = t / per + rnd(i, 2), k = ph - Math.floor(ph), cyc = Math.floor(ph);
    const z0 = -6 + 9 * rnd(i * 3 + cyc, 3), side = rnd(i * 5 + cyc, 4) > .5 ? 1 : -1;
    const lp = V(side * (BEAM + .3) - side * 2.2 * k, RAIL_H + .2 + 1.4 * Math.sin(Math.PI * Math.min(1, k * 1.2)), z0 - .8 * k); const p = w.ship.localToWorld(lp);
    norm.push({x: p.x, y: p.y, z: p.z, s: .12 + .4 * k, r: rnd(i, 6) * 6 + k, c: [.72, .78, .86], a: st * .22 * Math.sin(Math.PI * k), f: CELL.blob0 + (i % 2)}); }
  // the lantern swings and flickers; its warm halo
  const lamp = w.lantern.getWorldPosition(V(0, 0, 0));
  w.lantern.intensity = road ? 0 : 9 * (.92 + .05 * Math.sin(t * 13) + .03 * Math.sin(t * 29));
  if (!road) add.push({x: lamp.x, y: lamp.y + .05, z: lamp.z, s: .9, r: 0, c: [1, .62, .28], a: .22, f: CELL.dot});
  const wl = w.ship.getObjectByName('workL'); if (wl && !road) { const p = wl.getWorldPosition(V(0, 0, 0)); (wl as THREE.PointLight).intensity = 3.2 * (.94 + .04 * Math.sin(t * 11) + .02 * Math.sin(t * 31)); add.push({x: p.x, y: p.y, z: p.z, s: .35, r: 0, c: [1, .62, .3], a: .25, f: CELL.dot}); }
  if (road) { const sl = w.streetL.getWorldPosition(V(0, 0, 0)); add.push({x: sl.x, y: sl.y, z: sl.z, s: 1.6, r: 0, c: [1, .75, .45], a: .3, f: CELL.dot}); }
  w.norm.set(norm, cam); w.add.set(add, cam);
  // crates creep downhill in the storm
  w.crates.forEach((c, i) => { if (i === 0) return; c.userData.x0 ??= c.position.x; c.position.x = c.userData.x0 - st * .12 * Math.sin((t - T.storm) * 1.25 - .3 - .4) * (1 + .3 * rnd(i, 1)); });
  // the street
  w.streetL.intensity = road ? 40 : 0;
};

const lightning = (w: World, t: number) => {
  const fl = w.bolts.reduce((m, b) => { const v = strikeK(t, b.t); b.b.core.opacity = v; b.b.halo.opacity = .35 * v; b.b.g.visible = v > .01; return Math.max(m, v); }, 0);
  w.skyU.flash.value = fl * .9; w.seaU.flash.value = fl;
  w.rig.sun.intensity = .7 + 6 * fl; w.rig.sun.color.set(fl > .05 ? '#e9ecff' : '#8aa2e0'); w.rig.hemi.intensity = .45 + .9 * fl; w.scene.environmentIntensity = .25 + .3 * fl;
  return fl; };

const keyWorld = (k: Key, t: number) => { if (k.road) return {p: V(k.p[0], k.p[1], k.p[2]).add(STREET), l: V(k.l[0], k.l[1], k.l[2]).add(STREET), fov: k.fov};
  const o = k.boot ? BOOT_L : V(0, 0, 0), m = shipMatrix(t, .6); return {p: V(k.p[0], k.p[1], k.p[2]).add(o).applyMatrix4(m), l: V(k.l[0], k.l[1], k.l[2]).add(o).applyMatrix4(m), fov: k.fov}; };
const cr = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, s: number) => { const s2 = s * s, s3 = s2 * s, L = c.distanceTo(b);
  const m1 = c.clone().sub(a).multiplyScalar(L / Math.max(1e-6, L + b.distanceTo(a))), m2 = d.clone().sub(b).multiplyScalar(L / Math.max(1e-6, L + d.distanceTo(c)));
  return V(0, 0, 0).addScaledVector(b, 2 * s3 - 3 * s2 + 1).addScaledVector(m1, s3 - 2 * s2 + s).addScaledVector(c, -2 * s3 + 3 * s2).addScaledVector(m2, s3 - s2); };
const camAt = (t: number) => {
  const road = ROAD(t), keys = KEYS.filter(k => !!k.road === road);
  const runs: {a: number; b: number}[] = []; { let a = 0; for (let i = 1; i < keys.length; i++) if (!keys[i].thru) { runs.push({a, b: i}); a = i; } }
  const run = runs.find(r => t < keys[r.b].t) ?? runs[runs.length - 1];
  const ta = keys[run.a].t, tb = keys[run.b].t, tau = ta + smooth((t - ta) / (tb - ta)) * (tb - ta);
  let i = run.a; while (i < run.b - 1 && tau >= keys[i + 1].t) i++;
  const s = clamp01((tau - keys[i].t) / (keys[i + 1].t - keys[i].t));
  const g = (j: number) => keyWorld(keys[Math.max(run.a, Math.min(run.b, j))], t);
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
  // the camera's up rides with 60 % of the roll
  const up = road ? V(0, 1, 0) : V(0, 1, 0).applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitchAt(t) * .6, 0, rollAt(t) * .6)));
  return {p: cr(a.p, b.p, c.p, d.p, s), l: cr(a.l, b.l, c.l, d.l, s), fov: lerp(b.fov, c.fov, s), up}; };
// captions: two words at a time
const captionAt = (t: number) => { const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .2); if (idx < 0) return '';
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 2) * 2;
  return W.slice(g, g + 2).filter(w => w.line === W[idx].line).map(w => w.word.replace(/^"|[.,!?:"]+$/g, '').replace(/"/g, '')).join(' ').toUpperCase(); };

const IDS: [string, string][] = [['fantasy/crate-wooden', 'fantasy-props-megakit/crate-wooden'], ['fantasy/crate-metal', 'fantasy-props-megakit/crate-metal'], ['fantasy/barrel', 'fantasy-props-megakit/barrel'],
  ['fantasy/rope-1', 'fantasy-props-megakit/rope-1'], ['fantasy/rope-2', 'fantasy-props-megakit/rope-2'], ['fantasy/rope-3', 'fantasy-props-megakit/rope-3'], ['fantasy/bucket-wooden-1', 'fantasy-props-megakit/bucket-wooden-1'],
  ['pirate/prop-barrel', 'pirate-kit/prop-barrel'], ['pirate/prop-bucket-fishes', 'pirate-kit/prop-bucket-fishes'], ['cars/normalcar1', 'cars/normalcar1']];
let LIB: Record<string, THREE.Object3D> = {};
export type DebugCam = {t: number; p: number[]; l: number[]; fov: number; road?: boolean; nolens?: boolean; probe?: boolean; off?: string[]};
export const BootShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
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
      R.w = buildWorld(R.renderer, st.env, LIB, st.atlas); R.camera = new THREE.PerspectiveCamera(40, width / height, .01, 1500); R.camera.layers.enable(NOINK);
      const {composer, lens} = makePost(R.renderer, R.w.scene, R.camera, width, height); R.composer = composer; R.lens = lens; }
    const w = R.w!, camera = R.camera!;
    // the boat
    const sm = shipMatrix(t); w.ship.matrixAutoUpdate = false; w.ship.matrix.copy(sm); w.ship.matrixWorldNeedsUpdate = true;
    const c = cam && !cam.probe ? {...keyWorld(K(t, cam.p, cam.l, cam.fov, {road: cam.road}), t), up: V(0, 1, 0)} : camAt(t), shake = cam ? 0 : shakeAt(t);
    const dist = c.p.distanceTo(c.l); c.l.add(V(Math.sin(t * 71) * shake * dist, Math.sin(t * 53 + 1) * shake * dist, 0));
    if (cam?.probe) { const el = document.getElementById('probe'); if (el) el.innerText = JSON.stringify({c, boot: BOOT_L}); }
    camera.fov = c.fov; camera.position.copy(c.p); camera.up.copy(c.up); camera.lookAt(c.l); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // sky + sea follow the camera / time
    w.sky.position.copy(c.p); w.skyU.time.value = t; w.skyU.storm.value = stormAt(t); w.seaU.time.value = t; w.seaU.storm.value = stormAt(t); w.seaU.camP.value.copy(c.p);
    w.sea.visible = !ROAD(t);
    setCast(w, t); w.scene.updateMatrixWorld(true); faceCards(w.scene, camera); w.scene.updateMatrixWorld(true);
    drawCast(w, t); w.scene.updateMatrixWorld(true);
    w.seaU.lampP.value.copy(w.lantern.getWorldPosition(V(0, 0, 0)));
    lightning(w, t);
    setProps(w, t, c.p);
    if (cam?.off) { const off = cam.off; w.norm.mesh.visible = !off.includes('norm'); w.add.mesh.visible = !off.includes('add'); w.rain.visible = !off.includes('rain'); w.sky.visible = !off.includes('sky');
      w.scene.traverse(o => { if (o.userData.card) o.visible = !off.includes('cards'); }); if (off.includes('lights')) w.scene.traverse(o => { if ((o as THREE.Light).isLight) (o as THREE.Light).intensity = 0; }); }
    R.lens!.focus = dist; R.lens!.cInf = cam?.nolens ? 0 : dist < .8 ? 7 : 3.0 * (1 - ss(2, 6, dist));
    R.composer!.render();
  }, [frame, width, height, st, cam]);
  const t = frame / FPS, cap = captionAt(t), sc = width / 1080, bp = bpAt(t);
  return <AbsoluteFill style={{background: '#000'}}>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block'}} />
    {cam?.probe && <div id="probe" style={{position: 'absolute', top: 60, left: 20, right: 20, color: '#0f0', fontSize: 40, fontFamily: 'monospace', wordBreak: 'break-all'}} />}
    {bp > .001 && <SoleBlueprint t={t} a={bp} T={T} w={width} h={height} />}
    {cap && <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '29%'}}>
      <div style={{fontFamily: 'LilitaOneLocal, Arial Black, sans-serif', fontSize: 104 * sc, color: '#fff', WebkitTextStroke: `${14 * sc}px #111`, paintOrder: 'stroke fill',
        letterSpacing: 1 * sc, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 ${6 * sc}px 0 rgba(0,0,0,.35)`}}>{cap}</div></AbsoluteFill>}
  </AbsoluteFill>;
};
