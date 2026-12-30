import { build, folded } from './mesher.js';

self.onmessage = async ({ data }) => {
  const start = performance.now();
  try {
    const m = data.options.paper ? await folded(data.doc, { ...data.options.paper, base: data.options.base }) : await build(data.doc, data.options);
    const ms = performance.now() - start;
    self.postMessage({ id: data.id, ...m, ms }, [m.position.buffer, m.index.buffer, m.normal.buffer, ...(m.shade ? [m.shade.buffer] : []), ...(m.tint ? [m.tint.buffer] : []), ...(m.glow ? [m.glow.buffer] : []), ...(m.part ? [m.part.buffer] : []), ...(m.thin ? [m.thin.buffer] : [])]);
  } catch (error) {
    self.postMessage({ id: data.id, error: String(error) });
  }
};
