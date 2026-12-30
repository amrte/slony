// What a new elephant starts with.
import { pose, odd } from './skeleton.js';
import { more } from './extras.js';

export function fresh() {
  return {
    v: 1, name: '', style: 'clay', pose: pose(), odd: odd(), more: more(), mix: {}, stuff: { all: null, parts: {} }, both: true, shapes: [], base: null,
    look: { likeness: 1, exaggerate: 0, chance: 0, seed: 1, detail: 0.5 },
    paper: '#c3dae4', colour: '#d9c6a5', finish: 'matt',
  };
}
