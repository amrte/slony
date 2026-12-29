// Everything an elephant can be crossed with, by family. Each entry gives a place for the head
// (forward, up, size) and a body with real skin, built on the skeleton that already has its pose.
import { BEASTS } from './beasts.js';
import { BIRDS } from './birds.js';

export const FAMILIES = { 'Land animals': BEASTS, 'Birds and insects': BIRDS };
export const CROSS = Object.assign({}, ...Object.values(FAMILIES));
