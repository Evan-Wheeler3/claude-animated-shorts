// grease-fire cast: the cook (blue tee, white apron). The glass of water and the lid are 3D (Grease.tsx) and sit at the
// drawn hand recorded here each draw.
import {type Costume, type Outfit} from '../../../../templates/bridge/toon';
import {apron, dress} from './kit/costume';
import {refStyle} from './kit/world';

type P2 = [number, number];
/** where the cook's hands are on his card (design units 600 x 1000), written each draw */
export const GUYC = {hand: [300, 500] as P2, hand2: [300, 500] as P2, chin: 300};
export const track: Costume = {
  hand: k => { const hs = k.hands as P2[]; const r = hs.reduce((m, h) => (h[0] > m[0] ? h : m), hs[0]); const l = hs.reduce((m, h) => (h[0] < m[0] ? h : m), hs[0]);
    GUYC.hand = r ?? GUYC.hand; GUYC.hand2 = l ?? GUYC.hand2; },
  head: k => { GUYC.chin = k.hc + k.Hb; },
};
export const GUY = refStyle({jacket: '#4a78b8', pants: '#3a3a48', boots: '#4a3428', hat: 'hair', hair: '#2a1c14', hairStyle: 'messy', brows: '#2a1c14',
  build: 'adult', iris: '#6b4a2e', hand: true} as Outfit);
export const GUY_C: Costume = dress(apron('#f2efe6'), track);
