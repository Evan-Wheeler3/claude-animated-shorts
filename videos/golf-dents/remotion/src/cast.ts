// golf-dents cast: the golfer (flat cap, tweed jacket, green waistcoat), the champion (bowler, checked jacket, bow tie,
// handlebar moustache) and a small crowd of club members. Hands are tracked per card so the 3D hammer / club / cash case
// sit in the drawn hands.
import {type Costume, type Outfit} from '../../../../templates/bridge/toon';
import {bowler, bowtie, collar, dress, flatCap, sunHat, tie, tweed, waistcoat} from './kit/costume';
import {refStyle} from './kit/world';

type P2 = [number, number];
/** where each card's hands are (design units 600 x 1000), written each draw */
export const HANDS: Record<string, {r: P2; l: P2; chin: number}> = {};
const track = (id: string): Costume => ({
  hand: k => { const hs = k.hands as P2[]; if (!hs.length) return; const r = hs.reduce((m, h) => (h[0] > m[0] ? h : m), hs[0]), l = hs.reduce((m, h) => (h[0] < m[0] ? h : m), hs[0]);
    HANDS[id] = {...(HANDS[id] ?? {chin: 300}), r, l}; },
  head: k => { HANDS[id] = {...(HANDS[id] ?? {r: [300, 500], l: [300, 500]}), chin: k.hc + k.Hb}; },
});
export const GOLFER = refStyle({jacket: '#7a5a3c', pants: '#4a4036', boots: '#2a1c14', hat: 'hair', hair: '#5a3a22', hairStyle: 'short', brows: '#5a3a22',
  stache: 'chevron', build: 'adult', iris: '#4a6a8e', hand: true} as Outfit);
export const GOLFER_C: Costume = dress(tweed(), waistcoat('#3f6a3a', '#d9b25a'), collar(), tie('#7a2a24', '#d9b25a'), flatCap('#6a5238'), track('golfer'));
export const CHAMP = refStyle({jacket: '#a83a30', pants: '#e4d8bc', boots: '#1c1a1a', hat: 'hair', hair: '#2a1c14', hairStyle: 'short', brows: '#2a1c14',
  stache: 'handlebar', build: 'adult', iris: '#3a2a1c', hand: true, buttons: '#e8c45a'} as Outfit);
export const CHAMP_C: Costume = dress(tweed('rgba(250,235,200,.32)'), collar(), bowtie('#1f2a44'), bowler('#1e1c1f'), track('champ'));
export const CROWD: Outfit[] = [
  refStyle({jacket: '#3a4a6a', pants: '#2e2e36', boots: '#1d1d1f', hat: 'hair', hair: '#8a8a8a', hairStyle: 'short', brows: '#cfcfcf', stache: 'walrus', build: 'stout', iris: '#3d6a3a', hand: true} as Outfit),
  refStyle({jacket: '#d9c7a4', pants: '#5a4a3a', boots: '#2a1c14', hat: 'hair', hair: '#a8662e', hairStyle: 'curly', brows: '#a8662e', build: 'adult', iris: '#5a3a22', hand: true, dress: '#6a8ab0'} as Outfit),
  refStyle({jacket: '#5a6a3a', pants: '#3a3a30', boots: '#1d1d1f', hat: 'hair', hair: '#1a1a1a', hairStyle: 'short', brows: '#1a1a1a', beard: 'full', build: 'adult', iris: '#5a3a22', hand: true, skin: '#c99067'} as Outfit),
];
export const CROWD_C: Costume[] = [dress(collar(), tie('#2a3a5a', '#c9a24a'), bowler('#3a2e26'), track('crowd0')), dress(sunHat('#e9cf8a', '#5a7ab0'), track('crowd1')),
  dress(collar(), flatCap('#4a4a3a'), track('crowd2'))];
