#!/usr/bin/env python3
"""Prepare a textured model for the gallery.

  python pipeline/publish.py work/my-elephant/model.glb my-elephant --turn 90 --cut 0.02

Writes work/publish/<id>/{view.glb,print.glb,floor.png,info.json}. `npm run pack` then
compresses them into public/models/<id>/.

view.glb   textured model, 1 unit tall, standing on y=0, with baked ambient occlusion
print.glb  watertight, flat-footed solid for 3D printing (z up, 1 unit tall)
floor.png  soft contact shadow under the elephant
"""
import argparse
import json
import time
from pathlib import Path

import numpy as np
import trimesh
from PIL import Image, ImageFilter
from trimesh.ray.ray_pyembree import RayMeshIntersector

ROOT = Path(__file__).resolve().parent.parent


def hemisphere(n, seed=0):
    """Cosine-weighted directions around +z, evenly spread."""
    i = np.arange(n) + 0.5
    r, phi = np.sqrt(i / n), i * np.pi * (3 - np.sqrt(5)) + seed
    return np.stack([r * np.cos(phi), r * np.sin(phi), np.sqrt(1 - i / n)], -1)


def occlusion(rays, points, normals, reach, samples=64, floor=None):
    """Share of the sky each point sees (0..1)."""
    dirs = hemisphere(samples)
    up = np.where(np.abs(normals[:, 2:]) < 0.9, [[0.0, 0, 1]], [[1.0, 0, 0]])
    t = np.cross(up, normals)
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12
    b = np.cross(normals, t)
    total = np.zeros(len(points))
    origin = points + normals * 2e-3
    for d in dirs:
        w = t * d[0] + b * d[1] + normals * d[2]
        hit = rays.intersects_any(origin, w)
        if floor is not None:
            # Rays that go down reach the floor, which returns some light.
            total += np.where(hit, 0, np.where(w[:, 1] < 0, 0.45, 1.0))
        else:
            total += ~hit
    return total / samples


def load_parts(path, matrix):
    scene = trimesh.load(path, process=False)
    if isinstance(scene, trimesh.Trimesh):
        scene = trimesh.Scene(scene)
    parts = []
    for node in scene.graph.nodes_geometry:
        transform, name = scene.graph[node]
        part = scene.geometry[name].copy()
        if isinstance(part, trimesh.Trimesh):
            part.apply_transform(matrix @ transform)
            parts.append(part)
    return parts


def filled(verts, faces, thicken=0.0, resolution=420):
    """Solid version of an open scan. Winding numbers tell inside from outside even where the
    surface is missing, so an elephant with no underside is closed and not left as a thin shell."""
    import igl
    from scipy.ndimage import binary_dilation, zoom
    from skimage.measure import marching_cubes

    verts, faces = verts.astype(np.float64), faces.astype(np.int64)
    lo, hi = verts.min(0), verts.max(0)
    h = (hi - lo).max() / resolution
    band = thicken + 2.5 * h
    reach = int(np.ceil(thicken / h))
    lo, hi = lo - reach * h - 4 * h, hi + reach * h
    coarse = 4
    dims = np.ceil((hi + 4 * h - lo) / h / coarse).astype(int)
    grid = lambda d, step: lo + np.stack(np.meshgrid(*map(np.arange, d), indexing="ij"), -1).reshape(-1, 3) * step  # noqa: E731
    wind = igl.fast_winding_number(verts, faces, grid(dims + 1, h * coarse)).reshape(dims + 1)
    fine = dims * coarse + 1
    wind = zoom(wind, fine / np.array(wind.shape), order=1)
    near = np.zeros(fine, bool)
    pts, _ = trimesh.sample.sample_surface(trimesh.Trimesh(verts, faces, process=False), 3000000, seed=0)
    near[tuple(np.round((pts - lo) / h).astype(int).T)] = True
    near = binary_dilation(near, iterations=2 + reach)
    q = lo + np.argwhere(near) * h
    wind[near] = igl.fast_winding_number(verts, faces, q)
    if wind.max() < 0.5 and wind.min() < -0.5:
        raise SystemExit("The scan is inside out: turn its faces round first.")
    field = (np.clip(wind, 0, 1) - 0.5) * 2 * band
    dist = np.sqrt(igl.point_mesh_squared_distance(q, verts, faces)[0])
    field[near] = np.where(wind[near] > 0.5, 1, -1) * np.minimum(dist, band)
    field += thicken
    v, f, _, _ = marching_cubes(np.pad(field, 1, constant_values=-band), 0.0)
    mesh = trimesh.Trimesh((v - 1) * h + lo, f, process=False)
    if mesh.volume < 0:
        mesh.invert()
    return mesh, float((wind > 0.5).sum() * h**3)


def level(parts, limit=18):
    """Rest the figure on its feet: turn the hull face it would stand on to the floor."""
    # Points closer than 1/500 of the figure count as one, or fine scans offer tens of thousands of faces to try.
    points = np.concatenate([p.vertices.view(np.ndarray) for p in parts])
    grain = np.ptp(points, axis=0).max() / 500
    hull = trimesh.Trimesh(np.unique(np.round(points / grain), axis=0) * grain).convex_hull if len(points) > 60000 else trimesh.Trimesh(points).convex_hull
    size = np.ptp(hull.vertices[:, 1])
    from scipy.spatial import ConvexHull

    whole = max(parts, key=lambda p: len(p.faces))
    weight = whole.center_mass if whole.is_watertight else hull.center_mass
    best, tilt = -1, np.eye(4)
    for normal, origin in zip(hull.face_normals, hull.triangles_center):
        if normal[1] > -np.cos(np.radians(limit)):
            continue
        near = hull.vertices[(hull.vertices - origin) @ normal > -0.02 * size]
        spread = np.ptp(near[:, 0]) * np.ptp(near[:, 2])
        turned = trimesh.geometry.align_vectors(normal, [0, -1, 0])[:3, :3]
        flat = (near @ turned.T)[:, [0, 2]]
        try:  # would it tip over? The weight must lie well inside the footprint.
            foot = ConvexHull(flat).equations
            margin = -(foot[:, :2] @ (turned @ weight)[[0, 2]] + foot[:, 2]).max() / size
        except Exception:  # noqa: BLE001  (all points on one line)
            margin = -1
        spread *= np.clip(0.02 + margin / 0.08, 0.02, 1)
        if spread > best:
            best, tilt = spread, trimesh.geometry.align_vectors(normal, [0, -1, 0])
    print(f"levelled by {np.degrees(np.arccos(np.clip(tilt[1, 1], -1, 1))):.1f} degrees")
    # Undo any turn around the vertical axis that aligning added.
    turn = np.arctan2(tilt[0, 2], tilt[2, 2])
    tilt = trimesh.transformations.rotation_matrix(-turn, [0, 1, 0]) @ tilt
    for p in parts:
        p.apply_transform(tilt)


def drop_crumbs(parts):
    """Remove small loose pieces that are left when a scanned table is cut away."""
    whole = trimesh.util.concatenate([trimesh.Trimesh(p.vertices, p.faces, process=False) for p in parts])
    _, same = np.unique(np.round(whole.vertices / whole.scale, 6), axis=0, return_inverse=True)
    faces = same.reshape(-1)[whole.faces]
    links = np.concatenate([faces[:, :2], faces[:, 1:]])
    label = trimesh.graph.connected_component_labels(links, node_count=faces.max() + 1)[faces[:, 0]]
    keep = np.bincount(label)[label] > 0.02 * len(faces)
    start = 0
    for p in parts:
        count = len(p.faces)
        p.update_faces(keep[start : start + count])
        p.remove_unreferenced_vertices()
        start += count
    return [p for p in parts if len(p.faces)]


def join_bones(solid, thick=0.006, least=2e-5):
    """Skeletons are many separate bones. Each one is tied to its nearest neighbour with a short bar,
    until everything is one piece. Crumbs smaller than `least` are left out."""
    import manifold3d as mf
    from scipy.spatial import cKDTree

    bones = [b for b in solid.decompose() if b.volume() > least]
    clouds = []
    for b in bones:
        m = b.to_mesh()
        clouds.append(trimesh.Trimesh(m.vert_properties[:, :3], m.tri_verts, process=False).sample(max(400, int(60000 * b.surface_area() / solid.surface_area()))))
    group, bars = list(range(len(bones))), []
    pairs = []
    trees = [cKDTree(c) for c in clouds]
    for i in range(len(bones)):
        for j in range(i + 1, len(bones)):
            d, k = trees[i].query(clouds[j])
            n = int(d.argmin())
            pairs.append((float(d[n]), i, j, clouds[i][k[n]], clouds[j][n]))
    for d, i, j, a, b in sorted(pairs, key=lambda x: x[0]):
        if group[i] == group[j]:
            continue
        old = group[j]
        group = [group[i] if g == old else g for g in group]
        way = (b - a) / max(d, 1e-9)
        a, b = a - way * 1.6 * thick, b + way * 1.6 * thick
        bar = trimesh.creation.cylinder(radius=thick, segment=[a, b], sections=20)
        bars.append((d, mf.Manifold(mf.Mesh(bar.vertices.astype(np.float32), bar.faces.astype(np.uint32)))))
    print(f"joined {len(bones)} bones, longest gap {max([d for d, _ in bars], default=0):.3f}")
    return mf.Manifold.batch_boolean([*bones, *[b for _, b in bars]], mf.OpType.Add)


def solidify(verts, faces, cut, alpha, base, thicken, join=False):
    """Watertight, flat-bottomed solid. Works on open and self-crossing scans."""
    import manifold3d as mf
    import pymeshlab

    ms = pymeshlab.MeshSet()
    ms.add_mesh(pymeshlab.Mesh(verts, faces))
    ms.meshing_remove_duplicate_vertices()
    try:
        ms.meshing_repair_non_manifold_edges()
        # A scan full of tiny cracks would take hours here; the filled solid closes those just as well.
        cracks = ms.get_topological_measures()["boundary_edges"]
        if cracks > 0.02 * len(faces):
            raise pymeshlab.PyMeshLabException(f"{cracks} open edges")
        ms.meshing_close_holes(maxholesize=4000 if len(faces) < 200000 else 600, selfintersection=False)
    except pymeshlab.PyMeshLabException as err:
        print("hole closing skipped:", err)
    ms.generate_alpha_wrap(alpha=pymeshlab.PercentageValue(alpha), offset=pymeshlab.PercentageValue(alpha / 12))
    m = ms.current_mesh()
    solid = mf.Manifold(mf.Mesh(m.vertex_matrix().astype(np.float32), m.face_matrix().astype(np.uint32)))
    body, volume = filled(verts, faces, thicken)
    if thicken or solid.is_empty() or solid.volume() < 0.93 * volume or solid.surface_area() > 1.12 * body.area:
        # The scan is open or its holes closed badly (sheets between the legs, thin shells).
        print(f"using the filled solid: surface {solid.surface_area():.2f} -> {body.area:.2f}")
        solid = mf.Manifold(mf.Mesh(body.vertices.astype(np.float32), body.faces.astype(np.uint32)))
    if solid.is_empty():
        raise SystemExit("could not make a solid")
    if join:
        solid = join_bones(solid)
    # Slice the feet flat so the print holds on to the bed.
    solid = solid.trim_by_plane((0, 1, 0), cut)
    parts = solid.decompose()
    solid = max(parts, key=lambda s: s.volume())
    if base:
        # A thin plinth that follows the footprint, for elephants on tiny feet.
        lo, hi = np.array(solid.bounding_box()[:3]), np.array(solid.bounding_box()[3:])
        c, s = (lo + hi) / 2, (hi - lo) / 2
        disc = mf.Manifold.cylinder(base + 0.004, 1, 1, 160).scale((s[0] * 1.12, s[2] * 1.12, 1))
        disc = disc.rotate((-90, 0, 0)).translate((c[0], cut - base, c[2]))
        solid = solid + disc
    out = solid.to_mesh()
    return trimesh.Trimesh(out.vert_properties[:, :3], out.tri_verts, process=False)


def on_grid(mesh):
    """Collapse slivers and snap to the 16-bit grid that scripts/pack.mjs stores, without cracks.

    The result is checked after merging equal points, the way a slicer reads an STL."""
    import manifold3d as mf

    mesh = max(mesh.split(only_watertight=False), key=lambda m: m.volume)  # drops sealed bubbles inside
    solid = mf.Manifold(mf.Mesh(mesh.vertices.astype(np.float32), mesh.faces.astype(np.uint32)))
    out = solid.simplify(2e-4).to_mesh()
    # Simplifying can pinch off a speck of dust; keep the elephant.
    whole = max(trimesh.Trimesh(out.vert_properties[:, :3], out.tri_verts, process=False).split(only_watertight=False), key=lambda m: len(m.faces))
    verts, faces = np.asarray(whole.vertices, np.float64), np.asarray(whole.faces)
    lo = verts.min(0)
    step = (verts.max(0) - lo).max() / 65000
    grid, rng = np.round((verts - lo) / step), np.random.default_rng(0)
    for _ in range(60):
        _, same = np.unique(grid, axis=0, return_inverse=True)
        f = same.reshape(-1)[faces]
        edges = np.sort(f[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), axis=1)
        _, back, count = np.unique(edges, axis=0, return_inverse=True, return_counts=True)
        bad = count[back.reshape(-1)] != 2
        if not bad.any():
            return trimesh.Trimesh(grid * step, faces, process=False), step
        # Two edges landed on the same grid points: nudge their ends by a few hundredths of a millimetre.
        ends = np.unique(faces[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)[bad])
        grid[ends] += rng.integers(-3, 4, (len(ends), 3))
        grid = np.maximum(grid, 0)
    raise SystemExit("the print model has cracks; try another --alpha or --thicken")


def thickness(mesh, rays, samples=20000):
    """Local wall thickness, measured by shooting rays inwards."""
    pts, idx = trimesh.sample.sample_surface(mesh, samples, seed=1)
    n = mesh.face_normals[idx]
    loc, ray, _ = rays.intersects_location(pts - n * 1e-4, -n, multiple_hits=False)
    return np.linalg.norm(loc - pts[ray], axis=1)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("model", type=Path)
    ap.add_argument("id")
    ap.add_argument("--up", default="y", choices=["y", "z", "-y", "-z", "x", "-x"], help="which way is up in the file")
    ap.add_argument("--turn", type=float, default=0, help="degrees around the vertical axis so it faces the viewer")
    ap.add_argument("--tilt", type=float, nargs=2, default=(0, 0), help="small corrections around x and z")
    ap.add_argument("--level", action="store_true", help="straighten a figure that leans, so that all feet touch the floor")
    ap.add_argument("--lean", type=float, default=18, help="how many degrees --level may turn it")
    ap.add_argument("--floor", type=float, default=0, help="remove this share of the height (scanned table or ground)")
    ap.add_argument("--cut", type=float, default=0.012, help="share of the height sliced off to flatten the feet")
    ap.add_argument("--alpha", type=float, default=0.35, help="print detail in %% of size; smaller is finer")
    ap.add_argument("--base", type=float, default=0, help="add a printed plinth of this height (share of height)")
    ap.add_argument("--stand", type=float, default=0, help="put it on a dark plate of this height, for fragments that never stood by themselves")
    ap.add_argument("--join", action="store_true", help="tie loose bones together with short bars in the print")
    ap.add_argument("--thicken", type=float, default=0, help="grow the print by this share of the height, for thin ears")
    ap.add_argument("--print-faces", type=int, default=400000)
    args = ap.parse_args()
    out = ROOT / "work" / "publish" / args.id
    out.mkdir(parents=True, exist_ok=True)

    rot = trimesh.transformations.rotation_matrix
    up = {"y": (0, 0), "z": (-90, 0), "-y": (180, 0), "-z": (90, 0), "x": (0, 90), "-x": (0, -90)}[args.up]
    matrix = (
        rot(np.radians(args.turn), [0, 1, 0])
        @ rot(np.radians(args.tilt[0]), [1, 0, 0])
        @ rot(np.radians(args.tilt[1]), [0, 0, 1])
        @ rot(np.radians(up[0]), [1, 0, 0])
        @ rot(np.radians(up[1]), [0, 0, 1])
    )
    parts = load_parts(args.model, matrix)
    if args.floor:
        lo, hi = np.min([p.bounds[0] for p in parts], 0)[1], np.max([p.bounds[1] for p in parts], 0)[1]
        for p in parts:
            keep = (p.vertices[p.faces][:, :, 1] > lo + args.floor * (hi - lo)).any(1)
            p.update_faces(keep)
            p.remove_unreferenced_vertices()
        parts = drop_crumbs([p for p in parts if len(p.faces)])
    if args.level:
        level(parts, args.lean)
    lo = np.min([p.bounds[0] for p in parts], 0)
    hi = np.max([p.bounds[1] for p in parts], 0)
    scale = 1 / (hi[1] - lo[1])
    fit = np.eye(4)
    fit[:3, :3] *= scale
    fit[:3, 3] = -np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * scale
    for p in parts:
        p.apply_transform(fit)

    if args.stand:
        # The figure sinks a little into a plate with a bevelled edge, wide enough for its weight.
        lo, hi = np.min([p.bounds[0] for p in parts], 0), np.max([p.bounds[1] for p in parts], 0)
        h, w, d = args.stand, (hi[0] - lo[0]) / 2 * 1.02, max((hi[2] - lo[2]) / 2 * 1.25, 0.16)
        ring = lambda k, y: np.array([[-w * k, y, -d * k], [w * k, y, -d * k], [w * k, y, d * k], [-w * k, y, d * k]])  # noqa: E731
        v = np.concatenate([ring(1, 0), ring(1, h * 0.72), ring(0.965, h)])
        v[:, 0] += (lo[0] + hi[0]) / 2
        v[:, 2] += (lo[2] + hi[2]) / 2
        f = [[0, 1, 2], [0, 2, 3], [8, 10, 9], [8, 11, 10]]
        for k in (0, 4):
            for i in range(4):
                a, b = k + i, k + (i + 1) % 4
                f += [[a, a + 4, b], [b, a + 4, b + 4]]
        plate = trimesh.Trimesh(v, f, process=False)
        plate.unmerge_vertices()
        if plate.volume < 0:
            plate.invert()
        dark = trimesh.visual.material.PBRMaterial(baseColorFactor=[0.035, 0.033, 0.032, 1.0], metallicFactor=0.0, roughnessFactor=0.55)
        plate.visual = trimesh.visual.TextureVisuals(uv=np.zeros((len(plate.vertices), 2)), material=dark)
        for p in parts:
            p.apply_translation([0, h - 0.014, 0])
        parts.append(plate)
        top = max(p.bounds[1][1] for p in parts)
        for p in parts:
            p.apply_scale(1 / top)
    whole = trimesh.util.concatenate([trimesh.Trimesh(p.vertices, p.faces, process=False) for p in parts])
    rays = RayMeshIntersector(whole)
    scene = trimesh.Scene()
    for i, p in enumerate(parts):
        ao = occlusion(rays, p.vertices.view(np.ndarray), p.vertex_normals.view(np.ndarray), 1.0, floor=0)
        p.vertex_attributes["_ao"] = np.clip(ao, 0, 1).astype(np.float32).reshape(-1, 1)
        p.metadata.clear()
        scene.add_geometry(p, geom_name=f"part{i}")
    scene.export(out / "view.glb", include_normals=True)

    # Soft shadow where the elephant meets the floor.
    size = (whole.bounds[1] - whole.bounds[0])[[0, 2]].max() * 1.35
    res = 160
    g = (np.arange(res) + 0.5) / res * 2 * size - size
    gx, gz = np.meshgrid(g, g)
    pts = np.stack([gx.ravel(), np.full(res * res, 1e-3), gz.ravel()], -1)
    sky = occlusion(rays, pts, np.tile([[0.0, 1, 0]], (len(pts), 1)), 1.0, samples=200)
    Image.fromarray((sky.reshape(res, res) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)).resize(
        (512, 512), Image.BICUBIC
    ).save(out / "floor.png")

    solid = solidify(whole.vertices, whole.faces, args.cut, args.alpha, args.base, args.thicken, args.join)
    # Nothing of the scan may be missing in the print
    from scipy.spatial import cKDTree

    import igl

    seen = trimesh.sample.sample_surface(whole, 40000, seed=0)[0]
    seen = seen[seen[:, 1] > args.cut]
    gone = cKDTree(trimesh.sample.sample_surface(solid, 400000, seed=0)[0]).query(seen)[0] > 0.02
    gone[gone] = igl.fast_winding_number(np.asarray(solid.vertices, np.float64), np.asarray(solid.faces, np.int64), seen[gone]) < 0.5
    print(f"missing in the print: {100 * gone.mean():.1f} %")
    if len(solid.faces) > args.print_faces:
        import pymeshlab

        ms = pymeshlab.MeshSet()
        ms.add_mesh(pymeshlab.Mesh(solid.vertices, solid.faces))
        ms.meshing_decimation_quadric_edge_collapse(targetfacenum=args.print_faces, preservetopology=True, optimalplacement=True)
        lean = trimesh.Trimesh(ms.current_mesh().vertex_matrix(), ms.current_mesh().face_matrix(), process=False)
        if lean.is_watertight:
            solid = lean
    solid.apply_transform(rot(np.pi / 2, [1, 0, 0]))
    solid.apply_translation(-solid.bounds[0])
    solid.apply_scale(1 / solid.extents[2])
    solid, step = on_grid(solid)
    wall = thickness(solid, RayMeshIntersector(solid))
    # Growing the solid guarantees a wall of twice that amount, whatever the rays hit in creases.
    thin = max(float(np.percentile(wall, 1.5)), 2 * args.thicken)
    trimesh.Trimesh(solid.vertices, solid.faces, process=False).export(out / "print.glb", include_normals=False)
    info = {
        "viewTriangles": int(sum(len(p.faces) for p in parts)),
        "printTriangles": int(len(solid.faces)),
        "watertight": True, "gridStep": step,
        "size": [round(float(v), 4) for v in solid.extents],
        "volume": round(float(solid.volume), 5),
        "area": round(float(solid.area), 4),
        # Height in mm at which nearly every wall is at least 1.2 mm thick (three 0.4 mm lines).
        "minHeight": int(np.ceil(1.2 / max(thin, 1e-3) / 5) * 5),
        "floorSize": round(float(size), 4),
        "made": int(time.time()),
    }
    (out / "info.json").write_text(json.dumps(info, indent=2))
    print(args.id, json.dumps(info))


if __name__ == "__main__":
    main()
