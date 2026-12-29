"""Make finished elephants again from their saved shape data, after the pipeline itself got better.

  python pipeline/refine.py slug ..

The slow part (the latents) and the camera position are reused, so the elephant stays the same one.
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
WORK = HERE.parent / "work"
queue = {q["slug"]: q for q in json.load(open(HERE / "museum.json"))}
DONE = WORK / "refined"
DONE.mkdir(exist_ok=True)

for slug in sys.argv[1:]:
    if (DONE / slug).exists():
        continue
    q, folder, start = queue[slug], WORK / slug, time.time()
    photo = folder / f"cut_{q.get('first', 0)}.png"
    made = subprocess.run(
        [sys.executable, HERE / "photo_to_3d.py", photo, "--out", folder / "shape", "--steps", "20", "--seed", str(q.get("seed", 1)), "--mend", str(q.get("mend", 60))],
        capture_output=True, text=True,
    )
    if made.returncode:
        print("FAILED", slug, made.stderr[-400:], flush=True)
        continue
    known = (folder / "shape" / f"latents_{q.get('seed', 1)}.npy").stat().st_mtime < start
    os.replace(folder / "shape" / "shape.ply", folder / "shape.ply")
    for pose in folder.glob("pose_*.npy"):
        pose.touch() if known else pose.unlink()
    before = time.time()
    out = subprocess.run([sys.executable, HERE / "museum.py", "finish", slug], capture_output=True, text=True).stdout
    info = WORK / "publish" / slug / "info.json"
    if "FAILED" in out or not info.exists() or info.stat().st_mtime < before:
        print("FAILED", slug, out[-400:], flush=True)
        continue
    (DONE / slug).touch()
    print(f"{time.strftime('%H:%M')} refined {slug} ({time.time() - start:.0f}s)", *[x for x in out.splitlines() if "WARNING" in x], flush=True)
