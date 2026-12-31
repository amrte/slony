import { build, folded, enliven } from './mesher.js';

self.onmessage = async ({ data }) => {
  const start = performance.now();
  try {
    const { doc, options } = data, m = options.of ? {} : options.paper ? await folded(doc, { ...options.paper, base: options.base }) : await build(doc, options);
    // For dreams: how this elephant can move
    if (options.live && (options.of ?? m).index?.length) Object.assign(m, await enliven(doc, options.of ?? m, options));
    const ms = performance.now() - start;
    self.postMessage({ id: data.id, ...m, ms }, ['position', 'index', 'normal', 'shade', 'tint', 'glow', 'part', 'thin', 'sway'].flatMap((k) => (m[k] ? [m[k].buffer] : [])));
  } catch (error) {
    self.postMessage({ id: data.id, error: String(error) });
  }
};
