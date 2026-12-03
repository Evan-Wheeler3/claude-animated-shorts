// sand-rails stage 3: Codex models in the real scene, locked look (STYLE-LOCK.md), with the approved cast, for owner
// verification before the shots are built. Frames: 0 yard wide, 1 competitor in his cab window, 2 wheel on a sanded
// rail, 3 diner with grandpa and the wet-floor sign.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, type Costume, type Expr, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import {Card, faceCards} from './kit/cards';
import {lightRig, makePost, shadowAll, softShade} from './kit/world';
import {dressYard, sandSpill} from './yard';
import {CONDUCTOR, COMPETITOR, GRANDPA, COSTUME} from './LookTest';

const IDS = ['rail-yard', 'locomotive', 'flatcar-crates', 'diner', 'beach-props'];
export const CON_X = 2.25, COMP_X = -2.25, RAIL_Y = .35, GAUGE_C = .7595;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** a locomotive clone with its own body paint */
const loco = (lib: Record<string, THREE.Group>, paint: string) => {
  const g = shadowAll(lib['locomotive'].clone(true));
  g.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; const mats = (Array.isArray(m.material) ? m.material : [m.material]).map(x => {
    if (x.name === 'body_paint') { const c = (x as THREE.MeshStandardMaterial).clone(); c.color.set(paint); return c; } return x; });
    m.material = Array.isArray(m.material) ? mats : mats[0]; });
  return g;
};
type Who = {o: Outfit; c: Costume; seed: number};
const WHO: Record<string, Who> = {con: {o: CONDUCTOR, c: COSTUME.conductor, seed: 3}, comp: {o: COMPETITOR, c: COSTUME.competitor, seed: 5}, gp: {o: GRANDPA, c: COSTUME.grandpa, seed: 7}};
const person = (scene: THREE.Scene, w: Who, at: THREE.Vector3, expr: Expr, extra: Partial<Parameters<typeof bodyFront>[2]> = {}) => {
  const k = new Card(1.75, .5); k.light(); k.mesh.position.copy(at); scene.add(k.mesh);
  k.draw((p: Pen) => bodyFront(p, w.o, {mode: 'stand', expr, seed: w.seed, costume: w.c, time: 1, ...extra})); return k;
};

export const Verify: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null), frame = useCurrentFrame(), {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture; lib: Record<string, THREE.Group>; pines: THREE.Group[]} | null>(null);
  const [handle] = useState(() => delayRender('assets'));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(id => ld.loadAsync(staticFile(`sr/${id}.glb`)).then(g => [id, g.scene] as const))), new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')),
      Promise.all([1, 2, 3, 4, 5].map(i => ld.loadAsync(staticFile(`lib/stylized-nature-megakit/pine-${i}.glb`)).then(g => g.scene)))])
      .then(([a, env, pines]) => { for (const [, g] of a) softShade(g); setSt({env, lib: Object.fromEntries(a), pines}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  useLayoutEffect(() => {
    if (!st) return; const {lib} = st;
    const renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); renderer.setSize(width, height, false);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, width / height, .03, 3000); camera.layers.enable(NOINK);
    let focus = 8, blur = 3; const diner = frame === 3, rig = lightRig(renderer, scene, st.env, {pal: diner ? 'day' : 'sunrise'});
    const cam = (p: number[], t: number[], fov = 40) => { camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(p[0], p[1], p[2]); camera.lookAt(t[0], t[1], t[2]); };
    const sun = (p: number[], tgt: number[], ext = 18) => { rig.sun.position.set(p[0], p[1], p[2]); rig.sun.target.position.set(tgt[0], tgt[1], tgt[2]); scene.add(rig.sun.target);
      const sc = rig.sun.shadow.camera as THREE.OrthographicCamera; sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = .5; sc.far = 120; sc.updateProjectionMatrix(); rig.sun.shadow.mapSize.set(4096, 4096); rig.sun.shadow.bias = -.0004; };
    if (!diner) {
      rig.sun.color.set('#ffc07a'); rig.sun.intensity = 4.2; rig.hemi.color.set('#b9cfff'); rig.hemi.intensity = .55; rig.fill.color.set('#8fb0ff'); rig.fill.intensity = .5;
      scene.fog = new THREE.Fog('#f2dcc8', 45, 480);
      scene.add(dressYard(lib['rail-yard'], st.pines));
      const blue = loco(lib, '#2f5fa8'), red = loco(lib, '#b8322c'); blue.position.set(CON_X, RAIL_Y, 0); red.position.set(COMP_X, RAIL_Y, 0); scene.add(blue, red);
      for (const x of [CON_X, COMP_X]) { const f = shadowAll(lib['flatcar-crates'].clone(true)); f.position.set(x, RAIL_Y, 10.2); scene.add(f); }
      scene.add(sandSpill(CON_X, -230, 3, 3, [-16, -4]));
      const glow = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd9a0').multiplyScalar(6)})); glow.layers.set(NOINK);
      if (frame === 0) {
        sun([-14, 7, -16], [0, 1, -4]); glow.position.set(-160, 30, -200); scene.add(glow);
        const sack = shadowAll(lib['beach-props'].getObjectByName('sand-sack')!.clone(true)); sack.position.set(CON_X + 1.9, 0, -10.9); sack.rotation.set(-.35, .6, 0); scene.add(sack);
        person(scene, WHO.con, V(CON_X + 1.45, 0, -10.2), 'smug');
        person(scene, WHO.comp, V(COMP_X + 1.0, RAIL_Y + 1.5, .95), 'mock');
        cam([8.5, 4.2, -23], [-.5, 2.2, 2], 42); focus = 14; blur = 1;
      } else if (frame === 4) {
        sun([-14, 9, -16], [0, 1, 0], 30); cam([22, 26, -34], [0, 0, 2], 45); focus = 40; blur = 0;
      } else if (frame === 5) {
        sun([-14, 9, -16], [0, 1, 0], 30); cam([-20, 7, -30], [0, 2, 6], 50); focus = 30; blur = 0;
      } else if (frame === 1) {
        sun([12, 6, -9], [COMP_X, 2, 1]); glow.position.set(150, 25, -170); scene.add(glow);
        person(scene, WHO.comp, V(COMP_X + 1.0, RAIL_Y + 1.5, .95), 'laugh', {headTilt: -8});
        cam([.6, 2.6, -2.4], [COMP_X + .9, 2.55, .9], 40); focus = 4.4; blur = 5;
      } else {
        sun([9, 5, -8], [CON_X, .5, -7]);
        cam([CON_X + 1.9, .9, -11.4], [CON_X + GAUGE_C, .55, -7.2], 36); focus = 4.4; blur = 6;
        blue.position.z = -1.5;
      }
    } else {
      rig.sun.intensity = 2.2; rig.hemi.intensity = 1.0; rig.hemi.color.set('#fff6e6'); scene.environmentIntensity = .55; scene.background = new THREE.Color('#f6efe2'); scene.fog = null;
      sun([14, 6, -2], [0, .5, 0], 6);
      const d = shadowAll(lib['diner'].clone(true)); scene.add(d);
      for (const [x, z] of [[-1.5, -1], [1.5, -1], [-1.5, 1.2], [1.5, 1.2]]) { const l = new THREE.PointLight('#fff1d6', 6, 7, 1.6); l.position.set(x, 2.8, z); scene.add(l); }
      const tray = d.getObjectByName('food-tray')!; const gp = person(scene, WHO.gp, V(.1, .03, -.9), 'panic', {mode: 'march', phase: .3, lift: 70,
        armFront: true, armPose: (side, S, g) => [S, [S[0] + side * 16 * g.u, S[1] + .32 * g.HH], [g.tcx + side * 20 * g.u, S[1] + .28 * g.HH]]});
      gp.mesh.updateMatrixWorld(true); tray.position.set(.1, 1.08, -1.0); tray.rotation.set(.12, 0, -.1);
      cam([-.4, 1.3, -4.6], [.0, 1.0, -.6], 42); focus = 3.8; blur = 4;
    }
    camera.updateMatrixWorld(); scene.updateMatrixWorld(true); faceCards(scene, camera);
    const {composer, lens} = makePost(renderer, scene, camera, width, height); lens.focus = focus; lens.cInf = blur; composer.render();
    return () => { composer.dispose(); renderer.dispose(); };
  }, [frame, width, height, st]);
  return <AbsoluteFill style={{background: '#000'}}><canvas ref={canvas} style={{width: '100%', height: '100%'}} /></AbsoluteFill>;
};
