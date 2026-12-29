// Compress work/publish/<id> into public/models/<id>. Usage: npm run pack [-- id ...]
import { readdir, mkdir, copyFile, stat, readFile, writeFile } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, prune, weld, meshopt, reorder, textureCompress } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const ids = process.argv.slice(2).length ? process.argv.slice(2) : await readdir('work/publish');
const mb = async (f) => ((await stat(f)).size / 1e6).toFixed(1) + ' MB';

for (const id of ids) {
  const from = `work/publish/${id}`;
  const to = `public/models/${id}`;
  await mkdir(to, { recursive: true });

  const view = await io.read(`${from}/view.glb`);
  await view.transform(
    dedup(),
    prune({ keepAttributes: true }),
    weld(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 90, resize: [4096, 4096] }),
    meshopt({ encoder: MeshoptEncoder, quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 14, quantizeGeneric: 8 }),
  );
  await io.write(`${to}/view.glb`, view);

  // publish.py already snapped the print model to a grid and tested it there. Store those
  // exact whole numbers, so that nothing can move and open a crack.
  const info = JSON.parse(await readFile(`${from}/info.json`));
  const print = await io.read(`${from}/print.glb`);
  const [node] = print.getRoot().listNodes().filter((n) => n.getMesh());
  const [primitive] = node.getMesh().listPrimitives();
  const position = primitive.getAttribute('POSITION');
  position.setArray(Uint16Array.from(position.getArray(), (v) => Math.round(v / info.gridStep)));
  node.setMatrix([info.gridStep, 0, 0, 0, 0, info.gridStep, 0, 0, 0, 0, info.gridStep, 0, 0, 0, 0, 1]);
  print.createExtension(KHRMeshQuantization).setRequired(true);
  print.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: 'quantize' });
  await print.transform(prune(), reorder({ encoder: MeshoptEncoder, target: 'size' }));
  await io.write(`${to}/print.glb`, print);

  await sharp(`${from}/floor.png`).webp({ quality: 90 }).toFile(`${to}/floor.webp`);
  await copyFile(`${from}/info.json`, `${to}/info.json`);
  for (const f of await readdir(from)) if (/^photo/.test(f)) await copyFile(`${from}/${f}`, `${to}/${f}`);
  console.log(id, 'view', await mb(`${to}/view.glb`), 'print', await mb(`${to}/print.glb`));
}

// One index file, so the page needs a single request for all sizes.
const index = {};
for (const id of await readdir('public/models')) index[id] = JSON.parse(await readFile(`public/models/${id}/info.json`));
const photos = {};
for (const id of Object.keys(index)) {
  const list = await readFile(`public/models/${id}/photos.json`, 'utf8').catch(() => null);
  if (list) photos[id] = JSON.parse(list);
}
await writeFile('src/photos.json', JSON.stringify(photos) + '\n');
await writeFile('src/models.json', JSON.stringify(index, null, 2) + '\n');

// When each elephant joined the collection. A remake keeps its first date.
const known = JSON.parse(await readFile('src/added.json', 'utf8').catch(() => '{}'));
const now = `${new Date().toISOString().slice(0, 19)}Z`;
const added = Object.entries(index).map(([id]) => [id, known[id] ?? now]);
added.sort(([a, s], [b, t]) => s.localeCompare(t) || a.localeCompare(b));
await writeFile('src/added.json', JSON.stringify(Object.fromEntries(added), null, 1) + '\n');

// The part of the museum queue that the page needs, for elephants that are finished.
const queue = JSON.parse(await readFile('pipeline/museum.json'));
const keys = ['name', 'place', 'date', 'mat', 'museum', 'city', 'lic', 'url', 'author', 'story', 'paper', 'yaw', 'pitch', 'material'];
const museum = queue
  .filter((q) => index[q.slug] && !q.skip)
  .map((q) => ({ id: q.slug, scan: Boolean(q.scan), ...Object.fromEntries(keys.filter((k) => q[k] !== undefined && q[k] !== '').map((k) => [k, q[k]])) }));
await writeFile('src/museum.json', JSON.stringify(museum, null, 1) + '\n');
