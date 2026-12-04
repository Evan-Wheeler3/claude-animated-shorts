// sky-ball cast (locked look: STYLE-LOCK.md character rules). Engineer, billionaire, tourists, bus riders.
import {INK, shade, type Costume, type Kit, type Outfit} from '../../../../templates/bridge/toon';
import {bowtie, chain, collar, dress, glasses, pocketPen, tie, waistcoat} from './kit/costume';
import {refStyle} from './kit/world';

type P2 = [number, number];
const ellipse = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 40): P2[] =>
  Array.from({length: n + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });
const fill = (k: Kit, pts: P2[], col: string, dark = .72, R?: number) => { k.p.shadedFill(pts, col, shade(col, dark), k.light, R ?? k.Ha, .4); k.p.inkRing(pts, k.ow * .85, k.thick); };

/** yellow hard hat: dome + brim, a solid surface (layer 0) */
export const hardHat = (col = '#f2b51c'): Costume => ({head: k => { const lay = k.p.layer; k.p.layer = 0; try {
  const u = k.u, y = k.crown + .2 * k.HH;
  fill(k, ellipse(300, y, 1.0 * k.Ha, .62 * k.Hb, 180, 360).concat([[300 + k.Ha, y] as P2]), col, .7);
  fill(k, [[300 - 1.22 * k.Ha, y - 3 * u], [300 + 1.22 * k.Ha, y - 3 * u], [300 + 1.25 * k.Ha, y + 7 * u], [300 - 1.25 * k.Ha, y + 7 * u]], shade(col, .9), .75, 1.2 * k.Ha);
  k.p.band([[300, y - .6 * k.Hb], [300, y - 4 * u]], shade(col, .8), 9 * u, 1.4 * u);
} finally { k.p.layer = lay; } }});
/** teacup + saucer in a hand */
export const teacup = (hand = 1): Costume => ({hand: k => { const [x, y] = k.hands[hand] ?? k.hands[0], u = k.u;
  fill(k, ellipse(x, y + 2 * u, 22 * u, 5 * u), '#f4f1ea', .78, 22 * u);
  const cup: P2[] = [[x - 14 * u, y - 18 * u], [x + 14 * u, y - 18 * u], [x + 10 * u, y], [x - 10 * u, y]]; fill(k, cup, '#f8f6f0', .75, 14 * u);
  k.p.ell(x, y - 18 * u, 14 * u, 4 * u, '#a0612e', 1.2 * u); k.p.arc(x + 17 * u, y - 10 * u, 6 * u, 6 * u, -90, 90, 2.4 * u);
  k.p.dot(x, y + 4 * u, 5 * u); }});
/** binoculars held to the eyes (head layer) */
export const binocs = (): Costume => ({head: k => { const u = k.u, y = k.hc - .02 * k.Hb;
  for (const s of [-1, 1]) { const c = ellipse(300 + s * 21 * u, y, 18 * u, 18 * u); fill(k, c, '#2a2a30', .6, 18 * u); k.p.ell(300 + s * 21 * u, y, 10 * u, 10 * u, '#6d8fb8', 1.6 * u); }
  k.p.band([[300 - 6 * u, y], [300 + 6 * u, y]], '#1a1a1e', 8 * u, 1 * u); }});
/** a ticket in a hand */
export const ticket = (hand = 1): Costume => ({hand: k => { const [x, y] = k.hands[hand] ?? k.hands[0], u = k.u;
  k.p.poly([[x - 4 * u, y - 30 * u], [x + 22 * u, y - 26 * u], [x + 18 * u, y + 4 * u], [x - 8 * u, y]], '#ffd23a', 1.8 * u);
  k.p.stroke([[x + 2 * u, y - 18 * u], [x + 16 * u, y - 16 * u]], 2.4 * u, '#b03030'); k.p.dot(x, y, 5 * u); }});
/** dust specks + a crack-line smudge (after the collapse) */
export const dusty = (): Costume => ({head: k => { const u = k.u; for (let i = 0; i < 22; i++) { const a = i * 2.4, r = (i * 37 % 100) / 100;
  k.p.dot(300 + Math.cos(a) * r * .8 * k.Ha, k.hc + Math.sin(a) * r * .8 * k.Hb, (1.5 + (i % 3)) * u, 'rgba(120,105,85,.55)'); } },
  torso: k => { const u = k.u; for (let i = 0; i < 26; i++) { const a = i * 1.9, r = (i * 53 % 100) / 100;
    k.p.dot(k.tcx + Math.cos(a) * r * k.Ta, k.tcy + Math.sin(a) * r * k.Tb, (2 + (i % 3)) * u, 'rgba(110,95,80,.5)'); } }});

export const ENGINEER = refStyle({jacket: '#a9cbe8', pants: '#3b4a5e', boots: '#3a2a20', hat: 'hair', hair: '#2b211c', hairStyle: 'short', brows: '#2b211c', iris: '#4a3220', hand: true} as Outfit);
export const ENG = dress(collar(), tie('#2f5d8a', '#e8c45a'), pocketPen('#a9cbe8'), glasses());
export const BILLIONAIRE = refStyle({jacket: '#6a2f8f', pants: '#2a2233', boots: '#1a1414', hat: 'hair', hair: '#1f1a17', hairStyle: 'slick', moustache: '#1f1a17', stache: 'pencil', build: 'stout', iris: '#3f7a4a', hand: true} as Outfit);
export const BIL = dress(collar(), waistcoat('#e0b23c', '#fff3c0'), bowtie('#c0283a'), chain());
/** billionaire after the fall: dusty suit, hair up */
export const BILLIONAIRE_DUSTY: Outfit = {...BILLIONAIRE, jacket: '#8c7a80', pants: '#5a5450', hairStyle: 'messy', hair: '#5e544c', moustache: '#5e544c'};
export const BIL_DUSTY = dress(BIL, dusty());
/** green-faced billionaire (seasick): skin tint by amount 0..1 */
export const seasick = (o: Outfit, k: number): Outfit => ({...o, skin: k <= 0 ? '#ffffff' : mixHex('#ffffff', '#b8e6a2', k)});
const mixHex = (a: string, b: string, t: number) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, '0'); return `#${ch(16)}${ch(8)}${ch(0)}`; };

const TOUR: [string, string, string, Outfit['hairStyle'], string][] = [
  ['#e2574c', '#3b3f52', '#5a3b2a', 'curly', '#5a3b2a'], ['#3fa7c9', '#4a4038', '#2b211c', 'short', '#2b211c'], ['#f2a33a', '#2f3a52', '#c9a26a', 'messy', '#c9a26a'],
  ['#7bbf6a', '#3d3540', '#1f1a17', 'slick', '#1f1a17'], ['#d677b0', '#3b3f52', '#8a5a32', 'curly', '#8a5a32'], ['#f4f1ea', '#5a4a3a', '#bcb6ad', 'balding', '#bcb6ad'],
];
export const tourist = (i: number): Outfit => { const [j, p, h, s, b] = TOUR[i % TOUR.length]; return refStyle({jacket: j, pants: p, boots: INK, hat: 'hair', hair: h, hairStyle: s, brows: b, iris: ['#4a3220', '#3f6a9a', '#3f7a4a'][i % 3], hand: true} as Outfit); };
export const TOURIST_COSTUME = (i: number): Costume => i % 3 === 0 ? dress(collar(), glasses()) : collar();
