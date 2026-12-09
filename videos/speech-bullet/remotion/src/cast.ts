// speech-bullet cast. The big man (stout, round steel glasses, a heavy walrus moustache, a dark overcoat over a
// waistcoat + collar + tie, a soft felt hat he waves), the gunman (a silhouette: his card is drawn dark), two aides in
// bowlers (one carries a doctor's bag), crowd extras. Hands are tracked so 3D props sit in the drawn hands.
import {shade, type Costume, type Kit, type Outfit} from '../../../../templates/bridge/toon';
import {bowler, collar, dress, fill, flatCap, glasses, tie, waistcoat} from './kit/costume';
import {refStyle} from './kit/world';

type P2 = [number, number];
export const HANDS: Record<string, {r: P2; l: P2; chin: number}> = {};
const track = (id: string): Costume => ({
  hand: k => { const hs = k.hands as P2[]; if (!hs.length) return; const r = hs.reduce((m, h) => (h[0] > m[0] ? h : m), hs[0]), l = hs.reduce((m, h) => (h[0] < m[0] ? h : m), hs[0]);
    HANDS[id] = {...(HANDS[id] ?? {chin: 300}), r, l}; },
  head: k => { HANDS[id] = {...(HANDS[id] ?? {r: [300, 500], l: [300, 500]}), chin: k.hc + k.Hb}; },
});
const ellipse = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 48): P2[] =>
  Array.from({length: n + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });
const onTop = (k: Kit, f: () => void) => { const lay = k.p.layer; k.p.layer = 0; try { f(); } finally { k.p.layer = lay; } };

/** a soft felt hat: a pinched crown with a dented top, a wide brim curling up at the sides, a ribbon */
export const feltHat = (col = '#4a3e34', band = '#1e1a18'): Costume => ({head: k => onTop(k, () => {
  const u = k.u, y0 = k.crown + .36 * k.Hb, w = k.Ha * 1.55, h = .7 * k.Hb;
  const crown: P2[] = [[300 - .9 * k.Ha, y0], [300 - .86 * k.Ha, y0 - .7 * h], [300 - .45 * k.Ha, y0 - h], [300, y0 - .82 * h], [300 + .45 * k.Ha, y0 - h], [300 + .86 * k.Ha, y0 - .7 * h], [300 + .9 * k.Ha, y0]];
  fill(k, crown, col, .55);
  k.p.band([[300 - .89 * k.Ha, y0 - 7 * u], [300 + .89 * k.Ha, y0 - 7 * u]], band, 9 * u, 1.2 * u);
  const brim: P2[] = ellipse(300, y0 + 2 * u, w, 13 * u, 0, 360, 48).map(([x, y]) => [x, y - 9 * u * ((x - 300) / w) ** 4] as P2);
  fill(k, brim, shade(col, .92), .6, w);
  k.p.arc(300 - .3 * k.Ha, y0 - .72 * h, .35 * k.Ha, .2 * h, 200, 255, 2.4 * u, 'rgba(255,255,255,.35)');
})});
/** a heavy overcoat: wide lapels open over the waistcoat, big buttons, a breast pocket (where the speech rides) */
export const overcoat = (col = '#2e2a28'): Costume => ({torso: k => {
  const u = k.u, top = k.chin - 4 * u, bot = k.torsoBot + 40 * u, w = 1.6 * k.Ta;
  for (const s of [-1, 1]) { const lap: P2[] = [[k.tcx + s * 24 * u, top], [k.tcx + s * 40 * u, k.chin + .5 * k.Tb], [k.tcx + s * 30 * u, bot], [k.tcx + s * w, bot], [k.tcx + s * w, top - 6 * u]];
    fill(k, lap, col, .62, k.Ta);
    k.p.stroke([[k.tcx + s * 24 * u, top], [k.tcx + s * 52 * u, k.chin + .22 * k.Tb], [k.tcx + s * 40 * u, k.chin + .5 * k.Tb]], 3 * u, shade(col, .55)); }
  for (let i = 0; i < 2; i++) k.p.ell(k.tcx + 46 * u, k.chin + (.62 + i * .2) * k.Tb, 5 * u, 5 * u, shade(col, .7), 1.4 * u);
  k.p.stroke([[k.tcx - 70 * u, k.chin + .34 * k.Tb], [k.tcx - 42 * u, k.chin + .34 * k.Tb]], 3 * u, shade(col, .5));   // breast pocket welt (his right = screen left)
}});
/** a doctor's bag in the left hand */
export const docBag = (col = '#3a2016'): Costume => ({hand: k => { const hs = k.hands as P2[]; if (!hs.length) return; const h = hs.reduce((m, q) => (q[0] < m[0] ? q : m), hs[0]), u = k.u;
  fill(k, [[h[0] - 34 * u, h[1] + 14 * u], [h[0] + 34 * u, h[1] + 14 * u], [h[0] + 40 * u, h[1] + 62 * u], [h[0] - 40 * u, h[1] + 62 * u]], col, .6, 40 * u);
  k.p.arc(h[0], h[1] + 14 * u, 16 * u, 12 * u, 180, 360, 3 * u, shade(col, .6)); }});
/** the dark spot on his shirt (non-graphic: a small stain on the right chest), k = 0..1 */
export const SPOT = {k: 0};
const spot: Costume = {torso: k => { if (SPOT.k <= 0) return; const u = k.u; k.p.ell(k.tcx - 52 * u, k.chin + .3 * k.Tb, 9 * u * SPOT.k, 8 * u * SPOT.k, '#3a1414', 0); }};

export const HERO = refStyle({jacket: '#2e2a28', pants: '#2a2622', boots: '#121214', hat: 'hair', hair: '#7a5a3a', hairStyle: 'short', brows: '#6a4a2a', stache: 'walrus', build: 'stout', iris: '#4a6a8e', hand: true} as Outfit);
const HERO_BASE = [waistcoat('#4a3a2a', '#c8a040'), collar('#f4f1ea'), tie('#2a2030', '#5a4a6a'), spot, overcoat('#2e2a28'), glasses('#3a3a40')];
export const HERO_HAT: Costume = dress(...HERO_BASE, feltHat(), track('hero'));
export const HERO_BARE: Costume = dress(...HERO_BASE, track('hero'));
/** on stage, hat off: slicked short hair (the 'short' locks read spiky without the hat) */
export const HERO_STAGE: Outfit = {...HERO, hairStyle: 'slick'};
// a silhouette: near-black skin tone + clothes, so he reads as a dark shape against the lit crowd (non-graphic, no face)
export const GUNMAN = {...refStyle({jacket: '#121216', pants: '#101014', boots: '#0a0a0c', hat: 'hair', hair: '#0c0c0e', hairStyle: 'short', brows: '#0c0c0e', build: 'adult', iris: '#0c0c0e', hand: true} as Outfit), skin: '#26262e'};
export const GUNMAN_C: Costume = dress(flatCap('#1e1e22'), track('gun'));
export const AIDE1 = refStyle({jacket: '#22242c', pants: '#22242c', boots: '#121214', hat: 'hair', hair: '#3a2a1c', hairStyle: 'short', brows: '#3a2a1c', stache: 'handlebar', build: 'adult', iris: '#3a5a3a', hand: true} as Outfit);
export const AIDE1_C: Costume = dress(collar('#f4f1ea'), tie('#5a1a1a', '#8a3a3a'), bowler(), track('aide1'));
export const AIDE2 = refStyle({jacket: '#3a3430', pants: '#2a2622', boots: '#121214', hat: 'hair', hair: '#d8d0c0', hairStyle: 'balding', brows: '#c8c0b0', beard: 'chin', build: 'stout', iris: '#5a4a3a', hand: true} as Outfit);
export const AIDE2_C: Costume = dress(collar('#f4f1ea'), tie('#1a2a4a', '#3a4a6a'), glasses('#2a2a2a'), docBag(), track('aide2'));
export const EXTRA = [
  refStyle({jacket: '#3a2a22', pants: '#2a2420', boots: '#121214', hat: 'hair', hair: '#2a1c14', hairStyle: 'short', brows: '#2a1c14', stache: 'chevron', build: 'adult', iris: '#4a3a2a', hand: true} as Outfit),
  refStyle({jacket: '#2a3040', pants: '#22242c', boots: '#121214', hat: 'hair', hair: '#8a5a2a', hairStyle: 'messy', brows: '#8a5a2a', build: 'adult', iris: '#3a5a7a', hand: true} as Outfit),
  refStyle({jacket: '#4a4038', pants: '#2a2622', boots: '#121214', hat: 'hair', hair: '#5a4a3a', hairStyle: 'short', brows: '#5a4a3a', beard: 'full', build: 'stout', iris: '#4a3a2a', hand: true} as Outfit),
];
export const EXTRA_C: Costume[] = [dress(collar('#efe8d8'), bowler('#2a2420')), dress(flatCap('#4a4a3a')), dress(collar('#efe8d8'), tie('#3a2a1a', '#5a4a3a'), feltHat('#3a3a34'))];
