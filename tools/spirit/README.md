# Spirit paws, with the extras

This is the branch `spirit-paws-extras`: the test page plus moods, entrances for the blue and gold looks, paw prints, heat shimmer, a glow inside her body, matching eyes and her slither with glowing spots. The live page at `spirit-paws/` on `main` is made from the branch `spirit-paws`, without these.

A test page for the snow leopard's magic hands and paws: blue ghost, gold glow and fire, run by a small smoke and fire simulation on the graphics chip.

1. `node tools/spirit/dump.mjs` takes her floating form and the paw shapes from `examples/snow-leopard-arms.json`.
   Then `CHROMIUM=/path/to/chrome node tools/spirit/slither.mjs` takes her slither out of the real app: the bones' places at 48 moments, and which bones move each point.
2. `python3 tools/spirit/prep.py` packs them: a lighter body, each paw's distance field, the distance to its pads, and the creases between toes.
3. `node tools/spirit/make.mjs` writes `out/spirit/index.html`, one file.
4. `node tools/spirit/shot.mjs` takes test pictures with a stepped clock.

`main.js` has the simulation and the drawing, `page.html` the layout and controls. Moods are the `MOODS` table near the top of `main.js`: each picks a look and turns its settings up or down. Changes of look go through `changeLook`: heat climbs the old paw before it catches fire, and fire burns out before anything replaces it.
