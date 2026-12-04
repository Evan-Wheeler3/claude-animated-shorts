// They Bombed A Volcano To Save A Town (script v3, owner-approved 2026-12-04; owner-voice audio approved 2026-12-04).
// ONE continuous world (K28 / STYLE-LOCK 4): Mauna Loa at the origin, Hilo past the channel's lower end, Jaggar's hut on
// the rim, Luke Field off to the south. A keyed camera that keeps moving; places change by carry-through moves, whips and
// three short crossfades (map -> mountain, ash wipe to the airfield, lava tube -> garden hose). The camera never passes
// through a wall: it enters the hut through the open window, the cut-away block slides out of its path, the schoolroom is open.
// Every frame is a pure function of t (the farm renders slices out of order).
// Camera key frames: W world, T town local, H hut local (rotated), F airfield local, P lead plane local (moving), B bomb.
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
import {dress} from './kit/costume';
import {explosion, fire, loadFx, type Fx} from './kit/fx';
import {lightRig, loadCaptionFont, makePost, shadowAll, type Rig} from './kit/world';
import {chalk, GEO, GEOLOGIST, HOSE, HOSEMAN, JAG, JAGGAR, KID, mapHeld, PAT, PATTON, PIL, PILOT, pencil, receiver, soaked, TOWN_COSTUME, townsman} from './cast';
import {burst, makeDust, type Dust, type Puff} from './dust';
import words from '../../voice/words.json';

export const FPS = 30;
export const VB_FRAMES = Math.ceil(57.36 * FPS);
loadCaptionFont(staticFile('lib/fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const ss = (a: number, b: number, t: number) => smooth((t - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const bump = (t: number, a: number, b: number, c: number, d: number) => ss(a, b, t) * (1 - ss(c, d, t));

const IDS = ['mauna-loa', 'hilo-town', 'observatory-hut', 'luke-field', 'biplane-bomber', 'small-props'] as const;
// ---------------- layout ----------------
const TOWN = V(-1332, 0, 45);            // main street along X on the channel's line; the uphill fence (local x 112) sits 20 m below the shield's edge
const FIELD = V(-300, 0, -3600);         // Luke Field, out on the plain south of the mountain
const HUT_YAW = .968;                    // the hut window (local -Z) looks down the slope at the secret spot
const HUT_XZ = [880, 110];
const SPOT = V(720, 425, 0);             // the secret spot (crust over the channel near the top)
const O1 = V(452, 344.5, -33);           // frame-0 target: the open channel further down
const FENCE_X = 112;                     // town-local x of the lava fence

// ---------------- timeline (s) ----------------
const REL0 = 1.3, HIT0 = 2.52;           // L01 bomb released / hits on "bombs"
const T7 = 26.0, REL1 = 28.1, HIT1 = 28.9;   // L07 formation, release on "dropped", hit on "Direct"
const CUT0 = 35.9, HIT2 = 39.25;         // L10 cut-away opens; L11 bomb cracks the roof on "roof"
const NIGHT = (t: number) => bump(t, 32.15, 32.6, 33.05, 33.5);          // L09 "For days": the sky spins day-night-day
const SPIN = (t: number) => .01 * t + 4.2 * smooth((t - 32.1) / 1.4);
const FLASHES: [number, number][] = [[HIT0, 1], [HIT1, .35], [HIT1 + .1, .25], [HIT1 + .2, .25], [HIT2, .3]];   // [time, strength]: L07/L11 hits stay readable
const flashAt = (t: number) => FLASHES.reduce((m, [f, k]) => Math.max(m, t >= f && t < f + .3 ? k * (1 - (t - f) / .3) : 0), 0);
/** lava front of the tongue (town-local x of its nose) */
const frontX = (t: number) => t < 29.5 ? 230 : t < 31.2 ? lerp(124, 113.5, ss(29.5, 31.2, t)) : lerp(113.5, 110.8, ss(31.2, 34.4, t));
const tongueCool = (t: number) => ss(33.7, 34.75, t);

// ---------------- camera keys ----------------
type F = 'W' | 'T' | 'H' | 'F' | 'P' | 'B';
type Key = {t: number; f: F; p: number[]; l: number[]; fov: number; thru?: boolean; lf?: F};
const K = (t: number, f: F, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, f, p, l, fov, ...o});
const S_ = (dx: number, dy: number, dz: number) => [SPOT.x + dx, SPOT.y + dy, SPOT.z + dz];
const KEYS: Key[] = [
  // L01 riding the lead bomber in its dive: the pilot big in frame, the lava river below, the town beyond
  K(0, 'P', [2.3, 4.15, -8.4], [-1.6, 2.7, -5.6], 54),
  K(1.25, 'P', [2.0, 4.0, -8.8], [-2.2, 2.3, -5.2], 52),
  // the bomb drops away: drop with it
  K(1.75, 'B', [9, 11, 2], [-12, -9, -1], 50, {thru: true}),
  K(2.48, 'B', [8, 10, 2], [-10, -9, -1], 48),
  // BOOM: ride the blast up and back to the high wide (the river snaking down at the town)
  K(3.0, 'W', [O1.x + 60, O1.y + 70, O1.z - 80], [O1.x - 30, O1.y, O1.z], 54, {thru: true}),
  K(4.1, 'W', [700, 700, -520], [-700, 60, 20], 48),
  // L02 fly down the lava river to Hilo; land in the street on "town"
  K(5.1, 'W', [60, 380, -260], [-500, 120, 0], 50, {thru: true}),
  K(6.2, 'W', [-700, 150, -150], [-1250, 10, 40], 50, {thru: true}),
  K(7.0, 'T', [120, 18, -30], [0, 4, 4], 50, {thru: true}),
  K(7.7, 'T', [-24, 1.9, 4.5], [20, 4.5, 3], 48),
  K(8.6, 'T', [-23.6, 1.9, 4.4], [20, 4.7, 3], 48),
  // L03 whip up the hill to the hut, in through the open window to Jaggar at the crank phone
  K(9.62, 'T', [-23.4, 2.0, 4.4], [40, 14, 2], 48),
  K(9.66, 'H', [6, 6, -40], [0, 2, 0], 48),
  K(10.6, 'H', [.4, 2.1, -9], [0, 1.9, 0], 46, {thru: true}),
  K(11.25, 'H', [0, 1.95, -2.75], [-.6, 1.8, 0], 52, {thru: true}),
  K(11.9, 'H', [-.55, 1.78, -.45], [-2.2, 1.6, -2.0], 50),
  K(13.75, 'H', [-.6, 1.78, -.7], [-2.2, 1.62, -2.0], 46),
  // L04 out of the open window (looking out, through the middle of the opening) to the crowd on the terrace: they laugh
  K(14.5, 'H', [.3, 1.95, -2.7], [.2, 1.6, -9], 50, {thru: true}),
  K(15.45, 'H', [.5, 2.1, -3.5], [.2, 1.5, -8.2], 50),
  K(17.55, 'H', [.5, 2.1, -3.55], [.2, 1.5, -8.2], 50),
  // L05 turn back to Jaggar at the window: his sly smile; then down onto the map
  K(18.6, 'H', [.2, 1.95, -4.5], [-.75, 1.62, -1.6], 38),
  K(19.6, 'H', [.2, 1.9, -4.3], [-.75, 1.6, -1.6], 38),
  K(20.25, 'H', [.05, 2.15, -2.35], [.05, 1.22, -2.0], 54),
  K(21.2, 'H', [.05, 1.75, -2.15], [.05, 1.22, -2.02], 50),
  // crossfade: the map becomes the real mountain from above, the spot glowing
  K(21.21, 'W', S_(0, 110, -30), S_(0, 0, 0), 40),
  K(21.85, 'W', S_(0, 92, -24), S_(0, 0, 0), 40),
  // L06 ash wipe to Luke Field: track along the bombers as their props kick over, land on Patton
  K(21.86, 'F', [95, 4.5, 26], [60, 3, 4], 50),
  K(23.1, 'F', [45, 3.6, 19.5], [15, 3, 2], 50, {thru: true}),
  K(24.4, 'F', [-25, 3.0, 19], [-48, 2.4, 6], 48, {thru: true}),
  K(25.3, 'F', [-56.9, 1.8, 20.2], [-58, 1.66, 15.5], 36),
  K(25.9, 'F', [-57.0, 1.82, 20.0], [-58, 1.66, 15.5], 35),
  // L07 whip up to the formation; tip into the dive beside the lead plane; drop with the bombs onto the spot
  K(25.97, 'P', [15, 6, 13], [-2, 0, -22], 54),
  K(27.3, 'P', [13, 5, 6], [0, -6, -60], 52, {thru: true}),
  K(27.75, 'P', [8, 4.5, 3], [0, -14, -70], 50),
  // swing out ahead of the dive, downhill of the spot with the lava river leading up to it: the bombs fall in and hit
  // in clear view (nothing between the lens and the spot); hold on the blasts through "Direct hit"
  K(28.4, 'W', [590, 496, -56], [722, 426, 0], 46, {thru: true}),
  K(28.85, 'W', [565, 500, -60], [722, 425, 0], 44),
  K(30.22, 'W', [555, 503, -64], [722, 426, 0], 44),
  // L08 whip down to the edge of town: the lava front comes on at the fence
  K(30.28, 'T', [94, 3.4, -6.5], [113, .6, .5], 42),
  K(31.8, 'T', [100.5, 2.4, -4.2], [113, .5, -.8], 40),
  // L09 pull back (no cut) to the street while the sky spins; push to the front as it stops; a kid pokes it
  K(32.6, 'T', [52, 2.6, -2.5], [112, 3.5, 0], 46),
  K(33.5, 'T', [54, 2.6, -2.4], [112, 3.2, 0], 46),
  K(34.6, 'T', [104.8, 1.25, -2.4], [110.6, .7, .8], 44),
  K(35.3, 'T', [105.3, 1.2, -2.2], [110.6, .7, .8], 42),
  // L10 whip to the secret spot: the hill's near side slides away (cut-away), the tube under the crust
  K(35.36, 'W', [612, 452, -80], [720, 420, 0], 46),
  K(36.4, 'W', [626, 446, -70], [720, 420, 0], 46),
  K(37.5, 'W', [742.4, 422.6, -42.5], [722, 415.1, 3.9], 50, {thru: true}),
  // L11 rise to frame the roof with sky above it: the bomb's blast and the hole on "roof", the tube lava below
  K(38.7, 'W', [745, 443, -66], [731, 425, 4], 48),
  K(40.4, 'W', [743, 441, -64], [730, 424, 4], 48),
  // track down the tube as its far end runs dry
  K(41.2, 'W', [729.3, 416.0, -35.4], [714, 413.0, .2], 50, {thru: true}),
  K(42.3, 'W', [708.5, 410.5, -43.0], [694, 408.0, -9.2], 48),
  // L12 crossfade to the garden hose on a Hilo lawn
  // (camera inside the yard fence, on the open lawn side: low on the hose and the kid's pencil, back to show the jet
  // hitting the man's face, then in on the man and the dry nozzle)
  K(42.31, 'T', [50.0, 1.0, -26.8], [53.3, .45, -28.4], 42),
  K(43.6, 'T', [49.8, 1.05, -26.7], [53.3, .5, -28.4], 40),
  K(44.4, 'T', [48.0, 1.45, -26.4], [54.3, .9, -28.2], 50),
  K(45.4, 'T', [48.2, 1.45, -26.4], [54.4, .9, -28.1], 50),
  K(46.2, 'T', [50.6, 1.4, -26.3], [55.2, .8, -27.6], 44),
  K(46.69, 'T', [50.7, 1.4, -26.3], [55.2, .8, -27.6], 44),
  // L13 crossfade to the street, crane up over the cheering crowd; whip to the skeptic geologist at his chalkboard
  K(46.7, 'T', [-4, 2.0, -1.5], [8, 2.0, 0], 48),
  K(48.25, 'T', [-12, 15, 0], [8, 1.2, 0], 48),
  K(48.3, 'T', [71.9, 1.9, 25.5], [72.6, 1.8, 38], 48),
  K(49.4, 'T', [72.3, 1.78, 31.0], [72.9, 1.72, 38], 46),
  K(51.9, 'T', [72.3, 1.78, 31.3], [72.9, 1.72, 38], 44),
  // L14 the two of them argue; pull back up and out over the town to the volcano, still smoking
  K(52.4, 'T', [72.4, 1.78, 32.6], [72.4, 1.65, 38], 46),
  K(53.8, 'T', [72.4, 1.8, 32.2], [72.4, 1.65, 38], 46),
  K(54.6, 'T', [72.4, 8, 22], [72.4, 1.7, 36], 50, {thru: true}),   // back and up out of the cut-away first (clear of the side walls)
  K(55.6, 'T', [55, 30, -10], [400, 60, 10], 50, {thru: true}),
  K(56.5, 'W', [-1312, 125, -95], [850, 385, 40], 44),
  K(57.36, 'W', [-1330, 135, -110], [850, 390, 40], 43),
];
type Run = {a: number; b: number};
const RUNS: Run[] = (() => { const r: Run[] = []; let a = 0; for (let i = 1; i < KEYS.length; i++) if (!KEYS[i].thru) { r.push({a, b: i}); a = i; } return r; })();
// crossfades [t0, t1]: the frame before t0 holds as A while B (the camera after t0) fades in
const XFADES: [number, number][] = [[21.205, 21.55], [21.855, 22.3], [42.305, 42.75], [46.695, 47.05]];
const WHIPS = [9.64, 25.95, 30.25, 35.33, 48.28];
const whipBlur = (t: number) => WHIPS.reduce((m, c) => Math.max(m, Math.max(0, 1 - Math.abs(t - c) / .16)), 0);

// ---------------- the lead plane, its bombs, the formation ----------------
const D0 = V(-Math.cos(.62), -Math.sin(.62), .06).normalize();     // frame-0 dive: downhill (-X), 35 degrees
const Q0 = O1.clone().add(V(0, 34, 0));
const D1 = V(-.8, -.6, -.04).normalize();
const A1 = SPOT.clone().addScaledVector(D1, -120);                    // release point L07
const P7 = SPOT.clone().add(V(520, 240, 150)), C7 = SPOT.clone().add(V(270, 230, 60));
const leadPos = (t: number) => {
  if (t < 12) { const k = Math.min(t, 2.05); const p = Q0.clone().addScaledVector(D0, -70 * (2.6 - k)); if (t > 2.05) p.addScaledVector(D0, 70 * (t - 2.05)).add(V(0, 45 * (t - 2.05) ** 2, 0)); return p; }
  if (t < REL1) { const s = clamp01((t - T7 + .2) / (REL1 - T7 + .2)), a = 1 - s;
    return P7.clone().multiplyScalar(a * a).addScaledVector(C7, 2 * a * s).addScaledVector(A1, s * s); }
  return A1.clone().addScaledVector(D1, 60 * (t - REL1)).add(V(0, 26 * (t - REL1) ** 2, 0)); };
const BOMB_OFF = [V(-.28, 1.0, -3.4), V(.28, 1.0, -3.4), V(-.28, 1.0, -1.4), V(.28, 1.0, -1.4)];
const HIT1_AT = [V(-6, 0, -3), V(0, 0, 0), V(7, 0, 3), V(13, 1, 5)].map(o => SPOT.clone().add(o));

// ---------------- world ----------------
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; cur?: Expr; from?: Expr; at: number};
type World = {
  scene: THREE.Scene; rig: Rig; sky: THREE.Mesh; skyU: Record<string, THREE.IUniform>; lavaU: Record<string, THREE.IUniform>[];
  ml: THREE.Object3D; town: THREE.Object3D; hut: THREE.Object3D; field: THREE.Object3D; lead: THREE.Object3D; wing: THREE.Object3D[]; parked: THREE.Object3D[]; roll: THREE.Object3D[];
  bombs: THREE.Object3D[]; cut: THREE.Object3D; cut0: THREE.Vector3; crust: {o: THREE.Object3D; p0: THREE.Vector3; r0: THREE.Euler; i: number}[]; fronts: THREE.Object3D[];
  tongueU: Record<string, THREE.IUniform>; spillU: Record<string, THREE.IUniform>; booms: {at: (P: number[], e: number) => void; t: number; p: THREE.Vector3}[];
  post: THREE.Object3D; postFire: ReturnType<typeof fire>; vent: ReturnType<typeof fire>; ventP: THREE.Vector3; dust: Dust; smoke: Dust; ring: THREE.Mesh;
  pine: {o: THREE.Object3D; p0: THREE.Vector3; i: number}[]; crank: THREE.Object3D | null; drum: THREE.Object3D | null; pen: THREE.Object3D | null;
  map: {tex: THREE.CanvasTexture; c: HTMLCanvasElement; last: string}; board: {tex: THREE.CanvasTexture; c: HTMLCanvasElement; last: string};
  water: THREE.InstancedMesh; hole: THREE.Vector3; nozzle: THREE.Vector3; confetti: THREE.InstancedMesh; frontLamp: THREE.PointLight; tubeLamp: THREE.PointLight; hutLamp: THREE.PointLight;
  cast: Record<string, Actor>; crowdHut: Actor[]; crowd: Actor[]; pilots: Actor[];
};

const SKY_VS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SKY_FS = `uniform float night, rot; uniform vec3 zen, hor, nH, nZ, cW, cB, sunDir; varying vec3 vP;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++){ s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }
  void main(){ vec3 d = normalize(vP); float c = cos(rot), s = sin(rot); vec3 r = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
    float el = max(d.y, 0.);
    // daylight: deep blue zenith to a pale hazy horizon; sun glow (Mie) + disc
    vec3 day = mix(hor, zen, pow(smoothstep(0., 1., el), .4));
    float sd = max(dot(d, normalize(sunDir)), 0.);
    day += vec3(1., .93, .8) * (.18 * pow(sd, 6.) + .5 * pow(sd, 64.) + 6. * smoothstep(.9994, .9997, sd));
    // cumulus: soft, lumpy, lit on the sun side with blue-grey bases, thinning into the haze at the horizon
    vec2 uv = r.xz / (r.y + .1) * .55;
    float base = fbm(uv), det = fbm(uv * 3.3 + 2.);
    float den = smoothstep(.56, .76, base + .22 * det - .1);
    float lit = clamp(.55 + 3.2 * (base - fbm(uv + normalize(sunDir.xz) * .06)), 0., 1.);
    vec3 cc = mix(cB, cW, lit) + vec3(1., .95, .85) * .25 * pow(sd, 4.) * (1. - den);
    den *= smoothstep(.0, .22, d.y) * (1. - .5 * smoothstep(.0, .08, -d.y));
    // high cirrus streaks
    float ci = smoothstep(.56, .9, fbm(vec2(uv.x * .35, uv.y * 2.2) + 9.)) * smoothstep(.05, .35, d.y) * .35;
    day = mix(day, cW, ci);
    day = mix(day, cc, den * .96);
    day = mix(day, hor, smoothstep(.06, -.02, d.y));
    vec3 nite = mix(nH, nZ, smoothstep(0., .5, el));
    nite = mix(nite, vec3(.05, .055, .08), den * .8);
    float st = step(.9965, h(floor(r.xz / (r.y + .3) * 220.))) * smoothstep(.05, .3, d.y) * (1. - den);
    vec3 col = mix(day, nite + st, night);
    gl_FragColor = vec4(col, 1.); }`;

// ---- lava: flowing hot surface with dark crust plates; cools to grey; mode 0 surface, 1 tongue, 2 spill disc ----
const LAVA_VS = `uniform float mode, front, rad, time; uniform vec2 ctr; attribute float uu; attribute float vv; varying vec3 vW; varying float vU; varying float vH;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main(){ vec3 p = position; vec4 w = modelMatrix * vec4(p, 1.); vU = 0.; vH = 1.;
    if (mode > .5 && mode < 1.5) { float k = clamp((uu - front) / 3.5, 0., 1.); float e = 1. - pow(abs(vv), 3.); vH = sqrt(k) * e; w.y += (1.6 + 1.3 * n(w.xz * .16) + .3 * n(w.xz * .7)) * vH; vU = uu - front; }
    if (mode > 1.5) { float d = length(w.xz - ctr), k = clamp((rad - d) / 4., 0., 1.); vH = sqrt(k); w.y += (.6 + .8 * n(w.xz * .25)) * vH + .15; vU = rad - d; }
    vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const LAVA_FS = `uniform float time, cool, dryX, dryLo, mode, glow, sc; varying vec3 vW; varying float vU; varying float vH;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
  void main(){
    if (mode > .5 && (vU < 0. || vH < .02)) discard;
    vec2 q = vW.xz * sc + vec2(time * .55 * sc / .09, 0.);
    float a = fbm(q), b = fbm(q * 2.4 + 3.1), c = fbm(vW.xz * sc * .4 + vec2(time * .3 * sc / .09, 0.));
    float crack = 1. - smoothstep(.015, .07, abs(c - .5));
    vec3 hot = mix(vec3(1.0, .16, .01), vec3(1.0, .52, .07), smoothstep(.35, .8, a));
    vec3 crust = mix(vec3(.018, .012, .01), vec3(.07, .04, .028), b);
    float plate = smoothstep(.48, .6, b);
    float cl = clamp(cool, 0., 1.);
    vec3 col = mix(hot * (1.6 + .8 * a) * glow, crust, max(plate * .85, cl));
    col += crack * hot * (1.8 - 1.6 * cl) * glow;
    if (mode > .5 && vU < 1.2) col = mix(crust, col, .4 + .6 * vU / 1.2);   // the nose rolls over in dark clinker
    if (vW.x < dryX && vW.x > dryLo) col = mix(vec3(.025, .018, .015), vec3(.06, .04, .03), b);   // drained: just the cold floor
    gl_FragColor = vec4(col * mix(1., .7, cl) + cl * vec3(.02, .018, .016), 1.); }`;
const lavaMat = (mode: number) => { const U: Record<string, THREE.IUniform> = {time: {value: 0}, cool: {value: 0}, dryX: {value: -1e9}, dryLo: {value: 600}, mode: {value: mode}, front: {value: 0}, rad: {value: 0}, ctr: {value: new THREE.Vector2()}, glow: {value: 1}, sc: {value: .09}};
  return {m: new THREE.ShaderMaterial({uniforms: U, vertexShader: LAVA_VS, fragmentShader: LAVA_FS}), U}; };

/** height of the shield under (x, z): a coarse grid of the terrain's own triangles, searched straight down */
const heightField = (mesh: THREE.Object3D) => {
  const cell = 20, grid = new Map<string, number[]>(), tri: number[] = [];
  mesh.updateMatrixWorld(true);
  mesh.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry, P = g.attributes.position, idx = g.index; const v = V(0, 0, 0);
    const n = idx ? idx.count : P.count; const base = tri.length / 3;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); tri.push(v.x, v.y, v.z); }
    for (let i = 0; i < n; i += 3) { const a = base + (idx ? idx.getX(i) : i), b = base + (idx ? idx.getX(i + 1) : i + 1), c = base + (idx ? idx.getX(i + 2) : i + 2);
      const xs = [tri[a * 3], tri[b * 3], tri[c * 3]], zs = [tri[a * 3 + 2], tri[b * 3 + 2], tri[c * 3 + 2]];
      for (let gx = Math.floor(Math.min(...xs) / cell); gx <= Math.floor(Math.max(...xs) / cell); gx++) for (let gz = Math.floor(Math.min(...zs) / cell); gz <= Math.floor(Math.max(...zs) / cell); gz++) {
        const k = gx + ',' + gz; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(a, b, c); } } });
  return (x: number, z: number, dflt = 0) => { const l = grid.get(Math.floor(x / cell) + ',' + Math.floor(z / cell)); let best = -1e9; if (!l) return dflt;
    for (let i = 0; i < l.length; i += 3) { const [a, b, c] = [l[i], l[i + 1], l[i + 2]]; const x1 = tri[a * 3], z1 = tri[a * 3 + 2], x2 = tri[b * 3], z2 = tri[b * 3 + 2], x3 = tri[c * 3], z3 = tri[c * 3 + 2];
      const d = (z2 - z3) * (x1 - x3) + (x3 - x2) * (z1 - z3); if (Math.abs(d) < 1e-9) continue;
      const w1 = ((z2 - z3) * (x - x3) + (x3 - x2) * (z - z3)) / d, w2 = ((z3 - z1) * (x - x3) + (x1 - x3) * (z - z3)) / d, w3 = 1 - w1 - w2;
      if (w1 < -1e-4 || w2 < -1e-4 || w3 < -1e-4) continue; best = Math.max(best, w1 * tri[a * 3 + 1] + w2 * tri[b * 3 + 1] + w3 * tri[c * 3 + 1]); }
    return best > -1e8 ? best : dflt; };
};
/** a terrain-hugging strip/patch: nu x nv vertices over [u0,u1] x [-1,1]; at(u, v) -> world xz */
const patch = (H: (x: number, z: number) => number, nu: number, nv: number, at: (u: number, v: number) => [number, number], u0: number, u1: number) => {
  const pos: number[] = [], uu: number[] = [], vv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = lerp(u0, u1, i / nu), v = -1 + 2 * j / nv, [x, z] = at(u, v); pos.push(x, H(x, z) + .05, z); uu.push(u); vv.push(v); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uu', new THREE.Float32BufferAttribute(uu, 1));
  g.setAttribute('vv', new THREE.Float32BufferAttribute(vv, 1)); g.setIndex(idx); return g; };
const canvasPlane = (w: number, h: number, cw: number, ch: number, emissive = 0) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map: tex, transparent: true, roughness: .85, emissive: emissive ? '#ffffff' : '#000000', emissiveMap: emissive ? tex : null, emissiveIntensity: emissive}));
  return {m, c, tex}; };

const buildWorld = (lib: Record<string, THREE.Object3D>, renderer: THREE.WebGLRenderer, env: THREE.DataTexture, fx: Fx): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env, {pal: 'day'});
  scene.children.filter(o => (o as THREE.Mesh).material instanceof THREE.ShaderMaterial).forEach(o => scene.remove(o));
  scene.fog = new THREE.Fog('#c3d6e6', 1500, 10000);
  const skyU: Record<string, THREE.IUniform> = {night: {value: 0}, rot: {value: 0}};
  for (const [k, c] of Object.entries({zen: '#2b67c0', hor: '#c3d6e6', nH: '#1d2240', nZ: '#070a1a', cW: '#ffffff', cB: '#8592a6'})) skyU[k] = {value: untone(c)};
  skyU.sunDir = {value: V(-.5, .66, -.56).normalize()};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(6000, 48, 24), new THREE.ShaderMaterial({uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false}));
  sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK); scene.add(sky);
  const lavaU: Record<string, THREE.IUniform>[] = [];

  // ---- the mountain: lava on the channel floor and in the crust seams ----
  const ml = lib['mauna-loa']; scene.add(ml); ml.updateMatrixWorld(true);
  const chan = lavaMat(0); lavaU.push(chan.U); const seam = lavaMat(0); lavaU.push(seam.U); seam.U.glow.value = 1.3;
  ml.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return;
    if (Array.isArray(m.material)) m.material = m.material.map(x => x.name === 'channel_floor' ? chan.m : x.name === 'crust_seam' ? seam.m : x);
    else if (m.material.name === 'channel_floor') m.material = chan.m; else if (m.material.name === 'crust_seam') m.material = seam.m; });
  const H0 = heightField(ml.getObjectByName('shield')!);
  // ---- the land around the mountain (no drop-offs anywhere): the model stops at a 2400 x 1600 m rectangle, so an apron
  // continues its edge heights outward and eases them down to the plain (a short natural bank on the town side, a long
  // shield slope on the summit side); out past it the plain runs to the horizon; Hilo Bay lies behind the town.
  const RX = 1200, RZ = 800;
  const edgeH = new Map<string, number>(); const eh = (qx: number, qz: number) => { const k = Math.round(qx / 25) + ',' + Math.round(qz / 25); let v = edgeH.get(k);
    if (v === undefined) { v = H0(Math.max(-RX + 1, Math.min(RX - 1, qx)), Math.max(-RZ + 1, Math.min(RZ - 1, qz)), 2); edgeH.set(k, v); } return v; };
  const apronH = (x: number, z: number) => { const qx = Math.max(-RX, Math.min(RX, x)), qz = Math.max(-RZ, Math.min(RZ, z)), d = Math.hypot(x - qx, z - qz);
    const he = eh(qx, qz), D = Math.max(16, Math.min(3200, he * 5.5)); const k = clamp01(d / D); return he * (1 - k * k * (3 - 2 * k)) * (1 - k) ** .4 - .06; };
  const H = (x: number, z: number, dflt = 0) => Math.abs(x) < RX && Math.abs(z) < RZ ? H0(x, z, dflt) : apronH(x, z);
  // Hilo Bay: an irregular coast well clear of the town's buildings (only the wharf reaches the water); the land shelves
  // gently under the sea, so the shoreline is wherever the land dips below the water (no cut edges)
  // coast: a hand-drawn island outline (smoothed), the town on a bay's south shore with its wharf in the water, the sea
  // wrapping north and west of the mountain; plus layered wiggles so no stretch of shore runs straight
  const COAST = (() => { let p: [number, number][] = [[-2300, -9000], [-1950, -2600], [-1880, -1300], [-1790, -450], [-1740, -120], [-1700, 130], [-1610, 200], [-1460, 195], [-1335, 172],
    [-1280, 250], [-1325, 560], [-1300, 930], [-1120, 1090], [-760, 1150], [-250, 1210], [400, 1290], [1150, 1240], [2000, 1330], [3000, 1100], [9000, 0], [3000, -9000]];
    for (let it = 0; it < 4; it++) { const q: [number, number][] = []; for (let k = 0; k < p.length; k++) { const a = p[k], b = p[(k + 1) % p.length];
      q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } p = q; } return p; })();
  const coastSD = (x: number, z: number) => { let d = 1e9, inside = false;   // + outside the island (sea), - on land
    for (let k = 0, n = COAST.length; k < n; k++) { const [ax, az] = COAST[k], [bx, bz] = COAST[(k + 1) % n];
      const ex = bx - ax, ez = bz - az, t = clamp01(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)); d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t));
      if ((az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * ex) inside = !inside; }
    return inside ? -d : d; };
  const seaD = (x: number, z: number) => {
    const rd = Math.hypot(Math.max(Math.abs(x) - RX, 0), Math.max(Math.abs(z) - RZ, 0));
    const tw = Math.hypot((x - TOWN.x) / 1.3, z - TOWN.z - 120);
    const amp = clamp01((tw - 60) / 200) * (.35 + .65 * clamp01(rd / 250));   // calm at the wharf, gentler by the shield's foot
    return coastSD(x, z) + amp * (55 * Math.sin(x * .0042 + z * .0029 + .7) + 32 * Math.sin(x * .0093 - z * .0071 + 2.1) + 16 * Math.sin(x * .021 + z * .017 + 4)
      + 7 * Math.sin(x * .047 - z * .039 + 1.3) + 26 * Math.sin(x * .0057 - z * .0049 + 3.3)); };
  const TL = (x: number, z: number) => { const lx = x - TOWN.x, lz = z - TOWN.z; return Math.abs(lx) < 205 && lz > -150 && lz < 112; };   // town footprint
  const hills = (x: number, z: number) => { const td = Math.hypot(x - TOWN.x, z - TOWN.z), sd = -seaD(x, z);
    const k = clamp01((td - 260) / 700) * clamp01(sd / 260);
    return .3 + k * (14 + 9 * Math.sin(x * .0021 + 1.3) * Math.sin(z * .0017 + .4) + 6 * Math.sin(x * .0053 + z * .0031) + 3 * Math.sin(x * .011 - z * .013 + 2)); };
  const smoothstep01 = (k: number) => k * k * (3 - 2 * k);
  const landH = (x: number, z: number) => { let h = Math.max(apronH(x, z), hills(x, z)); if (TL(x, z)) h = .22; /* the town's lot is flat grass just over the town kit's own dirt ground (0.15-0.2 m) */ const d = seaD(x, z); if (d > -150) h *= smoothstep01(clamp01(-d / 150)); if (d > 0) h = Math.min(h, Math.max(-60, -d * .08)); return h; };
  
  { const xs: number[] = [], zs: number[] = []; const axis = (lo: number, hi: number, out: number[]) => { for (let v = -16000; v < lo; v += 800) out.push(v); for (let v = lo; v <= hi; v += 25) out.push(v); for (let v = hi + 800; v <= 16000; v += 800) out.push(v); };
    axis(-4400, 4800, xs); axis(-3400, 4600, zs);
    const pos: number[] = [], idx: number[] = [], nx = xs.length, nz = zs.length;
    for (const z of zs) for (const x of xs) pos.push(x, Math.abs(x) < RX && Math.abs(z) < RZ ? H0(x, z, 0) - .6 : landH(x, z), z);
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, e = c + 1;
      const inside = [a, b, c, e].every(q => Math.abs(pos[q * 3]) < RX - 1 && Math.abs(pos[q * 3 + 2]) < RZ - 1); if (inside) continue;
      idx.push(a, c, b, b, c, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((v, q) => q % 3 === 0 ? [v / 17] : q % 3 === 2 ? [v / 17] : []), 2)); g.setIndex(idx); g.computeVertexNormals();
    let basalt: THREE.MeshStandardMaterial | null = null, grass: THREE.MeshStandardMaterial | null = null;
    ml.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; for (const x of ([] as THREE.Material[]).concat(m.material)) { if (x.name === 'basalt' && !basalt) basalt = x as THREE.MeshStandardMaterial; if (x.name === 'grass' && !grass) grass = x as THREE.MeshStandardMaterial; } });
    const gm = new THREE.MeshStandardMaterial({map: basalt ? (basalt as THREE.MeshStandardMaterial).map!.clone() : null, roughness: .95, metalness: 0});
    const gmap = grass ? (grass as THREE.MeshStandardMaterial).map : null;
    for (const t of [gm.map, gm.normalMap, gm.roughnessMap, gm.aoMap, gmap]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; }
    const grassify = (mat: THREE.MeshStandardMaterial, apron: boolean) => { mat.onBeforeCompile = sh => { sh.uniforms.grassTint = {value: untone('#7f9a4a')}; sh.uniforms.gMap = {value: gmap};
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vG; uniform vec3 grassTint; uniform sampler2D gMap;
        float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }
        float gf(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * gn(p); p = p * 2.1 + 3.7; a *= .5; } return s; }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 q = vec2(max(abs(vG.x) - ${RX}.0, 0.), max(abs(vG.z) - ${RZ}.0, 0.)); float dr = length(q);
        float de = min(${RX}.0 - abs(vG.x), ${RZ}.0 - abs(vG.z)); float sd = dr > 0. ? dr : -max(de, 0.);
        float nz = gf(vG.xz * .004) + .5 * gf(vG.xz * .03);
        float g = smoothstep(.25, .65, clamp((sd + 160.) / 520., 0., 1.) + (vG.y < 35. ? .2 : -.7) + .7 * (nz - .75));
        vec3 gc = mix(grassTint * .55, grassTint * 1.15, gf(vG.xz * .05)) * mix(vec3(1.), vec3(.82, .78, .6), smoothstep(.55, .8, gf(vG.xz * .011 + 4.)));
        float lum = dot(diffuseColor.rgb, vec3(.33)); vec3 gt = texture2D(gMap, vG.xz * .31).rgb; gc *= .45 + 2.2 * dot(gt, vec3(.33));
        diffuseColor.rgb = mix(diffuseColor.rgb, gc * (.8 + .8 * lum), g);
        ${apron ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .55, .42) * (.8 + .4 * gf(vG.xz * .08)), smoothstep(.05, -.25, vG.y));' : ''}`); };
      mat.customProgramCacheKey = () => 'grass' + apron; mat.needsUpdate = true; };
    grassify(gm, true); if (basalt) grassify(basalt as THREE.MeshStandardMaterial, false);
    const land = new THREE.Mesh(g, gm); land.receiveShadow = true; scene.add(land);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), new THREE.MeshStandardMaterial({color: '#123a52', roughness: .5, metalness: .05, envMapIntensity: .6}));
    sea.rotation.x = -Math.PI / 2; sea.position.set(-1300, -1.0, 0); scene.add(sea);
  }
  const cut = ml.getObjectByName('cut-near')!;
  const crust = [1, 2, 3, 4, 5, 6, 7, 8].map(i => { const o = ml.getObjectByName(`crust-0${i}`)!; return {o, p0: o.position.clone(), r0: o.rotation.clone(), i}; });
  // tongue: from the channel's lower end down over the shield's edge to the town fence (town-local x 112)
  const tongue = lavaMat(1); lavaU.push(tongue.U); tongue.U.glow.value = .8; tongue.U.sc.value = .32;
  const t0x = -1050, tx = (u: number) => TOWN.x + u;      // u = town-local x
  const tg = patch((x, z) => Math.max(.2, H(x, z, 0)), 90, 12,
    (u, v) => { const x = tx(u), k = clamp01((x - (-1205)) / 150); return [x, TOWN.z + lerp(0, 2, k) + v * lerp(15, 9, k)]; }, t0x - TOWN.x, FENCE_X - 4);
  const tongueM = new THREE.Mesh(tg, tongue.m); tongueM.frustumCulled = false; scene.add(tongueM);
  // the lava inside the tube (back half of its floor; the near half is the cut-away): the channel's own lava material
  const fl = (x: number) => 401.9 + (x - 680) * .254, zc = (x: number) => -18.8 + (x - 680) * .47;
  const tube = new THREE.Mesh(patch((x) => fl(x) + 1.7, 60, 6, (u, v) => [u, zc(u) + (v + 1) / 2 * 9.2 - .2], 676, 764), chan.m); tube.frustumCulled = false; scene.add(tube);
  const tubeLamp = new THREE.PointLight('#ff6a1a', 0, 45, 1.4); tubeLamp.position.set(718, 418, 4); scene.add(tubeLamp);
  // spill: the lava pouring out of the broken roof spreads on the slope beside the channel
  const spill = lavaMat(2); lavaU.push(spill.U); spill.U.ctr.value.set(738, 22);
  const sg = patch(H, 40, 40, (u, v) => [738 + u, 22 + v * 34], -34, 34); const spillM = new THREE.Mesh(sg, spill.m); spillM.frustumCulled = false; scene.add(spillM);

  // ---- Hilo ----
  const town = lib['hilo-town']; town.position.copy(TOWN); scene.add(town);
  { const cg = town.getObjectByName('coastal-ground'); if (cg) cg.visible = false; }   // the town stands on the shared land, not its own square
  const post = town.getObjectByName('fence-post-3')!;
  const pine = [1, 2, 3, 4, 5, 6].map(i => { const o = town.getObjectByName(`pineapple-${i}`)!; return {o, p0: o.position.clone(), i}; });
  // newsboard "LAVA NEARS HILO" (a standing A-board beside the newspaper stack)
  const nb = canvasPlane(.95, .66, 512, 356); { const g = nb.c.getContext('2d')!; g.fillStyle = '#f2ecd8'; g.fillRect(0, 0, 512, 356); g.strokeStyle = '#2a2420'; g.lineWidth = 14; g.strokeRect(7, 7, 498, 342);
    g.fillStyle = '#1a1612'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 118px LilitaOneLocal, Arial Black, sans-serif'; g.fillText('LAVA', 256, 92);
    g.font = 'bold 96px LilitaOneLocal, Arial Black, sans-serif'; g.fillText('NEARS HILO', 256, 238); g.fillStyle = '#c0282a'; g.fillRect(40, 300, 432, 14); nb.tex.needsUpdate = true; }
  nb.m.position.set(-17.5, 1.55, 4.9); nb.m.rotation.set(0, -Math.PI / 2 + .25, 0); town.add(nb.m);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.3, .05), new THREE.MeshStandardMaterial({color: '#5a3b24', roughness: .8}));
  for (const dz of [-.42, .42]) { const l = legs.clone(); l.position.set(-17.52 - dz * Math.sin(.25), .65, 4.9 + dz * Math.cos(.25)); town.add(l); }
  // hose: the hole (where the kid pokes it) and the nozzle
  const nozzle = TOWN.clone().add(V(54.52, .22, -27.66)), hole = TOWN.clone().add(V(53.35, .2, -28.55));
  { // the hose itself (small-props): a coil by the porch, and one green line across the lawn, under the kid's pencil, to the nozzle
    const sp = lib['small-props'], coil = sp.getObjectByName('garden-hose')!.clone(true), hb = new THREE.Box3().setFromObject(coil), hc = hb.getCenter(V(0, 0, 0));
    coil.position.sub(V(hc.x, hb.min.y, hc.z)); const cg = new THREE.Group(); cg.add(coil); cg.position.set(50.9, .22, -29.7); cg.rotation.y = .6; town.add(cg);
    let hm: THREE.Material | null = null; sp.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) for (const x of ([] as THREE.Material[]).concat(m.material)) if (x.name === 'hose_green') hm = x; });
    const pts = [[51.25, -29.45], [53.35, -28.55], [54.45, -27.68]].map(([x, z]) => V(x, .245, z));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 80, .02, 8), hm ?? new THREE.MeshStandardMaterial({color: '#2f7a2a', roughness: .5}));
    tube.castShadow = tube.receiveShadow = true; town.add(tube); }
  // chalkboard writing (schoolroom)
  let cb: THREE.Box3 | null = null; town.updateMatrixWorld(true);
  town.getObjectByName('schoolroom')?.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && ([] as THREE.Material[]).concat(m.material).some(x => x.name === 'chalkboard')) { const b = new THREE.Box3().setFromObject(m); cb = cb ? cb.union(b) : b; } });
  const bd = canvasPlane(2.4, 1.1, 1024, 470, .15);
  { const b = cb as THREE.Box3 | null; const c = b ? b.getCenter(V(0, 0, 0)).sub(TOWN) : V(72, 1.8, 38.4), sz = b ? b.getSize(V(0, 0, 0)) : V(2.6, 1.2, .05);
    bd.m.scale.set(Math.max(.5, sz.x * .92) / 2.4, Math.max(.4, sz.y * .9) / 1.1, 1); bd.m.position.set(c.x, c.y, (b ? b.min.z - TOWN.z : 38.3) - .012); bd.m.rotation.y = Math.PI; town.add(bd.m); }

  // ---- the hut on the rim ----
  const hut = lib['observatory-hut']; const hy = Math.max(...[[-3.4, -3], [3.4, -3], [-3.4, 3], [3.4, 3], [0, 0]].map(([a, b]) => H(HUT_XZ[0] + a * Math.cos(HUT_YAW) + b * Math.sin(HUT_YAW), HUT_XZ[1] - a * Math.sin(HUT_YAW) + b * Math.cos(HUT_YAW), 460))) - .05;
  hut.position.set(HUT_XZ[0], hy, HUT_XZ[1]); hut.rotation.y = HUT_YAW; scene.add(hut);
  const sh = hut.getObjectByName('shutters'); if (sh) sh.visible = false;   // the window stands open
  // a dry-stone terrace the hut stands on (the rim slopes away under it); the crowd stands on it in L04
  let stone: THREE.Material | null = null; hut.traverse(o => { const m = o as THREE.Mesh; if (!stone && m.isMesh) for (const x of ([] as THREE.Material[]).concat(m.material)) if (x.name === 'stone') stone = x; });
  const terr = new THREE.Mesh(new THREE.BoxGeometry(11, 14, 17), stone ?? new THREE.MeshStandardMaterial({color: '#6a625a', roughness: .95})); terr.position.set(0, -6.98, -4.5); hut.add(terr);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(11.4, .3, 17.4), new THREE.MeshStandardMaterial({color: '#4a4440', roughness: .95})); lip.position.set(0, .0, -4.5); hut.add(lip);
  const mp = canvasPlane(1.34, .7, 512, 268); mp.m.material.depthWrite = false; mp.m.rotation.x = -Math.PI / 2; mp.m.position.set(.04, 1.235, -2.06); hut.add(mp.m);
  const hutLamp = new THREE.PointLight('#ffd9a8', 14, 8, 1.6); hutLamp.position.set(-.5, 2.7, -.6); hut.add(hutLamp);

  // ---- Luke Field ----
  const field = lib['luke-field']; field.position.copy(FIELD); scene.add(field);
  const plane = lib['biplane-bomber'];
  const mkPlane = () => { const p = plane.clone(true); scene.add(p); return p; };
  const parked = [-56, -28, 0, 28, 56].map(x => { const p = mkPlane(); p.position.copy(FIELD).add(V(x, .16, 5)); p.rotation.y = Math.PI / 2; return p; });
  const roll = [0, 1, 2, 3, 4].map(() => { const p = mkPlane(); p.rotation.y = Math.PI / 2; return p; });
  // ---- the lead bomber, its bombs, the formation ----
  const lead = mkPlane(); const wing = [0, 1, 2, 3, 4, 5].map(() => mkPlane());
  const bombs = [0, 1, 2, 3].map(() => { const b = plane.getObjectByName('bomb-1')!.clone(true); b.position.set(0, 0, 0); const g = new THREE.Group();
    const c = new THREE.Box3().setFromObject(b).getCenter(V(0, 0, 0)); b.position.sub(c); g.add(b); g.visible = false; scene.add(g); return g; });

  // ---- effects ----
  const booms = [{t: HIT0, p: O1.clone().add(V(0, 2, 0)), k: 11}, ...HIT1_AT.map((p, i) => ({t: HIT1 + .1 * i - .05 * (i > 2 ? 1 : 0), p: p.clone().add(V(0, 2, 0)), k: i === 1 ? 12 : 8})), {t: HIT2, p: V(737, 433, 8), k: 6}]
    .map(b => ({at: explosion(scene, fx, b.k), t: b.t, p: b.p}));
  const postFire = fire(scene, fx, 1.4, 6);
  const ventP = new THREE.Vector3(950, 512, 37); const vent = fire(scene, fx, 26, 0);
  const dust = makeDust(700, '#ffd08a', '#a23a12'); scene.add(dust.mesh);      // lava spray / glowing chunks
  const smoke = makeDust(500, '#9a948e', '#3a3532'); scene.add(smoke.mesh);     // the vent's plume, crater smoke
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .32, 14, 48), new THREE.MeshStandardMaterial({color: '#8d8883', roughness: 1, transparent: true, opacity: .9}));
  ring.rotation.x = Math.PI / 2; (ring.material as THREE.MeshStandardMaterial).color.set('#c9c4bd'); ring.visible = false; scene.add(ring);
  const water = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 6, 5), new THREE.MeshStandardMaterial({color: '#cfe9ff', roughness: .1, metalness: 0, transparent: true, opacity: .8}), 500);
  water.frustumCulled = false; scene.add(water);
  const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(.12, .08), new THREE.MeshBasicMaterial({vertexColors: false, side: THREE.DoubleSide}), 400);
  for (let i = 0; i < 400; i++) confetti.setColorAt(i, new THREE.Color(['#ff4a5a', '#ffd23a', '#3fa7ff', '#5fd17a', '#ff8ad0', '#ffffff'][i % 6])); confetti.frustumCulled = false; scene.add(confetti);
  const frontLamp = new THREE.PointLight('#ff7a2a', 0, 60, 1.6); frontLamp.position.copy(TOWN).add(V(118, 4, 0)); scene.add(frontLamp);

  // ---- cast ----
  const mk = (parent: THREE.Object3D, p: number[], o: Outfit, c: Costume, seed: number, res = 1, h = 1.75): Actor => { const k = new Card(h, res); k.light(); k.mesh.position.set(p[0], p[1], p[2]); parent.add(k.mesh); return {k, o, c, seed, at: -9}; };
  const pilot = mk(lead, [0, 1.95, -6.65], PILOT(0), PIL(false, '#f4f1ea'), 31, 1); pilot.k.mesh.userData.fixed = true;
  const pilots = [pilot, ...[0, 1].map(i => { const a = mk(wing[i], [0, 1.95, -3.92], PILOT(i + 1), PIL(false, ['#d9443a', '#f2c230'][i]), 32 + i, .7); a.k.mesh.userData.fixed = true; return a; })];
  const cast: Record<string, Actor> = {
    jagHut: mk(hut, [-2.05, .37, -1.7], JAGGAR, JAG, 5),
    jagWin: mk(hut, [-.9, .37, -1.6], JAGGAR, JAG, 5),
    jagTown: mk(town, [16, .2, 1.2], JAGGAR, JAG, 5),
    jagSchool: mk(town, [71.0, .2, 36.6], JAGGAR, JAG, 5),
    patton: mk(field, [-58, .16, 15.5], PATTON, PAT, 9),
    geo: mk(town, [73.9, .2, 37.2], GEOLOGIST, GEO, 13),
    hose: mk(town, [55.7, .14, -27.1], HOSEMAN, HOSE, 17),
    kidHose: mk(town, [52.5, .14, -28.0], KID, dress(), 19, 1, 1.2),
    kidLava: mk(town, [108.4, .2, 1.6], KID, dress(), 19, 1, 1.2),
  };
  const crowdHut = [[-1.9, -6.0], [-.6, -6.6], [.8, -6.2], [2.1, -6.7], [-1.3, -7.9], [.2, -8.2], [1.7, -8.0]].map(([x, z], i) => mk(hut, [x, .16, z], townsman(i + 2), TOWN_COSTUME(i + 2), 40 + i, .8));
  const crowd = [[-15, 3], [-13, -1.5], [-11.5, 3.8], [-16.5, -2.5], [-9.5, .5], [-8, -2.5], [-7, 3], [-12.5, 6.2], [-14.5, 1]].map(([x, z], i) => mk(town, [x, .2, z], townsman(i), TOWN_COSTUME(i), 60 + i, .8, i === 8 ? 1.2 : 1.75));

  scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.layers.isEnabled(NOINK) && !(m.material instanceof THREE.ShaderMaterial) && !o.userData.card) { const nm = ([] as THREE.Material[]).concat(m.material).map(x => x.name).join(' ');
    m.castShadow = !/glass|window/.test(nm); m.receiveShadow = true; } });
  tongueM.castShadow = spillM.castShadow = false;
  return {scene, rig, sky, skyU, lavaU, ml, town, hut, field, lead, wing, parked, roll, bombs, cut, cut0: cut.position.clone(), crust, fronts: [], tongueU: tongue.U, spillU: spill.U, booms,
    post, postFire, vent, ventP, dust, smoke, ring, pine, crank: hut.getObjectByName('phone-crank') ?? null, drum: hut.getObjectByName('drum') ?? null, pen: hut.getObjectByName('pen-arm') ?? null,
    map: {tex: mp.tex, c: mp.c, last: ''}, board: {tex: bd.tex, c: bd.c, last: ''}, water, hole, nozzle, confetti, frontLamp, tubeLamp, hutLamp, cast, crowdHut, crowd, pilots};
};

// ---------------- per-frame state ----------------
const orient = (o: THREE.Object3D, p: THREE.Vector3, vel: THREE.Vector3, bank = 0) => { o.position.copy(p); o.up.set(0, 1, 0); o.lookAt(p.clone().sub(vel)); o.rotateZ(bank); };
const leadVel = (t: number) => leadPos(t + .02).sub(leadPos(t - .02)).multiplyScalar(25);
const spinProps = (p: THREE.Object3D, ang: number) => { for (const n of ['prop-left', 'prop-right']) { const o = p.getObjectByName(n); if (o) o.rotation.z = ang * (n === 'prop-left' ? 1 : -1); } };
const bombAt = (w: World, i: number, t: number): THREE.Vector3 | null => {
  if (t < 12) { if (i > 0 || t < REL0 || t > HIT0) return null; const p0 = BOMB_OFF[0].clone().applyMatrix4(leadMat(REL0)), u = (t - REL0) / (HIT0 - REL0);
    return p0.lerp(O1.clone().add(V(0, 1, 0)), u ** 1.5); }
  const r = REL1 + .06 * i, h = HIT1 + .1 * i - .05 * (i > 2 ? 1 : 0); if (t < r || t > h) return null;
  return BOMB_OFF[i].clone().applyMatrix4(leadMat(r)).lerp(HIT1_AT[i].clone().add(V(0, 1, 0)), ((t - r) / (h - r)) ** 1.5); };
const leadMat = (t: number) => { const o = new THREE.Object3D(); orient(o, leadPos(t), leadVel(t), t < 12 ? .55 : -.12); o.updateMatrixWorld(true); return o.matrixWorld.clone(); };
const WING_OFF = [V(-30, 5, 24), V(30, 6, 26), V(-60, 11, 50), V(60, 12, 52), V(-2, 16, 46), V(-90, 18, 78)];
const rollX = (i: number, t: number) => { const dt = Math.max(0, t - (22.8 + .35 * i)); return 40 + 20 * i - .5 * 30 * dt * dt; };
const rollY = (i: number, t: number) => { const dt = Math.max(0, t - (22.8 + .35 * i) - 1.33); return .16 + .5 * 8 * dt * dt; };

const setWorld = (w: World, t: number, cam: THREE.Vector3) => {
  const night = NIGHT(t);
  w.skyU.night.value = night; w.skyU.rot.value = SPIN(t); w.skyU.sunDir.value.set(-.5, .66, -.56).normalize().applyAxisAngle(V(0, 1, 0), -SPIN(t) + .01 * t);
  const r = w.rig; r.sun.intensity = lerp(4.4, .05, night); r.hemi.intensity = lerp(.35, .06, night); r.fill.intensity = lerp(.35, .05, night);
  r.sun.color.set('#ffe2b8'); w.scene.environmentIntensity = lerp(.42, .04, night);
  const fog = w.scene.fog as THREE.Fog; fog.color.copy(untone('#c3d6e6')).lerp(untone('#141a30'), night);
  for (const U of w.lavaU) { U.time.value = t; }
  // channel lava: flows; in the L11 cut-away the tube below the crack drains (downstream end goes dry)
  const L11 = t > HIT2 && t < 42.4; w.lavaU[0].dryX.value = L11 ? lerp(640, 731, ss(HIT2 + .9, 41.9, t)) : -1e9; w.lavaU[0].dryLo.value = 600;
  w.lavaU[0].cool.value = .55 * ss(54.5, 56, t);
  // tongue at the town fence
  w.tongueU.front.value = frontX(t); w.tongueU.cool.value = tongueCool(t);
  w.tubeLamp.intensity = t > 36.2 && t < 42.32 ? 2600 * (1 - .75 * ss(HIT2 + .9, 41.9, t)) : 0;
  w.frontLamp.intensity = t > 29 && t < 35.4 ? (110 + 500 * night) * (1 - .8 * tongueCool(t)) : 0;
  // spill beside the channel after each hit at the top (L07; again in the L11 replay)
  const spillR = t < 35.3 ? 36 * ss(HIT1 + .2, 31.5, t) : 30 * ss(HIT2 + .3, 41.4, t);
  w.spillU.rad.value = spillR;
  // the cut-away block slides out toward -Z (L10-L11), the near roof slices hide while it is open
  const open = t > CUT0 - .1 && t < 42.32; const slide = open ? ss(CUT0, CUT0 + .9, t) : 0;
  w.cut.position.copy(w.cut0).add(V(0, 0, -150 * slide)); w.cut.visible = slide < .999;
  for (const c of w.crust) { const fg = c.o.getObjectByName(`roof-foreground-0${c.i}`); if (fg) fg.visible = !(open && slide > .5); }
  // crust slabs: blown up at the L07 hit (slabs 4-6), intact again for the L10 replay, slabs 6-7 at the L11 crack
  for (const c of w.crust) { const blown7 = c.i >= 4 && c.i <= 6 && t > HIT1 && t < 35.3, blown11 = (c.i === 6 || c.i === 7) && t > HIT2 && t < 42.4;
    const k = blown7 ? t - HIT1 : blown11 ? t - HIT2 : -1; c.o.position.copy(c.p0); c.o.rotation.copy(c.r0); c.o.visible = true;
    if (k > 0) { const d = V(rnd(c.i, 1) - .5, 1, rnd(c.i, 2) - .5), sp = 26 + 10 * rnd(c.i, 3);
      c.o.position.add(V(d.x * sp * k, sp * k - 9.8 * k * k, d.z * sp * k)); c.o.rotation.set(c.r0.x + k * 3 * rnd(c.i, 4), c.r0.y + k * 2, c.r0.z + k * 2.5 * rnd(c.i, 5)); c.o.visible = k < 2.5; } }
  // planes
  const ld = w.lead; ld.visible = t < 3.2 || (t > 25.9 && t < 30); if (ld.visible) { orient(ld, leadPos(t), leadVel(t), t < 12 ? .55 : -.12 - .2 * ss(26.3, 27, t)); spinProps(ld, t * 60); }
  for (let i = 1; i <= 4; i++) { const b = ld.getObjectByName(`bomb-${i}`); if (b) b.visible = t < 12 ? !(i === 1 && t > REL0) : t < REL1 + .06 * (i - 1); }
  w.wing.forEach((p, i) => { p.visible = t > 25.9 && t < 29.8; if (!p.visible) return; const m = leadMat(t - .05 * i), q = WING_OFF[i].clone().applyMatrix4(m);
    p.position.copy(q); p.quaternion.setFromRotationMatrix(m); p.rotateZ(.04 * Math.sin(t * 1.3 + i)); spinProps(p, t * 55 + i); });
  w.bombs.forEach((b, i) => { const p = bombAt(w, i, t); b.visible = !!p; if (p) { const n = bombAt(w, i, t + .02) ?? p.clone().add(V(0, -1, 0)); orient(b, p, n.sub(p).normalize()); } });
  const onField = t > 21.3 && t < 26.2; w.field.visible = onField; w.parked.forEach((p, i) => { p.visible = onField; spinProps(p, 70 * Math.max(0, t - (22.0 + .28 * i)) ** 1.5); });
  w.roll.forEach((p, i) => { p.visible = onField; p.position.copy(FIELD).add(V(rollX(i, t), rollY(i, t), -30)); p.rotation.set(-.12 * ss(0, 1, rollY(i, t) - .16), Math.PI / 2, 0, 'YXZ'); spinProps(p, 80 * Math.max(0, t - 22.2) ** 1.4); });
  // town: the crate drop on "town", the fence post tips and burns on "coming"
  const drop = t - 7.72; w.pine.forEach(p => { p.o.position.copy(p.p0); p.o.rotation.set(0, 0, 0); if (drop > 0 && t < 30) { const k = Math.min(drop, 1.2), a = rnd(p.i, 3) * 6.28;
    p.o.position.add(V(Math.cos(a) * 1.6 * k, Math.max(-.5, .9 * k - 4.9 * k * k) * 0, Math.sin(a) * 1.6 * k)); p.o.position.y = Math.max(p.p0.y - .42, p.p0.y + 1.2 * k - 4.9 * k * k); p.o.rotation.set(k * 4, 0, k * 3); } });
  const tip = ss(30.95, 31.6, t); w.post.rotation.set(0, 0, tip * 1.25);
  const pp = w.post.getWorldPosition(V(0, 0, 0)); w.postFire.at([pp.x - .3 * tip, pp.y + .6 - .2 * tip, pp.z], t, t > 30.9 && t < 35.4 ? ss(30.9, 31.3, t) * (1 - .9 * tongueCool(t)) : 0);
  // vent fountain and plume; the smoke ring on the last word
  w.vent.at([w.ventP.x, w.ventP.y, w.ventP.z], t, 1);
  const rk = t - 55.25; w.ring.visible = rk > 0; if (rk > 0) { const g = 1 - Math.exp(-rk * 1.6); w.ring.position.copy(w.ventP).add(V(0, 20 + 70 * g, 0)); w.ring.scale.setScalar(30 + 90 * g); (w.ring.material as THREE.MeshStandardMaterial).opacity = .9 * (1 - .5 * g); }
  // hut props
  if (w.crank) w.crank.rotation.x = t > 11.6 && t < 13.2 ? (t - 11.6) * 14 : 0;
  if (w.drum) w.drum.rotation.x = t * .6; if (w.pen) w.pen.rotation.y = .08 * Math.sin(t * 23) * (1 + 2 * bump(t, 9.5, 10, 13, 14));
  w.hutLamp.intensity = t > 9.6 && t < 21.3 ? 14 : 0;
  // explosions + debris + spray
  for (const b of w.booms) b.at([b.p.x, b.p.y, b.p.z], t - b.t > 6 ? -1 : t - b.t);
  const puffs: Puff[] = [], sm: Puff[] = [];
  burst(puffs, t, HIT0, 100, 70, O1.clone(), {size: 3.2, spread: 18, rise: 26, life: 1.8, stagger: .1});
  burst(puffs, t, HIT1, 300, 110, SPOT.clone(), {size: 4, spread: 26, rise: 34, life: 2.2, stagger: .25});
  if (t > HIT1 && t < 35.3) burst(puffs, t, HIT1 + .3, 500, 80, SPOT.clone().add(V(16, 2, 14)), {size: 2.6, spread: 9, rise: 12, life: 1.4, stagger: 4.5});   // the spill keeps gushing
  burst(puffs, t, HIT2, 700, 70, V(737, 432, 8), {size: 2.4, spread: 12, rise: 20, life: 1.6, stagger: .2});
  if (t > HIT2 && t < 42.4) burst(puffs, t, HIT2 + .2, 800, 90, V(737, 431, 10), {size: 1.8, spread: 5, rise: 10, life: 1.1, stagger: 2.8});
  for (let j = 0; j < 9; j++) burst(sm, t, -2 + j * 6.5, 1000 + j * 40, 26, w.ventP.clone().add(V(0, 10, 0)), {size: 46, spread: 40, rise: 230, life: 9, stagger: 6});
  burst(sm, t, HIT1 + .4, 1500, 30, SPOT.clone(), {size: 16, spread: 22, rise: 60, life: 6, stagger: .6});
  burst(sm, t, HIT0 + .4, 1600, 24, O1.clone(), {size: 14, spread: 18, rise: 50, life: 5, stagger: .5});
  const fogF = w.scene.fog as THREE.Fog; w.dust.set(puffs, cam, fogF, 1.4); w.smoke.set(sm, cam, fogF, 1 - .7 * night);
  // garden hose: the nozzle runs, the kid's poke opens a jet into the man's face, the nozzle sputters dry
  const M = new THREE.Matrix4(), P = V(0, 0, 0), Sc = V(1, 1, 1), Q = new THREE.Quaternion(); let n = 0;
  if (t > 42.2 && t < 46.8) { const flowN = 1 - ss(45.3, 46.0, t), jet = ss(44.55, 44.75, t), face = TOWN.clone().add(V(55.7, 1.55, -27.1));
    for (let i = 0; i < 500; i++) { const k = ((t * 1.4 + rnd(i, 1)) % 1); let ok = false;
      if (i < 220) { if (rnd(i, 2) < flowN) { P.copy(w.nozzle).add(V(.35 * k + (rnd(i, 3) - .5) * .12 * k, .35 * k - .7 * k * k, 1.6 * k)); ok = P.y > TOWN.y + .05; } }
      else if (jet > 0) { const s = k * jet; P.copy(w.hole).lerp(face, s).add(V((rnd(i, 4) - .5) * .25 * s, 1.1 * Math.sin(Math.PI * s) * 1.2, (rnd(i, 5) - .5) * .25 * s)); ok = true; }
      if (!ok) continue; Sc.setScalar(.7 + .8 * rnd(i, 6)); M.compose(P, Q, Sc); w.water.setMatrixAt(n++, M); } }
  w.water.count = n; w.water.instanceMatrix.needsUpdate = true;
  // confetti over the cheering street
  let nc = 0; if (t > 47.3 && t < 48.4) for (let i = 0; i < 400; i++) { const k = t - 47.35 - .25 * rnd(i, 1); if (k < 0) continue;
    P.copy(TOWN).add(V(-14 + 32 * rnd(i, 2) + Math.sin(k * 3 + i) * .4, 9 - 2.2 * k + 3 * rnd(i, 3), -6 + 12 * rnd(i, 4)));
    Q.setFromEuler(new THREE.Euler(k * 7 + i, k * 5, i)); Sc.setScalar(2); M.compose(P, Q, Sc); w.confetti.setMatrixAt(nc++, M); }
  w.confetti.count = nc; w.confetti.instanceMatrix.needsUpdate = true;
};

// ---------------- camera ----------------
const frameM = (w: World, f: F, t: number) => { switch (f) {
  case 'W': return new THREE.Matrix4();
  case 'T': return new THREE.Matrix4().makeTranslation(TOWN.x, TOWN.y, TOWN.z);
  case 'F': return new THREE.Matrix4().makeTranslation(FIELD.x, FIELD.y, FIELD.z);
  case 'H': w.hut.updateMatrixWorld(true); return w.hut.matrixWorld.clone();
  case 'P': return leadMat(t);
  case 'B': { const p = bombAt(w, t < 12 ? 0 : 1, Math.min(t, t < 12 ? HIT0 : HIT1 + .1)) ?? (t < 12 ? O1 : SPOT); return new THREE.Matrix4().makeTranslation(p.x, p.y, p.z); } } };
const keyWorld = (w: World, k: Key, t: number) => { const m = frameM(w, k.f, t), ml = k.lf ? frameM(w, k.lf, t) : m;
  return {p: V(k.p[0], k.p[1], k.p[2]).applyMatrix4(m), l: V(k.l[0], k.l[1], k.l[2]).applyMatrix4(ml), fov: k.fov}; };
const cr = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, s: number) => { const s2 = s * s, s3 = s2 * s, L = c.distanceTo(b);
  const m1 = c.clone().sub(a).multiplyScalar(L / Math.max(1e-6, L + b.distanceTo(a))), m2 = d.clone().sub(b).multiplyScalar(L / Math.max(1e-6, L + d.distanceTo(c)));
  return V(0, 0, 0).addScaledVector(b, 2 * s3 - 3 * s2 + 1).addScaledVector(m1, s3 - 2 * s2 + s).addScaledVector(c, -2 * s3 + 3 * s2).addScaledVector(m2, s3 - s2); };
const camAt = (w: World, t: number) => {
  const run = RUNS.find(r => t < KEYS[r.b].t) ?? RUNS[RUNS.length - 1];
  const ta = KEYS[run.a].t, tb = KEYS[run.b].t, tau = ta + smooth((t - ta) / (tb - ta)) * (tb - ta);
  let i = run.a; while (i < run.b - 1 && tau >= KEYS[i + 1].t) i++;
  const s = clamp01((tau - KEYS[i].t) / (KEYS[i + 1].t - KEYS[i].t));
  const g = (j: number) => keyWorld(w, KEYS[Math.max(run.a, Math.min(run.b, j))], t);
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
  return {p: cr(a.p, b.p, c.p, d.p, s), l: cr(a.l, b.l, c.l, d.l, s), fov: lerp(b.fov, c.fov, s)}; };
const SHAKES: [number, number, number][] = [[HIT0, 1.0, .02], [HIT1, 1.2, .016], [HIT2, .8, .012], [0, 2.4, .0025], [25.97, 2.2, .003]];
const shakeAt = (t: number) => SHAKES.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0);

// ---------------- the cast per frame ----------------
const blinkAt = (t: number) => (t % 3.1) < .12;
const act = (a: Actor, t: number, expr: Expr, opts: Partial<FrontOpts> = {}, extra?: Costume, outfit?: Outfit) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .15 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, outfit ?? a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, costume: extra ? dress(a.c, extra) : a.c, ...opts, look})); };
const show = (a: Actor, on: boolean) => { a.k.mesh.visible = on; const sh = a.k.mesh.userData.shadow as THREE.Object3D | undefined; if (sh) sh.visible = on && !a.k.mesh.userData.fixed; return on; };
const handsTo = (hx: number, hy: number): FrontOpts['armPose'] => (side, S, g) => { const H: [number, number] = [g.tcx + hx * g.u + side * 12 * g.u, g.torsoBot + hy * g.u];
  return [S, [(S[0] + H[0]) / 2 + side * 14 * g.u, (S[1] + H[1]) / 2 + 8 * g.u], H]; };
const point = (up: number): FrontOpts['armPose'] => (side, S, g) => side === 1 ? [S, [S[0] + 40 * g.u, S[1] - up * .2 * g.HH], [S[0] + 82 * g.u, S[1] - up * .45 * g.HH]] : null;
const armsUp: FrontOpts['armPose'] = (side, S, g) => [S, [S[0] + side * 30 * g.u, S[1] - .35 * g.HH], [S[0] + side * 38 * g.u, S[1] - .85 * g.HH]];
const salute: FrontOpts['armPose'] = (side, S, g) => side === 1 ? [S, [S[0] + 46 * g.u, S[1] - .05 * g.HH], [g.tcx + 34 * g.u, S[1] - .62 * g.HH]] : null;
const phone: FrontOpts['armPose'] = (side, S, g) => side === -1 ? [S, [S[0] - 30 * g.u, S[1] + .1 * g.HH], [g.tcx - 34 * g.u, S[1] - .5 * g.HH]] : [S, [S[0] + 40 * g.u, S[1] + .15 * g.HH], [S[0] + 70 * g.u, S[1] + .05 * g.HH]];
const hipsOn: FrontOpts['armPose'] = (side, S, g) => [S, [S[0] + side * 34 * g.u, S[1] + .3 * g.HH], [g.tcx + side * 30 * g.u, g.torsoBot - 6 * g.u]];
const folded: FrontOpts['armPose'] = (side, S, g) => [S, [S[0] + side * 26 * g.u, S[1] + .35 * g.HH], [g.tcx - side * 20 * g.u, S[1] + .3 * g.HH]];
const talkAt = (t: number, line: string, w0: number, w1: number) => { const ws = W.filter(w => w.line === line).slice(w0, w1 + 1);
  return ws.some(w => t >= w.start - .03 && t <= w.end) ? .35 + .65 * Math.abs(Math.sin(t * 17)) : 0; };

const setCast = (w: World, t: number, cam: THREE.Vector3) => {
  const C = w.cast, near = (a: Actor, d = 140) => a.k.mesh.getWorldPosition(V(0, 0, 0)).distanceTo(cam) < d;
  // pilots (cards fixed upright in the plane's own frame, turned toward the camera about the plane's up axis)
  w.pilots.forEach((a, i) => { const par = a.k.mesh.parent!; const on = par.visible && near(a, 220); if (!show(a, on)) return;
    const cl = par.worldToLocal(cam.clone()); a.k.mesh.rotation.set(0, Math.atan2(cl.x - a.k.mesh.position.x, cl.z - a.k.mesh.position.z), 0);
    const yank = i === 0 && t < 12 && t > 1.0 && t < 1.6, after = i === 0 && t < 12 && t >= 1.6;
    act(a, t, t > 26 && t < 27 ? 'determined' : yank ? 'strain' : after ? 'grin' : t < 12 ? 'determined' : 'determined',
      {armPose: yank ? handsTo(30, -40) : handsTo(0, -46), armFront: true, look: -.3}); });
  // Jaggar in the hut: cranks the phone and shouts (L03)
  if (show(C.jagHut, t > 9.6 && t < 14.05 && near(C.jagHut, 30))) act(C.jagHut, t, t < 12.0 ? 'determined' : t < 13.1 ? 'grin' : 'smug', {armPose: phone, armFront: true, talk: t > 12.0 && t < 13.9 ? .4 + .6 * Math.abs(Math.sin(t * 15)) : 0, look: -.35}, receiver());
  // Jaggar at the window with the map (L04-L05)
  if (show(C.jagWin, t > 14.05 && t < 21.3)) { const laugh = t > 15.5 && t < 17.6;
    act(C.jagWin, t, t < 15.5 ? 'determined' : laugh ? 'sheepish' : t < 19.3 ? 'smug' : 'wink', {armPose: handsTo(0, -60), armFront: true, talk: t < 15.2 ? talkAt(t, 'L04', 0, 4) : 0, look: .15}, t < 19.3 ? mapHeld() : pencil(1)); }
  // the crowd outside the hut laughs (L04)
  w.crowdHut.forEach((a, i) => { if (!show(a, t > 13.9 && t < 17.9 && near(a, 60))) return; const laugh = t > 15.62 + .07 * i;
    act(a, t, laugh ? (i % 3 === 1 ? 'mock' : 'laugh') : 'suspicious', {armPose: laugh ? (i % 2 ? hipsOn : handsTo(0, -40)) : folded, look: .3 * (i % 3 - 1), talk: laugh ? .3 + .5 * Math.abs(Math.sin(t * 14 + i)) : 0}); });
  // Patton salutes (L06)
  if (show(C.patton, t > 23.6 && t < 26.0)) act(C.patton, t, t > 25.25 ? 'proud' : 'determined', {armPose: t > 25.2 ? salute : hipsOn, look: .1});
  // the town: stares up at the glow (L02), waits through the nights (L09), cheers (L13)
  const L02 = t > 6.8 && t < 9.7, L09 = t > 31.6 && t < 35.4, L13 = t > 46.65 && t < 48.35;
  w.crowd.forEach((a, i) => { const on = (L02 || (L09 && i < 7) || L13) && near(a, 90); if (!show(a, on)) return;
    const baseX = [-15, -13, -11.5, -16.5, -9.5, -8, -7, -12.5, -14.5][i];
    if (L09) { a.k.mesh.position.x = 60 + 6 * i + 2 * Math.sin(t * 1.3 + i); a.k.mesh.position.z = (i % 2 ? -3 : 3) + Math.sin(t * .9 + i); }
    else { a.k.mesh.position.x = baseX + (L13 ? 18 : 0); a.k.mesh.position.z = [3, -1.5, 3.8, -2.5, .5, -2.5, 3, 6.2, 1][i]; }
    if (L02) act(a, t, t > 7.7 ? (i % 3 === 0 ? 'panic' : 'shock') : 'worried', {armPose: i === 8 ? point(.8) : i === 2 && t > 7.7 ? handsTo(0, -150) : undefined, look: .5});
    else if (L09) { const done = t > 34.7; act(a, t, done ? 'delighted' : NIGHT(t) > .3 ? 'exhausted' : 'worried', {armPose: done ? armsUp : undefined, look: .4}); }
    else act(a, t, i % 2 ? 'delighted' : 'laugh', {armPose: armsUp, wave: Math.sin(t * 8 + i), look: 0}); });
  if (show(C.jagTown, L13)) act(C.jagTown, t, 'proud', {armPose: armsUp, look: 0});
  if (show(C.kidLava, t > 33.6 && t < 35.4)) act(C.kidLava, t, t > 34.75 ? 'delighted' : 'suspicious', {armPose: point(-.2), look: .5}, pencil(1));
  // garden hose (L12)
  const L12 = t > 42.2 && t < 46.9, wet = t > 44.75;
  if (show(C.hose, L12)) act(C.hose, t, t > 46.0 ? 'suspicious' : wet ? 'shock' : 'content', {look: t > 45.4 ? -.6 : .3}, wet ? soaked() : undefined);
  if (show(C.kidHose, L12)) act(C.kidHose, t, t > 44.7 ? (t > 46 ? 'sheepish' : 'delighted') : 'suspicious', {armPose: point(-.6), look: .6}, pencil(1));
  // schoolroom (L13-L14): the geologist writes; Jaggar storms in; they argue
  const sch = t > 48.25 && t < 55.0;
  if (show(C.geo, sch)) { const writing = t > 49.3 && t < 51.7, arg = t > 52.1; C.geo.k.mesh.position.x = lerp(73.9, 73.0, ss(51.9, 52.4, t));
    act(C.geo, t, arg ? (t > 53.7 ? 'mock' : 'stern') : writing ? 'suspicious' : 'smug', {armPose: writing ? point(.7) : arg ? point(.2) : folded, talk: arg ? .3 + .6 * Math.abs(Math.sin(t * 13)) : 0, look: arg ? -.6 : writing ? .5 : -.2}, writing ? chalk(1) : undefined); }
  if (show(C.jagSchool, t > 51.9 && t < 55.0)) { C.jagSchool.k.mesh.position.x = lerp(69.4, 71.9, ss(51.9, 52.4, t));
    act(C.jagSchool, t, t > 53.2 ? 'mock' : 'determined', {armPose: point(.3), talk: .3 + .6 * Math.abs(Math.sin(t * 15 + 1)), look: .6}, mapHeld()); }
};

// ---------------- in-world writing ----------------
const drawMap = (w: World, t: number) => { const x = ss(12.85, 13.2, t), c = ss(20.3, 20.95, t), key = `${x.toFixed(2)}|${c.toFixed(2)}`; if (key === w.map.last) return; w.map.last = key;
  const g = w.map.c.getContext('2d')!; g.clearRect(0, 0, 512, 268); g.lineCap = 'round'; g.strokeStyle = '#d0201c';
  // the X near the vent (L03) and the circle round the secret spot just below it (L05)
  if (x > 0) { g.lineWidth = 16; const a = 360, b = 80, s = 34; g.beginPath(); g.moveTo(a - s, b - s); g.lineTo(a - s + 2 * s * Math.min(1, x * 2), b - s + 2 * s * Math.min(1, x * 2));
    if (x > .5) { const k = (x - .5) * 2; g.moveTo(a + s, b - s); g.lineTo(a + s - 2 * s * k, b - s + 2 * s * k); } g.stroke(); }
  if (c > 0) { g.lineWidth = 11; g.beginPath(); g.ellipse(300, 150, 58, 40, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2.1 * c); g.stroke(); }
  w.map.tex.needsUpdate = true; };
const drawBoard = (w: World, t: number) => { const k = ss(49.45, 51.55, t), key = k.toFixed(2); if (key === w.board.last) return; w.board.last = key;
  const g = w.board.c.getContext('2d')!; g.clearRect(0, 0, 1024, 470); const txt = 'COINCIDENCE?', n = Math.floor(k * txt.length + .001);
  g.fillStyle = 'rgba(244,241,234,.92)'; g.font = 'bold 150px LilitaOneLocal, Arial Black, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  const full = g.measureText(txt).width; g.fillText(txt.slice(0, n), 512 - full / 2, 210);
  if (k > .98) { g.strokeStyle = 'rgba(244,241,234,.85)'; g.lineWidth = 9; g.beginPath(); g.moveTo(512 - full / 2, 300); g.lineTo(512 + full / 2, 296); g.stroke(); }
  w.board.tex.needsUpdate = true; };

// ---------------- overlays ----------------
const captionAt = (t: number) => { const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .2); if (idx < 0) return '';
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 2) * 2;
  return W.slice(g, g + 2).filter(w => w.line === W[idx].line).map(w => w.word.replace(/^"|[.,!?:"]+$/g, '').replace(/"/g, '').replace(/\.\.\.$/, '')).join(' ').toUpperCase(); };
const ASH = (t: number) => bump(t, 21.6, 21.85, 22.05, 22.45);

let LIB: Record<string, THREE.Object3D> = {}, FX: Fx = {};
export type DebugCam = {t: number; p: number[]; l: number[]; fov: number; f?: F; lf?: F};
export const VolcanoShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
  const canvas = useRef<HTMLCanvasElement>(null), snap = useRef<HTMLCanvasElement>(null), frame0 = useCurrentFrame(), frame = cam ? Math.round(cam.t * FPS) : frame0, {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture} | null>(null), [handle] = useState(() => delayRender('assets', {timeoutInMilliseconds: 240000}));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(id => ld.loadAsync(staticFile(`vb/${id}.glb`)).then(g => [id, g.scene] as const))), new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')),
      loadFx(p => staticFile(`lib/${p}`)), document.fonts.load('120px LilitaOneLocal').catch(() => null)])
      .then(([a, env, fx]) => { LIB = Object.fromEntries(a); FX = fx; setSt({env}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; w?: World; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current, t = frame / FPS;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false);
      R.w = buildWorld(LIB, R.renderer, st.env, FX); R.camera = new THREE.PerspectiveCamera(40, width / height, .05, 14000); R.camera.layers.enable(NOINK);
      const {composer, lens} = makePost(R.renderer, R.w.scene, R.camera, width, height); R.composer = composer; R.lens = lens; }
    const w = R.w!, camera = R.camera!;
    const renderAt = (c: {p: THREE.Vector3; l: THREE.Vector3; fov: number}, shake: number) => {
      const dist = c.p.distanceTo(c.l); c.l.add(V(Math.sin(t * 71) * shake * dist, Math.sin(t * 53 + 1) * shake * dist, 0));
      camera.fov = c.fov; camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.l); camera.near = dist > 300 ? 1 : .05; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      w.sky.position.copy(c.p); setWorld(w, t, c.p);
      const sun = w.rig.sun, ext = THREE.MathUtils.clamp(dist * .8, 12, 700);
      sun.target.position.copy(c.l); sun.position.copy(c.l).add(V(-.5, .66, -.56).normalize().multiplyScalar(1400));
      Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext, near: 10, far: 3000}); sun.shadow.camera.updateProjectionMatrix();
      setCast(w, t, c.p); drawMap(w, t); drawBoard(w, t);
      w.scene.updateMatrixWorld(true); faceCards(w.scene, camera);
      R.lens!.focus = dist; R.lens!.cInf = 3.2 * (1 - ss(14, 40, dist));
      R.composer!.render(); };
    setWorld(w, t, V(0, 0, 0)); w.scene.updateMatrixWorld(true);
    const fade = cam ? null : XFADES.find(([a, b]) => t >= a && t < b);
    if (fade && snap.current) { renderAt(camAt(w, fade[0] - .002), 0); const g = snap.current.getContext('2d')!; snap.current.width = width; snap.current.height = height; g.drawImage(canvas.current!, 0, 0, width, height);
      snap.current.style.opacity = String(1 - smooth((t - fade[0]) / (fade[1] - fade[0]))); } else if (snap.current) snap.current.style.opacity = '0';
    const c = cam ? keyWorld(w, K(t, cam.f ?? 'W', cam.p, cam.l, cam.fov, {lf: cam.lf}), t) : camAt(w, t);
    renderAt(c, cam ? 0 : shakeAt(t));
  }, [frame, width, height, st, cam]);
  const t = frame / FPS, cap = captionAt(t), sc = width / 1080, wb = whipBlur(t), fl = flashAt(t), ash = ASH(t);
  return <AbsoluteFill style={{background: '#000'}}>
    <svg width="0" height="0" style={{position: 'absolute'}}><filter id="whip"><feGaussianBlur stdDeviation={`${(14 * wb * sc).toFixed(1)} ${(60 * wb * sc).toFixed(1)}`} /></filter></svg>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block', filter: wb > .02 ? 'url(#whip)' : undefined}} />
    <canvas ref={snap} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0}} />
    {ash > .01 && <AbsoluteFill style={{opacity: ash}}><svg viewBox="0 0 1080 1920" width="100%" height="100%"><defs><filter id="ash" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="40" /></filter></defs>
      <g filter="url(#ash)">{Array.from({length: 14}, (_, i) => <circle key={i} cx={(rnd(i, 1) * 1300 - 110 + t * 300 * (rnd(i, 2) - .5)).toFixed(0)} cy={(rnd(i, 3) * 2100 - 90).toFixed(0)} r={(260 + 260 * rnd(i, 4)).toFixed(0)}
        fill={['#4a4542', '#6b6560', '#2f2b29'][i % 3]} />)}</g></svg></AbsoluteFill>}
    {fl > .01 && <AbsoluteFill style={{background: '#fff4d8', opacity: .85 * fl}} />}
    {cap && <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '29%'}}>
      <div style={{fontFamily: 'LilitaOneLocal, Arial Black, sans-serif', fontSize: 104 * sc, color: '#fff', WebkitTextStroke: `${14 * sc}px #111`, paintOrder: 'stroke fill',
        letterSpacing: 1 * sc, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 ${6 * sc}px 0 rgba(0,0,0,.35)`}}>{cap}</div></AbsoluteFill>}
  </AbsoluteFill>;
};
