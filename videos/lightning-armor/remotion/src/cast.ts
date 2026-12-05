// lightning-armor cast: the knight (full plate drawn over the card, helmet with a raised visor and a plume, a long sword)
// and the unarmoured soldiers (tunics, leather caps, spears). Effects drawn on the card: current crawling over the plates,
// the see-through cut-away with a beating heart, the soldiers' x-ray flash, scorch.
import {INK, shade, type Costume, type Kit, type Outfit} from '../../../../templates/bridge/toon';
import {belt, dress, flatCap} from './kit/costume';
import {refStyle} from './kit/world';

type P2 = [number, number];
const ellipse = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 36): P2[] =>
  Array.from({length: n + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });
const fill = (k: Kit, pts: P2[], col: string, dark = .72, R?: number) => { k.p.shadedFill(pts, col, shade(col, dark), k.light, R ?? k.Ha, .4); k.p.inkRing(pts, k.ow * .85, k.thick); };
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const STEEL = '#aab3be';

export type ArmorFx = {
  /** 0..1 current crawling over the plates (blue-white jagged ribbons); front 0..1 = how far down the body it has run */
  zap?: number; front?: number;
  /** 0..1 the near half of the armour turns see-through (cut-away): plates as glowing outlines, the body dark inside */
  ghost?: number;
  /** heart icon in the chest (cut-away); beat phase time */
  heart?: number;
  /** 0..1 soot on the plates and a singed plume */
  scorch?: number;
  /** time (s) for jitter */
  t: number;
  helmet?: boolean;
};

/** a jagged polyline between points, jittered per time slice */
const jag = (pts: P2[], amp: number, seed: number): P2[] => { const out: P2[] = [];
  for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], n = 5;
    for (let j = 0; j < n; j++) { const s = j / n, x = a[0] + (b[0] - a[0]) * s, y = a[1] + (b[1] - a[1]) * s; const nx = -(b[1] - a[1]), ny = b[0] - a[0], L = Math.hypot(nx, ny) || 1;
      const d = (rnd(i * 13 + j, seed) - .5) * 2 * amp * (j === 0 ? 0 : 1); out.push([x + nx / L * d, y + ny / L * d]); } }
  out.push(pts[pts.length - 1]); return out; };
/** cut a polyline at fraction f of its length */
const partOf = (pts: P2[], f: number): P2[] => { if (f >= 1) return pts; let L = 0; const seg = pts.slice(1).map((p, i) => { const l = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); L += l; return l; });
  let want = L * Math.max(0, f); const out: P2[] = [pts[0]];
  for (let i = 0; i < seg.length; i++) { if (want >= seg[i]) { out.push(pts[i + 1]); want -= seg[i]; } else { const s = want / seg[i]; out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * s, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * s]); break; } }
  return out; };
const glowLine = (k: Kit, pts: P2[], w: number, a: number) => { if (pts.length < 2 || a <= .01) return;
  k.p.stroke(pts, w * 3.2, `rgba(150,170,255,${(.35 * a).toFixed(3)})`); k.p.stroke(pts, w * 1.6, `rgba(200,220,255,${(.7 * a).toFixed(3)})`); k.p.stroke(pts, w * .7, `rgba(255,255,255,${a.toFixed(3)})`); };

/** full plate: breastplate with a centre ridge, faulds (hoops) at the waist, rivets, a hot highlight; current and cut-away */
export const armor = (fx: ArmorFx): Costume => ({
  torso: k => { const u = k.u, g = fx.ghost ?? 0, sc = fx.scorch ?? 0;
    const lay = k.p.layer; k.p.layer = 0;
    try {
      // the body under the plates: a dark padded doublet (shown in the cut-away)
      if (g > 0) { k.p.gradFill(k.torso, '#3a3340', '#17131c', k.light); }
      const steel = g > 0 ? `rgba(170,179,190,${(1 - .82 * g).toFixed(3)})` : STEEL;
      k.p.gradFill(k.torso, steel, g > 0 ? `rgba(90,98,110,${(1 - .82 * g).toFixed(3)})` : '#4a535e', k.light, .1);
      // centre ridge + faulds
      const top = k.tcy - k.Tb, bot = k.torsoBot;
      k.p.stroke([[k.tcx, top], [k.tcx, k.tcy + .35 * k.Tb]], 2.6 * u, g > 0 ? `rgba(40,44,52,${(1 - .7 * g).toFixed(2)})` : 'rgba(40,44,52,.65)');
      for (let i = 0; i < 4; i++) { const y = bot - (i + .5) * 13 * u; k.p.stroke([[k.tcx - 1.2 * k.Ta, y], [k.tcx + 1.2 * k.Ta, y + 3 * u]], 2.4 * u, 'rgba(30,34,40,.7)'); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.p.dot(k.tcx + s * .62 * k.Ta, top + (.35 + .35 * i) * k.Tb, 2.6 * u, 'rgba(40,44,50,.8)');
      // a bright specular streak (steel reads as steel at phone size)
      if (g < .5) k.p.stroke([[k.tcx - .45 * k.Ta, top + .2 * k.Tb], [k.tcx - .25 * k.Ta, k.tcy + .2 * k.Tb]], 7 * u, `rgba(255,255,255,${(.55 * (1 - 2 * g)).toFixed(3)})`);
      // soot
      if (sc > 0) for (let i = 0; i < 6; i++) { const x = k.tcx + (rnd(i, 1) - .5) * 1.4 * k.Ta, y = top + (.3 + 1.4 * rnd(i, 2)) * k.Tb; k.p.stroke([[x, y], [x + 8 * u * (rnd(i, 4) - .5), y + (14 + 18 * rnd(i, 3)) * u]], (4 + 4 * rnd(i, 5)) * u, `rgba(30,26,24,${(.28 * sc).toFixed(3)})`); }
      // cut-away: the plate edges glow, a heart beats inside
      if (g > 0) { k.p.stroke([...k.torso, k.torso[0]], 4 * u * g, `rgba(170,200,255,${(.9 * g).toFixed(3)})`);
        if ((fx.heart ?? 0) > 0) { const b = 1 + .18 * Math.max(0, Math.sin(fx.t * 2 * Math.PI * 1.2)) ** 6, r = 15 * u * b, cx = k.tcx + .22 * k.Ta, cy = k.tcy - .35 * k.Tb;
          const H: P2[] = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); H.push([cx + x * r / 16, cy + y * r / 16]); }
          k.p.poly(H, `rgba(226,48,64,${(fx.heart!).toFixed(3)})`, 2 * u); } }
      // current over the plates: from the shoulder (sword arm) down the side of the body to the hips
      const z = fx.zap ?? 0; if (z > 0) { const f = fx.front ?? 1, sh = k.shoulders[1];
        for (let r = 0; r < 3; r++) { const seed = Math.floor(fx.t * 24) + r * 17;
          const path: P2[] = [sh, [k.tcx + (.75 - .5 * r) * k.Ta, k.tcy - .3 * k.Tb], [k.tcx + (.2 - .55 * r) * k.Ta, k.tcy + .4 * k.Tb], [k.tcx + (.5 - .6 * r) * k.Ta, bot]];
          glowLine(k, partOf(jag(path, 9 * u, seed), Math.min(1, f * 1.6)), 3.2 * u, z); } }
    } finally { k.p.layer = lay; } },
  head: k => { if (fx.helmet === false) return; const lay = k.p.layer; k.p.layer = 0; try { const u = k.u, sc = fx.scorch ?? 0;
    // bascinet dome, the raised visor across the brow, cheek guards, a plume
    const y0 = k.hc - .18 * k.Hb;
    const dome: P2[] = [...ellipse(300, y0, 1.08 * k.Ha, .98 * k.Hb, 180, 360), [300 + 1.08 * k.Ha, y0 + .25 * k.Hb], [300 + .86 * k.Ha, y0 + .25 * k.Hb], [300 + .86 * k.Ha, y0 - .05 * k.Hb], [300 - .86 * k.Ha, y0 - .05 * k.Hb], [300 - .86 * k.Ha, y0 + .25 * k.Hb], [300 - 1.08 * k.Ha, y0 + .25 * k.Hb]];
    fill(k, dome, STEEL, .55, 1.1 * k.Ha);
    const visor: P2[] = [[300 - 1.0 * k.Ha, y0 - .18 * k.Hb], [300 + 1.0 * k.Ha, y0 - .18 * k.Hb], [300 + .92 * k.Ha, y0 - .48 * k.Hb], [300 - .92 * k.Ha, y0 - .48 * k.Hb]];
    fill(k, visor, '#aab2bc', .6, k.Ha);
    for (let i = 0; i < 5; i++) k.p.stroke([[300 - .6 * k.Ha + i * .3 * k.Ha, y0 - .3 * k.Hb], [300 - .6 * k.Ha + i * .3 * k.Ha + 10 * u, y0 - .3 * k.Hb]], 2.4 * u, '#2a2e35');
    k.p.dot(300 - .95 * k.Ha, y0 - .3 * k.Hb, 3.5 * u, '#2a2e35'); k.p.dot(300 + .95 * k.Ha, y0 - .3 * k.Hb, 3.5 * u, '#2a2e35');
    k.p.stroke([[300 - .55 * k.Ha, y0 - .82 * k.Hb], [300 - .2 * k.Ha, y0 - .95 * k.Hb]], 6 * u, `rgba(255,255,255,${(.6 * (1 - sc)).toFixed(2)})`);
    // plume: a red sweep off the crown (singed grey-black at the tip when scorched)
    const base: P2 = [300 + .1 * k.Ha, y0 - .95 * k.Hb];
    const plume: P2[] = [base, [300 - .2 * k.Ha, y0 - 1.5 * k.Hb], [300 - .9 * k.Ha, y0 - 1.75 * k.Hb], [300 - 1.5 * k.Ha, y0 - 1.45 * k.Hb], [300 - .8 * k.Ha, y0 - 1.38 * k.Hb], [300 - .2 * k.Ha, y0 - 1.1 * k.Hb]];
    fill(k, plume, sc > .5 ? '#5a2a26' : '#d23a34', .62, k.Ha);
    if (sc > 0) k.p.poly([plume[2], plume[3], plume[4]], `rgba(25,20,20,${(.85 * sc).toFixed(2)})`, 0);
  } finally { k.p.layer = lay; } },
});

/** the sword hand in card design units (600 x 1000), written each draw; the sword itself is a 3D plane (Armor.tsx) so it
 *  can reach above the card's canvas, and the bolt can land exactly on its tip */
export const HANDC = {x: 300, y: 500, ang: 0, on: false};
export const sword = (hand = 1, ang = 0): Costume => ({hand: k => { const [x, y] = k.hands[hand] ?? k.hands[0]; HANDC.x = x; HANDC.y = y; HANDC.ang = ang; HANDC.on = true; }});

/** a spear (shaft + iron head) upright in a hand */
export const spear = (hand = 1): Costume => ({hand: k => { const [x, y] = k.hands[hand] ?? k.hands[0], u = k.u;
  k.p.band([[x, y + 60 * u], [x + 6 * u, y - 210 * u]], '#7a5634', 6 * u, 1.4 * u, 'round');
  fill(k, [[x + 6 * u, y - 250 * u], [x + 14 * u, y - 214 * u], [x + 6 * u, y - 206 * u], [x - 2 * u, y - 214 * u]], '#9aa3ad', .65, 20 * u); }});

/** x-ray flash: the body goes dark, white ribs and spine show; a skull over the face */
export const xray = (a: number): Costume => a <= 0 ? {} : ({
  torso: k => { const u = k.u; k.p.poly(k.torso, `rgba(10,14,30,${(.9 * a).toFixed(2)})`, 0);
    k.p.stroke([[k.tcx, k.tcy - k.Tb], [k.tcx, k.torsoBot]], 5 * u, `rgba(240,245,255,${a.toFixed(2)})`);
    for (let i = 0; i < 5; i++) { const y = k.tcy - .75 * k.Tb + i * .28 * k.Tb; for (const s of [-1, 1]) k.p.stroke([[k.tcx, y], [k.tcx + s * .55 * k.Ta, y + 6 * u], [k.tcx + s * .75 * k.Ta, y + 16 * u]], 3.4 * u, `rgba(240,245,255,${a.toFixed(2)})`); } },
  head: k => { const u = k.u, lay = k.p.layer; k.p.layer = 0; try {
    k.p.poly(ellipse(300, k.hc, k.Ha * 1.02, k.Hb * 1.02), `rgba(10,14,30,${(.9 * a).toFixed(2)})`, 0);
    k.p.poly(ellipse(300, k.hc - .05 * k.Hb, .78 * k.Ha, .8 * k.Hb), `rgba(240,245,255,${a.toFixed(2)})`, 0);
    for (const s of [-1, 1]) k.p.poly(ellipse(300 + s * .3 * k.Ha, k.hc - .05 * k.Hb, .2 * k.Ha, .2 * k.Hb), `rgba(10,14,30,${a.toFixed(2)})`, 0);
    k.p.poly([[300, k.hc + .15 * k.Hb], [300 - 6 * u, k.hc + .28 * k.Hb], [300 + 6 * u, k.hc + .28 * k.Hb]], `rgba(10,14,30,${a.toFixed(2)})`, 0);
    for (let i = -2; i <= 2; i++) k.p.stroke([[300 + i * 9 * u, k.hc + .45 * k.Hb], [300 + i * 9 * u, k.hc + .62 * k.Hb]], 2 * u, `rgba(10,14,30,${a.toFixed(2)})`);
  } finally { k.p.layer = lay; } } });

export const KNIGHT = refStyle({jacket: '#9aa3ad', pants: '#7d8792', boots: '#5d6670', hat: 'hair', hair: '#3a2a1e', hairStyle: 'short', brows: '#3a2a1e',
  moustache: '#5a3a22', stache: 'handlebar', build: 'stout', iris: '#3f6a9a', hand: true} as Outfit);

const TUNIC: [string, string, string][] = [['#8a3b2e', '#4a3a2a', '#6b4a2a'], ['#3f5f7a', '#3d342a', '#2b211c'], ['#6b7a3a', '#4a3a2a', '#8a5a32'],
  ['#7a5a8a', '#3a3328', '#c9a26a'], ['#a8783a', '#3b3226', '#3a2a1e'], ['#4a6b5a', '#463a2c', '#1f1a17']];
export const soldier = (i: number): Outfit => { const [j, p, h] = TUNIC[i % TUNIC.length];
  return refStyle({jacket: j, pants: p, boots: '#3a2a1e', hat: 'hair', hair: h, hairStyle: (['short', 'messy', 'curly', 'balding'] as const)[i % 4], brows: h,
    moustache: i % 3 === 0 ? h : undefined, stache: 'chevron', build: i % 3 === 1 ? 'stout' : 'adult', iris: ['#4a3220', '#3f6a9a', '#3f7a4a'][i % 3], hand: true} as Outfit); };
export const SOLDIER_C = (i: number, xr = 0): Costume => dress(...[i % 2 ? flatCap('#6b4a2e') : undefined, belt('#3a2618', '#9aa0a6'), spear(1), xray(xr)].filter(Boolean) as Costume[]);
export {INK, dress};
