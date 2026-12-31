# Spirit paws, with the extras

This is the branch `spirit-paws-extras`: the test page plus moods, entrances for the blue and gold looks, paw prints, heat shimmer, a glow inside her body, matching eyes and her slither with glowing spots. The live page at `spirit-paws/` on `main` is made from the branch `spirit-paws`, without these.

A test page for the snow leopard's magic hands and paws: blue ghost, gold glow and fire, run by a small smoke and fire simulation on the graphics chip.

1. `node tools/spirit/dump.mjs` takes her floating form and the paw shapes from `examples/snow-leopard-arms.json`.
   Then `CHROMIUM=/path/to/chrome node tools/spirit/slither.mjs` takes her slither out of the real app: the bones' places at 48 moments, and which bones move each point.
2. `python3 tools/spirit/prep.py` packs them: a lighter body, each paw's distance field, the distance to its pads, and the creases between toes.
3. `node tools/spirit/make.mjs` writes `out/spirit/index.html`, one file.
4. `node tools/spirit/shot.mjs` takes test pictures with a stepped clock.

`main.js` has the simulation and the drawing, `page.html` the layout and controls. Moods are the `MOODS` table near the top of `main.js`: each picks a look and turns its settings up or down. The controls are two tabs (`S.tab`), Main and Settings, each one long scroll with no pages inside it (the user's wish, 2026-12-29); each tab keeps its scroll place. Swipe, Punch, Clap, Slam and Jump (`ONCE`) play once a tap, or over and over with the Loop switch on (`S.loop`, off at first; `rounds` counts them, and turning it off lets her finish the round she is in); test pictures keep them going (`S.repeat`), unless `shot.mjs` gets `"once":1`. The Main tab icon is one of four, picked at random each visit (`CATS`). Each paw has its own look, mood and hide (`PAWS`), so every setting is worked out per paw (`val(name, paw)`).

- **Her body** is posed in `bend`. One wave runs from the crown of her head to her tail tip (`far`, measured over her skin in `prep.py`), and the glow uses the same wave. `DOWN` and `RISE` say when each part starts to go down or get up: front first.
- **Swipe, Punch and Clap** are the `ATTACK` table: a few moments for each hand. `land` makes the ring, sparks and shake.
- **Slam and Jump** are the `WHOLE` table: her body, front paws, back paws and hands. `thump` makes the waves on the floor.
- **Gait and action** are two settings: `S.gait` stays until another is picked, `S.act` plays on top and then she goes back to her gait. `S.move` is worked out from them.
- **Running** is the `STEP` table (jog and gallop), `plan` (her body) and `stride` (one paw's own step). A planted paw moves back exactly as fast as the ground, and takes up a new gait only while it is in the air, so it never slides.
- **Speed** is one setting for all of her, eased over about half a second. Moods change the fire and smoke, never which gait or action she is in. Furious on all her shown paws also has its own Speed for each gait (`pace` in `MOODS`: Slither 215%, both runs 114%, the user's numbers, 2026-12-31). Moving the slider then changes only that one (`paces`), and her usual Speed comes back with any other mood.
- **A hand dragged to the floor** lies flat on its palm (`FLAT`, `PALM`, `l.flat`): fingertips first, then it tips over as far as the floor pushes it, and leaves its print once flat. Hands leave a handprint (`hand` in the prints' shader), drawn life size over her own palm; paws keep the paw print.
- **The fist** is made in `prep.py` (`fist`). `python3 tools/spirit/fist-check.py` draws it, with anything that passes through the palm in magenta.

To update the live page, copy `out/spirit/index.html` to `spirit-paws-extras/index.html` on `main`.

## Folded down (Run on 6)
`tuck.mjs` folds her in the page and writes where every point lands; `tuck.py` then reshapes her underside to follow the line the user drew (`LINE` in it) and adds the result to `data.json`. It fades in with `body.act.fold`, so standing is unchanged. `prep.py` writes `data.json` afresh, so after it run: make, tuck.mjs, tuck.py, make. In the app this would be an automatic shape (`match`, see MATHS.md) on the Fold joint; not made yet. `even.py` evens out dents: `prep.py` uses it on her sides and back, where the arms went in (so standing changes there too), and `tuck.py` on the folded body before meeting the lines again. To hunt for dents, give `shot.mjs` `"clay":1`: plain grey skin.

## On the floor, and the slide (2026-12-27)
- `her.position` does nothing to her skin: the bones are placed in the world. Move her in `bend`.
- Slither front up (`lift`): 100% is upright, 0% lays her chest on the floor (`LYING`, `LAY`). Her cat half never leaves the floor in the slither.
- `SLIDE`: how far her human half slides back when folded, so her back skin isn't pulled long. `tuck.py` reads it and moves the drawn lines with it. After changing it: make, tuck.mjs, tuck.py, make. `FLEX` curls and stretches her human half with each stride.
- The shadow under her is worked out in the floor's own material (`shade`).
- Lying down has its own three shapes, at Front up 50%, 25% and 0% (`lay.mjs`, `lay.py`): one smooth sweep from her tummy to her belly, so her cat chest never bulges out (the user's rule). They are added after posing, in the shader. Order after a change: make, tuck.mjs, tuck.py, make, lay.mjs, lay.py, make.
- Between a run and the slither: `body.go` (`start`, `stage`, and the end of `plan`). `dive` lands her front to back like a penguin and slides, with Front up only rising afterwards; `surge` is the way back. `STAGE` has when each part lands or lifts. Tapping another move halfway blends from wherever she is.
- `tail.py` spreads the bend at the base of her tail over more skin. Once, on a fresh data.json: prep, tail.py, make, tuck.mjs, tuck.py, make, lay.mjs, lay.py, make.

## Colour designs (2026-12-28)
`DESIGNS` near the top of `main.js`: each gives every paw one of the three looks (`at`). Those with `hold` keep changing (`changes`), and `quick` makes their paws light and burn out faster. `S.dz` is the one in use, with the paws it runs (`who`). A look or mood picked by hand takes its paws out of it. In Run on 4 the smoke of her hands streams back like that of her other paws, with no pull of its own (the user's wish).

## The divider (2026-12-29)
Same as in the user's Pixel Art App and horse game: 44px under a finger (.25s), slim (12px, .42s) at the next touch anywhere else. Resizing never scrolls the menu: part scrolled, the rows stay still on the screen; at the top, they move with the edge.
