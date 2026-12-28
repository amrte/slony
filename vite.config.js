import { defineConfig } from 'vite';
// Relative paths, so the site works on GitHub Pages under /<repository>/.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200 } });
