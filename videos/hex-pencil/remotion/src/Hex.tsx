// Why Pencils Have Six Sides (script v2, owner-approved 2026-12-02). 12 pictures on voice B, ~40 s.
// K22 (LEARNINGS): a simple build. One room, two tilted drafting desks; the PENCILS act (built in code, src/pencil.ts),
// the two people only react (cards, no hand work). Diagrams are SVG overlays.
// Layout: cameras on -Z looking +Z (screen-left = +X). Her desk at +X (screen-left), his at -X; the door behind his desk.
// Desk tops slope down toward -Z (the camera side); pencils lie across the slope (axis along X) and roll toward -Z.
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
import {captionActive, captionCss, captionWord, lightRig, loadCaptionFont, makePost, refStyle} from './kit/world';
import {FPS, SHOTS, TOTAL, clamp01, kick, lerp, shotAt, smooth, tw} from './story';
import {LEN, brokenTip, pencil, wobble, type Pencil} from './pencil';
import words from '../../voice/words.json';
const LOOK3 = false;   // hex shipped in look v2; sand-rails on uses look v3

export const HEX_FRAMES = TOTAL;
loadCaptionFont(staticFile('lib/fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
const T = (line: string, i = 0) => Math.round(tw(line, i) * FPS);
const A = (pic: number) => SHOTS.find(s => s.pic === pic)!.a;
const FONT = 'LilitaOneLocal, Arial Black, sans-serif';
const CAPTION_MID = '35%';
const IDS = ['hp/drafting-office', 'hp/drafting-desk', 'hp/desk-props'];
type Ctx = {scene: THREE.Scene; camera: THREE.PerspectiveCamera; env: THREE.DataTexture; renderer: THREE.WebGLRenderer; look: number[]; dof: number};
type Upd = (f: number, l: number, u: number) => void;
const cam = (c: Ctx, p: number[], t: number[], fov = 40) => { c.look = t; c.camera.fov = fov; c.camera.updateProjectionMatrix(); c.camera.position.set(p[0], p[1], p[2]); c.camera.lookAt(t[0], t[1], t[2]); };
const pop = (f: number, f0: number) => f < f0 ? 0 : 1 + .35 * Math.exp(-6 * (f - f0) / FPS) * Math.cos(18 * (f - f0) / FPS) - Math.exp(-14 * (f - f0) / FPS);
const shadows = <O extends THREE.Object3D>(o: O) => { o.traverse(x => { const m = x as THREE.Mesh; if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const G = 9.8, FLOOR = .057;   // the office floor's top surface (Codex model)

// ---------- models (Codex; simple stand-ins until they arrive) ----------
let LIB: Record<string, THREE.Group> = {};
const box = (w: number, h: number, d: number, c: string, p: number[]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({color: c, roughness: .8})); m.position.set(p[0], p[1], p[2]); return m; };
const TILT = 12 * Math.PI / 180;
/** a drafting desk (Codex model, or a stand-in) + its slope frame: a group whose +X runs along the low edge, -Z runs
 *  downhill along the top surface, +Y is the surface normal, origin on the surface at the centre of the low edge */
type Desk = {g: THREE.Group; top: THREE.Object3D; slope: THREE.Group; depth: number; lowY: number};
const desk = (s: THREE.Scene, x: number, z: number): Desk => {
  let g: THREE.Group, top: THREE.Object3D;
  if (LIB['hp/drafting-desk']) { g = shadows(LIB['hp/drafting-desk'].clone(true)); top = g.getObjectByName('top') ?? g; }
  else { g = new THREE.Group(); for (const [dx, dz] of [[-.55, -.35], [.55, -.35], [-.55, .35], [.55, .35]]) g.add(box(.06, .9, .06, '#8a5a35', [dx, .45, dz]));
    top = new THREE.Group(); top.position.set(0, .86, -.4); const pl = box(1.2, .035, .82, '#e9d8b4', [0, 0, .41]); top.add(pl); top.rotation.x = -TILT; g.add(top); shadows(g); }
  g.position.set(x, LIB['hp/drafting-office'] ? FLOOR : 0, z); s.add(g); g.updateMatrixWorld(true);
  // find the top surface by ray casts (works whatever way the model stores the tilt)
  const ray = new THREE.Raycaster(), hit = (zz: number) => { ray.set(V(x, 3, zz), V(0, -1, 0)); const h = ray.intersectObject(top, true)[0]; return h ? h.point : null; };
  const bb = new THREE.Box3().setFromObject(top); let lo = hit(bb.min.z + .03), hi = hit(bb.max.z - .03);
  if (!lo || !hi) { lo = V(x, .86, bb.min.z); hi = V(x, .86 + Math.tan(TILT) * (bb.max.z - bb.min.z), bb.max.z); }
  const ang = Math.atan2(hi.y - lo.y, hi.z - lo.z), slope = new THREE.Group(); slope.position.set(x, lo.y, lo.z - .03 * Math.cos(ang)); slope.rotation.x = -ang;
  s.add(slope); return {g, top, slope, depth: hi.distanceTo(lo) + .06, lowY: lo.y};
};
type Room = {door?: THREE.Object3D; hers: Desk; his: Desk; props?: THREE.Group};
const HERS_X = .85, HIS_X = -.85, DESK_Z = 1.2;
const office = (c: Ctx): Room => { const s = c.scene, rig = lightRig(c.renderer, s, c.env);
  rig.sun.position.set(5, 7, -6); rig.sun.target.position.set(0, .8, 1.5); s.add(rig.sun.target); rig.hemi.intensity = 1.1; rig.hemi.color.set('#fff4e0'); s.environmentIntensity = .7; rig.sun.intensity = 5.5;
  s.background = new THREE.Color('#f4e6cf'); s.fog = null;
  let door: THREE.Object3D | undefined;
  if (LIB['hp/drafting-office']) { const o = shadows(LIB['hp/drafting-office'].clone(true)); s.add(o); door = o.getObjectByName('door') ?? undefined; }
  else { s.add(box(9, .05, 8, '#b98a5a', [0, -.025, 1]), box(9, 3, .1, '#f2e3c8', [0, 1.5, 3.6]), box(.1, 3, 8, '#efdcbc', [4.2, 1.5, 1]), box(.1, 3, 8, '#efdcbc', [-4.2, 1.5, 1]));
    const d = new THREE.Group(); d.position.set(-1.9, 0, 3.52); d.add(box(.9, 2.1, .05, '#8a5a35', [.45, 1.05, 0])); s.add(d); door = d; shadows(s); }
  const hers = desk(s, HERS_X, DESK_Z), his = desk(s, HIS_X, DESK_Z);
  let props: THREE.Group | undefined; if (LIB['hp/desk-props']) props = LIB['hp/desk-props'];
  return {door, hers, his, props};
};
/** a library node, re-centred on x/z, bottom at y = 0 */
const part = (k: string, name: string) => { const src = LIB[k]?.getObjectByName(name); if (!src) return null; const o = src.clone(true); o.position.set(0, 0, 0); o.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(o); o.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); const g = new THREE.Group(); g.add(o); return shadows(g); };

/** put a pencil on a desk slope: u = distance up the slope from the low edge, x along the edge; roll = angle about its axis */
const onSlope = (d: Desk, p: Pencil, x: number, u: number, roll = 0, lift = 0) => { if (p.g.parent !== d.slope) d.slope.add(p.g);
  p.g.position.set(x, p.r() + lift, u); p.g.rotation.set(roll, 0, 0); };
/** a round pencil let go at u0 (m up the slope) at time t0: rolls down, off the low edge, falls to the floor.
 *  Returns the world position and roll angle at time t; `gone` once it has hit the floor */
const rollOff = (d: Desk, p: Pencil, x: number, u0: number, t: number) => {
  const a = 2 / 3 * G * Math.sin(TILT), tEdge = Math.sqrt(2 * u0 / a);
  if (t <= tEdge) { const u = u0 - .5 * a * t * t; onSlope(d, p, x, u, (u0 - u) / p.r()); return false; }
  // flying: leave the edge with speed v along the slope (downhill = -Z, down)
  const v = a * tEdge, ft = t - tEdge; d.slope.updateMatrixWorld(true);
  const edge = d.slope.localToWorld(V(x, p.r(), 0));
  if (p.g.parent !== d.slope.parent) d.slope.parent!.add(p.g);
  const vz = -v * Math.cos(TILT), vy = -v * Math.sin(TILT), y = Math.max(FLOOR + p.r(), edge.y + vy * ft - .5 * G * ft * ft);
  p.g.position.set(edge.x, y, edge.z + vz * ft); p.g.rotation.set(u0 / p.r() + ft * v / p.r(), 0, 0); return y <= FLOOR + p.r() + 1e-3;
};

// ---------- cast ----------
const ARCH = refStyle({jacket: '#2f9e9a', pants: '#3b3f5c', boots: '#4a3428', hat: 'hair', hair: '#4a2f22', buttons: '#f1e6cf', dress: '#2f9e9a', ...(LOOK3 ? {iris: '#4f8a3a'} : {})});
const COWORKER = refStyle({jacket: '#d9a23a', pants: '#4a4a52', boots: '#3a2a20', hat: 'hair', hair: '#b8742e', buttons: '#7a5a2a', ...(LOOK3 ? {iris: '#5b86c9'} : {})});
const blinkAt = (t: number) => (t % 3.1) < .12;
type Actor = {k: Card; o: Outfit; seed: number; cur?: Expr; from?: Expr; at: number};
const actor = (c: Ctx, at: THREE.Vector3, o: Outfit, seed: number, h = 1.75): Actor => { const k = new Card(h, 1.2); if (LOOK3) k.shade = {side: 1}; k.mesh.position.copy(at); c.scene.add(k.mesh); return {k, o, seed, at: -9}; };
const act = (a: Actor, t: number, expr: Expr, opts: Partial<Parameters<typeof bodyFront>[2]> = {}) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .18 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, ...opts, look})); };
const talkAt = (sec: number, line: string, w0: number, w1: number) => { const ws = W.filter(w => w.line === line).slice(w0, w1 + 1);
  return ws.some(w => sec >= w.start - .03 && sec <= w.end) ? .35 + .65 * Math.abs(Math.sin(sec * 17)) : 0; };
const ARCH_AT = V(HERS_X + 1.05, FLOOR, DESK_Z - .55), CO_AT = V(HIS_X - 1.05, FLOOR, DESK_Z - .55);

// ---------- the 12 pictures ----------
const B: Record<number, (c: Ctx) => Upd> = {
  // 1 L01 "An architect sanded six flat sides onto her pencil.": FRAME 0, macro: a round yellow pencil on her desk grows
  //   six flat faces one at a time (sanding "shff" each). No hands.
  1: c => { const r = office(c), p = pencil('#f2b705', 0); onSlope(r.hers, p, 0, .32);
    const dust = Array.from({length: 18}, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.0016, 6, 4), new THREE.MeshStandardMaterial({color: '#f3d9a8', transparent: true})); c.scene.add(m); return m; });
    const t0 = T('L01', 2) / FPS - .15, step = .32;
    return (f, l) => { const sec = f / FPS, k = clamp01((sec - t0) / (step * 6)), n = Math.floor(k * 6 + 1e-6), face = clamp01((k * 6 - n) * 1.6);
      p.setHex(Math.min(1, (n + face) / 6) * .999 + (k >= 1 ? .001 : 0)); onSlope(r.hers, p, 0, .32, -n * Math.PI / 3 * .15);
      p.g.updateMatrixWorld(true); const c0 = p.g.getWorldPosition(V(0, 0, 0));
      dust.forEach((m, i) => { const age = (sec - t0 - Math.floor(i / 3) * step) % (step * 2), on = sec > t0 && k < 1.05 && age >= 0 && age < .5;
        m.visible = on; if (on) { m.position.set(c0.x + (i % 3 - 1) * .05 + age * .08 * Math.sin(i), c0.y + .012 + age * .1, c0.z - .012 - age * .05); (m.material as THREE.MeshStandardMaterial).opacity = 1 - age * 2; } });
      c.dof = 3; const push = smooth(sec / 3); cam(c, [c0.x - .26 + .05 * push, c0.y + .045, c0.z - .07], [c0.x - .06, c0.y, c0.z], 34); }; },
  // 2 L02 "Her coworker laughs. 'Pencils are supposed to be round.'": medium on him, laughing, then smug on the quote
  2: c => { const r = office(c), co = actor(c, CO_AT, COWORKER, 5); const q = T('L02', 3);
    return (f, l) => { const t = l / FPS, sec = f / FPS; act(co, t, f < q ? 'delighted' : 'smug', {talk: talkAt(sec, 'L02', 3, 8), look: .5});
      co.k.mesh.position.y = f < q ? .015 * Math.abs(Math.sin(t * 14)) : 0; c.dof = 3; cam(c, [CO_AT.x + .15, 1.45, CO_AT.z - 2.6], [CO_AT.x, 1.3, CO_AT.z], 40); }; },
  // 3 L03 "But their desks are tilted.": side-on, both desks in profile; a tilt arc pops on "tilted"
  3: c => { const r = office(c); return (f, l) => { const t = l / FPS; c.dof = 0; cam(c, [2.7, 1.05, DESK_Z - 1.2], [0, .85, DESK_Z + .2], 40); }; },
  // 4 L03 "Every time the coworker sets his pencil down, it rolls right off.": his green round pencil appears on his desk
  //   ("sets ... down") and rolls down the slope, off the edge
  4: c => { const r = office(c), p = pencil('#2f8f5b', 0), go = T('L03', 13);
    return (f, l) => { const t = (f - go) / FPS; if (t < 0) { onSlope(r.his, p, 0, .5, 0, Math.max(0, .05 * (1 - smooth(l / 10)))); } else rollOff(r.his, p, 0, .5, t);
      c.dof = 2; cam(c, [HIS_X - .3, 1.12, DESK_Z - .7], [HIS_X, .9, DESK_Z - .05], 40); }; },
  // 5 L03 "Snap. Another broken tip.": floor level: the pencil lands point-first, the tip snaps off
  5: c => { const r = office(c), p = pencil('#2f8f5b', 0), tip = brokenTip(); c.scene.add(p.g, tip); const hitF = T('L03', 17) + 4;
    const X0 = HIS_X, Z0 = DESK_Z - .9;
    return (f, l) => { const t = (f - hitF) / FPS; p.tip.visible = t < 0; tip.visible = t >= 0;
      if (t < 0) { p.g.position.set(X0, FLOOR + .02 + LEN * .45 * Math.sin(.6) + -t * 2.6, Z0); p.g.rotation.set(0, Math.PI / 2, -.6); }
      else { const b = Math.max(0, Math.sin(Math.min(1, t / .25) * Math.PI)) * .03; p.g.position.set(X0, FLOOR + .008 + b, Z0); p.g.rotation.set(0, Math.PI / 2, -.6 * Math.max(0, 1 - t * 5));
        tip.position.set(X0 + t * .3, FLOOR + .01 + Math.max(0, .12 * t * 4 - G * t * t), Z0 - LEN * .5 - t * .25); tip.rotation.set(t * 20, t * 8, 0); }
      c.dof = 3; cam(c, [X0 + .35, FLOOR + .1, Z0 - .45], [X0, FLOOR + .05, Z0 - .12], 38); }; },
  // 6 L04 "Then someone slams the door. Both desks shake.": wide; the door behind his desk slams, both desks jolt
  6: c => { const r = office(c), slam = T('L04', 2) + 3;
    return (f, l) => { const k = clamp01((f - slam + 8) / 8); if (r.door) { r.door.userData.r0 ??= r.door.rotation.y; r.door.rotation.y = r.door.userData.r0 + lerp(1.1, 0, k * k); }
      for (const d of [r.hers, r.his]) { const j = kick(f - slam, .012); d.g.position.x = (d === r.hers ? HERS_X : HIS_X) + j; d.slope.position.x = (d === r.hers ? HERS_X : HIS_X) + j; }
      c.dof = 0; cam(c, [kick(f - slam, .02) - .9, 1.7, -4.6], [-.9, 1.05, 1.8], 48); }; },
  // 7 L04 "His pencils roll off the edge. Hers just wobble... and stay.": both desk tops; his three round pencils roll off,
  //   her three hex pencils rock on their flats and settle
  // 7 L04 "His pencils roll off the edge.": his three round pencils roll off
  7: c => { const r = office(c), mine = [-.3, 0, .3].map(() => pencil('#2f8f5b', 0)), go = A(7) + 3;
    return (f, l) => { const t = (f - go) / FPS; mine.forEach((p, i) => { if (t < 0) onSlope(r.his, p, 0, .02 + i * .15); else rollOff(r.his, p, 0, .02 + i * .15, t - i * .12); });
      c.dof = 2; cam(c, [HIS_X + .06, 1.32, DESK_Z - 1.15], [HIS_X - .05, .86, DESK_Z - .05], 40); }; },
  // 8 L04 "Hers just wobble... and stay.": her three hex pencils rock on their flats and settle
  8: c => { const r = office(c), hers = [-.3, 0, .3].map(() => pencil('#f2b705', 1)), wob = T('L04', 16);
    return (f, l) => { const w = (f - wob) / FPS; hers.forEach((p, i) => { const a = wobble(w - i * .07, .3, 5); onSlope(r.hers, p, 0, .02 + i * .15); p.g.position.y += p.r() * Math.sin(a) * .6; p.g.rotation.x = -a; });
      c.dof = 2; cam(c, [HERS_X - .2, 1.32, DESK_Z - 1.15], [HERS_X - .1, .86, DESK_Z - .05], 40); }; },
  // 9 L05 "Here's why.": reaction: architect smug, coworker stunned
  9: c => { const r = office(c), a = actor(c, V(.33, FLOOR, DESK_Z - 1.0), ARCH, 2, 1.7), co = actor(c, V(-.33, FLOOR, DESK_Z - 1.0), COWORKER, 5);
    return (f, l) => { const t = l / FPS; act(a, t, 'smug', {look: -.5}); act(co, t, 'shock', {look: .6}); c.dof = 1; cam(c, [0, 1.3, DESK_Z - 4.4 + .3 * smooth(t / 2)], [0, 1.1, DESK_Z - 1.0], 42); }; },
  // 10-16 diagrams (SVG overlays): 10-11 round, 12-14 hexagon, 15-16 the wood strip
  ...Object.fromEntries([10, 11, 12, 13, 14, 15, 16].map(n => [n, (c: Ctx) => { c.scene.background = new THREE.Color('#f4e6cf'); return () => cam(c, [0, 1, -3], [0, 1, 0], 40); }])),
  // 17 L08 "That's why most pencils today have six sides.": a cup full of hex pencils on his desk
  17: c => { const r = office(c), cupAt = r.his.slope.localToWorld(V(.35, 0, .2));
    const cup = part('hp/desk-props', 'pencil-cup'); const holder = new THREE.Group(); holder.position.copy(cupAt); c.scene.add(holder); if (cup) { cup.scale.setScalar(2.1); holder.add(cup); }
    else holder.add(shadows(new THREE.Mesh(new THREE.CylinderGeometry(.05, .045, .11, 20, 1, true), new THREE.MeshStandardMaterial({color: '#d9573f', side: THREE.DoubleSide}))).translateY(.055));
    const cols = ['#f2b705', '#2f8f5b', '#f2b705', '#2f8f5b', '#2f8f5b', '#f2b705', '#2f8f5b'];
    cols.forEach((col, i) => { const p = pencil(col, 1); p.g.rotation.z = Math.PI / 2 + (i - 3) * .06; p.g.rotation.y = i * .9; p.g.position.set(Math.cos(i * 2.4) * .04, .12 + LEN * .4, Math.sin(i * 2.4) * .04); holder.add(p.g); });
    return (f, l) => { const t = l / FPS; c.dof = 2; cam(c, [cupAt.x + .1 - .04 * smooth(t / 2.5), cupAt.y + .3, cupAt.z - .8 + .15 * smooth(t / 2.5)], [cupAt.x, cupAt.y + .15, cupAt.z], 40); }; },
  // 18 L08 "Even the coworker switched.": the coworker beside his desk, sheepish; his own green pencil on the slope is now
  //   six-sided and sits still
  18: c => { const r = office(c), co = actor(c, CO_AT.clone().add(V(.25, 0, 0)), COWORKER, 5), p = pencil('#2f8f5b', 1); onSlope(r.his, p, 0, .25);
    return (f, l) => { const t = l / FPS; act(co, t, t > .3 ? 'sheepish' : 'content', {look: .5}); c.dof = 1.5; cam(c, [HIS_X - .7, 1.3, DESK_Z - 3.3], [HIS_X - .45, 1.0, DESK_Z - .3], 40); }; },
};
const placeholder = (c: Ctx): Upd => { office(c); return () => cam(c, [0, 1.6, -3], [0, 1, 1], 44); };

// ---------- overlays ----------
const captionAt = (t: number) => { const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .25); if (idx < 0) return {words: [] as string[], active: -1};
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 3) * 3;
  const grp = W.slice(g, g + 3).filter(w => w.line === W[idx].line);
  const active = grp.findIndex(w => t >= w.start - .03 && t < w.end + .08);
  return {words: grp.map(w => w.word.replace(/\.\.\.|[.,!?:"]/g, '')), active}; };
const Tag: React.FC<{s: string; col: string; x: string; y: string; sc: number; k: number; size?: number}> = ({s, col, x, y, sc, k, size = 76}) => <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${sc * k})`,
  fontFamily: FONT, fontSize: size, color: col, WebkitTextStroke: '10px #111', paintOrder: 'stroke fill', whiteSpace: 'pre', textAlign: 'center', lineHeight: 1.05}}>{s}</div>;
const ink = '#1d1a18';
const hexPts = (cx: number, cy: number, r: number, rot = 0) => Array.from({length: 6}, (_, i) => { const a = rot + Math.PI / 6 + i * Math.PI / 3; return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`; }).join(' ');
/** 9: a circle on a desk line: one contact point; the line tilts a hair and the circle rolls away */
const RoundDiag: React.FC<{f: number; zoom: number}> = ({f, zoom}) => { const tl = (f - T('L05', 13)) / FPS, tilt = 4 * smooth(clamp01(tl / .4)), roll = tl > .3 ? .5 * 260 * (tl - .3) ** 2 : 0;
  const cx = 540 + roll, R0 = 150, glow = f >= T('L05', 9) ? 1 : 0;
  return <AbsoluteFill style={{background: '#f4e6cf'}}><svg viewBox="0 0 1080 1920" width="100%" height="100%"><g transform={`translate(540 1060) scale(${zoom}) translate(-540 -1060)`}>
    <g transform={`rotate(${tilt} 540 1100)`}><rect x={-200} y={1100} width={1480} height={60} fill="#c8955f" stroke={ink} strokeWidth={10} />
      <g transform={`translate(${cx} ${1100 - R0}) rotate(${roll / R0 * 57.3})`}><circle r={R0} fill="#f2b705" stroke={ink} strokeWidth={12} /><circle r={R0 * .55} fill="#e9c08f" stroke={ink} strokeWidth={8} /><circle r={R0 * .18} fill="#2b2b30" /></g>
      {glow > 0 && tl < .2 && <circle cx={540} cy={1100} r={26} fill="#ff5a3c" stroke={ink} strokeWidth={6} />}</g>
  </g>
  </svg></AbsoluteFill>; };
/** 10: a hexagon sits on a face; a ghost hexagon tips over the corner, its centre must climb (dotted arc, "UP"); the little tilt can't */
const HexDiag: React.FC<{f: number; zoom: number}> = ({f, zoom}) => { const t = (f - A(12)) / FPS, R0 = 165, base = 1100, cx = 540, cy = base - R0 * Math.cos(Math.PI / 6);
  const piv = [cx + R0 / 2, base], ghost = f >= T('L06', 14) ? smooth(clamp01((f - T('L06', 14)) / 20)) * 30 : 0;
  const tilt = f >= T('L06', 20) ? 4 * smooth(clamp01((f - T('L06', 20)) / 10)) : 0, rock = f >= T('L06', 22) ? 3 * Math.exp(-(f - T('L06', 22)) / 12) * Math.abs(Math.sin((f - T('L06', 22)) / 3)) : 0;
  return <AbsoluteFill style={{background: '#f4e6cf'}}><svg viewBox="0 0 1080 1920" width="100%" height="100%"><g transform={`translate(540 1060) scale(${zoom}) translate(-540 -1060)`}>
    <g transform={`rotate(${tilt} 540 1100)`}><rect x={-200} y={base} width={1480} height={60} fill="#c8955f" stroke={ink} strokeWidth={10} />
      {ghost > 0 && (() => { const th = ghost / 57.3, dx = cx - piv[0], dy = cy - piv[1], ex = piv[0] + dx * Math.cos(th) - dy * Math.sin(th), ey = piv[1] + dx * Math.sin(th) + dy * Math.cos(th);
        return <g opacity={.5}><path d={`M ${cx} ${cy} A ${R0} ${R0} 0 0 1 ${ex} ${ey}`} fill="none" stroke="#d64545" strokeWidth={10} strokeDasharray="20 14" />
          <polygon points={hexPts(cx, cy, R0, -Math.PI / 6)} transform={`rotate(${ghost} ${piv[0]} ${piv[1]})`} fill="#f2b705" stroke={ink} strokeWidth={10} strokeDasharray="24 14" /></g>; })()}
      <g transform={`rotate(${rock} ${piv[0]} ${piv[1]})`}><polygon points={hexPts(cx, cy, R0, -Math.PI / 6)} fill="#f2b705" stroke={ink} strokeWidth={12} /><polygon points={hexPts(cx, cy, R0 * .55, -Math.PI / 6)} fill="#e9c08f" stroke={ink} strokeWidth={8} /><circle cx={cx} cy={cy} r={R0 * .18} fill="#2b2b30" /></g>
      {f >= T('L06', 0) && f < T('L06', 9) && <rect x={cx - R0 / 2} y={base - 8} width={R0} height={16} fill="#ff5a3c" />}
      <circle cx={piv[0]} cy={piv[1]} r={f >= T('L06', 17) ? 20 : 0} fill="#ff5a3c" stroke={ink} strokeWidth={6} /></g>
  </g>
  </svg></AbsoluteFill>; };
/** 11: the same strip of wood: 8 round pencils (waste shaded) vs 9 hexagons, packed */
const SlatDiag: React.FC<{f: number; both: boolean}> = ({f, both}) => { const t = (f - A(15)) / FPS, W0 = 900, x0 = 90, r8 = W0 / 16, a9 = W0 / 18;
  return <AbsoluteFill style={{background: '#f4e6cf'}}><svg viewBox="0 0 1080 1920" width="100%" height="100%"><g transform={both ? "" : "translate(540 698) scale(1.15) translate(-540 -598)"}>
    {[620, 1060].filter((_, k) => both || !k).map((y, k) => <rect key={k} x={x0} y={y} width={W0} height={156} rx={8} fill="#e2b77f" stroke={ink} strokeWidth={10} />)}
    {Array.from({length: 8}, (_, i) => t > .1 + i * .05 && <circle key={i} cx={x0 + r8 + i * r8 * 2} cy={620 + 78} r={r8 - 4} fill="#f2b705" stroke={ink} strokeWidth={7} />)}
    {Array.from({length: 9}, (_, i) => both && f >= T('L07', 5) + i * 2 && <polygon key={i} points={hexPts(x0 + a9 + i * a9 * 2, 1060 + 78, a9 / Math.cos(Math.PI / 6) - 3, 0)} fill="#f2b705" stroke={ink} strokeWidth={7} />)}
    <text x={540} y={590} textAnchor="middle" fontFamily={FONT} fontSize={90} fill="#ffffff" stroke={ink} strokeWidth={14} paintOrder="stroke">8</text>
    {both && f >= T('L07', 5) && <text x={540} y={1030} textAnchor="middle" fontFamily={FONT} fontSize={90} fill="#ffd23a" stroke={ink} strokeWidth={14} paintOrder="stroke">9</text>}
  </g>
  </svg></AbsoluteFill>; };

export const HexShort: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture} | null>(null);
  const [handle] = useState(() => delayRender('assets'));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(id => ld.loadAsync(staticFile(`${id}.glb`)).then(g => [id, g.scene] as const).catch(() => null))), new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')),
      document.fonts.load('120px LilitaOneLocal').catch(() => null)])
      .then(([a, env]) => { LIB = Object.fromEntries(a.filter(Boolean) as [string, THREE.Group][]); setSt({env}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; pic?: number; scene?: THREE.Scene; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur; upd?: Upd; ctx?: Ctx}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false); }
    const shot = shotAt(frame);
    if (R.pic !== shot.pic) {
      R.composer?.dispose();
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, width / height, .01, 120); camera.layers.enable(NOINK);
      const ctx: Ctx = {scene, camera, env: st.env, renderer: R.renderer, look: [0, 0, 0], dof: 0};
      R.upd = (B[shot.pic] ?? placeholder)(ctx);
      const {composer, lens} = makePost(R.renderer, scene, camera, width, height, {v3: LOOK3});
      Object.assign(R, {pic: shot.pic, scene, camera, composer, lens, ctx});
    }
    const local = frame - shot.a;
    R.upd!(frame, local, local / Math.max(1, shot.b - shot.a - 1)); R.camera!.updateMatrixWorld();
    R.upd!(frame, local, local / Math.max(1, shot.b - shot.a - 1)); R.camera!.updateProjectionMatrix();
    R.lens!.focus = R.camera!.position.distanceTo(new THREE.Vector3(...R.ctx!.look)); R.lens!.cInf = R.ctx!.dof;
    R.camera!.updateMatrixWorld(); R.scene!.updateMatrixWorld(true); faceCards(R.scene!, R.camera!);
    R.composer!.render();
  }, [frame, width, height, st]);
  const cap = captionAt(frame / FPS), capText = cap.words.join(' '), sc = width / 1080, pic = shotAt(frame).pic;
  return <AbsoluteFill style={{background: '#000'}}>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block'}} />
    {pic === 10 && <RoundDiag f={frame} zoom={1.45} />}
    {pic === 11 && <RoundDiag f={frame} zoom={1.1} />}
    {pic === 12 && <HexDiag f={frame} zoom={1.45} />}
    {pic === 13 && <HexDiag f={frame} zoom={1.15} />}
    {pic === 14 && <HexDiag f={frame} zoom={1.0} />}
    {pic === 15 && <SlatDiag f={frame} both={false} />}
    {pic === 16 && <SlatDiag f={frame} both />}
    {pic === 3 && frame >= T('L03', 4) && <Tag s="TILTED" col="#ffd23a" x="50%" y="22%" sc={sc} k={pop(frame, T('L03', 4))} size={96} />}
    {pic === 5 && frame >= T('L03', 17) + 4 && <Tag s="SNAP!" col="#ff5a3c" x="50%" y="24%" sc={sc} k={pop(frame, T('L03', 17) + 4)} size={110} />}
    {pic === 10 && frame >= T('L05', 9) && <Tag s="1 THIN LINE" col="#ff5a3c" x="50%" y="22%" sc={sc} k={pop(frame, T('L05', 9))} size={84} />}
    {pic === 12 && frame >= T('L06', 5) && <Tag s="A FLAT FACE" col="#ffd23a" x="50%" y="22%" sc={sc} k={pop(frame, T('L06', 5))} size={84} />}
    {pic === 13 && frame >= T('L06', 16) && <Tag s="UP" col="#d64545" x="72%" y="36%" sc={sc} k={pop(frame, T('L06', 16))} size={110} />}
    {pic === 14 && frame >= T('L06', 23) && <Tag s="STAYS PUT" col="#ffd23a" x="50%" y="22%" sc={sc} k={pop(frame, T('L06', 23))} size={90} />}
    {pic === 16 && frame >= T('L07', 7) && <Tag s="LESS WASTE" col="#ffd23a" x="50%" y="20%" sc={sc} k={pop(frame, T('L07', 7))} size={90} />}
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: CAPTION_MID}}><div style={{transform: `scale(${sc * 1.12})`, transformOrigin: '50% 100%', display: 'flex', justifyContent: 'center', width: '100%'}}><div style={captionCss(capText)}>
      {cap.words.map((w, i) => <span key={i} style={i === cap.active ? {...captionWord, ...captionActive} : captionWord}>{w}</span>)}</div></div></AbsoluteFill>
  </AbsoluteFill>;
};
export {INK};
