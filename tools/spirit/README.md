# Spirit paws

A test page for the snow leopard's magic hands and paws: blue ghost, gold glow and fire, run by a small smoke and fire simulation on the graphics chip.

1. `node tools/spirit/dump.mjs` takes her floating form and the paw shapes from `examples/snow-leopard-arms.json`.
2. `python3 tools/spirit/prep.py` packs them: a lighter body, each paw's distance field, the distance to its pads, and the creases between toes.
3. `node tools/spirit/make.mjs` writes `out/spirit/index.html`, one file.
4. `node tools/spirit/shot.mjs` takes test pictures with a stepped clock.

`main.js` has the simulation and the drawing, `page.html` the layout and controls. To update the live page, copy the result to `spirit-paws/index.html` on `main`.
