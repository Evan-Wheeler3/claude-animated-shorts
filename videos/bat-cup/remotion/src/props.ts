// bat-cup hero props, all procedural (metres, +Y up): the cupped bat, the champion's heavy bat, the baseball (real seam
// curve + red stitches), the cordless drill and its wood curls, the giant cheque, the scoreboard screen.
import * as THREE from 'three';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const woodTex = (base = '#8a5a32', lines = 'rgba(50,28,12,', n = 40) => canvasTex(256, 256, g => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let i = 0; i < n; i++) { g.strokeStyle = `${lines}${.15 + .2 * rnd(i, 1)})`; g.lineWidth = 1 + 2 * rnd(i, 2); const y = 256 * rnd(i, 3); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 8 * (rnd(i, 4) - .5), 170, y - 8 * (rnd(i, 5) - .5), 256, y); g.stroke(); } });

// ---------------- bats ----------------
/** bat frame: the hands (grip centre) at the origin, the barrel up +y; the knob at y = -KNOB, the end at y = BAT_END */
export const KNOB = .07, BAT_END = .79, SWEET = .6;
export const CUP_R = .0135, CUP_D = .024;
/** ash bat (hero): pale natural wood, gloss, a burnt-in oval logo; `cup` = the drilled end. setCup(k) deepens the cup 0..1 */
export const makeBat = (o: {heavy?: boolean; cup?: boolean} = {}) => {
  const g = new THREE.Group(), heavy = !!o.heavy, bR = heavy ? .036 : .0325;
  const prof: [number, number][] = [[0, -KNOB - .012], [.022, -KNOB - .01], [.024, -KNOB - .002], [.017, -KNOB + .01], [.0122, -KNOB + .03], [.0122, .2], [.0138, .3],
    [.019, .4], [.027, .5], [bR, .6], [bR, BAT_END - .02], [bR - .003, BAT_END - .004], [bR - .009, BAT_END]];
  if (!o.cup) prof.push([0, BAT_END + .002]);
  const pts = prof.map(([r, y]) => new THREE.Vector2(r, y));
  const grain = canvasTex(512, 64, c => { c.fillStyle = heavy ? '#2a1712' : '#e2c48e'; c.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 70; i++) { c.strokeStyle = heavy ? `rgba(120,60,30,${.15 + .2 * rnd(i, 1)})` : `rgba(150,100,45,${.18 + .25 * rnd(i, 1)})`; c.lineWidth = 1 + 1.5 * rnd(i, 2); const y = 64 * rnd(i, 3);
      c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(170, y + 5 * (rnd(i, 4) - .5), 340, y - 5 * (rnd(i, 5) - .5), 512, y); c.stroke(); }
    // the logo on the barrel (u runs round the bat, v along it: drawn on the v axis)
    c.save(); c.translate(400, 32); c.fillStyle = heavy ? '#d9b04a' : 'rgba(70,35,12,.85)'; c.beginPath(); c.ellipse(0, 0, 34, 14, 0, 0, 6.3); c.fill();
    c.fillStyle = heavy ? '#2a1712' : '#e2c48e'; c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(heavy ? 'MAX' : 'ASH', 0, 1); c.restore(); });
  grain.wrapS = grain.wrapT = THREE.ClampToEdgeWrapping;
  const lat = new THREE.LatheGeometry(pts, 48);
  // lathe uv: u round, v along the profile -> swap so the grain runs along the bat
  const uv = lat.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v, u); }
  const wood = new THREE.MeshPhysicalMaterial({map: grain, roughness: .32, clearcoat: 1, clearcoatRoughness: .08, color: heavy ? '#ffffff' : '#ffffff'});
  const body = new THREE.Mesh(lat, wood); g.add(body);
  // grip tape on the heavy bat; a thin black tape ring on the hero's
  const tape = new THREE.Mesh(new THREE.CylinderGeometry(.0128, .0128, heavy ? .24 : .03, 24, 1, true), new THREE.MeshStandardMaterial({color: heavy ? '#b0151c' : '#141414', roughness: .8}));
  tape.position.y = heavy ? .04 : .16; g.add(tape);
  let setCup = (_k: number) => {};
  if (o.cup) {
    // the end face: a ring round the cup, then the cup itself (a shallow bowl, end grain inside)
    const endT = canvasTex(256, 256, c => { c.fillStyle = '#d9b47a'; c.fillRect(0, 0, 256, 256); for (let r = 8; r < 128; r += 6 + 3 * rnd(r, 1)) { c.strokeStyle = `rgba(130,80,35,${.3 + .25 * rnd(r, 2)})`; c.lineWidth = 2; c.beginPath(); c.arc(128, 128, r, 0, 6.3); c.stroke(); } });
    const ring = new THREE.Mesh(new THREE.RingGeometry(CUP_R, bR - .009, 48), new THREE.MeshStandardMaterial({map: endT, roughness: .6})); ring.rotation.x = -Math.PI / 2; ring.position.y = BAT_END; g.add(ring);
    const bowlPts = Array.from({length: 13}, (_, i) => { const a = i / 12 * Math.PI / 2; return new THREE.Vector2(CUP_R * Math.sin(a), -CUP_D * Math.cos(a)); });
    const bowlG = new THREE.LatheGeometry(bowlPts, 40);
    const bowl = new THREE.Mesh(bowlG, new THREE.MeshStandardMaterial({map: endT, color: '#c79a62', roughness: .9, side: THREE.BackSide})); bowl.position.y = BAT_END; g.add(bowl);
    const lid = new THREE.Mesh(new THREE.CircleGeometry(CUP_R + .0005, 40), new THREE.MeshStandardMaterial({map: endT, roughness: .6})); lid.rotation.x = -Math.PI / 2; lid.position.y = BAT_END + .0004; g.add(lid);
    setCup = k => { bowl.scale.y = Math.max(.02, k); lid.visible = k <= .01; };
    setCup(1); }
  g.traverse(x => { (x as THREE.Mesh).castShadow = true; });
  return {g, setCup}; };

// ---------------- the baseball ----------------
export const BALL_R = .0366;
/** the seam: a closed curve on the unit sphere (the 'tennis ball' curve) */
export const seamPt = (t: number, k = .2) => V((1 - k) * Math.cos(t) + k * Math.cos(3 * t), (1 - k) * Math.sin(t) - k * Math.sin(3 * t), 2 * Math.sqrt(k * (1 - k)) * Math.sin(2 * t));
export const makeBaseball = () => {
  const g = new THREE.Group();
  const leather = canvasTex(256, 128, c => { c.fillStyle = '#f3efe4'; c.fillRect(0, 0, 256, 128); for (let i = 0; i < 2500; i++) { c.fillStyle = rnd(i, 1) > .5 ? 'rgba(255,255,255,.2)' : 'rgba(120,100,70,.08)'; c.fillRect(256 * rnd(i, 2), 128 * rnd(i, 3), 1.5, 1.5); } });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 48, 32), new THREE.MeshPhysicalMaterial({map: leather, roughness: .55, sheen: .3})); g.add(ball);
  // the seam groove + red double stitches
  const N = 216, curve = new THREE.CatmullRomCurve3(Array.from({length: N}, (_, i) => seamPt(i / N * Math.PI * 2).multiplyScalar(BALL_R * 1.001)), true);
  const groove = new THREE.Mesh(new THREE.TubeGeometry(curve, 400, BALL_R * .045, 6, true), new THREE.MeshStandardMaterial({color: '#d8d0bc', roughness: .8})); g.add(groove);
  const red = new THREE.MeshStandardMaterial({color: '#d0222a', roughness: .6});
  const st = new THREE.InstancedMesh(new THREE.BoxGeometry(BALL_R * .035, BALL_R * .035, BALL_R * .22), red, 216); const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 108; i++) { const t = i / 108 * Math.PI * 2, p = seamPt(t), tan = seamPt(t + .001).sub(p).normalize(), side = p.clone().cross(tan).normalize();
    for (const s of [-1, 1]) { const c = p.clone().multiplyScalar(BALL_R * 1.012).addScaledVector(side, s * BALL_R * .09);
      const dir = side.clone().multiplyScalar(s).addScaledVector(tan, .7).normalize();   // V-shaped stitches
      q.setFromUnitVectors(V(0, 0, 1), dir); m.compose(c, q, V(1, 1, 1)); st.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), m); } }
  g.add(st);
  g.traverse(x => { (x as THREE.Mesh).castShadow = true; }); return g; };

// ---------------- the drill ----------------
/** cordless drill: the chuck axis along +y from the origin at the bit tip; the body behind it (-y), the handle down -z */
export const makeDrill = () => {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const yel = new THREE.MeshPhysicalMaterial({color: '#f2b51e', roughness: .35, clearcoat: .6}), blk = new THREE.MeshStandardMaterial({color: '#1a1b1e', roughness: .6}),
    steel = new THREE.MeshStandardMaterial({color: '#b9bec6', metalness: 1, roughness: .25});
  // the bit: a twisted flute (a spiral texture on a thin cylinder) -> spins
  const flute = canvasTex(64, 256, c => { c.fillStyle = '#8a9098'; c.fillRect(0, 0, 64, 256); c.strokeStyle = '#e6e9ee'; c.lineWidth = 7; for (let y = -64; y < 320; y += 22) { c.beginPath(); c.moveTo(0, y); c.lineTo(64, y + 40); c.stroke(); } });
  const bit = new THREE.Mesh(new THREE.CylinderGeometry(.0105, .0105, .075, 18), new THREE.MeshStandardMaterial({map: flute, metalness: .9, roughness: .3})); bit.position.y = -.0375; spin.add(bit);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.0105, .01, 18), steel); tip.rotation.x = Math.PI; tip.position.y = .004; spin.add(tip);
  const chuck = new THREE.Mesh(new THREE.CylinderGeometry(.019, .022, .05, 24), blk); chuck.position.y = -.1; spin.add(chuck);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(.023, .023, .012, 24), steel); ring.position.y = -.12; spin.add(ring);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.034, .12, 6, 18), yel); body.position.y = -.2; g.add(body);
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .03, 18), blk); vent.position.y = -.26; g.add(vent);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(.038, .045, .12), yel); handle.position.set(0, -.22, -.075); handle.rotation.x = -.18; g.add(handle);
  const trig = new THREE.Mesh(new THREE.BoxGeometry(.016, .02, .026), blk); trig.position.set(0, -.19, -.04); g.add(trig);
  const bat = new THREE.Mesh(new THREE.BoxGeometry(.06, .08, .05), blk); bat.position.set(0, -.235, -.15); g.add(bat);
  g.traverse(x => { (x as THREE.Mesh).castShadow = true; });
  return {g, spin}; };

// ---------------- the giant cheque ----------------
export const makeCheque = (font: string) => {
  const tex = canvasTex(1024, 470, c => { c.fillStyle = '#f7f3e6'; c.fillRect(0, 0, 1024, 470); c.fillStyle = '#1f6a3a'; c.fillRect(0, 0, 1024, 70);
    c.fillStyle = '#ffffff'; c.font = `46px ${font}`; c.fillText('HOME RUN CHALLENGE', 30, 52); c.textAlign = 'right'; c.fillText('No. 0001', 994, 52); c.textAlign = 'left';
    c.fillStyle = '#334'; c.font = `40px ${font}`; c.fillText('PAY TO THE ORDER OF', 30, 150); c.strokeStyle = '#334'; c.lineWidth = 3; c.beginPath(); c.moveTo(440, 155); c.lineTo(700, 155); c.stroke();
    c.font = `56px ${font}`; c.fillStyle = '#c0392b'; c.fillText('THE KID', 470, 145);
    c.strokeStyle = '#1f6a3a'; c.lineWidth = 6; c.strokeRect(720, 95, 280, 90); c.fillStyle = '#1f6a3a'; c.font = `70px ${font}`; c.textAlign = 'center'; c.fillText('$50,000', 860, 165);
    c.textAlign = 'left'; c.fillStyle = '#334'; c.font = `40px ${font}`; c.fillText('FIFTY THOUSAND DOLLARS', 30, 260); c.beginPath(); c.moveTo(30, 275); c.lineTo(994, 275); c.stroke();
    c.font = `34px ${font}`; c.fillText('FOR: OUT OF THE PARK', 30, 400); c.beginPath(); c.moveTo(620, 400); c.lineTo(994, 400); c.stroke();
    c.font = 'italic 44px serif'; c.fillText('Stadium Mgmt.', 650, 390); });
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.1, .5, .012), [0, 0, 0, 0, 1, 0].map(i => i ? new THREE.MeshStandardMaterial({map: tex, roughness: .6}) : new THREE.MeshStandardMaterial({color: '#e8e2d0', roughness: .7})));
  g.add(board); board.castShadow = true; return g; };

// ---------------- the scoreboard screen (canvas, swapped by state) ----------------
export const scoreTex = (font: string, mode: 'challenge' | 'winner' | 'miss') => canvasTex(1024, 512, c => {
  const bg = c.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#06122a'); bg.addColorStop(1, '#0b1f44'); c.fillStyle = bg; c.fillRect(0, 0, 1024, 512);
  // LED dot screen texture
  c.fillStyle = 'rgba(255,255,255,.035)'; for (let y = 0; y < 512; y += 6) for (let x = 0; x < 1024; x += 6) c.fillRect(x, y, 3, 3);
  c.textAlign = 'center';
  if (mode === 'winner') { c.fillStyle = '#ffd23a'; c.font = `150px ${font}`; c.fillText('HOME RUN!', 512, 200); c.fillStyle = '#7dff8a'; c.font = `190px ${font}`; c.fillText('$50,000', 512, 420); }
  else if (mode === 'miss') { c.fillStyle = '#ff5a4a'; c.font = `150px ${font}`; c.fillText('OFF THE WALL!', 512, 230); c.fillStyle = '#ffffff'; c.font = `90px ${font}`; c.fillText('SO CLOSE...', 512, 390); }
  else { c.fillStyle = '#ffffff'; c.font = `78px ${font}`; c.fillText('HOME RUN CHALLENGE', 512, 120); c.fillStyle = '#9fd0ff'; c.font = `66px ${font}`; c.fillText('HIT IT OUT OF THE PARK', 512, 215);
    c.fillStyle = '#ffd23a'; c.font = `200px ${font}`; c.fillText('$50,000', 512, 430); }
  c.strokeStyle = '#ffd23a'; c.lineWidth = 10; c.strokeRect(12, 12, 1000, 488); });

// ---------------- wood curls (drill swarf) ----------------
/** a curl: a thin twisted ribbon (a helix strip) */
export const curlGeo = () => { const pts: number[] = [], idx: number[] = [], N = 24;
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 3.2, r = .004 + .002 * i / N, y = i / N * .006;
    const c = V(Math.cos(a) * r, y, Math.sin(a) * r), w = .0022;
    pts.push(c.x, c.y - w, c.z, c.x, c.y + w, c.z); if (i) { const b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex([...idx, ...idx.slice().reverse()]); g.computeVertexNormals();
  return g; };
