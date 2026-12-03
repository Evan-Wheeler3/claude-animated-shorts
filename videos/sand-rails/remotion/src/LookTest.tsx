// Look v3 test for sand-rails (2026-12-03): hand-drawn ink, iris eyes, cel-shaded heads, painted hair, v3 outfits, golden
// low sun on snow, bloom. Stand-in set (no Codex assets yet): snow plane, one track, pines, a sun glow.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, type Expr, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import {Card, faceCards} from './kit/cards';
import {lightRig, makePost, refStyle} from './kit/world';
import {bowtie, capBadge, collar, dress, glasses, neckerchief, overalls, pocketPen, tie, waistcoat} from './kit/costume';
import type {Costume} from '../../../../templates/bridge/toon';

export const CONDUCTOR = refStyle({jacket: '#c9d6e6', pants: '#3d5f9a', boots: '#3a2a20', hat: 'cap', cap: '#2a3a66', buttons: '#e2b64a', iris: '#7a4a2a', hand: true} as Outfit);
export const COMPETITOR = refStyle({jacket: '#f1ece0', pants: '#3b3540', boots: '#2a1d18', hat: 'hair', hair: '#2b211c', hairStyle: 'slick', moustache: '#2b211c', stache: 'handlebar', build: 'stout', iris: '#3f7a4a', hand: true} as Outfit);
export const GRANDPA = refStyle({jacket: '#7d6a9e', pants: '#5a5048', boots: '#3a2a20', hat: 'hair', hair: '#bcb6ad', hairStyle: 'balding', moustache: '#bcb6ad', stache: 'walrus', brows: '#bcb6ad', iris: '#5b86c9', hand: true} as Outfit);
export const COSTUME: Record<string, Costume> = {
  conductor: dress(collar(), overalls(), neckerchief(), capBadge()),
  competitor: dress(collar(), waistcoat('#9b3a2e'), bowtie()),
  grandpa: dress(collar(), tie(), pocketPen('#7d6a9e'), glasses()),
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const LookTest: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null), frame = useCurrentFrame(), {width, height} = useVideoConfig();
  const [env, setEnv] = useState<THREE.DataTexture | null>(null), [h] = useState(() => delayRender('env'));
  useLayoutEffect(() => { new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')).then(e => { setEnv(e); continueRender(h); }); }, [h]);
  useLayoutEffect(() => {
    if (!env) return;
    const renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); renderer.setSize(width, height, false);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, width / height, .05, 3000); camera.layers.enable(NOINK);
    const rig = lightRig(renderer, scene, env, {pal: 'sunrise'});
    rig.sun.color.set('#ffc07a'); rig.sun.intensity = 4.2; if (frame === 0) rig.sun.position.set(-9, 5, 4); else rig.sun.position.set(-7, 6, -6);   // frame 0 sunrise behind-left, frame 1 sun in front-left rig.hemi.color.set('#b9cfff'); rig.hemi.intensity = .55; rig.fill.color.set('#8fb0ff'); rig.fill.intensity = .5;
    scene.fog = new THREE.Fog('#f2d9c0', 25, 140);
    const snow = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({color: '#e9e6ea', roughness: .8})); snow.rotation.x = -Math.PI / 2; snow.receiveShadow = true; scene.add(snow);
    const m = (c: string, r = .6, mt = 0) => new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: mt});
    for (const x of [-.72, .72]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.08, .14, 80), m('#9aa3ad', .3, .8)); r.position.set(x + 2.2, .27, 10); r.castShadow = r.receiveShadow = true; scene.add(r); }
    for (let i = 0; i < 70; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(2.4, .14, .25), m('#6b4a32', .9)); s.position.set(2.2, .13, -20 + i * .7); s.receiveShadow = s.castShadow = true; scene.add(s); }
    for (let i = 0; i < 14; i++) { const x = -14 + (i * 7.3) % 30, z = 14 + (i * 5.7) % 26, hgt = 4 + (i % 3) * 1.5, t = new THREE.Mesh(new THREE.ConeGeometry(hgt * .32, hgt, 7), m('#2f6b45', .8)); t.position.set(x, hgt / 2, z); t.castShadow = true; scene.add(t);
      const b = new THREE.Mesh(new THREE.SphereGeometry(1.4, 14, 10), m('#f3f6ff', .9)); b.scale.y = .35; b.position.set(x + 1.5, 0, z - 1); scene.add(b); }
    const glow = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd9a0').multiplyScalar(6)})); glow.position.set(-120, 22, 110); glow.layers.set(NOINK); scene.add(glow);
    const cast: [Outfit, Costume, number, Expr, number][] = [[CONDUCTOR, COSTUME.conductor, -.82, 'smug', 3], [COMPETITOR, COSTUME.competitor, 0, 'mock', 5], [GRANDPA, COSTUME.grandpa, .82, 'nervous', 7]];
    for (const [o, c, x, expr, seed] of cast) { const k = new Card(1.75, 1.2); k.light(); k.mesh.position.set(x, 0, 0); scene.add(k.mesh);
      k.draw((p: Pen) => bodyFront(p, o, {mode: 'stand', expr, seed, costume: c, facing: 0, look: 0, time: 1})); }
    camera.position.set(0, 1.35, -5.2); camera.lookAt(V(0, 1.1, 0)); camera.updateMatrixWorld(); scene.updateMatrixWorld(true); faceCards(scene, camera);
    const {composer, lens} = makePost(renderer, scene, camera, width, height, {v3: true}); lens.focus = 5.2; lens.cInf = 4;
    composer.render();
    return () => { composer.dispose(); renderer.dispose(); };
  }, [env, frame, width, height]);
  return <AbsoluteFill style={{background: '#000'}}><canvas ref={canvas} style={{width: '100%', height: '100%'}} /></AbsoluteFill>;
};
