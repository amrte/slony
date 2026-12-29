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

from mirror import partners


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
    below = max(0.0, -0.06 - pose[1])  # figures are photographed from level or above, never from under the table
    return iou + 0.5 * max(r2, 0) - 2 * below


def find_pose(mesh, img, log, up=None):
    """Where the camera stood. `up` is the height the other photos were taken from, if that is known."""
    far = lambda p: 0 if up is None else 2 * max(0.0, abs(p[1] - up) - 0.2)  # noqa: E731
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

    trial = [fitted(a, e) for a in np.arange(0, 2 * np.pi, np.pi / 16) for e in ((-0.1, 0.15, 0.4, 0.8) if up is None else (up - 0.12, up + 0.12))]
    ranked = sorted(trial, key=lambda p: -score(rays, normals, p, mask, gray, size))[:6]
    step = np.array([0.1, 0.1, 0.05, 1.0, 0.02, 0.02, 0.03])
    best, value = None, -1
    for start in ranked:
        simplex = np.vstack([start, start + np.diag(step)])
        r = minimize(
            lambda p: far(p) - score(rays, normals, p, mask, gray, size),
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
        lambda p: far(p) - score(rays, normals, p, mask, gray, size),
        best,
        method="Nelder-Mead",
        options={"initial_simplex": np.vstack([best, best + np.diag(step / 5)]), "maxfev": 250},
    )
    n = view(rays, normals, r.x, size)
    hit = ~np.isnan(n[..., 0])
    iou = (hit & mask).sum() / (hit | mask).sum()
    log(f"camera at {np.degrees(r.x[0]) % 360:.0f} deg around, {np.degrees(r.x[1]):.0f} up; outline match {iou:.0%}")
    return r.x, iou


STRENGTH = 1.0  # --grain changes this


class Print:
    """One photo, ready to be asked for the colour of any spot on the elephant."""

    def __init__(self, img, pose, iou, delight, points, normals, rays, earlier):
        self.image = np.asarray(img).astype(np.float32) / 255
        self.pose, self.iou, self.delight, self.gain = pose, iou, delight, np.ones(3, np.float32)
        _, (self.x0, self.y0, self.side) = framed(img, 64)
        self.inside = distance_transform_edt(self.image[..., 3] > 0.9).astype(np.float32) / self.side
        some = np.random.default_rng(0).choice(len(points), min(400000, len(points)), replace=False)
        self.fit = None
        rgb, amount = self.ask(points[some], normals[some], rays)
        good = amount > 0.05
        # The photo's light as a smooth function of direction. ask() divides most of it out.
        lum = rgb.mean(1)
        self.fit = np.linalg.lstsq(harmonics(normals[some][good]), lum[good], rcond=None)[0] / np.median(lum[good])
        if earlier:  # match exposure and white balance to the earlier photos
            before, sure = blend(earlier, points[some], normals[some], rays)
            both = (sure > 0.1) & good
            if both.sum() > 500:
                now, _ = self.ask(points[some][both], normals[some][both], rays)
                self.gain = np.clip(np.median(before[both], 0) / np.median(now, 0), 0.5, 2).astype(np.float32)

    def pixels(self, points):
        return (project(points, self.pose)[0] * self.side + [self.x0, self.y0]).astype(np.float32)

    def look(self, picture, px):
        # OpenCV wants an image-shaped map, so fold the list of points into rows.
        fold = np.pad(px, ((0, -len(px) % 4096), (0, 0))).reshape(-1, 4096, 2)
        out = cv2.remap(picture, fold[..., 0], fold[..., 1], cv2.INTER_LINEAR)
        return out.reshape(fold.shape[0] * 4096, -1)[: len(px)]

    def ask(self, points, normals, rays):
        """Linear colour without the photo's own light, and how well the photo sees each point (0..1)."""
        px = self.pixels(points)
        to = camera(self.pose)[0].astype(np.float32) - points
        to /= np.linalg.norm(to, axis=1, keepdims=True)
        facing = (normals * to).sum(1)
        use = facing > 0.12
        use[use] = ~rays.intersects_any(points[use] + normals[use] * 3e-3, to[use])
        rgb = np.clip(self.look(self.image[..., :3], px), 0, 1) ** 2.2
        edge = np.clip(self.look(self.inside, px)[:, 0] / 0.009, 0, 1)
        amount = np.where(use, facing**2 * edge, 0).astype(np.float32)
        if self.fit is not None:
            light = (harmonics(normals) @ self.fit).astype(np.float32)
            # Trust the shadow side less: it is dark and its colour is unreliable.
            amount *= np.clip((light - 0.35) / 0.5, 0.04, 1)
            rgb = np.clip(rgb / np.clip(light, 0.35, 2.5)[:, None] ** self.delight * self.gain, 0, 1)
        return rgb.astype(np.float32), amount


def blend(prints, points, normals, rays):
    """Where photos overlap, the one that sees the spot best wins. Averaging would smear small
    features such as eyes, because no two photos line up perfectly."""
    colour, share = np.zeros((len(points), 3), np.float32), np.full(len(points), 1e-12, np.float32)
    weight = np.zeros(len(points), np.float32)
    for p in prints:
        rgb, amount = p.ask(points, normals, rays)
        vote = (amount * (p.iou / 0.9) ** 2) ** 5 + 1e-9 * (amount > 0)
        colour += rgb * vote[:, None]
        share += vote
        weight = np.maximum(weight, amount**1.5)
    return colour / share[:, None], weight


def grain(photo, points, normals, colour):
    """Fine material pattern (speckles, wood grain, wear) taken from a calm part of the photo and
    laid over the surface from three directions. Returns a factor around 1 for each point."""
    img = photo.image
    lum = np.clip(img[..., :3], 0.02, 1) ** 2.2
    mask = photo.inside
    scale = photo.side / 1.15 / np.ptp(points, 0).max()  # photo pixels per unit
    span = int(photo.side * 0.16)
    if span < 24:
        return np.ones_like(colour)
    soft = cv2.GaussianBlur(lum, (0, 0), span / 9)
    fine = lum / np.maximum(soft, 0.01)
    # Rate every possible sample by how much drawing (lines, seams, ornament) it contains.
    tone = np.log(soft.mean(-1) + 0.02)
    lines = cv2.GaussianBlur(np.abs(tone - cv2.GaussianBlur(tone, (0, 0), span / 3)), (0, 0), span / 3)
    half = span // 2
    fits = mask > 0.62 * span / photo.side
    fits[:half], fits[-half:], fits[:, :half], fits[:, -half:] = False, False, False, False
    if fits.sum() < 50:
        return np.ones_like(colour)
    # How lively is the surface as a whole? Plain figures get plain filling, ornamented ones rich.
    detail = np.log(np.clip(fine.mean(-1), 0.4, 2.2)).astype(np.float32)
    wide = (0, 0), span / 3
    lively = np.sqrt(np.maximum(cv2.GaussianBlur(detail**2, *wide) - cv2.GaussianBlur(detail, *wide) ** 2, 0))
    goal = np.percentile(lively[fits], 40)
    # Low values are mostly light and shade on carving, which is not a colour of the surface.
    strength = goal * np.clip((goal - 0.05) / 0.35, 0.3, 1) * STRENGTH
    calm = fits & (lines <= np.percentile(lines[fits], 45))
    y, x = np.argwhere(calm)[np.abs(lively[calm] - goal).argmin()]
    tile = np.clip(fine[y - half : y + half, x - half : x + half], 0.45, 2.0)
    tile = np.log(tile / tile.mean((0, 1))).astype(np.float32)
    # Beyond a tenth, repeated carving lines start to read as camouflage. Rough stone may ask for more.
    most = 0.1 if STRENGTH <= 0.5 else 0.3
    tile *= min(1.0, min(most, 0.9 * strength) / (tile.std() + 1e-6))
    print(f"material grain {tile.std():.3f}", flush=True)
    weights = np.abs(normals) ** 6
    weights /= weights.sum(1, keepdims=True)
    out = np.zeros_like(colour)
    for k, (u, v) in enumerate(((2, 1), (0, 2), (0, 1))):
        px = points[:, [u, v]] * scale * np.array([1, -1], np.float32) + 9000
        out += scatter(tile, px.astype(np.float32), k) * weights[:, k : k + 1]
    return np.exp(out)


def scatter(tile, px, seed):
    """Cover a plane with randomly shifted and flipped pieces of the tile. Three overlapping layers
    hide the joints, and nothing repeats."""
    cell = tile.shape[0] * 0.6
    total, power = np.zeros((len(px), 3), np.float32), np.full(len(px), 1e-9, np.float32)
    for layer in range(3):
        at = px / cell + layer / 3
        home = np.floor(at)
        inner = at - home
        code = (home[:, 0] * 7919 + home[:, 1] * 104729 + layer * 31337 + seed * 611953).astype(np.int64)
        dice = [((code * m) % 9973) / 9973 for m in (48271, 69621, 40692, 16807)]
        turned = inner.copy()
        turned[:, 0] = np.where(dice[0] < 0.5, inner[:, 0], 1 - inner[:, 0])
        turned[:, 1] = np.where(dice[1] < 0.5, inner[:, 1], 1 - inner[:, 1])
        spot = (turned * cell + np.stack(dice[2:], 1) * (tile.shape[0] - cell - 1)).astype(np.float32)
        fold = np.pad(spot, ((0, -len(spot) % 4096), (0, 0))).reshape(-1, 4096, 2)
        got = cv2.remap(tile, fold[..., 0], fold[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT).reshape(-1, 3)[: len(px)]
        w = (np.sin(np.pi * inner[:, 0]) * np.sin(np.pi * inner[:, 1])).astype(np.float32) ** 1.5
        total += got * w[:, None]
        power += w * w
    return total / np.sqrt(power)[:, None]  # keeps the contrast of the original


def unshade(colour, weight, points, normals, mesh, w, corner):
    lum = colour.mean(1)
    seen = np.where(weight > 0.02)[0]
    some = np.random.default_rng(2).choice(seen, min(60000, len(seen)), replace=False)
    verts = np.asarray(mesh.vertices)
    size = np.linalg.norm(np.ptp(verts, 0)) / 2
    typical = np.median(lum[some])
    print(f"typical brightness {typical:.3f}, dark parts {np.percentile(lum[some], 10) / typical:.2f}", flush=True)
    # How bright is the neighbourhood (6% of the size) of each vertex, at its best?
    tree = cKDTree(points[some])
    d, i = tree.query(verts, k=60, distance_upper_bound=0.07 * size, workers=-1)
    ok = np.isfinite(d)
    values = np.where(ok, lum[some][np.minimum(i, len(some) - 1)], np.nan)
    with np.errstate(all="ignore"):
        import warnings

        warnings.simplefilter("ignore")
        bright = np.nanpercentile(values, 80, axis=1)
    spread = np.percentile(lum[some], 10) / typical
    if spread < 0.3 or typical < 0.05:  # really dark parts, or shiny black: leave it as photographed
        return
    dark = np.nan_to_num((bright < 0.5 * typical).astype(np.float32))
    amount = np.einsum("ij,ij->i", w, dark[corner])
    weight *= 1 - np.clip(amount * 1.5, 0, 1)


def fill(colour, weight, points, normals, mesh, w, corner, photo):
    """What neither photo nor mirror shows (belly, rump, inner legs): the overall colour of nearby
    painted surface that faces a similar way, with the material's own grain on top."""
    rng = np.random.default_rng(1)
    solid = np.where(weight > np.percentile(weight[weight > 0.02], 40))[0]
    sample = rng.choice(solid, min(15000, len(solid)), replace=False)
    # A small painted accent (a red collar, an eye) must not spread over the blank area next to it.
    tint = colour[sample] / (colour[sample].sum(1, keepdims=True) + 1e-3)
    off = np.linalg.norm(tint - np.median(tint, 0), axis=1)
    accent = off > max(0.06, 4 * np.median(off))
    if 0 < accent.mean() < 0.12:
        sample = sample[~accent]
    # The inside of a cup says nothing about its outside, even right behind the wall. Tell them apart by
    # how much of the surroundings each spot can see.
    rays = RayMeshIntersector(mesh)
    around = rng.normal(size=(32, 3))
    around /= np.linalg.norm(around, axis=1, keepdims=True)

    def openness(p, n):
        out = np.zeros(len(p), np.float32)
        for way in around:
            way = np.where((n @ way)[:, None] < 0, -way, way)
            out += ~rays.intersects_any(p + n * 4e-3, way)
        return out / len(around)

    key = lambda p, n: np.c_[p, n * 0.35, openness(p, n) * 4]  # noqa: E731
    d, i = cKDTree(key(points[sample], normals[sample])).query(
        key(np.asarray(mesh.vertices), np.asarray(mesh.vertex_normals)), k=160, eps=0.3, workers=-1
    )
    # The most typical colour, not the average: blue glaze with tan patches would average to grey.
    near = colour[sample][i]
    heavy = 1 / (d + 0.08) ** 2 * weight[sample][i] ** 2
    middle = np.median(near, axis=1, keepdims=True)
    apart = np.linalg.norm(near / (near.sum(2, keepdims=True) + 1e-2) - middle / (middle.sum(2, keepdims=True) + 1e-2), axis=2)
    lively = near.max(2) - near.min(2)
    heavy *= np.exp(-((apart / 0.08) ** 2)) * (lively + 0.1)
    smooth = (near * heavy[..., None]).sum(1) / np.maximum(heavy.sum(1, keepdims=True), 1e-9)
    del near, heavy, apart, lively
    # Taking the nearest spots leaves borders where the nearest changes: let the colours run together.
    from scipy.sparse import coo_matrix, diags

    pair, n = mesh.edges_unique, len(smooth)
    link = coo_matrix((np.ones(len(pair)), pair.T), (n, n))
    link = (link + link.T).tocsr()
    link = diags(1 / np.maximum(np.asarray(link.sum(1)).ravel(), 1)) @ link
    smooth = np.log(np.maximum(smooth, 1e-3))
    for _ in range(400):
        smooth = 0.3 * smooth + 0.7 * (link @ smooth)
    smooth = np.exp(smooth)
    # The rim of a photo is often greyer than the figure. If it is all one material, lean towards the
    # colour where the photo sees best; leave figures in several colours alone.
    best = np.argsort(weight[sample])[-len(sample) // 3 :]
    seen = colour[sample][best]
    seen = seen / (seen.sum(1, keepdims=True) + 1e-3)
    typical = np.median(seen, 0)
    plain = float(np.clip((0.12 - np.percentile(np.linalg.norm(seen - typical, axis=1), 80)) / 0.05, 0, 1)) * 0.75
    print(f"one material: {plain:.2f}", flush=True)
    light = smooth.sum(1, keepdims=True)
    away = np.linalg.norm(smooth / (light + 1e-3) - typical, axis=1, keepdims=True)
    plain = plain * np.clip((0.22 - away) / 0.1, 0, 1)  # a golden trunk stays golden
    smooth = smooth * (1 - plain) + light * typical * plain
    need = np.where(weight < 0.12)[0]
    guess = np.einsum("ij,ijk->ik", w[need], smooth[corner[need]])
    guess *= grain(photo, points[need], normals[need], guess)
    keep = np.clip((weight[need] - 0.02) / 0.1, 0, 1)[:, None]
    colour[need] = colour[need] * keep + guess * (1 - keep)


def unwrap(mesh, size):
    """Cut the surface into pieces that face one of six directions, flatten each, and pack them."""
    import xatlas
    from scipy.sparse import coo_matrix, diags
    from scipy.sparse.csgraph import connected_components

    n = len(mesh.faces)
    pair = mesh.face_adjacency
    link = coo_matrix((np.ones(len(pair)), pair.T), (n, n))
    link = (link + link.T).tocsr()
    facing = np.asarray(mesh.face_normals).copy()
    average = diags(1 / np.maximum(np.asarray(link.sum(1)).ravel() + 1, 1)) @ (link + diags(np.ones(n)))
    for _ in range(12):  # ignore wrinkles when choosing a direction
        facing = average @ facing
    label = np.abs(facing).argmax(1)
    label = label * 2 + (facing[np.arange(n), label] < 0)
    # Never let a piece contain a triangle that faces away from its direction.
    axis, sign = label // 2, 1 - 2 * (label % 2)
    exact = np.asarray(mesh.face_normals)
    wrong = exact[np.arange(n), axis] * sign < 0.08
    own = np.abs(exact).argmax(1)
    label[wrong] = (own * 2 + (exact[np.arange(n), own] < 0))[wrong]
    same = pair[label[pair[:, 0]] == label[pair[:, 1]]]
    charts, piece = connected_components(coo_matrix((np.ones(len(same)), same.T), (n, n)), directed=False)

    corner = np.asarray(mesh.faces).ravel()
    key, faces = np.unique(corner.astype(np.int64) * charts + np.repeat(piece, 3), return_inverse=True)
    source, vertex_piece = key // charts, key % charts
    _, first = np.unique(piece, return_index=True)
    direction = label[first][vertex_piece]
    points = np.asarray(mesh.vertices)[source]
    u, v = np.array([1, 2, 0]), np.array([2, 0, 1])
    rows = np.arange(len(points))
    flat = np.stack([points[rows, u[direction // 2]], points[rows, v[direction // 2]]], -1)
    flat[direction % 2 == 1, 0] *= -1
    # xatlas skips triangles smaller than 1e-7 and leaves their corners behind, which drew thin
    # scratches across the whole texture. In larger units no triangle is that small.
    flat = (flat - flat.min(0)) * (1000 / np.ptp(flat, axis=0).max())

    atlas, pack = xatlas.Atlas(), xatlas.PackOptions()
    pack.resolution, pack.padding, pack.bruteForce = size, 4, False
    faces = faces.reshape(-1, 3)
    atlas.add_uv_mesh(flat.astype(np.float32), faces.astype(np.uint32), piece.astype(np.uint32).reshape(-1, 1))
    atlas.generate(pack_options=pack)
    back, faces, uv = atlas[0]
    if atlas.atlas_count > 1:
        print("warning: the texture spilled onto a second sheet; use a larger --size")
    stretch = np.linalg.norm(uv[faces] - np.roll(uv[faces], 1, 1), axis=2).max(1)
    space = np.asarray(mesh.vertices)[source[back]][faces]
    stretch /= np.linalg.norm(space - np.roll(space, 1, 1), axis=2).max(1) + 1e-6
    torn = int((stretch > 6 * np.median(stretch)).sum())
    if torn:
        print(f"WARNING {torn} triangles are torn across the texture")
    return source[back], faces, uv, charts


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("folder", type=Path)
    ap.add_argument("--faces", type=int, default=250000)
    ap.add_argument("--size", type=int, default=4096, help="texture size in pixels")
    ap.add_argument("--min-match", type=float, default=0.8, help="ignore photos whose outline fits worse than this")
    ap.add_argument("--delight", type=float, default=0.8, help="how much of the photo's own light to remove, 0 to 1")
    ap.add_argument("--no-mirror", dest="mirror", action="store_false", help="for figures that are not alike left and right")
    ap.add_argument("--mirror-below", type=float, default=2, help="mirror only below this height, 0 to 1")
    ap.add_argument("--grain", type=float, default=0.5, help="how strong the material pattern is where nothing was photographed")
    args = ap.parse_args()
    global STRENGTH
    STRENGTH = args.grain

    dense = trimesh.load(args.folder / "shape.ply", process=False)
    mesh = simplify(dense, args.faces) if len(dense.faces) > args.faces else dense
    mesh.fix_normals()
    print(f"{len(dense.faces):,} -> {len(mesh.faces):,} triangles")
    proxy = simplify(mesh, 30000)

    photos, cuts = [], sorted(args.folder.glob("cut_*.png"))
    pose_of = lambda path: path.with_name(path.name.replace("cut_", "pose_").replace("png", "npy"))  # noqa: E731
    fresh = lambda f: f.exists() and f.stat().st_mtime > (args.folder / "shape.ply").stat().st_mtime  # noqa: E731
    for path in cuts:
        if not fresh(pose_of(path)):
            pose, iou = find_pose(proxy, Image.open(path), lambda t: print(f"{path.name}: {t}", flush=True))
            np.save(pose_of(path), [*pose, iou])
    # The photos of one figure are taken from about the same height. One that landed far from the
    # others was matched from a wrong side: look again near their height.
    if len(cuts) > 2:
        ups = {path: np.load(pose_of(path))[1] for path in cuts}
        for path in cuts:
            up = float(np.median([v for q, v in ups.items() if q != path]))
            if abs(ups[path] - up) > 0.4:
                pose, iou = find_pose(proxy, Image.open(path), lambda t: print(f"{path.name} again: {t}", flush=True), up)
                if iou > np.load(pose_of(path))[-1] - 0.1:
                    np.save(pose_of(path), [*pose, iou])
    for path in cuts:
        img = Image.open(path)
        *pose, iou = np.load(pose_of(path))
        crop, _ = framed(img, 512)
        n = view(RayMeshIntersector(proxy), np.asarray(proxy.face_normals), pose, 512)
        shade = np.nan_to_num((n + 1) * 127, nan=255).astype(np.uint8)
        a = crop[..., 3:] / 255
        photo = crop[..., :3] * a + 255 * (1 - a)
        side = np.hstack([photo, shade, photo * 0.5 + shade * 0.5])
        Image.fromarray(side.astype(np.uint8)).save(args.folder / path.name.replace("cut_", "match_").replace("png", "jpg"))
        if iou >= args.min_match or not photos and path.name == "cut_0.png":
            photos.append((img, pose, iou))
        else:
            print(f"{path.name}: skipped, it does not fit the shape well enough")

    # Unwrap, then find the 3D point behind every texel by tracing rays at the flat UV map.
    source, faces, uv, charts = unwrap(mesh, args.size)
    print("unwrapped into", charts, "pieces", flush=True)
    verts = np.asarray(mesh.vertices, np.float32)[source]
    vnormals = np.asarray(mesh.vertex_normals, np.float32)[source]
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
    w = np.stack([1 - w1 - w2, w1, w2], -1).astype(np.float32)
    del p2, a, b, c, area, w1, w2
    points = np.einsum("ij,ijk->ik", w, verts[faces[tri]])
    normals = np.einsum("ij,ijk->ik", w, vnormals[faces[tri]])
    normals /= np.linalg.norm(normals, axis=1, keepdims=True) + 1e-9

    rays = RayMeshIntersector(mesh)
    prints = []
    for img, pose, iou in photos:
        prints.append(Print(img, pose, iou, args.delight, points, normals, rays, prints))
    colour, weight = blend(prints, points, normals, rays)
    print(f"photos cover {(weight > 0.02).mean():.0%} of the surface", flush=True)

    # The hidden side: take each spot from its partner on the photographed side.
    pairs = partners(mesh, simplify(mesh, 24000)) if args.mirror else None
    if pairs:
        need = np.where(weight < 0.35)[0]
        corner = source[faces[tri[need]]]
        lerp = lambda values: np.einsum("ij,ij...->i...", w[need], values[corner])  # noqa: E731
        there, facing, trust = lerp(pairs[0]), lerp(pairs[1]), lerp(pairs[2])
        facing /= np.linalg.norm(facing, axis=1, keepdims=True) + 1e-9
        other, other_weight = blend(prints, there, facing, rays)
        other_weight *= np.clip((trust - 0.25) / 0.4, 0, 1)
        low, high = verts[:, 1].min(), verts[:, 1].max()
        other_weight *= np.clip((args.mirror_below - (points[need][:, 1] - low) / (high - low)) / 0.05, 0, 1)
        own = weight[need]
        # Keep the real photo wherever it sees well; change over quickly so that nothing is doubled.
        keep = np.clip((own - 0.06) / 0.12, 0, 1)
        # Much darker than its partner means a shadow in the photo, not a dark elephant.
        shadow = (colour[need].mean(1) < 0.5 * other.mean(1)) & (other_weight > 0.03)
        keep[shadow], own = 0, np.where(shadow, 0, own)
        keep = np.where(other_weight > 0.04, np.maximum(keep, own > 1.5 * other_weight), 1.0)[:, None].astype(np.float32)
        colour[need] = colour[need] * keep + other * (1 - keep)
        weight[need] = np.maximum(own, np.where(keep[:, 0] < 0.5, other_weight, 0))
        print(f"with the mirrored side {(weight > 0.02).mean():.0%}", flush=True)

    # Shadows that the mirror cannot settle: far darker than nearly everything around that faces the
    # same way, over a large area. Small dark things such as eyes and painted lines stay.
    unshade(colour, weight, points, normals, mesh, w, source[faces[tri]])
    fill(colour, weight, points, normals, mesh, w, source[faces[tri]], prints[0])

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
