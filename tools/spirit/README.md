# Spirit paws, with the extras

This is the branch `spirit-paws-extras`: the test page plus moods, entrances for the blue and gold looks, paw prints, heat shimmer, a glow inside her body, matching eyes and her slither with glowing spots. The live page at `spirit-paws/` on `main` is made from the branch `spirit-paws`, without these.

A test page for the snow leopard's magic hands and paws: blue ghost, gold glow and fire, run by a small smoke and fire simulation on the graphics chip.

1. `node tools/spirit/dump.mjs` takes her floating form and the paw shapes from `examples/snow-leopard-arms.json`.
   Then `CHROMIUM=/path/to/chrome node tools/spirit/slither.mjs` takes her slither out of the real app: the bones' places at 48 moments, and which bones move each point.
2. `python3 tools/spirit/prep.py` packs them: a lighter body, each paw's distance field, the distance to its pads, and the creases between toes.
3. `node tools/spirit/make.mjs` writes `out/spirit/index.html`, one file.
4. `node tools/spirit/shot.mjs` takes test pictures with a stepped clock.

`main.js` has the simulation and the drawing, `page.html` the layout and controls. Moods are the `MOODS` table near the top of `main.js`: each picks a look and turns its settings up or down. Each paw has its own look, mood and hide (`PAWS`), so every setting is worked out per paw (`val(name, paw)`).

- **Her body** is posed in `bend`. One wave runs from the crown of her head to her tail tip (`far`, measured over her skin in `prep.py`), and the glow uses the same wave. `DOWN` and `RISE` say when each part starts to go down or get up: front first.
- **Swipe, Punch and Clap** are the `ATTACK` table: a few moments for each hand. `land` makes the ring, sparks and shake.
- **Slam and Jump** are the `WHOLE` table: her body, front paws, back paws and hands. `thump` makes the waves on the floor.
- **Running** is `GAIT`, `plan` (her body) and `stride` (one paw). A planted paw moves back exactly as fast as the ground, so it never slides.
- **The fist** is made in `prep.py` (`fist`). `python3 tools/spirit/fist-check.py` draws it, with anything that passes through the palm in magenta.

To update the live page, copy `out/spirit/index.html` to `spirit-paws-extras/index.html` on `main`.

## Folded down (Run on 6)
`tuck.mjs` folds her in the page and writes where every point lands; `tuck.py` then reshapes her underside to follow the line the user drew (`LINE` in it) and adds the result to `data.json`. It fades in with `body.act.fold`, so standing is unchanged. `prep.py` writes `data.json` afresh, so after it run: make, tuck.mjs, tuck.py, make. In the app this would be an automatic shape (`match`, see MATHS.md) on the Fold joint; not made yet. `even.py` evens out dents: `prep.py` uses it on her sides and back, where the arms went in (so standing changes there too), and `tuck.py` on the folded body before meeting the lines again. To hunt for dents, give `shot.mjs` `"clay":1`: plain grey skin.
