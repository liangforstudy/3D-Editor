# Takeaway cup

https://liangforstudy.github.io/3D-Editor/experiments/takeout-cup/

A paper soda cup and coffee cup, each with a snap-on lid and a bendy straw. Made from the user's prop sheets. A page of its own, not part of the app. It loads three.js from jsDelivr.

**On the page**
- Drag the straw up to pull it out. Up to 60 mm it stays where you leave it; further, it comes out and lies on the table. Drag it back over the slit and push down, or tap it.
- The lid lifts off the same way, once the straw is out of it. With the lid off, the straw can stand in the open cup.
- **Take straw out**, **Take lid off**, **Soda / Coffee**, **See inside** (cuts away the half that faces you), **Reset view**, **Save 3D file** (GLB).

**In another scene:** load `examples/soda-cup.glb` or `examples/coffee-cup.glb` (the same files the app has under **File > Examples > Takeaway cups**). They are in metres, 13 cm tall without the lid, standing on y = 0 with the front of the label facing +z. About 51,000 triangles, most of them in the lid.
- `Cup`, `Lid` and `Straw` can each be moved, hidden or left out.
- `Straw` slides along **its own Y axis**: its origin is the middle of the slit when it is all the way in. It is free after 143 mm.
- `Lid_flaps` has two shapes, `Flaps half` and `Flaps down`. It opens with the flaps down, as the straw is in. Set both to 0 when the straw is out.
- Animations: `Straw out` (1.2 s) and `Lid off` (0.6 s, for when the straw is out). Play them backwards to put things back.
- The label is cut along the paper's overlap and the straw's stripes are mirrored, so every point has one place in its picture. The app needs that to keep a picture (`js/label.js`).

Or use `makeCup` from `cup.js`, which bends the flaps exactly for any position of the straw (`seat(pull,lift)`).

**Decisions**
- The soda cup with the slogans is canon, and both slogans are on purpose, the one under the star too (the user, 2026-12-29 and 2026-12-30).
- The badge's straw is a straw, with a short bent tip, no bigger than on the sheet and drawn with simple shapes (the user, 2026-12-30). The whole badge is traced from the front view.
- Claude's guesses, where the sheets disagree: rust and tan stripes take turns, 16 round the cup; Sip Back is right at the back, the star to its right, then the seam; between the seam and the badge there is no print; the sheets show the straw leaning right in every view, here it leans to the cup's right as seen from the front.
- Sizes are measured on the sheets and scaled to a 16 oz cup: rim 96 mm, foot 69 mm, straw 8.7 mm.

**Files:** `cup.js` is the model, `main.js` the page. `tools/labels.js` draws the labels. After changing the labels or the model, in this order:
```
node experiments/takeout-cup/tools/make-labels.mjs
node experiments/takeout-cup/tools/make-glb.mjs
```
and raise `?v=` in `main.js` if a label changed. Pictures: `node experiments/takeout-cup/tools/shot.mjs out.png` (options at the top of the file). The card's picture: `--size 1200x750 --js "S.pull=42" --cam ".11,.21,.57" --at ".008,.12,0"`.

**Testing it:** `npm run test:some -- cup` measures the gaps between the parts all the way in and out, opens both GLB files, and drags the straw and the lid on a phone-sized screen.

**Fonts** in `tools/fonts/`, used only to draw the labels: Bebas Neue (Dharma Type), Barlow Condensed (The Barlow Project Authors) and Nunito (The Nunito Project Authors), all under the SIL Open Font License 1.1.
