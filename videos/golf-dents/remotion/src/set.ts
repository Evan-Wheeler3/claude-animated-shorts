// golf-dents set dressing: mown turf (world-space mowing stripes + blotchy colour over a fine blade texture), instanced
// forests from the nature kit, horizon hills + mountains, shoreline reeds, dense grass blades. Owner 2026-12-07: "grass
// and green look stupid ... trees are sparse and a massive flat open field ... spare no expense".
import * as THREE from 'three';
import {canvasTex} from './props';

const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** fine turf detail (one tile = `tile` m): thousands of short blade strokes in a few greens, soil specks */
export const turfTex = (base: string, light: string, dark: string, seed = 1, n = 26000) => canvasTex(1024, 1024, g => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) { const x = 1024 * rnd(i, seed), y = 1024 * rnd(i, seed + 1), r = 60 + 160 * rnd(i, seed + 2), gr = g.createRadialGradient(x, y, 0, x, y, r);
    const c = rnd(i, seed + 3) > .5 ? 'rgba(255,255,200,.06)' : 'rgba(0,30,0,.07)'; gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
    for (const dx of [-1024, 0, 1024]) for (const dy of [-1024, 0, 1024]) g.fillRect(x - r + dx, y - r + dy, 2 * r, 2 * r); }
  for (let i = 0; i < n; i++) { const x = 1024 * rnd(i, seed + 4), y = 1024 * rnd(i, seed + 5), l = rnd(i, seed + 6), a = (rnd(i, seed + 7) - .5) * 1.2, len = 5 + 9 * rnd(i, seed + 8);
    g.strokeStyle = l > .55 ? light : l > .12 ? dark : 'rgba(90,70,40,.5)'; g.globalAlpha = .35 + .45 * rnd(i, seed + 9); g.lineWidth = 1.2 + 1.3 * rnd(i, seed + 10);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len); g.stroke(); }
  g.globalAlpha = 1; });

/** a turf material: detail map tiled every `tile` m in world space + mowing stripes (stripe width m, angle rad, amount)
 *  + checker (a second stripe set at 90 deg) + large blotches. Works on any flat geometry (uses world xz). */
export const turf = (map: THREE.Texture, o: {tile: number; stripe?: number; ang?: number; amt?: number; checker?: boolean; blotch?: number; rough?: number; tint?: string}) => {
  const m = new THREE.MeshStandardMaterial({map, roughness: o.rough ?? .92, color: o.tint ?? '#ffffff'});
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp;
      float th(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float tn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(th(i), th(i + vec2(1, 0)), f.x), mix(th(i + vec2(0, 1)), th(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `
        vec2 wp = vWp.xz; vec4 tA = texture2D(map, wp / ${o.tile.toFixed(3)}); vec4 tB = texture2D(map, wp / ${(o.tile * 3.7).toFixed(3)} + .37);
        vec4 texelColor = mix(tA, tB, .35);
        float ca = cos(${(o.ang ?? 0).toFixed(3)}), sa = sin(${(o.ang ?? 0).toFixed(3)});
        vec2 r = vec2(ca * wp.x - sa * wp.y, sa * wp.x + ca * wp.y);
        float st = ${o.stripe ? `smoothstep(-.06, .06, sin(r.x * 3.14159 / ${o.stripe.toFixed(3)}))` : '0.5'};
        ${o.checker ? `float st2 = smoothstep(-.06, .06, sin(r.y * 3.14159 / ${(o.stripe ?? 1).toFixed(3)})); st = abs(st - st2);` : ''}
        float bl = tn(wp * ${(1 / (o.blotch ?? 9)).toFixed(4)}) * .65 + tn(wp * ${(3 / (o.blotch ?? 9)).toFixed(4)}) * .35;
        texelColor.rgb *= (1. + ${(o.amt ?? 0).toFixed(3)} * (st - .5) * 2.) * (.86 + .28 * bl);
        diffuseColor *= texelColor;`);
  };
  m.customProgramCacheKey = () => `turf${o.tile}${o.stripe}${o.ang}${o.amt}${o.checker}${o.blotch}`;
  return m;
};

/** dense grass blades as one instanced mesh with per-blade colour; place(i) -> [x, z] or null */
export const blades = (n: number, pick: (i: number) => [number, number] | null, o: {h?: number; w?: number; root?: string; tip?: string; lean?: number} = {}) => {
  const H = o.h ?? .16, Wd = o.w ?? .028;
  const geo = new THREE.PlaneGeometry(Wd, H, 1, 4); geo.translate(0, H / 2, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute, col: number[] = [];
  const cr = new THREE.Color(o.root ?? '#1d4a14'), ct = new THREE.Color(o.tip ?? '#8fcf48');
  for (let i = 0; i < pos.count; i++) { const y = Math.max(0, Math.min(1, pos.getY(i) / H)); pos.setX(i, pos.getX(i) * (1 - y * .92)); pos.setZ(i, (o.lean ?? .05) * y * y); const c = cr.clone().lerp(ct, Math.pow(y, .8)); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // grass lights like the ground it grows from: every normal points up (thin tapered blades gave NaN shading)
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({length: pos.count}, () => [0, 1, 0]).flat(), 3));
  // two-sided by geometry (both windings, FrontSide) so the back face keeps the up normal instead of being flipped dark
  { const ix = Array.from(geo.index!.array); geo.setIndex([...ix, ...ix.slice().reverse()]); }
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75}), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); let k = 0;
  for (let i = 0; k < n && i < n * 4; i++) { const p = pick(i); if (!p) continue;
    e.set((rnd(i, 3) - .5) * .6, rnd(i, 4) * 6.28, (rnd(i, 5) - .5) * .6); q.setFromEuler(e); const sc = .55 + .8 * rnd(i, 6);
    m.compose(V(p[0], 0, p[1]), q, V(sc, sc * (.7 + .6 * rnd(i, 7)), sc)); mesh.setMatrixAt(k, m);
    { const v = .75 + .4 * rnd(i, 10), y = (rnd(i, 8) - .5) * .25; c.setRGB(v * (1 + y), v, v * (1 - .5 * rnd(i, 9))); } mesh.setColorAt(k, c); k++; }
  mesh.count = k; mesh.receiveShadow = true; mesh.frustumCulled = false; return mesh;
};

/** instance every mesh of a library model at many transforms ([x, z, rotY, scale]); sits each on y = 0 */
export const forest = (src: THREE.Object3D, xs: [number, number, number, number][], shadows = false) => {
  const root = src.clone(true); root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1); root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), g = new THREE.Group();
  root.traverse(o => { const me = o as THREE.Mesh; if (!me.isMesh) return;
    const im = new THREE.InstancedMesh(me.geometry, me.material, xs.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    xs.forEach(([x, z, ry, s], i) => { q.setFromAxisAngle(V(0, 1, 0), ry); m.compose(V(x, -box.min.y * s, z), q, V(s, s * (.9 + .25 * rnd(i, 11)), s)).multiply(me.matrixWorld); im.setMatrixAt(i, m); });
    im.castShadow = shadows; im.receiveShadow = true; im.frustumCulled = false; g.add(im); });
  return g;
};
/** scatter points in a region at a target density, skipping keep-out(x, z) */
export const scatter = (n: number, x0: number, x1: number, z0: number, z1: number, seed: number, keep: (x: number, z: number) => boolean = () => false, s0 = 1, s1 = 1.6) => {
  const out: [number, number, number, number][] = [];
  for (let i = 0; out.length < n && i < n * 6; i++) { const x = x0 + (x1 - x0) * rnd(i, seed), z = z0 + (z1 - z0) * rnd(i, seed + 1); if (keep(x, z)) continue;
    out.push([x, z, rnd(i, seed + 2) * 6.28, s0 + (s1 - s0) * rnd(i, seed + 3)]); }
  return out; };

/** a ring of rolling forested hills (and a farther ring of blue mountains) to close the horizon */
export const horizon = () => { const g = new THREE.Group();
  const ring = (r0: number, r1: number, hmax: number, seed: number, cA: string, cB: string, seg = 220) => {
    const geo = new THREE.PlaneGeometry(1, 1, seg, 10), p = geo.attributes.position as THREE.BufferAttribute, col: number[] = [];
    const A = new THREE.Color(cA), B = new THREE.Color(cB);
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) + .5, a = u * Math.PI * 2, r = r0 + (r1 - r0) * v;
      const n = .5 + .25 * Math.sin(a * 5 + seed) + .15 * Math.sin(a * 13 + seed * 2) + .1 * Math.sin(a * 31 + seed * 3);
      const h = hmax * n * Math.sin(Math.PI * Math.min(1, v * 1.15)) * (.6 + .4 * Math.sin(a * 3 + seed * 5));
      p.setXYZ(i, Math.cos(a) * r, Math.max(-2, h), Math.sin(a) * r);
      const k = Math.min(1, Math.max(0, .5 + .5 * Math.sin(a * 47 + v * 9 + seed) * Math.sin(a * 19 + seed))); const c = A.clone().lerp(B, k); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide})); m.frustumCulled = false; g.add(m); };
  ring(430, 760, 70, 1, '#2f5a26', '#1e3f1c');
  ring(900, 1350, 260, 4, '#5a7496', '#7d93b0', 160);
  return g; };

/** reeds + cattails along a shoreline segment */
export const reeds = (n: number, pick: (i: number) => [number, number] | null, y: number) => {
  const geo = new THREE.CylinderGeometry(.004, .008, 1, 4, 1); geo.translate(0, .5, 0);
  const stems = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({color: '#6a8a3a', roughness: .8}), n);
  const hg = new THREE.CapsuleGeometry(.016, .1, 3, 6); const heads = new THREE.InstancedMesh(hg, new THREE.MeshStandardMaterial({color: '#5a3a20', roughness: .9}), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0, kh = 0;
  for (let i = 0; k < n && i < n * 4; i++) { const p = pick(i); if (!p) continue; const h = .7 + .9 * rnd(i, 3), lx = (rnd(i, 4) - .5) * .3, lz = (rnd(i, 5) - .5) * .3;
    q.setFromEuler(new THREE.Euler(lx, 0, lz)); m.compose(V(p[0], y, p[1]), q, V(1, h, 1)); stems.setMatrixAt(k++, m);
    if (rnd(i, 6) > .55) { const top = V(0, h - .05, 0).applyQuaternion(q).add(V(p[0], y, p[1])); m.compose(top, q, V(1, 1, 1)); heads.setMatrixAt(kh++, m); } }
  stems.count = k; heads.count = kh; stems.frustumCulled = heads.frustumCulled = false; stems.castShadow = heads.castShadow = true;
  const g = new THREE.Group(); g.add(stems, heads); return g; };
