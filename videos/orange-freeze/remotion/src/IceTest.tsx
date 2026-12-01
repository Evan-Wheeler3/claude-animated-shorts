// Look test: the cartoon ice shell around a whole orange tree, at night (frame 0) and at sunrise (frame 1).
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {NOINK} from '../../../../templates/bridge/ink';
import {lightRig, makePost} from './kit/world';
import {iceShell} from './ice';

export const IceTest: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null), frame = useCurrentFrame(), {width, height} = useVideoConfig();
  const [h] = useState(() => delayRender('ice'));
  useLayoutEffect(() => { (async () => {
    const ld = new GLTFLoader(), [tree, iced, ground, ring, env] = await Promise.all(['orange-tree', 'orange-tree-iced', 'grove-ground', 'horizon-ring']
      .map(k => ld.loadAsync(staticFile(`of/${k}.glb`)).then(g => g.scene)).concat([new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')) as never]) as never) as [THREE.Group, THREE.Group, THREE.Group, THREE.Group, THREE.DataTexture];
    const r = new THREE.WebGLRenderer({canvas: ref.current!, antialias: false, preserveDrawingBuffer: true}); r.setSize(width, height, false);
    const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, width / height, .05, 2000); cam.layers.enable(NOINK);
    const night = frame === 0, rig = lightRig(r, s, env, {night});
    if (night) { s.background = new THREE.Color('#0d1b3a'); rig.hemi.intensity = .5; const moon = new THREE.DirectionalLight('#a9c8ff', 2.2); moon.position.set(-6, 10, -4); moon.castShadow = true; s.add(moon); }
    else { rig.sun.color.set('#ffc27a'); rig.sun.position.set(-12, 3, -6); s.background = new THREE.Color('#f6c48a'); }
    s.add(ground, ring);
    for (const [x, z, t] of [[0, 0, iced], [-3.2, 2.5, iced.clone(true)], [3.2, 2.5, iced.clone(true)], [-3.2, -3, iced.clone(true)]] as const) {
      const o = (t as THREE.Group); o.position.set(x, 0, z); s.add(o); o.traverse(m => { if (m.name.startsWith('ice_') || m.name === 'icicles') m.visible = false; if (/^orange_\d+$/.test(m.name)) { m.scale.setScalar(1.8); m.traverse(q => { const qm = q as THREE.Mesh; if (qm.isMesh) { const mt = (qm.material as THREE.MeshStandardMaterial).clone(); mt.color.set('#ff8a1c'); mt.emissive.set('#ff6a00'); mt.emissiveIntensity = .25; qm.material = mt; } }); } const mm = m as THREE.Mesh; if (mm.isMesh) mm.castShadow = mm.receiveShadow = true; });
      const sh = iceShell(o, {seed: x + z}); sh.group.position.add(o.position); s.add(sh.group); sh.set(1); }
    void tree;
    cam.position.set(1.6, 1.4, -6.8); cam.lookAt(0, 1.3, 0);
    const {composer} = makePost(r, s, cam, width, height); composer.render(); continueRender(h);
  })().catch(e => { console.error(e); continueRender(h); }); }, [frame]);
  return <AbsoluteFill style={{background: '#000'}}><canvas ref={ref} style={{width: '100%', height: '100%'}} /></AbsoluteFill>;
};
