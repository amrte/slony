#!/usr/bin/env python3
"""Paint a generated shape with the colours of the photos it was made from.

  python pipeline/texture.py work/my-elephant

Reads shape.ply and cut_*.png, finds where each photo was taken from, removes the light
that is baked into the photos, projects the colours, and fills in what no photo shows.
Writes model.glb and match_*.jpg (photo next to the matched view, to check the fit).
"""
import argparse
from pathlib import Path

import cv2
import numpy as np
import trimesh
from PIL import Image
from scipy.ndimage import distance_transform_edt
from scipy.optimize import minimize
from scipy.spatial import cKDTree
from trimesh.ray.ray_pyembree import RayMeshIntersector


def simplify(mesh, faces):
    import pymeshlab

    ms = pymeshlab.MeshSet()
    ms.add_mesh(pymeshlab.Mesh(mesh.vertices, mesh.faces))
    ms.meshing_decimation_quadric_edge_collapse(targetfacenum=faces, optimalplacement=True)
    m = ms.current_mesh()
    return trimesh.Trimesh(m.vertex_matrix(), m.face_matrix(), process=False)


def camera(pose):
    """Pose = azimuth, elevation, roll, distance, image x, image y, image scale."""
    az, el, roll, dist = pose[0], pose[1], pose[2], np.clip(pose[3], 2.0, 20.0)
    back = np.array([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)])
    right = np.cross([0, 1, 0], back)
    right /= np.linalg.norm(right)
    up = np.cross(back, right)
    c, s = np.cos(roll), np.sin(roll)
    return back * dist, np.stack([c * right + s * up, c * up - s * right, back]), dist


def project(points, pose):
    eye, axes, dist = camera(pose)
    q = (points - eye) @ axes.T
    f = pose[6] * dist
    return np.stack([pose[4] + f * q[:, 0] / -q[:, 2], pose[5] - f * q[:, 1] / -q[:, 2]], -1), -q[:, 2]


def view(rays, normals, pose, size):
    """Normals of the shape seen from a pose; NaN where the ray misses."""
    eye, axes, dist = camera(pose)
    f = pose[6] * dist
    y, x = np.mgrid[0:size, 0:size].reshape(2, -1) + 0.5
    d = np.stack([(x / size - pose[4]) / f, -(y / size - pose[5]) / f, -np.ones(size * size)], -1) @ axes
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    tri = rays.intersects_first(np.broadcast_to(eye, d.shape), d)
    out = np.full((size * size, 3), np.nan)
    out[tri >= 0] = normals[tri[tri >= 0]]
    return out.reshape(size, size, 3)


def harmonics(n):
    x, y, z = n.T
    return np.stack([np.ones_like(x), x, y, z, x * y, y * z, x * z, x * x - y * y, 3 * z * z - 1], -1)


def framed(img, size):
    """Photo cropped to a square around the object; also returns the crop box in pixels."""
    a = np.asarray(img)
    ys, xs = np.where(a[..., 3] > 127)
    side = max(np.ptp(xs), np.ptp(ys)) * 1.15
    x0, y0 = (xs.min() + xs.max()) / 2 - side / 2, (ys.min() + ys.max()) / 2 - side / 2
    m = np.array([[size / side, 0, -x0 * size / side], [0, size / side, -y0 * size / side]])
    small = cv2.warpAffine(a, m, (size, size), flags=cv2.INTER_AREA)
    return small, (x0, y0, side)


def score(rays, normals, pose, mask, gray, size):
    """How well silhouette and shading agree. The shading term tells front from back."""
    n = view(rays, normals, pose, size)
    hit = ~np.isnan(n[..., 0])
    both = hit & mask
    iou = both.sum() / max((hit | mask).sum(), 1)
    if both.sum() < 60:
        return 0.0
    basis = harmonics(n[both])
    g = gray[both]
    fit = basis @ np.linalg.lstsq(basis, g, rcond=None)[0]
    r2 = 1 - ((g - fit) ** 2).sum() / (((g - g.mean()) ** 2).sum() + 1e-6)
    return iou + 0.5 * max(r2, 0)


def find_pose(mesh, img, log):
    size = 72
    small, _ = framed(img, size)
    mask = small[..., 3] > 127
    gray = small[..., :3].mean(-1) / 255
    rays, normals = RayMeshIntersector(mesh), np.asarray(mesh.face_normals)
    pts = mesh.vertices[:: max(1, len(mesh.vertices) // 3000)]
    ys, xs = np.where(mask)
    want = np.array([xs.min(), xs.max() + 1, ys.min(), ys.max() + 1]) / size

    def fitted(az, el):
        pose = np.array([az, el, 0, 5.0, 0.5, 0.5, 1.0])
        for _ in range(2):
            p, _z = project(pts, pose)
            lo, hi = p.min(0), p.max(0)
            ratio = max(want[1] - want[0], want[3] - want[2]) / max(hi - lo)
            mid = (lo + hi) / 2
            pose[6] *= ratio
            pose[4:6] = [(want[0] + want[1]) / 2, (want[2] + want[3]) / 2] - (mid - pose[4:6]) * ratio
        return pose

    trial = [fitted(a, e) for a in np.arange(0, 2 * np.pi, np.pi / 16) for e in (-0.1, 0.15, 0.4, 0.8)]
    ranked = sorted(trial, key=lambda p: -score(rays, normals, p, mask, gray, size))[:6]
    step = np.array([0.1, 0.1, 0.05, 1.0, 0.02, 0.02, 0.03])
    best, value = None, -1
    for start in ranked:
        simplex = np.vstack([start, start + np.diag(step)])
        r = minimize(
            lambda p: -score(rays, normals, p, mask, gray, size),
            start,
            method="Nelder-Mead",
            options={"initial_simplex": simplex, "maxfev": 260, "xatol": 1e-4, "fatol": 1e-5},
        )
        if -r.fun > value:
            best, value = r.x, -r.fun
    size = 200
    small, _ = framed(img, size)
    mask, gray = small[..., 3] > 127, small[..., :3].mean(-1) / 255
    r = minimize(
        lambda p: -score(rays, normals, p, mask, gray, size),
        best,
        method="Nelder-Mead",
        options={"initial_simplex": np.vstack([best, best + np.diag(step / 5)]), "maxfev": 250},
    )
    n = view(rays, normals, r.x, size)
    hit = ~np.isnan(n[..., 0])
    iou = (hit & mask).sum() / (hit | mask).sum()
    log(f"camera at {np.degrees(r.x[0]) % 360:.0f} deg around, {np.degrees(r.x[1]):.0f} up; outline match {iou:.0%}")
    return r.x, iou


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("folder", type=Path)
    ap.add_argument("--faces", type=int, default=250000)
    ap.add_argument("--size", type=int, default=4096, help="texture size in pixels")
    ap.add_argument("--min-match", type=float, default=0.8, help="ignore photos whose outline fits worse than this")
    ap.add_argument("--delight", type=float, default=0.8, help="how much of the photo's own light to remove, 0 to 1")
    args = ap.parse_args()

    dense = trimesh.load(args.folder / "shape.ply", process=False)
    mesh = simplify(dense, args.faces) if len(dense.faces) > args.faces else dense
    mesh.fix_normals()
    print(f"{len(dense.faces):,} -> {len(mesh.faces):,} triangles")
    proxy = simplify(mesh, 30000)

    photos = []
    for path in sorted(args.folder.glob("cut_*.png")):
        img = Image.open(path)
        pose, iou = find_pose(proxy, img, lambda t: print(f"{path.name}: {t}", flush=True))
        crop, _ = framed(img, 512)
        n = view(RayMeshIntersector(proxy), np.asarray(proxy.face_normals), pose, 512)
        shade = np.nan_to_num((n + 1) * 127, nan=255).astype(np.uint8)
        a = crop[..., 3:] / 255
        photo = crop[..., :3] * a + 255 * (1 - a)
        side = np.hstack([photo, shade, photo * 0.5 + shade * 0.5])
        Image.fromarray(side.astype(np.uint8)).save(args.folder / path.name.replace("cut_", "match_").replace("png", "jpg"))
        if iou >= args.min_match or not photos and path.name == "cut_0.png":
            photos.append((img, pose))
        else:
            print(f"{path.name}: skipped, it does not fit the shape well enough")

    # Unwrap, then find the 3D point behind every texel by tracing rays at the flat UV map.
    import xatlas

    chart, pack = xatlas.ChartOptions(), xatlas.PackOptions()
    chart.max_iterations = 1
    pack.resolution, pack.padding, pack.bruteForce = args.size, 6, False
    atlas = xatlas.Atlas()
    atlas.add_mesh(mesh.vertices.astype(np.float32), mesh.faces.astype(np.uint32), mesh.vertex_normals.astype(np.float32))
    atlas.generate(chart, pack)
    source, faces, uv = atlas[0]
    print("unwrapped into", atlas.chart_count, "pieces", flush=True)
    verts, vnormals = np.asarray(mesh.vertices)[source], np.asarray(mesh.vertex_normals)[source]
    flat = RayMeshIntersector(trimesh.Trimesh(np.c_[uv, np.zeros(len(uv))], faces, process=False))
    size = args.size
    g = (np.arange(size) + 0.5) / size
    where, tri = [], []
    for rows in np.array_split(np.arange(size), 16):
        gx, gy = np.meshgrid(g, g[rows])
        o = np.stack([gx.ravel(), gy.ravel(), np.ones(gx.size)], -1)
        t = flat.intersects_first(o, np.broadcast_to([0.0, 0, -1], o.shape))
        ok = np.where(t >= 0)[0]
        where.append(ok + rows[0] * size)
        tri.append(t[ok])
    where, tri = np.concatenate(where), np.concatenate(tri)
    p2 = np.stack([(where % size + 0.5) / size, (where // size + 0.5) / size], -1)
    a, b, c = (uv[faces[tri, k]].astype(np.float64) for k in range(3))
    cross = lambda u, v: u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]  # noqa: E731
    area = cross(b - a, c - a)
    w1, w2 = cross(p2 - a, c - a) / area, cross(b - a, p2 - a) / area
    w = np.stack([1 - w1 - w2, w1, w2], -1)
    points = np.einsum("ij,ijk->ik", w, verts[faces[tri]])
    normals = np.einsum("ij,ijk->ik", w, vnormals[faces[tri]])
    normals /= np.linalg.norm(normals, axis=1, keepdims=True) + 1e-9

    rays = RayMeshIntersector(mesh)
    colour, weight = np.zeros((len(where), 3)), np.zeros(len(where))
    for img, pose in photos:
        full = np.asarray(img).astype(np.float32) / 255
        _, (x0, y0, side) = framed(img, 64)
        xy, _z = project(points, pose)
        px = xy * side + [x0, y0]
        eye = camera(pose)[0]
        to = eye - points
        to /= np.linalg.norm(to, axis=1, keepdims=True)
        facing = (normals * to).sum(1)
        use = facing > 0.15
        use[use] = ~rays.intersects_any(points[use] + normals[use] * 3e-3, to[use])
        inside = distance_transform_edt(full[..., 3] > 0.9) / side
        look = lambda im: cv2.remap(  # noqa: E731
            im.astype(np.float32), px[:, 0].astype(np.float32).reshape(-1, 1), px[:, 1].astype(np.float32).reshape(-1, 1), cv2.INTER_LINEAR
        ).reshape(len(px), -1)
        rgb = np.clip(look(full[..., :3]), 0, 1) ** 2.2
        edge = np.clip(look(inside)[:, 0] / 0.012, 0, 1)
        amount = np.where(use, facing**3 * edge, 0)
        good = amount > 0.05
        # The photo's light as a smooth function of direction. Divide most of it out.
        lum = rgb.mean(1)
        pick = np.random.default_rng(0).choice(np.where(good)[0], min(60000, good.sum()), replace=False)
        fit = np.linalg.lstsq(harmonics(normals[pick]), lum[pick], rcond=None)[0]
        level = np.median(lum[pick])
        shade = np.clip(harmonics(normals) @ fit / level, 0.35, 2.5) ** args.delight
        rgb = np.clip(rgb / shade[:, None], 0, 1)
        if weight.any():
            both = (weight > 0.1) & good
            if both.sum() > 500:  # match exposure and white balance to the earlier photos
                gain = np.median(colour[both] / weight[both, None], 0) / np.median(rgb[both], 0)
                rgb = np.clip(rgb * np.clip(gain, 0.5, 2), 0, 1)
        amount = amount**1.5
        colour += rgb * amount[:, None]
        weight += amount

    # Fill what no photo shows from the nearest painted surface that faces a similar way,
    # trying the mirror side first because elephants are roughly symmetrical.
    seen = weight > 0.02
    colour[seen] /= weight[seen, None]
    print(f"photos cover {seen.mean():.0%} of the surface", flush=True)
    rng = np.random.default_rng(1)
    sample = rng.choice(np.where(seen)[0], min(150000, seen.sum()), replace=False)
    key = lambda p, n: np.c_[p, n * 0.35]  # noqa: E731
    tree = cKDTree(key(points[sample], normals[sample]))
    need = np.where(weight < 0.12)[0]
    axis = np.argmin(np.abs(np.cov(normals.T).diagonal() - np.cov(normals.T).diagonal().max()))
    flip = np.ones(3)
    flip[axis] = -1
    centre = mesh.bounds.mean(0)
    mirrored = (points[need] - centre) * flip + centre
    d0, i0 = tree.query(key(points[need], normals[need]), k=12, workers=-1)
    d1, i1 = tree.query(key(mirrored, normals[need] * flip), k=12, workers=-1)
    d, i = np.concatenate([d0, d1 + 0.02], 1), np.concatenate([i0, i1], 1)
    near = 1 / (d + 0.01) ** 3
    guess = (colour[sample][i] * near[..., None]).sum(1) / near.sum(1, keepdims=True)
    # Averaging removes the grain, so borrow it back from one real neighbour.
    grain = colour[sample][i[np.arange(len(need)), d.argmin(1)]]
    guess = guess * 0.7 + grain * 0.3
    blend = np.clip((weight[need] - 0.02) / 0.1, 0, 1)[:, None]
    colour[need] = colour[need] * blend + guess * (1 - blend)

    image = np.zeros((size * size, 3), np.float32)
    image[where] = np.clip(colour, 0, 1) ** (1 / 2.2)
    image = image.reshape(size, size, 3)
    known = np.zeros(size * size, bool)
    known[where] = True
    idx = distance_transform_edt(~known.reshape(size, size), return_distances=False, return_indices=True)
    image = image[idx[0], idx[1]]
    texture = Image.fromarray((image * 255).astype(np.uint8)).transpose(Image.FLIP_TOP_BOTTOM)
    material = trimesh.visual.material.PBRMaterial(baseColorTexture=texture, metallicFactor=0.0, roughnessFactor=0.6)
    out = trimesh.Trimesh(verts, faces, vertex_normals=vnormals, process=False)
    out.visual = trimesh.visual.TextureVisuals(uv=uv, material=material)
    out.export(args.folder / "model.glb", include_normals=True)
    print("done:", args.folder / "model.glb")


if __name__ == "__main__":
    main()
