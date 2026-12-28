// Turns the print model (z up, 1 unit tall) into files a slicer opens at the chosen size.
import { zipSync, strToU8 } from 'fflate';

const DENSITY = 1.24; // PLA, g/cm3
const WALL = 1.2; // three 0.4 mm lines
const INFILL = 0.15;

/** Rough filament weight in grams for a print of the given height in mm. */
export function grams(info, height) {
  const volume = info.volume * height ** 3;
  const shell = Math.min(volume, info.area * height ** 2 * WALL);
  return ((shell + (volume - shell) * INFILL) / 1000) * DENSITY;
}

export function dimensions(info, height) {
  return info.size.map((v) => Math.round(v * height));
}

export function toSTL(geometry, height, title) {
  const p = geometry.attributes.position.array;
  const index = geometry.index.array;
  const count = index.length / 3;
  const buffer = new ArrayBuffer(84 + count * 50);
  const view = new DataView(buffer);
  new Uint8Array(buffer).set(strToU8(`${title} - millimetres`.replace(/[^\x20-\x7e]/g, '').slice(0, 79)));
  view.setUint32(80, count, true);
  let at = 84;
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = Math.hypot(...n) || 1;
    for (const x of n) view.setFloat32(at, x / l, true), (at += 4);
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) view.setFloat32(at, p[i + k] * height, true), (at += 4);
    at += 2;
  }
  return new Blob([buffer], { type: 'model/stl' });
}

const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function to3MF(geometry, height, { title, designer, licence }) {
  const p = geometry.attributes.position.array;
  const index = geometry.index.array;
  const chunks = [
    `<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">` +
      `<metadata name="Title">${xml(title)}</metadata><metadata name="Designer">${xml(designer)}</metadata>` +
      `<metadata name="LicenseTerms">${xml(licence)}</metadata>` +
      `<resources><object id="1" type="model" name="${xml(title)}"><mesh><vertices>`,
  ];
  let part = '';
  const flush = (force) => {
    if (force || part.length > 1e6) {
      chunks.push(part);
      part = '';
    }
  };
  const mm = (v) => +(v * height).toFixed(4);
  for (let i = 0; i < p.length; i += 3) {
    part += `<vertex x="${mm(p[i])}" y="${mm(p[i + 1])}" z="${mm(p[i + 2])}"/>`;
    flush();
  }
  part += '</vertices><triangles>';
  for (let i = 0; i < index.length; i += 3) {
    part += `<triangle v1="${index[i]}" v2="${index[i + 1]}" v3="${index[i + 2]}"/>`;
    flush();
  }
  part += '</triangles></mesh></object></resources><build><item objectid="1"/></build></model>';
  flush(true);
  const bytes = chunks.map(strToU8);
  const model = new Uint8Array(bytes.reduce((n, b) => n + b.length, 0));
  let at = 0;
  for (const b of bytes) model.set(b, at), (at += b.length);
  const files = {
    '[Content_Types].xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
    ),
    '_rels/.rels': strToU8(
      '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
    ),
    '3D/3dmodel.model': model,
  };
  return new Blob([zipSync(files, { level: 6 })], { type: 'model/3mf' });
}

export function save(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
