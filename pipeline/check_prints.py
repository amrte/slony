#!/usr/bin/env python3
"""Checks exported print files: solid, one piece, right height. Exit code 1 if any fails."""
import glob
import sys

import trimesh

bad = 0
for f in sorted(glob.glob(sys.argv[1] + "/*.stl")):
    s, m = trimesh.load(f), trimesh.load(f[:-3] + "3mf", force="mesh")
    ok = all(x.is_watertight and x.is_winding_consistent and abs(x.extents[2] - 100) < 0.2 for x in (s, m)) and m.body_count == 1
    bad += not ok
    print("ok  " if ok else "BAD ", f.split("/")[-1][:-4], [round(float(v)) for v in m.extents], "pieces", m.body_count)
sys.exit(bool(bad))
