// boot-slits cast: the sailor (yellow oilskin + sou'wester), the first mate (navy peacoat, cap, walrus moustache) and
// two deckhands. The knife and the hero boot are 3D (Boot.tsx) and sit at the drawn hands recorded here each draw.
import {type Costume, type Outfit} from '../../../../templates/bridge/toon';
import {beanie, capBadge, dress, oilskin, souwester} from './kit/costume';
import {refStyle} from './kit/world';

type P2 = [number, number];
/** where each card's hands are (design units 600 x 1000), written each draw */
export const HANDS: Record<string, {r: P2; l: P2; chin: number}> = {};
const track = (id: string): Costume => ({
  hand: k => { const hs = k.hands as P2[]; if (!hs.length) return; const r = hs.reduce((m, h) => (h[0] > m[0] ? h : m), hs[0]), l = hs.reduce((m, h) => (h[0] < m[0] ? h : m), hs[0]);
    HANDS[id] = {...(HANDS[id] ?? {chin: 300}), r, l}; },
  head: k => { HANDS[id] = {...(HANDS[id] ?? {r: [300, 500], l: [300, 500]}), chin: k.hc + k.Hb}; },
});
export const SAILOR = refStyle({jacket: '#e8b425', pants: '#3a3f4a', boots: '#1c1c1e', hat: 'hair', hair: '#3a2416', hairStyle: 'short', brows: '#3a2416',
  beard: 'stubble', build: 'adult', iris: '#4a6a8e', hand: true} as Outfit);
export const SAILOR_C: Costume = dress(oilskin('#e8b425'), souwester('#e8b425'), track('sailor'));
export const MATE = refStyle({jacket: '#253150', pants: '#2a2a32', boots: '#1a1a1a', hat: 'cap', cap: '#1d2436', hair: '#9a9a9a', brows: '#d8d8d8',
  stache: 'walrus', build: 'stout', iris: '#5a4030', buttons: '#e2b64a', hand: true} as Outfit);
export const MATE_C: Costume = dress(capBadge('#e2b64a'), track('mate'));
export const CREW: Outfit[] = [
  refStyle({jacket: '#d0642e', pants: '#34363e', boots: '#1d1d1f', hat: 'hair', hair: '#7a4a24', hairStyle: 'messy', brows: '#7a4a24', beard: 'full', build: 'adult', iris: '#3d6a3a', hand: true} as Outfit),
  refStyle({jacket: '#5f6e4c', pants: '#2e2e36', boots: '#1d1d1f', hat: 'hair', hair: '#151515', hairStyle: 'short', brows: '#151515', build: 'adult', iris: '#5a3a22', hand: true, skin: '#c99067'} as Outfit),
];
export const CREW_C: Costume[] = [dress(oilskin('#d0642e'), beanie('#2f3b58'), track('crew0')), dress(oilskin('#5f6e4c'), beanie('#8a2f2a'), track('crew1'))];
