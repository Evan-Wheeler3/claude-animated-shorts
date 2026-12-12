// jet-glider cast (no real names; invented people). The captain (tall, grey hair, white shirt, four-bar gold
// epaulettes, navy tie, calm: the weekend glider pilot), the co-pilot (younger, dark hair, glasses, three bars), the
// mechanic (orange coveralls, ear defenders, cap; the stick), the drag-strip dad (red cap, a striped tee, hot dog),
// the racers (fire suits), the crowd + kids. Hands are tracked so 3D props (stick, clipboard, hot dog, extinguisher)
// sit in the drawn hands.
import {shade, type Costume, type Outfit} from '../../../../templates/bridge/toon';
import {collar, dress, fill, glasses, overalls, tie} from './kit/costume';
import {refStyle} from './kit/world';

type P2 = [number, number];
export const HANDS: Record<string, {r: P2; l: P2}> = {};
const track = (id: string): Costume => ({hand: k => { const hs = k.hands as P2[]; if (!hs.length) return; const r = hs.reduce((m, h) => (h[0] > m[0] ? h : m), hs[0]), l = hs.reduce((m, h) => (h[0] < m[0] ? h : m), hs[0]); HANDS[id] = {r, l}; }});

/** pilot's epaulettes: n gold bars on each shoulder */
const epaulettes = (n: number): Costume => ({torso: k => { const u = k.u;
  for (const s of [-1, 1]) { const x0 = k.tcx + s * .45 * k.Ta, x1 = k.tcx + s * .98 * k.Ta, y = k.chin + 6 * u;
    fill(k, [[x0, y - 6 * u], [x1, y - 2 * u], [x1, y + 9 * u], [x0, y + 7 * u]], '#1a2440', .7, k.Ta);
    for (let i = 0; i < n; i++) { const f = .15 + i * .2; k.p.band([[x0 + (x1 - x0) * f, y - 4 * u], [x0 + (x1 - x0) * f, y + 7 * u]], '#e8b84a', 3.2 * u, .8 * u); } }
  // a breast pocket + wings badge
  k.p.band([[k.tcx + .3 * k.Ta, k.chin + .3 * k.Tb], [k.tcx + .7 * k.Ta, k.chin + .3 * k.Tb]], '#e8b84a', 4 * u, .8 * u); }});
const earDefenders: Costume = {torso: k => { const u = k.u, y = k.chin + 4 * u;
  k.p.band([[k.tcx - 34 * u, y], [k.tcx, y + 10 * u], [k.tcx + 34 * u, y]], '#2a2a2e', 6 * u, 1.2 * u);
  for (const s of [-1, 1]) k.p.ell(k.tcx + s * 36 * u, y - 2 * u, 12 * u, 15 * u, '#e8c020', 1.6 * u); }};
/** a striped tee: horizontal bands across the torso */
const stripes = (col: string): Costume => ({torso: k => { const u = k.u; for (let i = 0; i < 4; i++) { const y = k.chin + (.25 + i * .2) * k.Tb; k.p.band([[k.tcx - .95 * k.Ta, y], [k.tcx + .95 * k.Ta, y]], col, 7 * u, .8 * u); } }});
/** a racing fire suit: white side stripes + a sponsor-free chest patch */
const fireSuit = (stripe = '#ffffff'): Costume => ({torso: k => { const u = k.u;
  for (const s of [-1, 1]) k.p.band([[k.tcx + s * .82 * k.Ta, k.chin + 8 * u], [k.tcx + s * .86 * k.Ta, k.torsoBot]], stripe, 7 * u, .8 * u);
  k.p.ell(k.tcx - .45 * k.Ta, k.chin + .35 * k.Tb, 10 * u, 7 * u, '#ffd23a', 1.2 * u);
  k.p.stroke([[k.tcx, k.chin], [k.tcx, k.torsoBot]], 1.6 * u, shade('#8a8c90', .7)); }});

export const CAPTAIN = refStyle({jacket: '#f6f6f2', pants: '#1c2238', boots: '#141418', hat: 'hair', hair: '#b8b4ac', hairStyle: 'short', brows: '#8a8680', stache: 'pencil', build: 'adult', iris: '#4a6a8a', hand: true} as Outfit);
export const CAPTAIN_C: Costume = dress(collar('#ffffff'), tie('#1d3566', '#1d3566'), epaulettes(4), track('cap'));
export const COPILOT = refStyle({jacket: '#f6f6f2', pants: '#1c2238', boots: '#141418', hat: 'hair', hair: '#3a2a20', hairStyle: 'messy', brows: '#2a1a12', build: 'adult', iris: '#5a3a24', hand: true} as Outfit);
export const COPILOT_C: Costume = dress(collar('#ffffff'), tie('#1d3566', '#1d3566'), epaulettes(3), glasses('#2a1c17'), track('fo'));
export const MECHANIC = refStyle({jacket: '#e8742a', pants: '#d8662a', boots: '#3a2a1e', hat: 'cap', cap: '#22305a', beard: 'stubble', build: 'stout', iris: '#4a6a3a', hand: true} as Outfit);
export const MECHANIC_C: Costume = dress(overalls('#e8742a', '#c8ccd2'), earDefenders, track('mech'));
export const DAD = refStyle({jacket: '#3a6aa8', pants: '#6a6a5a', boots: '#e8e4dc', hat: 'cap', cap: '#c8282a', beard: 'full', build: 'stout', iris: '#5a4a3a', hand: true} as Outfit);
export const DAD_C: Costume = dress(stripes('#f4f2ea'), track('dad'));
export const RACER = refStyle({jacket: '#d8282a', pants: '#d8282a', boots: '#141418', hat: 'hair', hair: '#6a4a2a', hairStyle: 'short', build: 'adult', iris: '#4a6a8a', hand: true} as Outfit);
export const RACER_C: Costume = dress(fireSuit(), track('racer'));
export const RACER2 = refStyle({jacket: '#1d4aa8', pants: '#1d4aa8', boots: '#141418', hat: 'cap', cap: '#141418', beard: 'stubble', build: 'adult', iris: '#5a3a24', hand: true} as Outfit);
export const RACER2_C: Costume = dress(fireSuit('#ffd23a'), track('racer2'));
/** the crowd: a few varied adults + kids */
export const CROWD: {o: Outfit; c: Costume}[] = [
  {o: refStyle({jacket: '#e8c040', pants: '#3a4a6a', boots: '#3a2a1e', hat: 'hair', hair: '#a8742a', hairStyle: 'curly', build: 'adult', hand: true} as Outfit), c: dress()},
  {o: refStyle({jacket: '#5aa86a', pants: '#2a2a30', boots: '#e8e4dc', hat: 'cap', cap: '#2a6a3a', build: 'adult', hand: true} as Outfit), c: dress()},
  {o: refStyle({jacket: '#d86aa8', pants: '#5a6a8a', boots: '#f4f2ea', hat: 'hair', hair: '#2a1a12', hairStyle: 'slick', build: 'adult', hand: true} as Outfit), c: dress()},
  {o: refStyle({jacket: '#f4f2ea', pants: '#6a5a48', boots: '#3a2a1e', hat: 'hair', hair: '#d8c8a0', hairStyle: 'balding', stache: 'walrus', build: 'stout', hand: true} as Outfit), c: dress(stripes('#d8282a'))},
  {o: refStyle({jacket: '#3ab8e8', pants: '#2a3a5a', boots: '#e8e4dc', hat: 'cap', cap: '#e8742a', build: 'kid', hand: true} as Outfit), c: dress()},
  {o: refStyle({jacket: '#f2a33a', pants: '#3a4a6a', boots: '#e8e4dc', hat: 'hair', hair: '#6a3a1a', hairStyle: 'messy', build: 'kid', hand: true} as Outfit), c: dress()},
];
