"""Finds which spot on the hidden side of an elephant belongs to which spot on the side in the photo.

A plain mirror image fails on real figures: heads turn and legs are in mid-step. So the mirrored
shape is bent, smoothly and step by step, until it lies on the real one.
"""
import numpy as np
from scipy.optimize import minimize
from scipy.sparse import coo_matrix, diags
from scipy.spatial import cKDTree


def reflect(points, plane, vectors=False):
    n = np.array([np.cos(plane[0]) * np.cos(plane[1]), np.sin(plane[1]), np.sin(plane[0]) * np.cos(plane[1])])
    away = points @ n - (0 if vectors else plane[2])
    return points - 2 * away[:, None] * n


def find_plane(verts, normals, size):
    """The best left-right symmetry plane as (turn, tilt, offset), and how symmetrical the figure is (0..1)."""
    rng = np.random.default_rng(0)
    few = rng.choice(len(verts), min(2500, len(verts)), replace=False)
    tree = cKDTree(verts)

    def score(plane, sigma):
        d, i = tree.query(reflect(verts[few], plane), workers=-1)
        same = (reflect(normals[few], plane, True) * normals[i]).sum(1)
        return (np.exp(-((d / (sigma * size)) ** 2)) * np.clip(same, 0, 1)).mean()

    best = (-1, None)
    middle = (verts.max(0) + verts.min(0)) / 2
    for turn in np.arange(0, np.pi, np.pi / 36):
        n = np.array([np.cos(turn), 0, np.sin(turn)])
        for offset in (middle @ n, np.median(verts @ n), verts.mean(0) @ n):
            value = score((turn, 0, offset), 0.05)
            if value > best[0]:
                best = (value, np.array([turn, 0, offset]))
    plane = best[1]
    for sigma in (0.05, 0.03):
        simplex = np.vstack([plane, plane + np.diag([0.12, 0.08, 0.03 * size])])
        plane = minimize(lambda p: -score(p, sigma), plane, method="Nelder-Mead", options={"initial_simplex": simplex, "maxfev": 160}).x
    return plane, score(plane, 0.03)


def bend_onto(verts, faces, normals, plane, size):
    """For every vertex: its partner position on the other side, and how much to trust it (0..1)."""
    n = len(verts)
    edges = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
    link = coo_matrix((np.ones(len(edges) * 2), np.concatenate([edges, edges[:, ::-1]]).T), (n, n)).tocsr()
    link.data[:] = 1
    link = link + diags(np.ones(n))
    average = diags(1 / np.asarray(link.sum(1)).ravel()) @ link

    start, facing = reflect(verts, plane), reflect(normals, plane, True)
    pull = 0.12 * size  # directions matter about as much as this distance
    tree = cKDTree(np.c_[verts, normals * pull])
    shift = np.zeros_like(verts)
    for passes, reach in ((80, 0.20), (80, 0.16), (50, 0.14), (50, 0.12), (30, 0.10), (30, 0.08), (16, 0.07), (16, 0.06), (8, 0.05), (8, 0.05), (4, 0.04), (4, 0.04)):
        for _ in range(3):
            at = start + shift
            _, i = tree.query(np.c_[at, facing * pull], workers=-1)
            gap = verts[i] - at
            trust = np.clip((facing * normals[i]).sum(1) - 0.3, 0, 1) * (np.linalg.norm(gap, axis=1) < reach * size)
            move = np.c_[gap * trust[:, None], trust + 1e-4]
            for _ in range(passes):
                move = average @ move
            shift += move[:, :3] / move[:, 3:]
    at = start + shift
    d, i = cKDTree(verts).query(at, workers=-1)
    same = (facing * normals[i]).sum(1)
    trust = np.clip(1.6 - d / (0.02 * size), 0, 1) * np.clip((same - 0.35) / 0.35, 0, 1)
    for _ in range(4):
        trust = average @ trust
    return at, trust


def partners(mesh, proxy):
    """Partner point, partner direction and trust for every vertex of mesh; None if it is not symmetrical."""
    import igl

    size = float(np.linalg.norm(proxy.extents)) / 2
    verts, normals = np.asarray(proxy.vertices), np.asarray(proxy.vertex_normals)
    plane, symmetry = find_plane(verts, normals, size)
    at, trust = bend_onto(verts, np.asarray(proxy.faces), normals, plane, size)
    print(f"symmetry {symmetry:.0%}, partners found for {(trust > 0.5).mean():.0%} of the surface", flush=True)
    if symmetry < 0.25:
        return None
    # From the light helper mesh to the detailed one.
    fine = np.asarray(mesh.vertices)
    d, i = cKDTree(verts).query(fine, k=6, workers=-1)
    w = 1 / (d + 1e-4 * size) ** 2
    w /= w.sum(1, keepdims=True)
    shift = ((at - reflect(verts, plane))[i] * w[..., None]).sum(1)
    trust = (trust[i] * w).sum(1)
    target = reflect(fine, plane) + shift
    _, face, spot = igl.point_mesh_squared_distance(target, fine.astype(np.float64), np.asarray(mesh.faces, np.int64))
    corner = np.asarray(mesh.faces)[face]
    a, b, c = (fine[corner[:, k]] for k in range(3))
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1) + 1e-15
    w1 = np.linalg.norm(np.cross(spot - a, c - a), axis=1) / area
    w2 = np.linalg.norm(np.cross(b - a, spot - a), axis=1) / area
    vn = np.asarray(mesh.vertex_normals)
    direction = vn[corner[:, 0]] * (1 - w1 - w2)[:, None] + vn[corner[:, 1]] * w1[:, None] + vn[corner[:, 2]] * w2[:, None]
    direction /= np.linalg.norm(direction, axis=1, keepdims=True) + 1e-12
    return spot.astype(np.float32), direction.astype(np.float32), trust.astype(np.float32)
