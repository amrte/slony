#!/usr/bin/env python3
"""Closes the openings of a scan with patches in the colour around them.

  python pipeline/patch.py work/publish/<id>/view.glb out.glb [--check]

The scan itself stays as it is. A filled solid of it shows where surface is missing; only those pieces are added.
Then run publish.py on out.glb once more, without any turning. --check only says how much is missing."""
import argparse
import sys
from pathlib import Path

import numpy as np
import trimesh
from scipy.spatial import cKDTree

sys.path.insert(0, str(Path(__file__).parent))
from publish import filled, load_parts  # noqa: E402


def coloured_points(parts, n=400000):
    """Points on the scan with their colour (linear)."""
    area = np.array([p.area for p in parts])
    pts, col = [], []
    for p, a in zip(parts, area):
        k = max(200, int(n * a / area.sum()))
        q, f, = trimesh.sample.sample_surface(p, k, seed=0)[:2]
        m = getattr(p.visual, "material", None)
        base = np.array(m.baseColorFactor[:3], float) if m is not None and getattr(m, "baseColorFactor", None) is not None else np.ones(3)
        if base.max() > 1:
            base = base / 255
        c = np.tile(base, (k, 1))
        image = getattr(m, "baseColorTexture", None)
        if image is not None and p.visual.uv is not None:
            im = np.asarray(image.convert("RGB")) / 255.0
            bary = trimesh.triangles.points_to_barycentric(p.triangles[f], q)
            uv = (p.visual.uv[p.faces[f]] * bary[:, :, None]).sum(1)
            x = np.clip((uv[:, 0] % 1 * im.shape[1]).astype(int), 0, im.shape[1] - 1)
            y = np.clip(((1 - uv[:, 1]) % 1 * im.shape[0]).astype(int), 0, im.shape[0] - 1)
            c = c * np.where(im[y, x] <= 0.04045, im[y, x] / 12.92, ((im[y, x] + 0.055) / 1.055) ** 2.4)
        pts.append(q)
        col.append(c)
    return np.concatenate(pts), np.concatenate(col)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("view", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--gap", type=float, default=0.007, help="surface further than this from the scan counts as missing")
    args = ap.parse_args()
    parts = load_parts(args.view, np.eye(4))
    whole = trimesh.util.concatenate([trimesh.Trimesh(p.vertices, p.faces, process=False) for p in parts])
    body, _ = filled(whole.vertices, whole.faces, 0, 220 if args.check else 300)
    pts, col = coloured_points(parts)
    tree = cKDTree(pts)
    mid = body.triangles_center
    far = tree.query(mid)[0]
    lost = far > args.gap
    share = body.area_faces[lost].sum() / body.area
    low = body.area_faces[lost & (mid[:, 1] < 0.02)].sum() / body.area
    print(f"{args.view.parent.name}: {100 * share:.1f} % missing, {100 * low:.1f} % of it soles")
    if args.check:
        return
    # The patches reach a little under the edge of the scan
    grown = far > args.gap * 0.25
    links = body.face_adjacency
    keep = lost.copy()
    for _ in range(6):
        near = np.zeros(len(keep), bool)
        near[links[keep[links[:, 0]], 1]] = True
        near[links[keep[links[:, 1]], 0]] = True
        keep |= near & (grown | (far > args.gap * 0.1))
    patch = trimesh.Trimesh(body.vertices, body.faces[keep], process=False)
    patch.remove_unreferenced_vertices()
    # Colours come from the rim and flow inwards: the mean of many near points, weighted by distance
    d, i = tree.query(patch.vertices, k=48)
    w = 1 / (d + 0.004) ** 2
    c = (col[i] * w[:, :, None]).sum(1) / w.sum(1, keepdims=True)
    for _ in range(30):
        s, n = np.zeros_like(c), np.zeros(len(c))
        for a, b in ((0, 1), (1, 2), (2, 0)):
            np.add.at(s, patch.faces[:, a], c[patch.faces[:, b]]); np.add.at(n, patch.faces[:, a], 1)  # noqa: E702
        c = 0.5 * c + 0.5 * s / np.maximum(n, 1)[:, None]
    # A small picture with one spot of colour for every corner, so that the patch is a textured part like the others
    side = int(np.ceil(np.sqrt(len(c))))
    px = np.zeros((side, side, 3))
    px.reshape(-1, 3)[: len(c)] = np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
    from PIL import Image

    # Neighbouring corners do not lie side by side in that picture, so colours go per face instead
    palette, idx = np.unique((np.clip(px.reshape(-1, 3)[: len(c)], 0, 1) * 31).round().astype(np.uint8), axis=0, return_inverse=True)
    face = idx.reshape(-1)[patch.faces[:, 0]]
    side = int(np.ceil(np.sqrt(len(palette))))
    im = np.zeros((side * 4, side * 4, 3), np.uint8)
    for k, q in enumerate(palette):
        im[k // side * 4 : k // side * 4 + 4, k % side * 4 : k % side * 4 + 4] = np.round(q / 31 * 255)
    flat = trimesh.Trimesh(patch.vertices[patch.faces].reshape(-1, 3), np.arange(3 * len(patch.faces)).reshape(-1, 3), process=False)
    uv = np.repeat(np.stack([(face % side + 0.5) / side, 1 - (face // side + 0.5) / side], 1), 3, 0)
    flat.visual = trimesh.visual.TextureVisuals(uv=uv, material=trimesh.visual.material.PBRMaterial(baseColorTexture=Image.fromarray(im), metallicFactor=0.0, roughnessFactor=0.8))
    flat.vertex_normals = np.repeat(patch.vertex_normals[patch.faces].reshape(-1, 3), 1, 0)
    trimesh.Scene([*parts, flat]).export(args.out, include_normals=True)
    print("patch faces", len(flat.faces))


if __name__ == "__main__":
    main()
