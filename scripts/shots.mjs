// Renders the shelf thumbnails with the gallery's own studio: npm run build && npm run shots [-- id ...]
import { preview } from 'vite';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JSON.parse(readFileSync('src/models.json')));
const server = await preview({ preview: { port: 0 } });
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 400, height: 700 }, deviceScaleFactor: 1, reducedMotion: 'reduce', hasTouch: true, isMobile: true });
page.on('pageerror', (e) => console.error('page error:', e.message));
for (const id of ids) {
  await page.goto(`${url}?${id}#${id}`);
  await page.addStyleTag({ content: '#stage{height:400px!important;min-height:0!important}' });
  await page.waitForFunction((want) => window.stage?.item?.id === want && window.stage.scene.environment, id, { timeout: 60000 });
  const data = await page.evaluate(async () => {
    window.stage.setMargins({ top: 0.02, bottom: 0.02 });
    const blob = await window.stage.picture();
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  await writeFile(`public/models/${id}/thumb.webp`, await sharp(Buffer.from(data)).resize(320, 320).webp({ quality: 86 }).toBuffer());
  console.log('thumbnail', id);
}
await browser.close();
await server.close();
