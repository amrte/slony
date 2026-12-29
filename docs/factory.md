# Running the elephant factory

`pipeline/museum.json` is the queue. `pipeline/factory.sh` works through it and publishes.

## Resume on a new machine

Everything under `work/` and `pipeline/.cache` is lost when a machine is replaced. Published elephants are not.

```bash
npm ci
```

```bash
pipeline/setup.sh
```

```bash
pipeline/factory.sh start
```

It skips every elephant that is already in `public/models`. Cut-outs corrected by hand are kept in `pipeline/cutouts`.

## A batch

1. `pipeline/factory.sh status` shows what is live, ready and running.
2. When 8 are ready: `pipeline/factory.sh pictures slug1 slug2 ...`, then look at every
   `public/models/<slug>/thumb.webp` next to its `photo-1.webp`.
3. If one is bad, set `seed`, `first` or `skip` (with a reason) for it in the queue, delete `work/<slug>/shape*`
   and `work/publish/<slug>`, and leave it for a later batch.
4. `pipeline/factory.sh publish "Add eight elephants" slug1 slug2 ...`. It refuses models with holes or missing files.

5. For breeding in the workshop: `node pipeline/shapes.mjs work/shapes slug1 slug2 ...`, then `python pipeline/shapes.py work/shapes slug1 slug2 ...`.
   Look at `work/shapes/facing0.png` and add each elephant to `src/creator/gallery.json`: name, which way it faces
   (`R` right, `L` left, `F` towards you, `B` away in the left picture), and author and licence of a scan.

## What the owner decided

- Make every elephant in the queue, publish after each 8, and do not ask before publishing.
- No questions until all batches are finished.
- Elephants that fail twice are left out, with the reason in the queue.
- After the last batch: list what was left out, and the scans that need a free Sketchfab login.
- Later: the elephant toolbox in `docs/ideas.md`.
