// The anime layer for golf-dents (owner 2026-12-07: "cool anime framing and editing and effects but keep our animation
// style and asset style ... impact frames would be cool"). Drawn over the rendered frame on a 2D canvas, all a pure
// function of t: impact-frame spikes, speed lines, focus lines. The look itself (cards, sets) stays STYLE-LOCK.
import * as THREE from 'three';

const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** an impact: world time, screen-space centre is projected from a world point; `big` = the hero hits */
export type Impact = {t: number; p: THREE.Vector3; big: number};
/** frames of an impact (k = frames since the hit, 0-based at 30 fps): 0 inverted ink, 1 black/white, 2 white flash */
export const impactPhase = (t: number, list: Impact[]) => { for (const im of list) { const f = Math.floor((t - im.t) * 30 + 1e-4); if (f >= 0 && f < 4) return {im, f}; } return null; };
/** CSS filter for the WebGL canvas during an impact frame */
export const impactFilter = (f: number) => f === 0 ? 'grayscale(1) contrast(7) invert(1)' : f === 1 ? 'grayscale(1) contrast(5) brightness(1.15)' : f === 2 ? 'contrast(1.5) brightness(1.35) saturate(.6)' : 'none';

/** draw an impact burst on the overlay: radial ink spikes + a white core */
export const drawImpact = (g: CanvasRenderingContext2D, W: number, H: number, cx: number, cy: number, f: number, big: number, seed: number) => {
  const n = 40 + Math.round(30 * big), R = Math.hypot(W, H);
  g.save();
  const ink = f === 0 ? '#ffffff' : '#000000';
  for (let i = 0; i < n; i++) { const a = (i + rnd(i, seed) * .8) / n * Math.PI * 2, r0 = (.06 + .22 * rnd(i, seed + 1)) * W * (f === 2 ? 1.6 : 1), w = (.006 + .02 * rnd(i, seed + 2)) * W;
    g.fillStyle = ink; g.globalAlpha = f === 2 ? .45 : .92; g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a + w / R * 6) * R, cy + Math.sin(a + w / R * 6) * R); g.lineTo(cx + Math.cos(a - w / R * 6) * R, cy + Math.sin(a - w / R * 6) * R); g.closePath(); g.fill(); }
  if (f < 2) { g.globalAlpha = 1; g.fillStyle = f === 0 ? '#000000' : '#ffffff'; g.beginPath(); g.arc(cx, cy, (.05 + .04 * big) * W, 0, 6.3); g.fill(); }
  g.restore();
};

/** speed lines toward a vanishing point (the chase cam): thin white streaks from the edges, re-randomised every 2 frames */
export const drawSpeedLines = (g: CanvasRenderingContext2D, W: number, H: number, cx: number, cy: number, a: number, t: number) => {
  if (a <= .01) return; const step = Math.floor(t * 15), R = Math.hypot(W, H);
  g.save(); g.strokeStyle = '#ffffff';
  for (let i = 0; i < 90; i++) { const ang = rnd(i, step) * Math.PI * 2, r0 = (.42 + .3 * rnd(i, step + 1)) * R * .5, r1 = R;
    g.globalAlpha = a * (.25 + .55 * rnd(i, step + 2)); g.lineWidth = (1 + 4 * rnd(i, step + 3)) * W / 1080;
    g.beginPath(); g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0); g.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1); g.stroke(); }
  g.restore();
};
/** focus lines (dramatic reaction close-ups): dark wedges from the frame edge toward a face */
export const drawFocusLines = (g: CanvasRenderingContext2D, W: number, H: number, cx: number, cy: number, a: number, t: number) => {
  if (a <= .01) return; const step = Math.floor(t * 15), R = Math.hypot(W, H);
  g.save(); g.fillStyle = '#0c0a10';
  for (let i = 0; i < 70; i++) { const ang = (i + rnd(i, step)) / 70 * Math.PI * 2, r0 = (.55 + .25 * rnd(i, step + 1)) * W * .5, w = .004 + .01 * rnd(i, step + 2);
    g.globalAlpha = a * .55; g.beginPath(); g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    g.lineTo(cx + Math.cos(ang + w) * R, cy + Math.sin(ang + w) * R); g.lineTo(cx + Math.cos(ang - w) * R, cy + Math.sin(ang - w) * R); g.closePath(); g.fill(); }
  g.restore();
};

/** the airflow around a ball, as glowing ribbons in the ball's own plane (L08-L09: "what he cannot see").
 *  Local frame: +x = direction of flight (air streams toward -x), +y up; the group is turned to face the camera.
 *  wake 1 = smooth ball (air lets go early: a big swirling pocket), 0 = dented (air hugs it round the back, small pocket) */
export const makeFlow = (R: number) => {
  const g = new THREE.Group();
  const mat = (col: string) => new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: {time: {value: 0}, a: {value: 0}, col: {value: new THREE.Color(col)}},
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float time, a; uniform vec3 col; varying vec2 vU;
      void main(){ float edge = 1. - abs(vU.y * 2. - 1.); float dash = .55 + .45 * smoothstep(.2, .8, fract(vU.x * 9. + time * 2.2));
        float fade = smoothstep(0., .08, vU.x) * smoothstep(1., .85, vU.x); gl_FragColor = vec4(col * dash * 1.6, a * edge * edge * fade); }`});
  const lines: {m: THREE.Mesh; h: number; mat: THREE.ShaderMaterial}[] = [];
  const HS = [-3.2, -2.4, -1.75, -1.3, 1.3, 1.75, 2.4, 3.2];
  for (const h of HS) { const m = mat('#9fe6ff'); const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m); mesh.frustumCulled = false; g.add(mesh); lines.push({m: mesh, h, mat: m}); }
  const swirls: {m: THREE.Mesh; mat: THREE.ShaderMaterial; i: number}[] = [];
  for (let i = 0; i < 7; i++) { const m = mat('#ffd28a'); const mesh = new THREE.Mesh(new THREE.RingGeometry(.75, 1, 40, 1, 0, Math.PI * 1.6), m); mesh.frustumCulled = false; g.add(mesh); swirls.push({m: mesh, mat: m, i}); }
  const N = 90, width = .1 * R;
  /** path of one streamline at offset h (in R) for a wake size */
  const path = (h: number, wake: number) => { const pts: THREE.Vector2[] = [];
    const sep = lerp(-.1, -1.0, 1 - wake);        // where the flow lets go behind the ball (x in R): early when smooth
    for (let i = 0; i <= N; i++) { const x = lerp(7, -10, i / N);
      const r2 = x * x + h * h; let y = h * (1 + Math.min(1.6, 1 / Math.max(.6, r2 / 1.3)) * (Math.abs(h) < 2.6 ? 1 : .5));
      if (x < sep) { const yS = h * (1 + Math.min(1.6, 1 / Math.max(.6, (sep * sep + h * h) / 1.3))), k = Math.min(1, (sep - x) / 6);
        const keep = wake * yS + (1 - wake) * lerp(yS, h * 1.05, k); y = keep; }
      pts.push(new THREE.Vector2(x * R, y * R)); }
    return pts; };
  const ribbon = (pts: THREE.Vector2[]) => { const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = b.clone().sub(a).normalize(), nx = -d.y, ny = d.x;
      pos.push(pts[i].x + nx * width, pts[i].y + ny * width, 0, pts[i].x - nx * width, pts[i].y - ny * width, 0); uv.push(1 - i / (pts.length - 1), 1, 1 - i / (pts.length - 1), 0);
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); return geo; };
  let lastWake = -1;
  /** per frame: wake 0..1, alpha, time */
  const set = (wake: number, a: number, t: number) => {
    if (Math.abs(wake - lastWake) > .004) { lastWake = wake; for (const l of lines) { l.m.geometry.dispose(); l.m.geometry = ribbon(path(l.h, wake)); } }
    for (const l of lines) { l.mat.uniforms.time.value = t; l.mat.uniforms.a.value = a; }
    // the pocket behind the ball: swirls rolling inside it; its size follows the wake
    const len = lerp(1.2, 6.5, wake), hgt = lerp(.7, 1.6, wake);
    for (const s of swirls) { const ph = ((t * .5 + s.i / swirls.length) % 1), x = -1.1 - ph * len, y = (s.i % 2 ? 1 : -1) * hgt * (.35 + .3 * Math.sin(s.i * 2.1)) * Math.min(1, ph * 3);
      const sz = R * lerp(.35, .9, wake) * (.6 + .6 * Math.sin(Math.PI * ph));
      s.m.position.set(x * R, y * R, .001); s.m.scale.setScalar(sz); s.m.rotation.z = (s.i % 2 ? 1 : -1) * t * 6 + s.i;
      s.mat.uniforms.time.value = t; s.mat.uniforms.a.value = a * Math.sin(Math.PI * ph) * (.35 + .65 * wake); } };
  return {g, set};
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
