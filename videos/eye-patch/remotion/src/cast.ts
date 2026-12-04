// eye-patch cast: the pirate (red coat, tricorn, a patch that moves between his eyes) and the rival in the hold.
import {INK, shade, type Costume, type Kit, type Outfit} from '../../../../templates/bridge/toon';
import {belt, dress, scarf, tricorn} from './kit/costume';
import {refStyle} from './kit/world';

type P2 = [number, number];
const ellipse = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 36): P2[] =>
  Array.from({length: n + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });
const fill = (k: Kit, pts: P2[], col: string, dark = .72, R?: number) => { k.p.shadedFill(pts, col, shade(col, dark), k.light, R ?? k.Ha, .4); k.p.inkRing(pts, k.ow * .85, k.thick); };

/** eye patch. pos: -1 / +1 = over the screen-left / right eye (anything between = sliding across, lifted over the nose);
 *  lift 0..1 = pushed up onto the forehead (the eye under it shows); peek 0..1 = a cut-away of the eye under the patch,
 *  its pupil wide open (dark-adapted) */
export const patch = (pos: number, lift = 0, peek = 0): Costume => ({head: k => { const lay = k.p.layer; k.p.layer = 0; try {
  const ex = 300 + pos * .3 * k.Ha, mid = 1 - Math.abs(pos), ey = k.hc - lift * .5 * k.Hb - mid * .22 * k.Hb, u = k.u;
  const rx = .2 * k.Ha, ry = .17 * k.Hb;
  // strap: from the patch up over the brow on its own side, and back across the forehead on the other
  const side = pos >= 0 ? 1 : -1;
  k.p.band([[ex + side * rx * .8, ey - ry * .3], [300 + side * .98 * k.Ha, ey - .25 * k.Hb - 6 * u]], '#1d1a18', 5 * u, 1.2 * u, 'round');
  k.p.band([[ex - side * rx * .8, ey - ry * .5], [300 - side * .5 * k.Ha, k.hc - (.42 + .3 * lift) * k.Hb], [300 - side * .98 * k.Ha, k.hc - (.5 + .2 * lift) * k.Hb]], '#1d1a18', 5 * u, 1.2 * u, 'round');
  fill(k, ellipse(ex, ey, rx, ry), '#24201e', .6, rx);
  if (peek > 0) {   // cut-away: the covered eye, pupil wide open
    const r = rx * .78 * peek;
    fill(k, ellipse(ex, ey, r, r * .85), '#f4f1ea', .85, r);
    fill(k, ellipse(ex, ey + r * .05, r * .62, r * .62), '#111111', .9, r);
    fill(k, ellipse(ex - r * .2, ey - r * .25, r * .14, r * .14), '#ffffff', 1, r);
  } else fill(k, ellipse(ex - rx * .3, ey - ry * .35, rx * .25, ry * .18), '#4a4440', .8, rx);   // a little shine
} finally { k.p.layer = lay; } }});

/** a curved cutlass in the right hand */
export const cutlass = (hand = 1): Costume => ({hand: k => { const [x, y] = k.hands[hand] ?? k.hands[0], u = k.u;
  const blade: P2[] = [[x - 3 * u, y - 4 * u], [x + 18 * u, y - 60 * u], [x + 40 * u, y - 110 * u], [x + 34 * u, y - 112 * u], [x + 8 * u, y - 62 * u], [x + 3 * u, y - 4 * u]];
  fill(k, blade, '#d8dde2', .7, 30 * u);
  k.p.band([[x - 10 * u, y - 4 * u], [x + 12 * u, y - 4 * u]], '#c9a24a', 6 * u, 1.4 * u, 'round');
  k.p.band([[x, y - 2 * u], [x, y + 14 * u]], '#3a2618', 7 * u, 1.4 * u, 'round'); }});

export const PIRATE = refStyle({jacket: '#b3262e', pants: '#2b2a33', boots: '#2a1c14', hat: 'hair', hair: '#2a1d16', hairStyle: 'short', brows: '#2a1d16',
  moustache: '#2a1d16', stache: 'walrus', beard: 'chin', build: 'stout', iris: '#4a3220', hand: true} as Outfit);
export const PIRATE_C = (extra?: Costume) => extra ? dress(tricorn('#2a2320', '#d4a640'), belt('#2a1c14', '#d4a640'), extra) : dress(tricorn('#2a2320', '#d4a640'), belt('#2a1c14', '#d4a640'));
export const RIVAL = refStyle({jacket: '#3f6b3a', pants: '#3b3226', boots: '#2a1c14', hat: 'hair', hair: '#6b4a2a', hairStyle: 'messy', brows: '#4a321c',
  moustache: '#6b4a2a', stache: 'pencil', build: 'adult', iris: '#3f6a9a', hand: true} as Outfit);
export const RIVAL_C = dress(scarf('#c8372d'), belt('#2a1c14', '#9aa0a6'), cutlass(1));
export {INK};
