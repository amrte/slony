# Slony

A gallery of small elephants in 3D. Turn them under studio light, change the light, save a picture,
and download each one as a watertight 3MF or STL at the size you want to print.

## Run it

```bash
npm install
```

```bash
npm run dev
```

## Put it online

1. On GitHub open **Settings > Pages** and set **Source** to **GitHub Actions**.
2. Merge to `main`. The workflow in `.github/workflows/pages.yml` builds and publishes the site.

GitHub Pages is free for public repositories.

## Add one of your own elephants

Read [docs/photo-guide.md](docs/photo-guide.md) before taking pictures.

One-time setup. Tested on Linux with Python 3.12. It needs 16 GB of memory and 12 GB of disk, and no graphics card:

```bash
pipeline/setup.sh
```

1. Make the shape. Only the first photo decides it, so put the best three-quarter view first. This takes about 10 minutes.

   ```bash
   pipeline/.venv/bin/python pipeline/photo_to_3d.py photos/ella-1.jpg photos/ella-2.jpg --out work/ella
   ```

2. Paint it. This step uses all the photos to colour the sides. Check `work/ella/match_*.jpg`: the shape should sit on top of the photo.

   ```bash
   pipeline/.venv/bin/python pipeline/texture.py work/ella
   ```

3. Prepare the web and print versions.

   ```bash
   pipeline/.venv/bin/python pipeline/publish.py work/ella/model.glb ella --level
   ```

   ```bash
   npm run pack -- ella
   ```

4. Add an entry with the same `id` to `src/catalog.js`, then make its thumbnail. The first time, install the
   browser that takes the picture with `npm install --no-save playwright && npx playwright install chromium`.

   ```bash
   npm run build && npm run shots -- ella
   ```

If a hidden side looks wrong, repeat step 1 with `--seed 2`. If you already have a 3D scan (GLB, OBJ or PLY),
start at step 3. `publish.py --help` lists options for straightening it and removing a scanned table.
`pipeline/patch.py` shows how much surface a scan is missing and closes it in the colours around the gap.
For skeletons add `--join`: loose bones are tied together with short bars. `pipeline/paint.py` colours a surface built from a scan that has points only.

## What is exact and what is guessed

- Entries credited to a **3D scan** are measured from the real object.
- Entries credited as a **digital sculpture** were modelled on a computer by the artist named there.
- Entries **made from photographs** use [TripoSG](https://github.com/VAST-AI-Research/TripoSG), an open AI model.
  Sides that no photo shows are guesses, and proportions are close but not exact.

## Printing

- The files are single solids with flat feet, in millimetres, ready for a one-colour filament printer.
- The page warns when the chosen height would make parts thinner than 1.2 mm.
- Tree supports under the trunk and belly work best. The weight shown assumes PLA, three walls and 15% infill.

## Credits and licences

Each elephant's author, source and licence are shown on its page and listed in `src/catalog.js`.
Scans come from Sketchfab authors through the [Objaverse](https://huggingface.co/datasets/allenai/objaverse) dataset,
under CC BY 4.0 or CC BY-SA 4.0. Keep the credit if you share a print or a file.
Museum photographs are CC0 from [The Cleveland Museum of Art](https://www.clevelandart.org/open-access).
The studio light is [Studio Small 09](https://polyhaven.com/a/studio_small_09) from Poly Haven, CC0.

## Make your own elephant

`create.html` is a small workshop in the browser: choose one of 31 poses, shape 15 parts from belly to wings, dress it from hat to shoes (84 pieces, all adjustable), bend and twist it, add, cut
and draw shapes, let it grow from a word or your voice, choose from 27 styles, cross it with 45 animals, plants, mushrooms and buildings, build it from waves, circles and solids or from a formula you type, share it as a link, make it in 23 crafts (knitted, mended with gold, stained glass, beadwork, coral, an anatomical model and more), print a paper pattern of it, marry it with an elephant of the gallery, let the dream machine run, give it a job (teapot, whistle, chess set), let it roll, rock or carry marbles, build towers and 89 materials (also one per part), show several moments at once, give it a second face from the front, leave only its hole or let it stand in the rain forest for a thousand years, or let it surprise you, and download the result as 3MF or STL. The code is in `src/creator`, the idea behind it in
[docs/creator/concept.md](docs/creator/concept.md).
