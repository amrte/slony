#!/usr/bin/env python3
"""Paints a surface with the colours of a point cloud. Used where a scan consists of points only."""
import sys
from pathlib import Path

import numpy as np
import trimesh
from PIL import Image
from scipy.spatial import cKDTree

sys.path.insert(0, str(Path(__file__).parent))
from texture import unwrap  # noqa: E402


def texels(uv, faces, size):
    """Which triangle covers each pixel, and where in it: pixel row, pixel column, triangle, three weights."""
    t = uv[faces] * size - 0.5
    lo = np.floor(t.min(1)).astype(int)
    span = np.ceil(t.max(1)).astype(int) - lo + 1
    area = span[:, 0] * span[:, 1]
    rows, cols, which, weights = [], [], [], []
    order = np.argsort(area)
    for batch in np.split(order, np.searchsorted(np.cumsum(area[order]), np.arange(6e6, area.sum(), 6e6))):
        if not len(batch):
            continue
        k = np.repeat(batch, area[batch])
        n = np.arange(len(k)) - np.repeat(np.cumsum(area[batch]) - area[batch], area[batch])
        x, y = lo[k, 0] + n % span[k, 0], lo[k, 1] + n // span[k, 0]
        a, b, c = t[k, 0], t[k, 1], t[k, 2]
        e = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])
        e = np.where(np.abs(e) < 1e-12, 1e-12, e)
        v = ((x - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (y - a[:, 1])) / e
        w = ((b[:, 0] - a[:, 0]) * (y - a[:, 1]) - (x - a[:, 0]) * (b[:, 1] - a[:, 1])) / e
        g = np.stack([1 - v - w, v, w], 1)
        near = (g > -0.02).all(1) & (x >= 0) & (y >= 0) & (x < size) & (y < size)
        rows.append(y[near]), cols.append(x[near]), which.append(k[near]), weights.append(np.clip(g[near], 0, 1))
    return tuple(map(np.concatenate, (rows, cols, which, weights)))


def paint(verts, faces, points, colours, size=4096, blur=5, out=None):
    """points: n x 3, colours: n x 3 in 0..1 as seen on a screen. Returns a textured mesh."""
    mesh = trimesh.Trimesh(verts, faces, process=False)
    normals = np.asarray(mesh.vertex_normals)
    back, faces, uv, charts = unwrap(mesh, size)
    row, col, which, w = texels(uv, faces, size)
    at = (np.asarray(verts)[back][faces[which]] * w[:, :, None]).sum(1)
    tree, colour = cKDTree(points), np.zeros((len(at), 3), np.float32)
    for k in range(0, len(at), 400000):
        d, i = tree.query(at[k : k + 400000], k=blur, workers=3)
        s = 1 / (d + 0.3 * np.median(d[:, 0]) + 1e-9) ** 2
        colour[k : k + 400000] = (colours[i] * s[:, :, None]).sum(1) / s.sum(1, keepdims=True)
    sheet, done = np.zeros((size, size, 3), np.float32), np.zeros((size, size), bool)
    sheet[row, col], done[row, col] = colour, True
    # Bleed a few pixels over the edges, so that no seam shows
    for _ in range(6):
        total, count = np.zeros_like(sheet), np.zeros((size, size), np.float32)
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            total += np.roll(sheet * done[..., None], (dy, dx), (0, 1))
            count += np.roll(done, (dy, dx), (0, 1))
        new = ~done & (count > 0)
        sheet[new] = total[new] / count[new][:, None]
        done |= new
    sheet[~done] = np.median(colour[:: max(1, len(colour) // 50000)], 0)
    image = Image.fromarray(np.round(np.clip(sheet[::-1], 0, 1) * 255).astype(np.uint8))
    result = trimesh.Trimesh(np.asarray(verts)[back], faces, vertex_normals=normals[back], process=False)
    skin = trimesh.visual.material.PBRMaterial(baseColorTexture=image, metallicFactor=0.0, roughnessFactor=0.85)
    result.visual = trimesh.visual.TextureVisuals(uv=uv, material=skin)
    print(f"{len(faces)} faces, {charts} pieces, {done.mean():.0%} of the picture used")
    if out:
        trimesh.Scene([result]).export(out, include_normals=True)
    return result
