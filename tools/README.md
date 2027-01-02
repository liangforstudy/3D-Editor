# Building a character from a drawing

> **These steps are required for Claude Opus 4.8 only.** Claude 5, 5.5, 5.6 and newer can work their own way and use the tools only if they help.

Three tools. They make the work measurable: measure the drawing, place things on the real surface, then score the result in the real app. Eyeballing the drawing and writing numbers from it does not work; it gives a big head, buried glasses and missing spots.

**Never tell the user a model matches unless `compare` passed and you looked at its three pictures.** A renderer you wrote yourself doesn't count: it can hide mistakes the app shows.

## Setup
```
npm install
```
If no browser is found, run `npx playwright install chromium`, or set `CHROMIUM=/path/to/chrome`.

## Steps
1. **List every feature on the sheet** before building: eyes, brows, nose, mouth, ears inside and out, hair, clothes, accessories, markings, paws, claws, tail. Keep the list. You tick it off in step 6.
2. **Measure.**
   ```
   node tools/measure.mjs sheet.png work/ --views front,side,back --side-faces left --marks "#1d1b1c"
   ```
   - `--views`: every figure on the sheet, left to right. Use `skip` for ones to ignore. Separate pictures: `front=a.png side=b.png work/`.
   - `--side-faces`: which way the side view looks.
   - `--marks`: the colour of spots or stripes, if there are any. Leave it out otherwise.
   - **Open each `work/*.mask.png`.** White must be the whole figure and nothing else. If not, change `--tol` (default 16): higher if backdrop is stuck to the figure, lower if part of it is missing. It needs a fairly plain backdrop.
   - `work/measure.txt` has the widths, depths and arm heights. `work/front.png`, `side.png` and `back.png` are cropped, ready for Settings > Add reference.
3. **Write a script that writes the recipe**, using `tools/kit.mjs`. Read `tools/examples/dalmatian.mjs` first and copy its order:
   - `loft` the torso, legs and arms from the measured numbers. It resizes the shapes until the blended surface has those widths.
   - Make the **head its own part** with a finer `detail` (about .004 for a 1.8 tall character; body .005). Nose, eyes, brows, ears, glasses and tail are parts too.
   - Then use `solid`: `on` puts mouths and brows on the surface, `place` puts measured marks on it. Never guess the depth of a surface detail.
4. **Compare.**
   ```
   node tools/compare.mjs my-character.json work/
   ```
   It prints a score for each view, where the outline is too wide or too thin, parts and paint that are buried, and loads the recipe in the real app.
5. **Fix and repeat** until it prints `NUMBERS PASS` (88% in every view). Expect three or more rounds.
6. **Look.** Open `work/compare.png` (sheet, model, difference: red is too much, blue is missing), `work/face.png` and `work/app.png`. The score only sees outlines, so check the face and every feature on your list by eye, and fix what is wrong.
7. **Report honestly**: the three scores, what you guessed, and what still differs.

## Close-up sheets (hands, feet, faces)
When there is a separate close-up drawing, crop each view to its own picture and compare that region:
```
node tools/closeup.mjs my-character.json views.json closeup.png
```
`views.json` is a list, one entry per view:
```json
[{"name": "palm", "dir": [0,-1,0], "up": [-1,0,0], "box": [[-0.85,1.1,-0.12],[-0.51,1.32,0.13]],
  "img": "palm.png", "mask": "palm.mask.png", "pxPerUnit": 1923}]
```
`dir` points from the model to the viewer, `box` is the part of the model to show, `pxPerUnit` is how many picture pixels make one recipe unit. `mask` is optional (white = figure); with it, the outline overlap is printed. It slides the model to the best fit but never resizes it. The picture shows the drawings on top and the model below, in the same order.

`tools/examples/dalmatian-paws.mjs` is the worked example. It takes the output of `dalmatian.mjs` and swaps in hands and feet measured from close-ups:
```
node tools/examples/dalmatian.mjs body.json
node tools/examples/dalmatian-paws.mjs body.json dalmatian.json
```
`dalmatian-mouth.mjs` then opens his mouth, and `dalmatian-rig.mjs` adds bones: together they make `examples/dalmatian-open.json`. Give the rig step the closed-mouth recipe as a third file, and it adds the shape that makes the shut mouth match it. `macaw-rig.mjs` and `frog-rig.mjs` add bones to the other examples; run them again after rebuilding one.

`dalmatian-skin.mjs` always goes last. It joins the Head and Body into one skin, so there is no line round the neck. The steps before it need them apart, so start from `tools/examples/dalmatian.parts.json` (the closed mouth, not joined yet):
```
cd tools/examples
node dalmatian-skin.mjs dalmatian.parts.json ../../examples/dalmatian.json
node dalmatian-mouth.mjs dalmatian.parts.json mouth.json
node dalmatian-rig.mjs mouth.json rig.json dalmatian.parts.json
node dalmatian-skin.mjs rig.json ../../examples/dalmatian-open.json
node dalmatian-dog.mjs ../../examples/dalmatian-open.json ../../examples/dalmatian-dog.json
```

`thin-cat.mjs` is a character in his own hunched pose: markings taken from the sheet by colour (`thin-cat.marks.json`), bands wrapped round limbs with `ring`, and hands and feet from close-ups with bones in every finger. `--open` adds a mouth (`thin-cat-mouth.mjs`): the jaw is written shut and turned open about its hinge, so turning it back lands on the closed face. `--open` also gives him a rigged face (`thin-cat-face.mjs`): sliders for lids, gaze, pupils, brows, lips and tears made with `pins`, and a pose for each expression on his sheets. His coat is `thin-cat-fur.mjs` (`--bald` leaves it out): locks only where the sheet draws tufts, and brushed strokes painted on the skin between them, which keeps it light.

`medium-sized-cat.mjs open` gives the Medium sized cat the same: a jaw, teeth and tongue (`medium-sized-cat-mouth.mjs`), and lids, gaze, brows, lips and expressions (`medium-sized-cat-face.mjs`). His lips are coloured by where the skin lands with the mouth shut: the script builds him once to find out. So the shut face looks as it always did.

`node tools/bends.mjs out.jpg recipe.json cases.json` makes pictures of any pose, slider or expression, in clay or in colour.

## Mistakes to avoid
- A `blend` wider than a finger melts the hand into a mitten. For fingers and toes use about a third of their radius.
- Ribs on a lofted torso: use a bigger `thick` and `blend`, not more smoothing.
- Two parts that meet at a seam (head and neck): give both the same shapes there, and paint spots on both.
- Side spots are copied to the far side, because a sheet shows only one side. Say so.
- Stay under 480,000 triangles for the whole scene; about 350,000 or less is kinder to a phone.

## Check the skin when it bends
```
node tools/skincheck.mjs my-character.json skin.png
```
Poses a rigged character in the real app and colours him: red is stretched, blue is squashed, yellow is folded over. It tries every pose, expression and animation, and lists the worst first with the spot. `--bend 35` also bends every joint by itself, `--only "Walk 1;Happy"` picks poses, `--parts Body` leaves hair and eyes out, which makes it easier to see. Fine red lines between the legs mean more than four bones share the skin: use `fadeBones`. Tears at a joint: `softenNear`.

## Check the tools
`npm run test:some -- tools` (also part of `npm test`).
