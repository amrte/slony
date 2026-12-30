#!/usr/bin/env python3
"""Work through pipeline/museum.json, the queue of museum elephants. Safe to stop and restart.

  python pipeline/museum.py photos            download and cut out every photo (check the cut-outs!)
  python pipeline/museum.py shapes [slug ..]  make the 3D shapes
  python pipeline/museum.py finish [slug ..]  colour them and make print files (then: npm run pack -- slug ..)
  python pipeline/museum.py next 8            print the next 8 slugs that are not in the gallery
  python pipeline/museum.py todo              print the next elephant that needs a shape

Optional keys in the queue: skip (reason), first (photo to build the shape from), drop (photos to
ignore), seed, thicken, mirror (false for figures that differ left and right), grain (0 to 1),
stand (height of a plate for fragments, about 0.05) and lean (degrees it may be turned to stand by itself).
"""
import fcntl
import json
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
QUEUE = json.loads((HERE / "museum.json").read_text())


def pending():
    return [q for q in QUEUE if not q.get("skip") and not (ROOT / "public/models" / q["slug"] / "view.glb").exists()]


def chosen(names):
    return [q for q in QUEUE if q["slug"] in names] if names else pending()


def fetch(q):
    folder = ROOT / "work" / q["slug"]
    folder.mkdir(parents=True, exist_ok=True)
    files = []
    for i, url in enumerate(q["photos"]):
        path = folder / f"photo_{i}.jpg"
        for source in filter(None, [url, url, i == 0 and q.get("fallback"), i == 0 and q.get("thumb")]):
            if path.exists() and path.stat().st_size > 3000:
                break
            try:
                request = urllib.request.Request(source, headers={"User-Agent": "elephant-gallery/1.0"})
                path.write_bytes(urllib.request.urlopen(request, timeout=60).read())
            except Exception as err:  # noqa: BLE001
                print(f"  {q['slug']} photo {i}: {err}", flush=True)
                time.sleep(1)
        if path.exists() and path.stat().st_size > 3000:
            files.append(path)
    return folder, files


def pictures(folder, slug, photos=None):
    """Small copies of the source photos for the page, with the angle each was taken from."""
    import numpy as np
    from PIL import Image, ImageOps

    out = ROOT / "work" / "publish" / slug
    out.mkdir(parents=True, exist_ok=True)
    listed = []
    for i, photo in enumerate(photos or sorted(folder.glob("photo_*.jpg"))):
        if not (folder / f"cut_{i}.png").exists():
            continue
        image = ImageOps.exif_transpose(Image.open(photo)).convert("RGB")
        image.thumbnail((1000, 1000))
        name = f"photo-{len(listed) + 1}.webp"
        image.save(out / name, quality=80)
        entry = {"file": name, "w": image.width, "h": image.height}
        pose = folder / f"pose_{i}.npy"
        if pose.exists():
            values = np.load(pose)
            if values[-1] >= 0.7:  # the shape fits this photo, so the page can turn to the same angle
                entry |= {"yaw": round(float(-values[0]), 3), "pitch": round(float(values[1]), 3)}
        listed.append(entry)
    (out / "photos.json").write_text(json.dumps(listed))


def run(*command):
    done = subprocess.run([str(c) for c in command], cwd=ROOT, capture_output=True, text=True)
    lines = [x for x in (done.stdout + done.stderr).splitlines() if x.strip()]
    if done.returncode:
        raise RuntimeError("\n".join(lines[-4:]))
    return lines


def main():
    task, names = sys.argv[1], sys.argv[2:]
    if task == "next":
        print(*[q["slug"] for q in pending() if q.get("photos")][: int(names[0])])
        return
    if task == "todo":  # next elephant that has cut-outs but no shape yet
        for q in pending():
            folder = ROOT / "work" / q["slug"]
            ready = (folder / f"cut_{q.get('first', 0)}.png").exists() and not (folder / "failed").exists()
            if q.get("photos") and ready and not q.get("wait") and not (folder / "shape.ply").exists():
                print(q["slug"])
                return
        return
    for q in chosen(names):
        if not q.get("photos"):
            continue
        start = time.time()
        folder = ROOT / "work" / q["slug"]
        try:
            if task == "photos":
                from photo_to_3d import cut_out

                folder, files = fetch(q)
                for i in range(len(files)):  # hand-corrected cut-outs take precedence
                    better = HERE / "cutouts" / f"{q['slug']}_{i}.webp"
                    if better.exists() and not (folder / f"cut_{i}.png").exists():
                        from PIL import Image

                        Image.open(better).save(folder / f"cut_{i}.png")
                if not all((folder / f"cut_{i}.png").exists() for i in range(len(files))):
                    with open(ROOT / "work" / "cutting.lock", "w") as lock:
                        fcntl.flock(lock, fcntl.LOCK_EX)  # needs 7 GB, so only one at a time
                        cut_out(files, folder)
                note = f"{len(files)} photos"
            elif task == "shapes":
                if (folder / "shape.ply").exists():
                    continue
                order = [folder / f"cut_{q.get('first', 0)}.png"]
                note = run(sys.executable, HERE / "photo_to_3d.py", *order, "--out", folder / "shape", "--steps", 20, "--seed", q.get("seed", 1), "--mend", q.get("mend", 60))[-1]
                (folder / "shape" / "shape.ply").rename(folder / "shape.ply")
                import trimesh

                shape = trimesh.load(folder / "shape.ply", process=False)
                if shape.euler_number < -150:
                    print(f"  WARNING {q['slug']} has about {-shape.euler_number // 2} holes", flush=True)
            elif task == "finish":
                if (ROOT / "work" / "hold").exists():  # shapes go on, colouring waits
                    print(f"held {q['slug']}", flush=True)
                    continue
                from PIL import Image

                size = max(Image.open(folder / "photo_0.jpg").size)
                for i in q.get("drop", []):
                    (folder / f"cut_{i}.png").unlink(missing_ok=True)
                run(sys.executable, HERE / "texture.py", folder, "--size", 4096 if size >= 2000 else 2048, "--grain", q.get("grain", 0.5), "--mirror-below", q.get("mirror_below", 2), *([] if q.get("mirror", True) else ["--no-mirror"]))
                note = run(sys.executable, HERE / "publish.py", folder / "model.glb", q["slug"], "--level", "--lean", q.get("lean", 18), "--floor", q.get("floor", 0), "--stand", q.get("stand", 0), "--thicken", q.get("thicken", 0))[-1]
                pictures(folder, q["slug"])
            print(f"{time.strftime('%H:%M')} {task} {q['slug']} ({time.time() - start:.0f}s) {note[:200]}", flush=True)
        except (Exception, SystemExit) as err:  # noqa: BLE001
            if folder.exists():
                (folder / "failed").write_text(f"{task}: {err}")
            print(f"{time.strftime('%H:%M')} FAILED {task} {q['slug']}: {str(err)[-400:]}", flush=True)


if __name__ == "__main__":
    main()
