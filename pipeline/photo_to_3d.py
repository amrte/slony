#!/usr/bin/env python3
"""Turn one or more photos of an elephant into a detailed 3D shape, on an ordinary CPU.

  python pipeline/photo_to_3d.py photo1.jpg photo2.jpg --out work/my-elephant

The shape is made from the first photo, so put the best three-quarter view first. The model
builds the shape facing the way that photo faces, so other angles cannot be mixed in here;
texture.py uses them to paint the sides. Writes cut-outs (cut_0.png, ...) and shape.ply.
The shape comes from TripoSG (MIT licence); cut-outs from BiRefNet (MIT licence).
"""
import argparse
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

CACHE = Path(__file__).resolve().parent / ".cache"
BOUND = 1.005


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def cut_out(paths, out):
    """Remove the background and save RGBA images."""
    import onnxruntime as ort

    options = ort.SessionOptions()
    options.enable_cpu_mem_arena = options.enable_mem_pattern = False  # keeps memory under 7 GB
    session = ort.InferenceSession(str(CACHE / "birefnet.onnx"), options, providers=["CPUExecutionProvider"])
    images = []
    for i, path in enumerate(paths):
        target = out / f"cut_{i}.png"
        if target.exists() and target.stat().st_mtime > Path(path).stat().st_mtime:
            images.append(Image.open(target))
            continue
        img = ImageOps.exif_transpose(Image.open(path))
        if img.mode != "RGBA" or np.asarray(img)[..., 3].min() == 255:
            img = img.convert("RGB")
            img.thumbnail((2400, 2400), Image.LANCZOS)
            x = np.asarray(img.resize((1024, 1024), Image.BILINEAR), np.float32) / 255
            x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)[None]
            y = session.run(None, {session.get_inputs()[0].name: x.astype(np.float32)})[-1].squeeze()
            if y.min() < 0 or y.max() > 1:
                y = 1 / (1 + np.exp(-y))
            alpha = Image.fromarray((y * 255).astype(np.uint8)).resize(img.size, Image.BICUBIC)
            img.putalpha(alpha)
        img.save(target)
        images.append(img)
        log(f"cut out {path}")
    return images


def on_white(img, pad=0.1):
    """Crop to the object and centre it on a white square, the framing TripoSG was trained on."""
    a = np.asarray(img).astype(np.float32)
    alpha = a[..., 3:] / 255
    ys, xs = np.where(alpha[..., 0] > 0.5)
    if len(xs) < 500:
        raise SystemExit("No object found in the photo. Use a plainer background.")
    rgb = (a[..., :3] * alpha + 255 * (1 - alpha))[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    h, w = rgb.shape[:2]
    side = int(max(h, w) * (1 + 2 * pad))
    canvas = np.full((side, side, 3), 255, np.float32)
    canvas[(side - h) // 2 : (side - h) // 2 + h, (side - w) // 2 : (side - w) // 2 + w] = rgb
    return Image.fromarray(canvas.astype(np.uint8))


def generate(image, steps, guidance, seed):
    import torch
    from transformers import BitImageProcessor, Dinov2Model
    from triposg.models.transformers import TripoSGDiTModel
    from triposg.schedulers import RectifiedFlowScheduler

    root = CACHE / "TripoSG"
    dtype = torch.bfloat16
    encoder = Dinov2Model.from_pretrained(root, subfolder="image_encoder_dinov2").eval()
    processor = BitImageProcessor.from_pretrained(root, subfolder="feature_extractor_dinov2")
    with torch.inference_mode():
        pixels = processor(on_white(image), return_tensors="pt").pixel_values
        seen_cond = encoder(pixels).last_hidden_state.to(dtype)
        cond = torch.cat([torch.zeros_like(seen_cond), seen_cond])
        del encoder
        model = TripoSGDiTModel.from_pretrained(root, subfolder="transformer", torch_dtype=dtype).eval()
        scheduler = RectifiedFlowScheduler.from_pretrained(root, subfolder="scheduler")
        scheduler.set_timesteps(steps)
        gen = torch.Generator().manual_seed(seed)
        lat = torch.randn(1, 2048, model.config.in_channels, generator=gen)
        for n, t in enumerate(scheduler.timesteps):
            pred = model(
                torch.cat([lat, lat]).to(dtype),
                t.expand(2),
                encoder_hidden_states=cond,
                return_dict=False,
            )[0].float()
            blank, seen = pred.chunk(2)
            lat = scheduler.step(blank + guidance * (seen - blank), t, lat, return_dict=False)[0]
            if n % 5 == 4:
                log(f"shape step {n + 1}/{steps}")
    return lat


MEND = 60  # repair a shape with more holes than this


def extract(lat, resolution):
    """Surface extraction that starts coarse and only refines cells next to the surface."""
    import torch
    from scipy.ndimage import binary_dilation, zoom
    from skimage.measure import marching_cubes
    from triposg.models.autoencoders import TripoSGVAEModel

    vae = TripoSGVAEModel.from_pretrained(CACHE / "TripoSG", subfolder="vae", torch_dtype=torch.float32).eval()

    with torch.inference_mode():
        # Decode the latents once, then reuse them for every batch of points.
        z = vae.post_quant(lat)
        _, kv = vae.decoder(z, vae.embedder(torch.zeros(1, 1, 3)), None)

        def field(ijk, n):
            out = np.empty(len(ijk), np.float32)
            for i in range(0, len(ijk), 50000):
                p = torch.from_numpy(ijk[i : i + 50000].astype(np.float32)) / n * 2 * BOUND - BOUND
                # bf16 is about three times faster and moves the surface by far less than a voxel
                with torch.autocast("cpu", dtype=torch.bfloat16):
                    value = vae.decoder(z, vae.embedder(p[None]), kv)[0]
                out[i : i + 50000] = value[0, :, 0].float().numpy()
            return out

        n = 64
        axis = np.arange(n + 1)
        grid = field(np.stack(np.meshgrid(axis, axis, axis, indexing="ij"), -1).reshape(-1, 3), n)
        grid = grid.reshape(n + 1, n + 1, n + 1)
        core = half = None
        while n < resolution:
            inside = grid > 0
            near = binary_dilation(inside) & binary_dilation(~inside)
            if n == 64:
                # Tusks and tail tips can slip between coarse samples: keep every cell
                # whose value is not fully "outside" or fully "inside".
                near |= np.abs(grid) < 0.95
                near = binary_dilation(near)
            n *= 2
            ratio = (n + 1) / (n // 2 + 1)
            fine = zoom(grid, ratio, order=1)
            # Every fine point next to a chosen coarse one, on both sides alike: rounding to the nearest
            # coarse point skipped some on one side, which left rows of tiny dents.
            pick = np.zeros((n + 1,) * 3, bool)
            pick[::2, ::2, ::2] = near
            for axis in range(3):
                pick |= np.roll(pick, 1, axis) | np.roll(pick, -1, axis)
            ijk = np.argwhere(pick)
            log(f"refining to {n}: {len(ijk) / 1e6:.1f}M points")
            fine[pick] = field(ijk, n)
            grid = fine
            if n == 256:
                # Look for thin shells here: at this size the walls can still be closed reliably.
                out = half = grid if grid[0, 0, 0] < 0 else -grid
                verts, faces, _, _ = marching_cubes(out, 0.0)
                holes = -euler(faces, len(verts)) // 2
                if holes > MEND:
                    core = mend(out)
                    verts, faces, _, _ = marching_cubes(core, 0.0)
                    log(f"thin shell with {holes} holes mended, {max(-euler(faces, len(verts)) // 2, 0)} left")
    if grid[0, 0, 0] > 0:  # the corner of the box is always outside; make outside negative
        grid = -grid
    if core is None and half is not None and n > 256:
        # Some walls only open up at full resolution.
        verts, faces, _, _ = marching_cubes(grid, 0.0)
        holes = -euler(faces, len(verts)) // 2
        if holes > MEND:
            core = mend(half)
            log(f"thin shell with {holes} holes at full size mended")
    if core is not None:  # full detail on top of the mended core
        grid = np.maximum(grid, core if core.shape == grid.shape else zoom(core, (n + 1) / core.shape[0], order=1))
    verts, faces, _, _ = marching_cubes(grid, 0.0)
    return verts / n * 2 * BOUND - BOUND, faces


def euler(faces, points):
    edges = np.sort(faces[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), axis=1).astype(np.int64)
    return points - len(np.unique(edges[:, 0] * points + edges[:, 1])) + len(faces)


def mend(grid):
    """Some metal figures come out as they were really cast: legs and plates as open tubes and sheets,
    here thinner than a voxel and full of pinholes. Close the walls and fill the tubes, level by level."""
    from scipy.ndimage import (
        binary_closing, binary_erosion, binary_fill_holes, distance_transform_edt, gaussian_filter,
    )

    solid = grid > 0
    # Even where a wall is too thin to register, the field rises towards it.
    hint = grid > -0.45 * abs(float(grid.min()))
    spots = np.argwhere(hint)
    reach = max(2, grid.shape[0] // 128)
    lo, hi = np.maximum(spots.min(0) - 2, 0), spots.max(0) + 3
    box = tuple(slice(a, b) for a, b in zip(lo, hi))
    whole = binary_closing(np.pad(hint[box], reach + 1), iterations=reach)[(slice(reach + 1, -reach - 1),) * 3]
    for y in range(whole.shape[1]):  # y is up: a leg is a ring in each level
        whole[:, y] = binary_fill_holes(whole[:, y])
    # A gap in the ring leaves one level empty between full ones: take what its neighbours share.
    area = whole.sum((0, 2)).astype(float)
    span = max(4, grid.shape[0] // 24)
    for y in range(1, len(area) - 1):
        above = [k for k in range(y + 1, min(len(area), y + span))]
        below = [k for k in range(max(0, y - span + 1), y)]
        up, down = max(above, key=lambda k: area[k]), max(below, key=lambda k: area[k])
        if area[y] < 0.55 * min(area[up], area[down]):
            whole[:, y] |= whole[:, up] & whole[:, down]
    # The hinted surface lies a little outside the real one: measure how far, and step back.
    depth = distance_transform_edt(whole).astype(np.float32)
    skin = solid[box] & ~binary_erosion(solid[box])
    outer = skin & (depth < 6 * reach)
    back = float(np.percentile(depth[outer], 12))  # overlap the thin walls, so that no gap stays between
    soft = gaussian_filter(np.clip(depth - back, -3, 3), 0.9)
    grid = grid.copy()
    grid[box] = np.maximum(grid[box], soft)
    return grid


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("photos", nargs="+")
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--steps", type=int, default=24)
    ap.add_argument("--guidance", type=float, default=7.0)
    ap.add_argument("--seed", type=int, default=1, help="try another number if the hidden side looks wrong")
    ap.add_argument("--resolution", type=int, default=512, choices=[128, 256, 512])
    ap.add_argument("--mend", type=int, default=60, help="close pinholes when there are more than this")
    args = ap.parse_args()
    global MEND
    MEND = args.mend
    sys.path.insert(0, str(CACHE / "TripoSG-src"))
    args.out.mkdir(parents=True, exist_ok=True)

    import trimesh

    images = cut_out(args.photos, args.out)
    saved = args.out / f"latents_{args.seed}.npy"
    if saved.exists():  # an earlier run was interrupted after the slow part
        import torch

        latents = torch.from_numpy(np.load(saved))
    else:
        latents = generate(images[0], args.steps, args.guidance, args.seed)
        np.save(saved, latents.numpy())
    verts, faces = extract(latents, args.resolution)
    mesh = trimesh.Trimesh(verts, faces, process=False)
    parts = mesh.split(only_watertight=False)
    if len(parts) > 1:
        mesh = max(parts, key=lambda p: len(p.faces))
    if mesh.volume < 0:
        mesh.invert()
    mesh.export(args.out / "shape.ply")
    log(f"done: {args.out / 'shape.ply'} ({len(mesh.faces):,} triangles, watertight={mesh.is_watertight})")


if __name__ == "__main__":
    main()
