// sidewalk-cuts cast. The worker (an orange hi-vis vest with silver bands over a grey tee, a navy cap, stubble, ear
// defenders round his neck, a deadpan stare) and the next-door neighbour (stout, balding, glasses, a chevron moustache,
// a mustard cardigan; a scarf in winter). Hands are tracked so 3D props (mug, grocery bag) sit in the drawn hands.
import {shade, type Costume, type Outfit} from '../../../../templates/bridge/toon';
import {collar, dress, fill, glasses, scarf} from './kit/costume';
import {refStyle} from './kit/world';

type P2 = [number, number];
export const HANDS: Record<string, {r: P2; l: P2}> = {};
const track = (id: string): Costume => ({hand: k => { const hs = k.hands as P2[]; if (!hs.length) return; const r = hs.reduce((m, h) => (h[0] > m[0] ? h : m), hs[0]), l = hs.reduce((m, h) => (h[0] < m[0] ? h : m), hs[0]); HANDS[id] = {r, l}; }});

/** a hi-vis vest: open front, two silver reflective bands round the body + over the shoulders */
const hiVis = (col = '#ff7a14'): Costume => ({torso: k => {
  const u = k.u, top = k.chin - 2 * u, bot = k.torsoBot + 8 * u, w = 1.18 * k.Ta;
  for (const s of [-1, 1]) {
    const panel: P2[] = [[k.tcx + s * 14 * u, top], [k.tcx + s * 18 * u, bot], [k.tcx + s * w, bot], [k.tcx + s * w, top + .1 * k.Tb], [k.tcx + s * .6 * k.Ta, top - 4 * u]];
    fill(k, panel, col, .7, k.Ta);
    for (const f of [.52, .74]) { const y = k.chin + f * k.Tb; k.p.band([[k.tcx + s * 17 * u, y], [k.tcx + s * w * .98, y]], '#dfe4ea', 9 * u, 1.4 * u); }
    k.p.band([[k.tcx + s * .5 * k.Ta, top], [k.tcx + s * .4 * k.Ta, k.chin + .5 * k.Tb]], '#dfe4ea', 7 * u, 1.2 * u);
  }
  k.p.stroke([[k.tcx - 8 * u, top + 30 * u], [k.tcx - 8 * u, bot]], 1.6 * u, shade('#8a8c90', .7));
}});
/** ear defenders resting round the neck */
const earDefenders: Costume = {torso: k => { const u = k.u, y = k.chin + 4 * u;
  k.p.band([[k.tcx - 34 * u, y], [k.tcx, y + 10 * u], [k.tcx + 34 * u, y]], '#2a2a2e', 6 * u, 1.2 * u);
  for (const s of [-1, 1]) k.p.ell(k.tcx + s * 36 * u, y - 2 * u, 12 * u, 15 * u, '#e8c020', 1.6 * u); }};
/** a cardigan: soft V front, big buttons, two patch pockets */
const cardigan = (col = '#c8952e'): Costume => ({torso: k => {
  const u = k.u, top = k.chin - 2 * u, bot = k.torsoBot + 22 * u, w = 1.35 * k.Ta;
  for (const s of [-1, 1]) { const p: P2[] = [[k.tcx + s * 6 * u, k.chin + .45 * k.Tb], [k.tcx + s * 6 * u, bot], [k.tcx + s * w, bot], [k.tcx + s * w, top], [k.tcx + s * 24 * u, top]]; fill(k, p, col, .7, k.Ta);
    const pk: P2[] = [[k.tcx + s * .35 * k.Ta, k.chin + .72 * k.Tb], [k.tcx + s * .95 * k.Ta, k.chin + .72 * k.Tb], [k.tcx + s * .95 * k.Ta, k.chin + .95 * k.Tb], [k.tcx + s * .35 * k.Ta, k.chin + .95 * k.Tb]];
    k.p.stroke([...pk, pk[0]], 2 * u, shade(col, .6)); }
  for (let i = 0; i < 4; i++) k.p.ell(k.tcx + 10 * u, k.chin + (.5 + i * .16) * k.Tb, 4.5 * u, 4.5 * u, '#5a3a1a', 1.2 * u);
}});

export const WORKER = refStyle({jacket: '#7a7e86', pants: '#3a4a64', boots: '#4a3424', hat: 'cap', cap: '#22305a', beard: 'stubble', build: 'adult', iris: '#4a6a3a', hand: true} as Outfit);
export const WORKER_C: Costume = dress(hiVis(), earDefenders, track('worker'));
export const NEIGHBOR = refStyle({jacket: '#e8e2d4', pants: '#6a5a48', boots: '#3a2a1e', hat: 'hair', hair: '#b8a890', hairStyle: 'balding', brows: '#8a7a64', stache: 'chevron', build: 'stout', iris: '#5a4a3a', hand: true} as Outfit);
const NB_BASE = [collar('#f4f1ea'), cardigan(), glasses('#3a2a20')];
export const NEIGHBOR_C: Costume = dress(...NB_BASE, track('nb'));
export const NEIGHBOR_W: Costume = dress(...NB_BASE, scarf('#3a6aa8'), track('nb'));
