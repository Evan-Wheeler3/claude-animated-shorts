// sky-ball far city (owner 2026-12-04: "too sparse, no roads, flat tan plane, mountains clipped under the plane").
// Codex's street-level-v3 stays in the centre (r < ~600 m). Around it, built in code:
//   - one terrain mesh: flat city floor, then a ring of smooth forested hills (no plane edge anywhere in view)
//   - a road-grid ground (120 m blocks: asphalt, lane dashes, crosswalks, sidewalks, some parks) to r = 2400 m
//   - ~2500 instanced buildings with procedural windows (world-space, so any size tiles correctly), roof clutter, park trees
import * as THREE from 'three';

const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const BLOCK = 120, ROAD = 16, CITY_R = 2400, CORE_R = 640, ORIGIN = -60;
const h2 = (x: number, z: number) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, z: number) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = h2(xi, zi), b = h2(xi + 1, zi), c = h2(xi, zi + 1), d = h2(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x: number, z: number) => { let s = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { s += a * vnoise(x * f, z * f); f *= 2.03; a *= .5; } return s; };

/** terrain height: flat city, then hills rising from r ~2500 m */
const terrainH = (x: number, z: number) => { const r = Math.hypot(x, z), k = THREE.MathUtils.smoothstep(r, 2350, 3300);
  if (k <= 0) return -.35; const n = fbm(x / 900 + 3.1, z / 900 - 1.7), ridge = 1 - Math.abs(fbm(x / 1600, z / 1600) * 2 - 1);
  return -.35 + k * (120 + 520 * n * n + 260 * ridge * k); };

const groundTexture = () => {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d')!, px = 1024 / BLOCK, R = ROAD * px;
  g.fillStyle = '#8d8a84'; g.fillRect(0, 0, 1024, 1024);                                   // lot concrete
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${60 + 60 * rnd(i, 1)},${60 + 50 * rnd(i, 2)},${55 + 40 * rnd(i, 3)},.08)`; g.fillRect(rnd(i, 4) * 1024, rnd(i, 5) * 1024, 4 + 20 * rnd(i, 6), 4 + 20 * rnd(i, 6)); }
  g.fillStyle = '#b3ada3'; g.fillRect(R, R, 1024 - R, 4.5 * px); g.fillRect(R, 1024 - 4.5 * px, 1024 - R, 4.5 * px); g.fillRect(R, R, 4.5 * px, 1024 - R); g.fillRect(1024 - 4.5 * px, R, 4.5 * px, 1024 - R);   // sidewalks
  g.fillStyle = '#9e978c'; for (let k = R; k < 1024; k += 2 * px) { g.fillRect(k, R, 1, 4.5 * px); g.fillRect(R, k, 4.5 * px, 1); }
  g.fillStyle = '#3a3d43'; g.fillRect(0, 0, 1024, R); g.fillRect(0, 0, R, 1024);              // roads along two edges (tiles make the grid)
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${20 + 40 * rnd(i, 7)},${22 + 40 * rnd(i, 7)},${26 + 40 * rnd(i, 7)},.25)`; const x = rnd(i, 8) * 1024, y = rnd(i, 9) * 1024; if (x < R || y < R) g.fillRect(x, y, 3, 3); }
  g.fillStyle = '#e8e4d8'; for (let k = R + 14 * px; k < 1024 - 2 * px; k += 6 * px) { g.fillRect(k, R / 2 - 2, 3 * px, 4); g.fillRect(R / 2 - 2, k, 4, 3 * px); }   // lane dashes
  g.fillStyle = '#e8e4d8'; for (let k = 1; k < 8; k++) { g.fillRect(R + 1 * px, k * R / 8, 6 * px, R / 16); g.fillRect(k * R / 8, R + 1 * px, R / 16, 6 * px); }   // crosswalks
  g.fillStyle = '#d9c24a'; g.fillRect(R + .6 * px, 0, 2, R); g.fillRect(0, R + .6 * px, R, 2);   // stop lines
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };

/** procedural window facades on any box, in world space (instanced) */
const facadeMaterial = (night: {value: number}) => { const m = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .82, metalness: .05});
  m.onBeforeCompile = sh => { sh.uniforms.uNight = night;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vNw;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wq = vec4(transformed, 1.0); vec3 nq = objectNormal;
        #ifdef USE_INSTANCING
          wq = instanceMatrix * wq; nq = mat3(instanceMatrix) * nq;
        #endif
        vW = (modelMatrix * wq).xyz; vNw = normalize(mat3(modelMatrix) * nq);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vNw; uniform float uNight;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float side = 1.0 - step(.5, abs(vNw.y)); vec2 tg = normalize(vec2(-vNw.z, vNw.x) + 1e-5);
        vec2 cell = vec2(dot(vW.xz, tg) / 3.6, vW.y / 3.5), fc = fract(cell), id = floor(cell);
        float win = side * step(.16, fc.x) * step(fc.x, .84) * step(.22, fc.y) * step(fc.y, .86) * step(1.0, id.y);
        float rr = fract(sin(dot(id + floor(vW.xz * .013) * 17.0, vec2(12.9898, 78.233))) * 43758.5453);
        vec3 gl = mix(vec3(.07, .10, .15), vec3(.30, .38, .46), rr * rr);
        float band = side * (1.0 - step(1.0, id.y)) * .35; diffuseColor.rgb *= 1.0 - band;
        diffuseColor.rgb = mix(diffuseColor.rgb, gl, win); float winM = win, litM = win * step(.78, rr);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .12, winM);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .55, winM);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += litM * vec3(1.0, .72, .38) * (.12 + 1.4 * uNight);'); };
  return m; };

export type City = {group: THREE.Group; night: {value: number}};
export const buildCity = (blocked: (x: number, z: number, r: number, h: number) => boolean = () => false): City => {
  const group = new THREE.Group(), night = {value: 0};
  // terrain (flat floor + hills)
  const N = 260, S = 16000, tg = new THREE.PlaneGeometry(S, S, N, N); tg.rotateX(-Math.PI / 2);
  const pos = tg.attributes.position, col = new Float32Array(pos.count * 3), cA = new THREE.Color('#5d7a45'), cB = new THREE.Color('#3f5f3a'), cC = new THREE.Color('#7d8a7a'), cF = new THREE.Color('#6f7a5c'), cc = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), y = terrainH(x, z); pos.setY(i, y);
    const n = fbm(x / 140, z / 140); cc.copy(y < 1 ? cF : cA).lerp(cB, n * .8).lerp(cC, THREE.MathUtils.smoothstep(y, 380, 720)); col.set([cc.r, cc.g, cc.b], i * 3); }
  tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1})); terrain.receiveShadow = true; group.add(terrain);
  // road-grid ground disc
  const gt = groundTexture(), dg = new THREE.CircleGeometry(CITY_R, 128); dg.rotateX(-Math.PI / 2);
  const uv = dg.attributes.uv, dp = dg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (dp.getX(i) - ORIGIN) / BLOCK, -(dp.getZ(i) - ORIGIN) / BLOCK);
  const ground = new THREE.Mesh(dg, new THREE.MeshStandardMaterial({map: gt, roughness: .92})); ground.position.y = -.12; ground.receiveShadow = true; group.add(ground);
  // buildings on the lots
  const boxes: {x: number; z: number; w: number; d: number; h: number; c: THREE.Color}[] = [], trees: number[][] = [];
  const PAL = ['#ece6da', '#d9d2c4', '#c9c6c0', '#b9c3cc', '#e6dccb', '#a9b4bd', '#d8cfc0', '#bfb6a8', '#9eacb8', '#f0ece4'];
  const n = Math.ceil(CITY_R / BLOCK) + 1;
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x0 = ORIGIN + i * BLOCK + ROAD + 5, z0 = ORIGIN + j * BLOCK + ROAD + 5, L = BLOCK - ROAD - 10, cx = x0 + L / 2, cz = z0 + L / 2, r = Math.hypot(cx, cz), id = i * 977 + j * 131;
    if ((Math.abs(cx) < 150 && Math.abs(cz) < 130) || r > CITY_R - 80) continue;
    if (rnd(id, 1) < .1) { for (let k = 0; k < 14; k++) trees.push([x0 + rnd(id + k, 2) * L, z0 + rnd(id + k, 3) * L, 5 + 4 * rnd(id + k, 4)]); continue; }   // park
    const split = rnd(id, 5) < .5 ? 2 : rnd(id, 6) < .5 ? 1 : 3, far = THREE.MathUtils.clamp((r - CORE_R) / (CITY_R - CORE_R), 0, 1);
    for (let a = 0; a < split; a++) for (let b = 0; b < split; b++) { const k = id * 7 + a * 3 + b, cw = L / split;
      const w = cw * (.62 + .3 * rnd(k, 7)), d = cw * (.62 + .3 * rnd(k, 8)), tall = rnd(k, 9) < .05;
      const h = tall ? 120 + 120 * rnd(k, 10) : (18 + 70 * rnd(k, 11) ** 1.6) * (1.25 - .55 * far);
      if (blocked(x0 + (a + .5) * cw, z0 + (b + .5) * cw, Math.max(w, d) * .71, h)) continue;
      boxes.push({x: x0 + (a + .5) * cw, z: z0 + (b + .5) * cw, w, d, h, c: new THREE.Color(PAL[Math.floor(rnd(k, 12) * PAL.length)])}); }
    for (let k = 0; k < 6; k++) { const s = rnd(id + k, 13); trees.push(s < .5 ? [x0 - 2.5, z0 + s * 2 * L, 4 + 2 * rnd(k, 14)] : [x0 + (s - .5) * 2 * L, z0 - 2.5, 4 + 2 * rnd(k, 14)]); }   // street trees
  }
  const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), facadeMaterial(night), boxes.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3();
  boxes.forEach((b, i) => { M.compose(P.set(b.x, -.2, b.z), Q, Sc.set(b.w, b.h, b.d)); bm.setMatrixAt(i, M); bm.setColorAt(i, b.c); });
  bm.castShadow = bm.receiveShadow = true; group.add(bm);
  // setbacks / crowns on the taller ones + rooftop clutter
  const tops: number[][] = [];
  boxes.forEach((b, i) => { if (b.h > 45 && rnd(i, 20) < .55) tops.push([b.x, b.h - .2, b.z, b.w * .7, b.h * (.08 + .12 * rnd(i, 21)), b.d * .7]);
    const nAC = 1 + Math.floor(rnd(i, 22) * 3); for (let k = 0; k < nAC; k++) tops.push([b.x + (rnd(i * 5 + k, 23) - .5) * b.w * .6, b.h - .2, b.z + (rnd(i * 5 + k, 24) - .5) * b.d * .6, 3 + 4 * rnd(i, 25 + k), 2 + 2 * rnd(i, 26), 3 + 4 * rnd(i, 27 + k)]); });
  const tm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), facadeMaterial(night), tops.length);
  tops.forEach((t, i) => { M.compose(P.set(t[0], t[1], t[2]), Q, Sc.set(t[3], t[4], t[5])); tm.setMatrixAt(i, M); tm.setColorAt(i, new THREE.Color(t[4] > 6 ? '#d4cec4' : '#8c9096')); });
  tm.castShadow = tm.receiveShadow = true; group.add(tm);
  // trees: canopy + trunk
  const can = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .9, flatShading: true}), trees.length);
  const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.25, .35, 1, 6).translate(0, .5, 0), new THREE.MeshStandardMaterial({color: '#5a4030', roughness: 1}), trees.length);
  trees.forEach(([x, z, s], i) => { M.compose(P.set(x, s * .55 + 1.5, z), Q.setFromEuler(new THREE.Euler(0, rnd(i, 30) * 6, 0)), Sc.set(s * .55, s * .5, s * .55)); can.setMatrixAt(i, M);
    can.setColorAt(i, new THREE.Color().setHSL(.25 + .06 * rnd(i, 31), .45, .26 + .1 * rnd(i, 32))); M.compose(P.set(x, -.1, z), Q.identity(), Sc.set(1, 2, 1)); tr.setMatrixAt(i, M); });
  can.castShadow = true; tr.castShadow = true; group.add(can, tr);
  return {group, night};
};
