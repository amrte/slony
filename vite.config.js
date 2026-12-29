import { defineConfig } from 'vite';
// Relative paths, so the site works on GitHub Pages under /<repository>/.
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  build: { chunkSizeWarningLimit: 1200, rollupOptions: { input: ['index.html', 'create.html'] } },
});
